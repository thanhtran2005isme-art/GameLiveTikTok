import { useEffect, useRef, useState, type FormEvent } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents, TarotTikTokControlResult, TarotTikTokSnapshot } from '../../shared/types';
import { TAROT_TOPICS, TAROT_TOPIC_LABELS as TOPIC_LABELS, type TarotAutoCommand, type TarotAutoSnapshot, type TarotReadingCard, type TarotSessionOperationResult, type TarotSessionSnapshot, type TarotTopic, type TarotTier } from '../../shared/tarot-types';

type TarotSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
const EMPTY_SNAPSHOT: TarotSessionSnapshot = {
  queue: {
    activeTicket: null, freeQueue: [], paidQueue: [], consecutivePaidReadings: 0,
    maxConsecutivePaidReadings: 2, pendingGiftUsers: 0, waitingCount: 0,
  },
  activeReading: null, revealedCardCount: 0, completedCount: 0, lastCompletedReading: null,
};

const EMPTY_TIKTOK: TarotTikTokSnapshot = {
  status: {
    state: 'DISCONNECTED', username: null, roomId: null, viewerCount: 0, viewerUpdatedAt: null, viewerCountSource: null, viewerRefreshError: null, connectedAt: null,
    lastEventAt: null, lastEventType: null, lastError: null, eventsReceived: 0,
    commentsReceived: 0, requestsQueued: 0, commentsIgnored: 0, requestsRejected: 0, giftsReceived: 0, giftItemsReceived: 0, giftDiamondsReceived: 0, giftsApplied: 0, giftsRejected: 0, membersJoined: 0, likesReceived: 0,
    followsReceived: 0, sharesReceived: 0, duplicateEvents: 0, reconnectAttempt: 0, nextReconnectAt: null,
  },
  recentEvents: [], recentChats: [], recentGifts: [], recentViewers: [],
};

const TIKTOK_EVENT_LABELS = {
  CHAT: 'COMMENT', GIFT: 'GIFT', MEMBER: 'JOIN', VIEWERS: 'VIEWERS',
  LIKE: 'LIKE', FOLLOW: 'FOLLOW', SHARE: 'SHARE',
} as const;

function TikTokActivityRow({ item }: { item: TarotTikTokSnapshot['recentEvents'][number] }) {
  const user = item.user;
  const avatar = user?.avatarUrl;
  return (
    <article className="tarot-tiktok-event">
      <div className="tarot-tiktok-avatar">
        {avatar ? <img src={avatar} alt="" loading="lazy" /> : <span>{(user?.nickname ?? 'T').slice(0, 1).toUpperCase()}</span>}
      </div>
      <div className="tarot-tiktok-event-main">
        <div className="tarot-tiktok-event-title">
          <strong>{user?.nickname ?? 'TikTok'}</strong>
          <span className={'tarot-tiktok-kind kind-' + item.kind.toLowerCase()}>{TIKTOK_EVENT_LABELS[item.kind]}</span>
        </div>
        {user?.username && <small>@{user.username}</small>}
        <p>{item.text}</p>
        {item.commentOutcome && <small className={'tarot-tiktok-kind kind-' + (item.commentOutcome.status === 'QUEUED' ? 'chat' : item.commentOutcome.status === 'IGNORED' ? 'member' : 'gift')}>{item.commentOutcome.status === 'QUEUED' ? 'ĐÃ XẾP HÀNG' : item.commentOutcome.status === 'IGNORED' ? 'CHAT THƯỜNG' : item.commentOutcome.status === 'COOLDOWN' ? 'CHỜ 5 GIÂY' : 'KHÔNG XẾP HÀNG'} · {item.commentOutcome.topic ? TOPIC_LABELS[item.commentOutcome.topic] + ' · ' : ''}{item.commentOutcome.message}</small>}
        {item.giftOutcome && <small className={'tarot-tiktok-kind kind-' + (item.giftOutcome.status === 'REJECTED' || item.giftOutcome.status === 'DUPLICATE' ? 'gift' : 'chat')}>{item.giftOutcome.status === 'PENDING' ? 'QUÀ CHỜ CÂU HỎI' : item.giftOutcome.status === 'UPGRADED' ? 'ĐÃ NÂNG CẤP' : item.giftOutcome.status === 'APPLIED' ? 'ĐÃ CỘNG QUÀ' : item.giftOutcome.status === 'DUPLICATE' ? 'TRÙNG SỰ KIỆN' : item.giftOutcome.status === 'REJECTED' ? 'KHÔNG CỘNG QUÀ' : 'GHI NHẬN'}{item.giftOutcome.tier ? ' · ' + item.giftOutcome.tier : ''} · {item.giftOutcome.message}</small>}
        {item.gift && <small>{item.gift.totalDiamonds === null ? 'Không có dữ liệu xu' : item.gift.totalDiamonds + ' xu'} · {item.gift.repeatCount ?? '?'} món</small>}
      </div>
      <time>{new Date(item.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
    </article>
  );
}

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
  const [history, setHistory] = useState<{ viewers: number; gifts: number; readings: number; acceptedEvents: number; recentReadings: { reading: NonNullable<TarotSessionSnapshot['activeReading']>; completedAt: number }[]; recentGifts: { event_id: string; gift_name: string; total: number; created_at: number }[] } | null>(null);
  const [historyError, setHistoryError] = useState('');
  const [auto, setAuto] = useState<TarotAutoSnapshot>({ mode: 'MANUAL', paused: false, ownerId: null, step: null, acknowledged: false, deadlineAt: null, fault: null });
  const [snapshot, setSnapshot] = useState<TarotSessionSnapshot>(EMPTY_SNAPSHOT);
  const [tiktokSnapshot, setTiktokSnapshot] = useState<TarotTikTokSnapshot>(EMPTY_TIKTOK);
  const [tiktokUsername, setTiktokUsername] = useState('');
  const [tiktokBusy, setTiktokBusy] = useState(false);
  const [feedFilter, setFeedFilter] = useState<'CHAT' | 'GIFT' | 'ALL'>('CHAT');
  const [clock, setClock] = useState(Date.now);
  const feedRef = useRef<HTMLDivElement>(null);
  const feedEvents = feedFilter === 'CHAT' ? tiktokSnapshot.recentChats : feedFilter === 'GIFT' ? tiktokSnapshot.recentGifts : tiktokSnapshot.recentEvents;
  const viewerAge = tiktokSnapshot.status.viewerUpdatedAt === null ? null : Math.max(0, Math.floor((clock - tiktokSnapshot.status.viewerUpdatedAt) / 1000));
  const eventAge = tiktokSnapshot.status.lastEventAt === null ? null : Math.max(0, Math.floor((clock - tiktokSnapshot.status.lastEventAt) / 1000));
  const viewerFresh = connected && tiktokSnapshot.status.state === 'CONNECTED' && viewerAge !== null && viewerAge <= 30;
  useEffect(() => { const timer = window.setInterval(() => setClock(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { if (feedRef.current) feedRef.current.scrollTop = 0; }, [feedFilter]);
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
    socket.on('tarot:auto:snapshot', setAuto);
    socket.on('tarot:tiktok:snapshot', setTiktokSnapshot);
    return () => { socket.removeAllListeners(); socket.disconnect(); socketRef.current = null; };
  }, []);

  const handleResult = (result: TarotSessionOperationResult) => {
    setNotice(operationMessage(result));
    setNoticeError(!result.accepted);
    setBusy(false);
  };

  const connectTikTok = () => {
    const socket = socketRef.current;
    if (!socket?.connected) { setNotice('Backend chưa kết nối.'); setNoticeError(true); return; }
    if (!tiktokUsername.trim()) { setNotice('Nhập username TikTok đang LIVE.'); setNoticeError(true); return; }
    setTiktokBusy(true);
    socket.emit('tarot:tiktok:connect', tiktokUsername.trim(), (result: TarotTikTokControlResult) => {
      setTiktokSnapshot(result.snapshot);
      setNotice(result.message);
      setNoticeError(!result.accepted);
      setTiktokBusy(false);
    });
  };

  const disconnectTikTok = () => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    setTiktokBusy(true);
    socket.emit('tarot:tiktok:disconnect', (result: TarotTikTokControlResult) => {
      setTiktokSnapshot(result.snapshot);
      setNotice(result.message);
      setNoticeError(false);
      setTiktokBusy(false);
    });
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

  const refreshHistory = async () => {
    try {
      const response = await fetch('/api/tarot/history', { cache: 'no-store' });
      if (!response.ok) throw Error('Không đọc được SQLite.');
      setHistory(await response.json()); setHistoryError('');
    } catch { setHistoryError('Không đọc được lịch sử SQLite. Kiểm tra backend.'); }
  };

  const controlAuto = (command: TarotAutoCommand) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit('tarot:auto:control', command, result => { setNotice(result.message); setNoticeError(!result.accepted); });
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
        <a className="tarot-brand" href="/"><span className="tarot-brand-mark">✦</span><span><strong>TAROT LIVE</strong><small>LIVE CONTROL ROOM</small></span></a>
        <div className="tarot-topbar-actions">
          <span className={'tarot-connection ' + (connected ? 'online' : 'offline')}><i />{connected ? 'SERVER ONLINE' : 'SERVER OFFLINE'}</span>
          <a className="tarot-button tarot-button-quiet" href="/tarot-live" target="_blank" rel="noreferrer">MỞ LIVE OVERLAY ↗</a>
          <button className="tarot-button tarot-button-primary" onClick={openOverlay}>MỞ POPUP 9:16</button>
        </div>
      </header>

      <section className="tarot-intro">
        <div><span className="tarot-kicker">P4.4 · TIKTOK LIVE + SIMULATION</span><h1>Điều khiển <em>Tarot LIVE</em></h1><p>Nhận sự kiện TikTok LIVE thật hoặc dùng chế độ giả lập để kiểm tra hàng chờ và trải bài.</p></div>
        <div className="tarot-stats">
          <div><small>ĐANG CHỜ</small><strong>{queue.waitingCount}</strong></div>
          <div><small>ĐÃ HOÀN TẤT</small><strong>{snapshot.completedCount}</strong></div>
          <div><small>QUÀ CHỜ CÂU HỎI</small><strong>{queue.pendingGiftUsers}</strong></div>
        </div>
      </section>

      <div className={'tarot-notice' + (noticeError ? ' is-error' : '')} role="status">{notice}</div>

      <section className="tarot-panel tarot-tiktok-panel">
        <header className="tarot-panel-heading"><div><span className="tarot-kicker">P4.4 · AUTOMATIC READING</span><h2>Điều phối lượt bói</h2></div><strong>{auto.mode}{auto.paused ? ' · PAUSED' : ''}</strong></header>
        <div className="tarot-topbar-actions">
          <button className="tarot-button tarot-button-primary" disabled={!connected || auto.mode === 'AUTO' || Boolean(reading)} onClick={() => controlAuto('AUTO')}>BẬT AUTO</button>
          <button className="tarot-button tarot-button-secondary" disabled={!connected || auto.mode !== 'AUTO'} onClick={() => controlAuto('MANUAL')}>MANUAL</button>
          <button className="tarot-button tarot-button-secondary" disabled={!connected || auto.mode !== 'AUTO' || auto.paused} onClick={() => controlAuto('PAUSE')}>TẠM DỪNG</button>
          <button className="tarot-button tarot-button-primary" disabled={!connected || auto.mode !== 'AUTO' || !auto.paused || Boolean(auto.fault)} onClick={() => controlAuto('RESUME')}>TIẾP TỤC</button>
        </div>
        <p className="tarot-simulator-note">{auto.ownerId ? 'Overlay đã bật giọng và sẵn sàng' : 'Chờ mở /tarot-live và bật giọng Lu Na'} · {auto.step ? auto.step.phase + ' · ' + auto.step.revealedCardCount + ' lá đã cho phép lật' : 'WAITING'}{auto.acknowledged ? ' · Đã xác nhận bước' : ''}</p>
        {auto.fault && <p className="tarot-tiktok-error">{auto.fault} Chuyển MANUAL để xử lý lượt hiện tại.</p>}
        <p className="tarot-simulator-note">AUTO chỉ tiến khi overlay xác nhận animation và lời đọc hoàn tất. Tạm dừng ở cuối bước hiện tại; chuyển MANUAL để tiếp quản.</p>
      </section>

      <section className="tarot-panel tarot-tiktok-panel">
        <header className="tarot-panel-heading">
          <div><span className="tarot-kicker">P4.4 · REAL TIKTOK LIVE INPUT</span><h2>Kết nối TikTok LIVE</h2></div>
          <span className={'tarot-tiktok-state state-' + tiktokSnapshot.status.state.toLowerCase()}>{tiktokSnapshot.status.state}</span>
        </header>
        <div className="tarot-tiktok-connect-row">
          <label>Username hoặc URL LIVE
            <input value={tiktokUsername} onChange={e => setTiktokUsername(e.target.value)} placeholder="@username_tiktok" maxLength={120}
              disabled={tiktokSnapshot.status.state === 'CONNECTED' || tiktokBusy} />
          </label>
          <button className="tarot-button tarot-button-primary" onClick={connectTikTok}
            disabled={!connected || tiktokBusy || tiktokSnapshot.status.state === 'CONNECTED'}>
            {tiktokBusy ? 'ĐANG XỬ LÝ…' : 'KẾT NỐI'}
          </button>
          <button className="tarot-button tarot-button-danger" onClick={disconnectTikTok}
            disabled={!connected || tiktokBusy || tiktokSnapshot.status.state === 'DISCONNECTED'}>
            NGẮT KẾT NỐI
          </button>
        </div>
        {tiktokSnapshot.status.lastError && <p className="tarot-tiktok-error">{tiktokSnapshot.status.lastError}</p>}
        <div className="tarot-tiktok-metrics">
          <div><small>ĐANG XEM · TIKTOK</small><strong>{tiktokSnapshot.status.viewerUpdatedAt === null ? '—' : tiktokSnapshot.status.viewerCount.toLocaleString('vi-VN')}</strong><small>{viewerAge === null ? 'Chưa nhận thống kê' : (viewerFresh ? '' : 'Số liệu cũ · ') + viewerAge + ' giây trước · ' + (tiktokSnapshot.status.viewerCountSource === 'ROOM_USER' ? 'WebSocket' : tiktokSnapshot.status.viewerCountSource === 'ROOM_INFO' ? 'Thống kê phòng' : 'Khi kết nối')}</small></div>
          <div><small>COMMENT TỪ KHI KẾT NỐI</small><strong>{tiktokSnapshot.status.commentsReceived.toLocaleString('vi-VN')}</strong></div>
          <div><small>MÓN QUÀ ĐÃ CHỐT</small><strong>{tiktokSnapshot.status.giftItemsReceived.toLocaleString('vi-VN')}</strong><small>{tiktokSnapshot.status.giftsReceived} sự kiện · {tiktokSnapshot.status.giftDiamondsReceived} đơn vị quà</small></div>
          <div><small>LƯỢT VÀO LIVE</small><strong>{tiktokSnapshot.status.membersJoined.toLocaleString('vi-VN')}</strong></div>
        </div>
        {tiktokSnapshot.status.viewerRefreshError && <p className="tarot-simulator-note">{tiktokSnapshot.status.viewerRefreshError}</p>}
        <div className="tarot-tiktok-feed-heading">
          <strong>Sự kiện LIVE gần đây</strong>
          <small>{tiktokSnapshot.status.roomId ? 'Room ID: ' + tiktokSnapshot.status.roomId : 'Chưa có phòng LIVE'}</small>
        </div>
        <div className="tarot-tiktok-filter" role="group" aria-label="Lọc sự kiện TikTok">
          {(['CHAT', 'GIFT', 'ALL'] as const).map(filter => <button key={filter} type="button" aria-pressed={feedFilter === filter} className="tarot-button tarot-button-secondary" onClick={() => setFeedFilter(filter)}>{filter === 'CHAT' ? 'COMMENT' : filter === 'GIFT' ? 'QUÀ TẶNG' : 'TẤT CẢ'}</button>)}
          <small>{!connected ? 'Mất kết nối backend' : eventAge === null ? 'Chưa nhận sự kiện' : 'Sự kiện cuối: ' + eventAge + ' giây trước'}</small>
          <button type="button" className="tarot-button tarot-button-secondary" onClick={() => { if (feedRef.current) feedRef.current.scrollTop = 0; }}>MỚI NHẤT</button>
        </div>
        <div className="tarot-tiktok-feed" ref={feedRef}>
          {feedEvents.length === 0
            ? <div className="tarot-empty">Chưa có sự kiện trong bộ lọc này. Chọn TẤT CẢ để xem JOIN, LIKE và các tương tác khác.</div>
            : feedEvents.map(item => <TikTokActivityRow key={item.id} item={item} />)}
        </div>
        <div className="tarot-comment-examples"><strong>Đã xếp hàng: {tiktokSnapshot.status.requestsQueued} · Chat thường: {tiktokSnapshot.status.commentsIgnored} · Không hợp lệ / từ chối: {tiktokSnapshot.status.requestsRejected} · Quà đã cộng: {tiktokSnapshot.status.giftsApplied} · Quà lỗi: {tiktokSnapshot.status.giftsRejected}</strong><code>bói tình yêu: Người ấy có thật lòng?</code><code>CAREER | Có nên đổi công việc?</code><code>bói tài chính: Tháng tới thế nào?</code></div>
        <p className="tarot-simulator-note">Bình luận hợp lệ tự tạo ticket FREE hoặc dùng xu đã tặng trước đó. Sáu chủ đề: tình yêu, sự nghiệp, tài chính, gia đình, bản thân, tương lai. Chống spam 5 giây mỗi người; không giới hạn tổng số lượt. Quà thật nâng cấp ticket cũ nhất: 1–9 xu = PRIORITY (3 lá), từ 10 xu = PREMIUM (5 lá). Nếu chưa có câu hỏi, giữ xu chờ lượt sau.</p>
      </section>

      <section className="tarot-panel tarot-tiktok-panel">
        <header className="tarot-panel-heading"><div><span className="tarot-kicker">P4.5 · SQLITE</span><h2>Lịch sử đã lưu</h2></div><button className="tarot-button tarot-button-secondary" onClick={() => void refreshHistory()} disabled={!connected}>TẢI LỊCH SỬ</button></header>
        {historyError && <p role="alert">{historyError}</p>}
        {history && <>
          <div className="tarot-tiktok-metrics"><div><small>NGƯỜI XEM</small><strong>{history.viewers}</strong></div><div><small>LƯỢT ĐÃ XONG</small><strong>{history.readings}</strong></div><div><small>QUÀ ĐÃ LƯU</small><strong>{history.gifts}</strong></div><div><small>SỰ KIỆN</small><strong>{history.acceptedEvents}</strong></div></div>
          <details><summary>20 lượt bói gần nhất</summary>{history.recentReadings.map(({reading, completedAt}) => <article key={reading.id} className="tarot-ticket"><div className="tarot-ticket-main"><strong>{reading.displayName} · {reading.tier}</strong><p>{reading.question}</p><p>{reading.cards.map(c=>c.nameVi).join(' · ')}</p><small>{new Date(completedAt).toLocaleString('vi-VN')}</small></div></article>)}</details>
          <details><summary>20 quà gần nhất</summary>{history.recentGifts.map(g => <article key={g.event_id} className="tarot-ticket"><div className="tarot-ticket-main"><strong>{g.gift_name} · {g.total} xu</strong><small>{new Date(g.created_at).toLocaleString('vi-VN')}</small></div></article>)}</details>
        </>}
        <p className="tarot-simulator-note">Hàng chờ, bài đã rút, quà và ID sự kiện được lưu cục bộ. Sau khởi động lại, AUTO sẽ tạm dừng; kiểm tra lượt đang diễn ra trước khi tiếp tục.</p>
      </section>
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
              <button className="tarot-button tarot-button-primary" onClick={() => runAdminAction('next')} disabled={!connected || busy || auto.mode === 'AUTO' || Boolean(reading)}>NEXT · BẮT ĐẦU LƯỢT</button>
              <button className="tarot-button tarot-button-secondary" onClick={() => runAdminAction('reveal-next')} disabled={!connected || busy || auto.mode === 'AUTO' || !reading || allRevealed}>LẬT LÁ TIẾP THEO</button>
              <button className="tarot-button tarot-button-danger" onClick={() => runAdminAction('finish')} disabled={!connected || busy || auto.mode === 'AUTO' || !reading}>HOÀN TẤT LƯỢT</button>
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
      <footer className="tarot-footer"><span>TAROT LIVE · P4.5 SQLITE</span><span>{tiktokSnapshot.status.state === 'CONNECTED' ? 'TIKTOK LIVE CONNECTED' : 'SIMULATION AVAILABLE'}</span></footer>
    </main>
  );
}
