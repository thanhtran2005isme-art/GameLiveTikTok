import type { ArenaPlayer, GameSnapshot } from '../types';

export type FighterVisualState = 'READY' | 'FIGHTING' | 'DEAD' | 'WIN' | 'LOST' | 'DRAW';

export function getFighterVisualState(
  snapshot: Pick<GameSnapshot, 'status' | 'winner'>,
  player: Pick<ArenaPlayer, 'faction' | 'hp'>,
): FighterVisualState {
  // Per-character defeat takes precedence over faction victory.
  if (player.hp <= 0) return 'DEAD';
  if (snapshot.status === 'LOBBY') return 'READY';
  if (snapshot.status === 'BATTLE') return 'FIGHTING';
  if (snapshot.winner === 'DRAW' || snapshot.status === 'DRAW') return 'DRAW';
  if (snapshot.winner === player.faction) return 'WIN';
  return 'LOST';
}

export function getFighterHpState(player: Pick<ArenaPlayer, 'hp' | 'maxHp'>): 'dead' | 'critical' | 'wounded' | 'healthy' {
  if (player.hp <= 0) return 'dead';
  if (player.maxHp <= 0) return 'dead';
  const ratio = player.hp / player.maxHp;
  if (ratio <= 0.3) return 'critical';
  if (ratio <= 0.6) return 'wounded';
  return 'healthy';
}
