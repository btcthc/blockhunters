// Процедурная музыка BITCOIN HUNTERS (v16, 04.12): петля 4 такта на WebAudio, 0 КБ трафика.
// Гармония Am–F–C–G, своя тональность у каждого босса, напряжение (HP босса <30%) добавляет малый барабан и открывает фильтр.
// Режимы: 'menu' — 88 BPM, только подклад и тихое арпеджио; 'fight' — 124 BPM, всё; 'vault' — 140 BPM, бочка+хэт+бас.
// Выход — musicBus из sfx.js (там же приглушение под удары и лимитер). Эфир ?stream=1 — молчит.
import { core, audioPrefs } from './sfx.js';

const TR = { bear: 0, whale: -2, rug: 3, fud: 1, gas: 5, paper: 7, pump: 4, bridge: 2, liq: -3, brrr: -5 };
const CH = [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']];        // Am F C G (полутоны от A)
const BASS = [0, 0, 12, 0, 7, 0, 12, 7];                     // восьмые
const ARP = [0, 1, 2, 3, 2, 1, 3, 2];                        // индексы: 0,1,2 — трезвучие, 3 — октава
const MODES = { menu: { bpm: 88, vol: 1 }, fight: { bpm: 124, vol: 1 }, vault: { bpm: 140, vol: 0.9 } };

let mode = null, bossId = null, tr = 0, tense = 0, timer = 0, nextT = 0, stepN = 0, out = null, playing = false;
const hz = (semi) => 110 * Math.pow(2, (semi + tr) / 12);    // от A2
const chordTones = (r, q) => [r, r + (q === 'm' ? 3 : 4), r + 7, r + 12];

function env(ac, g, t, vol, a, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function osc(ac, type, f, t, dur, vol, o = {}) {
  const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.setValueAtTime(f, t);
  if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.slide || dur));
  if (o.det) s.detune.value = o.det;
  let n = s;
  if (o.shape) { const ws = ac.createWaveShaper(); ws.curve = core.curve; n.connect(ws); n = ws; }
  if (o.lp) { const f1 = ac.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.value = o.lp; f1.Q.value = o.q || 0.8; n.connect(f1); n = f1; }
  env(ac, g, t, vol, o.a || 0.005, dur); n.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
}
function noise(ac, t, dur, vol, type, f, q = 0.8) {
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = core.noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  env(ac, g, t, vol, 0.002, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
}
// один шаг (16-я): bar 0..3, s 0..15
function step(ac, i, t, sp) {
  const bar = (i >> 4) & 3, s = i & 15, [r, q] = CH[bar], ct = chordTones(r, q), m = mode, hot = tense >= 0.6;
  const lpOpen = 1200 + tense * 2600;
  if (m === 'menu') {
    if (s === 0) ct.slice(0, 3).forEach((n) => { osc(ac, 'sawtooth', hz(n + 12), t, sp * 16 + 1, 0.05, { lp: 1000, a: 0.4, det: -7 }); osc(ac, 'sawtooth', hz(n + 12), t, sp * 16 + 1, 0.05, { lp: 1000, a: 0.4, det: 7 }); });
    if (s % 2 === 0) osc(ac, 'triangle', hz(ct[ARP[(s >> 1) & 7]] + 24), t, sp * 1.8, 0.07, { lp: 2500 });
    if (s === 0 || s === 8) osc(ac, 'sine', hz(r < 6 ? r : r - 12) * 2, t, sp * 7, 0.18, { a: 0.02 });
    return;
  }
  // бочка
  const kick = s === 0 || s === 8 || (m === 'vault' && (s === 4 || s === 12)) || (tense >= 0.4 && (s === 4 || s === 12)) || (hot && s === 14 && bar & 1);
  if (kick) osc(ac, 'sine', 150, t, 0.13, 0.55, { f2: 48, slide: 0.08, shape: 1, a: 0.002 });
  // хэт
  if (s % 4 === 2) noise(ac, t, 0.03, 0.11, 'highpass', 8000);
  else if ((hot || m === 'vault') && s % 2 === 1) noise(ac, t, 0.02, 0.05, 'highpass', 9000);
  // малый на напряжении
  if (hot && (s === 4 || s === 12)) { noise(ac, t, 0.12, 0.22, 'bandpass', 1800, 0.9); osc(ac, 'triangle', 190, t, 0.06, 0.12); }
  // бас: восьмые (16-е на напряжении или в конце забега)
  const b16 = hot;
  if (s % 2 === 0 || b16) { const e = (s >> 1) & 7; osc(ac, 'sawtooth', hz(r + BASS[e]), t, sp * (b16 ? 0.9 : 1.6), 0.22, { lp: 700 + tense * 500, q: 4 }); }
  // подклад
  if (m === 'fight' && s === 0) ct.slice(0, 3).forEach((n) => osc(ac, 'sawtooth', hz(n + 12), t, sp * 16, 0.03, { lp: lpOpen * 0.8, a: 0.3, det: n % 2 ? 7 : -7 }));
  // арпеджио
  if (m === 'fight' || tense > 0.3) osc(ac, 'square', hz(ct[ARP[s & 7]] + 24), t, sp * 0.8, 0.04, { lp: lpOpen + 400 });
}
function schedule(until) {
  const ac = core.ac; if (!ac || !mode) return;
  const sp = 60 / MODES[mode].bpm / 4;
  if (nextT < ac.currentTime - 0.2) nextT = ac.currentTime + 0.05;   // после сна не догоняем
  while (nextT < until) { step(ac, stepN, nextT, sp); stepN = (stepN + 1) % 64; nextT += sp; }
}
function tickLoop() {
  const ac = core.ensure('music'); if (!ac) return;
  if (!out) connectOut();
  schedule(ac.currentTime + 0.12);
}
function connectOut() {
  const ac = core.ac; if (!ac || out) return;
  out = ac.createGain(); out.gain.value = 0; out.connect(core.out);
}
function fadeTo(v, sec) { const ac = core.ac; if (!ac || !out) return; const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(v, t + sec); }
function run() {
  if (core.STREAM || !core.prefs.music || !mode) return;
  if (!core.ensure('music') && !core.ac) { if (!timer) timer = setInterval(tickLoop, 25); return; }   // ждём разблокировки
  connectOut(); if (!out) return;
  if (!playing) { nextT = core.ac.currentTime + 0.06; stepN = 0; }
  playing = true; fadeTo(MODES[mode].vol, 0.6);
  if (!timer) timer = setInterval(tickLoop, 25);
}
function halt(sec = 0.4) {
  fadeTo(0, sec); playing = false;
  if (timer) { clearInterval(timer); timer = 0; }
}

export const music = {
  // mode: 'menu' | 'fight' | 'vault'; bossId — для тональности боя
  start(m = 'menu', id) {
    if (!MODES[m]) m = 'menu';
    if (id) { core.setBoss(id); }
    const same = m === mode && (id || null) === bossId && playing;
    mode = m; bossId = id || null; tr = m === 'fight' ? (TR[id] || 0) : m === 'vault' ? 2 : 0;
    if (m !== 'fight') tense = 0;
    if (!same) { if (playing) { playing = false; } run(); }
  },
  // 0..1: 0 — спокойно, ≥0.4 — бочка чаще, ≥0.6 — малый, бас 16-ми, фильтр открыт (HP босса <30% → 1)
  tension(k) { tense = Math.max(0, Math.min(1, +k || 0)); },
  duck(ms = 150) { core.duck(ms, 0.45); },
  stop(sec = 0.4) { halt(sec); mode = null; },
  setOn(v) { audioPrefs.set({ music: !!v }); if (!v) halt(0.2); else if (mode) run(); return core.prefs.music; },
  get on() { return core.prefs.music; },
  get mode() { return mode; },
  // для офлайн-проверки: расписать до времени t (сек)
  _render(m, id, k, until) { mode = m; bossId = id; tr = m === 'fight' ? (TR[id] || 0) : 0; tense = k; out = null; connectOut(); out.gain.value = MODES[m].vol; nextT = 0.02; stepN = 0; schedule(until); },
};
// разблокировали контекст — если режим уже задан, начинаем
core.onChange((why) => { if (why === 'running' && mode && core.prefs.music) run(); });
export default music;
