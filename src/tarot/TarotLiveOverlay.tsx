import { useCallback, useEffect, useRef, useState } from 'react';
import TarotHostStage from './TarotHostStage';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/types';
import type { TarotAutoAck, TarotAutoSnapshot, TarotSessionSnapshot } from '../../shared/tarot-types';
import './tarot.css';

type TarotSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
const EMPTY: TarotSessionSnapshot = {
  queue: { activeTicket: null, freeQueue: [], paidQueue: [], consecutivePaidReadings: 0, maxConsecutivePaidReadings: 2, pendingGiftUsers: 0, waitingCount: 0 },
  activeReading: null, revealedCardCount: 0, completedCount: 0, lastCompletedReading: null,
};

export default function TarotLiveOverlay() {
  const [snapshot, setSnapshot] = useState<TarotSessionSnapshot>(EMPTY);
  const [connected, setConnected] = useState(false);
  const [socketId, setSocketId] = useState<string | null>(null);
  const [auto, setAuto] = useState<TarotAutoSnapshot>({ mode: 'MANUAL', paused: false, ownerId: null, step: null, acknowledged: false, deadlineAt: null, fault: null });
  const [voiceReady, setVoiceReady] = useState(false);
  const [leaseError, setLeaseError] = useState('');
  const socketRef = useRef<TarotSocket | null>(null);
  const ownOverlay = connected && auto.ownerId !== null && auto.ownerId === socketId;
  const report = useCallback((ack: TarotAutoAck) => {
    const socket = socketRef.current;
    if (socket?.connected) socket.emit('tarot:auto:step-done', ack, () => undefined);
  }, []);
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit('tarot:auto:overlay-ready', voiceReady, result => setLeaseError(result.accepted ? '' : result.message));
  }, [voiceReady, connected, socketId]);

  useEffect(() => {
    const socket = io({ autoConnect: true, reconnection: true, reconnectionAttempts: Infinity, timeout: 5_000 }) as TarotSocket;
    socketRef.current = socket;
    socket.on('connect', () => { setConnected(true); setSocketId(socket.id ?? null); });
    socket.on('disconnect', () => { setConnected(false); setSocketId(null); });
    socket.on('tarot:auto:snapshot', setAuto);
    socket.on('tarot:snapshot', setSnapshot);
    return () => { socket.removeAllListeners(); socket.disconnect(); socketRef.current = null; };
  }, []);

  const active = snapshot.activeReading;
  const reading = active ?? snapshot.lastCompletedReading;
  const revealedCount = active ? snapshot.revealedCardCount : reading?.cardCount ?? 0;

  return (
    <main className="tarot-live-overlay">
      <div className="tarot-overlay-frame">
        <TarotHostStage reading={reading} active={Boolean(active)} revealedCardCount={revealedCount}
          connected={connected} waitingCount={snapshot.queue.waitingCount} autoMode={auto.mode === 'AUTO'} autoStep={auto.step}
          canAcknowledge={ownOverlay} onStepDone={report} onVoiceReady={setVoiceReady} autoStatus={leaseError || auto.fault || (auto.mode === 'AUTO' ? auto.paused ? 'AUTO đang tạm dừng' : ownOverlay ? 'AUTO · Overlay điều khiển' : 'AUTO · Chờ overlay có giọng đọc' : '')} />
      </div>
    </main>
  );
}
