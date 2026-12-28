import { bundle } from '../tools/bundle.mjs';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { covStart, covStop } from './cov.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const source = bundle();
const hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
const quiet = 'const rollEvent=(force)=>{if(S.ev||';
if (!source.includes(hook) || !source.includes(quiet)) throw new Error('boot or event hook changed');
const work = mkdtempSync(join(tmpdir(), 'revancha-screens-'));
const page = join(work, 'index.html');
writeFileSync(page, source.replace(quiet, 'const rollEvent=(force)=>{if(!force||S.ev||').replace(hook, `${hook}window.__t={get M(){return M},get S(){return S},openMode,startMatch,rollEvent,EVC,save,route};`));
const shots = process.env.SHOTS || '';
const snapDir = process.env.SNAP || '';
if (snapDir) mkdirSync(snapDir, { recursive: true });
let snapN = 0;
if (shots) mkdirSync(shots, { recursive: true });

const audit = () => {
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility != 'hidden' && s.display != 'none' && +s.opacity > 0.05 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth };
  const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className == 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '')) + ' «' + (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '»';
  const parse = c => { const m = c.match(/[\d.]+/g); if (!m) return [0, 0, 0, 0]; const n = m.map(Number); return c.startsWith('color(') ? [n[0] * 255, n[1] * 255, n[2] * 255, ...n.slice(3)] : n };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b) };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage != 'none') return null; const c = parse(s.backgroundColor); if (c.length < 4 || c[3] > .9) return c } return null };
  const top = el => { const r = el.getBoundingClientRect(); const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)); const t = document.elementFromPoint(x, y); return t && (el === t || el.contains(t) || t.contains(el)) };
  const overArt = el => { const r = el.getBoundingClientRect(); return document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).some(e => e.tagName == 'CANVAS' && !e.closest('#world') || e.tagName == 'IMG' || (e.tagName == 'svg' && !el.contains(e))) };
  const out = { overflowX: 0, small: [], wrapped: [], clipped: [], contrast: [], overlap: [], scroll: [] };
  const view = document.querySelector('.view.on');
  if (view && view.scrollHeight > view.clientHeight + 1) out.scroll.push(name(view) + ' ' + view.clientHeight + '/' + view.scrollHeight);
  if (document.scrollingElement.scrollHeight > innerHeight + 1) out.scroll.push('page ' + innerHeight + '/' + document.scrollingElement.scrollHeight);
  document.querySelectorAll('#sheet.on .b1,#onb.on .b1').forEach(b => { if (b.getBoundingClientRect().bottom > innerHeight + 1) out.scroll.push(name(b) + ' below the fold') });
  out.overflowX = Math.max(0, document.scrollingElement.scrollWidth - innerWidth);
  const taps = [...document.querySelectorAll('button,a[href],input,select,[role=button]')].filter(vis).filter(top).filter(el => !el.closest('[aria-hidden=true]'));
  const compact = innerWidth < 700;
  taps.forEach(el => { const r = el.getBoundingClientRect(); if (compact && (r.height < 43.5 || r.width < 43.5)) out.small.push(name(el) + ` ${Math.round(r.width)}×${Math.round(r.height)}`) });
  taps.forEach(el => { if (el.tagName != 'BUTTON' && el.tagName != 'A') return; const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = walker.nextNode())) { const tx = n.textContent.trim(); if (tx.length < 2 || tx.length > 26) continue; const rg = document.createRange(); rg.selectNodeContents(n); const tops = new Set([...rg.getClientRects()].filter(r => r.width > 1).map(r => Math.round(r.top / 4))); if (tops.size > 1) { out.wrapped.push(name(el)); break } } });
  [...document.querySelectorAll('body *')].filter(vis).filter(top).forEach(el => {
    const s = getComputedStyle(el);
    const own = [...el.childNodes].some(n => n.nodeType == 3 && n.textContent.trim());
    if (own && (s.overflow == 'hidden' || s.overflowX == 'hidden') && s.textOverflow != 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.clipped.push(name(el));
    if (own && el.tagName != 'CANVAS' && !overArt(el)) { const rim = parseFloat(s.webkitTextStrokeWidth) >= 3 && parse(s.webkitTextStrokeColor), bg = rim || bgOf(el); if (bg) { const fg = parse(s.color); const a = fg[3] ?? 1; const mix = fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a)); const L1 = lum(mix), L2 = lum(bg); const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700); if (ratio < (big ? 3 : 4.5)) out.contrast.push(name(el) + ' ' + ratio.toFixed(1)) } }
  });
  const flat = !document.querySelector('#match.on');
  const spill = (el, r) => { for (let e = el.parentElement; e; e = e.parentElement) { const s = getComputedStyle(e); if (/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1 && !e.matches('.panel,.box')) return; if (e.matches('.panel,.box,button,a.b1')) { const c = e.getBoundingClientRect(); if (r.right > c.right + 1 || r.left < c.left - 1) out.clipped.push(name(el) + ' outside ' + name(e)); return } } };
  if (flat) [...document.querySelectorAll('body *')].filter(vis).filter(top).forEach(el => {
    if (el.matches('.bdg,.rb>b,.rb>.stars,.tiles b')) return;
    if (el.matches('button')) spill(el, el.getBoundingClientRect());
    [...el.childNodes].filter(n => n.nodeType == 3 && n.textContent.trim()).forEach(n => { if (getComputedStyle(el).textOverflow == 'ellipsis') return; const range = document.createRange(); range.selectNodeContents(n); spill(el, range.getBoundingClientRect()) });
  });
  const cut = el => { const r = el.getBoundingClientRect(), box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; for (let e = el.parentElement; e; e = e.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowY)) { const c = e.getBoundingClientRect(); box.top = Math.max(box.top, c.top); box.bottom = Math.min(box.bottom, c.bottom) } return box };
  const rects = taps.map(el => [el, cut(el)]);
  rects.forEach(([a, ra], i) => rects.slice(i + 1).forEach(([b, rb]) => { if (a.contains(b) || b.contains(a)) return; const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top); if (w > 4 && h > 4) out.overlap.push(name(a) + ' ⟂ ' + name(b)) }));
  return out;
};

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const report = [];
const sizes = process.env.SIZES ? JSON.parse(process.env.SIZES) : [[320, 640], [390, 844], [844, 390], [1440, 900]];
await Promise.all(sizes.map(async ([w, h]) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900 });
  const tab = await ctx.newPage();
  tab.on('pageerror', e => errors.push(`${w}: ${e.message}`));
  await covStart(tab);
  await tab.goto('file://' + page);
  await tab.waitForTimeout(500);
  const calm = async () => { await tab.evaluate(() => { const sh = document.querySelector('#sheet'); for (let i = 0; i < 5 && sh.classList.contains('on'); i++) { const x = sh.querySelector('[data-close]'); x ? x.click() : sh.classList.remove('on') } }); await tab.waitForTimeout(120) };
  const snap = async label => { await tab.waitForTimeout(shots ? 700 : 250); const r = await tab.evaluate(audit); report.push({ w, label, ...r }); if (shots) await tab.screenshot({ path: join(shots, `${w}-${label}.png`) }); if (snapDir) writeFileSync(join(snapDir, `s${String(snapN++).padStart(3, '0')}.json`), JSON.stringify({ w, h, touch: w < 700, label, html: await tab.evaluate(() => document.documentElement.outerHTML) })) };
  await snap('bienvenida');
  await tab.click('#onbSkip');
  await tab.waitForTimeout(200);
  for (const v of ['menu', 'jugar', 'plantel', 'mercado', 'estadios', 'carrera', 'novedades']) {
    await tab.evaluate(v => { location.hash = '#' + v }, v);
    await tab.waitForTimeout(300);
    await calm();
    await snap(v);
  }
  if (w < 700) { await tab.evaluate(() => { location.hash = '#carrera' }); await calm(); for (const v of ['road', 'cups']) { const tag = await tab.$(`#carTab [data-v="${v}"]`); if (tag) { await tag.click(); await snap('carrera-' + v); } } }
  await tab.evaluate(() => { location.hash = '#plantel' }); await tab.waitForTimeout(250); await calm();
  const lst = w < 700 && await tab.$('#sqView [data-v="l"]');
  if (lst) { await lst.click(); await snap('plantel-lista') }
  const chip = await tab.$('.bchip,[data-p]');
  if (chip) { await tab.evaluate(() => { const c = document.querySelector('.squad2 [data-p]'); c && c.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })) }); }
  for (const k of ['quick', 'ch', 'friend', 'opts']) { await calm(); await tab.evaluate(k => window.__t.openMode(k), k); await snap('hoja-' + k) }
  await calm(); await tab.evaluate(() => window.__t.openMode('drill')); await snap('hoja-entrenar');
  await calm(); await tab.evaluate(() => window.__t.openMode('brief', 'corner')); await snap('hoja-desafio');
  await calm();
  await tab.evaluate(() => { const t = window.__t; for (let i = 0; i < 40 && !(t.S.ev && t.EVC[t.S.ev.k]); i++) { t.S.ev = null; t.rollEvent(true) } t.route() });
  await tab.evaluate(() => { location.hash = '#jugar' }); await tab.waitForTimeout(400);
  await snap('evento');
  await calm(); await tab.evaluate(() => { window.__t.S.ev = null; window.__t.save() });
  await tab.evaluate(() => { location.hash = '#jugar' }); await tab.waitForTimeout(300); await calm();
  await snap('previa');
  await tab.click('#pvPlay').catch(() => {});
  await tab.waitForTimeout(2900);
  await snap('partido');
  await tab.evaluate(() => document.querySelector('#pauseBtn').click()); await snap('pausa'); await tab.evaluate(() => document.querySelector('#resume').click());
  await tab.evaluate(() => { const m = window.__t.M; if (m) { m.score = [2, 1]; m.o.onEnd(m) } });
  await tab.waitForTimeout(400);
  await snap('final');
  await covStop(tab);
  await ctx.close();
}));
report.sort((a, b) => a.w - b.w);
await browser.close();

const sum = k => report.reduce((n, r) => n + (k == 'overflowX' ? (r.overflowX > 0 ? 1 : 0) : r[k].length), 0);
const lines = ['# Screens QA', '', `Sizes ${sizes.map(s => s.join('×')).join(', ')}; ${report.length / sizes.length} states each.`, '', '| Check | Count |', '|---|---|'];
['overflowX', 'small', 'wrapped', 'clipped', 'contrast', 'overlap', 'scroll'].forEach(k => lines.push(`| ${k} | ${sum(k)} |`));
lines.push('', '## Detail', '');
report.forEach(r => { const items = ['small', 'wrapped', 'clipped', 'contrast', 'overlap', 'scroll'].flatMap(k => r[k].map(x => `${k}: ${x}`)); if (r.overflowX) items.unshift(`overflowX: ${r.overflowX}px`); if (items.length) lines.push(`### ${r.w} · ${r.label}`, '', ...[...new Set(items)].map(x => '- ' + x), '') });
if (errors.length) lines.push('## Page errors', '', ...errors.map(e => '- ' + e));
writeFileSync(join(here, 'screens-report.md'), lines.join('\n') + '\n');
console.log(lines.slice(0, 14).join('\n'));
if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(report.map(r => ({ w: r.w, label: r.label, overflowX: r.overflowX, small: r.small.length, wrapped: r.wrapped.length, clipped: r.clipped.length, contrast: r.contrast.length, overlap: r.overlap.length }))));
process.exit(errors.length ? 1 : 0);
