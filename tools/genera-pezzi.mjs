// Genera il set di pezzi "Cicciotti" (originale, effetto 3D) in assets/pezzi/cicciotti/.
// Uso: node tools/genera-pezzi.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const base = '<path d="M17 84 Q17 78 24 77 L76 77 Q83 78 83 84 L83 88 Q83 92 78 92 L22 92 Q17 92 17 88 Z"/>';
const P = {
  P: { s: '<circle cx="50" cy="27" r="14"/><path d="M33 47 Q33 41 39 41 L61 41 Q67 41 67 47 Q67 50 62 50 L38 50 Q33 50 33 47 Z"/><path d="M30 80 C32 66 40 58 43 49 L57 49 C60 58 68 66 70 80 Z"/><path d="M21 84 Q21 77 29 76 L71 76 Q79 77 79 84 L79 87 Q79 91 74 91 L26 91 Q21 91 21 87 Z"/>', d: '' },
  R: { s: base + '<path d="M28 78 L32 45 L68 45 L72 78 Z"/><path d="M24 44 Q24 38 30 38 L70 38 Q76 38 76 44 L76 46 Q76 49 72 49 L28 49 Q24 49 24 46 Z"/><path d="M24 14 Q24 11 27 11 L35 11 Q38 11 38 14 L38 20 L44 20 L44 14 Q44 11 47 11 L53 11 Q56 11 56 14 L56 20 L62 20 L62 14 Q62 11 65 11 L73 11 Q76 11 76 14 L76 36 Q76 40 72 40 L28 40 Q24 40 24 36 Z"/>', d: '<path d="M33 66 L67 66"/>' },
  N: { s: '<path d="M19 85 Q19 78 26 77 L76 77 Q83 78 83 85 L83 88 Q83 92 78 92 L24 92 Q19 92 19 88 Z"/><path d="M33 80 C31 68 37 59 47 52 C41 54 34 58 28 60 C20 63 13 57 15 49 C17 43 25 37 31 31 C35 25 40 19 45 15 L45 6 L52 12 L57 6 L59 15 C74 20 84 35 82 54 C81 66 77 73 76 80 Z"/>', d: '<path d="M20 50 L21.5 50.5"/><path d="M61 19 C70 27 75 39 74 56"/><path d="M16 54 C19 56 23 57 27 56"/>', occhio: true },
  B: { s: base + '<path d="M34 78 C34 68 39 62 43 58 L57 58 C61 62 66 68 66 78 Z"/><path d="M31 56 Q31 51 37 51 L63 51 Q69 51 69 56 Q69 61 63 61 L37 61 Q31 61 31 56 Z"/><path d="M50 14 C63 23 70 33 68 43 C66 50 59 53 50 53 C41 53 34 50 32 43 C30 33 37 23 50 14 Z"/><circle cx="50" cy="10" r="6"/>', d: '<path d="M58 27 L47 38"/>' },
  Q: { s: base + '<path d="M27 78 L18 34 L34 52 L35 27 L44 50 L50 22 L56 50 L65 27 L66 52 L82 34 L73 78 Z"/><path d="M25 72 Q25 66 31 66 L69 66 Q75 66 75 72 Q75 77 69 77 L31 77 Q25 77 25 72 Z"/><circle cx="18" cy="30" r="6"/><circle cx="35" cy="23" r="6"/><circle cx="50" cy="17" r="6.5"/><circle cx="65" cy="23" r="6"/><circle cx="82" cy="30" r="6"/>', d: '' },
  K: { s: base + '<path d="M29 78 C26 66 18 58 18 48 C18 37 29 32 39 37 C43 39 47 43 50 49 C53 43 57 39 61 37 C71 32 82 37 82 48 C82 58 74 66 71 78 Z"/><path d="M25 72 Q25 66 31 66 L69 66 Q75 66 75 72 Q75 77 69 77 L31 77 Q25 77 25 72 Z"/><path d="M41 49 C41 39 45 32 50 30 C55 32 59 39 59 49 Z"/><rect x="45.5" y="4" width="9" height="27" rx="2.5"/><rect x="38" y="10" width="24" height="9" rx="2.5"/>', d: '' },
};
const C = {
  w: { m: '#fdfcff', s: '#d6d0e8', o: '#4a4458', h: '#ffffff', bo: '#c2bbd8', luce: 0 },
  b: { m: '#5d5772', s: '#3f3a52', o: '#1e1b2a', h: '#8d87a6', bo: '#2f2b3f', luce: 0.45 },
};
const svg = (col, t) => {
  const c = C[col], p = P[t];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><clipPath id="f">${p.s}</clipPath></defs>`
    + `<g fill="${c.o}" stroke="${c.o}" stroke-width="6" stroke-linejoin="round">${p.s}</g>`
    + `<g fill="${c.m}">${p.s}</g>`
    + `<g clip-path="url(#f)"><path d="M60 0 C51 35 51 68 60 100 L100 100 L100 0 Z" fill="${c.s}"/>`
    + (c.luce ? `<path d="M27 0 C21 35 21 68 27 100 L32 100 C26 68 26 35 32 0 Z" fill="${c.h}" opacity="${c.luce}"/>` : '')
    + `<rect x="0" y="85" width="100" height="15" fill="${c.bo}" opacity=".8"/></g>`
    + (p.d ? `<g fill="none" stroke="${c.o}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${p.d}</g>` : '')
    + (p.occhio ? `<ellipse cx="44" cy="28" rx="2.6" ry="3.2" fill="${c.o}"/>` : '')
    + '</svg>';
};
const dir = new URL('../assets/pezzi/cicciotti/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const col of ['w', 'b']) for (const t of Object.keys(P)) writeFileSync(new URL(`${col}${t}.svg`, dir), svg(col, t));
console.log('12 pezzi scritti in assets/pezzi/cicciotti/');
