import { Float32BufferAttribute, MathUtils } from 'three';

const smooth = MathUtils.smoothstep;
const bell = (value, center, inner, outer) => 1 - smooth(Math.abs(value - center), inner, outer);
const LINES = {
  GREET: { text: 'Chào con, Luna đây.', words: ['Chào', 'con', 'Lu', 'na', 'đây'], times: [.18, .31, .50, .64, .77, .91] },
  PRESENT: { words: ['Mình', 'cùng', 'xem', 'bài', 'nhé'], times: [.14, .28, .43, .58, .74, .92] },
  CLOSE: { words: ['Hẹn', 'gặp', 'lại', 'con'], times: [.19, .36, .52, .69, .90] },
};
export const LUNA_GREETING = LINES.GREET.text;

export function lunaMouth(motion, progress) {
  const line = LINES[motion];
  if (!line) return { jaw: 0, round: 0, wide: 0, seal: 0 };
  const result = { jaw: 0, round: 0, wide: 0, seal: 0 };
  for (const [index, word] of line.words.entries()) {
    const start = line.times[index], end = line.times[index + 1];
    const shape = word.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    const vowel = smooth(progress, start - .028, start + .027) * (1 - smooth(progress, end - .050, end + .022));
    result.jaw += vowel * (shape.includes('a') ? .76 : .47);
    result.round += vowel * (/[ou]/.test(shape) ? .79 : .12);
    result.wide += vowel * (/[ei]/.test(shape) ? .69 : .12);
    if (/^[bmp]/.test(shape)) result.seal += bell(progress, start, .005, .039) * .85;
    if (/[mp]$/.test(shape)) result.seal += bell(progress, end - .029, .005, .040) * .8;
  }
  result.jaw = MathUtils.clamp(result.jaw * (1 - result.seal * .91), 0, 1);
  return result;
}

export function rigReaderFace(skin) {
  const geometry = skin.geometry;
  const points = geometry.getAttribute('position');
  const names = ['RelaxedSmile', 'JawOpen', 'LipRound', 'LipStretch', 'LipSeal', 'BlinkLeft', 'BlinkRight'];
  const targets = names.map(() => new Float32Array(points.count * 3));
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    if (z < .029 || Math.abs(x) > .095 || y < 1.285 || y > 1.437) continue;
    const offset = i * 3;
    const front = smooth(z, .029, .063);
    const side = Math.abs(x + .003);
    const corner = bell(side, .044, .003, .035) * bell(y, 1.353, .006, .045) * front;
    targets[0][offset] = -Math.sign(x) * .0025 * corner;
    targets[0][offset + 1] = -.009 * corner;
    targets[0][offset + 2] = -.0025 * corner;
    const mouth = bell(side, 0, .027, .066) * bell(y, 1.342, .012, .050) * front;
    const lowerLip = 1 - smooth(y, 1.339, 1.347);
    targets[1][offset + 1] = -.022 * mouth * lowerLip + .003 * mouth * (1 - lowerLip);
    targets[1][offset + 2] = -.004 * mouth * lowerLip;
    targets[2][offset] = -x * .37 * mouth;
    targets[2][offset + 1] = -(y - 1.342) * .24 * mouth;
    targets[2][offset + 2] = .011 * mouth;
    targets[3][offset] = x * .18 * mouth;
    targets[3][offset + 1] = .002 * mouth * smooth(side, .025, .051);
    targets[4][offset + 1] = (1.342 - y) * .54 * mouth;
    for (const [eye, eyeX] of [-.040, .042].entries()) {
      const lower = 1.405 + .002 * smooth(Math.abs(x - eyeX), .006, .019);
      const eyelid = bell(x, eyeX, .010, .027) * bell(y, 1.412, .010, .025) * front;
      const close = (lower - y) * eyelid;
      targets[5 + eye][offset + 1] = close * (y >= lower ? .94 : .37);
    }
  }
  geometry.morphAttributes.position = targets.map((values, index) => {
    const attribute = new Float32BufferAttribute(values, 3);
    attribute.name = names[index];
    return attribute;
  });
  geometry.morphTargetsRelative = true;
  skin.updateMorphTargets();
}
