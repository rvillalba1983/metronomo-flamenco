/*
 * config.js — Lo propio de esta web para el código común (musica-comun, nivel 2 «metrónomo»).
 * Se carga el primero, en <head>. El código común vive en https://rvillalba1983.github.io/musica-comun/v1/
 *   web        columna web en Supabase e idioma (data-web de antes)
 *   prefijo    claves del navegador (localStorage, IndexedDB): NO cambiarlo o se pierde lo guardado
 *   inicio     palo o estilo (y marcaje) por defecto
 *   cuenta     sonido de la cuenta de entrada y de «Ajustar con toques»
 *   palabras, usos, voces, bpmLargo, bpmCorto, compasEn, notaGrabar: textos de esta web
 *   editorFilas  'todas' | 'usadas' | [ids]: filas del editor de marcajes
 */
window.MusicaApp = {
  "web": "flamenco",
  "nombre": "Metrónomo flamenco",
  "prefijo": "metronomo-flamenco",
  "inicio": {
    "palo": "tangos",
    "marcaje": "tangos-tradicional"
  },
  "cuenta": "nudillo",
  "palabras": {
    "Palo": "Palo",
    "palo": "palo",
    "cante": "cante",
    "voces": "jaleos"
  },
  "usos": {
    "estudio": "Para estudiar",
    "cante": "Acompañar al cante",
    "baile": "Acompañar al baile"
  },
  "voces": {
    "uno": "jaleo",
    "varios": "jaleos"
  },
  "bpmLargo": "golpes por minuto",
  "bpmCorto": "golpes/min",
  "compasEn": "Compás",
  "editorFilas": "todas"
};
window.MusicaApp.version = ((document.currentScript && document.currentScript.src) || '').split('v=')[1] || '1';
