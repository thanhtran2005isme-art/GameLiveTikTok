import { Euler, Quaternion } from 'three';
import { ARM_LENGTHS, CARD_SIZE, vector } from './TarotReaderSculpt.js';

export const READER_MOTIONS = {
  IDLE: { label: 'Chờ lượt', clip: 'Idle', duration: 4800 },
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
const TABLE_SURFACE = 1.142;
const PINCH_TOP = -.038;
const PINCH_EDGE = .155;
const SCULPTED_GRIP = {
  deckHeight: .041, deckForward: .121, edgeHeight: PINCH_TOP, edgeForward: PINCH_EDGE, pickupOverhang: .145,
  liftStart: .738, liftEnd: .826, liftHeight: .15,
};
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

export function solveElbow(shoulder, wrist, side, { upper, lower } = ARM_LENGTHS) {
  const direction = wrist.clone().sub(shoulder);
  const reach = direction.length();
  direction.multiplyScalar(1 / Math.max(reach, .001));
  const distance = Math.min(upper + lower - .025, Math.max(.13, reach));
  wrist.copy(shoulder).addScaledVector(direction, distance);
  const along = (upper ** 2 + distance ** 2 - lower ** 2) / (2 * distance);
  // Keep the elbow outside the chest, using the same bend direction across the table.
  const pole = vector(side * .71, -.95, -.36);
  pole.addScaledVector(direction, -pole.dot(direction)).normalize();
  return shoulder.clone().addScaledVector(direction, along)
    .addScaledVector(pole, Math.sqrt(upper ** 2 - along ** 2));
}

function poseArm(arm, side, shoulder, wrist, wristRotation, grip, fan, pinch = 0, thickness = 0, twist = 0) {
  if (arm.pose) {
    arm.pose(wrist, wristRotation, twist);
    return;
  }
  const elbow = solveElbow(shoulder, wrist, side);
  arm.joints.forEach((joint, i) => {
    const t = i / (arm.joints.length - 1);
    joint.position.copy(sleevePoint(shoulder, elbow, wrist, t));
    const tangent = sleevePoint(shoulder, elbow, wrist, Math.min(1, t + .025))
      .sub(sleevePoint(shoulder, elbow, wrist, Math.max(0, t - .025))).normalize();
    joint.quaternion.setFromUnitVectors(UP, tangent);
    joint.quaternion.multiply(new Quaternion().setFromAxisAngle(UP, twist * at(t, .46, 1)));
  });
  arm.wrist.position.copy(wrist);
  arm.wrist.quaternion.copy(wristRotation);
  arm.fingers.forEach(({ base, tip, spread }, i) => {
    const curl = -.08 - grip * (.17 + i * .03);
    const pinchCurl = .12 + .015 * Math.abs(i - 1);
    base.rotation.set(curl + (pinchCurl - curl) * pinch, spread * (1 + fan * (1 - pinch)), 0, 'YXZ');
    tip.rotation.x = -.09 - grip * .17 + (.07 + .09 + grip * .17) * pinch;
  });
  // Index and middle fingers bear down on the corner. The thumb meets the underside.
  const { base, tip, spread } = arm.thumb;
  base.position.y = -.012 + (PINCH_TOP - thickness - .032 + .012) * pinch;
  base.position.z = .047 + .038 * pinch;
  base.rotation.set(-.10 * (1 - pinch) - .06 * pinch,
    spread * (1 + fan * .45) * (1 - pinch) + .22 * pinch, 0, 'YXZ');
  tip.rotation.x = .10 * grip * (1 - pinch) - .06 * pinch;
}

function inHand(x, y, z, wrist, orientation) {
  return vector(x, y, z).applyQuaternion(orientation).add(wrist);
}

function gripOffset(thickness, grip) {
  return vector(0, grip.edgeHeight - thickness, CARD_SIZE.halfLength + grip.edgeForward);
}

function wristForCard(center, orientation, thickness, grip) {
  return center.clone().sub(gripOffset(thickness, grip).applyQuaternion(orientation));
}

function tableTarget(index, count) {
  if (count === 3) return vector((index - 1) * .45, TABLE_SURFACE, 1.09);
  if (index < 3) return vector((index - 1) * .49, TABLE_SURFACE, .92);
  return vector((index - 3.5) * .50, TABLE_SURFACE, 1.43);
}

function aboveTable(center, orientation) {
  // Keep the lower edge of the rotating card above the felt, including during the flip.
  const side = vector(1, 0, 0).applyQuaternion(orientation);
  const end = vector(0, 0, 1).applyQuaternion(orientation);
  const normal = UP.clone().applyQuaternion(orientation);
  const depth = CARD_SIZE.halfWidth * Math.abs(side.y) + CARD_SIZE.halfLength * Math.abs(end.y)
    + CARD_SIZE.drawn * Math.max(0, -normal.y);
  center.y = Math.max(center.y, TABLE_SURFACE + depth + .003);
  return center;
}

export function poseReader(model, motion, seconds, index = 0, count = 3, idleSeconds = seconds) {
  const { body, bust, head, photoFace, eyes, expressions, locks, left, right, deck, packet, drawn } = model;
  const grip = model.grip ?? SCULPTED_GRIP;
  const phase = idleSeconds * (Math.PI * 2 / 4.8);
  const t = clamp(seconds * 1000 / READER_MOTIONS[motion].duration);
  const breath = Math.sin(phase) + .16 * Math.sin(2 * phase + .4);
  const settle = Math.sin(phase * 2 - .46);
  const leftWrist = vector(-.368, 1.41 + .015 * breath, .68);
  const rightRest = vector(.374, 1.378 + .012 * breath, .69);
  const rightWrist = rightRest.clone();
  const shoulder = vector(.405, 1.89, -.04);
  const leftAngle = [-.05, -.48, -.12];
  const rightAngle = [.09, -.05, .22];
  let lean = 0, tilt = .012 * settle, nod = .016 * Math.sin(phase - .39), gaze = 0;
  let rightGrip = .18, fan = 0, forearmTwist = 0;
  let smile = .12 + .07 * breath, open = .045, browRaise = 0, focus = 0;
  let shuffle = 0, split = 0, riffle = 0;
  const dealing = motion === 'DEAL';
  const drawing = motion === 'DRAW' || dealing;
  const care = drawing ? beat(t, .03, .43, .99) : 0;
  const reachOverTable = dealing ? at(t, .31, .54) * (1 - at(t, .73, .99)) : 0;

  packet.visible = false;
  drawn.visible = false;
  deck.scale.y = 1;
  if (motion === 'GREET' || motion === 'PRESENT' || motion === 'CLOSE') {
    const lift = beat(t, .03, .47, .98);
    if (motion === 'GREET') {
      const acknowledge = beat(t, .015, .24, .74);
      const wave = beat(t, .27, .48, .77) * Math.sin((t - .27) * 14);
      const arm = at(t, .085, .40) * (1 - at(t, .57, .98));
      rightWrist.lerp(vector(.585, 1.765, .56), arm);
      rightAngle[0] -= arm * 1.05 + wave * .09;
      rightAngle[2] += .33 * arm + .16 * wave;
      forearmTwist = .31 * arm;
      nod += .046 * acknowledge;
      tilt -= .059 * acknowledge;
      smile += .74 * beat(t, .04, .43, .97);
      browRaise += .020 * acknowledge;
    } else if (motion === 'PRESENT') {
      rightWrist.lerp(vector(.57, 1.51, 1.03), lift);
      rightAngle[2] -= lift * 1.23;
      forearmTwist = -.67 * lift;
      rightAngle[0] -= lift * .27;
      nod += lift * .11;
      smile += .36 * lift;
      open += .68 * lift;
      browRaise += .023 * lift;
    } else {
      rightWrist.lerp(vector(.085, 1.74, .56), lift);
      rightAngle[0] -= lift * .48;
      rightAngle[1] -= lift * .64;
      nod += lift * .24;
      lean += lift * .06;
      smile += .58 * lift;
    }
    fan = lift * .68;
    rightGrip -= .15 * lift;
  }

  if (motion === 'SHUFFLE') {
    shuffle = at(t, .01, .20) * (1 - at(t, .77, .98));
    split = beat(t, .20, .38, .66);
    riffle = beat(t, .34, .45, .54) - .62 * beat(t, .52, .60, .73);
    leftWrist.lerp(vector(-.226 - .145 * split, 1.48 + .021 * riffle, .76), shuffle);
    leftAngle[2] -= .17 * split + .09 * riffle;
    lean += .045 * shuffle;
    nod += .155 * beat(t, .005, .30, .95);
    gaze = -.68 * beat(t, .005, .22, .62) + .29 * beat(t, .35, .59, .93);
    focus = .78 * shuffle;
    packet.visible = t >= .12 && t < .91;
    deck.scale.y -= packet.visible ? CARD_SIZE.packet / CARD_SIZE.deck : 0;
  }

  if (drawing) {
    const target = tableTarget(index, count);
    lean += .045 * care + .29 * reachOverTable;
    nod += .131 * beat(t, .005, .26, .89) + .063 * beat(t, .43, .65, .94);
    gaze = -.70 * beat(t, .01, .25, .51) + target.x * 1.9 * beat(t, .32, .63, .96);
    tilt -= gaze * .10;
    focus = care;
    leftWrist.lerp(vector(-.68, 1.78, .40), reachOverTable);
    drawn.visible = t >= .12 && t < (dealing ? .965 : .94);
    deck.scale.y -= t >= .12 && (dealing || drawn.visible) ? CARD_SIZE.drawn / CARD_SIZE.deck : 0;
  }

  body.rotation.set(lean - .022 + .010 * breath, gaze * .055, tilt * .24);
  body.position.y = 1.32 + .012 * breath;
  const leftRotation = rotation(...leftAngle);
  poseArm(left, -1, vector(-shoulder.x, shoulder.y, shoulder.z), leftWrist, leftRotation, .08, 0);
  deck.position.copy(inHand(0, grip.deckHeight, grip.deckForward, leftWrist, leftRotation));
  deck.quaternion.copy(leftRotation);

  let rightRotation = rotation(...rightAngle);
  let pinch = 0, thickness = 0, carried = false, handoff = 0, heldCard = null, propCenter = null, propRotation = null;
  if (motion === 'SHUFFLE' || drawing) {
    const shuffling = motion === 'SHUFFLE';
    heldCard = shuffling ? packet : drawn;
    thickness = shuffling ? CARD_SIZE.packet : CARD_SIZE.drawn;
    const releaseAt = shuffling ? .80 : .84;
    const slide = at(t, .12, .23) * (dealing ? 1 : 1 - at(t, releaseAt, releaseAt + .10));
    const pickup = inHand(0, CARD_SIZE.deck - thickness, -grip.pickupOverhang, deck.position, leftRotation);
    const restingCard = inHand(0, CARD_SIZE.deck - thickness, -grip.pickupOverhang * slide, deck.position, leftRotation);
    const pickupWrist = wristForCard(pickup, leftRotation, thickness, grip);
    const drop = at(t, .115, .217);
    const advance = at(t, .207, .26);
    const approachWrist = pickupWrist.clone()
      .addScaledVector(vector(0, 0, -.115).applyQuaternion(leftRotation), 1 - advance)
      .addScaledVector(UP, .15 * (1 - drop));
    pinch = at(t, .09, .20);
    rightWrist.lerp(approachWrist, at(t, .025, .13));
    rightRotation.slerp(leftRotation, at(t, .05, .24));
    propCenter = restingCard;
    propRotation = leftRotation;

    if (shuffling) {
      const apart = at(t, .26, .40) * (1 - at(t, .62, releaseAt));
      const center = pickup.clone().lerp(vector(.22 + .12 * split, 1.57 + .022 * riffle, 1.01), apart);
      const cardRotation = leftRotation.clone().slerp(rotation(.01, .19, .18 - .11 * riffle), apart);
      if (t >= .26 && t < releaseAt) {
        rightWrist.copy(wristForCard(center, cardRotation, thickness, grip));
        rightRotation.copy(cardRotation);
        carried = true;
      }
    }

    if (drawing) {
      const lift = at(t, .26, .42);
      const returnToDeck = dealing ? 0 : at(t, .63, releaseAt);
      const center = pickup.clone().lerp(vector(.22, 1.79, .94), lift).lerp(pickup, returnToDeck);
      let cardRotation = leftRotation.clone().slerp(rotation(.13, -.18, .30), lift * (1 - returnToDeck));
      if (dealing) {
        const travel = at(t, .37, .77);
        const turn = at(t, DEAL_REVEAL_MS / DEAL_MS - .09, .78);
        const target = tableTarget(index, count);
        const faceUp = rotation(0, -.07 * (index - (count - 1) / 2), 0).multiply(TURN);
        const cardWorldRotation = body.quaternion.clone().multiply(cardRotation).slerp(faceUp, turn);
        const worldCenter = bust.localToWorld(center.clone()).lerp(target, travel);
        worldCenter.y += .14 * Math.sin(Math.PI * travel);
        aboveTable(worldCenter, cardWorldRotation);
        center.copy(bust.worldToLocal(worldCenter));
        cardRotation = body.quaternion.clone().invert().multiply(cardWorldRotation);
        const pullAway = at(t, .701, .765);
        const recover = at(t, .774, .99);
        const handRotation = cardRotation.clone();
        const retreat = vector(0, 0, -.17 * pullAway).applyQuaternion(cardRotation);
        if (grip.releaseBeforeTurn) {
          // Guide the outer edge into the turn, then lift clear while the card settles.
          // Following the entire turn would drive the imported wrist below the tabletop.
          handoff = at(t, .51, .70);
          handRotation.slerp(rotation(...rightAngle), handoff);
          retreat.addScaledVector(vector(0, .18, 0).applyQuaternion(body.quaternion.clone().invert()), handoff * (1 - recover));
        }
        retreat.addScaledVector(vector(0, grip.liftHeight, 0).applyQuaternion(body.quaternion.clone().invert()),
          at(t, grip.liftStart, grip.liftEnd));
        if (t >= .26) {
          rightWrist.copy(wristForCard(center, handRotation, thickness, grip)).add(retreat).lerp(rightRest, recover);
          rightRotation.copy(handRotation).slerp(rotation(...rightAngle), recover);
          forearmTwist = 1.32 * turn * (1 - recover);
          pinch *= 1 - at(t, .732, .805);
          carried = t < .701;
        }
        propCenter = t >= .26 ? center : restingCard;
        propRotation = t >= .26 ? cardRotation : leftRotation;
      } else if (t >= .26 && t < releaseAt) {
        rightWrist.copy(wristForCard(center, cardRotation, thickness, grip));
        rightRotation.copy(cardRotation);
        carried = true;
      }
    }

    if (!dealing && t >= releaseAt) {
      const retreat = at(t, releaseAt, releaseAt + .055);
      const lift = at(t, releaseAt + .040, releaseAt + .10);
      const rest = at(t, releaseAt + .055, .995);
      // Withdraw along the overhanging edge before relaxing the pinch.
      rightWrist.copy(pickupWrist).addScaledVector(vector(0, 0, -.125).applyQuaternion(leftRotation), retreat)
        .addScaledVector(vector(0, .09, 0), lift).lerp(rightRest, rest);
      rightRotation.copy(leftRotation).slerp(rotation(...rightAngle), rest);
      pinch *= 1 - at(t, releaseAt + .048, releaseAt + .10);
    }
  }

  poseArm(right, 1, shoulder, rightWrist, rightRotation, rightGrip, fan, pinch, thickness, forearmTwist);
  if (heldCard?.visible) {
    heldCard.position.copy(propCenter);
    heldCard.quaternion.copy(propRotation);
    if (carried) {
      const contact = gripOffset(thickness, grip).applyQuaternion(rightRotation).add(rightWrist);
      heldCard.position.lerp(contact, 1 - handoff);
      heldCard.quaternion.slerp(rightRotation, 1 - handoff);
    }
  }

  const pitch = nod - (photoFace || model.poseHead ? .44 * lean : 0);
  const yaw = .105 * gaze + .032 * Math.sin(phase - .3);
  if (model.poseHead) model.poseHead(pitch, yaw, tilt);
  else head.rotation.set(pitch, yaw, tilt);
  const blinkTime = (idleSeconds % 4.8) / 4.8;
  smile *= 1 - .80 * focus;
  open *= 1 - .77 * focus;
  model.poseFace?.(smile, focus);
  for (const mesh of expressions) {
    mesh.morphTargetInfluences[0] = smile;
    mesh.morphTargetInfluences[1] = open;
  }
  const blinkAt = lag => beat(blinkTime + lag, .797, .814, .847)
    + .63 * beat(blinkTime + lag, .871, .887, .916);
  if (photoFace) {
    photoFace.morphTargetInfluences[2] = blinkAt(-.0017);
    photoFace.morphTargetInfluences[3] = blinkAt(.0017);
    photoFace.morphTargetInfluences[4] = focus * .82;
  }
  for (const { eye, gaze: pupil, brow, side } of eyes) {
    const blink = blinkAt(side * .0017);
    eye.scale.y = (1 - .94 * blink) * (1 - .16 * focus - .10 * smile);
    brow.position.y = browRaise * (1 + side * .20) - focus * (.008 - side * .004);
    brow.position.z = .003 * focus;
    pupil.position.x = gaze * .014 + .004 * Math.sin(phase + .15 * settle);
    pupil.position.y = .004 - nod * .048 - .004 * focus;
    pupil.position.z = .022 - Math.abs(pupil.position.x) * .13;
  }
  for (const { lock, earring, side } of locks) {
    lock.rotation.z = -.32 * tilt + side * .016 * Math.sin(phase - .5);
    earring.rotation.z = -.62 * tilt + side * .07 * Math.sin(phase - .8);
    earring.rotation.x = .24 * nod + .032 * Math.cos(phase);
  }
}
