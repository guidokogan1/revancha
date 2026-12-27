import * as T from 'three';
import { clay, LIFT, ROUND } from './core.js';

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

const BANDS = [[0.2, 0.95, 0.25, 0.44], [0.9, 0.1, -0.42, 0.42], [-0.3, 0.25, 0.92, 0.4], [0.62, 0.68, 0.4, 0.3], [-0.72, 0.6, 0.35, 0.29], [0.3, -0.45, 0.84, 0.27], [0.86, 0.36, 0.36, 0.23], [-0.12, 0.86, -0.5, 0.21]].map(([x, y, z, wide]) => { const v = new T.Vector3(x, y, z).normalize(); return new T.Vector4(v.x, v.y, v.z, wide); });

const PANELS = `
  varying vec3 vSpot; uniform vec3 uFive[6], uSix[10], uOne, uTwo, uThree; uniform vec4 uBand[8]; uniform float uStyle, uSeam, uDirt, uFill;
  float skinHigh, skinDull;
  float dot3(vec3 p){ p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
  float cloud(vec3 p){ p += 40.0; vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dot3(i), dot3(i + vec3(1, 0, 0)), f.x), mix(dot3(i + vec3(0, 1, 0)), dot3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dot3(i + vec3(0, 0, 1)), dot3(i + vec3(1, 0, 1)), f.x), mix(dot3(i + vec3(0, 1, 1)), dot3(i + 1.0), f.x), f.y), f.z); }
  float turnOf(vec3 d, vec3 axis){ vec3 u = normalize(cross(axis, vec3(0.31, 0.74, 0.6))); return atan(dot(d, cross(axis, u)), dot(d, u)); }
  vec3 rag(vec3 d, float close){
    vec3 tone = uOne * 0.7;
    for (int i = 0; i < 8; i++) {
      float id = float(i), along = turnOf(d, uBand[i].xyz), s = dot(d, uBand[i].xyz) + 0.022 * sin(along * 3.0 + id * 2.0), wide = uBand[i].w, inside = wide - abs(s);
      if (inside < 0.0) { tone *= mix(0.5, 1.0, smoothstep(0.0, 0.09, -inside)); continue; }
      tone = i == 1 ? vec3(0.42, 0.11, 0.075) : i == 4 ? vec3(0.13, 0.2, 0.3) : i == 2 || i == 7 ? uTwo * 1.25 : i == 3 || i == 6 ? uThree : uOne;
      if (i == 3) tone = mix(tone, vec3(0.42, 0.11, 0.075), smoothstep(0.02, 0.0, abs(abs(s) - wide * 0.55) - 0.022));
      float pleat = sin(s / wide * 7.0 + 1.6 * sin(along * 2.0 + id));
      skinHigh = 0.004 * id + 0.022 * smoothstep(0.0, 0.05, inside) + 0.0045 * pleat;
      tone *= 0.86 + 0.14 * smoothstep(0.0, 0.05, inside) + 0.06 * pleat;
      tone *= 1.0 - 0.1 * close * sin(s * 210.0) * sin(along * 95.0);
    }
    for (int i = 0; i < 3; i++) {
      float along = turnOf(d, uBand[i + 3].zxy), inside = 0.022 - abs(dot(d, uBand[i + 3].zxy));
      if (inside < 0.0) { tone *= mix(0.6, 1.0, smoothstep(0.0, 0.035, -inside)); continue; }
      tone = uThree * (0.82 + 0.3 * close * sin(along * 90.0 + inside * 130.0));
      skinHigh = 0.05 + 0.012 * sqrt(inside / 0.022);
    }
    return tone;
  }
  vec3 hide(vec3 d, float close){
    vec3 h = abs(d); float top = max(h.x, max(h.y, h.z)), id; vec2 p;
    if (top == h.x) { p = d.yz / top; id = d.x > 0.0 ? 1.0 : 2.0; } else if (top == h.y) { p = d.zx / top; id = d.y > 0.0 ? 3.0 : 4.0; } else { p = d.xy / top; id = d.z > 0.0 ? 5.0 : 6.0; }
    p = atan(p) * 1.2732;
    float strip = floor((p.x + 1.0) * 1.5), f = fract((p.x + 1.0) * 1.5), gap = min(min(f, 1.0 - f) * 0.667, 1.0 - abs(p.y));
    vec3 tone = mix(uOne, uTwo, 0.75 * dot3(vec3(id * 3.1, strip * 7.7, 2.0)));
    float wear = cloud(d * 5.0) * 0.6 + cloud(d * 13.0) * 0.4;
    tone *= 0.78 + 0.45 * wear;
    skinHigh = 0.026 * smoothstep(0.0, 0.16, gap) + 0.0028 * close * cloud(d * 46.0);
    skinDull = 0.24 * (1.0 - wear);
    tone *= mix(0.32, 1.0, smoothstep(0.008, 0.05, gap));
    float stitch = smoothstep(0.012, 0.0, abs(gap - 0.055) - 0.007) * smoothstep(0.1, 0.3, abs(fract((gap == 1.0 - abs(p.y) ? p.x : p.y) * 13.0) - 0.5));
    tone = mix(tone, uThree, 0.55 * stitch * close);
    if (id == 5.0 && strip == 1.0 && abs(p.y) < 0.62) {
      float slit = smoothstep(0.03, 0.012, abs(p.x)), tie = smoothstep(0.13, 0.115, abs(p.x)) * smoothstep(0.24, 0.17, abs(fract(p.y * 5.0) - 0.5));
      tone = mix(mix(tone, uTwo * 0.2, slit), uThree * 1.15, tie);
      skinHigh += 0.022 * tie - 0.012 * slit * (1.0 - tie);
    }
    return tone;
  }
  vec3 patch32(vec3 d, float close){
    float a = -2.0, b = -2.0, five = 0.0, near5 = -1.0; vec3 axis = vec3(0.0);
    for (int i = 0; i < 6; i++) { float s = dot(d, uFive[i]), k = abs(s) - 0.0385; if (abs(s) > near5) { near5 = abs(s); axis = uFive[i] * sign(s); } if (k > a) { b = a; a = k; five = 1.0; } else if (k > b) b = k; }
    for (int i = 0; i < 10; i++) { float k = abs(dot(d, uSix[i])); if (k > a) { b = a; a = k; five = 0.0; } else if (k > b) b = k; }
    float gap = a - b, soft = max(fwidth(gap), 0.003), wide = 0.011 * uSeam, seam = 1.0 - smoothstep(wide - soft, wide + soft, gap);
    skinHigh = 0.026 * (1.0 - exp(-gap * 26.0)) * mix(0.6, 1.0, step(uStyle, 2.5)) + 0.0011 * close * cloud(d * 60.0);
    skinDull = seam * 0.4;
    float r = acos(clamp(near5, -1.0, 1.0)), t = turnOf(d, axis); vec3 tone = uOne;
    if (uStyle < 2.5) tone = five > 0.5 ? uTwo : uOne;
    else if (uStyle < 3.5) {
      float line = max(fwidth(r), 0.004), ring = smoothstep(0.36 - line, 0.36 + line, r) * (1.0 - smoothstep(0.5 - line, 0.5 + line, r));
      tone = mix(uOne, uTwo, ring * smoothstep(0.05, 0.12, abs(sin(t * 2.5))));
      tone = mix(tone, uThree, 1.0 - smoothstep(0.1 - line, 0.1 + line, r));
    } else {
      t += r * 3.4;
      tone = mix(uOne, uTwo, smoothstep(0.0, 0.08, sin(t * 3.0) - 0.15 - r * 1.6) * smoothstep(0.08, 0.1, r));
      tone = mix(tone, uThree, smoothstep(0.0, 0.08, sin(t * 3.0 + 1.5) - 0.62 - r * 0.76));
      seam *= 0.75;
    }
    return tone * mix(1.0, 0.36, seam) * mix(0.8, 1.0, smoothstep(0.0, 0.07, gap));
  }`;

export function ballMaterial() {
  const material = clay({ glow: 0.4 });
  const uniforms = { uFive: { value: FIVES }, uSix: { value: SIXES }, uBand: { value: BANDS }, uStyle: { value: 0 }, uSeam: { value: 1 }, uOne: { value: new T.Color() }, uTwo: { value: new T.Color() }, uThree: { value: new T.Color() }, uDirt: { value: 0 }, uFill: { value: 0 } };
  const base = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    base(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = normalize(position);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PANELS}`)
      .replace('#include <color_fragment>', `
        vec3 d = normalize(vSpot); skinHigh = 0.0; skinDull = 0.0;
        float close = 1.0 - smoothstep(0.006, 0.02, length(fwidth(d)));
        vec3 tone = uStyle < 0.5 ? rag(d, close) : uStyle < 1.5 ? hide(d, close) : patch32(d, close);
        float mud = smoothstep(0.62 - uDirt * 0.5, 0.95 - uDirt * 0.4, cloud(d * 3.2 + 7.0) * 0.6 + cloud(d * 11.0) * 0.4) * min(1.0, uDirt * 3.0);
        skinDull += mud * 0.5;
        diffuseColor.rgb = mix(tone, vec3(0.2, 0.13, 0.07), mud * 0.6);`)
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uFill;\n#include <opaque_fragment>')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + skinDull, 0.0, 1.0);')
      .replace('#include <normal_fragment_maps>', `
        vec3 acrossX = dFdx(-vViewPosition), acrossY = dFdy(-vViewPosition), sideX = cross(acrossY, normal), sideY = cross(normal, acrossX);
        float area = dot(acrossX, sideX) * faceDirection; vec2 limit = 0.7 * vec2(length(acrossX), length(acrossY));
        normal = normalize(abs(area) * normal - sign(area) * (clamp(dFdx(skinHigh), -limit.x, limit.x) * sideX + clamp(dFdy(skinHigh), -limit.y, limit.y) * sideY));`);
  };
  material.customProgramCacheKey = () => 'ball';
  material.uniforms = uniforms;
  return material;
}

export function makeBall() {
  const ball = new T.Group(), squash = new T.Group(), steady = new T.Group();
  const skin = new T.Mesh(new T.SphereGeometry(ROUND, 56, 40), ballMaterial());
  skin.castShadow = skin.receiveShadow = true;
  skin.layers.enable(1);
  steady.add(skin);
  squash.add(steady);
  ball.add(squash);
  ball.skin = skin;
  ball.squash = squash;
  ball.steady = steady;
  ball.plain = (far) => { steady.scale.setScalar(far ? 1.3 : 1); steady.position.y = far ? 0.1 : 0; skin.material.uniforms.uFill.value = far ? 0.34 : 0.04; };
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

export const ballHeight = (z) => ROUND + z * LIFT;
