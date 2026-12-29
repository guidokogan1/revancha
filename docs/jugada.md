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
