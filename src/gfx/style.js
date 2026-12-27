import * as T from 'three';
import { PLACES } from './places.js';

export const STYLE = window.ESTILO || '';
export const POSTER = STYLE == 'afiche', RETRO = STYLE == 'consola', NIGHT = STYLE == 'noche';
export const LINES = 270;

const INKS = ['#f3dfb4', '#e4572e', '#17594f', '#e9a23b', '#2f8f83', '#182a3a', '#f8efd8'];
const vec = (hex) => { const c = new T.Color(hex); return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join()})`; };
const chunk = T.ShaderChunk;

if (POSTER) {
  chunk.common += `
    #define POSTER
    const vec3 INKS[${INKS.length}] = vec3[](${INKS.map(vec).join()});
    vec3 inkOf(vec3 c){ vec3 best = INKS[0]; float near = 9.0; vec3 g = pow(max(c, 0.0), vec3(0.45)); for (int i = 0; i < ${INKS.length}; i++) { float d = distance(g, pow(INKS[i], vec3(0.45))); if (d < near) { near = d; best = INKS[i]; } } return best; }`;
  chunk.opaque_fragment = `
    #ifdef PERSON
      const vec3 PERSON_SHADE = vec3(0.5, 0.4, 0.42);
    #else
      const vec3 PERSON_SHADE = vec3(0.34, 0.42, 0.62);
    #endif
    #if defined(STANDARD) || defined(LAMBERT)
      float litOn = dot(reflectedLight.directDiffuse, vec3(1.0)) / max(dot(diffuseColor.rgb, vec3(1.0)), 0.004), litAt = smoothstep(0.2, 0.2 + max(fwidth(litOn), 0.02), litOn);
      outgoingLight = diffuseColor.rgb * mix(PERSON_SHADE, vec3(1.0), litAt);
    #endif
    ${chunk.opaque_fragment}`;
  const day = { sky: ['#e9a23b', '#f3c878', '#e4572e'], fog: '#f3c878', rim: '#ffffff', grass: ['#2c8a63', '#257a57'], line: '#fff3d6', dirt: '#c98a45', land: '#d9a55c', stars: 0, damp: 0, edge: 0, air: 0.4, sun: ['#ffffff', 5, [0.42, 0.42, -0.8]] };
  const dusk = { ...day, sky: ['#182a3a', '#2f6f74', '#f3dfb4'], fog: '#2f6f74', land: '#17394a', grass: ['#2c8a63', '#24755a'], stars: 0 };
  Object.keys(PLACES).forEach((id, i) => Object.assign(PLACES[id], i > 2 ? dusk : day));
}

if (RETRO) {
  chunk.common += '\n#define RETRO\n';
  chunk.project_vertex += '\n  if (gl_Position.w > 0.0) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * vec2(300.0, 170.0) + 0.5) / vec2(300.0, 170.0) * gl_Position.w;';
  chunk.opaque_fragment = `
    #if defined(STANDARD) || defined(LAMBERT)
      float litOn = dot(reflectedLight.directDiffuse, vec3(1.0)) / max(dot(diffuseColor.rgb, vec3(1.0)), 0.004);
      outgoingLight = diffuseColor.rgb * mix(vec3(0.42, 0.44, 0.56), vec3(1.12, 1.06, 0.96), clamp(litOn * 1.1, 0.0, 1.0));
    #endif
    ${chunk.opaque_fragment}`;
  Object.values(PLACES).forEach((place) => Object.assign(place, { damp: 0, edge: 0 }));
}

if (NIGHT) {
  const tints = ['#ffd9b0', '#ffe2bd', '#ffd0a8', '#dfe8ff', '#d6fff4', '#fff0d8'];
  Object.keys(PLACES).forEach((id, i) => Object.assign(PLACES[id], {
    sky: ['#04070d', '#0b1826', '#1d3346'], fog: '#0d1a27', sun: [tints[i], 4.6, [0.75, 0.62, -0.35]], air: 0.3, rim: tints[i], edge: 0.75, stars: 1, damp: 1,
    grass: ['#3f6b3a', '#345a31'], dirt: '#5b4632', land: '#10161c',
  }));
}

export const INK = Object.fromEntries(['sand', 'red', 'deep', 'gold', 'teal', 'navy', 'cream'].map((name, i) => [name, INKS[i]]));
