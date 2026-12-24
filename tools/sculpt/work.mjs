import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { mesh } from './sdf.mjs';
import { headField, headPaint, browField, FACES } from './head.mjs';
import { HAIR, beardField } from './hair.mjs';
import { PARTS } from './body.mjs';

const BOX = { head: [[-0.6, -0.5, -0.65], [0.6, 1.2, 0.75]], brow: [[-0.4, 0.6, 0.12], [0.4, 0.8, 0.62]], beard: [[-0.6, -0.25, -0.3], [0.6, 0.65, 0.7]], hair: [[-0.8, -0.45, -0.85], [0.8, 1.6, 0.75]] };
const jobs = {
  head: (i) => { const out = mesh(headField(FACES[i]), ...BOX.head, 0.0125), paint = headPaint(FACES[i]); out.tint = new Float32Array(out.position.length / 3 * 2); for (let k = 0; k < out.position.length / 3; k++) out.tint.set(paint(out.position[k * 3], out.position[k * 3 + 1], out.position[k * 3 + 2]), k * 2); return out; },
  brow: (i) => mesh(browField(FACES[i]), ...BOX.brow, 0.01),
  beard: (i) => mesh(beardField(FACES[i], 'full'), ...BOX.beard, 0.013),
  tache: (i) => mesh(beardField(FACES[i], 'tache'), ...BOX.beard, 0.01),
  part: (name) => PARTS[name](),
  hair: (name) => mesh(HAIR[name](), ...BOX.hair, 0.0145),
};
if (!isMainThread) parentPort.on('message', ([id, kind, arg]) => { const out = jobs[kind](arg); parentPort.postMessage([id, out]); });
export const run = (list, file = fileURLToPath(import.meta.url), size = 4) => new Promise((done) => {
  const out = []; let next = 0, left = list.length;
  for (let w = 0; w < Math.min(size, list.length); w++) {
    const worker = new Worker(file), feed = () => { if (next < list.length) worker.postMessage([next, ...list[next++]]); else worker.terminate(); };
    worker.on('message', ([id, result]) => { out[id] = result; feed(); if (!--left) done(out); });
    worker.on('error', (error) => { console.error(error); process.exit(1); });
    feed();
  }
});
