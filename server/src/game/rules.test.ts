import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameCommandRequest, GameSnapshot } from '../../../shared/types.js';
import { applyPlayerAction, createInitialSnapshot, resetBattle, startBattle, tickBattle } from './rules.js';

function request(
  userId: string,
  displayName: string,
  action: GameCommandRequest['action'],
  eventId = `${userId}-${action}-${Math.random()}`,
): GameCommandRequest {
  return { userId, displayName, action, eventId };
}

function apply(snapshot: GameSnapshot, command: GameCommandRequest, now: number) {
  return applyPlayerAction(snapshot, command, now);
}

test('JOIN creates one player with an individual HP pool and balanced role', () => {
  let snapshot = createInitialSnapshot(1_000);
  const first = apply(snapshot, request('user-1', 'Thanh', 'JOIN'), 1_000);
  assert.equal(first.result.accepted, true);
  assert.equal(first.snapshot.players.length, 1);
  assert.equal(first.snapshot.players[0].hp, 100);
  assert.equal(first.snapshot.players[0].role, 'WARRIOR');
  snapshot = first.snapshot;

  const duplicate = apply(snapshot, request('user-1', 'Thanh', 'JOIN'), 1_001);
  assert.equal(duplicate.result.code, 'ALREADY_JOINED');
  assert.equal(duplicate.snapshot.players.length, 1);
});

test('ATTACK requires JOIN and an active battle', () => {
  let snapshot = createInitialSnapshot(1_000);
  const beforeStart = apply(snapshot, request('user-1', 'Thanh', 'ATTACK'), 1_001);
  assert.equal(beforeStart.result.code, 'NOT_IN_BATTLE');

  snapshot = apply(snapshot, request('user-1', 'Thanh', 'JOIN'), 1_002).snapshot;
  const started = startBattle(snapshot, 1_003);
  assert.equal(started.result.accepted, true);
  const notJoined = apply(started.snapshot, request('user-2', 'Other', 'ATTACK'), 1_004);
  assert.equal(notJoined.result.code, 'NOT_JOINED');

  const attack = apply(started.snapshot, request('user-1', 'Thanh', 'ATTACK'), 1_005);
  assert.equal(attack.result.accepted, true);
  assert.equal(attack.snapshot.bossHp, snapshot.bossHp - 260);
  assert.equal(attack.snapshot.players[0].damage, 260);
});

test('SKILL deals role-specific burst damage and has its own cooldown', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('u1', 'Warrior', 'JOIN'), 1_000).snapshot;
  snapshot = apply(snapshot, request('u2', 'Healer', 'JOIN'), 1_001).snapshot;
  snapshot = startBattle(snapshot, 1_002).snapshot;

  const warriorSkill = apply(snapshot, request('u1', 'Warrior', 'SKILL'), 2_000);
  assert.equal(warriorSkill.result.accepted, true);
  assert.equal(warriorSkill.snapshot.latestAction, 'SKILL');
  assert.equal(warriorSkill.snapshot.players[0].damage, 1_100);
  assert.equal(warriorSkill.snapshot.bossHp, 25_000 - 1_100);

  const tooSoon = apply(warriorSkill.snapshot, request('u1', 'Warrior', 'SKILL'), 3_000);
  assert.equal(tooSoon.result.code, 'COOLDOWN');
  assert.equal(tooSoon.snapshot.bossHp, 25_000 - 1_100);

  const healerSkill = apply(warriorSkill.snapshot, request('u2', 'Healer', 'SKILL'), 3_001);
  assert.equal(healerSkill.result.accepted, true);
  assert.equal(healerSkill.snapshot.players[1].damage, 780);
  assert.equal(healerSkill.snapshot.bossHp, 25_000 - 1_100 - 780);
});

test('players automatically attack after battle starts without manual commands', () => {
  let snapshot = createInitialSnapshot(10_000);
  snapshot = apply(snapshot, request('auto-warrior', 'Auto Warrior', 'JOIN'), 10_000).snapshot;
  const started = startBattle(snapshot, 10_100);
  assert.equal(started.result.accepted, true);
  const firstAttack = tickBattle(started.snapshot, 11_050);
  assert.equal(firstAttack.latestAction, 'ATTACK');
  assert.equal(firstAttack.latestActorId, 'auto-warrior');
  assert.equal(firstAttack.bossHp, 25_000 - 260);
  assert.equal(firstAttack.players[0].damage, 260);
  assert.equal(firstAttack.combatEvents.length, 1);
  assert.equal(firstAttack.combatEvents[0].action, 'ATTACK');

  const secondAttack = tickBattle(firstAttack, 13_850);
  assert.equal(secondAttack.latestAction, 'ATTACK');
  assert.equal(secondAttack.players[0].damage, 520);
  assert.equal(secondAttack.bossHp, 25_000 - 520);
});

test('auto-combat activates each role skill on its timer without a viewer command', () => {
  let snapshot = createInitialSnapshot(20_000);
  snapshot = apply(snapshot, request('auto-warrior', 'Auto Warrior', 'JOIN'), 20_000).snapshot;
  snapshot = apply(snapshot, request('auto-healer', 'Auto Healer', 'JOIN'), 20_010).snapshot;
  const started = startBattle(snapshot, 20_100).snapshot;
  assert.equal(started.players[0].role, 'WARRIOR');
  assert.equal(started.players[1].role, 'HEALER');

  const firstSkill = tickBattle(started, 25_900);
  assert.equal(firstSkill.latestAction, 'SKILL');
  assert.equal(firstSkill.latestActorId, 'auto-healer');
  assert.equal(firstSkill.players[0].damage, 1_100);
  assert.equal(firstSkill.players[1].damage, 780);
  assert.equal(firstSkill.bossHp, 25_000 - 1_100 - 780);
  assert.equal(firstSkill.combatEvents[0].action, 'SKILL');
  assert.equal(firstSkill.combatEvents[1].action, 'SKILL');
  assert.equal(firstSkill.combatEvents[1].playerId, 'auto-healer');
  assert.equal(firstSkill.combatEvents[1].damage, 780);
  assert.equal(firstSkill.players[1].nextAutoSkillAt, 33_900);
});

test('multiple due fighters auto-attack in the same server tick and each combat event is preserved', () => {
  let snapshot = createInitialSnapshot(30_000);
  snapshot = apply(snapshot, request('auto-one', 'Auto One', 'JOIN'), 30_000).snapshot;
  snapshot = apply(snapshot, request('auto-two', 'Auto Two', 'JOIN'), 30_010).snapshot;
  const started = startBattle(snapshot, 30_100).snapshot;
  const ticked = tickBattle(started, 31_200);
  assert.equal(ticked.combatEvents.length, 2);
  assert.deepEqual(ticked.combatEvents.map((event) => event.playerId), ['auto-one', 'auto-two']);
  assert.equal(ticked.totalDamage, 260 + 150);
  assert.equal(ticked.bossHp, 25_000 - 410);
});

test('per-action cooldown rejects rapid repeated actions', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('user-1', 'Thanh', 'JOIN'), 1_000).snapshot;
  snapshot = startBattle(snapshot, 1_001).snapshot;
  snapshot = apply(snapshot, request('user-1', 'Thanh', 'ATTACK', 'attack-1'), 2_000).snapshot;
  const tooSoon = apply(snapshot, request('user-1', 'Thanh', 'ATTACK', 'attack-2'), 2_500);
  assert.equal(tooSoon.result.code, 'COOLDOWN');
  assert.equal(tooSoon.result.retryAfterMs, 700);
  assert.equal(tooSoon.snapshot.bossHp, 25_000 - 260);
});

test('HEAL restores the most injured living teammate and is recorded as healing', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('u1', 'Warrior', 'JOIN'), 1_000).snapshot;
  snapshot = apply(snapshot, request('u2', 'Healer', 'JOIN'), 1_001).snapshot;
  snapshot = startBattle(snapshot, 1_002).snapshot;

  snapshot = tickBattle(snapshot, 6_002);
  assert.equal(snapshot.players[0].hp, 78);
  assert.ok(snapshot.players[0].hp < snapshot.players[1].hp);

  const healed = apply(snapshot, request('u2', 'Healer', 'HEAL'), 6_003);
  assert.equal(healed.result.accepted, true);
  assert.equal(healed.snapshot.players[0].hp, 100);
  assert.equal(healed.snapshot.players[1].healing, 22);
});

test('Guardian DEFEND creates personal shield that absorbs the next Boss hit', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('u1', 'Warrior', 'JOIN'), 1_000).snapshot;
  snapshot = apply(snapshot, request('u2', 'Guardian', 'JOIN'), 1_001).snapshot;
  snapshot = apply(snapshot, request('u3', 'Healer', 'JOIN'), 1_002).snapshot;
  assert.equal(snapshot.players[2].role, 'GUARDIAN');

  snapshot = startBattle(snapshot, 1_003).snapshot;
  const defended = apply({ ...snapshot, bossTargetCursor: 2 }, request('u3', 'Healer', 'DEFEND'), 1_004);
  assert.equal(defended.result.accepted, true);
  assert.equal(defended.snapshot.players[2].shield, 30);

  const attacked = tickBattle(defended.snapshot, 6_004);
  assert.equal(attacked.players[2].hp, 100);
  assert.equal(attacked.players[2].shield, 8);
});

test('Boss defeats the party when all player HP reaches zero', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('u1', 'OnlyPlayer', 'JOIN'), 1_000).snapshot;
  snapshot = startBattle(snapshot, 1_001).snapshot;

  for (let i = 1; i <= 5; i += 1) {
    snapshot = tickBattle(snapshot, 1_001 + i * 5_000);
  }
  assert.equal(snapshot.players[0].hp, 0);
  assert.equal(snapshot.status, 'DEFEAT');
});

test('Boss timeout ends the battle and reset revives the roster for next round', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('u1', 'Thanh', 'JOIN'), 1_000).snapshot;
  snapshot = startBattle(snapshot, 1_001).snapshot;

  snapshot = tickBattle(snapshot, 181_001);
  assert.equal(snapshot.status, 'DEFEAT');
  const nextRound = resetBattle(snapshot, 182_000);
  assert.equal(nextRound.status, 'LOBBY');
  assert.equal(nextRound.round, 2);
  assert.equal(nextRound.bossHp, nextRound.bossMaxHp);
  assert.equal(nextRound.players[0].hp, 100);
  assert.equal(nextRound.players[0].damage, 0);
});

test('Boss victory stops further timer changes; a fresh round restores Boss HP', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('u1', 'Thanh', 'JOIN'), 1_000).snapshot;
  snapshot = startBattle(snapshot, 1_001).snapshot;
  snapshot = { ...snapshot, bossHp: 200 };
  snapshot = apply(snapshot, request('u1', 'Thanh', 'ATTACK'), 2_000).snapshot;
  assert.equal(snapshot.status, 'VICTORY');
  assert.equal(snapshot.bossHp, 0);
  const nextRound = resetBattle(snapshot, 3_000);
  assert.equal(nextRound.bossHp, 25_000);
  assert.equal(nextRound.status, 'LOBBY');
});


test('GIFT requires a faction and charges only the selected side', () => {
  let snapshot = createInitialSnapshot(1_000);
  const unassignedGift = apply(snapshot, request('supporter', 'Supporter', 'GIFT'), 1_001);
  assert.equal(unassignedGift.result.code, 'FACTION_REQUIRED');
  assert.equal(unassignedGift.snapshot.players.length, 0);

  const playerJoin = apply(snapshot, request('player-one', 'Player One', 'JOIN'), 1_002);
  snapshot = playerJoin.snapshot;
  const playerGift = apply(snapshot, request('player-one', 'Player One', 'GIFT'), 1_003);
  snapshot = playerGift.snapshot;
  assert.equal(playerGift.result.accepted, true);
  assert.equal(snapshot.playerEnergy, 20);
  assert.equal(snapshot.bossEnergy, 0);
  assert.equal(snapshot.players.length, 1);
  assert.equal(snapshot.factionMembers.find((member) => member.id === 'player-one')?.contribution, 20);

  const bossJoin = apply(snapshot, request('boss-one', 'Boss One', 'JOIN_BOSS'), 1_004);
  snapshot = bossJoin.snapshot;
  const bossGift = apply(snapshot, request('boss-one', 'Boss One', 'GIFT'), 1_005);
  snapshot = bossGift.snapshot;
  assert.equal(bossGift.result.accepted, true);
  assert.equal(snapshot.playerEnergy, 20);
  assert.equal(snapshot.bossEnergy, 20);
  assert.equal(snapshot.players.length, 1);
  assert.equal(snapshot.factionMembers.find((member) => member.id === 'boss-one')?.faction, 'BOSS');
});

test('viewers cannot switch factions during a match', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('locked-player', 'Locked Player', 'JOIN'), 1_001).snapshot;
  const switched = apply(snapshot, request('locked-player', 'Locked Player', 'JOIN_BOSS'), 1_002);
  assert.equal(switched.result.code, 'FACTION_LOCKED');
  assert.equal(switched.snapshot.players.length, 1);
  assert.equal(switched.snapshot.factionMembers[0].faction, 'PLAYER');
});

test('PLAYER faction ultimate damages Boss when its gift meter is full', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('p1', 'P1', 'JOIN'), 1_001).snapshot;
  snapshot = startBattle(snapshot, 1_002).snapshot;
  for (let i = 0; i < 5; i += 1) {
    snapshot = apply(snapshot, request('p1', 'P1', 'GIFT', 'player-gift-' + i), 1_100 + i).snapshot;
  }
  assert.equal(snapshot.playerEnergy, 100);
  const fired = tickBattle(snapshot, 1_400);
  assert.equal(fired.bossHp, 25_000 - 2_500);
  assert.equal(fired.playerEnergy, 0);
  assert.equal(fired.factionEffects.at(-1)?.faction, 'PLAYER');
});

test('BOSS faction ultimate damages the whole Player team when its gift meter is full', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('p1', 'P1', 'JOIN'), 1_001).snapshot;
  snapshot = apply(snapshot, request('b1', 'B1', 'JOIN_BOSS'), 1_002).snapshot;
  snapshot = startBattle(snapshot, 1_003).snapshot;
  for (let i = 0; i < 5; i += 1) {
    snapshot = apply(snapshot, request('b1', 'B1', 'GIFT', 'boss-gift-' + i), 1_100 + i).snapshot;
  }
  const fired = tickBattle(snapshot, 1_400);
  assert.equal(fired.players[0].hp, 100 - 35);
  assert.equal(fired.bossEnergy, 0);
  assert.equal(fired.factionEffects.at(-1)?.faction, 'BOSS');
});


test('Boss activates Hắc Ám Nova every third attack and hits all living players', () => {
  let snapshot = createInitialSnapshot(1_000);
  snapshot = apply(snapshot, request('u1', 'Warrior', 'JOIN'), 1_000).snapshot;
  snapshot = apply(snapshot, request('u2', 'Healer', 'JOIN'), 1_001).snapshot;
  snapshot = startBattle(snapshot, 1_002).snapshot;
  snapshot = { ...snapshot, bossAttackCount: 2 };

  const nova = tickBattle(snapshot, 6_002);
  assert.equal(nova.bossAttackCount, 3);
  assert.equal(nova.players[0].hp, 85);
  assert.equal(nova.players[1].hp, 85);
  assert.ok(nova.feed.some((item) => item.message.includes('HẮC ÁM NOVA')));
});
