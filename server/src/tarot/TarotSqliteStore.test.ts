import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { TarotSqliteStore } from './TarotSqliteStore.js';
import { TarotSession } from './TarotSession.js';
import { TarotAutoRunner } from './TarotAutoRunner.js';

function fixture() {
  const dir = mkdtempSync(join(tmpdir(),'tarot-db-'));
  const path = join(dir,'test.sqlite');
  const open = () => {
    const store = new TarotSqliteStore(path);
    return { store, session: new TarotSession({persistence:store}) };
  };
  return {open, cleanup:()=>rmSync(dir,{recursive:true,force:true})};
}
const comment = (id:string,userId:string) => ({eventId:id,userId,displayName:'Viewer '+userId,topic:'LOVE' as const,question:'Câu hỏi?'});
const gift = (id:string,userId:string,coins:number) => ({eventId:id,userId,displayName:'Viewer '+userId,giftName:'Rose',coinValue:coins});

test('SQLite restart preserves waiting queues, exact drawn cards, revealed count, pending credits, fairness and IDs',()=>{
  const f=fixture(); let x=f.open();
  try {
    x.session.addLiveComment(comment('c1','1')); x.session.addLiveComment(comment('c2','2'));
    x.session.applyLiveGift(gift('g2','2',10)); x.session.applyLiveGift(gift('g3','3',9));
    x.session.startNext(); x.session.revealNextCard(); x.session.revealNextCard();
    const before=x.session.getSnapshot();
    assert.equal(before.activeReading?.tier,'PREMIUM');
    x.store.close(); x=f.open();
    assert.deepEqual(x.session.getSnapshot(),before);
    assert.equal(x.session.applyLiveGift(gift('g2','2',10)).code,'DUPLICATE_EVENT');
    assert.equal(x.session.addLiveComment(comment('c1','1')).code,'DUPLICATE_EVENT');
    assert.equal(x.session.addLiveComment(comment('c3','3')).ticket?.giftCoins,9);
    x.session.finishActive();
    assert.equal(x.store.getHistory().readings,1);
    assert.equal(x.store.getHistory().gifts,2);
    assert.equal(x.store.getHistory().viewers,3);
    assert.equal(x.store.getHistory().acceptedEvents,5);
    assert.equal(x.session.startNext().ticket?.userId,'3');
    x.session.finishActive();
    x.store.close(); x=f.open();
    assert.equal(x.session.getSnapshot().completedCount,2);
    assert.equal(x.store.getHistory().recentReadings.length,2);
    assert.equal(x.session.startNext().ticket?.userId,'1');
    x.session.finishActive();
    assert.equal(x.session.addLiveComment(comment('c4','1')).ticket?.id,'tarot-000004');
  } finally {x.store.close(); f.cleanup();}
});

test('SQLite failed write returns safe error and rolls back memory including pending gift and dedupe',()=>{
  const f=fixture(); const x=f.open();
  try {
    x.session.applyLiveGift(gift('g','1',10));
    const before=x.session.getSnapshot();
    x.store.close();
    assert.equal(x.session.addLiveComment(comment('c','1')).code,'STORAGE_ERROR');
    assert.deepEqual(x.session.getSnapshot(),before);
    const reopened=f.open();
    try {
      assert.deepEqual(reopened.session.getSnapshot(),before);
      assert.equal(reopened.session.addLiveComment(comment('c','1')).ticket?.giftCoins,10);
      assert.equal(reopened.store.getHistory().acceptedEvents,2);
    } finally {reopened.store.close();}
  } finally {f.cleanup();}
});

test('SQLite stale writer cannot overwrite committed data',()=>{
  const f=fixture();const a=f.open();const b=f.open();
  try {
    assert.equal(a.session.addLiveComment(comment('a','1')).accepted,true);
    assert.equal(b.session.addLiveComment(comment('b','2')).code,'STORAGE_ERROR');
    assert.equal(b.session.getSnapshot().queue.waitingCount,0);
    assert.equal(a.store.getHistory().acceptedEvents,1);
    assert.equal(a.session.getSnapshot().queue.waitingCount,1);
  } finally {a.store.close();b.store.close();f.cleanup();}
});

test('AUTO preference restores paused; no overlay lease restored and active reading requires manual recovery',()=>{
  const f=fixture();let x=f.open();
  try {
    x.session.addLiveComment(comment('c','1'));
    let runner=new TarotAutoRunner(x.session,undefined,undefined,Date.now,x.store);
    runner.overlayReady('old',true);runner.control('AUTO');
    const before=x.session.getSnapshot();
    x.store.close();x=f.open();
    runner=new TarotAutoRunner(x.session,undefined,undefined,Date.now,x.store);
    assert.equal(runner.getSnapshot().mode,'AUTO');
    assert.equal(runner.getSnapshot().paused,true);
    assert.equal(runner.getSnapshot().ownerId,null);
    assert.ok(runner.getSnapshot().fault);
    assert.equal(runner.control('RESUME').accepted,false);
    runner.overlayReady('new',true);runner.tick();
    assert.deepEqual(x.session.getSnapshot(),before);
    assert.equal(runner.control('MANUAL').accepted,true);
    x.session.revealNextCard();x.session.finishActive();
    x.store.close();x=f.open();
    assert.equal(x.store.getMode(),'MANUAL');
    assert.equal(x.session.getSnapshot().completedCount,1);
  } finally {x.store.close();f.cleanup();}
});

test('AUTO idle restart requires explicit resume even with ready overlay',()=>{
  const f=fixture();let x=f.open();
  try {
    x.store.setMode('AUTO'); x.session.addLiveComment(comment('c','1'));
    x.store.close();x=f.open();
    const runner=new TarotAutoRunner(x.session,undefined,undefined,Date.now,x.store);
    runner.overlayReady('new',true);
    assert.equal(x.session.getSnapshot().activeReading,null);
    assert.equal(runner.control('RESUME').accepted,true);
    assert.equal(x.session.getSnapshot().activeReading?.userId,'1');
  } finally {x.store.close();f.cleanup();}
});
