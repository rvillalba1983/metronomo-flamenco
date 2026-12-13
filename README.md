# Metrónomo flamenco

Metrónomo web por palos para estudiar y acompañar al cante o al baile. Funciona en el navegador, sin instalar nada.

**Web:** https://rvillalba1983.github.io/metronomo-flamenco/

## Qué hace

- **Palos:** tangos, tientos, soleá, alegrías, bulerías, seguiriya y fandangos de Huelva; además rumba, sevillanas, tanguillos, soleá por bulerías, guajiras, farruca y garrotín; y, menos frecuentes, caña y polo, martinete, peteneras, colombianas, zapateado, milonga, mariana, verdiales, jaleos extremeños y serranas. Los cantes libres (malagueñas, granaínas, tarantas, mineras…) no tienen compás fijo y no se incluyen.
- **Marcajes:** desde un pulso simple para estudiar hasta palmas, nudillos y cajón para acompañar cante o baile.
- **Velocidad** ajustable (deslizador, ±1/±5, tap y flechas del teclado).
- **Tus marcajes:** editor sobre la rejilla del compás para crear marcajes propios (golpes, fuerza y acentos). El autor los guarda en la web (`supabase/marcajes.sql`); los demás, en su navegador. Se pueden usar en las secuencias.
- **Secuencia por minutos:** tramos encadenados que cambian de marcaje y velocidad, con acelerando opcional.
- **Sonidos:** nudillos en madera, cajón (bajo y agudo), palmas claras y sordas, y jaleos opcionales y esporádicos con voces reales que grabas tú desde la propia página (pestaña Sonidos → Tus jaleos). La voz robótica del sistema ya no se usa para jalear.
- **Contar en voz alta** (opcional, apagado por defecto): una voz dice los números de cada pulso al ritmo, según cómo se cuenta el marcaje (bulerías 12, 1, 2…), más fuerte en los acentos. Habla en el idioma de la web.

## App instalable

Es una PWA: en Chrome, Edge o Android aparece «Instalar app» (y en iPhone, Compartir → Añadir a pantalla de inicio). Funciona sin conexión gracias a `sw.js`, que guarda la página, los scripts con su `?v=N`, los sonidos de serie y las grabaciones públicas de Supabase. Al subir `?v=` la página nueva descarga los recursos nuevos y borra los viejos.

## Estructura

| Archivo | Qué contiene |
|---|---|
| `index.html`, `css/estilo.css`, `js/app.js` | Página e interfaz |
| `js/motor.js` | Planificador de compás sobre el reloj de Web Audio |
| `js/sonidos.js` | Sonidos sintetizados (se pueden cambiar por grabaciones con `cargarMuestra`) |
| `js/marcajes.js` | Patrones por palo y jaleos |
| `js/voz.js` y `voz/<idioma>.json` | Voz que cuenta: números 1-16 pregrabados por idioma (μ-law en base64, voces masculinas de Microsoft Edge) y programados con el motor |
| `js/grabador.js` | «Tus sonidos»: grabar o subir palmas, cajón, nudillos y jaleos, elegir cuál suena; se guarda en la web (si entra el autor) o en el navegador |
| `js/nube.js` | Sonidos en Supabase (carpeta por instrumento en el bucket; sin carpeta = jaleo): lista pública, subida y borrado solo para el autor |
| `supabase/jaleos.sql` | Tablas, bucket y permisos de los jaleos (se ejecuta una vez en el SQL Editor) |
| `js/secuencia.js`, `css/secuencia.css` | Modo secuencia |
| `prueba-sonidos.html` | Página para oír cada sonido por separado |

Para añadir un palo: escribe sus marcajes en `js/marcajes.js` y pon su `estado` en `'listo'` en `FlamencoMarcajes.info`.

## Jaleos en la web (Supabase)

Los jaleos se guardan en el proyecto de Supabase de Siguiente Capítulo (`dfxnudfolvtlbkoypxav`).
Cualquiera los oye; solo el autor (primer usuario del proyecto) puede subirlos o borrarlos.

1. Ejecutar `supabase/jaleos.sql` en el SQL Editor (una vez).
2. En Authentication → URL Configuration → Redirect URLs, añadir `https://rvillalba1983.github.io/metronomo-flamenco/**`.
3. Abrir `https://rvillalba1983.github.io/metronomo-flamenco/?autor`, pestaña Sonidos, y entrar con Google.
   A partir de ahí lo que se grabe se sube solo, y los jaleos que hubiera en ese navegador también.

## Sonidos de serie

`js/sonidos-reales.js` trae grabaciones CC0 de Freesound (palmas flamencas de kbeezy88, cajón de MirandaViscous y bikesnbassboi, nudillos de NoisyRedFox y UberBosser), recortadas al ataque y guardadas en μ-law. Los créditos completos están en la cabecera del archivo. Si falta el archivo, suena la síntesis.
Los golpes sin acento siguen una curva de dinámica (`FlamencoSonidos.contraste`, 2,4 por defecto), así que un golpe medio suena a ~40 % y uno suave a ~10 %.
