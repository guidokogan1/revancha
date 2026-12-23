import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = name => readFileSync(join(root, 'src', name), 'utf8');

export const bundle = () => {
  const html = src('index.html');
  const css = '<link rel="stylesheet" href="styles.css">';
  const js = '<script src="lpc.js"></script>\n<script src="game.js"></script>';
  if (!html.includes(css) || !html.includes(js)) throw new Error('src/index.html lost its stylesheet or script tags');
  return html.replace(css, () => `<style>\n${src('styles.css')}</style>`).replace(js, () => `<script>\n${src('lpc.js')}${src('game.js')}</script>`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(join(root, 'dist', 'index.html'), bundle());
  console.log('dist/index.html');
}
