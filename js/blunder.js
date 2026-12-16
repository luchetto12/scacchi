// Allenamento blunder: ti abitua ad accorgerti degli errori grossi, tuoi e dell'avversario.
// Ogni posizione è una domanda, PRIMA di muovere:
//   ⚠️ Pericolo  – la mossa che volevi giocare è sicura? (presa dai tuoi pezzi regalati)
//   🎯 Punisci   – l'avversario ha appena sbagliato? (prese dalle catture e dai matti che hai mancato)
//   ✅ / 🤷        – posizioni tranquille, dalle tue partite: così non basta rispondere sempre "pericolo".
// Se c'era davvero qualcosa, poi lo devi anche far vedere sulla scacchiera.
import { aggiungiCatturati } from './catturati.js';
import { Chessground } from '../vendor/chessground.min.js';
import { Chess } from '../vendor/chess.js';
import { PENNELLI, sistemaClic, lampo } from './tema.js';
import { inParole, maiuscola } from './parole.js';
import { Lavoratore, valutazioneFinale, mossaDaUci, leggiPgn, VALORI, NOMI_PEZZI } from './giudizi.js';
import { aggiornaEsercizi, leggiEsercizi, leggiStato, salvaStato, registra, importante, temiSalvati, wp } from './errori-dati.js';
import { suona } from './suoni.js';
import { forchettaCavallo, forchetteSubite, inParoleForchetta, coppiaFrequente, leggiPartite, salvaLette, forchetteLette } from './cavallo.js';
import { Motore, vantaggio, testoValutazione } from './motore.js';

const $ = (id) => document.getElementById(id);
const CHIAVE_VISTI = 'scacchi-blunder-v1:visti';      // id posizione → { n, ok, ultimo }
// blunder.html?solo=cavallo = «Forchette di cavallo»: quelle subite (pericolo), quelle tue fatte o sfuggite
// (punisci) e quelle finte (sicura/niente). Stesse regole e stessa pagina, storico a parte.
const CAVALLO = new URLSearchParams(location.search).get('solo') === 'cavallo';
const CHIAVE_STORIA = CAVALLO ? 'scacchi-cavallo-v1:storia' : 'scacchi-blunder-v1:storia';    // sessioni finite
const LIMITE = 'go depth 14 movetime 1200';
// Quante posizioni per allenamento: si sceglie sotto il pannello (di base 20 sul PC, 12 sul telefono).
// Un terzo pericoli, un terzo da punire, il resto tranquille.
const CHIAVE_QUANTE = 'scacchi-blunder-v1:quante';
const quante = () => +localStorage.getItem(CHIAVE_QUANTE) || (globalThis.Leggera?.telefono ? 12 : 20);
function composizione() {
  const q = quante(), terzo = Math.round(q / 3), calme = q - 2 * terzo;
  if (CAVALLO) {
    const finte = Math.round(q / 4), vere = q - finte;
    return { pericolo: Math.ceil(vere / 2), punisci: Math.floor(vere / 2), sicura: Math.ceil(finte / 2), niente: Math.floor(finte / 2) };
  }
  return { pericolo: terzo, punisci: terzo, sicura: Math.ceil(calme / 2), niente: Math.floor(calme / 2) };
}
const CHIAVE_IN_CORSO = CAVALLO ? 'cavallo-in-corso' : 'blunder-in-corso';   // sessionStorage: l'allenamento continua se vai a vedere la partita e torni
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

const cg = Chessground($('board'), {
  coordinates: true,
  animation: { duration: 180 },
  highlight: { lastMove: true, check: true },
  movable: { free: false, showDests: true, events: { after: (o, d) => mossa(o, d) } },
  premovable: { enabled: false },
  drawable: { enabled: true, brushes: PENNELLI },
});
sistemaClic(cg, $('board'));
aggiungiCatturati(cg, document.querySelector('.tavolo'));

let motore = null;
const motorePronto = () => (motore ||= new Lavoratore().avvia());

// ───────────────────────── Le posizioni ─────────────────────────
// Ogni posizione: { id, gruppo, fen, colore, ult:[da,a]|null, titolo, data,
//   mia: mossa che volevi giocare (uci) – solo pericolo/sicura,
//   risposta: la punizione dell'avversario (uci) – pericolo,
//   migliore: la mossa giusta (uci), valPrima: valutazione della posizione, es: id esercizio }
const NOMI = NOMI_PEZZI;
const fem = (t) => t === 'q' || t === 'r';   // la donna, la torre
const difeso = (t) => (fem(t) ? 'difesa' : 'difeso');
const lo = (t) => (fem(t) ? 'la' : 'lo');
const uciDi = (m) => m.from + m.to + (m.promotion || '');

// guadagno netto di una cattura (se il pezzo che prende può essere ripreso, conta lo scambio)
function guadagno(fen, uci) {
  const m = mossaDaUci(fen, uci);
  if (!m?.captured) return 0;
  const h = new Chess(m.after);
  const riprende = h.moves({ verbose: true }).some((x) => x.to === m.to);
  return riprende ? VALORI[m.captured] - VALORI[m.piece] : VALORI[m.captured];
}

function salvate() { return leggi('scacchi-revisione-v1:partite', []); }

// mossa precedente (dell'avversario) di un esercizio, dal PGN salvato
function mossaPrima(pgnPerId, e) {
  const pgn = pgnPerId.get(e.partita);
  if (!pgn || !e.indice) return null;
  try { const m = leggiPgn(pgn).mosse[e.indice - 1]; return m ? [m.from, m.to] : null; } catch { return null; }
}

// Preparare le posizioni vuol dire rileggere tutte le partite: ci vogliono secondi (sul telefono
// molti di più). Il risultato resta in una copia, rifatta solo quando arrivano partite o esercizi nuovi.
// La chiave non comincia con "scacchi-": non fa parte dei progressi.
const CHIAVE_COPIA = 'copia-blunder-v1';
function posizioni() {
  aggiornaEsercizi();
  if (CAVALLO) return costruisciCavallo();
  const firma = [Object.keys(leggiEsercizi()).length, salvate().length, salvate()[0]?.id, (localStorage.getItem('scacchi-errori-v1:temi2') || '').length].join('|');
  const copia = leggi(CHIAVE_COPIA, null);
  if (copia?.firma === firma) return copia.pos;
  const pos = costruisci();
  try { localStorage.setItem(CHIAVE_COPIA, JSON.stringify({ firma, pos })); } catch { /* niente spazio: pazienza, si rifà la prossima volta */ }
  return pos;
}

// la mossa dell'avversario prima di un esercizio (per evidenziarla)
let pgnPerId = null;
function ultimaDi(id) {
  const e = leggiEsercizi()[id];
  if (!e) return null;
  pgnPerId ||= new Map(salvate().map((s) => [s.id, s.pgn]));
  return mossaPrima(pgnPerId, e);
}

function costruisci() {
  const esercizi = leggiEsercizi();
  const temi = temiSalvati(esercizi).temi;
  const ha = (e, t) => (temi[e.id] || '').split(',').includes(t);
  const lista = Object.values(esercizi);
  const partite = salvate();
  const pos = { pericolo: [], punisci: [], sicura: [], niente: [] };
  const lato = (e) => (e.colore === 'w' ? 1 : -1);

  for (const e of lista) {
    if (!e.valDopo?.migliore && !(e.valDopo?.matto != null)) continue;
    const base = { titolo: e.titolo, data: e.data, colore: e.colore, es: e.id, valPrima: e.valPrima, migliore: e.migliore, numero: e.numero };
    const mattoSuo = e.valDopo.matto != null && Math.sign(e.valDopo.matto) === -lato(e) && !e.valDopo.fine;
    const mattoMio = e.valPrima.matto != null && Math.sign(e.valPrima.matto) === lato(e) && !e.valPrima.fine;
    // ⚠️ hai regalato qualcosa: materiale, un matto o una forchetta
    if (e.classe !== 'persa' && importante(e) && e.valDopo.migliore
      && (e.tipo === 'materiale' || mattoSuo || ha(e, 'fs') || ha(e, 'ms'))) {
      pos.pericolo.push({ ...base, id: 'p|' + e.id, gruppo: 'pericolo', fen: e.fen, mia: uciDi(e.giocata), risposta: e.valDopo.migliore, fenDopo: e.fenDopo });
    }
    // 🎯 c'era da punire: un pezzo gratis o un matto che non hai visto
    if (e.migliore && (e.tipo === 'cattura' || mattoMio || ha(e, 'pm') || ha(e, 'mm') || ha(e, 'fm')
      || (e.classe === 'persa' && guadagno(e.fen, e.migliore) >= 2))) {
      pos.punisci.push({ ...base, id: 'q|' + e.id, gruppo: 'punisci', fen: e.fen, ultEs: true });   // mossa dell'avversario: si cerca solo quando serve
    }
  }

  // posizioni tranquille, dalle partite salvate (le più recenti, un po' alla volta)
  // ne bastano una trentina per tipo (2 a sessione): leggere tutte le partite era lento
  for (const s of partite.slice(0, 60)) {
    if (pos.sicura.length >= 30 && pos.niente.length >= 30) break;
    let p;
    try { p = leggiPgn(s.pgn); } catch { continue; }
    if (!s.val || s.val.length !== p.mosse.length + 1) continue;
    // quanto si perde con ogni mossa, dalle valutazioni già salvate (rigiudicare tutte le mosse era lentissimo)
    const persa = (i) => Math.max(0, wp(s.val[i], p.mosse[i].colore) - wp(s.val[i + 1], p.mosse[i].colore));
    const io = s.colore[0];
    p.mosse.forEach((m, i) => {
      if (i < 6) return;
      const v = s.val[i], dopo = s.val[i + 1];
      if (v.matto != null || dopo.matto != null) return;
      const mio = wp(v, io);
      if (mio < 25 || mio > 80) return;   // partita ancora aperta
      const g = new Chess(m.dopo);
      const avv = io === 'w' ? 'b' : 'w';
      if (m.colore === io) {
        // ✅ tua mossa buona che sembra rischiosa: va in una casa attaccata, ma è sicura
        if (persa(i) >= 5 || m.piece === 'p') return;   // solo mosse buone
        const pz = new Chess(m.prima).get(m.from);
        if (!pz || pz.type === 'p' || pz.type === 'k' || !g.isAttacked(m.to, avv)) return;
        if (dopo.migliore && guadagno(m.dopo, dopo.migliore) >= 1) return;
        pos.sicura.push({ id: `s|${s.id}|${i}`, gruppo: 'sicura', fen: m.prima, colore: io, mia: m.from + m.to + (m.promotion || ''),
          risposta: dopo.migliore, titolo: s.titolo, data: s.data, valPrima: v, numero: `${Math.floor(i / 2) + 1}` });
      } else {
        // 🤷 mossa dell'avversario normale: niente da punire
        if (persa(i) > 3 || !dopo.migliore) return;
        if (guadagno(m.dopo, dopo.migliore) >= 1) return;
        // solo quelle che "sembrano" un regalo: va in una casa che attacchi, o prende qualcosa
        const sembra = new Chess(m.dopo).isAttacked(m.to, io) || /x/.test(m.san) || /\+/.test(m.san);
        if (!sembra) return;
        pos.niente.push({ id: `n|${s.id}|${i}`, gruppo: 'niente', fen: m.dopo, colore: io, ult: [m.from, m.to], migliore: dopo.migliore,
          titolo: s.titolo, data: s.data, valPrima: dopo, numero: `${Math.floor(i / 2) + 2}` });
      }
    });
  }
  return pos;
}

// 🐴 Forchette di cavallo: subite (dai tuoi errori), tue (fatte o sfuggite) e finte, dalle partite lette
function costruisciCavallo() {
  const esercizi = leggiEsercizi(), subite = forchetteSubite(esercizi), l = forchetteLette(salvate());
  const pos = { pericolo: [], punisci: [], sicura: [], niente: [], coppia: coppiaFrequente(subite), conta: l.conta, partite: l.partite };
  for (const { e } of subite) {
    pos.pericolo.push({ id: 'c|' + e.id, gruppo: 'pericolo', titolo: e.titolo, data: e.data, colore: e.colore, es: e.id, valPrima: e.valPrima,
      migliore: e.migliore, numero: e.numero, fen: e.fen, mia: uciDi(e.giocata), risposta: e.valDopo.migliore });
  }
  for (const y of l.pos) {
    const id = y.id.slice(2);
    pos[y.gruppo].push(y.gruppo === 'punisci' && esercizi[id] ? { ...y, es: id } : y);
  }
  return pos;
}

// cosa è successo davvero nella partita, e chi era a muovere: tu o l'avversario
function inPartita(p) {
  const q = partitaDi(p), s = q && salvate().find((y) => y.id === q.id);
  if (!s) return '';
  let mosse;
  try { mosse = leggiPgn(s.pgn).mosse; } catch { return ''; }
  const mia = mosse[q.mossa - 1], sua = mosse[q.mossa];
  const parole = (m) => inParole(mossaDaUci(m.prima, m.from + m.to + (m.promotion || '')));
  const fork = (m) => forchettaCavallo(m.prima, m.from + m.to)?.vera;
  if (p.gruppo === 'pericolo') {
    if (!sua) return '📖 In partita: la forchetta era dell\'avversario, ma la partita è finita lì.';
    return fork(sua) ? `📖 In partita: l'avversario ti ha fatto la forchetta (${parole(sua)}).`
      : `📖 In partita: la forchetta era dell'avversario, ma non l'ha vista (ha giocato ${parole(sua)}).`;
  }
  if (p.gruppo === 'punisci') return fork(mia) ? '📖 In partita: la forchetta era tua e l\'hai fatta!' : `📖 In partita: la forchetta era tua, ma ti è sfuggita (hai giocato ${parole(mia)}).`;
  return p.gruppo === 'sicura' ? `📖 In partita: hai giocato tu ${parole(mia)}, e andava bene.` : `📖 In partita: toccava a te e hai giocato ${parole(mia)}.`;
}

// sceglie le posizioni della sessione: prima quelle mai viste, poi quelle sbagliate, poi le altre
function scegli(pos) {
  const visti = leggi(CHIAVE_VISTI, {});
  const voto = (x) => {
    const v = visti[x.id];
    // tra -1 e 0: a parità, le partite degli ultimi due mesi prima
    const recente = Math.max(-1, Math.min(0, ((Date.parse((x.data || '').replaceAll('.', '-')) || 0) - Date.now()) / (60 * 864e5)));
    if (!v) return 3 + recente + Math.random();
    if (v.ok < v.n) return 2 + Math.random() - (Date.now() - v.ultimo < 864e5 ? 1.5 : 0);
    return Math.random() - Math.max(0, 1 - (Date.now() - v.ultimo) / (7 * 864e5));
  };
  const scelte = [];
  for (const [gruppo, n] of Object.entries(composizione())) {
    scelte.push(...pos[gruppo].map((x) => [voto(x), x]).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, x]) => x));
  }
  // mescola, evitando due posizioni della stessa partita di fila (prova più volte e tiene il miglior ordine)
  const partita = (x) => `${x.titolo}|${x.data}`;
  const doppie = (l) => l.reduce((n, x, i) => n + (i && partita(x) === partita(l[i - 1]) ? 1 : 0), 0);
  let meglio = scelte;
  for (let prova = 0; prova < 200; prova++) {
    const l = [...scelte];
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    if (prova === 0 || doppie(l) < doppie(meglio)) meglio = l;
    if (!doppie(meglio)) break;
  }
  return meglio;
}

// ───────────────────────── Sessione ─────────────────────────
let sessione = [];      // posizioni
let risultati = [];     // per posizione: { gruppo, ok }
let n = 0;              // posizione in corso
let x = null;           // posizione in corso
let fase = null;        // 'domanda' | 'risposta' (muovi per l'avversario) | 'mossa' (trova la tua) | 'fine'
let tentativi = 0;
let riconosciuto = false;

function scriviConta(pos) {
  if (CAVALLO) {
    const [a, b, c, d] = pos.conta;
    $('conta').innerHTML = `<table class="cavallo-conta"><thead><tr><th>In ${pos.partite} partite</th><th>Fatte</th><th>Non viste</th></tr></thead><tbody>
      <tr><td>⚔️ Tu</td><td>${a}</td><td>${b}</td></tr><tr><td>🛡️ Avversario</td><td>${c}</td><td>${d}</td></tr></tbody></table>${
  pos.coppia ? `Quando le subisci, ti colpiscono più spesso ${pos.coppia[0]}.` : ''}`;
    return;
  }
  $('conta').textContent = `${pos.pericolo.length} pericoli · ${pos.punisci.length} da punire · ${pos.sicura.length + pos.niente.length} tranquille`;
}

function nuovaSessione() {
  const pos = posizioni();
  sessione = scegli(pos);
  risultati = [];
  n = 0;
  scriviConta(pos);
  if (CAVALLO && !pos.pericolo.length && !pos.punisci.length) {
    scrivi('info', 'Nessuna forchetta di cavallo', ['Nelle partite analizzate finora non ce ne sono. Quando ne arriva una, la trovi qui.']);
    azioni([]);
    return;
  }
  if (sessione.length < 4 && !CAVALLO) {
    scrivi('info', 'Servono più partite analizzate', ['Le posizioni arrivano dalle tue partite analizzate: apri «I miei errori» e lascia che l\'analisi vada avanti.']);
    azioni([]);
    return;
  }
  disegnaPunti();
  avvia();
}

function ricorda() {
  try { sessionStorage.setItem(CHIAVE_IN_CORSO, JSON.stringify({ sessione, risultati, n })); } catch { /* niente */ }
}
// torni dalla partita: riprendi l'allenamento da dove eri
function riprendi() {
  let s = null;
  try { s = JSON.parse(sessionStorage.getItem(CHIAVE_IN_CORSO)); } catch { /* niente */ }
  if (!s?.sessione?.length) return false;
  sessione = s.sessione; risultati = s.risultati || []; n = s.n || 0;
  if (risultati[n]) n++;
  if (n >= sessione.length) { sessionStorage.removeItem(CHIAVE_IN_CORSO); return false; }
  const pos = posizioni();
  scriviConta(pos);
  avvia();
  return true;
}

function disegnaPunti() {
  const box = $('punti');
  box.innerHTML = '';
  sessione.forEach((p, i) => {
    const r = risultati[i];
    const s = document.createElement('span');
    s.className = 'punto' + (i === n && fase !== 'fine' ? ' ora' : '') + (r ? (r.ok ? ' ok' : ' no') : '');
    s.title = `${i + 1}`;
    box.append(s);
  });
}

function avvia() {
  esciAnalisi(false);
  finito = false;
  x = sessione[n];
  fase = 'domanda';
  ricorda();
  tentativi = 0;
  riconosciuto = false;
  const colore = x.colore === 'w' ? 'white' : 'black';
  const ult = x.ultEs ? ultimaDi(x.es) : x.ult;
  cg.set({ orientation: colore, fen: x.fen, turnColor: colore, lastMove: ult || undefined, check: new Chess(x.fen).inCheck(), movable: { color: undefined, dests: new Map() } });
  cg.setAutoShapes([]);
  const g = new Chess(x.fen);
  const info = $('es-info');
  info.innerHTML = `<div class="es-tipo"></div><div class="es-titolo"></div><div class="es-partita"></div>`;
  info.querySelector('.es-tipo').textContent = `Posizione ${n + 1} di ${sessione.length} · giochi col ${x.colore === 'w' ? 'Bianco' : 'Nero'}`;
  if (CAVALLO) {
    const tua = x.gruppo === 'punisci' || x.gruppo === 'niente';
    info.insertAdjacentHTML('afterbegin', `<div class="cavallo-chi ${tua ? 'tu' : 'lui'}">${tua ? '⚔️ Attacchi tu: cerca la TUA forchetta' : '🛡️ Ti difendi: occhio alla forchetta DELL\'AVVERSARIO'}</div>`);
  }
  info.querySelector('.es-partita').textContent = `${x.titolo || ''}${x.data ? ' · ' + x.data.replaceAll('.', '/') : ''}`;
  if (x.gruppo === 'pericolo' || x.gruppo === 'sicura') {
    const m = mossaDaUci(x.fen, x.mia);
    cg.setAutoShapes([{ orig: m.from, dest: m.to, brush: 'yellow' }]);
    info.querySelector('.es-titolo').textContent = `Vuoi giocare ${inParole(m)}. ${CAVALLO ? 'L\'avversario può farti una forchetta di cavallo?' : 'È sicura?'}`;
    $('domanda').textContent = (CAVALLO ? '🛡️ ' : '') + info.querySelector('.es-titolo').textContent;
    if (CAVALLO) {
      scrivi('info', 'Guarda i cavalli avversari', [
        'Dove può saltare ogni cavallo dopo la tua mossa?',
        'Da lì attacca insieme due tuoi pezzi (re, donna, torre, alfiere non difeso)?',
        'E tu puoi prendere quel cavallo? Allora la forchetta è finta.',
      ]);
      azioni([
        { testo: '✅ No, sono tranquillo', classe: 'si', tasto: '1', fn: () => rispondi(false) },
        { testo: '🐴 Sì, c\'è la forchetta', classe: 'no', tasto: '2', fn: () => rispondi(true) },
      ]);
      disegnaPunti();
      return;
    }
    scrivi('info', 'Prima di muovere, controlla', [
      'Cosa può fare l\'avversario dopo questa mossa? Prende qualcosa? Dà scacco? Attacca due pezzi?',
      'Il pezzo che sposti resta difeso? Il pezzo che lasci, resta difeso?',
    ]);
    azioni([
      { testo: '✅ Sì, è sicura', classe: 'si', tasto: '1', fn: () => rispondi(false) },
      { testo: '⚠️ No, c\'è un pericolo', classe: 'no', tasto: '2', fn: () => rispondi(true) },
    ]);
  } else if (CAVALLO) {
    info.querySelector('.es-titolo').textContent = 'Tocca a te. Puoi fare una forchetta di cavallo?';
    $('domanda').textContent = '⚔️ Tocca a te. Puoi fare una forchetta di cavallo?';
    scrivi('info', 'Guarda i tuoi cavalli', [
      'Dove può saltare ogni tuo cavallo?',
      'Da lì attacca insieme due suoi pezzi (re, donna, torre, alfiere non difeso)?',
      'E lui può prenderti il cavallo? Allora la forchetta è finta.',
    ]);
    azioni([
      { testo: '🤷 No, non c\'è', classe: 'si', tasto: '1', fn: () => rispondi(false) },
      { testo: '🐴 Sì, ce l\'ho', classe: 'no', tasto: '2', fn: () => rispondi(true) },
    ]);
  } else {
    const ul = ult && g.get(ult[1]);
    const testo = ult && ul ? `L'avversario ha mosso ${NOMI[ul.type]} in ${ult[1]}` : 'Tocca a te';
    info.querySelector('.es-titolo').textContent = `${testo}. Ha sbagliato?`;
    $('domanda').textContent = (CAVALLO ? '🛡️ ' : '') + info.querySelector('.es-titolo').textContent;
    scrivi('info', 'Guarda la sua mossa', [
      'Ha lasciato un pezzo senza difesa? C\'è uno scacco che vince qualcosa? Un matto?',
      'Se c\'è un regalo, dillo: poi dovrai trovare la mossa che lo punisce.',
    ]);
    azioni([
      { testo: '🎯 Sì, lo posso punire', classe: 'no', tasto: '1', fn: () => rispondi(true) },
      { testo: '🤷 No, niente di grave', classe: 'si', tasto: '2', fn: () => rispondi(false) },
    ]);
  }
  disegnaPunti();
}

const cePericolo = () => x.gruppo === 'pericolo' || x.gruppo === 'punisci';

function rispondi(detto) {
  if (fase !== 'domanda') return;
  $('domanda').textContent = '';
  const giusto = detto === cePericolo();
  riconosciuto = giusto;
  lampo(giusto ? 'verde' : 'giallo');
  suona(giusto ? 'giusto' : 'errore');
  if (x.gruppo === 'pericolo') {
    if (giusto) {
      // fai vedere la punizione: muovi tu per l'avversario
      const m = mossaDaUci(x.fen, x.mia);
      fase = 'risposta';
      tentativi = 0;
      cg.setAutoShapes([]);
      cg.set({ fen: m.after, lastMove: [m.from, m.to] });
      muovibile(m.after);
      if (CAVALLO) scrivi('ok', '✓ Giusto, la forchetta c\'è!', ['Ora falla vedere: <b>muovi tu il cavallo avversario</b> nella casa della forchetta.']);
      else scrivi('ok', '✓ Giusto, non è sicura!', [`Ora fammi vedere perché: <b>muovi tu per l'avversario</b> e punisci ${inParole(m)}.`]);
      azioni([{ testo: '💡 Non la vedo', classe: 'largo', fn: () => mostraRisposta() }]);
    } else {
      chiudi(false);
      const m = mossaDaUci(x.fen, x.mia);
      const r = mossaDaUci(m.after, x.risposta);
      cg.set({ fen: m.after, lastMove: [m.from, m.to] });
      cg.setAutoShapes(disegnoRisposta(m.after, x.risposta));
      scrivi('errore', CAVALLO ? '✗ La forchetta c\'era' : '✗ Non era sicura', [`Dopo ${inParole(m)} l'avversario gioca <b>${inParole(r)}</b> (freccia rossa).`, perche(x, m, r), 'È lo stesso errore che hai fatto nella partita.']);
      dopoRisposta(true);
    }
  } else if (x.gruppo === 'punisci') {
    if (giusto) {
      fase = 'mossa';
      tentativi = 0;
      muovibile(x.fen);
      if (CAVALLO) scrivi('ok', '✓ Giusto, ce l\'hai!', ['Ora falla: muovi il tuo cavallo nella casa della forchetta.']);
      else scrivi('ok', '✓ Sì, ha sbagliato!', ['Ora trova la mossa che lo punisce.']);
      azioni([{ testo: '💡 Non la vedo', classe: 'largo', fn: () => mostraMigliore() }]);
    } else {
      chiudi(false);
      const b = mossaDaUci(x.fen, x.migliore);
      cg.setAutoShapes(disegnoRisposta(x.fen, x.migliore, 'green'));
      if (CAVALLO) scrivi('errore', '✗ La forchetta c\'era', [`Era <b>${inParole(b)}</b> (freccia verde).`, perche2(x, b)]);
      else scrivi('errore', '✗ Sì che aveva sbagliato', [`Bastava <b>${inParole(b)}</b> (freccia verde).`, perche2(x, b), 'Nella partita ti era sfuggito anche lì.']);
      dopoRisposta(false);
    }
  } else if (x.gruppo === 'sicura') {
    const m = mossaDaUci(x.fen, x.mia);
    cg.set({ fen: m.after, lastMove: [m.from, m.to] });
    cg.setAutoShapes([]);
    chiudi(giusto);
    if (x.finta) {
      const f = forchettaCavallo(m.after, x.finta);
      cg.setAutoShapes([{ orig: f.da, dest: f.casa, brush: 'yellow' }, { orig: f.presa.from, dest: f.presa.to, brush: 'green' }]);
      scrivi(giusto ? 'ok' : 'quasi', giusto ? '✓ Giusto, la forchetta è finta' : '✗ Falso allarme: la forchetta è finta',
        [`Sembra una forchetta (freccia rosa): ${inParoleForchetta(f)}.`, `Ma puoi prenderlo: <b>${inParole(f.presa)}</b> (freccia verde).`]);
    } else scrivi(giusto ? 'ok' : 'quasi', giusto ? '✓ Giusto, era sicura' : '✗ Falso allarme: era sicura',
      [`${maiuscola(inParole(m))} va in una casa attaccata, ma il pezzo è difeso o lo scambio è alla pari.`,
        'Nella partita l\'avevi giocata ed era una buona mossa.']);
    azioni([{ testo: 'Prossima →', classe: 'largo primario', tasto: 'n', fn: prossima }]);
  } else {
    chiudi(giusto);
    const b = mossaDaUci(x.fen, x.migliore);
    if (x.finta) {
      const f = forchettaCavallo(x.fen, x.finta);
      cg.setAutoShapes([{ orig: f.da, dest: f.casa, brush: 'yellow' }, { orig: f.presa.from, dest: f.presa.to, brush: 'red' }]);
      scrivi(giusto ? 'ok' : 'quasi', giusto ? '✓ Giusto, la forchetta è finta' : '✗ Falso allarme: la forchetta è finta',
        [`Sembra una forchetta (freccia rosa): ${inParoleForchetta(f)}.`, `Ma l'avversario ti prende il cavallo: <b>${inParole(f.presa)}</b> (freccia rossa).`, b ? `Una buona mossa qui era ${inParole(b)}.` : ''].filter(Boolean));
    } else scrivi(giusto ? 'ok' : 'quasi', giusto ? '✓ Giusto, niente di grave' : '✗ Falso allarme: non aveva sbagliato',
      ['Sembra un regalo, ma il pezzo è difeso oppure lo scambio è alla pari.', b ? `Una buona mossa qui era ${inParole(b)}.` : ''].filter(Boolean));
    azioni([{ testo: 'Prossima →', classe: 'largo primario', tasto: 'n', fn: prossima }]);
  }
}

// dopo aver sbagliato la domanda su un pericolo/punizione: puoi comunque provare la mossa giusta
function dopoRisposta(pericolo) {
  azioni([
    { testo: pericolo ? '🔁 Trova una mossa sicura' : '🔁 Prova a giocarla tu', classe: 'largo', fn: () => {
      fase = 'mossa'; tentativi = 0;
      cg.set({ fen: x.fen, lastMove: undefined });
      cg.setAutoShapes(pericolo ? [{ orig: x.mia.slice(0, 2), dest: x.mia.slice(2, 4), brush: 'red' }] : []);
      muovibile(x.fen);
      scrivi('info', pericolo ? 'Al posto della tua mossa' : 'Punisci', [pericolo ? 'Trova una mossa che non regali niente.' : CAVALLO ? 'Fai la forchetta col tuo cavallo.' : 'Gioca la mossa che vince materiale.']);
      azioni([{ testo: 'Prossima →', classe: 'largo primario', tasto: 'n', fn: prossima }]);
    } },
    { testo: 'Prossima →', classe: 'largo primario', tasto: 'n', fn: prossima },
  ]);
}

function muovibile(fen) {
  const g = new Chess(fen);
  const dests = new Map();
  for (const m of g.moves({ verbose: true })) { if (!dests.has(m.from)) dests.set(m.from, []); dests.get(m.from).push(m.to); }
  const turno = g.turn() === 'w' ? 'white' : 'black';
  cg.set({ fen, turnColor: turno, check: g.inCheck(), movable: { color: turno, dests } });
}

async function mossa(da, a) {
  if (analisi) { mossaAnalisi(da, a); return; }
  const pos = x;
  if (fase === 'risposta') {
    const prima = mossaDaUci(x.fen, x.mia).after;
    const m = mossaDaUci(prima, da + a + (needsPromo(prima, da, a) ? 'q' : ''));
    if (!m) return;
    tentativi++;
    const r = mossaDaUci(prima, x.risposta);
    // giusta: la mossa di Stockfish, o un'altra che prende lo stesso pezzo, o un altro matto
    const ok = uciDi(m) === x.risposta || (r?.captured && m.to === r.to && m.captured) || m.san.endsWith('#')
      || (CAVALLO && forchettaCavallo(prima, uciDi(m))?.vera);
    if (ok) {
      lampo('verde'); suona('giusto');
      fase = 'fine';
      cg.set({ movable: { color: undefined } });
      const f = CAVALLO && forchettaCavallo(prima, uciDi(m));
      cg.setAutoShapes(f ? f.bersagli.map((b) => ({ orig: f.casa, dest: b.casa, brush: 'red' })) : []);
      chiudi(true);
      scrivi('ok', `✓ ${maiuscola(inParole(m))}: esatto!`, [perche(x, mossaDaUci(x.fen, x.mia), m), 'Questo è l\'errore che hai fatto nella partita: ora l\'hai visto prima.']);
      azioni([
        { testo: '🔁 Trova una mossa sicura', classe: 'largo', fn: () => {
          fase = 'mossa'; tentativi = 0; cg.set({ fen: x.fen, lastMove: undefined });
          cg.setAutoShapes([{ orig: x.mia.slice(0, 2), dest: x.mia.slice(2, 4), brush: 'red' }]);
          muovibile(x.fen);
          scrivi('info', 'Al posto della tua mossa', ['Trova una mossa che non regali niente.']);
          azioni([{ testo: 'Prossima →', classe: 'largo primario', tasto: 'n', fn: prossima }]);
        } },
        { testo: 'Prossima →', classe: 'largo primario', tasto: 'n', fn: prossima },
      ]);
    } else {
      lampo('giallo');
      if (tentativi >= 2) { mostraRisposta(); return; }
      scrivi('quasi', `${maiuscola(inParole(m))}: non è questa`, [CAVALLO ? 'Cerca la casa da cui il cavallo attacca due pezzi insieme. Riprova.' : 'C\'è una mossa più forte per l\'avversario. Riprova.']);
      setTimeout(() => { if (x === pos && fase === 'risposta') muovibile(prima); }, 700);
    }
    return;
  }
  if (fase !== 'mossa') return;
  const m = mossaDaUci(x.fen, da + a + (needsPromo(x.fen, da, a) ? 'q' : ''));
  if (!m) return;
  cg.set({ movable: { color: undefined } });
  tentativi++;
  let persa = 0;
  const mia = CAVALLO && x.gruppo === 'punisci';   // qui si cerca proprio la forchetta, non una mossa buona qualsiasi
  const fm = mia && forchettaCavallo(x.fen, uciDi(m));
  if (mia) persa = fm?.vera ? 0 : 98;
  else if (uciDi(m) !== x.migliore) {
    if (x.mia && uciDi(m) === x.mia) persa = 99;
    else {
      scrivi('info', `${maiuscola(inParole(m))}…`, ['<span class="attesa">Stockfish controlla…</span>']);
      const v = valutazioneFinale(m.after) || (await (await motorePronto()).analizza(m.after, LIMITE));
      if (x !== pos || fase !== 'mossa') return;
      persa = Math.max(0, wp(x.valPrima, x.colore) - wp(v, x.colore));
    }
  }
  // per la mossa "sicura" basta non regalare niente; per punire serve la mossa forte
  const soglia = x.gruppo === 'pericolo' ? 8 : 5;
  if (persa < soglia) {
    lampo('verde'); suona('giusto');
    fase = 'fine';
    if (x.gruppo === 'punisci' && riconosciuto && tentativi <= 2 && !risultati[n]) chiudi(true);
    const b = mossaDaUci(x.fen, x.migliore);
    if (mia) cg.setAutoShapes(fm.bersagli.map((y) => ({ orig: fm.casa, dest: y.casa, brush: 'green' })));
    scrivi('ok', `✓ ${maiuscola(inParole(m))}: giusto!`, mia ? [perche2(x, m)] : [persa > 0 && b ? `Anche ${inParole(b)} era molto buona.` : 'È la mossa di Stockfish.']);
    azioni([{ testo: 'Prossima →', classe: 'largo primario', tasto: 'n', fn: prossima }]);
  } else {
    lampo('giallo');
    if (tentativi >= 2) { mostraMigliore(); return; }
    scrivi('quasi', `${maiuscola(inParole(m))}: no`, [mia ? 'Con questa non fai una forchetta. Riprova.' : persa === 99 ? 'È proprio la mossa della partita!' : `Perdi il ${Math.round(persa)}% di probabilità di vincere. Riprova.`]);
    setTimeout(() => { if (x === pos && fase === 'mossa') { cg.set({ fen: x.fen, lastMove: undefined }); muovibile(x.fen); } }, 800);
  }
}

const needsPromo = (fen, da, a) => { const p = new Chess(fen).get(da); return p?.type === 'p' && (a[1] === '8' || a[1] === '1'); };

function mostraRisposta() {
  const m = mossaDaUci(x.fen, x.mia);
  const r = mossaDaUci(m.after, x.risposta);
  fase = 'fine';
  chiudi(false);
  cg.set({ fen: m.after, lastMove: [m.from, m.to], movable: { color: undefined } });
  cg.setAutoShapes(disegnoRisposta(m.after, x.risposta));
  scrivi('errore', CAVALLO ? 'Ecco la forchetta' : 'Ecco la punizione', [`L'avversario gioca <b>${inParole(r)}</b> (freccia rossa).`, perche(x, m, r)]);
  dopoRisposta(true);
}

function mostraMigliore() {
  const b = mossaDaUci(x.fen, x.migliore);
  fase = 'fine';
  if (!risultati[n]) chiudi(false);
  cg.set({ fen: x.fen, lastMove: undefined, movable: { color: undefined } });
  cg.setAutoShapes(disegnoRisposta(x.fen, x.migliore, 'green'));
  scrivi('errore', 'Soluzione', [`La mossa era <b>${inParole(b)}</b> (freccia verde).`, x.gruppo === 'punisci' ? perche2(x, b) : ''].filter(Boolean));
  azioni([{ testo: 'Prossima →', classe: 'largo primario', tasto: 'n', fn: prossima }]);
}

// freccia rossa sulla risposta dell'avversario; se è una forchetta di cavallo, cerchi sui pezzi attaccati
function disegnoRisposta(fen, uci, brush = 'red') {
  const f = CAVALLO || brush === 'red' ? forchettaCavallo(fen, uci) : null;
  return [{ orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush }, ...(f?.vera ? f.bersagli.map((b) => ({ orig: b.casa, brush })) : [])];
}

// perché la tua mossa era un errore (r = risposta dell'avversario)
function perche(p, m, r) {
  if (!r) return '';
  if (r.san.endsWith('#')) return '♚ È scacco matto!';
  const fc = forchettaCavallo(m.after, uciDi(r));
  if (fc?.vera) return `🐴 Forchetta: ${inParoleForchetta(fc)}. Ne salvi uno solo.`;
  const h = new Chess(r.after);
  if (r.captured) {
    const g = guadagno(m.after, uciDi(r));
    const scacco = h.inCheck() ? ' e dà pure scacco' : '';
    return g >= VALORI[r.captured] ? `${maiuscola(NOMI[r.captured])} in ${r.to} non era ${difeso(r.captured)}: ${lo(r.captured)} prende gratis${scacco}.`
      : `Prende ${NOMI[r.captured]} in ${r.to} e ci guadagna${scacco}.`;
  }
  // forchetta: il pezzo appena mosso attacca due pezzi tuoi (guardo le sue prese come se toccasse ancora a lui)
  const attaccati = [];
  try {
    const campi = r.after.split(' ');
    campi[1] = r.color; campi[3] = '-';
    const g2 = new Chess(campi.join(' '), { skipValidation: true });
    for (const y of g2.moves({ square: r.to, verbose: true })) if (y.captured && y.captured !== 'p' && y.captured !== 'k') attaccati.push(`${NOMI[y.captured]} in ${y.to}`);
  } catch { /* posizione non valida */ }
  if (h.inCheck()) attaccati.unshift('il re');
  if (attaccati.length >= 2) return `🍴 Forchetta: ${NOMI[r.piece]} in ${r.to} attacca insieme ${attaccati.slice(0, -1).join(', ')} e ${attaccati.at(-1)}.`;
  return h.inCheck() ? 'Dà scacco e poi vince materiale.' : 'Dopo questa mossa vince materiale o va in attacco decisivo.';
}

// perché la mossa b punisce l'avversario
function perche2(p, b) {
  if (b.san.endsWith('#')) return '♚ Era scacco matto!';
  const fc = CAVALLO && forchettaCavallo(p.fen, uciDi(b));
  if (fc?.vera) return `🐴 Forchetta: ${inParoleForchetta(fc)}. Ne può salvare uno solo.`;
  const v = p.valPrima;
  if (v?.matto != null && Math.sign(v.matto) === (p.colore === 'w' ? 1 : -1)) return `♚ Da qui c'era scacco matto in ${Math.abs(v.matto)}.`;
  if (b.captured) {
    const g = guadagno(p.fen, uciDi(b));
    return g >= VALORI[b.captured] ? `${maiuscola(NOMI[b.captured])} in ${b.to} non era ${difeso(b.captured)}: era gratis.` : `Prendi ${NOMI[b.captured]} in ${b.to} e ci guadagni.`;
  }
  return 'Con questa mossa vinci materiale nelle mosse dopo.';
}

// registra l'esito della posizione (una volta sola) e il ripasso dell'esercizio collegato
function chiudi(ok) {
  if (risultati[n]) return;
  risultati[n] = { gruppo: x.gruppo, ok };
  if (CAVALLO) {   // sempre: in partita la forchetta era tua o dell'avversario?
    const t = inPartita(x);
    $('domanda').textContent = t;
    const d = document.createElement('div');
    d.className = 'cavallo-vera';
    d.textContent = t;
    if (t) $('es-info').append(d);
  }
  ricorda();
  const visti = leggi(CHIAVE_VISTI, {});
  const v = visti[x.id] || { n: 0, ok: 0 };
  visti[x.id] = { n: v.n + 1, ok: v.ok + (ok ? 1 : 0), ultimo: Date.now() };
  localStorage.setItem(CHIAVE_VISTI, JSON.stringify(visti));
  // se sbagli, l'errore torna anche tra gli esercizi di domani
  if (x.es && !ok) { const st = leggiStato(); registra(st, x.es, 'sbagliato'); salvaStato(st); }
  disegnaPunti();
}

function prossima() {
  if (!risultati[n]) chiudi(false);   // saltata
  n++;
  if (n >= sessione.length) { fine(); return; }
  avvia();
}

let finito = false;   // sei sul riepilogo di fine allenamento
function fine() {
  esciAnalisi(false);
  finito = true;
  fase = 'fine';
  sessionStorage.removeItem(CHIAVE_IN_CORSO);
  cg.set({ movable: { color: undefined } });
  cg.setAutoShapes([]);
  const conta = (gr) => { const l = risultati.filter((r) => gr.includes(r.gruppo)); return [l.filter((r) => r.ok).length, l.length]; };
  const per = conta(['pericolo']), pun = conta(['punisci']), cal = conta(['sicura', 'niente']);
  const ok = risultati.filter((r) => r.ok).length;
  const storia = leggi(CHIAVE_STORIA, []);
  storia.push({ quando: Date.now(), pericolo: per, punisci: pun, calma: cal });
  localStorage.setItem(CHIAVE_STORIA, JSON.stringify(storia.slice(-60)));
  $('es-info').innerHTML = `<div class="es-titolo">Allenamento finito: ${ok} su ${risultati.length}</div>`;
  const consiglio = per[0] / Math.max(1, per[1]) <= pun[0] / Math.max(1, pun[1])
    ? 'Il punto da allenare di più: <b>controllare la tua mossa prima di giocarla</b>.'
    : 'Il punto da allenare di più: <b>guardare cosa ha lasciato l\'avversario</b> dopo ogni sua mossa.';
  if (CAVALLO) scrivi('fine', ok >= risultati.length - 2 ? '🎉 Ottimo!' : 'Fatto per oggi', [
    `🛡️ Forchette dell'avversario viste prima: <b>${per[0]} su ${per[1]}</b>`,
    `⚔️ Forchette tue trovate: <b>${pun[0]} su ${pun[1]}</b>`,
    `✅ Forchette finte riconosciute: <b>${cal[0]} su ${cal[1]}</b>`,
    'In partita, prima di muovere: <b>dove può saltare il suo cavallo? E il mio?</b>',
  ]);
  else scrivi('fine', ok >= risultati.length - 2 ? '🎉 Ottimo!' : 'Fatto per oggi', [
    `⚠️ Pericoli visti: <b>${per[0]} su ${per[1]}</b>`,
    `🎯 Errori dell'avversario puniti: <b>${pun[0]} su ${pun[1]}</b>`,
    `✅ Posizioni tranquille riconosciute: <b>${cal[0]} su ${cal[1]}</b>`,
    consiglio,
  ]);
  azioni([{ testo: `▶ Altre ${quante()} posizioni`, classe: 'largo primario', tasto: 'n', fn: nuovaSessione }]);
  disegnaPunti();
  disegnaStoria();
}

function disegnaStoria() {
  const storia = leggi(CHIAVE_STORIA, []).slice(-7).reverse();
  const box = $('storia');
  if (!storia.length) { box.innerHTML = '<p class="tipi-nota">Qui vedrai come vanno i tuoi allenamenti.</p>'; return; }
  const pc = ([a, b]) => (b ? `${a}/${b}` : '–');
  if (CAVALLO) {
    box.innerHTML = '<table><thead><tr><th>Giorno</th><th title="Dell\'avversario, viste prima">🛡️</th><th title="Tue, trovate">⚔️</th><th title="Finte riconosciute">✅</th></tr></thead><tbody>'
      + storia.map((s) => `<tr><td>${new Date(s.quando).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}</td><td>${pc(s.pericolo)}</td><td>${pc(s.punisci)}</td><td>${pc(s.calma)}</td></tr>`).join('')
      + '</tbody></table>';
    return;
  }
  box.innerHTML = '<table><thead><tr><th>Giorno</th><th title="Pericoli visti">⚠️</th><th title="Errori puniti">🎯</th><th title="Tranquille">✅</th></tr></thead><tbody>'
    + storia.map((s) => `<tr><td>${new Date(s.quando).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}</td><td>${pc(s.pericolo)}</td><td>${pc(s.punisci)}</td><td>${pc(s.calma)}</td></tr>`).join('')
    + '</tbody></table>';
}

// ───────────────────────── La partita vera ─────────────────────────
// { id, mossa }: la partita salvata e il punto da aprire nella revisione
function partitaDi(p) {
  let id, mossa;
  if (p.es) {
    const e = leggiEsercizi()[p.es];
    if (!e) return null;
    id = e.partita; mossa = e.indice + 1;
  } else {
    const k = p.id.lastIndexOf('|');
    id = p.id.slice(2, k); mossa = +p.id.slice(k + 1) + 1;
  }
  return salvate().some((s) => s.id === id) ? { id, mossa } : null;
}
function apriPartita(p) {
  ricorda();
  location.href = `revisione.html?partita=${encodeURIComponent(p.id)}&mossa=${p.mossa}&torna=${CAVALLO ? 'cavallo' : 'blunder'}`;
}

// ───────────────────────── Stockfish: capire il perché ─────────────────────────
// Muovi tu entrambi i colori; freccia azzurra = mossa migliore, barra = chi sta meglio.
// Per «è sicura?» si parte dopo la mossa che volevi giocare (← per tornare prima).
let analisi = null;     // { g: Chess, base, azioni, feedback }
let motoreAnalisi = null;
function entraAnalisi() {
  if (analisi || !x) return;
  const g = new Chess(x.fen);
  if (x.mia && (x.gruppo === 'pericolo' || x.gruppo === 'sicura')) { try { g.move({ from: x.mia.slice(0, 2), to: x.mia.slice(2, 4), promotion: x.mia[4] }); } catch { /* niente */ } }
  analisi = { g, azioni: ultimeAzioni, feedback: [$('feedback').className, $('feedback').innerHTML] };
  motoreAnalisi ||= new Motore({ onValutazione: valutazioneAnalisi, onStato: (t) => { if (t !== 'pronto' && analisi) $('motore').textContent = t; } });
  const barra = $('evalbar');
  barra.hidden = false;
  barra.classList.toggle('nero-sotto', cg.state.orientation === 'black');
  barra.classList.toggle('bianco-sotto', cg.state.orientation === 'white');
  bottoniAnalisi();
  mostraAnalisi();
}
function bottoniAnalisi() {
  const p = partitaDi(x);
  const lista = [
    { testo: '← Indietro', classe: 'mezzo', tasto: 'arrowleft', fn: () => { if (analisi?.g.history().length) { analisi.g.undo(); mostraAnalisi(); } } },
    { testo: '↩ Torna alla posizione', classe: 'mezzo', tasto: 'escape', fn: () => esciAnalisi(true) },
    p && { testo: '📖 Partita vera', classe: 'mezzo', fn: () => apriPartita(p) },
    { testo: 'Prossima →', classe: p ? 'mezzo primario' : 'largo primario', tasto: 'n', fn: () => { esciAnalisi(false); prossima(); } },
  ].filter(Boolean);
  const box = $('azioni');
  box.innerHTML = '';
  tasti = {};
  for (const a of lista) {
    const b = document.createElement('button');
    b.textContent = a.testo; b.className = a.classe;
    b.addEventListener('click', a.fn);
    if (a.tasto) tasti[a.tasto] = a.fn;
    box.append(b);
  }
}
function mostraAnalisi() {
  const g = analisi.g;
  const turno = g.turn() === 'w' ? 'white' : 'black';
  const dests = new Map();
  for (const m of g.moves({ verbose: true })) { if (!dests.has(m.from)) dests.set(m.from, []); dests.get(m.from).push(m.to); }
  const storia = g.history({ verbose: true });
  const ultima = storia.at(-1);
  cg.set({ fen: g.fen(), turnColor: turno, check: g.inCheck(), lastMove: ultima ? [ultima.from, ultima.to] : undefined, movable: { color: turno, dests } });
  cg.setAutoShapes([]);
  const fine = g.isCheckmate() ? 'Scacco matto' : g.isGameOver() ? 'Patta' : null;
  scrivi('info', fine || `🔍 Stockfish · tocca al ${turno === 'white' ? 'Bianco' : 'Nero'}`, fine ? [] : [
    'Freccia azzurra = la mossa migliore. La barra a sinistra dice chi sta meglio.',
    'Muovi tu entrambi i colori per vedere cosa succede. ← torna indietro di una mossa.',
  ]);
  if (fine) { $('motore').textContent = fine; return; }
  $('motore').textContent = 'Stockfish ragiona…';
  motoreAnalisi.analizza(g.fen());
}
function valutazioneAnalisi(v) {
  if (!analisi || v.fen !== analisi.g.fen()) return;
  const quota = (vantaggio(v) + 1) / 2;
  $('evalbar-bianco').style.height = (quota * 100).toFixed(1) + '%';
  const num = $('evalbar-num');
  num.textContent = testoValutazione(v);
  const biancoMeglio = v.matto != null ? v.matto > 0 : v.cp >= 0;
  const biancoSotto = cg.state.orientation === 'white';
  num.className = 'evalbar-num ' + (biancoMeglio === biancoSotto ? 'basso' : 'alto') + (biancoMeglio ? ' su-bianco' : ' su-nero');
  const m = v.miglioreUci && mossaDaUci(v.fen, v.miglioreUci);
  $('motore').textContent = `Stockfish · profondità ${v.profondita} · ${testoValutazione(v)}${m ? ' · migliore: ' + inParole(m) : ''}`;
  if (m && v.profondita >= 8) cg.setAutoShapes([{ orig: m.from, dest: m.to, brush: 'blue' }]);
}
function mossaAnalisi(da, a) {
  const g = analisi.g;
  try { g.move({ from: da, to: a, promotion: 'q' }); } catch { /* mossa non valida */ }
  mostraAnalisi();
}
// esci dall'analisi; se «torna» rimette la posizione com'era, con la spiegazione di prima
function esciAnalisi(torna) {
  if (!analisi) return;
  const A = analisi;
  analisi = null;
  $('evalbar').hidden = true;
  $('motore').textContent = '';
  cg.setAutoShapes([]);
  if (!torna) return;
  cg.set({ fen: x.fen, turnColor: x.colore === 'w' ? 'white' : 'black', lastMove: undefined, check: new Chess(x.fen).inCheck(), movable: { color: undefined, dests: new Map() } });
  $('feedback').className = A.feedback[0];
  $('feedback').innerHTML = A.feedback[1];
  azioni(A.azioni);
}

// ───────────────────────── Interfaccia ─────────────────────────
function scrivi(classe, titolo, righe = []) {
  const f = $('feedback');
  f.className = 'feedback ' + classe;
  f.innerHTML = `<strong></strong>${righe.length ? '<ul class="righe">' + righe.map((r) => `<li>${r}</li>`).join('') + '</ul>' : ''}`;
  f.querySelector('strong').textContent = titolo;
}

let tasti = {};
// quando la posizione è chiusa (giusta o sbagliata) si aggiungono sempre:
// 🔍 Stockfish (per capire il perché) e 📖 la partita vera
let ultimeAzioni = [];
function azioni(lista) {
  ultimeAzioni = lista;
  const box = $('azioni');
  box.innerHTML = '';
  tasti = {};
  const chiusa = x && (risultati[n] || fase === 'fine') && !finito;
  if (chiusa) {
    const extra = [{ testo: '🔍 Stockfish', classe: 'mezzo', tasto: 's', fn: entraAnalisi }];
    const p = partitaDi(x);
    if (p) extra.push({ testo: '📖 Partita vera', classe: 'mezzo', fn: () => apriPartita(p) });
    else extra[0].classe = 'largo';
    lista = [...lista, ...extra];
  }
  for (const a of lista) {
    const b = document.createElement('button');
    b.textContent = a.testo;
    b.className = a.classe || '';
    b.addEventListener('click', a.fn);
    if (a.tasto) { tasti[a.tasto] = a.fn; b.title = `Scorciatoia: ${a.tasto.toUpperCase()}`; }
    box.append(b);
  }
}
document.addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase() === 'enter' ? 'n' : e.key.toLowerCase();
  if (tasti[k]) { e.preventDefault(); tasti[k](); }
});

if (CAVALLO) {
  document.title = 'Scacchi · Forchette di cavallo';
  document.querySelector('.top h1').textContent = '🐴 Forchette di cavallo';
  document.querySelector('.blunder-regole').innerHTML = `
    <li>🛡️ <b>Ti difendi</b>: dopo la tua mossa l'avversario può farti una forchetta?</li>
    <li>⚔️ <b>Attacchi tu</b>: puoi fare una forchetta col tuo cavallo?</li>
    <li>Se c'è, <b>falla vedere</b> sulla scacchiera. Qualcuna è finta: il cavallo si può prendere.</li>
    <li>📖 Dopo la risposta leggi com'è andata <b>in partita</b>: era tua o dell'avversario.</li>`;
}
disegnaStoria();
// prima si disegna la pagina, poi si preparano le posizioni (sul telefono ci vuole un attimo)
scrivi('info', 'Preparo le posizioni…', ['Le prendo dalle tue partite analizzate.']);
setTimeout(CAVALLO ? avviaCavallo : () => { if (!riprendi()) nuovaSessione(); }, 60);

// scelta di quante posizioni: se non hai ancora risposto a niente riparte subito, se no dal prossimo allenamento
$('quante').value = String(quante());
$('quante').addEventListener('change', () => {
  localStorage.setItem(CHIAVE_QUANTE, $('quante').value);
  if (!risultati.length || finito) nuovaSessione();
});

// le ultime 60 partite subito (a pezzi, così la pagina non si blocca), le altre mentre ti alleni
async function avviaCavallo() {
  const partite = salvate(), pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  const subito = partite.slice(0, 60);
  for (let m = leggiPartite(subito, 4); m; m = leggiPartite(subito, 4)) {
    scrivi('info', 'Cerco le forchette nelle tue partite…', [`Ancora ${m} partite. Succede solo la prima volta.`]);
    await pausa(0);
  }
  salvaLette();
  if (!riprendi()) nuovaSessione();
  if (forchetteLette(partite).partite === partite.length) return;
  for (let giro = 1; leggiPartite(partite, 1); giro++) {
    if (giro % 40 === 0) { salvaLette(); scriviConta(posizioni()); }
    await pausa(60);
  }
  salvaLette();
  scriviConta(posizioni());
}
