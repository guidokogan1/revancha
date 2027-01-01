---
status: active
---
# Bola Fútbol UI handbook

This file rules every screen. When the code and a rule disagree, the rule wins. It is the Zoorito handbook's method carried over to Bola Fútbol (`guidokogan1/zoorito`, `docs/ui-handbook.md`), started on 23/12/2026.

Each rule has three parts:
- **Why:** the reason, so it can be argued.
- **Status:**
  - **Guido**, when he said or picked it (his words quoted);
  - **Zoorito**, when he decided it for Zoorito and it is carried over here until he says otherwise;
  - **proposal**, Claude's reading, waiting for his yes.
- **Check:** how it is verified without remembering it. A script, a `ds-check` metric or a screenshot.

Rules are added one at a time. When a new rule clashes with an old one, ask which wins and delete the other.

## Checks that run on every change

| Script | What it guards |
|---|---|
| `node qa/flow-qa.mjs` | The whole game flow: onboarding, practice, league, cups, events, squad, market, stadium, inbox, wipe |
| `node qa/play-qa.mjs` | The match engine: 11 metrics and the scenarios of the match and the key plays |
| `node qa/touch-qa.mjs` | Key plays with real taps and clicks at 3 sizes: holding the goal fills the power, leaving it cancels, letting go shoots, one tap passes, runs that reach the spot, braking, page errors |
| `node qa/run-qa.mjs` | Long runs and the camera, over whole matches at 2 sizes: how many runs get to the tapped spot, how much the camera zooms, turns and jerks, how much pitch is in the picture |
| `node qa/human-qa.mjs` | Shots drawn by five kinds of human thumb: what each stroke becomes, what covers the ball, the size of the goal, where the ball lands, how many go in. `TRIES=14` for a full run |
| `node qa/drill-qa.mjs` | The 20 practice situations played with human gestures: passes, through passes, saves and defence. `ROUNDS=5` for a full run |
| `node qa/rate-qa.mjs` | The camera, a slide, a turn and the ball give the same result at 30, 60 and 120 fps. |
| `node qa/screens-qa.mjs` | 16 states at 320, 390, 844×390 and 1440: sideways scroll, touch targets under 44, labels that wrap, clipped text, contrast, overlapping buttons. Writes `qa/screens-report.md`. `SHOTS=<dir>` saves the screenshots |
| `node qa/motion-qa.mjs` | The bodies: feet slipping or sinking in the grass, air time, knees, lean and arms from walk to sprint, joint limits, jumps between poses, kicks that differ from each other. `TABLE=1` prints the numbers |
| `node qa/ball-qa.mjs` | The ball against the bodies, in ten real matches: a boot on it every stride, contact on kicks, headers, throw-ins and keeper holds, no jumps between frames, never under the grass |
| `node qa/gfx-qa.mjs` | The 3D engine: draw calls, triangles, page errors, scenes that leave something behind in the match |
| `node qa/plays-qa.mjs 40` | Bots play whole matches and the six challenges: nothing gets stuck, every shot shows its result, every challenge can be won |
| `node qa/ds-check.mjs` | A ratchet on the CSS: `:root` blocks, `!important`, font sizes, radii, colour literals, media queries, inline styles, native tooltips, CSS bytes. Fails when any count rises above `qa/ds-baseline.json`; after lowering one, run `--ratchet`. Never raise the baseline |

## Bar

**R0. The bar is an animated film you can play, set in the barrio.**
- **Why:** Guido: "La película Metegol. Ese universo puede estar bien a nivel estética donde podemos ir". The interface has to belong to that world: "tiene que ser mucho mejor, más relacionado a los gráficos". The live 3D scene is the background of every screen; menus are ink plates and cream panels on top of it. Earlier looks were dropped: NES, Football Manager panels, flat paper.
- **Status:** Guido, 24/12.
- **Check:** each screen is shown beside the menu and a match, and has to look like the same game. No outlines on the figures.

**R1. Nothing feels made by AI.**
- **Why:** it was the reason behind every change of direction.
- **Status:** Guido, 14/12.
- **Check:** the tells in `memory/feedback_anti_ai_visual_tells.md`, and the agency check in `taste/canon.md` before showing.

**R2. It is a game, not a web: the hub screens never scroll the page.**
- **Why:** "está muy complejo; tiene que ser fácil de jugar y entender qué hacer; no tanto scroll, es un juego, no una web".
- **Status:** Guido, 14/12.
- **Check:** `screens-qa` `scroll` is 0: neither the page nor the open view scrolls, in any of the 15 states at 320×640, 390×844 and 1440×900. When a screen does not fit on a phone, split it into tabs (Carrera: Liga, Camino, Copas) or drop what repeats (the big stadium view on short phones), never let it scroll.

**R3. One thing to do per screen, and it is the biggest.**
- **Why:** the same quote: easy to understand what to do. On the hub that is Jugar; on a cartel, its first option.
- **Status:** Guido, 14/12 (through the v14 plan, "Sí, todo").
- **Check:** one `.b1` per visible surface.

## System

**R4. One system. Old layers are deleted, never overridden by a new one.**
- **Why:** the prototype grew five skins in a row (dark grass, NES, slate, FM, cream), each pasted on top of the last. Whatever the newest one did not override kept the old face. It is the same failure Zoorito had in v18.
- **Status:** Zoorito ("falta todo ser más un sistema"), 21/12.
- **Check:** `ds-check` `rootBlocks` = 1 and `important` = 4, each one an override that has to win over everything by design: the keyboard focus ring, the two `animation:none` that skip the ceremony (tap and reduced motion) and the grabbing cursor during a drag. Anything else wins by specificity, never by `!important`. Dead and overridden CSS is found by `qa/prune.mjs`, which deletes a rule only if no computed style changes in any captured state.

**R5. One family, Archivo, with two widths: condensed heavy italic for titles, normal width for text and numbers.**
- **Why:** the condensed italic is the voice of a sports broadcast and of the club's cartel. Text in the same face is hard to read.
- **Status:** the family is a proposal (24/12), self-hosted so the game never waits for a font server. The scale is a proposal (23/12): seven steps, `--t-xs` 12, `--t-s` 14, `--t-b` 16, `--t-m` 20, `--t-l` 24, `--t-xl` 32, `--t-2xl` 48, plus two fluid exceptions, `--t-hero` for the logotype and ceremony titles and `--t-flash` for the goal flash. Nothing under 12 px.
- **Check:** `ds-check` `fontSizes` is 0: every size is a token.

**R6. Numbers are the heroes: tabular figures, in the condensed face.**
- **Why:** ratings, money and the score are what the player reads most; a counter should not jump in width.
- **Status:** Zoorito (R15), 21/12.
- **Check:** `font-variant-numeric: tabular-nums` on the number token.

**R7. Every colour has one job.**

| Colour | Job |
|---|---|
| Cream | Panels you read |
| Ink | Plates and bars over the 3D scene |
| Yellow | The one main action, money and prizes |
| Club colour | Your team, the current row, your goal |
| Green | A win, a rise |
| Red | A loss, a fall, danger |

- **Why:** colour should say what a thing is before you read it.
- **Status:** proposal, from the v13 palette Guido approved.
- **Check:** `ds-check` `colorLiterals` is 0: a colour is written once, in `:root`. Transparent versions are `color-mix(in srgb,var(--token) N%,transparent)`. On dark surfaces use the `-on-ink` versions (`--gold-on-ink`, `--win-on-ink`, `--red-on-ink`). Hover on the primary action is `--club-hi`, the club colour darkened, never another colour.

**R8. Everything tappable is 44 px or more on a phone.**
- **Why:** it is played on a phone.
- **Status:** Zoorito (R9), 21/12.
- **Check:** `screens-qa` `small`.

**R9. A one-line label never wraps.**
- **Why:** a button whose word breaks in two looks broken.
- **Status:** Zoorito (R5), 21/12.
- **Check:** `screens-qa` `wrapped`.

**R10. Text reaches 4.5:1 (3:1 when large).**
- **Status:** proposal (`taste/canon.md` § 3).
- **Check:** `screens-qa` `contrast`.

**R11. No native browser tooltips.**
- **Status:** Zoorito (R8), 21/12.
- **Check:** `ds-check` `nativeTooltips` goes to 0.

## Moments

**R12. The big moments are ceremonies in beats, and they are kept for big moments.**
- **Which:** champion of a division, promotion, relegation, a cup won, the Mundialito.
- **Beats:** darken, the trophy or the crest emerges, the title lands, numbers count up (prize, new division), then the button. About 3 seconds; a tap skips; reduced motion shows the last frame.
- **Why:** the prize is the reward of a whole season. A text line in the end screen wastes it.
- **Status:** proposal, from `taste/refs/ohwhen-level-reveal.md` and `taste/refs/game-feel-interface-games.md`, and Zoorito's R22 ("Grande, de a pasos").
- **Check:** a frame-by-frame capture of each ceremony.

**R16. A body moves like a body.**
- **Why:** Guido: "que los movimientos se sientan naturales, anatómicamente correctos [...] que se entienda cuando uno trota, cuando uno corre, cuando le pega fuerte, le pega despacito, hace un pase, le manda un centro".
- **Status:** Guido, 24/12.
- **Check:** `motion-qa`: the planted foot stays put, no sole goes under the grass, knees and elbows stay inside human limits, no pose jumps from one frame to the next, and each kick reads differently. `ball-qa`: the ball only changes direction where a body part touches it.

## Content

**R13. Parody names only. No real brand, club or player.**
- **Status:** Guido, 14/12 ("Parodia cercana"). Sponsors: VASA, Santardes, McRondal, Berton, Grabarido.

## Process

**R14. No loose visual patches: a fix goes in a token or the shared rule, not on one screen.**
- **Status:** Zoorito (R13), 21/12.

**R17. Round icon buttons, one big button, few words.**
- **Rule:** one big yellow pill per screen says what happens next. Every other action is a `.rb` (round disc, icon, one or two words under it) or a bare `.disc` with an `aria-label` (close, pause, next). Choices are `.pick`: icons in a track, and only the chosen one opens and shows its name. Facts are `.facts`: icon, value, small label.
- **Why:** Guido, 24/12: "todos los menús tienen que ser muy estéticos a nivel UI, menos texto botón y más icon button en un circulito". Text buttons side by side read as a web form.
- **How:** icons come from `src/icons.js`, generated by `tools/icons.mjs` (Phosphor, MIT). Never paste an SVG by hand. An option that spends money or cannot be undone keeps its words and its price.
- **Check:** `qa/screens-qa.mjs`, which also fails when text or a button leaves its panel, or when the main button of a sheet is below the fold.

**R18. Time, not frames.**
- **Rule:** nothing that moves may advance a fixed amount per frame. Use `dt`, `decay ** (dt * 60)` or `easeBy(k, frames)`.
- **Why:** the camera took twice as long to follow the ball at 30 fps and half as long at 120.
- **Check:** `qa/rate-qa.mjs`.

**R15. Review where Guido looks: the artifact link and screenshots at 390 and 1440.**
- **Status:** Guido, 21/12 ("Abrimelo en un artifact... no puedo verlo desde el celu").

**R19. You draw the shot, and a good stroke scores.**
- **What:** a tap on the goal puts the camera behind and to the right of the ball and stops the play. Then the finger draws the shot, from anywhere on the screen. The end of the stroke is the spot: side and height. A curved stroke bends the ball. A quick stroke hits hard, a slow one places it.
- **Why:** Guido, 25/12: "tipo dibujas el disparo, ya sea con comba o recto y mientras más rápido lo haces el dibujo más fuerte le pega". And after friends played it, 26/12: "es casi imposible meter goles, hasta la gente tuvo sensación de que se achica el arco cuando tenes que pegarle".
- **From where:** "Tiro" appears from 38 m in. Farther out, a pass comes first.
- **Never blind:** the aim camera stays inside the touchlines, so no wall, flag or fan stands between you and the goal. The shooter disappears once he has kicked if he covers the ball, and is solid again for the party.
- **The goal never shrinks:** it is 13 m wide and fills at least 38% of the screen while you draw and while the ball flies.
- **The trade:** the corners score, the middle is saved, and halfway only a hard shot gets in. The keeper reaches further in each division. A hard shot is less exact than a soft one, and a good finisher or free space makes it more exact.
- **Not every shot goes in:** Guido, 26/12, after the wider goal: "ataje todas por ejemplo, o mismo metí todos los goles casi".
- **Never a surprise:** a stroke under 30 px, or one drawn backwards, does not shoot. The natural arc of a thumb counts as straight. The round back button, or Escape, leaves the shot. Speed is read from the time of each touch, so a slow phone does not weaken the shot.
- **Keyboard:** the arrows move a sight and X shoots, at medium power.
- **Status:** the gesture and the complaint are Guido's; the numbers are a proposal.
- **Check:** `human-qa` (people who aim at the corners score between 30% and 75%), `touch-qa`, `play-qa` (`theBallGoesToTheChosenPoint`, `softShotsBend`), `plays-qa`.

**R20. You defend by reading an arrow, and save by following a circle.**
- **What, defending:** when a rival has the ball near our goal, the play can stop. Each option has its label ("Cerrar el paso", "Cortar pase") and a red arrow shows what the rival is about to do. Tap where the arrow goes. The right read always wins the ball: the runner slows down, cannot shoot while he is chased, and falls away from the tackle. The labels never cover the arrow, a player or the scoreboard; the wrong one leaves the rival free to shoot. Stronger rivals sometimes fake first. The rest of the time the team marks alone.
- **What, saving:** the camera goes behind our goal and the shot slows down. A wide circle closes on the real spot. Bring the gloves there with the finger; the keeper dives when you lift it, or when the ball arrives. The gloves have a top speed, so they do not teleport to the finger. A hard shot, a close one or a stronger rival leaves less time, but never under 1.2 s. If the camera goes behind our goal, the save is always yours to make: a rival with the ball never gets closer than 9 m, because from there no shot leaves time to choose.
- **The promise:** gloves on the spot always stop the ball. In hand if they were close, pushed to the side if they just got there. A ball pushed away goes to one of ours, and no rival can take it for 1.5 s, so a save you made never turns into a goal.
- **Not every save is made:** Guido, 26/12, after the wider goal: "ataje todas por ejemplo, o mismo metí todos los goles casi".
- **Why:** Guido, 26/12: "no es claro tampoco como defender y cuando, atajar tmb es raro todo se siente medio raro todavía". And 25/12: "tiene que realmente atajarla si me tiré para el palo correcto".
- **Also:** the camera holds still while saving, our net is not drawn, and our goal frame and keeper are translucent until the dive. From the take-off he is solid. Our defenders leave the line of the shot. Guido, 25/12: "la red tapa a donde está la pelota".
- **Keyboard:** the arrows choose or move the gloves, Space or Enter confirms.
- **Status:** the request is Guido's; the arrow, the circle and the numbers are a proposal.
- **Check:** `drill-qa` (read and won, a thumb that follows the circle saves 55% to 92%, camera still), `play-qa` (`thereIsTimeToChooseTheSide`), `touch-qa`.

**R21. Before choosing, you see where you can go.**
- **What:** the frame fits the way ahead (36 m, or the goal), both sides of the player and the mates who are level or ahead. Mates far behind do not pull the camera back.
- **Why:** Guido: "si quiero correr al espacio y jugar solo, no me deja ver el otro lado del campo".
- **Also:** dragging a run to the edge of the screen moves the camera that way.
- **Status:** the request is Guido's, 24/12; the numbers are a proposal.
- **Check:** `touch-qa` (the way ahead and both sides; dragging to the edge).

**R22. A match does not tire.**
- **What:** 12 to 28 choices per match counting attack, defence and saves, about five per attack, in two and a half minutes at most. One gesture per action: tap a mate to pass, drag to pass into space, tap the grass to run, tap the goal and draw to shoot. No reflex alarms during a run.
- **Why:** Guido: "se sigue sintiendo muy complejo como que juego un partido y termino agotado".
- **Also:** at most three mates are marked. Help is a lesson, not furniture: one short tip at a time, only for a move the player has never made, and it never comes back once he made it, on the keyboard too (saved at once, not at the end of the match). *Why:* Guido, 28/12: "la guia de de como pegarle todo el tiempo presente es medio gede". A new mechanic has to replace one, not join them: the drawn pass took the place of the drawn run, and the circle took the place of the three buttons.
- **Both ways:** after two attacks in a row the next play is a rival attack.
- **Status:** the problem is Guido's, 24/12; the numbers are a proposal.
- **Check:** `plays-qa` (choices, length, goals for and against).

**R23. A goal is the best moment of the match.**
- **What:** the scorer runs with open arms, the mates chase and gather around, the rivals walk away, and the camera goes close to the faces. A wipe covers the jump to the kick-off.
- **Why:** before, everybody stood still for two seconds looking at the net.
- **Also:** it asks for nothing. A tap or any play key skips it. Nobody stands between the scorer and the camera.
- **Status:** a proposal, 24/12.
- **Check:** `play-qa` (`goalsAreCelebrated`, `aTapEndsTheParty`).

**R24. The ball is run after, not carried.**
- **What:** in open grass the runner pushes the ball ahead and catches it, a touch every second stride. Near a rival the ball stays close, a touch on every stride.
- **Why:** a ball at a fixed distance looks glued to the foot.
- **Also:** the runner beats each man he meets alone, more often if he is quicker. If he cannot, he keeps running and can lose the ball: a run ends where the finger tapped, not halfway. While he runs, a tap on the grass turns him, a tap on a mate passes, a tap on him stops him. *Why:* Guido: "toco para correr hasta un largo tramo y se corta en el medio".
- **Status:** a proposal, 25/12.
- **Check:** `ball-qa` (pushed ahead in open grass, kept close near a rival) and `play-qa` (`runnerBeatsHisMan`).

**R25. Bodies live in the time of the play.**
- **What:** in slow motion the bodies slow down as much as the ball. The keeper waits, and he is in the air when the ball arrives.
- **Why:** the poses ran in real time, so in slow motion the keeper was already getting up when the shot came.
- **Also:** nothing covers the ball at the key moment: no white flash on the goal, and the dive button goes away once it is pressed.
- **Status:** a proposal, 25/12.
- **Check:** `play-qa` (`keeperIsFlyingWhenTheBallArrives`).

**R26. Defending well gives you the ball.**
- **What:** a recovery or a save while the team has attacked less than it has defended goes on as a counter.
- **Why:** against strong rivals he watched more than he played: 3.4 attacks against 5.5 defences.
- **Also:** it never adds plays to a match where he already attacks more.
- **Status:** a proposal, 25/12.
- **Check:** `play-qa` (`aRecoveryIsACounter`) and `plays-qa` (12 to 26 choices).

**R27. The ball goes where the line says.**
- **What:** the line before a pass ends where the receiver takes the ball, and the ball leaves along it. A teammate standing in the way lets it go by.
- **Why:** the word on a pass is a promise: "limpio" arrives nine times out of ten. Before, it was eight, and the ball left 12 to 14° off. A pass called "limpio" cannot be cut for 1.6 s after it leaves. One called "justo" is drawn in orange and one called "difícil" in red, before you tap.
- **Status:** a proposal, 25/12.
- **Check:** `play-qa` (`passFollowsItsLine`).

**R28. Draw only what the camera sees.**
- **What:** anything big in the stadium (stands, streets, cars) is cut in sectors with `slices` or `sectorOf`, so the engine skips the ones off screen. Shadows, and bodies on a phone, use a light version of the figure away from the camera; close-ups use the full one.
- **Why:** the whole crowd was drawn on every frame to show one corner of it.
- **Status:** a proposal, 25/12.
- **Check:** `gfx-qa stadiums` prints the triangles of each stadium.

**R29. A shot ends in more than goal or save.**
- **What:** a soft or medium shot to a corner curves to the spot you aimed at. The side posts are solid. A keeper who parries near a post can put the ball out for our corner, once per play. The pitch never bends a shot.
- **Why:** in 2,800 shots no ball hit a post, and all of them flew straight. On a bad pitch, a low shot could turn away with nothing on screen to explain it.
- **Status:** a proposal, 25/12.
- **Check:** `play-qa`: `postsAreReal`, `keeperTipsItToTheCorner`, `softShotsBend`.

**R30. Each rival plays its own way, and you know it before kick-off.**
- **What:** there are four ways in `WAYS`: short passes, long shots, dribbling and wings. Every club keeps one. The scout report and the screen before the match say it in one line.
- **Why:** the 15 rivals measured attacked the same way, so the next match felt like the last one.
- **Status:** a proposal, 25/12. No new gesture (R22).
- **Check:** `play-qa`: `rivalsPlayTheirWay`.

**R31. A pass gains ground, and you see the touch before you choose.**
- **What:** with room ahead, the line points in front of the mate and he meets the ball on the run (`intoSpace`). He takes a touch of 0.3 s before the next choice, unless a rival is on him. The marked mates are in different directions, and two of them look for the ball ahead of it.
- **Why:** half the passes gained less than 3 m, the receiver was almost standing, and the match froze on the frame he got the ball.
- **Status:** a proposal, 25/12.
- **Check:** `play-qa`: `passGoesIntoSpace`, `touchBeforeChoosing`, `offersAreApart`.

**R32. A header is placed like a shot, and the rules of a challenge come before it.**
- **What:** when a cross reaches our player near the goal, the play stops and the header is drawn like a shot, without a bend. A challenge opens a sheet with what to do and what each star asks for. During the play nothing explains itself over the pitch.
- **Why:** Guido, 25/12: "me aparece la explicación arriba" and "es prácticamente imposible meter el gol de cabeza en ese".
- **Status:** the request is Guido's, 25/12; the sheet is a proposal.
- **Check:** `play-qa` (`youPlaceTheHeader`), `flow-qa` (the sheet and the clear pitch).

**R33. The keeper reaches for the real ball.**
- **What:** no save is a canned clip. The keeper knows where and when the ball arrives, and the body and both gloves go there. Low in the middle he scoops it on one knee, at the chest he hugs it, above the head he jumps, and to the sides he flies. Then he lands on his side, hugs the ball or watches it go, and gets up through one knee.
- **Before and after:** he crouches with open arms when the rival prepares the shot. Beaten, he stays longer on the ground. The camera follows the shot to the goal and waits until the save is seen.
- **Why:** Guido, 25/12: "que el arquero sea mejor en animación y gestos, es muy trucho como las ataja".
- **Status:** the request is Guido's, 25/12; the poses are a proposal.
- **Check:** `motion-qa` (192 saves: gloves on the ball, no limb jumps, nothing in the grass), `ball-qa` (both hands), `play-qa` (`keeperIsFlyingWhenTheBallArrives`).

**R34. A pass can go into space.**
- **What:** drag from the ball to an empty spot and the pass goes there, ahead of the mate who gets there first. Start the drag on a mate to choose who runs. Before lifting, a label says who and how likely: "limpio", "justo" or "difícil". If a rival is in the way, the ball goes over the top.
- **The promise:** the mate runs onto the ball near the end of your line. He only comes back for it when a rival is about to take it.
- **Why:** Guido, 26/12: "mismo me falta la posibilidad del pase en profundidad".
- **Keyboard:** V sends it to the best run.
- **Status:** the request is Guido's; the gesture is a proposal.
- **Check:** `drill-qa` (through passes that arrive), `play-qa` (`dragSendsItIntoSpace`, `shortDragCancels`).

**R35. Everything you do in a match can be practised alone.**
- **What:** "Entrenar" on the menu opens four round buttons: shot, pass, save, defend. 20 situations in all, one after the other, with no clock and no prizes. Two arrows change the situation, and each try ends with what happened and why. The level goes up one step with each success and down one with each miss, from 1 to 9, so it is never too easy for long.
- **Why:** Guido, 26/12: "quiero que agregues tmb un modo de prueba de okey proba pegarle al arco en diferentes escenarios así voy testeand eso, lo mismo para pases y lo mismo para atajadas".
- **Status:** Guido's request; the list of situations is a proposal.
- **Check:** `drill-qa` (every situation asks for a gesture and ends with a result).
Since 01/01/2027: you watch it once, do it three times, the third without help. In a match the game may say what happened, never what to do; the instructions show twice ever and leave.

**R36. It is tested with human hands, and nothing covers the ball.**
- **What:** the robots draw like people: careful, quick, clumsy and curling thumbs, with a tremble, an arc and uneven speed. While aiming and while the ball flies, no body covers the ball, the target or the keeper, and the ball never leaves the frame.
- **Why:** Guido, 26/12: "que nada tape a la cámara durante, que nada se sienta raro, vos tratarlo con robots que se sientan humanos, con gestos bien humanos".
- **Status:** Guido's request. The limits (5% of frames) are a proposal. A real phone in a real hand still says more.
- **Check:** `human-qa`, `drill-qa`.

**R37. The ball flies like a ball.**
- **What:** a shot goes up once and comes down once, in one smooth curve that ends exactly at the goal line. A soft shot arcs more than a hard one, and neither is a lob. A curled shot bends all the way. The ball rolls backwards in the air, and sideways when curled. The slow motion starts before the boot meets the ball and stays the same until the goal.
- **Drawn with the match clock:** the engine moves the ball with the same time as the match, never with a clock of its own, so an uneven phone does not make it jump.
- **Why:** Guido, 26/12: "la pelota se mueve medio raro en el aire tmb".
- **Status:** the request is Guido's; the numbers are a proposal.
- **Check:** `flight-qa` (five shots, with even and uneven frames: the drawn speed changes less than 8% and 10% from one frame to the next).

**R38. A round is not done until a picky jury is happy.**
- **What:** `qa/watch.mjs` records robots with human hands in every mode, on phone and desktop. Seven reviewers with no context get the frames in order: striker, playmaker, keeper and defender, phone, desktop, menus, and a hunter of strange things. Each one lists what breaks and what hurts, with the frame, and gives a score. What they find is fixed and recorded again, until none has anything that breaks or hurts.
- **Why:** Guido, 26/12, sending a post about this: "Lee esto y fíjate que podes sacar de acá". The first time, it found a keeper that vanished in a save, which no test had seen. Later the same day: "con varios subagentes como si fueran usuarios super pickies [...] hasta que no esten todos los agentes felices, no frenemos".
- **Status:** Guido's request.
- **Check:** by hand: `node qa/watch.mjs <scene>` and `python3 qa/sheet.py <json>`.

**A catch is seen from the front.** When the keeper holds the ball, the camera cuts to face him for about a second (part of R33).

**R39. Nothing covers what you have to read.**
- **What:** while you aim or save, the scoreboard leaves. A label sits on the far side of its player, so it never covers the arrow or the path of the pass. A rival or a mate between the camera and the ball turns translucent. Help at the bottom goes when the goal party starts.
- **Why:** Guido, 26/12: "que nada tape a la cámara durante, que nada se sienta raro". The jury found the label "Cortar pase" on top of the arrow it asks you to read.
- **Status:** the request is Guido's; the solutions are a proposal.
- **Check:** `human-qa` (ball and keeper covered), and the jury of R38.

**R40. Every shot is lit like a film.**
- **What:** something in front, the action sharp, the background soft. While you aim, everything up to the net is sharp and only what is behind the goal blurs; nothing you must read is ever blurred. The sun is a warm key with a coloured rim, clouds pass over the grass by day and the floodlights fall off to the corners at night. Fans have faces, and hair and shirts arrive late: they lag, overshoot and settle.
- **Never:** depth of field in the save view. The translucent keeper would leave a sharp hole in a blurred background.
- **Why:** Guido, 26/12: "hacer que sea más pro el estilo Pixar y Disney, quiero que tenga esa calidad de animación y e ilustracion". Since 28/12 the style itself is a toy (R48); the lighting rules here stay.
- **Status:** the request is Guido's; the solutions are a proposal.
- **Check:** `gfx-qa` (no broken pixels in the six stadiums), `rate-qa` (the same at 30, 60 and 120 fps), `motion-qa`, and the jury of R38 with an art director. A change that costs more than 15% per frame on the phone size needs a reason.

**R41. The words say what just happened, and only that.**
- **What:** a lost ball names who took it, a ball over the line says "Saque de arco", the post says "Al palo", and a save says "¡La sacó!" or that the keeper has it. A headline goes when a new play starts. Whoever wins the ball back keeps it for at least 6 s of match time, so "¡Recuperada!" is true. A headline also goes when the ball changes hands. The final whistle waits until the last shot is settled and read.
- **Why:** the jury saw "La agarró su arquero" with the keeper at the other end of the pitch, "¡Recuperada!" while the rival left with the ball, and "Atajada" for a shot that hit the post. Guido, 26/12: "cosas que se sientan realmente raras y obviamente las arregles despues".
- **Status:** the request is Guido's; the words and times are a proposal.
- **Check:** `play-qa`, `drill-qa`, and the jury of R38.

**R42. A goal looks like a goal, and a pass is met on the run.**
- **What:** on a goal the gloves stay at least 1.35 m short and the arms give up just before the ball crosses, so there is air between them on screen. The shooter finishes the kick and steps out of the picture instead of fading. In practice the picture then cuts to the scorer. The receiver waits and then runs, so he gets to the end of the line at the same time as the ball. A held ball cannot be taken from a keeper.
- **Why:** seven of eight reviewers read some goals as saves, saw passes called clean cut at once, and saw receivers stop short of their mark.
- **Status:** a proposal from the jury of R38; Guido asked that hitting the ball always feels good ("Fíjate que siempre se sienta bien pegarle").
- **Check:** `play-qa` (met on the run above 5 m/s), `human-qa` (ball covered under 4% of frames, measured where the body is drawn), and the jury.

**R43. The people look like people, and nobody deforms them.**
- **What:** players are adults sculpted as toys: big head, short body, thick limbs, large boots (`muneco/figura.js`). They differ by jaw, nose, brows, eyes, mouth, hair and beard. Eleven moods follow the play.
- **Never:** a neck or a sleeve that opens when an arm goes up, an outline by reflex, a permanent smile, two identical faces in one team.
- **Why:** Guido, 27/12: "son re truchos, super deformes"; 28/12: "Bastante bien en cómo diseñan caras los de esos juegos, que se sientan como esos diseños".
- **Status:** he likes the direction ("me gusta por donde va"); each face is a proposal.
- **Check:** `node muneco/hoja.mjs <prefix> cara gestos` (character sheets) and the end screens of `screens-qa`, where arms are up.

**R44. The scoreboard is a broadcast.**
- **What:** each side is a slanted tile in its club colour with the second colour as a stripe, the two scores sit on ink between them, and the clock is a separate small tile. The figure that changes drops in when somebody scores.
- **Why:** Guido asked for a new version of the design, "como si hubiera un upgrade como fue de dota 1 a dota 2".
- **Status:** a proposal.
- **Check:** tile text goes through `fitClub`, so it always reaches 4.5:1; `screens-qa`.

**R45. The match is seen from above, the shot from behind.**
- **What:** in play the camera is high enough to see every option and the space between them (`BOARD`: at least 43 m across upright, 43 m deep on its side). The angle never changes between running and choosing: the camera only slides, and pulls back just enough when an option would be left out. To shoot and to save it drops behind the kicker or the keeper. It never jumps when the player has to decide.
- **Celebration:** everybody in the hug fits in the picture, on a narrow phone too.
- **Why:** Guido, 28/12, missing it in the first toy play: "se fue lo del simulado y la vista desde arriba"; before that: "cuando te toca decidir qué hacer, te mueve la cámara"; on the live game: "se mueve medio rara la camara, no me deja ver medio mas plano"; and then: "Siento que tiene demasiado zoom".
- **Check:** `qa/run-qa.mjs`, `node qa/gfx-qa.mjs framing`, `qa/watch.mjs`, `touch-qa`.

**R50. The play never freezes into statues.**
When it is time to choose, the match glides to a crawl (`GLIDE`) instead of stopping dead, and the ball carrier brakes on his spot. A feint does not slow time. A pass is a touch, not a lunge; a runner stays upright. After the finger lifts, the kick starts at once. *Why:* Guido, 28/12: "todavia estan un poco raras las interacciones de como pasarsela a alguien, de como correr, de como corre, de como la pasa, de como se le pega". *Check:* `qa/run-qa.mjs`, `qa/motion-qa.mjs`, `play-qa`.

**R51. A shot is one unbroken gesture.**
The camera travels to the shooter's view, it does not jump. The target ring shows only once the stroke points somewhere. The run-up plays at full speed, time slows exactly at the touch (never before, or the kick feels late; never after, or the ball changes speed in the air), and the kicker finishes the swing in the picture: the camera picks the side where he will not stand in the ball's way, and he turns see-through only while he does. Nobody else walks past the lens. *Why:* Guido, 28/12: "todavia estan un poco raras las interacciones [...] de como se le pega". *Check:* `qa/human-qa.mjs` (normal shots, one special in six), `qa/flight-qa.mjs`.

**R46. Nobody hides the play.**
Whoever covers the ball, its carrier, a pass option or the arrow turns into one pale ghost, whole, until he stops covering it. When the body belongs to the carrier, the ball itself shows through with its own drawing.
Mates more than 12 m behind are not offered, so the camera never moves away to fit them. The referee runs on the far side.
The goal you see is the goal you tap, and there is no shot when it is seen as a sliver.
*Why:* the round 9 jury could not see the carrier, the options or the corner it was aiming at. *Checked by:* `noShotWithoutAnAngle`, `theGoalYouSeeIsTheOneYouTap`, `nobodyFarBehindIsOffered` in `qa/play-qa.mjs`, `framing` in `qa/gfx-qa.mjs`.

**R47. Bodies move like recorded people.** A kick, a pass or a dive starts from a motion capture clip, never from poses made by hand. Code may place, mix and time a clip; it may not stretch a limb or slide a body. The boot meets the ball, the gloves meet the ball, and after the touch the body moves in real time. Judge it from the side, frame by frame (`qa/motion-qa.mjs`).

**R48. A toy, finished.** The reference is `docs/look.md`. Every object is rounded, painted and lit; none is a flat picture. A frame passes when it could be a screenshot in a store: nothing cut by the edge, no label on a head, no empty slab, no seam. The camera is perfectly still while the player decides or aims. *Why:* Guido, 28/12: "Quiero eso, un juego AAA". *Check:* `qa/watch.mjs` at full size, then the jury of R38 until all are happy.

**R49. Every stroke counts, and a straight one goes straight.** A stroke of 18 px is already a shot. The natural arc of a thumb gives no curl; past that, curl grows from zero, never in a jump. *Why:* Guido: "Fíjate que siempre se sienta bien pegarle". `human-qa` found short flicks ignored and a small arc turned into four metres of curl. *Check:* `node qa/human-qa.mjs`.

**R52. A save is seen whole, and whoever waits stands on both feet.**
The camera travels down behind the goal, it does not jump, and the countdown starts once it has arrived. The keeper is in the picture from the shot to the ground: see-through while the player chooses, so he never hides the ball, and solid as he takes off. The dive starts when the finger lifts, without a dead wait. While the match crawls (`GLIDE`) or waits for a choice, bodies brake to a natural stance and keep breathing; nobody hangs with one foot in the air. *Why:* Guido, 28/12: "Ambas" (the save and the passes); before: "es muy trucho como las ataja". The old save hid the keeper, showed two loose gloves and brought him back already on the ground. *Check:* `node qa/drill-qa.mjs`, `node qa/motion-qa.mjs`, `node qa/plays-qa.mjs 60`, and the frames one by one.

**R53. Shipping is checked on the live page.**
It is shipped when the live file is identical to `dist/index.html`, not when the push succeeds. The free Vercel plan has a daily deployment limit shared by every personal project; past it the commit status on GitHub says "Deployment rate limited" and production keeps the old version without any other sign (28/12). That is why only `main` deploys (`git.deploymentEnabled` in `vercel.json`): the working branch used to spend a second deployment on every push.

**R54. One presses, the rest give air.**
Only the nearest rival goes for the ball; everyone else, mate or rival, stays about 6 m from whoever has it (`STAND.air`). Two bodies on the carrier hide the ball and turn a duel into a pile. Measured over 30 simulated matches: two rivals on the carrier went from 12% to 6% of our attack, a mate on top of him from 12% to 5%. Corners follow R55. On an upright phone the celebration frames the whole row of huggers, and nobody crosses in front of the lens. *Why:* Guido, 28/12, asked to resolve both. *Check:* `node qa/plays-qa.mjs`, `node qa/watch.mjs match_1 --size=tall`.

**R55. A corner is three choices, not a pile.**
Near post, far post and the edge of the box (`CORNER.runs`), about 11 m apart, each with a marker that does not cover him (`CORNER.marks`); everybody holds his place until the ball is won. The ring tells the price: orange close to goal, where the marker may win the header (`CORNER.duel`, `CORNER.lose`), white at the edge, free but far. Measured over 160 corners taken by a player who aims well: every cross used to arrive and 83% ended in a goal; now about 85% arrive and 51 to 56% end in one, the same whether the cross is tapped or drawn. The camera shows the taker and the whole goal, on an upright phone too. *Why:* Guido, 28/12, asked to go on with the corners. *Check:* `node qa/plays-qa.mjs`, and look at one corner each way at 390.

**R56. A rival attack ends in something you did.**
A defending play may not die by itself: it used to start with the ball up to 63 m out and end as soon as it was past 58, so 37% of them vanished before any choice (now `PLAY.back` counts from where it started, 10%). Your side rarely steals alone (`GUARD` and the tackle odds in `mode=='def'`); the better the rival, the fewer warnings, the firmer the ball and the earlier the shot (`GUARD.bold`, `grip`, `early`). When you win it, the nearest rival faces you from about 5 m (`STAND.jockey`) and does not hang on you. More to defend is paid with a longer pause between plays (`PLAY.gap`), so the match stays near 24 choices. *Why:* Guido, 28/12, asked to go on with the defence; earlier: "juego un partido y termino agotado". *Check:* `node qa/plays-qa.mjs 60` three times, not once: the squad changes on each page load and one run can pass or fail by luck.

**R57. You teach a gesture twice, then get out of the way.**
Guido, 30/12: "la guía de a dónde pegarle solo aparezca en el primero o segundo tiro, después ya uno sabe". Any aim line, target, hand or advice shows the first two times a person does it, ever, and is saved. A keeper's save needs no explanation.

**R58. In attack you play, you do not choose from a menu.**
The person drives the carrier and passes or shoots when they want. A defender's tackle is announced and beaten by reading it, never by luck, and the carrier never leaves the frame.
Every action a person can take has something to touch on the screen: running has its button, and the grass answers a tap. A gesture nobody can see does not count as an option.

**R59. The rivals stay in the play until it ends.**
Nobody walks away so the person can shoot. Defenders close one side, come at the ball and can block or steal it, and the open side can always be read before the kick.
