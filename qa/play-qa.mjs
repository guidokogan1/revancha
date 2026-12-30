import { bundle } from '../tools/bundle.mjs';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const source = bundle();
const hook = 'route();if(!S.onb)showOnb();requestAnimationFrame(loop);';
if (!source.includes(hook)) throw new Error('prototype boot line changed; update the QA hook');
const work = mkdtempSync(join(tmpdir(), 'revancha-qa-'));
const page = join(work, 'index.html');
writeFileSync(page, source.replace(hook, `${hook}window.__qa={Match,ST,homeTeam,rivalOf,cpuRival,W,H,G0,G1,CH,chOpts,WAYS};`));

const matchesPerCase = Number(process.argv[2] || 6);

const TARGETS = {
  goalsPerMatch: [2, 6],
  shotsPerMatch: [8, 24],
  onTargetRate: [0.35, 0.85],
  passCompletion: [0.65, 0.93],
  botPossession: [0.35, 0.68],
  bunchingNearBall: [0, 4],
  stuckBalls: [0, 0],
  autoSwitchesPerMinute: [0, 10],
  restartsPerMatch: [0, 14],
  secondsToFirstShot: [0, 25],
  msPerStep: [0, 0.6],
};

const browser = await chromium.launch({ args: ['--disable-3d-apis'] });
const tab = await browser.newPage();
const errors = [];
tab.on('pageerror', (error) => errors.push(error.message));
await tab.goto('file://' + page);
await tab.waitForFunction(() => window.__qa);

const results = await tab.evaluate(({ matchesPerCase }) => {
  const { Match, ST, homeTeam, rivalOf, cpuRival, W, H, G0, G1, CH, chOpts, WAYS } = window.__qa;
  const hyp = Math.hypot;

  const runMatch = (stadiumIndex, rivalIndex, mentality, botPlays, away) => {
    const canvas = document.createElement('canvas');
    const stadium = ST[stadiumIndex];
    const match = new Match(canvas, { demo: !botPlays, st: stadium, grass: stadium.maxG, crowd: 0.6, home: homeTeam(), away: away || rivalOf(rivalIndex), len: 120 });
    match.ment[0] = mentality;
    const stats = { shots: [0, 0], onTarget: [0, 0], passes: [0, 0], completed: [0, 0], possession: [0, 0], bunching: 0, samples: 0, stuck: 0, switches: 0, restarts: 0, firstShot: null, saves: 0, tackles: 0, tacklesWon: 0, avgX: [0, 0] };
    let pending = null;
    let previousOwner = null;
    let previousCtrl = null;
    let looseStill = 0;
    let botState = { charging: false, releaseAt: 0, tapAt: -1, tackleCooldown: 0 };

    const originalPass = match.pass.bind(match);
    match.pass = (from, to) => { if (from.wind) return originalPass(from, to); stats.passes[from.t]++; pending = { team: from.t, time: match.time }; originalPass(from, to); };
    const originalShoot = match.shoot.bind(match);
    match.shoot = (from, aimY, power) => {
      if (from.wind) return originalShoot(from, aimY, power);
      stats.shots[from.t]++;
      if (stats.firstShot === null) stats.firstShot = match.time;
      originalShoot(from, aimY, power);
      const ball = match.ball;
      const goalX = from.t ? 0 : W;
      const [vx, vy] = from.wind ? from.wind.a : [ball.vx, ball.vy];
      const reachY = ball.y + vy * ((goalX - ball.x) / (vx || 1e-6));
      if (reachY > G0 && reachY < G1) stats.onTarget[from.t]++;
    };
    const originalHeader = match.header.bind(match);
    match.header = (from) => {
      const done = originalHeader(from);
      if (done && match.ball.header) {
        stats.shots[from.t]++;
        if (stats.firstShot === null) stats.firstShot = match.time;
        const ball = match.ball; const goalX = from.t ? 0 : W;
        const reachY = ball.y + ball.vy * ((goalX - ball.x) / (ball.vx || 1e-6));
        if (reachY > G0 && reachY < G1) stats.onTarget[from.t]++;
      }
      return done;
    };
    const originalTackle = match.tackle.bind(match);
    match.tackle = (...args) => { stats.tackles++; const won = originalTackle(...args); if (won) stats.tacklesWon++; return won; };
    match.say = (message) => { if (/atajada|ataj|sacó el arquero/i.test(message)) stats.saves++; };

    const drive = (dt) => {
      const ctrl = match.ctrl;
      const ball = match.ball;
      const input = match.inp;
      if (!ctrl) return;
      botState.tackleCooldown -= dt;
      if (ball.owner === ctrl) {
        const toGoal = hyp(W - ctrl.x, 32 - ctrl.y);
        const opponents = match.team(1).filter((p) => !p.gk);
        let nearest = null; let nearestDistance = 1e9;
        opponents.forEach((p) => { const d = hyp(p.x - ctrl.x, p.y - ctrl.y); if (d < nearestDistance) { nearestDistance = d; nearest = p; } });
        let dx = W - ctrl.x; let dy = 32 - ctrl.y;
        if (nearest && nearestDistance < 6) { dx += (ctrl.x - nearest.x) * 1.5; dy += (ctrl.y - nearest.y) * 2.5; }
        const length = hyp(dx, dy) || 1;
        input.x = dx / length; input.y = dy / length;
        if (botState.charging) {
          botState.aimY ??= 32 + (Math.random() - 0.5) * 11;
          const aimLength = hyp(W + 1 - ctrl.x, botState.aimY - ctrl.y) || 1;
          input.x = (W + 1 - ctrl.x) / aimLength; input.y = (botState.aimY - ctrl.y) / aimLength;
          if (match.time >= botState.releaseAt) { input.down = false; input.release = 1; botState.charging = false; botState.aimY = undefined; }
        } else if (botState.tapAt >= 0) {
          input.down = false; input.release = 1; botState.tapAt = -1;
        } else if (toGoal < 24 && Math.abs(ctrl.y - 32) < 14) {
          input.down = true; input.press = 1; botState.charging = true; botState.releaseAt = match.time + 0.45 + Math.random() * 0.3;
        } else if (nearestDistance < 3.4 && Math.random() < 0.12) {
          input.down = true; input.press = 1; botState.tapAt = match.time;
        }
      } else {
        botState.charging = false;
        const owner = ball.owner;
        const tx = owner ? owner.x + owner.vx * 0.2 : ball.x + ball.vx * 0.3;
        const ty = owner ? owner.y + owner.vy * 0.2 : ball.y + ball.vy * 0.3;
        const dx = tx - ctrl.x; const dy = ty - ctrl.y; const length = hyp(dx, dy) || 1;
        input.x = dx / length; input.y = dy / length;
        if (owner && owner.t === 1 && length < 3 && botState.tackleCooldown <= 0) { input.press = 1; botState.tackleCooldown = 0.9; }
      }
    };

    const dt = 1 / 60;
    const started = performance.now();
    let steps = 0;
    while (!match.over && steps < 60 * 200) {
      if (botPlays) drive(dt);
      match.step(dt);
      steps++;
      if (match.pause > 0 || match.cele > 0) continue;
      const ball = match.ball;
      const owner = ball.owner;
      if (owner !== previousOwner && owner) {
        if (pending && match.time - pending.time < 4) { if (owner.t === pending.team) stats.completed[pending.team]++; pending = null; }
        if (Math.abs(owner.y - 0.6) < 0.01 || Math.abs(owner.y - (H - 0.6)) < 0.01 || (owner.gk && Math.abs(owner.x - (owner.t ? W - 3 : 3)) < 0.01)) stats.restarts++;
      }
      previousOwner = owner;
      if (match.ctrl !== previousCtrl) { if (match.ctrl && match.ctrl !== owner && match.ctrl !== ball.target) stats.switches++; previousCtrl = match.ctrl; }
      const team = owner ? owner.t : ball.last;
      stats.possession[team]++;
      let near = 0;
      match.ps.forEach((p) => { if (!p.gk && hyp(p.x - ball.x, p.y - ball.y) < 8) near++; stats.avgX[p.t] += p.t ? W - p.x : p.x; });
      stats.bunching += near; stats.samples++;
      if (!owner && hyp(ball.vx, ball.vy) < 2) { looseStill += dt; if (looseStill > 2) { stats.stuck++; looseStill = -1e9; } } else looseStill = 0;
      if (!botPlays && match.time > 119.9) break;
    }
    const msPerStep = (performance.now() - started) / steps;
    const minutes = match.time / 60 || 1;
    return {
      stadium: stadium.id, rival: rivalIndex, mentality, botPlays,
      score: match.score.slice(),
      goals: match.score[0] + match.score[1],
      shots: stats.shots[0] + stats.shots[1],
      onTargetRate: (stats.onTarget[0] + stats.onTarget[1]) / Math.max(1, stats.shots[0] + stats.shots[1]),
      passCompletion: (stats.completed[0] + stats.completed[1]) / Math.max(1, stats.passes[0] + stats.passes[1]),
      botPassCompletion: stats.completed[0] / Math.max(1, stats.passes[0]),
      possession0: stats.possession[0] / Math.max(1, stats.possession[0] + stats.possession[1]),
      bunching: stats.bunching / Math.max(1, stats.samples),
      stuck: stats.stuck,
      switchesPerMinute: stats.switches / minutes,
      restarts: stats.restarts,
      firstShot: stats.firstShot ?? 120,
      saves: stats.saves,
      tackleWinRate: stats.tacklesWon / Math.max(1, stats.tackles),
      avgDepth0: stats.avgX[0] / Math.max(1, stats.samples * 5),
      msPerStep,
    };
  };

  const scenarios = () => {
    const out = {};
    const make = () => new Match(document.createElement('canvas'), { st: ST[2], grass: 0.75, crowd: 0.5, home: homeTeam(), away: rivalOf(1), len: 120 });
    const settle = (match) => { while (match.pause > 0) match.step(1 / 60); };

    let match = make(); settle(match);
    const opponentsNearCenter = match.team(1).filter((p) => hyp(p.x - 50, p.y - 32) < 9.5).length;
    out.kickoffSpacing = { ok: opponentsNearCenter === 0, detail: `${opponentsNearCenter} rivals inside 9.5 m at kickoff` };

    let passOk = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const passer = match.ctrl;
      match.inp.x = -1; match.inp.y = 0; match.inp.press = 1; match.inp.down = true; match.step(1 / 60);
      match.inp.down = false; match.inp.release = 1;
      for (let k = 0; k < 120; k++) { match.step(1 / 60); if (match.ball.owner && match.ball.owner !== passer) break; }
      if (match.ball.owner && match.ball.owner.t === 0 && match.ball.owner !== passer) passOk++;
    }
    out.tapPassReachesTeammate = { ok: passOk >= 16, detail: `${passOk}/20 taps reached a teammate` };

    let shotsAtGoal = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const shooter = match.ctrl;
      shooter.x = 80; shooter.y = 32; match.ball.x = 81; match.ball.y = 32;
      match.ps.filter((p) => p.t === 1 && !p.gk).forEach((p) => { p.x = 20; });
      match.inp.x = 1; match.inp.y = 0; match.inp.press = 1; match.inp.down = true;
      for (let k = 0; k < 36; k++) match.step(1 / 60);
      match.inp.down = false; match.inp.release = 1;
      let reached = false;
      match.say = () => { reached = true; };
      for (let k = 0; k < 90 && !reached; k++) { match.step(1 / 60); if (match.cele > 0 || match.ball.x > W - 2 || (match.ball.owner && match.ball.owner.gk)) reached = true; }
      if (reached) shotsAtGoal++;
    }
    out.heldShotReachesGoal = { ok: shotsAtGoal >= 17, detail: `${shotsAtGoal}/20 held shots from 20 m reached the goal line or the keeper` };

    let followsAim = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const kicker = match.ctrl;
      kicker.x = 42; kicker.y = 32; match.ball.x = 43; match.ball.y = 32;
      match.ps.filter((p) => p.t === 1 && !p.gk).forEach((p) => { p.x = 15; });
      const aimUp = i % 2 === 0;
      match.inp.x = 0; match.inp.y = aimUp ? -1 : 1; match.inp.press = 1; match.inp.down = true;
      for (let k = 0; k < 36; k++) match.step(1 / 60);
      match.inp.down = false; match.inp.release = 1;
      const startY = match.ball.y;
      for (let k = 0; k < 30; k++) match.step(1 / 60);
      const moved = match.ball.y - startY;
      if (aimUp ? moved < -3 : moved > 3) followsAim++;
    }
    out.heldKickFollowsAim = { ok: followsAim >= 17, detail: `${followsAim}/20 held kicks aimed sideways in midfield went that way instead of at goal` };

    let attackShots = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const striker = match.ctrl; striker.x = 70; striker.y = i % 2 ? 20 : 44; match.ball.x = 71; match.ball.y = striker.y;
      match.ps.filter((p) => p.t === 1 && !p.gk).forEach((p) => { p.x = 15; });
      let shot = false; const original = match.shoot.bind(match); match.shoot = (...args) => { shot = true; original(...args); };
      match.inp.x = 0; match.inp.y = i % 2 ? -1 : 1; match.inp.press = 1; match.inp.down = true;
      for (let k = 0; k < 40; k++) match.step(1 / 60);
      match.inp.down = false; match.inp.release = 1; match.step(1 / 60);
      if (shot) attackShots++;
    }
    out.holdInTheirHalfShoots = { ok: attackShots >= 19, detail: `${attackShots}/20 holds in the rival half shot at goal even when aimed sideways` };

    let clearances = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const defender = match.ctrl; defender.x = 18; defender.y = 32; match.ball.x = 19; match.ball.y = 32;
      const startX = match.ball.x;
      match.inp.x = 0; match.inp.y = 0; match.inp.press = 1; match.inp.down = true;
      for (let k = 0; k < 40; k++) match.step(1 / 60);
      match.inp.down = false; match.inp.release = 1;
      let peak = 0; for (let k = 0; k < 50; k++) { match.step(1 / 60); peak = Math.max(peak, match.ball.z); }
      if (match.ball.x - startX > 15 && peak > 1.5) clearances++;
    }
    out.holdInOwnHalfClears = { ok: clearances >= 17, detail: `${clearances}/20 holds in the own half sent a high clearance upfield` };

    let lofted = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const kicker = match.ctrl;
      kicker.x = 40; kicker.y = 32; match.ball.x = 41; match.ball.y = 32;
      const mate = match.ps.find((p) => p.t === 0 && !p.gk && p !== kicker);
      mate.x = 40; mate.y = 6;
      match.inp.x = 0; match.inp.y = -1; match.inp.press = 1; match.inp.down = true;
      for (let k = 0; k < 70; k++) match.step(1 / 60);
      match.inp.down = false; match.inp.release = 1;
      let peak = 0;
      for (let k = 0; k < 60; k++) { match.step(1 / 60); peak = Math.max(peak, match.ball.z); }
      if (peak > 2) lofted++;
    }
    out.longHoldLiftsTheBall = { ok: lofted >= 17, detail: `${lofted}/20 long holds sent the ball above 2 m` };

    let switched = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const rival = match.ps.find((p) => p.t === 1 && !p.gk);
      rival.x = 30; rival.y = 20; match.ball.owner = rival; match.ball.x = 31; match.ball.y = 20;
      const far = match.ctrl; far.x = 70; far.y = 50;
      const helper = match.ps.find((p) => p.t === 0 && !p.gk && p !== far); helper.x = 34; helper.y = 22;
      match.inp.press = 1; match.inp.down = true; match.step(1 / 60);
      match.inp.down = false; match.inp.release = 1; match.step(1 / 60);
      if (match.ctrl !== far && hyp(match.ctrl.x - rival.x, match.ctrl.y - rival.y) < hyp(far.x - rival.x, far.y - rival.y)) switched++;
    }
    out.spaceSwitchesWhenDefending = { ok: switched >= 18, detail: `${switched}/20 Space presses far from the carrier switched to a closer teammate` };

    let passButton = 0, passSwitch = 0, shotButton = 0, assisted = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const passer = match.ctrl;
      match.inp.passPress = 1;
      for (let k = 0; k < 120; k++) { match.step(1 / 60); if (match.ball.owner && match.ball.owner !== passer) break; }
      if (match.ball.owner && match.ball.owner.t === 0 && match.ball.owner !== passer) passButton++;

      match = make(); settle(match); match.human(1 / 60);
      const rival = match.ps.find((p) => p.t === 1 && !p.gk);
      rival.x = 30; rival.y = 20; match.ball.owner = rival; match.ball.x = 31; match.ball.y = 20;
      const far = match.ctrl; far.x = 70; far.y = 50;
      match.inp.passPress = 1; match.step(1 / 60);
      if (match.ctrl !== far) passSwitch++;

      match = make(); settle(match); match.human(1 / 60);
      const shooter = match.ctrl; shooter.x = 80; shooter.y = 32; match.ball.x = 80.6; match.ball.y = 32; match.ball.owner = shooter;
      match.team(1).filter((p) => !p.gk).forEach((p) => { p.x = 20; });
      match.inp.press = 1; match.inp.down = true; match.inp.force = 1; match.step(1 / 60);
      match.inp.down = false; match.inp.release = 1;
      for (let k = 0; k < 16; k++) match.step(1 / 60);
      if (match.ball.shot) shotButton++;

      match = make(); match.o.assist = true; settle(match); match.human(1 / 60);
      const carrier = match.ps.find((p) => p.t === 1 && !p.gk);
      carrier.x = 40; carrier.y = 30; match.ball.owner = carrier; match.ball.x = 40.5; match.ball.y = 30;
      const me = match.ctrl; me.x = 55; me.y = 40;
      const before = hyp(me.x - carrier.x, me.y - carrier.y);
      for (let k = 0; k < 45; k++) { carrier.vx = 0; carrier.vy = 0; match.human(1 / 60); match.physics(1 / 60, false); }
      if (match.ctrl === me && hyp(me.x - carrier.x, me.y - carrier.y) < before - 3) assisted++;
    }
    out.passButtonPasses = { ok: passButton >= 16, detail: `${passButton}/20 PASE taps reached a teammate` };
    out.passButtonSwitches = { ok: passSwitch >= 18, detail: `${passSwitch}/20 PASE presses without the ball switched player` };
    out.shotButtonTapShoots = { ok: shotButton >= 18, detail: `${shotButton}/20 quick TIRO taps in the rival half shot instead of passing` };
    out.idleStickMarksTheCarrier = { ok: assisted >= 16, detail: `${assisted}/20 times the player closed on the carrier with the stick released (touch assist)` };

    let heldThrough = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const receiver = match.ctrl; receiver.x = 60; receiver.y = 32;
      match.ps.filter((p) => p.t === 1 && !p.gk).forEach((p) => { p.x = 15; });
      match.ball.owner = null; match.ball.x = 66; match.ball.y = 32; match.ball.vx = -12; match.ball.vy = 0; match.ball.z = 0; match.ball.vz = 0;
      match.inp.x = 1; match.inp.y = 0; match.inp.press = 1; match.inp.down = true;
      let kicked = false; const original = match.kick.bind(match); match.kick = (...args) => { kicked = true; original(...args); };
      for (let k = 0; k < 60; k++) match.step(1 / 60);
      match.inp.down = false; match.inp.release = 1;
      for (let k = 0; k < 3; k++) match.step(1 / 60);
      if (kicked) heldThrough++;
    }
    out.holdBeforeTheBallStillKicks = { ok: heldThrough >= 18, detail: `${heldThrough}/20 holds started before receiving still kicked on release` };

    const depth = (mentality) => {
      const m = new Match(document.createElement('canvas'), { demo: true, st: ST[2], grass: 0.75, crowd: 0.5, home: homeTeam(), away: rivalOf(1), len: 120, rivalMent: 0, homeMent: mentality });
      let sum = 0; let n = 0;
      for (let k = 0; k < 60 * 60; k++) { m.ment[0] = mentality; m.step(1 / 60); if (k % 10 === 0) { m.team(0).forEach((p) => { if (!p.gk) { sum += p.x; n++; } }); } }
      return sum / n;
    };
    const average = (mentality) => { let sum = 0; for (let k = 0; k < 10; k++) sum += depth(mentality); return sum / 10; };
    const defend = average(-1); const attack = average(1);
    out.mentalityChangesShape = { ok: attack - defend > 6, detail: `average team depth ${defend.toFixed(1)} m defending vs ${attack.toFixed(1)} m attacking` };

    const steps = (m, n) => { for (let k = 0; k < n; k++) m.step(1 / 60); };
    const seen = [], gaps = [], flights = [], astray = [];
    const plays = () => new Match(document.createElement('canvas'), { st: ST[2], grass: 0.75, crowd: 0.5, home: homeTeam(), away: rivalOf(1), len: 120, scheme: 'jug' });
    const holdBall = (m, x, y) => {
      m.pause = 0;
      m.ps.filter((p) => p.t === 1 && !p.gk).forEach((p) => { p.x = 20; });
      const f = m.ps.find((p) => p.t === 0 && p.i === 4); f.x = x; f.y = y;
      Object.assign(m.ball, { owner: f, x: x + 0.6, y, z: 0 });
      m.ps.filter((p) => p.t === 1 && !p.gk).forEach((p) => { p.cool = 5; });
      m.startPlay('atk');
      for (let k = 0; k < 60 && !m.deciding; k++) m.step(1 / 60);
      return f;
    };
    let windup = 0, corner = 0, throwIn = 0, header = 0, slide = 0, dive = 0, through = 0, tapPass = 0, keeperPick = 0, keeperRight = 0, unhurried = 0, nods = 0, hugged = 0, feints = 0, counters = 0, received = 0, posts = 0, tipped = 0, bent = 0, skipped = 0, frozen = 0, cancelled = 0, dragAim = 0, dragRun = 0, turned = 0, tapShot = 0, heldFire = 0, fullRun = 0, braked = 0;
    for (let i = 0; i < 20; i++) {
      match = make(); settle(match); match.human(1 / 60);
      const kicker = match.ctrl; match.inp.passPress = 1; match.step(1 / 60);
      const heldAfterOne = match.ball.owner === kicker && kicker.wind;
      steps(match, 12);
      if (heldAfterOne && match.ball.owner !== kicker) windup++;

      match = make(); settle(match);
      const defender = match.ps.find((p) => p.t === 0 && !p.gk);
      Object.assign(match.ball, { owner: null, x: 0.4, y: 18, vx: -20, vy: 0, z: 0, vz: 0, last: 0, target: null, shot: false });
      match.step(1 / 60); match.step(1 / 60);
      if (match.ball.owner && match.ball.owner.t === 1 && match.ball.owner.set === 'corner') corner++;

      match = make(); settle(match);
      Object.assign(match.ball, { owner: null, x: 50, y: 1, vx: 0, vy: -20, z: 0, vz: 0, last: 1, target: null, shot: false });
      match.step(1 / 60); steps(match, 40);
      const thrower = match.ball.owner;
      if (thrower && thrower.t === 0 && thrower.set === 'throw' && match.ball.z > 2) throwIn++;

      match = make(); settle(match);
      match.ps.filter((p) => p.t === 1 && !p.gk).forEach((p) => { p.x = 20; });
      const crosser = match.ps.find((p) => p.t === 0 && p.i === 3); crosser.x = 88; crosser.y = 58;
      const striker = match.ps.find((p) => p.t === 0 && p.i === 4); striker.x = 90; striker.y = 33;
      Object.assign(match.ball, { owner: crosser, x: 88.5, y: 58, z: 0 });
      match.cross(crosser, striker);
      let headed = false;
      for (let k = 0; k < 120 && !headed; k++) { match.step(1 / 60); if (match.ball.header || (match.ps.some((p) => p.act && p.act.k === 'head'))) headed = true; }
      if (headed) header++;

      for (let round = 0; round < 5; round++) {
        match = make(); settle(match); match.human(1 / 60);
        const carrier = match.ps.find((p) => p.t === 1 && !p.gk); carrier.x = 40; carrier.y = 30;
        Object.assign(match.ball, { owner: carrier, x: 40.6, y: 30, z: 0 });
        const me = match.ctrl; me.x = 43.2; me.y = 30; me.cool = 0;
        match.inp.press = 1; match.inp.force = 1; match.inp.down = true; match.step(1 / 60);
        match.inp.down = false; match.inp.release = 1;
        let lost = false; for (let k = 0; k < 40 && !lost; k++) { carrier.vx = carrier.vy = 0; carrier.think = 99; match.step(1 / 60); if (match.ball.owner !== carrier) lost = true; }
        if (lost) slide++;
      }

      match = make(); settle(match);
      match.ps.filter((p) => p.t === 1 && !p.gk).forEach((p) => { p.x = 20; });
      const shooter = match.ps.find((p) => p.t === 0 && p.i === 4); shooter.x = 84; shooter.y = 32;
      Object.assign(match.ball, { owner: null, x: 85, y: 32, z: 0.3, vx: 45, vy: (i % 2 ? 1 : -1) * 9.5, vz: 1, last: 0, shot: true, target: null, lock: shooter, lockT: 0.3 });
      const gk = match.ps.find((p) => p.t === 1 && p.gk);
      let dived = false; for (let k = 0; k < 30 && !dived; k++) { match.step(1 / 60); if (gk.act && gk.act.k === 'dive') dived = true; }
      if (dived) dive++;

      match = make(); settle(match); match.human(1 / 60);
      match.ps.filter((p) => p.t === 1 && !p.gk).forEach((p) => { p.x = 20; });
      const passer = match.ctrl; const runner = match.ps.find((p) => p.t === 0 && p.i === 3);
      runner.x = passer.x + 12; runner.y = passer.y + 3;
      match.inp.x = 1; match.inp.y = 0; match.inp.thru = 1; match.inp.passPress = 1;
      steps(match, 12);
      if (match.ball.target === runner && !match.ball.owner && match.ball.x + match.ball.vx * 1.2 > runner.x + 3) through++;

      {
      const g = plays(); const aimer = holdBall(g, 78, 32);
      const lane = i % 2 ? 34 : 30, wait = (m, count) => { for (let k = 0; k < count; k++) m.step(1 / 60); };
      g.keyDown(W - 1, lane); wait(g, 20); g.keyUp(); wait(g, 90);
      if (g.deciding && g.aim && !g.ball.shot) heldFire++;
      const ends = [[26.8, 0.3], [26.8, 1.9], [37.2, 0.3], [37.2, 1.9], [32, 1]].map(([y, z]) => {
        const m = plays(); const one = holdBall(m, 78, 32); m.ps.forEach((p) => { if (!p.gk && p !== one) { p.x = 30; p.y = 5 + m.ps.indexOf(p) * 4; } });
        m.margin = () => -3; one.vx = one.vy = 0; m.decide(one); m.startAim(); wait(m, 30); Object.assign(m.aim, { y, z }); m.kickNow();
        let last = null; for (let k = 0; k < 200 && m.ball.inGoal < 0; k++) { if (m.ball.shot) last = [m.ball.y, m.ball.z]; m.step(1 / 60); }
        return !!last && m.ball.inGoal === 0 && Math.abs(last[0] - y) < 0.5 && Math.abs(last[1] - z) < 0.4;
      });
      if (ends.every(Boolean)) tapShot++;

      const dg = plays(); const dragger = holdBall(dg, 72, 32);
      dg.keyDown(W - 1, lane); dg.keyMove(80, 32, true); dg.keyUp(); wait(dg, 60);
      const safe = dg.deciding && !dg.aim && !dg.ball.shot && !dragger.run;
      dg.startAim(); wait(dg, 30); const draw = (points) => points.forEach(([x, y], n) => (n ? dg.keyMove(0, 0, true, 3, { x, y }) : dg.keyDown(0, 0, 4, { x, y })));
      const [bx, by] = dg.ballAt(); draw([[bx, by], [bx + 5, by - 12]]); dg.keyUp(); draw([[bx, by - 60], [bx, by]]); dg.keyUp(); wait(dg, 5);
      const kept = dg.deciding && dg.aim && !dg.ball.shot;
      draw([dg.exitAt()]); dg.keyUp(); wait(dg, 5);
      if (safe && kept && dg.deciding && !dg.aim && !dg.ball.shot) dragAim++;

      const far = plays(); const back = holdBall(far, 30, 32);
      far.keyDown(66, 20); far.keyUp(4);
      const rival = far.ps.find((p) => p.t === 1 && !p.gk); rival.stun = 0; rival.cool = 99;
      for (let k = 0; k < 900 && !far.deciding; k++) { rival.x = back.x + 3; rival.y = back.y + 2; rival.cool = 99; far.step(1 / 60); }
      if (far.deciding && far.ctrl === back && hyp(back.x - 66, back.y - 20) < 1.5) fullRun++;

      const st = plays(); const stopper = holdBall(st, 40, 32);
      st.keyDown(70, 32); st.keyUp(4); wait(st, 50); st.keyDown(stopper.x, stopper.y);
      if (st.deciding && st.ctrl === stopper && stopper.x < 60) braked++;

      const sw = plays(); const swerver = holdBall(sw, 40, 32);
      sw.keyDown(70, 32); sw.keyUp(4); wait(sw, 20); sw.ps.forEach((p) => { if (p !== swerver) Object.assign(p, { x: 8, y: 6, vx: 0, vy: 0 }); }); sw.keyDown(58, 48);
      const going = !sw.deciding && swerver.run;
      for (let k = 0; k < 600 && !sw.deciding; k++) { sw.ps.forEach((p) => { if (p !== swerver && p.t === 1) Object.assign(p, { x: 8, y: 6 }); }); sw.step(1 / 60); }
      if (going && sw.ctrl === swerver && hyp(swerver.x - 58, swerver.y - 48) < 1.5) turned++;

      const h = plays(); const own = holdBall(h, 60, 32);
      const mate = h.ps.find((p) => p.t === 0 && !p.gk && p !== own); mate.x = 66; mate.y = 26;
      const time = h.time; for (let k = 0; k < 60; k++) h.step(1 / 60);
      if (h.time === time) frozen++;
      h.keyDown(mate.x, mate.y); h.keyMove(own.x + 1, own.y + 1, true); h.keyUp(); const waited = h.deciding && !h.sel && !own.run;
      h.keyDown(mate.x, mate.y); h.keyUp();
      let reached = false; for (let k = 0; k < 150 && !reached; k++) { h.step(1 / 60); if (h.ball.owner === mate) reached = true; }
      if (waited && reached) tapPass++;

      const r = plays(); const runner2 = holdBall(r, 60, 32);
      r.keyDown(runner2.x, runner2.y); r.keyMove(runner2.x + 12, 28, true); r.keyMove(runner2.x + 1, 32, true); r.keyUp(5);
      if (r.deciding) cancelled++;
      r.keyDown(runner2.x, runner2.y); r.keyMove(runner2.x + 12, 28, true); r.keyUp(5);
      const goalX = runner2.x + 12, sent = r.ball.target || r.ps.find((p) => p.meetT > 0), spotted = !r.deciding && sent && sent.meet && hyp(sent.meet.x - goalX, sent.meet.y - 28) < 1.5;
      for (let k = 0; k < 240 && (!r.ball.owner || r.ball.owner === runner2); k++) r.step(1 / 60);
      if (spotted && r.ball.owner && r.ball.owner.t === 0) dragRun++;

      const joy = plays(); joy.pause = 0;
      const scorer = joy.ps.filter((p) => p.t === 0 && !p.gk)[i % 4]; joy.ps.filter((p) => p.t === 0 && !p.gk).forEach((p, n) => { p.x = 46 + n * 8; p.y = 10 + ((i * 7 + n * 17) % 45); }); scorer.x = 70 + (i % 5) * 6; scorer.y = 6 + (i * 13) % 52;
      Object.assign(joy.ball, { owner: null, x: 101, y: 32, z: 0, vx: 0, vy: 0, vz: 0, lock: scorer, inGoal: 1 });
      joy.goalScored(0);
      while (joy.cele > 1) joy.step(1 / 60);
      const close = joy.ps.filter((p) => p.t === 0 && !p.gk && p !== scorer && hyp(p.x - scorer.x, p.y - scorer.y) < 6).length;
      seen.push(close);
      if (joy.hero === scorer && close >= 3 && !joy.ps.some((p) => p !== scorer && p.y > scorer.y + 1.2 && Math.abs(p.x - scorer.x) < 1.5 && p.y < scorer.y + 6)) hugged++;
      const brief = plays(); brief.pause = 0; Object.assign(brief.ball, { owner: null, lock: brief.ps.find((p) => p.t === 0 && !p.gk), inGoal: 1 }); brief.goalScored(0);
      for (let k = 0; k < 60; k++) brief.step(1 / 60);
      brief.keyDown(50, 50); for (let k = 0; k < 30; k++) brief.step(1 / 60);
      if (brief.cele <= 0) skipped++;
      {
      const d = plays(); d.pause = 0; settle(d); d.mode = 'def'; d.beat = 0; d.resume();
      d.ps.forEach((p, n) => { if (!p.gk) { p.x = p.t ? 60 : 40; p.y = 4 + n * 5; } });
      const goalie = d.ps.find((p) => p.t === 0 && p.gk), foe = d.ps.find((p) => p.t === 1 && !p.gk); foe.x = 23; foe.y = 32;
      Object.assign(d.ball, { owner: null, x: 22, y: 32, z: 0.3, vx: -36, vy: (i % 2 ? 1 : -1) * 4.6, vz: 1, last: 1, shot: true, target: null, lock: foe, lockT: 0.3 });
      for (let k = 0; k < 400 && !d.ball.owner && d.ball.shot; k++) { if (d.parry && d.parry.pick == null && d.parry.real > (i % 4) * 0.2) { ((m, y) => { m.parry.hand = { y: y ?? m.parry.y, h: m.parry.h }; m.parry.moved = true; m.parryPick(); })(d); } d.step(1 / 60); }
      flights.push(goalie.act && goalie.act.k === 'dive' ? +goalie.act.t.toFixed(2) : -1);
      const g = plays(); g.pause = 0; settle(g); g.mode = 'def'; g.beat = 0; g.plays.def = 2; g.resume();
      g.ps.forEach((p, n) => { if (!p.gk) { p.x = p.t ? 30 : 40; p.y = 4 + n * 5; } }); const thief = g.ps.find((p) => p.t === 0 && !p.gk);
      Object.assign(g.ball, { owner: thief, x: thief.x, y: thief.y, z: 0, last: 0, target: null, shot: false }); thief.set = null;
      g.watch(1 / 60); if (g.mode === 'atk' && g.steps < 0) counters++;
      const h = plays(); h.pause = 0; settle(h);
      h.ps.forEach((p, n) => { if (!p.gk) { p.x = p.t ? 20 : 44 + n * 5; p.y = p.t ? 4 + n * 5 : 8 + n * 11; const way = (n * 1.7 + i) % 6.28; p.vx = Math.cos(way) * 11; p.vy = Math.sin(way) * 11; p.dvx = p.vx; p.dvy = p.vy; } });
      const from = holdBall(h, 55, 32), mate = h.ps.filter((p) => p.t === 0 && !p.gk && p !== from)[i % 3]; if (hyp(mate.x - from.x, mate.y - from.y) < 6) mate.y += mate.y < from.y ? -8 : 8; h.decide(from);
      h.playPass(mate); const line = h.trail;
      for (let k = 0; k < 40 && h.ball.owner; k++) h.step(1 / 60);
      const start = [h.ball.x, h.ball.y], turn = Math.atan2(h.ball.vy, h.ball.vx) - Math.atan2(line.y - start[1], line.x - start[0]);
      const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 57.3;
      for (let k = 0; k < 240 && !h.ball.owner; k++) h.step(1 / 60);
      astray.push(+off.toFixed(1)); if (h.ball.owner === mate) received++;
      }
      const f = plays(), keep = Math.random; f.pause = 0;
      f.ps.forEach((p, n) => { if (!p.gk) { p.x = p.t ? 30 : 40; p.y = 4 + n * 5; } });
      const star = holdBall(f, 55, 32), wall = f.ps.find((p) => p.t === 1 && !p.gk); wall.x = 70; wall.y = 32; wall.stun = 0;
      f.playRun(88, 32); let apart = 9, fooled = false;
      Math.random = () => 0.3;
      for (let k = 0; k < 190 && !f.deciding; k++) { f.step(1 / 60); fooled = fooled || !!(star.run && star.run.cut); if (fooled) apart = Math.min(apart, hyp(star.x - wall.x, star.y - wall.y)); }
      Math.random = keep;
      if (fooled && star.x > wall.x + 4 && f.ball.owner === star) feints++;
      gaps.push(+apart.toFixed(1));
      for (let again = 0; again < 3; again++) {
        const e = plays(); e.pause = 0; e.time = 30; e.startPlay('def');
        const striker = e.ps.find((p) => p.t === 1 && p.r === 'DEL'), up = i % 2 ? 1 : -1;
        e.ps.forEach((p) => { if (!p.gk) p.x = 50; }); striker.x = 20; striker.y = 32;
        Object.assign(e.ball, { owner: null, x: 19, y: 32, z: 0.1, vx: -45, vy: up * 7.6, vz: 2, last: 1, shot: true, target: null, lock: striker, lockT: 0.3 });
        e.step(1 / 60);
        const trial = i < 10 ? 32 + up * 3.1 : 32 - up * 3.1;
        e.keyDown(2, trial); for (let k = 0; k < 400 && e.parry && !e.score[1]; k++) e.step(1 / 60);
        if (i < 10 && !e.score[1]) keeperRight++;
        if (i >= 10 && e.score[1]) keeperPick++;
      }
      }
    }
    out.kickHasAWindup = { ok: windup >= 18, detail: `${windup}/20 passes left the foot a few frames after the press, not on it` };
    out.defenderTouchGivesCorner = { ok: corner >= 19, detail: `${corner}/20 balls a defender put over his own goal line gave a corner` };
    out.sidelineGivesThrowIn = { ok: throwIn >= 19, detail: `${throwIn}/20 balls over the sideline gave a throw-in with the ball over the thrower's head` };
    out.crossesGetHeaded = { ok: header >= 12, detail: `${header}/20 crosses to an unmarked striker were headed` };
    out.slideTackleRuns = { ok: slide >= 40, detail: `${slide}/100 TIRO presses 3 m from the carrier slid in and won or knocked the ball loose` };
    out.keeperDivesToTheCorner = { ok: dive >= 16, detail: `${dive}/20 shots to a corner made the keeper dive` };
    out.heldPassGoesThrough = { ok: through >= 16, detail: `${through}/20 held passes went into the space ahead of the runner` };
    out.playStopsToDecide = { ok: frozen === 20, detail: `${frozen}/20 plays stood still for a second while waiting for the choice` };
    out.holdingTheGoalOnlyAims = { ok: heldFire === 20, detail: `${heldFire}/20 held presses on the goal kept aiming, without shooting` };
    out.theBallGoesToTheChosenPoint = { ok: tapShot === 20, detail: `${tapShot}/20 rounds put five shots, low and high to both posts and one to the middle, on the chosen point` };
    out.onlyADrawnStrokeShoots = { ok: dragAim === 20, detail: `${dragAim}/20 times a short stroke or one drawn backwards did not shoot, and the back button left the aim` };
    out.runReachesThePoint = { ok: fullRun === 20, detail: `${fullRun}/20 runs of 38 m ended on the chosen spot with a rival alongside` };
    out.tapStopsTheRun = { ok: braked === 20, detail: `${braked}/20 taps on the runner stopped him to decide` };
    out.tapTurnsTheRun = { ok: turned === 20, detail: `${turned}/20 taps on the grass during a run sent him there without stopping` };
    out.oneTapPasses = { ok: tapPass >= 16, detail: `${tapPass}/20 taps passed to the teammate, and a press that slid back to the carrier did nothing` };
    out.dragSendsItIntoSpace = { ok: dragRun >= 12, detail: `${dragRun}/20 drags sent the ball to where the finger was lifted and a teammate ran onto it` };
    out.shortDragCancels = { ok: cancelled === 20, detail: `${cancelled}/20 drags brought back to the player did nothing` };
    out.keeperIsFlyingWhenTheBallArrives = { ok: flights.filter((t) => t > 0.1 && t < 0.5).length >= 17, detail: `seconds into the dive: ${flights.join(' ')}` };
    out.aRecoveryIsACounter = { ok: counters === 20, detail: `${counters}/20 recoveries went on as a counter while the team had attacked less` };
    const free = (g) => { g.pause = 0; settle(g); g.ps.forEach((p) => { if (!p.gk) { p.x = 40; p.y = 6 + (g.ps.indexOf(p) % 6) * 10; } }); };
    for (let i = 0; i < 20; i++) {
      const roll = (y) => { const g = plays(); let said = ''; g.o.onSay = (text) => { said = text; }; free(g); g.mode = 'atk'; const gk = g.ps.find((p) => p.t === 1 && p.gk); gk.y = 32; g.saveChance = () => 0; Object.assign(g.ball, { owner: null, x: 97, y, z: 0.6, vx: 50, vy: 0, vz: 0, last: 0, shot: true, target: null }); for (let k = 0; k < 12; k++) g.tick(1 / 60); return [g.score[0], said, g.ball.vx]; };
      const [goal, said, back] = roll(i % 2 ? 25.4 : 38.6), [inside] = roll(i % 2 ? 26.3 : 37.7);
      if (!goal && /palo/.test(said) && back < 0 && inside === 1) posts++;
      const g = plays(); free(g); const nine = holdBall(g, 82, 33); Object.assign(nine, { x: 82, y: 33, vx: 0, vy: 0 }); Object.assign(g.ball, { owner: nine, x: 82.6, y: 33, z: 0 }); g.decide(nine); g.aimSpread = () => 0; g.margin = () => 0.2; g.goalScored = () => { g.score[0]++; }; g.playShot(i % 2 ? 27.4 : 36.6, 0.8);
      const keep = Math.random; Math.random = () => 0.3; for (let k = 0; k < 240 && !(g.ball.owner && g.ball.owner.set === 'corner'); k++) g.tick(1 / 60); Math.random = keep;
      if (g.ball.owner && g.ball.owner.set === 'corner' && g.ball.owner.t === 0) tipped++;
      const f = plays(); free(f); const ten = holdBall(f, 78, 32); f.decide(ten); f.margin = () => -3; const aim = i % 2 ? 27.4 : 36.6; f.playShot(aim, 0.8, { pow: 0.4, bend: aim < 32 ? -2.4 : 2.4 }); let wide = 0, last = 0;
      for (let k = 0; k < 200 && !f.score[0]; k++) { f.tick(1 / 60); const curl = f.bendAt(f.ball.x); wide = Math.max(wide, curl * Math.sign(aim - 32)); last = curl; }
      if (f.score[0] && wide > 1 && Math.abs(last) < 0.4 && Math.abs(f.ball.y - aim) < 1) bent++;
    }
    for (let i = 0; i < 20; i++) {
      const w = plays(); w.pause = 0; w.time = 30; w.startPlay('def'); w.ps.forEach((p) => { if (!p.gk) p.x = 50; });
      const shooter = w.ps.find((p) => p.t === 1 && p.r === 'DEL'); Object.assign(w.ball, { owner: null, x: 8 + i, y: 32, z: 0.1, vx: -45, vy: 4, vz: 2, last: 1, shot: true, target: null, lock: shooter, lockT: 0.3 });
      let waited = 0; w.step(1 / 60);
      while (w.parry && waited < 0.8) { w.step(1 / 60); waited += 1 / 60; }
      const inTime = !!w.parry; if (inTime) ((m, y) => { m.parry.hand = { y: y ?? m.parry.y, h: m.parry.h }; m.parry.moved = true; m.parryPick(); })(w);
      for (let k = 0; k < 300 && w.parry; k++) w.step(1 / 60);
      if (inTime && !w.score[1]) unhurried++;
      const c = plays(); c.pause = 0; c.ps.forEach((p) => { if (!p.gk) { p.x = 40; p.y = 6 + (c.ps.indexOf(p) % 6) * 10; } });
      const winger = holdBall(c, 90, i % 2 ? 10 : 54), nine = c.ps.find((p) => p.t === 0 && !p.gk && p !== winger);
      Object.assign(nine, { x: 90, y: 32, vx: 0, vy: 0 }); c.decide(winger); c.margin = () => -3; c.playPass(nine);
      for (let k = 0; k < 300 && !c.deciding; k++) c.step(1 / 60);
      const asks = c.deciding && c.aim && c.aim.head;
      for (let k = 0; k < 30; k++) c.step(1 / 60);
      if (asks) {
        const from = c.ballAt(), to = c.mouthAt(27.4, 0.5 + 1.58 * 1.9);
        for (let k = 0; k <= 8; k++) { const at = { x: from[0] + (to[0] - from[0]) * k / 8, y: from[1] + (to[1] - from[1]) * k / 8, t: 1000 + k * 25 }; if (k) c.keyMove(0, 0, true, 3, at); else c.keyDown(0, 0, 4, at); }
        const drawn = c.press && c.inkShot(c.press.path); c.keyUp();
        if (!drawn || Math.abs(drawn.y - 27.4) > 0.2 || Math.abs(drawn.z - 1.58) > 0.2) continue;
        for (let k = 0; k < 200 && !c.score[0]; k++) c.step(1 / 60);
      }
      if (asks && c.score[0] && c.goals[0].head) nods++;
    }
    out.thereIsTimeToChooseTheSide = { ok: unhurried === 20, detail: `${unhurried}/20 rival shots from 8 to 27 m waited at least 0.8 s, and the right side still saved them` };
    out.youPlaceTheHeader = { ok: nods >= 17, detail: `${nods}/20 crosses stopped to draw the header, and it went in where the stroke ended` };
    out.postsAreReal = { ok: posts === 20, detail: `${posts}/20 balls on the post came back and said so, and one just inside went in` };
    out.keeperTipsItToTheCorner = { ok: tipped >= 18, detail: `${tipped}/20 parried shots near the post ended as our corner` };
    out.softShotsBend = { ok: bent === 20, detail: `${bent}/20 placed shots curled out and came back to the drawn spot` };
    const styles = {};
    for (const id of ['toque', 'lejos', 'encara', 'bandas']) {
      const sum = { passes: 0, far: [], wide: [], shots: 0, beat: 0 };
      for (let i = 0; i < 60; i++) {
        const g = plays(); g.pause = 0; settle(g); g.way = WAYS.find((way) => way.id === id); g.time = 30;
        const nine = g.ps.find((p) => p.t === 1 && p.r === 'DEL'); nine.x = 33; nine.y = 24 + (i % 5) * 4; Object.assign(g.ball, { owner: nine, x: 32, y: nine.y, z: 0, last: 1, shot: false }); g.startPlay('def'); g.guarded = true; let own = nine, most = 0, faced = false;
        for (let k = 0; k < 600 && g.mode === 'def'; k++) { g.step(1 / 60); const o = g.ball.owner; faced = faced || !!(o && o.t === 1 && o.run); if (o && o.t === 1) { if (o !== own) sum.passes++; own = o; most = Math.max(most, Math.abs(o.y - 32)); } if (g.ball.shot && g.ball.last === 1) { sum.shots++; sum.far.push(Math.hypot(g.ball.x, g.ball.y - 32)); break; } }
        sum.wide.push(most); if (faced) sum.beat++;
      }
      const mean = (list) => +(list.reduce((a, b) => a + b, 0) / Math.max(1, list.length)).toFixed(1);
      styles[id] = { passes: +(sum.passes / 60).toFixed(1), far: mean(sum.far), wide: mean(sum.wide), shots: sum.shots, beat: sum.beat };
    }
    out.rivalsPlayTheirWay = { ok: styles.toque.passes > styles.lejos.passes && styles.lejos.far > styles.toque.far + 2 && styles.bandas.wide > styles.toque.wide + 4 && styles.bandas.shots >= 25 && styles.encara.beat > 6 && !styles.toque.beat && Object.values(styles).every((way) => way.shots > 15), detail: JSON.stringify(styles) };
    let ran = 0, touched = 0, apart = 0; const pace = [];
    for (let i = 0; i < 20; i++) {
      const g = plays(); g.pause = 0; settle(g); const from = holdBall(g, 48, 32), mates = g.team(0).filter((p) => !p.gk && p !== from);
      Object.assign(from, { x: 48, y: 32 }); Object.assign(g.ball, { owner: from, x: 48.6, y: 32 });
      mates.forEach((p, n) => { p.x = [58, 41, 44][n % 3]; p.y = i % 2 ? [18, 38, 20][n % 3] : [46, 20, 40][n % 3]; p.vx = p.vy = 0; });
      g.team(1).filter((p) => !p.gk).forEach((p, n) => { p.x = 25; p.y = 8 + n * 12; });
      g.decide(from); const mate = mates[0], x = mate.x, spot = g.meetSpot(from, mate), seen = g.offers.map((q) => { const to = g.meetSpot(from, q); return Math.atan2(to.y - from.y, to.x - from.x); });
      if (new Set(g.offers).size === 3 && seen.every((a, n) => seen.every((b, m) => n === m || Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > 0.3))) apart++;
      g.playPass(mate); let speed = 0, wait = -1; for (let k = 0; k < 200 && !g.deciding; k++) { g.step(1 / 60); if (g.ball.owner === mate) { if (wait < 0) { wait = 0; speed = Math.hypot(mate.vx, mate.vy); } else wait++; } }
      pace.push(+speed.toFixed(1)); if (spot.x > x + 2 && g.ctrl === mate && mate.x > x + 3 && speed > 5) ran++; if (wait > 8 && wait < 40) touched++;
    }
    out.passGoesIntoSpace = { ok: ran >= 18, detail: `${ran}/20 passes with room ahead were met on the run, speeds ${pace.join(' ')}` };
    out.touchBeforeChoosing = { ok: touched >= 18, detail: `${touched}/20 receivers took a touch before the next choice` };
    const angle = plays(); angle.pause = 0; settle(angle); const winger = holdBall(angle, 96, 8), shoots = (x, y) => { Object.assign(winger, { x, y }); return angle.canAim(winger); };
    const front = [[75, 32], [84, 20], [90, 26], [70, 44]].every(([x, y]) => shoots(x, y)), sliver = [[96, 8], [98, 20], [97, 58]].some(([x, y]) => shoots(x, y));
    let outside = 0; const depths = []; for (let i = 0; i < 20; i++) { const g = new Match(document.createElement('canvas'), { st: ST[2], grass: 0.75, crowd: 0.5, home: homeTeam(), away: rivalOf(1), len: 120, scheme: 'stick' }); g.pause = 0; g.ps.forEach((p) => { p.x = 30; p.y = p.t ? 6 : 58; }); const scorer = g.ps.find((p) => p.t === 0 && !p.gk); Object.assign(scorer, { x: 80 + (i % 5) * 3, y: 26 + (i % 7) * 2 }); g.ctrl = scorer; g.inp.x = 1; Object.assign(g.ball, { owner: null, x: 98, y: 32, z: 0.4, vx: 40, vy: 0, vz: 0, last: 0, shot: false, lock: scorer, lockT: 0.3 }); let deep = 0; for (let k = 0; k < 240; k++) { g.step(1 / 60); if (g.cele > 0 && g.party > 1) deep = Math.max(deep, g.hero.x); } depths.push(`${g.score[0]}:${deep.toFixed(0)}`); if (g.score[0] && deep && deep < 97) outside++; }
    out.thePartyStaysOnTheGrass = { ok: outside === 20, detail: `${outside}/20 scorers celebrated on the pitch with the stick still pushed at the goal, ${depths.join(' ')}` };
    out.noShotWithoutAnAngle = { ok: front && !sliver, detail: `open ${front}, from the goal line ${sliver}` };
    angle.ctrl = winger; angle.lens = { P: (x, y, h) => [y * 10, 500 - x * 3 - h * 8] };
    const press = (y, h) => { const [px, py] = angle.lens.P(100, y, h); return angle.overGoal(0, 0, 0, { x: px, y: py }); }, seenGoal = [[26, 0.5], [32, 2], [38, 4]].every(([y, h]) => press(y, h)), aside = [[20, 1], [45, 1], [32, 12]].some(([y, h]) => press(y, h));
    angle.lens = null; out.theGoalYouSeeIsTheOneYouTap = { ok: seenGoal && !aside, detail: `inside ${seenGoal}, outside ${aside}` };
    const back = plays(); back.pause = 0; settle(back); const lead = holdBall(back, 60, 32), rest = back.team(0).filter((p) => !p.gk && p !== lead);
    Object.assign(lead, { x: 60, y: 32 }); rest.forEach((p, n) => Object.assign(p, { x: [72, 66, 38][n % 3], y: [20, 44, 32][n % 3], vx: 0, vy: 0 })); back.decide(lead);
    out.nobodyFarBehindIsOffered = { ok: back.offers.length === 2 && !back.offers.includes(rest[2]), detail: `${back.offers.length} offers` };
    out.offersAreApart = { ok: apart >= 18, detail: `${apart}/20 times the three marked mates were in different directions` };
    out.passFollowsItsLine = { ok: astray.filter((v) => v < 6).length >= 19 && received >= 19, detail: `${received}/20 received by the chosen mate, degrees off the line: ${astray.join(' ')}` };
    out.runnerBeatsHisMan = { ok: feints >= 18, detail: `${feints}/20 runners left the defender behind, closest ${gaps.join(' ')}` };
    out.goalsAreCelebrated = { ok: hugged >= 18, detail: `${hugged}/20 scorers ended with three mates around and nobody in front, ${seen.join(' ')}` };
    out.aTapEndsTheParty = { ok: skipped === 20, detail: `${skipped}/20 taps went on to the kick-off` };
    out.chosenSideDecidesTheSave = { ok: keeperRight === 30 && keeperPick >= 26, detail: `${keeperRight}/30 shots were saved on the right side, and ${keeperPick}/30 went in on the wrong one` };

    let chRuns = 0;
    CH.forEach((c) => {
      const o = chOpts(c);
      const m = new Match(document.createElement('canvas'), Object.assign(o, { home: homeTeam() }));
      let ended = false; m.o.onEnd = () => { ended = true; };
      for (let k = 0; k < 60 * (c.len + 60) && !ended; k++) m.step(1 / 60);
      if (ended && c.judge(m) >= 0) chRuns++;
    });
    out.challengesRunToTheEnd = { ok: chRuns === CH.length, detail: `${chRuns}/${CH.length} challenges set up, ran without input and ended` };
    return out;
  };

  const runs = [];
  for (const stadiumIndex of [0, 2, 5]) {
    for (let i = 0; i < matchesPerCase; i++) runs.push(runMatch(stadiumIndex, i, 0, true));
    for (let i = 0; i < Math.ceil(matchesPerCase / 2); i++) runs.push(runMatch(stadiumIndex, i, 0, false));
  }
  for (const mentality of [-1, 1]) for (let i = 0; i < matchesPerCase; i++) runs.push(runMatch(2, i, mentality, true));
  const ladder = [[0, 0], [9, 4]].map(([d, k]) => {
    let diff = 0;
    for (let i = 0; i < matchesPerCase; i++) { const run = runMatch(0, i, 0, true, cpuRival(d, k)); diff += run.score[0] - run.score[1]; }
    return diff / matchesPerCase;
  });
  const out = scenarios();
  out.cpuGetsHarder = { ok: ladder[0] - ladder[1] > 1, detail: `bot goal difference ${ladder[0].toFixed(1)} against the first CPU vs ${ladder[1].toFixed(1)} against the last` };
  return { runs, scenarios: out };
}, { matchesPerCase });

await browser.close();

const average = (list, key) => list.reduce((sum, run) => sum + run[key], 0) / Math.max(1, list.length);
const botRuns = results.runs.filter((run) => run.botPlays && run.mentality === 0);
const metrics = {
  goalsPerMatch: average(botRuns, 'goals'),
  shotsPerMatch: average(botRuns, 'shots'),
  onTargetRate: average(botRuns, 'onTargetRate'),
  passCompletion: average(botRuns, 'passCompletion'),
  botPossession: average(botRuns, 'possession0'),
  bunchingNearBall: average(botRuns, 'bunching'),
  stuckBalls: botRuns.reduce((sum, run) => sum + run.stuck, 0),
  autoSwitchesPerMinute: average(botRuns, 'switchesPerMinute'),
  restartsPerMatch: average(botRuns, 'restarts'),
  secondsToFirstShot: average(botRuns, 'firstShot'),
  msPerStep: average(results.runs, 'msPerStep'),
};
const format = (value) => (Math.abs(value) < 1 && value !== 0 ? value.toFixed(2) : value.toFixed(1));
const lines = ['# Bola Fútbol gameplay QA', '', `Bot plays as the user, ${botRuns.length} matches at three stadiums, plus AI-only matches and scripted scenarios.`, '', '| Metric | Value | Target | Result |', '|---|---|---|---|'];
Object.entries(TARGETS).forEach(([key, [low, high]]) => {
  const value = metrics[key];
  lines.push(`| ${key} | ${format(value)} | ${low} to ${high} | ${value >= low && value <= high ? 'pass' : 'FAIL'} |`);
});
lines.push('', '## Scenarios', '');
Object.entries(results.scenarios).forEach(([name, { ok, detail }]) => lines.push(`- ${ok ? 'pass' : 'FAIL'} · ${name}: ${detail}`));
lines.push('', '## By case', '', '| Stadium | Mode | Mentality | Goals | Bot score | Shots | Pass % | Bot possession | Bunching | Tackle win | Depth |', '|---|---|---|---|---|---|---|---|---|---|---|');
const groups = {};
results.runs.forEach((run) => { const key = `${run.stadium}|${run.botPlays ? 'bot' : 'ai'}|${run.mentality}`; (groups[key] ||= []).push(run); });
Object.entries(groups).forEach(([key, list]) => {
  const [stadium, mode, mentality] = key.split('|');
  const botScore = list.map((run) => run.score.join('-')).join(' ');
  lines.push(`| ${stadium} | ${mode} | ${mentality} | ${format(average(list, 'goals'))} | ${botScore} | ${format(average(list, 'shots'))} | ${Math.round(average(list, 'passCompletion') * 100)} | ${Math.round(average(list, 'possession0') * 100)} | ${format(average(list, 'bunching'))} | ${Math.round(average(list, 'tackleWinRate') * 100)} | ${format(average(list, 'avgDepth0'))} |`);
});
if (errors.length) lines.push('', '## Page errors', '', ...errors.map((error) => `- ${error}`));
const report = lines.join('\n') + '\n';
writeFileSync(join(here, 'report.md'), report);
process.stdout.write(report);
process.exit(/\bFAIL\b/.test(report) ? 1 : 0);
