import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { LUNA_CARD_SIZE as cards } from './TarotReaderSculpt.js';
import { lunaMouth } from './TarotReaderFace.js';
import { poseTableShuffle } from './TarotReaderShuffle.js';

const UP = new Vector3(0, 1, 0);
const TABLE = 1.142;
const CARD_HINGE = new Vector3(0, 0, 1);
const FINGERTIP = new Vector3(-.026, -.037, .326);
const TURN_PAD = new Vector3(-.036, -.022, .357);
const POINT_TIP = new Vector3(-.043, .008, .385);
const q = (pitch, yaw, roll) => new Quaternion().setFromEuler(new Euler(pitch, yaw, roll));
const v = (x, y, z) => new Vector3(x, y, z);
const ease = (t, a, b) => MathUtils.smootherstep(t, a, b);
const lift = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));

function gripPosition(card, cardTurn, handTurn, thickness, padClearance = .034) {
  const cardNormal = UP.clone().applyQuaternion(cardTurn);
  const direction = v(0, 0, 1).applyQuaternion(handTurn).projectOnPlane(cardNormal).normalize();
  const local = direction.clone().applyQuaternion(cardTurn.clone().invert());
  const edge = Math.min(cards.halfWidth / Math.abs(local.x), cards.halfLength / Math.abs(local.z));
  // The index and thumb take a corner. The relaxed fingers pass outside the right-hand edge.
  const contact = v(Math.min(cards.halfWidth - .010, -.98 * edge * local.x + .077),
    thickness + padClearance, -.98 * edge * local.z);
  return card.clone().add(contact.applyQuaternion(cardTurn))
    .sub(FINGERTIP.clone().applyQuaternion(handTurn));
}

function tableSlot(index, count) {
  const slot = MathUtils.clamp(index, 0, count - 1);
  if (count === 3) return v((slot - 1) * .45, TABLE, 1.10);
  if (slot < 3) return v((slot - 1) * .48, TABLE, 1.006);
  return v((slot - 3.5) * .50, TABLE, 1.42);
}

function turnContact(center, cardTurn, edgeDepth, press, crossBody) {
  const edge = MathUtils.lerp(cards.halfWidth - .009, crossBody ? -.095 : .052, press);
  return center.clone().add(v(edge, 0, edgeDepth).applyQuaternion(cardTurn)).addScaledVector(UP, .012);
}

function hingedCard(pivot, yaw, angle) {
  const rotation = yaw.clone().multiply(new Quaternion().setFromAxisAngle(CARD_HINGE, angle));
  return { rotation, center: pivot.clone().add(v(cards.halfWidth, 0, 0).applyQuaternion(rotation)) };
}

export function settledCardPose(index, count) {
  const slot = tableSlot(index, count);
  const yaw = q(0, slot.x * .18 - .10, 0);
  const pivot = slot.add(v(cards.halfWidth, .0047, 0).applyQuaternion(yaw));
  return hingedCard(pivot, yaw, Math.PI);
}

export function poseMrsClaus(model, motion, t, index, count, elapsed, revealAt, speech, readingSlot) {
  const { body, bust, left, right, deck, packet, drawn } = model;
  const phase = elapsed * (2 * Math.PI / 4.8);
  const breath = Math.sin(phase);
  const gesture = lift(t, .05, .37, .58, .98);
  const dealing = motion === 'DEAL', shuffling = motion === 'SHUFFLE', drawing = motion === 'DRAW';
  const handling = dealing || drawing;
  const work = handling ? lift(t, .015, .24, .64, .99) : 0;
  const reach = dealing ? lift(t, .34, .58, .89, .995) : 0;
  const pointing = motion === 'PRESENT' && readingSlot != null;
  const spreadSize = count === 5 ? 5 : 3;
  const slot = tableSlot(pointing ? readingSlot : index, spreadSize);
  const farPoint = pointing ? MathUtils.smoothstep(slot.z, 1.07, 1.43) : 0;
  const pointLean = pointing ? .075 + farPoint * .10 : 0;
  const tableShuffle = shuffling ? lift(t, .025, .18, .83, .99) : 0;
  const lean = .025 * work + .25 * reach + .10 * tableShuffle + pointLean;
  const crossReach = reach * ease(t, .72, .86) * (1 - MathUtils.smoothstep(slot.x, .04, .34));

  body.rotation.set(lean - .015 + .009 * breath, -.04 * work + slot.x * (.22 * reach + (pointing ? .14 : 0)) - .21 * crossReach,
    .014 * work - slot.x * .12 * reach);
  body.position.set(slot.x * (.31 * reach + (pointing ? .22 : 0)) - .16 * crossReach,
    1.32 + .010 * breath - .135 * reach - .04 * tableShuffle - .30 * pointLean,
    .125 * reach + .04 * tableShuffle + .31 * pointLean);
  bust.updateWorldMatrix(true, false);
  const inverse = body.getWorldQuaternion(new Quaternion()).invert();
  if (shuffling) {
    poseTableShuffle(model, t, elapsed, breath, inverse);
    return;
  }
  deck.visible = true;
  model.shufflePapers.forEach(paper => { paper.visible = false; });

  const leftWrist = v(-.34, 1.42 + .012 * breath, .76).lerp(v(-.265, 1.48, .87), work);
  const shoulderRoom = Math.max(0, -slot.x);
  leftWrist.lerp(v(-.43 - shoulderRoom * .23, 1.49 + shoulderRoom * .12, .78 - shoulderRoom * .16),
    reach * (.42 + shoulderRoom * .71));
  leftWrist.x -= .15 * crossReach;
  const leftTurn = q(-.12, -.33 - .09 * work, -.08);
  bust.worldToLocal(leftWrist);
  leftWrist.z = Math.max(leftWrist.z, .70 + .064 * crossReach);
  left.pose(leftWrist, inverse.clone().multiply(leftTurn), 0, .31, .14, 0, .6 * crossReach);
  const deckCenter = model.heldDeckCenter(bust.localToWorld(leftWrist), leftTurn);
  deck.position.copy(bust.worldToLocal(deckCenter.clone()));
  deck.quaternion.copy(inverse).multiply(leftTurn);
  deck.scale.y = 1;
  packet.visible = false;
  drawn.visible = false;

  const rest = v(.39, 1.376 + .010 * breath, .73);
  const wrist = rest.clone();
  const restTurn = q(.07, -.10, .14);
  const handTurn = restTurn.clone();
  let pinch = 0, opened = 0, twist = 0;
  let nod = .026 * Math.sin(phase - .4) + .15 * work;
  let glance = -.13 * work + slot.x * .44 * reach;
  let smile = .21 + .07 * breath - .13 * work;
  let heldPiece = null, attachment = 0;

  if (motion === 'GREET') {
    wrist.lerp(v(.64, 1.77, .67), gesture);
    const wave = Math.sin(t * 20) * .14 * gesture;
    handTurn.slerp(q(-1.15, -.08, .17 + wave), gesture);
    opened = gesture;
    nod += .05 * gesture;
    smile += .60 * gesture;
  } else if (pointing) {
    const center = settledCardPose(readingSlot, spreadSize).center;
    const shoulder = right.bones[0].getWorldPosition(v(0, 0, 0));
    const yaw = Math.atan2(center.x - shoulder.x, center.z - shoulder.z);
    handTurn.setFromEuler(new Euler(.72, yaw, .015, 'YXZ'));
    const along = v(0, 0, 1).applyQuaternion(handTurn);
    const clearance = .088 + .006 * breath;
    wrist.copy(center).addScaledVector(along, clearance / along.y)
      .sub(POINT_TIP.clone().applyQuaternion(handTurn));
    nod += .20 + .025 * farPoint;
    glance += slot.x * .49;
  } else if (motion === 'PRESENT') {
    wrist.lerp(v(.53, 1.48, 1.00), gesture);
    handTurn.slerp(q(-.22, .56, -1.48), gesture);
    opened = .70 * gesture;
    twist = -.49 * gesture;
    nod += .10 * gesture;
    smile += .30 * gesture;
  } else if (motion === 'CLOSE') {
    wrist.lerp(v(.29, 1.61, .78), gesture);
    handTurn.slerp(q(-.53, -.54, -.28), gesture);
    nod += .16 * gesture;
    smile += .43 * gesture;
  }

  if (handling) {
    const piece = drawn;
    const thickness = cards.drawn;
    const activePiece = t >= .16 && t < (dealing ? 1 : .86);
    const overhang = v(0, 0, -.094).applyQuaternion(leftTurn);
    const deckNormal = UP.clone().applyQuaternion(leftTurn);
    const pickup = deckCenter.clone().addScaledVector(deckNormal, cards.deck - thickness).add(overhang);
    const liftTurn = q(-.15, -.63, .07);
    const pickupTurn = q(.026, -1.06, .04);
    const pull = ease(t, .27, .48);
    const play = dealing ? 1 : 1 - ease(t, .57, .81);
    const away = pull * play;
    const lifted = v(.21, 1.72, 1.25);
    const drawCenter = pickup.clone().lerp(lifted, away);
    drawCenter.y += .059 * Math.sin(Math.PI * away);
    drawCenter.y += .026 * lift(t, .27, .355, .55, .79);
    const pieceTurn = leftTurn.clone().slerp(liftTurn, away);
    const cardCenter = drawCenter.clone();
    const gripTurn = handTurn.clone();
    const slideStart = ease(t, .16, .27);
    const reachPickup = ease(t, .055, .265);

    if (dealing) {
      const carry = ease(t, .34, .58);
      const land = ease(t, .49, .68);
      const turn = ease(t, revealAt - .11, revealAt + .105);
      const yaw = q(0, slot.x * .18 - .10, 0);
      const pivot = slot.clone().add(v(cards.halfWidth, .0047, 0).applyQuaternion(yaw));
      const tableCard = hingedCard(pivot, yaw, turn * Math.PI);
      const aboveSlot = tableCard.center.clone();
      aboveSlot.y = 1.55;
      cardCenter.lerp(aboveSlot, carry).lerp(tableCard.center, land);
      pieceTurn.slerp(yaw, carry).slerp(tableCard.rotation, land);

      // Lift the free corner while the opposite paper edge stays supported by the felt.
      const edgeDepth = MathUtils.lerp(.025, -.20, MathUtils.smoothstep(slot.z, 1.04, 1.40))
        + .27 * Math.max(0, -slot.x);
      const crossBody = slot.x < -.20;
      const press = ease(turn, crossBody ? .46 : .65, .95);
      const touch = turnContact(cardCenter, pieceTurn, edgeDepth, press, crossBody);
      const shoulder = right.bones[0].getWorldPosition(v(0, 0, 0));
      const towardEdge = touch.clone().sub(shoulder);
      const turnWrist = q(.27 - .49 * Math.sin(turn * Math.PI),
        Math.atan2(towardEdge.x, Math.max(.24, towardEdge.z - .10)),
        .08 + .46 * Math.sin(turn * Math.PI) + .10 * turn);
      gripTurn.copy(pickupTurn).slerp(liftTurn, pull).slerp(turnWrist, carry);
      const drawGrip = gripPosition(cardCenter, pieceTurn, gripTurn, thickness);
      const cornerGrip = touch.sub(TURN_PAD.clone().applyQuaternion(gripTurn));
      const gripTarget = drawGrip.lerp(cornerGrip, ease(t, .37, .57));
      const disengage = ease(t, .905, .995);
      gripTarget.addScaledVector(UP, .11 * lift(t, .897, .941, .950, .995));
      wrist.lerp(gripTarget.addScaledVector(UP, .16 * (1 - ease(t, .13, .265))), reachPickup * (1 - disengage));
      handTurn.slerp(gripTurn, reachPickup * (1 - disengage));
      pinch = lift(t, .18, .275, .90, .956) * (1 - .63 * press);
      opened = .36 * lift(t, .89, .949, .96, .995);
      attachment = lift(t, .208, .28, .53, .676);
    } else {
      const depart = ease(t, .78, .97);
      gripTurn.copy(pickupTurn).slerp(liftTurn, away);
      const padClearance = .013 + .021 * (1 - ease(away, .035, .45));
      const contact = gripPosition(cardCenter, pieceTurn, gripTurn, thickness, padClearance);
      const approach = v(.07, .18, .06).multiplyScalar(1 - ease(t, .17, .275));
      const exit = v(.11, .20, .05).multiplyScalar(lift(t, .764, .855, .89, .99));
      contact.addScaledVector(UP, .025 * lift(t, .768, .827, .84, .91));
      wrist.lerp(contact.add(approach).add(exit), reachPickup * (1 - depart));
      handTurn.slerp(gripTurn, reachPickup * (1 - depart));
      pinch = lift(t, .18, .285, .735, .84);
      attachment = lift(t, .237, .33, .69, .816);
    }

    const stacked = deckCenter.clone().addScaledVector(deckNormal, cards.deck - thickness);
    const exposed = slideStart * (dealing ? 1 : 1 - ease(t, .78, .86));
    const emerging = stacked.clone().addScaledVector(overhang, exposed);
    if (!dealing) emerging.addScaledVector(deckNormal, .025 * lift(t, .74, .79, .80, .86));
    const carried = ease(t, .24, .30) * (dealing ? 1 : 1 - ease(t, .78, .86));
    piece.visible = activePiece;
    piece.position.copy(bust.worldToLocal(emerging.lerp(cardCenter, carried)));
    piece.quaternion.copy(inverse).multiply(leftTurn.clone().slerp(pieceTurn, carried));
    if (activePiece) deck.scale.y = 1 - thickness / cards.deck;
    if (activePiece) heldPiece = piece;
  }

  bust.worldToLocal(wrist);
  if (pointing) {
    // Aim across the near row from the outside edge of the costume.
    const across = (1 - MathUtils.smoothstep(slot.x, .02, .32)) *
      (1 - MathUtils.smoothstep(slot.z, 1.12, 1.34));
    wrist.addScaledVector(v(.10, .02, .04), across);
  }
  const requestedWrist = wrist.clone();
  const nearTable = 1 - MathUtils.smoothstep(slot.z, 1.07, 1.40);
  wrist.z = Math.max(wrist.z, pointing ? .60 : .695 - (.105 - .045 * nearTable) * reach);
  const pole = pointing ? .68 + farPoint * .23 + shoulderRoom * .50 : reach * (1 + shoulderRoom * .62);
  right.pose(wrist, inverse.clone().multiply(handTurn), twist, .33, opened, pinch, pole, 0, pointing);
  if (heldPiece) {
    // Account for the actual solved wrist during the carry. Once down, the felt supports the pivot edge.
    heldPiece.position.addScaledVector(wrist.sub(requestedWrist), attachment);
  }
  model.poseHead(nod - lean * .48, glance + .034 * Math.sin(phase * .83), .021 * Math.sin(phase - .4) - .033 * gesture);

  const cycle = elapsed % 4.8;
  const blink = (when, offset) => lift(cycle + offset, when, when + .058, when + .081, when + .153);
  model.poseFace(smile, work, speech ?? lunaMouth(motion, t), [blink(2.64, -.004), blink(2.64, .004)]);
}
