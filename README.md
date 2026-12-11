# Metrónomo flamenco

Metrónomo web por palos para estudiar y acompañar al cante o al baile. Funciona en el navegador, sin instalar nada.

**Web:** https://rvillalba1983.github.io/metronomo-flamenco/

## Qué hace

- **Palos:** tangos, tientos, soleá, alegrías, bulerías (contadas desde el 12), seguiriya y fandangos de Huelva.
- **Marcajes:** desde un pulso simple para estudiar hasta palmas, nudillos y cajón para acompañar cante o baile.
- **Velocidad** ajustable (deslizador, ±1/±5, tap y flechas del teclado).
- **Secuencia por minutos:** tramos encadenados que cambian de marcaje y velocidad, con acelerando opcional.
- **Sonidos:** nudillos en madera, cajón (bajo y agudo), palmas claras y sordas, y jaleos opcionales y esporádicos con voces reales que grabas tú desde la propia página (pestaña Sonidos → Tus jaleos). La voz robótica del sistema ya no se usa para jalear.

## Estructura

| Archivo | Qué contiene |
|---|---|
| `index.html`, `css/estilo.css`, `js/app.js` | Página e interfaz |
| `js/motor.js` | Planificador de compás sobre el reloj de Web Audio |
| `js/sonidos.js` | Sonidos sintetizados (se pueden cambiar por grabaciones con `cargarMuestra`) |
| `js/marcajes.js` | Patrones por palo y jaleos |
| `js/grabador.js` | Grabar jaleos con el micrófono: recorta, normaliza y guarda en el navegador (IndexedDB) |
| `js/secuencia.js`, `css/secuencia.css` | Modo secuencia |
| `prueba-sonidos.html` | Página para oír cada sonido por separado |

Para añadir un palo: escribe sus marcajes en `js/marcajes.js` y pon su `estado` en `'listo'` en `FlamencoMarcajes.info`.
