# Historia: career, stadium and money

> One of the four studies behind [plan.md](plan.md). Where they disagree, plan.md wins.

Plan, 31/12/2026. Numbers come from the simulator in `eco/` (`node table.mjs 200`, `sens.mjs`, `extra.mjs`; full output in `out.txt`, `sens.txt`, `extra.txt`). It imports the live `liga.js`; that pulls in only `gente.js` and `datos.js`, no graphics.

## Decisions

1. **"Torneo" becomes "División". A season fits in one sitting:** win 3 before losing 3, then the final. Win the final, go up. 3 to 6 matches, 4.2 on average.
2. **Losing never takes anything away.** No relegation, no lost coins, no lost works. You repeat the season; lose the final and the next one starts with one win already in.
3. **One money question: team or stadium.** Each has one next step with one price. Sponsor is one tap per season. Nothing else costs thought.
4. **The stadium is a single road of works, not a menu of parts.** Two works, then a move to the next ground, through the five grounds that exist.
5. **Players are swapped, not collected.** Your starter goes in part payment. No bench, no selling, no squad management.
6. **Every price is tied to the division**, so division 5 and division 50 feel the same.
7. **Strength over your division gets expensive, then stops** (+15). Money helps; it cannot win for you.
8. **Matches stay at 40 s, the final lasts 60 s.**
9. **Coins never buy rewinds, and rewinds never buy coins.** Shirts and balls give no advantage.

## 1. The club's story

### Season

- Five league slots plus the final. Header: `División 3, Regional`. Progress: three circles to fill and a cup; losses are three small crosses.
- 3 wins opens the final. 3 losses ends the season.
- **Win the final:** promotion prize, new division, ceremony (R12, about 3 s).
- **Lose the final:** `Se escapó. La próxima arrancás con un triunfo.`
- **3 losses:** `Este año no fue. Los de la división ya los conocés.`
- **Quiet help, as today's `beat`:** each loss in a row makes the next match a little easier (up to 3), and each season repeated in the same division makes it easier until you go up. It is not shown.
- There are no draws today (penalties decide), so the season needs no points table.

### Divisions

| | Name | Final against | What is new |
|---|---|---|---|
| 1 | Barrio | Halcones | First work, first player |
| 2 | Vecinal | Titanes | First sponsor |
| 3 | Zonal | generated | Move to Club Social |
| 4 | Regional | generated | |
| 5 | Provincial | Halcones | They went up too |
| 6 | Tercera | generated | Move to Municipal |
| 7 | Segunda | Titanes | |
| 8 | Primera | generated | |
| 9 | Continental | generated | Move to La Caja |
| 10 | Mundial | Halcones | First big ending |
| 11 on | Leyenda 1, Leyenda 2, … | Halcones every 5 | El Coloso at 12 |

**Infinite rule:** after 10, the name is `Leyenda (d − 10)`. Everything comes from `d`: rivals, prices, grounds. Halcones at 1, 5, 10, 15…; Titanes at 2, 7, 12… This is the rule `known()` already uses.

**Halcones' arc:** they are the only rival who climbs with you. Reuse `STORY` and `BEATS`, with "torneo" changed to "división". Div 1: `El año pasado Halcones nos ganó la final.` Div 5: `Halcones también subió. Mirá vos.` Div 10: `La final del mundo. Adiviná contra quién.` Later: one line from the existing list.

**Milestones** (each gives a shirt or ball, never coins): first final won, each new ground, divisions 5 and 10, every Halcones final, and 25, 50 and 100 wins.

### First 15 minutes

Assumption: a match takes about 1 minute (the docs say so) plus 35 s of menus. Coins are what a two-goal win pays.

| Min | What happens | What the player learns |
|---|---|---|
| 0:00 | Three story lines, then straight to the match | Who the enemy is |
| 0:20 | Match 1 against Galgos at El Potrero, no tips | |
| 1:30 | Wins 38. With the 60 the barrio collected, has 98 | Winning pays |
| 1:45 | Stadium opens once: `Hay gente que mira desde la vereda. Hacé una tribuna.` **Tablones, 80** | Stadium: more people, more coins |
| 2:10 | Match 2, Tornado. Planks and fans are there | The purchase shows |
| 3:30 | Match 3 | |
| 4:45 | Has about 100. Team opens once: `Tu arquero tiene 50. En la final hay 55.` Buy cheap now, or save for training (130) | Team: one part gets better |
| 5:15 | **Final against Halcones** at the next ground up, 60 s | What you could have |
| 6:45 | Goes up: prize 40, ceremony, `División 2, Vecinal` | Promotion |
| 7:15 | First sponsor: two offers, one tap | Safe or brave |
| 7:45 | Season 2. The first defeat usually lands here or in season 3 | Losing still pays |
| 11:00 | Second work or first training; the choice is now real | Team or stadium |
| 14:00 | Final against Titanes, or `la próxima arrancás con un triunfo` | |
| 15:00 | Division 2 or 3, two or three purchases made, sponsor signed | |

One first-time tip per purchase type, only when the player can pay. Never during a match.

### Later

- **A 5 to 7 minute session:** open, one season (3 to 6 matches), one or two purchases, a new sponsor. The natural stopping point is the end of the season.
- **Day 7** (about 25 matches at 3 or 4 a day): normal player in division 6, just arrived at Municipal. Weak: division 4. Great: 7. Halcones have been back once.
- **Day 30** (about 100 matches): normal in Leyenda 6 with El Coloso finished; weak in Mundial, about to reach El Coloso; great in Leyenda 12. From here the pull is Halcones, records, looks and Online.

## 2. The stadium

One screen, your ground in 3D, one button: **`Construir tribuna, 80`**. Only the next work is shown.

| Work | Opens at div | What you see | Price |
|---|---|---|---|
| 1 Tablones | 1 | A low stand, first fans | 80 |
| 2 Carteles | 2 | Boards with your sponsor | 100 |
| **3 Club Social** | 3 | New ground | 210 |
| 4 Segunda tribuna, 5 Luces | 4, 5 | Another side, towers | 140, 160 |
| **6 Municipal** | 6 | New ground | 315 |
| 7 Cabecera, 8 Tribuna llena | 7, 8 | Behind the goal, more fans | 200, 220 |
| **9 La Caja** | 9 | New ground, at night | 420 |
| 10 Techo, 11 Palcos | 10, 11 | Roof, upper rows | 260, 280 |
| **12 El Coloso** | 12 | New ground | 525 |
| 13 Bandeja alta, 14 Pantallas | 13, 14 | Upper tier, big screens | 320, 340 |
| 15 on, Ampliación N | N | Only the count of people | 4 × base |

- **What it gives, always both:** more coins per match, and up to **+3 strength** when full (`Con la cancha llena, todos juegan mejor`).
- **Rule:** each division brings more people. Every work you are behind leaves 20% of them outside. The screen says it: `Quedan 120 afuera.` You cannot build further ahead than your division.
- **The five grounds today** follow the tournament number. They would follow your works instead: you always play the league at your own ground. **The final is one ground up**, so the player sees the next prize before paying for it.
- **Feasible:** `gradas.js` already has rows, sides, fans, towers, roof, upper tier and screens as parameters, for the clay look. El Potrero has none (`null`) and needs a small stand. `noche.js` (Retro) builds its own and needs the same steps; I did not check how much work that is. Phase 1 can ship the five grounds and the money, with only fan density changing between works.
- No worn grass, upkeep or ticket price. The old version had them and it became "muy complejo".

## 3. Players

- **Train:** +5 to one player, always. As today.
- **Sign:** three players per match, each compared with who he replaces: `Molina 63 por Paz 55, 210 monedas`. Paz leaves. The price covers only the difference, with luck between 0.85 and 1.30, so there are bargains and bad deals.
- **When each is better:** training is steady; signing jumps 3 to 12 points at once and catches up after a stadium spree. "Hábil" players stay a reason to pay more (+20%, not simulated).
- **Ceiling:** the division average is `50 + 2(d−1)`. Up to +5 over it costs normal, then the price doubles every 5 points, and at +15 it stops. Copy: `Ya es figura en esta división. Subí y sale menos.`
- **Why not collect a squad like Ultimate Team?** Five positions, one of each: a bench is only a queue. If Online needs a collection later, add it there first.
- **Who you lose:** the starting five are characters. Ask once: `Paz se va del club. ¿Seguro?`

## 4. Sponsors

From season 2. When a season starts: **two offers, one tap, one season.** `Seguir con VASA` is the default.

| Type | Pays (M = division base) | Best for | Copy |
|---|---|---|---|
| Fijo | 0.4 M a match | Win rate under 58% | `10 por partido, pase lo que pase` |
| Por triunfo | 0.7 M a win | 58 to 75% | `18 por cada triunfo` |
| Por ascenso | 4 M if you go up | 75% or more | `100 si subís` |

Expected per season, in M (fijo / triunfo / ascenso): at 50% wins 1.85 / 1.6 / 0.8; at 65% 1.9 / 2.1 / 1.7; at 80% 1.8 / 2.5 / 2.7. Two of the three types appear each time. The logo goes on the Carteles.

**Honest size:** a career without sponsors ends 4 to 11% lower. They are flavour and one small bet, not a pillar. Brands: Ferretería Don Mario and Pizzería La Gloria at the bottom, then Berton, Grabarido, McRondal, Santardes and VASA.

## 5. Looks

- **Shirts** (8 wool colours × 5 designs), **balls** and, later, goal celebrations. No advantage, and the shop says so once.
- **Bought:** 48 items, `60 + 30 × items already owned`. **Earned:** the milestone ones, never for sale.
- **They have a job:** they take the coins a stuck player cannot use. Without them, a weak player holds 6 matches of income at match 400 instead of 3.
- If real money ever comes, it goes here first. Quick match can use everything you own.

## 6. Match length

Keep **40 s**. The season depends on it: 4 matches in about 7 minutes. **Final: 60 s**, because one lost final costs a season and more plays mean less luck (not simulated). The 1, 2 and 3 minute options belong to Partido rápido. A longer league match would need every price recalculated.

## 7. The money

**M(d) = 20 + 5 × (d − 1)**. Coins are whole numbers; prices round to 5.

| Source | Formula | Division 1 | 5 | 10 | 20 |
|---|---|---|---|---|---|
| Win / loss | 0.9 M / 0.4 M | 18 / 8 | 36 / 16 | 59 / 26 | 104 / 46 |
| Goal (max 5) | 0.1 M | 2 | 4 | 7 | 12 |
| Gate, every match | M × fill | 20 | 40 | 65 | 115 |
| Promotion | 2 M | 40 | 80 | 130 | 230 |
| Sponsor | section 4 | – | 16 / 28 / 160 | 26 / 46 / 260 | 46 / 81 / 460 |

`fill = clamp(0.8 ^ (d − works), 0.15, 1)`. Start: 60 coins. Practice, Partido rápido and watching pay 0.

| Sink | Formula |
|---|---|
| Train +5 | `5 × (20 + 2.5 × (n − 47.5)) × dear(n + 5)` |
| Sign n0 → n1 | `(n1 − n0) × (20 + 2.5 × ((n0 + n1) / 2 − 50)) × dear(n1) × luck` |
| Work w | `4 × M(w)`; a move (3, 6, 9, 12) `7 × M(w)` |
| Look | `60 + 30 × owned` |

`dear(n) = 2 ^ (max(0, n − average(d) − 5) / 5)`. Nothing above average + 15.

**Difficulty:** `hard = base(d) + clamp(0.024 × (rival − yours − 3 × fill), −0.43, 0.6) − help`. `base` is today's curve, unchanged. Rivals: `average(d) ± 2`; final `+5`. Help: 0.07 per loss in a row (max 0.21) + 0.1 per repeated season (max 0.7). Today strength weighs 0.016 a point; 0.024 makes a purchase felt.

### Targets, set before tuning

| Target | Result | |
|---|---|---|
| A purchase every 2 to 4 matches | weak 3.6, normal 2.7, great 1.9 | Great just under. The first 50 matches run at 1.6 to 2.1, on purpose |
| Balanced spender holds under 3 matches of income | up to match 200: 0.8 to 2.6. At 400: 3.4 / 2.2 / 1.5 | Weak misses slightly at 400 |
| No dead ends | A terrible player (32% wins) still reaches division 8 and buys every 6 matches. Coins never go negative | Holds |
| One-sided spending is never the best | Normal, division at match 400: balanced 40, only players 37, only stadium 21, never spends 20 | Holds, but players-only is close behind |
| A hoarder can come back | Saves 100 matches, then spends: 22 against 26 at match 200, 37 against 40 at 400 | Holds |

### Balanced spender, average of 200 careers

| Match | Weak: div, wins, coins (matches in hand) | Normal | Great |
|---|---|---|---|
| 5 | 1.8, 88%, 56 (1.2) | 2.0, 99%, 42 (0.8) | 2.0, 100%, 40 (0.8) |
| 20 | 3.9, 70%, 86 (1.1) | 5.3, 93%, 88 (0.8) | 5.9, 99%, 100 (0.8) |
| 50 | 6.8, 59%, 150 (1.5) | 10.4, 75%, 155 (1.0) | 12.6, 94%, 146 (0.7) |
| 100 | 10.5, 53%, 324 (2.3) | 16.5, 66%, 279 (1.2) | 22.4, 82%, 281 (0.8) |
| 200 | 16.2, 47%, 513 (2.6) | 26.1, 57%, 722 (2.2) | 37.9, 74%, 565 (1.1) |
| 400 | 24.7, 39%, 949 (3.4) | 39.7, 52%, 1027 (2.2) | 65.7, 71%, 1250 (1.5) |

Division at match 50 / 100 / 200 / 400 by style:

| Style | Weak | Normal | Great |
|---|---|---|---|
| Balanced | 7 / 11 / 16 / 25 | 10 / 16 / 26 / 40 | 13 / 23 / 38 / 66 |
| Only players | 7 / 10 / 15 / 23 | 11 / 16 / 25 / 37 | 13 / 23 / 38 / 62 |
| Only stadium | 6 / 8 / 11 / 13 | 9 / 12 / 15 / 21 | 11 / 16 / 22 / 31 |
| Never spends | 5 / 7 / 10 / 13 | 8 / 11 / 15 / 20 | 11 / 16 / 22 / 31 |

Time in one division, median / worst 10%: weak 16 / 27 matches, normal 9 / 18, great 5 / 10.

### What is broken today

- **Spending all of it works; the pile is not the problem** (0.3 to 2.2 matches in hand if you train after every match). What is missing is anything else to want.
- **No ceiling:** at match 400 a weak player is 41 points above his rivals and still wins 18%. The number grows and means nothing.
- **Hidden shortcut:** taking five players from 50 to tournament strength by signing costs 3.5 times less than by training at tournament 10, and 12 times less at 40. The best play is to save and ignore the team. Paying by the difference closes it.

### The assumption underneath: who wins

I assume `win = 1 / (1 + e^((hard − skill) / 0.2))`, with skill 0.5 weak, 1.0 normal, 1.5 great. I checked it by running the repo's own bots on today's build, 22 to 40 matches a cell:

| Bot wins (model) | Tournament 1 to 5 | 12 | 30 |
|---|---|---|---|
| Beginner | 95% (about 85%) | 16% (11%) | 0% (1%) |
| Casual | 100% (99%) | 61% (60%) | 13% (15%) |
| Good | 100% (100%) | 97% (95%) | 70% (68%) |

It fits bots. **People win less than bots, and nobody has measured by how much.** The model also uses the team average, while the game looks at the player involved in each play.

Sensitivity, weak / normal / great (100 careers each, so the base differs slightly from the table above):

| Change | Buys every | Matches in hand at 400 | Division at 400 |
|---|---|---|---|
| Base | 3.6 / 2.7 / 1.9 | 3.1 / 2.2 / 1.5 | 25 / 40 / 66 |
| Everyone plays worse (−0.3) | 4.2 / 3.2 / 2.4 | 3.7 / 3.0 / 2.2 | 19 / 30 / 49 |
| Everyone plays better (+0.3) | 3.0 / 2.3 / 1.6 | 2.7 / 1.9 / 0.9 | 33 / 54 / 81 |
| More luck (0.3) | 3.5 / 2.8 / 2.0 | 2.9 / 2.1 / 1.7 | 25 / 39 / 61 |
| Without the rising price | 2.9 / 2.2 / 1.7 | **13.5 / 10.0** / 0.8 | 27 / 44 / 70 |
| Without help for losers | 4.4 / 2.9 / 2.0 | 4.3 / 2.5 / 1.7 | **15** / 31 / 62 |
| Rewinds worth +0.2 skill (a guess) | 3.2 / 2.4 / 1.7 | 3.0 / 2.2 / 1.1 | 30 / 49 / 77 |

The economy holds when the skill guess is wrong; the **speed of the climb** does not. The rising price is the one piece that cannot be removed. Rewinds are worth about 20% more divisions, so sold without limit they are pay to win. My position: one per match, whether free or paid.

## Building it

1. **Money and seasons:** new formulas and season counter in `liga.js`, "división" in the copy, sponsor card. Same screens.
2. **Stadium:** one screen, grounds follow works, final one ground up.
3. **Looks**, then the in-between works drawn in both looks.

**Old saves:** division = tournament; works = tournament − 1 (max 14); each player keeps his distance from the old average, limited to ±10; coins stay. Bench players are sold at today's price.

**Online:** use strength relative to the division, not the raw number, which has no limit. Online should pay looks, not coins: any coin source outside this table breaks the proof.

## Doubts

- **Too easy at first.** In the model a normal player wins 93% up to match 20. First thing to watch with real people; the dial is `base(d)`.
- **Mundial may come too soon:** around match 45 for a normal player, about 75 minutes of play. Asking for 4 wins instead of 3 barely slows it (division 9.1 instead of 10.4 at match 50), so the lever is again `base(d)`.
- **Strength passes 99** at division 26. Fine for me, strange for a FIFA fan.
- **The stadium earns its place narrowly** (5 to 8% more divisions than players-only at match 400, almost nothing before match 100). It must win by being seen. If it is not beautiful, nobody will need it.
- **Swapping loses the pleasure of a full squad.** If Guido wants the collection, that is the one decision here to reopen.
