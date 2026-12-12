/**
 * IL CRUSCOTTO DEL FONDATORE, IN NUMERI  (A-20261208-1c9526, 12 dic 2026)
 * =======================================================================
 *
 * Senza DOM: la pagina `pagine/cruscotto.js` la disegna, `server/prova/cruscotto.test.ts` la prova.
 * Parte solo da quello che `studio.portafoglio` restituisce (le metriche del registro, ognuna con la sua qualità)
 * e dagli obiettivi di `cruscotto-celle.json` (generato da `cruscotto.py` dalle CELLA.md). Un dato che manca
 * resta «manca», mai zero; un numero senza obiettivo non ha colore.
 */

/** Il numero guida dello studio (Carta): 10.000 € di ricavi al mese. */
export const OBIETTIVO_STUDIO_MESE = 10000;
/** Obiettivi uguali per tutti (Carta, giochi.yaml): ritorno D1 30%, D7 15%; primo traguardo 1.000 €/mese a gioco. */
export const OBIETTIVI_COMUNI = { d1: 0.30, d7: 0.15, ricavi_mese: 1000 };
/** Sotto questa quota dell'obiettivo il numero è rosso; fra la quota e l'obiettivo è ambra. */
export const QUOTA_AMBRA = 0.5;

const numero = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** verde = obiettivo raggiunto · ambra = almeno metà · rosso = meno · grigio = manca il numero o l'obiettivo. */
export function colore(valore, obiettivo) {
  const v = numero(valore);
  const o = numero(obiettivo);
  if (v === null || o === null || o <= 0) return 'grigio';
  if (v >= o) return 'verde';
  return v >= o * QUOTA_AMBRA ? 'ambra' : 'rosso';
}

/** Un numero del portafoglio ({valore, qualita}) → valore o null (un «mancante» non è zero). */
export const valoreDi = (x) => (x && x.qualita !== 'mancante' ? numero(x.valore) : null);

/** Ricavi di un gioco in 30 giorni = acquisti netti + pubblicità. Se uno dei due manca lo dice (`parziale`). */
export function ricaviGioco(g) {
  const nette = valoreDi(g?.somme?.entrate_nette_30);
  const pubb = valoreDi(g?.somme?.entrate_pubblicita_30);
  if (nette === null && pubb === null) return { valore: null, parziale: false, nota: 'nessun dato di ricavo' };
  const stima = g.somme?.entrate_nette_30?.qualita === 'stimato' || g.somme?.entrate_pubblicita_30?.qualita === 'stimato';
  return {
    valore: (nette ?? 0) + (pubb ?? 0),
    parziale: nette === null || pubb === null,
    stimato: stima,
    nota: [nette === null ? 'acquisti: manca' : null, pubb === null ? 'pubblicità: non collegata' : null].filter(Boolean).join(' · '),
  };
}

/** I ricavi dello studio: somma dei giochi. `giochiSenzaDato` = quanti non hanno nemmeno un numero. */
export function ricaviStudio(giochi) {
  let totale = 0;
  let conDato = 0;
  let parziali = 0;
  for (const g of giochi ?? []) {
    const r = ricaviGioco(g);
    if (r.valore === null) continue;
    conDato += 1;
    totale += r.valore;
    if (r.parziale) parziali += 1;
  }
  return {
    totale, conDato, parziali, giochiSenzaDato: (giochi ?? []).length - conDato,
    quota: Math.min(1, totale / OBIETTIVO_STUDIO_MESE), colore: colore(totale, OBIETTIVO_STUDIO_MESE),
  };
}

/** Il D7 di coorte: l'ultima settimana di nascita COMPLETA con almeno una persona; se non c'è, il D7 «esattamente il giorno 7». */
export function d7Coorte(g) {
  const sett = (g?.d7_settimane?.settimane ?? []).filter((x) => x.n > 0 && x.d7_completa && numero(x.d7) !== null);
  if (g?.d7_settimane?.qualita === 'verificato' && sett.length) {
    const x = sett[sett.length - 1];
    return { valore: x.d7, nota: `coorte ${x.settimana} → ${x.fino}, ${x.d7_num}/${x.d7_den}`, coorte: true };
  }
  const v = valoreDi(g?.metriche?.retention_d7);
  return { valore: v, nota: v === null ? 'manca' : 'D7 del giorno (nessuna coorte settimanale completa)', coorte: false };
}

/**
 * I cinque numeri di un gioco, ognuno col suo obiettivo e il suo colore.
 * `ob` = obiettivi del gioco da `cruscotto-celle.json` (nuovi_giorno_obiettivo); i comuni sono il ripiego.
 */
export function cinqueNumeri(g, ob = {}) {
  const nuoviGiorno = numero(ob.nuovi_giorno_obiettivo);
  const inst7 = valoreDi(g?.negozi?.totale?.installazioni);
  const nuovi7 = valoreDi(g?.somme?.uap_nuovi_7);
  const inst = inst7 === null ? null : inst7 / 7;
  const nuovi = nuovi7 === null ? null : nuovi7 / 7;
  const d1 = valoreDi(g?.metriche?.retention_d1);
  const d7 = d7Coorte(g);
  const ric = ricaviGioco(g);
  return [
    { k: 'installazioni', nome: 'Installazioni al giorno', valore: inst, obiettivo: nuoviGiorno, colore: colore(inst, nuoviGiorno), formato: 'decimale', nota: 'negozi, media degli ultimi 7 giorni' },
    { k: 'nuovi', nome: 'Nuovi al giorno', valore: nuovi, obiettivo: nuoviGiorno, colore: colore(nuovi, nuoviGiorno), formato: 'decimale', nota: 'prima partita avviata, media 7 giorni' },
    { k: 'd1', nome: 'D1', valore: d1, obiettivo: OBIETTIVI_COMUNI.d1, colore: colore(d1, OBIETTIVI_COMUNI.d1), formato: 'perc', nota: 'tornano il giorno dopo' },
    { k: 'd7', nome: 'D7 di coorte', valore: d7.valore, obiettivo: OBIETTIVI_COMUNI.d7, colore: colore(d7.valore, OBIETTIVI_COMUNI.d7), formato: 'perc', nota: d7.nota },
    { k: 'ricavi', nome: 'Ricavi 30 giorni', valore: ric.valore, obiettivo: OBIETTIVI_COMUNI.ricavi_mese, colore: colore(ric.valore, OBIETTIVI_COMUNI.ricavi_mese), formato: 'soldi', nota: ric.nota || 'acquisti + pubblicità' },
  ];
}

/** Un gioco sta nel cruscotto se è pubblicato su almeno una piattaforma o ha già numeri (gli altri sono in progetto). */
export function inCruscotto(g) {
  const live = Object.values(g?.rilasci ?? {}).some((r) => r?.stato === 'LIVE');
  return live || g?.registrata !== false;
}

/** Gli obiettivi per slug del pannello, dalle celle generate (`cruscotto-celle.json`); vuoto se il file non c'è. */
export function obiettiviPerSlug(celle) {
  const m = {};
  for (const c of celle?.celle ?? []) if (c.slug_pannello) m[c.slug_pannello] = c;
  return m;
}

/** Esperimenti aperti: quello scritto in ogni CELLA.md + le righe «in corso» del registro (E-NNN). */
export function esperimentiAperti(celle) {
  const dalleCelle = (celle?.celle ?? []).filter((c) => c.esperimento)
    .map((c) => ({ id: c.gioco, gioco: c.nome, testo: c.esperimento, fonte: 'CELLA.md' }));
  const registro = (celle?.esperimenti_aperti ?? [])
    .map((e) => ({ id: e.id, gioco: e.gioco, testo: e.ipotesi, prove: e.prove, fonte: 'registro' }));
  return [...registro, ...dalleCelle];
}
