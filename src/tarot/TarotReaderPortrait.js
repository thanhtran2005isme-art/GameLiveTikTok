import * as THREE from 'three';

export const READER_PORTRAIT_URL = '/assets/tarot/host/luna-portrait.webp';
const BROCADE_URL = '/assets/tarot/host/luna-brocade.webp';
const MESH_URL = '/assets/tarot/host/luna-portrait-mesh.json';
const MORPHS = ['WarmSmile', 'SoftOpen', 'BlinkLeft', 'BlinkRight', 'LookDown'];
const gaussian = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2 + (y / sy) ** 2));

export async function loadReaderPortrait() {
  const response = await fetch(MESH_URL);
  if (!response.ok) throw new Error('Unable to load the Luna portrait mesh (' + response.status + ')');
  const geometry = await response.json();
  const loader = new THREE.TextureLoader();
  const texture = await loader.loadAsync(READER_PORTRAIT_URL);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const brocade = await loader.loadAsync(BROCADE_URL).catch(error => {
    console.warn('Madame Luna brocade could not load; using the woven material.', error);
    return null;
  });
  if (brocade) {
    brocade.colorSpace = THREE.SRGBColorSpace;
    brocade.wrapS = brocade.wrapT = THREE.RepeatWrapping;
    brocade.repeat.set(1.4, 1.12);
    brocade.anisotropy = 4;
  }
  return { geometry, texture, brocade };
}

function eyeShape([outer, inner, upper, lower]) {
  return {
    x: (outer[0] + inner[0]) / 2,
    y: (upper[1] + lower[1]) / 2,
    radiusX: Math.abs(outer[0] - inner[0]) / 2,
    radiusY: Math.max(.01, (upper[1] - lower[1]) / 2),
  };
}

function eyeFalloff(x, y, eye) {
  const horizontal = Math.abs(x - eye.x) / eye.radiusX;
  const vertical = Math.abs(y - eye.y) / eye.radiusY;
  return (1 - THREE.MathUtils.smoothstep(horizontal, .78, 1.78))
    * (1 - THREE.MathUtils.smoothstep(vertical, .95, 2.55));
}

function expression(name, x, y, z, face) {
  if (name === 'WarmSmile') {
    const corner = face.corners.reduce((total, p) => total + gaussian(x - p[0], y - p[1], .061, .062), 0);
    const cheeks = face.eyes.reduce((total, eye) =>
      total + gaussian(x - eye.x, y - eye.y + .102, .078, .081), 0);
    return [x + (x - face.mouthX) * .15 * corner, y + .017 * corner + .015 * cheeks, z + .010 * cheeks];
  }
  if (name === 'SoftOpen') {
    const lower = Math.max(0, Math.min(1, (face.mouthY + .006 - y) / .028));
    const jaw = gaussian(x - face.chin[0], y - face.chin[1] - .068, .170, .173) * lower;
    return [x, y - .026 * jaw, z - .012 * jaw];
  }
  if (name === 'LookDown') {
    const nearIris = face.eyes.reduce((total, eye) => total +
      gaussian(x - eye.x, y - eye.y, eye.radiusX * .57, eye.radiusY * .83), 0);
    return [x, y - .007 * nearIris, z];
  }
  const eye = face.eyes[name === 'BlinkLeft' ? 0 : 1];
  const seam = eye.y - eye.radiusY * .35;
  return [x, y + (seam - y) * .91 * eyeFalloff(x, y, eye), z];
}

export function makeReaderPortraitGeometry(data) {
  const { positions, uvs, indices, eyes, mouth, chin } = data;
  const geometry = new THREE.BufferGeometry();
  const base = new THREE.Float32BufferAttribute(positions, 3);
  geometry.setAttribute('position', base);
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const features = {
    eyes: eyes.map(eyeShape),
    corners: mouth.slice(0, 2),
    mouthX: (mouth[0][0] + mouth[1][0]) / 2,
    mouthY: (mouth[2][1] + mouth[3][1]) / 2,
    chin,
  };
  geometry.morphAttributes.position = [];
  geometry.morphAttributes.normal = [];
  for (const name of MORPHS) {
    const target = new THREE.BufferGeometry();
    const pose = base.clone();
    pose.name = name;
    for (let i = 0; i < pose.count; i++) {
      const point = expression(name, base.getX(i), base.getY(i), base.getZ(i), features);
      pose.setXYZ(i, ...point);
    }
    target.setAttribute('position', pose);
    target.setIndex(geometry.index);
    geometry.morphAttributes.position.push(pose);
    if (name === 'WarmSmile' || name === 'SoftOpen') {
      target.computeVertexNormals();
      geometry.morphAttributes.normal.push(target.getAttribute('normal'));
    } else {
      // Keep the stitched portrait normals across the thin eyelid fold.
      geometry.morphAttributes.normal.push(geometry.getAttribute('normal').clone());
    }
    target.dispose();
  }
  return geometry;
}

export function addReaderPortrait(head, portrait) {
  const material = new THREE.MeshStandardMaterial({
    map: portrait.texture,
    color: 0xc0bdba,
    roughness: .89,
    alphaTest: .48,
    alphaToCoverage: true,
    emissiveMap: portrait.texture,
    emissive: 0x514a42,
    emissiveIntensity: .52,
    side: THREE.DoubleSide,
  });
  const face = new THREE.Mesh(makeReaderPortraitGeometry(portrait.geometry), material);
  face.name = 'Luna_Photo_Portrait';
  head.add(face);

  // Add volume behind the front projection for the stage's slight head turns.
  const back = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22),
    new THREE.MeshStandardMaterial({ color: 0x534b45, roughness: .93 }));
  back.name = 'Luna_Rear_Hair';
  back.position.set(0, .148, -.092);
  back.scale.set(.335, .424, .185);
  head.add(back);
  return face;
}
