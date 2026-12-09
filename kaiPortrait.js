// v17 (04.12, отдел арта): единый KAI вне боя — та же кукла kaiRig.js, что в бою, с цветом скина.
// Рисует героя в canvas/dataURL нужного размера и позы — для меню, обучения, скинов и бонус-забега
// вместо прежних картинок FLUX (media/toon/kai-*.webp), которые не совпадали с бойцом.
// Картинка квадратная (или w×h), фигура по центру и по низу (ноги на нижнем крае, как у kai-*.webp), смотрит вправо.
// Результат кэшируется по (поза, размер, скин, отражение), повторный вызов бесплатный.
//
//   import { kaiURL, kaiCanvas, kaiSprites } from './kaiPortrait.js';
//   img.src = kaiURL({ size: 512, pose: 'win' });                 // меню
//   kaiURL({ size: 160, pose: 'idle', skin: '#FFC400' })          // карточка скина
//   kaiSprites(256, skin) → { idle, run, hit }                     // забег (THREE.TextureLoader понимает dataURL)
// Позы: любые ключи POSES из kaiRig.js + синонимы guard→block, hit→hurt, punch→jab, kick→kick.
import { createRig, POSES } from './kaiRig.js';
import { PIX, pixArt } from './tokens.js';
import { kaiAtlas } from './kaiSprite.js';   // v26: нарисованные пиксельные кадры KAI (как в бою)   // v25: KAI вне боя — тоже пиксель-арт ORD32 с контуром

const ALIAS = { guard: 'block', hit: 'hurt', punch: 'jab', special: 'charge' };
const rigs = new Map(), cache = new Map();
const rigOf = (skin) => { const k = skin || ''; if (!rigs.has(k)) rigs.set(k, createRig(skin ? { skin } : {})); return rigs.get(k); };

export function kaiCanvas({ size = 256, w, h, pose = 'idle', skin = null, face = 1, pad = 0.04 } = {}) {
  w = Math.round(w || size); h = Math.round(h || size);
  const pn = POSES[pose] ? pose : POSES[ALIAS[pose]] ? ALIAS[pose] : 'idle';
  const AT = PIX.px ? kaiAtlas(82) : null, AR = !!AT?.ready;
  const key = [pn, w, h, skin || '', face, pad, AR ? 'a' : ''].join('|');
  if (cache.has(key)) return cache.get(key);
  if (AR) {   // v26: кадр из атласа, целое увеличение без сглаживания
    const f = AT.by[pn === 'idle' ? 'idle0' : pn] || AT.by.idle0, [, , fx, fy, fw, fh] = f;
    // масштаб целый: холст уменьшаем так, чтобы фигура занимала ту же долю, что просили (картинку дальше тянет CSS, pixelated)
    const ks = Math.min(w * (1 - pad * 2) / fw, h * (1 - pad * 2) / fh), k = Math.max(1, Math.round(ks)); w = Math.round(w * k / ks); h = Math.round(h * k / ks);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const dw = fw * k, dh = fh * k;
    g.save(); if (face < 0) { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(AT.sheet(skin), fx, fy, fw, fh, Math.round((w - dw) / 2), Math.round(h - dh - h * pad * .5), dw, dh); g.restore();
    cache.set(key, c); return c;
  }
  // 1) рисуем с запасом на черновой холст, 2) находим рамку по прозрачности, 3) вписываем в итог
  const S = Math.min(1024, Math.max(w, h) * 2), d = document.createElement('canvas'); d.width = d.height = S;
  const q = d.getContext('2d');
  rigOf(skin).draw(q, POSES[pn], S * 0.5, S * 0.86, S * 0.62, { face: 1 });
  const a = q.getImageData(0, 0, S, S).data;
  let x0 = S, y0 = S, x1 = -1, y1 = -1;
  for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) if (a[(y * S + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  if (x1 < 0) { cache.set(key, c); return c; }
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(S, x1 + 3); y1 = Math.min(S, y1 + 3);
  const bw = x1 - x0, bh = y1 - y0, k = Math.min(w * (1 - pad * 2) / bw, h * (1 - pad * 2) / bh);
  const dw = bw * k, dh = bh * k, g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  // v25: пиксель-арт — рисуем в 1/4 размера (пиксель картинки = 4 точки холста ≈ 2 css-пикселя на экране), палитра и контур, увеличение без сглаживания
  const P = PIX.px ? 4 : 1, t = P > 1 ? document.createElement('canvas') : c; if (P > 1) { t.width = Math.ceil(w / P); t.height = Math.ceil(h / P); }
  const tg = t.getContext('2d', { willReadFrequently: P > 1 }); tg.imageSmoothingQuality = 'high';
  tg.save(); if (face < 0) { tg.translate(t.width, 0); tg.scale(-1, 1); }
  tg.drawImage(d, x0, y0, bw, bh, ((w - dw) / 2) / P, (h - dh - h * pad * 0.5) / P, dw / P, dh / P);
  tg.restore();
  if (P > 1) { pixArt(tg, t.width, t.height); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, t.width * P, t.height * P); }
  cache.set(key, c); return c;
}

const urls = new Map();
export function kaiURL(opt = {}) {
  const c = kaiCanvas(opt), k = c; if (!urls.has(k)) urls.set(k, c.toDataURL('image/png'));
  return urls.get(k);
}

// набор для бонус-забега (world.js грузит kai-idle/run/hit): та же кукла, тот же скин
export function kaiSprites(size = 256, skin = null) {
  return { idle: kaiURL({ size, pose: 'idle', skin }), run: kaiURL({ size, pose: 'run', skin }), hit: kaiURL({ size, pose: 'hurt', skin }) };
}
