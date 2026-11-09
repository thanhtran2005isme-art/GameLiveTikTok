import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialSnapshot } from './rules.js';
import { getMatchMvp, summarizeFaction } from '../../../src/game/matchSummary.js';

test('result scoreboard uses actual per-team HP/damage/healing and contributions',()=>{
  const s=createInitialSnapshot(0);
  s.players=[
    {id:'p',displayName:'Green',faction:'PLAYER',characterId:'zoro',role:'HEALER',hp:40,maxHp:100,shield:10,damage:12,healing:32,support:4,joinedAt:1,color:1,cooldowns:{},nextAutoAttackAt:0,nextAutoSkillAt:0},
    {id:'b',displayName:'Red',faction:'BOSS',characterId:'zoro',role:'WARRIOR',hp:0,maxHp:100,shield:0,damage:30,healing:0,support:0,joinedAt:2,color:1,cooldowns:{},nextAutoAttackAt:0,nextAutoSkillAt:0},
  ];
  s.factionMembers=[
    {id:'p',displayName:'Green',faction:'PLAYER',joinedAt:1,contribution:20},
    {id:'b',displayName:'Red',faction:'BOSS',joinedAt:2,contribution:60},
  ];
  const a=summarizeFaction(s,'PLAYER'),b=summarizeFaction(s,'BOSS');
  assert.deepEqual([a.currentHp,a.maxHp,a.alive,a.damage,a.healing,a.shield,a.contribution],[40,100,1,12,32,10,20]);
  assert.deepEqual([b.currentHp,b.maxHp,b.alive,b.damage,b.contribution],[0,100,0,30,60]);
  assert.equal(getMatchMvp(s)?.displayName,'Red');
});
test('empty faction summary does not divide by zero or invent fighters',()=>{
  const s=createInitialSnapshot(0);
  assert.equal(summarizeFaction(s,'PLAYER').hpPercent,0);
  assert.equal(summarizeFaction(s,'BOSS').fighters,0);
  assert.equal(getMatchMvp(s),null);
});
