import type {
  TarotReadingResult,
  TarotRequestInput,
  TarotGiftInput,
  TarotSessionOperationResult,
  TarotSessionSnapshot,
  TarotSimulationCommentInput,
  TarotSimulationGiftInput,
} from '../../../shared/tarot-types.js';
import { QueueManager } from './QueueManager.js';
import { ReadingEngine } from './ReadingEngine.js';

export interface TarotSessionOptions {
  queueManager?: QueueManager;
  readingEngine?: ReadingEngine;
}

function simulationUserId(displayName: string): string {
  const identity = displayName.normalize('NFD')
    .replace(/[đĐ]/g, 'd')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'viewer';
  return 'simulation:tarot:' + identity;
}

function cloneReading(reading: TarotReadingResult | null): TarotReadingResult | null {
  if (!reading) return null;
  return { ...reading, cards: reading.cards.map(card => ({ ...card, keywords: [...card.keywords] })) };
}

export class TarotSession {
  private readonly queue: QueueManager;
  private readonly readingEngine: ReadingEngine;
  private activeReading: TarotReadingResult | null = null;
  private revealedCardCount = 0;
  private completedCount = 0;
  private lastCompletedReading: TarotReadingResult | null = null;

  constructor(options: TarotSessionOptions = {}) {
    this.queue = options.queueManager ?? new QueueManager();
    this.readingEngine = options.readingEngine ?? new ReadingEngine();
  }

  addComment(input: TarotSimulationCommentInput): TarotSessionOperationResult {
    const displayName = typeof input?.displayName === 'string' ? input.displayName.trim() : '';
    if (!displayName) return { accepted: false, code: 'INVALID_REQUEST', message: 'Hãy nhập nickname người xem.' };
    return this.queue.addRequest({
      eventId: input?.eventId,
      userId: simulationUserId(displayName),
      displayName,
      topic: input?.topic,
      question: input?.question,
    });
  }

  // Server-only entry point. Never accept platform identity from a client socket.
  addLiveComment(input: TarotRequestInput): TarotSessionOperationResult {
    return this.queue.addRequest(input);
  }

  applyGift(input: TarotSimulationGiftInput): TarotSessionOperationResult {
    const displayName = typeof input?.displayName === 'string' ? input.displayName.trim() : '';
    if (!displayName) return { accepted: false, code: 'INVALID_GIFT', message: 'Hãy nhập nickname người tặng quà.' };
    return this.queue.applyGift({
      eventId: input?.eventId,
      userId: simulationUserId(displayName),
      displayName,
      giftName: input?.giftName,
      coinValue: input?.coinValue,
      repeatCount: input?.repeatCount,
    });
  }

  // Server-only: real gifts share the same stable identity as live comments.
  applyLiveGift(input: TarotGiftInput): TarotSessionOperationResult {
    return this.queue.applyGift(input);
  }

  startNext(): TarotSessionOperationResult {
    if (this.activeReading) return { accepted: false, code: 'ACTIVE_READING', message: 'Hãy hoàn tất lượt đang xem trước khi bắt đầu lượt mới.' };
    const ticket = this.queue.startNext();
    if (!ticket) return { accepted: false, code: 'EMPTY_QUEUE', message: 'Chưa có người xem nào trong hàng chờ.' };
    try {
      this.activeReading = this.readingEngine.createReading(ticket);
      this.revealedCardCount = 0;
      return {
        accepted: true, code: 'READING_STARTED',
        message: 'Đã bắt đầu lượt Tarot của ' + ticket.displayName + '. Sẵn sàng lật từng lá bài.',
        ticket, reading: cloneReading(this.activeReading) ?? undefined,
      };
    } catch (error) {
      this.queue.completeActive();
      throw error;
    }
  }

  revealNextCard(): TarotSessionOperationResult {
    if (!this.activeReading) return { accepted: false, code: 'NO_ACTIVE_READING', message: 'Hiện không có lượt Tarot đang diễn ra.' };
    if (this.revealedCardCount >= this.activeReading.cardCount) {
      return { accepted: false, code: 'ALL_CARDS_REVEALED', message: 'Tất cả lá bài đã được lật.' };
    }
    this.revealedCardCount += 1;
    const card = this.activeReading.cards[this.revealedCardCount - 1]!;
    return {
      accepted: true, code: 'CARD_REVEALED',
      message: 'Đã lật lá ' + this.revealedCardCount + '/' + this.activeReading.cardCount + ': ' + card.nameVi + '.',
      reading: cloneReading(this.activeReading) ?? undefined,
    };
  }

  finishActive(): TarotSessionOperationResult {
    if (!this.activeReading) return { accepted: false, code: 'NO_ACTIVE_READING', message: 'Hiện không có lượt Tarot đang diễn ra.' };
    const ticket = this.queue.completeActive();
    if (!ticket) return { accepted: false, code: 'NO_ACTIVE_READING', message: 'Không tìm thấy ticket đang hoạt động.' };
    const completed = cloneReading(this.activeReading)!;
    this.lastCompletedReading = completed;
    this.completedCount += 1;
    this.activeReading = null;
    this.revealedCardCount = 0;
    return {
      accepted: true, code: 'READING_COMPLETED',
      message: 'Đã hoàn tất lượt Tarot của ' + ticket.displayName + '.',
      ticket, reading: cloneReading(completed) ?? undefined,
    };
  }

  getSnapshot(): TarotSessionSnapshot {
    return {
      queue: this.queue.getSnapshot(),
      activeReading: cloneReading(this.activeReading),
      revealedCardCount: this.revealedCardCount,
      completedCount: this.completedCount,
      lastCompletedReading: cloneReading(this.lastCompletedReading),
    };
  }
}
