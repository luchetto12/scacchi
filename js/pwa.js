// App sul telefono: uso senza rete e progressi presi dal computer.
// Sul computer (localhost) non serve e non si attiva.
(function () {
  var locale = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (locale) return;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  // I progressi del computer sono pubblicati insieme all'app (progressi-telefono.json):
  // alla prima apertura il telefono li prende da solo; poi si possono riprendere dall'ingranaggio.
  var PREFISSO = 'scacchi-', FATTO = 'telefono:progressi-presi';
  function avviso(testo) {
    var d = document.getElementById('avviso-progressi');
    if (!testo) { if (d) d.remove(); return; }
    if (!d) {
      d = document.createElement('div');
      d.id = 'avviso-progressi';
      d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999;padding:.8rem 1rem calc(.8rem + env(safe-area-inset-bottom));background:#3e5a1f;color:#fff;font:600 .95rem system-ui,sans-serif;text-align:center';
      (document.body || document.documentElement).appendChild(d);
    }
    d.textContent = testo;
  }
  // sostituisce i progressi del telefono con quelli pubblicati; se non ci stanno rimette tutto com'era
  window.prendiProgressi = function () {
    avviso('Scarico i tuoi progressi dal computer…');
    return fetch('progressi-telefono.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('manca'); return r.json(); })
      .then(function (f) {
        if (!f || typeof f.dati !== 'object') throw new Error('file');
        var prima = {};
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PREFISSO) === 0) prima[k] = localStorage.getItem(k); });
        try {
          Object.keys(prima).forEach(function (k) { localStorage.removeItem(k); });
          Object.keys(f.dati).forEach(function (k) { if (k.indexOf(PREFISSO) === 0) localStorage.setItem(k, f.dati[k]); });
          localStorage.setItem(FATTO, f.quando || '1');
        } catch (e) {
          Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PREFISSO) === 0) localStorage.removeItem(k); });
          Object.keys(prima).forEach(function (k) { try { localStorage.setItem(k, prima[k]); } catch (e2) { /* niente */ } });
          throw new Error('spazio');
        }
        location.reload();
      })
      .catch(function (e) {
        avviso(e.message === 'spazio' ? 'I progressi non entrano nel telefono: non ho cambiato niente.' : 'Non riesco a scaricare i progressi: riprova con la rete.');
        setTimeout(function () { avviso(''); }, 5000);
        return false;
      });
  };
  window.progressiDelComputer = function () { return localStorage.getItem(FATTO); };
  // prima apertura: sul telefono non ci sono ancora partite analizzate
  if (!localStorage.getItem(FATTO) && !localStorage.getItem('scacchi-revisione-v1:partite')) {
    if (document.body) window.prendiProgressi(); else document.addEventListener('DOMContentLoaded', window.prendiProgressi);
  }
})();
