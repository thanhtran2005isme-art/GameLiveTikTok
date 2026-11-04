import { useEffect, useRef, useState } from 'react';
import { spine } from '../vendor/spine-player-3.8.js';
import '../vendor/spine-player-3.8.css';
import './zoro-animation-gallery.css';

type AnimationDefinition = {
  name: string;
  label: string;
  group: 'Cơ bản' | 'Chiến đấu' | 'Tuyệt kỹ';
  duration: string;
  description: string;
};

const ANIMATIONS: AnimationDefinition[] = [
  { name: 'idling', label: 'Đứng yên', group: 'Cơ bản', duration: '2,00 giây', description: 'Idle mặc định' },
  { name: 'standby', label: 'Tư thế chờ', group: 'Cơ bản', duration: '0,67 giây', description: 'Chuyển động ngắn' },
  { name: 'run', label: 'Chạy', group: 'Cơ bản', duration: '0,40 giây', description: 'Chạy / di chuyển' },
  { name: 'beat', label: 'Nhịp / phản ứng', group: 'Cơ bản', duration: '0,57 giây', description: 'Chuyển động phản ứng' },
  { name: 'rise', label: 'Đứng dậy / gia nhập', group: 'Chiến đấu', duration: 'Pose (1 keyframe)', description: 'Đổi sang tư thế tại thời điểm 0' },
  { name: 'swipe', label: 'Chém / tấn công', group: 'Chiến đấu', duration: '0,70 giây', description: 'Đòn đánh cơ bản' },
  { name: 'damage', label: 'Trúng đòn', group: 'Chiến đấu', duration: 'Pose (1 keyframe)', description: 'Tư thế nhận sát thương' },
  { name: 'dead', label: 'Gục ngã', group: 'Chiến đấu', duration: '0,67 giây', description: 'Trạng thái thất bại' },
  { name: 'win', label: 'Chiến thắng', group: 'Chiến đấu', duration: '1,17 giây', description: 'Tư thế / động tác thắng' },
  { name: 'skill1', label: 'Tuyệt kỹ 1', group: 'Tuyệt kỹ', duration: '2,47 giây', description: 'Animation skill1' },
  { name: 'skill2', label: 'Tuyệt kỹ 2', group: 'Tuyệt kỹ', duration: '1,57 giây', description: 'Animation skill2' },
  { name: 'skill3', label: 'Tuyệt kỹ 3', group: 'Tuyệt kỹ', duration: '0,33 giây', description: 'Animation skill3' },
  { name: 'skill4', label: 'Tuyệt kỹ 4', group: 'Tuyệt kỹ', duration: '0,53 giây', description: 'Animation skill4' },
  { name: 'skill5', label: 'Tuyệt kỹ 5', group: 'Tuyệt kỹ', duration: '0,60 giây', description: 'Animation skill5' },
];

const GROUPS: AnimationDefinition['group'][] = ['Cơ bản', 'Chiến đấu', 'Tuyệt kỹ'];

export default function ZoroAnimationGallery() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<spine.SpinePlayer | null>(null);
  const selectedRef = useRef('idling');
  const loopRef = useRef(true);
  const [selectedAnimation, setSelectedAnimation] = useState('idling');
  const [looping, setLooping] = useState(true);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;

    const player = new spine.SpinePlayer(host, {
      jsonUrl: '/assets/zoro/Hero_69.json',
      atlasUrl: '/assets/zoro/Hero_69.atlas.atlas',
      animation: 'idling',
      alpha: true,
      backgroundColor: '#00000000',
      defaultMix: 0.08,
      showControls: false,
      success: (loadedPlayer) => {
        if (disposed) {
          loadedPlayer.stopRendering();
          return;
        }
        playerRef.current = loadedPlayer;
        loadedPlayer.setAnimation(selectedRef.current, loopRef.current);
        setLoadState('ready');
      },
      error: (failedPlayer, message) => {
        failedPlayer.stopRendering();
        if (disposed) return;
        setErrorMessage(message);
        setLoadState('error');
        host.dataset.error = 'true';
        console.error('[Zoro Animation Gallery / Spine 3.8]', message);
      },
    });
    playerRef.current = player;

    return () => {
      disposed = true;
      player.stopRendering();
      playerRef.current = null;
      host.replaceChildren();
      delete host.dataset.error;
    };
  }, []);

  const playAnimation = (name: string) => {
    selectedRef.current = name;
    setSelectedAnimation(name);
    const player = playerRef.current;
    if (player?.loaded) player.setAnimation(name, loopRef.current);
  };

  const toggleLoop = (enabled: boolean) => {
    loopRef.current = enabled;
    setLooping(enabled);
    const player = playerRef.current;
    if (player?.loaded) player.setAnimation(selectedRef.current, enabled);
  };

  const selected = ANIMATIONS.find((animation) => animation.name === selectedAnimation) ?? ANIMATIONS[0];

  return (
    <main className="zoro-gallery-shell">
      <header className="zoro-gallery-header">
        <a className="zoro-gallery-brand" href="/">
          <span className="zoro-gallery-brand-mark">⚔</span>
          <span><strong>BOSS BATTLE</strong><small>CHARACTER LAB · SPINE 3.8</small></span>
        </a>
        <a className="zoro-gallery-back" href="/">← Về Dashboard</a>
      </header>

      <section className="zoro-gallery-intro">
        <div>
          <div className="zoro-gallery-eyebrow"><span /> MODEL INSPECTION / ASSET 69</div>
          <h1>Zoro <em>Animation Gallery</em></h1>
          <p>Kiểm tra trực tiếp 14 animation trong file Hero_69.json. Trang này chỉ phục vụ kiểm tra model, không gửi sự kiện và không thay đổi gameplay.</p>
        </div>
        <div className={'zoro-load-status zoro-load-' + loadState}>
          <i />
          {loadState === 'loading' ? 'ĐANG TẢI MODEL' : loadState === 'ready' ? 'SPINE PLAYER READY' : 'KHÔNG TẢI ĐƯỢC MODEL'}
        </div>
      </section>

      <section className="zoro-gallery-layout">
        <div className="zoro-stage-column">
          <div className="zoro-stage">
            <div className="zoro-stage-grid" />
            <div className="zoro-stage-label"><span>LIVE PREVIEW</span><b>HERO_69 · 2D SKELETON</b></div>
            <div ref={hostRef} className="zoro-stage-player" aria-label="Zoro Spine animation preview" />
            {loadState === 'loading' && <div className="zoro-stage-message">Đang tải skeleton và 4 texture pages...</div>}
            {loadState === 'error' && (
              <div className="zoro-stage-error">
                <strong>Không thể khởi tạo Spine Player</strong>
                <span>{errorMessage || 'Kiểm tra Network và Console của trình duyệt.'}</span>
                <small>Đường dẫn asset: /assets/zoro/</small>
              </div>
            )}
            <div className="zoro-stage-footer"><span>ANIMATION <b>{selected.name}</b></span><span>{looping ? 'LOOP ON' : 'PLAY ONCE'}</span></div>
          </div>

          <div className="zoro-current-panel">
            <div><span className="zoro-current-kicker">ĐANG CHỌN</span><strong>{selected.label}</strong><small>{selected.description}</small></div>
            <div className="zoro-current-meta"><span>SPINE KEY</span><b>{selected.name}</b><span>THỜI LƯỢNG JSON</span><b>{selected.duration}</b></div>
            <button type="button" className="zoro-replay-button" disabled={loadState !== 'ready'} onClick={() => playAnimation(selected.name)}>↻ Phát lại</button>
          </div>
        </div>

        <aside className="zoro-controls-panel">
          <div className="zoro-controls-heading"><div><span>ANIMATION CONTROLS</span><h2>Chọn động tác</h2></div><b>{ANIMATIONS.length} CLIPS</b></div>
          <label className="zoro-loop-control">
            <span><strong>Lặp animation</strong><small>{looping ? 'Chạy liên tục' : 'Chạy một lần'}</small></span>
            <input type="checkbox" checked={looping} onChange={(event) => toggleLoop(event.target.checked)} disabled={loadState !== 'ready'} />
          </label>

          {GROUPS.map((group) => (
            <div className="zoro-animation-group" key={group}>
              <div className="zoro-group-title">{group}<span>{ANIMATIONS.filter((animation) => animation.group === group).length}</span></div>
              <div className="zoro-animation-list">
                {ANIMATIONS.filter((animation) => animation.group === group).map((animation) => (
                  <button
                    key={animation.name}
                    type="button"
                    className={'zoro-animation-button' + (selectedAnimation === animation.name ? ' active' : '')}
                    aria-pressed={selectedAnimation === animation.name}
                    disabled={loadState !== 'ready'}
                    onClick={() => playAnimation(animation.name)}
                  >
                    <span className="zoro-animation-button-main"><strong>{animation.label}</strong><small>{animation.name}</small></span>
                    <span className="zoro-animation-duration">{animation.duration}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="zoro-controls-note">Thời lượng lấy từ timeline trong JSON. <b>rise</b> và <b>damage</b> là pose đổi attachment tại keyframe 0, không phải chuyển động kéo dài.</p>
        </aside>
      </section>

      <footer className="zoro-gallery-footer">
        <span>ASSET SOURCE: /69/ · HERO_69.JSON + ATLAS + 4 PNG</span>
        <span>SPINE 3.8.75 · VISUAL VALIDATION REQUIRED</span>
      </footer>
    </main>
  );
}
