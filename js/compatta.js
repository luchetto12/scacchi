// Sul telefono il browser dà poco spazio ai dati (circa 2,6 milioni di caratteri): le partite
// analizzate non ci starebbero a lungo. Qui i valori grandi vengono salvati compressi (circa
// 5 volte più piccoli) e riaperti da soli quando l'app li legge: il resto dell'app non se ne accorge.
// Sul computer (localhost) non si attiva: lì lo spazio basta e i dati restano come sono.
// Va caricato nell'<head>, come script normale, prima degli altri.
var Compatta = (function () {
  var SEGNO = '\u0001Z';        // i valori compressi cominciano così
  var MAX = 55000, BASE = 32;   // codici sotto 0xD800: sono caratteri che si salvano senza problemi

  function stringi(testo) {
    var s = unescape(encodeURIComponent(testo));   // un carattere = un byte
    if (!s.length) return SEGNO;
    var diz = new Map(), prossimo = 256, out = [], pezzi = [];
    var w = s.charCodeAt(0);
    for (var i = 1; i < s.length; i++) {
      var c = s.charCodeAt(i), chiave = w * 256 + c, k = diz.get(chiave);
      if (k !== undefined) { w = k; continue; }
      out.push(w + BASE);
      if (out.length > 8192) { pezzi.push(String.fromCharCode.apply(null, out)); out = []; }
      diz.set(chiave, prossimo++);
      if (prossimo === MAX) { diz = new Map(); prossimo = 256; }
      w = c;
    }
    out.push(w + BASE);
    pezzi.push(String.fromCharCode.apply(null, out));
    return SEGNO + pezzi.join('');
  }

  function allarga(v) {
    if (v.length <= SEGNO.length) return '';
    var diz = [], prossimo = 256, pezzi = [];
    var i = SEGNO.length, k = v.charCodeAt(i++) - BASE;
    var w = String.fromCharCode(k);
    pezzi.push(w);
    for (; i < v.length; i++) {
      k = v.charCodeAt(i) - BASE;
      if (prossimo === MAX - 1) {            // qui chi ha compresso ha ricominciato il dizionario
        diz = []; prossimo = 256;
        w = String.fromCharCode(k);
        pezzi.push(w);
        continue;
      }
      var e = k < 256 ? String.fromCharCode(k) : (k < prossimo ? diz[k] : w + w.charAt(0));
      pezzi.push(e);
      diz[prossimo++] = w + e.charAt(0);
      w = e;
    }
    return decodeURIComponent(escape(pezzi.join('')));
  }

  var eCompresso = function (v) { return typeof v === 'string' && v.charCodeAt(0) === 1 && v.charAt(1) === 'Z'; };
  var api = { stringi: stringi, allarga: allarga, attivo: false };
  if (typeof location === 'undefined' || typeof Storage === 'undefined') return api;

  var locale = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var prova = false;
  try { prova = sessionStorage.getItem('compatta-prova') === '1'; } catch (e) { /* niente */ }
  var leggi = Storage.prototype.getItem, metti = Storage.prototype.setItem;
  // leggere funziona sempre, anche sul computer: un valore compresso viene comunque riaperto
  // riaprire un valore compresso è lento sul telefono: lo si fa una volta sola per pagina
  var giaAperti = new Map();   // chiave → [valore compresso, valore aperto]
  Storage.prototype.getItem = function (k) {
    var v = leggi.call(this, k);
    if (!eCompresso(v)) return v;
    var m = giaAperti.get(k);
    if (m && m[0] === v) return m[1];
    try { var a = allarga(v); giaAperti.set(k, [v, a]); return a; } catch (e) { return null; }
  };
  var comprimi = function (k, v) {
    var c = stringi(v);
    if (c.length < v.length && allarga(c) === v) { giaAperti.set(String(k), [c, v]); return c; }   // compresso solo se si riapre identico
    return v;
  };
  var grande = function (that, k, v) { return that === localStorage && v.length > 20000 && String(k).indexOf('scacchi-') === 0; };
  api.attivo = !locale || prova;
  Storage.prototype.setItem = function (k, v) {
    v = String(v);
    if (api.attivo) { metti.call(this, k, grande(this, k, v) ? comprimi(k, v) : v); return; }
    // sul computer si comprime solo se il browser è pieno (così non si perdono partite)
    try { metti.call(this, k, v); } catch (e) {
      if (!grande(this, k, v)) throw e;
      metti.call(this, k, comprimi(k, v));
    }
  };
  return api;
})();
