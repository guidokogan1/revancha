import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { bundle } from '../tools/bundle.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.NODE_PATH ? `${process.env.NODE_PATH}/playwright` : 'playwright');
const [out = join(tmpdir(), 'stills'), wanted = 'wide0,choose0,aim0,cele0,wide1,wide2,wide3,wide4,wide5', size = 'desk'] = process.argv.slice(2);
const [width, height] = { desk: [1440, 900], wide: [844, 390], tall: [390, 844] }[size], touch = size != 'desk', hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
mkdirSync(out, { recursive: true });
const page = join(mkdtempSync(join(tmpdir(), 'stills-')), 'index.html');
writeFileSync(page, bundle().replace(hook, `${hook}window.__t={get M(){return M},S,startMatch,matchOpts,drillOpts,cpuRival,ST,gfx,W};`));
const open = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const queue = wanted.split(',');
const work = async () => { for (let name = queue.shift(); name; name = queue.shift()) await still(name); };
async function still(name) {
  const browser = await open(), tab = await (await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 })).newPage();
  tab.on('pageerror', (error) => console.log('ERROR', error.stack.slice(0, 400)));
  tab.on('console', (line) => { if (line.type() == 'error' || /THREE|shader/i.test(line.text())) console.log('LOG', line.text().slice(0, 900)); });
  await tab.addInitScript((estilo) => { window.ESTILO = estilo; let s = 11; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }, process.env.ESTILO || "");
  await tab.goto(`file://${page}`);
  await tab.waitForTimeout(300);
  await tab.evaluate(() => document.querySelector('#onbSkip').click());
  const kind = name.replace(/\d/g, ''), index = +name.match(/\d/)[0], from = Date.now();
  await tab.evaluate(({ kind, index }) => {
    const { S, ST } = __t;
    S.opt.scheme = 'jug';
    if (kind == 'aim' || kind == 'save' || kind == 'guard') __t.startMatch(__t.drillOpts(kind == 'aim' ? 'shot' : kind, index)); else __t.startMatch({ ...__t.matchOpts(), st: ST[index], away: __t.cpuRival(index, 2), tut: false });
    document.querySelector('#curtain').className = 'curtain';
    const { M } = __t, engine = __t.gfx(), step = M.step.bind(M), draw = M.draw.bind(M);
    engine.pace = () => {};
    M.step = M.draw = () => {};
    window.requestAnimationFrame = () => 0;
    const run = (until, most) => { for (let i = 0; i < most && !until(); i++) step(1 / 60); };
    if (kind == 'wide') run(() => false, 260);
    if (kind == 'choose') run(() => M.deciding, 6000);
    if (kind == 'aim') run(() => M.aim, 600);
    if (kind == 'save') run(() => M.parry && M.parry.real > 0.5, 900);
    if (kind == 'guard') run(() => M.guard, 900);
    if (kind == 'cele') { run(() => M.deciding, 6000); const nine = M.team(0).find((p) => p.r == 'DEL') || M.team(0)[5]; M.deciding = false; M.still = false; Object.assign(M.ball, { owner: null, lock: nine, x: 101, y: 30, z: 1, inGoal: 1, shot: false }); nine.x = 86; nine.y = 30; M.goalScored(0); for (let i = 0; i < 130; i++) { step(1 / 60); if (i > 60 && i % 8 == 0) draw(); } }
    for (let i = 0; i < 4; i++) { engine.fresh = kind != 'cele'; draw(); }
  }, { kind, index });
  await tab.waitForTimeout(150);
  await tab.screenshot({ timeout: 90000, path: join(out, `${name}.png`) });
  console.log(name, `${((Date.now() - from) / 1000).toFixed(1)}s`);
  await browser.close();
}
await Promise.all([work(), work(), work()]);
