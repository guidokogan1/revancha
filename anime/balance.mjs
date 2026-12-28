import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto('file://' + new URL('index.html', import.meta.url).pathname); await page.waitForFunction(() => window.JUGADA); await page.evaluate(() => JUGADA.hold(true));
console.log(await page.evaluate(() => {
  const out = {}, tick = (s) => { for (let i = 0; i < s * 60; i++) JUGADA.tick(1 / 60); };
  for (const way of ['mano', 'pase', 'lejos']) for (const [style, time, aims] of [['rapido al palo libre', 0.35, 'free'], ['lento al palo libre', 1.1, 'free'], ['sin mirar', 0.6, 'any']]) {
    const seen = {};
    for (let i = 0; i < 30; i++) {
      JUGADA.go('tiro', { shot: JUGADA.SHOTS[way] }); const scene = JUGADA.scene(); tick(0.6 + Math.random() * 3);
      const loose = () => (Math.random() + Math.random() - 1), x = (aims == 'free' ? -Math.sign(scene.keep || 1) * 2.55 : (Math.random() * 2 - 1) * 2.7) + loose() * 0.9, y = 0.5 + Math.random() * 2.1 + loose() * 0.5;
      const a = JUGADA.project(0, 0.17, -scene.shot.far), b = JUGADA.project(x, y, 0); scene.down(a[0], a[1]);
      for (let k = 1; k <= 14; k++) { scene.move(a[0] + (b[0] - a[0]) * k / 14, a[1] + (b[1] - a[1]) * k / 14); tick(time / 14); }
      scene.up(); if (JUGADA.scene().name == 'tiro') { seen.nada = (seen.nada || 0) + 1; continue; }
      for (let k = 0; k < 400 && JUGADA.scene().name != 'final'; k++) JUGADA.tick(1 / 20); const kind = JUGADA.scene().kind; seen[kind] = (seen[kind] || 0) + 1;
    }
    out[`${way} · ${style}`] = JSON.stringify(seen);
  }
  return out;
}));
await browser.close();
