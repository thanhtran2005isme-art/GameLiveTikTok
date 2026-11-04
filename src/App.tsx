import { useEffect, useRef, useState } from 'react';
import type { BroadcastMessage, DemoAction, GameSnapshot } from './types';
import { BROADCAST_CHANNEL } from './types';
import { applyDemoAction, createInitialSnapshot, resetBattle, roleLabel, startBattle, tickBattle } from './game/demoEngine';
import GameCanvas from './game/GameCanvas';

function formatTime(seconds: number): string {
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}

function StatusPill({ status }: { status: GameSnapshot['status'] }) {
  const labels = { LOBBY: 'PHÒNG CHỜ', BATTLE: 'ĐANG CHIẾN ĐẤU', VICTORY: 'CHIẾN THẮNG', DEFEAT: 'THẤT BẠI' };
  return <span className={'status-pill status-' + status.toLowerCase()}><span className="status-dot" />{labels[status]}</span>;
}

function Dashboard() {
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => createInitialSnapshot());
  const [viewerName, setViewerName] = useState('Viewer_01');
  const channelRef = useRef<BroadcastChannel | null>(null);
  const snapshotRef = useRef(snapshot);

  useEffect(() => {
    snapshotRef.current = snapshot;
    channelRef.current?.postMessage({ type: 'snapshot', snapshot } satisfies BroadcastMessage);
  }, [snapshot]);

  useEffect(() => {
    if (!('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel(BROADCAST_CHANNEL);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<BroadcastMessage>) => {
      if (event.data?.type === 'display-ready') {
        channel.postMessage({ type: 'snapshot', snapshot: snapshotRef.current } satisfies BroadcastMessage);
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setSnapshot((current) => tickBattle(current)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const perform = (action: DemoAction) => setSnapshot((current) => applyDemoAction(current, action, viewerName));
  const openDisplay = () => {
    const display = window.open('/game', 'boss-battle-display', 'popup,width=1440,height=810');
    if (!display) window.alert('Trình duyệt đã chặn pop-up. Hãy cho phép pop-up hoặc mở thủ công đường dẫn /game.');
  };

  const hpPercent = Math.max(0, snapshot.bossHp / snapshot.bossMaxHp * 100);
  const topPlayers = [...snapshot.players].sort((a, b) => b.damage - a.damage).slice(0, 5);

  return (
    <main className="dashboard-shell">
      <header className="app-header">
        <a className="brand" href="/"><span className="brand-mark">⚔</span><span><strong>BOSS BATTLE</strong><small>LIVE CONTROL CENTER</small></span></a>
        <div className="header-right"><span className="connection-label"><span className="connection-dot" /> SIMULATION MODE</span><span className="header-divider" /><span className="round-label">RAID #{String(snapshot.round).padStart(3, '0')}</span></div>
      </header>

      <section className="welcome-row">
        <div><div className="eyebrow"><span className="eyebrow-line" /> CREATOR CONSOLE / DEMO BUILD 0.1</div><h1>Điều khiển <span>trận chiến.</span></h1><p>Giả lập người xem tham gia, tấn công và hỗ trợ đội. Màn hình game được tách riêng để TikTok LIVE Studio capture.</p></div>
        <button className="primary-button open-display-button" onClick={openDisplay}>▣ MỞ MÀN HÌNH GAME <span className="button-arrow">↗</span></button>
      </section>

      <section className="overview-grid">
        <article className="metric-card"><div className="metric-icon violet">♟</div><div><span>CHIẾN BINH</span><strong>{snapshot.players.length}</strong><small>Người đã JOIN</small></div></article>
        <article className="metric-card"><div className="metric-icon red">♥</div><div><span>HP BOSS</span><strong>{Math.round(hpPercent)}<i>%</i></strong><small>{snapshot.bossHp.toLocaleString('vi-VN')} / {snapshot.bossMaxHp.toLocaleString('vi-VN')}</small></div></article>
        <article className="metric-card"><div className="metric-icon amber">◈</div><div><span>TỔNG SÁT THƯƠNG</span><strong>{snapshot.totalDamage.toLocaleString('vi-VN')}</strong><small>Toàn đội gây ra</small></div></article>
        <article className="metric-card"><div className="metric-icon teal">◷</div><div><span>THỜI GIAN CÒN</span><strong>{formatTime(snapshot.remainingSeconds)}</strong><small>{snapshot.status === 'BATTLE' ? 'Trận đang diễn ra' : 'Chưa bắt đầu'}</small></div></article>
      </section>

      <section className="workspace-grid">
        <div className="workspace-main">
          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">LIVE MATCH</span><h2>Trạng thái trận đấu</h2></div><StatusPill status={snapshot.status} /></div>
            <div className="boss-summary"><div className="boss-emblem">♜</div><div className="boss-info"><span>BOSS HIỆN TẠI · {snapshot.bossSubtitle}</span><strong>{snapshot.bossName}</strong><div className="boss-progress"><span style={{ width: hpPercent + '%' }} /></div><small>{snapshot.bossHp.toLocaleString('vi-VN')} HP còn lại</small></div><div className="boss-level"><small>LEVEL</small><strong>09</strong></div></div>
            <div className="team-bars">
              <div className="team-bar-row"><span>❤ Sinh lực đội</span><div className="thin-track"><i className="team-hp-fill" style={{ width: snapshot.teamHp + '%' }} /></div><b>{snapshot.teamHp}%</b></div>
              <div className="team-bar-row"><span>◈ Khiên bảo vệ</span><div className="thin-track"><i className="shield-fill" style={{ width: snapshot.teamShield + '%' }} /></div><b>{snapshot.teamShield}%</b></div>
              <div className="team-bar-row"><span>✦ Năng lượng</span><div className="thin-track"><i className="energy-fill" style={{ width: snapshot.teamEnergy + '%' }} /></div><b>{snapshot.teamEnergy}%</b></div>
            </div>
            <div className="match-actions"><button className="primary-button" onClick={() => setSnapshot((current) => startBattle(current))} disabled={snapshot.status === 'BATTLE'}>▶ BẮT ĐẦU TRẬN</button><button className="secondary-button" onClick={() => setSnapshot((current) => resetBattle(current))}>↻ RESET / VÒNG MỚI</button></div>
          </article>

          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">EVENT SIMULATOR</span><h2>Giả lập tương tác người xem</h2></div><span className="demo-tag">DEMO ONLY</span></div>
            <label className="input-label" htmlFor="viewer-name">Tên người xem giả lập</label>
            <div className="viewer-input-row"><input id="viewer-name" value={viewerName} onChange={(event) => setViewerName(event.target.value)} maxLength={24} placeholder="Nhập nickname..." /><button className="secondary-button compact-button" onClick={() => setViewerName('Viewer_' + String(snapshot.players.length + 1).padStart(2, '0'))}>Tạo tên</button></div>
            <div className="action-grid">
              <button className="event-button join" onClick={() => perform('JOIN')}><span className="event-icon">＋</span><span><strong>JOIN</strong><small>Tham gia đội</small></span></button>
              <button className="event-button attack" onClick={() => perform('ATTACK')}><span className="event-icon">⚔</span><span><strong>ATTACK</strong><small>Gây sát thương</small></span></button>
              <button className="event-button heal" onClick={() => perform('HEAL')}><span className="event-icon">✚</span><span><strong>HEAL</strong><small>Hồi sinh lực</small></span></button>
              <button className="event-button defend" onClick={() => perform('DEFEND')}><span className="event-icon">⬡</span><span><strong>DEFEND</strong><small>Tạo khiên</small></span></button>
              <button className="event-button gift" onClick={() => perform('GIFT')}><span className="event-icon">✦</span><span><strong>GIFT</strong><small>Ultimate demo</small></span></button>
            </div>
            <p className="simulator-note">Nút chỉ tạo sự kiện giả lập trong trình duyệt. Chưa kết nối tài khoản TikTok và không gửi quà thật.</p>
          </article>

          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">VIEWER COMMANDS</span><h2>Lệnh hiển thị cho người xem</h2></div></div>
            <div className="command-list"><div><kbd>JOIN</kbd><span>Tham gia đội chiến đấu</span></div><div><kbd>A</kbd><span>Tấn công Boss</span></div><div><kbd>H</kbd><span>Hồi máu đồng đội</span></div><div><kbd>D</kbd><span>Phòng thủ, tạo khiên</span></div></div>
          </article>
        </div>

        <aside className="workspace-side">
          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">REALTIME EVENTS</span><h2>Hoạt động gần đây</h2></div><span className="live-indicator">● DEMO</span></div>
            <div className="feed-list">
              {[...snapshot.feed].reverse().map((item) => <div className={'feed-item feed-' + item.kind} key={item.id}><span className="feed-symbol">{item.kind === 'join' ? '+' : item.kind === 'attack' ? '⚔' : item.kind === 'heal' ? '✚' : item.kind === 'gift' ? '✦' : item.kind === 'defend' ? '⬡' : '•'}</span><div><p><strong>{item.user}</strong> {item.message}</p><time>{item.time}</time></div></div>)}
            </div>
          </article>
          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">RAID PARTY</span><h2>Đội chiến binh</h2></div><span className="count-badge">{snapshot.players.length}</span></div>
            {topPlayers.length > 0 ? <div className="roster-list">{topPlayers.map((player, index) => <div className="roster-item" key={player.id}><span className={'rank rank-' + (index + 1)}>{index + 1}</span><span className="player-avatar" style={{ backgroundColor: '#' + player.color.toString(16).padStart(6, '0') }}>{player.displayName.slice(0, 1).toUpperCase()}</span><div className="roster-name"><strong>{player.displayName}</strong><small>{roleLabel(player.role)}</small></div><b>{player.damage.toLocaleString('vi-VN')}</b></div>)}</div> : <div className="empty-roster"><span>♟</span><strong>Chưa có chiến binh</strong><small>Nhấn JOIN để thêm người chơi demo.</small></div>}
          </article>
          <article className="panel">
            <div className="panel-heading"><div><span className="panel-kicker">STREAM SETUP</span><h2>Đưa game lên LIVE</h2></div></div>
            <ol className="setup-steps"><li><span>1</span><div><strong>Mở màn hình game</strong><small>Nhấn nút phía trên để mở /game.</small></div></li><li><span>2</span><div><strong>Mở TikTok LIVE Studio</strong><small>Thêm nguồn Window Capture.</small></div></li><li><span>3</span><div><strong>Capture cửa sổ /game</strong><small>Giữ tỷ lệ ngang 16:9.</small></div></li></ol>
            <div className="connector-warning"><span>ⓘ</span><p>TikTok Connector chưa được tích hợp. Hãy dùng các nút demo để thử gameplay trước.</p></div>
          </article>
        </aside>
      </section>
      <footer className="app-footer"><span>⚔ BOSS BATTLE LIVE <i>v0.1.0 · MVP 1</i></span><span>LOCAL SIMULATION · TIKTOK NOT CONNECTED</span></footer>
    </main>
  );
}

function GameDisplay() {
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => createInitialSnapshot());

  useEffect(() => {
    if (!('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel(BROADCAST_CHANNEL);
    channel.onmessage = (event: MessageEvent<BroadcastMessage>) => {
      if (event.data?.type === 'snapshot' && event.data.snapshot) setSnapshot(event.data.snapshot);
    };
    channel.postMessage({ type: 'display-ready' } satisfies BroadcastMessage);
    return () => channel.close();
  }, []);

  const hpPercent = Math.max(0, snapshot.bossHp / snapshot.bossMaxHp * 100);
  return (
    <main className="game-display-shell">
      <div className="game-display-frame">
        <GameCanvas snapshot={snapshot} />
        <div className="game-overlay">
          <header className="game-overlay-top">
            <div className="game-brand"><span>⚔</span><div><strong>BOSS BATTLE LIVE</strong><small>COMMUNITY RAID · #{String(snapshot.round).padStart(3, '0')}</small></div></div>
            <StatusPill status={snapshot.status} />
            <div className="game-timer"><small>THỜI GIAN</small><strong>{formatTime(snapshot.remainingSeconds)}</strong></div>
          </header>
          <section className="boss-overlay-hud">
            <div className="boss-title-row"><div><small>WORLD BOSS · LEVEL 09</small><h1>{snapshot.bossName} <span>{snapshot.bossSubtitle}</span></h1></div><strong>{Math.round(hpPercent)}%</strong></div>
            <div className="boss-hp-track"><i style={{ width: hpPercent + '%' }} /></div>
            <div className="boss-hp-numbers"><span>{snapshot.bossHp.toLocaleString('vi-VN')} HP</span><span>{snapshot.players.length} CHIẾN BINH</span><span>{snapshot.totalDamage.toLocaleString('vi-VN')} DMG</span></div>
          </section>
          <div className="game-stage-callout">
            {snapshot.status === 'LOBBY' && <><strong>CỔNG RAID ĐANG MỞ</strong><span>Bình luận JOIN để trở thành chiến binh!</span></>}
            {snapshot.status === 'BATTLE' && <><strong>TOÀN ĐỘI, TẤN CÔNG!</strong><span>A · ATTACK　 H · HEAL　 D · DEFEND</span></>}
            {snapshot.status === 'VICTORY' && <><strong>✦ BOSS ĐÃ BỊ HẠ ✦</strong><span>CHIẾN THẮNG THUỘC VỀ TOÀN ĐỘI</span></>}
            {snapshot.status === 'DEFEAT' && <><strong>HẾT THỜI GIAN</strong><span>Chuẩn bị cho lượt thử thách tiếp theo.</span></>}
          </div>
          <footer className="game-overlay-bottom">
            <div className="team-status"><span>♥ TEAM HP</span><div><i style={{ width: snapshot.teamHp + '%' }} /></div><b>{snapshot.teamHp}%</b></div>
            <div className="energy-status"><span>✦ ENERGY</span><div><i style={{ width: snapshot.teamEnergy + '%' }} /></div><b>{snapshot.teamEnergy}%</b></div>
            <div className="command-hint"><strong>JOIN</strong><strong>A</strong><strong>H</strong><strong>D</strong><span>COMMENT TO PLAY</span></div>
          </footer>
        </div>
      </div>
      <div className="display-caption"><span>GAME DISPLAY / 16:9</span><span>Điều khiển từ Dashboard ở cửa sổ trình duyệt khác.</span></div>
    </main>
  );
}

export default function App() {
  return window.location.pathname === '/game' ? <GameDisplay /> : <Dashboard />;
}