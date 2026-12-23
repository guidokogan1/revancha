import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [,, src, snapDir, outFile] = process.argv;
const doc = readFileSync(src, 'utf8');
const s0 = doc.indexOf('<style>') + 7, s1 = doc.indexOf('</style>');
const css = doc.slice(s0, s1);
const rest = doc.slice(0, s0) + doc.slice(s1);

const skipWs = i => { for (;;) { while (i < css.length && /\s/.test(css[i])) i++; if (css.startsWith('/*', i)) { i = css.indexOf('*/', i) + 2; continue } return i } };
const matchBrace = i => { let d = 0, q = null; for (; i < css.length; i++) { const c = css[i]; if (q) { if (c == '\\') i++; else if (c == q) q = null; continue } if (c == '"' || c == "'") q = c; else if (c == '{') d++; else if (c == '}') { d--; if (!d) return i } } throw new Error('unbalanced') };
const parseList = (i, end, path) => { const out = []; let k = 0; for (;;) { i = skipWs(i); if (i >= end) return out; const ob = css.indexOf('{', i); const cb = matchBrace(ob); const head = css.slice(i, ob).trim(); if (/^@(media|supports)/.test(head)) out.push({ kind: 'group', head, start: i, end: cb + 1, path: [...path, k], kids: parseList(ob + 1, cb, [...path, k]) }); else if (head.startsWith('@')) out.push({ kind: 'opaque', head, start: i, end: cb + 1, path: [...path, k] }); else out.push({ kind: 'style', head, start: i, end: cb + 1, bodyStart: ob + 1, bodyEnd: cb, path: [...path, k] }); k++; i = cb + 1 } };
const tree = parseList(0, css.length, []);
const leaves = []; const walk = l => l.forEach(r => r.kind == 'group' ? walk(r.kids) : leaves.push(r)); walk(tree);
const splitDecls = (a, b) => { const out = []; let i = a, st = a, q = null, p = 0; for (; i <= b; i++) { const c = css[i]; if (i == b || (!q && !p && c == ';')) { const t = css.slice(st, i); if (t.trim()) out.push({ start: st, end: i == b ? b : i + 1, text: t.trim() }); st = i + 1; continue } if (q) { if (c == '\\') i++; else if (c == q) q = null } else if (c == '"' || c == "'") q = c; else if (c == '(') p++; else if (c == ')') p-- } return out };
leaves.filter(r => r.kind == 'style').forEach(r => r.decls = splitDecls(r.bodyStart, r.bodyEnd));
const code = rest.replace(/<style>[\s\S]*?<\/style>/g, '');

const snaps = readdirSync(snapDir).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(snapDir + '/' + f, 'utf8')));
const browser = await chromium.launch();
const groups = {};
snaps.forEach(sn => { const key = `${sn.w}x${sn.h}${sn.touch ? 't' : ''}`; (groups[key] ||= []).push(sn) });
const pages = [];
const setup = (c) => {
  const frames = [...document.querySelectorAll('iframe')].map(f => f.contentDocument);
  const strip = sel => sel.replace(/::?(before|after|placeholder|selection|-webkit-[\w-]+|marker|backdrop)\b(\([^)]*\))?/g, '');
  const dyn = /:(hover|focus|focus-visible|focus-within|active|checked|target|visited|link)\b/;
  const fp = (d, els) => els.map(e => { const v = d.defaultView; const one = s => { let o = ''; for (let i = 0; i < s.length; i++) o += s[i] + ':' + s.getPropertyValue(s[i]) + ';'; return o }; const b = v.getComputedStyle(e, '::before'), f = v.getComputedStyle(e, '::after'); return one(v.getComputedStyle(e)) + '|' + (b.content != 'none' ? one(b) : 'x') + '|' + (f.content != 'none' ? one(f) : 'x') }).join('#');
  frames.forEach(d => { d.getElementById('__css').textContent = c });
  const ruleAt = (d, path) => { let list = d.getElementById('__css').sheet.cssRules, r; for (const k of path) { r = list[k]; list = r.cssRules } return r };
  window.__p = {
    test(path, cssText) { const out = []; for (const d of frames) { const r = ruleAt(d, path); if (!r || !r.selectorText || dyn.test(r.selectorText)) return 'dyn'; let e; try { e = [...d.querySelectorAll(r.selectorText.split(',').map(strip).map(x => x.trim() || '*').join(','))] } catch { return 'dyn' } if (!e.length) { out.push('none'); continue } const old = r.style.cssText; const a = fp(d, e); r.style.cssText = cssText; const b = fp(d, e); r.style.cssText = old; out.push(a == b ? 'same' : 'diff'); if (a != b) return 'diff' } return out.includes('same') ? 'same' : 'none' },
    set(path, cssText) { frames.forEach(d => { ruleAt(d, path).style.cssText = cssText }) },
    count() { let n = 0; const w = l => [...l].forEach(r => { if (r.cssRules && r.type == 4) w(r.cssRules); else n++ }); w(frames[0].getElementById('__css').sheet.cssRules); return n }
  };
};
for (const [key, list] of Object.entries(groups)) {
  const { w, h, touch } = list[0];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage();
  await p.setContent('<body style="margin:0"></body>');
  for (const sn of list) {
    const html = sn.html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/, '<style id="__css"></style>');
    await p.evaluate(([html, w, h]) => new Promise(res => { const f = document.createElement('iframe'); f.style.cssText = `width:${w}px;height:${h}px;border:0;display:block`; f.onload = res; f.srcdoc = html; document.body.appendChild(f) }), [html, w, h]);
  }
  await p.evaluate(setup, css);
  pages.push(p);
}
const cnt = await pages[0].evaluate(() => __p.count());
if (cnt != leaves.length) throw new Error(`parser ${leaves.length} vs cssom ${cnt}`);
const all = async (fn, ...a) => Promise.all(pages.map(p => p.evaluate(fn, a)));
const verdict = async (path, text) => { const rs = await all(([p, t]) => __p.test(p, t), path, text); if (rs.includes('dyn')) return 'dyn'; if (rs.includes('diff')) return 'diff'; if (rs.includes('same')) return 'same'; return 'none' };
const dropRules = [], dropDecls = [], unknown = [];
const tokens = sel => [...sel.matchAll(/[.#]([\w-]+)/g)].map(m => m[1]);

for (const r of leaves) {
  if (r.kind != 'style' || /^:root\b/.test(r.head) || /prefers-reduced-motion/.test(r.head)) continue;
  const v = await verdict(r.path, '');
  if (v == 'same') { dropRules.push(r); await all(([p]) => __p.set(p, ''), r.path); r.dropped = true; continue }
  if (v == 'none') { const dead = tokens(r.head).filter(t => !new RegExp('[^\\w-]' + t.replace(/-/g, '\\-') + '(?![\\w-])').test(code)); if (dead.length) { dropRules.push(r); r.dead = dead; await all(([p]) => __p.set(p, ''), r.path); r.dropped = true } else unknown.push(r.head.slice(0, 60)); continue }
  if (v != 'diff') continue;
  let keep = r.decls.slice();
  for (const d of r.decls) {
    const trial = keep.filter(x => x !== d).map(x => x.text).join(';');
    const dv = await verdict(r.path, trial);
    if (dv == 'same') { keep = keep.filter(x => x !== d); dropDecls.push(d); await all(([p, t]) => __p.set(p, t), r.path, trial) }
  }
}
await browser.close();
const cuts = [...dropRules.map(r => [r.start, r.end]), ...dropDecls.filter(d => !dropRules.some(r => d.start >= r.start && d.end <= r.end)).map(d => [d.start, d.end])].sort((a, b) => b[0] - a[0]);
let out = css; for (const [a, b] of cuts) out = out.slice(0, a) + out.slice(b);
out = out.replace(/@media[^{]*\{\s*\}/g, '').replace(/[^{};]+\{\s*\}/g, '').replace(/;\s*\}/g, '}').replace(/\n{2,}/g, '\n');
writeFileSync(outFile, outFile.endsWith('.css') ? out.replace(/^\n+/, '') : doc.slice(0, s0) + out + doc.slice(s1));
console.log(JSON.stringify({ leaves: leaves.length, droppedRules: dropRules.length, deadByName: dropRules.filter(r => r.dead).length, droppedDecls: dropDecls.length, unknownKept: unknown.length, before: css.length, after: out.length }));
writeFileSync(outFile + '.log.json', JSON.stringify({ dead: dropRules.filter(r => r.dead).map(r => [r.head, r.dead]), unknown }, null, 1));
