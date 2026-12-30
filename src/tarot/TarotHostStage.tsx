import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { spine } from '../vendor/spine-player-3.8.js';
import type { TarotReadingResult } from '../../shared/tarot-types';
import '../vendor/spine-player-3.8.css';

type HostMotion = 'IDLE' | 'SHUFFLE' | 'DEAL';
type LoadState = 'loading' | 'ready' | 'error';

interface TarotHostStageProps {
  reading: TarotReadingResult | null;
  active: boolean;
  revealedCardCount: number;
}

const MOTION_CLIPS: Record<HostMotion, { clip: string; loop: boolean; durationMs: number }> = {
  IDLE: { clip: 'idling', loop: true, durationMs: 0 },
  // Temporary semantic mapping: Hero_69 has no shuffle clip. standby is used
  // while the operator starts a reading until a dedicated host GLB is supplied.
  SHUFFLE: { clip: 'standby', loop: false, durationMs: 1_250 },
  // Temporary semantic mapping: swipe is the closest existing one-shot motion.
  DEAL: { clip: 'swipe', loop: false, durationMs: 820 },
};

function playHostMotion(player: spine.SpinePlayer | null, motion: HostMotion): void {
  const definition = MOTION_CLIPS[motion];
  if (player?.loaded) player.setAnimation(definition.clip, definition.loop);
}

export default function TarotHostStage({ reading, active, revealedCardCount }: TarotHostStageProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<spine.SpinePlayer | null>(null);
  const motionRef = useRef<HostMotion>('IDLE');
  const activeReadingIdRef = useRef<string | null>(null);
  const dealingRef = useRef(false);
  const motionTimerRef = useRef<number | null>(null);
  const dealTimerRef = useRef<number | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState('');
  const [motion, setMotion] = useState<HostMotion>('IDLE');
  const [visibleCardCount, setVisibleCardCount] = useState(0);
  const [dealingCardIndex, setDealingCardIndex] = useState<number | null>(null);

  const setMotionAndPlay = (next: HostMotion) => {
    motionRef.current = next;
    setMotion(next);
    playHostMotion(playerRef.current, next);
  };

  const clearMotionTimer = () => {
    if (motionTimerRef.current !== null) {
      window.clearTimeout(motionTimerRef.current);
      motionTimerRef.current = null;
    }
  };

  const clearDealTimer = () => {
    if (dealTimerRef.current !== null) {
      window.clearTimeout(dealTimerRef.current);
      dealTimerRef.current = null;
    }
    dealingRef.current = false;
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let player: spine.SpinePlayer;

    try {
      player = new spine.SpinePlayer(host, {
        jsonUrl: '/assets/zoro/Hero_69.json',
        atlasUrl: '/assets/zoro/Hero_69.atlas.atlas',
        animation: 'idling',
        alpha: true,
        backgroundColor: '#00000000',
        defaultMix: 0.14,
        showControls: false,
        success: (loadedPlayer) => {
          if (disposed) {
            loadedPlayer.stopRendering();
            return;
          }
          playerRef.current = loadedPlayer;
          playHostMotion(loadedPlayer, motionRef.current);
          setLoadState('ready');
        },
        error: (failedPlayer, message) => {
          failedPlayer.stopRendering();
          if (disposed) return;
          setLoadError(message);
          setLoadState('error');
        },
      });
      playerRef.current = player;
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Không thể khởi tạo Spine Player.');
      setLoadState('error');
    }

    return () => {
      disposed = true;
      clearMotionTimer();
      clearDealTimer();
      playerRef.current?.stopRendering();
      playerRef.current = null;
      host.replaceChildren();
    };
  }, []);

  const readingId = reading?.id ?? null;

  useEffect(() => {
    clearMotionTimer();
    clearDealTimer();
    setDealingCardIndex(null);

    if (!reading) {
      activeReadingIdRef.current = null;
      setVisibleCardCount(0);
      setMotionAndPlay('IDLE');
      return;
    }

    if (!active) {
      activeReadingIdRef.current = reading.id;
      setVisibleCardCount(reading.cardCount);
      setMotionAndPlay('IDLE');
      return;
    }

    if (activeReadingIdRef.current !== reading.id) {
      activeReadingIdRef.current = reading.id;
      setVisibleCardCount(0);
      setMotionAndPlay('SHUFFLE');
      motionTimerRef.current = window.setTimeout(() => {
        motionTimerRef.current = null;
        setMotionAndPlay('IDLE');
      }, MOTION_CLIPS.SHUFFLE.durationMs);
    }
  }, [readingId, active, reading?.cardCount]);

  useEffect(() => {
    if (!reading || !active || dealingRef.current || revealedCardCount <= visibleCardCount) return;

    const cardIndex = visibleCardCount;
    dealingRef.current = true;
    clearMotionTimer();
    setDealingCardIndex(cardIndex);
    setMotionAndPlay('DEAL');

    dealTimerRef.current = window.setTimeout(() => {
      dealTimerRef.current = null;
      dealingRef.current = false;
      setVisibleCardCount((current) => Math.min(current + 1, revealedCardCount));
      setDealingCardIndex(null);
      setMotionAndPlay('IDLE');
    }, MOTION_CLIPS.DEAL.durationMs);
  }, [readingId, active, revealedCardCount, visibleCardCount]);

  const cards = reading?.cards ?? [];
  const progress = reading ? Math.min(visibleCardCount, reading.cardCount) : 0;
  const motionLabel = motion === 'SHUFFLE' ? 'ĐANG XÁO BÀI' : motion === 'DEAL' ? 'ĐANG CHIA BÀI' : 'ĐANG CHỜ';
  const modelLabel = loadState === 'ready' ? 'HERO_69 · SPINE 2D FALLBACK' : loadState === 'error' ? 'KHÔNG TẢI ĐƯỢC MODEL' : 'ĐANG TẢI NHÂN VẬT';

  return (
    <div className="tarot-host-stage">
      <div className={'tarot-host-scene tarot-host-motion-' + motion.toLowerCase()}>
        <div className="tarot-host-scene-glow" />
        <div className="tarot-host-star tarot-host-star-one">✦</div>
        <div className="tarot-host-star tarot-host-star-two">✧</div>
        <div className="tarot-host-character-wrap">
          <div ref={hostRef} className="tarot-host-character" aria-label="Nhân vật Tarot Spine 2D" />
          {loadState === 'error' && (
            <div className="tarot-host-character-fallback">
              <span className="tarot-fallback-head" />
              <span className="tarot-fallback-body" />
              <span className="tarot-fallback-arm tarot-fallback-arm-left" />
              <span className="tarot-fallback-arm tarot-fallback-arm-right" />
            </div>
          )}
        </div>
        <div className="tarot-host-copy">
          <span className="tarot-host-eyebrow">THE TAROT READER</span>
          <strong>{motionLabel}</strong>
          <small>{modelLabel}</small>
          {loadState === 'error' && <small className="tarot-host-error">{loadError || 'Kiểm tra tài nguyên Hero_69 trong thư mục 69/.'}</small>}
        </div>
        <div className="tarot-host-deck-prop" aria-label="Bộ bài Tarot 3D">
          <span className="tarot-deck-layer deck-layer-one" />
          <span className="tarot-deck-layer deck-layer-two" />
          <span className="tarot-deck-layer deck-layer-three" />
          <span className="tarot-deck-top"><i>✦</i></span>
          <small>BỘ BÀI 78 LÁ</small>
        </div>
        <div className="tarot-host-model-note">NHÂN VẬT 2D TẠM THỜI · CHỜ FILE GLB 3D</div>
      </div>

      {reading ? (
        <div className="tarot-host-table">
          <div className="tarot-host-table-header">
            <span>{reading.spreadName}</span>
            <strong>{progress}/{reading.cardCount} LÁ ĐÃ CHIA</strong>
          </div>
          <div className={'tarot-host-card-grid tarot-host-card-count-' + reading.cardCount}>
            {cards.map((card, index) => {
              const revealed = index < visibleCardCount;
              const dealing = index === dealingCardIndex;
              return (
                <article
                  className={'tarot-host-card' + (revealed ? ' is-face-up' : '') + (dealing ? ' is-dealing' : '')}
                  key={card.cardId}
                  style={{ '--card-order': index } as CSSProperties}
                >
                  <div className="tarot-host-card-inner">
                    <div className="tarot-host-card-back"><span>✦</span><small>{index + 1}</small></div>
                    <div className={'tarot-host-card-front' + (card.orientation === 'REVERSED' ? ' is-reversed' : '')}>
                      <img src={card.imagePath} alt={card.nameVi} />
                      <div className="tarot-host-card-caption">
                        <small>{card.positionLabel}</small>
                        <strong>{card.nameVi}</strong>
                        <span>{card.orientationLabel} · {card.keywords.slice(0, 2).join(' / ')}</span>
                        <p>{card.topicInterpretation}</p>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {visibleCardCount >= reading.cardCount && (
            <div className="tarot-host-reading-summary">
              <small>THÔNG ĐIỆP TỔNG HỢP</small>
              <p>{reading.summary}</p>
              <p>{reading.advice}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="tarot-host-table tarot-host-table-empty">
          <div className="tarot-host-table-header"><span>MẶT BÀN TRẢI BÀI</span><strong>78 TAROT CARDS</strong></div>
          <div className="tarot-host-empty-deck"><span>✦</span><strong>Thông điệp đang chờ được chia</strong><small>Nhấn NEXT trong Dashboard để bắt đầu một lượt.</small></div>
        </div>
      )}
    </div>
  );
}
