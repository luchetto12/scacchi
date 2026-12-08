// Pagina "Allenamento": sei modalità per migliorare.
//  1. È sicura?            – una tua mossa vera: regala materiale o no?
//  2. Tattiche a tema      – matto in 1, matto in 2, pezzo indifeso, forchetta, inchiodatura
//  3. Matti di base        – donna e re, torre e re, due torri contro il re solo
//  4. Converti il vantaggio – sei avanti di un pezzo: vinci contro Stockfish
//  5. Finali di pedoni     – le regole di base, con posizioni sempre nuove
//  6. Partita a tempo      – partita intera dalle tue aperture, con revisione alla fine
import { aggiungiCatturati } from './catturati.js';
import { Chessground } from '../vendor/chessground.min.js';
import { Chess } from '../vendor/chess.js';
import { PENNELLI, sistemaClic, lampo } from './tema.js';
import { inParole, maiuscola } from './parole.js';
import { Lavoratore, leggiPgn, giudica, analizzaPartita, numero, mossaDaUci, CLASSI } from './giudizi.js';
import { leggiEsercizi, aggiornaEsercizi, wp } from './errori-dati.js';
import { Avversario, Debole } from './motore.js';
import { APERTURE } from './aperture/index.js';
import { precisioni, ratingStimato } from './rating.js';
import { utente, salvaPartita } from './auto-analisi.js';
import { suona } from './suoni.js';
import { TATTICHE, VANTAGGI } from './allena-dati.js';
import { FINALI, dopo as dopoMossa, quadrato, nelQuadrato } from './allena-finali.js';
import { carica, scrivi as fenKpk, mosse, valore, casa } from './kpk.js';

const $ = (id) => document.getElementById(id);
const CHIAVE = 'scacchi-allena-v1:dati';
const leggi = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
const dati = { sicura: {}, tattiche: {}, matti: {}, converti: {}, finali: {}, partita: {}, ...leggi(CHIAVE, {}) };
const salva = () => localStorage.setItem(CHIAVE, JSON.stringify(dati));
const caso = (xs) => xs[Math.floor(Math.random() * xs.length)];
const mescola = (xs) => xs.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const COLORE = { w: 'Bianco', b: 'Nero' };
const NOME = { p: 'il pedone', n: 'il cavallo', b: 'l\'alfiere', r: 'la torre', q: 'la donna', k: 'il re' };
const PUNTI = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const chiavePos = (fen) => fen.split(' ').slice(0, 4).join(' ');

// ───────────────────────── Scacchiera ─────────────────────────
let g = new Chess();
let modo = null;
let gara = 0;            // cambia a ogni nuovo esercizio: le risposte in ritardo dei motori vengono ignorate

const cg = Chessground($('board'), {
  coordinates: true,
  animation: { duration: 180 },
  highlight: { lastMove: true, check: true },
  movable: { free: false, showDests: true, events: { after: (o, d) => (inLibera() ? mossaLibera(o, d) : modo?.mossa?.(o, d)) } },
  premovable: { enabled: true, showDests: true },
  drawable: { enabled: true, brushes: PENNELLI },
});
sistemaClic(cg, $('board'));
aggiungiCatturati(cg, document.querySelector('.tavolo'));

// ridisegna la scacchiera dalla partita "g"; muove = true se puoi muovere tu
// aspetto = true mentre l'avversario sta per muovere: puoi già preparare la tua mossa (premossa),
// che viene giocata appena tocca a te e giudicata come una mossa normale
function mostra(muove, aspetto = false) {
  const dests = new Map();
  if (muove) for (const x of g.moves({ verbose: true })) { if (!dests.has(x.from)) dests.set(x.from, []); dests.get(x.from).push(x.to); }
  const turno = g.turn() === 'w' ? 'white' : 'black';
  const u = g.history({ verbose: true }).at(-1);
  const altro = turno === 'white' ? 'black' : 'white';
  if (!muove && !aspetto) cg.cancelPremove();
  cg.set({ fen: g.fen(), turnColor: turno, check: g.inCheck(), lastMove: u ? [u.from, u.to] : undefined, movable: { color: muove ? turno : aspetto ? altro : undefined, dests } });
  if (muove) queueMicrotask(() => cg.playPremove());
}
const orienta = (c) => cg.set({ orientation: c === 'w' ? 'white' : 'black' });
const freccia = (uci, brush) => ({ orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush });
const muoviUci = (uci) => { try { return g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); } catch { return null; } };

// ───────────────────────── Pannello ─────────────────────────
function info(tipo, titolo, sotto = '', extra = '') {
  $('es-info').innerHTML = '<div class="es-tipo"></div><div class="es-titolo"></div><div class="es-partita"></div>' + extra;
  $('es-info').querySelector('.es-tipo').textContent = tipo;
  $('es-info').querySelector('.es-titolo').textContent = titolo;
  $('es-info').querySelector('.es-partita').textContent = sotto;
}
function scrivi(classe, titolo, righe = []) {
  const f = $('feedback');
  f.className = 'feedback ' + classe;
  f.innerHTML = '<strong></strong>' + (righe.length ? '<ul class="righe"></ul>' : '');
  f.querySelector('strong').textContent = titolo;
  for (const r of righe) { const li = document.createElement('li'); li.textContent = r; f.querySelector('ul').append(li); }
}
let tasti = {};
function azioni(lista) {
  const box = $('azioni');
  box.innerHTML = '';
  tasti = {};
  const aiuti = [];
  for (const a of lista.filter(Boolean)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = a.testo;
    b.className = [a.primario ? 'primario' : '', a.classe || ''].join(' ').trim();
    b.addEventListener('click', a.fn);
    box.append(b);
    if (a.tasto) { tasti[a.tasto] = a.fn; aiuti.push(`${a.tasto === 'arrowleft' ? '←' : a.tasto.toUpperCase()} = ${a.breve || a.testo.replace(/^[^\p{L}]+/u, '').toLowerCase()}`); }
    if (a.primario) { tasti.enter = a.fn; }
  }
  $('aiuto').textContent = aiuti.join(' · ') + (tasti.enter ? (aiuti.length ? ' · ' : '') + 'Invio = avanti' : '');
}
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  const fn = tasti[e.key.toLowerCase()];
  if (fn) { e.preventDefault(); fn(); }
});
function opzioni(lista) {
  const box = $('opzioni');
  box.innerHTML = '';
  box.hidden = !lista.length;
  for (const o of lista) {
    const l = document.createElement('label');
    l.textContent = o.nome;
    const s = document.createElement('select');
    s.className = 'scelta';
    for (const [v, t] of o.voci) s.add(new Option(t, v, false, String(v) === String(o.valore)));
    s.addEventListener('change', () => o.cambia(s.value));
    l.htmlFor = s.id = 'opz-' + o.id;
    box.append(l, s);
  }
}
const stat = (pezzi) => { $('stats').innerHTML = pezzi.map(([n, v]) => `<span>${n} <b>${v}</b></span>`).join(''); };
// sul telefono gli elenchi sono strisce che scorrono di lato: porto in vista la voce scelta
function centraAttiva(box) {
  const a = box.querySelector('.attiva');
  if (a && box.scrollWidth > box.clientWidth) box.scrollLeft = a.offsetLeft - (box.clientWidth - a.offsetWidth) / 2;
}
function sotto(titolo, voci, attiva, scegli) {
  $('sotto-titolo').hidden = !titolo;
  $('sotto-titolo').textContent = titolo || '';
  const box = $('sotto');
  box.innerHTML = '';
  for (const v of voci) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tipo-riga tutti' + (v.id === attiva ? ' attiva' : '');
    b.innerHTML = '<span class="ico"></span><span class="nome"></span><span class="quanti"></span>';
    b.querySelector('.ico').textContent = v.icona || '';
    b.querySelector('.nome').textContent = v.nome;
    b.querySelector('.quanti').innerHTML = v.quanti || '';
    b.addEventListener('click', () => scegli(v.id));
    box.append(b);
  }
  centraAttiva(box);
}

// ───────────────────────── Motori ─────────────────────────
const avversario = new Avversario();
let analista = null;
let codaVal = Promise.resolve();
// valutazione (dal lato del Bianco) + mossa migliore; una alla volta
function valuta(fen, limite = 'go depth 16 movetime 700') {
  const p = codaVal.then(async () => { analista ||= await new Lavoratore().avvia(); return analista.analizza(fen, limite); });
  codaVal = p.catch(() => null);
  return p;
}
function bot(fen, livello, ms = 300) { avversario.livello = livello; return avversario.mossa(fen, ms); }

// ───────────────────────── Partita contro Stockfish con un obiettivo ─────────────────────────
// cfg: { fen, io, rispondi(fen) → uci, controlla, limite, giudica(dopo, prima, mossa) → { perso | vinto | avviso, testo },
//        fine(tipo, testo, pre), alTurno(), dopoMia(m), bene() }
let sf = null;
function avviaSfida(cfg) {
  gara++;
  g = new Chess(cfg.fen);
  let mie = 0;
  for (const san of cfg.storia || []) { if (g.turn() === cfg.io) mie++; g.move(san); }   // partita ripresa
  sf = { cfg, mosse: mie, pre: null, finita: false, libera: false };
  orienta(cfg.io);
  cg.setAutoShapes([]);
  if (g.turn() === cfg.io) turnoMio(); else { mostra(false, true); turnoSuo(gara); }
}
function turnoMio() {
  mostra(true);
  sf.pre = null;
  if (sf.cfg.controlla && !sf.libera) sf.pre = valuta(g.fen(), sf.cfg.limite);
  sf.cfg.alTurno?.();
}
async function turnoSuo(t, risposta = sf.cfg.rispondi(g.fen())) {
  const uci = await risposta;
  if (t !== gara || sf.finita) return;
  if (uci) muoviUci(uci);
  mostra(false, !g.isGameOver());
  if (finePartita()) return;
  turnoMio();
}
async function mossaSfida(o, d) {
  if (!sf || sf.finita) return;
  let m;
  try { m = g.move({ from: o, to: d, promotion: 'q' }); } catch { m = null; }
  if (!m) { mostra(true); return; }
  const t = gara;
  cg.setAutoShapes([]);
  sf.mosse++;
  mostra(false, !g.isGameOver());
  sf.cfg.dopoMia?.(m);
  if (finePartita()) return;
  const risposta = sf.cfg.rispondi(g.fen());
  if (sf.cfg.controlla && !sf.libera) {
    const cfg = sf.cfg, fenDopo = g.fen();
    const pre = await sf.pre;
    if (t !== gara) return;
    const post = await valuta(fenDopo, cfg.limite);
    if (t !== gara) return;
    const s = cfg.io === 'w' ? 1 : -1;
    const esito = sf.cfg.giudica(s * numero(post), pre ? s * numero(pre) : null, m) || {};
    if (esito.perso) {
      sf.finita = true;
      sf.errore = m;
      g.undo();
      sf.mosse--;
      mostra(false);
      const frecce = [freccia(m.from + m.to, 'red')];
      if (pre?.migliore && pre.migliore.slice(0, 4) !== m.from + m.to) frecce.push(freccia(pre.migliore, 'green'));
      cg.setAutoShapes(frecce);
      lampo('giallo'); suona('errore');
      const best = pre?.migliore && mossaDaUci(g.fen(), pre.migliore);
      sf.cfg.fine('perso', esito.testo, [`Hai giocato: ${inParole(m)} (freccia rossa).`, best ? `Era meglio: ${inParole(best)} (freccia verde).` : ''].filter(Boolean));
      return;
    }
    if (esito.vinto) { sf.finita = true; cg.cancelPremove(); lampo('verde'); suona('festa'); sf.cfg.fine('vinto', esito.testo); return; }
    if (esito.avviso) scrivi('quasi', esito.avviso, esito.righe || []);
    else sf.cfg.bene?.();
  }
  turnoSuo(t, risposta);
}
function finePartita() {
  if (!g.isGameOver()) return false;
  sf.finita = true;
  cg.cancelPremove();
  const matto = g.isCheckmate();
  const tipo = matto ? (g.turn() !== sf.cfg.io ? 'matto' : 'mattato') : g.isStalemate() ? 'stallo' : 'patta';
  if (tipo === 'matto') { lampo('verde'); suona('festa'); } else if (tipo !== 'patta' || !sf.cfg.pattaOk) { /* silenzio */ }
  sf.cfg.fine(tipo);
  return true;
}
function riprova() {          // dopo un errore: si riparte dalla posizione prima della mossa sbagliata
  if (!sf) return;
  libera = null;
  sf.finita = false;
  cg.setAutoShapes([]);
  turnoMio();
}
// ───────────────────────── «Perché?»: dopo un errore guardi la posizione con Stockfish ─────────────────────────
// Rimette sulla scacchiera la mossa sbagliata, fa vedere come risponde l'avversario e ti lascia
// muovere entrambi i colori: la freccia azzurra è sempre la mossa migliore di Stockfish.
let libera = null;
const inLibera = () => !!libera && libera.gara === gara;
const votoParole = (cp) => (Math.abs(cp) >= 9000 ? `matto in arrivo per il ${cp > 0 ? 'Bianco' : 'Nero'}` : `${cp > 0 ? '+' : ''}${(cp / 100).toFixed(1)} · ${cp > 60 ? 'meglio il Bianco' : cp < -60 ? 'meglio il Nero' : 'pari'}`);
async function perche(torna, e = sf?.errore) {
  if (!e || inLibera()) return;
  const L = libera = { gara, torna, base: g.history().length, n: 0 };
  try { g.move(e.san); } catch { libera = null; return; }
  cg.setAutoShapes([]);
  mostra(true);
  bottoniLibera();
  scrivi('info', 'Stockfish sta guardando…', [`Sulla scacchiera c’è la tua mossa: ${inParole(e)}.`]);
  $('motore').textContent = 'Stockfish: ragiona…';
  // come continua: la risposta dell'avversario e le due o tre mosse dopo
  const h = new Chess(g.fen()), parole = [];
  let prima = null, voto = null;
  for (let i = 0; i < 4 && !h.isGameOver(); i++) {
    const v = await valuta(h.fen(), 'go depth 16 movetime 700');
    if (libera !== L || !inLibera() || L.n) return;
    if (!v?.migliore) break;
    if (i === 0) { prima = v.migliore; voto = numero(v); }
    let m;
    try { m = h.move({ from: v.migliore.slice(0, 2), to: v.migliore.slice(2, 4), promotion: v.migliore[4] }); } catch { break; }
    parole.push(`${i % 2 === 0 ? 'lui' : 'tu'}: ${inParole(m)}`);
  }
  if (!prima) return;
  const r = mossaDaUci(g.fen(), prima);
  cg.setAutoShapes([freccia(prima, 'red')]);
  $('motore').textContent = `Stockfish: ${votoParole(voto)}`;
  scrivi('errore', `Ecco perché: l’avversario risponde ${r ? inParole(r) : ''} (freccia rossa)`, [
    parole.length > 1 ? `La sequenza → ${parole.join(' · ')}.` : '',
    'Ora muovi tu, entrambi i colori: la freccia azzurra è la mossa migliore di Stockfish.',
  ].filter(Boolean));
}
// senza una mossa sbagliata da rivedere: apre la posizione (quella sulla scacchiera, o "fen") con Stockfish acceso
// torna = cosa fare con «Torna all'esercizio» · avanti = { testo, fn } del bottone verde
function apriLibera(torna, fen, avanti) {
  if (inLibera()) return;
  gara++;
  if (fen) g = new Chess(fen);
  libera = { gara, torna, avanti, base: g.history().length, n: 0 };
  cg.setAutoShapes([]);
  mostra(true);
  bottoniLibera();
  guardaLibera();
}
function bottoniLibera() {
  const avanti = libera.avanti || { testo: 'Posizione nuova →', fn: () => modo.nuova() };
  azioni([
    { testo: '← Indietro', tasto: 'arrowleft', breve: 'indietro', fn: () => { if (!inLibera() || g.history().length <= libera.base) return; g.undo(); libera.n++; mostra(true); guardaLibera(); } },
    libera.torna && { testo: '↩ Torna all’esercizio', tasto: 'r', breve: 'esercizio', fn: esciLibera },
    { testo: avanti.testo, primario: true, fn: avanti.fn },
  ]);
}
function esciLibera() {
  if (!inLibera()) return;
  const L = libera;
  while (g.history().length > L.base) g.undo();
  libera = null;
  $('motore').textContent = '';
  L.torna();
}
function mossaLibera(o, d) {
  let m;
  try { m = g.move({ from: o, to: d, promotion: 'q' }); } catch { m = null; }
  mostra(true);
  if (!m) return;
  libera.n++;
  guardaLibera();
}
async function guardaLibera() {
  const L = libera, n = L.n, fen = g.fen();
  cg.setAutoShapes([]);
  if (g.isGameOver()) { $('motore').textContent = g.isCheckmate() ? 'Scacco matto' : 'Patta'; scrivi('info', g.isCheckmate() ? 'Scacco matto' : 'Patta', []); return; }
  $('motore').textContent = 'Stockfish: ragiona…';
  const v = await valuta(fen, 'go depth 16 movetime 700');
  if (libera !== L || !inLibera() || L.n !== n || !v?.migliore) return;
  cg.setAutoShapes([freccia(v.migliore, 'blue')]);
  const m = mossaDaUci(fen, v.migliore);
  $('motore').textContent = `Stockfish: ${votoParole(numero(v))}`;
  scrivi('info', `Tocca al ${COLORE[g.turn()]}: la migliore è ${m ? inParole(m) : ''}`, ['Freccia azzurra = mossa migliore di Stockfish. Muovi tu entrambi i colori.', `Valutazione: ${votoParole(numero(v))}.`]);
}
async function aiutoSfida() {
  if (!sf || sf.finita || g.turn() !== sf.cfg.io) return;
  const t = gara, fen = g.fen();
  sf.aiuti = (sf.aiuti || 0) + 1;
  const v = await (sf.pre || valuta(fen, sf.cfg.limite));
  if (t !== gara || g.fen() !== fen || !v?.migliore) return;
  cg.setAutoShapes([freccia(v.migliore, 'blue')]);
  const m = mossaDaUci(fen, v.migliore);
  if (m) scrivi('info', `💡 ${maiuscola(inParole(m))}`, ['È la mossa migliore secondo Stockfish (freccia azzurra).']);
}

// ═════════════════════════ 1. È sicura? ═════════════════════════
const sicura = {
  id: 'sicura', icona: '🛡', nome: 'È sicura?', desc: 'una tua mossa vera: regala un pezzo o no?',
  pool: null, viste: new Set(), q: null,
  prepara() {
    // quanti punti perdi davvero: quello che ti prende, meno quello che riprendi e quello che avevi preso tu
    const punti = (e) => {
      try {
        const mia = new Chess(e.fen).move({ from: e.giocata.from, to: e.giocata.to, promotion: e.giocata.promotion || undefined });
        const h = new Chess(e.fenDopo);
        const r = h.move({ from: e.valDopo.migliore.slice(0, 2), to: e.valDopo.migliore.slice(2, 4), promotion: e.valDopo.migliore[4] });
        if (!r.captured) return 1;
        const persi = h.isAttacked(r.to, e.colore) ? PUNTI[r.captured] - PUNTI[r.piece] : PUNTI[r.captured];
        return persi - (mia.captured ? PUNTI[mia.captured] : 0);
      } catch { return 1; }
    };
    const no = Object.values(leggiEsercizi()).filter((e) => e.tipo === 'materiale' && e.valDopo?.migliore)
      .map((e) => {
        // la prima presa non basta (es. scacco che poi fa cadere anche la torre): conta anche
        // quanto scende la valutazione di Stockfish, che vede tutta la sequenza
        const subito = punti(e);
        const segno = e.colore === 'w' ? 1 : -1;
        const calo = e.valPrima && e.valDopo ? Math.min(2000, segno * (numero(e.valPrima) - numero(e.valDopo))) / 100 : 0;
        const p = Math.max(subito, calo >= 3 ? Math.round(calo) : 0);
        return { id: e.id, fen: e.fen, mossa: e.giocata, esito: p >= 2 ? 'pezzo' : 'pedone', punti: p, subito, risposta: e.valDopo.migliore, colore: e.colore, titolo: e.titolo };
      });
    // le mosse sicure si ricavano una volta sola per pagina: subito dalle 40 partite più recenti,
    // poi un po' alla volta da tutte le altre, senza bloccare la scacchiera
    if (!this.si) {
      this.si = [];
      const partite = leggi('scacchi-revisione-v1:partite', []);
      const aggiungi = (s) => {
        let p;
        try { p = leggiPgn(s.pgn); } catch { return; }
        if (!s.val || s.val.length !== p.mosse.length + 1) return;
        const io = s.colore[0];
        const cand = [];
        p.mosse.forEach((m, i) => {
          if (m.colore !== io || i < 10) return;
          // mossa sicura = non ha fatto scendere (quasi) la probabilità di vincere
          let persa;
          try { persa = wp(s.val[i], io) - wp(s.val[i + 1], io); } catch { return; }
          if (persa >= 5) return;
          const classe = s.val[i].migliore === m.from + m.to + (m.promotion || '') ? 'migliore' : persa < 2 ? 'ottima' : 'buona';
          const prende = m.san.includes('x');
          cand.push({ id: `${s.id}|${i}`, fen: m.prima, dopo: m.dopo, mossa: { from: m.from, to: m.to, promotion: m.promotion || '' }, esito: 'sicura', colore: io, titolo: s.titolo, classe, prende });
        });
        // tengo 3 mosse per partita, preferendo quelle che «sembrano» rischiose (casa attaccata o presa)
        const pochi = mescola(cand).slice(0, 12);
        for (const c of pochi) { c.attaccata = new Chess(c.dopo).isAttacked(c.mossa.to, io === 'w' ? 'b' : 'w'); c.bella = c.attaccata || c.prende; }
        this.si.push(...pochi.sort((a, b) => b.bella - a.bella).slice(0, 3));
      };
      partite.slice(0, 6).forEach(aggiungi);
      let k = 6;
      const altre = () => { partite.slice(k, k + 2).forEach(aggiungi); k += 2; if (k < partite.length) setTimeout(altre, 200); };
      if (partite.length > 6) setTimeout(altre, 800);
    }
    const si = this.si;
    this.pool = { si, pedone: no.filter((x) => x.esito === 'pedone'), pezzo: no.filter((x) => x.esito === 'pezzo') };
  },
  avvia() {
    sotto('', [], null, () => {});
    opzioni([]);
    $('orologio').hidden = true;
    this.prepara();   // ogni volta: così entrano subito le partite analizzate nel frattempo
    this.prossima();
  },
  statistiche() {
    const d = dati.sicura;
    stat([['Giuste', `${d.ok || 0}/${d.tot || 0}`], ['Serie', d.serie || 0], ['Record', d.record || 0]]);
  },
  prossima() {
    gara++;
    this.statistiche();
    const { si, pedone, pezzo } = this.pool;
    if (!si.length || !(pedone.length + pezzo.length)) {
      g = new Chess(); mostra(false); cg.setAutoShapes([]);
      info('🛡 È sicura?', 'Servono le tue partite analizzate');
      scrivi('info', 'Ancora niente da mostrare', ['Questa modalità usa le mosse delle tue partite vere.', 'Vai in «I miei errori» e premi ▶ Analizza: dopo le prime partite torna qui.']);
      azioni([{ testo: 'Vai a I miei errori →', primario: true, fn: () => { location.href = 'errori.html'; } }]);
      return;
    }
    // 40% sicure, il resto diviso tra «perdi un pedone» e «perdi un pezzo» (se ci sono)
    const pesca = () => { const r = Math.random(); const no = r < 0.7 ? (pedone.length ? pedone : pezzo) : (pezzo.length ? pezzo : pedone); return r < 0.4 ? si : no; };
    let lista = pesca().filter((x) => !this.viste.has(x.id));
    if (!lista.length) lista = [...si, ...pedone, ...pezzo].filter((x) => !this.viste.has(x.id));
    if (!lista.length) { this.viste.clear(); lista = pesca(); }
    // quelle sbagliate tornano dopo qualche domanda
    this.n = (this.n || 0) + 1;
    // mai due ripetizioni di fila: tra una e l'altra c'è sempre una domanda nuova
    const daRifare = this.ripetuta ? -1 : (this.rifare ||= []).findIndex((x) => x.quando <= this.n);
    this.ripetuta = daRifare >= 0;
    const q = this.q = daRifare >= 0 ? this.rifare.splice(daRifare, 1)[0].q : caso(lista);
    q.fatta = false;
    this.viste.add(q.id);
    g = new Chess(q.fen);
    orienta(q.colore);
    mostra(false);
    cg.setAutoShapes([freccia(q.mossa.from + q.mossa.to, 'blue')]);
    const m = mossaDaUci(q.fen, q.mossa.from + q.mossa.to + (q.mossa.promotion || ''));
    info('🛡 È sicura?', `Giochi col ${COLORE[q.colore]}`, q.titolo || '', '<div class="es-domanda">Stai per giocare <b></b> (freccia azzurra).<br>Controlla cosa può prendere l\'avversario dopo.</div>');
    $('es-info').querySelector('.es-domanda b').textContent = inParole(m);
    scrivi('info', 'Questa mossa è sicura?', ['Sicura = non perdi materiale.', 'Perdi un pedone = dopo, l\'avversario guadagna 1 punto.', 'Perdi un pezzo = guadagna 2 punti o più (cavallo, alfiere, torre, donna, o uno scambio in perdita).']);
    azioni([
      { testo: '✅ Sicura', classe: 'si largo', tasto: '1', breve: 'sicura', fn: () => this.rispondi('sicura') },
      { testo: '♟ Perdi un pedone', classe: 'no', tasto: '2', breve: 'pedone', fn: () => this.rispondi('pedone') },
      { testo: '❌ Perdi un pezzo', classe: 'no', tasto: '3', breve: 'pezzo', fn: () => this.rispondi('pezzo') },
    ]);
  },
  rispondi(detto) {
    const q = this.q;
    if (!q || q.fatta) return;
    q.fatta = true;
    const giusto = detto === q.esito;
    const quasi = !giusto && detto !== 'sicura' && q.esito !== 'sicura';   // hai visto il pericolo, ma non quanto era grave
    const d = dati.sicura;
    d.tot = (d.tot || 0) + 1;
    if (giusto) { d.ok = (d.ok || 0) + 1; d.serie = (d.serie || 0) + 1; d.record = Math.max(d.record || 0, d.serie); } else d.serie = 0;
    salva();
    this.statistiche();
    if (!giusto) (this.rifare ||= []).push({ q, quando: (this.n || 0) + 4 });
    lampo(giusto ? 'verde' : 'giallo'); suona(giusto ? 'giusto' : 'errore');
    muoviUci(q.mossa.from + q.mossa.to + (q.mossa.promotion || ''));
    mostra(false);
    const righe = [];
    if (q.esito === 'sicura') {
      cg.setAutoShapes([]);
      righe.push(`Era sicura: Stockfish la giudica «${CLASSI[q.classe].nome}».`);
      if (q.attaccata) righe.push('La casa di arrivo è attaccata, ma il pezzo è difeso oppure lo scambio è alla pari.');
    } else {
      const r = mossaDaUci(g.fen(), q.risposta);
      cg.setAutoShapes([freccia(q.risposta, 'red')]);
      righe.push(q.esito === 'pezzo' ? `Perdevi un pezzo: circa ${q.punti >= 20 ? 'tutto (arriva il matto)' : q.punti + ' punti di materiale'}.` : 'Perdevi un pedone (1 punto).');
      if (r) righe.push(`L'avversario risponde: ${inParole(r)} (freccia rossa).`);
      if (q.esito === 'pezzo' && q.subito < 2) righe.push('Con la prima presa perdi poco, ma non finisce lì: nelle mosse dopo cade altro materiale (per esempio uno scacco che attacca anche un altro pezzo).');
    }
    scrivi(giusto ? 'ok' : quasi ? 'quasi' : 'errore', giusto ? 'Giusto!' : quasi ? 'Quasi: il pericolo c\'era, ma di un\'altra misura' : 'Sbagliato', righe);
    azioni([
      { testo: '🔍 Guarda con Stockfish', classe: 'largo', tasto: 'p', breve: 'stockfish', fn: () => apriLibera(null, null, { testo: 'Prossima →', fn: () => this.prossima() }) },
      { testo: 'Prossima →', primario: true, fn: () => this.prossima() },
    ]);
    if (q.esito === 'pezzo' && q.subito < 2) this.seguito(q, giusto ? 'ok' : quasi ? 'quasi' : 'errore', giusto ? 'Giusto!' : quasi ? 'Quasi: il pericolo c’era, ma di un’altra misura' : 'Sbagliato', righe);
  },
  // quando il danno arriva dopo la prima presa, faccio vedere le mosse che seguono
  async seguito(q, classe, titolo, righe) {
    const t = gara;
    try {
      const h = new Chess(g.fen());
      const gioca = (u) => h.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const parole = [];
      gioca(q.risposta);
      for (let i = 0; i < 4 && !h.isGameOver(); i++) {
        const v = await valuta(h.fen(), 'go depth 14 movetime 500');
        if (t !== gara || !v?.migliore) return;
        const m = gioca(v.migliore);
        parole.push(`${i % 2 === 0 ? 'tu' : 'lui'}: ${inParole(m)}`);
        if (i % 2 === 1 && m.captured && m.captured !== 'p') break;   // ecco il pezzo che cade
      }
      if (t !== gara || parole.length < 2) return;
      scrivi(classe, titolo, [...righe.slice(0, -1), `Ecco come continua → ${parole.join(' · ')}.`]);
    } catch { /* resta la spiegazione breve */ }
  },
};

// ═════════════════════════ 2. Tattiche a tema ═════════════════════════
const TEMI = {
  misto: { icona: '🔀', nome: 'Tutti i temi', cosa: 'Trova la mossa migliore.' },
  matto1: { icona: '♚', nome: 'Matto in 1', cosa: 'Dai scacco matto in una mossa.' },
  matto2: { icona: '♛', nome: 'Matto in 2', cosa: 'Dai scacco matto in due mosse.' },
  indifeso: { icona: '💰', nome: 'Pezzo indifeso', cosa: 'C\'è un pezzo da prendere gratis: trovalo.' },
  forchetta: { icona: '🍴', nome: 'Forchetta', cosa: 'Attacca due pezzi insieme con una mossa sola.' },
  inchiodatura: { icona: '📌', nome: 'Inchiodatura', cosa: 'Attacca un pezzo che non può spostarsi, perché dietro ce n\'è uno più importante.' },
};
const tattiche = {
  id: 'tattiche', icona: '🎯', nome: 'Tattiche a tema', desc: 'matto in 1, matto in 2, forchetta, inchiodatura…',
  tema: dati.tattiche.tema || 'matto1', es: null, passo: 0, sbagliato: false, finito: false,
  elenco() { return TATTICHE.filter((x) => this.tema === 'misto' || x.t === this.tema); },
  menu() {
    const fatti = dati.tattiche.fatti || {};
    sotto('Scegli il tema', Object.entries(TEMI).filter(([id]) => id === 'misto' || TATTICHE.some((x) => x.t === id)).map(([id, t]) => {
      const tutti = TATTICHE.filter((x) => id === 'misto' || x.t === id);
      return { id, icona: t.icona, nome: t.nome, quanti: `<b>${tutti.filter((x) => fatti[x.id] === 1).length}</b>/${tutti.length}` };
    }), this.tema, (id) => { this.tema = dati.tattiche.tema = id; salva(); this.prossimo(); });
    const tutti = this.elenco();
    stat([['Risolti al primo colpo', `${tutti.filter((x) => fatti[x.id] === 1).length}/${tutti.length}`], ['Da rifare', tutti.filter((x) => fatti[x.id] === 0).length]]);
  },
  avvia() { opzioni([]); $('orologio').hidden = true; this.prossimo(); },
  prossimo() {
    gara++;
    const fatti = dati.tattiche.fatti ||= {};
    const tutti = this.elenco();
    const nuovi = tutti.filter((x) => fatti[x.id] == null && x.id !== this.es?.id);
    const rifare = tutti.filter((x) => fatti[x.id] === 0 && x.id !== this.es?.id);
    const e = this.es = nuovi[0] && this.tema !== 'misto' ? nuovi[0] : nuovi.length ? caso(nuovi) : rifare.length ? caso(rifare) : caso(tutti);
    this.passo = 0; this.sbagliato = false; this.finito = false;
    this.menu();
    g = new Chess(e.fen);
    orienta(g.turn());
    mostra(true);
    cg.setAutoShapes([]);
    const t = TEMI[e.t];
    info(`${t.icona} ${t.nome}`, `Tocca al ${COLORE[g.turn()]}`, fatti[e.id] === 1 ? '✅ Già risolto' : fatti[e.id] === 0 ? '🔁 Da rifare' : '🆕 Nuovo');
    scrivi('info', t.cosa, []);
    azioni([
      { testo: '💡 Soluzione', tasto: 'h', breve: 'soluzione', fn: () => this.soluzione() },
      { testo: 'Salta →', primario: true, fn: () => this.prossimo() },
    ]);
  },
  async mossa(o, d) {
    const e = this.es;
    if (this.finito) return;
    const attesa = e.sol[this.passo];
    const ultima = this.passo === e.sol.length - 1;
    let m;
    try { m = g.move({ from: o, to: d, promotion: attesa[4] || 'q' }); } catch { m = null; }
    if (!m) { mostra(true); return; }
    // nelle forchette in due tempi, alla fine va bene qualsiasi pezzo che prenda nella casa giusta
    const giusta = m.from + m.to === attesa.slice(0, 4) || (ultima && e.t.startsWith('matto') && g.isCheckmate())
      || (ultima && this.passo > 0 && e.t === 'forchetta' && m.captured && m.to === attesa.slice(2, 4));
    if (!giusta) {
      if (!this.sbagliato) { this.sbagliato = true; (dati.tattiche.fatti ||= {})[e.id] = 0; salva(); this.menu(); }
      lampo('giallo'); suona('errore');
      mostra(false);
      const t = gara;
      scrivi('errore', 'Non è questa', [`${maiuscola(inParole(m))} non è la mossa migliore: riprova.`]);
      await pausa(650);
      if (t !== gara) return;
      g.undo();
      mostra(true);
      return;
    }
    cg.setAutoShapes([]);
    if (!ultima) {
      mostra(false, true);
      const forca = e.t === 'forchetta' && e.b;
      scrivi('ok', forca ? 'Forchetta!' : 'Giusta! Continua…', forca ? [this.spiegaForchetta(), 'Ora guarda cosa fa l’avversario e prendi il pezzo.'] : []);
      if (forca) cg.setAutoShapes(e.b.map((c) => ({ orig: c, brush: 'red' })));
      const t = gara;
      this.passo += 2;
      await pausa(forca ? 1700 : 450);
      if (t !== gara) return;
      cg.setAutoShapes([]);
      muoviUci(e.sol[this.passo - 1]);
      mostra(true);
      return;
    }
    this.fine(true);
  },
  fine(risolto) {
    const e = this.es;
    this.finito = true;
    mostra(false);
    const fatti = dati.tattiche.fatti ||= {};
    if (risolto && !this.sbagliato) fatti[e.id] = 1; else fatti[e.id] = 0;
    salva();
    this.menu();
    const righe = [];
    const pezzoIn = (c) => { const p = g.get(c); return p ? `${NOME[p.type]} in ${c}` : c; };
    if (e.t === 'forchetta' && e.b) {
      righe.push(this.spiegaForchetta());
      if (e.sol.length > 1) righe.push('Poi hai preso il pezzo: è questo il guadagno della forchetta.');
      else cg.setAutoShapes(e.b.map((c) => ({ orig: c, brush: 'red' })));
    }
    else if (e.t === 'inchiodatura' && e.b) { righe.push(g.get(e.b[1])?.type === 'k' ? `Inchiodatura: ${pezzoIn(e.b[0])} non può muoversi, perché dietro c’è il re.` : `Inchiodatura: se ${pezzoIn(e.b[0])} si sposta, prendi ${pezzoIn(e.b[1])} che sta dietro e vale di più.`); cg.setAutoShapes(e.b.map((c) => ({ orig: c, brush: 'red' }))); }
    else if (e.t === 'indifeso') righe.push('Quel pezzo non era difeso (o valeva più del tuo): si prende gratis.');
    else if (e.t.startsWith('matto')) righe.push('Scacco matto: il re è sotto scacco e non ha case dove andare.');
    if (risolto) { lampo('verde'); suona(this.sbagliato ? 'giusto' : 'festa'); }
    scrivi(risolto ? 'ok' : 'info', risolto ? (this.sbagliato ? 'Trovata (non al primo colpo: tornerà)' : 'Giusto al primo colpo!') : 'Ecco la soluzione', righe);
    const rifai = () => { const x = this.es; this.es = null; this.avviaStesso(x); };
    azioni([
      { testo: '🔍 Prova le tue mosse con Stockfish', classe: 'largo', tasto: 'p', breve: 'stockfish', fn: () => apriLibera(rifai, e.fen, { testo: 'Prossimo →', fn: () => this.prossimo() }) },
      { testo: '↺ Rifai', fn: rifai },
      { testo: 'Prossimo →', primario: true, fn: () => this.prossimo() },
    ]);
  },
  // i nomi dei pezzi attaccati vanno letti nella posizione subito dopo la forchetta
  spiegaForchetta() {
    const e = this.es, h = new Chess(e.fen), u = e.sol[0];
    try { h.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return ''; }
    const pezzi = e.b.map((c) => ({ c, p: h.get(c) })).filter((x) => x.p);
    const nome = (x) => `${NOME[x.p.type]} in ${x.c}`;
    const re = pezzi.find((x) => x.p.type === 'k'), altri = pezzi.filter((x) => x.p.type !== 'k');
    if (re && altri.length) return `Forchetta con scacco: dai scacco al re e insieme attacchi ${altri.map(nome).join(' e ')}. Il re deve pensare a sé: l’altro pezzo resta lì da prendere.`;
    return `Forchetta: attacchi insieme ${pezzi.map(nome).join(' e ')}. L’avversario può salvarne uno solo.`;
  },
  avviaStesso(x) {
    const prima = dati.tattiche.fatti?.[x.id];
    this.prossimo();
    // rimetto proprio quell'esercizio
    this.es = x; this.passo = 0; this.finito = false; this.sbagliato = prima === 0;
    g = new Chess(x.fen); orienta(g.turn()); mostra(true); cg.setAutoShapes([]);
    const t = TEMI[x.t];
    info(`${t.icona} ${t.nome}`, `Tocca al ${COLORE[g.turn()]}`, '↺ Rifai');
    scrivi('info', t.cosa, []);
  },
  async soluzione() {
    const e = this.es;
    if (this.finito) return;
    this.sbagliato = true;
    const t = ++gara;          // annulla una risposta dell'avversario ancora in arrivo
    this.finito = true;
    g = new Chess(e.fen);
    mostra(false);
    for (const uci of e.sol) {
      cg.setAutoShapes([freccia(uci, 'green')]);
      await pausa(700);
      if (t !== gara) return;
      muoviUci(uci);
      mostra(false);
    }
    this.finito = false;
    this.fine(false);
  },
};

// ═════════════════════════ 3. Matti di base ═════════════════════════
const MATTI = {
  donna: { icona: '♛', nome: 'Donna e re', pezzi: ['Q'], idea: 'Con la donna chiudi il re in una «scatola» sempre più piccola, senza dare scacchi inutili. Quando è sul bordo, avvicina il tuo re e dai matto. Attento allo stallo: lasciagli sempre una casa finché non sei pronto.' },
  torre: { icona: '♜', nome: 'Torre e re', pezzi: ['R'], idea: 'La torre taglia il re su una riga. Porta il tuo re di fronte al suo (un cavallo di distanza aiuta): quando i due re sono uno di fronte all\'altro, scacco di torre e il re arretra di una riga.' },
  torri: { icona: '♜♜', nome: 'Due torri', pezzi: ['R', 'R'], idea: 'La «scala»: una torre chiude una riga, l\'altra dà scacco sulla riga accanto. Poi si scambiano, una riga alla volta, fino al bordo. Tieni le torri lontane dal re.' },
  donnatorre: { icona: '♛♜', nome: 'Donna e torre', pezzi: ['Q', 'R'], idea: 'Come la scala con due torri, ma più veloce: un pezzo chiude la riga, l\'altro dà scacco su quella accanto.' },
};
function posizioneMatto(pezzi) {
  for (;;) {
    const case_ = mescola(Array.from({ length: 64 }, (_, i) => i)).slice(0, pezzi.length + 2);
    const b = Array(64).fill('');
    // re nero verso il centro: così c'è da lavorare
    const centro = [18, 19, 20, 21, 26, 27, 28, 29, 34, 35, 36, 37, 42, 43, 44, 45];
    case_[0] = caso(centro);
    if (new Set(case_).size !== case_.length) continue;
    b[case_[0]] = 'k'; b[case_[1]] = 'K';
    pezzi.forEach((p, i) => { b[case_[i + 2]] = p; });
    let fen = '';
    for (let r = 0; r < 8; r++) {
      let vuote = 0;
      for (let f = 0; f < 8; f++) { const p = b[r * 8 + f]; if (!p) vuote++; else { if (vuote) fen += vuote; vuote = 0; fen += p; } }
      if (vuote) fen += vuote;
      if (r < 7) fen += '/';
    }
    try {
      const nero = new Chess(fen + ' b - - 0 1');
      if (nero.inCheck() || nero.moves({ verbose: true }).some((m) => m.captured)) continue;   // niente scacco e niente pezzi in presa
      const bianco = new Chess(fen + ' w - - 0 1');
      if (bianco.inCheck() || bianco.isGameOver() || bianco.moves().some((m) => m.endsWith('#'))) continue;
      return fen + ' w - - 0 1';
    } catch { /* posizione non valida (re vicini): riprovo */ }
  }
}
const matti = {
  id: 'matti', icona: '♚', nome: 'Matti di base', desc: 'dai matto al re solo: per non buttare le partite vinte',
  tipo: dati.matti.tipo || 'donna', fen: null,
  menu() {
    sotto('Scegli i pezzi', Object.entries(MATTI).map(([id, t]) => ({ id, icona: '', nome: `${t.icona} ${t.nome}`, quanti: dati.matti[id]?.vinti ? `<b>${dati.matti[id].vinti}</b> ✓` : '' })), this.tipo,
      (id) => { this.tipo = dati.matti.tipo = id; salva(); this.nuova(); });
    const d = dati.matti[this.tipo] || {};
    stat([['Matti dati', d.vinti || 0], ['Record', d.record ? `${d.record} mosse` : '–'], ['Stalli', d.stalli || 0]]);
  },
  avvia() { opzioni([]); $('orologio').hidden = true; this.nuova(); },
  nuova(stessa) {
    const t = MATTI[this.tipo];
    if (!stessa || !this.fen) this.fen = posizioneMatto(t.pezzi);
    this.menu();
    info(`♚ Matti di base · ${t.nome}`, 'Dai scacco matto al re nero', 'Stockfish difende nel modo migliore.', '<div class="es-idea"></div>');
    $('es-info').querySelector('.es-idea').textContent = t.idea;
    scrivi('info', 'Tocca a te (Bianco)', ['Conta le mosse: prova a fare meglio del tuo record.']);
    this.bottoni();
    avviaSfida({
      fen: this.fen, io: 'w', controlla: false, limite: 'go depth 18 movetime 500',
      rispondi: (fen) => bot(fen, 20, 250),
      dopoMia: () => { $('motore').textContent = `Mosse: ${sf.mosse}`; },
      fine: (tipo) => this.fine(tipo),
    });
    $('motore').textContent = 'Mosse: 0';
  },
  bottoni(fine) {
    azioni([
      !fine && { testo: '💡 Aiuto', tasto: 'h', breve: 'aiuto', fn: aiutoSfida },
      fine && { testo: '🔍 Rivedi con Stockfish', classe: 'largo', tasto: 'p', breve: 'stockfish', fn: () => apriLibera(() => this.nuova(true), this.fen) },
      { testo: '↺ Stessa posizione', tasto: 'r', breve: 'ricomincia', fn: () => this.nuova(true) },
      { testo: 'Posizione nuova →', primario: true, fn: () => this.nuova() },
    ]);
  },
  fine(tipo) {
    const d = dati.matti[this.tipo] ||= {};
    if (tipo === 'matto') {
      d.vinti = (d.vinti || 0) + 1;
      const nuovoRecord = !sf.aiuti && (!d.record || sf.mosse < d.record);
      if (nuovoRecord) d.record = sf.mosse;
      scrivi('ok', `Scacco matto in ${sf.mosse} mosse!`, [sf.aiuti ? 'Con l’aiuto: non vale per il record.' : nuovoRecord ? '🏆 Nuovo record.' : `Il tuo record è ${d.record} mosse.`]);
    } else if (tipo === 'stallo') {
      d.stalli = (d.stalli || 0) + 1;
      lampo('giallo'); suona('errore');
      scrivi('errore', 'Stallo: è patta!', ['Il re nero non è sotto scacco ma non ha più mosse.', 'Prima di muovere controlla sempre che gli resti una casa, oppure dai scacco.']);
    } else {
      lampo('giallo'); suona('errore');
      scrivi('errore', 'Patta', ['Hai perso un pezzo oppure la posizione si è ripetuta: così non si vince più.']);
    }
    salva();
    this.menu();
    this.bottoni(true);
  },
};

// ═════════════════════════ 4. Converti il vantaggio ═════════════════════════
const LIVELLI = { facile: ['Facile', 2], medio: ['Medio', 8], difficile: ['Difficile (massimo)', 20] };
const converti = {
  id: 'converti', icona: '📈', nome: 'Converti il vantaggio', desc: 'hai un pezzo in più: vinci contro Stockfish',
  pool: null, pos: null, inizio: 0,
  prepara() {
    const mie = this.mie = [];
    const partite = leggi('scacchi-revisione-v1:partite', []).slice(0, 120);
    const guarda = (s) => {
      let p;
      try { p = leggiPgn(s.pgn); } catch { return; }
      if (!s.val || s.val.length !== p.mosse.length + 1) return;
      const io = s.colore[0], segno = io === 'w' ? 1 : -1;
      const ok = (i) => s.val[i] && s.val[i].matto == null && !s.val[i].fine && segno * s.val[i].cp >= 300 && segno * s.val[i].cp <= 900;
      const i = p.mosse.findIndex((m, k) => k >= 20 && m.colore === io && ok(k) && ok(k + 2));
      if (i >= 0 && !new Chess(p.mosse[i].prima).inCheck()) mie.push({ fen: p.mosse[i].prima, io, titolo: `Dalla tua partita: ${s.titolo}` });
    };
    // subito le partite più recenti, le altre un po' alla volta per non bloccare la pagina
    partite.slice(0, 8).forEach(guarda);
    let k = 8;
    const altre = () => { partite.slice(k, k + 2).forEach(guarda); k += 2; if (k < partite.length) setTimeout(altre, 200); };
    if (partite.length > 8) setTimeout(altre, 800);
    this.altre = mescola(VANTAGGI.map((fen) => ({ fen, io: fen.split(' ')[1], titolo: 'Posizione di allenamento' })));
    this.viste = new Set();
    this.pool = true;
  },
  // la prossima posizione non ancora vista: prima quelle dalle tue partite
  pesca() {
    const tutte = [...this.mie, ...this.altre];
    if (!tutte.length) return null;
    let x = tutte.find((p) => !this.viste.has(p.fen));
    if (!x) { this.viste.clear(); x = tutte[0]; }
    this.viste.add(x.fen);
    return x;
  },
  avvia() {
    sotto('', [], null, () => {});
    $('orologio').hidden = true;
    if (!this.pool) this.prepara();
    opzioni([{ id: 'liv', nome: 'Stockfish', valore: dati.converti.livello || 'facile', voci: Object.entries(LIVELLI).map(([k, v]) => [k, v[0]]), cambia: (v) => { dati.converti.livello = v; salva(); } }]);
    this.nuova();
  },
  statistiche() { stat([['Vinte', dati.converti.vinte || 0], ['Giocate', dati.converti.giocate || 0]]); },
  nuova(stessa) {
    if (!stessa || !this.pos) this.pos = this.pesca();
    if (!this.pos) { info('📈 Converti il vantaggio', 'Nessuna posizione'); return; }
    const p = this.pos;
    this.inizio = null; this.contata = false;
    this.statistiche();
    info('📈 Converti il vantaggio', `Giochi col ${COLORE[p.io]}: sei in vantaggio`, p.titolo, '<div class="es-idea">Come si vince con un pezzo in più: cambia i pezzi (non i pedoni), non regalare niente, tieni il re al sicuro e porta un pedone a promozione.</div>');
    scrivi('info', 'Tocca a te', ['Vinci la partita. Se butti via il vantaggio ti fermo e ti mostro la mossa giusta.']);
    this.bottoni();
    avviaSfida({
      fen: p.fen, io: p.io, controlla: true, limite: 'go depth 15 movetime 700',
      rispondi: (fen) => bot(fen, LIVELLI[dati.converti.livello || 'facile'][1], 300),
      giudica: (dopo, prima) => {
        if (this.inizio == null) this.inizio = prima ?? dopo;
        $('motore').textContent = `Vantaggio: ${dopo >= 9000 ? 'matto in arrivo' : (dopo >= 0 ? '+' : '') + (dopo / 100).toFixed(1)}`;
        if (dopo < 100) return { perso: true, testo: dopo < -100 ? 'Ora sei tu in svantaggio' : 'Hai perso il vantaggio' };
        if (sf.mosse >= 3 && dopo >= Math.max(900, this.inizio + 400)) return { vinto: true };
        if (prima != null && prima - dopo >= 200 && prima < 9000) return { avviso: 'Attento: hai perso un po\' di vantaggio', righe: ['Sei ancora avanti, ma c\'era di meglio.'] };
        return null;
      },
      bene: () => scrivi('ok', 'Bene, vantaggio tenuto', ['Continua così.']),
      fine: (tipo, testo, righe) => this.fine(tipo, testo, righe),
    });
  },
  bottoni(dopo) {
    azioni([
      dopo === 'perso' && { testo: '🔍 Perché? Guarda con Stockfish', classe: 'largo', tasto: 'p', breve: 'perché', fn: () => perche(() => { scrivi('info', 'Riprova', ['Gioca una mossa diversa.']); this.bottoni(); riprova(); }) },
      dopo === 'perso' && { testo: '↩ Riprova la mossa', classe: 'largo', tasto: 'r', breve: 'riprova', fn: () => { scrivi('info', 'Riprova', ['Gioca una mossa diversa.']); this.bottoni(); riprova(); } },
      dopo === 'vinto' && { testo: '▶ Continua fino al matto', classe: 'largo', fn: () => { sf.finita = false; sf.libera = true; scrivi('info', 'Continua', ['Ora non ti fermo più: dai matto.']); this.bottoni(); if (g.turn() === sf.cfg.io) turnoMio(); else turnoSuo(gara); } },
      !dopo && { testo: '💡 Aiuto', tasto: 'h', breve: 'aiuto', fn: aiutoSfida },
      { testo: '↺ Da capo', fn: () => this.nuova(true) },
      { testo: 'Posizione nuova →', primario: true, fn: () => this.nuova() },
    ]);
  },
  conta(vinta) {
    if (this.contata) return;
    this.contata = true;
    dati.converti.giocate = (dati.converti.giocate || 0) + 1;
    if (vinta) dati.converti.vinte = (dati.converti.vinte || 0) + 1;
    salva();
    this.statistiche();
  },
  fine(tipo, testo, righe = []) {
    if (tipo === 'vinto' || tipo === 'matto') {
      this.conta(true);
      scrivi('ok', tipo === 'matto' ? 'Scacco matto! Partita vinta' : 'Vantaggio convertito ✓', tipo === 'matto' ? [] : ['Ora il vantaggio è decisivo. Se vuoi, continua fino al matto.']);
      this.bottoni(tipo === 'vinto' ? 'vinto' : 'fine');
    } else if (tipo === 'perso') {
      this.conta(false);
      scrivi('errore', testo, righe);
      this.bottoni('perso');
    } else {
      this.conta(false);
      lampo('giallo'); suona('errore');
      scrivi('errore', tipo === 'mattato' ? 'Hai preso scacco matto' : tipo === 'stallo' ? 'Stallo: è patta!' : 'Patta', tipo === 'stallo' ? ['L\'avversario non aveva più mosse e non era sotto scacco.'] : []);
      this.bottoni('fine');
    }
  },
};

// ═════════════════════════ 5. Finali di pedoni ═════════════════════════
// Le regole con re e pedone contro re si giocano contro la tabella esatta (js/kpk.js): posizione
// nuova ogni volta, giudizio immediato. Le due posizioni con più pedoni restano contro Stockfish.
const evidenzia = (case_ = []) => cg.set({ highlight: { custom: new Map(case_.map((c) => [c, 'aiuto-casa'])) } });
const finali = {
  id: 'finali', icona: '♟', nome: 'Finali di pedoni', desc: 'quadrato, re davanti al pedone, opposizione',
  pos: FINALI.find((f) => f.id === dati.finali.ultimo) || FINALI[0],
  x: null, inizio: null, pronta: false, finito: false,
  serie(id = this.pos.id) { return dati.finali.serie?.[id] || 0; },
  menu() {
    const fatti = dati.finali.fatti || {};
    sotto('Scegli la regola', FINALI.map((f) => ({ id: f.id, icona: f.icona, nome: f.nome, quanti: fatti[f.id] ? '<span class="fatto">✓</span>' : f.soglia ? `<b>${this.serie(f.id)}</b>/${f.soglia}` : '' })), this.pos.id,
      (id) => { this.pos = FINALI.find((f) => f.id === id); dati.finali.ultimo = id; salva(); this.inizio = null; this.nuova(); });
    const p = this.pos;
    stat([['Regole imparate', `${FINALI.filter((f) => fatti[f.id]).length}/${FINALI.length}`], ...(p.soglia ? [['Giuste di fila', `${this.serie()}/${p.soglia}`]] : [])]);
  },
  async avvia() {
    $('orologio').hidden = true;
    opzioni([{ id: 'dis', nome: 'Disegni di aiuto', valore: dati.finali.disegni === 'no' ? 'no' : 'si', voci: [['si', 'Sì'], ['no', 'No']], cambia: (v) => { dati.finali.disegni = v; salva(); this.disegna(); } }]);
    if (!this.pronta) { await carica(); this.pronta = true; if (modo !== this) return; }
    this.nuova();
  },
  nuova(stessa) {
    const p = this.pos;
    gara++;
    sf = null;
    this.sbagliato = false; this.aiuti = 0; this.finito = false; this.mie = 0; this.viste = new Set();
    evidenzia(); cg.setAutoShapes([]);
    $('motore').textContent = '';
    if (p.tipo === 'fisso') { this.x = null; this.menu(); this.fisso(); return; }
    if (!stessa || !this.inizio) this.inizio = p.genera();
    this.x = { ...this.inizio };
    g = new Chess(fenKpk(this.x));
    orienta(p.io);
    this.menu();
    if (p.tipo === 'quiz') { this.domanda(); return; }
    info(`♟ Finali di pedoni · ${p.scopo === 'vinci' ? 'da vincere' : 'da pattare'}`, p.nome, `Giochi col ${COLORE[p.io]} · ogni volta una posizione diversa`, '<div class="es-idea"></div>');
    $('es-info').querySelector('.es-idea').textContent = p.idea;
    scrivi('info', p.scopo === 'vinci' ? 'Obiettivo: vinci' : 'Obiettivo: non perdere (patta)', [p.scopo === 'vinci' ? 'Porta il pedone a diventare donna.' : 'Ferma il pedone avversario.']);
    this.bottoni();
    this.disegna();
    mostra(true);
  },
  // case colorate e cerchi che fanno vedere la regola
  disegna(frecce = []) {
    const a = (dati.finali.disegni !== 'no' && this.x && this.pos.tipo === 'gioca' && this.pos.aiuti?.(this.x)) || {};
    evidenzia(a.case || []);
    cg.setAutoShapes([...(a.cerchi || []).map((c) => ({ orig: c, brush: 'green' })), ...frecce]);
  },
  buona(m) { return this.pos.io === 'w' ? m.vince : !m.vince; },
  // la mossa di chi gioca contro di te: resiste il più a lungo, oppure tende trappole
  avversario(x) {
    const ms = mosse(x);
    if (!ms.length) return null;
    if (this.pos.io === 'w') {
      const patte = ms.filter((k) => !k.vince);
      if (patte.length) return patte.find((k) => k.prende) || caso(patte);
      const max = Math.max(...ms.map((k) => k.n));
      return caso(ms.filter((k) => k.n === max));
    }
    const vincenti = ms.filter((k) => k.vince);
    if (vincenti.length) { const min = Math.min(...vincenti.map((k) => k.n)); return caso(vincenti.filter((k) => k.n === min)); }
    // posizione patta: la mossa dopo cui hai meno modi di salvarti, meglio se in una posizione nuova
    const voto = (k) => {
      const y = dopoMossa(x, k);
      if (!y) return 9;
      const r = mosse(y);
      // non regala il pedone e non va in stallo, finché può
      return (r.length ? r.filter((q) => !q.vince).length / r.length : 3) + (r.some((q) => q.prende) ? 3 : 0) + (this.viste.has(fenKpk(y)) ? 2 : 0);
    };
    const voti = ms.map((k) => [voto(k), k]);
    const min = Math.min(...voti.map((v) => v[0]));
    return caso(voti.filter((v) => v[0] === min).map((v) => v[1]));
  },
  mossa(o, d) {
    const p = this.pos;
    if (p.tipo === 'fisso') { mossaSfida(o, d); return; }
    if (p.tipo !== 'gioca' || this.finito || !this.x) { mostra(false); return; }
    const prima = this.x;
    const tm = mosse(prima).find((k) => k.da === o && k.a === d);
    let m;
    try { m = g.move({ from: o, to: d, promotion: 'q' }); } catch { m = null; }
    if (!m || !tm) { if (m) g.undo(); mostra(true); return; }
    if (!this.buona(tm)) { this.errore(m, tm); return; }
    this.mie++;
    const unica = mosse(prima).filter((k) => this.buona(k)).length === 1;
    this.x = dopoMossa(prima, tm);
    if (!this.x) { this.riuscito(tm.promuove ? 'Il pedone è diventato donna.' : 'Hai preso il pedone.'); return; }
    this.disegna();
    mostra(false, true);
    scrivi('ok', unica ? 'Giusta: era l’unica!' : 'Giusta', ['Continua.']);
    const t = gara;
    setTimeout(() => { if (t === gara && !this.finito) this.risposta(); }, 450);
  },
  risposta() {
    const p = this.pos, r = this.avversario(this.x);
    if (!r) { this.riuscito('Stallo: il re bianco non ha più mosse.'); return; }
    muoviUci(r.uci);
    this.x = dopoMossa(this.x, r);
    if (!this.x) { this.riuscito(r.promuove ? 'Il pedone è arrivato in fondo, ma la donna non si salva.' : ''); return; }
    if (p.io === 'b') {
      const chiave = fenKpk(this.x);
      if (!mosse(this.x).length) { this.riuscito('Stallo: non sei sotto scacco e non hai mosse. È patta.'); return; }
      if (this.viste.has(chiave) || this.mie >= 10) { this.riuscito('Il Bianco non riesce più a fare progressi.'); return; }
      this.viste.add(chiave);
    }
    this.disegna();
    mostra(true);
  },
  errore(m, tm) {
    const p = this.pos, prima = this.x;
    this.sbagliato = true;
    (dati.finali.serie ||= {})[p.id] = 0; salva();
    // cosa risponde l'avversario
    const poi = dopoMossa(prima, tm);
    let seguito = tm.promuove ? 'La donna appena nata viene presa, oppure è stallo.' : '';
    if (poi) {
      const r = this.avversario(poi), rm = r && mossaDaUci(g.fen(), r.uci);
      if (rm) seguito = `${p.io === 'w' ? 'Il Nero' : 'Il Bianco'} risponde ${inParole(rm)}${r.prende ? ': ti prende il pedone' : ''}.`;
    }
    g.undo();
    this.finito = true;
    this.sbaglio = m;
    mostra(false);
    this.disegna([freccia(m.from + m.to, 'red')]);
    lampo('giallo'); suona('errore');
    scrivi('errore', p.scopo === 'vinci' ? 'Così non si vince più' : 'Così si perde', [`Hai giocato: ${inParole(m)} (freccia rossa).`, seguito, p.perche].filter(Boolean));
    this.menu();
    this.bottoni('perso');
  },
  riprova() {
    this.finito = false;
    scrivi('info', 'Riprova', ['Gioca una mossa diversa.']);
    this.bottoni();
    this.disegna();
    mostra(true);
  },
  aiuto() {
    if (this.pos.tipo === 'fisso') { aiutoSfida(); return; }
    if (!this.x || g.turn() !== this.pos.io) return;
    const buone = mosse(this.x).filter((k) => this.buona(k));
    if (!buone.length) return;
    const min = Math.min(...buone.map((k) => k.n));
    const b = buone.find((k) => k.prende) || buone.find((k) => k.n === min) || buone[0];
    this.aiuti++;
    if (this.finito) { this.finito = false; this.bottoni(); mostra(true); }
    this.disegna([freccia(b.uci, 'blue')]);
    const bm = mossaDaUci(g.fen(), b.uci);
    if (bm) scrivi('info', `💡 ${maiuscola(inParole(bm))}`, [buone.length === 1 ? 'È l’unica mossa giusta (freccia azzurra).' : 'È la mossa giusta più semplice (freccia azzurra).']);
  },
  riuscito(testo) {
    const p = this.pos;
    this.finito = true;
    cg.cancelPremove();
    mostra(false);
    evidenzia(); cg.setAutoShapes([]);
    const pulito = !this.sbagliato && !this.aiuti;
    const serie = dati.finali.serie ||= {};
    serie[p.id] = pulito ? (serie[p.id] || 0) + 1 : 0;
    const prima = dati.finali.fatti?.[p.id];
    if (serie[p.id] >= p.soglia) (dati.finali.fatti ||= {})[p.id] = 1;
    salva();
    lampo('verde'); suona('festa');
    scrivi('ok', p.scopo === 'vinci' ? 'Vinto ✓' : 'Patta ✓', [testo, p.spiega,
      !pulito ? 'Con un errore o con l’aiuto non conta: la serie riparte da zero.' : !prima && dati.finali.fatti?.[p.id] ? `🏆 ${p.soglia} di fila: regola imparata!` : !prima ? `Giuste di fila: ${serie[p.id]}/${p.soglia}.` : ''].filter(Boolean));
    this.menu();
    this.bottoni('fine');
  },
  // ── il quiz del quadrato ──
  domanda() {
    const p = this.pos;
    info('♟ Finali di pedoni · regola del quadrato', `Tocca al ${COLORE[g.turn()]}`, 'Il re bianco è troppo lontano per aiutare', '<div class="es-domanda"><b>Il pedone arriva a diventare donna?</b></div><div class="es-idea"></div>');
    $('es-info').querySelector('.es-idea').textContent = p.idea;
    scrivi('info', 'Guarda il quadrato e rispondi', ['Attento a chi deve muovere.']);
    mostra(false);
    azioni([
      { testo: '✅ Sì, arriva', classe: 'si', tasto: 's', breve: 'sì', fn: () => this.rispondi(true) },
      { testo: '❌ No, lo prende', classe: 'no', tasto: 'n', breve: 'no', fn: () => this.rispondi(false) },
    ]);
  },
  rispondi(si) {
    if (this.finito) return;
    this.finito = true;
    const p = this.pos, x = this.x, arriva = valore(x) > 0, giusto = si === arriva;
    const serie = dati.finali.serie ||= {};
    serie[p.id] = giusto ? (serie[p.id] || 0) + 1 : 0;
    const prima = dati.finali.fatti?.[p.id];
    if (serie[p.id] >= p.soglia) (dati.finali.fatti ||= {})[p.id] = 1;
    salva();
    evidenzia(quadrato(x));
    const motivo = arriva
      ? (x.bianco ? 'Il re nero è fuori dal quadrato (le case colorate) e tocca al Bianco: non lo raggiunge più.' : 'Tocca al Nero, ma nemmeno con la sua mossa entra nel quadrato (le case colorate).')
      : (nelQuadrato(x) ? 'Il re nero è già dentro il quadrato (le case colorate): arriva in tempo.' : 'Il re nero è fuori dal quadrato, ma tocca a lui: con la sua mossa ci entra e raggiunge il pedone.');
    if (giusto) { lampo('verde'); suona('giusto'); } else { lampo('giallo'); suona('errore'); }
    scrivi(giusto ? 'ok' : 'errore', `${giusto ? 'Giusto' : 'No'}: ${arriva ? 'il pedone arriva' : 'il re nero lo prende'}`, [motivo,
      !giusto ? 'La serie riparte da zero.' : !prima && dati.finali.fatti?.[p.id] ? `🏆 ${p.soglia} di fila: regola imparata!` : !prima ? `Giuste di fila: ${serie[p.id]}/${p.soglia}.` : ''].filter(Boolean));
    this.menu();
    azioni([
      { testo: '▶ Fammi vedere', tasto: 'v', breve: 'vedi', fn: () => this.corsa() },
      { testo: 'Prossima →', primario: true, fn: () => this.nuova() },
    ]);
    if (!giusto) this.corsa();
  },
  // fa vedere la corsa: il pedone spinge, il re nero insegue
  async corsa() {
    const t = ++gara;
    let x = { ...this.inizio };
    g = new Chess(fenKpk(x));
    mostra(false);
    evidenzia(quadrato(x));
    while (x) {
      await pausa(600);
      if (t !== gara) return;
      const ms = mosse(x), meta = 56 + casa.col(x.p);
      const m = x.bianco ? ms.find((k) => k.da === casa.nome(x.p) && k.a === casa.nome(x.p + 8))
        : ms.find((k) => k.prende) || ms.slice().sort((a, b) => casa.dist(casa.numero(a.a), meta) - casa.dist(casa.numero(b.a), meta))[0];
      if (!m) break;
      muoviUci(m.uci);
      mostra(false);
      x = dopoMossa(x, m);
      evidenzia(x ? quadrato(x) : []);
    }
  },
  // ── le posizioni fisse con più pedoni, contro Stockfish ──
  fisso() {
    const p = this.pos;
    info(`♟ Finali di pedoni · ${p.scopo === 'vinci' ? 'da vincere' : 'da pattare'}`, p.nome, `Giochi col ${COLORE[p.io]} · Stockfish gioca al massimo`, '<div class="es-idea"></div>');
    $('es-info').querySelector('.es-idea').textContent = p.idea;
    scrivi('info', p.scopo === 'vinci' ? 'Obiettivo: vinci' : 'Obiettivo: non perdere (patta)', [p.scopo === 'vinci' ? 'Porta un pedone a diventare donna.' : 'Ferma il pedone avversario.']);
    this.bottoni();
    avviaSfida({
      fen: p.fen, io: p.io, controlla: true, limite: 'go depth 26 movetime 900',
      rispondi: (fen) => bot(fen, 20, 350),
      giudica: (dopo) => {
        if (p.scopo === 'vinci') {
          if (dopo < 250) return { perso: true, testo: 'Così non si vince più' };
          const donna = g.board().flat().some((x) => x && x.type === 'q' && x.color === p.io);
          if (donna && dopo >= 700) return { vinto: true };
        } else {
          if (dopo < -250) return { perso: true, testo: 'Così si perde' };
          if (sf.mosse >= 14) return { vinto: true };
        }
        return null;
      },
      bene: () => scrivi('ok', 'Giusta', ['Continua.']),
      fine: (tipo, testo, righe) => this.fine(tipo, testo, righe),
    });
  },
  bottoni(dopo) {
    const fisso = this.pos.tipo === 'fisso';
    azioni([
      dopo === 'perso' && { testo: '↩ Riprova la mossa', classe: 'largo', tasto: 'r', breve: 'riprova', fn: () => { if (fisso) { scrivi('info', 'Riprova', ['Gioca una mossa diversa.']); this.bottoni(); riprova(); } else this.riprova(); } },
      dopo === 'perso' && { testo: '🔍 Perché? Guarda con Stockfish', classe: 'largo', tasto: 'p', breve: 'perché', fn: () => (fisso ? perche(() => { scrivi('info', 'Riprova', ['Gioca una mossa diversa.']); this.bottoni(); riprova(); }) : perche(() => this.riprova(), this.sbaglio)) },
      dopo !== 'fine' && { testo: dopo === 'perso' ? '💡 Mostra la mossa' : '💡 Aiuto', tasto: 'h', breve: 'aiuto', fn: () => this.aiuto() },
      { testo: fisso ? '↺ Da capo' : '↺ Stessa posizione', fn: () => this.nuova(true) },
      { testo: fisso ? 'Regola successiva →' : 'Posizione nuova →', primario: true, fn: () => { if (fisso) { this.pos = FINALI[(FINALI.indexOf(this.pos) + 1) % FINALI.length]; dati.finali.ultimo = this.pos.id; salva(); this.inizio = null; } this.nuova(); } },
    ]);
  },
  fine(tipo, testo, righe = []) {
    const p = this.pos;
    const riuscito = tipo === 'vinto' || tipo === 'matto' || (p.scopo === 'patta' && (tipo === 'patta' || tipo === 'stallo'));
    if (riuscito) {
      if (sf.aiuti) sf.sbagliato = true;
      if (!sf.sbagliato) { (dati.finali.fatti ||= {})[p.id] = 1; salva(); }
      lampo('verde'); suona('festa');
      scrivi('ok', p.scopo === 'vinci' ? 'Vinto ✓' : 'Patta ✓', [p.spiega, sf.sbagliato ? 'Rifallo senza errori e senza aiuto per segnarlo come imparato.' : ''].filter(Boolean));
      this.menu();
      this.bottoni('fine');
    } else if (tipo === 'perso') {
      sf.sbagliato = true;
      scrivi('errore', testo, righe);
      this.bottoni('perso');
    } else {
      lampo('giallo'); suona('errore');
      scrivi('errore', tipo === 'mattato' ? 'Hai preso scacco matto' : 'È finita patta: qui si doveva vincere', tipo === 'stallo' ? ['Stallo: l\'avversario non aveva più mosse.'] : []);
      this.bottoni('fine');
    }
  },
};

// ═════════════════════════ 6. Partita a tempo ═════════════════════════
// prof = semimosse che Stockfish guarda avanti · sviste = quanto spesso non gioca la migliore
// tolleranza = quanto può sbagliare in una svista (centipedoni: 100 = un pedone)
const FORZA = {
  principiante: ['Principiante', { prof: 1, sviste: 0.45, tolleranza: 350 }],
  facile: ['Facile', { prof: 2, sviste: 0.3, tolleranza: 220 }],
  medio: ['Medio', { prof: 4, sviste: 0.15, tolleranza: 120 }],
  difficile: ['Difficile', { prof: 9, sviste: 0, tolleranza: 0 }],
};
const debole = new Debole();
function libroAperture(colore) {
  const mappa = new Map();
  for (const ap of APERTURE.filter((a) => a.colore === colore)) for (const l of ap.linee) {
    const h = new Chess();
    for (const san of l.mosse.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/)) {
      const k = chiavePos(h.fen()), tocca = h.turn();
      let m;
      try { m = h.move(san); } catch { break; }
      if (tocca !== colore[0]) { const e = mappa.get(k) || new Map(); e.set(m.lan, (e.get(m.lan) || 0) + (l.peso || 1)); mappa.set(k, e); }
    }
  }
  return mappa;
}
function pesato(e) {
  let r = Math.random() * [...e.values()].reduce((s, x) => s + x, 0);
  for (const [uci, peso] of e) { r -= peso; if (r <= 0) return uci; }
  return [...e.keys()][0];
}
const partita = {
  id: 'partita', icona: '⏱', nome: 'Partita a tempo', desc: 'partita intera dalle tue aperture, con revisione alla fine',
  resta: 0, timer: null, ultimoTic: 0, inCorso: false,
  avvia() {
    sotto('', [], null, () => {});
    this.statistiche();
    this.attesa();
  },
  statistiche() { const d = dati.partita; stat([['Vinte', d.vinte || 0], ['Patte', d.patte || 0], ['Perse', d.perse || 0]]); },
  scelte() {
    const d = dati.partita;
    opzioni([
      { id: 'col', nome: 'Colore', valore: d.colore || 'caso', voci: [['caso', 'A caso'], ['white', 'Bianco'], ['black', 'Nero']], cambia: (v) => { d.colore = v; salva(); } },
      { id: 'min', nome: 'Tempo', valore: d.minuti || 10, voci: [[3, '3 minuti'], [5, '5 minuti'], [10, '10 minuti'], [15, '15 minuti']], cambia: (v) => { d.minuti = +v; salva(); this.orologio((+v) * 60000); } },
      { id: 'forza', nome: 'Stockfish', valore: d.forza || 'facile', voci: Object.entries(FORZA).map(([k, v]) => [k, v[0]]), cambia: (v) => { d.forza = v; salva(); } },
    ]);
  },
  attesa() {
    gara++;
    this.ferma();
    this.inCorso = false;
    sf = null;
    g = new Chess(); orienta('w'); mostra(false); cg.setAutoShapes([]);
    this.scelte();
    $('orologio').hidden = false;
    this.orologio((dati.partita.minuti || 10) * 60000);
    $('motore').textContent = '';
    info('⏱ Partita a tempo', 'Una partita vera contro Stockfish', 'Nell\'apertura l\'avversario segue le linee del tuo repertorio, poi gioca da solo.');
    scrivi('info', 'Scegli e parti', ['L\'orologio scorre solo quando tocca a te.', 'Alla fine la partita viene analizzata da sola e gli errori vanno in «I miei errori».']);
    const s = this.sospesa();
    azioni([
      s && { testo: `⏯ Riprendi la partita interrotta (mossa ${Math.floor(s.san.length / 2) + 1})`, classe: 'largo', fn: () => this.inizia(s) },
      { testo: s ? '▶ Nuova partita' : '▶ Gioca', primario: true, fn: () => { this.dimentica(); this.inizia(); } },
    ]);
  },
  // la partita in corso viene ricordata in questo browser: se chiudi la pagina la puoi riprendere
  CHIAVE: 'allena-partita-in-corso',
  ricorda() {
    if (!this.inCorso) return;
    try { localStorage.setItem(this.CHIAVE, JSON.stringify({ san: g.history(), colore: this.io === 'w' ? 'white' : 'black', forza: this.forzaId, resta: this.resta, quando: Date.now() })); } catch { /* pieno */ }
  },
  dimentica() { localStorage.removeItem(this.CHIAVE); },
  sospesa() {
    try {
      const s = JSON.parse(localStorage.getItem(this.CHIAVE));
      if (!s || !Array.isArray(s.san) || s.san.length < 2 || !FORZA[s.forza] || !(s.resta > 0)) return null;
      const h = new Chess();
      for (const m of s.san) h.move(m);
      return h.isGameOver() ? null : s;
    } catch { return null; }
  },
  orologio(ms) {
    this.resta = ms;
    const s = Math.max(0, Math.ceil(ms / 1000));
    const el = $('orologio');
    el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    el.classList.toggle('poco', s <= 20 && this.inCorso);
  },
  parte() {
    this.ferma();
    this.ultimoTic = performance.now();
    $('orologio').classList.add('attivo');
    this.timer = setInterval(() => {
      const ora = performance.now();
      this.orologio(this.resta - (ora - this.ultimoTic));
      this.ultimoTic = ora;
      if (this.resta <= 0) {
        sf.finita = true; gara++; mostra(false);
        // regola vera: se all'avversario è rimasto solo il re, col tempo scaduto è patta
        const soloRe = g.board().flat().filter((x) => x && x.color !== this.io).length === 1;
        this.chiudi(soloRe ? 'patta' : 'persa', soloRe ? 'Tempo scaduto, ma l’avversario ha solo il re' : 'Tempo scaduto');
      }
    }, 200);
  },
  ferma() { clearInterval(this.timer); this.timer = null; $('orologio').classList.remove('attivo'); },
  inizia(ripresa) {
    const d = dati.partita;
    const colore = ripresa ? ripresa.colore : d.colore && d.colore !== 'caso' ? d.colore : caso(['white', 'black']);
    this.forzaId = ripresa ? ripresa.forza : d.forza || 'facile';
    const [nomeForza, forza] = FORZA[this.forzaId];
    const libro = libroAperture(colore);
    this.io = colore[0]; this.nomeForza = nomeForza; this.inCorso = true;
    opzioni([]);
    this.orologio(ripresa ? ripresa.resta : (d.minuti || 10) * 60000);
    info('⏱ Partita a tempo', `Giochi col ${COLORE[this.io]}`, `Stockfish · ${nomeForza}`);
    scrivi('info', ripresa ? 'Partita ripresa' : this.io === 'w' ? 'Tocca a te' : 'Muove il Bianco…', []);
    azioni([{ testo: '🏳 Abbandona', classe: 'largo', fn: () => { if (!this.inCorso) return; sf.finita = true; gara++; mostra(false); this.chiudi('persa', 'Hai abbandonato'); } }]);
    avviaSfida({
      fen: new Chess().fen(), io: this.io, storia: ripresa?.san, controlla: false, limite: 'go depth 14 movetime 600',
      rispondi: async (fen) => {
        const e = libro.get(chiavePos(fen));
        if (e) { await pausa(400); return pesato(e); }
        const [uci] = await Promise.all([debole.mossa(fen, forza), pausa(450)]);
        return uci;
      },
      alTurno: () => { this.parte(); this.ricorda(); if (sf.mosse) scrivi('info', 'Tocca a te', []); },
      dopoMia: () => { this.ferma(); this.ricorda(); scrivi('info', 'Stockfish pensa…', []); },
      fine: (tipo) => this.chiudi(tipo === 'matto' ? 'vinta' : tipo === 'mattato' ? 'persa' : 'patta', tipo === 'matto' ? 'Scacco matto!' : tipo === 'mattato' ? 'Hai preso scacco matto' : tipo === 'stallo' ? 'Stallo' : 'Patta'),
    });
  },
  async chiudi(esito, motivo) {
    this.ferma();
    if (!this.inCorso) return;
    this.inCorso = false;
    this.dimentica();
    const d = dati.partita;
    d[{ vinta: 'vinte', persa: 'perse', patta: 'patte' }[esito]] = (d[{ vinta: 'vinte', persa: 'perse', patta: 'patte' }[esito]] || 0) + 1;
    salva();
    this.statistiche();
    if (esito === 'vinta') { lampo('verde'); suona('festa'); } else if (esito === 'persa') { lampo('giallo'); suona('errore'); }
    const titolo = { vinta: '🏆 Hai vinto', persa: '❌ Hai perso', patta: '🤝 Patta' }[esito] + ' · ' + motivo;
    const nuova = { testo: 'Nuova partita →', primario: true, fn: () => this.attesa() };
    const san = g.history();
    if (san.length < 8) { scrivi(esito === 'vinta' ? 'ok' : 'errore', titolo, ['Partita troppo corta per analizzarla.']); azioni([nuova]); return; }
    // PGN e analisi
    const oggi = new Date();
    const data = `${oggi.getFullYear()}.${String(oggi.getMonth() + 1).padStart(2, '0')}.${String(oggi.getDate()).padStart(2, '0')}`;
    const ris = esito === 'patta' ? '1/2-1/2' : (esito === 'vinta') === (this.io === 'w') ? '1-0' : '0-1';
    const io = utente(), lui = `Stockfish (${this.nomeForza})`;
    const [bianco, nero] = this.io === 'w' ? [io, lui] : [lui, io];
    const corpo = san.map((s, i) => (i % 2 ? '' : `${i / 2 + 1}. `) + s).join(' ');
    const pgn = `[Event "Allenamento"]\n[Date "${data}"]\n[White "${bianco}"]\n[Black "${nero}"]\n[Result "${ris}"]\n\n${corpo} ${ris}`;
    const t = ++gara;
    const ioColore = this.io;
    scrivi('info', titolo, ['Analizzo la partita…', 'Puoi anche iniziarne un’altra: questa viene salvata lo stesso.']);
    azioni([nuova]);
    let p, val;
    try {
      p = leggiPgn(pgn);
      val = await analizzaPartita(p, (f, n) => { if (t === gara) scrivi('info', titolo, [`Analizzo la partita… ${Math.round((f / n) * 100)}%`]); }, 3);
    } catch { val = null; }
    if (!val) return;
    const id = `allenamento-${Date.now()}`;
    const s = { id, pgn, colore: ioColore === 'w' ? 'white' : 'black', val, titolo: `${bianco} – ${nero}  ${ris}`, data, allenamento: true };
    aggiornaEsercizi([s]);
    salvaPartita(s);
    if (t !== gara) return;   // hai già cambiato schermata: la partita è salvata nella Revisione
    const giud = giudica(p, val);
    const conta = (c) => p.mosse.filter((m, i) => m.colore === ioColore && giud[i].classe === c).length;
    const prec = precisioni(val, p.mosse.map((m) => m.colore))[ioColore];
    const f = $('feedback');
    scrivi(esito === 'vinta' ? 'ok' : esito === 'persa' ? 'errore' : 'info', titolo, []);
    const box = document.createElement('div');
    box.className = 'resoconto';
    const cella = (n, v) => { const c = document.createElement('div'); c.innerHTML = '<b></b>'; c.querySelector('b').textContent = v; c.append(n); box.append(c); };
    cella('precisione', prec != null ? prec.toFixed(1) : '–');
    cella('hai giocato come un', prec != null ? ratingStimato(prec) : '–');
    cella('errori gravi', conta('grave') + conta('persa'));
    cella('errori', conta('errore'));
    f.append(box);
    azioni([{ testo: '🔍 Apri la revisione', classe: 'largo', fn: () => { location.href = `revisione.html?partita=${encodeURIComponent(id)}`; } }, nuova]);
  },
};

// ───────────────────────── Menu delle modalità ─────────────────────────
for (const m of [converti, partita, matti]) m.mossa = mossaSfida;
window.addEventListener('pagehide', () => partita.ricorda());   // così l'orologio riparte dal punto giusto
const MODI = [sicura, tattiche, matti, converti, finali, partita];
function disegnaModi() {
  const box = $('modi');
  box.innerHTML = '';
  for (const m of MODI) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tipo-riga tutti' + (m === modo ? ' attiva' : '');
    b.innerHTML = '<span class="ico"></span><span class="nome"></span><span class="quanti"></span><span class="desc"></span>';
    b.querySelector('.ico').textContent = m.icona;
    b.querySelector('.nome').textContent = m.nome;
    b.querySelector('.desc').textContent = m.desc;
    b.addEventListener('click', () => scegli(m));
    box.append(b);
  }
  centraAttiva(box);
}
function scegli(m) {
  libera = null;
  if (partita.inCorso && m !== partita && !confirm('Stai giocando una partita: vuoi lasciarla? Potrai riprenderla dopo da «Partita a tempo».')) return;
  partita.ferma(); partita.inCorso = false;
  gara++;
  sf = null;
  modo = m;
  document.body.dataset.modo = m.id;
  localStorage.setItem('scacchi-allena-v1:modo', m.id);
  $('motore').textContent = '';
  $('orologio').hidden = true;
  cg.set({ highlight: { custom: new Map() } });   // via le case colorate dei finali
  disegnaModi();
  m.avvia();
}
scegli(MODI.find((m) => m.id === localStorage.getItem('scacchi-allena-v1:modo')) || sicura);
