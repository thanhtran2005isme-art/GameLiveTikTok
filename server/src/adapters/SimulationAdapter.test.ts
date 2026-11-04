import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SimulationAdapter } from './SimulationAdapter.js';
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
    assert.equal(engine.getSnapshot().players[0].damage, 260);

    const gift = await simulation.tickOnce();
    assert.equal(gift?.accepted, true);
    assert.equal(gift?.action, 'GIFT');
    assert.equal(engine.getSnapshot().teamEnergy, 20);

    const skill = await simulation.tickOnce();
    assert.equal(skill?.accepted, true);
    assert.equal(skill?.action, 'SKILL');
    assert.equal(engine.getSnapshot().players[2].role, 'GUARDIAN');
    assert.equal(engine.getSnapshot().players[2].damage, 900);

    simulation.stop();
    assert.equal(await simulation.tickOnce(), null);
    assert.equal(simulation.getStatus().running, false);
  } finally {
    simulation.stop();
  }
});
