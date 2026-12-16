// App pubblicata (telefono o computer di altri): funziona anche senza rete.
// I progressi non sono pubblicati: ognuno ha i suoi, nel proprio browser (vedi benvenuto.js).
(function () {
  // Progressi salvati prima che il nome utente fosse chiesto: lo ricavo dalle partite
  var UTENTE = 'scacchi-revisione-v1:utente';
  try {
    if (!localStorage.getItem(UTENTE)) {
      var conta = {}, meglio = '';
      (JSON.parse(localStorage.getItem('scacchi-revisione-v1:partite')) || []).forEach(function (s) {
        var m = new RegExp('\\[' + (s.colore === 'black' ? 'Black' : 'White') + ' "([^"]+)"').exec(s.pgn || '');
        if (!m) return;
        conta[m[1]] = (conta[m[1]] || 0) + 1;
        if (!meglio || conta[m[1]] > conta[meglio]) meglio = m[1];
      });
      if (meglio) localStorage.setItem(UTENTE, meglio);
    }
  } catch (e) { /* niente */ }
  // Sul computer (localhost) l'uso senza rete non serve
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
