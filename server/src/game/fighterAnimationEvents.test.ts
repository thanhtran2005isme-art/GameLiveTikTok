import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialSnapshot } from './rules.js';
import { getAnimationCursors, getPendingFighterAnimations } from '../../../src/game/fighterAnimationEvents.js';

test('animation events are ordered by authoritative sequence across combat/support/ultimate', () => {
  const snap=createInitialSnapshot(0);
  const fighter={id:'p',faction:'PLAYER' as const};
  const first=getAnimationCursors(snap);
  snap.combatEvents=[
    {sequence:4,playerId:'p',targetId:'b',faction:'PLAYER',action:'ATTACK',damage:16,at:2},
    {sequence:6,playerId:'b',targetId:'p',faction:'BOSS',action:'SKILL',damage:20,at:3},
  ];
  snap.supportEvents=[
    {sequence:3,playerId:'p',targetId:'p',faction:'PLAYER',action:'DEFEND',amount:15,at:1},
    {sequence:5,playerId:'a',targetId:'p',faction:'PLAYER',action:'HEAL',amount:8,at:2},
  ];
  snap.factionEffects=[
    {sequence:7,faction:'PLAYER',action:'ULTIMATE',value:24,at:4},
    {sequence:8,faction:'BOSS',action:'ULTIMATE',value:24,at:4},
  ];
  assert.deepEqual(getPendingFighterAnimations(snap,fighter,first).map(x=>x.kind),
    ['DEFEND','ATTACK','HEALED','DAMAGE','ULTIMATE','ULTIMATE_HIT']);
  assert.deepEqual(getPendingFighterAnimations(snap,fighter,getAnimationCursors(snap)),[]);
});
test('support events do not animate unrelated enemy Zoro', () => {
  const s=createInitialSnapshot(0);
  s.supportEvents=[{sequence:1,playerId:'healer',targetId:'ally',faction:'PLAYER',action:'HEAL',amount:12,at:2}];
  assert.deepEqual(getPendingFighterAnimations(s,{id:'boss',faction:'BOSS'}, {combat:0,support:0,faction:0}),[]);
});
