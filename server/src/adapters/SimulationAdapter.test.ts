import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseSimulationComment, SimulationAdapter } from './SimulationAdapter.js';
import { GameEngine } from '../game/GameEngine.js';

test('Simulation Mode creates the selected number of stable virtual viewers', async () => {
  const engine = new GameEngine();
  const simulation = new SimulationAdapter(engine, { intervalMs: 0 });

  try {
    const status = await simulation.start(3);
    assert.deepEqual(status, { running: true, viewerCount: 3, intervalMs: 0 });
    assert.equal(engine.getSnapshot().players.length, 3);
    assert.deepEqual(
      engine.getSnapshot().players.map((player) => player.id),
      ['simulation:viewer-01', 'simulation:viewer-02', 'simulation:viewer-03'],
    );
  } finally {
    simulation.stop();
  }
});

test('Simulation Mode sends chat-like actions through GameEngine while a match is active', async () => {
  const engine = new GameEngine();
  const simulation = new SimulationAdapter(engine, { intervalMs: 0 });

  try {
    await simulation.start(3);
    const started = engine.startBattle();
    assert.equal(started.accepted, true);

    const attack = await simulation.tickOnce();
    assert.equal(attack?.accepted, true);
    assert.equal(attack?.action, 'ATTACK');
    assert.equal(engine.getSnapshot().players[0].damage, 16);

    const gift = await simulation.tickOnce();
    assert.equal(gift?.accepted, true);
    assert.equal(gift?.action, 'GIFT');
    assert.equal(engine.getSnapshot().bossEnergy, 20);

    const skill = await simulation.tickOnce();
    assert.equal(skill?.accepted, true);
    assert.equal(skill?.action, 'SKILL');
    assert.equal(engine.getSnapshot().players[2].role, 'HEALER');
    assert.equal(engine.getSnapshot().players[2].damage, 20);

    simulation.stop();
    assert.equal(await simulation.tickOnce(), null);
    assert.equal(simulation.getStatus().running, false);
  } finally {
    simulation.stop();
  }
});


test('TikTok-style comment parser recognizes commands and ignores ordinary chat', () => {
  const cases: Array<[string, string | null]> = [
    ['JOIN', 'JOIN'], ['tham gia nhé', 'JOIN'], ['PLAYER', 'JOIN'], ['P', 'JOIN'], ['BOSS', 'JOIN_BOSS'], ['B', 'JOIN_BOSS'],
    ['A', 'ATTACK'], ['đánh boss đi', 'ATTACK'],
    ['S', 'SKILL'], ['tuyệt kỹ', 'SKILL'],
    ['Hồi máu', 'HEAL'], ['D', 'DEFEND'], ['def', 'DEFEND'],
    ['GIFT', 'GIFT'], ['quà', 'GIFT'], ['hello mọi người', null],
  ];
  for (const [comment, expected] of cases) assert.equal(parseSimulationComment(comment), expected, comment);
});

test('typed comments create one stable viewer and send recognized commands through GameEngine', async () => {
  const engine = new GameEngine();
  const simulation = new SimulationAdapter(engine, { intervalMs: 0 });
  try {
    const join = await simulation.handleComment({ eventId: 'typed-comment-join', displayName: 'Mèo Đen', text: 'JOIN nhé' });
    assert.equal(join.status, 'APPLIED');
    assert.equal(join.action, 'JOIN');
    assert.equal(engine.getSnapshot().players.length, 1);
    assert.equal(engine.getSnapshot().players[0].displayName, 'Mèo Đen');
    assert.equal(engine.getSnapshot().players[0].characterId, 'zoro');
    assert.equal(engine.getSnapshot().factionMembers[0].faction, 'PLAYER');

    const repeatedJoin = await simulation.handleComment({ eventId: 'typed-comment-join-again', displayName: 'Mèo Đen', text: 'join' });
    assert.equal(repeatedJoin.status, 'REJECTED');
    assert.equal(engine.getSnapshot().players.length, 1);

    const boss = await simulation.handleComment({ eventId: 'typed-comment-boss', displayName: 'Boss Opponent', text: 'BOSS' });
    assert.equal(boss.status, 'APPLIED');
    assert.equal(engine.startBattle().accepted, true);
    const attack = await simulation.handleComment({ eventId: 'typed-comment-attack', displayName: 'Mèo Đen', text: 'A boss' });
    assert.equal(attack.status, 'APPLIED');
    assert.equal(attack.action, 'ATTACK');
    assert.equal(engine.getSnapshot().bossHp, 100 - 16);

    const normal = await simulation.handleComment({ eventId: 'typed-comment-normal', displayName: 'Người xem', text: 'game hay quá' });
    assert.equal(normal.status, 'IGNORED');
    assert.equal(engine.getSnapshot().players.length, 2);
  } finally {
    simulation.stop();
  }
});
