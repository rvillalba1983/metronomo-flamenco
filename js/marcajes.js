/*
 * marcajes.js — Patrones rítmicos por palo para el metrónomo flamenco.
 *
 * window.FlamencoMarcajes[palo] = [ marcaje, ... ]
 *   marcaje = {
 *     id, nombre, nivel (1 básico .. 3 avanzado), uso ('estudio'|'cante'|'baile'),
 *     descripcion, pulsosPorCompas, subdivision,
 *     pistas: { instrumento: [vel 0..1, ...] },   // longitud = pulsosPorCompas * subdivision
 *     acentos: [n.º de pulso, ...],                // pulsos acentuados, según la cuenta (etiquetas), para dibujar la rueda
 *     etiquetas: [n, ...]                          // opcional: cómo se cuenta cada pulso (bulerías: 12, 1, 2 ... 11)
 *     jaleos: { pasos: [i, ...], probabilidad }    // opcional: en qué pasos PUEDE caer un jaleo y con qué probabilidad
 *                                                  // (solo marcajes de cante y baile; los de estudio no llevan)
 *   }
 *
 * Metadatos de cada palo (no enumerables, no salen en Object.keys):
 *   FlamencoMarcajes.info[palo] = { nombre, estado: 'listo'|'borrador', bpm: {min, max, defecto}, cuenta, nota }
 *   bpm = tiempos por minuto como en cualquier metrónomo (12-dic, Lito: «ajustes de tempo genéricos»):
 *   el tiempo es la figura que marca un metrónomo normal con la escritura habitual del palo.
 *   Compases de 4 (tangos, tientos…): negra. Palos de 12 y de 3: cada tiempo de la cuenta (negra).
 *   Rumba: blanca (2 por compás de 4; rumba a 88 en otro metrónomo = 88 aquí).
 *   Tanguillos y zapateado (6/8): negra con puntillo (2 por compás de 6).
 *   info[palo].pulsosPorTiempo (por defecto 1) = pulsos de la rejilla que caben en un tiempo;
 *   el motor suena a bpm × pulsosPorTiempo pulsos por minuto. FlamencoMarcajes.pulsosPorTiempo(palo).
 *
 * Notación de los patrones (solo en este archivo, se convierte a números al cargar):
 *   X = 1 (acento)   x = 0.7   o = 0.4 (suave)   . = silencio   espacios y | se ignoran
 */
(function (global) {
  'use strict';

  const VALORES = { X: 1, x: 0.7, o: 0.4, '.': 0 };

  function parse(patron, longitud, donde) {
    const limpio = patron.replace(/[\s|]/g, '');
    if (limpio.length !== longitud) {
      throw new Error(`marcajes.js: ${donde} mide ${limpio.length} y debería medir ${longitud}`);
    }
    return [...limpio].map(c => {
      if (!(c in VALORES)) throw new Error(`marcajes.js: carácter '${c}' en ${donde}`);
      return VALORES[c];
    });
  }

  function marcaje(palo, def) {
    const largo = def.pulsosPorCompas * def.subdivision;
    const pistas = {};
    Object.keys(def.pistas).forEach(k => {
      pistas[k] = parse(def.pistas[k], largo, `${palo}/${def.id}/${k}`);
    });
    return Object.assign({}, def, { pistas });
  }

  // ======================= TANGOS (4 tiempos, semicorcheas) =======================
  // Pasos por tiempo: 1 e y a | 2 e y a | 3 e y a | 4 e y a
  const T = (defs) => defs.map(d => marcaje('tangos', Object.assign(
    { pulsosPorCompas: 4, subdivision: 4 }, d)));

  const tangos = T([
    {
      id: 'tangos-pulso', nombre: 'Pulso con acento en el 1', nivel: 1, uso: 'estudio',
      descripcion: 'Una palma clara en cada tiempo, con el 1 marcado. Para coger el aire del tango.',
      acentos: [1],
      pistas: {
        palmaClara: 'X... x... x... x...',
      },
    },
    {
      id: 'tangos-tradicional', nombre: 'Palmas con el 1 en silencio', nivel: 1, uso: 'estudio',
      descripcion: 'El 1 se calla (solo un nudillo suave lo recuerda) y las palmas dan el 2, el 3 y el 4. Es como se palmea el tango de toda la vida.',
      acentos: [1, 4],
      pistas: {
        nudillo:    'o... .... .... ....',
        palmaClara: '.... x... x... X...',
      },
    },
    {
      id: 'tangos-contratiempo', nombre: 'Tiempo y contratiempo', nivel: 2, uso: 'estudio',
      descripcion: 'Palma sorda en el tiempo y palma clara en el contratiempo (en el "y"), como dos palmeros.',
      acentos: [1],
      pistas: {
        palmaSorda: 'x... o... o... o...',
        palmaClara: '..x. ..x. ..x. ..X.',
      },
    },
    {
      id: 'tangos-nudillos', nombre: 'Nudillos en la mesa', nivel: 2, uso: 'cante',
      descripcion: 'Nudillos sobre madera con palmas sordas al contratiempo: suave, para acompañar el cante sin taparlo.',
      acentos: [1, 4],
      pistas: {
        nudillo:    'x... ..o. o... X...',
        palmaSorda: '..o. ..o. ..o. ..o.',
      },
      jaleos: { pasos: [12], probabilidad: 0.10 },
    },
    {
      id: 'tangos-cante', nombre: 'Acompañar al cante', nivel: 2, uso: 'cante',
      descripcion: 'Cajón grave en el 1 y en el 3, palmas sordas en el 2, 3 y 4. Base discreta y redonda.',
      acentos: [1, 3],
      pistas: {
        cajonBajo:  'x... .... o... ....',
        palmaSorda: '.... o... o... x...',
        palmaClara: '.... .... .... ..o.',
      },
      jaleos: { pasos: [12], probabilidad: 0.12 },
    },
    {
      id: 'tangos-baile', nombre: 'Acompañar al baile', nivel: 3, uso: 'baile',
      descripcion: 'Cajón completo (grave y agudo) con palmas claras al contratiempo. Con fuerza, para que el bailaor oiga el compás.',
      acentos: [1, 2, 4],
      pistas: {
        cajonBajo:  'X... ..x. x... ....',
        cajonAgudo: '.... X..o .... X.o.',
        palmaSorda: 'o... o... o... o...',
        palmaClara: '..x. ..x. ..x. ..x.',
      },
      jaleos: { pasos: [12], probabilidad: 0.15 },
    },
    {
      id: 'tangos-redoble', nombre: 'Palmas redobladas', nivel: 3, uso: 'baile',
      descripcion: 'Palma clara en semicorcheas con el contratiempo marcado y cajón grave en el 1: para remates y subidas.',
      acentos: [1],
      pistas: {
        cajonBajo:  'X... .... .... ....',
        palmaClara: 'x.ox o.xo x.ox o.Xo',
        palmaSorda: 'o... o... o... o...',
      },
    },
  ]);

  // ======================= TIENTOS (tango lento, aire de tresillo) =======================
  // Pasos por tiempo: 1 . . | 2 . . | 3 . . | 4 . .
  const tientos = [
    {
      id: 'tientos-basico', nombre: 'Tientos, palmas sordas', nivel: 1, uso: 'estudio',
      descripcion: 'El tango lento y arrastrado: cada tiempo en tresillo, con el 4 apoyado.',
      acentos: [1, 4],
      pistas: {
        palmaSorda: 'x.o x.o x.o X.o',
      },
    },
    {
      id: 'tientos-palmas', nombre: 'Tientos con el 1 en silencio', nivel: 2, uso: 'estudio',
      descripcion: 'Como en tangos, el 1 se calla y las claras dan el 2, el 3 y el 4, con el arrastre del tresillo en sordas.',
      acentos: [1, 4],
      pistas: {
        palmaClara: '... x.. x.. X..',
        palmaSorda: 'o.. ..o ..o ..o',
      },
    },
    {
      id: 'tientos-cante', nombre: 'Tientos para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Cajón grave muy espaciado y nudillos en el arrastre del tresillo.',
      acentos: [1, 4],
      pistas: {
        cajonBajo:  'x.. ... o.. ...',
        nudillo:    '..o ..o ..o X..',
        palmaSorda: '... o.. o.. ...',
      },
      jaleos: { pasos: [9], probabilidad: 0.10 },
    },
  ].map(d => marcaje('tientos', Object.assign({ pulsosPorCompas: 4, subdivision: 3 }, d)));

  // ======================= PALOS DE 12 (corcheas: 2 pasos por tiempo) =======================
  // rejilla(etiquetas, marcas): escribe un patrón por tiempos en vez de carácter a carácter.
  //   marcas = { '3': 'X', '6': 'x', '8+': 'o' }  ('+' = el contratiempo, "y", de ese tiempo)
  //   resto: carácter para los tiempos no nombrados (por defecto silencio)
  const DOCE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const DOCE_DESDE_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  function rejilla(etiquetas, marcas, resto, restoY) {
    return etiquetas.map(n =>
      (marcas[n] || resto || '.') + (marcas[n + '+'] || restoY || '.')).join(' ');
  }
  const D = (palo, defs) => defs.map(d => marcaje(palo, Object.assign(
    { pulsosPorCompas: 12, subdivision: 2 }, d)));

  // Amalgama de soleá: acentos en 3, 6, 8, 10 y 12
  const AC = [3, 6, 8, 10, 12];
  const fuertes = (c) => AC.reduce((o, n) => (o[n] = c, o), {});
  const TODOS_SOLEA = rejilla(DOCE, fuertes('X'), 'o');
  const SOLO_ACENTOS = (c) => rejilla(DOCE, fuertes(c));
  const CONTRA_SUAVE = rejilla(DOCE, {}, '.', 'o');

  const soleares = D('soleares', [
    {
      id: 'solea-cuenta', nombre: 'Soleá, los 12 tiempos', nivel: 1, uso: 'estudio',
      descripcion: 'Palma en los 12 tiempos con acentos en 3, 6, 8, 10 y 12. Para aprender la cuenta.',
      acentos: AC,
      pistas: { palmaClara: TODOS_SOLEA },
    },
    {
      id: 'solea-acentos', nombre: 'Soleá, solo acentos', nivel: 2, uso: 'cante',
      descripcion: 'Palmas sordas solo en los acentos y nudillo en el 12. Deja respirar al cante.',
      acentos: AC,
      pistas: {
        palmaSorda: SOLO_ACENTOS('x'),
        nudillo:    rejilla(DOCE, { 12: 'X' }),
      },
      jaleos: { pasos: [22], probabilidad: 0.08 },
    },
    {
      id: 'solea-baile', nombre: 'Soleá para el baile', nivel: 3, uso: 'baile',
      descripcion: 'Claras en los acentos, sordas suaves a contratiempo y cajón grave en el 3, el 10 y el 12.',
      acentos: AC,
      pistas: {
        palmaClara: SOLO_ACENTOS('X'),
        palmaSorda: CONTRA_SUAVE,
        cajonBajo:  rejilla(DOCE, { 3: 'x', 10: 'x', 12: 'X' }),
        cajonAgudo: rejilla(DOCE, { 6: 'x', 8: 'x' }),
      },
      jaleos: { pasos: [22], probabilidad: 0.08 },
    },
  ]);

  const alegrias = D('alegrias', [
    {
      id: 'alegrias-cuenta', nombre: 'Alegrías, los 12 tiempos', nivel: 1, uso: 'estudio',
      descripcion: 'Mismo compás que la soleá pero más vivo: palma en todos los tiempos, acentos en 3, 6, 8, 10 y 12.',
      acentos: AC,
      pistas: { palmaClara: TODOS_SOLEA },
    },
    {
      id: 'alegrias-cante', nombre: 'Alegrías para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Sordas en los acentos y nudillo suave en el resto: alegre pero sin tapar la letra.',
      acentos: AC,
      pistas: {
        palmaSorda: SOLO_ACENTOS('x'),
        nudillo:    rejilla(DOCE, { 3: '.', 6: '.', 8: '.', 10: '.', 12: '.' }, 'o'),
      },
      jaleos: { pasos: [22], probabilidad: 0.12 },
    },
    {
      id: 'alegrias-baile', nombre: 'Alegrías para el baile', nivel: 3, uso: 'baile',
      descripcion: 'Palmas claras en los acentos, sordas a contratiempo y cajón grave en el 12.',
      acentos: AC,
      pistas: {
        palmaClara: SOLO_ACENTOS('X'),
        palmaSorda: CONTRA_SUAVE,
        cajonBajo:  rejilla(DOCE, { 10: 'x', 12: 'X' }),
        cajonAgudo: rejilla(DOCE, { 3: 'x', 6: 'x', 8: 'x' }),
      },
      jaleos: { pasos: [22], probabilidad: 0.12 },
    },
  ]);

  // Bulerías: se cuenta empezando en el 12 (12, 1, 2 ... 11). El paso 0 es el 12.
  const bulerias = D('bulerias', [
    {
      id: 'bulerias-cuenta', nombre: 'Bulerías, los 12 tiempos', nivel: 1, uso: 'estudio',
      descripcion: 'Palma en todos los tiempos, empezando a contar en el 12, con acentos en 12, 3, 6, 8 y 10.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: { palmaClara: rejilla(DOCE_DESDE_12, fuertes('X'), 'o') },
    },
    {
      id: 'bulerias-palmas', nombre: 'Bulerías, palmas a contratiempo', nivel: 2, uso: 'baile',
      descripcion: 'Claras en los acentos y sordas en los contratiempos, como se palmea en una fiesta.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaClara: rejilla(DOCE_DESDE_12, fuertes('X')),
        palmaSorda: rejilla(DOCE_DESDE_12, { 12: '.', 3: '.', 6: '.', 8: '.', 10: '.' }, '.', 'x'),
      },
      jaleos: { pasos: [0], probabilidad: 0.15 },
    },
    {
      id: 'bulerias-cajon', nombre: 'Bulerías con cajón', nivel: 3, uso: 'baile',
      descripcion: 'Cajón grave en el 12, el 3 y el 6, agudo en el 8 y el 10, y palmas claras en los acentos.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        cajonBajo:  rejilla(DOCE_DESDE_12, { 12: 'X', 3: 'x', 6: 'x' }),
        cajonAgudo: rejilla(DOCE_DESDE_12, { 8: 'X', 10: 'X', 1: 'o', '4+': 'o', 7: 'o', '11+': 'o' }),
        palmaClara: rejilla(DOCE_DESDE_12, fuertes('x')),
      },
      jaleos: { pasos: [0], probabilidad: 0.15 },
    },
  ]);

  // Seguiriya: cinco golpes desiguales (2+2+3+3+2 corcheas): acentos en 1, 3, 5, 8 y 11.
  const SEG = { 1: 'X', 3: 'x', 5: 'x', 8: 'x', 11: 'x' };
  const seguiriyas = D('seguiriyas', [
    {
      id: 'seguiriya-cinco', nombre: 'Seguiriya, los cinco golpes', nivel: 1, uso: 'estudio',
      descripcion: 'Cinco golpes desiguales (corto, corto, largo, largo, corto): acentos en 1, 3, 5, 8 y 11.',
      acentos: [1, 3, 5, 8, 11],
      pistas: { palmaClara: rejilla(DOCE, SEG) },
    },
    {
      id: 'seguiriya-cante', nombre: 'Seguiriya para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Palmas sordas en los cinco golpes y nudillo en el primero. Muy sobria.',
      acentos: [1, 3, 5, 8, 11],
      pistas: {
        palmaSorda: rejilla(DOCE, { 1: 'x', 3: 'o', 5: 'o', 8: 'x', 11: 'o' }),
        nudillo:    rejilla(DOCE, { 1: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.06 },
    },
    {
      id: 'seguiriya-baile', nombre: 'Seguiriya para el baile', nivel: 3, uso: 'baile',
      descripcion: 'Claras en los cinco golpes, cajón grave en el 1 y el 8 y agudo en el 3, el 5 y el 11.',
      acentos: [1, 3, 5, 8, 11],
      pistas: {
        palmaClara: rejilla(DOCE, SEG),
        cajonBajo:  rejilla(DOCE, { 1: 'X', 8: 'x' }),
        cajonAgudo: rejilla(DOCE, { 3: 'x', 5: 'x', 11: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.06 },
    },
  ]);

  // Fandango de Huelva: aire ternario. Se ofrece en tres (como se palmea por lo general)
  // y en 12 con los acentos de la soleá (como lo frasean muchos guitarristas).
  const fandangos = D('fandangos', [
    {
      id: 'fandangos-tres', nombre: 'Fandango de Huelva, en tres', nivel: 1, uso: 'estudio',
      descripcion: 'Palma en cada tiempo con el apoyo cada tres (1, 4, 7 y 10). El aire de baile de los fandangos.',
      acentos: [1, 4, 7, 10],
      pistas: {
        palmaClara: rejilla(DOCE, { 1: 'X', 4: 'x', 7: 'X', 10: 'x' }, 'o'),
      },
    },
    {
      id: 'fandangos-huelva', nombre: 'Fandango de Huelva, en 12', nivel: 2, uso: 'cante',
      descripcion: 'Palma en todos los tiempos con acentos en 3, 6, 8, 10 y 12, y nudillo cada tres.',
      acentos: AC,
      pistas: {
        palmaClara: TODOS_SOLEA,
        nudillo:    rejilla(DOCE, { 1: 'x', 4: 'x', 7: 'x', 10: 'x' }),
      },
      jaleos: { pasos: [22], probabilidad: 0.10 },
    },
    {
      id: 'fandangos-baile', nombre: 'Fandangos para el baile', nivel: 2, uso: 'baile',
      descripcion: 'Claras en el 1 y el 7, sordas en el resto y cajón grave en el 1.',
      acentos: [1, 4, 7, 10],
      pistas: {
        palmaClara: rejilla(DOCE, { 1: 'X', 7: 'X' }),
        palmaSorda: rejilla(DOCE, { 1: '.', 7: '.' }, 'x'),
        cajonBajo:  rejilla(DOCE, { 1: 'X', 7: 'x' }),
        cajonAgudo: rejilla(DOCE, { 4: 'x', 10: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.10 },
    },
  ]);

  // =====================================================================================
  // MÁS PALOS. Primero los más habituales y después los menos frecuentes.
  // =====================================================================================
  // Binarios de 4 tiempos en semicorcheas (1 e y a | 2 e y a | 3 e y a | 4 e y a)
  const B4 = (palo, defs) => defs.map(d => marcaje(palo, Object.assign({ pulsosPorCompas: 4, subdivision: 4 }, d)));
  // Ternarios: n tiempos en corcheas
  const TER = (palo, n, defs) => defs.map(d => marcaje(palo, Object.assign({ pulsosPorCompas: n, subdivision: 2 }, d)));
  const SEIS = [1, 2, 3, 4, 5, 6];
  const TRES = [1, 2, 3];
  const SEG_ACENTOS = [1, 3, 5, 8, 11];

  const rumba = B4('rumba', [
    {
      id: 'rumba-palmas', nombre: 'Rumba, palmas', nivel: 1, uso: 'estudio',
      descripcion: 'Claras en el 2 y el 4 y sordas a contratiempo: el aire de rumba de toda la vida.',
      acentos: [2, 4],
      pistas: {
        palmaClara: '.... X... .... X...',
        palmaSorda: '..o. ..o. ..o. ..o.',
      },
    },
    {
      id: 'rumba-ventilador', nombre: 'Rumba con cajón', nivel: 2, uso: 'cante',
      descripcion: 'Cajón grave en el 1 y en el "y" del 2, agudo en el 2 y el 4, palmas a contratiempo.',
      acentos: [2, 4],
      pistas: {
        cajonBajo:  'X... ..x. x... ....',
        cajonAgudo: '.... X..o .... X.o.',
        palmaClara: '..x. ..x. ..x. ..x.',
      },
      jaleos: { pasos: [12], probabilidad: 0.15 },
    },
  ]);

  const sevillanas = TER('sevillanas', 3, [
    {
      id: 'sevillanas-palmas', nombre: 'Sevillanas, palmas', nivel: 1, uso: 'estudio',
      descripcion: 'Compás de tres con el 1 fuerte: palma clara en el 1 y suaves en el 2 y el 3.',
      acentos: [1],
      pistas: { palmaClara: rejilla(TRES, { 1: 'X' }, 'o') },
    },
    {
      id: 'sevillanas-baile', nombre: 'Sevillanas para bailar', nivel: 2, uso: 'baile',
      descripcion: 'Cajón grave en el 1, agudo en el 2 y el 3, y palmas claras en los tres tiempos.',
      acentos: [1],
      pistas: {
        cajonBajo:  rejilla(TRES, { 1: 'X' }),
        cajonAgudo: rejilla(TRES, { 2: 'x', 3: 'x', '3+': 'o' }),
        palmaClara: rejilla(TRES, { 1: 'X' }, 'x'),
      },
      jaleos: { pasos: [0], probabilidad: 0.12 },
    },
  ]);

  const tanguillos = TER('tanguillos', 6, [
    {
      id: 'tanguillos-palmas', nombre: 'Tanguillos, palmas', nivel: 1, uso: 'estudio',
      descripcion: 'Seis por ocho de Cádiz: claras en el 1 y el 4, sordas en el resto.',
      acentos: [1, 4],
      pistas: {
        palmaClara: rejilla(SEIS, { 1: 'X', 4: 'x' }),
        palmaSorda: rejilla(SEIS, { 2: 'o', 3: 'o', 5: 'o', 6: 'o' }),
      },
    },
    {
      id: 'tanguillos-gracia', nombre: 'Tanguillos con gracia', nivel: 2, uso: 'baile',
      descripcion: 'Cajón grave en el 1 y el 4, agudo en el 3 y el 6, y claras a contratiempo para darle el aire gaditano.',
      acentos: [1, 4],
      pistas: {
        cajonBajo:  rejilla(SEIS, { 1: 'X', 4: 'x' }),
        cajonAgudo: rejilla(SEIS, { 3: 'x', 6: 'x' }),
        palmaClara: rejilla(SEIS, { '2+': 'x', '5+': 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.15 },
    },
  ]);

  const soleaPorBulerias = D('soleaPorBulerias', [
    {
      id: 'spb-cuenta', nombre: 'Soleá por bulerías, la cuenta', nivel: 1, uso: 'estudio',
      descripcion: 'Bulería reposada contada desde el 12: palma en todos los tiempos, acentos en 12, 3, 6, 8 y 10.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: { palmaClara: rejilla(DOCE_DESDE_12, fuertes('X'), 'o') },
    },
    {
      id: 'spb-cante', nombre: 'Soleá por bulerías para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Sordas en los acentos y nudillo en el 12: deja sitio a la voz.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaSorda: rejilla(DOCE_DESDE_12, fuertes('x')),
        nudillo:    rejilla(DOCE_DESDE_12, { 12: 'X' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.10 },
    },
  ]);

  const guajiras = D('guajiras', [
    {
      id: 'guajiras-cuenta', nombre: 'Guajiras, la cuenta', nivel: 1, uso: 'estudio',
      descripcion: 'Cante de ida y vuelta en amalgama: se cuenta desde el 12 con acentos en 12, 3, 6, 8 y 10, con aire tranquilo.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: { palmaClara: rejilla(DOCE_DESDE_12, fuertes('X'), 'o') },
    },
    {
      id: 'guajiras-cante', nombre: 'Guajiras para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Sordas en los acentos y cajón grave suave en el 12 y el 6.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaSorda: rejilla(DOCE_DESDE_12, fuertes('x')),
        cajonBajo:  rejilla(DOCE_DESDE_12, { 12: 'x', 6: 'o' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.08 },
    },
  ]);

  const farruca = B4('farruca', [
    {
      id: 'farruca-pulso', nombre: 'Farruca, pulso', nivel: 1, uso: 'estudio',
      descripcion: 'Binario y solemne: sorda en cada tiempo con el 1 y el 3 apoyados.',
      acentos: [1, 3],
      pistas: { palmaSorda: 'X... o... x... o...' },
    },
    {
      id: 'farruca-baile', nombre: 'Farruca para el baile', nivel: 2, uso: 'baile',
      descripcion: 'Cajón grave en el 1 y el 3, agudo en el 2 y el 4, y claras secas en el 4.',
      acentos: [1, 3],
      pistas: {
        cajonBajo:  'X... .... x... ....',
        cajonAgudo: '.... x... .... x.o.',
        palmaClara: '.... .... .... X...',
      },
    },
  ]);

  const garrotin = B4('garrotin', [
    {
      id: 'garrotin-palmas', nombre: 'Garrotín, palmas', nivel: 1, uso: 'estudio',
      descripcion: 'Binario alegre, de la familia del tango: claras en el 2 y el 4, sordas en el 1 y el 3.',
      acentos: [2, 4],
      pistas: {
        palmaClara: '.... X... .... X...',
        palmaSorda: 'o... .... o... ....',
      },
    },
    {
      id: 'garrotin-baile', nombre: 'Garrotín para el baile', nivel: 2, uso: 'baile',
      descripcion: 'Cajón saltarín y claras a contratiempo.',
      acentos: [2, 4],
      pistas: {
        cajonBajo:  'X... ..o. x... ....',
        cajonAgudo: '.... X... ..o. X...',
        palmaClara: '..x. ..x. ..x. ..x.',
      },
      jaleos: { pasos: [12], probabilidad: 0.12 },
    },
  ]);

  // ---------- Menos frecuentes ----------
  const canaYPolo = D('canaYPolo', [
    {
      id: 'cana-cuenta', nombre: 'Caña y polo, la cuenta', nivel: 1, uso: 'estudio',
      descripcion: 'Compás de soleá muy pausado: palma en los 12 tiempos con acentos en 3, 6, 8, 10 y 12.',
      acentos: AC,
      pistas: { palmaClara: TODOS_SOLEA },
    },
    {
      id: 'cana-cante', nombre: 'Caña y polo para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Solo sordas en los acentos y nudillo en el 12.',
      acentos: AC,
      pistas: {
        palmaSorda: SOLO_ACENTOS('x'),
        nudillo:    rejilla(DOCE, { 12: 'X' }),
      },
      jaleos: { pasos: [22], probabilidad: 0.06 },
    },
  ]);

  const martinete = D('martinete', [
    {
      id: 'martinete-yunque', nombre: 'Martinete, el yunque', nivel: 1, uso: 'cante',
      descripcion: 'Cante sin guitarra: nudillos secos, como el martillo en el yunque, en los cinco golpes de la seguiriya.',
      acentos: SEG_ACENTOS,
      pistas: { nudillo: rejilla(DOCE, { 1: 'X', 3: 'x', 5: 'x', 8: 'X', 11: 'x' }) },
      jaleos: { pasos: [0], probabilidad: 0.05 },
    },
    {
      id: 'martinete-sobrio', nombre: 'Martinete, solo el 1 y el 8', nivel: 2, uso: 'cante',
      descripcion: 'Aún más desnudo: un golpe en el 1 y otro en el 8, para que el cante lo llene todo.',
      acentos: SEG_ACENTOS,
      pistas: { nudillo: rejilla(DOCE, { 1: 'X', 8: 'x' }) },
    },
  ]);

  const peteneras = D('peteneras', [
    {
      id: 'peteneras-cuenta', nombre: 'Peteneras, la cuenta', nivel: 1, uso: 'estudio',
      descripcion: 'Amalgama lenta contada desde el 12, con acentos en 12, 3, 6, 8 y 10.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: { palmaSorda: rejilla(DOCE_DESDE_12, fuertes('X'), 'o') },
    },
    {
      id: 'peteneras-cante', nombre: 'Peteneras para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Sordas suaves en los acentos y cajón grave en el 12.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaSorda: rejilla(DOCE_DESDE_12, fuertes('o')),
        cajonBajo:  rejilla(DOCE_DESDE_12, { 12: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.05 },
    },
  ]);

  const colombianas = B4('colombianas', [
    {
      id: 'colombianas-palmas', nombre: 'Colombianas, palmas', nivel: 1, uso: 'estudio',
      descripcion: 'Binario suave de ida y vuelta: sordas en el 2 y el 4 y claras a contratiempo.',
      acentos: [1, 3],
      pistas: {
        palmaSorda: 'o... x... o... x...',
        palmaClara: '..o. ..o. ..o. ..o.',
      },
    },
    {
      id: 'colombianas-cante', nombre: 'Colombianas para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Cajón grave en el 1 y el 3 y agudo suave en el 2 y el 4.',
      acentos: [1, 3],
      pistas: {
        cajonBajo:  'x... .... x... ....',
        cajonAgudo: '.... o... .... o...',
      },
      jaleos: { pasos: [12], probabilidad: 0.08 },
    },
  ]);

  const zapateado = TER('zapateado', 6, [
    {
      id: 'zapateado-palmas', nombre: 'Zapateado, palmas', nivel: 1, uso: 'estudio',
      descripcion: 'Seis por ocho en dos grupos de tres: claras en el 1 y el 4.',
      acentos: [1, 4],
      pistas: { palmaClara: rejilla(SEIS, { 1: 'X', 4: 'X' }, 'o') },
    },
    {
      id: 'zapateado-baile', nombre: 'Zapateado para el baile', nivel: 2, uso: 'baile',
      descripcion: 'Cajón grave en el 1 y el 4 y agudo en el resto, para lucir los pies.',
      acentos: [1, 4],
      pistas: {
        cajonBajo:  rejilla(SEIS, { 1: 'X', 4: 'x' }),
        cajonAgudo: rejilla(SEIS, { 2: 'o', 3: 'x', 5: 'o', 6: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.10 },
    },
  ]);

  const milonga = B4('milonga', [
    {
      id: 'milonga-habanera', nombre: 'Milonga, tres-tres-dos', nivel: 1, uso: 'estudio',
      descripcion: 'Golpes en 3 + 3 + 2 corcheas, el ritmo de habanera de la milonga flamenca.',
      acentos: [1],
      pistas: {
        palmaSorda: 'X... ..x. ...x ....',
        nudillo:    '.... .... .... x...',
      },
    },
    {
      id: 'milonga-cante', nombre: 'Milonga para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Cajón grave en el 1 y el 3, agudo en el 2 y el 4, muy suave.',
      acentos: [1],
      pistas: {
        cajonBajo:  'x... .... o... ....',
        cajonAgudo: '.... o... .... o...',
      },
      jaleos: { pasos: [0], probabilidad: 0.06 },
    },
  ]);

  const mariana = B4('mariana', [
    {
      id: 'mariana-palmas', nombre: 'Mariana, palmas', nivel: 1, uso: 'estudio',
      descripcion: 'Tango lento: el 1 en silencio y sordas en el 2, el 3 y el 4.',
      acentos: [1, 4],
      pistas: {
        palmaSorda: '.... x... x... X...',
        nudillo:    'o... .... .... ....',
      },
      jaleos: { pasos: [12], probabilidad: 0.06 },
    },
  ]);

  const verdiales = TER('verdiales', 3, [
    {
      id: 'verdiales-palmas', nombre: 'Verdiales, palmas', nivel: 1, uso: 'estudio',
      descripcion: 'Fandango malagueño, vivo y de tres: clara en el 1 y suaves en el 2 y el 3.',
      acentos: [1],
      pistas: { palmaClara: rejilla(TRES, { 1: 'X' }, 'o') },
    },
    {
      id: 'verdiales-fiesta', nombre: 'Verdiales de fiesta', nivel: 2, uso: 'baile',
      descripcion: 'Cajón grave en el 1, agudo en el 3 y claras en todos los tiempos.',
      acentos: [1],
      pistas: {
        cajonBajo:  rejilla(TRES, { 1: 'X' }),
        cajonAgudo: rejilla(TRES, { 3: 'x' }),
        palmaClara: rejilla(TRES, { 1: 'x' }, 'o'),
      },
      jaleos: { pasos: [0], probabilidad: 0.12 },
    },
  ]);

  const jaleosExtremenos = D('jaleosExtremenos', [
    {
      id: 'jaleos-palmas', nombre: 'Jaleos extremeños, palmas', nivel: 2, uso: 'baile',
      descripcion: 'Primos de la bulería: se cuenta desde el 12, con claras en los acentos y sordas a contratiempo.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaClara: rejilla(DOCE_DESDE_12, fuertes('X')),
        palmaSorda: rejilla(DOCE_DESDE_12, {}, '.', 'o'),
      },
      jaleos: { pasos: [0], probabilidad: 0.15 },
    },
  ]);

  const serranas = D('serranas', [
    {
      id: 'serranas-cante', nombre: 'Serranas para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Compás de seguiriya más reposado: sordas en los cinco golpes y cajón grave en el 1.',
      acentos: SEG_ACENTOS,
      pistas: {
        palmaSorda: rejilla(DOCE, { 1: 'x', 3: 'o', 5: 'o', 8: 'x', 11: 'o' }),
        cajonBajo:  rejilla(DOCE, { 1: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.05 },
    },
  ]);

  // =====================================================================================
  // MARCAJES EXTRA: más variedad por palo (contratiempos, cajón, cante, baile, cierres)
  // =====================================================================================
  const CONTRA = (c) => rejilla(DOCE, {}, '.', c);
  const CONTRA12 = (c) => rejilla(DOCE_DESDE_12, {}, '.', c);

  tangos.push(...B4('tangos', [
    {
      id: 'tangos-sordas-contra', nombre: 'Sordas a contratiempo', nivel: 1, uso: 'cante',
      descripcion: 'Solo palmas sordas en el "y" de cada tiempo, muy suaves: un colchón para el cante.',
      acentos: [1],
      pistas: { palmaSorda: '..o. ..o. ..o. ..x.' },
      jaleos: { pasos: [12], probabilidad: 0.10 },
    },
    {
      id: 'tangos-cajon-sencillo', nombre: 'Cajón sencillo', nivel: 1, uso: 'estudio',
      descripcion: 'Grave en el 1 y el 3, agudo en el 2 y el 4. Para empezar con el cajón.',
      acentos: [1, 3],
      pistas: {
        cajonBajo:  'X... .... X... ....',
        cajonAgudo: '.... x... .... x...',
      },
    },
    {
      id: 'tangos-llamada', nombre: 'Llamada (corte en el 3)', nivel: 3, uso: 'baile',
      descripcion: 'Para practicar el remate: palmas y cajón fuertes en el 1, 2 y 3, y silencio en el 4.',
      acentos: [1, 2, 3],
      pistas: {
        palmaClara: 'X.x. X.x. X... ....',
        cajonBajo:  'X... X... X... ....',
      },
    },
  ]));

  tientos.push(...[
    {
      id: 'tientos-baile', nombre: 'Tientos para el baile', nivel: 3, uso: 'baile',
      descripcion: 'Cajón con el arrastre del tresillo y claras en el 2, el 3 y el 4.',
      acentos: [1, 4],
      pistas: {
        cajonBajo:  'X.. ... x.. ...',
        cajonAgudo: '... x.o ... X..',
        palmaClara: '... x.. x.. x..',
      },
      jaleos: { pasos: [9], probabilidad: 0.10 },
    },
    {
      id: 'tientos-contratiempo', nombre: 'Tientos a contratiempo', nivel: 2, uso: 'estudio',
      descripcion: 'Sordas en el tiempo y claras en la última parte del tresillo, para sentir el arrastre.',
      acentos: [1, 4],
      pistas: {
        palmaSorda: 'x.. x.. x.. X..',
        palmaClara: '..o ..o ..o ..x',
      },
    },
  ].map(d => marcaje('tientos', Object.assign({ pulsosPorCompas: 4, subdivision: 3 }, d))));

  soleares.push(...D('soleares', [
    {
      id: 'solea-contratiempo', nombre: 'Soleá a contratiempo', nivel: 2, uso: 'estudio',
      descripcion: 'Sordas en los acentos y claras en todos los contratiempos.',
      acentos: AC,
      pistas: { palmaSorda: SOLO_ACENTOS('x'), palmaClara: CONTRA('o') },
    },
    {
      id: 'solea-cajon', nombre: 'Soleá con cajón', nivel: 2, uso: 'estudio',
      descripcion: 'Grave en el 3 y el 10, agudo en el 6, el 8 y el 12.',
      acentos: AC,
      pistas: {
        cajonBajo:  rejilla(DOCE, { 3: 'X', 10: 'X' }),
        cajonAgudo: rejilla(DOCE, { 6: 'x', 8: 'x', 12: 'x' }),
      },
    },
    {
      id: 'solea-cierre', nombre: 'Cierre en el 10', nivel: 3, uso: 'baile',
      descripcion: 'Para practicar el cierre: golpes fuertes hasta el 10 y silencio en el 11 y el 12.',
      acentos: [3, 6, 8, 10],
      pistas: {
        palmaClara: rejilla(DOCE, { 3: 'X', 6: 'X', 7: 'x', 8: 'X', 9: 'x', 10: 'X' }),
        cajonBajo:  rejilla(DOCE, { 10: 'X' }),
      },
    },
  ]));

  alegrias.push(...D('alegrias', [
    {
      id: 'alegrias-contratiempo', nombre: 'Alegrías a contratiempo', nivel: 2, uso: 'estudio',
      descripcion: 'Sordas en los acentos y claras vivas en todos los contratiempos.',
      acentos: AC,
      pistas: { palmaSorda: SOLO_ACENTOS('x'), palmaClara: CONTRA('x') },
    },
    {
      id: 'alegrias-cajon', nombre: 'Alegrías con cajón', nivel: 2, uso: 'estudio',
      descripcion: 'Grave en el 12 y el 3, agudo en el 6, el 8 y el 10, con fantasmas en los contratiempos.',
      acentos: AC,
      pistas: {
        cajonBajo:  rejilla(DOCE, { 3: 'x', 12: 'X' }),
        cajonAgudo: rejilla(DOCE, { 6: 'X', 8: 'x', 10: 'X', '4+': 'o', '9+': 'o' }),
      },
    },
    {
      id: 'alegrias-cierre', nombre: 'Cierre de alegrías', nivel: 3, uso: 'baile',
      descripcion: 'Golpes fuertes hasta el 10 y silencio en el 11 y el 12, como en los cierres del baile.',
      acentos: [3, 6, 8, 10],
      pistas: {
        palmaClara: rejilla(DOCE, { 3: 'X', 6: 'X', 7: 'x', 8: 'X', 9: 'x', 10: 'X' }),
        cajonBajo:  rejilla(DOCE, { 10: 'X' }),
      },
    },
  ]));

  bulerias.push(...D('bulerias', [
    {
      id: 'bulerias-cante', nombre: 'Bulerías para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Sordas suaves en los acentos y nudillo en el 12, para dejar sitio a la letra.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaSorda: rejilla(DOCE_DESDE_12, fuertes('o')),
        nudillo:    rejilla(DOCE_DESDE_12, { 12: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.12 },
    },
    {
      id: 'bulerias-seis', nombre: 'Bulerías en seis', nivel: 2, uso: 'estudio',
      descripcion: 'La bulería partida en dos medios compases: apoyos en el 12, el 3, el 6 y el 9.',
      etiquetas: DOCE_DESDE_12, acentos: [12, 3, 6, 9],
      pistas: { palmaClara: rejilla(DOCE_DESDE_12, { 12: 'X', 3: 'x', 6: 'X', 9: 'x' }, 'o') },
    },
    {
      id: 'bulerias-golpe', nombre: 'Bulerías al golpe', nivel: 2, uso: 'baile',
      descripcion: 'El golpe seco del baile: claras fuertes en el 3 y el 10, grave en el 12 y el 6 y sordas a contratiempo que empujan.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaClara: rejilla(DOCE_DESDE_12, { 3: 'X', 6: 'x', 8: 'x', 10: 'X' }),
        palmaSorda: rejilla(DOCE_DESDE_12, {}, '.', 'o'),
        cajonBajo:  rejilla(DOCE_DESDE_12, { 12: 'X', 6: 'X' }),
        cajonAgudo: rejilla(DOCE_DESDE_12, { 3: 'x', 10: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.12 },
    },
    {
      id: 'bulerias-jerez', nombre: 'Bulerías de Jerez', nivel: 3, uso: 'baile',
      descripcion: 'Aire de Jerez, rápido y apretado: contratiempos sordos sin parar y acentos claros en 12, 3, 6, 8 y 10. Va bien a 230–270.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaClara: rejilla(DOCE_DESDE_12, { 12: 'x', 3: 'X', 6: 'X', 8: 'X', 10: 'X' }),
        palmaSorda: rejilla(DOCE_DESDE_12, {}, '.', 'x'),
        cajonBajo:  rejilla(DOCE_DESDE_12, { 3: 'x', 10: 'X' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.15 },
    },
    {
      id: 'bulerias-utrera', nombre: 'Bulerías de Utrera, para cantar', nivel: 2, uso: 'cante',
      descripcion: 'Aire de Utrera, más reposado y para cantar: sordas suaves, apoyo en el 12 y el 6 y claras solo en el 3 y el 10. Va bien a 180–210.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaSorda: rejilla(DOCE_DESDE_12, { 12: 'x', 6: 'x', 8: 'o' }, 'o'),
        palmaClara: rejilla(DOCE_DESDE_12, { 3: 'x', 10: 'x' }),
        nudillo:    rejilla(DOCE_DESDE_12, { 12: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.1 },
    },
    {
      id: 'bulerias-cierre', nombre: 'Cierre en el 10', nivel: 3, uso: 'baile',
      descripcion: 'Para practicar el cierre: claras fuertes hasta el 10 y silencio en el 11.',
      etiquetas: DOCE_DESDE_12, acentos: [12, 3, 6, 8, 10],
      pistas: {
        palmaClara: rejilla(DOCE_DESDE_12, { 12: 'x', 3: 'X', 6: 'X', 7: 'x', 8: 'X', 10: 'X' }),
        cajonBajo:  rejilla(DOCE_DESDE_12, { 10: 'X' }),
      },
    },
  ]));

  seguiriyas.push(...D('seguiriyas', [
    {
      id: 'seguiriya-contratiempo', nombre: 'Seguiriya a contratiempo', nivel: 2, uso: 'estudio',
      descripcion: 'Sordas en los cinco golpes y claras suaves a contratiempo.',
      acentos: SEG_ACENTOS,
      pistas: {
        palmaSorda: rejilla(DOCE, { 1: 'X', 3: 'x', 5: 'x', 8: 'x', 11: 'x' }),
        palmaClara: rejilla(DOCE, { '1+': 'o', '3+': 'o', '5+': 'o', '8+': 'o', '11+': 'o' }),
      },
    },
  ]));

  fandangos.push(...D('fandangos', [
    {
      id: 'fandangos-contratiempo', nombre: 'Fandangos a contratiempo', nivel: 2, uso: 'estudio',
      descripcion: 'Sordas en cada tiempo con apoyo cada tres y claras a contratiempo.',
      acentos: [1, 4, 7, 10],
      pistas: {
        palmaSorda: rejilla(DOCE, { 1: 'X', 4: 'x', 7: 'X', 10: 'x' }, 'o'),
        palmaClara: CONTRA('o'),
      },
    },
  ]));

  rumba.push(...B4('rumba', [
    {
      id: 'rumba-cante', nombre: 'Rumba para el cante', nivel: 1, uso: 'cante',
      descripcion: 'Sordas a contratiempo y cajón grave suave en el 1.',
      acentos: [2, 4],
      pistas: { palmaSorda: '..o. ..x. ..o. ..x.', cajonBajo: 'x... .... .... ....' },
      jaleos: { pasos: [12], probabilidad: 0.10 },
    },
    {
      id: 'rumba-fiesta', nombre: 'Rumba de fiesta', nivel: 3, uso: 'baile',
      descripcion: 'Palmas redobladas a contratiempo y cajón completo.',
      acentos: [2, 4],
      pistas: {
        palmaClara: '..xx ..xx ..xx ..xx',
        cajonBajo:  'X... ..x. x... ....',
        cajonAgudo: '.... X... .... X...',
      },
      jaleos: { pasos: [12], probabilidad: 0.15 },
    },
  ]));

  sevillanas.push(...TER('sevillanas', 3, [
    {
      id: 'sevillanas-cante', nombre: 'Sevillanas para el cante', nivel: 1, uso: 'cante',
      descripcion: 'Sordas suaves con el 1 apoyado.',
      acentos: [1],
      pistas: { palmaSorda: rejilla(TRES, { 1: 'x' }, 'o') },
      jaleos: { pasos: [0], probabilidad: 0.08 },
    },
  ]));

  tanguillos.push(...TER('tanguillos', 6, [
    {
      id: 'tanguillos-cante', nombre: 'Tanguillos para el cante', nivel: 1, uso: 'cante',
      descripcion: 'Sordas en el 1 y el 4 y nudillo suave en el 3 y el 6.',
      acentos: [1, 4],
      pistas: {
        palmaSorda: rejilla(SEIS, { 1: 'x', 4: 'x' }),
        nudillo:    rejilla(SEIS, { 3: 'o', 6: 'o' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.12 },
    },
  ]));

  soleaPorBulerias.push(...D('soleaPorBulerias', [
    {
      id: 'spb-baile', nombre: 'Soleá por bulerías para el baile', nivel: 3, uso: 'baile',
      descripcion: 'Claras en los acentos, sordas a contratiempo y cajón grave en el 12 y el 3.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaClara: rejilla(DOCE_DESDE_12, fuertes('X')),
        palmaSorda: CONTRA12('o'),
        cajonBajo:  rejilla(DOCE_DESDE_12, { 12: 'X', 3: 'x' }),
        cajonAgudo: rejilla(DOCE_DESDE_12, { 8: 'x', 10: 'x' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.12 },
    },
  ]));

  guajiras.push(...D('guajiras', [
    {
      id: 'guajiras-baile', nombre: 'Guajiras para el baile', nivel: 2, uso: 'baile',
      descripcion: 'Claras en los acentos y cajón grave en el 12, con aire cadencioso.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        palmaClara: rejilla(DOCE_DESDE_12, fuertes('x')),
        cajonBajo:  rejilla(DOCE_DESDE_12, { 12: 'X' }),
        cajonAgudo: rejilla(DOCE_DESDE_12, { 6: 'o', 10: 'o' }),
      },
      jaleos: { pasos: [0], probabilidad: 0.08 },
    },
  ]));

  farruca.push(...B4('farruca', [
    {
      id: 'farruca-remate', nombre: 'Remate de farruca', nivel: 3, uso: 'baile',
      descripcion: 'Golpes secos en semicorcheas que cortan en el 4, para practicar los remates.',
      acentos: [1, 4],
      pistas: {
        palmaClara: 'X.xx x.xx x.xx X...',
        cajonBajo:  'X... .... .... X...',
      },
    },
  ]));

  garrotin.push(...B4('garrotin', [
    {
      id: 'garrotin-cante', nombre: 'Garrotín para el cante', nivel: 1, uso: 'cante',
      descripcion: 'Sordas suaves en el 2 y el 4 y nudillo en el 1.',
      acentos: [2, 4],
      pistas: { palmaSorda: '.... x... .... x...', nudillo: 'o... .... .... ....' },
      jaleos: { pasos: [12], probabilidad: 0.08 },
    },
  ]));

  zapateado.push(...TER('zapateado', 6, [
    {
      id: 'zapateado-redoble', nombre: 'Zapateado redoblado', nivel: 3, uso: 'baile',
      descripcion: 'Claras en todas las corcheas con el 1 y el 4 fuertes: para subir la intensidad.',
      acentos: [1, 4],
      pistas: { palmaClara: rejilla(SEIS, { 1: 'X', 4: 'X' }, 'o', 'o') },
    },
  ]));

  jaleosExtremenos.push(...D('jaleosExtremenos', [
    {
      id: 'jaleos-cajon', nombre: 'Jaleos extremeños con cajón', nivel: 3, uso: 'baile',
      descripcion: 'Cajón grave en el 12 y el 6, agudo en el 3, el 8 y el 10, y claras en los acentos.',
      etiquetas: DOCE_DESDE_12, acentos: AC,
      pistas: {
        cajonBajo:  rejilla(DOCE_DESDE_12, { 12: 'X', 6: 'x' }),
        cajonAgudo: rejilla(DOCE_DESDE_12, { 3: 'x', 8: 'X', 10: 'X' }),
        palmaClara: rejilla(DOCE_DESDE_12, fuertes('x')),
      },
      jaleos: { pasos: [0], probabilidad: 0.15 },
    },
  ]));

  canaYPolo.push(...D('canaYPolo', [
    {
      id: 'cana-baile', nombre: 'Caña y polo para el baile', nivel: 3, uso: 'baile',
      descripcion: 'Claras en los acentos, cajón grave en el 3 y el 10, y agudo en el 12.',
      acentos: AC,
      pistas: {
        palmaClara: SOLO_ACENTOS('x'),
        cajonBajo:  rejilla(DOCE, { 3: 'X', 10: 'X' }),
        cajonAgudo: rejilla(DOCE, { 12: 'x' }),
      },
    },
  ]));

  // ======================= PALOS AÑADIDOS (11-dic): tarantos y familias =======================
  // Palos que comparten compás con otro: se copian sus marcajes con nombre e id propios.
  // fuente: lista del palo madre; ids: cuáles copiar; de/a: nombre del palo a sustituir en textos.
  function familia(fuente, palo, ids, de, a) {
    return ids.map(id => {
      const m = fuente.find(x => x.id === id);
      if (!m) throw new Error(`marcajes.js: falta ${id} para ${palo}`);
      const cambia = t => String(t || '').split(de).join(a);
      const pistas = {};
      Object.keys(m.pistas).forEach(k => { pistas[k] = m.pistas[k].slice(); });
      const c = Object.assign({}, m, {
        id: palo + '-' + id.split('-').slice(1).join('-'),
        nombre: cambia(m.nombre), descripcion: cambia(m.descripcion), pistas, acentos: m.acentos.slice(),
      });
      if (m.etiquetas) c.etiquetas = m.etiquetas.slice();
      if (m.jaleos) c.jaleos = { pasos: m.jaleos.pasos.slice(), probabilidad: m.jaleos.probabilidad };
      return c;
    });
  }

  // Tarantos: binario (4 tiempos) como los tangos, pero lento, pesado y minero. No confundir con la taranta, que es libre.
  const tarantos = B4('tarantos', [
    {
      id: 'tarantos-pulso', nombre: 'Tarantos, pulso', nivel: 1, uso: 'estudio',
      descripcion: 'Palma sorda en cada tiempo con el 1 marcado. Para asentar el aire lento y pesado del taranto.',
      acentos: [1],
      pistas: { palmaSorda: 'X... x... x... x...' },
    },
    {
      id: 'tarantos-tradicional', nombre: 'Tarantos con el 1 en silencio', nivel: 1, uso: 'estudio',
      descripcion: 'Como en los tangos: el 1 lo recuerda un nudillo suave y las palmas dan el 2, el 3 y el 4, con el 4 más fuerte.',
      acentos: [1, 4],
      pistas: {
        nudillo:    'o... .... .... ....',
        palmaSorda: '.... x... x... X...',
      },
    },
    {
      id: 'tarantos-cante', nombre: 'Tarantos para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Muy sobrio: nudillo en el 1 y sordas suaves en el 2, el 3 y el 4, para dejar sitio al cante minero.',
      acentos: [1],
      pistas: {
        nudillo:    'x... .... .... ....',
        palmaSorda: '.... o... o... o...',
      },
      jaleos: { pasos: [0], probabilidad: 0.05 },
    },
    {
      id: 'tarantos-baile', nombre: 'Tarantos para el baile', nivel: 3, uso: 'baile',
      descripcion: 'Cajón grave en el 1 y el 3, agudo en los contratiempos, claras en el 2 y el 4 y sordas en el «y». El baile por tarantos suele acabar por tangos.',
      acentos: [1, 3],
      pistas: {
        cajonBajo:  'X... .... x... ....',
        cajonAgudo: '.... ..x. .... x.x.',
        palmaClara: '.... x... .... X...',
        palmaSorda: '..o. ..o. ..o. ..o.',
      },
      jaleos: { pasos: [0], probabilidad: 0.07 },
    },
  ]);

  // Cantiñas: mismo compás que las alegrías (12 con acentos en 3, 6, 8, 10 y 12).
  const CANT = ['alegrias-cuenta', 'alegrias-cante', 'alegrias-baile', 'alegrias-contratiempo'];
  const cantinas = familia(alegrias, 'cantinas', CANT, 'Alegrías', 'Cantiñas');
  const romeras  = familia(alegrias, 'romeras',  CANT, 'Alegrías', 'Romeras');
  const mirabras = familia(alegrias, 'mirabras', CANT, 'Alegrías', 'Mirabrás');
  const caracoles = familia(alegrias, 'caracoles', CANT, 'Alegrías', 'Caracoles');
  // Bamberas: hoy se cantan con compás de soleá
  const bamberas = familia(soleares, 'bamberas', ['solea-cuenta', 'solea-acentos', 'solea-baile', 'solea-contratiempo'], 'Soleá', 'Bamberas');
  // Alboreá: canto de boda gitano, en compás de soleá por bulerías
  const alborea = familia(soleaPorBulerias, 'alborea', ['spb-cuenta', 'spb-cante', 'spb-baile'], 'Soleá por bulerías', 'Alboreá');
  // Liviana y cabales: de la familia de la seguiriya, con su mismo compás
  const SEGS = ['seguiriya-cinco', 'seguiriya-cante', 'seguiriya-baile', 'seguiriya-contratiempo'];
  const liviana = familia(seguiriyas, 'liviana', SEGS, 'Seguiriya', 'Liviana');
  const cabales = familia(seguiriyas, 'cabales', SEGS, 'Seguiriya', 'Cabales');

  // Vidalita: cante de ida y vuelta, binario y lento
  const vidalita = B4('vidalita', [
    {
      id: 'vidalita-pulso', nombre: 'Vidalita, pulso', nivel: 1, uso: 'estudio',
      descripcion: 'Sordas en los cuatro tiempos, más fuertes en el 1 y el 3. Aire lento y melancólico.',
      acentos: [1, 3],
      pistas: { palmaSorda: 'X... o... x... o...' },
    },
    {
      id: 'vidalita-cante', nombre: 'Vidalita para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Nudillo en el 1 y el 3 y sorda muy suave en el 2 y el 4. Deja respirar al cante.',
      acentos: [1, 3],
      pistas: {
        nudillo:    'x... .... o... ....',
        palmaSorda: '.... o... .... o...',
      },
      jaleos: { pasos: [0], probabilidad: 0.04 },
    },
    {
      id: 'vidalita-cajon', nombre: 'Vidalita con cajón', nivel: 2, uso: 'estudio',
      descripcion: 'Cajón grave en el 1 y el 3 y sordas en el 2 y el 4.',
      acentos: [1, 3],
      pistas: {
        cajonBajo:  'X... .... x... ....',
        palmaSorda: '.... x... .... x...',
      },
    },
  ]);

  // Zambra: la del Sacromonte, binaria y de aire oriental
  const zambra = B4('zambra', [
    {
      id: 'zambra-pulso', nombre: 'Zambra, pulso', nivel: 1, uso: 'estudio',
      descripcion: 'Palma en cada tiempo, con el 1 y el 3 marcados.',
      acentos: [1, 3],
      pistas: { palmaClara: 'X... o... x... o...' },
    },
    {
      id: 'zambra-ritmo', nombre: 'Zambra, ritmo oriental', nivel: 2, uso: 'estudio',
      descripcion: 'El ritmo de la zambra en el cajón: grave en el 1 y el 3 y agudos antes del 2, en el «y» del 2 y en el 4.',
      acentos: [1, 3],
      pistas: {
        cajonBajo:  'X... .... X... ....',
        cajonAgudo: '...x ..x. .... x...',
      },
    },
    {
      id: 'zambra-cante', nombre: 'Zambra para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Nudillo en el 1 y el 3 y sordas suaves en el 2 y el 4.',
      acentos: [1, 3],
      pistas: {
        nudillo:    'x... .... o... ....',
        palmaSorda: '.... o... .... o...',
      },
      jaleos: { pasos: [0], probabilidad: 0.05 },
    },
    {
      id: 'zambra-baile', nombre: 'Zambra para el baile', nivel: 3, uso: 'baile',
      descripcion: 'Cajón con el ritmo oriental y claras en el 2 y el 4.',
      acentos: [1, 3],
      pistas: {
        cajonBajo:  'X... .... X... ....',
        cajonAgudo: '...x ..x. ...x x...',
        palmaClara: '.... x... .... x...',
      },
      jaleos: { pasos: [0], probabilidad: 0.07 },
    },
  ]);

  const FlamencoMarcajes = {
    tangos, tientos, soleares, alegrias, bulerias, seguiriyas, fandangos,
    rumba, sevillanas, tanguillos, soleaPorBulerias, guajiras, farruca, garrotin,
    canaYPolo, martinete, peteneras, colombianas, zapateado, milonga, mariana, verdiales, jaleosExtremenos, serranas,
    tarantos, cantinas, romeras, mirabras, caracoles, bamberas, alborea, liviana, cabales, vidalita, zambra,
  };

  Object.defineProperty(FlamencoMarcajes, 'info', {
    enumerable: false,
    value: {
      tangos:     { nombre: 'Tangos',     estado: 'listo',    cuenta: 4,  bpm: { min: 80,  max: 180, defecto: 120 } },
      tientos:    { nombre: 'Tientos',    estado: 'listo',    cuenta: 4,  bpm: { min: 50,  max: 100, defecto: 70 } },
      soleares:   { nombre: 'Soleá',      estado: 'listo',    cuenta: 12, bpm: { min: 90,  max: 200, defecto: 140 } },
      alegrias:   { nombre: 'Alegrías',   estado: 'listo',    cuenta: 12, bpm: { min: 140, max: 240, defecto: 180 } },
      bulerias:   { nombre: 'Bulerías',   estado: 'listo',    cuenta: 12, bpm: { min: 180, max: 300, defecto: 220 } },
      seguiriyas: { nombre: 'Seguiriya',  estado: 'listo',    cuenta: 12, bpm: { min: 90,  max: 200, defecto: 130 },
                    nota: 'Escrita en 12 corcheas iguales; en la práctica los golpes largos se estiran un poco.' },
      fandangos:  { nombre: 'Fandangos',  estado: 'listo',    cuenta: 12, bpm: { min: 120, max: 220, defecto: 160 } },
      rumba:            { nombre: 'Rumba',               estado: 'listo', grupo: 'mas',   cuenta: 4,  bpm: { min: 40,  max: 120, defecto: 60 },  pulsosPorTiempo: 2, tiempo: 'blanca' },
      sevillanas:       { nombre: 'Sevillanas',          estado: 'listo', grupo: 'mas',   cuenta: 3,  bpm: { min: 150, max: 230, defecto: 190 } },
      tanguillos:       { nombre: 'Tanguillos',          estado: 'listo', grupo: 'mas',   cuenta: 6,  bpm: { min: 50,  max: 90,  defecto: 70 },  pulsosPorTiempo: 3, tiempo: 'negra con puntillo' },
      soleaPorBulerias: { nombre: 'Soleá por bulerías',  estado: 'listo', grupo: 'mas',   cuenta: 12, bpm: { min: 120, max: 200, defecto: 150 } },
      guajiras:         { nombre: 'Guajiras',            estado: 'listo', grupo: 'mas',   cuenta: 12, bpm: { min: 110, max: 200, defecto: 150 } },
      farruca:          { nombre: 'Farruca',             estado: 'listo', grupo: 'mas',   cuenta: 4,  bpm: { min: 60,  max: 130, defecto: 90 } },
      garrotin:         { nombre: 'Garrotín',            estado: 'listo', grupo: 'mas',   cuenta: 4,  bpm: { min: 90,  max: 150, defecto: 120 } },
      canaYPolo:        { nombre: 'Caña y polo',         estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 80,  max: 150, defecto: 110 } },
      martinete:        { nombre: 'Martinete',           estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 80,  max: 170, defecto: 120 },
                          nota: 'Palo seco, sin guitarra: los nudillos hacen de martillo sobre el yunque.' },
      peteneras:        { nombre: 'Peteneras',           estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 80,  max: 160, defecto: 110 } },
      colombianas:      { nombre: 'Colombianas',         estado: 'listo', grupo: 'raros', cuenta: 4,  bpm: { min: 80,  max: 140, defecto: 110 } },
      zapateado:        { nombre: 'Zapateado',           estado: 'listo', grupo: 'raros', cuenta: 6,  bpm: { min: 45,  max: 90,  defecto: 65 },  pulsosPorTiempo: 3, tiempo: 'negra con puntillo' },
      milonga:          { nombre: 'Milonga',             estado: 'listo', grupo: 'raros', cuenta: 4,  bpm: { min: 60,  max: 120, defecto: 85 } },
      mariana:          { nombre: 'Mariana',             estado: 'listo', grupo: 'raros', cuenta: 4,  bpm: { min: 60,  max: 120, defecto: 85 } },
      verdiales:        { nombre: 'Verdiales',           estado: 'listo', grupo: 'raros', cuenta: 3,  bpm: { min: 170, max: 260, defecto: 210 } },
      jaleosExtremenos: { nombre: 'Jaleos extremeños',   estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 170, max: 260, defecto: 200 } },
      serranas:         { nombre: 'Serranas',            estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 80,  max: 160, defecto: 110 } },
      tarantos:         { nombre: 'Tarantos',            estado: 'listo', grupo: 'mas',   cuenta: 4,  bpm: { min: 50,  max: 110, defecto: 75 },
                          nota: 'El taranto lleva compás (binario, como un tango lento); la taranta es libre y no tiene compás.' },
      cantinas:         { nombre: 'Cantiñas',            estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 140, max: 220, defecto: 170 },
                          nota: 'Mismo compás que las alegrías.' },
      romeras:          { nombre: 'Romeras',             estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 150, max: 240, defecto: 190 },
                          nota: 'Cantiña de Cádiz, con el compás de las alegrías y más viva.' },
      mirabras:         { nombre: 'Mirabrás',            estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 140, max: 230, defecto: 180 },
                          nota: 'Cantiña con el compás de las alegrías.' },
      caracoles:        { nombre: 'Caracoles',           estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 120, max: 200, defecto: 150 },
                          nota: 'Cantiña de Madrid, con el compás de las alegrías y aire más señorial.' },
      bamberas:         { nombre: 'Bamberas',            estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 80,  max: 150, defecto: 110 },
                          nota: 'Cante de columpio que hoy se hace con el compás de la soleá.' },
      alborea:          { nombre: 'Alboreá',             estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 120, max: 200, defecto: 150 },
                          nota: 'Canto de boda gitano, en compás de soleá por bulerías.' },
      liviana:          { nombre: 'Liviana',             estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 80,  max: 160, defecto: 110 },
                          nota: 'De la familia de la seguiriya, con su mismo compás. Suele ir delante de la serrana.' },
      cabales:          { nombre: 'Cabales',             estado: 'listo', grupo: 'raros', cuenta: 12, bpm: { min: 90,  max: 180, defecto: 120 },
                          nota: 'Seguiriya que acaba en modo mayor: mismo compás.' },
      vidalita:         { nombre: 'Vidalita',            estado: 'listo', grupo: 'raros', cuenta: 4,  bpm: { min: 50,  max: 100, defecto: 70 } },
      zambra:           { nombre: 'Zambra',              estado: 'listo', grupo: 'raros', cuenta: 4,  bpm: { min: 80,  max: 140, defecto: 105 },
                          nota: 'La zambra del Sacromonte, de aire oriental.' },
    },
  });

  // Pulsos de la rejilla por cada tiempo del metrónomo (ver arriba) y nombre de esa figura
  Object.defineProperty(FlamencoMarcajes, 'pulsosPorTiempo', { enumerable: false,
    value: palo => { const i = FlamencoMarcajes.info[palo]; return (i && i.pulsosPorTiempo) || 1; } });
  Object.defineProperty(FlamencoMarcajes, 'figuraTiempo', { enumerable: false,
    value: palo => { const i = FlamencoMarcajes.info[palo]; return (i && i.tiempo) || 'negra'; } });

  // ---------- Solo palmas y solo cajón (11-dic, pedido de Lito) ----------
  // Se generan para cada palo a partir de sus acentos: el acento principal (el 1 si lo hay, si no el
  // último: el 12 en soleá, el 4 en rumba) va más fuerte. El martinete no lleva: es palo seco, sin palmas ni cajón.
  (function () {
    const SIN = ['martinete'];
    const contra = sub => sub === 2 ? 1 : 2;          // paso del «y» dentro del tiempo (en tresillo, el último)
    Object.keys(FlamencoMarcajes).forEach(palo => {
      if (SIN.includes(palo)) return;
      const lista = FlamencoMarcajes[palo];
      const ref = lista.find(m => m.uso === 'estudio') || lista[0];
      const n = ref.pulsosPorCompas, sub = ref.subdivision, largo = n * sub;
      const etq = ref.etiquetas, acentos = ref.acentos.slice();
      const pulsoDe = lab => etq ? etq.indexOf(lab) : lab - 1;
      const principal = acentos.includes(1) ? 1 : acentos[acentos.length - 1];
      const esAcento = i => acentos.some(a => pulsoDe(a) === i);
      const esPrincipal = i => pulsoDe(principal) === i;
      const vacia = () => new Array(largo).fill(0);
      // Rumba, garrotín…: acentos en el 2 y el 4 → en el cajón, grave en el 1 y el 3 y agudo fuerte en el 2 y el 4
      const contraTiempoFuerte = n === 4 && !acentos.includes(1);
      const base = { pulsosPorCompas: n, subdivision: sub, acentos, nivel: 1, uso: 'estudio' };
      if (etq) base.etiquetas = etq.slice();
      const nombre = (FlamencoMarcajes.info[palo] || {}).nombre || palo;
      const nuevos = [];
      // 1) Palmas: claras en los acentos, sordas en el resto de tiempos
      {
        const cl = vacia(), so = vacia();
        for (let i = 0; i < n; i++) {
          if (esAcento(i)) cl[i * sub] = esPrincipal(i) ? 1 : 0.7; else so[i * sub] = 0.4;
        }
        nuevos.push({ id: palo + '-solo-palmas', nombre: 'Solo palmas: claras y sordas',
          descripcion: `Solo palmas: claras en los acentos de ${nombre} y sordas en los demás tiempos.`,
          pistas: { palmaClara: cl, palmaSorda: so } });
      }
      // 2) Palmas a contratiempo: sordas en el tiempo y claras en el «y»
      {
        const cl = vacia(), so = vacia();
        for (let i = 0; i < n; i++) {
          so[i * sub] = esPrincipal(i) ? 0.7 : esAcento(i) ? 0.55 : 0.4;
          cl[i * sub + contra(sub)] = esAcento(i) ? 0.7 : 0.4;
        }
        nuevos.push({ id: palo + '-solo-palmas-contra', nombre: 'Solo palmas a contratiempo', nivel: 2,
          descripcion: 'Dos palmeros: sordas en el tiempo y claras en el contratiempo, más fuertes en los acentos.',
          pistas: { palmaClara: cl, palmaSorda: so } });
      }
      // 3) Cajón: grave en los acentos, agudo suave en el resto
      {
        const ba = vacia(), ag = vacia();
        for (let i = 0; i < n; i++) {
          if (contraTiempoFuerte) { if (esAcento(i)) ag[i * sub] = esPrincipal(i) ? 1 : 0.7; else ba[i * sub] = i === 0 ? 1 : 0.7; }
          else if (esAcento(i)) ba[i * sub] = esPrincipal(i) ? 1 : 0.7; else ag[i * sub] = 0.4;
        }
        nuevos.push({ id: palo + '-solo-cajon', nombre: 'Solo cajón: graves y agudos',
          descripcion: contraTiempoFuerte ? `Solo cajón: grave en el 1 y el 3 y agudo fuerte en el 2 y el 4, como se lleva en ${nombre}.`
            : `Solo cajón: grave en los acentos de ${nombre} y agudo suave en los demás tiempos.`,
          pistas: { cajonBajo: ba, cajonAgudo: ag } });
      }
      // 4) Cajón con relleno: lo mismo con agudos en los contratiempos que preparan cada acento
      {
        const ba = vacia(), ag = vacia();
        for (let i = 0; i < n; i++) {
          if (contraTiempoFuerte) { if (esAcento(i)) ag[i * sub] = esPrincipal(i) ? 1 : 0.7; else ba[i * sub] = i === 0 ? 1 : 0.7; }
          else if (esAcento(i)) ba[i * sub] = esPrincipal(i) ? 1 : 0.7; else ag[i * sub] = 0.4;
          if (esAcento((i + 1) % n)) ag[i * sub + contra(sub)] = 0.55;
        }
        nuevos.push({ id: palo + '-solo-cajon-relleno', nombre: 'Solo cajón con relleno', nivel: 2,
          descripcion: 'Como el anterior, con un agudo en el contratiempo antes de cada acento para empujar el compás.',
          pistas: { cajonBajo: ba, cajonAgudo: ag } });
      }
      nuevos.forEach(d => lista.push(Object.assign({}, base, d)));
    });
  })();
  // ---------- Solo nudillos (11-dic, pedido de Lito): en todos los palos, también en el martinete ----------
  (function () {
    const contra = sub => sub === 2 ? 1 : 2;
    Object.keys(FlamencoMarcajes).forEach(palo => {
      const lista = FlamencoMarcajes[palo];
      const ref = lista.find(m => m.uso === 'estudio') || lista[0];
      const n = ref.pulsosPorCompas, sub = ref.subdivision, largo = n * sub;
      const etq = ref.etiquetas, acentos = ref.acentos.slice();
      const pulsoDe = lab => etq ? etq.indexOf(lab) : lab - 1;
      const principal = acentos.includes(1) ? 1 : acentos[acentos.length - 1];
      const esAcento = i => acentos.some(a => pulsoDe(a) === i);
      const vel = i => pulsoDe(principal) === i ? 1 : esAcento(i) ? 0.7 : 0.4;
      const base = { pulsosPorCompas: n, subdivision: sub, acentos, uso: 'estudio' };
      if (etq) base.etiquetas = etq.slice();
      const nombre = (FlamencoMarcajes.info[palo] || {}).nombre || palo;
      const tiempos = new Array(largo).fill(0), conY = new Array(largo).fill(0);
      for (let i = 0; i < n; i++) {
        tiempos[i * sub] = vel(i);
        conY[i * sub] = vel(i);
        if (!esAcento((i + 1) % n) || sub < 2) continue;
        conY[i * sub + contra(sub)] = 0.4;            // un golpecito antes de cada acento
      }
      // en palos de pocos acentos (tangos…) el golpecito va en todos los «y»
      if (acentos.length <= 2) for (let i = 0; i < n; i++) conY[i * sub + contra(sub)] = conY[i * sub + contra(sub)] || 0.4;
      lista.push(Object.assign({}, base, { id: palo + '-solo-nudillos', nombre: 'Solo nudillos', nivel: 1,
        descripcion: `Nudillos en la mesa en cada tiempo: fuertes en los acentos de ${nombre} y suaves en el resto.`,
        pistas: { nudillo: tiempos } }));
      lista.push(Object.assign({}, base, { id: palo + '-solo-nudillos-contra', nombre: 'Solo nudillos con contratiempo', nivel: 2,
        descripcion: 'Como el anterior, con golpes suaves en el contratiempo que empujan hacia los acentos.',
        pistas: { nudillo: conY } }));
    });
  })();

  // ---------- Compás en silencio (para secuencias) ----------
  // No suena nada, pero el compás sigue contando y se ve. En una secuencia sirve para
  // comprobar si llevas tú el compás: unos compases sonando, otros en silencio.
  // soloSecuencia: no sale en la lista de marcajes del palo, solo al elegir el marcaje de un tramo.
  (function () {
    Object.keys(FlamencoMarcajes).forEach(palo => {
      const lista = FlamencoMarcajes[palo];
      const ref = lista.find(m => m.uso === 'estudio') || lista[0];
      if (!ref) return;
      const d = { id: palo + '-silencio', nombre: 'Compás en silencio', nivel: 2, uso: 'estudio', soloSecuencia: true,
        descripcion: 'No suena nada: el compás lo llevas tú. Se usa en secuencias, entre compases que sí suenan.',
        pulsosPorCompas: ref.pulsosPorCompas, subdivision: ref.subdivision, acentos: ref.acentos.slice(),
        pistas: { palmaSorda: new Array(ref.pulsosPorCompas * ref.subdivision).fill(0) } };
      if (ref.etiquetas) d.etiquetas = ref.etiquetas.slice();
      lista.push(d);
    });
  })();

  // ---------- Jaleos: esporádicos y propios de cada palo ----------
  // textos: lo que se dice en ese palo. minCompases: compases mínimos entre dos jaleos.
  // Palos festeros (bulerías, alegrías, tangos) admiten más; los jondos (soleá, seguiriya) casi nada.
  const JALEOS_PALO = {
    tangos:     { minCompases: 6, textos: ['¡Arsa!', '¡Toma que toma!', '¡Eso es!', '¡Vamos!', '¡Olé!'] },
    tientos:    { minCompases: 6, textos: ['¡Olé!', '¡Eso es!', '¡Así se canta!'] },
    soleares:   { minCompases: 4, textos: ['¡Olé!', '¡Eso es!', '¡Así se canta!', '¡Bien!'] },
    alegrias:   { minCompases: 3, textos: ['¡Arsa!', '¡Olé!', '¡Agua!', '¡Viva Cádiz!', '¡Eso es!'] },
    bulerias:   { minCompases: 3, textos: ['¡Arsa!', '¡Toma que toma!', '¡Agua!', '¡Venga!', '¡Olé!', '¡Dale!'] },
    seguiriyas: { minCompases: 6, textos: ['¡Olé!', '¡Ay!', '¡Así se canta!'] },
    fandangos:  { minCompases: 4, textos: ['¡Olé!', '¡Vamos!', '¡Así se canta!', '¡Eso es!'] },
    rumba:            { minCompases: 4, textos: ['¡Arsa!', '¡Vamos!', '¡Eso es!', '¡Olé!'] },
    sevillanas:       { minCompases: 6, textos: ['¡Olé!', '¡Vamos!', '¡Eso es!'] },
    tanguillos:       { minCompases: 4, textos: ['¡Arsa!', '¡Viva Cádiz!', '¡Olé!', '¡Agua!'] },
    soleaPorBulerias: { minCompases: 4, textos: ['¡Olé!', '¡Eso es!', '¡Así se canta!'] },
    guajiras:         { minCompases: 5, textos: ['¡Olé!', '¡Eso es!', '¡Bien!'] },
    farruca:          { minCompases: 8, textos: ['¡Olé!', '¡Eso es!'] },
    garrotin:         { minCompases: 5, textos: ['¡Olé!', '¡Vamos!', '¡Eso es!'] },
    canaYPolo:        { minCompases: 8, textos: ['¡Olé!', '¡Así se canta!'] },
    martinete:        { minCompases: 8, textos: ['¡Olé!', '¡Ay!'] },
    peteneras:        { minCompases: 8, textos: ['¡Olé!', '¡Así se canta!'] },
    colombianas:      { minCompases: 6, textos: ['¡Olé!', '¡Eso es!'] },
    zapateado:        { minCompases: 5, textos: ['¡Olé!', '¡Vamos!', '¡Eso es!'] },
    milonga:          { minCompases: 8, textos: ['¡Olé!', '¡Eso es!'] },
    mariana:          { minCompases: 8, textos: ['¡Olé!', '¡Eso es!'] },
    verdiales:        { minCompases: 4, textos: ['¡Olé!', '¡Vamos!', '¡Viva Málaga!'] },
    jaleosExtremenos: { minCompases: 3, textos: ['¡Arsa!', '¡Olé!', '¡Vamos!', '¡Eso es!'] },
    serranas:         { minCompases: 8, textos: ['¡Olé!', '¡Así se canta!'] },
    tarantos:         { minCompases: 8, textos: ['¡Olé!', '¡Así se canta!', '¡Eso es!'] },
    cantinas:         { minCompases: 3, textos: ['¡Arsa!', '¡Olé!', '¡Agua!', '¡Eso es!'] },
    romeras:          { minCompases: 3, textos: ['¡Arsa!', '¡Olé!', '¡Viva Cádiz!', '¡Eso es!'] },
    mirabras:         { minCompases: 3, textos: ['¡Arsa!', '¡Olé!', '¡Eso es!'] },
    caracoles:        { minCompases: 4, textos: ['¡Olé!', '¡Eso es!', '¡Viva Madrid!'] },
    bamberas:         { minCompases: 4, textos: ['¡Olé!', '¡Eso es!', '¡Así se canta!'] },
    alborea:          { minCompases: 4, textos: ['¡Olé!', '¡Viva los novios!', '¡Eso es!'] },
    liviana:          { minCompases: 6, textos: ['¡Olé!', '¡Así se canta!'] },
    cabales:          { minCompases: 6, textos: ['¡Olé!', '¡Así se canta!'] },
    vidalita:         { minCompases: 8, textos: ['¡Olé!', '¡Eso es!'] },
    zambra:           { minCompases: 4, textos: ['¡Olé!', '¡Arsa!', '¡Eso es!'] },
  };
  Object.keys(JALEOS_PALO).forEach(p => { FlamencoMarcajes.info[p].jaleos = JALEOS_PALO[p]; });

  /*
   * crearJaleador(): devuelve una función que el motor llama en cada paso.
   *   const jalear = FlamencoMarcajes.crearJaleador();
   *   const texto = jalear(palo, marcaje, paso, numeroDeCompas);  // paso = índice dentro del compás
   *   if (texto) FlamencoSonidos.play('jaleo', tiempo, { texto });
   * Respeta los pasos y la probabilidad del marcaje y la separación mínima del palo,
   * así los jaleos salen de vez en cuando y en su sitio. jalear.reiniciar() al cambiar de marcaje.
   */
  function crearJaleador() {
    let ultimo = -Infinity, ultimoTexto = null;
    function jalear(palo, m, paso, compas) {
      if (!m || !m.jaleos || !m.jaleos.pasos.includes(paso)) return null;
      const cfg = JALEOS_PALO[palo] || { minCompases: 4, textos: ['¡Olé!'] };
      if (compas < 2) return null;                       // nunca en los dos primeros compases
      if (compas - ultimo < cfg.minCompases) return null;
      if (Math.random() >= m.jaleos.probabilidad) return null;
      ultimo = compas;
      // al azar entre los del palo, sin repetir el anterior
      const resto = cfg.textos.length > 1 ? cfg.textos.filter(t => t !== ultimoTexto) : cfg.textos;
      ultimoTexto = resto[Math.floor(Math.random() * resto.length)];
      return ultimoTexto;
    }
    jalear.reiniciar = () => { ultimo = -Infinity; };
    return jalear;
  }
  Object.defineProperty(FlamencoMarcajes, 'crearJaleador', { enumerable: false, value: crearJaleador });

  // ---------- Marcajes complejos (22-dic, pedido de Lito): 4 más en cada palo que tenía 4 o menos ----------
  // Aquí solo van los golpes; nombres, descripciones y traducciones están en musica-comun/v1/metronomo/complejos.js.
  // Los palos que comparten compás eligen cada uno los suyos de la misma tanda.
  const escoge = (tanda, ...claves) => claves.map(c => [c, tanda[c]]);
  // Alegrías y familia (se cuenta 1…12)
  const CX_ALEGRIAS = {
    cruzado:   { palmaClara: '.x .x X. .x .x X. .x X. .x X. .x X.', palmaSorda: 'o. o. .o o. o. .o o. .o o. .o o. .o' },
    relleno:   { cajonBajo: '.. .. X. .. .. .. .. x. .. X. .. X.', cajonAgudo: 'oo oo .o oo oo Xo oo .o oo .o oo .o', palmaSorda: '.. .. x. .. .. x. .. x. .. x. .. x.' },
    remate:    { palmaClara: '.. .. X. xx xx X. xx X. xx X. .. ..', palmaSorda: 'oo oo .. .. .. .. .. .. .. .. .. ..', cajonBajo: '.. .. x. .. .. x. .. x. .x X. .. ..' },
    tresdos:   { palmaClara: 'X. .x .. x. .x .. x. .x .. x. .x ..', palmaSorda: 'o. o. x. o. o. x. o. x. o. x. o. x.' },
    contra:    { palmaClara: '.o .X .o .o .X .o .X .o .X .o .X .o', cajonBajo: '.. .. .. .. .. .. .. .. .. .. .. X.' },
    redoble:   { palmaClara: '.. .. X. .. .. X. .. X. .. X. xx xx', cajonAgudo: '.. .o .. .. .o .. .o .. .o .. .x xx', cajonBajo: '.. .. x. .. .. .. .. .. .. x. .. ..' },
    cambiados: { palmaClara: 'X. .. .. X. .. .. X. .. .. X. .. X.', palmaSorda: '.o o. o. .o o. o. .o o. o. .o o. .o', cajonBajo: 'x. .. .. .. .. .. x. .. .. .. .. X.' },
    completo:  { palmaClara: '.. .. X. .. .. X. .. X. .. X. .. X.', palmaSorda: '.o .o .. .o .o .. .o .. .o .. .o ..', cajonBajo: '.. .. x. .x .. .. .. .. .x x. .. X.', cajonAgudo: 'o. o. .o .. o. x. .o x. .. .o x. ..' },
    tresvoces: { nudillo: 'o. o. .. o. o. .. o. .. o. .. o. X.', palmaClara: '.. .. X. .. .. X. .. X. .. X. .. ..', cajonBajo: '.. .x .. .. .x .. .x .. .x .. .. x.' },
    dobles:    { cajonBajo: '.. .. Xo .. .. .. .. .. .. Xo .. Xo', cajonAgudo: '.. .. .. .. .. xo .. xo .. .. .. ..', palmaSorda: 'o. o. .. o. o. .. o. .. o. .. o. ..' },
  };
  // Soleá y familia, más sobrio (se cuenta 1…12)
  const CX_SOLEA = {
    cruzado:   { palmaSorda: 'x. .o X. .o o. X. .o X. .o X. .o X.', nudillo: '.o x. .o x. .o .o x. .o x. .o x. .o' },
    dobles:    { cajonBajo: '.. .. Xo .. .. .. .. .. .. Xo .. ..', cajonAgudo: '.. .. .. .. .. xo .. xo .. .. .. xo', palmaSorda: 'o. o. .. o. o. .. o. .. o. .. o. ..' },
    tresvoces: { nudillo: '.. .. .. .. .. .. x. .o x. .o x. X.', palmaSorda: 'o. o. X. o. o. X. .. x. .. x. .. x.', cajonBajo: '.. .x .. .x .. .. .. .. .x .. .. x.' },
    remate:    { palmaClara: '.. .. X. .. xx X. xx X. xx X. .. ..', nudillo: 'o. o. .. o. .. .. .. .. .. .. .. ..', cajonBajo: '.. .. x. .. .. .. .. .x .x X. .. ..' },
    tresdos:   { nudillo: 'X. .x .. x. .x .. x. .x .. x. .x ..', palmaSorda: 'o. o. x. o. o. x. o. x. o. x. o. X.' },
    relleno:   { cajonBajo: '.. .. X. .. .. .. .. .. .. X. .. x.', cajonAgudo: '.o oo .. .o oo x. oo x. oo .. oo .o', palmaSorda: '.. .. x. .. .. x. .. x. .. x. .. x.' },
    redoble:   { palmaSorda: 'o. o. X. o. o. X. o. X. o. X. .. ..', nudillo: '.. .. .. .. .. .. .. .. .. .x xx xx', cajonBajo: '.. .. X. .. .. .. .. .. .. X. .. ..' },
  };
  // Bulería y familia (se cuenta 12, 1…11)
  const CX_BULERIA = {
    cruzado:   { palmaClara: 'X. .x .x X. .x .x X. .x X. .x X. .x', palmaSorda: '.o o. o. .o o. o. .o o. .o o. .o o.' },
    relleno:   { cajonBajo: 'X. .. .. x. .. .. x. .. .. .. X. ..', cajonAgudo: '.o oo oo .o oo oo .o oo Xo oo .o oo', palmaSorda: 'x. .. .. x. .. .. x. .. x. .. x. ..' },
    remate:    { palmaClara: 'X. .. xx X. xx xx X. xx X. xx X. ..', cajonBajo: 'x. .. .. x. .. .. x. .. .x .x X. ..' },
    primero:   { palmaClara: '.. .x .x X. .x .x X. .x X. .x X. ..', palmaSorda: '.. o. o. .. o. o. .. o. .. o. .. o.', cajonBajo: '.. .x .. .. .. .. x. .. .. .. X. ..' },
    tresvoces: { nudillo: 'X. o. o. .. o. o. .. o. .. o. .. o.', palmaClara: '.. .. .. X. .. .. X. .. X. .. X. ..', cajonBajo: 'x. .. .x .. .. .x .. .x .. .x .. ..' },
    cambiados: { palmaClara: 'X. .. X. .. X. .. X. .. X. .. X. ..', palmaSorda: '.o o. .o o. .o o. .o o. .o o. .o o.', cajonBajo: 'X. .. .. .. .. .. x. .. .. .. .. ..' },
    contra:    { palmaClara: '.o .o .X .o .o .X .o .X .o .X .o .X', cajonBajo: 'X. .. .. .. .. .. .. .. .. .. .. ..' },
    redoble:   { palmaClara: 'X. .. .. X. .. .. X. .. X. .. Xx xx', cajonAgudo: '.. .. .o .. .. .o .. .o .. .. .x xx', cajonBajo: 'X. .. .. x. .. .. x. .. .. .. .. ..' },
    completo:  { palmaClara: 'X. .. .. X. .. .. X. .. X. .. X. ..', palmaSorda: '.o .o .o .o .o .o .o .o .o .o .o .o', cajonBajo: 'X. .. .x .. .. .. x. .. .. .. x. ..', cajonAgudo: '.. o. .. x. .o .. .. .o x. .. x. .o' },
    dobles:    { cajonBajo: 'Xo .. .. .. .. .. xo .. .. .. .. ..', cajonAgudo: '.. .. .. Xo .. .. .. .. xo .. Xo ..', palmaSorda: '.. o. o. .. o. o. .. o. .. o. .. o.' },
    tresdos:   { palmaClara: 'X. .x .. x. .x .. x. .x .. x. .x ..', palmaSorda: 'x. o. o. x. o. o. x. o. x. o. x. o.' },
  };
  // Seguiriya y familia: golpes en 1, 3, 5, 8 y 11
  const CX_SEGUIRIYA = {
    cruzado:   { palmaSorda: 'X. .o x. .o x. .o .o X. .o .o x. .o', nudillo: '.o o. .o o. .o o. o. .o o. o. .o o.' },
    relleno:   { cajonBajo: 'X. .. .. .. .. .. .. X. .. .. .. ..', cajonAgudo: '.o oo xo oo xo oo oo .o oo oo xo oo', palmaSorda: 'x. .. x. .. x. .. .. x. .. .. x. ..' },
    remate:    { palmaClara: 'X. .. X. .. X. .x x. X. xx xx X. ..', cajonBajo: 'X. .. .. .. .. .. .. X. .. .. X. ..' },
    tresvoces: { nudillo: 'X. .. x. .. x. .. .. X. .. .. x. ..', palmaSorda: '.. o. .. o. .. o. o. .. o. o. .. o.', cajonBajo: 'x. .. .. .x .. .. .. x. .. .x .. ..' },
    dobles:    { cajonBajo: 'Xo .. .. .. .. .. .. Xo .. .. .. ..', cajonAgudo: '.. .. xo .. xo .. .. .. .. .. xo ..', palmaSorda: '.. .. .. .. .. o. o. .. o. o. .. o.' },
    contra:    { palmaClara: '.X .o .x .o .x .o .o .X .o .o .x .o', cajonBajo: 'X. .. .. .. .. .. .. x. .. .. .. ..' },
    redoble:   { palmaClara: 'X. .. x. .. x. .. .. X. .. .. Xx xx', cajonAgudo: '.. .o .. .o .. .. .o .. .o .. .x xx', cajonBajo: 'X. .. .. .. .. .. .. X. .. .. .. ..' },
    tresdos:   { palmaClara: 'X. .x .. x. .x .. x. .x .. x. .x ..', palmaSorda: 'X. o. x. o. x. o. o. x. o. o. x. o.' },
  };
  if (global.MusicaComplejos) global.MusicaComplejos.poner(FlamencoMarcajes, {
    cantinas:         escoge(CX_ALEGRIAS, 'cruzado', 'relleno', 'remate', 'tresdos'),
    romeras:          escoge(CX_ALEGRIAS, 'contra', 'redoble', 'cambiados', 'completo'),
    mirabras:         escoge(CX_ALEGRIAS, 'cruzado', 'tresvoces', 'dobles', 'redoble'),
    caracoles:        escoge(CX_ALEGRIAS, 'dobles', 'contra', 'cambiados', 'remate'),
    canaYPolo:        escoge(CX_SOLEA, 'cruzado', 'dobles', 'tresvoces', 'remate'),
    bamberas:         escoge(CX_SOLEA, 'dobles', 'tresdos', 'relleno', 'redoble'),
    soleaPorBulerias: escoge(CX_BULERIA, 'cruzado', 'tresvoces', 'relleno', 'remate'),
    alborea:          escoge(CX_BULERIA, 'primero', 'dobles', 'completo', 'redoble'),
    jaleosExtremenos: escoge(CX_BULERIA, 'contra', 'cambiados', 'primero', 'redoble'),
    guajiras:         escoge(CX_BULERIA, 'cruzado', 'tresdos', 'cambiados', 'dobles'),
    peteneras:        escoge(CX_BULERIA, 'tresvoces', 'dobles', 'tresdos', 'remate'),
    seguiriyas:       escoge(CX_SEGUIRIYA, 'cruzado', 'tresvoces', 'relleno', 'remate'),
    liviana:          escoge(CX_SEGUIRIYA, 'dobles', 'contra', 'tresdos', 'redoble'),
    cabales:          escoge(CX_SEGUIRIYA, 'cruzado', 'dobles', 'remate', 'redoble'),
    serranas:         escoge(CX_SEGUIRIYA, 'tresvoces', 'dobles', 'relleno', 'remate'),
    // Palo seco: solo nudillos, como el martillo en el yunque
    martinete: [
      ['dobles',  { nudillo: 'Xo .. xo .. xo .. .. Xo .. .. xo ..' }],
      ['relleno', { nudillo: 'Xo oo xo oo xo oo oo Xo oo oo xo oo' }],
      ['remate',  { nudillo: 'X. .. x. .. x. .x xx X. xx xx X. ..' }],
      ['redoble', { nudillo: 'X. .. x. .. x. .. .. X. .. .. Xx xx' }],
    ],
    fandangos: [
      ['cruzado', { palmaClara: 'X. .x .x x. .x .x X. .x .x x. .x .x', palmaSorda: '.o o. o. .o o. o. .o o. o. .o o. o.' }],
      ['tresdos', { palmaClara: 'X. .x .. x. .x .. x. .x .. x. .x ..', palmaSorda: 'x. o. o. x. o. o. x. o. o. x. o. o.' }],
      ['relleno', { cajonBajo: 'X. .. .. .. .. .. X. .. .. .. .. .x', cajonAgudo: '.o oo xo xo oo xo .o oo xo xo oo x.', palmaClara: 'x. .. .. x. .. .. x. .. .. x. .. ..' }],
      ['remate',  { palmaClara: 'X. .x x. X. .x x. X. xx xx X. .. ..', cajonBajo: 'X. .. .. .. .. .. X. .. .. X. .. ..' }],
    ],
    rumba: [
      ['cruzado',   { palmaClara: '..xx ..xx ..xx ..xx', palmaSorda: 'oo.. xo.. oo.. xo..' }],
      ['cambiados', { palmaClara: 'X..x ..x. .x.. x.x.', palmaSorda: '.oo. oo.o o.oo .o.o', cajonBajo: 'X... .... x... ....' }],
      ['completo',  { cajonBajo: 'X... ..x. x... ..x.', cajonAgudo: '...o X..o ..o. X.ox', palmaClara: '..x. ..x. ..x. ..xx', palmaSorda: 'o... o... o... o...' }],
      ['redoble',   { cajonBajo: 'X... ..x. x... ....', cajonAgudo: '.... X... .... Xxxx', palmaClara: '..x. ..x. ..x. x.xx' }],
    ],
    sevillanas: [
      ['cruzado', { palmaClara: 'X. .x .x', palmaSorda: '.o o. o.' }],
      ['tresdos', { palmaClara: 'X. .x ..', palmaSorda: 'x. o. o.' }],
      ['relleno', { cajonBajo: 'X... .... ....', cajonAgudo: '..o. x.oo x.oo', palmaClara: 'x... ..o. ..o.' }],
      ['redoble', { cajonBajo: 'X... .... ....', cajonAgudo: '.... x.x. xxxx', palmaClara: 'X... o... x...' }],
    ],
    verdiales: [
      ['cruzado',  { palmaClara: 'X. .x x.', palmaSorda: '.o o. .o' }],
      ['tresdos',  { palmaClara: 'X. .x ..', palmaSorda: 'x. o. o.' }],
      ['contra',   { palmaClara: '.x .o .X', cajonBajo: 'X. .. ..' }],
      ['completo', { cajonBajo: 'X. .. .x', cajonAgudo: '.. .o x.', palmaClara: 'x. x. x.', nudillo: '.o .o .o' }],
    ],
    tanguillos: [
      ['cruzado', { palmaClara: 'X. .x x. .x x. .x', palmaSorda: '.o o. .o o. .o o.' }],
      ['tresdos', { palmaClara: 'X. .. x. .. x. ..', cajonBajo: 'X. .. .. x. .. ..' }],
      ['relleno', { cajonBajo: 'X. .. .. x. .. .x', cajonAgudo: '.o oo xo .o oo x.', palmaClara: '.. .x .. .. .x ..' }],
      ['redoble', { cajonBajo: 'X. .. .. x. .. ..', cajonAgudo: '.. .. x. .. xx xx', palmaClara: 'X. .x .. X. .x x.' }],
    ],
    zapateado: [
      ['dobles',  { cajonBajo: 'Xo .. .. xo .. ..', cajonAgudo: '.. xo xo .. xo xo' }],
      ['contra',  { palmaClara: '.x .o .X .x .o .X', cajonBajo: 'X. .. .. .. .. ..' }],
      ['tresdos', { cajonAgudo: 'X. .. x. .. x. ..', cajonBajo: 'X. .. .. x. .. ..' }],
      ['remate',  { palmaClara: 'X. xx xx X. .. ..', cajonBajo: 'X. .. .x X. .. ..' }],
    ],
    farruca: [
      ['cruzado',   { palmaClara: 'X..x .x.. x..x .x..', palmaSorda: '.oo. o.oo .oo. o.oo' }],
      ['dobles',    { cajonBajo: 'Xo.. .... xo.. ....', cajonAgudo: '.... xo.. .... Xo..', palmaSorda: '..o. ..o. ..o. ..o.' }],
      ['contra',    { palmaClara: '..x. ..x. ..x. ..Xo', palmaSorda: '...o ...o ...o ....', cajonBajo: 'X... .... .... ....' }],
      ['tresvoces', { nudillo: 'x.o. x.o. x.o. x.o.', palmaClara: '.... ...x .... X..x', cajonBajo: 'X..x .... X... ..x.' }],
    ],
    garrotin: [
      ['cruzado',  { palmaClara: '..x. X..x ..x. X..x', palmaSorda: 'oo.o .oo. oo.o .oo.' }],
      ['relleno',  { cajonBajo: 'X... ..x. x... ....', cajonAgudo: '.ooo Xo.o .ooo Xooo', palmaSorda: '.... x... .... x...' }],
      ['remate',   { palmaClara: 'x.x. X.xx X... ....', cajonBajo: 'X... ..x. X... ....' }],
      ['completo', { cajonBajo: 'X..o ..x. x... ....', cajonAgudo: '.... X..o ..o. X.o.', palmaClara: '..x. ..x. ..x. ..xx', palmaSorda: 'o... o... o... o...' }],
    ],
    colombianas: [
      ['primero',   { palmaClara: '..x. x... ..x. x..x', palmaSorda: '.... o... o... o...', cajonBajo: '..x. .... x... ....' }],
      ['cambiados', { cajonBajo: 'X..x ..x. X..x ..x.', palmaSorda: '.oo. oo.o .oo. oo.o' }],
      ['tresvoces', { nudillo: 'x.oo x.oo x.oo x.oo', cajonBajo: 'X..x .... x..x ....', palmaClara: '.... x... .... x.x.' }],
      ['relleno',   { cajonBajo: 'X... .... x..x ....', cajonAgudo: '.oo. xooo .oo. xooo', palmaSorda: '..x. .... ..x. ....' }],
    ],
    milonga: [
      ['cruzado',   { nudillo: 'X..x ..x. X..x ..x.', palmaSorda: '.oo. oo.o .oo. oo.o' }],
      ['tresvoces', { cajonBajo: 'X... ..x. .... x...', nudillo: 'o.o. o.o. o.o. o.o.', palmaClara: '.... x... .... ..x.' }],
      ['dobles',    { cajonBajo: 'Xo.. ..xo .... ....', cajonAgudo: '.... .... .... xo..', palmaSorda: '.... o... o... ....' }],
      ['redoble',   { cajonBajo: 'X... ..x. .... x...', nudillo: '.... .... ..x. xxxx', palmaSorda: 'o... o... o... o...' }],
    ],
    mariana: [
      ['primero', { palmaSorda: '..o. x... x..o X...', nudillo: '...x .... ..x. ....', cajonBajo: '.... ..x. .... ....' }],
      ['dobles',  { cajonBajo: 'Xo.. .... xo.. ....', cajonAgudo: '.... xo.. .... Xo..', palmaSorda: '..o. ..o. ..o. ..o.' }],
      ['relleno', { cajonBajo: 'X... .... ..x. ....', cajonAgudo: '..oo xooo x..o Xooo', palmaSorda: '.... x... x... x...' }],
      ['remate',  { palmaClara: 'X.x. x.xx X... ....', cajonBajo: 'X... ..x. X... ....' }],
    ],
    tarantos: [
      ['primero', { palmaSorda: '..o. x..o x..o X...', nudillo: '...x .... ..x. ..x.', cajonBajo: '.... .... x... ....' }],
      ['cruzado', { palmaClara: '..x. x..x ..x. X...', palmaSorda: 'oo.o .oo. oo.o .ooo' }],
      ['dobles',  { cajonBajo: 'Xo.. .... xo.. ....', cajonAgudo: '.... xo.. .... Xo..', palmaSorda: '..o. ..o. ..o. ..o.' }],
      ['remate',  { palmaClara: 'X... x.xx X... ....', cajonBajo: 'X... ..xx X... ....', nudillo: 'o.o. .... .... ....' }],
    ],
    vidalita: [
      ['cruzado',   { palmaSorda: 'X..o x... x..o x...', nudillo: '.oo. .ooo .oo. .ooo' }],
      ['dobles',    { cajonBajo: 'Xo.. .... xo.. ....', palmaSorda: '.... xo.. .... xo..', nudillo: '..o. ..o. ..o. ..o.' }],
      ['tresvoces', { cajonBajo: 'X..x .... x... ....', nudillo: 'o.o. o.o. o.o. o.o.', palmaSorda: '.... x... .... x.x.' }],
      ['contra',    { palmaSorda: '..x. ..x. ..x. ..x.', nudillo: '...o ...o ...o ...o', cajonBajo: 'X... .... .... ....' }],
    ],
    zambra: [
      ['relleno',   { cajonBajo: 'X... .... X... ....', cajonAgudo: '.oox .oxo .ooo x.oo', palmaSorda: '.... x... .... x...' }],
      ['cambiados', { cajonBajo: 'X..x ..x. .... x...', cajonAgudo: '.oo. oo.o .x.. o.xo', palmaClara: 'x..x ..x. .x.. x...' }],
      ['completo',  { cajonBajo: 'X... .... X... ..x.', cajonAgudo: '...x ..x. ...x x...', palmaClara: '.... x... .... x.x.', palmaSorda: '..o. ..o. ..o. ..o.', nudillo: 'o... o... o... o...' }],
      ['redoble',   { cajonBajo: 'X... .... X... ....', cajonAgudo: '...x ..x. ...x xxxx', palmaClara: '.... x... .... x...' }],
    ],
  });

  global.FlamencoMarcajes = FlamencoMarcajes;
})(typeof window !== 'undefined' ? window : globalThis);
