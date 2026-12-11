/*
 * plantillas.js — Plantillas de secuencia por palo (window.SecuenciaPlantillas).
 * Se generan a partir de los marcajes de js/marcajes.js, así que todo palo nuevo
 * tiene plantillas de estudio sin tocar nada. Algunas, hechas a mano, para cante y baile.
 *
 * generar(FlamencoMarcajes) -> [{ id, palo, tipo: 'estudio'|'cante'|'baile', nombre, descripcion, tramos }]
 */
(function (global) {
  'use strict';

  const r5 = n => Math.round(n / 5) * 5;
  const T = (nombre, marcaje, bpm, duracion, unidad, bpmFinal) =>
    ({ nombre, marcaje, bpm: r5(bpm), bpmFinal: bpmFinal ? r5(bpmFinal) : null, duracion, unidad: unidad || 'min' });

  // Marcajes del palo, de más fácil a más difícil (los de estudio primero a igual nivel).
  function ordenados(lista) {
    const peso = { estudio: 0, cante: 1, baile: 2 };
    return lista.slice().sort((a, b) => (a.nivel - b.nivel) || ((peso[a.uso] || 0) - (peso[b.uso] || 0)));
  }
  const buscar = (lista, re) => lista.find(m => re.test(m.id + ' ' + m.nombre));

  function deUnPalo(palo, todos, info, M) {
    const lista = todos.filter(m => !m.soloSecuencia && !m.oculto);
    const silencio = todos.find(m => m.id === palo + '-silencio');
    const bpm = info.bpm || { min: 60, max: 200, defecto: 120 };
    const lento = Math.max(bpm.min, bpm.defecto * 0.7);
    const medio = (lento + bpm.defecto) / 2;
    const rapido = Math.min(bpm.max, bpm.defecto * 1.15);
    const orden = ordenados(lista);
    const base = orden.find(m => m.uso === 'estudio') || orden[0];
    const contra = buscar(lista, /contratiempo|contra\b|sordas-contra/i);
    const cierre = buscar(lista, /cierre|remate|llamada/i);
    const cante = lista.find(m => m.uso === 'cante');
    const baile = lista.find(m => m.uso === 'baile');
    const nombrePalo = info.nombre || palo;
    const out = [];
    const add = (tipo, clave, nombre, descripcion, tramos) =>
      out.push({ id: palo + ':' + clave, palo, tipo, nombre, descripcion, tramos: tramos.map(t => Object.assign({ palo }, t)) });


    // 1) Calentamiento suave
    add('estudio', 'calentar', 'Calentamiento (5 min)',
      `Para empezar: ${base.nombre.toLowerCase()} despacio y subiendo poco a poco hasta el tempo de ${nombrePalo.toLowerCase()}.`, [
        T('Despacio', base.id, lento, 2),
        T('Subiendo', base.id, lento, 2, 'min', medio),
        T('A tempo medio', base.id, medio, 1),
      ]);

    // 2) Subida progresiva larga
    add('estudio', 'subida', 'Subida progresiva (10 min)',
      'La velocidad sube sola de lento a rápido. Ideal para coger soltura sin perder el compás.', [
        T('Lento', base.id, lento, 2),
        T('Subiendo', base.id, lento, 5, 'min', bpm.defecto),
        T('A tempo', base.id, bpm.defecto, 2),
        T('Un poco más', base.id, bpm.defecto, 1, 'min', rapido),
      ]);

    // 3) Escalera de velocidad: un minuto por escalón
    const pasos = [], paso = Math.max(5, r5((bpm.defecto - lento) / 4) || 5);
    for (let v = r5(lento); v <= bpm.defecto && pasos.length < 6; v += paso) pasos.push(T(`${v} golpes`, base.id, v, 1));
    if (pasos.length >= 3) add('estudio', 'escalera', `Escalera de velocidad (${pasos.length} min)`,
      `Un minuto en cada velocidad, de ${pasos[0].bpm} a ${pasos[pasos.length - 1].bpm}, con saltos de ${paso}.`, pasos);

    // 4) Del básico al completo: recorre los marcajes del palo
    if (orden.length >= 2) {
      const ms = orden.slice(0, 5);
      add('estudio', 'marcajes', `Todos los marcajes (${ms.length * 2} min)`,
        'Dos minutos con cada marcaje del palo, del más sencillo al más completo, a tempo medio.',
        ms.map(m => T(m.nombre, m.id, medio, 2)));
    }

    // 5) Contratiempo alternado
    if (contra && contra.id !== base.id) {
      add('estudio', 'contratiempo', 'Tiempo y contratiempo (6 min)',
        'Alterna un minuto a tiempo y otro a contratiempo para notar dónde cae cada golpe.', [
          T('A tiempo', base.id, medio, 1), T('Contratiempo', contra.id, medio, 1),
          T('A tiempo', base.id, medio, 1), T('Contratiempo', contra.id, medio, 1),
          T('A tiempo', base.id, bpm.defecto, 1), T('Contratiempo', contra.id, bpm.defecto, 1),
        ]);
    }

    // 6) Cierres / llamadas: tres compases normales y uno de cierre, varias veces
    if (cierre && cierre.id !== base.id) {
      const tr = [];
      for (let i = 0; i < 6; i++) { tr.push(T('Compás', base.id, medio, 3, 'compases')); tr.push(T(cierre.nombre, cierre.id, medio, 1, 'compases')); }
      add('estudio', 'cierres', 'Trabajar cierres (24 compases)',
        `Tres compases normales y uno de ${cierre.nombre.toLowerCase()}, seis veces, para meter el cierre en su sitio.`, tr);
    }

    // 6b) N compases y remate: tocar un número fijo de compases y acabar con el cierre (la secuencia se para sola)
    if (cierre && cierre.id !== base.id) [8, 16].forEach(n => {
      add('estudio', 'remate' + n, `${n} compases y remate`,
        `${n - 1} compases y el último de ${cierre.nombre.toLowerCase()}; luego se para. Para ensayar una letra, una falseta o una escobilla de largo fijo.`,
        [T('Compás', base.id, medio, n - 1, 'compases'), T('Remate', cierre.id, medio, 1, 'compases')]);
    });

    // 6c) Compás en silencio: unos compases suenan y otros no; tú sigues y compruebas si caes en el 1
    const mudo = todos.find(m => m.soloSecuencia && /-silencio$/.test(m.id));
    if (mudo) {
      const tr = [], tanda = (suena, calla, veces) => {
        for (let k = 0; k < veces; k++) { tr.push(T('Suena', base.id, medio, suena, 'compases')); tr.push(T('En silencio', mudo.id, medio, calla, 'compases')); }
      };
      tanda(3, 1, 4); tanda(2, 2, 3); tanda(1, 3, 2);
      tr.push(T('Suena', base.id, medio, 2, 'compases'));
      add('estudio', 'silencio', 'Compás en silencio (38 compases)',
        'El metrónomo calla a ratos y tú sigues marcando: primero 1 compás de cada 4, luego 2 y al final 3. Si al volver el sonido caes en el 1, llevas el compás.', tr);
      const tr2 = [];
      for (let k = 0; k < 8; k++) { tr2.push(T('Suena', base.id, medio, 2, 'compases')); tr2.push(T('En silencio', mudo.id, medio, 2, 'compases')); }
      add('estudio', 'silencio-medio', 'Dos y dos en silencio (32 compases)',
        'Dos compases sonando y dos en silencio, ocho veces, a tempo medio.', tr2);
    }

    // 7) Resistencia
    add('estudio', 'resistencia', 'Resistencia a tempo (8 min)',
      'Mantener el compás mucho rato sin correr ni frenar: a tempo y un tramo final más vivo.', [
        T('A tempo', base.id, bpm.defecto, 6), T('Más vivo', base.id, rapido, 2),
      ]);

    // Acompañar (si hay marcajes de cante o baile)
    if (cante) add('cante', 'cante', 'Acompañar al cante (8 min)',
      'Salida tranquila, letras con marcaje de cante y un remate al final.', [
        T('Salida', base.id, medio, 8, 'compases'), T('Letra', cante.id, medio, 2),
        T('Falseta', base.id, medio, 1), T('Letra', cante.id, medio, 2),
        T('Remate', (baile || cante).id, medio, 16, 'compases', bpm.defecto),
      ]);
    if (baile) add('baile', 'baile', 'Acompañar al baile (7 min)',
      'Llamada, letra tranquila, escobilla que va subiendo y cierre rápido.', [
        T('Llamada', (cierre || baile).id, bpm.defecto, 4, 'compases'), T('Letra', (cante || base).id, medio, 2),
        T('Escobilla', baile.id, medio, 3, 'min', bpm.defecto), T('Subida y cierre', baile.id, bpm.defecto, 1, 'min', rapido),
      ]);
    // Estructura de baile por secciones con nombre (el nombre sale grande en el visor)
    if (baile && palo !== 'sevillanas') {
      const golpe = buscar(lista, /golpe/i) || baile;
      const sec = [
        T('Salida', base.id, medio, 8, 'compases'),
        T('Llamada', (cierre || baile).id, bpm.defecto, 2, 'compases'),
        T('Letra 1', (cante || base).id, medio, 12, 'compases'),
        T('Llamada', (cierre || baile).id, bpm.defecto, 2, 'compases'),
        T('Falseta', base.id, medio, 8, 'compases'),
        T('Letra 2', (cante || base).id, medio, 12, 'compases'),
      ];
      if (silencio && (palo === 'alegrias' || palo === 'cantinas' || palo === 'soleares'))
        sec.push(T('Silencio', (cante || base).id, lento, 8, 'compases'));
      sec.push(
        T('Escobilla', golpe.id, medio, 16, 'compases'),
        T('Subida de escobilla', golpe.id, medio, 8, 'compases', rapido),
        T('Llamada', (cierre || baile).id, rapido, 2, 'compases'));
      // Soleá, alegrías y sus familias cierran por bulerías; el resto, acelerando su propio palo
      const porBulerias = ['soleares', 'alegrias', 'cantinas', 'romeras', 'mirabras', 'caracoles', 'bamberas', 'soleaPorBulerias', 'guajiras'].includes(palo);
      const bul = M && M.bulerias && M.bulerias.find(m => m.id === 'bulerias-golpe');
      if (porBulerias && bul) sec.push(Object.assign(T('Bulerías de cierre', bul.id, 230, 12, 'compases'), { palo: 'bulerias' }));
      else sec.push(T('Final rápido', golpe.id, rapido, 8, 'compases'));
      const remate = porBulerias && bul ? M.bulerias.find(m => m.id === 'bulerias-cierre') : cierre;
      if (remate) sec.push(Object.assign(T('Remate', remate.id, porBulerias && bul ? 240 : rapido, 1, 'compases'), porBulerias && bul ? { palo: 'bulerias' } : {}));
      add('baile', 'estructura', 'Estructura de baile por secciones',
        'Salida, llamadas, letras, falseta' + (sec.some(t => t.nombre === 'Silencio') ? ', silencio' : '') +
        ', escobilla con subida, ' + (porBulerias && bul ? 'bulerías de cierre' : 'final rápido') + ' y remate. Cada sección sale con su nombre en el visor.', sec);
    }

    // Sevillanas completas: cuatro sevillanas, cada una con salida y tres coplas que acaban en parada
    if (palo === 'sevillanas' && silencio) {
      const sv = buscar(lista, /baile/i) || base, tr = [];
      for (let n = 1; n <= 4; n++) {
        tr.push(T(`Sevillana ${n} · salida`, sv.id, bpm.defecto, 8, 'compases'));
        for (let c = 1; c <= 3; c++) {
          tr.push(T(`Sevillana ${n} · copla ${c}`, sv.id, bpm.defecto, 17, 'compases'));
          tr.push(T(`Sevillana ${n} · parada`, silencio.id, bpm.defecto, 1, 'compases'));
        }
        if (n < 4) tr.push(T('Pausa entre sevillanas', silencio.id, bpm.defecto, 4, 'compases'));
      }
      add('baile', 'completas', 'Sevillanas completas (las cuatro)',
        'Las cuatro sevillanas seguidas: salida y tres coplas en cada una, con su parada al final de cada copla y una pausa entre sevillanas.', tr);
    }
    return out;
  }

  function generar(M) {
    if (!M) return [];
    const info = M.info || {};
    const todas = [];
    for (const palo of Object.keys(M)) {
      const lista = M[palo];
      if (!Array.isArray(lista) || !lista.length) continue;
      if (info[palo] && info[palo].estado && info[palo].estado !== 'listo') continue;
      todas.push(...deUnPalo(palo, lista, info[palo] || {}, M));
    }
    return todas;
  }

  global.SecuenciaPlantillas = { generar };
})(window);
