import { CAST, KITS, NIGHT } from './gente.js';
import { REMERAS, PELOTAS, remera, pelota, choca, lejos } from './ropa.js';
import { TRATOS, marca, ofertas } from './sponsors.js';
import { TOPE, obra, cancha } from './sedes.js';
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
export const NIVELES = ['Barrio', 'Vecinal', 'Zonal', 'Regional', 'Provincial', 'Tercera', 'Segunda', 'Primera', 'Continental', 'Mundial'], nombre = (level) => NIVELES[level - 1] || `Leyenda ${level - 10}`;
export const NEED = 3, FINAL = 5, matches = () => FINAL + 1, media = (level) => 50 + 2 * (level - 1);
export const power = (level, step) => media(level) + (step == FINAL ? 5 : step - 2);
const known = (level, step) => { if (level == 1 && step < 2) return ['galgos', 'tornado'][step]; if (step != FINAL) return null; return level == 1 || level % 5 == 0 ? 'halcones' : level % 5 == 2 ? 'titanes' : null; };
export const beatOf = (level) => { const last = known(level, FINAL), pool = BEATS[last] || BEATS.any; return BEATS[level] || pool[level % pool.length]; };
export function rivalOf(level, step) {
  const id = known(level, step), force = power(level, step), seed = level * 131 + step * 17, roll = dice(seed), key = id || `${level}-${step}`, last = step == FINAL;
  let base = FIXED[id], men; if (id == 'halcones') men = Object.fromEntries(THEIRS.map((slot) => [slot, ORIGINAL[slot]]));
  else if (base) men = Object.fromEntries(THEIRS.map((slot, i) => { const [number, name, barrio, skin, hair, face, more] = base.men[i]; return [slot, dress({ number, name, barrio, skin, hair, face, more }, slot, i ? base.wool : base.gk)]; }));
  else { const first = Math.floor(dice(level * 7 + 3)() * CLUBS.length), name = CLUBS[(first + step * 11) % CLUBS.length], cloth = WOOL[(level + step * 3) % WOOL.length], glove = GLOVES[(level + step) % GLOVES.length], taken = []; base = club(name, cloth.hue, cloth.ink); const side = { wool: cloth.wool, tela: kit(...cloth.kit) }, gk = { wool: glove.wool, tela: kit(...glove.kit) }; men = Object.fromEntries(THEIRS.map((slot, i) => { const one = person(seed * 9 + i * 101, JOB[slot], taken); taken.push(one.name, one.number, one.barrio); return [slot, dress(one, slot, i ? side : gk)]; })); }
  const said = id == 'halcones' ? LINES.halcones[Math.floor(level / 5) % LINES.halcones.length] : id && LINES[id] ? pick(LINES[id], roll) : pick(last ? LINES.final : LINES.any, roll);
  return { key, id, name: base.name, code: base.code, hue: base.hue, ink: base.ink, men, force, said, last, sky: level == 1 ? step % 4 : Math.floor(roll() * 4) };
}

export const NIVEL = { mios: { name: 'Los míos' }, flojos: { name: 'Flojos', hard: 0.95, brio: 0.95 }, buenos: { name: 'Buenos', hard: 0.65, brio: 1 }, cracks: { name: 'Cracks', hard: 0.25, brio: 1.08 } };
const mio = (one, book) => (one.gana ? one.listo(book) : one == REMERAS[0] || one == PELOTAS[0] || book.tiene.includes(one.id));
export const KEY = 'bola-futbol';
const START = OURS.map((slot) => ({ id: slot, slot, n: 50 }));
const VACIO = { level: 1, step: 0, w: 0, l: 0, racha: 0, anio: 0, obras: 0, coins: 60, won: 0, copas: 0, best: 1, espina: null, remera: 'siempre', pelota: 'clasica', tiene: [], sponsor: null, dia: null, curso: null, quick: { sede: -1, pelota: '', men: 'mios', min: 1 } };
export const blank = () => ({ v: 2, ...VACIO, tiene: [], quick: { ...VACIO.quick }, squad: START.map((one) => ({ ...one })), five: Object.fromEntries(OURS.map((slot) => [slot, slot])), market: null, round: 0, seen: {}, practica: {}, sound: true, last: null, first: null, vote: null, why: [], cobro: null, red: null, copia: null, potrero: { played: 0, time: 0 }, pixel: { played: 0, time: 0 } });
const VIEJO = { all: (level) => Math.min(6, 2 + level), mean: (level) => 46 + (level - 1) * 5 + Math.min(6, 2 + level) - 1, worth: (one) => Math.round((12 + Math.max(0, one.n - 48) * 2.2) * 0.5) };
export const convertir = (old) => {
  if (old.v == 2) return old; const { beat, market, ...rest } = old, level = Math.max(1, Math.floor(old.level)), step = Math.floor(old.step || 0), w = step >= VIEJO.all(level) - 1 ? NEED : Math.min(NEED - 1, step), played = level > 1 || step > 0 || old.coins > 0 || old.won > 0, starts = OURS.map((slot) => old.squad.find((one) => one.id == old.five[slot])), spare = old.squad.filter((one) => !starts.includes(one));
  const squad = starts.map((one, i) => ({ ...one, slot: one.s ? one.slot : OURS[i], n: Math.max(50, Math.round(media(level) + Math.max(-10, Math.min(10, one.n - VIEJO.mean(level))))) }));
  return { ...rest, v: 2, level, w, l: 0, racha: 0, anio: 0, step: w == NEED ? FINAL : w, obras: Math.min(TOPE, level - 1), coins: played ? old.coins + spare.reduce((sum, one) => sum + VIEJO.worth(one), 0) : 60, squad, espina: null, market: null, seen: { ...old.seen, ...(played && { escala: 1 }) } };
};
export const abrir = (raw) => {
  const libro = blank(); if (!raw || ![1, 2].includes(raw.v) || !Array.isArray(raw.squad) || !raw.five || !OURS.every((slot) => raw.squad.some((one) => one && one.n > 0 && one.slot && one.id == raw.five[slot]))) return libro;
  Object.entries(convertir({ ...raw, squad: raw.squad.filter((one) => one && one.id && one.n > 0 && one.slot) })).forEach(([key, value]) => { const base = libro[key], same = base == null || (value != null && typeof value == typeof base && Array.isArray(value) == Array.isArray(base)); if (same && !(typeof base == 'number' && !(value >= 0))) libro[key] = value; });
  libro.level = Math.max(1, Math.floor(libro.level)); libro.w = Math.min(NEED, Math.floor(libro.w)); libro.l = Math.min(NEED - 1, Math.floor(libro.l)); libro.step = libro.w == NEED ? FINAL : libro.w + libro.l; libro.obras = Math.min(libro.level, Math.floor(libro.obras));
  libro.tiene = [...new Set(libro.tiene.filter((id) => [...REMERAS, ...PELOTAS].some((one) => one.id == id && !one.gana)))]; if (!mio(remera(libro.remera), libro)) libro.remera = 'siempre'; if (!mio(pelota(libro.pelota), libro)) libro.pelota = 'clasica'; libro.remera = remera(libro.remera).id; libro.pelota = pelota(libro.pelota).id;
  const { sponsor: deal, quick, dia } = libro; if (!deal || !TRATOS[deal.kind] || !(deal.marca >= 0 && deal.marca < 12) || !(deal.level >= 2)) libro.sponsor = null; libro.quick = { sede: [0, 1, 2, 3, 4].includes(quick.sede) ? quick.sede : -1, pelota: PELOTAS.some((one) => one.id == quick.pelota) ? quick.pelota : '', men: NIVEL[quick.men] ? quick.men : 'mios', min: [1, 2, 3].includes(quick.min) ? quick.min : 1 }; if (!dia || typeof dia.key != 'string' || !(dia.us >= 0) || !(dia.them >= 0)) libro.dia = null; const { curso } = libro, whole = (n, most) => Number.isInteger(n) && n >= 0 && n <= most; if (!curso || typeof curso.id != 'string' || !whole(curso.us, 60) || !whole(curso.them, 60) || !whole(curso.left, 60) || !(curso.time >= 0 && curso.time <= 400) || (curso.pens && !(whole(curso.pens.n, 200) && Array.isArray(curso.pens.goals) && curso.pens.goals.length == 2 && curso.pens.goals.every((n) => whole(n, 60))))) libro.curso = null; return libro;
};
export const libro = blank();
try { Object.assign(libro, abrir(JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('revancha-liga') || 'null'))); } catch { libro.lost = true; }
let shut = false, tell = null;
export const cerrar = () => { shut = true; }, avisar = (fn) => { tell = fn; };
export const guardar = () => { if (shut) return; if (tell) tell(); try { localStorage.setItem(KEY, JSON.stringify(libro)); } catch { libro.lost = true; } };
export const anotar = () => { if (shut) return; try { localStorage.setItem(KEY, JSON.stringify(libro)); } catch { libro.lost = true; } };
export const ficha = () => `${libro.level}.${libro.w}.${libro.l}.${libro.racha}.${libro.round}`, quedo = (id) => (libro.curso && libro.curso.id == id ? libro.curso : null), diceQuedo = ({ us, them, pens }) => (pens ? 'Quedó en los penales' : `Quedó ${us} a ${them}`);
export const borrar = () => { const { sound, last, first, vote, why, red, copia, potrero, pixel } = libro; Object.assign(libro, blank(), { sound, last, first, vote, why, red, copia, potrero, pixel }); guardar(); };
export const LOOKS = { potrero: 'Plastilina', pixel: 'Retro' };
export const WHY = ['Los jugadores', 'La cancha', 'Cómo se mueve', 'Cómo se juega'];
export const carta = () => { const mins = (look) => { const m = Math.round(libro[look].time / 60); return m < 1 ? 'menos de 1 min' : `${m} min`; }, games = (look) => `${libro[look].played} ${libro[look].played == 1 ? 'partido' : 'partidos'}`; return [`Bola Fútbol, mi voto: ${LOOKS[libro.vote] || 'me gustan los dos'}`, libro.why.length ? `Por: ${libro.why.join(', ').toLowerCase()}` : '', `Plastilina: ${mins('potrero')}, ${games('potrero')}`, `Retro: ${mins('pixel')}, ${games('pixel')}`, libro.first ? `Empecé por ${LOOKS[libro.first]}` : '', `Llegué al nivel ${libro.best}, ${nombre(libro.best)}`].filter(Boolean).join('\n'); };

export const owned = (id) => libro.squad.find((one) => one.id == id), starter = (slot) => owned(libro.five[slot]), plays = (id) => OURS.find((slot) => libro.five[slot] == id);
export const bodyOf = (one, slot = one.slot) => (ORIGINAL[one.id] && one.id == slot ? ORIGINAL[one.id] : dress(one.who || person(one.s, JOB[one.slot]), slot));
export const force = () => Math.round(OURS.reduce((sum, slot) => sum + starter(slot).n, 0) / 5);
export const base = (level = libro.level) => 20 + 5 * (level - 1);
const five5 = (x) => Math.round(x / 5) * 5, rate = (at) => 20 + 2.5 * Math.max(0, at - 50), dear = (n) => 2 ** (Math.max(0, n - media(libro.level) - 5) / 5);
export const topeN = () => media(libro.level) + 15, figura = (one) => one.n + 5 > topeN();
export const trainCost = (one) => five5(5 * rate(one.n + 2.5) * dear(one.n + 5));
export const train = (one) => { const cost = trainCost(one); if (figura(one) || libro.coins < cost) return false; libro.coins -= cost; one.n += 5; guardar(); return true; };
export const weaker = (job) => OURS.filter((slot) => JOB[slot] == job).sort((a, b) => starter(a).n - starter(b).n)[0];
export const sale = (one) => starter(weaker(JOB[one.slot]));
export const precio = (one) => { const { n } = sale(one); return Math.max(10, five5((one.n - n) * rate((n + one.n) / 2) * dear(one.n) * one.luck * (habil(one) ? 1.2 : 1))); };
export function market() {
  const { level, w, l, round } = libro, key = `${level}.${w}.${l}.${round}`; if (!libro.market || libro.market.key != key) {
    const roll = dice(level * 977 + (w * 4 + l) * 61 + round * 13 + 5), taken = libro.squad.map((one) => bodyOf(one).name), jobs = ['arco', 'defensa', 'banda', 'ataque', 'banda'], from = Math.floor(roll() * 5);
    const list = [0, 1, 2].map((i) => { const job = jobs[(from + i * 2) % 5], s = 1000 + Math.floor(roll() * 9e6), slot = job == 'banda' ? (roll() < 0.5 ? 'sosa' : 'luna') : OURS.find((one) => JOB[one] == job), n = Math.min(topeN(), Math.round(media(level) + 1 + roll() * 7)), who = person(s, job, taken); taken.push(who.name); return { id: `s${s}`, s, slot, n, who, luck: Math.round((0.85 + roll() * 0.45) * 100) / 100 }; });
    libro.market = { key, list }; guardar();
  }
  return libro.market.list.filter((one) => one.n > sale(one).n);
}
export const buy = (one) => { const price = precio(one), slot = weaker(JOB[one.slot]), out = starter(slot); if (libro.coins < price || one.n <= out.n) return null; libro.coins -= price; const { luck, ...mine } = one; libro.squad = libro.squad.map((other) => (other == out ? { ...mine, slot } : other)); libro.five[slot] = one.id; libro.market.list = libro.market.list.filter((other) => other.id != one.id); guardar(); return slot; };
export const lleno = (works = libro.obras, level = libro.level) => Math.max(0.15, Math.min(1, 0.8 ** (level - works)));
export const tengo = (one) => mio(one, libro), ropaCost = () => 60 + 30 * libro.tiene.length;
export const comprar = (one) => { const cost = ropaCost(); if (one.gana || tengo(one) || libro.coins < cost) return false; libro.coins -= cost; libro.tiene.push(one.id); usar(one); return true; };
export const usar = (one) => { if (!tengo(one)) return false; libro[REMERAS.includes(one) ? 'remera' : 'pelota'] = one.id; guardar(); return true; };
const paga = ({ kind }, level = libro.level) => Math.round(TRATOS[kind].k * base(level));
const cuenta = (deal, level) => ({ ...deal, ...marca(deal.marca), pic: TRATOS[deal.kind].pic, paga: paga(deal, level), dice: TRATOS[deal.kind].dice(paga(deal, level)) });
export const tratos = (level = libro.level) => ofertas(level, dice).map((one) => cuenta(one, level));
export const sponsor = () => (libro.sponsor && libro.sponsor.level == libro.level ? cuenta(libro.sponsor, libro.level) : null), faltaSponsor = () => libro.level > 1 && !sponsor(), cambiable = () => libro.level > 1 && (!sponsor() || !!libro.sponsor.libre);
export const firmar = ({ kind, marca: n }) => { if (!cambiable()) return false; libro.sponsor = { level: libro.level, kind, marca: n, libre: true }; guardar(); return true; };
export const cartel = () => (sponsor() ? sponsor().corto.toUpperCase() : null);
export const obraCost = (n = libro.obras + 1) => five5((n % 3 == 0 && n <= 12 ? 7 : 4) * base(n));
export const abierta = () => libro.obras < libro.level;
export const construir = () => { const cost = obraCost(); if (!abierta() || libro.coins < cost) return false; libro.coins -= cost; libro.obras++; guardar(); return true; };
export const donde = () => cancha(libro.obras, libro.step == FINAL), propia = () => cancha(libro.obras);
export const proximo = () => { const next = abierta() ? { obra: true, cost: obraCost(), what: obra(libro.obras + 1).de } : null, low = OURS.map(starter).filter((one) => !figura(one)).sort((a, b) => trainCost(a) - trainCost(b))[0], team = low && { cost: trainCost(low), what: `entrenar a ${bodyOf(low, plays(low.id)).name}` }, one = next && (!team || next.cost <= team.cost * 1.6) ? next : team; return one && { ...one, left: Math.max(0, one.cost - libro.coins) }; };
export const cobrar = (mark, won, goals) => { if (libro.cobro == mark) return 0; const coins = Math.round(0.5 * base() * ((won ? 0.9 : 0.4) + 0.1 * Math.min(goals, 5))); libro.cobro = mark; libro.coins += coins; guardar(); return coins; };
export function settle(won, goals, foes) {
  const { level, step } = libro, last = step == FINAL, M = base(level), gate = Math.round(M * lleno()), up = won && last, deal = sponsor(), puso = deal && (deal.kind == 'fijo' || (deal.kind == 'triunfo' ? won : up)) ? deal.paga : 0, coins = puso + Math.round((won ? 0.9 : 0.4) * M) + Math.round(Math.min(goals, 5) * 0.1 * M) + gate + (up ? 2 * M : 0); libro.coins += coins; libro.round++; let end = null;
  if (won) { libro.racha = 0; if (foes && libro.espina && libro.espina.key == foes.key) libro.espina = null; if (last) { end = 'sube'; libro.won++; libro.level++; libro.best = Math.max(libro.best, libro.level); libro.w = libro.l = libro.anio = 0; libro.espina = null; } else libro.w++; }
  else { libro.racha++; if (last) { end = 'final'; libro.w = 1; libro.l = 0; } else if (++libro.l >= NEED) { end = 'afuera'; libro.w = libro.l = 0; } if (end) { libro.anio++; libro.espina = foes ? { key: foes.key, us: foes.us, them: foes.them } : null; } }
  libro.step = libro.w == NEED ? FINAL : libro.w + libro.l; if (libro.sponsor) libro.sponsor.libre = !!end; guardar(); return { coins, gate, puso, marca: deal && deal.corto, cup: up, level, end };
}
const PART = { atk: ['arce', 'sosa', 'luna'], save: ['vega'], quita: ['paz'], corner: ['sosa', 'arce'] };
export const hardness = (part, taker, tie) => {
  const { level, step } = tie || libro, own = PART[part].map((slot) => starter(taker && part == 'atk' && libro.five[taker] ? taker : slot).n), mine = own.reduce((a, b) => a + b, 0) / own.length, help = tie ? 0 : Math.min(0.21, libro.racha * 0.07) + Math.min(0.7, libro.anio * 0.1), start = 0.45 * Math.exp((1 - level) / 6) * (level > 1 ? 1 : 0.3);
  const gap = Math.max(-0.43, Math.min(0.6, 0.035 * (power(level, step) - mine - (tie ? 0 : 3 * lleno())))); return Math.max(0, Math.min(2.4, Math.min(1.45, 0.12 + 0.52 * Math.log(1 + (level - 1) / 3)) + 0.16 * Math.log(Math.max(1, level / 37)) + start + gap - help));
};
export const telaOf = (one, pixel) => ({ ...(pixel ? NIGHT : KITS)[one.kit], ...(pixel && one.tela) });
export const amistoso = (last) => { const rest = [last, rivalOf(libro.level, libro.step).key], all = []; for (let level = Math.max(1, libro.level - 1); level <= libro.level + 1; level++) for (let step = 0; step <= FINAL; step++) if (!rest.includes(rivalOf(level, step).key)) all.push({ level, step }); return { ...all[Math.floor(Math.random() * all.length)], sede: Math.floor(Math.random() * 5) }; };
export const TRAITS = { rapidos: ['Rápidos', 'quita'], amagan: ['Amagan', 'quita'], arquero: ['Buen arquero', 'atk'], pegan: ['Pegan fuerte', 'save'] };
export const traitOf = ({ key }) => { const seed = [...key].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7); return Object.keys(TRAITS)[Math.floor(dice(seed % 99991)() * 4)]; };
const stock = new Map();
const vestido = (body, id) => { const { wool, tela } = remera(id); if (body.keeper || id == 'siempre') return body; const { ropa = {} } = body.look; return { ...body, tela, look: { ...body.look, ropa: { ...ropa, ...wool, ...(ropa.cap && { cap: wool.knit }) } } }; };
export const shownBody = (one, slot, id = libro.remera) => { const key = `${one.id}@${slot}@${id}`; if (!stock.has(key)) stock.set(key, vestido(bodyOf(one, slot), id)); return stock.get(key); };
export const visten = (foes) => {
  const vs = libro.remera, { knit } = foes.men[THEIRS[1]].look.ropa; if (!choca(vs, knit)) return { ...foes, vs }; const cloth = lejos(vs, WOOL), { felt, digit, raya } = cloth.wool;
  const men = Object.fromEntries(Object.entries(foes.men).map(([slot, one]) => { if (one.keeper) return [slot, one]; const { felt: a, digit: b, ...ropa } = one.look.ropa; return [slot, { ...one, tela: kit(...cloth.kit), look: { ...one.look, ropa: { ...ropa, knit: cloth.wool.knit, raya: raya || cloth.wool.knit, ...(felt && { felt }), ...(digit && { digit }), ...(ropa.cap && { cap: cloth.wool.knit }) } } }]; }));
  return { ...foes, men, hue: cloth.hue, ink: cloth.ink, vs };
};
export const hoy = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
export const delDia = (key = hoy()) => { const seed = [...key].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 999983, 7), roll = dice(seed), level = 6 + Math.floor(roll() * 60), step = Math.floor(roll() * 5); return { key, seed, level, step, sede: Math.floor(roll() * 5), pelota: pick(PELOTAS, roll).id, men: 'buenos', dia: true }; };
export const tirada = (seed) => dice(seed);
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
