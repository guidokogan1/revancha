import { CAST, KITS, NIGHT } from './gente.js';

const SKIN = ['#e2a883', '#d79a70', '#cf8f63', '#b87750', '#9a5c3d', '#7d4a34'], CHEEK = ['#cf6238', '#c45f35', '#b9552f', '#a04a28', '#87452a', '#6a3522'];
const HAIR = { negro: ['#33251f', '#241915'], cast: ['#6a4230', '#4c2e20'], rojo: ['#a8432a', '#8a341c'], rubio: ['#d49a3a', '#b9822c'], gris: ['#96918a', '#6d6963'] };
const FACE = {
  ancha: { wide: 0.575, taper: 0.12, round: 0.44, ceja: 0.056, nose: { w: 0.175, h: 0.125, d: 0.155, y: 0.59 } },
  larga: { wide: 0.475, taper: 0.02, high: 1.57, round: 0.34, nose: { w: 0.125, h: 0.15, d: 0.18, y: 0.6 } },
  redonda: { wide: 0.495, taper: 0.05, high: 1.45, round: 0.46, ceja: 0.042, boca: 0.84, nose: { w: 0.115, h: 0.1, d: 0.115, y: 0.565 } },
  fina: { wide: 0.465, taper: 0.03, high: 1.48, round: 0.43, ceja: 0.042, boca: 0.86, nose: { w: 0.115, h: 0.105, d: 0.135, y: 0.57 } },
  recta: { wide: 0.505, taper: 0.03, round: 0.32, nose: { w: 0.155, h: 0.12, d: 0.15, y: 0.58 } },
};
const SHAPE = {
  ancha: { build: { wide: 1.12, limb: 1.1 }, shape: { age: 0.8, brow: 0.94, jaw: 0.84, chin: 0.66, nose: [0.2, 0.15, 0.19], thick: 0.11, long: 0.28, ear: 1.1 } },
  larga: { build: { wide: 1, limb: 1.04 }, shape: { age: 0.6, tall: 1.1, jaw: 0.6, chin: 0.76, nose: [0.15, 0.14, 0.2], thick: 0.09, long: 0.27, ear: 0.95 } },
  redonda: { build: { wide: 0.9, limb: 0.92 }, shape: { age: 0, soft: 1, tall: 0.95, jaw: 0.54, chin: 0.54, nose: [0.11, 0.1, 0.12], thick: 0.065, long: 0.24, ear: 0.88, cheek: 1.15 } },
  fina: { build: { wide: 0.9, limb: 0.94 }, shape: { age: 0.1, soft: 1, tall: 1.04, jaw: 0.5, chin: 0.62, nose: [0.12, 0.11, 0.17], thick: 0.065, long: 0.25, ear: 0.88 } },
  recta: { build: { wide: 1, limb: 1.04 }, shape: { age: 0.3, tall: 1.03, jaw: 0.68, chin: 0.7, nose: [0.17, 0.13, 0.17], thick: 0.09, long: 0.26, ear: 0.92 } },
};
const BODY = { ancha: { limb: 1.08, waist: 1.1 }, larga: { limb: 1.02, waist: 0.98 }, redonda: { limb: 0.9, waist: 0.97 }, fina: { limb: 0.92, waist: 0.95 }, recta: { limb: 1.02, waist: 1 } };
const STYLE = { mechones: 'mop', cola: 'cola', calvo: 'calvo', gorro: 'gorro', recto: 'buzz', rodete: 'bun', afro: 'curls', jopo: 'mullet', melena: 'long', trenzas: 'crest', rulos: 'afro', flequillo: 'mop' };
const kit = (shirt, shorts, socks, ink, trim = ink, boots = '#f3f1ea') => ({ shirt, stripe: shirt, design: 'plain', sleeve: shirt, trim, shorts, hem: shorts, socks, boots, sole: '#23222e', ink, band: ink, laces: boots });
let seed = 100;
const player = (team, keeper) => ([number, name, barrio, skin, hair, face, more = {}]) => {
  const tone = keeper ? team.gk : team.wool, [dark, brow] = HAIR[hair]; seed += 7;
  return { name, number: String(number), kit: keeper ? 'arquero' : 'halcones', keeper: !!keeper, tela: keeper ? team.kits[1] : team.kits[0], look: { barrio, seed, skin: SKIN[skin], hair: dark, brow, style: STYLE[barrio], guantes: keeper ? 1 : 0, ...(more.barba && { barba: 1 }), ...(more.bigote && { bigote: more.bigote }), ...(more.pecas && { pecas: more.pecas }), cara: FACE[face], cuerpo: BODY[face], ropa: { skin: SKIN[skin], hair: dark, brow, cachete: CHEEK[skin], knit: tone.knit, raya: tone.raya || tone.knit, ...(tone.digit && { digit: tone.digit }), ...(tone.felt && { felt: tone.felt }), ...(barrio == 'gorro' && { cap: tone.cap || tone.knit }) }, ...SHAPE[face], face3: { iris: '#7a4a1c', wide: 43, tall: 48, lid: 0.2, blush: 0.6, beard: more.barba ? 2 : more.bigote ? 1 : 0, freckles: more.pecas ? 1 : 0 } } };
};
const SLOTS = ['muro', 'cabrera', 'rios', 'ledesma', 'toledo'];
const team = (id, name, code, hue, ink, note, more, list) => { const one = { id, name, code, hue, ink, note, ...more }; one.men = Object.fromEntries(SLOTS.map((slot, i) => [slot, player(one, !i)(list[i])])); return one; };
export const RIVALS = [
  { id: 'halcones', name: 'Halcones', code: 'HAL', hue: '#1f46b8', ink: '#fff6e4', note: 'Los del barrio de al lado', men: Object.fromEntries(SLOTS.map((slot) => [slot, CAST[slot]])) },
  team('galgos', 'Galgos', 'GAL', '#1c6b3c', '#fff6e4', 'Corren los noventa', { wool: { knit: '#2f8f4e' }, gk: { knit: '#d8702a' }, kits: [kit('#26b35a', '#f4f6ff', '#26b35a', '#ffffff'), kit('#ff8a1f', '#23222e', '#ff8a1f', '#ffffff')] }, [[1, 'Ibarra', 'calvo', 4, 'negro', 'larga', { barba: 1 }], [5, 'Quiroga', 'rulos', 1, 'gris', 'larga'], [8, 'Vidal', 'cola', 2, 'cast', 'fina'], [6, 'Acuña', 'recto', 4, 'negro', 'recta'], [9, 'Prado', 'flequillo', 0, 'negro', 'fina']]),
  team('tornado', 'Tornado', 'TOR', '#f4ead2', '#23222e', 'Pegan de cualquier lado', { wool: { knit: '#e6dcc4', raya: '#27356e', digit: '#27356e', felt: '#27356e' }, gk: { knit: '#3a3a46', cap: '#d8702a', raya: '#d8702a' }, kits: [kit('#f4f1e6', '#27356e', '#f4f1e6', '#27356e'), kit('#3a3a52', '#23222e', '#3a3a52', '#ffffff')] }, [[1, 'Soto', 'gorro', 1, 'cast', 'ancha', { bigote: 0.08 }], [2, 'Núñez', 'trenzas', 5, 'negro', 'recta'], [7, 'Ferreyra', 'melena', 0, 'rubio', 'redonda'], [4, 'Medina', 'mechones', 0, 'rojo', 'recta', { pecas: 0.8 }], [9, 'Bravo', 'afro', 4, 'negro', 'fina']]),
  team('titanes', 'Titanes', 'TIT', '#23222e', '#ffcf1f', 'Nadie les ganó', { wool: { knit: '#30303c', raya: '#e2a41f', digit: '#f0b63a', felt: '#1c1c26' }, gk: { knit: '#c9527c' }, kits: [kit('#2c2a40', '#17162a', '#ffd21f', '#ffd21f'), kit('#ff5f9a', '#7a1f48', '#ff5f9a', '#ffffff')] }, [[1, 'Roca', 'recto', 5, 'negro', 'ancha', { barba: 1 }], [4, 'Ponce', 'calvo', 2, 'cast', 'ancha', { barba: 1 }], [8, 'Salas', 'rodete', 2, 'negro', 'redonda'], [3, 'Duarte', 'jopo', 1, 'negro', 'larga'], [9, 'Rey', 'rulos', 3, 'negro', 'recta', { bigote: 0.075 }]]),
];
export const telaOf = (one, pixel) => ({ ...(pixel ? NIGHT : KITS)[one.kit], ...(pixel && one.tela) });
export const PUESTO = { vega: 'Arco', muro: 'Arco', paz: 'Defensa', cabrera: 'Defensa', sosa: 'Banda derecha', rios: 'Banda derecha', luna: 'Banda izquierda', ledesma: 'Banda izquierda', arce: 'Ataque', toledo: 'Ataque' };
const KEY = 'revancha-dos';
const blank = () => ({ potrero: { cup: 0, won: 0, played: 0, time: 0 }, pixel: { cup: 0, won: 0, played: 0, time: 0 }, first: null, vote: null, why: [], pics: {} });
export const libro = blank();
try { const old = JSON.parse(localStorage.getItem(KEY) || 'null'); if (old && old.potrero && old.pixel) Object.assign(libro, old); } catch { libro.vote = null; }
export const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(libro)); } catch { libro.lost = true; } };
export const LOOKS = { potrero: 'Plastilina', pixel: 'Píxel' };
export const WHY = ['Los jugadores', 'La cancha', 'Cómo se mueve', 'Cómo se juega'];
export const carta = () => { const mins = (look) => { const m = Math.round(libro[look].time / 60); return m < 1 ? 'menos de 1 min' : `${m} min`; }; const games = (look) => `${libro[look].played} ${libro[look].played == 1 ? 'partido' : 'partidos'}`; return [`Revancha, mi voto: ${LOOKS[libro.vote] || 'me gustan los dos'}`, libro.why.length ? `Por: ${libro.why.join(', ').toLowerCase()}` : '', `Jugué ${mins('potrero')} en Plastilina (${games('potrero')}) y ${mins('pixel')} en Píxel (${games('pixel')})`, libro.first ? `Empecé por ${LOOKS[libro.first]}` : ''].filter(Boolean).join('\n'); };
