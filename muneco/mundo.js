import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { softBox, clamp, lerp, seeded, calm } from '../src/gfx/core.js';

export const GOAL = { half: 8.6, high: 7.2, deep: 5, r: 0.36 }, TILE = 5;
const COLS = 7, NEAR = 19, FAR = -3, waves = Array.from({ length: 4 }, () => new T.Vector4(0, 0, -99, 0)), clock = { value: 0 }, born = { value: 0 }, joy = { value: 0 };
let turn = 0;
export const ripple = (x, z, power) => { waves[turn++ % 4].set(x, z, clock.value, calm ? 0 : power); };
export const swell = (x, z) => waves.reduce((sum, w) => { const d = Math.hypot(x - w.x, z - w.y), s = (clock.value - w.z) * 34 - d; return s > 0 && w.w ? sum + w.w * Math.exp(-s * 0.085 - d * 0.03) * Math.sin(s * 0.34) : sum; }, 0);
const SWELL = `uniform vec4 uWave[4]; uniform float uNow, uBorn;
  float swell(vec2 p){ float y = 0.0; for (int i = 0; i < 4; i++) { float d = distance(p, uWave[i].xy), s = (uNow - uWave[i].z) * 34.0 - d; if (s > 0.0) y += uWave[i].w * exp(-s * 0.085 - d * 0.03) * sin(s * 0.34); } return y; }
  float rise(vec2 p){ float t = clamp(uBorn * 2.6 - distance(p, vec2(0.0, 78.0)) * 0.016, 0.0, 1.0), k = 1.0 - t; return -46.0 * k * k * k + sin(t * 3.14159) * 1.6 * step(0.001, t); }`;
const share = { uWave: { value: waves }, uNow: clock, uBorn: born };

const ground = (options) => {
  const material = new T.MeshStandardMaterial({ roughness: 0.86, ...options });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, share);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${SWELL} varying vec3 vSpot;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position; vec4 seat = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vSpot = (instanceMatrix * vec4(position, 1.0)).xyz; transformed.y += (swell(seat.xz) + rise(seat.xz)) / length(instanceMatrix[1].xyz);');
    if (!options.lines) return;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSpot;
      float band(float v, float at, float wide){ float d = abs(v - at) - wide, soft = fwidth(v) + 0.01; return 1.0 - smoothstep(-soft, soft, d); }
      float within(float v, float a, float b){ return step(a, v) * step(v, b); }
      float speck(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float top = smoothstep(0.35, 0.6, vSpot.y + 0.62), x = vSpot.x, z = vSpot.z, w = 0.2;
        float mark = band(z, 0.0, w) * within(x, -30.2, 30.2) + (band(x, -30.0, w) + band(x, 30.0, w)) * within(z, -0.2, 95.0);
        mark += (band(x, -21.0, w) + band(x, 21.0, w)) * within(z, 0.0, 23.2) + band(z, 23.0, w) * within(x, -21.2, 21.2);
        mark += (band(x, -13.0, w) + band(x, 13.0, w)) * within(z, 0.0, 9.2) + band(z, 9.0, w) * within(x, -13.2, 13.2);
        mark += band(length(vec2(x, z - 17.5)), 10.5, w) * step(23.2, z) + (1.0 - smoothstep(0.42, 0.5, length(vec2(x, z - 17.5))));
        mark += band(z, 72.0, w) * within(x, -30.0, 30.0) + band(length(vec2(x, z - 72.0)), 11.0, w);
        vec2 cell = floor(vSpot.xz * 1.4), inside = fract(vSpot.xz * 1.4) - 0.5; float seed = speck(cell);
        float tuft = step(0.9, seed) * (1.0 - smoothstep(0.1, 0.16, length(inside * vec2(1.0, 1.7) + (seed - 0.95) * 4.0)));
        vec3 grass = mix(diffuseColor.rgb, diffuseColor.rgb * 1.22, tuft);
        vec3 wall = mix(vec3(0.52, 0.25, 0.12), diffuseColor.rgb * 0.86, smoothstep(-1.5, -1.35, vSpot.y));
        diffuseColor.rgb = mix(wall, mix(grass, vec3(0.94, 1.0, 0.86), min(mark, 1.0)), top);`);
  };
  material.customProgramCacheKey = () => (options.lines ? 'pasto' : 'tierra');
  delete material.lines;
  return material;
};

const sky = () => { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); [[0, '#4fb4f2'], [0.42, '#a5dcf7'], [0.72, '#e6f3ee'], [1, '#ffe3c2']].forEach(([k, v]) => g.addColorStop(k, v)); x.fillStyle = g; x.fillRect(0, 0, 4, 512); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; return map; };

const tint = (shape, hex) => { const c = new T.Color(hex), n = shape.attributes.position.count, list = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(list, i * 3); shape.setAttribute('color', new T.BufferAttribute(list, 3)); shape.deleteAttribute('uv'); return shape.index ? shape.toNonIndexed() : shape; };
const brick = (w, h, d, hex, x, y, z, soft = 0.25, turnY = 0) => tint(softBox(w, h, d, soft).rotateY(turnY).translate(x, y, z), hex);
const ball = (r, hex, x, y, z, sx = 1, sy = 1, sz = 1) => tint(new T.SphereGeometry(r, 14, 9).scale(sx, sy, sz).translate(x, y, z), hex);

export class Mundo {
  constructor(canvas) {
    const renderer = (this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.NoToneMapping;
    const scene = (this.scene = new T.Scene()); scene.background = sky();
    scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.62;
    this.camera = new T.PerspectiveCamera(40, 1, 0.5, 420);
    const sun = (this.sun = new T.DirectionalLight('#ffe9c4', 2.25)); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 150 }); sun.shadow.radius = 3; sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.0004;
    scene.add(sun, sun.target);
    this.floor(); this.goal(); this.stands(); this.town(); this.fx();
  }

  put(shape, material, at) { const mesh = new T.InstancedMesh(shape, material, at.length), m = new T.Matrix4(), c = new T.Color(); at.forEach(([x, y, z, hex, k = 1], i) => { mesh.setMatrixAt(i, m.makeScale(1, k, 1).setPosition(x, y, z)); mesh.setColorAt(i, c.set(hex)); }); mesh.frustumCulled = false; mesh.receiveShadow = true; this.scene.add(mesh); return mesh; }

  floor() {
    const random = seeded(23), tiles = [], dirt = [];
    for (let i = -COLS; i <= COLS; i++) for (let j = FAR; j <= NEAR; j++) {
      const x = i * TILE, z = j * TILE + 2.5; tiles.push([x, -1.25, z, (i + j + 40) % 2 ? '#62ad3f' : '#56a138']);
      if (Math.abs(i) == COLS || j == NEAR || j == FAR) { dirt.push([x, -4.9, z, '#a2623a']); if (random() < 0.7) dirt.push([x, -9.6, z, '#8c5130']); if (random() < 0.3) dirt.push([x, -14.2, z, '#77432a']); }
    }
    this.put(softBox(TILE - 0.07, 2.5, TILE - 0.07, 0.24), ground({ lines: true }), tiles);
    this.put(softBox(TILE - 0.1, 4.7, TILE - 0.1, 0.45), ground({}), dirt);
    this.bed = new T.Mesh(new T.PlaneGeometry(74, 114).rotateX(-Math.PI / 2).translate(0, -2.2, 42), new T.MeshBasicMaterial({ color: '#2f6a22' })); this.bed.visible = false; this.scene.add(this.bed);
  }

  goal() {
    const { half, high, deep } = GOAL, white = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 }), group = (this.frame = new T.Group()), bar = (w, h, d, x, y, z) => { const mesh = new T.Mesh(softBox(w, h, d, 0.22), white); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); };
    bar(0.76, high + 0.4, 0.76, -half - 0.38, high / 2 + 0.2, 0); bar(0.76, high + 0.4, 0.76, half + 0.38, high / 2 + 0.2, 0); bar(half * 2 + 1.52, 0.76, 0.76, 0, high + 0.38, 0);
    [-1, 1].forEach((s) => { const foot = new T.Mesh(softBox(1.1, 1.3, 1.1, 0.2), new T.MeshStandardMaterial({ color: '#ff5a4a', roughness: 0.5 })); foot.position.set(s * (half + 0.38), 0.65, 0); foot.castShadow = true; group.add(foot); });
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = '#ffffff'; x.lineWidth = 10; x.strokeRect(0, 0, 64, 64);
    const map = new T.CanvasTexture(c); map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 8;
    const web = (w, h, nx, ny) => { const shape = new T.PlaneGeometry(w, h, nx, ny), uv = shape.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); const own = map.clone(); own.needsUpdate = true; const mesh = new T.Mesh(shape, new T.MeshBasicMaterial({ map: own, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: 0.86 })); group.add(mesh); return mesh; };
    this.back = web(half * 2, high, 34, 14); this.back.position.set(0, high / 2, -deep); this.rest = this.back.geometry.attributes.position.array.slice(); this.hit = null;
    [-1, 1].forEach((s) => { const side = web(deep, high, 1, 1); side.rotation.y = Math.PI / 2; side.position.set(s * half, high / 2, -deep / 2); });
    const roof = web(half * 2, deep, 1, 1); roof.rotation.x = Math.PI / 2; roof.position.set(0, high, -deep / 2);
    this.scene.add(group);
  }

  net(x, y, power) { this.hit = { x, y: y - GOAL.high / 2, t: 0, power }; }

  stands() {
    const rows = 5, seats = [], random = seeded(8), parts = [], hues = ['#ff5a4a', '#ffffff', '#ff5a4a', '#ffc93c', '#ffffff'], lads = ['#ff4b4b', '#ff4b4b', '#ffffff', '#ffc93c', '#ff7a3c', '#3f8cff'], skins = ['#f3c19c', '#d8925f', '#8a5434', '#eeb185', '#6b3f28'];
    const block = (cx, cz, wide, turnY, base) => {
      const c = Math.cos(turnY), s = Math.sin(turnY), at = (x, z) => [cx + x * c + z * s, cz - x * s + z * c];
      for (let r = 0; r < rows; r++) {
        const [x, z] = at(0, -r * 3.1), high = 2.4 + r * 2.1; parts.push(brick(wide, high, 3, base[r % base.length], x, high / 2 - 0.2, z, 0.3, turnY));
        for (let i = -wide / 2 + 1.6; i < wide / 2 - 1; i += 2.35) if (random() < 0.86) { const [a, b] = at(i + (random() - 0.5) * 0.5, -r * 3.1 + 0.1); seats.push([a, high - 0.2, b, turnY + (random() - 0.5) * 0.3, lads[Math.floor(random() * lads.length)], skins[Math.floor(random() * skins.length)], random()]); }
      }
      const [x, z] = at(0, -rows * 3.1 - 0.4); parts.push(brick(wide + 1.6, 14.5, 1.4, '#7a5cff', x, 6.6, z, 0.4, turnY));
    };
    block(0, -13.5, 62, 0, hues); block(-44, 22, 44, Math.PI / 2, ['#4aa8ff', '#ffffff']); block(44, 22, 44, -Math.PI / 2, ['#4aa8ff', '#ffffff']);
    const mesh = new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); mesh.receiveShadow = true; this.scene.add(mesh); this.hide = [mesh];
    const body = mergeGeometries([tint(new T.CapsuleGeometry(0.62, 0.7, 3, 9).translate(0, 0.95, 0), '#ffffff'), tint(new T.CapsuleGeometry(0.2, 0.75, 2, 6).rotateZ(-0.35).translate(0.78, 1.75, 0), '#ffffff'), tint(new T.CapsuleGeometry(0.2, 0.75, 2, 6).rotateZ(0.35).translate(-0.78, 1.75, 0), '#ffffff')]);
    const head = mergeGeometries([ball(0.66, '#ffffff', 0, 2.35, 0), ball(0.7, '#3a2418', 0, 2.52, -0.12, 1, 0.92, 1), ...[0.22, -0.22].map((x) => tint(new T.CircleGeometry(0.1, 7).scale(1, 1.4, 1).translate(x, 2.32, 0.665), '#1a1224'))]);
    const hop = () => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }); m.onBeforeCompile = (shader) => { Object.assign(shader.uniforms, { uNow: clock, uJoy: joy }); shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uNow, uJoy;').replace('#include <begin_vertex>', 'vec3 transformed = position; float seed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 43758.5), beat = abs(sin(uNow * (3.2 + seed * 1.5 + uJoy * 2.0) + seed * 6.28)); transformed.y += beat * (0.16 + uJoy * 1.5); transformed.x += sin(uNow * 2.2 + seed * 6.28) * 0.07 * position.y;'); }; return m; };
    [[body, 4], [head, 5]].forEach(([shape, tone]) => { const crowd = new T.InstancedMesh(shape, hop(), seats.length), m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), c = new T.Color(); seats.forEach((seat, i) => { crowd.setMatrixAt(i, m.compose(new T.Vector3(seat[0], seat[1], seat[2]), q.setFromAxisAngle(up, seat[3]), one)); crowd.setColorAt(i, c.set(seat[tone])); }); crowd.frustumCulled = false; this.scene.add(crowd); this.hide.push(crowd); });
  }

  town() {
    const parts = [], floats = [], isle = (x, y, z, w, d) => { const list = []; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const a = (i - (w - 1) / 2) * 5, b = (j - (d - 1) / 2) * 5; list.push(brick(4.93, 2.5, 4.93, (i + j) % 2 ? '#62ad3f' : '#56a138', a, -1.25, b, 0.24), brick(4.9, 4, 4.9, '#a2623a', a, -4.5, b, 0.45)); if ((i + j) % 2) list.push(brick(4.2, 3.6, 4.2, '#8c5130', a, -8.2, b, 0.45)); } return { list, x, y, z }; };
    const tree = (list, x, z, s, hex) => list.push(brick(0.95 * s, 4 * s, 0.95 * s, '#8a5836', x, 2 * s, z, 0.2), brick(4.6 * s, 4 * s, 4.6 * s, hex, x, 5.4 * s, z, 0.8), brick(3 * s, 2.4 * s, 3 * s, hex, x + 0.4 * s, 8.3 * s, z, 0.6));
    const house = (list, x, z, wall, roof, s = 1) => { list.push(brick(7 * s, 6 * s, 6 * s, wall, x, 3 * s, z, 0.35), brick(1.9 * s, 3.2 * s, 0.4, '#7a4c30', x - 1.4 * s, 1.6 * s, z + 3 * s, 0.15), brick(1.9 * s, 1.9 * s, 0.4, '#8fd6ff', x + 1.6 * s, 3.4 * s, z + 3 * s, 0.15)); list.push(tint(new T.CylinderGeometry(0.3, 6.1 * s, 4 * s, 4).rotateY(Math.PI / 4).scale(1, 1, 0.92).translate(x, 8 * s, z), roof)); };
    const lands = [isle(-60, 6, -34, 4, 3), isle(58, 10, -40, 4, 3), isle(-66, 2, 70, 3, 4), isle(64, 4, 78, 3, 4), isle(-26, 3, 128, 5, 3), isle(30, 7, 136, 4, 3), isle(0, 16, -96, 5, 3)];
    tree(lands[0].list, -5, 0, 1.15, '#2f9d6a'); tree(lands[0].list, 5, 2, 0.9, '#ff8fab'); house(lands[1].list, -3, 0, '#fff1da', '#ff6a4c', 1.1); tree(lands[1].list, 6, 1, 1, '#2f9d6a');
    house(lands[2].list, 0, -4, '#ffe0a8', '#3f8cff'); tree(lands[2].list, 1, 6, 1, '#ff8fab'); tree(lands[3].list, 0, -5, 1.1, '#2f9d6a'); house(lands[3].list, 0, 4, '#ffffff', '#ff6a4c');
    house(lands[4].list, -5, 0, '#fff1da', '#7a5cff', 1.2); tree(lands[4].list, 6, 0, 1.2, '#2f9d6a'); tree(lands[5].list, -4, 0, 1.2, '#ff8fab'); tree(lands[5].list, 5, 1, 1, '#2f9d6a'); house(lands[6].list, 0, 0, '#ffe0a8', '#ff6a4c', 1.4); tree(lands[6].list, -9, 1, 1.2, '#2f9d6a'); tree(lands[6].list, 9, 1, 1.1, '#ff8fab');
    const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }); this.lands = lands.map(({ list, x, y, z }, i) => { const mesh = new T.Mesh(mergeGeometries(list), paint); mesh.position.set(x, y, z); mesh.userData = { y, i }; this.scene.add(mesh); return mesh; });
    const puff = mergeGeometries([ball(3.4, '#ffffff', 0, 0, 0, 1.5, 0.95, 1), ball(2.6, '#ffffff', -4.6, -0.6, 0, 1.3, 0.85, 1), ball(2.8, '#ffffff', 4.8, -0.5, 0, 1.4, 0.85, 1), ball(2.1, '#ffffff', 1.8, 1.8, 0, 1.2, 1, 1)]);
    const fluff = new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#cfe4f5', emissiveIntensity: 0.45, roughness: 1 }); this.clouds = [[-46, 34, -110, 2], [40, 44, -120, 2.4], [-90, 20, -60, 1.7], [92, 26, -50, 1.8], [-50, -14, 40, 1.8], [54, -16, 30, 1.7], [-40, 30, 180, 2.2], [46, 38, 170, 2.4], [4, 52, 190, 2]].map(([x, y, z, s]) => { const mesh = new T.Mesh(puff, fluff); mesh.position.set(x, y, z); mesh.scale.setScalar(s); mesh.userData.x = x; this.scene.add(mesh); return mesh; });
    const extra = [], crate = (x, z, y = 0, s = 3) => { extra.push(brick(s, s, s, '#f0a040', x, y + s / 2, z, 0.25)); [-1, 1].forEach((k) => extra.push(brick(s + 0.24, 0.6, s + 0.24, '#b8642c', x, y + s / 2 + k * (s / 2 - 0.3), z, 0.15))); }; crate(-14, -5); crate(-17.4, -5.4); crate(-15.6, -5.2, 3, 2.6); crate(14.6, -5); crate(32.5, 60); crate(-32.5, 50); crate(-32.5, 53.4);
    [[-33, 66], [33, 48], [-33, 84], [33, 82], [33, 92]].forEach(([x, z], i) => tree(extra, x, z, 0.8, i % 2 ? '#ff8fab' : '#2f9d6a'));
    const mesh = new T.Mesh(mergeGeometries(extra), paint); mesh.castShadow = mesh.receiveShadow = true; this.scene.add(mesh); this.hide.push(mesh);
  }

  fx() {
    const many = (n, shape, material) => { const mesh = new T.InstancedMesh(shape, material, n); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); const zero = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, zero); mesh.setColorAt(i, new T.Color('#fff')); } this.scene.add(mesh); return { mesh, list: Array.from({ length: n }, () => null), at: 0 }; };
    this.puffs = many(90, new T.IcosahedronGeometry(1, 2), new T.MeshStandardMaterial({ roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.18 }));
    this.paper = many(260, softBox(0.5, 0.06, 0.34, 0.02), new T.MeshStandardMaterial({ roughness: 0.6 }));
    this.dots = many(30, new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true })); this.dots.mesh.renderOrder = 4;
    const ring = (inner, outer, color) => new T.Mesh(new T.RingGeometry(inner, outer, 40), new T.MeshBasicMaterial({ color, side: T.DoubleSide, depthTest: false, transparent: true }));
    this.target = new T.Group(); this.target.add(ring(0.72, 1.36, '#2b2550'), ring(0.86, 1.22, '#ffffff')); this.target.children.forEach((m, i) => { m.renderOrder = 5 + i; }); this.target.visible = false; this.scene.add(this.target);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(20,40,20,.62)'); g.addColorStop(1, 'rgba(20,40,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.spot = new T.CanvasTexture(c);
  }
  shade(size) { const mesh = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.spot, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); mesh.renderOrder = 1; this.scene.add(mesh); return mesh; }
  puff(x, y, z, size, { hex = '#ffffff', vx = 0, vy = 1.4, vz = 0, life = 0.55 } = {}) { const { list, mesh } = this.puffs, i = this.puffs.at++ % list.length; list[i] = { x, y, z, vx, vy, vz, size, t: 0, life }; mesh.setColorAt(i, new T.Color(hex)); mesh.instanceColor.needsUpdate = true; }
  dust(x, z, n, size, hex = '#d6f0a8') { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = 1.5 + Math.random() * 3; this.puff(x, 0.3, z, size * (0.25 + Math.random() * 0.35), { hex, vx: Math.cos(a) * k, vz: Math.sin(a) * k, vy: 1 + Math.random() * 1.6, life: 0.45 + Math.random() * 0.3 }); } }
  party(x, y, z, n = 200) { const { list, mesh } = this.paper, hues = ['#ff4b4b', '#ffffff', '#ffc93c', '#3f8cff', '#2fc477', '#ff8fab']; for (let k = 0; k < n; k++) { const i = this.paper.at++ % list.length, a = Math.random() * 6.28, far = Math.random() * 13; list[i] = { x: x + (Math.random() - 0.5) * 16, y, z, vx: Math.cos(a) * far, vy: 12 + Math.random() * 15, vz: 5 + Math.sin(a) * far, t: 0, life: 4.5, spin: [Math.random() * 9, Math.random() * 9] }; mesh.setColorAt(i, new T.Color(hues[k % 6])); } mesh.instanceColor.needsUpdate = true; }
  trace(points, sizes) { const m = new T.Matrix4(), { mesh } = this.dots; for (let i = 0; i < 30; i++) { const p = points && points[i], k = p ? sizes(i, points.length) : 0; mesh.setMatrixAt(i, m.makeScale(k, k, k).setPosition(...(p || [0, -50, 0]))); } mesh.instanceMatrix.needsUpdate = true; }

  size(w, h) { const ratio = (this.ratio = Math.min(devicePixelRatio || 1, this.ratio || 2)); this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  tick(dt, now, look) {
    clock.value = now; this.age = (this.age || 0) + dt; born.value = calm ? 9 : this.age; joy.value = lerp(joy.value, this.happy ? 1 : 0, 1 - Math.exp(-dt * 5));
    this.bed.visible = calm || this.age > 1.3; const up = clamp((this.age - 0.75) / 0.6, 0, 1), pop = calm ? 1 : up < 1 ? 1 - (1 - up) ** 3 + Math.sin(up * Math.PI) * 0.12 : 1;
    [...this.hide, this.frame].forEach((m) => { m.scale.y = Math.max(pop, 0.001); m.visible = up > 0 || calm; }); this.frame.position.y = swell(0, 0);
    this.lands.forEach((m) => { m.position.y = m.userData.y + (calm ? 0 : Math.sin(now * 0.5 + m.userData.i * 1.7) * 0.9); });
    this.clouds.forEach((m, i) => { m.position.x = m.userData.x + (calm ? 0 : Math.sin(now * 0.06 + i) * 9); });
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), k = new T.Vector3();
    [this.puffs, this.paper].forEach(({ mesh, list }, kind) => { let live = false; list.forEach((one, i) => { if (!one) return; live = true; one.t += dt; const left = 1 - one.t / one.life; if (left <= 0) { list[i] = null; mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); return; } if (kind) { const drag = Math.exp(-dt * 1.7); one.vx *= drag; one.vz *= drag; one.vy = Math.max(one.vy - 24 * dt, -4.5); } else { const drag = Math.exp(-dt * 4); one.vx *= drag; one.vz *= drag; } one.x += one.vx * dt; one.y = Math.max(kind ? 0.08 : 0.1, one.y + one.vy * dt); one.z += one.vz * dt; const s = kind ? Math.min(1, left * 5) * 1.25 : one.size * Math.sin(Math.min(1, 0.35 + (1 - left) * 1.1) * Math.PI * 0.5) * Math.min(1, left * 1.9); q.setFromEuler(e.set(kind && one.y > 0.1 ? one.t * one.spin[0] : 0, one.t * 2, kind && one.y > 0.1 ? one.t * one.spin[1] : 0)); mesh.setMatrixAt(i, m.compose(at.set(one.x, one.y, one.z), q, k.setScalar(Math.max(s, 0.001)))); }); if (live) mesh.instanceMatrix.needsUpdate = true; });
    if (this.hit) { const { x, y, power } = this.hit, p = this.back.geometry.attributes.position, t = (this.hit.t += dt), push = power * (Math.exp(-t * 2.4) * (0.55 + 0.45 * Math.cos(t * 13)) + 0.12); for (let i = 0; i < p.count; i++) { const a = this.rest[i * 3], b = this.rest[i * 3 + 1], hold = Math.min(1, (GOAL.half - Math.abs(a)) / 2) * Math.min(1, (GOAL.high / 2 - b) / 1.5); p.setZ(i, -Math.exp(-((a - x) ** 2 + (b - y) ** 2) / 9) * push * hold); } p.needsUpdate = true; }
    this.sun.target.position.set(look.x, 0, look.z); this.sun.position.set(look.x - 26, 62, look.z + 34);
  }
  calmNet() { if (!this.hit) return; this.hit = null; const p = this.back.geometry.attributes.position; p.array.set(this.rest); p.needsUpdate = true; }
  draw() { this.renderer.render(this.scene, this.camera); }
}
