// La home: quanti esercizi restano per l'obiettivo di oggi e da dove cominciare.
// Legge soltanto i progressi delle altre pagine: non salva niente.
import { Chessground } from '../vendor/chessground.min.js';
import { Chess } from '../vendor/chess.js';
import { APERTURE } from './aperture/index.js';
import { leggiEsercizi, leggiStato, daFare, importante, decisivi, peso, GIORNO } from './errori-dati.js';
import { inParole } from './parole.js';
import { horizon, drawHorizon } from './orizzonte.js';

const OBIETTIVO = 15;                                  // esercizi al giorno
const GIORNI_LINEA = [0, 0, 1, 3, 7, 16, 35, 90];      // gli stessi intervalli di js/app.js
const $ = (id) => document.getElementById(id);
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const inizioOggi = () => new Date().setHours(0, 0, 0, 0);

function errori() {
  const esercizi = leggiEsercizi(), stato = leggiStato();
  const chiave = decisivi(esercizi);
  // gli stessi che mostra «I miei errori» (con o senza quelli leggeri)
  const soloGravi = localStorage.getItem('scacchi-errori-v1:soloGravi') !== 'off';
  const tutti = Object.values(esercizi).filter((e) => !soloGravi || importante(e) || chiave.has(e.id));
  const scaduti = tutti.filter((e) => stato[e.id] && daFare(stato[e.id])).sort((a, b) => stato[a.id].scadenza - stato[b.id].scadenza);
  const nuovi = tutti.filter((e) => !stato[e.id]).sort((a, b) => chiave.has(b.id) - chiave.has(a.id) || peso(b) - peso(a) || (b.data || '').localeCompare(a.data || ''));
  return { n: scaduti.length, nuovi: nuovi.length, primo: scaduti[0] || nuovi[0], fatti: Object.values(stato).filter((s) => s.ultimo >= inizioOggi()).length };
}

function aperture() {
  const scadute = [];
  let fatti = 0;
  for (const a of APERTURE) {
    const p = leggi('scacchi-aperture-v1:' + a.id, {}).linee || {};
    a.linee.forEach((l, i) => {
      const s = p[l.mosse];
      if (!s) return;
      if (s.scadenza <= Date.now()) scadute.push({ a, i, q: s.scadenza });
      if (s.scadenza - (GIORNI_LINEA[s.liv] || 0) * GIORNO >= inizioOggi()) fatti++;   // giocata oggi
    });
  }
  scadute.sort((x, y) => x.q - y.q);
  const x = scadute[0];
  return { n: scadute.length, fatti, link: x ? `aperture.html?apertura=${encodeURIComponent(x.a.id)}&linea=${x.i}` : 'aperture.html' };
}

function puzzle() {
  const d = leggi('scacchi-puzzle-v1:dati', {});
  const n = Object.values(d.ripassi || {}).filter((r) => r.q <= Date.now()).length;
  return { n, fatti: d.oggi?.g === new Date().toLocaleDateString('sv') ? d.oggi.n : 0, link: n ? 'puzzle.html?modo=ripasso' : 'puzzle.html' };
}

const blunder = () => Object.values(leggi('scacchi-blunder-v1:visti', {})).filter((v) => v.ultimo >= inizioOggi()).length;

function punisci() {
  const d = leggi('scacchi-punisci-v1:dati', {});
  return d.oggi?.g === new Date().toLocaleDateString('sv') ? d.oggi.n : 0;
}

function riga(id, link, testo, n) {
  $(id).href = link;
  $(id).querySelector('small').textContent = testo;
  $(id).querySelector('.q').textContent = n || '';
}

let cg, disegnato = false;
function disegna() {
  const e = errori(), a = aperture(), p = puzzle();
  const fatti = e.fatti + a.fatti + p.fatti + blunder() + punisci();
  const restano = Math.max(0, OBIETTIVO - fatti), coda = e.n + a.n + p.n;
  const linkErrori = e.primo ? `errori.html?es=${encodeURIComponent(e.primo.id)}` : 'errori.html';

  // l'arco
  const sotto = [fatti ? `${fatti} già ${fatti === 1 ? 'fatto' : 'fatti'}` : '', coda ? `${coda} da ripassare in tutto` : ''].filter(Boolean).join(' · ');
  $('arco').innerHTML = restano
    ? horizon(Math.min(fatti, OBIETTIVO), OBIETTIVO, `<span>Oggi ti ${restano === 1 ? 'resta' : 'restano'}</span><strong>${restano}</strong><span>${restano === 1 ? 'esercizio' : 'esercizi'}</span><small>${sotto}</small>`)
    : horizon(1, 1, `<span>Obiettivo di oggi raggiunto</span><strong>${fatti}</strong><span>${fatti === 1 ? 'esercizio fatto' : 'esercizi fatti'}</span><small>${coda ? `${coda} da ripassare in tutto` : ''}</small>`);
  drawHorizon($('arco').querySelector('.horizon'), disegnato ? '' : 'zero');
  disegnato = true;

  // da dove cominciare: prima i ripassi, poi gli errori nuovi, poi i puzzle
  $('via').textContent = !restano ? 'Continua →' : fatti ? 'Riprendi da qui →' : 'Inizia da qui →';
  $('via').onclick = () => { location.href = e.n ? linkErrori : a.n ? a.link : p.n ? p.link : e.primo ? linkErrori : p.link; };

  riga('r-errori', linkErrori, e.n ? 'da rigiocare oggi' : e.nuovi ? `${e.nuovi} nuovi da provare` : 'niente da rigiocare', e.n);
  riga('r-aperture', a.link, a.n ? 'linee da ripassare' : 'niente da ripassare: studiane una nuova', a.n);
  riga('r-puzzle', p.link, p.n ? 'quelli che avevi sbagliato' : 'risolvine qualcuno nuovo', p.n);

  // il prossimo errore, già sulla scacchiera
  $('prossimo').hidden = !e.primo;
  if (e.primo) {
    const x = e.primo, nero = x.colore === 'b';
    let mossa = '';
    try { mossa = inParole(new Chess(x.fen).move(x.giocata.san)); } catch { /* resta senza */ }
    $('prossimo-testo').textContent = `Tocca al ${nero ? 'Nero' : 'Bianco'}.${mossa ? ` Avevi giocato ${mossa}: c'è di meglio.` : ''}`;
    $('prossimo-link').href = linkErrori;
    const come = { fen: x.fen, orientation: nero ? 'black' : 'white', viewOnly: true, coordinates: false };
    if (cg) cg.set(come); else cg = Chessground($('board'), come);
  }

  // l'ultima partita giocata tra quelle analizzate
  const quando = (s) => { const g = /\[UTCDate "([\d.]+)"\]/.exec(s.pgn)?.[1] || s.data || '', o = /\[UTCTime "([\d:]+)"\]/.exec(s.pgn)?.[1] || '00:00:00'; return Date.parse(g.replaceAll('.', '-') + 'T' + o + 'Z') || 0; };
  const u = leggi('scacchi-revisione-v1:partite', []).map((s) => ({ s, q: quando(s) })).sort((x, y) => y.q - x.q)[0];
  $('ultima').hidden = !u;
  if (u) {
    const ris = /\[Result "([^"]+)"/.exec(u.s.pgn)?.[1], tuo = u.s.colore === 'black' ? '0-1' : '1-0';
    const esito = ris === '1/2-1/2' ? 'patta' : ris === tuo ? 'vinta' : ris === '1-0' || ris === '0-1' ? 'persa' : '';
    const giorno = u.q ? new Date(u.q).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) : '';
    $('ultima-link').href = `revisione.html?partita=${encodeURIComponent(u.s.id)}`;
    $('ultima-link').querySelector('b').textContent = u.s.titolo.replace(/\s+(1-0|0-1|1\/2-1\/2|\*)\s*$/, '');
    $('ultima-link').querySelector('small').textContent = [esito, giorno].filter(Boolean).join(' · ');
  }
}
disegna();
// torni sulla home senza ricaricarla (tasto indietro, app riaperta): i numeri si aggiornano
addEventListener('pageshow', (e) => { if (e.persisted) disegna(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) disegna(); });
