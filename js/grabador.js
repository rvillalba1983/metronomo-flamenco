/*
 * grabador.js — "Tus jaleos": grabar jaleos con el micrófono y usarlos en el metrónomo.
 *
 * Cada grabación se recorta (quita silencios), se normaliza y se guarda solo en este
 * navegador (IndexedDB). Al cargar la página se pasan a FlamencoSonidos.ponerGrabaciones('jaleo', ...).
 * Pinta su interfaz dentro de #jaleosPropios.
 */
(function () {
  'use strict';
  const S = window.FlamencoSonidos, M = window.FlamencoMarcajes;
  const caja = document.getElementById('jaleosPropios');
  if (!caja || !S) return;

  const MAX_SEG = 3;          // duración máxima de una toma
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
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    try {
      const buf = await ac.decodeAudioData(await blob.arrayBuffer());
      const limpio = limpiar(buf);
      if (!limpio) { aviso('No se ha oído nada. Acércate al micrófono y prueba otra vez.'); return; }
      const texto = caja.querySelector('select').value;
      await guardar({ texto, sr: limpio.sr, pcm: limpio.pcm, fecha: Date.now() });
      aviso('');
      await refrescar();
    } finally { ac.close(); }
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

  async function refrescar() {
    let lista = [];
    try { lista = await todas(); } catch (e) { aviso('Este navegador no deja guardar grabaciones.'); }
    S.ponerGrabaciones('jaleo', lista.map(j => ({ pcm: j.pcm, sr: j.sr, texto: j.texto })));
    const ul = caja.querySelector('ul');
    ul.innerHTML = '';
    if (!lista.length) {
      ul.innerHTML = '<li class="vacio">Aún no hay jaleos grabados, así que no sonará ninguno.</li>';
    }
    lista.forEach(j => {
      const li = document.createElement('li');
      const dur = (j.pcm.length / j.sr).toFixed(1);
      const palos = PALOS_DE(j.texto);
      li.innerHTML = `<button class="oir" title="Escuchar">▶</button>
        <span><b></b> <small>${dur} s${palos ? ' · ' + palos : ''}</small></span>
        <button class="quitar" title="Borrar">✕</button>`;
      li.querySelector('b').textContent = j.texto;
      li.querySelector('.oir').onclick = () => escuchar(j);
      li.querySelector('.quitar').onclick = async () => { await borrar(j.id); refrescar(); };
      ul.appendChild(li);
    });
    document.dispatchEvent(new CustomEvent('jaleos-cambiados', { detail: { total: lista.length } }));
  }

  caja.innerHTML = `
    <h3>Tus jaleos</h3>
    <p class="nota">Graba tu voz o la de un amigo: un jaleo por toma, de hasta ${MAX_SEG} segundos.
      Se recorta y se iguala el volumen solo. Las grabaciones se quedan en este navegador, no se suben a ningún sitio.
      Cada palo usa sus frases (en bulerías "¡Arsa!", en soleá "¡Olé!"…); si no tienes grabada la frase que toca, suena otra de las tuyas. Recuerda activar «Jaleos» arriba.</p>
    <div class="grabador">
      <select aria-label="Frase que vas a grabar"></select>
      <button class="grabar">● Grabar</button>
    </div>
    <p class="aviso" role="status"></p>
    <ul class="tomas"></ul>`;
  const sel = caja.querySelector('select');
  frases().forEach(t => { const o = document.createElement('option'); o.textContent = t; sel.appendChild(o); });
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

  refrescar();
})();
