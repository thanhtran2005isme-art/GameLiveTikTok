import { createGameServer } from './createGameServer.js';
import { writeLog } from './observability/logger.js';

const HOST = process.env.HOST ?? '127.0.0.1';
const PORT = Number.parseInt(process.env.PORT ?? '3001', 10);
const { httpServer, io, engine, simulationAdapter } = createGameServer();

const ticker = setInterval(() => engine.tick(Date.now()), 250);

httpServer.listen(PORT, HOST, () => {
  writeLog('info', 'server.started', { host: HOST, port: PORT });
});

function shutdown(signal: string): void {
  writeLog('info', 'server.shutdown', { signal });
  clearInterval(ticker);
  simulationAdapter.stop();
  io.close(() => process.exit(0));
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
