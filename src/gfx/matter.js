import { POSTER } from './style.js';
import * as T from 'three';
import { MATTER } from './matter-data.js';

const NAMES = Object.keys(MATTER.layers), SIDE = 512;
export const KIND = { ...Object.fromEntries(NAMES.map((name, i) => [name, i])), plain: 20, paint: 21, glass: 22, metal: 23 };

const stack = (pixels, side) => {
  const texture = new T.DataArrayTexture(pixels, side, side, NAMES.length);
  Object.assign(texture, { format: T.RGBAFormat, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: side > 1 ? T.LinearMipmapLinearFilter : T.LinearFilter, generateMipmaps: side > 1, anisotropy: 4, needsUpdate: true });
  return texture;
};
const blank = (tone) => stack(new Uint8Array(NAMES.length * 4).map((_, i) => tone[i % 4]), 1);
const flat = new T.DataTexture(new Uint8Array([120, 140, 150, 255]), 1, 1);
flat.needsUpdate = true;

export const matter = { uSkin: { value: blank([162, 162, 162, 255]) }, uPelt: { value: blank([128, 128, 200, 255]) } };
export const skies = Object.fromEntries(Object.entries(MATTER.skies).map(([id, one]) => [id, { map: { value: flat }, ready: { value: 0 }, sun: one.sun, cover: one.cover }]));
export const foliage = { value: flat };

const picture = async (url) => { const image = new Image(); image.src = url; await image.decode(); return image; };

async function fill(slot) {
  const pixels = new Uint8Array(SIDE * SIDE * 4 * NAMES.length), canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  const images = await Promise.all(NAMES.map((name) => picture(MATTER.layers[name][slot])));
  images.forEach((image, i) => { pen.drawImage(image, 0, 0); pixels.set(pen.getImageData(0, 0, SIDE, SIDE).data, i * SIDE * SIDE * 4); });
  return stack(pixels, SIDE);
}

let waiting;
export const loaded = () => waiting || (waiting = (async () => {
  const [skin, pelt, leaves, ...domes] = await Promise.all([fill(0), fill(1), picture(MATTER.trees), ...Object.values(MATTER.skies).map((one) => picture(one.picture))]);
  matter.uSkin.value = skin;
  matter.uPelt.value = pelt;
  foliage.value = Object.assign(new T.Texture(leaves), { colorSpace: T.SRGBColorSpace, anisotropy: 4, needsUpdate: true });
  Object.keys(MATTER.skies).forEach((id, i) => {
    skies[id].map.value = Object.assign(new T.Texture(domes[i]), { wrapS: T.RepeatWrapping, minFilter: T.LinearFilter, generateMipmaps: false, needsUpdate: true });
    skies[id].ready.value = 1;
  });
  return true;
})());

export const SKIN = `uniform mediump sampler2DArray uSkin, uPelt;
  vec3 warmth(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)) / 0.36; }
  float mote(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(41.3, 289.1)), dot(i + vec2(1, 0), vec2(41.3, 289.1)), dot(i + vec2(0, 1), vec2(41.3, 289.1)), dot(i + 1.0, vec2(41.3, 289.1)))) * 45758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  vec3 skinAt(int layer, vec2 uv){ return warmth(texture(uSkin, vec3(uv, float(layer))).rgb); }
  vec3 peltAt(int layer, vec2 uv){ vec3 v = texture(uPelt, vec3(uv, float(layer))).xyz; return vec3(v.xy * 2.0 - 1.0, v.z); }
  float outAt(vec2 m){ vec2 q = abs(m - vec2(50.0, 32.0)) - vec2(50.0, 32.0); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
  float poolAt(vec2 m){ return smoothstep(0.56, 0.6, mote(m * 0.12 + 31.0) * 0.62 + mote(m * 0.45 + 5.0) * 0.28 + mote(m * 2.1) * 0.1) * smoothstep(1.2, 2.6, outAt(m)); }`;

const SCALE = { plaster: 6, brick: 4.2, tile: 5, iron: 5.5, stone: 8, wood: 4, asphalt: 6, dirt: 6, lawn: 5, path: 5 };

export function dress(shader, wet) {
  Object.assign(shader.uniforms, matter, { uDamp: wet });
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKind; flat varying int vKind; varying vec3 vSpace;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 placed = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        placed = instanceMatrix * placed;
      #endif
      vSpace = (modelMatrix * placed).xyz; vKind = int(aKind + 0.5);`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      flat varying int vKind; varying vec3 vSpace; uniform float uDamp; ${SKIN}
      const float SIZES[${NAMES.length}] = float[${NAMES.length}](${NAMES.map((name) => (1 / SCALE[name]).toFixed(4)).join(', ')});`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec3 across = vec3(0.0), upward = vec3(0.0), relief = vec3(0.0); float pool = 0.0;
      if (vKind < ${NAMES.length}) {
        vec3 sx = dFdx(vSpace), sy = dFdy(vSpace), face = cross(sx, sy); face /= max(length(face), 1e-9);
        across = abs(face.y) > 0.8 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(-face.z, 0.0, face.x) + 1e-5); upward = cross(across, face);
        float size = SIZES[vKind]; vec2 uv = vec2(dot(vSpace, across), dot(vSpace, upward)) * size, ux = vec2(dot(sx, across), dot(sx, upward)) * size, uy = vec2(dot(sy, across), dot(sy, upward)) * size;
        vec3 grain = warmth(textureGrad(uSkin, vec3(uv, float(vKind)), ux, uy).rgb); vec3 cut = textureGrad(uPelt, vec3(uv, float(vKind)), ux, uy).xyz;
        #ifdef USE_MAP
          float pane = smoothstep(1.02, 1.12, sampledDiffuseColor.b / max(sampledDiffuseColor.r, 0.01)); grain = mix(grain, vec3(1.0), pane);
          roughnessFactor = mix(clamp(cut.z * 1.1, 0.3, 1.0), 0.07, pane); relief = vec3(cut.xy * 2.0 - 1.0, 0.0) * (1.0 - pane);
        #else
          roughnessFactor = clamp(cut.z * 1.15, 0.2, 1.0); relief = vec3(cut.xy * 2.0 - 1.0, 0.0);
        #endif
        float wall = 1.0 - smoothstep(0.3, 0.8, abs(face.y)), stain = mote(vec2(uv.x * 9.0, uv.y * 0.7)) * 0.6 + mote(uv * vec2(23.0, 2.0)) * 0.4, patchy = mote(uv * 1.3 + 9.0) * 0.6 + mote(uv * 4.1) * 0.4;
        ${POSTER ? 'diffuseColor.rgb = inkOf(diffuseColor.rgb); relief = vec3(0.0); if (false)' : ''} diffuseColor.rgb *= grain * mix(0.86 + 0.24 * patchy, (0.7 + 0.42 * patchy) * (1.0 - 0.3 * smoothstep(0.5, 0.85, stain)), wall);
        ${POSTER ? 'if (false)' : ''} diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.09, 0.06), wall * 0.55 * smoothstep(1.7, 0.0, vSpace.y + (patchy - 0.5) * 1.6));
        if (vKind == ${KIND.asphalt} && face.y > 0.8 && vSpace.y < 0.4) {
          pool = poolAt(vSpace.xz) * uDamp; diffuseColor.rgb *= mix(1.0, 0.62, uDamp);
          roughnessFactor = mix(mix(roughnessFactor, 0.42, uDamp * 0.8), 0.03, pool); diffuseColor.rgb *= 1.0 - 0.6 * pool; relief *= 1.0 - pool;
        }
      } else if (vKind == ${KIND.glass}) { roughnessFactor = 0.05; }
      else if (vKind == ${KIND.paint}) { roughnessFactor = 0.24; }
      else if (vKind == ${KIND.metal}) { roughnessFactor = 0.38; }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (vKind < ${NAMES.length}) { vec3 bent = inverseTransformDirection(normal, viewMatrix); normal = normalize((viewMatrix * vec4(normalize(bent + (across * relief.x + upward * relief.y) * 0.9), 0.0)).xyz); }`)
    .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 1.0 - pool;');
}

const GLASS = ['#3c5468', '#243240'], METAL = ['#8d93a5', '#dfe3ea', '#8f949c', '#c9ccd2', '#3c4048', '#2d2a30', '#c4c9d0', '#a9afb7', '#6a74a4', '#59628c', '#5f6b78', '#f2f2f2'];
const BOOK = {
  brick: ['#a8573f', '#9c4a36', '#c9826a', '#8c5a48', '#8c6a58', '#c98f58', '#b57e4b'], tile: ['#b5553a', '#a94c34', '#c8674a', '#8c4a34'], iron: ['#39426b', '#43396c'],
  wood: ['#2f5d50', '#7a3b2a', '#3a4c78', '#5b4030', '#7a5a44', '#5c4334', '#6b5a4c', '#8c5a3a', '#6b3f2a', '#6f4c34'], asphalt: ['#5d5d68', '#63636e'],
  stone: ['#bdb3a6', '#e4dccd', '#b9ada0', '#cfc6c0', '#a59a9c', '#cdbda2', '#a3a3b4', '#9595a8', '#e8e2d6', '#7fb0b2', '#6c9da2', '#d9cfc0', '#b8a898', '#e6dccb'],
};
const FOUND = new Map([...GLASS.map((tone) => [tone, KIND.glass]), ...METAL.map((tone) => [tone, KIND.metal]), ...Object.entries(BOOK).flatMap(([name, tones]) => tones.map((tone) => [tone, KIND[name]]))]);
export const kindOf = (color) => FOUND.get(typeof color == 'string' ? color.toLowerCase() : color) ?? KIND.plaster;
