import { Euler, Quaternion } from 'three';
import { vector } from './TarotReaderSculpt.js';

export const READER_MOTIONS = {
  IDLE: { label: 'Thở và chớp mắt', clip: 'Idle', duration: 4800 },
  GREET: { label: 'Chào người xem', clip: 'Greeting', duration: 1440 },
  SHUFFLE: { label: 'Xáo bài', clip: 'Shuffle', duration: 2340 },
  DRAW: { label: 'Rút bài', clip: 'Draw', duration: 1100 },
  DEAL: { label: 'Chia và lật bài', clip: 'DealAndReveal', duration: 1880 },
  PRESENT: { label: 'Giới thiệu trải bài', clip: 'Present', duration: 1640 },
  CLOSE: { label: 'Kết lượt', clip: 'Close', duration: 1520 },
};

// The overlay starts its card flip as Luna turns the prop over on the table.
export const DEAL_REVEAL_MS = 1160;
export const DEAL_MS = READER_MOTIONS.DEAL.duration;

const UP = vector(0, 1, 0);
const TURN = new Quaternion().setFromAxisAngle(vector(0, 0, 1), Math.PI);
const SHUFFLE_CYCLES = 2;
const clamp = value => Math.min(1, Math.max(0, value));
const ease = value => {
  const t = clamp(value);
  return t * t * t * (t * (6 * t - 15) + 10);
};
const at = (t, start, end) => ease((t - start) / (end - start));
const beat = (t, start, peak, end) => at(t, start, peak) * (1 - at(t, peak, end));
const rotation = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z));

function sleevePoint(shoulder, elbow, wrist, t) {
  // The path stays close to the upper and lower arm and rounds only the elbow.
  const upper = shoulder.clone().lerp(elbow, Math.min(1, t * 2));
  const lower = elbow.clone().lerp(wrist, Math.max(0, t * 2 - 1));
  if (t < .32) return upper;
  if (t > .68) return lower;
  const before = shoulder.clone().lerp(elbow, .64);
  const after = elbow.clone().lerp(wrist, .36);
  const mix = (t - .32) / .36;
  return before.lerp(elbow, mix).lerp(elbow.clone().lerp(after, mix), mix);
}

function poseArm(arm, shoulder, elbow, wrist, wristRotation, grip, fan) {
  arm.joints.forEach((joint, i) => {
    const t = i / (arm.joints.length - 1);
    joint.position.copy(sleevePoint(shoulder, elbow, wrist, t));
    const tangent = sleevePoint(shoulder, elbow, wrist, Math.min(1, t + .025))
      .sub(sleevePoint(shoulder, elbow, wrist, Math.max(0, t - .025))).normalize();
    joint.quaternion.setFromUnitVectors(UP, tangent);
  });
  arm.wrist.position.copy(wrist);
  arm.wrist.quaternion.copy(wristRotation);
  arm.fingers.forEach((finger, i) => {
    finger.base.rotation.set(-.08 - grip * (.49 + i * .07), finger.spread * (1 + fan), 0, 'YXZ');
    finger.tip.rotation.x = -.09 - grip * (.57 + i * .06);
  });
  arm.thumb.base.rotation.set(-.17 - grip * .28, arm.thumb.spread * (1 + fan * .45), 0, 'YXZ');
  arm.thumb.tip.rotation.x = grip * .50;
}

function inHand(x, y, z, wrist, orientation) {
  return vector(x, y, z).applyQuaternion(orientation).add(wrist);
}

function tableTarget(index, count) {
  if (count === 3) return vector((index - 1) * .45, 1.164, 1.37);
  if (index < 3) return vector((index - 1) * .49, 1.164, 1.25);
  return vector((index - 3.5) * .50, 1.164, 1.72);
}

export function poseReader(model, motion, seconds, index = 0, count = 3, idleSeconds = seconds) {
  const { body, head, eyes, locks, left, right, deck, packet, drawn } = model;
  const phase = idleSeconds * (Math.PI * 2 / 4.8);
  const t = clamp(seconds * 1000 / READER_MOTIONS[motion].duration);
  const breath = Math.sin(phase);
  const leftWrist = vector(-.368, 1.41 + .015 * breath, .68);
  const rightWrist = vector(.374, 1.378 + .012 * breath, .69);
  const rightRest = rightWrist.clone();
  const shoulder = vector(.405, 1.89, -.04);
  const leftElbow = vector(-.629, 1.49, .26);
  const rightElbow = vector(.629, 1.48, .25);
  const leftAngle = [-.05, .19, -.16];
  const rightAngle = [.09, -.05, .22];
  let lean = 0, tilt = .02 * Math.sin(phase * 2), nod = .03 * Math.sin(phase), gaze = 0;
  let leftGrip = .51, rightGrip = .19, fan = 0;

  packet.visible = false;
  drawn.visible = false;
  deck.scale.y = 1;
  if (motion === 'GREET' || motion === 'PRESENT' || motion === 'CLOSE') {
    const lift = beat(t, .03, .47, .98);
    if (motion === 'GREET') {
      rightWrist.lerp(vector(.62, 1.84, .51), lift);
      rightAngle[0] -= lift * (1.12 + .16 * Math.sin(t * Math.PI * 6));
      rightAngle[2] += lift * .40;
      tilt -= lift * .105;
    } else if (motion === 'PRESENT') {
      rightWrist.lerp(vector(.57, 1.51, 1.03), lift);
      rightAngle[2] -= lift * 1.23;
      rightAngle[0] -= lift * .27;
      nod += lift * .11;
    } else {
      rightWrist.lerp(vector(.085, 1.74, .56), lift);
      rightAngle[0] -= lift * .48;
      rightAngle[1] -= lift * .64;
      nod += lift * .24;
      lean += lift * .06;
    }
    fan = lift * .68;
    rightGrip -= .15 * lift;
  }

  if (motion === 'SHUFFLE') {
    const gather = at(t, .01, .20) * (1 - at(t, .77, .98));
    const split = beat(t, .18, .36, .53);
    const riffle = Math.sin(SHUFFLE_CYCLES * Math.PI * 2 * at(t, .38, .75)) * gather;
    leftWrist.lerp(vector(-.226 - .145 * split, 1.48 + .021 * riffle, .76), gather);
    rightWrist.lerp(vector(-.008 + .40 * split, 1.565 - .021 * riffle, .75), gather);
    rightWrist.lerp(leftWrist.clone().add(vector(.006, .079, .006)), beat(t, .12, .205, .29) + beat(t, .68, .77, .84));
    leftAngle[2] -= .23 * split + .12 * riffle;
    rightAngle[1] += gather * .25;
    rightAngle[2] += .28 * split - .13 * riffle;
    rightGrip += .48 * gather;
    lean += .045 * gather;
    nod += .22 * gather;
    gaze = -.40 * gather;
    packet.visible = t >= .19 && t < .79;
    deck.scale.y -= .42 * (at(t, .18, .25) - at(t, .74, .81));
  }

  if (motion === 'DRAW' || motion === 'DEAL') {
    const target = tableTarget(index, count);
    const reach = at(t, .02, .23);
    const lift = at(t, .21, .365);
    const travel = at(t, .32, .62);
    const turn = at(t, DEAL_REVEAL_MS / DEAL_MS - .10, .76);
    const release = at(t, .72, .98);
    const look = beat(t, .03, .42, .99);
    rightWrist.lerp(leftWrist.clone().add(vector(.02, .10, .0)), reach);
    rightWrist.y += .16 * lift;
    if (motion === 'DEAL') {
      rightWrist.lerp(target.clone().add(vector(.045, .034, -.20)), travel);
      rightWrist.y += .19 * Math.sin(Math.PI * travel);
      rightWrist.lerp(rightRest, release);
      rightAngle[1] += (.25 - target.x * .6) * travel * (1 - release);
      rightAngle[2] += 1.16 * turn * (1 - release);
      rightElbow.z += .22 * travel * (1 - release);
      gaze = look * (target.x * 1.1 * travel - .4 * (1 - travel));
    } else {
      rightWrist.lerp(vector(.24, 1.75, .86), at(t, .31, .57));
      rightWrist.lerp(leftWrist.clone().add(vector(.02, .10, 0)), at(t, .68, .86));
      rightWrist.lerp(rightRest, at(t, .86, .99));
      rightAngle[2] += .36 * look;
      gaze = -.38 * look;
    }
    rightGrip += .55 * at(t, .15, .28) * (1 - at(t, .70, .84));
    lean += .055 * look;
    nod += .20 * look;
    tilt -= gaze * .14;
    drawn.visible = t >= .225 && t < (motion === 'DEAL' ? .965 : .86);
  }

  const leftRotation = rotation(...leftAngle);
  const rightRotation = rotation(...rightAngle);
  poseArm(left, vector(-shoulder.x, shoulder.y, shoulder.z), leftElbow, leftWrist, leftRotation, leftGrip, 0);
  poseArm(right, shoulder, rightElbow, rightWrist, rightRotation, rightGrip, fan);
  deck.position.copy(inHand(0, .030, .121, leftWrist, leftRotation));
  deck.quaternion.copy(leftRotation);
  packet.position.copy(inHand(0, -.009, .126, rightWrist, rightRotation));
  packet.quaternion.copy(rightRotation);

  if (drawn.visible) {
    drawn.position.copy(inHand(0, -.013, .157, rightWrist, rightRotation));
    drawn.quaternion.copy(rightRotation);
    if (motion === 'DEAL') {
      const target = tableTarget(index, count);
      const turn = at(t, DEAL_REVEAL_MS / DEAL_MS - .10, .76);
      drawn.position.lerp(target, at(t, .56, .76));
      drawn.position.y += Math.sin(Math.PI * turn) * .075;
      const faceUp = rotation(0, .045 * (1 - index), 0).multiply(TURN);
      drawn.quaternion.slerp(faceUp, turn);
    }
  }

  body.rotation.set(lean - .022 + .010 * breath, gaze * .055, tilt * .24);
  body.position.y = 1.32 + .012 * breath;
  head.rotation.set(nod, .11 * gaze + .052 * Math.sin(phase), tilt);
  const blink = beat((idleSeconds % 4.8) / 4.8, .829, .852, .882);
  for (const { eye, gaze: pupil } of eyes) {
    eye.scale.y = 1 - .94 * blink;
    pupil.position.x = gaze * .021 + .007 * Math.sin(phase);
    pupil.position.y = .010 - nod * .072;
    pupil.position.z = .038 - Math.abs(pupil.position.x) * .13;
  }
  for (const { lock, earring, side } of locks) {
    lock.rotation.z = -.32 * tilt + side * .016 * Math.sin(phase - .5);
    earring.rotation.z = -.62 * tilt + side * .07 * Math.sin(phase - .8);
    earring.rotation.x = .24 * nod + .032 * Math.cos(phase);
  }
}
