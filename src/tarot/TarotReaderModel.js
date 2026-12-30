import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { sculptReader } from './TarotReaderSculpt.js';
import { loadReaderPortrait } from './TarotReaderPortrait.js';
import { loadMrsClausReader } from './TarotReaderMrsClaus.js';
import { addReaderRoom, animateFlames, castReaderShadows, lightReader } from './TarotReaderSet.js';
import { poseReader, READER_MOTIONS } from './TarotReaderMotion.js';
import { lunaMouth } from './TarotReaderFace.js';

export { DEAL_MS, DEAL_REVEAL_MS, READER_MOTIONS, poseReader } from './TarotReaderMotion.js';
export { LUNA_GREETING } from './TarotReaderFace.js';
export { ARM_LENGTHS, CARD_SIZE } from './TarotReaderSculpt.js';
export { makeReaderPortraitGeometry } from './TarotReaderPortrait.js';

export function createReaderModel(portrait) {
  const model = sculptReader(portrait);
  poseReader(model, 'IDLE', 0);
  return model;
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
  const textures = new Set();
  for (const material of materials) {
    for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
  for (const skeleton of skeletons) skeleton.dispose();
}

export function mountTarotReader(canvas, onError, onReady) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (error) {
    throw new Error('WebGL 2 is not available: ' + String(error));
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 30);
  const wideEye = new THREE.Vector3(.32, 2.96, 6.08);
  const wideTarget = new THREE.Vector3(.045, 1.96, .54);
  const closeEye = new THREE.Vector3(.13, 2.68, 3.19);
  const closeTarget = new THREE.Vector3(.02, 2.48, .14);
  const target = wideTarget.clone();
  camera.position.copy(wideEye);
  camera.lookAt(target);
  lightReader(scene);
  const flames = addReaderRoom(scene);
  let transition = null, frame = 0, disposed = false, portraitCamera = false;
  let model = null, animatedNodes = [];
  const assetRequest = new AbortController();
  const mounted = performance.now();
  let motion = 'IDLE', started = mounted, index = 0, count = 3;
  let speechProgress = null;

  const mountModel = (reader, variant) => {
    if (disposed) {
      disposeTree(reader.root);
      return;
    }
    model = reader;
    castReaderShadows(model);
    animatedNodes = getAnimatedNodes(model);
    scene.add(model.root);
    onReady(variant);
  };
  loadMrsClausReader(assetRequest.signal).then(reader => mountModel(reader, 'mrs-claus')).catch(async error => {
    if (disposed) return;
    console.warn('Madame Luna GLB could not load; using the local fallback.', error);
    const portrait = await loadReaderPortrait().catch(() => null);
    mountModel(createReaderModel(portrait), 'fallback');
  });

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
    const speaking = speechProgress?.(now);
    if (model) poseReader(model, motion, duration, index, count, elapsed,
      speaking == null ? undefined : lunaMouth('GREET', speaking));
    const viewPosition = portraitCamera ? closeEye : wideEye;
    const viewTarget = portraitCamera ? closeTarget : wideTarget;
    camera.position.lerp(viewPosition, .13);
    target.lerp(viewTarget, .13);
    camera.lookAt(target);
    if (transition) {
      const mix = THREE.MathUtils.smootherstep(duration, 0, .20);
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
    setPortraitCamera(enabled) {
      portraitCamera = enabled;
    },
    setMotion(next, nextIndex = 0, nextCount = 3, readSpeechProgress = null) {
      transition = animatedNodes.map(node => ({
        node, position: node.position.clone(), quaternion: node.quaternion.clone(), scale: node.scale.clone(),
        weights: node.morphTargetInfluences?.slice(),
      }));
      motion = next;
      index = nextIndex;
      count = nextCount;
      speechProgress = readSpeechProgress;
      started = performance.now();
    },
    dispose() {
      disposed = true;
      assetRequest.abort();
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', contextLost);
      disposeTree(scene);
      scene.traverse(node => { if (node.shadow) node.shadow.dispose(); });
    renderer.dispose();
    },
  };
}

function getAnimatedNodes(model) {
  const props = [model.body, model.deck, model.packet, model.drawn];
  if (model.animatedNodes) return [...props, ...model.animatedNodes];
  const arms = [model.left, model.right];
  return [
    ...props, model.head,
    ...model.expressions,
    ...model.eyes.flatMap(({ eye, gaze, brow }) => [eye, gaze, brow]),
    ...model.locks.flatMap(({ earring, lock }) => [earring, lock]),
    ...arms.flatMap(arm => [arm.wrist, ...arm.joints, ...[...arm.fingers, arm.thumb].flatMap(({ base, tip }) => [base, tip])]),
  ];
}

export async function exportReaderGLB(cardIndex = 1, cardCount = 3) {
  const model = await loadMrsClausReader();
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
        poseReader(model, motion, second, cardIndex, cardCount, motion === 'IDLE' ? second : second + .9);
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
    model.root.updateMatrixWorld(true);
    return await new GLTFExporter().parseAsync(model.root, { binary: true, trs: true, animations: clips, onlyVisible: false });
  } finally {
    disposeTree(model.root);
  }
}
