import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const child = spawn(process.execPath, ['scripts/dev.mjs'], {
  cwd: root,
  env: process.env,
  stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '';
let exited = false;
child.stdout.on('data', (chunk) => { output += chunk.toString(); });
child.stderr.on('data', (chunk) => { output += chunk.toString(); });
child.once('exit', () => { exited = true; });

async function ready(url, validate) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(900) });
    if (!response.ok) return false;
    return await validate(response);
  } catch {
    return false;
  }
}

try {
  const deadline = Date.now() + 25_000;
  let backendReady = false;
  let frontendReady = false;

  while (Date.now() < deadline && !exited) {
    backendReady ||= await ready('http://127.0.0.1:3001/api/health', async (r) => {
      const body = await r.json();
      return body.status === 'ok' && body.phase === 'mvp2.6' && body.inputMode === 'simulation';
    });
    frontendReady ||= await ready('http://127.0.0.1:5173/', async (r) => {
      const body = await r.text();
      return body.includes('html');
    });
    if (backendReady && frontendReady) break;
    await delay(150);
  }

  assert.equal(backendReady, true, 'Backend never became ready. Logs:\n' + output);
  assert.equal(frontendReady, true, 'Frontend never became ready. Logs:\n' + output);
  assert.match(output, /Backend ready: MVP 2\.6 \/ Simulation Mode\./);
  console.log('[smoke] Backend and frontend started successfully.');
} finally {
  // The launcher owns cleanup of its subprocesses on termination.
  child.kill('SIGTERM');
  const deadline = Date.now() + 5_000;
  while (!exited && Date.now() < deadline) await delay(50);
  if (!exited) child.kill('SIGKILL');
}
