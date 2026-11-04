import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { io as createClient, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, GameSnapshot, ServerToClientEvents } from '../../../shared/types.js';
import { createGameServer } from './createGameServer.js';

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

function nextSnapshot(socket: ClientSocket): Promise<[GameSnapshot]> {
  return once(socket, 'game:snapshot') as Promise<[GameSnapshot]>;
}

test('two Socket.IO clients receive the same authoritative match snapshot', async () => {
  const server = createGameServer();
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;
  const url = `http://127.0.0.1:${address.port}`;

  const dashboard = createClient(url, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;
  const display = createClient(url, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;

  try {
    const dashboardInitial = nextSnapshot(dashboard);
    const displayInitial = nextSnapshot(display);
    const dashboardConnected = once(dashboard, 'connect');
    const displayConnected = once(display, 'connect');
    dashboard.connect();
    display.connect();
    await Promise.all([dashboardConnected, displayConnected]);
    const initial = await Promise.all([dashboardInitial, displayInitial]);
    assert.equal(initial[0][0].status, 'LOBBY');
    assert.equal(initial[1][0].status, 'LOBBY');

    const displayAfterJoin = nextSnapshot(display);
    const joinResult = once(dashboard, 'game:action-result');
    dashboard.emit('game:command', {
      eventId: 'integration-join-1',
      userId: 'integration-user-1',
      displayName: 'Integration Viewer',
      action: 'JOIN',
    });
    const [joinAck] = await joinResult;
    const [joinedSnapshot] = await displayAfterJoin;
    assert.equal(joinAck.accepted, true);
    assert.equal(joinedSnapshot.players.length, 1);

    const startResult = once(dashboard, 'game:admin-result');
    const displayAfterStart = nextSnapshot(display);
    dashboard.emit('admin:start');
    const [started] = await startResult;
    const [battleSnapshot] = await displayAfterStart;
    assert.equal(started.accepted, true);
    assert.equal(battleSnapshot.status, 'BATTLE');

    const displayAfterAttack = nextSnapshot(display);
    const attackResult = once(dashboard, 'game:action-result');
    dashboard.emit('game:command', {
      eventId: 'integration-attack-1',
      userId: 'integration-user-1',
      displayName: 'Integration Viewer',
      action: 'ATTACK',
    });
    const [attackAck] = await attackResult;
    const [updatedDisplay] = await displayAfterAttack;

    assert.equal(attackAck.accepted, true);
    assert.equal(updatedDisplay.bossHp, 25_000 - 260);
    assert.equal(server.engine.getSnapshot().bossHp, updatedDisplay.bossHp);
  } finally {
    dashboard.disconnect();
    display.disconnect();
    await new Promise<void>((resolve) => server.io.close(() => resolve()));
  }
});
