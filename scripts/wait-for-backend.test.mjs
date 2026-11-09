import assert from 'node:assert/strict';
import { test } from 'node:test';
import { waitForBackend } from './wait-for-backend.mjs';

const validHealth = {
  status: 'ok',
  phase: 'mvp2.6',
  inputMode: 'simulation',
};

test('frontend starts only after backend health reports simulation ready', async () => {
  let requests = 0;
  const state = await waitForBackend({
    timeoutMs: 5_000,
    intervalMs: 1,
    sleep: async () => undefined,
    fetchImpl: async () => {
      requests++;
      return requests < 3
        ? { ok: false, status: 503 }
        : { ok: true, json: async () => validHealth };
    },
  });

  assert.equal(requests, 3);
  assert.deepEqual(state, validHealth);
});

test('refuses another application or wrong input mode on port 3001', async () => {
  await assert.rejects(
    () => waitForBackend({
      timeoutMs: 50,
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ status: 'ok', phase: 'mvp3', inputMode: 'tiktok' }),
      }),
    }),
    /unexpected service or mode/,
  );
});

test('fails with an actionable message when backend does not start', async () => {
  await assert.rejects(
    () => waitForBackend({
      timeoutMs: 25,
      intervalMs: 5,
      fetchImpl: async () => {
        const error = new Error('connect refused');
        error.code = 'ECONNREFUSED';
        throw error;
      },
    }),
    /ECONNREFUSED.*Check \[dev:server\] logs/,
  );
});
