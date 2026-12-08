// Repertorio: Difesa Scandinava — tu giochi il Nero contro 1.e4.
// 1.e4 d5: attacchi subito il pedone del Bianco. Dopo 2.exd5 riprendi con la donna
// e la metti al sicuro in a5. Piano semplice: cavallo in f6, pedone in c6,
// alfiere in f5, pedone in e6, poi arrocco o cavallo in d7.
// "mosse" = la linea in notazione standard (serve al programma, non viene mostrata).
// "peso"  = quanto spesso il Bianco sceglie quella risposta (più alto = più comune).
// Le note delle tue mosse stanno nel dizionario NOTE qui sotto: ogni linea prende
// quelle delle sue mosse. "diverse" serve quando la stessa mossa ha un senso diverso.
//
// Regola: in ogni posizione il Nero ha UNA sola mossa giusta.
// Controllo: npm run verifica

const NOTE = {
  '1...d5': 'La Scandinava: attacchi subito il pedone in e4. Il Bianco deve decidere adesso cosa fare.',
  '2...Qxd5': 'Riprendi il pedone con la donna: il materiale torna pari e la donna controlla il centro.',
  '3...Qa5': 'La donna scappa in a5: è al sicuro, inchioda il cavallo in c3 e guarda la casa e5 e il re bianco.',
  '4...Nf6': 'Il cavallo in f6 si sviluppa verso il centro e protegge la casa d5.',
  '5...c6': 'Il pedone in c6 dà una via di fuga alla donna (può tornare in c7 o d8) e controlla le case b5 e d5.',
  '6...Bf5': 'L\'alfiere esce in f5 PRIMA del pedone in e6: così non resta chiuso dietro ai pedoni.',
  '7...e6': 'Il pedone in e6 apre la strada all\'alfiere in f8 e chiude la diagonale dell\'alfiere in c4 verso f7.',
  '8...Bb4': 'L\'alfiere in b4 inchioda il cavallo in c3 insieme alla donna in a5: il cavallo non può muoversi.',
  '9...Nbd7': 'Il cavallo in d7 completa lo sviluppo e lascia libera la strada al pedone in c6.',
  '10...Bxc3': 'Cambi l\'alfiere col cavallo: così il Bianco non può più cacciare l\'alfiere e i tuoi pezzi restano solidi.',
  '11...Qc7': 'La donna torna in c7: lascia la diagonale dell\'alfiere in c3 e controlla la casa e5. Poi arrocchi.',
  '8...Qd8': 'Il cavallo in d5 attacca la donna: torna in d8. Non prendere il cavallo, perderesti la donna!',
  '9...Qxf6': 'Riprendi con la donna: resta attiva in f6 e la tua struttura di pedoni è intatta.',
  '8...Qc7': 'La donna va in c7: è più al sicuro e controlla la casa e5, dove vorrebbe venire il cavallo bianco.',
  '8...Nbd7': 'Il cavallo in d7 sfida il cavallo in e5: se lo cambia, riprendi con l\'altro cavallo.',
  '9...Nxd7': 'Riprendi col cavallo: il cavallo in d7 controlla di nuovo e5 e b6.',
  '10...Bb4': 'L\'alfiere in b4 inchioda il cavallo in c3 e prepara l\'arrocco.',
  '8...Bg6': 'L\'alfiere si ritira in g6, dove resta al sicuro e continua a guardare il lato di re bianco.',
  '10...Nxd7': 'Riprendi col cavallo: è la cattura che tiene i pezzi uniti.',
  '11...Be4': 'Il pedone in h5 caccia l\'alfiere: va in e4, attacca la torre in h1 e resta attivo al centro.',
  '9...Be7': 'L\'alfiere in e7 protegge il re e prepara l\'arrocco corto.',
  '6...e6': 'Il pedone in e6 apre la strada all\'alfiere in f8: sei pronto ad arroccare.',
  '7...c6': 'Il pedone in c6 dà una via di fuga alla donna e controlla le case b5 e d5.',
  '5...Bf5': 'L\'alfiere esce in f5 prima del pedone in e6, così non resta chiuso.',
  '6...Qc7': 'La donna torna in c7: l\'alfiere in d2 la stava minacciando con il cavallo in c3 inchiodato.',
  '3...Bg4': 'L\'alfiere in g4 inchioda il cavallo in f3: se il cavallo si sposta, la donna bianca è attaccata.',
  '4...Nc6': 'Il cavallo in c6 si sviluppa e attacca il centro (le case d4 ed e5).',
  '5...O-O-O': 'Arrocco lungo: il re va al sicuro e la torre arriva subito sulla colonna d, contro il pedone in d4.',
  '6...Bh5': 'L\'alfiere si ritira in h5 ma resta sulla stessa diagonale: continua a inchiodare il cavallo in f3.',
  '6...e5': 'Il pedone in e5 attacca il centro: i tuoi pezzi diventano molto attivi.',
  '3...Nc6': 'Il cavallo in c6 attacca subito il pedone in d4, che il Bianco ha lasciato debole.',
  '4...Bg4': 'L\'alfiere in g4 attacca il cavallo che difende il pedone in d4.',
  '4...Qxd4': 'Il cavallo in c3 ha smesso di difendere il pedone in d4: lo prendi gratis!',
  '5...Nxd4': 'Il Bianco ha cambiato le donne: riprendi col cavallo e resti con un pedone in più.',
  '5...Bg4': 'L\'alfiere in g4 attacca la donna bianca in d1: sviluppi un pezzo guadagnando tempo.',
  '2...Bf5': 'Il Bianco non prende e spinge il pedone in e5. Tu sviluppi l\'alfiere in f5 prima di chiuderlo col pedone in e6.',
  '3...e6': 'Il pedone in e6 protegge il pedone in d5 e apre la strada all\'alfiere in f8.',
  '4...c5': 'Il pedone in c5 attacca la base della catena di pedoni bianca (il pedone in d4).',
  '5...Nc6': 'Il cavallo in c6 attacca anche lui il pedone in d4.',
  '6...cxd4': 'Prendi in d4: dopo la ripresa col pedone in c3 il Bianco ha un pedone in d4 che dovrà sempre difendere.',
  '2...d4': 'Il pedone in d4 caccia il cavallo dal centro e ti prende spazio.',
  '3...e5': 'Il pedone in e5 protegge il pedone in d4: ora hai due pedoni forti al centro.',
  '4...Be6': 'L\'alfiere in e6 si sviluppa e controlla le case c4 e d5.',
  '2...dxe4': 'Prendi il pedone in e4: il Bianco non lo ha difeso.',
  '3...Qxd1+': 'Cambi le donne con scacco: il re bianco deve riprendere e perde l\'arrocco.',
};

// Linea con le note prese dal dizionario (e qualche nota diversa se serve).
function linea(gruppo, nome, peso, mosse, diverse = {}) {
  const note = {};
  for (const [, n, san] of mosse.matchAll(/(\d+)\.\s*\S+\s+(\S+)/g)) {
    const k = `${n}...${san}`;
    if (diverse[k] || NOTE[k]) note[k] = diverse[k] || NOTE[k];
  }
  return { gruppo, nome, peso, mosse, note };
}

const BASE = '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 c6 6.Bc4 Bf5';

export default {
  id: 'scandinava',
  nome: 'Difesa Scandinava',
  colore: 'black',
  linee: [
    // ───────────── Il Bianco prende in d5 e gioca il piano principale ─────────────
    linea('Linea principale · donna in a5', 'Alfiere in d2 e arrocco lungo del Bianco', 10,
      `${BASE} 7.Bd2 e6 8.Qe2 Bb4 9.O-O-O Nbd7 10.a3 Bxc3 11.Bxc3 Qc7`),
    linea('Linea principale · donna in a5', 'Il Bianco caccia subito l\'alfiere col pedone in a3', 4,
      `${BASE} 7.Bd2 e6 8.Qe2 Bb4 9.a3 Nbd7 10.O-O-O Bxc3 11.Bxc3 Qc7`),
    linea('Linea principale · donna in a5', 'Trappola: il cavallo in d5 attacca la donna', 4,
      `${BASE} 7.Bd2 e6 8.Nd5 Qd8 9.Nxf6+ Qxf6`),
    linea('Linea principale · donna in a5', 'Il Bianco arrocca corto', 4,
      `${BASE} 7.Bd2 e6 8.O-O Qc7 9.Re1 Nbd7`, { '9...Nbd7': 'Il cavallo in d7 completa lo sviluppo: poi alfiere in e7 e arrocco.' }),
    linea('Linea principale · donna in a5', 'Il cavallo in e5 dopo l\'alfiere in d2', 3,
      `${BASE} 7.Bd2 e6 8.Ne5 Nbd7 9.Nxd7 Nxd7 10.Qe2 Bb4`),
    linea('Linea principale · donna in a5', 'Cavallo in e5 e attacco coi pedoni in g4 e h4', 4,
      `${BASE} 7.Ne5 e6 8.g4 Bg6 9.h4 Nbd7 10.Nxd7 Nxd7 11.h5 Be4`,
      { '9...Nbd7': 'Il cavallo in d7 sfida il cavallo in e5: se lo cambia, riprendi col cavallo.' }),
    linea('Linea principale · donna in a5', 'Cavallo in e5 e arrocco corto', 3,
      `${BASE} 7.Ne5 e6 8.O-O Nbd7 9.Qe2 Be7`),
    linea('Linea principale · donna in a5', 'Donna in e2 prima dell\'alfiere in d2', 3,
      `${BASE} 7.Qe2 e6 8.Bd2 Bb4 9.O-O-O Nbd7`),

    // ───────────── Altri sviluppi del Bianco ─────────────
    linea('Altri sviluppi del Bianco', 'Alfiere in d2 prima dell\'alfiere in c4', 4,
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 c6 6.Bd2 Bf5 7.Bc4 e6 8.Qe2 Bb4'),
    linea('Altri sviluppi del Bianco', 'Alfiere in e2 e arrocco', 3,
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 c6 6.Be2 Bf5 7.O-O e6',
      { '7...e6': 'Il pedone in e6 apre la strada all\'alfiere in f8: poi cavallo in d7, alfiere in e7 e arrocco.' }),
    linea('Altri sviluppi del Bianco', 'Alfiere in d3', 2,
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 c6 6.Bd3 Bg4',
      { '6...Bg4': 'Contro l\'alfiere in d3 metti l\'alfiere in g4: inchiodi il cavallo in f3, che difende il pedone in d4.' }),
    linea('Altri sviluppi del Bianco', 'Alfiere in d2 prima del cavallo in f3', 3,
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Bd2 c6 6.Bc4 Bf5 7.Nf3 e6'),
    linea('Altri sviluppi del Bianco', 'Alfiere in c4 prima del cavallo: il Bianco caccia l\'alfiere col pedone in f3', 2,
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Bc4 Bg4 6.f3 Bf5',
      { '5...Bg4': 'Il cavallo in g1 non è ancora uscito: l\'alfiere in g4 attacca la donna in d1 e la tiene sotto pressione.',
        '6...Bf5': 'Il pedone in f3 caccia l\'alfiere: va in f5, dove resta attivo. Il pedone in f3 però ha indebolito il re bianco.' }),
    linea('Altri sviluppi del Bianco', 'Alfiere in c4 prima del cavallo: cavallo in e2', 1,
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Bc4 Bg4 6.Nge2 Nc6',
      { '5...Bg4': 'Il cavallo in g1 non è ancora uscito: l\'alfiere in g4 attacca la donna in d1 e la tiene sotto pressione.',
        '6...Nc6': 'Il cavallo in c6 si sviluppa e attacca il pedone in d4.' }),
    linea('Altri sviluppi del Bianco', 'Cavallo in f3 senza pedone in d4', 3,
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.Nf3 Nf6 5.Bc4 Bf5 6.O-O e6',
      { '4...Nf6': 'Il cavallo in f6 si sviluppa verso il centro, come sempre.' }),
    linea('Altri sviluppi del Bianco', 'Cavallo in f3, poi pedone in d4', 3,
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.Nf3 Nf6 5.d4 c6 6.Bc4 Bf5 7.Bd2 e6',
      { '4...Nf6': 'Il cavallo in f6 si sviluppa verso il centro, come sempre.' }),
    linea('Altri sviluppi del Bianco', 'Alfiere in c4 e pedone in d3', 2,
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.Bc4 Nf6 5.d3 c6 6.Bd2 Qc7',
      { '5...c6': 'Il pedone in c6 prepara la ritirata della donna in c7 e controlla la casa d5.' }),

    // ───────────── Il Bianco non gioca il cavallo in c3 ─────────────
    linea('Senza cavallo in c3', 'Cavallo in f3: alfiere in g4 e arrocco lungo', 3,
      '1.e4 d5 2.exd5 Qxd5 3.Nf3 Bg4 4.Be2 Nc6 5.d4 O-O-O 6.Be3 e5'),
    linea('Senza cavallo in c3', 'Cavallo in f3 e arrocco corto del Bianco', 2,
      '1.e4 d5 2.exd5 Qxd5 3.Nf3 Bg4 4.Be2 Nc6 5.O-O O-O-O 6.h3 Bh5'),
    linea('Senza cavallo in c3', 'Pedone in d4 subito', 3,
      '1.e4 d5 2.exd5 Qxd5 3.d4 Nc6 4.Nf3 Bg4 5.Be2 O-O-O 6.Be3 e5'),
    linea('Senza cavallo in c3', 'Pedone in d4 e cavallo in c3: prendi il pedone!', 2,
      '1.e4 d5 2.exd5 Qxd5 3.d4 Nc6 4.Nc3 Qxd4 5.Bd2 Bg4'),
    linea('Senza cavallo in c3', 'Pedone in d4, cavallo in c3 e cambio delle donne', 1,
      '1.e4 d5 2.exd5 Qxd5 3.d4 Nc6 4.Nc3 Qxd4 5.Qxd4 Nxd4 6.Bd3 e5',
      { '6...e5': 'Hai un pedone in più: il pedone in e5 protegge il cavallo in d4 e libera l\'alfiere in f8.' }),

    // ───────────── Il Bianco non prende in d5 ─────────────
    linea('Il Bianco non prende', 'Il Bianco spinge il pedone in e5', 5,
      '1.e4 d5 2.e5 Bf5 3.d4 e6 4.Nf3 c5 5.c3 Nc6 6.Be2 cxd4'),
    linea('Il Bianco non prende', 'Pedone in e5, poi pedone in c3 subito', 2,
      '1.e4 d5 2.e5 Bf5 3.d4 e6 4.c3 c5 5.Nf3 Nc6'),
    linea('Il Bianco non prende', 'Cavallo in c3 per difendere il pedone', 3,
      '1.e4 d5 2.Nc3 d4 3.Nce2 e5 4.Ng3 Be6 5.Nf3 Nc6',
      { '5...Nc6': 'Il cavallo in c6 si sviluppa e protegge il pedone in e5.' }),
    linea('Il Bianco non prende', 'Pedone in d3: si cambiano le donne', 2,
      '1.e4 d5 2.d3 dxe4 3.dxe4 Qxd1+ 4.Kxd1 Nc6 5.Nf3 e5',
      { '4...Nc6': 'Il cavallo in c6 si sviluppa e prepara il pedone in e5.', '5...e5': 'Il pedone in e5 prende spazio al centro e libera l\'alfiere in f8.' }),

    // ───────────── Il Bianco non prende e non spinge ─────────────
    linea('Né prende né spinge', 'Cavallo in f3: il cavallo va in g5', 3,
      '1.e4 d5 2.Nf3 dxe4 3.Ng5 Bf5 4.Nc3 Nf6 5.d3 exd3 6.Bxd3 Bxd3 7.Qxd3 Qxd3', {
        '3...Bf5': 'Il cavallo in g5 attacca il pedone in e4: l\'alfiere in f5 lo difende e si sviluppa.',
        '4...Nf6': 'Il cavallo in f6 difende ancora il pedone in e4: ora è protetto due volte.',
        '5...exd3': 'Prendi in d3: il pedone non ha più senso in e4, meglio cambiarlo.',
        '6...Bxd3': 'Cambi gli alfieri: il Bianco riprende con la donna e tu sei un po\' meglio.',
        '7...Qxd3': 'Attenzione: la donna bianca in d3 attacca la tua donna in d8! Cambia le donne: sei un pedone sopra.',
        '7...e6':'Il pedone in e6 chiude la casa f7 al cavallo in g5 e libera l\'alfiere in f8.' }),
    linea('Né prende né spinge', 'Cavallo in g5 e donna in f3', 2,
      '1.e4 d5 2.Nf3 dxe4 3.Ng5 Bf5 4.Nc3 Nf6 5.d3 exd3 6.Qf3 Qc8', {
        '3...Bf5': 'Il cavallo in g5 attacca il pedone in e4: l\'alfiere in f5 lo difende e si sviluppa.',
        '4...Nf6': 'Il cavallo in f6 difende ancora il pedone in e4: ora è protetto due volte.',
        '5...exd3': 'Prendi in d3: il pedone non ha più senso in e4, meglio cambiarlo.',
        '6...Qc8': 'La donna bianca attacca l\'alfiere in f5 e il pedone in b7: la donna in c8 li difende entrambi.' }),
    linea('Né prende né spinge', 'Cavallo in g5 e pedone in d3 subito', 2,
      '1.e4 d5 2.Nf3 dxe4 3.Ng5 Bf5 4.d3 exd3 5.Bxd3 Bxd3', {
        '3...Bf5': 'Il cavallo in g5 attacca il pedone in e4: l\'alfiere in f5 lo difende e si sviluppa.',
        '4...exd3': 'Prendi in d3: il pedone non si può tenere, meglio cambiarlo.',
        '5...Bxd3': 'Cambi gli alfieri: il Bianco non ha compenso per il pedone che ha dato.' }),
    linea('Né prende né spinge', 'Cavallo in g5 e alfiere in c4', 2,
      '1.e4 d5 2.Nf3 dxe4 3.Ng5 Bf5 4.Bc4 e6', {
        '3...Bf5': 'Il cavallo in g5 attacca il pedone in e4: l\'alfiere in f5 lo difende e si sviluppa.',
        '4...e6': 'Cavallo e alfiere puntano sulla casa f7: il pedone in e6 chiude tutto. Sei un pedone sopra.' }),
    linea('Né prende né spinge', 'Trappola: il cavallo va in d4', 1,
      '1.e4 d5 2.Nf3 dxe4 3.Nd4 Qxd4', {
        '3...Qxd4': 'Il cavallo in d4 non è difeso da nessuno: lo prendi gratis con la donna!' }),
    linea('Né prende né spinge', 'Gambetto col pedone in d4 e cavallo in c3', 3,
      '1.e4 d5 2.d4 dxe4 3.Nc3 Nf6 4.f3 exf3 5.Nxf3 g6 6.Bc4 Bg7 7.O-O O-O', {
        '2...dxe4': 'Il Bianco regala il pedone in e4 (è un gambetto): lo prendi.',
        '3...Nf6': 'Il cavallo in f6 difende il pedone in e4 e si sviluppa.',
        '4...exf3': 'Prendi in f3: il Bianco ha dato il pedone, tu sei sopra di un pedone.',
        '5...g6': 'Prepari l\'alfiere in g7: il tuo re sarà protettissimo dopo l\'arrocco.',
        '6...Bg7': 'L\'alfiere in g7 guarda il centro e protegge il re.',
        '7...O-O': 'Arrocchi: re al sicuro e pedone in più.' }),
    linea('Né prende né spinge', 'Gambetto: alfiere in g5', 2,
      '1.e4 d5 2.d4 dxe4 3.Nc3 Nf6 4.Bg5 Bf5 5.f3 Nbd7', {
        '2...dxe4': 'Il Bianco regala il pedone in e4 (è un gambetto): lo prendi.',
        '3...Nf6': 'Il cavallo in f6 difende il pedone in e4 e si sviluppa.',
        '4...Bf5': 'L\'alfiere in f5 difende ancora il pedone in e4.',
        '5...Nbd7': 'Il cavallo in d7 protegge il cavallo in f6: se l\'alfiere bianco lo prende, riprendi col cavallo e i pedoni restano sani.' }),
    linea('Né prende né spinge', 'Gambetto col pedone in f3 subito', 2,
      '1.e4 d5 2.d4 dxe4 3.f3 e5 4.dxe5 Qxd1+ 5.Kxd1 Nc6', {
        '2...dxe4': 'Il Bianco regala il pedone in e4 (è un gambetto): lo prendi.',
        '3...e5': 'Contrattacchi subito il pedone in d4: invece di difenderti, apri il gioco.',
        '4...Qxd1+': 'Cambi le donne con scacco: il re bianco perde l\'arrocco.',
        '5...Nc6': 'Il cavallo in c6 attacca il pedone in e5: lo riprenderai presto.' }),
    linea('Né prende né spinge', 'Alfiere in d3 a difesa del pedone', 2,
      '1.e4 d5 2.Bd3 dxe4 3.Bxe4 Nf6 4.Bf3 e5', {
        '2...dxe4': 'Prendi in e4: l\'alfiere riprende, ma intanto ha bloccato il pedone in d2.',
        '3...Nf6': 'Il cavallo in f6 attacca l\'alfiere in e4: lo sviluppi guadagnando tempo.',
        '4...e5': 'Il pedone in e5 prende il centro: il Bianco ha ancora il pedone in d2 bloccato.' }),
    linea('Né prende né spinge', 'Donna in e2 a difesa del pedone', 2,
      '1.e4 d5 2.Qe2 dxe4 3.Qxe4 Nf6 4.Qe3 Bf5', {
        '2...dxe4': 'Prendi in e4: la donna riprende, ma esce troppo presto.',
        '3...Nf6': 'Il cavallo in f6 attacca la donna: sviluppi un pezzo guadagnando tempo.',
        '4...Bf5': 'L\'alfiere in f5 si sviluppa: la donna in e3 blocca il pedone in e2 e chiude l\'alfiere in f1.' }),
    linea('Né prende né spinge', 'Cavallo in c3, poi cavallo in d5', 2,
      '1.e4 d5 2.Nc3 d4 3.Nd5 c6 4.Nf4 e5', {
        '3...c6': 'Il pedone in c6 caccia il cavallo da d5.',
        '4...e5': 'Il pedone in e5 caccia di nuovo il cavallo e protegge il pedone in d4.' }),
    linea('Né prende né spinge', 'Pedone in f3', 1,
      '1.e4 d5 2.f3 e5 3.exd5 Qxd5 4.Nc3 Qe6', {
        '2...e5': 'Il pedone in f3 indebolisce il re bianco: tu occupi il centro col pedone in e5.',
        '3...Qxd5': 'Riprendi il pedone con la donna.',
        '4...Qe6': 'La donna va in e6: difende il pedone in e5 e guarda il re bianco sulla colonna e.' }),
  ],
};
