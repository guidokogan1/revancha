import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, look = 'potrero', size = '390x844', aim = '-0.8,0.7', only = ''] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.D || 1 }), faults = []; page.setDefaultTimeout(150000);
page.on('pageerror', (e) => faults.push(e.stack.slice(0, 400))); page.on('console', (m) => m.type() == 'error' && faults.push(m.text().slice(0, 700)));
await page.goto('file://' + new URL('../dist/potrero.html', import.meta.url).pathname + (look == 'pixel' ? '#pixel' : '')); await page.waitForFunction(() => window.JUGADA && !JUGADA.busy()).catch(() => console.log(faults)); await page.evaluate(() => JUGADA.hold(true));
let n = 0; const step = (s) => page.evaluate((s) => { for (let i = 0; i < Math.round(s * 60); i++) JUGADA.tick(1 / 60); }, s), at = () => page.evaluate(() => JUGADA.phase().name);
const settle = () => page.evaluate(() => document.getAnimations().forEach((a) => { if (a.effect.target.id == 'grito') { a.pause(); a.currentTime = 700; } else a.finish(); }));
const snap = async (tag) => { await settle(); await page.waitForTimeout(30); await settle(); if (only && !only.split(',').includes(tag)) return; await page.evaluate(() => JUGADA.draw()); await page.screenshot({ path: `${out}-${String(n++).padStart(2, '0')}-${tag}.jpg`, quality: 84, type: 'jpeg' }); };
await step(1.6); await snap('inicio'); await page.click('[data-do=jugar]'); await snap('nada'); await step(0.9); await snap('corre');
for (let i = 0; i < 80 && !(await page.evaluate(() => JUGADA.phase().asked)); i++) await step(0.1); await step(0.6); await snap('elige'); await page.mouse.click(w * 0.7, h * 0.4); await step(0.5); await snap('pase'); await step(0.35); await snap('pase');
for (let i = 0; i < 60 && (await at()) != 'tiro'; i++) await step(0.1); await step(1.1); await snap('tiro');
const [from, to] = await page.evaluate(([x, y]) => [JUGADA.project(JUGADA.ball.x, 0.5, JUGADA.ball.z), JUGADA.project(x * 8.6, y * 7.2, 0)], aim.split(',').map(Number));
await page.mouse.move(from[0], from[1]); await page.mouse.down(); for (let i = 1; i <= 12; i++) await page.mouse.move(from[0] + (to[0] - from[0]) * i / 12 - Math.sin(i / 12 * Math.PI) * w * 0.05, from[1] + (to[1] - from[1]) * i / 12); await step(0.2); await snap('traza'); await page.mouse.up();
await step(0.25); await snap('patada'); await step(0.25); await snap('azul'); await step(0.24); await snap('golpe'); for (let i = 0; i < 9 && (await at()) != 'final'; i++) { await step(0.17); await snap(await at()); }
await step(0.25); await snap('despues'); await step(0.6); await snap('despues'); for (let i = 0; i < 40 && (await at()) == 'final'; i++) { await step(0.1); await settle(); await page.waitForTimeout(20); }
for (let i = 0; i < 14 && (await at()) == 'replay'; i++) { await step(0.32); await snap('replay'); } for (let i = 0; i < 40 && (await at()) != 'fin'; i++) { await step(0.2); await settle(); await page.waitForTimeout(20); } await step(0.7); await snap('fin');
console.log(out.split('/').pop(), await at(), await page.evaluate(() => [JUGADA.phase().kind, JSON.stringify(JUGADA.tally), JSON.stringify(JUGADA.info())].join(' ')), faults.slice(0, 3).join('|') || 'sin errores'); await browser.close();
