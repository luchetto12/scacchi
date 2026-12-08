// Controlla i repertori: mosse legali e una sola mossa giusta per posizione
// (per il colore che giochi tu in quell'apertura).
// Uso: npm run verifica
import { Chess } from '../vendor/chess.js';
import { APERTURE } from '../js/aperture/index.js';

const chiave = (fen) => fen.split(' ').slice(0, 4).join(' ');
let erroriTot = 0;

for (const ap of APERTURE) {
  const mio = ap.colore === 'white' ? 'w' : 'b';
  const mappa = new Map();
  let errori = 0;
  for (const l of ap.linee) {
    const g = new Chess();
    const sans = l.mosse.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
    const etichette = new Set();
    for (const san of sans) {
      const k = chiave(g.fen());
      const turno = g.turn();
      const n = g.moveNumber();
      let m;
      try { m = g.move(san); } catch { m = null; }
      if (!m) { console.log(`✗ [${ap.nome}] ${l.nome}: mossa illegale "${san}"`); errori++; break; }
      etichette.add(turno === 'w' ? `${n}.${m.san}` : `${n}...${m.san}`);
      if (turno === mio) {
        const prima = mappa.get(k);
        if (prima && prima.san !== m.san) {
          console.log(`✗ [${ap.nome}] conflitto: "${l.nome}" gioca ${m.san}, "${prima.linea}" gioca ${prima.san}`);
          errori++;
        } else mappa.set(k, { san: m.san, linea: l.nome });
      }
    }
    for (const k of Object.keys(l.note || {})) {
      if (!etichette.has(k)) { console.log(`✗ [${ap.nome}] ${l.nome}: nota per "${k}" ma la mossa non è nella linea`); errori++; }
    }
  }
  console.log(errori ? `✗ ${ap.nome}: ${errori} errori` : `OK ${ap.nome}: ${ap.linee.length} linee, ${mappa.size} posizioni`);
  erroriTot += errori;
}
process.exitCode = erroriTot ? 1 : 0;
