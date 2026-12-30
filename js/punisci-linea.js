// Punisci: dove trovare gli errori dell'avversario e fin dove portare la punizione.
// Niente schermo e niente Stockfish qui: solo conti sulle partite già analizzate.
import { Chess } from '../vendor/chess.js';
import { leggiPgn, VALORI } from './giudizi.js';
import { wp, temiMossa } from './errori-dati.js';

const CROLLO = 15;       // la mossa dell'avversario ti regala almeno questa % di probabilità di vincere
const pezzo = (uci) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

// Le occasioni di tutte le partite: bastano le valutazioni salvate, senza rileggere le mosse (è immediato)
export function occasioni(partite) {
  const out = [];
  for (const s of partite) {
    if (!s.val || /\[FEN "/.test(s.pgn)) continue;
    const io = s.colore[0];
    for (let i = io === 'w' ? 1 : 0; i + 1 < s.val.length; i += 2) {   // i = mossa dell'avversario
      const prima = s.val[i], dopo = s.val[i + 1];
      if (!prima || !dopo?.migliore || dopo.fine) continue;
      const w = wp(dopo, io);
      if (w >= 50 && w - wp(prima, io) >= CROLLO) out.push({ id: `${s.id}|${i}`, s, i });
    }
  }
  return out;
}

// La posizione vera e propria: qui serve rileggere la partita
export function posizione({ id, s, i }) {
  let mosse;
  try { mosse = leggiPgn(s.pgn).mosse; } catch { return null; }
  const sua = mosse[i], mia = mosse[i + 1];
  if (!sua || sua.colore === s.colore[0] || s.val.length !== mosse.length + 1) return null;
  const u = (m) => m.from + m.to + (m.promotion || '');
  return { id, partita: s.id, i, io: s.colore[0], titolo: s.titolo, data: s.data, prima: sua.prima, fen: sua.dopo, sua: u(sua),
    doveva: s.val[i].migliore, migliore: s.val[i + 1].migliore, mia: mia ? u(mia) : null };
}

export function materiale(fen, io) {
  let n = 0;
  for (const c of fen.split(' ')[0]) { const v = VALORI[c.toLowerCase()]; if (v) n += ((c < 'a') === (io === 'w') ? 1 : -1) * v; }
  return n;
}

// Taglia la linea di Stockfish dove la punizione è riscossa: al matto, o quando il materiale guadagnato è al sicuro.
// mosse: da dove tocca a te; base: il tuo materiale prima dell'errore. Restituisce { mosse, guadagno, matto } o null.
export function taglia(fen, mosse, base, io) {
  const g = new Chess(fen), punti = [];
  let giocate = 0;
  for (const u of mosse) {
    try { g.move(pezzo(u)); } catch { break; }
    giocate++;
    punti.push(materiale(g.fen(), io) - base);
    if (g.isCheckmate()) { if (giocate % 2 && giocate <= 7) return { mosse: mosse.slice(0, giocate), guadagno: punti.at(-1), matto: true }; break; }
  }
  // dopo la tua mossa k e la sua risposta quanto hai in più? E resta così anche dopo?
  const netto = (k) => punti[Math.min(k, punti.length - 1)];
  const saldo = (k) => { let m = Infinity; for (let j = k; j <= k + 4 && j <= punti.length; j += 2) m = Math.min(m, netto(j)); return m; };
  const tue = [1, 3, 5, 7].filter((k) => k < punti.length);
  const k = tue.find((j) => saldo(j) >= 3) ?? tue.find((j) => j <= 3 && saldo(j) >= 2);   // tante mosse per due pedoni: troppo oscuro
  return k ? { mosse: mosse.slice(0, k), guadagno: saldo(k), matto: false } : null;
}

// 1 = si vede subito (pezzo libero, matto in una) · 2 = una tattica corta · 3 = da calcolare
export function livello(fen, linea, io) {
  const tue = Math.ceil(linea.mosse.length / 2), prima = linea.mosse[0];
  const g = new Chess(fen), m = g.move(pezzo(prima));
  if (tue === 1) return linea.matto || !g.isAttacked(m.to, io === 'w' ? 'b' : 'w') ? 1 : VALORI[m.captured] - VALORI[m.piece] >= 2 ? 1 : 2;
  if (linea.matto && tue >= 3) return 3;
  // un sacrificio non è mai facile da vedere
  const h = new Chess(m.after);
  h.move(pezzo(linea.mosse[1]));
  if (materiale(h.fen(), io) - materiale(fen, io) <= -2 && !m.captured) return 3;
  // tutte prese e scacchi: si segue bene anche se dura di più; una mossa tranquilla in mezzo no
  const t = temiMossa(fen, prima), v = new Chess(fen);
  const forzata = linea.mosse.every((u, i) => { const y = v.move(pezzo(u)); return i % 2 || y.captured || v.inCheck() || (!i && (t.f || t.i)); });
  return forzata || (tue === 2 && (m.captured || t.f || t.i)) ? 2 : 3;
}
// Prima di Stockfish: una stima, per cercare dalla parte giusta quando scegli una difficoltà
export function stima(p) {
  const g = new Chess(p.fen), m = g.move(pezzo(p.migliore));
  if (g.isCheckmate()) return 1;
  if (m.captured) return !g.isAttacked(m.to, p.io === 'w' ? 'b' : 'w') || VALORI[m.captured] - VALORI[m.piece] >= 2 ? 1 : 2;
  const t = temiMossa(p.fen, p.migliore);
  return g.inCheck() || t.f || t.i ? 2 : 3;
}
