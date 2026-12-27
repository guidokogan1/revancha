import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const [source, tone, relief, out] = process.argv.slice(2);
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);
const raw = readFileSync(`${source}.bin`), plan = JSON.parse(readFileSync(`${source}.json`, 'utf8'));
const read = ([at, count, kind]) => new { f4: Float32Array, i4: Int32Array }[kind](raw.buffer.slice(raw.byteOffset + at, raw.byteOffset + at + count * 4));
const chunks = [];
let length = 0;
const store = [];
const keep = (array, stride = 4) => {
  const plain = new Uint8Array(array.buffer, array.byteOffset, array.byteLength), size = stride || 2, count = plain.length / size;
  const bytes = count ? stride ? MeshoptEncoder.encodeVertexBufferLevel(plain, count, stride, 3, 1) : MeshoptEncoder.encodeIndexBuffer(plain, count, 2) : new Uint8Array(0);
  store.push([length, bytes.length, count, stride]);
  chunks.push(Buffer.from(bytes));
  length += bytes.length;
  return store.length - 1;
};
const SCALE = 6500;

const slim = (index, place, goal, error) => goal >= index.length ? index : MeshoptSimplifier.simplify(index, place, 3, Math.max(3, Math.floor(goal / 3) * 3), error, [])[0];
const strands = (index, along, place, share, wide) => {
  const roots = [], owner = new Map();
  const find = (v) => { while (roots[v] !== v) v = roots[v] = roots[roots[v]]; return v; };
  for (let i = 0; i < place.length / 3; i++) roots.push(i);
  for (let i = 0; i < index.length; i += 3) { roots[find(index[i + 1])] = find(index[i]); roots[find(index[i + 2])] = find(index[i]); }
  for (let i = 0; i < roots.length; i++) if (along[i * 2 + 1] > 0.4) owner.set(find(i), (owner.get(find(i)) ?? 0) + 1);
  const ids = [...owner.keys()], picked = new Set(ids.filter((_, i) => Math.floor(i * share) !== Math.floor((i - 1) * share)));
  return [index.filter((v) => { const root = find(v); return !owner.has(root) || picked.has(root); }), wide];
};

function levels(index, place, goals, hair) {
  const out = [index];
  goals.forEach(([share, error, some]) => { const from = hair && some ? strands(index, hair, place, some)[0] : out[out.length - 1]; out.push(slim(Uint32Array.from(from), place, Math.round(index.length * share), error)); });
  return out;
}

function order(list, count) {
  const to = new Int32Array(count).fill(-1), from = [], counts = [];
  [...list].reverse().forEach((index) => { for (const v of index) if (to[v] < 0) { to[v] = from.length; from.push(v); } counts.unshift(from.length); });
  return { from, counts, index: list.map((one) => Uint16Array.from(one, (v) => to[v])) };
}

const pick = (array, from, size) => { const some = new Float32Array(from.length * size); from.forEach((v, i) => { for (let k = 0; k < size; k++) some[i * size + k] = array[v * size + k]; }); return some; };
const shell = (from, place, normal, dark) => {
  const at = pick(place, from, 3), n = pick(normal, from, 3), light = pick(dark, from, 1);
  return [keep(Int16Array.from({ length: from.length * 4 }, (_, i) => i % 4 == 3 ? 0 : Math.round(at[(i >> 2) * 3 + i % 4] * SCALE)), 8), keep(Int8Array.from({ length: from.length * 4 }, (_, i) => i % 4 == 3 ? Math.round(light[i >> 2] * 254) - 127 : Math.round(n[(i >> 2) * 3 + i % 4] * 127)))];
};
const skins = (from, weights) => {
  const some = pick(weights, from, 13), ids = new Uint8Array(from.length * 4), shares = new Uint8Array(from.length * 4);
  from.forEach((_, i) => {
    const best = [...some.subarray(i * 13, i * 13 + 13)].map((w, b) => [w, b]).sort((a, b) => b[0] - a[0]).slice(0, 4), total = best.reduce((sum, [w]) => sum + w, 0) || 1;
    best.forEach(([w, b], k) => { ids[i * 4 + k] = w > 0 ? b : 0; shares[i * 4 + k] = Math.round((w / total) * 255); });
    shares[i * 4] += 255 - shares[i * 4] - shares[i * 4 + 1] - shares[i * 4 + 2] - shares[i * 4 + 3];
  });
  return [keep(ids), keep(shares)];
};
const surface = (from, uv, extra) => [uv ? keep(Uint16Array.from(pick(uv, from, 2), (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535))) : -1, keep(((some) => Uint8Array.from({ length: from.length * 4 }, (_, i) => i % 4 > 1 ? 0 : Math.round(Math.min(1, Math.max(0, some[(i >> 2) * 2 + i % 4])) * 255)))(pick(extra, from, 2)))];
const lists = (index) => index.map((one) => [keep(one, 0), one.length]);

const GOALS = { shirt: [[0.55, 0.004], [0.22, 0.02], [0.07, 0.1]], shorts: [[0.55, 0.004], [0.2, 0.02], [0.07, 0.12]], arms: [[0.3, 0.01], [0.12, 0.04], [0.04, 0.2]], forearms: [[0.6, 0.01], [0.3, 0.04], [0.1, 0.2]], chest: [[1, 0.01], [0.5, 0.1], [0.2, 0.3]], knees: [[0.6, 0.01], [0.3, 0.04], [0.12, 0.2]], socks: [[0.5, 0.01], [0.2, 0.04], [0.07, 0.2]], glove: [[0.3, 0.01], [0.13, 0.04], [0.04, 0.2]], boots: [[0.4, 0.01], [0.15, 0.05], [0.05, 0.2]], soles: [[0.4, 0.02], [0.14, 0.1], [0.05, 0.3]], trimmings: [[0.3, 0.03], [0.08, 0.2], [0.01, 0.5]], head: [[0.55, 0.004], [0.2, 0.015], [0.05, 0.1]], brow: [[0.6, 0.01], [0.3, 0.06], [0.1, 0.3]], teethUp: [[0.12, 0.05], [0.03, 0.2], [0.004, 1]], teethLow: [[0.12, 0.05], [0.03, 0.2], [0.004, 1]], gumsUp: [[0.1, 0.05], [0.02, 0.3], [0.004, 1]], gumsLow: [[0.1, 0.05], [0.02, 0.3], [0.004, 1]], tongue: [[0.2, 0.05], [0.06, 0.3], [0.01, 1]], beard: [[0.45, 0.05], [0.16, 0.2, 0.6], [0.02, 1, 0.1]], tache: [[0.45, 0.05], [0.16, 0.2, 0.6], [0.02, 1, 0.1]], hair: [[0.6, 0.02, 0.6], [0.24, 0.2, 0.3], [0.05, 1, 0.1]], eye: [[0.7, 0.01], [0.35, 0.05], [0.1, 0.4]] };
const TOP = { trimmings: 0.6, beard: 0.45, tache: 0.6 }, LOOSE = /teeth|gums/;

const table = { scale: SCALE, bones: plan.bones, ways: plan.ways, joint: plan.joint, moods: plan.moods, pieces: {}, hair: {}, faces: [], eye: null, spots: 0 };
const moodRows = [];
for (const [name, piece] of Object.entries(plan.pieces)) {
  const facial = !!piece.moods, first = facial ? plan.faces[0].pieces[name] : piece, place = read(first.at), extra = read(piece.extra);
  let index = Uint32Array.from(read(piece.index));
  if (TOP[name]) index = slim(index, place, index.length * TOP[name], 0.02);
  const steps = LOOSE.test(name) ? [index, index, new Uint32Array(0), new Uint32Array(0)] : null;
  const { from, counts, index: chosen } = order(steps || levels(index, place, GOALS[name] || GOALS.knees, /beard|tache/.test(name) ? extra : null), place.length / 3);
  const entry = { region: Uint8Array.from(from, (v) => read(piece.region)[v]), counts, index: lists(chosen), skin: skins(from, read(piece.weights)), surface: surface(from, /beard|tache|brow|teeth|gums|tongue/.test(name) ? null : read(piece.uv), extra) };
  entry.region = new Set(entry.region).size == 1 ? entry.region[0] : -1 - keep(Uint8Array.from({ length: from.length * 4 }, (_, i) => i % 4 ? 0 : entry.region[i >> 2]));
  if (facial) {
    entry.spot = table.spots;
    table.spots += from.length;
    moodRows.push(plan.moods.map((mood) => [pick(read(piece.moods[mood].at), from, 3), pick(read(piece.moods[mood].normal), from, 3)]));
    plan.faces.forEach((face, i) => { table.faces[i] ||= { pieces: {}, eyes: face.eyes.map(({ center, r }) => [...center, r]), marks: face.marks, wide: face.wide, tall: face.tall }; const { at, normal, dark } = face.pieces[name]; table.faces[i].pieces[name] = shell(from, read(at), read(normal), read(dark)); });
  } else entry.shell = shell(from, place, read(piece.normal), read(piece.dark));
  table.pieces[name] = entry;
  console.log(name, counts.join(' '), chosen.map((one) => one.length / 3).join(' '));
}
table.moodScale = plan.moods.map((_, m) => Math.max(...moodRows.map((piece) => piece[m][0].reduce((top, v) => Math.max(top, Math.abs(v)), 0))) || 1);
table.deltas = plan.moods.map((_, m) => [0, 1].map((kind) => {
  const row = new Uint8Array(table.spots * 4).fill(128);
  let cursor = 0;
  moodRows.forEach((piece) => piece[m][kind].forEach((v) => { row[cursor + (cursor / 3 | 0)] = Math.min(255, Math.max(0, Math.round((v / (kind ? 1.6 : table.moodScale[m])) * 127) + 128)); cursor++; }));
  return keep(row);
}));

for (const [name, piece] of Object.entries(plan.hair)) {
  const place = read(piece.at), extra = read(piece.extra), whole = Uint32Array.from(read(piece.index)), index = slim(whole, place, Math.min(whole.length, name == 'fade' ? 1e9 : 9000 * 3), 0.05);
  const { from, counts, index: chosen } = order(levels(index, place, GOALS.hair, extra), place.length / 3);
  table.hair[name] = { counts, index: lists(chosen), shell: shell(from, place, read(piece.normal), read(piece.dark)), surface: surface(from, null, extra) };
  console.log(name, counts.join(' '), chosen.map((one) => one.length / 3).join(' '));
}
{
  const { at, index, center, r } = plan.faces[0].eyes[0], place = read(at).map((v, i) => (v - center[i % 3]) / r), { from, counts, index: chosen } = order(levels(Uint32Array.from(read(index)), place, GOALS.eye), place.length / 3);
  table.eye = { counts, index: lists(chosen), at: keep(((some) => Int16Array.from({ length: from.length * 4 }, (_, i) => i % 4 == 3 ? 0 : Math.round(some[(i >> 2) * 3 + i % 4] * 16000)))(pick(place, from, 3)), 8) };
}
table.store = store;
writeFileSync(out, `export const TABLE = ${JSON.stringify(table)};\nexport const ATLAS = [${[tone, relief].map((file) => `'data:image/webp;base64,${readFileSync(file).toString('base64')}'`)}];\nexport const DATA = '${Buffer.concat(chunks).toString('base64')}';\n`);
console.log((length / 1024).toFixed(0), 'KB raw', table.spots, 'spots');
