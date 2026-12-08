// Calcola la tabella «re e pedone contro re» e la salva in assets/kpk.bin (la usa la pagina Allenamento).
// Uso: node tools/genera-kpk.mjs
import { writeFileSync } from 'node:fs';
import { tabella } from '../js/kpk.js';
const t = tabella();
writeFileSync(new URL('../assets/kpk.bin', import.meta.url), t);
console.log('scritto assets/kpk.bin ·', t.length, 'posizioni ·', t.filter((v) => v && v !== 255).length, 'vinte ·', 'più lunga', t.reduce((a, v) => (v !== 255 && v > a ? v : a), 0));
