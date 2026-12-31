// Analisi delle tue partite di chess.com con Stockfish, una alla volta, dalla più
// recente alla più vecchia. Le partite nuove partono da sole; l'arretrato parte col tasto ▶ Analizza e si ferma con ⏸ Pausa (anche
// a metà partita). Lo stato (in corso / in pausa) resta salvato: se riapri la pagina
// mentre era in corso, riprende da sola. Ogni partita finita diventa esercizi.
import { leggiPgn, analizzaPartita } from './giudizi.js';
import { aggiornaEsercizi } from './errori-dati.js';

const CHIAVE_SALVATE = 'scacchi-revisione-v1:partite';
const CHIAVE_UTENTE = 'scacchi-revisione-v1:utente';
const CHIAVE_FATTE = 'scacchi-errori-v1:analizzate';   // id di tutte le partite già analizzate
const CHIAVE_ATTIVA = 'scacchi-errori-v1:scan';         // 'on' = analisi in corso
const CHIAVE_ULTIMA = 'scacchi-errori-v1:ultima';      // ora di fine della partita più recente già analizzata
const CHIAVE_DA = 'scacchi-errori-v1:tieniDa';         // hai tolto gli errori vecchi: le partite prima di questo giorno non si analizzano
const CACHE_MESI = 'chesscom-mesi';                     // copia dei mesi passati di chess.com (non fa parte dei progressi)

const leggi = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
export const utente = () => (localStorage.getItem(CHIAVE_UTENTE) || '').trim();

const idPartita = (p) => p.tag.Link || `${p.tag.Date}|${p.tag.White}|${p.tag.Black}|${p.mosse.map((m) => m.san).join(' ')}`;
const titolo = (p) => `${p.tag.White || 'Bianco'} – ${p.tag.Black || 'Nero'}  ${p.tag.Result || ''}`;
const linkDi = (g) => /\[Link "([^"]+)"\]/.exec(g.pgn)?.[1] || g.url;
// chess.com ha cambiato il codice nel PGN (prima un numero, ora un codice lungo); l'indirizzo ha ancora il numero:
// si guardano tutti e due, se no le partite già analizzate sembrano nuove
const eFatta = (f, g) => f.has(linkDi(g)) || f.has(g.url);
// il PGN di chess.com ha l'orologio dopo ogni mossa: lo togliamo per occupare meno spazio
const compatta = (pgn) => pgn.replace(/\{[^}]*\}/g, ' ').replace(/\s\d+\.\.\.\s/g, ' ').replace(/[ \t]+/g, ' ');

// viene chiamata spesso (a ogni aggiornamento dell'avviso): rilegge le partite solo se sono cambiate
let giaLette = null;   // [testo partite, testo fatte, insieme]
function giaFatte() {
  const tp = localStorage.getItem(CHIAVE_SALVATE) || '', tf = localStorage.getItem(CHIAVE_FATTE) || '';
  if (giaLette && giaLette[0] === tp && giaLette[1] === tf) return giaLette[2];
  const s = new Set(leggi(CHIAVE_FATTE, []));
  for (const x of leggi(CHIAVE_SALVATE, [])) s.add(x.id);
  giaLette = [tp, tf, s];
  return s;
}

export const salvaPartita = (s) => salva(s);
function salva(s) {
  const elenco = leggi(CHIAVE_SALVATE, []).filter((x) => x.id !== s.id);
  elenco.push(s);
  elenco.sort((a, b) => (b.data || '').localeCompare(a.data || ''));   // dalla più recente
  // tiene tutte le partite; solo se il browser è proprio pieno tiene le più recenti (gli esercizi restano comunque)
  for (let max = elenco.length; max > 0; max -= 25) {
    try { localStorage.setItem(CHIAVE_SALVATE, JSON.stringify(elenco.slice(0, max))); break; } catch { /* troppo grande: riprova con meno */ }
  }
  const fatte = new Set(leggi(CHIAVE_FATTE, []));
  fatte.add(s.id);
  localStorage.setItem(CHIAVE_FATTE, JSON.stringify([...fatte]));
}

// Tutte le tue partite su chess.com (dalla più nuova), solo scacchi normali.
async function scaricaTutte(nome, avviso) {
  const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(nome.toLowerCase())}/games/archives`);
  if (r.status === 404) throw new Error(`Utente «${nome}» non trovato su chess.com.`);
  if (!r.ok) throw new Error('chess.com non risponde, riprova più tardi.');
  const archivi = ((await r.json()).archives || []).reverse();
  const partite = [];
  let cache = null;
  try { cache = await caches.open(CACHE_MESI); } catch { /* senza cache: scarica tutto */ }
  for (let i = 0; i < archivi.length; i++) {
    // i mesi passati non cambiano più: si scaricano una volta e poi si prendono dalla copia
    // (gli ultimi due si riscaricano sempre: una partita finita a mezzanotte può finire nel mese prima)
    const vecchio = i >= 2 && cache;
    let g = vecchio ? await cache.match(archivi[i]).then((x) => x?.json()).catch(() => null) : null;
    if (!g) {
      avviso(`Scarico l'elenco delle tue partite da chess.com… (mese ${i + 1} di ${archivi.length})`);
      const x = await fetch(archivi[i]);
      if (x.ok && vecchio) await cache.put(archivi[i], x.clone()).catch(() => {});
      g = x.ok ? await x.json() : { games: [] };
    }
    partite.push(...(g.games || []).filter((p) => p.pgn && (p.rules || 'chess') === 'chess'));
  }
  const da = localStorage.getItem(CHIAVE_DA) || '';
  const giorno = (g) => /\[Date "([\d.]+)"\]/.exec(g.pgn)?.[1] || '9';
  return partite.filter((g) => giorno(g) >= da).sort((a, b) => b.end_time - a.end_time);
}

// ── Stato ──
let avvisi = null;        // { aggiorna({ testo, tipo, attivo, restanti }), partitaFatta() }
let partite = null;       // elenco scaricato (una volta per pagina)
let inCorso = false;      // il ciclo di analisi sta girando
// modalità leggera (telefono): niente parte da solo, solo col tasto ▶ in questa pagina
const leggera = !!globalThis.Leggera?.attiva;
let attiva = !leggera && localStorage.getItem(CHIAVE_ATTIVA) === 'on';
let fermo = false;        // hai premuto ⏸ in questa sessione: non parte niente da solo

// Le partite NUOVE (giocate dopo l'ultima analizzata) si analizzano sempre da sole,
// appena apri la pagina; ▶ / ⏸ servono per l'arretrato delle partite vecchie.
const ultima = () => +localStorage.getItem(CHIAVE_ULTIMA) || 0;
const nuove = () => (fermo || leggera ? [] : daFare().filter((g) => g.end_time > ultima()));
const codaOra = () => (attiva ? daFare() : nuove());

const daFare = () => { const f = giaFatte(); return (partite || []).filter((g) => !eFatta(f, g)); };
const annuncia = (testo, tipo) => avvisi?.aggiorna({ testo, tipo, attivo: attiva || inCorso, restanti: partite ? daFare().length : null });

function riepilogo() {
  const n = daFare().length, tot = partite.length;
  if (!n) annuncia(`Tutte le tue ${tot} partite sono analizzate ✓`, 'ok');
  else annuncia(`${tot - n === 1 ? '1 partita analizzata' : `${tot - n} partite analizzate`} su ${tot} · ne mancano ${n}. ${attiva ? '' : leggera ? 'Modalità leggera: analizzo solo quando premi ▶.' : 'Le nuove le analizzo da solo; premi ▶ per fare anche le vecchie.'}`, attiva ? 'lavoro' : 'pausa');
}

// Da chiamare all'apertura della pagina (e col tasto "Controlla").
export async function inizia(a) {
  avvisi = a;
  if (!utente()) { annuncia('Dimmi come ti chiami su chess.com: cerco i tuoi errori nelle tue partite.', 'nome'); return; }
  try {
    partite = null;
    partite = await scaricaTutte(utente(), (t) => annuncia(t, 'lavoro'));
    if (!localStorage.getItem(CHIAVE_ULTIMA)) {   // prima volta: si parte dalla più recente già analizzata
      const f = giaFatte();
      const gia = partite.filter((g) => eFatta(f, g));
      localStorage.setItem(CHIAVE_ULTIMA, (gia[0] || partite[0])?.end_time || 0);
    }
    riepilogo();
    if (codaOra().length) ciclo();
  } catch (e) {
    annuncia(e instanceof TypeError ? 'Non riesco a collegarmi a chess.com: controlla internet.' : e.message, 'errore');
  }
}

export function avvia() {
  attiva = true;
  fermo = false;
  localStorage.setItem(CHIAVE_ATTIVA, 'on');
  if (!partite) return;
  riepilogo();
  ciclo();
}

export function pausa() {
  attiva = false;
  fermo = true;
  localStorage.setItem(CHIAVE_ATTIVA, 'off');
  if (partite) annuncia('⏸ In pausa: fermo l\'analisi…', 'pausa');
}

export const controlla = () => inizia(avvisi);
export const eAttiva = () => attiva;

// Una scheda sola alla volta fa l'analisi: le altre aspettano e riprovano.
async function ciclo() {
  if (inCorso) return;
  inCorso = true;
  let occupato = false;
  try {
    if (navigator.locks) await navigator.locks.request('scacchi-analisi', { ifAvailable: true }, async (l) => { if (l) await giro(); else occupato = true; });
    else await giro();
  } finally {
    inCorso = false;
    if (attiva && !daFare().length) { attiva = false; localStorage.setItem(CHIAVE_ATTIVA, 'off'); }
    riepilogo();
    if (occupato) {
      annuncia('Sto già analizzando in un’altra scheda…', 'pausa');
      setTimeout(() => { if (codaOra().length) ciclo(); else riepilogo(); }, 15000);
    }
  }
}

async function giro() {
  const nome = utente().toLowerCase();
  {
    for (;;) {
      const coda = codaOra();
      if (!coda.length) break;
      const g = coda[0];
      const tot = partite.length, fatte = tot - coda.length;
      let p;
      try { p = leggiPgn(g.pgn); } catch { salvaScartata(g); continue; }
      p.id = idPartita(p);
      const colore = (p.tag.White || '').toLowerCase() === nome ? 'white' : 'black';
      const base = attiva ? `Analizzo la partita ${fatte + 1} di ${tot}` : 'Analizzo la tua nuova partita';
      annuncia(base + '…', 'lavoro');
      const val = await analizzaPartita(p, (f, n) => annuncia(`${base} (${Math.round((f / n) * 100)}%)`, 'lavoro'), 3, () => fermo);
      if (!val) break;   // messa in pausa a metà: la partita verrà rifatta da capo
      const s = { id: p.id, pgn: compatta(g.pgn), colore, val, titolo: titolo(p), data: p.tag.Date || '' };
      aggiornaEsercizi([s]);   // prima gli esercizi, così non si perdono anche se l'elenco partite è pieno
      salva(s);
      if (g.end_time > ultima()) localStorage.setItem(CHIAVE_ULTIMA, g.end_time);
      avvisi?.partitaFatta();
    }
  }
}

// una partita che non si riesce a leggere non va riprovata all'infinito
function salvaScartata(g) {
  const fatte = new Set(leggi(CHIAVE_FATTE, []));
  fatte.add(linkDi(g));
  localStorage.setItem(CHIAVE_FATTE, JSON.stringify([...fatte]));
}
