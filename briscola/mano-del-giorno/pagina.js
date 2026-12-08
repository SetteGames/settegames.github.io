/**
 * LA MANO DEL GIORNO DI BRISCOLA: la pagina
 * ==========================================
 * Disegna la situazione di oggi (da `mani.json`), lascia scegliere una carta e mostra la soluzione.
 * Niente dati raccolti: l'unica cosa ricordata è la tua scelta, nel browser (`localStorage`), per non
 * farti rigiocare la stessa mano a ogni apertura. Niente suoni, niente librerie.
 */
import { carta } from '/settebello/carte.js';
import { chiaveDi, conArticolo, didascalie, giornoDiRoma, manoDi, momento, verdetto } from './mano.js';

const dataBella = (g) => new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' }).format(new Date(`${g}T12:00:00`));
const el = (tag, classe, testo) => {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
};
const fila = (ids, larghezza) => {
  const f = el('div', 'fila');
  for (const id of ids) f.append(carta(id, larghezza));
  return f;
};

async function avvia() {
  const radice = document.getElementById('oggi');
  let mani;
  try {
    mani = await (await fetch('mani.json', { cache: 'no-cache' })).json();
  } catch {
    radice.textContent = 'Non riesco a caricare la mano di oggi. Riprova fra poco.';
    return;
  }
  const oggi = giornoDiRoma();
  const m = manoDi(mani, oggi);
  if (!m) { radice.textContent = 'Oggi la mano non c\'è: torna domani.'; return; }
  const quando = momento(m, oggi);
  document.getElementById('titolo-giorno').textContent = quando === 'oggi' ? `Oggi, ${dataBella(m.giorno)}`
    : quando === 'ultima' ? `L'ultima mano uscita, ${dataBella(m.giorno)}` : `La prima mano esce il giorno ${dataBella(m.giorno)}`;

  const girata = m.mazzo > 0;
  const conti = el('div', 'conti');
  conti.append(
    el('span', '', `Briscola: ${m.semeBriscola}`),
    el('span', '', `Nel mazzo: ${m.mazzo}`),
    el('span', '', `Le tue prese: ${m.punti.tu} punti`),
    el('span', '', `Le sue: ${m.punti.lui} punti`),
  );

  const tavolo = el('div', 'tavolo-g');
  // A mazzo finito la carta girata è già in una mano: basta il seme, scritto nei conti.
  if (girata) {
    tavolo.append(el('div', 'etichetta', 'La briscola, girata sotto al mazzo'));
    tavolo.append(fila([m.briscola], 56));
  }
  tavolo.append(el('div', 'etichetta', m.aperta ? 'Ha giocato lui' : 'Apri tu'));
  if (m.aperta) tavolo.append(fila([m.aperta], 62));
  if (m.lui) {
    tavolo.append(el('div', 'etichetta', 'Le sue carte (il mazzo è finito: le sai)'));
    tavolo.append(fila(m.lui, 52));
  }
  tavolo.append(el('div', 'etichetta', 'In mano a te: che carta giochi?'));
  const mano = el('div', 'fila mano-g');
  const bottoni = new Map();
  for (const id of m.mano) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', `Gioca ${conArticolo(id)}`);
    const colonna = el('span', 'colonna');
    colonna.append(carta(id, 78), el('span', 'didascalia'));
    b.append(colonna);
    bottoni.set(id, b);
    mano.append(b);
  }
  tavolo.append(mano);

  radice.replaceChildren(conti, tavolo);

  if (m.uscite.briscole.length || m.uscite.carichi.length) {
    const u = el('div', 'uscite');
    if (m.uscite.briscole.length) {
      u.append(el('p', 'etichetta-u', `Briscole già uscite (${m.uscite.briscole.length})`), fila(m.uscite.briscole, 34));
    }
    if (m.uscite.carichi.length) {
      u.append(el('p', 'etichetta-u', 'Assi e tre già usciti negli altri semi'), fila(m.uscite.carichi, 34));
    }
    radice.append(u);
  }

  const esito = document.getElementById('esito');
  const dettaglio = document.getElementById('dettaglio');
  const mostra = (scelta) => {
    const v = verdetto(m, scelta);
    const d = didascalie(m);
    for (const [id, b] of bottoni) {
      b.disabled = true;
      b.setAttribute('aria-pressed', String(id === scelta));
      b.classList.toggle('migliore', id === m.soluzione.carta);
      b.querySelector('.didascalia').textContent = d[id];
    }
    esito.textContent = v.titolo;
    esito.className = v.giusta ? 'esito giusta' : 'esito sbagliata';
    dettaglio.replaceChildren(...v.righe.map((r) => el('p', '', r)));
    dettaglio.hidden = false;
    document.getElementById('domani').hidden = quando !== 'oggi';
  };

  let ricordata = null;
  try { ricordata = localStorage.getItem(chiaveDi(m.giorno)); } catch { /* niente memoria: si gioca lo stesso */ }
  if (ricordata && m.mano.includes(ricordata)) {
    mostra(ricordata);
  } else {
    for (const [id, b] of bottoni) {
      b.addEventListener('click', () => {
        try { localStorage.setItem(chiaveDi(m.giorno), id); } catch { /* idem */ }
        mostra(id);
      });
    }
    esito.textContent = 'Tocca la carta che giocheresti.';
  }
}

avvia();

/**
 * Chi arriva dal Condividi dell'app porta i suoi codici nell'indirizzo (`utm_source=condivisione…`): il badge di
 * Google Play li passa allo store al posto di `utm_source=sito`, così l'installazione conta per la condivisione.
 * Senza codici nell'indirizzo il badge resta com'è scritto nella pagina.
 */
function codiciAlBadge() {
  const q = new URLSearchParams(location.search);
  const pulito = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '_').slice(0, 60);
  // Una sorgente vuota o fatta solo di caratteri non ammessi non conta: resta il badge del sito.
  if (!pulito(q.get('utm_source')).replace(/_/g, '')) return;
  const rif = [
    ['utm_source', pulito(q.get('utm_source'))],
    ['utm_medium', pulito(q.get('utm_medium'))],
    ['utm_campaign', pulito(q.get('utm_campaign')) || 'mano-del-giorno'],
    ['utm_content', pulito(q.get('utm_content'))],
  ].filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('&');
  for (const a of document.querySelectorAll('a[data-store="google_play"]')) {
    a.href = `https://play.google.com/store/apps/details?id=it.settebello.briscola&referrer=${encodeURIComponent(rif)}`;
  }
}
codiciAlBadge();

