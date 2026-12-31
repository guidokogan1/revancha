import * as A from '../../../online/arbitro.js';
const BASE = { ...A.REACH }, KINDS = ['solo', 'mano', 'presion', 'libre', 'penal'], HAND = 0.35;
let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const shots = [], dives = []; for (let x = -8; x <= 8; x += 1.6) for (const y of [1, 2.6, 4.2, 5.4, 6.5]) shots.push([x, y]); for (let x = -7.2; x <= 7.21; x += 1.2) for (const y of [1, 2.2, 3.4, 4.6, 5.8]) dives.push([x, y]);
const NOISE = Array.from({ length: 24 }, () => [gauss() * HAND, gauss() * HAND]);
const draw = (mix) => { let u = rnd(); for (let i = 0; i < mix.length; i++) if ((u -= mix[i]) <= 0) return i; return mix.length - 1; };
function nash(pay, turns = 6000) {
  const n = pay.length, m = pay[0].length, ra = new Float64Array(n), rb = new Float64Array(m), ca = new Float64Array(n), cb = new Float64Array(m); let i = 0, j = 0;
  for (let t = 0; t < turns; t++) { ca[i]++; cb[j]++; for (let k = 0; k < n; k++) ra[k] += pay[k][j]; for (let k = 0; k < m; k++) rb[k] += pay[i][k]; i = ra.indexOf(Math.max(...ra)); j = rb.indexOf(Math.min(...rb)); }
  const a = [...ca].map((v) => v / turns), b = [...cb].map((v) => v / turns); let v = 0; for (let p = 0; p < n; p++) if (a[p]) for (let q = 0; q < m; q++) if (b[q]) v += a[p] * b[q] * pay[p][q]; return { a, b, v, pay };
}
const cache = new Map();
function tabla(edge) {
  const key = edge.toFixed(3); if (cache.has(key)) return cache.get(key); const out = {};
  for (const kind of KINDS) {
    A.REACH[kind] = BASE[kind] * (1 + edge); const room = { kind, set: kind == 'libre' || kind == 'penal' ? kind : 'jugada', x: kind == 'penal' ? 0 : 4, attack: 6 }, aims = kind == 'libre' ? shots.flatMap(([x, y]) => [-4, 0, 4].map((bend) => ({ at: [x, y], bend }))) : shots.map((at) => ({ at, bend: 0 }));
    const pay = aims.map(({ at, bend }) => dives.map((dive) => NOISE.reduce((sum, [dx, dy]) => sum + (A.juzgar(room, { at: [at[0] + dx, Math.max(0.52, at[1] + dy)], bend }, { at: dive }).kind == 'gol' ? 1 : 0), 0) / NOISE.length)); out[kind] = { ...nash(pay), aims }; A.REACH[kind] = BASE[kind];
  }
  const { solo, mano, presion } = out, s = solo.v, m = mano.v, p = presion.v; out.pase = nash([[p, s, s], [s, p, s], [m, m, 0]]); cache.set(key, out); return out;
}
const best = (list, high) => list.reduce((top, v, i) => (high ? v > list[top] : v < list[top]) ? i : top, 0);
function partido(edge, reads) {
  const r = A.nuevaSala('AAAAA', {}); r.men[1] = {}; r.first = rnd() < 0.5 ? 1 : 0; A.arrancar(r, 0, rnd); let n = 0;
  while (r.fase == 'juega' && n++ < 300) {
    const a = A.ataca(r), d = 1 - a, e = a == 0 ? -edge : edge, t = tabla(e), g = r.stage == 'pase' ? t.pase : t[r.kind]; let i = draw(g.a), j = draw(g.b);
    if (rnd() < reads[a]) i = best(g.pay.map((row) => row[j]), true); else if (rnd() < reads[d]) j = best(g.pay[i], false);
    if (r.stage == 'pase') { r.pick[a] = i; r.pick[d] = j; } else { const { at, bend } = t[r.kind].aims[i]; r.pick[a] = { at: [at[0] + gauss() * HAND, Math.max(0.52, at[1] + gauss() * HAND)], bend }; r.pick[d] = { at: dives[j], bend: 0 }; }
    for (const k of KINDS) A.REACH[k] = BASE[k] * (1 + e); A.resolver(r, 0, rnd); Object.assign(A.REACH, BASE);
  }
  return r;
}
const rate = (edge, reads, n = 12000) => { let w = 0, g = 0, pens = 0; for (let i = 0; i < n; i++) { const r = partido(edge, reads); if (r.winner == 0) w++; g += r.score[0] + r.score[1]; if (r.attack > 6) pens++; } return { win: +(100 * w / n).toFixed(1), goals: +(g / n).toFixed(2), pens: +(100 * pens / n).toFixed(0) }; };
const t0 = Date.now(); console.log('goal chance when both play the best mix'); for (const e of [-0.2, -0.1, -0.06, 0, 0.06, 0.1, 0.2]) { const t = tabla(e); console.log(String(e).padStart(6), KINDS.map((k) => `${k} ${(100 * t[k].v).toFixed(0)}%`).join('  '), 'attack', (100 * t.pase.v).toFixed(0) + '%', 'mix', t.pase.a.map((v) => (100 * v).toFixed(0)).join('/'), t.pase.b.map((v) => (100 * v).toFixed(0)).join('/')); }
console.log('\nstrong team win rate, equal skill'); for (const e of [0, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.15, 0.2, 0.3]) console.log(e, rate(e, [0, 0]));
console.log('\nbetter reader (row = extra share of rival choices read) against ring edge of the RIVAL'); for (const q of [0.05, 0.1, 0.15, 0.2, 0.3]) console.log(q, [0, 0.03, 0.06, 0.1, 0.2].map((e) => `rival +${e * 100}%: ${rate(-e, [q, 0], 8000).win}`).join('  ')); console.log((Date.now() - t0) / 1000, 's');
