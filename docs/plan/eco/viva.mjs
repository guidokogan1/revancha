import * as L from '../../../potrero/liga.js';
import { REMERAS, PELOTAS } from '../../../potrero/ropa.js';
const { libro } = L, SKILL = { flojo: 0.5, normal: 1, crack: 1.5 }, mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length), f = (x, k = 1) => x.toFixed(k), runs = +(process.argv[2] || 120), most = +(process.argv[3] || 200), trato = process.argv[4] || 'azar', viste = process.argv[5] == 'ropa';
const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const team = (roll) => { const low = L.OURS.map(L.starter).sort((a, b) => a.n - b.n)[0], offers = L.market().filter((one) => one.n - L.sale(one).n >= 3 && L.precio(one) <= libro.coins).sort((a, b) => L.precio(a) / (a.n - L.sale(a).n) - L.precio(b) / (b.n - L.sale(b).n)); if (offers.length && (L.figura(low) || roll() < 0.5)) return !!L.buy(offers[0]); return L.train(low); };
const career = (skill, style, seed) => {
  Object.assign(libro, L.blank()); const roll = dice(seed * 7919 + 13), log = []; let turn = 0;
  for (let m = 0; m < most; m++) {
    if (L.faltaSponsor()) { const list = L.tratos(), pick = trato == 'no' ? null : list.find((one) => one.kind == trato) || list[Math.floor(roll() * 2)]; if (pick) L.firmar(pick); }
    const hard = mean(['atk', 'save', 'quita', 'corner'].map((part) => L.hardness(part))), won = roll() < 1 / (1 + Math.exp((hard - skill) / 0.2)), goals = won ? 1 + Math.floor(roll() * 3) : Math.floor(roll() * 2), at = libro.level, got = L.settle(won, goals); let buys = 0;
    for (let k = 0; k < 6 && style != 'nada'; k++) { const low = L.OURS.map(L.starter).sort((a, b) => a.n - b.n)[0], field = style == 'estadio' || (style == 'mixto' && L.abierta() && (L.obraCost() <= L.trainCost(low) || turn % 3 == 2)), ok = field ? L.construir() || (style == 'mixto' && team(roll)) : team(roll) || (style == 'mixto' && L.construir()); if (!ok) break; buys++; turn++; }
    if (viste && m % 8 == 7) { const next = [...REMERAS, ...PELOTAS].find((one) => !one.gana && !L.tengo(one)); if (next && L.comprar(next)) buys++; }
    log.push({ d: at, won, gain: got.coins, coins: libro.coins, buys, obras: libro.obras, over: L.force() - L.media(at) });
  }
  return log;
};
for (const [who, skill] of Object.entries(SKILL)) for (const style of ['mixto', 'jugadores', 'estadio', 'nada']) {
  const all = Array.from({ length: runs }, (_, i) => career(skill, style, i + 1)), rate = (a, b) => f(100 * mean(all.flatMap((log) => log.slice(a, b).map((one) => +one.won))), 0), at = (m, key) => mean(all.map((log) => log[m - 1][key])), hand = (m) => mean(all.map((log) => log[m - 1].coins / mean(log.slice(Math.max(0, m - 10), m).map((one) => one.gain))));
  console.log(who.padEnd(7), style.padEnd(10), `gana 1-10 ${rate(0, 10)} 11-30 ${rate(10, 30)} 31-60 ${rate(30, 60)} 100-200 ${rate(100, 200)} | nivel 20:${f(at(20, 'd'))} 50:${f(at(50, 'd'))} 100:${f(at(100, 'd'))} ${most}:${f(at(most, 'd'))} | compra cada ${f(100 / Math.max(1, mean(all.map((log) => log.slice(0, 100).filter((one) => one.buys).length))))} | en mano 20:${f(hand(20))} 100:${f(hand(100))} ${most}:${f(hand(most))} | obras 100:${f(at(100, 'obras'))} sobre ${f(at(100, 'over'))}`);
}
