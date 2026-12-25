import { bundle } from '../tools/bundle.mjs';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const source = bundle(), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
if (!source.includes(hook)) throw new Error('prototype boot line changed; update the touch hook');
const work = mkdtempSync(join(tmpdir(), 'revancha-touch-')), page = join(work, 'index.html');
writeFileSync(page, source.replace(hook, `${hook}window.__t={get M(){return M},get S(){return S},matchOpts,startMatch,gfx,spotOf:(x,y)=>{const [a,b]=M.at(x,y);return ov.classList.contains('rot')?[innerWidth-b,a]:[a,b]}};`));
const SIZES = [['phone', 390, 844, true], ['phone on its side', 844, 390, true], ['desktop', 960, 600, false]].filter((_, i) => process.argv[2] == null || i == process.argv[2]);
const checks = [], check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });

await Promise.all(SIZES.map(async ([name, width, height, touch]) => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const tab = await (await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 0.5 })).newPage(), errors = [];
  tab.on('pageerror', (error) => errors.push(error.message));
  const press = ([x, y]) => (touch ? tab.touchscreen.tap(x, y) : tab.mouse.click(x, y));
  const state = () => tab.evaluate(() => { const { M } = __t; return { aim: !!M.aim, shot: !!M.ball.shot || M.ball.owner !== M.ctrl, deciding: !!M.deciding, run: !!M.ctrl.run, x: M.ctrl.x, y: M.ctrl.y }; });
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

  const cdp = await tab.context().newCDPSession(tab);
  const touches = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
  const down = (spot) => (touch ? touches('touchStart', [spot]) : tab.mouse.move(...spot).then(() => tab.mouse.down()));
  const slide = (spot) => (touch ? touches('touchMove', [spot]) : tab.mouse.move(...spot, { steps: 4 }));
  const lift = () => (touch ? touches('touchEnd', []) : tab.mouse.up());
  const mouth = (y, h) => tab.evaluate(([a, b]) => { const [x, z] = __t.M.lens.P(100, a, b); return document.querySelector('#match').classList.contains('rot') ? [innerWidth - z, x] : [x, z]; }, [y, h]);
  const steady = async () => { await until(() => __t.M.aim && __t.gfx().near === 1); await tab.waitForTimeout(150); };
  await press(await at(99, 30));
  await steady();
  let now = await state();
  check(`${name}: a tap on the goal aims without shooting`, now.aim && now.deciding && !now.shot, JSON.stringify(now));
  if (process.env.SNAP) await tab.screenshot({ path: join(process.env.SNAP, `touch-${width}.png`) });
  const corners = [await mouth(27.5, 0), await mouth(36.5, 4.4)], big = Math.hypot(corners[0][0] - corners[1][0], corners[0][1] - corners[1][1]);
  check(`${name}: the goal is large enough to choose with a finger`, big > 330, `${Math.round(big)} px across`);
  for (const [label, y, h] of [['low left', 28.6, 1], ['high right', 35.4, 3.6]]) {
    if (label === 'low left') await down(await mouth(32, 2));
    const point = await mouth(y, h);
    for (let step = 0; step < 6; step++) {
      await slide([point[0] - (5 - step), point[1]]);
      await tab.waitForTimeout(120);
    }
    await tab.waitForFunction(([a, b]) => Math.hypot(__t.M.aim.y - a, 0.5 + __t.M.aim.z * 1.65 - b) < 0.3, [y, h], { timeout: 4000 }).catch(() => {});
    const aimed = await tab.evaluate(() => [__t.M.aim.y, 0.5 + __t.M.aim.z * 1.65]);
    check(`${name}: the sight follows the finger ${label}`, Math.abs(aimed[0] - y) < 0.25 && Math.abs(aimed[1] - h) < 0.25, aimed.map((v) => v.toFixed(2)).join(' '));
  }
  await slide(await mouth(32, -3));
  await lift();
  await tab.waitForTimeout(250);
  now = await state();
  check(`${name}: leaving the goal cancels the shot`, !now.aim && now.deciding && !now.shot && !now.run, JSON.stringify(now));
  await still();
  const spot = await at(80, 41), from = now;
  await press(spot);
  const ran = await until(() => __t.M.ctrl.run), reached = await until(() => __t.M.deciding);
  const end = await state(), missed = Math.hypot(end.x - 80, end.y - 41);
  check(`${name}: a tap on the grass runs all the way there`, ran && reached && missed < 2.5, `${missed.toFixed(1)} m from the spot, started ${Math.hypot(from.x - 80, from.y - 41).toFixed(1)} m away`);
  await setup();
  await still();
  const size = await tab.evaluate(() => [__t.M.cv.clientWidth, __t.M.cv.clientHeight]);
  const views = await tab.evaluate(([w, h]) => {
    const { M } = __t, seen = (x, y) => { const [a, b] = M.at(x, y); return a > 0 && a < w && b > 0 && b < h; };
    return [seen(97, 32), seen(80, 16), seen(80, 48)];
  }, size);
  check(`${name}: choosing shows the way ahead and both sides`, views.every(Boolean), views.join(' '));
  const left = (await tab.evaluate(() => { const { M } = __t, y = M.at(M.ctrl.x, M.ctrl.y)[1] + 60; return M.lens.ground(12, y).x; }));
  const side = await tab.evaluate(() => { const { M } = __t, [x, y] = M.at(M.ctrl.x, M.ctrl.y), turn = document.querySelector('#match').classList.contains('rot') || M.cv.getBoundingClientRect().height > M.cv.getBoundingClientRect().width; return [[x - 40, y + 60], [12, y + 60]].map(([a, b]) => (turn ? [innerWidth - b, a] : [a, b])); });
  await down(side[0]);
  await slide(side[1]);
  await tab.waitForFunction(() => __t.M.peek.x < -14, null, { timeout: 12000 }).catch(() => {});
  const pan = await tab.evaluate(() => ({ peek: __t.M.peek.x, x: __t.M.press && __t.M.press.x }));
  check(`${name}: dragging a run to the edge moves the camera on`, pan.peek < -14 && pan.x < left - 5, `${left.toFixed(0)} m to ${pan.x && pan.x.toFixed(0)} m`);
  await tab.evaluate(() => __t.M.keyCancel());
  await lift();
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
  await steady();
  await press(await mouth(35, 3));
  const shot = await until(() => !__t.M.deciding && __t.M.ball.owner !== __t.M.ctrl);
  check(`${name}: a tap on the chosen point shoots`, shot, JSON.stringify(await state()));
  await setup();
  await still();
  await tab.evaluate(() => { const { M } = __t; M.mateWas = M.team(0).find((q) => !q.gk && q !== M.ctrl); M.mateWas.x = 66; M.mateWas.y = 24; });
  await tab.waitForTimeout(300);
  await press(await at(66, 24));
  check(`${name}: one tap passes`, await until(() => __t.M.ball.target === __t.M.mateWas || __t.M.ball.owner === __t.M.mateWas));
  const spot3 = await tab.evaluate(() => {
    const { M } = __t, o = M.team(1).find((q) => q.r === 'DEL');
    M.resume(); M.startPlay('def'); M.pause = 0; M.cele = 0; M.ball.inGoal = -1;
    M.ps.forEach((q) => { if (!q.gk) q.x = 60; });
    Object.assign(M.ball, { owner: null, x: 22, y: 32, z: 0.1, vx: -40, vy: 0, vz: 2, last: 1, shot: true, gone: null, target: null, lock: o, lockT: 0.3 });
    M.step(1 / 60); M.frames = 1; M.draw(); M.stepWas = M.step; M.step = () => {};
    return true;
  });
  await tab.waitForTimeout(2500);
  const disc = await tab.evaluate(() => { const { M } = __t, [x, y] = M.parry.spots[2]; return document.querySelector('#match').classList.contains('rot') ? [innerWidth - y, x] : [x, y]; });
  await press(disc);
  await tab.waitForTimeout(200);
  const pick = await tab.evaluate(() => { const { M } = __t; M.step = M.stepWas; return M.parry.pick; });
  check(`${name}: tapping the right button sends the keeper there`, spot3 && pick > 34, `${pick}`);
  await tab.waitForTimeout(600);
  check(`${name}: no page errors`, !errors.length, [...new Set(errors)].join(' | '));
  await browser.close();
}));
checks.forEach(({ name, ok, detail }) => console.log(`- ${ok ? 'pass' : 'FAIL'} · ${name} (${detail})`));
process.exit(checks.every(({ ok }) => ok) ? 0 : 1);
