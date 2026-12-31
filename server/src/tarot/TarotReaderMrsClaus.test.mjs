import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Matrix4, Quaternion, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createMrsClausReader } from '../../../src/tarot/TarotReaderMrsClaus.js';
import { settledCardPose } from '../../../src/tarot/TarotReaderChoreography.js';
import { poseReader, READER_MOTIONS } from '../../../src/tarot/TarotReaderMotion.js';
import { LUNA_CARD_SIZE } from '../../../src/tarot/TarotReaderSculpt.js';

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

test('the skinned index finger points at each narrated card, holding above the felt', async () => {
  const model = await loadRig();
  const { skeleton } = model.skin;
  const indexBase = skeleton.getBoneByName('LeftHand_Index_1');
  const indexEnd = skeleton.getBoneByName('LeftHand_Index_3');
  const middle = skeleton.getBoneByName('LeftHand_Middle_1');
  const rests = model.right.bones.slice(1).map(bone => bone.position.length() * bone.getWorldScale(new Vector3()).x);
  for (const count of [3, 5]) {
    for (let slot = 0; slot < count; slot++) {
      const { center, rotation } = settledCardPose(slot, count);
      for (const elapsed of [0, 1.2, 2.4, 3.6]) {
        poseReader(model, 'PRESENT', elapsed + .5, 0, count, elapsed, undefined, slot);
        model.root.updateMatrixWorld(true);
        const tip = indexEnd.localToWorld(new Vector3(.2, 2.1, -1.3));
        const ray = tip.clone().sub(indexBase.getWorldPosition(new Vector3())).normalize();
        assert.ok(tip.y - center.y > .06 && ray.y < -.35);
        const hit = tip.clone().addScaledVector(ray, (center.y - tip.y) / ray.y)
          .sub(center).applyQuaternion(rotation.clone().invert());
        assert.ok(Math.abs(hit.x) < LUNA_CARD_SIZE.halfWidth && Math.abs(hit.z) < LUNA_CARD_SIZE.halfLength,
          `spread ${count}, slot ${slot + 1}: ${hit.toArray()}`);
        assert.ok(middle.rotation.x < -.7 && Math.abs(indexBase.rotation.x) < .1);
        const joints = model.right.bones.map(bone => bone.getWorldPosition(new Vector3()));
        assert.ok(Math.abs(joints[0].distanceTo(joints[1]) - rests[0]) < 1e-6);
        assert.ok(Math.abs(joints[1].distanceTo(joints[2]) - rests[1]) < 1e-6);
      }
    }
  }
});

test('Mrs. Claus adds 30 weighted finger joints that deform the original mesh', async () => {
  const model = await loadRig();
  const { skeleton, geometry } = model.skin;
  assert.equal(skeleton.bones.length, 54);
  const indices = geometry.getAttribute('skinIndex'), weights = geometry.getAttribute('skinWeight');
  const weighted = new Set();
  let vertex = 0;
  for (let i = 0; i < indices.count; i++) {
    const target = indices.getX(i);
    if (target < 24 || weights.getX(i) < .2) continue;
    weighted.add(target);
    if (skeleton.bones[target].name === 'LeftHand_Thumb_3') vertex = i;
    assert.ok(Math.abs(weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i) - 1) < 1e-5);
  }
  assert.ok(weighted.size >= 28);
  assert.ok(vertex);
  poseReader(model, 'SHUFFLE', 1.1, 4, 5, 0);
  model.root.updateMatrixWorld(true);
  const before = model.skin.getVertexPosition(vertex, new Vector3());
  skeleton.getBoneByName('LeftHand_Thumb_3').rotation.x += .30;
  model.root.updateMatrixWorld(true);
  assert.ok(before.distanceTo(model.skin.getVertexPosition(vertex, new Vector3())) > .01);
});

test('Mrs. Claus animates separate blinks and Vietnamese mouth shapes', async () => {
  const model = await loadRig();
  assert.ok(model.skin.material.map);
  assert.deepEqual(Object.keys(model.skin.morphTargetDictionary),
    ['RelaxedSmile', 'JawOpen', 'LipRound', 'LipStretch', 'LipSeal', 'BlinkLeft', 'BlinkRight']);
  poseReader(model, 'GREET', .84, 0, 3, 0);
  const greeting = model.skin.morphTargetInfluences[0];
  assert.ok(model.skin.morphTargetInfluences[1] > .28);
  assert.ok(model.skin.morphTargetInfluences[2] > .33);
  poseReader(model, 'SHUFFLE', 1.55, 0, 3, 0);
  assert.ok(model.skin.morphTargetInfluences[0] > greeting + .35);
  assert.equal(model.skin.morphTargetInfluences[1], 0);
  assert.ok(model.shufflePapers.every(paper => paper.visible));
  poseReader(model, 'IDLE', 0, 0, 3, 2.67);
  const [left, right] = model.skin.morphTargetInfluences.slice(5);
  assert.ok(left > 0 && right > 0 && left !== right);
  poseReader(model, 'IDLE', 0, 0, 3, 2.71);
  assert.deepEqual(model.skin.morphTargetInfluences.slice(5), [1, 1]);
  poseReader(model, 'IDLE', 0, 0, 3, 2.85);
  assert.deepEqual(model.skin.morphTargetInfluences.slice(5), [0, 0]);
});

test('the table shuffle cuts, interleaves and squares the paper in three successive passes', async () => {
  const model = await loadRig();
  const sample = (progress) => {
    poseReader(model, 'SHUFFLE', progress * READER_MOTIONS.SHUFFLE.duration / 1000, 0, 3, 0);
    model.root.updateMatrixWorld(true);
    return model.shufflePapers.map((paper, id) => ({ id, position: paper.getWorldPosition(new Vector3()) }));
  };
  sample(0);
  assert.ok(model.deck.visible && model.shufflePapers.every(paper => !paper.visible));
  const orders = [];
  for (let pass = 0; pass < 3; pass++) {
    const time = (phase) => .185 + (.828 - .185) * (pass + phase) / 3;
    const separated = sample(time(.35));
    assert.equal(model.deck.visible, false);
    assert.ok(model.shufflePapers.every(paper => paper.visible));
    assert.equal(separated.filter(({ position }) => position.x < -.20).length, 6);
    assert.equal(separated.filter(({ position }) => position.x > .20).length, 6);
    const interleaving = sample(time(.55));
    assert.ok(interleaving.some(({ position }) => Math.abs(position.x) < .10));
    assert.ok(interleaving.some(({ position }) => Math.abs(position.x) > .20));
    const square = sample(time(.999));
    assert.ok(square.every(({ position }) => Math.abs(position.x) < .002 && position.y >= 1.143));
    orders.push(square.sort((a, b) => a.position.y - b.position.y).map(card => card.id).join(','));
  }
  assert.equal(new Set(orders).size, 3, 'Each pass mixes the packet left by the prior pass');
  assert.equal(orders[0], '0,6,1,7,2,8,3,9,4,10,5,11');
  sample(1);
  assert.ok(model.deck.visible && model.shufflePapers.every(paper => !paper.visible));
});

test('the held deck rests on the open palm during idle, greeting and closing', async () => {
  const model = await loadRig();
  const mesh = model.skin;
  const skinIndices = mesh.geometry.getAttribute('skinIndex');
  const hand = new Set(mesh.skeleton.bones.flatMap(({ name }, index) => name.startsWith('RightHand') ? [index] : []));
  const toDeck = new Matrix4();
  const point = new Vector3();
  for (const motion of ['IDLE', 'GREET', 'PRESENT', 'CLOSE']) {
    for (const phase of [0, .32, .55, .85]) {
      poseReader(model, motion, phase * READER_MOTIONS[motion].duration / 1000, 0, 3, phase);
      model.root.updateMatrixWorld(true);
      toDeck.copy(model.deck.matrixWorld).invert().multiply(mesh.matrixWorld);
      let closest = -Infinity;
      for (let i = 0; i < skinIndices.count; i += 13) {
        if (!hand.has(skinIndices.getX(i))) continue;
        mesh.getVertexPosition(i, point).applyMatrix4(toDeck);
        if (Math.abs(point.x) < LUNA_CARD_SIZE.halfWidth && Math.abs(point.z) < LUNA_CARD_SIZE.halfLength) {
          closest = Math.max(closest, point.y);
        }
      }
      assert.ok(closest >= -.020 && closest < .008, `${motion} at ${phase}: palm offset ${closest}`);
    }
  }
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
        if (frame === 224) slots.push(current.toArray());
        wasVisible = model.drawn.visible;
        previous.copy(current);
      }
      assert.equal(model.drawn.visible, false);
    }
    assert.equal(new Set(slots.map(([x, , z]) => `${x.toFixed(2)}, ${z.toFixed(2)}`)).size, count);
    assert.ok(slots.every(([, y]) => Math.abs(y - 1.147) < .008));
  }
});

test('the fifth card rests face down, then turns on the felt within fingertip reach', async () => {
  const model = await loadRig();
  const skin = model.skin;
  const indices = skin.geometry.getAttribute('skinIndex');
  const weights = skin.geometry.getAttribute('skinWeight');
  const pads = new Set(skin.skeleton.bones.flatMap((bone, i) => /^LeftHand_(Index|Thumb)_[23]$/.test(bone.name) ? [i] : []));
  const samples = [];
  for (let i = 0; i < indices.count; i += 7) {
    if (pads.has(indices.getX(i)) && weights.getX(i) > .3) samples.push(i);
  }
  assert.ok(samples.length > 80);
  const { halfWidth, halfLength } = LUNA_CARD_SIZE;
  const orientation = new Quaternion();
  const center = new Vector3();
  const point = new Vector3();
  const pivot = new Vector3();
  const fromSkin = new Matrix4();
  for (const t of [.684, .70, .74, .78, .82, .86, .90, .906]) {
    poseReader(model, 'DEAL', t * READER_MOTIONS.DEAL.duration / 1000, 4, 5, 0);
    model.root.updateMatrixWorld(true);
    model.drawn.getWorldQuaternion(orientation);
    model.drawn.getWorldPosition(center);
    point.set(-halfWidth, 0, 0).applyQuaternion(orientation).add(center);
    if (t === .684) {
      assert.ok(Math.abs(center.y - 1.147) < .002);
      pivot.copy(point);
    } else {
      assert.ok(pivot.distanceTo(point) < .002, 'The felt edge remains fixed during the turn');
    }
    fromSkin.copy(model.drawn.matrixWorld).invert().multiply(skin.matrixWorld);
    let closest = Infinity;
    for (const i of samples) {
      skin.getVertexPosition(i, point).applyMatrix4(fromSkin);
      closest = Math.min(closest, Math.hypot(Math.max(0, Math.abs(point.x) - halfWidth), point.y,
        Math.max(0, Math.abs(point.z) - halfLength)));
    }
    assert.ok(closest < .037, `The fingers guide the fifth card at ${t}; gap ${closest.toFixed(3)}`);
  }
  assert.ok(new Vector3(0, 1, 0).applyQuaternion(orientation).y < -.99);
});

test('the separate draw keeps the lifted card within the thumb and index grip', async () => {
  const model = await loadRig();
  const skin = model.skin;
  const indices = skin.geometry.getAttribute('skinIndex');
  const fingers = new Set(skin.skeleton.bones.flatMap(({ name }, index) =>
    /^LeftHand_(Index|Thumb)_[23]$/.test(name) ? [index] : []));
  const samples = [];
  for (let i = 0; i < indices.count; i += 8) if (fingers.has(indices.getX(i))) samples.push(i);
  const point = new Vector3();
  const toCard = new Matrix4();
  for (const progress of [.38, .48, .57, .68]) {
    poseReader(model, 'DRAW', progress * READER_MOTIONS.DRAW.duration / 1000, 0, 3, 0);
    model.root.updateMatrixWorld(true);
    toCard.copy(model.drawn.matrixWorld).invert().multiply(skin.matrixWorld);
    let closest = Infinity;
    for (const i of samples) {
      skin.getVertexPosition(i, point).applyMatrix4(toCard);
      closest = Math.min(closest, Math.hypot(Math.max(0, Math.abs(point.x) - LUNA_CARD_SIZE.halfWidth),
        point.y, Math.max(0, Math.abs(point.z) - LUNA_CARD_SIZE.halfLength)));
    }
    assert.ok(closest < .032, `Draw ${progress}: finger-to-card distance ${closest}`);
  }
});

test('the clothed torso, hands and thin card props clear each other at sampled frames', async () => {
  const model = await loadRig();
  const skin = model.skin;
  const positions = skin.geometry.getAttribute('position');
  const ids = skin.geometry.getAttribute('skinIndex');
  const weights = skin.geometry.getAttribute('skinWeight');
  const names = skin.skeleton.bones.map(bone => bone.name.split('_')[0]);
  const torso = new Map();
  const samples = [];
  const cell = (x, y) => Math.round(x / .02) + ',' + Math.round(y / .02);
  for (let i = 0; i < positions.count; i++) {
    const joint = names[ids.getX(i)];
    if (weights.getX(i) > .59 && ['Hips', 'Spine', 'Spine01', 'Spine02'].includes(joint)) {
      const id = cell(positions.getX(i), positions.getY(i));
      const range = torso.get(id) ?? [Infinity, -Infinity];
      const z = positions.getZ(i);
      range[0] = Math.min(range[0], z);
      range[1] = Math.max(range[1], z);
      torso.set(id, range);
    }
    if (i % 17 === 0 && /(?:Hand|ForeArm)$/.test(joint) && weights.getX(i) > .41) samples.push(i);
  }
  const avatar = model.bust.getObjectByName('Mrs_Claus_Costume');
  const toTorso = new Matrix4();
  const point = new Vector3();
  const profile = new Vector3();
  const props = [[model.deck, LUNA_CARD_SIZE.deck], [model.packet, LUNA_CARD_SIZE.packet], [model.drawn, LUNA_CARD_SIZE.drawn]];
  assert.ok(LUNA_CARD_SIZE.deck < .048 && LUNA_CARD_SIZE.drawn < .004);
  const motions = Object.keys(READER_MOTIONS).filter(name => name !== 'DEAL').map(name => [name, 0, 3]);
  for (const count of [3, 5]) {
    for (let index = 0; index < count; index++) {
      motions.push(['DEAL', index, count], ['PRESENT', index, count, index]);
    }
  }

  for (const [motion, index, count, readingSlot] of motions) {
    const frames = readingSlot === undefined ? 36 : 8;
    for (let frame = 0; frame <= frames; frame++) {
      const time = frame / frames * READER_MOTIONS[motion].duration / 1000;
      poseReader(model, motion, time, index, count, time, undefined, readingSlot);
      model.root.updateMatrixWorld(true);
      toTorso.copy(avatar.matrixWorld).invert().multiply(skin.matrixWorld);
      const cardTransforms = props.filter(([card]) => card.visible).map(([card, thickness]) =>
        [new Matrix4().copy(card.matrixWorld).invert().multiply(skin.matrixWorld), thickness, card.name]);
      for (const vertex of samples) {
        skin.getVertexPosition(vertex, point);
        profile.copy(point).applyMatrix4(toTorso);
        const chest = torso.get(cell(profile.x, profile.y));
        assert.ok(!chest || profile.z < chest[0] + .016 || profile.z > chest[1] - .016,
          `${motion} ${count}-card slot ${index + 1} frame ${frame}: ${skin.skeleton.bones[ids.getX(vertex)].name} reaches inside the torso`);
        for (const [transform, thickness, name] of cardTransforms) {
          profile.copy(point).applyMatrix4(transform);
          const depth = Math.min(profile.y, thickness - profile.y,
            LUNA_CARD_SIZE.halfWidth - Math.abs(profile.x), LUNA_CARD_SIZE.halfLength - Math.abs(profile.z));
          assert.ok(depth <= .004,
            `${motion} slot ${index + 1} frame ${frame}: ${skin.skeleton.bones[ids.getX(vertex)].name} intersects ${name} by ${depth.toFixed(3)}`);
        }
      }
    }
  }
});
