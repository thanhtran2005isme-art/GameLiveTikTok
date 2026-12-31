import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addReaderPortrait } from './TarotReaderPortrait.js';

export const vector = (x, y, z) => new THREE.Vector3(x, y, z);
const standard = (color, roughness = .88) => new THREE.MeshStandardMaterial({ color, roughness });
export function weaveTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const weave = Math.sin((x + y * .5) * Math.PI / 2);
      const cross = Math.cos((y - x * .5) * Math.PI / 2);
      const index = 4 * (y * size + x);
      pixels.set([128 + 15 * weave, 128 + 13 * cross, 252, 255], index);
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 4);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function skinTexture() {
  const size = 96;
  const pixels = new Uint8Array(size * size * 4);
  let state = 1571;
  function grain() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state >>> 16) & 255;
  }
  for (let i = 0; i < pixels.length; i += 4) {
    pixels.set([115 + (grain() % 26), 115 + (grain() % 26), 254, 255], i);
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 4);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const fabric = (color, sheenColor, normalMap) => new THREE.MeshPhysicalMaterial({
  color, roughness: .91, sheen: .42, sheenColor, sheenRoughness: .84,
  normalMap, normalScale: new THREE.Vector2(.40, .40),
});

function cardMaterials() {
  return {
    gold: new THREE.MeshStandardMaterial({ color: 0xb89960, roughness: .53, metalness: .52 }),
    paper: standard(0xbba881), card: standard(0x192c27),
  };
}

function palette() {
  const weave = weaveTexture();
  return {
    skin: standard(0xa67c68, .85),
    face: new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: .76, specularIntensity: .25,
      normalMap: skinTexture(), normalScale: new THREE.Vector2(.19, .19),
    }),
    lip: standard(0x965d53, .81), crease: standard(0x472823, .94), lid: standard(0xab7b64),
    hair: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }),
    brow: standard(0x443b34, .88),
    eye: standard(0xbeb4a4, .45), iris: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }),
    pupil: standard(0x1c1511, .58), glint: new THREE.MeshBasicMaterial({ color: 0xe1c6a0 }),
    robe: fabric(0x263a33, 0x556a5a, weave), lining: fabric(0x432e28, 0x775041, weave),
    collar: fabric(0x3e584c, 0x779181, weave),
    thread: standard(0x817250),
    ...cardMaterials(),
    stone: standard(0x426c61, .48),
    nail: standard(0xbd9584, .73),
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
  const positions = [], indices = [], uvs = [];
  const stride = columns + (closed ? 0 : 1);
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column < stride; column++) {
      positions.push(...point(column / columns, row / rows));
      uvs.push(column / columns, row / rows);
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
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const TAU = Math.PI * 2;
const gaussian = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2 + (y / sy) ** 2));

function faceWidth(y) {
  return .401 + .030 * gaussian(0, y + .07, 1, .17) - .047 * gaussian(0, y + .34, 1, .135);
}

function faceDepth(x, y) {
  const side = Math.abs(x);
  const shape = Math.sqrt(Math.max(0, 1 - (y / .55) ** 2 - (x / faceWidth(y)) ** 2));
  const bridge = .071 * gaussian(x + .006, y + .027, .053, .162);
  const tip = .063 * gaussian(x + .004, y + .106, .062, .048);
  const alae = .037 * gaussian(side - .064, y + .122, .031, .029);
  const nostrils = .018 * gaussian(side - .048, y + .150, .021, .010);
  const cheeks = .034 * gaussian(side - .235, y + .074, .129, .118);
  const sockets = .043 * gaussian(side - .159, y - .067, .108, .059);
  const brow = .023 * gaussian(side - .147, y - .155, .132, .047);
  const philtrum = .008 * gaussian(x, y + .196, .017, .034);
  const muzzle = .032 * gaussian(x, y + .252, .165, .085);
  const chin = .045 * gaussian(x + .005, y + .389, .153, .092);
  const fold = .005 * gaussian(side - .114 + (y + .21) * .43, y + .201, .017, .058);
  return .335 * shape + bridge + tip + alae - nostrils + cheeks - sockets + brow - philtrum + muzzle + chin - fold;
}

const FACE_SHAPES = ['WarmSmile', 'SoftOpen'];

function expressionPoint([x, y, z], shape) {
  if (z < 0) return [x, y, z];
  if (shape === 'WarmSmile') {
    const cheek = gaussian(Math.abs(x) - .194, y + .142, .097, .106);
    const corner = gaussian(Math.abs(x) - .120, y + .251, .061, .069);
    return [x * (1 + .018 * corner), y + .023 * cheek + .006 * corner, z + .015 * cheek];
  }
  if (shape === 'SoftOpen') {
    const jaw = gaussian(x, y + .393, .229, .137);
    return [x * (1 - .032 * jaw), y - .036 * jaw, z - .016 * jaw];
  }
  return [x, y, z];
}

function makeFace(head, p) {
  const skin = new THREE.Color(0xba8c78);
  const blush = new THREE.Color(0xa36456);
  const shade = new THREE.Color(0x8c6b60);
  const jaw = new THREE.Color(0xaa7c62);
  const colors = [];
  const geometry = surface(122, 100, (u, v) => {
    const angle = u * TAU;
    const y = -.549 * Math.cos(v * Math.PI);
    const breadth = Math.sin(v * Math.PI);
    const x = Math.sin(angle) * breadth * faceWidth(y);
    const front = Math.cos(angle) >= 0;
    const grain = Math.sin(x * 139 + y * 97) * Math.sin(y * 117 - x * 103);
    const z = front ? faceDepth(x, y) : Math.cos(angle) * breadth * .31;
    const color = skin.clone();
    if (front) {
      color.lerp(blush, .35 * gaussian(Math.abs(x) - .229, y + .095, .12, .091));
      color.lerp(blush, .17 * gaussian(x, y + .107, .112, .050));
      color.lerp(shade, .40 * gaussian(Math.abs(x) - .16, y - .037, .104, .041));
      color.lerp(jaw, .37 * gaussian(Math.abs(x) - .16, y + .365, .21, .114));
      color.multiplyScalar(.985 + grain * .037 + Math.sin(x * 34 + y * 17) * .018);
    }
    colors.push(color.r, color.g, color.b);
    return [x, y, z + (front ? grain * .00065 : 0)];
  }, true);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const base = geometry.getAttribute('position');
  const targets = FACE_SHAPES.map(name => {
    const target = new THREE.BufferGeometry();
    target.setIndex(geometry.index);
    const position = base.clone();
    position.name = name;
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(i, ...expressionPoint([base.getX(i), base.getY(i), base.getZ(i)], name));
    }
    target.setAttribute('position', position);
    target.computeVertexNormals();
    return target;
  });
  geometry.morphAttributes.position = targets.map(target => target.getAttribute('position'));
  geometry.morphAttributes.normal = targets.map(target => target.getAttribute('normal'));
  targets.forEach(target => target.dispose());
  return mesh(head, 'Face', geometry, p.face);
}

function onFace(x, y, offset = .006) {
  return [x, y, faceDepth(x, y) + offset];
}

function makeIris(gaze, p) {
  const colors = [];
  const amber = new THREE.Color(0x97714c);
  const umber = new THREE.Color(0x382b21);
  const iris = surface(48, 8, (u, v) => {
    const theta = u * TAU;
    const detail = .5 + .23 * Math.sin(theta * 19 + v * 5) + .17 * Math.sin(theta * 37 - v * 9);
    const color = umber.clone().lerp(amber, detail * Math.sin(Math.PI * v) ** .56);
    colors.push(color.r, color.g, color.b);
    const radius = .030 * (1 - v);
    return [radius * Math.cos(theta), radius * Math.sin(theta), .007 * v];
  }, true);
  iris.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mesh(gaze, gaze.name + '_Iris', iris, p.iris);
  ellipsoid(gaze, gaze.name + '_Pupil', p.pupil, 0, 0, .007, .013, .013, .0035);
  ellipsoid(gaze, gaze.name + '_Catchlight', p.glint, -.010, .009, .008, .0045, .0032, .001);
}

function makeEye(head, p, side) {
  const x = side * .151, y = .071 + side * .003, z = faceDepth(x, y);
  const name = side < 0 ? 'Left_Eye' : 'Right_Eye';
  const eye = group(head, name, x, y, z);
  const opening = (u, top) => {
    const arch = Math.sin(Math.PI * u) ** .82;
    return [(u * 2 - 1) * .090, (u - .5) * .013 * side + arch * (top ? .034 : -.022)];
  };
  const point = (u, v) => {
    const [dx, low] = opening(u, false);
    const [, high] = opening(u, true);
    const dy = THREE.MathUtils.lerp(low, high, v);
    const dome = .019 * Math.sin(Math.PI * u) * (.55 + .45 * Math.sin(Math.PI * v));
    return [dx, dy, faceDepth(x + dx, y + dy) - z + .003 + dome];
  };
  mesh(eye, name + '_Sclera', surface(30, 12, point), p.eye);
  for (const upper of [true, false]) {
    const path = Array.from({ length: 13 }, (_, i) => point(i / 12, upper ? 1 : 0));
    const lid = curve(eye, name + (upper ? '_Lash_Line' : '_Lower_Lid'), upper ? p.brow : p.lid, path, upper ? .0055 : .0048);
    lid.scale.z = 1.02;
  }
  const gaze = group(eye, name + '_Gaze', 0, .004, .021);
  makeIris(gaze, p);
  const browPath = new THREE.SplineCurve(
    [[.075, .133], [.130, .159], [.193, .173], [.249, .152]]
      .map(([bx, by]) => new THREE.Vector2(side * bx, by)),
  );
  const brow = group(head, name + '_Brow');
  const fibers = [];
  for (let i = 0; i < 30; i++) {
    const t = .035 + i / 32;
    const point = browPath.getPoint(t);
    const end = browPath.getPoint(Math.min(1, t + .055));
    const tip = .019 * Math.sin(Math.PI * t) + .007;
    const hair = new THREE.QuadraticBezierCurve3(
      vector(...onFace(point.x, point.y - tip * .4, .005)),
      vector(...onFace(point.x + side * .007, point.y + tip * .78, .007)),
      vector(...onFace(end.x + side * .009, end.y + tip * .49, .005)),
    );
    fibers.push(new THREE.TubeGeometry(hair, 4, .0025 - t * .001, 4, false));
  }
  mesh(brow, name + '_Brow_Fibers', mergeGeometries(fibers), p.brow);
  fibers.forEach(geometry => geometry.dispose());
  return { eye, gaze, brow, side };
}

function makeMouth(head, p) {
  const expressions = [
    { name: 'Rest', width: .114, corners: .003, opening: .003 },
    { name: 'WarmSmile', width: .135, corners: .031, opening: .010 },
    { name: 'SoftOpen', width: .121, corners: .012, opening: .037 },
  ];
  const build = ({ name, width, corners, opening }, surfacePart) => surface(32, 8, (u, v) => {
    const across = 2 * u - 1;
    const arch = Math.sin(Math.PI * u);
    const x = width * across;
    const center = -.247 + corners * across ** 2 + corners * .13 * across;
    const top = center + opening * arch * .22;
    const bottom = center - opening * arch * .78;
    const cupid = 1 - .32 * gaussian(0, u - .5, 1, .11);
    if (surfacePart === 'Recess') return expressionPoint(onFace(x, THREE.MathUtils.lerp(bottom, top, v), .007), name);
    const y = surfacePart === 'Upper'
      ? top + v * arch * .021 * cupid
      : bottom - (1 - v) * arch * .021;
    const innerEdge = surfacePart === 'Upper' ? 1 - v : v;
    return expressionPoint(onFace(x, y, .008 + arch * (.010 * innerEdge + .008 * Math.sin(Math.PI * v))), name);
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

const HAIR_ROOT = new THREE.Color(0x443e37);
const HAIR_SILVER = new THREE.Color(0xb8b5ab);
const HAIR_ASH = new THREE.Color(0x716b5e);

function hairColor(stripe, along, light = 1) {
  const silver = .41 + .23 * Math.sin(stripe * 83) + .17 * Math.sin(stripe * 239);
  const color = HAIR_ROOT.clone().lerp(HAIR_SILVER, silver * (.57 + .43 * along));
  return color.lerp(HAIR_ASH, .20).multiplyScalar(light);
}

function hairSurface(columns, rows, point) {
  const colors = [];
  const geometry = surface(columns, rows, (u, v) => {
    const { position, color } = point(u, v);
    colors.push(color.r, color.g, color.b);
    return position.toArray();
  }, true);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function makeLock(parent, name, material, points, width, depth, tint) {
  const path = new THREE.CatmullRomCurve3(points.map(point => vector(...point)));
  const geometry = hairSurface(36, 34, (u, v) => {
    const center = path.getPoint(v);
    const tangent = path.getTangent(v);
    const side = vector(-tangent.y, tangent.x, 0).normalize();
    const taper = Math.max(.008, (Math.sin(Math.PI * v ** .74) ** .70));
    const stripes = Math.sin(u * TAU * 11 + v * 3.1) + .35 * Math.cos(u * TAU * 17 - v * 2.9);
    center.addScaledVector(side, -Math.sin(u * TAU) * width * taper);
    center.z += Math.cos(u * TAU) * (depth + .0026 * stripes) * taper;
    return { position: center, color: hairColor(u + tint + .012 * v, v, .92 + .11 * stripes) };
  });
  mesh(parent, name, geometry, material);
}

function makeHair(head, p) {
  const cap = hairSurface(108, 38, (u, v) => {
    const theta = u * TAU;
    const front = Math.max(0, Math.cos(theta)) ** .68;
    const edge = 2.37 - 1.40 * front + .022 * Math.sin(theta * 4);
    const phi = edge * (1 - v);
    const spread = Math.sin(phi);
    const wave = .0035 * Math.sin(theta * 23 + phi * 8);
    const position = vector((.423 + wave) * Math.sin(theta) * spread,
      (.584 + wave) * Math.cos(phi) + .027, (.352 + wave) * Math.cos(theta) * spread - .023);
    return { position, color: hairColor(u + .06 * Math.sin(phi), 1 - v) };
  });
  mesh(head, 'Scalp_Salt_and_Pepper', cap, p.hair);
  const bun = hairSurface(64, 28, (u, v) => {
    const a = u * TAU;
    const y = -.21 * Math.cos(v * Math.PI);
    const width = Math.sin(Math.PI * v);
    const curl = Math.sin(a * 7 + v * 7);
    return {
      position: vector(.276 * width * Math.sin(a) - .025 + .006 * curl, y + .194, -.342 + .222 * width * Math.cos(a)),
      color: hairColor(u + .04 * v, v, .98 + .10 * curl),
    };
  });
  mesh(head, 'Gathered_Low_Bun', bun, p.hair);

  const locks = [];
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Left' : 'Right';
    const ear = ellipsoid(head, name + '_Ear', p.skin, side * .393, -.051, -.019, .059, .100, .053);
    ear.rotation.z = -side * .22;
    ellipsoid(head, name + '_Concha', p.lid, side * .419, -.056, .020, .018, .055, .010);
    const earring = group(head, name + '_Earring', side * .411, -.135, .040);
    ring(earring, name + '_Ear_Hoop', p.gold, .032, .005, 0, -.024, 0).scale.y = 1.25;
    ellipsoid(earring, name + '_Stone_Drop', p.stone, 0, -.065, .008, .014, .025, .012);
    const lock = group(head, name + '_Loose_Temple', side * .361, .314, .084);
    locks.push({ lock, earring, side });
    const endY = side < 0 ? -.69 : -.52;
    for (let i = 0; i < 3; i++) {
      makeLock(lock, name + '_Fine_Lock_' + i, p.hair,
        [[side * (-.045 + i * .023), .12, -.055], [side * (.034 + i * .015), -.115, .091],
          [side * (.058 + i * .016), -.272, .087], [side * (.018 + i * .025), -.44, .078],
          [side * (.047 + i * .030), endY + i * .055, .044]], .028, .021, i / 4 + side * .14);
    }
  }
  // Low-profile sections sweep away from the part and blend into the scalp.
  for (let i = 0; i < 5; i++) {
    const lift = i * .024;
    makeLock(head, 'Swept_Left_' + i, p.hair,
      [[.122 + lift, .537 + lift * .20, -.031 - lift], [.035 + lift * .7, .468 + lift, .212 - lift * .56],
        [-.176 + lift * .4, .381 + lift, .289 - lift * .62], [-.348 + lift * .13, .292 + lift, .194 - lift * .56],
        [-.403 + lift * .13, .108 + lift * .40, .038 - lift]], .052, .029, .2 + lift);
    makeLock(head, 'Swept_Right_' + i, p.hair,
      [[.106 + lift, .526 + lift * .23, -.008 - lift], [.245 + lift * .4, .417 + lift, .205 - lift * .53],
        [.367 + lift * .23, .264 + lift, .153 - lift * .80], [.403 + lift * .11, .086 + lift, -.032 - lift]], .048, .027, .4 + lift);
  }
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
    [.06, .70], [.56, .74], [.50, 1.25], [.439, 1.48], [.534, 1.72],
    [.556, 1.88], [.415, 1.99], [.139, 2.105],
  ].map(pair => new THREE.Vector2(...pair)));
  mesh(body, 'Woven_Tailored_Coat', surface(80, 48, (u, v) => {
    const { x: radius, y } = profile.getPoint(v);
    const t = TAU * (u + .5);
    const folds = (.020 - .011 * v) * Math.sin(t * 6 + v * 3.1) + .010 * Math.cos(t * 12 - v * 5);
    return [Math.sin(t) * (radius + folds), y, Math.cos(t) * (radius + folds) * .65 - .035];
  }, true), p.robe);
  ellipsoid(body, 'Neck', p.skin, 0, 2.106, .012, .116, .214, .127);
  const scarf = new THREE.CatmullRomCurve3([
    vector(-.13, 2.105, .080), vector(-.092, 2.077, .183),
    vector(.018, 2.051, .197), vector(.134, 2.099, .089),
  ]);
  const scarfPanel = surface(26, 16, (u, v) => {
    const point = scarf.getPoint(u);
    point.y -= (1 - v) * (.061 + .040 * Math.sin(Math.PI * u));
    point.z += .013 * Math.sin(v * Math.PI * 3 + u) - (1 - v) * .005;
    return point.toArray();
  });
  p.lining.side = THREE.DoubleSide;
  p.collar.side = THREE.DoubleSide;
  mesh(body, 'Folded_Scarf', scarfPanel, p.lining);
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Left' : 'Right';
    const inner = new THREE.CatmullRomCurve3([
      [.112, 2.117, .089], [.200, 2.024, .172], [.204, 1.925, .269],
      [.139, 1.778, .322], [.041, 1.602, .308],
    ].map(([x, y, z]) => vector(side * x, y + side * .012, z)));
    const outer = new THREE.CatmullRomCurve3([
      [.150, 2.12, .038], [.302, 2.031, .141], [.373, 1.917, .227],
      [.242, 1.768, .326], [.103, 1.577, .324],
    ].map(([x, y, z]) => vector(side * x, y, z)));
    mesh(body, name + '_Tailored_Lapel', surface(18, 32, (u, v) => {
      const row = 1 - v;
      const p = inner.getPoint(row).lerp(outer.getPoint(row), u);
      p.z += Math.sin(Math.PI * u) * (.031 - .012 * row);
      return p.toArray();
    }), p.collar);
    curve(body, name + '_Lapel_Edge', p.robe,
      outer.getPoints(9).map(point => point.add(vector(0, 0, .005)).toArray()), .0045);
    const stitching = [];
    for (let i = 0; i < 19; i++) {
      const start = .10 + i * .043;
      const stitch = new THREE.LineCurve3(inner.getPoint(start).add(vector(0, 0, .004)),
        inner.getPoint(start + .018).add(vector(0, 0, .004)));
      stitching.push(new THREE.TubeGeometry(stitch, 1, .0019, 4, false));
    }
    mesh(body, name + '_Lapel_Stitches', mergeGeometries(stitching), p.thread);
    stitching.forEach(geometry => geometry.dispose());

    const embroidery = [];
    for (let i = 0; i < 13; i++) {
      const t = .26 + i * .045;
      const anchor = inner.getPoint(t).lerp(outer.getPoint(t), .53).add(vector(0, 0, .032 - .010 * t));
      const stem = new THREE.QuadraticBezierCurve3(
        anchor.clone().add(vector(-side * .014, -.008, -.002)),
        anchor.clone().add(vector(-side * .005, .012, .002)),
        anchor.clone().add(vector(side * .019, .028, -.004)),
      );
      embroidery.push(new THREE.TubeGeometry(stem, 6, .0022, 4, false));
    }
    mesh(body, name + '_Lapel_Embroidery', mergeGeometries(embroidery), p.thread);
    embroidery.forEach(geometry => geometry.dispose());
  }
  for (const [i, y, z] of [[0, 1.60, .337], [1, 1.429, .281], [2, 1.266, .286]]) {
    ellipsoid(body, 'Aged_Brass_Button_' + i, p.gold, .035, y, z, .026, .026, .011);
  }
  const brooch = crescent(body, 'Scarf_Crescent', p.gold, .022, 2.009, .211, .034);
  brooch.rotation.z = -.36;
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
    const a = (u + .5) * TAU;
    const radius = .154 - .079 * t + .014 * gaussian(0, t - .83, 1, .13)
      + (.007 + .012 * t) * Math.sin(a * 5 + t * 4.4) + .004 * Math.sin(a * 13 - t * 9);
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
  const sleeve = new THREE.SkinnedMesh(geometry, [p.robe, p.collar, p.thread]);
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
export const LUNA_CARD_SIZE = { ...CARD_SIZE, deck: .040, packet: .016, drawn: .0026 };
export const SHUFFLE_PAPERS = 12;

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

function paperEdges(thickness) {
  const layers = Math.round(thickness / .0015);
  const data = new Uint8Array(layers * 4 * 4);
  for (let i = 0; i < layers * 4; i++) {
    const shade = [161, 193, 211, 203][i % 4] - (i % 7);
    data.set([shade, shade - 12, shade - 26, 255], i * 4);
  }
  const map = new THREE.DataTexture(data, 1, layers * 4);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map, roughness: .92 });
}

function makePacket(body, name, p, thickness, layered) {
  const packet = group(body, name);
  const shape = roundedCard();
  const core = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 5 });
  const edge = layered && thickness >= .010 ? paperEdges(thickness) : p.paper;
  if (edge !== p.paper) {
    const positions = core.getAttribute('position');
    const uv = core.getAttribute('uv');
    for (let i = core.groups[1].start; i < positions.count; i++) uv.setXY(i, .5, positions.getZ(i) / thickness);
  }
  core.rotateX(-Math.PI / 2);
  mesh(packet, name + '_Paper', core, [p.paper, edge]);
  const print = new THREE.ShapeGeometry(shape, 5);
  print.rotateX(-Math.PI / 2);
  const printGap = layered ? .00025 : .001;
  mesh(packet, name + '_Back', print, p.card, 0, thickness + printGap, 0);
  const face = new THREE.ShapeGeometry(shape, 5);
  const vertices = face.getAttribute('position');
  const uv = face.getAttribute('uv');
  for (let i = 0; i < vertices.count; i++) {
    // After the prop turns, the heading is on the edge facing away from the camera.
    uv.setXY(i, .5 - vertices.getX(i) / (2 * CARD_SIZE.halfWidth), .5 - vertices.getY(i) / (2 * CARD_SIZE.halfLength));
  }
  face.rotateX(Math.PI / 2);
  mesh(packet, name + '_Face', face, p.paper, 0, -printGap, 0);
  const detailGap = layered ? .001 : .003;
  const border = shape.getPoints(5).slice(0, -1).map(point => [point.x * .86, thickness + detailGap, -point.y * .90]);
  curve(packet, name + '_Gold_Border', p.gold, border, layered ? .0009 : .0025, true);
  const mark = crescent(packet, name + '_Moon', p.gold, 0, thickness + detailGap, 0, .063);
  mark.rotation.x = -Math.PI / 2;
  if (layered) mark.scale.z *= .20;
  const reverse = ring(packet, name + '_Face_Motif', p.card, .072, layered ? .0012 : .005, 0, layered ? -.0008 : -.004, 0);
  reverse.rotation.x = Math.PI / 2;
  return packet;
}

function buildReaderRig(p, size = CARD_SIZE) {
  const root = new THREE.Group();
  root.name = 'Madame_Luna';
  const body = group(root, 'Breathing_Pivot', 0, 1.32, 0);
  const bust = group(body, 'Bust', 0, -1.32, 0);
  return {
    root, body, bust,
    deck: makePacket(bust, 'Deck_Anchor', p, size.deck, size === LUNA_CARD_SIZE),
    packet: makePacket(bust, 'Shuffle_Packet', p, size.packet, size === LUNA_CARD_SIZE),
    drawn: makePacket(bust, 'Drawn_Card', p, size.drawn, size === LUNA_CARD_SIZE),
  };
}

export function createReaderRig() {
  const rig = buildReaderRig(cardMaterials(), LUNA_CARD_SIZE);
  const shufflePapers = Array.from({ length: SHUFFLE_PAPERS }, (_, index) => {
    const paper = rig.drawn.clone();
    paper.name = 'Riffle_Card_' + (index + 1);
    paper.visible = false;
    rig.bust.add(paper);
    return paper;
  });
  return { ...rig, shufflePapers };
}

export function sculptReader(portrait) {
  const p = palette();
  if (portrait?.brocade) {
    p.robe.name = 'Luna_Forest_Brocade';
    p.robe.map = portrait.brocade;
    p.robe.color.set(0xf4e9d7);
    p.robe.emissiveMap = portrait.brocade;
    p.robe.emissive.set(0x9d957f);
    p.robe.emissiveIntensity = 1.15;
    p.robe.sheenColor.set(0x586454);
  }
  const rig = buildReaderRig(p);
  const { bust } = rig;
  makeRobe(bust, p);
  const head = group(bust, 'Head', 0, 2.465, .047);
  let photoFace = null;
  let eyes = [], mouth = [], locks = [];
  let expressions;
  if (portrait) {
    photoFace = addReaderPortrait(head, portrait);
    expressions = [photoFace];
  } else {
    head.scale.set(.79, .87, .85);
    const face = makeFace(head, p);
    eyes = [-1, 1].map(side => makeEye(head, p, side));
    mouth = makeMouth(head, p);
    expressions = [face, ...mouth];
    locks = makeHair(head, p);
  }
  const left = makeArm(bust, p, -1);
  const right = makeArm(bust, p, 1);

  return {
    ...rig, head, photoFace, eyes, mouth, expressions, locks, left, right,
  };
}
