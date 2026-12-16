// Sceglie i puzzle dalla raccolta di Lichess (https://database.lichess.org/#puzzles, uso libero CC0)
// e scrive puzzle/<fascia>.json. Uso: node tools/genera-puzzle.mjs
// Legge solo l'inizio del file (i puzzle sono in ordine sparso): basta e avanza.
import { zstdDecompressSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { forchettaCavallo } from '../js/cavallo.js';
import { TEMI_PUZZLE, FASCE } from '../js/puzzle-temi.js';

const LEGGI_MB = 100;
// quanti puzzle per ogni 100 punti di difficoltà
const QUANTI = (r) => (r < 500 ? 400 : r < 600 ? 600 : r < 1600 ? 750 : 350);
// parte di ogni gruppo riservata a un tema (il resto è misto)
const QUOTE = { c: .09, f: .08, i: .08, p: .08, t: .05, 1: .1, 2: .11, 3: .04, b: .05, s: .05, d: .06, e: .04, g: .03, n: .04, z: .06 };

const r = await fetch('https://database.lichess.org/lichess_db_puzzle.csv.zst', { headers: { Range: `bytes=0-${LEGGI_MB * 1048576 - 1}` } });
if (!r.ok) throw new Error('Lichess non risponde: ' + r.status);
// il file è fatto di blocchi indipendenti: 12 byte con la lunghezza, poi il blocco compresso
const b = Buffer.from(await r.arrayBuffer()), parti = [];
for (let i = 0; i + 12 < b.length && b.readUInt32LE(i) === 0x184D2A50;) {
  const n = b.readUInt32LE(i + 8);
  if (i + 12 + n > b.length) break;   // l'ultimo è tagliato
  parti.push(zstdDecompressSync(b.subarray(i + 12, i + 12 + n)));
  i += 12 + n;
}
const gruppi = {};
let letti = 0;
{
  for (const riga of Buffer.concat(parti).toString('latin1').split('\n')) {
    const [id, fen, mosse, rating, dev, pop, giocati, temi] = riga.split(',');
    letti++;
    const R = +rating, m = mosse?.split(' ');
    if (!temi || !(R >= FASCE[0] && R < FASCE.at(-1) + 200) || +dev > (R < 800 ? 105 : 85) || +pop < (R < 800 ? 70 : 88) || +giocati < (R < 800 ? 150 : 800)) continue;   // di facili ce ne sono pochi: lì si è meno severi
    if (m.length < 2 || m.length > 8 || m.some((x) => x.length === 5 && x[4] !== 'q')) continue;
    const T = new Set(temi.split(' '));
    let s = Object.entries(TEMI_PUZZLE).filter(([, t]) => t.li && T.has(t.li)).map(([k]) => k).join('');
    (gruppi[Math.floor(R / 100) * 100] ||= []).push({ id, fen, m, R, voto: +pop + Math.min(10, Math.log10(+giocati)), s });
  }
}

// controlla le mosse e cerca le forchette di cavallo
function valido(x) {
  const g = new Chess(x.fen);
  try {
    x.m.forEach((u, i) => {
      if (i % 2 && x.s.includes('f') && !x.s.includes('c') && forchettaCavallo(g.fen(), u)?.vera) x.s = 'c' + x.s;
      g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    });
    return true;
  } catch { return false; }
}

mkdirSync(new URL('../puzzle/', import.meta.url), { recursive: true });
const file = {}, conta = {};
for (const [R, tutti] of Object.entries(gruppi)) {
  const buoni = tutti.sort((a, b) => b.voto - a.voto).filter((x) => !x.s.includes('f') || valido(x));
  const presi = new Set(), n = QUANTI(+R);
  for (const [k, q] of Object.entries(QUOTE)) {
    let c = Math.round(n * q);
    for (const x of buoni) { if (!c) break; if (x.s.includes(k) && !presi.has(x) && valido(x)) { presi.add(x); c--; } }
  }
  if (buoni.length < n) console.log(`  da ${R}: solo ${buoni.length} su ${n}`);
  for (const x of buoni) { if (presi.size >= n) break; if (!presi.has(x) && valido(x)) presi.add(x); }
  const f = FASCE.findLast((y) => y <= +R);
  (file[f] ||= []).push(...presi);
}
let tot = 0;
for (const [f, l] of Object.entries(file)) {
  l.sort((a, b) => a.R - b.R);
  const testo = JSON.stringify(l.map((x) => [x.id, x.fen.split(' ').slice(0, 4).join(' '), x.m.join(' '), x.R, x.s].join('|'))).replaceAll('","', '",\n"');
  writeFileSync(new URL(`../puzzle/${f}.json`, import.meta.url), testo);
  for (const x of l) for (const k of x.s) conta[k] = (conta[k] || 0) + 1;
  tot += l.length;
  console.log(`puzzle/${f}.json · ${l.length} puzzle · ${Math.round(testo.length / 1024)} KB`);
}
console.log(`${letti} letti, ${tot} scelti`, conta);
