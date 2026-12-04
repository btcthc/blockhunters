// Шарики поля боя (01.12): настоящие логотипы (media/logos/<id>.webp — Bitcoin, DMT-NAT, TAP, Trac, Ordinals) в матовой
// рамке своей формы с цветной кромкой (цвет — brand.js; v16 — см. comicBall). Пока логотип не загрузился — запасной значок с тикером.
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
// логотипы грузим сразу при старте (5 файлов по 2–5 КБ, 160 px — v16; исходники 512 px лежат рядом: <id>-512.webp)
const LOGO = {};
export const logosReady = Promise.all(BRAND.tokens.map((t) => new Promise((res) => {
  const im = new Image(); im.decoding = 'async';
  im.onload = () => { LOGO[t.id] = im; cache.clear(); res(); }; im.onerror = () => res();
  im.src = `media/logos/${t.id}.webp?v=3`;   // v=3 (04.12): 160 px (значок на поле ≤ 110 px), сброс кэша телефонов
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
// v16 (04.12, отдел арта): матовые значки по референсу владельца — без белого блика и пластика.
// У каждого токена своя форма рамки (читается без цвета, дальтоником и на 360 px): btc — круг, nat — шестигранник,
// tap — щит, trac — ромб, ord — скруглённый квадрат (brand.js tokens[].shape переопределяет). Объём — матовая фаска
// рамки (светлее сверху-слева, темнее снизу-справа). Фон логотипа тонирован тёмным цветом токена, TAP приглушён:
// тёмный диск, знак — циан (вместо яркого белого диска).
const SHAPE = { btc: 'circle', nat: 'hex', tap: 'shield', trac: 'diamond', ord: 'square' };
const SH_K = { circle: [1, 1], hex: [0.99, 0.92], shield: [0.98, 0.8], diamond: [0.96, 0.8], square: [0.97, 0.9] };   // [размер рамки, вписанный круг]
const MUTE = { tap: '#7FE3EA' };   // логотип-инверсия: светлый диск → тёмный, знак → этот цвет
function shapePath(g, kind, cx, cy, R) {
  g.beginPath();
  if (kind === 'hex') { for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3, rr = R * 1.08; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); }
  else if (kind === 'diamond') { const d = R * 1.12; g.moveTo(cx, cy - d); g.lineTo(cx + d, cy); g.lineTo(cx, cy + d); g.lineTo(cx - d, cy); g.closePath(); }
  else if (kind === 'square') { const h = R * 0.9, c = R * 0.28; g.moveTo(cx - h + c, cy - h); g.arcTo(cx + h, cy - h, cx + h, cy + h, c); g.arcTo(cx + h, cy + h, cx - h, cy + h, c); g.arcTo(cx - h, cy + h, cx - h, cy - h, c); g.arcTo(cx - h, cy - h, cx + h, cy - h, c); g.closePath(); }
  else if (kind === 'shield') { const w = R * 0.95, t = cy - R * 0.92, c = R * 0.22;
    g.moveTo(cx - w + c, t); g.lineTo(cx + w - c, t); g.quadraticCurveTo(cx + w, t, cx + w, t + c); g.lineTo(cx + w, cy + R * 0.1);
    g.quadraticCurveTo(cx + w * 0.92, cy + R * 0.72, cx, cy + R * 1.08); g.quadraticCurveTo(cx - w * 0.92, cy + R * 0.72, cx - w, cy + R * 0.1);
    g.lineTo(cx - w, t + c); g.quadraticCurveTo(cx - w, t, cx - w + c, t); g.closePath(); }
  else g.arc(cx, cy, R, 0, Math.PI * 2);
}
// логотип в тонированном виде (один раз на размер; кэш плиток очищается при загрузке логотипов)
function logoTinted(tok, im, d, T) {
  const c = document.createElement('canvas'); c.width = c.height = Math.max(2, Math.round(d)); const q = c.getContext('2d'), z = c.width;
  q.drawImage(im, 0, 0, z, z);
  if (tok.id === 'btc') return c;   // Bitcoin — оранжевая монета как есть
  if (MUTE[tok.id]) {
    q.globalCompositeOperation = 'difference'; q.fillStyle = '#fff'; q.fillRect(0, 0, z, z);
    q.globalCompositeOperation = 'multiply'; q.fillStyle = MUTE[tok.id]; q.fillRect(0, 0, z, z);
  }
  q.globalCompositeOperation = 'screen'; q.fillStyle = T; q.fillRect(0, 0, z, z);   // чёрный фон логотипа → тёмный цвет токена
  q.globalCompositeOperation = 'destination-in'; q.drawImage(im, 0, 0, z, z);       // вернуть форму логотипа
  return c;
}
function comicBall(g, tok, size, opt, cx, cy, R, col) {
  const kind = tok.shape || SHAPE[tok.id] || 'circle', [kR, kIn] = SH_K[kind] || SH_K.circle;
  R *= kR;
  const k = size * 0.05;   // толщина контура
  const T = shade(col, -0.74);   // тёмная подложка цвета токена
  g.lineJoin = 'round';
  g.fillStyle = '#05070c'; shapePath(g, kind, cx + size * 0.03, cy + size * 0.04, R); g.fill();   // жёсткая тень
  g.fillStyle = col; shapePath(g, kind, cx, cy, R); g.fill();                                     // цветная рамка (матовая)
  // матовая фаска рамки: свет сверху-слева, тень снизу-справа — без бликов
  g.save(); shapePath(g, kind, cx, cy, R); g.clip();
  g.lineWidth = R * 0.16;
  g.save(); g.beginPath(); g.moveTo(cx - R * 1.4, cy + R * 0.35); g.lineTo(cx - R * 1.4, cy - R * 1.4); g.lineTo(cx + R * 0.35, cy - R * 1.4); g.closePath(); g.clip();
  g.strokeStyle = shade(col, 0.32); g.globalAlpha = 0.55; shapePath(g, kind, cx, cy, R * 0.97); g.stroke(); g.restore();
  g.save(); g.beginPath(); g.moveTo(cx + R * 1.4, cy - R * 0.35); g.lineTo(cx + R * 1.4, cy + R * 1.4); g.lineTo(cx - R * 0.35, cy + R * 1.4); g.closePath(); g.clip();
  g.strokeStyle = shade(col, -0.45); g.globalAlpha = 0.6; shapePath(g, kind, cx, cy, R * 0.97); g.stroke(); g.restore();
  g.restore(); g.globalAlpha = 1;
  // внутреннее поле: та же форма, тёмный цвет токена, логотип во вписанном круге
  const r = R * 0.76, ri = r * kIn, im = LOGO[tok.id];
  g.fillStyle = tok.id === 'btc' ? shade(col, -0.55) : T; shapePath(g, kind, cx, cy, r); g.fill();
  g.save(); shapePath(g, kind, cx, cy, r); g.clip();
  if (im) g.drawImage(logoTinted(tok, im, ri * 2, T), cx - ri, cy - ri, ri * 2, ri * 2);
  else { g.fillStyle = col; g.font = `900 ${Math.round(ri * (TICK[tok.id].length > 2 ? 0.55 : 1))}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TICK[tok.id], cx, cy + 1); }
  g.restore();
  g.lineWidth = k * 0.6; g.strokeStyle = '#05070c'; shapePath(g, kind, cx, cy, r); g.stroke();
  g.lineWidth = k; shapePath(g, kind, cx, cy, R); g.stroke();
  if (opt.bomb) {
    g.strokeStyle = '#05070c'; g.lineWidth = k * 2.2; shapePath(g, kind, cx, cy, R); g.stroke();
    g.strokeStyle = '#FF2BD6'; g.lineWidth = k * 1.1; g.stroke();
    g.fillStyle = '#FFD34D'; g.strokeStyle = '#05070c'; g.lineWidth = k * 0.6; g.beginPath(); g.arc(cx + R * 0.72, cy - R * 0.72, size * 0.08, 0, Math.PI * 2); g.fill(); g.stroke();
  }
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
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  if (tok) { ball(g, tok, size, opt); return c; }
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
  const k = id + '|' + size + '|' + (opt.bomb ? 1 : 0);
  if (!cache.has(k)) cache.set(k, draw(id, size, opt));   // загрузился логотип — кэш очищается (logosReady)
  return cache.get(k);
}
// значок картинкой (для DOM: коллекция, подсказки)
export function icon(id, size = 64, opt) { return tile(id, size, opt).toDataURL(); }
export const TOKEN_IDS = BRAND.tokens.map((t) => t.id);
export const HERO_IDS = BRAND.heroes.map((h) => h.id);
