import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { bundle } from '../tools/bundle.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const page = join(mkdtempSync(join(tmpdir(), 'revancha-run-')), 'index.html'), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
writeFileSync(page, bundle().replace(hook, 'route();window.__t={get M(){return M},get S(){return S},matchOpts,startMatch,gfx};'));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const walk = async ([width, height]) => {
  const tab = await browser.newPage({ viewport: { width, height } });
  await tab.addInitScript(() => { let n = 11; Math.random = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; }; });
  await tab.goto(`file://${page}`);
  const report = await tab.evaluate((matches) => {
    const STEP = 1 / 60, runs = [], cam = { zoom: [], swing: [], pan: [], jerk: [], wide: [], lost: 0, frames: 0 }, { S } = __t;
    S.onb = 1;
    let clock = 1000;
    performance.now = () => clock;
    for (let round = 0; round < matches; round++) {
      __t.startMatch({ ...__t.matchOpts(), scheme: 'jug', tut: false });
      const { M } = __t, E = __t.gfx();
      E.renderer.render = () => {};
      if (E.composer) E.composer.render = () => {};
      M.o.onEnd = () => {};
      let live = null, last = null, wait = 0;
      for (let i = 0; i < 60 * 100 && !M.over; i++) {
        clock += 1000 / 60;
        if (M.cele > 0) M.endParty();
        if (M.guard || M.parry || M.aim) { if (M.aim && !M.aim.head) M.playShot(32 + (Math.random() - 0.5) * 9, 1); else if (M.aim) M.playShot(M.aim.y, 1); }
        else if (M.deciding && ++wait > 30) {
          wait = 0;
          const p = M.ctrl;
          if (live) { runs.push({ how: Math.hypot(live.x - p.x, live.y - p.y) < 1.6 ? 'there' : 'stopped', part: Math.min(1, Math.hypot(p.x - live.x0, p.y - live.y0) / live.far), far: live.far }); live = null; }
          const mate = M.offers[0];
          if (p.set || M.steps % 3 == 2 && mate) { if (mate) M.playPass(mate); else M.playShot(32, 1); }
          else { const to = M.runEnd(p.x + 16 + Math.random() * 18, p.y + (Math.random() - 0.5) * 30), far = Math.hypot(to.x - p.x, to.y - p.y); if (far > 12) live = { ...to, x0: p.x, y0: p.y, far, of: p }; M.playRun(to.x, to.y); }
        }
        if (live && !M.deciding && M.ball.owner !== live.of) { runs.push({ how: M.ball.owner && M.ball.owner.t ? 'robbed' : 'loose', part: Math.min(1, Math.hypot(live.of.x - live.x0, live.of.y - live.y0) / live.far), far: live.far }); live = null; }
        const cut = M.cut;
        M.step(STEP);
        M.frames = 1;
        M.draw();
        const { view } = E, open = !E.near && M.cele <= 0 && !M.demo && !M.parry && !M.eye;
        if (open) {
          const scale = view.dist * Math.tan((view.fov * Math.PI) / 360), now = { scale, x: view.x, z: view.z, tilt: view.tilt, yaw: view.yaw }, at = E.ball.position.clone().project(E.camera);
          cam.frames++;
          cam.wide.push(scale * 2 * Math.min(1, innerWidth / innerHeight));
          if (Math.abs(at.x) > 1 || Math.abs(at.y) > 1) cam.lost++;
          if (last && !cut && !M.cut && !E.snap) {
            const pan = Math.hypot(now.x - last.x, now.z - last.z) / STEP;
            cam.zoom.push(Math.abs(Math.log(now.scale / last.scale)) / STEP);
            cam.swing.push((Math.abs(now.tilt - last.tilt) + Math.abs(now.yaw - last.yaw)) / STEP);
            cam.pan.push(pan);
            if (last.pan != null) cam.jerk.push(Math.abs(pan - last.pan));
            now.pan = pan;
          }
          last = now;
        } else last = null;
      }
    }
    return { runs, cam };
  }, +(process.env.N || 14));
  await tab.close();
  const { runs, cam } = report, at = (list, q) => [...list].sort((a, b) => a - b)[Math.floor(list.length * q)] || 0, n = (v) => +v.toFixed(2), mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);
  const how = (k) => runs.filter((run) => run.how == k).length / (runs.length || 1);
  return { runs: runs.length, there: n(how('there')), stopped: n(how('stopped')), robbed: n(how('robbed')), loose: n(how('loose')), part: n(mean(runs.map((run) => run.part))), zoom: [n(mean(cam.zoom)), n(at(cam.zoom, 0.99))], swing: [n(mean(cam.swing)), n(at(cam.swing, 0.99))], pan: [n(mean(cam.pan)), n(at(cam.pan, 0.95)), n(at(cam.pan, 0.99))], jerk: n(at(cam.jerk, 0.99)), wide: [n(at(cam.wide, 0.05)), n(at(cam.wide, 0.5)), n(at(cam.wide, 0.95))], lost: n(cam.lost / cam.frames) };
};

const seen = await Promise.all([['phone', [390, 844]], ['phone on its side', [844, 390]]].map(async ([name, size]) => [name, await walk(size)]));
await browser.close();
let failed = false;
const check = (label, ok, detail) => { failed ||= !ok; console.log(`- ${ok ? 'pass' : 'FAIL'} · ${label} (${detail})`); };
seen.forEach(([name, report]) => {
  check(`${name}: a long run gets where the finger tapped`, report.there >= 0.85 && report.part >= 0.93, `${report.runs} runs, ${report.there} arrived, ${report.part} of the way on average, ${report.stopped} stopped, ${report.robbed} robbed, ${report.loose} loose`);
  check(`${name}: the camera keeps one angle and does not pump`, report.swing[1] < 0.02 && report.zoom[1] < 0.5, `turn ${report.swing[1]}, zoom ${report.zoom[1]} a second`);
  check(`${name}: the camera moves without jerks`, report.jerk < 8, `${report.jerk} m/s in one frame`);
  check(`${name}: the picture is at least 40 m across and the ball never leaves it`, report.wide[0] >= 40 && report.lost < 0.01, `${report.wide.join(' ')} m, lost ${report.lost}`);
});
if (failed) process.exitCode = 1;
