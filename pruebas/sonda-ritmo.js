// Se inyecta en la página: mide una sesión del metrónomo
window.__sonda = function (palo, bpm, segundos, cambioCada) {
  return new Promise(async (fin) => {
    const M = FlamencoMarcajes, Mo = FlamencoMotor, S = FlamencoSonidos;
    const lista = M[palo].filter(m => !m.propio && !m.soloSecuencia && (!window.__soloMarcaje || m.id === window.__soloMarcaje));
    const r = { palo, bpm, sonidos: 0, fueraDeRejilla: 0, noEnPatron: 0, tarde: 0, recolocados: 0, deriva: 0,
      pasos: 0, saltos: 0, luzMal: 0, rejillaMal: 0, fuerzaMal: 0, lag: [], compases: 0, marcajes: new Set(), errores: [] };
    document.querySelectorAll('#palos button').forEach(b => { if (b.textContent.trim().startsWith(M.info[palo].nombre) && b.textContent.trim().length <= M.info[palo].nombre.length + 1) b.click(); });
    Mo.configurar({ palo, marcaje: lista[0].id, bpm });
    const orig = S.play.bind(S);
    let T0 = null, d = null, ultimoPaso = null;
    const porCompas = {};  // golpes que han sonado en cada compás (para ver si falta alguno)
    S.play = (inst, t, o) => {
      const ctx = Mo.ctx, m = Mo.marcaje();
      if (inst !== 'jaleo') {
        r.sonidos++;
        if (t - ctx.currentTime < 0.001) r.tarde++;
        const total = m.pulsosPorCompas * m.subdivision;
        d = 60 / (Mo.estado().bpm * (FlamencoMarcajes.pulsosPorTiempo ? FlamencoMarcajes.pulsosPorTiempo(Mo.estado().palo) : 1)) / m.subdivision;
        const k = Math.round((t - T0) / d), err = Math.abs(t - (T0 + k * d));
        if (err > 1e-6) r.fueraDeRejilla++;
        r.deriva = Math.max(r.deriva, err);
        if (!(m.pistas[inst] && m.pistas[inst][((k % total) + total) % total] > 0)) r.noEnPatron++;
        const c = Math.floor(k / total); porCompas[c] = (porCompas[c] || 0) + 1;
      }
      return orig(inst, t, o);
    };
    let n = 0;
    Mo.on('compas', (c, t) => {
      if (T0 === null) T0 = t;
      r.compases = c + 1;
      if (c > 0 && c % cambioCada === 0) { const m = lista[(c / cambioCada) % lista.length]; Mo.configurar({ marcaje: m.id }); }
    });
    Mo.on('paso', x => {
      r.pasos++;
      const m = M[x.palo].find(z => z.id === x.marcaje); r.marcajes.add(m.id);
      const total = m.pulsosPorCompas * m.subdivision;
      if (ultimoPaso !== null && x.paso !== (ultimoPaso + 1) % total && x.paso !== 0) r.saltos++;
      ultimoPaso = x.paso;
      const pul = [...document.querySelectorAll('.pulso')];
      const on = pul.findIndex(p => p.classList.contains('on'));
      if (on !== Math.floor(x.paso / m.subdivision)) r.luzMal++;
      const fila = document.querySelector('#rejilla .pista.cuenta .celdas'); const cel = fila ? [...fila.children] : [];
      const ci = cel.findIndex(c => c.classList.contains('ahora'));
      if (cel.length !== total || ci !== x.paso) r.rejillaMal++;
      // fuerza de la luz = fuerza del golpe en ese número
      const i = Math.floor(x.paso / m.subdivision);
      let f = 0; for (const k in m.pistas) f = Math.max(f, m.pistas[k][i * m.subdivision] || 0);
      const esp = f >= 0.95 ? 'fuerte' : f >= 0.5 ? 'medio' : f > 0 ? 'suave' : 'silencio';
      if (pul[i] && pul[i].dataset.f !== esp) { r.fuerzaMal++; if (r.errores.length < 6) r.errores.push('fuerza ' + m.id + ' paso ' + x.paso + ' dom=' + pul[i].dataset.f + ' esp=' + esp + ' pintado=' + document.querySelectorAll('.pulso').length); }
      const ctx = Mo.ctx, ts = ctx.getOutputTimestamp();
      r.lag.push(ts.contextTime + (performance.now() - ts.performanceTime) / 1000 - x.t);
    });
    window.addEventListener('error', e => r.errores.push(e.message));
    Mo.jaleos = false;
    await Mo.start();
    Mo.humano = 0;
    // detectar recolocados: saltos de T0 por re-anclaje
    setTimeout(() => {
      Mo.stop();
      r.lag.sort((a, b) => a - b);
      const q = p => r.lag.length ? +r.lag[Math.floor(p * (r.lag.length - 1))].toFixed(3) : null;
      r.luzRetraso = { mediana: q(0.5), p95: q(0.95), max: q(1) };
      // Con un solo marcaje: cada compás completo debe tener todos sus golpes
      if (window.__soloMarcaje) {
        const m = lista[0]; let esperados = 0;
        for (const k in m.pistas) esperados += m.pistas[k].filter(v => v > 0).length;
        r.faltan = 0;
        for (let c = 0; c < r.compases - 1; c++) r.faltan += Math.max(0, esperados - (porCompas[c] || 0));
      }
      delete r.lag; r.marcajes = r.marcajes.size; r.deriva = +r.deriva.toExponential(1);
      fin(r);
    }, segundos * 1000);
  });
};
