# The look: a toy you want to hold

Guido, 28/12/2026: *"iría con una mezcla de clash royale mejor brawl stars y wonderbox"*, then, on the first play: *"me gusta por donde va"*. The bar for every screen is [@luccacerf's tennis game](https://x.com/luccacerf/status/2137327813690601757): *"Quiero eso, un juego AAA"*. Mechanics and structure are taken from the references, never a character, a name or a piece of art.

This replaces the real footage look of 27/12 (its engine files are still in `src/gfx/`, swapped out by `tools/bundle.mjs`).

## Rules

- **One material family.** Everything is a rounded, matte, painted object: grass blocks, box trees, houses, stands, people. Bevels catch the light. No scanned textures, no photographs.
- **Colour is saturated and flat; the light does the modelling.** Warm key, cool sky fill, soft contact shadow under every body and ball.
- **People are adults with big heads,** short bodies, thick limbs and large boots. Each has a jaw, nose, brows, eyes and mouth of their own (`shape` in `muneco/gente.js`). Faces act: eleven moods.
- **Joints stay closed.** A sleeve follows the arm from a cap at the shoulder, whatever the pose.
- **Movement is recorded.** The clips are motion capture (R47); only the body is a toy.
- **The interface is the same toy.** Ink outline of 4 px, light top and dark bottom inside each button, one big yellow action per surface, Lilita for titles and Fredoka for text.

## Where each piece lives

| Piece | File |
|---|---|
| Bodies, faces, hair, kit | `muneco/figura.js`, `muneco/muneco.js`, `muneco/gente.js` |
| Stadiums, stands, fans, trees, houses | `muneco/juego/estadio.js` |
| Pitch, lines, grass edges | `muneco/juego/piso.js` |
| World of the special shot | `muneco/juego/zona.js` |
| Menu scenes | `src/gfx/scenes.js` |
| Buttons, panels, type | `src/styles.css` |

## Not measured

A real phone: its frame rate, its touch and how the recorded sounds feel in the hand.
