// Сцена боя «как в файтинге» над полем шариков (01.12). Свой рисунок, без чужих персонажей.
// Каждый сбор на поле = удар героя: Bitcoin — джеб/кросс, DMT-NAT — пинок, TAP — блок, Trac — лечение, Ordinals — заряд.
// Каскады = комбо (счётчик «КОМБО ×N»), фигуры Ordinals = спецудары, суперудар = серия, конец — добивание и K.O.
// Лёгкая графика: один 2D-холст, фон рисуется один раз, без shadowBlur в кадре, частиц не больше 70.
//
// Как поменять бойцов: герой — BRAND.hero (sprites — рисованный KAI по позам, 03.12; skin — цвета; img — одна картинка, смотрит вправо),
// босс — картинка media/art/boss-<id>.webp (смотрит влево). Позы героя — P ниже, приёмы — MOVES.
import { BRAND } from './brand.js';
import { tile } from './tokens.js';

const PI = Math.PI;
// 03.12: арена «вокс» по референсу владельца (BRAND.art.arena = 'vox'); ?arena=ring — прежний рисованный ринг
const VOX = BRAND.art?.arena === 'vox' && new URLSearchParams(location.search).get('arena') !== 'ring';
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => 1 - (1 - x) * (1 - x);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---- позы героя: углы от «вниз», плюс = вперёд (к боссу); локоть и колено — относительно верхней части ----
// x, y — сдвиг (доли роста), lean — наклон корпуса, aF/aB — передняя/задняя рука [плечо, локоть], lF/lB — ноги [бедро, колено]
const P = {
  idle:   { x: 0,    y: 0,    lean: .14, aF: [.75, 1.85], aB: [.45, 2.0],  lF: [.38, -.3],  lB: [-.32, -.05] },
  idle2:  { x: 0,    y: -.012, lean: .1, aF: [.7, 1.95],  aB: [.4, 2.1],   lF: [.38, -.36], lB: [-.32, -.1] },
  wind:   { x: -.04, y: 0,    lean: .02, aF: [.55, 2.2],  aB: [.5, 2.0],   lF: [.32, -.4],  lB: [-.36, -.1] },
  jab:    { x: .30,  y: 0,    lean: .38, aF: [1.62, .02], aB: [.5, 2.05],  lF: [.62, -.25], lB: [-.5, 0] },
  wind2:  { x: -.05, y: 0,    lean: -.04, aF: [.7, 1.9],  aB: [.2, 2.3],   lF: [.3, -.4],   lB: [-.4, -.1] },
  cross:  { x: .38,  y: 0,    lean: .48, aF: [.9, 1.7],   aB: [1.58, .02], lF: [.7, -.3],   lB: [-.55, .05] },
  kwind:  { x: -.02, y: 0,    lean: -.1, aF: [.9, 1.7],   aB: [.2, 1.9],   lF: [1.0, -1.9], lB: [-.2, 0] },
  kick:   { x: .34,  y: 0,    lean: -.42, aF: [.9, 1.8],  aB: [-.5, 1.4],  lF: [1.78, 0],   lB: [-.12, 0] },
  block:  { x: -.04, y: 0,    lean: -.04, aF: [1.25, 2.45], aB: [1.05, 2.55], lF: [.42, -.4], lB: [-.36, -.1] },
  heal:   { x: 0,    y: .02,  lean: -.12, aF: [.75, .35], aB: [.55, .4],   lF: [.3, -.1],   lB: [-.3, 0] },
  palm:   { x: .26,  y: 0,    lean: .3,  aF: [1.5, .25],  aB: [1.35, .35], lF: [.55, -.25], lB: [-.45, 0] },
  charge: { x: 0,    y: -.04, lean: .06, aF: [.35, 1.3],  aB: [.3, 1.35],  lF: [.62, -1.05], lB: [-.5, -.35] },
  crouch: { x: .04,  y: -.1,  lean: .3,  aF: [.6, 2.2],   aB: [.4, 2.2],   lF: [.95, -1.6], lB: [-.2, -1.3] },
  upper:  { x: .36,  y: .26,  lean: -.18, aF: [2.95, .15], aB: [.3, 1.9],  lF: [.7, -1.1],  lB: [-.4, -.2] },
  fly:    { x: .46,  y: .32,  lean: -.55, aF: [.9, 1.6],  aB: [-.6, 1.2],  lF: [1.62, 0],   lB: [.7, -1.9] },
  raise:  { x: .1,   y: .3,   lean: -.1, aF: [3.0, .1],   aB: [2.9, .2],   lF: [.6, -1.4],  lB: [-.2, -1.0] },
  slam:   { x: .38,  y: -.06, lean: .6,  aF: [1.2, .1],   aB: [1.0, .2],   lF: [.9, -1.5],  lB: [-.6, 0] },
  dash1:  { x: .5,   y: 0,    lean: .45, aF: [1.6, .02],  aB: [.6, 2.0],   lF: [.75, -.3],  lB: [-.6, 0] },
  dash2:  { x: .55,  y: 0,    lean: .5,  aF: [.8, 1.8],   aB: [1.6, .02],  lF: [.8, -.3],   lB: [-.55, 0] },
  hurt:   { x: -.16, y: 0,    lean: -.5, aF: [.2, .9],    aB: [-.5, .7],   lF: [.5, -.2],   lB: [-.2, -.5] },
  ko:     { x: -.3,  y: 0,    lean: -.5, aF: [-.4, .3],   aB: [-.8, .2],   lF: [.4, 0],     lB: [.1, 0], fall: -1.45 },
  win:    { x: 0,    y: 0,    lean: .02, aF: [3.05, .05], aB: [.45, 2.0],  lF: [.3, -.1],   lB: [-.3, 0] },
};
// приёмы: [поза, мс, событие] — 'hit' = удар долетел (урон, искры, хит-стоп)
const MOVES = {
  punch:   [['wind', 60], ['jab', 80, 'hit'], ['jab', 70], ['idle', 150]],
  cross:   [['wind2', 60], ['cross', 85, 'hit'], ['cross', 70], ['idle', 150]],
  kick:    [['kwind', 80], ['kick', 90, 'hit'], ['kick', 90], ['idle', 170]],
  block:   [['block', 110, 'shield'], ['block', 170], ['jab', 80, 'hit'], ['idle', 150]],
  heal:    [['heal', 130, 'heal'], ['heal', 180], ['palm', 80, 'hit'], ['idle', 150]],
  charge:  [['charge', 130, 'charge'], ['charge', 170], ['palm', 80, 'hit'], ['idle', 150]],
  upper:   [['crouch', 80], ['upper', 110, 'hit'], ['upper', 110], ['idle', 200]],
  flykick: [['crouch', 80], ['fly', 140, 'hit'], ['fly', 90], ['idle', 210]],
  slam:    [['raise', 130], ['slam', 90, 'hit'], ['slam', 120], ['idle', 200]],
  super:   [['charge', 220, 'charge'], ['dash1', 80, 'hit'], ['dash2', 70, 'hit'], ['dash1', 70, 'hit'], ['upper', 110, 'hit'], ['upper', 160], ['idle', 220]],
  hurt:    [['hurt', 70], ['hurt', 200], ['idle', 220]],
  guard:   [['block', 70], ['block', 220], ['idle', 180]],
  ko:      [['hurt', 110], ['ko', 520]],
  win:     [['win', 320]],
};
// поза → спрайт рисованного KAI (BRAND.hero.sprites)
const SPR = { idle: 'idle', idle2: 'idle', wind: 'guard', wind2: 'guard', kwind: 'guard', crouch: 'guard', block: 'guard',
  jab: 'punch', cross: 'punch', palm: 'punch', upper: 'punch', slam: 'punch', dash1: 'punch', dash2: 'punch',
  kick: 'kick', fly: 'kick', heal: 'win', charge: 'win', raise: 'win', win: 'win', hurt: 'hit', ko: 'hit' };
const TOKEN_MOVE = Object.fromEntries(BRAND.tokens.map((t) => [t.id, t.move]));
const SPECIAL_MOVE = { ape: 'upper', cat: 'flykick', puppet: 'slam', bomb: 'slam' };
const TX = {
  ru: { combo: 'КОМБО', words: ['', '', 'КОМБО', 'ЖЁСТКО!', 'БРУТАЛЬНО!', 'НЕВЕРОЯТНО!'], sp: { ape: 'АПЕРКОТ РЯДА', cat: 'ЦВЕТНОЙ ШТОРМ', puppet: 'УДАР О ЗЕМЛЮ', bomb: '₿-БОМБА' },
    crit: 'КРИТ!', gold: 'СОКРОВИЩЕ', super: 'СУПЕРУДАР!', finish: 'ДОБИВАЙ!', ko: 'K.O.', win: 'ПОБЕДА', lose: 'ПОРАЖЕНИЕ', fight: 'БОЙ!', block: 'БЛОК', friend: 'ДРУГ В ДЕЛЕ!' },
  en: { combo: 'COMBO', words: ['', '', 'COMBO', 'BRUTAL!', 'SAVAGE!', 'UNSTOPPABLE!'], sp: { ape: 'ROW UPPERCUT', cat: 'COLOR STORM', puppet: 'GROUND SLAM', bomb: '₿-BOMB' },
    crit: 'CRIT!', gold: 'TREASURE', super: 'SUPER MOVE!', finish: 'FINISH IT!', ko: 'K.O.', win: 'YOU WIN', lose: 'YOU LOSE', fight: 'FIGHT!', block: 'BLOCK', friend: 'FRIEND JOINS!' },
};

export function createStage(canvas, opt) {
  const tx = TX[opt.lang === 'ru' ? 'ru' : 'en'];
  const hero = BRAND.hero, skin = Object.assign({ body: '#4B2BD6', limb: '#2C1A78', limbF: '#3A25A0', ink: '#0B0620', visor: '#00F0FF', glove: '#FF9A1F', boot: '#00F0FF', scarf: '#FF2BD6', chest: '#FF9A1F' }, hero.skin || {});
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, bg = null, bossSprite = null, heroImg = null;
  const bossImg = new Image(); bossImg.onload = () => { bossSprite = null; }; bossImg.src = opt.bossImg;
  if (hero.img) { heroImg = new Image(); heroImg.src = hero.img; }
  // 03.12: рисованный KAI — спрайт на каждую позу (media/toon/kai-<поза>.webp, смотрит вправо)
  const spr = {}; if (hero.sprites) for (const k of hero.sprites.list) { const im = new Image(); im.src = hero.sprites.base + k + '.webp'; spr[k] = im; }
  const ringImg = BRAND.art?.ring ? Object.assign(new Image(), { src: BRAND.art.ring }) : null; if (ringImg) ringImg.onload = () => { bg = null; };

  // ---- состояние ----
  let clock = 0, freeze = 0, slow = 1, slowT = 0, shake = 0, flash = 0, flashCol = '255,255,255';
  const H_ = { pose: { ...P.idle }, from: { ...P.idle }, keys: null, i: 0, t: 0, queue: [], aura: 0, auraCol: '0,240,255' };
  const B = { x: 0, y: 0, rot: 0, sc: 1, flash: 0, ko: 0, act: null, t: 0, glow: 0, glowCol: '255,40,80' };
  let fx = [], parts = [], orbs = [], texts = [], over = null, finishSaid = false, combo = 0, comboT = 0;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, window.__bhq?.cap || 2); qgen = window.__bhq?.gen || 0;
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    bg = null; bossSprite = null;
  }
  const F = () => H * 0.66;                 // рост бойца
  const ground = () => H * 0.93;
  const heroX = () => W * 0.25, bossX = () => W * 0.74;

  // ---- 03.12 арена «вокс» (референс владельца): чёрная ночь, тёмные кубы с неоновой кромкой циан, оранжевый «Станок» сыплет ₿-монеты.
  // Рисуется один раз в холст; в кадре — только монеты (готовый спрайт, до 18 штук).
  const PR = () => ({ x: W * .5, y: H * .3, s: Math.max(16, H * .085) });   // Станок: центр верхней грани, полуширина
  function cube(b, cx, cy, s, h, lit = 0) {
    const t = s * .5;
    b.fillStyle = lit ? '#ff6a1f' : '#151a24'; b.beginPath(); b.moveTo(cx, cy - t); b.lineTo(cx + s, cy); b.lineTo(cx, cy + t); b.lineTo(cx - s, cy); b.closePath(); b.fill();
    b.fillStyle = lit ? '#e2470f' : '#0d1119'; b.beginPath(); b.moveTo(cx - s, cy); b.lineTo(cx, cy + t); b.lineTo(cx, cy + t + h); b.lineTo(cx - s, cy + h); b.closePath(); b.fill();
    b.fillStyle = lit ? '#c23508' : '#080a10'; b.beginPath(); b.moveTo(cx, cy + t); b.lineTo(cx + s, cy); b.lineTo(cx + s, cy + h); b.lineTo(cx, cy + t + h); b.closePath(); b.fill();
    if (lit) return;
    b.strokeStyle = 'rgba(0,240,255,.28)'; b.lineWidth = 1; b.beginPath(); b.moveTo(cx - s, cy); b.lineTo(cx, cy - t); b.lineTo(cx + s, cy); b.moveTo(cx, cy + t); b.lineTo(cx, cy + t + h); b.stroke();
    // неон у основания (как в референсе): широкая полупрозрачная линия + тонкая яркая
    const base = () => { b.beginPath(); b.moveTo(cx - s, cy + h); b.lineTo(cx, cy + t + h); b.lineTo(cx + s, cy + h); };
    b.strokeStyle = 'rgba(0,240,255,.22)'; b.lineWidth = 6; base(); b.stroke();
    b.strokeStyle = '#3ff6ff'; b.lineWidth = 1.6; base(); b.stroke();
  }
  function voxArena(b) {
    b.fillStyle = '#04050a'; b.fillRect(0, 0, W, H);
    const pr = PR();
    const glow = b.createRadialGradient(pr.x, pr.y, pr.s * .5, pr.x, pr.y, H * .9); glow.addColorStop(0, 'rgba(255,90,20,.42)'); glow.addColorStop(.4, 'rgba(255,60,10,.1)'); glow.addColorStop(1, 'rgba(255,60,10,0)');
    b.fillStyle = glow; b.fillRect(0, 0, W, H);
    // дальний ряд: башни из кубов разной высоты (силуэты)
    const gy = ground(), u = Math.max(14, H * .075);
    for (let i = 0, x = -u; x < W + u; i++, x += u * 1.9) { const h = H * (.12 + ((i * 37) % 7) / 7 * .28); cube(b, x, gy - h - u * .9, u, h); }
    // Станок: оранжевый куб со свитком (сюжет: Великий Печатный Станок)
    b.save(); b.shadowColor = '#ff5a14'; b.shadowBlur = pr.s * 1.2; cube(b, pr.x, pr.y, pr.s, pr.s * 1.2, 1); b.restore();
    cube(b, pr.x, pr.y, pr.s, pr.s * 1.2, 1);
    b.strokeStyle = '#ffd34d'; b.lineWidth = Math.max(1.2, pr.s * .07); b.font = `900 ${Math.round(pr.s * .9)}px Unbounded, system-ui`; b.textAlign = 'center'; b.textBaseline = 'middle';
    b.save(); b.translate(pr.x - pr.s * .5, pr.y + pr.s * .85); b.transform(1, .5, 0, 1, 0, 0); b.strokeText('₿', 0, 0); b.restore();
    b.fillStyle = '#9fdcff'; b.strokeStyle = '#2a6a9a'; b.lineWidth = 1;   // свиток
    b.save(); b.translate(pr.x + pr.s * .55, pr.y + pr.s * .45); b.transform(1, -.5, 0, 1, 0, 0); b.fillRect(-pr.s * .3, 0, pr.s * .6, pr.s * .95); b.strokeRect(-pr.s * .3, 0, pr.s * .6, pr.s * .95);
    b.fillStyle = '#2a6a9a'; for (let k = 0; k < 4; k++) b.fillRect(-pr.s * .2, pr.s * (.18 + k * .17), pr.s * .4, Math.max(1, pr.s * .05)); b.restore();
    // пол: два ряда кубов-плит, бойцы стоят на них
    for (let row = 0; row < 2; row++) for (let x = (row ? u : 0) - u, i = 0; x < W + u * 2; x += u * 2, i++) cube(b, x, gy - u * .25 + row * u * .5, u, H);
    // монеты, лежащие на кубах
    for (let i = 0; i < 7; i++) { const x = (i * 0.151 + 0.06) % 1 * W, y = gy - u * .1 + ((i * 13) % 3) * 4; b.drawImage(coinSpr(), x - u * .35, y - u * .35, u * .7, u * .7); }
    const v = b.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, W * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)');
    b.fillStyle = v; b.fillRect(0, 0, W, H);
  }
  // монета ₿: спрайт рисуется один раз (с мягким свечением)
  let coinC = null;
  function coinSpr() {
    if (coinC) return coinC;
    const z = 64; coinC = document.createElement('canvas'); coinC.width = coinC.height = z; const q = coinC.getContext('2d'), m = z / 2;
    const gl = q.createRadialGradient(m, m, z * .2, m, m, z * .5); gl.addColorStop(0, 'rgba(255,110,20,.8)'); gl.addColorStop(1, 'rgba(255,80,10,0)'); q.fillStyle = gl; q.fillRect(0, 0, z, z);
    q.fillStyle = '#ff7a1a'; q.beginPath(); q.arc(m, m, z * .3, 0, PI * 2); q.fill();
    q.strokeStyle = '#ffd34d'; q.lineWidth = z * .045; q.beginPath(); q.arc(m, m, z * .24, 0, PI * 2); q.stroke();
    q.fillStyle = '#fff3c4'; q.font = `900 ${Math.round(z * .3)}px Unbounded, system-ui`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('₿', m, m + 1);
    return coinC;
  }
  // монеты в кадре: Станок сыплет понемногу, на сильных ударах и сокровищах — дождь из босса
  let coins = [], coinT = 0;
  function coinRain(x, y, n, up = 1) { for (let i = 0; i < n && coins.length < 26; i++) coins.push({ x, y, vx: rnd(-90, 90), vy: rnd(-260, -60) * up, r: rnd(0, PI * 2), vr: rnd(-8, 8), s: rnd(.55, 1), t: 0 }); }
  function drawCoins(dt) {
    if (!VOX) return;
    const pr = PR(); coinT -= dt;
    if (coinT <= 0) { coinT = rnd(.35, .8); coins.length < 18 && coins.push({ x: pr.x + rnd(-pr.s * .5, pr.s * .5), y: pr.y + pr.s * 1.6, vx: rnd(-30, 30), vy: rnd(10, 60), r: 0, vr: rnd(-4, 4), s: rnd(.45, .75), t: 0 }); }
    const gy = ground(), cs = Math.max(10, H * .07), sp = coinSpr();
    coins = coins.filter((c) => (c.t += dt) < 2.4 && c.y < gy + 4);
    for (const c of coins) {
      c.vy += 600 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt;
      const w = cs * c.s * Math.abs(Math.cos(c.r)) + 1, h = cs * c.s;   // вращение монеты — сжатие по ширине
      g.globalAlpha = c.t > 2 ? (2.4 - c.t) / .4 : 1; g.drawImage(sp, c.x - w / 2, c.y - h / 2, w, h);
    }
    g.globalAlpha = 1;
  }
  // ---- фон: ночь, город из блоков, неоновый пол — рисуется один раз ----
  function makeBg() {
    const c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const b = c.getContext('2d'); b.scale(dpr, dpr);
    if (VOX) { voxArena(b); return c; }
    if (!VOX && ringImg?.complete && ringImg.naturalWidth) {   // рисованный ринг на крыше (FLUX), по ширине сцены, пол ринга — у ног бойцов
      const iw = ringImg.naturalWidth, ih = ringImg.naturalHeight, rf = BRAND.art.ringFloor || .8, gy = ground();
      const k = Math.max(W / iw, H / ih, gy / (ih * rf), (H - gy) / (ih * (1 - rf))) * 1.02;   // пол ринга (доля rf высоты арта) — на линии ног
      const dw = iw * k, dh = ih * k; b.drawImage(ringImg, (W - dw) / 2, gy - dh * rf, dw, dh);
      const v = b.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(7,9,13,.35)'); v.addColorStop(.25, 'rgba(7,9,13,0)'); v.addColorStop(1, 'rgba(7,9,13,.25)');
      b.fillStyle = v; b.fillRect(0, 0, W, H);
      return c;
    }
    const sky = b.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1a0b45'); sky.addColorStop(.62, '#2a0f5e'); sky.addColorStop(1, '#07090D');
    b.fillStyle = sky; b.fillRect(0, 0, W, H);
    // ₿-солнце
    const sx = W * .5, sy = H * .5, sr = H * .26;
    const sun = b.createRadialGradient(sx, sy, sr * .2, sx, sy, sr * 1.8); sun.addColorStop(0, 'rgba(255,154,31,.55)'); sun.addColorStop(1, 'rgba(255,154,31,0)');
    b.fillStyle = sun; b.fillRect(0, 0, W, H);
    b.fillStyle = '#FF9A1F'; b.beginPath(); b.arc(sx, sy, sr, 0, PI * 2); b.fill();
    b.fillStyle = '#2a0f5e'; for (let i = 0; i < 6; i++) b.fillRect(sx - sr, sy + sr * (.1 + i * .16), sr * 2, sr * (.03 + i * .012));
    // город-блоки
    let x = 0; const gy = ground();
    while (x < W) { const w = rnd(14, 34), h = rnd(H * .12, H * .42); b.fillStyle = Math.random() < .5 ? '#160a3a' : '#1d0d4a'; b.fillRect(x, gy - h, w, h);
      b.fillStyle = 'rgba(0,240,255,.35)'; for (let k = 0; k < 4; k++) if (Math.random() < .5) b.fillRect(x + rnd(3, w - 5), gy - h + rnd(4, h - 6), 2, 2);
      x += w + rnd(1, 6); }
    // пол с перспективой
    b.fillStyle = '#0B0620'; b.fillRect(0, gy, W, H - gy);
    b.strokeStyle = 'rgba(255,43,214,.55)'; b.lineWidth = 2; b.beginPath(); b.moveTo(0, gy); b.lineTo(W, gy); b.stroke();
    b.strokeStyle = 'rgba(0,240,255,.18)'; b.lineWidth = 1;
    for (let i = -8; i <= 8; i++) { b.beginPath(); b.moveTo(W / 2 + i * W * .07, gy); b.lineTo(W / 2 + i * W * .3, H); b.stroke(); }
    // виньетка
    const v = b.createRadialGradient(W / 2, H * .55, H * .3, W / 2, H * .55, W * .75); v.addColorStop(0, 'rgba(7,9,13,0)'); v.addColorStop(1, 'rgba(7,9,13,.7)');
    b.fillStyle = v; b.fillRect(0, 0, W, H);
    return c;
  }
  // босс: арт с мягкой круглой маской, чтобы фон арта растворился в сцене
  function makeBoss() {
    if (!bossImg.complete || !bossImg.naturalWidth) return null;
    const S = Math.round(H * (BRAND.art?.cut ? .9 : 1.02) * dpr); const c = document.createElement('canvas'); c.width = c.height = S; const b = c.getContext('2d');
    b.drawImage(bossImg, 0, 0, S, S);
    if (BRAND.art?.cut) return c;   // 03.12: рисованные боссы уже вырезаны (прозрачный фон) — маска не нужна
    b.globalCompositeOperation = 'destination-in';
    const m = b.createRadialGradient(S * .5, S * .48, S * .28, S * .5, S * .5, S * .5); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = m; b.fillRect(0, 0, S, S);
    return c;
  }

  // ---- герой: кости ----
  function limb(x, y, a1, a2, l1, l2, dir) {
    const ex = x + dir * Math.sin(a1) * l1, ey = y + Math.cos(a1) * l1;
    const b = a1 + a2; const hx = ex + dir * Math.sin(b) * l2, hy = ey + Math.cos(b) * l2;
    return [ex, ey, hx, hy];
  }
  function seg(pts, w, col) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = skin.ink; g.lineWidth = w + 4; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke();
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }
  function drawHero(p) {
    const f = F(), dir = 1;
    const th = f * .25, sh = f * .25, T = f * .3, ua = f * .18, fa = f * .17, hs = f * .19;
    // высота таза: самая низкая стопа стоит на полу
    const footY = (l) => Math.cos(l[0]) * th + Math.cos(l[0] + l[1]) * sh;
    const hipH = Math.max(footY(p.lF), footY(p.lB));
    const bx = heroX() + p.x * f, by = ground() - p.y * f;
    const hx = bx, hy = by - hipH;
    g.save();
    if (p.fall) { g.translate(bx, by); g.rotate(p.fall); g.translate(-bx, -by); }
    const sp = spr[SPR[H_.cur] || 'idle'];
    if (sp?.complete && sp.naturalWidth) {   // рисованный KAI: спрайт позы, наклон и подпрыгивание от костей
      const s = f * 1.12, fx_ = bx, fy = by, bob = H_.keys ? 1 : 1 + Math.sin(clock * 5) * .018;
      g.translate(fx_, fy); g.rotate(p.lean * .3); g.scale(1 / bob, bob);
      g.drawImage(sp, -s / 2, -s * .985, s, s); g.restore();
      H_.chest = [fx_, fy - s * .42]; H_.fist = [fx_ + s * .42, fy - s * .52]; H_.foot = [fx_ + s * .3, fy - s * .1];
      return;
    }
    if (heroImg?.complete && heroImg.naturalWidth) {   // герой-картинка вместо рисованного (BRAND.hero.img)
      const s = f * 1.15; g.translate(hx, by - s * .5); g.rotate(p.lean * .5); g.drawImage(heroImg, -s / 2, -s / 2, s, s); g.restore(); return;
    }
    const nx = hx + dir * Math.sin(p.lean) * T, ny = hy - Math.cos(p.lean) * T;
    const sx = lerp(hx, nx, .88), sy = lerp(hy, ny, .88);
    const t = clock;
    // шарф развевается
    const sw = Math.sin(t * 9) * f * .025, hx0 = nx + dir * Math.sin(p.lean) * hs * .3, hy0 = ny - Math.cos(p.lean) * hs * .3;
    seg([hx0 - dir * f * .04, hy0, hx0 - dir * f * .13, hy0 + f * .01 + sw, hx0 - dir * f * .21, hy0 + f * .05 - sw], f * .028, skin.scarf);
    // задние конечности
    const lb = limb(hx, hy, p.lB[0], p.lB[1], th, sh, dir); seg([hx, hy, lb[0], lb[1], lb[2], lb[3]], f * .085, skin.limb);
    g.fillStyle = skin.boot; g.fillRect(lb[2] - f * .03, lb[3] - f * .035, f * .09, f * .05);
    const ab = limb(sx, sy, p.aB[0], p.aB[1], ua, fa, dir); seg([sx, sy, ab[0], ab[1], ab[2], ab[3]], f * .07, skin.limb);
    g.fillStyle = skin.ink; g.beginPath(); g.arc(ab[2], ab[3], f * .055, 0, PI * 2); g.fill(); g.fillStyle = '#c86f10'; g.beginPath(); g.arc(ab[2], ab[3], f * .043, 0, PI * 2); g.fill();
    // корпус
    seg([hx, hy, nx, ny], f * .17, skin.body);
    const cx = lerp(hx, nx, .58), cy = lerp(hy, ny, .58);
    g.fillStyle = skin.ink; g.beginPath(); g.arc(cx, cy, f * .062, 0, PI * 2); g.fill();
    g.fillStyle = skin.chest; g.beginPath(); g.arc(cx, cy, f * .05, 0, PI * 2); g.fill();
    g.fillStyle = skin.ink; g.font = `900 ${Math.round(f * .07)}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₿', cx, cy + 1);
    seg([lerp(hx, nx, .08) - f * .07, lerp(hy, ny, .08), lerp(hx, nx, .08) + f * .07, lerp(hy, ny, .08)], f * .035, skin.scarf);   // пояс
    // голова-шлем с визором
    const hdx = nx + dir * Math.sin(p.lean) * hs * .55, hdy = ny - Math.cos(p.lean) * hs * .55;
    g.save(); g.translate(hdx, hdy); g.rotate(p.lean * .6);
    g.fillStyle = skin.ink; rr(-hs * .58, -hs * .62, hs * 1.16, hs * 1.16, hs * .28); g.fill();
    g.fillStyle = '#1d0f4f'; rr(-hs * .5, -hs * .54, hs, hs, hs * .24); g.fill();
    g.fillStyle = skin.visor; rr(-hs * .05, -hs * .2, hs * .52, hs * .22, hs * .08); g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(hs * .08, -hs * .17, hs * .12, hs * .05);
    g.fillStyle = skin.scarf; g.fillRect(-hs * .18, -hs * .78, hs * .1, hs * .22);   // антенна
    g.restore();
    // передние конечности
    const lf = limb(hx, hy, p.lF[0], p.lF[1], th, sh, dir); seg([hx, hy, lf[0], lf[1], lf[2], lf[3]], f * .09, skin.limbF);
    g.fillStyle = skin.boot; g.fillRect(lf[2] - f * .03, lf[3] - f * .035, f * .1, f * .05);
    const af = limb(sx, sy, p.aF[0], p.aF[1], ua, fa, dir); seg([sx, sy, af[0], af[1], af[2], af[3]], f * .075, skin.limbF);
    g.fillStyle = skin.ink; g.beginPath(); g.arc(af[2], af[3], f * .06, 0, PI * 2); g.fill(); g.fillStyle = skin.glove; g.beginPath(); g.arc(af[2], af[3], f * .048, 0, PI * 2); g.fill();
    g.restore();
    H_.fist = [af[2], af[3]]; H_.chest = [cx, cy]; H_.foot = [lf[2], lf[3]];
  }
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };

  // ---- проигрыватель приёмов ----
  function play(name, ev) { H_.queue.push({ name, ev }); if (!H_.keys) next(); }
  function next() {
    const m = H_.queue.shift(); if (!m) { H_.keys = null; return; }
    H_.keys = MOVES[m.name]; H_.ev = m.ev || {}; H_.i = 0; H_.t = 0; H_.from = { ...H_.pose };
  }
  function stepHero(dt) {
    if (!H_.keys) {   // стойка: покачивание
      if (!H_.hold) H_.cur = 'idle';
      const k = (Math.sin(clock * 5) + 1) / 2; mix(H_.pose, P.idle, P.idle2, k); return;
    }
    const speed = H_.queue.length > 1 ? 1.8 : H_.queue.length ? 1.3 : 1;
    H_.t += dt * 1000 * speed;
    const [pose, ms, evName] = H_.keys[H_.i]; H_.cur = pose;
    const k = Math.min(1, H_.t / ms);
    mix(H_.pose, H_.from, P[pose], ease(k));
    if (k >= 1) {
      if (evName) fire(evName, H_.ev);
      H_.i++; H_.t = 0; H_.from = { ...H_.pose };
      if (H_.i >= H_.keys.length) {
        // после добивания — поза победы и замереть; после падения — лежать
        if (over === 'win' && H_.keys !== MOVES.win) { H_.keys = MOVES.win; H_.i = 0; H_.t = 0; return; }
        if (over) { H_.hold = 1; return; }
        next();
      }
    }
  }
  function mix(out, a, b, k) {
    for (const key of ['x', 'y', 'lean', 'fall']) out[key] = lerp(a[key] || 0, b[key] || 0, k);
    for (const key of ['aF', 'aB', 'lF', 'lB']) out[key] = [lerp(a[key][0], b[key][0], k), lerp(a[key][1], b[key][1], k)];
  }
  // событие приёма
  function fire(kind, ev) {
    const bx = bossX(), by = ground() - F() * .55;
    if (kind === 'hit') {
      const dmg = ev.parts ? ev.parts.shift() : ev.dmg;
      const big = ev.big || (dmg || 0) >= 25;
      freeze = big ? .11 : .06; shake = Math.max(shake, big ? 12 : 6); B.flash = 1;
      B.x = Math.min(B.x + (big ? 26 : 14), 40); B.rot = big ? .12 : .06;
      spark(lerp(H_.fist?.[0] ?? bx, bx, .55), by + rnd(-10, 10), ev.col || '#FFFFFF', big ? 1.6 : 1);
      burst(bx - F() * .15, by, ev.col || '#FF9A1F', big ? 16 : 9);
      // 03.12: цифра урона — ниже полосы КОМБО (баннер в верхней трети), крит — одной надписью с цифрой
      if (dmg) say((ev.crit ? tx.crit + ' ' : '') + '-' + dmg, Math.min(W - 40, bx + rnd(-16, 6)), H * .62, ev.crit ? '#FFD34D' : big ? '#FF2BD6' : '#FF9A1F', ev.crit ? 1.25 : big ? 1.2 : 1, .8, true);
      if (ev.crit && dmg) { spark(bx - F() * .1, by - F() * .1, '#FFD34D', 2); fx.push({ k: 'ring', x: bx, y: by, col: '#FFFFFF', s: 2.2, t: 0, life: .35 }); }
      opt.onImpact?.(big, ev.crit);
    } else if (kind === 'shield') { H_.aura = 1; H_.auraCol = '0,240,255'; say(tx.block + (ev.sh ? ' +' + ev.sh : ''), heroX(), ground() - F() * .98, '#00F0FF', .8, .7, true); }
    else if (kind === 'heal') { H_.aura = 1; H_.auraCol = '60,255,138'; say('+' + (ev.heal || 0) + ' HP', heroX(), ground() - F() * .98, '#3CFF8A', .8, .7, true); burst(heroX(), ground() - F() * .5, '#3CFF8A', 10, -1); }
    else if (kind === 'charge') { H_.aura = 1; H_.auraCol = '177,108,255'; burst(heroX(), ground() - F() * .5, '#B16CFF', 12, -1); }
  }
  // ---- эффекты ----
  function spark(x, y, col, s = 1) { fx.push({ k: 'spark', x, y, col, s, t: 0, life: .22, a: rnd(0, PI) }); fx.push({ k: 'ring', x, y, col, s, t: 0, life: .3 }); }
  function burst(x, y, col, n, up = 0) {
    for (let i = 0; i < n && parts.length < 70; i++) {
      const a = up ? rnd(-PI * .9, -PI * .1) : rnd(-PI * .8, PI * .3) - PI * .25, v = rnd(80, 260);
      parts.push({ x, y, vx: Math.cos(a) * v * (up ? .5 : 1) + (up ? 0 : 60), vy: Math.sin(a) * v, col, t: 0, life: rnd(.35, .7), s: rnd(2.5, 5.5) });
    }
  }
  function say(txt, x, y, col, s = 1, life = .9, small = false) { if (!small) texts = texts.filter((t) => t.small); texts.push({ txt, x, y, col, s, t: 0, life, small }); }   // крупная надпись — одна за раз
  const banner = (txt, col, life = 1, s = 1) => say(txt, W / 2, H * .34, col, s * .85, life);   // 03.12: чуть меньше и выше — не закрывает цифры урона

  // ---- босс ----
  function bossAct(kind) { B.act = kind; B.t = 0; }
  function stepBoss(dt) {
    B.x *= Math.pow(.02, dt); B.rot *= Math.pow(.01, dt); B.flash = Math.max(0, B.flash - dt * 6); B.glow = Math.max(0, B.glow - dt * 1.5);
    if (B.act === 'attack') {
      B.t += dt; const t = B.t;
      if (t < .16) B.y = -Math.sin(t / .16 * PI / 2) * 0, B.x = lerp(0, 16, t / .16), B.sc = 1 + t * .5;
      else if (t < .3) B.x = lerp(16, -(bossX() - heroX()) * .55, ease((t - .16) / .14)), B.sc = 1.08;
      else if (t < .6) B.x = lerp(-(bossX() - heroX()) * .55, 0, ease((t - .3) / .3)), B.sc = lerp(1.08, 1, (t - .3) / .3);
      else { B.act = null; B.sc = 1; }
    } else if (B.act === 'ko') {
      B.t += dt; B.ko = Math.min(1, B.t / .9); B.x = 40 + B.ko * W * .12; B.rot = B.ko * .9; B.y = Math.sin(B.ko * PI) * H * .12 - B.ko * H * .05;
    } else if (B.act === 'win') { B.t += dt; B.sc = 1 + Math.sin(B.t * 6) * .03; }
    else { B.sc = 1 + Math.sin(clock * 3.2) * .015; B.y = Math.sin(clock * 3.2) * 2; }
  }
  function drawBoss() {
    if (!bossSprite) bossSprite = makeBoss();
    const s = H * (BRAND.art?.cut ? .9 : 1.02), cx = bossX() + B.x, cy = ground() - s * .46 - B.y;
    g.save(); g.translate(cx, cy + s * .4); g.rotate(B.rot); g.scale(B.sc, B.sc); g.translate(0, -s * .4);
    g.globalAlpha = 1 - B.ko * .55;
    // тень на полу
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(0, s * .42, s * .3, s * .05, 0, 0, PI * 2); g.fill();
    if (B.glow > 0) { g.fillStyle = `rgba(${B.glowCol},${B.glow * .35})`; g.beginPath(); g.arc(0, 0, s * .45, 0, PI * 2); g.fill(); }
    if (bossSprite) {
      g.drawImage(bossSprite, -s / 2, -s / 2, s, s);
      if (B.flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = B.flash * .8; g.drawImage(bossSprite, -s / 2, -s / 2, s, s); g.globalCompositeOperation = 'source-over'; }
    } else { g.fillStyle = '#3a1f6e'; g.beginPath(); g.arc(0, 0, s * .3, 0, PI * 2); g.fill(); }
    g.restore(); g.globalAlpha = 1;
  }

  // ---- кадр ----
  let raf = 0, last = performance.now();
  function frame(now) {
    try { draw(now); } catch (e) { console.warn('stage', e); }   // сбой кадра не останавливает сцену
    raf = requestAnimationFrame(frame);
  }
  let qgen = 0;
  function draw(now) {
    if ((window.__bhq?.gen || 0) !== qgen) resize();
    const real = Math.min(.05, (now - last) / 1000); last = now; let dt = real;
    if (freeze > 0) { freeze -= dt; dt = 0; }          // хит-стоп: всё замирает на миг
    if (slowT > 0) { slowT -= dt; dt *= slow; } else slow = 1;
    clock += dt;
    if (!H_.hold) stepHero(dt); stepBoss(dt);
    H_.aura = Math.max(0, H_.aura - dt * 1.4);
    if (!W) resize();
    if (!W || !H) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!bg) bg = makeBg();
    shake *= Math.pow(.004, real);
    const ox = (Math.random() - .5) * shake, oy = (Math.random() - .5) * shake;
    g.drawImage(bg, -6 + ox * .5, -4 + oy * .5, W + 12, H + 8);
    g.translate(ox, oy);
    drawCoins(dt);
    drawBoss();
    if (H_.aura > 0) { const [cx, cy] = H_.chest || [heroX(), ground() - F() * .6]; const r = F() * (.55 + (1 - H_.aura) * .25); const gr = g.createRadialGradient(cx, cy, r * .2, cx, cy, r); gr.addColorStop(0, `rgba(${H_.auraCol},${H_.aura * .5})`); gr.addColorStop(1, `rgba(${H_.auraCol},0)`); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, PI * 2); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(heroX() + H_.pose.x * F(), ground() + 2, F() * .22, F() * .04, 0, 0, PI * 2); g.fill();
    drawHero(H_.pose);
    // шарики летят с поля в героя (заряжают удар)
    orbs = orbs.filter((o) => (o.t += dt) < o.life);
    for (const o of orbs) {
      const k = ease(o.t / o.life), tx_ = H_.chest?.[0] ?? heroX(), ty = H_.chest?.[1] ?? ground() - F() * .6;
      const x = lerp(o.x, tx_, k), y = lerp(H + 10, ty, k) - Math.sin(k * PI) * H * .25, s = lerp(H * .14, H * .06, k);
      g.globalAlpha = 1 - k * .3; g.drawImage(tile(o.t, 48), x - s / 2, y - s / 2, s, s); g.globalAlpha = 1;
    }
    for (const f of fx) f.t += dt;
    fx = fx.filter((f) => f.t < f.life);
    for (const f of fx) {
      const k = f.t / f.life;
      if (f.k === 'spark') {
        g.strokeStyle = f.col; g.lineWidth = 3 * f.s; g.globalAlpha = 1 - k; g.beginPath();
        for (let i = 0; i < 8; i++) { const a = f.a + i * PI / 4, r1 = 6 * f.s + k * 10, r2 = (18 + k * 30) * f.s * (i % 2 ? .6 : 1); g.moveTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); g.lineTo(f.x + Math.cos(a) * r2, f.y + Math.sin(a) * r2); }
        g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, (1 - k) * 9 * f.s, 0, PI * 2); g.fill();
      } else if (f.k === 'ring') { g.strokeStyle = f.col; g.globalAlpha = (1 - k) * .8; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 8 + k * 46 * f.s, 0, PI * 2); g.stroke(); }
      else if (f.k === 'beam') { g.globalAlpha = (1 - k); g.strokeStyle = f.col; g.lineWidth = 7 * (1 - k) + 2; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x2, f.y2); g.stroke(); }
      g.globalAlpha = 1;
    }
    parts = parts.filter((p) => (p.t += dt) < p.life);
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.col; g.fillRect(p.x, p.y, p.s, p.s); }
    g.globalAlpha = 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 03.12: счётчик серии ударов (держится 1,6 с после каскада ×2+) — крупно в центре снизу, как в файтингах
    if (comboT > 0) { comboT -= real; if (combo >= 2) {
      const a = Math.min(1, comboT / .3), sz = Math.max(18, H * .12) * (1 + Math.max(0, comboT - 1.3) * 1.5);
      g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.font = `900 ${Math.round(sz)}px Unbounded, system-ui`; g.lineWidth = sz * .2; g.strokeStyle = '#0B0620';
      const hx = W / 2, hy = H * .84; g.strokeText(`${combo} HITS`, hx, hy); g.fillStyle = combo >= 4 ? '#FF2BD6' : '#FFD34D'; g.fillText(`${combo} HITS`, hx, hy); g.globalAlpha = 1; } }
    if (flash > .02) { g.fillStyle = `rgba(${flashCol},${flash * .45})`; g.fillRect(0, 0, W, H); flash *= .86; }
    // надписи: крупные — по центру с «ударом» масштаба, мелкие — всплывают
    texts = texts.filter((t) => (t.t += real) < t.life);
    for (const t of texts) {
      const k = t.t / t.life;
      const sc = t.small ? 1 : (k < .1 ? 1.7 - k / .1 * .7 : 1 + Math.sin(k * 20) * .02);
      const size = (t.small ? Math.max(14, H * .085) : Math.max(22, H * .15)) * t.s * sc;
      g.globalAlpha = k > .75 ? (1 - k) / .25 : 1;
      g.font = `900 ${Math.round(size)}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const y = t.small ? t.y - k * 30 : t.y;
      g.lineWidth = Math.max(4, size * .16); g.strokeStyle = '#0B0620'; g.lineJoin = 'round'; g.strokeText(t.txt, t.x, y);
      if (!t.small) { g.fillStyle = '#FF2BD6'; g.fillText(t.txt, t.x + size * .05, y + size * .05); }
      g.fillStyle = t.col; g.fillText(t.txt, t.x, y);
      g.globalAlpha = 1;
    }
  }

  resize();
  addEventListener('resize', resize);
  raf = requestAnimationFrame(frame);
  banner(tx.fight, '#FFFFFF', 1, 1.1);

  return {
    resize,
    // один сбор на поле: info = { dmg, heal, sh, sup, cascade, tokens: {id: n}, special, cols: [[col, id]] }
    strike(info) {
      const hits = info.cascade + 1;
      for (const [c, t] of (info.cols || []).slice(0, 7)) orbs.push({ x: (c + .5) / 7 * W, t, life: rnd(.22, .32) });
      const top = Object.entries(info.tokens || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
      let name;
      if (info.special) name = SPECIAL_MOVE[info.special] || 'upper';
      else {
        name = TOKEN_MOVE[top] || 'punch';
        if (name === 'punch') { H_.alt = !H_.alt; if (H_.alt) name = 'cross'; }
        if (hits === 3) name = 'upper'; else if (hits >= 4) name = 'flykick';
      }
      const col = BRAND.tokens.find((t) => t.id === top)?.color || '#FF9A1F';
      play(name, { dmg: info.dmg, heal: info.heal, sh: info.sh, col, big: !!info.special || hits >= 3, crit: info.crit });
      if (info.gold) { say(`${tx.gold} +${info.loot} ₿P`, W / 2, H * .66, '#FFD34D', .62, 1, true); burst(W / 2, H * .6, '#FFD34D', 14, -1); }
      combo = hits; comboT = 1.6;
      if (VOX && (info.gold || hits >= 2 || info.special)) coinRain(bossX() - F() * .1, ground() - F() * .6, info.gold ? 12 : 3 + hits * 2);
      if (info.special) banner(tx.sp[info.special] || '', '#FFD34D', .9, .8);
      else if (hits >= 2) banner(`${tx.combo} ×${hits}`, hits >= 4 ? '#FF2BD6' : '#00F0FF', 1, 1 + Math.min(hits, 6) * .04);
      if (hits >= 3) say(tx.words[Math.min(hits, 5)], W / 2, H * .56, '#FFD34D', .7, .9, true);
      if (hits >= 3) { flash = .5; flashCol = '255,255,255'; }
    },
    superMove(dmg) {
      const p = [Math.round(dmg * .2), Math.round(dmg * .2), Math.round(dmg * .2)]; p.push(dmg - p[0] - p[1] - p[2]);
      play('super', { parts: p, big: true, col: '#FF2BD6' }); banner(tx.super, '#FF2BD6', 1.2, 1.05); slow = .55; slowT = .9;
    },
    assist(dmg) { banner(tx.friend, '#00F0FF', 1, .85); play('flykick', { dmg, big: true, col: '#00F0FF' }); },
    bossAttack() { bossAct('attack'); B.glow = 1; B.glowCol = '255,40,80'; },
    // удар босса долетел: hit — урон после щита, blocked — сколько снял щит
    bossHit(hit, blocked) {
      if (over) return;
      H_.queue.length = 0; H_.from = { ...H_.pose };
      if (hit > 0) { H_.keys = MOVES.hurt; H_.i = 0; H_.t = 0; shake = 14; flash = .8; flashCol = '255,40,80'; freeze = .09;
        spark(heroX() + F() * .1, ground() - F() * .6, '#FF2850', 1.3); say('-' + hit, heroX(), ground() - F() * 1.1, '#FF2850', 1.2, .8, true); }
      else { H_.keys = MOVES.guard; H_.i = 0; H_.t = 0; H_.aura = 1; H_.auraCol = '0,240,255'; spark(heroX() + F() * .25, ground() - F() * .6, '#00F0FF', 1); say(tx.block + ' 🛡', heroX(), ground() - F() * 1.1, '#00F0FF', 1, .8, true); }
      if (blocked && hit > 0) say('🛡 ' + blocked, heroX() + F() * .4, ground() - F() * .9, '#00F0FF', .8, .7, true);
    },
    // фишка босса (заморозка, лазер…): вспышка цвета и луч
    bossTrick(kind) {
      const col = { fog: '177,108,255', paper: '255,255,255', hack: '0,240,255', margin: '255,40,80', print: '120,220,90', freeze: '120,220,255', laser: '255,40,80', gas: '160,255,90', lock: '255,40,80', eat: '255,154,31', rug: '255,43,214', pump: '60,255,138', dump: '255,40,80' }[kind] || '255,43,214';
      B.glow = 1; B.glowCol = col;
      if (kind === 'laser') fx.push({ k: 'beam', x: bossX() - F() * .2, y: ground() - F() * .8, x2: bossX() - F() * .2 + rnd(-30, 30), y2: H + 20, col: `rgb(${col})`, t: 0, life: .45 });
    },
    // Монстр Газа: каждый ход KAI платит HP
    fee(n) { say(`⛽ -${n}`, heroX(), ground() - F() * 1.02, '#B8FF7A', .75, .7, true); },
    lowHp() { if (finishSaid) return; finishSaid = true; banner(tx.finish, '#FF2850', 1.3, .9); },
    // конец боя: победа — добивание, K.O. и поза победы; поражение — герой падает
    end(kind) {
      over = kind;
      if (kind === 'win') {
        slow = .35; slowT = 1.1; H_.queue.length = 0; H_.from = { ...H_.pose };
        H_.keys = MOVES.upper; H_.ev = { dmg: 0, big: true, col: '#FFD34D' }; H_.i = 0; H_.t = 0;
        setTimeout(() => { bossAct('ko'); flash = 1; flashCol = '255,255,255'; shake = 18; banner(tx.ko, '#FFD34D', 1.4, 1.5); }, 420);
        setTimeout(() => banner(tx.win, '#3CFF8A', 1.4, 1), 1500);
      } else {
        bossAct('win'); H_.queue.length = 0; H_.from = { ...H_.pose }; H_.keys = MOVES.ko; H_.i = 0; H_.t = 0;
        shake = 16; flash = 1; flashCol = '255,40,80';
        setTimeout(() => { banner(tx.ko, '#FF2850', 1.4, 1.5); }, 640);
        setTimeout(() => banner(tx.lose, '#A99BD6', 1.3, .9), 1500);
      }
    },
    stop() { cancelAnimationFrame(raf); removeEventListener('resize', resize); },
    // для проверок
    get debug() { return { pose: H_.pose, queue: H_.queue.length, fx: fx.length, parts: parts.length }; },
  };
}
