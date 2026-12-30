import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  ARM_LENGTHS, CARD_SIZE, createReaderModel, DEAL_MS, DEAL_REVEAL_MS, makeReaderPortraitGeometry, poseReader, READER_MOTIONS,
} from '../../../src/tarot/TarotReaderModel.js';

test('Luna has weighted sleeves, finger joints and separate shuffle packets', () => {
  const model = createReaderModel();
  assert.ok(model.root.getObjectByName('Face')?.isMesh);
  for (const side of ['Left', 'Right']) {
    const sleeve = model.root.getObjectByName(side + '_Skinned_Sleeve');
    assert.ok(sleeve?.isSkinnedMesh && sleeve.geometry);
    assert.equal(sleeve.geometry.attributes.skinWeight?.count, sleeve.geometry.attributes.position.count);
    assert.ok(model.root.getObjectByName(side + '_Finger_0_Distal'));
  }
  poseReader(model, 'SHUFFLE', .84);
  assert.equal(model.packet.visible, true);
  assert.ok(model.deck.scale.y < 1);
  assert.ok(model.deck.position.distanceTo(model.left.wrist.position) < .17);
});

test('the scalp and loose locks use their authored hair colors, and the face deforms with the lips', () => {
  const model = createReaderModel();
  for (const name of ['Scalp_Salt_and_Pepper', 'Left_Fine_Lock_0', 'Swept_Right_0']) {
    const hair = model.root.getObjectByName(name);
    assert.ok(hair?.geometry && hair.material?.vertexColors);
    assert.equal(hair.geometry.attributes.color?.count, hair.geometry.attributes.position.count);
  }
  const face = model.root.getObjectByName('Face');
  const targets = face?.geometry?.morphAttributes?.position;
  assert.equal(targets?.length, 2);
  assert.ok(targets?.every(target => target.count === face?.geometry?.attributes.position.count));
});

test('the original portrait has textured triangles, facial depth and independent expression targets', async () => {
  const source = new URL('../../../public/assets/tarot/host/luna-portrait-mesh.json', import.meta.url);
  const data = JSON.parse(await readFile(source, 'utf8')) as Parameters<typeof makeReaderPortraitGeometry>[0];
  const geometry = makeReaderPortraitGeometry(data);
  try {
    const positions = geometry.getAttribute('position');
    assert.equal(geometry.getAttribute('uv').count, positions.count);
    const depth = Array.from({ length: positions.count }, (_, i) => positions.getZ(i));
    assert.ok(Math.max(...depth) - Math.min(...depth) > .14);
    const index = geometry.getIndex();
    assert.equal(index.count % 3, 0);
    for (let i = 0; i < index.count; i++) assert.ok(index.getX(i) < positions.count);
    assert.deepEqual(geometry.morphAttributes.position.map(pose => pose.name),
      ['WarmSmile', 'SoftOpen', 'BlinkLeft', 'BlinkRight', 'LookDown']);
    for (const target of geometry.morphAttributes.position) {
      assert.equal(target.count, positions.count);
      assert.ok(depth.some((_, i) => Math.abs(target.getY(i) - positions.getY(i)) > .003), target.name);
    }
  } finally {
    geometry.dispose();
  }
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

test('the weighted sleeve preserves upper and lower arm length through the farthest deals', () => {
  const model = createReaderModel();
  for (const count of [3, 5]) {
    for (let slot = 0; slot < count; slot++) {
      for (let frame = 0; frame <= 32; frame++) {
        poseReader(model, 'DEAL', frame / 32 * DEAL_MS / 1000, slot, count, frame / 24);
        const joints = model.right.joints;
        const upper = joints[0]!.position.distanceTo(joints[1]!.position);
        const lower = joints[4]!.position.distanceTo(joints[5]!.position);
        assert.ok(Math.abs(upper - .4 * ARM_LENGTHS.upper) < 1e-6);
        assert.ok(Math.abs(lower - .4 * ARM_LENGTHS.lower) < 1e-6);
        assert.ok(joints[5]!.position.distanceTo(model.right.wrist.position) < 1e-6);
      }
    }
  }
});

test('the visible card cores clear the hand meshes during pickup, carry and release', () => {
  const model = createReaderModel();
  const hands = [model.left.wrist, model.right.wrist];
  const parts: (typeof hands)[number][] = [];
  for (const hand of hands) {
    hand.traverse(node => { if (node.isMesh) parts.push(node); });
  }
  const point = model.right.wrist.position.clone();
  const cards = [[model.deck, CARD_SIZE.deck], [model.packet, CARD_SIZE.packet], [model.drawn, CARD_SIZE.drawn]] as const;
  for (const [motion, count, slot] of [
    ['SHUFFLE', 5, 0], ['DRAW', 5, 0], ['DEAL', 3, 0], ['DEAL', 5, 0], ['DEAL', 5, 4],
  ] as const) {
    const frames = 72;
    for (let frame = 0; frame <= frames; frame++) {
      poseReader(model, motion, READER_MOTIONS[motion].duration * frame / frames / 1000, slot, count, frame / 24);
      model.root.updateMatrixWorld(true);
      for (const [card, thickness] of cards) {
        if (!card.visible) continue;
        const inverse = card.matrixWorld.clone().invert();
        for (const part of parts) {
          const positions = part.geometry!.attributes.position;
          const toCard = inverse.clone().multiply(part.matrixWorld);
          for (let i = 0; i < positions.count; i++) {
            point.set(positions.getX(i), positions.getY(i), positions.getZ(i)).applyMatrix4(toCard);
            // Check the interior of the paper slab. Allow the pads to touch its surface.
            if (Math.abs(point.x) < CARD_SIZE.halfWidth - .005 &&
                Math.abs(point.z) < CARD_SIZE.halfLength - .005 &&
                point.y > .001 && point.y < thickness - .001) {
              assert.fail(`${motion} slot ${slot + 1} frame ${frame}: ${part.name} intersects ${card.name}`);
            }
          }
        }
      }
    }
  }
});

test('the mouth relaxes while focusing, smiles in greeting and opens when presenting', () => {
  const model = createReaderModel();
  function expression(motion: 'IDLE' | 'GREET' | 'SHUFFLE' | 'PRESENT', progress: number) {
    poseReader(model, motion, READER_MOTIONS[motion].duration * progress / 1000, 0, 3, 0);
    return [...model.mouth[0]!.morphTargetInfluences];
  }
  const rest = expression('IDLE', 0);
  const greeting = expression('GREET', .47);
  const focus = expression('SHUFFLE', .48);
  const present = expression('PRESENT', .47);
  assert.ok(greeting[0]! > rest[0]! + .5);
  assert.ok(focus[0]! < rest[0]!);
  assert.ok(present[1]! > rest[1]! + .5);
  assert.deepEqual(expression('GREET', 1), rest);
});
