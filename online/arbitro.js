export const GOAL = { half: 8.6, high: 7.2 }, BALL = 0.52, ATTACKS = 6, SEASON = 10, PER_DAY = 5;
export const TIME = { pase: 7000, tiro: 9000 }, LATE = 1500, READY = 25000, GONE = 30000, NUNCA = 15000;
export const REACH = { solo: 2.9, mano: 2.5, presion: 4, libre: 3.8, penal: 3.4 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;

export const nuevaSala = (code, host) => ({ v: 1, code, men: [host, null], fase: 'espera', first: 0, again: [false, false], games: 0 });
export function arrancar(room, now, random) {
  Object.assign(room, { fase: 'juega', turn: 0, attack: 0, score: [0, 0], stage: 'pase', kind: 'solo', ready: [false, false], pick: [null, null], open: null, since: now, last: null, seen: [now, now], again: [false, false], winner: null, end: null, saved: null });
  plantar(room, random);
}
function plantar(room, random) {
  const set = room.attack >= ATTACKS ? 'penal' : room.attack == 2 || room.attack == 3 ? 'libre' : 'jugada';
  room.set = set; room.stage = set == 'jugada' ? 'pase' : 'tiro'; room.kind = set == 'jugada' ? 'solo' : set; room.side = random() < 0.5 ? -1 : 1; room.x = set == 'penal' ? 0 : room.side * (2 + random() * 4);
}
export const ataca = (room) => (room.first + room.attack) % 2;
export const alcance = (room) => REACH[room.kind] - (room.set == 'penal' ? Math.min(0.9, Math.floor((room.attack - ATTACKS) / 2) * 0.15) : 0);

const punto = (value, limits) => Array.isArray(value) && value.length == 2 && value.every(Number.isFinite) ? [clamp(value[0], -limits[0], limits[0]), clamp(value[1], BALL, limits[1])] : null;
export function leer(room, who, value) {
  if (room.stage == 'pase') return value === 0 || value === 1 || value === 2 ? value : null;
  if (!value || typeof value != 'object') return null; const at = punto(value.at, ataca(room) == who ? [14, 12] : [7.4, 6]);
  return at && { at, bend: ataca(room) == who && Number.isFinite(value.bend) ? clamp(value.bend, -5.4, 5.4) : 0 };
}
export const FAR = { solo: 24, mano: 20, presion: 31, libre: 26, penal: 17.5 };
export const muralla = (room) => ({ x: lerp(room.x, Math.sign(room.x) * 3.4, 0.42), z: FAR.libre - 11 });
export const tiroDe = (room, { at, bend }) => ({ from: [room.x, BALL, FAR[room.kind]], to: [...at], bend, arc: room.kind == 'libre' ? 3.4 : 0.7 + FAR[room.kind] * 0.022 });
const vuelo = ({ from, to, bend, arc }, s) => [lerp(from[0], to[0], s) + bend * Math.sin(Math.PI * s) * (1 - s * 0.35), lerp(from[1], to[1], s) + arc * 4 * s * (1 - s)];
export function juzgar(room, shot, dive) {
  const plan = tiroDe(room, shot), [x, y] = plan.to, wide = Math.abs(x), post = Math.abs(wide - GOAL.half) < 0.45 && y < GOAL.high + 0.4, bar = Math.abs(y - GOAL.high) < 0.42 && wide < GOAL.half + 0.4;
  if (room.kind == 'libre') { const wall = muralla(room), s = (FAR.libre - wall.z) / FAR.libre, [wx, wy] = vuelo(plan, s); if (Math.abs(wx - wall.x) < 3.1 + BALL && wy < 5 + BALL * 0.6) return { kind: 'barrera', plan: { ...plan, stop: s } }; }
  if (post || bar) return { kind: 'palo', plan }; if (wide > GOAL.half || y > GOAL.high) return { kind: 'afuera', plan };
  const reach = alcance(room), dx = (x - dive.at[0]) / reach, dy = (y - dive.at[1]) / (reach * 0.85); return { kind: dx * dx + dy * dy <= 1 ? 'ataja' : 'gol', plan };
}
function cerrar(room, random) { room.attack++; if (room.attack >= ATTACKS && room.attack % 2 == 0 && room.score[0] != room.score[1]) terminar(room, room.score[0] > room.score[1] ? 0 : 1, 'juego'); else plantar(room, random); }
export function resolver(room, now, random) {
  const a = ataca(room), d = 1 - a, result = { turn: room.turn, stage: room.stage, set: room.set, kind: room.kind, x: room.x, side: room.side, attack: room.attack, by: a };
  if (room.stage == 'pase') {
    const to = room.pick[a] ?? (random() < 0.5 ? 0 : 1), mark = room.pick[d]; Object.assign(result, { to, mark, open: to !== mark });
    if (to == 2 && !result.open) { result.out = 'robada'; cerrar(room, random); } else { room.kind = to == 2 ? 'mano' : result.open ? 'solo' : 'presion'; room.stage = 'tiro'; room.x = to == 2 ? room.side * (0.5 + random() * 2.5) : (to ? 1 : -1) * (2 + random() * 3.5); }
  } else {
    const shot = room.pick[a] || { at: [0, 1.6], bend: 0 }, dive = room.pick[d] || { at: [0, 2.4], bend: 0 }; Object.assign(result, juzgar(room, shot, dive), { dive: dive.at, reach: alcance(room) });
    if (result.kind == 'gol') room.score[a]++; result.out = result.kind; result.kind = room.kind; cerrar(room, random);
  }
  result.idle = [room.pick[0] == null, room.pick[1] == null]; room.last = result; room.turn++; room.ready = [false, false]; room.pick = [null, null]; room.open = null; room.since = now;
}
export function terminar(room, winner, end) { room.fase = 'fin'; room.winner = winner; room.end = end; }
export function avanzar(room, now, random) {
  if (room.fase != 'juega') return false; const bot = room.maquina, first = bot == null && !room.turn; if (bot != null) { room.ready[bot] = true; room.seen[bot] = now; if (room.open != null) room.pick[bot] ??= pensar(room, random); }
  if (room.open == null) {
    if ((room.ready[0] && room.ready[1]) || now - room.since > READY) { room.open = now; return true; }
  } else if (room.pick.every((one) => one != null) || now > room.open + TIME[room.stage] + LATE) { resolver(room, now, random); return true; }
  const away = room.seen.map((at) => now - at > (first ? NUNCA : GONE)); if (away[0] != away[1]) { terminar(room, away[0] ? 1 : 0, first ? 'nunca' : 'abandono'); return true; }
  return false;
}

const SUBE = [4, 5, 5, 6, 6, 7, 7, 7, 7, 8], QUEDA = [0, 2, 3, 3, 4, 4, 4, 5, 5, 6];
export const TOPE = 10, MAQUINA = 4;
export const jugadorNuevo = (id, name) => ({ id, name, five: null, w: 0, l: 0, gf: 0, gc: 0, level: 1, played: 0, won: 0, stars: 0, best: 1 });
export const meta = (level) => SUBE[level - 1], piso = (level) => QUEDA[level - 1];
export function mudar(man) {
  if (!man || man.won != null) return man; const { pts = 0, level, ...rest } = man, now = Math.min(TOPE, level);
  return { ...rest, level: now, best: Math.min(TOPE, man.best || now), stars: Math.max(0, level - TOPE), won: Math.min(meta(now) - 1, man.played, Math.round(pts / 3)) };
}
export function temporada(man, won) {
  const from = man.level; man.played++; if (won) man.won++;
  if (man.won >= meta(from)) { const star = from == TOPE; if (star) man.stars++; else man.level++; man.best = Math.max(man.best, man.level); man.played = man.won = 0; return { from, to: man.level, up: !star, star }; }
  if (man.played < SEASON) return { from, to: from }; const down = man.won < piso(from); if (down) man.level--; man.played = man.won = 0; return { from, to: man.level, down, over: true };
}
export const puntaje = (man) => man.level * 1000 + Math.min(9, man.stars) * 100 + man.won * 10 + Math.min(9, man.w);
export const marcador = (room, i) => { const [x, y] = i ? [room.score[1], room.score[0]] : room.score; if (room.end != 'abandono') return [x, y]; const won = room.winner == i, dif = won ? x - y : y - x; return dif >= 3 ? [x, y] : won ? [3, 0] : [0, 3]; };
export const terminados = (man) => man.fin ?? man.w + man.l;
export function pensar(room, random) {
  const side = random() < 0.5 ? -1 : 1, atk = ataca(room) == room.maquina;
  if (room.stage == 'pase') { const roll = random(); return roll < 0.4 ? 0 : roll < 0.8 ? 1 : 2; }
  if (!atk) return { at: [side * (1.2 + random() * 4.8), 1.4 + random() * 3.6], bend: 0 };
  return room.kind == 'libre' ? { at: [side * (3.5 + random() * 4.8), 3 + random() * 4], bend: side * (1 + random() * 3) } : { at: [side * (3 + random() * 5.6), 0.8 + random() * 5.8], bend: 0 };
}
export const claveDuelo = (a, b) => (a < b ? `d:${a}:${b}` : `d:${b}:${a}`);
export function anotar(duel, a, b, score, winner) {
  const next = duel || { a: a < b ? a : b, won: [0, 0], goals: [0, 0], run: [0, 0], last: [] }, flip = next.a != a ? 1 : 0, w = winner ^ flip, goals = flip ? [score[1], score[0]] : [...score];
  next.won[w]++; next.goals[0] += goals[0]; next.goals[1] += goals[1]; next.run = next.run[0] == w && next.run[1] ? [w, next.run[1] + 1] : [w, 1]; next.last = [[w, ...goals], ...next.last].slice(0, 10); return next;
}
export const dueloDe = (duel, id) => { if (!duel) return { won: [0, 0], goals: [0, 0], run: 0, last: [] }; const f = duel.a == id ? 0 : 1, turn = ([p, q]) => (f ? [q, p] : [p, q]); return { won: turn(duel.won), goals: turn(duel.goals), run: duel.run[0] == f ? duel.run[1] : -duel.run[1], last: duel.last.map(([w, p, q]) => [w == f, ...turn([p, q])]) }; };
