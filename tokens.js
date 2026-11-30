// Значки поля боя — наша пиксель-воксельная отрисовка (не чужие логотипы): Bitcoin, TAP, Trac, Gator, Ordinal
// и персонажи-архетипы Ordinals (мартышка, кот, кукла). Каждый пиксель — маленький куб с бликом, как воксели мира.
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
  const r = size * 0.18, p = size * 0.05;
  // плитка: тёмная грань + верхний свет + кромка цвета
  const rr = (x, y, w, h, rad) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h); };
  g.fillStyle = '#0B0620'; rr(p, p + size * 0.04, size - 2 * p, size - 2 * p, r); g.fill();
  const grd = g.createLinearGradient(0, p, 0, size - p); grd.addColorStop(0, hero ? '#3a1f6e' : '#1c1240'); grd.addColorStop(1, '#120a2a');
  g.fillStyle = grd; rr(p, p, size - 2 * p, size - 2 * p - size * 0.04, r); g.fill();
  g.lineWidth = Math.max(1.5, size * 0.035); g.strokeStyle = hero ? '#FFD34D' : col; g.shadowColor = hero ? '#FFD34D' : col; g.shadowBlur = size * 0.12;
  rr(p, p, size - 2 * p, size - 2 * p - size * 0.04, r); g.stroke(); g.shadowBlur = 0;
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
const cache = new Map();
export function tile(id, size, opt = {}) {
  const k = id + '|' + size + '|' + (opt.bomb ? 1 : 0);
  if (!cache.has(k)) cache.set(k, draw(id, size, opt));
  return cache.get(k);
}
// значок картинкой (для DOM: коллекция, подсказки)
export function icon(id, size = 64, opt) { return tile(id, size, opt).toDataURL(); }
export const TOKEN_IDS = BRAND.tokens.map((t) => t.id);
export const HERO_IDS = BRAND.heroes.map((h) => h.id);
