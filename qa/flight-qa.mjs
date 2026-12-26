import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle } from '../tools/bundle.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.NODE_PATH ? `${process.env.NODE_PATH}/playwright` : 'playwright');
const page = join(mkdtempSync(join(tmpdir(), 'revancha-')), 'index.html'), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
writeFileSync(page, bundle().replace(hook, `${hook}window.__t={get M(){return M},startMatch,drillOpts,gfx};`));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const tab = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage(), errors = [];
tab.on('pageerror', (error) => errors.push(error.message));
await tab.goto(`file://${page}`);
await tab.waitForTimeout(300);
await tab.evaluate(() => document.querySelector('#onbSkip').click());

const SHOTS = [['soft, 14 m', 0, 0.1, 0], ['hard, 14 m', 0, 0.9, 0], ['soft, 28 m', 1, 0.1, 0], ['hard, 28 m', 1, 0.9, 0], ['curled, 14 m', 0, 0.4, 2.4]];
const PACES = { steady: [16.7], phone: [16.7, 16.7, 33.3, 8.3, 25, 16.7, 11] };
const rows = [];
for (const [pace, times] of Object.entries(PACES)) for (const [name, scene, pow, bend] of SHOTS) {
  rows.push({ pace, name, ...await tab.evaluate(({ scene, pow, bend, times }) => {
    __t.startMatch(__t.drillOpts('shot', scene));
    document.querySelector('#curtain').className = 'curtain';
    const { M } = __t, step = M.step.bind(M), draw = M.draw.bind(M);
    M.step = M.draw = () => {};
    __t.gfx().draw = () => {};
    let turn = 0;
    const go = () => { const dt = times[turn++ % times.length] / 1000, slices = Math.ceil(dt * 90); for (let i = 0; i < slices; i++) step(dt / slices); M.frames = dt * 60; draw(); return dt; };
    for (let i = 0; i < 400 && !M.deciding; i++) go();
    for (let i = 0; i < 30; i++) go();
    if (!M.aim) M.startAim();
    for (let i = 0; i < 30; i++) go();
    M.margin = () => -3;
    M.playShot(27.5, 1.2, { pow, bend });
    const seen = [];
    let shown = 0;
    for (let i = 0; i < 200; i++) {
      const dt = go(), { x, y, z } = __t.gfx().ball.position;
      if (M.ball.owner) continue;
      if (x >= 99.6 || M.ball.inGoal >= 0) break;
      shown += dt; seen.push([x, z, y, dt]);
    }
    const speeds = seen.slice(1).map((at, i) => Math.hypot(at[0] - seen[i][0], at[1] - seen[i][1], at[2] - seen[i][2]) / at[3]);
    const jolts = speeds.slice(1).map((speed, i) => Math.abs(speed - speeds[i]) / speeds[i]), rise = seen.map((at) => at[2]), top = rise.indexOf(Math.max(...rise));
    const smoothArc = rise.every((h, i) => !i || (i <= top ? h >= rise[i - 1] - 0.02 : h <= rise[i - 1] + 0.02));
    return { shown: +shown.toFixed(2), jolt: +Math.max(...jolts).toFixed(3), first: Math.round(speeds[0]), last: Math.round(speeds.at(-1)), top: +rise[top].toFixed(1), smoothArc };
  }, { scene, pow, bend, times }) });
}
const saves = await tab.evaluate(() => {
  const out = [];
  for (let i = 0; i < 24; i++) {
    __t.startMatch(__t.drillOpts('save', i % 5));
    document.querySelector('#curtain').className = 'curtain';
    const { M } = __t, step = M.step.bind(M), draw = M.draw.bind(M), slow = i % 2 ? 12 : 1, go = () => { for (let n = 0; n < (M.save ? slow : 1); n++) step(1 / 60); M.frames = M.save ? slow : 1; draw(); };
    M.step = M.draw = () => {};
    __t.gfx().draw = () => {};
    for (let k = 0; k < 400 && !M.parry; k++) go();
    const at = M.parry, late = [0.55, 0.93][(i >> 1) % 2];
    for (let k = 0; k < 300 && at.real < at.wait * late; k++) go();
    at.hand = { y: at.y, h: at.h }; at.moved = true; M.parryPick();
    const ok = !!M.save && M.save.ok;
    let broken = false, away = 0, caught = false;
    for (let k = 0; k < 75 / slow; k++) {
      go();
      const { x, y, z } = __t.gfx().ball.position, keeper = M.ps.find((p) => p.gk && !p.t);
      broken = broken || ![x, y, z].every(Number.isFinite);
      if (M.ball.owner !== keeper) continue;
      caught = true;
      const [sx, sy] = M.lens.P(x, z, y), { clientWidth, clientHeight } = document.querySelector('#match canvas');
      if (!(sx > 0 && sx < clientWidth && sy > 0 && sy < clientHeight)) away++;
    }
    out.push({ late, scene: i % 5, ok, broken, away, caught });
  }
  return out;
});
await browser.close();
rows.forEach((row) => console.log(JSON.stringify(row)));
const worst = (key, pace) => Math.max(...rows.filter((row) => !pace || row.pace == pace).map((row) => row[key])), checks = [
  ['on a steady phone the drawn ball never changes speed by more than 8% in a frame', worst('jolt', 'steady') < 0.08, worst('jolt', 'steady')],
  ['with uneven frames it stays under 10%', worst('jolt', 'phone') < 0.1, worst('jolt', 'phone')],
  ['every shot goes up once and comes down once', rows.every((row) => row.smoothArc), rows.filter((row) => !row.smoothArc).map((row) => row.name).join()],
  ['no shot is a lob', worst('top') < 4, worst('top')],
  ['every flight lasts between 0.35 and 1.3 s on screen', rows.every((row) => row.shown > 0.35 && row.shown < 1.3), rows.map((row) => row.shown).join(' ')],
  ['a save on the spot counts, even at the last moment', saves.every((row) => row.ok), saves.filter((row) => !row.ok).map((row) => `${row.scene}@${row.late}`).join(' ')],
  ['the keeper and the ball never vanish in a save, even if the phone hiccups', saves.every((row) => !row.broken), saves.filter((row) => row.broken).length],
  ['the ball he holds stays on screen', saves.every((row) => row.away < 4), saves.map((row) => row.away).join(' ')],
  ['no page errors', !errors.length, errors[0] || 0],
];
checks.forEach(([name, ok, value]) => console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} (${value})`));
process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
