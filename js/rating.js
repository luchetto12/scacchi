// Rating stimato di una partita ("hai giocato come un ..."), come fa chess.com.
// chess.com non pubblica la sua formula: qui il numero è TARATO SULLE TUE PARTITE.
// Tra tutte le partite analizzate (che hanno l'Elo vero dei due giocatori) si calcolano
// la precisione media e l'Elo medio: una partita giocata con la precisione media vale
// l'Elo medio, e ogni punto di precisione in più o in meno sposta la stima di PASSO punti.
// È una stima: su una partita sola balla molto, la media di più partite è più affidabile.
import { percentuale, numero } from './giudizi.js';

const CHIAVE_SALVATE = 'scacchi-revisione-v1:partite';
const PASSO = 35;            // punti Elo per ogni punto di precisione (scelta, non misurata)
const MIN_PARTITE = 5;       // sotto questo numero si usa la taratura generica
const GENERICA = { precisione: 70, elo: 1000 };

// Precisione dei due giocatori come la calcola Lichess. "val" = valutazioni (una per
// posizione), "colori" = colore di chi ha giocato ogni mossa ('w' / 'b').
export function precisioni(val, colori) {
  const wp = val.map((v) => (v.fine ? (v.fine === '1-0' ? 100 : v.fine === '0-1' ? 0 : 50) : percentuale(numero(v))));
  const n = wp.length;
  const larg = Math.max(2, Math.min(8, Math.floor(n / 10)));
  const finestre = [];
  for (let k = 0; k < Math.min(larg, n) - 2; k++) finestre.push(wp.slice(0, larg));
  for (let k = 0; k + larg <= n; k++) finestre.push(wp.slice(k, k + larg));
  const devStd = (xs) => { const m = xs.reduce((s, x) => s + x, 0) / xs.length; return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length); };
  const pesi = finestre.map((f) => Math.max(0.5, Math.min(12, devStd(f))));
  const acc = { w: [], b: [] };
  colori.forEach((colore, i) => {
    if (wp[i + 1] === undefined) return;
    const prima = colore === 'w' ? wp[i] : 100 - wp[i];
    const dopo = colore === 'w' ? wp[i + 1] : 100 - wp[i + 1];
    const a = dopo >= prima ? 100
      : Math.max(0, Math.min(100, 103.1668100711649 * Math.exp(-0.04354415386753951 * (prima - dopo)) - 3.166924740191411 + 1));
    acc[colore].push({ a, peso: pesi[i] ?? 1 });
  });
  const calcola = (xs) => {
    if (!xs.length) return null;
    const pesata = xs.reduce((s, x) => s + x.a * x.peso, 0) / xs.reduce((s, x) => s + x.peso, 0);
    const armonica = xs.length / xs.reduce((s, x) => s + 1 / Math.max(x.a, 1), 0);
    return (pesata + armonica) / 2;
  };
  return { w: calcola(acc.w), b: calcola(acc.b) };
}

const tag = (pgn, nome) => new RegExp(`\\[${nome} "([^"]*)"\\]`).exec(pgn)?.[1];
const media = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;

// Taratura sulle partite salvate: precisione media ed Elo medio di tutti i giocatori,
// più le stime delle tue ultime partite (dalla più recente).
let taratura = null;
export function tara() {
  let salvate = [];
  try { salvate = JSON.parse(localStorage.getItem(CHIAVE_SALVATE) || '[]'); } catch { /* niente */ }
  const punti = [];      // { precisione, elo } di ogni giocatore di ogni partita
  const mie = [];        // la tua precisione, partita per partita (dalla più recente)
  for (const s of salvate) {
    if (!s.val || s.val.length < 21 || s.allenamento) continue;   // partite troppo corte: precisione poco significativa
    const colori = Array.from({ length: s.val.length - 1 }, (_, i) => (i % 2 ? 'b' : 'w'));
    const p = precisioni(s.val, colori);
    for (const [c, nome] of [['w', 'WhiteElo'], ['b', 'BlackElo']]) {
      const elo = +tag(s.pgn || '', nome);
      if (p[c] != null && elo > 0) punti.push({ precisione: p[c], elo });
    }
    const io = (s.colore || 'white')[0];
    if (p[io] != null) mie.push(p[io]);
  }
  const base = punti.length >= MIN_PARTITE * 2
    ? { precisione: media(punti.map((x) => x.precisione)), elo: media(punti.map((x) => x.elo)) }
    : GENERICA;
  taratura = { ...base, partite: Math.floor(punti.length / 2), mie };
  return taratura;
}

// Rating stimato per una precisione (0-100), arrotondato a 50 come fa chess.com.
export function ratingStimato(precisione) {
  if (precisione == null) return null;
  const t = taratura || tara();
  const r = t.elo + PASSO * (precisione - t.precisione);
  return Math.max(100, Math.min(3000, Math.round(r / 50) * 50));
}

// Media delle stime delle tue ultime n partite: molto più affidabile della singola partita.
export function mediaRecente(n = 20) {
  const t = taratura || tara();
  const ultime = t.mie.slice(0, n);
  return ultime.length >= 3 ? { rating: Math.round((t.elo + PASSO * (media(ultime) - t.precisione)) / 10) * 10, partite: ultime.length } : null;
}
export const infoTaratura = () => taratura || tara();
