/**
 * CRUSCOTTO — la pagina del fondatore  (A-20261208-1c9526, 12 dic 2026)
 * ====================================================================
 *
 * Una pagina sola che Giorgio apre al posto dei brief: i ricavi dei 30 giorni contro i 10.000 €/mese, per ogni
 * gioco i cinque numeri (installazioni al giorno, nuovi, D1, D7 di coorte, € 30 giorni) col loro obiettivo e il
 * colore, il semaforo crash, lo stato delle celle e gli esperimenti aperti.
 *
 * I numeri vengono SOLO dal registro delle metriche, cioè da `studio.portafoglio` (nessuna azione nuova nel server).
 * Stato delle celle ed esperimenti stanno nei documenti, non nel portafoglio: li legge `cruscotto-celle.json`,
 * generato da `.tools_and_configs/scripts/studio/cruscotto.py`. Se il file non c'è, la pagina dice «da collegare».
 * Ogni numero porta il pallino della sua qualità (verificato / stimato / mancante), come il Portafoglio.
 */
import * as api from '../api.js';
import { h, scheda, tabella, pill, soldi, perc, kpi, erroreBox } from '../ui.js';
import {
  OBIETTIVO_STUDIO_MESE, OBIETTIVI_COMUNI, cinqueNumeri, ricaviStudio, inCruscotto,
  obiettiviPerSlug, esperimentiAperti,
} from '../cruscottoCalcolo.js';

const COLORI = { verde: 'var(--verde)', ambra: 'var(--ambra)', rosso: 'var(--rosso)', grigio: 'var(--ink3)' };
const PAROLE = { verde: 'obiettivo raggiunto', ambra: 'a metà strada', rosso: 'lontano', grigio: 'manca il dato o l\'obiettivo' };
const SEMAFORO = { verde: 'verde', giallo: 'ambra', rosso: 'rosso', grigio: '' };
const STATI_CELLA = { lancio: 'viola', crescita: 'verde', recupero: 'ambra', rendita: 'cielo', progetto: '', fermo: '' };

const dec = (n) => (n === null || n === undefined ? '—' : new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(n));
const FORMATI = { decimale: dec, perc: (n) => perc(n), soldi: (n) => soldi(n) };

const pallino = (c, titolo) => h('span', {
  class: 'pallino', role: 'img', title: titolo, 'aria-label': titolo, style: { color: COLORI[c] ?? COLORI.grigio, flex: '0 0 auto' },
});

/** Una cella: valore grande, «obiettivo X» sotto, pallino del colore. */
function cella(n) {
  const f = FORMATI[n.formato];
  const mancante = n.valore === null;
  return h('div', { style: { display: 'grid', gap: '2px', minWidth: '96px' }, title: `${n.nome}: ${n.nota}` },
    h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontVariantNumeric: 'tabular-nums', fontWeight: 600 } },
      mancante ? h('span', { style: { color: 'var(--ink3)', fontWeight: 400 } }, 'manca') : f(n.valore),
      pallino(n.colore, PAROLE[n.colore])),
    h('span', { style: { fontSize: '11.5px', color: 'var(--ink3)' } },
      n.obiettivo === null ? 'senza obiettivo' : `obiettivo ${f(n.obiettivo)}`));
}

function cellaSemaforo(g) {
  const s = g.semaforo_crash;
  if (!s) return h('span', { style: { color: 'var(--ink3)' } }, 'non letto');
  const motivi = (s.motivi ?? []).join(' · ');
  const parola = s.senza_dati ? 'senza dati' : s.colore;
  return h('span', { title: motivi || 'nessun problema', style: { display: 'inline-flex', gap: '6px', alignItems: 'center' } },
    pill(parola, s.senza_dati ? '' : SEMAFORO[s.colore] ?? ''));
}

async function leggiCelle() {
  try {
    const r = await fetch('./cruscotto-celle.json', { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

function schedaRicavi(p, giochi) {
  const r = ricaviStudio(giochi);
  const pct = Math.round(r.quota * 100);
  return scheda('Ricavi degli ultimi 30 giorni', h('div', { style: { display: 'grid', gap: '10px' } },
    h('div', { class: 'griglia g4' },
      kpi('Ricavi 30 giorni', soldi(r.totale), r.giochiSenzaDato ? `${r.giochiSenzaDato} giochi senza dato` : 'acquisti + pubblicità'),
      kpi('Obiettivo al mese', soldi(OBIETTIVO_STUDIO_MESE), 'numero guida della Carta'),
      kpi('Raggiunto', `${(r.totale / OBIETTIVO_STUDIO_MESE * 100).toFixed(2).replace('.', ',')}%`, r.colore === 'grigio' ? 'manca il dato' : PAROLE[r.colore]),
      kpi('Mancano', soldi(Math.max(0, OBIETTIVO_STUDIO_MESE - r.totale)), 'al mese')),
    h('div', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct, 'aria-label': 'ricavi contro obiettivo mensile',
      style: { height: '10px', borderRadius: '5px', background: 'var(--riga, rgba(128,128,128,.25))', overflow: 'hidden' } },
      h('div', { style: { width: `${Math.max(pct, r.totale > 0 ? 1 : 0)}%`, height: '100%', background: COLORI[r.colore] } })),
    r.parziali ? h('p', { style: { margin: 0, color: 'var(--ink3)', fontSize: '12.5px' } },
      `${r.parziali} giochi hanno solo una parte del ricavo (la pubblicità non è ancora collegata): il totale è un minimo.`) : null),
  { nota: `studio.portafoglio · ultima raccolta ${p.raccolta?.ultima ?? 'mai'}` });
}

function schedaNumeri(giochi, ob) {
  const righe = giochi.map((g) => ({ g, n: cinqueNumeri(g, ob[g.app]) }));
  const colonne = [
    { titolo: 'Gioco', cella: (r) => h('span', { style: { fontWeight: 600 } }, r.g.nome) },
    ...['installazioni', 'nuovi', 'd1', 'd7', 'ricavi'].map((k, i) => ({
      titolo: righe[0]?.n[i].nome ?? k, cella: (r) => cella(r.n[i]),
    })),
    { titolo: 'Semaforo crash', cella: (r) => cellaSemaforo(r.g) },
  ];
  return scheda('Cinque numeri per gioco', tabella(colonne, righe, { vuoto: 'Nessun gioco nel pannello.' }),
    { nota: `verde = obiettivo · ambra = almeno metà · rosso = meno · D1 ${Math.round(OBIETTIVI_COMUNI.d1 * 100)}% · D7 ${Math.round(OBIETTIVI_COMUNI.d7 * 100)}% · ${soldi(OBIETTIVI_COMUNI.ricavi_mese)}/mese per gioco` });
}

const daCollegare = (titolo) => scheda(titolo, h('p', { style: { margin: 0, color: 'var(--ink2)' } },
  'Da collegare: manca ', h('code', {}, 'cruscotto-celle.json'),
  '. Lo genera ', h('code', {}, '.tools_and_configs/scripts/studio/cruscotto.py'), ' e si copia accanto alla pagina quando si pubblica.'));

function schedaCelle(celle) {
  if (!celle) return daCollegare('Stato delle celle');
  const righe = celle.celle ?? [];
  return scheda('Stato delle celle', tabella([
    { titolo: 'Gioco', cella: (c) => h('span', { style: { fontWeight: 600 } }, c.nome) },
    { titolo: 'Stato', cella: (c) => pill(c.stato ?? '—', STATI_CELLA[c.stato] ?? '') },
    { titolo: 'Numero guida', cella: (c) => c.numero_guida ?? (c.scheda ? '—' : h('span', { style: { color: 'var(--ink3)' } }, 'senza CELLA.md')) },
    { titolo: 'Turno', cella: (c) => c.turno ?? '—' },
  ], righe, { vuoto: 'Nessuna cella.' }), { nota: `da CELLA.md · generato ${celle.generato ?? '—'}` });
}

function schedaEsperimenti(celle) {
  if (!celle) return daCollegare('Esperimenti aperti');
  const righe = esperimentiAperti(celle);
  return scheda('Esperimenti aperti', tabella([
    { titolo: 'Id', cella: (e) => h('span', { class: 'mono' }, e.id) },
    { titolo: 'Gioco', cella: (e) => e.gioco },
    { titolo: 'Che cosa si prova', cella: (e) => h('span', { style: { whiteSpace: 'normal' } }, e.testo, e.prove ? ` (prove ${e.prove})` : '') },
    { titolo: 'Fonte', cella: (e) => pill(e.fonte, e.fonte === 'registro' ? 'cielo' : '') },
  ], righe, { vuoto: 'Nessun esperimento aperto.' }), { nota: 'registro ESPERIMENTI.md + «L\'esperimento aperto» di ogni cella' });
}

export async function disegna(ctx) {
  ctx.ricordaRecente('Cruscotto');
  let p;
  try { p = await api.portafoglio(); } catch (e) { return [erroreBox(e)]; }
  const celle = await leggiCelle();
  const giochi = (p.giochi ?? []).filter(inCruscotto);
  const ob = obiettiviPerSlug(celle);
  // `obiettiviPerSlug` indicizza per slug del pannello: lo stesso `app` del portafoglio.
  return [
    h('p', { style: { margin: 0, color: 'var(--ink3)', fontSize: '12.5px' } },
      `${giochi.length} giochi nel pannello · numeri dal registro delle metriche (studio.portafoglio) · fuso di Roma · euro`),
    schedaRicavi(p, p.giochi ?? []),
    schedaNumeri(giochi, ob),
    schedaCelle(celle),
    schedaEsperimenti(celle),
  ];
}
