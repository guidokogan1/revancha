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
      if (roll < 0.4 && match.canAim(p)) return match.playShotAt(32 + (Math.random() + Math.random() + Math.random() - 1.5) * 9, 0.1 + Math.random() * 2.1, Math.random() * 0.8);
      if (roll < 0.7 && !p.set) return match.playRun(p.x + (Math.random() - 0.3) * 24, p.y + (Math.random() - 0.5) * 24);
      return match.playPass(mates[(Math.random() * mates.length) | 0]);
    }
    if (match.canAim(p) && goalDistance < 21 && Math.abs(p.y - 32) < 14) return match.playShotAt(32 + (p.y < 32 ? 3.8 : -3.8) + (Math.random() + Math.random() - 1) * 3.6, 0.6 + (Math.random() + Math.random() - 0.6) * 1.1, 0.3 + Math.random() * 0.5);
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
    match.playShotAt = (y, z, pow) => { shots++; open = { at: real }; match.playShot(y, z, { pow, bend: 0 }); };
    let shots = 0, decisions = 0, real = 0, longest = 0, still = 0, stuck = 0, rivalShots = 0;
    match.o.onPlay = (what) => { if (what == 'power') specials++; };
    let specials = 0, lines = 0, picks = 0, guards = 0, reads = 0;
    match.o.onTell = (text) => { if (text) lines++; };
    const shoot = match.shoot.bind(match);
    match.shoot = (p, ...rest) => { if (p.t === 1 && !p.wind) rivalShots++; shoot(p, ...rest); };
    while (!match.over && real < 900) {
      real += frame;
      if (match.deciding) { decisions++; longest = Math.max(longest, match.steps); real += thinking; choose(match, skill); if (match.deciding) { match.playPass(match.team(0).find((q) => !q.gk && q !== match.ctrl)); } }
      if (match.guard && match.guard.real > (skill === 'random' ? 0.5 : 1.4)) { const { picks: list, will } = match.guard, right = skill !== 'random' && Math.random() < 0.8; match.guardPick(right ? will : list[(Math.random() * list.length) | 0]); guards++; if (match.verdict.right) reads++; }
      if (match.mode === 'def') {
        if (match.parry && match.parry.pick == null && match.parry.real > (skill === 'random' ? 1 : 0.7)) { const { parry } = match, right = skill !== 'random' && Math.random() < 0.8; parry.hand = { y: right ? parry.y : 26 + Math.random() * 12, h: right ? parry.h : 1 + Math.random() * 3 }; parry.moved = true; match.parryPick(); picks++; }
      }
      const time = match.time;
      match.step(frame);
      if (open && (match.deciding || real - open.at > 6)) { if (!match.deciding) silent++; open = null; }
      still = match.time === time && !match.deciding && match.pause <= 0 && match.cele <= 0 ? still + frame : 0;
      if (still > 6) { stuck++; break; }
    }
    return { gf: match.score[0], ga: match.score[1], atk: match.plays.atk, def: match.plays.def, shots, rivalShots, decisions, real, longest, stuck, lines, silent, picks, guards, reads, specials, all: decisions + picks + guards };
  };

  const average = (list, key) => list.reduce((sum, item) => sum + item[key], 0) / list.length;
  const summarise = (skill, division, rounds = 1) => {
    const list = Array.from({ length: matches * rounds }, () => play(skill, division));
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
  const strike = (aim, z) => {
    let goals = 0;
    for (let n = 0; n < 500; n++) {
      const match = new Match(document.createElement('canvas'), { st: ST[1], grass: 0.7, crowd: 0.5, home: homeTeam(), away: cpuRival(0, n % 5), len: 120, scheme: 'jug' });
      match.pause = 0;
      match.ps.forEach((p, i) => { if (!p.gk) { p.x = 30; p.y = 5 + i * 5; } });
      const shooter = match.ps.find((p) => p.t === 0 && p.r === 'DEL');
      shooter.x = 84; shooter.y = 32;
      Object.assign(match.ball, { owner: shooter, x: 84.6, y: 32, z: 0 });
      match.startPlay('atk'); match.decide(shooter); match.playShot(aim, z);
      for (let k = 0; k < 200 && !match.score[0] && match.mode === 'atk'; k++) match.step(frame);
      goals += match.score[0];
    }
    return goals / 500;
  };
  const strikes = { lowMiddle: strike(32, 0.3), highMiddle: strike(32, 1.7), lowCorner: strike(27.2, 0.5), highCorner: strike(27.2, 1.6), edge: strike(26.1, 2.4) };
  return { strikes, sensible: summarise('sensible', 0, 3), random: summarise('random', 0, 3), harder: summarise('sensible', 2, 6), challenges };
}, { matches });
await browser.close();

const checks = [];
const check = (name, ok, detail) => checks.push({ name, ok, detail });
const s = report.sensible, r = report.random;
const between = (value, low, high) => value >= low && value <= high;
check('a match has between 6 and 12 key plays', between(s.atk + s.def, 6, 12), `${s.atk} attacking, ${s.def} defending`);
check('a match does not tire: 12 to 28 choices, and an attack takes about five', between(s.all, 12, 28) && s.decisions / s.atk <= 5.4, `${s.all} choices (${s.decisions} with the ball, ${s.guards} marking, ${s.picks} saving), ${(s.decisions / s.atk).toFixed(1)} per attack, longest ${s.longest}`);
check('a match takes a minute and a half to two and a half with 1.6 s of thinking', between(s.real, 80, 150), `${Math.round(s.real)} s`);
check('sensible choices score 2 to 4.2 goals against the weakest rival', between(s.gf, 2, 4.2), `${s.gf} for, ${s.ga} against`);
check('shooting without aiming scores clearly less', r.gf < s.gf * 0.7, `${r.gf} vs ${s.gf}`);
const { strikes } = report;
check('a firm shot to the corner goes in from 16 m and one down the middle is saved', strikes.highCorner > 0.8 && strikes.lowCorner > 0.8 && strikes.lowMiddle < 0.15 && strikes.highMiddle < 0.25, JSON.stringify(strikes));
check('a stronger rival leaves you a smaller margin', report.harder.gf - report.harder.ga < s.gf - s.ga, `${(report.harder.gf - report.harder.ga).toFixed(2)} vs ${(s.gf - s.ga).toFixed(2)} goals of difference`);
check('the rival attacks enough to defend and to save', s.guards >= 1 && s.picks >= 0.75 && report.harder.ga >= 0.15, `${s.guards} to mark, ${s.picks} to save, ${report.harder.ga} goals against from a stronger one`);
check('every shot ends with its result on screen', s.silent + r.silent === 0, `${s.silent} silent of ${s.shots}, random ${r.silent} of ${r.shots}`);
check('a match gives one to three special shots', between(s.specials, 0.8, 3), `${s.specials}`);
check('no match gets stuck', s.stuck + r.stuck + report.harder.stuck === 0 && report.challenges.every((c) => !c.stuck), JSON.stringify(report.challenges.map((c) => c.stuck)));
check('every challenge can be scored in', report.challenges.every((c) => c.scored > 1), report.challenges.map((c) => `${c.id} ${c.scored}/60`).join(', '));
check('the simulated stretches are told', between(s.lines, 3, 12), `${s.lines} lines per match`);
check('no page errors', !errors.length, errors.join(' | '));
console.log(JSON.stringify(report, null, 1));
console.log(checks.map((c) => `- ${c.ok ? 'pass' : 'FAIL'} · ${c.name} (${c.detail})`).join('\n'));
process.exit(checks.every((c) => c.ok) ? 0 : 1);
