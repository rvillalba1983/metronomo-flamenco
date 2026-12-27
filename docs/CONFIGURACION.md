# Configuración de Metrónomo flamenco

Lo que hay que configurar fuera del código para que Metrónomo flamenco funcione. Aquí no hay claves ni secretos.
La configuración común a todas las apps (Supabase, Google, Redirect URLs, cómo rehacerlo todo desde cero) está en [musica-comun/docs/CONFIGURACION.md](https://github.com/rvillalba1983/musica-comun/blob/main/docs/CONFIGURACION.md) y todo el SQL en [musica-comun/supabase/](https://github.com/rvillalba1983/musica-comun/blob/main/supabase/README.md).

## GitHub Pages

- Web: https://rvillalba1983.github.io/metronomo-flamenco/
- Settings → Pages → Deploy from a branch → `main` / (root): se publica solo al fusionar en `main`, sin secretos. Los GitHub Actions del repo son solo comprobaciones (CI, licencias, seguridad y SBOM).
- Necesita que `musica-comun` esté publicado en el mismo dominio: carga el código común desde `/musica-comun/v1/…`.

## Supabase

- Proyecto compartido `dfxnudfolvtlbkoypxav` (el de Siguiente Capítulo). Esta web guarda sus filas con `web = 'flamenco'` (`MusicaApp.web` en `js/config.js`).
- Login con Google: en Supabase → Authentication → URL Configuration → Redirect URLs tiene que estar
  `https://rvillalba1983.github.io/metronomo-flamenco/**`.
- Las tablas, reglas, límites y el bucket `jaleos` son comunes a los cuatro metrónomos: SQL en musica-comun/supabase/ (todo ejecutado).
  El valor `'flamenco'` lo permiten las restricciones `*_web_ok` (`webs.sql`).
- Si la nube no está preparada para esta web, `nube.js` guarda todo en el navegador.

## En el navegador

- Claves de `localStorage` con prefijo `metronomo-flamenco:` (no cambiarlo nunca: se perderían los ajustes guardados).
- Sesión de Supabase en la clave `metronomo-flamenco-auth`, común a todas las webs.
