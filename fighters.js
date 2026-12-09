// Сцена боя «как в файтинге» над полем шариков (01.12; v14 03.12 — бойцы-актёры с приёмами). Свой рисунок, без чужих персонажей.
// Каждый сбор на поле = удар героя: Bitcoin — джеб/кросс, DMT-NAT — пинок, TAP — блок, Trac — лечение, Ordinals — заряд.
// Каскады = комбо (счётчик «КОМБО ×N»), фигуры Ordinals = спецудары, суперудар = серия, конец — добивание и K.O.
// Лёгкая графика: один 2D-холст, фон рисуется один раз, без shadowBlur в кадре, частиц не больше 70.
//
// Как поменять бойцов: герой — BRAND.hero (sprites — рисованный KAI по позам, 03.12; skin — цвета; img — одна картинка, смотрит вправо),
// босс — картинка media/art/boss-<id>.webp (смотрит влево). Приёмы KAI — HM, реакции босса — RE, атаки боссов — BST/BA (v14).
import { BRAND } from './brand.js';
import { tile, PIX, pixBuffer, pixBlit, pixDown, quantize, pixArt } from './tokens.js';
import { createRig, POSES, POSE_SPR, copyPose, lerpPose } from './kaiRig.js';
import { sfx } from './sfx.js';
import { kaiAtlas } from './kaiSprite.js';   // v26: KAI — нарисованные пиксельные кадры
import { buildArena } from './arenas.js';   // v16: своя арена у каждого босса (отдел арта)   // v16: звуки приёмов в момент попадания (sfx.move/whoosh/bossAtk/bossImpact/ko — если уже есть)

const PI = Math.PI;
// 03.12: арена «вокс» по референсу владельца (BRAND.art.arena = 'vox'); ?arena=ring — прежний рисованный ринг
const VOX = BRAND.art?.arena === 'vox' && new URLSearchParams(location.search).get('arena') !== 'ring';
// v21: киберпанк-варианты сцены (?cy=1|2) и размер бойцов (FS: при cy — на 30% меньше)
const CY = +(new URLSearchParams(location.search).get('cy') ?? 1) || 0, FS = CY ? .7 : 1;   // v22: «Неон-город» (cy=1) по умолчанию, ?cy=0 — прежняя арена
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => 1 - (1 - x) * (1 - x);
const rnd = (a, b) => a + Math.random() * (b - a);

const TX = {
  ru: { combo: 'КОМБО', words: ['', '', 'КОМБО', 'ЖЁСТКО!', 'БРУТАЛЬНО!', 'НЕВЕРОЯТНО!'], sp: { ape: 'АППЕРКОТ РЯДА', cat: 'ЦВЕТНОЙ ШТОРМ', puppet: 'УДАР О ЗЕМЛЮ', bomb: '₿-БОМБА' },
    crit: 'КРИТ!', gold: 'СОКРОВИЩЕ', super: 'СУПЕРУДАР!', halving: 'ХАЛВИНГ!', kaiSup: 'СУПЕР · ₿-ЯДРО', finishHim: 'ДОБЕЙ!', finish: 'ДОБИВАЙ!', ko: 'K.O.', win: 'ПОБЕДА', lose: 'ПОРАЖЕНИЕ', fight: 'БОЙ!', block: 'БЛОК', friend: 'ДРУГ В ДЕЛЕ!' },
  en: { combo: 'COMBO', words: ['', '', 'COMBO', 'BRUTAL!', 'SAVAGE!', 'UNSTOPPABLE!'], sp: { ape: 'ROW UPPERCUT', cat: 'COLOR STORM', puppet: 'GROUND SLAM', bomb: '₿-BOMB' },
    crit: 'CRIT!', gold: 'TREASURE', super: 'SUPER MOVE!', halving: 'HALVING!', kaiSup: 'SUPER · ₿-CORE', finishHim: 'FINISH IT!', finish: 'FINISH IT!', ko: 'K.O.', win: 'YOU WIN', lose: 'YOU LOSE', fight: 'FIGHT!', block: 'BLOCK', friend: 'FRIEND JOINS!' },
};

export function createStage(canvas, opt) {
  const tx = TX[opt.lang === 'ru' ? 'ru' : 'en'];
  const hero = BRAND.hero, skin = Object.assign({ body: '#4B2BD6', limb: '#2C1A78', limbF: '#3A25A0', ink: '#0B0620', visor: '#00F0FF', glove: '#FF9A1F', boot: '#00F0FF', scarf: '#FF2BD6', chest: '#FF9A1F' }, hero.skin || {});
  // v20: пиксельный режим (8-bit) — сцена рисуется в маленький буфер pb (масштаб RS css → буфер), потом палитра и увеличение без сглаживания
  const g0 = canvas.getContext('2d'); let g = g0, pb = null, RS = 1;
  let W = 0, H = 0, dpr = 1, bg = null, bossSprite = null, heroImg = null;
  // v19: боссы 768 px (-hd) — на плотности 3 384 px растягивались вдвое; нет файла — берём обычный
  const bossImg = new Image(); bossImg.onload = () => { bossSprite = null; };
  const hd = /\.webp$/.test(opt.bossImg || '') ? opt.bossImg.replace(/\.webp$/, '-hd.webp') : '';
  bossImg.onerror = () => { if (hd && bossImg.src.includes('-hd.')) bossImg.src = opt.bossImg; };
  bossImg.src = hd || opt.bossImg;
  if (hero.img) { heroImg = new Image(); heroImg.src = hero.img; }
  // 03.12: рисованный KAI — спрайт на каждую позу (media/toon/kai-<поза>.webp, смотрит вправо)
  // v16: картинки поз грузим только в режиме ?kai=sprite — по умолчанию KAI рисует кукла (kaiRig.js), 11 файлов ~115 КБ не нужны
  // v19: рисованные позы — разные персонажи (серый idle, бело-оранжевые и чёрные удары), поэтому по умолчанию кукла; ?kai=sprite — старые картинки поз
  const SPRK = new URLSearchParams(location.search).get('kai') === 'sprite';
  const spr = {}; if (SPRK && hero.sprites) for (const k of hero.sprites.list) { const im = new Image(); im.decoding = 'async'; im.src = hero.sprites.base + k + '.webp'; spr[k] = im; }
  const ringImg = !VOX && BRAND.art?.ring ? Object.assign(new Image(), { src: BRAND.art.ring }) : null; if (ringImg) ringImg.onload = () => { bg = null; };

  // ---- состояние ----
  let clock = 0, rclock = 0, freeze = 0, slow = 1, slowT = 0, shake = 0, flash = 0, flashCol = '255,255,255';
  let fx = [], parts = [], orbs = [], texts = [], over = null, finishSaid = false, combo = 0, comboT = 0;

  function resize() {
    hudB = 0;
    dpr = Math.min(devicePixelRatio || 1, window.__bhq?.cap || 3); qgen = window.__bhq?.gen || 0;
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (PIX.px) { pb = pixBuffer(canvas, dpr, H < 260 ? 1 : PIX.px); RS = pb.rs; } else { pb = null; RS = dpr; }
    pickSet();   // v25: низкая сцена — пиксель 1, чтобы босс 112 px влез
    bg = null; bossSprite = null; bossW = bossR = null;
  }
  const F = () => H * 0.66 * FS;                 // рост бойца
  const ground = () => H * (CY ? .9 : 0.93);
  const heroX = () => W * (CY ? .3 : .25), bossX = () => W * (CY ? .7 : .74);
  // v25: пиксельные спрайты боссов (media/px/boss-*.png, 112×112, палитра ORD32, контур) рисуются 1:1 — размер в буфере ровно 112 px
  // v26 (владелец: «качество лучше»): пиксель мельче (1,33–1,5 css), боссы 160 px с кадрами (дыхание ×4, атака, урон) — лист media/px/boss-<id>-<n>.png;
  // KAI — атлас кадров того же масштаба (kai-117 к боссам 160, kai-82 к 112). Набор выбирается под высоту сцены.
  const PXART = /media\/px\//.test(opt.bossImg || '');
  const BSETS = [[160, 176, 117], [112, 124, 82]]; let BSET = BSETS[0], bossFr = null, bossFW = [], bossFRd = [], KS = null;
  const sheets = {};
  const sheetImg = (n) => { if (!sheets[n]) { const im = new Image(); im.onload = () => { bossSprite = null; }; im.src = `media/px/boss-${opt.boss}-${n}.png?v=26`; sheets[n] = im; } return sheets[n]; };
  function pickSet() {
    if (!pb || !PXART) return; const T = Math.min(240, H * .72); let bd = 1e9;
    for (const b of BSETS) { const d = Math.abs(b[0] / RS - T); if (d < bd) { bd = d; BSET = b; } }
    sheetImg(BSET[0]); KS = kaiAtlas(BSET[2]);
  }
  const BSZ = () => (pb && PXART ? BSET[1] / RS : H * (BRAND.art?.cut ? .9 : 1.02) * FS);   // v21: размер спрайта босса

  // ---- 03.12 арена «вокс» (референс владельца): чёрная ночь, тёмные кубы с неоновой кромкой циан, оранжевый «Станок» сыплет ₿-монеты.
  // Рисуется один раз в холст; в кадре — только монеты (готовый спрайт, до 18 штук).
  const PR = () => CY === 1 ? { x: W * .5, y: H * .36, s: Math.max(12, H * .06) } : CY === 2 ? { x: W * .5, y: H * .42, s: Math.max(10, H * .05) } : { x: W * .5, y: H * .3, s: Math.max(16, H * .085) };   // Станок: центр верхней грани, полуширина
  // v16: арены (кубы, Станок, предметы боссов) — в arenas.js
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
  let coins = [], coinT = 0, arena = null;
  function coinRain(x, y, n, up = 1) { for (let i = 0; i < n && coins.length < 26; i++) coins.push({ x, y, vx: rnd(-90, 90), vy: rnd(-260, -60) * up, r: rnd(0, PI * 2), vr: rnd(-8, 8), s: rnd(.55, 1), t: 0 }); }
  function drawCoins(dt) {
    if (!VOX && !CY) return;
    const pr = PR(); coinT -= dt;
    if (coinT <= 0 && arena?.printer !== false) { coinT = rnd(.35, .8); coins.length < 18 && coins.push({ x: pr.x + rnd(-pr.s * .5, pr.s * .5), y: pr.y + pr.s * 1.6, vx: rnd(-30, 30), vy: rnd(10, 60), r: 0, vr: rnd(-4, 4), s: rnd(.45, .75), t: 0 }); }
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
  // v17 (производительность): фон сразу растянут на (W+12)×(H+8) — в кадре он копируется 1:1 по пикселям (без пересэмплирования полного экрана)
  // ===================== v21 (05.12, владелец: «в каком-то киберпанке поприкольней… тесно, персонажи крупные, буквы прикрывают») =====================
  // ?cy=1 — «Неон-город»: ночной город в 3 слоя глубины, неоновые вывески, светящийся ₿ на башне, мокрый пол с неоновой сеткой.
  // ?cy=2 — «Кубы и Станок» (как эталон владельца 03.12): чёрная сцена, поле неоновых кубов с кромкой циан, вдали — раскалённый ₿-станок,
  //          светящиеся оранжевые ₿ на кубах. Бойцы на ~30% меньше, вокруг воздух; надписи маленькие и не над бойцами.
  function cyberBg(b, v) {
    const gy = ground(); let sd = 7 + v * 13; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const glow = (col, blur, f) => { b.save(); b.shadowColor = col; b.shadowBlur = blur; f(); b.restore(); };
    const sky = b.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#020208'); sky.addColorStop(.55, v === 1 ? '#0b0624' : '#04050c'); sky.addColorStop(1, v === 1 ? '#2a0c3a' : '#0a0f1e');
    b.fillStyle = sky; b.fillRect(0, 0, W, H);
    const haze = b.createRadialGradient(W * .5, gy, 0, W * .5, gy, W * .7); haze.addColorStop(0, v === 1 ? 'rgba(255,60,170,.28)' : 'rgba(255,90,20,.22)'); haze.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = haze; b.fillRect(0, 0, W, H);
    // город: 3 слоя (дальний — тёмный и низкий, ближний — выше, с окнами и вывесками)
    const layers = v === 1 ? [[.55, '#0d0a22', .25], [.72, '#120b2c', .5], [.9, '#0a0716', 1]] : [[.62, '#070a14', .2], [.8, '#0a0e1a', .45]];
    for (const [hk, col, lit] of layers) {
      let x = -10;
      while (x < W + 10) {
        const w = 14 + rr() * 34 * (lit + .4), h = gy * (.18 + rr() * .42) * hk + gy * .08 * lit;
        b.fillStyle = col; b.fillRect(x, gy - h, w, h + 2);
        if (rr() < .35) { b.fillRect(x + w * .4, gy - h - 6 * lit - 2, 2, 6 * lit + 2); }   // антенна
        const wcol = ['rgba(0,240,255,', 'rgba(255,150,40,', 'rgba(255,43,214,'];
        for (let yy = gy - h + 5; yy < gy - 4; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) if (rr() < .22 * lit + .05) { b.fillStyle = wcol[(rr() * 3) | 0] + (.35 + lit * .5) + ')'; b.fillRect(xx, yy, 2, 2); }
        if (v === 1 && lit === 1 && rr() < .4) {   // вертикальная неоновая вывеска
          const c = rr() < .5 ? '#00F0FF' : '#FF2BD6', sy = gy - h + 8, sh = Math.min(h - 14, 26 + rr() * 30);
          glow(c, 10, () => { b.fillStyle = c; b.fillRect(x + w - 5, sy, 3, sh); });
        }
        x += w + 2 + rr() * 6;
      }
    }
    if (v === 1) {   // башня с ₿-вывеской в центре — из неё сыплются монеты
      const pr = PR(), bw = pr.s * 2.6, top = pr.y - pr.s * 1.2;
      b.fillStyle = '#0c0820'; b.fillRect(pr.x - bw / 2, top, bw, gy - top);
      b.strokeStyle = 'rgba(0,240,255,.5)'; b.lineWidth = 1; b.strokeRect(pr.x - bw / 2 + .5, top + .5, bw - 1, gy - top);
      glow('#FF7A1A', 22, () => { b.strokeStyle = '#FF9A1F'; b.lineWidth = 3; b.beginPath(); b.arc(pr.x, pr.y, pr.s * .95, 0, PI * 2); b.stroke();
        b.fillStyle = '#FFD34D'; b.font = `900 ${Math.round(pr.s * 1.3)}px Unbounded, system-ui`; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('₿', pr.x, pr.y + 1); });
      // мокрый пол: отражения и неоновая сетка в перспективе
      const fl = b.createLinearGradient(0, gy, 0, H); fl.addColorStop(0, '#1a0b2e'); fl.addColorStop(1, '#05030c'); b.fillStyle = fl; b.fillRect(0, gy - 1, W, H - gy + 1);
      b.strokeStyle = 'rgba(255,43,214,.45)'; b.lineWidth = 1;
      for (let i = -8; i <= 8; i++) { b.beginPath(); b.moveTo(W / 2 + i * 8, gy); b.lineTo(W / 2 + i * W * .16, H); b.stroke(); }
      for (let k = 0; k < 5; k++) { const y = gy + (H - gy) * Math.pow(k / 5, 1.6) + 1; b.globalAlpha = .25 + k * .1; b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke(); }
      b.globalAlpha = 1; glow('#00F0FF', 12, () => { b.fillStyle = '#00F0FF'; b.fillRect(0, gy - 1, W, 2); });
      return;
    }
    // v === 2: вдали раскалённый ₿-станок (куб с ₿ и свитком), поле неоновых кубов в 3 ряда
    const pr = PR(), cs = pr.s * 1.6;
    glow('#FF5A14', 30, () => { b.fillStyle = '#ff5a14'; b.fillRect(pr.x - cs, pr.y - cs * 1.3, cs * 1.6, cs * 1.6); });
    b.fillStyle = '#c23a0a'; b.beginPath(); b.moveTo(pr.x + cs * .6, pr.y - cs * 1.3); b.lineTo(pr.x + cs * .95, pr.y - cs * 1.55); b.lineTo(pr.x + cs * .95, pr.y + cs * .05); b.lineTo(pr.x + cs * .6, pr.y + cs * .3); b.fill();
    b.fillStyle = '#ff8a3a'; b.beginPath(); b.moveTo(pr.x - cs, pr.y - cs * 1.3); b.lineTo(pr.x - cs * .65, pr.y - cs * 1.55); b.lineTo(pr.x + cs * .95, pr.y - cs * 1.55); b.lineTo(pr.x + cs * .6, pr.y - cs * 1.3); b.fill();
    glow('#FFD34D', 10, () => { b.strokeStyle = '#FFD34D'; b.lineWidth = 2; b.font = `900 ${Math.round(cs * 1.1)}px Unbounded, system-ui`; b.textAlign = 'center'; b.textBaseline = 'middle'; b.strokeText('₿', pr.x - cs * .2, pr.y - cs * .5); });
    b.fillStyle = '#bfe6ff'; b.fillRect(pr.x + cs * .62, pr.y - cs * 1.1, cs * .55, cs * 1.2); b.fillStyle = '#5a8ab0'; for (let i = 0; i < 5; i++) b.fillRect(pr.x + cs * .7, pr.y - cs * .95 + i * cs * .2, cs * .38, 2);
    // кубы: ряды от дальнего к ближнему, торцы тёмные, кромка циан светится
    const rows = [[gy - H * .3, H * .1, .3], [gy - H * .16, H * .15, .55], [gy, H * .21, 1]];
    for (const [ry, cz, a] of rows) {
      for (let x = -cz * rr(); x < W + cz; x += cz * (1.05 + rr() * .5)) {
        const h = cz * (.5 + rr() * .7), top = ry - h;
        b.fillStyle = '#0b0f19'; b.fillRect(x, top, cz, h + 2);
        b.fillStyle = '#141b2b'; b.fillRect(x, top, cz, cz * .22);
        glow('#00F0FF', 8 * a, () => { b.strokeStyle = `rgba(63,246,255,${.35 + a * .5})`; b.lineWidth = 1.2; b.beginPath(); b.moveTo(x, top + h); b.lineTo(x + cz, top + h); b.moveTo(x, top); b.lineTo(x + cz, top); b.stroke(); });
        if (rr() < .35) { const r = cz * .2; glow('#FF7A1A', 14, () => { b.fillStyle = '#ff7a1a'; b.beginPath(); b.arc(x + cz * (.3 + rr() * .4), top - r * .3, r, 0, PI * 2); b.fill(); }); b.fillStyle = '#fff3c4'; b.font = `900 ${Math.round(r * 1.2)}px Unbounded, system-ui`; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('₿', x + cz * .5, top - r * .3 + 1); }
      }
    }
    const fl = b.createLinearGradient(0, gy, 0, H); fl.addColorStop(0, '#0a0f1c'); fl.addColorStop(1, '#03040a'); b.fillStyle = fl; b.fillRect(0, gy, W, H - gy);
    glow('#00F0FF', 14, () => { b.fillStyle = '#3ff6ff'; b.fillRect(0, gy, W, 2); });
  }
  // v22 «Неон-город» (выбор владельца 05.12): у каждого босса свой оттенок города, вывеска и погода; финальный Станок BRRR — зелёный
  // денежный город с огромным табло BRRR и дождём из купюр. a — главный неон, b — второй, haze — свечение горизонта, wx — погода.
  const COS = opt.cos || {};   // 06.12 Витрина: скин, эффект удара, дрон, супер, арена
  const ARENA_SK = {
    ar_gold:   { a: '#FFD34D', b: '#FF9A1F', haze: '255,190,60', sign: '₿ HODL', wx: 'rain' },
    ar_sakura: { a: '#FF7AD9', b: '#7AF0FF', haze: '255,110,200', sign: 'SAKURA', wx: 'petals' },
    ar_matrix: { a: '#3CFF8A', b: '#00FF9C', haze: '40,255,120', sign: 'MATRIX', wx: 'code' },
  };
  const THEME = (opt.boss !== 'brrr' && ARENA_SK[COS.arena]) || {
    bear:   { a: '#7fd8ff', b: '#3a6bff', haze: '90,170,255', sign: 'BEAR', wx: 'snow' },
    whale:  { a: '#2a9dff', b: '#00f0ff', haze: '40,140,255', sign: 'WHALE', wx: 'rain' },
    rug:    { a: '#ff2bd6', b: '#ffb02e', haze: '255,43,214', sign: 'RUG', wx: 'rain' },
    fud:    { a: '#b16cff', b: '#ff2850', haze: '150,80,255', sign: 'FUD', wx: 'fog' },
    gas:    { a: '#9cff3c', b: '#00f0ff', haze: '120,255,80', sign: 'GAS', wx: 'fog' },
    paper:  { a: '#f4f4ff', b: '#ff2bd6', haze: '255,90,200', sign: 'SELL', wx: 'rain' },
    pump:   { a: '#3cff8a', b: '#ffd34d', haze: '60,255,140', sign: 'PUMP', wx: 'rain' },
    bridge: { a: '#00f0ff', b: '#3a6bff', haze: '0,200,255', sign: 'BRIDGE', wx: 'rain' },
    liq:    { a: '#ff2850', b: '#ff9a1f', haze: '255,40,80', sign: 'LIQ', wx: 'rain' },
    brrr:   { a: '#7dff5a', b: '#ffd34d', haze: '110,255,70', sign: 'BRRR', wx: 'bills' },
  }[opt.boss] || { a: '#00f0ff', b: '#ff2bd6', haze: '255,60,170', sign: 'HODL', wx: 'rain' };
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');
  function neonCity(b) {
    const T = THEME, gy = ground(); let sd = 11 + T.sign.length * 7 + T.a.charCodeAt(2); const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const glow = (col, blur, f) => { b.save(); b.shadowColor = col; b.shadowBlur = blur; f(); b.restore(); };
    const fb = (txt, x, y, z, col, blur = 12) => glow(col, blur, () => { b.fillStyle = col; b.font = `900 ${Math.round(z)}px Unbounded, system-ui`; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText(txt, x, y); });
    const sky = b.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#020208'); sky.addColorStop(.6, '#0b0624'); sky.addColorStop(1, `rgb(${T.haze.split(',').map((v) => Math.round(v * .22)).join(',')})`);
    b.fillStyle = sky; b.fillRect(0, 0, W, H);
    const haze = b.createRadialGradient(W * .5, gy, 0, W * .5, gy, W * .75); haze.addColorStop(0, `rgba(${T.haze},.3)`); haze.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = haze; b.fillRect(0, 0, W, H);
    // звёзды / дроны вдали
    for (let i = 0; i < 40; i++) { b.fillStyle = `rgba(255,255,255,${.15 + rr() * .4})`; b.fillRect(rr() * W, rr() * gy * .45, 1, 1); }
    const wc = [T.a, T.b, '#ff9a1f', '#ffffff'], signs = [];
    const layers = [[.5, '#0c0a20', .25, 0], [.7, '#110b28', .55, 1], [.95, '#09060f', 1, 2]];
    for (const [hk, col, lit, li] of layers) {
      let x = -8;
      while (x < W + 8) {
        const w = 12 + rr() * 30 * (lit + .5), h = gy * (.2 + rr() * .45) * hk + gy * .06 * lit, top = gy - h;
        b.fillStyle = col; b.fillRect(x, top, w, h + 2);
        if (li === 2) { b.fillStyle = 'rgba(255,255,255,.05)'; b.fillRect(x, top, 1, h); }   // край крыши-контровой свет
        if (rr() < .4) { b.fillStyle = col; b.fillRect(x + w * .45, top - 7 * lit - 3, 1.5, 7 * lit + 3); if (li === 2) { b.fillStyle = '#ff2850'; b.fillRect(x + w * .45 - .5, top - 7 * lit - 4, 2.5, 2); } }
        const ws = li === 0 ? 4 : 5;
        for (let yy = top + 4; yy < gy - 3; yy += ws + 1) for (let xx = x + 2; xx < x + w - 3; xx += ws) if (rr() < .16 * lit + .05) {
          b.globalAlpha = .3 + lit * .55; b.fillStyle = wc[(rr() * 4) | 0]; b.fillRect(xx, yy, li === 0 ? 1 : 2, li === 0 ? 1 : 2); }
        b.globalAlpha = 1;
        if (li >= 1 && rr() < (li === 2 ? .45 : .25)) {   // вертикальная неоновая вывеска
          const c = rr() < .5 ? T.a : T.b, sy = top + 6, sh = Math.min(h - 12, 18 + rr() * 34);
          glow(c, 10, () => { b.fillStyle = c; b.fillRect(x + w - 4, sy, 2.5, sh); }); signs.push([x + w - 3, c]);
        }
        x += w + 1 + rr() * 5;
      }
    }
    // вывески босса: большое табло слева и ₿-башня в центре
    const pr = PR(), bw = pr.s * 2.6, top = pr.y - pr.s * 1.3;
    b.fillStyle = '#0a0718'; b.fillRect(pr.x - bw / 2, top, bw, gy - top);
    glow(T.a, 6, () => { b.strokeStyle = T.a; b.globalAlpha = .55; b.lineWidth = 1; b.strokeRect(pr.x - bw / 2 + .5, top + .5, bw - 1, gy - top); b.globalAlpha = 1; });
    for (let yy = top + pr.s * 2.3; yy < gy - 4; yy += 5) for (let xx = pr.x - bw / 2 + 3; xx < pr.x + bw / 2 - 3; xx += 4) if (rr() < .3) { b.fillStyle = rr() < .5 ? T.a : '#ff9a1f'; b.globalAlpha = .6; b.fillRect(xx, yy, 2, 2); }
    b.globalAlpha = 1;
    glow('#FF7A1A', 22, () => { b.strokeStyle = '#FF9A1F'; b.lineWidth = 3; b.beginPath(); b.arc(pr.x, pr.y, pr.s * .95, 0, PI * 2); b.stroke(); });
    fb('₿', pr.x, pr.y + 1, pr.s * 1.3, '#FFD34D', 18);
    const bx = W * (opt.boss === 'brrr' ? .5 : .16), by = gy * .38, bz = opt.boss === 'brrr' ? H * .075 : H * .05;
    if (opt.boss === 'brrr') {   // финал: огромное табло станка над городом, мигалки, купюры
      b.fillStyle = 'rgba(10,30,10,.85)'; b.fillRect(W * .4, gy * .24, W * .54, bz * 1.5);
      glow('#7dff5a', 16, () => { b.strokeStyle = '#7dff5a'; b.lineWidth = 2; b.strokeRect(W * .4 + 1, gy * .24 + 1, W * .54 - 2, bz * 1.5 - 2); });
      fb('$ BRRR $', W * .67, gy * .24 + bz * .78, bz, '#b8ff7a', 20);
      for (const xx of [W * .4, W * .94]) glow('#ff2850', 14, () => { b.fillStyle = '#ff2850'; b.beginPath(); b.arc(xx, gy * .24, 3, 0, PI * 2); b.fill(); });
    } else if (T.sign) {
      b.fillStyle = 'rgba(8,6,20,.9)'; const tw = bz * T.sign.length * .78 + 10; b.fillRect(bx - tw / 2, by - bz * .75, tw, bz * 1.5);
      glow(T.b, 8, () => { b.strokeStyle = T.b; b.lineWidth = 1.5; b.strokeRect(bx - tw / 2, by - bz * .75, tw, bz * 1.5); });
      fb(T.sign, bx, by + 1, bz, T.a, 14);
    }
    // туман у земли и мокрый пол с отражениями вывесок
    const fog = b.createLinearGradient(0, gy - H * .16, 0, gy); fog.addColorStop(0, 'rgba(0,0,0,0)'); fog.addColorStop(1, `rgba(${T.haze},.16)`); b.fillStyle = fog; b.fillRect(0, gy - H * .16, W, H * .16);
    const fl = b.createLinearGradient(0, gy, 0, H); fl.addColorStop(0, `rgb(${T.haze.split(',').map((v) => Math.round(v * .14) + 8).join(',')})`); fl.addColorStop(1, '#04030a'); b.fillStyle = fl; b.fillRect(0, gy - 1, W, H - gy + 1);
    for (const [sx, c] of signs) { const gr = b.createLinearGradient(0, gy, 0, H); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); b.globalAlpha = .28; b.fillStyle = gr; b.fillRect(sx - 1.5, gy, 3, H - gy); }
    { const gr = b.createLinearGradient(0, gy, 0, H); gr.addColorStop(0, '#ff9a1f'); gr.addColorStop(1, 'rgba(0,0,0,0)'); b.globalAlpha = .35; b.fillStyle = gr; b.fillRect(pr.x - pr.s, gy, pr.s * 2, H - gy); }
    b.globalAlpha = .5; b.strokeStyle = T.b; b.lineWidth = 1;
    for (let i = -9; i <= 9; i++) { b.beginPath(); b.moveTo(W / 2 + i * 9, gy); b.lineTo(W / 2 + i * W * .17, H); b.stroke(); }
    for (let k = 1; k < 5; k++) { const y = gy + (H - gy) * Math.pow(k / 5, 1.5); b.globalAlpha = .18 + k * .08; b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke(); }
    b.globalAlpha = 1; glow(T.a, 12, () => { b.fillStyle = T.a; b.fillRect(0, gy - 1, W, 2); });
    // неоновый контровой свет за бойцами — запечён в фон (в кадре ничего не стоит)
    for (const [x, r, rgb, a] of [[bossX(), BSZ() * .6, T.haze, .34], [heroX(), F() * .7, '0,240,255', .26]]) {
      const gr = b.createRadialGradient(x, gy - r * .75, 0, x, gy - r * .75, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); b.fillStyle = gr; b.fillRect(x - r, gy - r * 1.75, r * 2, r * 2); }
  }
  // погода и свет на бойцах — каждый кадр (дёшево: ≤ 60 штрихов)
  let wxP = null;
  function drawWeather(dt) {
    const T = THEME; if (!wxP) { wxP = []; for (let i = 0; i < (T.wx === 'fog' ? 0 : 46); i++) wxP.push({ x: Math.random() * W, y: Math.random() * H, v: .6 + Math.random() * .6 }); }
    if (T.wx === 'fog' || T.wx === 'smog') {
      const t = clock * 12; g.globalAlpha = .16; g.fillStyle = `rgb(${T.haze})`;
      for (let i = 0; i < 3; i++) { const y = ground() - H * (.08 + i * .1), x = ((t * (1 + i * .4) + i * 140) % (W + 260)) - 200; g.beginPath(); g.ellipse(x, y, 140, 14, 0, 0, PI * 2); g.fill(); g.beginPath(); g.ellipse(x - W * .6, y + 6, 120, 12, 0, 0, PI * 2); g.fill(); }
      g.globalAlpha = 1; return;
    }
    g.lineWidth = 1; const rain = T.wx === 'rain'; if (rain) { g.strokeStyle = 'rgba(170,210,255,.26)'; g.beginPath(); }   // дождь — один штрих на все капли
    for (const p of wxP) {
      if (T.wx === 'snow') { p.y += dt * 30 * p.v; p.x += Math.sin(clock * 2 + p.v * 9) * dt * 12; g.fillStyle = 'rgba(220,240,255,.7)'; g.fillRect(p.x, p.y, 1.6, 1.6); }
      else if (T.wx === 'petals') { p.y += dt * 35 * p.v; p.x += Math.sin(clock * 2 + p.v * 9) * dt * 25; g.fillStyle = 'rgba(255,150,215,.85)'; g.fillRect(p.x, p.y, 3, 2); }
      else if (T.wx === 'code') { p.y += dt * 160 * p.v; g.fillStyle = 'rgba(60,255,138,.55)'; g.fillRect(p.x | 0, p.y, 2, 5); g.fillRect(p.x | 0, p.y - 8, 2, 3); }
      else if (T.wx === 'bills') { p.y += dt * 45 * p.v; p.x += Math.sin(clock * 3 + p.v * 7) * dt * 20; g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(clock * 4 + p.v * 5)); g.fillStyle = 'rgba(140,220,110,.8)'; g.fillRect(-3, -1.5, 6, 3); g.restore(); }
      else { p.y += dt * 420 * p.v; p.x -= dt * 60 * p.v; g.moveTo(p.x, p.y); g.lineTo(p.x + 2.5, p.y - 9); }
      if (p.y > H) { p.y = -10; p.x = Math.random() * (W + 40); }
    }
    if (rain) g.stroke();
  }
  function drawBacklight() {   // неоновый контровой свет за бойцами и отражения на мокром полу
    const s = BSZ(), bx = bossX() - BOSS.x * DB(), gy = ground();
    if (bossSprite && !BOSS.dead && Math.abs(BOSS.rot) < .5 && BOSS.y < .05) {   // отражение босса в луже
      g.save(); g.globalAlpha = .16; g.translate(bx, gy + (s * .04)); g.scale(BOSS.sx, -BOSS.sy * .55); g.drawImage(bossSprite, -s / 2, -s * .04, s, s); g.restore(); g.globalAlpha = 1;
    }
  }
  function rimBake(src) {   // кайма цвета города по краю босса (свет от неона) — один раз в спрайт
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const q = c.getContext('2d'), d = Math.max(2, src.width * .012);
    q.globalAlpha = .6; q.drawImage(silh(src, THEME.a), -d, 0); q.globalAlpha = 1; q.drawImage(src, 0, 0); return c;
  }
  // ===== 06.12 Витрина (arsenal.js): что надето — opt.cos { skin, fx, drone, sup, arena }. Всё видно в бою =====
  function cosHit(hx, hy, bx, by, big) {
    const f = COS.fx, sk = COS.skin;
    if (f === 'fx_bolt') fx.push({ k: 'bolt', x: bx, y: by, s: big ? 1.3 : 1, t: 0, life: .26 });
    else if (f === 'fx_fire') { fx.push({ k: 'fireb', x: hx, y: hy, s: big ? 1.3 : 1, t: 0, life: .5 }); burst(hx, hy, '#FF5A1A', big ? 10 : 6, -1); }
    else if (f === 'fx_glitch') fx.push({ k: 'glitch', x: bx, y: by, s: big ? 1.3 : 1, t: 0, life: .24 });
    if (sk === 'ninja') fx.push({ k: 'slash', x: hx - F() * .2, y: hy, col: '#FF2850', s: big ? 1.2 : .9, t: 0, life: .22 });
    else if (sk === 'whaler') { burst(hx, hy, '#7FD8FF', big ? 12 : 7, -1); fx.push({ k: 'ring', x: hx, y: hy, col: '#1FA8FF', s: 1.2, t: 0, life: .35 }); }
    else if (sk === 'miner') burst(hx, hy, '#FFD34D', big ? 10 : 6);
  }
  const droneXY = () => [heroX() + KAI.x * DK() - F() * .34, ground() - F() * 1.1 + Math.sin(rclock * 3) * 4 - Math.max(0, KAI.y) * F() * .3];
  function drawCos() {
    if (COS.skin === 'miner' && KAI.chest && !over) {   // налобный фонарь майнера: конус света вперёд
      const x = KAI.chest[0] + F() * .05, y = KAI.chest[1] - F() * .3, L = F() * 1.15, gr = g.createLinearGradient(x, y, x + L, y);
      gr.addColorStop(0, 'rgba(255,230,140,.42)'); gr.addColorStop(1, 'rgba(255,230,140,0)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + L, y - F() * .3); g.lineTo(x + L, y + F() * .3); g.lineTo(x, y + 3); g.closePath(); g.fill();
      g.fillStyle = '#FFF3C4'; g.fillRect(x - 3, y - 3, 6, 6);
    }
    if (COS.drone) {   // дрон-помощник парит за плечом KAI
      const [x, y] = droneXY(), z = Math.max(7, F() * .09), med = COS.drone === 'dr_medic', c = med ? '#3CFF8A' : '#00F0FF';
      g.globalAlpha = .5; g.drawImage(glowSpr(med ? '60,255,138' : '0,240,255'), x - z * 2.2, y - z * 2.2, z * 4.4, z * 4.4); g.globalAlpha = 1;
      g.fillStyle = '#0B0620'; g.fillRect(x - z, y - z * .45, z * 2, z * .9); g.fillStyle = '#26314a'; g.fillRect(x - z + 2, y - z * .45 + 2, z * 2 - 4, z * .9 - 4);
      g.fillStyle = c; g.fillRect(x - z, y + z * .45 - 2, z * 2, 2);
      g.fillStyle = (rclock * 4 | 0) % 2 ? c : '#fff'; g.fillRect(x + z * .25, y - z * .2, z * .45, z * .4);
      const rw = z * (.6 + Math.abs(Math.sin(rclock * 40)) * .5); g.fillStyle = '#cfe8ff'; g.fillRect(x - z * .8 - rw / 2, y - z * .75, rw, 2); g.fillRect(x + z * .8 - rw / 2, y - z * .75, rw, 2);
      g.fillStyle = '#0B0620'; g.fillRect(x - z * .8, y - z * .75, 2, z * .3); g.fillRect(x + z * .8, y - z * .75, 2, z * .3);
      if (med) { g.fillStyle = '#3CFF8A'; g.fillRect(x - z * .55, y - z * .12, z * .5, z * .16); g.fillRect(x - z * .38, y - z * .3, z * .16, z * .5); }
    }
  }
  function drawCosFx(f, k) {
    if (f.k === 'bolt') {   // молния с неба в босса: 3 ломаных, мерцают
      for (let j = 0; j < 3; j++) {
        g.beginPath(); let x = f.x + rnd(-20, 20), y = 0; g.moveTo(x, y);
        while (y < f.y) { y += rnd(10, 22); x += rnd(-12, 12); g.lineTo(x, Math.min(y, f.y)); }
        g.globalAlpha = (1 - k) * .45; g.strokeStyle = '#00F0FF'; g.lineWidth = 6 * f.s; g.stroke();
        g.globalAlpha = 1 - k; g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.stroke();
      }
    } else if (f.k === 'fireb') {   // горящий ₿ раздувается и гаснет
      const z = F() * .42 * f.s * (1 + k * .6); g.globalAlpha = 1 - k; g.font = `900 ${Math.round(z)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 4; g.strokeStyle = '#7a1a00'; g.strokeText('₿', f.x, f.y - k * 20); g.fillStyle = k < .3 ? '#FFF3C4' : '#FF9A1F'; g.fillText('₿', f.x, f.y - k * 20);
    } else if (f.k === 'glitch') {   // цветные полосы-сдвиги поперёк босса
      const s = BSZ() * .55 * f.s;
      for (let j = 0; j < 7; j++) { g.globalAlpha = (1 - k) * .6; g.fillStyle = j % 2 ? '#FF2BD6' : '#00F0FF'; g.fillRect(f.x - s * .5 + rnd(-s * .25, s * .25), f.y - s * .6 + j * s * .17 + rnd(-3, 3), s * rnd(.5, 1), rnd(3, 7)); }
    } else if (f.k === 'laser') {
      g.globalAlpha = (1 - k) * .5; g.strokeStyle = '#00F0FF'; g.lineWidth = 6; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x2, f.y2); g.stroke();
      g.globalAlpha = 1 - k; g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#BFF8FF'; g.fillRect(f.x2 - 4, f.y2 - 4, 8, 8);
    } else if (f.k === 'mend') {   // дрон-медик: зелёный плюс над KAI
      const [x, y] = KAI.chest || [heroX(), ground() - F() * .6]; g.globalAlpha = 1 - k; g.fillStyle = '#3CFF8A'; const z = F() * .12, yy = y - F() * .3 - k * 30;
      g.fillRect(x - z, yy - z * .3, z * 2, z * .6); g.fillRect(x - z * .3, yy - z, z * .6, z * 2);
      g.font = `900 ${Math.round(Math.max(10, H * .05))}px Unbounded, system-ui`; g.textAlign = 'center'; g.fillText('+' + (f.n || 3) + ' HP', x, yy - z * 1.6);
    } else if (f.k === 'orbit') {   // орбитальный ₿-луч: столб света сверху в босса
      const x = bossX() - BOSS.x * DB(), w = BSZ() * .42 * Math.sin(Math.min(1, k * 1.3) * PI), gy = ground();
      g.globalAlpha = .85 * (1 - k * .5); const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, 'rgba(255,154,31,0)'); gr.addColorStop(.5, '#FFF3C4'); gr.addColorStop(1, 'rgba(255,154,31,0)');
      g.fillStyle = gr; g.fillRect(x - w / 2, 0, w, gy); g.fillStyle = '#FF9A1F'; g.globalAlpha = 1 - k; g.fillRect(x - w, gy - 3, w * 2, 6);
      if (k < .1) { flash = Math.max(flash, .5); flashCol = '255,200,120'; shake = Math.max(shake, 14); }
    } else if (f.k === 'storm') {   // шторм блоков: оранжевые кубы падают на босса
      const x0 = bossX() - BOSS.x * DB(), s = BSZ(), z = s * .13;
      for (let j = 0; j < 9; j++) { const q = Math.min(1, Math.max(0, k * 1.7 - j * .07)); if (!q) continue; const x = x0 + (j - 4) * s * .1, y = -z + (ground() - s * .35 + (j % 3) * 8) * q;
        g.globalAlpha = q < 1 ? 1 : Math.max(0, 1 - (k - .8) * 5); g.fillStyle = '#0B0620'; g.fillRect(x - z / 2 - 2, y - z / 2 - 2, z + 4, z + 4); g.fillStyle = j % 2 ? '#FF9A1F' : '#FFD34D'; g.fillRect(x - z / 2, y - z / 2, z, z);
        g.fillStyle = '#fff6'; g.fillRect(x - z / 2, y - z / 2, z, 3); }
    } else return false;
    return true;
  }
  function makeBg() {
    const c0 = makeBg0(), c = document.createElement('canvas'); c.width = Math.round((W + 12) * dpr); c.height = Math.round((H + 8) * dpr);
    const q = c.getContext('2d'); q.drawImage(c0, 0, 0, c.width, c.height); return c;
  }
  function makeBg0() {
    const c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const b = c.getContext('2d'); b.scale(dpr, dpr);
    if (CY === 1) { neonCity(b); return c; }
    if (CY) { cyberBg(b, CY); return c; }
    if (VOX) { arena = buildArena(opt.boss, b, W, H, { ground: ground(), coin: coinSpr() }); return c; }   // v16: арена по боссу (arenas.js), рисуется один раз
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
  // v16: силуэты босса для кадра попадания — белый (1–2 кадра) и красный (100 мс); рисуются один раз
  let bossW = null, bossR = null, bossG = null;
  function silh(src, col) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const q = c.getContext('2d');
    q.drawImage(src, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, c.width, c.height); return c;
  }
  // v16: мягкое свечение (аура KAI, шар Ordinals) — готовый спрайт на цвет вместо градиента в каждом кадре
  const glowC = {};
  function glowSpr(rgb, core) {
    const key = rgb + (core || ''); if (glowC[key]) return glowC[key];
    const z = 96, c = document.createElement('canvas'); c.width = c.height = z; const q = c.getContext('2d'), m = z / 2;
    const gr = q.createRadialGradient(m, m, core ? 1 : z * .1, m, m, m);
    if (core) { gr.addColorStop(0, core); gr.addColorStop(.4, `rgb(${rgb})`); } else gr.addColorStop(0, `rgba(${rgb},1)`);
    gr.addColorStop(1, `rgba(${rgb},0)`); q.fillStyle = gr; q.fillRect(0, 0, z, z); return (glowC[key] = c);
  }
  // босс: арт с мягкой круглой маской, чтобы фон арта растворился в сцене
  let bossLF = .2;   // v19: доля ширины спрайта до переднего края босса
  const FACE_R = new Set(['bear']);   // v19: эти боссы нарисованы лицом вправо (от KAI)
  function pixSprite(c) {
    const S = c.width, q = c.getContext('2d'), d = q.getImageData(0, 0, S, S);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 120 ? 255 : 0;
    q.putImageData(d, 0, 0);
    const o = document.createElement('canvas'); o.width = o.height = S; const b = o.getContext('2d', { willReadFrequently: true }), k = silh(c, '#0b0620');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.drawImage(k, dx, dy);
    b.drawImage(c, 0, 0); quantize(b, S, S); return o;
  }
  // v20: в пиксельном режиме спрайт босса — сразу в размер буфера (чёткие пиксели)
  function makeBoss() {
    if (!bossImg.complete || !bossImg.naturalWidth) return null;
    const S = Math.round(BSZ() * (pb ? RS : dpr)); const c = document.createElement('canvas'); c.width = c.height = S; const b = c.getContext('2d', { willReadFrequently: true });
    b.imageSmoothingQuality = 'high'; if (PXART) b.imageSmoothingEnabled = false;
    if (FACE_R.has(opt.boss) && !PXART) { b.translate(S, 0); b.scale(-1, 1); }   // v19: арт смотрит вправо — отражаем к KAI
    const sh = pb && PXART ? sheets[BSET[0]] : null; bossFr = null; bossFW = []; bossFRd = [];
    if (sh?.naturalWidth) {   // v26: лист кадров — кадр 0 основной, остальные режем в свои холсты
      b.drawImage(sh, 0, 0, S, S, 0, 0, S, S); bossFr = [];
      for (let i = 0; i < Math.floor(sh.naturalWidth / S); i++) { const fc = document.createElement('canvas'); fc.width = fc.height = S; fc.getContext('2d').drawImage(sh, i * S, 0, S, S, 0, 0, S, S); bossFr.push(CY === 1 ? rimBake(fc) : fc); }
    } else b.drawImage(bossImg, 0, 0, S, S);
    b.setTransform(1, 0, 0, 1, 0, 0);
    try {   // v19: где у этого босса передний (левый) край силуэта на уровне груди — до него и доходит атака
      const y0 = Math.round(S * .3), d = b.getImageData(0, y0, S, Math.round(S * .4)).data, w = S, h = d.length / 4 / w; let mx = w;
      for (let y = 0; y < h; y += 3) for (let x = 0; x < mx; x++) if (d[(y * w + x) * 4 + 3] > 60) { mx = x; break; }
      bossLF = Math.min(.45, mx / S);
    } catch { bossLF = .2; }
    if (pb && PXART) return c;   // v25: спрайт уже в палитре и с контуром
    if (pb) return pixSprite(c);   // v20: 8-bit — жёсткие края и тёмный контур в 1 пиксель (как у пиксельных Ordinals)
    if (BRAND.art?.cut) return c;   // 03.12: рисованные боссы уже вырезаны (прозрачный фон) — маска не нужна
    b.globalCompositeOperation = 'destination-in';
    const m = b.createRadialGradient(S * .5, S * .48, S * .28, S * .5, S * .5, S * .5); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = m; b.fillRect(0, 0, S, S);
    return c;
  }

  // =====================================================================================
  // v14 (03.12, владелец: «в бою ничего не происходит — больше приёмов, руками, ногами»): бойцы-актёры с ключевыми кадрами.
  // У актёра: сдвиг x (доли дистанции D, плюс — к сопернику), подъём y (доли роста F), наклон rot (плюс — вперёд),
  // сжатие sx/sy, прозрачность, спрайт позы (KAI). Приём = список ключей [мс, цель, событие]. Шлейф-послеобразы на рывках.
  // Камера приближает на спецприёмах, хит-стоп и замедление — на сильных ударах. Всё — один 2D-холст, без новых картинок для боссов.
  // =====================================================================================
  const D = () => bossX() - heroX();
  const DK = () => D() * .5, DB = () => D() * .6;   // шаг KAI и босса: доли дистанции — чтобы кулак доставал до края соперника, а не входил в него
  const actor = (dir) => ({ dir, x: 0, y: 0, rot: 0, sx: 1, sy: 1, a: 1, tn: 0, kx: 0, tw: 0, spr: 'idle', track: null, ti: 0, tt: 0, from: null, ev: null, queue: [], trail: [], lastX: 0, lastY: 0 });
  const KAI = actor(1), BOSS = actor(-1);
  KAI.aura = 0; KAI.auraCol = '0,240,255'; BOSS.wob = 0; BOSS.flash = 0; BOSS.glow = 0; BOSS.glowCol = '255,40,80'; BOSS.dead = 0;
  const K = (d, o = {}) => ({ d, ...o });
  // v17: tw — наклон КОРПУСА босса отдельно от ног (спрайт режется по поясу в drawBossA); плюс — к KAI, минус — откинулся назад
  const FIELDS = ['x', 'y', 'rot', 'sx', 'sy', 'a', 'tn', 'kx', 'tw'];
  const HOME = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, a: 1, tn: 0, kx: 0, tw: 0 };
  // v15: кукла KAI на шарнирах (kaiRig.js); ?kai=sprite — старые картинки поз
  const RIG = !SPRK ? createRig({ skin: opt.skin }) : null;
  KAI.pose = copyPose(POSES.idle); KAI.pFrom = null; KAI.pTo = null; KAI.sm = null; KAI.smT = 0;
  const smear = [];   // след бьющей конечности: последние точки кулака/стопы
  // ---- приёмы KAI (спрайты: idle guard punch kick hit win run upper sweep special ko) ----
  // v15: p — поза куклы (kaiRig.js POSES), sm — какой конечностью бьёт (след удара и точка искры), tn — разворот (вертушка)
  const HM = {
    // v20 (владелец: «сделай удар рукой, удар ногой»): приёмы кнопок РУКА/НОГА — читаемые на маленьком экране: заметный замах, удар,
    // задержка на попадании, спокойный возврат. Рука — по очереди левой и правой, нога — всегда высокий удар.
    pjab:  [K(120, { x: .08, p: 'jabW' }), K(70, { x: .36, p: 'jab', ev: 'hit', re: 'push', sm: 'aF' }), K(160, {}), K(170, { ...HOME, p: 'idle' })],
    pcross:[K(130, { x: .1, p: 'crossW' }), K(70, { x: .4, p: 'cross', ev: 'hit', re: 'push', sm: 'aB' }), K(160, {}), K(180, { ...HOME, p: 'idle' })],
    pkick: [K(160, { x: .1, p: 'kickW' }), K(85, { x: .3, p: 'kick', ev: 'hit', re: 'body', sm: 'lF' }), K(180, {}), K(200, { ...HOME, p: 'idle' })],
    jab:   [K(70, { x: .12, p: 'jabW' }), K(55, { x: .34, p: 'jab', ev: 'hit', re: 'push', sm: 'aF' }), K(110, {}), K(170, { ...HOME, p: 'idle' })],
    cross: [K(90, { x: .2, p: 'crossW' }), K(60, { x: .4, p: 'cross', ev: 'hit', re: 'push', sm: 'aB' }), K(110, {}), K(190, { ...HOME, p: 'idle' })],
    hook:  [K(100, { x: .24, p: 'hookW' }), K(70, { x: .38, p: 'hook', ev: 'hit', re: 'hook', sm: 'aF' }), K(120, { p: 'hookE' }), K(190, { ...HOME, p: 'idle' })],
    kick:  [K(90, { x: .18, p: 'kickW' }), K(70, { x: .3, p: 'kick', ev: 'hit', re: 'body', sm: 'lF' }), K(140, {}), K(200, { ...HOME, p: 'idle' })],
    knee:  [K(110, { x: .42, p: 'grab' }), K(80, { x: .5, y: .08, p: 'knee', ev: 'hit', re: 'body', sm: 'lF' }), K(130, { y: 0, p: 'grab' }), K(200, { ...HOME, p: 'idle' })],
    low:   [K(100, { x: .34, p: 'run' }), K(70, { x: .42, p: 'sweep', ev: 'hit', re: 'down', sm: 'lF' }), K(170, {}), K(200, { ...HOME, p: 'idle' })],
    spin:  [K(90, { x: .2, p: 'kickW' }), K(130, { x: .3, y: .08, tn: 3.14, p: 'spinM' }), K(90, { x: .32, y: .05, tn: 6.28, p: 'round', ev: 'hit', re: 'big', sm: 'lF' }), K(0, { tn: 0 }),
            K(150, { y: 0 }), K(200, { ...HOME, p: 'idle' })],
    upper: [K(100, { x: .4, p: 'run' }), K(80, { x: .46, p: 'upW' }), K(80, { x: .5, y: .16, p: 'upper', ev: 'hit', re: 'launch', sm: 'aF' }), K(170, { y: .1 }), K(150, { y: 0, p: 'crouch' }), K(200, { ...HOME, p: 'idle' })],
    throw: [K(110, { x: .46, p: 'run' }), K(70, { x: .52, p: 'grab', ev: 'grab' }), K(380, { x: .46, p: 'throw' }), K(90, { p: 'throwE', ev: 'hit', re: 'none' }), K(220, { ...HOME, p: 'idle' })],
    fly:   [K(100, { x: .2, p: 'crouch' }), K(160, { x: .42, y: .45, p: 'tuck' }), K(80, { x: .5, y: .2, p: 'flyK', ev: 'hit', re: 'big', sm: 'lF' }), K(160, { x: .4, y: 0, p: 'crouch' }), K(200, { ...HOME, p: 'idle' })],
    slam:  [K(120, { x: .2, p: 'crouch' }), K(180, { x: .45, y: .7, p: 'slamUp' }), K(110, { x: .5, y: 0, p: 'slam', ev: 'hit', re: 'down', quake: 1, sm: 'aF' }), K(140, {}), K(200, { ...HOME, p: 'idle' })],
    block: [K(90, { x: -.04, p: 'block', ev: 'shield' }), K(160, { x: -.02 }), K(60, { x: .34, p: 'jab', ev: 'hit', re: 'push', sm: 'aF' }), K(180, { ...HOME, p: 'idle' })],
    heal:  [K(140, { y: .06, p: 'heal', ev: 'heal' }), K(160, { y: 0 }), K(60, { x: .38, p: 'cross', ev: 'hit', re: 'push', sm: 'aB' }), K(170, { ...HOME, p: 'idle' })],
    charge:[K(160, { x: -.04, p: 'chargeW', ev: 'charge' }), K(90, { x: .06, p: 'charge', ev: 'blast' }), K(200, { ev: 'hit', re: 'push' }), K(170, { ...HOME, p: 'idle' })],
    // спецприём (крупное комбо): камера ближе, замедление, серия руками и ногами + апперкот + выстрел
    rush:  [K(120, { x: .36, p: 'run', ev: 'zoom' }), K(55, { x: .34, p: 'jab', ev: 'hit', re: 'push', sm: 'aF' }), K(55, { x: .38, p: 'cross', ev: 'hit', re: 'push', sm: 'aB' }),
            K(70, { x: .38, p: 'hook', ev: 'hit', re: 'hook', sm: 'aF' }), K(75, { x: .3, p: 'kick', ev: 'hit', re: 'body', sm: 'lF' }), K(80, { x: .46, p: 'upW' }),
            K(90, { x: .5, y: .3, p: 'upper', ev: 'hit', re: 'launch', sm: 'aF' }), K(160, { x: .3, y: .1, p: 'charge', ev: 'blast' }), K(200, { y: 0, ev: 'hit', re: 'big' }),
            K(220, { ...HOME, p: 'idle', ev: 'unzoom' })],
    super: [K(260, { x: -.05, p: 'chargeW', ev: 'charge' }), K(110, { x: .36, p: 'run', ev: 'zoom' }), K(55, { x: .34, p: 'jab', ev: 'hit', re: 'push', sm: 'aF' }), K(55, { p: 'cross', ev: 'hit', re: 'push', sm: 'aB' }),
            K(70, { x: .3, p: 'kick', ev: 'hit', re: 'body', sm: 'lF' }), K(90, { x: .3, tn: 3.14, p: 'spinM' }), K(80, { tn: 6.28, p: 'round', ev: 'hit', re: 'big', sm: 'lF' }), K(0, { tn: 0 }),
            K(80, { x: .46, p: 'upW' }), K(100, { x: .5, y: .28, p: 'upper', ev: 'hit', re: 'launch', sm: 'aF' }), K(170, { x: .35, y: .15, p: 'charge', ev: 'blast' }), K(160, { y: 0 }),
            K(240, { ...HOME, p: 'idle', ev: 'unzoom' })],
    hurt:  [K(70, { x: -.1, y: .03, p: 'hurt' }), K(200, { x: -.12 }), K(230, { ...HOME, p: 'idle' })],
    down:  [K(110, { x: -.05, y: .2, rot: -.4, p: 'hurt' }), K(150, { x: .05, y: 0, rot: 0, p: 'down' }), K(380, {}), K(160, { x: -.2, p: 'crouch' }), K(200, { ...HOME, p: 'idle' })],
    guard: [K(70, { x: -.08, p: 'block' }), K(220, { x: -.06 }), K(180, { ...HOME, p: 'idle' })],
    flip:  [K(140, { y: .45, rot: -3.14, p: 'tuck' }), K(140, { y: .1, rot: -6.28 }), K(0, { rot: 0 }), K(90, { y: 0, p: 'crouch' }), K(220, { ...HOME, p: 'idle' })],
    ko:    [K(110, { x: -.05, y: .2, rot: -.4, p: 'hurt' }), K(240, { x: .08, y: 0, rot: 0, p: 'ko', ev: 'kod' })],
    win:   [K(160, { y: .25, p: 'win' }), K(160, { y: 0, p: 'crouch' }), K(140, { p: 'win' }), K(160, { y: .2 }), K(160, { y: 0 })],
    finish:[K(110, { x: .36, p: 'run', ev: 'zoom' }), K(55, { x: .34, p: 'jab', ev: 'hit', re: 'push', sm: 'aF' }), K(60, { x: .38, p: 'cross', ev: 'hit', re: 'push', sm: 'aB' }),
            K(70, { x: .3, p: 'kick', ev: 'hit', re: 'body', sm: 'lF' }), K(80, { x: .46, p: 'upW' }), K(90, { x: .5, y: .26, p: 'upper', ev: 'hit', re: 'ko', sm: 'aF' }),
            K(260, { y: .1, p: 'charge' }), K(200, { x: .2, y: 0, p: 'win' })],
  };
  // v18: супер KAI с врезкой — 0,6 с стойка-заряд под кат-ин, в конце луч ₿-ядра вместо шара
  HM.super2 = [K(620, { x: -.05, p: 'chargeW', ev: 'charge' }), ...HM.super.slice(1).map((k) => (k.ev === 'blast' ? { ...k, ev: 'beam' } : k))];
  const MOVE_NAME = { ru: { jab: 'ДЖЕБ', cross: 'КРОСС', hook: 'ХУК', kick: 'УДАР НОГОЙ', knee: 'КОЛЕНО', low: 'ПОДСЕЧКА', spin: 'ВЕРТУШКА', upper: 'АППЕРКОТ', throw: 'БРОСОК', fly: 'УДАР В ПРЫЖКЕ', slam: 'УДАР С НЕБА', rush: 'ШКВАЛ KAI', charge: 'ЗАРЯД ORDINALS', block: 'БЛОК + КОНТРА', heal: 'ЛЕЧЕНИЕ TRAC' },
    en: { jab: 'JAB', cross: 'CROSS', hook: 'HOOK', kick: 'FRONT KICK', knee: 'KNEE STRIKE', low: 'LEG SWEEP', spin: 'SPIN KICK', upper: 'UPPERCUT', throw: 'THROW', fly: 'FLYING KICK', slam: 'SKY SLAM', rush: 'KAI RUSH', charge: 'ORDINALS BLAST', block: 'BLOCK + COUNTER', heal: 'TRAC HEAL' } }[opt.lang === 'ru' ? 'ru' : 'en'];
  MOVE_NAME.pjab = MOVE_NAME.jab; MOVE_NAME.pcross = MOVE_NAME.cross; MOVE_NAME.pkick = MOVE_NAME.kick;   // v20: приёмы кнопок РУКА/НОГА
  // ---- реакции босса на удар ----
  // v15: отдача босса — резкий отлёт, сплющивание/перекос (kx) в сторону удара, упругий возврат с перелётом
  // v16: опора отдачи — у ног босса (drawBossA), поэтому kx+ откидывает верх ОТ KAI, rot+ (body) складывает к KAI. Ноги стоят на полу.
  const RE = {
    push:   [K(45, { x: -.18, rot: -.12, sx: .9, sy: 1.06, kx: .06 }), K(90, { x: -.2, rot: -.07, sx: .96, sy: 1.02, kx: .03 }), K(110, { x: .02, rot: .03, sx: 1.03, sy: .98, kx: -.02 }), K(140, { x: 0, rot: 0, sx: 1, sy: 1, kx: 0 })],
    hook:   [K(50, { x: -.14, rot: -.2, sx: .86, sy: 1.04, kx: .1 }), K(120, { x: -.18, rot: -.14, sx: .94, kx: .05 }), K(130, { x: .02, rot: .05, sx: 1.03, kx: -.03 }), K(150, { x: 0, rot: 0, sx: 1, sy: 1, kx: 0 })],
    body:   [K(50, { x: -.3, rot: .2, sx: .84, sy: .88, kx: -.06 }), K(130, { x: -.34, rot: .15, sx: .92, sy: .94, kx: -.03 }), K(140, { x: .02, rot: -.04, sx: 1.04, sy: 1.03, kx: 0 }), K(150, { x: 0, rot: 0, sx: 1, sy: 1 })],
    big:    [K(60, { x: -.45, rot: -.24, sx: .84, sy: 1.1, kx: .08 }), K(160, { x: -.5, rot: -.12, sx: .97, sy: 1.02, kx: .03 }), K(150, { x: .03, rot: .05, sx: 1.05, sy: .96, kx: -.02 }), K(160, { x: 0, rot: 0, sx: 1, sy: 1, kx: 0 })],
    // v19: подброс без сальто (раньше переворачивался вверх ногами — «странно»): взлёт с откидыванием назад, приземление на ноги
    launch: [K(150, { x: -.16, y: .55, rot: -.3, kx: -.06 }), K(220, { x: -.22, y: .62, rot: -.36, kx: 0 }), K(150, { x: -.24, y: 0, rot: -.06, sx: 1.14, sy: .84 }), K(240, { x: 0, rot: 0, sx: 1, sy: 1 })],
    down:   [K(110, { x: -.1, rot: -1.2, y: -.05, sy: .86, sx: 1.1 }), K(380, {}), K(140, { ...HOME, sy: 1.06 }), K(120, { sy: 1 })],
    // v19: бросок — KAI отправляет босса назад от себя (раньше перекидывал за спину, босс оказывался задом к KAI), удар спиной об пол, встаёт
    thrown: [K(140, { x: .12, y: .3, rot: -.3 }), K(220, { x: -.5, y: .55, rot: -1.1 }), K(140, { x: -.6, y: -.1, rot: -1.45, sx: 1.1, sy: .85, ev: 'quake' }), K(260, {}), K(220, { x: -.3, y: 0, rot: -.1, sx: 1, sy: 1 }), K(240, { x: 0, rot: 0 })],
    // v16 K.O.: взлёт с вращением → удар о пол на бок (quake, монеты) → отскок → лежит → тает до 0 (без призрака)
    // v19: K.O. — отлетает назад и падает на спину (без вращения в воздухе)
    ko:     [K(220, { x: -.3, y: .55, rot: -.5 }), K(300, { x: -.55, y: -.2, rot: -1.5, sx: 1.1, sy: .85, ev: 'quake' }), K(120, { y: -.1, rot: -1.4, sx: 1, sy: 1 }),
             K(120, { y: -.2, rot: -1.5, sx: 1.04, sy: .92 }), K(140, { sx: 1, sy: 1 }), K(500, {}), K(450, { a: 0 })],
    none:   [],
  };
  // ---- атаки боссов: у каждого свой характер (двигается всё тело + эффект приёма) ----
  const BST = {
    bear:   { atk: ['lunge', 'jump'], fx: 'claw', col: '120,220,255' },
    whale:  { atk: ['jump', 'shoot'], fx: 'wave', col: '80,170,255' },
    rug:    { atk: ['rug', 'dash'], fx: 'rug', col: '255,43,214' },
    fud:    { atk: ['tele', 'shoot'], fx: 'fog', col: '177,108,255' },
    gas:    { atk: ['shoot', 'lunge'], fx: 'gas', col: '160,255,90' },
    paper:  { atk: ['shoot', 'spin'], fx: 'plane', col: '255,255,255' },
    pump:   { atk: ['rocket', 'lunge'], fx: 'arrow', col: '60,255,138' },
    bridge: { atk: ['dash', 'shoot'], fx: 'bolt', col: '0,240,255' },
    liq:    { atk: ['chop', 'lunge'], fx: 'axe', col: '255,40,80' },
    brrr:   { atk: ['shoot', 'jump'], fx: 'bill', col: '120,220,90' },
  }[opt.boss] || { atk: ['lunge', 'jump'], fx: 'claw', col: '255,40,80' };
  const BA = {   // v16: касание KAI ровно в 480 мс (battle.js ждёт 500 и наносит урон); замах ≥ 200 мс, над боссом «!»
    lunge:  [K(210, { x: -.1, sx: .9, sy: 1.08, rot: -.1, e: 'io' }), K(180, { x: .62, rot: .18, sx: 1.06, sy: .96, e: 'in' }), K(90, { x: .66, ev: 'swipe' })],
    jump:   [K(200, { sy: .8, sx: 1.12, e: 'io' }), K(190, { x: .4, y: .85, rot: .2, sy: 1.1, sx: .92 }), K(90, { x: .62, y: 0, sy: .78, sx: 1.22, rot: 0, ev: 'stomp', e: 'in' })],
    shoot:  [K(220, { x: -.07, rot: -.12, sy: 1.06, e: 'io' }), K(40, { x: .08, rot: .14, sy: .94, ev: 'proj' }), K(220, { x: .03, rot: 0, sy: 1 })],
    spin:   [K(200, { sy: .86, sx: 1.08, rot: -.2, e: 'io' }), K(200, { x: .5, rot: .14, kx: -.12, sy: 1, sx: 1, e: 'in' }), K(80, { x: .56, kx: .08, ev: 'swipe' }), K(120, { kx: 0 })],
    tele:   [K(220, { a: 0, sy: 1.3, sx: .6 }), K(0, { x: .48 }), K(260, { a: 1, sy: 1, sx: 1, ev: 'swipe' }), K(90, { rot: .25 })],
    dash:   [K(200, { x: -.06, sy: .9, e: 'io' }), K(200, { x: .66, rot: .2, sy: 1, e: 'in' }), K(80, { ev: 'swipe' })],
    rug:    [K(220, { rot: -.15, x: -.05, e: 'io' }), K(120, { x: .14, rot: .2, ev: 'rug' }), K(160, {})],
    rocket: [K(200, { sy: .78, sx: 1.12, e: 'io' }), K(180, { y: 1.8, sx: .84, sy: 1.25 }), K(0, { x: .62 }), K(100, { y: 0, sy: .78, sx: 1.25, ev: 'stomp', e: 'in' })],
    chop:   [K(240, { rot: -.35, x: .2, sy: 1.08, e: 'io' }), K(240, { x: .6, rot: .4, ev: 'slash', e: 'in' }), K(120, { rot: .3 })],
  };
  // v19: босс доходит передним краем до KAI, а не въезжает в него корпусом (было до .66 дистанции — «бьёт задом»)
  for (const keys of Object.values(BA)) for (const k of keys) if (k.x > .3) k.x = Math.min(k.x, .48);
  // v17: корпус отдельно от ног — на удар верх откидывается (хлыст), на удар в корпус складывается к KAI; в атаке — замах назад, удар вперёд
  { const TW = { push: [-.22, -.12, .06, 0], hook: [-.3, -.16, .07, 0], body: [.24, .14, -.05, 0], big: [-.32, -.16, .08, 0] };
    for (const [n, v] of Object.entries(TW)) RE[n].forEach((k, i) => { if (v[i] != null) k.tw = v[i]; });
    for (const [n, keys] of Object.entries(BA)) { if (n !== 'tele' && n !== 'spin') keys[0].tw = -.16; for (const k of keys) if (['swipe', 'stomp', 'slash', 'proj', 'rug'].includes(k.ev)) k.tw = .2; keys[keys.length - 1].tw ??= .08; } }
  // v17: «насмешка» босса после его удара по KAI — у каждого своя, только движением спрайта (без новых картинок)
  const TAUNT = {
    bear:   [K(110, { sy: 1.08, sx: .95, tw: -.14 }), K(90, { sy: .96, sx: 1.03, tw: .06, ev: 'tthump' }), K(110, { sy: 1.08, sx: .95, tw: -.14 }), K(90, { sy: .96, sx: 1.03, tw: .06, ev: 'tthump' }), K(160, { sy: 1, sx: 1, tw: 0 })],   // бьёт себя в грудь
    whale:  [K(120, { y: .07, sx: 1.05, sy: .95, tw: -.08 }), K(120, { y: 0, sx: .97, sy: 1.03, tw: .04 }), K(120, { y: .07, sx: 1.05, sy: .95, tw: -.08 }), K(160, { y: 0, sx: 1, sy: 1, tw: 0 })],   // колышется от смеха
    rug:    [K(80, { tw: .18, kx: .06 }), K(80, { tw: -.18, kx: -.06 }), K(80, { tw: .14, kx: .04 }), K(80, { tw: -.1, kx: -.03 }), K(140, { tw: 0, kx: 0 })],   // встряхивает ковёр
    fud:    [K(220, { sy: 1.14, sx: .9, tw: .12, a: .75 }), K(260, {}), K(220, { sy: 1, sx: 1, tw: 0, a: 1 })],   // нависает и тает
    gas:    [K(160, { sx: 1.12, sy: .92, tw: -.1 }), K(90, { sx: .96, sy: 1.05, tw: .1, ev: 'tpuff' }), K(200, { sx: 1, sy: 1, tw: 0 })],   // выдувает облако газа
    paper:  [K(50, { kx: .06, sy: .95 }), K(50, { kx: -.06 }), K(50, { kx: .06 }), K(50, { kx: -.06 }), K(50, { kx: .04 }), K(50, { kx: -.03 }), K(120, { kx: 0, sy: 1 })],   // нервно дрожит
    pump:   [K(120, { sy: .85, sx: 1.1 }), K(160, { y: .25, sy: 1.12, sx: .92, tw: -.1 }), K(140, { y: 0, sy: .88, sx: 1.1, tw: 0 }), K(120, { sy: 1, sx: 1 })],   // подпрыгивает «to the moon»
    bridge: [K(40, { x: .05, a: .5, kx: .1 }), K(40, { x: -.04, a: 1, kx: 0 }), K(70, {}), K(40, { x: .03, a: .4, kx: -.1 }), K(40, { x: 0, a: 1, kx: 0 }), K(90, {})],   // глитч-рябь
    liq:    [K(220, { tw: -.3, sy: 1.06 }), K(120, {}), K(90, { tw: .18, sy: .94, ev: 'tquake' }), K(200, { tw: 0, sy: 1 })],   // заносит и бьёт топором в пол
    brrr:   [K(100, { sy: .9, sx: 1.06 }), K(100, { sy: 1.08, sx: .96, ev: 'tcoins' }), K(100, { sy: .9, sx: 1.06 }), K(100, { sy: 1.08, sx: .96, ev: 'tcoins' }), K(140, { sy: 1, sx: 1 })],   // печатает
  }[opt.boss] || [K(120, { sy: 1.08, tw: -.12 }), K(120, { sy: .96, tw: .06 }), K(160, { sy: 1, tw: 0 })];
  // v18 (05.12, владелец: «комбинации кнопками, супер-удар, фаталити»): у каждого босса свой супер-удар (ярость 100%)
  // и своё добивание «ХАЛВИНГ» (KAI — связка приёмов m, босс — свой конец k). Всё кодом: движение спрайта, частицы, без новых картинок.
  const LR = opt.lang === 'ru' ? 0 : 1;
  const BSUPN = { bear: ['ВЕЧНАЯ ЗИМА', 'ENDLESS WINTER'], whale: ['ЦУНАМИ ПРОДАЖ', 'SELL-OFF TSUNAMI'], rug: ['ВЫДЕРНУТЬ ВСЁ', 'PULL IT ALL'], fud: ['ВОЛНА ПАНИКИ', 'PANIC WAVE'],
    gas: ['ПИКОВЫЙ ГАЗ', 'PEAK GAS'], paper: ['ПАНИЧЕСКИЙ СЛИВ', 'PANIC SELL'], pump: ['ПАМП ×100', 'PUMP ×100'], bridge: ['ВЗЛОМ МОСТА', 'BRIDGE EXPLOIT'],
    liq: ['МАРЖИН-КОЛЛ', 'MARGIN CALL'], brrr: ['БЕСКОНЕЧНАЯ ПЕЧАТЬ', 'INFINITE PRINT'] };
  const FAT = {
    bear:   { m: ['slam', 'spin'], k: 'ice', n: ['ЛЕДНИКОВЫЙ ПЕРИОД', 'ICE AGE'] },
    whale:  { m: ['low', 'upper'], k: 'launch', n: ['КИТ УЛЕТЕЛ', 'WHALE GONE'] },
    rug:    { m: ['knee', 'throw'], k: 'roll', n: ['КОВЁР-САМОЛЁТ', 'MAGIC CARPET'] },
    fud:    { m: ['charge', 'charge'], k: 'fade', n: ['ПРАВДА СВЕТИТ', 'TRUTH SHINES'] },
    gas:    { m: ['jab', 'cross', 'hook'], k: 'inflate', n: ['КОМИССИЯ НОЛЬ', 'ZERO FEES'] },
    paper:  { m: ['rush'], k: 'confetti', n: ['В КЛОЧЬЯ', 'SHREDDED'] },
    pump:   { m: ['fly', 'slam'], k: 'dump', n: ['ДАМП', 'THE DUMP'] },
    bridge: { m: ['kick', 'spin'], k: 'glitch', n: ['ДИСКОННЕКТ', 'DISCONNECT'] },
    liq:    { m: ['hook', 'upper'], k: 'stamp', n: ['ЛИКВИДИРОВАН', 'LIQUIDATED'] },
    brrr:   { m: ['slam', 'rush'], k: 'explode', n: ['СТАНОК ВСТАЛ', 'PRINTER JAMMED'] },
  }[opt.boss] || { m: ['upper', 'spin'], k: 'confetti', n: ['ХАЛВИНГ', 'HALVING'] };
  const DANCE = [K(160, { y: .2, sy: 1.08 }), K(160, { y: 0, sy: .92 }), K(140, { sy: 1 })];
  // v17: победа KAI — после двух прыжков раз в ~1,2 с «качает кулаком»
  const WINLOOP = [K(700, {}), K(140, { p: 'crouch', y: 0 }), K(180, { p: 'win', y: .12 }), K(160, { y: 0 })];

  const ZOOM = 1.2, RT = .14;   // v16: зум спецприёмов (было 1.32 — резал головы); кадр попадания: 40 мс белый силуэт, потом красный
  let endT = 0, endFn = null, winN = 0, loseN = 0, lowT = 0, dtF = 0, shakeDir = 1, waiters = [];
  let atkN = 0, zoomT = 0, cam = { z: 1, tz: 1 }, speedT = 0, projs = [], rugFx = null, grabbed = false;
  // v18: затемнение (супер, ХАЛВИНГ), врезка «кат-ин» (полоса с бойцом и именем приёма), отложенные события по часам сцены, добивание
  let dark = 0, darkT = 0, cutin = null, later = [], fat = null, stampFx = null;

  function setTrack(A, keys, ev = {}) { A.track = keys; A.ti = 0; A.tt = 0; A.ev = ev; A.from = null; A.hitDone = false; }
  function play(name, ev) { KAI.queue.push({ name, ev }); if (!KAI.track) nextHero(); }
  let chainN = 0;
  function nextHero(chained) {
    const m = KAI.queue.shift(); if (!m) { KAI.track = null; chainN = 0; return; }
    setTrack(KAI, HM[m.name] || HM.jab, m.ev || {}); KAI.move = m.name;
    chainN = chained ? chainN + 1 : 1;
    // v16: меньше текста — плашку показываем на первый приём серии; дальше в серии меняется только имя, без нового «выпрыгивания»
    if (MOVE_NAME[m.name] && !m.ev?.quiet) { if (chainN > 1 && moveLbl) { moveLbl.txt = MOVE_NAME[m.name]; moveLbl.t = Math.min(moveLbl.t, .25); } else showMove(MOVE_NAME[m.name], '#FFE14D'); }
  }
  const BIGRE = new Set(['big', 'launch', 'down', 'ko']);
  const easeIn = (k) => k * k, easeIO = (k) => (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
  // шаг актёра по ключам; события — в момент прихода в ключ.
  // v16: ударный ключ KAI — с разгоном (ease-in, кулак врезается на полной скорости); e:'in'/'io' — своя кривая ключа;
  // очередь ускоряет только восстановление после удара (замах и удар — в полную длину); в серии KAI не уходит домой, а сразу бьёт дальше.
  function stepActor(A, dt, onEv, onDone) {
    if (!A.track) return;
    const qs = A === KAI ? (A.queue.length > 1 ? 1.7 : A.queue.length ? 1.3 : 1) : 1;
    let left = dt * 1000;
    while (A.track && left >= 0) {
      const key = A.track[A.ti]; if (!key) { const t = A.track; A.track = null; onDone?.(t); return; }
      if (!A.from) {
        if (A === KAI && A.queue.length && !over && A.ti === A.track.length - 1 && key.p === 'idle' && !key.ev) { const t = A.track; A.track = null; onDone?.(t, 1); return; }   // отмена возврата в следующий приём
        A.from = {}; for (const f of FIELDS) A.from[f] = A[f]; if (key.spr) A.spr = key.spr;
        if (A.pose) { A.pTo = key.p ? POSES[key.p] : null; A.pFrom = A.pTo ? copyPose(A.pose) : null; if (key.p) A.spr = POSE_SPR[key.p] || A.spr; A.sm = key.sm || null; if (key.sm) A.smT = .16;
          A.xT = key.sm ? (RIG ? reachX(A.pTo || A.pose, key.sm) : reachS()) : null; }
        if (A === KAI && key.ev === 'hit' && key.sm && (BIGRE.has(key.re) || key.re === 'hook')) sfx.whoosh?.(key.re !== 'hook');   // свист замаха: мощные и хук
      }
      const sp = A.hitDone && !key.ev ? qs : 1;
      const need = (key.d - A.tt) / sp;
      if (left < need) { A.tt += left * sp; left = -1; }
      else { A.tt = key.d; left -= Math.max(need, 0) || 0.0001; }
      const k = key.d ? Math.min(1, A.tt / key.d) : 1;
      const e = key.e === 'in' || (A === KAI && key.ev === 'hit') ? easeIn(k) : key.e === 'io' ? easeIO(k) : ease(k);
      for (const f of FIELDS) if (key[f] !== undefined || (f === 'x' && A.xT != null)) A[f] = lerp(A.from[f], f === 'x' && A.xT != null ? A.xT : key[f], e);
      if (A === BOSS && A.x > .05) A.x = Math.min(A.x, bossXMax());   // v19: босс не въезжает в KAI корпусом — передний край останавливается у груди KAI
      if (A.pTo) lerpPose(A.pose, A.pFrom, A.pTo, e, A.sm);   // v17: бьющая конечность впереди, голова и вторая рука догоняют
      if (k >= 1) { if (key.ev === 'hit') A.hitDone = true; if (key.ev) onEv(key.ev, key); if (!A.track) return; A.ti++; A.tt = 0; A.from = null; if (A.ti >= A.track.length) { const t = A.track; A.track = null; onDone?.(t); return; } }
    }
  }
  // v15: на ударном ключе KAI встаёт так, чтобы кулак/стопа касались переднего края босса (любой экран и босс)
  const bossFront = () => bossX() - BOSS.x * DB() - BSZ() * .25;
  // v19: рисованный KAI — кулак/стопа спрайта (≈.42 ширины от центра) ровно у переднего края босса
  const bossXMax = () => { const sb = BSZ(); return Math.max(.08, (bossX() - sb / 2 + bossLF * sb - heroX() - F() * .3) / DB()); };
  const reachS = () => Math.max(0, Math.min(.8, (bossFront() - F() * 1.12 * .4 - heroX()) / DK()));
  function reachX(pose, limb) {
    const tipPx = RIG.tip(pose, limb) * F() * 1.12, contact = bossFront() + F() * .03;
    return Math.max(-.1, Math.min(1.3, (contact - tipPx - heroX()) / DK()));
  }
  function heroEv(kind, key) {
    const ev = KAI.ev || {};
    if (kind === 'hit') fire('hit', { ...ev, re: key.re, quake: key.quake });
    else if (kind === 'grab') { sfx.move?.('grab'); grabbed = true; setTrack(BOSS, RE.thrown); B_hitFx(.7); }
    else if (kind === 'zoom') { sfx.zoom?.(true); cam.tz = ZOOM; slow = .45; slowT = .5; flash = .55; flashCol = '255,255,255'; speedT = .6; zoomT = 1.4; }
    else if (kind === 'unzoom') { cam.tz = 1; sfx.zoom?.(false); }
    else if (kind === 'kod') {   // v16: поражение — K.O. в момент, когда KAI коснулся пола
      shake = 16; flash = 1; flashCol = '255,40,80'; freeze = .2; banner(tx.ko, '#FF2850', 1.4, 1.5); sfx.ko?.();
      setTrack(BOSS, [K(160, { y: .2, sy: 1.08 }), K(160, { y: 0, sy: .92 }), K(140, { sy: 1 })]);
      endT = .85; endFn = () => banner(tx.lose, '#A99BD6', 1.3, .9);
    }
    else if (kind === 'beam') {   // v18: луч ₿-ядра от груди KAI в босса
      sfx.move?.('blast'); const [cx, cy] = KAI.chest || [heroX(), ground() - F() * .6];
      fx.push({ k: 'kbeam', x: cx + F() * .1, y: cy, x2: bossX() - BOSS.x * DB(), y2: ground() - F() * (.5 + BOSS.y), t: 0, life: .5 });
      shake = Math.max(shake, 14); flash = .8; flashCol = '255,154,31'; B_hitFx(1.6); burst(bossX() - F() * .1, ground() - F() * .55, '#FF9A1F', 16);
    }
    else if (kind === 'blast') { sfx.move?.('blast'); projs.push({ k: 'orb', x: heroX() + KAI.x * DK() + F() * .3, y: ground() - F() * (.55 + KAI.y), tx: bossX(), ty: ground() - F() * .5, t: 0, life: .2, col: '#FF9A1F', from: 'kai' }); }
    else fire(kind, ev);
  }
  function B_hitFx(s = 1) { BOSS.rt = RT; spark(bossX() - BOSS.x * DB() - F() * .15, ground() - F() * (.5 + BOSS.y), '#FFFFFF', s); }
  function bossReact(re, big) {
    if (BOSS.dead || re === 'none') return;
    if (grabbed && BOSS.track === RE.thrown) return;   // бросок доигрывает свою траекторию
    let keys = RE[re] || (big ? RE.big : RE.push);
    if (BOSS.y > .15 && (re === 'push' || re === 'big')) keys = [K(60, { y: BOSS.y + .12, rot: BOSS.rot - .4 }), K(240, { y: 0, rot: -6.28 }), K(0, { rot: 0 }), K(220, { ...HOME })];   // жонглирование в воздухе
    setTrack(BOSS, keys);
  }
  function bossEv(kind) {
    const kx = heroX() + KAI.x * DK(), ky = ground() - F() * .55;
    if (kind === 'stomp') sfx.bossImpact?.('stomp'); else if (kind === 'swipe' || kind === 'slash' || kind === 'rug') sfx.bossImpact?.(BST.fx);   // v16: звук в момент касания KAI
    const bfx = bossX() - BOSS.x * DB();
    if (kind === 'tthump') { shake = Math.max(shake, 3); burst(bfx - F() * .05, ground() - F() * .7, `rgb(${BST.col})`, 3, -1); return; }   // насмешки (TAUNT)
    if (kind === 'tpuff') { burst(bfx - F() * .25, ground() - F() * .75, 'rgb(160,255,90)', 8, -1); return; }
    if (kind === 'tquake') { shake = Math.max(shake, 7); ring(bfx - F() * .2, ground() - 4, `rgb(${BST.col})`, 1.4); return; }
    if (kind === 'tcoins') { VOX && coinRain(bfx, ground() - F() * .8, 3); return; }
    if (kind === 'quake') { shake = 16; burst(bossX() - BOSS.x * DB(), ground() - 4, '#FFFFFF', 10, -1); if (BOSS.dead) { ring(bossX() - BOSS.x * DB(), ground() - 4, '#FFD34D', 2.2); VOX && coinRain(bossX() - BOSS.x * DB(), ground() - F() * .3, 14); } }
    else if (kind === 'stomp') { shake = 15; ring(kx + F() * .2, ground() - 6, '#' + 'FFFFFF', 1.6); burst(kx + F() * .3, ground() - 6, `rgb(${BST.col})`, 12, -1); }
    else if (kind === 'swipe') { slashFx(kx + F() * .12, ky, BST.fx === 'claw' ? 3 : 1, `rgb(${BST.col})`); }
    else if (kind === 'slash') { slashFx(kx + F() * .1, ky - F() * .1, 1, '#FF2850', true); }
    else if (kind === 'proj') { const n = BST.fx === 'bill' || BST.fx === 'plane' ? 4 : BST.fx === 'bolt' ? 3 : 1;
      for (let i = 0; i < n; i++) projs.push({ k: BST.fx, x: bossX() - F() * .3, y: ground() - F() * (.55 + rnd(-.15, .2)), tx: kx + F() * .1, ty: ky + rnd(-20, 15), t: -i * .05, life: .22 + i * .02, col: `rgb(${BST.col})`, from: 'boss', snd: !i }); }
    else if (kind === 'rug') rugFx = { t: 0 };
  }
  function slashFx(x, y, n, col, big) { for (let i = 0; i < n; i++) fx.push({ k: 'slash', x: x + i * 8, y: y + (i - (n - 1) / 2) * 14, col, s: big ? 1.6 : 1, t: -i * .04, life: .28 }); }
  function ring(x, y, col, s) { fx.push({ k: 'ring', x, y, col, s, t: 0, life: .35 }); }

  // ---- рисование бойцов ----
  const SPR_FALL = { upper: 'punch', sweep: 'kick', special: 'punch', ko: 'hit', run: 'guard' };
  const sprRaw = (k) => { const im = spr[k]; if (im?.complete && im.naturalWidth) return [k, im]; const f = SPR_FALL[k] || 'idle'; const im2 = spr[f] || spr.idle; return im2?.complete && im2.naturalWidth ? [f, im2] : [k, null]; };
  // v14: скин KAI — подкрашенная копия спрайта (один раз на позу; работает и там, где нет ctx.filter)
  const tinted = {};
  const sprOf = (k) => {
    const [key, im] = sprRaw(k); if (!im || !opt.skin) return im;
    if (tinted[key]) return tinted[key];
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const q = c.getContext('2d');
    q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = .38; q.fillStyle = opt.skin; q.fillRect(0, 0, c.width, c.height);
    return (tinted[key] = c);
  };
  // v25: KAI — тот же скелет с позами (удары рукой и ногой), но каждый кадр рисуется в свой маленький буфер в пикселях сцены,
  // сводится к палитре ORD32 и получает контур 1 px — как спрайт инскрипции. Холст на CPU (willReadFrequently) — чтение дешёвое.
  let kb = null, kq = null;
  function kaiPx(pose, cx, by, s, ro) {
    const R = s * 1.1, x0 = Math.floor((cx - R) * RS) / RS, y0 = Math.floor((by - R * 1.6) * RS) / RS;
    const bw = Math.ceil(R * 2 * RS) + 2, bh = Math.ceil(R * 1.85 * RS) + 2;
    if (!kb || kb.width !== bw || kb.height !== bh) { kb = document.createElement('canvas'); kb.width = bw; kb.height = bh; kq = kb.getContext('2d', { willReadFrequently: true }); }
    kq.setTransform(1, 0, 0, 1, 0, 0); kq.clearRect(0, 0, bw, bh); kq.setTransform(RS, 0, 0, RS, -x0 * RS, -y0 * RS);
    const al = ro.alpha; ro.alpha = 1; const o = RIG.draw(kq, pose, cx, by, s, ro); ro.alpha = al;
    pixArt(kq, bw, bh);
    const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = al; g.drawImage(kb, x0, y0, bw / RS, bh / RS); g.globalAlpha = 1; g.imageSmoothingEnabled = sm;
    return o;
  }
  // v26: KAI — нарисованный кадр атласа (ближайший к позе куклы); кукла считает только точки кулаков (nd)
  function kaiAt(pose, cx, by, s, ro) {
    const fr = KS.near(pose), [, , fx, fy, fw, fh, ox, oy] = fr, u = 1 / RS, f = ro.face < 0 ? -1 : 1;
    const px = Math.round(cx * RS) * u, py = Math.round(by * RS) * u, sm = g.imageSmoothingEnabled;
    g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = ro.alpha; g.translate(px, py); g.scale(f, 1);
    if (Math.abs(ro.rot) > .05) { const hy = -fh * u * .45; g.translate(0, hy); g.rotate(ro.rot); g.translate(0, -hy); }
    g.drawImage(KS.sheet(opt.skin), fx, fy, fw, fh, ox * u, (oy - fh) * u, fw * u, fh * u);
    g.restore(); g.imageSmoothingEnabled = sm;
    return RIG.draw(g, pose, cx, by, s, { ...ro, nd: 1 });
  }
  function drawKai(ghost) {
    if (!RIG) return drawKaiSpr(ghost);
    const KA = pb && KS?.ready;
    const A = ghost || KAI, s = KA ? KS.s / RS : F() * 1.12, by = ground() - A.y * F();
    let pose = ghost ? ghost.pose : KAI.pose;
    // v16: KAI не уходит за левый край: на отлёте и лёжа (поворот позы до −1.5) корень сдвигается вправо
    const cx = Math.max(s * (.45 + .45 * Math.min(1, Math.abs(pose.rot || 0) / 1.45) + Math.min(.25, Math.max(0, -(pose.lean || 0) - (Math.abs(A.rot) < 1 ? A.rot : 0)) * .5)), heroX() + A.x * DK());
    if (!ghost && !A.track && !over) {   // стойка: дыхание и покачивание кулаков
      const b = Math.sin(clock * 5), q = BOB; lerpPose(q, POSES.idle, POSES.idle, 0);
      q.aF[0] += b * .06; q.aB[0] -= b * .05; q.lean += b * .025; q.lF[1] -= (b + 1) * .06; q.lB[1] -= (b + 1) * .05; pose = q;
    }
    const face = Math.abs(Math.cos(A.tn)) < .12 ? (Math.cos(A.tn) < 0 ? -.12 : .12) : Math.cos(A.tn);
    const ro = { rot: A.rot, face, sx: A.sx, sy: A.sy, alpha: ghost ? ghost.al * A.a : A.a };
    const o = KA ? kaiAt(pose, cx, by, s, ro) : pb && !ghost ? kaiPx(pose, cx, by, s, ro) : RIG.draw(g, pose, cx, by, s, ro);
    if (!ghost) {
      KAI.chest = [o.chest[0], o.chest[1]];
      const tip = { aF: o.fF, aB: o.fB, lF: o.kF, lB: o.kB }[KAI.sm] || o.fF; KAI.fist = [tip[0], tip[1]];
      if (KAI.sm || KAI.smT > 0) { smear.push([tip[0], tip[1]]); if (smear.length > 6) smear.shift(); } else smear.length = 0;
    }
  }
  const BOB = copyPose(POSES.idle);
  function drawSmear() {   // след удара: светлая лента от прошлых точек кулака/стопы
    if (smear.length < 2) return;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 1; i < smear.length; i++) {
      const k = i / smear.length; g.globalAlpha = k * .75; g.strokeStyle = i > smear.length - 3 ? '#FFFFFF' : '#9FF8FF'; g.lineWidth = F() * .1 * k + 1;
      g.beginPath(); g.moveTo(smear[i - 1][0], smear[i - 1][1]); g.lineTo(smear[i][0], smear[i][1]); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function drawKaiSpr(ghost) {
    const A = ghost || KAI, s = F() * 1.12, cx = heroX() + A.x * DK(), by = ground() - A.y * F();
    let k = A.spr; if (!A.track && !over && !ghost) k = 'idle';
    let rot = A.rot; if (k === 'ko' && !spr.ko?.naturalWidth) rot = -1.45;   // нет картинки «лежит» — роняем спрайт удара
    const im = sprOf(k); const breath = !A.track && !ghost ? 1 + Math.sin(clock * 5) * .02 : 1;
    g.save(); g.globalAlpha = (ghost ? ghost.al : 1) * A.a;
    g.translate(cx, by - s * .45); g.rotate(rot); g.scale(A.sx / breath, A.sy * breath); g.translate(0, s * .45);
    if (im) g.drawImage(im, -s / 2, -s * .985, s, s); else { g.fillStyle = '#4B2BD6'; g.fillRect(-s * .2, -s * .8, s * .4, s * .8); }
    g.restore();
    if (!ghost) { KAI.chest = [cx, by - s * .42]; KAI.fist = [cx + s * .42, by - s * .52]; }
  }
  // v16: опора сжатия и наклона — у ног (ноги не отрываются от пола и не скользят); на кувырках (|rot| > 1) опора плавно уходит в центр.
  // Кадр попадания: 40 мс белый силуэт, затем красный, гаснет за 100 мс (вместо 170 мс «выбеливания» lighter). Дрожь — на реальных часах (идёт и во время хит-стопа).
  let bossFor = null;
  // v17: спрайт режется по поясу (WAIST от верха): ноги стоят, корпус поворачивается вокруг пояса на tw — отдача «хлыстом»,
  // замах атаки, дыхание. 2 drawImage вместо 1; на кувырках (|rot| > .8) и у призраков — целиком.
  const WAIST = { whale: .52, fud: .5 }[opt.boss] || .58;
  function blitB(img, top, s, tw, ov = .06) {   // ov — нахлёст корпуса на пояс (0 для полупрозрачных слоёв, иначе полоса двойной заливки)
    if (Math.abs(tw) < .004) { g.drawImage(img, -s / 2, top, s, s); return; }
    const S = img.width, yw = top + s * WAIST;
    g.drawImage(img, 0, S * WAIST, S, S * (1 - WAIST), -s / 2, yw, s, s * (1 - WAIST));                       // ноги
    g.save(); g.translate(0, yw); g.rotate(-tw);
    g.drawImage(img, 0, 0, S, S * (WAIST + ov), -s / 2, -s * WAIST, s, s * (WAIST + ov)); g.restore();      // корпус с нахлёстом на пояс
  }
  function drawBossA(ghost) {
    if (!bossSprite) { bossSprite = makeBoss(); if (CY === 1 && bossSprite) bossSprite = rimBake(bossSprite); }
    if (bossSprite && bossFor !== bossSprite) { bossFor = bossSprite; bossW = silh(bossSprite, '#FFFFFF'); bossR = silh(bossSprite, '#FF2850'); }
    const A = ghost || BOSS, s = BSZ(), cx = bossX() - A.x * DB(), cy = ground() - s * .46 - A.y * F();
    const idle = !A.track && !ghost && !BOSS.dead, low = BOSS.low && !BOSS.dead;
    // дыхание; при низком HP (v17) — чаще и глубже, раз в 2,4 с подкашивается (dip), корпус клонится
    const FRM = !!bossFr && !ghost;   // v26: дыхание и замах — кадрами листа, без растяжения картинки
    const bf = low ? 5.5 : 3.2, br = idle && !FRM ? Math.sin(clock * bf) * (low ? .034 : .022) : 0, sway = idle && !FRM ? Math.sin(clock * 1.7) * (low ? .05 : .03) : 0;
    let fi = 0;
    if (FRM && !BOSS.dead) { if (BOSS.rt > 0 || (A.track && A.x < -.02)) fi = 5; else if (A.track && (A.x > .03 || BOSS.warn > 0)) fi = 4; else if (idle) fi = ((Math.floor(clock * bf / (2 * PI) * 4) % 4) + 4) % 4; }
    const spr = FRM ? bossFr[fi] || bossSprite : bossSprite;
    const sW = FRM ? (bossFW[fi] ||= silh(spr, '#FFFFFF')) : bossW, sR = FRM ? (bossFRd[fi] ||= silh(spr, '#FF2850')) : bossR;
    const ph = clock % 2.4, dip = idle && low && ph < .35 ? Math.sin(ph / .35 * PI) : 0;
    const wob = ghost ? 0 : BOSS.wob * Math.sin(rclock * 90) * F() * .025;
    const pc = Math.min(1, Math.max(0, (Math.abs(A.rot) - .5) / .6)), pv = s * .5 * (1 - pc);   // pv: смещение опоры от центра к ногам
    const tw = ghost || Math.abs(A.rot) > .8 ? 0 : ((A.tw || 0) * .45 + (idle ? (FRM ? 0 : Math.sin(clock * bf - .6) * (low ? .05 : .025)) + dip * .14 : 0));   // v19: наклон корпуса вдвое мягче
    g.save(); g.globalAlpha = (ghost ? ghost.al : 1) * A.a;
    if (!ghost) {
      g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(cx, ground() + 2, s * .28 / (1 + Math.max(0, A.y)), s * .05 / (1 + Math.max(0, A.y)), 0, 0, PI * 2); g.fill();
      if (BOSS.glow > 0) { g.strokeStyle = `rgba(${BOSS.glowCol},${BOSS.glow * .9})`; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, ground() + 2, s * (.3 + (1 - BOSS.glow) * .08), s * .06, 0, 0, PI * 2); g.stroke(); }   // v17: кольцо силы на полу вместо плоского диска за спиной
    }
    const inf = ghost ? 0 : BOSS.inf || 0, dz = !ghost && BOSS.dizzy ? Math.sin(rclock * 3.2) * .07 : 0;
    g.translate(cx + wob, cy + pv); g.rotate(-(A.rot + sway + dz)); if (A.kx) g.transform(1, 0, -A.kx, 1, 0, 0); g.scale(A.sx * (1 - br * .5) * (1 + inf) * (1 - (BOSS.roll || 0) * .45), A.sy * (1 + br) * (1 + inf * .8) - dip * .06);
    if (bossSprite && !ghost && BOSS.gl > 0) {   // v18 глитч (Хакер Моста): спрайт режется на полосы со сдвигом + цветные копии
      const S0 = bossSprite.width, n = 7, top = -s / 2 - pv;
      for (let i = 0; i < n; i++) { const off = (Math.random() - .5) * s * .16 * BOSS.gl; g.drawImage(bossSprite, 0, S0 * i / n, S0, S0 / n, -s / 2 + off, top + s * i / n, s, s / n); }
      g.globalAlpha = .35 * A.a; g.drawImage(bossW, -s / 2 + s * .03 * BOSS.gl, top, s, s); g.globalAlpha = A.a;
    } else if (bossSprite) {
      blitB(spr, -s / 2 - pv, s, tw, A.a < .99 ? 0 : .06);
      if (!ghost && inf > 0) { g.globalAlpha = A.a * Math.min(.6, inf * 1.6); blitB(bossG || (bossG = silh(bossSprite, '#8CFF5A')), -s / 2 - pv, s, tw, 0); g.globalAlpha = A.a; }   // v18 надувается газом
      if (!ghost && BOSS.heat > 0) { g.globalAlpha = A.a * Math.min(.7, BOSS.heat * (.6 + Math.sin(rclock * 30) * .15)); blitB(sR, -s / 2 - pv, s, tw, 0); g.globalAlpha = A.a; }   // v18 перегрев Станка
      if (!ghost && BOSS.ice > 0) {   // v18 вмёрз в глыбу льда
        const k = Math.min(1, BOSS.ice), x0 = -s * .4, y0 = -s / 2 - pv + s * .1, w0 = s * .8, h0 = s * .9 * k;
        g.globalAlpha = .55 * A.a; g.fillStyle = '#9EEBFF'; g.fillRect(x0, y0 + s * .9 - h0, w0, h0); g.globalAlpha = A.a;
        g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.strokeRect(x0, y0 + s * .9 - h0, w0, h0);
        g.beginPath(); g.moveTo(x0 + w0 * .15, y0 + s * .9 - h0 * .85); g.lineTo(x0 + w0 * .4, y0 + s * .9 - h0 * .55); g.moveTo(x0 + w0 * .6, y0 + s * .9 - h0 * .9); g.lineTo(x0 + w0 * .85, y0 + s * .9 - h0 * .6); g.stroke();
      }
      if (!ghost && BOSS.roll > 0) {   // v18 ковёр заворачивает Раг-пуллера
        const k = Math.min(1, BOSS.roll), y0 = -s / 2 - pv + s * (.95 - .75 * k); g.fillStyle = '#7a1f5c'; g.fillRect(-s * .42, y0, s * .84, s * .95 - (y0 + s / 2 + pv) + s * .02);
        g.fillStyle = '#ffb02e'; for (let y = y0 + 6; y < -s / 2 - pv + s * .95; y += 14) g.fillRect(-s * .42, y, s * .84, 4);
      }
      if (!ghost && BOSS.rt > 0) {
        const white = BOSS.rt > RT - .04;
        g.globalAlpha = A.a * (white ? .85 : .45 * BOSS.rt / (RT - .04)); blitB(white ? sW : sR, -s / 2 - pv, s, tw, 0);
      }
    } else { g.fillStyle = '#3a1f6e'; g.beginPath(); g.arc(0, -pv, s * .3, 0, PI * 2); g.fill(); }
    g.restore(); g.globalAlpha = 1;
    if (!ghost && BOSS.dizzy && A.a > .5) {   // v18 оглушён: звёзды кружат над головой
      const hy = cy - s * .42, rx = s * .2;
      for (let i = 0; i < 4; i++) { const a = rclock * 4 + i * PI / 2, x = cx - s * .04 + Math.cos(a) * rx, y = hy + Math.sin(a) * rx * .3, r = Math.max(5, s * .035) * (Math.sin(a) > 0 ? 1.15 : .8);
        g.fillStyle = i % 2 ? '#FFD34D' : '#00F0FF'; g.beginPath(); for (let j = 0; j < 10; j++) { const b = j * PI / 5 - PI / 2, rr = j % 2 ? r * .45 : r; j ? g.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr) : g.moveTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr); } g.closePath(); g.fill(); }
    }
    if (low && !ghost && (lowT -= dtF) <= 0) { lowT = .45; burst(cx - s * .12, cy - s * .1, `rgb(${BST.col})`, 2, -1); }   // искрит
    if (!ghost && BOSS.warn > 0) {   // «!» у груди босса (ниже реплики-пузыря) — замах атаки
      const k = 1 - BOSS.warn / .5, r = Math.max(15, H * .085) * (k < .15 ? .5 + k / .15 * .65 : 1.1 + Math.sin(rclock * 30) * .06);
      const x = cx - s * .34, y = Math.max(hudB + r + 4, cy - s * .04);
      g.globalAlpha = Math.min(1, BOSS.warn * 6); g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fillStyle = '#FF2850'; g.fill(); g.lineWidth = Math.max(3, r * .16); g.strokeStyle = '#0B0620'; g.stroke();
      g.font = `900 ${Math.round(r * 1.35)}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF'; g.fillText('!', x, y + r * .06); g.globalAlpha = 1;
    }
  }
  // послеобразы на рывках: запоминаем 4 прошлых положения, когда актёр быстро двигается
  function trail(A, dt) {
    const v = Math.hypot(A.x - A.lastX, A.y - A.lastY) / Math.max(dt, 1e-3); A.lastX = A.x; A.lastY = A.y;
    for (const t of A.trail) t.al -= dt * 2.2; A.trail = A.trail.filter((t) => t.al > 0);
    if (v > 2.2 && A.trail.length < 2 && dt > 0) A.trail.push({ x: A.x, y: A.y, rot: A.rot, sx: A.sx, sy: A.sy, a: A.a, tn: A.tn, kx: A.kx, spr: A.spr, pose: A.pose && copyPose(A.pose), al: .38 });
  }
  // снаряды босса и KAI, ковёр, следы когтей
  function drawProj(dt) {
    for (const p of projs) p.t += dt;
    projs = projs.filter((p) => {
      if (p.t < 0) return true;
      const k = Math.min(1, p.t / p.life), x = lerp(p.x, p.tx, k), y = lerp(p.y, p.ty, k) - Math.sin(k * PI) * (p.k === 'plane' ? 26 : p.k === 'wave' ? 6 : 14);
      g.save(); g.translate(x, y); const s = F() * .16;
      if (p.k === 'orb') { const r = s * 1.3; g.drawImage(glowSpr('255,154,31', '#FFF3C4'), -r, -r, r * 2, r * 2); }
      else if (p.k === 'wave') { g.strokeStyle = p.col; g.lineWidth = s * .35; g.beginPath(); g.arc(0, 0, s * 1.2, PI * .6, PI * 1.4); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
      else if (p.k === 'gas' || p.k === 'fog') { g.fillStyle = p.k === 'gas' ? 'rgba(160,255,90,.75)' : 'rgba(120,70,200,.8)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(Math.cos(i * 1.7 + p.t * 9) * s * .5, Math.sin(i * 2.3) * s * .35, s * (.5 + i * .1), 0, PI * 2); g.fill(); } if (p.k === 'fog') { g.fillStyle = '#FF2850'; g.font = `900 ${Math.round(s)}px Unbounded`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 0); } }
      else if (p.k === 'plane') { g.rotate(-.2); g.fillStyle = '#fff'; g.strokeStyle = '#0B0620'; g.lineWidth = 2; g.beginPath(); g.moveTo(-s * .8, 0); g.lineTo(s * .6, -s * .35); g.lineTo(s * .4, s * .3); g.closePath(); g.fill(); g.stroke(); }
      else if (p.k === 'bill') { g.rotate(p.t * 14); g.fillStyle = '#4fbf6a'; g.strokeStyle = '#0B0620'; g.lineWidth = 2; g.fillRect(-s * .7, -s * .35, s * 1.4, s * .7); g.strokeRect(-s * .7, -s * .35, s * 1.4, s * .7); g.fillStyle = '#0d3a1c'; g.font = `900 ${Math.round(s * .5)}px Unbounded`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 1); }
      else if (p.k === 'bolt') { g.strokeStyle = '#00F0FF'; g.lineWidth = 4; g.beginPath(); g.moveTo(s, -s * .3); g.lineTo(s * .2, s * .2); g.lineTo(0, -s * .2); g.lineTo(-s, s * .3); g.stroke(); g.fillStyle = '#B8FFFF'; g.font = `700 ${Math.round(s * .55)}px monospace`; g.fillText('01', -s * .3, -s * .35); }
      else if (p.k === 'arrow') { g.fillStyle = '#FF2850'; g.beginPath(); g.moveTo(-s, 0); g.lineTo(0, -s * .55); g.lineTo(0, -s * .22); g.lineTo(s, -s * .22); g.lineTo(s, s * .22); g.lineTo(0, s * .22); g.lineTo(0, s * .55); g.closePath(); g.fill(); }
      else { g.fillStyle = p.col; g.beginPath(); g.arc(0, 0, s * .6, 0, PI * 2); g.fill(); }
      g.restore();
      if (k >= 1) { if (p.from === 'kai') { B_hitFx(1.3); burst(p.tx, p.ty, '#FF9A1F', 12); } else { spark(p.tx, p.ty, p.col, 1); if (p.snd) sfx.bossImpact?.(BST.fx); } return false; }
      return true;
    });
    if (rugFx) {   // ковёр выезжает из-под босса к KAI и выдёргивается — KAI кувыркается
      rugFx.t += dt; const k = Math.min(1, rugFx.t / .14), x1 = bossX() - F() * .2, x0 = lerp(x1, heroX() - F() * .3, ease(k)), gy = ground() - 3;
      g.fillStyle = '#7a1f5c'; g.fillRect(x0, gy, x1 - x0, 7); g.fillStyle = '#ffb02e'; for (let x = x0 + 4; x < x1 - 4; x += 12) g.fillRect(x, gy + 2, 5, 3);
      if (rugFx.t > .5) rugFx = null;
    }
  }
  // событие удара/умения KAI
  function fire(kind, ev) {
    const bx = bossX() - BOSS.x * DB(), by = ground() - F() * (.55 + BOSS.y);
    if (kind === 'hit' && ev.fatal) return fatalHit(ev);
    if (kind === 'hit') {
      const dmg = ev.parts ? ev.parts.shift() : ev.dmg;
      const big = ev.re === 'big' || ev.re === 'launch' || ev.re === 'down' || ev.re === 'ko' || (dmg || 0) >= 25;
      // v16 хит-стоп по силе: джеб/кросс 70 мс, хук/корпус 90, мощные 130, крит +40, K.O. 250; во время стопа босс дрожит (wob на rclock)
      const hs = ev.re === 'ko' ? .25 : BIGRE.has(ev.re) || ev.re === 'none' ? .13 : ev.re === 'hook' || ev.re === 'body' ? .09 : big ? .09 : .07;
      freeze = Math.max(freeze, hs + (ev.crit ? .04 : 0)); shake = Math.max(shake, big ? 10 : 4); shakeDir = 1; BOSS.rt = RT; BOSS.wob = big ? 1 : .7;
      if (big && cam.tz < 1.05) cam.z += .035;   // толчок камеры на мощном ударе
      sfx.move?.(KAI.move, { big, crit: !!ev.crit });
      const hx = RIG && KAI.fist ? KAI.fist[0] + F() * .04 : lerp(KAI.fist?.[0] ?? bx, bx, .6), hy = RIG && KAI.fist ? KAI.fist[1] : by + rnd(-10, 10);
      spark(hx, hy, ev.col || '#FFFFFF', big ? 1.6 : 1); fx.push({ k: 'pow', x: hx, y: hy, s: big ? 1.4 : 1, t: 0, life: .16, a: rnd(0, PI) });
      burst(bx - F() * .12, by, ev.col || '#FF9A1F', big ? 16 : 9);
      cosHit(hx, hy, bx, by, big);   // 06.12 Витрина: эффект удара и скина
      if (ev.quake) { shake = 16; ring(bx, ground() - 4, '#FFD34D', 2); }
      if (ev.re === 'ko') {   // v16: K.O. по самому удару — стоп 250 мс, вспышка, камера ближе, замедленный полёт босса; «ПОБЕДА» через 1,1 с
        BOSS.dead = 1; setTrack(BOSS, RE.ko); flash = 1; flashCol = '255,255,255'; shake = 18; cam.tz = ZOOM; zoomT = 1.1; sfx.zoom?.(true); slow = .35; slowT = .8; speedT = .7;
        banner(tx.ko, '#FFD34D', 1.3, 1.5); sfx.ko?.(); endT = 1.1; endFn = () => banner(tx.win, '#3CFF8A', 1.4, 1);
      } else bossReact(ev.re || 'push', big);
      if (dmg) say((ev.crit ? tx.crit + ' ' : '') + '-' + dmg, Math.min(W - 44, Math.max(W * .62, bx + rnd(-10, 6))), H * LANE.dmg, ev.crit ? '#FFD34D' : big ? '#FF2BD6' : '#FF9A1F', ev.crit ? 1.25 : big ? 1.2 : 1, .8, true);
      if (ev.crit && dmg) { spark(bx - F() * .1, by - F() * .1, '#FFD34D', 2); ring(bx, by, '#FFFFFF', 2.2); }
      opt.onImpact?.(big, ev.crit);
    } else if (kind === 'shield') { sfx.block?.(); KAI.aura = 1; KAI.auraCol = '0,240,255'; fx.push({ k: 'hex', t: 0, life: .7 }); say(tx.block + (ev.sh ? ' +' + ev.sh : ''), Math.max(W * .2, heroX()), H * LANE.dmg, '#00F0FF', .8, .7, true); }
    else if (kind === 'heal') { sfx.heal?.(); KAI.aura = 1; KAI.auraCol = '60,255,138'; say('+' + (ev.heal || 0) + ' HP', Math.max(W * .2, heroX()), H * LANE.dmg, '#3CFF8A', .8, .7, true); burst(heroX(), ground() - F() * .5, '#3CFF8A', 12, -1); }
    else if (kind === 'charge') { sfx.move?.('charge'); KAI.aura = 1; KAI.auraCol = '255,154,31'; burst(heroX(), ground() - F() * .5, '#FFB02E', 12, -1); }
  }
  // ---- эффекты ----
  function spark(x, y, col, s = 1) { fx.push({ k: 'spark', x, y, col, s, t: 0, life: .22, a: rnd(0, PI) }); fx.push({ k: 'ring', x, y, col, s, t: 0, life: .3 }); }
  function burst(x, y, col, n, up = 0) {
    for (let i = 0; i < n && parts.length < (fat ? 170 : 70); i++) {
      const a = up ? rnd(-PI * .9, -PI * .1) : rnd(-PI * .8, PI * .3) - PI * .25, v = rnd(80, 260);
      parts.push({ x, y, vx: Math.cos(a) * v * (up ? .5 : 1) + (up ? 0 : 60), vy: Math.sin(a) * v, col, t: 0, life: rnd(.35, .7), s: rnd(2.5, 5.5) });
    }
  }
  // v15: подписи по дорожкам, чтобы не налезали: ВЕРХ — имя приёма (крупно, сразу под полосками здоровья), СЕРЕДИНА — один баннер
  // (КОМБО ×N + слово, K.O., ПОБЕДА…), НИЗ-СЛЕВА/СПРАВА — цифры у KAI и у босса (H*.79), НИЗ-ЦЕНТР — сокровище (H*.92).
  let moveLbl = null, hudB = 0; const tauntEl = canvas.parentElement?.querySelector('.taunt');
  const LANE = { dmg: .79, low: .92, mid: .5 };
  function measureHud() { const hud = canvas.parentElement?.querySelector('.fhud'); const r = hud?.getBoundingClientRect(), c = canvas.getBoundingClientRect(); hudB = r && r.height ? r.bottom - c.top : 44; }
  function showMove(txt, col) {
    moveLbl = { txt, col, t: 0, life: .7 };   // v16: было 1,05 с — плашки копились поверх бойцов
    tauntEl?.classList.remove('on');   // реплика босса не закрывает имя приёма
  }
  function say(txt, x, y, col, s = 1, life = .9, small = false) { if (!small) texts = texts.filter((t) => t.small); texts.push({ txt, x, y, col, s, t: 0, life, small }); }   // крупная надпись — одна за раз
  const banner = (txt, col, life = 1, s = 1, sub = '') => { say(txt, W / 2, H * LANE.mid, col, s * .85, life); if (sub) texts[texts.length - 1].sub = sub; comboT = 0; };

  // ---- кадр ----
  let raf = 0, last = performance.now(), bossBackT = 0, drawI = 0; const drawMs = new Float32Array(240);
  function frame(now) {
    const t0 = performance.now();
    try { draw(now); } catch (e) { console.warn('stage', e); }   // сбой кадра не останавливает сцену
    drawMs[drawI++ % 240] = performance.now() - t0;   // v17: время отрисовки сцены (debug.ms — среднее и p95 за 240 кадров)
    raf = requestAnimationFrame(frame);
  }
  let qgen = 0;
  function draw(now) {
    if ((window.__bhq?.gen || 0) !== qgen) resize();
    const real = Math.min(.05, (now - last) / 1000); last = now; let dt = real;
    if (freeze > 0) { freeze -= dt; dt = 0; }          // хит-стоп
    if (slowT > 0) { slowT -= real; dt *= slow; } else slow = 1;
    clock += dt; rclock += real; dtF = dt;
    if (endT > 0 && (endT -= real) <= 0) endFn?.();   // v16: «ПОБЕДА»/«ПОРАЖЕНИЕ» — по часам сцены после K.O., без setTimeout
    if (!W) resize();
    if (!W || !H) return;
    stepActor(KAI, dt, heroEv, (t, chained) => {
      if (over === 'win') { setTrack(KAI, winN++ < 2 ? HM.win : WINLOOP); return; }   // два прыжка радости, потом раз в ~1,2 с качает кулаком
      if (over && over !== 'fatal') return;   // v18: в добивании связка приёмов идёт дальше
      nextHero(chained);
    });
    if (waiters.length && stageIdle()) { const w = waiters; waiters = []; for (const f of w) f(); }
    stepActor(BOSS, dt, bossEv, (t) => {
      if (t === RE.thrown) grabbed = false;
      if (over === 'lose') setTrack(BOSS, (loseN++ % 3 === 2) ? TAUNT : loseN % 3 ? DANCE : [K(500, {})]);   // v17: пляс, пляс, своя насмешка, пауза — по кругу
    });
    if (bossBackT > 0 && (bossBackT -= dt) <= 0 && !BOSS.dead) { const r = BOSS.rot % 6.2832; setTrack(BOSS, [K(0, { rot: r }), K(300, { ...HOME, sy: 1 }), ...(BOSS.taunt && !over ? TAUNT : [])]); }   // v17: попал — насмешка
    trail(KAI, dt); trail(BOSS, dt);
    KAI.aura = Math.max(0, KAI.aura - dt * 1.4); BOSS.rt = Math.max(0, (BOSS.rt || 0) - real); BOSS.warn = Math.max(0, (BOSS.warn || 0) - real); BOSS.wob = Math.max(0, BOSS.wob - real * 4); BOSS.glow = Math.max(0, BOSS.glow - dt * 1.5);
    if (zoomT > 0 && (zoomT -= real) <= 0) { if (cam.tz !== 1) sfx.zoom?.(false); cam.tz = 1; }   // звук тоже выходит из замедления
    cam.z = lerp(cam.z, cam.tz, Math.min(1, real * 7)); if (Math.abs(cam.z - cam.tz) < .002) cam.z = cam.tz;   // v17: без «вечного» 1.0001 — фон рисуется 1:1
    g = pb ? pb.q : g0;
    g.setTransform(RS, 0, 0, RS, 0, 0);
    if (!bg) { bg = makeBg(); if (pb) bg = pixDown(bg, (W + 12) * RS, (H + 8) * RS); }   // v20: фон арены — сразу в пикселях и палитре
    shake *= Math.pow(.004, real);
    const ox = Math.round(Math.sin(rclock * 57) * shake * .5 * shakeDir * RS) / RS, oy = Math.round(Math.cos(rclock * 43) * shake * .22 * RS) / RS;   // v16 колебания; v17 — по целым пикселям   // v16: затухающие колебания, не случайный дребезг
    // камера: приближение к середине между бойцами
    // v16: пол остаётся на месте (якорь — линия пола), камера поднимается за прыжком, край фона никогда не виден
    const mx = (heroX() + KAI.x * DK() + bossX() - BOSS.x * DB()) / 2, zk = Math.min(1, Math.max(0, (cam.z - 1) / (ZOOM - 1)));
    const hw = W / 2 / cam.z, hh = H / 2 / cam.z, lift = Math.max(0, Math.min(1, KAI.y), BOSS.dead ? 0 : Math.min(1, BOSS.y)) * F() * .8;
    const fxc = Math.max(hw - 4, Math.min(W + 4 - hw, lerp(W / 2, mx, zk))), fyc = Math.max(hh - 3, Math.min(H + 3 - hh, ground() - (ground() - H / 2) / cam.z - lift));
    if (cam.z === 1) g.translate(Math.round((W / 2 + ox - fxc) * RS) / RS, Math.round((H / 2 + oy - fyc) * RS) / RS);
    else { g.translate(W / 2 + ox, H / 2 + oy); g.scale(cam.z, cam.z); g.translate(-fxc, -fyc); }
    g.drawImage(bg, -6, -4, W + 12, H + 8);
    drawCoins(dt);
    arena?.anim(g, dt, clock);   // v16: живой слой арены (≤ 14 мелких фигур)
    if (darkT > 0) { darkT -= real; dark = Math.min(1, dark + real * 5); } else dark = Math.max(0, dark - real * 2.5);
    if (dark > .01) { g.save(); g.setTransform(RS, 0, 0, RS, 0, 0); g.fillStyle = `rgba(3,2,10,${dark * .62})`; g.fillRect(0, 0, W, H); g.restore(); }   // v18: свет только на бойцах
    for (const l of later) l.t -= real; for (const l of later.filter((x) => x.t <= 0)) { later.splice(later.indexOf(l), 1); l.f(); }
    if (CY === 1) drawBacklight();
    for (const t of BOSS.trail) drawBossA(t);
    drawBossA();
    if (KAI.aura > 0) { const [cx, cy] = KAI.chest || [heroX(), ground() - F() * .6]; const r = F() * (.55 + (1 - KAI.aura) * .25); g.globalAlpha = KAI.aura * .5; g.drawImage(glowSpr(KAI.auraCol), cx - r, cy - r, r * 2, r * 2); g.globalAlpha = 1; }   // v16: готовый спрайт вместо градиента в кадре
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(heroX() + KAI.x * DK(), ground() + 2, F() * .22 / (1 + KAI.y), F() * .04, 0, 0, PI * 2); g.fill();
    for (const t of KAI.trail) drawKai(t);
    drawKai();
    KAI.smT = Math.max(0, KAI.smT - dt); if (!KAI.sm && KAI.smT <= 0) smear.length = 0;
    drawSmear();
    // шарики летят с поля в героя (заряжают удар)
    orbs = orbs.filter((o) => (o.t += dt) < o.life);
    for (const o of orbs) {
      const k = ease(o.t / o.life), tx_ = KAI.chest?.[0] ?? heroX(), ty = KAI.chest?.[1] ?? ground() - F() * .6;
      const x = lerp(o.x, tx_, k), y = lerp(H + 10, ty, k) - Math.sin(k * PI) * H * .25, s = lerp(H * .14, H * .06, k);
      const im = pb ? tile(o.tk, Math.max(8, Math.round(s * RS)), { pix: 1 }) : tile(o.tk, 48);
      for (let j = 3; j >= 1; j--) {   // v20: пиксельный шлейф монеты (3 следа), как у снарядов в ретро-играх
        const kj = ease(Math.max(0, o.t / o.life - j * .06)), xj = lerp(o.x, tx_, kj), yj = lerp(H + 10, ty, kj) - Math.sin(kj * PI) * H * .25, sj = s * (1 - j * .18);
        g.globalAlpha = .22 * (4 - j); g.drawImage(im, xj - sj / 2, yj - sj / 2, sj, sj);
      }
      g.globalAlpha = 1; g.drawImage(im, x - s / 2, y - s / 2, s, s);
    }
    drawProj(dt);
    for (const f of fx) f.t += dt;
    fx = fx.filter((f) => f.t < f.life);
    for (const f of fx) {
      if (f.t < 0) continue;
      const k = f.t / f.life;
      if (drawCosFx(f, k)) { g.globalAlpha = 1; continue; }
      if (f.k === 'spark') {
        g.strokeStyle = f.col; g.lineWidth = 3 * f.s; g.globalAlpha = 1 - k; g.beginPath();
        for (let i = 0; i < 8; i++) { const a = f.a + i * PI / 4, r1 = 6 * f.s + k * 10, r2 = (18 + k * 30) * f.s * (i % 2 ? .6 : 1); g.moveTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); g.lineTo(f.x + Math.cos(a) * r2, f.y + Math.sin(a) * r2); }
        g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, (1 - k) * 9 * f.s, 0, PI * 2); g.fill();
      } else if (f.k === 'pow') {   // звезда удара (как в комиксе): белая с жёлтой каймой, держится 0.16 с
        const r = F() * .13 * f.s * (1 + k * .4); g.globalAlpha = 1 - k * k; g.beginPath();
        for (let i = 0; i < 16; i++) { const a = f.a + i * PI / 8, rr = i % 2 ? r * .45 : r; i ? g.lineTo(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr) : g.moveTo(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr); }
        g.closePath(); g.fillStyle = '#FFE14D'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0B0620'; g.stroke();
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(f.x, f.y, r * .36, 0, PI * 2); g.fill();
      } else if (f.k === 'ring') { g.strokeStyle = f.col; g.globalAlpha = (1 - k) * .8; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 8 + k * 46 * f.s, 0, PI * 2); g.stroke(); }
      else if (f.k === 'slash') {   // след когтя/топора: дуга, которая прочерчивается и гаснет
        const r = F() * .32 * f.s; g.globalAlpha = 1 - k; g.strokeStyle = f.col; g.lineWidth = 7 * f.s * (1 - k) + 2; g.lineCap = 'round';
        g.beginPath(); g.arc(f.x + r * .6, f.y, r, PI * .75, PI * .75 + Math.min(1, k * 3) * PI * .6); g.stroke();
        g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.stroke();
      } else if (f.k === 'hex') {   // щит TAP: шестигранник вокруг KAI
        const [cx, cy] = KAI.chest || [heroX(), ground() - F() * .6], r = F() * (.5 + k * .1); g.globalAlpha = (1 - k) * .9; g.strokeStyle = '#00F0FF'; g.lineWidth = 3;
        g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * PI / 3 + PI / 6; i ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.stroke();
        g.fillStyle = 'rgba(0,240,255,.12)'; g.fill();
      } else if (f.k === 'kbeam') {   // v18 луч ₿-ядра: толстый оранжевый с белой серединой, дрожит
        const w = F() * .16 * (1 - k * .7) * (1 + Math.sin(rclock * 70) * .12); g.lineCap = 'round';
        g.globalAlpha = 1 - k * k; g.strokeStyle = '#FF5A14'; g.lineWidth = w * 1.6; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x2, f.y2); g.stroke();
        g.strokeStyle = '#FFB02E'; g.lineWidth = w; g.stroke(); g.strokeStyle = '#FFFFFF'; g.lineWidth = w * .35; g.stroke();
      } else if (f.k === 'beam') { g.globalAlpha = (1 - k); g.strokeStyle = f.col; g.lineWidth = 7 * (1 - k) + 2; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x2, f.y2); g.stroke(); }
      g.globalAlpha = 1;
    }
    drawCos();
    if (CY === 1) drawWeather(dt);
    parts = parts.filter((p) => (p.t += dt) < p.life);
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav ?? 520) * dt; g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.col;
      if (p.w) { g.save(); g.translate(p.x, p.y); g.rotate(p.r = (p.r || 0) + (p.vr || 6) * dt); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); } else if (pb && PIX.px > 1) g.fillRect(p.x, p.y, p.s, p.s); else { g.beginPath(); g.arc(p.x, p.y, p.s * .42, 0, PI * 2); g.fill(); } }
    g.globalAlpha = 1;
    if (pb) { pixBlit(pb, g0); g = g0; }   // v20: буфер → палитра → экран целым масштабом; надписи и врезки дальше — чётко поверх
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // линии скорости на спецприёме (как в комиксе), поверх всего, в экранных координатах
    if (speedT > 0) { speedT -= real; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.globalAlpha = Math.min(1, speedT * 2.5); g.beginPath();
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + clock, r1 = Math.max(W, H) * .42, r2 = r1 + Math.max(W, H) * .3; g.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * .6); g.lineTo(W / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2 * .6); }
      g.stroke(); g.globalAlpha = 1; }
    if (comboT > 0) comboT -= real;
    if (cutin) drawCutin(real);
    if (stampFx) drawStamp(real);
    if (flash > .02) { g.fillStyle = `rgba(${flashCol},${flash * .45})`; g.fillRect(0, 0, W, H); flash *= Math.pow(.86, real * 60); }
    // v17 (производительность): надписи — готовые картинки (textSpr/lblSpr), в кадре только drawImage; раньше — 3–4 strokeText/fillText
    // жирным Unbounded и смена font на каждую надпись в каждом кадре
    texts = texts.filter((t) => (t.t += real) < t.life);
    for (const t of texts) {
      const k = t.t / t.life;
      const sc = t.small ? 1 : (k < .1 ? 1.25 - k / .1 * .25 : 1 + Math.sin(k * 20) * .02);
      const size = (CY ? (t.small ? Math.max(11, H * .062) : Math.max(15, H * .085)) : (t.small ? Math.max(14, H * .085) : Math.max(20, H * .12))) * t.s;   // v20: баннеры чуть меньше — бойцы видны
      if (!t.small) { if (!hudB) measureHud(); t.y = CY ? hudB + 4 + size * sc * .62 : Math.max(H * LANE.mid, hudB + 4 + Math.max(17, H * .115) * 1.35 + size * sc * .62); }   // баннер всегда ниже плашки приёма
      g.globalAlpha = k > .75 ? (1 - k) / .25 : 1;
      const y = t.small ? t.y - k * 14 : t.y, sp = textSpr(t.txt, size, t.col, !t.small, t.sub);
      g.drawImage(sp.c, t.x - sp.cx * sc, y - sp.cy * sc, sp.w * sc, sp.h * sc);
      g.globalAlpha = 1;
    }
    if (moveLbl && tauntEl?.classList.contains('on') && moveLbl.t > .05) moveLbl = null;   // босс заговорил — плашка уходит, не налезает на реплику
    if (moveLbl && (moveLbl.t += real) < moveLbl.life) {   // имя приёма: плашка под полосками здоровья
      if (!hudB) measureHud();
      const k = moveLbl.t / moveLbl.life, pop = k < .12 ? 1.12 - k / .12 * .12 : 1, sp = lblSpr(moveLbl);
      g.globalAlpha = k > .8 ? (1 - k) / .2 : 1;
      const y = hudB + 4 + sp.h / 2;
      const lx = CY ? 6 + sp.w / 2 : W / 2;   // v21: при cy — маленькая плашка слева сверху, не над бойцами
      g.drawImage(sp.c, lx - sp.w / 2 * pop, y - sp.h / 2 * pop, sp.w * pop, sp.h * pop);
      g.globalAlpha = 1;
    }
  }
  const tcache = new Map();
  const fontOk = () => { try { return !document.fonts || document.fonts.check('900 20px Unbounded'); } catch { return true; } };
  function spCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const q = c.getContext('2d'); q.scale(dpr, dpr); return [c, q]; }
  function textSpr(txt, size, col, big, sub) {
    const z = Math.round(size), key = `${big ? 1 : 0}|${txt}|${col}|${z}|${sub || ''}|${dpr}`;
    let r = tcache.get(key); if (r) return r;
    const m = document.createElement('canvas').getContext('2d'); m.font = `900 ${z}px Unbounded, system-ui`;
    const zs = z * .5, tw = m.measureText(txt).width; m.font = `900 ${Math.round(zs)}px Unbounded, system-ui`; const sw = sub ? m.measureText(sub).width : 0;
    const pad = Math.max(4, z * .16) + z * .08, w = Math.max(tw, sw) + pad * 2, h = z * 1.3 + (sub ? z * .95 : 0), cx = w / 2, cy = z * .65;
    const [c, q] = spCanvas(w, h);
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.font = `900 ${z}px Unbounded, system-ui`;
    q.lineWidth = Math.max(4, z * .16); q.strokeStyle = '#0B0620'; q.strokeText(txt, cx, cy);
    if (big) { q.fillStyle = '#FF2BD6'; q.fillText(txt, cx + z * .05, cy + z * .05); }
    q.fillStyle = col; q.fillText(txt, cx, cy);
    if (sub) { q.font = `900 ${Math.round(zs)}px Unbounded, system-ui`; q.lineWidth = Math.max(3, zs * .2); q.strokeText(sub, cx, cy + z * .72); q.fillStyle = '#FFD34D'; q.fillText(sub, cx, cy + z * .72); }
    r = { c, w, h, cx, cy };
    if (fontOk()) { if (tcache.size > 48) tcache.clear(); tcache.set(key, r); }   // пока шрифт не загрузился — не кэшируем
    return r;
  }
  function lblSpr(L) {
    if (L.sp && L.sp.txt === L.txt && L.sp.dpr === dpr) return L.sp;
    const m = document.createElement('canvas').getContext('2d');
    let z = CY ? Math.max(9, H * .05) : Math.max(12, H * .072); m.font = `900 ${Math.round(z)}px Unbounded, system-ui`;
    const tw0 = m.measureText(L.txt).width; if (tw0 > W * .8) z *= W * .8 / tw0;
    m.font = `900 ${Math.round(z)}px Unbounded, system-ui`; const tw = Math.min(W * .8, m.measureText(L.txt).width);
    const w = tw + z * .9, h = z * 1.35, sk = h * .18, [c, q] = spCanvas(w + sk * 2 + 2, h + 2), x = (w + sk * 2 + 2) / 2, y = h / 2 + 1;
    q.save(); q.translate(x, y); q.transform(1, 0, -.18, 1, 0, 0);
    q.fillStyle = 'rgba(11,6,32,.82)'; q.fillRect(-w / 2, -h / 2, w, h); q.fillStyle = L.col; q.fillRect(-w / 2, h / 2 - 3, w, 3); q.fillStyle = '#FF2BD6'; q.fillRect(-w / 2, -h / 2, 4, h);
    q.restore();
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.font = `900 ${Math.round(z)}px Unbounded, system-ui`;
    q.lineWidth = Math.max(3, z * .16); q.strokeStyle = '#0B0620'; q.strokeText(L.txt, x, y + 1); q.fillStyle = '#FF2BD6'; q.fillText(L.txt, x + z * .05, y + 1 + z * .05); q.fillStyle = L.col; q.fillText(L.txt, x, y + 1);
    const sp = { c, w: w + sk * 2 + 2, h: h + 2, txt: L.txt, dpr };
    if (fontOk()) L.sp = sp;
    return sp;
  }

  // ======================= v18: врезка, супер босса, добивание ХАЛВИНГ =======================
  // врезка: косая полоса через сцену, в ней крупно боец (KAI — кукла, босс — его арт) и имя приёма; 0,85 с
  function drawCutin(real) {
    const c = cutin; c.t += real; const k = c.t / c.life; if (k >= 1) { cutin = null; return; }
    const inn = Math.min(1, c.t / .12), out = k > .8 ? (1 - k) / .2 : 1, bh = H * .38 * inn, y = H * .5, sk = H * .18, boss = c.who === 'boss';
    g.save(); g.globalAlpha = out;
    g.beginPath(); g.moveTo(0, y - bh / 2 + sk / 2); g.lineTo(W, y - bh / 2 - sk / 2); g.lineTo(W, y + bh / 2 - sk / 2); g.lineTo(0, y + bh / 2 + sk / 2); g.closePath();
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, boss ? '#3a0710' : '#08283a'); gr.addColorStop(1, boss ? '#120208' : '#05070f'); g.fillStyle = gr; g.fill();
    g.lineWidth = 3; g.strokeStyle = boss ? '#FF2850' : '#00F0FF'; g.stroke(); g.clip();
    for (let i = 0; i < 9; i++) { const yy = y - bh / 2 + (i + .5) * bh / 9, sp = ((c.t * (boss ? -1 : 1) * 900 + i * 137) % (W * 1.4)) - W * .2; g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(boss ? W - sp : sp, yy, W * .18, 2); }   // линии скорости
    const drift = (c.t - .4) * W * .04;
    if (boss && bossSprite) { const s = H * 1.7; g.drawImage(bossSprite, W * .42 - drift, y - s * .2, s, s); }   // крупно: голова и плечи
    else if (!boss && RIG) { const pz = copyPose(POSES.chargeW || POSES.idle); RIG.draw(g, pz, W * .2 + drift, y + H * 1.45, H * 2.1, { rot: 0, face: 1, sx: 1, sy: 1, alpha: 1 }); }
    g.restore(); g.globalAlpha = out;
    const sp = textSpr(c.txt, Math.max(20, H * .1), boss ? '#FF2850' : '#FFD34D', true), fit = Math.min(1, W * .56 / sp.w);
    const tx_ = boss ? W * .3 : W * .7; g.drawImage(sp.c, tx_ - sp.cx * fit, y - sk * .1 - sp.cy * fit, sp.w * fit, sp.h * fit);
    g.globalAlpha = 1;
  }
  function drawStamp(real) {   // «ЛИКВИДИРОВАН»: красная печать с ударом поверх босса
    const c = stampFx; c.t += real; if (c.t > 1.6) { stampFx = null; return; }
    const sp = textSpr(FAT.n[LR], Math.max(16, H * .085), '#FF2850', false), w = sp.w + 14, h = sp.h + 6, fitK = Math.min(1, W * .8 / w);   // печать целиком в кадре
    const k = Math.min(1, c.t / .14), sc = (2.2 - 1.2 * ease(k)) * fitK, x = Math.min(bossX() - F() * .05, W - w * fitK * .5 - 8), y = ground() - F() * .55;
    g.save(); g.translate(x, y); g.rotate(-.22); g.scale(sc, sc); g.globalAlpha = Math.min(1, c.t / .08) * (c.t > 1.3 ? (1.6 - c.t) / .3 : 1);
    g.strokeStyle = '#FF2850'; g.lineWidth = 4; g.strokeRect(-w / 2, -h / 2, w, h); g.drawImage(sp.c, -sp.cx, -sp.cy, sp.w, sp.h); g.restore(); g.globalAlpha = 1;
  }
  function doLater(t, f) { later.push({ t, f }); }
  const bossC = () => [bossX() - BOSS.x * DB(), ground() - F() * (.55 + BOSS.y)];
  function shardsAt(x, y, cols, n, big = 1) {   // обломки-прямоугольники (лёд, бумага, купюры, пиксели)
    for (let i = 0; i < n && parts.length < 170; i++) { const a = rnd(-PI, 0), v = rnd(120, 420) * big;
      parts.push({ x: x + rnd(-F() * .2, F() * .2), y: y + rnd(-F() * .3, F() * .3), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, col: cols[i % cols.length], t: 0, life: rnd(.7, 1.3), w: rnd(5, 14) * big, h: rnd(3, 10) * big, vr: rnd(-12, 12), grav: 700 }); }
  }
  // удары KAI в добивании: каждый, кроме последнего, — «середина» (лёд нарастает, надувается…), последний — конец босса
  function fatalHit() {
    const [bx, by] = bossC(); fat.hit++; const last = fat.hit >= fat.total;
    freeze = Math.max(freeze, last ? .22 : .1); shake = Math.max(shake, last ? 14 : 7); BOSS.rt = RT;
    spark(KAI.fist?.[0] ?? bx, KAI.fist?.[1] ?? by, '#FFFFFF', last ? 1.8 : 1.2); fx.push({ k: 'pow', x: KAI.fist?.[0] ?? bx, y: KAI.fist?.[1] ?? by, s: last ? 1.5 : 1.1, t: 0, life: .16, a: rnd(0, PI) });
    sfx.move?.(KAI.move, { big: last }); opt.onImpact?.(last, false);
    const k = FAT.k;
    if (!last) {
      if (k === 'ice') { BOSS.ice = 1; ring(bx, by, '#9EEBFF', 2); burst(bx, by, '#9EEBFF', 14, -1); }
      else if (k === 'inflate') { BOSS.inf = (BOSS.inf || 0) + .17; burst(bx, by, '#8CFF5A', 8, -1); }
      else if (k === 'fade') { BOSS.a = Math.max(.35, BOSS.a - .35); burst(bx, by, '#B16CFF', 14, -1); }
      else if (k === 'glitch') { BOSS.gl = 1; }
      else if (k === 'explode') { BOSS.heat = (BOSS.heat || 0) + .3; BOSS.wob = 1; coinRain(bx, by - F() * .2, 3); }
      else if (k === 'roll') { BOSS.roll = .5; }
      else if (k === 'confetti') { bossReact('push'); shardsAt(bx, by, ['#FFFFFF', '#E8E0CC'], 4, .8); }
      else bossReact(k === 'launch' || k === 'dump' || k === 'stamp' ? 'hook' : 'push');
      return;
    }
    // конец босса
    BOSS.dead = 1; BOSS.dizzy = 0; flash = 1; flashCol = '255,255,255'; slow = .4; slowT = .7; cam.tz = ZOOM; zoomT = 1.6;
    if (k === 'ice') { BOSS.a = 0; BOSS.ice = 0; setTrack(BOSS, null); shardsAt(bx, by, ['#9EEBFF', '#FFFFFF', '#5FD8FF'], 60, 1.2); ring(bx, by, '#FFFFFF', 2.6); }
    else if (k === 'launch') { setTrack(BOSS, [K(420, { x: -.3, y: 4.5, rot: -4 }), K(0, { a: 0 })]); doLater(.75, () => { for (let i = 0; i < 4; i++) coinRain(W * (.2 + i * .2), -10, 7, -.2); }); }
    else if (k === 'roll') { BOSS.roll = 1; setTrack(BOSS, [K(120, { x: .1, sy: .9 }), K(520, { x: -3.2, y: .6, rot: -9 }), K(0, { a: 0 })]); }
    else if (k === 'fade') { setTrack(BOSS, [K(650, { a: 0, sy: 1.35, sx: .6 })]); burst(bx, by, '#B16CFF', 40, -1); burst(bx, by, '#00F0FF', 20, -1); }
    else if (k === 'inflate') { BOSS.inf = .9; doLater(.12, () => { BOSS.a = 0; BOSS.inf = 0; shardsAt(bx, by, ['#8CFF5A', '#D6FFB8', '#3CFF8A'], 50, 1.1); ring(bx, by, '#8CFF5A', 3); shake = 18; }); }
    else if (k === 'confetti') { BOSS.a = 0; setTrack(BOSS, null); const n0 = parts.length; shardsAt(bx, by, ['#FFFFFF', '#E8E0CC', '#FFD34D'], 70, 1); for (const p of parts.slice(n0)) { p.grav = 160; p.life *= 2.2; } }
    else if (k === 'dump') { setTrack(BOSS, [K(300, { y: 2.6, rot: -.3 }), K(220, { y: -.3, sy: .35, sx: 1.7, rot: 0, ev: 'quake' }), K(380, { a: 0 })]); doLater(.55, () => { fx.push({ k: 'beam', x: bx, y: -20, x2: bx, y2: ground(), col: '#FF2850', t: 0, life: .5 }); }); }
    else if (k === 'glitch') { BOSS.gl = 2.5; doLater(.35, () => { BOSS.a = 0; BOSS.gl = 0; shardsAt(bx, by, ['#00F0FF', '#FF2BD6', '#FFFFFF'], 60, .8); }); }
    else if (k === 'stamp') { stampFx = { t: 0 }; sfx.boom?.(); setTrack(BOSS, [K(90, { sy: .82, sx: 1.1 }), K(800, {}), K(450, { a: 0 })]); }
    else if (k === 'explode') { BOSS.heat = 1; BOSS.wob = 1; doLater(.15, () => { BOSS.a = 0; BOSS.heat = 0; flash = 1; flashCol = '255,154,31'; ring(bx, by, '#FF9A1F', 3.2); shardsAt(bx, by, ['#4fbf6a', '#9be7a8', '#FF9A1F'], 60, 1.2); coinRain(bx, by, 20); shake = 20; }); }
    VOX && coinRain(bx, by, 12);
    doLater(.95, () => {
      banner(tx.halving, '#FFD34D', 1.8, 1.15, FAT.n[LR]); sfx.ko?.(); flash = .6; flashCol = '255,211,77';
      over = 'win'; winN = 0; setTrack(KAI, HM.win); darkT = 0;
      doLater(1.7, () => { const f = fat.done; fat.done = null; f?.(); });
    });
  }

  resize();
  addEventListener('resize', resize);
  raf = requestAnimationFrame(frame);
  banner(tx.fight, '#FFFFFF', 1, 1.1);
  setTrack(KAI, [K(140, { y: .2, spr: 'guard', sy: 1.06 }), K(140, { y: 0, sy: .9 }), K(160, { sy: 1, spr: 'idle' })]);   // выход на бой
  setTrack(BOSS, [K(160, { x: .12, sy: 1.1 }), K(200, { x: 0, sy: .92 }), K(160, { sy: 1 })]);
  const hitsOf = (name) => (HM[name] || []).filter((k) => k.ev === 'hit').length;
  const split = (dmg, n) => { if (!dmg || n < 2) return null; const p = Array.from({ length: n }, () => Math.max(1, Math.floor(dmg / n))); p[n - 1] = Math.max(1, dmg - p.slice(0, -1).reduce((a, x) => a + x, 0)); return p; };
  let lowFlip = 0, punchN = 0;
  function stageIdle() {
    if (KAI.queue.length || projs.some((p) => p.from === 'kai')) return false;
    if (!KAI.track || over) return true;
    for (let i = KAI.ti; i < KAI.track.length; i++) { const e = KAI.track[i].ev; if (e === 'hit' || e === 'blast' || e === 'grab') return false; }
    return true;
  }

  return {
    resize,
    // один сбор на поле: info = { dmg, heal, sh, sup, cascade, tokens: {id: n}, special, cols: [[col, id]] }
    strike(info) {
      const hits = info.cascade + 1;
      if (COS.drone === 'dr_hash' && info.dmg) { const [dx, dy] = droneXY(); fx.push({ k: 'laser', x: dx, y: dy, x2: bossX() - BOSS.x * DB() - BSZ() * .15, y2: ground() - BSZ() * .45, t: -.12, life: .22 }); }
      for (const [c, t] of (info.cols || []).slice(0, 7)) orbs.push({ x: (c + .5) / 7 * W, tk: t, t: 0, life: rnd(.22, .32) });
      const top = Object.entries(info.tokens || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
      // приём: спецфигура → свой; 1 сбор → по значку; каскад: ×2 — подсечка/вертушка/бросок, ×3 — апперкот, ×4+ — шквал KAI (камера ближе)
      let name;
      if (info.special) name = { ape: 'upper', cat: 'rush', puppet: 'slam', bomb: 'slam' }[info.special] || 'upper';
      else if (hits >= 4) name = 'rush';
      else if (hits === 3) name = Math.random() < .5 ? 'upper' : 'fly';
      else if (hits === 2) name = ['spin', 'low', 'knee', 'throw'][(lowFlip++) % 4];
      else name = { btc: 'jab', nat: 'kick', tap: 'block', trac: 'heal', ord: 'charge' }[top] || 'jab';
      if (name === 'jab') name = ['jab', 'cross', 'hook'][(punchN++) % 3];   // руки по очереди: джеб → кросс → хук
      if (name === 'kick' && Math.random() < .3) name = 'low';
      const col = BRAND.tokens.find((t) => t.id === top)?.color || '#FF9A1F';
      play(name, { dmg: info.dmg, parts: split(info.dmg, hitsOf(name)), heal: info.heal, sh: info.sh, col, crit: info.crit });
      if (info.gold) { say(`${tx.gold} +${info.loot} ₿P`, W / 2, H * LANE.low, '#FFD34D', .62, 1, true); burst(W / 2, H * .6, '#FFD34D', 14, -1); }
      combo = hits; comboT = 1.6;
      if (VOX && (info.gold || hits >= 2 || info.special)) coinRain(bossX() - F() * .1, ground() - F() * .6, info.gold ? 12 : 3 + hits * 2);
      if (info.special) showMove(tx.sp[info.special] || '', '#FFD34D');
      // v16: меньше текста поверх бойцов — баннер комбо только с ×3, мельче (≈H*.09) и короче; слово-оценка — с ×4
      if (hits >= 3) banner(`${tx.combo} ×${hits}`, hits >= 4 ? '#FF2BD6' : '#00F0FF', .75, .62 + Math.min(hits, 6) * .03, hits >= 4 ? tx.words[Math.min(hits, 5)] : '');
      if (hits >= 3) { flash = .5; flashCol = '255,255,255'; }
    },
    superMove(dmg) {   // v18: врезка KAI (0,85 с), затемнение, серия, в конце — луч ₿-ядра
      if (COS.sup === 'sp_orbit') fx.push({ k: 'orbit', t: -1.35, life: .8 }); else if (COS.sup === 'sp_storm') fx.push({ k: 'storm', t: -1.1, life: 1.1 });   // 06.12 Витрина
      KAI.queue.length = 0; play('super2', { dmg, parts: split(dmg, hitsOf('super2')), col: '#FF2BD6', quiet: 1 });
      texts = texts.filter((t) => t.small); moveLbl = null; cutin = { who: 'kai', txt: tx.kaiSup, t: 0, life: .85 }; darkT = 1.9; sfx.zoom?.(true);
      doLater(.85, () => { banner(tx.super, '#FF2BD6', 1, 1); slow = .55; slowT = .7; });
    },
    // v18: приём с пульта ✊/🦵; combo — рецепт ({ move, name }) — крупный приём, имя на плашке, монеты, вспышка
    padMove(kind, combo, dmg) {
      if (over) return;
      let name;
      if (combo) name = combo.move;
      else if (kind === 'p') name = (punchN++) % 2 ? 'pcross' : 'pjab';   // v20: всегда понятный удар рукой
      else name = 'pkick';   // v20: всегда понятный удар ногой
      play(name, { dmg, parts: split(dmg, hitsOf(name)), col: kind === 'p' ? '#FF9A1F' : '#3CFF8A', quiet: !!combo });
      if (combo && !fat) { cam.tz = 1.16; zoomT = .55; slow = .55; slowT = .35; freeze = Math.max(freeze, .07); }   // v22: комбо — наезд камеры, хит-стоп и замедление, как на приставке
      if (combo) { showMove(combo.name, '#00F0FF'); flash = .45; flashCol = '0,240,255'; VOX && coinRain(bossX() - F() * .1, ground() - F() * .6, 6); banner(`${tx.combo}!`, '#00F0FF', .7, .7); }
    },
    // v18: супер-удар босса — врезка босса, затемнение, кольцо силы, через 0,82 с атака (касание KAI в 1,3 с — battle.js ждёт 1300 мс)
    bossSuper() {
      if (over) return;
      texts = texts.filter((t) => t.small); moveLbl = null; cutin = { who: 'boss', txt: BSUPN[opt.boss]?.[LR] || tx.super, t: 0, life: .8 }; darkT = 1.5; BOSS.glow = 1; BOSS.glowCol = '255,40,80'; sfx.zoom?.(true);
      setTrack(BOSS, [K(260, { sy: 1.12, sx: .92, tw: -.18 }), K(260, { sy: .9, sx: 1.08, tw: .05 }), K(300, { sy: 1, sx: 1, tw: -.1 })]);
      doLater(.82, () => { if (over) return; const st = BST.atk[atkN++ % BST.atk.length]; setTrack(BOSS, BA[st] || BA.lunge); BOSS.lastAtk = st; BOSS.warn = .5; BOSS.glow = 1; sfx.bossAtk?.(st, opt.boss); sfx.zoom?.(false); });
    },
    // v18: босс без сил — шатается, звёзды над головой, ждёт добивания (app.js показывает «ДОБЕЙ!» и кнопки)
    dizzy() { BOSS.dizzy = 1; BOSS.low = 1; KAI.queue.length = 0; setTrack(BOSS, [K(200, { x: -.12, rot: -.1, tw: -.15 }), K(300, { x: -.05, rot: .05, tw: .05 })]); darkT = .6; },
    // v18: добивание ХАЛВИНГ — затемнение, KAI своей связкой, у босса свой конец, баннер «ХАЛВИНГ!» + имя; done — когда можно показать итог
    fatality(done) {
      over = 'fatal'; KAI.queue.length = 0; darkT = 3.2; cam.tz = 1.1; zoomT = 3;
      fat = { hit: 0, total: FAT.m.reduce((a, m) => a + hitsOf(m), 0), done };
      cutin = { who: 'kai', txt: tx.halving, t: 0, life: .7 };
      doLater(.55, () => { for (const m of FAT.m) KAI.queue.push({ name: m, ev: { fatal: 1, quiet: 1 } }); if (!KAI.track) nextHero(); });
      doLater(.8, () => showMove(FAT.n[LR], '#FFD34D'));
    },
    get fatalName() { return FAT.n[LR]; },
    assist(dmg) { banner(tx.friend, '#00F0FF', 1, .85); play('fly', { dmg, col: '#00F0FF', quiet: 1 }); },
    bossAttack() {
      if (over) return;
      const st = BST.atk[atkN++ % BST.atk.length]; setTrack(BOSS, BA[st] || BA.lunge); BOSS.glow = 1; BOSS.glowCol = BST.col; BOSS.lastAtk = st; BOSS.warn = .5; sfx.bossAtk?.(st, opt.boss);
    },
    // удар босса долетел: hit — урон после щита, blocked — сколько снял щит
    bossHit(hit, blocked) {
      if (over) return;
      if (COS.drone === 'dr_medic' && hit > 0) fx.push({ k: 'mend', t: -.45, life: .8, n: 3 });   // 06.12 Дрон-медик
      KAI.queue.length = 0; bossBackT = .16; BOSS.taunt = hit > 0;
      if (hit > 0) {
        const name = BOSS.lastAtk === 'rug' ? 'flip' : hit >= 18 ? 'down' : 'hurt';
        setTrack(KAI, HM[name]); shake = 12; flash = .8; flashCol = '255,40,80'; freeze = .09;
        spark(heroX() + KAI.x * DK() + F() * .1, ground() - F() * .6, '#FF2850', 1.3); say('-' + hit, Math.max(W * .2, heroX()), H * LANE.dmg, '#FF2850', 1.2, .8, true);
      } else { sfx.block?.(); setTrack(KAI, HM.guard); KAI.aura = 1; KAI.auraCol = '0,240,255'; fx.push({ k: 'hex', t: 0, life: .6 }); spark(heroX() + F() * .25, ground() - F() * .6, '#00F0FF', 1); say(tx.block + ' 🛡', Math.max(W * .2, heroX()), H * LANE.dmg, '#00F0FF', 1, .8, true); }
      if (blocked && hit > 0) say('🛡 ' + blocked, W * .5, H * LANE.low, '#00F0FF', .8, .7, true);
    },
    // фишка босса (заморозка, туман…): вспышка цвета; у некоторых — свой эффект
    bossTrick(kind) {
      const col = { fog: '177,108,255', paper: '255,255,255', hack: '0,240,255', margin: '255,40,80', print: '120,220,90', freeze: '120,220,255', laser: '255,40,80', gas: '160,255,90', lock: '255,40,80', eat: '255,154,31', rug: '255,43,214', pump: '60,255,138', dump: '255,40,80' }[kind] || '255,43,214';
      BOSS.glow = 1; BOSS.glowCol = col;
      if (kind === 'laser') fx.push({ k: 'beam', x: bossX() - F() * .2, y: ground() - F() * .8, x2: bossX() - F() * .2 + rnd(-30, 30), y2: H + 20, col: `rgb(${col})`, t: 0, life: .45 });
      if (kind === 'print' || kind === 'pump') setTrack(BOSS, [K(140, { y: .15, sy: 1.12 }), K(160, { y: 0, sy: .9 }), K(140, { sy: 1 })]);
      if (kind === 'print') coinRain(bossX(), ground() - F() * .8, 10);
    },
    fee(n) { say(`⛽ -${n}`, W * .5, H * LANE.low, '#B8FF7A', .75, .7, true); },
    lowHp() { BOSS.low = 1; if (finishSaid) return; finishSaid = true; banner(tx.finish, '#FF2850', 1.3, .9); },   // v17: босс «плывёт» — тяжёлое дыхание, подкашивается, искрит
    // конец боя: победа — добивание (рывок, апперкот, выстрел, босс улетает), K.O., поза победы; поражение — KAI падает, босс пляшет
    end(kind) {
      over = kind; KAI.queue.length = 0;
      if (kind === 'win') { BOSS.dizzy = 0; slow = .7; slowT = .5; setTrack(KAI, HM.finish, { dmg: 0, col: '#FFD34D' }); bossBackT = 0; }   // K.O. и «ПОБЕДА» — в fire() по удару re:'ko'
      else setTrack(KAI, HM.ko);   // K.O. и «ПОРАЖЕНИЕ» — по событию 'kod', когда KAI лёг
    },
    // v16: ждать, пока сцена доиграет удары (очередь пуста, нет ударного ключа впереди, нет летящего шара KAI); capMs — потолок ожидания
    idle(capMs = 2500) {
      if (stageIdle()) return Promise.resolve();
      return new Promise((res) => { let done = false; const f = () => { if (!done) { done = true; res(); } }; waiters.push(f); setTimeout(f, capMs); });
    },
    stop() { if (cam.tz !== 1 || slowT > 0) sfx.zoom?.(false); cancelAnimationFrame(raf); removeEventListener('resize', resize); const w = waiters; waiters = []; for (const f of w) f(); },
    get debug() { return { cam: +cam.z.toFixed(3), cut: cutin?.who || null, fat: !!fat, move: KAI.move, kai: { x: +KAI.x.toFixed(2), y: +KAI.y.toFixed(2), spr: KAI.spr }, boss: { x: +BOSS.x.toFixed(2), y: +BOSS.y.toFixed(2), rot: +BOSS.rot.toFixed(2) }, queue: KAI.queue.length, fx: fx.length, parts: parts.length, zoom: +cam.z.toFixed(2),
      ms: (() => { const a = [...drawMs.slice(0, Math.min(drawI, 240))].sort((x, y) => x - y); return a.length ? { avg: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), p95: +a[Math.floor(a.length * .95)].toFixed(2) } : null; })() }; },
    play: (name) => play(name, { dmg: 10, parts: split(10, hitsOf(name)) }),   // для видео и проверок
  };
}
