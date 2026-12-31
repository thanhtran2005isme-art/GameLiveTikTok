export const TAROT_TOPICS = [
  'LOVE',
  'CAREER',
  'MONEY',
  'FAMILY',
  'SELF',
  'FUTURE',
  'STUDY',
  'FRIENDSHIP',
  'GENERAL',
] as const;

export type TarotTopic = (typeof TAROT_TOPICS)[number];
export const TAROT_TOPIC_LABELS: Record<TarotTopic, string> = {
  LOVE: 'Tình yêu', CAREER: 'Sự nghiệp', MONEY: 'Tài chính',
  FAMILY: 'Gia đình', SELF: 'Bản thân', FUTURE: 'Tương lai',
  STUDY: 'Học tập', FRIENDSHIP: 'Bạn bè', GENERAL: 'Tổng quan',
};
export type TarotTier = 'FREE' | 'PRIORITY' | 'PREMIUM';
export type TarotInterpretationDepth = 'STANDARD' | 'DETAILED';
export type TarotCardCount = 3 | 5;

export interface TarotTierPolicy {
  tier: TarotTier;
  cardCount: TarotCardCount;
  interpretationDepth: TarotInterpretationDepth;
}

export interface TarotQueueTicket {
  id: string;
  eventId: string;
  sequence: number;
  queueSequence: number;
  userId: string;
  displayName: string;
  topic: TarotTopic;
  question: string;
  tier: TarotTier;
  giftCoins: number;
  cardCount: TarotCardCount;
  interpretationDepth: TarotInterpretationDepth;
  createdAt: number;
  updatedAt: number;
  queueEnteredAt: number;
}

export interface TarotRequestInput {
  eventId: string;
  userId: string;
  displayName: string;
  topic: TarotTopic;
  question: string;
}

export interface TarotGiftInput {
  eventId: string;
  userId: string;
  displayName: string;
  giftName: string;
  coinValue: number;
  repeatCount?: number;
  topic?: TarotTopic;
  question?: string;
}

export type TarotQueueResultCode =
  | 'QUEUED'
  | 'UPGRADED'
  | 'GIFT_APPLIED'
  | 'CREATED_FROM_GIFT'
  | 'GIFT_PENDING'
  | 'DUPLICATE_EVENT'
  | 'INVALID_REQUEST'
  | 'INVALID_GIFT';

export interface TarotQueueOperationResult {
  accepted: boolean;
  code: TarotQueueResultCode;
  message: string;
  ticket?: TarotQueueTicket;
}

export interface TarotQueueSnapshot {
  activeTicket: TarotQueueTicket | null;
  freeQueue: TarotQueueTicket[];
  paidQueue: TarotQueueTicket[];
  consecutivePaidReadings: number;
  maxConsecutivePaidReadings: number;
  pendingGiftUsers: number;
  waitingCount: number;
}

export type TarotCardOrientation='UPRIGHT'|'REVERSED';
export type TarotCardArcana='MAJOR'|'MINOR';
export type TarotCardSuit='MAJOR'|'WANDS'|'CUPS'|'SWORDS'|'PENTACLES';
export interface TarotCardDefinition{
 id:string;slug:string;nameEn:string;nameVi:string;arcana:TarotCardArcana;suit:TarotCardSuit;rank:string;imagePath:string;
 keywords:Record<TarotCardOrientation,readonly string[]>;meanings:Record<TarotCardOrientation,string>;
}
export interface TarotReadingCard{
 position:number;positionLabel:string;cardId:string;nameEn:string;nameVi:string;imagePath:string;
 orientation:TarotCardOrientation;orientationLabel:string;keywords:readonly string[];generalMeaning:string;topicInterpretation:string;
}
export interface TarotReadingResult{
 id:string;ticketId:string;userId:string;displayName:string;topic:TarotTopic;question:string;tier:TarotTier;interpretationDepth:TarotInterpretationDepth;spreadName:string;
 cardCount:TarotCardCount;cards:TarotReadingCard[];summary:string;advice:string;disclaimer:string;createdAt:number;
}


export interface TarotSimulationCommentInput {
  eventId: string;
  displayName: string;
  topic: TarotTopic;
  question: string;
}

export interface TarotSimulationGiftInput {
  eventId: string;
  displayName: string;
  giftName: string;
  coinValue: number;
  repeatCount?: number;
}

export type TarotSessionOperationCode =
  | TarotQueueResultCode
  | 'SIMULATION_DISABLED'
  | 'STORAGE_ERROR'
  | 'AUTO_ACTIVE'
  | 'READING_STARTED'
  | 'EMPTY_QUEUE'
  | 'ACTIVE_READING'
  | 'CARD_REVEALED'
  | 'ALL_CARDS_REVEALED'
  | 'NO_ACTIVE_READING'
  | 'READING_COMPLETED';

export interface TarotSessionOperationResult {
  accepted: boolean;
  code: TarotSessionOperationCode;
  message: string;
  ticket?: TarotQueueTicket;
  reading?: TarotReadingResult;
}

export interface TarotSessionSnapshot {
  queue: TarotQueueSnapshot;
  activeReading: TarotReadingResult | null;
  revealedCardCount: number;
  completedCount: number;
  lastCompletedReading: TarotReadingResult | null;
}

export type TarotAutoPhase = 'WAITING' | 'PREPARE' | 'DEAL' | 'PRESENT' | 'CLOSE';
export type TarotAutoCommand = 'AUTO' | 'MANUAL' | 'PAUSE' | 'RESUME';
export interface TarotAutoStep {
  readingId: string;
  stepId: number;
  phase: Exclude<TarotAutoPhase, 'WAITING'>;
  revealedCardCount: number;
}
export interface TarotAutoSnapshot {
  mode: 'MANUAL' | 'AUTO';
  paused: boolean;
  ownerId: string | null;
  step: TarotAutoStep | null;
  acknowledged: boolean;
  deadlineAt: number | null;
  fault: string | null;
}
export interface TarotAutoResult {
  accepted: boolean;
  message: string;
  snapshot: TarotAutoSnapshot;
}
export interface TarotAutoAck extends TarotAutoStep {
  success: boolean;
}
