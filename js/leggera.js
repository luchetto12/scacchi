// Modalità leggera (per il telefono): Stockfish pensa meno, gira un motore alla volta
// e le partite non si analizzano da sole. Accesa da sola sui telefoni; si cambia da ⚙.
// Funziona "dall'esterno": intercetta i comandi mandati ai motori, così il resto
// dell'app non cambia. Va caricato prima degli altri script.
(function () {
  const CHIAVE = 'impostazione-leggera';   // non inizia con "scacchi-": non viaggia coi progressi
  const telefono = (() => {
    try {
      return /iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent) ||
        (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
    } catch { return false; }
  })();
  const scelta = localStorage.getItem(CHIAVE);
  const attiva = scelta ? scelta === '1' : telefono;

  window.Leggera = {
    attiva,
    telefono,
    imposta(si) { localStorage.setItem(CHIAVE, si ? '1' : '0'); },
    // "go depth 16 movetime 1500" → "go depth 14 movetime 750" (al massimo 1 secondo)
    limite(cmd) {
      if (!/^go /.test(cmd) || !/ movetime /.test(cmd) || !/ depth /.test(cmd)) return cmd;
      return cmd
        .replace(/ depth (\d+)/, (_, d) => ' depth ' + Math.max(10, +d - 2))
        .replace(/ movetime (\d+)/, (_, t) => ' movetime ' + Math.max(250, Math.min(1000, Math.round(+t / 2))));
    },
  };
  if (!attiva || typeof Worker === 'undefined') return;

  // Un motore alla volta: se un altro sta già pensando, la ricerca aspetta il suo turno.
  const Originale = window.Worker;
  const occupati = new Set();
  const attesa = [];   // motori con una ricerca in attesa
  const libera = (m) => {
    occupati.delete(m);
    while (!occupati.size && attesa.length) attesa.shift().parti();
  };

  window.Worker = class extends Originale {
    constructor(url, opz) {
      super(url, opz);
      this.motore = /stockfish/i.test(String(url));
      if (!this.motore) return;
      this.inAttesa = null;
      this.addEventListener('message', (e) => {
        if (typeof e.data === 'string' && e.data.startsWith('bestmove')) libera(this);
      });
    }
    parti() {
      const cmd = this.inAttesa;
      this.inAttesa = null;
      occupati.add(this);
      super.postMessage(cmd);
    }
    postMessage(msg, ...resto) {
      if (!this.motore || typeof msg !== 'string') return super.postMessage(msg, ...resto);
      if (msg.startsWith('setoption name Hash')) msg = 'setoption name Hash value 16';
      if (msg.startsWith('go ')) {
        this.inAttesa = Leggera.limite(msg);
        if (occupati.size && !occupati.has(this)) attesa.push(this);
        else this.parti();
        return;
      }
      if (msg === 'stop' && this.inAttesa) {   // fermato prima di partire: parte e si ferma subito
        const i = attesa.indexOf(this);
        if (i >= 0) attesa.splice(i, 1);
        this.parti();
      }
      return super.postMessage(msg);
    }
    terminate() {
      const i = attesa.indexOf(this);
      if (i >= 0) attesa.splice(i, 1);
      this.inAttesa = null;
      super.terminate();
      libera(this);
    }
  };
})();
