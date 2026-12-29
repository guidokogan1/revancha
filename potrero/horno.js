import * as T from 'three';
import { LOOK, hecho, horneado } from './figura.js';

let hands = null, count = 0; const waits = new Map(), going = new Map();
const hire = () => {
  if (hands) return hands; hands = []; const text = document.querySelector('#taller'); if (!text || !window.Worker) return hands;
  try { const url = URL.createObjectURL(new Blob([text.textContent], { type: 'text/javascript' })), many = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); for (let i = 0; i < many; i++) { const one = new Worker(url); one.jobs = 0; one.onmessage = ({ data }) => { one.jobs--; const done = waits.get(data.id); waits.delete(data.id); if (done) done(data); }; one.onerror = (e) => { e.preventDefault(); hands = []; waits.forEach((done) => done(null)); waits.clear(); }; hands.push(one); } } catch { hands = []; }
  return hands;
};
export const merged = ({ look, number }) => ({ seed: 11, face: 0, beard: 0, dorsal: number, ...look, beard3: (look.face3 || {}).beard || 0 });
export function hornear(man) {
  const look = merged(man), keeper = !!man.keeper, key = hecho(look, keeper); if (horneado.has(key)) return Promise.resolve(); if (going.has(key)) return going.get(key);
  const [hand] = [...hire()].sort((a, b) => a.jobs - b.jobs); if (!hand) return Promise.resolve(); const id = count++; hand.jobs++;
  const job = new Promise((done) => { waits.set(id, done); hand.postMessage({ id, look: JSON.parse(JSON.stringify(look)), keeper, pixel: LOOK.pixel }); }).then((data) => { going.delete(key); if (!data) return; const shape = new T.BufferGeometry(); Object.entries(data.parts).forEach(([name, [array, size]]) => shape.setAttribute(name, new T.BufferAttribute(array, size))); shape.setIndex(new T.BufferAttribute(data.order, 1)); shape.userData = data.userData; horneado.set(key, shape); });
  going.set(key, job); return job;
}
