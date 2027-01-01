# One play, two looks

A test scene, separate from the game: the last play at 1-1, a pass from Arce and a shot by Sosa. The same play
runs in two looks, with a switch, so the choice is made by playing. Nothing in `src/` or the shipped game changed.

> "Dale si proba armar solo una jugada, tipo, pase y patear al arco"
> "También proba con este estilo, es para encontrar el más natural de este juego"

| Look | Taken from | What it takes |
|---|---|---|
| Potrero | Dariusz Wyżga, "Gruby na bramkę" | low sun through trees, haze, clay figures that move in steps, worn dirt |
| Píxel | @pixelatedfootball videos | small render scaled up, outlines, night stands, impact frames, fire on the ball |

Only the qualities are taken. Players, kits, boards and words are ours.

> "Puli ambos, el de pixel tiene demasiado detalle en las caras y no debería, y el otro puede mejorar mas"

- Píxel: a face is flat skin, one shade and two dark dots. Hair is one block. No mouth, no lids, no fingers.
- Potrero: green grass and grey earth, warm only where the sun lands, deep shadow, little haze.
- The replay stops 1.9 s after the ball arrives, however long the recording is.

- `jugada.js` the play, shared. `potrero.js` and `noche.js` the two worlds. `figura.js`, `muneco.js`, `gente.js` the players.
- Build: `node potrero/junta.mjs` writes `dist/potrero.html`, one file.
- Check: `node potrero/robot.mjs potrero` and `node potrero/robot.mjs pixel` play ten shots each, plus keyboard,
  look switch, skipping the replay as it opens, reduced motion and four screen sizes.
- Film: `node potrero/prueba.mjs OUT look 390x844 x,y`.

Not measured: frame rate on a real phone, and the sound.

## The last minutes (29/12, second round)

Guido: "Probemos un poco más, ambos estilos, porque es verdad que plastilina se ve muy bien, te animas a probar más partes del partido?". The look is open again.

- The scene is now the end of a match, 1-1 at 86': save, tackle, attack, corner. Each part can also be played alone from the round buttons.
- **Save:** Toledo shoots, a ring marks the spot, swipe to that side. The right side always saves (R56).
- **Tackle:** Toledo runs at Arce and shows the ball on one side; swipe to that side. A missed tackle leaves Vega against the shot.
- **Corner:** Sosa crosses, swipe where to head it.
- Camera rule learned here: the shooter leaves the frame after the kick, so nobody covers the ball or the keeper (R46, R52).
- Film one part: `node potrero/partes.mjs OUT look remate|quita|corner bien|mal|nada 390x844 0.2 30`.
- `robot.mjs LOOK SHOTS_DIR ataque,partes,pantallas,gana,pierde` runs only those groups. The clay look needs small batches: many pages at once time out in a machine with no graphics card.
- Not checked: a real phone, real frame rate, sound by ear.

## A whole match (29/12, third round)

Guido: "Insisto que me gustan ambas eh, probamos un partido entero en cada uno?". Both looks stay open. This replaces the "last minutes" above.

- **Match:** 0-0 to 90', nine moments: attack, then save, tackle and corner in random order, half-time, the same again mirrored, and a last corner. A missed tackle adds a shot against.
- **Save:** "podemos hacer que no se vea al arquero, sos vos recibiendo o eligiendo a dónde tirarte y después en otra cámara vez desde otro ángulo como se tira". You look from the goal with no hands on screen, swipe to a side, and the picture cuts to a camera by the post that shows the dive. Hands in view were built first and dropped on his word.
- **Tackle:** seen from the defender's eyes. A ring closes on the ball; go when it turns green. Early, late or the wrong side and Toledo gets past.
- **Corner:** aim and let go when the ring turns green. Early or late is a whiff. Volley and header take turns.
- **Clay faces:** "son medio lugubres, basate más en estas" (stills of the film Metegol). Long smooth skull, wedge nose, eyes painted flush on the skin with a big coloured iris, thick brows, little shade. Our own characters, none of the film's.
- First-person cameras look up the pitch, so screen right is negative x there: phases say so with `turned: -1`.
- In the second half the keeper's sway is mirrored too. Before, the example drawn by the hand aimed at the post he was covering.
- `robot.mjs LOOK SHOTS gana|pierde|partes0|partes1|pantallas|ataque`: one or two groups at a time.

## Forty seconds, both looks, nine critics (29/12, fourth round)

Guido: "armemos en ambos un partido entero de 40 segundos como para probar", with "un par de agentes que sean como usuarios [...] que todos quieran criticarlo y hacerlo mierda para resolver todos los problemas". This replaces the fixed list of nine moments above.

- **Match:** a 5v5 plays by itself on a 40 second clock shown as 0 to 90'. It stops only for you: pass, shot, save, tackle, corner. With replays and cuts a whole match lasts about a minute. The eye button lets you only watch.
- **Never a wait:** after four seconds with nothing to decide, the play is hurried. The last seconds announce one last play and the match ends with it.
- **One signal:** the target ring is always green and a white ring closes on it. The caption changes to "¡Ahora!" inside the window. Missing says why ("Te leyó el tiro: más rápido").
- **It answers back:** streaks and a lead make the keeper and the rivals harder.
- **Pixel:** "la cámara esté más lejos, que se sienta más un juego de los 90". Every camera is far away, from above; only the kick has a big drawn cut.
- **Clay faces:** "parecen como un plano 2D las caras, cuando todo es 3D". Rebuilt as sculpture: eye sockets, lids, brows, nose, lips and a mouth that opens. Ten people with different skulls, brows and hairlines. Skin keeps fingerprints and pores ("menos liso todo").
- **Faster start:** `mundos/sculpt.js` skips empty blocks and `figura.js` reads fewer samples per point. In a machine with no graphics card the clay opens in 17 s instead of 23, pixel in 8 instead of 12.
- **Persona robots:** `node potrero/jugar.mjs OUT look who 0.5` plays a whole match with that person's reflexes and takes a picture every half second. People: reddit, equis, senor, pibe, cuarenta, treinta, disenador, tresde, experto.
- `node potrero/medir.mjs LOOK N` plays N matches and prints length, score and any stretch longer than 9 s with nothing to do.

Not measured: a real phone, real frame rate, the sound by ear.

## Number 9 rebuilt from the art direction (29/12, validated)

Guido sent four sheets and a guide: "Empecemos exclusivamente por el jugador número 9. [...] Una vez que validemos el resultado, vamos a extender el sistema al resto de los personajes." Only Arce, only in the clay look. He validated him the same day ("está todo perfecto"), except for how he ran. The 7 and the keeper follow below, then the rest.

- **System:** `potrero/barrio.js`. The face width without ears or hair is the unit. `cuerpo()` builds the body, `GESTOS` holds the poses, `materia()` the surface. `look.cara` and `look.ropa` are the hooks to vary the others; `DIGITS` only has the 9.
- **Face:** one rounded mass. The mouth is a groove cut in the skin, so it never floats. Eyes and brows follow the curve of the face. Each brow moves on its own.
- **Knit** only on clothes; hair and brows are big kneaded locks.
- **Replays** now keep the expression (`MIEN` in `jugada.js`).
- **Viewer:** `node potrero/probador.mjs` writes `dist/nueve.html`: turn him, eight poses, three distances.
- **Sheets:** `node hoja.mjs OUT artevistas artegestos artefigura artelados`.
- `robot.mjs` read a minute field the match stopped using, so "partido entero" always failed. It now reads the match clock.
- **Cost:** 76k vertices for one player with both detail levels. Measure on a phone before making ten.
- **Known gap:** in full profile, celebrating, a speck of teeth shows at the lip.

## The run and the shot in open play (29/12)

Guido: "Corre medio pete, como medio tosco, medio lentito [...] Debería tener movimientos más de un futbolista, más de un deportista de élite". And on the shot: "Que tome carrera está bien para un penal, para un tiro libre, pero para el medio del partido no le pegan con carrera los jugadores."

- **Run:** it was the only movement made with formulas. It is now a recorded sprint, looped (`tools/figure/run.py` writes `src/gfx/sprint.js`; `sprinting()` in `motion.js` fits the stride to the speed). Only figures with `athlete` use it, so the live game keeps its own run. Walking, shuffles and going backwards stay as they were.
- **Pace:** jog 9.5, run 16.5, sprint 20.5. A match still lasts about a minute.
- **Slip:** speed of the resting foot, old and new, at the same pace: 5.0 to 3.1 at 9.5, 4.9 to 4.0 at 15, 5.7 to 4.4 at 19.5. Better, not zero.
- **Shot:** no stop and no step back. `charge()` brings him in at an angle with the ball, landing on the right step. While you aim, time slows and he holds the wind-up: support foot down, kicking leg up behind. Letting go finishes the same kick.
- **Foot:** right when he comes from the left, left when he comes from the right. That keeps the ball in sight.
- **Wind-up:** the kick clip is a recording; `load()` in `players.js` exaggerates the leg and arms on top of it.
- **A run-up** is only for a penalty or a free kick. The rival who shoots at Vega also arrives running now (`remate`).

## The 7 and the keeper (29/12)

Same head, face controls and gestures as the 9; only the look entry in `potrero/gente.js` changes.

- `barrio`: hair kind. `cola` (fringe, combed scalp, side locks, high ponytail that swings with the run) and `gorro` (knit beanie with a folded brim).
- `cara`: skull width, taper, roundness, nose, brow thickness (`ceja`), mouth width (`boca`). `cuerpo`: limb and waist. `pecas`: freckles. `barba`: beard and moustache. `guantes`: gloves and long sleeves.
- The beard opens along the live mouth curve, so every gesture reads. At a grazing angle the cut closes, otherwise the sky shows through it.
- Gloves reach further than fists. In `vuelo`, a beaten keeper falls 2.6 short of the ball instead of 1.9. Measured: glove to ball centre 0.04 to 0.51 on saves, 1.08 or more on goals (touch is about 0.6).
- Sheets: `node hoja.mjs OUT artevistas-sosa artegestos-muro`. The viewer (`node probador.mjs`) switches between the three.
- Building one figure takes about 1.2 s of script here. Measure the load before converting the other seven.
- Pixel keeps its own flat bodies and faces; the keeper wears the yellow beanie there too, with the orange shirt because green is lost on the night grass.

Both looks stay alive. Guido, 29/12: "seguiría explorando a ambos estilos eh, son dos experiencias muy diferentes y me gustan ambas".

## The whole game (29/12, jury of ten)

> "profesionalizar el juego para poder compartírselo a alguien y que lo pruebe y juegue"
> "arrancás en torneo nivel 1 y vas subiendo y pueden haber torneo nivel 500"

- **Tournaments** are numbered and never end. 3 matches at first, up to 6. Rivals are generated from the number, so tournament 500 exists. Halcones returns every 5.
- **Difficulty** grows with the logarithm of the tournament, plus the strength gap, minus some help after losing (`hardness` in `liga.js`). Training helps; hands decide.
- **Save:** one, shared by both looks. A damaged save is repaired field by field.
- **Chance:** the order of moments follows the rival's trait; the keeper starts on either side; fouls, penalties and corners are drawn per match; one attack per match can take two passes.
- **Vote:** after playing both looks, once. It only offers to share a text; nothing is sent anywhere.

### What ten players taught

| Rule | Why |
|---|---|
| If the target ring shows, letting go shoots there | Two of ten thought the shot was broken |
| The keeper never starts on a known side | One corner scored 38 of 38 |
| Early on, a save never leaves less than 0.34 s | Below that a beginner is flipping a coin |
| A blind tap can be sent the wrong way by a feint | Tapping always chose the right side |
| After a dive, look from the front | From the side the keeper looks buried to the chest |
| While aiming, the arm stays off the ball | It read as a handball |
| Small text over the scene sits on a dark plate | Contrast was 1.6 |
| The last play runs the clock to 90 | Ending at 79' felt like robbery |
| A curtain never fires for a phase that already left | Exit could throw you back into the match |

Measured with `bots.mjs` (it plays the real engine; it does not get tired or confused, so people win less).

| Matches won | Tournament 1 | 12 | 30 | 120 |
|---|---|---|---|---|
| Beginner | 80% | 25% | 0% | 0% |
| Casual | 100% | 76% | 27% | 19% |
| Good | 100% | 100% | 81% | 40% |
| Expert | 100% | 100% | 100% | 94% |

15 to 18 matches per cell, training after each one. Two floors keep it readable: after the last feint there are 0.36 s to answer, and a save ring never closes in under 0.25 s.

### Five grounds

> "Los diferentes estadios y eso están en el juego?"

`potrero/sedes.js` holds the 14 works and which ground each one belongs to (see "Historia and Estadio"); `gradas.js` builds the clay ones (stands, crowd, light) and `noche.js` the Retro ones. Light, haze, grass and mowing pattern change with the ground.

| Level | Ground |
|---|---|
| 1 | El Potrero |
| 2 | Club Social |
| 3-4 | Municipal |
| 5-7 | La Caja, at night |
| 8-10 | El Coloso |
| 11 on | Rotates, and every 5 Halcones waits back at El Potrero |

Add `?cancha=1` to `?cancha=5` to the address to try any of them.

## Running with the ball (30/12)

Guido: "que se pueda correr, que puedas hacer tus propias jugadas, que la guía de a dónde pegarle solo aparezca en el primero o segundo tiro, después ya uno sabe [...] y si te lo ataja el arquero, te lo ataja".

- **You drive.** In every open attack you carry the ball: tap the grass to run there (a ring marks the spot), press the round button at the bottom left to run at the goal until you do something else, or drag anywhere to steer, tap a mate to pass (also with a second finger while running), tap the goal or the yellow button to shoot. Arrows or WASD, Enter and Space on a keyboard. Lift the finger and time almost stops, then slowly picks up after 2.5 s.
- **Tackles are read, not rolled.** A defender crouches with a "!" and dives. Only changing side beats it, and gives you a short burst: braking, stopping or tapping another point almost ahead does not (`reread`). One defender warns at a time. Weaker rivals aim worse (`pilot.miss`). Someone on top of you for 0.8 s also takes it. Numbers in `DRIVE`, `potrero/partido.js`.
- **Skilful players** turn quicker, run a bit faster and hold off a marker longer.
- **Counter:** if your side wins the ball back while the rival should be attacking, it is yours to drive, up to twice a match, and the rival attack comes after.
- **The shot is taken from where you are**, 15 to 40 units out. Under 15 it shoots by itself.
- **The carrier never leaves the frame:** `encuadra` moves the camera just enough; the robot measures it running to every side.
- **Nobody clears out for the shot (31/12).** Guido: "toqué para pegarle y los 3 defensores se fueron para cualquier lado dejándome libre para patear". In a solo open attack `marcan` keeps them in the play: one runs back to close one side of the goal, one comes at you, one marks behind or across. After about 5 s ("!" near the end; less against harder rivals, never in the first two shots ever, longer with a keyboard) they take the ball. A low shot into the closed side is blocked ("¡La taparon!"), over the head it passes. The keeper reaches 1.15 less because half the goal is covered. Measured on levels 1, 8 and 30, about 25 shots each: open side near the post with the keeper leaning away 100%; the same but less wide 100%, 84% and 60%; at random 4 to 15%. In the run, the last man drops back while you drive (`plan` in `partido.js`). Free kicks, penalties and the online match still clear the area with `aside`.
- **Aim guide** (hand, dotted line, target, text and advice after a miss): first two shots ever, saved in `libro.seen.tiros`. After that only the keyboard still shows a target, because it has no gesture. Corners keep their timing rings, and lose the target after two.
- **When you lead, they push:** `hard()` rises 0.16 at one goal up and 0.34 at two.
- `potrero/lleva.js` is the phase. `node potrero/corridas.mjs` plays hundreds of runs without a screen: see the measured rates in "First match by Guido" below. `robot.mjs LOOK SHOTS correr` tests it.
- The frozen choice of pass and the one-on-one stop are gone from the solo match. Online still uses the one-on-one (`regate`), since both choose hidden at once.

- **Retro on a desktop (30/12):** at 600 px of height or more the camera shows about 40% more field (`roomy()` in `jugada.js`) and the pixel block gets finer, never under 2 CSS px so text stays readable. Phones keep their framing. Guido: "En desktop se siente enorme el retro, podria tenr mas zoom out".
- **Quick match (31/12):** "Partido rápido" on the home plays a whole match against a random rival near your level, in any of the five stadiums. `game.rapido` holds `{ level, step, sede }`; the result touches neither coins nor the tournament. Won: "Otro rival". Lost: "Otra vez", same rival. `robot.mjs LOOK SHOTS rapido` tests it. Guido: "Me falta el modo probar un partido rápido no?"

## Menus (31/12)

Step 1 of `docs/plan/plan.md`. No new rules, only where things live.

| Screen (phase) | What it offers | Back |
|---|---|---|
| Inicio (`inicio`) | Jugar, Mi club; Seguir Historia once a career has started; look and sound | none |
| Jugar (`modos`) | Historia (main, names the next rival), Partido rápido, Online if there is a server, Práctica | Inicio |
| Práctica (`practica`) | Tiros, Pases, Gambeta, Quites, Atajadas, Pelota parada, each with its progress | Jugar |
| A group (`grupo`) | its drills, a check on the ones you know | Práctica |
| Mi club (`equipo`) | Equipo, Fichajes, coins | where you came from |

- The three first screens share `LOBBY`: moving between them keeps the scene alive, without curtain or reload.
- `fit()` measures the logo and the buttons, and the camera frames the player between them, so nothing covers the face.
- Names: a career climbs **niveles**, online climbs **divisiones**. Online division shown = `11 - level`; the server stores levels 1 to 10 and titles in `stars`.
- The first Historia goes from the story straight to the match. "Mirar" left the menu; `JUGADA.begin('mirar')` still works for robots.
- Leaving a quick match returns to Jugar, leaving a practice returns to its group.
- Enter moves the focus to the next screen without pressing its button too. `robot.mjs LOOK SHOTS menus` walks every route.

## Historia and Estadio (31/12)

One level is a season: win 3 before losing 3, then the final. All of it lives in `potrero/liga.js`; the works and grounds in `potrero/sedes.js`.

- **Save, version 2:** `w`, `l` (wins and losses of the season), `racha` (losses in a row), `anio` (seasons repeated in this level), `obras` (works built), `espina` (who knocked you out). `step` is derived: `w + l`, or 5 in the final. Losing the final starts the next season with one win. Losing never takes coins, players or works away.
- **Strength:** a level's average is `50 + 2 (level - 1)`. Rivals go from -2 to +2 along the season, the final is +5. A player trains 5 points at a time up to 15 over the average; past 5 over it, the price doubles every 5 points.
- **Coins:** `M = 20 + 5 (level - 1)`. A win pays 0.9 M, a loss 0.4 M, each goal 0.1 M (five at most), a promotion 2 M, plus the gate: M times how full the ground is, 20% less for each work you are behind your level.
- **Works:** 4 M each, 7 M to move to the next ground, never above your level. Each one must show in both looks from the phone camera, in the stadium screen and in a match. `?cancha=1..5` still forces a ground. The final is played one ground up.
- **Players:** someone in, someone out, no bench. The market only offers players who improve you, and asks once before an original one leaves.
- **Help after losing:** hidden, 0.07 less difficulty per loss in a row (up to 0.21) and 0.1 per repeated season (up to 0.7). It never applies to a quick match.
- **Old saves:** `convertir` keeps level, coins and each player's distance to the average, gives one work per level already passed, and shows "Cambió la escala. Tu equipo vale lo mismo." once.

**Balance.** `node docs/plan/eco/viva.mjs` plays 120 careers per style with the real functions. A normal player who spends on both wins 80% of matches 11 to 30 and buys every 2.5 matches; one who never spends wins 67%.
`bots.mjs` plays the real game. Runs are short (10 to 17 matches each), so read them as a slope, not a number:

| Bot | From level 1 | From 4 | From 10 | From 20 |
|---|---|---|---|---|
| Novato | 80% | | 21% | |
| Casual | 100% | 93% | 82% | 53% |
| Bueno | 100% | 100% | | 94% |

## Sponsors, Vestuario, Partido rápido and Partido del día (31/12)

- **Sponsors** (`potrero/sponsors.js`): from level 2, each level offers two invented brands with a different deal: 0.4 M per match, 0.7 M per win, or 4 M on promotion. Copa sends you to choose when there is none. You can change it until the first match of the try is played. The brand shows on the boards of your ground.
- **Vestuario** (`potrero/ropa.js`): 11 shirts and 7 balls. The ones for sale cost 60 coins plus 30 for each thing already owned; three shirts and one ball are only earned. They never change how you play. If your shirt looks like the rival's, the rival changes (`visten` in `liga.js`), never you.
- **Partido rápido**: pitch, ball and players (Los míos, Flojos, Buenos, Cracks) and Jugar. The last choice is remembered. No coins and no effect on Historia.
- **Partido del día**: one rival, ground, ball and set of chances for everybody, seeded by the local date. It appears after the first Historia story. One try: leaving or reloading keeps the score and the minute, and the same match goes on from there. Compartir sends the score; on a computer it copies it.
- **Difficulty of `NIVEL`**: 0.25 Cracks, 0.65 Buenos, 0.95 Flojos. The first values (0.12, 0.3, 0.5) let bots win 100% with any of them. Now, over 13 to 16 matches each: novato 93%, 92%, 6%; casual 100%, 100%, 87%. An earlier run of 10 matches at 0.6 gave novato 40%, so read these as a slope.
- **Economy**: `viva.mjs RUNS MATCHES no|azar|fijo|triunfo|ascenso ropa` signs a deal and buys clothes. A normal player wins 68% in the long run with sponsors and 64% without; the three deals end within a few points of each other.
- **Robots**: `robot.mjs LOOK '' club` (shop, sponsor, pay) and `dia` (one try, share, changing the look inside a quick match).

## Práctica, help, rewind and length (01/01/2027, plan step 6)

- **`potrero/practica.js`** holds the 6 groups and 18 drills, and the referee of a drill (`D`, in `game.drill`). A drill reuses the match phases; `advance()` hands the result to `D.sigue`. To add a drill: one row in `GRUPOS` (name, line, icon, how it opens, what counts as good) and, if it needs a new setup, one entry in `SET` or `scene`.
- **Flow:** "Mirá" plays by itself with a hand, a tap skips it. Then three good ones. The third is "Sin ayuda"; after three misses in a row the help comes back. A miss costs nothing and says why. The end is "Ya la tenés": Siguiente, Otra vez (harder each time), Ver ejercicios. Only a check is saved, in `libro.practica`.
- **The demo is a ghost finger:** `D.actua` sends the same touches a person would, so it can never show a gesture the game does not accept. In the demo a shot on target always goes in.
- **Two new plays, in matches too.** *Pared*: after you pass, the passer sprints ahead for 1.5 s, so passing back finds them behind the defender. *Cortar el pase* (`potrero/corte.js`): the rival turns their body to one of two receivers and passes; slide to that side. About one in three tackles of a match is now this.
- **Help in a match:** rings and instructions appear the first two times you do each gesture, ever (`K.ayuda(what)` reads `libro.seen`), then they are gone. Learning a drill switches its help off too. What replaces them is the body: before a tackle the rival pushes the ball 1.7 further away for a moment; the kicker opens their body to the side of the shot.
- **Repetir la jugada:** Historia only, once per match, free, never sold. Offered on a goal against or a shot of yours that did not go in; it leaves by itself after 2.6 s and the clock waits. `foto()` saves the state when a play opens; the `moviola` phase runs the tape backwards and restores it. The retry is drawn again, so it is not the same shot twice. After a missed tackle the retry is the save.
- **Duración:** 1, 2 or 3 minutes in Partido rápido (`libro.quick.min`). `LAST` is set per match and the list of plays is built once per minute, so the rival keeps attacking. When you lead by more than three in a long match the rival pushes harder.
- **After a defeat** a cone button opens the group you needed most: goals against, missed tackles or missed shots.
- **Robots:** `node potrero/practica.robot.mjs LOOK 390x844 SHOTS tiros,pases` plays every drill (demo and three good ones) and checks the layout; `node potrero/repite.robot.mjs LOOK SIZE SHOTS` checks the rewind, the lengths and the door after a defeat; `bots.mjs NAMES N LEVEL SECONDS MINUTES` takes a match length.
- Win rates with robots at level 1 after this: novato 67 %, casual 96 %. Not measured with people.

## QA round: a new player, every screen, the back button (01/01/2027)

- **A match left half way goes on:** `ancla` writes `libro.curso` (score, minute, what is left, penalties) at each change in Historia and in Partido del día; `retoma` reads it when the same match opens again. Historia says "Quedó 0 a 1" and the button says Seguir. Leaving used to erase a defeat. It is not part of the cloud copy. Partido rápido starts over.
- **Back button or gesture of the phone:** in a match it opens the pause, in a menu it goes back one screen, on the home it leaves.
- **Double tap:** a second tap on the same spot within 320 ms of a new menu screen is ignored. A tap anywhere else counts.
- **Plastilina, bodies next to the camera:** who is hidden for a shot stays hidden until the play ends. Before, defenders vanished and came back in the middle of it. After a goal, a passer who is behind the scorer does not run across the camera.
- **Retro text:** dark plates only behind notes (`.nota`), never behind titles. A note of several lines is one block (`.renglon`).
- **Robots:** `node potrero/sigue.robot.mjs LOOK SIZE SHOTS` checks leaving, reloading, penalties, back and double tap. Robots wait 340 ms before each tap, like a person.

## First match by Guido: choppy, never tackled, passes read as runs (01/01/2027)

Guido: "levemente trabado [...] cuando corro a un punto elude siempre, no sé la sacan nunca, despues a veces toco para pasarl y me toma que corro a ese lugar".

- **Never tackled, true:** runs start about 50 units out and shooting opened at 46, so in 114 runs nobody lost the ball before the shot (0 %). Shooting now opens at 38, the first warning comes after 0.3 s instead of 0.7, and see `reread` above. Running without looking now loses it 31 % of the time at level 1 and 44 % at level 8 with "Buenos". Changing side at the "!" still gets through about 4 in 5 at level 1.
- **Pass or run:** a finger that slid 18 px on a mate was always read as a run (0 of 250 were passes). Now a touch that starts on a mate needs 30 px to become a drag, the whole body counts from head to feet (50 px around), and the mate counts where it was when you touched and when you let go. 99 to 100 % pass with a shaky finger, and taps on clear grass are still always a run.
- **Choppy:** far players were drawn at full detail. `detail` in `muneco.js` picks it by size on screen: 1.80 to 0.87 million triangles a frame in Plastilina, same look. The camera follows time, not frames (`glide`). A warning no longer drops the speed to 0.72 (now 0.9, and the warning lasts longer instead), and reaching a tapped point slows down over 0.4 s instead of stopping dead. Retro bodies move at 30 poses a second when running, 20 otherwise (were 20 and 13). Quality also steps down on really slow phones, whose frames were being ignored. Not measured on a real phone.
- **Plastilina on a slow phone** (Guido: it was Plastilina): `tier` in `potrero.js` has five steps. Each one lowers resolution; from the first, shadows refresh every other frame; from the second, half the grass and a smaller shadow map. It moves one step after 0.6 s under about 48 frames a second, remembers the step for the next visit, and goes back to full quality if nothing helps (a phone capped at 30). On a computer with no graphics card, step two costs half of full quality and looks the same at phone size.
