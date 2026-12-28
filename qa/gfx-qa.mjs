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
  await tab.goto(`file://${page}`, { timeout: 90000 });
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
  check('carrera shows the trophy', await tab.waitForFunction(() => __t.gfx().trophy.visible, null, { timeout: 8000 }).then(() => true, () => false));
  await tab.evaluate(() => { __t.startMatch({ ...__t.matchOpts() }); });
  await tab.waitForTimeout(900);
  check('the trophy stays out of the match', await tab.evaluate(() => !__t.gfx().trophy.visible));
  check('no errors in the pages', !errors.length, errors[0]);
};

const framing = async () => {
  for (const [label, size] of [['phone', phone], ['desktop', { viewport: { width: 1440, height: 900 } }], ['tall phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]) {
    const { tab, errors } = await open(size);
    const seen = await tab.evaluate(async () => {
      __t.startMatch({ ...__t.matchOpts(), st: __t.ST[5], grass: 0.8, crowd: 0.2 });
      const { M } = __t, out = { shots: 0, lost: 0, far: 0, high: 0, low: 99, worst: '' };
      M.paused = true;
      M.draw(); __t.gfx().renderer.render = () => {};
      for (let i = 0; i < 240; i++) {
        M.ps.forEach((p) => { if (!p.gk) { p.x = 6 + Math.random() * 88; p.y = 4 + Math.random() * 56; p.vx = p.vy = 0; } });
        const mates = M.team(0).filter((p) => !p.gk), p = mates[i % mates.length];
        Object.assign(M.ball, { owner: p, x: p.x + 0.6, y: p.y, z: 0, vx: 0, vy: 0 });
        M.decide(p); M.cut = true; M.draw();
        const engine = __t.gfx(), { position } = engine.camera, off = M.sights(p).map(([x, y, h]) => engine.project(x, y, h)).filter(([x, y]) => !(x > -1 && y > -1 && x < engine.width + 1 && y < engine.height + 1)).length;
        out.shots++;
        if (off) { out.lost++; out.worst = `${p.x.toFixed()},${p.y.toFixed()}`; }
        out.far = Math.max(out.far, Math.hypot(position.x - p.x, position.z - p.y)); out.high = Math.max(out.high, position.y); out.low = Math.min(out.low, position.y);
      }
      return out;
    });
    check(`${label}: every option of ${seen.shots} random choices is in the picture`, !seen.lost && seen.low > 3 && seen.far < 190, `${seen.lost} lost ${seen.worst}, camera ${seen.low.toFixed()} to ${seen.high.toFixed()} high, up to ${seen.far.toFixed()} away`);
    const live = await tab.evaluate(() => {
      const { M } = __t, engine = __t.gfx(), out = { looks: 0, lost: 0, worst: '' }, edge = 4;
      for (let run = 0; run < 24; run++) {
        const rivals = M.team(1).filter((p) => !p.gk), p = rivals[run % rivals.length], side = run % 2 ? 1 : -1;
        M.deciding = false; M.guard = null; M.aim = null; M.eye = null; M.parry = null; M.fit = null; M.mode = 'def';
        for (let k = 0; k < 80; k++) {
          const x = 44 - k * 0.5, y = 32 + side * Math.min(27, 6 + k * 0.4);
          Object.assign(p, { x, y, vx: -14, vy: side * 8 });
          Object.assign(M.ball, { owner: p, target: null, shot: false, x: x - 0.6, y, z: 0, vx: 0, vy: 0, last: 1 });
          M.frames = 1; if (!k) M.cut = true; M.draw();
          const [px, py] = engine.project(M.ball.x, M.ball.y, 0.5);
          out.looks++;
          if (px < edge || py < edge || px > engine.width - edge || py > engine.height - edge) { out.lost++; out.worst = `${x.toFixed()},${y.toFixed()}`; }
        }
      }
      return out;
    });
    check(`${label}: the ball stays in the picture while a rival runs down the wing`, live.looks > 1000 && !live.lost, `${live.lost} of ${live.looks} ${live.worst}`);
    const again = await tab.evaluate(() => {
      const { M } = __t, engine = __t.gfx(), seen = [];
      M.setDrill('shot', 4);
      for (let turn = 0; turn < 3; turn++) {
        for (let k = 0; k < 400 && !M.aim; k++) M.step(1 / 60);
        if (!M.aim) M.startAim();
        for (let k = 0; k < 40; k++) { M.frames = 1; M.draw(); }
        const [bx, by] = engine.project(M.ball.x, M.ball.y, 0.5);
        seen.push(bx > 0 && by > 0 && bx < engine.width && by < engine.height && !!M.aim);
        M.playShot(32, 0.6, { pow: 0.4 });
        for (let k = 0; k < 90; k++) { M.step(1 / 60); M.frames = 1; M.draw(); }
        M.layDrill();
      }
      return seen;
    });
    check(`${label}: every penalty in a row starts with the ball in the picture`, again.length === 3 && again.every(Boolean), again.join(' '));
    check(`${label}: no page errors`, !errors.length, errors[0]);
    await tab.close();
  }
};

const light = async () => {
  const { tab, errors } = await open(phone);
  await tab.evaluate(() => {
    const half = (bits) => (bits & 0x7c00) === 0x7c00;
    window.look = () => {
      const engine = __t.gfx(), { main, plain } = engine.cinema, { width, height } = main, raw = new Uint16Array(width * height * 4), shown = new Uint8Array(width * height * 4);
      engine.renderer.readRenderTargetPixels(main, 0, 0, width, height, raw);
      engine.renderer.readRenderTargetPixels(plain, 0, 0, width, height, shown);
      let broken = 0, sum = 0; const mask = new Uint8Array(width * height);
      for (let i = 0; i < raw.length; i += 4) { if (half(raw[i]) || half(raw[i + 1]) || half(raw[i + 2])) { broken++; mask[i >> 2] = 1; } sum += shown[i] + shown[i + 1] + shown[i + 2]; }
      return { broken, mask, shown, width, height, mean: sum / (width * height * 3) };
    };
  });
  for (let i = 0; i < 6; i++) {
    const seen = await tab.evaluate(async (at) => {
      __t.startMatch({ ...__t.matchOpts(), st: __t.ST[at], grass: 0.8, crowd: 0.8 });
      const { M } = __t; M.paused = true; let broken = 0;
      for (let shot = 0; shot < 8; shot++) { for (let k = 0; k < 90; k++) M.step(1 / 60); M.draw(); broken += look().broken; }
      return { id: M.st.id, broken };
    }, i);
    check(`${seen.id} has no broken pixels`, !seen.broken, `${seen.broken} in 8 pictures`);
  }
  const spill = await tab.evaluate(() => {
    const engine = __t.gfx(), { M } = __t; let cone;
    engine.scene.traverse((one) => { if (!cone && one.isMesh && one.material.type === 'ShaderMaterial' && one.material.side !== 0 && one.visible) cone = one; }); window.pierced = cone && cone.geometry.type;
    const mine = cone.material, bad = mine.clone();
    bad.uniforms.zero = { value: 0 }; bad.uniforms.on = { value: 0 }; Object.assign(bad, { depthTest: false, transparent: true });
    bad.fragmentShader = 'uniform float zero, on; void main(){ if (on < 0.5 || fract(gl_FragCoord.x / 60.0) > 0.03) discard; gl_FragColor = vec4(vec3(zero / zero), 1.0); }';
    cone.material = bad;
    const now = performance.now.bind(performance), still = now(); performance.now = () => still; M.frames = 0;
    const shoot = (on) => { bad.uniforms.on.value = on; M.draw(); return look(); };
    shoot(0);
    const clean = shoot(0), again = shoot(0), hurt = shoot(1);
    performance.now = now; cone.material = mine;
    const gaps = (one, two) => { let changed = 0, black = 0, spread = 0; for (let i = 0; i < one.shown.length; i += 4) { const gap = Math.max(...[0, 1, 2].map((c) => Math.abs(one.shown[i + c] - two.shown[i + c]))); if (gap > 24) { changed++; const at = i >> 2, x = at % two.width; if (![-2, -1, 0, 1, 2].some((dx) => x + dx >= 0 && x + dx < two.width && two.mask[at + dx])) spread++; } if (two.shown[i] + two.shown[i + 1] + two.shown[i + 2] < 6 && one.shown[i] + one.shown[i + 1] + one.shown[i + 2] > 60) black++; } return { changed, black, spread }; };
    return { broken: hurt.broken, ...gaps(clean, hurt), control: gaps(clean, again) };
  });
  check('a broken pixel does not spread or turn black', spill.broken > 100 && spill.spread < spill.broken * 0.05 && !spill.black, `${spill.broken} broken on purpose, ${spill.changed} mended with a different tone, ${spill.spread} beyond them, ${spill.black} black, ${spill.control.changed} without any`);
  check('no errors in the light check', !errors.length, errors[0]);
};

const only = process.argv[2];
await Promise.all([['stadiums', stadiums], ['pages', pages], ['light', light], ['framing', framing]].filter(([name]) => !only || name === only).map(([, run]) => run()));
await browser.close();
process.exit(failed ? 1 : 0);
