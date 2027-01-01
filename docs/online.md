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

Taken from the Seasons of FIFA 13 and 14, without packs or cards. Until step 7 of the plan everyone plays with the same strength.

- **Divisions (31/12).** From 10 to 1. A season is ten matches and goes by wins, because no match can be drawn. You go up the moment you reach the number.

| División | 10 | 9 | 8 | 7 | 6 | 5 | 4 | 3 | 2 | 1 |
|---|---|---|---|---|---|---|---|---|---|---|
| Wins to go up | 4 | 5 | 5 | 6 | 6 | 7 | 7 | 7 | 7 | 8, a title |
| Fewer than this, down | never | 2 | 3 | 3 | 4 | 4 | 4 | 5 | 5 | 6 |

- **Buscar rival.** The main button. First your own division, after 3 s two away, after 6 s anyone. At 15 s it offers the machine and keeps looking. At 60 s it stops.
- **The machine** plays the five of another club and is called "Máquina" from the first screen to the last. It picks without seeing your choice. It counts for the season from División 10 to 7.
- **What does not count for the season:** more than 5 matches a day with the same rival, the machine from División 6 up, and losing to someone two or more divisions above.
- **Strangers see a club name made from two lists** (`online/apodo.js`), never what you typed. The table too. A friend who enters by your link sees your name.
- **Leaving.** Before the first play nobody loses and the other phone looks again by itself. After it, you lose. Three times in a day and until tomorrow you only play the machine.
- **Coins.** Half of a Historia match with no gate money, no daily cap. The search screen says it. Paid once per match (`libro.cobro`).
- **A friend's match** counts for the clásico and nothing else: no season, no coins. Every rival you met has a page with the total, the streak, the last matches and the goals.
- **Old accounts:** level L became division `max(1, 11 - L)`, points became wins, and levels over 10 became titles. The change happens when the server reads the player (`mudar`).

## Copa del Finde (01/01/2027)

Saturday and Sunday, 18 to 23 h in Argentina. The phone shows the hour in its own time. Up to 7 matches, equal teams, people only.

- **Who enters:** anyone with 3 online matches in the divisions, the machine included. The plan said "one finished season", which can be ten matches: too long a door with few people.
- **It is open from the first day.** The plan waited for 20 people a week. With an empty queue the screen says so, never offers the machine, and the closed screen's main button invites a friend.
- **Order:** matches won, goal difference, goals, and who got there first.
- **The same rival** twice per weekend at most, and the second time only after 12 s of waiting. Two friends cannot hand each other the Copa.
- **It does not touch the divisions.** It pays coins like any match with a stranger. Leaving loses it; a rival who never arrives costs nothing. A match that starts before 23 counts.
- **Champion:** the first of the table, half an hour after Sunday's close, if at least 4 clubs played. The title is written once, the first time anyone opens the Copa after that; if nobody opens it for a week, that title is lost.
- **Prize:** the ball "De la Copa", which cannot be bought, and a count of titles. The shirt patch of the plan is not built.
- **Built in** `online/finde.js` (window, order), `busca` with `copa: true` and `finde` in `online/servidor.js`, the queue `cola:copa`, and the `finde` screen in `potrero/duelo.js`. Records last 30 days.

## How it is built

- `online/arbitro.js`: the rules and the machine (`pensar`), with no network. The queue is one hash, `cola`, read and changed by one script in `online/banco.js`, so two people can never take the same rival. `online/servidor.js`: the requests. `online/banco.js`: the store. `api/online.js`: the Vercel function.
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

```bash
node online/finde.prueba.mjs
```

```bash
node potrero/finde.robot.mjs pixel http://127.0.0.1:3100 390x844
```

Both test the Copa and move the local server's clock through `/reloj`, which exists only in `tools/online.mjs`. They need a fresh server. `finde.robot.mjs LOOK URL SIZE SHOTS real` plays one whole Copa match.

`partido` plays a match between two browsers, `corte` cuts the signal and closes the app, `nadie` leaves both without touching, `calle` is Buscar rival with two phones, then alone against the machine. Each run needs its own server: two runs on one server meet each other in the queue.

```bash
node potrero/calle.estados.mjs potrero http://127.0.0.1:3100 390x844
```

`calle.estados.mjs` shows the states that are hard to reach: going up, going down, a title, three exits, no quota, a rival who never arrives.

## Not checked

Two real phones on a mobile network. How the machine feels: against a simulated player it loses 44, 60 or 64 matches of 100, depending on aim, and no person has measured it.

The free store: a match between two people costs about 300 commands (measured with `docs/plan/red/gasto.mjs`), against the machine about half (estimate), a full minute searching alone about 100 (counted by hand). When the store refuses, the game says "El online descansa hasta el mes que viene".

## Next

Your team counts, after looking at 200 real matches. 2v2 to 4v4 is still an idea.

- **Deleting yourself:** `baja` removes the caller's own player, table row, rivals and head-to-heads. The robots call it at the end, so a check against the live site (`node potrero/duelo.robot.mjs pixel '' https://bola-futbol.vercel.app 390x844 partido`) leaves nothing in the global table. There is no button for it yet.
- **Live since 30/12/2026** with the free Upstash Redis on the personal Vercel.

- **Moving the saves (30/12):** `tools/mudanza.js` goes first in both pages. On `revancha-mu.vercel.app` it jumps to the new address with the save in the hash; the new page takes it only when it comes from the old address and is further along than what is there, and keeps the replaced one as `.antes`. It needs the redirect of the old domain switched off in Vercel. Check: `node tools/mudanza.robot.mjs` after `npm run site`.

## Closing a match, and what an attacker found (01/01/2027)

A match is closed in one place, `cerrar` in `online/servidor.js`. It reads the room and every record it will change, works out the result, and writes all of it in one step only if nothing changed meanwhile (`junta` in `online/banco.js`). If the store fails halfway nothing is written, and the next request that opens the room closes it.

- A club is in one match at a time. `enjuego` keeps its seat for both queues; a second phone gets the same match.
- Nobody loses a match that never started. With a friend it starts when both are there; cancelling the wait closes the room.
- Leaving counts as at least 3-0 for the one who stayed.
- If both lose signal, the match goes on when one returns.
- A Copa match that ends after the champion is written does not count, and the end screen says so.
- **Vercel's filter in the middle of a match (01/01/2027):** it can answer 403 with a page of its own. That used to read as "the room is gone" and threw the player out. Now only an answer from our server closes a room. If the filter insists, the page reloads once a minute at most, so the browser passes the check, and comes back to the same match. The firewall keeps its default settings.
- **A reload comes back to the room:** `enSala` keeps the code for the tab until the match ends, so a phone that drops the tab while you send the link, or a reload, returns to it. Tested by `duelo.robot.mjs LOOK SHOTS BASE SIZE filtro`.
- Searching stops being limited as if every phone had its own address: many phones share one.
- Names are checked word by word, so surnames that contain an insult are accepted.

```
node tools/online.mjs 3100
node online/choques.prueba.mjs 3100
```

Known and left as is: one person can create several clubs and use them to win the Copa.
