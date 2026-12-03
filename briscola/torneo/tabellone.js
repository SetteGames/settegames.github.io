/**
 * IL TABELLONE: solo conti, niente pagina (4 dicembre 2026)
 * =========================================================
 * Eliminazione diretta da 2 a 32 nomi. Se i nomi non sono 4, 8, 16 o 32, chi
 * avanza riposa al primo turno e i riposi si spargono su tutto il tabellone.
 * Lo stato intero sta nel link, dopo il `#`: il server non lo vede mai.
 *
 *   t = { formato, dove, quando, nomi, esiti, terzo, ora }
 *   nomi   nell'ordine del sorteggio
 *   esiti  esiti[turno][partita] = 0 (da giocare), 1 (vince il primo), 2 (il secondo)
 *   terzo  lo stesso, per la finale del terzo posto
 */
export const MASSIMO = 32;
export const LUNGHEZZA_NOME = 32;

export const pulisci = (s, quanto = LUNGHEZZA_NOME) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, quanto);

/** Quanti posti ha il tabellone: la potenza di due che li contiene tutti. */
export const postiPer = (n) => { let p = 2; while (p < n) p *= 2; return p; };

/** L'ordine in cui le partite del primo turno ricevono il riposo: prima le più lontane fra loro. */
function sparsi(quante) {
  let o = [0];
  while (o.length < quante) o = o.flatMap((x) => [x * 2, x * 2 + 1]).sort((a, b) => a % 2 - b % 2 || o.indexOf(a >> 1) - o.indexOf(b >> 1));
  return o;
}

/** I posti del primo turno: ogni nome al suo, `null` dove si riposa. */
export function posti(nomi) {
  const p = postiPer(nomi.length);
  const riposa = new Set(sparsi(p / 2).slice(0, p - nomi.length));
  const fila = [...nomi];
  return Array.from({ length: p / 2 }, (_, i) => [fila.shift(), riposa.has(i) ? null : fila.shift()]).flat();
}

export function mescola(nomi, caso = Math.random) {
  const a = [...nomi];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function nuovo(nomi, altro = {}) {
  const esiti = [];
  for (let k = postiPer(nomi.length) / 2; k >= 1; k /= 2) esiti.push(Array(k).fill(0));
  return { formato: 'coppie', dove: '', quando: '', ...altro, nomi, esiti, terzo: 0, ora: 0 };
}

/** La partita com'è adesso: chi gioca, chi ha vinto, se è un riposo. */
export function partita(t, turno, i) {
  let due;
  if (turno === 0) { const p = posti(t.nomi); due = [p[2 * i], p[2 * i + 1]]; }
  else due = [partita(t, turno - 1, 2 * i).vince, partita(t, turno - 1, 2 * i + 1).vince];
  if (turno === 0 && due[1] === null) return { due, riposo: true, esito: 1, vince: due[0], perde: null };
  const pronta = due[0] != null && due[1] != null;
  const esito = pronta ? t.esiti[turno][i] : 0;
  return { due, riposo: false, pronta, esito, vince: esito ? due[esito - 1] : null, perde: esito ? due[2 - esito] : null };
}

/** La finale del terzo posto: fra chi perde le semifinali. C'è da quattro nomi in su. */
export function terzoPosto(t) {
  if (t.nomi.length < 4) return null;
  const s = t.esiti.length - 2;
  const due = [partita(t, s, 0).perde, partita(t, s, 1).perde];
  const pronta = due[0] != null && due[1] != null;
  const esito = pronta ? t.terzo : 0;
  return { due, riposo: false, pronta, esito, vince: esito ? due[esito - 1] : null, perde: null };
}

/**
 * Segna chi ha vinto (0 toglie il risultato). Se era già passato qualcun altro,
 * le partite che dipendevano da lui si rifanno. Restituisce quante ne ha tolte.
 */
export function segna(t, turno, i, esito) {
  let tolte = 0;
  if (turno === 'terzo') { t.terzo = esito; return 0; }
  t.esiti[turno][i] = esito;
  for (let r = turno + 1, k = i >> 1; r < t.esiti.length; r++, k >>= 1) {
    if (t.esiti[r][k]) tolte++;
    t.esiti[r][k] = 0;
  }
  if (turno < t.esiti.length - 1 && t.terzo) { t.terzo = 0; tolte++; }
  return tolte;
}

export const campione = (t) => partita(t, t.esiti.length - 1, 0).vince;

/** Il turno da giocare adesso: il primo con una partita aperta. */
export function turnoDiOra(t) {
  for (let r = 0; r < t.esiti.length; r++) if (t.esiti[r].some((_, i) => !partita(t, r, i).esito)) return r;
  return t.esiti.length - 1;
}

export function nomeTurno(t, r) {
  if (r === 0 && t.nomi.length < postiPer(t.nomi.length) && t.esiti.length > 1) return 'Primo turno';
  return { 1: 'Finale', 2: 'Semifinali', 4: 'Quarti', 8: 'Ottavi', 16: 'Sedicesimi' }[t.esiti[r].length];
}

/* --------------------------------------------------------------- il link */

const inBase = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const daBase = (s) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export function inLink(t) {
  return inBase(JSON.stringify([1, t.formato === 'coppie' ? 'c' : 's', t.dove, t.quando, t.nomi.join('\n'), t.esiti.flat().join('') + t.terzo, t.ora]));
}

/** Rilegge un link. `null` se è rotto o tagliato: non si indovina niente. */
export function daLink(s) {
  try {
    const [v, f, dove, quando, nomi, esiti, ora] = JSON.parse(daBase(s));
    if (v !== 1) return null;
    const elenco = String(nomi).split('\n').map((x) => pulisci(x)).filter(Boolean);
    if (elenco.length < 2 || elenco.length > MASSIMO) return null;
    const t = nuovo(elenco, { formato: f === 'c' ? 'coppie' : 'soli', dove: pulisci(dove, 60), quando: pulisci(quando, 60) });
    if (!/^[012]+$/.test(esiti) || esiti.length !== t.esiti.flat().length + 1) return null;
    let k = 0;
    t.esiti = t.esiti.map((r) => r.map(() => Number(esiti[k++])));
    t.terzo = Number(esiti[k]);
    t.ora = Number.isFinite(ora) ? ora : 0;
    return t;
  } catch { return null; }
}
