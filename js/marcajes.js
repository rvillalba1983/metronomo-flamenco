/*
 * marcajes.js — Patrones rítmicos por palo para el metrónomo flamenco.
 *
 * window.FlamencoMarcajes[palo] = [ marcaje, ... ]
 *   marcaje = {
 *     id, nombre, nivel (1 básico .. 3 avanzado), uso ('estudio'|'cante'|'baile'),
 *     descripcion, pulsosPorCompas, subdivision,
 *     pistas: { instrumento: [vel 0..1, ...] },   // longitud = pulsosPorCompas * subdivision
 *     acentos: [n.º de pulso, ...],                // pulsos acentuados (1 = primero), para dibujar la rueda
 *     jaleos: { pasos: [i, ...], probabilidad }    // opcional: en qué pasos PUEDE caer un jaleo y con qué probabilidad
 *                                                  // (solo marcajes de cante y baile; los de estudio no llevan)
 *   }
 *
 * Metadatos de cada palo (no enumerables, no salen en Object.keys):
 *   FlamencoMarcajes.info[palo] = { nombre, estado: 'listo'|'borrador', bpm: {min, max, defecto}, cuenta, nota }
 *   bpm = pulsos por minuto (en tangos, negras; en palos de 12, cada tiempo de los 12).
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
  const tientos = [
    {
      id: 'tientos-basico', nombre: 'Tientos, palmas sordas', nivel: 1, uso: 'estudio',
      descripcion: 'El tango lento y arrastrado: cada tiempo en tresillo, con el 1 alargado.',
      acentos: [1, 4],
      pistas: {
        palmaSorda: 'x.o x.o x.o X.o',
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
  // Cuenta 1 2 3 4 5 6 7 8 9 10 11 12, cada tiempo = "tiempo y".
  const D = (palo, defs) => defs.map(d => marcaje(palo, Object.assign(
    { pulsosPorCompas: 12, subdivision: 2 }, d)));

  //                  1 . 2 . 3 . 4 . 5 . 6 . 7 . 8 . 9 . 10. 11. 12.
  const ACENTOS_SOLEA = '..o.X...o.X...X...X...X.'; // 3 6 8 10 12
  const TODOS_SOLEA   = 'o.o.X.o.o.X.o.X.o.X.o.X.';

  const soleares = D('soleares', [
    {
      id: 'solea-cuenta', nombre: 'Soleá, los 12 tiempos', nivel: 1, uso: 'estudio',
      descripcion: 'Palma en los 12 tiempos con acentos en 3, 6, 8, 10 y 12.',
      acentos: [3, 6, 8, 10, 12],
      pistas: { palmaClara: TODOS_SOLEA },
    },
    {
      id: 'solea-acentos', nombre: 'Soleá, solo acentos', nivel: 2, uso: 'cante',
      descripcion: 'Palmas sordas solo en los acentos y nudillo en el 12.',
      acentos: [3, 6, 8, 10, 12],
      pistas: {
        palmaSorda: '....x.....x...x...x.....',
        nudillo:    '......................X.',
      },
      jaleos: { pasos: [22], probabilidad: 0.08 },
    },
  ]);

  const alegrias = D('alegrias', [
    {
      id: 'alegrias-cuenta', nombre: 'Alegrías, los 12 tiempos', nivel: 1, uso: 'estudio',
      descripcion: 'Mismo compás que la soleá pero más vivo: palma en todos los tiempos, acentos en 3, 6, 8, 10 y 12.',
      acentos: [3, 6, 8, 10, 12],
      pistas: { palmaClara: TODOS_SOLEA },
    },
    {
      id: 'alegrias-baile', nombre: 'Alegrías para el baile', nivel: 3, uso: 'baile',
      descripcion: 'Palmas claras en los acentos, sordas a contratiempo y cajón grave en el 12.',
      acentos: [3, 6, 8, 10, 12],
      pistas: {
        palmaClara: ACENTOS_SOLEA,
        palmaSorda: '.o.o.o.o.o.o.o.o.o.o.o.o',
        cajonBajo:  '..........x...........X.',
        cajonAgudo: '....x.......x...x...x...',
      },
      jaleos: { pasos: [22], probabilidad: 0.12 },
    },
  ]);

  const bulerias = D('bulerias', [
    {
      id: 'bulerias-cuenta', nombre: 'Bulerías, los 12 tiempos', nivel: 1, uso: 'estudio',
      descripcion: 'Bulería de 12 con acentos en 3, 6, 8, 10 y 12 (se suele empezar a contar en el 12).',
      acentos: [3, 6, 8, 10, 12],
      pistas: { palmaClara: TODOS_SOLEA },
    },
    {
      id: 'bulerias-palmas', nombre: 'Bulerías, palmas a contratiempo', nivel: 2, uso: 'baile',
      descripcion: 'Palma clara en los acentos y en sus contratiempos, sorda en el resto. Con algún jaleo suelto.',
      acentos: [3, 6, 8, 10, 12],
      pistas: {
        palmaClara: '..o.X.....X...X...X...X.',
        palmaSorda: 'o.....o.o...o...o...o...',
        cajonBajo:  '......................X.',
      },
      jaleos: { pasos: [22], probabilidad: 0.15 },
    },
  ]);

  //                    1 . 2 . 3 . 4 . 5 . 6 . 7 . 8 . 9 . 10. 11. 12.
  const seguiriyas = D('seguiriyas', [
    {
      id: 'seguiriya-cinco', nombre: 'Seguiriya, los cinco golpes', nivel: 1, uso: 'estudio',
      descripcion: 'Cinco golpes desiguales (corto, corto, largo, largo, corto): acentos en 1, 3, 5, 8 y 11.',
      acentos: [1, 3, 5, 8, 11],
      pistas: {
        palmaClara: 'X...x...x.....x.....x...',
      },
    },
    {
      id: 'seguiriya-cante', nombre: 'Seguiriya para el cante', nivel: 2, uso: 'cante',
      descripcion: 'Palmas sordas en los cinco golpes y nudillo en el primero. Muy sobria.',
      acentos: [1, 3, 5, 8, 11],
      pistas: {
        palmaSorda: 'x...o...o.....x.....o...',
        nudillo:    'x.......................',
      },
      jaleos: { pasos: [0], probabilidad: 0.06 },
    },
  ]);

  const fandangos = D('fandangos', [
    {
      id: 'fandangos-huelva', nombre: 'Fandango de Huelva', nivel: 1, uso: 'estudio',
      descripcion: 'Aire ternario: palma en todos los tiempos con acentos en 3, 6, 8, 10 y 12.',
      acentos: [3, 6, 8, 10, 12],
      pistas: {
        palmaClara: TODOS_SOLEA,
        nudillo:    'x.....x.....x.....x.....',
      },
      jaleos: { pasos: [22], probabilidad: 0.10 },
    },
  ]);

  const FlamencoMarcajes = { tangos, tientos, soleares, alegrias, bulerias, seguiriyas, fandangos };

  Object.defineProperty(FlamencoMarcajes, 'info', {
    enumerable: false,
    value: {
      tangos:     { nombre: 'Tangos',     estado: 'listo',    cuenta: 4,  bpm: { min: 80,  max: 180, defecto: 120 } },
      tientos:    { nombre: 'Tientos',    estado: 'borrador', cuenta: 4,  bpm: { min: 50,  max: 100, defecto: 70 } },
      soleares:   { nombre: 'Soleá',      estado: 'borrador', cuenta: 12, bpm: { min: 90,  max: 200, defecto: 140 } },
      alegrias:   { nombre: 'Alegrías',   estado: 'borrador', cuenta: 12, bpm: { min: 140, max: 240, defecto: 180 } },
      bulerias:   { nombre: 'Bulerías',   estado: 'borrador', cuenta: 12, bpm: { min: 180, max: 300, defecto: 220 } },
      seguiriyas: { nombre: 'Seguiriya',  estado: 'borrador', cuenta: 12, bpm: { min: 90,  max: 200, defecto: 130 },
                    nota: 'Escrita en 12 corcheas iguales; en la práctica los golpes largos se estiran un poco.' },
      fandangos:  { nombre: 'Fandangos',  estado: 'borrador', cuenta: 12, bpm: { min: 120, max: 220, defecto: 160 } },
    },
  });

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
    let ultimo = -Infinity;
    function jalear(palo, m, paso, compas) {
      if (!m || !m.jaleos || !m.jaleos.pasos.includes(paso)) return null;
      const cfg = JALEOS_PALO[palo] || { minCompases: 4, textos: ['¡Olé!'] };
      if (compas < 2) return null;                       // nunca en los dos primeros compases
      if (compas - ultimo < cfg.minCompases) return null;
      if (Math.random() >= m.jaleos.probabilidad) return null;
      ultimo = compas;
      return cfg.textos[Math.floor(Math.random() * cfg.textos.length)];
    }
    jalear.reiniciar = () => { ultimo = -Infinity; };
    return jalear;
  }
  Object.defineProperty(FlamencoMarcajes, 'crearJaleador', { enumerable: false, value: crearJaleador });

  global.FlamencoMarcajes = FlamencoMarcajes;
})(typeof window !== 'undefined' ? window : globalThis);
