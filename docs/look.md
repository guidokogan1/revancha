# The look: real footage, not a toy

Guido, 27/12/2026, on [a tweet by @Ryomenex](https://x.com/ryomenex/status/2136943095375900745): *"esto mismo quiero que pase con nuestro juego, hoy se ve muy primer prompt [...] esa calidad quiero"*, then *"esa calidad realista"* and *"También a los jugadores, a la pelota, los movimientos, todo tiene que sentirse más realista, menos plastilina"*.

This replaces the earlier Pixar direction.

## The prompt, adapted to Revancha

> A five-a-side match in a Buenos Aires neighbourhood that looks like filmed footage, not a low poly demo.
>
> **The place.** A potrero between real blocks: painted plaster and brick houses, tiled and iron roofs, water tanks, cables from pole to pole, laundry, parked cars, trees with leaves. Behind them, a skyline that gets paler with distance. Every stadium is a specific place with its own hour of the day.
>
> **The ground.** Worn grass over mud, bare earth in front of the goals, chalk that has been walked on, puddles outside the field that reflect the houses and the sky. Scanned materials with their own relief and roughness on every surface.
>
> **The players.** Adults with real proportions. Skin with pores, redness and stubble. Hair made of strands. Shirts and shorts that were simulated as cloth, so the folds fall where they would. They move as recorded people move: weight on the planted foot, balance, follow-through.
>
> **The ball.** Stitched panels, scuffs and mud. It is the size of a ball, it rolls without sliding and it drops at real speed.
>
> **Life.** A crowd of people, not pegs. Pigeons on the touchline that burst away when somebody shoots. Wind in the trees and the flags.
>
> **The camera.** An operator standing on the pitch: low, close, with a light pulse in the hand. Perfectly still while the player decides or aims.
>
> **The light.** Late sun, low and warm, long shadows, haze, a photographed sky that also lights the scene, reflections on wet ground, filmic tones.
>
> **Before adding anything new,** look at every frame at full size and fix whatever looks flat, plastic or like a toy.

## How each block is made

| Block | Source | Tool |
|---|---|---|
| Walls, roofs, ground, skies, trees | Poly Haven scans, CC0 | `tools/matter.py` → `src/gfx/matter-data.js` |
| Bodies | Blender Studio Human Base Meshes, realistic male, CC0 | `tools/figure/human.py` |
| Shirt and shorts | cloth simulation on that body | `tools/figure/dress.py` |
| Skin relief and folds | baked from the sculpt | `tools/figure/bake.py`, `atlas.py` |
| Expressions, boots, teeth | Snow, Blender Studio, CC BY | `tools/figure/snow.py`, `shape.py` |
| Movement | Mixamo motion capture | `tools/figure/moves.py` |
| Crowd | our own players, photographed at load in five poses | `src/gfx/fans.js` |

## Known limits

- It runs in real time in a browser, on a phone. The reference is a video, and it looks to us like it may be generated video: its houses and lamp posts change shape between frames. The aim is its light, materials and life, not an identical frame.
- Frame rate on a real phone has not been measured.
