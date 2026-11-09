import { spawn } from 'node:child_process';
import { mkdirSync, openSync, writeSync, closeSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createConnection } from 'node:net';
import { waitForBackend } from './wait-for-backend.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const logsDir = resolve(root, 'logs');
mkdirSync(logsDir, { recursive: true });
const logPath = resolve(logsDir, 'dev-session.log');
const logFd = openSync(logPath, 'w');

function saveLog(content) {
  try {
    writeSync(logFd, content);
  } catch (error) {
    process.stderr.write('[launcher] Could not write startup log: ' + error.message + '\n');
  }
}
process.once('exit', () => { try { closeSync(logFd); } catch { /* already closed */ } });

function report(message, isError = false) {
  const line = '[launcher] ' + message;
  if (isError) console.error(line);
  else console.log(line);
  saveLog(new Date().toISOString() + ' ' + line + '\n');
}

report('Node version: ' + process.version + '; OS: ' + process.platform + '; working directory: ' + root);
report('Diagnostic log: ' + logPath);
let backend;
let frontend;
let stopping = false;

function startNode(args, label) {
  report('Starting ' + label + '...');
  const child = spawn(process.execPath, args, {
    cwd: root,
    env: process.env,
    stdio: ['inherit', 'pipe', 'pipe'],
    windowsHide: false,
  });
  child.stdout?.on('data', (chunk) => {
    process.stdout.write(chunk);
    saveLog(chunk);
  });
  child.stderr?.on('data', (chunk) => {
    process.stderr.write(chunk);
    saveLog(chunk);
  });
  return child;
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
      report('Backend exited unexpectedly: ' + (signal ?? code), true);
      void shutdown(1);
    }
  });
  backend.once('error', (error) => {
    if (!stopping) {
      report('Backend launch failed: ' + error.message, true);
      void shutdown(1);
    }
  });

  report('Waiting for Backend health on 127.0.0.1:3001...');
  await Promise.race([
    waitForBackend({ timeoutMs: 30_000 }),
    new Promise((_, reject) => {
      backend.once('exit', (code, signal) => reject(new Error('Backend exited before it became ready: ' + (signal ?? code))));
      backend.once('error', reject);
    }),
  ]);
  if (stopping) return;
  report('Backend ready: MVP 2.6 / Simulation Mode.');

  frontend = startNode(['node_modules/vite/bin/vite.js'], 'Vite Frontend');
  frontend.once('exit', (code, signal) => {
    if (!stopping) {
      report('Frontend stopped: ' + (signal ?? code), true);
      void shutdown(code ?? 1);
    }
  });
  frontend.once('error', (error) => {
    if (!stopping) {
      report('Frontend launch failed: ' + error.message, true);
      void shutdown(1);
    }
  });
}

main().catch((error) => {
  report('ERROR: ' + error.message, true);
  void shutdown(1);
});
