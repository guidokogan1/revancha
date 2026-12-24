import { MeshoptSimplifier } from 'meshoptimizer';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { serialize, deserialize } from 'node:v8';
import { join as path, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { FACES, headField } from './head.mjs';
import { HAIR } from './hair.mjs';
import { PARTS, WEIGHTS, whole } from './body.mjs';
import { run } from './work.mjs';
import { clamp } from './sdf.mjs';

const here = dirname(fileURLToPath(import.meta.url)), read = (name) => readFileSync(path(here, name), 'utf8');
const BONES = ['hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'];
const PAIRED = ['sleeve', 'cuff', 'hem', 'arm', 'glove', 'thigh', 'sock', 'band', 'boot', 'sole', 'laces'];
const BUDGET = {
  head: [7600, 2400], brow: [640, 130], beard: [2600, 520], tache: [500, 90], hair: [8200, 2400], shirt: [7000, 1700], sleeve: [2400, 640], collar: [700, 130], cuff: [420, 90], shorts: [3600, 950], hem: [420, 90],
  arm: [4200, 900], glove: [2600, 640], thigh: [1000, 240], sock: [1300, 240], band: [420, 90], boot: [1500, 300], sole: [1100, 190], laces: [620, 80],
};
await MeshoptSimplifier.ready;

const parts = Object.keys(PARTS), names = Object.keys(HAIR);
const jobs = [...FACES.flatMap((_, i) => [['head', i], ['brow', i], ['beard', i], ['tache', i]]), ...names.map((name) => ['hair', name]), ...parts.map((name) => ['part', name])];
const store = path(tmpdir(), 'revancha-sculpt');
mkdirSync(store, { recursive: true });
const source = { sdf: read('sdf.mjs'), head: read('head.mjs'), hair: read('hair.mjs'), eyes: read('../../src/gfx/eyes.js').split('const n =')[0], body: read('body.mjs'), work: read('work.mjs') };
const needs = { head: ['head', 'eyes'], brow: ['head', 'eyes'], beard: ['head', 'hair', 'eyes'], tache: ['head', 'hair', 'eyes'], hair: ['head', 'hair', 'eyes'], part: ['body'] };
const spot = (job) => path(store, createHash('sha1').update(JSON.stringify(job) + source.sdf + source.work + needs[job[0]].map((name) => source[name]).join('')).digest('hex'));
const missing = jobs.filter((job) => !existsSync(spot(job)));
const made = missing.length ? await run(missing) : [];
missing.forEach((job, i) => writeFileSync(spot(job), serialize(made[i])));
const raw = jobs.map((job) => deserialize(readFileSync(spot(job))));

function simplify(shape, count) {
  const extra = shape.tint ? 5 : 3, total = shape.position.length / 3, attributes = new Float32Array(total * extra);
  for (let i = 0; i < total; i++) { attributes.set(shape.normal.subarray(i * 3, i * 3 + 3), i * extra); if (shape.tint) attributes.set(shape.tint.subarray(i * 2, i * 2 + 2), i * extra + 3); }
  const [index] = MeshoptSimplifier.simplifyWithAttributes(shape.index, shape.position, 3, attributes, extra, shape.tint ? [0.28, 0.28, 0.28, 0.6, 0.15] : [0.28, 0.28, 0.28], null, Math.min(Math.round(count) * 3, shape.index.length), 0.4, ['Prune']);
  const seen = new Map(), order = [];
  const next = Array.from(index, (at) => { if (!seen.has(at)) { seen.set(at, order.length); order.push(at); } return seen.get(at); });
  const pick = (from, size) => { const out = new Float32Array(order.length * size); order.forEach((at, i) => out.set(from.subarray(at * size, at * size + size), i * size)); return out; };
  return { position: pick(shape.position, 3), normal: pick(shape.normal, 3), tint: shape.tint && pick(shape.tint, 2), index: next };
}
const HEAD = 3.27, shadeOf = (field, p, n, lift) => {
  let dark = 0;
  [0.03, 0.08, 0.17].forEach((step, i) => { dark += clamp((step - field(p[0] + n[0] * step, p[1] + n[1] * step + lift, p[2] + n[2] * step)) / step, 0, 1) * [0.42, 0.34, 0.24][i]; });
  return clamp(1 - dark, 0, 1);
};

const chunks = [];
let size = 0;
const put = (array) => { const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength), at = size; chunks.push(bytes); size += bytes.length; if (size % 4) { const pad = 4 - (size % 4); chunks.push(Buffer.alloc(pad)); size += pad; } return at; };
const pack = (shape, kind, occlusion, lift) => {
  const count = shape.position.length / 3, position = new Int16Array(count * 3), other = new Int8Array(count * 4), extra = new Uint8Array(count * 4), bones = kind ? new Uint8Array(count * 4) : null;
  for (let i = 0; i < count; i++) {
    const p = [...shape.position.subarray(i * 3, i * 3 + 3)], n = [...shape.normal.subarray(i * 3, i * 3 + 3)];
    p.forEach((v, k) => { position[i * 3 + k] = Math.round(v * 8000); });
    n.forEach((v, k) => { other[i * 4 + k] = Math.round(v * 127); });
    extra[i * 4] = Math.round(shadeOf(occlusion, p, n, lift) * 255);
    if (shape.tint) { extra[i * 4 + 1] = shape.tint[i * 2] * 255; extra[i * 4 + 2] = shape.tint[i * 2 + 1] * 255; }
    if (bones) { const list = WEIGHTS[kind](...p, p[0] >= 0 ? 'L' : 'R'); bones[i * 4] = BONES.indexOf(list[0][0]); bones[i * 4 + 1] = list[1] ? BONES.indexOf(list[1][0]) : 0; bones[i * 4 + 2] = Math.round(list[0][1] * 255); bones[i * 4 + 3] = list[2] ? BONES.indexOf(list[2][0]) + 1 : 0; extra[i * 4 + 3] = list[1] ? Math.round(list[1][1] * 255) : 0; }
  }
  return [count, shape.index.length, put(position), put(other), put(extra), bones ? put(bones) : -1, put(new Uint16Array(shape.index))];
};
const table = { bones: BONES, scale: 8000, head: HEAD, faces: FACES.map((f) => f.wide), mouths: FACES.map((f) => [f.mouth, f.smile, f.lips]), pairs: PAIRED, hair: {}, parts: {}, heads: [] };
let k = 0;
const body = (x, y, z) => whole(x, y, z);
FACES.forEach((f) => {
  const field = headField(f), entry = {};
  const near = (x, y, z) => Math.min(field(x, y, z), y < 0.1 ? whole(x, y + HEAD, z) : 9);
  ['head', 'brow', 'beard', 'tache'].forEach((kind) => { const shape = raw[k++]; entry[kind] = BUDGET[kind].map((count) => pack(simplify(shape, count), kind == 'head' ? 'head' : null, kind == 'head' ? near : field, 0)); });
  table.heads.push(entry);
});
const skull = headField(FACES[0]);
names.forEach((name) => { const shape = raw[k++]; table.hair[name] = BUDGET.hair.map((count) => pack(simplify(shape, name == 'long' || name == 'curls' ? count * 1.25 : count), null, (x, y, z) => skull(x, y, z), 0)); });
parts.forEach((name) => { const shape = raw[k++]; table.parts[name] = BUDGET[name].map((count) => pack(simplify(shape, count), name, body, 0)); });
const data = Buffer.concat(chunks);
writeFileSync(path(here, '../../src/gfx/bodies.js'), `export const TABLE = ${JSON.stringify(table)};\nexport const DATA = '${data.toString('base64')}';\n`);
console.log(`${missing.length} shapes sculpted, ${(data.length / 1024).toFixed(0)} KB, weights sum up to three bones`);
