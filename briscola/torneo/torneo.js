/**
 * IL KIT DEL TORNEO: la pagina (4 dicembre 2026, GROWTH-HACKING leva 2)
 * =====================================================================
 * Tre modi di aprirla: chi organizza (il kit intero), chi riceve il tabellone
 * (`#t=…`, si guarda) e chi inquadra il quadratino della locandina (`#allenati`).
 * Tutto resta in questo telefono (`localStorage`) e nel link che manda chi organizza.
 */
import { disegnaCarte } from '/settebello/carte.js';
import * as T from './tabellone.js';
import { disegna, giornoInParole } from './locandina.js';

const $ = (id) => document.getElementById(id);
const fai = (tag, classe, testo) => { const e = document.createElement(tag); if (classe) e.className = classe; if (testo != null) e.textContent = testo; return e; };
const radice = document.documentElement.classList;
const ospite = radice.contains('ospite');
const CHIAVE = 'torneo-briscola';
disegnaCarte();

/* Un altro link aperto nella stessa scheda: si riparte puliti. */
addEventListener('hashchange', () => { if (/^#(t=|allenati)/.test(location.hash) || ospite || radice.contains('allenati')) location.reload(); });

/* ------------------------------------------------------------- la memoria */
let m = { dati: {}, nomi: [], t: null };
function leggi() {
  try {
    const x = JSON.parse(localStorage.getItem(CHIAVE));
    if (!x) return;
    m.dati = x.dati ?? {};
    m.nomi = (x.nomi ?? []).map((n) => T.pulisci(n)).filter(Boolean).slice(0, T.MASSIMO);
    m.t = x.link ? T.daLink(x.link) : null;
  } catch { /* niente di salvato, o rotto: si parte da capo */ }
}
function salva() {
  try { localStorage.setItem(CHIAVE, JSON.stringify({ dati: m.dati, nomi: m.nomi, link: m.t ? T.inLink(m.t) : null })); } catch { /* navigazione privata */ }
}

/* --------------------------------------------------------------- la stampa */
const foglio = $('foglio');
const pronta = (img) => (img.decode ? img.decode().catch(() => {}) : new Promise((si) => { img.onload = si; }));
async function metti(contenuto) {
  foglio.replaceChildren(contenuto);
  await Promise.all([...foglio.querySelectorAll('img')].map(pronta));
}
async function stampa(contenuto) { await metti(contenuto); window.print(); }

async function fogliaLocandina() {
  const c = document.createElement('canvas');
  await disegna(c, m.dati, 2480);
  const img = fai('img', 'st-locandina');
  img.alt = 'Locandina del torneo di briscola';
  img.src = c.toDataURL('image/jpeg', 0.93);
  return img;
}
function testataFoglio(titolo, t) {
  const h = fai('header');
  h.append(fai('h1', '', titolo));
  const dove = [t?.dove ?? m.dati.dove, t?.quando ?? giornoInParole(m.dati.giorno)].filter(Boolean).join(' · ');
  if (dove) h.append(fai('p', '', dove));
  const carta = fai('img'); carta.src = 'img/tre-bastoni.webp'; carta.alt = ''; h.append(carta);
  return h;
}
const piedeFoglio = () => fai('footer', '', 'Fatto con settegames.com/briscola/torneo');
function fogliaRegole() {
  const d = fai('div', 'st-regole');
  const corpo = $('foglio-regole').cloneNode(true); corpo.removeAttribute('id'); corpo.className = 'corpo'; corpo.append(piedeFoglio());
  d.append(testataFoglio('Il regolamento'), corpo);
  return d;
}
function fogliaTabellone(t) {
  const d = fai('div', `st-tabellone turni-${t.esiti.length}`);
  const corpo = fai('div', 'corpo'); corpo.append(albero(t, null), piedeFoglio());
  d.append(testataFoglio('Torneo di briscola', t), corpo);
  return d;
}

/* -------------------------------------------------------------- l'albero */
function scatola(t, p, turno, i, segna) {
  const d = fai('div', `partita${p.riposo ? ' riposo' : ''}${p.pronta && !p.esito ? ' aperta' : ''}`);
  p.due.forEach((nome, lato) => {
    const vince = p.esito === lato + 1;
    const e = fai(segna && p.pronta ? 'button' : 'span', `nome${vince ? ' vince' : p.esito ? ' perde' : ''}${nome == null ? ' vuoto' : ''}`, nome ?? '');
    if (e.tagName === 'BUTTON') {
      e.type = 'button'; e.setAttribute('aria-pressed', vince);
      e.dataset.dove = `${turno}-${i}-${lato}`;
      e.addEventListener('click', () => segna(turno, i, vince ? 0 : lato + 1));
    }
    d.append(e);
  });
  return d;
}
/** Il tabellone: una colonna per turno. Sul telefono se ne vede una alla volta. */
function albero(t, segna, attivo) {
  const tutto = fai('div', 'tab');
  const colonne = fai('div', 'colonne');
  t.esiti.forEach((r, turno) => {
    const s = fai('div', `turno${turno === attivo ? ' attivo' : ''}`);
    s.append(fai('h3', '', T.nomeTurno(t, turno)));
    const fila = fai('div', 'nodi');
    const riposano = [];
    r.forEach((_, i) => {
      const p = T.partita(t, turno, i);
      if (p.riposo) riposano.push(p.due[0]);
      /* Se prima hanno riposato tutti e due, da sinistra non arriva nessun filo. */
      const soli = turno === 1 && T.partita(t, 0, 2 * i).riposo && T.partita(t, 0, 2 * i + 1).riposo;
      const n = fai('div', `nodo${p.riposo ? ' fermo' : ''}${soli ? ' capo' : ''}`);
      n.append(scatola(t, p, turno, i, segna));
      fila.append(n);
    });
    s.append(fila);
    if (riposano.length) s.append(fai('p', 'riposi', `${riposano.length === 1 ? 'Riposa' : 'Riposano'} questo turno: ${riposano.join(', ')}.`));
    colonne.append(s);
  });
  tutto.append(colonne);
  const terzo = T.terzoPosto(t);
  if (terzo) {
    const s = fai('div', `terzo${attivo === t.esiti.length - 1 ? ' attivo' : ''}`);
    s.append(fai('h3', '', 'Per il terzo posto'), scatola(t, terzo, 'terzo', 0, segna));
    tutto.append(s);
  }
  return tutto;
}

/** «Siamo ai quarti», «Vai alla finale». */
const al = (t, k) => ({ Finale: 'alla finale', Semifinali: 'alle semifinali', Quarti: 'ai quarti', Ottavi: 'agli ottavi', Sedicesimi: 'ai sedicesimi' })[T.nomeTurno(t, k)] ?? 'al primo turno';
const bar = (dove) => (dove || '').split(',')[0].trim();
let visto = null; // il turno aperto sul telefono
function statoInParole(t) {
  const r = T.turnoDiOra(t);
  const mancano = t.esiti[r].filter((_, i) => !T.partita(t, r, i).esito).length;
  return { r, mancano };
}
function mostraGara(t, segna) {
  const { r, mancano } = statoInParole(t);
  const vince = T.campione(t);
  visto ??= r;
  const stato = $('stato');
  stato.className = vince ? 'campione' : '';
  if (vince) {
    const finale = T.partita(t, t.esiti.length - 1, 0), terzo = T.terzoPosto(t);
    const testo = fai('div');
    testo.append(fai('span', '', t.formato === 'coppie' ? 'Vincono il torneo' : 'Vince il torneo'), fai('strong', '', vince));
    const altri = fai('small', '', `Secondo posto: ${finale.perde}${terzo?.vince ? ` · Terzo: ${terzo.vince}` : ''}`);
    testo.append(altri);
    const carta = fai('img'); carta.src = 'img/asso-coppe.webp'; carta.alt = ''; carta.width = 87; carta.height = 141;
    stato.replaceChildren(carta, testo);
  } else {
    const frase = `${T.nomeTurno(t, r)}: ${mancano === 1 ? 'manca una partita' : `mancano ${mancano} partite`}.`;
    stato.replaceChildren(fai('b', '', frase), segna ? ' Tocca chi ha vinto.' : '');
  }
  $('turni').replaceChildren(...t.esiti.map((_, k) => {
    const b = fai('button', '', T.nomeTurno(t, k)); b.type = 'button'; b.setAttribute('aria-pressed', k === visto);
    b.addEventListener('click', () => { visto = k; mostraGara(t, segna); $('turni').children[k].focus(); });
    return b;
  }));
  const fuoco = document.activeElement?.dataset?.dove;
  $('albero').className = `turni-${t.esiti.length}`;
  const a = albero(t, segna, visto);
  /* Finito il turno che si guarda, il prossimo sta a un tocco. */
  if (visto < r && segna) {
    const b = fai('button', 'tasto avanti', `Vai ${al(t, r)}`); b.type = 'button';
    b.addEventListener('click', () => { visto = r; mostraGara(t, segna); $('stato').scrollIntoView({ block: 'center' }); });
    a.append(b);
  }
  $('albero').replaceChildren(a);
  if (fuoco) document.querySelector(`[data-dove="${fuoco}"]`)?.focus({ preventScroll: true });
  $('gara').hidden = false;
}

/* ============================================================ chi riceve */
if (ospite) {
  const t = T.daLink(location.hash.slice(3));
  const main = document.querySelector('main');
  main.insertBefore($('tabellone'), $('regolamento'));
  main.insertBefore($('scarica'), $('regolamento'));
  if (!t) {
    $('link-rotto').hidden = false;
  } else {
    document.body.dataset.formato = t.formato;
    if (t.dove) $('ospite-titolo').textContent = `Torneo di briscola, ${bar(t.dove)}`;
    const ore = t.ora && !T.campione(t) ? new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'long' }).format(new Date(t.ora * 60000)) : '';
    $('ospite-quando').textContent = ore ? `Com'era il ${ore.replace(/ alle(?: ore)? |, /, ' alle ')}. Per i risultati nuovi, apri l'ultimo link del gruppo.` : [t.dove, t.quando].filter(Boolean).join(', ');
    mostraGara(t, null);
    $('continua').addEventListener('click', () => {
      leggi();
      if (m.t && T.inLink(m.t) !== T.inLink(t) && !confirm('In questo telefono c\'è già un torneo. Lo sostituisco con questo?')) return;
      m.t = t; m.nomi = [...t.nomi]; m.dati = { ...m.dati, formato: t.formato, dove: t.dove };
      salva();
      location.href = `${location.pathname}#tabellone`;
    });
  }
  addEventListener('beforeprint', () => { if (t && !foglio.firstChild) foglio.replaceChildren(fogliaTabellone(t)); });
} else if (!radice.contains('allenati')) {
  organizza();
}

/* ========================================================= chi organizza */
function organizza() {
  leggi();
  const modulo = $('dati');

  /* --- la locandina --- */
  m.dati = { formato: 'coppie', tinta: 'rossa', ...m.dati };
  for (const [k, v] of Object.entries(m.dati)) {
    const campo = modulo.elements[k];
    if (campo) campo.value = v;
  }
  const tela = $('tela');
  let attesa = 0, giro = 0;
  const ridisegna = async () => {
    const mio = ++giro, c = document.createElement('canvas');
    try { await disegna(c, m.dati, 1050); } catch { return; }
    if (mio !== giro) return;
    tela.width = c.width; tela.height = c.height; tela.getContext('2d').drawImage(c, 0, 0);
  };
  const cambiaFormato = () => {
    const coppie = m.dati.formato !== 'soli';
    document.body.dataset.formato = m.dati.formato;
    $('etichetta-nome').textContent = coppie ? 'Una coppia' : 'Un giocatore';
    $('nome').placeholder = coppie ? 'Anna e Gino' : 'Anna';
  };
  modulo.addEventListener('submit', (e) => e.preventDefault());
  modulo.addEventListener('input', () => {
    for (const k of ['formato', 'dove', 'giorno', 'ora', 'quota', 'premio', 'info', 'tinta']) m.dati[k] = T.pulisci(modulo.elements[k].value, 60);
    if (m.t) Object.assign(m.t, intestazione());
    cambiaFormato(); salva(); mostra();
    clearTimeout(attesa); attesa = setTimeout(ridisegna, 120);
  });
  const intestazione = () => ({ formato: m.dati.formato, dove: m.dati.dove ?? '', quando: giornoInParole(m.dati.giorno) });

  const occupato = async (tasto, lavoro) => { tasto.disabled = true; try { await lavoro(); } finally { tasto.disabled = false; } };
  $('stampa-locandina').addEventListener('click', (e) => occupato(e.currentTarget, async () => stampa(await fogliaLocandina())));

  /* Sul telefono si apre «Condividi» (WhatsApp è lì); sul computer si scarica. */
  const prova = new File(['x'], 'x.jpg', { type: 'image/jpeg' });
  const condivide = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [prova] });
  $('manda-locandina').textContent = condivide ? 'Mandala nel gruppo' : 'Salva come immagine';
  /* L'immagine è già pronta quando si tocca: Safari apre «Condividi» solo subito dopo il dito. */
  $('manda-locandina').addEventListener('click', async () => {
    const blob = await new Promise((si) => tela.toBlob(si, 'image/jpeg', 0.92));
    const file = new File([blob], 'torneo-di-briscola.jpg', { type: 'image/jpeg' });
    if (condivide) {
      try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; }
    }
    const a = fai('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    $('avviso-locandina').textContent = 'Immagine salvata fra i tuoi download.';
  });
  $('stampa-regole').addEventListener('click', () => stampa(fogliaRegole()));
  $('stampa-tabellone').addEventListener('click', () => stampa(fogliaTabellone(m.t)));
  /* Chi stampa dal menu del browser: la locandina, non la pagina. */
  addEventListener('beforeprint', () => {
    if (foglio.firstChild) return;
    const img = fai('img', 'st-locandina'); img.src = tela.toDataURL('image/jpeg', 0.95); foglio.replaceChildren(img);
  });
  addEventListener('afterprint', () => setTimeout(() => foglio.replaceChildren(), 1500));

  /* --- i nomi --- */
  const dillo = (dove, testo) => { $(dove).textContent = testo; };
  const aggiungi = (testo) => {
    let detto = '';
    for (const pezzo of testo.split(/[\n;]+/)) {
      const n = T.pulisci(pezzo.replace(/^\s*(?:\d+\s*[.)-]|[-•*])\s*/, ''));
      if (!n) continue;
      if (m.nomi.some((x) => x.toLowerCase() === n.toLowerCase())) { detto = `${n}: c'è già. Aggiungi il cognome.`; continue; }
      if (m.nomi.length >= T.MASSIMO) { detto = `Ci stanno al massimo ${T.MASSIMO} nomi.`; break; }
      m.nomi.push(n);
    }
    salva(); mostra();
    dillo('avviso-nomi', detto);
    return !detto;
  };
  $('aggiungi').addEventListener('submit', (e) => {
    e.preventDefault();
    if (aggiungi($('nome').value)) $('nome').value = '';
    $('nome').focus();
  });
  /* Una lista copiata da WhatsApp: un nome per riga. */
  $('nome').addEventListener('paste', (e) => {
    const testo = e.clipboardData?.getData('text') ?? '';
    if (!/\n/.test(testo.trim())) return;
    e.preventDefault(); aggiungi(testo);
  });
  $('sorteggia').addEventListener('click', () => {
    m.t = T.nuovo(T.mescola(m.nomi), intestazione());
    visto = null; salva(); mostra();
    $('albero').classList.add('data');
    $('tabellone').scrollIntoView();
  });

  function mostraNomi() {
    const n = m.nomi.length, coppie = m.dati.formato !== 'soli';
    $('nomi').replaceChildren(...m.nomi.map((nome, i) => {
      const li = fai('li'); li.append(fai('span', '', nome));
      const via = fai('button', 'via', 'Togli'); via.type = 'button'; via.setAttribute('aria-label', `Togli ${nome}`);
      via.addEventListener('click', () => { m.nomi.splice(i, 1); salva(); mostra(); dillo('avviso-nomi', ''); $('nome').focus({ preventScroll: true }); });
      li.append(via); return li;
    }));
    $('sorteggia').disabled = n < 2;
    const tavoli = n - T.postiPer(Math.max(n, 2)) / 2;
    $('sorteggia').textContent = n < 2 ? 'Fai il sorteggio' : `Fai il sorteggio: ${n} ${coppie ? 'coppie' : 'giocatori'}`;
    $('serve')?.remove();
    if (n >= 2) {
      const p = fai('p', '', tavoli === 1 ? 'Per il primo turno basta un tavolo e un mazzo.' : `Per il primo turno servono ${tavoli} tavoli e ${tavoli} mazzi.`);
      p.id = 'serve'; $('nomi').after(p);
    }
  }

  /* --- la gara --- */
  function segna(turno, i, esito) {
    const prima = T.inLink(m.t);
    const tolte = T.segna(m.t, turno, i, esito);
    m.t.ora = Math.floor(Date.now() / 60000);
    salva(); mostra();
    const avviso = $('avviso-gara');
    avviso.textContent = '';
    if (tolte) {
      const b = fai('button', 'link', 'Annulla'); b.type = 'button';
      b.addEventListener('click', () => { m.t = T.daLink(prima); salva(); mostra(); avviso.textContent = ''; });
      avviso.append(tolte === 1 ? 'Ho tolto anche il risultato che ne dipendeva. ' : 'Ho tolto anche i risultati che ne dipendevano. ', b);
    }
  }
  const indirizzo = () => `${location.origin}${location.pathname}#t=${T.inLink(m.t)}`;
  function mostra() {
    $('iscritti').hidden = !!m.t;
    if (!m.t) { $('gara').hidden = true; mostraNomi(); return; }
    $('albero').classList.remove('data');
    mostraGara(m.t, segna);
    const vince = T.campione(m.t), { r } = statoInParole(m.t);
    const testo = [
      `Torneo di briscola${m.t.dove ? `, ${bar(m.t.dove)}` : ''}`,
      vince ? `${m.t.formato === 'coppie' ? 'Vincono' : 'Vince'} ${vince}!` : `Siamo ${al(m.t, r)}. Ecco il tabellone:`,
      indirizzo(),
    ].join('\n');
    $('whatsapp').href = `https://wa.me/?text=${encodeURIComponent(testo)}`;
  }
  $('copia').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(indirizzo()); dillo('avviso-gara', 'Link copiato. Incollalo dove vuoi.'); }
    catch { prompt('Copia questo link:', indirizzo()); }
  });
  $('rifai').addEventListener('click', () => {
    if (m.t.esiti.slice(0).some((r) => r.some(Boolean)) && !confirm('I risultati segnati si cancellano. I nomi restano. Vuoi rifare il sorteggio?')) return;
    m.nomi = [...m.t.nomi]; m.t = null; $('correzioni')?.remove(); salva(); mostra(); $('tabellone').scrollIntoView();
  });
  $('correggi').addEventListener('click', () => {
    if ($('correzioni')) { $('correzioni').remove(); $('correggi').textContent = 'Correggi un nome'; return; }
    const d = fai('div'); d.id = 'correzioni';
    m.t.nomi.forEach((n, i) => {
      const c = fai('input'); c.value = n; c.maxLength = T.LUNGHEZZA_NOME; c.setAttribute('aria-label', `Nome ${i + 1}`);
      c.addEventListener('input', () => { const v = T.pulisci(c.value); if (v) { m.t.nomi[i] = v; m.nomi = [...m.t.nomi]; salva(); mostra(); } });
      d.append(c);
    });
    $('correggi').textContent = 'Ho corretto';
    $('correggi').parentElement.after(d); d.firstChild.focus();
  });

  cambiaFormato(); mostra(); ridisegna();
  if (location.hash === '#tabellone') requestAnimationFrame(() => $('tabellone').scrollIntoView());
  /* Torneo in corso: si torna dritti al tabellone. */
  if (m.t && !location.hash) {
    const a = fai('a', 'tasto ripresa', T.campione(m.t) ? 'Il tuo torneo: guarda chi ha vinto' : 'Torna al tuo torneo'); a.href = '#tabellone';
    document.querySelector('.cappello.kit > p').after(a);
  }
}
