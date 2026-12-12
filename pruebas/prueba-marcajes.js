// Prueba cada marcaje por separado a velocidad mínima, normal y máxima de su palo (y a 400).
// Uso: python3 -m http.server 8765 &  →  node pruebas/prueba-marcajes.js [navegadores=3]   (PALOS=rumba,tangos para solo esos)
// Requiere playwright. Cada navegador en su propia instancia (las pestañas ocultas no pintan).
const { chromium } = require('playwright'); const fs = require('fs');
const PAR = +process.argv[2] || 3, URL = 'http://localhost:8765/';
const ARGS = ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'];
(async () => {
  const b0 = await chromium.launch({ args: ARGS }); const p0 = await b0.newPage(); await p0.goto(URL);
  const trabajos = await p0.evaluate(() => Object.keys(FlamencoMarcajes).flatMap(p => {
    const b = FlamencoMarcajes.info[p].bpm, m = FlamencoMarcajes[p][0];
    return FlamencoMarcajes[p].filter(x => !x.propio && !x.soloSecuencia).flatMap(x =>
      [b.min, b.defecto, b.max, Math.round(400 / FlamencoMarcajes.pulsosPorTiempo(p))].map(bpm => {
        const compas = 60 / (bpm * FlamencoMarcajes.pulsosPorTiempo(p)) * x.pulsosPorCompas;
        return [p, x.id, bpm, Math.min(9, Math.max(2.5, compas * 3.2))];
      }));
  }));
  await b0.close();
  if (process.env.PALOS) { const solo = process.env.PALOS.split(','); trabajos.splice(0, trabajos.length, ...trabajos.filter(t => solo.includes(t[0]))); }
  const sonda = fs.readFileSync(__dirname + '/sonda-ritmo.js', 'utf8'); const res = []; let i = 0;
  async function trabajador() {
    const b = await chromium.launch({ args: ARGS });
    while (i < trabajos.length) {
      const [palo, id, bpm, seg] = trabajos[i++];
      const pg = await b.newPage({ viewport: { width: 1000, height: 800 } });
      await pg.addInitScript(() => { localStorage.clear(); localStorage.setItem('metronomo-flamenco:v1', JSON.stringify({ humano: 0 })); });
      await pg.goto(URL); await pg.evaluate(sonda); await pg.evaluate(x => { window.__soloMarcaje = x; }, id);
      try { const r = await pg.evaluate(([a, b, c]) => window.__sonda(a, b, c, 9999), [palo, bpm, seg]); r.marcaje = id; res.push(r); }
      catch (e) { res.push({ palo, marcaje: id, bpm, error: e.message }); }
      await pg.close();
    }
    await b.close();
  }
  await Promise.all(Array.from({ length: PAR }, trabajador));
  fs.writeFileSync(__dirname + '/resultado-marcajes.json', JSON.stringify(res, null, 1));
  const malos = res.filter(r => r.error || r.fueraDeRejilla || r.noEnPatron || r.tarde || r.saltos || r.luzMal || r.rejillaMal || r.fuerzaMal || r.faltan || (r.errores || []).length || !r.sonidos);
  console.log('pruebas', res.length, 'con fallos', malos.length);
  for (const r of malos) console.log(JSON.stringify(r));
})();
