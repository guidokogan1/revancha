import { build } from 'esbuild';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = (n) => new URL(n, import.meta.url).pathname, out = process.argv[2], modes = process.argv.slice(3);
export const swap = { name: 'swap', setup(b) { b.onResolve({ filter: /\/figure\.js$/ }, () => ({ path: here('figura.js') })); b.onResolve({ filter: /\/matter\.js$/ }, () => ({ path: here('nada.js') })); } };
await build({ entryPoints: [here('hoja.js')], bundle: true, outfile: here('hoja.out.js'), plugins: [swap], logLevel: 'error' });
const browser = await chromium.launch();
await Promise.all(modes.map(async (m) => { const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }); page.on('pageerror', (e) => console.log(m, e.message)); page.on('console', (e) => e.type() == 'error' && console.log(m, e.text().slice(0, 600))); await page.goto('file://' + here('hoja.html') + '?m=' + m); await page.waitForFunction(() => window.LISTO, null, { timeout: 90000 }); console.log(m, JSON.stringify(await page.evaluate(() => window.LISTO))); await page.screenshot({ path: `${out}-${m}.jpg`, type: 'jpeg', quality: 88 }); }));
await browser.close();
