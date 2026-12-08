// Stockfish in un Web Worker. Due tipi di lavoro:
//  - analizza(fen): valutazione per la barra (ragiona qualche secondo);
//  - valuta(fen):   valutazione "su richiesta" (es. dopo una mossa sbagliata),
//                   restituisce una Promise con { cp, matto } dal lato del Bianco.

const LIMITE_BARRA = 'go depth 30 movetime 4000';   // ragiona fino a ~4 secondi (si interrompe se serve altro)
const LIMITE_VALUTA = 'go depth 14 movetime 800';   // veloce, basta per capire se è un errore

export class Motore {
  constructor({ onValutazione, onStato }) {
    this.onValutazione = onValutazione;
    this.onStato = onStato || (() => {});
    this.pronto = false;
    this.lavoro = null;   // lavoro in corso: { tipo, fen, ok?, ultima }
    this.barra = null;    // FEN in attesa per la barra (solo l'ultima conta)
    this.coda = [];       // valutazioni su richiesta in attesa
    try {
      this.worker = new Worker('vendor/stockfish-19-lite-single.js');
    } catch (e) {
      this.onStato('Stockfish non disponibile');
      return;
    }
    this.worker.onmessage = (e) => this.#riga(String(e.data));
    this.worker.onerror = () => this.onStato('Errore nel caricamento di Stockfish');
    this.#invia('uci');
  }

  #invia(cmd) { this.worker?.postMessage(cmd); }

  analizza(fen) {
    if (!this.worker) return;
    this.barra = fen;
    this.#prossimo();
  }

  valuta(fen) {
    if (!this.worker) return Promise.resolve(null);
    return new Promise((ok) => { this.coda.push({ fen, ok }); this.#prossimo(); });
  }

  #prossimo() {
    if (!this.pronto) return;
    if (this.lavoro) {
      // una ricerca per la barra si interrompe se c'è altro da fare
      if (this.lavoro.tipo === 'barra' && !this.lavoro.fermato && (this.coda.length || this.barra)) {
        this.lavoro.fermato = true;
        if (!this.barra) this.barra = this.lavoro.fen; // riprenderà dopo la valutazione
        this.#invia('stop');
      }
      return;
    }
    let l;
    if (this.coda.length) l = { tipo: 'valuta', ...this.coda.shift() };
    else if (this.barra) { l = { tipo: 'barra', fen: this.barra }; this.barra = null; }
    else return;
    l.ultima = null;
    this.lavoro = l;
    this.#invia('position fen ' + l.fen);
    this.#invia(l.tipo === 'barra' ? LIMITE_BARRA : LIMITE_VALUTA);
  }

  #riga(r) {
    if (r === 'uciok') {
      this.#invia('setoption name Hash value 32');
      this.#invia('isready');
    } else if (r === 'readyok') {
      if (!this.pronto) { this.pronto = true; this.onStato('pronto'); }
      this.#prossimo();
    } else if (r.startsWith('bestmove')) {
      const l = this.lavoro;
      this.lavoro = null;
      if (l?.tipo === 'valuta') l.ok(l.ultima);
      this.#prossimo();
    } else if (r.startsWith('info') && r.includes(' score ') && this.lavoro) {
      if (r.includes(' upperbound') || r.includes(' lowerbound')) return;
      const cp = / score cp (-?\d+)/.exec(r);
      const mt = / score mate (-?\d+)/.exec(r);
      if (!cp && !mt) return;
      const l = this.lavoro;
      const segno = l.fen.split(' ')[1] === 'b' ? -1 : 1;   // Stockfish valuta dal lato di chi muove
      let matto = null;
      if (mt) matto = +mt[1] === 0 ? -segno : segno * +mt[1]; // "mate 0" = chi muove ha preso matto
      const v = {
        fen: l.fen,
        profondita: +(/ depth (\d+)/.exec(r)?.[1] || 0),
        cp: cp ? segno * +cp[1] : null,
        matto,
        miglioreUci: / pv (\S+)/.exec(r)?.[1] || null,
      };
      l.ultima = v;
      if (l.tipo === 'barra' && !l.fermato) this.onValutazione(v);
    }
  }
}

// Probabilità di vittoria (-1..1) come su Lichess, per riempire la barra.
export function vantaggio({ cp, matto }) {
  if (matto != null) return matto > 0 ? 1 : -1;
  return 2 / (1 + Math.exp(-0.00368208 * cp)) - 1;
}

// Valutazione come numero unico in centipedoni (il matto conta moltissimo).
export function centipedoni({ cp, matto }) {
  if (matto != null) return Math.sign(matto) * (10000 - Math.abs(matto));
  return cp;
}

export function testoValutazione({ cp, matto }) {
  if (matto != null) return (matto > 0 ? '#' : '#-') + Math.abs(matto);
  const v = cp / 100;
  return (v > 0 ? '+' : '') + v.toFixed(1);
}

// Stockfish come avversario in "Gioca da qui": un secondo motore, indebolito
// con "Skill Level" (0 = debolissimo, 20 = massimo), che pensa poco.
export class Avversario {
  constructor() {
    this.livello = 5;
    this.attesa = null;   // risolve la Promise della mossa in corso
    this.pronto = null;
  }
  #avvia() {
    if (this.pronto) return this.pronto;
    this.pronto = new Promise((ok) => {
      try { this.worker = new Worker('vendor/stockfish-19-lite-single.js'); } catch { ok(false); return; }
      this.worker.onmessage = (e) => {
        const r = String(e.data);
        if (r === 'uciok') { this.worker.postMessage('setoption name Hash value 16'); this.worker.postMessage('isready'); }
        else if (r === 'readyok') ok(true);
        else if (r.startsWith('bestmove')) { const a = this.attesa; this.attesa = null; a?.(r.split(' ')[1]); }
      };
      this.worker.postMessage('uci');
    });
    return this.pronto;
  }
  // restituisce la mossa in formato uci (es. "e7e5"), o null
  async mossa(fen, ms = 600) {
    if (!(await this.#avvia())) return null;
    if (this.attesa) { this.worker.postMessage('stop'); await new Promise((r) => setTimeout(r, 50)); }
    return new Promise((ok) => {
      this.attesa = (uci) => ok(uci && uci !== '(none)' ? uci : null);
      this.worker.postMessage('setoption name Skill Level value ' + this.livello);
      this.worker.postMessage('position fen ' + fen);
      this.worker.postMessage('go movetime ' + ms);
    });
  }
}

// Avversario debole "umano" per la partita a tempo: Stockfish guarda poche mosse avanti
// (così non vede le tattiche lunghe, come un principiante) e ogni tanto sceglie una mossa
// che gli sembra quasi buona invece della migliore. Non gioca mai mosse a caso.
export class Debole {
  constructor() { this.pronto = null; this.ascolta = null; }
  #avvia() {
    if (this.pronto) return this.pronto;
    this.pronto = new Promise((ok) => {
      try { this.worker = new Worker('vendor/stockfish-19-lite-single.js'); } catch { ok(false); return; }
      this.worker.onmessage = (e) => {
        const r = String(e.data);
        if (r === 'uciok') { this.worker.postMessage('setoption name MultiPV value 5'); this.worker.postMessage('isready'); }
        else if (r === 'readyok') ok(true);
        else this.ascolta?.(r);
      };
      this.worker.postMessage('uci');
    });
    return this.pronto;
  }
  // prof = quante semimosse guarda avanti · sviste = probabilità (0-1) di non giocare la migliore
  // tolleranza = quanto può essere peggiore (in centipedoni) la mossa scelta per svista
  async mossa(fen, { prof, sviste, tolleranza }) {
    if (!(await this.#avvia())) return null;
    const linee = await new Promise((ok) => {
      const righe = new Map();
      this.ascolta = (r) => {
        if (r.startsWith('info') && r.includes(' pv ') && !r.includes('bound')) {
          const cp = / score cp (-?\d+)/.exec(r), mt = / score mate (-?\d+)/.exec(r);
          righe.set(+(/ multipv (\d+)/.exec(r)?.[1] || 1), { uci: / pv (\S+)/.exec(r)[1], cp: cp ? +cp[1] : (+mt[1] > 0 ? 10000 : -10000) });
        } else if (r.startsWith('bestmove')) { this.ascolta = null; ok([...righe.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1])); }
      };
      this.worker.postMessage('position fen ' + fen);
      this.worker.postMessage('go depth ' + prof);
    });
    if (!linee.length) return null;
    const altre = linee.slice(1).filter((l) => linee[0].cp - l.cp <= tolleranza && l.cp > -9000);
    if (altre.length && linee[0].cp < 9000 && Math.random() < sviste) return altre[Math.floor(Math.random() * altre.length)].uci;
    return linee[0].uci;
  }
}
