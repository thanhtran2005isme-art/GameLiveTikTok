import { useEffect, useState } from 'react';
import TarotHostStage from './TarotHostStage';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/types';
import { TAROT_TOPIC_LABELS, type TarotSessionSnapshot } from '../../shared/tarot-types';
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

  return (
    <main className="tarot-live-overlay">
      <div className="tarot-overlay-frame">
        <header className="tarot-overlay-header">
          <span className="tarot-overlay-symbol" aria-hidden="true">✦</span>
          <strong>Madame Luna</strong>
          <span className="tarot-overlay-connection" role="status">
            <i className={connected ? 'online' : undefined} aria-hidden="true" />
            {connected ? 'LIVE giả lập' : 'Đang kết nối'}
          </span>
        </header>

        <section className={reading ? 'tarot-overlay-reading' : 'tarot-overlay-waiting'}>
          {reading && (
            <div className="tarot-overlay-viewer" aria-live="polite">
              <div className="tarot-overlay-viewer-meta">
                <small>{active ? 'Đang trải bài cho' : 'Lượt vừa hoàn tất'}</small>
                <span>{TAROT_TOPIC_LABELS[reading.topic]}</span>
              </div>
              <h1>{reading.displayName}</h1>
              <p className="tarot-overlay-question">{reading.question}</p>
            </div>
          )}
          <TarotHostStage reading={reading} active={Boolean(active)} revealedCardCount={revealedCount} />
          {reading ? (
            <p className="tarot-overlay-disclaimer">{reading.disclaimer}</p>
          ) : (
            <div className="tarot-overlay-join">
              <h1>Chờ lượt trải bài</h1>
              <p>Gửi chủ đề và câu hỏi để tham gia hàng chờ.</p>
              <span><strong>{snapshot.queue.waitingCount}</strong> lượt đang chờ</span>
            </div>
          )}
        </section>
        <footer className="tarot-overlay-footer">Nhân vật AI · Tarot giải trí</footer>
      </div>
    </main>
  );
}
