// Elenca le TUE mosse che non hanno ancora una spiegazione (nota).
// Uso: node tools/note-mancanti.mjs [id apertura]
import { Chess } from '../vendor/chess.js';
import { APERTURE } from '../js/aperture/index.js';

const chiave = (fen) => fen.split(' ').slice(0, 4).join(' ');
const SOLO = process.argv[2] || null;
let totale = 0;

for (const ap of APERTURE.filter((a) => !SOLO || a.id === SOLO)) {
  const mio = ap.colore === 'white' ? 'w' : 'b';
  const conNota = new Set();
  // prima raccoglie tutte le posizioni che hanno già una nota (in qualsiasi linea)
  for (const l of ap.linee) {
    const g = new Chess();
    for (const san of l.mosse.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/)) {
      const k = chiave(g.fen()); const n = g.moveNumber(); const t = g.turn();
      const m = g.move(san);
      const et = t === 'w' ? `${n}.${m.san}` : `${n}...${m.san}`;
      if (l.note?.[et]) conNota.add(k + '|' + m.san);
    }
  }
  const visti = new Set();
  const mancanti = [];
  for (const l of ap.linee) {
    const g = new Chess();
    const prima = [];
    for (const san of l.mosse.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/)) {
      const k = chiave(g.fen()); const n = g.moveNumber(); const t = g.turn();
      const m = g.move(san);
      const et = t === 'w' ? `${n}.${m.san}` : `${n}...${m.san}`;
      const id = k + '|' + m.san;
      if (t === mio && !conNota.has(id) && !visti.has(id)) {
        visti.add(id);
        mancanti.push(`  [${l.nome}] ${et}   dopo: ${prima.slice(-4).join(' ')}`);
      }
      prima.push(et);
    }
  }
  totale += mancanti.length;
  console.log(`${ap.nome}: ${mancanti.length} mosse senza spiegazione`);
  if (process.argv.includes('-v') || SOLO) console.log(mancanti.join('\n'));
}
process.exitCode = totale ? 1 : 0;
