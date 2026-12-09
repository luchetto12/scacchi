// Funzioni comuni a Revisione e I miei errori: lettura del PGN, analisi con
// Stockfish, giudizio di ogni mossa (migliore, errore, ...).
import { Chess } from "../vendor/chess.js";
import { testoValutazione, centipedoni } from "./motore.js";

export const LIMITE_ANALISI = "go depth 16 movetime 1500";
// ───────────────────────── Giudizi ─────────────────────────
// "perdita" = quanta probabilità di vittoria (0-100) perdi con la mossa.
export const CLASSI = {
  geniale:      { nome: 'Geniale',         icona: '!!', colore: '#1fa8a0' },
  migliore:     { nome: 'Migliore',        icona: '★',  colore: '#5c9e31' },
  forzata:      { nome: 'Forzata',         icona: '→',  colore: '#7d7b77' },
  ottima:       { nome: 'Ottima',          icona: '👍', colore: '#7fae46' },
  buona:        { nome: 'Buona',           icona: '✓',  colore: '#8ea779' },
  imprecisione: { nome: 'Imprecisione',    icona: '?!', colore: '#e5b92e' },
  errore:       { nome: 'Errore',          icona: '?',  colore: '#e8873a' },
  persa:        { nome: 'Occasione persa', icona: '✗',  colore: '#d96b5a' },
  grave:        { nome: 'Errore grave',    icona: '??', colore: '#d23c3c' },
};
export const ORDINE_CLASSI = ['geniale', 'migliore', 'ottima', 'buona', 'forzata', 'imprecisione', 'errore', 'persa', 'grave'];
export const MALE = new Set(['imprecisione', 'errore', 'persa', 'grave']);

// probabilità di vittoria del Bianco (0-100) dai centipedoni, come su Lichess
export const percentuale = (cp) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
// precisione della singola mossa (0-100) dalla probabilità persa
export const precisioneMossa = (persa) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * persa) - 3.1669));

// ───────────────────────── Lettura del PGN ─────────────────────────
export function leggiPgn(testo) {
  const tag = {};
  for (const m of testo.matchAll(/\[(\w+)\s+"([^"]*)"\]/g)) tag[m[1]] = m[2];
  let corpo = testo.replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
  let prima;
  do { prima = corpo; corpo = corpo.replace(/\([^()]*\)/g, ' '); } while (corpo !== prima); // varianti
  corpo = corpo.replace(/\$\d+/g, ' ').replace(/\d+\.(\.\.)?/g, ' ');
  const token = corpo.split(/\s+/).filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
  const g = tag.FEN ? new Chess(tag.FEN) : new Chess();
  const fenIniziale = g.fen();
  const mosse = [];
  for (const t of token) {
    let m;
    try { m = g.move(t.replace(/[!?]+$/, '')); } catch { m = null; }
    if (!m) throw new Error(`Non riesco a leggere la mossa «${t}» (dopo ${mosse.length} mosse).`);
    mosse.push({ san: m.san, from: m.from, to: m.to, promotion: m.promotion, colore: m.color, prima: m.before, dopo: m.after });
  }
  if (!mosse.length) throw new Error('Non ho trovato mosse: hai incollato tutta la partita?');
  return { tag, fenIniziale, mosse };
}

// ───────────────────────── Motori per l'analisi ─────────────────────────
export class Lavoratore {
  constructor() {
    this.w = new Worker('vendor/stockfish-19-lite-single.js');
    this.ascolta = null;
    this.w.onmessage = (e) => this.ascolta?.(String(e.data));
  }
  attendi(cond) { return new Promise((ok) => { this.ascolta = (r) => { if (cond(r)) ok(r); }; }); }
  async avvia() {
    this.w.postMessage('uci'); await this.attendi((r) => r === 'uciok');
    this.w.postMessage('setoption name Hash value 16');
    this.w.postMessage('isready'); await this.attendi((r) => r === 'readyok');
    return this;
  }
  // valutazione dal punto di vista del Bianco + mossa migliore (uci)
  analizza(fen, limite = LIMITE_ANALISI) {
    return new Promise((ok) => {
      let ultima = null;
      this.ascolta = (r) => {
        if (r.startsWith('info') && r.includes(' score ') && !r.includes('bound')) ultima = r;
        else if (r.startsWith('bestmove')) {
          const best = r.split(' ')[1];
          ok({ ...daRiga(ultima, fen), migliore: best && best !== '(none)' ? best : null });
        }
      };
      this.w.postMessage('position fen ' + fen);
      this.w.postMessage(limite);
    });
  }
  chiudi() { this.w.terminate(); }
}

export function daRiga(r, fen) {
  const segno = fen.split(' ')[1] === 'b' ? -1 : 1;
  const cp = r && / score cp (-?\d+)/.exec(r);
  const mt = r && / score mate (-?\d+)/.exec(r);
  if (mt) return { cp: null, matto: +mt[1] === 0 ? -segno : segno * +mt[1] };
  return { cp: cp ? segno * +cp[1] : 0, matto: null };
}

// valutazione di una posizione finale (matto, stallo, patta)
export function valutazioneFinale(fen) {
  const g = new Chess(fen);
  if (g.isCheckmate()) return { cp: null, matto: g.turn() === 'w' ? -1 : 1, fine: g.turn() === 'w' ? '0-1' : '1-0', migliore: null };
  if (g.isGameOver()) return { cp: 0, matto: null, fine: '½', migliore: null };
  return null;
}
export const numero = (v) => (v.fine && v.matto != null ? Math.sign(v.matto) * 10000 : centipedoni(v));
export const testoVal = (v) => v.fine || testoValutazione(v);

// ferma(): se restituisce true l'analisi si interrompe subito e la funzione restituisce null
export async function analizzaPartita(p, progresso = () => {}, massimo = 4, ferma = () => false) {
  const fens = [p.fenIniziale, ...p.mosse.map((m) => m.dopo)];
  const val = new Array(fens.length);
  const quanti = globalThis.Leggera?.attiva ? 1 : Math.max(1, Math.min(massimo, (navigator.hardwareConcurrency || 2) - 1));
  const motori = await Promise.all(Array.from({ length: quanti }, () => new Lavoratore().avvia()));
  let prossimo = 0, fatti = 0;
  await Promise.all(motori.map(async (e) => {
    while (prossimo < fens.length && !ferma()) {
      const i = prossimo++;
      val[i] = valutazioneFinale(fens[i]) || (await e.analizza(fens[i]));
      progresso(++fatti, fens.length);
    }
  }));
  motori.forEach((e) => e.chiudi());
  return ferma() ? null : val;
}

// ───────────────────────── Giudizio di ogni mossa ─────────────────────────
// Valore dei pezzi per riconoscere un sacrificio.
export const VALORI = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const NOMI_PEZZI = { p: 'il pedone', n: 'il cavallo', b: 'l\'alfiere', r: 'la torre', q: 'la donna', k: 'il re' };

// Dopo la mossa, l'avversario può prendere un tuo pezzo (cavallo o più) guadagnando
// almeno 2 punti di materiale (al netto di quello che hai preso tu)? Allora è un sacrificio.
export function sacrificio(m) {
  const g = new Chess(m.dopo);
  const preso = new Chess(m.prima).get(m.to);
  const guadagno = preso ? VALORI[preso.type] : 0;
  let peggiore = null;
  for (const c of g.moves({ verbose: true })) {
    if (!c.captured || c.captured === 'p' || c.captured === 'k') continue;
    const h = new Chess(m.dopo);
    h.move({ from: c.from, to: c.to, promotion: 'q' });
    const difeso = h.isAttacked(c.to, m.colore);           // puoi riprendere?
    const perdita = difeso ? VALORI[c.captured] - VALORI[c.piece] : VALORI[c.captured];
    if (perdita - guadagno >= 2 && (!peggiore || perdita > peggiore.perdita)) peggiore = { perdita, pezzo: c.captured, casa: c.to };
  }
  return peggiore;
}

// Ogni mossa è giudicata solo da Stockfish (anche quelle d'apertura).
export function giudica(p, val) {
  const risultati = [];
  p.mosse.forEach((m, i) => risultati.push(classifica(m, val[i], val[i + 1], risultati[i - 1]?.persa || 0)));
  return risultati;
}

// Giudizio di una mossa m ({ colore, from, to, promotion, prima, dopo }) date le
// valutazioni prima e dopo. "persaPrima" = quanto aveva perso la mossa precedente.
export function classifica(m, prima, dopo, persaPrima = 0) {
  {
    const lato = m.colore === 'w' ? 1 : -1;
    const wpPrima = m.colore === 'w' ? percentuale(numero(prima)) : 100 - percentuale(numero(prima));
    const wpDopo = m.colore === 'w' ? percentuale(numero(dopo)) : 100 - percentuale(numero(dopo));
    const persa = Math.max(0, wpPrima - wpDopo);
    const uci = m.from + m.to + (m.promotion || '');
    const legali = new Chess(m.prima).moves().length;
    let classe;
    if (legali === 1) classe = 'forzata';
    else if (prima.migliore === uci) classe = 'migliore';
    else if (persa < 2) classe = 'ottima';
    else if (persa < 5) classe = 'buona';
    else if (persa < 10) classe = 'imprecisione';
    else if (persa < 20) classe = 'errore';
    else classe = 'grave';
    // geniale: la mossa migliore (o quasi) che lascia un pezzo da prendere,
    // senza essere già in svantaggio dopo e senza essere già del tutto vinti prima
    let sac = null;
    if ((classe === 'migliore' || classe === 'ottima') && wpDopo >= 35 && wpPrima < 97) {
      sac = sacrificio(m);
      if (sac) classe = 'geniale';
    }
    // occasione persa: l'avversario aveva sbagliato e tu restituisci il vantaggio
    if ((classe === 'errore' || classe === 'grave') && persaPrima >= 10) classe = 'persa';
    return { classe, persa, precisione: precisioneMossa(persa), lato, sac };
  }
}

export function mossaDaUci(fen, uci) {
  if (!uci) return null;
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
}
