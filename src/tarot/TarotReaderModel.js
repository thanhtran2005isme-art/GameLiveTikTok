import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { crescent, curve, ellipsoid, group, mesh, ring, sculptReader } from './TarotReaderSculpt.js';
import { poseReader, READER_MOTIONS } from './TarotReaderMotion.js';

export { DEAL_MS, DEAL_REVEAL_MS, READER_MOTIONS, poseReader } from './TarotReaderMotion.js';
export { ARM_LENGTHS, CARD_SIZE } from './TarotReaderSculpt.js';

export function createReaderModel() {
  const model = sculptReader();
  poseReader(model, 'IDLE', 0);
  return model;
}

function addSet(scene) {
  const matte = color => new THREE.MeshStandardMaterial({ color, roughness: .93 });
  const brass = matte(0xa47a4e);
  const fabric = new THREE.MeshPhysicalMaterial({
    color: 0x293038, roughness: .98, sheen: .65, sheenColor: 0x56636c, sheenRoughness: .86,
  });
  const table = mesh(scene, 'Velvet_Table', new THREE.CylinderGeometry(1.56, 1.57, .10, 80), fabric, 0, 1.092, 1.05);
  table.scale.z = .59;
  const rim = ring(scene, 'Table_Binding', brass, 1.556, .015, 0, 1.124, 1.05);
  rim.rotation.x = Math.PI / 2;
  rim.scale.y = .59;
  const apron = mesh(scene, 'Table_Apron', new THREE.CylinderGeometry(1.54, 1.49, .15, 80), matte(0x30212c), 0, .994, 1.05);
  apron.scale.z = .59;
  const stitch = ring(scene, 'Table_Stitching', matte(0x6d6157), 1.456, .006, 0, 1.143, 1.05);
  stitch.rotation.x = Math.PI / 2;
  stitch.scale.y = .59;

  const occult = matte(0x585753);
  for (const radius of [.26, .32]) {
    const motif = ring(scene, 'Cloth_Embroidery_' + radius, occult, radius, .004, 0, 1.144, 1.39);
    motif.rotation.x = Math.PI / 2;
  }
  const moon = crescent(scene, 'Cloth_Moon', occult, 0, 1.145, 1.39, .151);
  moon.rotation.x = -Math.PI / 2;

  const flames = [];
  const wax = matte(0xa9957c);
  const fire = new THREE.MeshBasicMaterial({ color: 0xffdaa0 });
  const ember = new THREE.MeshBasicMaterial({ color: 0xfab15b });
  for (const [i, x, y, z] of [[0, -1.17, .27, 1.20], [1, -1.02, .17, 1.48], [2, 1.19, .22, 1.17]]) {
    mesh(scene, 'Candlestick_' + i, new THREE.CylinderGeometry(.097, .116, .055, 30), brass, x, 1.166, z);
    const taper = [[0, 0], [.041, 0], [.040, y * .42], [.037, y * .95], [.031, y], [0, y]];
    mesh(scene, 'Candle_' + i, new THREE.LatheGeometry(taper.map(point => new THREE.Vector2(...point)), 24),
      wax, x, 1.19, z);
    const flame = group(scene, 'Flame_' + i, x, 1.21 + y, z);
    ellipsoid(flame, 'Flame_Outer_' + i, ember, 0, 0, 0, .024, .053, .023);
    ellipsoid(flame, 'Flame_Core_' + i, fire, 0, -.006, .011, .013, .032, .015);
    const light = new THREE.PointLight(0xffa95b, .53, 2.1);
    light.position.set(x, 1.26 + y, z + .12);
    scene.add(light);
    flames.push({ flame, light });
  }

  const backdrop = new THREE.MeshBasicMaterial({ color: 0xa28570, transparent: true, opacity: .31, depthWrite: false });
  for (const radius of [1.12, 1.21]) {
    ring(scene, 'Astral_Inlay_' + radius, backdrop, radius, radius === 1.12 ? .005 : .011, 0, 2.38, -.76);
  }
  for (let i = 0; i < 18; i++) {
    const angle = Math.PI * 2 * i / 18;
    const x = Math.cos(angle), y = Math.sin(angle);
    curve(scene, 'Astral_Tick_' + i, backdrop,
      [[x * 1.145, 2.38 + y * 1.145, -.75], [x * 1.185, 2.38 + y * 1.185, -.75]], .004);
  }
  for (const [x, y, scale] of [[-.91, 2.98, .060], [.93, 2.93, .047], [1.25, 2.40, .032], [-1.32, 2.26, .034], [.68, 3.24, .025]]) {
    curve(scene, 'Astral_Star_V_' + x, backdrop, [[x, y - scale, -.73], [x, y + scale, -.73]], .005);
    curve(scene, 'Astral_Star_H_' + x, backdrop, [[x - scale * .58, y, -.73], [x + scale * .58, y, -.73]], .004);
  }
  return flames;
}

function disposeTree(root) {
  const geometries = new Set(), materials = new Set(), skeletons = new Set();
  root.traverse(node => {
    if (!node.isMesh) return;
    geometries.add(node.geometry);
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) materials.add(material);
    if (node.isSkinnedMesh) skeletons.add(node.skeleton);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const skeleton of skeletons) skeleton.dispose();
}

function lightScene(scene) {
  scene.add(new THREE.HemisphereLight(0xdfd5e9, 0x725363, 1.35));
  for (const [color, intensity, x, y, z] of [
    [0xffe0bc, 2.43, -3, 4.3, 5],
    [0xb7bef5, 1.27, 3, 2.6, 4],
    [0xe3a7c1, 2.60, 2.3, 4.2, -3],
  ]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
}

function animateFlames(flames, elapsed) {
  flames.forEach(({ flame, light }, i) => {
    const flicker = Math.sin(elapsed * 8.7 + i * 1.3) + .43 * Math.sin(elapsed * 17 + i * .9);
    flame.scale.y = 1 + .10 * flicker;
    flame.rotation.z = .08 * flicker;
    light.intensity = .53 + .06 * flicker;
  });
}

export function mountTarotReader(canvas, onError) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (error) {
    throw new Error('WebGL 2 is not available: ' + String(error));
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 30);
  camera.position.set(.02, 3.09, 6.05);
  camera.lookAt(0, 1.975, .48);
  lightScene(scene);
  const model = createReaderModel();
  scene.add(model.root);
  const flames = addSet(scene);
  const animatedNodes = getAnimatedNodes(model);
  let transition = null, frame = 0, disposed = false;
  const mounted = performance.now();
  let motion = 'IDLE', started = mounted, index = 0, count = 3;

  function resize() {
    const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Fit the table horizontally on narrow capture windows.
    const halfAngle = Math.atan(Math.tan(15 * Math.PI / 180) * Math.max(1, 1.14 / camera.aspect));
    camera.fov = 2 * halfAngle * 180 / Math.PI;
    camera.updateProjectionMatrix();
  }

  function tick(now) {
    if (disposed) return;
    const duration = (now - started) / 1000;
    const elapsed = (now - mounted) / 1000;
    poseReader(model, motion, duration, index, count, elapsed);
    if (transition) {
      const mix = THREE.MathUtils.smoothstep(duration, 0, .18);
      transition.forEach(({ node, position, quaternion, scale, weights }) => {
        node.position.lerp(position, 1 - mix);
        node.quaternion.slerp(quaternion, 1 - mix);
        node.scale.lerp(scale, 1 - mix);
        weights?.forEach((from, i) => {
          node.morphTargetInfluences[i] = THREE.MathUtils.lerp(from, node.morphTargetInfluences[i], mix);
        });
      });
      if (mix >= 1) transition = null;
    }
    animateFlames(flames, elapsed);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const contextLost = event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    onError('WebGL context lost. Reload to retry.');
  };
  canvas.addEventListener('webglcontextlost', contextLost);
  resize();
  frame = requestAnimationFrame(tick);

  return {
    setMotion(next, nextIndex = 0, nextCount = 3) {
      transition = animatedNodes.map(node => ({
        node, position: node.position.clone(), quaternion: node.quaternion.clone(), scale: node.scale.clone(),
        weights: node.morphTargetInfluences?.slice(),
      }));
      motion = next;
      index = nextIndex;
      count = nextCount;
      started = performance.now();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', contextLost);
      disposeTree(scene);
      renderer.dispose();
    },
  };
}

function getAnimatedNodes(model) {
  const arms = [model.left, model.right];
  return [
    model.body, model.head, model.deck, model.packet, model.drawn,
    ...model.mouth,
    ...model.eyes.flatMap(({ eye, gaze, brow }) => [eye, gaze, brow]),
    ...model.locks.flatMap(({ earring, lock }) => [earring, lock]),
    ...arms.flatMap(arm => [arm.wrist, ...arm.joints, ...[...arm.fingers, arm.thumb].flatMap(({ base, tip }) => [base, tip])]),
  ];
}

export async function exportReaderGLB() {
  const model = createReaderModel();
  const nodes = getAnimatedNodes(model);
  const props = [
    ['position', THREE.VectorKeyframeTrack, 3],
    ['quaternion', THREE.QuaternionKeyframeTrack, 4],
    ['scale', THREE.VectorKeyframeTrack, 3],
  ];
  const channels = nodes.flatMap(node => {
    const transforms = props.map(([property, Track, size]) => ({ node, property, Track, size }));
    if (node.morphTargetInfluences) transforms.push({
      node, property: 'morphTargetInfluences', Track: THREE.NumberKeyframeTrack, size: node.morphTargetInfluences.length,
    });
    return transforms;
  });
  const samples = Object.entries(READER_MOTIONS).map(([motion, { clip, duration }]) => {
    const seconds = duration / 1000;
    const steps = Math.ceil(seconds * 24);
    return { motion, clip, seconds, times: Array.from({ length: steps + 1 }, (_, i) => i * seconds / steps) };
  });
  try {
    const sampled = samples.map(({ motion, clip, seconds, times }) => {
      const values = channels.map(() => []);
      for (const second of times) {
        poseReader(model, motion, second, 1, 3, motion === 'IDLE' ? second : 0);
        // glTF has no visibility track. Scale the prop down during hidden frames.
        for (const prop of [model.packet, model.drawn]) prop.scale.setScalar(prop.visible ? 1 : .0001);
        channels.forEach(({ node, property }, i) => {
          const value = node[property];
          values[i].push(...(Array.isArray(value) ? value : value.toArray()));
        });
      }
      return { clip, seconds, times, values };
    });
    const animated = channels.map(({ size }, i) => {
      const initial = sampled[0].values[i];
      return sampled.some(sample => sample.values[i].some((value, j) => Math.abs(value - initial[j % size]) > 1e-5));
    });
    const clips = sampled.map(({ clip, seconds, times, values }) => new THREE.AnimationClip(clip, seconds,
      channels.flatMap(({ node, property, Track }, i) => animated[i]
        ? [new Track(node.name + '.' + property, times, values[i])]
        : [])));
    poseReader(model, 'IDLE', 0);
    for (const prop of [model.packet, model.drawn]) {
      prop.visible = true;
      prop.scale.setScalar(.0001);
    }
    return await new GLTFExporter().parseAsync(model.root, { binary: true, trs: true, animations: clips, onlyVisible: false });
  } finally {
    disposeTree(model.root);
  }
}
