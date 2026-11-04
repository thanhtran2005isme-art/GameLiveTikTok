import type { ActionResult, GameCommandRequest } from '../../../shared/types.js';
import type { GameEngine } from '../game/GameEngine.js';

/**
 * Browser-based demo controls use this adapter. A future TikTok adapter will
 * normalize platform events and pass the same internal command contract to
 * the GameEngine, without coupling the rules to a TikTok library payload.
 */
export class SimulationAdapter {
  constructor(private readonly engine: GameEngine) {}

  handle(request: GameCommandRequest): Promise<ActionResult> {
    return this.engine.submitCommand(request);
  }
}
