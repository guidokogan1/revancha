import * as T from 'three';
import { clay } from './core.js';
import { PLACES } from './places.js';

const KINDS = ['potrero', 'barrio', 'municipal', 'caja', 'tambor', 'coloso'];
const MOW = [0.05, 0.1, 0.16, 0.2, 0.22, 0.24];
const inkOf = (text) => { const [r, g, b, a = 1] = text.startsWith('#') ? [255, 255, 255] : text.match(/[\d.]+/g).map(Number); return new T.Vector4(r / 255, g / 255, b / 255, a); };

export function turfUniforms(id) {
  const place = PLACES[id], kind = KINDS.indexOf(id), sun = new T.Vector2(place.sun[2][0], place.sun[2][2]).normalize();
  return { uKind: { value: kind }, uMow: { value: MOW[kind] }, uLand: { value: new T.Color(place.land) }, uInk: { value: inkOf(place.line) }, uSunWay: { value: sun } };
}

export const TURF = `uniform float uKind, uMow; uniform vec3 uLand; uniform vec4 uInk; uniform vec2 uSunWay;
  float speck(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(41.3, 289.1)), dot(i + vec2(1, 0), vec2(41.3, 289.1)), dot(i + vec2(0, 1), vec2(41.3, 289.1)), dot(i + 1.0, vec2(41.3, 289.1)))) * 45758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  float boxAt(vec2 p, vec2 at, vec2 size){ vec2 q = abs(p - at) - size; return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
  float chalkAt(vec2 m){
    vec2 s = vec2(min(m.x, 100.0 - m.x), m.y); float inside = step(-0.2, min(s.x, min(m.y, 64.0 - m.y)));
    float d = boxAt(m, vec2(50.0, 32.0), vec2(50.0, 32.0));
    d = min(d, mix(9.0, min(abs(m.x - 50.0), abs(length(m - vec2(50.0, 32.0)) - 8.5)), inside));
    d = min(d, mix(9.0, min(boxAt(s, vec2(8.0, 32.0), vec2(8.0, 18.0)), boxAt(s, vec2(3.0, 32.0), vec2(3.0, 9.0))), inside));
    d = min(d, s.x > 16.0 ? abs(length(s - vec2(11.0, 32.0)) - 8.5) : 9.0);
    d = min(d, max(0.0, min(length(s - vec2(11.0, 32.0)), length(m - vec2(50.0, 32.0))) - 0.16));
    return min(d, mix(9.0, abs(length(vec2(s.x, min(m.y, 64.0 - m.y))) - 1.6), inside));
  }
  float outsideAt(vec2 m){ vec2 q = abs(m - vec2(50.0, 32.0)) - vec2(50.0, 32.0); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
  float lawnAt(vec2 m){
    float d = outsideAt(m);
    if (uKind < 0.5) return 1.0 - smoothstep(-0.12, 0.12, (d - 4.6) * 0.16 + speck(m * 0.21 + 3.0) * 0.5 + speck(m * 0.9) * 0.3 + speck(m * 3.1) * 0.2 - 0.5);
    if (uKind < 1.5) return 1.0 - smoothstep(-0.1, 0.1, (d - 5.6) * 0.5 + speck(m * 0.8) * 0.5 + speck(m * 3.3) * 0.3 - 0.4);
    return 1.0 - smoothstep(6.9, 6.98, d);
  }
  vec3 landAt(vec2 m, float fine){
    float broad = speck(m * 0.06 + 2.0), mid = speck(m * 0.42), small = mix(0.5, speck(m * 2.6), fine), grit = mix(0.5, speck(m * 9.0), fine), d = outsideAt(m);
    vec3 c = uLand * (0.72 + 0.34 * broad + 0.18 * mid + 0.16 * small + 0.12 * grit);
    if (uKind < 0.5) {
      c *= mix(vec3(1.06, 0.96, 0.86), vec3(0.96, 1.0, 1.02), broad);
      float weeds = smoothstep(0.5, 0.66, speck(m * 0.13 + 9.0) * 0.6 + speck(m * 0.8 + 4.0) * 0.28 + small * 0.12);
      c = mix(c, vec3(0.16, 0.24, 0.045) * (0.7 + 0.5 * mid + 0.5 * small), weeds * 0.85);
      vec2 path = vec2(m.x, m.y + sin(m.x * 0.05) * 3.0); float rut = min(abs(path.y - 84.0), abs(path.y - 86.6)), way = min(abs(m.x + 17.0 + sin(m.y * 0.07) * 2.0), min(abs(m.x + 19.4 + sin(m.y * 0.07) * 2.0), min(abs(m.x - 116.0 + sin(m.y * 0.06) * 2.0), abs(m.x - 118.5 + sin(m.y * 0.06) * 2.0))));
      c *= 1.0 - 0.3 * smoothstep(0.55, 0.2, min(rut, way) + (small - 0.5) * 0.3);
      vec2 cell = floor(m * 1.7), pebble = fract(m * 1.7) - 0.5; float luck = fract(sin(dot(cell, vec2(12.7, 78.2))) * 43758.5);
      c = mix(c, vec3(0.62, 0.52, 0.42), step(0.9, luck) * smoothstep(0.05 + luck * 0.14, 0.02 + luck * 0.1, length(pebble + (luck - 0.95) * 4.0)) * fine);
    } else if (uKind < 1.5) {
      vec2 tile = abs(fract(m / 4.0) - 0.5); float seam = smoothstep(0.482, 0.494, max(tile.x, tile.y)), luck = fract(sin(dot(floor(m / 4.0), vec2(12.7, 78.2))) * 43758.5);
      c = vec3(0.4, 0.37, 0.34) * (0.76 + 0.2 * luck + 0.2 * mid + 0.16 * grit) * (1.0 - 0.45 * seam); c *= 1.0 - 0.28 * smoothstep(0.62, 0.8, speck(m * 0.22 + 7.0));
    } else if (uKind < 2.5) {
      float lane = (d - 8.2) / 1.5, on = step(0.0, lane) * step(lane, 6.0), edge = abs(fract(lane + 0.5) - 0.5) * 1.5;
      vec3 clayish = vec3(0.42, 0.105, 0.05) * (0.78 + 0.26 * mid + 0.22 * grit); clayish = mix(clayish, vec3(0.82, 0.78, 0.72), smoothstep(0.09, 0.05, edge) * 0.85);
      c = mix(vec3(0.3, 0.28, 0.29) * (0.75 + 0.3 * mid + 0.2 * grit), clayish, on); if (d < 8.2) c = vec3(0.07, 0.17, 0.05) * (0.7 + 0.6 * grit);
    } else {
      vec2 tile = abs(fract(m / 3.0) - 0.5); float seam = smoothstep(0.48, 0.494, max(tile.x, tile.y));
      c = uLand * 1.5 * (0.8 + 0.2 * mid + 0.2 * grit) * (1.0 - 0.3 * seam);
      c = mix(vec3(0.02, 0.085, 0.05) * (0.75 + 0.5 * grit), c, smoothstep(12.0, 12.1, d)); c = mix(c, vec3(0.7), smoothstep(0.12, 0.06, abs(d - 7.1)) + smoothstep(0.12, 0.06, abs(d - 12.05)));
    }
    return c;
  }`;

export function land(id) {
  const material = clay({ color: '#ffffff', glow: 0, rough: 0.96 }), base = material.onBeforeCompile, uniforms = turfUniforms(id);
  material.onBeforeCompile = (shader) => {
    base(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = (modelMatrix * vec4(position, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vSpot;\n${TURF}`)
      .replace('#include <map_fragment>', 'diffuseColor.rgb = landAt(vSpot, 1.0 - smoothstep(0.06, 0.4, fwidth(vSpot.x) + fwidth(vSpot.y)));');
  };
  material.customProgramCacheKey = () => 'land';
  const mesh = new T.Mesh(new T.CircleGeometry(420, 48), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(50, -0.08, 32);
  mesh.receiveShadow = true;
  return mesh;
}
