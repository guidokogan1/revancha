# Revancha

Juego de fútbol 5 para la web y el celular. Armás un club de barrio y lo llevás de la Liga del Barrio a Primera en diez divisiones, con ligas a dos ruedas, copas, mercado, estadio y eventos al azar. Los partidos se juegan en tiempo real o se simulan.

## Jugar en tu compu

```sh
npm run serve
```

Abrí http://127.0.0.1:3000/. El juego guarda la partida en el navegador.

## Un solo archivo

`npm run build` junta `src/` en `dist/index.html`, que abre sin servidor y es lo que se sube al artifact privado.

## Pruebas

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

El cuerpo de los jugadores es el hombre realista de [Human Base Meshes](https://www.blender.org/download/demo-files/), de Blender Studio (CC0). Los gestos de la cara y los botines vienen de [Snow](https://studio.blender.org/characters/snow/), también de Blender Studio (Demeter Dzadik y equipo), con licencia CC BY. La ropa se simuló como tela y el relieve se horneó en Blender: el proceso está en `tools/figure/`.

Los materiales, los cielos y los árboles son escaneos de [Poly Haven](https://polyhaven.com) (CC0). La dirección visual está en `docs/look.md`.

La patada, el pase y las atajadas usan animaciones grabadas de [Mixamo](https://www.mixamo.com), de Adobe, pasadas a nuestro esqueleto con `tools/figure/moves.py`.
