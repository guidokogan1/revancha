import { bundle } from '../tools/bundle.mjs';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
const source = bundle();
if (!source.includes(hook)) throw new Error('boot hook changed');
const page = join(mkdtempSync(join(tmpdir(), 'revancha-gfx-')), 'index.html');
writeFileSync(page, source.replace(hook, `${hook}window.__t={get M(){return M},S,ST,gfx,startMatch,matchOpts};`));

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'pass' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`); };
const open = async (options) => {
  const tab = await (await browser.newContext(options)).newPage(), errors = [];
  tab.on('pageerror', (error) => errors.push(error.message));
  await tab.goto(`file://${page}`);
  await tab.evaluate(() => { __t.S.onb = 1; document.querySelector('#onb').classList.remove('on'); __t.S.opt.scheme = 'jug'; });
  return { tab, errors };
};
const phone = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };

const stadiums = async () => {
  const { tab, errors } = await open(phone);
  check('the 3D engine starts', await tab.evaluate(() => !!__t.gfx()));
  for (let i = 0; i < 6; i++) {
    const seen = await tab.evaluate(async (at) => {
      __t.startMatch({ ...__t.matchOpts(), st: __t.ST[at], grass: 0.8, crowd: 0.8 });
      const { M } = __t;
      M.paused = true;
      for (let step = 0; step < 7200 && !M.deciding; step++) M.step(1 / 60);
      for (let k = 0; k < 4; k++) await new Promise((done) => requestAnimationFrame(done));
      M.draw();
      const { render } = __t.gfx().renderer.info, [px, py] = M.at(M.ctrl.x, M.ctrl.y), back = M.lens.ground(px, py), far = M.at(100, 32);
      return { id: M.st.id, deciding: M.deciding, calls: render.calls, triangles: render.triangles, miss: Math.hypot(back.x - M.ctrl.x, back.y - M.ctrl.y), player: [px, py], goal: M.canAim(M.ctrl) ? far : null };
    }, i);
    check(`${seen.id} draws a decision`, seen.deciding && seen.calls > 20, `${seen.calls} draws, ${seen.triangles} triangles`);
    check(`${seen.id} stays under 160 draws`, seen.calls < 160);
    check(`${seen.id} turns a touch back into the same spot of grass`, seen.miss < 0.05, seen.miss.toFixed(3));
  }
  check('no errors in the matches', !errors.length, errors[0]);
};

const pages = async () => {
  const { tab, errors } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const painted = (selector) => tab.evaluate((query) => [...document.querySelectorAll(query)].filter((cv) => cv.clientWidth).map((cv) => { const { data } = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height); let ink = 0; for (let i = 3; i < data.length; i += 16) if (data[i]) ink++; return ink / (data.length / 16); }), selector);
  for (const [hash, selector, count] of [['mercado', '#mkT canvas.face', 5], ['plantel', '#pitch canvas.face', 5], ['estadios', '.thumb canvas', 6]]) {
    await tab.evaluate((to) => { location.hash = `#${to}`; }, hash);
    let ink = [];
    for (let wait = 0; wait < 24 && !(ink.length >= count && ink.every((share) => share > 0.2)); wait++) { await tab.waitForTimeout(700); ink = await painted(selector); }
    check(`${hash} paints its 3D pictures`, ink.length >= count && ink.every((share) => share > 0.2), `${ink.length} pictures`);
  }
  for (const hash of ['menu', 'jugar']) {
    await tab.evaluate((to) => { location.hash = `#${to}`; }, hash);
    await tab.waitForTimeout(900);
    check(`${hash} shows the live scene`, await tab.evaluate(() => { const gl = document.querySelector('canvas.gl'); return !!gl && gl.clientWidth > 100 && !!gl.closest('#world'); }));
  }
  await tab.evaluate(() => { location.hash = '#carrera'; });
  await tab.waitForTimeout(900);
  check('carrera shows the trophy', await tab.evaluate(() => __t.gfx().trophy.visible));
  await tab.evaluate(() => { __t.startMatch({ ...__t.matchOpts() }); });
  await tab.waitForTimeout(900);
  check('the trophy stays out of the match', await tab.evaluate(() => !__t.gfx().trophy.visible));
  check('no errors in the pages', !errors.length, errors[0]);
};

await Promise.all([stadiums(), pages()]);
await browser.close();
process.exit(failed ? 1 : 0);
