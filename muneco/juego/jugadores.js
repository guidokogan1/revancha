import * as T from 'three';
import { Muneco } from '../muneco.js';

const NATURAL = ['#3a2018', '#5a3018', '#2a1a22', '#7a4420'], LOUD = ['#f0692a', '#ffc52e', '#f3f0ff', '#3a2018', '#c9412e'];
export const HAIRS = ['quiff', 'crop', 'mullet', 'curls', 'spikes', 'afro', 'buzz', 'slick', 'crest', 'long', 'bun', 'quiff', 'crop', 'curls'];
export const SKINS = ['#fbd3b4', '#f6bf98', '#eeb185', '#f3c19c', '#d8925f', '#c47f50', '#e8a878', '#a4653c', '#80502f', '#643f28'];
export const maneOf = (skin, seed) => { const tone = SKINS.indexOf(skin); return tone > 6 ? (seed % 7 == 0 ? '#ffd35a' : ['#231a2e', '#2e1c18'][seed % 2]) : seed % 5 < 2 && tone < 4 ? LOUD[(seed >>> 3) % LOUD.length] : NATURAL[seed % NATURAL.length]; };

const HEADS = [
  { jaw: 0.7, chin: 0.58, thick: 0.1, long: 0.27 },
  { jaw: 0.62, chin: 0.55, nose: [0.11, 0.1, 0.12], thick: 0.075, long: 0.25 },
  { jaw: 0.86, chin: 0.62, nose: [0.19, 0.12, 0.15], thick: 0.115, long: 0.28 },
  { jaw: 0.76, chin: 0.66, nose: [0.15, 0.15, 0.17], thick: 0.095, long: 0.3 },
];
const EYES = [
  { iris: '#8a5a24', lid: 0.13, tilt: 0.04 }, { iris: '#2f9d5c', tall: 60, lid: 0.08, tilt: 0.1, mouth: 0.95, skew: -1 }, { iris: '#3f8cff', wide: 42, tall: 45, lid: 0.26, tilt: -0.04, gap: 66, mouth: 1.12 },
  { iris: '#c98a2a', wide: 49, tall: 52, lid: 0.3, gap: 68 }, { iris: '#5a3a20', wide: 44, tall: 58, lid: 0.05, gap: 60, skew: -1 }, { iris: '#6b4a9e', wide: 46, tall: 50, lid: 0.2, tilt: 0.12, mouth: 1.05 },
];
const BOOTS = [['#2b2550', '#ffd23f'], ['#ffffff', '#ff5a4a'], ['#ff7a2e', '#ffffff'], ['#3f8cff', '#ffffff'], ['#ffd23f', '#2b2550'], ['#2fc477', '#ffffff']];
const light = (hex) => { const c = new T.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.34; };
const dark = (hex, k) => `#${new T.Color(hex).multiplyScalar(k).getHexString()}`;
const loud = (hex) => { const c = new T.Color(hex), hsl = {}; c.getHSL(hsl); return hsl.s < 0.12 ? hex : `#${c.setHSL(hsl.h, Math.min(1, hsl.s * 1.15), Math.min(0.72, Math.max(0.3, hsl.l * 1.08))).getHexString()}`; };

const wear = (look, kit) => {
  const { seed } = look, shape = HEADS[(seed >>> 5) % HEADS.length], pale = SKINS.indexOf(look.skin) < 4, beard = [0, 0, 1, 0, 2, 0, 3, 0, 0][(seed >>> 8) % 9], [boots, sole] = BOOTS[(seed >>> 11) % BOOTS.length];
  const face3 = { ...EYES[(seed >>> 2) % EYES.length], freckles: pale && seed % 4 == 1 ? 1 : 0, beard, stubble: beard == 0 && seed % 3 == 0 ? 1 : 0, blush: pale ? 0.95 : 0.6 };
  const shirt = loud(kit.shirt), accent = kit.stripe ? loud(kit.stripe) : dark(shirt, 0.72), edge = accent.toLowerCase() == shirt.toLowerCase() ? (light(shirt) ? '#2b2550' : '#ffffff') : accent;
  return [
    { ...look, shape, face3, brow: dark(look.hair, 0.72), boots },
    { shirt, stripe: edge, design: kit.stripe ? kit.design : 'plain', sleeve: shirt, trim: edge, shorts: loud(kit.shorts), hem: edge, socks: loud(kit.socks), boots, sole, ink: light(shirt) ? '#2b2550' : '#ffffff', band: edge },
  ];
};

export class Player extends Muneco {
  constructor(look, kit, number, keeper, fine = false) {
    super(...wear(look, kit), number == null ? '' : String(number), keeper, fine);
  }
  mittSkin() { return new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.85, envMapIntensity: 0.55 }); }
}
