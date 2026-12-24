import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pack = process.argv[2];
if (!pack) throw new Error('usage: node tools/icons.mjs <unpacked @phosphor-icons/core folder>');

const FROM = {
  play: 'play', pause: 'pause', close: 'x', gear: 'gear-six', coins: 'coins', sim: 'fast-forward', defend: 'shield', balance: 'scales', attack: 'sword',
  trophy: 'trophy', table: 'ranking', road: 'ladder', list: 'rows', sprout: 'plant', ticket: 'ticket', fans: 'users-three', speed: 'lightning', pass: 'sneaker-move', shot: 'crosshair',
  send: 'paper-plane-tilt', soundOn: 'speaker-high', soundOff: 'speaker-slash', buzzOn: 'vibrate', buzzOff: 'device-mobile', stick: 'joystick', tap: 'hand-tap', keys: 'keyboard',
  run: 'person-simple-run', walk: 'person-simple-walk', trash: 'trash', mail: 'envelope-simple', tag: 'tag', sign: 'pen-nib', check: 'check', help: 'question', exit: 'sign-out',
  home: 'house', away: 'airplane-tilt', shirt: 't-shirt', ball: 'soccer-ball', kid: 'user-plus', shop: 'storefront', friend: 'handshake', streak: 'fire', again: 'arrow-counter-clockwise',
  swap: 'arrows-left-right', next: 'caret-right', seat: 'seat', clock: 'clock-countdown', corner: 'flag-pennant', rise: 'trend-up', target: 'target', medal: 'medal', wallet: 'wallet', heart: 'heartbeat', bank: 'bank',
  boss: 'briefcase', board: 'clipboard-text', scout: 'binoculars', horn: 'megaphone', medic: 'first-aid-kit', press: 'newspaper', gym: 'barbell', city: 'buildings', star: 'star',
};
const OWN = {
  stadium: 'M128 44C70 44 22 66 22 98v60c0 32 48 54 106 54s106-22 106-54V98c0-32-48-54-106-54Zm0 24c46 0 78 15 78 30s-32 30-78 30-78-15-78-30 32-30 78-30ZM62 146a16 16 0 0 1 20-8v44c-12-3-20-9-20-15Zm44-4h44v44h-44Zm68-4a16 16 0 0 1 20 8v21c0 6-8 12-20 15Z',
  field: 'M56 28h144a20 20 0 0 1 20 20v160a20 20 0 0 1-20 20H56a20 20 0 0 1-20-20V48a20 20 0 0 1 20-20Zm0 18v32h30V46Zm48 0v32h48V46Zm66 0v32h30V46ZM56 96v23h35a38 38 0 0 1 74 0h35V96Zm0 41v23h144v-23h-35a38 38 0 0 1-74 0Zm0 41v32h30v-32Zm48 0v32h48v-32Zm66 0v32h30v-32Z',
};

const BOLD = new Set(['x', 'arrow-counter-clockwise', 'trend-up']);
const read = name => [...readFileSync(join(pack, BOLD.has(name) ? `assets/bold/${name}-bold.svg` : `assets/fill/${name}-fill.svg`), 'utf8').matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join('');
const all = { ...Object.fromEntries(Object.entries(FROM).map(([key, name]) => [key, read(name)])), ...OWN };
writeFileSync(join(root, 'src/icons.js'), `const ICONS={\n${Object.entries(all).map(([key, d]) => `${key}:'${d}'`).join(',\n')}};\n`);
console.log(Object.keys(all).length, 'icons');
