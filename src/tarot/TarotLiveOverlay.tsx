import { useEffect, useState } from 'react';
import TarotHostStage from './TarotHostStage';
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

  return (
    <main className="tarot-live-overlay">
      <div className="tarot-overlay-frame">
        <TarotHostStage reading={reading} active={Boolean(active)} revealedCardCount={revealedCount}
          connected={connected} waitingCount={snapshot.queue.waitingCount} />
      </div>
    </main>
  );
}
