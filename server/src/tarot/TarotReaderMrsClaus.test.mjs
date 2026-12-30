import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createMrsClausReader } from '../../../src/tarot/TarotReaderMrsClaus.js';
import { poseReader, READER_MOTIONS } from '../../../src/tarot/TarotReaderMotion.js';

async function loadRig() {
  const file = new URL('../../../public/assets/tarot/host/luna-mrs-claus.glb', import.meta.url);
  const data = await readFile(file);
  // Test the shipped mesh and joint transforms without needing a browser image decoder.
  const loader = new GLTFLoader().register(() => ({
    name: 'test-texture', loadTexture: () => Promise.resolve(new Texture()),
  }));
  const { scene } = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
  return createMrsClausReader(scene);
}

test('Mrs. Claus retains her source skeleton and reacts with a softer smile while focusing', async () => {
  const model = await loadRig();
  assert.equal(model.skin.skeleton.bones.length, 24);
  assert.ok(model.skin.material.map);
  assert.equal(model.skin.morphTargetDictionary.RelaxedSmile, 0);
  poseReader(model, 'GREET', .65, 0, 3, 0);
  const greeting = model.skin.morphTargetInfluences[0];
  poseReader(model, 'SHUFFLE', .9, 0, 3, 0);
  assert.ok(model.skin.morphTargetInfluences[0] > greeting + .35);
  assert.equal(model.packet.visible, true);
});

test('Mrs. Claus deals to all slots without stretching a sleeve or jumping at release', async () => {
  const model = await loadRig();
  const elbows = [model.left.bones, model.right.bones];
  const [start, end, current, previous] = Array.from({ length: 4 }, () => new Vector3());
  const distance = (a, b) => a.getWorldPosition(start).distanceTo(b.getWorldPosition(end));
  const lengths = elbows.map(([shoulder, elbow, wrist]) => [distance(shoulder, elbow), distance(elbow, wrist)]);
  for (const count of [3, 5]) {
    const slots = [];
    for (let slot = 0; slot < count; slot++) {
      let wasVisible = false;
      for (let frame = 0; frame <= 240; frame++) {
        poseReader(model, 'DEAL', frame / 240 * READER_MOTIONS.DEAL.duration / 1000, slot, count, 0);
        for (const [index, [shoulder, elbow, wrist]] of elbows.entries()) {
          assert.ok(Math.abs(distance(shoulder, elbow) - lengths[index][0]) < 1e-6);
          assert.ok(Math.abs(distance(elbow, wrist) - lengths[index][1]) < 1e-6);
        }
        model.drawn.getWorldPosition(current);
        if (wasVisible && model.drawn.visible) {
          assert.ok(current.distanceTo(previous) < .075, `spread ${count}, slot ${slot + 1}, frame ${frame}`);
        }
        if (frame === 208) slots.push(current.toArray());
        wasVisible = model.drawn.visible;
        previous.copy(current);
      }
      assert.equal(model.drawn.visible, false);
    }
    assert.equal(new Set(slots.map(([x, , z]) => `${x.toFixed(2)}, ${z.toFixed(2)}`)).size, count);
    assert.ok(slots.every(([, y]) => Math.abs(y - 1.152) < .008));
  }
});
