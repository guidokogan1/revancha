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
