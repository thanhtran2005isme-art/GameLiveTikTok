import type { ActionResult, GameAction, GameCommandRequest, SimulationCommentRequest, SimulationCommentResult, SimulationStatus } from '../../../shared/types.js';
import type { GameEngine } from '../game/GameEngine.js';

const MAX_SIMULATED_VIEWERS = 12;
const DEFAULT_INTERVAL_MS = 2_500;

const COMMENT_COMMANDS: ReadonlyArray<readonly [string, GameAction]> = [
  ['player', 'JOIN'], ['phe player', 'JOIN'], ['p', 'JOIN'], ['tham gia', 'JOIN'], ['vao doi', 'JOIN'], ['join', 'JOIN'],
  ['boss', 'JOIN_BOSS'], ['phe boss', 'JOIN_BOSS'], ['b', 'JOIN_BOSS'],
  ['attack', 'ATTACK'], ['tan cong', 'ATTACK'], ['danh', 'ATTACK'], ['a', 'ATTACK'],
  ['tuyet ky', 'SKILL'], ['skill', 'SKILL'], ['s', 'SKILL'],
  ['hoi mau', 'HEAL'], ['heal', 'HEAL'], ['h', 'HEAL'],
  ['phong thu', 'DEFEND'], ['defend', 'DEFEND'], ['def', 'DEFEND'], ['khien', 'DEFEND'], ['d', 'DEFEND'],
  ['gift', 'GIFT'], ['qua', 'GIFT'],
];

function normalizeComment(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[đĐ]/g, 'd')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseSimulationComment(text: string): GameAction | null {
  const normalized = normalizeComment(text);
  if (!normalized) return null;
  for (const [alias, action] of COMMENT_COMMANDS) {
    if (normalized === alias || normalized.startsWith(alias + ' ')) return action;
  }
  return null;
}

function stableCommenterId(displayName: string): string {
  const identity = displayName
    .normalize('NFD')
    .replace(/[đĐ]/g, 'd')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'viewer';
  return 'simulation:commenter:' + identity;
}

const VIEWERS = Array.from({ length: MAX_SIMULATED_VIEWERS }, (_, index) => {
  const number = String(index + 1).padStart(2, '0');
  return { userId: `simulation:viewer-${number}`, displayName: `Viewer_${number}` };
});

const CHAT_CYCLE: Array<{ viewerIndex: number; action: Exclude<GameAction, 'JOIN' | 'JOIN_BOSS'> }> = [
  { viewerIndex: 0, action: 'ATTACK' },
  { viewerIndex: 1, action: 'GIFT' },
  { viewerIndex: 2, action: 'SKILL' },
  { viewerIndex: 3, action: 'HEAL' },
  { viewerIndex: 4, action: 'DEFEND' },
  { viewerIndex: 5, action: 'GIFT' },
  { viewerIndex: 1, action: 'ATTACK' },
  { viewerIndex: 2, action: 'GIFT' },
  { viewerIndex: 0, action: 'SKILL' },
];

/**
 * Simulation input adapter. It uses exactly the same GameCommandRequest and
 * GameEngine validation path as a future TikTok adapter, but generates local
 * virtual viewers and timed chat-like actions instead of platform events.
 */
export class SimulationAdapter {
  private timer: ReturnType<typeof setInterval> | undefined;
  private running = false;
  private viewerCount = 0;
  private cycleCursor = 0;
  private eventSequence = 0;
  private processing = false;

  constructor(
    private readonly engine: GameEngine,
    private readonly options: { intervalMs?: number } = {},
  ) {}

  handle(request: GameCommandRequest): Promise<ActionResult> {
    return this.engine.submitCommand(request);
  }

  async handleComment(request: SimulationCommentRequest): Promise<SimulationCommentResult> {
    const eventId = typeof request?.eventId === 'string' ? request.eventId.trim() : '';
    const displayName = typeof request?.displayName === 'string' ? request.displayName.trim().slice(0, 24) : '';
    const text = typeof request?.text === 'string' ? request.text.trim().slice(0, 200) : '';
    const receivedAt = Date.now();

    if (!eventId || eventId.length > 128 || !displayName || !text) {
      return {
        eventId: eventId || 'invalid', displayName: displayName || 'Unknown viewer', text, receivedAt,
        status: 'REJECTED', action: null, actionAccepted: false,
        message: 'Nickname hoặc nội dung bình luận không hợp lệ.',
      };
    }

    const action = parseSimulationComment(text);
    if (!action) {
      return {
        eventId, displayName, text, receivedAt, status: 'IGNORED', action: null, actionAccepted: null,
        message: 'Đã nhận comment nhưng không có lệnh game hợp lệ.',
      };
    }

    const result = await this.handle({
      eventId,
      userId: stableCommenterId(displayName),
      displayName,
      action,
    });
    return {
      eventId, displayName, text, receivedAt,
      status: result.accepted ? 'APPLIED' : 'REJECTED',
      action, actionAccepted: result.accepted, message: result.message,
    };
  }

  getStatus(): SimulationStatus {
    return {
      running: this.running,
      viewerCount: this.viewerCount,
      intervalMs: this.options.intervalMs ?? DEFAULT_INTERVAL_MS,
    };
  }

  async start(viewerCount = 6): Promise<SimulationStatus> {
    const count = Math.min(MAX_SIMULATED_VIEWERS, Math.max(1, Math.floor(Number.isFinite(viewerCount) ? viewerCount : 6)));
    this.viewerCount = count;

    const joinedIds = new Set(this.engine.getSnapshot().factionMembers.map((member) => member.id));
    const joins = VIEWERS.slice(0, count)
      .filter((viewer) => !joinedIds.has(viewer.userId))
      .map((viewer) => this.handle({
        eventId: this.nextEventId('join'),
        userId: viewer.userId,
        displayName: viewer.displayName,
        action: Number(viewer.userId.slice(-2)) % 2 === 0 ? 'JOIN_BOSS' : 'JOIN',
      }));
    await Promise.all(joins);

    this.running = true;
    const intervalMs = this.options.intervalMs ?? DEFAULT_INTERVAL_MS;
    if (!this.timer && intervalMs > 0) {
      this.timer = setInterval(() => { void this.tickOnce(); }, intervalMs);
      this.timer.unref?.();
    }
    return this.getStatus();
  }

  stop(): SimulationStatus {
    this.running = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    return this.getStatus();
  }

  /** One deterministic simulated chat event; exposed for tests and diagnostics. */
  async tickOnce(): Promise<ActionResult | null> {
    if (!this.running || this.processing || this.engine.getSnapshot().status !== 'BATTLE') return null;

    const viewers = VIEWERS.slice(0, this.viewerCount);
    if (viewers.length === 0) return null;

    const event = CHAT_CYCLE[this.cycleCursor % CHAT_CYCLE.length];
    this.cycleCursor += 1;
    const viewer = viewers[event.viewerIndex % viewers.length];
    this.processing = true;
    try {
      return await this.handle({
        eventId: this.nextEventId(event.action.toLowerCase()),
        userId: viewer.userId,
        displayName: viewer.displayName,
        action: event.action,
      });
    } finally {
      this.processing = false;
    }
  }

  private nextEventId(kind: string): string {
    this.eventSequence += 1;
    return `simulation-${kind}-${Date.now()}-${this.eventSequence}`;
  }
}
