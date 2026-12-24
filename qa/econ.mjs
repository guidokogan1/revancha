import { bundle } from '../tools/bundle.mjs';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const runs = +(process.env.RUNS || 3);
const maxMatches = +(process.env.MATCHES || 160);
const policy = process.env.POLICY || 'sensible';

const hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
const source = bundle();
if (!source.includes(hook)) throw new Error('prototype boot line changed; update the econ hook');
const work = mkdtempSync(join(tmpdir(), 'revancha-econ-'));
const page = join(work, 'index.html');
writeFileSync(page, source.replace(hook, `${hook}window.__t={get S(){return S},ST,AVG,PRICE,RPAY,DEM,simulate,matchOpts,doSwap,wageBill,swapTarget,demandOf,seedCost,closeSheet};`));

const browser = await chromium.launch({ args: ['--disable-3d-apis'] });
const all = [];

for (let run = 0; run < runs; run++) {
  const tab = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  tab.on('pageerror', e => errors.push(e.message));
  await tab.goto('file://' + page);
  await tab.waitForTimeout(400);
  await tab.click('#onbSkip');
  await tab.waitForTimeout(200);
  const log = [];
  const spend = { players: 0, grass: 0, stadium: 0, events: 0 };

  const clearSheets = async () => {
    for (let i = 0; i < 12; i++) {
      const state = await tab.evaluate(pol => {
        const cere = document.querySelector('#cere');
        if (cere.classList.contains('on')) { document.querySelector('#cereGo').click(); return 'cere' }
        const sh = document.querySelector('#sheet');
        if (!sh.classList.contains('on')) return 'none';
        const opts = [...sh.querySelectorAll('[data-o]')];
        if (opts.length) {
          const S = window.__t.S, from = sh.querySelector('.cfrom')?.textContent || '';
          const live = opts.filter(b => !b.disabled);
          if (!live.length) { window.__stuck = (window.__stuck || []).concat(from + ' ' + sh.textContent.slice(0, 120)); window.__t.closeSheet(); return 'stuck:' + from + ':' + window.__t.S.money }
          let pick = live[live.length - 1];
          if (pol !== 'tight' && /Representante|Preparador|Municipalidad/.test(from) && !live[0].disabled) pick = live[0];
          if (pol === 'loans' && /Banco/.test(from)) pick = live[0];
          const before = S.money;
          pick.click();
          return 'ev:' + from + ':' + (before - window.__t.S.money);
        }
        const x = sh.querySelector('[data-close]') || sh.querySelector('button.b2') || sh.querySelector('button');
        if (x) { x.click(); return 'sheet' }
        sh.classList.remove('on');
        return 'sheet';
      }, policy);
      if (state === 'none') return;
      if (state.startsWith('ev:')) { const v = +state.split(':').pop(); if (v > 0) spend.events += v }
      await tab.waitForTimeout(60);
    }
  };

  const manage = async () => {
    await tab.evaluate(() => { location.hash = '#novedades' });
    await tab.waitForTimeout(120);
    await clearSheets();
    await tab.evaluate(() => { if (!window.__t.S.sp) { const b = document.querySelector('[data-sp="0"]'); b && b.click() } });
    await clearSheets();

    spend.players -= await tab.evaluate(() => { const t = window.__t, S = t.S; let got = 0; while (S.youth.length >= 5) { let w = 0; S.youth.forEach((q, j) => { if (q.o < S.youth[w].o) w = j }); const v = Math.round(t.PRICE(S.youth[w]) * .5); got += v; S.money += v; S.youth.splice(w, 1) } return got });
    await tab.evaluate(() => { location.hash = '#mercado' });
    await tab.waitForTimeout(120);
    await clearSheets();
    const bought = await tab.evaluate(() => {
      const t = window.__t, S = t.S;
      let paid = 0;
      for (let k = 0; k < 4; k++) {
        const rows = [...document.querySelectorAll('#mkT tbody tr')].filter(r => r.querySelector('.up'));
        if (!rows.length || S.youth.length >= 8) break;
        const price = r => +r.querySelector('.pr').firstChild.textContent.replace(/\D/g, '');
        const reserve = t.RPAY[S.car.d] * 2 + t.wageBill() * 6;
        const row = rows.filter(r => price(r) <= S.money - reserve).sort((a, b) => +b.querySelector('.ov').textContent - +a.querySelector('.ov').textContent)[0];
        if (!row) break;
        const before = S.money;
        (row.querySelector('.who[data-i]') || row).click();
        const buy = document.querySelector('#mkBuy');
        if (!buy || buy.disabled) break;
        buy.click();
        paid += before - S.money;
        t.doSwap(S.youth.length - 1);
      }
      return paid;
    });
    spend.players += bought;
    await clearSheets();

    await tab.evaluate(() => { location.hash = '#estadios' });
    await tab.waitForTimeout(150);
    await clearSheets();
    const built = await tab.evaluate(() => {
      const t = window.__t, S = t.S, out = { grass: 0, stadium: 0 };
      const thumb = i => document.querySelector(`#strip .thumb[data-i="${i}"]`);
      const next = t.ST[S.st + 1];
      if (next && S.money - next.cost >= t.RPAY[S.car.d] * 3 && t.demandOf(S.grass, S.fans) > t.ST[S.st].cap * .9) {
        thumb(S.st + 1).click();
        const b = document.querySelector('#build');
        if (b && !b.hidden && !b.disabled) { const m0 = S.money; b.click(); out.stadium = m0 - S.money }
      }
      thumb(S.st).click();
      const st = t.ST[S.st], sb = document.querySelector('#seed');
      if (S.grass < st.maxG * .6 && sb && !sb.disabled && S.money > t.seedCost() * 3) { const m0 = S.money; sb.click(); out.grass = m0 - S.money }
      return out;
    });
    spend.grass += built.grass;
    spend.stadium += built.stadium;
  };

  for (let n = 0; n < maxMatches; n++) {
    await manage();
    await tab.evaluate(() => { location.hash = '#jugar' });
    await tab.waitForTimeout(150);
    await clearSheets();
    const pre = await tab.evaluate(() => { const S = window.__t.S; return { money: S.money, d: S.car.d } });
    await tab.evaluate(() => window.__t.simulate(window.__t.matchOpts()));
    await tab.waitForTimeout(120);
    const row = await tab.evaluate(pre => {
      const t = window.__t, S = t.S;
      const xi = Math.round(S.squad.reduce((a, p) => a + p.o, 0) / S.squad.length);
      const tbl = (S.lg && S.lg.tbl) || null;
      return { d: pre.d, fx: S.car.fx, money: S.money, earned: S.money - pre.money, st: S.st, xi, avg: Math.round(t.AVG(pre.d)), gate: S.lastGate || 0, debt: S.debt ? S.debt.n : 0, grass: Math.round(S.grass * 100), fans: Math.round(S.fans * 100), endText: (document.querySelector('#endbox h2') || {}).textContent || '' };
    }, pre);
    log.push(row);
    await tab.evaluate(() => { const c = document.querySelector('#cere'); if (c.classList.contains('on')) document.querySelector('#cereGo').click() });
    await clearSheets();
    const nb = await tab.$('#next') || await tab.$('#back');
    if (nb) await nb.click().catch(() => {});
    await tab.waitForTimeout(80);
    await clearSheets();
    if (row.d >= 9 && /ampe/i.test(row.endText)) break;
  }
  const stuck = await tab.evaluate(() => window.__stuck || []);
  all.push({ run, log, spend, errors: errors.slice(0, 5), stuck: stuck.slice(0, 3) });
  await tab.close();
}
await browser.close();

const fmt = v => '$' + Math.round(v).toLocaleString('es-AR');
const lines = ['# Economy run', '', `Policy: ${policy}. ${runs} careers, up to ${maxMatches} simulated matches each, the same choices a sensible player makes: sponsor on, buy upgrades leaving two result pays in hand, reseed under 60% grass, move up when the next stadium is paid with three result pays to spare and the crowd is outgrowing it.`, ''];
for (const r of all) {
  const L = r.log, last = L[L.length - 1];
  lines.push(`## Career ${r.run + 1}`, '', `${L.length} matches, reached division ${last.d + 1} of 10, stadium ${last.st + 1} of 6, ended with ${fmt(last.money)}. Spent ${fmt(r.spend.players)} on players, ${fmt(r.spend.grass)} on grass, ${fmt(r.spend.stadium)} on stadiums, ${fmt(r.spend.events)} on events.`, '');
  lines.push('| Div | Block | Money at end | Earned per match | Gate per match | Stadium | XI vs div avg | Grass | Fans |', '|---|---|---|---|---|---|---|---|---|');
  const by = [];
  L.forEach((x, k) => { (by[k / 10 | 0] = by[k / 10 | 0] || []).push(x) });
  by.forEach((xs) => { const d = xs[0].d;
    const e = xs.reduce((a, x) => a + x.earned, 0) / xs.length, g = xs.reduce((a, x) => a + x.gate, 0) / xs.length, z = xs[xs.length - 1];
    lines.push(`| ${d + 1} | ${L.indexOf(xs[0]) + 1}-${L.indexOf(xs[xs.length - 1]) + 1} | ${fmt(z.money)} | ${fmt(e)} | ${fmt(g)} | ${z.st + 1} | ${z.xi} vs ${z.avg} | ${z.grass}% | ${z.fans}% |`);
  });
  if (r.errors.length) lines.push('', 'Page errors: ' + r.errors.join(' · '));
  if (r.stuck.length) lines.push('', 'Sheets with every choice disabled: ' + r.stuck.join(' · '));
  lines.push('');
}
writeFileSync(join(here, 'econ-report.md'), lines.join('\n'));
console.log(lines.join('\n'));
