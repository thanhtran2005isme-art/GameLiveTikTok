import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { CARD_SIZE, sculptReader } from './TarotReaderSculpt.js';
import { loadReaderPortrait } from './TarotReaderPortrait.js';
import { loadMrsClausReader } from './TarotReaderMrsClaus.js';
import { addReaderRoom, animateFlames, castReaderShadows, lightReader } from './TarotReaderSet.js';
import { fallbackCardPose, poseReader, READER_MOTIONS } from './TarotReaderMotion.js';
import { settledCardPose } from './TarotReaderChoreography.js';

export { DEAL_MS, DEAL_REVEAL_MS, READER_MOTIONS, poseReader } from './TarotReaderMotion.js';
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
  let motion = 'IDLE', started = mounted, index = 0, count = 3, readingSlot = null;
  let readMouth = null;
  let spread = [], spreadSize = 3, tableCards = [];
  let originalFace, cardFaces = [];
  const faceLoader = new THREE.TextureLoader();
  const faceMaterials = new Map();
  const edgeX = CARD_SIZE.halfWidth + .014;
  const edgeZ = CARD_SIZE.halfLength + .014;
  const readingOutline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-edgeX, 0, -edgeZ), new THREE.Vector3(edgeX, 0, -edgeZ),
    new THREE.Vector3(edgeX, 0, edgeZ), new THREE.Vector3(-edgeX, 0, edgeZ),
  ]), new THREE.LineBasicMaterial({ color: 0xffdb92, toneMapped: false }));
  readingOutline.visible = false;
  scene.add(readingOutline);
  let transitionSeconds = .20;

  function updateCardFace(prop, card) {
    const face = prop.getObjectByName('Drawn_Card_Face');
    const motif = prop.getObjectByName('Drawn_Card_Face_Motif');
    const artwork = faceMaterials.get(card?.imagePath);
    const printed = Boolean(artwork?.map);
    face.material = printed ? artwork : originalFace;
    face.rotation.y = printed && card.orientation === 'REVERSED' ? Math.PI : 0;
    motif.visible = !printed;
  }

  function updatePrintedFaces() {
    if (!model) return;
    updateCardFace(model.drawn, motion === 'DEAL' ? cardFaces[index] : undefined);
    tableCards.forEach((prop, slot) => updateCardFace(prop, cardFaces[slot]));
  }

  function updateTableCards() {
    tableCards.forEach((card, slot) => {
      card.visible = spread.includes(slot) && !(motion === 'DEAL' && slot === index);
      if (card.visible) {
        const pose = model.skin ? settledCardPose : fallbackCardPose;
        const { center, rotation } = pose(slot, spreadSize);
        card.position.copy(center);
        if (spreadSize === 5 && slot >= 3) card.position.y += .003;
        card.quaternion.copy(rotation);
      }
    });
    const highlighted = readingSlot === null ? undefined : tableCards[readingSlot];
    readingOutline.visible = Boolean(highlighted?.visible);
    if (highlighted?.visible) {
      readingOutline.position.copy(highlighted.position);
      readingOutline.position.y += .009;
      readingOutline.quaternion.copy(highlighted.quaternion);
    }
  }

  const mountModel = (reader, variant) => {
    if (disposed) {
      disposeTree(reader.root);
      return;
    }
    model = reader;
    castReaderShadows(model);
    animatedNodes = getAnimatedNodes(model);
    scene.add(model.root);
    originalFace = model.drawn.getObjectByName('Drawn_Card_Face').material;
    tableCards = Array.from({ length: 5 }, () => model.drawn.clone());
    scene.add(...tableCards);
    updateTableCards();
    updatePrintedFaces();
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
    if (model) poseReader(model, motion, duration, index, count, elapsed, readMouth?.(), readingSlot);
    const viewPosition = portraitCamera ? closeEye : wideEye;
    const viewTarget = portraitCamera ? closeTarget : wideTarget;
    camera.position.lerp(viewPosition, .13);
    target.lerp(viewTarget, .13);
    camera.lookAt(target);
    if (transition) {
      const mix = THREE.MathUtils.smootherstep(duration, 0, transitionSeconds);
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
    setVoice(next) {
      readMouth = next;
    },
    setSpread(slots, total) {
      spread = slots;
      spreadSize = total;
      updateTableCards();
    },
    setCardFaces(cards) {
      cardFaces = cards;
      const paths = new Set(cards.map(card => card.imagePath));
      for (const [path, material] of faceMaterials) {
        if (paths.has(path)) continue;
        material.map?.dispose();
        material.dispose();
        faceMaterials.delete(path);
      }
      for (const path of paths) {
        if (faceMaterials.has(path)) continue;
        const material = new THREE.MeshBasicMaterial({ color: 0xd9d2bd, toneMapped: false });
        faceMaterials.set(path, material);
        faceLoader.load(path, texture => {
          if (disposed || faceMaterials.get(path) !== material) {
            texture.dispose();
            return;
          }
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
          material.map = texture;
          material.needsUpdate = true;
          updatePrintedFaces();
        });
      }
      updatePrintedFaces();
    },
    setMotion(next, nextIndex = 0, nextCount = 3, nextReadingSlot = null) {
      transition = animatedNodes.map(node => ({
        node, position: node.position.clone(), quaternion: node.quaternion.clone(), scale: node.scale.clone(),
        weights: node.morphTargetInfluences?.slice(),
      }));
      transitionSeconds = nextReadingSlot !== readingSlot ? .42 : .20;
      motion = next;
      index = nextIndex;
      count = nextCount;
      readingSlot = nextReadingSlot;
      started = performance.now();
      updateTableCards();
      updatePrintedFaces();
    },
    dispose() {
      disposed = true;
      assetRequest.abort();
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', contextLost);
      cardFaces = [];
      updatePrintedFaces();
      for (const material of faceMaterials.values()) {
        material.map?.dispose();
        material.dispose();
      }
      faceMaterials.clear();
      readingOutline.geometry.dispose();
      readingOutline.material.dispose();
      disposeTree(scene);
      scene.traverse(node => { if (node.shadow) node.shadow.dispose(); });
    renderer.dispose();
    },
  };
}

function getAnimatedNodes(model) {
  const props = [model.body, model.deck, model.packet, model.drawn, ...(model.shufflePapers ?? [])];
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
  const visibleProps = new Set([model.deck, model.packet, model.drawn, ...model.shufflePapers]);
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
        channels.forEach(({ node, property }, i) => {
          const value = node[property];
          // glTF has no visibility track. Sample an almost-zero scale during hidden frames.
          const sample = property === 'scale' && visibleProps.has(node) && !node.visible ? [.0001, .0001, .0001] :
            Array.isArray(value) ? value : value.toArray();
          values[i].push(...sample);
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
    for (const prop of visibleProps) {
      if (!prop.visible) {
        prop.visible = true;
        prop.scale.setScalar(.0001);
      }
    }
    model.root.updateMatrixWorld(true);
    return await new GLTFExporter().parseAsync(model.root, { binary: true, trs: true, animations: clips, onlyVisible: false });
  } finally {
    disposeTree(model.root);
  }
}
