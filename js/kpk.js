// Tabella esatta del finale «re e pedone contro re» (il pedone è sempre del Bianco).
// Per ogni posizione dice se il Bianco vince e in quante semimosse arriva a fare donna
// (una donna che non si può prendere e senza stallo). Tutto il resto è patta.
// Case: 0 = a1, 1 = b1 … 63 = h8.
const col = (s) => s & 7, riga = (s) => s >> 3;
const dist = (a, b) => Math.max(Math.abs(col(a) - col(b)), Math.abs(riga(a) - riga(b)));
const VICINE = Array.from({ length: 64 }, (_, s) => {
  const v = [];
  for (let d = 0; d < 64; d++) if (d !== s && dist(s, d) === 1) v.push(d);
  return v;
});
const pedoneAttacca = (p, s) => riga(s) === riga(p) + 1 && Math.abs(col(s) - col(p)) === 1;
const indice = (bianco, wk, bk, p) => ((bianco ? 0 : 1) * 64 + wk) * 64 * 48 + bk * 48 + (p - 8);

let T = null;   // 0 = patta · 255 = posizione impossibile · n = il Bianco fa donna in n semimosse

const valida = (bianco, wk, bk, p) => wk !== bk && wk !== p && bk !== p && dist(wk, bk) > 1 && !(bianco && pedoneAttacca(p, bk));

// la donna appena nata in q dà scacco al re in bk? (il re bianco può stare in mezzo)
function donnaAttacca(q, bk, wk) {
  const dc = Math.sign(col(bk) - col(q)), dr = Math.sign(riga(bk) - riga(q));
  const stessaLinea = col(q) === col(bk) || riga(q) === riga(bk) || Math.abs(col(q) - col(bk)) === Math.abs(riga(q) - riga(bk));
  if (!stessaLinea) return false;
  for (let s = q + dc + dr * 8; s !== bk; s += dc + dr * 8) if (s === wk) return false;
  return true;
}
// dopo la promozione a donna in q: il Bianco ha vinto davvero?
function donnaBuona(q, wk, bk) {
  if (dist(bk, q) === 1 && dist(wk, q) > 1) return false;   // il re nero la prende
  if (donnaAttacca(q, bk, wk)) return true;                  // scacco: non è stallo
  // stallo? il re nero deve avere almeno una casa
  return VICINE[bk].some((d) => d !== q && dist(d, wk) > 1 && !donnaAttacca(q, d, wk));
}

// mosse del Bianco: [da, a, valore] · valore = semimosse per vincere dopo la mossa (0 = patta)
function mosseBianco(wk, bk, p) {
  const out = [];
  for (const d of VICINE[wk]) if (d !== p && dist(d, bk) > 1) out.push([wk, d, T[indice(false, d, bk, p)]]);
  const su = p + 8;
  if (su !== wk && su !== bk) {
    if (riga(su) === 7) out.push([p, su, donnaBuona(su, wk, bk) ? 1 : 0, true]);
    else {
      out.push([p, su, T[indice(false, wk, bk, su)]]);
      if (riga(p) === 1 && su + 8 !== wk && su + 8 !== bk) out.push([p, su + 8, T[indice(false, wk, bk, su + 8)]]);
    }
  }
  return out;
}
// mosse del Nero: [da, a, valore] · valore 0 = patta (anche quando prende il pedone)
function mosseNero(wk, bk, p) {
  const out = [];
  for (const d of VICINE[bk]) {
    if (dist(d, wk) <= 1 || pedoneAttacca(p, d)) continue;
    out.push([bk, d, d === p ? 0 : T[indice(true, wk, d, p)], false, d === p]);
  }
  return out;
}

export function prepara() {
  if (T) return;
  T = new Uint8Array(2 * 64 * 64 * 48);
  const buone = [];
  for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let p = 8; p < 56; p++) for (let b = 0; b < 2; b++) {
    if (valida(!!b, wk, bk, p)) buone.push([!!b, wk, bk, p]); else T[indice(!!b, wk, bk, p)] = 255;
  }
  // ripeto finché non cambia più niente: a ogni giro si scoprono le vittorie più lunghe di una semimossa
  let aperte = buone;
  for (let giro = 1; giro < 250; giro++) {
    const nuove = [], resto = [];
    for (const x of aperte) {
      const [b, wk, bk, p] = x;
      // i valori si assegnano in ordine crescente: se oggi trovo una mossa buona, la più corta è proprio "giro"
      const ms = b ? mosseBianco(wk, bk, p) : mosseNero(wk, bk, p);
      const v = (b ? ms.some((m) => m[2]) : ms.length > 0 && ms.every((m) => m[2])) ? giro : 0;
      if (v) nuove.push([indice(b, wk, bk, p), v]); else resto.push(x);
    }
    if (!nuove.length) break;
    for (const [i, v] of nuove) T[i] = v;
    aperte = resto;
  }
}

// nel browser la tabella è già calcolata in un file (tools/genera-kpk.mjs); se manca la calcolo qui
export async function carica() {
  if (T) return;
  try {
    const r = await fetch('assets/kpk.bin');
    const b = new Uint8Array(await r.arrayBuffer());
    if (r.ok && b.length === 2 * 64 * 64 * 48) { T = b; return; }
  } catch { /* la calcolo */ }
  prepara();
}
export const tabella = () => { prepara(); return T; };

// ── per chi usa la tabella: le case sono scritte come 'e4' ──
const numero = (c) => c.charCodeAt(0) - 97 + (c.charCodeAt(1) - 49) * 8;
const nome = (s) => 'abcdefgh'[col(s)] + (riga(s) + 1);
export const casa = { numero, nome, col, riga, dist };

// posizione → { bianco, wk, bk, p } oppure null se non è re+pedone bianco contro re
export function leggi(fen) {
  const [pezzi, turno] = fen.split(' ');
  let wk = -1, bk = -1, p = -1, altri = 0;
  pezzi.split('/').forEach((r, i) => {
    let c = 0;
    for (const ch of r) {
      if (ch >= '1' && ch <= '8') { c += +ch; continue; }
      const s = (7 - i) * 8 + c;
      if (ch === 'K') wk = s; else if (ch === 'k') bk = s; else if (ch === 'P' && p < 0) p = s; else altri++;
      c++;
    }
  });
  if (altri || wk < 0 || bk < 0 || p < 8 || p > 55) return null;
  return { bianco: turno === 'w', wk, bk, p };
}
export function scrivi({ bianco, wk, bk, p }) {
  let fen = '';
  for (let r = 7; r >= 0; r--) {
    let vuote = 0;
    for (let c = 0; c < 8; c++) {
      const s = r * 8 + c, ch = s === wk ? 'K' : s === bk ? 'k' : s === p ? 'P' : '';
      if (!ch) vuote++; else { if (vuote) fen += vuote; vuote = 0; fen += ch; }
    }
    if (vuote) fen += vuote;
    if (r) fen += '/';
  }
  return `${fen} ${bianco ? 'w' : 'b'} - - 0 1`;
}
export const esiste = (x) => valida(x.bianco, x.wk, x.bk, x.p);
// 0 = patta · n = il Bianco vince (fa donna in n semimosse)
export function valore(x) { prepara(); const v = T[indice(x.bianco, x.wk, x.bk, x.p)]; return v === 255 ? 0 : v; }
// tutte le mosse di chi deve muovere: { da, a, uci, vince (vince il Bianco dopo la mossa), n, promuove, prende }
export function mosse(x) {
  prepara();
  const ms = x.bianco ? mosseBianco(x.wk, x.bk, x.p) : mosseNero(x.wk, x.bk, x.p);
  return ms.map(([da, a, v, promuove, prende]) => ({ da: nome(da), a: nome(a), uci: nome(da) + nome(a) + (promuove ? 'q' : ''), vince: v > 0 && v !== 255, n: v, promuove: !!promuove, prende: !!prende }));
}
