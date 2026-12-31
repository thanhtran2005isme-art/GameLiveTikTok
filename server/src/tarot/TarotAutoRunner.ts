import type { TarotAutoAck, TarotAutoCommand, TarotAutoResult, TarotAutoSnapshot, TarotAutoStep, TarotSessionSnapshot } from '../../../shared/tarot-types.js';
import { TarotSession } from './TarotSession.js';

const TIMEOUT: Record<TarotAutoStep['phase'], number> = { PREPARE: 120_000, DEAL: 45_000, PRESENT: 600_000, CLOSE: 45_000 };

/** One overlay lease, one in-flight step, server-authoritative progression.
 * Pause stops at the current step boundary, never cancels audio mid-sentence.
 * Failures require explicit manual recovery; no customer is silently completed.
 */
export class TarotAutoRunner {
  private state: TarotAutoSnapshot = { mode: 'MANUAL', paused: false, ownerId: null, step: null, acknowledged: false, deadlineAt: null, fault: null };
  private sequence = 0;
  constructor(private readonly session: TarotSession,
    private readonly publish: (snapshot: TarotAutoSnapshot) => void = () => undefined,
    private readonly publishSession: (snapshot: TarotSessionSnapshot) => void = () => undefined,
    private readonly now: () => number = Date.now,
    private readonly settings?: { getMode(): 'AUTO' | 'MANUAL'; setMode(mode: 'AUTO' | 'MANUAL'): void }) {
    if (settings?.getMode() === 'AUTO') this.state = { ...this.state, mode: 'AUTO', paused: true,
      fault: session.getSnapshot().activeReading ? 'Đã khôi phục lượt đang diễn ra. Chuyển MANUAL để tiếp tục đúng các lá đã lưu.' : null };
  }
  getSnapshot(): TarotAutoSnapshot { return { ...this.state, step: this.state.step ? { ...this.state.step } : null }; }
  private emit(): void { this.publish(this.getSnapshot()); }
  private result(accepted: boolean, message: string): TarotAutoResult { return { accepted, message, snapshot: this.getSnapshot() }; }
  get manualAllowed(): boolean { return this.state.mode === 'MANUAL'; }

  control(command: TarotAutoCommand): TarotAutoResult {
    if (command === 'MANUAL') {
      try { this.settings?.setMode('MANUAL'); } catch { return this.result(false, 'Không lưu được chế độ MANUAL.'); }
      this.state = { ...this.state, mode: 'MANUAL', paused: false, step: null, acknowledged: false, deadlineAt: null, fault: null };
    } else if (command === 'AUTO') {
      if (this.state.mode === 'AUTO') return this.result(false, 'AUTO đã bật; dùng tiếp tục nếu đang tạm dừng.');
      if (this.session.getSnapshot().activeReading) return this.result(false, 'Hãy hoàn tất lượt thủ công hiện tại trước khi bật AUTO.');
      try { this.settings?.setMode('AUTO'); } catch { return this.result(false, 'Không lưu được chế độ AUTO.'); }
      this.state = { ...this.state, mode: 'AUTO', paused: false, fault: null };
    } else if (command === 'PAUSE') {
      if (this.state.mode !== 'AUTO') return this.result(false, 'Chưa bật AUTO.');
      this.state.paused = true;
    } else if (command === 'RESUME') {
      if (this.state.mode !== 'AUTO' || !this.state.paused) return this.result(false, 'AUTO không ở trạng thái tạm dừng.');
      if (this.state.fault) return this.result(false, 'Có lỗi trình diễn. Chuyển MANUAL để kiểm tra và xử lý lượt đang diễn ra.');
      this.state.paused = false;
    } else return this.result(false, 'Lệnh AUTO không hợp lệ.');
    this.emit();
    this.tick();
    return this.result(true, command === 'PAUSE' ? 'Sẽ dừng ở cuối bước hiện tại.' : 'Đã cập nhật chế độ trình diễn.');
  }

  overlayReady(socketId: string, ready: boolean): TarotAutoResult {
    if (typeof ready !== 'boolean') return this.result(false, 'Trạng thái overlay không hợp lệ.');
    if (!ready) {
      this.release(socketId);
      return this.result(true, 'Đã bỏ trạng thái sẵn sàng.');
    }
    if (this.state.ownerId && this.state.ownerId !== socketId) return this.result(false, 'Đã có overlay điều khiển trình diễn.');
    if (this.state.ownerId !== socketId) {
      this.state.ownerId = socketId;
      this.emit();
      this.tick();
    }
    return this.result(true, 'Overlay sẵn sàng.');
  }

  release(socketId: string): void {
    if (this.state.ownerId !== socketId) return;
    this.state.ownerId = null;
    if (this.state.mode === 'AUTO' && this.state.step) this.fail('Overlay mất kết nối hoặc đã tắt giọng đọc.');
    else this.emit();
  }

  acknowledge(socketId: string, ack: TarotAutoAck): TarotAutoResult {
    const step = this.state.step;
    if (this.state.mode !== 'AUTO' || this.state.fault || socketId !== this.state.ownerId || !step ||
      !ack || typeof ack.success !== 'boolean' || ack.readingId !== step.readingId || ack.stepId !== step.stepId ||
      ack.phase !== step.phase || ack.revealedCardCount !== step.revealedCardCount || this.state.acknowledged) {
      return this.result(false, 'Xác nhận không khớp bước đang chạy hoặc đã được xử lý.');
    }
    if (!ack.success) {
      this.fail('Trình diễn hoặc giọng đọc bị lỗi. Kiểm tra overlay và chuyển MANUAL để xử lý.');
      return this.result(true, 'Đã dừng AUTO do lỗi.');
    }
    this.state.acknowledged = true;
    this.state.deadlineAt = null;
    this.emit();
    this.tick();
    return this.result(true, 'Đã xác nhận hoàn tất bước.');
  }

  private fail(message: string): void {
    this.state = { ...this.state, paused: true, fault: message, deadlineAt: null };
    this.emit();
  }

  private issue(phase: TarotAutoStep['phase']): void {
    const snap = this.session.getSnapshot(), reading = snap.activeReading;
    if (!reading) { this.fail('Không tìm thấy lượt đang diễn ra.'); return; }
    this.state = { ...this.state, step: { readingId: reading.id, stepId: ++this.sequence, phase, revealedCardCount: snap.revealedCardCount },
      acknowledged: false, deadlineAt: this.now() + TIMEOUT[phase] };
    this.publishSession(snap);
    this.emit();
  }

  tick(): void {
    if (this.state.mode !== 'AUTO' || this.state.fault) return;
    if (this.state.step && this.state.deadlineAt !== null && this.now() >= this.state.deadlineAt) {
      this.fail('Quá thời gian chờ xác nhận từ overlay. Lượt bói được giữ nguyên.');
      return;
    }
    if (this.state.paused || !this.state.ownerId) return;
    try {
      const step = this.state.step, snap = this.session.getSnapshot();
      if (!step) {
        if (snap.activeReading) { this.fail('Có lượt đang chạy ngoài AUTO.'); return; }
        if (snap.queue.waitingCount === 0) return;
        if (!this.session.startNext().accepted) { this.fail('Không thể bắt đầu lượt tiếp theo.'); return; }
        this.issue('PREPARE');
        return;
      }
      if (!this.state.acknowledged) return;
      if (snap.activeReading?.id !== step.readingId || snap.revealedCardCount !== step.revealedCardCount) {
        this.fail('Trạng thái lượt bói không khớp bước trình diễn.'); return;
      }
      if (step.phase === 'PREPARE' || step.phase === 'DEAL') {
        if (snap.revealedCardCount < snap.activeReading.cardCount) {
          if (!this.session.revealNextCard().accepted) { this.fail('Không thể lật lá tiếp theo.'); return; }
          this.issue('DEAL');
        } else this.issue('PRESENT');
      } else if (step.phase === 'PRESENT') this.issue('CLOSE');
      else {
        if (!this.session.finishActive().accepted) { this.fail('Không thể hoàn tất lượt bói.'); return; }
        this.state = { ...this.state, step: null, acknowledged: false, deadlineAt: null };
        this.publishSession(this.session.getSnapshot());
        this.emit();
        this.tick();
      }
    } catch {
      this.fail('Lỗi điều phối Tarot. Kiểm tra lượt đang diễn ra.');
    }
  }
}
