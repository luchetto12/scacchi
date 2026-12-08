// Copia i progressi del computer nel file che viene pubblicato con l'app, per il telefono.
// Uso: node tools/progressi-telefono.mjs   (poi commit + push)
import { readFileSync, writeFileSync } from 'node:fs';
const f = JSON.parse(readFileSync(new URL('../dati/progressi-5173.json', import.meta.url), 'utf8'));
writeFileSync(new URL('../progressi-telefono.json', import.meta.url), JSON.stringify({ quando: f.quando, dati: f.dati }));
const p = JSON.parse(f.dati['scacchi-revisione-v1:partite'] || '[]');
console.log(`scritto progressi-telefono.json · salvataggio del ${f.quando} · ${p.length} partite · ${Object.keys(f.dati).length} voci`);
