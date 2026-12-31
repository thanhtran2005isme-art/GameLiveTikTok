import { createHash } from 'node:crypto';
import type {
  TarotTikTokControlResult,
  TarotTikTokCommentOutcome,
  TarotTikTokEvent,
  TarotTikTokEventKind,
  TarotTikTokGiftOutcome,
  TarotTikTokSnapshot,
  TarotTikTokStatus,
  TarotTikTokUser,
  TarotTikTokViewer,
} from '../../../shared/types.js';
import { normalizeTikTokUsername, type TikTokConnectionFactory, type TikTokLiveConnection } from './TikTokAdapter.js';
import type { TarotGiftInput, TarotRequestInput, TarotSessionOperationResult } from '../../../shared/tarot-types.js';
import { normalizeTikTokGift } from './TikTokGiftNormalizer.js';
import { parseTarotComment } from '../tarot/TarotCommentParser.js';
import { writeLog } from '../observability/logger.js';

type RecordValue = Record<string, unknown>;
const VIEWER_POLL_MS = 20_000;
const VIEWER_MAX_BACKOFF_MS = 120_000;
const MAX_EVENTS = 80;
const MAX_VIEWERS = 50;
const MAX_SEEN = 5_000;
const SEEN_TTL_MS = 120_000;
const COMMENT_COOLDOWN_MS = 5_000;
const MAX_COOLDOWNS = 10_000;

function record(value: unknown): RecordValue {
  return typeof value === 'object' && value !== null ? value as RecordValue : {};
}
function stringValue(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 500);
    if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
    if (typeof value === 'bigint') return value.toString();
  }
  return null;
}
function identifier(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'bigint') return value.toString();
    if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) return String(value);
  }
  return null;
}
function count(value: unknown, max = 1_000_000_000): number | null {
  const parsed = typeof value === 'number'
    ? value
    : typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value) : null;
  if (parsed === null || !Number.isSafeInteger(parsed) || parsed < 0) return null;
  return Math.min(parsed, max);
}
function imageUrl(value: unknown): string | null {
  const text = stringValue(value);
  if (!text) return null;
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch { return null; }
}
function firstUrl(value: unknown): string | null {
  if (typeof value === 'string') return imageUrl(value);
  if (Array.isArray(value)) return imageUrl(value[0]);
  const item = record(value);
  const urls = item.urlList ?? item.url_list ?? item.urls;
  if (Array.isArray(urls)) return imageUrl(urls[0]);
  return imageUrl(item.url);
}
function userFrom(payload: RecordValue): TarotTikTokUser | null {
  const user = record(payload.user);
  const username = stringValue(user.uniqueId, user.displayId, user.display_id, user.unique_id);
  const nickname = stringValue(user.nickname, user.nickName, username);
  const id = identifier(user.id, user.userId, user.user_id, user.uid)
    ?? (username ? 'handle:' + username.toLowerCase() : null);
  if (!id && !nickname) return null;
  const profile = record(user.profilePicture ?? user.profile_picture);
  const avatar = imageUrl(user.profilePictureUrl)
    ?? imageUrl(user.profile_picture_url)
    ?? firstUrl(profile)
    ?? firstUrl(user.avatarLarger)
    ?? firstUrl(user.avatarMedium)
    ?? firstUrl(user.avatarThumb)
    ?? firstUrl(user.avatar_larger)
    ?? firstUrl(user.avatar_medium)
    ?? firstUrl(user.avatar_thumb)
    ?? firstUrl(record(user.userDetails).profilePictureUrls);
  return { id, username, nickname: (nickname ?? 'TikTok viewer').slice(0, 80), avatarUrl: avatar };
}
function roomIdOf(payload: RecordValue, fallback: string | null): string | null {
  const common = record(payload.common);
  return identifier(common.roomId, common.room_id, payload.roomId, payload.room_id, fallback);
}
function eventId(kind: TarotTikTokEventKind, payload: RecordValue, user: TarotTikTokUser | null, fallbackText: string): string {
  const common = record(payload.common);
  const raw = kind === 'GIFT'
    ? identifier(payload.groupId, payload.group_id, common.msgId, common.msg_id, payload.msgId)
    : identifier(common.msgId, common.msg_id, payload.msgId, payload.msg_id);
  const room = roomIdOf(payload, null) ?? '';
  const identity = user?.id ?? user?.username ?? 'unknown';
  const seed = raw ? [kind, room, raw].join('|') : [kind, room, identity, fallbackText, stringValue(common.createTime, payload.createTime) ?? ''].join('|');
  return 'tiktok:' + kind.toLowerCase() + ':' + createHash('sha256').update(seed).digest('hex').slice(0, 36);
}
function initialStatus(): TarotTikTokStatus {
  return {
    state: 'DISCONNECTED', username: null, roomId: null, viewerCount: 0, viewerUpdatedAt: null, viewerCountSource: null, viewerRefreshError: null, connectedAt: null,
    lastEventAt: null, lastEventType: null, lastError: null, eventsReceived: 0,
    commentsReceived: 0, requestsQueued: 0, commentsIgnored: 0, requestsRejected: 0, giftsReceived: 0, giftItemsReceived: 0, giftDiamondsReceived: 0, giftsApplied: 0, giftsRejected: 0, membersJoined: 0, likesReceived: 0,
    followsReceived: 0, sharesReceived: 0, duplicateEvents: 0,
    reconnectAttempt: 0, nextReconnectAt: null,
  };
}
function safeError(error: unknown): { name: string; message: string } {
  const item = record(error);
  const name = stringValue(item.name, item.code) ?? (error instanceof Error ? error.name : 'Error');
  const raw = error instanceof Error ? error.message : stringValue(item.message) ?? '';
  if (name === 'UserOfflineError') return { name, message: 'Tài khoản này hiện chưa LIVE.' };
  if (name === 'SignatureRateLimitError') return { name, message: 'Dịch vụ ký kết nối đang giới hạn yêu cầu. Thử lại sau.' };
  if (name === 'ConnectTimeoutError') return { name, message: 'Kết nối TikTok quá thời gian chờ.' };
  if (name === 'ERR_MODULE_NOT_FOUND' || raw.includes('tiktok-live-connector')) {
    return { name, message: 'Thiếu connector. Chạy npm install để cài tiktok-live-connector@2.4.0.' };
  }
  return { name, message: 'Không kết nối được TikTok LIVE. Kiểm tra username, trạng thái LIVE và mạng.' };
}
function initialViewerCount(state: unknown): number | null {
  const root = record(state), roomInfo = record(root.roomInfo ?? root), data = record(roomInfo.data);
  for (const source of [record(data.stats), record(data.roomStats), data, record(roomInfo.stats), roomInfo]) {
    for (const field of ['user_count', 'userCount', 'viewerCount', 'viewer_count']) {
      const value = count(source[field]);
      if (value !== null) return value;
    }
  }
  return null;
}

export interface TarotTikTokAdapterOptions {
  now?: () => number;
  onCommentRequest?: (input: TarotRequestInput) => TarotSessionOperationResult;
  onGiftRequest?: (input: TarotGiftInput) => TarotSessionOperationResult;
  baseReconnectDelayMs?: number;
  maxReconnectDelayMs?: number;
  maxReconnectAttempts?: number;
}

export class TarotTikTokAdapter {
  private status = initialStatus();
  private active = false;
  private generation = 0;
  private connection: TikTokLiveConnection | undefined;
  private reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  private viewerTimer: ReturnType<typeof setInterval> | undefined;
  private viewerPoll: object | null = null;
  private viewerRevision = 0;
  private nextViewerPollAt = 0;
  private viewerPollDelay = VIEWER_POLL_MS;
  private readonly seen = new Map<string, number>();
  private readonly lastAcceptedComment = new Map<string, number>();
  private readonly events: TarotTikTokEvent[] = [];
  private readonly chats: TarotTikTokEvent[] = [];
  private readonly gifts: TarotTikTokEvent[] = [];
  private readonly viewers = new Map<string, TarotTikTokViewer>();
  private readonly now: () => number;

  constructor(
    private readonly connectionFactory: TikTokConnectionFactory,
    private readonly publish: (snapshot: TarotTikTokSnapshot) => void = () => undefined,
    private readonly options: TarotTikTokAdapterOptions = {},
  ) {
    this.now = options.now ?? Date.now;
  }

  getSnapshot(): TarotTikTokSnapshot {
    return {
      status: { ...this.status },
      recentEvents: this.events.map(item => ({ ...item, user: item.user ? { ...item.user } : null, gift: item.gift ? { ...item.gift } : undefined, giftOutcome: item.giftOutcome ? { ...item.giftOutcome } : undefined, commentOutcome: item.commentOutcome ? { ...item.commentOutcome } : undefined })),
      recentChats: this.chats.map(item => ({ ...item, user: item.user ? { ...item.user } : null, gift: item.gift ? { ...item.gift } : undefined, giftOutcome: item.giftOutcome ? { ...item.giftOutcome } : undefined, commentOutcome: item.commentOutcome ? { ...item.commentOutcome } : undefined })),
      recentGifts: this.gifts.map(item => ({ ...item, user: item.user ? { ...item.user } : null, gift: item.gift ? { ...item.gift } : undefined, giftOutcome: item.giftOutcome ? { ...item.giftOutcome } : undefined, commentOutcome: item.commentOutcome ? { ...item.commentOutcome } : undefined })),
      recentViewers: [...this.viewers.values()].map(item => ({ ...item })),
    };
  }

  async connect(input: string): Promise<TarotTikTokControlResult> {
    const username = normalizeTikTokUsername(input);
    if (!username) {
      await this.disconnect();
      this.status = { ...initialStatus(), state: 'ERROR', lastError: 'Username không hợp lệ. Nhập @username hoặc URL LIVE của TikTok.' };
      this.emitSnapshot();
      return { accepted: false, message: this.status.lastError!, snapshot: this.getSnapshot() };
    }

    await this.stopCurrentConnection();
    this.active = true;
    this.generation += 1;
    const generation = this.generation;
    this.status = { ...initialStatus(), state: 'CONNECTING', username };
    this.events.length = 0;
    this.chats.length = 0;
    this.gifts.length = 0;
    this.viewers.clear();
    this.seen.clear();
    this.emitSnapshot();
    await this.openConnection(generation);
    const connected = this.status.state === 'CONNECTED';
    return {
      accepted: connected,
      message: connected ? 'Đã kết nối TikTok LIVE @' + username + '.' : this.status.lastError ?? 'Đang thử kết nối TikTok LIVE.',
      snapshot: this.getSnapshot(),
    };
  }

  async disconnect(): Promise<TarotTikTokControlResult> {
    await this.stopCurrentConnection();
    this.active = false;
    this.generation += 1;
    this.status = { ...this.status, state: 'DISCONNECTED', username: null, roomId: null, connectedAt: null, nextReconnectAt: null, reconnectAttempt: 0, lastError: null };
    this.emitSnapshot();
    return { accepted: true, message: 'Đã ngắt kết nối TikTok LIVE.', snapshot: this.getSnapshot() };
  }

  private async stopCurrentConnection(): Promise<void> {
    this.active = false;
    this.clearReconnect();
    this.stopViewerPolling();
    const old = this.connection;
    this.connection = undefined;
    if (old) await old.disconnect().catch(() => undefined);
  }

  private async openConnection(generation: number): Promise<void> {
    if (!this.active || generation !== this.generation) return;
    const username = this.status.username;
    if (!username) return;
    this.status = { ...this.status, state: this.status.reconnectAttempt > 0 ? 'RECONNECTING' : 'CONNECTING', nextReconnectAt: null };
    this.emitSnapshot();
    let connection: TikTokLiveConnection | undefined;
    try {
      connection = await this.connectionFactory(username);
      if (!this.active || generation !== this.generation) {
        await connection.disconnect().catch(() => undefined);
        return;
      }
      this.connection = connection;
      // Initial room metadata must not overwrite a fresher pushed statistic.
      this.status = { ...this.status, viewerUpdatedAt: null, viewerCountSource: null, viewerRefreshError: null };
      this.attach(connection, generation);
      const state = await connection.connect();
      if (!this.isCurrent(connection, generation)) return;
      const initialCount = initialViewerCount(state);
      if (this.status.viewerCountSource !== 'ROOM_USER' && initialCount !== null) {
        this.status = { ...this.status, viewerCount: initialCount, viewerUpdatedAt: this.now(), viewerCountSource: 'INITIAL' };
      }
      this.status = {
        ...this.status, state: 'CONNECTED', roomId: identifier(record(state).roomId, connection.roomId, this.status.roomId),
        connectedAt: this.status.connectedAt ?? this.now(),
        reconnectAttempt: 0, nextReconnectAt: null, lastError: null,
      };
      this.emitSnapshot();
      this.startViewerPolling();
      writeLog('info', 'tarot.tiktok.connected', { username: this.status.username, roomId: this.status.roomId ?? 'unknown' });
    } catch (error) {
      if (connection && this.connection === connection) {
        this.connection = undefined;
        await connection.disconnect().catch(() => undefined);
      }
      if (!this.active || generation !== this.generation) return;
      const normalized = safeError(error);
      writeLog('warn', 'tarot.tiktok.connect_failed', { errorName: normalized.name });
      if (normalized.name === 'UserOfflineError' || normalized.name === 'ERR_MODULE_NOT_FOUND') {
        this.active = false;
        this.status = { ...this.status, state: normalized.name === 'UserOfflineError' ? 'DISCONNECTED' : 'ERROR', lastError: normalized.message, nextReconnectAt: null };
        this.emitSnapshot();
        return;
      }
      this.scheduleReconnect(generation, normalized.message);
    }
  }

  private attach(connection: TikTokLiveConnection, generation: number): void {
    connection.on('connected', payload => {
      if (!this.isCurrent(connection, generation)) return;
      this.status = { ...this.status, state: 'CONNECTED', roomId: identifier(record(payload).roomId, connection.roomId, this.status.roomId), connectedAt: this.status.connectedAt ?? this.now(), reconnectAttempt: 0, nextReconnectAt: null, lastError: null };
      this.emitSnapshot();
    });
    connection.on('disconnected', payload => {
      if (!this.isCurrent(connection, generation)) return;
      this.connection = undefined;
      this.stopViewerPolling();
      if (!this.active) return;
      const code = count(record(payload).code);
      this.scheduleReconnect(generation, code === null ? 'WebSocket TikTok bị ngắt.' : 'WebSocket TikTok bị ngắt (mã ' + code + ').');
    });
    connection.on('streamEnd', () => {
      if (!this.isCurrent(connection, generation)) return;
      this.active = false;
      this.connection = undefined;
      this.clearReconnect();
      this.stopViewerPolling();
      this.status = { ...this.status, state: 'DISCONNECTED', nextReconnectAt: null, lastError: 'Buổi LIVE đã kết thúc hoặc bị tạm dừng.' };
      this.emitSnapshot();
    });
    connection.on('error', payload => {
      if (!this.isCurrent(connection, generation)) return;
      const normalized = safeError(record(payload).exception ?? payload);
      this.status = { ...this.status, lastError: normalized.message };
      this.emitSnapshot();
      writeLog('warn', 'tarot.tiktok.event_error', { errorName: normalized.name });
    });
    connection.on('chat', payload => { if (this.isCurrent(connection, generation)) this.handleChat(payload); });
    connection.on('gift', payload => { if (this.isCurrent(connection, generation)) this.handleGift(payload); });
    connection.on('member', payload => { if (this.isCurrent(connection, generation)) this.handleMember(payload); });
    connection.on('roomUser', payload => { if (this.isCurrent(connection, generation)) this.handleRoomUser(payload); });
    connection.on('like', payload => { if (this.isCurrent(connection, generation)) this.handleLike(payload); });
    connection.on('follow', payload => { if (this.isCurrent(connection, generation)) this.handleSocial('FOLLOW', payload); });
    connection.on('share', payload => { if (this.isCurrent(connection, generation)) this.handleSocial('SHARE', payload); });
  }

  private handleChat(value: unknown): void {
    const payload = record(value), user = userFrom(payload);
    const rawText = [payload.content, payload.comment].find((item): item is string => typeof item === 'string' && Boolean(item.trim()));
    if (!rawText) return;
    const text = rawText.trim().slice(0, 600);
    const id = this.getEventId('CHAT', payload, user, text);
    if (!this.markSeen(id)) return this.duplicate();
    this.addViewerActivity(user, 'CHAT');
    this.status = { ...this.status, commentsReceived: this.status.commentsReceived + 1 };
    const commentOutcome = this.processComment(payload, user, rawText, id);
    if (commentOutcome.status === 'QUEUED') this.status.requestsQueued += 1;
    else if (commentOutcome.status === 'IGNORED') this.status.commentsIgnored += 1;
    else this.status.requestsRejected += 1;
    this.record({ id, kind: 'CHAT', user, text, commentOutcome, createdAt: this.now() });
  }

  private processComment(payload: RecordValue, user: TarotTikTokUser | null, text: string, id: string): TarotTikTokCommentOutcome {
    const parsed = parseTarotComment(text);
    if (parsed.kind === 'IGNORED') return { status: 'IGNORED', message: 'Bình luận thường.' };
    if (parsed.kind === 'INVALID') return { status: 'INVALID', message: parsed.message };
    const rawUser = record(payload.user), common = record(payload.common);
    const platformId = identifier(rawUser.id, rawUser.userId, rawUser.user_id, rawUser.uid);
    const msgId = identifier(common.msgId, common.msg_id, payload.msgId, payload.msg_id);
    const roomId = roomIdOf(payload, this.status.roomId);
    // No handle/nickname fallback or synthetic event IDs for queue mutations.
    if (!platformId || !/^\d{1,100}$/.test(platformId) || /^0+$/.test(platformId) || !msgId || /^0+$/.test(msgId) || !roomId) {
      return { status: 'REJECTED', topic: parsed.topic, message: 'Thiếu user ID, message ID hoặc room ID ổn định.' };
    }
    if (!this.options.onCommentRequest) return { status: 'REJECTED', topic: parsed.topic, message: 'Chưa bật xử lý đăng ký.' };
    const userId = 'tiktok:' + platformId;
    const now = this.now();
    const last = this.lastAcceptedComment.get(userId);
    if (last !== undefined && now - last < COMMENT_COOLDOWN_MS) {
      return { status: 'COOLDOWN', topic: parsed.topic, retryAfterMs: COMMENT_COOLDOWN_MS - (now - last), message: 'Gửi quá nhanh. Thử lại sau 5 giây.' };
    }
    try {
      const result = this.options.onCommentRequest({
        eventId: id, userId, displayName: user?.nickname ?? 'TikTok viewer',
        topic: parsed.topic, question: parsed.question,
      });
      if (!result.accepted) return { status: result.code === 'DUPLICATE_EVENT' ? 'DUPLICATE' : 'REJECTED', topic: parsed.topic, message: result.message };
      this.lastAcceptedComment.delete(userId);
      this.lastAcceptedComment.set(userId, now);
      while (this.lastAcceptedComment.size > MAX_COOLDOWNS) this.lastAcceptedComment.delete(this.lastAcceptedComment.keys().next().value!);
      return { status: 'QUEUED', topic: parsed.topic, ticketId: result.ticket?.id, message: 'Đã vào hàng chờ Tarot.' };
    } catch {
      writeLog('error', 'tarot.tiktok.comment_request_failed', {});
      return { status: 'REJECTED', topic: parsed.topic, message: 'Không xử lý được yêu cầu Tarot.' };
    }
  }

  private handleGift(value: unknown): void {
    const payload = record(value), user = userFrom(payload);
    const normalized = normalizeTikTokGift(payload);
    if (normalized.incomplete) return;
    const { gift, stableKey, invalidReason } = normalized;
    const rawUser = record(payload.user);
    const platformId = identifier(rawUser.id, rawUser.userId, rawUser.user_id, rawUser.uid);
    const roomId = roomIdOf(payload, this.status.roomId);
    const stable = platformId && /^\d{1,100}$/.test(platformId) && !/^0+$/.test(platformId) && roomId && !/^0+$/.test(roomId) && stableKey && gift.giftId;
    // Namespace streaks by room, sender and gift. A non-streak gift is identified
    // by its own message ID, even if the connector reports groupId=0/shared.
    const id = stableKey && roomId
      ? 'tiktok:gift:' + createHash('sha256').update(JSON.stringify([roomId, platformId ?? user?.id, gift.giftId, stableKey])).digest('hex').slice(0, 36)
      : this.getEventId('GIFT', payload, user, [gift.name, gift.repeatCount, gift.totalDiamonds].join('|'));
    // Invalid/incomplete metadata must not reserve a valid payment's dedupe key.
    const valid = Boolean(stable) && invalidReason === null;
    if (valid && !this.markSeen(id)) return this.duplicate();
    let giftOutcome: TarotTikTokGiftOutcome;
    if (!valid) {
      giftOutcome = { status: 'REJECTED', message: invalidReason ?? 'Thiếu user ID hoặc room ID ổn định.' };
    } else if (!this.options.onGiftRequest) {
      giftOutcome = { status: 'TELEMETRY', message: 'Chỉ ghi nhận sự kiện quà.' };
    } else {
      try {
        const result = this.options.onGiftRequest({
          eventId: id, userId: 'tiktok:' + platformId, displayName: user?.nickname ?? 'TikTok viewer',
          giftName: gift.name, coinValue: gift.diamondCount!, repeatCount: gift.repeatCount!,
        });
        giftOutcome = {
          status: result.accepted
            ? result.code === 'GIFT_PENDING' ? 'PENDING' : result.code === 'UPGRADED' ? 'UPGRADED' : 'APPLIED'
            : result.code === 'DUPLICATE_EVENT' ? 'DUPLICATE' : 'REJECTED',
          message: result.message, ticketId: result.ticket?.id, tier: result.ticket?.tier, giftCoins: result.ticket?.giftCoins,
        };
      } catch {
        writeLog('error', 'tarot.tiktok.gift_request_failed', {});
        giftOutcome = { status: 'REJECTED', message: 'Không xử lý được quà Tarot.' };
      }
      if (giftOutcome.status === 'REJECTED') this.seen.delete(id);
    }
    const credited = ['UPGRADED', 'APPLIED', 'PENDING'].includes(giftOutcome.status);
    const uniqueValid = valid && giftOutcome.status !== 'DUPLICATE';
    if (giftOutcome.status !== 'DUPLICATE') this.addViewerActivity(user, 'GIFT', valid ? gift.totalDiamonds ?? 0 : 0);
    this.status = {
      ...this.status, giftsReceived: this.status.giftsReceived + (giftOutcome.status === 'DUPLICATE' ? 0 : 1),
      giftItemsReceived: this.status.giftItemsReceived + (uniqueValid ? gift.repeatCount ?? 0 : 0),
      giftDiamondsReceived: this.status.giftDiamondsReceived + (uniqueValid ? gift.totalDiamonds ?? 0 : 0),
      giftsApplied: this.status.giftsApplied + (credited ? 1 : 0),
      giftsRejected: this.status.giftsRejected + (giftOutcome.status === 'REJECTED' ? 1 : 0),
      duplicateEvents: this.status.duplicateEvents + (giftOutcome.status === 'DUPLICATE' ? 1 : 0),
    };
    this.record({ id: valid ? id : id + ':invalid:' + this.status.giftsReceived, kind: 'GIFT', user, gift, giftOutcome,
      text: gift.name + (gift.repeatCount === null ? '' : ' ×' + gift.repeatCount) + (gift.totalDiamonds === null ? '' : ' · ' + gift.totalDiamonds + ' xu'), createdAt: this.now() });
  }

  private handleMember(value: unknown): void {
    const payload = record(value), user = userFrom(payload);
    const id = this.getEventId('MEMBER', payload, user, 'join');
    if (!this.markSeen(id)) return this.duplicate();
    this.addViewerActivity(user, 'MEMBER');
    this.status = { ...this.status, membersJoined: this.status.membersJoined + 1 };
    this.record({ id, kind: 'MEMBER', user, text: 'Đã tham gia LIVE', createdAt: this.now() });
  }

  private startViewerPolling(): void {
    this.stopViewerPolling();
    if (!this.connection?.fetchRoomInfo) return;
    this.nextViewerPollAt = this.now() + VIEWER_POLL_MS;
    this.viewerTimer = setInterval(() => { void this.refreshViewerCount(); }, 5_000);
    this.viewerTimer.unref?.();
  }

  private stopViewerPolling(): void {
    if (this.viewerTimer) clearInterval(this.viewerTimer);
    this.viewerTimer = undefined;
    this.viewerPoll = null;
    this.viewerPollDelay = VIEWER_POLL_MS;
    this.nextViewerPollAt = 0;
  }

  /** Fallback only when the pushed viewer statistic is stale. Never reconnect or credit gifts here. */
  async refreshViewerCount(): Promise<void> {
    const connection = this.connection, generation = this.generation, roomId = this.status.roomId;
    if (!connection?.fetchRoomInfo || !roomId || !this.isCurrent(connection, generation) ||
        this.status.state !== 'CONNECTED' || this.viewerPoll || this.now() < this.nextViewerPollAt ||
        (this.status.viewerUpdatedAt !== null && this.now() - this.status.viewerUpdatedAt < VIEWER_POLL_MS)) return;
    const token = {}, revision = this.viewerRevision;
    this.viewerPoll = token;
    try {
      const info = await connection.fetchRoomInfo(roomId);
      if (this.viewerPoll !== token || !this.isCurrent(connection, generation) || this.status.roomId !== roomId) return;
      if (revision !== this.viewerRevision) return; // A fresh push arrived while HTTP was in flight.
      const root = record(info), data = record(root.data);
      const returnedRoomId = identifier(data.id_str, data.roomId, data.room_id, root.roomId, root.room_id);
      if (returnedRoomId && returnedRoomId !== roomId) throw Error('Room mismatch');
      const viewerCount = initialViewerCount(info);
      if (viewerCount === null) throw Error('Missing current viewer count');
      this.status = { ...this.status, viewerCount, viewerUpdatedAt: this.now(), viewerCountSource: 'ROOM_INFO', viewerRefreshError: null };
      this.viewerPollDelay = VIEWER_POLL_MS;
      this.emitSnapshot();
    } catch {
      if (this.viewerPoll !== token || !this.isCurrent(connection, generation) || revision !== this.viewerRevision) return;
      this.viewerPollDelay = Math.min(this.viewerPollDelay * 2, VIEWER_MAX_BACKOFF_MS);
      this.status = { ...this.status, viewerRefreshError: 'Chưa lấy được thống kê phòng; giữ số liệu gần nhất.' };
      this.emitSnapshot();
    } finally {
      if (this.viewerPoll === token) {
        this.viewerPoll = null;
        this.nextViewerPollAt = this.now() + this.viewerPollDelay;
      }
    }
  }

  private handleRoomUser(value: unknown): void {
    const payload = record(value), viewerCount = count(payload.viewerCount ?? payload.viewer_count ?? payload.viewers);
    if (viewerCount === null) return;
    this.viewerRevision++;
    this.viewerPollDelay = VIEWER_POLL_MS;
    this.nextViewerPollAt = this.now() + VIEWER_POLL_MS;
    this.status = { ...this.status, viewerCount, viewerUpdatedAt: this.now(), viewerCountSource: 'ROOM_USER', viewerRefreshError: null, lastEventAt: this.now(), lastEventType: 'VIEWERS', eventsReceived: this.status.eventsReceived + 1 };
    this.emitSnapshot();
  }

  private handleLike(value: unknown): void {
    const payload = record(value), user = userFrom(payload);
    const likes = count(payload.likeCount ?? payload.like_count ?? payload.count) ?? 0;
    const id = this.getEventId('LIKE', payload, user, String(payload.totalLikeCount ?? payload.total_like_count ?? likes));
    if (!this.markSeen(id)) return this.duplicate();
    this.addViewerActivity(user, 'LIKE');
    this.status = { ...this.status, likesReceived: this.status.likesReceived + likes };
    this.record({ id, kind: 'LIKE', user, text: 'Thả ' + likes + ' lượt thích', createdAt: this.now() });
  }

  private handleSocial(kind: 'FOLLOW' | 'SHARE', value: unknown): void {
    const payload = record(value), user = userFrom(payload);
    const text = kind === 'FOLLOW' ? 'Đã theo dõi kênh' : 'Đã chia sẻ LIVE';
    const id = this.getEventId(kind, payload, user, text);
    if (!this.markSeen(id)) return this.duplicate();
    this.addViewerActivity(user, kind);
    this.status = kind === 'FOLLOW'
      ? { ...this.status, followsReceived: this.status.followsReceived + 1 }
      : { ...this.status, sharesReceived: this.status.sharesReceived + 1 };
    this.record({ id, kind, user, text, createdAt: this.now() });
  }

  private getEventId(kind: TarotTikTokEventKind, payload: RecordValue, user: TarotTikTokUser | null, fallback: string): string {
    const common = record(payload.common);
    const raw = kind === 'GIFT'
      ? identifier(payload.groupId, payload.group_id, common.msgId, common.msg_id, payload.msgId)
      : identifier(common.msgId, common.msg_id, payload.msgId, payload.msg_id);
    const roomId = roomIdOf(payload, this.status.roomId) ?? '';
    const identity = user?.id ?? user?.username ?? 'unknown';
    const seed = raw ? [kind, roomId, raw].join('|') : [kind, roomId, identity, fallback, String(this.now())].join('|');
    return 'tiktok:' + kind.toLowerCase() + ':' + createHash('sha256').update(seed).digest('hex').slice(0, 36);
  }

  private addViewerActivity(user: TarotTikTokUser | null, kind: TarotTikTokEventKind, diamonds = 0): void {
    if (!user) return;
    const key = user.id ?? user.username ?? user.nickname;
    const current = this.viewers.get(key);
    const now = this.now();
    this.viewers.delete(key);
    this.viewers.set(key, {
      ...user,
      firstSeenAt: current?.firstSeenAt ?? now,
      lastSeenAt: now,
      lastActivity: kind,
      comments: (current?.comments ?? 0) + (kind === 'CHAT' ? 1 : 0),
      gifts: (current?.gifts ?? 0) + (kind === 'GIFT' ? 1 : 0),
      diamonds: (current?.diamonds ?? 0) + diamonds,
    });
    while (this.viewers.size > MAX_VIEWERS) this.viewers.delete(this.viewers.keys().next().value!);
  }

  private record(event: TarotTikTokEvent): void {
    // A replay after the transport cache expires must not duplicate React feed keys.
    const insert = (feed: TarotTikTokEvent[]) => {
      const existing = feed.findIndex(item => item.id === event.id);
      if (existing >= 0) feed.splice(existing, 1);
      feed.unshift(event);
      if (feed.length > MAX_EVENTS) feed.length = MAX_EVENTS;
    };
    insert(this.events);
    if (event.kind === 'CHAT') insert(this.chats);
    if (event.kind === 'GIFT') insert(this.gifts);
    this.status = {
      ...this.status, eventsReceived: this.status.eventsReceived + 1,
      lastEventAt: event.createdAt, lastEventType: event.kind,
    };
    this.emitSnapshot();
  }

  private markSeen(id: string): boolean {
    const now = this.now();
    for (const [key, at] of this.seen) if (now - at > SEEN_TTL_MS) this.seen.delete(key);
    if (this.seen.has(id)) return false;
    this.seen.set(id, now);
    while (this.seen.size > MAX_SEEN) this.seen.delete(this.seen.keys().next().value!);
    return true;
  }

  private duplicate(): void {
    this.status = { ...this.status, duplicateEvents: this.status.duplicateEvents + 1 };
    this.emitSnapshot();
  }

  private scheduleReconnect(generation: number, reason: string): void {
    if (!this.active || generation !== this.generation || this.reconnectTimer) return;
    const attempt = this.status.reconnectAttempt + 1;
    const maxAttempts = this.options.maxReconnectAttempts ?? 8;
    if (attempt > maxAttempts) {
      this.active = false;
      this.status = { ...this.status, state: 'ERROR', lastError: 'Đã hết số lần tự kết nối lại. ' + reason, nextReconnectAt: null };
      this.emitSnapshot();
      return;
    }
    const base = this.options.baseReconnectDelayMs ?? 2_000;
    const max = this.options.maxReconnectDelayMs ?? 30_000;
    const delay = Math.min(max, base * (2 ** (attempt - 1)));
    this.status = { ...this.status, state: 'RECONNECTING', lastError: reason, reconnectAttempt: attempt, nextReconnectAt: this.now() + delay };
    this.emitSnapshot();
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      void this.openConnection(generation);
    }, delay);
    this.reconnectTimer.unref?.();
  }

  private clearReconnect(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = undefined;
  }
  private isCurrent(connection: TikTokLiveConnection, generation: number): boolean {
    return this.active && generation === this.generation && this.connection === connection;
  }
  private emitSnapshot(): void { this.publish(this.getSnapshot()); }
}
