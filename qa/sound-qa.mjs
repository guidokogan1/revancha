import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle } from '../tools/bundle.mjs';

const { chromium } = createRequire(import.meta.url)(`${process.env.NODE_PATH || '/opt/node22/lib/node_modules'}/playwright`);
const page = join(mkdtempSync(join(tmpdir(), 'sound-')), 'index.html');
writeFileSync(page, bundle().replace('route();if(!S.onb)showOnb();requestAnimationFrame(loop);', 'window.__t={AU,SFX,sfx,S,play};route();if(!S.onb)showOnb();requestAnimationFrame(loop);'));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const tab = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
tab.on('pageerror', (error) => errors.push(error.message));
await tab.goto(`file://${page}`);
await tab.waitForTimeout(400);
const seen = await tab.evaluate(async () => {
  window.requestAnimationFrame = () => 0; const { AU, SFX, sfx, S } = window.__t, wait = (ms) => new Promise((done) => setTimeout(done, ms));
  S.opt.snd = 1; sfx('ui');
  for (let i = 0; i < 60 && Object.keys(AU.buf).length < Object.keys(window.SOUNDS).length; i++) await wait(50);
  const ear = AU.c.createAnalyser(), wave = new Float32Array(2048), peaks = {};
  ear.fftSize = 2048; AU.out.connect(ear);
  for (const name of Object.keys(SFX)) {
    await wait(120); sfx(name, name == 'shot' ? 0.9 : undefined); let peak = 0;
    for (let i = 0; i < 14; i++) { await wait(30); ear.getFloatTimeDomainData(wave); peak = wave.reduce((top, v) => Math.max(top, Math.abs(v)), peak); }
    peaks[name] = +peak.toFixed(3); await wait({ goal: 6200, fanfare: 6300, power: 2300, post: 2300, save: 2300, miss: 2300 }[name] || 250);
  }
  const loop = AU.buf.crowd.getChannelData(0), rate = AU.buf.crowd.sampleRate, from = Math.round(0.15 * rate), to = Math.round(10.15 * rate);
  let both = 0, one = 0, other = 0; for (let i = 0; i < 2000; i++) { both += loop[from + i] * loop[to + i]; one += loop[from + i] ** 2; other += loop[to + i] ** 2; } const seam = both / Math.sqrt(one * other);
  S.opt.snd = 0; const before = AU.c.currentTime; sfx('goal'); await wait(300); ear.getFloatTimeDomainData(wave);
  return { loaded: Object.keys(AU.buf).length, total: Object.keys(window.SOUNDS).length, peaks, seam: +seam.toFixed(3), muted: wave.reduce((top, v) => Math.max(top, Math.abs(v)), 0), before };
});
await browser.close();
const quiet = Object.entries(seen.peaks).filter(([, peak]) => peak < 0.004), loud = Object.entries(seen.peaks).filter(([, peak]) => peak > 1);
const checks = [
  ['every recording decodes', seen.loaded == seen.total && seen.total > 10, `${seen.loaded} of ${seen.total}`],
  ['every effect can be heard and none is wild', !quiet.length && !loud.length, JSON.stringify(seen.peaks)],
  ['the crowd loops without a seam', seen.seam > 0.9, seen.seam],
  ['sound off is silent', seen.muted < 0.002, seen.muted],
  ['no page errors', !errors.length, errors.join(' ')],
];
checks.forEach(([name, ok, detail]) => console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} (${detail})`));
process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
