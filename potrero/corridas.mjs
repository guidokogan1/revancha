import { Partido } from './partido.js';
import { SIDES } from './gente.js';
const MEN = SIDES, runs = +(process.argv[2] || 1500), tells = (process.argv[3] || '0.4,0.3,0.2').split(',').map(Number);
const WAYS = {
  derecho: () => () => [0, -1],
  zigzag: () => (sim, me, t) => [Math.sin(t * 5) > 0 ? 0.6 : -0.6, -0.8],
  esquiva: (react) => { let side = 0, seen = 0; return (sim, me, t, dt) => { const foe = sim.men.find((one) => one.tell != null || one.dive); seen = foe ? seen + dt : 0; if (!foe) side = 0; if (foe && seen > react && !side) { const dx = foe.x - me.x; side = Math.abs(me.x) > 22 ? -Math.sign(me.x) : dx > 0 ? -1 : 1; } return side ? [side, -0.25] : [-Math.sign(me.x) * (Math.abs(me.x) > 14 ? 0.5 : 0), -1]; }; },
};
const play = (make, tell, quick, pass) => {
  const sim = new Partido(MEN), way = make(); sim.want = 'atk'; for (let i = 0; i < 90; i++) sim.tick(1 / 60); let guard = 0; while (!(sim.ball.owner && sim.ball.owner.t == 0 && !sim.ball.owner.gk && sim.ball.owner.held > 0.2) && guard++ < 600) sim.tick(1 / 60); if (guard > 600) return null;
  let stolen = 0; sim.on = (kind) => { if (kind == 'robo') stolen = 1; if (kind == 'corte') stolen = 2; }; sim.want = 'yo'; sim.wait = 0.7; sim.pilot = { dir: null, tell, quick }; const from = sim.ball.owner.z; let beat = 0, was = 0, passes = 0;
  for (let t = 0; t < 14; t += 1 / 60) { const me = sim.ball.owner; if (stolen || (me && me.t == 1)) return { end: stolen == 2 ? 'corte' : 'robo', t, passes }; if (me && me.t == 0) { if (me.z < 26) return { end: 'llega', t, passes, from }; sim.pilot.dir = way(sim, me, t, 1 / 60); if (pass && !me.wind && me.held > 0.5 && sim.near(sim.side(1).filter((one) => !one.gk), me)[1] < 7) { const [best] = sim.passes(me).filter((one) => one.room > 2.6 && one.gain > -8); if (best) { sim.pass(me, best, ''); passes++; } } } sim.tick(1 / 60); }
  return { end: 'tiempo', t: 14, passes };
};
for (const tell of tells) for (const quick of [false, true]) for (const [name, make, pass] of [['derecho', WAYS.derecho], ['zigzag', WAYS.zigzag], ['esquiva lento', () => WAYS.esquiva(0.35)], ['esquiva', () => WAYS.esquiva(0.24)], ['esquiva rápido', () => WAYS.esquiva(0.14)], ['pases', WAYS.derecho, true], ['pases y esquiva', () => WAYS.esquiva(0.24), true]]) {
  const all = Array.from({ length: runs / 5 }, () => play(make, tell, quick, pass)).filter(Boolean), rate = (end) => Math.round((all.filter((one) => one.end == end).length / all.length) * 100); console.log(`aviso ${tell} ${quick ? 'hábil' : 'común'} ${name.padEnd(16)} llega ${rate('llega')}% robo ${rate('robo')}% corte ${rate('corte')}% tiempo ${rate('tiempo')}% · ${(all.reduce((sum, one) => sum + one.t, 0) / all.length).toFixed(1)} s · ${(all.reduce((sum, one) => sum + one.passes, 0) / all.length).toFixed(1)} pases`);
}
