import { Euler, MathUtils, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createReaderRig, crescent, ellipsoid, group, LUNA_CARD_SIZE } from './TarotReaderSculpt.js';
import { solveElbow } from './TarotReaderMotion.js';
import { rigReaderHands } from './TarotReaderHands.js';
import { rigReaderFace } from './TarotReaderFace.js';

const ASSET_URL = '/assets/tarot/host/luna-mrs-claus.glb';
const MODEL_SCALE = 1.86;
const HAND_BASIS = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(
  new Vector3(-1, 0, 0), new Vector3(0, 0, 1), new Vector3(0, 1, 0),
));

export async function loadMrsClausReader(signal) {
  const response = await fetch(ASSET_URL, { signal });
  if (!response.ok) throw new Error(`Madame Luna GLB: HTTP ${response.status}`);
  const { scene } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
  return createMrsClausReader(scene);
}

export function createMrsClausReader(character) {
  const rig = createReaderRig();
  const avatar = group(rig.bust, 'Mrs_Claus_Costume', 0, -.25, .17);
  avatar.scale.setScalar(MODEL_SCALE);
  avatar.add(character);
  const medallion = group(avatar, 'Luna_Crescent_Brooch', 0, 1.169, .132);
  const brass = new MeshStandardMaterial({ color: 0xaf8755, metalness: .55, roughness: .48 });
  const enamel = new MeshStandardMaterial({ color: 0x302345, roughness: .66 });
  ellipsoid(medallion, 'Brooch_Rim', brass, 0, 0, 0, .025, .029, .008);
  ellipsoid(medallion, 'Brooch_Enamel', enamel, 0, 0, .004, .021, .025, .006);
  crescent(medallion, 'Brooch_Moon', brass, 0, 0, .010, .015);
  const bone = name => {
    const node = character.getObjectByName(name);
    if (!node?.isBone) throw new Error(`Madame Luna is missing bone ${name}`);
    return node;
  };

  const skin = character.getObjectByProperty('isSkinnedMesh', true);
  if (!skin) throw new Error('Madame Luna is missing the skinned mesh');
  skin.name = 'Luna_Mrs_Claus';
  // The source bounds cover the bind pose. Scene poses can move beyond them.
  skin.frustumCulled = false;
  skin.material.roughness = .92;
  skin.material.metalness = .12;
  skin.material.normalScale.setScalar(.68);
  rigReaderFace(skin);

  const head = bone('Head');
  const headRest = head.quaternion.clone();
  const handBones = [bone('RightHand'), bone('LeftHand')];
  const [leftHand, rightHand] = rigReaderHands(skin, handBones);
  const left = makeArm(avatar, -1, bone('RightArm'), bone('RightForeArm'), handBones[0], leftHand);
  const right = makeArm(avatar, 1, bone('LeftArm'), bone('LeftForeArm'), handBones[1], rightHand);
  const look = new Quaternion();
  const angles = new Euler();
  const deckSupport = makeDeckSupport(avatar, skin);
  return {
    ...rig, ...deckSupport, left, right, head, skin,
    animatedNodes: [head, skin, ...left.bones, ...right.bones, ...leftHand.bones, ...rightHand.bones],
    poseHead(pitch, yaw, roll) {
      head.quaternion.copy(headRest).multiply(look.setFromEuler(angles.set(pitch, yaw, roll)));
    },
    poseFace(smile, focus, { jaw, round, wide, seal }, [blinkLeft, blinkRight]) {
      const targets = skin.morphTargetInfluences;
      targets[0] = MathUtils.clamp(.78 - .88 * smile + .18 * focus, 0, 1);
      targets[1] = jaw;
      targets[2] = round;
      targets[3] = wide;
      targets[4] = seal;
      targets[5] = blinkLeft;
      targets[6] = blinkRight;
    },
  };
}

function makeDeckSupport(avatar, skin) {
  const indices = skin.geometry.getAttribute('skinIndex');
  const weights = skin.geometry.getAttribute('skinWeight');
  const palm = new Set(skin.skeleton.bones.flatMap(({ name }, index) =>
    /^(RightHand(?:_|$)|RightForeArm$)/.test(name) ? [index] : []));
  const samples = [];
  for (let vertex = 0; vertex < indices.count; vertex += 9) {
    if (weights.getX(vertex) > .43 && palm.has(indices.getX(vertex))) samples.push(vertex);
  }
  const point = new Vector3();
  const inverse = new Quaternion();
  const centerX = .012, centerZ = .319;
  function topUnder(center, turn, x, z, minimum) {
    avatar.updateMatrixWorld(true);
    inverse.copy(turn).invert();
    let height = minimum;
    for (const vertex of samples) {
      skin.getVertexPosition(vertex, point).applyMatrix4(skin.matrixWorld).sub(center).applyQuaternion(inverse);
      if (Math.abs(point.x - x) < LUNA_CARD_SIZE.halfWidth &&
          Math.abs(point.z - z) < LUNA_CARD_SIZE.halfLength) {
        height = Math.max(height, point.y);
      }
    }
    return height;
  }
  return {
    heldDeckCenter(wrist, turn) {
      const height = topUnder(wrist, turn, centerX, centerZ, .042);
      return new Vector3(centerX, height + .0035, centerZ).applyQuaternion(turn).add(wrist);
    },
    clearDeck(center, turn, weight) {
      const height = topUnder(center, turn, 0, 0, -.0035);
      return center.add(new Vector3(0, (height + .0035) * weight, 0).applyQuaternion(turn));
    },
  };
}

function makeArm(avatar, side, upper, lower, hand, fingers) {
  const upperRest = upper.quaternion.clone();
  const lowerRest = lower.quaternion.clone();
  const upperAxis = lower.position.clone().normalize();
  const lowerAxis = hand.position.clone().normalize();
  const lengths = {
    upper: lower.position.length() * upper.getWorldScale(new Vector3()).x,
    lower: hand.position.length() * lower.getWorldScale(new Vector3()).x,
  };
  const avatarOrientation = new Quaternion();
  const parentOrientation = new Quaternion();
  const swing = new Quaternion();
  const roll = new Quaternion();
  const axis = new Vector3();
  const direction = new Vector3();
  const shoulder = new Vector3();
  const pole = new Vector3(side * .96, -.65, .43);
  // The deck hand supports the cards palm up. The dealing hand approaches from above.
  const supportedBasis = side < 0
    ? HAND_BASIS.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI))
    : HAND_BASIS;
  const basis = new Quaternion();

  function poseSegment(bone, rest, localAxis, start, end) {
    bone.parent.getWorldQuaternion(parentOrientation).invert().multiply(avatarOrientation);
    axis.copy(localAxis).applyQuaternion(rest);
    direction.subVectors(end, start).normalize().applyQuaternion(parentOrientation);
    bone.quaternion.copy(swing.setFromUnitVectors(axis, direction)).multiply(rest);
  }

  return {
    bones: [upper, lower, hand],
    pose(wrist, gripOrientation, twist, grip, fan, pinch, reach = 0, palmDown = 0, pointing = false) {
      avatar.getWorldQuaternion(avatarOrientation);
      avatar.worldToLocal(upper.getWorldPosition(shoulder)).multiplyScalar(MODEL_SCALE).add(avatar.position);
      pole.y = -.65 + .44 * reach;
      pole.z = .43 + 1.18 * reach;
      const elbow = solveElbow(shoulder, wrist, side, lengths, pole);
      poseSegment(upper, upperRest, upperAxis, shoulder, elbow);
      poseSegment(lower, lowerRest, lowerAxis, elbow, wrist);
      lower.quaternion.multiply(roll.setFromAxisAngle(lowerAxis, twist * .42));
      hand.parent.getWorldQuaternion(parentOrientation).invert().multiply(avatarOrientation);
      basis.copy(supportedBasis).slerp(HAND_BASIS, palmDown);
      hand.quaternion.copy(parentOrientation).multiply(gripOrientation).multiply(basis);
      fingers.pose(grip, fan, pinch, pointing);
    },
  };
}
