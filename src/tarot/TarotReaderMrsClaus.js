import { Euler, Float32BufferAttribute, MathUtils, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createReaderRig, crescent, ellipsoid, group } from './TarotReaderSculpt.js';
import { solveElbow } from './TarotReaderMotion.js';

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
  addSmileMorph(skin);

  const head = bone('Head');
  const headRest = head.quaternion.clone();
  const left = makeArm(avatar, -1, bone('RightArm'), bone('RightForeArm'), bone('RightHand'));
  const right = makeArm(avatar, 1, bone('LeftArm'), bone('LeftForeArm'), bone('LeftHand'));
  const look = new Quaternion();
  const angles = new Euler();
  return {
    ...rig, left, right, head, skin, eyes: [], expressions: [], locks: [],
    grip: {
      deckHeight: .108, deckForward: .309, edgeHeight: -.108, edgeForward: .32, pickupOverhang: .128,
      liftStart: .701, liftEnd: .793, liftHeight: .18, releaseBeforeTurn: true,
    },
    animatedNodes: [head, skin, ...left.bones, ...right.bones],
    poseHead(pitch, yaw, roll) {
      head.quaternion.copy(headRest).multiply(look.setFromEuler(angles.set(pitch, yaw, roll)));
    },
    poseFace(smile, focus) {
      skin.morphTargetInfluences[0] = MathUtils.clamp(.78 - .88 * smile + .18 * focus, 0, 1);
    },
  };
}

function addSmileMorph(skin) {
  const positions = skin.geometry.getAttribute('position');
  const values = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const side = Math.abs(x + .003);
    // Deform the skin around the baked mouth corners. Glasses, hair and lips' center stay anchored.
    const corner = 1 - MathUtils.smoothstep(Math.abs(side - .044), .003, .035);
    const cheek = 1 - MathUtils.smoothstep(Math.abs(y - 1.353), .006, .045);
    const front = MathUtils.smoothstep(z, .029, .061);
    const weight = corner * cheek * front;
    values[3 * i] = -Math.sign(x) * .0025 * weight;
    values[3 * i + 1] = -.009 * weight;
    values[3 * i + 2] = -.0025 * weight;
  }
  const relaxed = new Float32BufferAttribute(values, 3);
  relaxed.name = 'RelaxedSmile';
  skin.geometry.morphAttributes.position = [relaxed];
  skin.geometry.morphTargetsRelative = true;
  skin.updateMorphTargets();
}

function makeArm(avatar, side, upper, lower, hand) {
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

  function poseSegment(bone, rest, localAxis, start, end) {
    bone.parent.getWorldQuaternion(parentOrientation).invert().multiply(avatarOrientation);
    axis.copy(localAxis).applyQuaternion(rest);
    direction.subVectors(end, start).normalize().applyQuaternion(parentOrientation);
    bone.quaternion.copy(swing.setFromUnitVectors(axis, direction)).multiply(rest);
  }

  return {
    bones: [upper, lower, hand],
    pose(wrist, gripOrientation, twist) {
      avatar.getWorldQuaternion(avatarOrientation);
      avatar.worldToLocal(upper.getWorldPosition(shoulder)).multiplyScalar(MODEL_SCALE).add(avatar.position);
      const elbow = solveElbow(shoulder, wrist, side, lengths);
      poseSegment(upper, upperRest, upperAxis, shoulder, elbow);
      poseSegment(lower, lowerRest, lowerAxis, elbow, wrist);
      lower.quaternion.multiply(roll.setFromAxisAngle(lowerAxis, twist * .42));
      hand.parent.getWorldQuaternion(parentOrientation).invert().multiply(avatarOrientation);
      hand.quaternion.copy(parentOrientation).multiply(gripOrientation).multiply(HAND_BASIS);
    },
  };
}
