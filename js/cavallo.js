// Forchette di cavallo nelle tue partite: quelle subite, quelle fatte da te, quelle sfuggite (a te o all'avversario)
// e quelle finte, cioè che sembrano forchette ma il cavallo si può prendere.
import { Chess } from '../vendor/chess.js';
import { NOMI_PEZZI } from './giudizi.js';
import { creaLettore, subite, piuFrequente } from './tema-partite.js';

const VALE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const SALTI = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

// la scacchiera di una FEN come { casa: pezzo } (molto più veloce di chess.js: serve a scartare subito)
export function pezzi(fen) {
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

const elenco = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const inParoleForchetta = (f) => `il cavallo in ${f.casa} attacca insieme ${elenco(f.bersagli.map((b) => `${NOMI_PEZZI[b.tipo]} in ${b.casa}`))}`;

// Tutto quello che serve all'allenamento (blunder.html?solo=cavallo)
export const cavallo = {
  id: 'cavallo', icona: '🐴', titolo: 'Forchette di cavallo', nome: 'Forchetta', la: 'la forchetta', una: 'una forchetta di cavallo', alla: 'alla forchetta', plurale: 'forchette',
  trova: forchettaCavallo,
  subite: (esercizi) => subite(forchettaCavallo, esercizi),
  letture: creaLettore({ chiave: 'copia-cavallo-partite-v1', trova: forchettaCavallo, possibili: forchettePossibili, lettere: 'tns' }),
  letteraSubita: 'c',
  spiega: inParoleForchetta,
  subita: (f) => `🐴 Forchetta: ${inParoleForchetta(f)}. Ne salvi uno solo.`,
  fatta: (f) => `🐴 Forchetta: ${inParoleForchetta(f)}. Ne può salvare uno solo.`,
  disegna: (f, brush) => f.bersagli.map((b) => ({ orig: f.casa, dest: b.casa, brush })),
  accetta: () => true,
  frequente: (l) => (l.length ? `Quando le subisci, ti colpiscono più spesso ${piuFrequente(l.map(({ f }) => f.bersagli.slice(0, 2).map((b) => NOMI_PEZZI[b.tipo]).join(' e ')))}.` : ''),
  testi: {
    difendi: ['Guarda i cavalli avversari', ['Dove può saltare ogni cavallo dopo la tua mossa?', 'Da lì attacca insieme due tuoi pezzi (re, donna, torre, alfiere non difeso)?', 'E tu puoi prendere quel cavallo? Allora la forchetta è finta.']],
    attacca: ['Guarda i tuoi cavalli', ['Dove può saltare ogni tuo cavallo?', 'Da lì attacca insieme due suoi pezzi (re, donna, torre, alfiere non difeso)?', 'E lui può prenderti il cavallo? Allora la forchetta è finta.']],
    muoviSuo: 'Ora falla vedere: <b>muovi tu il cavallo avversario</b> nella casa della forchetta.',
    muoviTuo: 'Ora falla: muovi il tuo cavallo nella casa della forchetta.',
    riprovaSuo: 'Cerca la casa da cui il cavallo attacca due pezzi insieme. Riprova.',
    riprovaTuo: 'Con questa non fai una forchetta. Riprova.',
    fintaSua: 'Ma puoi prenderlo', fintaTua: 'Ma l\'avversario ti prende il cavallo',
    ricorda: 'In partita, prima di muovere: <b>dove può saltare il suo cavallo? E il mio?</b>',
    finta: 'il cavallo si può prendere',
    regola: 'La forchetta è un cavallo che attacca due pezzi insieme.',
  },
};
