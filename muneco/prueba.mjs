import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, size = '390x844', way = 'mano', aim = '0.8,0.7'] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: w, height: h } }), faults = []; page.setDefaultTimeout(90000);
page.on('pageerror', (e) => faults.push(e.stack.slice(0, 300))); page.on('console', (m) => m.type() == 'error' && faults.push(m.text().slice(0, 500)));
await page.goto('file://' + new URL('../dist/muneco.html', import.meta.url).pathname); await page.waitForFunction(() => window.JUGADA && JUGADA.phase().name == "inicio").catch(() => console.log(faults)); await page.evaluate(() => JUGADA.hold(true));
let n = 0; const step = (s) => page.evaluate((s) => { for (let i = 0; i < Math.round(s * 60); i++) JUGADA.tick(1 / 60); }, s), at = () => page.evaluate(() => JUGADA.phase().name);
const snap = async (tag) => { await page.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); JUGADA.draw(); }); await page.screenshot({ path: `${out}-${String(n++).padStart(2, '0')}-${tag}.jpg`, quality: 80, type: 'jpeg' }); };
await step(2.4); await snap('inicio'); await page.click('[data-do=jugar]'); await step(0.5); await snap('arranca'); await step(0.6); await snap('corre');
for (let i = 0; i < 80 && !(await page.evaluate(() => JUGADA.phase().asked)); i++) await step(0.1); await step(0.6); await snap('elige'); await page.click(`[data-do=${way}]`);
if (way == 'mano') { await step(0.4); await snap('espera'); for (let i = 0; i < 60 && !(await page.evaluate(() => JUGADA.phase().slid)); i++) await step(0.05); await step(0.55); await snap('tira'); const side = await page.evaluate(() => JUGADA.phase().side); await page.mouse.move(w / 2, h / 2); await page.mouse.down(); await page.mouse.move(w / 2 - side * 90, h / 2, { steps: 5 }); await page.mouse.up(); await step(0.25); await snap('pasa'); await step(0.4); await snap('sigue'); }
if (way == 'pase') { await step(0.4); await snap('pase'); await step(0.4); await snap('pase'); }
for (let i = 0; i < 60 && (await at()) != 'tiro'; i++) await step(0.1); await step(1.1); await snap('tiro');
const [from, to] = await page.evaluate(([x, y]) => [JUGADA.project(JUGADA.ball.x, 0.5, JUGADA.ball.z), JUGADA.project(x * 8.6, y * 7.2, 0)], aim.split(',').map(Number));
await page.mouse.move(from[0], from[1]); await page.mouse.down(); for (let i = 1; i <= 12; i++) await page.mouse.move(from[0] + (to[0] - from[0]) * i / 12 + Math.sin(i / 12 * Math.PI) * w * 0.05, from[1] + (to[1] - from[1]) * i / 12); await step(0.2); await snap('traza'); await page.mouse.up();
await step(0.3); await snap('patada'); await step(0.16); await snap('pega'); for (let i = 0; i < 9 && (await at()) != 'final'; i++) { await step(0.17); await snap(await at()); }
await step(0.3); await snap('despues'); await step(0.5); await snap('despues'); await step(0.8); await snap('fin'); await step(1.2); await snap('fin');
console.log(out.split('/').pop(), await page.evaluate(() => [JUGADA.phase().kind, JSON.stringify(JUGADA.tally), JSON.stringify(JUGADA.info())].join(' ')), faults.join('|') || 'sin errores'); await browser.close();
