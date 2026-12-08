// Crea gli esercizi della pagina Allenamento (js/allena-dati.js).
// Fa giocare a Stockfish, a livello debole, tante partite contro sé stesso; poi cerca le
// posizioni con una tattica chiara (una sola mossa nettamente migliore, controllata da
// Stockfish a piena forza) e le divide per tema.
// Uso: node tools/genera-tattiche.mjs [partite=160] [motori=4] [temi da cercare, es. forchetta,inchiodatura]
// Gli esercizi già presenti in js/allena-dati.js restano: i nuovi si aggiungono (fino a 60 per tema).
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';

const require = createRequire(import.meta.url);
const PERCORSO = require('stockfish').findEngine('single');
const PARTITE = +(process.argv[2] || 160);
const N_MOTORI = +(process.argv[3] || 4);
const PER_TEMA = 120;
const MASSIMO = { forchetta: 300, inchiodatura: 120 };   // di questi ne servono di più
const SOLO = process.argv[4] ? new Set(process.argv[4].split(',')) : null;
const cerco = (t) => !SOLO || SOLO.has(t);
const vecchi = await import('../js/allena-dati.js').catch(() => ({ TATTICHE: [], VANTAGGI: [] }));
const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

class Motore {
  constructor() {
    this.p = spawn(process.execPath, [PERCORSO], { stdio: 'pipe' });
    this.buf = '';
    this.ascolta = null;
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
    this.invia('isready'); await this.attendi((r) => r === 'readyok');
    return this;
  }
  async opzioni(skill, multipv) {
    this.invia('setoption name Skill Level value ' + skill);
    this.invia('setoption name MultiPV value ' + multipv);
    this.invia('isready'); await this.attendi((r) => r === 'readyok');
  }
  async mossa(fen, ms) {
    this.invia('position fen ' + fen);
    this.invia('go movetime ' + ms);
    const r = await this.attendi((x) => x.startsWith('bestmove'));
    return r.split(' ')[1];
  }
  // linee [{ cp, matto, pv:[uci…] }] dal punto di vista di chi muove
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

const caso = (xs) => xs[Math.floor(Math.random() * xs.length)];
const muovi = (fen, uci) => { const g = new Chess(fen); const m = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); return { g, m }; };
const altro = (c) => (c === 'w' ? 'b' : 'w');

// ── 1. partite deboli ──
async function partita(e, n) {
  const g = new Chess();
  const fens = [];
  await e.opzioni(n % 6, 1);
  for (let i = 0; i < 4; i++) g.move(caso(g.moves()));           // inizio a caso, per avere partite diverse
  // (isGameOver controlla anche le ripetizioni rileggendo tutta la partita: troppo lento, qui non serve)
  const finita = () => g.isCheckmate() || g.isStalemate() || g.isInsufficientMaterial();
  for (let ply = 4; !finita() && ply < 140; ply++) {
    if (ply >= 10) fens.push({ fen: g.fen(), ply, partita: n });
    if (Math.random() < 0.18) { g.move(caso(g.moves())); continue; }           // ogni tanto una mossa a caso (errore da principiante)
    const u = await e.mossa(g.fen(), 12);
    g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  }
  return fens;
}

// ── 2. riconoscimento dei temi (la mossa è già la migliore secondo Stockfish) ──
function attaccati(g, casa, colore) {
  // pezzi nemici attaccati dal pezzo in "casa": uso le mosse pseudo-legali dando il turno a quel colore
  const parti = g.fen().split(' ');
  parti[1] = colore; parti[3] = '-';
  let h;
  try { h = new Chess(parti.join(' ')); } catch { return []; }
  return h.moves({ square: casa, verbose: true }).filter((m) => m.captured).map((m) => ({ casa: m.to, pezzo: m.captured }));
}
const RAGGI = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
RAGGI.q = [...RAGGI.b, ...RAGGI.r];
function inchioda(g, casa, pezzo, colore) {
  const f0 = casa.charCodeAt(0) - 97, r0 = +casa[1] - 1;
  for (const [df, dr] of RAGGI[pezzo] || []) {
    const visti = [];
    for (let f = f0 + df, r = r0 + dr; f >= 0 && f < 8 && r >= 0 && r < 8 && visti.length < 2; f += df, r += dr) {
      const c = String.fromCharCode(97 + f) + (r + 1);
      const p = g.get(c);
      if (p) visti.push({ ...p, casa: c });
    }
    if (visti.length === 2 && visti.every((p) => p.color !== colore) && visti[0].type !== 'p' && visti[0].type !== 'k'
      && V[visti[1].type] > V[visti[0].type]) return { davanti: visti[0], dietro: visti[1] };
  }
  return null;
}
function tema(fen, uci) {
  const { g, m } = muovi(fen, uci);
  const io = m.color, lui = altro(io);
  const sicuro = !g.isAttacked(m.to, lui);
  // forchetta: il pezzo mosso attacca insieme due pezzi (anche il re: forchetta con scacco).
  // Vale anche se nel farlo prende un pedone (es. cavallo prende in f2 con scacco e attacca la torre).
  const mirati = attaccati(g, m.to, io).filter((b) => b.pezzo !== 'p' && (b.pezzo === 'k' || V[b.pezzo] > V[m.piece] || !g.isAttacked(b.casa, lui)));
  const caseMirate = [...new Set(mirati.map((b) => b.casa))];
  if (caseMirate.length >= 2 && !m.promotion && (!m.captured || m.captured === 'p') && (sicuro || m.piece === 'p')) return { t: 'forchetta', bersagli: caseMirate };
  if (m.captured && m.captured !== 'p' && sicuro) return { t: 'indifeso' };
  if (m.captured && V[m.captured] - V[m.piece] >= 2) return { t: 'indifeso' };
  if (m.captured || m.promotion) return null;
  const bersagli = attaccati(g, m.to, io).filter((b) => b.pezzo !== 'p' && (b.pezzo === 'k' || V[b.pezzo] > V[m.piece] || !g.isAttacked(b.casa, lui)));
  const case_ = [...new Set(bersagli.map((b) => b.casa))];   // una promozione conta la stessa casa più volte
  if (case_.length >= 2 && (sicuro || m.piece === 'p')) return { t: 'forchetta', bersagli: case_ };
  const inc = inchioda(g, m.to, m.piece, io);
  if (inc && (sicuro || g.isAttacked(m.to, io))) return { t: 'inchiodatura', bersagli: [inc.davanti.casa, inc.dietro.casa] };
  return null;
}
const materiale = (fen, c) => { let s = 0; for (const ch of fen.split(' ')[0]) { const p = ch.toLowerCase(); if (V[p] && p !== 'k' && (ch === p ? 'b' : 'w') === c) s += V[p]; } return s; };

// ── via ──
const motori = await Promise.all(Array.from({ length: N_MOTORI }, () => new Motore().avvia()));
console.log(`Gioco ${PARTITE} partite…`);
let prossima = 0;
const posizioni = [];
await Promise.all(motori.map(async (e) => { while (prossima < PARTITE) posizioni.push(...await partita(e, prossima++)); }));
const viste = new Set();
const uniche = posizioni.filter((p) => { const k = p.fen.split(' ').slice(0, 4).join(' '); if (viste.has(k)) return false; viste.add(k); return true; });
console.log(`${uniche.length} posizioni: cerco le tattiche…`);

const tattiche = [], vantaggi = [];
let i = 0, fatte = 0;
await Promise.all(motori.map(async (e) => {
  await e.opzioni(20, 2);
  while (i < uniche.length) {
    const p = uniche[i++];
    if (++fatte % 2000 === 0) console.log(`  ${fatte}/${uniche.length}`);
    const g = new Chess(p.fen);
    const c = g.turn();
    // matto in 1: deve esserci una sola mossa che dà matto
    const matti = g.moves({ verbose: true }).filter((m) => m.san.endsWith('#'));
    if (matti.length) { if (matti.length === 1 && cerco('matto1')) tattiche.push({ t: 'matto1', fen: p.fen, sol: [matti[0].lan], partita: p.partita }); continue; }
    if (g.inCheck()) continue;
    const veloce = await e.linee(p.fen, 8);
    if (veloce.length < 2) continue;
    const [a, b] = veloce;
    if (a.matto === 2 && !(b.matto > 0 && b.matto <= 3)) {
      if (!cerco('matto2')) continue;
      const [x] = await e.linee(p.fen, 16);
      if (x.matto === 2 && x.pv.length >= 3 && x.pv[0] === a.pv[0]) tattiche.push({ t: 'matto2', fen: p.fen, sol: x.pv.slice(0, 3), partita: p.partita });
      continue;
    }
    if (a.matto != null) continue;
    // converti il vantaggio: sei avanti di un pezzo, posizione tranquilla
    const diff = materiale(p.fen, c) - materiale(p.fen, altro(c));
    if (!SOLO && diff >= 3 && diff <= 6 && a.cp >= 350 && a.cp <= 900 && p.ply >= 24 && materiale(p.fen, altro(c)) >= 12) vantaggi.push({ fen: p.fen, partita: p.partita });
    // tattica: una sola mossa nettamente migliore
    if (a.cp < 150 || a.cp - b.cp < 170 || b.cp > 400) continue;
    const t = tema(p.fen, a.pv[0]);
    if (!t || !cerco(t.t)) continue;
    const prof = await e.linee(p.fen, 16);
    if (prof.length < 2 || prof[0].pv[0] !== a.pv[0] || prof[0].matto != null || prof[0].cp < 150 || prof[0].cp - prof[1].cp < 150) continue;
    tattiche.push({ ...t, fen: p.fen, sol: [a.pv[0]], partita: p.partita });
  }
}));
motori.forEach((e) => e.chiudi());

// prima quelli già presenti (restano tutti), poi i nuovi: al massimo 2 per tema dalla stessa partita, PER_TEMA per tema
const hash = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
const scelti = vecchi.TATTICHE.map((x) => ({ ...x, bersagli: x.b }));
const conta = {};
const fenViste = new Set(scelti.map((x) => x.fen));
for (const x of scelti) conta[x.t] = (conta[x.t] || 0) + 1;
for (const x of tattiche.sort(() => Math.random() - 0.5)) {
  const k = x.t + '|' + x.partita;
  conta[k] = (conta[k] || 0) + 1;
  conta[x.t] = conta[x.t] || 0;
  if (conta[k] > 2 || conta[x.t] >= (MASSIMO[x.t] || PER_TEMA) || fenViste.has(x.fen)) continue;
  fenViste.add(x.fen);
  conta[x.t]++;
  scelti.push(x);
}
const perPartita = new Set();
const vant = SOLO ? vecchi.VANTAGGI.map((fen) => ({ fen })) : vantaggi.sort(() => Math.random() - 0.5).filter((v) => { if (perPartita.has(v.partita)) return false; perPartita.add(v.partita); return true; }).slice(0, 40);

const ordine = ['matto1', 'matto2', 'indifeso', 'forchetta', 'inchiodatura'];
scelti.sort((a, b) => ordine.indexOf(a.t) - ordine.indexOf(b.t));
const righe = scelti.map((x) => `  ${JSON.stringify({ id: `${x.t}-${hash(x.fen)}`, t: x.t, fen: x.fen, sol: x.sol, ...(x.bersagli ? { b: x.bersagli } : {}) })},`);
writeFileSync(new URL('../js/allena-dati.js', import.meta.url), `// Creato da tools/genera-tattiche.mjs: non modificare a mano.
// TATTICHE: esercizi a tema (sol = mosse giuste in formato da-a; b = case dei pezzi attaccati).
// VANTAGGI: posizioni in cui chi muove ha un pezzo in più, per "Converti il vantaggio".
export const TATTICHE = [
${righe.join('\n')}
];
export const VANTAGGI = ${JSON.stringify(vant.map((v) => v.fen), null, 1)};
`);
for (const t of ordine) console.log(t, scelti.filter((x) => x.t === t).length);
console.log('vantaggi', vant.length);
process.exit(0);
