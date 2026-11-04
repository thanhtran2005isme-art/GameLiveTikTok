export type GameStatus = 'LOBBY' | 'BATTLE' | 'VICTORY' | 'DEFEAT';
export type PlayerRole = 'WARRIOR' | 'HEALER' | 'GUARDIAN';
export type DemoAction = 'JOIN' | 'ATTACK' | 'HEAL' | 'DEFEND' | 'GIFT';

export interface ArenaPlayer {
  id: string;
  displayName: string;
  role: PlayerRole;
  damage: number;
  healing: number;
  color: number;
}

export interface FeedItem {
  id: string;
  time: string;
  user: string;
  message: string;
  kind: 'join' | 'attack' | 'heal' | 'defend' | 'gift' | 'system' | 'error';
}

export interface GameSnapshot {
  status: GameStatus;
  round: number;
  bossName: string;
  bossSubtitle: string;
  bossHp: number;
  bossMaxHp: number;
  teamHp: number;
  teamShield: number;
  teamEnergy: number;
  remainingSeconds: number;
  players: ArenaPlayer[];
  feed: FeedItem[];
  actionSequence: number;
  latestAction: DemoAction | null;
  totalDamage: number;
}

export interface BroadcastMessage {
  type: 'snapshot' | 'display-ready';
  snapshot?: GameSnapshot;
}

export const BROADCAST_CHANNEL = 'boss-battle-live:v1';
export const MAX_VISIBLE_PLAYERS = 12;