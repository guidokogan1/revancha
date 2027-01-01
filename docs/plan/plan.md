# The structure of Bola Fútbol

31/12/2026. One plan out of four studies: `historia.md` (career and money), `online.md`, `pantallas.md` (screens, practice, words), `plata.md` (real money). Where they disagree, **this file wins**.

## The idea in one line

You have a neighbourhood club. In **Historia** you make it grow, in **Online** you measure it against people, in **Partido rápido** you play without consequences, in **Práctica** you learn the moves.

| World | Against | What moves | What it gives | Your club counts |
|---|---|---|---|---|
| Historia | the machine | nivel, endless | coins, new grounds, balls and shirts | yes, fully |
| Online | people | división, 10 to 1, then stars | half the coins of Historia, trophies and looks | yes, a little |
| Partido rápido | the machine | nothing | nothing | only if you pick "Los míos" |
| Práctica | drills | a check per drill | nothing | no |

One wallet, one club, one save. Coins are only earned by playing. Strength never costs real money.

## Conflicts between the studies, settled

1. **Words.** Historia has *niveles*, each with a name (Nivel 3, Zonal). Online has *divisiones*. The career study said "División"; replaced everywhere.
2. **Season.** A nivel is: win 3 before losing 3, then the final. Losing never takes away coins, players, works or level. Lose the final and the next try starts with one win. While you stay in a nivel its rivals are the same clubs, and the one that knocked you out is named when it comes back.
3. **Squad.** You swap players; the one who leaves goes in part payment. This drops today's bench. *Guido decides* (question 1).
4. **Online coins.** Measured in `eco/cruce.mjs`: paying 50% of a Historia match stays close to the base even at three online matches per Historia match. At one online match per Historia match, 100% is also safe; at three, a weak player ends with 26 matches of income in hand. So 50%, no gate money, no daily cap. Bots only. Said openly on the Online screen: your club grows in Historia. Prices and ceilings hang from the nivel, so somebody who only plays online stops growing around fuerza 65 and lives off the floor each division lends.
5. **Rewind.** Guido asked for 10 a day and selling more. Changed, because ten in one match turn a 27% match into 86% while one turns it into 36%. One per match, Historia only, free, never sold, never bought with coins. The retry is drawn again, so you do not know the answer. Label: "Repetir la jugada". The +15% for not using it is dropped at first: one rule less (it would not break the money).
6. **Final.** Same length as any match for now. Longer matches need new moments first (today, past the first minute, the rival almost stops attacking), so 2 and 3 minutes arrive together in Partido rápido, and only then is a longer final worth trying.
7. **Sponsor.** One per try at a nivel: two offers the first time, and on a repeat the last one stays unless you change it from Estadio. No tab. The board shows on your ground.
8. **Doors in Mi club.** Three: Equipo (tabs Equipo and Fichajes), Estadio, Vestuario.
9. **Taps.** Someone who has played sees "Seguir" on Inicio and lands on the next match. "Jugar" opens the four worlds.
10. **Strength online.** Clamped by division (50 to 102). It only changes the size of the keeper's ring, at most 4, 6 or 8%: between equal players the stronger club wins 53, 56 or 58 of 100.
11. **Copa del Finde.** Everybody with equal strength. It is the one place that says who plays best. *Guido can overturn it.*

## Historia

- **Ladder:** Barrio, Vecinal, Zonal, Regional, Provincial, Tercera, Segunda, Primera, Continental, Mundial, then Leyenda 1, 2, 3… From there, every five levels the ground changes in a way you can see (sky, flags, club colours, a new stand), and the final is played at El Coloso with the full house. Halcones wait in the final at 1, 5, 10 and every 5 after.
- **Loop:** match, coins, one decision (team or stadium), next match. A nivel takes about 7 minutes.
- **Stadium:** one road of 14 works through the five grounds that exist, then endless enlargements. Only the next work is shown. It gives more people (coins) and up to +3 strength with a full house. You always play at your own ground; the final is one ground up, so you see the next prize.
- **Players:** train +5, or sign one of three. Price rises steeply above your level's average and stops at +15, so money never plays for you.
- **Sponsors:** Fijo (0.4 M a match), Por triunfo (0.7 M a win), Por ascenso (4 M if you go up). From nivel 2.
- **Shirts and balls:** no advantage. Most are bought with coins, some only earned (finals, grounds, Halcones).
- **Money:** `M = 20 + 5 × (nivel − 1)`. Win 0.9 M, loss 0.4 M, goal 0.1 M, gate up to 1 M, promotion 2 M. Full table in `historia.md` § 7.

**Start tuned after the review** (`eco/inicio.mjs`): `base` gains `0.45 × e^(−(nivel − 1) / 6)`, 30% of that at nivel 1, and strength weighs 0.035 instead of 0.024. Without it, spending well hardly showed early. Now a normal player who spends well wins 81% of matches 11 to 30 against 67% for one who never spends, and 74 against 52 in matches 31 to 60. In the original tuning: 89 against 80 and 75 against 58.

Simulated careers, 200 each, before that change: a purchase every 3.6 / 2.7 / 1.9 matches (weak / normal / great); coins in hand under 3 matches of income up to match 200. With the new start, at match 100 a normal player is around nivel 15, a weak one 9, a great one 22. The win model is an assumption that fits the bots, not people.

## Online

- **Buscar rival:** 15 seconds looking for a person; then an offer to play the team of a real club, driven by the machine, and it says so. That counts for the season only from División 10 to 7.
- **Season:** ten matches, up or down by wins.
- **Invitar a un amigo:** today's link, equal teams, counts for the clásico, pays no coins.
- **Copa del Finde:** 7 matches at most, only people. Built open from the first day, after 3 online matches (`docs/online.md`).
- Turn based, as now. No rewinds, no chat; strangers see a club name built from lists.
- Free store: about 40 to 50 online matches a day for everybody together. 100 a day is about USD 2 a month.

## Partido rápido

Four rows with defaults, one tap plays: Duración (1, 2, 3 minutos), Cancha (five, or Sorpresa), Pelota (all), Jugadores (Los míos, Flojos, Buenos, Cracks). Cracks must feel better in the hand: your players shoot, dodge and save with more ease, and the rivals are cracks too. The formula in `pantallas.md` § 3 does the opposite (it only makes the match harder) and is discarded.

## Práctica

Six groups, 18 drills: Tiros, Pases, Gambeta, Quites, Atajadas, Pelota parada. Watch it once, do it three times, the third without help. 16 use moves that exist; Pared and Cortar el pase need building.

## Help and tutorials

- **In a match the game may say what happened, never what to do.**
- Each gesture is taught the first two times ever, then only in Práctica. The timing ring of the tackle and the save ring go away after that.
- Before they go, the rival's body has to announce the moment, or tackles become unfair. Check: the ordinary robot still wins 4 of 10 tackles at nivel 1.
- The club has one-line first times (coins, training, signing, work, sponsor, wardrobe, online), one at a time.

## Real money

- Never sold: coins, players, rewinds, packs, waiting less. The line: "Lo que se paga cambia cómo se ve tu club, no cómo juega."
- First product, when there are people: **Carnet de socio**, once, about ARS 4,900 or USD 3.99, looks only.
- Expected, guesses on old data: USD 5 to 55 a month with 1,000 monthly players, 55 to 554 with 10,000. Charging starts costs of about USD 20 to 50 a month. Covers itself around 1,800 monthly players.
- So: first make people come back. Do not build payments now.

## Why open it tomorrow

A ladder with a shop is not enough. Three cheap reasons, all with what exists:
- **The end screen always names the next thing you can see:** "Te faltan 40 para las luces", "Mañana, la final con Halcones".
- **Grudges.** The club that knocked you out comes back by name, with the score.
- **El partido del día.** One rival, the same for everybody, one official try, a result to share as text. No streaks.

## Order

Every step ships alone, leaves the game working and is balanced with only what it has. A door appears when there is something behind it.

| | Step | Why here |
|---|---|---|
| 1 | **Menus.** Inicio, Jugar, Mi club with Equipo and Fichajes, Seguir. Nivel in Historia, División in Online | Everything hangs from it. No new rules |
| 2 (done, 31/12) | **Do not lose the club.** Private link, six letters to change phones, a copy on the server with a version; two phones: ask which one stays | On iPhone, Safari can delete the save after seven days of use without visiting |
| 3 (done, 31/12) | **Historia and Estadio together.** Named levels, 3 wins and a final, new prices and ceilings, the road of works. Old saves convert, with one notice: "Cambió la escala. Tu equipo vale lo mismo." | The heart. Separated, the money does not balance: without works a weak player buys every 7 matches. Together, without sponsors or looks, every 2 to 3 |
| 4 (done, 31/12) | **Sponsors, Vestuario, Partido rápido** with pitch, ball and players. Partido del día | The second destination for the coins |
| 5 (done, 31/12) | **Online:** divisions and Buscar rival, still with equal teams. How it ended: `docs/online.md` | Half of what Guido asked. Needs no crowd |
| 6 (built 01/01/2027) | **Práctica** in six groups; then help leaves the matches; Repetir la jugada; 2 and 3 minutes | First a place to learn, then demand |
| 7 (Copa built 01/01/2027) | **Copa del Finde**. The Carnet waits, see `plata.md`. **Your team counts online** still needs 200 real matches | Needs people |

## What nobody knows yet

- How often people win: everything was measured with bots.
- Whether tackles stay fair without the ring.
- Whether the start has the right difficulty. The dial is `base(nivel)`.
- Nothing was tried on two real phones.

## Decided by Guido (31/12/2026)

"Dale con las tres":

1. **Rewind:** one per match, Historia only, free, never sold.
2. **Players:** swap, one in and one out. No bench to collect.
3. **Copa del Finde:** equal teams.

Step 1 (menus) is built; see `docs/jugada.md`, "Menus".
