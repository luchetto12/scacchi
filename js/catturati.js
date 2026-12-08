// Sopra e sotto la scacchiera, come su chess.com: i pezzi che ogni giocatore ha
// catturato e il vantaggio di materiale (+2) per chi è avanti.
// Segue la scacchiera da sola (si aggiorna a ogni mossa), su tutte le pagine.
// Disegna i pezzi con le stesse immagini della scacchiera (classici o cicciotti).

import { aggiungiSuoni } from './suoni.js';

const VALORE = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 0 };
const INIZIALI = { pawn: 8, knight: 2, bishop: 2, rook: 2, queen: 1 };
const ORDINE = ['pawn', 'knight', 'bishop', 'rook', 'queen'];

// immagine di un pezzo, presa dal CSS della scacchiera (cambia se cambi i pezzi)
const immagini = new Map();
function immagine(cg, colore, ruolo) {
  const k = document.documentElement.className + colore + ruolo;
  if (!immagini.has(k)) {
    const p = document.createElement('piece');
    p.className = `${colore} ${ruolo}`;
    p.style.visibility = 'hidden';
    const b = cg.state.dom.elements.board;
    b.append(p);
    immagini.set(k, getComputedStyle(p).backgroundImage);
    p.remove();
  }
  return immagini.get(k);
}

export function aggiungiCatturati(cg, tavolo) {
  const sopra = document.createElement('div');
  const sotto = document.createElement('div');
  sopra.className = 'catturati sopra';
  sotto.className = 'catturati sotto';
  tavolo.before(sopra);
  tavolo.after(sotto);

  let ultimo = '';
  const suono = aggiungiSuoni(cg);
  const aggiorna = () => {
    suono();
    const conta = { white: {}, black: {} };
    const mat = { white: 0, black: 0 };
    for (const p of cg.state.pieces.values()) {
      conta[p.color][p.role] = (conta[p.color][p.role] || 0) + 1;
      mat[p.color] += VALORE[p.role];
    }
    const giu = cg.state.orientation;              // chi sta sotto
    const su = giu === 'white' ? 'black' : 'white';
    const chiave = JSON.stringify([conta, giu, document.documentElement.className]);
    if (chiave === ultimo) return;
    ultimo = chiave;
    // scacchiera vuota (nessun esercizio): niente da mostrare
    if (!cg.state.pieces.size) { sopra.innerHTML = ''; sotto.innerHTML = ''; return; }
    // pezzi catturati DA un colore = pezzi che mancano all'altro colore
    const riga = (el, chi) => {
      const altro = chi === 'white' ? 'black' : 'white';
      el.innerHTML = '';
      for (const r of ORDINE) {
        const mancano = Math.max(0, INIZIALI[r] - (conta[altro][r] || 0));
        if (!mancano) continue;
        const g = document.createElement('span');
        g.className = `gruppo ${altro}`;
        for (let n = 0; n < mancano; n++) {
          const i = document.createElement('i');
          i.style.backgroundImage = immagine(cg, altro, r);
          g.append(i);
        }
        el.append(g);
      }
      const diff = mat[chi] - mat[altro];
      if (diff > 0) {
        const v = document.createElement('span');
        v.className = 'vantaggio';
        v.textContent = '+' + diff;
        el.append(v);
      }
    };
    riga(sopra, su);
    riga(sotto, giu);
  };

  // La scacchiera può essere ricreata (ridisegno completo): osservo il contenitore,
  // non il singolo elemento, e in più ricontrollo a ogni cambio di stato.
  let attesa = 0;
  const pianifica = () => { cancelAnimationFrame(attesa); attesa = requestAnimationFrame(aggiorna); };
  new MutationObserver(pianifica).observe(tavolo, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
  new MutationObserver(() => { ultimo = ''; pianifica(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  setInterval(aggiorna, 500);   // rete di sicurezza: costa nulla se non cambia niente
  aggiorna();
}
