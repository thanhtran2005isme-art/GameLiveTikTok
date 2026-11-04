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

const allowedOrigins = ['http://127.0.0.1:5173', 'http://localhost:5173'];

export function createGameServer() {
  let publishSnapshot: (snapshot: GameSnapshot) => void = () => undefined;
  const engine = new GameEngine((snapshot) => publishSnapshot(snapshot));
  const simulationAdapter = new SimulationAdapter(engine);

  const httpServer = createServer((request, response) => {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');

    if (request.method === 'GET' && request.url === '/api/health') {
      response.writeHead(200);
      response.end(JSON.stringify({
        status: 'ok',
        phase: 'mvp2',
        queueDepth: engine.queueDepth,
        clients: io.engine.clientsCount,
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

  io.on('connection', (socket) => {
    socket.emit('game:snapshot', engine.getSnapshot());
    socket.emit('server:status', {
      state: 'online',
      phase: 'mvp2',
      queueDepth: engine.queueDepth,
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
  });

  return { httpServer, io, engine, simulationAdapter };
}
