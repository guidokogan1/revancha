import * as liga from '../../../potrero/liga.js';

export const N = {
  start: 60, pay: (d) => 20 + 5 * (d - 1), rival: (d) => 50 + 2 * (d - 1), noise: 2, final: 5, ceiling: 15, crowd: 3, soft: 5, double: 5,
  win: 0.9, lose: 0.4, goal: 0.1, goals: 5, up: 2, gate: 1, per: 0.8, floor: 0.15, step: 5, train: 5, work: 4, move: 7, ahead: 1,
  sponsor: { fijo: 0.4, triunfo: 0.7, ascenso: 4 }, from: 2, K: 0.024, clip: [-0.43, 0.6], streak: 0.07, streakMax: 0.21, year: 0.1, yearCap: 0.7,
  market: [0.85, 1.3], wins: 3, losses: 3, looks: Array.from({ length: 48 }, (_, i) => 60 + i * 30),
};
export const SKILL = { flojo: 0.5, normal: 1, crack: 1.5 };
export const base = (level) => Math.min(1.45, 0.12 + 0.52 * Math.log(1 + (level - 1) / 3)) + 0.16 * Math.log(Math.max(1, level / 37));
export const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function career({ skill = 1, style = 'mixto', seed = 1, most = 400, slope = 0.2, n: over = {}, boost = 0, sponsorPick = 'fit' }) {
  const n = { ...N, ...over }, roll = dice(seed * 7919 + 13), five = Array(5).fill(50), jobs = ['arco', 'defensa', 'banda', 'banda', 'ataque'];
  let d = 1, coins = n.start, works = 0, w = 0, l = 0, streak = 0, years = 0, looks = 0, season = 1, deal = null, turn = 0, idle = 0; const log = [], buys = [], pots = { result: 0, goals: 0, gate: 0, sponsor: 0, up: 0, train: 0, sign: 0, work: 0, looks: 0 };
  const rate = (at) => (n.train * n.pay(1 + Math.max(0, at - 50) / 2)) / 5, dear = (at) => 2 ** (Math.max(0, at - n.rival(d) - n.soft) / n.double), ceiling = () => n.rival(d) + n.ceiling, fill = () => clamp(n.per ** (d - works), n.floor, 1);
  const workCost = () => Math.round((((works + 1) % 3 == 0 && works < 12 ? n.move : n.work) * n.pay(works + 1)) / 5) * 5, workOpen = () => works < d - 1 + n.ahead;
  const p = (final) => { const gap = clamp(n.K * (n.rival(d) + (final ? n.final : (roll() * 2 - 1) * n.noise) - mean(five) - n.crowd * fill()), ...n.clip), h = base(d) + (n.early || 0) * Math.exp(-(d - 1) / (n.fade || 6)) * (d > 1 ? 1 : (n.first ?? 1)) + gap - Math.min(n.streakMax, streak * n.streak) - Math.min(n.yearCap, years * n.year); return 1 / (1 + Math.exp((h - skill - boost) / slope)); };
  const spend = (m, kind, cost) => { coins -= cost; pots[kind] += cost; buys.push(m); turn++; };
  const team = (m) => {
    const weak = five.indexOf(Math.min(...five)), can = five[weak] + n.step <= ceiling(), cost = Math.round((rate(five[weak] + 2.5) * n.step * dear(five[weak] + n.step)) / 5) * 5;
    const offers = [0, 1, 2].map(() => { const slot = Math.floor(roll() * 5), at = Math.min(ceiling(), Math.round(n.rival(d) + 1 + roll() * 7)), jump = at - five[slot]; return { slot, at, jump, price: Math.round(rate((five[slot] + at) / 2) * jump * dear(at) * (n.market[0] + roll() * (n.market[1] - n.market[0]))) }; }).filter((one) => one.jump >= 3 && one.price <= coins && one.price / one.jump < rate(one.at) * dear(one.at) * 1.05).sort((a, b) => b.jump - a.jump);
    if (offers.length && (!can || roll() < 0.5)) { const [one] = offers; five[one.slot] = one.at; spend(m, 'sign', one.price); return true; }
    if (can && coins >= cost) { five[weak] += n.step; spend(m, 'train', cost); return true; } return can ? 'wait' : false;
  };
  const field = (m) => { if (!workOpen()) return false; const cost = workCost(); if (coins < cost) return 'wait'; works++; spend(m, 'work', cost); return true; };
  for (let m = 1; m <= most; m++) {
    const final = w >= n.wins, chance = p(final), won = roll() < chance, goals = won ? 1 + Math.floor(roll() * 3) : Math.floor(roll() * 2), M = n.pay(d); let gain = 0; const add = (kind, x) => { x = Math.round(x); pots[kind] += x; gain += x; };
    if (d + season > n.from && !deal && w + l == 0 && season >= n.from) { const options = ['fijo', 'triunfo', 'ascenso'].filter((_, i, all) => all).sort(() => roll() - 0.5).slice(0, 2), worthy = { fijo: n.sponsor.fijo * 5.5, triunfo: n.sponsor.triunfo * 5.5 * chance, ascenso: n.sponsor.ascenso * chance ** 2 }; deal = sponsorPick == 'fit' ? options.sort((a, b) => worthy[b] - worthy[a])[0] : options[0]; }
    add('result', (won ? n.win : n.lose) * M); add('goals', Math.min(goals, n.goals) * n.goal * M); add('gate', n.gate * M * fill()); if (n.red) for (let k = 0; k < n.red; k++) add('gate', (roll() < 0.5 ? 0.9 : 0.4) * M * (n.redPay || 1)); if (n.extra && won) add('gate', n.win * M * n.extra);
    if (deal == 'fijo') add('sponsor', n.sponsor.fijo * M); if (deal == 'triunfo' && won) add('sponsor', n.sponsor.triunfo * M);
    if (won) { streak = 0; w++; } else { streak++; l++; }
    const rise = final && won, over_ = rise || (final && !won) || l >= n.losses; if (rise) { add('up', n.up * M); if (deal == 'ascenso') add('sponsor', n.sponsor.ascenso * M); }
    if (over_) { w = l = 0; season++; deal = null; if (rise) { d++; years = 0; } else { years++; if (final) w = 1; } }
    coins += gain; const before = buys.length;
    for (let k = 0; k < 6; k++) {
      let did = false;
      if (style == 'jugadores') did = team(m); else if (style == 'estadio') did = field(m); else if (style == 'nada') did = false;
      else if (style == 'tarde' && m <= 100) did = false;
      else { if (turn % 9 == 8 && looks < n.looks.length) { if (coins < n.looks[looks]) break; spend(m, 'looks', n.looks[looks++]); continue; } const low = Math.min(...five), asked = rate(low + 2.5) * n.step * dear(low + n.step), first = workOpen() && (workCost() <= asked || turn % 3 == 2) ? field : team, second = first == field ? team : field; did = first(m); if (!did) did = second(m); }
      if (did == 'wait' && looks < n.looks.length && style != 'jugadores' && style != 'estadio') { const pace = mean(log.slice(-8).map((one) => one.gain)) || 50, next = Math.min(rate(Math.min(...five) + 2.5) * n.step * dear(Math.min(...five) + n.step), workOpen() ? workCost() : 1e12); if (next - coins > 5 * pace && coins >= n.looks[looks]) { spend(m, 'looks', n.looks[looks++]); continue; } }
      if (did !== true) { if (!did && style != 'nada' && !(style == 'tarde' && m <= 100) && n.looks[looks] <= coins && true) { spend(m, 'looks', n.looks[looks]); looks++; continue; } break; }
    }
    log.push({ m, d, won, chance, gain, coins, team: mean(five), over: mean(five) - n.rival(d), works, fill: fill(), buys: buys.length - before, looks, seasons: season });
  }
  return { log, buys, pots, d, works, looks };
}

export function hoy({ skill = 1, seed = 1, most = 400, slope = 0.2, spend = true }) {
  const roll = dice(seed * 104729 + 7), five = Array(5).fill(50); let level = 1, step = 0, coins = 0, streak = 0; const log = [], buys = [];
  for (let m = 1; m <= most; m++) {
    const last = step == liga.matches(level) - 1, gap = clamp((liga.power(level, step) - mean(five)) / 24, -0.6, 1.5), h = clamp(base(level) + 0.38 * gap - Math.min(0.3, streak * 0.06), 0, 2.4), chance = 1 / (1 + Math.exp((h - skill) / slope)), won = roll() < chance, goals = won ? 1 + Math.floor(roll() * 3) : Math.floor(roll() * 2);
    const gain = (won ? liga.prize(level, last) * (last && level > 1 && level % 5 == 0 ? 2 : 1) : 8 + level * 2) + goals * 3; coins += gain; if (won) { streak = 0; if (last) { level++; step = 0; } else step++; } else streak++; let n = 0;
    while (spend && n < 20) { const low = five.indexOf(Math.min(...five)), cost = liga.trainCost({ n: five[low] }); if (cost > coins) break; coins -= cost; five[low] += 5; n++; buys.push(m); }
    log.push({ m, d: level, won, chance, gain, coins, team: mean(five), over: mean(five) - liga.power(level, 0), buys: n });
  }
  return { log, buys, d: level };
}
export const at = (runs, m, get) => mean(runs.map((run) => get(run.log[m - 1], run)));
export const window = (run, m, k = 10) => run.log.slice(Math.max(0, m - k), m);
export const inHand = (run, m) => run.log[m - 1].coins / mean(window(run, m).map((one) => one.gain));
export const gapOf = (run, from = 1, to = 400) => { const did = [...new Set(run.buys)].filter((m) => m >= from && m <= to); return (to - from + 1) / Math.max(1, did.length); };
export const drought = (run) => { let last = 0, most = 0; [...new Set(run.buys), run.log.length].forEach((m) => { most = Math.max(most, m - last); last = m; }); return most; };
export { mean };
