# Screens, practice, first times and copy

> One of the four studies behind [plan.md](plan.md). Where they disagree, plan.md wins.

UX and writing plan. Read from the code on 31/12/2026. "Fact" = read or measured; "Bet" = my position, not tested with a person. Amounts in {braces} belong to the economy plan.

## 0. The ten decisions
1. **Three levels, never four.** Inicio, a hub (Jugar or Mi club), a screen. Any match is 3 taps from Inicio, and 1 to 2 from the end of the last one.
2. **One pattern for everything you buy: "la vitrina".** One object big in 3D, its name, one line on what it does, one yellow button with the price, arrows for the next. It is the `equipo` screen that exists today. Players, stadium works, sponsors, shirts and balls all use it: learned once, used five times.
3. **Four doors in Mi club:** Equipo, Fichajes, Estadio, Vestuario. The sponsor is a tab of Estadio, not a fifth door.
4. **Two ladders, two words.** Historia climbs **niveles** (up, endless). Online climbs **divisiones** (towards the 1). Today both say "Nivel" or "Torneo".
5. **The rule for help:** *in a match the game may say what happened, never what to do.* What to do lives in Práctica.
6. **A new player still learns:** each gesture is taught the first two times it is done, ever, in any mode. It is Guido's own R57, extended from shots to tackles, saves, corners and running.
7. **Partido rápido:** four rows with good defaults, one tap plays. "1 minuto" is today's match as it is. Two and three minutes need a real change: past the first minute the rival stops attacking (measured, § 3).
8. **Práctica:** six groups, 18 drills. 16 use mechanics that exist, 2 need building. You watch once, do it three times, the third without help.
9. **No stars and no coins in Práctica.** Only a check. Stars would be a third ladder.
10. **First times are one line on the real screen,** never a modal or a tour. Nine in total, one at a time, gone once done.

## 1. Screen map
| Screen | Protagonist | Main action | From | Back goes to |
|---|---|---|---|---|
| Inicio | the 9 and the logo | Jugar | open the game | |
| Jugar | the next rival | Historia | Inicio | Inicio |
| Próximo partido (today `copa`) | the rival captain | Jugar | Historia, Mi club, end of match | Jugar |
| Partido rápido | the chosen pitch | Jugar | Jugar | Jugar |
| Online | your division | Buscar rival | Jugar | Jugar |
| Práctica | the list of six | a group | Jugar, after a loss | where it came from |
| Mi club | your stadium with your team in it | Jugar, or Elegir sponsor when none is signed | Inicio, end of match | Inicio |
| Equipo / Fichajes (two tabs) | one player | Entrenar, Fichar | Mi club | Mi club |
| Estadio: Obras / Sponsor (two tabs) | the stadium, or the board | Construir, Firmar | Mi club | Mi club |
| Vestuario: Camiseta / Pelota (two tabs) | the 9 wearing it, or the ball | Usar, Comprar | Mi club | Mi club |
| Fin | the result | Seguir, Otra vez, Otro rival | a match | Inicio |

**Taps.** Jugar, Historia, Jugar. Jugar, Partido rápido, Jugar. Jugar, Online, Buscar rival. Jugar, Práctica, group. All 3. From Fin: rápido and práctica 1, historia 2 (Seguir, Jugar). Today Inicio reaches Historia in 2 taps and rápido in 1, so this order costs one or two taps. If that hurts, the fix is one line: Inicio shows "Seguir" to someone who already played, and it opens Próximo partido.

**Leaves the menu:** "Mirar". It teaches nothing. The code stays; the robots use it.

**Rules for every screen**
- Back is always top left. Coins are top right in Mi club, its screens, and the end of a Historia match. Not in Jugar, Online or Práctica.
- The look switch and the sound stay on Inicio and Fin, as today.
- A dot on a door means one thing: *something here can be done now*. Mi club carries the dot of its doors.
- Escape or Back closes, Enter presses the yellow button, arrows move the vitrina. Focus lands on the yellow button on entering. Each swipe in a vitrina also has its arrow button.
- Pages never scroll. Whatever does not fit is another item of the vitrina.

## 2. Wireframes at 390x844
`[[ ]]` yellow button, `( )` round icon, `< >` arrows, `*` dot. The scene is full screen behind everything.

```
INICIO                        JUGAR                         PRÓXIMO PARTIDO (exists)
+--------------------------+  +--------------------------+  +--------------------------+
|[Plastilina|Retro]   (son)|  |(<)       Jugar           |  |(<)                 (club)|
|          BOLA            |  | [ Arce looks at the      |  |      Nivel 2, final      |
|         FÚTBOL           |  |   next rival captain ]   |  |         TITANES          |
|         Nivel 2          |  |                          |  | "Acá mandamos nosotros." |
|                          |  |[[ > HISTORIA           ]]|  |  Ellos 65   Nosotros 61  |
|     [ the 9, ball ]      |  |[[ Nivel 2, con Titanes ]]|  |       Pegan fuerte       |
|                          |  | (bolt)  Partido rápido   |  |   [ their 3 players ]    |
|       [[ > JUGAR ]]      |  | (globe) Online         * |  |      [[ > JUGAR ]]       |
|       ( Mi club ) *      |  | (cone)  Práctica         |  |     o---o---o---O        |
+--------------------------+  +--------------------------+  +--------------------------+

MI CLUB                       EQUIPO (exists)               FICHAJES (exists)
+--------------------------+  +--------------------------+  +--------------------------+
|(<)  Bola, nivel 2  (o)180|  |(<)[Equipo|Fichajes](o)180|  |(<)[Equipo|Fichajes](o)180|
|                          |  |          Ataque          |  |          Banda           |
| [ your stadium from the  |  |         ARCE  65         |  |       FIGUEROA  66       |
|   stand, with your works,|  |     Más fácil el gol     |  |    Titular: Luna, 55     |
|   boards, shirt, ball ]  |  |      [ the player ]      |  |      [ the player ]      |
| (Equipo)*  (Fichajes)    |  |  60  55 [65] 55  65      |  |       [66]  58  61       |
| (Estadio)  (Vestuario)   |  |(<)[[ENTRENAR 54 (o)]](>) |  |(<)[[ FICHAR 82 (o)]] (>) |
|      [[ > JUGAR ]]       |  |                          |  |                          |
+--------------------------+  +--------------------------+  +--------------------------+

ESTADIO, OBRAS                ESTADIO, SPONSOR              VESTUARIO
+--------------------------+  +--------------------------+  +--------------------------+
|(<)[Obras|Sponsor]  (o)180|  |(<)[Obras|Sponsor]  (o)180|  |(<)[Camiseta|Pelota](o)180|
|         Tribuna 2        |  |    Pizzería La Gloria    |  |         A rayas          |
| Entran {300} personas más|  | {8} monedas por partido  |  |                          |
| [ your stadium, the new  |  |      Dura un nivel       |  | [ the 9 wearing it, turns|
|   part drawn as a ghost ]|  | [ their board and shirt ]|  |   with a finger ]        |
|        o  O  o  o        |  |         o  O  o          |  |       o  O  o  o  o      |
|(<)[[CONSTRUIR 150(o)]](>)|  |(<)    [[ FIRMAR ]]    (>)|  |(<)[[COMPRAR 60 (o)]] (>) |
+--------------------------+  +--------------------------+  +--------------------------+

PARTIDO RÁPIDO                PRÁCTICA                      FIN (won, Historia)
+--------------------------+  +--------------------------+  +--------------------------+
|(<)    Partido rápido     |  |(<)      Práctica         |  |[Plastilina|Retro]   (son)|
| [ the chosen pitch, live,|  | [ the 9 and the keeper   |  |   [BOLA 2 90' 1 TEROS]   |
|   the ball in front ]    |  |   warming up ]           |  |        ¡GANAMOS!         |
|Duración  (<)1 minuto  (>)|  | (o) Tiros           2/4  |  |   2 goles, 1 atajada     |
|Cancha    (<)Sorpresa  (>)|  | (o) Pases           0/3  |  |         (o) +35          |
|Pelota    (<)La de casa(>)|  | (o) Gambeta          ok  |  | [ three of yours, happy ]|
|Jugadores (<)Los míos  (>)|  | (o) Quites          0/3  |  |                          |
|      [[ > JUGAR ]]       |  | (o) Atajadas        0/3  |  |[[> SEGUIR]](club)*(casa) |
|                          |  | (o) Pelota parada   0/2  |  |                          |
+--------------------------+  +--------------------------+  +--------------------------+
```

- **Fin, lost:** "Otra vez", Mi club, and a cone that opens the drill for what hurt most (most goals in saves, most missed tackles, or shots). It replaces every "what you should have done" line.
- **Fin, quick match:** no coins. "Otro rival" or "Otra vez", and Inicio. As today.
- **Práctica** is a list, not circles: six names with progress do not fit under 50 px discs, and "Pelota parada" would wrap in Retro (R9).
- **Mi club never lists numbers.** The stadium is the report. The old "oficina" with panels felt like software and like AI.

**1440 and 844x390.** Same screens, no extra panels.

| | 1440x900 | 844x390 |
|---|---|---|
| Vitrina, Próximo partido, Fin | text and buttons on the left third, object on the right (today's `wide` framing) | same split; quote and road hidden, one line of note |
| Jugar | four doors stacked on the left, scene on the right | Historia on top, the other three in one row under it |
| Mi club | doors and Jugar in one row, bottom left; the stadium fills the rest | doors in a row, Jugar at the end of it |
| Partido rápido | rows on the left, the pitch changes on the right | rows in two columns of two, Jugar under them |
| Práctica | six rows on the left | two columns of three |

**The two looks** share structure, order and words; only the skin changes. Plastilina: round, blurred background, close camera, dark plates under text. Retro: square plates, 4 px border, camera from above, so Mi club and Obras show the whole pitch. Retro letters are wider: "CONSTRUIR 150" between two arrows is the tightest line, so check it first at 320 px.

## 3. Partido rápido
| Row | Options | Default | Note |
|---|---|---|---|
| Duración | 1, 2, 3 minutos | 1 minuto | then the last one used |
| Cancha | the five, plus Sorpresa | Sorpresa | all open, as today |
| Pelota | every ball in the game | the one you use | also the ones not bought: it is where you try them |
| Jugadores | Los míos, Flojos, Buenos, Cracks | Los míos | both teams change together |

The choice is saved. The second time, the yellow button repeats it. "Otro rival" skips this screen.

**Jugadores, how (bet).** `hardness()` uses the tournament level and the gap with your players. For the three fixed qualities take the gap as 0 and level 1, 6 or 20, which gives a base of 0.12, 0.63 and 1.16 with today's formula. Flojos: nobody `habil`. Cracks: all wingers and strikers `habil`. Your faces and names stay. Coins, Historia and Online are not touched.

### What longer matches need
**Facts.** The clock is `LAST = 40`, a constant in `jugada.js`. It counts match time, slower than real time while you aim or run. I ran 5 bot matches per length on a copy of the build with that number changed (Retro, no screen, nothing in the repo touched). Three of the 15 stalled after a handful of plays and are dropped; I think it is a fault of my fast simulation (a foul waits on a real timer), not of the game.

| `LAST` | Real seconds to 90' | What happened |
|---|---|---|
| 40 (today) | 50 to 66 | a normal match |
| 80 | 145 to 160 | 3-2, 5-1, 5-3 |
| 120 | 249 to 251 | 3-0, 6-0, 6-0, 8-0 |

So "1 minuto" is today's match, and multiplying the number is wrong twice: 120 lasts over four minutes, and **the rival disappears**. `agenda()` prepares 4 to 6 moments; when the list ends, `flow()` always gives `'carrera'`, your attack. In the 120 runs almost everything after the first minute was attack.

**The change**
1. `LAST` becomes a value of the match (`game.largo`). `K.LAST` is copied once at start-up, so it must become a getter or `lleva.js` keeps the 40.
2. When the list is empty, ask for a new `agenda()` instead of `'carrera'`, never the same moment twice in a row. This is the one that matters.
3. Limits that count once per match (`contra` up to 2, `pushed` once) renew with each agenda.
4. The last play stays at the last 10 units. The board still goes from 0 to 90'.
5. Start with 40, 65 and 90, then measure with change 2 in place until they land on 60, 120 and 180 real seconds, give or take 15. `medir.mjs` cannot do it today: it does not know how to run with the ball and opens `dist/potrero.html`, which is not in `dist` now.

Penalties come on top (18 and 22 s in the two clean runs that had them). R22 says 28 choices and two and a half minutes at most so that a match "does not tire". Three minutes breaks it, so it is a choice, never a default. Historia stays at one minute.

## 4. Práctica
**One drill, about 40 seconds**
1. **Mirá (3 s).** The play happens by itself, done right, with a hand drawing the gesture. One line, six words at most. A tap skips it.
2. **Te toca.** Three good ones finish it, shown as three dots. A miss costs nothing and says why in one line. No clock, no score.
3. **The third is "Sin ayuda":** no ring, no line, no hand. That is how it looks in a match.
4. **"Ya la tenés."** Main: Siguiente (next drill of the group, then the next group). Beside it: Otra vez, and the list.

The demo needs little: the robots already play each move with `fire`, `choose`, `go` and `hit`. Only shots have a hand today; the other gestures need theirs. "Otra vez" comes one step harder through `hard()`, fixed at 0.1 in practice today.

**No stars.** The check says "I know this move" and nothing asks you to come back. Passing a drill with "Sin ayuda" also turns off its help in matches.

Status: **today** = there is a button for it. **Setup** = the mechanic exists; it needs its own start and its own "well done". **Build** = new.

| Group | Drill | Teaches | Line of the demo | Status |
|---|---|---|---|---|
| Tiros | Al palo libre | shoot where the keeper is not, quickly | Buscá el palo que deja libre | Setup |
| | Con comba | a curved stroke bends the ball | Dibujá una curva | Setup |
| | De lejos | far away, only the corner goes in | De lejos, bien a la punta | Setup |
| | Penal | one kick, he moves first | Esperá que se mueva | Setup, `penal` exists |
| Pases | Al libre | pick the mate with room | Tocá al que está solo | Setup |
| | Por arriba | with a rival in the way, it goes over | Si lo tapan, va por arriba | Setup, lofts by itself |
| | Pared | pass, run, get it back | Tocá y seguí corriendo | **Build**: nobody returns the ball on purpose |
| Gambeta | Cambio de lado | read the crouch, change side | Cuando se agacha, cambiá | Setup |
| | Dos seguidos | keep the head up after the first | Pasaste uno. Viene otro | Setup |
| | Encarar y patear | run, choose, finish | Acercate y pateá | Today, "Atacar" |
| Quites | Barrida | go when the ball is near | Esperala y barré a la pelota | Today, "Quitar" |
| | El que amaga | wait for the second move | No te comas el amague | Setup, feints exist |
| | Cortar el pase | step into the lane | Metete en el camino | **Build**: only online has it, by turns |
| Atajadas | Volar | dive to the side of the ball | Mirá la pelota y volá | Today, "Atajar" |
| | Con efecto | the ball bends late | Esperá que doble | Setup, `late0` exists |
| | De penal | less time | Elegí un palo y volá | Setup |
| Pelota parada | Córner | volley or header, on time | Soltá cuando llega | Today |
| | Tiro libre | over the wall or around it | Por arriba o por afuera | Today |

Not proposed, because the engine has no such thing: a chip, soft and hard shots, a standing tackle, taking the corner cross yourself. Each one is a new gesture, and R22 says a new gesture has to replace another.

## 5. First times and help
### First times of the club

One dark line over the yellow button, with a short bounce on what it names. Tapping anywhere else works as always. It goes away when the thing is done, or on the second visit. One per screen, never two at once, saved in `libro.seen`. With reduced motion there is no bounce.

| # | When | Where | Copy | Goes when |
|---|---|---|---|---|
| 1 | first coins, won or lost | Fin | Con esto entrenás y fichás. Está en Mi club. | you leave Fin |
| 2 | first visit | Mi club | Este es tu club. Empezá por entrenar a uno. | you open Equipo |
| 3 | first visit with enough coins | Equipo | Entrenar le suma 5 para siempre. | first training |
| 4 | first visit | Fichajes | Son tres. Después de cada partido vienen otros. | first signing, or next visit |
| 5 | first signing that stays on the bench | Equipo | Quedó en el banco. Tocá Poner para que juegue. | he plays, or next visit |
| 6 | first time a work can be paid | Estadio | Cada obra trae más gente. Más gente, más monedas. | first work |
| 7 | first sponsor, on finishing level 1 | Mi club, then Sponsor | Tres marcas quieren estar en tu camiseta. Elegí una. | first contract |
| 8 | first visit | Vestuario | Cambia cómo se ve tu equipo, no cómo juega. | next visit |
| 9 | first time online | Online | Jugás con tu equipo contra gente. Si ganás, subís. | first match |

Lines 6, 7 and 9 describe rules the other plans are deciding. **If the rule changes, the line changes: copy states what the code does.** The rewind has no tutorial: its button explains itself (§ 6).

### Help inside matches: what exists and what to do
"First 2" means the first two times that person does the gesture, ever, in any mode. "Fact" means it says what happened. All of it stays in Práctica except in the "Sin ayuda" try.

| Today | Where | Decision in Historia, Rápido and Online |
|---|---|---|
| Hand, dotted line, target | shot | First 2. Already so |
| "Buscá el palo libre", "Más alto o con comba", "Terminá adentro del arco" | after a miss (`kindNote`) | First 2 already. The same advice on the practice end screen stays |
| "Arrastrá para correr", "Tocá a uno para pasarla", "Pateá cuando quieras" | running (`lleva.js`) | First 2. Already so |
| Green ring, closing ring, "¡Ahora!" | tackle and corner (`cue`) | **First 2, then off.** It is the clearest "cortá justo en este momento" |
| "Aros juntos: deslizá", "Apuntá y soltá con los aros juntos" | tackle and corner | First 2 |
| Ring where the ball will go, "Deslizá hacia el aro" | save | **First 2, then off.** It gives the answer. The ball in flight is enough to read |
| "Esperá a que patee" | save, touched too early | First 2 |
| "Por arriba de la barrera" | free kick | First one. Already so |
| "Por arriba o con comba" | online free kick, always | First 2 |
| "Arrastrá la pelota al arco" after 5 s still, "Arrastrá desde la pelota", "Más largo, hasta el arco" | shot | Keep. It rescues someone stuck, it does not coach |
| "Pateá", "Arrastrá a dónde volás" | online | Keep, shorter: "Pateás", "Atajás". Turns with a clock must say who you are |
| "Vamos al ataque", "A defender", "Por la banda" | start of a play | First match only |
| "Se viene X. Vas con Y", "Atajás vos, Vega" | tackle, save | Keep the second. The first becomes "Vas con Paz" |
| "Última jugada", "¡Contra!", "¡Falta!", "¡Penal!" | match | Keep. Fact |
| "Te apuraste", "Llegaste tarde", "Era al otro palo", "La pelota dobló", "Te leyó" | after a miss | Keep. Fact, and the way to learn alone |
| "Te leyó: arrastrá más rápido", "Soltá con los aros juntos" | after a miss | Cut to the fact: "Te leyó", "Llegaste tarde" |
| Faded mark on a covered mate (`tapado`) | running | First 2. Seeing who is free is the decision |
| "!" over the defender | running | **Keep.** It is the rival's move, not an order. Doubt below |
| Yellow boot near the goal | running | Keep. It is a button |
| Time almost stops when you lift the finger | running | Keep. It is what makes it playable on a phone and not tiring. It lets you think, it does not think for you |
| Slow time while aiming, tackling, saving | all | Keep. It already shrinks with difficulty in tackles and saves |

**Three things this needs**
- New counters `seen.quites`, `seen.atajadas`, `seen.pases`, next to the ones for shots, running and corners. Someone who already has matches in their stored progress starts with them full.
- **A body that says what the ring said.** Today the tackle is timed on distance alone, with nothing else to see. Before the ring goes, the rival needs a longer touch as the window opens, and the corner needs the shadow of the ball on its spot. Without that, removing the ring removes the game.
- **A check before shipping:** with the ring off, the "ordinary player" robot must win at least 4 of 10 tackles in level 1. If not, widen the window; don't bring the ring back.

The new player's path: the first match is already fixed as attack, tackle, save, corner, so each gesture is taught there once, and once more the next time it comes up. After that they are on their own, with the cone on the end screen if they lose.

## 6. Copy sheet
Button text is the action. Amounts come from the code or the economy plan. `/` separates strings, `//` groups of them.

| Where | Text |
|---|---|
| Inicio | Jugar / Mi club / Nivel 2 / new player: Hoy se gana |
| Jugar | Historia / under it: Nivel 2, con Titanes / new player: Halcones espera en la final // Partido rápido / Online / Práctica / challenge waiting, under Online: Sofi te desafía |
| Próximo partido | Nivel 2, final / Nivel 3, partido 2 de 5 / Ellos 65 / Nosotros 61 / Jugar |
| Partido rápido | Duración / Cancha / Pelota / Jugadores / Jugar // 1 minuto, 2 minutos, 3 minutos / Sorpresa / Los míos, Flojos, Buenos, Cracks |
| Online | División 8 / 12 de 16 puntos / Buscar rival / Invitar a un amigo / Tabla // Buscando rival / nobody found: No hay nadie ahora. Invitá a un amigo o probá en un rato. / Invitar / Buscar de nuevo |
| Mi club | Equipo / Fichajes / Estadio / Vestuario / Jugar / Elegir sponsor |
| Equipo | Entrenar 54 / Poner / Vender por 21 / en el banco / Te faltan 12 monedas / Te falta 1 moneda |
| Fichajes | Fichar 82 / Titular: Luna, 55 / empty: Ya los fichaste. Jugá y vienen más. |
| Obras | Tribuna 2 / Entran {300} personas más / Construir 150 / Lista / all done: Tu estadio está completo. // locked: Se abre en el nivel 4 |
| Sponsor | {8} monedas por partido / {20} por cada victoria / Dura un nivel / Firmar // signed: Firmaste con Pizzería La Gloria / next: Te queda hasta terminar el nivel |
| Vestuario | Camiseta / Pelota / Comprar 60 / Usar / Puesta, En juego (the one in use) |
| Práctica | Tiros / Pases / Gambeta / Quites / Atajadas / Pelota parada / Mirá / Te toca / Sin ayuda / Ya la tenés / Siguiente / Otra vez / group done: Ya sabés todos los tiros |
| Fin | ¡Ganamos! / Perdimos / ¡Campeones! / Sufrido, pero sirve / La próxima sale / Seguir / Otra vez / Otro rival // cone, for screen readers: Practicar quites, Practicar atajadas, Practicar tiros |
| Level up | Nivel 3 / Le ganamos a Titanes / +{82} / the new thing, if any: Se abrió el Municipal / Seguir |
| Rewind, Historia only | Repetir la jugada / Te quedan 4 hoy / none left: Mañana tenés 10 más |
| Pause | Pausa / Seguir / Salir del partido / Historia, on leaving: Lo empezás de nuevo |
| Not saved | No se pudo guardar. Si cerrás, se pierde. |
| No signal | Sin señal. Probá de nuevo. / Reintentar |

**Where the rewind shows (bet).** Not a question that stops the match: that is the tiredness of the old version. A small round button on the replay of a goal against or a missed shot, for as long as the replay lasts. Ignore it and the match goes on. Never online. It needs a photo of the match at the start of each moment, which does not exist today. Its price and number belong to the money plan.

### Voice
The voice is a friend from the neighbourhood watching from the touchline. Says little, never lectures, never sells.

| Do | Don't | Why |
|---|---|---|
| Llegaste tarde | ¡Ups! No lograste quitar la pelota, ¡intentá otra vez! | says what happened, once |
| Entrenar 54 / Te faltan 12 monedas | Mejorar jugador / Fondos insuficientes | the verb, the price, how much |
| Son tres. Después de cada partido vienen otros. | ¡Bienvenido al mercado de pases! | a rule, not a greeting |
| No hay nadie ahora. Invitá a un amigo. | Error de emparejamiento | what to do next |
| Cambia cómo se ve, no cómo juega | Ítem cosmético | words a person says |
| Perdimos. La próxima sale. | ¡Derrota! | we, not a system |

- Voseo always. "Nosotros" for the team, "vos" for your hands. One sentence, eight words; two only if the second changes what you decide.
- Exclamation marks only for a goal, a save, a win or a foul. Never on a button. No "¡Genial!", no emoji, no middle dots.
- Figures for numbers: "1 moneda", "2 monedas". If title and button already say it, there is no third text. Say what is lost before it is lost.

### Glossary: one name for each thing
| Name | It is | Never |
|---|---|---|
| Historia | the road against the machine | carrera, campaña, torneo |
| nivel | one step of Historia: 3 to 6 matches, the last one is the final. Today "Torneo" | división, temporada |
| división | one step of Online. Today "Nivel" | liga, rango, nivel |
| Mi club | everything that is yours | oficina, base, Mi equipo |
| fuerza | the number of a player or a team | nivel, media, rating |
| monedas | the only money | plata, créditos, puntos |
| fichar, vender, entrenar | what you do with players | comprar, mejorar, upgradear |
| obra | a stadium improvement. You build it | mejora, expansión |
| sponsor | the brand that pays you | patrocinador, auspiciante |
| Vestuario | shirts and balls | tienda, skins |
| Práctica, practicar | the drills | entrenamiento. *Entrenar* is spending coins on a player |
| quite | taking the ball. *Barrida* is the move | robo, entrada, tackle |
| repetir la jugada | the rewind | boost, vida, revancha. *Otra vez* is playing the whole match again |

Pelota, cancha, arco, arquero, palo, banco: always these. "Cancha" is where you play; "Estadio" is the building you improve.

## 7. Order, each step shippable alone
1. **Menus** and the words nivel and división, with Equipo and Fichajes inside Mi club. No new mechanics.
2. **Partido rápido:** four rows. One minute can ship before two and three.
3. **Práctica,** with what exists. **Before step 4:** first there is a place to learn, then help leaves the matches.
4. **Help out of matches:** counters, body signals, robot check.
5. **Estadio, Sponsor, Vestuario** with their first times, once the economy is balanced. Then Pared and Cortar el pase.

## 8. Doubts
- **One tap more to play.** The new order is clearer but Historia goes from 2 taps to 3. "Seguir" on Inicio would fix it; I would watch one person first.
- **Tackles without the ring** are the biggest risk here. The game may become unfair rather than demanding. Only phones and people will tell.
- **The "!" over the defender.** By the letter of what Guido said it might go too. I keep it because in Retro on a phone the crouch is a few pixels. Try without it once the tackles are settled.
- **"Nivel" and "división":** he used both words for both modes. My split needs his yes.
- **All balls free in Partido rápido** may cut the wish to buy them. I think trying one sells it.
- **Not verified:** any of this with a person, on a real phone, or in Plastilina; the lengths for 2 and 3 minutes are a starting guess.
