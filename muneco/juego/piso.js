import * as T from 'three';
import { softBox, seeded, calm } from '../../src/gfx/core.js';
import { PLACES } from './lugares.js';

const waves = Array.from({ length: 4 }, () => new T.Vector4(0, 0, -99, 0)), clock = { value: 0 };
let turn = 0;
export const ripple = (x, z, power) => { if (!calm) waves[turn++ % 4].set(x, z, clock.value, power); };
export const beat = (now) => { clock.value = now; };
const share = { uWave: { value: waves }, uNow: clock };

const tile = (lined) => {
  const material = new T.MeshStandardMaterial({ roughness: 0.88 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, share);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform vec4 uWave[4]; uniform float uNow; varying vec3 vSpot;
      float swell(vec2 p){ float y = 0.0; for (int i = 0; i < 4; i++) { float d = distance(p, uWave[i].xy), s = (uNow - uWave[i].z) * 40.0 - d; if (s > 0.0) y += uWave[i].w * exp(-s * 0.1 - d * 0.05) * sin(s * 0.34); } return y; }`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position; vSpot = (instanceMatrix * vec4(position, 1.0)).xyz; transformed.y += swell((instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz);');
    if (!lined) return;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSpot;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float boxAt(vec2 p, vec2 at, vec2 size){ vec2 q = abs(p - at) - size; return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
      float chalkAt(vec2 m){
        vec2 s = vec2(min(m.x, 100.0 - m.x), m.y); float inside = step(-0.2, min(s.x, min(m.y, 64.0 - m.y))), d = boxAt(m, vec2(50.0, 32.0), vec2(50.0, 32.0));
        d = min(d, mix(9.0, min(abs(m.x - 50.0), abs(length(m - vec2(50.0, 32.0)) - 8.5)), inside));
        d = min(d, mix(9.0, min(boxAt(s, vec2(8.0, 32.0), vec2(8.0, 18.0)), boxAt(s, vec2(3.0, 32.0), vec2(3.0, 9.0))), inside));
        d = min(d, s.x > 16.0 ? abs(length(s - vec2(11.0, 32.0)) - 8.5) : 9.0);
        d = min(d, max(0.0, min(length(s - vec2(11.0, 32.0)), length(m - vec2(50.0, 32.0))) - 0.28));
        return min(d, mix(9.0, abs(length(vec2(s.x, min(m.y, 64.0 - m.y))) - 1.6), inside));
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float top = smoothstep(-0.3, -0.12, vSpot.y), soft = fwidth(vSpot.x) + fwidth(vSpot.z) + 0.005;
        float chalk = 1.0 - smoothstep(0.2 - soft * 0.5, 0.2 + soft * 0.5, chalkAt(vSpot.xz));
        vec2 grid = vSpot.xz * 1.1, cell = floor(grid), inside = fract(grid) - 0.5; float seed = hash(cell), near = 1.0 - smoothstep(0.08, 0.3, soft);
        float tuft = step(0.86, seed) * (1.0 - smoothstep(0.1, 0.16, length(inside * vec2(1.0, 1.7) + (seed - 0.93) * 4.0))) * near;
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.62, mix(diffuseColor.rgb * (1.0 + 0.2 * tuft), vec3(0.95, 1.0, 0.9), chalk), top);`);
  };
  material.customProgramCacheKey = () => (lined ? 'juego-pasto' : 'juego-tierra');
  return material;
};

const lay = (shape, material, list) => {
  const mesh = new T.InstancedMesh(shape, material, list.length), m = new T.Matrix4(), c = new T.Color();
  list.forEach(([x, y, z, hex], i) => { mesh.setMatrixAt(i, m.makeTranslation(x, y, z)); mesh.setColorAt(i, c.set(hex)); });
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
};

const SIDE = 4, X0 = -12, X1 = 112, Z0 = -8, Z1 = 72, BIG = 8;
export function floor(id, grass, wide = true) {
  const place = PLACES[id], random = seeded(id.length * 91 + 5), group = new T.Group(), near = [], far = [], dirt = [], soil = new Uint8ClampedArray(118 * 82 * 4), tone = new T.Color(), bald = place.bald * (1.25 - grass);
  const patches = [[2, 32, 0.62], [98, 32, 0.62], ...(place.bald > 0.2 ? [[50, 32, 1], [24, 10, 1.2], [72, 54, 1.1], [30, 58, 1.4], [80, 8, 1.4]] : [])];
  const worn = (x, z) => patches.some(([px, pz, tight]) => Math.hypot(x - px, (z - pz) * (px < 3 || px > 97 ? 0.62 : 1)) * tight < 3.4 + bald * 11 + (random() - 0.5) * 2.4) && bald > 0.02;
  for (let x = X0; x < X1; x += SIDE) for (let z = Z0; z < Z1; z += SIDE) {
    const odd = Math.floor((x - X0) / (SIDE * 2)) & 1, out = x < -4 || x >= 104 || z < -4 || z >= 68, hex = worn(x + 2, z + 2) ? place.bare[odd] : out && wide ? place.street[odd] : place.tiles[odd];
    near.push([x + 2, -1, z + 2, hex]);
    tone.set(hex).convertLinearToSRGB();
    for (let a = 0; a < SIDE; a++) for (let b = 0; b < SIDE; b++) { const i = x + a + 9, j = z + b + 9; if (i >= 0 && i < 118 && j >= 0 && j < 82) soil.set([tone.r * 255, tone.g * 255, tone.b * 255, 255], (j * 118 + i) * 4); }
  }
  const field = lay(softBox(SIDE - 0.02, 2, SIDE - 0.02, 0.07), tile(true), near);
  group.add(field);
  if (wide) {
    const A0 = -68, A1 = 168, B0 = -64, B1 = 120, step = BIG;
    for (let x = A0 + 0; x < A1; x += step) for (let z = B0; z < B1; z += step) {
      const inside = x >= X0 && x + step <= X1 + 4 && z >= Z0 && z + step <= Z1, edge = x == A0 || x + step >= A1 || z == B0 || z + step >= B1, corner = (x == A0 || x + step >= A1) && (z == B0 || z + step >= B1);
      if (corner) continue;
      const odd = ((x + z) / step) & 1;
      if (!inside) far.push([x + 4, -1.02, z + 4, random() < 0.07 ? place.tiles[odd] : place.street[odd]]);
      if (edge) { dirt.push([x + 4, -5.4, z + 4, place.soil[0]]); if (random() < 0.72) dirt.push([x + 4, -12.6, z + 4, place.soil[1]]); if (random() < 0.34) dirt.push([x + 4, -19.8, z + 4, place.soil[2]]); }
    }
    group.add(lay(softBox(BIG - 0.07, 2, BIG - 0.07, 0.22), tile(false), far), lay(softBox(BIG - 0.16, 7.1, BIG - 0.16, 0.6), tile(false), dirt));
  }
  group.traverse((node) => { node.receiveShadow = true; });
  Object.assign(group, { soil, material: field.material });
  return group;
}

export const pitch = (id, grass) => floor(id, grass, false);

export class Ground {
  constructor() { this.stamp = null; }
  wipe() {}
  print(x, z, wide) { if (wide > 0.8) ripple(x, z, Math.min(0.22, (wide - 0.7) * 0.3)); }
  update() {}
}

export const turfBlades = () => Object.assign(new T.Group(), { move() {} });
