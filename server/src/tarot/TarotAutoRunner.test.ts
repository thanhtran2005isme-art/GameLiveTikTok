import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TarotAutoRunner } from './TarotAutoRunner.js';
import { TarotSession } from './TarotSession.js';

function fixture() {
  let now = 1_000;
  const session = new TarotSession();
  const runner = new TarotAutoRunner(session, undefined, undefined, () => now);
  const add = (id: string, coins = 0) => {
    session.addLiveComment({ eventId: 'chat:'+id, userId: id, displayName: id, topic: 'LOVE', question: 'Câu hỏi?' });
    if (coins) session.applyLiveGift({ eventId:'gift:'+id,userId:id,displayName:id,giftName:'Rose',coinValue:coins });
    runner.tick();
  };
  const ack = (success = true) => runner.acknowledge('overlay', { ...runner.getSnapshot().step!, success });
  const finish = () => {
    let steps = 0;
    const id = session.getSnapshot().activeReading?.id;
    while (runner.getSnapshot().step?.readingId === id && id) {
      assert.ok(++steps <= 8);
      assert.equal(ack().accepted, true);
    }
    return steps;
  };
  return { session, runner, add, ack, finish, advance: (ms: number) => { now += ms; runner.tick(); } };
}

test('auto waits for ready overlay and one ack per prepare, deal, narration and close', () => {
  const x = fixture();
  x.add('free'); x.add('premium',10);
  assert.equal(x.runner.getSnapshot().mode,'MANUAL');
  assert.equal(x.runner.control('AUTO').accepted,true);
  assert.equal(x.session.getSnapshot().activeReading,null);
  x.runner.overlayReady('overlay',true);
  assert.equal(x.session.getSnapshot().activeReading?.tier,'PREMIUM');
  assert.equal(x.runner.getSnapshot().step?.phase,'PREPARE');
  assert.equal(x.session.getSnapshot().revealedCardCount,0);
  x.ack();
  for (let n=1;n<=5;n++) {
    assert.equal(x.runner.getSnapshot().step?.phase,'DEAL');
    assert.equal(x.session.getSnapshot().revealedCardCount,n);
    x.ack();
  }
  assert.equal(x.runner.getSnapshot().step?.phase,'PRESENT');
  assert.equal(x.session.getSnapshot().completedCount,0);
  x.ack();
  assert.equal(x.runner.getSnapshot().step?.phase,'CLOSE');
  assert.equal(x.session.getSnapshot().completedCount,0);
  x.ack();
  assert.equal(x.session.getSnapshot().completedCount,1);
  assert.equal(x.session.getSnapshot().activeReading?.tier,'FREE');
  assert.equal(x.finish(),6);
  assert.equal(x.session.getSnapshot().completedCount,2);
  assert.equal(x.runner.getSnapshot().step,null);
  x.add('new'); assert.equal(x.session.getSnapshot().activeReading?.userId,'new');
});

test('pause accepts current step completion but does not authorize next until resume', () => {
  const x = fixture(); x.add('a');
  x.runner.overlayReady('overlay',true); x.runner.control('AUTO');
  x.runner.control('PAUSE');
  const step=x.runner.getSnapshot().step!;
  assert.equal(x.ack().accepted,true);
  assert.equal(x.runner.getSnapshot().acknowledged,true);
  assert.equal(x.runner.getSnapshot().step?.stepId,step.stepId);
  assert.equal(x.session.getSnapshot().revealedCardCount,0);
  assert.equal(x.ack().accepted,false);
  x.runner.control('RESUME');
  assert.equal(x.session.getSnapshot().revealedCardCount,1);
  assert.equal(x.runner.acknowledge('overlay',{...step,success:true}).accepted,false);
});

test('wrong socket, wrong reading, wrong card count and malformed ack cannot advance', () => {
  const x=fixture(); x.add('a');
  x.runner.overlayReady('overlay',true); x.runner.control('AUTO');
  const step=x.runner.getSnapshot().step!;
  assert.equal(x.runner.overlayReady('second',true).accepted,false);
  assert.equal(x.runner.acknowledge('second',{...step,success:true}).accepted,false);
  assert.equal(x.runner.acknowledge('overlay',{...step,readingId:'old',success:true}).accepted,false);
  assert.equal(x.runner.acknowledge('overlay',{...step,revealedCardCount:5,success:true}).accepted,false);
  assert.equal(x.runner.acknowledge('overlay',null!).accepted,false);
  assert.equal(x.session.getSnapshot().revealedCardCount,0);
  x.runner.release('second'); assert.equal(x.runner.getSnapshot().ownerId,'overlay');
  assert.equal(x.ack().accepted,true);
});

test('voice failure, timeout and overlay loss preserve active ticket and require manual recovery', () => {
  for (const fail of ['voice','timeout','disconnect'] as const) {
    const x=fixture(); x.add('a'); x.add('b');
    x.runner.overlayReady('overlay',true); x.runner.control('AUTO'); x.ack();
    const before=x.session.getSnapshot();
    if(fail==='voice') x.ack(false);
    else if(fail==='timeout') x.advance(45000);
    else x.runner.release('overlay');
    assert.equal(x.runner.getSnapshot().paused,true);
    assert.ok(x.runner.getSnapshot().fault);
    assert.equal(x.runner.control('RESUME').accepted,false);
    assert.deepEqual(x.session.getSnapshot(),before);
    assert.equal(x.runner.manualAllowed,false);
    x.runner.control('MANUAL');
    assert.equal(x.runner.manualAllowed,true);
    assert.equal(x.session.getSnapshot().activeReading?.id,before.activeReading?.id);
    assert.equal(x.runner.control('AUTO').accepted,false);
    x.session.finishActive();
    assert.equal(x.runner.control('AUTO').accepted,true);
  }
});

test('auto keeps two-paid to one-free fairness including new gifts and requests', () => {
  const x=fixture();
  x.add('free'); x.add('priority',1); x.add('premium1',10); x.add('premium2',10);
  x.runner.overlayReady('overlay',true); x.runner.control('AUTO');
  const order=[];
  while(x.session.getSnapshot().activeReading) {
    order.push(x.session.getSnapshot().activeReading?.userId);
    x.finish();
  }
  assert.deepEqual(order,['premium1','premium2','free','priority']);
});
