import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [names = 'novato,casual,bueno,experto', most = '60', level = '1', budget = '100'] = process.argv.slice(2), url = 'file://' + new URL('../dist/potrero.html', import.meta.url).pathname + '#pixel';
const WHO = { novato: { when: 0.13, aim: 2.1, react: 0.6, miss: 0.2, draw: 0.9 }, casual: { when: 0.085, aim: 1.4, react: 0.42, miss: 0.08, draw: 0.6 }, bueno: { when: 0.055, aim: 0.9, react: 0.32, miss: 0.03, draw: 0.45 }, tramposo: { when: 0.035, aim: 0.55, react: 0.25, miss: 0.01, draw: 0.25, blind: 1 }, experto: { when: 0.035, aim: 0.55, react: 0.25, miss: 0.01, draw: 0.32 } };
const browser = await chromium.launch();
await Promise.all(names.split(',').map(async (name) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); page.on('pageerror', (e) => console.log(name, 'ERROR', e.stack.slice(0, 300))); await page.goto(url); await page.waitForFunction(() => window.JUGADA && !JUGADA.busy(), null, { timeout: 90000 });
  const out = await page.evaluate(async ([who, most, level, budget]) => {
    const J = JUGADA, L = J.libro, F = 1 / 60, norm = (s) => s * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()), rest = () => new Promise((done) => setTimeout(done, 0)), began = performance.now(), log = [], parts = {}; J.hold(true); L.seen.cuento = true;
    if (level > 1) { L.level = level; L.squad.forEach((one) => { one.n = 48 + (level - 1) * 5; }); }
    const note = (part, ok) => { const key = `${part}`; (parts[key] ||= [0, 0])[ok ? 0 : 1]++; };
    const play = async () => {
      J.begin(); let seen = null, plan = null, wait = 0, n = 0;
      while (J.phase().name != 'fin' && n++ < 40000) {
        const at = J.phase(); if (n % 600 == 0) await rest(); if (at != seen) { seen = at; plan = null; wait = 0; } wait += F;
        if (at.name == 'lleva' && !at.over) { const sim = J.sim(), me = sim.ball.owner; plan ||= { seen: 0, side: 0, next: 0.9 + Math.random() * 1.6 }; if (wait > who.react && me && me.t == 0) { const foe = sim.men.find((one) => one.tell != null || one.dive); plan.seen = foe ? plan.seen + F : 0; if (!foe) plan.side = 0; else if (plan.seen > who.react * (0.7 + Math.random() * 0.1) && !plan.side) plan.side = (Math.random() < who.miss ? -1 : 1) * (Math.abs(me.x) > 21 ? -Math.sign(me.x) : foe.x > me.x ? -1 : 1); at.dir = plan.side ? [plan.side, -0.3] : [-Math.sign(me.x) * (Math.abs(me.x) > 10 ? 0.5 : 0), -1]; plan.next -= F; if (me.z < (who.far || 32)) { note('correr', true); at.shoot(); } else if (plan.next < 0) { plan.next = 1 + Math.random() * 1.6; const [best] = sim.passes(me).filter((one) => one.room > 2.6); if (best && sim.near(sim.side(1).filter((one) => !one.gk), me)[1] < 9) at.pass(at.mates.indexOf(best.mate)); } } if (at.over && !at.told2) { at.told2 = true; note('correr', false); } }
        else if (at.name == 'tiro') { const { muro } = J.team(); if (!plan && wait > 0.5 + who.react) { const side = who.blind ? -J.game.flip : muro.x > 0 ? -1 : 1; plan = { t: 0, from: J.project(J.ball.x, 0.5, J.ball.z), to: J.project(side * 6.7 + norm(who.aim), Math.max(0.8, (J.game.wall ? 5.6 : 3.2) + norm(who.aim * 0.7)), 0) }; at.down(...plan.from); } if (plan) { plan.t += F; const k = Math.min(1, plan.t / who.draw); at.move(plan.from[0] + (plan.to[0] - plan.from[0]) * k, plan.from[1] + (plan.to[1] - plan.from[1]) * k); if (k == 1) { at.up(); if (J.phase() == at) plan = null; else note(J.game.wall ? 'libre' : J.SHOT.far < 18 ? 'penal' : 'tiro', J.phase().kind == 'gol'); } } }
        else if (at.name == 'remate' && at.hit && at.s >= (at.late0 || 0) && !at.want) { plan ||= { t: who.react * (0.8 + Math.random() * 0.5) }; plan.t -= F; if (plan.t <= 0) at.choose(Math.random() < who.miss ? -at.side : at.side); }
        else if (at.name == 'quita' && at.asked && at.want == null) { plan ||= { off: norm(who.when), sides: [] }; plan.sides.push(at.side); const known = plan.sides[Math.max(0, plan.sides.length - Math.ceil(who.react / F))]; if (at.early() / 0.55 <= plan.off + 0.01) at.go(Math.random() < who.miss ? -known : known); }
        else if (at.name == 'corner' && at.air && !at.mark && !at.loose) { plan ||= { off: norm(who.when) }; if (at.early() / 0.6 <= plan.off + 0.01) at.hit([(J.team().muro.x > -1 ? -6.4 : 6.4) + norm(who.aim), Math.max(0.7, 2.4 + norm(who.aim * 0.6))]); }
        J.tick(F); if (at.name == 'lleva' && at.over && !at.told2) { at.told2 = true; note('correr', false); } if (at.name != 'final' && J.phase().name == 'final') { const { kind, gk } = J.phase(); if (gk == 'vega') note('atajar', kind == 'ataja'); if (J.phase().shot) note('corner', kind == 'gol'); } if (at.name == 'quita' && at.gone && !at.told2) { at.told2 = true; note('quitar', at.won); } if (at.name == 'corner' && at.said && !at.told2) { at.told2 = true; note('corner', false); }
      }
      return J.game.us > J.game.them;
    };
    const { train, starter, OURS, trainCost } = J.liga;
    for (let i = 0; i < most && performance.now() - began < budget * 1000; i++) { const at = `${L.level}.${L.step + 1}`, won = await play(); log.push([at, won, `${J.game.us}-${J.game.them}`]); for (;;) { const low = OURS.map(starter).sort((a, b) => a.n - b.n)[0]; if (!train(low)) break; } const foes = J.rivalOf(L.level, L.step); J.game.rival = foes; if (who.poor) L.coins = 0; }
    return { log, parts, level: L.level, step: L.step, force: J.liga.force() };
  }, [WHO[name], +most, +level, +budget]);
  const won = out.log.filter((one) => one[1]).length, tries = {}; out.log.forEach(([at]) => { tries[at.split('.')[0]] = (tries[at.split('.')[0]] || 0) + 1; });
  console.log(`${name}: ${out.log.length} partidos, gana ${Math.round((won / out.log.length) * 100)}%, llega a ${out.level}.${out.step + 1}, fuerza ${out.force}\n  partidos por torneo ${JSON.stringify(tries)}\n  ${Object.entries(out.parts).map(([part, [ok, no]]) => `${part} ${Math.round((ok / (ok + no)) * 100)}% de ${ok + no}`).join(', ')}\n  ${out.log.slice(0, 12).map(([at, ok, score]) => `${at} ${score}${ok ? '' : ' x'}`).join(' | ')}`); await page.close();
})); await browser.close();
