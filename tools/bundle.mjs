import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = name => readFileSync(join(root, 'src', name), 'utf8');

const styles = () => src('styles.css').replace(/url\((fonts\/[\w-]+\.woff2)\)/g, (_, file) => `url(data:font/woff2;base64,${readFileSync(join(root, 'src', file)).toString('base64')})`);

const toy = (name) => join(root, 'muneco', name);
const PIECES = { 'players.js': 'juego/jugadores.js', 'figure.js': 'figura.js', 'stadium.js': 'juego/estadio.js', 'pitch.js': 'juego/piso.js', 'places.js': 'juego/lugares.js', 'cinema.js': 'juego/lente.js', 'fans.js': 'juego/nada.js', 'town.js': 'juego/nada.js', 'matter.js': 'juego/nada.js' };
const swap = { name: 'toy', setup(b) { b.onResolve({ filter: /\/(players|figure|stadium|pitch|places|cinema|fans|town|matter)\.js$/ }, ({ path, importer }) => { const name = path.split('/').pop(), base = ['players.js', 'cinema.js'].includes(name) && importer.includes('/muneco/'); return base || importer.includes('/mundos/') ? undefined : { path: toy(PIECES[name]) }; }); } };
const engine = (await build({ entryPoints: [join(root, 'src/gfx/index.js')], bundle: true, minify: true, format: 'iife', globalName: 'GFX3D', target: 'es2021', write: false, legalComments: 'none', plugins: [swap] })).outputFiles[0].text.replaceAll('</script', '<\\/script');

const sounds = () => `window.SOUNDS=${JSON.stringify(Object.fromEntries(readdirSync(join(root, 'src/sound')).filter((file) => file.endsWith('.mp3')).map((file) => [file.slice(0, -4), readFileSync(join(root, 'src/sound', file)).toString('base64')])))};`;

export const bundle = () => {
  const html = src('index.html');
  const css = '<link rel="stylesheet" href="styles.css">';
  const js = '<script src="lpc.js"></script>\n<script src="icons.js"></script>\n<script src="game.js"></script>';
  if (!html.includes(css) || !html.includes(js)) throw new Error('src/index.html lost its stylesheet or script tags');
  return html.replace(css, () => `<style>\n${styles()}</style>`).replace(js, () => `<script>\n${engine}</script>\n<script>\n${sounds()}\n${src('lpc.js')}${src('icons.js')}${src('game.js')}</script>`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(join(root, 'dist', 'index.html'), bundle());
  console.log('dist/index.html');
}
