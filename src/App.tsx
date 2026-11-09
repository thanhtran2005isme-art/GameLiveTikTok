import { useEffect, useRef, useState, type FormEvent } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  ActionResult,
  AdminResult,
  ClientToServerEvents,
  GameAction,
  GameSnapshot,
  ServerToClientEvents,
  SimulationCommentResult,
  SimulationStatus,
  TikTokLiveStatus,
} from './types';
import GameCanvas from './game/GameCanvas';
import MatchResultPanel from './game/MatchResultPanel';
import ZoroAnimationGallery from './game/ZoroAnimationGallery';

type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type ConnectionState = 'connecting' | 'connected' | 'disconnected';

const EMPTY_SNAPSHOT: GameSnapshot = {
  status: 'LOBBY',
  winner: null,
  round: 1,
  bossName: 'PHE ĐỎ',
  bossSubtitle: 'ĐỐI KHÁNG HAI ĐỘI',
  bossHp: 0,
  bossMaxHp: 0,
  teamHp: 100,
  teamShield: 0,
  bossTeamHp: 100,
  bossTeamShield: 0,
  playerEnergy: 0,
  bossEnergy: 0,
  playerEnergyReadyAt: null,
  bossEnergyReadyAt: null,
  factionMembers: [],
  factionEffects: [],
  remainingSeconds: 180,
  players: [],
  feed: [],
  actionSequence: 0,
  latestAction: null,
  latestActorId: null,
  combatEvents: [],
  supportEvents: [],
  totalDamage: 0,
  lastTickAt: 0,
  nextBossAttackAt: 0,
  bossAttackCount: 0,
  bossTargetCursor: 0,
};

const EMPTY_TIKTOK_STATUS: TikTokLiveStatus = {
  state: 'DISCONNECTED',
  enabled: false,
  username: null,
  roomId: null,
  lastEventAt: null,
  lastEventType: null,
  lastEventSummary: null,
  eventsReceived: 0,
  commandsApplied: 0,
  commandsRejected: 0,
  commentsIgnored: 0,
  duplicateEvents: 0,
  likesTotal: 0,
  likeMilestones: 0,
  likeMilestoneSize: 100,
  giftStreaksCompleted: 0,
  giftItemsCompleted: 0,
  lastError: null,
  reconnectAttempt: 0,
  nextReconnectAt: null,
};

function formatTime(seconds: number): string {
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}

function roleLabel(role: GameSnapshot['players'][number]['role']): string {
  if (role === 'WARRIOR') return 'Chiến Binh';
  if (role === 'HEALER') return 'Trị Liệu';
  return 'Hộ Vệ';
}

function StatusPill({ status }: { status: GameSnapshot['status'] }) {
  const labels = {
    LOBBY: 'PHÒNG CHỜ',
    BATTLE: 'ĐANG CHIẾN ĐẤU',
    VICTORY: 'PHE PLAYER THẮNG',
    DEFEAT: 'PHE BOSS THẮNG',
    DRAW: 'HÒA',
  };
  return <span className={'status-pill status-' + status.toLowerCase()}><span className="status-dot" />{labels[status]}</span>;
}

function useGameConnection() {
  const [snapshot, setSnapshot] = useState<GameSnapshot>(EMPTY_SNAPSHOT);
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  const [notice, setNotice] = useState('');
  const [simulationStatus, setSimulationStatus] = useState<SimulationStatus>({ running: false, viewerCount: 0, intervalMs: 2_500 });
  const [tiktokStatus, setTikTokStatus] = useState<TikTokLiveStatus>(EMPTY_TIKTOK_STATUS);
  const socketRef = useRef<GameSocket | null>(null);

  useEffect(() => {
    const socket = io({
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      timeout: 5_000,
    }) as GameSocket;
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnection('connected');
      setNotice('Đã kết nối Game Server.');
    });
    socket.on('disconnect', () => {
      setConnection('disconnected');
      setTikTokStatus(EMPTY_TIKTOK_STATUS);
      setNotice('Mất kết nối Game Server. Đang thử kết nối lại...');
    });
    socket.on('connect_error', () => {
      setConnection('disconnected');
      setNotice('Không kết nối được backend. Hãy kiểm tra npm run dev.');
    });
    socket.on('simulation:status', (status) => setSimulationStatus(status));
    socket.on('tiktok:status', (status) => setTikTokStatus(status));
    socket.on('game:snapshot', (nextSnapshot) => {
      setSnapshot(nextSnapshot);
    });
    socket.on('game:action-result', (result: ActionResult) => {
      setNotice(result.message);
    });
    socket.on('game:admin-result', (result: AdminResult) => {
      setNotice(result.message);
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const sendAction = (action: GameAction, displayName: string) => {
    const socket = socketRef.current;
    const safeName = displayName.trim().slice(0, 24);
    if (!socket?.connected || !safeName) {
      setNotice(!safeName ? 'Hãy nhập nickname trước.' : 'Backend chưa kết nối.');
      return;
    }
    const identity = safeName.normalize('NFKC').toLowerCase().replace(/\s+/g, '_');
    socket.emit('game:command', {
      eventId: globalThis.crypto?.randomUUID?.() ?? `demo-${Date.now()}-${Math.random()}`,
      userId: 'demo:' + identity,
      displayName: safeName,
      action,
    });
  };

  const sendComment = (displayName: string, text: string): Promise<SimulationCommentResult | null> => {
    const socket = socketRef.current;
    const safeName = displayName.trim().slice(0, 24);
    const safeText = text.trim().slice(0, 200);
    if (!socket?.connected) {
      setNotice('Backend chưa kết nối.');
      return Promise.resolve(null);
    }
    if (!safeName || !safeText) {
      setNotice('Hãy nhập nickname và nội dung bình luận.');
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      socket.emit('simulation:comment:send', {
        eventId: globalThis.crypto?.randomUUID?.() ?? ('comment-' + Date.now() + '-' + Math.random()),
        displayName: safeName,
        text: safeText,
      }, resolve);
    });
  };

  const startBattle = () => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      setNotice('Backend chưa kết nối.');
      return;
    }
    socket.emit('admin:start');
  };

  const resetBattle = () => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      setNotice('Backend chưa kết nối.');
      return;
    }
    socket.emit('admin:reset');
  };

  const startSimulation = (viewerCount: number) => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      setNotice('Backend chưa kết nối.');
      return;
    }
    socket.emit('admin:simulation:start', viewerCount);
    setNotice('Đang tạo người xem ảo và khởi động luồng bình luận giả lập...');
  };

  const stopSimulation = () => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      setNotice('Backend chưa kết nối.');
      return;
    }
    socket.emit('admin:simulation:stop');
    setNotice('Đã yêu cầu dừng luồng tương tác giả lập.');
  };

  const connectTikTok = (username: string) => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      setNotice('Backend chưa kết nối.');
      return;
    }
    socket.emit('admin:tiktok:connect', username.trim());
    setNotice('Đang yêu cầu backend kết nối TikTok LIVE...');
  };

  const disconnectTikTok = () => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      setNotice('Backend chưa kết nối.');
      return;
    }
    socket.emit('admin:tiktok:disconnect');
    setNotice('Đã yêu cầu ngắt kết nối TikTok LIVE.');
  };

  return {
    snapshot, connection, notice, simulationStatus, tiktokStatus,
    sendAction, sendComment, startBattle, resetBattle, startSimulation, stopSimulation,
    connectTikTok, disconnectTikTok,
  };
}

function Dashboard() {
  const { snapshot, connection, notice, simulationStatus, tiktokStatus, sendAction, sendComment, startBattle, resetBattle, startSimulation, stopSimulation, connectTikTok, disconnectTikTok } = useGameConnection();
  const [viewerName, setViewerName] = useState('Viewer_01');
  const [tiktokUsername, setTikTokUsername] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentHistory, setCommentHistory] = useState<SimulationCommentResult[]>([]);
  const [simulationViewerCount, setSimulationViewerCount] = useState(6);

  const submitComment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = commentText.trim();
    const name = viewerName.trim();
    if (!text || !name) return;
    setCommentText('');
    void sendComment(name, text).then((result) => {
      if (result) setCommentHistory((current) => [...current, result].slice(-50));
    });
  };

  const submitTikTokConnect = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (tiktokUsername.trim()) connectTikTok(tiktokUsername);
  };

  useEffect(() => {
    if (tiktokStatus.username) setTikTokUsername(tiktokStatus.username);
  }, [tiktokStatus.username]);
  const topPlayers = snapshot.players.filter((player) => player.faction === 'PLAYER').sort((a, b) => b.damage - a.damage).slice(0, 5);
  const topBossFighters = snapshot.players.filter((player) => player.faction === 'BOSS').sort((a, b) => b.damage - a.damage).slice(0, 5);
  const playerFighters = snapshot.players.filter((player) => player.faction === 'PLAYER');
  const bossFighters = snapshot.players.filter((player) => player.faction === 'BOSS');
  const topPlayerSupporters = snapshot.factionMembers.filter((member) => member.faction === 'PLAYER').sort((a, b) => b.contribution - a.contribution).slice(0, 5);
  const topBossSupporters = snapshot.factionMembers.filter((member) => member.faction === 'BOSS').sort((a, b) => b.contribution - a.contribution).slice(0, 5);

  const openDisplay = () => {
    const display = window.open('/game', 'boss-battle-display', 'popup,width=1440,height=810');
    if (!display) window.alert('Trình duyệt đã chặn pop-up. Hãy cho phép pop-up hoặc mở thủ công đường dẫn /game.');
  };

  return (
    <main className="dashboard-shell">
      <header className="app-header">
        <a className="brand" href="/"><span className="brand-mark">⚔</span><span><strong>FACTION WAR LIVE</strong><small>TWO TEAMS · MVP 2.6</small></span></a>
        <div className="header-right">
          <span className="connection-label"><span className="connection-dot" /> {connection === 'connected' ? 'GAME SERVER ONLINE' : connection === 'connecting' ? 'CONNECTING...' : 'SERVER OFFLINE'}</span>
          <span className="header-divider" />
          <span className="round-label">ROUND #{String(snapshot.round).padStart(3, '0')}</span>
        </div>
      </header>

      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> CREATOR CONSOLE / BACKEND AUTHORITATIVE</div>
          <h1>Điều khiển <span>đấu trường hai phe.</span></h1>
          <p>Hai đội Zoro đánh lẫn nhau: P hoặc PLAYER vào phe xanh, B hoặc BOSS vào phe đỏ. Mỗi chiến binh tự động đánh kẻ địch phe đối diện và dùng skill. Không có Boss NPC 25.000 HP.</p>
        </div>
        <div className="welcome-actions"><a className="secondary-button open-gallery-button" href="/zoro-test">⚔ ZORO ANIMATION LAB</a><button className="primary-button open-display-button" onClick={openDisplay}>▣ MỞ MÀN HÌNH GAME <span className="button-arrow">↗</span></button></div>
      </section>

      <section className="panel mode-panel">
        <div className="panel-heading">
          <div><span className="panel-kicker">INPUT SOURCE</span><h2>Chế độ kết nối người xem</h2></div>
          <span className="demo-tag">{tiktokStatus.state === 'CONNECTED' ? 'TIKTOK LIVE CONNECTED' : 'SIMULATION + TIKTOK ADAPTER'}</span>
        </div>
        <div className="mode-grid">
          <div className="mode-card mode-card-active">
            <div className="mode-card-heading"><span className="mode-indicator" /> SIMULATION MODE <span className={simulationStatus.running ? 'mode-state running' : 'mode-state'}>{simulationStatus.running ? 'ĐANG CHẠY' : 'SẴN SÀNG'}</span></div>
            <strong>Giả lập LIVE ngay trên máy</strong>
            <p>Tạo người xem ảo, tự gửi JOIN, bình luận lệnh và quà demo qua cùng Game Server. Không cần tài khoản hay API TikTok.</p>
            <div className="simulation-controls">
              <label className="simulation-count">Người xem ảo
                <select value={simulationViewerCount} onChange={(event) => setSimulationViewerCount(Number(event.target.value))} disabled={simulationStatus.running}>
                  <option value={3}>3 người</option>
                  <option value={6}>6 người</option>
                  <option value={9}>9 người</option>
                  <option value={12}>12 người</option>
                </select>
              </label>
              <button className="primary-button" onClick={() => startSimulation(simulationViewerCount)} disabled={connection !== 'connected' || simulationStatus.running}>▶ BẬT GIẢ LẬP</button>
              <button className="secondary-button" onClick={stopSimulation} disabled={connection !== 'connected' || !simulationStatus.running}>■ DỪNG GIẢ LẬP</button>
            </div>
            <small className="mode-footnote">{simulationStatus.running
              ? `${simulationStatus.viewerCount} người xem ảo đã được tạo · tương tác mỗi ${(simulationStatus.intervalMs / 1000).toLocaleString('vi-VN')} giây khi trận đang chạy.`
              : 'Bật giả lập để tạo người xem ảo. Sau đó nhấn Bắt đầu trận; các tương tác sẽ tự phát sinh.'}</small>
          </div>
          <div className={'mode-card' + (tiktokStatus.state === 'CONNECTED' ? ' mode-card-active' : '')}>
            <div className="mode-card-heading">
              <span className={'mode-indicator' + (tiktokStatus.state === 'CONNECTED' ? '' : ' muted')} />
              TIKTOK LIVE
              <span className={'mode-state' + (tiktokStatus.state === 'CONNECTED' ? ' running' : ' unavailable')}>
                {tiktokStatus.state === 'CONNECTED' ? 'ĐANG NHẬN LIVE' : tiktokStatus.state === 'CONNECTING' ? 'ĐANG KẾT NỐI' : tiktokStatus.state === 'RECONNECTING' ? 'ĐANG KẾT NỐI LẠI' : tiktokStatus.state === 'ERROR' ? 'CẦN KIỂM TRA' : 'CHƯA KẾT NỐI'}
              </span>
            </div>
            <strong>Nhận sự kiện từ LIVE thật</strong>
            <p>Nhập @username của kênh đang phát LIVE. Backend kết nối server-side; không nhập cookie hoặc session TikTok vào Dashboard.</p>
            <form className="tiktok-connect-controls" onSubmit={submitTikTokConnect}>
              <label className="tiktok-username-control">TikTok @username
                <input value={tiktokUsername} onChange={(event) => setTikTokUsername(event.target.value)} maxLength={80} placeholder="@your_channel" disabled={tiktokStatus.state === 'CONNECTING' || tiktokStatus.state === 'RECONNECTING'} />
              </label>
              <button className="primary-button" type="submit" disabled={connection !== 'connected' || !tiktokUsername.trim() || tiktokStatus.state === 'CONNECTING' || tiktokStatus.state === 'CONNECTED' || tiktokStatus.state === 'RECONNECTING'}>▶ KẾT NỐI</button>
              <button className="secondary-button" type="button" onClick={disconnectTikTok} disabled={connection !== 'connected' || !tiktokStatus.enabled}>■ NGẮT</button>
            </form>
            <div className="tiktok-live-stats">
              <span>Commands <b>{tiktokStatus.commandsApplied}</b></span>
              <span>Likes <b>{tiktokStatus.likesTotal.toLocaleString('vi-VN')}</b></span>
              <span>Milestones <b>{tiktokStatus.likeMilestones}</b></span>
              <span>Gift streaks <b>{tiktokStatus.giftStreaksCompleted}</b></span>
              <span>Rejected <b>{tiktokStatus.commandsRejected}</b></span>
              <span>Duplicates <b>{tiktokStatus.duplicateEvents}</b></span>
            </div>
            <small className="mode-footnote">{tiktokStatus.lastError ?? (tiktokStatus.state === 'CONNECTED'
              ? 'Đã kết nối. Like/Gift hiện được thống kê; Gift chưa cộng Energy cho đến khi có bảng mapping được duyệt.'
              : 'Connector là optional dependency. Xem docs/TIKTOK_INTEGRATION.md và duyệt AGPL-3.0-only trước khi cài.')}</small>
            {tiktokStatus.lastEventSummary && <small className="tiktok-last-event">{tiktokStatus.lastEventSummary}{tiktokStatus.lastEventAt ? ' · ' + new Date(tiktokStatus.lastEventAt).toLocaleTimeString('vi-VN') : ''}</small>}
          </div>
        </div>
      </section>

      <section className="overview-grid">
        <article className="metric-card"><div className="metric-icon violet">♟</div><div><span>CHIẾN BINH HAI PHE</span><strong>{snapshot.players.length}</strong><small>{playerFighters.length} phe xanh · {bossFighters.length} phe đỏ</small></div></article>
        <article className="metric-card"><div className="metric-icon red">♥</div><div><span>HP HAI ĐỘI</span><strong>{snapshot.teamHp}<i>%</i> : {snapshot.bossTeamHp}<i>%</i></strong><small>PHE XANH (Player) vs PHE ĐỎ (Boss)</small></div></article>
        <article className="metric-card"><div className="metric-icon amber">◈</div><div><span>TỔNG SÁT THƯƠNG</span><strong>{snapshot.totalDamage.toLocaleString('vi-VN')}</strong><small>Backend xác nhận</small></div></article>
        <article className="metric-card"><div className="metric-icon teal">◷</div><div><span>THỜI GIAN CÒN</span><strong>{formatTime(snapshot.remainingSeconds)}</strong><small>{snapshot.status === 'BATTLE' ? 'Trận đang diễn ra' : 'Chưa bắt đầu'}</small></div></article>
      </section>

      <section className="workspace-grid">
        <div className="workspace-main">
          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">LIVE MATCH</span><h2>Trạng thái trận đấu</h2></div><StatusPill status={snapshot.status} /></div>
            <div className="boss-summary faction-duel-summary"><div className="boss-emblem">⚔</div><div className="boss-info"><span>ĐẤU TRƯỜNG PVP · HAI PHE ĐÁNH LẪN NHAU</span><strong>PLAYER (XANH) VS BOSS (ĐỎ)</strong><div className="duel-progress"><div><i style={{ width: snapshot.teamHp + '%' }} /></div><div><i style={{ width: snapshot.bossTeamHp + '%' }} /></div></div><small>Player còn {playerFighters.filter(p => p.hp > 0).length}/{playerFighters.length} · Boss còn {bossFighters.filter(p => p.hp > 0).length}/{bossFighters.length}</small></div><div className="boss-level"><small>VÒNG</small><strong>{snapshot.round}</strong></div></div>
            <div className="team-bars">
              <div className="team-bar-row"><span>❤ HP phe Player (xanh)</span><div className="thin-track"><i className="team-hp-fill" style={{ width: snapshot.teamHp + '%' }} /></div><b>{snapshot.teamHp}%</b></div>
              <div className="team-bar-row"><span>◈ Khiên trung bình phe Player</span><div className="thin-track"><i className="shield-fill" style={{ width: snapshot.teamShield + '%' }} /></div><b>{snapshot.teamShield}%</b></div>
              <div className="team-bar-row"><span>❤ HP phe Boss (đỏ)</span><div className="thin-track"><i className="boss-energy-fill" style={{ width: snapshot.bossTeamHp + '%' }} /></div><b>{snapshot.bossTeamHp}%</b></div>
              <div className="team-bar-row"><span>◈ Khiên trung bình phe Boss</span><div className="thin-track"><i className="shield-fill" style={{ width: snapshot.bossTeamShield + '%' }} /></div><b>{snapshot.bossTeamShield}%</b></div>
              <div className="team-bar-row"><span>🛡 Energy Player</span><div className="thin-track"><i className="player-energy-fill" style={{ width: snapshot.playerEnergy + '%' }} /></div><b>{snapshot.playerEnergy}%</b></div>
              <div className="team-bar-row"><span>🐉 Energy Boss</span><div className="thin-track"><i className="boss-energy-fill" style={{ width: snapshot.bossEnergy + '%' }} /></div><b>{snapshot.bossEnergy}%</b></div>
            </div>
            {snapshot.status === 'BATTLE' && <p className="auto-combat-status">⚔ AUTO-COMBAT PVP · Hai phe cùng tự động đánh kẻ địch và dùng skill theo cooldown.</p>}
            <div className="match-actions">
              <button className="primary-button" onClick={startBattle} disabled={connection !== 'connected' || snapshot.status !== 'LOBBY' || playerFighters.length === 0 || bossFighters.length === 0}>▶ BẮT ĐẦU TRẬN</button>
              <button className="secondary-button" onClick={resetBattle} disabled={connection !== 'connected'}>↻ RESET / VÒNG MỚI</button>
            </div>
          </article>

          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">TIKTOK LIVE CHAT · SIMULATOR</span><h2>Khung bình luận LIVE</h2></div><span className="demo-tag">LOCAL CHAT</span></div>
            <label className="input-label" htmlFor="viewer-name">Nickname người xem</label>
            <div className="viewer-input-row"><input id="viewer-name" value={viewerName} onChange={(event) => setViewerName(event.target.value)} maxLength={24} placeholder="Nhập nickname..." /><button type="button" className="secondary-button compact-button" onClick={() => setViewerName('Viewer_' + String(snapshot.players.length + 1).padStart(2, '0'))}>Tạo tên</button></div>
            <form className="chat-composer" onSubmit={submitComment}>
              <input aria-label="Nội dung bình luận" value={commentText} onChange={(event) => setCommentText(event.target.value)} maxLength={200} placeholder="PLAYER/P, BOSS/B, GIFT, A, S, H, D..." />
              <button className="primary-button" type="submit" disabled={connection !== 'connected' || !commentText.trim() || !viewerName.trim()}>GỬI COMMENT</button>
            </form>
            <div className="chat-command-hint"><span>CHỌN PHE / LỆNH</span><kbd>PLAYER / P</kbd><kbd>BOSS / B</kbd><kbd>A</kbd><kbd>S</kbd><kbd>H</kbd><kbd>D</kbd><kbd>GIFT</kbd></div>
            <div className="chat-history" aria-live="polite" aria-label="Lịch sử bình luận giả lập">
              {commentHistory.length === 0
                ? <div className="chat-empty">Chưa có bình luận. Nhập comment ở trên để thử như TikTok LIVE.</div>
                : commentHistory.slice().reverse().map((comment) => (
                  <div className="chat-message" key={comment.eventId}>
                    <div className="chat-message-top"><strong>{comment.displayName}</strong><time>{new Date(comment.receivedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time></div>
                    <p>{comment.text}</p>
                    <div className="chat-message-bottom">
                      <span className={'chat-result chat-result-' + comment.status.toLowerCase()}>{comment.action ? comment.action : 'COMMENT THƯỜNG'} · {comment.status === 'APPLIED' ? 'ĐÃ ÁP DỤNG' : comment.status === 'REJECTED' ? 'BỊ TỪ CHỐI' : 'KHÔNG CÓ LỆNH'}</span>
                      <small>{comment.message}</small>
                    </div>
                  </div>
                ))}
            </div>
            <details className="quick-actions">
              <summary>Hiện các nút gửi lệnh nhanh (không cần gõ comment)</summary>
              <div className="action-grid">
                <button className="event-button join" onClick={() => sendAction('JOIN', viewerName)} disabled={connection !== 'connected'}><span className="event-icon">＋</span><span><strong>PLAYER / JOIN</strong><small>Chiến binh Zoro phe Player</small></span></button>
                <button className="event-button boss-faction" onClick={() => sendAction('JOIN_BOSS', viewerName)} disabled={connection !== 'connected'}><span className="event-icon">🐉</span><span><strong>JOIN BOSS</strong><small>Chiến binh Zoro phe Boss</small></span></button>
                <button className="event-button attack" onClick={() => sendAction('ATTACK', viewerName)} disabled={connection !== 'connected'}><span className="event-icon">⚔</span><span><strong>ATTACK</strong><small>Gây sát thương</small></span></button>
                <button className="event-button skill" onClick={() => sendAction('SKILL', viewerName)} disabled={connection !== 'connected'}><span className="event-icon">✦</span><span><strong>SKILL</strong><small>Tuyệt kỹ gây sát thương</small></span></button>
                <button className="event-button heal" onClick={() => sendAction('HEAL', viewerName)} disabled={connection !== 'connected'}><span className="event-icon">✚</span><span><strong>HEAL</strong><small>Hồi người thấp HP</small></span></button>
                <button className="event-button defend" onClick={() => sendAction('DEFEND', viewerName)} disabled={connection !== 'connected'}><span className="event-icon">⬡</span><span><strong>DEFEND</strong><small>Tạo khiên cá nhân</small></span></button>
                <button className="event-button gift" onClick={() => sendAction('GIFT', viewerName)} disabled={connection !== 'connected'}><span className="event-icon">✦</span><span><strong>GIFT</strong><small>Cổ vũ demo</small></span></button>
              </div>
            </details>
            <p className="simulator-note">PLAYER/P và BOSS/B đều tạo chiến binh Zoro 100 HP. Hai phe dùng chung skill, cooldown theo vai trò. GIFT demo cộng 20 Energy cho phe đã chọn; đủ 100 kích hoạt Ultimate đối xứng. TikTok LIVE chưa kết nối.</p>
            {notice && <p className="simulator-note" role="status">{notice}</p>}
          </article>

          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">VIEWER COMMANDS</span><h2>Lệnh hiển thị cho người xem</h2></div></div>
            <div className="command-list"><div><kbd>PLAYER / P</kbd><span>Vào đội Zoro phe xanh đối kháng phe đỏ</span></div><div><kbd>BOSS / B</kbd><span>Vào đội Zoro phe đỏ đối kháng phe xanh</span></div><div><kbd>A</kbd><span>Tấn công chiến binh phe đối diện</span></div><div><kbd>S</kbd><span>Dùng tuyệt kỹ</span></div><div><kbd>H</kbd><span>Hồi máu đồng đội</span></div><div><kbd>D</kbd><span>Tạo khiên cá nhân</span></div><div><kbd>GIFT</kbd><span>Tăng Energy cho phe đã chọn</span></div></div>
          </article>
        </div>

        <aside className="workspace-side">
          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">SERVER EVENTS</span><h2>Hoạt động gần đây</h2></div><span className="live-indicator">● REALTIME</span></div>
            <div className="feed-list">
              {[...snapshot.feed].reverse().map((item) => <div className={'feed-item feed-' + item.kind} key={item.id}><span className="feed-symbol">{item.kind === 'join' ? '+' : item.kind === 'attack' ? '⚔' : item.kind === 'heal' ? '✚' : item.kind === 'gift' ? '✦' : item.kind === 'defend' ? '⬡' : item.kind === 'boss' ? '☠' : '•'}</span><div><p><strong>{item.user}</strong> {item.message}</p><time>{item.time}</time></div></div>)}
            </div>
          </article>
          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">RAID PARTY</span><h2>Chiến binh hai phe</h2></div><span className="count-badge">{snapshot.players.length}</span></div>
            <div className="faction-roster-pvp">
              {([
                { name: '🛡 PHE XANH · PLAYER', players: topPlayers, faction: 'PLAYER' },
                { name: '⚔ PHE ĐỎ · BOSS', players: topBossFighters, faction: 'BOSS' },
              ] as const).map(group => (
                <section className={'faction-roster-group faction-roster-' + group.faction.toLowerCase()} key={group.faction}>
                  <div className="faction-roster-heading"><strong>{group.name}</strong><span>{snapshot.players.filter(p => p.faction === group.faction && p.hp > 0).length}/{snapshot.players.filter(p => p.faction === group.faction).length} còn sống</span></div>
                  {group.players.length ? <div className="roster-list">{group.players.map((player, index) => (
                    <div className="roster-item" key={player.id}>
                      <span className={'rank rank-' + (index + 1)}>{index + 1}</span>
                      <span className="player-avatar" style={{ backgroundColor: '#' + player.color.toString(16).padStart(6, '0') }}>{player.displayName.slice(0, 1).toUpperCase()}</span>
                      <div className="roster-name"><strong>{player.displayName}</strong><small>{roleLabel(player.role)} · HP {player.hp}/{player.maxHp} · Khiên {player.shield}</small></div>
                      <b>{player.damage.toLocaleString('vi-VN')}</b>
                    </div>
                  ))}</div> : <div className="empty-roster"><strong>Chưa có chiến binh</strong><small>Gõ {group.faction === 'PLAYER' ? 'P / PLAYER' : 'B / BOSS'} để vào phe.</small></div>}
                </section>
              ))}
            </div>
          </article>
          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">FACTION WAR</span><h2>Bảng đóng góp hai phe</h2></div><span className="demo-tag">GIFT ENERGY</span></div>
            <div className="faction-support-grid">
              <section className="faction-support faction-support-player">
                <div className="faction-support-heading"><strong>🛡 PHE PLAYER (XANH)</strong><b>{snapshot.factionMembers.filter((member) => member.faction === 'PLAYER').length}</b></div>
                <small>{snapshot.playerEnergy}% Energy · 100 kích hoạt Ultimate lên phe đỏ</small>
                {topPlayerSupporters.length ? topPlayerSupporters.map((member, index) => <div className="faction-support-row" key={member.id}><span>{index + 1}. {member.displayName}</span><b>{member.contribution} pts</b></div>) : <p className="faction-empty">Chưa có người tham gia phe Player.</p>}
              </section>
              <section className="faction-support faction-support-boss">
                <div className="faction-support-heading"><strong>⚔ PHE BOSS (ĐỎ)</strong><b>{snapshot.factionMembers.filter((member) => member.faction === 'BOSS').length}</b></div>
                <small>{snapshot.bossEnergy}% Energy · 100 kích hoạt Ultimate lên phe xanh</small>
                {topBossSupporters.length ? topBossSupporters.map((member, index) => <div className="faction-support-row" key={member.id}><span>{index + 1}. {member.displayName}</span><b>{member.contribution} pts</b></div>) : <p className="faction-empty">Chưa có người tham gia phe Boss.</p>}
              </section>
            </div>
            <p className="simulator-note">Điểm đóng góp chỉ là điểm demo hiện tại; adapter TikTok sẽ quy đổi theo dữ liệu quà thật sau này.</p>
          </article>

          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">STREAM SETUP</span><h2>Đưa game lên LIVE</h2></div></div>
            <ol className="setup-steps"><li><span>1</span><div><strong>Mở màn hình game</strong><small>Nhấn nút phía trên để mở /game.</small></div></li><li><span>2</span><div><strong>Mở TikTok LIVE Studio</strong><small>Thêm nguồn Window Capture.</small></div></li><li><span>3</span><div><strong>Capture cửa sổ /game</strong><small>Giữ tỷ lệ ngang 16:9.</small></div></li></ol>
            <div className="connector-warning"><span>ⓘ</span><p>TikTok LIVE chưa kết nối. Đây là backend game + Simulation Adapter.</p></div>
          </article>
        </aside>
      </section>
      <footer className="app-footer"><span>⚔ FACTION WAR LIVE <i>MVP 2.6 · PVP</i></span><span>{connection === 'connected' ? 'BACKEND ONLINE · TIKTOK NOT CONNECTED' : 'BACKEND OFFLINE'}</span></footer>
    </main>
  );
}

function GameDisplay() {
  const { snapshot, connection } = useGameConnection();
  const teams = {
    PLAYER: snapshot.players.filter(p => p.faction === 'PLAYER'),
    BOSS: snapshot.players.filter(p => p.faction === 'BOSS'),
  };
  const over = snapshot.status === 'VICTORY' || snapshot.status === 'DEFEAT' || snapshot.status === 'DRAW';
  const alive = {
    PLAYER: teams.PLAYER.filter(p=>p.hp>0).length,
    BOSS: teams.BOSS.filter(p=>p.hp>0).length,
  };
  const rotating = alive.PLAYER > 6 || alive.BOSS > 6;
  return (
    <main className="game-display-shell">
      <div className="game-display-frame">
        <GameCanvas snapshot={snapshot} />
        <div className="game-overlay">
          <header className="game-overlay-top">
            <div className="game-brand"><span>⚔</span><div><strong>FACTION WAR LIVE</strong><small>ROUND #{String(snapshot.round).padStart(3,'0')}</small></div></div>
            <StatusPill status={snapshot.status} />
            <div className="game-timer"><small>THỜI GIAN</small><strong>{formatTime(snapshot.remainingSeconds)}</strong></div>
          </header>
          <div className="faction-battle-hud">
            <section className="faction-battle-team faction-battle-player">
              <div className="faction-battle-heading"><strong>🛡 PHE XANH · PLAYER</strong><span>{alive.PLAYER}/{teams.PLAYER.length} sống</span></div>
              <div className="faction-battle-hp"><i style={{width:snapshot.teamHp+'%'}}/></div>
              <small>HP {snapshot.teamHp}% · KHIÊN TRUNG BÌNH {snapshot.teamShield}</small>
              <div className="faction-battle-energy"><i style={{width:snapshot.playerEnergy+'%'}}/></div>
              <small>ULTIMATE {snapshot.playerEnergy}/100</small>
            </section>
            <div className="faction-versus">VS</div>
            <section className="faction-battle-team faction-battle-boss">
              <div className="faction-battle-heading"><strong>⚔ PHE ĐỎ · BOSS</strong><span>{alive.BOSS}/{teams.BOSS.length} sống</span></div>
              <div className="faction-battle-hp"><i style={{width:snapshot.bossTeamHp+'%'}}/></div>
              <small>HP {snapshot.bossTeamHp}% · KHIÊN TRUNG BÌNH {snapshot.bossTeamShield}</small>
              <div className="faction-battle-energy"><i style={{width:snapshot.bossEnergy+'%'}}/></div>
              <small>ULTIMATE {snapshot.bossEnergy}/100</small>
            </section>
          </div>
          {snapshot.status==='LOBBY'&&
            <div className="game-stage-callout lobby-callout">
              <strong>CHỌN PHE · ĐẤU TRƯỜNG PVP</strong>
              <span>P / PLAYER VÀO PHE XANH · B / BOSS VÀO PHE ĐỎ</span>
            </div>}
          {over&&<MatchResultPanel snapshot={snapshot}/>}
          <footer className="game-live-command-strip">
            <span className="game-live-team game-live-player">🛡 XANH {alive.PLAYER}/{teams.PLAYER.length}</span>
            <div className="game-live-controls">
              <strong>P / B CHỌN PHE</strong>
              <span>A ĐÁNH · S SKILL · H HỒI MÁU · D KHIÊN · GIFT NẠP ENERGY</span>
              {rotating && snapshot.status==='BATTLE' && <small>ĐỔI LƯỢT HIỂN THỊ 10 GIÂY/LẦN</small>}
            </div>
            <span className="game-live-team game-live-boss">ĐỎ {alive.BOSS}/{teams.BOSS.length} ⚔</span>
          </footer>
        </div>
      </div>
      <div className="display-caption">
        <span>GAME DISPLAY · 16:9 · {connection==='connected'?'SERVER CONNECTED':'SERVER DISCONNECTED'}</span>
        <span>SIMULATION MODE · TIKTOK LIVE CHƯA KẾT NỐI</span>
      </div>
    </main>
  );
}

export default function App() {
  const pathname = window.location.pathname;
  if (pathname === '/zoro-test') return <ZoroAnimationGallery />;
  if (pathname === '/game') return <GameDisplay />;
  return <Dashboard />;
}
