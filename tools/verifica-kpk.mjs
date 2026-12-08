// Confronta la tabella re+pedone contro re con chess.js (mosse) e con Stockfish (risultato).
// Uso: node tools/verifica-kpk.mjs [quante=200]
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { Chess } from '../vendor/chess.js';
import { valore, mosse, scrivi, esiste } from '../js/kpk.js';
const require = createRequire(import.meta.url);
const QUANTE = +(process.argv[2] || 200);
const a = () => Math.random() * 64 | 0;
const caso = () => { for (;;) { const x = { bianco: Math.random() < .5, wk: a(), bk: a(), p: 8 + (Math.random() * 48 | 0) }; if (esiste(x)) return x; } };
let n = 0, diverse = 0;
for (let i = 0; i < 20000; i++) {
  const x = caso(); let c; try { c = new Chess(scrivi(x)); } catch { continue; }
  n++;
  if (mosse(x).map((m) => m.da + m.a).sort().join() !== [...new Set(c.moves({ verbose: true }).map((m) => m.from + m.to))].sort().join()) { diverse++; if (diverse < 4) console.log('mosse diverse', scrivi(x)); }
}
console.log(`mosse: ${n} posizioni, ${diverse} diverse`);
const p = spawn(process.execPath, [require('stockfish').findEngine('single')], { stdio: 'pipe' });
let buf = '', ascolta = null;
p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const r = buf.slice(0, i).trim(); buf = buf.slice(i + 1); ascolta?.(r); } });
const invia = (c) => p.stdin.write(c + '\n');
const attendi = (cond) => new Promise((ok) => { ascolta = (r) => { if (cond(r)) ok(r); }; });
invia('uci'); await attendi((r) => r === 'uciok');
let errori = 0, fatte = 0;
for (let i = 0; i < QUANTE; i++) {
  const x = caso(), fen = scrivi(x);
  const c = new Chess(fen); if (c.isGameOver()) continue;
  let cp = 0;
  invia('position fen ' + fen); invia('go depth 30 movetime 1500');
  await attendi((r) => { const m = / score (cp|mate) (-?\d+)/.exec(r); if (m && r.includes(' pv ')) cp = m[1] === 'mate' ? 10000 * Math.sign(+m[2]) : +m[2]; return r.startsWith('bestmove'); });
  const bianco = x.bianco ? cp : -cp, v = valore(x);
  fatte++;
  if ((bianco > 250) !== (v > 0)) { errori++; console.log('DIVERSO', fen, 'tabella', v, 'stockfish', bianco); }
}
console.log(`stockfish: ${fatte} posizioni, ${errori} diverse`);
invia('quit');
