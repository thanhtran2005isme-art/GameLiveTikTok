import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const DEFAULT_URL = 'http://127.0.0.1:3001/api/health';

export async function waitForBackend({
  url = DEFAULT_URL,
  timeoutMs = 30_000,
  intervalMs = 250,
  fetchImpl = fetch,
  sleep = delay,
  now = Date.now,
} = {}) {
  const deadline = now() + timeoutMs;
  let lastReason = 'no response';

  while (now() < deadline) {
    try {
      const response = await fetchImpl(url, {
        signal: AbortSignal.timeout(1_500),
        cache: 'no-store',
      });
      if (response.ok) {
        const health = await response.json();
        if (
          health?.status === 'ok' &&
          health?.phase === 'mvp2.6' &&
          health?.inputMode === 'simulation'
        ) {
          return health;
        }
        // A different service, a stale build, or an unexpected input mode
        // must not be treated as a ready backend.
        throw Object.assign(
          new Error('Port 3001 returned an unexpected service or mode. Expected Boss Battle LIVE MVP 2.6 Simulation Mode.'),
          { code: 'INCOMPATIBLE_BACKEND' },
        );
      }
      lastReason = 'HTTP ' + response.status;
    } catch (error) {
      if (error?.code === 'INCOMPATIBLE_BACKEND') throw error;
      lastReason = error?.cause?.code ?? error?.code ?? error?.message ?? String(error);
    }

    const remainingMs = deadline - now();
    if (remainingMs > 0) await sleep(Math.min(intervalMs, remainingMs));
  }

  throw new Error(
    'Backend at ' + url + ' did not become ready within ' + timeoutMs +
    'ms. Last error: ' + lastReason +
    '. Check [dev:server] logs, .env HOST/PORT and whether port 3001 is available.',
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('[startup] Waiting for Backend on ' + DEFAULT_URL + '...');
  waitForBackend()
    .then(() => console.log('[startup] Backend is ready (MVP 2.6, simulation). Starting Vite...'))
    .catch((error) => {
      console.error('[startup] ERROR: ' + error.message);
      process.exitCode = 1;
    });
}
