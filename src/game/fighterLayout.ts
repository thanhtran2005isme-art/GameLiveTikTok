import type { ArenaPlayer, Faction, GameSnapshot } from '../types';
import { MAX_VISIBLE_PLAYERS } from '../types';

export const ARENA_WIDTH = 1600;
export const ARENA_HEIGHT = 900;
export const FIGHTER_FEET_Y = 790;
export const ROSTER_ROTATION_SECONDS = 10;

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

type LayoutSnapshot = Pick<GameSnapshot, 'players'> & Partial<Pick<GameSnapshot, 'status' | 'remainingSeconds'>>;

export function getVisibleTeam(snapshot: LayoutSnapshot, faction: Faction): ArenaPlayer[] {
  const team = snapshot.players.filter(p => p.faction === faction);
  if (team.length <= MAX_VISIBLE_PLAYERS) return team;
  const living = team.filter(p => p.hp > 0);
  const defeated = team.filter(p => p.hp <= 0);
  const rotation = snapshot.status === 'BATTLE' && snapshot.remainingSeconds !== undefined
    ? Math.max(0, Math.floor((180 - snapshot.remainingSeconds) / ROSTER_ROTATION_SECONDS)) : 0;

  // Prioritize active combatants. If more than six are alive, rotate a distinct
  // six-person window every ten seconds; include fallen fighters only if needed.
  if (living.length > MAX_VISIBLE_PLAYERS) {
    const start = (rotation * MAX_VISIBLE_PLAYERS) % living.length;
    return Array.from({ length: MAX_VISIBLE_PLAYERS }, (_, index) => living[(start + index) % living.length]);
  }
  if (living.length === MAX_VISIBLE_PLAYERS) return living;
  const remaining = MAX_VISIBLE_PLAYERS - living.length;
  const start = defeated.length ? (rotation * remaining) % defeated.length : 0;
  return [...living, ...Array.from({ length: Math.min(remaining, defeated.length) },
    (_, index) => defeated[(start + index) % defeated.length])];
}

/** One 1600x900 coordinate system shared by DOM/Spine sprites and Phaser hits. */
export function getFighterSlots(snapshot: LayoutSnapshot): FighterSlot[] {
  const teams: Faction[] = ['PLAYER', 'BOSS'];
  return teams.flatMap(faction => {
    const visible = getVisibleTeam(snapshot, faction);
    const count = visible.length;
    if (count === 0) return [];
    const spacing = count >= 5 ? 104 : count === 4 ? 128 : count === 3 ? 156 : count === 2 ? 184 : 0;
    const shift = count === 1 ? 100 : count === 2 ? 58 : 0;
    const center = faction === 'PLAYER' ? 435 + shift : 1165 - shift;
    const width = count >= 5 ? 112 : count === 4 ? 138 : count === 3 ? 168 : 190;
    const height = count >= 5 ? 298 : count === 4 ? 316 : count === 3 ? 340 : 370;
    return visible.map((player, index): FighterSlot => ({
      id: player.id, faction, index, count, width, height,
      x: Math.round(center + (index - (count - 1) / 2) * spacing),
      feetY: FIGHTER_FEET_Y,
    }));
  });
}

export function getVisibleTargetSlot(snapshot: LayoutSnapshot, targetId: string): FighterSlot | undefined {
  return getFighterSlots(snapshot).find(slot => slot.id === targetId);
}
