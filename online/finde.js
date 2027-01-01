const HOUR = 3600000, DAY = 24 * HOUR, ART = 3 * HOUR, FROM = 18, TO = 23;
export const TOPE = 7, DEBUT = 3, MINIMO = 4, IGUAL = 2, CIERRE = HOUR / 2;
const sabado = (now) => { const local = now - ART, day = Math.floor(local / DAY), since = (day + 5) % 7; return (day - since) * DAY + ART; };
const clave = (sat) => new Date(sat - ART).toISOString().slice(0, 10);
export function finde(now) {
  const sat = sabado(now), days = [sat, sat + DAY, sat + 7 * DAY].map((day) => [day + FROM * HOUR, day + TO * HOUR]), open = days.find(([from, to]) => now >= from && now < to), next = open || days.find(([from]) => now < from), end = days[1][1], over = now >= end;
  return { key: clave(sat), open: !!open, opens: next[0], closes: next[1], over, last: clave(over ? sat : sat - 7 * DAY), firme: !over || now >= end + CIERRE, now };
}
export const fichaCopa = () => ({ w: 0, l: 0, gf: 0, gc: 0, res: [], vs: [] });
export const cuenta = (key, copa) => key == copa.key && !(copa.over && copa.firme);
export const jugados = (one) => one.w + one.l;
export function sumar(one, won, [mine, theirs], rival) { one[won ? 'w' : 'l']++; one.gf += mine; one.gc += theirs; one.res.push(won ? 1 : 0); one.vs.push(rival); return one; }
export const puntos = (one, late) => one.w * 1e6 + (Math.max(-400, Math.min(400, one.gf - one.gc)) + 400) * 1000 + Math.min(900, one.gf) + 0.9 - Math.min(0.8, Math.max(0, late) / (40 * HOUR));
export const cruzable = (a, b) => a.vs.filter((id) => id == b).length < IGUAL;
