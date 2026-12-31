import { useEffect, useRef, useState, type FormEvent } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/types';
import { TAROT_TOPICS, type TarotReadingCard, type TarotSessionOperationResult, type TarotSessionSnapshot, type TarotTopic, type TarotTier } from '../../shared/tarot-types';

type TarotSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
const EMPTY_SNAPSHOT: TarotSessionSnapshot = {
  queue: {
    activeTicket: null, freeQueue: [], paidQueue: [], consecutivePaidReadings: 0,
    maxConsecutivePaidReadings: 2, pendingGiftUsers: 0, waitingCount: 0,
  },
  activeReading: null, revealedCardCount: 0, completedCount: 0, lastCompletedReading: null,
};

const TOPIC_LABELS: Record<TarotTopic, string> = {
  LOVE: 'Tình yêu', CAREER: 'Sự nghiệp', MONEY: 'Tài chính',
  FAMILY: 'Gia đình', SELF: 'Bản thân', FUTURE: 'Tương lai',
};
const TIER_LABELS: Record<TarotTier, string> = { FREE: 'Miễn phí', PRIORITY: 'Ưu tiên', PREMIUM: 'Premium' };
const GIFTS = [
  { coins: 1, label: 'Hoa hồng', tone: 'rose' },
  { coins: 5, label: 'Quà 5 xu', tone: 'violet' },
  { coins: 10, label: 'Quà 10 xu', tone: 'gold' },
  { coins: 20, label: 'Quà 20 xu', tone: 'gold' },
  { coins: 50, label: 'Quà 50 xu', tone: 'premium' },
];

function eventId(prefix: string): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return prefix + '-' + (uuid ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
}

function operationMessage(result: TarotSessionOperationResult): string {
  return result.message || (result.accepted ? 'Đã xử lý.' : 'Không thể xử lý yêu cầu.');
}

function TicketRow({ ticket, index }: { ticket: TarotSessionSnapshot['queue']['freeQueue'][number]; index: number }) {
  return (
    <article className="tarot-ticket">
      <span className="tarot-ticket-position">{index + 1}</span>
      <div className="tarot-ticket-main">
        <div className="tarot-ticket-title"><strong>{ticket.displayName}</strong><span className={'tarot-tier tarot-tier-' + ticket.tier.toLowerCase()}>{TIER_LABELS[ticket.tier]}</span></div>
        <span className="tarot-ticket-topic">{TOPIC_LABELS[ticket.topic]} · {ticket.cardCount} lá</span>
        <p>{ticket.question}</p>
        {ticket.giftCoins > 0 && <small>{ticket.giftCoins} xu tích lũy</small>}
      </div>
    </article>
  );
}

function QueueLane({ title, tickets, kind }: {
  title: string;
  tickets: TarotSessionSnapshot['queue']['freeQueue'];
  kind: 'free' | 'paid';
}) {
  return (
    <section className={'tarot-panel tarot-queue-lane tarot-queue-' + kind}>
      <header className="tarot-panel-heading">
        <div><span className="tarot-kicker">{kind === 'free' ? 'FIFO' : 'PREMIUM → PRIORITY'}</span><h2>{title}</h2></div>
        <strong className="tarot-count">{tickets.length}</strong>
      </header>
      <div className="tarot-ticket-list">
        {tickets.length === 0
          ? <div className="tarot-empty">Chưa có yêu cầu đang chờ.</div>
          : tickets.map((ticket, index) => <TicketRow key={ticket.id} ticket={ticket} index={index} />)}
      </div>
    </section>
  );
}

function CardSlot({ card, revealed, index }: { card: TarotReadingCard; revealed: boolean; index: number }) {
  return (
    <article className={'tarot-card-slot' + (revealed ? ' is-revealed' : ' is-hidden')}>
      {revealed ? (
        <>
          <img src={card.imagePath} alt={card.nameVi} className={card.orientation === 'REVERSED' ? 'is-reversed' : undefined} />
          <div className="tarot-card-caption">
            <span>VỊ TRÍ {index + 1} · {card.orientationLabel.toUpperCase()}</span>
            <strong>{card.nameVi}</strong>
            <small>{card.keywords.slice(0, 3).join(' · ')}</small>
            <p><b>Ý nghĩa</b> {card.generalMeaning}</p>
            <p><b>Lý giải</b> {card.topicInterpretation}</p>
          </div>
        </>
      ) : (
        <div className="tarot-card-back"><span>✦</span><small>LÁ {index + 1}</small></div>
      )}
    </article>
  );
}

export default function TarotDashboard() {
  const socketRef = useRef<TarotSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [snapshot, setSnapshot] = useState<TarotSessionSnapshot>(EMPTY_SNAPSHOT);
  const [displayName, setDisplayName] = useState('Viewer_01');
  const [topic, setTopic] = useState<TarotTopic>('LOVE');
  const [question, setQuestion] = useState('');
  const [repeatCount, setRepeatCount] = useState(1);
  const [notice, setNotice] = useState('Đang kết nối Tarot Server...');
  const [noticeError, setNoticeError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const socket = io({
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      timeout: 5_000,
    }) as TarotSocket;
    socketRef.current = socket;
    socket.on('connect', () => { setConnected(true); setNotice('Đã kết nối Tarot Server.'); setNoticeError(false); });
    socket.on('disconnect', () => { setConnected(false); setNotice('Mất kết nối. Đang thử kết nối lại...'); });
    socket.on('connect_error', () => { setConnected(false); setNotice('Không kết nối được backend. Hãy chạy npm run dev.'); setNoticeError(true); });
    socket.on('tarot:snapshot', setSnapshot);
    return () => { socket.removeAllListeners(); socket.disconnect(); socketRef.current = null; };
  }, []);

  const handleResult = (result: TarotSessionOperationResult) => {
    setNotice(operationMessage(result));
    setNoticeError(!result.accepted);
    setBusy(false);
  };

  const submitComment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const socket = socketRef.current;
    if (!socket?.connected) { setNotice('Backend chưa kết nối.'); setNoticeError(true); return; }
    if (!displayName.trim() || !question.trim()) { setNotice('Hãy nhập nickname và câu hỏi.'); setNoticeError(true); return; }
    setBusy(true);
    socket.emit('tarot:comment:send', {
      eventId: eventId('tarot-comment'),
      displayName: displayName.trim(),
      topic,
      question: question.trim(),
    }, (result) => {
      handleResult(result);
      if (result.accepted) setQuestion('');
    });
  };

  const sendGift = (coins: number, label: string) => {
    const socket = socketRef.current;
    if (!socket?.connected) { setNotice('Backend chưa kết nối.'); setNoticeError(true); return; }
    if (!displayName.trim()) { setNotice('Hãy nhập nickname người tặng quà.'); setNoticeError(true); return; }
    setBusy(true);
    socket.emit('tarot:gift:send', {
      eventId: eventId('tarot-gift'),
      displayName: displayName.trim(),
      giftName: label,
      coinValue: coins,
      repeatCount,
    }, handleResult);
  };

  const runAdminAction = (action: 'next' | 'reveal-next' | 'finish') => {
    const socket = socketRef.current;
    if (!socket?.connected) { setNotice('Backend chưa kết nối.'); setNoticeError(true); return; }
    setBusy(true);
    const done = (result: TarotSessionOperationResult) => handleResult(result);
    if (action === 'next') socket.emit('tarot:admin:next', done);
    if (action === 'reveal-next') socket.emit('tarot:admin:reveal-next', done);
    if (action === 'finish') socket.emit('tarot:admin:finish', done);
  };

  const openOverlay = () => {
    const popup = window.open('/tarot-live', 'tarot-live-overlay', 'popup,width=540,height=960');
    if (!popup) setNotice('Trình duyệt đã chặn popup. Mở thủ công đường dẫn /tarot-live.');
  };

  const queue = snapshot.queue;
  const reading = snapshot.activeReading;
  const allRevealed = Boolean(reading && snapshot.revealedCardCount >= reading.cardCount);
  const currentCards = reading?.cards ?? [];

  return (
    <main className="tarot-dashboard">
      <header className="tarot-topbar">
        <a className="tarot-brand" href="/"><span className="tarot-brand-mark">✦</span><span><strong>TAROT LIVE</strong><small>SIMULATION CONTROL ROOM</small></span></a>
        <div className="tarot-topbar-actions">
          <span className={'tarot-connection ' + (connected ? 'online' : 'offline')}><i />{connected ? 'SERVER ONLINE' : 'SERVER OFFLINE'}</span>
          <a className="tarot-button tarot-button-quiet" href="/tarot-live" target="_blank" rel="noreferrer">MỞ LIVE OVERLAY ↗</a>
          <button className="tarot-button tarot-button-primary" onClick={openOverlay}>MỞ POPUP 9:16</button>
        </div>
      </header>

      <section className="tarot-intro">
        <div><span className="tarot-kicker">P2 · LOCAL SIMULATION MODE</span><h1>Điều khiển <em>Tarot LIVE</em></h1><p>Giả lập comment và quà tặng, kiểm tra hàng chờ, bắt đầu lượt bói và lật từng lá. Chưa kết nối TikTok API.</p></div>
        <div className="tarot-stats">
          <div><small>ĐANG CHỜ</small><strong>{queue.waitingCount}</strong></div>
          <div><small>ĐÃ HOÀN TẤT</small><strong>{snapshot.completedCount}</strong></div>
          <div><small>QUÀ CHỜ CÂU HỎI</small><strong>{queue.pendingGiftUsers}</strong></div>
        </div>
      </section>

      <div className={'tarot-notice' + (noticeError ? ' is-error' : '')} role="status">{notice}</div>

      <section className="tarot-workspace">
        <div className="tarot-left-column">
          <section className="tarot-panel">
            <header className="tarot-panel-heading"><div><span className="tarot-kicker">01 · VIEWER COMMENT</span><h2>Giả lập bình luận đăng ký</h2></div><span className="tarot-tag">FREE AVAILABLE</span></header>
            <form className="tarot-form" onSubmit={submitComment}>
              <label>Nickname người xem<input value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={80} placeholder="Ví dụ: Viewer_01" /></label>
              <label>Chủ đề<select value={topic} onChange={e => setTopic(e.target.value as TarotTopic)}>{TAROT_TOPICS.map(value => <option key={value} value={value}>{TOPIC_LABELS[value]}</option>)}</select></label>
              <label className="tarot-question-field">Câu hỏi<textarea value={question} onChange={e => setQuestion(e.target.value)} maxLength={500} rows={3} placeholder="Ví dụ: Người ấy có thật lòng với mình không?" /></label>
              <div className="tarot-form-footer"><small>Không cần họ tên thật, ngày sinh hay thông tin riêng tư.</small><button className="tarot-button tarot-button-primary" type="submit" disabled={!connected || busy}>GỬI COMMENT · FREE 3 LÁ</button></div>
            </form>
            <div className="tarot-comment-examples"><strong>Ví dụ comment:</strong><code>LOVE | Người ấy có thật lòng với mình?</code><code>CAREER | Có nên đổi công việc?</code></div>
          </section>

          <section className="tarot-panel">
            <header className="tarot-panel-heading"><div><span className="tarot-kicker">02 · GIFT SIMULATOR</span><h2>Giả lập người xem tặng quà</h2></div><span className="tarot-tag tarot-tag-gold">COIN VALUE</span></header>
            <div className="tarot-gift-description">Quà được gắn với nickname đang nhập ở trên. Nếu người đó có ticket đang chờ, quà nâng cấp ticket cũ nhất; nếu không, xu được giữ cho comment tiếp theo.</div>
            <label className="tarot-repeat-field">Số lần lặp<input type="number" min={1} max={100000} value={repeatCount} onChange={e => setRepeatCount(Math.max(1, Math.min(100000, Number(e.target.value) || 1)))} /></label>
            <div className="tarot-gift-grid">
              {GIFTS.map(gift => <button key={gift.coins} className={'tarot-gift-button gift-' + gift.tone} onClick={() => sendGift(gift.coins, gift.label)} disabled={!connected || busy}><strong>{gift.coins} xu</strong><span>{gift.label}</span><small>{gift.coins * repeatCount} xu tổng</small></button>)}
            </div>
            <p className="tarot-simulator-note">Đây là giá trị xu giả lập để kiểm thử ngưỡng 1–9 xu = PRIORITY và từ 10 xu = PREMIUM; không phải mapping quà TikTok thật.</p>
          </section>

          <section className="tarot-panel">
            <header className="tarot-panel-heading"><div><span className="tarot-kicker">03 · READING CONTROL</span><h2>Điều khiển lượt bói</h2></div><span className="tarot-tag">{reading ? 'READING ACTIVE' : 'READY'}</span></header>
            {reading ? (
              <div className="tarot-active-reading">
                <div className="tarot-active-heading"><div><small>ĐANG XEM CHO</small><strong>{reading.displayName}</strong></div><span className={'tarot-tier tarot-tier-' + reading.tier.toLowerCase()}>{TIER_LABELS[reading.tier]} · {reading.cardCount} LÁ</span></div>
                <p className="tarot-active-question">{TOPIC_LABELS[reading.topic]} · {reading.question}</p>
                <div className="tarot-reveal-progress"><span style={{ width: (snapshot.revealedCardCount / reading.cardCount * 100) + '%' }} /></div>
                <small className="tarot-progress-label">ĐÃ LẬT {snapshot.revealedCardCount}/{reading.cardCount} LÁ</small>
                <div className="tarot-card-grid">
                  {currentCards.map((card, index) => <CardSlot key={card.cardId} card={card} index={index} revealed={index < snapshot.revealedCardCount} />)}
                </div>
                {allRevealed && <div className="tarot-reading-summary"><strong>TỔNG KẾT</strong><p>{reading.summary}</p><p>{reading.advice}</p></div>}
              </div>
            ) : <div className="tarot-empty tarot-active-empty">Chưa có lượt đang diễn ra. Chọn Next để lấy ticket tiếp theo theo đúng quy tắc hàng chờ.</div>}
            <div className="tarot-admin-controls">
              <button className="tarot-button tarot-button-primary" onClick={() => runAdminAction('next')} disabled={!connected || busy || Boolean(reading)}>NEXT · BẮT ĐẦU LƯỢT</button>
              <button className="tarot-button tarot-button-secondary" onClick={() => runAdminAction('reveal-next')} disabled={!connected || busy || !reading || allRevealed}>LẬT LÁ TIẾP THEO</button>
              <button className="tarot-button tarot-button-danger" onClick={() => runAdminAction('finish')} disabled={!connected || busy || !reading}>HOÀN TẤT LƯỢT</button>
            </div>
            <p className="tarot-simulator-note">Mỗi lần bấm “Lật lá tiếp theo”, backend tăng tiến độ và gửi snapshot mới tới overlay. Có thể hoàn tất sớm nếu cần bỏ qua phần còn lại.</p>
          </section>
        </div>

        <aside className="tarot-right-column">
          <QueueLane title="Hàng chờ miễn phí" tickets={queue.freeQueue} kind="free" />
          <QueueLane title="Hàng chờ ưu tiên" tickets={queue.paidQueue} kind="paid" />
          <section className="tarot-panel tarot-fairness-panel">
            <span className="tarot-kicker">QUEUE FAIRNESS</span><h2>Quy tắc chọn lượt</h2>
            <div className="tarot-fairness-rule"><strong>2 PAID</strong><span>→</span><strong>1 FREE</strong></div>
            <p>Trong hàng trả phí: PREMIUM trước PRIORITY; cùng cấp thì FIFO. Nếu một hàng trống, hệ thống tiếp tục hàng còn lại.</p>
            <small>Đã phục vụ liên tiếp: {queue.consecutivePaidReadings}/{queue.maxConsecutivePaidReadings} lượt trả phí</small>
          </section>
          {snapshot.lastCompletedReading && (
            <section className="tarot-panel tarot-last-reading">
              <span className="tarot-kicker">LAST COMPLETED</span><h2>{snapshot.lastCompletedReading.displayName}</h2>
              <p>{snapshot.lastCompletedReading.spreadName}</p><small>{snapshot.lastCompletedReading.summary}</small>
            </section>
          )}
        </aside>
      </section>
      <footer className="tarot-footer"><span>TAROT LIVE · P2 SIMULATION</span><span>TIKTOK LIVE CHƯA KẾT NỐI</span></footer>
    </main>
  );
}
