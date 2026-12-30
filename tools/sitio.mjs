import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { bundle } from './bundle.mjs';

const at = (name) => new URL(`../${name}`, import.meta.url), HOME = 'https://bola-futbol.vercel.app';
mkdirSync(at('dist'), { recursive: true });
execFileSync('node', [at('potrero/junta.mjs').pathname], { stdio: 'inherit' });
const head = `<link rel="icon" href="/icono.png" type="image/png"><link rel="apple-touch-icon" href="/icono.png"><link rel="manifest" href="/manifest.webmanifest"><meta property="og:title" content="Bola Fútbol"><meta property="og:description" content="Fútbol de barrio en partidos de un minuto."><meta property="og:image" content="${HOME}/tapa.jpg"><meta property="og:url" content="${HOME}/"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">`;
const page = readFileSync(at('dist/potrero.html'), 'utf8');
if (!page.includes('<title>Bola Fútbol</title>')) throw new Error('the game page lost its title');
writeFileSync(at('dist/index.html'), page.replace('<title>Bola Fútbol</title>', () => `<title>Bola Fútbol</title>${head}`));
writeFileSync(at('dist/clasico.html'), bundle());
readdirSync(at('sitio')).forEach((file) => copyFileSync(at(`sitio/${file}`), at(`dist/${file}`)));
console.log('dist/index.html, dist/clasico.html');
