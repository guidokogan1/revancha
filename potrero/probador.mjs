import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const here = (n) => new URL(n, import.meta.url).pathname, read = (n) => readFileSync(here(n), 'utf8');
const swap = { name: 'swap', setup(b) { b.onResolve({ filter: /\/figure\.js$/ }, () => ({ path: here('figura.js') })); b.onResolve({ filter: /\/matter\.js$/ }, () => ({ path: here('nada.js') })); } };
await build({ entryPoints: [here('probador.js')], bundle: true, minify: true, target: 'es2021', format: 'iife', outfile: here('probador.out.js'), plugins: [swap], logLevel: 'error', legalComments: 'none' });
const page = read('probador.html').replace('<link rel="stylesheet" href="letra.css">', () => `<style>${read('letra.css')}</style>`).replace('<script src="probador.out.js"></script>', () => `<script>${read('probador.out.js').replaceAll('</script', '<\\/script')}</script>`);
writeFileSync(here('../dist/nueve.html'), page); console.log(Math.round(page.length / 1024), 'KB');
