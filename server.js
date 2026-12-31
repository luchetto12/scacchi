// Piccolo server locale: serve l'app su http://localhost:5173 e apre il browser.
import http from 'node:http';
import { readFile, writeFile, rename, mkdir, stat, copyFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 5173;
const TIPI = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

// I progressi stanno anche in un file sul computer (dati/progressi-<porta>.json):
// così non si perdono se il browser cancella i suoi dati.
const DATI = join(ROOT, 'dati');
const FILE_DATI = join(DATI, `progressi-${PORT}.json`);

let turno = Promise.resolve();   // un salvataggio alla volta
async function apiDati(req, res) {
  if (req.method === 'GET') {
    try {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(await readFile(FILE_DATI));
    } catch { res.end('{"n":0,"dati":{}}'); }
    return;
  }
  if (req.method !== 'PUT') { res.writeHead(405).end(); return; }
  if ((req.headers.origin || url) !== url && req.headers.origin !== `http://127.0.0.1:${PORT}`) { res.writeHead(403).end(); return; }
  const pezzi = [];
  let lungo = 0;
  for await (const p of req) { lungo += p.length; if (lungo > 80e6) { res.writeHead(413).end(); return; } pezzi.push(p); }
  const corpo = Buffer.concat(pezzi);
  await (turno = turno.then(() => salvaDati(corpo, res)).catch(() => {}));
}
async function salvaDati(corpo, res) {
  try {
    const nuovo = JSON.parse(corpo.toString('utf8'));
    if (typeof nuovo.n !== 'number' || typeof nuovo.dati !== 'object') throw new Error('formato');
    await mkdir(DATI, { recursive: true });
    // un browser rimasto indietro non può sovrascrivere dati più nuovi: deve prima ricaricarli
    let sulDisco = 0;
    try { sulDisco = +JSON.parse(await readFile(FILE_DATI, 'utf8')).n || 0; } catch { /* nessun file ancora */ }
    // "da" = il numero del file da cui è partito: se intanto è cambiato, deve prima unire le modifiche
    if (nuovo.n <= sulDisco || (typeof nuovo.da === 'number' && nuovo.da !== sulDisco)) { res.writeHead(409).end(); return; }
    // se il nuovo salvataggio è molto più piccolo del vecchio, tengo una copia del vecchio (con la data nel nome)
    const vecchio = await stat(FILE_DATI).catch(() => null);
    if (vecchio && corpo.length < vecchio.size / 2) {
      await mkdir(join(DATI, 'salvataggi'), { recursive: true });
      await copyFile(FILE_DATI, join(DATI, 'salvataggi', `progressi-${PORT}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`));
    }
    await writeFile(FILE_DATI + '.tmp', corpo);
    await rename(FILE_DATI + '.tmp', FILE_DATI);
    res.writeHead(204).end();
  } catch { res.writeHead(400).end(); }
}

const server = http.createServer(async (req, res) => {
  const percorso = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (percorso === '/api/dati') { apiDati(req, res).catch(() => { try { res.writeHead(500).end(); } catch { /* già risposto */ } }); return; }
  if (percorso.startsWith('/dati/')) { res.writeHead(403).end(); return; }
  const file = normalize(join(ROOT, percorso === '/' ? 'index.html' : percorso));
  if (!file.startsWith(normalize(ROOT)) || file.includes('node_modules')) { res.writeHead(403).end(); return; }
  try {
    const dati = await readFile(file);
    res.writeHead(200, { 'Content-Type': TIPI[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(dati);
  } catch {
    res.writeHead(404).end('Non trovato');
  }
});

const url = `http://localhost:${PORT}`;
const apri = () => { if (!process.env.NO_OPEN) exec(process.platform === 'win32' ? `start "" ${url}` : `open ${url}`); };

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    // L'app e' gia' accesa (altra finestra): apro solo il browser.
    console.log(`L'app e' gia' accesa: apro ${url}`);
    apri();
    setTimeout(() => process.exit(0), 1500);
  } else throw e;
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Scacchi - Aperture: ${url}   (chiudi questa finestra per spegnere l'app)`);
  apri();
});