import type { ArenaPlayer, GameSnapshot } from '../types';

export type FighterAnimationKind =
  | 'ATTACK' | 'SKILL' | 'DAMAGE' | 'HEAL' | 'HEALED' | 'DEFEND' | 'ULTIMATE' | 'ULTIMATE_HIT';
export interface FighterAnimationEvent {
  sequence: number;
  kind: FighterAnimationKind;
  amount: number;
}
export interface AnimationCursors {
  combat: number;
  support: number;
  faction: number;
}
export function getAnimationCursors(snapshot: GameSnapshot): AnimationCursors {
  return {
    combat: snapshot.combatEvents.at(-1)?.sequence ?? 0,
    support: snapshot.supportEvents.at(-1)?.sequence ?? 0,
    faction: snapshot.factionEffects.at(-1)?.sequence ?? 0,
  };
}
export function getPendingFighterAnimations(
  snapshot: GameSnapshot,
  fighter: Pick<ArenaPlayer, 'id' | 'faction'>,
  previous: AnimationCursors,
): FighterAnimationEvent[] {
  const list: FighterAnimationEvent[] = [];
  for (const e of snapshot.combatEvents) {
    if (e.sequence <= previous.combat) continue;
    if (e.playerId === fighter.id) list.push({ sequence:e.sequence, kind:e.action, amount:e.damage });
    if (e.targetId === fighter.id) list.push({ sequence:e.sequence, kind:'DAMAGE', amount:e.damage });
  }
  for (const e of snapshot.supportEvents) {
    if (e.sequence <= previous.support) continue;
    if (e.playerId === fighter.id) list.push({ sequence:e.sequence, kind:e.action, amount:e.amount });
    if (e.targetId === fighter.id && e.playerId !== fighter.id)
      list.push({ sequence:e.sequence, kind:'HEALED', amount:e.amount });
  }
  for (const e of snapshot.factionEffects) {
    if (e.sequence <= previous.faction) continue;
    list.push({
      sequence:e.sequence,
      kind:e.faction === fighter.faction ? 'ULTIMATE' : 'ULTIMATE_HIT',
      amount:e.value,
    });
  }
  return list.sort((a,b)=>a.sequence-b.sequence);
}
