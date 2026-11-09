import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameCommandRequest, GameSnapshot } from '../../../shared/types.js';
import { applyPlayerAction, createInitialSnapshot, resetBattle, startBattle, tickBattle } from './rules.js';

function cmd(id: string, action: GameCommandRequest['action'], eventId = id + '-' + action): GameCommandRequest {
  return { userId: id, displayName: id, eventId, action };
}
function act(snapshot: GameSnapshot, id: string, action: GameCommandRequest['action'], at: number) {
  return applyPlayerAction(snapshot, cmd(id, action, id + '-' + action + '-' + at), at);
}
function setup(now = 1000) {
  let state = createInitialSnapshot(now);
  state = act(state, 'p1', 'JOIN', now + 1).snapshot;
  state = act(state, 'b1', 'JOIN_BOSS', now + 2).snapshot;
  return state;
}
function begin(now = 1000) { return startBattle(setup(now), now + 5).snapshot; }
function byId(state: GameSnapshot, id: string) { return state.players.find(p => p.id === id)!; }

test('both factions JOIN as equal 100 HP Zoro fighters with independently balanced roles', () => {
  let s = setup();
  assert.equal(s.players.length, 2);
  assert.deepEqual(s.players.map(p => p.faction), ['PLAYER', 'BOSS']);
  assert.ok(s.players.every(p => p.hp === 100 && p.maxHp === 100 && p.characterId === 'zoro' && p.role === 'WARRIOR'));
  s = act(s, 'p2', 'JOIN', 1004).snapshot;
  s = act(s, 'b2', 'JOIN_BOSS', 1005).snapshot;
  assert.equal(byId(s, 'p2').role, 'HEALER');
  assert.equal(byId(s, 'b2').role, 'HEALER');
  assert.equal(s.bossHp, 200);
  assert.equal(s.bossMaxHp, 200);
});
test('cannot start until each side has at least one fighter', () => {
  let s = createInitialSnapshot(1000);
  s = act(s, 'p1', 'JOIN', 1001).snapshot;
  assert.equal(startBattle(s, 1002).result.code, 'NO_PLAYERS');
  s = act(s, 'b1', 'JOIN_BOSS', 1003).snapshot;
  assert.equal(startBattle(s, 1004).result.accepted, true);
});
test('faction choice is locked and duplicate join is rejected', () => {
  const s = setup();
  assert.equal(act(s, 'p1', 'JOIN_BOSS', 1010).result.code, 'FACTION_LOCKED');
  assert.equal(act(s, 'b1', 'JOIN', 1010).result.code, 'FACTION_LOCKED');
  assert.equal(act(s, 'b1', 'JOIN_BOSS', 1011).result.code, 'ALREADY_JOINED');
});
test('ATTACK damages only the enemy and gives both factions identical damage', () => {
  const s = begin();
  const p = act(s, 'p1', 'ATTACK', 2000);
  assert.equal(p.result.accepted, true);
  assert.equal(byId(p.snapshot, 'b1').hp, 84);
  assert.equal(byId(p.snapshot, 'p1').hp, 100);
  assert.equal(p.snapshot.combatEvents.at(-1)?.targetId, 'b1');
  const b = act(p.snapshot, 'b1', 'ATTACK', 2001);
  assert.equal(b.result.accepted, true);
  assert.equal(byId(b.snapshot, 'p1').hp, 84);
  assert.equal(byId(b.snapshot, 'b1').damage, 16);
  assert.equal(b.snapshot.combatEvents.at(-1)?.faction, 'BOSS');
});
test('skills have equal damage, shared cooldown and no one-hit kill at 100 HP', () => {
  let s = begin();
  const first = act(s, 'p1', 'SKILL', 2000);
  assert.equal(first.result.accepted, true);
  assert.equal(byId(first.snapshot, 'b1').hp, 70);
  assert.equal(act(first.snapshot, 'p1', 'SKILL', 2001).result.code, 'COOLDOWN');
  s = act(first.snapshot, 'b1', 'SKILL', 2002).snapshot;
  assert.equal(byId(s, 'p1').hp, 70);
  assert.equal(byId(s, 'b1').damage, 30);
});
test('both factions share the same shield and HEAL only treats allies', () => {
  let s = begin();
  s = act(s, 'p1', 'DEFEND', 1010).snapshot;
  s = act(s, 'b1', 'ATTACK', 1200).snapshot;
  assert.equal(byId(s, 'p1').hp, 99);
  assert.equal(byId(s, 'p1').shield, 0);
  assert.equal(act(s, 'p1', 'HEAL', 1300).snapshot.players.find(p=>p.id==='p1')?.hp, 100);
  assert.equal(byId(s, 'b1').hp, 100);
});
test('GIFT energy is side-specific and both ultimates deal equal damage', () => {
  let s = begin();
  assert.equal(act(s, 'stranger', 'GIFT', 1100).result.code, 'FACTION_REQUIRED');
  for (let i=0; i<5; i++) s = act(s,'p1','GIFT',1100+i).snapshot;
  assert.equal(s.playerEnergy, 100);
  assert.equal(s.bossEnergy, 0);
  s = tickBattle(s, 1200);
  assert.equal(byId(s,'b1').hp, 76);
  assert.equal(s.playerEnergy, 0);
  assert.equal(s.factionEffects.at(-1)?.faction, 'PLAYER');
  for (let i=0; i<5; i++) s = act(s,'b1','GIFT',1300+i).snapshot;
  s = tickBattle(s, 1400);
  assert.equal(byId(s,'p1').hp, 76);
  assert.equal(s.bossEnergy, 0);
  assert.equal(s.factionEffects.at(-1)?.faction, 'BOSS');
});
test('two simultaneous auto attacks are processed and both sides can act', () => {
  const s = begin(10_000);
  const t = tickBattle(s, 11_200);
  assert.equal(t.combatEvents.length, 2);
  assert.deepEqual(new Set(t.combatEvents.map(e => e.faction)), new Set(['PLAYER','BOSS']));
  assert.equal(byId(t,'p1').hp, 84);
  assert.equal(byId(t,'b1').hp, 84);
  assert.equal(byId(t,'p1').damage, 16);
  assert.equal(byId(t,'b1').damage, 16);
});
test('auto skill triggers for fighters from both factions', () => {
  const s = begin(10_000);
  const t = tickBattle(s, 15_800);
  assert.equal(t.combatEvents.length, 2);
  assert.ok(t.combatEvents.every(e => e.action === 'SKILL'));
  assert.equal(byId(t,'p1').hp, 70);
  assert.equal(byId(t,'b1').hp, 70);
});
test('defeating enemy team resolves winner and disallows further battle actions', () => {
  let s = begin();
  s = { ...s, players: s.players.map(p=>p.faction==='BOSS'?{...p,hp:9}:p), bossHp:9, bossTeamHp:9 };
  const won = act(s,'p1','ATTACK',2000);
  assert.equal(won.snapshot.status,'VICTORY');
  assert.equal(won.snapshot.winner,'PLAYER');
  assert.equal(byId(won.snapshot,'b1').hp,0);
  assert.equal(act(won.snapshot,'b1','ATTACK',2100).result.code,'NOT_IN_BATTLE');
});
test('round timeout chooses faction with higher proportional remaining HP or DRAW', () => {
  const s=begin();
  const draw=tickBattle(s,181_100);
  assert.equal(draw.status,'DRAW');
  assert.equal(draw.winner,'DRAW');
  let damaged={ ...s, players:s.players.map(p=>p.faction==='PLAYER'?{...p,hp:50}:p), teamHp:50 };
  damaged=tickBattle(damaged,181_100);
  assert.equal(damaged.winner,'BOSS');
  assert.equal(damaged.status,'DEFEAT');
});
test('reset preserves both teams but resets HP, stats, Energy and round outcome', () => {
  let s=begin();
  s=act(s,'b1','ATTACK',2000).snapshot;
  s=act(s,'p1','GIFT',2010).snapshot;
  s=resetBattle(s,3000);
  assert.equal(s.status,'LOBBY');
  assert.equal(s.winner,null);
  assert.equal(s.round,2);
  assert.deepEqual(s.players.map(p=>p.faction),['PLAYER','BOSS']);
  assert.ok(s.players.every(p=>p.hp===100&&p.damage===0));
  assert.equal(s.playerEnergy,0);
  assert.equal(s.bossHp,100);
});

test('HEAL emits authoritative target-specific positive HP support event', () => {
  let s = setup();
  s = act(s, 'p2', 'JOIN', 1003).snapshot;
  s = startBattle(s, 1005).snapshot;
  s = act(s, 'b1', 'ATTACK', 1200).snapshot;
  const heal = act(s, 'p2', 'HEAL', 1500);
  assert.equal(heal.result.accepted, true);
  assert.equal(heal.snapshot.supportEvents.length, 1);
  const support = heal.snapshot.supportEvents[0];
  assert.equal(support.playerId, 'p2');
  const injured = s.players.find(p => p.faction === 'PLAYER' && p.hp < p.maxHp)!;
  assert.equal(support.targetId, injured.id);
  assert.equal(support.faction, 'PLAYER');
  assert.equal(support.action, 'HEAL');
  assert.equal(support.amount, 16);
  assert.equal(byId(heal.snapshot, injured.id).hp, 100);
  assert.equal(byId(heal.snapshot, 'b1').hp, 100);
});

test('DEFEND emits actual shield gain and rejects unnecessary shield at cap', () => {
  let s = begin();
  for (let i=0; i<4; i++) {
    const res=act(s,'p1','DEFEND',2000+i*4100);
    assert.equal(res.result.accepted,true);
    s=res.snapshot;
  }
  assert.equal(byId(s,'p1').shield,60);
  assert.deepEqual(s.supportEvents.map(e=>e.amount),[15,15,15,15]);
  const noShield=act(s,'p1','DEFEND',19000);
  assert.equal(noShield.result.code,'NO_SHIELD_NEEDED');
  assert.equal(noShield.snapshot.supportEvents.length,4);
  const reset=resetBattle(s,20000);
  assert.deepEqual(reset.supportEvents,[]);
});
