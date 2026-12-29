import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, look = 'potrero', part = 'remate', does = 'bien', size = '390x844', every = '0.12', most = '40'] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: w, height: h } }), faults = []; page.setDefaultTimeout(150000); page.on('pageerror', (e) => faults.push(e.stack.slice(0, 500)));
await page.goto('file://' + new URL('../dist/potrero.html', import.meta.url).pathname + (look == 'pixel' ? '#pixel' : '')); await page.waitForFunction(() => window.JUGADA && !JUGADA.busy()); await page.evaluate(() => { JUGADA.hold(true); }); await page.evaluate((part) => JUGADA.begin(part), part);
let n = 0, last = ''; const log = [], state = () => page.evaluate(() => { const p = JUGADA.phase(); return { name: p.name, side: p.side, asked: p.asked, hit: p.hit, s: p.s, air: p.air, u: p.u, want: p.want, early: p.early ? p.early() : null, done: p.done, gone: p.gone, kind: p.kind }; });
const settle = () => page.evaluate(() => document.getAnimations().forEach((a) => { if (a.effect.target.id == 'grito') { a.pause(); a.currentTime = 700; } else a.finish(); }));
const swipe = async (dx, dy) => { const x = w / 2, y = h * 0.62; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx * 0.5, y + dy * 0.5); await page.mouse.move(x + dx, y + dy); await page.mouse.up(); };
let acted = false;
for (let i = 0; i < 400 && n < +most; i++) {
  await page.evaluate((s) => { for (let t = 0; t < Math.round(s * 60); t++) JUGADA.tick(1 / 60); }, +every); let at = await state(); if (at.gone || at.done) { await settle(); await page.waitForTimeout(60); await settle(); at = await state(); }
  if (!acted && does != 'nada') {
    if (at.name == 'remate' && at.hit && at.s > 0.25) { acted = true; await swipe((does == 'bien' ? -1 : 1) * at.side * 90, -20); }
    if (at.name == 'quita' && at.asked && at.want == null && at.early < (does == 'bien' ? 0.06 : 0.45)) { acted = true; await swipe(-at.side * 90, 0); }
    if (at.name == 'corner' && at.air && at.early < (does == 'bien' ? 0.05 : 0.45)) { acted = true; const to = await page.evaluate(() => JUGADA.project(7.2, 2.2, 0)); await page.mouse.move(w / 2, h * 0.7); await page.mouse.down(); await page.mouse.move(to[0], to[1] + 5); await page.mouse.move(to[0], to[1]); await page.mouse.up(); }
  }
  await settle(); await page.evaluate(() => JUGADA.draw()); await page.screenshot({ path: `${out}-${String(n).padStart(2, '0')}.jpg`, quality: 80, type: 'jpeg' }); log.push(`${n}:${at.name}`); n++;
  if (at.name == 'fin') { if (last == 'fin') break; } last = at.name;
}
console.log(look, part, does, log.filter((x, i) => !i || x.split(':')[1] != log[i - 1].split(':')[1]).join(' '), await page.evaluate(() => `${JUGADA.phase().kind} ${JUGADA.game.us}-${JUGADA.game.them}`), faults.slice(0, 2).join('|') || 'sin errores'); await browser.close();
