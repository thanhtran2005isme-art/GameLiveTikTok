import { createServer } from 'node:http';
import { Server } from 'socket.io';
import type { AdminResult, ClientToServerEvents, ServerToClientEvents } from '../../shared/types.js';
import { GameEngine } from './game/GameEngine.js';

const HOST = process.env.HOST ?? '127.0.0.1';
const PORT = Number.parseInt(process.env.PORT ?? '3001', 10);
const allowedOrigins = ['http://127.0.0.1:5173', 'http://localhost:5173'];

const engine = new GameEngine((snapshot) => {
  io.emit('game:snapshot', snapshot);
});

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

io.on('connection', (socket) => {
  socket.emit('game:snapshot', engine.getSnapshot());
  socket.emit('server:status', { state: 'online', phase: 'mvp2', queueDepth: engine.queueDepth });

  socket.on('game:command', (request) => {
    void engine.submitCommand(request)
      .then((result) => socket.emit('game:action-result', result))
      .catch((error: unknown) => {
        console.error('[game:command] Failed:', error instanceof Error ? error.message : 'unknown error');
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

const ticker = setInterval(() => engine.tick(Date.now()), 250);

httpServer.listen(PORT, HOST, () => {
  console.log(`[Boss Battle LIVE] Backend listening on http://${HOST}:${PORT}`);
});

function shutdown(signal: string): void {
  console.log(`[Boss Battle LIVE] Received ${signal}; shutting down.`);
  clearInterval(ticker);
  io.close(() => {
    httpServer.close(() => process.exit(0));
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
