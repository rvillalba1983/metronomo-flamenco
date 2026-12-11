/*
 * grabador.js — "Tus jaleos": grabar jaleos con el micrófono y usarlos en el metrónomo.
 *
 * Cada grabación se recorta (quita silencios) y se normaliza.
 * - Si el autor ha entrado con Google (window.JaleosNube, ver nube.js), se sube a Supabase
 *   y suena para todos los que abran la web.
 * - Si no, se guarda solo en este navegador (IndexedDB). Al entrar el autor, las de su
 *   navegador se suben solas.
 * Todas (web + navegador) se pasan a FlamencoSonidos.ponerGrabaciones('jaleo', ...).
 * Pinta su interfaz dentro de #jaleosPropios.
 */
(function () {
  'use strict';
  const S = window.FlamencoSonidos, M = window.FlamencoMarcajes, N = window.JaleosNube;
  const caja = document.getElementById('jaleosPropios');
  if (!caja || !S) return;

  const MAX_SEG = 3;          // duración máxima de una toma
  const MAX_ARCHIVO = 5;      // de un audio subido se usan como mucho 5 s (tras quitar silencios)
  const DB = 'metronomo-flamenco', ALMACEN = 'jaleos';

  // ---------- IndexedDB ----------
  function abrir() {
    return new Promise((ok, mal) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(ALMACEN, { keyPath: 'id', autoIncrement: true });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
  }
  async function tx(modo, fn) {
    const db = await abrir();
    return new Promise((ok, mal) => {
      const t = db.transaction(ALMACEN, modo);
      const res = fn(t.objectStore(ALMACEN));
      t.oncomplete = () => ok(res && res.result);
      t.onerror = () => mal(t.error);
    });
  }
  const todas = () => tx('readonly', s => s.getAll());
  const guardar = j => tx('readwrite', s => s.add(j));
  const borrar = id => tx('readwrite', s => s.delete(id));

  // ---------- Procesado: recortar silencios y normalizar ----------
  function limpiar(buffer) {
    const sr = buffer.sampleRate;
    const n = buffer.length;
    const mono = new Float32Array(n);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const d = buffer.getChannelData(c);
      for (let i = 0; i < n; i++) mono[i] += d[i] / buffer.numberOfChannels;
    }
    // energía en ventanas de 10 ms
    const v = Math.max(1, Math.floor(sr * 0.01));
    const rms = [];
    for (let i = 0; i < n; i += v) {
      let s = 0;
      for (let k = i; k < Math.min(n, i + v); k++) s += mono[k] * mono[k];
      rms.push(Math.sqrt(s / v));
    }
    const max = Math.max(...rms);
    if (max < 0.005) return null;                    // no se oye nada
    const umbral = max * 0.08;
    let a = rms.findIndex(x => x > umbral);
    let b = rms.length - 1 - [...rms].reverse().findIndex(x => x > umbral);
    const ini = Math.max(0, (a - 3) * v);             // 30 ms antes del arranque
    const fin = Math.min(n, (b + 15) * v);            // 150 ms de cola
    const out = mono.slice(ini, fin);
    let pico = 0;
    for (const x of out) pico = Math.max(pico, Math.abs(x));
    const g = 0.9 / pico;
    const fundido = Math.floor(sr * 0.06);
    for (let i = 0; i < out.length; i++) {
      let e = g;
      if (i < 64) e *= i / 64;                                  // sin chasquido al empezar
      if (i > out.length - fundido) e *= (out.length - i) / fundido;   // fundido final
      out[i] *= e;
    }
    return { pcm: out, sr };
  }

  // ---------- Grabación ----------
  let grabando = null;
  async function empezar() {
    const flujo = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false }
    });
    const trozos = [];
    const rec = new MediaRecorder(flujo);
    rec.ondataavailable = e => e.data.size && trozos.push(e.data);
    const fin = new Promise(ok => { rec.onstop = ok; });
    rec.start();
    const tope = setTimeout(parar, MAX_SEG * 1000);
    grabando = { rec, flujo, tope };
    pintarBoton();
    await fin;
    flujo.getTracks().forEach(t => t.stop());
    const blob = new Blob(trozos, { type: rec.mimeType });
    const r = await procesar(await blob.arrayBuffer(), caja.querySelector('select').value);
    if (r === 'vacio') aviso('No se ha oído nada. Acércate al micrófono y prueba otra vez.');
    await refrescar();
  }

  // Recorta, normaliza y guarda (en la web si eres el autor, si no en el navegador).
  // Devuelve 'vacio', 'web' o 'local'. Lanza error si no se puede leer el audio.
  async function procesar(datos, texto) {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    try {
      const buf = await ac.decodeAudioData(datos);
      const limpio = limpiar(buf);
      if (!limpio) return 'vacio';
      if (limpio.pcm.length > limpio.sr * MAX_ARCHIVO) {      // un jaleo, no una grabación larga
        limpio.pcm = limpio.pcm.slice(0, limpio.sr * MAX_ARCHIVO);
        const f = Math.floor(limpio.sr * 0.1);
        for (let i = 0; i < f; i++) limpio.pcm[limpio.pcm.length - 1 - i] *= i / f;
      }
      if (admin) {
        aviso('Subiendo a la web…');
        await N.subir({ texto, sr: limpio.sr, pcm: limpio.pcm });
        await cargarNube();
        aviso('Guardado en la web: ya suena para todos.');
        return 'web';
      }
      await guardar({ texto, sr: limpio.sr, pcm: limpio.pcm, fecha: Date.now() });
      return 'local';
    } finally { ac.close(); }
  }

  // Subir audios que ya tienes (notas de voz del móvil, etc.)
  async function subirArchivos(archivos) {
    const texto = caja.querySelector('select').value;
    let bien = 0; const mal = [];
    for (const f of archivos) {
      aviso(`Procesando ${f.name}…`);
      try {
        const r = await procesar(await f.arrayBuffer(), texto);
        if (r === 'vacio') mal.push(f.name + ' (no se oye nada)'); else bien++;
      } catch (e) { mal.push(f.name + ' (formato no compatible)'); }
    }
    aviso((bien ? `${bien} audio(s) añadidos como «${texto}»${admin ? ' en la web' : ' en este navegador'}.` : '') +
          (mal.length ? ' No se pudieron usar: ' + mal.join(', ') + '.' : ''));
    await refrescar();
  }
  function parar() {
    if (!grabando) return;
    clearTimeout(grabando.tope);
    if (grabando.rec.state !== 'inactive') grabando.rec.stop();
    grabando = null;
    pintarBoton();
  }

  // ---------- Escuchar una toma ----------
  let ctxEscucha = null;
  function escuchar(j) {
    ctxEscucha = ctxEscucha || new (window.AudioContext || window.webkitAudioContext)();
    const b = ctxEscucha.createBuffer(1, j.pcm.length, j.sr);
    b.copyToChannel(j.pcm, 0);
    const s = ctxEscucha.createBufferSource();
    s.buffer = b; s.connect(ctxEscucha.destination); s.start();
  }

  // ---------- Interfaz ----------
  function frases() {
    const set = new Set();
    const info = (M && M.info) || {};
    Object.keys(info).forEach(p => ((info[p].jaleos || {}).textos || []).forEach(t => set.add(t)));
    if (!set.size) ['¡Olé!', '¡Eso es!', '¡Arsa!', '¡Vamos!'].forEach(t => set.add(t));
    return [...set];
  }
  function aviso(t) { caja.querySelector('.aviso').textContent = t; }
  function pintarBoton() {
    const b = caja.querySelector('.grabar');
    b.classList.toggle('activo', !!grabando);
    b.textContent = grabando ? '■ Parar' : '● Grabar';
  }

  const PALOS_DE = t => {
    const info = (M && M.info) || {};
    return Object.keys(info).filter(p => ((info[p].jaleos || {}).textos || []).includes(t))
      .map(p => info[p].nombre).join(', ');
  };

  // ---------- Jaleos de la web ----------
  let admin = false;
  let nube = [];                 // [{id, texto, ruta, duracion, pcm, sr}]
  async function cargarNube() {
    if (!N || !N.disponible) return;
    try {
      const lista = await N.listar();
      const yaBajados = new Map(nube.map(j => [j.id, j]));
      nube = (await Promise.all(lista.map(async j => {
        if (yaBajados.has(j.id)) return yaBajados.get(j.id);
        try { return Object.assign({}, j, await N.descargar(j)); } catch (e) { console.warn(e); return null; }
      }))).filter(Boolean);
    } catch (e) { console.warn('Jaleos de la web no disponibles:', e.message || e); }
  }

  let subiendo = null;
  function subirLocales() {          // una sola subida a la vez (la sesión avisa varias veces)
    subiendo = subiendo || subirLocalesYa().finally(() => { subiendo = null; });
    return subiendo;
  }
  async function subirLocalesYa() {
    const locales = await todas().catch(() => []);
    if (!locales.length) return;
    aviso(`Subiendo ${locales.length} jaleo(s) de este navegador a la web…`);
    for (const j of locales) {
      await N.subir({ pcm: j.pcm, sr: j.sr, texto: j.texto });
      await borrar(j.id);
    }
    aviso('Tus jaleos de este navegador ya están en la web.');
    await cargarNube();
  }

  async function revisarSesion() {
    const cuenta = caja.querySelector('.cuenta');
    if (!N || !N.disponible) { cuenta.hidden = true; return; }
    const quiere = /[?&]autor\b/.test(location.search);
    const usuario = await N.sesion().catch(() => null);
    admin = usuario ? await N.esAdmin() : false;
    cuenta.hidden = !(quiere || usuario);
    const txt = cuenta.querySelector('span'), btn = cuenta.querySelector('button');
    if (!usuario) {
      txt.textContent = 'Entra con Google para que lo que grabes se guarde en la web.';
      btn.textContent = 'Entrar con Google';
      btn.onclick = () => N.entrar();
    } else {
      txt.textContent = admin
        ? 'Has entrado como autor: lo que grabes se guarda en la web y suena para todos.'
        : 'Esta cuenta no puede subir jaleos; lo que grabes se queda en este navegador.';
      btn.textContent = 'Salir';
      btn.onclick = async () => { await N.salir(); admin = false; revisarSesion(); refrescar(); };
    }
    if (admin) { try { await subirLocales(); } catch (e) { aviso('No se pudieron subir: ' + (e.message || e)); } }
  }

  function fila(j, { quitar }) {
    const li = document.createElement('li');
    const dur = (j.pcm.length / j.sr).toFixed(1);
    const palos = PALOS_DE(j.texto);
    li.innerHTML = `<button class="oir" title="Escuchar">▶</button>
      <span><b></b> <small>${dur} s${palos ? ' · ' + palos : ''}</small></span>
      ${quitar ? '<button class="quitar" title="Borrar">✕</button>' : '<span></span>'}`;
    li.querySelector('b').textContent = j.texto;
    li.querySelector('.oir').onclick = () => escuchar(j);
    if (quitar) li.querySelector('.quitar').onclick = quitar;
    return li;
  }

  async function refrescar() {
    let locales = [];
    try { locales = await todas(); } catch (e) { aviso('Este navegador no deja guardar grabaciones.'); }
    S.ponerGrabaciones('jaleo', nube.concat(locales).map(j => ({ pcm: j.pcm, sr: j.sr, texto: j.texto })));

    const ulNube = caja.querySelector('.tomas-nube'), ul = caja.querySelector('.tomas-local');
    ulNube.innerHTML = ''; ul.innerHTML = '';
    caja.querySelector('.titulo-nube').hidden = !nube.length;
    caja.querySelector('.titulo-local').hidden = !locales.length || !nube.length;
    nube.forEach(j => ulNube.appendChild(fila(j, {
      quitar: admin ? async () => {
        try { await N.borrar(j); nube = nube.filter(x => x.id !== j.id); refrescar(); }
        catch (e) { aviso('No se pudo borrar: ' + (e.message || e)); }
      } : null
    })));
    locales.forEach(j => ul.appendChild(fila(j, { quitar: async () => { await borrar(j.id); refrescar(); } })));
    if (!nube.length && !locales.length) {
      ul.innerHTML = '<li class="vacio">Aún no hay jaleos grabados, así que no sonará ninguno.</li>';
    }
    document.dispatchEvent(new CustomEvent('jaleos-cambiados', { detail: { total: nube.length + locales.length } }));
  }

  caja.innerHTML = `
    <h3>Tus jaleos</h3>
    <p class="nota">Graba tu voz o la de un amigo (un jaleo por toma, hasta ${MAX_SEG} s), o sube audios que ya tengas, por ejemplo notas de voz del móvil.
      Elige antes la frase: se aplica a lo que grabes o subas.
      Se recorta y se iguala el volumen solo.
      Cada palo usa sus frases (en bulerías "¡Arsa!", en soleá "¡Olé!"…); si no tienes grabada la frase que toca, suena otra de las tuyas. Recuerda activar «Jaleos» arriba.</p>
    <p class="cuenta" hidden><span></span> <button class="entrar"></button></p>
    <div class="grabador">
      <select aria-label="Frase que vas a grabar"></select>
      <button class="grabar">● Grabar</button>
      <label class="subir">⬆ Subir audios<input type="file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.opus,.aac,.amr,.3gp" multiple hidden></label>
    </div>
    <p class="aviso" role="status"></p>
    <h4 class="titulo-nube" hidden>En la web (suenan para todos)</h4>
    <ul class="tomas tomas-nube"></ul>
    <h4 class="titulo-local" hidden>Solo en este navegador</h4>
    <ul class="tomas tomas-local"></ul>`;
  const sel = caja.querySelector('select');
  frases().forEach(t => { const o = document.createElement('option'); o.textContent = t; sel.appendChild(o); });
  const entrada = caja.querySelector('.subir input');
  entrada.onchange = () => {
    const lista = [...entrada.files];
    entrada.value = '';
    if (lista.length) subirArchivos(lista).catch(e => aviso('Error al subir: ' + (e.message || e)));
  };
  caja.querySelector('.grabar').onclick = () => {
    if (grabando) return parar();
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      aviso('Este navegador no permite grabar desde la página.');
      return;
    }
    empezar().catch(e => {
      grabando = null; pintarBoton();
      aviso(e && e.name === 'NotAllowedError'
        ? 'Hace falta dar permiso al micrófono para grabar.'
        : 'No se ha podido grabar: ' + (e && e.message || e));
    });
  };

  refrescar()
    .then(cargarNube).then(refrescar)
    .then(revisarSesion).then(refrescar);
  if (N) N.alCambiarSesion(() => revisarSesion().then(refrescar));
})();
