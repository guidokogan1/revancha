import { bundle } from '../tools/bundle.mjs';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const source = bundle(), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
if (!source.includes(hook)) throw new Error('boot line changed; update the rate hook');
const page = join(mkdtempSync(join(tmpdir(), 'revancha-rate-')), 'index.html');
writeFileSync(page, source.replace(hook, `route();window.__t={get M(){return M},matchOpts,startMatch};`));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const tab = await browser.newPage({ viewport: { width: 480, height: 300 } }), errors = [];
tab.on('pageerror', (error) => errors.push(error.message));
await tab.goto('file://' + page);
const seen = await tab.evaluate(() => {
  __t.startMatch(__t.matchOpts());
  __t.M.grass = 1;
  const { M } = __t, rates = [30, 60, 120], out = {};
  const run = (fps, seconds, act) => { for (let i = 0; i < Math.round(fps * seconds); i++) act(1 / fps); };
  const slices = (dt, act) => { for (let left = dt; left > 1e-4;) { const slice = Math.min(left, 1 / 90); act(slice); left -= slice; } };
  const p = M.team(0).find((q) => !q.gk), b = M.ball, ai = M.ai;
  rates.forEach((fps) => {
    M.cele = 0; M.pause = 0; M.view = null; M.deciding = false; M.mode = 'atk'; M.key = true;
    b.owner = null; b.shot = null; b.vx = b.vy = 0; b.y = 32; b.x = 30;
    M.frames = 60; M.keyCam(480, 300); b.x = 60; M.frames = 60 / fps;
    let view; run(fps, 0.4, () => { view = M.keyCam(480, 300); });
    M.team(1).concat(M.team(0)).forEach((q, i) => { q.x = 5 + i * 3; q.y = 2; q.vx = q.vy = 0; });
    Object.assign(p, { x: 20, y: 50, vx: 10, vy: 0, stun: 1, slide: 0, ai: false, fx: 0, fy: 1 });
    Object.assign(b, { x: 40, y: 40, vx: 20, vy: 0, h: 0, vh: 0, target: null, lock: null, lockT: 0 });
    run(fps, 0.3, (dt) => slices(dt, (slice) => M.physics(slice, false)));
    out[fps] = { camera: view[1], slide: p.x - 20, turn: p.fx, ball: b.x - 40 };
  });
  M.ai = ai;
  return out;
});
const report = ['camera', 'slide', 'turn', 'ball'].map((key) => {
  const values = [30, 60, 120].map((fps) => seen[fps][key]), spread = Math.max(...values) - Math.min(...values), ok = spread <= Math.max(0.04, Math.abs(values[1]) * 0.04);
  console.log(`- ${ok ? 'pass' : 'FAIL'} · ${key} is the same at 30, 60 and 120 fps (${values.map((v) => v.toFixed(2)).join(', ')})`);
  return ok;
});
errors.forEach((error) => console.log('error', error));
await browser.close();
if (report.includes(false) || errors.length) process.exit(1);
