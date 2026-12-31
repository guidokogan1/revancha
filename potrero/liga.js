import { CAST, KITS, NIGHT } from './gente.js';
import { SKIN, CHEEK, HAIR, FACE, SHAPE, BODY, STYLE, NAMES, CLUBS, WOOL, GLOVES, LINES, BEATS } from './datos.js';

export const OURS = ['vega', 'paz', 'sosa', 'luna', 'arce'], THEIRS = ['muro', 'cabrera', 'rios', 'ledesma', 'toledo'];
export const JOB = { vega: 'arco', paz: 'defensa', sosa: 'banda', luna: 'banda', arce: 'ataque', muro: 'arco', cabrera: 'defensa', rios: 'banda', ledesma: 'banda', toledo: 'ataque' };
export const TITLE = { arco: 'Arco', defensa: 'Defensa', banda: 'Banda', ataque: 'Ataque' };
export const GIVES = { arco: 'Más tiempo para atajar', defensa: 'Más fácil quitar', banda: 'Más fácil el córner', ataque: 'Más fácil el gol' };
const ORIGINAL = Object.fromEntries(Object.entries(CAST).map(([slot, one]) => [slot, one]));
const dice = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pick = (list, roll) => list[Math.floor(roll() * list.length)];
const kit = (shirt, shorts, socks, ink, boots = '#f3f1ea') => ({ shirt, stripe: shirt, design: 'plain', sleeve: shirt, trim: ink, shorts, hem: shorts, socks, boots, sole: '#23222e', ink, band: shirt == '#f4f1e6' ? shorts : shirt, laces: boots });
const HOME = { wool: { knit: '#b8362c' }, tela: null }, HOMEGK = { wool: { knit: '#e2a41f' }, tela: null };

export function dress({ name, number, barrio, skin, hair, face, more = {} }, slot, side) {
  const ours = OURS.includes(slot), keeper = JOB[slot] == 'arco', { wool: tone, tela } = side || (keeper ? HOMEGK : HOME), [dark, brow] = HAIR[hair];
  return { name, number: String(number), kit: keeper ? (ours ? 'vega' : 'arquero') : ours ? 'bola' : 'halcones', keeper, tela, look: { barrio, seed: 100 + name.length * 7 + skin * 3, skin: SKIN[skin], hair: dark, brow, style: STYLE[barrio], guantes: keeper ? 1 : 0, ...(more.barba && { barba: 1 }), ...(more.bigote && { bigote: more.bigote }), ...(more.pecas && { pecas: more.pecas }), cara: FACE[face], cuerpo: BODY[face], ropa: { skin: SKIN[skin], hair: dark, brow, cachete: CHEEK[skin], knit: tone.knit, raya: tone.raya || (ours && !keeper ? '#b3271f' : tone.knit), ...(tone.digit && { digit: tone.digit }), ...(tone.felt && { felt: tone.felt }), ...(barrio == 'gorro' && { cap: tone.cap || tone.knit }) }, ...SHAPE[face], alto: ours ? 1 : { larga: 1.05, ancha: 1.03, redonda: 0.94, fina: 0.97 }[face] || 1, face3: { iris: '#7a4a1c', wide: 43, tall: 48, lid: 0.2, blush: 0.6, beard: more.barba ? 2 : more.bigote ? 1 : 0, freckles: more.pecas ? 1 : 0 } } };
}
const DORSAL = { arco: [1], defensa: [2, 4, 6], banda: [3, 5, 7, 8], ataque: [9, 7, 8] };
export function person(seed, job, taken = []) {
  const roll = dice(seed), face = pick(Object.keys(FACE), roll), soft = face == 'redonda' || face == 'fina', barrio = pick((soft ? ['cola', 'rodete', 'melena', 'afro', 'trenzas', 'mechones', 'flequillo'] : ['mechones', 'recto', 'jopo', 'rulos', 'calvo', 'flequillo', 'trenzas', 'afro', 'gorro', 'melena']).filter((one) => !taken.includes(one)), roll), skin = Math.floor(roll() * SKIN.length), fair = skin < 2, hair = pick(fair ? ['negro', 'cast', 'rojo', 'rubio', 'cast', ...(soft ? [] : ['gris'])] : skin < 4 ? ['negro', 'cast', 'negro', ...(soft ? [] : ['gris'])] : ['negro'], roll), fur = soft ? 0 : roll();
  let name = pick(NAMES, roll); for (let i = 0; taken.includes(name) && i < 40; i++) name = pick(NAMES, roll); const free = DORSAL[job].filter((n) => !taken.includes(n));
  return { name, number: pick(free.length ? free : DORSAL[job], roll), barrio, skin, hair, face, more: { ...(fur > 0.78 && { barba: 1 }), ...(fur > 0.6 && fur <= 0.78 && { bigote: 0.08 }), ...(fair && roll() > 0.7 && { pecas: 0.8 }) } };
}
const club = (name, hue, ink, wool, gk, men) => ({ name, code: name.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(), hue, ink, wool, gk, men });
const FIXED = {
  halcones: club('Halcones', '#1f46b8', '#fff6e4'),
  galgos: club('Galgos', '#1c6b3c', '#fff6e4', { wool: { knit: '#2f8f4e' }, tela: kit('#0e4d34', '#f4f6ff', '#0e4d34', '#ffffff') }, { wool: { knit: '#8fa83a' }, tela: kit('#b9dc3a', '#23222e', '#b9dc3a', '#23222e') }, [[1, 'Ibarra', 'calvo', 4, 'negro', 'larga', { barba: 1 }], [5, 'Quiroga', 'rulos', 1, 'gris', 'larga'], [8, 'Vidal', 'cola', 2, 'cast', 'fina'], [6, 'Acuña', 'recto', 4, 'negro', 'recta'], [9, 'Prado', 'flequillo', 0, 'negro', 'fina']]),
  tornado: club('Tornado', '#f4ead2', '#23222e', { wool: { knit: '#e6dcc4', raya: '#27356e', digit: '#27356e', felt: '#27356e' }, tela: kit('#f4f1e6', '#27356e', '#f4f1e6', '#27356e') }, { wool: { knit: '#3a3a46', cap: '#d8702a', raya: '#d8702a' }, tela: kit('#3a3a52', '#23222e', '#3a3a52', '#ffffff') }, [[1, 'Soto', 'gorro', 1, 'cast', 'ancha', { bigote: 0.08 }], [2, 'Núñez', 'trenzas', 5, 'negro', 'recta'], [7, 'Ferreyra', 'melena', 0, 'rubio', 'redonda'], [4, 'Medina', 'mechones', 0, 'rojo', 'recta', { pecas: 0.8 }], [9, 'Bravo', 'afro', 4, 'negro', 'fina']]),
  titanes: club('Titanes', '#23222e', '#ffcf1f', { wool: { knit: '#30303c', raya: '#e2a41f', digit: '#f0b63a', felt: '#1c1c26' }, tela: kit('#2c2a40', '#17162a', '#ffd21f', '#ffd21f') }, { wool: { knit: '#c9527c' }, tela: kit('#ff5f9a', '#7a1f48', '#ff5f9a', '#ffffff') }, [[1, 'Roca', 'recto', 5, 'negro', 'ancha', { barba: 1 }], [4, 'Ponce', 'calvo', 2, 'cast', 'ancha', { barba: 1 }], [8, 'Salas', 'rodete', 2, 'negro', 'redonda'], [3, 'Duarte', 'jopo', 1, 'negro', 'larga'], [9, 'Rey', 'rulos', 3, 'negro', 'recta', { bigote: 0.075 }]]),
};
export const matches = (level) => Math.min(6, 2 + level);
export const power = (level, step) => 46 + (level - 1) * 5 + step * 2 + (step == matches(level) - 1 ? (level > 1 ? 8 : 2) : 0);
const known = (level, step) => { const last = step == matches(level) - 1; if (level == 1) return ['galgos', 'tornado', 'halcones'][step]; if (!last) return null; return level % 5 == 0 ? 'halcones' : level % 5 == 2 ? 'titanes' : null; };
export const beatOf = (level) => { const last = known(level, matches(level) - 1), pool = BEATS[last] || BEATS.any; return BEATS[level] || pool[level % pool.length]; };
export function rivalOf(level, step) {
  const id = known(level, step), force = power(level, step), seed = level * 131 + step * 17, roll = dice(seed), key = id || `${level}-${step}`, last = step == matches(level) - 1;
  let base = FIXED[id], men; if (id == 'halcones') men = Object.fromEntries(THEIRS.map((slot) => [slot, ORIGINAL[slot]]));
  else if (base) men = Object.fromEntries(THEIRS.map((slot, i) => { const [number, name, barrio, skin, hair, face, more] = base.men[i]; return [slot, dress({ number, name, barrio, skin, hair, face, more }, slot, i ? base.wool : base.gk)]; }));
  else { const first = Math.floor(dice(level * 7 + 3)() * CLUBS.length), name = CLUBS[(first + step * 11) % CLUBS.length], cloth = WOOL[(level + step * 3) % WOOL.length], glove = GLOVES[(level + step) % GLOVES.length], taken = []; base = club(name, cloth.hue, cloth.ink); const side = { wool: cloth.wool, tela: kit(...cloth.kit) }, gk = { wool: glove.wool, tela: kit(...glove.kit) }; men = Object.fromEntries(THEIRS.map((slot, i) => { const one = person(seed * 9 + i * 101, JOB[slot], taken); taken.push(one.name, one.number, one.barrio); return [slot, dress(one, slot, i ? side : gk)]; })); }
  const said = id == 'halcones' ? LINES.halcones[Math.floor(level / 5) % LINES.halcones.length] : id && LINES[id] ? pick(LINES[id], roll) : pick(last ? LINES.final : LINES.any, roll);
  return { key, id, name: base.name, code: base.code, hue: base.hue, ink: base.ink, men, force, said, last, sky: level == 1 ? step : Math.floor(roll() * 4) };
}

export const KEY = 'bola-futbol';
const START = OURS.map((slot) => ({ id: slot, slot, n: 50 }));
export const blank = () => ({ v: 1, level: 1, step: 0, coins: 0, won: 0, best: 1, squad: START.map((one) => ({ ...one })), five: Object.fromEntries(OURS.map((slot) => [slot, slot])), market: null, round: 0, beat: {}, seen: {}, sound: true, last: null, first: null, vote: null, why: [], red: null, copia: null, potrero: { played: 0, time: 0 }, pixel: { played: 0, time: 0 } });
export const libro = blank();
try { const old = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('revancha-liga') || 'null'); if (old && old.v == 1 && Array.isArray(old.squad) && OURS.every((slot) => old.squad.some((one) => one && one.n > 0 && one.slot && one.id == old.five[slot]))) Object.entries(old).forEach(([key, value]) => { const base = libro[key], same = base == null || (value != null && typeof value == typeof base && Array.isArray(value) == Array.isArray(base)); if (same && !(typeof base == 'number' && !(value >= 0))) libro[key] = value; }), (libro.level = Math.max(1, Math.floor(libro.level))), (libro.step = Math.min(matches(libro.level) - 1, Math.floor(libro.step))), (libro.squad = libro.squad.filter((one) => one && one.id && one.n > 0 && one.slot)); } catch { libro.lost = true; }
let shut = false, tell = null;
export const cerrar = () => { shut = true; }, avisar = (fn) => { tell = fn; };
export const guardar = () => { if (shut) return; if (tell) tell(); try { localStorage.setItem(KEY, JSON.stringify(libro)); } catch { libro.lost = true; } };
export const borrar = () => { const { sound, last, first, vote, why, red, copia, potrero, pixel } = libro; Object.assign(libro, blank(), { sound, last, first, vote, why, red, copia, potrero, pixel }); guardar(); };
export const LOOKS = { potrero: 'Plastilina', pixel: 'Retro' };
export const WHY = ['Los jugadores', 'La cancha', 'Cómo se mueve', 'Cómo se juega'];
export const carta = () => { const mins = (look) => { const m = Math.round(libro[look].time / 60); return m < 1 ? 'menos de 1 min' : `${m} min`; }, games = (look) => `${libro[look].played} ${libro[look].played == 1 ? 'partido' : 'partidos'}`; return [`Bola Fútbol, mi voto: ${LOOKS[libro.vote] || 'me gustan los dos'}`, libro.why.length ? `Por: ${libro.why.join(', ').toLowerCase()}` : '', `Plastilina: ${mins('potrero')}, ${games('potrero')}`, `Retro: ${mins('pixel')}, ${games('pixel')}`, libro.first ? `Empecé por ${LOOKS[libro.first]}` : '', `Llegué al nivel ${libro.best}`].filter(Boolean).join('\n'); };

export const owned = (id) => libro.squad.find((one) => one.id == id), starter = (slot) => owned(libro.five[slot]), plays = (id) => OURS.find((slot) => libro.five[slot] == id);
export const bodyOf = (one, slot = one.slot) => (ORIGINAL[one.id] && one.id == slot ? ORIGINAL[one.id] : dress(one.who || person(one.s, JOB[one.slot]), slot));
export const force = () => Math.round(OURS.reduce((sum, slot) => sum + starter(slot).n, 0) / 5);
export const trainCost = (one) => Math.round(20 + Math.max(0, one.n - 50) * 2.25);
export const train = (one) => { const cost = trainCost(one); if (libro.coins < cost) return false; libro.coins -= cost; one.n += 5; guardar(); return true; };
export const worth = (one) => Math.round((12 + Math.max(0, one.n - 48) * 2.2) * 0.5);
export function market() {
  const { level, step, round } = libro, key = `${level}.${step}.${round}`; if (libro.market && libro.market.key == key) return libro.market.list; const roll = dice(level * 977 + step * 61 + round * 13 + 5), taken = libro.squad.map((one) => bodyOf(one).name), jobs = ['arco', 'defensa', 'banda', 'ataque', 'banda'], from = Math.floor(roll() * 5);
  const list = [0, 1, 2].map((i) => { const job = jobs[(from + i * 2) % 5], s = 1000 + Math.floor(roll() * 9e6), slot = job == 'banda' ? (roll() < 0.5 ? 'sosa' : 'luna') : OURS.find((one) => JOB[one] == job), n = Math.max(46, power(level, step) + Math.round(roll() * 9 - 2)), who = person(s, job, taken); taken.push(who.name); return { id: `s${s}`, s, slot, n, who, price: Math.round((14 + Math.max(0, n - 48) * 3.8) * (0.8 + roll() * 0.4)) }; });
  libro.market = { key, list }; guardar(); return list;
}
export const weaker = (job) => OURS.filter((slot) => JOB[slot] == job).sort((a, b) => starter(a).n - starter(b).n)[0];
export const enter = (one) => { const slot = weaker(JOB[one.slot]); libro.five[slot] = one.id; guardar(); return slot; };
export const buy = (one) => { if (libro.coins < one.price) return null; libro.coins -= one.price; const { price, ...mine } = one; libro.squad.push(mine); libro.market.list = libro.market.list.filter((other) => other.id != one.id); const slot = weaker(JOB[one.slot]), joins = starter(slot).n < one.n; if (joins) libro.five[slot] = one.id; guardar(); return joins ? slot : 'banco'; };
export const sell = (one) => { if (plays(one.id)) return false; libro.coins += worth(one); libro.squad = libro.squad.filter((other) => other != one); guardar(); return true; };
export const prize = (level, last) => (last ? 40 + level * 18 : 14 + level * 5);
export function settle(won, goals) {
  const { level, step } = libro, last = step == matches(level) - 1, tie = `${level}.${step}`, coins = (won ? prize(level, last) * (last && level > 1 && level % 5 == 0 ? 2 : 1) : 8 + level * 2) + Math.min(goals, 6) * 3; libro.coins += coins; libro.round++; if (won) { delete libro.beat[tie]; if (last) { libro.won++; libro.level++; libro.step = 0; libro.best = Math.max(libro.best, libro.level); } else libro.step++; } else libro.beat = { [tie]: (libro.beat[tie] || 0) + 1 }; guardar(); return { coins, cup: won && last, level };
}
const PART = { atk: ['arce', 'sosa', 'luna'], save: ['vega'], quita: ['paz'], corner: ['sosa', 'arce'] };
export const hardness = (part, taker, { level, step } = libro) => { const own = PART[part].map((slot) => starter(taker && part == 'atk' && libro.five[taker] ? taker : slot).n), mine = own.reduce((a, b) => a + b, 0) / own.length, gap = Math.max(-0.6, Math.min(1.5, (power(level, step) - mine) / 24)), pity = Math.min(0.3, (libro.beat[`${level}.${step}`] || 0) * 0.06); return Math.max(0, Math.min(2.4, Math.min(1.45, 0.12 + 0.52 * Math.log(1 + (level - 1) / 3)) + 0.16 * Math.log(Math.max(1, level / 37)) + 0.38 * gap - pity)); };
export const telaOf = (one, pixel) => ({ ...(pixel ? NIGHT : KITS)[one.kit], ...(pixel && one.tela) });
export const amistoso = (last) => { const rest = [last, rivalOf(libro.level, libro.step).key], all = []; for (let level = Math.max(1, libro.level - 1); level <= libro.level + 1; level++) for (let step = 0; step < matches(level); step++) if (!rest.includes(rivalOf(level, step).key)) all.push({ level, step }); return { ...all[Math.floor(Math.random() * all.length)], sede: Math.floor(Math.random() * 5) }; };
export const TRAITS = { rapidos: ['Rápidos', 'quita'], amagan: ['Amagan', 'quita'], arquero: ['Buen arquero', 'atk'], pegan: ['Pegan fuerte', 'save'] };
export const traitOf = ({ key }) => { const seed = [...key].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7); return Object.keys(TRAITS)[Math.floor(dice(seed % 99991)() * 4)]; };
const stock = new Map();
export const shownBody = (one, slot) => { const key = `${one.id}@${slot}`; if (!stock.has(key)) stock.set(key, bodyOf(one, slot)); return stock.get(key); };
export const regreso = () => { const away = (5 - (libro.level % 5)) % 5; return libro.level < 2 || !away ? 'Halcones espera en la final' : away == 1 ? 'Halcones vuelve en el próximo nivel' : `Halcones vuelve en ${away} niveles`; };

export const habil = (one) => /banda|ataque/.test(JOB[one.slot]) && (one.s ? dice(one.s + 77)() < 0.45 : one.id == 'sosa');
export const cinco = () => OURS.map((slot) => { const one = starter(slot); return one.s || 1 + Math.max(0, OURS.indexOf(one.id)); });
export function visita({ id, name, five }) {
  const seed = parseInt(id.slice(0, 6), 16) || 1, cloth = [2, 3, 4, 5, 6, 7].map((i) => WOOL[i])[seed % 6], glove = [0, 1, 3].map((i) => GLOVES[i] || GLOVES[0])[seed % 3], side = { wool: cloth.wool, tela: kit(...cloth.kit) }, gk = { wool: glove.wool, tela: kit(...glove.kit) }, list = five || [1, 2, 3, 4, 5], taken = [];
  const men = Object.fromEntries(THEIRS.map((slot, i) => {
    const own = list[i] <= 5 && ORIGINAL[OURS[Math.max(1, list[i]) - 1]], { wool, tela } = i ? side : gk;
    if (own && !!own.keeper == !i) { taken.push(own.name); const { cap, ...ropa } = own.look.ropa || {}; return [slot, { ...own, kit: i ? 'halcones' : 'arquero', tela, look: { ...own.look, ropa: { ...ropa, knit: wool.knit, raya: wool.raya || wool.knit, ...(wool.digit && { digit: wool.digit }), ...(wool.felt && { felt: wool.felt }) } } }]; }
    const one = person(list[i], JOB[slot], taken); taken.push(one.name, one.number, one.barrio); return [slot, dress(one, slot, i ? side : gk)];
  }));
  return { key: `red-${id}-${list.join('.')}`, id: null, name, code: name.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase(), hue: cloth.hue, ink: cloth.ink, men, force: 50, said: '', last: false, sky: seed % 4 };
}
