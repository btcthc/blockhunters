// Звук боя (03.12): всё синтезом WebAudio — без файлов, ~0 КБ трафика.
// Звучит только после первого касания (правило браузеров). Выключатель — кнопка 🔊 в бою (localStorage bh_sfx).
// В эфире (?stream=1) молчит. Каждый звук — 1–3 осциллятора по 0,05–0,6 с; одновременно не больше 8 голосов.
let ac = null, master = null, on = true, voices = 0;
try { on = localStorage.getItem('bh_sfx') !== '0'; } catch {}
if (new URLSearchParams(location.search).get('stream') === '1') on = false;

function ctx() {
  if (!on) return null;
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ac = new A(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
addEventListener('pointerdown', () => { if (on) ctx(); }, { once: true });

// один «голос»: тип волны, частота от→до, длительность, громкость
function tone(type, f1, f2, dur, vol = 0.3, delay = 0) {
  const a = ctx(); if (!a || voices > 8) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); voices++; o.onended = () => voices--;
}
// шум (удар, взрыв): короткий буфер белого шума через фильтр
let noiseBuf = null;
function noise(dur, vol = 0.3, freq = 1200, delay = 0) {
  const a = ctx(); if (!a || voices > 8) return;
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 0.6, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(120, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur); voices++; s.onended = () => voices--;
}
// пентатоника: каскады звучат всё выше
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const note = (i) => 440 * Math.pow(2, (PENTA[Math.min(i, PENTA.length - 1)] - 2) / 12);

export const sfx = {
  get on() { return on; },
  toggle() { on = !on; try { localStorage.setItem('bh_sfx', on ? '1' : '0'); } catch {} if (on) ctx(); return on; },
  swap() { tone('triangle', 520, 700, 0.06, 0.12); },
  bad() { tone('square', 180, 120, 0.12, 0.08); },
  pop(cascade = 0) { const f = note(cascade * 2); tone('sine', f, f * 1.5, 0.12, 0.22); tone('triangle', f * 2, f * 2, 0.08, 0.08, 0.03); },
  hit(big) { noise(big ? 0.28 : 0.14, big ? 0.5 : 0.32, big ? 2600 : 1600); tone('sine', big ? 150 : 200, 50, big ? 0.25 : 0.14, big ? 0.5 : 0.3); },
  crit() { tone('square', 880, 1760, 0.1, 0.12); noise(0.3, 0.45, 3500); },
  combo(n) { for (let i = 0; i < Math.min(n, 5); i++) tone('square', note(3 + i * 2), note(3 + i * 2), 0.07, 0.07, i * 0.045); },
  special() { tone('sawtooth', 220, 880, 0.3, 0.14); noise(0.35, 0.35, 3000, 0.05); },
  boom() { noise(0.5, 0.6, 900); tone('sine', 90, 35, 0.5, 0.55); },
  coin() { tone('square', 988, 988, 0.06, 0.1); tone('square', 1319, 1319, 0.18, 0.1, 0.06); },
  shield() { tone('triangle', 600, 900, 0.18, 0.14); },
  heal() { tone('sine', 523, 784, 0.25, 0.14); tone('sine', 659, 1047, 0.25, 0.08, 0.05); },
  bossWarn() { tone('sawtooth', 110, 90, 0.25, 0.16); },
  bossHit(blocked) { if (blocked) { tone('triangle', 900, 600, 0.15, 0.2); return; } noise(0.35, 0.55, 700); tone('square', 120, 60, 0.3, 0.25); },
  super() { tone('sawtooth', 110, 1760, 0.6, 0.16); for (let i = 0; i < 4; i++) noise(0.16, 0.4, 2200, 0.25 + i * 0.12); },
  win() { [0, 4, 7, 12, 16].forEach((s, i) => tone('square', 523 * Math.pow(2, s / 12), 523 * Math.pow(2, s / 12), i === 4 ? 0.5 : 0.12, 0.1, i * 0.1)); },
  lose() { [7, 4, 0, -5].forEach((s, i) => tone('triangle', 392 * Math.pow(2, s / 12), 392 * Math.pow(2, s / 12) * 0.98, 0.25, 0.14, i * 0.18)); },
  card() { tone('triangle', 660, 1320, 0.15, 0.14); tone('sine', 1320, 1320, 0.3, 0.08, 0.12); },
};
export default sfx;
