import type { TarotAutoAck, TarotAutoCommand, TarotAutoResult, TarotAutoSnapshot } from './tarot-types.js';
import type { TarotTier, TarotTopic, TarotSessionOperationResult, TarotSessionSnapshot, TarotSimulationCommentInput, TarotSimulationGiftInput } from './tarot-types.js';

export type GameStatus = 'LOBBY' | 'BATTLE' | 'VICTORY' | 'DEFEAT' | 'DRAW';
export type PlayerRole = 'WARRIOR' | 'HEALER' | 'GUARDIAN';
export type Faction = 'PLAYER' | 'BOSS';
export type CharacterModelId = 'zoro';
export type GameAction = 'JOIN' | 'JOIN_BOSS' | 'ATTACK' | 'SKILL' | 'HEAL' | 'DEFEND' | 'GIFT';
export type FeedKind = 'join' | 'faction' | 'attack' | 'heal' | 'defend' | 'gift' | 'boss' | 'system' | 'error';

export interface ArenaPlayer {
  id: string;
  displayName: string;
  faction: Faction;
  characterId: CharacterModelId;
  role: PlayerRole;
  hp: number;
  maxHp: number;
  shield: number;
  damage: number;
  healing: number;
  support: number;
  joinedAt: number;
  color: number;
  cooldowns: Partial<Record<GameAction, number>>;
  nextAutoAttackAt: number;
  nextAutoSkillAt: number;
}

export interface FactionMember {
  id: string;
  displayName: string;
  faction: Faction;
  contribution: number;
  joinedAt: number;
}

export interface FactionEffect {
  sequence: number;
  faction: Faction;
  action: 'ULTIMATE';
  value: number;
  at: number;
}

export interface FeedItem {
  id: string;
  time: string;
  user: string;
  message: string;
  kind: FeedKind;
}

export interface CombatEvent {
  sequence: number;
  playerId: string;
  targetId: string;
  faction: Faction;
  action: 'ATTACK' | 'SKILL';
  damage: number;
  at: number;
}

export interface SupportEvent {
  sequence: number;
  playerId: string;
  targetId: string;
  faction: Faction;
  action: 'HEAL' | 'DEFEND';
  amount: number; // Actual healed HP / shield granted, not requested amount.
  at: number;
}

export interface GameSnapshot {
  status: GameStatus;
  winner: Faction | 'DRAW' | null;
  round: number;
  bossName: string;
  bossSubtitle: string;
  bossHp: number;
  bossMaxHp: number;
  teamHp: number;
  teamShield: number;
  bossTeamHp: number;
  bossTeamShield: number;
  playerEnergy: number;
  bossEnergy: number;
  playerEnergyReadyAt: number | null;
  bossEnergyReadyAt: number | null;
  factionMembers: FactionMember[];
  factionEffects: FactionEffect[];
  remainingSeconds: number;
  players: ArenaPlayer[];
  feed: FeedItem[];
  actionSequence: number;
  latestAction: GameAction | null;
  latestActorId: string | null;
  combatEvents: CombatEvent[];
  supportEvents: SupportEvent[];
  totalDamage: number;
  lastTickAt: number;
  nextBossAttackAt: number;
  bossAttackCount: number;
  bossTargetCursor: number;
}

export interface GameCommandRequest {
  eventId: string;
  userId: string;
  displayName: string;
  action: GameAction;
}

export type ActionResultCode =
  | 'ACCEPTED'
  | 'INVALID_REQUEST'
  | 'INVALID_ACTION'
  | 'DUPLICATE_EVENT'
  | 'QUEUE_FULL'
  | 'RATE_LIMITED'
  | 'ALREADY_JOINED'
  | 'PLAYER_LIMIT_REACHED'
  | 'NOT_IN_BATTLE'
  | 'NOT_JOINED'
  | 'PLAYER_DEFEATED'
  | 'COOLDOWN'
  | 'TEAM_FULL'
  | 'NO_SHIELD_NEEDED'
  | 'FACTION_LOCKED'
  | 'FACTION_REQUIRED'
  | 'FACTION_LIMIT_REACHED';

export interface ActionResult {
  eventId: string;
  accepted: boolean;
  code: ActionResultCode;
  message: string;
  action?: GameAction;
  retryAfterMs?: number;
}

export interface AdminResult {
  accepted: boolean;
  code: 'ACCEPTED' | 'INVALID_STATE' | 'NO_PLAYERS';
  message: string;
}

export interface SimulationStatus {
  running: boolean;
  viewerCount: number;
  intervalMs: number;
}

export type TikTokLiveState = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'RECONNECTING' | 'ERROR';
export type TikTokEventKind = 'CHAT' | 'LIKE' | 'GIFT';

export interface TikTokLiveStatus {
  state: TikTokLiveState;
  enabled: boolean;
  username: string | null;
  roomId: string | null;
  lastEventAt: number | null;
  lastEventType: TikTokEventKind | null;
  lastEventSummary: string | null;
  eventsReceived: number;
  commandsApplied: number;
  commandsRejected: number;
  commentsIgnored: number;
  duplicateEvents: number;
  likesTotal: number;
  likeMilestones: number;
  likeMilestoneSize: number;
  giftStreaksCompleted: number;
  giftItemsCompleted: number;
  lastError: string | null;
  reconnectAttempt: number;
  nextReconnectAt: number | null;
}

export interface SimulationCommentRequest {
  eventId: string;
  displayName: string;
  text: string;
}

export interface SimulationCommentResult {
  eventId: string;
  displayName: string;
  text: string;
  receivedAt: number;
  status: 'APPLIED' | 'IGNORED' | 'REJECTED';
  action: GameAction | null;
  actionAccepted: boolean | null;
  message: string;
}

export interface ServerToClientEvents {
  'game:snapshot': (snapshot: GameSnapshot) => void;
  'game:action-result': (result: ActionResult) => void;
  'game:admin-result': (result: AdminResult) => void;
  'server:status': (status: { state: 'online'; phase: 'mvp2' | 'mvp2.6' | 'mvp3'; queueDepth: number }) => void;
  'simulation:status': (status: SimulationStatus) => void;
  'tarot:auto:snapshot': (snapshot: TarotAutoSnapshot) => void;
  'tarot:snapshot': (snapshot: TarotSessionSnapshot) => void;
  'tarot:tiktok:snapshot': (snapshot: TarotTikTokSnapshot) => void;
}

export interface ClientToServerEvents {
  'game:command': (request: GameCommandRequest) => void;
  'admin:start': () => void;
  'admin:reset': () => void;
  'admin:simulation:start': (viewerCount: number) => void;
  'admin:simulation:stop': () => void;
  'simulation:comment:send': (request: SimulationCommentRequest, acknowledge: (result: SimulationCommentResult) => void) => void;
  'tarot:comment:send': (request: TarotSimulationCommentInput, acknowledge: (result: TarotSessionOperationResult) => void) => void;
  'tarot:tiktok:connect': (username: string, acknowledge: (result: TarotTikTokControlResult) => void) => void;
  'tarot:tiktok:disconnect': (acknowledge: (result: TarotTikTokControlResult) => void) => void;
  'tarot:gift:send': (request: TarotSimulationGiftInput, acknowledge: (result: TarotSessionOperationResult) => void) => void;
  'tarot:auto:control': (command: TarotAutoCommand, acknowledge: (result: TarotAutoResult) => void) => void;
  'tarot:auto:overlay-ready': (ready: boolean, acknowledge: (result: TarotAutoResult) => void) => void;
  'tarot:auto:step-done': (step: TarotAutoAck, acknowledge: (result: TarotAutoResult) => void) => void;
  'tarot:admin:next': (acknowledge: (result: TarotSessionOperationResult) => void) => void;
  'tarot:admin:reveal-next': (acknowledge: (result: TarotSessionOperationResult) => void) => void;
  'tarot:admin:finish': (acknowledge: (result: TarotSessionOperationResult) => void) => void;
}

export interface InterServerEvents {}

export interface SocketData {}

export const MAX_VISIBLE_PLAYERS = 6;

export type TarotTikTokConnectionState = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'RECONNECTING' | 'ERROR';
export type TarotTikTokEventKind = 'CHAT' | 'GIFT' | 'MEMBER' | 'VIEWERS' | 'LIKE' | 'FOLLOW' | 'SHARE';

export interface TarotTikTokUser {
  id: string | null;
  username: string | null;
  nickname: string;
  avatarUrl: string | null;
}

export interface TarotTikTokGift {
  giftId: string | null;
  name: string;
  diamondCount: number | null;
  repeatCount: number | null;
  totalDiamonds: number | null;
}

export interface TarotTikTokCommentOutcome {
  status: 'QUEUED' | 'IGNORED' | 'INVALID' | 'COOLDOWN' | 'DUPLICATE' | 'REJECTED';
  message: string;
  topic?: TarotTopic;
  ticketId?: string;
  retryAfterMs?: number;
}

export interface TarotTikTokGiftOutcome {
  status: 'UPGRADED' | 'APPLIED' | 'PENDING' | 'DUPLICATE' | 'REJECTED' | 'TELEMETRY';
  message: string;
  ticketId?: string;
  tier?: TarotTier;
  giftCoins?: number;
}

export interface TarotTikTokEvent {
  id: string;
  kind: TarotTikTokEventKind;
  user: TarotTikTokUser | null;
  text: string;
  gift?: TarotTikTokGift;
  giftOutcome?: TarotTikTokGiftOutcome;
  commentOutcome?: TarotTikTokCommentOutcome;
  createdAt: number;
}

export interface TarotTikTokViewer extends TarotTikTokUser {
  firstSeenAt: number;
  lastSeenAt: number;
  lastActivity: TarotTikTokEventKind;
  comments: number;
  gifts: number;
  diamonds: number;
}

export interface TarotTikTokStatus {
  state: TarotTikTokConnectionState;
  username: string | null;
  roomId: string | null;
  viewerCount: number;
  viewerUpdatedAt: number | null;
  viewerCountSource: 'INITIAL' | 'ROOM_USER' | 'ROOM_INFO' | null;
  viewerRefreshError: string | null;
  connectedAt: number | null;
  lastEventAt: number | null;
  lastEventType: TarotTikTokEventKind | null;
  lastError: string | null;
  eventsReceived: number;
  commentsReceived: number;
  requestsQueued: number;
  commentsIgnored: number;
  requestsRejected: number;
  giftsReceived: number;
  giftItemsReceived: number;
  giftDiamondsReceived: number;
  giftsApplied: number;
  giftsRejected: number;
  membersJoined: number;
  likesReceived: number;
  followsReceived: number;
  sharesReceived: number;
  duplicateEvents: number;
  reconnectAttempt: number;
  nextReconnectAt: number | null;
}

export interface TarotTikTokSnapshot {
  status: TarotTikTokStatus;
  recentEvents: TarotTikTokEvent[];
  recentChats: TarotTikTokEvent[];
  recentGifts: TarotTikTokEvent[];
  recentViewers: TarotTikTokViewer[];
}

export interface TarotTikTokControlResult {
  accepted: boolean;
  message: string;
  snapshot: TarotTikTokSnapshot;
}
