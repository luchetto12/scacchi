// App sul telefono: uso senza rete. Sul computer (localhost) non serve e non si attiva.
(function () {
  var locale = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (!locale && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
