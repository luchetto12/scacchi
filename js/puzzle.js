// Puzzle: posizioni scelte dalla raccolta di Lichess (puzzle/*.json, vedi tools/genera-puzzle.mjs).
// L'avversario muove, tu trovi la risposta; la soluzione può durare più mosse.
//  - il tuo punteggio sale e scende come l'Elo, e i puzzle seguono il tuo livello;
//  - «Per te» dà più spazio ai temi che sbagli nelle tue partite (dai dati di «I miei errori»);
//  - quelli sbagliati tornano dopo 1, 3 e 7 giorni.
import { aggiungiCatturati } from './catturati.js';
import { Chessground } from '../vendor/chessground.min.js';
import { Chess } from '../vendor/chess.js';
import { PENNELLI, sistemaClic, lampo } from './tema.js';
import { inParole, maiuscola } from './parole.js';
import { mossaDaUci, NOMI_PEZZI } from './giudizi.js';
import { leggiEsercizi, temiSalvati, GIORNO } from './errori-dati.js';
import { suona } from './suoni.js';
import { Motore, vantaggio, testoValutazione } from './motore.js';
import { TEMI_PUZZLE, ORDINE, FASCE } from './puzzle-temi.js';
import { spiega, mosseInParole, uci } from './puzzle-spiega.js';

const $ = (id) => document.getElementById(id);
const CHIAVE = 'scacchi-puzzle-v1:dati';
const INIZIO = 800;                 // punteggio di partenza
const RIPASSO = [1, 3, 7];          // giorni prima che un puzzle sbagliato torni
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
// punti, n = puzzle fatti, serie di giusti, record di punti, temi: { f: [giusti, fatti] },
// ripassi: { id: { l: livello, q: quando, z: puzzle } }, visti: [id], oggi: { g, ok, n }
const dati = { punti: INIZIO, n: 0, serie: 0, record: INIZIO, temi: {}, ripassi: {}, visti: [], modo: 'te', oggi: {}, ...leggi(CHIAVE, {}) };
const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch { /* niente spazio */ } };
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const cg = Chessground($('board'), {
  coordinates: true,
  animation: { duration: 200 },
  highlight: { lastMove: true, check: true },
  movable: { free: false, showDests: true, events: { after: (o, d) => mossa(o, d) } },
  premovable: { enabled: false },
  drawable: { enabled: true, brushes: PENNELLI },
});
sistemaClic(cg, $('board'));
aggiungiCatturati(cg, document.querySelector('.tavolo'));

// ───────────────────────── Raccolta ─────────────────────────
const fasce = new Map();
async function fascia(f) {
  if (!fasce.has(f)) {
    const r = await fetch(`puzzle/${f}.json`);
    if (!r.ok) throw new Error('puzzle');
    fasce.set(f, (await r.json()).map(leggiRiga));
  }
  return fasce.get(f);
}
function leggiRiga(z) {
  const [id, fen, m, punti, temi] = z.split('|');
  return { id, fen: fen + ' 0 1', m: m.split(' '), punti: +punti, temi, z };
}

// I temi che sbagli in partita: quante volte li hai mancati o subiti, più quelli in cui sbagli i puzzle.
const DA_PARTITE = { f: ['f', 'c'], i: ['i'], p: ['p', 't'], m: ['1', '2', 'b'] };
let pesi = {};
function calcolaPesi() {
  const conta = {};
  try {
    for (const t of Object.values(temiSalvati(leggiEsercizi(), 60).temi)) for (const x of t ? t.split(',') : []) conta[x[0]] = (conta[x[0]] || 0) + 1;
  } catch { /* nessun errore salvato */ }
  pesi = {};
  for (const [t, quali] of Object.entries(DA_PARTITE)) for (const k of quali) if (conta[t]) pesi[k] = Math.sqrt(conta[t] / quali.length);
  const media = Object.values(pesi).reduce((a, b) => a + b, 0) / (Object.keys(pesi).length || 1) || 1;
  for (const [k, [ok, n]] of Object.entries(dati.temi)) {
    if (n < 5 || k === 'z') continue;
    pesi[k] = (pesi[k] ?? media / 2) * (0.5 + 1.5 * (1 - ok / n));   // ne sbagli tanti: pesa di più
  }
}
const deboli = () => Object.entries(pesi).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
function temaPesato() {
  const l = Object.entries(pesi);
  let x = Math.random() * l.reduce((a, [, p]) => a + p, 0);
  for (const [k, p] of l) if ((x -= p) <= 0) return k;
  return null;
}

const daRipassare = () => Object.values(dati.ripassi).filter((r) => r.q <= Date.now()).sort((a, b) => a.q - b.q);

// il prossimo puzzle: { p, ripasso }
let pari = 0;
async function scegli() {
  const rip = daRipassare().map((r) => leggiRiga(r.z)).filter((p) => p.id !== x?.id);
  if (dati.modo === 'ripasso') return rip.length ? { p: rip[0], ripasso: true } : null;
  if (dati.modo === 'te' && rip.length && ++pari % 3 === 0) return { p: rip[0], ripasso: true };
  // metà sui punti deboli, metà misti: così non sai già cosa cercare
  const tema = dati.modo === 'te' ? (Math.random() < 0.5 ? temaPesato() : null) : dati.modo;
  const visti = new Set(dati.visti);
  const centro = Math.max(450, Math.min(1950, dati.punti + (Math.random() + Math.random() - 1) * 200));
  for (const largo of [80, 160, 320, 700, 2000]) {
    const l = [];
    for (const f of FASCE) {
      if (f + 199 < centro - largo || f > centro + largo) continue;
      for (const p of await fascia(f)) {
        if (Math.abs(p.punti - centro) <= largo && !visti.has(p.id) && !dati.ripassi[p.id] && (!tema || p.temi.includes(tema))) l.push(p);
      }
    }
    if (l.length >= 5 || (largo === 2000 && l.length)) return { p: l[Math.floor(Math.random() * l.length)], ripasso: false };
  }
  dati.visti = [];   // li hai fatti tutti: si ricomincia
  return scegli();
}

// ───────────────────────── Un puzzle ─────────────────────────
let x = null;         // puzzle in corso
let ripasso = false;
let g = null;         // posizione
let passo = 0;        // prossima mossa della soluzione
let fase = 'attesa';  // 'attesa' | 'gioca' | 'fine'
let esito = null;     // null finché non è deciso, poi true / false
let aiuti = 0;
let turno = 0;        // cambia a ogni puzzle: le animazioni in ritardo si fermano
let variazione = 0;

const COLORE = () => (colore === 'white' ? 'Bianco' : 'Nero');
let colore = 'white';

function mostra(muovi, ultima) {
  const lato = g.turn() === 'w' ? 'white' : 'black', dests = new Map();
  if (muovi) for (const m of g.moves({ verbose: true })) { if (!dests.has(m.from)) dests.set(m.from, []); dests.get(m.from).push(m.to); }
  cg.set({ fen: g.fen(), turnColor: lato, check: g.inCheck(), lastMove: ultima ? [ultima.from, ultima.to] : undefined, movable: { color: muovi ? lato : undefined, dests } });
}

async function prossimo() {
  const t = ++turno;
  esciAnalisi(false);
  fase = 'attesa';
  azioni([]);
  let s;
  try { s = await scegli(); } catch {
    if (t !== turno) return;
    scrivi('info', 'Non riesco a scaricare i puzzle', ['Controlla internet e riprova.']);
    azioni([{ testo: '🔄 Riprova', classe: 'largo', fn: prossimo }]);
    return;
  }
  if (t !== turno) return;
  if (!s) { dati.modo = 'te'; salva(); disegnaModi(); return prossimo(); }   // ripassi finiti
  ({ p: x, ripasso } = s);
  inizia();
}

async function inizia() {
  const t = ++turno;
  g = new Chess(x.fen);
  passo = 0; esito = null; aiuti = 0; variazione = 0; fase = 'attesa';
  colore = g.turn() === 'w' ? 'black' : 'white';   // la prima mossa è dell'avversario
  cg.set({ orientation: colore });
  cg.setAutoShapes([]);
  mostra(false);
  const tema = TEMI_PUZZLE[dati.modo];
  $('es-info').innerHTML = '<div class="es-tipo"></div><div class="es-titolo"></div><div class="es-partita"></div>';
  $('es-info').querySelector('.es-tipo').textContent = ripasso ? '🔁 Ripasso: questo l\'avevi sbagliato' : tema ? `${tema.icona} ${tema.nome}` : '🎯 Per te';
  $('es-info').querySelector('.es-titolo').textContent = `Giochi col ${COLORE()}: trova la mossa migliore`;
  $('es-info').querySelector('.es-partita').textContent = `Difficoltà ${x.punti}`;
  domanda(`Giochi col ${COLORE()}: trova la mossa`);
  scrivi('info', tema ? tema.cosa : 'Guarda prima le mosse forti', tema ? [] : ['Scacchi, prese, attacchi: in quest\'ordine.', 'La soluzione può durare più mosse.']);
  azioni([
    { testo: '💡 Aiuto', classe: 'mezzo', tasto: 'h', fn: aiuto },
    { testo: '👁 Soluzione', classe: 'mezzo', fn: soluzione },
  ]);
  disegnaStato();
  await pausa(650);
  if (t !== turno) return;
  rispondeLui();
}

function rispondeLui() {
  const m = g.move(uci(x.m[passo++]));
  suona('mossa');
  fase = 'gioca';
  mostra(true, m);
}

async function mossa(da, a) {
  if (analisi) { mossaAnalisi(da, a); return; }
  if (fase !== 'gioca') return;
  const t = turno, prima = g.history({ verbose: true }).at(-1);
  let m;
  try { m = g.move({ from: da, to: a, promotion: 'q' }); } catch { mostra(true, prima); return; }
  const ok = m.from + m.to === x.m[passo].slice(0, 4) || g.isCheckmate();   // un altro matto vale lo stesso
  cg.setAutoShapes([]);
  if (!ok) {
    decidi(false);
    fase = 'attesa';
    lampo('giallo'); suona('errore');
    mostra(false, m);
    domanda(`${maiuscola(inParole(m))}: no. Riprova`);
    scrivi('errore', `${maiuscola(inParole(m))}: non è questa`, ['C\'è una mossa più forte. Riprova, oppure premi «Aiuto».', ripasso ? 'Tornerà domani.' : 'Il puzzle conta come sbagliato e tornerà domani, ma finiscilo: si impara così.']);
    await pausa(750);
    if (t !== turno) return;
    g.undo();
    fase = 'gioca';
    mostra(true, prima);
    return;
  }
  passo++;
  mostra(false, m);
  if (passo >= x.m.length || g.isCheckmate()) { decidi(true); fine(true); return; }
  fase = 'attesa';
  suona('giusto');
  domanda('✓ Giusta! Continua…');
  scrivi('ok', `✓ ${maiuscola(inParole(m))}: giusta!`, ['Guarda come risponde e continua.']);
  await pausa(600);
  if (t !== turno) return;
  rispondeLui();
}

function aiuto() {
  if (fase !== 'gioca') return;
  aiuti++;
  decidi(false, true);
  const u = uci(x.m[passo]), pezzo = NOMI_PEZZI[g.get(u.from).type];
  if (aiuti === 1) {
    cg.setAutoShapes([{ orig: u.from, brush: 'green' }]);
    scrivi('quasi', '💡 Muovi il pezzo cerchiato', [`È ${pezzo} in ${u.from}: dove lo metti?`, 'Con l\'aiuto il punteggio non sale. Premi ancora per vedere la casa.']);
  } else {
    cg.setAutoShapes([{ orig: u.from, dest: u.to, brush: 'green' }]);
    scrivi('quasi', '💡 Ecco la mossa', [`${maiuscola(pezzo)} va in ${u.to}. Giocala.`]);
  }
}

async function soluzione() {
  if (fase !== 'gioca') return;
  decidi(false);
  fase = 'attesa';
  const t = ++turno;
  await gioca(t, passo);
  if (t === turno) fine(false);
}
// fa vedere da sola le mosse della soluzione, dalla numero "da"
async function gioca(t, da) {
  for (passo = da; passo < x.m.length; passo++) {
    const u = uci(x.m[passo]);
    cg.setAutoShapes([{ orig: u.from, dest: u.to, brush: passo % 2 ? 'green' : 'yellow' }]);
    await pausa(800);
    if (t !== turno) return;
    cg.setAutoShapes([]);
    mostra(false, g.move(u));
    suona('mossa');
    await pausa(450);
    if (t !== turno) return;
  }
}
async function rivedi() {
  const t = ++turno;
  azioni([{ testo: 'Prossimo →', classe: 'largo primario', tasto: 'n', fn: prossimo }], true);
  g = new Chess(x.fen);
  mostra(false, g.move(uci(x.m[0])));
  await pausa(500);
  if (t !== turno) return;
  await gioca(t, 1);
  if (t === turno) fine(esito, true);
}

// L'esito vale una volta sola: conta il primo tentativo. Con l'aiuto è sbagliato, ma non perdi punti.
function decidi(ok, conAiuto = false) {
  if (esito !== null) return;
  esito = ok;
  const oggi = new Date().toLocaleDateString('sv');
  if (dati.oggi.g !== oggi) dati.oggi = { g: oggi, ok: 0, n: 0 };
  dati.oggi.n++;
  if (ok) dati.oggi.ok++;
  if (!ripasso) {
    const atteso = 1 / (1 + 10 ** ((x.punti - dati.punti) / 400));
    const k = dati.n < 15 ? 48 : dati.n < 60 ? 28 : 18;   // all'inizio si muove in fretta, per trovare il tuo livello
    variazione = conAiuto ? 0 : Math.round(k * ((ok ? 1 : 0) - atteso)) || (ok ? 1 : -1);
    dati.punti = Math.max(400, dati.punti + variazione);
    dati.record = Math.max(dati.record, dati.punti);
    dati.n++;
    dati.visti.push(x.id);
    for (const k2 of x.temi) { const c = dati.temi[k2] ||= [0, 0]; c[1]++; if (ok) c[0]++; }
  }
  dati.serie = ok ? dati.serie + 1 : 0;
  // ripasso: sbagliato → domani; giusto → più avanti, poi via
  const r = dati.ripassi[x.id];
  if (!ok) dati.ripassi[x.id] = { l: 0, q: Date.now() + RIPASSO[0] * GIORNO - 4 * 3600e3, z: x.z };
  else if (r) {
    if (r.l + 1 >= RIPASSO.length) delete dati.ripassi[x.id];
    else { r.l++; r.q = Date.now() + RIPASSO[r.l] * GIORNO - 4 * 3600e3; }
  }
  salva();
  disegnaStato();
}

function fine(risolto, rivisto = false) {
  fase = 'fine';
  const bene = esito === true;
  if (risolto && !rivisto) { lampo('verde'); suona(bene ? 'festa' : 'giusto'); }
  const punti = variazione ? ` (${variazione > 0 ? '+' : '−'}${Math.abs(variazione)})` : '';
  const titolo = bene ? `✓ Risolto!${punti}` : risolto ? `Trovata, ma non al primo colpo${punti}` : `Ecco la soluzione${punti}`;
  domanda(titolo);
  scrivi(bene ? 'ok' : 'quasi', titolo, [...spiega(x), `<span class="puzzle-mosse">${mosseInParole(x)}</span>`, bene ? '' : 'Tornerà domani nel ripasso.'].filter(Boolean));
  azioni([
    { testo: 'Prossimo →', classe: 'largo primario', tasto: 'n', fn: prossimo },
    { testo: '🔍 Stockfish', classe: 'mezzo', tasto: 's', fn: entraAnalisi },
    { testo: '🔁 Rivedi', classe: 'mezzo', tasto: 'r', fn: rivedi },
  ]);
  disegnaModi();
}

// ───────────────────────── Stockfish ─────────────────────────
// Muovi tu entrambi i colori, dalla posizione del puzzle; freccia azzurra = mossa migliore
let analisi = null, motore = null;
function entraAnalisi() {
  if (analisi || fase !== 'fine') return;
  turno++;
  const a = new Chess(x.fen);
  a.move(uci(x.m[0]));
  analisi = new Chess(a.fen());
  motore ||= new Motore({ onValutazione: valutazione, onStato: (t) => { if (t !== 'pronto' && analisi) $('motore').textContent = t; } });
  const barra = $('evalbar');
  barra.hidden = false;
  barra.classList.toggle('nero-sotto', colore === 'black');
  barra.classList.toggle('bianco-sotto', colore === 'white');
  domanda('');
  azioni([
    { testo: '← Indietro', classe: 'mezzo', tasto: 'arrowleft', fn: () => { if (analisi?.undo()) mostraAnalisi(); } },
    { testo: '↩ Spiegazione', classe: 'mezzo', tasto: 'escape', fn: () => esciAnalisi(true) },
    { testo: 'Prossimo →', classe: 'largo primario', tasto: 'n', fn: prossimo },
  ]);
  mostraAnalisi();
}
function mostraAnalisi() {
  const vera = g;
  g = analisi;
  mostra(true, analisi.history({ verbose: true }).at(-1));
  g = vera;
  cg.setAutoShapes([]);
  const fineP = analisi.isCheckmate() ? 'Scacco matto' : analisi.isGameOver() ? 'Patta' : null;
  scrivi('info', fineP || `🔍 Stockfish · tocca al ${analisi.turn() === 'w' ? 'Bianco' : 'Nero'}`, fineP ? [] : [
    'Freccia azzurra = la mossa migliore. La barra dice chi sta meglio.',
    'Muovi tu entrambi i colori: prova la mossa che volevi fare e guarda come risponde.',
  ]);
  $('motore').textContent = fineP || 'Stockfish ragiona…';
  if (!fineP) motore.analizza(analisi.fen());
}
function valutazione(v) {
  if (!analisi || v.fen !== analisi.fen()) return;
  $('evalbar-bianco').style.height = ((vantaggio(v) + 1) * 50).toFixed(1) + '%';
  const num = $('evalbar-num'), bianco = v.matto != null ? v.matto > 0 : v.cp >= 0;
  num.textContent = testoValutazione(v);
  num.className = 'evalbar-num ' + (bianco === (colore === 'white') ? 'basso' : 'alto') + (bianco ? ' su-bianco' : ' su-nero');
  const m = v.miglioreUci && mossaDaUci(v.fen, v.miglioreUci);
  $('motore').textContent = `Stockfish · profondità ${v.profondita} · ${testoValutazione(v)}${m ? ' · migliore: ' + inParole(m) : ''}`;
  if (m && v.profondita >= 8) cg.setAutoShapes([{ orig: m.from, dest: m.to, brush: 'blue' }]);
}
function mossaAnalisi(da, a) {
  try { analisi.move({ from: da, to: a, promotion: 'q' }); } catch { /* mossa non valida */ }
  mostraAnalisi();
}
function esciAnalisi(torna) {
  if (!analisi) return;
  analisi = null;
  $('evalbar').hidden = true;
  $('motore').textContent = '';
  cg.setAutoShapes([]);
  if (torna) { mostra(false, g.history({ verbose: true }).at(-1)); fine(esito, true); }
}

// ───────────────────────── Interfaccia ─────────────────────────
const domanda = (t) => { $('domanda').textContent = t; };
function scrivi(classe, titolo, righe = []) {
  const f = $('feedback');
  f.className = 'feedback ' + classe;
  f.innerHTML = `<strong></strong>${righe.length ? '<ul class="righe">' + righe.map((r) => `<li>${r}</li>`).join('') + '</ul>' : ''}`;
  f.querySelector('strong').textContent = titolo;
}
let tasti = {};
function azioni(lista) {
  const box = $('azioni');
  box.innerHTML = '';
  tasti = {};
  for (const a of lista) {
    const b = document.createElement('button');
    b.textContent = a.testo;
    b.className = a.classe || '';
    b.addEventListener('click', a.fn);
    if (a.tasto) tasti[a.tasto] = a.fn;
    box.append(b);
  }
}
document.addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase() === 'enter' ? 'n' : e.key.toLowerCase();
  if (tasti[k]) { e.preventDefault(); tasti[k](); }
});

function disegnaStato() {
  const oggi = dati.oggi.g === new Date().toLocaleDateString('sv') ? dati.oggi : { ok: 0, n: 0 };
  $('stats').innerHTML = `<span title="Sale se risolvi, scende se sbagli">Punteggio <b>${dati.punti}</b></span><span title="Giusti al primo colpo, uno dopo l'altro">Di fila <b>${dati.serie}</b></span><span>Oggi <b>${oggi.ok}/${oggi.n}</b></span><span>Record <b>${dati.record}</b></span>`;
}
function disegnaModi() {
  const box = $('modi');
  box.innerHTML = '';
  const riga = (id, icona, nome, quanti, desc) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tipo-riga tutti' + (dati.modo === id ? ' attiva' : '');
    b.innerHTML = '<span class="ico"></span><span class="nome"></span><span class="quanti"></span>' + (desc ? '<span class="desc"></span>' : '');
    b.querySelector('.ico').textContent = icona;
    b.querySelector('.nome').textContent = nome;
    b.querySelector('.quanti').textContent = quanti;
    if (desc) b.querySelector('.desc').textContent = desc;
    b.addEventListener('click', () => { dati.modo = id; salva(); disegnaModi(); window.scrollTo(0, 0); prossimo(); });
    box.append(b);
  };
  const d = deboli();
  riga('te', '🎯', 'Per te', '', d.length ? `Di più su: ${d.map((k) => TEMI_PUZZLE[k].nome.toLowerCase()).join(', ')}` : 'Misti, al tuo livello');
  const n = daRipassare().length, tot = Object.keys(dati.ripassi).length;
  if (n || dati.modo === 'ripasso') riga('ripasso', '🔁', 'Da ripassare oggi', n, 'Quelli che avevi sbagliato');
  else if (tot) box.insertAdjacentHTML('beforeend', `<p class="tipi-nota">🔁 ${tot} da ripassare nei prossimi giorni</p>`);
  box.insertAdjacentHTML('beforeend', '<h3>A tema</h3>');
  for (const k of ORDINE) {
    const t = TEMI_PUZZLE[k];
    const c = dati.temi[k];
    riga(k, t.icona, t.nome, c ? `${c[0]}/${c[1]}` : '');
  }
}

calcolaPesi();
// dalla home: puzzle.html?modo=ripasso
if (location.search) { if (new URLSearchParams(location.search).get('modo') === 'ripasso') dati.modo = 'ripasso'; history.replaceState(null, '', location.pathname); }
if (dati.modo !== 'te' && dati.modo !== 'ripasso' && !TEMI_PUZZLE[dati.modo]) dati.modo = 'te';
disegnaStato();
disegnaModi();
prossimo();
// sul telefono il menu scorre di lato: porta in vista «Puzzle»
const attivo = document.querySelector('.menu .attivo');
attivo.parentElement.scrollLeft = attivo.offsetLeft - attivo.parentElement.offsetLeft - 60;
