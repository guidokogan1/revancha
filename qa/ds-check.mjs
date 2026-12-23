import { bundle } from '../tools/bundle.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const doc = bundle();
const css = [...doc.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
const code = doc.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/const LPC=.*$/m, '');
const roots = [...css.replace(/@media[^{]*\{\s*:root\s*\{[^}]*\}/g, '').matchAll(/:root\s*\{([^}]*)\}/g)];
const body = css.replace(/:root\s*\{[^}]*\}/g, '');
const uniq = arr => new Set(arr).size;
const metrics = {
  rootBlocks: roots.length,
  important: (css.match(/!important/g) || []).length,
  fontSizes: uniq([...body.matchAll(/font-size:\s*([^;}]+)/g), ...body.matchAll(/font:\s*(?:italic\s+|normal\s+)?(?:\d{3}\s+)?(?:italic\s+)?([\d.]+(?:px|rem|em))/g)].map(m => m[1].trim()).filter(v => !v.startsWith('var('))),
  radii: uniq([...body.matchAll(/border-radius:\s*([^;}]+)/g)].map(m => m[1].trim()).filter(v => !/^var\(/.test(v) && v !== '0' && v !== '50%')),
  colorLiterals: (body.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g) || []).length,
  mediaQueries: (css.match(/@media/g) || []).length,
  inlineStyles: (code.match(/style="/g) || []).length,
  nativeTooltips: (code.match(/\stitle="/g) || []).length,
};
const info = { cssBytes: css.length };
const file = join(here, 'ds-baseline.json');
if (process.argv.includes('--ratchet') || !existsSync(file)) { writeFileSync(file, JSON.stringify(metrics, null, 2) + '\n'); console.log('baseline written', metrics); process.exit(0) }
const base = JSON.parse(readFileSync(file, 'utf8'));
const rows = Object.entries(metrics).map(([k, v]) => [k, base[k], v, v > base[k] ? 'FAIL' : v < base[k] ? 'lower' : 'same']);
console.log(rows.map(r => r.join('\t')).join('\n'));
console.log('info', JSON.stringify(info));
const bad = rows.filter(r => r[3] == 'FAIL');
if (bad.length) { console.log(`\n${bad.length} metric(s) rose above the baseline. Bring them down; never raise the baseline.`); process.exit(1) }
if (rows.some(r => r[3] == 'lower')) console.log('\nSome metrics dropped: run with --ratchet to lock them in.');
