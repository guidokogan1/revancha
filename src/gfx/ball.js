import * as T from 'three';
import { clay, LIFT } from './core.js';

const PHI = (1 + Math.sqrt(5)) / 2, size = Math.hypot(1, PHI);
const FIVES = [[0, 1, PHI], [0, 1, -PHI], [1, PHI, 0], [-1, PHI, 0], [PHI, 0, 1], [-PHI, 0, 1]].map((p) => new T.Vector3(...p).divideScalar(size));
const SIXES = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1], [0, PHI, 1 / PHI], [0, PHI, -1 / PHI], [1 / PHI, 0, PHI], [-1 / PHI, 0, PHI], [PHI, 1 / PHI, 0], [-PHI, 1 / PHI, 0]].map((p) => new T.Vector3(...p).normalize());

export const BALLS = {
  trapo: { name: 'La de trapo', style: 0, tones: ['#c9a06a', '#8d5b32', '#e8d6b0'], rough: 0.95, seam: 1.5 },
  cuero: { name: 'La de cuero', style: 1, tones: ['#a8622c', '#8a4a1e', '#e0b070'], rough: 0.62, seam: 1.3 },
  clasica: { name: 'La clásica', style: 2, tones: ['#f6f4ec', '#17161d', '#17161d'], rough: 0.42, seam: 1 },
  tanguera: { name: 'La tanguera', style: 3, tones: ['#f7f5ee', '#17161d', '#2f7bd0'], rough: 0.36, seam: 0.7 },
  copera: { name: 'La copera', style: 4, tones: ['#fbfaf6', '#e23a2e', '#ffc531'], rough: 0.3, seam: 0.6 },
  dorada: { name: 'La dorada', style: 5, tones: ['#ffcf4a', '#8a5a10', '#fff2c0'], rough: 0.24, seam: 0.6 },
};

export function ballMaterial() {
  const material = clay({ glow: 0.4 });
  const uniforms = { uFive: { value: FIVES }, uSix: { value: SIXES }, uStyle: { value: 0 }, uSeam: { value: 1 }, uOne: { value: new T.Color() }, uTwo: { value: new T.Color() }, uThree: { value: new T.Color() }, uDirt: { value: 0 } };
  const base = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    base(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = normalize(position);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSpot; uniform vec3 uFive[6], uSix[10], uOne, uTwo, uThree; uniform float uStyle, uSeam, uDirt; float seamDepth;
        float grit(vec3 p){ return fract(sin(dot(floor(p), vec3(41.3, 289.1, 71.7))) * 45758.5); }`)
      .replace('#include <color_fragment>', `
        vec3 d = normalize(vSpot); float a = -2.0, b = -2.0, five = 0.0, near5 = -1.0; vec3 mid = vec3(0.0), axis = vec3(0.0);
        for (int i = 0; i < 6; i++) { float s = dot(d, uFive[i]), k = abs(s) - 0.0385; if (abs(s) > near5) { near5 = abs(s); axis = uFive[i] * sign(s); } if (k > a) { b = a; a = k; five = 1.0; mid = uFive[i] * sign(s); } else if (k > b) b = k; }
        for (int i = 0; i < 10; i++) { float s = dot(d, uSix[i]), k = abs(s); if (k > a) { b = a; a = k; five = 0.0; mid = uSix[i] * sign(s); } else if (k > b) b = k; }
        float gap = a - b, wide = 0.016 * uSeam, soft = max(fwidth(gap), 0.003);
        float seam = 1.0 - smoothstep(wide - soft, wide + soft, gap); seamDepth = seam;
        vec3 tone = uOne;
        if (uStyle < 0.5) { float strip = sin(dot(d, vec3(0.7, 0.5, 0.2)) * 13.0) * 0.5 + sin(dot(d, vec3(-0.3, 0.8, 0.6)) * 17.0) * 0.5; tone = mix(uOne, uThree, smoothstep(-0.1, 0.5, strip)); tone = mix(tone, uTwo, smoothstep(0.965, 0.985, abs(sin(dot(d, vec3(0.7, 0.5, 0.2)) * 6.5)))); seam = max(seam * 0.0, smoothstep(0.98, 1.0, abs(sin(dot(d, vec3(-0.3, 0.8, 0.6)) * 8.5)))); }
        else if (uStyle < 1.5) { vec3 h = abs(d); float strip = h.x > h.y && h.x > h.z ? d.y : h.y > h.z ? d.z : d.x; float line = abs(fract(strip * 2.6 + 0.5) - 0.5); float face = max(h.x, max(h.y, h.z)) - (h.x + h.y + h.z - max(h.x, max(h.y, h.z)) - min(h.x, min(h.y, h.z))); seam = max(1.0 - smoothstep(0.03, 0.05, line), 1.0 - smoothstep(0.02, 0.035, face)); tone = mix(uOne, uTwo, grit(vec3(floor(strip * 2.6 + 0.5), h.x > h.y ? 1.0 : 2.0, 3.0)) * 0.6); if (h.y > 0.86 && abs(d.x) < 0.3 && abs(fract(d.x * 9.0) - 0.5) < 0.2 && abs(d.z) < 0.14) tone = uThree; }
        else if (uStyle < 2.5) tone = five > 0.5 ? uTwo : uOne;
        else if (uStyle < 3.5) { float r = acos(clamp(near5, -1.0, 1.0)); float ring = smoothstep(0.36, 0.37, r) * (1.0 - smoothstep(0.5, 0.51, r)); vec3 u = normalize(cross(axis, vec3(0.31, 0.74, 0.6))), v = cross(axis, u); float t = atan(dot(d, v), dot(d, u)); tone = mix(uOne, uTwo, ring * smoothstep(0.05, 0.12, abs(sin(t * 2.5)))); tone = mix(tone, uThree, 1.0 - smoothstep(0.1, 0.11, r)); }
        else { float r = acos(clamp(near5, -1.0, 1.0)); vec3 u = normalize(cross(axis, vec3(0.31, 0.74, 0.6))), v = cross(axis, u); float t = atan(dot(d, v), dot(d, u)) + r * 3.4; float blade = smoothstep(0.0, 0.08, sin(t * 3.0) - 0.15 - r * 0.9); tone = mix(uOne, uTwo, blade * smoothstep(0.08, 0.1, r)); tone = mix(tone, uThree, smoothstep(0.0, 0.08, sin(t * 3.0 + 1.5) - 0.62 - r * 0.4)); seam *= 0.6; }
        seamDepth = seam;
        float mud = uDirt * (0.35 + 0.65 * grit(d * 9.0 + 4.0)) * (0.5 + 0.5 * sin(d.x * 7.0 + d.y * 5.0));
        tone = mix(tone, vec3(0.36, 0.25, 0.14), clamp(mud, 0.0, 0.7));
        diffuseColor.rgb = tone * mix(1.0, 0.42, seam);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 bump = vec3(dFdx(seamDepth), dFdy(seamDepth), 0.0); normal = normalize(normal + bump * 0.55);`);
  };
  material.customProgramCacheKey = () => 'ball';
  material.uniforms = uniforms;
  return material;
}

export function makeBall() {
  const ball = new T.Group(), squash = new T.Group(), steady = new T.Group();
  const skin = new T.Mesh(new T.SphereGeometry(0.5, 40, 28), ballMaterial());
  skin.castShadow = skin.receiveShadow = true;
  skin.layers.enable(1);
  steady.add(skin);
  squash.add(steady);
  ball.add(squash);
  ball.skin = skin;
  ball.squash = squash;
  ball.steady = steady;
  ball.wear = (kind, dirt = 0) => {
    if (ball.kind === kind) return;
    const { style, tones, rough, seam } = BALLS[kind] || BALLS.clasica, { uniforms } = skin.material;
    ball.kind = kind;
    uniforms.uStyle.value = style;
    uniforms.uSeam.value = seam;
    uniforms.uDirt.value = dirt;
    [uniforms.uOne, uniforms.uTwo, uniforms.uThree].forEach((slot, i) => slot.value.set(tones[i]));
    skin.material.roughness = rough;
    skin.material.metalness = kind == 'dorada' ? 0.55 : 0;
  };
  ball.wear('clasica');
  return ball;
}

export const ballHeight = (z) => 0.5 + z * LIFT;
