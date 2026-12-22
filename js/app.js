import { aggiungiCatturati } from './catturati.js';
import { Chessground } from '../vendor/chessground.min.js';
import { PENNELLI, sistemaClic, lampo } from './tema.js';
import { Chess } from '../vendor/chess.js';
import { APERTURE } from './aperture/index.js';
import { Motore, Avversario, vantaggio, testoValutazione, centipedoni } from './motore.js';
import { inParole, maiuscola } from './parole.js';

const $ = (id) => document.getElementById(id);
const RITARDO_AVVERSARIO = 450;
const GIORNO = 86400000;
const INTERVALLI = [0, 0, 1, 3, 7, 16, 35, 90]; // giorni per livello (1..7)
const LIV_MAX = INTERVALLI.length - 1;
const chiaveFen = (fen) => fen.split(' ').slice(0, 4).join(' ');
const barra = $('evalbar');

// ───────────────────────── Apertura scelta ─────────────────────────
let apertura;          // oggetto da js/aperture/
let IO;                // 'white' | 'black': il colore che giochi tu
let IO_C;              // 'w' | 'b'
let linee = [];        // linee pronte (con le mosse calcolate)
let note = new Map();  // chiaveFen prima della mossa + mossa → spiegazione
let progressi = {};    // id linea → { liv, scadenza, volte, errori }
let CHIAVE;
const salva = () => localStorage.setItem(CHIAVE, JSON.stringify({ linee: progressi }));

function preparaLinee(ap) {
  note = new Map();
  return ap.linee.map((l) => {
    const san = l.mosse.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
    const g = new Chess();
    const passi = [];
    for (const s of san) {
      const fenPrima = g.fen();
      const n = g.moveNumber();
      const m = g.move(s);
      passi.push({ san: m.san, parole: inParole(m), from: m.from, to: m.to, colore: m.color, fenPrima });
      const etichetta = m.color === 'w' ? `${n}.${m.san}` : `${n}...${m.san}`;
      if (l.note?.[etichetta]) note.set(chiaveFen(fenPrima) + '|' + m.san, l.note[etichetta]);
    }
    return { ...l, id: l.mosse, passi };
  })
    // prima per sezione ("parte", nell'ordine del file), poi dalla più frequente alla meno
    // frequente (a parità resta l'ordine del file)
    .map((l, ordine, tutte) => ({ ...l, ordine, sezione: tutte.findIndex((x) => (x.parte || '') === (l.parte || '')) }))
    .sort((a, b) => a.sezione - b.sezione || b.peso - a.peso || a.ordine - b.ordine)
    .map((l, i) => ({ ...l, i }));
}

function caricaApertura(id) {
  apertura = APERTURE.find((a) => a.id === id) || APERTURE[0];
  localStorage.setItem('scacchi-aperture-v1:scelta', apertura.id);
  IO = apertura.colore;
  IO_C = IO === 'white' ? 'w' : 'b';
  linee = preparaLinee(apertura);
  CHIAVE = 'scacchi-aperture-v1:' + apertura.id;
  progressi = JSON.parse(localStorage.getItem(CHIAVE) || '{}').linee || {};
  linea = null;
  cg.set({ orientation: IO });
  barra.classList.toggle('nero-sotto', IO === 'black');
  barra.classList.toggle('bianco-sotto', IO === 'white');
  $('scelta-apertura').value = apertura.id;
  $('colore-apertura').textContent = `giochi col ${IO === 'black' ? 'Nero' : 'Bianco'}`;
  disegnaLista();
  avviaLinea(scegliProssima(null));
}

const stato = (l) => {
  const p = progressi[l.id];
  if (!p) return 'nuova';
  return p.scadenza <= Date.now() ? 'ripasso' : 'lv' + Math.min(p.liv, 6);
};

function aggiornaProgressi(l, errori) {
  const p = progressi[l.id] || { liv: 0, scadenza: 0, volte: 0, errori: 0 };
  p.volte++;
  p.errori += errori;
  p.liv = errori === 0 ? Math.min(p.liv + 1, LIV_MAX) : 1;
  p.scadenza = Date.now() + INTERVALLI[p.liv] * GIORNO;
  progressi[l.id] = p;
  salva();
}

// «Prossima linea»: si va in ordine, ciclicamente (dopo l'ultima si ricomincia dalla prima).
// All'avvio si riparte dalla linea dopo l'ultima giocata.
function scegliProssima(corrente) {
  if (!corrente) {
    const ultima = linee.findIndex((l) => l.id === localStorage.getItem(CHIAVE + ':ultima'));
    return ultima >= 0 ? linee[(ultima + 1) % linee.length] : linee[0];
  }
  // si resta nella stessa categoria: la sezione (es. "Trappole") se l'apertura è divisa in
  // sezioni, altrimenti il gruppo. Dopo l'ultima della categoria si ricomincia dalla prima.
  const stesse = linee.filter((l) => categoria(l) === categoria(corrente));
  return stesse[(stesse.indexOf(corrente) + 1) % stesse.length];
}
const categoria = (l) => l.parte || l.gruppo || '';
// «A caso»: una linea qualsiasi dell'apertura, diversa da quella di adesso.
function scegliACaso(corrente) {
  const altre = linee.filter((l) => l !== corrente);
  return altre.length ? altre[Math.floor(Math.random() * altre.length)] : corrente;
}
// ───────────────────────── Scacchiera ─────────────────────────
const gioco = new Chess();
const cg = Chessground($('board'), {
  orientation: 'white',
  coordinates: true,
  animation: { duration: 180 },
  highlight: { lastMove: true, check: true },
  movable: { free: false, color: undefined, showDests: true, events: { after: (o, d) => mossaUtente(o, d) } },
  premovable: { enabled: true, showDests: true },
  draggable: { showGhost: true },
  drawable: { enabled: true, brushes: PENNELLI },
});
sistemaClic(cg, $('board'));
aggiungiCatturati(cg, document.querySelector('.tavolo'));

let linea = null;     // linea in corso
let ply = 0;          // indice della prossima mossa nella linea
let errori = 0;       // errori in questa linea
let aiutiUsati = new Set();
let finita = false;
let timer = null;
let registrata = false; // il risultato della linea è già stato salvato
let modalita = 'ripasso'; // 'impara' per linee nuove

function destinazioni() {
  const d = new Map();
  if (finita || (gioco.turn() !== IO_C && !(partita && !autoAvv))) return d;
  for (const m of gioco.moves({ verbose: true })) {
    if (!d.has(m.from)) d.set(m.from, []);
    d.get(m.from).push(m.to);
  }
  return d;
}

function sincronizza(ultima) {
  const mioTurno = (gioco.turn() === IO_C || (partita && !autoAvv)) && !finita;
  // premove: mentre l'avversario sta per muovere da solo puoi già preparare la tua mossa;
  // viene giocata appena tocca a te (e giudicata come una mossa normale)
  const aspetto = !mioTurno && !finita && gioco.turn() !== IO_C && (partita ? autoAvv : !!linea && ply < linea.passi.length);
  if (!mioTurno && !aspetto) cg.cancelPremove();
  cg.set({
    fen: gioco.fen(),
    turnColor: gioco.turn() === 'w' ? 'white' : 'black',
    lastMove: ultima,
    check: gioco.inCheck(),
    movable: { color: mioTurno ? (gioco.turn() === 'w' ? 'white' : 'black') : aspetto ? IO : undefined, dests: destinazioni() },
  });
  motore.analizza(gioco.fen());
  if (mioTurno) queueMicrotask(() => cg.playPremove());
}

// ───────────────────────── Allenamento ─────────────────────────
function avviaLinea(l) {
  clearTimeout(timer);
  partita = null;
  aggiornaModo();
  localStorage.setItem(CHIAVE + ':ultima', l.id);
  registrata = false;
  tentativo++;
  linea = l;
  ply = 0;
  errori = 0;
  aiutiUsati = new Set();
  finita = false;
  modalita = progressi[l.id] ? 'ripasso' : 'impara';
  gioco.reset();
  cg.setAutoShapes([]);
  cg.cancelPremove();
  sincronizza(undefined);
  mostraInfoLinea();
  disegnaMosse();
  feedback(modalita === 'impara' ? 'info' : '',
    modalita === 'impara' ? 'Linea nuova' : 'Ripasso',
    modalita === 'impara'
      ? "Non l'hai mai studiata: se non sai la mossa premi «Mostra mossa» (H)."
      : 'Trova la mossa migliore del repertorio in ogni posizione.');
  evidenziaLista();
  prossimoPasso();
}

function prossimoPasso() {
  cg.setAutoShapes([]);
  if (ply >= linea.passi.length) return completaLinea();
  const p = linea.passi[ply];
  if (p.colore !== IO_C) {
    timer = setTimeout(() => {
      gioco.move(p.san);
      ply++;
      cg.move(p.from, p.to);
      sincronizza([p.from, p.to]);
      disegnaMosse();
      prossimoPasso();
    }, ply === 0 ? 300 : RITARDO_AVVERSARIO);
  } else {
    sincronizza(ply ? [linea.passi[ply - 1].from, linea.passi[ply - 1].to] : undefined);
  }
}

function mossaUtente(from, to) {
  if (partita) return mossaPartita(from, to);
  if (finita || !linea) return;
  const atteso = linea.passi[ply];
  let m;
  try { m = gioco.move({ from, to, promotion: 'q' }); } catch { m = null; }
  if (!m) { sincronizza(); return; }

  if (m.san === atteso.san) {
    tentativo++;
    ply++;
    const nota = note.get(chiaveFen(atteso.fenPrima) + '|' + m.san);
    const aiutata = aiutiUsati.has(ply - 1);
    lampo('verde');
    feedback('ok', aiutata ? `${maiuscola(atteso.parole)} — ora la sai` : `✓ ${maiuscola(atteso.parole)} — giusta!`, nota || '');
    sincronizza([from, to]);
    disegnaMosse();
    prossimoPasso();
  } else {
    const fenSbagliata = gioco.fen();
    gioco.undo();
    const prova = new Chess(gioco.fen());
    prova.move(atteso.san);
    errori++;
    aiutiUsati.add(ply);
    disegnaMosse();
    const titolo = maiuscola(inParole(m));
    lampo('giallo');
    feedback('errore', '✗ ' + titolo, 'Stockfish valuta…');
    giudicaErrore(fenSbagliata, prova.fen(), ++tentativo, titolo);
    cg.setAutoShapes([{ orig: from, dest: to, brush: 'red' }]);
    // lascia vedere la mossa sbagliata un attimo, poi torna indietro
    cg.set({ movable: { color: undefined } });
    timer = setTimeout(() => {
      cg.setAutoShapes([]);
      sincronizza(ply ? [linea.passi[ply - 1].from, linea.passi[ply - 1].to] : undefined);
    }, 650);
  }
}

// Dopo una mossa sbagliata: quanto è grave? Confronta la valutazione della tua
// mossa con quella della mossa del repertorio (dal tuo punto di vista).
let tentativo = 0;
// I gradi di giudizio: quanto perdi (in centipedoni) rispetto alla mossa del repertorio.
const GIUDIZI = [
  { max: 30,       testo: 'va bene, ma non è quella del repertorio', colore: '#629924' }, // verde: va bene anche questa
  { max: 100,      testo: 'imprecisa',       colore: '#c9a227' }, // giallo
  { max: 250,      testo: 'sbagliata',       colore: '#e07a2a' }, // arancione
  { max: Infinity, testo: 'errore grave',    colore: '#d23c3c' }, // rosso
];

async function giudicaErrore(fenSbagliata, fenGiusta, mio, titolo) {
  const sbagliata = await motore.valuta(fenSbagliata);
  const giusta = await motore.valuta(fenGiusta);
  if (mio !== tentativo || !sbagliata || !giusta) return; // nel frattempo è successo altro
  const lato = IO_C === 'w' ? 1 : -1;
  const perdita = lato * (centipedoni(giusta) - centipedoni(sbagliata));
  const g = GIUDIZI.find((x) => perdita <= x.max);
  const el = $('feedback');
  el.className = 'feedback';
  el.style.borderLeftColor = g.colore;
  el.innerHTML = '';
  const t = document.createElement('strong');
  t.style.color = g.colore;
  t.textContent = `${titolo}: ${g.testo}`;
  const v = document.createElement('div');
  v.className = 'valutazione';
  v.style.background = g.colore;
  v.textContent = `${testoValutazione(giusta)} → ${testoValutazione(sbagliata)}`;
  v.title = 'Valutazione con la mossa del repertorio → con la tua mossa';
  const n = document.createElement('div');
  n.className = 'nota';
  n.textContent = g.max === 30 ? 'Riprova con la mossa del repertorio (H = aiuto).'
    : `Così perdi circa ${(perdita / 100).toFixed(1).replace('.', ',')} pedoni di vantaggio. Riprova (H = aiuto).`;
  el.append(t, v, n);
}
function mostraFreccia(p, brush) {
  cg.setAutoShapes([{ orig: p.from, dest: p.to, brush }]);
}

function mostraMossa() {
  if (partita) return consiglioPartita();
  if (!linea || finita) return;
  tentativo++;
  const p = linea.passi[ply];
  if (!p || p.colore !== IO_C || gioco.turn() !== IO_C) return;
  if (!aiutiUsati.has(ply)) { aiutiUsati.add(ply); errori++; }
  clearTimeout(timer);
  sincronizza(ply ? [linea.passi[ply - 1].from, linea.passi[ply - 1].to] : undefined);
  mostraFreccia(p, 'green');
  const nota = note.get(chiaveFen(p.fenPrima) + '|' + p.san);
  feedback('info', `La mossa giusta è: ${p.parole}`, (nota ? nota + ' ' : '') + 'Giocala sulla scacchiera.');
  disegnaMosse();
}

// Torna alla tua mossa precedente (annulla la tua ultima mossa e la risposta dell'avversario).
function indietro() {
  if (partita) return indietroPartita();
  if (!linea) return;
  let j = ply - 1;
  while (j >= 0 && linea.passi[j].colore !== IO_C) j--;
  if (j < 0) return;
  clearTimeout(timer);
  tentativo++;
  while (ply > j) { gioco.undo(); ply--; }
  finita = false;
  cg.setAutoShapes([]);
  cg.cancelPremove();
  sincronizza(ply ? [linea.passi[ply - 1].from, linea.passi[ply - 1].to] : undefined);
  disegnaMosse();
  feedback('info', 'Indietro di una mossa', 'Rigioca la tua mossa.');
}

function completaLinea() {
  finita = true;
  sincronizza(linea.passi.length ? [linea.passi.at(-1).from, linea.passi.at(-1).to] : undefined);
  const primaVolta = modalita === 'impara';
  // una linea appena imparata si ripassa subito dopo (livello 1), anche senza errori;
  // se torni indietro e la rifinisci, il risultato non viene contato due volte
  if (registrata) {
    // già salvata
  } else if (primaVolta) {
    progressi[linea.id] = { liv: 1, scadenza: Date.now(), volte: 1, errori };
    salva();
  } else {
    aggiornaProgressi(linea, errori);
  }
  registrata = true;
  const p = progressi[linea.id];
  const quando = p.scadenza - Date.now() < GIORNO / 2 ? 'a breve' : ((g) => (g === 1 ? 'domani' : `tra ${g} giorni`))(Math.round((p.scadenza - Date.now()) / GIORNO));
  mostraInfoLinea();
  disegnaLista();
  // si passa da soli alla partita libera contro Stockfish
  giocaDaQui({
    titolo: errori === 0 ? '🎉 Linea completata senza errori!' : `Linea completata · ${errori} ${errori === 1 ? 'errore' : 'errori'}`,
    testo: (primaVolta ? 'Te la ripropongo a breve per fissarla.' : `Prossimo ripasso ${quando}.`)
      + ' Ora continua tu la partita contro Stockfish (Invio = prossima linea).',
  });
}

// ───────────────────────── Partita libera ─────────────────────────
// A fine linea si continua da soli la partita contro Stockfish indebolito.
// Dopo ogni tua mossa: giudizio (come per gli errori) e freccia azzurra sulla mossa migliore.
let partita = null;     // { mosse, intro, giudizio, attesa, stato }
let ultimaVal = null;   // ultima valutazione della barra (per il consiglio con H)
let idGiudizio = 0;     // per scartare i giudizi vecchi
const avversario = new Avversario();
const LIVELLI = { facile: 1, medio: 5, difficile: 10 };
// Avversario automatico (ON) oppure lo muovi tu seguendo la freccia rosa (OFF)
let autoAvv = localStorage.getItem('scacchi-aperture-v1:auto') !== 'off';
let frecciaMeglio = null; // blu: la tua mossa migliore
let frecciaAvv = null;    // gialla: la mossa migliore dell'avversario
const aggiornaFrecce = () => cg.setAutoShapes([frecciaMeglio, frecciaAvv].filter(Boolean));

// Tocca all'avversario: lo muove Stockfish oppure ti mostra la sua mossa migliore.
function turnoAvversario() {
  if (autoAvv) return rispostaAvversario();
  suggerisciAvversario();
}

// La freccia rosa segue il ragionamento della barra: si aggiorna a ogni
// profondità, quindi se Stockfish cambia idea la freccia cambia con lui.
let profAvv = 0; // profondità della freccia mostrata (non si torna a calcoli più corti)
function suggerisciAvversario() {
  tentativo++;
  frecciaAvv = null;
  profAvv = 0;
  aggiornaFrecce();
  partita.stato = 'Muovi tu l\'avversario: Stockfish cerca la sua mossa migliore…';
  mostraPartita();
  if (ultimaVal?.fen === gioco.fen()) frecciaDalRagionamento(ultimaVal);
}

function frecciaDalRagionamento(v) {
  if (!partita || autoAvv || finita || gioco.turn() === IO_C || v.fen !== gioco.fen() || !v.miglioreUci) return;
  if (v.profondita < profAvv) return;
  profAvv = v.profondita;
  const u = v.miglioreUci;
  const m = new Chess(v.fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  if (!m) return;
  frecciaAvv = { orig: m.from, dest: m.to, brush: 'yellow' };
  aggiornaFrecce();
  partita.stato = `Muovi tu l'avversario. Per ora Stockfish preferisce ${inParole(m)} (freccia rosa, profondità ${v.profondita}): se cambia idea la freccia si sposta. Puoi giocare la mossa che vuoi.`;
  mostraPartita();
}

function aggiornaAuto() {
  const b = $('btn-auto');
  b.textContent = autoAvv ? '🤖 ON · muove da solo' : '✋ OFF · lo muovi tu';
  b.classList.toggle('acceso', autoAvv);
  b.setAttribute('aria-pressed', String(autoAvv));
}

function cambiaAuto() {
  autoAvv = !autoAvv;
  localStorage.setItem('scacchi-aperture-v1:auto', autoAvv ? 'on' : 'off');
  aggiornaAuto();
  aggiornaModo();
  if (!partita || finita) return;
  frecciaAvv = null;
  aggiornaFrecce();
  sincronizza(ultimaMossa());
  if (gioco.turn() !== IO_C) turnoAvversario();
  else { tentativo++; partita.stato = 'Tocca a te.'; mostraPartita(); }
}

function giocaDaQui(intro = null) {
  if (!linea || partita) return;
  clearTimeout(timer);
  tentativo++;
  avversario.livello = LIVELLI[$('livello').value] ?? 5;
  partita = { mosse: [], intro, giudizio: null, attesa: false, stato: 'Tocca a te: gioca la mossa che vuoi.' };
  finita = false;
  aggiornaModo();
  cg.setAutoShapes([]);
  sincronizza(ultimaMossa());
  disegnaMosse();
  if (gioco.turn() === IO_C) mostraPartita();
  else turnoAvversario();
}

// Casella sotto la scacchiera: dice se stai facendo la pratica o la partita.
function aggiornaModo() {
  const el = $('modo');
  if (partita) {
    el.className = 'modo partita';
    el.textContent = autoAvv ? `♟ Partita contro Stockfish · ${$('livello').selectedOptions[0].text}` : '♟ Partita · muovi tu entrambi i lati';
  } else {
    el.className = 'modo pratica';
    el.textContent = '📖 Pratica apertura';
  }
}

function ultimaMossa() {
  const m = gioco.history({ verbose: true }).at(-1);
  return m ? [m.from, m.to] : undefined;
}

// Riquadro della partita: (introduzione) + giudizio della tua ultima mossa + stato.
function mostraPartita() {
  const el = $('feedback');
  el.className = 'feedback info';
  el.style.borderLeftColor = '';
  el.innerHTML = '';
  const add = (tag, cls, testo, colore) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (colore) e.style[cls === 'valutazione' ? 'background' : 'color'] = colore;
    e.textContent = testo;
    el.append(e);
  };
  if (partita.intro) {
    el.className = 'feedback fine';
    add('strong', '', partita.intro.titolo);
    add('div', 'nota', partita.intro.testo);
  }
  const g = partita.giudizio;
  if (g) {
    el.style.borderLeftColor = g.colore;
    add('strong', '', `${g.tua}: ${g.testo}`, g.colore);
    add('div', 'valutazione', `${g.prima} → ${g.dopo}`, g.colore);
    if (g.meglio) add('div', 'nota', `Meglio: ${g.meglio} (freccia azzurra)`);
  } else if (partita.attesa) {
    add('div', 'nota', 'Stockfish valuta la tua mossa…');
  }
  add('div', 'nota stato', partita.stato);
}

function mossaPartita(from, to) {
  const fenPrima = gioco.fen();
  let m;
  try { m = gioco.move({ from, to, promotion: 'q' }); } catch { m = null; }
  if (!m) { sincronizza(ultimaMossa()); return; }
  partita.mosse.push({ parole: inParole(m), colore: m.color, libera: true });
  partita.intro = null;
  frecciaAvv = null;
  if (m.color !== IO_C) {
    // hai mosso tu l'avversario (interruttore OFF): nessun giudizio, ora tocca a te
    tentativo++;
    aggiornaFrecce();
    sincronizza([from, to]);
    disegnaMosse();
    if (finepartita()) return;
    partita.stato = `Avversario: ${inParole(m)}. Tocca a te.`;
    mostraPartita();
    return;
  }
  partita.giudizio = null;
  partita.attesa = true;
  frecciaMeglio = null;
  aggiornaFrecce();
  sincronizza([from, to]);
  disegnaMosse();
  giudicaMossa(fenPrima, gioco.fen(), m, ++idGiudizio);
  if (!finepartita()) turnoAvversario();
}

// Confronta la tua mossa con la migliore di Stockfish nella posizione di prima.
async function giudicaMossa(fenPrima, fenDopo, mia, id) {
  const prima = await motore.valuta(fenPrima);   // valutazione e mossa migliore
  const dopo = await motore.valuta(fenDopo);     // valutazione dopo la tua mossa
  if (!partita || id !== idGiudizio || !prima || !dopo) return;
  const lato = IO_C === 'w' ? 1 : -1;
  const perdita = lato * (centipedoni(prima) - centipedoni(dopo));
  const u = prima.miglioreUci;
  const miglioreUguale = u && u.slice(0, 4) === mia.from + mia.to;
  const g = GIUDIZI.find((x) => perdita <= x.max);
  let meglio = null;
  if (u && !miglioreUguale) {
    const mb = new Chess(fenPrima).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    meglio = inParole(mb);
    frecciaMeglio = { orig: mb.from, dest: mb.to, brush: 'blue' };
    aggiornaFrecce();
  }
  partita.attesa = false;
  partita.giudizio = {
    tua: maiuscola(inParole(mia)),
    testo: miglioreUguale ? 'la migliore!' : g.testo,
    colore: g.colore,
    prima: testoValutazione(prima),
    dopo: testoValutazione(dopo),
    meglio,
  };
  if (!finita) mostraPartita();
}

async function rispostaAvversario() {
  const mio = ++tentativo;
  partita.stato = 'Stockfish pensa…';
  mostraPartita();
  const uci = await avversario.mossa(gioco.fen());
  if (!partita || mio !== tentativo || !uci) return;
  await new Promise((r) => setTimeout(r, 250));
  if (!partita || mio !== tentativo) return;
  const m = gioco.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  partita.mosse.push({ parole: inParole(m), colore: m.color, libera: true });
  sincronizza([m.from, m.to]);
  disegnaMosse();
  if (finepartita()) return;
  partita.stato = `Stockfish: ${inParole(m)}. Tocca a te.`;
  mostraPartita();
}

function finepartita() {
  if (!gioco.isGameOver()) return false;
  finita = true;
  sincronizza(ultimaMossa());
  if (gioco.isCheckmate()) {
    const vinto = gioco.turn() !== IO_C;
    feedback(vinto ? 'fine' : 'errore', vinto ? '🏆 Scacco matto: hai vinto!' : 'Scacco matto: hai perso', 'Premi Indietro per riprovare, o Invio per la prossima linea.');
  } else {
    feedback('info', '½ Patta', 'Premi Indietro per riprovare, o Invio per la prossima linea.');
  }
  return true;
}

// Indietro in partita: annulla la tua ultima mossa (e la risposta di Stockfish).
// Finite le mosse libere si torna anche dentro l'apertura: da lì giochi contro Stockfish.
function indietroPartita() {
  const tueInApertura = linea.passi.slice(0, ply).some((p) => p.colore === IO_C);
  if (!partita.mosse.length && !tueInApertura) return;
  tentativo++;
  idGiudizio++;
  let dentroApertura = false;
  while (partita.mosse.length || ply) {
    let colore;
    if (partita.mosse.length) colore = partita.mosse.pop().colore;
    else { colore = linea.passi[--ply].colore; dentroApertura = true; }
    gioco.undo();
    if (colore === IO_C) break;
  }
  finita = false;
  partita.intro = null;
  partita.giudizio = null;
  partita.attesa = false;
  frecciaMeglio = frecciaAvv = null;
  cg.setAutoShapes([]);
  sincronizza(ultimaMossa());
  disegnaMosse();
  if (gioco.turn() === IO_C) {
    partita.stato = dentroApertura ? 'Sei tornato dentro l\'apertura: gioca la mossa che vuoi, Stockfish risponde.' : 'Indietro di una mossa: tocca a te.';
    mostraPartita();
  }
  else turnoAvversario();
}

// H in partita: freccia verde sulla mossa migliore secondo Stockfish (quello della barra).
function consiglioPartita() {
  if (finita || gioco.turn() !== IO_C) return;
  const u = ultimaVal?.fen === gioco.fen() ? ultimaVal.miglioreUci : null;
  if (!u) { partita.stato = 'Stockfish sta ancora pensando, riprova tra un attimo.'; mostraPartita(); return; }
  cg.setAutoShapes([{ orig: u.slice(0, 2), dest: u.slice(2, 4), brush: 'green' }]);
  const m = new Chess(gioco.fen()).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  partita.stato = `Consiglio: ${inParole(m)} (freccia verde).`;
  mostraPartita();
}

// ───────────────────────── Interfaccia ─────────────────────────
function feedback(tipo, titolo, testo) {
  const el = $('feedback');
  el.className = 'feedback ' + tipo;
  el.style.borderLeftColor = '';
  el.innerHTML = '';
  const t = document.createElement('strong'); t.textContent = titolo; el.append(t);
  if (testo) { const n = document.createElement('div'); n.className = 'nota'; n.textContent = testo; el.append(n); }
}

function mostraInfoLinea() {
  $('linea-gruppo').textContent = linea.gruppo;
  $('linea-nome').textContent = linea.nome;
  const p = progressi[linea.id];
  $('linea-stato').textContent = !p ? 'Mai studiata'
    : `Livello ${p.liv}/${LIV_MAX} · giocata ${p.volte} ${p.volte === 1 ? 'volta' : 'volte'}`;
}

function disegnaMosse() {
  const ol = $('mosse');
  ol.innerHTML = '';
  const giocate = linea.passi.slice(0, ply).concat(partita ? partita.mosse : []);
  const testa = document.createElement('li');
  testa.className = 'testa';
  testa.innerHTML = IO === 'black'
    ? '<span class="n"></span><span class="m">Bianco</span><span class="m">Tu (Nero)</span>'
    : '<span class="n"></span><span class="m">Tu (Bianco)</span><span class="m">Nero</span>';
  ol.append(testa);
  for (let i = 0; i < giocate.length; i += 2) {
    const li = document.createElement('li');
    const n = document.createElement('span'); n.className = 'n'; n.textContent = i / 2 + 1 + '.';
    li.append(n);
    for (const j of [i, i + 1]) {
      const s = document.createElement('span');
      s.className = 'm';
      const p = giocate[j];
      if (!p) { s.classList.add('vuota'); s.textContent = '…'; }
      else {
        s.textContent = p.parole;
        if (p.libera) s.classList.add('libera');
        if (p.colore === IO_C) s.classList.add(p.libera ? 'tua' : aiutiUsati.has(j) ? 'aiutata' : 'tua');
      }
      li.append(s);
    }
    ol.append(li);
  }
  ol.scrollTop = ol.scrollHeight;
}

function disegnaLista() {
  const box = $('lista-linee');
  box.innerHTML = '';
  const h = document.createElement('h3'); h.textContent = 'Dalla più frequente alla meno frequente'; box.append(h);
  let parte = '';
  for (const l of linee) {
    if (l.parte && l.parte !== parte) {   // aperture divise in sezioni: un titolo per ognuna
      parte = l.parte;
      const t = document.createElement('h4'); t.className = 'parte'; t.textContent = parte; box.append(t);
    }
    const b = document.createElement('button');
    const st = stato(l);
    b.dataset.id = l.i;
    b.title = l.passi.map((p) => p.parole).join(' · ');
    const dot = document.createElement('span'); dot.className = 'pallino ' + st;
    const num = document.createElement('span'); num.className = 'num'; num.textContent = l.i + 1;
    const testo = document.createElement('span'); testo.className = 'testo';
    testo.textContent = l.nome;
    const gr = document.createElement('small'); gr.textContent = l.gruppo;
    testo.append(gr);
    b.append(num, dot, testo);
    b.addEventListener('click', () => avviaLinea(l));
    box.append(b);
  }
  evidenziaLista();
  disegnaStatistiche();
}

function evidenziaLista() {
  for (const b of $('lista-linee').querySelectorAll('button')) {
    b.classList.toggle('attiva', linea && +b.dataset.id === linea.i);
  }
}

function disegnaStatistiche() {
  const conta = { nuova: 0, ripasso: 0, imparate: 0 };
  for (const l of linee) {
    const s = stato(l);
    if (s === 'nuova') conta.nuova++;
    else if (s === 'ripasso') conta.ripasso++;
    else conta.imparate++;
  }
  $('stats').innerHTML =
    `<span>Nuove <b>${conta.nuova}</b></span><span>Da ripassare <b>${conta.ripasso}</b></span><span>Imparate <b>${conta.imparate}</b></span>`;
}

// ───────────────────────── Barra di valutazione ─────────────────────────

function aggiornaBarra(v) {
  if (v.fen !== gioco.fen()) return;
  ultimaVal = v;
  frecciaDalRagionamento(v);
  const quota = (vantaggio(v) + 1) / 2;           // 0..1 per il Bianco
  $('evalbar-bianco').style.height = (quota * 100).toFixed(1) + '%';
  const num = $('evalbar-num');
  num.textContent = testoValutazione(v);
  // il numero sta dalla parte di chi è in vantaggio
  const biancoMeglio = v.matto != null ? v.matto > 0 : v.cp >= 0;
  const biancoSotto = IO === 'white';
  num.className = 'evalbar-num ' + (biancoMeglio === biancoSotto ? 'basso' : 'alto') + (biancoMeglio ? ' su-bianco' : ' su-nero');
  $('motore').textContent = `Stockfish 19 · profondità ${v.profondita} · ${testoValutazione(v)}`;
}

const motore = new Motore({
  onValutazione: aggiornaBarra,
  onStato: (s) => { if (s !== 'pronto') $('motore').textContent = s; },
});

// ───────────────────────── Comandi ─────────────────────────
$('btn-mostra').addEventListener('click', mostraMossa);
$('btn-indietro').addEventListener('click', indietro);
$('livello').value = localStorage.getItem('scacchi-aperture-v1:livello') || 'medio';
$('livello').addEventListener('change', (e) => { localStorage.setItem('scacchi-aperture-v1:livello', e.target.value); avversario.livello = LIVELLI[e.target.value]; aggiornaModo(); });
$('btn-ricomincia').addEventListener('click', () => linea && avviaLinea(linea));
$('btn-auto').addEventListener('click', cambiaAuto);
aggiornaAuto();
$('btn-prossima').addEventListener('click', () => avviaLinea(scegliProssima(linea)));
$('btn-caso').addEventListener('click', () => avviaLinea(scegliACaso(linea)));
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'h') mostraMossa();
  else if (k === 'arrowleft' || k === 'backspace') { e.preventDefault(); indietro(); }
  else if (k === 'r') linea && avviaLinea(linea);
  else if (k === 'c') avviaLinea(scegliACaso(linea));
  else if (k === 'n' || (k === 'enter' && (finita || partita))) { e.preventDefault(); avviaLinea(scegliProssima(linea)); }
});

// ───────────────────────── Avvio ─────────────────────────
const scelta = $('scelta-apertura');
for (const a of APERTURE) {
  const o = document.createElement('option');
  o.value = a.id;
  o.textContent = `${a.nome} (${a.colore === 'black' ? 'Nero' : 'Bianco'})`;
  scelta.append(o);
}
scelta.addEventListener('change', () => { caricaApertura(scelta.value); scelta.blur(); });
// Collegamento dalla Sfida ("Ripassa →"): aperture.html?apertura=ID&linea=N apre subito quella linea
const par = new URLSearchParams(location.search);
caricaApertura(par.get('apertura') || localStorage.getItem('scacchi-aperture-v1:scelta'));
if (par.has('linea')) {
  const voluta = linee.find((l) => l.id === apertura.linee[+par.get('linea')]?.mosse);
  if (voluta) avviaLinea(voluta);
  history.replaceState(null, '', location.pathname);
}
