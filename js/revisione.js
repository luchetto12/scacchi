// Revisione partita: incolli il PGN, Stockfish analizza ogni mossa, l'app dà
// un giudizio (migliore, errore, ...), la precisione, il grafico e le spiegazioni.
import { aggiungiCatturati } from './catturati.js';
import { Chessground } from '../vendor/chessground.min.js';
import { PENNELLI, sistemaClic, lampo } from './tema.js';
import { Chess } from '../vendor/chess.js';
import { vantaggio, testoValutazione, centipedoni, Motore } from './motore.js';
import { inParole, maiuscola } from './parole.js';
import { APERTURE } from './aperture/index.js';
import { confronta, migliore } from './repertorio.js';

const $ = (id) => document.getElementById(id);
const chiaveFen = (fen) => fen.split(' ').slice(0, 4).join(' ');
const CHIAVE_SALVATE = 'scacchi-revisione-v1:partite';
const CHIAVE_UTENTE = 'scacchi-revisione-v1:utente';
const CHIAVE_REP = 'scacchi-revisione-v1:repertorio'; // id partita → id apertura scelta (o 'nessuna')

import { precisioni, tara, ratingStimato, mediaRecente, infoTaratura } from './rating.js';
import { CLASSI, ORDINE_CLASSI, MALE, percentuale, precisioneMossa, leggiPgn, Lavoratore, valutazioneFinale, numero, testoVal, analizzaPartita, VALORI, NOMI_PEZZI, sacrificio, giudica, classifica, mossaDaUci } from "./giudizi.js";

// ───────────────────────── Spiegazione a parole ─────────────────────────

function spiega(m, g, prima, dopo) {
  const righe = [];
  const tua = m.colore === partita.colore[0];
  if (g.classe === 'forzata') righe.push('Era l\'unica mossa possibile.');
  if (g.classe === 'geniale') righe.push(`Sacrifichi ${NOMI_PEZZI[g.sac.pezzo]} in ${g.sac.casa}: sembra un regalo, ma per Stockfish è la mossa giusta!`);
  const migliore = mossaDaUci(m.prima, prima.migliore);
  const giocataUci = m.from + m.to + (m.promotion || '');
  if (migliore && prima.migliore !== giocataUci && g.classe !== 'teoria' && g.classe !== 'forzata') {
    const mattoMio = prima.matto != null && Math.sign(prima.matto) === g.lato && !prima.fine;
    if (mattoMio) righe.push(`C'era scacco matto in ${Math.abs(prima.matto)}: la prima mossa era ${inParole(migliore)}.`);
    else if (migliore.captured && MALE.has(g.classe)) righe.push(`Meglio ${inParole(migliore)}: guadagnavi materiale.`);
    else righe.push(`Meglio: ${inParole(migliore)}.`);
  }
  if (MALE.has(g.classe)) {
    const risposta = mossaDaUci(m.dopo, dopo.migliore);
    if (dopo.matto != null && Math.sign(dopo.matto) === -g.lato && !dopo.fine)
      righe.push(`Dopo questa mossa ${tua ? 'l\'avversario ha' : 'hai'} scacco matto in ${Math.abs(dopo.matto)}, a partire da ${inParole(risposta)}.`);
    else if (risposta?.captured)
      righe.push(`Problema: ora ${tua ? 'l\'avversario può giocare' : 'tu puoi giocare'} ${inParole(risposta)}.`);
    if (g.classe === 'persa') righe.push(`L'avversario aveva appena sbagliato, ma questa mossa butta via il vantaggio.`);
  }
  return righe;
}

// ───────────────────────── Scacchiera ─────────────────────────
const cg = Chessground($('board'), {
  orientation: 'white',
  coordinates: true,
  animation: { duration: 160 },
  highlight: { lastMove: true, check: true },
  movable: { free: false, color: undefined, showDests: true, events: { after: (o, d) => mossaScacchiera(o, d) } },
  premovable: { enabled: false },
  draggable: { showGhost: true },
  drawable: { enabled: true, brushes: PENNELLI },
});
sistemaClic(cg, $('board'));
aggiungiCatturati(cg, document.querySelector('.tavolo'));

let partita = null;   // { id, tag, fenIniziale, mosse, val, giudizi, colore }
let cur = 0;          // posizione mostrata: 0 = inizio, i = dopo la mossa i
let riprova = null;   // { i } quando stai riprovando la mossa i

// Mette la posizione sulla scacchiera; chi ha il tratto può muovere (per esplorare).
function metti(fen, ult) {
  const g = new Chess(fen);
  const dests = new Map();
  for (const x of g.moves({ verbose: true })) { if (!dests.has(x.from)) dests.set(x.from, []); dests.get(x.from).push(x.to); }
  const turno = fen.split(' ')[1] === 'w' ? 'white' : 'black';
  cg.set({
    fen,
    lastMove: ult ? [ult.from, ult.to] : undefined,
    check: g.inCheck(),
    turnColor: turno,
    movable: { color: g.isGameOver() ? undefined : turno, dests },
  });
}

function mostra(n) {
  if (!partita) return;
  riprova = null;
  liberoDa = null;
  qui = null;
  $('btn-torna').hidden = true;
  cur = Math.max(0, Math.min(partita.mosse.length, n));
  const fen = cur ? partita.mosse[cur - 1].dopo : partita.fenIniziale;
  const ult = cur ? partita.mosse[cur - 1] : null;
  metti(fen, ult);
  // una sola freccia verde: dove era meglio muovere invece della mossa appena giocata
  const frecce = [];
  if (ult) {
    const g = partita.giudizi[cur - 1];
    const best = partita.val[cur - 1].migliore;
    if (best && !['migliore', 'geniale', 'forzata'].includes(g.classe))
      frecce.push({ orig: best.slice(0, 2), dest: best.slice(2, 4), brush: 'green' });
  }
  cg.setAutoShapes(frecce);
  mettiBollino(ult ? ult.to : null, ult ? CLASSI[partita.giudizi[cur - 1].classe] : null);
  aggiornaBarra(partita.val[cur]);
  analisiViva(fen);
  disegnaCommento();
  evidenziaMossa();
  disegnaCursoreGrafico();
}

// Bollino del giudizio nell'angolo in alto a destra della casa d'arrivo.
function mettiBollino(casa, c) {
  const b = $('bollino');
  if (!casa || !c) { b.hidden = true; return; }
  const f = casa.charCodeAt(0) - 97, r = +casa[1] - 1;
  const bianco = cg.state.orientation === 'white';
  const col = bianco ? f : 7 - f, riga = bianco ? 7 - r : r;
  b.style.left = `calc(${(col + 1) * 12.5}% - 3.8cqw)`;
  b.style.top = `calc(${riga * 12.5}% - 1.4cqw)`;
  b.style.background = c.colore;
  b.textContent = c.icona;
  b.title = c.nome;
  b.hidden = false;
}

// ── Stockfish dal vivo: ragiona sulla posizione mostrata e aggiorna barra e riga sotto ──
let fenViva = null;
const PROF_MIN_VIVA = 12;   // sotto questa profondità la valutazione salta troppo
function analisiViva(fen) {
  if (fen === fenViva) return;
  fenViva = fen;
  if (new Chess(fen).isGameOver()) { $('motore').textContent = 'Partita finita'; return; }
  $('motore').textContent = 'Stockfish ragiona…';
  motoreVivo.analizza(fen);
}
function valutazioneViva(v) {
  if (v.fen !== fenViva || v.profondita < PROF_MIN_VIVA) return;
  aggiornaBarra(v);
  const libero = (qui && radice(qui.v).riprova) || (liberoDa && !qui);
  if (libero && v.miglioreUci) cg.setAutoShapes([{ orig: v.miglioreUci.slice(0, 2), dest: v.miglioreUci.slice(2, 4), brush: 'blue' }]);
  let t = `Stockfish 19 · profondità ${v.profondita} · ${testoValutazione(v)}`;
  const best = !riprova && mossaDaUci(v.fen, v.miglioreUci);   // durante "Riprova" non svela la mossa
  if (best) t += ` · migliore: ${inParole(best)}`;
  $('motore').textContent = t;
}
const motoreVivo = new Motore({
  onValutazione: valutazioneViva,
  onStato: (s) => { if (s !== 'pronto') $('motore').textContent = s; },
});

function aggiornaBarra(v) {
  const quota = v.fine ? (v.fine === '1-0' ? 1 : v.fine === '0-1' ? 0 : 0.5) : (vantaggio(v) + 1) / 2;
  $('evalbar-bianco').style.height = (quota * 100).toFixed(1) + '%';
  const num = $('evalbar-num');
  num.textContent = testoVal(v);
  const biancoMeglio = quota >= 0.5;
  const biancoSotto = partita.colore === 'white';
  num.className = 'evalbar-num ' + (biancoMeglio === biancoSotto ? 'basso' : 'alto') + (biancoMeglio ? ' su-bianco' : ' su-nero');
}

function disegnaCommento(extra) {
  const el = $('commento');
  el.innerHTML = '';
  el.style.borderLeftColor = '';
  el.className = 'feedback';
  $('btn-riprova').hidden = true;
  $('btn-soluzione').hidden = true;
  if (!cur) {
    el.classList.add('info');
    el.innerHTML = '<strong>Posizione iniziale</strong><div class="nota">Usa le frecce ← → per scorrere la partita, oppure clicca una mossa.</div>';
    return;
  }
  const i = cur - 1;
  const m = partita.mosse[i];
  const g = partita.giudizi[i];
  scriviGiudizio(el, numeroMossa(i), m, g, partita.val[i], partita.val[i + 1], extra);
  notaRepertorio(el, i);
  if (m.colore === partita.colore[0] && MALE.has(g.classe) && partita.val[i].migliore) {
    $('btn-riprova').hidden = false;
  }
}

// Riga del repertorio sotto il giudizio di Stockfish
function notaRepertorio(el, i) {
  const r = partita.rep;
  if (!r) return;
  let testo = null, classe = 'ok';
  if (r.libro.has(i)) testo = `📖 Mossa giusta del repertorio. ${r.libro.get(i)}`;
  else if (r.indice === i && r.esito === 'deviazione') {
    testo = `📖 Fuori repertorio (${r.ap.nome}): qui dovevi giocare ${inParole(new Chess(partita.mosse[i].prima).move(r.attesa.san))}.`;
    if (r.attesa.nota) testo += ` ${r.attesa.nota}`;
    classe = 'no';
  } else if (r.indice === i && r.esito === 'avversario') testo = '📖 Qui l\'avversario esce dal repertorio: da ora conta solo Stockfish.';
  else if (r.indice === i && r.esito === 'fine') testo = '📖 La linea del repertorio è finita: da ora conta solo Stockfish.';
  if (!testo) return;
  const d = document.createElement('div');
  d.className = 'rep-nota ' + classe;
  d.textContent = testo;
  el.append(d);
}

// ───────────────────────── Repertorio: hai giocato l'apertura come l'hai studiata? ─────────────────────────
const scelteRep = () => JSON.parse(localStorage.getItem(CHIAVE_REP) || '{}');

function calcolaRepertorio() {
  const scelta = scelteRep()[partita.id];
  if (scelta === 'nessuna') return null;
  const ap = APERTURE.find((a) => a.id === scelta && a.colore === partita.colore);
  return ap ? confronta(ap, partita.mosse) : migliore(APERTURE, partita.colore, partita.mosse);
}

function disegnaRepertorio() {
  const box = $('repertorio');
  box.innerHTML = '';
  const r = partita.rep;
  const esito = document.createElement('div');
  esito.className = 'rep-esito';
  if (!r) {
    esito.textContent = 'Nessuna apertura del tuo repertorio riconosciuta in questa partita.';
  } else {
    const t = document.createElement('div');
    t.className = 'rep-titolo';
    t.textContent = '📖 ' + r.ap.nome;
    box.append(t);
    const n = r.seguite === 1 ? '1 mossa giusta' : `${r.seguite} mosse giuste`;
    const vai = (testo) => { const b = document.createElement('button'); b.className = 'rep-vai'; b.textContent = testo; b.addEventListener('click', () => mostra(r.indice + 1)); return b; };
    const mv = r.indice >= 0 ? inParole(mossaVerbose(r.indice)) : '';
    if (r.esito === 'deviazione') {
      esito.classList.add('no');
      esito.append(`✗ Alla mossa ${numeroMossa(r.indice)} hai giocato ${mv}, ma il repertorio diceva ${inParole(new Chess(partita.mosse[r.indice].prima).move(r.attesa.san))}.`);
      if (r.seguite) esito.append(` Prima avevi fatto ${n}.`);
      esito.append(' ', vai('Vedi la mossa'));
    } else {
      esito.classList.add('ok');
      esito.append(`✓ Hai giocato bene l'apertura: ${n}.`);
      if (r.esito === 'avversario') esito.append(` Alla mossa ${numeroMossa(r.indice)} l'avversario è uscito dal repertorio (${mv}): da lì conta solo Stockfish.`, ' ', vai('Vedi'));
      if (r.esito === 'fine') esito.append(` Hai finito la linea «${r.linea.nome}».`);
    }
  }
  box.append(esito);
  // scelta dell'apertura da usare per il confronto
  const lab = document.createElement('label');
  lab.className = 'rep-scelta';
  lab.textContent = 'Confronta con ';
  const sel = document.createElement('select');
  sel.innerHTML = '<option value="">automatico</option>';
  for (const a of APERTURE.filter((x) => x.colore === partita.colore)) sel.add(new Option(a.nome, a.id));
  sel.add(new Option('nessuna', 'nessuna'));
  sel.value = scelteRep()[partita.id] || '';
  sel.addEventListener('change', () => {
    const s = scelteRep();
    if (sel.value) s[partita.id] = sel.value; else delete s[partita.id];
    localStorage.setItem(CHIAVE_REP, JSON.stringify(s));
    partita.rep = calcolaRepertorio();
    disegnaRepertorio();
    disegnaMosse();
    if (qui) mostraVariante(qui.v, qui.pos); else mostra(cur);
  });
  lab.append(sel);
  box.append(lab);
}

// Riquadro: icona + "n. mossa: giudizio", valutazione prima → dopo, spiegazione.
function scriviGiudizio(el, numero, m, g, prima, dopo, extra) {
  const c = CLASSI[g.classe];
  el.style.borderLeftColor = c.colore;
  const t = document.createElement('strong');
  t.className = 'giudizio';
  t.innerHTML = `<span class="icona" style="background:${c.colore}">${c.icona}</span>`;
  t.append(`${numero} ${maiuscola(inParole(verbose(m)))}: ${c.nome.toLowerCase()}`);
  t.style.color = c.colore;
  el.append(t);
  const v = document.createElement('div');
  v.className = 'valutazione';
  v.style.background = c.colore;
  v.textContent = `${testoVal(prima)} → ${testoVal(dopo)}`;
  el.append(v);
  const righe = extra ? [extra] : spiega(m, g, prima, dopo);
  if (righe.length) {
    const ul = document.createElement('ul');
    ul.className = 'righe';
    for (const r of righe) { const li = document.createElement('li'); li.textContent = r; ul.append(li); }
    el.append(ul);
  }
}

const verbose = (m) => new Chess(m.prima).move({ from: m.from, to: m.to, promotion: m.promotion });

const numeroMossa = (i) => {
  const n = Math.floor((i + (partita.fenIniziale.split(' ')[1] === 'b' ? 1 : 0)) / 2) + +partita.fenIniziale.split(' ')[5];
  return partita.mosse[i].colore === 'w' ? `${n}.` : `${n}…`;
};
const mossaVerbose = (i) => {
  const m = partita.mosse[i];
  return new Chess(m.prima).move({ from: m.from, to: m.to, promotion: m.promotion });
};

// ───────────────────────── Riprova ─────────────────────────
function avviaRiprova() {
  const i = cur - 1;
  const m = partita.mosse[i];
  riprova = { i, tentativi: 0 };
  mettiBollino(null);
  const g = new Chess(m.prima);
  const dests = new Map();
  for (const x of g.moves({ verbose: true })) { if (!dests.has(x.from)) dests.set(x.from, []); dests.get(x.from).push(x.to); }
  cg.set({
    fen: m.prima,
    lastMove: i ? [partita.mosse[i - 1].from, partita.mosse[i - 1].to] : undefined,
    turnColor: m.colore === 'w' ? 'white' : 'black',
    check: g.inCheck(),
    movable: { color: m.colore === 'w' ? 'white' : 'black', dests },
  });
  cg.setAutoShapes([]);
  aggiornaBarra(partita.val[i]);
  analisiViva(m.prima);
  messaggioRiprova('info', 'Riprova', 'Trova la mossa migliore in questa posizione.');
  $('btn-soluzione').hidden = false;
}

// rimette la posizione della riprova (dopo una mossa sbagliata): tocca di nuovo a te
function rimettiRiprova(i) {
  const m = partita.mosse[i];
  const g = new Chess(m.prima);
  const dests = new Map();
  for (const x of g.moves({ verbose: true })) { if (!dests.has(x.from)) dests.set(x.from, []); dests.get(x.from).push(x.to); }
  const turno = m.colore === 'w' ? 'white' : 'black';
  cg.set({ fen: m.prima, lastMove: i ? [partita.mosse[i - 1].from, partita.mosse[i - 1].to] : undefined, turnColor: turno, check: g.inCheck(), movable: { color: turno, dests } });
}

function messaggioRiprova(tipo, titolo, testo, colore) {
  const el = $('commento');
  el.className = 'feedback ' + tipo;
  el.style.borderLeftColor = colore || '';
  el.innerHTML = '';
  if (riprova) el.append(boxErrore(riprova.i));
  const t = document.createElement('strong'); t.textContent = titolo; if (colore) t.style.color = colore; el.append(t);
  if (testo) { const n = document.createElement('div'); n.className = 'nota'; n.textContent = testo; el.append(n); }
  $('btn-riprova').hidden = true;
}

// Riquadro fisso "Nella partita hai giocato …" (resta visibile durante la riprova e dopo)
function boxErrore(i) {
  const g = partita.giudizi[i];
  const c = CLASSI[g.classe];
  const d = document.createElement('div');
  d.className = 'es-errore';
  d.style.borderLeftColor = c.colore;
  d.innerHTML = '<span class="et">Nella partita hai giocato</span><b></b><span class="cl"></span>';
  d.querySelector('b').textContent = inParole(mossaVerbose(i));
  d.querySelector('.cl').textContent = `${c.icona} ${c.nome} · perdevi il ${Math.round(g.persa)}% di probabilità di vincere`;
  return d;
}


// Dopo la risposta la riprova diventa una variante: muovi tu entrambi i colori,
// con la freccia azzurra di Stockfish in tempo reale. Le varianti nate così hanno v.riprova.
const radice = (v) => { while (v.padre) v = v.padre; return v; };
function liberaDaRiprova(esito, mossa) {
  const i = riprova.i;
  riprova = null;
  cur = i;                    // la variante parte dalla posizione prima del tuo errore
  $('btn-soluzione').hidden = true;
  if (mossa) {
    const m = mossa;
    const v = { id: ++idVar, padre: null, base: i, riprova: { i, esito },
      mosse: [{ san: m.san, from: m.from, to: m.to, promotion: m.promotion, colore: m.color, prima: m.before, dopo: m.after }] };
    varianti.push(v);
    disegnaMosse();
    mostraVariante(v, 1);
  } else {
    liberoDa = { i, esito };   // la prossima mossa sulla scacchiera apre la variante
    metti(partita.mosse[i].prima, i ? partita.mosse[i - 1] : null);
    fenViva = null;            // riparte Stockfish: ora può mostrare la freccia azzurra
    analisiViva(partita.mosse[i].prima);
  }
}
let liberoDa = null;

// ───────────────────────── Valutazioni dal vivo (varianti e riprova) ─────────────────────────
let motoreLive = null;
let catena = Promise.resolve();
const cacheVal = new Map(); // fen → Promise(valutazione)

function valutaLive(fen) {
  if (cacheVal.has(fen)) return cacheVal.get(fen);
  const fin = valutazioneFinale(fen);
  const p = fin ? Promise.resolve(fin) : catena.then(async () => {
    motoreLive ||= await new Lavoratore().avvia();
    return motoreLive.analizza(fen, 'go depth 16 movetime 1200');
  });
  catena = p.catch(() => {});
  cacheVal.set(fen, p);
  return p;
}

// ───────────────────────── Varianti: muovi tu, la partita non cambia ─────────────────────────
// Come su chess.com: tante varianti, anche dentro altre varianti.
// variante = { id, padre (variante o null = partita), base (mosse del padre prima della diramazione), mosse: [...] }
// qui = null (sei nella partita) oppure { v, pos } (sei nella variante v dopo pos mosse)
let varianti = [];
let qui = null;
let idVar = 0;
let tokenVar = 0;

const fenPartita = (n) => (n ? partita.mosse[n - 1].dopo : partita.fenIniziale);
const fenIn = (v, k) => (k ? v.mosse[k - 1].dopo : (v.padre ? fenIn(v.padre, v.base) : fenPartita(v.base)));
const figlie = (padre, base) => varianti.filter((x) => x.padre === padre && x.base === base);

function mossaScacchiera(from, to) {
  if (riprova) return mossaRiprova(from, to);
  const fen = qui ? fenIn(qui.v, qui.pos) : fenPartita(cur);
  let m;
  try { m = new Chess(fen).move({ from, to, promotion: 'q' }); } catch { m = null; }
  if (!m) return;
  const nuova = { san: m.san, from: m.from, to: m.to, promotion: m.promotion, colore: m.color, prima: m.before, dopo: m.after };
  const padre = qui ? qui.v : null;
  const base = qui ? qui.pos : cur;
  // 1) è la mossa che segue già nella linea in cui sei? vai avanti
  if (!qui && partita.mosse[cur]?.san === m.san) return mostra(cur + 1);
  if (qui && qui.v.mosse[qui.pos]?.san === m.san) return mostraVariante(qui.v, qui.pos + 1);
  // 2) c'è già una variante che parte da qui con questa mossa? entra in quella
  const esistente = figlie(padre, base).find((x) => x.mosse[0].san === m.san);
  if (esistente) return mostraVariante(esistente, 1);
  // 3) sei alla fine di una variante: la allunghi
  if (qui && qui.pos === qui.v.mosse.length) {
    qui.v.mosse.push(nuova);
    disegnaMosse();
    return mostraVariante(qui.v, qui.pos + 1);
  }
  // 4) altrimenti nasce una nuova variante
  const v = { id: ++idVar, padre, base, mosse: [nuova] };
  if (!qui && liberoDa && liberoDa.i === base) v.riprova = liberoDa;
  liberoDa = null;
  varianti.push(v);
  disegnaMosse();
  mostraVariante(v, 1);
}

function mostraVariante(v, k) {
  if (k <= 0) return v.padre ? mostraVariante(v.padre, v.base) : mostra(v.base);
  k = Math.min(k, v.mosse.length);
  qui = { v, pos: k };
  riprova = null;
  $('btn-torna').hidden = false;
  $('btn-riprova').hidden = true;
  $('btn-soluzione').hidden = true;
  const m = v.mosse[k - 1];
  metti(m.dopo, m);
  cg.setAutoShapes([]);
  mettiBollino(null);
  evidenziaMossa();
  analisiViva(m.dopo);
  const el = $('commento');
  el.className = 'feedback';
  el.style.borderLeftColor = '';
  el.innerHTML = '<div class="intestazione-var">🔀 Variante: stai provando mosse tue, la partita non cambia.</div><div class="nota">Stockfish valuta…</div>';
  if (radice(v).riprova) el.prepend(boxErrore(radice(v).riprova.i));
  aggiornaVariante(v, k, ++tokenVar);
}

// la mossa che viene prima della mossa k della variante v (per l'"occasione persa")
function mossaPrecedente(v, k) {
  if (k >= 2) return v.mosse[k - 2];
  if (v.padre) return v.base ? v.padre.mosse[v.base - 1] : null;
  return v.base ? partita.mosse[v.base - 1] : null;
}

// valuta la mossa k della variante e aggiorna barra, frecce, bollino, commento
async function aggiornaVariante(v, k, mio) {
  const m = v.mosse[k - 1];
  const prima = await valutaLive(m.prima);
  const dopo = await valutaLive(m.dopo);
  const prec = mossaPrecedente(v, k);
  const persaPrima = prec ? classifica(prec, await valutaLive(prec.prima), await valutaLive(prec.dopo)).persa : 0;
  if (mio !== tokenVar || qui?.v !== v || qui.pos !== k) return;
  const g = classifica(m, prima, dopo, persaPrima);
  m.classe = g.classe;
  const daRiprova = radice(v).riprova;
  const frecce = [];
  if (!daRiprova && prima.migliore && !['migliore', 'geniale', 'forzata'].includes(g.classe))
    frecce.push({ orig: prima.migliore.slice(0, 2), dest: prima.migliore.slice(2, 4), brush: 'green' });
  if (!daRiprova) cg.setAutoShapes(frecce);
  mettiBollino(m.to, CLASSI[g.classe]);
  aggiornaBarra(dopo);
  analisiViva(m.dopo);
  const el = $('commento');
  el.innerHTML = '<div class="intestazione-var">🔀 Variante: stai provando mosse tue, la partita non cambia.</div>';
  if (daRiprova) {
    el.prepend(boxErrore(daRiprova.i));
    el.querySelector('.intestazione-var').textContent = '🔀 Gioca da qui: muovi tu entrambi i colori. Freccia azzurra = mossa migliore di Stockfish (dal vivo). ◀ = indietro.';
  }
  scriviGiudizio(el, numeroDaFen(m.prima), m, g, prima, dopo);
  aggiornaIconaVariante(v, k - 1, g.classe);
}

const numeroDaFen = (fen) => { const p = fen.split(' '); return p[1] === 'w' ? `${p[5]}.` : `${p[5]}…`; };

// torna alla partita, nel punto da cui è partita la variante principale
function esciVariante() {
  if (!qui) return;
  let v = qui.v;
  while (v.padre) v = v.padre;
  mostra(v.base);
}

// cancella una variante e tutte quelle nate dentro di lei
function cancellaVariante(v) {
  const via = new Set([v]);
  let cambiato = true;
  while (cambiato) {
    cambiato = false;
    for (const x of varianti) if (x.padre && via.has(x.padre) && !via.has(x)) { via.add(x); cambiato = true; }
  }
  varianti = varianti.filter((x) => !via.has(x));
  const dentro = qui && via.has(qui.v);
  disegnaMosse();
  if (dentro) { if (v.padre) mostraVariante(v.padre, v.base); else mostra(v.base); }
}

async function mossaRiprova(from, to) {
  if (!riprova) return;
  const i = riprova.i;
  const m = partita.mosse[i];
  const g = new Chess(m.prima);
  let mia;
  try { mia = g.move({ from, to, promotion: 'q' }); } catch { mia = null; }
  if (!mia) return;
  const best = partita.val[i].migliore;
  const uci = mia.from + mia.to + (mia.promotion || '');
  if (uci === best) {
    lampo('verde');
    liberaDaRiprova('giusto', mia);
    return;
  }
  messaggioRiprova('info', maiuscola(inParole(mia)), 'Stockfish valuta…');
  const v = await valutaLive(mia.after);
  if (!riprova || riprova.i !== i) return;
  const wp = (x) => (m.colore === 'w' ? percentuale(numero(x)) : 100 - percentuale(numero(x)));
  const persa = Math.max(0, wp(partita.val[i]) - wp(v));
  if (persa < 2) {
    lampo('verde');
    liberaDaRiprova('giusto', mia);
  } else {
    lampo('giallo');
    riprova.tentativi++;
    const c = persa < 5 ? CLASSI.buona : persa < 10 ? CLASSI.imprecisione : persa < 20 ? CLASSI.errore : CLASSI.grave;
    if (riprova.tentativi >= 2) { mostraSoluzione(`${maiuscola(inParole(mia))}: ${c.nome.toLowerCase()}. `); return; }
    messaggioRiprova('errore', `${maiuscola(inParole(mia))}: ${c.nome.toLowerCase()} (${testoVal(v)})`, 'Non è ancora la migliore: hai ancora un tentativo.', c.colore);
    setTimeout(() => { if (riprova?.i === i) rimettiRiprova(i); }, 700);
  }
}

function mostraSoluzione(prima = '') {
  if (!riprova) return;
  const i = riprova.i;
  const best = partita.val[i].migliore;
  const mb = mossaDaUci(partita.mosse[i].prima, best);
  messaggioRiprova('errore', `${typeof prima === 'string' ? prima : ''}La migliore era: ${inParole(mb)}`, 'Ora gioca da qui: muovi tu entrambi i colori, la freccia azzurra è la mossa migliore di Stockfish.');
  liberaDaRiprova('soluzione', null);
  cg.setAutoShapes([{ orig: best.slice(0, 2), dest: best.slice(2, 4), brush: 'green' }]);
}

// ───────────────────────── Lista mosse, riepilogo, grafico ─────────────────────────
function disegnaMosse() {
  const ol = $('mosse');
  ol.innerHTML = '';
  const testa = document.createElement('li');
  testa.className = 'testa';
  const nomi = [partita.tag.White || 'Bianco', partita.tag.Black || 'Nero'];
  testa.innerHTML = `<span class="n"></span><span class="m"></span><span class="m"></span>`;
  testa.children[1].textContent = nomi[0] + (partita.colore === 'white' ? ' (tu)' : '');
  testa.children[2].textContent = nomi[1] + (partita.colore === 'black' ? ' (tu)' : '');
  ol.append(testa);
  const inizioNero = partita.fenIniziale.split(' ')[1] === 'b';
  const celle = inizioNero ? [null, ...partita.mosse.map((_, i) => i)] : partita.mosse.map((_, i) => i);
  for (let k = 0; k < celle.length; k += 2) {
    const li = document.createElement('li');
    const n = document.createElement('span'); n.className = 'n';
    n.textContent = Math.floor(k / 2) + +partita.fenIniziale.split(' ')[5] + '.';
    li.append(n);
    for (const i of [celle[k], celle[k + 1]]) {
      const s = document.createElement('span');
      s.className = 'm';
      if (i == null) { s.classList.add('vuota'); s.textContent = '…'; }
      else {
        const c = CLASSI[partita.giudizi[i].classe];
        const ic = document.createElement('span');
        ic.className = 'icona' + (['buona', 'ottima', 'teoria', 'forzata'].includes(partita.giudizi[i].classe) ? ' nascosta' : '');
        ic.style.background = c.colore;
        ic.textContent = c.icona;
        ic.title = c.nome;
        s.append(ic, document.createTextNode(inParole(mossaVerbose(i))));
        s.dataset.i = i;
        s.title = c.nome;
        if (partita.rep?.libro.has(i)) { s.classList.add('libro'); s.title += ' · mossa del repertorio'; }
        if (partita.rep?.esito === 'deviazione' && partita.rep.indice === i) { s.classList.add('fuori-libro'); s.title += ' · fuori dal repertorio'; }
        s.addEventListener('click', () => mostra(i + 1));
      }
      li.append(s);
    }
    ol.append(li);
  }
  // varianti nate dalla partita: sotto la riga della mossa che sostituiscono
  for (const v of varianti.filter((x) => !x.padre)) {
    const li = document.createElement('li');
    li.className = 'riga-var';
    li.append(boxVariante(v));
    const riga = ol.querySelector(`.m[data-i="${v.base}"]`)?.parentElement;
    // dopo la riga della mossa (e dopo le varianti già messe lì)
    let dopo = riga || ol.lastElementChild;
    while (dopo.nextElementSibling?.classList.contains('riga-var')) dopo = dopo.nextElementSibling;
    dopo.after(li);
  }
}

// Riquadro di una variante: le sue mosse, e dentro le varianti nate da lei.
function boxVariante(v) {
  const box = document.createElement('span');
  box.className = 'variante';
  let serveNumero = true;
  v.mosse.forEach((m, j) => {
    const s = document.createElement('span');
    s.className = 'mv';
    s.dataset.v = v.id;
    s.dataset.j = j;
    if (m.colore === 'w' || serveNumero) {
      const n = document.createElement('span'); n.className = 'nv'; n.textContent = numeroDaFen(m.prima); s.append(n);
    }
    serveNumero = false;
    const ic = document.createElement('span');
    ic.className = 'icona mini';
    if (m.classe) { ic.style.background = CLASSI[m.classe].colore; ic.textContent = CLASSI[m.classe].icona; ic.title = CLASSI[m.classe].nome; }
    else ic.classList.add('nascosta');
    s.append(ic, document.createTextNode(inParole(verbose(m))));
    s.addEventListener('click', (e) => { e.stopPropagation(); mostraVariante(v, j + 1); });
    box.append(s);
    // sotto-varianti che sostituiscono questa mossa (nate dopo j mosse della variante)
    for (const f of figlie(v, j)) { box.append(boxVariante(f)); serveNumero = true; }
  });
  const x = document.createElement('button');
  x.className = 'chiudi-var'; x.title = 'Cancella questa variante'; x.textContent = '✕';
  x.addEventListener('click', (e) => { e.stopPropagation(); cancellaVariante(v); });
  box.prepend(x);
  return box;
}

function aggiornaIconaVariante(v, j, classe) {
  const s = $('mosse').querySelector(`.mv[data-v="${v.id}"][data-j="${j}"] .icona`);
  if (!s) return;
  const c = CLASSI[classe];
  s.classList.remove('nascosta');
  s.style.background = c.colore; s.textContent = c.icona; s.title = c.nome;
}

// scorre solo l'elenco delle mosse, mai la pagina (sul telefono la scacchiera saltava via)
function inVista(s) {
  const ol = $('mosse'), a = s.getBoundingClientRect(), b = ol.getBoundingClientRect();
  if (a.top < b.top) ol.scrollTop -= b.top - a.top;
  else if (a.bottom > b.bottom) ol.scrollTop += a.bottom - b.bottom;
}
function evidenziaMossa() {
  for (const s of $('mosse').querySelectorAll('.m[data-i]')) {
    const on = !qui && +s.dataset.i === cur - 1;
    s.classList.toggle('corrente', on);
    if (on) inVista(s);
  }
  for (const s of $('mosse').querySelectorAll('.mv')) {
    const on = !!qui && +s.dataset.v === qui.v.id && +s.dataset.j === qui.pos - 1;
    s.classList.toggle('corrente', on);
    if (on) inVista(s);
  }
}

// Precisione come la calcola Lichess (il calcolo sta in rating.js, serve anche per il rating stimato).
const precisioneLichess = () => precisioni(partita.val, partita.mosse.map((m) => m.colore));

function disegnaRiepilogo() {
  const nomi = { w: partita.tag.White || 'Bianco', b: partita.tag.Black || 'Nero' };
  const prec = { w: [], b: [] };
  const conta = { w: {}, b: {} };
  partita.mosse.forEach((m, i) => {
    const g = partita.giudizi[i];
    if (g.classe !== 'teoria' && g.classe !== 'forzata') prec[m.colore].push(g.precisione);
    conta[m.colore][g.classe] = (conta[m.colore][g.classe] || 0) + 1;
  });
  tara();
  const prec2 = precisioneLichess();
  const io = partita.colore[0];
  $('giocatori').innerHTML = '';
  for (const c of ['w', 'b']) {
    const d = document.createElement('div');
    d.className = 'giocatore' + (c === io ? ' tu' : '');
    d.innerHTML = '<div class="nome"></div><div class="prec"></div><div class="etichetta">precisione</div><div class="rating"></div><div class="etichetta">ha giocato come un</div>';
    d.querySelector('.nome').textContent = (c === 'w' ? '♔ ' : '♚ ') + nomi[c] + (c === io ? ' (tu)' : '');
    d.querySelector('.prec').textContent = (prec2[c] ?? 100).toFixed(1);
    // rating stimato della partita, con accanto l'Elo vero su chess.com (se la partita lo riporta)
    const vero = +partita.tag[c === 'w' ? 'WhiteElo' : 'BlackElo'] || 0;
    const stima = ratingStimato(prec2[c] ?? 100);
    d.querySelector('.rating').textContent = stima;
    d.querySelector('.rating').title = `Stima da questa sola partita${vero ? ` · Elo vero: ${vero}` : ''}`;
    if (vero) d.querySelector('.rating').classList.add(stima > vero + 50 ? 'su' : stima < vero - 50 ? 'giu' : 'pari');
    if (vero) { const v = document.createElement('div'); v.className = 'vero'; v.textContent = `Elo vero ${vero}`; d.append(v); }
    $('giocatori').append(d);
  }
  const nota = $('rating-nota') || Object.assign(document.createElement('p'), { id: 'rating-nota', className: 'rating-nota' });
  const t = infoTaratura(), m = mediaRecente(20);
  nota.textContent = (m ? `Media delle tue ultime ${m.partite} partite: ${m.rating}. ` : '')
    + (t.partite >= 5 ? `Stima tarata su ${t.partite} tue partite analizzate.` : 'Stima generica: si tara da sola dopo le prime 5 partite analizzate.');
  $('giocatori').after(nota);
  const tab = $('conteggi');
  tab.innerHTML = '<tr><th></th><th>Bianco</th><th>Nero</th></tr>';
  for (const k of ORDINE_CLASSI) {
    const c = CLASSI[k];
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><span class="icona" style="background:${c.colore}">${c.icona}</span>${c.nome}</td>`;
    for (const col of ['w', 'b']) {
      const td = document.createElement('td');
      td.className = 'num' + (conta[col][k] ? '' : ' zero');
      td.textContent = conta[col][k] || 0;
      tr.append(td);
    }
    tab.append(tr);
  }
  // momenti chiave: errori, errori gravi e occasioni perse
  const ul = $('momenti');
  ul.innerHTML = '';
  partita.mosse.forEach((m, i) => {
    const g = partita.giudizi[i];
    if (!['errore', 'grave', 'persa'].includes(g.classe) ) return;
    const c = CLASSI[g.classe];
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.innerHTML = `<span class="icona" style="background:${c.colore}">${c.icona}</span>`;
    const chi = m.colore === io ? 'Tu' : 'Avversario';
    b.append(`${numeroMossa(i)} ${chi}: ${inParole(mossaVerbose(i))}`);
    b.addEventListener('click', () => mostra(i + 1));
    li.append(b);
    ul.append(li);
  });
  if (!ul.children.length) ul.innerHTML = '<li class="vuoto">Nessun errore grave: bella partita!</li>';
  disegnaGrafico();
}

function disegnaGrafico() {
  const svg = $('grafico');
  const n = partita.val.length - 1 || 1;
  const x = (i) => (i / n) * 300;
  const y = (v) => {
    const q = v.fine ? (v.fine === '1-0' ? 1 : v.fine === '0-1' ? 0 : 0.5) : (vantaggio(v) + 1) / 2;
    return 100 - q * 100;
  };
  let d = `M0,100 L0,${y(partita.val[0]).toFixed(1)}`;
  partita.val.forEach((v, i) => { d += ` L${x(i).toFixed(1)},${y(v).toFixed(1)}`; });
  d += ` L300,100 Z`;
  let punti = '';
  partita.mosse.forEach((m, i) => {
    const g = partita.giudizi[i];
    if (!['errore', 'grave', 'persa'].includes(g.classe)) return;
    punti += `<circle cx="${x(i + 1).toFixed(1)}" cy="${y(partita.val[i + 1]).toFixed(1)}" r="2.6" fill="${CLASSI[g.classe].colore}" stroke="#222" stroke-width=".6" vector-effect="non-scaling-stroke"/>`;
  });
  svg.innerHTML = `<rect width="300" height="100" fill="#3a3835"/><path d="${d}" fill="#e8e6e3"/>`
    + `<line x1="0" y1="50" x2="300" y2="50" stroke="#888" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`
    + punti + `<line id="cursore" y1="0" y2="100" stroke="#3692e7" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  svg.onclick = (e) => {
    const r = svg.getBoundingClientRect();
    mostra(Math.round(((e.clientX - r.left) / r.width) * n));
  };
}

function disegnaCursoreGrafico() {
  const c = document.getElementById('cursore');
  if (!c) return;
  const n = partita.val.length - 1 || 1;
  const xx = ((cur / n) * 300).toFixed(1);
  c.setAttribute('x1', xx); c.setAttribute('x2', xx);
}

// ───────────────────────── Salvataggio ─────────────────────────
const leggiSalvate = () => JSON.parse(localStorage.getItem(CHIAVE_SALVATE) || '[]');

function salva(p, pgn) {
  const elenco = leggiSalvate().filter((x) => x.id !== p.id);
  elenco.unshift({ id: p.id, pgn, colore: p.colore, val: p.val, titolo: titolo(p), data: p.tag.Date || '' });
  // se il browser è pieno, tolgo le partite più vecchie finché c'è posto
  for (let n = elenco.length; n > 0; n = Math.floor(n * 0.9)) {
    try { localStorage.setItem(CHIAVE_SALVATE, JSON.stringify(elenco.slice(0, n))); return; } catch { /* troppo grande */ }
  }
}

const titolo = (p) => `${p.tag.White || 'Bianco'} – ${p.tag.Black || 'Nero'}  ${p.tag.Result || ''}`;

function disegnaSalvate() {
  const ul = $('salvate');
  ul.innerHTML = '';
  const elenco = leggiSalvate();
  if (!elenco.length) { ul.innerHTML = '<li class="vuoto">Nessuna partita ancora.</li>'; return; }
  for (const s of elenco) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.className = 'apri';
    b.innerHTML = '<span><i class="cc-esito"></i> <span class="chi"></span></span><span class="data"></span>';
    // esito dal tuo punto di vista (vinta / persa / patta) e ora della partita
    const ris = (s.pgn.match(/\[Result "([^"]+)"/) || [])[1] || '';
    const tuo = s.colore === 'black' ? '0-1' : '1-0';
    const es = b.querySelector('.cc-esito');
    if (ris === '1/2-1/2') { es.className = 'cc-esito patta'; es.textContent = 'Patta'; }
    else if (ris === tuo) { es.className = 'cc-esito vinta'; es.textContent = 'Vinta'; }
    else if (ris === '1-0' || ris === '0-1') { es.className = 'cc-esito persa'; es.textContent = 'Persa'; }
    else es.remove();
    b.querySelector('.chi').textContent = s.titolo.replace(/\s+(1-0|0-1|1\/2-1\/2|\*)\s*$/, '');
    const giorno = (s.pgn.match(/\[UTCDate "([\d.]+)"\]/) || [])[1];
    const ora = (s.pgn.match(/\[UTCTime "([\d:]+)"\]/) || [])[1];
    let quando = s.data.replaceAll('.', '/');
    if (giorno && ora) {
      const d = new Date(giorno.replaceAll('.', '-') + 'T' + ora + 'Z');
      if (!isNaN(d)) quando = d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    }
    b.querySelector('.data').textContent = quando;
    b.addEventListener('click', () => apri(s.pgn, s.colore, s.val));
    const x = document.createElement('button');
    x.className = 'elimina'; x.title = 'Elimina'; x.textContent = '✕';
    x.addEventListener('click', () => {
      if (!confirm(`Eliminare l'analisi di questa partita?\n${s.titolo}`)) return;
      localStorage.setItem(CHIAVE_SALVATE, JSON.stringify(leggiSalvate().filter((y) => y.id !== s.id)));
      disegnaSalvate();
    });
    li.append(b, x);
    ul.append(li);
  }
}

// ───────────────────────── Avvio dell'analisi ─────────────────────────
function scegliColore(tag) {
  const u = $('utente').value.trim().toLowerCase();
  if (u && (tag.Black || '').toLowerCase() === u) return 'black';
  if (u && (tag.White || '').toLowerCase() === u) return 'white';
  return 'white';
}

function apri(pgn, colore, val) {
  const p = leggiPgn(pgn);
  p.id = p.tag.Link || `${p.tag.Date}|${p.tag.White}|${p.tag.Black}|${p.mosse.map((m) => m.san).join(' ')}`;
  p.colore = colore;
  p.val = val;
  p.giudizi = giudica(p, val);
  partita = p;
  p.rep = calcolaRepertorio();
  varianti = [];
  qui = null;
  cacheVal.clear();
  [p.fenIniziale, ...p.mosse.map((m) => m.dopo)].forEach((f, i) => cacheVal.set(f, Promise.resolve(val[i])));
  $('inserisci').hidden = true;
  $('revisione').hidden = false;
  $('btn-nuova').hidden = false;
  window.scrollTo(0, 0);   // la lista delle partite può essere lunga: si riparte dalla scacchiera
  const barra = $('evalbar');
  barra.classList.toggle('nero-sotto', colore === 'black');
  barra.classList.toggle('bianco-sotto', colore === 'white');
  cg.set({ orientation: colore });
  disegnaRiepilogo();
  disegnaRepertorio();
  disegnaMosse();
  mostra(0);
}

async function analizza() {
  const pgn = $('pgn').value;
  $('errore-pgn').textContent = '';
  let p;
  try { p = leggiPgn(pgn); } catch (e) { $('errore-pgn').textContent = e.message; return; }
  localStorage.setItem(CHIAVE_UTENTE, $('utente').value.trim());
  const colore = scegliColore(p.tag);
  $('btn-analizza').disabled = true;
  $('avanzamento').hidden = false;
  const val = await analizzaPartita(p, (fatti, tot) => {
    $('barra-av').style.width = (fatti / tot * 100).toFixed(0) + '%';
    $('testo-av').textContent = `Analisi: ${fatti} / ${tot} posizioni`;
  });
  $('btn-analizza').disabled = false;
  $('avanzamento').hidden = true;
  apri(pgn, colore, val);
  salva(partita, pgn);
}

// ───────────────────────── Partite da chess.com ─────────────────────────
// API pubblica di chess.com: elenco degli archivi mensili, poi le partite dei mesi più recenti.
const RISULTATO = { win: 'vinta', checkmated: 'persa (matto)', resigned: 'persa (abbandono)', timeout: 'persa (tempo)',
  abandoned: 'persa (abbandonata)', agreed: 'patta', repetition: 'patta', stalemate: 'patta (stallo)',
  insufficient: 'patta', '50move': 'patta', timevsinsufficient: 'patta' };
const RITMO = { bullet: '⚡ Bullet', blitz: '🔥 Blitz', rapid: '⏱ Rapid', daily: '☀ Giornaliera' };

// quante partite caricare: la scelta resta salvata (non è un progresso)
const CHIAVE_QUANTE = 'cc-quante';
$('cc-quante').value = ['5', '10', '25', '50'].includes(localStorage.getItem(CHIAVE_QUANTE)) ? localStorage.getItem(CHIAVE_QUANTE) : '10';
$('cc-quante').addEventListener('change', () => {
  localStorage.setItem(CHIAVE_QUANTE, $('cc-quante').value);
  if ($('cc-lista').children.length || $('btn-chesscom').disabled) caricaChesscom();   // lista già aperta: la rifaccio subito
});

let caricamento = 0;   // se ne parte uno nuovo, quello vecchio non scrive più la lista
async function caricaChesscom() {
  const mio = ++caricamento;
  const quante = +$('cc-quante').value || 10;
  const utente = $('utente').value.trim().toLowerCase();
  const err = $('errore-cc'), ul = $('cc-lista'), btn = $('btn-chesscom');
  err.textContent = '';
  if (!utente) { err.textContent = 'Scrivi prima il tuo nome utente.'; return; }
  localStorage.setItem(CHIAVE_UTENTE, $('utente').value.trim());
  btn.disabled = true; btn.textContent = 'Carico…';
  try {
    const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(utente)}/games/archives`);
    if (r.status === 404) throw new Error(`Utente «${utente}» non trovato su chess.com.`);
    if (!r.ok) throw new Error('chess.com non risponde, riprova tra poco.');
    const mesi = (await r.json()).archives || [];
    let partite = [];
    for (const url of mesi.slice(-12).reverse()) {   // al massimo l'ultimo anno
      const g = await fetch(url).then((x) => (x.ok ? x.json() : { games: [] }));
      partite.push(...(g.games || []).filter((p) => p.pgn && (p.rules || 'chess') === 'chess'));
      if (partite.length >= quante) break;
    }
    if (mio !== caricamento) return;
    partite.sort((a, b) => b.end_time - a.end_time);
    partite = partite.slice(0, quante);
    ul.innerHTML = '';
    if (!partite.length) { ul.innerHTML = '<li class="vuoto">Nessuna partita negli ultimi mesi.</li>'; return; }
    for (const p of partite) {
      const io = p.white.username.toLowerCase() === utente ? p.white : p.black;
      const lui = io === p.white ? p.black : p.white;
      const esito = RISULTATO[io.result] || io.result;
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.className = 'apri';
      b.innerHTML = '<span><i class="cc-esito"></i> <span class="cc-chi"></span></span><span class="data"></span>';
      const e = b.querySelector('.cc-esito');
      e.textContent = esito;
      e.className = 'cc-esito ' + (io.result === 'win' ? 'vinta' : esito.startsWith('patta') ? 'patta' : 'persa');
      b.querySelector('.cc-chi').textContent = `${io === p.white ? '⚪' : '⚫'} contro ${lui.username} (${lui.rating})`;
      b.querySelector('.data').textContent = `${RITMO[p.time_class] || ''} · ${new Date(p.end_time * 1000).toLocaleDateString('it-IT')}`;
      b.addEventListener('click', () => {
        if ($('btn-analizza').disabled) return;   // un'analisi è già in corso
        $('pgn').value = p.pgn;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        analizza();
      });
      li.append(b);
      ul.append(li);
    }
  } catch (e) {
    if (mio !== caricamento) return;
    err.textContent = e instanceof TypeError ? 'Connessione a chess.com non riuscita: controlla internet.' : e.message;
  } finally {
    if (mio === caricamento) { btn.disabled = false; btn.textContent = '⬇ Carica da chess.com'; }
  }
}

// ───────────────────────── Comandi ─────────────────────────
$('btn-chesscom').addEventListener('click', caricaChesscom);
$('btn-analizza').addEventListener('click', analizza);
$('btn-nuova').addEventListener('click', () => {
  partita = null;
  $('revisione').hidden = true;
  $('inserisci').hidden = false;
  $('btn-nuova').hidden = true;
  $('pgn').value = '';
  disegnaSalvate();
});
$('nav-inizio').addEventListener('click', () => mostra(0));
$('nav-indietro').addEventListener('click', indietro);
$('nav-avanti').addEventListener('click', avanti);
$('btn-torna').addEventListener('click', esciVariante);
$('nav-fine').addEventListener('click', () => mostra(Infinity));
$('nav-errore').addEventListener('click', prossimoErrore);
$('btn-riprova').addEventListener('click', avviaRiprova);
$('btn-soluzione').addEventListener('click', mostraSoluzione);

// ← e →: dentro una variante si muovono nella variante, altrimenti nella partita
function indietro() { if (qui) mostraVariante(qui.v, qui.pos - 1); else mostra(cur - 1); }
function avanti() { if (qui) mostraVariante(qui.v, qui.pos + 1); else mostra(cur + 1); }

function prossimoErrore() {
  if (!partita) return;
  const io = partita.colore[0];
  const n = partita.mosse.length;
  for (let k = 1; k <= n; k++) {
    const i = (cur - 1 + k) % n;
    if (partita.mosse[i].colore === io && MALE.has(partita.giudizi[i].classe)) { mostra(i + 1); return; }
  }
}

document.addEventListener('keydown', (e) => {
  if (!partita || e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === 'ArrowLeft') { e.preventDefault(); indietro(); }
  else if (k === 'ArrowRight') { e.preventDefault(); avanti(); }
  else if (k === 'Escape') esciVariante();
  else if (k === 'Home') { e.preventDefault(); mostra(0); }
  else if (k === 'End') { e.preventDefault(); mostra(Infinity); }
  else if (k.toLowerCase() === 'e') prossimoErrore();
});

$('utente').value = localStorage.getItem(CHIAVE_UTENTE) || '';
disegnaSalvate();

// Arrivi da "I miei errori": revisione.html?partita=<id>&mossa=<n> apre la partita in quel punto
{
  const q = new URLSearchParams(location.search);
  const s = q.get('partita') && leggiSalvate().find((x) => x.id === q.get('partita'));
  if (s) { apri(s.pgn, s.colore, s.val); mostra(+q.get('mossa') || 0); }
  // arrivi dall'allenamento blunder: un tasto per tornarci (nell'app sul telefono non c'è il tasto indietro)
  const torna = { punisci: ['punisci.html?riprendi', '← Torna a Punisci'], blunder: ['blunder.html', "← Torna all'allenamento blunder"], cavallo: ['blunder.html?solo=cavallo', '← Torna alle forchette'],
    inchiodatura: ['blunder.html?solo=inchiodatura', '← Torna alle inchiodature'] }[q.get('torna')];
  if (torna) {
    const a = document.createElement('a');
    [a.href, a.textContent] = torna;
    a.className = 'torna-blunder';
    document.body.append(a);
  }
}
