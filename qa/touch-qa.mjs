import { bundle } from '../tools/bundle.mjs';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const source = bundle(), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
if (!source.includes(hook)) throw new Error('prototype boot line changed; update the touch hook');
const work = mkdtempSync(join(tmpdir(), 'revancha-touch-')), page = join(work, 'index.html');
writeFileSync(page, source.replace(hook, `${hook}window.__t={get M(){return M},get S(){return S},matchOpts,startMatch,spotOf:(x,y)=>{let best=null,near=1e9;for(let a=0;a<innerWidth;a+=6)for(let b=0;b<innerHeight;b+=6){const w=toW(loc({clientX:a,clientY:b})),d=Math.hypot(w.x-x,w.y-y);if(d<near){near=d;best=[a,b]}}return best}};`));
const SIZES = [['phone', 390, 844, true], ['phone on its side', 844, 390, true], ['desktop', 1280, 800, false]];
const checks = [], check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });

await Promise.all(SIZES.map(async ([name, width, height, touch]) => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const tab = await (await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })).newPage(), errors = [];
  tab.on('pageerror', (error) => errors.push(error.message));
  const press = ([x, y]) => (touch ? tab.touchscreen.tap(x, y) : tab.mouse.click(x, y));
  const state = () => tab.evaluate(() => { const { M } = __t; return { aim: !!M.aim, shot: !!M.ball.shot || M.ball.owner !== M.ctrl, deciding: !!M.deciding, run: !!M.ctrl.run, panel: getComputedStyle(document.querySelector('#kick')).display, x: M.ctrl.x, y: M.ctrl.y }; });
  const box = (selector) => tab.$eval(selector, (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, Math.min(r.width, r.height), r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight]; });
  const at = (x, y) => tab.evaluate(([a, b]) => __t.spotOf(a, b), [x, y]);
  const until = (test) => tab.waitForFunction(test, null, { timeout: 25000 }).then(() => true, () => false);
  const still = async () => {
    await tab.waitForTimeout(600);
    for (let spot = await at(99, 30), tries = 0; tries < 40; tries++) {
      await tab.waitForTimeout(400);
      const next = await at(99, 30), moved = Math.hypot(next[0] - spot[0], next[1] - spot[1]);
      if (moved < 0.5) return;
      spot = next;
    }
  };
  const setup = () => tab.evaluate(() => {
    const { M } = __t;
    for (let i = 0; i < 20000 && !(M.deciding && M.mode == 'atk' && !M.ctrl.set); i++) M.step(1 / 60);
    M.ctrl.x = 72; M.ctrl.y = 32; M.ball.x = 73; M.ball.y = 32;
    M.team(1).forEach((q, i) => { if (!q.gk) { q.x = 40; q.y = 8 + i * 12; } });
    M.team(0).forEach((q, i) => { if (!q.gk && q !== M.ctrl) { q.x = 50; q.y = 8 + i * 12; } });
    M.sel = null; M.aim = null; M.decide(M.ctrl);
  });
  await tab.goto(`file://${page}`);
  await tab.waitForTimeout(400);
  await tab.click('#onbSkip');
  await tab.evaluate(() => { __t.S.opt.scheme = 'jug'; __t.startMatch({ ...__t.matchOpts(), scheme: 'jug', tut: false }); document.querySelector('#curtain').className = 'curtain'; });
  await setup();
  await still();

  const goal = await at(99, 30);
  await press(goal);
  await tab.waitForTimeout(900);
  let now = await state();
  check(`${name}: a tap on the goal aims and waits`, now.aim && now.deciding && !now.shot && now.panel == 'grid', JSON.stringify(now));
  const kick = await box('#kickGo'), back = await box('#kickNo');
  check(`${name}: Patear and Volver fit and are 44 or more`, kick[3] && back[3] && Math.min(kick[2], back[2]) >= 44, `${Math.round(kick[2])} and ${Math.round(back[2])} px`);
  if (process.env.SNAP) await tab.screenshot({ path: join(process.env.SNAP, `touch-${width}.png`) });
  await press(back);
  await tab.waitForTimeout(250);
  now = await state();
  check(`${name}: Volver goes back without shooting`, !now.aim && now.deciding && !now.shot, JSON.stringify(now));
  const spot = await at(80, 41), from = now;
  await press(spot);
  const ran = await until(() => __t.M.ctrl.run), reached = await until(() => __t.M.deciding);
  const end = await state(), missed = Math.hypot(end.x - 80, end.y - 41);
  check(`${name}: a tap on the grass runs all the way there`, ran && reached && missed < 2.5, `${missed.toFixed(1)} m from the spot, started ${Math.hypot(from.x - 80, from.y - 41).toFixed(1)} m away`);
  await setup();
  await tab.waitForTimeout(1200);
  await press(await at(90, 45));
  await until(() => __t.M.ctrl.run && __t.M.ctrl.run.t > 0.3);
  await press([width / 2, height / 2]);
  await until(() => __t.M.deciding);
  now = await state();
  check(`${name}: a tap while running brakes`, now.deciding && now.x < 88, JSON.stringify(now));
  await setup();
  await tab.waitForTimeout(1200);
  await press(await at(99, 34));
  await tab.waitForTimeout(500);
  await press(await box('#kickGo'));
  const shot = await until(() => !__t.M.deciding && __t.M.ball.owner !== __t.M.ctrl);
  check(`${name}: Patear shoots`, shot, JSON.stringify(await state()));
  await tab.waitForTimeout(600);
  check(`${name}: no page errors`, !errors.length, [...new Set(errors)].join(' | '));
  await browser.close();
}));
checks.forEach(({ name, ok, detail }) => console.log(`- ${ok ? 'pass' : 'FAIL'} · ${name} (${detail})`));
process.exit(checks.every(({ ok }) => ok) ? 0 : 1);
