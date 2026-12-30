import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { LUNA_CARD_SIZE as cards } from './TarotReaderSculpt.js';
import { lunaMouth } from './TarotReaderFace.js';

const UP = new Vector3(0, 1, 0);
const TABLE = 1.142;
const HALF_TURN = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI);
const FINGERTIP = new Vector3(-.026, -.037, .326);
const SUPPORT = new Vector3(.006, .108, .317);
const q = (pitch, yaw, roll) => new Quaternion().setFromEuler(new Euler(pitch, yaw, roll));
const v = (x, y, z) => new Vector3(x, y, z);
const ease = (t, a, b) => MathUtils.smootherstep(t, a, b);
const lift = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));

function gripPosition(card, cardTurn, handTurn, thickness) {
  const cardNormal = UP.clone().applyQuaternion(cardTurn);
  const direction = v(0, 0, 1).applyQuaternion(handTurn).projectOnPlane(cardNormal).normalize();
  const local = direction.clone().applyQuaternion(cardTurn.clone().invert());
  const edge = Math.min(cards.halfWidth / Math.abs(local.x), cards.halfLength / Math.abs(local.z));
  // The index and thumb take a corner. The relaxed fingers pass outside the right-hand edge.
  const contact = v(Math.min(cards.halfWidth - .010, -.98 * edge * local.x + .077),
    thickness + .034, -.98 * edge * local.z);
  return card.clone().add(contact.applyQuaternion(cardTurn))
    .sub(FINGERTIP.clone().applyQuaternion(handTurn));
}

function tableSlot(index, count) {
  const slot = MathUtils.clamp(index, 0, count - 1);
  if (count === 3) return v((slot - 1) * .45, TABLE, 1.10);
  if (slot < 3) return v((slot - 1) * .48, TABLE, .94);
  return v((slot - 3.5) * .50, TABLE, 1.42);
}

function placeOnFelt(point, turn) {
  const side = v(1, 0, 0).applyQuaternion(turn);
  const long = v(0, 0, 1).applyQuaternion(turn);
  point.y = TABLE + .002 + cards.halfWidth * Math.abs(side.y) + cards.halfLength * Math.abs(long.y)
    + cards.drawn * Math.max(0, -UP.clone().applyQuaternion(turn).y);
}

export function poseMrsClaus(model, motion, t, index, count, elapsed, revealAt, speech) {
  const { body, bust, left, right, deck, packet, drawn } = model;
  const phase = elapsed * (2 * Math.PI / 4.8);
  const breath = Math.sin(phase);
  const gesture = lift(t, .05, .37, .58, .98);
  const dealing = motion === 'DEAL', shuffling = motion === 'SHUFFLE', drawing = motion === 'DRAW';
  const handling = dealing || shuffling || drawing;
  const work = handling ? lift(t, .015, .24, .64, .99) : 0;
  const reach = dealing ? lift(t, .27, .53, .65, .97) : 0;
  const slot = tableSlot(index, count === 5 ? 5 : 3);
  const lean = .025 * work + .17 * reach;

  body.rotation.set(lean - .015 + .009 * breath, -.04 * work + slot.x * .17 * reach, .014 * work - slot.x * .10 * reach);
  body.position.y = 1.32 + .010 * breath;
  bust.updateWorldMatrix(true, false);
  const inverse = body.getWorldQuaternion(new Quaternion()).invert();

  const leftWrist = v(-.34, 1.42 + .012 * breath, .76).lerp(v(-.265, 1.55, .86), work);
  const shoulderRoom = Math.max(0, -slot.x);
  leftWrist.lerp(v(-.43 - shoulderRoom * .23, 1.49 + shoulderRoom * .12, .78 - shoulderRoom * .16),
    reach * (.42 + shoulderRoom * .71));
  const leftTurn = q(-.12, -.33 - .09 * work, -.08);
  left.pose(bust.worldToLocal(leftWrist), inverse.clone().multiply(leftTurn), 0, .31, .14, 0);
  const deckCenter = SUPPORT.clone().applyQuaternion(leftTurn).add(bust.localToWorld(leftWrist));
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
  let heldPiece = null;

  if (motion === 'GREET') {
    wrist.lerp(v(.64, 1.77, .67), gesture);
    const wave = Math.sin(t * 20) * .14 * gesture;
    handTurn.slerp(q(-1.15, -.08, .17 + wave), gesture);
    opened = gesture;
    nod += .05 * gesture;
    smile += .60 * gesture;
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
    const piece = shuffling ? packet : drawn;
    const thickness = shuffling ? cards.packet : cards.drawn;
    const activePiece = t >= .16 && t < (dealing ? .974 : .86);
    const overhang = v(0, 0, -.094).applyQuaternion(leftTurn);
    const deckNormal = UP.clone().applyQuaternion(leftTurn);
    const pickup = deckCenter.clone().addScaledVector(deckNormal, cards.deck - thickness).add(overhang);
    const liftTurn = q(-.15, -.63, .07);
    const pickupTurn = q(.026, -1.06, .04);
    const pull = ease(t, .27, .48);
    const play = dealing ? 1 : 1 - ease(t, .57, .81);
    const away = pull * play;
    const lifted = v(shuffling ? .29 : .21, shuffling ? 1.59 : 1.72, shuffling ? 1.14 : 1.25);
    const drawCenter = pickup.clone().lerp(lifted, away);
    drawCenter.y += .095 * Math.sin(Math.PI * away);
    drawCenter.y += .045 * lift(t, .27, .355, .55, .79);
    const pieceTurn = leftTurn.clone().slerp(liftTurn, away);
    const cardCenter = drawCenter.clone();
    const gripTurn = handTurn.clone();
    const slideStart = ease(t, .16, .27);
    const reachPickup = ease(t, .055, .265);

    if (dealing) {
      const carry = ease(t, .39, .68);
      const land = ease(t, .57, .70);
      const slotTurn = q(0, slot.x * .75 - .32, 0);
      cardCenter.lerp(v(slot.x, 1.56, slot.z), carry);
      cardCenter.y += .035 * Math.sin(Math.PI * carry);
      pieceTurn.slerp(slotTurn, carry);
      const turn = ease(t, revealAt - .028, revealAt + .18);
      const settledTurn = slotTurn.clone().multiply(HALF_TURN);
      const tableTurn = slotTurn.clone().slerp(settledTurn, turn);
      const surface = slot.clone();
      placeOnFelt(surface, tableTurn);
      cardCenter.lerp(surface, land);
      pieceTurn.slerp(tableTurn, land);
      gripTurn.copy(pickupTurn).slerp(liftTurn, pull).slerp(slotTurn, carry);
      // The hand follows through above the near edge and clears the card as the last corner lands.
      const guidedCenter = drawCenter.clone().lerp(v(slot.x, 1.55, slot.z), carry);
      const returnToRest = ease(t, .60, .965);
      const hold = lift(t, .21, .29, .53, .69);
      const gripTarget = gripPosition(guidedCenter, leftTurn.clone().slerp(liftTurn, pull).slerp(slotTurn, carry), gripTurn, thickness);
      gripTarget.y += .16 * ease(t, .49, .68);
      gripTarget.lerp(rest, returnToRest);
      wrist.lerp(gripPosition(pickup, leftTurn, pickupTurn, thickness).add(v(.05, .16, .07)), reachPickup);
      wrist.lerp(gripTarget, ease(t, .17, .29));
      handTurn.slerp(gripTurn, reachPickup).slerp(restTurn, returnToRest);
      pinch = hold;
      opened = .38 * lift(t, .56, .71, .76, .96);
    } else {
      const depart = ease(t, .78, .97);
      gripTurn.copy(pickupTurn).slerp(liftTurn, away);
      const contact = gripPosition(cardCenter, pieceTurn, gripTurn, thickness);
      const approach = v(.07, .18, .06).multiplyScalar(1 - ease(t, .17, .275));
      const exit = v(.11, .20, .05).multiplyScalar(lift(t, .764, .855, .89, .99));
      contact.addScaledVector(UP, .047 * lift(t, .58, .69, .74, .84));
      if (shuffling) contact.addScaledVector(UP, .018 * away);
      wrist.lerp(contact.add(approach).add(exit), reachPickup * (1 - depart));
      handTurn.slerp(gripTurn, reachPickup * (1 - depart));
      pinch = lift(t, .18, .285, .62, .78);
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
  const requestedWrist = wrist.clone();
  wrist.z = Math.max(wrist.z, .695);
  right.pose(wrist, inverse.clone().multiply(handTurn), twist, .33, opened, pinch);
  if (heldPiece) {
    // Share the wrist's reach correction while the fingers carry the paper, then ease out to the landing path.
    const contact = lift(t, .237, .33, .54, .70);
    heldPiece.position.addScaledVector(wrist.sub(requestedWrist), contact);
  }
  model.poseHead(nod - lean * .48, glance + .034 * Math.sin(phase * .83), .021 * Math.sin(phase - .4) - .033 * gesture);

  const cycle = elapsed % 4.8;
  const blink = (when, offset) => lift(cycle + offset, when, when + .058, when + .081, when + .153);
  model.poseFace(smile, work, speech ?? lunaMouth(motion, t), [blink(2.64, -.004), blink(2.64, .004)]);
}
