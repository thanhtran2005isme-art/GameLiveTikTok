import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { LUNA_CARD_SIZE as cards, SHUFFLE_PAPERS } from './TarotReaderSculpt.js';

const FELT = 1.144;
const DECK_DEPTH = 1.117;
const START_RIFFLE = .185;
const END_RIFFLE = .828;
const PASSES = 3;
const HALF = SHUFFLE_PAPERS / 2;
const PAPER_HEIGHT = cards.deck / SHUFFLE_PAPERS;
const v = (x, y, z) => new Vector3(x, y, z);
const q = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z));
const ease = (t, a, b) => MathUtils.smootherstep(t, a, b);
const flat = q(0, Math.PI / 2, 0);
const lateral = v(0, 0, 1);

function interleavedRank(rank) {
  return (rank % HALF) * 2 + Number(rank >= HALF);
}

function placePaper(bust, inverse, paper, index, pass, time) {
  // Keep the identity of every piece of paper across rounds so the next cut is of the mixed pack.
  let oldRank = index;
  for (let previous = 0; previous < pass; previous++) oldRank = interleavedRank(oldRank);
  const bottom = oldRank < HALF;
  const side = bottom ? -1 : 1;
  const rank = interleavedRank(oldRank);
  const split = ease(time, .015, .29);
  const flex = ease(time, .19, .39);
  const start = .38 + .018 * rank;
  const release = ease(time, start, start + .148);
  const square = ease(time, .735, .992);

  const x = side * (.263 * split * (1 - release) + .043 * release * (1 - square));
  const roll = -side * .168 * flex * (1 - release);
  const liftUpperPacket = bottom ? 0 : .048 * split * (1 - ease(time, .23, .38));
  const freeEdge = cards.halfLength * Math.sin(Math.abs(roll));
  const y = FELT + MathUtils.lerp(oldRank, oldRank % HALF, split) * PAPER_HEIGHT * (1 - release)
    + rank * PAPER_HEIGHT * release + freeEdge + liftUpperPacket + .019 * Math.sin(release * Math.PI);
  paper.position.copy(bust.worldToLocal(v(x, y, DECK_DEPTH)));
  paper.quaternion.copy(inverse).multiply(new Quaternion().setFromAxisAngle(lateral, roll)).multiply(flat);
}

export function poseTableShuffle(model, time, elapsed, breath, inverse) {
  const { bust, left, right, deck, drawn, packet, shufflePapers } = model;
  const bring = ease(time, .015, .17);
  const liftOff = ease(time, .862, .995);
  const work = bring * (1 - liftOff);
  const guide = ease(time, .124, .209) * (1 - ease(time, .823, .947));
  const palmDown = ease(time, .133, .192) * (1 - ease(time, .812, .865));
  const riffle = time >= START_RIFFLE && time < END_RIFFLE;
  const section = Math.min(PASSES, Math.max(0, (time - START_RIFFLE) / (END_RIFFLE - START_RIFFLE) * PASSES));
  const pass = Math.min(PASSES - 1, Math.floor(section));
  const local = riffle ? section - pass : 0;
  const separation = .255 * ease(local, .015, .31) * (1 - ease(local, .44, .91));
  const releasePressure = .013 * Math.sin(Math.PI * ease(local, .34, .70));
  const guideClearance = .100 * ease(time, .092, .152) * (1 - ease(time, .184, .228))
    + .067 * ease(time, .820, .849) * (1 - ease(time, .905, .951));
  const palmClearance = .186 * ease(time, .113, .159) * (1 - ease(time, .186, .231))
    + .150 * ease(time, .810, .85) * (1 - ease(time, .888, .945));
  const riffleGrip = ease(local, .19, .35) * (1 - ease(local, .51, .73));

  const leftTurn = q(-.12, -.33, -.08).slerp(q(.25, .15, .10), work);
  const rightTurn = q(.07, -.10, .14).slerp(q(.25, -.15, -.10), guide);
  const leftWrist = v(-.34, 1.42 + .012 * breath, .76).lerp(v(-.204 - separation, 1.292 + releasePressure, .756), work);
  const rightWrist = v(.39, 1.376 + .010 * breath, .73).lerp(v(.204 + separation, 1.292 + releasePressure, .756), guide);
  rightWrist.y += guideClearance;
  leftWrist.x -= palmClearance;
  left.pose(bust.worldToLocal(leftWrist), inverse.clone().multiply(leftTurn), .14 * palmDown, .31, .14 + .32 * work,
    .18 * work + .27 * riffleGrip, .18 * work, palmDown);
  right.pose(bust.worldToLocal(rightWrist), inverse.clone().multiply(rightTurn), -.12 * work, .33, .32 * work,
    .18 * work + .25 * riffleGrip, .17 * work);

  deck.visible = !riffle;
  deck.scale.y = 1;
  if (!riffle) {
    const held = model.heldDeckCenter(bust.localToWorld(leftWrist), leftTurn);
    const settle = ease(time, .068, START_RIFFLE) * (1 - liftOff);
    held.lerp(v(0, FELT, DECK_DEPTH), settle);
    const turn = leftTurn.clone().slerp(flat, settle);
    if (settle > 0 && settle < 1) {
      model.clearDeck(held, turn, 1 - ease(settle, .89, 1));
    }
    deck.position.copy(bust.worldToLocal(held));
    deck.quaternion.copy(inverse).multiply(turn);
  }
  packet.visible = false;
  drawn.visible = false;
  shufflePapers.forEach((paper, i) => {
    paper.visible = riffle;
    paper.scale.set(1, PAPER_HEIGHT / cards.drawn, 1);
    if (riffle) placePaper(bust, inverse, paper, i, pass, local);
  });

  model.poseHead(.025 + .132 * work, Math.sin(section * Math.PI * 2 - .18) * .085 * work, -.018 * work);
  const blink = (when, offset) => {
    const phase = (elapsed % 4.8) + offset;
    return ease(phase, when, when + .058) * (1 - ease(phase, when + .081, when + .153));
  };
  model.poseFace(.14, work, { jaw: 0, round: 0, wide: 0, seal: 0 }, [blink(2.64, -.004), blink(2.64, .004)]);
}
