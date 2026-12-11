/*
 * nube.js — Jaleos guardados en Supabase (proyecto compartido con Siguiente Capítulo).
 *
 * window.JaleosNube:
 *   disponible            hay cliente de Supabase
 *   listar()              -> [{id, instrumento, texto, ruta, duracion}]   (público)
 *   descargar(j)          -> {pcm, sr}                       (público)
 *   sesion()              -> usuario o null
 *   esAdmin()             -> true si puede subir/borrar
 *   entrar(), salir()     login con Google
 *   subir({pcm, sr, texto, instrumento}), borrar(j)           (solo admin)
 * window.SecuenciasNube: listar(), guardar(nombre, tramos), borrar(nombre) (supabase/secuencias.sql)
 * window.MarcajesNube: listar(), guardar(marcaje), borrar(clave) (supabase/marcajes.sql)
 * Lo que se puede hacer lo deciden las reglas de la base de datos (supabase/jaleos.sql).
 */
(function () {
  'use strict';
  const SB_URL = 'https://dfxnudfolvtlbkoypxav.supabase.co';
  // Clave pública (anon): segura en el navegador; las reglas de la base de datos solo dejan subir al administrador.
  const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmeG51ZGZvbHZ0bGJrb3lweGF2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5NTk0NDAsImV4cCI6MjEwODUzNTQ0MH0.hdorCO3yrXRBRZ-B-P_caZwDVW1gW1-5QJ0a7C_rvig';
  const BUCKET = 'jaleos';

  const sb = window.supabase && window.supabase.createClient
    ? window.supabase.createClient(SB_URL, SB_KEY, { auth: { storageKey: 'metronomo-flamenco-auth' } })
    : null;

  // PCM mono -> WAV 16 bits
  function aWav(pcm, sr) {
    const b = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(b);
    const txt = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    txt(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); txt(8, 'WAVE');
    txt(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    txt(36, 'data'); v.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) {
      const x = Math.max(-1, Math.min(1, pcm[i]));
      v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
    }
    return new Blob([b], { type: 'audio/wav' });
  }

  let ctxDecod = null;
  async function decodificar(buf) {
    ctxDecod = ctxDecod || new (window.AudioContext || window.webkitAudioContext)();
    const a = await ctxDecod.decodeAudioData(buf);
    return { pcm: a.getChannelData(0).slice(), sr: a.sampleRate };
  }

  const API = {
    disponible: !!sb,
    async listar() {
      if (!sb) return [];
      const { data, error } = await sb.from('jaleos').select('id,texto,ruta,duracion').order('creado');
      if (error) throw error;
      // el instrumento va en la carpeta del archivo (palmaClara/123.wav); sin carpeta, es un jaleo
      return (data || []).map(j => Object.assign({ instrumento: j.ruta.includes('/') ? j.ruta.split('/')[0] : 'jaleo' }, j));
    },
    async descargar(j) {
      const url = sb.storage.from(BUCKET).getPublicUrl(j.ruta).data.publicUrl;
      const r = await fetch(url);
      if (!r.ok) throw new Error('No se pudo bajar ' + j.ruta);
      return decodificar(await r.arrayBuffer());
    },
    async sesion() {
      if (!sb) return null;
      const { data } = await sb.auth.getSession();
      return data.session ? data.session.user : null;
    },
    async esAdmin() {
      if (!sb || !(await API.sesion())) return false;
      const { data, error } = await sb.rpc('es_admin_metronomo');
      return !error && data === true;
    },
    entrar(volverA) {
      return sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: volverA || location.origin + location.pathname + '?autor', queryParams: { prompt: 'select_account' } }
      });
    },
    salir() { return sb.auth.signOut(); },
    // Ojo: supabase-js espera a los avisos de onAuthStateChange mientras tiene el candado de la sesión.
    // Si el aviso llama otra vez a Supabase (getSession, rpc…) se queda bloqueado para siempre
    // (Entrar/Salir no hacían nada). Por eso se lanza fuera, en el siguiente turno, y sin devolver la promesa.
    alCambiarSesion(fn) { if (sb) sb.auth.onAuthStateChange(() => { setTimeout(() => { Promise.resolve(fn()).catch(() => {}); }, 0); }); },
    async subir({ pcm, sr, texto, instrumento }) {
      const carpeta = instrumento && instrumento !== 'jaleo' ? instrumento + '/' : '';
      const ruta = `${carpeta}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.wav`;
      const up = await sb.storage.from(BUCKET).upload(ruta, aWav(pcm, sr), { contentType: 'audio/wav' });
      if (up.error) throw up.error;
      const { error } = await sb.from('jaleos').insert({ texto, ruta, duracion: +(pcm.length / sr).toFixed(2) });
      if (error) { await sb.storage.from(BUCKET).remove([ruta]); throw error; }
    },
    async borrar(j) {
      const { error } = await sb.from('jaleos').delete().eq('id', j.id);
      if (error) throw error;
      const rm = await sb.storage.from(BUCKET).remove([j.ruta]);
      if (rm.error || !(rm.data && rm.data.length)) console.warn('El archivo de audio no se borró del almacén (¿falta supabase/jaleos-borrar-archivos.sql?)', j.ruta, rm.error);
    },
    // Solo autor: borra del almacén los .wav que ya no están en la tabla (restos de borrados antiguos)
    async limpiarHuerfanos() {
      const { data: filas, error } = await sb.from('jaleos').select('ruta');
      if (error) throw error;
      const usadas = new Set(filas.map(f => f.ruta)), sobran = [];
      const raiz = await sb.storage.from(BUCKET).list('', { limit: 1000 });
      if (raiz.error) throw raiz.error;
      for (const x of raiz.data) {
        if (x.id) { if (!usadas.has(x.name)) sobran.push(x.name); continue; }   // archivo suelto (jaleo)
        const sub = await sb.storage.from(BUCKET).list(x.name, { limit: 1000 });  // carpeta de instrumento
        if (sub.error) throw sub.error;
        sub.data.forEach(y => { const r = x.name + '/' + y.name; if (y.id && !usadas.has(r)) sobran.push(r); });
      }
      if (sobran.length) { const rm = await sb.storage.from(BUCKET).remove(sobran); if (rm.error) throw rm.error; }
      return sobran;
    },
    _aWav: aWav
  };
  window.JaleosNube = API;

  // Secuencias por minutos (supabase/secuencias.sql): todos leen, solo el administrador guarda o borra.
  window.SecuenciasNube = {
    disponible: !!sb,
    esAdmin: API.esAdmin,
    async listar() {
      if (!sb) return [];
      const { data, error } = await sb.from('metronomo_secuencias').select('id,nombre,tramos').order('nombre');
      if (error) throw error;
      return data || [];
    },
    async guardar(nombre, tramos) {
      const { error } = await sb.from('metronomo_secuencias')
        .upsert({ nombre, tramos, actualizado: new Date().toISOString() }, { onConflict: 'nombre' });
      if (error) throw error;
    },
    async borrar(nombre) {
      const { error } = await sb.from('metronomo_secuencias').delete().eq('nombre', nombre);
      if (error) throw error;
    },
    alCambiarSesion: API.alCambiarSesion,
  };
  // Marcajes propios (supabase/marcajes.sql): todos leen, solo el administrador guarda o borra.
  window.MarcajesNube = {
    disponible: !!sb,
    esAdmin: API.esAdmin,
    async listar() {
      if (!sb) return [];
      const { data, error } = await sb.from('metronomo_marcajes').select('clave,datos').order('nombre');
      if (error) throw error;
      return (data || []).map(r => Object.assign({}, r.datos, { id: r.clave }));
    },
    async guardar(m) {
      const { error } = await sb.from('metronomo_marcajes')
        .upsert({ clave: m.id, palo: m.palo, nombre: m.nombre, datos: m, actualizado: new Date().toISOString() }, { onConflict: 'clave' });
      if (error) throw error;
    },
    async borrar(clave) {
      const { error } = await sb.from('metronomo_marcajes').delete().eq('clave', clave);
      if (error) throw error;
    },
    alCambiarSesion: API.alCambiarSesion,
  };
})();
