// Repertorio: Difesa Caro-Kann — tu giochi il Nero contro 1.e4.
// 1.e4 c6 e poi pedone in d5: attacchi il centro senza chiudere l'alfiere in c8.
// Piano semplice: l'alfiere esce in f5 (o g4) PRIMA del pedone in e6, poi cavallo
// in d7, cavallo in f6, alfiere in e7 o d6 e arrocco. È solida: pochi rischi.
// "mosse" = la linea in notazione standard (serve al programma, non viene mostrata).
// "peso"  = quanto spesso il Bianco sceglie quella risposta (più alto = più comune).
// Le note delle tue mosse stanno nel dizionario NOTE qui sotto: ogni linea prende
// quelle delle sue mosse. "diverse" serve quando la stessa mossa ha un senso diverso.
//
// Regola: in ogni posizione il Nero ha UNA sola mossa giusta.
// Controllo: npm run verifica

const NOTE = {
  '1...c6': 'La Caro-Kann: il pedone in c6 prepara il pedone in d5, che sarà protetto. L\'alfiere in c8 resta libero di uscire.',
  '2...d5': 'Il pedone in d5 attacca il pedone in e4: ora il Bianco deve decidere se difenderlo, prenderlo o spingerlo.',
  // Linea classica
  '3...dxe4': 'Prendi il pedone in e4: il Bianco lo riprende col cavallo, e tu hai il centro libero per i tuoi pezzi.',
  '4...Bf5': 'L\'alfiere in f5 attacca il cavallo in e4 e soprattutto esce PRIMA del pedone in e6, così non resta chiuso.',
  '5...Bg6': 'Il cavallo in g3 attacca l\'alfiere: torna in g6, dove è al sicuro e protetto dal pedone in h7.',
  '6...h6': 'Il pedone in h6 prepara una casa in h7 per l\'alfiere: se il pedone bianco arriva in h5, l\'alfiere non resta in trappola.',
  '7...Nd7': 'Il cavallo in d7 controlla la casa e5: così il cavallo bianco non può saltare in e5 ad attaccare l\'alfiere.',
  '8...Bh7': 'Il pedone in h5 caccia l\'alfiere: va in h7, la casa che gli avevi preparato col pedone in h6.',
  '9...Bxd3': 'Cambi l\'alfiere: il Bianco riprende con la donna e il tuo alfiere non può più essere chiuso.',
  '10...e6': 'Il pedone in e6 apre la strada all\'alfiere in f8. Poi cavallo in f6, alfiere in e7 e arrocco.',
  '11...Ngf6': 'Il cavallo in f6 completa lo sviluppo e protegge il lato di re.',
  '12...Be7': 'L\'alfiere in e7 protegge il re: sei pronto ad arroccare.',
  // Spinta del pedone in e5
  '3...Bf5': 'Il pedone bianco si è chiuso in e5: tu esci con l\'alfiere in f5 prima di chiuderlo col pedone in e6.',
  '4...e6': 'Il pedone in e6 protegge il pedone in d5 e apre la strada all\'alfiere in f8.',
  '5...c5': 'Il pedone in c5 attacca la base della catena di pedoni bianca (il pedone in d4): è il piano giusto contro la spinta in e5.',
  '6...Nc6': 'Il cavallo in c6 attacca anche lui il pedone in d4.',
  '7...cxd4': 'Prendi in d4: dopo la ripresa col pedone in c3 il Bianco ha un pedone in d4 che dovrà sempre difendere.',
  '8...Nge7': 'Il cavallo va in e7 e poi in c8 o g6: da lì attaccherà di nuovo il pedone in d4.',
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

const CLASSICA = '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6';
const SPINTA = '1.e4 c6 2.d4 d5 3.e5 Bf5';

export default {
  id: 'carokann',
  nome: 'Difesa Caro-Kann',
  colore: 'black',
  linee: [
    // ───────────── Linea classica: il Bianco difende col cavallo, tu prendi in e4 ─────────────
    linea('Linea classica · alfiere in f5', 'Piano principale · pedone in h4 e arrocco lungo', 10,
      `${CLASSICA} 6.h4 h6 7.Nf3 Nd7 8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3 e6 11.Bd2 Ngf6 12.O-O-O Be7`),
    linea('Linea classica · alfiere in f5', 'Prima il cavallo in f3, poi il pedone in h4', 5,
      `${CLASSICA} 6.Nf3 Nd7 7.h4 h6 8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3 e6`,
      { '6...Nd7': 'Il cavallo in d7 controlla la casa e5: il cavallo in f3 non può saltare in e5 ad attaccare l\'alfiere.',
        '7...h6': 'Il pedone in h6 prepara la casa h7 per l\'alfiere: se il pedone bianco arriva in h5, l\'alfiere non resta in trappola.' }),
    linea('Linea classica · alfiere in f5', 'Il Bianco cambia subito gli alfieri', 4,
      `${CLASSICA} 6.Nf3 Nd7 7.Bd3 Bxd3 8.Qxd3 e6 9.O-O Ngf6 10.Re1 Be7`,
      { '7...Bxd3': 'L\'alfiere in d3 sfida il tuo: cambiali. Il Bianco riprende con la donna.',
        '8...e6': 'Il pedone in e6 apre la strada all\'alfiere in f8.',
        '9...Ngf6': 'Il cavallo in f6 si sviluppa e protegge il re.',
        '10...Be7': 'L\'alfiere in e7 prepara l\'arrocco corto.' }),
    linea('Linea classica · alfiere in f5', 'Alfiere in c4', 3,
      `${CLASSICA} 6.Bc4 e6 7.N1e2 Nf6 8.Nf4 Bd6 9.Nxg6 hxg6`,
      { '6...e6': 'Il pedone in e6 chiude la diagonale dell\'alfiere in c4 verso f7 e libera il tuo alfiere in f8.',
        '7...Nf6': 'Il cavallo in f6 si sviluppa verso il centro.',
        '8...Bd6': 'L\'alfiere in d6 sfida il cavallo in f4: se il Bianco prende in g6, riprendi.',
        '9...hxg6': 'Riprendi col pedone in h7: la colonna h si apre per la tua torre.' }),
    linea('Linea classica · alfiere in f5', 'Il cavallo va in e2', 2,
      `${CLASSICA} 6.N1e2 Nf6 7.h4 h6 8.Nf4 Bh7`,
      { '6...Nf6': 'Il cavallo in f6 si sviluppa e controlla le case e4 e d5.',
        '7...h6': 'Il pedone in h6 prepara la casa h7 per l\'alfiere.',
        '8...Bh7': 'Il cavallo in f4 attacca l\'alfiere: si mette al sicuro in h7.' }),
    linea('Linea classica · alfiere in f5', 'Cavallo in d2 invece che in c3', 5,
      '1.e4 c6 2.d4 d5 3.Nd2 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.h4 h6 7.Nf3 Nd7 8.h5 Bh7',
      { '3...dxe4': 'Cavallo in d2 o in c3 è lo stesso: prendi in e4 e giochi come nella linea classica.' }),
    linea('Linea classica · alfiere in f5', 'Gambetto: pedone in f3', 2,
      '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.f3 exf3 5.Nxf3 Nf6 6.Bd3 Bg4 7.O-O e6',
      { '4...exf3': 'Il Bianco regala un pedone: lo prendi in f3.',
        '5...Nf6': 'Il cavallo in f6 si sviluppa e protegge il re.',
        '6...Bg4': 'L\'alfiere in g4 inchioda il cavallo in f3, che difende il pedone in d4. Esce prima del pedone in e6.',
        '7...e6': 'Il pedone in e6 apre la strada all\'alfiere in f8: poi arrocchi, con un pedone in più.' }),

    // ───────────── Il Bianco spinge il pedone in e5 ─────────────
    linea('Il Bianco spinge il pedone in e5', 'Piano principale · cavallo in f3 e alfiere in e2', 8,
      `${SPINTA} 4.Nf3 e6 5.Be2 c5 6.O-O Nc6 7.c3 cxd4 8.cxd4 Nge7`),
    linea('Il Bianco spinge il pedone in e5', 'Prima l\'alfiere in e2', 3,
      `${SPINTA} 4.Be2 e6 5.Nf3 c5 6.O-O Nc6 7.c3 cxd4 8.cxd4 Nge7`),
    linea('Il Bianco spinge il pedone in e5', 'Il Bianco cambia gli alfieri in d3', 4,
      `${SPINTA} 4.Bd3 Bxd3 5.Qxd3 e6 6.Nf3 c5 7.c3 Nc6`,
      { '4...Bxd3': 'L\'alfiere in d3 sfida il tuo: cambiali, il tuo alfiere "buono" ha già fatto il suo lavoro uscendo dalla catena.',
        '5...e6': 'Il pedone in e6 protegge il pedone in d5 e libera l\'alfiere in f8.',
        '6...c5': 'Il pedone in c5 attacca la base della catena bianca, il pedone in d4.',
        '7...Nc6': 'Il cavallo in c6 attacca anche lui il pedone in d4.' }),
    linea('Il Bianco spinge il pedone in e5', 'Attacco col pedone in g4', 3,
      `${SPINTA} 4.Nc3 e6 5.g4 Bg6 6.Nge2 c5 7.Be3 Nc6`,
      { '5...Bg6': 'Il pedone in g4 caccia l\'alfiere: torna in g6, dove resta al sicuro.',
        '6...c5': 'Il pedone in c5 attacca il centro bianco: è la risposta giusta all\'attacco sul lato di re.',
        '7...Nc6': 'Il cavallo in c6 aumenta la pressione sul pedone in d4.' }),
    linea('Il Bianco spinge il pedone in e5', 'Pedone in h4', 2,
      `${SPINTA} 4.h4 h5 5.Bd3 Bxd3 6.Qxd3 e6 7.Nf3 c5`,
      { '4...h5': 'Il pedone in h5 ferma il pedone bianco: così non può arrivare in h5 a dare fastidio al tuo alfiere.',
        '5...Bxd3': 'L\'alfiere in d3 sfida il tuo: cambiali.',
        '6...e6': 'Il pedone in e6 protegge il pedone in d5 e libera l\'alfiere in f8.',
        '7...c5': 'Il pedone in c5 attacca la base della catena bianca.' }),

    // ───────────── Il Bianco cambia in d5 ─────────────
    linea('Il Bianco cambia in d5', 'Cambio: alfiere in d3 e pedone in c3', 5,
      '1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6',
      { '3...cxd5': 'Riprendi col pedone in c6: hai un pedone forte in d5 e la colonna c aperta per la torre.',
        '4...Nc6': 'Il cavallo in c6 attacca il pedone in d4.',
        '5...Nf6': 'Il cavallo in f6 si sviluppa e protegge il pedone in d5.',
        '6...Bg4': 'L\'alfiere in g4 esce prima del pedone in e6, così non resta chiuso.',
        '7...Qd7': 'La donna in b3 attacca il pedone in b7: la donna in d7 lo protegge.',
        '8...e6': 'Il pedone in e6 libera l\'alfiere in f8: poi alfiere in d6 e arrocco.' }),
    linea('Il Bianco cambia in d5', 'Cambio: cavallo in f3 e arrocco', 3,
      '1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Nf3 Bg4 7.O-O e6 8.Nbd2 Bd6',
      { '3...cxd5': 'Riprendi col pedone in c6: hai un pedone forte in d5.',
        '4...Nc6': 'Il cavallo in c6 attacca il pedone in d4.',
        '5...Nf6': 'Il cavallo in f6 si sviluppa e protegge il pedone in d5.',
        '6...Bg4': 'L\'alfiere in g4 inchioda il cavallo in f3, che difende il pedone in d4.',
        '7...e6': 'Il pedone in e6 libera l\'alfiere in f8.',
        '8...Bd6': 'L\'alfiere in d6 è sviluppato: ora puoi arroccare.' }),
    linea('Il Bianco cambia in d5', 'Cambio col cavallo in f3 prima dell\'alfiere', 2,
      '1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Nf3 Nf6 5.Bd3 Nc6 6.c3 Bg4 7.O-O e6',
      { '3...cxd5': 'Riprendi col pedone in c6: hai un pedone forte in d5.',
        '4...Nf6': 'Il cavallo in f6 si sviluppa e protegge il pedone in d5.',
        '5...Nc6': 'Il cavallo in c6 attacca il pedone in d4.',
        '6...Bg4': 'L\'alfiere in g4 inchioda il cavallo in f3, che difende il pedone in d4.',
        '7...e6': 'Il pedone in e6 libera l\'alfiere in f8: poi alfiere in d6 e arrocco.' }),
    linea('Il Bianco cambia in d5', 'Attacco Panov: pedone in c4', 3,
      '1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nc3 e6 6.Nf3 Be7 7.cxd5 Nxd5 8.Bd3 Nc6 9.O-O O-O',
      { '3...cxd5': 'Riprendi col pedone in c6.',
        '4...Nf6': 'Il pedone in c4 attacca il pedone in d5: il cavallo in f6 lo difende.',
        '5...e6': 'Il pedone in e6 difende ancora il pedone in d5 e libera l\'alfiere in f8.',
        '6...Be7': 'L\'alfiere in e7 prepara l\'arrocco.',
        '7...Nxd5': 'Riprendi col cavallo: è forte al centro, in d5.',
        '8...Nc6': 'Il cavallo in c6 attacca il pedone in d4, rimasto solo.',
        '9...O-O': 'Arrocchi: re al sicuro. Il pedone in d4 isolato sarà il tuo bersaglio.' }),

    // ───────────── Altre mosse del Bianco ─────────────
    linea('Altre mosse del Bianco', 'Due cavalli: cavallo in c3 e cavallo in f3', 4,
      '1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d3 Nf6 7.Bd2 Nbd7',
      { '2...d5': 'Il pedone in d5 attacca il pedone in e4, come sempre.',
        '3...Bg4': 'L\'alfiere in g4 inchioda il cavallo in f3: il cavallo non può aiutare il pedone in e4.',
        '4...Bxf3': 'Il pedone in h3 attacca l\'alfiere: cambialo col cavallo, così il Bianco non ha più un difensore del centro.',
        '5...e6': 'Il pedone in e6 protegge il pedone in d5 e libera l\'alfiere in f8.',
        '6...Nf6': 'Il cavallo in f6 si sviluppa e attacca il pedone in e4.',
        '7...Nbd7': 'Il cavallo in d7 completa lo sviluppo: poi alfiere in e7 o c5 e arrocco.' }),
    linea('Altre mosse del Bianco', 'Prima il cavallo in f3, poi il cavallo in c3', 2,
      '1.e4 c6 2.Nf3 d5 3.Nc3 Bg4 4.h3 Bxf3 5.Qxf3 e6',
      { '2...d5': 'Il pedone in d5 attacca il pedone in e4.',
        '3...Bg4': 'L\'alfiere in g4 inchioda il cavallo in f3.',
        '4...Bxf3': 'Cambia l\'alfiere col cavallo prima che il pedone in g4 lo cacci.',
        '5...e6': 'Il pedone in e6 protegge il pedone in d5.' }),
    linea('Altre mosse del Bianco', 'Cavallo in c3, poi pedone in d4', 3,
      '1.e4 c6 2.Nc3 d5 3.d4 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6',
      { '2...d5': 'Il pedone in d5 attacca il pedone in e4.',
        '3...dxe4': 'Siamo tornati nella linea classica: prendi in e4.' }),
    linea('Altre mosse del Bianco', 'Pedone in d3', 2,
      '1.e4 c6 2.d3 d5 3.Nd2 e5 4.Ngf3 Bd6 5.g3 Nf6 6.Bg2 O-O',
      { '2...d5': 'Il pedone in d5 prende spazio al centro.',
        '3...e5': 'Il Bianco gioca piano: tu metti anche il pedone in e5 e hai un bel centro.',
        '4...Bd6': 'L\'alfiere in d6 protegge il pedone in e5.',
        '5...Nf6': 'Il cavallo in f6 si sviluppa e prepara l\'arrocco.',
        '6...O-O': 'Arrocchi: re al sicuro.' }),
    linea('Altre mosse del Bianco', 'Pedone in c4', 2,
      '1.e4 c6 2.c4 d5 3.exd5 cxd5 4.cxd5 Nf6 5.Nc3 Nxd5 6.Nf3 Nc6',
      { '2...d5': 'Il pedone in d5 attacca i due pedoni bianchi.',
        '3...cxd5': 'Riprendi col pedone in c6.',
        '4...Nf6': 'Non riprendere con la donna (verrebbe cacciata dal cavallo in c3): prima il cavallo in f6, il pedone lo riprendi dopo.',
        '5...Nxd5': 'Riprendi il pedone col cavallo: materiale pari.',
        '6...Nc6': 'Il cavallo in c6 si sviluppa verso il centro.' }),
    linea('Altre mosse del Bianco', 'Pedone in f3 (Variante Fantasia)', 2,
      '1.e4 c6 2.d4 d5 3.f3 dxe4 4.fxe4 e5 5.Nf3 exd4 6.Bc4 Nf6',
      { '3...dxe4': 'Prendi in e4: il Bianco riprenderà col pedone in f3.',
        '4...e5': 'Il pedone in e5 attacca subito il pedone in d4.',
        '5...exd4': 'Prendi in d4: il Bianco ha un pedone in meno al centro.',
        '6...Nf6': 'Il cavallo in f6 attacca il pedone in e4 e si sviluppa.' }),
  ],
};
