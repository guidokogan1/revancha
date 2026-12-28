# Anime look (one play, rejected by Guido 2026-12-28)

Verdict: *"Está bastante random todo eh, muy trucho, son pngs flotando, se siente rarísimo"*. Replaced by `docs/muneco.md`.

Guido chose the anime style on 2026-12-28: *"Probemos el de anime a ver qué tal"*. This is one complete play, separate from the game. `main` and the live game are untouched.

- Source: `anime/` (`jugada.js` scenes and drawing, `jugada.css` plates, `arte/` illustrations). `node anime/junta.mjs` builds `dist/anime.html`, one file.
- Everything is drawn on a 2D canvas with illustrated sprites. The 3D engine is not used: the illustrations hold up better than toon-shaded bodies.
- Play: run, rival cut-in, choice (dribble, pass, long shot), draw the shot, eyes, special shot, flight with the camera behind the ball, goal or save, again.
- Keeper: he sways, and he leans towards the drawn target while the finger is down. A slow stroke gets read.
- Art was generated locally with an anime image model; invented crests, brands and numbers were painted out.

Checks: `node anime/gestos.mjs <prefix>` (gestures, keys, touch targets, outcomes), `node anime/balance.mjs` (goal rates by play style), `node anime/prueba.mjs <prefix> 390x844 mano 0.8,0.7` (frames of one play).

Goal rates, 30 shots each: quick to the free side 70 to 87 %, slow to the free side 17 to 53 %, without looking 7 to 27 %.

Not checked: a real phone, and how it holds up over a full match.
