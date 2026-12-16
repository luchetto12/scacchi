// Il perché della soluzione di un puzzle, in parole semplici. x = { fen, m: [mosse], temi }
import { Chess } from '../vendor/chess.js';
import { inParole, maiuscola } from './parole.js';
import { mossaDaUci, VALORI, NOMI_PEZZI } from './giudizi.js';
import { temiMossa } from './errori-dati.js';
import { cavallo } from './cavallo.js';
import { inchiodature } from './inchiodate.js';
import { TEMI_PUZZLE } from './puzzle-temi.js';

export const uci = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const elenco = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
export function mosseInParole(x) {
  const h = new Chess(x.fen), out = [];
  x.m.forEach((u, i) => { const m = h.move(uci(u)); if (i) out.push(i % 2 ? `<b>${inParole(m)}</b>` : inParole(m)); });
  return 'Le mosse: ' + out.join(' · ') + '.';
}
export function spiega(x) {
  const h = new Chess(x.fen), righe = [];
  h.move(uci(x.m[0]));
  const lato = h.turn(), punti = () => h.board().flat().reduce((a, q) => a + (q ? (q.color === lato ? 1 : -1) * VALORI[q.type] : 0), 0);
  const prima = punti();
  for (let i = 1; i < x.m.length; i++) {
    const fen = h.fen(), u = x.m[i];
    if (i % 2 && righe.length < 2) {
      const c = cavallo.trova(fen, u), n = x.temi.includes('i') && inchiodature.trova(fen, u);
      const f = !c && x.temi.includes('f') && temiMossa(fen, u).f;
      if (c?.vera) righe.push(cavallo.fatta(c));
      else if (f) {
        const d = new Chess(mossaDaUci(fen, u).after);
        righe.push(`🍴 Forchetta: ${NOMI_PEZZI[d.get(u.slice(2, 4)).type]} in ${u.slice(2, 4)} attacca insieme ${elenco(f.map((q) => `${NOMI_PEZZI[d.get(q).type]} in ${q}`))}.`);
      } else if (n?.vera) righe.push(inchiodature.fatta(n));
      else if (i === 1 && x.temi.includes('p')) {
        const m = mossaDaUci(fen, u);
        if (m?.captured) righe.push(`🎁 ${maiuscola(NOMI_PEZZI[m.captured])} in ${m.to} non era ${'rq'.includes(m.captured) ? 'difesa' : 'difeso'} abbastanza: conviene prendere.`);
      }
    }
    h.move(uci(u));
  }
  if (h.isCheckmate()) {
    const matto = x.temi.includes('b') ? '♚ Scacco matto: il re è chiuso dietro i suoi pedoni.' : '♚ Scacco matto: il re è attaccato e non ha case sicure.';
    return [matto, ...righe.filter((r) => !r.startsWith('🎁'))];
  }
  if (!righe.length) {
    const k = [...x.temi].find((y) => y !== 'z') || (x.temi.includes('z') ? 'z' : null);
    righe.push(k ? `${TEMI_PUZZLE[k].icona} ${TEMI_PUZZLE[k].nome}: ${TEMI_PUZZLE[k].cosa}` : 'Con queste mosse la tua posizione diventa molto migliore.');
  }
  const v = punti() - prima;
  const cosa = v >= 8 ? 'una donna' : v >= 5 ? 'una torre' : v >= 3 ? 'un pezzo' : v === 2 ? 'due pedoni di vantaggio' : v === 1 ? 'un pedone' : '';
  if (cosa) righe.push(`Alla fine guadagni più o meno ${cosa}.`);
  return righe;
}
