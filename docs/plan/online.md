# Online: the plan (31/12/2026)

> One of the four studies behind [plan.md](plan.md). Where they disagree, plan.md wins.

Marks: **[code]** read in the repo, **[sim]** measured with the scripts in `red/`, **[src]** linked source (read through search extracts, because this session could not open the pages), **[guess]** my judgement.

## Decisions

1. **Ten divisions, ten matches a season, up or down by wins.** Same skeleton as today, renamed and re-tuned. "Ganá 6 de 10" replaces points, since no match can be drawn.
2. **Your team changes one thing: the size of the keeper's ring.** 0.5% per point of difference, at most 4% in divisions 10 to 7, 6% in 6 to 3, 8% in 2 and 1. The stronger club wins 53, 56 or 58 of 100 between equal players. Reading the rival 15% more often beats all three caps.
3. **Each division clamps your team between a floor and a ceiling.** Nobody is blocked for having a weak club, nobody crushes from below, and a forged save gains no more than an honest top team.
4. **"Buscar rival" waits 15 seconds, then offers a real club's team played by the machine, and says so.** Never a bot dressed as a person.
5. **Keep Historia in the phone.** The server owns only what other people see: identity, division, results, table, cups, and a backup of the save.
6. **Stay turn based.** The free-running match online is a separate project, not a phase of this plan.
7. **Free store: about 50 human matches a day in total.** The first paid step is cents, not $20. The $20 a month arrives the day the game takes a payment or shows ads, with any number of players.
8. **Strangers see a club name built from a list, never typed text.** No chat.
9. **Boosts do not exist online.** Buying a second try against a person is pay to win.

## 1. Structure

### What FIFA really did
- FUT 13 brought Seasons to Ultimate Team, with **five divisions** ([EA](https://www.ea.com/news/fifa-13-features-and-details-01), [Game Informer](https://gameinformer.com/games/fifa_13/b/pc/archive/2012/08/30/fifa-13-39-s-ultimate-team-improvements)). Division 1: title at 21 points, down below 12 ([FIFAUTeam](https://fifauteam.com/seasons-tournaments-fifa-13-ultimate-team-prizes/)). [src]
- FUT 14 had **ten divisions**, you start in 10, ten matches, and the box shows points to go up, to win the title and to stay. Division 1: title 23+, stay 14 to 22, down 13 or fewer. Even relegation paid coins: 4,500 against 15,000 for the title ([FIFAUTeam](https://fifauteam.com/fifa-14-ultimate-team-seasons-rewards/)). [src]
- You met people of your own division ([TrueAchievements](https://www.trueachievements.com/game/FIFA-14/walkthrough/7)). [src]
- Knockout cups sat beside Seasons, with bronze, silver and gold prizes ([FIFAUTeam](https://fifauteam.com/earning-fut-13-coins-tournaments-seasons/)). [src]
- **"Champions" is not from 13/14.** FUT Champions came in FIFA 17 and replaced the online tournaments: win a four-match daily cup to qualify, then up to 40 matches in a weekend ([mein-mmo](https://mein-mmo.de/en/fifa-17-fut-champions,106046), [FIFAUTeam](https://fifauteam.com/fifa-17-weekend-league-guide-rewards/)). [src] That is exactly the "termino agotado" to avoid. Take the event, not the 40 matches.

### Our divisions

| División | Wins to go up | Fewer than this, down | Team counts between | Ring, at most |
|---|---|---|---|---|
| 10 | 4 | never | 50–58 | 4% |
| 9 | 5 | 2 | 54–62 | 4% |
| 8 | 5 | 3 | 58–66 | 4% |
| 7 | 6 | 3 | 62–70 | 4% |
| 6 | 6 | 4 | 66–78 | 6% |
| 5 | 7 | 4 | 70–82 | 6% |
| 4 | 7 | 4 | 74–86 | 6% |
| 3 | 7 | 5 | 78–90 | 6% |
| 2 | 7 | 5 | 82–98 | 8% |
| 1 | 8 = title (a star) | 6 | 86–102 | 8% |

- You go up the moment you reach the number, as today. The season otherwise ends at ten.
- An even player goes up 83% of the time from 10, 62% from 8, 17% from 5. [sim]
- 300 invented players, 300 matches each: two thirds end in 4 to 6, 4% in Division 1, and skill matches division at 0.87. Today's rule gives 0.82 and piles 46% on one level, with no top. At 100 matches the two are nearly equal (0.84 and 0.82), so this is a gain in clarity first. [sim]
- Endless at the top is the **stars**: titles won in Division 1. Historia is the infinite ladder; online needs a summit people can see.
- Migration: level L becomes division `max(1, 11 - L)`. Record, clásicos and table stay.

### Three ways to play
- **Buscar rival** (main button): a stranger near your division. Counts for the season.
- **Invitar a un amigo**: the link of today. Counts for the clásico only, with equal teams. It stops counting for the season once Buscar rival exists, which closes the farm between two friends.
- **Copa del Finde** (the "Champions"): Saturday and Sunday, 18 to 23 h in Argentina, up to 7 matches, best record wins. **People only.** Open to anyone who finished one season; limited to División 5 and up only when more than 50 enter. It is also the cure for an empty queue: it puts everyone there at the same time.
- In the Copa all teams have the same strength. It is the one place that says who plays best.

Prizes of the Copa: a trophy, a shirt patch and a ball you cannot buy. Never strength.

### How Historia and online feed each other
- **Historia to online:** your five, shirt, crest and stadium travel. The team moves the ring, within the division's limits.
- **Online to Historia:** each online match pays about one Historia match of your level, for the first 5 a day. You can go on playing; only the pay stops. Going up a division gives a one-time prize.
- **Neither is a toll.** The starting team (50) counts in full in División 10, and above that the floor lifts you: a 50 plays as 66 in División 6. Historia never asks for an online result. Someone who only plays online starts each match at most 4, 6 or 8% of ring behind.
- Say it once, on the ranking screen: "En la División 6 tu equipo rinde 66 a 78. El tuyo: 71."

## 2. Strength without killing skill

### The rule, in `arbitro.js` terms
Today `alcance(room) = REACH[kind]` (solo 2.9, mano 2.5, presión 4, libre 3.8, penal 3.4), minus the penalty shrink. [code] The change:

```
alcance = REACH[kind] * (1 + 0.005 * (defensa[d] - ataque[a]))  - penalty shrink
ataque  = average of the three attackers  (banda, banda, ataque)
defensa = average of arco and defensa
each player's number first clamped to [floor, ceiling] of the division
```

- The width of each range times 0.005 *is* the cap: 8 points is 4%, 12 is 6%, 16 is 8%. No second limit needed.
- Different divisions: use the range of the lower one, for both.
- One effect only. No faster clock, no extra luck, no better odds in the pass. The ring is already on the screen, so both people *see* the advantage, and the player sees why buying a keeper matters.
- The server fixes both numbers when the match starts. `vista` already sends `reach`, so the screens hardly change.

### What it does [sim]
`red/fuerza.mjs` plays full matches with the real referee. Both sides use the best mix of choices; a "reader" sees the rival's choice in an extra share of turns. Finger error of 0.35 m is assumed.

| Ring edge on attack and defence | Stronger team wins, equal skill | Weaker team that reads 10% more | ...15% more |
|---|---|---|---|
| 0 | 50% | 65% | 71% |
| 4% (División 10–7) | **53%** | 64% | 70% |
| 6% (6–3) | **56%** | 60% | 68% |
| 8% (2–1) | **58%** | 58% | 66% |
| 20% (no cap, 40 points) | 73% | 44% | 53% |
| 30% | 83% | not run | not run |

Error is about ±0.5 points in the first column and ±1 in the others. The last rows are why the clamp exists: without it, Historia hours decide the match.

In a ten-match season, 8% is worth less than one extra win. It is felt, it does not decide.

**What the simulation also says:** with perfect play an attack ends in goal 76% of the time and a match has 6.5 goals. The keeper's side is weak in theory. Real people aim worse, and there is no data from real matches. Before touching the ring for teams, log the result kind of each shot (2 commands per match) and look at 200 matches.

## 3. Strangers when nobody is there

**The queue.** One hash in the store, `cola`, one field per person: division, last sign of life, room code. The phone asks every 3 s, and one atomic script reads the queue, drops anyone silent for 8 s, pairs the closest or leaves you in it.

| Seconds | Who |
|---|---|
| 0–5 | your division |
| 5–10 | up to two away |
| 10–15 | anyone |
| 15 | the offer below; the search goes on behind it |
| 60 | stops, "No hay nadie ahora" |

Losing to someone two or more divisions above does not count; winning does. Never pair the same two strangers more than 5 times a day for the season (the counter exists [code]).

**Nobody there: "El equipo de…".** At 15 s:

> **No hay nadie buscando ahora.**
> Está el equipo de Los Sifones. Lo juega la máquina.
> [Jugar contra su equipo] [Seguir esperando]

- It is a real club: its five, shirt, division and strength. The machine picks with that person's own habits (share of left, right and run, and where they dive), kept as small counters in the profile. Until there are 20 matches of data, the referee's balanced mix.
- It decides without seeing your choice, like a person. It is computed on the server.
- The word **máquina** stays in the score, the end and the history. Its owner loses nothing and learns of it only as a note: "Le ganaste a Baldosas 3 a 2 mientras no estabas."
- **It counts for the season up to División 7.** From 6 up only people count. Otherwise the first weeks have a dead ladder, or the top is full of people who beat a machine.
- Why the label is not optional: a jury found in April 2026 that Papaya misrepresented games against bots as games between people ([Kelley Drye](https://www.kelleydrye.com/viewpoints/blogs/ad-law-access/game-company-hit-with-420-million-false-advertising-verdict.md), [Perkins Coie](https://perkinscoie.com/insights/update/skillz-v-papaya-gaming-record-lanham-act-verdict-puts-bots-matchmaking-and-skill)). Those were cash games, ours is not, but the lie is the same. [src]

**Cost.** Each ask is 3 commands (script + read + write). Found in 5 s: about 10 for both. Fifteen seconds alone: 15. A full minute alone: 60. A match against the machine: about 140 [guess, from the per-turn cost below, one phone instead of two].

**Do not show "personas en línea".** It would say 1. Show the next Copa instead: "Sábado 18 h, se juega la Copa."

## 4. Trust

**Today.** The server decides the match, hides choices until both are in, and stores the record. [code] The phone holds coins, squad and level in localStorage: anyone can write 999. That harms nobody while Historia is alone.

**What must be on the server**

| Thing | Where | Why |
|---|---|---|
| Identity, name, division, record, clásicos, stars, table | server (already) | others see it |
| Team strength used online | phone sends the five numbers, **server clamps to the division** | see below |
| Cups, patches, balls won online | server | bragging rights must be real |
| Anything bought with real money | server, from the first day | it is money |
| Coins, squad, stadium, Historia level | phone, plus a backup on the server | only affects its owner |

**Smallest version: accept the five numbers and clamp them.** A forged 999 becomes the division's ceiling, which any honest player can also reach. The most a cheat buys is 53 to 58 wins of 100 against the weakest club of the division, and that edge shrinks against a stronger club. Verifying Historia would mean replaying every solo match on the server: weeks of work to stop that. Not worth it. If forging ever shows, add one check: strength may rise only so many points a day.

**Changing phones, no passwords**
1. **"Pasar a otro teléfono"**: the old phone shows 6 letters, valid once, for 10 minutes; the new one types them and receives the key and the club. About 6 commands. Limit wrong tries (the limiter exists [code]).
2. **"Guardar mi club"**: shares a private link to yourself (WhatsApp, notes) with the key after the `#`, so it never reaches the server. It is the only way back if the phone is lost. Copy: "Este link es tu club. Quien lo tenga, juega con él. Mandátelo a vos."
3. **Backup**: after a Historia tournament the phone sends the save. One write. Needs a larger request limit for that action only: today everything over 2,000 characters is refused. [code]

This is not a luxury. Safari deletes a site's localStorage after seven days of browser use without touching that site, except for web apps added to the home screen ([WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/), [policy](https://webkit.org/tracking-prevention/)). [src] An iPhone player who takes a break can lose everything, Historia included. **This is the first thing to build.**

Known hole: the id comes from the key, so a leaked link cannot be cancelled. Accept it now; passkeys later if money enters.

## 5. Free limits and the bill

### The limits [src]
- **Upstash Redis free:** 500,000 commands a month, 250 MB, one database ([pricing](https://upstash.com/pricing/redis), [billing](https://upstash.com/docs/redis/overall/billing)). A script counts as 1 plus each call inside it, so our save is 3 commands. Past the limit, commands fail ([FAQ](https://upstash.com/docs/redis/help/faq)). A database without requests is deleted after about 30 days, with two warnings. The $10 fixed plan has no charge per command; pay as you go is $0.20 per 100,000.
- **Vercel Hobby:** 1,000,000 function calls and 4 hours of active CPU a month; over it, the feature can stop until 30 days pass ([Hobby](https://vercel.com/docs/plans/hobby), [functions](https://vercel.com/docs/functions/usage-and-pricing)).
- **Hobby is non-commercial and personal.** Taking payments or advertising a product needs Pro ([Vercel](https://examples.vercel.com/kb/guide/why-is-my-account-deployment-blocked), [fair use](https://vercel.com/docs/limits/fair-use-guidelines)). Community answers say asking for donations is allowed, but an unlock for $5 is a sale ([thread](https://community.vercel.com/t/question-about-commercial-usage/23321)). Pro is [$20 a month](https://vercel.com/i/best-nodejs-hosting-platforms) with $20 of usage included.

### What a match costs [sim]
`red/gasto.mjs` runs the real `servidor.js` with a counting store and two phones that copy the rhythm of `red.js`. Thinking and animation times are assumed; 60 matches.

| | Commands | Function calls |
|---|---|---|
| A match | 297 (one in ten passes 430) | 107 |
| 12 s on the end screen | 23 | 14 |
| **Total** | **~320** | **~120** |

- 500,000 / 320 = **about 1,560 matches a month, 50 a day, for everyone together**. That is 20 people playing 5 a day. The old note said 1,200; same order.
- Leave 20% for searches, home and backups: **plan with 40 a day**.
- Vercel holds about 8,000 matches a month. The store always runs out first.
- CPU in the function measured 0.06 ms per call without the network layer, so the 4 hours should not bind; the real figure is not verified.
- Slower polling and fewer heartbeats save only 8%. Most of the bill is the writes. Not worth the wait it adds.

### The first paid step

| Matches a day | Store | Vercel | Month |
|---|---|---|---|
| up to 40 | free | Hobby | $0 |
| 100 | pay as you go, ~$2 | Hobby | ~$2 |
| 250 | pay as you go, ~$5 | Hobby, near its limit | ~$5 |
| 500+ | $10 fixed | Pro, $20 | ~$30 |
| **any, once it charges or shows ads** | as above | **Pro, $20** | **+$20** |

So real money must bring in more than $20 a month before it earns anything.

**Before opening to strangers:** when the store refuses, the player reads "Falló algo. Probá de nuevo." [code] and will retry until tomorrow. Count the month's use and close politely at 95%: "El online descansa hasta el 1.º. Historia sigue abierta."

## 6. Turn based or free running?

**Recommendation: stay turn based.** It is the only version that is fair on a bad phone network, costs nothing, survives a cut and already works.

- **It changed:** `docs/online.md` says no sockets. Vercel now supports them ([docs](https://vercel.com/docs/functions/websockets), [announcement](https://vercel.com/changelog/websocket-support-is-now-generally-available)), but each connection sticks to one function instance and closes at 300 s on Hobby. The docs promise nothing about two players landing on the same instance, so they would have to talk through the store, at every step. Wrong tool.
- **The right tool** is one small server object per match, such as Cloudflare Durable Objects. Free: 100,000 requests a day, 20 incoming socket messages count as 1, and 13,000 GB-s a day ([pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)). Two phones sending 15 inputs a second for 3 minutes is 5,400 messages, 270 requests: **about 370 matches a day free**. Money is not the obstacle.
- **The obstacle is the game.** `partido.js` is a good start: 152 lines, no graphics, injected randomness. [code] But it moves the bots; driving, tackling, shooting and saving live in the screens, for one person. It needs a second human, a server that runs the match, prediction in the phone and correction when they disagree. The save is a sub-second gesture: with 100 to 200 ms between phones, one of the two always feels robbed. Several weeks, and a second game to balance. [guess]
- **Cheaper gain:** run the function near the players. `vercel.json` sets no region. [code] If the store is far from the function, every call pays it twice. Check both regions; it is one line.

**Look again** when the queue finds a person at peak hour within 15 s for a month. Then, a throwaway test: two real phones, only a one-on-one with keeper, on mobile data. If the save feels fair, continue.

## 7. Names, abuse and minors

- **No chat, no messages, no photos, no free text to strangers.** At most four fixed gestures at the end: "Bien jugado", "Uh, casi", "Otra", "Golazo". They can be muted.
- **Strangers and the table see a club name built from two lists**: the 40 names in `CLUBS` plus a neighbourhood or colour ("Sifones del Sur", "Carpinchos Rojos"). It removes the moderation work nobody would do. Friends who enter by link still see the name you typed. **The table shows typed names today; change it before opening.**
- **Fix the filter anyway**: it drops digits before checking, so "p1ja" passes. [code] Read 0 1 3 4 5 7 as letters, and extend the list.
- **"No cruzarme más"** at the end of a match with a stranger: a block, both ways. One write.
- **"Reportar"** beside it, with one tap and no text, for someone who stalls or abuses the gestures. Three different people reporting the same club in a week put it out of the queue until Guido looks. Kept 90 days.
- **Leaving:** three abandonments in a day and that club only plays the machine until tomorrow.
- **What we store:** a random key's fingerprint, a name, results. No mail, phone, age or location. Say it on one plain page, "Qué guardamos", with **"Borrar mi club online"**: the action exists (`baja`), the button does not. [code]
- The IP limiter stores a plain hash, which can be reversed for common addresses. Add a secret to it. [code]
- **Law, not legal advice:** the US rule for children allows an identifier used only to run the game, scores included, if nothing else personal is collected and it is not used for behavioural ads or contact. The FTC says the revised rule also asks for a notice and a written retention policy ([FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions), [December 2026](https://www.ftc.gov/news-events/news/press-releases/2026/12/ftc-warns-four-companies-about-compliance-childrens-privacy-law)). In Argentina, [Ley 25.326](https://www.argentina.gob.ar/normativa/nacional/64790/texto) asks for consent; I found no age in its text. Selling to minors changes the picture: ask a lawyer before charging.

## Order, each step usable alone

1. **No perder el club:** private link, 6 letters, backup, delete button. Also protects Historia.
2. **Divisiones:** the table above over what exists, equal teams, new names for strangers, digits in the filter, polite closing at the limit.
3. **Buscar rival:** queue, "El equipo de…", block, report, leavers.
4. **Tu equipo cuenta:** the ring, after looking at 200 real matches.
5. **Copa del Finde:** when about 20 people play in a week.

Steps 1 and 2 need no crowd. Step 3 works with one person online. Only step 5 needs people.

## What I doubt

- **Equal teams in the Copa.** Guido wants the club to count online. I propose it counts in divisions and not in the Copa. It is his call.
- **The machine counting up to División 7.** Generous with an empty queue, wrong with a full one. Revisit at 50 players a week.
- **All win rates come from perfect players in a simulation.** The direction is solid; the exact points are not. Nobody has yet tested on two real phones over mobile data.
- **The team numbers (50 to 102) assume today's Historia scale.** If the economy plan changes it, keep the widths of 4, 6 and 8% and move the floors.
- **Not verified:** the regions of the store and the function, the true CPU per call, and whether the store bought through Vercel can move to a paid plan while Vercel stays on Hobby.

## Scripts

`node red/fuerza.mjs` (strength, 16 s), `node red/gasto.mjs` (cost of a match; `lean` for slower polling), `node red/temporada.mjs` (divisions). They import the real rules and change nothing in the repo.
