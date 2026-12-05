// v16 (04.12, отдел арта): своя арена у каждого босса — по референсу владельца (game/refs/нравится-владельцу-2026-12-03.png):
// матовые угольные кубы, тонкий неон у основания, тёмная ночь, светятся только «живые» вещи. Без бликов и пластика.
// Набор тот же, что voxArena в fighters.js (башни из кубов, предмет над сценой, пол из двух рядов кубов, виньетка);
// у каждого босса меняются цвета, предмет в центре, пол и 1 дешёвый слой частиц.
//
// Подключение в fighters.js (createStage):
//   import { buildArena } from './arenas.js';
//   makeBg():   if (VOX) { arena = buildArena(opt.boss, b, W, H, { ground: ground(), coin: coinSpr() }); return c; }
//   draw():     после drawCoins(dt) →  arena?.anim(g, dt, clock);
//   drawCoins:  монеты из Станка только там, где он есть →  if (coinT <= 0 && arena?.printer !== false) { … }
// buildArena рисует статический фон ОДИН раз в переданный контекст (холст фона в CSS-пикселях, уже с scale(dpr)).
// anim(g, dt, t, st) — в кадре: ≤ 20 мелких фигур или готовых спрайтов, без shadowBlur и градиентов в кадре.
// st (необязательно): { phase: 'pump'|'dump' } — Памп-н-дамп, { danger: 0..1 } — Ликвидатор (HP KAI < 40%).
// Нет темы у босса — арена brrr (прежняя, Станок). ?arena=<id> — показать арену другого босса (проверка).

const PI = Math.PI;
const rnd = (a, b) => a + Math.random() * (b - a);
const hash = (i) => ((Math.sin(i * 127.1) * 43758.5453) % 1 + 1) % 1;   // стабильный «случайный» для фона (одинаковый при resize)
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

// ---- кубы ----
// P: top/left/right — матовые грани, edge — кромка верха, neon — линия у основания
const DARK = { top: '#151a24', left: '#0d1119', right: '#080a10', edge: 'rgba(0,240,255,.28)', neon: '#3ff6ff' };
function cube(b, cx, cy, s, h, P = DARK) {
  const t = s * .5;
  b.fillStyle = P.top; b.beginPath(); b.moveTo(cx, cy - t); b.lineTo(cx + s, cy); b.lineTo(cx, cy + t); b.lineTo(cx - s, cy); b.closePath(); b.fill();
  b.fillStyle = P.left; b.beginPath(); b.moveTo(cx - s, cy); b.lineTo(cx, cy + t); b.lineTo(cx, cy + t + h); b.lineTo(cx - s, cy + h); b.closePath(); b.fill();
  b.fillStyle = P.right; b.beginPath(); b.moveTo(cx, cy + t); b.lineTo(cx + s, cy); b.lineTo(cx + s, cy + h); b.lineTo(cx, cy + t + h); b.closePath(); b.fill();
  if (P.lit) return;
  b.strokeStyle = P.edge; b.lineWidth = 1; b.beginPath(); b.moveTo(cx - s, cy); b.lineTo(cx, cy - t); b.lineTo(cx + s, cy); b.moveTo(cx, cy + t); b.lineTo(cx, cy + t + h); b.stroke();
  if (!P.neon) return;
  const base = () => { b.beginPath(); b.moveTo(cx - s, cy + h); b.lineTo(cx, cy + t + h); b.lineTo(cx + s, cy + h); };
  const na = P.na ?? 1;   // v19: сила неона (плитки пола — слабее, поднятые кубы — ярче)
  b.strokeStyle = rgba(P.neon, .22 * na); b.lineWidth = 6 * (P.nw || 1); base(); b.stroke();
  b.strokeStyle = na >= 1 ? P.neon : rgba(P.neon, na); b.lineWidth = 1.6 * (P.nw || 1); base(); b.stroke();
}
const LIT = (top, left, right) => ({ top, left, right, lit: 1 });
const pal = (neon, o = {}) => ({ ...DARK, edge: rgba(neon, .26), neon, ...o });
// надпись на грани куба (изометрический сдвиг)
function faceText(b, txt, x, y, size, col, skew, stroke) {
  b.save(); b.translate(x, y); b.transform(1, skew, 0, 1, 0, 0); b.font = `900 ${Math.round(size)}px Unbounded, system-ui`; b.textAlign = 'center'; b.textBaseline = 'middle';
  if (stroke) { b.strokeStyle = col; b.lineWidth = Math.max(1.2, size * .08); b.strokeText(txt, 0, 0); } else { b.fillStyle = col; b.fillText(txt, 0, 0); }
  b.restore();
}
// мягкое пятно (спрайт один раз): туман, газ, свечение
const blobs = new Map();
function blob(col, a = 1) {
  const k = col + a; if (blobs.has(k)) return blobs.get(k);
  const z = 64, c = document.createElement('canvas'); c.width = c.height = z; const q = c.getContext('2d');
  const gr = q.createRadialGradient(z / 2, z / 2, 0, z / 2, z / 2, z / 2); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); q.fillStyle = gr; q.fillRect(0, 0, z, z);
  blobs.set(k, c); return c;
}

// ---- предметы над сценой (pr: центр верхней грани и полуширина, как PR() в fighters.js) ----
const PROPS = {
  brrr(b, pr) {   // Великий Печатный Станок: оранжевый куб со свитком (как в референсе)
    b.save(); b.shadowColor = '#ff5a14'; b.shadowBlur = pr.s * 1.2; cube(b, pr.x, pr.y, pr.s, pr.s * 1.2, LIT('#ff6a1f', '#e2470f', '#c23508')); b.restore();
    cube(b, pr.x, pr.y, pr.s, pr.s * 1.2, LIT('#ff6a1f', '#e2470f', '#c23508'));
    faceText(b, '₿', pr.x - pr.s * .5, pr.y + pr.s * .85, pr.s * .9, '#ffd34d', .5, true);
    b.fillStyle = '#9fdcff'; b.strokeStyle = '#2a6a9a'; b.lineWidth = 1;
    b.save(); b.translate(pr.x + pr.s * .55, pr.y + pr.s * .45); b.transform(1, -.5, 0, 1, 0, 0); b.fillRect(-pr.s * .3, 0, pr.s * .6, pr.s * .95); b.strokeRect(-pr.s * .3, 0, pr.s * .6, pr.s * .95);
    b.fillStyle = '#2a6a9a'; for (let k = 0; k < 4; k++) b.fillRect(-pr.s * .2, pr.s * (.18 + k * .17), pr.s * .4, Math.max(1, pr.s * .05)); b.restore();
  },
  bear(b, pr) {   // вмёрзший ₿-куб в ледяной глыбе + красные свечи вниз за ним
    const s = pr.s;
    for (let i = 0; i < 5; i++) { const x = pr.x - s * 2.6 + i * s * 1.3, y = pr.y - s * 1.2 + i * s * .55, h = s * (.5 + hash(i + 3) * .5);
      b.fillStyle = 'rgba(255,51,85,.55)'; b.fillRect(x - s * .16, y, s * .32, h); b.fillRect(x - 1, y - s * .25, 2, h + s * .5); }
    cube(b, pr.x, pr.y + s * .35, s * .55, s * .6, LIT('#ff6a1f', '#e2470f', '#c23508'));
    faceText(b, '₿', pr.x - s * .27, pr.y + s * .95, s * .42, '#ffd34d', .5);
    b.globalAlpha = .55; cube(b, pr.x, pr.y, s * 1.05, s * 1.35, LIT('#d8f0ff', '#8fc8ee', '#5e9fcc')); b.globalAlpha = 1;
    b.strokeStyle = 'rgba(230,248,255,.8)'; b.lineWidth = 1.2; b.beginPath(); b.moveTo(pr.x - s * 1.05, pr.y); b.lineTo(pr.x, pr.y - s * .52); b.lineTo(pr.x + s * 1.05, pr.y); b.stroke();
    b.strokeStyle = 'rgba(230,248,255,.45)'; b.beginPath(); b.moveTo(pr.x - s * .6, pr.y + s * .5); b.lineTo(pr.x - s * .3, pr.y + s * 1.0); b.lineTo(pr.x - s * .45, pr.y + s * 1.3); b.stroke();
  },
  fud(b, pr) {   // башня-громкоговоритель: два тёмных куба и рупор маджента
    const s = pr.s;
    cube(b, pr.x, pr.y + s * .9, s * .6, s * 1.4, pal('#ff2bd6')); cube(b, pr.x, pr.y + s * .2, s * .45, s * .7, pal('#ff2bd6'));
    b.fillStyle = '#2a0f2e'; b.strokeStyle = '#ff2bd6'; b.lineWidth = 1.6;
    b.beginPath(); b.moveTo(pr.x - s * .15, pr.y - s * .15); b.lineTo(pr.x - s * 1.2, pr.y - s * .75); b.lineTo(pr.x - s * 1.2, pr.y + s * .45); b.lineTo(pr.x - s * .15, pr.y + s * .25); b.closePath(); b.fill(); b.stroke();
    b.strokeStyle = 'rgba(255,43,214,.35)'; for (let k = 1; k <= 3; k++) { b.beginPath(); b.arc(pr.x - s * 1.25, pr.y - s * .15, s * .35 * k, PI * .7, PI * 1.3); b.stroke(); }
  },
  gas(b, pr) {   // колонка мемпула с табло комиссии
    const s = pr.s;
    cube(b, pr.x, pr.y, s * .7, s * 2.1, pal('#7cff4f'));
    b.fillStyle = '#04140a'; b.strokeStyle = '#7cff4f'; b.lineWidth = 1.4;
    b.save(); b.translate(pr.x - s * .62, pr.y + s * .55); b.transform(1, .5, 0, 1, 0, 0); b.fillRect(0, 0, s * .55, s * .5); b.strokeRect(0, 0, s * .55, s * .5);
    b.fillStyle = '#7cff4f'; b.font = `900 ${Math.round(s * .2)}px Unbounded, system-ui`; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('500', s * .275, s * .17); b.font = `700 ${Math.round(s * .11)}px system-ui`; b.fillText('sat/vB', s * .275, s * .37); b.restore();
    b.strokeStyle = '#2b4a2b'; b.lineWidth = s * .12; b.lineCap = 'round'; b.beginPath(); b.moveTo(pr.x + s * .45, pr.y + s * .9); b.quadraticCurveTo(pr.x + s * 1.3, pr.y + s * 1.1, pr.x + s * 1.1, pr.y + s * 2.2); b.stroke();
    b.strokeStyle = '#7cff4f'; b.lineWidth = 1.2; b.stroke(); b.lineCap = 'butt';
  },
  paper(b, pr) {   // стена экранов с падающим графиком
    const s = pr.s;
    for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) {
      const x = pr.x - s * 1.6 + k * s * 1.1, y = pr.y - s * .4 + r * s * .8, w = s, h = s * .7;
      b.fillStyle = '#12060a'; b.fillRect(x, y, w, h); b.strokeStyle = 'rgba(255,51,85,.7)'; b.lineWidth = 1.2; b.strokeRect(x, y, w, h);
      b.strokeStyle = '#ff3355'; b.lineWidth = 1.6; b.beginPath();
      for (let i = 0; i <= 6; i++) { const yy = y + h * (.2 + i / 6 * .65 + (hash(i + k * 7 + r * 13) - .5) * .18); i ? b.lineTo(x + w * i / 6, yy) : b.moveTo(x, yy); } b.stroke();
    }
  },
  whale(b, pr) {   // хвост кита из воды
    const s = pr.s * 1.15, x = pr.x - pr.s * .9, y = pr.y + s * .2;   // левее центра — не прячется за Китом
    b.fillStyle = '#0b1a30'; b.strokeStyle = 'rgba(0,240,255,.55)'; b.lineWidth = 1.6;
    b.beginPath(); b.moveTo(x - s * .25, y + s * 1.6); b.quadraticCurveTo(x - s * .2, y + s * .4, x, y);
    b.quadraticCurveTo(x - s * .9, y - s * .3, x - s * 1.6, y - s * 1.1); b.quadraticCurveTo(x - s * .8, y - s * .9, x, y - s * .25);
    b.quadraticCurveTo(x + s * .8, y - s * .9, x + s * 1.6, y - s * 1.1); b.quadraticCurveTo(x + s * .9, y - s * .3, x, y);
    b.quadraticCurveTo(x + s * .2, y + s * .4, x + s * .25, y + s * 1.6); b.closePath(); b.fill(); b.stroke();
  },
  pump(b, pr) {   // ракета-свеча и оранжевая луна
    const s = pr.s;
    b.fillStyle = '#ff9a1f'; b.beginPath(); b.arc(pr.x + s * 2.6, pr.y - s * .6, s * .7, 0, PI * 2); b.fill();
    b.fillStyle = 'rgba(0,0,0,.18)'; b.beginPath(); b.arc(pr.x + s * 2.4, pr.y - s * .4, s * .15, 0, PI * 2); b.arc(pr.x + s * 2.85, pr.y - s * .8, s * .1, 0, PI * 2); b.fill();
    faceText(b, '₿', pr.x + s * 2.6, pr.y - s * .6, s * .7, '#5a2a05', 0);
    const x = pr.x, top = pr.y - s * .8;
    b.fillStyle = '#1b3a22'; b.strokeStyle = '#3cff8a'; b.lineWidth = 1.6; b.fillRect(x - s * .3, top + s * .4, s * .6, s * 1.8); b.strokeRect(x - s * .3, top + s * .4, s * .6, s * 1.8);
    b.beginPath(); b.moveTo(x - s * .3, top + s * .4); b.lineTo(x, top - s * .1); b.lineTo(x + s * .3, top + s * .4); b.closePath(); b.fill(); b.stroke();
    b.fillRect(x - 1, top - s * .4, 2, s * .3);
    b.fillStyle = '#ff3355'; b.beginPath(); b.moveTo(x - s * .3, top + s * 1.8); b.lineTo(x - s * .55, top + s * 2.3); b.lineTo(x - s * .3, top + s * 2.2); b.fill();
    b.beginPath(); b.moveTo(x + s * .3, top + s * 1.8); b.lineTo(x + s * .55, top + s * 2.3); b.lineTo(x + s * .3, top + s * 2.2); b.fill();
  },
  bridge(b, pr) {   // обломки моста-цепи над разрывом
    const s = pr.s;
    b.lineWidth = s * .14; b.strokeStyle = '#0d2a33';
    const link = (x, y, a) => { b.save(); b.translate(x, y); b.rotate(a); b.beginPath(); b.ellipse(0, 0, s * .42, s * .22, 0, 0, PI * 2); b.stroke(); b.restore(); };
    for (const [x, y, a] of [[-2.4, .2, .1], [-1.85, .35, -.4], [-1.4, .7, .9], [2.4, .25, -.1], [1.9, .4, .5], [1.5, .8, -1]]) link(pr.x + x * s, pr.y + y * s, a);
    b.lineWidth = 2.2; b.strokeStyle = '#3ff6ff';
    for (const [x, y, a] of [[-2.4, .2, .1], [-1.85, .35, -.4], [-1.4, .7, .9], [2.4, .25, -.1], [1.9, .4, .5], [1.5, .8, -1]]) link(pr.x + x * s, pr.y + y * s, a);
  },
  rug(b, pr) {   // свёрнутый ковёр-рулон: торец-спираль и узор, как у ковра Раг-пуллера
    const s = pr.s, r = s * .62, w = s * 1.9, x = pr.x - w / 2, y = pr.y + s * .3;
    b.fillStyle = '#5a2a0c'; b.fillRect(x, y - r, w, r * 2);
    b.fillStyle = 'rgba(232,160,60,.75)'; for (let k = 0; k < 4; k++) { const cx = x + w * (k + .5) / 4; b.beginPath(); b.moveTo(cx, y - r * .7); b.lineTo(cx + r * .4, y); b.lineTo(cx, y + r * .7); b.lineTo(cx - r * .4, y); b.closePath(); b.fill(); }
    b.fillStyle = '#ff2bd6'; b.fillRect(x, y - r, w, 2); b.fillRect(x, y + r - 2, w, 2);
    b.fillStyle = '#3a1a08'; b.beginPath(); b.ellipse(x + w, y, r * .5, r, 0, 0, PI * 2); b.fill();
    b.strokeStyle = '#e8a03c'; b.lineWidth = 1.4; b.beginPath();
    for (let a = 0; a < PI * 7; a += .3) { const k = a / (PI * 7); const xx = x + w + Math.cos(a) * r * .5 * k, yy = y + Math.sin(a) * r * k; a ? b.lineTo(xx, yy) : b.moveTo(xx, yy); } b.stroke();
    b.strokeStyle = '#e8a03c'; b.lineWidth = 1; for (let k = 0; k < 6; k++) { const yy = y - r * .8 + k * r * .32; b.beginPath(); b.moveTo(x, yy); b.lineTo(x - s * .18, yy + 2); b.stroke(); }   // бахрома
  },
  liq(b, pr) {   // манометр со стрелкой в красной зоне и цепи
    const s = pr.s, x = pr.x, y = pr.y + s * .4, R = s * 1.05;
    b.strokeStyle = '#2a2f38'; b.lineWidth = s * .08; for (const dx of [-1.9, 1.9]) { b.beginPath(); b.moveTo(x + dx * s, 0); b.lineTo(x + dx * s, y + s); b.stroke(); }
    b.fillStyle = '#10131a'; b.beginPath(); b.arc(x, y, R, 0, PI * 2); b.fill(); b.strokeStyle = '#454c58'; b.lineWidth = 2; b.stroke();
    b.lineWidth = R * .16; b.strokeStyle = '#3cff8a'; b.beginPath(); b.arc(x, y, R * .78, PI * .8, PI * 1.35); b.stroke();
    b.strokeStyle = '#ffd34d'; b.beginPath(); b.arc(x, y, R * .78, PI * 1.35, PI * 1.75); b.stroke();
    b.strokeStyle = '#ff3355'; b.beginPath(); b.arc(x, y, R * .78, PI * 1.75, PI * 2.2); b.stroke();
    faceText(b, 'x100', x, y + R * .45, R * .28, '#ff3355', 0);
  },
};

// ---- темы: цвета, пол, частицы ----
const TH = {
  brrr:   { bg: '#04050a', glow: '#ff5a14', ga: .42, P: DARK, floor: 'coins', fx: 'notes' },
  bear:   { bg: '#04070c', glow: '#7fd8ff', ga: .22, P: pal('#7fd8ff', { top: '#a9c6dc', left: '#0e141c', right: '#080b11' }), floor: 'ice', fx: 'snow' },
  fud:    { bg: '#06040a', glow: '#ff2bd6', ga: .2, P: pal('#ff2bd6', { top: '#17111d' }), floor: 'cubes', fx: 'fog' },
  gas:    { bg: '#030805', glow: '#7cff4f', ga: .2, P: pal('#7cff4f', { top: '#121a14' }), floor: 'cubes', fx: 'gas' },
  paper:  { bg: '#080406', glow: '#ff3355', ga: .22, P: pal('#ff3355', { top: '#1a1216' }), floor: 'cubes', fx: 'paper' },
  whale:  { bg: '#02060c', glow: '#00a8ff', ga: .25, P: pal('#3ff6ff', { top: '#111b26' }), floor: 'water', fx: 'bubbles' },
  pump:   { bg: '#04050a', glow: '#3cff8a', ga: .18, P: pal('#3cff8a'), floor: 'cubes', fx: 'exhaust', pulse: 1 },
  bridge: { bg: '#03070a', glow: '#3ff6ff', ga: .16, P: pal('#3ff6ff'), floor: 'gap', fx: 'packets' },
  rug:    { bg: '#07040a', glow: '#b16cff', ga: .22, P: pal('#ff2bd6', { top: '#18101e' }), floor: 'rug', fx: 'motes' },
  liq:    { bg: '#080404', glow: '#ff3355', ga: .24, P: pal('#ff3355', { top: '#1a1414' }), floor: 'hazard', fx: 'alarm' },
};
export const ARENA_IDS = Object.keys(TH);

export function buildArena(bossId, b, W, H, opt = {}) {
  const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('arena');
  const id = TH[q] ? q : TH[bossId] ? bossId : 'brrr', th = TH[id], P = th.P;
  const gy = opt.ground ?? H * .93, u = Math.max(14, H * .075);
  const pr = { x: W * .5, y: H * .3, s: Math.max(16, H * .085) };
  // небо и свечение от предмета
  b.fillStyle = th.bg; b.fillRect(0, 0, W, H);
  const glow = b.createRadialGradient(pr.x, pr.y, pr.s * .5, pr.x, pr.y, H * .9);
  glow.addColorStop(0, rgba(th.glow, th.ga)); glow.addColorStop(.4, rgba(th.glow, th.ga * .25)); glow.addColorStop(1, rgba(th.glow, 0));
  b.fillStyle = glow; b.fillRect(0, 0, W, H);
  // v19 (05.12, стиль #4626): изометрическое поле тёмных кубов — дальние ряды ступенями, у ног ровно; неон циан по нижним
  // кромкам (у всех боссов — циан, тема босса — в свечении неба, предмете и частицах), на верхах — светящиеся монеты ₿
  const FP = { ...DARK, top: id === 'bear' ? '#1b2633' : '#121822', edge: 'rgba(63,246,255,.18)', neon: '#3ff6ff', na: .55 },
    FR = { ...FP, top: id === 'bear' ? '#22303f' : '#161d28', na: 1.25, nw: 1.25 };
  const s = u * .92, fTop = gy - u * 3.6;
  // дальние башни-стопки из кубов (за полем)
  for (let i = 0, x = -u * .5; x < W + u; i++, x += u * 2.3) {
    const h = H * (.1 + hash(i + 3) * .3); cube(b, x, fTop - h + u * .2, u * 1.05, h + u, { ...FR, top: DARK.top, na: .9 });
  }
  (PROPS[id] || PROPS.brrr)(b, pr);
  // отсвет предмета на поле (оранжевый у Станка, цвет темы у остальных)
  const rf = b.createRadialGradient(pr.x, fTop + u, 0, pr.x, fTop + u, W * .45);
  rf.addColorStop(0, rgba(th.glow, th.ga * .9)); rf.addColorStop(1, rgba(th.glow, 0));
  const gapL = W * .4, gapR = W * .6;
  let k = 0;
  for (let r = 0, y = fTop; y < H + s; r++, y += s * .5) {
    const far = Math.max(0, Math.min(1, (gy - u * .9 - y) / (gy - u * .9 - fTop)));   // 1 — дальний ряд, 0 — у ног
    for (let x = (r % 2 ? s : 0) - s; x < W + s * 2; x += s * 2) {
      k++;
      if (th.floor === 'gap' && x > gapL && x < gapR && y > gy - u * 1.2) continue;
      if (th.floor === 'water' && y > gy + u * .1) continue;
      const lift = far > .05 ? Math.round(hash(k * 3.17) * 3 * far) * s * .45 : 0;
      cube(b, x, y - lift, s, lift + s * .02, lift ? FR : FP);
      if (opt.coin && far > .12 && hash(k * 7.73) < .16) b.drawImage(opt.coin, x - s * .42, y - lift - s * .62, s * .84, s * .84);
    }
    if (r === 1) { b.fillStyle = rf; b.fillRect(0, 0, W, H); }
  }
  if (th.floor === 'gap') {   // разрыв моста: бездна и обрывки неона по краям
    b.fillStyle = '#000'; b.fillRect(gapL + u * .2, gy - u * .2, gapR - gapL - u * .4, H);
    b.strokeStyle = '#3ff6ff'; b.lineWidth = 1.4; b.setLineDash([4, 5]); b.beginPath(); b.moveTo(gapL + u * .2, gy - u * .3); b.lineTo(gapR - u * .2, gy - u * .3); b.stroke(); b.setLineDash([]);
  }
  if (th.floor === 'water') {   // вода у ног: тёмная полоса и волна циан
    const wy = gy + u * .2; b.fillStyle = '#061624'; b.fillRect(0, wy, W, H - wy);
    b.strokeStyle = 'rgba(0,240,255,.5)'; b.lineWidth = 1.4; b.beginPath(); for (let x = 0; x <= W; x += 6) { const y = wy + Math.sin(x * .07) * 2; x ? b.lineTo(x, y) : b.moveTo(x, y); } b.stroke();
  }
  if (th.floor === 'rug') {   // ковёр по верхнему ряду пола (узор как у ковра босса) — его «выдернут»
    const y0 = gy - u * .55, y1 = gy + u * .05, m = (y0 + y1) / 2, hh = (y1 - y0) / 2;
    b.fillStyle = 'rgba(70,30,10,.95)'; b.fillRect(0, y0, W, y1 - y0);
    b.fillStyle = 'rgba(232,160,60,.6)'; for (let x = 0; x < W + u; x += u * 1.1) { b.beginPath(); b.moveTo(x, m - hh * .75); b.lineTo(x + hh * .75, m); b.lineTo(x, m + hh * .75); b.lineTo(x - hh * .75, m); b.closePath(); b.fill(); }
    b.fillStyle = '#ff2bd6'; b.fillRect(0, y0, W, 1.5); b.fillRect(0, y1 - 1.5, W, 1.5);
  }
  if (th.floor === 'hazard') {   // жёлто-чёрная кромка плит
    const y = gy + u * .32, hh = Math.max(4, u * .22); b.save(); b.beginPath(); b.rect(0, y, W, hh); b.clip();
    b.fillStyle = '#1a1400'; b.fillRect(0, y, W, hh); b.fillStyle = '#ffc400';
    for (let x = -hh; x < W + hh; x += hh * 2) { b.beginPath(); b.moveTo(x, y + hh); b.lineTo(x + hh, y); b.lineTo(x + hh * 2, y); b.lineTo(x + hh, y + hh); b.fill(); }
    b.restore();
  }
  if (th.floor === 'ice') {   // иней на плитах: светлые сколы
    b.fillStyle = 'rgba(220,240,255,.55)'; for (let i = 0; i < 14; i++) { const x = hash(i + 1) * W, y = gy - u * .3 + hash(i + 9) * u * .5; b.fillRect(x, y, u * .3, 1.5); }
  }
  if (th.floor === 'coins' && opt.coin) for (let i = 0; i < 7; i++) { const x = (i * 0.151 + 0.06) % 1 * W, y = gy - u * .1 + ((i * 13) % 3) * 4; b.drawImage(opt.coin, x - u * .35, y - u * .35, u * .7, u * .7); }
  const v = b.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, W * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)');
  b.fillStyle = v; b.fillRect(0, 0, W, H);

  // ---- живой слой (в кадре) ----
  const P0 = [];   // частицы темы: x, y, vx, vy, s, a, t
  const N = { snow: 14, fog: 6, gas: 8, paper: 9, bubbles: 10, exhaust: 8, packets: 6, motes: 10, alarm: 0, notes: 4 }[th.fx] || 0;
  const spawn = (p, first) => {
    switch (th.fx) {
      case 'snow': return Object.assign(p, { x: rnd(0, W), y: first ? rnd(0, gy) : -4, vx: rnd(-6, 6), vy: rnd(14, 30), s: rnd(1.2, 2.6), a: rnd(.5, .9) });
      case 'fog': return Object.assign(p, { x: first ? rnd(-W * .2, W) : -W * .4, y: gy - rnd(-u * .2, u * 1.6), vx: rnd(6, 14), vy: 0, s: rnd(W * .35, W * .6), a: rnd(.25, .4) });
      case 'gas': return Object.assign(p, { x: pr.x + pr.s * 1.1 + rnd(-6, 6), y: gy - rnd(0, u), vx: rnd(-10, 10), vy: -rnd(10, 22), s: rnd(u * .8, u * 1.4), a: .5, t: first ? rnd(0, 3) : 0 });
      case 'paper': return Object.assign(p, { x: rnd(0, W), y: first ? rnd(0, gy) : -8, vx: rnd(-12, 12), vy: rnd(18, 34), s: rnd(4, 7), a: rnd(0, PI * 2) });
      case 'bubbles': return Object.assign(p, { x: rnd(0, W), y: first ? rnd(gy * .5, H) : H + 4, vx: 0, vy: -rnd(12, 26), s: rnd(1.4, 3), a: rnd(0, PI * 2) });
      case 'exhaust': return Object.assign(p, { x: pr.x + rnd(-3, 3), y: pr.y + pr.s * 1.5, vx: rnd(-14, 14), vy: rnd(30, 60), s: rnd(1.5, 3), a: 1, t: first ? rnd(0, .8) : 0 });
      case 'packets': return Object.assign(p, { x: first ? rnd(0, W) : gapL - u, y: gy - u * rnd(.6, 2.2), vx: rnd(40, 70), vy: 0, s: rnd(2.5, 4), a: 1 });
      case 'motes': return Object.assign(p, { x: rnd(0, W), y: rnd(gy - u * 3, gy), vx: rnd(-5, 5), vy: -rnd(3, 8), s: rnd(1, 2.2), a: rnd(0, PI * 2) });
      case 'notes': return Object.assign(p, { x: pr.x + rnd(-pr.s, pr.s), y: first ? rnd(pr.y, gy) : pr.y + pr.s * 1.5, vx: rnd(-20, 20), vy: rnd(14, 26), s: rnd(5, 8), a: rnd(0, PI * 2) });
    }
    return p;
  };
  for (let i = 0; i < N; i++) P0.push(spawn({ t: 0 }, true));
  const fogS = blob(th.glow === '#ff2bd6' ? '#3a2448' : '#203040', 1), gasS = blob('#7cff4f', .6);
  let tAcc = 0;

  function anim(g, dt, t = 0, st = {}) {
    tAcc += dt;
    for (const p of P0) {
      p.t = (p.t || 0) + dt; p.x += p.vx * dt; p.y += p.vy * dt;
      switch (th.fx) {
        case 'snow':
          p.x += Math.sin(tAcc * 1.3 + p.s * 3) * 4 * dt; if (p.y > gy) spawn(p);
          g.fillStyle = `rgba(225,242,255,${p.a})`; g.fillRect(p.x, p.y, p.s, p.s); break;
        case 'fog':
          if (p.x - p.s > W) spawn(p);
          g.globalAlpha = p.a; g.drawImage(fogS, p.x - p.s, p.y - p.s * .35, p.s * 2, p.s * .7); g.globalAlpha = 1; break;
        case 'gas': {
          if (p.t > 3) spawn(p); const k = p.t / 3, s = p.s * (.6 + k);
          g.globalAlpha = .5 * (1 - k); g.drawImage(gasS, p.x - s / 2, p.y - s / 2, s, s); g.globalAlpha = 1; break; }
        case 'paper':
          if (p.y > gy + 4) spawn(p); p.a += dt * 3;
          g.fillStyle = 'rgba(235,235,225,.8)'; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.abs(Math.cos(p.a * .7)) + .2); g.fillRect(-p.s / 2, -p.s * .65, p.s, p.s * 1.3); g.restore(); break;
        case 'bubbles':
          p.x += Math.sin(tAcc * 2 + p.a) * 6 * dt; if (p.y < gy - u * 3) spawn(p);
          g.strokeStyle = 'rgba(120,230,255,.55)'; g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, p.s, 0, PI * 2); g.stroke(); break;
        case 'exhaust': {
          if (p.t > .8) spawn(p); const k = p.t / .8;
          g.fillStyle = k < .4 ? '#ffd34d' : '#ff6a1f'; g.globalAlpha = 1 - k; g.fillRect(p.x, p.y, p.s, p.s); g.globalAlpha = 1; break; }
        case 'packets':
          if (p.x > gapR + u) spawn(p);
          g.fillStyle = 'rgba(63,246,255,.85)'; g.fillRect(p.x, p.y, p.s, p.s); g.fillStyle = 'rgba(63,246,255,.25)'; g.fillRect(p.x - p.s * 3, p.y + p.s * .3, p.s * 3, p.s * .4); break;
        case 'motes':
          if (p.y < gy - u * 3.5) spawn(p);
          g.fillStyle = `rgba(255,43,214,${.35 + .35 * Math.sin(tAcc * 3 + p.a)})`; g.fillRect(p.x, p.y, p.s, p.s); break;
        case 'notes':
          if (p.y > gy) spawn(p); p.a += dt * 2.5;
          g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(Math.abs(Math.cos(p.a)) + .15, 1);
          g.fillStyle = '#9fdcff'; g.fillRect(-p.s, -p.s * .5, p.s * 2, p.s); g.fillStyle = '#2a6a9a'; g.fillRect(-p.s * .6, -1, p.s * 1.2, 2); g.restore(); break;
      }
    }
    if (th.fx === 'bridge' || th.fx === 'packets') {   // глитч-полоса раз в ~2 с
      const ph = tAcc % 2.2; if (ph < .08) { g.fillStyle = 'rgba(63,246,255,.12)'; g.fillRect(0, H * (.2 + hash(Math.floor(tAcc)) * .5), W, 3); }
    }
    if (th.pulse) {   // Памп-н-дамп: неон дышит зелёным на «памп», красным на «дамп»
      const red = st.phase === 'dump'; g.fillStyle = red ? 'rgba(255,51,85,.08)' : 'rgba(60,255,138,.05)';
      g.globalAlpha = .6 + .4 * Math.sin(tAcc * 3); g.fillRect(0, gy - u * .4, W, H - gy + u * .4); g.globalAlpha = 1;
    }
    if (th.fx === 'alarm') {   // Ликвидатор: стрелка манометра дрожит, при опасности — красная пульсация
      const R = pr.s * 1.05, cx = pr.x, cy = pr.y + pr.s * .4, d = Math.min(1, st.danger || 0);
      const a = PI * (1.85 + d * .3) + Math.sin(tAcc * 23) * .03 * (1 + d * 3);
      g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R * .8, cy + Math.sin(a) * R * .8); g.stroke();
      g.fillStyle = '#ff3355'; g.fillRect(cx - 2, cy - 2, 4, 4);
      const pul = (.04 + d * .14) * (.5 + .5 * Math.sin(tAcc * (4 + d * 6)));
      g.fillStyle = `rgba(255,30,60,${pul})`; g.fillRect(0, 0, W, H * .18);
    }
  }
  return { id, printer: id === 'brrr', prop: pr, anim };
}
