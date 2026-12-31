import {
  TAROT_TOPICS,
  type TarotGiftInput,
  type TarotQueueOperationResult,
  type TarotQueueSnapshot,
  type TarotQueueTicket,
  type TarotRequestInput,
  type TarotTier,
  type TarotTierPolicy,
  type TarotTopic,
} from '../../../shared/tarot-types.js';

export interface QueueManagerOptions {
  priorityMinCoins?: number;
  premiumMinCoins?: number;
  maxConsecutivePaidReadings?: number;
  now?: () => number;
}

export interface QueueCheckpoint {
  freeQueue: TarotQueueTicket[];
  paidQueue: TarotQueueTicket[];
  activeTicket: TarotQueueTicket | null;
  processedEventIds: string[];
  pendingGiftBalances: [string, number][];
  consecutivePaidReadings: number;
  nextSequence: number;
  nextQueueSequence: number;
  nextTicketNumber: number;
}

interface PendingGiftBalance {
  coins: number;
}

const DEFAULT_PRIORITY_MIN_COINS = 1;
const DEFAULT_PREMIUM_MIN_COINS = 10;
const DEFAULT_MAX_CONSECUTIVE_PAID = 2;
const MAX_EVENT_ID_LENGTH = 128;
const MAX_USER_ID_LENGTH = 128;
const MAX_DISPLAY_NAME_LENGTH = 80;
const MAX_QUESTION_LENGTH = 500;
const MAX_GIFT_NAME_LENGTH = 80;
const MAX_REPEAT_COUNT = 100_000;

const TIER_POLICY: Record<TarotTier, TarotTierPolicy> = {
  FREE: { tier: 'FREE', cardCount: 3, interpretationDepth: 'STANDARD' },
  PRIORITY: { tier: 'PRIORITY', cardCount: 3, interpretationDepth: 'STANDARD' },
  PREMIUM: { tier: 'PREMIUM', cardCount: 5, interpretationDepth: 'DETAILED' },
};

const PAID_TIER_RANK: Record<'PRIORITY' | 'PREMIUM', number> = {
  PREMIUM: 0,
  PRIORITY: 1,
};

function isTarotTopic(value: unknown): value is TarotTopic {
  return typeof value === 'string' && (TAROT_TOPICS as readonly string[]).includes(value);
}

function isNonEmptyString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

function cloneTicket(ticket: TarotQueueTicket): TarotQueueTicket {
  return { ...ticket };
}

export class QueueManager {
  private readonly priorityMinCoins: number;
  private readonly premiumMinCoins: number;
  private readonly maxConsecutivePaidReadings: number;
  private readonly now: () => number;

  private readonly freeQueue: TarotQueueTicket[] = [];
  private readonly paidQueue: TarotQueueTicket[] = [];
  private readonly processedEventIds = new Set<string>();
  private readonly pendingGiftBalances = new Map<string, PendingGiftBalance>();

  private activeTicket: TarotQueueTicket | null = null;
  private consecutivePaidReadings = 0;
  private nextSequence = 1;
  private nextQueueSequence = 1;
  private nextTicketNumber = 1;

  constructor(options: QueueManagerOptions = {}) {
    this.priorityMinCoins = options.priorityMinCoins ?? DEFAULT_PRIORITY_MIN_COINS;
    this.premiumMinCoins = options.premiumMinCoins ?? DEFAULT_PREMIUM_MIN_COINS;
    this.maxConsecutivePaidReadings = options.maxConsecutivePaidReadings ?? DEFAULT_MAX_CONSECUTIVE_PAID;
    this.now = options.now ?? Date.now;

    if (!Number.isSafeInteger(this.priorityMinCoins) || this.priorityMinCoins < 1) {
      throw new Error('priorityMinCoins must be a positive safe integer.');
    }
    if (!Number.isSafeInteger(this.premiumMinCoins) || this.premiumMinCoins <= this.priorityMinCoins) {
      throw new Error('premiumMinCoins must be greater than priorityMinCoins.');
    }
    if (!Number.isSafeInteger(this.maxConsecutivePaidReadings) || this.maxConsecutivePaidReadings < 1) {
      throw new Error('maxConsecutivePaidReadings must be a positive safe integer.');
    }
  }

  addRequest(input: TarotRequestInput): TarotQueueOperationResult {
    const eventId = typeof input?.eventId === 'string' ? input.eventId.trim() : '';
    const userId = typeof input?.userId === 'string' ? input.userId.trim() : '';
    const displayName = typeof input?.displayName === 'string' ? input.displayName.trim() : '';
    const question = typeof input?.question === 'string' ? input.question.trim() : '';

    if (
      !isNonEmptyString(eventId, MAX_EVENT_ID_LENGTH)
      || !isNonEmptyString(userId, MAX_USER_ID_LENGTH)
      || !isNonEmptyString(displayName, MAX_DISPLAY_NAME_LENGTH)
      || !isTarotTopic(input?.topic)
      || !isNonEmptyString(question, MAX_QUESTION_LENGTH)
    ) {
      return this.result(false, 'INVALID_REQUEST', 'Yêu cầu Tarot thiếu hoặc sai thông tin.');
    }

    if (this.processedEventIds.has(eventId)) {
      return this.result(false, 'DUPLICATE_EVENT', 'Sự kiện đăng ký này đã được xử lý.');
    }

    const now = this.now();
    const pendingCoins = this.pendingGiftBalances.get(userId)?.coins ?? 0;
    this.pendingGiftBalances.delete(userId);

    const ticket = this.createTicket({
      eventId,
      userId,
      displayName,
      topic: input.topic,
      question,
      giftCoins: pendingCoins,
      now,
    });

    this.enqueue(ticket);
    this.processedEventIds.add(eventId);

    return {
      accepted: true,
      code: 'QUEUED',
      message: this.describeQueuedTicket(ticket),
      ticket: cloneTicket(ticket),
    };
  }

  applyGift(input: TarotGiftInput): TarotQueueOperationResult {
    const eventId = typeof input?.eventId === 'string' ? input.eventId.trim() : '';
    const userId = typeof input?.userId === 'string' ? input.userId.trim() : '';
    const displayName = typeof input?.displayName === 'string' ? input.displayName.trim() : '';
    const giftName = typeof input?.giftName === 'string' ? input.giftName.trim() : '';
    const repeatCount = input?.repeatCount ?? 1;
    const hasTopic = input?.topic !== undefined;
    const hasQuestion = input?.question !== undefined;
    const question = typeof input?.question === 'string' ? input.question.trim() : '';

    if (
      !isNonEmptyString(eventId, MAX_EVENT_ID_LENGTH)
      || !isNonEmptyString(userId, MAX_USER_ID_LENGTH)
      || !isNonEmptyString(displayName, MAX_DISPLAY_NAME_LENGTH)
      || !isNonEmptyString(giftName, MAX_GIFT_NAME_LENGTH)
      || !Number.isSafeInteger(input?.coinValue)
      || input.coinValue <= 0
      || !Number.isSafeInteger(repeatCount)
      || repeatCount < 1
      || repeatCount > MAX_REPEAT_COUNT
      || !Number.isSafeInteger(input.coinValue * repeatCount)
      || (hasTopic && !isTarotTopic(input.topic))
      || (hasTopic !== hasQuestion)
      || (hasQuestion && !isNonEmptyString(question, MAX_QUESTION_LENGTH))
    ) {
      return this.result(false, 'INVALID_GIFT', 'Thông tin quà tặng không hợp lệ.');
    }

    if (this.processedEventIds.has(eventId)) {
      return this.result(false, 'DUPLICATE_EVENT', 'Sự kiện quà tặng này đã được xử lý.');
    }

    const now = this.now();
    const addedCoins = input.coinValue * repeatCount;
    const waitingTicket = this.findOldestWaitingTicket(userId);

    if (waitingTicket) {
      const previousTier = waitingTicket.tier;
      const nextGiftCoins = waitingTicket.giftCoins + addedCoins;
      if (!Number.isSafeInteger(nextGiftCoins)) {
        return this.result(false, 'INVALID_GIFT', 'Tổng giá trị quà vượt giới hạn hợp lệ.');
      }

      const nextTier = this.classifyTier(nextGiftCoins);
      waitingTicket.giftCoins = nextGiftCoins;
      waitingTicket.updatedAt = now;

      if (nextTier !== previousTier) {
        this.removeFromQueues(waitingTicket.id);
        this.applyTierPolicy(waitingTicket, nextTier);
        waitingTicket.queueEnteredAt = now;
        waitingTicket.queueSequence = this.nextQueueSequence++;
        this.enqueue(waitingTicket);
      }

      this.processedEventIds.add(eventId);
      return {
        accepted: true,
        code: nextTier === previousTier ? 'GIFT_APPLIED' : 'UPGRADED',
        message: nextTier === previousTier
          ? 'Đã cộng giá trị quà vào yêu cầu đang chờ.'
          : 'Yêu cầu đã được nâng lên cấp ' + nextTier + '.',
        ticket: cloneTicket(waitingTicket),
      };
    }

    const pendingCoins = this.pendingGiftBalances.get(userId)?.coins ?? 0;
    const totalCoins = pendingCoins + addedCoins;
    if (!Number.isSafeInteger(totalCoins)) {
      return this.result(false, 'INVALID_GIFT', 'Tổng giá trị quà vượt giới hạn hợp lệ.');
    }

    if (hasTopic && hasQuestion) {
      this.pendingGiftBalances.delete(userId);
      const ticket = this.createTicket({
        eventId,
        userId,
        displayName,
        topic: input.topic!,
        question,
        giftCoins: totalCoins,
        now,
      });
      this.enqueue(ticket);
      this.processedEventIds.add(eventId);
      return {
        accepted: true,
        code: 'CREATED_FROM_GIFT',
        message: 'Đã tạo yêu cầu Tarot từ quà tặng.',
        ticket: cloneTicket(ticket),
      };
    }

    this.pendingGiftBalances.set(userId, { coins: totalCoins });
    this.processedEventIds.add(eventId);
    return {
      accepted: true,
      code: 'GIFT_PENDING',
      message: 'Đã ghi nhận quà. Người xem cần gửi chủ đề và câu hỏi để tạo lượt xem.',
    };
  }

  startNext(): TarotQueueTicket | null {
    if (this.activeTicket) return null;

    let nextTicket: TarotQueueTicket | undefined;
    const hasFree = this.freeQueue.length > 0;
    const hasPaid = this.paidQueue.length > 0;
    const shouldServeFree = hasFree && (!hasPaid || this.consecutivePaidReadings >= this.maxConsecutivePaidReadings);

    if (shouldServeFree) {
      nextTicket = this.freeQueue.shift();
      this.consecutivePaidReadings = 0;
    } else if (hasPaid) {
      nextTicket = this.paidQueue.shift();
      this.consecutivePaidReadings += 1;
    } else if (hasFree) {
      nextTicket = this.freeQueue.shift();
      this.consecutivePaidReadings = 0;
    }

    if (!nextTicket) return null;
    this.activeTicket = nextTicket;
    return cloneTicket(nextTicket);
  }

  completeActive(): TarotQueueTicket | null {
    if (!this.activeTicket) return null;
    const completed = cloneTicket(this.activeTicket);
    this.activeTicket = null;
    return completed;
  }

  getActiveTicket(): TarotQueueTicket | null {
    return this.activeTicket ? cloneTicket(this.activeTicket) : null;
  }

  getSnapshot(): TarotQueueSnapshot {
    return {
      activeTicket: this.activeTicket ? cloneTicket(this.activeTicket) : null,
      freeQueue: this.freeQueue.map(cloneTicket),
      paidQueue: this.paidQueue.map(cloneTicket),
      consecutivePaidReadings: this.consecutivePaidReadings,
      maxConsecutivePaidReadings: this.maxConsecutivePaidReadings,
      pendingGiftUsers: this.pendingGiftBalances.size,
      waitingCount: this.freeQueue.length + this.paidQueue.length,
    };
  }

  exportCheckpoint(): QueueCheckpoint {
    return { freeQueue: this.freeQueue.map(cloneTicket), paidQueue: this.paidQueue.map(cloneTicket),
      activeTicket: this.getActiveTicket(), processedEventIds: [...this.processedEventIds],
      pendingGiftBalances: [...this.pendingGiftBalances].map(([id, balance]) => [id, balance.coins]),
      consecutivePaidReadings: this.consecutivePaidReadings, nextSequence: this.nextSequence,
      nextQueueSequence: this.nextQueueSequence, nextTicketNumber: this.nextTicketNumber };
  }

  restoreCheckpoint(state: QueueCheckpoint): void {
    this.freeQueue.length = 0; for (const t of state.freeQueue) this.freeQueue.push(cloneTicket(t));
    this.paidQueue.length = 0; for (const t of state.paidQueue) this.paidQueue.push(cloneTicket(t));
    this.activeTicket = state.activeTicket ? cloneTicket(state.activeTicket) : null;
    this.processedEventIds.clear(); for (const id of state.processedEventIds) this.processedEventIds.add(id);
    this.pendingGiftBalances.clear(); for (const [id, coins] of state.pendingGiftBalances) this.pendingGiftBalances.set(id, { coins });
    this.consecutivePaidReadings = state.consecutivePaidReadings;
    this.nextSequence = state.nextSequence; this.nextQueueSequence = state.nextQueueSequence;
    this.nextTicketNumber = state.nextTicketNumber;
  }

  getPendingGiftCoins(userId: string): number {
    return this.pendingGiftBalances.get(userId)?.coins ?? 0;
  }

  private createTicket(input: {
    eventId: string;
    userId: string;
    displayName: string;
    topic: TarotTopic;
    question: string;
    giftCoins: number;
    now: number;
  }): TarotQueueTicket {
    const sequence = this.nextSequence;
    this.nextSequence += 1;
    const tier = this.classifyTier(input.giftCoins);
    const policy = TIER_POLICY[tier];
    const queueSequence = tier === 'FREE' ? sequence : this.nextQueueSequence++;
    const ticket: TarotQueueTicket = {
      id: 'tarot-' + String(this.nextTicketNumber).padStart(6, '0'),
      eventId: input.eventId,
      sequence,
      queueSequence,
      userId: input.userId,
      displayName: input.displayName,
      topic: input.topic,
      question: input.question,
      tier,
      giftCoins: input.giftCoins,
      cardCount: policy.cardCount,
      interpretationDepth: policy.interpretationDepth,
      createdAt: input.now,
      updatedAt: input.now,
      queueEnteredAt: input.now,
    };
    this.nextTicketNumber += 1;
    return ticket;
  }

  private classifyTier(giftCoins: number): TarotTier {
    if (giftCoins >= this.premiumMinCoins) return 'PREMIUM';
    if (giftCoins >= this.priorityMinCoins) return 'PRIORITY';
    return 'FREE';
  }

  private applyTierPolicy(ticket: TarotQueueTicket, tier: TarotTier): void {
    const policy = TIER_POLICY[tier];
    ticket.tier = tier;
    ticket.cardCount = policy.cardCount;
    ticket.interpretationDepth = policy.interpretationDepth;
  }

  private enqueue(ticket: TarotQueueTicket): void {
    if (ticket.tier === 'FREE') {
      this.freeQueue.push(ticket);
      this.freeQueue.sort((a, b) => a.sequence - b.sequence);
      return;
    }

    this.paidQueue.push(ticket);
    this.sortPaidQueue();
  }

  private sortPaidQueue(): void {
    this.paidQueue.sort((a, b) => {
      const tierOrder = PAID_TIER_RANK[a.tier as 'PRIORITY' | 'PREMIUM']
        - PAID_TIER_RANK[b.tier as 'PRIORITY' | 'PREMIUM'];
      return tierOrder || a.queueSequence - b.queueSequence;
    });
  }

  private findOldestWaitingTicket(userId: string): TarotQueueTicket | undefined {
    return [...this.freeQueue, ...this.paidQueue]
      .filter((ticket) => ticket.userId === userId)
      .sort((a, b) => a.sequence - b.sequence)[0];
  }

  private removeFromQueues(ticketId: string): void {
    const freeIndex = this.freeQueue.findIndex((ticket) => ticket.id === ticketId);
    if (freeIndex >= 0) this.freeQueue.splice(freeIndex, 1);

    const paidIndex = this.paidQueue.findIndex((ticket) => ticket.id === ticketId);
    if (paidIndex >= 0) this.paidQueue.splice(paidIndex, 1);
  }

  private describeQueuedTicket(ticket: TarotQueueTicket): string {
    return ticket.tier === 'PREMIUM'
      ? 'Đã xếp hàng PREMIUM: trải 5 lá và giải nghĩa chuyên sâu.'
      : ticket.tier === 'PRIORITY'
        ? 'Đã xếp hàng PRIORITY: ưu tiên, trải 3 lá.'
        : 'Đã xếp hàng FREE: trải 3 lá theo thứ tự đăng ký.';
  }

  private result(
    accepted: boolean,
    code: TarotQueueOperationResult['code'],
    message: string,
  ): TarotQueueOperationResult {
    return { accepted, code, message };
  }
}
