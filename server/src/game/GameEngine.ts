import type { ActionResult, GameCommandRequest, GameSnapshot } from '../../../shared/types.js';
import { SerialEventQueue, QueueFullError } from './EventQueue.js';
import { writeLog } from '../observability/logger.js';
import { applyPlayerAction, createInitialSnapshot, resetBattle, startBattle, tickBattle } from './rules.js';

const EVENT_ID_TTL_MS = 60_000;
const MAX_EVENT_IDS = 10_000;

export class GameEngine {
  private snapshot: GameSnapshot;
  private readonly queue: SerialEventQueue;
  private readonly seenEvents = new Map<string, number>();
  private rateWindowStartedAt = 0;
  private rateWindowCount = 0;

  constructor(
    private readonly onSnapshot: (snapshot: GameSnapshot) => void = () => undefined,
    options: { maxQueueSize?: number; maxEventsPerSecond?: number } = {},
  ) {
    this.snapshot = createInitialSnapshot();
    this.queue = new SerialEventQueue(options.maxQueueSize ?? 500);
    this.maxEventsPerSecond = options.maxEventsPerSecond ?? 40;
  }

  private readonly maxEventsPerSecond: number;

  getSnapshot(): GameSnapshot {
    return this.snapshot;
  }

  get queueDepth(): number {
    return this.queue.depth;
  }

  startBattle(): { accepted: boolean; code: 'ACCEPTED' | 'INVALID_STATE' | 'NO_PLAYERS'; message: string } {
    const transition = startBattle(this.snapshot);
    if (transition.result.accepted) {
      this.snapshot = transition.snapshot;
      this.onSnapshot(this.snapshot);
      writeLog('info', 'game.match.started', { round: this.snapshot.round });
    } else {
      writeLog('warn', 'game.match.start_rejected', { code: transition.result.code });
    }
    return transition.result;
  }

  resetBattle(): void {
    this.snapshot = resetBattle(this.snapshot);
    this.onSnapshot(this.snapshot);
    writeLog('info', 'game.match.reset', { round: this.snapshot.round });
  }

  tick(now = Date.now()): void {
    const next = tickBattle(this.snapshot, now);
    if (next !== this.snapshot) {
      this.snapshot = next;
      this.onSnapshot(this.snapshot);
    }
  }

  async submitCommand(request: GameCommandRequest): Promise<ActionResult> {
    const invalid = this.validateRequest(request);
    if (invalid) return invalid;

    const now = Date.now();
    this.pruneEventIds(now);
    if (this.seenEvents.has(request.eventId)) {
      return {
        eventId: request.eventId,
        accepted: false,
        code: 'DUPLICATE_EVENT',
        message: 'Sự kiện này đã được xử lý.',
        action: request.action,
      };
    }

    if (now - this.rateWindowStartedAt >= 1_000) {
      this.rateWindowStartedAt = now;
      this.rateWindowCount = 0;
    }
    if (this.rateWindowCount >= this.maxEventsPerSecond) {
      writeLog('warn', 'game.command.rate_limited', { eventId: request.eventId });
      return {
        eventId: request.eventId,
        accepted: false,
        code: 'RATE_LIMITED',
        message: 'Hệ thống đang nhận quá nhiều hành động. Thử lại sau một chút.',
        action: request.action,
      };
    }

    this.rateWindowCount += 1;
    this.seenEvents.set(request.eventId, now);

    try {
      return await this.queue.enqueue(() => {
        const transition = applyPlayerAction(this.snapshot, request, Date.now());
        if (transition.result.accepted) {
          this.snapshot = transition.snapshot;
          this.onSnapshot(this.snapshot);
        }
        writeLog(transition.result.accepted ? 'info' : 'warn', 'game.command.processed', {
          eventId: request.eventId,
          action: request.action,
          accepted: transition.result.accepted,
          code: transition.result.code,
          queueDepth: this.queue.depth,
        });
        return transition.result;
      });
    } catch (error) {
      if (error instanceof QueueFullError) {
        this.seenEvents.delete(request.eventId);
        writeLog('warn', 'game.command.queue_full', { eventId: request.eventId });
        return {
          eventId: request.eventId,
          accepted: false,
          code: 'QUEUE_FULL',
          message: 'Hàng đợi đang đầy. Vui lòng thử lại sau.',
          action: request.action,
        };
      }
      throw error;
    }
  }

  private validateRequest(request: GameCommandRequest): ActionResult | null {
    const eventId = typeof request?.eventId === 'string' ? request.eventId.trim() : '';
    const userId = typeof request?.userId === 'string' ? request.userId.trim() : '';
    const displayName = typeof request?.displayName === 'string' ? request.displayName.trim() : '';
    const action = request?.action;

    if (!eventId || eventId.length > 128 || !userId || userId.length > 128 || !displayName || displayName.length > 80) {
      return {
        eventId: eventId || 'invalid',
        accepted: false,
        code: 'INVALID_REQUEST',
        message: 'Dữ liệu lệnh không hợp lệ.',
      };
    }

    if (!['JOIN', 'JOIN_BOSS', 'ATTACK', 'SKILL', 'HEAL', 'DEFEND', 'GIFT'].includes(action)) {
      return {
        eventId,
        accepted: false,
        code: 'INVALID_ACTION',
        message: 'Lệnh không được hỗ trợ.',
      };
    }
    return null;
  }

  private pruneEventIds(now: number): void {
    for (const [eventId, time] of this.seenEvents) {
      if (now - time > EVENT_ID_TTL_MS) this.seenEvents.delete(eventId);
    }
    while (this.seenEvents.size > MAX_EVENT_IDS) {
      const oldest = this.seenEvents.keys().next().value;
      if (!oldest) break;
      this.seenEvents.delete(oldest);
    }
  }
}
