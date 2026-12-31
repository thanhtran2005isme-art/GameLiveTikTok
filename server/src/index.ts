import process from 'node:process';
import { createGameServer } from './createGameServer.js';
import { writeLog } from './observability/logger.js';

// Node 20.19+ supports process.loadEnvFile. Load local server configuration.
try {
  process.loadEnvFile('.env');
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

const HOST = process.env.HOST ?? '127.0.0.1';
const PORT = Number.parseInt(process.env.PORT ?? '3001', 10);
const { httpServer, io, engine, simulationAdapter, tarotTikTokAdapter, tarotAutoRunner } = createGameServer();

const ticker = setInterval(() => { engine.tick(Date.now()); tarotAutoRunner.tick(); }, 250);

httpServer.listen(PORT, HOST, () => {
  writeLog('info', 'server.started', { host: HOST, port: PORT });
});

async function shutdown(signal: string): Promise<void> {
  writeLog('info', 'server.shutdown', { signal });
  clearInterval(ticker);
  simulationAdapter.stop();
  await tarotTikTokAdapter.disconnect();
  io.close(() => process.exit(0));
}

process.once('SIGINT', () => { void shutdown('SIGINT'); });
process.once('SIGTERM', () => { void shutdown('SIGTERM'); });
