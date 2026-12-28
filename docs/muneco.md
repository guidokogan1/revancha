# Toy look: Brawl Stars plus Wonderbox (one play, waiting for Guido's verdict)

Guido, 2026-12-28, after rejecting the anime play: *"iría con una mezcla de clash royale mejor brawl stars y wonderbox"*. And while it was being built: *"Bastante bien en cómo diseñan caras los de esos juegos, que se sientan como esos diseños"*. `main` and the live game are untouched.

- Source: `muneco/`. `node muneco/junta.mjs` builds `dist/muneco.html`, one file.
- Everything is one 3D world: no cut-ins, no illustrations. `Muneco` extends the game's `Player`, so the motion-captured clips, foot planting and keeper hands are the engine's own; only the body is new (`figura.js`, swapped in at bundle time).
- From Wonderbox: floating pitch of rounded grass blocks that rises at the start and ripples on kicks and goals, block trees and houses, cloud sky, white pill for the score.
- From Brawl Stars: big heads, thick limbs and boots, sculpted brows that move, heavy lids, smirks and clenched teeth, saturated kits, thick-outlined round buttons and lettering.
- Faces: each character has its own jaw, nose, brows, eye shape and mouth (`shape` and `face3` in `gente.js`); eight expressions follow the play.
- Keeper: reads the direction from the start of the stroke, so a slow stroke gets saved more often.
- Pixel ratio drops by itself when frames run long.

Checks: `node muneco/gestos.mjs`, `node muneco/balance.mjs`, `node muneco/prueba.mjs <prefix> 390x844 mano 0.8,0.7`, `node muneco/hoja.mjs <prefix> cara gestos` (character sheets).

Not verified: a real phone, its frame rate, and how the sound feels.

## Verdict and the real match (28 December 2026)

Guido on the toy play: "Me gusta ehh, se fue lo del simulado y la vista desde arriba, pero me gusta por donde va, hay que trabajarlo mucho pero va mucho mejor". The direction is approved; the look now goes into the full game.

- `tools/bundle.mjs` swaps the engine's figures, stadium, pitch, places and lens for the toy ones in `muneco/juego/`. Simulation, decisions, cameras, marks and menus are the same code as before.
- Seen from above: the decision camera sits at 0.8 rad of tilt (`HIGH` in `src/gfx/index.js`) and pulls back so every option fits.
- The goal grew from 5.6 to 6.4 units (`BAR`) so a 5.95 unit figure fits under it; heights scale with `LIFT` 1.9 in both `core.js` and `game.js`.
- Interface: Lilita for titles, Fredoka for text, 4 px ink outline, light top and dark bottom inside each button (Brawl Stars button, id 465); white rounded panels with an ink base and one big yellow action (Wonderbox, id 707).
- Taps on a teammate count the whole body, head included.
- Still on `estilos`, not on `main`. Not verified: a real phone, its frame rate, sound.
