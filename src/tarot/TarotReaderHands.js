import { Bone, MathUtils, Matrix4, Skeleton, Vector3 } from 'three';

// Landmarks measured on the source hands in wrist-local centimeters. Positive X is toward the thumb.
const DIGITS = [
  ['Thumb', [[2.8, 8.0, 2.4], [4.0, 11.4, 3.2], [4.4, 14.3, 3.2], [4.7, 16.3, 3.3]]],
  ['Index', [[1.1, 12.5, 2.0], [1.9, 16.9, 1.8], [2.2, 19.0, .8], [2.4, 21.1, -.5]]],
  ['Middle', [[-.7, 12.5, .9], [.1, 17.3, .0], [1.0, 19.7, -1.5], [1.5, 21.5, -2.1]]],
  ['Ring', [[-2.1, 12.0, -.5], [-1.4, 16.7, -1.9], [-.65, 19.2, -2.9], [.2, 21.2, -3.2]]],
  ['Little', [[-3.2, 11.3, -1.7], [-2.9, 14.8, -2.8], [-2.2, 16.8, -3.4], [-1.6, 18.4, -3.5]]],
];

export function rigReaderHands(skin, hands) {
  const source = skin.skeleton;
  const bones = [...source.bones];
  const inverses = [...source.boneInverses];
  const rigs = hands.map(hand => {
    const sign = hand.name === 'LeftHand' ? 1 : -1;
    const sourceIndex = bones.indexOf(hand);
    const bindToHand = inverses[sourceIndex].clone().multiply(skin.bindMatrix);
    const digits = DIGITS.map(([name, landmarks]) => {
      const points = landmarks.map(([x, y, z]) => new Vector3(sign * x, y, z));
      const joints = points.slice(0, 3).map((point, index) => {
        const joint = new Bone();
        joint.name = hand.name + '_' + name + '_' + (index + 1);
        joint.position.copy(point);
        if (index) joint.position.sub(points[index - 1]);
        bones.push(joint);
        inverses.push(new Matrix4().makeTranslation(-point.x, -point.y, -point.z).multiply(inverses[sourceIndex]));
        return { joint, index: bones.length - 1 };
      });
      hand.add(joints[0].joint);
      joints[0].joint.add(joints[1].joint);
      joints[1].joint.add(joints[2].joint);
      const segments = points.slice(0, 3).map((point, index) => points[index + 1].clone().sub(point));
      return { points, segments, joints };
    });
    return { hand, sign, sourceIndex, bindToHand, digits };
  });

  const geometry = skin.geometry;
  const positions = geometry.getAttribute('position');
  const indices = geometry.getAttribute('skinIndex');
  const weights = geometry.getAttribute('skinWeight');
  const point = new Vector3(), relative = new Vector3();
  for (let vertex = 0; vertex < positions.count; vertex++) {
    const handRig = rigs.find(({ sourceIndex }) => [0, 1, 2, 3].some(slot =>
      indices.getComponent(vertex, slot) === sourceIndex && weights.getComponent(vertex, slot) > .10));
    if (!handRig) continue;
    point.fromBufferAttribute(positions, vertex).applyMatrix4(handRig.bindToHand);
    if (point.y < 8) continue;
    const influence = [];
    for (const digit of handRig.digits) {
      let distance = Infinity, along = 0;
      for (const [index, segment] of digit.segments.entries()) {
        relative.subVectors(point, digit.points[index]);
        const t = MathUtils.clamp(relative.dot(segment) / segment.lengthSq(), 0, 1);
        const gap = relative.addScaledVector(segment, -t).lengthSq();
        if (gap < distance) {
          distance = gap;
          along = index + t;
        }
      }
      influence.push({ digit, distance, along });
    }
    influence.sort((a, b) => a.distance - b.distance);
    const primary = influence[0];
    const mix = MathUtils.smoothstep(point.y, primary.digit.points[0].y - 1, primary.digit.points[0].y + 2.8);
    if (mix < .01) continue;
    const original = [0, 1, 2, 3].map(i => [indices.getComponent(vertex, i), weights.getComponent(vertex, i)]);
    const handWeight = original.find(([index]) => index === handRig.sourceIndex)[1];
    const updated = original.map(([index, weight]) => [index, index === handRig.sourceIndex ? weight * (1 - mix) : weight]);
    const neighbor = influence[1];
    const blend = .46 * (1 - MathUtils.smoothstep(neighbor.distance - primary.distance, .15, 4.6));
    for (const [{ digit, along }, amount] of [[primary, 1 - blend], [neighbor, blend]]) {
      const joint = Math.min(2, Math.max(0, along - .45));
      const first = Math.floor(joint);
      const rest = joint - first;
      const weight = handWeight * mix * amount;
      updated.push([digit.joints[first].index, weight * (1 - rest)]);
      if (rest) updated.push([digit.joints[first + 1].index, weight * rest]);
    }
    const strongest = updated.sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = strongest.reduce((total, entry) => total + entry[1], 0);
    indices.setXYZW(vertex, ...strongest.map(entry => entry[0]));
    weights.setXYZW(vertex, ...strongest.map(entry => entry[1] / sum));
  }
  skin.bind(new Skeleton(bones, inverses), skin.bindMatrix);

  return rigs.map(({ digits, sign }) => ({
    bones: digits.flatMap(digit => digit.joints.map(({ joint }) => joint)),
    pose(grip, fan, pinch, pointing) {
      const [thumb, ...fingers] = digits;
      for (const [i, { joints }] of fingers.entries()) {
        const restingCurl = grip * (.21 + i * .025) - pinch * (i < 2 ? .055 : .22);
        const curl = pointing ? (i === 0 ? -.035 : .82 + i * .065) : restingCurl;
        const spread = (i - 1) * fan * .035 + Math.max(0, i - 1) * pinch * .11;
        joints[0].joint.rotation.set(-curl + fan * .10, 0, sign * spread);
        joints[1].joint.rotation.x = -curl * .70;
        joints[2].joint.rotation.x = -curl * .44;
      }
      thumb.joints[0].joint.rotation.set(pointing ? -.29 : -.45 * pinch - .10 * grip,
        sign * (pointing ? .24 : .21 * pinch), sign * .14 * pinch);
      thumb.joints[1].joint.rotation.x = pointing ? -.34 : -.39 * pinch;
      thumb.joints[2].joint.rotation.x = -.17 * pinch;
    },
  }));
}
