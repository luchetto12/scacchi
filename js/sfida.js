// Sfida: quiz sulle aperture. Ti viene data una linea a caso di tutto il repertorio
// (il nome è scritto in alto) e la devi giocare a memoria. 3 vite, niente aiuti:
// ogni linea senza errori allunga la serie 🔥. Record salvato nel browser.
import { aggiungiCatturati } from './catturati.js';
import { Chessground } from '../vendor/chessground.min.js';
import { PENNELLI, sistemaClic, lampo } from './tema.js';
import { Chess } from '../vendor/chess.js';
import { APERTURE } from './aperture/index.js';
import { inParole, maiuscola } from './parole.js';
import { suona } from './suoni.js';

const $ = (id) => document.getElementById(id);
const VITE = 3;
const RITARDO_AVVERSARIO = 450;
const CHIAVE_RECORD = 'scacchi-sfida-v1:record';     // { serie, punti, data }
const CHIAVE_SBAGLI = 'scacchi-sfida-v1:sbagli';     // id linea → quante volte l'hai sbagliata nel quiz
const CHIAVE_SOLO = 'scacchi-sfida-v1:solo-studiate';
const CHIAVE_CUORI = 'scacchi-sfida-v1:cuori';       // 'off' = senza vite (non finisce mai)
const leggi = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };

// ───────────────────────── Tutte le linee del repertorio ─────────────────────────
const LINEE = [];
for (const ap of APERTURE) {
  for (const l of ap.linee) {
    const san = l.mosse.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);
    const g = new Chess();
    const passi = [];
    for (const s of san) {
      const n = g.moveNumber();
      const m = g.move(s);
      const etichetta = m.color === 'w' ? `${n}.${m.san}` : `${n}...${m.san}`;
      passi.push({ san: m.san, parole: inParole(m), from: m.from, to: m.to, colore: m.color, nota: l.note?.[etichetta] || '' });
    }
    LINEE.push({ id: l.mosse, ap, gruppo: l.gruppo || '', nome: l.nome, peso: l.peso || 1, passi, io: ap.colore === 'white' ? 'w' : 'b' });
  }
}
const chiaveAp = (ap) => 'scacchi-aperture-v1:' + ap.id;
const studiata = (l) => !!(leggi(chiaveAp(l.ap), {}).linee || {})[l.id];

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

// ───────────────────────── Stato della partita ─────────────────────────
let inGioco = false;
let vite = VITE, serie = 0, serieMax = 0, punti = 0, fatte = 0;
let linea = null, ply = 0, erroriLinea = 0;
let giocate = new Set();      // linee già uscite in questa sfida
let sbagliate = [];           // linee sbagliate in questa sfida
let coda = [];                // linee sbagliate da rifare (tasto "Rifai gli errori")
let ripasso = false;          // sto rifacendo gli errori: niente vite
let conCuori = true;          // modalità scelta all'inizio
const aVite = () => conCuori && !ripasso;
let timer = null;
let record = leggi(CHIAVE_RECORD, { serie: 0, punti: 0, data: '' });

function sincronizza(ultima) {
  const mio = inGioco && linea && ply < linea.passi.length && gioco.turn() === linea.io;
  const dests = new Map();
  if (mio) for (const m of gioco.moves({ verbose: true })) { if (!dests.has(m.from)) dests.set(m.from, []); dests.get(m.from).push(m.to); }
  // premove: mentre l'avversario sta per muovere puoi già preparare la tua mossa
  const aspetto = !mio && inGioco && linea && ply < linea.passi.length;
  if (!mio && !aspetto) cg.cancelPremove();
  cg.set({
    fen: gioco.fen(),
    turnColor: gioco.turn() === 'w' ? 'white' : 'black',
    lastMove: ultima,
    check: gioco.inCheck(),
    movable: { color: mio ? (gioco.turn() === 'w' ? 'white' : 'black') : aspetto ? linea.ap.colore : undefined, dests },
  });
  if (mio) queueMicrotask(() => cg.playPremove());
}
const ultima = () => (ply ? [linea.passi[ply - 1].from, linea.passi[ply - 1].to] : undefined);

// ───────────────────────── Scelta della linea ─────────────────────────
// Del tutto a caso: prima un'apertura a caso (mai la stessa due volte di fila),
// poi una sua linea a caso. Nella stessa sfida le linee non si ripetono.
const aCaso = (v) => v[Math.floor(Math.random() * v.length)];
function pesca() {
  if (coda.length) return coda.shift();
  let base = $('solo-studiate').checked ? LINEE.filter(studiata) : LINEE;
  if (base.length < 3) base = LINEE;
  let pool = base.filter((l) => !giocate.has(l.id));
  if (!pool.length) { giocate.clear(); pool = base.filter((l) => l.id !== linea?.id); }
  let aperture = [...new Set(pool.map((l) => l.ap))];
  if (aperture.length > 1 && linea) aperture = aperture.filter((ap) => ap !== linea.ap);
  const ap = aCaso(aperture);
  return aCaso(pool.filter((l) => l.ap === ap));
}

function nuovaLinea() {
  clearTimeout(timer);
  linea = pesca();
  giocate.add(linea.id);
  ply = 0; erroriLinea = 0;
  gioco.reset();
  cg.setAutoShapes([]);
  cg.cancelPremove();
  cg.set({ orientation: linea.ap.colore });
  const t = $('quiz-titolo');
  t.className = 'quiz-titolo ' + (linea.ap.colore === 'white' ? 'bianco' : 'nero');
  void t.offsetWidth; t.classList.add('entra');
  $('qt-apertura').textContent = linea.ap.nome;
  $('qt-linea').textContent = `${linea.gruppo ? linea.gruppo + ' · ' : ''}${linea.nome} — giochi col ${linea.ap.colore === 'white' ? 'Bianco' : 'Nero'}`;
  messaggio('info', ripasso ? `🔁 Rifai gli errori · ${coda.length ? `ne mancano ${coda.length + 1}` : "ultimo"}` : `Linea ${fatte + 1}`, 'Gioca le tue mosse a memoria: l\'avversario risponde da solo.');
  sincronizza(undefined);
  disegnaMosse();
  if (ripasso) disegnaErrori();
  prossimoPasso();
}

function prossimoPasso() {
  if (ply >= linea.passi.length) return lineaFinita();
  const p = linea.passi[ply];
  if (p.colore === linea.io) { sincronizza(ultima()); return; }
  // mossa dell'avversario
  sincronizza(ultima());
  timer = setTimeout(() => {
    gioco.move(p.san);
    ply++;
    sincronizza(ultima());
    disegnaMosse();
    prossimoPasso();
  }, RITARDO_AVVERSARIO);
}

function mossaUtente(from, to) {
  if (!inGioco || !linea) return;
  const atteso = linea.passi[ply];
  let m;
  try { m = gioco.move({ from, to, promotion: 'q' }); } catch { m = null; }
  if (!m) { sincronizza(ultima()); return; }
  if (m.san === atteso.san) {
    ply++;
    punti += 10;
    lampo('verde');
    messaggio('ok', `✓ ${maiuscola(atteso.parole)}`, atteso.nota);
    disegnaHud();
    sincronizza([from, to]);
    disegnaMosse();
    prossimoPasso();
    return;
  }
  // sbagliata: una vita in meno, ti mostro quella giusta e la linea va avanti
  gioco.undo();
  if (aVite()) vite--;
  erroriLinea++;
  if (serie) { serie = 0; }
  lampo('giallo');
  suona('errore');
  segnaSbaglio();
  disegnaHud(true);
  cg.set({ movable: { color: undefined } });
  cg.setAutoShapes([{ orig: from, dest: to, brush: 'red' }]);
  messaggio('errore', `✗ ${maiuscola(inParole(m))}: no`, `La mossa giusta era <b>${atteso.parole}</b>.${atteso.nota ? ' ' + atteso.nota : ''}`);
  timer = setTimeout(() => {
    sincronizza(ultima());
    cg.set({ movable: { color: undefined } });
    cg.setAutoShapes([{ orig: atteso.from, dest: atteso.to, brush: 'green' }]);
    timer = setTimeout(() => {
      if (aVite() && vite <= 0) return finePartita();
      cg.setAutoShapes([]);
      gioco.move(atteso.san);
      ply++;
      aiutate.add(ply - 1);
      sincronizza(ultima());
      disegnaMosse();
      prossimoPasso();
    }, 1500);
  }, 600);
}
let aiutate = new Set();   // mosse che ho giocato io al posto tuo (in giallo nell'elenco)

// una linea sbagliata nel quiz torna "da ripassare" nella pagina Aperture (se l'avevi già studiata)
function segnaSbaglio() {
  if (erroriLinea > 1) return;
  if (!sbagliate.includes(linea)) sbagliate.push(linea);
  disegnaErrori();
  const s = leggi(CHIAVE_SBAGLI, {});
  s[linea.id] = (s[linea.id] || 0) + 1;
  localStorage.setItem(CHIAVE_SBAGLI, JSON.stringify(s));
  const dati = leggi(chiaveAp(linea.ap), {});
  const p = dati.linee?.[linea.id];
  if (p) {
    p.liv = 1; p.scadenza = Date.now(); p.errori = (p.errori || 0) + 1;
    localStorage.setItem(chiaveAp(linea.ap), JSON.stringify(dati));
  }
}

function lineaFinita() {
  fatte++;
  sincronizza(ultima());
  if (!erroriLinea) {
    serie++;
    serieMax = Math.max(serieMax, serie);
    const bonus = 20 + 10 * serie;
    punti += bonus;
    const s = leggi(CHIAVE_SBAGLI, {});
    if (s[linea.id]) { s[linea.id]--; localStorage.setItem(CHIAVE_SBAGLI, JSON.stringify(s)); }
    const festa = [3, 5, 10].includes(serie) || (serie > 10 && serie % 5 === 0);
    suona(festa ? 'festa' : 'giusto');
    messaggio('fine', festa ? `🔥 ${serie} di fila!` : '✓ Linea perfetta!', `+${bonus} punti di bonus. Avanti la prossima…`);
    disegnaHud(false, true);
    if (ripasso) { sbagliate = sbagliate.filter((l) => l !== linea); disegnaErrori(); }   // errore sistemato: esce dall'elenco
  } else {
    messaggio('', 'Linea finita', 'Con qualche errore: la serie riparte da zero. Avanti la prossima…');
    disegnaHud();
  }
  aiutate = new Set();
  if (ripasso && !coda.length) return timer = setTimeout(fineRipasso, 1400);
  timer = setTimeout(nuovaLinea, 1400);
}

// "Rifai gli errori": rigiochi di fila le linee sbagliate. Quelle fatte bene escono dall'elenco.
function rifaiErrori() {
  if (!sbagliate.length) return;
  clearTimeout(timer);
  coda = [...sbagliate];
  ripasso = true;
  inGioco = true;
  aiutate = new Set();
  $('fine').hidden = true;
  $('feedback').hidden = false;
  mostraComandi();
  disegnaHud();
  disegnaErrori();
  nuovaLinea();
}

function fineRipasso() {
  ripasso = false;
  disegnaErrori();
  if (conCuori) {   // la sfida con le vite era già finita: si torna al riepilogo
    inGioco = false;
    cg.set({ movable: { color: undefined } });
    messaggio(sbagliate.length ? '' : 'fine', sbagliate.length ? `Ripasso finito: ne restano ${sbagliate.length}` : '✅ Errori sistemati tutti!', sbagliate.length ? 'Puoi rifarle ancora con il tasto qui sotto.' : 'Pronto per un\'altra sfida?');
    mostraComandi();
    disegnaHud();
    return;
  }
  disegnaHud();
  nuovaLinea();   // senza vite si riparte con le linee a caso
}

function mostraComandi() {
  $('btn-inizia').hidden = inGioco;
  $('btn-smetti').hidden = !inGioco;
  for (const id of ['solo-studiate', 'con-cuori']) $(id).closest('label').hidden = inGioco;
}

// ───────────────────────── Inizio e fine ─────────────────────────
function inizia() {
  clearTimeout(timer);
  inGioco = true;
  conCuori = $('con-cuori').checked;
  vite = VITE; serie = 0; serieMax = 0; punti = 0; fatte = 0;
  giocate = new Set(); sbagliate = []; coda = []; ripasso = false; aiutate = new Set(); linea = null;
  $('fine').hidden = true;
  $('feedback').hidden = false;
  mostraComandi();
  disegnaHud();
  disegnaErrori();
  nuovaLinea();
}

function finePartita() {
  clearTimeout(timer);
  inGioco = false;
  const finiteVite = conCuori && !ripasso && vite <= 0;
  ripasso = false; coda = [];
  if (!finiteVite) cg.setAutoShapes([]);   // a vite finite resta la freccia verde della mossa giusta
  cg.set({ movable: { color: undefined } });
  const nuovoRecord = serieMax > 0 && (serieMax > record.serie || (serieMax === record.serie && punti > record.punti));
  if (nuovoRecord) {
    record = { serie: serieMax, punti, data: new Date().toISOString() };
    localStorage.setItem(CHIAVE_RECORD, JSON.stringify(record));
    suona('festa');
  }
  const box = $('fine');
  box.hidden = false;
  box.innerHTML = `<h2>${finiteVite ? '💔 Vite finite!' : 'Sfida finita'}</h2>
    <div class="numeri"><span>Serie migliore<b>🔥 ${serieMax}</b></span><span>Punti<b>${punti}</b></span><span>Linee giocate<b>${fatte}</b></span></div>
    ${nuovoRecord ? '<div class="nuovo-record">🏆 Nuovo record!</div>' : `<div class="sotto">Il tuo record: 🔥 ${record.serie} · ${record.punti} punti</div>`}`;
  $('feedback').hidden = !finiteVite;   // a vite finite resta scritto qual era la mossa giusta
  $('btn-inizia').textContent = '↻ Gioca ancora';
  mostraComandi();
  disegnaHud();
  disegnaErrori();
  disegnaStats();
}

// ───────────────────────── Disegno ─────────────────────────
function messaggio(tipo, titolo, testo = '') {
  const el = $('feedback');
  el.className = 'feedback ' + tipo;
  el.innerHTML = '<strong></strong><div class="nota"></div>';
  el.querySelector('strong').textContent = titolo;
  el.querySelector('.nota').innerHTML = testo;   // testo scritto da noi (note del repertorio)
}

function disegnaHud(colpo = false, salto = false) {
  const c = $('cuori');
  c.innerHTML = '';
  c.classList.toggle('infinito', !aVite());
  if (!aVite()) c.textContent = '∞';
  else for (let i = 0; i < VITE; i++) {
    const s = document.createElement('span');
    s.textContent = '❤️';
    if (i >= vite) s.className = 'perso' + (colpo && i === vite ? ' colpo' : '');
    c.append(s);
  }
  const s = $('serie');
  s.className = 'serie' + (serie >= 10 ? ' s10' : serie >= 5 ? ' s5' : serie >= 3 ? ' s3' : serie >= 1 ? ' s1' : '');
  if (salto) { void s.offsetWidth; s.classList.add('salta'); }
  $('serie-num').textContent = serie;
  $('punti').textContent = punti;
}

// Sotto i comandi: tasto "Rifai gli errori" e, in riga, tutte le linee sbagliate in questa sfida.
function disegnaErrori() {
  const box = $('errori-box');
  box.hidden = !sbagliate.length;
  const btn = $('btn-rifai');
  btn.textContent = ripasso ? `🔁 Sto rifacendo gli errori… (${sbagliate.length})` : `🔁 Rifai gli errori (${sbagliate.length})`;
  btn.disabled = ripasso;
  btn.hidden = conCuori && inGioco && !ripasso;   // con le vite gli errori si rifanno a sfida finita
  const ul = $('errori-lista');
  ul.innerHTML = '';
  for (const l of sbagliate) {
    const li = document.createElement('li');
    if (ripasso && l === linea) li.className = 'ora';
    const s = document.createElement('span');
    s.innerHTML = '<b></b> · ';
    s.querySelector('b').textContent = l.ap.nome;
    s.append(l.nome);
    const a = document.createElement('a');
    a.href = `aperture.html?apertura=${encodeURIComponent(l.ap.id)}&linea=${l.ap.linee.findIndex((x) => x.mosse === l.id)}`;
    a.target = '_blank';
    a.title = 'Apri questa linea in Aperture (nuova scheda)';
    a.textContent = 'Studia →';
    li.append(s, a);
    ul.append(li);
  }
}

function disegnaStats() {
  const quando = record.data ? new Date(record.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : '';
  $('stats').innerHTML = `<span title="La tua serie più lunga${quando ? ' (' + quando + ')' : ''}">Record <b>🔥 ${record.serie}</b></span><span>Punti <b>${record.punti}</b></span>`;
}

function disegnaMosse() {
  const ol = $('mosse');
  ol.innerHTML = '';
  if (!linea) return;
  const nero = linea.io === 'b';
  const testa = document.createElement('li');
  testa.className = 'testa';
  testa.innerHTML = nero
    ? '<span class="n"></span><span class="m">Bianco</span><span class="m">Tu (Nero)</span>'
    : '<span class="n"></span><span class="m">Tu (Bianco)</span><span class="m">Nero</span>';
  ol.append(testa);
  const g = linea.passi.slice(0, ply);
  for (let i = 0; i < g.length; i += 2) {
    const li = document.createElement('li');
    const n = document.createElement('span'); n.className = 'n'; n.textContent = i / 2 + 1 + '.';
    li.append(n);
    for (const j of [i, i + 1]) {
      const s = document.createElement('span');
      s.className = 'm';
      const p = g[j];
      if (!p) { s.classList.add('vuota'); s.textContent = '…'; }
      else { s.textContent = p.parole; if (p.colore === linea.io) s.classList.add(aiutate.has(j) ? 'aiutata' : 'tua'); }
      li.append(s);
    }
    ol.append(li);
  }
  ol.scrollTop = ol.scrollHeight;
}

// ───────────────────────── Comandi ─────────────────────────
$('btn-inizia').addEventListener('click', inizia);
$('btn-smetti').addEventListener('click', finePartita);
$('btn-rifai').addEventListener('click', rifaiErrori);
$('con-cuori').checked = localStorage.getItem(CHIAVE_CUORI) !== 'off';
$('con-cuori').addEventListener('change', (e) => { localStorage.setItem(CHIAVE_CUORI, e.target.checked ? 'on' : 'off'); conCuori = e.target.checked; disegnaHud(); });
conCuori = $('con-cuori').checked;
$('solo-studiate').checked = localStorage.getItem(CHIAVE_SOLO) === 'on';   // di base: tutte le linee
$('solo-studiate').addEventListener('change', (e) => localStorage.setItem(CHIAVE_SOLO, e.target.checked ? 'on' : 'off'));
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select, button') || e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.key === 'Enter' || e.key.toLowerCase() === 'n') && !inGioco) { e.preventDefault(); inizia(); }
});

// ───────────────────────── Avvio ─────────────────────────
const studiate = LINEE.filter(studiata).length;
$('feedback').hidden = true;
const box = $('fine');
box.hidden = false;
box.innerHTML = `<h2>Come funziona</h2>
  <div class="sotto">Esce una linea a caso tra le tue aperture: il nome è scritto sopra la scacchiera. Tu giochi le tue mosse, l'avversario risponde da solo.</div>
  <div class="sotto">❤️❤️❤️ Con le vite: ogni mossa sbagliata ne toglie una. Senza vite: giochi quanto vuoi. 🔥 Ogni linea senza errori allunga la serie.</div>
  <div class="sotto">Linee nel repertorio: <b>${LINEE.length}</b> · già studiate: <b>${studiate}</b></div>`;
disegnaHud();
disegnaStats();
sincronizza(undefined);
