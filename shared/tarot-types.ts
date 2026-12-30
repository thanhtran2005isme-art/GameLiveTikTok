export const TAROT_TOPICS = [
  'LOVE',
  'CAREER',
  'MONEY',
  'FAMILY',
  'SELF',
  'FUTURE',
] as const;

export type TarotTopic = (typeof TAROT_TOPICS)[number];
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
