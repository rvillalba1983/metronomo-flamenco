/*
 * sesion.js — Entrar / salir siempre visible arriba a la derecha.
 * Muestra si hay sesión iniciada y si esa cuenta es la del autor (puede guardar en la web).
 * Usa window.JaleosNube (nube.js); los demás módulos se enteran del cambio por alCambiarSesion.
 */
(function () {
  'use strict';
  const N = window.JaleosNube;
  if (!N || !N.disponible) return;

  const caja = document.createElement('div');
  caja.className = 'sesion';
  caja.innerHTML = '<span class="sesion-quien" aria-live="polite"></span><button type="button" class="sesion-btn"></button>';
  document.body.appendChild(caja);
  const quien = caja.querySelector('.sesion-quien'), btn = caja.querySelector('.sesion-btn');

  async function pintar() {
    const u = await N.sesion().catch(() => null);
    if (!u) {
      caja.classList.remove('dentro', 'autor');
      quien.textContent = '';
      quien.title = '';
      btn.textContent = 'Entrar';
      btn.title = 'Entrar con Google';
      btn.onclick = () => { btn.disabled = true; N.entrar(location.origin + location.pathname + location.search); };
      btn.disabled = false;
      return;
    }
    const admin = await N.esAdmin().catch(() => false);
    const nombre = (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || u.email || 'Tú';
    caja.classList.add('dentro');
    caja.classList.toggle('autor', admin);
    quien.textContent = (admin ? '● Autor · ' : '● ') + nombre.split(' ')[0];
    quien.title = (u.email || '') + (admin ? ' — autor: puedes borrar lo de todos' : ' — lo que guardes va a la web y lo ve todo el mundo');
    btn.textContent = 'Salir';
    btn.title = 'Cerrar sesión';
    btn.disabled = false;
    btn.onclick = async () => { btn.disabled = true; try { await N.salir(); } finally { pintar(); } };
  }

  N.alCambiarSesion(pintar);
  pintar();
})();
