import * as THREE from 'three';

export const vector = (x, y, z) => new THREE.Vector3(x, y, z);
const standard = (color, roughness = .88) => new THREE.MeshStandardMaterial({ color, roughness });
const fabric = (color, sheenColor) => new THREE.MeshPhysicalMaterial({
  color, roughness: .93, sheen: .8, sheenColor, sheenRoughness: .8,
});

function palette() {
  return {
    skin: standard(0xb77d69, .9),
    face: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94 }),
    lip: standard(0x985258), crease: standard(0x54303a), lid: standard(0x68444b),
    hair: standard(0xb1a5b1), silver: standard(0xd6c9c5), shadowHair: standard(0x706777),
    eye: standard(0xd9c8bc), iris: standard(0x62766b), pupil: standard(0x27242b),
    glint: new THREE.MeshBasicMaterial({ color: 0xffe8c9 }),
    robe: fabric(0x39213e, 0x9a627e), lining: fabric(0x673c57, 0xb17c91),
    collar: fabric(0x231a34, 0x65577b),
    gold: new THREE.MeshStandardMaterial({ color: 0xd4aa69, roughness: .49, metalness: .55 }),
    stone: standard(0x8c6e95, .39),
    nail: standard(0x946262, .78),
    paper: standard(0xbca47f), card: standard(0x281f38),
  };
}

export function group(parent, name, x = 0, y = 0, z = 0) {
  const node = new THREE.Group();
  node.name = name;
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

export function mesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
  const node = new THREE.Mesh(geometry, material);
  node.name = name;
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

export function ellipsoid(parent, name, material, x, y, z, sx, sy, sz) {
  const node = mesh(parent, name, new THREE.SphereGeometry(1, 24, 16), material, x, y, z);
  node.scale.set(sx, sy, sz);
  return node;
}

export function curve(parent, name, material, points, radius, closed = false) {
  const path = new THREE.CatmullRomCurve3(points.map(point => vector(...point)), closed);
  return mesh(parent, name, new THREE.TubeGeometry(path, points.length * 5, radius, 6, closed), material);
}

export function ring(parent, name, material, radius, thickness, x, y, z) {
  return mesh(parent, name, new THREE.TorusGeometry(radius, thickness, 8, 64), material, x, y, z);
}

export function surface(columns, rows, point, closed = false) {
  const positions = [], indices = [];
  const stride = columns + (closed ? 0 : 1);
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column < stride; column++) {
      positions.push(...point(column / columns, row / rows));
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * stride + column;
      const b = row * stride + (column + 1) % stride;
      indices.push(a, b, a + stride, b, b + stride, a + stride);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const TAU = Math.PI * 2;
const gaussian = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2 + (y / sy) ** 2));

function faceWidth(y) {
  return .418 * (1 + .075 * gaussian(0, y - .08, 1, .19) - .19 * Math.max(0, -y / .54));
}

function faceDepth(x, y) {
  const shape = Math.sqrt(Math.max(0, 1 - (y / .55) ** 2 - (x / faceWidth(y)) ** 2));
  return .336 * shape
    + .058 * gaussian(x, y - .01, .072, .185)
    + .088 * gaussian(x, y + .085, .082, .052)
    + .024 * gaussian(Math.abs(x) - .075, y + .102, .042, .036)
    + .043 * gaussian(Math.abs(x) - .248, y + .108, .125, .13)
    + .025 * gaussian(x, y + .369, .16, .10)
    - .030 * gaussian(Math.abs(x) - .17, y - .082, .108, .068);
}

function makeFace(head, p) {
  const skin = new THREE.Color(0xc39179);
  const blush = new THREE.Color(0xaf6e68);
  const shade = new THREE.Color(0x987077);
  const colors = [];
  const geometry = surface(100, 88, (u, v) => {
    const t = u * TAU;
    const y = -.549 * Math.cos(v * Math.PI);
    const breadth = Math.sin(v * Math.PI);
    const x = Math.sin(t) * breadth * faceWidth(y);
    const front = Math.cos(t) >= 0;
    const z = front ? faceDepth(x, y) : Math.cos(t) * breadth * .30;
    const color = skin.clone();
    if (front) {
      color.lerp(blush, .53 * gaussian(Math.abs(x) - .246, y + .119, .12, .09));
      color.lerp(shade, .57 * gaussian(Math.abs(x) - .176, y - .113, .099, .073));
    }
    colors.push(color.r, color.g, color.b);
    return [x, y, z];
  }, true);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mesh(head, 'Face', geometry, p.face);
}

function onFace(x, y, offset = .006) {
  return [x, y, faceDepth(x, y) + offset];
}

function makeEye(head, p, side) {
  const x = side * .169, y = .084;
  const width = .111;
  const eye = group(head, side < 0 ? 'Left_Eye' : 'Right_Eye', x, y, faceDepth(x, y) + .008);
  const outline = (t, top) => {
    const arch = Math.sin(Math.PI * t) ** .82;
    return [(t * 2 - 1) * width, (t - .5) * .026 * side + arch * (top ? .053 : -.035)];
  };
  const point = (t, v) => {
    const [dx, low] = outline(t, false);
    const [, high] = outline(t, true);
    return [dx, THREE.MathUtils.lerp(low, high, v), .040 * Math.sin(Math.PI * t) * (.78 + .22 * Math.sin(Math.PI * v)) - side * .23 * dx];
  };
  mesh(eye, eye.name + '_Sclera', surface(24, 10, point), p.eye);
  for (const top of [true, false]) {
    const path = Array.from({ length: 11 }, (_, i) => point(i / 10, top ? 1 : 0));
    curve(eye, eye.name + (top ? '_Upper_Lash' : '_Lower_Lid'), top ? p.crease : p.lid, path, top ? .009 : .005);
  }
  const gaze = group(eye, eye.name + '_Gaze', 0, .010, .038);
  ellipsoid(gaze, gaze.name + '_Iris', p.iris, 0, 0, 0, .039, .040, .009);
  ellipsoid(gaze, gaze.name + '_Pupil', p.pupil, 0, 0, .007, .017, .024, .005);
  ellipsoid(gaze, gaze.name + '_Light', p.glint, -.013, .015, .014, .008, .007, .002);
  const brow = curve(head, eye.name + '_Brow', p.shadowHair,
    [[.069, .17], [.128, .204], [.192, .217], [.250, .207], [.276, .188]]
      .map(([bx, by]) => onFace(side * bx, by, .014)), .013);
  const rim = ring(head, eye.name + '_Spectacles', p.gold, .142, .009, side * .177, .078, .391);
  rim.scale.y = .74;
  rim.rotation.y = side * .18;
  curve(head, eye.name + '_Temple', p.gold,
    [[side * .311, .097, .359], [side * .377, .12, .26], [side * .417, .10, .09]], .008);
  return { eye, gaze, brow, side };
}

function makeMouth(head, p) {
  const expressions = [
    { name: 'Rest', width: .114, corners: .003, opening: .003 },
    { name: 'WarmSmile', width: .140, corners: .034, opening: .009 },
    { name: 'SoftOpen', width: .121, corners: .012, opening: .037 },
  ];
  const build = ({ width, corners, opening }, surfacePart) => surface(32, 8, (u, v) => {
    const across = 2 * u - 1;
    const arch = Math.sin(Math.PI * u);
    const x = width * across;
    const center = -.237 + corners * across ** 2 + corners * .13 * across;
    const top = center + opening * arch * .22;
    const bottom = center - opening * arch * .78;
    const cupid = 1 - .32 * gaussian(0, u - .5, 1, .11);
    if (surfacePart === 'Recess') return onFace(x, THREE.MathUtils.lerp(bottom, top, v), .007);
    const y = surfacePart === 'Upper'
      ? top + v * arch * .021 * cupid
      : bottom - (1 - v) * arch * .021;
    const innerEdge = surfacePart === 'Upper' ? 1 - v : v;
    return onFace(x, y, .008 + arch * (.010 * innerEdge + .008 * Math.sin(Math.PI * v)));
  });
  return ['Recess', 'Upper', 'Lower'].map(part => {
    const [base, ...targets] = expressions.map(expression => build(expression, part));
    base.morphAttributes.position = targets.map((target, i) => {
      const attribute = target.getAttribute('position');
      attribute.name = expressions[i + 1].name;
      return attribute;
    });
    base.morphAttributes.normal = targets.map(target => target.getAttribute('normal'));
    for (const target of targets) target.dispose();
    return mesh(head, 'Mouth_' + part, base, part === 'Recess' ? p.crease : p.lip);
  });
}

function makeLock(parent, name, material, points, width, depth) {
  const path = new THREE.CatmullRomCurve3(points.map(point => vector(...point)));
  const geometry = surface(18, 27, (u, v) => {
    const center = path.getPoint(v);
    const tangent = path.getTangent(v);
    const side = vector(-tangent.y, tangent.x, 0).normalize();
    const fullness = Math.max(.006, Math.sin(Math.PI * v ** .85) ** .66);
    center.addScaledVector(side, -Math.sin(u * TAU) * width * fullness);
    const grooves = 1 + .055 * Math.cos(u * TAU * 5 + v * 2);
    center.z += Math.cos(u * TAU) * depth * fullness * grooves;
    return center.toArray();
  }, true);
  mesh(parent, name, geometry, material);
}

function makeHair(head, p) {
  ellipsoid(head, 'Hair_Cap', p.shadowHair, 0, .09, -.105, .475, .534, .347);
  ellipsoid(head, 'Twisted_Bun', p.hair, -.04, .318, -.328, .278, .257, .217);
  const locks = [];
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Left' : 'Right';
    const ear = ellipsoid(head, name + '_Ear', p.skin, side * .401, -.046, .008, .064, .11, .058);
    ear.rotation.z = -side * .19;
    const earring = group(head, name + '_Earring', side * .412, -.164, .213);
    ring(earring, name + '_Gold_Drop', p.gold, .049, .008, 0, -.038, 0).scale.y = 1.35;
    ellipsoid(earring, name + '_Pendant', p.stone, 0, -.102, 0, .026, .041, .022);
    const lock = group(head, name + '_Side_Locks', side * .372, .30, .08);
    locks.push({ lock, earring, side });
    makeLock(lock, name + '_Wave', p.hair,
      [[side * -.12, .16, -.034], [side * .063, -.02, -.01], [side * .091, -.29, .013], [side * .019, -.52, .07], [side * .081, -.69, .102]],
      .103, .072);
    makeLock(lock, name + '_Temple_Curl', p.silver,
      [[side * -.08, .108, .062], [side * .023, -.071, .114], [side * .049, -.255, .132], [side * .012, -.39, .102]],
      .055, .039);
  }
  for (const [i, offset] of [0, .051, .092].entries()) {
    makeLock(head, 'Swept_Fringe_' + i, i === 1 ? p.silver : p.hair,
      [[.15 + offset, .54 + offset * .23, -.042], [.02 + offset, .486 + offset, .249],
        [-.178 + offset, .387 + offset, .313], [-.342, .284 + offset, .220], [-.41, .17 + offset, .099]],
      .067, .065);
  }
  makeLock(head, 'Parted_Fringe', p.hair,
    [[.14, .55, -.056], [.278, .471, .216], [.363, .338, .233], [.412, .219, .108]], .086, .067);
  return locks;
}

export function crescent(parent, name, material, x, y, z, radius) {
  const shape = new THREE.Shape();
  shape.moveTo(.47, .88);
  shape.bezierCurveTo(-.93, 1.44, -1.25, -.26, -.56, -.77);
  shape.bezierCurveTo(-.26, -1.03, .18, -1.04, .56, -.77);
  shape.bezierCurveTo(-.39, -.83, -.66, .44, .47, .88);
  const moon = mesh(parent, name, new THREE.ExtrudeGeometry(shape, {
    depth: .055, bevelEnabled: true, bevelSize: .033, bevelThickness: .028, bevelSegments: 2,
  }), material, x, y, z);
  moon.scale.setScalar(radius);
  return moon;
}

function makeRobe(body, p) {
  const profile = new THREE.SplineCurve([
    [.02, .69], [.57, .73], [.53, 1.22], [.46, 1.48], [.54, 1.76], [.48, 1.91], [.23, 2.01], [.16, 2.08],
  ].map(pair => new THREE.Vector2(...pair)));
  mesh(body, 'Pleated_Velvet_Robe', surface(72, 40, (u, v) => {
    const { x: radius, y } = profile.getPoint(v);
    const t = TAU * u;
    const folds = Math.sin(8 * t + v * 2.9) * (.028 - .013 * v) + .012 * Math.cos(t * 13 - v * 3);
    return [Math.sin(t) * (radius + folds), y, Math.cos(t) * (radius + folds) * .65 - .035];
  }, true), p.robe);
  ellipsoid(body, 'Neck', p.skin, 0, 2.112, -.013, .141, .235, .139);
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Left' : 'Right';
    const edge = [[.14, 2.15, .109], [.27, 2.078, .208], [.30, 1.932, .262], [.223, 1.761, .324], [.102, 1.624, .323]];
    const lapel = new THREE.CatmullRomCurve3(edge.map(([x, y, z]) => vector(side * x, y, z)));
    const panel = surface(16, 24, (u, v) => {
      const center = lapel.getPoint(v);
      const width = Math.sin(v ** .65 * Math.PI) * .171;
      center.x += side * (u - .5) * width;
      center.z += Math.sin(u * Math.PI) * .041 * (width / .171);
      return center.toArray();
    });
    // The lapels are open panels and curl away from the shoulder on either side.
    mesh(body, name + '_Silk_Lapel', panel, p.lining).material.side = THREE.DoubleSide;
    curve(body, name + '_Lapel_Piping', p.gold, edge.map(([x, y, z]) => [side * x, y, z + .03]), .009);
    curve(body, name + '_Shoulder_Seam', p.collar,
      [[side * .163, 2.062, -.067], [side * .368, 1.999, .082], [side * .471, 1.91, .145]], .015);
  }
  const brooch = crescent(body, 'Crescent_Brooch', p.gold, -.018, 1.654, .361, .071);
  brooch.rotation.z = -.34;
  ellipsoid(body, 'Brooch_Amethyst', p.stone, .027, 1.654, .382, .041, .049, .028);
}

const SLEEVE_JOINTS = 6;
export const ARM_LENGTHS = { upper: .52, lower: .55 };
const SLEEVE_LENGTH = ARM_LENGTHS.upper + ARM_LENGTHS.lower;
const SLEEVE_ROWS = 30;
const SLEEVE_SIDES = 30;

function makeFinger(hand, p, name, x, length, spread, y = -.003, z = .112) {
  const base = group(hand, name, x, y, z);
  base.rotation.y = spread;
  const tip = group(base, name + '_Distal', 0, 0, length * .55);
  ellipsoid(base, name + '_Proximal', p.skin, 0, 0, length * .255, .022, .024, length * .34);
  ellipsoid(tip, name + '_Pad', p.skin, 0, 0, length * .23, .017, .019, length * .30);
  ellipsoid(tip, name + '_Nail', p.nail, 0, .015, length * .31, .012, .005, length * .145);
  return { base, tip, spread };
}

function makeArm(body, p, side) {
  const name = side < 0 ? 'Left' : 'Right';
  const rig = new THREE.Bone();
  rig.name = name + '_Sleeve_Rig';
  const bones = [rig];
  for (let i = 0; i < SLEEVE_JOINTS; i++) {
    const joint = new THREE.Bone();
    joint.name = name + '_Sleeve_Joint_' + i;
    joint.position.y = i * SLEEVE_LENGTH / (SLEEVE_JOINTS - 1);
    rig.add(joint);
    bones.push(joint);
  }
  const geometry = surface(SLEEVE_SIDES, SLEEVE_ROWS, (u, t) => {
    const a = u * TAU;
    const radius = .175 - .082 * t + .023 * gaussian(0, t - .88, 1, .16)
      + (.010 + .009 * t) * Math.sin(a * 6 + t * 6) + .004 * Math.sin(a * 11 - t * 8);
    const shoulderCap = .05 + .95 * Math.sin(Math.min(1, t * 8) * Math.PI / 2);
    return [Math.sin(a) * radius * shoulderCap, SLEEVE_LENGTH * t, Math.cos(a) * radius * .94 * shoulderCap];
  }, true);
  const joints = [], weights = [];
  for (let row = 0; row <= SLEEVE_ROWS; row++) {
    const joint = row / SLEEVE_ROWS * (SLEEVE_JOINTS - 1);
    const a = Math.min(SLEEVE_JOINTS - 2, Math.floor(joint));
    const mix = joint - a;
    for (let column = 0; column < SLEEVE_SIDES; column++) {
      joints.push(a + 1, a + 2, 0, 0);
      weights.push(1 - mix, mix, 0, 0);
    }
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  const rowIndices = SLEEVE_SIDES * 6;
  geometry.addGroup(0, 27 * rowIndices, 0);
  geometry.addGroup(27 * rowIndices, 2 * rowIndices, 1);
  geometry.addGroup(29 * rowIndices, rowIndices, 2);
  const sleeve = new THREE.SkinnedMesh(geometry, [p.robe, p.lining, p.gold]);
  sleeve.name = name + '_Skinned_Sleeve';
  sleeve.frustumCulled = false;
  sleeve.add(rig);
  body.add(sleeve);
  sleeve.bind(new THREE.Skeleton(bones));

  const wrist = group(body, name + '_Hand');
  ellipsoid(wrist, name + '_Palm', p.skin, 0, 0, .041, .073, .034, .106);
  const lengths = [.104, .125, .116, .086];
  const fingers = lengths.map((length, i) => makeFinger(wrist, p, name + '_Finger_' + i, (i - 1.5) * .035, length, (i - 1.5) * .06));
  const thumb = makeFinger(wrist, p, name + '_Thumb', -side * .061, .104, -side * .70, -.012, .047);
  return { wrist, joints: bones.slice(1), fingers, thumb };
}

export const CARD_SIZE = {
  halfWidth: .166, halfLength: .239, deck: .097, packet: .043, drawn: .007,
};

function roundedCard() {
  const shape = new THREE.Shape();
  const { halfWidth: x, halfLength: y } = CARD_SIZE;
  const r = .021;
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return shape;
}

function makePacket(body, name, p, thickness) {
  const packet = group(body, name);
  const shape = roundedCard();
  const core = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 5 });
  core.rotateX(-Math.PI / 2);
  mesh(packet, name + '_Paper', core, p.paper);
  const print = new THREE.ShapeGeometry(shape, 5);
  print.rotateX(-Math.PI / 2);
  mesh(packet, name + '_Back', print, p.card, 0, thickness + .001, 0);
  const face = new THREE.ShapeGeometry(shape, 5);
  face.rotateX(Math.PI / 2);
  mesh(packet, name + '_Face', face, p.paper, 0, -.001, 0);
  const border = shape.getPoints(5).slice(0, -1).map(point => [point.x * .86, thickness + .003, -point.y * .90]);
  curve(packet, name + '_Gold_Border', p.gold, border, .0025, true);
  const mark = crescent(packet, name + '_Moon', p.gold, 0, thickness + .003, 0, .063);
  mark.rotation.x = -Math.PI / 2;
  const reverse = ring(packet, name + '_Face_Motif', p.card, .072, .005, 0, -.004, 0);
  reverse.rotation.x = Math.PI / 2;
  return packet;
}

export function sculptReader() {
  const p = palette();
  const root = new THREE.Group();
  root.name = 'Madame_Luna';
  const body = group(root, 'Breathing_Pivot', 0, 1.32, 0);
  const bust = group(body, 'Bust', 0, -1.32, 0);
  makeRobe(bust, p);
  const head = group(bust, 'Head', 0, 2.48, .033);
  makeFace(head, p);
  const eyes = [-1, 1].map(side => makeEye(head, p, side));
  curve(head, 'Spectacles_Bridge', p.gold, [[-.038, .099, .397], [0, .123, .429], [.038, .099, .397]], .008);
  const mouth = makeMouth(head, p);
  const locks = makeHair(head, p);
  const diadem = crescent(head, 'Crescent_Hairpin', p.gold, -.302, .391, .307, .092);
  diadem.rotation.z = -.63;
  const left = makeArm(bust, p, -1);
  const right = makeArm(bust, p, 1);

  return {
    root, body, bust, head, eyes, mouth, locks, left, right,
    deck: makePacket(bust, 'Deck_Anchor', p, CARD_SIZE.deck),
    packet: makePacket(bust, 'Shuffle_Packet', p, CARD_SIZE.packet),
    drawn: makePacket(bust, 'Drawn_Card', p, CARD_SIZE.drawn),
  };
}
