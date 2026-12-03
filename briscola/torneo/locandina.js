/**
 * LA LOCANDINA DEL TORNEO
 * =======================
 * Un A4 disegnato in un canvas, in millimetri: quello che si vede nella pagina è
 * quello che si stampa e quello che si manda nel gruppo. Le carte sono le
 * napoletane di pubblico dominio del gioco (asso, tre e re: l'ordine della briscola).
 */
const CARTE = ['asso-coppe', 'tre-bastoni', 're-denari'];
const TINTE = {
  rossa: { fondo: '#c3271b', titolo: '#fff1cf', disco: '#f6b318', foglio: '#fff6e0', inchiostro: '#2b0f0a', forte: '#c3271b', bollo: '#2b0f0a', sulBollo: '#fff1cf' },
  verde: { fondo: '#0f5a3c', titolo: '#fff1cf', disco: '#f6b318', foglio: '#fff6e0', inchiostro: '#0b2a1d', forte: '#0f5a3c', bollo: '#c3271b', sulBollo: '#fff1cf' },
  chiara: { fondo: '#ffffff', titolo: '#1a1210', disco: null, foglio: '#ffffff', inchiostro: '#1a1210', forte: '#1a1210', bollo: '#ffffff', sulBollo: '#1a1210' },
};
const TITOLO = '"Lilita One"';
const TESTO = 'Sora';

let pronto = null;
/** Le carte e i caratteri, una volta sola. */
export function prepara() {
  return (pronto ??= (async () => {
    const carte = await Promise.all(CARTE.map((n) => new Promise((si, no) => {
      const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = new URL(`img/${n}.webp`, import.meta.url);
    })));
    await Promise.all([document.fonts.load(`40px ${TITOLO}`), document.fonts.load(`700 40px ${TESTO}`), document.fonts.load(`600 40px ${TESTO}`)]);
    return carte;
  })());
}

/* QR di https://settegames.com/briscola/torneo/#allenati (33×33, una riga per numero). */
const QR = '1fc49f27f 1049f9441 175d9f85d 17535355d 175eaca5d 105d71441 1fd55557f 1c20c00 17c8ec57c 109717a6d 1fd3359d6 e3f42cdc 1402453a 1db279e6b 1fee0a9da 1d0fd3cdc 18e50a6b9 815dfaef 15ccb8d36 1ca30f8ff 15fcb35bb 152de4245 12643dd02 153aa4ccc 14d7787f0 1852315 1fcff5b54 105822f1e 1752849f8 175f31b9b 175a0ef60 104397c1c 1fd88b7a2'.split(' ').map((r) => BigInt('0x' + r).toString(2).padStart(33, '0'));

const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const giornoInParole = (iso) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
  return new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${iso}T12:00:00`));
};

/** Disegna la locandina su un canvas largo `larghezza` pixel. */
export async function disegna(canvas, dati, larghezza) {
  const carte = await prepara();
  const s = larghezza / 210;
  canvas.width = larghezza; canvas.height = Math.round(297 * s);
  const c = canvas.getContext('2d');
  const t = TINTE[dati.tinta] ?? TINTE.rossa;
  c.setTransform(s, 0, 0, s, 0, 0);
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';

  const corpo = (testo, font, peso, max, larga) => {
    c.font = `${peso} 100px ${font}`;
    return Math.min(max, (larga / c.measureText(testo).width) * 100);
  };
  /** Scrive a misura: mai più grande di `max`, mai più largo di `larga`. Restituisce il corpo usato. */
  const scrivi = (testo, x, y, { font = TITOLO, peso = 400, max, larga, colore, allinea = 'left' }) => {
    const k = corpo(testo, font, peso, max, larga);
    c.font = `${peso} ${k}px ${font}`; c.textAlign = allinea; c.fillStyle = colore;
    c.fillText(testo, x, y);
    return k;
  };
  /** Su più righe, se a una riga sola diventerebbe piccolo. */
  const righe = (testo, x, y, { font = TESTO, peso = 700, max, min, larga, colore, passo = 1.16, quante = 2 }) => {
    let k = corpo(testo, font, peso, max, larga), fatte = [testo];
    if (k < min) {
      for (k = max; k > 2; k -= 0.2) {
        c.font = `${peso} ${k}px ${font}`;
        fatte = []; let riga = '';
        for (const p of testo.split(' ')) {
          const prova = riga ? `${riga} ${p}` : p;
          if (riga && c.measureText(prova).width > larga) { fatte.push(riga); riga = p; } else riga = prova;
        }
        fatte.push(riga);
        if (fatte.length <= quante && fatte.every((r) => c.measureText(r).width <= larga)) break;
      }
    }
    c.font = `${peso} ${k}px ${font}`; c.textAlign = 'left'; c.fillStyle = colore;
    fatte.forEach((r, i) => c.fillText(r, x, y + i * k * passo));
    return y + (fatte.length - 1) * k * passo;
  };
  const punti = (x, y, l) => {
    c.save(); c.strokeStyle = t.inchiostro; c.lineWidth = 0.45; c.lineCap = 'round'; c.setLineDash([0.01, 1.6]);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); c.restore();
  };

  c.fillStyle = t.fondo; c.fillRect(0, 0, 210, 297);
  const M = 12, L = 210 - 2 * M, FOGLIO = 190;

  /* Il disco: la moneta d'oro dietro alle carte. */
  c.beginPath(); c.arc(105, 136, 69, 0, 7);
  if (t.disco) { c.fillStyle = t.disco; c.fill(); } else { c.strokeStyle = t.inchiostro; c.lineWidth = 0.8; c.stroke(); }

  /* Le tre carte, come in mano: si infilano dietro al foglio delle notizie. */
  const W = 67, H = W * 1.62;
  [[-1, 0], [1, 2], [0, 1]].forEach(([lato, quale]) => {
    c.save();
    c.translate(105 + lato * 51, 141 + Math.abs(lato) * 10); c.rotate(lato * 0.2);
    c.beginPath(); c.roundRect(-W / 2, -H / 2, W, H, 4);
    c.save(); c.shadowColor = 'rgba(30,8,4,.38)'; c.shadowBlur = 3.4 * s; c.shadowOffsetY = 1.3 * s; c.fillStyle = '#fffdf6'; c.fill(); c.restore();
    c.save(); c.clip(); c.globalCompositeOperation = 'multiply'; c.drawImage(carte[quale], -W / 2 + 1, -H / 2 + 1, W - 2, H - 2); c.restore();
    c.strokeStyle = 'rgba(43,15,10,.55)'; c.lineWidth = 0.35; c.stroke();
    c.restore();
  });

  /* Il titolo, da bordo a bordo: si stampa sopra alle carte. */
  const k1 = corpo('TORNEO DI', TITOLO, 400, 60, L);
  const y1 = M + k1 * 0.72;
  scrivi('TORNEO DI', M, y1, { max: 60, larga: L, colore: t.titolo });
  const k2 = corpo('BRISCOLA', TITOLO, 400, 70, L);
  scrivi('BRISCOLA', M, y1 + 4.5 + k2 * 0.72, { max: 70, larga: L, colore: t.titolo });

  /* Il foglio delle notizie. */
  c.fillStyle = t.foglio; c.fillRect(0, FOGLIO, 210, 297 - FOGLIO);
  c.fillStyle = t.forte; c.fillRect(0, FOGLIO, 210, 1.2);

  const giorno = giornoInParole(dati.giorno);
  const etichetta = (testo, x, y) => scrivi(testo, x, y, { font: TESTO, peso: 700, max: 4.1, larga: 60, colore: t.forte });

  /* Il giorno e l'ora: la cosa che si legge dall'altra parte della strada. */
  if (giorno || dati.ora) {
    const q = [giorno && maiuscola(giorno), dati.ora && `ore ${dati.ora.replace(/^0/, '').replace(/:00$/, '').replace(':', '.')}`].filter(Boolean).join(', ');
    scrivi(q, M, FOGLIO + 22, { max: 21, larga: L, colore: t.inchiostro });
  } else { etichetta('Quando', M, FOGLIO + 11); punti(M + 19, FOGLIO + 20, L - 19); }
  if (dati.dove) righe(dati.dove, M, FOGLIO + 36, { max: 10.5, min: 8, larga: L, colore: t.inchiostro });
  else { etichetta('Dove', M, FOGLIO + 27); punti(M + 19, FOGLIO + 36, L - 19); }

  /* Quello che manca resta coi puntini: si scrive a penna. */
  const altre = [['Iscrizione', dati.quota], ['Si vince', dati.premio], ['Per iscriversi', dati.info]];
  const col = (L - 14) / 3;
  altre.forEach(([nome, v], i) => {
    const x = M + i * (col + 7);
    etichetta(nome, x, FOGLIO + 56);
    if (v) righe(v, x, FOGLIO + 63.5, { max: 6.6, min: 5.6, larga: col, colore: t.inchiostro, quante: 3 });
    else punti(x, FOGLIO + 66, col);
  });

  /* In fondo, piccolo: come ci si allena. */
  c.fillStyle = t.inchiostro; c.globalAlpha = 0.25; c.fillRect(M, 272.5, L, 0.3); c.globalAlpha = 1;
  const lato = 15.5, m = lato / 33, qx = 210 - M - lato, qy = 275.5;
  c.fillStyle = '#fff'; c.fillRect(qx - 1.6, qy - 1.6, lato + 3.2, lato + 3.2);
  c.fillStyle = '#111';
  QR.forEach((r, y) => [...r].forEach((b, x) => { if (b === '1') c.fillRect(qx + x * m, qy + y * m, m * 1.04, m * 1.04); }));
  scrivi('Vuoi allenarti prima?', M, 282.5, { max: 6.6, larga: 130, colore: t.inchiostro });
  scrivi('Inquadra il quadratino: Briscola Online, gratis sul telefono.', M, 289, { font: TESTO, peso: 600, max: 4, larga: 145, colore: t.inchiostro });

  /* Il bollo: a coppie o uno contro uno. */
  c.save(); c.translate(181, 174); c.rotate(-0.16);
  c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fillStyle = t.bollo; c.fill();
  c.beginPath(); c.arc(0, 0, 17.8, 0, 7); c.strokeStyle = t.sulBollo; c.lineWidth = 0.6; c.stroke();
  const due = dati.formato === 'soli' ? ['UNO', 'CONTRO UNO'] : ['A', 'COPPIE'];
  scrivi(due[0], 0, -1.5, { max: 11, larga: 20, colore: t.sulBollo, allinea: 'center' });
  scrivi(due[1], 0, 8, { max: 11, larga: 30, colore: t.sulBollo, allinea: 'center' });
  c.restore();
}
