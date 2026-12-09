// v26 (09.12, владелец: «KAI должен выглядеть как боссы — настоящие пиксельные спрайты»): KAI — атлас нарисованных пиксельных кадров
// (media/px/kai-<s>.png, сделан скриптом px/kai_sprites.py: позы скелета kaiRig.js, но каждая деталь нарисована прямо в пикселях —
// блик, тень, кромка, контур #0d0a14, палитра ORD32). В бою кукла kaiRig.js только считает позу и точки кулаков, а на экран
// идёт ближайший нарисованный кадр — анимация идёт кадрами (замах → удар → возврат), как в пиксельных играх.
// Скин — перекраска оранжевой рампы атласа в рампу цвета скина (тоже ORD32), один раз на скин.
import { PALS } from './tokens.js';

const ACC = ['ffe39a', 'ffb547', 'f7931a', 'b8520e', '6a2808'];   // оранжевая рампа атласа: светлее → темнее
const ORD = PALS.ord32.map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
const rgb = (h) => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
const near = (c) => { let b = ORD[0], bd = 1e9; for (const p of ORD) { const d = 2 * (c[0] - p[0]) ** 2 + 4 * (c[1] - p[1]) ** 2 + 3 * (c[2] - p[2]) ** 2; if (d < bd) { bd = d; b = p; } } return b; };
const shade = (c, k) => c.map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k));

const sets = {};
export function kaiAtlas(n) {
  if (sets[n]) return sets[n];
  const A = (sets[n] = { n, ready: false, meta: null, img: null, by: {}, skins: new Map() });
  A.p = Promise.all([
    fetch(`media/px/kai-${n}.json?v=26`).then((r) => r.json()),
    new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = `media/px/kai-${n}.png?v=26`; }),
  ]).then(([m, im]) => {
    A.meta = m; A.img = im; A.s = m.s; for (const f of m.f) A.by[f[0]] = f; A.ready = true; return A;
  }).catch(() => A);
  A.near = (p) => {   // ближайший кадр к позе (углы суставов; поворот тела весит вдвое)
    const v = [p.lean, p.head, (p.rot || 0) * 2, p.aF[0], p.aF[1], p.aB[0], p.aB[1], p.lF[0], p.lF[1], p.lB[0], p.lB[1]];
    let best = null, bd = 1e9;
    for (const f of A.meta.f) {
      const q = f[1]; let d = (q[0] - v[0]) ** 2 * 2 + (q[1] - v[1]) ** 2 + (q[2] * 2 - v[2]) ** 2;
      for (let i = 3; i < 11; i++) { const e = q[i] - v[i]; d += e * e; if (d >= bd) break; }
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  };
  A.sheet = (skin) => {   // атлас в цвете скина (кэш)
    const key = (skin || '').toLowerCase();
    if (A.skins.has(key)) return A.skins.get(key);
    let out = A.img;
    if (key && key !== '#ff8a1a' && key !== '#ff9a1f') {
      const base = rgb(key), ramp = [shade(base, .55), shade(base, .28), base, shade(base, -.32), shade(base, -.58)].map(near);
      const map = new Map(ACC.map((h, i) => [parseInt(h, 16), ramp[i]]));
      const c = document.createElement('canvas'); c.width = A.img.width; c.height = A.img.height;
      const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(A.img, 0, 0);
      const im = q.getImageData(0, 0, c.width, c.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue; const t = map.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
        if (t) { d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; }
      }
      q.putImageData(im, 0, 0); out = c;
    }
    A.skins.set(key, out); return out;
  };
  return A;
}
// портреты вне боя (меню, скины, сюжет) — малый атлас; app.js ждёт его до первого кадра (не дольше 1,5 с)
export const kaiReady = kaiAtlas(82).p;
