# Online

1v1 is built (29/12). 2v2 to 4v4 is still an idea, at the end.

Guido, 25/12: "poder jugar online un partido de uno contra uno, dos contra dos, tres contra tres o cuatro contra cuatro, con arquero automático pero que el que toma decisiones del arquero cuando le patean sea el capitán del equipo, osea uno de los jugadores".

Guido, 29/12: "Dale, ahora armemos el online uno contra uno". "también tiene que existir como una tabla global [...] o entre amigos [...] tener un historial quizás con alguien y ver cómo le vas ganando a lo largo del tiempo [...] Habría que armar un universo atrás de eso. Puedes fijarte en el Ultimate Team del FIFA, pero del FIFA 13, 14, porque hoy en día es muy de sobres y cartas".

## The match

- Someone makes a room and sends the link. The match starts when the other person opens it.
- Six attacks, three each. Attacks 1, 2, 5 and 6 are a pass and a shot. Attacks 3 and 4 are free kicks with a wall. A draw goes to penalties, in pairs, until one wins.
- Both choose at the same time and neither sees the other's choice. The attacker picks who receives and the defender picks whom to mark. The shooter drags the ball and the keeper drags a ring over the goal. A shot inside the ring is saved.
- A pass that beats the mark gives a closer shot against a smaller ring. A pass that is read gives a far shot against a bigger one.
- Running at the marker is the third hidden choice (30/12). If the defender stayed on the passes, the carrier gets past and shoots from the closest spot against the smallest ring. If the defender came out, the ball is lost without a shot. The most to win and the most to lose.
- 7 seconds for a pass, 9 for a shot. When the clock ends, the referee chooses for you.
- Leaving, or 30 seconds without signal, loses the match.

## The universe

Taken from the Seasons of FIFA 13 and 14, without packs, cards or better players: everyone plays with the same strength.

- **Level.** A season is 10 matches: 3 points for a win. Reach the goal (10 + 2 per level, up to 24) and you go up. A bad season takes you down.
- **Clásico.** Every rival you met has a page with the total, the streak, the last matches and the goals. From there you challenge them again and they see it when they open the game.
- **Global table.** By level and then points. Only the first 5 matches a day against the same rival count for the table, so two friends cannot farm it. The clásico counts them all.

## How it is built

- `online/arbitro.js`: the rules, with no network. `online/servidor.js`: the requests. `online/banco.js`: the store. `api/online.js`: the Vercel function.
- `potrero/red.js`: the client. `potrero/duelo.js`: the screens and the plays.
- The server decides everything. A phone sends its choice and gets the result, never the rival's choice before time.
- No sockets: the phone asks again while it waits. The store is Redis over HTTPS (`KV_REST_API_URL` and `KV_REST_API_TOKEN`). Without them the game hides the Online button and the rest works the same.
- No accounts: a random key lives in the phone. Clearing the browser loses the profile.

## The club copy (31/12)

Step 2 of the plan: a club that cannot be lost. It needs no account, no email and no password.

- **It saves itself.** `potrero/copia.js` sends the club to the server about 5 s after something changes, at most every 20 s, and when the page is hidden. With no signal the game plays the same and sends it later.
- **What identifies a club is its 32 hex secret** (`libro.red.key`). The link `/#club=SECRET` carries it after the `#`, so it never reaches a server log, and it is wiped from the address bar on arrival. Whoever has the link has the club: the screen says so.
- **Six letters** move it to another phone: consonants only, one use, 10 minutes, stored hashed, 10 tries every 10 minutes per address and 2000 for everyone together.
- **Safari can delete the save** after seven days of use without a visit. The server sets a cookie the page cannot read (`HttpOnly`, `Secure`, `SameSite=Strict`, 400 days). If the save is gone, `vuelve` finds the club through it and asks before using it.
- **Two phones:** each copy has a version. If only one side moved, the other catches up by itself in the menu. If both moved, "Jugaste en dos lugares" shows both and the person picks. The replaced one stays in `localStorage` under `bola-futbol.antes`; no screen restores it yet.
- **A copy is checked** in the browser and on the server with the same `online/sano.js`: shape, sizes, no markup in any text.
- Verbs in `online/copia.js`: `guarda`, `estado`, `trae`, `pasa`, `recibe`, `vuelve`. `baja` also deletes the copy and the cookie.
- Tests: `online/prueba.mjs`, and `node potrero/club.robot.mjs LOOK SHOTS http://127.0.0.1:3100 390x844`, which plays three phones: link, letters, catching up, a clash, a broken link, no signal and a wiped save.

## Tests

```bash
node tools/online.mjs 3100
```

```bash
node online/prueba.mjs
```

```bash
node potrero/duelo.robot.mjs potrero "" http://127.0.0.1:3100 390x844 partido
```

`partido` plays a match between two browsers, `corte` cuts the signal and closes the app, `nadie` leaves both without touching.

## Not checked

Two real phones on a mobile network, and how many matches a day the free store holds (the estimate is about 1,200 a month).

## Next

2v2 to 4v4, with a captain per team who picks the dive. Strangers only if the first is fun.
- **Deleting yourself:** `baja` removes the caller's own player, table row, rivals and head-to-heads. The robots call it at the end, so a check against the live site (`node potrero/duelo.robot.mjs pixel '' https://bola-futbol.vercel.app 390x844 partido`) leaves nothing in the global table. There is no button for it yet.
- **Live since 30/12/2026** with the free Upstash Redis on the personal Vercel.

- **Moving the saves (30/12):** `tools/mudanza.js` goes first in both pages. On `revancha-mu.vercel.app` it jumps to the new address with the save in the hash; the new page takes it only when it comes from the old address and is further along than what is there, and keeps the replaced one as `.antes`. It needs the redirect of the old domain switched off in Vercel. Check: `node tools/mudanza.robot.mjs` after `npm run site`.
