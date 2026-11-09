import type { GameAction } from '../../../shared/types.js';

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

/** Shared command parser for Simulation Mode and real TikTok chat events. */
export function parseGameCommandComment(text: string): GameAction | null {
  const normalized = normalizeComment(text);
  if (!normalized) return null;
  for (const [alias, action] of COMMENT_COMMANDS) {
    if (normalized === alias || normalized.startsWith(alias + ' ')) return action;
  }
  return null;
}
