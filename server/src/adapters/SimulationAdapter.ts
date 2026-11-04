import type { ActionResult, GameAction, GameCommandRequest, SimulationStatus } from '../../../shared/types.js';
import type { GameEngine } from '../game/GameEngine.js';

const MAX_SIMULATED_VIEWERS = 12;
const DEFAULT_INTERVAL_MS = 2_500;

const VIEWERS = Array.from({ length: MAX_SIMULATED_VIEWERS }, (_, index) => {
  const number = String(index + 1).padStart(2, '0');
  return { userId: `simulation:viewer-${number}`, displayName: `Viewer_${number}` };
});

const CHAT_CYCLE: Array<{ viewerIndex: number; action: Exclude<GameAction, 'JOIN'> }> = [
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

    const joinedIds = new Set(this.engine.getSnapshot().players.map((player) => player.id));
    const joins = VIEWERS.slice(0, count)
      .filter((viewer) => !joinedIds.has(viewer.userId))
      .map((viewer) => this.handle({
        eventId: this.nextEventId('join'),
        userId: viewer.userId,
        displayName: viewer.displayName,
        action: 'JOIN',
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
