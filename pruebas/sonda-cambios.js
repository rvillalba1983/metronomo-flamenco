// Se inyecta en la página: suena un palo y cambia la velocidad sin parar (deslizador, ± y Tap)
// en momentos al azar del compás; comprueba que sonido, luz y rejilla siguen juntos.
window.__sondaCambios = function (palo, segundos) {
  return new Promise(async (fin) => {
    const M = FlamencoMarcajes, Mo = FlamencoMotor, S = FlamencoSonidos;
    const r = { palo, cambios: 0, sonidos: 0, fueraDeRejilla: 0, noEnPatron: 0, pasos: 0, saltos: 0, luzMal: 0, rejillaMal: 0, lagMax: 0, compases: 0, errores: [] };
    document.querySelectorAll('#palos button').forEach(b => { if (b.textContent.trim() === M.info[palo].nombre) b.click(); });
    const sonidos = [], inicios = []; // inicios: comienzo de cada compás
    const orig = S.play.bind(S);
    S.play = (inst, t, o) => { if (inst !== 'jaleo') sonidos.push({ inst, t, m: Mo.marcaje() }); return orig(inst, t, o); };
    Mo.on('compas', (c, t) => { inicios.push(t); r.compases = c + 1; });
    const programados = []; Mo.on('programado', x => programados.push(x));
    let ultimoPaso = null;
    Mo.on('paso', x => {
      r.pasos++;
      const m = M[x.palo].find(z => z.id === x.marcaje), total = m.pulsosPorCompas * m.subdivision;
      if (ultimoPaso !== null && x.paso !== (ultimoPaso + 1) % total && x.paso !== 0) r.saltos++;
      ultimoPaso = x.paso;
      const pul = [...document.querySelectorAll('.pulso')];
      if (pul.findIndex(p => p.classList.contains('on')) !== Math.floor(x.paso / m.subdivision)) r.luzMal++;
      const fila = document.querySelector('#rejilla .pista.cuenta .celdas'), cel = fila ? [...fila.children] : [];
      if (cel.length !== total || cel.findIndex(c => c.classList.contains('ahora')) !== x.paso) {
        r.rejillaMal++; if (r.errores.length < 5) r.errores.push('rejilla paso ' + x.paso + ' dom ' + cel.findIndex(c => c.classList.contains('ahora')));
      }
      const ts = Mo.ctx.getOutputTimestamp();
      r.lagMax = Math.max(r.lagMax, ts.contextTime + (performance.now() - ts.performanceTime) / 1000 - x.t);
    });
    Mo.jaleos = false; Mo.humano = 0;
    document.querySelector('#play').click();
    const slider = document.querySelector('#bpm'), mas = [...document.querySelectorAll('.ajustes [data-d]')];
    const fin0 = performance.now() + segundos * 1000;
    while (performance.now() < fin0) {
      await new Promise(res => setTimeout(res, 40 + Math.random() * 700));
      const q = Math.random(); r.cambios++;
      if (q < 0.4) { slider.value = +slider.min + Math.random() * (Math.min(+slider.max, 320) - slider.min); slider.dispatchEvent(new Event('input')); }
      else if (q < 0.8) mas[Math.floor(Math.random() * mas.length)].click();
      else { const tap = document.querySelector('#tap'); const iv = 200 + Math.random() * 400;
        for (let k = 0; k < 4; k++) { tap.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await new Promise(res => setTimeout(res, iv)); } }
    }
    document.querySelector('#play').click();
    // Cada golpe debe caer en un paso programado y en el patrón del marcaje; los pasos, seguidos
    const porT = new Map(programados.map(x => [x.t.toFixed(9), x]));
    for (let i = 1; i < programados.length; i++) {
      const a = programados[i - 1], b = programados[i], m = M[a.palo].find(z => z.id === a.marcaje);
      if (!(b.t > a.t) || (b.paso !== (a.paso + 1) % (m.pulsosPorCompas * m.subdivision) && b.paso !== 0)) r.saltos++;
    }
    for (const s of sonidos) {
      r.sonidos++;
      const x = porT.get(s.t.toFixed(9));
      if (!x) { r.fueraDeRejilla++; if (r.errores.length < 5) r.errores.push('golpe sin paso ' + s.t); continue; }
      const m = M[x.palo].find(z => z.id === x.marcaje);
      if (!(m.pistas[s.inst] && m.pistas[s.inst][x.paso] > 0)) r.noEnPatron++;
    }
    r.lagMax = +r.lagMax.toFixed(3);
    fin(r);
  });
};
