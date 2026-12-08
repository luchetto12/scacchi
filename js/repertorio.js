// Confronta una partita giocata con le aperture del repertorio.
// Lavora per posizione (non per numero di mossa), quindi riconosce anche gli
// ordini di mosse diversi che portano alla stessa posizione.
import { Chess } from '../vendor/chess.js';

const chiave = (fen) => fen.split(' ').slice(0, 4).join(' ');
const cache = new Map();

// Per un'apertura: posizione (tocca a te) → la tua mossa giusta, con nota e linea;
// e l'insieme delle posizioni in cui tocca all'avversario e la linea continua.
function mappa(ap) {
  if (cache.has(ap.id)) return cache.get(ap.id);
  const mie = new Map();
  const continua = new Set();
  const io = ap.colore[0];
  for (const l of ap.linee) {
    const g = new Chess();
    const san = l.mosse.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
    san.forEach((s, k) => {
      const prima = chiave(g.fen());
      const numero = g.moveNumber();
      const m = g.move(s);
      if (m.color === io) {
        const nota = l.note?.[`${numero}${io === 'w' ? '.' : '...'}${m.san}`] || '';
        const e = mie.get(prima);
        if (!e) mie.set(prima, { san: m.san, nota, linea: l });
        else if (!e.nota && nota) e.nota = nota;
      } else continua.add(prima);
    });
  }
  const r = { mie, continua };
  cache.set(ap.id, r);
  return r;
}

// Percorre la partita con un'apertura. Risultato:
// { ap, seguite, esito: 'deviazione' | 'avversario' | 'fine' | 'partita', indice, attesa, linea, libro: Map(indice → nota) }
export function confronta(ap, mosse) {
  const { mie, continua } = mappa(ap);
  const io = ap.colore[0];
  const r = { ap, seguite: 0, esito: 'partita', indice: -1, attesa: null, linea: null, libro: new Map() };
  for (let i = 0; i < mosse.length; i++) {
    const m = mosse[i];
    const k = chiave(m.prima);
    if (m.colore === io) {
      const e = mie.get(k);
      if (!e) { r.esito = 'fine'; r.indice = i; return r; }
      if (e.san !== m.san) { r.esito = 'deviazione'; r.indice = i; r.attesa = e; return r; }
      r.seguite++;
      r.linea = e.linea;
      r.libro.set(i, e.nota);
    } else {
      // la mossa dell'avversario porta a una posizione che il repertorio conosce?
      if (mie.has(chiave(m.dopo))) continue;
      r.indice = i;
      r.esito = continua.has(k) || i === 0 ? 'avversario' : 'fine';
      return r;
    }
  }
  return r;
}

// Sceglie l'apertura del tuo colore che conosce la partita più a lungo (a parità, quella senza errori).
export function migliore(aperture, colore, mosse) {
  let best = null;
  for (const ap of aperture.filter((a) => a.colore === colore)) {
    const r = confronta(ap, mosse);
    const dentro = r.indice >= 0 ? r.indice : mosse.length; // semimosse giocate dentro il repertorio
    const punti = dentro * 2 + (r.esito === 'deviazione' ? 0 : 1);
    if (!best || punti > best.punti) best = { r, punti };
  }
  return best && best.r.seguite > 0 ? best.r : null;
}
