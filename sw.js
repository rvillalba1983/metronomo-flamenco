/*
 * sw.js — Service worker de esta web (PWA). Todo el funcionamiento está en el código común:
 * https://rvillalba1983.github.io/musica-comun/v1/base/sw-base.js
 * Aquí solo va lo propio: el prefijo de sus cachés (no cambiarlo) y archivos fijos de más.
 */
self.MUSICA_SW = { cache: 'compas-', fijos: ['prueba-sonidos.html'] };
importScripts('/musica-comun/v1/base/sw-base.js');
