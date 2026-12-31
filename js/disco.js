// I progressi (tutte le chiavi "scacchi-…" del browser) vengono copiati anche in un file
// sul computer, tramite il server dell'app. Il file è la copia che vale per tutti: se apri
// l'app da un altro browser (o il browser perde i suoi dati) all'apertura si ricaricano da lì.
// Regola: ogni modifica alza un contatore; vince chi ha il contatore più alto.
//  - file più avanti del browser  → il browser prende i dati del file;
//  - browser più avanti del file  → il browser manda i suoi dati al file;
// Se due schede o due browser salvano insieme, le modifiche si uniscono: la pagina non si ricarica
// mai da sola (se no l'esercizio che stai facendo sparirebbe).
// Va caricato per primo, nell'<head>, come script normale (non modulo).
(function () {
  var PREFISSO = 'scacchi-';
  var CONTA = 'disco-scacchi:n';   // numero dell'ultima modifica che questo browser conosce
  var metti = Storage.prototype.setItem, togli = Storage.prototype.removeItem, prendi = Storage.prototype.getItem;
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

  // Unione a tre: "base" è com'era prima, "a" sono le mie modifiche, "b" quelle degli altri.
  // Quello che ha cambiato uno solo si tiene; se la stessa voce l'hanno cambiata tutti e due valgono le mie.
  function oggetto(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function uguali(a, b) { return a === b || (typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b)); }
  function chiaveDi(v) { return v && typeof v === 'object' ? (v.id === undefined ? JSON.stringify(v) : 'id:' + v.id) : typeof v + ':' + v; }
  function perChiave(lista) { var m = new Map(); (Array.isArray(lista) ? lista : []).forEach(function (v) { m.set(chiaveDi(v), v); }); return m; }
  function unisci(base, a, b) {
    if (uguali(a, b) || uguali(b, base)) return a;
    if (uguali(a, base)) return b;
    if (oggetto(a) && oggetto(b)) {
      var o = {}, bb = oggetto(base) ? base : {};
      Object.keys(b).concat(Object.keys(a)).forEach(function (k) {
        if (Object.prototype.hasOwnProperty.call(o, k)) return;
        var r = unisci(bb[k], a[k], b[k]);
        if (r !== undefined) o[k] = r;
      });
      return o;
    }
    // elenchi di partite o di codici: si uniscono; i contatori come [5, 6] no
    if (Array.isArray(a) && Array.isArray(b) && a.concat(b).every(function (v) { return typeof v === 'string' || oggetto(v); })) {
      var mb = perChiave(base), ma = perChiave(a), md = perChiave(b), fuori = [];
      new Set(Array.from(md.keys()).concat(Array.from(ma.keys()))).forEach(function (k) {
        var r = unisci(mb.get(k), ma.get(k), md.get(k));
        if (r !== undefined) fuori.push(r);
      });
      return fuori;
    }
    return a;
  }
  // lo stesso, sui testi salvati (null = la chiave non c'è)
  function unisciTesti(base, a, b) {
    if (a === b || b === base) return a;
    if (a === base) return b;
    if (a === null || b === null) return a === null ? b : a;
    try {
      var x = JSON.parse(a), y = JSON.parse(b), z = null;
      if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') return a;
      try { z = JSON.parse(base); } catch (e) { /* niente base */ }
      return JSON.stringify(unisci(z, x, y));
    } catch (e) { return a; }
  }
  function valore(dati, k) { return dati && typeof dati[k] === 'string' ? dati[k] : null; }

  // 1. all'apertura
  var sulDisco = 0, base = {};   // base: l'ultimo contenuto del file che questa pagina conosce
  try {
    var f = leggiFile();
    sulDisco = +f.n || 0;
    base = f.dati || {};
    if (sulDisco > numero() && f.dati && Object.keys(f.dati).length) {
      if (!prendiDalFile(f)) return;   // non ci sono riuscito: per sicurezza in questa pagina non salvo niente sul file
    }
  } catch (e) { return; }   // server vecchio o spento: resta tutto solo nel browser, come prima

  // 2. a ogni modifica: copia sul computer (poco dopo, tutto insieme)
  var attesa = null, inviato = sulDisco, inVolo = false, fermo = false;
  var vista = {};    // chiave → ultimo valore letto o scritto da questa pagina
  function tutti() {
    var dati = {};
    mie().forEach(function (k) { var v = prendi.call(localStorage, k); if (v !== null) dati[k] = v; });
    return dati;
  }
  // il file è già a questo numero o più avanti: aggiungo le modifiche degli altri alle mie e rimando
  function allinea() {
    var f = leggiFile(), n = +f.n || 0, miei = tutti(), diversi = false;
    var chiavi = new Set(Object.keys(f.dati).concat(Object.keys(miei)));
    chiavi.forEach(function (k) {
      if (k.indexOf(PREFISSO) !== 0) return;
      var mio = valore(miei, k), suo = valore(f.dati, k), nuovo = unisciTesti(valore(base, k), mio, suo);
      if (nuovo !== mio) {
        if (nuovo === null) togli.call(localStorage, k); else metti.call(localStorage, k, nuovo);
      }
      if (nuovo !== suo) diversi = true;
    });
    base = f.dati;
    inviato = n;
    metti.call(localStorage, CONTA, Math.max(numero(), diversi ? n + 1 : n));
  }
  function salva() {
    attesa = null;
    var n = numero();
    if (fermo || n <= inviato) return;
    if (inVolo) { programma(); return; }
    var dati = tutti();
    inVolo = true;
    fetch('/api/dati', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ n: n, da: inviato, quando: new Date().toISOString(), dati: dati }) })
      .then(function (r) {
        if (r.ok) { inviato = Math.max(inviato, n); base = dati; }
        else if (r.status === 409) {
          try { allinea(); } catch (e) { fermo = true; /* browser pieno: riproverò alla prossima apertura */ }
        }
      })
      .catch(function () {})
      .then(function () { inVolo = false; if (!fermo && numero() > inviato) programma(1500); });
  }
  function programma(ms) { if (!attesa && !fermo) attesa = setTimeout(salva, ms || 800); }
  function cambiato(k) {
    if (String(k).indexOf(PREFISSO) !== 0) return;
    try { metti.call(localStorage, CONTA, Math.max(numero(), inviato) + 1); } catch (e) { /* pieno */ }
    programma();
  }
  Storage.prototype.getItem = function (k) {
    var v = prendi.call(this, k);
    if (this === localStorage && String(k).indexOf(PREFISSO) === 0) vista[k] = v;
    return v;
  };
  Storage.prototype.setItem = function (k, v) {
    v = String(v);
    if (this !== localStorage || String(k).indexOf(PREFISSO) !== 0) { metti.call(this, k, v); return; }
    // la pagina scrive partendo da quello che aveva letto: se intanto altri hanno cambiato la chiave, unisco
    metti.call(this, k, vista[k] === undefined ? v : unisciTesti(vista[k], v, prendi.call(this, k)));
    vista[k] = v;
    cambiato(k);
  };
  Storage.prototype.removeItem = function (k) {
    togli.call(this, k);
    if (this === localStorage) { delete vista[k]; cambiato(k); }
  };

  // un'altra scheda ha cambiato qualcosa, o l'ultima volta la pagina è stata chiusa prima del salvataggio
  window.addEventListener('storage', function (e) { if (e.key === CONTA) programma(); });
  if (numero() > sulDisco) programma();
  else if (sulDisco === 0 && mie().length) cambiato(PREFISSO);   // prima volta in assoluto: il file non c'è ancora
})();
