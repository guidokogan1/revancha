import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { bundle } from '../tools/bundle.mjs';

const { chromium } = createRequire(import.meta.url)(`${process.env.NODE_PATH || '/opt/node22/lib/node_modules'}/playwright`);
const page = join(mkdtempSync(join(tmpdir(), 'drill-')), 'index.html'), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
writeFileSync(page, bundle().replace(hook, `${hook}window.__t={get M(){return M},startMatch,drillOpts,DRILL,gfx,tall,G0,G1,SAVE};`));
const SIZES = { wide: [844, 390], tall: [390, 844] }, rounds = +(process.env.ROUNDS || 3);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const rows = [], panels = [], errors = [];

async function walk(size, kinds) {
  const [width, height] = SIZES[size], tab = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage();
  tab.on('pageerror', (error) => errors.push(error.stack.slice(0, 300)));
  await tab.addInitScript(() => { const real = performance.now.bind(performance); window.__fake = 0; performance.now = () => (window.__on ? window.__fake : real()); });
  await tab.goto(`file://${page}`);
  await tab.waitForTimeout(300);
  await tab.evaluate(() => document.querySelector('#onbSkip').click());
  for (const kind of kinds) {
    await tab.evaluate((k) => {
      __t.startMatch(__t.drillOpts(k)); document.querySelector('#curtain').className = 'curtain'; const { M } = __t;
      window.__on = 1; window.__fake ||= 1e5; M.__s = M.step.bind(M); M.__d = M.draw.bind(M); M.step = () => {}; M.draw = () => {};
    }, kind);
    const total = await tab.evaluate((k) => __t.DRILL[k].list.length, kind);
    for (let i = 0; i < total; i++) {
      for (let n = 0; n < rounds; n++) rows.push({ size, kind, ...await tab.evaluate(play, { kind, fresh: n == 0 && i > 0 }) });
      panels.push({ size, ...await tab.evaluate(() => {
        const box = (id) => document.querySelector(id).getBoundingClientRect(), bar = box('#drill'), tell = box('#tell'), pause = box('#pauseBtn'), apart = (a, b) => !a.width || !b.width || a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        const one = document.querySelector('#drill b'), disc = box('#drillNext');
        return { name: one.textContent, fits: one.scrollWidth <= one.parentElement.clientWidth + 1 && bar.left >= 0 && bar.right <= innerWidth, apart: apart(bar, tell) && apart(bar, pause) && apart(tell, pause), big: Math.min(disc.width, disc.height) >= 43.5, score: getComputedStyle(document.querySelector('#hud')).display };
      }) });
    }
  }
}

function play({ kind, fresh }) {
  const { M, tall, G0, SAVE } = __t, cv = document.querySelector('#mcv'), gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.75;
  const go = (ms) => { __t.gfx().draw = () => {}; for (let left = ms; left > 0; left -= 50) { const bit = Math.min(50, left); for (let t = 0; t < bit; t += 1000 / 60) { M.__s(1 / 60); window.__fake += 1000 / 60; } M.frames = bit / 16; M.__d(); } };
  if (fresh) document.querySelector('#drillNext').click();
  const { drill } = M, scene = __t.DRILL[kind].list[drill.i], tries = drill.tries, rot = document.querySelector('#match').classList.contains('rot');
  const send = (type, q) => { const c = rot ? { x: innerWidth - q[1], y: q[0] } : { x: q[0], y: q[1] }, event = new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: c.x, clientY: c.y, bubbles: true, cancelable: true }); Object.defineProperty(event, 'timeStamp', { value: window.__fake }); cv.dispatchEvent(event); };
  const near = (q, by) => [q[0] + gauss() * by, q[1] + gauss() * by], cw = cv.clientWidth, ch = cv.clientHeight, inside = (q) => q[0] > 2 && q[0] < cw - 2 && q[1] > 2 && q[1] < ch - 2;
  const glide = (from, to, ms, bow = 0.08) => { const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1; for (let t = 16; t <= ms; t += 16) { go(16); if (Math.random() < 0.08) continue; const u = Math.min(1, t / ms), k = u * u * u * (10 - 15 * u + 6 * u * u), w = bow * long * Math.sin(Math.PI * k); send('pointermove', near([from[0] + (to[0] - from[0]) * k - ((to[1] - from[1]) / long) * w, from[1] + (to[1] - from[1]) * k + ((to[0] - from[0]) / long) * w], 1)); } send('pointermove', to); };
  const out = { scene: scene.n, asked: false, acted: false, right: null }, ready = () => (kind == 'save' ? !!M.parry : kind == 'guard' ? !!M.guard : M.deciding);
  for (let i = 0; i < 500 && !ready() && !M.drill.done || i < 500 && M.drill.done && M.drill.tries == tries; i++) go(16);
  if (!ready()) return { ...out, text: M.drill.done && M.drill.done.text.join(': ') };
  out.asked = true;
  if (kind == 'save') {
    const post = M.lens.P(0, G0, 0); go(180 + Math.random() * 180);
    const a = M.parry; let at = near([cw / 2, ch * 0.62], 40), off = 0, frames = 0, moved = 0; out.short = a.wait;
    send('pointerdown', at); out.acted = a.moved;
    while (M.parry === a && !a.pick) {
      const ring = M.parryRing(), goal = near(M.lens.P(SAVE.line, ring.y, ring.h), 3); at = [at[0] + (goal[0] - at[0]) * 0.16, at[1] + (goal[1] - at[1]) * 0.16]; send('pointermove', near(at, 1)); go(16); frames++;
      const { ball } = M; if (!inside(M.lens.P(ball.x, ball.y, tall(ball.z)))) off++; const now = M.lens.P(0, G0, 0); moved = Math.max(moved, Math.hypot(now[0] - post[0], now[1] - post[1]) / cw);
      if (frames > 400) break;
      if (a.real > a.wait * 0.86 && Math.random() < 0.2) send('pointerup', at);
    }
    send('pointerup', at); Object.assign(out, { off, moved: +moved.toFixed(3), miss: M.save && M.save.miss != null ? +M.save.miss.toFixed(2) : null, right: !!(M.save && M.save.ok) });
  } else if (kind == 'guard') {
    go(1500 + Math.random() * 500 + (scene.feint ? 700 : 0)); const { will } = M.guard, spot = near(M.lens.P(will.x, will.y, 2), 9);
    out.seen = M.guard.picks.every((q) => inside(M.lens.P(q.x, q.y, 2)));
    send('pointerdown', spot); go(70); send('pointerup', spot); out.acted = !M.guard; out.right = !!M.verdict && M.verdict.right;
  } else if (kind == 'pass') {
    go(350 + Math.random() * 400); const p = M.ctrl, mates = M.team(0).filter((q) => !q.gk && q !== p); out.seen = [p, ...mates].every((q) => inside(M.lens.P(q.x, q.y, 2)));
    const mate = scene.thru ? mates.sort((q, v) => v.x - q.x)[0] : M.offers[0];
    if (scene.thru) { const from = near(M.lens.P(p.x, p.y, 1.5), 8), to = near(M.lens.P(mate.x + 11, mate.y, 0), 9); send('pointerdown', from); glide(from, to, 420); const plan = M.drawnPass(); out.right = !!plan && plan.q === mate; send('pointerup', to); } else { const spot = near(M.lens.P(mate.x, mate.y, 2), 9); send('pointerdown', spot); go(80); send('pointerup', spot); out.right = M.ball.target === mate || p.wind != null; }
    out.acted = !M.deciding || !!(M.aim && M.aim.nod);
  } else {
    go(300 + Math.random() * 300); const side = Math.random() < 0.5 ? -1 : 1, from = near(M.ballAt(), 7), to = near(M.mouthAt(32 + side * (2.8 + Math.random() * 2.6), 1.2 + Math.random() * 2.8), 11);
    send('pointerdown', from); glide(from, to, 220 + Math.random() * 200, 0.04); send('pointerup', to); out.acted = !M.deciding || !!(M.aim && M.aim.nod); out.right = out.acted;
  }
  for (let i = 0; i < 700 && M.drill.tries == tries; i++) go(16);
  const { done } = M.drill; out.told = !!done && !!done.text[0]; out.text = done && done.text.join(': '); out.won = !!done && done.ok; go(60);
  out.says = document.querySelector('#tell').textContent.length > 3;
  return out;
}

await Promise.all([walk('wide', (process.env.KIND || 'shot,pass').split(',')), walk('tall', (process.env.KIND || 'save,guard').split(','))]);
await browser.close();
if (process.env.TABLE) rows.forEach((row) => console.log(JSON.stringify(row)));
const of = (kind) => rows.filter((row) => row.kind == kind), rate = (list, key) => list.filter((row) => row[key]).length / (list.length || 1), say = (value) => `${Math.round(value * 100)}%`, bad = (list, ok) => list.filter((row) => !ok(row)).map((row) => `${row.kind || ''} ${row.scene || row.name}`).join(', ') || 'all';
const thru = of('pass').filter((row) => row.scene == 'Al hueco'), checks = [
  ['every situation asks for a gesture', rows.every((row) => row.asked), bad(rows, (row) => row.asked)],
  ['every human gesture does something', rows.every((row) => row.acted), bad(rows, (row) => row.acted)],
  ['every try ends with a result in words', rows.every((row) => row.told && row.says), bad(rows, (row) => row.told && row.says)],
  ['a tap or a drag picks the mate it meant', rate(of('pass'), 'right') >= 0.96, say(rate(of('pass'), 'right'))],
  ['everyone in the choice is on screen', [...of('pass'), ...of('guard')].every((row) => row.seen), bad([...of('pass'), ...of('guard')], (row) => row.seen)],
  ['a drawn through pass usually arrives', rate(thru, 'won') >= 0.6, say(rate(thru, 'won'))],
  ['passes arrive more often than not', rate(of('pass'), 'won') >= 0.6, say(rate(of('pass'), 'won'))],
  ['following the ring with a thumb saves most shots, not all of them for free', !of('save').length || (rate(of('save'), 'won') >= 0.55 && rate(of('save'), 'won') <= 0.92), say(rate(of('save'), 'won'))],
  ['the ball stays on screen while saving', of('save').every((row) => !row.off), bad(of('save'), (row) => !row.off)],
  ['the camera holds still while saving', of('save').every((row) => row.moved < 0.02), Math.max(...of('save').map((row) => row.moved || 0))],
  ['following the arrow always wins the ball', rate(of('guard'), 'right') >= 0.9 && of('guard').every((row) => row.won || !row.right), `${say(rate(of('guard'), 'right'))} read, ${say(rate(of('guard'), 'won'))} won`],
  ['the bar fits, stays clear of the message and has 44 px buttons', panels.every((row) => row.fits && row.apart && row.big && row.score == 'none'), bad(panels, (row) => row.fits && row.apart && row.big && row.score == 'none')],
  ['no page errors', !errors.length, errors[0] || 0],
];
checks.forEach(([name, ok, value]) => console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} (${value})`));
process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
