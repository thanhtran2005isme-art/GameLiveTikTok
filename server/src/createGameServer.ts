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
import { TikTokAdapter, type TikTokConnectionFactory } from './adapters/TikTokAdapter.js';
import { createTikTokLiveConnection } from './adapters/TikTokLiveConnectorProvider.js';
import { writeLog } from './observability/logger.js';

const allowedOrigins = ['http://127.0.0.1:5173', 'http://localhost:5173'];

export function createGameServer(options: { tiktokConnectionFactory?: TikTokConnectionFactory; likeMilestoneSize?: number } = {}) {
  let publishSnapshot: (snapshot: GameSnapshot) => void = () => undefined;
  let publishTikTokStatus: (status: import('../../shared/types.js').TikTokLiveStatus) => void = () => undefined;
  const engine = new GameEngine((snapshot) => publishSnapshot(snapshot));
  const simulationAdapter = new SimulationAdapter(engine);
  const configuredLikeMilestone = options.likeMilestoneSize
    ?? Number.parseInt(process.env.TIKTOK_LIKE_MILESTONE ?? '100', 10);
  const tiktokAdapter = new TikTokAdapter(
    engine,
    options.tiktokConnectionFactory ?? createTikTokLiveConnection,
    (status) => publishTikTokStatus(status),
    { likeMilestoneSize: Number.isFinite(configuredLikeMilestone) ? configuredLikeMilestone : 100 },
  );

  const httpServer = createServer((request, response) => {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');

    if (request.method === 'GET' && request.url === '/api/health') {
      response.writeHead(200);
      response.end(JSON.stringify({
        status: 'ok',
        phase: 'mvp3',
        queueDepth: engine.queueDepth,
        clients: io.engine.clientsCount,
        simulation: simulationAdapter.getStatus(),
        tiktokLive: tiktokAdapter.getStatus(),
      }));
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
    maxHttpBufferSize: 64 * 1024,
    pingInterval: 20_000,
    pingTimeout: 20_000,
  });

  publishSnapshot = (snapshot) => {
    io.emit('game:snapshot', snapshot);
  };
  publishTikTokStatus = (status) => {
    io.emit('tiktok:status', status);
  };

  io.on('connection', (socket) => {
    socket.emit('game:snapshot', engine.getSnapshot());
    socket.emit('simulation:status', simulationAdapter.getStatus());
    socket.emit('tiktok:status', tiktokAdapter.getStatus());
    socket.emit('server:status', {
      state: 'online',
      phase: 'mvp3',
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

    socket.on('admin:tiktok:connect', (username) => {
      void tiktokAdapter.connect(typeof username === 'string' ? username : '')
        .then((status) => io.emit('tiktok:status', status))
        .catch(() => writeLog('error', 'tiktok.connection.request_failed', { errorName: 'AdapterRequestError' }));
    });

    socket.on('admin:tiktok:disconnect', () => {
      void tiktokAdapter.disconnect()
        .then((status) => io.emit('tiktok:status', status))
        .catch(() => writeLog('error', 'tiktok.connection.disconnect_failed', { errorName: 'AdapterDisconnectError' }));
    });
  });

  return { httpServer, io, engine, simulationAdapter, tiktokAdapter };
}
