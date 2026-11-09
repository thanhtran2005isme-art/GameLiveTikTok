import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ArenaPlayer, Faction, GameSnapshot } from '../../../shared/types.js';
import { getFighterSlots, getVisibleTargetSlot, ARENA_WIDTH, FIGHTER_FEET_Y } from '../../../src/game/fighterLayout.js';
import { getFighterHpState, getFighterVisualState } from '../../../src/game/fighterPresentation.js';

const makeFighter = (faction: Faction, index: number, hp = 100): ArenaPlayer => ({
  id: faction + '-' + index, displayName: faction + ' Viewer ' + index,
  faction, characterId: 'zoro', role: 'WARRIOR', hp, maxHp: 100, shield: 0,
  damage: 0, healing: 0, support: 0, joinedAt: index, color: 0xffffff,
  cooldowns: {}, nextAutoAttackAt: 0, nextAutoSkillAt: 0,
});
const game = (state: GameSnapshot['status'], winner: GameSnapshot['winner']) => ({ status: state, winner });

test('every Player and Boss has their own HP state; 0 and low HP are visibly distinguishable', () => {
  assert.equal(getFighterHpState(makeFighter('PLAYER',1,0)), 'dead');
  assert.equal(getFighterHpState(makeFighter('PLAYER',1,30)), 'critical');
  assert.equal(getFighterHpState(makeFighter('BOSS',1,60)), 'wounded');
  assert.equal(getFighterHpState(makeFighter('BOSS',1,100)), 'healthy');
});
test('victory animation must be faction-aware and dead fighters never celebrate', () => {
  assert.equal(getFighterVisualState(game('VICTORY','PLAYER'), makeFighter('PLAYER',1)), 'WIN');
  assert.equal(getFighterVisualState(game('VICTORY','PLAYER'), makeFighter('BOSS',1)), 'LOST');
  assert.equal(getFighterVisualState(game('DEFEAT','BOSS'), makeFighter('BOSS',1)), 'WIN');
  assert.equal(getFighterVisualState(game('DEFEAT','BOSS'), makeFighter('PLAYER',1)), 'LOST');
  assert.equal(getFighterVisualState(game('VICTORY','PLAYER'), makeFighter('PLAYER',1,0)), 'DEAD');
  assert.equal(getFighterVisualState(game('DRAW','DRAW'), makeFighter('BOSS',1)), 'DRAW');
  assert.equal(getFighterVisualState(game('BATTLE',null), makeFighter('PLAYER',1)), 'FIGHTING');
});
test('1v1 to 6v6 positions are bounded, distinct and symmetric', () => {
  for (const size of [1,2,3,4,5,6]) {
    const players=[...Array.from({length:size},(_,i)=>makeFighter('PLAYER',i)),...Array.from({length:size},(_,i)=>makeFighter('BOSS',i))];
    const slots=getFighterSlots({players});
    assert.equal(slots.length,size*2);
    assert.equal(new Set(slots.map(slot=>slot.x)).size, size*2);
    assert.ok(slots.every(slot=>slot.x>60&&slot.x<ARENA_WIDTH-60&&slot.feetY===FIGHTER_FEET_Y));
    assert.deepEqual(slots.filter(slot=>slot.faction==='PLAYER').map(slot=>slot.x),
      slots.filter(slot=>slot.faction==='BOSS').map(slot=>1600-slot.x).reverse());
  }
});
test('damage target lookup resolves exact visible actor, never a different or hidden fighter', () => {
  const players=[...Array.from({length:8},(_,i)=>makeFighter('PLAYER',i)),...Array.from({length:8},(_,i)=>makeFighter('BOSS',i))];
  const game={players};
  const visible = getFighterSlots(game);
  assert.equal(visible.length,12);
  assert.equal(getVisibleTargetSlot(game,'BOSS-3')?.id,'BOSS-3');
  assert.equal(getVisibleTargetSlot(game,'BOSS-7'),undefined);
  assert.equal(getVisibleTargetSlot(game,'UNKNOWN'),undefined);
});

test('more than six active fighters rotate in deterministic windows for each faction', () => {
  const players=[
    ...Array.from({length:10},(_,i)=>makeFighter('PLAYER',i)),
    ...Array.from({length:10},(_,i)=>makeFighter('BOSS',i)),
  ];
  const first=getFighterSlots({players,status:'BATTLE',remainingSeconds:180});
  const second=getFighterSlots({players,status:'BATTLE',remainingSeconds:170});
  assert.equal(first.length,12);
  assert.equal(second.length,12);
  assert.deepEqual(first.filter(x=>x.faction==='PLAYER').map(x=>x.id),['PLAYER-0','PLAYER-1','PLAYER-2','PLAYER-3','PLAYER-4','PLAYER-5']);
  assert.deepEqual(second.filter(x=>x.faction==='PLAYER').map(x=>x.id),['PLAYER-6','PLAYER-7','PLAYER-8','PLAYER-9','PLAYER-0','PLAYER-1']);
  assert.equal(getVisibleTargetSlot({players,status:'BATTLE',remainingSeconds:170},'PLAYER-6')?.id,'PLAYER-6');
  assert.equal(getVisibleTargetSlot({players,status:'BATTLE',remainingSeconds:170},'PLAYER-3'),undefined);
});
test('living fighters have priority over downed fighters when a faction exceeds six', () => {
  const players=Array.from({length:8},(_,i)=>makeFighter('BOSS',i,i<2?0:100));
  const current=getFighterSlots({players,status:'BATTLE',remainingSeconds:180});
  assert.deepEqual(current.map(x=>x.id),['BOSS-2','BOSS-3','BOSS-4','BOSS-5','BOSS-6','BOSS-7']);
});
