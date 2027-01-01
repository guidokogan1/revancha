# Money, rewinds and retention: Bola Fútbol

> One of the four studies behind [plan.md](plan.md). Where they disagree, plan.md wins.

31/12/2026. Written by the sceptic. **[F]** = checked today in the code or a source; **[G]** = my guess. I am not a lawyer or an accountant: section 4 is a list of things to take to one. Web pages could be searched but not opened here, so every price needs one look at the live page before it is used. Exchange used: ~ARS 1,653 per USD ([MEP close, 28/12](https://www.rava.com/cotizaciones/historico/dolar-mep/2026/12/28/)).

## Decisions

1. **Build the rewind, never sell it.** Name: **Moviola**. Historia only, **1 per match**, no bank, no daily counter, no ads, no coins.
2. **10 a day is too many.** All ten in one match turn a 27% match into 86%. One turns it into 36%.
3. **Money buys looks, never strength.** Coins are never for sale: coins buy players, and Guido wants the club to play online. Selling coins would be selling online wins.
4. **First product: one "Carnet de socio"**, paid once. ARS 4,900 at home, USD 3.99 abroad. No season pass until there are 3,000 monthly players.
5. **Today it is not worth charging.** At 1,000 monthly players expect USD 5 to 55 a month, against USD 20 to 50 of fixed costs. Break-even is about 1,800 players, meaningful money about 12,000.
6. **Before any payment:** know who comes back (there is no analytics in the game), and stop losing saves (they live only in the browser).

## 1. The Moviola

### What other games teach

| Game | How it works | Lesson |
|---|---|---|
| Race Driver: GRID | Flashback goes back up to 10 s, [limited by the difficulty setting](https://www.gamesradar.com/race-driver-grid-retrospective). In Autosport, [choosing fewer pays better](https://www.trustedreviews.com/grid-autosport_Games_review). Legends: [three per race](https://tvtropes.org/pmwiki/pmwiki.php/Videogame/GridLegends) | The right model: free, few, and skipping it is rewarded |
| Forza Horizon 3 | [+15% earnings with rewind off](https://www.gamepressure.com/forzahorizon3/difficulty-level-and-damage/zc9201) | A bonus for not using it feels better than a fine |
| Score! Hero 2 | [One free a day, then 10 Bux each](https://www.levelwinner.com/?p=44775); the first game also gave one [for a 30 s ad](https://www.pocketgamer.com/score-hero/score-hero-a-game-of-pass-and-no-moves/). Losing a try costs energy | This is Guido's idea. It sells because failing costs energy, and he already banned energy |
| Candy Crush | Extra moves [at $0.99](https://apps.apple.com/us/app/gmail-email-by-google/id553834731), offered when you fail | Players rated near misses [the most frustrating result, with the strongest urge to go on](https://link.springer.com/article/10.1007/s10899-016-9633-7) (60 players). The study did not measure buying |
| Retro Goal | Was [10 matches free, then unlock](https://apps.apple.com/app/id1535765855); later [career went free with optional extras](https://www.pocketgamer.biz/f2p-scores-a-win-with-retro-goals-monetisation-strategy-changes) | Closest cousin. It sells the game and extras, not a retry |

### Why selling it is a bad deal, not only a bad look

- **It has almost no value here.** A lost Historia match costs about a minute: you replay the same tie, get consolation coins, and the next try is slightly easier (`settle` and `pity` in `liga.js`) **[F]**. To sell retries he would first have to make losing hurt. That is energy by another name.
- **It taxes the worst players.** The expert goes from 97% to 99%; the casual at tournament 30 is the one who would pay.
- **It appears at the angriest second**, to a public with many minors.
- **It breaks what he asked for:** "ya tenés que ser bueno". A bought retry says the opposite.

### Numbers

I ran the game's own `bots.mjs` today (7 to 10 matches per cell, small) to get success per play, then simulated 50,000 matches per cell, adjusted so that zero rewinds matches the bigger table in `docs/jugada.md`. Assumes the retry is as hard as the first try, and the bot spends it on the first conceded goal or missed shot.

| Match won | None | **1** | 2 | 3 | 10 in one match |
|---|---|---|---|---|---|
| Beginner, tournament 12 | 25% | **35%** | 44% | 54% | 90% |
| Casual, tournament 12 | 76% | **88%** | 94% | 97% | ~100% |
| Casual, tournament 30 | 27% | **36%** | 44% | 52% | 86% |
| Good, tournament 30 | 81% | **88%** | 92% | 95% | 99% |
| Expert, tournament 30 | 97% | **99%** | 100% | 100% | 100% |

- One Moviola saves the casual at tournament 30 about one replay per tie: 3.8 tries become 2.8.
- Ten a day is not a limit. Spread over eight matches it is more than one each; saved for a final it wins the final.
- A person who learns from the replay will gain more than the bot. **[G]** Real effect at one: +5 to +15 points. Raise `hardness` only if measured, never in advance.

### The rules

- **Where:** Historia. Not Online (the server decides each play, `online/arbitro.js`, so it would also be a cheat). Not Partido rápido (press "Otra vez"). In Práctica repeating is already free and unlimited, with no Moviola.
- **What it repeats:** a goal against, or your own shot that did not go in (open play, corner, free kick). Not a ball lost while running: it happens three or four times a match and the button would never leave. Not the penalty shoot-out.
- **How many:** 1 per match, finals included. It does not accumulate. If used, the button is gone for that match.
- **The retry is a new play, not a known answer.** Same spot, players, clock and difficulty, but the shooter's side, the feints and the keeper's start are drawn again. Otherwise he knows where the shot goes and saves it always. This is the rule that stops trivial wins.
- **You accept the second result,** even if it is worse. No second chance at the second chance.
- **It counts as a win:** same progress, same coins, no asterisk on the table. Winning without it pays **+15% of the prize**, and a cup won without it in any match keeps a small mark in the trophy room. The economy plan must count this 15% as normal income, not as extra.
- **Later knob:** if tournament 1 to 3 proves too hard for new people, give two there. Do not touch the rest.

### The moment and the copy

It appears 0.6 s after the ball stops, over the play, as one small button at the bottom. The clock and the whistle wait. It fades by itself in 3 s: not touching it means no. It never covers the score, never comes after the final whistle and never says "casi".

| When | Copy |
|---|---|
| First time ever (a sheet, game stopped) | Title: **La moviola** · Text: "Volvés a esta jugada y la jugás de nuevo. Tenés una por partido." · Buttons: **Repetir la jugada** / Seguir así |
| After that, the button | **Repetir la jugada** |
| While going back (1 s, the recording runs backwards) | "Moviola" |
| Final screen, used | "Usaste la moviola" |
| Final screen, won without it | "Sin moviola: +6" (the real number) |
| Already used | Nothing. No grey button, no "te quedaste sin" |

"Moviola" is the old Argentine TV word for the slow replay: football, short, and it is literally what happens. The doubt is teenagers, so the button never depends on knowing it. Second choice: "La repe".

### Can the code do it?

**Real rewind of the free-running match: possible, not worth it now.** `Partido` is plain data. I copied its whole state with `structuredClone` 240 times during a simulated match: 0.1 ms each, about 4 KB, and two copies resumed identically every time **[F]**. But the drawn figures, camera, `lleva` (which holds direct references to the players) and the phase timers live outside it, so all of them would need restoring too.

**Repeating the play: cheap, build this one.** Every rewindable moment already starts from a clean function: `teeUp()` for a shot, `open('remate' | 'corner' | 'libre' | 'penal')` for the rest.

1. When a play starts, keep a copy of the match numbers (`us`, `them`, `time`, `list`, `facts`, `pushed`, `last`) and the entry data (who, where, which one).
2. In `final`, before `advance(tail)`, show the button. On touch, restore the copy and enter again.
3. `tape` already records up to 900 frames of poses. Play it backwards for a second as the effect. It holds pictures, not match state, so it can decorate the rewind but not perform it.

Traps: `land()` adds the goal before `final`, so the score must come back from the copy. In the last play `final` runs the clock to 90' and blows the whistle: it has to wait. A missed tackle flows into `remate`, so the retry is the save, not the tackle. The first-time hints in `libro.seen` stay as they are. Size: about half a day with its robot test **[G]**. Real five-second rewind: several days and a new source of bugs **[G]**.

## 2. What to sell, and what never

| Never for money | Why |
|---|---|
| Coins, players, training, signings, sponsors | They become strength, and strength goes online |
| Moviolas | Section 1 |
| Random packs, in any form | Already rejected; also section 4 |
| Speed-ups, energy, more matches | Already rejected |
| Anything the free game has today | Removing to resell breaks trust |
| A made-up currency ("gemas") | Prices are shown in pesos or dollars, as [EU consumer authorities ask](https://www.forbrukertilsynet.no/eng-articles/national-consumer-authorities-and-commission-take-action-on-harmful-practices-in-the-gaming-industry) |

**The line, in one sentence for the shop:** "Lo que se paga cambia cómo se ve tu club, no cómo juega."
**The test for every new idea:** if two equal players meet online and one paid, can anyone tell by the result? If yes, it is not sold.

Balls, shirts and stadium looks are part of Historia by Guido's own list, so **most of them are earned with coins** (aim for four of every five). The paid ones are extra designs, never the only nice ones.

| Product | ARS | USD | When |
|---|---|---|---|
| **Carnet de socio**, once: your name on a stadium flag, a third shirt with your own colours, one ball, a member crest, a second club slot | 4,900 | 3.99 | First sale |
| One stadium look (terrace flags, grass pattern, scoreboard) | 3,300 | 1.99 | After 30 carnets sold |
| One shirt or ball | 2,500 | 1.49 | Same, only through Mercado Pago |
| **Abono**, a season of looks, 8 weeks, no auto-renewal | 4,900 | 2.99 | 3,000+ monthly players and three seasons already run for free |

- Precedents: Retro Goal sells [an unlock bundle at $1.99 to $2.99](https://apps.apple.com/app/id1535765855). Vampire Survivors, a full game, [launched at $4.99](https://machineherald-io.pages.dev/article/2026-03/22-poncle-launches-vampire-crawlers-demo-as-the-vampire-survivors-studio-prepares-its-first-spin-off-for-an-april-release-across-six-platforms). Steam prices Argentina in [reduced dollars](https://steamdb.info/blog/steam-turkey-argentina-usd). So 4,900 pesos is the ceiling for a small web game, not a bargain; test 2,900 too.
- A pass is a promise of new things every two months from one person. An empty pass is worse than none.
- A second club slot is sold only inside the carnet, and the first stays free forever.

## 3. Reality check

**What sources say, none of them about a web football game:**
- [1.9% of mobile free-to-play players bought something in a month](https://gamedeveloper.com/business/just-1-9-percent-of-mobile-players-make-a-purchase-says-new-report) (old report). [0.5% in one studio's idle games](https://kolibrigames.com/blog/playing-is-engaging/) (2020).
- Payers spend about [$7 in 90 days in casual, $10 in midcore](https://gamedevreports.substack.com/p/appsflyer-app-monetization-in-2026).
- The closest and coldest one: a developer with [22,400 browser plays made $23.99](https://itch.io/t/2033799/can-you-share-your-stats-and-analytics-here?before=53). About one dollar per thousand plays.

A web page has no saved card and less trust than an app store, so I use 0.2% / 1% / 2% **[G]** and USD 3 per payer. Net of [Mercado Pago's 6.29% + IVA](https://www.mercadopago.com.ar/herramientas-para-vender/check-out?code=4SMG9), before other taxes:

| Monthly players | Payers (low / mid / high) | Net per month (low / mid / high) |
|---|---|---|
| 100 | 0 / 1 / 2 | USD 0.5 / 3 / 5 |
| 1,000 | 2 / 10 / 20 | USD 5 / 28 / 55 |
| 10,000 | 20 / 100 / 200 | USD 55 / 277 / 554 |

A one-time carnet sells once per person, so these hold only while new players keep coming.

**Costs that start with the first sale:** Vercel Pro [USD 20](https://vercel.com/docs/plans/pro-plan). Monotributo category A [ARS 49,527, about USD 30](https://www.iprofesional.com/impuestos/469207-monotributo-arca-escalas-topes-e-importes-desde-diciembre-2026), only if he is not already registered; ask him.
**Online costs before that:** `docs/online.md` estimates 1,200 matches a month fit in the free store. With [500,000 free commands](https://upstash.com/pricing/redis) that is about 417 per match. At five online matches per player, **240 monthly players fill it**. At 10,000 players it is about USD 42 by use, or a [flat plan from USD 10](https://upstash.com/docs/redis/overall/pricing).

| At the middle case | Monthly players needed |
|---|---|
| Covers Vercel only | ~720 |
| Covers Vercel and monotributo | ~1,800 |
| Leaves USD 300 a month | ~12,600 |

At the low case multiply by five. **Verdict:** as income it is not worth it before several thousand monthly players. As a signal ("ten strangers paid") it is worth it around 1,000. The scarce thing is players, not products.

**Another door:** game portals live on ads. Poki [splits 50/50 the players it brings](https://sdk.poki.com/faq.html). It brings an audience, but it means ads and its rules. Not now; revisit if organic growth stalls under 500 a month.

## 4. What selling requires

**Taking money from Argentina**

| Option | Status | Use |
|---|---|---|
| Mercado Pago Checkout Pro | Works, 6.29% + IVA for money at once, 1.49% + IVA at 35 days. [Refunds by API](https://www.mercadopago.com.br/developers/es/reference/online-payments/checkout-pro/create-refund/post) | **First and only at the start.** Foreign cards: contradictory sources, not verified |
| Lemon Squeezy | **Closing.** [No new stores since 16/11/2026, stops on 31/3/2027](https://checkoutpage.com/blog/lemon-squeezy-shutting-down) | Discard |
| Paddle (it is the legal seller and handles foreign taxes) | [5% + 50¢](https://checkoutpage.com/blog/paddle-pricing), pays by wire or Payoneer [from USD 100](https://www.paddle.com/help/start/intro-to-paddle/when-and-how-do-i-get-paid). [Lists Argentina](https://developer.paddle.com/concepts/sell/supported-countries-locales) for buyers; accepting an Argentine seller and a small game: **not verified** | Abroad, later. The 50¢ takes 17% of a USD 3.99 sale and 38% of a USD 1.49 one |
| Stripe | An [undated source](https://osome.com/uk/blog/stripe-argentina-verified-account) says no accounts for Argentina; the 2025-26 news is about sending payouts there. Not confirmed | Discard for now |

**Hosting.** Vercel's free plan is for [non-commercial personal use only](https://vercel.com/docs/limits/fair-use-guidelines). The day a payment button exists he needs Pro, donations probably included (not verified). A "Quiero ser socio" test button without payment is a grey area: ask Vercel or move to Pro first.

**Accounts.** Nobody can be charged for something that lives in `localStorage`. Minimum: a purchase tied to an email, a recovery link, the save copied to the server. No password. The server says what each club owns, never the phone.

**Consumer rules, Argentina.**
- Every distance seller must show the [Botón de Arrepentimiento and Botón de Baja in the first screen, without registering](https://beccarvarela.com/novedades/disposicion-n-954-2025-actualizacion-integral-de-la-normativa-sobre-contratacion-a-distancia-derecho-de-arrepentimiento-y-baja-de-servicios/) (Disp. 954/2025). Ten days to regret.
- [Article 1116](https://codigocivilonline.com.ar/articulo-1116/) excludes files delivered electronically for immediate permanent use. Whether a shirt inside a game counts is unclear. **Do not argue it: refund within ten days, no questions, the item disappears.**
- Selling no subscriptions keeps the cancellation problem small.

**Minors.** Small everyday contracts by a minor are [presumed approved by the parents](https://leyfacil.com.ar/codigo-civil-y-comercial/articulo-684/) (art. 684), and Mercado Pago has [accounts from 13 with an adult](https://www.lanacion.com.ar/economia/como-tener-mercado-pago-si-soy-menor-de-18-anos-nid25062024/). That is not a permission to push. Rules: "Si sos menor, pedile permiso a un adulto" before paying, a cap of ARS 15,000 per club per month, no countdowns, no sale after losing. Storing emails brings personal-data duties: ask the lawyer.

**Loot boxes.** Brazil's ban for games minors are likely to use is [in force since March 2026](https://www.mattosfilho.com.br/en/unico/brazils-eca-digital/). In Argentina I found [bills](https://rest.hcdn.gob.ar/web/proyectos/292896/adjuntos/106517), not a law. Selling nothing random closes the subject.

**Two risks specific to this game.**
- **Parody brands** (VASA, McRondal, Santardes, Berton, Grabarido). A joke in a free game is one thing, in a shop another. Before the first sale, use only invented barrio sponsors, and none on a paid item.
- **Licences.** The old classic game uses LPC sprites, some [CC-BY-SA and GPL](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator) (`art/CREDITS.md`). Never sell anything derived from them. Audit every font, sound and texture first.

## 5. Coming back without tricks

Reference: the median mobile game keeps [about 22% the next day, under 4% at day 7, 0.7% at day 30; the best quarter 30%, 6 to 7%, 1.7%](https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game). We have no figure of our own.

**First, stop losing people by accident.** Safari [deletes a site's saved data after seven days of use without visiting it](https://www.theregister.com/2020/03/26/apple_relax_were_not_totally/). An iPhone player who skips two weeks can find no club. That is worse than any missing feature: save on the server, plus "Guardala en tu pantalla de inicio" after the first tournament.

**Build, in this order:**
1. **Save that survives** (server copy with the key the online mode already has, recovery by link).
2. **Anonymous counting:** first match, second match, day 1, day 7, tournament reached. Nothing personal.
3. **A reason in the story:** the last screen says what is next ("Mañana, la final con Halcones"). The best hook is an unfinished tournament.
4. **El partido del día:** one fixed rival, the same for everybody, one official try, a result to share as text. No streak. Costs almost nothing since rivals come from a seed.
5. **La semana:** one weekly goal in Historia and one online ("Ganá 3 en la semana"). Pays coins within the economy's limits, and it never piles up.
6. **Coming back:** "El club te estuvo esperando" and the same tie where you left it. No punishment, no "perdiste", no catch-up gift that beats playing.
7. **A friend's challenge** by link: already built, and the most honest notification there is.

**No:** streaks that break (Duolingo itself says they work through [fear of losing](https://blog.duolingo.com/how-duolingo-streak-builds-habit)), rewards that expire today, push messages at night, red dots without news, a daily list of chores. One daily thing and one weekly thing at most: "termino agotado" is the limit to respect.

## 6. Order, with thresholds

**Decision, 01/01/2027: the Carnet waits.** Nothing is sold and no page announces it. Step 0 is not finished: the game does not count players yet, so no threshold below can be read. What the first sale needs (Vercel Pro, accountant, lawyer, email recovery) costs more than it would bring at today's size. Guido can overturn it.

Thresholds are mine **[G]**, set near the best quarter of mobile games. Change them when there is real data.

| Step | Build | Go on only if |
|---|---|---|
| 0. Now | Surviving save, anonymous counting, Moviola 1 per match | Two weeks of data |
| 1. Is it a game people return to? | Match of the day, weekly goal, looks earned with coins | 300 monthly players, day 1 ≥ 25%, day 7 ≥ 6%, 40% finish the first tournament. Below that, fix the game |
| 2. Does anyone want to pay? | A page explaining the Carnet, "Avisame cuando salga" (no payment, first check hosting) | 1,000 monthly players for two months, and 3% of those who see it ask. Asking is far easier than paying |
| 3. First sale | Email recovery, server ownership, Mercado Pago, refund and both legal buttons, terms, an hour with an accountant and one with a lawyer | All of it done. Vercel Pro on. Brands and licences clean |
| 4. Was it worth it? | Only the Carnet, 90 days | 30 carnets sold, refunds under 5%, day 7 not lower than before. If not, turn it off and keep it free |
| 5. More | Loose looks, buyers abroad | Income over costs three months in a row |
| 6. Season | Abono | 3,000 monthly players and three free seasons delivered on time |

**Stop signs at any step:** paying players win more online than equals who do not pay; the Moviola is used in over 70% of matches (the game is unfair, fix the difficulty); more than one complaint from a parent.

## What I doubt

- **The conversion.** The three rates are guesses around old mobile data. The itch figure suggests even the low case can be generous.
- **The win table.** Bots, not people, and few matches behind each play. Trust the shape (1 is mild, 10 breaks it), not the decimals.
- **Mercado Pago with foreign cards and Paddle with an Argentine seller:** each needs one real test.
- **The name.** Ask five people under 20 what "moviola" means.
- **Whether one Moviola is enough to be felt.** Measure use and quitting after a defeat with one before considering two.
