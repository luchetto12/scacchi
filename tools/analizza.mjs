// Controlla con Stockfish ogni TUA mossa dei repertori: confronta la mossa del
// repertorio con la migliore del motore e segnala quanto si perde.
// Uso: node tools/analizza.mjs [profondità=20] [motori=4] [id apertura, facoltativo]
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { APERTURE } from '../js/aperture/index.js';
import { inParole } from '../js/parole.js';

const require = createRequire(import.meta.url);
const PERCORSO = require('stockfish').findEngine('single');
const PROF = +(process.argv[2] || 20);
const N_MOTORI = +(process.argv[3] || 4);
const SOLO = process.argv[4] || null;
const SOGLIA = 40; // centipedoni persi oltre i quali la mossa è segnalata

class Motore {
  constructor() {
    this.p = spawn(process.execPath, [PERCORSO], { stdio: 'pipe' });
    this.buf = '';
    this.ascolta = null;
    this.p.stdout.on('data', (d) => {
      this.buf += d;
      let i;
      while ((i = this.buf.indexOf('\n')) >= 0) {
        const r = this.buf.slice(0, i).trim();
        this.buf = this.buf.slice(i + 1);
        this.ascolta?.(r);
      }
    });
  }
  invia(c) { this.p.stdin.write(c + '\n'); }
  attendi(cond) { return new Promise((ok) => { this.ascolta = (r) => { if (cond(r)) ok(r); }; }); }
  async avvia() {
    this.invia('uci'); await this.attendi((r) => r === 'uciok');
    this.invia('setoption name Hash value 128');
    this.invia('setoption name MultiPV value 3');
    this.invia('isready'); await this.attendi((r) => r === 'readyok');
  }
  // restituisce { pv1: {uci, cp}, mosse: Map(uci → cp) } dal punto di vista di chi muove
  async analizza(fen, searchmoves) {
    const righe = new Map();
    this.invia('ucinewgame');
    this.invia('position fen ' + fen);
    const fine = new Promise((ok) => {
      this.ascolta = (r) => {
        if (r.startsWith('info') && r.includes(' pv ') && r.includes(' multipv ')) {
          const pv = +/ multipv (\d+)/.exec(r)[1];
          const cp = / score cp (-?\d+)/.exec(r);
          const mt = / score mate (-?\d+)/.exec(r);
          const uci = / pv (\S+)/.exec(r)[1];
          const val = cp ? +cp[1] : (mt[1] > 0 ? 10000 - +mt[1] : -10000 - +mt[1]);
          righe.set(pv, { uci, cp: val });
        } else if (r.startsWith('bestmove')) ok();
      };
    });
    this.invia(`go depth ${PROF}` + (searchmoves ? ' searchmoves ' + searchmoves : ''));
    await fine;
    return [...righe.values()];
  }
  chiudi() { this.invia('quit'); }
}

// ── raccoglie le posizioni da controllare (una per FEN) ──
const lavori = [];
const visti = new Set();
for (const ap of APERTURE.filter((a) => !SOLO || a.id === SOLO)) {
  const mio = ap.colore === 'white' ? 'w' : 'b';
  for (const l of ap.linee) {
    const g = new Chess();
    const sans = l.mosse.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
    for (const san of sans) {
      const fen = g.fen();
      const n = g.moveNumber();
      const turno = g.turn();
      const m = g.move(san);
      if (turno !== mio) continue;
      const k = ap.id + '|' + fen;
      if (visti.has(k)) continue;
      visti.add(k);
      lavori.push({ apertura: ap.nome, linea: l.nome, fen, etichetta: turno === 'w' ? `${n}.${m.san}` : `${n}...${m.san}`, san: m.san, uci: m.from + m.to + (m.promotion || '') });
    }
  }
}

console.log(`${lavori.length} posizioni · profondità ${PROF} · ${N_MOTORI} motori`);
const risultati = [];
let fatti = 0;

async function lavoratore() {
  const e = new Motore();
  await e.avvia();
  while (lavori.length) {
    const w = lavori.shift();
    const top = await e.analizza(w.fen);
    const migliore = top[0];
    let mia = top.find((t) => t.uci === w.uci);
    if (!mia) mia = (await e.analizza(w.fen, w.uci))[0];
    const perdita = migliore.cp - mia.cp;
    const g = new Chess(w.fen);
    const mb = g.move({ from: migliore.uci.slice(0, 2), to: migliore.uci.slice(2, 4), promotion: migliore.uci[4] });
    risultati.push({ ...w, cpMia: mia.cp, cpMigliore: migliore.cp, migliore: mb.san, miglioreParole: inParole(mb), perdita });
    fatti++;
    if (fatti % 10 === 0) console.log(`  ${fatti} fatte…`);
  }
  e.chiudi();
}

await Promise.all(Array.from({ length: N_MOTORI }, lavoratore));

risultati.sort((a, b) => b.perdita - a.perdita);
mkdirSync(new URL('../tools/report', import.meta.url), { recursive: true });
writeFileSync(new URL('../tools/report/analisi.json', import.meta.url), JSON.stringify(risultati, null, 2));

const deboli = risultati.filter((r) => r.perdita > SOGLIA);
console.log(`\nMosse che perdono più di ${SOGLIA} centipedoni: ${deboli.length} su ${risultati.length}`);
for (const r of deboli) {
  console.log(`- [${r.apertura}] ${r.linea} · ${r.etichetta} (${(r.cpMia / 100).toFixed(2)}) → meglio ${r.migliore} (${(r.cpMigliore / 100).toFixed(2)}), perde ${r.perdita}`);
}
