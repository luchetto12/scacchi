// I miei errori: dalle partite analizzate nella Revisione prende le tue mosse
// giudicate Errore, Errore grave o Occasione persa e le trasforma in esercizi.
// Ogni esercizio ha un "tipo" (pezzo regalato, cattura mancata, matto, apertura, posizione)
// e uno stato di ripasso a intervalli.
import { Chess } from '../vendor/chess.js';
import { leggiPgn, giudica, mossaDaUci, VALORI, percentuale, numero } from './giudizi.js';
import { APERTURE } from './aperture/index.js';
import { confronta, migliore } from './repertorio.js';

export const CHIAVE_ESERCIZI = 'scacchi-errori-v1:esercizi';
export const CHIAVE_STATO = 'scacchi-errori-v1:stato';
export const CHIAVE_ELIMINATI = 'scacchi-errori-v1:eliminati';
const CHIAVE_GUARDATE = 'scacchi-errori-v1:guardate';   // partite da cui gli esercizi sono già stati ricavati
const CHIAVE_SALVATE = 'scacchi-revisione-v1:partite';
const CHIAVE_REP = 'scacchi-revisione-v1:repertorio';

export const DA_PRENDERE = new Set(['errore', 'grave', 'persa']);

export const TIPI = {
  materiale: { icona: '🎯', nome: 'Pezzo regalato', desc: 'dopo la tua mossa l\'avversario poteva prenderti materiale gratis' },
  cattura:   { icona: '💰', nome: 'Cattura mancata', desc: 'potevi prendere tu materiale gratis' },
  matto:     { icona: '♚', nome: 'Matto', desc: 'c\'era uno scacco matto, per te o contro di te' },
  apertura:  { icona: '📖', nome: 'Errore d\'apertura', desc: 'sei uscito dal tuo repertorio e hai perso vantaggio' },
  posizione: { icona: '⚖️', nome: 'Di posizione', desc: 'pezzo messo male, pedone indebolito, piano sbagliato…' },
};

const leggi = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
export const leggiEsercizi = () => leggi(CHIAVE_ESERCIZI, {});
export const leggiStato = () => leggi(CHIAVE_STATO, {});
export const salvaStato = (s) => localStorage.setItem(CHIAVE_STATO, JSON.stringify(s));

// probabilità di vincere (0-100) dal lato di chi gioca col colore c
export const wp = (v, c) => (c === 'w' ? percentuale(numero(v)) : 100 - percentuale(numero(v)));

// guadagno netto (in punti) di una cattura: se il pezzo che prende può essere ripreso, conta lo scambio
function guadagnoCattura(fen, mossa) {
  if (!mossa?.captured) return 0;
  const h = new Chess(fen);
  h.move({ from: mossa.from, to: mossa.to, promotion: mossa.promotion });
  const riprende = h.isAttacked(mossa.to, mossa.color === 'w' ? 'b' : 'w');
  return riprende ? VALORI[mossa.captured] - VALORI[mossa.piece] : VALORI[mossa.captured];
}

function tipoErrore(m, prima, dopo, rep) {
  const lato = m.colore === 'w' ? 1 : -1;
  const mattoMio = prima.matto != null && Math.sign(prima.matto) === lato && !prima.fine;
  const mattoSuo = dopo.matto != null && Math.sign(dopo.matto) === -lato && !dopo.fine;
  if (mattoMio || mattoSuo) return 'matto';
  const giocata = new Chess(m.prima).move({ from: m.from, to: m.to, promotion: m.promotion });
  const risposta = mossaDaUci(m.dopo, dopo.migliore);
  const preso = giocata.captured ? VALORI[giocata.captured] : 0;
  if (risposta?.captured && guadagnoCattura(m.dopo, risposta) - preso >= 1) return 'materiale';
  if (guadagnoCattura(m.prima, mossaDaUci(m.prima, prima.migliore)) >= 1) return 'cattura';
  if (rep) return 'apertura';
  return 'posizione';
}

// Esercizi da una partita salvata ({ id, pgn, colore, val, titolo, data })
function eserciziDaPartita(s) {
  let p;
  try { p = leggiPgn(s.pgn); } catch { return []; }
  if (!s.val || s.val.length !== p.mosse.length + 1) return [];
  const giudizi = giudica(p, s.val);
  const io = s.colore[0];
  // repertorio: stessa scelta della Revisione
  const scelta = leggi(CHIAVE_REP, {})[s.id];
  let r = null;
  if (scelta !== 'nessuna') {
    const ap = APERTURE.find((a) => a.id === scelta && a.colore === s.colore);
    r = ap ? confronta(ap, p.mosse) : migliore(APERTURE, s.colore, p.mosse);
  }
  const out = [];
  p.mosse.forEach((m, i) => {
    const g = giudizi[i];
    if (m.colore !== io || !DA_PRENDERE.has(g.classe) || !s.val[i].migliore) return;
    const rep = r && r.esito === 'deviazione' && r.indice === i
      ? { nome: r.ap.nome, san: r.attesa.san, nota: r.attesa.nota || '' } : null;
    const n = Math.floor(i / 2) + 1;
    out.push({
      id: `${s.id}|${i}`,
      partita: s.id, indice: i, titolo: s.titolo, data: s.data,
      numero: io === 'w' ? `${n}.` : `${n}...`,
      colore: io,
      fen: m.prima, fenDopo: m.dopo,
      giocata: { from: m.from, to: m.to, promotion: m.promotion || '', san: m.san },
      migliore: s.val[i].migliore,
      valPrima: s.val[i], valDopo: s.val[i + 1],
      classe: g.classe, persa: Math.round(g.persa),
      tipo: tipoErrore(m, s.val[i], s.val[i + 1], rep),
      rep,
    });
  });
  return out;
}

// Aggiunge gli esercizi delle partite salvate (più quelle passate in "altre") che non ci sono ancora.
// Restituisce quanti nuovi.
export function aggiornaEsercizi(altre = []) {
  const esercizi = leggiEsercizi();
  const eliminati = new Set(leggi(CHIAVE_ELIMINATI, []));
  const fatte = new Set(Object.values(esercizi).map((e) => e.partita));
  // le partite già guardate (anche quelle senza errori) non vanno rilette ogni volta: costa secondi
  const guardate = new Set(leggi(CHIAVE_GUARDATE, []));
  const prima = guardate.size;
  let nuovi = 0;
  for (const s of [...altre, ...leggi(CHIAVE_SALVATE, [])]) {
    if (fatte.has(s.id) || guardate.has(s.id)) continue;
    fatte.add(s.id);
    guardate.add(s.id);
    for (const e of eserciziDaPartita(s)) {
      if (eliminati.has(e.id) || esercizi[e.id]) continue;
      esercizi[e.id] = e;
      nuovi++;
    }
  }
  if (nuovi) localStorage.setItem(CHIAVE_ESERCIZI, JSON.stringify(esercizi));
  if (guardate.size !== prima) localStorage.setItem(CHIAVE_GUARDATE, JSON.stringify([...guardate]));
  return nuovi;
}

export function eliminaEsercizio(id) {
  const esercizi = leggiEsercizi();
  delete esercizi[id];
  localStorage.setItem(CHIAVE_ESERCIZI, JSON.stringify(esercizi));
  const el = new Set(leggi(CHIAVE_ELIMINATI, []));
  el.add(id);
  localStorage.setItem(CHIAVE_ELIMINATI, JSON.stringify([...el]));
  const st = leggiStato();
  delete st[id];
  salvaStato(st);
}

// ── Ripasso a intervalli ──
// ───────────────────────── Quanto pesa un errore ─────────────────────────
// CHIARI = errori che si vedono sulla scacchiera (pezzo regalato, cattura mancata, matto)
const CHIARI = new Set(['materiale', 'cattura', 'matto']);
const prob = (e) => {
  try { return [wp(e.valPrima, e.colore), wp(e.valDopo, e.colore)]; } catch { return [50, 50 - (e.persa || 0)]; }
};
// la partita dell'esercizio è finita con una sconfitta? (dal titolo: «Bianco – Nero  1-0»)
export function partitaPersa(e) {
  const ris = /(1-0|0-1)\s*$/.exec(e.titolo || '')?.[1];
  return !!ris && (ris === '1-0') !== (e.colore === 'w');
}
// Fa perdere le partite? Errore grosso (o medio ma chiaro), e non in una posizione già decisa:
// se eri stravinto e lo resti, o eri già perso, quella mossa non ha cambiato il risultato.
export function importante(e) {
  const [prima, dopo] = prob(e);
  if (prima <= 15) return false;                  // eri già perso
  if (prima >= 90 && dopo >= 75) return false;    // eri stravinto e sei rimasto in netto vantaggio
  // quelli chiari contano da subito; quelli «di posizione» solo se davvero pesanti
  return CHIARI.has(e.tipo) ? e.persa >= 12 : e.persa >= 30;
}
// punteggio per l'ordine: più alto = prima
export const peso = (e) => (e.persa || 0) + (CHIARI.has(e.tipo) ? 15 : 0);
// Per ogni partita persa: l'ultima mossa con cui sei passato da «in partita» a «perso».
// Restituisce l'insieme degli id di questi esercizi.
export function decisivi(esercizi) {
  const perPartita = new Map();
  for (const e of Object.values(esercizi)) {
    if (!partitaPersa(e)) continue;
    const [prima, dopo] = prob(e);
    if (prima < 40 || dopo > 30) continue;
    const x = perPartita.get(e.partita);
    if (!x || e.indice > x.indice) perPartita.set(e.partita, e);
  }
  return new Set([...perPartita.values()].map((e) => e.id));
}

// ───────────────────────── Temi tattici nei tuoi errori ─────────────────────────
// Per ogni errore guardo due mosse: la migliore che potevi giocare tu (tema «mancato») e la
// risposta migliore dell'avversario alla mossa che hai giocato (tema «subito»).
export const TEMI = {
  f: { icona: '🍴', nome: 'Forchette', desc: 'un pezzo che ne attacca due insieme: mancate o lasciate fare' },
  i: { icona: '📌', nome: 'Inchiodature', desc: 'un pezzo bloccato perché dietro ce n’è uno più importante' },
  p: { icona: '🎁', nome: 'Pezzi non difesi', desc: 'un pezzo che si poteva prendere gratis: tuo o suo' },
  m: { icona: '♚', nome: 'Matto in 1', desc: 'uno scacco matto in una mossa: mancato o lasciato' },
};
const PESO_PEZZO = { ...VALORI, k: 100 };
const RAGGI = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
RAGGI.q = [...RAGGI.b, ...RAGGI.r];
// Cosa fa una mossa: { f: [case attaccate], i: [casa davanti, casa dietro], p: casa del pezzo preso, m: true }
export function temiMossa(fen, uci) {
  const out = {};
  try {
    const g = new Chess(fen);
    const m = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    const io = m.color, lui = io === 'w' ? 'b' : 'w';
    if (g.isCheckmate()) { out.m = true; return out; }
    const sicuro = !g.isAttacked(m.to, lui);
    // pezzo non difeso: lo prendi e nessuno può riprendere
    if (m.captured && m.captured !== 'p' && sicuro) out.p = m.to;
    if (m.promotion || (m.captured && m.captured !== 'p')) return out;
    // forchetta: da una casa sicura attacca insieme due pezzi (anche il re) che valgono più di lui o non sono difesi
    if (sicuro || m.piece === 'p') {
      const parti = g.fen().split(' ');
      parti[1] = io; parti[3] = '-';
      const case_ = new Set();
      try {
        const h = new Chess(parti.join(' '));
        for (const x of h.moves({ square: m.to, verbose: true })) {
          if (!x.captured || x.captured === 'p') continue;
          if (PESO_PEZZO[x.captured] > PESO_PEZZO[m.piece] || !g.isAttacked(x.to, lui)) case_.add(x.to);
        }
      } catch { /* col re sotto scacco quella posizione non è valida: conto solo lo scacco */ }
      if (g.inCheck()) { const re = g.board().flat().find((q) => q && q.type === 'k' && q.color === lui); if (re) case_.add(re.square); }
      if (case_.size >= 2) out.f = [...case_];
    }
    // inchiodatura: alfiere, torre o donna che guarda un pezzo con dietro, sulla stessa linea, uno più importante
    if (!m.captured && RAGGI[m.piece] && (sicuro || g.isAttacked(m.to, io))) {
      const f0 = m.to.charCodeAt(0) - 97, r0 = +m.to[1] - 1;
      for (const [df, dr] of RAGGI[m.piece]) {
        const visti = [];
        for (let f = f0 + df, r = r0 + dr; f >= 0 && f < 8 && r >= 0 && r < 8 && visti.length < 2; f += df, r += dr) {
          const c = String.fromCharCode(97 + f) + (r + 1);
          const q = g.get(c);
          if (q) visti.push({ ...q, casa: c });
        }
        if (visti.length !== 2 || !visti.every((q) => q.color === lui) || visti[0].type === 'p' || visti[0].type === 'k'
          || PESO_PEZZO[visti[1].type] <= PESO_PEZZO[visti[0].type]) continue;
        // se il pezzo davanti può prendere chi lo inchioda (si muove sulla stessa linea), è una vera
        // inchiodatura solo quando ci rimette: chi inchioda è difeso e vale meno di lui
        const dritta = df === 0 || dr === 0, d = visti[0].type;
        const riprende = d === 'q' || (dritta ? d === 'r' : d === 'b');
        if (riprende && !(g.isAttacked(m.to, io) && PESO_PEZZO[d] > PESO_PEZZO[m.piece])) continue;
        out.i = [visti[0].casa, visti[1].casa];
        break;
      }
    }
  } catch { /* mossa non valida: nessun tema */ }
  return out;
}
// I temi di un esercizio: [{ tema: 'f'|'i'|'p'|'m', tipo: 'mancata'|'subita', dato }]
export function temiDi(e) {
  const mia = e.migliore ? temiMossa(e.fen, e.migliore) : {};
  const sua = e.valDopo?.migliore ? temiMossa(e.fenDopo, e.valDopo.migliore) : {};
  const out = [];
  for (const t of Object.keys(TEMI)) {
    if (mia[t]) out.push({ tema: t, tipo: 'mancata', dato: mia[t] });
    else if (sua[t]) out.push({ tema: t, tipo: 'subita', dato: sua[t] });
  }
  return out;
}
// Il calcolo costa: i risultati restano salvati ({ id: 'fm,ps' } = forchetta mancata, pezzo non difeso subito).
// "quanti" = al massimo quanti esercizi nuovi guardare in questa chiamata. Restituisce { temi, mancano }.
const CHIAVE_TEMI = 'scacchi-errori-v1:temi2';
export function temiSalvati(esercizi, quanti = Infinity) {
  const salvati = leggi(CHIAVE_TEMI, {});
  let nuovi = 0, mancano = 0;
  for (const e of Object.values(esercizi)) {
    if (e.id in salvati) continue;
    if (nuovi >= quanti) { mancano++; continue; }
    salvati[e.id] = temiDi(e).map((x) => x.tema + x.tipo[0]).join(',');
    nuovi++;
  }
  if (nuovi) localStorage.setItem(CHIAVE_TEMI, JSON.stringify(salvati));
  if (!mancano && localStorage.getItem('scacchi-errori-v1:temi') != null) localStorage.removeItem('scacchi-errori-v1:temi');   // vecchio formato
  return { temi: salvati, mancano };
}

export const GIORNO = 24 * 3600 * 1000;
const INTERVALLI = [1, 1, 3, 7, 14, 30, 60]; // giorni per livello
export const LIV_IMPARATO = 4;

export function registra(stato, id, esito) {
  const s = stato[id] || { liv: 0, giusti: 0, sbagli: 0 };
  const oggi = Date.now();
  if (esito === 'giusto') { s.liv = Math.min(s.liv + 1, INTERVALLI.length - 1); s.giusti++; }
  else if (esito === 'quasi') { s.liv = Math.max(0, s.liv - 1); }   // trovata al secondo tentativo
  else { s.liv = 0; s.sbagli++; }
  s.scadenza = oggi + (esito === 'giusto' ? INTERVALLI[s.liv] : 1) * GIORNO - 3600 * 1000;
  s.ultimo = oggi;
  stato[id] = s;
  return s;
}

export const daFare = (st) => !st || st.scadenza <= Date.now();
export const imparato = (st) => !!st && st.liv >= LIV_IMPARATO;
