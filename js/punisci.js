// Punisci: posizioni delle tue partite in cui l'avversario ha appena sbagliato. Lui muove, tu trovi come
// approfittarne: un pezzo libero, una tattica o qualche mossa da calcolare (la punizione può durare più mosse).
//  - le occasioni si riconoscono dalle partite già analizzate (js/punisci-linea.js);
//  - Stockfish prepara la linea completa e accetta anche altre mosse, se puniscono altrettanto;
//  - quelle sbagliate tornano dopo 1, 3 e 7 giorni.
import { aggiungiCatturati } from './catturati.js';
import { Chessground } from '../vendor/chessground.min.js';
import { Chess } from '../vendor/chess.js';
import { PENNELLI, sistemaClic, lampo } from './tema.js';
import { inParole, maiuscola } from './parole.js';
import { Lavoratore, mossaDaUci, valutazioneFinale, NOMI_PEZZI } from './giudizi.js';
import { wp, temiMossa, GIORNO } from './errori-dati.js';
import { suona } from './suoni.js';
import { Motore, vantaggio, testoValutazione, centipedoni } from './motore.js';
import { spiega, mosseInParole, uci } from './puzzle-spiega.js';
import { occasioni, posizione, taglia, livello, stima, materiale } from './punisci-linea.js';

const $ = (id) => document.getElementById(id);
const CHIAVE = 'scacchi-punisci-v1:dati';
const COPIA = 'copia-punisci-v1';       // linee già calcolate: non sono progressi, si possono rifare
const RIPASSO = [1, 3, 7];              // giorni prima che una sbagliata torni
const LIMITE = 'go depth 15 movetime 1200';
const LIVELLI = {
  1: { icona: '🎁', nome: 'Si vede subito', desc: 'Un pezzo libero, un matto in una' },
  2: { icona: '🍴', nome: 'Una tattica', desc: 'Uno scambio che conviene, una forchetta' },
  3: { icona: '🧲', nome: 'Da calcolare', desc: 'Più mosse, o una mossa nascosta' },
};
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const scriviSu = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* niente spazio */ } };
// visti: { id: { n, ok, ultimo } } · ripassi: { id: { l, q } } · livelli: { 1: [giusti, fatti] } · oggi: { g, ok, n }
const dati = { modo: 'misti', visti: {}, ripassi: {}, livelli: {}, serie: 0, record: 0, oggi: {}, ...leggi(CHIAVE, {}) };
const salva = () => scriviSu(CHIAVE, dati);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const oggi = () => new Date().toLocaleDateString('sv');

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

// ───────────────────────── Stockfish prepara la linea ─────────────────────────
let lavoratore = null, coda = Promise.resolve();
// una ricerca alla volta; restituisce anche la linea intera (le mosse che si aspetta dopo)
function calcola(fen) {
  const fine = valutazioneFinale(fen);
  if (fine) return Promise.resolve({ ...fine, linea: [] });
  const lavoro = coda.then(async () => {
    lavoratore ||= new Lavoratore().avvia();
    const w = await lavoratore;
    let linea = [];
    const senti = (e) => { const r = String(e.data); if (r.includes(' pv ') && !r.includes('bound')) linea = r.split(' pv ')[1].trim().split(' '); };
    w.w.addEventListener('message', senti);
    const v = await w.analizza(fen, LIMITE);
    w.w.removeEventListener('message', senti);
    return { ...v, linea };
  });
  coda = lavoro.catch(() => { lavoratore = null; });
  return lavoro;
}

const copia = leggi(COPIA, {});
const fatte = new Map();
// posizione completa di punizione: { ...posizione, linea, guadagno, matto, val, liv }; null = niente da riscuotere
async function prepara(o) {
  if (copia[o.id] === 0) return null;
  if (fatte.has(o.id)) return fatte.get(o.id);
  const p = posizione(o);
  if (!p) return null;
  let c = copia[o.id];
  if (!c) {
    const m = mossaDaUci(p.fen, p.migliore);
    if (!m) return null;
    const v = await calcola(m.after);
    const t = taglia(p.fen, [p.migliore, ...v.linea], materiale(p.prima, p.io), p.io);
    c = t && wp(v, p.io) >= 50 ? { m: t.mosse, g: t.guadagno, k: t.matto ? 1 : 0, v: [v.cp, v.matto], l: livello(p.fen, t, p.io) } : 0;
    copia[o.id] = c;
    scriviSu(COPIA, copia);
    if (!c) return null;
  }
  const x = { ...p, linea: c.m, guadagno: c.g, matto: !!c.k, val: { cp: c.v[0], matto: c.v[1] }, liv: c.l };
  fatte.set(o.id, x);
  return x;
}

// ───────────────────────── Quale posizione ─────────────────────────
const tutte = occasioni(leggi('scacchi-revisione-v1:partite', []));
const perId = new Map(tutte.map((o) => [o.id, o]));
const daRipassare = () => Object.entries(dati.ripassi).filter(([id, r]) => r.q <= Date.now() && perId.has(id)).sort((a, b) => a[1].q - b[1].q).map(([id]) => perId.get(id));

// prima quelle mai viste (le partite recenti un po' più spesso), poi quelle viste da più tempo
function ordine() {
  const voto = (o) => {
    const v = dati.visti[o.id];
    if (v) return -1 - v.ultimo / 1e13;
    const giorni = (Date.now() - (Date.parse((o.s.data || '').replaceAll('.', '-')) || 0)) / GIORNO;
    return Math.random() + (giorni < 60 ? 0.3 : 0);
  };
  return tutte.filter((o) => !dati.ripassi[o.id] && o.id !== x?.id).map((o) => [voto(o), o]).sort((a, b) => b[0] - a[0]).map(([, o]) => o);
}
let conta = 0;
async function scegli(vivo) {
  const rip = daRipassare().filter((o) => o.id !== x?.id);
  if (dati.modo === 'ripasso' || (dati.modo === 'misti' && rip.length && ++conta % 3 === 0)) {
    for (const o of rip) { const p = await prepara(o); if (p) return { p, ripasso: true }; }
    if (dati.modo === 'ripasso') return null;
  }
  // nei misti le tre difficoltà escono in parti uguali
  const cerco = +dati.modo || 1 + Math.floor(Math.random() * 3);
  let riserva = null, lette = 0;
  for (const o of ordine()) {
    if (!vivo()) return null;
    const noto = copia[o.id];
    if (noto === 0 || (noto && noto.l !== cerco)) { if (noto) riserva ||= o; continue; }
    if (!noto) {
      if (++lette % 4 === 0) await pausa(0);   // la pagina resta viva mentre rilegge le partite
      const p = posizione(o);
      if (!p || stima(p) !== cerco) continue;
    }
    const p = await prepara(o);
    if (p && p.liv === cerco) return { p, ripasso: false };
    if (p) riserva ||= o;
  }
  if (+dati.modo || !riserva) return null;
  return { p: await prepara(riserva), ripasso: false };
}

// ───────────────────────── Una posizione ─────────────────────────
let x = null;         // posizione in corso
let ripasso = false;
let g = null;
let linea = [];       // la punizione, dalla posizione dopo il suo errore (cambia se trovi un'altra strada buona)
let val = null;       // valutazione con la mossa giusta
let passo = 0;
let fase = 'attesa';  // 'attesa' | 'gioca' | 'fine'
let esito = null;
let aiuti = 0;
let turno = 0;        // cambia a ogni posizione: quello che arriva in ritardo si ferma
let colore = 'white';
let pronta = null;    // la prossima, preparata mentre giochi questa: { modo, promessa }

function mostra(muovi, ultima) {
  const lato = g.turn() === 'w' ? 'white' : 'black', dests = new Map();
  if (muovi) for (const m of g.moves({ verbose: true })) { if (!dests.has(m.from)) dests.set(m.from, []); dests.get(m.from).push(m.to); }
  cg.set({ fen: g.fen(), turnColor: lato, check: g.inCheck(), lastMove: ultima ? [ultima.from, ultima.to] : undefined, movable: { color: muovi ? lato : undefined, dests } });
}
const giocaUci = (h, u) => h.move(uci(u));

function anticipa() {
  const modo = dati.modo, mio = { modo };
  pronta = mio;   // prima di cercare: chi cerca controlla di essere ancora quello giusto
  mio.promessa = scegli(() => pronta === mio);
  mio.promessa.catch(() => {});
}

async function prossimo() {
  const t = ++turno;
  esciAnalisi(false);
  fase = 'attesa';
  azioni([]);
  if (!tutte.length) { vuoto(); return; }
  if (!pronta || pronta.modo !== dati.modo) anticipa();
  const attesa = setTimeout(() => { if (t === turno) { domanda('Cerco una posizione…'); scrivi('info', 'Cerco una posizione…', ['Stockfish controlla che l\'errore si possa punire davvero.']); } }, 250);
  let s = null;
  try { s = await pronta.promessa; } catch { /* sotto */ }
  clearTimeout(attesa);
  if (t !== turno) return;
  pronta = null;
  if (!s) {
    if (dati.modo === 'ripasso') { dati.modo = 'misti'; salva(); disegnaModi(); return prossimo(); }
    domanda('Qui non ce ne sono altre');
    scrivi('info', 'Qui non ce ne sono altre', ['Scegli un\'altra difficoltà, oppure analizza altre partite in «I miei errori».']);
    return;
  }
  ({ p: x, ripasso } = s);
  inizia();
}
function vuoto() {
  domanda('Servono partite analizzate');
  scrivi('info', 'Servono partite analizzate', ['Le posizioni arrivano dagli errori dei tuoi avversari: apri «I miei errori» e premi «▶ Analizza».', 'Intanto puoi allenarti con i puzzle.']);
  azioni([
    { testo: 'Vai a «I miei errori»', classe: 'largo primario', fn: () => { location.href = 'errori.html'; } },
    { testo: '🧩 Puzzle', classe: 'largo', fn: () => { location.href = 'puzzle.html'; } },
  ]);
}

async function inizia() {
  const t = ++turno;
  g = new Chess(x.prima);
  linea = x.linea; val = x.val; passo = 0; esito = null; aiuti = 0; fase = 'attesa';
  colore = x.io === 'w' ? 'white' : 'black';
  try { sessionStorage.setItem('punisci-in-corso', x.id); } catch { /* niente */ }
  cg.set({ orientation: colore });
  cg.setAutoShapes([]);
  mostra(false);
  const sua = mossaDaUci(x.prima, x.sua), l = LIVELLI[dati.modo];
  $('es-info').innerHTML = '<div class="es-tipo"></div><div class="es-titolo"></div><div class="es-partita"></div>';
  $('es-info').querySelector('.es-tipo').textContent = ripasso ? 'Ripasso: questa l\'avevi sbagliata' : l ? l.nome : 'Punisci';
  $('es-info').querySelector('.es-titolo').textContent = `Lui ha giocato ${inParole(sua)}. Puniscilo!`;
  $('es-info').querySelector('.es-partita').textContent = `Giochi col ${x.io === 'w' ? 'Bianco' : 'Nero'} · ${x.titolo || ''}${x.data ? ' · ' + x.data.replaceAll('.', '/') : ''}`;
  domanda(`${maiuscola(inParole(sua))}: puniscilo!`);
  scrivi('info', 'Ha appena sbagliato', ['Cosa ha lasciato senza difesa? C\'è uno scacco forte? Puoi attaccare due pezzi insieme?', 'Può essere un pezzo libero o qualche mossa da calcolare.']);
  azioni([
    { testo: '💡 Aiuto', classe: 'mezzo', tasto: 'h', fn: aiuto },
    { testo: '👁 Soluzione', classe: 'mezzo', fn: soluzione },
  ]);
  disegnaStato();
  await pausa(650);
  if (t !== turno) return;
  const m = giocaUci(g, x.sua);
  suona('mossa');
  fase = 'gioca';
  mostra(true, m);
  anticipa();
}

async function mossa(da, a) {
  if (analisi) { mossaAnalisi(da, a); return; }
  if (fase !== 'gioca') return;
  const t = turno, ultima = g.history({ verbose: true }).at(-1), prima = g.fen();
  let m;
  try { m = g.move({ from: da, to: a, promotion: 'q' }); } catch { mostra(true, ultima); return; }
  cg.setAutoShapes([]);
  const u = m.from + m.to + (m.promotion || '');
  fase = 'attesa';
  mostra(false, m);
  let come = u === linea[passo] || g.isCheckmate() ? 'giusta' : null, v = null;
  if (g.isCheckmate()) linea = [...linea.slice(0, passo), u];
  if (!come) {   // un'altra mossa: la giudica Stockfish
    domanda('Stockfish controlla…');
    scrivi('info', `${maiuscola(inParole(m))}…`, ['<span class="attesa">Stockfish controlla…</span>']);
    try { v = await calcola(g.fen()); } catch { v = null; }
    if (t !== turno) return;
    if (v) {
      const lato = x.io === 'w' ? 1 : -1, meglio = lato * centipedoni(val), tuo = lato * centipedoni(v);
      const persa = wp(val, x.io) - wp(v, x.io);
      const strada = taglia(x.fen, [...linea.slice(0, passo), u, ...v.linea], materiale(x.prima, x.io), x.io);
      const vince = v.matto != null && Math.sign(v.matto) === lato;
      if (strada && strada.mosse.length > passo && persa < 5 && (vince || meglio - tuo < 200)) {
        come = 'giusta';
        linea = strada.mosse;
        val = v;
      } else if (persa < 6 && tuo >= 200) come = 'buona';
    }
  }
  if (come !== 'giusta') {
    if (come !== 'buona') decidi(false);
    lampo('giallo');
    if (come === 'buona') {
      suona('mossa');
      domanda('Buona, ma c\'è di più');
      scrivi('quasi', `${maiuscola(inParole(m))}: buona, ma c'è di più`, ['Resti in vantaggio, però puoi punirlo più forte. Riprova: non conta come errore.']);
    } else {
      suona('errore');
      const r = v?.migliore && mossaDaUci(g.fen(), v.migliore);
      domanda(`${maiuscola(inParole(m))}: no. Riprova`);
      scrivi('errore', `${maiuscola(inParole(m))}: così la passa liscia`, [r ? `Lui risponde <b>${inParole(r)}</b>.` : '', 'Riprova, oppure premi «Aiuto». Tornerà domani.'].filter(Boolean));
    }
    await pausa(come === 'buona' ? 900 : 1100);
    if (t !== turno) return;
    g.undo();
    fase = 'gioca';
    mostra(true, ultima);
    return;
  }
  passo++;
  if (passo >= linea.length || g.isCheckmate()) { decidi(true); fine(true); return; }
  suona('giusto');
  domanda('✓ Giusta! Continua…');
  scrivi('ok', `✓ ${maiuscola(inParole(m))}: giusta!`, ['Non è finita: guarda come risponde e continua.']);
  await pausa(700);
  if (t !== turno) return;
  const r = giocaUci(g, linea[passo++]);
  suona('mossa');
  fase = 'gioca';
  mostra(true, r);
}

function aiuto() {
  if (fase !== 'gioca') return;
  aiuti++;
  decidi(false);
  const u = uci(linea[passo]), tipo = NOMI_PEZZI[g.get(u.from).type];
  if (aiuti === 1) {
    cg.setAutoShapes([{ orig: u.from, brush: 'green' }]);
    domanda('Muovi il pezzo cerchiato');
    scrivi('quasi', '💡 Muovi il pezzo cerchiato', [`È ${tipo} in ${u.from}: dove va?`, 'Premi ancora «Aiuto» per vedere la casa.']);
  } else {
    cg.setAutoShapes([{ orig: u.from, dest: u.to, brush: 'green' }]);
    domanda('Ecco la mossa: giocala');
    scrivi('quasi', '💡 Ecco la mossa', [`${maiuscola(tipo)} va in ${u.to}. Giocala.`]);
  }
}

async function soluzione() {
  if (fase !== 'gioca') return;
  decidi(false);
  fase = 'attesa';
  const t = ++turno;
  await gioca(t);
  if (t === turno) fine(false);
}
async function gioca(t) {
  azioni([]);
  while (passo < linea.length) {
    const u = uci(linea[passo]);
    cg.setAutoShapes([{ orig: u.from, dest: u.to, brush: passo % 2 ? 'yellow' : 'green' }]);
    await pausa(800);
    if (t !== turno) return;
    cg.setAutoShapes([]);
    mostra(false, g.move(u));
    passo++;
    suona('mossa');
    await pausa(450);
    if (t !== turno) return;
  }
}
async function rivedi() {
  const t = ++turno;
  azioni([]);
  g = new Chess(x.prima);
  mostra(false);
  await pausa(400);
  if (t !== turno) return;
  mostra(false, giocaUci(g, x.sua));
  passo = 0;
  await pausa(600);
  if (t !== turno) return;
  await gioca(t);
  if (t === turno) fine(esito, true);
}

// L'esito vale una volta sola: conta il primo tentativo, senza aiuti
function decidi(ok) {
  if (esito !== null) return;
  esito = ok;
  if (dati.oggi.g !== oggi()) dati.oggi = { g: oggi(), ok: 0, n: 0 };
  dati.oggi.n++;
  if (ok) dati.oggi.ok++;
  const v = dati.visti[x.id] ||= { n: 0, ok: 0 };
  v.n++; if (ok) v.ok++;
  v.ultimo = Date.now();
  if (!ripasso) { const c = dati.livelli[x.liv] ||= [0, 0]; c[1]++; if (ok) c[0]++; }
  dati.serie = ok ? dati.serie + 1 : 0;
  dati.record = Math.max(dati.record, dati.serie);
  const r = dati.ripassi[x.id], quando = (l) => Date.now() + RIPASSO[l] * GIORNO - 4 * 3600e3;
  if (!ok) dati.ripassi[x.id] = { l: 0, q: quando(0) };
  else if (r) {
    if (r.l + 1 >= RIPASSO.length) delete dati.ripassi[x.id];
    else dati.ripassi[x.id] = { l: r.l + 1, q: quando(r.l + 1) };
  }
  salva();
  disegnaStato();
}

const quanto = (v) => (v >= 8 ? 'una donna' : v >= 5 ? 'una torre' : v >= 3 ? 'un pezzo' : 'due pedoni');
function perche() {
  const t = temiMossa(x.fen, linea[0]);
  const temi = [t.f && 'f', t.i && 'i', t.p && 'p'].filter(Boolean).join('');
  const righe = spiega({ fen: x.prima, m: [x.sua, ...linea], temi }).filter((r) => !/^(Alla fine guadagni|Con queste mosse)/.test(r));
  const h = new Chess(x.fen), prima = mossaDaUci(x.fen, linea[0]);
  if (!righe.length && prima.captured) righe.push(`${maiuscola(NOMI_PEZZI[prima.captured])} in ${prima.to} non era ${'rq'.includes(prima.captured) ? 'difesa' : 'difeso'} abbastanza: conviene prendere.`);
  else if (!righe.length) righe.push(`${maiuscola(inParole(prima))} non prende niente subito: il guadagno arriva con le mosse dopo.`);
  for (const u of linea) giocaUci(h, u);
  if (!h.isCheckmate()) righe.push(`Ci guadagni più o meno <b>${quanto(taglia(x.fen, linea, materiale(x.prima, x.io), x.io)?.guadagno ?? materiale(h.fen(), x.io) - materiale(x.prima, x.io))}</b>.`);
  const doveva = mossaDaUci(x.prima, x.doveva);
  if (doveva) righe.push(`Lui doveva giocare ${inParole(doveva)}.`);
  return righe;
}
function inPartita() {
  const m = x.mia && mossaDaUci(x.fen, x.mia);
  if (!m) return 'In partita è finita lì.';
  return x.mia === x.linea[0] || x.mia === linea[0] ? 'In partita l\'avevi vista!' : `In partita ti era sfuggita: avevi giocato ${inParole(m)}.`;
}

function fine(risolto, rivisto = false) {
  fase = 'fine';
  const bene = esito === true;
  if (risolto && !rivisto) { lampo('verde'); suona(bene ? 'festa' : 'giusto'); }
  const titolo = bene ? '✓ Punito!' : risolto ? 'Punito, ma non al primo colpo' : 'Ecco come si puniva';
  domanda(titolo);
  $('es-info').querySelector('.es-tipo').textContent = LIVELLI[x.liv].nome;
  scrivi(bene ? 'ok' : 'quasi', titolo, [...perche(), inPartita(), linea.length > 1 ? `<span class="puzzle-mosse">${mosseInParole({ fen: x.prima, m: [x.sua, ...linea] })}</span>` : '', bene ? '' : 'Tornerà domani nel ripasso.'].filter(Boolean));
  azioni([
    { testo: 'Prossimo →', classe: 'largo primario', tasto: 'n', fn: prossimo },
    { testo: '🔍 Stockfish', classe: 'mezzo', tasto: 's', fn: entraAnalisi },
    { testo: '📖 Partita vera', classe: 'mezzo', fn: () => { location.href = `revisione.html?partita=${encodeURIComponent(x.partita)}&mossa=${x.i + 1}&torna=punisci`; } },
    { testo: '🔁 Rivedi', classe: 'largo', tasto: 'r', fn: rivedi },
  ]);
  disegnaModi();
}

// ───────────────────────── Stockfish ─────────────────────────
// Muovi tu entrambi i colori, dalla posizione dopo il suo errore; freccia azzurra = mossa migliore
let analisi = null, motore = null;
function entraAnalisi() {
  if (analisi || fase !== 'fine') return;
  turno++;
  analisi = new Chess(x.fen);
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
function domanda(t) { $('domanda').textContent = t; }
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
  const o = dati.oggi.g === oggi() ? dati.oggi : { ok: 0, n: 0 };
  $('stats').innerHTML = `<span title="Al primo colpo, senza aiuto">Oggi <b>${o.ok}/${o.n}</b></span><span title="Puniti uno dopo l'altro">Di fila <b>${dati.serie}</b></span><span>Record <b>${dati.record}</b></span>`;
}
function disegnaModi() {
  const box = $('modi');
  box.innerHTML = '';
  const riga = (id, icona, nome, quanti, desc) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tipo-riga tutti' + (dati.modo === id ? ' attiva' : '');
    b.innerHTML = '<span class="ico"></span><span class="nome"></span><span class="quanti"></span><span class="desc"></span>';
    b.querySelector('.ico').textContent = icona;
    b.querySelector('.nome').textContent = nome;
    b.querySelector('.quanti').textContent = quanti;
    b.querySelector('.desc').textContent = desc;
    b.addEventListener('click', () => { dati.modo = id; salva(); disegnaModi(); window.scrollTo(0, 0); prossimo(); });
    box.append(b);
  };
  riga('misti', '🎯', 'Misti', '', 'Come in partita: non sai quanto è difficile');
  const n = daRipassare().length, tot = Object.keys(dati.ripassi).length;
  if (n || dati.modo === 'ripasso') riga('ripasso', '🔁', 'Da ripassare oggi', n, 'Quelle che avevi sbagliato');
  else if (tot) box.insertAdjacentHTML('beforeend', `<p class="tipi-nota">${tot} da ripassare nei prossimi giorni</p>`);
  for (const [k, l] of Object.entries(LIVELLI)) riga(k, l.icona, l.nome, dati.livelli[k] ? dati.livelli[k].join('/') : '', l.desc);
}

if (!['misti', 'ripasso', '1', '2', '3'].includes(dati.modo)) dati.modo = 'misti';
const q = new URLSearchParams(location.search);
if (q.get('modo') === 'ripasso') dati.modo = 'ripasso';
$('conta').textContent = tutte.length ? `Nelle tue partite l'avversario ha sbagliato così ${tutte.length} volte.` : '';
disegnaStato();
disegnaModi();
// torni dalla partita vera: si riparte dalla stessa posizione, già vista
const ripresa = q.has('riprendi') && perId.get(sessionStorage.getItem('punisci-in-corso'));
if (location.search) history.replaceState(null, '', location.pathname);
if (ripresa) riprendi(); else prossimo();
async function riprendi() {
  const p = await prepara(ripresa);
  if (!p) { prossimo(); return; }
  x = p; linea = p.linea; val = p.val;
  esito = dati.ripassi[p.id]?.l !== 0;   // appena sbagliata = ripasso al primo livello
  colore = p.io === 'w' ? 'white' : 'black';
  g = new Chess(p.prima);
  giocaUci(g, p.sua);
  for (const u of linea) giocaUci(g, u);
  passo = linea.length;
  cg.set({ orientation: colore });
  mostra(false, g.history({ verbose: true }).at(-1));
  $('es-info').innerHTML = '<div class="es-tipo"></div><div class="es-titolo"></div>';
  $('es-info').querySelector('.es-titolo').textContent = p.titolo || '';
  fine(true, true);
  anticipa();
}
