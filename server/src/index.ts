import process from 'node:process';
import { createGameServer } from './createGameServer.js';
import { writeLog } from './observability/logger.js';

// Node 20.19+ supports process.loadEnvFile. Load secrets before the optional
// connector module is imported so SIGN_API_KEY never enters the browser bundle.
try {
  process.loadEnvFile('.env');
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

const HOST = process.env.HOST ?? '127.0.0.1';
const PORT = Number.parseInt(process.env.PORT ?? '3001', 10);
const { httpServer, io, engine, simulationAdapter, tiktokAdapter } = createGameServer();

const ticker = setInterval(() => engine.tick(Date.now()), 250);

httpServer.listen(PORT, HOST, () => {
  writeLog('info', 'server.started', { host: HOST, port: PORT });
  const username = process.env.TIKTOK_LIVE_USERNAME?.trim();
  if (process.env.TIKTOK_LIVE_AUTO_CONNECT === 'true' && username) {
    void tiktokAdapter.connect(username);
  }
});

async function shutdown(signal: string): Promise<void> {
  writeLog('info', 'server.shutdown', { signal });
  clearInterval(ticker);
  simulationAdapter.stop();
  await tiktokAdapter.disconnect();
  io.close(() => process.exit(0));
}

process.once('SIGINT', () => { void shutdown('SIGINT'); });
process.once('SIGTERM', () => { void shutdown('SIGTERM'); });
