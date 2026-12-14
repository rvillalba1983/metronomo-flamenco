/*
 * sonidos.js — Sonidos flamencos sintetizados con Web Audio (sin dependencias).
 *
 * Uso:
 *   const ctx = new AudioContext();
 *   FlamencoSonidos.init(ctx);                 // o init(ctx, nodoDestino)
 *   FlamencoSonidos.play('palmaClara', ctx.currentTime + 0.1, { vel: 1 });
 *
 * Nombres: 'nudillo', 'cajonBajo', 'cajonAgudo', 'palmaSorda', 'palmaClara', 'jaleo'
 *
 * Cualquier sonido puede sustituirse por una grabación real:
 *   await FlamencoSonidos.cargarMuestra('palmaClara', 'audio/palma.wav');
 *   (varias tomas: cargarMuestra('jaleo', ['ole1.mp3','ole2.mp3']) y se elige una al azar)
 *   Grabaciones hechas en el navegador: ponerGrabaciones('jaleo', [{pcm, sr, texto}])
 *
 * Jaleos: sin grabaciones no suenan (la voz del sistema solo con vozSintetica = true
 * o play('jaleo', t, {voz: true, texto}) para avisos hablados).
 *
 * Opciones de play: { vel: 0..1, humano: 0..1 (variación natural, por defecto 0.5) }
 * Volumen por instrumento: FlamencoSonidos.setVolumen('palmaClara', 0.8)
 */
(function (global) {
  'use strict';

  let ctx = null;
  let salida = null;
  let ruido = null;            // buffer de ruido blanco reutilizable
  const buses = {};            // un GainNode por instrumento
  const muestras = {};         // nombre -> [AudioBuffer]
  const volumenes = {
    nudillo: 0.9, cajonBajo: 0.85, cajonAgudo: 0.8,
    palmaSorda: 0.9, palmaClara: 0.8, jaleo: 0.9,
  };

  const NOMBRES = Object.keys(volumenes);
  // Catálogo de instrumentos (lo leen el grabador y el editor de marcajes comunes; largo = segundos de la toma)
  const CATALOGO = [
    { id: 'palmaClara', nombre: 'Palma clara', familia: 'palmas', largo: 0.18 },
    { id: 'palmaSorda', nombre: 'Palma sorda', familia: 'palmas', largo: 0.14 },
    { id: 'cajonBajo',  nombre: 'Cajón grave', familia: 'cajon',  largo: 0.3 },
    { id: 'cajonAgudo', nombre: 'Cajón agudo', familia: 'cajon',  largo: 0.2 },
    { id: 'nudillo',    nombre: 'Nudillos',    familia: 'madera', largo: 0.1 },
    { id: 'jaleo',      nombre: 'Jaleos',      familia: 'voz',    largo: 0 },
  ];

  // ---------- utilidades ----------
  function azar(amp) { return (Math.random() * 2 - 1) * amp; }

  function crearRuido() {
    const len = Math.floor(ctx.sampleRate * 1.0);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function fuenteRuido(t, dur) {
    const s = ctx.createBufferSource();
    s.buffer = ruido;
    // empezar en un punto aleatorio para que cada golpe sea distinto
    s.start(t, Math.random() * 0.8, dur + 0.05);
    return s;
  }

  function envolvente(t, pico, ataque, caida) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pico, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
    return g;
  }

  function filtro(tipo, freq, q) {
    const f = ctx.createBiquadFilter();
    f.type = tipo;
    f.frequency.value = freq;
    if (q !== undefined) f.Q.value = q;
    return f;
  }

  // ---------- síntesis de cada instrumento ----------

  // Nudillos sobre madera: golpe seco con las resonancias de la tabla. Solo percusión, sin nota
  // (13-dic, Lito): las resonancias son ruido filtrado, no senos afinados.
  function nudillo(t, vel, h, dest) {
    const modos = [[620, 0.05, 4], [1480, 0.035, 4], [2900, 0.02, 3]];
    const base = 1 + azar(0.06 * h);
    modos.forEach(([f, dec, q], i) => {
      const n = fuenteRuido(t, dec + 0.02);
      const bp = filtro('bandpass', f * base, q);
      const g = envolvente(t, vel * [5.5, 2.8, 1.2][i], 0.001, dec);
      n.connect(bp).connect(g).connect(dest);
    });
    // chasquido del contacto
    const n = fuenteRuido(t, 0.02);
    const bp = filtro('bandpass', 3200 * base, 1.2);
    const g = envolvente(t, vel * 0.5, 0.0005, 0.012);
    n.connect(bp).connect(g).connect(dest);
  }

  // Cajón, golpe grave (centro de la tapa).
  function cajonBajo(t, vel, h, dest) {
    const base = 1 + azar(0.04 * h);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(130 * base, t);
    o.frequency.exponentialRampToValueAtTime(45 * base, t + 0.3);
    const g = envolvente(t, vel * 1.0, 0.002, 0.32);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + 0.4);
    // cuerpo de madera
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(210 * base, t);
    o2.frequency.exponentialRampToValueAtTime(130 * base, t + 0.06);
    const g2 = envolvente(t, vel * 0.25, 0.001, 0.06);
    o2.connect(g2).connect(dest);
    o2.start(t); o2.stop(t + 0.1);
    // golpe de la mano
    const n = fuenteRuido(t, 0.05);
    const lp = filtro('lowpass', 900, 0.7);
    const gn = envolvente(t, vel * 0.35, 0.001, 0.035);
    n.connect(lp).connect(gn).connect(dest);
    // un poco de bordón (cuerdas internas), muy suave
    const nb = fuenteRuido(t, 0.15);
    const hp = filtro('bandpass', 2500, 0.8);
    const gb = envolvente(t + 0.004, vel * 0.06, 0.002, 0.12);
    nb.connect(hp).connect(gb).connect(dest);
  }

  // Cajón, golpe agudo (borde / esquina): chasquido con bordón.
  function cajonAgudo(t, vel, h, dest) {
    const base = 1 + azar(0.05 * h);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(360 * base, t);
    o.frequency.exponentialRampToValueAtTime(200 * base, t + 0.05);
    const g = envolvente(t, vel * 0.45, 0.001, 0.05);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + 0.1);
    const n = fuenteRuido(t, 0.25);
    const bp = filtro('bandpass', 1900 * base, 0.9);
    const gn = envolvente(t, vel * 0.9, 0.001, 0.06);
    n.connect(bp).connect(gn).connect(dest);
    // bordón: ruido agudo que vibra un poco más
    const hp = filtro('highpass', 3500);
    const gb = envolvente(t + 0.003, vel * 0.3, 0.002, 0.16);
    n.connect(hp).connect(gb).connect(dest);
  }

  // Palma clara (abierta, aguda): varias microrrafagas, como una palmada real.
  function palmaClara(t, vel, h, dest) {
    const centro = 1500 * (1 + azar(0.12 * h));
    const bp = filtro('bandpass', centro, 1.4);
    const hp = filtro('highpass', 500);
    const refuerzo = ctx.createGain();
    refuerzo.gain.value = 3.5;   // el filtro estrecho se come mucha energía
    bp.connect(hp).connect(refuerzo).connect(dest);
    const rafagas = [0, 0.007 + azar(0.002 * h), 0.015 + azar(0.003 * h)];
    rafagas.forEach((dt, i) => {
      const n = fuenteRuido(t + dt, 0.02);
      const g = envolvente(t + dt, vel * [0.6, 0.75, 1.0][i], 0.0008, 0.008);
      n.connect(g).connect(bp);
    });
    // cola
    const n = fuenteRuido(t + 0.017, 0.15);
    const g = envolvente(t + 0.017, vel * 0.8, 0.001, 0.09 + azar(0.015 * h));
    n.connect(g).connect(bp);
  }

  // Palma sorda (manos huecas): golpe grave y apagado.
  function palmaSorda(t, vel, h, dest) {
    const base = 1 + azar(0.1 * h);
    const lp = filtro('lowpass', 750 * base, 1.0);
    const bp = filtro('peaking', 380 * base, 2);
    bp.gain.value = 8;
    lp.connect(bp).connect(dest);
    const n = fuenteRuido(t, 0.08);
    const g = envolvente(t, vel * 3.0, 0.0015, 0.05);
    n.connect(g).connect(lp);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(170 * base, t);
    o.frequency.exponentialRampToValueAtTime(110 * base, t + 0.04);
    const go = envolvente(t, vel * 0.35, 0.001, 0.05);
    o.connect(go).connect(dest);
    o.start(t); o.stop(t + 0.1);
  }

  // Jaleos: voz del navegador (speechSynthesis) en español. Suena algo robótica:
  // para voces reales, cargar grabaciones con cargarMuestra('jaleo', [...]).
  const JALEOS = ['¡Olé!', '¡Eso es!', '¡Vamos!', '¡Arsa!', '¡Toma que toma!',
                  '¡Ay!', '¡Agua!', '¡Así se canta!', '¡Venga!', '¡Óle tu mare!'];
  let vozES = null;
  function buscarVoz() {
    if (!('speechSynthesis' in global)) return;
    const voces = global.speechSynthesis.getVoices();
    vozES = voces.find(v => /^es[-_]ES/i.test(v.lang)) ||
            voces.find(v => /^es/i.test(v.lang)) || null;
  }
  // Solo se usa si se pide expresamente ({voz: true}) o si API.vozSintetica es true:
  // por defecto los jaleos suenan únicamente con grabaciones reales.
  function jaleo(t, vel, h, dest, opciones) {
    if (!('speechSynthesis' in global)) return;
    if (!(opciones && opciones.voz) && !API.vozSintetica) return;
    const texto = (opciones && opciones.texto) ||
                  JALEOS[Math.floor(Math.random() * JALEOS.length)];
    const espera = Math.max(0, (t - ctx.currentTime) * 1000);
    setTimeout(() => {
      if (!vozES) buscarVoz();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'es-ES';
      if (vozES) u.voice = vozES;
      u.rate = 1.15 + azar(0.1 * h);
      u.pitch = 0.9 + Math.random() * 0.5;
      u.volume = Math.min(1, vel * volumenes.jaleo);
      global.speechSynthesis.speak(u);
    }, espera);
  }

  const SINTES = { nudillo, cajonBajo, cajonAgudo, palmaSorda, palmaClara, jaleo };

  // Sonidos de serie grabados (js/sonidos-reales.js: μ-law en base64, grabaciones CC0).
  // Suenan cuando no hay grabaciones propias; si no está el archivo, suena la síntesis.
  const deSerie = {};
  function cargarDeSerie() {
    const R = global.FlamencoSonidosReales;
    if (!R || !ctx) return;
    Object.keys(R.sonidos || {}).forEach(nombre => {
      deSerie[nombre] = R.sonidos[nombre].map(b64 => {
        const bin = atob(b64), n = bin.length;
        const b = ctx.createBuffer(1, n, R.sr);
        const d = b.getChannelData(0);
        for (let i = 0; i < n; i++) {
          const c = bin.charCodeAt(i), mag = (Math.pow(256, (c & 0x7f) / 127) - 1) / 255;
          d[i] = c & 0x80 ? -mag : mag;
        }
        return b;
      });
    });
  }

  // Grabaciones en crudo ({pcm: Float32Array, sr, texto}) que llegan antes o después de init.
  const crudas = {};
  // Grabaciones propias a volumen parejo: se sube la toma hasta que su pico llegue a 0.9
  // (como mucho x8, para no levantar el ruido de fondo). Las que ya vienen fuertes no se tocan.
  function normalizar(b) {
    let pico = 0;
    for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pico) pico = a; }
    }
    const k = pico > 0 ? Math.min(8, 0.9 / pico) : 1;
    if (k > 1.05) for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] *= k;
    }
    return b;
  }
  function convertirCrudas(nombre) {
    if (!ctx || !crudas[nombre]) return;
    muestras[nombre] = crudas[nombre].map(c => {
      const b = ctx.createBuffer(1, c.pcm.length, c.sr);
      b.copyToChannel(c.pcm, 0);
      normalizar(b);
      b.texto = c.texto;
      return b;
    });
    delete crudas[nombre];
  }
  const ultimaToma = {};
  function tocarMuestra(nombre, t, vel, dest, opciones, listaDada) {
    let lista = listaDada || muestras[nombre];
    // si hay una grabación de la frase pedida, se usa esa
    const texto = opciones && opciones.texto;
    const iguales = texto ? lista.filter(b => b.texto === texto) : [];
    if (iguales.length) lista = iguales;
    const s = ctx.createBufferSource();
    // Por defecto suena SIEMPRE la misma toma, sin variar el tono: el compás no cambia de timbre.
    // Solo se turnan las tomas si se pide (API.alternar[nombre]) o en los jaleos (frases distintas).
    const turnar = nombre === 'jaleo' || API.alternar[nombre];
    if (turnar && lista.length > 1) {
      const ultima = ultimaToma[nombre];
      const resto = lista.filter(b => b !== ultima);           // no repetir la misma dos veces seguidas
      s.buffer = resto[Math.floor(Math.random() * resto.length)];
    } else {
      s.buffer = lista[0];
    }
    ultimaToma[nombre] = s.buffer;
    const g = ctx.createGain();
    g.gain.value = vel;
    s.connect(g).connect(dest);
    s.start(t);
  }

  // ---------- API pública ----------
  const API = {
    // ajustes de la cadena de salida (se leen en init)
    potencia: { refuerzoDb: 10, codo: 0.5 },
    NOMBRES: NOMBRES.slice(),
    CATALOGO: CATALOGO.map(i => Object.assign({}, i)),
    nombreDe(id) { const i = CATALOGO.find(x => x.id === id); return i ? i.nombre : id; },
    JALEOS: JALEOS.slice(),

    init(audioCtx, destino) {
      ctx = audioCtx;
      // Cadena de salida pensada para altavoces de móvil: los golpes son muy cortos (mucho pico,
      // poca energía) y sonaban bajos. Se refuerza la señal y un recorte suave (tanh) redondea
      // solo la punta de cada golpe, que dura milisegundos: sube el volumen percibido ~10 dB,
      // nunca pasa de 1 (no satura) y apenas toca los acentos. Un compresor/limitador clásico
      // aplastaba la diferencia entre golpe fuerte y flojo, por eso no se usa.
      salida = ctx.createGain();
      salida.gain.value = 1;
      const P = API.potencia;
      const refuerzo = ctx.createGain();
      refuerzo.gain.value = Math.pow(10, P.refuerzoDb / 20) / 2;   // /2: la curva cubre de -2 a 2
      const suave = ctx.createWaveShaper();
      const curva = new Float32Array(4097);
      for (let i = 0; i < curva.length; i++) {
        const x = (i / 2048 - 1) * 2, ax = Math.abs(x), c = P.codo;
        curva[i] = ax < c ? x : Math.sign(x) * (c + (1 - c) * Math.tanh((ax - c) / (1 - c)));
      }
      suave.curve = curva;
      salida.connect(refuerzo).connect(suave).connect(destino || ctx.destination);
      ruido = crearRuido();
      NOMBRES.forEach(n => {
        buses[n] = ctx.createGain();
        buses[n].gain.value = volumenes[n];
        buses[n].connect(salida);
      });
      NOMBRES.forEach(convertirCrudas);
      cargarDeSerie();
      buscarVoz();
      if ('speechSynthesis' in global) {
        global.speechSynthesis.onvoiceschanged = buscarVoz;
      }
      return API;
    },

    play(nombre, tiempo, opciones) {
      if (!ctx) throw new Error('FlamencoSonidos: llama antes a init(audioCtx)');
      const o = opciones || {};
      const vel = Math.max(0, Math.min(1, o.vel === undefined ? 1 : o.vel));
      if (vel <= 0) return;
      const h = o.humano === undefined ? 0.5 : o.humano;
      const t = Math.max(tiempo || 0, ctx.currentTime);
      // Curva de dinámica: lo no acentuado baja mucho más que lineal (0.7 -> ~0.4, 0.4 -> ~0.1)
      // para que el acento destaque. Los jaleos no la usan.
      const curva = nombre === 'jaleo' ? 1 : API.contraste;
      const velH = Math.pow(vel, curva) * (1 + azar(0.06 * h));
      o.acento = vel >= 0.95;
      if (crudas[nombre]) convertirCrudas(nombre);
      if (muestras[nombre] && muestras[nombre].length && !o.voz) {
        tocarMuestra(nombre, t, velH, buses[nombre], o);
        return;
      }
      if (deSerie[nombre] && deSerie[nombre].length && !API.soloSintesis) {
        tocarMuestra(nombre, t, velH, buses[nombre], {}, deSerie[nombre]);
        return;
      }
      const f = SINTES[nombre];
      if (!f) throw new Error('FlamencoSonidos: sonido desconocido ' + nombre);
      f(t, velH, h, buses[nombre], o);
    },

    async cargarMuestra(nombre, urls) {
      if (!ctx) throw new Error('FlamencoSonidos: llama antes a init(audioCtx)');
      const lista = Array.isArray(urls) ? urls : [urls];
      muestras[nombre] = await Promise.all(lista.map(async u => {
        const r = await fetch(u);
        return normalizar(await ctx.decodeAudioData(await r.arrayBuffer()));
      }));
    },

    quitarMuestra(nombre) { delete muestras[nombre]; delete crudas[nombre]; },

    // Grabaciones propias: lista de {pcm: Float32Array (mono), sr, texto}. Funciona antes de init.
    ponerGrabaciones(nombre, lista) {
      delete muestras[nombre];
      if (lista && lista.length) { crudas[nombre] = lista.slice(); convertirCrudas(nombre); }
      else delete crudas[nombre];
    },
    tieneMuestras(nombre) { return !!((muestras[nombre] && muestras[nombre].length) || crudas[nombre]); },

    // Voz del sistema para jaleos cuando no hay grabaciones (suena robótica; apagada por defecto)
    vozSintetica: false,

    // true = ignorar los sonidos de serie grabados y usar la síntesis
    soloSintesis: false,
    // instrumento -> true para turnar entre sus tomas grabadas (si no, siempre la primera)
    alternar: {},
    // Escuchar el sonido de serie de un instrumento sin las grabaciones propias (lo usa «Tus sonidos»):
    // la toma k de serie grabada o, si no hay, la síntesis. Devuelve false si no se puede.
    probarDeSerie(nombre, k) {
      if (!ctx || nombre === 'jaleo') return false;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + 0.03, serie = deSerie[nombre];
      if (serie && serie.length && !API.soloSintesis) {
        tocarMuestra(nombre, t, 1, buses[nombre], {}, [serie[Math.min(k || 0, serie.length - 1)]]);
        return true;
      }
      const f = SINTES[nombre];
      if (!f) return false;
      f(t, 1, 0, buses[nombre], { acento: true });
      return true;
    },
    tieneDeSerie(nombre) {
      const R = global.FlamencoSonidosReales;
      return !!((deSerie[nombre] && deSerie[nombre].length) || (R && R.sonidos && R.sonidos[nombre] && R.sonidos[nombre].length));
    },

    // Exponente de la curva de dinámica (1 = lineal; más alto = acentos más marcados)
    contraste: 2.4,

    setVolumen(nombre, v) {
      volumenes[nombre] = v;
      if (buses[nombre]) buses[nombre].gain.setTargetAtTime(v, ctx.currentTime, 0.02);
    },
    getVolumen(nombre) { return volumenes[nombre]; },
    // GainNode de cada instrumento, para volumen y silencio desde la interfaz
    bus(nombre) { return buses[nombre]; },
    // Nodo de salida general (la voz que cuenta se conecta aquí: pasa por el volumen general y el recorte)
    destino() { return salida; },
    setVolumenGeneral(v) { if (salida) salida.gain.setTargetAtTime(v, ctx.currentTime, 0.02); },
  };

  global.FlamencoSonidos = API;
})(typeof window !== 'undefined' ? window : globalThis);
