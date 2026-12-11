const p=require('puppeteer-core');const fs=require('fs');
const SEG=+process.argv[2]||40, PAR=+process.argv[3]||8, URL='http://localhost:8765/';
(async()=>{const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const pg0=await b.newPage();await pg0.goto(URL);
const trabajos=await pg0.evaluate(()=>Object.keys(FlamencoMarcajes).flatMap(p=>{const b=FlamencoMarcajes.info[p].bpm;return [[p,b.min],[p,b.max]]}));

const sonda=fs.readFileSync(__dirname+'/sonda-ritmo.js','utf8');const res=[];let i=0;
async function trabajador(){const bw=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 while(i<trabajos.length){const [palo,bpm]=trabajos[i++];const pg=(await bw.pages())[0]||await bw.newPage();await pg.setViewport({width:1000,height:800});
 await pg.evaluateOnNewDocument(()=>{try{localStorage.clear();localStorage.setItem('metronomo-flamenco:v1',JSON.stringify({humano:0}))}catch(e){}});await pg.goto(URL);await pg.evaluate(sonda);
 const cambio=4; try{res.push(await pg.evaluate((a,b,c,d)=>window.__sonda(a,b,c,d),palo,bpm,SEG,cambio));}catch(e){res.push({palo,bpm,error:e.message})}
 }await bw.close();}
await Promise.all(Array.from({length:PAR},trabajador));
fs.writeFileSync(__dirname+'/resultado-ritmo.json',JSON.stringify(res,null,1));
for(const r of res)console.log(JSON.stringify(r));if(0)console.log([r.palo,r.bpm,'son',r.sonidos,'compases',r.compases,'marc',r.marcajes,'rej',r.fueraDeRejilla,'patron',r.noEnPatron,'tarde',r.tarde,'deriva',r.deriva,'pasos',r.pasos,'saltos',r.saltos,'luz',r.luzMal,'cel',r.rejillaMal,'fuerza',r.fuerzaMal,'lag',JSON.stringify(r.luzRetraso),r.error||'',(r.errores||[]).join('|')].join(' '));
await b.close();})();
