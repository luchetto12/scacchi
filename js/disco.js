// I progressi (tutte le chiavi "scacchi-…" del browser) vengono copiati anche in un file
// sul computer, tramite il server dell'app. Il file è la copia che vale per tutti: se apri
// l'app da un altro browser (o il browser perde i suoi dati) all'apertura si ricaricano da lì.
// Regola: ogni modifica alza un contatore; vince chi ha il contatore più alto.
//  - file più avanti del browser  → il browser prende i dati del file;
//  - browser più avanti del file  → il browser manda i suoi dati al file;
// Un browser rimasto indietro non può mai sovrascrivere un file più nuovo.
// Va caricato per primo, nell'<head>, come script normale (non modulo).
(function () {
  var PREFISSO = 'scacchi-';
  var CONTA = 'disco-scacchi:n';   // numero dell'ultima modifica che questo browser conosce
  var metti = Storage.prototype.setItem, togli = Storage.prototype.removeItem;
  var numero = function () { return +localStorage.getItem(CONTA) || 0; };
  var mie = function () { return Object.keys(localStorage).filter(function (k) { return k.indexOf(PREFISSO) === 0; }); };

  function leggiFile() {
    var x = new XMLHttpRequest();
    x.open('GET', '/api/dati', false);
    x.send();
    if (x.status !== 200) throw new Error('server');
    return JSON.parse(x.responseText);
  }
  // sostituisce i dati del browser con quelli del file; se qualcosa va storto rimette tutto com'era
  function prendiDalFile(f) {
    var prima = {};
    mie().forEach(function (k) { prima[k] = localStorage.getItem(k); });
    try {
      mie().forEach(function (k) { togli.call(localStorage, k); });
      Object.keys(f.dati).forEach(function (k) { if (k.indexOf(PREFISSO) === 0) metti.call(localStorage, k, f.dati[k]); });
      metti.call(localStorage, CONTA, +f.n);
      return true;
    } catch (e) {
      try {
        mie().forEach(function (k) { togli.call(localStorage, k); });
        Object.keys(prima).forEach(function (k) { metti.call(localStorage, k, prima[k]); });
      } catch (e2) { /* niente da fare */ }
      return false;
    }
  }

  // 1. all'apertura
  var sulDisco = 0;
  try {
    var f = leggiFile();
    sulDisco = +f.n || 0;
    if (sulDisco > numero() && f.dati && Object.keys(f.dati).length) {
      if (!prendiDalFile(f)) return;   // non ci sono riuscito: per sicurezza in questa pagina non salvo niente sul file
    }
  } catch (e) { return; }   // server vecchio o spento: resta tutto solo nel browser, come prima

  // 2. a ogni modifica: copia sul computer (poco dopo, tutto insieme)
  var attesa = null, inviato = sulDisco, inVolo = false, fermo = false;
  function salva() {
    attesa = null;
    var n = numero();
    if (fermo || n <= inviato) return;
    if (inVolo) { programma(); return; }
    var dati = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf(PREFISSO) === 0) dati[k] = localStorage.getItem(k);
    }
    inVolo = true;
    fetch('/api/dati', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ n: n, quando: new Date().toISOString(), dati: dati }) })
      .then(function (r) {
        if (r.ok) inviato = Math.max(inviato, n);
        else if (r.status === 409) {
          // nel frattempo un altro browser ha salvato dati più nuovi: prendo quelli e ricarico
          fermo = true;
          try { if (prendiDalFile(leggiFile())) location.reload(); } catch (e) { /* riproverò alla prossima apertura */ }
        }
      })
      .catch(function () {})
      .then(function () { inVolo = false; if (!fermo && numero() > inviato) programma(5000); });
  }
  function programma(ms) { if (!attesa && !fermo) attesa = setTimeout(salva, ms || 800); }
  function cambiato(k) {
    if (String(k).indexOf(PREFISSO) !== 0) return;
    try { metti.call(localStorage, CONTA, Math.max(numero(), inviato) + 1); } catch (e) { /* pieno */ }
    programma();
  }
  Storage.prototype.setItem = function (k, v) { metti.call(this, k, v); if (this === localStorage) cambiato(k); };
  Storage.prototype.removeItem = function (k) { togli.call(this, k); if (this === localStorage) cambiato(k); };

  // un'altra scheda ha cambiato qualcosa, o l'ultima volta la pagina è stata chiusa prima del salvataggio
  window.addEventListener('storage', function (e) { if (e.key === CONTA) programma(); });
  if (numero() > sulDisco) programma();
  else if (sulDisco === 0 && mie().length) cambiato(PREFISSO);   // prima volta in assoluto: il file non c'è ancora
})();
