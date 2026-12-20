# Avisos de terceros

El código propio está bajo 0BSD (ver `LICENSE`). Los componentes de esta lista
**no** están bajo 0BSD: conservan su licencia y sus condiciones.

| Componente | Tipo | Licencia | Origen | Dónde |
|---|---|---|---|---|
| Código común de las apps (`/musica-comun/v1/…`) | dependencia propia | 0BSD (mismo autor) | https://github.com/rvillalba1983/musica-comun | se carga desde `/musica-comun/v1/` |
| lamejs (codificar grabaciones en MP3) | dependencia | LGPL-3.0 | https://github.com/zhuker/lamejs | lo carga musica-comun al grabar; no está en este repo |
| Gloock | recurso (tipografía) | OFL-1.1 | Google Fonts | servida desde `/musica-comun/v1/fuentes/gloock/` (con OFL.txt) |
| Figtree | recurso (tipografía) | OFL-1.1 | Google Fonts | servida desde `/musica-comun/v1/fuentes/figtree/` (con OFL.txt) |
| Grabaciones de palmas, cajón y nudillos (Freesound: kbeezy88, MirandaViscous, bikesnbassboi, NoisyRedFox, UberBosser) | recurso (audio) | CC0-1.0 | https://freesound.org (enlaces en la cabecera de `js/sonidos-reales.js`) | `js/sonidos-reales.js` |
| Voces que cuentan en voz alta | recurso (audio) | sin licencia de redistribución clara: términos de Microsoft Azure Speech y Google Translate | generadas con esos servicios | `/musica-comun/v1/metronomo/voz/` |
| Supabase | servicio | Términos de Supabase | https://supabase.com | login, grabaciones, secuencias y métricas anónimas; un fork debe usar su propio proyecto |
| Iconos e imágenes (`img/`) | recurso | propios del autor, 0BSD | — | `img/` |
| Código asistido por IA (Claude) | IA | revisado y asumido por el autor; publicado como propio bajo 0BSD | commits con «Co-Authored-By: Claude» | todo el repo |
