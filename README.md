# Metrónomo flamenco

Metrónomo web por palos para estudiar y acompañar al cante o al baile. Funciona en el navegador, sin instalar nada.

**Web:** https://rvillalba1983.github.io/metronomo-flamenco/

## Qué hace

- **Palos:** tangos, tientos, soleá, alegrías, bulerías, seguiriya y fandangos de Huelva; además rumba, sevillanas, tanguillos, soleá por bulerías, guajiras, farruca y garrotín; y, menos frecuentes, caña y polo, martinete, peteneras, colombianas, zapateado, milonga, mariana, verdiales, jaleos extremeños, serranas, tarantos, cantiñas, romeras, mirabrás, caracoles, bamberas, alboreá, liviana, cabales, vidalita y zambra: 35 en total. Los cantes libres (malagueñas, granaínas, tarantas, mineras…) no tienen compás fijo y no se incluyen.
- **Marcajes:** desde un pulso simple para estudiar hasta palmas, nudillos y cajón para acompañar cante o baile, con marcajes complejos en los palos que tenían pocos.
- **Velocidad** ajustable (deslizador, ±1/±5, tap y flechas del teclado).
- **Tus marcajes:** editor sobre la rejilla del compás para crear marcajes propios (golpes, fuerza y acentos). Con sesión se guardan en la web (Supabase); sin ella, en el navegador. Se pueden usar en las secuencias.
- **Secuencia por minutos:** tramos encadenados que cambian de marcaje y velocidad, con acelerando opcional.
- **Sonidos:** nudillos en madera, cajón (bajo y agudo), palmas claras y sordas, y jaleos opcionales y esporádicos con voces reales que grabas tú desde la propia página (pestaña Sonidos → Tus jaleos). La voz robótica del sistema ya no se usa para jalear.
- **Contar en voz alta** (opcional, apagado por defecto): una voz dice los números de cada pulso al ritmo, según cómo se cuenta el marcaje (bulerías 12, 1, 2…), más fuerte en los acentos. Habla en el idioma de la web.
- **Común a los cuatro metrónomos:** vista en círculo, en fila o en escenario (con los palitos), silencios al azar, «Revisa tu compás» con el micrófono, grabar en audio o en vídeo, descargar el ritmo en un archivo, reloj MIDI, compartir por enlace o QR, «Mi práctica», rutinas, cuaderno de alumnos y copia de seguridad. 62 idiomas.

## App instalable

Es una PWA: en Chrome, Edge o Android aparece «Instalar app» (y en iPhone, Compartir → Añadir a pantalla de inicio). Funciona sin conexión gracias a `sw.js`, que guarda la página, los scripts con su `?v=N`, los sonidos de serie y las grabaciones públicas de Supabase. Al subir `?v=` la página nueva descarga los recursos nuevos y borra los viejos.

## Estructura

| Archivo | Qué contiene |
|---|---|
| `index.html`, `css/estilo.css`, `js/app.js` | Página e interfaz |
| `js/config.js` | Lo propio de esta web para el código común: nombre, prefijo de claves, palo/estilo por defecto, textos |
| `/musica-comun/v1/…` | Código común (motor, voz que cuenta, círculo, secuencias, editor, grabador, nube, idiomas, PWA, móvil): repo [musica-comun](https://github.com/rvillalba1983/musica-comun) |
| `js/sonidos.js` | Sonidos sintetizados (se pueden cambiar por grabaciones con `cargarMuestra`) |
| `js/marcajes.js` | Patrones por palo y jaleos |
| `docs/CONFIGURACION.md` | Pages, Supabase y login de esta web (lo común, en musica-comun) |
| `prueba-sonidos.html` | Página para oír cada sonido por separado |

Para añadir un palo: escribe sus marcajes en `js/marcajes.js` y pon su `estado` en `'listo'` en `FlamencoMarcajes.info`.

## Supabase (sonidos, marcajes y secuencias en la web)

Se guardan en el proyecto de Supabase de Siguiente Capítulo (`dfxnudfolvtlbkoypxav`), compartido con las demás apps; esta web usa `web = 'flamenco'`.
Todo el SQL está en [musica-comun/supabase/](https://github.com/rvillalba1983/musica-comun/blob/main/supabase/README.md) (ya ejecutado) y la configuración en [docs/CONFIGURACION.md](docs/CONFIGURACION.md).
Cualquiera con cuenta de Google puede subir lo suyo; el autor (Lito) puede borrar lo de todos.

## Sonidos de serie

`js/sonidos-reales.js` trae grabaciones CC0 de Freesound (palmas flamencas de kbeezy88, cajón de MirandaViscous y bikesnbassboi, nudillos de NoisyRedFox y UberBosser), recortadas al ataque y guardadas en μ-law. Los créditos completos están en la cabecera del archivo. Si falta el archivo, suena la síntesis.
Los golpes sin acento siguen una curva de dinámica (`FlamencoSonidos.contraste`, 2,4 por defecto), así que un golpe medio suena a ~40 % y uno suave a ~10 %.

## Código común

El motor y las herramientas comunes viven en el repo [musica-comun](https://github.com/rvillalba1983/musica-comun) y se cargan desde `https://rvillalba1983.github.io/musica-comun/v1/`. Aquí queda solo lo propio de esta web: `js/config.js`, sonidos, marcajes, plantillas, `js/app.js`, diseño (`css/estilo.css`, `img/`) y traducciones (`i18n/`). Para probar en local hay que servir la carpeta que contiene este repo y `musica-comun` a la vez (`python3 -m http.server` desde la carpeta de arriba).

## Licencia

El código propio de este proyecto se publica bajo la **BSD Zero Clause License
(0BSD)**: puedes usarlo, copiarlo, modificarlo, venderlo e incluirlo en productos
cerrados sin pedir permiso, sin pagar y sin tener que citar al autor. Ver [LICENSE](LICENSE).

Las dependencias y recursos de terceros (tipografías, sonidos, librerías, voces…)
**mantienen su propia licencia**: ver [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
