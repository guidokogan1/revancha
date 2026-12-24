import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = name => readFileSync(join(root, 'src', name), 'utf8');

const styles = () => src('styles.css').replace(/url\((fonts\/[\w-]+\.woff2)\)/g, (_, file) => `url(data:font/woff2;base64,${readFileSync(join(root, 'src', file)).toString('base64')})`);

const engine = () => buildSync({ entryPoints: [join(root, 'src/gfx/index.js')], bundle: true, minify: true, format: 'iife', globalName: 'GFX3D', target: 'es2021', write: false, legalComments: 'none' }).outputFiles[0].text.replaceAll('</script', '<\\/script');

export const bundle = () => {
  const html = src('index.html');
  const css = '<link rel="stylesheet" href="styles.css">';
  const js = '<script src="lpc.js"></script>\n<script src="icons.js"></script>\n<script src="game.js"></script>';
  if (!html.includes(css) || !html.includes(js)) throw new Error('src/index.html lost its stylesheet or script tags');
  return html.replace(css, () => `<style>\n${styles()}</style>`).replace(js, () => `<script>\n${engine()}</script>\n<script>\n${src('lpc.js')}${src('icons.js')}${src('game.js')}</script>`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(join(root, 'dist', 'index.html'), bundle());
  console.log('dist/index.html');
}
