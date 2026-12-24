import { bundle } from '../tools/bundle.mjs';
import { createRequire } from 'node:module';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const source = bundle();
const hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
if (!source.includes(hook)) throw new Error('prototype boot line changed; update the QA hook');
const page = join(mkdtempSync(join(tmpdir(), 'revancha-plays-')), 'index.html');
writeFileSync(page, source.replace(hook, `${hook}window.__qa={Match,ST,homeTeam,cpuRival,W,PLAY,CH,chOpts};`));

const matches = Number(process.argv[2] || 24);
const browser = await chromium.launch({ args: ['--disable-3d-apis'] });
const tab = await browser.newPage();
const errors = [];
tab.on('pageerror', (error) => errors.push(error.message));
await tab.goto('file://' + page);
await tab.waitForFunction(() => window.__qa);

const report = await tab.evaluate(({ matches }) => {
  const { Match, ST, homeTeam, cpuRival, W, PLAY, CH, chOpts } = window.__qa;
  const hyp = Math.hypot;
  const frame = 1 / 60;
  const thinking = 1.6;

  const choose = (match, skill) => {
    const p = match.ctrl;
    const goalDistance = hyp(W - p.x, 32 - p.y);
    const mates = match.team(0).filter((q) => !q.gk && q !== p);
    if (skill === 'random') {
      const roll = Math.random();
      if (roll < 0.4 && match.canAim(p)) return match.playShotAt(25 + Math.random() * 14, 0.3 + Math.random() * 0.7);
      if (roll < 0.7 && !p.set) return match.playRun(p.x + (Math.random() - 0.3) * 24, p.y + (Math.random() - 0.5) * 24);
      return match.playPass(mates[(Math.random() * mates.length) | 0]);
    }
    if (match.canAim(p) && goalDistance < 21 && Math.abs(p.y - 32) < 14) return match.playShotAt(32 + (p.y < 32 ? 3.3 : -3.3), 0.6 + Math.random() * 0.25);
    const options = mates.map((q) => ({ q, value: 1 - match.laneRisk(p, q) * 1.6 + (q.x - p.x) * 0.03 + (hyp(W - q.x, 32 - q.y) < 20 ? 0.4 : 0) })).sort((a, b) => b.value - a.value);
    const rivals = match.team(1).filter((q) => !q.gk);
    const ahead = Math.min(99, ...rivals.filter((q) => q.x > p.x - 1).map((q) => hyp(q.x - p.x, q.y - p.y)));
    if (!p.set && ahead > 7) return match.playRun(p.x + 12, p.y + (32 - p.y) * 0.4);
    return match.playPass(options[0].q);
  };

  const play = (skill, division, options) => {
    const match = new Match(document.createElement('canvas'), Object.assign({ st: ST[1], grass: 0.7, crowd: 0.5, home: homeTeam(), away: cpuRival(division, 2), len: 120, scheme: 'jug' }, options, { scheme: 'jug' }));
    let open = null; let silent = 0;
    const settle = () => { if (open) { open = null; } };
    match.o.onSay = settle; match.o.onGoal = settle;
    match.playShotAt = (y, pow) => { shots++; open = { at: real }; match.playShot(y, pow); };
    let shots = 0, decisions = 0, real = 0, slides = 0, won = 0, windowTime = 0, defTime = 0, react = 0, still = 0, stuck = 0, rivalShots = 0;
    let lines = 0, squeeze = 0, picks = 0;
    match.o.onTell = () => { lines++; };
    const shoot = match.shoot.bind(match);
    match.shoot = (p, ...rest) => { if (p.t === 1 && !p.wind) rivalShots++; shoot(p, ...rest); };
    while (!match.over && real < 900) {
      real += frame;
      if (match.deciding) { decisions++; real += thinking; choose(match, skill); if (match.deciding) { match.playPass(match.team(0).find((q) => !q.gk && q !== match.ctrl)); } }
      if (match.mode === 'def') {
        defTime += frame;
        if (match.win) { windowTime += frame; react += frame; } else react = 0;
        const go = skill === 'random' ? Math.random() < 0.01 : react > 0.28 && match.win;
        if (match.parry && match.parry.pick == null && match.parry.real > (skill === 'random' ? 1 : 0.7)) { match.parryPick(skill !== 'random' && Math.random() < 0.8 ? match.parry.y : 28 + Math.random() * 8); picks++; }
        if (go) { const before = match.slider; match.slideTap(); if (match.slider && match.slider !== before) slides++; }
      }
      const run = match.ctrl && match.ctrl.run;
      if (run && run.tight) { squeeze += frame; if (squeeze > 0.35 && skill !== 'random') match.brake(); } else squeeze = 0;
      const mode = match.mode;
      const time = match.time;
      match.step(frame);
      if (open && (match.deciding || real - open.at > 6)) { if (!match.deciding) silent++; open = null; }
      still = match.time === time && !match.deciding && match.pause <= 0 && match.cele <= 0 ? still + frame : 0;
      if (still > 6) { stuck++; break; }
      if (mode === 'def' && match.mode === 'atk') won++;
    }
    return { gf: match.score[0], ga: match.score[1], atk: match.plays.atk, def: match.plays.def, shots, rivalShots, decisions, real, slides, won, windowShare: windowTime / (defTime || 1), stuck, lines, silent, picks };
  };

  const average = (list, key) => list.reduce((sum, item) => sum + item[key], 0) / list.length;
  const summarise = (skill, division) => {
    const list = Array.from({ length: matches }, () => play(skill, division));
    const out = {};
    Object.keys(list[0]).forEach((key) => { out[key] = +average(list, key).toFixed(2); });
    out.wins = list.filter((item) => item.gf > item.ga).length;
    out.draws = list.filter((item) => item.gf === item.ga).length;
    return out;
  };
  const challenges = CH.map((c) => {
    const list = Array.from({ length: 60 }, () => play('sensible', 1, chOpts(c)));
    return { id: c.id, scored: list.filter((item) => item.gf > (c.score ? c.score[0] : 0)).length, stuck: list.filter((item) => item.stuck).length };
  });
  const strike = (aim, pow) => {
    let goals = 0;
    for (let n = 0; n < 200; n++) {
      const match = new Match(document.createElement('canvas'), { st: ST[1], grass: 0.7, crowd: 0.5, home: homeTeam(), away: cpuRival(0, n % 5), len: 120, scheme: 'jug' });
      match.pause = 0;
      match.ps.forEach((p, i) => { if (!p.gk) { p.x = 30; p.y = 5 + i * 5; } });
      const shooter = match.ps.find((p) => p.t === 0 && p.r === 'DEL');
      shooter.x = 84; shooter.y = 32;
      Object.assign(match.ball, { owner: shooter, x: 84.6, y: 32, z: 0 });
      match.startPlay('atk'); match.decide(shooter); match.playShot(aim, pow);
      for (let k = 0; k < 200 && !match.score[0] && match.mode === 'atk'; k++) match.step(frame);
      goals += match.score[0];
    }
    return goals / 200;
  };
  const strikes = { softMiddle: strike(32, 0.25), hardMiddle: strike(32, 0.8), softCorner: strike(28.6, 0.25), hardCorner: strike(28.6, 0.8), wildCorner: strike(28.6, 1) };
  return { strikes, sensible: summarise('sensible', 0), random: summarise('random', 0), harder: summarise('sensible', 2), challenges };
}, { matches });
await browser.close();

const checks = [];
const check = (name, ok, detail) => checks.push({ name, ok, detail });
const s = report.sensible, r = report.random;
const between = (value, low, high) => value >= low && value <= high;
check('a match has between 6 and 13 separate key plays', between(s.atk + s.def - s.won, 6, 13), `${s.atk} attacking, ${s.won} of them counters, ${s.def} defending`);
check('a match takes two to four minutes with 1.6 s of thinking', between(s.real, 100, 240), `${Math.round(s.real)} s`);
check('sensible choices score 1.5 to 4.5 goals', between(s.gf, 1.5, 4.5), `${s.gf} for, ${s.ga} against`);
check('random choices score less than half as much', r.gf < s.gf * 0.5, `${r.gf} vs ${s.gf}`);
const { strikes } = report;
check('a hard shot to the corner scores most, and a soft one down the middle is easy to save', strikes.hardCorner > 0.5 && strikes.softMiddle < 0.35 && strikes.hardCorner > strikes.hardMiddle * 1.4 && strikes.hardCorner > strikes.softCorner * 1.15 && strikes.wildCorner < strikes.hardCorner + 0.05, JSON.stringify(strikes));
check('a defence gives at least one chance to slide, and the window is not always open', s.slides / s.def >= 1 && s.windowShare < 0.6, `${(s.slides / s.def).toFixed(1)} chances per defence, open ${Math.round(s.windowShare * 100)}% of the time`);
check('a well timed slide wins the ball at least four times in ten', s.won / (s.slides || 1) >= 0.4, `${s.won} won of ${s.slides} slides per match`);
check('a stronger rival wins more', report.harder.wins <= s.wins, `${report.harder.wins} vs ${s.wins} wins of ${matches}`);
check('every shot ends with its result on screen', s.silent + r.silent === 0, `${s.silent} silent of ${s.shots}, random ${r.silent} of ${r.shots}`);
check('no match gets stuck', s.stuck + r.stuck + report.harder.stuck === 0 && report.challenges.every((c) => !c.stuck), JSON.stringify(report.challenges.map((c) => c.stuck)));
check('every challenge can be scored in', report.challenges.every((c) => c.scored > 1), report.challenges.map((c) => `${c.id} ${c.scored}/60`).join(', '));
check('the simulated stretches are told', s.lines >= 8, `${s.lines} lines per match`);
check('no page errors', !errors.length, errors.join(' | '));
console.log(JSON.stringify(report, null, 1));
console.log(checks.map((c) => `- ${c.ok ? 'pass' : 'FAIL'} · ${c.name} (${c.detail})`).join('\n'));
process.exit(checks.every((c) => c.ok) ? 0 : 1);
