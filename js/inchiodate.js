// Inchiodature: alfiere, torre o donna che guarda un pezzo con dietro, sulla stessa linea, uno più importante.
// Il pezzo davanti non può spostarsi (o, se si sposta, si perde quello dietro).
// Stessa forma di cavallo.js, così l'allenamento usa le stesse pagine.
import { Chess } from '../vendor/chess.js';
import { NOMI_PEZZI } from './giudizi.js';
import { pezzi } from './cavallo.js';
import { creaLettore, subite, piuFrequente } from './tema-partite.js';

const VALE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const DRITTE = [[1, 0], [-1, 0], [0, 1], [0, -1]], OBLIQUE = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const RAGGI = { b: OBLIQUE, r: DRITTE, q: [...DRITTE, ...OBLIQUE] };

// le coppie [davanti, dietro] viste da un pezzo in quella casa ("vuota" = casa da cui è partito)
function coppie(p, casa, tipo, bianco, vuota) {
  const c = casa.charCodeAt(0) - 97, r = +casa[1] - 1, out = [];
  for (const [a, b] of RAGGI[tipo]) {
    const visti = [];
    for (let x = c + a, y = r + b; x >= 0 && x < 8 && y >= 0 && y < 8 && visti.length < 2; x += a, y += b) {
      const dove = String.fromCharCode(97 + x) + (y + 1), q = dove === vuota ? null : p[dove];
      if (!q) continue;
      if ((q === q.toUpperCase()) === bianco) break;
      visti.push({ casa: dove, tipo: q.toLowerCase() });
    }
    if (visti.length < 2 || 'pk'.includes(visti[0].tipo) || VALE[visti[1].tipo] <= VALE[visti[0].tipo]) continue;
    out.push(visti);
  }
  return out;
}

// Se la mossa è un'inchiodatura: { da, casa, bersagli: [davanti, dietro], vera, presa, forte }.
// vera = chi inchioda non si può prendere guadagnandoci; presa = la mossa che lo prende.
// forte = si vince subito: il pezzo inchiodato vale più di chi inchioda, o è attaccato più volte di quante è difeso.
export function inchiodatura(fen, uci) {
  if (!fen || !uci) return null;
  const p = pezzi(fen), da = uci.slice(0, 2), casa = uci.slice(2, 4), tipo = p[da]?.toLowerCase();
  if (!RAGGI[tipo] || (p[casa] && p[casa].toLowerCase() !== 'p')) return null;   // se prende un pezzo, conta la presa
  const bianco = p[da] === p[da].toUpperCase();
  const trovate = coppie(p, casa, tipo, bianco, da);
  if (!trovate.length) return null;
  // se era già inchiodato dallo stesso pezzo (si sposta lungo la linea), non è una mossa nuova
  const prima = coppie(p, da, tipo, bianco, '').map((c) => c[0].casa + c[1].casa);
  const nuove = trovate.filter((c) => !prima.includes(c[0].casa + c[1].casa));
  if (!nuove.length) return null;
  const g = new Chess(fen);
  let m;
  try { m = g.move({ from: da, to: casa }); } catch { return null; }
  if (g.inCheck()) return null;   // se dà scacco, conta lo scacco
  const lui = m.color, io = lui === 'w' ? 'b' : 'w';
  const [davanti, dietro] = nuove.sort((a, b) => VALE[b[1].tipo] + VALE[b[0].tipo] - VALE[a[1].tipo] - VALE[a[0].tipo])[0];
  const difeso = g.isAttacked(casa, lui);
  // il pezzo dietro deve valere più di chi inchioda, o non essere difeso: se no spostando quello davanti non perde niente
  if (VALE[dietro.tipo] <= VALE[tipo] && g.isAttacked(dietro.casa, io)) return null;
  const presa = !g.isAttacked(casa, io) ? null : g.moves({ verbose: true }).find((x) => x.to === casa && (!difeso || VALE[x.piece] < VALE[tipo]
    || (VALE[x.piece] === VALE[tipo] && x.from === davanti.casa))) || null;
  const forte = VALE[davanti.tipo] > VALE[tipo] ? 'vale' : g.attackers(davanti.casa, lui).length > g.attackers(davanti.casa, io).length ? 'attaccato' : '';
  return { da, casa, bersagli: [davanti, dietro], vera: !presa, presa, forte };
}

export function inchiodaturePossibili(fen) {
  const p = pezzi(fen), bianco = fen.split(' ')[1] === 'w', out = [];
  for (const [da, q] of Object.entries(p)) {
    const tipo = q.toLowerCase();
    if (!RAGGI[tipo] || (q === q.toUpperCase()) !== bianco) continue;
    const c = da.charCodeAt(0) - 97, r = +da[1] - 1;
    for (const [a, b] of RAGGI[tipo]) {
      for (let x = c + a, y = r + b; x >= 0 && x < 8 && y >= 0 && y < 8; x += a, y += b) {
        const casa = String.fromCharCode(97 + x) + (y + 1);
        const f = inchiodatura(fen, da + casa);
        if (f) out.push(f);
        if (p[casa]) break;
      }
    }
  }
  return out;
}

const fem = (t) => 'rq'.includes(t);
const inParole = ({ bersagli: [a, b] }) => `${NOMI_PEZZI[a.tipo]} in ${a.casa} è inchiodat${fem(a.tipo) ? 'a' : 'o'}, perché dietro c'è ${NOMI_PEZZI[b.tipo]} in ${b.casa}`;
const DAVANTI_A = { k: 'al re', q: 'alla donna', r: 'alla torre', b: 'all\'alfiere', n: 'al cavallo' };
// cosa succede dopo: si vince subito il pezzo, o va attaccato ancora
function effetto(f, tua) {
  const l = fem(f.bersagli[0].tipo) ? 'la' : 'lo';
  if (f.forte === 'vale') return `Vale più di chi ${l} inchioda: ${tua ? `${l} vinci` : `${l} perdi`}.`;
  if (f.forte === 'attaccato') return `È attaccat${l === 'la' ? 'a' : 'o'} più di quanto è difes${l === 'la' ? 'a' : 'o'}: ${tua ? `${l} vinci` : `${l} perdi`}.`;
  return tua ? `Non può muoversi liberamente: ora attaccal${l === 'la' ? 'a' : 'o'} ancora.` : `Non può muoversi liberamente: l'avversario può attaccarl${l === 'la' ? 'a' : 'o'} ancora.`;
}

// Tutto quello che serve all'allenamento (blunder.html?solo=inchiodatura)
export const inchiodature = {
  id: 'inchiodatura', icona: '📌', titolo: 'Inchiodature', nome: 'Inchiodatura', la: 'l\'inchiodatura', una: 'un\'inchiodatura', alla: 'all\'inchiodatura', plurale: 'inchiodature',
  trova: inchiodatura,
  subite: (esercizi) => subite(inchiodatura, esercizi),
  // si allenano quelle che contano: si vince il pezzo, oppure dietro c'è il re o la donna
  letture: creaLettore({ chiave: 'copia-inchiodature-partite-v1', trova: inchiodatura, possibili: inchiodaturePossibili,
    allena: (f) => !!f.forte || 'kq'.includes(f.bersagli[1].tipo), lettere: 'uwv' }),
  letteraSubita: 'i',
  spiega: inParole,
  subita: (f) => `📌 Inchiodatura: ${inParole(f)}. ${effetto(f, false)}`,
  fatta: (f) => `📌 Inchiodatura: ${inParole(f)}. ${effetto(f, true)}`,
  disegna: (f, brush) => [{ orig: f.casa, dest: f.bersagli[1].casa, brush }, { orig: f.bersagli[0].casa, brush }],
  // un'altra inchiodatura va bene solo se blocca lo stesso pezzo; se no la controlla Stockfish
  accetta: (f, buona) => f.bersagli[0].casa === buona?.bersagli[0].casa,
  frequente: (l) => (l.length ? `Quando le subisci, ti inchiodano più spesso ${piuFrequente(l.map(({ f }) => `${NOMI_PEZZI[f.bersagli[0].tipo]} davanti ${DAVANTI_A[f.bersagli[1].tipo]}`))}.` : ''),
  testi: {
    difendi: ['Guarda alfieri, torri e donna avversari', ['Dopo la tua mossa, possono mettersi in linea con un tuo pezzo?', 'E dietro quel pezzo c\'è il re, la donna o un pezzo che vale di più?', 'Puoi prendere chi inchioda? Allora è finta.']],
    attacca: ['Guarda i tuoi alfieri, le torri e la donna', ['Puoi metterli in linea con un suo pezzo?', 'E dietro quel pezzo c\'è il re, la donna o un pezzo che vale di più?', 'Lui può prenderti chi inchioda? Allora è finta.']],
    muoviSuo: 'Ora falla vedere: <b>muovi tu il pezzo avversario</b> che inchioda.',
    muoviTuo: 'Ora falla: muovi il pezzo che inchioda.',
    riprovaSuo: 'Cerca un alfiere, una torre o la donna che si mette in linea con due tuoi pezzi. Riprova.',
    riprovaTuo: 'Non è l\'inchiodatura giusta. Riprova.',
    fintaSua: 'Ma puoi prendere chi inchioda', fintaTua: 'Ma l\'avversario prende il pezzo che inchioda',
    ricorda: 'In partita, prima di muovere: <b>il mio pezzo ha dietro il re o la donna sulla stessa linea?</b>',
    finta: 'chi inchioda si può prendere',
    regola: 'Un pezzo è inchiodato se non può spostarsi perché dietro ne ha uno più importante.',
  },
};
