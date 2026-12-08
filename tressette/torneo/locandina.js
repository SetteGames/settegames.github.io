/**
 * LA LOCANDINA DEL TORNEO
 * =======================
 * Un'immagine 4:5 da mandare nel gruppo, disegnata in un canvas largo 210 unità.
 * Quello che non è scritto non si vede: il foglio delle notizie si accorcia e le
 * carte crescono. Sono le napoletane di pubblico dominio usate anche dal kit di
 * Briscola: asso e re ai lati, in mezzo il tre, la carta più forte del Tressette.
 * I colori sono quelli dell'app: il blu e il rosso del nastro, l'oro delle lettere.
 */
const CARTE = ['asso-coppe', 'tre-bastoni', 're-denari'];
const TINTE = {
  blu: { fondo: '#0b3fb0', titolo: '#fff1cf', disco: '#f6b318', foglio: '#fff6e0', inchiostro: '#0a1a3d', forte: '#0b3fb0', bollo: '#b3200c', sulBollo: '#fff1cf' },
  rossa: { fondo: '#b3200c', titolo: '#fff1cf', disco: '#f6b318', foglio: '#fff6e0', inchiostro: '#2b0f0a', forte: '#b3200c', bollo: '#0b3fb0', sulBollo: '#fff1cf' },
};
const TITOLO = '"Lilita One"';
const TESTO = 'Sora';

let pronto = null;
/** Le carte e i caratteri, una volta sola. */
export function prepara() {
  return (pronto ??= (async () => {
    const carte = await Promise.all(CARTE.map((n) => new Promise((si, no) => {
      const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = `/briscola/torneo/img/${n}.webp`;
    })));
    await Promise.all([document.fonts.load(`40px ${TITOLO}`), document.fonts.load(`700 40px ${TESTO}`), document.fonts.load(`600 40px ${TESTO}`)]);
    return carte;
  })());
}

const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const giornoInParole = (iso) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
  return new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${iso}T12:00:00`));
};

const LARGA = 210, ALTA = 262.5, PIXEL = 1080;
/** Disegna la locandina sul canvas. */
export async function disegna(canvas, dati) {
  const carte = await prepara();
  const s = PIXEL / LARGA;
  canvas.width = PIXEL; canvas.height = Math.round(ALTA * s);
  const c = canvas.getContext('2d');
  const t = TINTE[dati.tinta] ?? TINTE.blu;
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
  const M = 12, L = LARGA - 2 * M;

  /* Il foglio delle notizie è alto quanto quello che c'è da dire. */
  const giorno = giornoInParole(dati.giorno);
  const ora = dati.ora && `ore ${dati.ora.replace(/^0/, '').replace(/:00$/, '').replace(':', '.')}`;
  const quando = [giorno && maiuscola(giorno), ora && (giorno ? ora : maiuscola(ora))].filter(Boolean).join(', ');
  const altre = [['Iscrizione', dati.quota], ['Si vince', dati.premio]].filter(([, v]) => v);
  const notizie = (quando ? 23 : 0) + (dati.dove ? 20 : 0) + (altre.length ? 22 : 0) + (dati.info ? 20 : 0);
  const alto = 16 + (notizie && notizie + 4);
  const FOGLIO = ALTA - alto;

  c.fillStyle = t.fondo; c.fillRect(0, 0, LARGA, ALTA);

  /* Il disco: la moneta d'oro dietro alle carte. */
  c.beginPath(); c.arc(105, 136, 69, 0, 7); c.fillStyle = t.disco; c.fill();

  /* Le tre carte, come in mano: si infilano dietro al foglio delle notizie. */
  const W = Math.min(76, Math.max(56, 62 + (FOGLIO - 180) * 0.25)), H = W * 1.62;
  [[-1, 0], [1, 2], [0, 1]].forEach(([lato, quale]) => {
    c.save();
    c.translate(105 + lato * 51, 84 + H / 2 + Math.abs(lato) * 10); c.rotate(lato * 0.2);
    c.beginPath(); c.roundRect(-W / 2, -H / 2, W, H, 4);
    c.save(); c.shadowColor = 'rgba(30,8,4,.38)'; c.shadowBlur = 3.4 * s; c.shadowOffsetY = 1.3 * s; c.fillStyle = '#fffdf6'; c.fill(); c.restore();
    c.save(); c.clip(); c.globalCompositeOperation = 'multiply'; c.drawImage(carte[quale], -W / 2 + 1, -H / 2 + 1, W - 2, H - 2); c.restore();
    c.strokeStyle = 'rgba(43,15,10,.55)'; c.lineWidth = 0.35; c.stroke();
    c.restore();
  });

  /* Il titolo, da bordo a bordo: sta sopra alle carte. */
  const k1 = corpo('TORNEO DI', TITOLO, 400, 60, L);
  const y1 = M + k1 * 0.72;
  scrivi('TORNEO DI', M, y1, { max: 60, larga: L, colore: t.titolo });
  const k2 = corpo('TRESSETTE', TITOLO, 400, 70, L);
  scrivi('TRESSETTE', M, y1 + 4.5 + k2 * 0.72, { max: 70, larga: L, colore: t.titolo });

  /* Il foglio delle notizie. */
  c.fillStyle = t.foglio; c.fillRect(0, FOGLIO, LARGA, alto);
  let y = FOGLIO;
  /* Il giorno e l'ora: la prima cosa che si legge nella chat. */
  if (quando) { scrivi(quando, M, y + 20, { max: 21, larga: L, colore: t.inchiostro }); y += 23; }
  if (dati.dove) { righe(dati.dove, M, y + 12, { max: 10.5, min: 8, larga: L, colore: t.inchiostro }); y += 20; }
  const col = (L - 7 * (altre.length - 1)) / altre.length;
  altre.forEach(([nome, v], i) => {
    const x = M + i * (col + 7);
    scrivi(nome, x, y + 7, { font: TESTO, peso: 700, max: 5.4, larga: col, colore: t.forte });
    righe(v, x, y + 15, { max: 8, min: 7, larga: col, colore: t.inchiostro });
  });
  if (altre.length) y += 22;
  if (dati.info) {
    scrivi('Per iscriversi', M, y + 7, { font: TESTO, peso: 700, max: 5.4, larga: L, colore: t.forte });
    scrivi(dati.info, M, y + 15, { font: TESTO, peso: 700, max: 8, larga: L, colore: t.inchiostro });
  }

  /* In fondo: come ci si allena. Su un'immagine basta l'indirizzo. */
  c.fillStyle = t.forte; c.fillRect(0, ALTA - 16, LARGA, 16);
  scrivi('Allenati gratis: settegames.com/tressette', 105, ALTA - 5.6, { font: TESTO, peso: 700, max: 7.4, larga: L, colore: t.titolo, allinea: 'center' });

  /* Il bollo: a coppie o uno contro uno. */
  c.save(); c.translate(181, Math.min(FOGLIO - 14, ALTA - 42)); c.rotate(-0.16);
  c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fillStyle = t.bollo; c.fill();
  c.beginPath(); c.arc(0, 0, 17.8, 0, 7); c.strokeStyle = t.sulBollo; c.lineWidth = 0.6; c.stroke();
  const due = dati.formato === 'soli' ? ['UNO', 'CONTRO UNO'] : ['A', 'COPPIE'];
  scrivi(due[0], 0, -1.5, { max: 11, larga: 20, colore: t.sulBollo, allinea: 'center' });
  scrivi(due[1], 0, 8, { max: 11, larga: 30, colore: t.sulBollo, allinea: 'center' });
  c.restore();
}
