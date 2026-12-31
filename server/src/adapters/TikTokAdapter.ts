import { createHash } from 'node:crypto';
import type { TikTokLiveStatus, TikTokEventKind } from '../../../shared/types.js';
import type { GameEngine } from '../game/GameEngine.js';
import { writeLog } from '../observability/logger.js';
import { parseGameCommandComment } from './commentCommandParser.js';

type UnknownRecord = Record<string, unknown>;

export interface TikTokLiveConnection {
  on(event: string, listener: (...args: unknown[]) => void): unknown;
  connect(): Promise<unknown>;
  disconnect(): Promise<void>;
  roomId?: unknown;
  fetchRoomInfo?(roomId?: string): Promise<unknown>;
}

export type TikTokConnectionFactory = (
  username: string,
) => TikTokLiveConnection | Promise<TikTokLiveConnection>;

export interface TikTokAdapterOptions {
  likeMilestoneSize?: number;
  baseReconnectDelayMs?: number;
  maxReconnectDelayMs?: number;
  maxReconnectAttempts?: number;
}

const EVENT_ID_TTL_MS = 60_000;
const MAX_SEEN_EVENT_IDS = 10_000;

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null ? value as UnknownRecord : {};
}

function stringValue(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    if (typeof value === 'bigint') return value.toString();
  }
  return null;
}

function safeCount(value: unknown, maximum = 1_000_000): number | null {
  const parsed = typeof value === 'number'
    ? value
    : typeof value === 'string' && /^\d+$/.test(value.trim())
      ? Number(value)
      : null;
  if (parsed === null || !Number.isSafeInteger(parsed) || parsed < 0) return null;
  return Math.min(parsed, maximum);
}

function identifierValue(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'bigint') return value.toString();
    // Refuse unsafe JS numbers: their original 64-bit value may already be rounded.
    if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  }
  return null;
}

function safeDisplayName(value: unknown): string {
  const name = stringValue(value)?.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 24);
  return name || 'TikTok viewer';
}

function errorName(error: unknown): string {
  const record = asRecord(error);
  return stringValue(record.name, record.code) ?? (error instanceof Error ? error.name : 'UnknownError');
}

function isMissingConnector(error: unknown): boolean {
  const record = asRecord(error);
  const code = stringValue(record.code);
  return code === 'ERR_MODULE_NOT_FOUND' || code === 'TIKTOK_CONNECTOR_EXPORT_MISSING';
}

function safeErrorMessage(error: unknown): string {
  const name = errorName(error);
  if (isMissingConnector(error)) {
    return 'Chưa cài connector tùy chọn. Chạy npm install để cài tiktok-live-connector@2.4.0.';
  }
  if (name === 'UserOfflineError') return 'Kênh hiện chưa LIVE hoặc phiên LIVE đã kết thúc.';
  if (name === 'SignatureRateLimitError') return 'Nhà cung cấp signing đang giới hạn tốc độ kết nối.';
  if (name === 'ConnectTimeoutError') return 'Kết nối WebSocket TikTok quá thời gian.';
  return 'Kết nối TikTok LIVE gặp lỗi. Kiểm tra trạng thái LIVE, mạng và signing provider.';
}

export function normalizeTikTokUsername(input: string): string | null {
  const value = input.trim();
  const match = value.match(/^(?:https?:\/\/(?:www\.)?tiktok\.com\/@)?@?([a-zA-Z0-9._]{2,24})(?:\/live)?\/?$/i);
  return match?.[1] ?? null;
}

function stableEventId(
  kind: TikTokEventKind,
  payload: UnknownRecord,
  roomId: string | null,
  options: { preferGroupId?: boolean; allowLikeTotal?: boolean } = {},
): string | null {
  const common = asRecord(payload.common);
  const groupId = identifierValue(payload.groupId, payload.group_id);
  const messageId = identifierValue(common.msgId, payload.msgId, payload.msg_id);
  const total = options.allowLikeTotal ? identifierValue(payload.total) : null;
  const rawId = options.preferGroupId
    ? groupId ?? messageId ?? total
    : messageId ?? groupId ?? total;
  if (!rawId) return null;
  const digest = createHash('sha256')
    .update([kind, roomId ?? '', rawId].join('|'))
    .digest('hex')
    .slice(0, 48);
  return 'tiktok:' + kind.toLowerCase() + ':' + digest;
}

function eventRoomId(payload: UnknownRecord, fallback: string | null): string | null {
  const common = asRecord(payload.common);
  return identifierValue(common.roomId, payload.roomId, fallback);
}

function userFrom(payload: UnknownRecord): { id: string | null; displayName: string } {
  const user = asRecord(payload.user);
  return {
    // Keep 64-bit platform IDs as strings. Never pass them through Number().
    id: identifierValue(user.id, user.userId, user.user_id),
    displayName: safeDisplayName(user.displayId ?? user.uniqueId ?? user.nickname),
  };
}

function initialStatus(likeMilestoneSize: number): TikTokLiveStatus {
  return {
    state: 'DISCONNECTED',
    enabled: false,
    username: null,
    roomId: null,
    lastEventAt: null,
    lastEventType: null,
    lastEventSummary: null,
    eventsReceived: 0,
    commandsApplied: 0,
    commandsRejected: 0,
    commentsIgnored: 0,
    duplicateEvents: 0,
    likesTotal: 0,
    likeMilestones: 0,
    likeMilestoneSize,
    giftStreaksCompleted: 0,
    giftItemsCompleted: 0,
    lastError: null,
    reconnectAttempt: 0,
    nextReconnectAt: null,
  };
}

/**
 * TikTok is only an input source. Every recognized chat command is submitted
 * to the same authoritative GameEngine used by SimulationAdapter.
 */
export class TikTokAdapter {
  private status: TikTokLiveStatus;
  private active = false;
  private generation = 0;
  private connection: TikTokLiveConnection | undefined;
  private reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  private publishTimer: ReturnType<typeof setTimeout> | undefined;
  private streamEnded = false;
  private readonly seenEvents = new Map<string, number>();
  private readonly likeMilestoneSize: number;

  constructor(
    private readonly engine: GameEngine,
    private readonly connectionFactory: TikTokConnectionFactory,
    private readonly onStatus: (status: TikTokLiveStatus) => void = () => undefined,
    private readonly options: TikTokAdapterOptions = {},
  ) {
    const configuredMilestone = options.likeMilestoneSize ?? 100;
    this.likeMilestoneSize = Number.isFinite(configuredMilestone)
      ? Math.max(1, Math.min(1_000_000, Math.floor(configuredMilestone)))
      : 100;
    this.status = initialStatus(this.likeMilestoneSize);
  }

  getStatus(): TikTokLiveStatus {
    return { ...this.status };
  }

  async connect(input: string): Promise<TikTokLiveStatus> {
    const username = normalizeTikTokUsername(input);
    if (!username) {
      await this.disconnect();
      this.status = {
        ...initialStatus(this.likeMilestoneSize),
        state: 'ERROR',
        lastError: 'Username TikTok không hợp lệ. Chỉ nhập @username hoặc URL LIVE của kênh.',
      };
      this.publishImmediately();
      return this.getStatus();
    }

    this.active = false;
    this.generation += 1;
    this.clearReconnectTimer();
    const previous = this.connection;
    this.connection = undefined;
    if (previous) await previous.disconnect().catch(() => undefined);

    this.active = true;
    this.streamEnded = false;
    const generation = ++this.generation;
    this.status = {
      ...initialStatus(this.likeMilestoneSize),
      state: 'CONNECTING',
      enabled: true,
      username,
    };
    this.publishImmediately();
    await this.openConnection(generation);
    return this.getStatus();
  }

  async disconnect(): Promise<TikTokLiveStatus> {
    this.active = false;
    this.generation += 1;
    this.clearReconnectTimer();
    const current = this.connection;
    this.connection = undefined;
    if (current) await current.disconnect().catch(() => undefined);
    this.status = {
      ...this.status,
      state: 'DISCONNECTED',
      enabled: false,
      roomId: null,
      nextReconnectAt: null,
      reconnectAttempt: 0,
      lastError: null,
    };
    this.publishImmediately();
    return this.getStatus();
  }

  private async openConnection(generation: number): Promise<void> {
    const username = this.status.username;
    if (!this.active || generation !== this.generation || !username) return;
    this.status = {
      ...this.status,
      state: this.status.reconnectAttempt > 0 ? 'RECONNECTING' : 'CONNECTING',
      nextReconnectAt: null,
    };
    this.publishImmediately();

    let connection: TikTokLiveConnection | undefined;
    try {
      connection = await this.connectionFactory(username);
      if (!this.active || generation !== this.generation) {
        await connection.disconnect().catch(() => undefined);
        return;
      }
      this.connection = connection;
      this.attachListeners(connection, generation);
      const state = await connection.connect();
      if (!this.isCurrent(connection, generation)) return;
      const roomId = identifierValue(asRecord(state).roomId, connection.roomId, this.status.roomId);
      this.status = {
        ...this.status,
        state: 'CONNECTED',
        enabled: true,
        roomId,
        reconnectAttempt: 0,
        nextReconnectAt: null,
        lastError: null,
      };
      this.publishImmediately();
      writeLog('info', 'tiktok.connection.connected', { username: this.status.username, roomId: roomId ?? 'unknown' });
    } catch (error) {
      if (connection && this.connection === connection) {
        this.connection = undefined;
        await connection.disconnect().catch(() => undefined);
      }
      if (!this.active || generation !== this.generation) return;
      const name = errorName(error);
      writeLog('warn', 'tiktok.connection.failed', { errorName: name });
      if (isMissingConnector(error) || name === 'UserOfflineError') {
        this.active = false;
        this.status = {
          ...this.status,
          state: isMissingConnector(error) ? 'ERROR' : 'DISCONNECTED',
          enabled: false,
          lastError: safeErrorMessage(error),
          nextReconnectAt: null,
        };
        this.publishImmediately();
        return;
      }
      const retryAfter = safeCount(asRecord(error).retryAfter, 3_600_000);
      this.scheduleReconnect(generation, safeErrorMessage(error), retryAfter ?? undefined);
    }
  }

  private attachListeners(connection: TikTokLiveConnection, generation: number): void {
    connection.on('connected', (payload) => {
      if (!this.isCurrent(connection, generation)) return;
      const roomId = identifierValue(asRecord(payload).roomId, connection.roomId);
      this.status = {
        ...this.status,
        state: 'CONNECTED',
        enabled: true,
        roomId: roomId ?? this.status.roomId,
        reconnectAttempt: 0,
        nextReconnectAt: null,
        lastError: null,
      };
      this.publishImmediately();
    });

    connection.on('disconnected', (payload) => {
      if (!this.isCurrent(connection, generation)) return;
      this.connection = undefined;
      if (!this.active || this.streamEnded) return;
      const code = safeCount(asRecord(payload).code);
      this.scheduleReconnect(generation, code === null
        ? 'WebSocket TikTok đã ngắt kết nối.'
        : 'WebSocket TikTok đã ngắt kết nối (mã ' + code + ').');
    });

    connection.on('streamEnd', () => {
      if (!this.isCurrent(connection, generation)) return;
      this.streamEnded = true;
      this.active = false;
      this.connection = undefined;
      this.clearReconnectTimer();
      this.status = {
        ...this.status,
        state: 'DISCONNECTED',
        enabled: false,
        nextReconnectAt: null,
        lastError: 'LIVE đã kết thúc hoặc bị tạm dừng. Kết nối lại khi streamer phát LIVE.',
      };
      this.publishImmediately();
    });

    connection.on('error', (payload) => {
      if (!this.isCurrent(connection, generation)) return;
      const exception = asRecord(payload).exception ?? payload;
      this.status = { ...this.status, lastError: safeErrorMessage(exception) };
      this.publishStatusSoon();
      writeLog('warn', 'tiktok.connector.error', { errorName: errorName(exception) });
    });

    connection.on('chat', (payload) => {
      if (!this.isCurrent(connection, generation)) return;
      void this.handleChat(payload).catch(() => {
        writeLog('error', 'tiktok.chat.processing_failed', { errorName: 'ChatProcessingError' });
      });
    });
    connection.on('like', (payload) => {
      if (this.isCurrent(connection, generation)) this.handleLike(payload);
    });
    connection.on('gift', (payload) => {
      if (this.isCurrent(connection, generation)) this.handleGift(payload);
    });
  }

  private async handleChat(value: unknown): Promise<void> {
    const payload = asRecord(value);
    const user = userFrom(payload);
    const content = stringValue(payload.content, payload.comment);
    const roomId = eventRoomId(payload, this.status.roomId);
    this.recordEvent('CHAT', 'Nhận comment từ ' + user.displayName);

    if (!content || !user.id) {
      this.increment('commentsIgnored');
      this.publishStatusSoon();
      return;
    }
    const action = parseGameCommandComment(content);
    if (!action) {
      this.increment('commentsIgnored');
      this.status.lastEventSummary = 'Comment thường từ ' + user.displayName + ' (không tác động gameplay)';
      this.publishStatusSoon();
      return;
    }
    const eventId = stableEventId('CHAT', payload, roomId);
    if (!eventId) {
      this.increment('commentsIgnored');
      this.status.lastEventSummary = 'Bỏ qua lệnh của ' + user.displayName + ': thiếu msgId ổn định';
      this.publishStatusSoon();
      return;
    }
    // GameEngine owns CHAT idempotency. It can release the ID again when its
    // bounded command queue is full, allowing a later delivery to be retried.
    const result = await this.engine.submitCommand({
      eventId,
      userId: 'tiktok:' + user.id,
      displayName: user.displayName,
      action,
    });
    if (result.code === 'DUPLICATE_EVENT') {
      this.increment('duplicateEvents');
    } else if (result.accepted) {
      this.increment('commandsApplied');
      this.status.lastEventSummary = user.displayName + ' → ' + action + ' (đã áp dụng)';
    } else {
      this.increment('commandsRejected');
      this.status.lastEventSummary = user.displayName + ' → ' + action + ' (bị từ chối: ' + result.code + ')';
    }
    this.publishStatusSoon();
  }

  private handleLike(value: unknown): void {
    const payload = asRecord(value);
    const user = userFrom(payload);
    const roomId = eventRoomId(payload, this.status.roomId);
    const eventId = stableEventId('LIKE', payload, roomId, { allowLikeTotal: true });
    if (!eventId) {
      this.recordEvent('LIKE', 'Bỏ qua cập nhật like thiếu msgId/total ổn định');
      return;
    }
    if (!this.markSeen(eventId)) {
      this.increment('duplicateEvents');
      this.publishStatusSoon();
      return;
    }
    const count = safeCount(payload.count) ?? 0;
    const total = safeCount(payload.total, Number.MAX_SAFE_INTEGER);
    const likesTotal = total === null
      ? Math.min(Number.MAX_SAFE_INTEGER, this.status.likesTotal + count)
      : Math.max(this.status.likesTotal, total);
    const likeMilestones = Math.floor(likesTotal / this.likeMilestoneSize);
    this.recordEvent('LIKE', user.id ? user.displayName + ' gửi +' + count + ' like' : 'Nhận cập nhật like', {
      likesTotal,
      likeMilestones,
    });
  }

  private handleGift(value: unknown): void {
    const payload = asRecord(value);
    const gift = asRecord(payload.gift);
    const user = userFrom(payload);
    const giftType = safeCount(gift.type);
    const repeatEnd = safeCount(payload.repeatEnd);
    const giftId = identifierValue(payload.giftId, payload.gift_id, gift.id);
    const giftName = safeDisplayName(gift.name ?? asRecord(payload.extendedGiftInfo).name ?? (giftId ? 'Gift ' + giftId : 'Gift'));
    const roomId = eventRoomId(payload, this.status.roomId);

    // A streakable gift sends cumulative updates. Count only the final packet.
    if (giftType === 1 && repeatEnd !== 1) {
      this.recordEvent('GIFT', user.displayName + ' đang tạo chuỗi ' + giftName);
      return;
    }

    const eventId = stableEventId('GIFT', payload, roomId, { preferGroupId: true });
    if (!eventId) {
      this.recordEvent('GIFT', 'Bỏ qua gift thiếu groupId/msgId ổn định');
      return;
    }
    if (!this.markSeen(eventId)) {
      this.increment('duplicateEvents');
      this.publishStatusSoon();
      return;
    }

    const count = safeCount(payload.repeatCount ?? payload.comboCount) ?? 1;
    this.recordEvent('GIFT', user.displayName + ' gửi ' + giftName + ' ×' + count + ' (đã nhận; chưa map Energy)', {
      giftStreaksCompleted: this.status.giftStreaksCompleted + 1,
      giftItemsCompleted: Math.min(Number.MAX_SAFE_INTEGER, this.status.giftItemsCompleted + count),
    });
    // Real gifts are telemetry-only until a per-gift Energy/balance mapping is approved.
  }

  private recordEvent(kind: TikTokEventKind, summary: string, patch: Partial<TikTokLiveStatus> = {}): void {
    this.status = {
      ...this.status,
      ...patch,
      eventsReceived: this.status.eventsReceived + 1,
      lastEventAt: Date.now(),
      lastEventType: kind,
      lastEventSummary: summary.slice(0, 120),
    };
    this.publishStatusSoon();
  }

  private increment(field: 'commandsApplied' | 'commandsRejected' | 'commentsIgnored' | 'duplicateEvents'): void {
    this.status = { ...this.status, [field]: this.status[field] + 1 };
  }

  private markSeen(eventId: string): boolean {
    const now = Date.now();
    for (const [id, timestamp] of this.seenEvents) {
      if (now - timestamp > EVENT_ID_TTL_MS) this.seenEvents.delete(id);
    }
    if (this.seenEvents.has(eventId)) return false;
    this.seenEvents.set(eventId, now);
    while (this.seenEvents.size > MAX_SEEN_EVENT_IDS) {
      const oldest = this.seenEvents.keys().next().value;
      if (!oldest) break;
      this.seenEvents.delete(oldest);
    }
    return true;
  }

  private scheduleReconnect(generation: number, reason: string, retryAfterMs?: number): void {
    if (!this.active || generation !== this.generation || this.reconnectTimer) return;
    const attempt = this.status.reconnectAttempt + 1;
    const maxAttempts = this.options.maxReconnectAttempts ?? 8;
    if (attempt > maxAttempts) {
      this.active = false;
      this.status = {
        ...this.status,
        state: 'ERROR',
        enabled: false,
        nextReconnectAt: null,
        lastError: 'Đã thử kết nối lại ' + maxAttempts + ' lần nhưng chưa thành công. ' + reason,
      };
      this.publishImmediately();
      return;
    }
    const baseDelay = this.options.baseReconnectDelayMs ?? 2_000;
    const maxDelay = this.options.maxReconnectDelayMs ?? 30_000;
    const exponentialDelay = Math.min(maxDelay, baseDelay * (2 ** (attempt - 1)));
    const delay = retryAfterMs === undefined
      ? Math.max(500, Math.min(maxDelay, exponentialDelay))
      : Math.max(500, Math.min(3_600_000, retryAfterMs));
    this.status = {
      ...this.status,
      state: 'RECONNECTING',
      enabled: true,
      reconnectAttempt: attempt,
      nextReconnectAt: Date.now() + delay,
      lastError: reason,
    };
    this.publishImmediately();
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      void this.openConnection(generation);
    }, delay);
    this.reconnectTimer.unref?.();
  }

  private isCurrent(connection: TikTokLiveConnection, generation: number): boolean {
    return this.active && generation === this.generation && this.connection === connection;
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = undefined;
  }

  private publishStatusSoon(): void {
    if (this.publishTimer) return;
    this.publishTimer = setTimeout(() => {
      this.publishTimer = undefined;
      this.onStatus(this.getStatus());
    }, 250);
    this.publishTimer.unref?.();
  }

  private publishImmediately(): void {
    if (this.publishTimer) clearTimeout(this.publishTimer);
    this.publishTimer = undefined;
    this.onStatus(this.getStatus());
  }
}
