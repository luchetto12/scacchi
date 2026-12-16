// Forchette di cavallo nelle tue partite: quelle subite, quelle fatte da te, quelle sfuggite (a te o all'avversario)
// e quelle finte, cioè che sembrano forchette ma il cavallo si può prendere.
import { Chess } from '../vendor/chess.js';
import { NOMI_PEZZI, leggiPgn } from './giudizi.js';
import { wp } from './errori-dati.js';

const VALE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const SALTI = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

// la scacchiera di una FEN come { casa: pezzo } (molto più veloce di chess.js: serve a scartare subito)
function pezzi(fen) {
  const out = {};
  fen.split(' ')[0].split('/').forEach((riga, i) => {
    let c = 0;
    for (const ch of riga) {
      if (ch >= '1' && ch <= '8') { c += +ch; continue; }
      out[String.fromCharCode(97 + c) + (8 - i)] = ch;
      c++;
    }
  });
  return out;
}

// re, donne, torri e alfieri nemici attaccati da un cavallo in quella casa
function bersagli(p, casa, bianco) {
  const c = casa.charCodeAt(0) - 97, r = +casa[1] - 1, out = [];
  for (const [a, b] of SALTI) {
    if (c + a < 0 || c + a > 7 || r + b < 0 || r + b > 7) continue;
    const dove = String.fromCharCode(97 + c + a) + (r + b + 1), q = p[dove];
    if (!q || (q === q.toUpperCase()) === bianco) continue;
    const tipo = q.toLowerCase();
    if ('kqrb'.includes(tipo)) out.push({ casa: dove, tipo });
  }
  return out.sort((x, y) => VALE[y.tipo] - VALE[x.tipo]);
}

// Se la mossa è una forchetta di cavallo: { da, casa, bersagli, vera, presa }.
// vera = il cavallo non si può prendere (o chi lo prende ci rimette); presa = la mossa che lo prende.
export function forchettaCavallo(fen, uci) {
  if (!fen || !uci) return null;
  const p = pezzi(fen), da = uci.slice(0, 2), casa = uci.slice(2, 4);
  if (p[da]?.toLowerCase() !== 'n') return null;
  const bianco = p[da] === 'N';
  if (bersagli(p, casa, bianco).length < 2) return null;
  const g = new Chess(fen);
  let m;
  try { m = g.move({ from: da, to: casa }); } catch { return null; }
  if (g.isCheckmate()) return null;
  const lui = m.color, io = lui === 'w' ? 'b' : 'w';
  // un alfiere conta solo se non è difeso: se no è uno scambio alla pari
  const colpiti = bersagli(p, casa, bianco).filter((b) => b.tipo !== 'b' || !g.isAttacked(b.casa, io));
  if (colpiti.length < 2) return null;
  const difeso = g.isAttacked(casa, lui);
  const presa = g.moves({ verbose: true }).find((x) => x.to === casa && (!difeso || VALE[x.piece] <= 3)) || null;
  return { da, casa, bersagli: colpiti, vera: !presa, presa };
}

// Tutte le forchette che l'avversario può fare in questa posizione (tocca a lui).
export function forchettePossibili(fen) {
  const p = pezzi(fen), bianco = fen.split(' ')[1] === 'w', out = [];
  for (const [da, q] of Object.entries(p)) {
    if (q !== (bianco ? 'N' : 'n')) continue;
    const c = da.charCodeAt(0) - 97, r = +da[1] - 1;
    for (const [a, b] of SALTI) {
      if (c + a < 0 || c + a > 7 || r + b < 0 || r + b > 7) continue;
      const f = forchettaCavallo(fen, da + String.fromCharCode(97 + c + a) + (r + b + 1));
      if (f) out.push(f);
    }
  }
  return out;
}

// I tuoi errori dopo i quali la risposta migliore dell'avversario era una forchetta di cavallo.
export function forchetteSubite(esercizi) {
  const out = [];
  for (const e of Object.values(esercizi)) {
    const f = forchettaCavallo(e.fenDopo, e.valDopo?.migliore);
    if (f?.vera) out.push({ e, f });
  }
  return out;
}

const elenco = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
export const inParoleForchetta = (f) => `il cavallo in ${f.casa} attacca insieme ${elenco(f.bersagli.map((b) => `${NOMI_PEZZI[b.tipo]} in ${b.casa}`))}`;

// quali coppie ti colpiscono più spesso: «il re e la torre (9 volte)»
export function coppiaFrequente(subite) {
  const conta = new Map();
  for (const { f } of subite) {
    const k = f.bersagli.slice(0, 2).map((b) => NOMI_PEZZI[b.tipo]).join(' e ');
    conta.set(k, (conta.get(k) || 0) + 1);
  }
  return [...conta].sort((a, b) => b[1] - a[1])[0] || null;
}

// ───────────── Tutte le partite ─────────────
// Rileggere una partita costa (15 ms sul PC, di più sul telefono): il risultato resta in una copia e
// si leggono solo le partite nuove. La chiave non comincia con "scacchi-": non fa parte dei progressi.
const CHIAVE_LETTE = 'copia-cavallo-partite-v1';
let lette = null;
const copia = () => { if (!lette) { try { lette = JSON.parse(localStorage.getItem(CHIAVE_LETTE)) || {}; } catch { lette = {}; } } return lette; };

// { c: [tue fatte, tue sfuggite, sue fatte, sue sfuggite], p: posizioni da allenare }
function leggiPartita(s, conFinte) {
  const out = { c: [0, 0, 0, 0], p: [] };
  let p;
  try { p = leggiPgn(s.pgn); } catch { return out; }
  if (s.val?.length !== p.mosse.length + 1) return out;
  const io = s.colore[0];
  let finteTue = !conFinte, finteSue = !conFinte;
  p.mosse.forEach((m, i) => {
    const v = s.val[i], dopo = s.val[i + 1], mia = m.colore === io, giocata = m.from + m.to + (m.promotion || '');
    const persa = wp(v, m.colore) - wp(dopo, m.colore);
    const fatta = persa < 5 && forchettaCavallo(m.prima, giocata)?.vera;
    const sfuggita = !fatta && forchettaCavallo(m.prima, v.migliore)?.vera;
    if (fatta || sfuggita) out.c[(mia ? 0 : 2) + (fatta ? 0 : 1)]++;
    if (!mia) return;
    const base = { colore: io, titolo: s.titolo, data: s.data, valPrima: v, numero: `${Math.floor(i / 2) + 1}` };
    const prima = p.mosse[i - 1], ult = prima ? [prima.from, prima.to] : null;
    if (fatta || sfuggita) {
      out.p.push({ ...base, id: `t|${s.id}|${i}`, gruppo: 'punisci', fen: m.prima, ult, migliore: fatta ? giocata : v.migliore });
      return;
    }
    const mio = wp(v, io);
    if (i < 6 || v.matto != null || dopo.matto != null || mio < 15 || mio > 90) return;
    if (!finteTue) {
      const f = forchettePossibili(m.prima);
      if (f.length && !f.some((y) => y.vera)) {
        finteTue = true;
        out.p.push({ ...base, id: `n|${s.id}|${i}`, gruppo: 'niente', fen: m.prima, ult, migliore: v.migliore, finta: f[0].da + f[0].casa });
        return;
      }
    }
    if (!finteSue && persa < 5) {   // mossa tua buona: il suo cavallo sembra fare una forchetta, ma si può prendere
      const f = forchettePossibili(m.dopo);
      if (f.length && !f.some((y) => y.vera)) {
        finteSue = true;
        out.p.push({ ...base, id: `s|${s.id}|${i}`, gruppo: 'sicura', fen: m.prima, mia: giocata, risposta: dopo.migliore, finta: f[0].da + f[0].casa });
      }
    }
  });
  return out;
}

// Legge fino a "quante" partite nuove; restituisce quante ne mancano ancora.
export function leggiPartite(partite, quante) {
  const c = copia();
  let nuove = 0, mancano = 0;
  partite.forEach((s, i) => {
    if (c[s.id]) return;
    if (nuove >= quante) { mancano++; return; }
    c[s.id] = leggiPartita(s, i < 60);
    nuove++;
  });
  return mancano;
}
export function salvaLette() {
  try { localStorage.setItem(CHIAVE_LETTE, JSON.stringify(copia())); } catch { /* niente spazio: si rifà la prossima volta */ }
}
// { partite, conta, pos } di quelle già lette
export function forchetteLette(partite) {
  const c = copia(), conta = [0, 0, 0, 0], pos = [];
  let n = 0;
  for (const s of partite) {
    const r = c[s.id];
    if (!r) continue;
    n++;
    r.c.forEach((x, i) => { conta[i] += x; });
    pos.push(...r.p);
  }
  return { partite: n, conta, pos };
}
