# Bola Fútbol

Fútbol de barrio para la web y el celular. Partidos de 40 segundos que se deciden con el dedo: elegís el pase, dibujás el tiro, vas al quite y volás al palo. Niveles numerados que no terminan nunca, cada vez más difíciles, con fichajes y entrenamiento.

Dos modos con la misma partida: **Plastilina** y **Retro**. Se cambia arriba a la izquierda.

**Online:** uno contra uno. Buscás rival y subís de la División 10 a la 1, o invitás a un amigo con un link. Si no hay nadie, jugás contra la máquina. Está en `docs/online.md`. Aparece solo si el proyecto tiene la base Redis conectada.

- `/` es el juego nuevo (`potrero/`).
- `/clasico` es el anterior, con ligas, estadio y eventos (`src/`).

`npm run site` arma los dos en `dist/`; es lo que publica Vercel. El detalle del juego nuevo está en `docs/jugada.md`.

## El clásico en tu compu

```sh
npm run serve
```

Abrí http://127.0.0.1:3000/. El juego guarda la partida en el navegador.

## Un solo archivo

`npm run build` junta `src/` en `dist/index.html`, que abre sin servidor y es lo que se sube al artifact privado.

## Pruebas

Juego nuevo, desde `potrero/`: `node junta.mjs` lo arma, `node robot.mjs potrero SALIDA` y `node robot.mjs pixel SALIDA` lo juegan entero, `node bots.mjs novato,casual,bueno,experto 60 1 60` mide la dificultad.

El clásico:

Con Playwright instalado (`npm install --no-save playwright`):

- `npm run ds`: el sistema de diseño no puede empeorar (`qa/ds-baseline.json`).
- `npm run qa:flow`: todo el recorrido del juego.
- `npm run qa:screens`: 15 pantallas a 320, 390 y 1440, con chequeos de tamaño táctil, textos partidos, contraste y superposiciones.
- `npm run qa:play`: el motor del partido.
- `npm run qa:human`: tiros dibujados con pulgares humanos (cuidadoso, rápido, torpe, con comba).
- `npm run qa:flight`: el vuelo de la pelota, con cuadros parejos y desparejos.
- `npm run qa:drill`: las 20 situaciones de "Entrenar", jugadas con gestos humanos.

Las reglas de la interfaz están en `docs/handbook.md`; la historia de cada versión, en `docs/history.md`.

## Créditos

Los jugadores, las canchas, el barrio y la hinchada son esculturas propias hechas con código, en `muneco/`. La dirección visual está en `docs/look.md`.

La patada, el pase y las atajadas usan animaciones grabadas de [Mixamo](https://www.mixamo.com), de Adobe, pasadas a nuestro esqueleto con `tools/figure/moves.py`.

Los sonidos son grabaciones: la hinchada es de Gregor Quendel (CC BY 4.0); los golpes, el vidrio y los botones vienen de OpenGameArt y Kenney (CC0).

## Canchas

Hay cinco, en los dos estilos: El Potrero, Club Social, Municipal, La Caja y El Coloso. Se construyen por partes con las monedas del club, en 14 obras. Para ver una sin llegar hasta ahí, agregá `?cancha=1` a `?cancha=5` a la dirección.
