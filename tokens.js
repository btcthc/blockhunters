// Шарики поля боя (01.12): настоящие логотипы (media/logos/<id>.webp — Bitcoin, DMT-NAT, TAP, Trac, Ordinals) в глянцевом
// шарике с цветной кромкой (цвет — brand.js). Пока логотип не загрузился — запасной шарик с тикером.
// Персонажи-архетипы Ordinals (мартышка, кот, кукла) — наша пиксель-воксельная отрисовка: каждый пиксель — куб с бликом.
// Буквы в картах: c — цвет значка, l — светлее, d — темнее, w — белый, k — чернила, o — оранжевый ₿, m — маджента, y — жёлтый.
import { BRAND } from './brand.js';

const PX = {
  btc: [
    '....c..c....',
    '..ccccccc...',
    '..ccl...cc..',
    '..cc....cc..',
    '..cc...cc...',
    '..cccccc....',
    '..cc....cc..',
    '..cc.....cc.',
    '..cc.....cc.',
    '..cc....cc..',
    '..ccccccc...',
    '....c..c....',
  ],
  tap: [
    '....kk......',
    '...kwlk.....',
    '...kllk.....',
    '...kllkkk...',
    '.c.kllkllkk.',
    'c..klllllllk',
    'c.kkllllllk.',
    '.kllklllllk.',
    '.kllllllllk.',
    '..kllllllk..',
    '...kllllk...',
    'cc..kkkk..cc',
  ],
  trac: [
    '.....cc.....',
    '....clwc....',
    '....clll....',
    '.....cc.....',
    '....d..d....',
    '...d....d...',
    '..d......d..',
    '.cc..dd..cc.',
    'clwcdddddlwc',
    'cllc....cllc',
    '.cc......cc.',
    '............',
  ],
  gator: [
    '............',
    '..dd........',
    '.dwkd.......',
    '.dkkd.......',
    'dcccccccccc.',
    'clllllllllcd',
    'cllllllllllc',
    'wkwkwkwkwkwk',
    'cdddddddddd.',
    'cllllllllld.',
    '.ccccccccc..',
    '..d..d......',
  ],
  ord: [
    '....cccc....',
    '..cc....cc..',
    '.c........c.',
    '.c..llll..c.',
    'c..llwwll..c',
    'c..lwwwwl..c',
    'c..lwwwwl..c',
    'c..llwwll..c',
    '.c..llll..c.',
    '.c........c.',
    '..cc....cc..',
    '....cccc....',
  ],
  // персонажи Ordinals (наши архетипы)
  ape: [
    '...dddddd...',
    '..dccccccd..',
    '.dcllccllcd.',
    'dcllllllllcd',
    'dclwkllwklcd',
    'ldclllllllcl',
    'lldlllllldll',
    '.dllkllklld.',
    '.dlllllllld.',
    '..dlkkkkld..',
    '...dllllld..',
    '....dddd....',
  ],
  cat: [
    'd.........d.',
    'dd.......dd.',
    'dcd.....dcd.',
    'dccddddddcd.',
    'dcccccccccd.',
    'dcywkcccywkd',
    'dcykkcccykkd',
    'dcccccmccccd',
    'wwccckkcccww',
    '.dcccccccccd',
    '..dcccccccd.',
    '...ddddddd..',
  ],
  puppet: [
    '.w...w...w..',
    '.w...w...w..',
    '.w..ddd..w..',
    '..dcccccd...',
    '.dclllllcd..',
    '.dlkklkkld..',
    '.dlwklwkld..',
    '.dlllllll d.',
    '.dlmmmmmld..',
    '..dlllll d..',
    '...ddddd....',
    '..oo.o.oo...',
  ],
};
const cache = new Map();
// логотипы грузим сразу при старте (5 файлов по 11–25 КБ, 512 px, с нашего же сайта)
const LOGO = {};
export const logosReady = Promise.all(BRAND.tokens.map((t) => new Promise((res) => {
  const im = new Image(); im.decoding = 'async';
  im.onload = () => { LOGO[t.id] = im; cache.clear(); iconCache?.clear?.(); res(); }; im.onerror = () => res();
  im.src = `media/logos/${t.id}-512.webp?v=5`;   // v19 (05.12): снова круглые монеты v15 (ромбы и фигуры v16 убраны), логотипы 512 px — чётко при плотности 3
})));
const TICK = { btc: '₿', nat: 'NAT', tap: 'TAP', trac: 'T', ord: 'ORD' };
// шарик-логотип: тёмная тень, цветная кромка со свечением, логотип в круге, глянцевый блик сверху
const COMIC = !!BRAND.art;   // 03.12 шаг 2: значки в стиле комикса — толстый контур, жёсткая тень, без неонового свечения
function ball(g, tok, size, opt) {
  const cx = size / 2, cy = size / 2 - size * 0.01, R = size * 0.43, col = tok.color;
  if (COMIC) return comicBall(g, tok, size, opt, cx, cy - size * 0.015, R * 0.97, col);
  g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(cx, size * 0.9, R * 0.8, R * 0.16, 0, 0, Math.PI * 2); g.fill();
  g.shadowColor = col; g.shadowBlur = size * 0.14; g.fillStyle = col;
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
  const r = R * 0.84, im = LOGO[tok.id];
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  if (im) g.drawImage(im, cx - r, cy - r, r * 2, r * 2);
  else { g.fillStyle = '#140A2E'; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.fillStyle = col; g.font = `900 ${Math.round(r * (TICK[tok.id].length > 2 ? 0.55 : 1))}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TICK[tok.id], cx, cy + 1); }
  // объём: тень снизу и блик сверху
  const sh = g.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.2, cx, cy, r * 1.05);
  sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.75, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = sh; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  g.restore();
  const hl = g.createLinearGradient(0, cy - R, 0, cy);
  hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.beginPath(); g.ellipse(cx - R * 0.12, cy - R * 0.52, R * 0.55, R * 0.3, -0.25, 0, Math.PI * 2); g.fill();
  g.lineWidth = Math.max(1, size * 0.02); g.strokeStyle = 'rgba(11,6,32,.9)'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  if (opt.bomb) {   // ₿-бомба из забега: пульсирующее кольцо маджента и искра
    g.strokeStyle = '#FF2BD6'; g.lineWidth = size * 0.07; g.shadowColor = '#FF2BD6'; g.shadowBlur = size * 0.25;
    g.beginPath(); g.arc(cx, cy, R * 1.02, 0, Math.PI * 2); g.stroke(); g.shadowBlur = 0;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + R * 0.7, cy - R * 0.7, size * 0.07, 0, Math.PI * 2); g.fill();
  }
}
function comicBall(g, tok, size, opt, cx, cy, R, col) {
  const k = size * 0.055;   // толщина контура
  g.fillStyle = '#0B0620'; g.beginPath(); g.arc(cx + size * 0.035, cy + size * 0.045, R, 0, Math.PI * 2); g.fill();   // жёсткая тень-«печать»
  g.fillStyle = col; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
  const r = R * 0.8, im = LOGO[tok.id];
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  if (im) g.drawImage(im, cx - r, cy - r, r * 2, r * 2);
  else { g.fillStyle = '#140A2E'; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.fillStyle = col; g.font = `900 ${Math.round(r * (TICK[tok.id].length > 2 ? 0.55 : 1))}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TICK[tok.id], cx, cy + 1); }
  g.fillStyle = 'rgba(11,6,32,.28)'; g.beginPath(); g.arc(cx + r * 0.25, cy + r * 0.3, r, 0, Math.PI * 2); g.arc(cx, cy, r * 1.2, 0, Math.PI * 2, true); g.fill('evenodd');   // теневая сторона
  g.restore();
  g.lineWidth = k * 0.6; g.strokeStyle = '#0B0620'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  g.lineWidth = k; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  // комиксовый блик: белая «капля» и точка
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx - R * 0.42, cy - R * 0.5, R * 0.2, R * 0.1, -0.7, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(cx - R * 0.66, cy - R * 0.2, R * 0.06, 0, Math.PI * 2); g.fill();
  if (opt.bomb) {
    g.strokeStyle = '#0B0620'; g.lineWidth = k * 2.2; g.beginPath(); g.arc(cx, cy, R * 1.0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#FF2BD6'; g.lineWidth = k * 1.1; g.stroke();
    g.fillStyle = '#FFD34D'; g.strokeStyle = '#0B0620'; g.lineWidth = k * 0.6; g.beginPath(); g.arc(cx + R * 0.72, cy - R * 0.72, size * 0.08, 0, Math.PI * 2); g.fill(); g.stroke();
  }
}
// ===================== v20 (05.12, владелец: «в стиле 8-битки, Ordinals, Bitcoiners») =====================
// Пиксельный режим боя: сцена и поле рисуются в маленький буфер (1 пиксель арта = PIX.px css-пикселя), цвета сводятся к палитре
// (таблица 32×32×32 → цвет палитры, лёгкий Bayer-дизеринг), буфер растягивается на экран целым масштабом без сглаживания.
// ?pix=0 — обычный (гладкий) режим, ?pix=2|3 — размер пикселя, ?pal=ord|nes|p8 — палитра.
const QS = new URLSearchParams(location.search);
export const PALS = {
  // v25 (06.12) ORD32 — одна палитра на всю игру (стиль пиксельных Ordinals-инскрипций, неон «Неон-города» внутри); та же в media/px/palette.json
  ord32: ['0d0a14', '1b1530', '2e2650', '4a3f78', '7a6fb8', '33364a', '5d6178', '9095aa', 'c8ccda', 'f4f5ff', '6a2808', 'b8520e', 'f7931a', 'ffb547', 'ffe39a',
    '7a0e2a', 'd8203c', 'ff5a7a', 'ff2bd6', '4e6a2a', '0e4628', '1f8a3c', '3cff8a', '8eae4a', '0e2458', '1f58d6', '2aa8ff', '00f0ff', 'baf8ff', '5a3418', '9a6232', 'e2a676'],
  // «Ordinals / Bitcoiners»: чернила и серые с фиолетовым отливом, биткоин-оранжевый, циан, кислотный зелёный, красный, кожа панков
  ord: ['000000', '0b0620', '1a1530', '2b2440', '3d3a55', '5a5a72', '8a8aa0', 'c2c2d0', 'ffffff', 'f7931a', 'ffb347', 'ffd34d', 'fff1a8', 'ff5a14',
    'a34a00', '5c2a00', '00f0ff', '0aa8c8', '0a5a78', '06283a', 'ff2850', 'a01438', '4a0a1e', '3cff8a', '1fa850', '0c4a26', 'b16cff', '6a34b8', '2e1660',
    '3a6bff', '1a2f8a', 'ffd2b0', 'c8865a', '7a4a2e', 'ff8fd0', '9ed8ff',
    'a8c84a', '6e8a2e', '3e5218', '7fb8a0', '3a6e5a', 'd8c8a0', '8a7a5a'],   // оливковые (Станок, купюры), серо-зелёные, бумага
  // NES (54 цвета)
  nes: ['7c7c7c', '0000fc', '0000bc', '4428bc', '940084', 'a80020', 'a81000', '881400', '503000', '007800', '006800', '005800', '004058', '000000',
    'bcbcbc', '0078f8', '0058f8', '6844fc', 'd800cc', 'e40058', 'f83800', 'e45c10', 'ac7c00', '00b800', '00a800', '00a844', '008888', 'f8f8f8',
    '3cbcfc', '6888fc', '9878f8', 'f878f8', 'f85898', 'f87858', 'fca044', 'f8b800', 'b8f818', '58d854', '58f898', '00e8d8', '787878', 'fcfcfc',
    'a4e4fc', 'b8b8f8', 'd8b8f8', 'f8b8f8', 'f8a4c0', 'f0d0b0', 'fce0a8', 'f8d878', 'd8f878', 'b8f8b8', 'b8f8d8', '00fcfc', 'f8d8f8'],
  // PICO-8 (16 цветов)
  p8: ['000000', '1d2b53', '7e2553', '008751', 'ab5236', '5f574f', 'c2c3c7', 'fff1e8', 'ff004d', 'ffa300', 'ffec27', '00e436', '29adff', '83769c', 'ff77a8', 'ffccaa'],
};
const pxQ = QS.get('pix'), palQ = QS.get('pal');
// q — сводить весь кадр к палитре каждый кадр (?pq=1; дорого: getImageData). По умолчанию палитра применяется один раз к фону, боссу и монетам
export const PIX = { px: +(pxQ || 1.4) || 0,   /* v26: пиксель мельче — 1 пиксель арта = 4 точки экрана при плотности 3, 3 при 2 (детальнее бойцы и арена) */   /* v25: единый 8-bit «Ordinals» — 1 пиксель арта = 2 css-пикселя, палитра ORD32; ?pix=0 — гладкий */ pal: PALS[palQ] ? palQ : 'ord32', dith: +(QS.get('dith') ?? 0), q: QS.get('pq') === '1' };
const LUT = {};
function lut(name) {
  if (LUT[name]) return LUT[name];
  const pal = PALS[name].map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
  const t = new Uint32Array(32768), le = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
    const R = r * 8 + 4, G = g * 8 + 4, B = b * 8 + 4; let best = 0, bd = 1e9;
    for (let i = 0; i < pal.length; i++) { const p = pal[i], dr = R - p[0], dg = G - p[1], db = B - p[2], d = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (d < bd) { bd = d; best = i; } }
    const p = pal[best]; t[(r << 10) | (g << 5) | b] = le ? (255 << 24) | (p[2] << 16) | (p[1] << 8) | p[0] : (p[0] << 24) | (p[1] << 16) | (p[2] << 8) | 255;
  }
  return (LUT[name] = t);
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - .5);
// свести прямоугольник холста к палитре (непрозрачные пиксели; прозрачные не трогаем)
export function quantize(q, w, h) {
  if (PIX.pal === 'full') return;   // v22: «Неон-город» — без сведения к палитре
  const t = lut(PIX.pal), im = q.getImageData(0, 0, w, h), d = im.data, o = new Uint32Array(d.buffer), A = PIX.dith;
  for (let y = 0, i = 0; y < h; y++) {
    const by = (y & 3) << 2;
    for (let x = 0; x < w; x++, i++) {
      const j = i << 2; if (d[j + 3] < 8) continue;
      const k = BAYER[by | (x & 3)] * A;
      let r = d[j] + k, g = d[j + 1] + k, b = d[j + 2] + k; r = r < 0 ? 0 : r > 255 ? 255 : r; g = g < 0 ? 0 : g > 255 ? 255 : g; b = b < 0 ? 0 : b > 255 ? 255 : b;
      o[i] = t[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)];
    }
  }
  q.putImageData(im, 0, 0);
}
// буфер пиксельного режима для холста: k — целый масштаб (устройство-пикселей на пиксель арта), rs — масштаб css → буфер
export function pixBuffer(canvas, dpr, pxo) {
  const px = pxo || PIX.px;   // v25: pxo — размер пикселя для этого холста (сцена ниже 260 css — пиксель 1, иначе боссы 112 px не влезут)
  const k = Math.max(2, Math.round(px * dpr)), w = Math.ceil(canvas.width / k), h = Math.ceil(canvas.height / k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const q = c.getContext('2d', { willReadFrequently: PIX.q });
  return { c, q, k, w, h, rs: dpr / k };
}
// v25: спрайт в стиле инскрипций — альфа без полутонов, цвета палитры ORD32, тёмный контур 1 px снаружи силуэта (один проход)
export const INK = [0x0d, 0x0a, 0x14];
export function pixArt(q, w, h, outline = true) {
  const t = lut(PIX.pal === 'full' ? 'ord32' : PIX.pal), im = q.getImageData(0, 0, w, h), d = im.data, o = new Uint32Array(d.buffer), n = w * h;
  const A = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const j = i << 2; if (d[j + 3] < 110) { o[i] = 0; continue; } A[i] = 1; o[i] = t[((d[j] >> 3) << 10) | ((d[j + 1] >> 3) << 5) | (d[j + 2] >> 3)]; }
  if (outline) {
    const ink = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1 ? (255 << 24) | (INK[2] << 16) | (INK[1] << 8) | INK[0] : (INK[0] << 24) | (INK[1] << 16) | (INK[2] << 8) | 255;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (!A[i] && ((x > 0 && A[i - 1]) || (x < w - 1 && A[i + 1]) || (y > 0 && A[i - w]) || (y < h - 1 && A[i + w]))) o[i] = ink;
  }
  q.putImageData(im, 0, 0);
}
// вывести буфер на экран: палитра + увеличение без сглаживания
export function pixBlit(pb, g0) {
  if (PIX.q) quantize(pb.q, pb.w, pb.h);
  g0.setTransform(1, 0, 0, 1, 0, 0); g0.imageSmoothingEnabled = false;
  g0.clearRect(0, 0, g0.canvas.width, g0.canvas.height); g0.drawImage(pb.c, 0, 0, pb.w * pb.k, pb.h * pb.k); g0.imageSmoothingEnabled = true;
}
// уменьшить картинку до размера буфера (w×h) и свести к палитре — один раз при подготовке
export function pixDown(src, w, h, smooth = true) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const q = c.getContext('2d', { willReadFrequently: true }); q.imageSmoothingEnabled = smooth; q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, c.width, c.height); quantize(q, c.width, c.height); return c;
}
// пиксельная монета n×n: чёрный контур, кромка цвета токена со светлой и тёмной стороной, логотип внутри с жёсткими краями, блик 2×2
function pixCoin(g, tok, n, opt) {
  const c = n / 2 - .5, R = n / 2 - .6, col = tok.color, im = LOGO[tok.id];
  const rim = Math.max(1, Math.round(n * .09));
  g.fillStyle = '#0b0620';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - c, y - c); if (d <= R) g.fillRect(x, y, 1, 1); }
  const R1 = R - 1, R2 = R1 - rim;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot(x - c, y - c); if (d > R1 || d <= R2) continue;
    const lit = (x - c) + (y - c) < -R1 * .5, dark = (x - c) + (y - c) > R1 * .6;
    g.fillStyle = lit ? shade(col, .45) : dark ? shade(col, -.4) : col; g.fillRect(x, y, 1, 1);
  }
  // логотип в круге
  const t = document.createElement('canvas'); t.width = t.height = n; const q = t.getContext('2d', { willReadFrequently: true });
  const r = R2 + .5; q.fillStyle = '#140A2E'; q.beginPath(); q.arc(c + .5, c + .5, r, 0, Math.PI * 2); q.fill();
  if (im) { q.save(); q.beginPath(); q.arc(c + .5, c + .5, r, 0, Math.PI * 2); q.clip(); q.drawImage(im, c + .5 - r, c + .5 - r, r * 2, r * 2); q.restore(); }
  else { q.fillStyle = col; q.font = `900 ${Math.round(r * 1.1)}px system-ui`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(TICK[tok.id][0], c + .5, c + 1); }
  const d = q.getImageData(0, 0, n, n); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; q.putImageData(d, 0, 0);
  g.drawImage(t, 0, 0);
  // блик: ступенька 2 пикселя у верхнего левого края + точка
  const s = Math.max(1, Math.round(n / 14)); g.fillStyle = '#ffffff';
  g.fillRect(Math.round(c - R1 * .55), Math.round(c - R1 * .62), s * 2, s); g.fillRect(Math.round(c - R1 * .7), Math.round(c - R1 * .42), s, s * 2);
  if (opt.bomb) { g.fillStyle = '#ff2bd6'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dd = Math.hypot(x - c, y - c); if (dd > R - 1.6 && dd <= R) g.fillRect(x, y, 1, 1); } g.fillStyle = '#ffd34d'; g.fillRect(n - 3 * s - 1, s, s * 2, s * 2); }
  if (!opt.white) quantize(g, n, n);
  if (opt.white) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'source-over'; }
}
const HERO_COL = { ape: '#C07A3A', cat: '#FFB43C', puppet: '#E8D7FF' };

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
// один значок на плитке size×size (холст) — плитка-куб с неоновой кромкой, внутри воксельный рисунок
function draw(id, size, opt = {}) {
  const tok = BRAND.tokens.find((t) => t.id === id);
  const hero = !tok;
  const col = tok ? tok.color : HERO_COL[id] || '#ffffff';
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: !!opt.pix });
  if (tok) { if (PIX.px && opt.pix) pixCoin(g, tok, size, opt); else ball(g, tok, size, opt); if (opt.white && !opt.pix) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.globalCompositeOperation = 'source-over'; } return c; }
  const r = size * 0.18, p = size * 0.05;
  // плитка: тёмная грань + верхний свет + кромка цвета
  const rr = (x, y, w, h, rad) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h); };
  g.fillStyle = '#0B0620'; rr(p, p + size * 0.04, size - 2 * p, size - 2 * p, r); g.fill();
  const grd = g.createLinearGradient(0, p, 0, size - p); grd.addColorStop(0, hero ? '#3a1f6e' : '#1c1240'); grd.addColorStop(1, '#120a2a');
  g.fillStyle = grd; rr(p, p, size - 2 * p, size - 2 * p - size * 0.04, r); g.fill();
  g.lineWidth = Math.max(1.5, size * (COMIC ? 0.05 : 0.035)); g.strokeStyle = hero ? '#FFD34D' : col; g.shadowColor = hero ? '#FFD34D' : col; g.shadowBlur = COMIC ? 0 : size * 0.12;
  rr(p, p, size - 2 * p, size - 2 * p - size * 0.04, r); g.stroke(); g.shadowBlur = 0;
  if (COMIC) { g.lineWidth = size * 0.03; g.strokeStyle = '#0B0620'; rr(p * 0.6, p * 0.6, size - 1.2 * p, size - 1.2 * p - size * 0.03, r * 1.1); g.stroke(); }
  // рисунок
  const map = PX[id]; const n = 12, cell = (size * 0.68) / n, ox = (size - cell * n) / 2, oy = (size - cell * n) / 2 - size * 0.02;
  const pal = { c: col, l: shade(col, 0.45), d: shade(col, -0.45), w: '#FFFFFF', k: '#0B0620', o: '#FF9A1F', m: '#FF2BD6', y: '#9CFF3C' };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const ch = (map[y] || '')[x]; if (!ch || ch === '.' || ch === ' ') continue;
    const f = pal[ch] || col; const X = ox + x * cell, Y = oy + y * cell, s = Math.ceil(cell);
    g.fillStyle = '#0B0620'; g.fillRect(X + cell * 0.18, Y + cell * 0.22, s, s);      // тень вокселя
    g.fillStyle = f; g.fillRect(X, Y, s, s);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(X, Y, s, Math.max(1, cell * 0.22)); // блик сверху
  }
  if (opt.bomb) {   // ₿-бомба из забега: кольцо маджента
    g.strokeStyle = '#FF2BD6'; g.lineWidth = size * 0.06; g.shadowColor = '#FF2BD6'; g.shadowBlur = size * 0.2;
    g.beginPath(); g.arc(size / 2, size / 2, size * 0.41, 0, Math.PI * 2); g.stroke(); g.shadowBlur = 0;
  }
  return c;
}
export function tile(id, size, opt = {}) {
  const k = id + '|' + size + '|' + (opt.bomb ? 1 : 0) + (opt.pix ? 'p' : '') + (opt.white ? 'w' : '');
  if (!cache.has(k)) cache.set(k, draw(id, size, opt));   // загрузился логотип — кэш очищается (logosReady)
  return cache.get(k);
}
// значок картинкой (для DOM: коллекция, подсказки)
const iconCache = new Map();
export function icon(id, size = 64, opt) {
  if (!PIX.px) return tile(id, size, opt).toDataURL();
  // v25: значок — та же пиксельная монета, что на поле (ORD32, контур), в 1/4 размера и увеличена без сглаживания
  const n = Math.max(12, Math.round(size / 4)), k = id + '|' + n + JSON.stringify(opt || {});
  if (!iconCache.has(k)) { const t = tile(id, n, { ...(opt || {}), pix: 1 }), c = document.createElement('canvas'); c.width = c.height = n * 4; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, n * 4, n * 4); iconCache.set(k, c.toDataURL()); }
  return iconCache.get(k);
}
export const TOKEN_IDS = BRAND.tokens.map((t) => t.id);
export const HERO_IDS = BRAND.heroes.map((h) => h.id);
