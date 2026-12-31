import { createServer } from 'node:http';
import { Server } from 'socket.io';
import type {
  AdminResult,
  ClientToServerEvents,
  GameSnapshot,
  ServerToClientEvents,
} from '../../shared/types.js';
import { GameEngine } from './game/GameEngine.js';
import { SimulationAdapter } from './adapters/SimulationAdapter.js';
import { writeLog } from './observability/logger.js';
import { TarotAutoRunner } from './tarot/TarotAutoRunner.js';
import { TarotSqliteStore } from './tarot/TarotSqliteStore.js';
import { TarotSession } from './tarot/TarotSession.js';
import { createLunaVoiceRoute } from './tarot/LunaVoice.js';
import { TarotTikTokAdapter } from './adapters/TarotTikTokAdapter.js';
import { createTikTokLiveConnection } from './adapters/TikTokLiveConnectorProvider.js';
import type { TikTokConnectionFactory } from './adapters/TikTokAdapter.js';

const allowedOrigins = ['http://127.0.0.1:5173', 'http://localhost:5173'];

export function createGameServer(options: { tiktokConnectionFactory?: TikTokConnectionFactory; tarotDatabasePath?: string; enableTarotSimulationForTests?: boolean } = {}) {
  let publishSnapshot: (snapshot: GameSnapshot) => void = () => undefined;
  const engine = new GameEngine((snapshot) => publishSnapshot(snapshot));
  const simulationAdapter = new SimulationAdapter(engine);
  const tarotStore = options.tarotDatabasePath ? new TarotSqliteStore(options.tarotDatabasePath) : undefined;
  const tarotSession = new TarotSession({ persistence: tarotStore });
  const lunaVoice = createLunaVoiceRoute(() => tarotSession.getSnapshot());
  const httpServer = createServer((request, response) => {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');

    if (request.method === 'GET' && request.url === '/api/health') {
      response.writeHead(200);
      response.end(JSON.stringify({
        status: 'ok',
        phase: 'mvp2.6',
        inputMode: 'simulation',
        queueDepth: engine.queueDepth,
        clients: io.engine.clientsCount,
        simulation: simulationAdapter.getStatus(),
      }));
      return;
    }

    if (request.method === 'GET' && request.url === '/api/tarot/history') {
      if (!tarotStore) { response.writeHead(503).end(JSON.stringify({ error: 'SQLite chưa bật.' })); return; }
      try { response.writeHead(200).end(JSON.stringify(tarotStore.getHistory())); }
      catch { if (!response.headersSent) response.writeHead(500); response.end(); }
      return;
    }

    if (request.method === 'GET' && request.url === '/api/tarot/snapshot') {
      response.writeHead(200);
      response.end(JSON.stringify(tarotSession.getSnapshot()));
      return;
    }

    if (request.method === 'GET' && request.url?.startsWith('/api/tarot/voice/')) {
      void lunaVoice(new URL(request.url, 'http://localhost'), request, response);
      return;
    }

    if (request.method === 'GET' && request.url === '/api/snapshot') {
      response.writeHead(200);
      response.end(JSON.stringify(engine.getSnapshot()));
      return;
    }

    response.writeHead(404);
    response.end(JSON.stringify({ error: 'Not found' }));
  });

  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    serveClient: false,
    cors: { origin: allowedOrigins, methods: ['GET', 'POST'] },
    allowRequest: (request, callback) => callback(null, !request.headers.origin || allowedOrigins.includes(request.headers.origin)),
    maxHttpBufferSize: 64 * 1024,
    pingInterval: 20_000,
    pingTimeout: 20_000,
  });

  const tarotAutoRunner = new TarotAutoRunner(tarotSession, snapshot => io.emit('tarot:auto:snapshot', snapshot), snapshot => io.emit('tarot:snapshot', snapshot), Date.now, tarotStore);

  const tarotTikTokAdapter = new TarotTikTokAdapter(
    options.tiktokConnectionFactory ?? createTikTokLiveConnection,
    (snapshot) => io.emit('tarot:tiktok:snapshot', snapshot),
    {
      onGiftRequest: input => {
        const result = tarotSession.applyLiveGift(input);
        if (result.accepted) { io.emit('tarot:snapshot', tarotSession.getSnapshot()); tarotAutoRunner.tick(); }
        return result;
      },
      onCommentRequest: input => {
        const result = tarotSession.addLiveComment(input);
        if (result.accepted) { io.emit('tarot:snapshot', tarotSession.getSnapshot()); tarotAutoRunner.tick(); }
        return result;
      },
    },
  );

  publishSnapshot = (snapshot) => {
    io.emit('game:snapshot', snapshot);
  };

  io.on('connection', (socket) => {
    socket.emit('game:snapshot', engine.getSnapshot());
    socket.emit('simulation:status', simulationAdapter.getStatus());
    socket.emit('tarot:snapshot', tarotSession.getSnapshot());
    socket.emit('tarot:auto:snapshot', tarotAutoRunner.getSnapshot());
    socket.emit('tarot:tiktok:snapshot', tarotTikTokAdapter.getSnapshot());
    socket.emit('server:status', {
      state: 'online',
      phase: 'mvp2.6',
      queueDepth: engine.queueDepth,
    });

    socket.on('simulation:comment:send', (request, acknowledge) => {
      const respond = typeof acknowledge === 'function' ? acknowledge : () => undefined;
      void simulationAdapter.handleComment(request)
        .then(respond)
        .catch((error: unknown) => {
          writeLog('error', 'simulation.comment.exception', { message: error instanceof Error ? error.message : 'unknown error' });
          respond({
            eventId: typeof request?.eventId === 'string' ? request.eventId : 'unknown',
            displayName: typeof request?.displayName === 'string' ? request.displayName : 'Unknown viewer',
            text: typeof request?.text === 'string' ? request.text.slice(0, 200) : '',
            receivedAt: Date.now(), status: 'REJECTED', action: null, actionAccepted: false,
            message: 'Backend không xử lý được bình luận.',
          });
        });
    });

    socket.on('tarot:tiktok:connect', (username, acknowledge) => {
      void tarotTikTokAdapter.connect(username)
        .then(acknowledge)
        .catch((error: unknown) => {
          writeLog('error', 'tarot.tiktok.connect_exception', { message: error instanceof Error ? error.message : 'unknown error' });
          acknowledge({ accepted: false, message: 'Backend không thể khởi tạo kết nối TikTok.', snapshot: tarotTikTokAdapter.getSnapshot() });
        });
    });

    socket.on('tarot:tiktok:disconnect', (acknowledge) => {
      void tarotTikTokAdapter.disconnect().then(acknowledge);
    });

    socket.on('tarot:auto:control', (command, acknowledge) => {
      const result = tarotAutoRunner.control(command);
      if (typeof acknowledge === 'function') acknowledge(result);
    });
    socket.on('tarot:auto:overlay-ready', (ready, acknowledge) => {
      const result = tarotAutoRunner.overlayReady(socket.id, ready);
      if (typeof acknowledge === 'function') acknowledge(result);
    });
    socket.on('tarot:auto:step-done', (step, acknowledge) => {
      const result = tarotAutoRunner.acknowledge(socket.id, step);
      if (typeof acknowledge === 'function') acknowledge(result);
    });
    socket.on('disconnect', () => tarotAutoRunner.release(socket.id));

    socket.on('tarot:comment:send', (request, acknowledge) => {
      if (typeof acknowledge !== 'function') return;
      if (options.enableTarotSimulationForTests !== true || tarotTikTokAdapter.getSnapshot().status.state !== 'DISCONNECTED') {
        acknowledge({ accepted: false, code: 'SIMULATION_DISABLED', message: 'Tarot chỉ nhận comment và quà từ TikTok LIVE. Giả lập đã tắt.' });
        return;
      }
      const result = tarotSession.addComment(request);
      io.emit('tarot:snapshot', tarotSession.getSnapshot());
      if (result.accepted) tarotAutoRunner.tick();
      acknowledge(result);
    });

    socket.on('tarot:gift:send', (request, acknowledge) => {
      if (typeof acknowledge !== 'function') return;
      if (options.enableTarotSimulationForTests !== true || tarotTikTokAdapter.getSnapshot().status.state !== 'DISCONNECTED') {
        acknowledge({ accepted: false, code: 'SIMULATION_DISABLED', message: 'Tarot chỉ nhận comment và quà từ TikTok LIVE. Giả lập đã tắt.' });
        return;
      }
      const result = tarotSession.applyGift(request);
      io.emit('tarot:snapshot', tarotSession.getSnapshot());
      if (result.accepted) tarotAutoRunner.tick();
      acknowledge(result);
    });

    socket.on('tarot:admin:next', (acknowledge) => {
      if (!tarotAutoRunner.manualAllowed) { acknowledge({ accepted: false, code: 'AUTO_ACTIVE', message: 'Chuyển MANUAL trước khi điều khiển thủ công.' }); return; }
      const result = tarotSession.startNext();
      io.emit('tarot:snapshot', tarotSession.getSnapshot());
      acknowledge(result);
    });

    socket.on('tarot:admin:reveal-next', (acknowledge) => {
      if (!tarotAutoRunner.manualAllowed) { acknowledge({ accepted: false, code: 'AUTO_ACTIVE', message: 'Chuyển MANUAL trước khi điều khiển thủ công.' }); return; }
      const result = tarotSession.revealNextCard();
      io.emit('tarot:snapshot', tarotSession.getSnapshot());
      acknowledge(result);
    });

    socket.on('tarot:admin:finish', (acknowledge) => {
      if (!tarotAutoRunner.manualAllowed) { acknowledge({ accepted: false, code: 'AUTO_ACTIVE', message: 'Chuyển MANUAL trước khi điều khiển thủ công.' }); return; }
      const result = tarotSession.finishActive();
      io.emit('tarot:snapshot', tarotSession.getSnapshot());
      acknowledge(result);
    });

    socket.on('game:command', (request) => {
      void simulationAdapter.handle(request)
        .then((result) => socket.emit('game:action-result', result))
        .catch((error: unknown) => {
          writeLog('error', 'game.command.exception', { message: error instanceof Error ? error.message : 'unknown error' });
        });
    });

    socket.on('admin:start', () => {
      const result = engine.startBattle();
      const adminResult: AdminResult = result;
      socket.emit('game:admin-result', adminResult);
    });

    socket.on('admin:reset', () => {
      engine.resetBattle();
      socket.emit('game:admin-result', {
        accepted: true,
        code: 'ACCEPTED',
        message: 'Đã tạo vòng đấu mới.',
      } satisfies AdminResult);
    });

    socket.on('admin:simulation:start', (viewerCount) => {
      void simulationAdapter.start(viewerCount)
        .then((status) => {
          io.emit('simulation:status', status);
          writeLog('info', 'simulation.started', { running: status.running, viewerCount: status.viewerCount, intervalMs: status.intervalMs });
        })
        .catch((error: unknown) => {
          writeLog('error', 'simulation.start_failed', { message: error instanceof Error ? error.message : 'unknown error' });
        });
    });

    socket.on('admin:simulation:stop', () => {
      const status = simulationAdapter.stop();
      io.emit('simulation:status', status);
      writeLog('info', 'simulation.stopped', { running: status.running, viewerCount: status.viewerCount, intervalMs: status.intervalMs });
    });

  });

  httpServer.once('close', () => tarotStore?.close());
  return { httpServer, io, engine, simulationAdapter, tarotSession, tarotTikTokAdapter, tarotAutoRunner, tarotStore };
}
