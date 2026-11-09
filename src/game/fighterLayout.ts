import type { ArenaPlayer, Faction, GameSnapshot } from '../types';
import { MAX_VISIBLE_PLAYERS } from '../types';

export const ARENA_WIDTH = 1600;
export const ARENA_HEIGHT = 900;
export const FIGHTER_FEET_Y = 790;

export interface FighterSlot {
  id: string;
  faction: Faction;
  x: number;
  feetY: number;
  width: number;
  height: number;
  index: number;
  count: number;
}

/** One 1600x900 coordinate system shared by DOM/Spine sprites and Phaser hits. */
export function getFighterSlots(snapshot: Pick<GameSnapshot, 'players'>): FighterSlot[] {
  const teams: Faction[] = ['PLAYER', 'BOSS'];
  return teams.flatMap(faction => {
    const visible = snapshot.players.filter(p => p.faction === faction).slice(0, MAX_VISIBLE_PLAYERS);
    const count = visible.length;
    if (count === 0) return [];
    const spacing = count >= 5 ? 104 : count === 4 ? 128 : count === 3 ? 156 : count === 2 ? 184 : 0;
    const shift = count === 1 ? 100 : count === 2 ? 58 : 0;
    const center = faction === 'PLAYER' ? 435 + shift : 1165 - shift;
    const width = count >= 5 ? 112 : count === 4 ? 138 : count === 3 ? 168 : 190;
    const height = count >= 5 ? 298 : count === 4 ? 316 : count === 3 ? 340 : 370;
    return visible.map((player: ArenaPlayer, index): FighterSlot => ({
      id: player.id, faction, index, count, width, height,
      x: Math.round(center + (index - (count - 1) / 2) * spacing),
      feetY: FIGHTER_FEET_Y,
    }));
  });
}

export function getVisibleTargetSlot(snapshot: Pick<GameSnapshot, 'players'>, targetId: string): FighterSlot | undefined {
  return getFighterSlots(snapshot).find(slot => slot.id === targetId);
}
