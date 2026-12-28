# Toy look: Brawl Stars plus Wonderbox (the look of the game)

Guido, 2026-12-28, after rejecting the anime play: *"iría con una mezcla de clash royale mejor brawl stars y wonderbox"*. And while it was being built: *"Bastante bien en cómo diseñan caras los de esos juegos, que se sientan como esos diseños"*. `main` and the live game are untouched.

- Source: `muneco/`. `node muneco/junta.mjs` builds `dist/muneco.html`, one file.
- Everything is one 3D world: no illustrations. The only cut-in is the special shot. `Muneco` extends the game's `Player`, so the motion-captured clips, foot planting and keeper hands are the engine's own; only the body is new (`figura.js`, swapped in at bundle time).
- From Wonderbox: floating pitch of rounded grass blocks that rises at the start (the ripples on kicks were removed later), block trees and houses, cloud sky, white pill for the score.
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

## The bar: ZooSlam (2026-12-28)

Guido sent [@luccacerf's tennis game](https://x.com/luccacerf/status/2137327813690601757): "para que tengas como ley de a donde quiero llegar de calidad fluidez y estilo perfecto visual", "Quiero eso, un juego AAA". It is a browser game too, so its level is the bar for every screen. Mechanics and structure only: no character, name or art of it is copied.

| What it does | Where it is here now |
|---|---|
| The phone stays upright, the camera sits behind your player, characters are about 15% of the height | The match is no longer turned sideways: `.tall`, camera yaw -1.5, tilt 0.68, fov 50 in `aimCamera`; the shot is seen from behind the kicker |
| The far end is full: stand, signs, name painted on the turf | `far1` in `juego/estadio.js`, `painted` and `fringe` in `juego/piso.js` |
| Scoreboard in two slanted team bars with energy under each | `.board`, `.leg` |
| A VS card with two big faces, a bolt and compared numbers | `curtain`, `.half .champ`, `.vstat` |
| Home with the hero in the middle, coloured tiles at both sides, one big play button | `.mlist2` |
| Score card between points | `.wipe.tally` |
| The word of the play in the middle, slanted, with its reason | `.note2` |
| A ball trail with a white core | `Trail` in `fx.js` |

Still missing against it: a special shot that changes the whole stadium, screen changes with their own object (its tennis ball and grass wipe), hand made character sculpts, cloth and hair with more detail, illustrated cards, and the inner screens (squad, market, league) at the level of the home.

## The special shot ("Tiro especial")

Reference: the "zone" worlds of ZooSlam (`taste/refs/luccacerf-zooslam.md` in the router). The piece taken is the
structure: the pitch turns dark, the lines go neon, a world opens behind the goal, a cut-in shows the face, and
the world breaks like glass.

- **No extra button.** The flame bar under the home score fills with passes, steals, saves and shots (`FURY` in
  `src/game.js`). When it is full, the next shot is special. The drawing gesture is the same. About one or two a match.
- **The kicker chooses the world.** `traitOf`: best at shooting, *Cañonazo* (fire); at speed, *Relámpago*
  (bolt); at passing, *Huracán* (wind). Names in `SPECIAL`, colours in `TONES` (`muneco/juego/zona.js`) and in the
  `--fire/--wind/--bolt` tokens.
- **How it is drawn.** One pass at the end of the frame (`ZONE`), which reads the depth of the scene and repaints the
  floor, the lines, the goal and everything behind it. No meshes. It opens as a wave from the ball, and `zbreak` cuts
  it into shards on the goal, the save or the miss.
- **What it changes in play.** 20% faster, less scatter, and the keeper reaches 2.3 less. A shot at the keeper can
  still be saved.
- Leaving the aim keeps the bar full. With reduced motion there is no wave, no shards and a shorter cut.
- To try it: Entrenar, Tiro, last situation ("Tiro especial").

## Contact with the ball (toy body)

The ball is drawn bigger from above and lifted so it does not sink, so anything that touches it has to use its real
centre: `ball.position + steady.position`. `grip` in `muneco/muneco.js` closes the arms with the toy's own lengths.
`qa/ball-qa.mjs` measures against the toy's skull and boot.
