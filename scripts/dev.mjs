import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createConnection } from 'node:net';
import { waitForBackend } from './wait-for-backend.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let backend;
let frontend;
let stopping = false;

function startNode(args, label) {
  console.log('[launcher] Starting ' + label + '...');
  return spawn(process.execPath, args, {
    cwd: root,
    env: process.env,
    stdio: 'inherit',
    windowsHide: false,
  });
}

function portIsInUse(port = 3001) {
  return new Promise((resolvePort) => {
    const socket = createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(700);
    socket.once('connect', () => {
      socket.destroy();
      resolvePort(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolvePort(false);
    });
    socket.once('error', () => resolvePort(false));
  });
}

async function terminate(child) {
  if (!child?.pid || child.exitCode !== null) return;
  if (process.platform === 'win32') {
    await new Promise((finish) => {
      const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore', windowsHide: true,
      });
      killer.once('error', finish);
      killer.once('close', finish);
    });
    return;
  }
  child.kill('SIGTERM');
}

async function shutdown(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  await Promise.allSettled([terminate(frontend), terminate(backend)]);
  process.exit(exitCode);
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => { void shutdown(0); });
}

async function main() {
  // Avoid treating a previously running server as the backend we just launched.
  if (await portIsInUse()) {
    throw new Error('Port 3001 is already in use. Stop the previous backend before starting run.bat. Check: netstat -ano | findstr :3001');
  }

  // This uses the same tsx import hook as the successful manual server command,
  // without Windows CMD/npm/concurrently/tsx-watch process nesting.
  backend = startNode(['--import', 'tsx', 'server/src/index.ts'], 'Backend');
  backend.once('exit', (code, signal) => {
    if (!stopping) {
      console.error('[launcher] Backend exited unexpectedly: ' + (signal ?? code));
      void shutdown(1);
    }
  });
  backend.once('error', (error) => {
    if (!stopping) {
      console.error('[launcher] Backend launch failed: ' + error.message);
      void shutdown(1);
    }
  });

  console.log('[launcher] Waiting for Backend health on 127.0.0.1:3001...');
  await Promise.race([
    waitForBackend({ timeoutMs: 30_000 }),
    new Promise((_, reject) => {
      backend.once('exit', (code, signal) => reject(new Error('Backend exited before it became ready: ' + (signal ?? code))));
      backend.once('error', reject);
    }),
  ]);
  if (stopping) return;
  console.log('[launcher] Backend ready: MVP 2.6 / Simulation Mode.');

  frontend = startNode(['node_modules/vite/bin/vite.js'], 'Vite Frontend');
  frontend.once('exit', (code, signal) => {
    if (!stopping) {
      console.error('[launcher] Frontend stopped: ' + (signal ?? code));
      void shutdown(code ?? 1);
    }
  });
  frontend.once('error', (error) => {
    if (!stopping) {
      console.error('[launcher] Frontend launch failed: ' + error.message);
      void shutdown(1);
    }
  });
}

main().catch((error) => {
  console.error('[launcher] ERROR: ' + error.message);
  void shutdown(1);
});
