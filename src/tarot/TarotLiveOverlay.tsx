import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/types';
import type { TarotSessionSnapshot } from '../../shared/tarot-types';
import './tarot.css';

type TarotSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
const EMPTY: TarotSessionSnapshot = {
  queue: { activeTicket: null, freeQueue: [], paidQueue: [], consecutivePaidReadings: 0, maxConsecutivePaidReadings: 2, pendingGiftUsers: 0, waitingCount: 0 },
  activeReading: null, revealedCardCount: 0, completedCount: 0, lastCompletedReading: null,
};

export default function TarotLiveOverlay() {
  const [snapshot, setSnapshot] = useState<TarotSessionSnapshot>(EMPTY);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = io({ autoConnect: true, reconnection: true, reconnectionAttempts: Infinity, timeout: 5_000 }) as TarotSocket;
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('tarot:snapshot', setSnapshot);
    return () => { socket.removeAllListeners(); socket.disconnect(); };
  }, []);

  const active = snapshot.activeReading;
  const reading = active ?? snapshot.lastCompletedReading;
  const revealedCount = active ? snapshot.revealedCardCount : reading?.cardCount ?? 0;
  const finished = Boolean(reading && revealedCount >= reading.cardCount);

  return (
    <main className="tarot-live-overlay">
      <div className="tarot-overlay-frame">
        <header className="tarot-overlay-header">
          <span className="tarot-overlay-symbol">✦</span>
          <div><strong>TAROT LIVE</strong><small>{connected ? 'LIVE SIMULATION' : 'RECONNECTING...'}</small></div>
          <span className="tarot-overlay-live-dot" />
        </header>

        {reading ? (
          <section className="tarot-overlay-reading" aria-live="polite">
            <div className="tarot-overlay-viewer"><small>{active ? 'ĐANG TRẢI BÀI CHO' : 'LƯỢT VỪA HOÀN TẤT'}</small><h1>{reading.displayName}</h1><span>{reading.spreadName} · {reading.topic}</span></div>
            <p className="tarot-overlay-question">{reading.question}</p>
            <div className="tarot-overlay-progress"><i style={{ width: (revealedCount / reading.cardCount * 100) + '%' }} /></div>
            <div className="tarot-overlay-progress-label">{revealedCount}/{reading.cardCount} LÁ ĐÃ LẬT</div>
            <div className={'tarot-overlay-cards tarot-overlay-count-' + reading.cardCount}>
              {reading.cards.map((card, index) => {
                const shown = index < revealedCount;
                return (
                  <article className={'tarot-overlay-card' + (shown ? ' shown' : ' hidden')} key={card.cardId}>
                    {shown ? (
                      <>
                        <img src={card.imagePath} alt={card.nameVi} />
                        <div className="tarot-overlay-card-text"><small>{card.positionLabel}</small><strong>{card.nameVi}</strong><span>{card.orientationLabel} · {card.keywords.slice(0, 2).join(' / ')}</span><p>{card.topicInterpretation}</p></div>
                      </>
                    ) : <div className="tarot-overlay-card-back"><span>✦</span><small>LÁ {index + 1}</small></div>}
                  </article>
                );
              })}
            </div>
            {finished && <div className="tarot-overlay-summary"><small>THÔNG ĐIỆP TỔNG HỢP</small><p>{reading.summary}</p><p>{reading.advice}</p></div>}
            <p className="tarot-overlay-disclaimer">{reading.disclaimer}</p>
          </section>
        ) : (
          <section className="tarot-overlay-waiting">
            <div className="tarot-overlay-orbit">✦</div>
            <span>CHỜ LƯỢT TRẢI BÀI TIẾP THEO</span>
            <h1>Thông điệp dành cho bạn</h1>
            <p>Comment chủ đề và câu hỏi để tham gia hàng chờ Tarot LIVE.</p>
            <div className="tarot-overlay-queue-count"><strong>{snapshot.queue.waitingCount}</strong><span>NGƯỜI ĐANG CHỜ</span></div>
          </section>
        )}
        <footer className="tarot-overlay-footer"><span>FREE 3 LÁ · PRIORITY 3 LÁ · PREMIUM 5 LÁ</span><span>GIẢI TRÍ & TỰ SUY NGẪM</span></footer>
      </div>
    </main>
  );
}
