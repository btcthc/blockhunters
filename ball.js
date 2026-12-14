// Bitcoin Hunters — бой шариками v2 (14.12.2026, отзыв владельца 13.12: «драться, шарики двигать, а не на кнопки жать»).
// Основа управления — бой v11–v19 (03–05.12): поле шариков, игрок пальцем тянет шарик на соседний, ряд из 3+ = удар KAI.
// Сцена — из среза «один бой» (duel.js, 10.12): KAI против «Печатного Станка», 2 раунда по 60 с, приближения, замедления, REKT.
// Шарики: кулак = удар рукой, ботинок = удар ногой, щит = блок следующей атаки, молния = ₿-заряд (выстрел + шкала УЛЬТРА), сердце = жизнь.
// Серия движений = комбо (каждое следующее совпадение за 2 с продолжает цепочку: джеб → кросс → хук, пинок → колено → разворот),
// 4 в ряд — сильный удар с приближением, 5 — апперкот с замедлением. Полная шкала — на поле появляется ₿-шар УЛЬТРА: сдвинь его.
// Добивание: на поле большой ₿ — потяни его вверх, в Станка. Кнопок атаки нет. Надписей поверх боя нет (только между раундами).
// Кадры: KAI — атлас v26 media/px/kai-117 (+json), Станок — лист media/px/boss-brrr-160.png. Звук — sfx.js/music.js, реплики — media/duel/vo-*.mp3.
// ?demo=1 — KAI играет сам (видео для владельца), ?lang=en, ?seed=N.
import { sfx, core } from './sfx.js';
import { music } from './music.js';

const Q = new URLSearchParams(location.search);
const tg = window.Telegram?.WebApp;
const LANG = (Q.get('lang') || tg?.initDataUnsafe?.user?.language_code || navigator.language || 'en').startsWith('ru') ? 'ru' : 'en';
let DEMO = Q.get('demo') === '1';
const BOT = 'blockhuntersgame_bot', TGCH = LANG === 'ru' ? 'kai_chain_ru' : 'kai_blockchain';
const FULL = window.__FULL || 'v26.html';
let seed = +(Q.get('seed') || 0) || (Date.now() & 0xffff);
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xffffff) / 0x1000000; };
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const pick = (a) => a[(rnd() * a.length) | 0];

// ---------------- тексты ----------------
const TXT = {
  ru: { how1: 'Тяни монету пальцем на соседнюю — собери 3 в ряд, и KAI бьёт', leg: ['РУКА', 'НОГА', 'ЩИТ', 'ЗАРЯД', 'ЖИЗНЬ'], go: 'В БОЙ', full: 'Вся игра ›', share: 'Поделиться', save: 'Скачать клип',
    again: 'Реванш', boss: 'ПЕЧАТНЫЙ СТАНОК', bossTag: 'печатает деньги из воздуха', kaiTag: 'охотник за биткоином', bossShort: 'СТАНОК',
    round: (n) => (n === 3 ? 'РЕШАЮЩИЙ' : 'РАУНД ' + n), fight: 'ПОГНАЛИ!', time: 'ВРЕМЯ!', ko: 'K.O.', rWin: 'РАУНД ЗА KAI', rLose: 'РАУНД ЗА СТАНКОМ',
    finish: 'ДОБЕЙ!', ultra: 'УЛЬТРА', rekt: 'REKT', win: 'ПОБЕДА', lose: 'REKT… ТЕБЯ', snd: (on) => (on ? 'Звук: вкл' : 'Звук: выкл'),
    how: [['РУКА ×3', 'комбо'], ['НОГА ×3', 'комбо'], ['свайп ↑', 'прыжок'], ['свайп →', 'рывок'], ['БЛОК', 'держи'], ['шкала', 'УЛЬТРА']],
    swipe: 'свайп: ← → прыжок ↑ подсечка ↓',
    stats: (s) => [['Комбо', s.combos], ['Лучшая серия', s.best + ' уд.'], ['Парирования', s.parry], ['Время', s.time + ' с']],
    resW: 'Станок рассыпался на сатоши', resK: 'Станок остановлен', resL: 'Станок напечатал тебе проблем',
    shareTxt: 'Я разнёс Печатный Станок в BITCOIN HUNTERS 💥 Попробуй сам:', noClip: 'Клип не записался на этом телефоне — делимся ссылкой',
    clipOk: 'Клип 9:16 готов: лучший момент + добивание', saved: 'Клип сохранён' },
  en: { how1: 'Drag a coin onto its neighbour — line up 3 and KAI strikes', leg: ['PUNCH', 'KICK', 'SHIELD', 'CHARGE', 'LIFE'], go: 'FIGHT', full: 'Full game ›', share: 'Share', save: 'Save clip',
    again: 'Rematch', boss: 'MONEY PRINTER', bossTag: 'prints money out of thin air', kaiTag: 'bitcoin hunter', bossShort: 'PRINTER',
    round: (n) => (n === 3 ? 'FINAL ROUND' : 'ROUND ' + n), fight: "LET'S GO!", time: 'TIME!', ko: 'K.O.', rWin: 'KAI TAKES IT', rLose: 'PRINTER TAKES IT',
    finish: 'FINISH!', ultra: 'ULTRA', rekt: 'REKT', win: 'VICTORY', lose: 'YOU GOT REKT', snd: (on) => (on ? 'Sound: on' : 'Sound: off'),
    how: [['PUNCH ×3', 'combo'], ['KICK ×3', 'combo'], ['swipe ↑', 'jump'], ['swipe →', 'dash'], ['BLOCK', 'hold'], ['meter', 'ULTRA']],
    swipe: 'swipe: ← → jump ↑ sweep ↓',
    stats: (s) => [['Combos', s.combos], ['Best chain', s.best + ' hits'], ['Parries', s.parry], ['Time', s.time + ' s']],
    resW: 'The Printer crumbled into sats', resK: 'The Printer is shut down', resL: 'The Printer printed you some problems',
    shareTxt: 'I wrecked the Money Printer in BITCOIN HUNTERS 💥 Try it:', noClip: 'No clip on this phone — sharing the link',
    clipOk: '9:16 clip ready: best moment + finisher', saved: 'Clip saved' },
}[LANG];
const MEME = {
  ru: { c3: '×3 ПОДТВЕРЖДЕНИЯ', fork: 'ХАРД-ФОРК', pump: 'PUMP IT', reorg: 'РЕОРГ ЦЕПИ', sweep: 'ДАМП ПО НОГАМ', orb: '₿ ПРИЛЕТЕЛ', parry: 'ПАРИРОВАЛ ✓',
    guard: 'HODL-ЩИТ', gbreak: 'ЩИТ ЛИКВИДИРОВАН', air: 'ВОЗДУШНЫЙ ДРОП', ultra: 'NUMBER GO UP',
    boss: ['-50% ЛИКВИДНОСТЬ', 'ПЕЧАТЬ ОСТАНОВЛЕНА', 'BRRR… БРР?', 'ГДЕ МОЙ БЕЙЛАУТ?', 'ИНФЛЯЦИЯ -2%', 'ЧЕРНИЛА КОНЧИЛИСЬ'],
    kai: ['-10% ПОРТФЕЛЬ', 'КУПИЛ НА ХАЯХ', 'ОЙ, ПАПЕР ХЕНДС', 'НЕ ФИНСОВЕТ'],
    atk: { bills: 'КУПЮРНЫЙ ЗАЛП', stomp: 'ИНФЛЯЦИЯ!', chomp: 'КУСЬ QE', qe: 'QE-РЕЖИМ' }, gg: 'GG NO RE', skill: 'СКИЛЛ ИШЬЮ', taunt: 'НАПЕЧАТАЮ ЕЩЁ!' },
  en: { c3: '3 CONFIRMATIONS', fork: 'HARD FORK', pump: 'PUMP IT', reorg: 'CHAIN REORG', sweep: 'LEG DUMP', orb: '₿ INCOMING', parry: 'PARRY ✓',
    guard: 'HODL SHIELD', gbreak: 'SHIELD LIQUIDATED', air: 'AIRDROP', ultra: 'NUMBER GO UP',
    boss: ['-50% LIQUIDITY', 'PRINTER JAMMED', 'BRRR… BRR?', 'WHERE IS MY BAILOUT?', 'INFLATION -2%', 'OUT OF INK'],
    kai: ['-10% PORTFOLIO', 'BOUGHT THE TOP', 'OOPS, PAPER HANDS', 'NOT FINANCIAL ADVICE'],
    atk: { bills: 'CASH VOLLEY', stomp: 'INFLATION!', chomp: 'QE CHOMP', qe: 'QE MODE' }, gg: 'GG NO RE', skill: 'SKILL ISSUE', taunt: 'PRINTING MORE!' },
}[LANG];

// ---------------- звук: реплики KAI и отвод звука в клип ----------------
// всё, что идёт на выход AudioContext, дублируем в MediaStreamDestination — клип «Поделиться» и видео пишутся со звуком
const _con = AudioNode.prototype.connect;
AudioNode.prototype.connect = function (dst, ...a) {
  const r = _con.call(this, dst, ...a);
  if (dst instanceof AudioDestinationNode && this.context.createMediaStreamDestination) {
    const c = this.context; if (!c.__tap) c.__tap = c.createMediaStreamDestination(); _con.call(this, c.__tap);
  }
  return r;
};
const VO = {}; let voT = 0;
async function voLoad() {
  for (const id of ['go', 'r2', 'c3', 'fork', 'pump', 'ultra', 'parry', 'hurt', 'skill', 'rekt', 'gg', 'lose']) {
    try { VO[id] = await (await fetch(`media/duel/vo-${id}.mp3`)).arrayBuffer(); } catch {}
  }
}
function say(id, force) {
  const ac = core.ac; if (!ac || !sfx.on || !VO[id]) return;
  const now = performance.now(); if (!force && now - voT < 1600) return; voT = now;
  const b = VO[id];
  const play = (buf) => { const s = ac.createBufferSource(); s.buffer = buf; const g = ac.createGain(); g.gain.value = 1.15; s.connect(g); g.connect(ac.destination); s.start(); core.duck(Math.round(buf.duration * 1000), 0.5); };
  if (b instanceof AudioBuffer) play(b); else ac.decodeAudioData(b.slice(0)).then((buf) => { VO[id] = buf; play(buf); }).catch(() => {});
}
const haptic = (k) => { try { tg?.HapticFeedback?.impactOccurred(k); } catch {} };

// ---------------- картинки ----------------
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const KA = { by: {}, img: null };
const BS = { img: null, fw: 176, n: 6 };
function silhouette(im, col) {
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d');
  q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, c.width, c.height); return c;
}
async function loadArt() {
  const [m, ki, bi] = await Promise.all([fetch('media/px/kai-117.json?v=26').then((r) => r.json()), img('media/px/kai-117.png?v=26'), img('media/px/boss-brrr-160.png?v=26')]);
  for (const f of m.f) KA.by[f[0]] = f; KA.img = ki; KA.white = silhouette(ki, '#fff'); KA.red = silhouette(ki, '#ff2850'); KA.gold = silhouette(ki, '#ffe39a');
  BS.img = bi; BS.white = silhouette(bi, '#fff'); BS.red = silhouette(bi, '#ff2850'); BS.cyan = silhouette(bi, '#3ff6ff');
}

// ---------------- сцена ----------------
const cv = $('cv'), g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, Z0 = 1;
function resize() {
  if (typeof bdResize === 'function') { DPR = Math.min(2, window.devicePixelRatio || 1); bdResize(); }
  const r = $('stage').getBoundingClientRect(); DPR = Math.min(2, window.devicePixelRatio || 1);   // пиксель-арт: плотности 2 хватает, на 3 — лишняя работа
  W = r.width; H = r.height; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  Z0 = Math.min(H / 300, W / 340);   // v2: видно ~340 пикселей арта по ширине — Станок целиком в кадре, бойцам не тесно
}
addEventListener('resize', () => { resize(); });

// фон «Неон-город»: слои в пикселях арта, параллакс
const BG = {};
function buildBg() {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.imageSmoothingEnabled = false; return [c, q]; };
  const R = () => rnd();
  // небо и ₿-солнце (полосатое, synthwave) — дальний слой
  const [s, q] = mk(520, 340);
  const sky = ['#0d0a14', '#120d22', '#1b1530', '#241a3e', '#2e2650', '#3a2a5e', '#4a2f6a', '#5a3070'];
  for (let i = 0; i < sky.length; i++) { q.fillStyle = sky[i]; q.fillRect(0, i * 34, 520, 340 - i * 34); }
  for (let i = 0; i < 70; i++) { q.fillStyle = R() < .2 ? '#ffe39a' : R() < .5 ? '#7a6fb8' : '#c8ccda'; q.fillRect((R() * 520) | 0, (R() * 190) | 0, 1, 1); }
  const cx = 260, cy = 178, rr = 62;
  for (let y = -rr; y < 0; y++) {
    const w = Math.round(Math.sqrt(rr * rr - y * y)); const band = y > -24 && ((y + 40) % 7 < 2 + ((y + 24) / -8 | 0) * 0);
    if (y > -28 && (Math.abs(y) % 6) < (y > -12 ? 3 : 2)) continue;
    q.fillStyle = y < -46 ? '#ffe39a' : y < -30 ? '#ffb547' : y < -16 ? '#f7931a' : '#ff3bd4'; q.fillRect(cx - w, cy + y, w * 2, 1); void band;
  }
  q.fillStyle = '#0d0a14'; q.font = '32px Px'; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.globalAlpha = .55; q.fillText('₿', cx, cy - 18); q.globalAlpha = 1;
  // дальние башни
  for (let x = -10; x < 530;) {
    const w = 18 + (R() * 34) | 0, h = 60 + (R() * 120) | 0; q.fillStyle = '#16112a'; q.fillRect(x, 340 - h, w, h);
    for (let wy = 340 - h + 6; wy < 330; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (R() < .28) { q.fillStyle = R() < .5 ? '#2e2650' : R() < .5 ? '#4a3f78' : '#7a6fb8'; q.fillRect(wx, wy, 2, 2); }
    x += w + ((R() * 6) | 0);
  }
  BG.far = s;
  // средние дома с вывесками
  const [m, p] = mk(760, 300);
  const signs = [['HODL', '#ff3bd4'], ['SATS', '#3ff6ff'], ['₿', '#f7931a'], ['WAGMI', '#3cff8a'], ['NGMI', '#ff2850'], ['GM', '#ffe39a'], ['21M', '#f7931a'], ['ORDI', '#3ff6ff']];
  let si = 0;
  for (let x = 0; x < 760;) {
    const w = 46 + (R() * 50) | 0, h = 110 + (R() * 150) | 0, top = 300 - h;
    p.fillStyle = '#1b1530'; p.fillRect(x, top, w, h); p.fillStyle = '#2e2650'; p.fillRect(x, top, w, 2); p.fillRect(x, top, 2, h);
    if (R() < .5) { p.fillStyle = '#2e2650'; p.fillRect(x + (w >> 1), top - 14, 2, 14); p.fillStyle = '#ff2850'; p.fillRect(x + (w >> 1), top - 15, 2, 2); }
    for (let wy = top + 8; wy < 290; wy += 9) for (let wx = x + 6; wx < x + w - 6; wx += 8) {
      const r = R(); p.fillStyle = r < .06 ? '#b8a060' : r < .1 ? '#2a8a9a' : r < .13 ? '#a0308a' : '#241a3e'; p.fillRect(wx, wy, 4, 5);
    }
    if (R() < .8) {
      const [t, c] = signs[si++ % signs.length]; p.font = '16px Px'; const tw = Math.ceil(p.measureText(t).width) + 8, sy = top + 14 + ((R() * 30) | 0);
      const sx = x + Math.max(2, ((w - tw) / 2) | 0);
      p.fillStyle = '#0d0a14'; p.fillRect(sx, sy, tw, 18); p.strokeStyle = c; p.lineWidth = 2; p.strokeRect(sx + 1, sy + 1, tw - 2, 16);
      p.fillStyle = c; p.textAlign = 'left'; p.fillText(t, sx + 4, sy + 14);
    }
    x += w + 6 + ((R() * 14) | 0);
  }
  BG.mid = m;
  // пол: мокрый асфальт, неоновая сетка
  const [f, r] = mk(900, 90);
  r.fillStyle = '#120d22'; r.fillRect(0, 0, 900, 90);
  for (let y = 0; y < 90; y += 1) { if ((y * y) % 37 < 3) { r.fillStyle = '#241a3e'; r.fillRect(0, y, 900, 1); } }
  r.fillStyle = '#ff3bd4'; r.fillRect(0, 0, 900, 2); r.fillStyle = '#3ff6ff'; r.fillRect(0, 2, 900, 1);
  for (let i = 0; i < 46; i++) { const x0 = i * 20; r.fillStyle = '#3a2a5e'; for (let y = 4; y < 90; y += 2) r.fillRect(Math.round(x0 + (x0 - 450) * y / 40), y, 1, 2); }
  for (const y of [8, 18, 32, 52, 78]) { r.fillStyle = '#3a2a5e'; r.fillRect(0, y, 900, 1); }
  for (let i = 0; i < 26; i++) { r.fillStyle = pick(['#ff3bd4', '#3ff6ff', '#f7931a']); r.globalAlpha = .35; r.fillRect((R() * 900) | 0, 10 + ((R() * 70) | 0), 6 + ((R() * 14) | 0), 1); }
  r.globalAlpha = 1; BG.floor = f;
}

// ---------------- состояние боя ----------------
const ROUND_T = 60, CD = 98;            // длина раунда (с), дистанция вплотную (центр KAI — центр Станка)
const XMIN = -250, XMAX = 250;
const HPMAX = 1000; let BHP = DEMO ? 700 : 1400;
const ST = { phase: 'menu', round: 1, wins: [0, 0], t: ROUND_T, pt: 0, stats: { combos: 0, best: 0, parry: 0, time: 0, chain: 0 }, t0: 0 };
const kai = {}, boss = {};
let shots = [], fx = [], nums = [], coins = [], waves = [], rain = [];
let hitstop = 0, tscale = 1, tsTarget = 1, slowT = 0, shake = 0, zoomK = 0, flashA = 0, dark = 0, camX = 0, camZ = 1, camFocus = null, camY = 0;
let speedLines = 0;

function resetFighters() {
  Object.assign(kai, { x: -78, y: 0, vy: 0, vx: 0, st: 'idle', anim: null, ai: 0, at: 0, fr: 'idle0', hp: HPMAX, show: HPMAX, meter: kai.meter || 0, chain: '', chainT: 0, queue: null,
    block: false, blockT: 0, hurtT: 0, inv: 0, flash: 0, flashC: 'white', air: false, cdS: 0, mv: null, hitDone: false, idleT: 0, lastHit: 0, q: [], shield: 0, shieldT: 0, healT: 0 });
  Object.assign(boss, { x: 82, y: 0, vy: 0, vx: 0, st: 'idle', t: 0, fr: 0, hp: BHP, show: BHP, flash: 0, flashC: 'white', stun: 0, sx: 1, sy: 1, rot: 0, guard: 0,
    atk: null, think: 2.0, qe: false, tele: 0, air: false, dizzy: 0, gone: false, juggle: 0, hits: 0 });
}

// ---------------- приёмы KAI ----------------
// seq: [кадр, мс, событие]; reach — сверх дистанции вплотную; dmg — из 1000
const MV = {
  jab:   { seq: [['jabW', 50], ['jab', 85, 'hit'], ['idle~jab', 70]], dmg: 40, reach: 26, kb: 8, h: -78, snd: 'jab', stun: 300 },
  cross: { seq: [['crossW', 55], ['cross', 90, 'hit'], ['idle~cross', 80]], dmg: 50, reach: 30, kb: 12, h: -74, snd: 'cross', stun: 320 },
  kick:  { seq: [['kickW', 75], ['kick', 100, 'hit'], ['idle~kick', 90]], dmg: 55, reach: 40, kb: 14, h: -58, snd: 'kick', stun: 320 },
  knee:  { seq: [['grab', 55], ['knee', 100, 'hit'], ['idle~knee', 80]], dmg: 50, reach: 22, kb: 10, h: -50, snd: 'kick', stun: 340 },
  hook:  { seq: [['hookW', 85], ['hook', 100, 'hit'], ['hookE', 150], ['idle~hookE', 80]], dmg: 105, reach: 32, kb: 46, h: -80, fin: 'c3', vo: 'c3', snd: 'hook', stun: 560, big: 1 },
  round: { seq: [['kickW', 55], ['spinM', 65], ['round', 115, 'hit'], ['idle~round', 120]], dmg: 115, reach: 44, kb: 52, h: -70, fin: 'fork', vo: 'fork', snd: 'spin', stun: 600, big: 1 },
  upper: { seq: [['upW', 85], ['upper', 115, 'hit'], ['idle~upper', 150]], dmg: 95, reach: 30, kb: 20, h: -92, fin: 'pump', vo: 'pump', snd: 'upper', stun: 900, launch: 1, big: 1 },
  throw: { seq: [['grab', 80], ['knee', 90, 'hit'], ['throw', 120, 'hit'], ['throwE', 150], ['idle~throwE', 80]], dmg: 60, reach: 24, kb: 60, h: -56, fin: 'reorg', vo: 'c3', snd: 'throw', stun: 650, big: 1 },
  sweep: { seq: [['crouch', 60], ['run~sweep', 45], ['sweep', 130, 'hit'], ['idle~sweep', 120]], dmg: 65, reach: 46, kb: 18, h: -18, fin: 'sweep', snd: 'sweep', stun: 700, low: 1, big: 1 },
  flyK:  { seq: [['tuck', 70], ['flyK', 230, 'hit']], dmg: 80, reach: 40, kb: 28, h: -96, fin: 'air', snd: 'fly', stun: 450, air: 1, big: 1 },
  slam:  { seq: [['slamUp', 80], ['slam', 220, 'hit']], dmg: 85, reach: 34, kb: 24, h: -100, fin: 'air', snd: 'slam', stun: 480, air: 1, big: 1 },
  spec:  { seq: [['chargeW', 140], ['charge', 110, 'orb'], ['idle~charge', 120]] },
};
// цепочки из 3 нажатий: третий — добивающий
const CHAIN = { P: 'jab', PP: 'cross', PPP: 'hook', K: 'kick', KK: 'knee', KKK: 'round', PPK: 'upper', KKP: 'throw', PK: 'kick', KP: 'cross', PKP: 'hook', KPK: 'round', PKK: 'round', KPP: 'upper' };

function startMove(name) {
  const mv = MV[name]; kai.mv = name; kai.anim = mv.seq; kai.ai = 0; kai.at = 0; kai.st = 'atk'; kai.hitDone = false; kai.queue = null;
  kai.fr = mv.seq[0][0];
  // подходим сами: удар не уходит в воздух, если Станок чуть дальше
  const gap = boss.x - kai.x - CD;
  if (!mv.air && mv.reach) {
    const need = gap - mv.reach + 8;
    kai.step = need > 0 ? Math.min(need, 120) : 0;
    kai.stepT = Math.max(1, mv.seq[0][1] + (mv.seq[1] ? mv.seq[1][1] * .5 : 0));
    if (need > 60) { kai.anim = [['run', 90], ...mv.seq]; kai.stepT += 90; kai.fr = 'run'; }
  } else kai.step = 0;
  if (mv.fin) sfx.whoosh(true); else if (name !== 'spec') sfx.whoosh(false);
}
// v2: удары приходят с поля шариков. Совпадение → приём в очередь KAI; серия совпадений (каскад или новые движения за 2 с) — комбо.
const SERIES_T = 2.0;
function onMatch(type, len, cascade) {
  if (ST.phase !== 'fight') return;
  ST.series = (ST.seriesT > 0 ? ST.series : 0) + 1; ST.seriesT = SERIES_T;
  const n = ST.series, big = len >= 4 || cascade >= 3;
  const k = 1 + Math.min(.6, (n - 1) * .08) + (len - 3) * .35;     // длинная серия и длинный ряд — сильнее
  if (type === 'P' || type === 'K') {
    let name;
    if (len >= 5) name = type === 'P' ? 'upper' : 'round';
    else if (len === 4) name = type === 'P' ? 'hook' : 'round';
    else {
      kai.chain = (ST.seriesT > 0 && kai.chain.length < 3 ? kai.chain : '') + type; if (n === 1) kai.chain = type;
      name = CHAIN[kai.chain] || (type === 'P' ? 'jab' : 'kick'); if (kai.chain.length >= 3) kai.chain = '';
    }
    pushMove({ name, k, slow: len >= 5 || cascade >= 4 });
  } else if (type === 'E') {
    kai.meter = Math.min(100, kai.meter + 14 + (len - 3) * 10); pushMove({ name: 'spec', k: 1 + (len - 3) * .5 }); sfx.charge();
  } else if (type === 'G') {
    kai.shield = Math.min(3, kai.shield + (len >= 4 ? 2 : 1)); kai.shieldT = performance.now(); sfx.shield(); kai.flash = .12; kai.flashC = 'white';
    burst(kai.x + 30, -70, 8, false, '#3ff6ff');
  } else if (type === 'H') {
    const add = 40 + (len - 3) * 40; kai.hp = Math.min(HPMAX, kai.hp + add); kai.healT = .8; sfx.heal();
    for (let i = 0; i < 10; i++) fx.push({ k: 'spark', x: kai.x + (rnd() - .5) * 40, y: -40 - rnd() * 60, vx: (rnd() - .5) * 30, vy: -120 - rnd() * 80, t: 0, life: .5, s: 2, c: pick(['#3cff8a', '#9dffc4']) });
  }
  if (cascade >= 2) { zoomK = Math.max(zoomK, .04 * cascade); }
  if (n >= 3) clip.mark(1);
  if (n === 3) say('c3'); else if (n === 5) say('pump'); else if (n === 7) say('fork');
  ST.stats.best = Math.max(ST.stats.best, n); if (n >= 3 && n > (ST.lastComboN || 0)) {}
  if (big) haptic('medium'); else haptic('light');
}
function pushMove(m) {
  if (kai.q.length >= 5) kai.q.shift();
  kai.q.push(m);
}
function nextMove() {
  if (!kai.q.length || ST.phase !== 'fight') return false;
  const busy = kai.st === 'hurt' || kai.st === 'down' || kai.st === 'ultra' || kai.st === 'ko' || kai.st === 'dash' || kai.air;
  if (busy) return false;
  const m = kai.q.shift(); kai.curK = m.k; kai.curSlow = m.slow; startMove(m.name); kai.chainEnd = !!MV[m.name].fin; return true;
}
function setBlock() {}

// ---------------- эффекты ----------------
function burst(x, y, n, big, col) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, v = (big ? 160 : 100) + rnd() * (big ? 260 : 160);
    fx.push({ k: 'spark', x, y, vx: Math.cos(a) * v - 40, vy: Math.sin(a) * v - 40, t: 0, life: .22 + rnd() * .25, s: rnd() < .3 ? 3 : 2, c: col || pick(['#fff', '#ffe39a', '#ffb547', '#f7931a']) });
  }
  fx.push({ k: 'star', x, y, t: 0, life: big ? .16 : .11, r: big ? 34 : 22, c: col || '#fff' });
  fx.push({ k: 'ring', x, y, t: 0, life: big ? .3 : .2, r: big ? 40 : 24, c: big ? '#ffe39a' : '#fff' });
}
function cash(x, y, n) {   // из Станка летят купюры и сатоши
  for (let i = 0; i < n; i++) {
    const bill = rnd() < .55;
    coins.push({ k: bill ? 'bill' : 'sat', x: x + (rnd() - .5) * 30, y: y + (rnd() - .5) * 30, vx: 40 + rnd() * 160, vy: -120 - rnd() * 220, t: 0, life: 1.4 + rnd(), rot: rnd() * 6, vr: (rnd() - .5) * 14 });
  }
}
// v2: никаких надписей поверх боя — цифры урона и мем-подписи выключены (удар видно по искрам, тряске и полосам жизни)
function num() {}
function memeMsg() {}
function bigMsg(t, sub, cls) { $('big').classList.toggle('low', cls === 'rekt'); $('big').innerHTML = t ? `<span class="t ${cls || ''}">${t}</span>${sub ? `<span class="s">${sub}</span>` : ''}` : ''; }
function doShake(a) { shake = Math.max(shake, a); }
function doFlash(a) { flashA = Math.max(flashA, a); }

// ---------------- попадания ----------------
function kaiHits(mv, ex) {
  const gap = boss.x - kai.x - CD;
  if (boss.gone || boss.st === 'ko') return false;
  if (gap > (mv.reach || 30) + 14) return false;
  if (boss.y < -40 && mv.low) return false;
  let dmg = mv.dmg * (ex?.k || 1);
  const hx = boss.x - 62, hy = Math.min(-20, mv.h + boss.y * .6);
  // HODL-щит: обычные удары почти не проходят, добивающий третий удар и спец ломают щит
  if (boss.guard > 0 && !mv.fin && !ex?.orb && !ex?.ultra) {
    dmg = Math.round(dmg * .15); boss.flash = .08; boss.flashC = 'cyan';
    burst(hx + 6, hy, 6, false, '#3ff6ff'); sfx.block(); hitstop = Math.max(hitstop, .05); doShake(2);
    kai.x -= 10; applyDmgBoss(dmg, hx, hy, false); return true;
  }
  if (boss.guard > 0) { boss.guard = 0; memeMsg(MEME.gbreak, 'k'); }
  const big = !!(mv.big || ex?.big);
  applyDmgBoss(dmg, hx, hy, big);
  burst(hx, hy, big ? 22 : 10, big);
  if (big) cash(hx + 10, hy, ex?.ultra ? 3 : 5);
  hitstop = Math.max(hitstop, big ? .105 : .065);
  doShake(big ? 9 : 4); zoomK = Math.max(zoomK, big ? .16 : .05); if (big) doFlash(.22);
  sfx.move(mv.snd || 'jab', { big });
  haptic(big ? 'heavy' : 'medium');
  boss.flash = .07; boss.flashC = 'white';
  // v2: на замахе Станок держит удар (сбить замах может только сильный удар: 4+ в ряд, третий в цепочке, заряд, УЛЬТРА)
  if (boss.hp > 0 && boss.atk && !big && !mv.fin && !ex?.ultra && !ex?.orb) { boss.sx = .95; }
  else if (boss.hp > 0 && boss.armor > 0 && boss.atk && !mv.fin && !ex?.ultra) { boss.sx = .95; }
  else if (boss.hp > 0) {
    boss.atk = null; boss.tele = 0;
    boss.st = 'hurt'; boss.stun = (mv.stun || 300) / 1000; boss.sx = .9; boss.sy = 1.08;
    if (mv.launch || (boss.y < -10 && mv.air !== 1)) { boss.vy = -360; boss.air = true; boss.juggle++; }
    else if (boss.air) { boss.vy = Math.min(boss.vy, -120); }
    boss.vx = (mv.kb || 10) * 9;
  }
  kai.meter = Math.min(100, kai.meter + (big ? 6 : 3));
  kai.lastHit = performance.now(); boss.hits++;
  ST.stats.chain++; ST.stats.best = Math.max(ST.stats.best, ST.stats.chain);
  if (mv.fin) {
    ST.stats.combos++; memeMsg(MEME[mv.fin], 'k'); if (mv.vo) say(mv.vo);
    setTimeout(() => { if (ST.phase === 'fight' && rnd() < .55) memeMsg(pick(MEME.boss), 'b'); }, 650);
  }
  if (mv.low) { boss.st = 'down'; boss.stun = .8; boss.rot = .2; }
  // прорыв: после 7 ударов подряд Станок вырывается из оглушения (броня) и кусает в ответ — бесконечного комбо нет
  if (boss.hits >= 7 && !ex?.ultra && boss.hp > 0 && ST.phase === 'fight' && !boss.air) {
    boss.hits = 0; boss.armor = 1.3; boss.stun = 0; boss.vx = 0; boss.rot = 0; boss.flash = .15; boss.flashC = 'cyan';
    setTimeout(() => { if (ST.phase === 'fight' && boss.hp > 0 && !boss.air) { bossStart(rnd() < .6 ? 'chomp' : 'stomp'); boss.armor = 1.3; memeMsg(MEME.taunt, 'b'); } }, 160);
  }
  return true;
}
function applyDmgBoss(d, x, y, big) {
  const was = boss.hp; boss.hp = Math.max(0, boss.hp - d);
  num(x - 10 + (rnd() - .5) * 16, y - 18, '-' + Math.round(d), big);
  clip.mark(big ? 2 : 1);
  if (was > 0 && boss.hp <= 0) roundKO('boss');
  else if (!boss.qe && boss.hp < BHP * .5 && (ST.round >= 2 || rnd() < .5)) { boss.qe = true; boss.think = Math.min(boss.think, .6); boss.qeNext = true; }
}
function hurtKai(dmg, kind, x) {
  if (kai.inv > 0 || kai.st === 'ultra' || kai.st === 'ko' || ST.phase !== 'fight') return;
  const now = performance.now(), hx = kai.x + 14, hy = kind === 'low' ? -20 : -76;
  // v2: щит с поля (шарики-щиты) гасит удар целиком; щит, собранный прямо перед ударом (≤0,7 с), — парирование
  if (kai.shield > 0) {
    kai.shield--;
    if (now - kai.shieldT < 700) {
      ST.stats.parry++; say('parry'); sfx.block(); burst(hx + 10, hy, 12, true, '#3ff6ff');
      hitstop = .12; doShake(5); kai.meter = Math.min(100, kai.meter + 15); boss.st = 'hurt'; boss.stun = .7; boss.atk = null; boss.tele = 0; boss.flash = .12; boss.flashC = 'cyan';
      kai.shieldT = 0; kai.blockFx = .35; return 'parry';
    }
    sfx.block(); burst(hx + 8, hy, 8, false, '#3ff6ff'); kai.blockFx = .35;
    kai.x -= 10; hitstop = .05; doShake(2); kai.meter = Math.min(100, kai.meter + 8);
    return 'block';
  }
  kai.hp = Math.max(0, kai.hp - dmg); kai.flash = .14; kai.flashC = 'red';
  sfx.bossHit(false); burst(hx, hy, 12, true, pick(['#ff2850', '#ffb547'])); num(hx, hy - 20, '-' + dmg, true, '#ff6b81');
  hitstop = .09; doShake(8); doFlash(.12); haptic('heavy');
  kai.st = 'hurt'; kai.hurtT = .34; kai.anim = null; kai.fr = 'hurt'; kai.vx = -260; kai.inv = .55; kai.chain = ''; ST.series = 0; ST.seriesT = 0;
  if (kai.air) { kai.vy = Math.min(kai.vy, -150); }
  kai.meter = Math.min(100, kai.meter + 6); ST.stats.chain = 0;
  if (rnd() < .4) memeMsg(pick(MEME.kai), 'h'); else if (rnd() < .3) say('hurt');
  clip.mark(1);
  if (kai.hp <= 0) roundKO('kai');
  return 'hit';
}

// ---------------- Станок: атаки ----------------
// у каждой атаки замах с красной обводкой (видно, что сейчас будет) — успеть блок, прыжок или парирование
const BATK = {
  chomp: { tele: .8, act: .14, rec: .45 },     // v2: замах дольше — успеть собрать щит или сбить сильным ударом
  bills: { tele: .75, act: .55, rec: .5 },
  stomp: { tele: .85, act: .35, rec: .55 },
  qe:    { tele: 1.0, act: 1.3, rec: .7 },
};
function bossThink(dt) {
  const gap = boss.x - kai.x - CD;
  const r2 = ST.round >= 2, agg = r2 ? .92 : .8;
  boss.think -= dt;
  // ходьба к KAI / держит дистанцию
  const want = r2 ? 14 : 24;
  if (gap > want + 50) boss.vx = -(r2 ? 70 : 55); else if (gap < 0) boss.vx = 30; else boss.vx = 0;
  if (boss.think > 0) return;
  boss.think = (r2 ? 1.7 : 2.3) + rnd() * (r2 ? 1.0 : 1.2);   // v2: атаки реже — игроку нужно время собрать ряд или щит
  if (boss.qeNext) { boss.qeNext = false; return bossStart('qe'); }
  if (rnd() > agg) return;
  const c = rnd();
  if (gap < 34) bossStart(c < .6 ? 'chomp' : c < .82 ? 'stomp' : 'bills');
  else if (gap < 120) bossStart(c < .42 ? 'bills' : c < .74 ? 'stomp' : 'chomp');
  else bossStart(c < .6 ? 'bills' : 'stomp');
}
function bossStart(k) {
  boss.atk = { k, t: 0, ph: 'tele', n: 0 }; boss.st = 'atk'; boss.hits = 0; boss.tele = 1; boss.guard = 0;
  sfx.bossAtk(k === 'bills' || k === 'qe' ? 'shoot' : k === 'stomp' ? 'jump' : 'lunge', 'brrr');
  if (k === 'qe') { memeMsg(MEME.atk.qe, 'h'); doShake(4); }
  else if (rnd() < .45) memeMsg(MEME.atk[k], 'b');
}
function bossAtkTick(dt) {
  const A = boss.atk, D = BATK[A.k]; A.t += dt;
  if (A.ph === 'tele') {
    boss.fr = 4; boss.sx = 1 + Math.sin(A.t * 40) * .02; boss.x += Math.sin(A.t * 60) * .3;
    if (A.k === 'stomp') boss.sy = 1 - A.t * .25;
    if (A.t >= D.tele) { A.ph = 'act'; A.t = 0; boss.tele = 0; boss.sy = 1;
      if (A.k === 'chomp') { boss.vx = -520; sfx.bossImpact('claw'); }
      if (A.k === 'stomp') { boss.vy = -300; boss.air = true; }
    }
    return;
  }
  if (A.ph === 'act') {
    if (A.k === 'chomp') {
      boss.sx = 1.08; boss.sy = .94;
      if (!A.hit && boss.x - kai.x - CD < 26 && kai.y > -70) { A.hit = true; hurtKai(90, 'mid'); }
      if (A.t > .14) boss.vx = 0;
    }
    if (A.k === 'bills' || A.k === 'qe') {
      const every = A.k === 'qe' ? .11 : .17, max = A.k === 'qe' ? 9 : 3;
      if (A.n < max && A.t > A.n * every) {
        A.n++; const hy = A.k === 'qe' ? (A.n % 3 === 0 ? -20 : -74) : -74;
        shots.push({ k: 'bill', x: boss.x - 70, y: hy - 6 + (rnd() - .5) * 6, vx: -(A.k === 'qe' ? 280 : 240), t: 0, dmg: 38, low: hy > -40 });
        sfx.bossImpact('bill'); boss.sx = 1.06;
        if (A.k === 'qe' && A.n === max) waves.push({ x: boss.x - 70, vx: -300, t: 0, dmg: 70 });
      }
    }
    if (A.k === 'stomp' && A.landed) {}
    if (A.t >= D.act && (A.k !== 'stomp' || !boss.air)) { A.ph = 'rec'; A.t = 0; }
    return;
  }
  if (A.t >= D.rec) { boss.atk = null; boss.st = 'idle'; }
}

// ---------------- раунды ----------------
function startRound() {
  resetFighters(); ST.series = 0; ST.seriesT = 0; BD.hint = null; BD.drag = null; BD.sel = null; BD.rekt = null; shots = []; waves = []; coins = []; ST.t = ROUND_T; ST.phase = 'intro'; ST.pt = 0;
  tscale = tsTarget = 1; camFocus = null; dark = 0; boss.gone = false;
  updHud(true);
  bigMsg(TXT.round(ST.round), ST.round === 1 ? MEME.taunt : '');
  sfx.card(); music.start('fight', 'brrr'); music.tension(ST.round >= 2 ? .5 : .2);
  setTimeout(() => { if (ST.phase !== 'intro') return; bigMsg(TXT.fight); sfx.go(); say(ST.round === 1 ? 'go' : 'r2', true); }, 1150);
  setTimeout(() => { if (ST.phase !== 'intro') return; bigMsg(''); ST.phase = 'fight'; }, 1750);
}
function roundKO(who) {
  if (ST.phase !== 'fight') return;
  ST.phase = 'ko'; ST.pt = 0; ST.koWho = who;
  const kaiWins = who === 'boss' || (who === 'time' && kai.hp / HPMAX >= boss.hp / BHP);
  if (kaiWins) ST.wins[0]++; else ST.wins[1]++;
  const matchOver = ST.wins[0] >= 2 || ST.wins[1] >= 2;
  ST.matchOver = matchOver; ST.kaiWins = kaiWins;
  // замедление на последнем ударе + приближение камеры
  tscale = .12; tsTarget = .12; slowT = 1.1; camFocus = kaiWins ? boss : kai; doFlash(.5); doShake(12);
  sfx.zoom(true); music.duck(900);
  if (who === 'time') { bigMsg(TXT.time); tscale = tsTarget = 1; slowT = 0; }
  if (kaiWins) { boss.st = 'ko'; boss.atk = null; boss.tele = 0; boss.fr = 5; boss.vx = 180; boss.vy = -200; boss.air = true; }
  else { kai.st = 'ko'; kai.fr = 'hurt'; kai.vx = -200; kai.vy = -200; kai.air = true; }
  clip.mark(3);
  setTimeout(() => {
    sfx.zoom(false); tsTarget = 1; slowT = 0;
    if (kaiWins && matchOver) return finishPrompt();
    if (kaiWins) { sfx.ko(); bigMsg(TXT.ko, TXT.rWin); kai.st = 'win'; kai.anim = null; kai.fr = 'win'; say('skill'); memeMsg(MEME.skill, 'k'); }
    else { sfx.lose(); bigMsg(TXT.ko, TXT.rLose); }
    updHud();
    setTimeout(() => { if (matchOver) return endMatch(false); ST.round++; startRound(); }, 2300);
  }, who === 'time' ? 900 : 1100);
}
function finishPrompt() {
  ST.phase = 'finish'; ST.pt = 0; boss.dizzy = 1; boss.st = 'dizzy'; boss.x = Math.min(boss.x, kai.x + CD + 40); boss.y = 0; boss.air = false; boss.vx = 0; boss.vy = 0;
  kai.st = 'idle'; kai.anim = null; kai.air = false; kai.y = 0;
  bigMsg(TXT.finish); sfx.bossWarn(); music.tension(1);
  rektBall(); haptic('heavy');
  ST.finTimer = setTimeout(() => { if (ST.phase === 'finish') { bigMsg(TXT.ko, TXT.rWin); sfx.ko(); kai.fr = 'win'; kai.st = 'win'; boss.gone = false; ST.phase = 'done'; setTimeout(() => endMatch(true, false), 1800); } }, DEMO ? 3000 : 6500);
}

// ---------------- добивание REKT: Станок рассыпается на сатоши и уходит в блок ----------------
let rekt = null;
function rektGo() {
  if (ST.phase !== 'finish') return;
  clearTimeout(ST.finTimer); ST.phase = 'rekt'; ST.pt = 0; bigMsg(''); BD.rekt = null;
  // частицы из настоящих пикселей кадра Станка
  const c = document.createElement('canvas'); c.width = 176; c.height = 176; const q = c.getContext('2d', { willReadFrequently: true });
  q.drawImage(BS.img, 5 * 176, 0, 176, 176, 0, 0, 176, 176); const d = q.getImageData(0, 0, 176, 176).data;
  const parts = []; const bx = boss.x - 88, by = boss.y - 175;
  for (let y = 0; y < 176; y += 2) for (let x = 0; x < 176; x += 2) {
    const i = (y * 176 + x) * 4; if (d[i + 3] < 128) continue;
    parts.push({ x0: bx + x, y0: by + y, x: bx + x, y: by + y, c: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, del: .35 + (1 - y / 176) * .5 + rnd() * .35, t: 0, vx: 0, vy: 0, done: false, a: rnd() * 6 });
  }
  rekt = { t: 0, parts, sats: 0, conf: false, gx: clamp(boss.x - 30, camX - 40, camX + 40), gy: -228, fired: {} };
  boss.gone = true; camFocus = { x: boss.x - 20, y: -90 }; tsTarget = 1; tscale = 1;
  kai.st = 'rekt'; kai.anim = [['chargeW', 160], ['charge', 900], ['idle~charge', 200], ['win', 9999]]; kai.ai = 0; kai.at = 0; kai.fr = 'chargeW';
  sfx.super(); music.duck(2600); doFlash(.8); doShake(10); haptic('heavy'); dark = .55; speedLines = 1;
  clip.mark(5);
}
function rektTick(dt) {
  const R = rekt; R.t += dt;
  for (const p of R.parts) {
    if (p.done) continue; p.t += dt;
    if (p.t < p.del) { p.x = p.x0 + Math.sin(p.t * 50 + p.a) * (p.t > p.del - .25 ? 1.5 : .4); continue; }
    // засасывает в воронку над Станком, по спирали
    const dx = R.gx - p.x, dy = R.gy - p.y, dd = Math.hypot(dx, dy) || 1;
    p.vx += (dx / dd * 1400 + -dy / dd * 260) * dt; p.vy += (dy / dd * 1400 + dx / dd * 260) * dt;
    p.vx *= .97; p.vy *= .97; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.t - p.del > .25) p.c = p.t - p.del > .45 ? '#ffb547' : '#f7931a';
    if (dd < 16 || p.t - p.del > 1.1) { p.done = true; R.sats += 1; }
  }
  if (!R.fired.boom && R.t > .35) { R.fired.boom = 1; sfx.boom(); doShake(8); }
  if (!R.fired.v && R.t > .5) { R.fired.v = 1; say('rekt', true); }
  if (!R.fired.c && R.t > 2.0) { R.fired.c = 1; R.conf = true; sfx.vgold(); doFlash(.5); doShake(6); bigMsg('REKT', LANG === 'ru' ? 'блок подтверждён ✓' : 'block confirmed ✓', 'rekt'); speedLines = 0; }
  if (!R.fired.gg && R.t > 2.7) { R.fired.gg = 1; memeMsg(MEME.gg, 'k'); sfx.win(); say('gg', true); }
  if (!R.fired.end && R.t > 4.3) { R.fired.end = 1; ST.phase = 'done'; endMatch(true, true); }
}

// ---------------- УЛЬТРА ----------------
let ultra = null;
function ultraGo() {
  kai.meter = 0; kai.st = 'ultra'; kai.chain = ''; boss.atk = null; boss.tele = 0; boss.guard = 0; boss.st = 'hurt'; boss.stun = 9;
  ultra = { t: 0, i: 0 }; dark = .6; speedLines = 1; camFocus = { x: (kai.x + boss.x) / 2, y: -70 }; doFlash(.6); sfx.super(); say('ultra', true); memeMsg(MEME.ultra, 'k');
  kai.x = boss.x - CD - 14; haptic('heavy'); clip.mark(4);
}
const ULT = [['jab', .12], ['cross', .12], ['hook', .16], ['kick', .14], ['round', .2], ['upper', .2], ['slam', .3]];
function ultraTick(dt) {
  const U = ultra; U.t += dt;
  if (U.t < .45) { kai.fr = U.t < .25 ? 'chargeW' : 'charge'; return; }
  let tt = .45; for (let i = 0; i < ULT.length; i++) {
    const [m, d] = ULT[i];
    if (U.t >= tt && U.i === i) {
      U.i++; const mv = MV[m]; kai.fr = mv.seq.find((s) => s[2] === 'hit')[0];
      kai.x = boss.x - CD - 12;
      kaiHits({ ...mv, fin: null, vo: null, stun: 9000 }, { k: .55, big: i >= 4, ultra: 1 });
      if (i === ULT.length - 1) { sfx.boom(); doShake(16); doFlash(.7); zoomK = .3; }
    }
    tt += d;
  }
  if (U.t > tt + .35 || ST.phase !== 'fight') {
    ultra = null; dark = 0; speedLines = 0; camFocus = null; kai.st = 'idle'; kai.anim = null; kai.fr = 'idle0';
    if (boss.hp > 0) { boss.st = 'hurt'; boss.stun = .5; }
  }
}

// ---------------- обновление ----------------
function animTick(dt) {
  if (!kai.anim) return;
  kai.at += dt * 1000;
  while (kai.anim && kai.at >= kai.anim[kai.ai][1]) {
    kai.at -= kai.anim[kai.ai][1]; kai.ai++;
    if (kai.ai >= kai.anim.length) { kai.anim = null; break; }
    const s = kai.anim[kai.ai]; kai.fr = s[0];
    if (s[2] === 'hit' && kai.st === 'atk') {
      const mv = MV[kai.mv]; const ok = kaiHits(mv, { k: (kai.curK || 1) * (kai.mv === 'throw' && kai.ai === 1 ? .5 : 1), big: kai.curK >= 1.3 });
      if (ok && kai.curSlow) { tscale = .25; tsTarget = .25; slowT = .45; zoomK = Math.max(zoomK, .22); speedLines = .5; setTimeout(() => { if (speedLines === .5) speedLines = 0; }, 500); kai.curSlow = false; }
      if (!ok && !mv.air) { kai.whiff = .2; }
      if (kai.mv === 'throw' && kai.ai > 1) {}
      kai.hitDone = true;
      if (kai.chainEnd && mv.fin) { kai.chain = ''; ST.stats.chain = ok ? ST.stats.chain : 0; }
    }
    if (s[2] === 'orb') { shots.push({ k: 'orb', x: kai.x + 34, y: -74, vx: 330, t: 0, dmg: Math.round(70 * (kai.curK || 1)) }); sfx.blast(); doShake(3); memeMsg(MEME.orb, 'k'); }
  }
}
function update(dt) {
  ST.pt += dt;
  // KAI
  kai.chainT -= dt; kai.cdS = Math.max(0, kai.cdS - dt); kai.inv = Math.max(0, kai.inv - dt); kai.flash = Math.max(0, kai.flash - dt);
  if (kai.st === 'ultra' && ultra) ultraTick(dt);
  else if (kai.st === 'atk' || kai.st === 'rekt') {
    if (kai.step > 0 && kai.st === 'atk') { const s = Math.min(kai.step, kai.step * dt * 1000 / Math.max(1, kai.stepT - kai.at) || 0, 900 * dt); kai.x += s; kai.step -= s; }
    animTick(dt);
    // отмена в следующий удар комбо сразу после попадания — серия идёт быстро
    if (kai.st === 'atk' && kai.q.length && kai.hitDone && kai.anim && kai.ai >= kai.anim.length - 1) { kai.st = 'idle'; nextMove(); }
    if (!kai.anim && kai.st === 'atk') { kai.st = kai.air ? 'air' : 'idle'; nextMove(); }
  } else if (kai.st === 'hurt') { kai.hurtT -= dt; kai.vx *= Math.pow(.002, dt); if (kai.hurtT <= 0 && !kai.air) { kai.st = 'idle'; kai.fr = 'idle0'; } }
  else if (kai.st === 'dash') { kai.dashT -= dt; kai.vx *= Math.pow(.02, dt); if (kai.dashT <= 0) { kai.st = 'idle'; kai.vx = 0; kai.fr = 'idle0'; } }
  if (kai.st !== 'hurt' && kai.st !== 'dash' && kai.st !== 'ko' && !kai.air) kai.vx = 0;
  kai.x += kai.vx * dt;
  if (kai.air) {
    kai.vy += 1150 * dt; kai.y += kai.vy * dt;
    if (kai.st === 'air') kai.fr = kai.vy < -150 ? 'tuck' : kai.vy < 120 ? 'idle~flyK' : 'tuck';
    if (kai.y >= 0) { kai.y = 0; kai.vy = 0; kai.air = false; kai.vx = 0; if (kai.st === 'air' || kai.st === 'atk') { kai.st = 'idle'; kai.anim = null; kai.fr = 'crouch'; kai.landT = .08; } doShake(1); }
  }
  if (kai.landT > 0) { kai.landT -= dt; if (kai.landT <= 0 && kai.st === 'idle') kai.fr = 'idle0'; }
  if (kai.st === 'idle' && kai.q.length) nextMove();
  ST.seriesT = Math.max(0, (ST.seriesT || 0) - dt); if (ST.seriesT <= 0) ST.series = 0;
  kai.blockFx = Math.max(0, (kai.blockFx || 0) - dt); kai.healT = Math.max(0, kai.healT - dt);
  if (kai.st === 'idle' && !kai.landT) {
    if (kai.blockFx > 0 && ST.phase === 'fight') kai.fr = 'block';
    else if (kai.healT > .3 && ST.phase === 'fight') kai.fr = 'heal';
    else { kai.idleT += dt; kai.fr = 'idle' + (((kai.idleT * 6) | 0) % 4); }
  }
  // Станок
  boss.flash = Math.max(0, boss.flash - dt); boss.armor = Math.max(0, (boss.armor || 0) - dt); boss.guard = Math.max(0, boss.guard - dt);
  boss.sx = lerp(boss.sx, 1, 1 - Math.pow(.0005, dt)); if (!(boss.atk && boss.atk.k === 'stomp' && boss.atk.ph === 'tele')) boss.sy = lerp(boss.sy, 1, 1 - Math.pow(.0005, dt));
  boss.rot = lerp(boss.rot, 0, 1 - Math.pow(.01, dt));
  boss.t += dt;
  if (boss.st === 'hurt' || boss.st === 'down') {
    boss.fr = 5; boss.stun -= dt; boss.vx *= Math.pow(.004, dt);
    if (boss.stun <= 0 && !boss.air) { boss.st = 'idle'; boss.juggle = 0; boss.think = Math.min(boss.think, .25 + rnd() * .3);
      if (boss.hits >= 6 && ST.phase === 'fight') { boss.hits = 0; boss.armor = 1.2; bossStart(rnd() < .5 ? 'chomp' : 'stomp'); memeMsg(MEME.taunt, 'b'); } }
  } else if (boss.st === 'atk' && boss.atk) { bossAtkTick(dt); }
  else if (boss.st === 'idle') { boss.fr = ((boss.t * 7) | 0) % 4; if (ST.phase === 'fight') bossThink(dt); }
  else if (boss.st === 'dizzy') { boss.fr = ((boss.t * 4) | 0) % 2 ? 5 : 0; boss.rot = Math.sin(boss.t * 5) * .06; }
  else if (boss.st === 'ko') { boss.fr = 5; boss.vx *= Math.pow(.05, dt); }
  boss.x += boss.vx * dt * (boss.st === 'atk' && boss.atk?.k === 'chomp' ? 1 : boss.st === 'idle' ? 1 : 1);
  if (boss.air) {
    boss.vy += 1100 * dt; boss.y += boss.vy * dt;
    if (boss.y >= 0) {
      boss.y = 0; boss.air = false; boss.vy = 0;
      if (boss.atk?.k === 'stomp') { waves.push({ x: boss.x - 70, vx: -290, t: 0, dmg: 85 }); sfx.bossImpact('stomp'); doShake(9); boss.sx = 1.12; boss.sy = .86; cash(boss.x - 40, -10, 4); }
      else { doShake(5); sfx.bossImpact('stomp'); burstDust(boss.x, 0); }
    }
  }
  // границы, бойцы не проходят друг сквозь друга — всегда лицом друг к другу
  boss.x = clamp(boss.x, XMIN + CD, XMAX); kai.x = clamp(kai.x, XMIN, XMAX - CD);
  if (boss.x - kai.x < CD) {
    const over = CD - (boss.x - kai.x);
    if (boss.x >= XMAX - .5) kai.x -= over; else if (kai.x <= XMIN + .5) boss.x += over; else { kai.x -= over * .5; boss.x += over * .5; }
  }
  // снаряды
  for (const s of shots) {
    s.t += dt; s.x += s.vx * dt;
    if (s.k === 'orb' && !s.dead && s.x > boss.x - 70 && !boss.gone && boss.st !== 'ko') {
      s.dead = true; const save = boss.guard; kaiHits({ dmg: s.dmg, reach: 999, kb: 22, h: -74, snd: 'blast', stun: 520, big: 1 }, { orb: 1 }); boss.guard = save > 0 ? 0 : 0;
    }
    if (s.k === 'bill' && !s.dead && Math.abs(s.x - (kai.x + 8)) < 22) {
      const hy = s.y, top = kai.y - 104, bot = kai.y - 4;
      if (hy > top && hy < bot) { s.dead = true; hurtKai(s.dmg, s.low ? 'low' : 'mid'); }
    }
  }
  shots = shots.filter((s) => !s.dead && s.x > XMIN - 80 && s.x < XMAX + 80);
  for (const w of waves) {
    w.t += dt; w.x += w.vx * dt;
    if (!w.dead && Math.abs(w.x - (kai.x + 6)) < 20) { if (kai.y > -26) { w.dead = true; hurtKai(w.dmg, 'wave'); } }
  }
  waves = waves.filter((w) => !w.dead && w.x > XMIN - 60);
  // таймер
  if (ST.phase === 'fight') {
    ST.t -= dt; ST.stats.time += dt;
    if (ST.t <= 0) { ST.t = 0; roundKO('time'); }
    music.tension(clamp(1 - boss.hp / BHP, ST.round >= 2 ? .5 : .2, 1));
  }
  if (ST.phase === 'rekt' && rekt) rektTick(dt);
}
function burstDust(x, y) { for (let i = 0; i < 10; i++) fx.push({ k: 'dust', x: x + (rnd() - .5) * 90, y: y - 2, vx: (rnd() - .5) * 80, vy: -20 - rnd() * 40, t: 0, life: .5 + rnd() * .4, s: 3 }); }
function fxTick(dt) {
  for (const p of fx) { p.t += dt; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.k === 'dust' ? -10 : 500) * dt; p.vx *= .96; } }
  fx = fx.filter((p) => p.t < p.life);
  for (const c of coins) {
    c.t += dt; c.vy += (c.k === 'bill' ? 260 : 700) * dt; if (c.k === 'bill') { c.vx *= .97; c.vy = Math.min(c.vy, 70); }
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; if (c.y > 6) { c.y = 6; c.vy *= -.35; c.vx *= .6; }
  }
  coins = coins.filter((c) => c.t < c.life);
  for (const n of nums) n.t += dt; nums = nums.filter((n) => n.t < .75);
}

// ---------------- отрисовка ----------------
let camShX = 0, camShY = 0;
function camTick(dtR) {
  shake *= Math.pow(.0008, dtR); zoomK *= Math.pow(.004, dtR); flashA *= Math.pow(.0005, dtR);
  camShX = (rnd() - .5) * shake * 2; camShY = (rnd() - .5) * shake * 1.4;
  let tx = (kai.x + boss.x) / 2 + 8, ty = 0, tz = 1 + zoomK;
  if (camFocus) { tx = camFocus.x; ty = (camFocus.y || 0) * .5 + (camFocus === boss || camFocus === kai ? -40 : 0); tz = (ST.phase === 'rekt' ? 1.25 : 1.4) + zoomK; }
  if (ST.phase === 'finish') { tx = (kai.x + boss.x) / 2 + 10; tz = 1.08; }
  const k = 1 - Math.pow(camFocus ? .02 : .004, dtR);
  camX = lerp(camX, tx, k); camY = lerp(camY, ty, k); camZ = lerp(camZ, tz, 1 - Math.pow(.01, dtR));
  const half = W / (2 * Z0 * camZ); camX = clamp(camX, XMIN - 40 + half, XMAX + 40 - half);
}
function render(now) {
  const Z = Z0 * camZ, gy = H * .84;
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.fillStyle = '#0d0a14'; g.fillRect(0, 0, cv.width, cv.height);
  const sc = DPR * Z, ox = W / 2 * DPR - camX * sc + camShX * DPR * Z, oy = gy * DPR - camY * sc * 0 + camShY * DPR * Z - camY * sc;
  // слои фона (параллакс)
  const layer = (im, par, y0, scl = 1) => {
    const s = sc * scl, x = W / 2 * DPR - camX * par * sc - im.width / 2 * s;
    g.drawImage(im, Math.round(x), Math.round(oy + y0 * sc), Math.round(im.width * s), Math.round(im.height * s));
  };
  layer(BG.far, .25, -330, 1.05); layer(BG.mid, .55, -292); layer(BG.floor, 1, -2);
  // дождь
  g.fillStyle = '#7a6fb8';
  for (const d of rain) { d.y += 7; d.x -= 1.5; if (d.y > cv.height) { d.y = -10; d.x = rnd() * cv.width * 1.1; } g.fillRect(d.x | 0, d.y | 0, Math.max(1, DPR), 6 * DPR); }
  if (dark > 0) { g.fillStyle = `rgba(13,10,20,${dark})`; g.fillRect(0, 0, cv.width, cv.height); }
  if (speedLines) drawSpeed(now);
  g.setTransform(sc, 0, 0, sc, ox, oy); g.imageSmoothingEnabled = false;
  // тени
  shadow(kai.x + 4, 0, kai.air ? 18 : 26); if (!boss.gone) shadow(boss.x, 0, boss.air ? 44 : 64);
  // волны «Инфляции»
  for (const w of waves) {
    const h = 14 + Math.sin(w.t * 30) * 4;
    g.fillStyle = '#3cff8a'; g.fillRect(w.x - 8, -h, 16, h); g.fillStyle = '#9dffc4'; g.fillRect(w.x - 4, -h - 6, 8, h + 6); g.fillStyle = '#1fae5c'; g.fillRect(w.x - 14, -4, 28, 4);
    g.fillStyle = '#0d0a14'; g.font = '8px Px'; g.textAlign = 'center'; g.fillText('%', w.x, -h + 9);
  }
  drawBoss(); drawKai();
  // снаряды
  for (const s of shots) {
    if (s.k === 'bill') { g.save(); g.translate(Math.round(s.x), Math.round(s.y)); g.rotate(Math.sin(s.t * 20) * .15);
      g.fillStyle = '#0d0a14'; g.fillRect(-12, -7, 24, 14); g.fillStyle = '#3cff8a'; g.fillRect(-11, -6, 22, 12); g.fillStyle = '#1fae5c'; g.fillRect(-9, -4, 18, 8);
      g.fillStyle = '#9dffc4'; g.fillRect(-3, -3, 6, 6); g.fillStyle = '#1fae5c'; g.fillRect(-1, -2, 2, 4); g.restore();
      g.fillStyle = 'rgba(60,255,138,.35)'; g.fillRect(Math.round(s.x) + 12, Math.round(s.y) - 2, 10, 4);
    } else if (s.k === 'orb') {
      const r = 11 + Math.sin(s.t * 30); g.fillStyle = '#ff3bd4'; g.fillRect(s.x - 30, s.y - 3, 24, 6); g.fillStyle = '#ffb547'; g.fillRect(s.x - 18, s.y - 5, 14, 10);
      g.fillStyle = '#0d0a14'; g.fillRect(s.x - r - 1, s.y - r - 1, r * 2 + 2, r * 2 + 2); g.fillStyle = '#f7931a'; g.fillRect(s.x - r, s.y - r, r * 2, r * 2);
      g.fillStyle = '#ffe39a'; g.fillRect(s.x - r, s.y - r, r * 2, 3); g.fillStyle = '#fff'; g.font = '16px Px'; g.textAlign = 'center'; g.fillText('₿', s.x, s.y + 6);
    }
  }
  // монеты и купюры
  for (const c of coins) {
    const a = c.t > c.life - .3 ? (c.life - c.t) / .3 : 1; g.globalAlpha = a;
    if (c.k === 'bill') { g.save(); g.translate(c.x, c.y); g.rotate(c.rot * .3); g.scale(Math.cos(c.rot), 1); g.fillStyle = '#3cff8a'; g.fillRect(-7, -4, 14, 8); g.fillStyle = '#1fae5c'; g.fillRect(-2, -2, 4, 4); g.restore(); }
    else { const w = Math.max(1, Math.abs(Math.cos(c.rot)) * 6); g.fillStyle = '#b8520e'; g.fillRect(c.x - w / 2, c.y - 3, w, 6); g.fillStyle = '#f7931a'; g.fillRect(c.x - w / 2, c.y - 3, w, 4); }
    g.globalAlpha = 1;
  }
  // искры
  for (const p of fx) {
    const k = p.t / p.life;
    if (p.k === 'spark') { g.fillStyle = k < .3 ? '#fff' : p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
    else if (p.k === 'dust') { g.globalAlpha = 1 - k; g.fillStyle = '#4a3f78'; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); g.globalAlpha = 1; }
    else if (p.k === 'star') {
      g.fillStyle = p.c; const r = p.r * (.6 + k * .6);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2, l = i % 2 ? r * .55 : r; for (let j = 4; j < l; j += 3) g.fillRect(Math.round(p.x + Math.cos(a) * j) - 1, Math.round(p.y + Math.sin(a) * j) - 1, i % 2 ? 2 : 3, i % 2 ? 2 : 3); }
      g.fillRect(p.x - 5, p.y - 5, 10, 10);
    } else if (p.k === 'ring') {
      const r = p.r * k + 6; g.fillStyle = p.c; g.globalAlpha = 1 - k;
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; g.fillRect(Math.round(p.x + Math.cos(a) * r), Math.round(p.y + Math.sin(a) * r * .8), 2, 2); }
      g.globalAlpha = 1;
    }
  }
  if (rekt) drawRekt();
  // экранный слой: цифры урона
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  for (const n of nums) {
    const sx = (n.x - camX) * Z + W / 2, sy = (n.y - camY) * Z + gy - n.t * 50;
    const fs = n.big ? 24 : 16; g.font = `${fs}px Px`; g.textAlign = 'center'; g.globalAlpha = n.t > .5 ? (0.75 - n.t) / .25 : 1;
    g.fillStyle = '#0d0a14'; for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2]]) g.fillText(n.v, Math.round(sx) + dx, Math.round(sy) + dy);
    g.fillStyle = n.col; g.fillText(n.v, Math.round(sx), Math.round(sy)); g.globalAlpha = 1;
  }
  if (flashA > .01) { g.fillStyle = `rgba(255,255,255,${Math.min(.85, flashA)})`; g.fillRect(0, 0, W, H); }
}
function shadow(x, y, w) { g.fillStyle = 'rgba(13,10,20,.55)'; g.fillRect(Math.round(x - w), y - 2, w * 2, 4); g.fillRect(Math.round(x - w * .7), y - 3, w * 1.4, 6); }
function drawSpeed(now) {
  g.fillStyle = 'rgba(255,227,154,.5)'; const cx = cv.width / 2, cy = cv.height * .55;
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + ((now / 70) | 0) * .37, r0 = cv.width * (.42 + ((i * 7) % 5) * .05);
    for (let j = 0; j < 8; j++) { const r = r0 + j * 6 * DPR; g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 * DPR, 2 * DPR); } }
}
function drawKai() {
  const f = KA.by[kai.fr] || KA.by.idle0; const [, , fx, fy, fw, fh, ox, oy] = f;
  const x = Math.round(kai.x + ox), y = Math.round(kai.y + oy - fh);
  if (kai.inv > 0 && kai.st !== 'hurt' && ((performance.now() / 60) | 0) % 2) g.globalAlpha = .55;
  if (kai.meter >= 100 && ST.phase === 'fight') { g.globalAlpha *= .7; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(KA.gold, fx, fy, fw, fh, x + dx, y + dy, fw, fh); g.globalAlpha = kai.inv > 0 ? .55 : 1; }
  g.drawImage(KA.img, fx, fy, fw, fh, x, y, fw, fh);
  if (kai.flash > 0) { g.globalAlpha = Math.min(1, kai.flash * 9); g.drawImage(kai.flashC === 'red' ? KA.red : KA.white, fx, fy, fw, fh, x, y, fw, fh); }
  g.globalAlpha = 1;
  if ((kai.shield > 0 || kai.blockFx > 0) && ST.phase === 'fight') {   // v2: щит с поля — пиксельная дуга перед KAI, толще с каждым зарядом
    const t = performance.now() / 80, on = kai.blockFx > 0; g.fillStyle = on ? '#fff' : '#3ff6ff';
    for (let L = 0; L < Math.max(1, kai.shield); L++) for (let i = 0; i < 11; i++) {
      const a = (i - 5) * .16, r = 50 + L * 5; g.globalAlpha = on ? .95 : .4 + .35 * ((i + (t | 0)) % 2);
      g.fillRect(Math.round(kai.x + 4 + Math.cos(a) * r), Math.round(kai.y - 58 + Math.sin(a) * r * 1.1), 3, 6);
    }
    g.globalAlpha = 1;
  }
}
function drawBoss() {
  if (boss.gone) return;
  const fw = BS.fw, sx = boss.fr * fw, x = boss.x, y = boss.y;
  g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(boss.rot); g.scale(boss.sx, boss.sy);
  const dx = -88, dy = -175;
  if (boss.tele > 0 && boss.atk) {   // замах: красная обводка мигает
    g.globalAlpha = ((performance.now() / 70) | 0) % 2 ? 1 : .5;
    for (const [ddx, ddy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.drawImage(BS.red, sx, 0, fw, fw, dx + ddx, dy + ddy, fw, fw);
    g.globalAlpha = 1;
  }
  if (boss.guard > 0) { g.globalAlpha = .9; for (const [ddx, ddy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.drawImage(BS.cyan, sx, 0, fw, fw, dx + ddx, dy + ddy, fw, fw); g.globalAlpha = 1; }
  g.drawImage(BS.img, sx, 0, fw, fw, dx, dy, fw, fw);
  if (boss.flash > 0) { g.globalAlpha = Math.min(.7, boss.flash * 7); g.drawImage(boss.flashC === 'cyan' ? BS.cyan : BS.white, sx, 0, fw, fw, dx, dy, fw, fw); g.globalAlpha = 1; }
  g.restore();
  if (boss.tele > 0 && boss.atk) {   // «!» над Станком
    const bx = Math.round(x - 30), by = Math.round(y - 196 + Math.sin(performance.now() / 50) * 2);
    g.fillStyle = '#0d0a14'; g.fillRect(bx - 7, by - 2, 14, 24); g.fillStyle = '#ff2850'; g.fillRect(bx - 5, by, 10, 20); g.fillStyle = '#fff'; g.fillRect(bx - 2, by + 3, 4, 9); g.fillRect(bx - 2, by + 14, 4, 4);
    const k = boss.atk.k; const hint = k === 'stomp' ? '↑' : k === 'bills' || k === 'qe' ? (kai.block ? '' : '↑') : '';
    void hint;   // v2: без подсказок-надписей над бойцами — подсказка о щите идёт на поле шариков
  }
  if (boss.st === 'dizzy') {   // над головой крутятся ₿ и купюры
    const t = boss.t * 4; g.font = '16px Px'; g.textAlign = 'center';
    for (let i = 0; i < 4; i++) { const a = t + i * Math.PI / 2, px = x - 6 + Math.cos(a) * 40, py = y - 178 + Math.sin(a) * 9;
      g.fillStyle = '#0d0a14'; g.fillText(i % 2 ? '$' : '₿', Math.round(px) + 1, Math.round(py) + 1); g.fillStyle = i % 2 ? '#3cff8a' : '#f7931a'; g.fillText(i % 2 ? '$' : '₿', Math.round(px), Math.round(py)); }
  }
}
function drawRekt() {
  const R = rekt; if (!R) return;
  // цепочка блоков вверху; в средний засасывает Станок
  const n = 3, bw = 34, gap = 16, y = R.gy - bw / 2, x0 = R.gx - (n * bw + (n - 1) * gap) / 2;
  const appear = clamp(R.t / .4, 0, 1);
  for (let i = 0; i < n; i++) {
    const bx = Math.round(x0 + i * (bw + gap)), by = Math.round(y - (1 - appear) * 120 - (i % 2) * 6);
    if (i < n - 1) { g.fillStyle = '#7a6fb8'; for (let j = 0; j < gap; j += 6) g.fillRect(bx + bw + j, by + bw / 2 - 2, 4, 4); }
    const mid = i === 1, conf = mid && R.conf;
    g.fillStyle = '#0d0a14'; g.fillRect(bx - 2, by - 2, bw + 4, bw + 4);
    g.fillStyle = conf ? '#f7931a' : mid ? '#2e2650' : '#1b1530'; g.fillRect(bx, by, bw, bw);
    g.fillStyle = conf ? '#ffe39a' : '#4a3f78'; g.fillRect(bx, by, bw, 4); g.fillRect(bx, by, 4, bw);
    g.fillStyle = conf ? '#0d0a14' : '#9095aa'; g.font = '8px Px'; g.textAlign = 'center'; g.fillText('#' + (930 + i * 7 + (conf ? 0 : 0)), bx + bw / 2, by + 20);
    if (mid && !R.conf) { const p = clamp(R.sats / Math.max(1, R.parts.length), 0, 1); g.fillStyle = '#f7931a'; g.fillRect(bx + 4, by + bw - 7, Math.round((bw - 8) * p), 3); }
  }
  // воронка
  if (!R.conf) { g.fillStyle = '#ff3bd4'; const t = R.t * 9; for (let i = 0; i < 24; i++) { const a = t + i * .52, r = 6 + i * 1.6; g.fillRect(Math.round(R.gx + Math.cos(a) * r), Math.round(R.gy + 26 + Math.sin(a) * r * .35 + i * 2.2), 2, 2); } }
  for (const p of R.parts) { if (p.done) continue; g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
  // счётчик сатоши
  const sats = Math.round(R.sats / Math.max(1, R.parts.length) * 21000000);
  g.font = '16px Px'; g.textAlign = 'center'; g.fillStyle = '#0d0a14'; const txt = '+' + sats.toLocaleString('en-US') + ' SATS';
  g.fillText(txt, R.gx + 1, R.gy - 30 + 1); g.fillStyle = '#ffe39a'; g.fillText(txt, R.gx, R.gy - 30);
}

// ---------------- поле шариков (v2, 14.12) ----------------
// 6×5 круглых шариков. Палец/мышь тянет шарик — он едет за пальцем, соседний подсвечивается; отпустил (или дотянул до середины) — обмен.
// Нет ряда — шарики возвращаются. Ряд 3+ — удар KAI (onMatch), каскады и быстрые новые движения — комбо.
const COLS = 6, ROWS = 5, TYPES = ['P', 'K', 'G', 'E', 'H'];
const BALL = {
  P: { base: '#f7931a', lt: '#ffd28a', dk: '#b8520e', ic: '#fff', icon: ['.XXXXXXX..', 'XXXXXXXXX.', 'XXXXXXXXXX', 'XXXXXXXX.X', 'XXXXXXXX.X', 'XXXXXXXXXX', '.XXXXXXXX.', '..........', '.XXXXXX...', '.XXXXXX...'] },   // перчатка
  K: { base: '#8a5cff', lt: '#c6adff', dk: '#4a2fa8', ic: '#fff', icon: ['..XXX....', '..XXX....', '..XXX....', '..XXX....', '..XXXX...', '..XXXXXX.', '..XXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX'] },
  G: { base: '#19c6d6', lt: '#9ff8ff', dk: '#0e6f86', ic: '#fff', icon: ['.XXXXXXX.', 'XXXXXXXXX', 'XXXX.XXXX', 'XXX...XXX', 'XXXX.XXXX', '.XXXXXXX.', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'] },
  E: { base: '#ff3bd4', lt: '#ffa6ee', dk: '#a01488', ic: '#ffe39a', icon: ['.....XXX.', '....XXX..', '...XXX...', '..XXXXXX.', '..XXXXX..', '....XXX..', '...XXX...', '..XX.....', '.X.......'] },
  H: { base: '#2fd46f', lt: '#9dffc4', dk: '#138a43', ic: '#fff', icon: ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'] },
  U: { base: '#ffe39a', lt: '#fff6d0', dk: '#f7931a', ic: '#0d0a14', icon: ['...X.X...', '.XXXXXX..', '.XX...XX.', '.XX...XX.', '.XXXXXX..', '.XX...XX.', '.XX...XX.', '.XXXXXX..', '...X.X...'] },
};
// 15.12 (отзыв владельца 14.12): обычные шарики — монеты экосистемы Trac, как значки на биржах, в пикселях (рисуем сами, по мотивам).
// Тикер на монете + маленькая метка удара в правом нижнем углу. Механика та же: P рука, K нога, G щит, E заряд, H жизнь.
// Откат на шарики-значки (перчатка, ботинок…): COIN_STYLE = false.
const COIN_STYLE = true;
const COIN = {
  P: { name: 'TAP', base: '#f2f2f6', lt: '#ffffff', dk: '#a9a6ba', ink: '#14101f', rim2: '#f7931a', mark: '#ffb547' },
  K: { name: 'TRAC', base: '#6a3cff', lt: '#a98cff', dk: '#3a1fa0', ink: '#ffffff', rim2: '#c6adff', mark: '#c6adff' },
  G: { name: 'NAT', base: '#13b8cc', lt: '#8ff3ff', dk: '#0b6478', ink: '#ffffff', rim2: '#ffe39a', mark: '#9ff8ff' },
  E: { name: '₿', base: '#f7931a', lt: '#ffc46b', dk: '#a8500c', ink: '#ffffff', rim2: '#ffd28a', mark: '#ffe39a' },
  H: { name: 'GIB', base: '#25c766', lt: '#8dffb9', dk: '#0f7a3b', ink: '#ffffff', rim2: '#d6ffe6', mark: '#ff5a7a' },
};
const FONT3 = {   // 3×5 (N — 4×5)
  T: ['XXX', '.X.', '.X.', '.X.', '.X.'], A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'], P: ['XX.', 'X.X', 'XX.', 'X..', 'X..'],
  R: ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'], C: ['.XX', 'X..', 'X..', 'X..', '.XX'], N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'],
  G: ['.XX', 'X..', 'X.X', 'X.X', '.XX'], I: ['XXX', '.X.', '.X.', '.X.', 'XXX'], B: ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'],
};
const BTC_GLYPH = ['.X.X.', 'XXXX.', '.X..X', '.XXX.', '.X..X', 'XXXX.', '.X.X.'];   // ₿ 5×7
const MARK = {   // метка удара 5×5
  P: ['XXXX.', 'XXXXX', 'XXXXX', '.XXX.', '.XXX.'],   // перчатка
  K: ['.XX..', '.XX..', '.XXX.', 'XXXXX', 'XXXXX'],   // ботинок
  G: ['XXXXX', 'XXXXX', 'XXXXX', '.XXX.', '..X..'],   // щит
  E: ['..XX.', '.XX..', 'XXXXX', '..XX.', '.XX..'],   // молния
  H: ['XX.XX', 'XXXXX', 'XXXXX', '.XXX.', '..X..'],   // сердце
};
function coinSprite(t, sz = 24) {
  const B = COIN[t], c = document.createElement('canvas'); c.width = sz; c.height = sz; const q = c.getContext('2d');
  const m = (sz - 1) / 2, r = sz / 2 - .2;
  for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) {
    const dx = x - m, dy = y - m, d = Math.hypot(dx, dy); if (d > r) continue;
    let col = B.base; const dot = (-dx * .6 - dy * .8) / r;
    if (d > r - 1.3) col = '#0d0a14';
    else if (d > r - 2.3) col = dot > .1 ? B.lt : B.dk;            // ребро монеты
    else if (d > r - 3.2) col = B.rim2;                             // внутренний ободок, как у биржевых значков
    else if (dot > .62 && d < r - 4) col = B.lt;
    q.fillStyle = col; q.fillRect(x, y, 1, 1);
  }
  const put = (px, py, col) => { q.fillStyle = col; q.fillRect(px, py, 1, 1); };
  const shadow = B.ink === '#ffffff' ? 'rgba(13,10,20,.5)' : 'rgba(255,255,255,.0)';
  const stamp = (rows, ox, oy) => { rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') put(ox + x + 1, oy + y + 1, shadow); })); rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') put(ox + x, oy + y, B.ink); })); };
  if (B.name === '₿') stamp(BTC_GLYPH, Math.floor((sz - 5) / 2) - 1, Math.floor((sz - 7) / 2) - 1);
  else {
    const gl = [...B.name].map((ch) => FONT3[ch]), w = gl.reduce((s, g) => s + g[0].length, 0) + gl.length - 1;
    let ox = Math.floor((sz - w) / 2); const oy = Math.floor((sz - 5) / 2) - 1;
    for (const g of gl) { stamp(g, ox, oy); ox += g[0].length + 1; }
  }
  // метка удара: тёмный кружок в правом нижнем углу, значок цвета удара
  const mk = MARK[t], bx = sz - 8, by = sz - 8;
  for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { if (Math.hypot(x - 3, y - 3) <= 4.1) put(bx + x, by + y, '#0d0a14'); }
  mk.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') put(bx + 1 + x, by + 1 + y, B.mark); }));
  return c;
}
function markSprite(t) {   // крупная метка удара — всплывает при сборе ряда
  const mk = MARK[t], c = document.createElement('canvas'); c.width = 9; c.height = 9; const q = c.getContext('2d');
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (Math.hypot(x - 4, y - 4) <= 4.4) { q.fillStyle = '#0d0a14'; q.fillRect(x, y, 1, 1); }
  mk.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') { q.fillStyle = COIN[t].mark; q.fillRect(2 + x, 2 + y, 1, 1); } }));
  return c;
}
const HAND = ['...WW......', '...WW......', '...WW......', '...WWWWW...', '...WWWWWWW.', 'WW.WWWWWWWW', 'WWWWWWWWWWW', '.WWWWWWWWWW', '..WWWWWWWW.', '...WWWWWWW.', '...WWWWWW..'];
const SPR = {};
function ballSprite(t, sz = 20) {
  const B = BALL[t], c = document.createElement('canvas'); c.width = sz; c.height = sz; const q = c.getContext('2d');
  const m = (sz - 1) / 2, r = sz / 2 - .2;
  for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) {
    const dx = x - m, dy = y - m, d = Math.hypot(dx, dy); if (d > r) continue;
    let col = B.base; const dot = (-dx * .6 - dy * .8) / r;
    if (d > r - 1.3) col = '#0d0a14'; else if (d > r - 2.4 && dot < -.1) col = B.dk; else if (dot > .5 && d < r - 2.5) col = B.lt; else if (dot < -.45) col = B.dk;
    q.fillStyle = col; q.fillRect(x, y, 1, 1);
  }
  q.fillStyle = '#fff'; q.fillRect(Math.round(sz * .28), Math.round(sz * .22), 2, 2); q.fillRect(Math.round(sz * .28) + 2, Math.round(sz * .22), 1, 1);
  const ic = B.icon, iw = ic[0].length, ih = ic.length, ox = Math.floor((sz - iw) / 2), oy = Math.floor((sz - ih) / 2) + 1;
  ic.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== 'X') return; q.fillStyle = 'rgba(13,10,20,.55)'; q.fillRect(ox + x + 1, oy + y + 1, 1, 1); }));
  ic.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== 'X') return; q.fillStyle = B.ic; q.fillRect(ox + x, oy + y, 1, 1); }));
  return c;
}
function handSprite() {
  const h = HAND.length, w = HAND[0].length, c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2; const q = c.getContext('2d');
  const on = (x, y) => y >= 0 && y < h && x >= 0 && x < w && HAND[y][x] === 'W';
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    if (on(x, y)) { q.fillStyle = '#fff'; q.fillRect(x + 1, y + 1, 1, 1); }
    else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { q.fillStyle = '#0d0a14'; q.fillRect(x + 1, y + 1, 1, 1); }
  }
  return c;
}
function buildSprites() { for (const t of [...TYPES, 'U']) SPR[t] = COIN_STYLE && COIN[t] ? coinSprite(t) : ballSprite(t); if (COIN_STYLE) for (const t of TYPES) SPR['m' + t] = markSprite(t); SPR.R = ballSprite('U', 40); SPR.hand = handSprite(); }

const bd = $('bd'), bq = bd.getContext('2d');
const BD = { marks: [], grid: [], cell: 56, w: 0, h: 0, busy: false, drag: null, sel: null, idleT: 0, fx: [], hint: null, hintT: 0, shake: 0, rekt: null, bot: null, moves: 0, first: true };
let ballId = 0;
const mkBall = (t, r, c, y) => ({ t, x: c, y: y ?? r, vy: 0, pop: 0, id: ballId++, born: 0 });
function bdResize() {
  const avail = Math.min(innerWidth, 480) - 16;
  let cell = Math.floor(avail / COLS); cell = Math.min(cell, Math.floor(innerHeight * .4 / ROWS)); cell = Math.max(40, cell);
  BD.cell = cell; BD.w = cell * COLS; BD.h = cell * ROWS;
  bd.style.width = BD.w + 'px'; bd.style.height = BD.h + 'px'; bd.width = Math.round(BD.w * DPR); bd.height = Math.round(BD.h * DPR);
}
function runsOf(G) {   // все ряды 3+ (по горизонтали и вертикали)
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS;) {
    const t = G[r][c]?.t; let e = c + 1; while (e < COLS && t && t !== 'U' && G[r][e]?.t === t) e++;
    if (t && t !== 'U' && e - c >= 3) out.push({ t, cells: Array.from({ length: e - c }, (_, i) => [r, c + i]) });
    c = e;
  }
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS;) {
    const t = G[r][c]?.t; let e = r + 1; while (e < ROWS && t && t !== 'U' && G[e][c]?.t === t) e++;
    if (t && t !== 'U' && e - r >= 3) out.push({ t, cells: Array.from({ length: e - r }, (_, i) => [r + i, c]) });
    r = e;
  }
  return out;
}
function sw(G, a, b) { const t = G[a[0]][a[1]]; G[a[0]][a[1]] = G[b[0]][b[1]]; G[b[0]][b[1]] = t; }
function findMoves() {
  const G = BD.grid, out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const r2 = r + dr, c2 = c + dc; if (r2 >= ROWS || c2 >= COLS) continue;
    const a = [r, c], b = [r2, c2];
    if (G[r][c]?.t === 'U' || G[r2][c2]?.t === 'U') { out.push({ a: G[r][c].t === 'U' ? a : b, b: G[r][c].t === 'U' ? b : a, t: 'U', len: 9 }); continue; }
    if (G[r][c]?.t === G[r2][c2]?.t) continue;
    sw(G, a, b); const rs = runsOf(G); sw(G, a, b);
    if (!rs.length) continue;
    const best = rs.reduce((m, x) => (x.cells.length > m.cells.length ? x : m));
    out.push({ a, b, t: best.t, len: best.cells.length, n: rs.length });
  }
  return out;
}
function fillBoard() {
  for (let tries = 0; tries < 200; tries++) {
    BD.grid = [];
    for (let r = 0; r < ROWS; r++) { BD.grid.push([]); for (let c = 0; c < COLS; c++) {
      let t; do { t = TYPES[(rnd() * TYPES.length) | 0]; } while ((c >= 2 && BD.grid[r][c - 1].t === t && BD.grid[r][c - 2].t === t) || (r >= 2 && BD.grid[r - 1][c].t === t && BD.grid[r - 2][c].t === t));
      BD.grid[r].push(mkBall(t, r, c, r - ROWS - 1 - rnd() * .6));
    } }
    if (findMoves().length >= 3) return;
  }
}
const bwait = (ms) => new Promise((r) => setTimeout(r, ms));
const settled = () => new Promise((ok) => { const f = () => { if (BD.grid.every((row, r) => row.every((b, c) => !b || (Math.abs(b.y - r) < .01 && Math.abs(b.x - c) < .01)))) ok(); else setTimeout(f, 16); }; f(); });
function bdPop(cells, col, t) {
  if (t && COIN_STYLE && SPR['m' + t]) {   // вспышка удара: метка всплывает из середины собранного ряда
    const cy = cells.reduce((s, [r]) => s + r, 0) / cells.length, cx = cells.reduce((s, [, c]) => s + c, 0) / cells.length;
    BD.marks.push({ t, x: cx + .5, y: cy + .5, k: 0 });
  }
  for (const [r, c] of cells) {
    const b = BD.grid[r][c]; if (!b) continue; b.pop = .001;
    for (let i = 0; i < 7; i++) { const a = rnd() * Math.PI * 2, v = 2 + rnd() * 5; BD.fx.push({ x: c + .5, y: r + .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, t: 0, life: .45 + rnd() * .25, c: rnd() < .4 ? '#fff' : col }); }
  }
}
async function resolve() {
  let cascade = 0;
  for (;;) {
    const rs = runsOf(BD.grid); if (!rs.length) break;
    cascade++;
    const seen = new Set();
    for (const run of rs) {
      run.cells = run.cells.filter(([r, c]) => !seen.has(r * 9 + c) || true); run.cells.forEach(([r, c]) => seen.add(r * 9 + c));
      onMatch(run.t, run.cells.length, cascade); bdPop(run.cells, (COIN_STYLE && COIN[run.t] ? COIN[run.t] : BALL[run.t]).base, run.t);
    }
    sfx.pop(cascade - 1); if (cascade >= 2) sfx.combo?.(cascade);
    comboPop();
    await bwait(170);
    for (const k of seen) { const r = (k / 9) | 0, c = k % 9; BD.grid[r][c] = null; }
    collapse(); await settled(); await bwait(40);
  }
  if (!findMoves().length) { await bwait(200); shuffleBoard(); await settled(); }
  return cascade;
}
function collapse() {
  for (let c = 0; c < COLS; c++) {
    let w = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) if (BD.grid[r][c]) { const b = BD.grid[r][c]; BD.grid[r][c] = null; BD.grid[w][c] = b; w--; }
    let k = 0;
    for (let r = w; r >= 0; r--) { BD.grid[r][c] = mkBall(TYPES[(rnd() * TYPES.length) | 0], r, c, -1 - k - rnd() * .3); k++; }
  }
}
function shuffleBoard() {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) BD.grid[r][c].y = r - ROWS - 1;
  for (let i = 0; i < 300; i++) { const a = [(rnd() * ROWS) | 0, (rnd() * COLS) | 0], b = [(rnd() * ROWS) | 0, (rnd() * COLS) | 0]; sw(BD.grid, a, b); }
  if (runsOf(BD.grid).length || !findMoves().length) { const keepU = BD.grid.flat().some((b) => b.t === 'U'); fillBoard(); if (keepU) BD.grid[2][2].t = 'U'; }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) BD.grid[r][c].x = c;
}
async function trySwap(a, b) {
  if (BD.busy || ST.phase !== 'fight') return false;
  BD.busy = true; BD.hint = null; BD.idleT = 0; BD.moves++; BD.first = false;
  const G = BD.grid, A = G[a[0]][a[1]], Bb = G[b[0]][b[1]];
  A.sw = Bb.sw = true; sw(G, a, b); sfx.swap(); core.ensure('sfx');
  await settled();
  if (A.t === 'U' || Bb.t === 'U') {   // ₿-шар УЛЬТРА: взрыв по ряду и столбцу + УЛЬТРА KAI
    const at = A.t === 'U' ? b : a; const cells = [];
    for (let c = 0; c < COLS; c++) cells.push([at[0], c]); for (let r = 0; r < ROWS; r++) if (r !== at[0]) cells.push([r, at[1]]);
    bdPop(cells, '#ffe39a'); BD.shake = .3; ultraGo();
    await bwait(220); for (const [r, c] of cells) G[r][c] = null; collapse(); await settled();
    await resolve(); BD.busy = false; return true;
  }
  if (!runsOf(G).length) { A.sw = Bb.sw = true; sw(G, a, b); sfx.bad(); BD.shake = .18; await settled(); BD.busy = false; return false; }
  await resolve(); BD.busy = false; return true;
}
function comboPop() { const el = $('combo'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
function spawnUltraBall() {
  if (kai.meter < 100 || BD.busy || ST.phase !== 'fight' || BD.grid.flat().some((b) => b?.t === 'U')) return;
  const r = 1 + ((rnd() * (ROWS - 2)) | 0), c = 1 + ((rnd() * (COLS - 2)) | 0); BD.grid[r][c].t = 'U'; BD.grid[r][c].born = .001; sfx.vgold(); BD.hintT = 0;
}

// --- ввод: тянуть шарик ---
function cellAt(e) { const R = bd.getBoundingClientRect(); const x = (e.clientX - R.left) / BD.cell, y = (e.clientY - R.top) / BD.cell; return { x, y, r: Math.floor(y), c: Math.floor(x) }; }
function bindBoard() {
  bd.addEventListener('pointerdown', (e) => {
    e.preventDefault(); core.ensure('sfx'); const p = cellAt(e); BD.idleT = 0; BD.hint = null;
    if (ST.phase === 'finish' && BD.rekt && !BD.rekt.fly) { BD.rekt.drag = { sy: e.clientY, sx: e.clientX, t: performance.now() }; try { bd.setPointerCapture(e.pointerId); } catch {} return; }
    if (BD.busy || ST.phase !== 'fight' || p.r < 0 || p.r >= ROWS || p.c < 0 || p.c >= COLS) return;
    if (BD.sel && Math.abs(BD.sel.r - p.r) + Math.abs(BD.sel.c - p.c) === 1) { const s = BD.sel; BD.sel = null; trySwap([s.r, s.c], [p.r, p.c]); return; }
    BD.drag = { r: p.r, c: p.c, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0 }; try { bd.setPointerCapture(e.pointerId); } catch {}
  });
  bd.addEventListener('pointermove', (e) => {
    if (BD.rekt?.drag) { BD.rekt.dy = Math.min(0, e.clientY - BD.rekt.drag.sy); BD.rekt.dx = (e.clientX - BD.rekt.drag.sx) * .3; if (BD.rekt.dy < -BD.cell * 1.1) rektFling(); return; }
    const D = BD.drag; if (!D) return;
    let dx = e.clientX - D.sx, dy = e.clientY - D.sy;
    if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0;
    D.dx = clamp(dx, D.c > 0 ? -BD.cell : 0, D.c < COLS - 1 ? BD.cell : 0); D.dy = clamp(dy, D.r > 0 ? -BD.cell : 0, D.r < ROWS - 1 ? BD.cell : 0);
    if (Math.abs(D.dx) >= BD.cell * .55 || Math.abs(D.dy) >= BD.cell * .55) dragCommit();
  });
  const up = () => {
    if (BD.rekt?.drag) { const R = BD.rekt; if (R.dy < -BD.cell * .45) rektFling(); else { R.drag = null; R.dy = 0; R.dx = 0; } return; }
    const D = BD.drag; if (!D) return;
    if (Math.abs(D.dx) >= BD.cell * .25 || Math.abs(D.dy) >= BD.cell * .25) return dragCommit();
    BD.drag = null; BD.sel = BD.sel && BD.sel.r === D.r && BD.sel.c === D.c ? null : { r: D.r, c: D.c }; sfx.tap();
  };
  bd.addEventListener('pointerup', up); bd.addEventListener('pointercancel', up);
}
function dragCommit() {
  const D = BD.drag; if (!D) return; BD.drag = null; BD.sel = null;
  const dr = D.dy ? Math.sign(D.dy) : 0, dc = D.dx ? Math.sign(D.dx) : 0;
  // шарик уже сдвинут пальцем — меняем визуальное место, чтобы обмен продолжился с того же места, без рывка
  const A = BD.grid[D.r][D.c], B = BD.grid[D.r + dr]?.[D.c + dc]; if (!A || !B) return;
  A.x = D.c + D.dx / BD.cell; A.y = D.r + D.dy / BD.cell; B.x = D.c + dc - D.dx / BD.cell * .6; B.y = D.r + dr - D.dy / BD.cell * .6;
  trySwap([D.r, D.c], [D.r + dr, D.c + dc]);
}
// --- добивание: большой ₿ — тянуть вверх ---
function rektBall() { BD.rekt = { dy: 0, dx: 0, t: 0, drag: null, fly: false, fy: 0 }; BD.drag = null; BD.sel = null; BD.hint = null; }
function rektFling() {
  const R = BD.rekt; if (!R || R.fly) return; R.fly = true; R.drag = null; R.vy = -26; sfx.whoosh(true); haptic('heavy');
  setTimeout(() => { rektGo(); }, 260);
}

// --- анимация и отрисовка поля ---
function bdTick(dt) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const b = BD.grid[r]?.[c]; if (!b) continue;
    if (b.sw) { const s2 = 9 * dt; b.x += clamp(c - b.x, -s2, s2); b.y += clamp(r - b.y, -s2, s2); if (b.x === c && b.y === r) b.sw = false; }
    else if (b.y < r) { b.vy += 70 * dt; b.y = Math.min(r, b.y + b.vy * dt); if (b.y >= r) { b.vy = 0; b.land = .12; } }
    else if (b.y > r) { b.y = Math.max(r, b.y - 11 * dt); b.vy = 0; }
    if (b.x !== c) { const d = c - b.x, s = 11 * dt; b.x = Math.abs(d) <= s ? c : b.x + Math.sign(d) * s; }
    if (b.pop) b.pop += dt; if (b.land) b.land = Math.max(0, b.land - dt); if (b.born) b.born += dt;
  }
  for (const p of BD.fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 14 * dt; }
  BD.fx = BD.fx.filter((p) => p.t < p.life);
  for (const m of BD.marks) m.k += dt / .55; BD.marks = BD.marks.filter((m) => m.k < 1);
  BD.shake = Math.max(0, BD.shake - dt);
  if (ST.phase === 'fight' && !BD.busy && !BD.drag) {
    BD.idleT += dt; spawnUltraBall();
    const danger = boss.atk && boss.atk.ph === 'tele' && kai.shield === 0;
    const delay = BD.first ? .6 : danger ? .2 : 3.5;
    if (!BD.hint && BD.idleT > delay && !DEMO) {
      const ms = findMoves(); if (ms.length) {
        const pref = ms.find((m) => m.t === 'U') || (danger && ms.find((m) => m.t === 'G')) || ms.sort((x, y) => y.len - x.len)[0];
        BD.hint = pref; BD.hintT = 0;
      }
    }
    if (BD.hint && danger && BD.hint.t !== 'G' && BD.hint.t !== 'U') { const g2 = findMoves().find((m) => m.t === 'G'); if (g2) { BD.hint = g2; BD.hintT = 0; } }
  }
  if (BD.hint) BD.hintT += dt;
  if (BD.rekt) { const R = BD.rekt; R.t += dt; if (R.fly) { R.fy += R.vy * dt; R.vy -= 30 * dt; } }
}
function drawHand(q, x, y, s) { q.drawImage(SPR.hand, Math.round(x - 4.5 * s), Math.round(y - 1 * s), SPR.hand.width * s, SPR.hand.height * s); }
function bdRender(now) {
  const q = bq, C = BD.cell, s = DPR; q.setTransform(1, 0, 0, 1, 0, 0); q.imageSmoothingEnabled = false;
  q.fillStyle = '#0d0a14'; q.fillRect(0, 0, bd.width, bd.height);
  const sh = BD.shake > 0 ? Math.sin(now / 18) * 4 * BD.shake / .18 : 0;
  q.setTransform(s, 0, 0, s, sh * s, 0);
  // клетки: шахматка тёмных пиксельных плиток
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    q.fillStyle = (r + c) % 2 ? '#141026' : '#1b1530'; q.fillRect(c * C, r * C, C, C);
    q.fillStyle = '#241a3e'; q.fillRect(c * C, r * C, C, 2);
  }
  const lock = ST.phase !== 'fight' && ST.phase !== 'finish';
  // подсветка соседей при перетаскивании — видно, куда можно тянуть
  const D = BD.drag || (BD.bot && BD.bot.drag);
  if (D) {
    q.fillStyle = 'rgba(255,227,154,.12)';
    for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const r = D.r + dr, c = D.c + dc; if (r >= 0 && r < ROWS && c >= 0 && c < COLS) q.fillRect(c * C + 2, r * C + 2, C - 4, C - 4); }
    const tr = D.r + Math.sign(D.dy || 0), tc = D.c + Math.sign(D.dx || 0);
    if (tr !== D.r || tc !== D.c) { q.strokeStyle = '#ffe39a'; q.lineWidth = 3; q.strokeRect(tc * C + 3, tr * C + 3, C - 6, C - 6); }
  }
  if (BD.sel) { q.strokeStyle = '#fff'; q.lineWidth = 3; q.strokeRect(BD.sel.c * C + 2, BD.sel.r * C + 2, C - 4, C - 4); }
  // шарики
  const pad = Math.round(C * .04), size = C - pad * 2;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const b = BD.grid[r]?.[c]; if (!b) continue;
    let x = b.x * C + pad, y = b.y * C + pad, sz = size;
    if (D && D.r === r && D.c === c) { x = c * C + pad + D.dx; y = r * C + pad + D.dy; sz = size * 1.1; x -= size * .05; y -= size * .05; }
    else if (D) { const tr = D.r + Math.sign(D.dy || 0), tc = D.c + Math.sign(D.dx || 0); if (tr === r && tc === c && (tr !== D.r || tc !== D.c)) { x -= D.dx * .6; y -= D.dy * .6; } }
    if (b.land) { const k = b.land / .12; y += k * 2; }
    if (y + sz < 0) continue;
    if (b.pop) {
      const k = b.pop / .17; if (k > 1) continue;
      const g2 = sz * (1 + k * .35); q.globalAlpha = 1 - k * .5; q.drawImage(SPR[b.t], x - (g2 - sz) / 2, y - (g2 - sz) / 2, g2, g2);
      q.globalAlpha = Math.min(1, k * 2.2); q.fillStyle = '#fff'; q.beginPath(); q.arc(x + sz / 2, y + sz / 2, g2 / 2, 0, 7); q.fill(); q.globalAlpha = 1; continue;
    }
    if (b.t === 'U') {   // ₿-шар УЛЬТРА: пульсирующее радужное кольцо
      const t = now / 90, rr = sz * .58 + Math.sin(now / 120) * 2;
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + t * .2; q.fillStyle = ['#ff3bd4', '#3ff6ff', '#ffe39a', '#3cff8a'][(i + (t | 0)) % 4]; q.fillRect(Math.round(x + sz / 2 + Math.cos(a) * rr) - 2, Math.round(y + sz / 2 + Math.sin(a) * rr) - 2, 4, 4); }
      if (b.born && b.born < .4) { q.globalAlpha = 1 - b.born / .4; q.fillStyle = '#fff'; q.fillRect(x - 6, y - 6, sz + 12, sz + 12); q.globalAlpha = 1; }
    }
    q.drawImage(SPR[b.t], Math.round(x), Math.round(y), Math.round(sz), Math.round(sz));
  }
  // искры
  for (const p of BD.fx) { q.fillStyle = p.c; q.globalAlpha = 1 - p.t / p.life; q.fillRect(Math.round(p.x * C) - 2, Math.round(p.y * C) - 2, 4, 4); }
  q.globalAlpha = 1;
  for (const m of BD.marks) {   // метка удара при сборе: растёт и поднимается, потом гаснет
    const S = SPR['m' + m.t], e = Math.min(1, m.k * 4), s2 = Math.round(C * (.5 + .35 * e)), yy = m.y * C - m.k * C * .6;
    q.globalAlpha = m.k > .7 ? (1 - m.k) / .3 : 1; q.drawImage(S, Math.round(m.x * C - s2 / 2), Math.round(yy - s2 / 2), s2, s2);
  }
  q.globalAlpha = 1;
  // подсказка жестом: рука тянет шарик к соседу, оба шарика подсвечены
  const H = BD.hint;
  if (H && ST.phase === 'fight' && !BD.drag) {
    const k = (BD.hintT % 1.2) / 1.2, e = k < .2 ? 0 : k > .75 ? 1 : (k - .2) / .55, ee = e * e * (3 - 2 * e);
    const ax = (H.a[1] + .5) * C, ay = (H.a[0] + .5) * C, bx = (H.b[1] + .5) * C, by = (H.b[0] + .5) * C;
    q.strokeStyle = ((now / 200) | 0) % 2 ? '#ffe39a' : '#f7931a'; q.lineWidth = 3;
    q.strokeRect(H.a[1] * C + 2, H.a[0] * C + 2, C - 4, C - 4); q.strokeRect(H.b[1] * C + 2, H.b[0] * C + 2, C - 4, C - 4);
    // стрелка
    q.fillStyle = '#ffe39a'; const mx = (ax + bx) / 2, my = (ay + by) / 2, dx = Math.sign(bx - ax), dy = Math.sign(by - ay);
    for (let i = -2; i <= 2; i++) { const o = 5 - Math.abs(i) * 2; q.fillRect(Math.round(mx + dx * o + (dy ? i * 3 : 0)) - 2, Math.round(my + dy * o + (dx ? i * 3 : 0)) - 2, 4, 4); }
    drawHand(q, lerp(ax, bx, ee) + 4, lerp(ay, by, ee) + 6, Math.max(2, Math.round(C / 22)));
  }
  if (BD.bot && BD.bot.hand) drawHand(q, BD.bot.hand.x, BD.bot.hand.y, Math.max(2, Math.round(C / 22)));
  // между раундами поле приглушено
  if (lock) { q.fillStyle = 'rgba(13,10,20,.55)'; q.fillRect(0, 0, BD.w, BD.h); }
  // добивание: большой ₿ посередине, стрелки вверх, рука тянет вверх
  if (ST.phase === 'finish' && BD.rekt) {
    const R = BD.rekt; q.fillStyle = 'rgba(13,10,20,.72)'; q.fillRect(0, 0, BD.w, BD.h);
    const rs = Math.round(C * 2.1), cx = BD.w / 2 + R.dx, cy = BD.h * .62 + R.dy + R.fy * C + Math.sin(R.t * 6) * 3;
    if (!R.fly) for (let i = 0; i < 3; i++) {
      const yy = BD.h * .62 - rs * .62 - 16 - i * 16 - ((R.t * 40) % 16); q.fillStyle = i === 0 ? '#ffe39a' : i === 1 ? '#f7931a' : '#ff3bd4';
      for (let j = -3; j <= 3; j++) q.fillRect(Math.round(BD.w / 2 + j * 4) - 2, Math.round(yy + Math.abs(j) * 4) - 2, 4, 4);
    }
    const t = now / 90; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 + t * .15, rr = rs * .56 + Math.sin(now / 100) * 3; q.fillStyle = ['#ff3bd4', '#3ff6ff', '#ffe39a', '#f7931a'][(i + (t | 0)) % 4]; q.fillRect(Math.round(cx + Math.cos(a) * rr) - 3, Math.round(cy + Math.sin(a) * rr) - 3, 6, 6); }
    q.drawImage(SPR.R, Math.round(cx - rs / 2), Math.round(cy - rs / 2), rs, rs);
    if (!R.drag && !R.fly) { const k = (R.t % 1.1) / 1.1; drawHand(q, cx + rs * .22, cy + rs * .18 - k * C * 1.4, Math.max(2, Math.round(C / 20))); }
  }
}

// ---------------- HUD ----------------
function updHud(instant) {
  const setBar = (el, v, max) => {
    const k = clamp(v / max, 0, 1); el.querySelector('.hp').style.transform = `scaleX(${k})`; el.querySelector('.tail').style.transform = `scaleX(${k})`;
    el.querySelector('.tail').style.transition = instant ? 'none' : '';
    el.classList.toggle('low', k < .3 && k > 0);
  };
  setBar($('hpK'), kai.hp, HPMAX); setBar($('hpB'), boss.hp, BHP);
  const t = Math.ceil(ST.t); $('tmr').textContent = t; $('tmr').classList.toggle('hot', t <= 10 && ST.phase === 'fight');
  [...$('pipK').children].forEach((p, i) => p.classList.toggle('on', ST.wins[0] > i)); [...$('pipB').children].forEach((p, i) => p.classList.toggle('on', ST.wins[1] > i));
  $('mFill').style.transform = `scaleX(${kai.meter / 100})`; $('meter').classList.toggle('full', kai.meter >= 100);
  [...$('shields').children].forEach((p, i) => p.classList.toggle('on', kai.shield > i));
  const n = ST.series || 0, txt = n >= 2 ? 'x' + n : ''; if ($('combo').textContent !== txt) $('combo').textContent = txt;
}
function drawIcons() {
  const c = $('mIc').getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(SPR.E, 0, 0, 10, 10);
  const coinNm = (t) => (t === 'G' ? 'DMT-NAT' : t === 'E' ? 'BTC' : COIN[t].name);
  $('legend').innerHTML = TYPES.map((t, i) => { const S = SPR[t]; return `<div><canvas data-b="${t}" width="${S.width}" height="${S.height}"></canvas>${COIN_STYLE ? `<div class="cn">${coinNm(t)}</div>` : ''}<div>${TXT.leg[i]}</div></div>`; }).join('');
  for (const cv2 of document.querySelectorAll('#legend canvas')) cv2.getContext('2d').drawImage(SPR[cv2.dataset.b], 0, 0);
}
// стартовый экран: живая подсказка жестом — рука тянет шарик, собирается ряд, KAI бьёт
const demoQ = $('demoCv').getContext('2d');
function demoRender(now) {
  const q = demoQ, W2 = 168, H2 = 96, C = 24, ox = 12, oy = 12; q.imageSmoothingEnabled = false;
  q.fillStyle = '#1b1530'; q.fillRect(0, 0, W2, H2);
  const k = (now / 2200) % 1;
  const row = ['P', 'P', 'K', 'P'], top = ['K', 'H', 'P', 'G'];
  for (let i = 0; i < 4; i++) { q.fillStyle = i % 2 ? '#141026' : '#241a3e'; q.fillRect(ox + i * C, oy, C, C); q.fillRect(ox + i * C, oy + C, C, C); }
  const e = k < .15 ? 0 : k > .45 ? 1 : (k - .15) / .3, ee = e * e * (3 - 2 * e), pop = k > .5 && k < .62;
  for (let i = 0; i < 4; i++) {
    let tp = top[i], x = ox + i * C, y = oy;
    if (i === 2) { y = oy + ee * C; } q.drawImage(SPR[tp], x + 1, y + 1, C - 2, C - 2);
  }
  for (let i = 0; i < 4; i++) {
    if (i === 2) { const y = oy + C - ee * C; if (!(k > .5)) q.drawImage(SPR.K, ox + i * C + 1, y + 1, C - 2, C - 2); continue; }
    if (k > .5 && i !== 3 && k < .7) { if (pop) { q.fillStyle = '#fff'; q.beginPath(); q.arc(ox + i * C + C / 2, oy + C + C / 2, C / 2, 0, 7); q.fill(); } continue; }
    q.drawImage(SPR[row[i]], ox + i * C + 1, oy + C + 1, C - 2, C - 2);
  }
  if (k < .5) drawHand(q, ox + 2.5 * C + 3, oy + C / 2 + ee * C + 4, 2);
  // справа — мини-KAI бьёт, когда ряд собран
  if (KA.img) {
    const f = KA.by[k > .5 && k < .8 ? 'jab' : 'idle' + (((now / 160) | 0) % 4)] || KA.by.idle0;
    q.drawImage(KA.img, f[2], f[3], f[4], f[5], 118 + f[6] * .45, 92 - f[5] * .45 + f[7] * .45, f[4] * .45, f[5] * .45);
    if (k > .55 && k < .7) { q.fillStyle = '#ffe39a'; for (let i = 0; i < 6; i++) { const a = i * 1.05; q.fillRect(156 + Math.cos(a) * 7, 50 + Math.sin(a) * 7, 3, 3); } }
  }
}
function bindInput() { bindBoard(); }

// ---------------- клип «Поделиться»: последние ~12 с + добивание, 9:16, логотип и ссылка ----------------
const clip = {
  recs: [], on: false, blob: null, url: null, can: !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream) && Q.get('noclip') !== '1', cv: null, q: null, mime: '',
  init() {
    if (!this.can) return;
    this.mime = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || '';
    this.cv = document.createElement('canvas'); this.cv.width = 540; this.cv.height = 960; this.q = this.cv.getContext('2d');
  },
  start() {   // запись идёт кусками по 12 с с нахлёстом — в конце берём кусок, где лучший момент и добивание
    if (!this.can || this.on) return; this.on = true; this.blob = null; this.score = 0; this.spawn();
  },
  spawn() {
    try {
      const st = this.cv.captureStream(30); const tap = core.ac?.__tap; if (tap) for (const t of tap.stream.getAudioTracks()) st.addTrack(t);
      const r = new MediaRecorder(st, this.mime ? { mimeType: this.mime, videoBitsPerSecond: 2500000 } : {}); const rec = { r, chunks: [], t0: performance.now(), score: 0 };
      r.ondataavailable = (e) => { if (e.data.size) rec.chunks.push(e.data); }; r.start(500); this.recs.push(rec);
    } catch { this.can = false; this.on = false; }
  },
  mark(v) { for (const r of this.recs) r.score += v; },
  tick() {
    if (!this.on) return; if ((this.fc = (this.fc || 0) + 1) % 2 === 0) this.draw();
    const now = performance.now(), last = this.recs[this.recs.length - 1];
    if (last && now - last.t0 > 6000 && ST.phase === 'fight') this.spawn();
    while (this.recs.length > 2 && now - this.recs[0].t0 > 13000 && ST.phase === 'fight') { const r = this.recs.shift(); try { r.r.stop(); } catch {} }
  },
  async stop() {
    if (!this.on) return null; this.on = false;
    const now = performance.now(); const best = this.recs.filter((r) => now - r.t0 > 5000).sort((a, b) => a.t0 - b.t0)[0] || this.recs[0];
    const all = this.recs; this.recs = [];
    await Promise.all(all.map((r) => new Promise((ok) => { if (r.r.state === 'inactive') return ok(); r.r.onstop = ok; try { r.r.stop(); } catch { ok(); } })));
    if (!best || !best.chunks.length) return null;
    this.blob = new Blob(best.chunks, { type: (this.mime || 'video/webm').split(';')[0] });
    if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(this.blob); return this.blob;
  },
  draw() {
    const q = this.q, w = 540, h = 960; q.imageSmoothingEnabled = false;
    q.fillStyle = '#0d0a14'; q.fillRect(0, 0, w, h);
    // сцена по центру
    // v2: сцена сверху, поле шариков снизу — в клипе видно, что бой идёт движением шариков
    const sh = 500, sw = Math.round(sh * W / H), ox = Math.round((w - sw) / 2);
    q.drawImage(cv, ox, 128, sw, sh);
    const bh = 236, bw2 = Math.round(bh * BD.w / BD.h); q.drawImage(bd, Math.round((w - bw2) / 2), 630, bw2, bh);
    // полосы жизни
    const bar = (x, k, col, al) => { q.fillStyle = '#f4f5ff'; q.fillRect(x, 92, 220, 22); q.fillStyle = '#1b1530'; q.fillRect(x + 3, 95, 214, 16); q.fillStyle = col; const ww = Math.round(214 * clamp(k, 0, 1)); q.fillRect(al ? x + 3 + 214 - ww : x + 3, 95, ww, 16); };
    bar(30, kai.hp / HPMAX, '#f7931a', 0); bar(290, boss.hp / BHP, '#3cff8a', 1);
    q.font = '24px Px'; q.textAlign = 'left'; q.fillStyle = '#f7931a'; q.fillText('KAI', 30, 84); q.textAlign = 'right'; q.fillStyle = '#3cff8a'; q.fillText(TXT.bossShort, 510, 84);
    q.textAlign = 'center'; q.font = '32px Px'; q.fillStyle = '#f7931a'; q.fillText('BITCOIN HUNTERS', w / 2, 46);
    const bg = $('big').querySelector('.t'); if (bg) { q.font = bg.classList.contains('rekt') ? '128px Px' : '64px Px'; q.fillStyle = '#ff3bd4'; q.fillText(bg.textContent, w / 2 + 5, 380 + 5); q.fillStyle = '#f4f5ff'; q.fillText(bg.textContent, w / 2, 380); }
    q.fillStyle = '#1b1530'; q.fillRect(0, 870, w, 90); q.fillStyle = '#ff3bd4'; q.fillRect(0, 870, w, 3);
    q.font = '24px Px'; q.fillStyle = '#ffe39a'; q.fillText('▶ t.me/' + BOT, w / 2, 908); q.font = '16px Px'; q.fillStyle = '#9095aa'; q.fillText('KAI · t.me/' + TGCH, w / 2, 938);
  },
};

// ---------------- конец боя ----------------
async function endMatch(win, wasRekt) {
  ST.phase = 'over'; music.stop(.8);
  await new Promise((r) => setTimeout(r, 900));
  const blob = await clip.stop();
  $('res').textContent = win ? (wasRekt ? 'REKT' : TXT.win) : TXT.lose; $('res').className = win ? '' : 'lose';
  $('resS').textContent = win ? (wasRekt ? TXT.resW : TXT.resK) : TXT.resL;
  const s = { ...ST.stats, time: Math.round(ST.stats.time) };
  $('stats').innerHTML = TXT.stats(s).map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('');
  const v = $('clipV');
  if (blob) { v.src = clip.url; v.style.display = 'block'; v.play().catch(() => {}); $('note').textContent = TXT.clipOk; $('saveBtn').style.display = ''; }
  else { v.style.display = 'none'; $('note').textContent = clip.can ? '' : TXT.noClip; $('saveBtn').style.display = 'none'; }
  $('end').classList.add('on');
  if (!win) say('lose', true);
  try { localStorage.setItem('bh_duel', JSON.stringify({ wins: (JSON.parse(localStorage.getItem('bh_duel') || '{}').wins || 0) + (win ? 1 : 0), at: Date.now() })); } catch {}
  window.__duelOver = { win, rekt: !!wasRekt, clip: !!blob, stats: s };
}
async function share() {
  const link = `https://t.me/${BOT}?start=duel`;
  const f = clip.blob ? new File([clip.blob], 'bitcoin-hunters-rekt.' + (clip.blob.type.includes('mp4') ? 'mp4' : 'webm'), { type: clip.blob.type }) : null;
  try { if (f && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], text: TXT.shareTxt + ' ' + link }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  const u = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(TXT.shareTxt)}`;
  if (tg?.openTelegramLink) tg.openTelegramLink(u); else open(u, '_blank');
}
function saveClip() {
  if (!clip.url) return; const a = document.createElement('a'); a.href = clip.url; a.download = 'bitcoin-hunters-rekt.' + (clip.blob.type.includes('mp4') ? 'mp4' : 'webm'); document.body.appendChild(a); a.click(); a.remove();
  $('note').textContent = TXT.saved;
}

// ---------------- KAI-автопилот (?demo=1 — видео для владельца): тянет шарики «пальцем», как игрок ----------------
const bot = { t: 0, next: 0 };
function botScore(m) {
  if (m.t === 'U') return 100;
  const danger = boss.atk && boss.atk.ph === 'tele' && kai.shield === 0;
  let s = m.len * 10 + (m.n || 1) * 3 + rnd() * 6;
  if (m.t === 'P' || m.t === 'K') s += 8;
  if (m.t === 'G') s += danger ? 40 : kai.shield >= 2 ? -20 : 0;
  if (m.t === 'H') s += kai.hp < 450 ? 25 : kai.hp > 850 ? -25 : -5;
  if (m.t === 'E') s += 4;
  return s;
}
function botTick(dt) {
  bot.t += dt;
  const B = BD.bot;
  if (B) {   // идёт жест: рука тянет шарик
    B.t += dt; const C = BD.cell, k = clamp((B.t - .18) / .3, 0, 1), ee = k * k * (3 - 2 * k);
    if (B.rekt) {
      const R = BD.rekt; if (!R) { BD.bot = null; return; }
      B.hand = { x: BD.w / 2 + 6, y: BD.h * .62 + 10 - ee * C * 1.6 }; R.dy = -ee * C * 1.5;
      if (k >= 1) { BD.bot = null; rektFling(); }
      return;
    }
    const m = B.m, ax = (m.a[1] + .5) * C, ay = (m.a[0] + .5) * C, bx = (m.b[1] + .5) * C, by = (m.b[0] + .5) * C;
    B.hand = { x: lerp(ax, bx, ee * .6) + 4, y: lerp(ay, by, ee * .6) + 6 };
    B.drag = { r: m.a[0], c: m.a[1], dx: (bx - ax) * ee * .6, dy: (by - ay) * ee * .6 };
    if (k >= 1) { const D = B.drag; BD.bot = null; BD.drag = D; D.sx = 0; D.sy = 0; dragCommit(); bot.next = bot.t + .35 + rnd() * .35; }
    return;
  }
  if (ST.phase === 'finish') { if (ST.pt > .8 && BD.rekt && !BD.rekt.fly) BD.bot = { t: 0, rekt: true }; return; }
  if (ST.phase !== 'fight' || BD.busy || bot.t < bot.next) return;
  const ms = findMoves(); if (!ms.length) return;
  ms.forEach((m) => (m.s = botScore(m))); ms.sort((a, b) => b.s - a.s);
  BD.bot = { t: 0, m: ms[0] };
}

// ---------------- цикл ----------------
let last = 0;
function loop(now) {
  const dtR = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (ST.phase !== 'menu') {
    if (slowT > 0) { slowT -= dtR; if (slowT <= 0) tsTarget = 1; }
    tscale = lerp(tscale, tsTarget, 1 - Math.pow(.02, dtR));
    let dt = dtR * tscale;
    if (hitstop > 0) { hitstop -= dtR; dt = 0; }
    if (DEMO) botTick(dtR);
    if (dt > 0) update(dt);
    fxTick(dtR * (tscale < .5 ? tscale * 2 : 1));
    bdTick(dtR);
    camTick(dtR); render(now); bdRender(now); updHud(); clip.tick();
    $('flash').style.opacity = 0;
  } else if ($('start').classList.contains('on')) demoRender(now);
  requestAnimationFrame(loop);
}
function startMatch() {
  $('start').classList.remove('on'); $('end').classList.remove('on');
  ST.round = 1; ST.wins = [0, 0]; ST.stats = { combos: 0, best: 0, parry: 0, time: 0, chain: 0 }; kai.meter = 0; kai.shield = 0; rekt = null; ultra = null;
  BD.first = true; BD.busy = false; BD.bot = null; fillBoard();
  resize(); core.ensure('sfx'); startRound(); clip.start();
}

// ---------------- старт ----------------
function fillTexts() {
  for (const el of document.querySelectorAll('[data-t]')) { const v = TXT[el.dataset.t]; if (typeof v === 'string') el.textContent = v; }
  $('bossNm').innerHTML = `<b>${TXT.bossShort}</b>`;
  for (const id of ['fullLnk', 'fullLnk2']) $(id).href = FULL + location.search.replace(/demo=1&?/, '') + location.hash;
  const snd = () => { $('sndBtn').textContent = TXT.snd(sfx.on); }; snd();
  $('sndBtn').onclick = () => { const on = !sfx.on; sfx.setOn(on); music.setOn(on); snd(); };
}
function drawVs() {
  const k = $('vsK').getContext('2d'), f = KA.by.win || KA.by.idle0; k.imageSmoothingEnabled = false; k.clearRect(0, 0, 80, 128);
  k.drawImage(KA.img, f[2], f[3], f[4], f[5], Math.round(40 - f[4] / 2), 128 - f[5], f[4], f[5]);
  const b = $('vsB').getContext('2d'); b.imageSmoothingEnabled = false; b.clearRect(0, 0, 150, 160);
  b.drawImage(BS.img, 16, 14, 144, 162, 0, 0, 144 * .98, 160);
}
async function boot() {
  try { tg?.ready(); tg?.expand(); tg?.disableVerticalSwipes?.(); tg?.setHeaderColor?.('#0d0a14'); tg?.setBackgroundColor?.('#0d0a14'); tg?.setBottomBarColor?.('#0d0a14'); } catch {}
  buildSprites(); fillTexts(); drawIcons(); bindInput(); clip.init();
  try { await Promise.all([document.fonts.load('16px Px'), document.fonts.load('16px Px', 'АБВ')]); } catch {}
  await loadArt(); buildBg(); resize(); drawVs(); voLoad();
  for (let i = 0; i < 60; i++) rain.push({ x: rnd() * 1200, y: rnd() * 900 });
  resetFighters(); camX = 0; camZ = 1;
  $('goBtn').onclick = () => { core.ensure('sfx'); sfx.go(); startMatch(); };
  $('againBtn').onclick = () => { sfx.tap(); startMatch(); };
  $('shareBtn').onclick = share; $('saveBtn').onclick = saveClip;
  requestAnimationFrame(loop);
  window.__duel = { ac: () => core.ac, demo(v, hp) { DEMO = !!v; BHP = hp || (DEMO ? 700 : 1400); }, ST, kai, boss, BD, findMoves, trySwap, start: startMatch, rektGo, clip, get rekt() { return rekt; } };
  window.__ready = true;
  if (DEMO || Q.get('auto') === '1') setTimeout(startMatch, 400);
}
boot();
