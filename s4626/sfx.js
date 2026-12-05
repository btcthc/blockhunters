// Звук BITCOIN HUNTERS (v16, 04.12): всё синтезом WebAudio — без файлов, 0 КБ трафика.
// Цепочка: sfxBus ─┐
//          musicBus → duck → slowLP ─┴→ master → лимитер (DynamicsCompressor) → выход.
// Лимит считает ЗВУКИ с приоритетом (3 — удар/крит/босс/K.O. не срезаются никогда), один и тот же звук не чаще раза в 35 мс.
// «Тук» удара — sine через tanh-шейпер + средний слой triangle ×2: слышно и на динамике телефона.
// Разблокировка — на каждый pointerdown/touchend/click, пока контекст не запущен; пауза при сворачивании (visibilitychange + Telegram activated/deactivated).
// Эфир ?stream=1 — молчит всегда (там своя музыка и голос). Настройки — audioPrefs (localStorage bh_sfx / bh_mus).
const STREAM = new URLSearchParams(location.search).get('stream') === '1';
const LS = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const prefs = { sfx: LS.get('bh_sfx') !== '0', music: LS.get('bh_mus') !== '0' };
const listeners = new Set();

let ac = null, master = null, sfxBus = null, musicBus = null, duckG = null, slowLP = null, noiseBuf = null, shaperCurve = null, stairCurve = null, unlocked = false;
let active = 0;                 // сколько источников звучит (с задержанными)
const CAP = 40, HARD = 72;      // выше CAP режем приоритет <3, выше HARD — всё
const lastAt = {};              // анти-дребезг по имени звука

const isOffline = (a) => typeof a.startRendering === 'function';
function build() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  try { ac = new A({ latencyHint: 'interactive' }); } catch { ac = new A(); }
  const lim = ac.createDynamicsCompressor();
  lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
  const soft = ac.createWaveShaper(), sc = new Float32Array(2048);   // мягкий потолок после лимитера: выход не выше −0,7 dBFS
  for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1, m = Math.abs(x); sc[i] = m < 0.7 ? x : Math.sign(x) * (0.7 + 0.29 * Math.tanh((m - 0.7) / 0.29)); }
  soft.curve = sc;
  master = ac.createGain(); master.gain.value = 0.8; master.connect(lim); lim.connect(soft); soft.connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.gain.value = 1.6; sfxBus.connect(master);
  slowLP = ac.createBiquadFilter(); slowLP.type = 'lowpass'; slowLP.frequency.value = 18000; slowLP.Q.value = 0.7; slowLP.connect(master);
  duckG = ac.createGain(); duckG.gain.value = 1; duckG.connect(slowLP);
  musicBus = ac.createGain(); musicBus.gain.value = 0.22; musicBus.connect(duckG);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 1, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  shaperCurve = new Float32Array(1024); const n4 = Math.tanh(4);
  for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; shaperCurve[i] = Math.tanh(4 * x) / n4; }
  stairCurve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; stairCurve[i] = Math.round(x * 4) / 4; }   // «цифровой хруст» робота
  return ac;
}
// контекст для звука нужного вида; null — молчим (выключено, эфир, нет WebAudio, контекст ещё не разблокирован)
function ensure(kind = 'sfx') {
  if (STREAM) return null;
  if (kind === 'sfx' && !prefs.sfx) return null;
  if (kind === 'music' && !prefs.music) return null;
  if (!ac && !build()) return null;
  if (isOffline(ac)) return ac;
  if (ac.state !== 'running') { if (unlocked) ac.resume().catch(() => {}); return null; }   // не копим звуки в спящем контексте
  return ac;
}
function unlock() {
  if (STREAM || (!prefs.sfx && !prefs.music)) return;
  if (!ac && !build()) return;
  if (isOffline(ac)) return;
  if (ac.state !== 'running') ac.resume().then(() => listeners.forEach((f) => f('running'))).catch(() => {});
  if (!unlocked) { try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch {} unlocked = true; }
}
if (!STREAM) {
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach((e) => addEventListener(e, unlock, { capture: true, passive: true }));
  const sleep = () => { if (ac && !isOffline(ac) && ac.state === 'running') ac.suspend().catch(() => {}); };
  const wake = () => { if (ac && !isOffline(ac) && (prefs.sfx || prefs.music)) ac.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()));
  try { const tg = window.Telegram?.WebApp; tg?.onEvent?.('deactivated', sleep); tg?.onEvent?.('activated', wake); } catch {}
}

// ---- примитивы ----
const rp = (k = 0.04) => 1 + (Math.random() - 0.5) * 2 * k;   // случайная высота ±4%
function track(src, t, dur) { active++; src.onended = () => { active--; }; src.start(t); src.stop(t + dur + 0.03); }
function envG(t, vol, dur, a = 0.004) {
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur)); return g;
}
// тон: тип, частота от→до, длительность, громкость, задержка; o: lp (фильтр), q, vib [Гц, центы], shape ('tanh'|'stair'), a (атака), dest
function tone(type, f1, f2, dur, vol, delay = 0, o = {}) {
  const t = ac.currentTime + delay, osc = ac.createOscillator(), g = envG(t, vol, dur, o.a);
  osc.type = type; osc.frequency.setValueAtTime(Math.max(20, f1), t);
  if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  if (o.det) osc.detune.value = o.det;
  let node = osc;
  if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.detune); l.start(t); l.stop(t + dur + 0.03); }
  if (o.shape) { const ws = ac.createWaveShaper(); ws.curve = o.shape === 'stair' ? stairCurve : shaperCurve; node.connect(ws); node = ws; }
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q || 0.8; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + dur); node.connect(f); node = f; }
  node.connect(g); g.connect(o.dest || sfxBus); track(osc, t, dur);
}
// шум через фильтр: тип фильтра, частота от→до, Q; o.am — амплитудная модуляция [Гц] (рвётся ткань)
function nz(dur, vol, type = 'lowpass', f1 = 1200, f2 = f1, q = 0.8, delay = 0, o = {}) {
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; s.loopEnd = 1; s.playbackRate.value = rp(0.1);
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f1, t); if (f2 !== f1) f.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
  const a = o.a || 0.002;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur));
  s.connect(f); f.connect(g);
  if (o.am) { const am = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); am.gain.value = 0.5; l.type = 'square'; l.frequency.value = o.am; lg.gain.value = 0.5; l.connect(lg); lg.connect(am.gain); g.connect(am); am.connect(o.dest || sfxBus); l.start(t); l.stop(t + dur + 0.03); }
  else g.connect(o.dest || sfxBus);
  track(s, t, dur);
}
// «тук»: sine через tanh + средний слой triangle ×2 (для динамика телефона)
function thump(f1, f2, dur, vol, delay = 0) {
  tone('sine', f1, f2, dur, vol, delay, { shape: 'tanh' });
  tone('triangle', f1 * 2, f2 * 2, dur * 0.7, vol * 0.25, delay);
}
const click = (vol = 0.3, delay = 0) => nz(0.006, vol, 'highpass', 3000, 3000, 0.7, delay);
// звук-событие: имя (для анти-дребезга), приоритет 1..3, тело
function play(name, prio, fn) {
  if (!ensure('sfx')) return false;
  const now = performance.now();
  if (prio < 3 && lastAt[name] && now - lastAt[name] < 35) return false;
  if (active > HARD || (active > CAP && prio < 3)) return false;
  lastAt[name] = now; fn(); return true;
}
// ---- общие помощники ----
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
const note = (i) => 440 * Math.pow(2, (PENTA[Math.max(0, Math.min(i, PENTA.length - 1))] - 2) / 12);
const st = (f, s) => f * Math.pow(2, s / 12);
let chain = 0, chainAt = 0, slowOn = false;      // серия ударов: высота растёт
function bumpChain() { const n = performance.now(); chain = n - chainAt < 1200 ? Math.min(chain + 1, 12) : 0; chainAt = n; return chain; }
let duckTimer = 0;
function duck(ms = 150, depth = 0.5) {
  if (!ac || !duckG) return; const t = ac.currentTime;
  duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(depth, t, 0.01); duckG.gain.setTargetAtTime(1, t + ms / 1000, 0.15);
}
let boss = 'bear';
const GROWL = { bear: 85, whale: 60, rug: 140, fud: 110, gas: 95, paper: 180, pump: 160, bridge: 120, liq: 70, brrr: 100 };

// ---- удары KAI ----
function impactBody(kind, crit, k) {   // k — множитель высоты (серия)
  const r = rp() * k;
  switch (kind) {
    case 'jab':   click(0.3); nz(0.045, 0.4, 'bandpass', 2400 * r, 2000 * r, 1.2); thump(280 * r, 150 * r, 0.06, 0.4); break;
    case 'cross': click(0.32); nz(0.065, 0.48, 'bandpass', 1700 * r, 1300 * r, 1); thump(220 * r, 100 * r, 0.09, 0.52); break;
    case 'hook':  click(0.3); nz(0.07, 0.48, 'bandpass', 1300 * r, 1000 * r, 1); thump(200 * r, 90 * r, 0.11, 0.56); break;
    case 'kick':  nz(0.09, 0.5, 'lowpass', 1000 * r, 200, 0.8); thump(150 * r, 60, 0.13, 0.62); tone('triangle', 330 * r, 170 * r, 0.06, 0.2); break;
    case 'low':   nz(0.12, 0.18, 'highpass', 3000, 1000, 0.7); thump(130 * r, 55, 0.12, 0.52, 0.02); break;
    case 'slam':  click(0.35); nz(0.42, 0.7, 'lowpass', 500, 80, 0.8); thump(70, 32, 0.42, 0.8); nz(0.015, 0.15, 'highpass', 4000, 4000, 1, 0.08); duck(260, 0.3); break;
    case 'throw': nz(0.32, 0.6, 'lowpass', 700, 100, 0.8); thump(90, 40, 0.3, 0.72); [0.06, 0.11, 0.17].forEach((d) => nz(0.015, 0.15, 'highpass', 4000, 4000, 1, d)); duck(220, 0.35); break;
    default:      // big — тяжёлый общий
      click(0.35); nz(0.12, 0.55, 'bandpass', 1400 * r, 900 * r, 0.9); thump(170 * r, 55, 0.16, 0.75); tone('square', 110 * r, 55, 0.08, 0.1); duck(180, 0.4);
  }
  if (crit) critLayer();
}
function critLayer() { tone('triangle', 1568, 1568, 0.16, 0.16, 0.005); tone('sine', 3940, 3940, 0.12, 0.06, 0.005); nz(0.04, 0.2, 'highpass', 6000, 6000, 0.7); tone('sine', 2093, 2093, 0.12, 0.1, 0.04); }
const MOVE_KIND = { jab: 'jab', cross: 'cross', hook: 'hook', kick: 'kick', knee: 'kick', low: 'low', sweep: 'low', spin: 'big', upper: 'big', fly: 'big', slam: 'slam', throw: 'throw', rush: 'chain', super: 'chain', finish: 'chain' };
// материал босса — тонкий слой поверх удара
function material() {
  switch (boss) {
    case 'bear': nz(0.07, 0.18, 'lowpass', 500, 300, 0.8); break;
    case 'whale': nz(0.12, 0.18, 'bandpass', 600, 500, 2, 0, { am: 12 }); break;
    case 'paper': nz(0.06, 0.16, 'highpass', 4000, 4000, 0.7); break;
    case 'bridge': case 'pump': tone('square', 1400 * rp(0.2), 900, 0.03, 0.06); break;
    case 'liq': case 'brrr': tone('triangle', 1800, 1800, 0.08, 0.1); tone('sine', 4300, 4300, 0.06, 0.04); break;
    default:
  }
}

// ---- атаки боссов ----
function growl(f0, vol = 0.22) { tone('sawtooth', f0, f0 * 0.8, 0.28, vol, 0, { lp: 600, q: 2 }); nz(0.2, 0.15, 'lowpass', 400, 200, 0.8); }
const swish = (vol = 0.15, f1 = 800, f2 = 2500, dur = 0.15, delay = 0) => nz(dur, vol, 'bandpass', f1, f2, 2, delay, { a: dur * 0.4 });

export const sfx = {
  // ---- состояние ----
  get on() { return prefs.sfx; },
  setOn(v) { audioPrefs.set({ sfx: !!v }); return prefs.sfx; },
  toggle() { return this.setOn(!prefs.sfx); },
  setBoss(id) { if (id) boss = id; },
  // ---- поле match-3 ----
  swap() { play('swap', 1, () => tone('triangle', 520, 700, 0.06, 0.14)); },
  bad() { play('bad', 1, () => { tone('square', 180, 120, 0.12, 0.09, 0, { lp: 1400 }); }); },
  pop(cascade = 0) { play('pop', 1, () => { const f = note(cascade * 2); tone('sine', f, f * 1.5, 0.12, 0.22); tone('triangle', f * 2, f * 2, 0.08, 0.08, 0.03); }); },
  combo(n) {
    play('combo', 2, () => {
      const m = Math.min(n, 6);
      for (let i = 0; i < m; i++) { const f = note(chain + i + 2); tone('triangle', f, f, 0.12, 0.14, i * 0.055); tone('sine', f * 2, f * 2, 0.1, 0.05, i * 0.055); }
      if (n >= 3) { const f = note(chain + 2), d = m * 0.055; [0, 4, 7].forEach((s) => tone('sine', st(f, s), st(f, s), 0.35, 0.08, d)); }
      if (n >= 4) tone('sawtooth', 220, 440, 0.3, 0.06, m * 0.055, { lp: 1500 });
    });
  },
  // ---- старые вызовы удара (onImpact) ----
  hit(big) { play('hit', 3, () => { const k = Math.pow(2, bumpChain() / 12); impactBody(big ? 'big' : 'cross', false, k); material(); }); },
  crit() { play('crit', 3, () => { impactBody('big', true, 1); }); },
  critLayer() { play('critl', 3, critLayer); },   // только «кланк» крита — поверх sfx.move, когда удар уже прозвучал
  // ---- новые: приём KAI (зови на ударном ключе ev:'hit'; для шквала — на каждом ударе) ----
  move(name, o = {}) {
    if (name === 'block' || name === 'guard') return this.block();
    if (name === 'heal') return this.heal();
    if (name === 'charge') return this.charge();
    if (name === 'blast') return this.blast();
    if (name === 'grab') return play('grab', 2, () => { nz(0.03, 0.3, 'bandpass', 1000, 1000, 1); thump(180, 120, 0.04, 0.3); });
    if (name === 'zoom') return this.zoom(true);
    if (name === 'unzoom') return this.zoom(false);
    let kind = MOVE_KIND[name] || 'jab';
    play('hit', 3, () => {
      const c = bumpChain(), k = Math.pow(2, c / 12) * (slowOn ? 0.85 : 1);
      if (kind === 'chain') kind = o.big ? 'big' : ['jab', 'cross', 'hook', 'kick'][c % 4];
      if (o.big && kind !== 'slam' && kind !== 'throw') kind = 'big';
      impactBody(kind, o.crit, kind === 'big' || kind === 'slam' || kind === 'throw' ? 1 : k);
      if (name === 'upper') tone('triangle', 660, 1320, 0.08, 0.15, 0.01);
      material();
    });
  },
  // замах/свист (big — вертушка, прыжок, апперкот)
  whoosh(big) { play('whoosh', 1, () => (big ? swish(0.17, 600, 3200, 0.22) : swish(0.12, 700, 2600, 0.09))); },
  block() { play('block', 3, () => { tone('triangle', 1250, 1250, 0.22, 0.35); tone('sine', 3140, 3140, 0.18, 0.14); nz(0.02, 0.2, 'highpass', 5000, 5000, 0.7); }); },
  shield() { this.block(); },
  heal() { play('heal', 2, () => { [784, 988, 1175, 1568].forEach((f, i) => tone('sine', f, f, 0.15, 0.12, i * 0.045)); tone('sine', 523, 1047, 0.3, 0.08); }); },
  charge() { play('charge', 2, () => tone('sawtooth', 110, 440, 0.26, 0.25, 0, { lp: 400, lp2: 2400, q: 6 })); },
  blast() { play('blast', 3, () => { nz(0.16, 0.7, 'bandpass', 900, 600, 1); tone('square', 440, 110, 0.15, 0.2, 0, { lp: 2500 }); }); },
  // замедление шквала: музыка глохнет фильтром, удары ниже
  zoom(onz) {
    if (!ensure('sfx') && !ac) return; if (!slowLP) return; const t = ac.currentTime; slowOn = !!onz;
    slowLP.frequency.cancelScheduledValues(t); slowLP.frequency.setValueAtTime(slowLP.frequency.value, t);
    slowLP.frequency.exponentialRampToValueAtTime(onz ? 1200 : 18000, t + (onz ? 0.08 : 0.3));
    if (onz) play('riser', 2, () => { nz(0.4, 0.2, 'bandpass', 400, 4000, 4, 0, { a: 0.3 }); tone('sine', 60, 55, 0.4, 0.3, 0, { shape: 'tanh', a: 0.05 }); });
  },
  special() { play('special', 2, () => { tone('sawtooth', 220, 880, 0.3, 0.13, 0, { lp: 3000 }); nz(0.35, 0.35, 'lowpass', 3000, 300, 0.8, 0.05); }); },
  boom() { play('boom', 3, () => { nz(0.5, 0.65, 'lowpass', 900, 100, 0.8); thump(90, 35, 0.5, 0.8); duck(300, 0.3); }); },
  super() { play('super', 3, () => { tone('sawtooth', 110, 1760, 0.6, 0.15, 0, { lp: 800, lp2: 6000 }); for (let i = 0; i < 4; i++) nz(0.16, 0.4, 'lowpass', 2200, 400, 0.8, 0.25 + i * 0.12); duck(700, 0.35); }); },
  // ---- боссы ----
  bossWarn() { play('bwarn', 3, () => growl(GROWL[boss] || 100)); },
  bossAtk(style, id) {
    if (id) boss = id;
    play('batk', 3, () => {
      const f0 = GROWL[boss] || 100;
      switch (style) {
        case 'jump': tone('sine', 300, 700, 0.23, 0.14); growl(f0, 0.12); break;
        case 'spin': tone('sawtooth', 200, 800, 0.36, 0.2, 0, { lp: 2500, vib: [30, 60] }); break;
        case 'tele': tone('sine', 1200, 200, 0.15, 0.14); tone('sine', 200, 1200, 0.15, 0.14, 0.15); break;
        case 'dash': case 'chop': growl(f0, 0.14); swish(0.16, 800, 2500, 0.15, 0.12); break;
        case 'rug': nz(0.2, 0.5, 'bandpass', 3000, 2500, 1.5, 0, { am: 40 }); break;
        case 'rocket': nz(0.22, 0.3, 'lowpass', 300, 3000, 1, 0, { a: 0.15 }); tone('square', 1500, 400, 0.14, 0.06, 0.34, { lp: 3000 }); break;
        case 'shoot': growl(f0, 0.12); tone('square', f0 * 4, f0 * 2, 0.08, 0.08, 0.2, { lp: 2000 }); break;
        default: growl(f0);   // lunge
      }
    });
  },
  bossImpact(fx) {
    play('bimp', 3, () => {
      switch (fx) {
        case 'claw': swish(0.3, 2000, 800, 0.12); nz(0.03, 0.2, 'highpass', 5000, 5000, 0.7, 0.04); break;
        case 'stomp': thump(80, 35, 0.3, 0.8); nz(0.3, 0.5, 'lowpass', 500, 100, 0.8); duck(250, 0.35); break;
        case 'axe': swish(0.2, 900, 2500, 0.1); tone('triangle', 900, 900, 0.2, 0.2, 0.06); tone('sine', 2300, 2300, 0.15, 0.08, 0.06); nz(0.03, 0.2, 'highpass', 5000, 5000, 0.7, 0.06); break;
        case 'wave': tone('sine', 300, 600, 0.25, 0.2, 0, { vib: [20, 80] }); nz(0.2, 0.15, 'bandpass', 700, 500, 2); break;
        case 'plane': for (let i = 0; i < 4; i++) nz(0.09, 0.08, 'highpass', 4000, 3000, 0.7, i * 0.05); break;
        case 'bill': for (let i = 0; i < 4; i++) { tone('square', 2637, 2637, 0.05, 0.05, i * 0.05, { lp: 5000 }); nz(0.03, 0.1, 'highpass', 6000, 6000, 0.7, i * 0.05 + 0.02); } break;
        case 'bolt': for (let i = 0; i < 10; i++) tone('square', 1800 + (Math.random() - 0.5) * 1200, 1800, 0.018, 0.07, i * 0.015, { lp: 4000 }); break;
        case 'gas': nz(0.4, 0.22, 'highpass', 3000, 2500, 0.7, 0, { a: 0.05 }); break;
        case 'fog': tone('sine', 110, 110, 0.4, 0.16); tone('sine', 116, 116, 0.4, 0.16); break;
        case 'arrow': tone('square', 600, 1200, 0.1, 0.25, 0, { lp: 3000 }); break;
        case 'rug': nz(0.18, 0.5, 'bandpass', 2500, 1500, 1.5, 0, { am: 40 }); break;
        default: swish(0.25, 1800, 800, 0.12);
      }
    });
  },
  // удар босса долетел: blocked=true — щит забрал всё
  bossHit(blocked) {
    if (blocked) return this.block();
    play('bhit', 3, () => {
      tone('square', 220, 110, 0.12, 0.3, 0, { shape: 'stair', lp: 3000 }); nz(0.15, 0.45, 'bandpass', 1500, 900, 1); thump(120, 55, 0.15, 0.6); duck(200, 0.4);
    });
  },
  bossHitHeavy() { play('bhit2', 3, () => { this.bossHit(false); nz(0.3, 0.4, 'lowpass', 400, 80, 0.8); }); },
  // ---- конец боя ----
  ko() {
    play('ko', 3, () => {
      impactBody('big', false, 1); nz(0.7, 0.4, 'highpass', 2000, 2000, 0.7, 0.02);
      [0, 0.18, 0.36].forEach((d) => { tone('sine', 1046, 1046, 0.6, 0.2, d); tone('sine', 2887, 2887, 0.4, 0.08, d); tone('sine', 5650, 5650, 0.25, 0.04, d); });
      duck(900, 0.25);
    });
  },
  win() {
    play('win', 3, () => {
      [523, 659, 784, 1047].forEach((f, i) => { tone('square', f, f, 0.12, 0.08, i * 0.11, { lp: 4000 }); tone('triangle', f, f, 0.14, 0.18, i * 0.11); });
      [1047, 1319, 1568].forEach((f) => { tone('triangle', f, f, 0.7, 0.13, 0.44, { a: 0.01 }); tone('square', f, f, 0.6, 0.04, 0.44, { lp: 4000 }); });
      for (let i = 0; i < 6; i++) { const f = 2000 + Math.random() * 2000; tone('sine', f, f, 0.04, 0.06, 0.44 + Math.random() * 0.5); }
      duck(1200, 0.3);
    });
  },
  shutdown() { play('shutdown', 3, () => tone('sine', 800, 60, 0.7, 0.2)); },
  // поражение: робот гаснет сразу, «тромбон» через 640 мс (под баннер K.O.)
  lose() {
    play('lose', 3, () => {
      tone('sine', 800, 60, 0.7, 0.2);
      [392, 370, 349].forEach((f, i) => tone('sawtooth', f, f, 0.24, 0.15, 0.64 + i * 0.26, { lp: 900 }));
      tone('sawtooth', 330, 322, 0.8, 0.15, 0.64 + 3 * 0.26, { lp: 900, vib: [6, 12] });
      duck(2000, 0.3);
    });
  },
  card() { play('card', 2, () => { tone('triangle', 660, 1320, 0.15, 0.18); tone('sine', 1320, 1320, 0.3, 0.1, 0.12); }); },
  coin() { play('coin', 2, () => { tone('square', 988, 988, 0.06, 0.1, 0, { lp: 5000 }); tone('square', 1319, 1319, 0.18, 0.1, 0.06, { lp: 5000 }); }); },
  // ---- меню ----
  tap() { play('tap', 1, () => { tone('sine', 1200, 1200, 0.025, 0.2); tone('triangle', 2400, 2400, 0.015, 0.08); }); },
  go() { play('go', 2, () => { tone('sine', 523, 523, 0.15, 0.12); tone('sine', 784, 784, 0.15, 0.1); swish(0.08, 1000, 4000, 0.2); }); },
  locked() { play('locked', 1, () => { tone('square', 200, 200, 0.06, 0.1, 0, { lp: 1500 }); tone('square', 200, 200, 0.06, 0.1, 0.09, { lp: 1500 }); }); },
  chest() { play('chest', 2, () => { click(0.25); click(0.25, 0.07); for (let i = 0; i < 8; i++) { const f = st(988, i); tone('square', f, f * 1.33, 0.08, 0.07, 0.15 + i * 0.05, { lp: 5000 }); } }); },
  // ---- бонус-забег ----
  vcoin(streak = 0) { play('vcoin', 2, () => { const s = Math.min(Math.max(0, streak), 12); tone('square', st(988, s), st(988, s), 0.06, 0.11, 0, { lp: 5000 }); tone('square', st(1319, s), st(1319, s), 0.15, 0.11, 0.06, { lp: 5000 }); }); },
  vgold() { play('vgold', 3, () => { [1319, 1568, 2093].forEach((f, i) => tone('square', f, f, 0.1, 0.1, i * 0.06, { lp: 5000 })); nz(0.2, 0.1, 'highpass', 8000, 8000, 0.7, 0.1); tone('triangle', 2093, 2093, 0.3, 0.12, 0.18); }); },
  vrunner() { play('vrunner', 3, () => { tone('sine', 600, 1800, 0.12, 0.16); tone('square', 1319, 1319, 0.15, 0.1, 0.12, { lp: 5000 }); }); },
  vfud() { play('vfud', 3, () => { tone('square', 155, 155, 0.26, 0.12, 0, { lp: 1200 }); tone('square', 165, 165, 0.26, 0.12, 0, { lp: 1200 }); tone('square', 180, 120, 0.12, 0.08, 0.1, { lp: 1400 }); }); },
  vwave() { play('vwave', 2, () => { swish(0.1, 1000, 3000, 0.15); tone('triangle', 220, 440, 0.12, 0.12, 0.05); }); },
  vchestUp() { play('vchestup', 2, () => { tone('sine', 1568, 1568, 0.2, 0.12); tone('sine', 2093, 2093, 0.2, 0.1, 0.08); }); },
  vchest() { this.chest(); },
  tick(last) { play('tick', 2, () => tone('sine', last ? 1500 : 1000, last ? 1500 : 1000, 0.035, 0.3)); },
  vover() { play('vover', 2, () => tone('square', 1200, 900, 0.3, 0.18, 0, { lp: 3000 })); },
};

// ---- настройки: { sfx, music } ----
export const audioPrefs = {
  get() { return { sfx: prefs.sfx, music: prefs.music }; },
  set(p = {}) {
    if (typeof p.sfx === 'boolean') { prefs.sfx = p.sfx; LS.set('bh_sfx', p.sfx ? '1' : '0'); }
    if (typeof p.music === 'boolean') { prefs.music = p.music; LS.set('bh_mus', p.music ? '1' : '0'); }
    if (ac && !isOffline(ac)) { if (!prefs.sfx && !prefs.music) ac.suspend().catch(() => {}); else if (unlocked) ac.resume().catch(() => {}); }
    if (prefs.sfx || prefs.music) unlock();
    listeners.forEach((f) => f('prefs'));
    return this.get();
  },
  onChange(f) { listeners.add(f); return () => listeners.delete(f); },
};
// ядро для music.js
export const core = {
  STREAM,
  ensure,
  get ac() { return ac; },
  get out() { return musicBus; },
  get noise() { return noiseBuf; },
  get curve() { return shaperCurve; },
  get prefs() { return prefs; },
  duck,
  setBoss(id) { if (id) boss = id; },
  onChange(f) { listeners.add(f); },
  get active() { return active; },
};
export default sfx;
