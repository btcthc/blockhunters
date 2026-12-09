// Bitcoin Hunters — срез «один бой» (10.12.2026, решение владельца 09.12, спецификация game/СРЕЗ-ФАЙТИНГ.md).
// KAI против «Печатного Станка», 2 раунда по 50 с (при 1:1 — решающий 3-й). Телефон одной рукой: РУКА, НОГА, БЛОК (держать), СПЕЦ;
// 3 нажатия = комбо, полная шкала = УЛЬТРА; свайп по сцене: → рывок, ← отскок, ↑ прыжок, ↓ подсечка.
// Вес удара: стоп-кадр 60–110 мс, тряска, искры, цифры урона, приближение камеры, замедление на последнем ударе.
// Добивание «REKT»: Станок рассыпается на сатоши, их засасывает в блок цепочки, блок подтверждён. Всё своё — ничего из чужих игр.
// Кадры: KAI — атлас v26 media/px/kai-117 (+json), Станок — лист media/px/boss-brrr-160.png (6 кадров 176×176: дыхание ×4, атака, урон).
// Звук — sfx.js/music.js игры, реплики KAI — media/duel/vo-*.mp3 (game/tools/duel_voice.py). Клип «Поделиться» — MediaRecorder, 9:16.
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
  ru: { P: 'РУКА', K: 'НОГА', G: 'БЛОК', Gs: 'ДЕРЖИ', S: 'СПЕЦ', Ss: '₿-ЗАРЯД', go: 'В БОЙ', full: 'Вся игра ›', share: 'Поделиться', save: 'Скачать клип',
    again: 'Реванш', boss: 'ПЕЧАТНЫЙ СТАНОК', bossTag: 'печатает деньги из воздуха', kaiTag: 'охотник за биткоином', bossShort: 'СТАНОК',
    round: (n) => (n === 3 ? 'РЕШАЮЩИЙ' : 'РАУНД ' + n), fight: 'ПОГНАЛИ!', time: 'ВРЕМЯ!', ko: 'K.O.', rWin: 'РАУНД ЗА KAI', rLose: 'РАУНД ЗА СТАНКОМ',
    finish: 'ЖМИ REKT!', ultra: 'УЛЬТРА', rekt: 'REKT', win: 'ПОБЕДА', lose: 'REKT… ТЕБЯ', snd: (on) => (on ? 'Звук: вкл' : 'Звук: выкл'),
    how: [['РУКА ×3', 'комбо'], ['НОГА ×3', 'комбо'], ['свайп ↑', 'прыжок'], ['свайп →', 'рывок'], ['БЛОК', 'держи'], ['шкала', 'УЛЬТРА']],
    swipe: 'свайп: ← → прыжок ↑ подсечка ↓',
    stats: (s) => [['Комбо', s.combos], ['Лучшая серия', s.best + ' уд.'], ['Парирования', s.parry], ['Время', s.time + ' с']],
    resW: 'Станок рассыпался на сатоши', resK: 'Станок остановлен', resL: 'Станок напечатал тебе проблем',
    shareTxt: 'Я разнёс Печатный Станок в BITCOIN HUNTERS 💥 Попробуй сам:', noClip: 'Клип не записался на этом телефоне — делимся ссылкой',
    clipOk: 'Клип 9:16 готов: лучший момент + добивание', saved: 'Клип сохранён' },
  en: { P: 'PUNCH', K: 'KICK', G: 'BLOCK', Gs: 'HOLD', S: 'SPECIAL', Ss: '₿-BLAST', go: 'FIGHT', full: 'Full game ›', share: 'Share', save: 'Save clip',
    again: 'Rematch', boss: 'MONEY PRINTER', bossTag: 'prints money out of thin air', kaiTag: 'bitcoin hunter', bossShort: 'PRINTER',
    round: (n) => (n === 3 ? 'FINAL ROUND' : 'ROUND ' + n), fight: "LET'S GO!", time: 'TIME!', ko: 'K.O.', rWin: 'KAI TAKES IT', rLose: 'PRINTER TAKES IT',
    finish: 'SMASH REKT!', ultra: 'ULTRA', rekt: 'REKT', win: 'VICTORY', lose: 'YOU GOT REKT', snd: (on) => (on ? 'Sound: on' : 'Sound: off'),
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
  const r = $('stage').getBoundingClientRect(); DPR = Math.min(2, window.devicePixelRatio || 1);   // пиксель-арт: плотности 2 хватает, на 3 — лишняя работа
  W = r.width; H = r.height; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  Z0 = Math.min(H / 300, W / 290);   // видно ~290 пикселей арта по ширине — бойцам не тесно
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
const ROUND_T = 50, CD = 98;            // длина раунда (с), дистанция вплотную (центр KAI — центр Станка)
const XMIN = -250, XMAX = 250;
const HPMAX = 1000; let BHP = DEMO ? 820 : 1250;
const ST = { phase: 'menu', round: 1, wins: [0, 0], t: ROUND_T, pt: 0, stats: { combos: 0, best: 0, parry: 0, time: 0, chain: 0 }, t0: 0 };
const kai = {}, boss = {};
let shots = [], fx = [], nums = [], coins = [], waves = [], rain = [];
let hitstop = 0, tscale = 1, tsTarget = 1, slowT = 0, shake = 0, zoomK = 0, flashA = 0, dark = 0, camX = 0, camZ = 1, camFocus = null, camY = 0;
let speedLines = 0;

function resetFighters() {
  Object.assign(kai, { x: -78, y: 0, vy: 0, vx: 0, st: 'idle', anim: null, ai: 0, at: 0, fr: 'idle0', hp: HPMAX, show: HPMAX, meter: kai.meter || 0, chain: '', chainT: 0, queue: null,
    block: false, blockT: 0, hurtT: 0, inv: 0, flash: 0, flashC: 'white', air: false, cdS: 0, mv: null, hitDone: false, idleT: 0, lastHit: 0 });
  Object.assign(boss, { x: 82, y: 0, vy: 0, vx: 0, st: 'idle', t: 0, fr: 0, hp: BHP, show: BHP, flash: 0, flashC: 'white', stun: 0, sx: 1, sy: 1, rot: 0, guard: 0,
    atk: null, think: 1.1, qe: false, tele: 0, air: false, dizzy: 0, gone: false, juggle: 0, hits: 0 });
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
function press(b) {
  if (ST.phase === 'finish' && b === 'S') return rektGo();
  if (ST.phase !== 'fight') return;
  if (b === 'G') return;
  const busy = kai.st === 'hurt' || kai.st === 'down' || kai.st === 'ultra' || kai.st === 'ko' || kai.st === 'dash';
  if (busy) return;
  if (b === 'S') {
    if (kai.meter >= 100) return ultraGo();
    if (kai.cdS > 0 || kai.air) return;
    kai.cdS = 2.4; kai.chain = ''; return startMove('spec');
  }
  if (kai.air) { if (kai.st !== 'atk') startMove(b === 'K' ? 'flyK' : 'slam'); return; }
  if (kai.block) return;
  if (kai.st === 'atk') { kai.queue = b; return; }
  doChain(b);
}
function doChain(b) {
  if (kai.chainT <= 0 || kai.chain.length >= 3) kai.chain = '';
  kai.chain += b; kai.chainT = .75;
  const name = CHAIN[kai.chain] || (b === 'P' ? 'jab' : 'kick');
  startMove(name);
  if (kai.chain.length >= 3) { kai.chainEnd = true; } else kai.chainEnd = false;
}
function swipe(dir) {
  if (ST.phase !== 'fight') return;
  if (kai.st === 'hurt' || kai.st === 'down' || kai.st === 'ultra' || kai.st === 'ko' || kai.air) return;
  if (kai.st === 'atk' && kai.ai < 1) return;
  if (dir === 'down') { kai.chain = ''; return startMove('sweep'); }
  if (dir === 'up') { kai.air = true; kai.vy = -430; kai.vx = 70; kai.st = 'air'; kai.fr = 'crouch'; kai.anim = null; sfx.whoosh(false); return; }
  kai.st = 'dash'; kai.dashT = .2; kai.vx = dir === 'right' ? 520 : -380; kai.fr = dir === 'right' ? 'run' : 'idle~run'; kai.anim = null; sfx.whoosh(false);
}
function setBlock(on) {
  if (on && !kai.block) kai.blockT = performance.now();
  kai.block = !!on;
}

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
function num(x, y, v, big, col) { nums.push({ x, y, v: String(v), t: 0, big, col: col || (big ? '#ffe39a' : '#fff') }); }
function memeMsg(text, kind) {
  const box = $('memes'); while (box.children.length) box.firstChild.remove();
  const d = document.createElement('div'); d.className = 'meme ' + (kind || ''); d.textContent = text; box.appendChild(d); setTimeout(() => d.remove(), 1450);
}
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
  if (boss.hp > 0 && boss.armor > 0 && boss.atk && !mv.fin && !ex?.ultra) { boss.sx = .95; }
  else if (boss.hp > 0) {
    boss.atk = null; boss.tele = 0;
    boss.st = 'hurt'; boss.stun = (mv.stun || 300) / 1000; boss.sx = .9; boss.sy = 1.08;
    if (mv.launch || (boss.y < -10 && mv.air !== 1)) { boss.vy = -360; boss.air = true; boss.juggle++; }
    else if (boss.air) { boss.vy = Math.min(boss.vy, -120); }
    boss.vx = (mv.kb || 10) * 9;
  }
  kai.meter = Math.min(100, kai.meter + (big ? 8 : 4));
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
  if (kai.block && !kai.air) {
    if (now - kai.blockT < 220) {   // парирование: нажал блок прямо перед ударом
      ST.stats.parry++; memeMsg(MEME.parry, 'k'); say('parry'); sfx.block(); burst(hx + 10, hy, 12, true, '#3ff6ff');
      hitstop = .12; doShake(5); kai.meter = Math.min(100, kai.meter + 15); boss.st = 'hurt'; boss.stun = .7; boss.atk = null; boss.tele = 0; boss.flash = .12; boss.flashC = 'cyan';
      kai.blockT = 0; return 'parry';
    }
    const d = Math.round(dmg * (kind === 'wave' ? .45 : .15));
    kai.hp = Math.max(0, kai.hp - d); sfx.bossHit(true); burst(hx + 8, hy, 6, false, '#3ff6ff'); num(hx, hy - 20, '-' + d, false, '#3ff6ff');
    kai.x -= 14; hitstop = .05; doShake(2); kai.meter = Math.min(100, kai.meter + 3);
    if (kai.hp <= 0) roundKO('kai'); return 'block';
  }
  kai.hp = Math.max(0, kai.hp - dmg); kai.flash = .14; kai.flashC = 'red';
  sfx.bossHit(false); burst(hx, hy, 12, true, pick(['#ff2850', '#ffb547'])); num(hx, hy - 20, '-' + dmg, true, '#ff6b81');
  hitstop = .09; doShake(8); doFlash(.12); haptic('heavy');
  kai.st = 'hurt'; kai.hurtT = .34; kai.anim = null; kai.fr = 'hurt'; kai.vx = -260; kai.inv = .55; kai.chain = ''; kai.queue = null;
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
  chomp: { tele: .46, act: .14, rec: .45 },
  bills: { tele: .42, act: .55, rec: .5 },
  stomp: { tele: .5, act: .35, rec: .55 },
  qe:    { tele: .7, act: 1.3, rec: .7 },
};
function bossThink(dt) {
  const gap = boss.x - kai.x - CD;
  const r2 = ST.round >= 2, agg = r2 ? .85 : .65;
  boss.think -= dt;
  // ходьба к KAI / держит дистанцию
  const want = r2 ? 14 : 24;
  if (gap > want + 50) boss.vx = -(r2 ? 70 : 55); else if (gap < 0) boss.vx = 30; else boss.vx = 0;
  if (boss.think > 0) return;
  boss.think = (r2 ? .5 : .7) + rnd() * (r2 ? .5 : .7);
  if (boss.qeNext) { boss.qeNext = false; return bossStart('qe'); }
  if (rnd() > agg) { if (rnd() < .35) { boss.guard = .9; memeMsg(MEME.guard, 'b'); } return; }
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
  resetFighters(); shots = []; waves = []; coins = []; ST.t = ROUND_T; ST.phase = 'intro'; ST.pt = 0;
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
  setBtnS(); haptic('heavy');
  ST.finTimer = setTimeout(() => { if (ST.phase === 'finish') { bigMsg(TXT.ko, TXT.rWin); sfx.ko(); kai.fr = 'win'; kai.st = 'win'; boss.gone = false; ST.phase = 'done'; setTimeout(() => endMatch(true, false), 1800); } }, DEMO ? 2600 : 3600);
}

// ---------------- добивание REKT: Станок рассыпается на сатоши и уходит в блок ----------------
let rekt = null;
function rektGo() {
  if (ST.phase !== 'finish') return;
  clearTimeout(ST.finTimer); ST.phase = 'rekt'; ST.pt = 0; bigMsg(''); setBtnS();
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
      const mv = MV[kai.mv]; const ok = kaiHits(mv, kai.mv === 'throw' && kai.ai === 1 ? { k: .5 } : null);
      if (!ok && !mv.air) { kai.whiff = .2; }
      if (kai.mv === 'throw' && kai.ai > 1) {}
      kai.hitDone = true;
      if (kai.chainEnd && mv.fin) { kai.chain = ''; ST.stats.chain = ok ? ST.stats.chain : 0; }
    }
    if (s[2] === 'orb') { shots.push({ k: 'orb', x: kai.x + 34, y: -74, vx: 330, t: 0, dmg: 85 }); sfx.blast(); doShake(3); memeMsg(MEME.orb, 'k'); }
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
    if (kai.st === 'atk' && kai.queue && kai.hitDone && kai.anim) { const b = kai.queue; kai.queue = null; kai.st = 'idle'; doChain(b); }
    if (!kai.anim && kai.st === 'atk') { kai.st = kai.air ? 'air' : 'idle'; if (kai.queue && !kai.air) { const b = kai.queue; kai.queue = null; doChain(b); } }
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
  if (kai.st === 'idle' && !kai.landT) {
    if (kai.block && ST.phase === 'fight') kai.fr = 'block';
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
  if (ST.phase === 'finish') { tx = (kai.x + boss.x) / 2 + 10; tz = 1.22; }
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
  if (kai.block && kai.st === 'idle' && ST.phase === 'fight') {   // щит блока
    const t = performance.now() / 80; g.fillStyle = '#3ff6ff';
    for (let i = 0; i < 9; i++) { const yy = -104 + i * 11; g.globalAlpha = .45 + .4 * ((i + (t | 0)) % 2); g.fillRect(Math.round(kai.x + 34), Math.round(kai.y + yy), 3, 8); }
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
    if (hint && ST.round === 1 && !DEMO) { g.font = '16px Px'; g.textAlign = 'center'; g.fillStyle = '#ffe39a'; g.fillText(hint, Math.round(kai.x + 4), Math.round(kai.y - 132)); }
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

// ---------------- HUD и кнопки ----------------
function updHud(instant) {
  const setBar = (el, v, max, show) => {
    const k = clamp(v / max, 0, 1); el.querySelector('.hp').style.transform = `scaleX(${k})`; el.querySelector('.tail').style.transform = `scaleX(${k})`;
    if (instant) el.querySelector('.tail').style.transition = 'none'; else el.querySelector('.tail').style.transition = '';
    el.classList.toggle('low', k < .3 && k > 0); void show;
  };
  setBar($('hpK'), kai.hp, HPMAX); setBar($('hpB'), boss.hp, BHP);
  const t = Math.ceil(ST.t); $('tmr').textContent = t; $('tmr').classList.toggle('hot', t <= 10 && ST.phase === 'fight');
  [...$('pipK').children].forEach((p, i) => p.classList.toggle('on', ST.wins[0] > i)); [...$('pipB').children].forEach((p, i) => p.classList.toggle('on', ST.wins[1] > i));
  $('mFill').style.transform = `scaleX(${kai.meter / 100})`; $('meter').classList.toggle('full', kai.meter >= 100);
  const ch = kai.chainT > 0 ? kai.chain.length : 0; [...$('chain').children].forEach((p, i) => p.classList.toggle('on', ch > i));
  $('sCd').style.transform = `scaleY(${kai.meter >= 100 ? 0 : kai.cdS / 2.4})`;
  $('rnd').textContent = TXT.round(ST.round);
  setBtnS();
}
let sMode = '';
function setBtnS() {
  const m = ST.phase === 'finish' ? 'rekt' : kai.meter >= 100 ? 'ultra' : 'spec'; if (m === sMode) return; sMode = m;
  const b = document.querySelector('.bt.s'); b.classList.toggle('ultra', m === 'ultra'); b.classList.toggle('rekt', m === 'rekt');
  $('sLb').textContent = m === 'rekt' ? 'REKT' : m === 'ultra' ? TXT.ultra : TXT.S; $('sSm').textContent = m === 'rekt' ? '!!!' : m === 'ultra' ? 'NUMBER GO UP' : TXT.Ss;
}
function drawIcons() {
  const P = { P: ['..XXXX..', '.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..XXXX..'], K: ['....XX..', '....XX..', '...XX...', '..XX....', 'XXXXX...', 'XXXXX...'],
    G: ['XXXXXXXX', 'X.XXXX.X', 'X.XXXX.X', '.X.XX.X.', '..XXXX..', '...XX...'], S: ['...XX...', '..XXX...', '.XXXXXX.', '...XXX..', '...XX...', '..XX....'] };
  for (const c of document.querySelectorAll('canvas.ic')) {
    const q = c.getContext('2d'), rows = P[c.dataset.ic]; q.clearRect(0, 0, 14, 12);
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'X') { q.fillStyle = '#0d0a14'; q.fillRect(3 + x, 3 + y, 1, 1); q.fillStyle = '#ffe39a'; q.fillRect(2 + x, 2 + y, 1, 1); } }));
  }
}
function bindInput() {
  for (const b of document.querySelectorAll('.bt')) {
    const k = b.dataset.b;
    const down = (e) => { e.preventDefault(); b.classList.add('dn'); core.ensure('sfx'); if (k === 'G') setBlock(true); else press(k); };
    const up = (e) => { e.preventDefault(); b.classList.remove('dn'); if (k === 'G') setBlock(false); };
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  }
  // свайпы — по сцене и по пустому месту пульта
  let sx = 0, sy = 0, st = 0, on = false;
  const zone = (el) => {
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('.bt')) return; on = true; sx = e.clientX; sy = e.clientY; st = performance.now(); });
    el.addEventListener('pointermove', (e) => {
      if (!on) return; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.hypot(dx, dy) > 26) { on = false; swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'up' : 'down'); }
    });
    el.addEventListener('pointerup', () => { if (on && performance.now() - st < 250 && ST.phase === 'finish') rektGo(); on = false; });
  };
  zone($('stage')); zone($('pad'));
  const KM = { j: 'P', z: 'P', k: 'K', x: 'K', i: 'S', c: 'S', ' ': 'S' };
  addEventListener('keydown', (e) => {
    if (e.repeat) return; const key = e.key.toLowerCase(); core.ensure('sfx');
    if (KM[key]) press(KM[key]); else if (key === 'l' || key === 'shift') setBlock(true);
    else if (key === 'arrowright' || key === 'd') swipe('right'); else if (key === 'arrowleft' || key === 'a') swipe('left');
    else if (key === 'arrowup' || key === 'w') swipe('up'); else if (key === 'arrowdown' || key === 's') swipe('down');
  });
  addEventListener('keyup', (e) => { const key = e.key.toLowerCase(); if (key === 'l' || key === 'shift') setBlock(false); });
}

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
    const sh = 720, sw = Math.round(sh * W / H), ox = Math.round((w - sw) / 2);
    q.drawImage(cv, ox, 130, sw, sh);
    // полосы жизни
    const bar = (x, k, col, al) => { q.fillStyle = '#f4f5ff'; q.fillRect(x, 92, 220, 22); q.fillStyle = '#1b1530'; q.fillRect(x + 3, 95, 214, 16); q.fillStyle = col; const ww = Math.round(214 * clamp(k, 0, 1)); q.fillRect(al ? x + 3 + 214 - ww : x + 3, 95, ww, 16); };
    bar(30, kai.hp / HPMAX, '#f7931a', 0); bar(290, boss.hp / BHP, '#3cff8a', 1);
    q.font = '24px Px'; q.textAlign = 'left'; q.fillStyle = '#f7931a'; q.fillText('KAI', 30, 84); q.textAlign = 'right'; q.fillStyle = '#3cff8a'; q.fillText(TXT.bossShort, 510, 84);
    q.textAlign = 'center'; q.font = '32px Px'; q.fillStyle = '#f7931a'; q.fillText('BITCOIN HUNTERS', w / 2, 46);
    // мем-подпись поверх (как в игре)
    const m = $('memes').lastChild; if (m) { q.font = '24px Px'; const tw = q.measureText(m.textContent).width + 24; q.fillStyle = '#0d0a14'; q.fillRect(w / 2 - tw / 2, 150, tw, 34); q.strokeStyle = '#f4f5ff'; q.lineWidth = 3; q.strokeRect(w / 2 - tw / 2, 150, tw, 34); q.fillStyle = '#ffe39a'; q.fillText(m.textContent, w / 2, 176); }
    const bg = $('big').querySelector('.t'); if (bg) { q.font = bg.classList.contains('rekt') ? '128px Px' : '64px Px'; q.fillStyle = '#ff3bd4'; q.fillText(bg.textContent, w / 2 + 5, 470 + 5); q.fillStyle = '#f4f5ff'; q.fillText(bg.textContent, w / 2, 470); }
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

// ---------------- KAI-автопилот (?demo=1 — видео для владельца) ----------------
const bot = { t: 0, plan: [], next: 0 };
const PLANS = [['P', 'P', 'P'], ['K', 'K', 'K'], ['P', 'P', 'K'], ['K', 'K', 'P'], ['down'], ['up', 'K'], ['S'], ['P', 'P', 'P'], ['K', 'K', 'K']];
let planI = 0;
function botTick(dt) {
  bot.t += dt;
  if (ST.phase === 'finish') { if (ST.pt > .9 && !bot.rk) { bot.rk = 1; flashBtn('S'); rektGo(); } return; }
  bot.rk = 0;
  if (ST.phase !== 'fight') return;
  const gap = boss.x - kai.x - CD;
  // защита: на замах — блок (иногда парирование), на волну и купюры — прыжок
  if (boss.atk && boss.atk.ph === 'tele') {
    if (boss.atk.miss === undefined) boss.atk.miss = rnd() < .3;
    if (boss.atk.miss) return;
    const k = boss.atk.k, left = BATK[k].tele - boss.atk.t;
    if ((k === 'stomp' || k === 'qe') && left < .12 && !kai.air && kai.st !== 'atk') { if (!bot.blk) { bot.blk = 1; setBlock(true); flashBtn('G'); } }
    else if (k === 'chomp' && left < .16 && !bot.blk && kai.st !== 'atk') { bot.blk = 1; setBlock(true); flashBtn('G'); }
    else if (k === 'bills' && left < .1 && !kai.air && kai.st !== 'atk') { swipe('up'); }
    return;
  }
  if (waves.length && waves[0].x - kai.x < 120 && !kai.air && kai.st !== 'atk') { setBlock(false); bot.blk = 0; swipe('up'); return; }
  if (shots.some((s) => s.k === 'bill' && s.x - kai.x < 140) && !kai.air) { if (!bot.blk) { bot.blk = 1; setBlock(true); flashBtn('G'); } return; }
  if (bot.blk && !(boss.atk)) { bot.blk = 0; setBlock(false); }
  if (bot.blk) return;
  if (kai.meter >= 100 && gap < 80 && boss.st !== 'atk') { flashBtn('S'); press('S'); return; }
  if (bot.t < bot.next) return;
  if (!bot.plan.length) { bot.plan = [...PLANS[planI++ % PLANS.length]]; if (gap > 90 && bot.plan[0] !== 'S') bot.plan.unshift('right'); }
  const a = bot.plan.shift();
  if (a === 'right' || a === 'up' || a === 'down') swipe(a); else { flashBtn(a); press(a); }
  bot.next = bot.t + (bot.plan.length ? .2 : .55 + rnd() * .35);
}
function flashBtn(k) { const b = document.querySelector(`.bt[data-b="${k}"]`); if (!b) return; b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), k === 'G' ? 380 : 120); }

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
    camTick(dtR); render(now); updHud(); clip.tick();
    $('flash').style.opacity = 0;
  }
  requestAnimationFrame(loop);
}
function startMatch() {
  $('start').classList.remove('on'); $('end').classList.remove('on');
  ST.round = 1; ST.wins = [0, 0]; ST.stats = { combos: 0, best: 0, parry: 0, time: 0, chain: 0 }; kai.meter = 0; rekt = null; ultra = null; sMode = '';
  resize(); core.ensure('sfx'); startRound(); clip.start();
}

// ---------------- старт ----------------
function fillTexts() {
  for (const el of document.querySelectorAll('[data-t]')) { const v = TXT[el.dataset.t]; if (typeof v === 'string') el.textContent = v; }
  $('bossNm').innerHTML = `<b>${TXT.bossShort}</b>`;
  $('how').innerHTML = TXT.how.map(([a, b]) => `<span>${a}</span><div>${b}</div>`).join('');
  $('sw').textContent = TXT.swipe;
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
  fillTexts(); drawIcons(); bindInput(); clip.init();
  try { await Promise.all([document.fonts.load('16px Px'), document.fonts.load('16px Px', 'АБВ')]); } catch {}
  await loadArt(); buildBg(); resize(); drawVs(); voLoad();
  for (let i = 0; i < 60; i++) rain.push({ x: rnd() * 1200, y: rnd() * 900 });
  resetFighters(); camX = 0; camZ = 1;
  $('goBtn').onclick = () => { core.ensure('sfx'); sfx.go(); startMatch(); };
  $('againBtn').onclick = () => { sfx.tap(); startMatch(); };
  $('shareBtn').onclick = share; $('saveBtn').onclick = saveClip;
  requestAnimationFrame(loop);
  window.__duel = { ac: () => core.ac, demo(v) { DEMO = !!v; BHP = DEMO ? 820 : 1250; }, ST, kai, boss, press, swipe, setBlock, start: startMatch, rektGo, clip, get rekt() { return rekt; } };
  window.__ready = true;
  if (DEMO || Q.get('auto') === '1') setTimeout(startMatch, 400);
}
boot();
