// Ricontrolla con Stockfish tutti gli esercizi di js/allena-dati.js.
// Uso: node tools/verifica-tattiche.mjs [motori=4] [profondità=18] [scrivi]
//  - senza "scrivi" controlla soltanto e stampa il resoconto;
//  - con "scrivi" toglie gli esercizi che non passano e allunga le forchette a due tempi
//    (forchetta → risposta dell'avversario → presa del pezzo). Prima salva una copia .prima.js.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { writeFileSync, copyFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';

const require = createRequire(import.meta.url);
const PERCORSO = require('stockfish').findEngine('single');
const N_MOTORI = +(process.argv[2] || 4);
const PROF = +(process.argv[3] || 18);
const SCRIVI = process.argv[4] === 'scrivi';
const FILE = new URL('../js/allena-dati.js', import.meta.url);
const { TATTICHE, VANTAGGI } = await import('../js/allena-dati.js');
const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

class Motore {
  constructor() {
    this.p = spawn(process.execPath, [PERCORSO], { stdio: 'pipe' });
    this.buf = ''; this.ascolta = null;
    this.p.stdout.on('data', (d) => {
      this.buf += d;
      let i;
      while ((i = this.buf.indexOf('\n')) >= 0) { const r = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); this.ascolta?.(r); }
    });
  }
  invia(c) { this.p.stdin.write(c + '\n'); }
  attendi(cond) { return new Promise((ok) => { this.ascolta = (r) => { if (cond(r)) ok(r); }; }); }
  async avvia() {
    this.invia('uci'); await this.attendi((r) => r === 'uciok');
    this.invia('setoption name Hash value 64');
    this.invia('setoption name MultiPV value 2');
    this.invia('isready'); await this.attendi((r) => r === 'readyok');
    return this;
  }
  async linee(fen, prof) {
    const righe = new Map();
    this.invia('position fen ' + fen);
    this.invia('go depth ' + prof);
    await this.attendi((r) => {
      if (r.startsWith('info') && r.includes(' pv ') && !r.includes('bound')) {
        const n = +(/ multipv (\d+)/.exec(r)?.[1] || 1);
        const cp = / score cp (-?\d+)/.exec(r), mt = / score mate (-?\d+)/.exec(r);
        righe.set(n, { cp: cp ? +cp[1] : (+mt[1] > 0 ? 10000 : -10000), matto: mt ? +mt[1] : null, pv: r.split(' pv ')[1].split(' ') });
      }
      return r.startsWith('bestmove');
    });
    return [...righe.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  chiudi() { this.invia('quit'); }
}
const gioca = (g, u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

// restituisce { ok, perche, sol? }
async function controlla(e, x) {
  let g;
  try { g = new Chess(x.fen); } catch { return { ok: false, perche: 'posizione non valida' }; }
  // le mosse della soluzione devono essere tutte legali
  try { const h = new Chess(x.fen); for (const u of x.sol) gioca(h, u); if (x.t.startsWith('matto') && !h.isCheckmate()) return { ok: false, perche: 'non finisce col matto' }; }
  catch { return { ok: false, perche: 'mossa non legale' }; }
  if (x.t === 'matto1') {
    const matti = g.moves().filter((m) => m.endsWith('#'));
    return matti.length === 1 ? { ok: true } : { ok: false, perche: 'più di un matto' };
  }
  const l = await e.linee(x.fen, PROF);
  if (!l.length) return { ok: false, perche: 'nessuna linea' };
  const [a, b] = l;
  if (a.pv[0].slice(0, 4) !== x.sol[0].slice(0, 4)) return { ok: false, perche: `la migliore è ${a.pv[0]}, non ${x.sol[0]}` };
  if (x.t === 'matto2') {
    if (a.matto !== 2) return { ok: false, perche: 'non è matto in 2' };
    if (b && b.matto > 0 && b.matto <= 2) return { ok: false, perche: 'due modi di dare matto in 2' };
    return { ok: true };
  }
  if (a.matto != null && a.matto < 0) return { ok: false, perche: 'si perde' };
  if (a.cp < 150) return { ok: false, perche: `vantaggio piccolo (${a.cp})` };
  if (b && a.cp - b.cp < 130) return { ok: false, perche: `anche ${b.pv[0]} va bene (${a.cp} / ${b.cp})` };
  if (x.t !== 'forchetta') return { ok: true };

  // forchetta: guardo se dopo la risposta migliore si prende davvero un pezzo
  const sol0 = x.sol[0];
  gioca(g, sol0);
  if (g.isGameOver()) return { ok: true, sol: [sol0] };
  const [r] = await e.linee(g.fen(), PROF - 2);
  if (!r) return { ok: true, sol: [sol0] };
  const risposta = r.pv[0];
  gioca(g, risposta);
  if (g.isGameOver()) return { ok: false, perche: 'dopo la risposta la partita finisce' };
  const dopo = await e.linee(g.fen(), PROF - 2);
  if (!dopo.length) return { ok: false, perche: 'nessuna linea dopo la risposta' };
  const [p, q] = dopo;
  const m = gioca(g, p.pv[0]);
  if (!m.captured || m.captured === 'p') return { ok: false, perche: `dopo ${risposta} non si prende un pezzo (${p.pv[0]})` };
  if (p.matto != null && p.matto < 0) return { ok: false, perche: 'dopo la presa si perde' };
  if (p.matto == null && p.cp < 150) return { ok: false, perche: `dopo la presa il vantaggio è piccolo (${p.cp})` };
  // se c'è un'altra mossa buona quasi uguale che NON prende nella stessa casa, l'esercizio a due tempi sarebbe ingiusto
  if (q && p.cp - q.cp < 100 && q.pv[0].slice(2, 4) !== p.pv[0].slice(2, 4)) return { ok: true, sol: [sol0] };
  return { ok: true, sol: [sol0, risposta, p.pv[0]] };
}

const motori = await Promise.all(Array.from({ length: N_MOTORI }, () => new Motore().avvia()));
const esiti = new Array(TATTICHE.length);
let i = 0, fatti = 0;
await Promise.all(motori.map(async (e) => {
  while (i < TATTICHE.length) {
    const n = i++;
    esiti[n] = await controlla(e, TATTICHE[n]).catch((err) => ({ ok: false, perche: 'errore: ' + err.message }));
    if (++fatti % 50 === 0) console.log(`  ${fatti}/${TATTICHE.length}`);
  }
}));

// vantaggi: chi muove deve essere davvero in vantaggio netto e non sotto scacco
const vantOk = [];
i = 0;
await Promise.all(motori.map(async (e) => {
  while (i < VANTAGGI.length) {
    const fen = VANTAGGI[i++];
    let g; try { g = new Chess(fen); } catch { continue; }
    if (g.inCheck() || g.isGameOver()) { console.log('VANTAGGIO SCARTATO (scacco):', fen); continue; }
    const [a, b] = await e.linee(fen, PROF - 2);
    if (!a || a.matto != null || a.cp < 300) { console.log('VANTAGGIO SCARTATO:', fen, a?.cp, a?.matto); continue; }
    // deve essere una posizione tranquilla: se c'è una sola mossa che vince subito altro materiale, è una tattica
    if (b && a.cp - b.cp > 250) { console.log('VANTAGGIO SCARTATO (tattica presente):', fen, a.cp, b.cp); continue; }
    vantOk.push(fen);
  }
}));
motori.forEach((e) => e.chiudi());

const temi = ['matto1', 'matto2', 'indifeso', 'forchetta', 'inchiodatura'];
const buoni = [];
TATTICHE.forEach((x, n) => {
  const r = esiti[n];
  if (!r.ok) { console.log(`SCARTATO ${x.id}: ${r.perche}  [${x.fen}]`); return; }
  buoni.push({ ...x, sol: r.sol || x.sol });
});
console.log('\nRESOCONTO');
for (const t of temi) {
  const tutti = TATTICHE.filter((x) => x.t === t).length, ok = buoni.filter((x) => x.t === t);
  console.log(`${t}: ${ok.length} buoni su ${tutti}` + (t === 'forchetta' ? ` (${ok.filter((x) => x.sol.length === 3).length} in due tempi, ${ok.filter((x) => { const h = new Chess(x.fen); gioca(h, x.sol[0]); return h.inCheck(); }).length} con scacco)` : ''));
}
console.log(`vantaggi: ${vantOk.length} buoni su ${VANTAGGI.length}`);

if (SCRIVI) {
  copyFileSync(FILE, new URL('../tools/allena-dati.prima.js', import.meta.url));
  const vant = new Set(VANTAGGI).size === vantOk.length || vantOk.length >= 20 ? vantOk : VANTAGGI;
  const righe = buoni.map((x) => `  ${JSON.stringify({ id: x.id, t: x.t, fen: x.fen, sol: x.sol, ...(x.b ? { b: x.b } : {}) })},`);
  writeFileSync(FILE, `// Creato da tools/genera-tattiche.mjs: non modificare a mano.
// TATTICHE: esercizi a tema (sol = mosse giuste in formato da-a; b = case dei pezzi attaccati).
// VANTAGGI: posizioni in cui chi muove ha un pezzo in più, per "Converti il vantaggio".
export const TATTICHE = [
${righe.join('\n')}
];
export const VANTAGGI = ${JSON.stringify(vant, null, 1)};
`);
  console.log('File riscritto. Copia di prima: tools/allena-dati.prima.js');
}
process.exit(0);
