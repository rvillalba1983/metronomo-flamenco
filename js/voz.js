/* Voz que cuenta el compás (opcional, apagada por defecto).
   Dice el número de cada pulso al ritmo (según las etiquetas del marcaje: bulerías 12, 1, 2 … 11),
   más fuerte en los pulsos con acento. Las voces son muestras pregrabadas por idioma en voz/<idioma>.json
   (números 1-16, μ-law en base64, con el instante en que empieza la vocal para que caiga a tiempo).
   API: window.VozCuenta { activo, idioma(), poner(bool), alCambiar(fn) } */
(function () {
  'use strict';
  const VERSION = 1;   // súbelo si se regeneran las voces
  const CLAVE = 'metronomo-voz:' + (location.pathname.split('/').filter(Boolean)[0] || 'local');
  // Idiomas con voz pregrabada (voz/<código>.json). Los que no tienen cuentan con uno cercano.
  const CON_VOZ = ['ar', 'bn', 'de', 'en', 'es', 'fr', 'gu', 'ha', 'hi', 'id', 'it', 'ja', 'jv', 'kn', 'ko', 'mr', 'pa', 'pt', 'ru', 'sw', 'ta', 'te', 'th', 'tl', 'tr', 'ur', 'vi', 'zh-TW', 'zh'];
  const CERCANO = { fa: 'en' };   // Google no tiene voz en persa
  const pref = Object.assign({ activo: false }, (() => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch (e) { return {}; } })());
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(pref)); } catch (e) {} };

  const cache = {};        // idioma -> Promise<{n: {num: {b, o}}}>
  let cargado = null;      // voces listas del idioma actual
  let ultima = null;       // la última voz programada (se corta al llegar la siguiente)
  const oyentes = [];

  // Idioma de la web: js/i18n.js deja window.I18N.lang (al cambiarlo la página se recarga)
  function idiomaWeb() { return (window.I18N && window.I18N.lang) || 'es'; }
  function idiomaVoz() {
    const l = idiomaWeb();
    if (CON_VOZ.includes(l)) return l;
    if (CERCANO[l] && CON_VOZ.includes(CERCANO[l])) return CERCANO[l];
    const parecido = CON_VOZ.find(c => c.split('-')[0] === l.split('-')[0]);
    return parecido || 'es';
  }
  // Texto del botón en cada idioma (el sistema de idiomas de la web traduce el resto de la página)
  const TEXTOS = {
    'en': ['Count out loud', 'A voice says the beat numbers in time, louder on the accents'],
    'zh': ['大声数拍', '语音按节奏报出拍号，重音处更响'],
    'zh-TW': ['大聲數拍', '語音按節奏報出拍號，重音處更響'],
    'hi': ['ज़ोर से गिनती', 'एक आवाज़ ताल पर बीट की संख्या बोलती है, लहजे पर ज़्यादा ज़ोर से'],
    'ar': ['العدّ بصوت عالٍ', 'صوت ينطق أرقام النبضات مع الإيقاع، وبصوت أعلى عند النبرات'],
    'fr': ['Compter à voix haute', 'Une voix compte les temps en rythme, plus fort sur les accents'],
    'bn': ['জোরে গোনা', 'একটি কণ্ঠ তালে তালে বিটের সংখ্যা বলে, অ্যাকসেন্টে আরও জোরে'],
    'pt': ['Contar em voz alta', 'Uma voz diz os números do compasso no ritmo, mais forte nos acentos'],
    'ru': ['Счёт вслух', 'Голос называет доли такта в ритме, громче на акцентах'],
    'ur': ['بلند آواز سے گنتی', 'ایک آواز تال پر بیٹ کے نمبر بولتی ہے، لہجے پر زیادہ زور سے'],
    'id': ['Hitung dengan suara', 'Suara menyebut nomor ketukan sesuai irama, lebih keras pada aksen'],
    'de': ['Laut mitzählen', 'Eine Stimme zählt die Schläge im Takt mit, lauter auf den Akzenten'],
    'ja': ['声でカウント', '拍の番号をリズムに合わせて声で数え、アクセントは強めに'],
    'mr': ['मोठ्याने मोजणे', 'एक आवाज तालात ठोक्यांचे आकडे म्हणतो, आघातावर जास्त जोरात'],
    'te': ['బిగ్గరగా లెక్కించు', 'ఒక స్వరం లయలో బీట్ సంఖ్యలను చెబుతుంది, ఉచ్ఛారణలపై గట్టిగా'],
    'tr': ['Sesli say', 'Bir ses vuruş numaralarını ritimle söyler, vurgularda daha yüksek'],
    'ta': ['சத்தமாக எண்ணு', 'ஒரு குரல் தாளத்தில் துடிப்பு எண்களைச் சொல்லும், அழுத்தங்களில் உரக்க'],
    'vi': ['Đếm thành tiếng', 'Một giọng đọc số phách theo nhịp, to hơn ở phách nhấn'],
    'ko': ['소리 내어 세기', '음성이 박자에 맞춰 박 번호를 말하고, 강세에서 더 크게'],
    'tl': ['Magbilang nang malakas', 'Isang boses ang nagbibilang ng mga kumpas sa tiyempo, mas malakas sa mga diin'],
    'fa': ['شمارش با صدای بلند', 'صدایی شماره ضرب‌ها را هم‌گام با ریتم می‌گوید، روی تأکیدها بلندتر'],
    'ha': ['Ƙirga da babbar murya', 'Murya tana faɗin lambobin bugun daidai da kari, da ƙarfi a wuraren nanatawa'],
    'sw': ['Hesabu kwa sauti', 'Sauti inataja namba za mapigo kwa mdundo, kwa nguvu zaidi kwenye mkazo'],
    'jv': ['Ngitung kanthi swara', 'Swara nyebut nomer ketukan miturut irama, luwih banter ing aksen'],
    'it': ['Conta ad alta voce', 'Una voce conta i tempi a ritmo, più forte sugli accenti'],
    'pa': ['ਉੱਚੀ ਗਿਣਤੀ', 'ਇੱਕ ਆਵਾਜ਼ ਤਾਲ ਵਿੱਚ ਬੀਟ ਦੇ ਨੰਬਰ ਬੋਲਦੀ ਹੈ, ਲਹਿਜ਼ੇ ਉੱਤੇ ਜ਼ਿਆਦਾ ਉੱਚੀ'],
    'gu': ['મોટેથી ગણો', 'એક અવાજ તાલમાં ધબકારાના આંકડા બોલે છે, ભાર પર વધુ જોરથી'],
    'th': ['นับออกเสียง', 'เสียงพูดนับจังหวะตามจังหวะดนตรี ดังขึ้นตรงจังหวะเน้น'],
    'kn': ['ಜೋರಾಗಿ ಎಣಿಸು', 'ಒಂದು ಧ್ವನಿ ತಾಳದಲ್ಲಿ ಬೀಟ್ ಸಂಖ್ಯೆಗಳನ್ನು ಹೇಳುತ್ತದೆ, ಒತ್ತುಗಳಲ್ಲಿ ಜೋರಾಗಿ'],
  };
  (function traducir() {
    const I = window.I18N, tx = I && TEXTOS[I.lang];
    if (!tx || !I.add) return;
    const d = {};
    d['Contar en voz alta'] = tx[0]; d['🗣 Contar en voz alta'] = '🗣 ' + tx[0];
    d['Una voz dice los números del compás al ritmo, más fuerte en los acentos'] = tx[1];
    I.add(d);
  })();


  function decodificar(json) {
    const n = {};
    Object.keys(json.n).forEach(k => {
      const [o, b64] = json.n[k];
      const bin = atob(b64), len = bin.length;
      const b = new AudioBuffer({ numberOfChannels: 1, length: len, sampleRate: json.sr });
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const c = bin.charCodeAt(i), mag = (Math.pow(256, (c & 0x7f) / 127) - 1) / 255;
        d[i] = c & 0x80 ? -mag : mag;
      }
      n[k] = { b, o: o / 1000 };
    });
    return { n };
  }
  function cargar() {
    if (!pref.activo || typeof AudioBuffer === 'undefined') return;
    const l = idiomaVoz();
    if (cargado && cargado.idioma === l) return;
    if (!cache[l]) {
      cache[l] = fetch('voz/' + l + '.json?v=' + VERSION).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(decodificar)
        .catch(e => { delete cache[l]; console.warn('Voz que cuenta: no se pudo cargar', l, e); return null; });
    }
    cache[l].then(v => { if (v && idiomaVoz() === l) cargado = Object.assign({ idioma: l }, v); });
  }

  function marcajeDe(item) {
    const M = window.FlamencoMotor;
    if (item.marcaje === '__editor' && M.borrador) return M.borrador;
    const lista = (window.FlamencoMarcajes || {})[item.palo] || [];
    return lista.find(m => m.id === item.marcaje) || lista[0];
  }
  function intervalo(item, m) {
    const M = window.FlamencoMotor, Mc = window.FlamencoMarcajes;
    const pt = m.pulsosPorTiempo || (Mc && Mc.pulsosPorTiempo ? Mc.pulsosPorTiempo(item.palo) : 1);
    return 60 / ((M.estado().bpm || 100) * pt);
  }

  function decir(item) {
    if (!pref.activo || !cargado) return;
    const M = window.FlamencoMotor, S = window.FlamencoSonidos, ctx = M.ctx;
    if (!ctx || item.t < ctx.currentTime) return;
    const m = marcajeDe(item);
    if (!m || item.paso % m.subdivision !== 0) return;
    const num = m.etiquetas ? m.etiquetas[item.pulso] : item.pulso + 1;
    const v = cargado.n[String(num)];
    if (!v) return;
    const acento = (m.acentos || []).includes(num);
    const dt = intervalo(item, m);
    // Si va muy deprisa, la voz se acelera un poco (hasta un 30 %) y se corta al llegar el siguiente número
    const rate = Math.max(1, Math.min(1.3, (v.b.duration - v.o) / (dt * 0.9)));
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = v.b; src.playbackRate.value = rate;
    const vol = (acento ? 1 : 0.38) * (item.entrada ? 0.8 : 1);
    g.gain.value = vol;
    src.connect(g).connect((S.destino && S.destino()) || ctx.destination);
    const inicio = item.t - v.o / rate;
    const salto = Math.max(0, ctx.currentTime - inicio);
    src.start(inicio + salto, salto * rate);
    if (ultima && ultima.fin > item.t - 0.01) {
      // la anterior se apaga justo antes de que empiece la vocal de esta
      ultima.g.gain.setTargetAtTime(0, Math.max(ctx.currentTime, item.t - v.o / rate - 0.02), 0.008);
      ultima.src.stop(item.t + 0.05);
    }
    ultima = { src, g, fin: inicio + v.b.duration / rate };
  }

  const API = {
    get activo() { return pref.activo; },
    idioma: idiomaVoz,
    poner(on) {
      pref.activo = !!on; guardar(); cargar();
      oyentes.forEach(fn => { try { fn(pref.activo); } catch (e) {} });
    },
    alCambiar(fn) { oyentes.push(fn); },
  };
  window.VozCuenta = API;

  function enganchar() {
    const M = window.FlamencoMotor;
    if (!M) return setTimeout(enganchar, 50);
    M.on('start', cargar);
    M.on('programado', decir);
  }
  enganchar();
  cargar();   // si ya estaba encendida, las voces se preparan antes de darle a empezar

  // Botón (si la página lo tiene)
  function boton() {
    const b = document.getElementById('contarVoz');
    if (!b) return;
    const pintar = () => b.setAttribute('aria-pressed', String(pref.activo));
    b.addEventListener('click', () => { API.poner(!pref.activo); pintar(); });
    pintar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boton); else boton();
})();
