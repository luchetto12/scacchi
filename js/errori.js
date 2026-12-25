// Pagina "I miei errori": ti ripropone le posizioni in cui hai sbagliato nelle tue
// partite. Trovi la mossa migliore → l'esercizio torna più avanti; sbagli → torna domani.
import { aggiungiCatturati } from './catturati.js';
import { Chessground } from '../vendor/chessground.min.js';
import { Chess } from '../vendor/chess.js';
import { PENNELLI, sistemaClic, lampo } from './tema.js';
import { inParole, maiuscola } from './parole.js';
import { CLASSI, Lavoratore, valutazioneFinale, mossaDaUci } from './giudizi.js';
import {
  TIPI, aggiornaEsercizi, leggiEsercizi, leggiStato, salvaStato, registra, eliminaEsercizio, importante, peso, decisivi, TEMI, temiSalvati, temiDi,
  daFare, imparato, wp, GIORNO, LIV_IMPARATO,
} from './errori-dati.js';
import { cavallo } from './cavallo.js';
import { inchiodature } from './inchiodate.js';
import { inizia, avvia as avviaScan, pausa, controlla } from './auto-analisi.js';
import { Motore, vantaggio, testoValutazione } from './motore.js';

const $ = (id) => document.getElementById(id);
if ($('blunder-quante')) $('blunder-quante').textContent = localStorage.getItem('scacchi-blunder-v1:quante') || (globalThis.Leggera?.telefono ? '12' : '20');   // quante posizioni per allenamento (si sceglie nella pagina)
const LIMITE_PROVA = 'go depth 14 movetime 1200';
const TOLLERANZA = 4;   // probabilità persa (%) entro cui una mossa diversa conta come giusta

const cg = Chessground($('board'), {
  coordinates: true,
  animation: { duration: 180 },
  highlight: { lastMove: true, check: true },
  movable: { free: false, showDests: true, events: { after: (o, d) => provaMossa(o, d) } },
  premovable: { enabled: false },
  drawable: { enabled: true, brushes: PENNELLI },
});
sistemaClic(cg, $('board'));
aggiungiCatturati(cg, document.querySelector('.tavolo'));

let esercizi = {};
let stato = {};
let filtro = localStorage.getItem('scacchi-errori-v1:filtro') || 'tutti';
let es = null;          // esercizio in corso
let tentativi = 0;
let finito = false;     // risposto (giusto o soluzione vista)
let extra = false;      // "allenati comunque" (esercizi non in scadenza)
let libero = null;      // dopo la risposta: partita libera (Chess) dove muovi entrambi i colori
let motore = null;
const motorePronto = () => (motore ||= new Lavoratore().avvia());

// ───────────────────────── Com'è finita la partita ─────────────────────────
// Dal PGN salvato: risultato (1-0, 0-1, ½) e come è finita (tag "Termination" di chess.com).
const COME = [
  [/checkmate/i, 'per scacco matto'], [/resignation/i, 'per abbandono'],
  [/timeout vs insufficient|time vs insufficient/i, 'tempo scaduto ma materiale insufficiente'],
  [/on time|timeout/i, 'per tempo'], [/abandon/i, 'partita abbandonata'],
  [/stalemate/i, 'per stallo'], [/repetition/i, 'per ripetizione'], [/agreement/i, 'd\x27accordo'],
  [/insufficient/i, 'materiale insufficiente'], [/50/i, 'regola delle 50 mosse'],
];
function esitoPartita(e) {
  const pgnPartite = new Map((JSON.parse(localStorage.getItem('scacchi-revisione-v1:partite') || '[]')).map((s) => [s.id, s.pgn]));
  const pgn = pgnPartite.get(e.partita) || '';
  const ris = /\[Result "([^"]+)"\]/.exec(pgn)?.[1] || /(1-0|0-1|1\/2-1\/2)\s*$/.exec(e.titolo || '')?.[1];
  const fine = /\[Termination "([^"]+)"\]/.exec(pgn)?.[1] || '';
  const come = COME.find(([re]) => re.test(fine))?.[1];
  if (!ris || ris === '*') return { classe: '', testo: '' };
  if (ris === '1/2-1/2') return { classe: 'patta', testo: `🤝 Partita patta${come ? ' · ' + come : ''}` };
  const vinta = (ris === '1-0') === (e.colore === 'w');
  return vinta ? { classe: 'vinta', testo: `🏆 Partita vinta${come ? ' · ' + come : ''}` }
               : { classe: 'persa', testo: `❌ Partita persa${come ? ' · ' + come : ''}` };
}

// ───────────────────────── Coda ─────────────────────────
// «Solo quelli che fanno perdere»: acceso di partenza. Gli altri errori restano, ma nascosti.
let soloGravi = localStorage.getItem('scacchi-errori-v1:soloGravi') !== 'off';
let chiave = new Set();     // id degli errori che hanno deciso una partita persa
const base = () => { const t = Object.values(esercizi); return soloGravi ? t.filter((e) => importante(e) || chiave.has(e.id)) : t; };
let temi = {};             // id → 'fm,ps' (forchetta mancata, pezzo non difeso subito…) oppure ''
const haTema = (e, t) => (temi[e.id] || '').split(',').some((x) => x[0] === t);
const elenco = () => base().filter((e) => filtro === 'tutti'
  || (filtro.startsWith('tema:') ? haTema(e, filtro[5]) : filtro === 'decisivo' ? chiave.has(e.id) : e.tipo === filtro));

function coda() {
  const tutti = elenco();
  const scaduti = tutti.filter((e) => stato[e.id] && daFare(stato[e.id])).sort((a, b) => stato[a.id].scadenza - stato[b.id].scadenza);
  // i nuovi: prima gli errori che hanno deciso una partita, poi dal più pesante al più leggero
  const nuovi = tutti.filter((e) => !stato[e.id]).sort((a, b) => chiave.has(b.id) - chiave.has(a.id) || peso(b) - peso(a) || (b.data || '').localeCompare(a.data || ''));
  return [...scaduti, ...nuovi];
}

const saltati = new Set();   // esercizi saltati in questa sessione: tornano solo quando hai visto tutti gli altri
function prossimo() {
  let c = coda().filter((e) => e.id !== es?.id && !saltati.has(e.id));
  if (!c.length && saltati.size) { saltati.clear(); c = coda().filter((e) => e.id !== es?.id); }
  if (!c.length) c = coda();
  if (c.length) { extra = false; avvia(c[0]); return; }
  if (extra) {
    const altri = elenco().filter((e) => e.id !== es?.id);
    if (altri.length) { avvia(altri[Math.floor(Math.random() * altri.length)]); return; }
  }
  vuoto();
}

// ───────────────────────── Esercizio ─────────────────────────
function avvia(e) {
  es = e; tentativi = 0; finito = false; libero = null;
  const colore = e.colore === 'w' ? 'white' : 'black';
  cg.set({ orientation: colore });
  const barra = $('evalbar');
  barra.classList.toggle('nero-sotto', colore === 'black');
  barra.classList.toggle('bianco-sotto', colore === 'white');
  metti(e.fen);
  cg.setAutoShapes([]);
  const t = TIPI[e.tipo];
  const st = stato[e.id];
  $('es-info').innerHTML = `
    <div class="es-tipo"></div>
    <div class="es-titolo">Trova la mossa migliore</div>
    <div class="es-partita"></div>
    <div class="es-esito"></div>
    <div class="es-decisivo" hidden>⚠️ L’errore che ha deciso la partita</div>
    <div class="es-livello"></div>
    <div class="es-errore"></div>`;
  $('es-info').querySelector('.es-tipo').textContent = `${t.icona} ${t.nome} · ${CLASSI[e.classe].nome}`;
  $('es-info').querySelector('.es-partita').textContent = `${e.titolo}${e.data ? ' · ' + e.data.replaceAll('.', '/') : ''} · mossa ${e.numero.replace('...', '')}`;
  const esito = esitoPartita(e);
  const be = $('es-info').querySelector('.es-esito');
  be.className = 'es-esito ' + esito.classe;
  be.textContent = esito.testo;
  $('es-info').querySelector('.es-decisivo').hidden = !chiave.has(e.id);
  $('es-info').querySelector('.es-livello').textContent = !st ? '🆕 Esercizio nuovo'
    : imparato(st) ? `✅ Imparato · ripasso n° ${st.giusti + st.sbagli + 1}` : `🔁 Ripasso · livello ${st.liv} di ${LIV_IMPARATO}`;
  const giocata = new Chess(e.fen).move(e.giocata.san);
  const box = $('es-info').querySelector('.es-errore');
  box.innerHTML = `<span class="et">Nella partita hai giocato</span><b></b><span class="cl"></span>`;
  box.querySelector('b').textContent = inParole(giocata);
  box.querySelector('.cl').textContent = `${CLASSI[e.classe].icona} ${CLASSI[e.classe].nome} · perdevi il ${e.persa}% di probabilità di vincere`;
  box.style.borderLeftColor = CLASSI[e.classe].colore;
  scrivi('info', `Tocca a te (${e.colore === 'w' ? 'Bianco' : 'Nero'})`, [`Nella partita hai giocato ${inParole(giocata)}: trova una mossa migliore.`]);
  chiudiLibero();
  $('btn-soluzione').hidden = false;
  $('btn-prossimo').textContent = 'Salta →';
  disegnaStats();
}

function metti(fen, ult) {
  const g = new Chess(fen);
  const dests = new Map();
  for (const x of g.moves({ verbose: true })) { if (!dests.has(x.from)) dests.set(x.from, []); dests.get(x.from).push(x.to); }
  const turno = g.turn() === 'w' ? 'white' : 'black';
  cg.set({ fen, turnColor: turno, check: g.inCheck(), lastMove: ult, movable: { color: finito && !libero ? undefined : turno, dests } });
  analizzaBarra(fen);
}

// ───────────────────────── Barra di Stockfish ─────────────────────────
// Stockfish ragiona sulla posizione che vedi e aggiorna la barra man mano.
let fenBarra = null;
function analizzaBarra(fen) {
  if (fen === fenBarra) return;
  fenBarra = fen;
  const g = new Chess(fen);
  if (g.isCheckmate()) { aggiornaBarra({ fen, cp: null, matto: g.turn() === 'w' ? -1 : 1, profondita: 0 }); return; }
  if (g.isGameOver()) { aggiornaBarra({ fen, cp: 0, matto: null, profondita: 0 }); return; }
  $('motore').textContent = 'Stockfish ragiona…';
  motoreBarra.analizza(fen);
}
function aggiornaBarra(v) {
  if (v.fen !== fenBarra) return;
  const quota = (vantaggio(v) + 1) / 2;   // 0..1 per il Bianco
  $('evalbar-bianco').style.height = (quota * 100).toFixed(1) + '%';
  const num = $('evalbar-num');
  num.textContent = testoValutazione(v);
  const biancoMeglio = v.matto != null ? v.matto > 0 : v.cp >= 0;
  const biancoSotto = cg.state.orientation === 'white';
  num.className = 'evalbar-num ' + (biancoMeglio === biancoSotto ? 'basso' : 'alto') + (biancoMeglio ? ' su-bianco' : ' su-nero');
  let testo = v.profondita ? `Stockfish 19 · profondità ${v.profondita} · ${testoValutazione(v)}` : 'Partita finita';
  // gioco libero: freccia azzurra sulla mossa migliore, aggiornata mentre Stockfish ragiona
  if (libero && v.fen === libero.fen() && v.miglioreUci && v.profondita >= PROF_FRECCIA) {
    cg.setAutoShapes([{ orig: v.miglioreUci.slice(0, 2), dest: v.miglioreUci.slice(2, 4), brush: 'blue' }]);
    const best = mossaDaUci(v.fen, v.miglioreUci);
    if (best) testo += ` · migliore: ${inParole(best)}`;
  }
  $('motore').textContent = testo;
}
// ───────────────────────── Gioco libero dopo la risposta ─────────────────────────
// Dopo la risposta la posizione diventa una partita normale: muovi tu entrambi i colori
// e Stockfish ti mostra in tempo reale la mossa migliore (freccia azzurra).
const PROF_FRECCIA = 8;

function apriLibero(g, frecce = []) {
  libero = g;
  const ult = g.history({ verbose: true }).at(-1);
  metti(g.fen(), ult ? [ult.from, ult.to] : undefined);
  cg.setAutoShapes(frecce);   // la freccia verde resta finché arriva quella di Stockfish
  $('libero').hidden = false;
  $('libero-azioni').hidden = false;
  disegnaLibero();
}

function chiudiLibero() {
  libero = null;
  $('libero').hidden = true;
  $('libero-azioni').hidden = true;
}

function mossaLibera(da, a) {
  let m;
  try { m = libero.move({ from: da, to: a, promotion: 'q' }); } catch { m = null; }
  if (!m) { metti(libero.fen()); return; }
  cg.setAutoShapes([]);
  metti(libero.fen(), [m.from, m.to]);
  disegnaLibero();
}

function indietroLibero() {
  if (!libero || !libero.history().length) return;
  libero.undo();
  cg.setAutoShapes([]);
  const ult = libero.history({ verbose: true }).at(-1);
  metti(libero.fen(), ult ? [ult.from, ult.to] : undefined);
  disegnaLibero();
}

function ricominciaLibero() {
  if (!libero) return;
  while (libero.history().length) libero.undo();
  cg.setAutoShapes([freccia(es.migliore)]);
  metti(libero.fen());
  disegnaLibero();
}

function disegnaLibero() {
  const mosse = libero.history({ verbose: true });
  const ul = $('libero-mosse');
  ul.innerHTML = '';
  mosse.forEach((m, i) => {
    const li = document.createElement('li');
    li.textContent = inParole(m);
    li.className = m.color === es.colore ? 'tua' : 'sua';
    if (i === 0) li.title = 'La tua risposta all\x27esercizio';
    ul.append(li);
  });
  if (!mosse.length) ul.innerHTML = '<li class="vuota">Posizione dell\x27esercizio: muovi un pezzo.</li>';
  ul.scrollTop = ul.scrollHeight;
  const g = libero;
  $('libero-stato').textContent = g.isCheckmate() ? 'Scacco matto!' : g.isGameOver() ? 'Patta.'
    : `Tocca al ${g.turn() === 'w' ? 'Bianco' : 'Nero'}`;
  $('btn-lib-indietro').disabled = !mosse.length;
}

const motoreBarra = new Motore({
  onValutazione: aggiornaBarra,
  onStato: (s) => { if (s !== 'pronto') $('motore').textContent = s; },
});

function scrivi(classe, titolo, righe = []) {
  const f = $('feedback');
  f.className = 'feedback ' + classe;
  f.innerHTML = `<strong></strong>${righe.length ? '<ul class="righe">' + righe.map((r) => `<li>${r}</li>`).join('') + '</ul>' : ''}`;
  f.querySelector('strong').textContent = titolo;
}

async function provaMossa(da, a) {
  if (libero) { mossaLibera(da, a); return; }
  if (!es || finito) return;
  const e = es;
  const g = new Chess(e.fen);
  let m;
  try { m = g.move({ from: da, to: a, promotion: 'q' }); } catch { m = null; }
  if (!m) { metti(e.fen); return; }
  cg.set({ fen: g.fen(), movable: { color: undefined } });
  analizzaBarra(g.fen());
  const uci = m.from + m.to + (m.promotion || '');
  tentativi++;
  if (uci === e.migliore) { risolto(m, 0); return; }
  if (uci === e.giocata.from + e.giocata.to + (e.giocata.promotion || '')) {
    sbagliato(m, 'È la stessa mossa che hai giocato nella partita!');
    return;
  }
  scrivi('info', `${maiuscola(inParole(m))}…`, ['<span class="attesa">Stockfish controlla la mossa…</span>']);
  const v = valutazioneFinale(g.fen()) || (await (await motorePronto()).analizza(g.fen(), LIMITE_PROVA));
  if (es !== e) return;   // nel frattempo sei passato a un altro esercizio
  const persa = Math.max(0, wp(e.valPrima, e.colore) - wp(v, e.colore));
  if (persa < TOLLERANZA) risolto(m, persa);
  else if (persa < e.persa * 0.6) sbagliato(m, `Meglio della mossa della partita, ma perdi ancora il ${Math.round(persa)}%.`, true);
  else sbagliato(m, `Perdi il ${Math.round(persa)}% di probabilità di vincere.`);
}


function risolto(m, persa) {
  finito = true;
  lampo('verde');
  const esito = tentativi === 1 ? 'giusto' : 'quasi';
  const s = registra(stato, es.id, esito);
  salvaStato(stato);
  const prima = persa === 0 ? 'È proprio la mossa di Stockfish.' : 'Non è la prima scelta di Stockfish, ma va benissimo lo stesso.';
  const righe = [prima, ...spiegazione(es)];
  righe.push(quando(s, esito));
  scrivi('ok', `✓ ${maiuscola(inParole(m))}: giusto!${tentativi > 1 ? ' (al secondo tentativo)' : ''}`, righe);
  const g = new Chess(es.fen);
  g.move({ from: m.from, to: m.to, promotion: m.promotion });
  apriLibero(g, persa > 0 ? [freccia(es.migliore)] : []);
  fine();
}

function sbagliato(m, motivo, quasi = false) {
  const e = es;
  lampo('giallo');
  if (tentativi >= 2) { mostraSoluzione(`${maiuscola(inParole(m))}: no. ${motivo}`); return; }
  scrivi(quasi ? 'quasi' : 'errore', `${maiuscola(inParole(m))}: ${quasi ? 'meglio, ma non basta' : 'no'}`, [motivo, 'Hai ancora un tentativo.']);
  setTimeout(() => { if (es === e && !finito) metti(e.fen); }, 900);
}

function mostraSoluzione(titolo) {
  if (!es || finito) return;
  finito = true;
  const s = registra(stato, es.id, 'sbagliato');
  salvaStato(stato);
  const best = mossaDaUci(es.fen, es.migliore);
  apriLibero(new Chess(es.fen), [freccia(es.migliore)]);
  scrivi('errore', titolo || 'Soluzione', [`La mossa migliore era <b>${inParole(best)}</b> (freccia verde).`, ...spiegazione(es), quando(s, 'sbagliato')]);
  fine();
}

function fine() {
  $('btn-soluzione').hidden = true;
  $('btn-prossimo').textContent = 'Prossimo errore →';
  disegnaStats();
  disegnaTipi();
}

const freccia = (uci) => ({ orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush: 'green' });

function quando(s, esito) {
  if (esito !== 'giusto') return '🔁 Questo esercizio torna domani.';
  const g = Math.round((s.scadenza - Date.now()) / GIORNO);
  return imparato(s) ? `✅ Imparato! Lo rivedrai tra ${g} giorni.` : `Lo rivedrai ${g <= 1 ? 'domani' : `tra ${g} giorni`}.`;
}

// Perché la mossa della partita era sbagliata (a parole, senza notazione).
function spiegazione(e) {
  const righe = [];
  const lato = e.colore === 'w' ? 1 : -1;
  const best = mossaDaUci(e.fen, e.migliore);
  const giocata = new Chess(e.fen).move(e.giocata.san);
  const risposta = mossaDaUci(e.fenDopo, e.valDopo.migliore);
  const p = e.valPrima, d = e.valDopo;
  // temi tattici: cosa c'era nella mossa migliore (mancato) o nella risposta dell'avversario (subito)
  const NOMI = { p: 'il pedone', n: 'il cavallo', b: 'l’alfiere', r: 'la torre', q: 'la donna', k: 'il re' };
  for (const t of temiDi(e)) {
    try {
      const mancata = t.tipo === 'mancata';
      const h = new Chess(mancata ? e.fen : e.fenDopo);
      const u = mancata ? e.migliore : e.valDopo.migliore;
      const preso = t.tema === 'p' ? NOMI[h.get(t.dato)?.type] : null;   // va letto prima della presa
      h.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const pezzo = (c) => `${NOMI[h.get(c)?.type] || 'un pezzo'} in ${c}`;
      const chi = mancata ? `con ${inParole(best)}` : `dopo ${inParole(giocata)} l’avversario con ${inParole(risposta)}`;
      if (t.tema === 'f') righe.push(`🍴 Forchetta ${mancata ? 'mancata' : 'subita'}: ${chi} ${mancata ? 'attaccavi' : 'attaccava'} insieme ${t.dato.map(pezzo).join(', ').replace(/, ([^,]*)$/, ' e $1')}.`);
      else if (t.tema === 'i') righe.push(`📌 Inchiodatura ${mancata ? 'mancata' : 'subita'}: ${chi} ${mancata ? 'bloccavi' : 'bloccava'} ${pezzo(t.dato[0])}, che non può spostarsi senza lasciare ${pezzo(t.dato[1])}.`);
      else if (t.tema === 'p') righe.push(mancata
        ? `🎁 Pezzo gratis mancato: ${preso || 'un pezzo'} in ${t.dato} non era difeso, potevi prenderlo senza perdere niente.`
        : `🎁 Pezzo lasciato senza difesa: dopo ${inParole(giocata)} l’avversario prendeva gratis ${preso || 'un pezzo'} in ${t.dato}.`);
      else if (t.tema === 'm' && !mancata) righe.push(`♚ Matto in 1 lasciato: dopo ${inParole(giocata)} l’avversario aveva subito ${inParole(risposta)}.`);
      else if (t.tema === 'm') righe.push(`♚ Matto in 1 mancato: bastava ${inParole(best)}.`);
    } catch { /* niente riga in più */ }
  }
  if (p.matto != null && Math.sign(p.matto) === lato && !p.fine)
    righe.push(`C'era scacco matto in ${Math.abs(p.matto)} mosse, a partire da ${inParole(best)}.`);
  if (d.matto != null && Math.sign(d.matto) === -lato && !d.fine && risposta)
    righe.push(`Dopo ${inParole(giocata)} l'avversario aveva scacco matto in ${Math.abs(d.matto)}, a partire da ${inParole(risposta)}.`);
  else if (e.tipo === 'materiale' && risposta)
    righe.push(`Dopo ${inParole(giocata)} l'avversario poteva giocare ${inParole(risposta)} e vincere materiale.`);
  else if (risposta?.captured)
    righe.push(`Problema: dopo ${inParole(giocata)} l'avversario poteva giocare ${inParole(risposta)}.`);
  else if (risposta && e.tipo === 'posizione' && e.classe !== 'persa') {
    const io = d.matto != null ? Math.sign(d.matto) * lato * 1000 : lato * (d.cp ?? 0);   // valutazione dal tuo punto di vista
    righe.push(io > 50
      ? `Dopo ${inParole(giocata)} eri ancora avanti, ma l'avversario con ${inParole(risposta)} ti toglieva gran parte del vantaggio.`
      : io > -50
        ? `Dopo ${inParole(giocata)} l'avversario con ${inParole(risposta)} rimetteva la partita in pari.`
        : `Dopo ${inParole(giocata)} la mossa forte per l'avversario era ${inParole(risposta)}: la tua posizione peggiorava molto.`);
  }
  if (e.tipo === 'cattura') righe.push(`Con ${inParole(best)} guadagnavi materiale.`);
  if (e.classe === 'persa') righe.push(`L'avversario aveva appena sbagliato: con ${inParole(best)} approfittavi del suo errore, invece hai lasciato perdere l'occasione.`);
  if (e.rep) {
    const r = new Chess(e.fen).move(e.rep.san);
    righe.push(`📖 Il tuo repertorio (${e.rep.nome}) qui gioca ${inParole(r)}. ${e.rep.nota}`);
  }
  return righe;
}

function vuoto() {
  es = null;
  chiudiLibero();
  cg.set({ fen: '8/8/8/8/8/8/8/8 w - - 0 1', lastMove: undefined, check: false, movable: { color: undefined } });
  cg.setAutoShapes([]);
  // niente posizione: barra a metà e Stockfish fermo
  fenBarra = null;
  $('evalbar-bianco').style.height = '50%';
  $('evalbar-num').textContent = '';
  $('motore').textContent = '';
  $('btn-soluzione').hidden = true;
  const tot = elenco().length;
  $('es-info').innerHTML = '';
  const f = $('feedback');
  f.className = 'feedback fine vuoto-box';
  if (!base().length) {
    const lievi = Object.keys(esercizi).length;
    f.innerHTML = lievi ? `<strong>Nessun errore grave finora</strong><p>Per ora solo ${lievi} ${lievi === 1 ? 'errore leggero' : 'errori leggeri'}: per vederli togli la spunta «Solo quelli che fanno perdere».</p>`
      : '<strong>Nessun errore ancora</strong><p>Gli errori compaiono qui man mano che le tue partite di chess.com vengono analizzate. Nel riquadro «Analizza» vedi a che punto sono.</p>';
    $('btn-prossimo').hidden = true;
  } else {
    f.innerHTML = `<strong>🎉 Niente da ripassare per oggi${filtro !== 'tutti' ? ' in questo tipo' : ''}!</strong><p>Torna domani, oppure allenati lo stesso sugli altri ${tot} esercizi.</p>`;
    $('btn-prossimo').hidden = !tot;
    $('btn-prossimo').textContent = 'Allenati comunque →';
    extra = true;
  }
  $('btn-partita').hidden = true;
  $('btn-elimina').hidden = true;
  disegnaStats();
}

// ───────────────────────── Contatori e tipi ─────────────────────────
function disegnaStats() {
  const tutti = base();
  const oggi = tutti.filter((e) => stato[e.id] && daFare(stato[e.id])).length;
  const nuovi = tutti.filter((e) => !stato[e.id]).length;
  const imp = tutti.filter((e) => imparato(stato[e.id])).length;
  const attesa = tutti.length - oggi - nuovi - imp;   // già fatti, tornano più avanti
  $('stats').innerHTML = `<span title="Esercizi che oggi tocca rifare">Da ripassare <b>${oggi}</b></span><span title="Mai fatti">Nuovi <b>${nuovi}</b></span><span title="Già fatti: tornano nei prossimi giorni">In attesa <b>${attesa}</b></span><span>Imparati <b>${imp}</b></span><span>Totale <b>${tutti.length}</b></span>`;
  const conEs = !!es;
  // "Vedi nella partita" solo se la partita è ancora salvata (le più vecchie possono essere state tolte per spazio)
  $('btn-partita').hidden = !conEs || !(localStorage.getItem('scacchi-revisione-v1:partite') || '').includes(JSON.stringify(es.partita));
  $('btn-elimina').hidden = !conEs;
  if (conEs) $('btn-prossimo').hidden = false;
}

let attesaTemi = null;
function disegnaTipi() {
  chiave = decisivi(esercizi);
  // le forchette si riconoscono un po' alla volta (costa): la riga si aggiorna da sola quando ha finito
  const fo = temiSalvati(esercizi, 40);
  temi = fo.temi;
  clearTimeout(attesaTemi);
  if (fo.mancano) attesaTemi = setTimeout(disegnaTipi, 150);
  const tutti = base();
  const cb = $('solo-gravi');
  cb.checked = soloGravi;
  const totale = Object.keys(esercizi).length;
  $('solo-gravi-n').textContent = soloGravi ? `${tutti.length} su ${totale}` : `${totale} in tutto`;
  const box = $('tipi');
  box.innerHTML = '';
  // barra = quanti esercizi di quel tipo hai già fatto (verde = imparati, azzurro = fatti almeno una volta)
  const riga = (chiave, ico, nome, lista, desc) => {
    const n = lista.length;
    const fatti = lista.filter((e) => stato[e.id]).length;
    const imp = lista.filter((e) => imparato(stato[e.id])).length;
    const p = (x) => (n ? (x / n) * 100 : 0).toFixed(1);
    const b = document.createElement('button');
    b.className = 'tipo-riga' + (filtro === chiave ? ' attiva' : '');
    b.title = `${fatti} fatti su ${n} · ${imp} imparati`;
    b.innerHTML = `<span class="ico">${ico}</span><span class="nome"></span><span class="quanti"><b>${fatti}</b>/${n} fatti</span>
      <span class="barra"><i class="fatti" style="width:${p(fatti)}%"></i><i class="imparati" style="width:${p(imp)}%"></i></span><span class="desc"></span>`;
    b.querySelector('.nome').textContent = nome;
    const pct = tutti.length ? Math.round((n / tutti.length) * 100) : 0;
    b.querySelector('.desc').textContent = chiave === 'tutti' ? desc : `${desc} · ${pct}% dei tuoi errori`;
    b.addEventListener('click', () => {
      filtro = chiave;
      localStorage.setItem('scacchi-errori-v1:filtro', filtro);
      disegnaTipi();
      es = null;
      prossimo();
    });
    box.append(b);
  };
  riga('tutti', '♟', 'Tutti', tutti, 'tutti i tuoi errori');
  const dec = tutti.filter((e) => chiave.has(e.id));
  if (dec.length || filtro === 'decisivo') riga('decisivo', '⚠️', 'Hanno deciso la partita', dec, 'la mossa con cui hai buttato via una partita poi persa');
  Object.entries(TIPI)
    .map(([k, t]) => [k, t, tutti.filter((e) => e.tipo === k)])
    .sort((a, b) => b[2].length - a[2].length)
    .filter(([k, , l]) => l.length || filtro === k)   // i tipi senza errori non si mostrano
    .forEach(([k, t, l]) => riga(k, t.icona, t.nome, l, t.desc));
  // un tema che attraversa i tipi: le forchette che potevi fare tu o che hai lasciato fare
  const titolo = document.createElement('h3');
  titolo.textContent = 'Per tema tattico';
  let messo = false;
  for (const [k, t] of Object.entries(TEMI)) {
    const l = tutti.filter((e) => haTema(e, k));
    if (!l.length && filtro !== 'tema:' + k) continue;
    if (!messo) { box.append(titolo); messo = true; }
    riga('tema:' + k, t.icona, t.nome, l, t.desc);
  }
}

// ───────────────────────── Comandi ─────────────────────────
$('solo-gravi').addEventListener('change', (ev) => {
  soloGravi = ev.target.checked;
  localStorage.setItem('scacchi-errori-v1:soloGravi', soloGravi ? 'on' : 'off');
  disegnaTipi();
  es = null;
  prossimo();
});
$('btn-soluzione').addEventListener('click', () => mostraSoluzione());
$('btn-lib-indietro').addEventListener('click', indietroLibero);
$('btn-lib-ricomincia').addEventListener('click', ricominciaLibero);
$('btn-prossimo').addEventListener('click', () => {
  if (es && !finito) saltati.add(es.id);   // saltato: nessun cambio nel ripasso, torna più tardi
  prossimo();
});
$('btn-partita').addEventListener('click', () => {
  if (es) location.href = `revisione.html?partita=${encodeURIComponent(es.partita)}&mossa=${es.indice + 1}`;
});
$('btn-elimina').addEventListener('click', () => {
  if (!es || !confirm('Togliere questo esercizio? Non tornerà più.')) return;
  eliminaEsercizio(es.id);
  esercizi = leggiEsercizi();
  stato = leggiStato();
  disegnaTipi();
  prossimo();
});
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'h') mostraSoluzione();
  else if (k === 'arrowleft' && libero) { e.preventDefault(); indietroLibero(); }
  else if (k === 'n' || (k === 'enter' && !e.target.closest('button, a'))) $('btn-prossimo').click();
});

// ───────────────────────── Analisi automatica ─────────────────────────
// Riquadro a sinistra: stato dell'analisi e tasto ▶ Analizza / ⏸ Pausa / 🔄 Controlla
let azioneSync = null;
const avvisi = {
  aggiorna({ testo, tipo, attivo, restanti }) {
    $('sync-testo').textContent = testo;
    $('sync').className = 'sync ' + tipo;
    const btn = $('btn-sync');
    btn.hidden = restanti == null && tipo === 'lavoro';   // mentre scarica l'elenco
    if (tipo === 'nome') { btn.textContent = '👤 Scrivi il nome'; btn.title = ''; azioneSync = () => window.apriBenvenuto?.(); }
    else if (attivo) { btn.textContent = '⏸ Pausa'; btn.title = 'Ferma l\'analisi (puoi riprendere quando vuoi)'; azioneSync = pausa; }
    else if (restanti) { btn.textContent = '▶ Analizza'; btn.title = 'Analizza le partite che mancano, dalla più recente'; azioneSync = avviaScan; }
    else { btn.textContent = '🔄 Controlla'; btn.title = 'Cerca partite nuove su chess.com'; azioneSync = controlla; }
  },
  partitaFatta() {
    const prima = Object.keys(esercizi).length;
    esercizi = leggiEsercizi();
    disegnaTipi();
    disegnaStats();
    if (!es && Object.keys(esercizi).length > prima) prossimo();   // eri sulla schermata vuota: parte subito il primo esercizio
  },
};
$('btn-sync').addEventListener('click', () => azioneSync?.());

// ───────────────────────── Avvio ─────────────────────────
aggiornaEsercizi();
esercizi = leggiEsercizi();
stato = leggiStato();
if (filtro === 'forchetta') filtro = 'tema:f';
if (!['tutti', 'decisivo'].includes(filtro) && !TIPI[filtro] && !(filtro.startsWith('tema:') && TEMI[filtro[5]])) filtro = 'tutti';
// dalla home: errori.html?es=<id> parte da quell'esercizio e poi continua con tutti gli altri
const voluto = esercizi[new URLSearchParams(location.search).get('es')];
if (location.search) { filtro = 'tutti'; history.replaceState(null, '', location.pathname); }
disegnaTipi();
if (voluto) avvia(voluto); else prossimo();
inizia(avvisi).then(() => {
  if (!sessionStorage.getItem('prima-analisi')) return;   // arrivi dal benvenuto: si parte subito
  sessionStorage.removeItem('prima-analisi');
  avviaScan();
});
// quante forchette di cavallo e inchiodature hai subito: si contano con calma, a pagina già pronta
for (const [i, t] of [cavallo, inchiodature].entries()) {
  setTimeout(() => { $(`${t.id}-quante`).textContent = ` · ${t.subite(esercizi).length} subite per un tuo errore`; }, 600 + i * 400);
}
