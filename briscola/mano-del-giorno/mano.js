/**
 * LA MANO DEL GIORNO DI BRISCOLA: la logica, senza pagina
 * =======================================================
 * Funzioni pure: niente DOM, niente rete. Le usa `pagina.js`; la prova è
 * `Settebello/docs/crescita/strumenti/mano-del-giorno-briscola.prova.mjs`.
 * Le mani sono in `mani.json`, scritte da `Settebello/docs/crescita/strumenti/mano-del-giorno-briscola.ts`
 * (la soluzione esce dal motore del gioco, non da qui).
 */

const NOMI = { 1: 'asso', 2: 'due', 3: 'tre', 4: 'quattro', 5: 'cinque', 6: 'sei', 7: 'sette', 8: 'fante', 9: 'cavallo', 10: 're' };
export const SEMI = ['denari', 'coppe', 'spade', 'bastoni'];

/** «tre di coppe», senza articolo. */
export function nomeBreve(id) {
  const [seme, v] = id.split('-');
  return `${NOMI[Number(v)]} di ${seme}`;
}

/** «il tre di coppe», «l'asso di spade». */
export function conArticolo(id) {
  return id.split('-')[1] === '1' ? `l'${nomeBreve(id)}` : `il ${nomeBreve(id)}`;
}

/** Il giorno di oggi a Roma, AAAA-MM-GG: la mano cambia a mezzanotte italiana, per tutti nello stesso momento. */
export function giornoDiRoma(adesso = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(adesso);
}

/**
 * La mano di oggi: l'ultima con giorno <= oggi. Prima del primo giorno si mostra
 * la prima; dopo l'ultimo, l'ultima (la pagina non resta mai vuota).
 */
export function manoDi(mani, oggi) {
  if (!Array.isArray(mani) || mani.length === 0) return null;
  const ordinate = [...mani].sort((a, b) => a.giorno.localeCompare(b.giorno));
  const passate = ordinate.filter((m) => m.giorno <= oggi);
  return passate.length ? passate[passate.length - 1] : ordinate[0];
}

const virgola = (n) => String(n).replace('.', ',');

/** Il verdetto per la carta scelta: era la migliore? quanto vale ogni carta? Tutto dai numeri del file. */
export function verdetto(mano, scelta) {
  if (!mano.mano.includes(scelta)) throw new Error(`carta non in mano: ${scelta}`);
  const giusta = scelta === mano.soluzione.carta;
  const meno = Math.round((mano.valori[mano.soluzione.carta] - mano.valori[scelta]) * 10) / 10;
  const titolo = giusta ? 'Giusta: era la carta migliore!' : 'Non era la carta migliore';
  // A mazzo finito le prese si contano esatte: lì non è una media.
  const sotto = mano.mazzo === 0 ? `finisci ${virgola(meno)} punti sotto` : `finisci in media ${virgola(meno)} punti sotto`;
  const prima = giusta
    ? `Hai giocato ${conArticolo(scelta)}.`
    : `La migliore era ${conArticolo(mano.soluzione.carta)}. Con ${conArticolo(scelta)} ${sotto}.`;
  return { giusta, titolo, righe: [prima, ...mano.perche], meno };
}

/** Per ogni carta in mano, i punti con cui finisci in media a fine smazzata: la didascalia sotto alla carta. */
export function didascalie(mano) {
  return Object.fromEntries(mano.mano.map((id) => [id, `${virgola(mano.valori[id])} punti`]));
}

/**
 * Come si presenta la mano rispetto a oggi: «oggi» (è quella di oggi), «ultima» (oggi è dopo l'ultima
 * mano pubblicata: non si dice «oggi» e non si promette quella di domani) o «prima» (non è ancora iniziato).
 */
export function momento(mano, oggi) {
  if (mano.giorno === oggi) return 'oggi';
  return mano.giorno < oggi ? 'ultima' : 'prima';
}

/** La chiave dove il browser ricorda la risposta di oggi: resta sul telefono, non va in nessun posto. */
export const chiaveDi = (giorno) => `briscola-mano:${giorno}`;
