import * as THREE from 'three';
import { curve, ellipsoid, group, mesh, ring, surface, vector, weaveTexture } from './TarotReaderSculpt.js';

const matte = (color, roughness = .88) => new THREE.MeshStandardMaterial({ color, roughness });

function walnutMaterial() {
  const width = 256, height = 128;
  const bytes = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width, v = y / height;
      const line = v * 69 + .58 * Math.sin(u * 7 + v * 4) + .22 * Math.sin(u * 18 + v * 25);
      const grain = .83 + .10 * Math.sin(line) + .06 * Math.cos(line * 2.7) + .036 * Math.sin(line * 7.5);
      const i = 4 * (y * width + x);
      bytes.set([86 * grain, 51 * grain, 31 * grain, 255], i);
    }
  }
  const map = new THREE.DataTexture(bytes, width, height);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map, roughness: .69, color: 0xe1cfb0 });
}

function table(room, walnut) {
  const desktop = mesh(room, 'Walnut_Table', new THREE.CylinderGeometry(1.56, 1.56, .139, 96), walnut, 0, 1.053, 1.06);
  desktop.scale.z = .60;
  desktop.receiveShadow = true;
  const bevel = ring(room, 'Rounded_Table_Lip', walnut, 1.526, .031, 0, 1.092, 1.06);
  bevel.rotation.x = Math.PI / 2;
  bevel.scale.y = .604;
  bevel.receiveShadow = true;
  const apron = mesh(room, 'Recessed_Table_Apron', new THREE.CylinderGeometry(1.50, 1.45, .167, 80), walnut, 0, .929, 1.06);
  apron.scale.z = .58;
  const cloth = new THREE.MeshPhysicalMaterial({
    color: 0x344037, roughness: .98, sheen: .55, sheenColor: 0x58705d, sheenRoughness: .94,
    normalMap: weaveTexture(), normalScale: new THREE.Vector2(.24, .24), side: THREE.DoubleSide,
  });
  const mat = mesh(room, 'Worn_Green_Table_Runner', surface(34, 42, (u, v) => {
    const x = (u - .5) * 1.81 + .018 * v;
    const z = .435 + v * 1.309;
    const folds = .0017 * Math.sin(u * 32 + v * 3) + .0015 * Math.sin(v * 11);
    return [x, 1.137 + folds, z];
  }), cloth);
  mat.receiveShadow = true;
  const thread = matte(0x6e6550);
  for (const side of [-1, 1]) {
    curve(room, 'Runner_Seam_' + side, thread,
      [[side * .874, 1.141, .466], [side * .874 + .006, 1.141, .85],
        [side * .874 + .011, 1.142, 1.29], [side * .874 + .017, 1.141, 1.719]], .0025);
  }
}

function lathe(room, name, profile, material, x, y, z) {
  return mesh(room, name, new THREE.LatheGeometry(profile.map(point => new THREE.Vector2(...point)), 36), material, x, y, z);
}

function candle(room, i, x, z, height, brass) {
  lathe(room, 'Brass_Saucer_' + i,
    [[0, 0], [.135, 0], [.148, .011], [.140, .031], [.096, .045], [.056, .066], [.052, .105], [.041, .108], [0, .09]],
    brass, x, 1.135, z).castShadow = true;
  const base = 1.237;
  const wax = matte(i ? 0xad9975 : 0xc3ad88, .79);
  lathe(room, 'Beeswax_' + i,
    [[0, 0], [.042, 0], [.043, height * .45], [.039, height], [.024, height - .012], [0, height - .017]],
    wax, x, base, z).castShadow = true;
  const drop = ellipsoid(room, 'Wax_Drip_' + i, wax, x + .027, base + height * .68, z + .028,
    .017, .073 - i * .027, .013);
  drop.rotation.z = -.13;
  curve(room, 'Charred_Wick_' + i, matte(0x332521),
    [[x, base + height - .017, z], [x + .003, base + height + .004, z], [x + .006, base + height + .012, z]],
    .004);
  const flame = group(room, 'Flame_' + i, x + .008, base + height + .038, z);
  const fire = new THREE.MeshBasicMaterial({ color: 0xffb669 });
  const core = new THREE.MeshBasicMaterial({ color: 0xffedbf });
  const tip = lathe(flame, 'Amber_Flame_' + i,
    [[0, -.038], [.018, -.025], [.020, -.001], [.012, .025], [.004, .049], [0, .055]],
    fire, 0, 0, 0);
  tip.rotation.z = -.13;
  ellipsoid(flame, 'Luminous_Core_' + i, core, 0, -.011, .012, .012, .026, .012);
  const light = new THREE.PointLight(0xffa353, .88, 2.5);
  light.position.set(x, base + height + .056, z + .12);
  room.add(light);
  return { flame, light };
}

function setProps(room) {
  const brass = new THREE.MeshStandardMaterial({ color: 0x936e43, roughness: .57, metalness: .61 });
  const flames = [
    candle(room, 0, -1.13, 1.29, .253, brass),
    candle(room, 1, -.96, 1.48, .154, brass),
  ];
  const pot = new THREE.MeshPhysicalMaterial({
    color: 0x3d5654, roughness: .38, clearcoat: .14, clearcoatRoughness: .44,
  });
  const bowl = lathe(room, 'Glazed_Stoneware_Cup',
    [[0, 0], [.074, 0], [.098, .026], [.103, .111], [.110, .128], [.102, .129],
      [.092, .109], [.083, .031], [0, .020]],
    pot, 1.113, 1.139, 1.37);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  const handle = ring(room, 'Stoneware_Handle', pot, .041, .010, 1.222, 1.210, 1.369);
  handle.scale.y = 1.19;
  mesh(room, 'Tea_Surface', new THREE.CylinderGeometry(.091, .091, .002, 36), matte(0x36261b, .39),
    1.112, 1.205, 1.369);
  const chair = matte(0x362723, .81);
  for (const side of [-1, 1]) {
    curve(room, 'Chair_Stile_' + side, chair,
      [[side * .57, 1.28, -.556], [side * .58, 1.84, -.579], [side * .49, 2.164, -.594]], .043);
  }
  curve(room, 'Chair_Top_Rail', chair,
    [[-.50, 2.169, -.595], [-.29, 2.236, -.599], [0, 2.267, -.606], [.29, 2.236, -.599], [.50, 2.169, -.595]],
    .045);
  return flames;
}

export function addReaderRoom(scene) {
  const room = group(scene, 'Reading_Room');
  const walnut = walnutMaterial();
  table(room, walnut);
  return setProps(room);
}

export function lightReader(scene) {
  scene.add(new THREE.HemisphereLight(0xc1c9b2, 0x52463a, 1.58));

  const key = new THREE.DirectionalLight(0xffddb5, 2.03);
  key.position.set(-2.65, 4.5, 3.70);
  key.target.position.copy(vector(0, 1.8, .4));
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -2.15;
  key.shadow.camera.right = 2.15;
  key.shadow.camera.top = 2.0;
  key.shadow.camera.bottom = -1.8;
  key.shadow.camera.near = .3;
  key.shadow.camera.far = 9;
  key.shadow.normalBias = .019;
  key.shadow.bias = -.00035;
  key.shadow.radius = 2.1;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight(0xb1d6eb, 1.75);
  rim.position.set(2.35, 3.6, -2.0);
  scene.add(rim);
  const bounce = new THREE.DirectionalLight(0xd6baab, .67);
  bounce.position.set(2, 1.8, 3.2);
  scene.add(bounce);
}

export function castReaderShadows(model) {
  model.root.traverse(node => {
    if (node.isSkinnedMesh || ['Face', 'Luna_Photo_Portrait', 'Scalp_Salt_and_Pepper', 'Woven_Tailored_Coat'].includes(node.name)
      || node.name.endsWith('_Palm') || node.name.endsWith('_Paper')) {
      node.castShadow = true;
    }
    if (node !== model.skin && (node.isSkinnedMesh || node.name === 'Woven_Tailored_Coat')) node.receiveShadow = true;
  });
}

export function animateFlames(flames, elapsed) {
  flames.forEach(({ flame, light }, i) => {
    const flicker = Math.sin(elapsed * 7.4 + i * 1.3) + .38 * Math.sin(elapsed * 16.7 + i * .9);
    flame.scale.y = 1 + .12 * flicker;
    flame.rotation.z = .086 * flicker;
    light.intensity = .88 + .085 * flicker;
  });
}
