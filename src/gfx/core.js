import * as T from 'three';

export const W = 100, H = 64, G0 = 25.5, G1 = 38.5, LIFT = 1.65, BAR = 5.6, ROUND = 0.36;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seeded = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const rim = { value: new T.Color('#ffd9a0') };
export const glow = { value: 0.12 };

export const heaven = { uDrift: { value: 0 }, uShade: { value: 0.4 }, uPool: { value: 0 } };
const HEAVEN = `uniform float uDrift, uShade, uPool;
  float puffAt(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); vec4 h = fract(sin(vec4(dot(i, vec2(41.3, 289.1)), dot(i + vec2(1, 0), vec2(41.3, 289.1)), dot(i + vec2(0, 1), vec2(41.3, 289.1)), dot(i + 1.0, vec2(41.3, 289.1)))) * 45758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  float lightAt(vec3 p){ vec2 q = (p.xz + p.y * vec2(0.6, -0.4)) * 0.031 + vec2(uDrift, uDrift * 0.4); float cloud = puffAt(q) * 0.68 + puffAt(q * 2.7 + 7.0) * 0.32; return (1.0 - uShade * smoothstep(0.5, 0.72, cloud)) * (1.0 - uPool * smoothstep(0.35, 1.15, length((p.xz - vec2(50.0, 32.0)) / vec2(64.0, 46.0)))); }`;
const LIT = T.ShaderChunk.lights_fragment_begin.replaceAll('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= heavenly;');
export function underSky(shader) {
  Object.assign(shader.uniforms, heaven);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${HEAVEN}`)
    .replace('#include <lights_fragment_begin>', `float heavenly = lightAt(cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz);\n${LIT}`);
}

export function clay(options = {}) {
  const { glow = 0.25, rough = 0.86, ...rest } = options;
  const material = new T.MeshStandardMaterial({ roughness: rough, metalness: 0, ...rest });
  material.onBeforeCompile = (shader) => {
    underSky(shader);
    shader.uniforms.uRim = rim;
    shader.uniforms.uGlow = { value: glow };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;\nuniform float uGlow;')
      .replace('#include <opaque_fragment>', `float edge = clamp(1.0 - dot(normalize(vViewPosition), normal), 0.0001, 1.0);
        outgoingLight += uRim * diffuseColor.rgb * uGlow * pow(edge, 3.0) * smoothstep(-0.2, 0.8, normal.y);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'clay';
  return material;
}

export function canvasTexture(width, height, paint, repeat) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) texture.wrapS = texture.wrapT = T.RepeatWrapping;
  return texture;
}

const FACETS = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
export function softBox(w, h, d, soft = 0.14) {
  const half = [w / 2, h / 2, d / 2], bevel = Math.min(soft, Math.min(w, h, d) * 0.3), position = [], normal = [], index = [], id = {};
  FACETS.forEach(([axis, u, v]) => [-1, 1].forEach((side) => {
    const start = position.length / 3;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => {
      const p = [0, 0, 0], n = [0, 0, 0];
      p[axis] = side * half[axis]; p[u] = a * (half[u] - bevel); p[v] = b * (half[v] - bevel); n[axis] = side;
      const signs = [0, 0, 0]; signs[axis] = side; signs[u] = a; signs[v] = b;
      id[`${axis}${signs}`] = start + i;
      position.push(...p); normal.push(...n);
    });
    index.push(...(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((k) => start + k));
  }));
  const face = (list) => {
    const at = (k, q) => position[list[k] * 3 + q], e1 = [0, 1, 2].map((q) => at(1, q) - at(0, q)), e2 = [0, 1, 2].map((q) => at(2, q) - at(0, q));
    const cross = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], out = cross[0] * at(0, 0) + cross[1] * at(0, 1) + cross[2] * at(0, 2) > 0;
    index.push(...(out ? [0, 1, 2] : [0, 2, 1]).map((k) => list[k]));
    if (list.length > 3) index.push(...(out ? [0, 2, 3] : [0, 3, 2]).map((k) => list[k]));
  };
  FACETS.forEach(([axis, u, v]) => [-1, 1].forEach((a) => [-1, 1].forEach((b) => {
    const at = (k) => { const signs = [0, 0, 0]; signs[u] = a; signs[v] = b; signs[axis] = k; return signs; };
    face([id[`${u}${at(-1)}`], id[`${v}${at(-1)}`], id[`${v}${at(1)}`], id[`${u}${at(1)}`]]);
  })));
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => [-1, 1].forEach((c) => face([0, 1, 2].map((axis) => id[`${axis}${[a, b, c]}`])))));
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

const tint = new T.Color();
const spin = new T.Matrix4();

export class Builder {
  constructor() {
    this.position = [];
    this.normal = [];
    this.color = [];
    this.index = [];
  }

  add(geometry, x, y, z, color, rotY = 0, rotX = 0, rotZ = 0) {
    if (!geometry.index) geometry.setIndex([...Array(geometry.attributes.position.count).keys()]);
    spin.makeRotationFromEuler(new T.Euler(rotX, rotY, rotZ, 'YXZ')).setPosition(x, y, z);
    geometry.applyMatrix4(spin);
    const base = this.position.length / 3;
    const { position, normal } = geometry.attributes;
    tint.set(color);
    for (let i = 0; i < position.count; i++) {
      const shade = 1 - 0.34 * Math.exp(-Math.max(position.getY(i), 0) * 0.9) * (normal.getY(i) < 0.7 ? 1 : 0);
      this.position.push(position.getX(i), position.getY(i), position.getZ(i));
      this.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      this.color.push(tint.r * shade, tint.g * shade, tint.b * shade);
    }
    for (let i = 0; i < geometry.index.count; i++) this.index.push(base + geometry.index.getX(i));
    geometry.dispose();
    return this;
  }

  box(x, y, z, w, h, d, color, rotY, rotX, rotZ) {
    return this.add(Math.min(w, h, d) < 0.32 || Math.max(w, h, d) > 60 ? new T.BoxGeometry(w, h, d) : softBox(w, h, d), x, y, z, color, rotY, rotX, rotZ);
  }

  tube(x, y, z, top, bottom, h, color, sides = 10, rotX = 0, rotZ = 0) {
    return this.add(new T.CylinderGeometry(top, bottom, h, sides), x, y, z, color, 0, rotX, rotZ);
  }

  slab(x, y, z, w, h, d, color, rotY = 0, rotX = 0, rotZ = 0) {
    return this.add(new T.BoxGeometry(w, h, d), x, y, z, color, rotY, rotX, rotZ);
  }

  leaf(x, y, z, r, color, random, squash = 0.86) {
    const geometry = new T.IcosahedronGeometry(r, 2), { position, normal } = geometry.attributes, off = random() * 40, shade = [];
    for (let i = 0; i < position.count; i++) {
      const px = position.getX(i), py = position.getY(i), pz = position.getZ(i), puff = 1 + 0.13 * Math.sin((px / r) * 5 + off) * Math.sin((py / r) * 6 + off * 2) + 0.1 * Math.sin((pz / r) * 9 + off);
      position.setXYZ(i, px * puff, py * puff * squash, pz * puff);
      normal.setXYZ(i, px / r + 0.35 * Math.sin((py / r) * 14 + off), py / r + 0.25 * Math.sin((px / r) * 13), pz / r + 0.35 * Math.sin((px / r) * 12 + off));
      shade.push(0.72 + 0.4 * clamp(py / r * 0.5 + 0.5, 0, 1) + 0.12 * (puff - 1) / 0.2);
    }
    const from = this.color.length;
    this.add(geometry, x, y, z, color);
    shade.forEach((k, i) => { for (let q = 0; q < 3; q++) this.color[from + i * 3 + q] *= k; });
    return this;
  }

  ball(x, y, z, r, color, squash = 1, detail = 10) {
    const geometry = new T.SphereGeometry(r, detail, Math.round(detail * 0.7));
    geometry.scale(1, squash, 1);
    return this.add(geometry, x, y, z, color);
  }

  mesh(options = {}) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.color, 3));
    geometry.setIndex(this.index);
    const mesh = new T.Mesh(geometry, clay({ vertexColors: true, rough: options.rough ?? 0.88 }));
    mesh.castShadow = options.cast !== false;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export function dispose(root) {
  root.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    [].concat(node.material || []).forEach((material) => {
      if (material.map) material.map.dispose();
      material.dispose();
    });
  });
}

export const sectorOf = (x, z, count) => Math.min(count - 1, Math.floor((Math.atan2(z - H / 2, x - W / 2) / (Math.PI * 2) + 0.5) * count));

export function slices(mesh, count = 10) {
  const { geometry } = mesh, place = geometry.attributes.position, index = geometry.index.array, lists = Array.from({ length: count }, () => []), group = new T.Group(), at = new T.Vector3();
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    lists[sectorOf((place.getX(a) + place.getX(b) + place.getX(c)) / 3, (place.getZ(a) + place.getZ(b) + place.getZ(c)) / 3, count)].push(a, b, c);
  }
  lists.filter((list) => list.length).forEach((list) => {
    const part = new T.BufferGeometry(), box = new T.Box3();
    Object.entries(geometry.attributes).forEach(([name, value]) => part.setAttribute(name, value));
    part.setIndex(list);
    list.forEach((id) => box.expandByPoint(at.fromBufferAttribute(place, id)));
    part.boundingBox = box;
    part.boundingSphere = box.getBoundingSphere(new T.Sphere());
    const piece = new T.Mesh(part, mesh.material);
    piece.castShadow = mesh.castShadow;
    piece.receiveShadow = mesh.receiveShadow;
    group.add(piece);
  });
  return group;
}
