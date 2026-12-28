import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, size = '390x844', way = 'mano', aim = '0.8,0.75', touch = '1'] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: touch == '1' });
const faults = []; page.on('pageerror', (e) => faults.push(e.message)); page.on('console', (m) => m.type() == 'error' && faults.push(m.text()));
await page.goto('file://' + new URL('index.html', import.meta.url).pathname);
await page.waitForFunction(() => window.JUGADA); await page.evaluate(() => JUGADA.hold(true));
let shots = 0; const step = (s) => page.evaluate((s) => { for (let i = 0; i < Math.round(s * 60); i++) JUGADA.tick(1 / 60); }, s);
const snap = async (tag) => { await page.waitForTimeout(420); await page.screenshot({ path: `${out}-${String(shots++).padStart(2, '0')}-${tag}.jpg`, quality: 80, type: 'jpeg' }); };
const at = () => page.evaluate(() => JUGADA.scene().name);
await step(0.3); await snap('inicio'); await page.click('[data-do=jugar]');
await step(0.5); await snap('corre'); await step(0.65); await snap('rival'); await step(0.9); await snap('elige');
await page.click(`[data-do=${way}]`);
if (way == 'mano') { await step(0.5); await snap('mano'); while (await page.evaluate(() => JUGADA.clock() < JUGADA.scene().when + 0.3)) await step(0.05); await snap('lunge'); const side = await page.evaluate(() => JUGADA.scene().side); await page.mouse.move(w / 2, h / 2); await page.mouse.down(); await page.mouse.move(w / 2 - side * 90, h / 2, { steps: 5 }); await page.mouse.up(); await step(0.2); await snap('pasa'); await step(0.5); await snap('gambeta'); }
if (way == 'pase') { await step(0.5); await snap('pase'); }
for (let i = 0; i < 60 && (await at()) != 'tiro'; i++) await step(0.1);
await step(1); await snap('tiro');
const [from, to] = await page.evaluate(([x, y]) => { const s = JUGADA.scene(); return [JUGADA.project(0, 0.17, -s.shot.far), JUGADA.project(x * 3.5, y * 3.1, 0)]; }, aim.split(',').map(Number));
await page.mouse.move(from[0], from[1]); await page.mouse.down(); for (let i = 1; i <= 12; i++) await page.mouse.move(from[0] + (to[0] - from[0]) * i / 12 + Math.sin(i / 12 * Math.PI) * w * 0.05, from[1] + (to[1] - from[1]) * i / 12);
await step(0.02); await snap('traza'); await page.mouse.up();
await step(0.25); await snap('ojos1'); await step(0.5); await snap('ojos2'); while ((await at()) == 'ojos') await step(0.05); await step(0.6); await snap('especial'); while ((await at()) == 'corte') await step(0.05);
for (const wait of [0.2, 0.3, 0.3, 0.35]) { await step(wait); await snap(await at()); }
while ((await at()) == 'vuelo') { await step(0.12); await snap(await at()); if (shots > 40) break; }
await step(1); await snap('final');
console.log(out, await page.evaluate(() => [JUGADA.scene().kind, JSON.stringify(JUGADA.tally)].join(' ')), faults.join('|') || 'sin errores');
await browser.close();
