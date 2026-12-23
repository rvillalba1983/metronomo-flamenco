/* Interfaz: palos, marcajes, velocidad, sonidos y visualización del compás. */
(function () {
  'use strict';
  const M = window.FlamencoMarcajes, S = window.FlamencoSonidos, Motor = window.FlamencoMotor;
  const $ = s => document.querySelector(s);
  const GUARDADO = 'metronomo-flamenco:v1';

  const INSTRUMENTOS = [
    { id: 'palmaClara', nombre: 'Palma clara', buses: ['palmaClara'] },
    { id: 'palmaSorda', nombre: 'Palma sorda', buses: ['palmaSorda'] },
    { id: 'cajonBajo', nombre: 'Cajón grave', buses: ['cajonBajo'] },
    { id: 'cajonAgudo', nombre: 'Cajón agudo', buses: ['cajonAgudo'] },
    { id: 'nudillo', nombre: 'Nudillos', buses: ['nudillo'] },
    { id: 'jaleo', nombre: 'Jaleos', buses: ['jaleo'] }
  ];
  const NOMBRE_PISTA = { nudillo: 'Nudillos', cajonBajo: 'Cajón grave', cajonAgudo: 'Cajón agudo', palmaClara: 'Palma clara', palmaSorda: 'Palma sorda' };

  const pref = Object.assign({
    palo: 'tangos', marcaje: {}, bpm: {}, humano: 0.4, vista: 'circulo',
    sonidos: { nudillo: [true, 0.9], cajon: [true, 0.85], palmaClara: [true, 0.8], palmaSorda: [true, 0.9], jaleo: [false, 0.9] }
  }, JSON.parse(localStorage.getItem(GUARDADO) || '{}'));
  // 13-dic (Lito): el retraso de la luz empieza en 0. Un valor guardado de antes (p. ej. 400 ms de una
  // prueba con Bluetooth) descuadraba la luz con la voz que cuenta: se vuelve a 0 una sola vez.
  if (!pref.retrasoLuzA0) { pref.retrasoLuz = 0; pref.retrasoLuzA0 = true; try { localStorage.setItem(GUARDADO, JSON.stringify(pref)); } catch (e) {} }
  // Antes el cajón tenía un solo volumen para grave y agudo: ahora va por separado
  if (pref.sonidos.cajon && !pref.sonidos.cajonBajo) { pref.sonidos.cajonBajo = pref.sonidos.cajon.slice(); pref.sonidos.cajonAgudo = pref.sonidos.cajon.slice(); }
  delete pref.sonidos.cajon;
  // 12-dic: la velocidad pasó a bpm estándar (rumba en blancas, tanguillos y zapateado en negra con
  // puntillo). Lo guardado antes contaba pulsos de la rejilla: se divide para que suene igual.
  if (!pref.tempoEstandar) {
    Object.keys(pref.bpm || {}).forEach(p => {
      const u = M.pulsosPorTiempo ? M.pulsosPorTiempo(p) : 1;
      if (u > 1 && pref.bpm[p]) pref.bpm[p] = Math.round(pref.bpm[p] / u);
    });
    pref.tempoEstandar = 1;
    try { localStorage.setItem(GUARDADO, JSON.stringify(pref)); } catch (e) {}
  }
  INSTRUMENTOS.forEach(i => { if (!pref.sonidos[i.id]) pref.sonidos[i.id] = [i.id !== 'jaleo', 0.85]; });
  // Última configuración de cada palo (en este navegador): sonidos y volúmenes, toque humano,
  // cuenta de entrada, modo visual y filtros. El marcaje y la velocidad ya se guardan por palo.
  const POR_PALO = ['sonidos', 'humano', 'cuentaEntrada', 'destello', 'mudo'];
  pref.porPalo = pref.porPalo || {};
  const copia = o => JSON.parse(JSON.stringify(o));
  const guardar = () => {
    try {   // (mientras arranca, «palo» aún no existe)
      const c = pref.porPalo[palo] || (pref.porPalo[palo] = {});
      POR_PALO.forEach(k => { if (pref[k] !== undefined) c[k] = copia(pref[k]); });
    } catch (e) {}
    localStorage.setItem(GUARDADO, JSON.stringify(pref));
  };
  var aplicarCuenta = () => {};

  const info = p => (M.info && M.info[p]) || { nombre: p, estado: 'listo', bpm: { min: 60, max: 200, defecto: 100 } };
  const marcajes = p => (M[p] || []).filter(m => !m.soloSecuencia);
  const todos = p => M[p] || [];
  const marcajeDe = (p, id) => (id === '__editor' && Motor.borrador) ? Motor.borrador
    : todos(p).find(m => m.id === id) || marcajes(p)[0];

  let palo = M[pref.palo] && info(pref.palo).estado === 'listo' ? pref.palo : 'tangos';

  /* ---------- Palos ---------- */
  const GRUPOS = [['principal', ''], ['mas', 'Más palos'], ['raros', 'Menos frecuentes']];
  let palosAbiertos = false;
  function botonPalo(p) {
    const i = info(p), b = document.createElement('button');
    b.type = 'button';
    b.textContent = i.nombre;
    if (i.estado !== 'listo') { b.disabled = true; b.insertAdjacentHTML('beforeend', '<small>pronto</small>'); b.title = 'En preparación'; }
    b.setAttribute('aria-pressed', p === palo);
    b.onclick = () => { palosAbiertos = false; elegirPalo(p); };
    return b;
  }
  /* Compacto: una fila con los palos principales (y el elegido si es de otro grupo)
     y un botón que despliega el resto agrupado. */
  function pintarPalos() {
    const nav = $('#palos'); nav.innerHTML = '';
    const grupoDe = p => info(p).grupo || 'principal';
    const principales = Object.keys(M).filter(p => grupoDe(p) === 'principal');
    const otros = Object.keys(M).filter(p => grupoDe(p) !== 'principal');
    const fila = document.createElement('div'); fila.className = 'grupo-palos fila-principal';
    principales.forEach(p => fila.appendChild(botonPalo(p)));
    if (grupoDe(palo) !== 'principal' && M[palo]) {
      const b = botonPalo(palo); b.classList.add('palo-extra'); fila.appendChild(b);
    }
    if (otros.length) {
      const t = document.createElement('button');
      t.type = 'button'; t.className = 'palos-mas';
      t.setAttribute('aria-expanded', palosAbiertos);
      t.setAttribute('aria-controls', 'palosResto');
      t.innerHTML = palosAbiertos ? 'Menos palos <span aria-hidden="true">▴</span>' : `+${otros.length} palos <span aria-hidden="true">▾</span>`;
      t.onclick = () => { palosAbiertos = !palosAbiertos; pintarPalos(); };
      fila.appendChild(t);
    }
    nav.appendChild(fila);
    if (!palosAbiertos || !otros.length) return;
    const resto = document.createElement('div'); resto.className = 'palos-resto'; resto.id = 'palosResto';
    GRUPOS.slice(1).forEach(([g, titulo]) => {
      const lista = otros.filter(p => grupoDe(p) === g);
      if (!lista.length) return;
      const f = document.createElement('div'); f.className = 'grupo-palos';
      f.insertAdjacentHTML('beforeend', `<span class="grupo-titulo">${titulo}</span>`);
      lista.forEach(p => f.appendChild(botonPalo(p)));
      resto.appendChild(f);
    });
    nav.appendChild(resto);
  }
  function elegirPalo(p) {
    palo = p; pref.palo = p;
    recuperarDelPalo(p);
    guardar();
    const m = marcajeDe(p, pref.marcaje[p]);
    Motor.configurar({ palo: p, marcaje: m.id, bpm: bpmDe(p) });
    pintarPalos(); pintarMarcajes(); pintarTempo(); pintarCompas(); pintarNota();
  }
  // Al volver a un palo se recupera cómo lo dejaste; si es la primera vez, sigue lo que tenías
  function recuperarDelPalo(p) {
    const c = pref.porPalo[p];
    filtroUso = (c && c.filtroUso) || ''; filtroInst = (c && c.filtroInst) || '';
    if (!c) return;
    POR_PALO.forEach(k => { if (c[k] !== undefined) pref[k] = copia(c[k]); });
    INSTRUMENTOS.forEach(i => { if (!pref.sonidos[i.id]) pref.sonidos[i.id] = [i.id !== 'jaleo', 0.85]; });
    aplicarSonidos(); pintarEstadoFilas(); pintarVisual(); aplicarCuenta(); avisoJaleos();
  }
  function guardarFiltros() {
    const c = pref.porPalo[palo] || (pref.porPalo[palo] = {});
    c.filtroUso = filtroUso; c.filtroInst = filtroInst; guardar();
  }
  function pintarNota() {
    const n = info(palo).nota, el = $('#notaPalo');
    el.textContent = n || ''; el.hidden = !n;
  }

  /* ---------- Velocidad ---------- */
  const bpmDe = p => pref.bpm[p] || info(p).bpm.defecto;
  const porTiempo = p => (M.pulsosPorTiempo ? M.pulsosPorTiempo(p) : 1);
  function pintarTempo() {
    const r = info(palo).bpm, v = Motor.estado().bpm;
    const rango = $('#bpm');
    rango.min = Math.min(40, r.min); rango.max = Math.max(r.max, Math.round(400 / porTiempo(palo))); rango.value = v;
    $('#bpmVal').textContent = Math.round(v);
    const fig = $('#bpmFigura');
    if (fig) { fig.textContent = M.figuraTiempo ? M.figuraTiempo(palo) : 'negra'; fig.title = 'Cada bpm es una ' + fig.textContent + ', como en cualquier metrónomo'; }
    pintarMarcasBpm();
  }

  // Velocidades recomendadas del palo, como marquitas encima de la barra (se tocan para ir a ellas)
  const r5 = x => Math.round(x / 5) * 5;
  function recomendadas(p) {
    const b = info(p).bpm;
    const l = [
      { n: 'Despacio', v: b.min, t: 'Lo más lento que tiene sentido en este palo' },
      { n: 'Estudio', v: r5((b.min + b.defecto) / 2), t: 'Para estudiar con calma' },
      { n: 'Normal', v: b.defecto, t: 'La velocidad habitual del palo' },
      { n: 'Rápido', v: b.max, t: 'Rápido, como en fiesta o al final del baile' },
    ];
    return l.filter((x, i) => l.findIndex(y => y.v === x.v) === i);
  }
  function pintarMarcasBpm(p) {
    p = p || Motor.estado().palo || palo;
    const caja = $('#marcasBpm'), rango = $('#bpm'); if (!caja) return;
    const min = +rango.min, max = +rango.max, actual = Math.round(Motor.estado().bpm);
    const pulgar = 16, ancho = rango.clientWidth || caja.clientWidth;
    caja.innerHTML = '';
    const filas = [];   // donde acaba la última etiqueta de cada fila, para que no se pisen
    recomendadas(p).forEach(x => {
      const pct = (x.v - min) / (max - min);
      const px = pulgar / 2 + pct * (ancho - pulgar);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'marca-bpm' + (x.v === actual ? ' activa' : '');
      b.title = `${x.t}: ${x.v} golpes/min`;
      b.innerHTML = `<span>${x.n} <b>${x.v}</b></span>`;
      b.style.left = px + 'px';
      b.onclick = () => { fijarBpm(x.v); pintarMarcasBpm(); };
      caja.appendChild(b);
      const w = b.firstChild.offsetWidth + 8;
      let izq = Math.max(0, Math.min(ancho - w, px - w / 2));
      let f = filas.findIndex(fin => fin <= izq); if (f < 0) { f = filas.length; filas.push(0); }
      filas[f] = izq + w;
      b.style.setProperty('--fila', f); b.firstChild.style.left = (izq - px) + 'px';
    });
    caja.style.setProperty('--filas', Math.max(1, filas.length));
  }
  window.addEventListener('resize', () => pintarMarcasBpm());
  function fijarBpm(v) {
    v = Math.round(Math.max(+$('#bpm').min, Math.min(+$('#bpm').max, v)));
    pref.bpm[palo] = v; guardar();
    Motor.configurar({ bpm: v }, { ya: true });
    $('#bpm').value = v; $('#bpmVal').textContent = v;
    document.querySelectorAll('.marca-bpm').forEach(b => b.classList.toggle('activa', +b.querySelector('b').textContent === v));
  }
  $('#bpm').addEventListener('input', e => fijarBpm(+e.target.value));
  document.querySelectorAll('.ajustes [data-d]').forEach(b => b.onclick = () => fijarBpm(Motor.estado().bpm + +b.dataset.d));
  // Tap: la velocidad sale de la media de los últimos golpes. Si paras más de 2 s o cambias
  // mucho de ritmo, empieza una serie nueva para no mezclar el tempo viejo con el nuevo.
  let ultimoTap = 0, intervalos = [];
  function tap() {
    const ahora = performance.now(), d = ahora - ultimoTap;
    ultimoTap = ahora;
    const media = intervalos.length ? intervalos.reduce((a, b) => a + b, 0) / intervalos.length : 0;
    if (d > 2000 || d < 140 || (media && Math.abs(d - media) / media > 0.2)) intervalos = d > 2000 || d < 140 ? [] : [d];
    else intervalos.push(d);
    if (intervalos.length > 6) intervalos.shift();
    const b = $('#tap');
    b.classList.add('golpe'); setTimeout(() => b.classList.remove('golpe'), 90);
    if (intervalos.length >= 2) {
      const m = intervalos.reduce((a, x) => a + x, 0) / intervalos.length;
      fijarBpm(60000 / m);
      b.innerHTML = '<b>' + Math.round(60000 / m) + '</b><small>bpm · sigue</small>';
    } else b.innerHTML = '<b>Tap…</b><small>otra vez</small>';
    clearTimeout(tap.fin); tap.fin = setTimeout(() => { b.innerHTML = '<b>Tap</b><small>toca al ritmo</small>'; }, 2200);
  }
  $('#tap').addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
  // Con teclado (Tab hasta el botón y Enter) también vale; la tecla T marca el tap desde cualquier sitio.
  $('#tap').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); tap(); } });

  /* ---------- Marcajes ---------- */
  const USOS = [['', 'Todos'], ['estudio', 'Estudio'], ['cante', 'Cante'], ['baile', 'Baile']];
  let filtroUso = '';
  // Por instrumento: solo palmas, solo cajón, solo nudillos o mezcla (según qué pistas suenan)
  const INSTRS = [['', 'Cualquier instrumento'], ['palmas', 'Solo palmas'], ['cajon', 'Solo cajón'], ['nudillos', 'Solo nudillos']];
  let filtroInst = '';
  const tipoDe = m => {
    const k = Object.keys(m.pistas || {}).filter(x => (m.pistas[x] || []).some(v => v > 0));
    if (k.length && k.every(x => x.startsWith('palma'))) return 'palmas';
    if (k.length && k.every(x => x.startsWith('cajon'))) return 'cajon';
    if (k.length && k.every(x => x === 'nudillo')) return 'nudillos';
    return 'mezcla';
  };
  const pasaFiltro = m => (!filtroUso || m.uso === filtroUso) && (!filtroInst || tipoDe(m) === filtroInst);
  function pintarFiltro() {
    const caja = $('#filtroUso'); if (!caja) return;
    caja.innerHTML = '';
    const lista = marcajes(palo);
    if (!lista.some(m => m.uso === filtroUso)) filtroUso = '';
    if (!lista.some(m => tipoDe(m) === filtroInst)) filtroInst = '';
    const chip = (texto, n, activo, al) => {
      const b = document.createElement('button');
      b.textContent = `${texto} (${n})`;
      b.setAttribute('aria-pressed', activo);
      b.onclick = al;
      caja.appendChild(b);
    };
    const deInst = lista.filter(m => !filtroInst || tipoDe(m) === filtroInst);
    USOS.forEach(([u, texto]) => {
      const n = u ? deInst.filter(m => m.uso === u).length : deInst.length;
      if (!n && u !== filtroUso) return;
      chip(texto, n, u === filtroUso, () => { filtroUso = u; guardarFiltros(); pintarMarcajes(); });
    });
    const sep = document.createElement('span'); sep.className = 'filtro-sep'; sep.setAttribute('aria-hidden', 'true'); caja.appendChild(sep);
    const deUso = lista.filter(m => !filtroUso || m.uso === filtroUso);
    INSTRS.forEach(([t, texto]) => {
      const n = t ? deUso.filter(m => tipoDe(m) === t).length : deUso.length;
      if (!n && t !== filtroInst) return;
      chip(texto, n, t === filtroInst, () => { filtroInst = t; guardarFiltros(); pintarMarcajes(); });
    });
  }
  // De quién es un marcaje propio: tuyo (navegador o web), del autor de la web o de otra persona
  function etiquetaPropio(m) {
    const P = window.MarcajesPropios;
    if (m.origen !== 'web') return 'tuyo';
    if (P && P.esMio(m)) return 'tuyo · web';
    if (m.oficial) return 'de la web';
    const n = (m.autorNombre || 'alguien').split(' ')[0];
    return 'de ' + n.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  }
  function pintarMarcajes() {
    pintarFiltro();
    const caja = $('#marcajes'); caja.innerHTML = '';
    const actual = Motor.estado().marcaje;
    // De menor a mayor nivel (los propios, sin nivel, al final); a igual nivel, el orden de siempre
    marcajes(palo).filter(pasaFiltro).sort((a, b) => (a.nivel || 9) - (b.nivel || 9)).forEach(m => {
      const b = document.createElement('button');
      b.className = 'marcaje'; b.setAttribute('aria-pressed', m.id === actual);
      b.innerHTML = `<div class="etiquetas"><span class="etq ${m.uso}">${m.uso}</span><span class="etq">nivel ${m.nivel}</span>${m.propio ? `<span class="etq propio">${etiquetaPropio(m)}</span>` : ''}</div>
        <h3></h3><p></p>${m.propio ? '<span class="editar-marcaje" role="button" tabindex="0">Editar</span>' : ''}`;
      const ed = b.querySelector('.editar-marcaje');
      if (ed) {
        const abrir = e => { e.stopPropagation(); e.preventDefault(); if (window.EditorMarcajes) window.EditorMarcajes.abrir(m.id); };
        ed.addEventListener('click', abrir);
        ed.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') abrir(e); });
      }
      b.querySelector('h3').textContent = m.nombre;
      b.querySelector('p').textContent = m.descripcion || '';
      b.onclick = () => {
        pref.marcaje[palo] = m.id; guardar();
        Motor.configurar({ marcaje: m.id });
        if (!Motor.estado().sonando) pintarCompas();
        caja.querySelectorAll('.marcaje').forEach(x => x.setAttribute('aria-pressed', x === b));
      };
      caja.appendChild(b);
    });
  }

  // Para el editor de marcajes y los marcajes propios
  window.FlamencoApp = {
    palo: () => palo,
    refrescar() { pintarMarcajes(); if (!Motor.estado().sonando) pintarCompas(); },
    repintarCompas: () => pintarCompas(),
    elegirMarcaje(p, id) {
      if (p !== palo) elegirPalo(p);
      pref.marcaje[p] = id; guardar();
      Motor.configurar({ palo: p, marcaje: id });
      pintarMarcajes(); if (!Motor.estado().sonando) pintarCompas();
    },
    volverAlMarcaje() { Motor.configurar({ palo, marcaje: marcajeDe(palo, pref.marcaje[palo]).id }); if (!Motor.estado().sonando) pintarCompas(); },
  };
  window.addEventListener('flamenco:marcajes', () => window.FlamencoApp.refrescar());

  /* ---------- Compás visual ---------- */
  let celdasPorPaso = [], pulsosEl = [], pintado = '', circulo = null, escenario = null;
  // Vista del compás: en círculo (la de serie, 13-dic), en fila o en escenario (14-dic)
  function pintarVista() {
    const v = pref.vista === 'fila' || pref.vista === 'escenario' ? pref.vista : 'circulo';
    $('#compas').classList.toggle('en-circulo', v === 'circulo');
    $('#compas').classList.toggle('en-escenario', v === 'escenario');
    document.querySelectorAll('#vistaSel button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === v)));
  }
  document.querySelectorAll('#vistaSel button').forEach(b => b.addEventListener('click', () => {
    pref.vista = b.dataset.vista; guardar(); pintarVista();
  }));
  pintarVista();
  function pintarCompas(paso) {
    const e = Motor.estado();
    if (!paso) avisoJaleos();
    if (paso && paso.marcaje) { e.palo = paso.palo; e.marcaje = paso.marcaje; }
    const m = marcajeDe(e.palo, e.marcaje);
    if (!m) return;
    pintado = e.palo + '/' + m.id;
    // Los números van en la misma rejilla que los cuadrados y los golpes: cada ventanita
    // ocupa las columnas de su tiempo, así queda siempre justo encima, en cualquier pantalla.
    const pul = $('#pulsos'), cont = $('.contador'); pul.innerHTML = '';
    const acentos = m.acentos || [1];
    pul.classList.toggle('muchos', m.pulsosPorCompas > 6);
    pulsosEl = [];
    for (let i = 1; i <= m.pulsosPorCompas; i++) {
      const d = document.createElement('div');
      const n = m.etiquetas ? m.etiquetas[i - 1] : i;
      d.className = 'pulso' + (acentos.includes(n) ? ' fuerte' : '');
      // Fuerza real del golpe en ese número: así la luz dice lo mismo que el sonido
      let f = 0;
      for (const k in m.pistas) f = Math.max(f, m.pistas[k][(i - 1) * m.subdivision] || 0);
      d.dataset.f = f >= 0.95 ? 'fuerte' : f >= 0.5 ? 'medio' : f > 0 ? 'suave' : 'silencio';
      d.title = f > 0 ? `Suena ${d.dataset.f}` : 'En silencio';
      d.textContent = n; pul.appendChild(d); pulsosEl.push(d);
    }
    const rej = $('#rejilla'); rej.innerHTML = '';
    const total = m.pulsosPorCompas * m.subdivision;
    const filaNum = document.createElement('div'); filaNum.className = 'pista numeros';
    filaNum.append(cont, pul);
    pul.classList.add('celdas');
    pul.style.gridTemplateColumns = `repeat(${total},minmax(var(--col-min,10px),1fr))`;
    pulsosEl.forEach(d => { d.style.gridColumn = `span ${m.subdivision}`; });
    rej.appendChild(filaNum);
    celdasPorPaso = Array.from({ length: total }, () => []);
    // Fila de cuadrados: un cuadrado por cada parte del tiempo, con el número del tiempo
    // en la primera y «y» a mitad, para ver en qué parte de cada tiempo cae cada golpe.
    const sub = m.subdivision, etiquetaParte = k => {
      if (sub === 2) return 'y';
      if (sub === 4) return k === 2 ? 'y' : '·';
      return '·';
    };
    const cuenta = document.createElement('div'); cuenta.className = 'pista cuenta';
    cuenta.innerHTML = `<span>Tiempo</span><div class="celdas" style="grid-template-columns:repeat(${total},minmax(var(--col-min,10px),1fr))"></div>`;
    const cc = cuenta.querySelector('.celdas');
    for (let i = 0; i < total; i++) {
      const c = document.createElement('div'), k = i % sub, t = Math.floor(i / sub);
      const n = m.etiquetas ? m.etiquetas[t] : t + 1;
      c.className = 'celda cuadro' + (k === 0 ? ' t' : '') + (k === 0 && acentos.includes(n) ? ' fuerte' : '');
      c.textContent = k === 0 ? n : etiquetaParte(k);
      cc.appendChild(c); celdasPorPaso[i].push(c);
    }
    rej.appendChild(cuenta);
    Object.keys(m.pistas).forEach(inst => {
      const fila = document.createElement('div'); fila.className = 'pista';
      fila.dataset.inst = inst;
      fila.classList.toggle('mudo', !!(pref.sonidos[inst] && !pref.sonidos[inst][0]));
      fila.innerHTML = `<button type="button" class="inst" data-inst="${inst}" aria-haspopup="dialog" title="Volumen y qué suena">${NOMBRE_PISTA[inst] || inst}<small></small></button><div class="celdas" style="grid-template-columns:repeat(${total},minmax(var(--col-min,10px),1fr))"></div>`;
      const cel = fila.querySelector('.celdas');
      m.pistas[inst].forEach((v, i) => {
        const c = document.createElement('div');
        c.className = 'celda' + (i % m.subdivision === 0 ? ' t' : '');
        if (v > 0) { c.dataset.v = v; c.style.setProperty('--v', v); }
        cel.appendChild(c); celdasPorPaso[i].push(c);
      });
      rej.appendChild(fila);
    });
    const caja = $('#circulo');
    if (caja && window.CompasCirculo) {
      circulo = window.CompasCirculo.crear(m, { pulsos: pulsosEl, nombres: NOMBRE_PISTA, compas: $('#nCompas').textContent });
      caja.replaceChildren(circulo.el);
    }
    const esc = $('#escenario');
    if (esc && window.CompasEscenario) {
      escenario = window.CompasEscenario.crear(m, { pulsos: pulsosEl, nombres: NOMBRE_PISTA, compas: $('#nCompas').textContent });
      esc.replaceChildren(escenario.el);
    }
    pintarEstadoFilas();
  }
  let ultimoPaso = null, ultimoPulso = null, ultimoCompas = null;

  /* ---------- Modo visual (opcional): en cada acento se ilumina el fondo y sale grande su número ---------- */
  const destelloEl = document.querySelector('#compas .destello'), numEl = document.querySelector('#compas .destello-num');
  const casilla = $('#destello'), casillaMudo = $('#mudo');
  const pocoMovimiento = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  function aplicarMudo() {
    const mudo = !!(pref.destello && pref.mudo);
    if (Motor.ctx && window.FlamencoSonidos.setVolumenGeneral) window.FlamencoSonidos.setVolumenGeneral(mudo ? 0 : 1);
  }
  function pintarVisual() {
    casilla.setAttribute('aria-pressed', !!pref.destello); casillaMudo.setAttribute('aria-pressed', !!pref.mudo);
    casillaMudo.hidden = !pref.destello;
    aplicarMudo();
  }
  casilla.onclick = () => { pref.destello = !pref.destello; guardar(); pintarVisual(); };
  casillaMudo.onclick = () => { pref.mudo = !pref.mudo; guardar(); pintarVisual(); };
  pintarVisual();
  function destellar(d) {
    if (!destelloEl || !destelloEl.animate) return;
    const suave = pocoMovimiento && pocoMovimiento.matches;
    const pico = (d.dataset.f === 'fuerte' ? 1 : 0.65) * (suave ? 0.5 : 1);
    const est = Motor.estado();
    const dur = Math.min(600, Math.max(180, 60000 / (est.bpm * porTiempo(est.palo)) * 0.9));
    numEl.textContent = d.textContent;
    destelloEl.animate([{ opacity: pico }, { opacity: 0 }], { duration: dur, easing: 'ease-out' });
    numEl.animate(suave ? [{ opacity: 1 }, { opacity: 0 }]
      : [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.12)' }], { duration: dur * 1.3, easing: 'ease-out' });
  }
  Motor.on('paso', (x) => {
    const { paso, pulso, compas } = x;
    // El paso trae el marcaje con el que se programó: la luz y la rejilla cambian justo cuando suena
    // el nuevo (aunque el navegador se haya saltado algún fotograma)
    const e = Motor.estado();
    // Si arranca otra parte (la secuencia), el botón grande también pasa a «Parar»
    if (!$('#play').classList.contains('sonando')) { $('#play').classList.add('sonando'); $('#play').setAttribute('aria-label', 'Parar'); aplicarMudo(); }
    const clave = (x.palo || e.palo) + '/' + (x.marcaje || e.marcaje);
    if (clave !== pintado) { pintarCompas(x); pintarMarcajes(); pintarMarcasBpm(x.palo || e.palo); ultimoPaso = ultimoPulso = null; }
    if (compas !== ultimoCompas) {
      ultimoCompas = compas;
      if (Math.round(e.bpm) !== +$('#bpmVal').textContent) { $('#bpmVal').textContent = Math.round(e.bpm); $('#bpm').value = e.bpm; }
      $('#nCompas').textContent = x.entrada ? '–' : compas + 1;
      if (circulo) circulo.compas($('#nCompas').textContent);
      if (escenario) escenario.compas($('#nCompas').textContent);
    }
    if (circulo) circulo.marcar(paso, pulso);
    if (escenario) escenario.marcar(paso, pulso);
    if (ultimoPaso != null && celdasPorPaso[ultimoPaso]) celdasPorPaso[ultimoPaso].forEach(c => c.classList.remove('ahora'));
    (celdasPorPaso[paso] || []).forEach(c => c.classList.add('ahora'));
    ultimoPaso = paso;
    if (pulso !== ultimoPulso) {
      pulsosEl.forEach((d, i) => d.classList.toggle('on', i === pulso));
      if (pref.destello && pulsosEl[pulso] && pulsosEl[pulso].classList.contains('fuerte')) destellar(pulsosEl[pulso]);
      ultimoPulso = pulso;
    }
  });
  Motor.on('stop', () => {
    $('#play').classList.remove('sonando'); $('#play').setAttribute('aria-label', 'Empezar');
    pulsosEl.forEach(d => d.classList.remove('on'));
    document.querySelectorAll('.celda.ahora').forEach(c => c.classList.remove('ahora'));
    if (circulo) circulo.apagar();
    if (escenario) escenario.apagar();
    ultimoPaso = ultimoPulso = ultimoCompas = null;
  });

  /* ---------- Cuenta de entrada y retraso de la luz (auriculares Bluetooth) ---------- */
  (function () {
    const sel = $('#cuentaEntrada'), rango = $('#retrasoLuz'), val = $('#retrasoVal');
    const aplicar = () => {
      Motor.cuentaEntrada = pref.cuentaEntrada === 'mitad' ? 'mitad' : +pref.cuentaEntrada || 0;
      Motor.retrasoLuz = (+pref.retrasoLuz || 0) / 1000;
      if (sel) sel.querySelectorAll('button').forEach(b => {
        const si = b.dataset.v === String(pref.cuentaEntrada || 0);
        b.setAttribute('aria-checked', si); b.tabIndex = si ? 0 : -1;
      });
      if (rango) rango.value = +pref.retrasoLuz || 0;
      if (val) val.textContent = (+pref.retrasoLuz || 0) + ' ms';
    };
    const elegir = v => { pref.cuentaEntrada = v === 'mitad' ? 'mitad' : +v; guardar(); aplicar(); };
    if (sel) {
      const bs = [...sel.querySelectorAll('button')];
      bs.forEach(b => { b.onclick = () => elegir(b.dataset.v); });
      // Flechas: como un grupo de opciones
      sel.addEventListener('keydown', e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
        e.preventDefault(); e.stopPropagation();
        const i = bs.findIndex(b => b.getAttribute('aria-checked') === 'true'), b = bs[(i + d + bs.length) % bs.length];
        elegir(b.dataset.v); b.focus();
      });
    }
    if (rango) rango.oninput = () => { pref.retrasoLuz = +rango.value; guardar(); aplicar(); };
    aplicarCuenta = aplicar;
    aplicar();
  })();

  /* ---------- Pantalla encendida mientras suena (Wake Lock) ---------- */
  (function () {
    if (!('wakeLock' in navigator)) return;
    let cerrojo = null;
    const pedir = async () => {
      if (cerrojo || document.visibilityState !== 'visible') return;
      try { cerrojo = await navigator.wakeLock.request('screen'); cerrojo.addEventListener('release', () => { cerrojo = null; }); }
      catch (e) { cerrojo = null; }
    };
    const soltar = () => { if (cerrojo) { cerrojo.release().catch(() => {}); cerrojo = null; } };
    Motor.on('start', pedir);
    Motor.on('stop', soltar);
    // El navegador lo suelta al cambiar de pestaña: al volver, si sigue sonando, se pide otra vez
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Motor.estado().sonando) pedir(); });
  })();

  /* ---------- Botón flotante para volver al compás ---------- */
  (function () {
    const tablao = document.querySelector('.tablao'), boton = $('#irCompas');
    if (!tablao || !boton) return;
    boton.addEventListener('click', e => {
      e.preventDefault();
      tablao.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(v => boton.classList.toggle('visible', !v[v.length - 1].isIntersecting), { threshold: 0.25 }).observe(tablao);
    } else boton.classList.add('visible');
  })();

  /* ---------- Reproducción ---------- */
  async function alternar() {
    if (Motor.estado().sonando) { Motor.stop(); return; }
    await Motor.start();
    aplicarMudo();
    $('#play').classList.add('sonando'); $('#play').setAttribute('aria-label', 'Parar');
  }
  $('#play').addEventListener('click', alternar);
  document.addEventListener('keydown', e => {
    if (e.target.closest('input, select, textarea')) return;
    if (e.code === 'Space') { e.preventDefault(); alternar(); }
    if (e.code === 'KeyT' && !e.repeat) { e.preventDefault(); tap(); }
    if (e.code === 'ArrowUp' || e.code === 'ArrowRight') { e.preventDefault(); fijarBpm(Motor.estado().bpm + 1); }
    if (e.code === 'ArrowDown' || e.code === 'ArrowLeft') { e.preventDefault(); fijarBpm(Motor.estado().bpm - 1); }
  });

  /* ---------- Sonidos ---------- */
  function aplicarSonidos() {
    Motor.jaleos = !!pref.sonidos.jaleo[0];
    Motor.humano = pref.humano;
    if (!Motor.ctx) return;
    INSTRUMENTOS.forEach(i => {
      const [on, vol] = pref.sonidos[i.id];
      i.buses.forEach(b => S.setVolumen(b, on ? vol : 0));
    });
  }
  Motor.alIniciarAudio = aplicarSonidos;
  // Bajo el nombre de cada fila del compás: qué suena (serie, grabación…) o «apagado»
  function pintarEstadoFilas() {
    const E = window.ElegirSonido;
    document.querySelectorAll('.pista[data-inst]').forEach(f => {
      const inst = f.dataset.inst, on = pref.sonidos[inst] ? pref.sonidos[inst][0] : true;
      f.classList.toggle('mudo', !on);
      const sm = f.querySelector('.inst small');
      if (sm) sm.textContent = !on ? 'apagado' : E ? E.de(inst).corto : '';
    });
    // Leyenda de anillos de la vista en círculo
    document.querySelectorAll('.anillos .inst').forEach(b => {
      const inst = b.dataset.inst, on = pref.sonidos[inst] ? pref.sonidos[inst][0] : true;
      b.classList.toggle('mudo', !on);
      const sm = b.querySelector('small'); if (sm) sm.textContent = !on ? 'apagado' : '';
    });
    if (circulo) circulo.mudos(inst => pref.sonidos[inst] && !pref.sonidos[inst][0]);
    if (escenario) escenario.mudos(inst => pref.sonidos[inst] && !pref.sonidos[inst][0]);
  }
  document.addEventListener('flamenco:sonidos', () => { pintarEstadoFilas(); if (abierto) abrirAjuste(abierto.inst, abierto.ancla); });

  /* Ventanita de ajuste en el visor: al tocar el nombre de una fila (o el sello de jaleos)
     se elige si suena, su volumen y qué sonido usa. */
  let abierto = null;
  function cerrarAjuste() {
    const a = $('#ajusteSonido'); if (a) a.hidden = true;
    if (abierto && abierto.ancla) abierto.ancla.setAttribute('aria-expanded', 'false');
    abierto = null;
  }
  function abrirAjuste(inst, ancla) {
    const a = $('#ajusteSonido'), tab = $('#compas'); if (!a || !tab) return;
    const d = INSTRUMENTOS.find(i => i.id === inst); if (!d) return;
    const E = window.ElegirSonido, el = E ? E.de(inst) : null, [on, vol] = pref.sonidos[inst];
    const esJaleo = inst === 'jaleo';
    a.innerHTML = `<div class="ajuste-cab"><b></b><button type="button" class="cerrar" aria-label="Cerrar">✕</button></div>
      <label class="ajuste-fila"><input type="checkbox" class="on" ${on ? 'checked' : ''}> Suena</label>
      <label class="ajuste-fila">Volumen <input type="range" class="vol" min="0" max="1" step="0.05" value="${vol}"></label>
      ${el && !esJaleo ? '<label class="ajuste-col">Qué suena <select class="usar"></select></label><small class="ayuda"></small>' : ''}
      ${esJaleo ? '<p class="aviso-jaleos"></p>' : ''}
      <label class="ajuste-fila humano" title="Pequeñas variaciones de tiempo y fuerza, como al tocar de verdad">Toque humano <input type="range" class="hum" min="0" max="1" step="0.05" value="${pref.humano}"></label>
      <button type="button" class="enlace grabar-otro">🎙 ${esJaleo ? 'Grabar o subir jaleos' : 'Grabar o subir tu propio sonido'}</button>`;
    a.querySelector('b').textContent = d.nombre;
    const sel = a.querySelector('.usar');
    if (sel) {
      el.opciones.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); });
      sel.value = el.valor; a.querySelector('.ayuda').textContent = el.ayuda;
      sel.onchange = () => E.elegir(inst, sel.value);
    }
    if (esJaleo) textoJaleos(a.querySelector('.aviso-jaleos'), el);
    a.querySelector('.on').onchange = e => { pref.sonidos[inst][0] = e.target.checked; guardar(); aplicarSonidos(); pintarEstadoFilas(); avisoJaleos(); if (esJaleo) abrirAjuste(inst, ancla); };
    a.querySelector('.vol').oninput = e => { pref.sonidos[inst][1] = +e.target.value; guardar(); aplicarSonidos(); };
    a.querySelector('.hum').oninput = e => { pref.humano = +e.target.value; guardar(); aplicarSonidos(); };
    a.querySelector('.cerrar').onclick = cerrarAjuste;
    a.querySelector('.grabar-otro').onclick = () => { cerrarAjuste(); if (E) E.grabar(inst); };
    // Se coloca bajo lo que se ha tocado, sin salirse del visor
    a.hidden = false;
    const rt = tab.getBoundingClientRect(), rb = ancla.getBoundingClientRect();
    const ancho = Math.min(300, rt.width - 16);
    a.style.width = ancho + 'px';
    a.style.left = Math.max(8, Math.min(rb.left - rt.left, rt.width - ancho - 8)) + 'px';
    a.style.top = (rb.bottom - rt.top + 6) + 'px';
    if (abierto && abierto.ancla && abierto.ancla !== ancla) abierto.ancla.setAttribute('aria-expanded', 'false');
    ancla.setAttribute('aria-expanded', 'true');
    abierto = { inst, ancla };
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.pista .inst, .anillos .inst, #selloJaleos');
    if (b) {
      const inst = b.id === 'selloJaleos' ? 'jaleo' : b.dataset.inst;
      if (abierto && abierto.ancla === b) cerrarAjuste(); else abrirAjuste(inst, b);
      return;
    }
    if (abierto && !e.target.closest('#ajusteSonido')) cerrarAjuste();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierto) cerrarAjuste(); });

  // Texto de la ventanita de jaleos: si el marcaje los lleva, cada cuánto salen y si hay voces grabadas
  function textoJaleos(av, el) {
    const e = Motor.estado(), m = marcajeDe(e.palo, e.marcaje); if (!av || !m) return;
    av.innerHTML = '';
    if (!m.jaleos || !m.jaleos.pasos || !m.jaleos.pasos.length) {
      const otro = marcajes(e.palo).find(x => x.jaleos && x.jaleos.pasos && x.jaleos.pasos.length);
      av.append('«' + m.nombre + '» es un marcaje ' + (m.uso === 'estudio' ? 'de estudio' : 'sin jaleos') + ': no lleva jaleos. ');
      if (otro) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'enlace';
        b.textContent = 'Usar «' + otro.nombre + '», con jaleos';
        b.onclick = () => { cerrarAjuste(); window.FlamencoApp.elegirMarcaje(e.palo, otro.id); };
        av.append(b);
      } else av.append('Este palo no tiene marcajes con jaleos.');
      return;
    }
    const cfg = (info(e.palo).jaleos) || { minCompases: 4 };
    const q = 1 - Math.pow(1 - m.jaleos.probabilidad, m.jaleos.pasos.length);
    const cada = Math.round(cfg.minCompases + 1 / q - 1);
    const seg = Math.round(cada * (m.pulsosPorCompas || 4) * 60 / ((e.bpm || 120) * porTiempo(e.palo)));
    av.append('Salen de vez en cuando: uno cada ' + cada + ' compases más o menos (unos ' + seg + ' s).' +
      (el && !el.tomas ? ' Aún no hay jaleos grabados, así que no sonará ninguno.' : ''));
  }

  // Al cambiar de marcaje o de compás se actualizan los sellos
  function avisoJaleos() {
    const e = Motor.estado();
    selloJaleos(marcajeDe(e.palo, e.marcaje));
  }
  Motor.on('compas', () => avisoJaleos());

  // Sello en el visor: «Jaleos activos» si el marcaje los lleva y están encendidos;
  // apagado si están quitados; tachado si el marcaje no lleva. Al sonar uno, el sello lo grita.
  function selloJaleos(m) {
    const sp = $('#selloPalo');
    if (sp && m) {
      const pa = Motor.estado().palo, nom = info(pa).nombre || pa;
      if (sp.dataset.palo !== pa + '/' + m.pulsosPorCompas) {
        sp.dataset.palo = pa + '/' + m.pulsosPorCompas;
        $('#selloPaloNombre').textContent = nom;
        $('#selloPaloCompas').textContent = 'compás de ' + m.pulsosPorCompas;
        sp.title = 'Estás en ' + nom;
        sp.classList.remove('grita'); void sp.offsetWidth; sp.classList.add('grita');
      }
    }
    const se = $('#selloJaleos'); if (!se || !m) return;
    const lleva = !!(m.jaleos && m.jaleos.pasos && m.jaleos.pasos.length), on = !!pref.sonidos.jaleo[0];
    const estado = lleva ? (on ? 'activos' : 'apagados') : 'sin';
    if (se.dataset.estado === estado && !se.hidden) return;
    se.hidden = false; se.dataset.estado = estado;
    se.querySelector('.sello-abajo').textContent = estado === 'sin' ? 'en estudio' : estado;
    se.querySelector('.sello-arriba').textContent = estado === 'sin' ? 'Sin jaleos' : 'Jaleos';
    if (!se.classList.contains('grita')) $('#selloTexto').textContent = estado === 'sin' ? '—' : '¡Olé!';
    se.title = estado === 'activos' ? 'Este marcaje lleva jaleos y están encendidos: saldrán de vez en cuando. Toca para ajustarlos'
      : estado === 'apagados' ? 'Este marcaje lleva jaleos, pero están quitados. Toca para encenderlos'
      : 'Este marcaje es de estudio y no lleva jaleos';
  }
  let gritaT = 0;
  Motor.on('paso', (x) => {
    if (!x.jaleo) return;
    const se = $('#selloJaleos'); if (!se) return;
    $('#selloTexto').textContent = x.jaleo;
    se.classList.remove('grita'); void se.offsetWidth; se.classList.add('grita');
    clearTimeout(gritaT);
    gritaT = setTimeout(() => { se.classList.remove('grita'); $('#selloTexto').textContent = '¡Olé!'; }, 1600);
  });

  /* ---------- Inicio ---------- */
  { const c0 = pref.porPalo[palo]; if (c0) { filtroUso = c0.filtroUso || ''; filtroInst = c0.filtroInst || ''; } }
  Motor.configurar({ palo, marcaje: marcajeDe(palo, pref.marcaje[palo]).id, bpm: bpmDe(palo) });
  aplicarSonidos();
  pintarPalos(); pintarMarcajes(); pintarTempo(); pintarCompas(); avisoJaleos(); pintarNota();
})();
