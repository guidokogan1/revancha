import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { bundle } from '../tools/bundle.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.NODE_PATH ? `${process.env.NODE_PATH}/playwright` : 'playwright');
const [out = join(tmpdir(), 'figures'), kind = 'faces', from = 0] = process.argv.slice(2), hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
mkdirSync(out, { recursive: true });
const page = join(mkdtempSync(join(tmpdir(), 'figures-')), 'index.html');
writeFileSync(page, bundle().replace(hook, `${hook}window.__t={S,gfx,dress(p,i){return {st:p,i,t:0,gk:p.pos=='ARQ'}}};`));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const tab = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
tab.on('pageerror', (error) => console.log('ERROR', error.stack.slice(0, 400)));
tab.on('console', (line) => { if (line.type() == 'error' || /THREE|shader/i.test(line.text())) console.log('LOG', line.text().slice(0, 900)); });
await tab.goto(`file://${page}`);
await tab.waitForTimeout(300);
const image = await tab.evaluate(([kind, from]) => {
  window.requestAnimationFrame = () => 0;
  const engine = __t.gfx(), full = kind == 'bodies', near = kind == 'close' ? 1.75 : 0, names = ['Tito', 'Bruno Vega', 'Cacho', 'Nando', 'Pipa', 'Rulo Paz', 'Sergio', 'Lolo', 'Mateo Ruiz', 'Dante', 'Beto', 'Ivo', 'Gordo', 'Fede', 'Zurdo', 'Kevin'].slice(+from), people = [...__t.S.squad.slice(0, +from ? 0 : 4), ...names.map((n) => ({ ...__t.S.squad[1], n }))].slice(0, 8), [w, h] = full ? [400, 620] : near ? [480, 520] : [400, 440], sheet = Object.assign(document.createElement('canvas'), { width: w * 4, height: h * 2 }), pen = sheet.getContext('2d');
  pen.fillStyle = '#7d8a99'; pen.fillRect(0, 0, sheet.width, sheet.height);
  people.forEach((person, i) => { const cell = document.createElement('canvas'); engine.portrait(__t.dress(person, i), { c1: '#e23a3a', c2: '#ffffff', name: 'Revancha' }, cell, w, h, { full, near, face: [0.32, 0, 0.7, 0.32, -0.5, 1.4, 0.32, 0][i], joy: i == 3 || i == 6 }); pen.drawImage(cell, (i % 4) * w, (i >> 2) * h); });
  return sheet.toDataURL('image/png');
}, [kind, from]);
writeFileSync(join(out, `${kind}.png`), Buffer.from(image.split(',')[1], 'base64'));
await browser.close();
