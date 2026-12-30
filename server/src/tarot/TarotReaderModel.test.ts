import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createReaderModel, DEAL_MS, DEAL_REVEAL_MS, poseReader, READER_MOTIONS,
} from '../../../src/tarot/TarotReaderModel.js';

test('Luna has weighted sleeves, finger joints and separate shuffle packets', () => {
  const model = createReaderModel();
  assert.ok(model.root.getObjectByName('Face')?.isMesh);
  for (const side of ['Left', 'Right']) {
    const sleeve = model.root.getObjectByName(side + '_Skinned_Sleeve');
    assert.ok(sleeve?.isSkinnedMesh);
    assert.equal(sleeve.geometry.attributes.skinWeight?.count, sleeve.geometry.attributes.position.count);
    assert.ok(model.root.getObjectByName(side + '_Finger_0_Distal'));
  }
  poseReader(model, 'SHUFFLE', .84);
  assert.equal(model.packet.visible, true);
  assert.ok(model.deck.scale.y < 1);
  assert.ok(model.deck.position.distanceTo(model.left.wrist.position) < .17);
});

test('every gesture returns to its resting pose and puts the props away', () => {
  const model = createReaderModel();
  const idle = model.right.wrist.position.clone();
  for (const [motion, { duration }] of Object.entries(READER_MOTIONS) as Array<
    [keyof typeof READER_MOTIONS, (typeof READER_MOTIONS)['IDLE']]
  >) {
    if (motion === 'IDLE') continue;
    poseReader(model, motion, duration * .00046, 0, 3, 0);
    assert.ok(model.right.wrist.position.distanceTo(idle) > .03, motion);
    poseReader(model, motion, duration / 1000, 0, 3, 0);
    assert.ok(model.right.wrist.position.distanceTo(idle) < .001, motion);
    assert.equal(model.drawn.visible, false, motion);
    assert.equal(model.packet.visible, false, motion);
  }
});

test('the deal reaches each spread slot and turns the prop near the overlay flip cue', () => {
  const model = createReaderModel();
  poseReader(model, 'DEAL', .45, 0, 5, 0);
  const back = model.drawn.quaternion.clone();
  assert.ok(model.drawn.visible);
  poseReader(model, 'DEAL', DEAL_REVEAL_MS / 1000, 0, 5, 0);
  assert.ok(model.drawn.visible);
  assert.ok(model.drawn.quaternion.angleTo(back) > .1);
  poseReader(model, 'DEAL', DEAL_MS * .00084, 0, 5, 0);
  const first = model.drawn.position.clone();
  assert.ok(model.drawn.quaternion.angleTo(back) > 2);
  poseReader(model, 'DEAL', DEAL_MS * .00084, 4, 5, 0);
  assert.ok(model.drawn.position.distanceTo(first) > .55);
  poseReader(model, 'DEAL', DEAL_MS * .00084, 0, 3, 0);
  assert.notDeepEqual(model.drawn.position.toArray(), first.toArray());
});
