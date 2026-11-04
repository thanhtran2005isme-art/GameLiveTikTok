import { createGameServer } from './createGameServer.js';

const HOST = process.env.HOST ?? '127.0.0.1';
const PORT = Number.parseInt(process.env.PORT ?? '3001', 10);
const { httpServer, io, engine } = createGameServer();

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
