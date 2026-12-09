// BITCOIN HUNTERS — мини-приложение Telegram: меню → карта главы → забеги по островам → бой с боссом «значки».
// Очки всегда в верхней плашке. Задания (подписки, друг, вход по дням) дают очки, ₿-бомбы и открывают главу 2.
// Прогресс — Telegram CloudStorage (на пользователя), запасной — localStorage. Сервер (Worker) — позже.
import { game } from './world.js';
import { STARS } from './stars.js';   // платежи Stars выключены (STARS.enabled = false)
import { BRAND, bossArt } from './brand.js';
import { kaiURL } from './kaiPortrait.js';
import { kaiAtlas, kaiReady } from './kaiSprite.js';   // v26: пиксельные кадры KAI (портреты и карточка победы)
await Promise.race([kaiReady, new Promise((r) => setTimeout(r, 1500))]);   // KAI в меню сразу нарисованный, не кукла
import { createBattle } from './battle.js';
import { icon, TOKEN_IDS, HERO_IDS, logosReady, PIX, pixArt } from './tokens.js';
import { createStage } from './fighters.js';
import { createPad, RECIPES, BASE, ICON, FATAL_SEQ, FATAL_MS } from './combo.js';
import { createBg } from './bg.js';
import { sfx, audioPrefs } from './sfx.js';
import { music } from './music.js';
import { createStory } from './story.js';   // 05.12: сюжет «Империя Печатного Станка» (заставка, вставки, финал, карта островов)
import { createArsenal } from './arsenal.js';   // 06.12: Витрина за ₿P и редкие токены (скины, удары, дроны, супер, арены, усилители)
import { createMarket, loadShop } from './market.js';   // 06.12: Ядра, магазин за Stars, пропуск сезона, рефералы

const tg = window.Telegram?.WebApp;
// v25 (06.12, владелец: «один стиль — 8-bit Ordinals»): эмодзи в интерфейсе → пиксельные иконки ORD32 (media/px/e/<код>.png, 16×16, контур),
// карта островов — пиксельный проход (пиксель 2 css). ?pix=0 — прежний вид.
const EMOSRC = '[\\u{1F000}-\\u{1FAFF}\\u2600-\\u27BF\\u2B50\\u2B06\\u2194-\\u21FF\\u231A-\\u23FF\\u2934\\u2935\\u25B6\\u25C0]';
const PXE = new Set(), EMO1 = new RegExp(EMOSRC, 'u'), EMOG = new RegExp('(' + EMOSRC + ')\\uFE0F?', 'gu');
function pxText(n) {
  const t = n.data; if (!EMO1.test(t)) return;
  const f = document.createDocumentFragment(); let last = 0, hit = false;
  t.replace(EMOG, (m, ch, i) => { const cp = ch.codePointAt(0).toString(16); if (!PXE.has(cp)) return m; hit = true;
    if (i > last) f.appendChild(document.createTextNode(t.slice(last, i)));
    const im = document.createElement('img'); im.className = 'pe'; im.alt = ch; im.src = `media/px/e/${cp}.png`; f.appendChild(im); last = i + m.length; return m; });
  if (!hit) return; if (last < t.length) f.appendChild(document.createTextNode(t.slice(last))); n.parentNode?.replaceChild(f, n);
}
function pxEmoji(root) {
  if (!PXE.size || !root) return;
  if (root.nodeType === 3) { if (!root.parentElement?.closest('script,style,textarea,input')) pxText(root); return; }
  if (root.nodeType !== 1 || root.closest?.('script,style,textarea,input')) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = []; let n; while ((n = w.nextNode())) if (EMO1.test(n.data)) list.push(n);
  list.forEach(pxText);
}
if (PIX.px) {
  fetch('media/px/e/list.json').then((r) => r.json()).then((l) => { l.forEach((x) => PXE.add(x)); pxEmoji(document.body);
    let q = new Set(), on = false;
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') q.add(m.target); else m.addedNodes.forEach((x) => q.add(x)); }
      if (!on) { on = true; queueMicrotask(() => { on = false; const a = [...q]; q = new Set(); a.forEach((x) => x.isConnected && pxEmoji(x)); }); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }).catch(() => {});
}
function pxCanvas(cv) {   // холст из чужого кода (карта сюжета) → пиксель 2 css, палитра ORD32, без сглаживания
  if (!PIX.px || !cv?.width) return;
  const cssW = cv.clientWidth || cv.width, f = Math.max(1, Math.round(cv.width / cssW * 2)), w = Math.ceil(cv.width / f), h = Math.ceil(cv.height / f);
  const t = document.createElement('canvas'); t.width = w; t.height = h; const q = t.getContext('2d', { willReadFrequently: true });
  q.imageSmoothingQuality = 'high'; q.drawImage(cv, 0, 0, w, h); pixArt(q, w, h, false);
  const g = cv.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, w * f, h * f); g.restore();
}
let market = null, arsenal = null;   // 06.12: arsenal — Витрина за ₿P и токены (arsenal.js)
let _mk0 = null;   // 06.12: магазин (market.js), создаётся после загрузки сохранения
const Q = new URLSearchParams(location.search);
// 03.12: название игры — только BRAND.name (04.12 владелец выбрал BITCOIN HUNTERS, было BLOCK HUNTERS); логотип и заголовок ставятся отсюда
const GN = BRAND.name;
document.title = GN;
document.querySelectorAll('.logo span').forEach((e) => { const w = GN.split(' '); e.innerHTML = w.length > 1 ? w[0] + '<br>' + w.slice(1).join(' ') : GN; });
const API_META = (document.querySelector('meta[name=kai-api]')?.content || '').trim();
const API = API_META.replace(/\/$/, '') + '/api';
const ONLINE = !!API_META || !!Q.get('dev');
const BOT = (Q.get('bot') || '').replace(/[^A-Za-z0-9_]/g, '') || BRAND.bot;   // бот игры (kai/gamebot.py передаёт ?bot=)
const initData = tg?.initData || '';
const tgUser = tg?.initDataUnsafe?.user;
const devUser = !initData && Q.get('dev') ? { id: 1000 + [...Q.get('dev')].reduce((a, c) => a + c.charCodeAt(0), 0), first_name: Q.get('dev') } : null;
const lang = (Q.get('lang') || tgUser?.language_code || navigator.language || 'en').startsWith('ru') ? 'ru' : 'en';
const L = (o) => o?.[lang] ?? o?.en ?? '';
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

const T = {
  ru: {
    tag: 'Бей боссов крипто-мира шариками: 3 в ряд — удар KAI, цепочка — серия приёмов.',
    sticker: '// ЛЕГЕНДАРНЫЙ ОХОТНИК',
    play: '▶ Играть', quests: '🎁 Задания', coll: '🧩 Коллекция', top: '📊 Рекорды', invite: '👥 Друг',
    map: '⚔ К боссам', again: '↻ Ещё раз', result: '// забег окончен', super: 'СУПЕР',
    level: (n) => `Остров ${n}`, bossLvl: 'Босс', goal: (g) => `Цель: ${g} очков`, goalHud: (s, g) => `${s} / ${g}`,
    next: '▶ Дальше', toBoss: '⚔ К боссу', retry: '↻ Ещё раз',
    stars: (a, b, c) => `★ ${a} · ★★ ${b} · ★★★ ${c}`, locked: 'Сначала пройди прошлый остров',
    chLocked: { tg: '🔒 Открой подпиской на Telegram KAI (+200 ₿P) ›', ch2: '🔒 Сначала победи Кита, Пампа или Хакера Моста' },
    bombs: (n) => `₿-бомбы на бой: ${n} (каждые ${BRAND.charge.per} ₿-блоков из забегов = 1)`,
    bossTurn: (n) => n <= 1 ? 'удар на этом ходу!' : `удар через ${n}`,
    win: 'ПОБЕДА', lose: 'KAI упал', winKick: '// босс повержен', loseKick: '// попробуй ещё',
    winDetail: (d, m) => `урон ${d} · ходов ${m}`, loseDetail: 'Собирай Trac — лечит, TAP — щит. Жми СУПЕР, когда шкала полная.',
    nextCh: '▶ Глава 2', fight: '⚔ Ещё бой', shareWin: '📣 Поделиться победой',
    toast: { ice: '❄ Шарик во льду — лопни рядом', nomatch: 'Нужно 3 в ряд', shuffle: '🔀 Ходов нет — перемешал', freeze: '❄ Медведь заморозил шарики', eat: '🐋 Кит проглотил ₿ и лечится', gas: '☁ Монстр Газа надул газа', fog: '🌫 FUD-Лорд напустил туман страха', paper: '🧻 Бумажные Руки слили твой супер и щит', hack: '🦝 Хакер украл 10 ₿P и сломал спецшарики', margin: '⚠ МАРЖИН-КОЛЛ! Удар ×2', print: '🖨 BRRR! Станок печатает купюры', lock: '📛 Регулятор опечатал ряд', rug: '🪤 Ковёр выдернут — щит утащен!', laser: '🔴 Лазер выжег столбец', pump: '📈 Памп — босс лечится', dump: '📉 Дамп — сильный удар', made: (n) => `✨ ${n}!` },
    questsTitle: 'Задания и подарки', collTitle: 'Коллекция шариков', collText: 'Лопай шарики в боях — растут уровни карточек. Редкие фигуры появляются за 4 и 5 в ряд и за уголок.',
    lvl: ['новичок', 'бронза', 'серебро', 'золото'],
    q: {
      tg: ['Подписка на KAI в Telegram', '+200 ₿P · 2 ₿-бомбы · открывает 3 новых босса'],
      x: ['Подписка на KAI в X', '+100 ₿P'],
      bot: ['Поделиться игрой в чат', '+50 ₿P'],
      home: ['Игра на главный экран', '+50 ₿P'],
      daily: ['Вход дня', (d, p) => `день ${d} из 7 · ${p}`],
      friend: ['Друзья-помощники', 'Позови друга — в бою появится кнопка 👥: его KAI ударит босса. Проверяет бот'],
    },
    go: 'Открыть', check: 'Проверить', take: 'Забрать', done: '✓', wait: (s) => `${s} с…`,
    qNote: 'Подписку на канал и друзей проверяет бот: «Проверить» → бот → «Вернуться в игру». X проверить нельзя — бонус без проверки.',
    topTitle: `Рекорды ${GN}`, myTitle: 'Мои рекорды', empty: 'Пока нет рекордов — пройди бонус-забег',
    soon: 'Общий топ охотников — скоро. Твой прогресс уже сохранён в Telegram.',
    inviteTitle: 'Позови друга', inviteText: 'Отправь другу ссылку — посоревнуйтесь, кто быстрее победит всех боссов.',
    share: 'Отправить другу', copy: 'Скопировать ссылку', copied: 'Скопировано ✓',
    shareText: `Бью боссов крипто-мира в ${GN} — шариками 3 в ряд. Побьёшь мой рекорд?`,
    shareWinText: (b) => `Я победил босса «${b}» в ${GN} — шариками 3 в ряд. Твоя очередь:`,
    quizKick: '// вопрос · верно = 🛡 20', quizOk: '✅ Верно! KAI начинает бой со щитом 🛡 20', quizNo: (a) => `Не совсем: ${a}. В бой без щита.`, chest: '📦 СУНДУК', chestTxt: (b, s) => `+${b} ₿-бомбы на следующий бой · суперудар заряжен на ${s}%`,
    day: '⚔ Босс дня', dayWhy: { gas: (f) => `комиссии сети высокие (${f} sat/vB)`, bear: (p) => `рынок падает (${p}% за сутки)`, pump: (p) => `рынок растёт (+${p}% за сутки)`, rot: 'по расписанию дня', weekend: 'выходные — финальный босс' }, dayLeft: (n) => `боёв сегодня: ${n}`, dayNone: 'Бои на сегодня кончились — приходи завтра', dayWin: (p) => `+${p} ₿P за первую победу дня`,
    haz: { car: '💥 Машинка! KAI оглушён', burn: '🔥 Лава! −2', fud: '✕ FUD-блок! −3', warn: '⚠ Лава закипает — беги!' },
    gwClaim: '🎟 Билет в розыгрыш 10 USDT ›', gwOffer: '🎟 Билет в розыгрыш 10 USDT ›', gwMicro: 'бесплатно · откроется бот розыгрыша',
    subMenu: (c) => c ? '✅ Проверить подписку — забрать подарок' : '🎁 Подпишись на Telegram KAI: +200 ₿P и 3 новых босса', subWin: 'Подпишись на Telegram KAI: +200 ₿P, новые боссы и розыгрыш 10 USDT каждую неделю', subWinOk: 'Анонс Босса дня — в канале @kai_games', subBtn: 'Подписаться', subBtnOk: 'Босс дня',
    heroTitle: 'Подпишись на KAI — забери подарок', heroSub: '1 тап · бесплатно · подписку проверит бот', heroBtn: 'Подписаться', heroCheck: 'Проверить подписку', heroDone: 'Подписка есть ✓ — новые боссы открыты', gift: ['+200 ₿P', '2 ₿-бомбы', '+3 босса'],
    legend: '⚡ ЛЕГЕНДАРНЫЙ БЛОК!', newBest: '🔥 Новый рекорд!',
    detail: (n, l) => `блоков ${n} · легендарных ${l}`, recRow: (n, g) => `монет ${n} · золотых ${g}`, total: 'всего', best: 'рекорд', rounds: 'забегов',
  },
  en: {
    tag: 'Match 3 tokens and KAI strikes crypto-world bosses. Chains = combos.',
    sticker: '// LEGENDARY BITCOIN HUNTER',
    play: '▶ Play', quests: '🎁 Quests', coll: '🧩 Collection', top: '📊 Records', invite: '👥 Friend',
    map: '⚔ To bosses', again: '↻ Again', result: '// run over', super: 'SUPER',
    level: (n) => `Island ${n}`, bossLvl: 'Boss', goal: (g) => `Goal: ${g} points`, goalHud: (s, g) => `${s} / ${g}`,
    next: '▶ Next', toBoss: '⚔ To the boss', retry: '↻ Retry',
    stars: (a, b, c) => `★ ${a} · ★★ ${b} · ★★★ ${c}`, locked: 'Clear the previous island first',
    chLocked: { tg: '🔒 Unlock by following KAI on Telegram (+200 ₿P) ›', ch2: '🔒 Beat the Whale, Pump or Bridge Hacker first' },
    bombs: (n) => `₿ bombs for the fight: ${n} (every ${BRAND.charge.per} ₿ blocks from runs = 1)`,
    bossTurn: (n) => n <= 1 ? 'strikes this turn!' : `strikes in ${n}`,
    win: 'VICTORY', lose: 'KAI is down', winKick: '// boss defeated', loseKick: '// try again',
    winDetail: (d, m) => `damage ${d} · moves ${m}`, loseDetail: 'Trac heals, TAP shields. Fire SUPER when the bar is full.',
    nextCh: '▶ Chapter 2', fight: '⚔ Fight again', shareWin: '📣 Share the win',
    toast: { ice: '❄ Frozen — pop next to it', nomatch: 'Need 3 in a row', shuffle: '🔀 No moves — shuffled', freeze: '❄ The Bear froze tokens', eat: '🐋 The Whale ate ₿ to heal', gas: '☁ Gas Monster gassed tokens', fog: '🌫 FUD Lord spreads the fog of fear', paper: '🧻 Paper Hands dumped your super and shield', hack: '🦝 Hacker stole 10 ₿P and broke specials', margin: '⚠ MARGIN CALL! Hit ×2', print: '🖨 BRRR! The Printer prints cash', lock: '📛 Regulator sealed a row', rug: '🪤 Rug pulled — shield gone!', laser: '🔴 Laser burned a column', pump: '📈 Pump — boss heals', dump: '📉 Dump — heavy hit', made: (n) => `✨ ${n}!` },
    questsTitle: 'Quests & gifts', collTitle: 'Token collection', collText: 'Pop tokens in fights to level up the cards. Rare pieces appear for 4 or 5 in a row and L/T shapes.',
    lvl: ['rookie', 'bronze', 'silver', 'gold'],
    q: {
      tg: ['Follow KAI on Telegram', '+200 ₿P · 2 ₿ bombs · unlocks 3 new bosses'],
      x: ['Follow KAI on X', '+100 ₿P'],
      bot: ['Share the game to a chat', '+50 ₿P'],
      home: ['Add the game to home screen', '+50 ₿P'],
      daily: ['Daily check-in', (d, p) => `day ${d} of 7 · ${p}`],
      friend: ['Friend helpers', 'Invite a friend — a 👥 button appears in fights: their KAI hits the boss. Checked by the bot'],
    },
    go: 'Open', check: 'Check', take: 'Claim', done: '✓', wait: (s) => `${s} s…`,
    qNote: 'The bot checks your channel follow and friends: “Check” → bot → “Back to the game”. X can’t be verified — bonus is unverified.',
    topTitle: `${GN} records`, myTitle: 'My records', empty: 'No records yet — try a bonus run',
    soon: 'Global hunters leaderboard is coming. Your progress is already saved in Telegram.',
    inviteTitle: 'Invite a friend', inviteText: 'Send a friend your link — see who beats all the bosses first.',
    share: 'Send to a friend', copy: 'Copy link', copied: 'Copied ✓',
    shareText: `I fight crypto-world bosses in ${GN}. Can you beat my best?`,
    shareWinText: (b) => `I beat the “${b}” boss in ${GN} — match 3 tokens. Your turn:`,
    quizKick: '// quiz · right = 🛡 20', quizOk: '✅ Correct! KAI starts with a 🛡 20 shield', quizNo: (a) => `Not quite: ${a}. No shield this time.`, chest: '📦 CHEST', chestTxt: (b, s) => `+${b} ₿ bombs for the next fight · super charged to ${s}%`,
    day: '⚔ Boss of the day', dayWhy: { gas: (f) => `network fees are high (${f} sat/vB)`, bear: (p) => `market is down (${p}% in 24h)`, pump: (p) => `market is up (+${p}% in 24h)`, rot: 'by the daily rotation', weekend: 'weekend — the final boss' }, dayLeft: (n) => `fights today: ${n}`, dayNone: 'No fights left today — come back tomorrow', dayWin: (p) => `+${p} ₿P for the first win of the day`,
    haz: { car: '💥 Car! KAI is stunned', burn: '🔥 Lava! −2', fud: '✕ FUD block! −3', warn: '⚠ Lava is boiling — run!' },
    gwClaim: '🎟 10 USDT giveaway ticket ›', gwOffer: '🎟 10 USDT giveaway ticket ›', gwMicro: 'free · opens the giveaway bot',
    subMenu: (c) => c ? '✅ Check your follow — claim the gift' : '🎁 Follow KAI on Telegram: +200 ₿P and 3 new bosses', subWin: 'Follow KAI on Telegram: +200 ₿P, new bosses and a 10 USDT giveaway every week', subWinOk: 'Boss of the day is announced in @kai_games', subBtn: 'Follow', subBtnOk: 'Boss of the day',
    heroTitle: 'Follow KAI — get a gift', heroSub: '1 tap · free · the bot checks your follow', heroBtn: 'Follow', heroCheck: 'Check follow', heroDone: 'Following ✓ — new bosses unlocked', gift: ['+200 ₿P', '2 ₿ bombs', '+3 bosses'],
    legend: '⚡ LEGENDARY BLOCK!', newBest: '🔥 New best!',
    detail: (n, l) => `blocks ${n} · legendary ${l}`, recRow: (n, g) => `coins ${n} · gold ${g}`, total: 'total', best: 'best', rounds: 'runs',
  },
}[lang];
// 03.12: серия побед, добыча боя, карта-бонус
const T2 = lang === 'ru' ? {
  streak: (n, m) => `🔥 Серия побед ${n} · награда ×${m}`, streakLost: (n, m) => (m ? `Серия ${n} → ${m}: поражение снимает 2 победы` : `Серия ${n} прервана — начни новую`),
  // v16: в добыче только ненулевое
  loot: (p, g, c, k) => [p && `+${p} ₿P`, g && `💰 ${g}`, c > 1 && `комбо ×${c}`, k && `крит ${k}`].filter(Boolean).join(' · '),
  cardsTitle: '🎴 Выбери карту-бонус', cardsGot: (t) => `Твоя карта: ${t}`, chip: (m) => `🔥×${m}`,
  bossProg: (n, t) => `Боссы ${n}/${t} · бей любого`, finalLocked: (n) => `🔒 Станок BRRR откроется, когда победишь всех боссов (осталось ${n})`,
  finalOpen: '🖨 Все боссы повержены — Станок BRRR ждёт!', finalWin: `👑 СТАНОК ОСТАНОВЛЕН! Ты прошёл ${GN}`, toMap: '⚔ К боссам', chDone: (n) => `🏁 Глава пройдена: +${n} ₿P`,
  // острова (эфир) и забег
  gold: '+5 ₿ ЗОЛОТОЙ БЛОК', chest: '📦 Мемпул-сундук! Вылетели ещё 3 блока',
} : {
  streak: (n, m) => `🔥 Win streak ${n} · reward ×${m}`, streakLost: (n, m) => (m ? `Streak ${n} → ${m}: a loss takes away 2 wins` : `Streak of ${n} lost — start a new one`),
  loot: (p, g, c, k) => [p && `+${p} ₿P`, g && `💰 ${g}`, c > 1 && `combo ×${c}`, k && `crit ${k}`].filter(Boolean).join(' · '),
  cardsTitle: '🎴 Pick a bonus card', cardsGot: (t) => `Your card: ${t}`, chip: (m) => `🔥×${m}`,
  bossProg: (n, t) => `Bosses ${n}/${t} · fight any`, finalLocked: (n) => `🔒 The BRRR Printer opens after you beat every boss (${n} left)`,
  finalOpen: '🖨 All bosses down — the Money Printer BRRR awaits!', finalWin: `👑 PRINTER STOPPED! You beat ${GN}`, toMap: '⚔ To bosses', chDone: (n) => `🏁 Chapter cleared: +${n} ₿P`,
  gold: '+5 ₿ GOLD BLOCK', chest: '📦 Mempool chest! 3 more blocks popped out',
};
document.documentElement.lang = lang;
document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = T[e.dataset.t]; });

const $ = (id) => document.getElementById(id);
const bg = createBg(document.getElementById('bgfx'), { isSlow: () => game.G.fps && game.G.fps < 45 });
document.body.dataset.scr = 'menu'; bg.start();
const show = (id, on = true) => $(id).classList.toggle('hidden', !on);
const haptic = (k) => { try { tg?.HapticFeedback?.[k === 'ok' ? 'notificationOccurred' : 'impactOccurred'](k === 'ok' ? 'success' : k); } catch {} };
const today = () => new Date().toISOString().slice(0, 10);

// ---------- Telegram ----------
if (tg) {
  tg.ready(); tg.expand();
  try { tg.disableVerticalSwipes?.(); tg.setHeaderColor?.('#07090D'); tg.setBackgroundColor?.('#07090D'); tg.setBottomBarColor?.('#07090D'); } catch {}
  tg.BackButton?.onClick(back);
}

// ---------- хранилище ----------
const KEY = 'bh_me_v1';
const cloud = tg?.CloudStorage && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null;
const lsGet = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const lsSet = (v) => { try { localStorage.setItem(KEY, v); } catch {} };
// v16 (QA): ошибка или таймаут облака ≠ «пусто» — { err: true }; успех — { v }. Иначе пустой прогресс затирал облако
function cloudGet() { return new Promise((res) => { if (!cloud) return res({ v: null }); try { cloud.getItem(KEY, (err, v) => res(err ? { err: true } : { v: v || null })); } catch { res({ err: true }); } setTimeout(() => res({ err: true }), 4000); }); }
function cloudSet(v) { return new Promise((res) => { if (!cloud) return res(false); try { cloud.setItem(KEY, v, (err, ok) => res(!err && ok !== false)); } catch { res(false); } setTimeout(() => res(false), 4000); }); }
const parse = (v) => { try { const o = JSON.parse(v); return o && typeof o === 'object' ? o : null; } catch { return null; } };
// pts — кошелёк (можно тратить), earned — заработано всего (под будущий учёт), ch — главы, coll — коллекция, q — задания
// v17: wins — все победы (скины), stars/lvl — звёзды и уровень 2 боссов, up — Мастерская, dayBoss — серия Босса дня,
// firstWinDay — день первой победы (билет), starGoals — выданные награды за звёзды, bonusBest/vStarDay — рекорд и ★★★ забега, wmig — перенос побед
const blank = () => ({ v: 2, pts: 0, earned: 0, total: 0, best: 0, rounds: 0, legend: 0, runs: [], ch: {}, coll: {}, q: {}, daily: { last: '', streak: 0 }, charge: 0, bombs: 0, upd: 0,
  wins: 0, stars: {}, lvl: {}, up: {}, dayBoss: { last: '', streak: 0 }, firstWinDay: '', starGoals: [], bonusBest: 0, vStarDay: '', wmig: 0 });
let me = blank();
// v16 (QA): поля сохранения — по типам blank() и списку ниже; битое (coll:null, pts:"100", skins:"gold") → по умолчанию.
// coll:null раньше вешал конец боя (endBattle), q/daily:null — меню
const OPT = { beat: 'o', rare: 'o', boost: 'o', day: 'o', skins: 'a', chests: 'n', tickets: 'n', bonusFree: 'n', streak: 'n', bestStreak: 'n', friends: 'n', friendsAt: 'n', superNext: 'n', subN: 'n', vIntro: 'n', skin: 's', quizDay: 's', st: 'o' };   // st — сюжет (story.js)
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), isNum = (x) => typeof x === 'number' && Number.isFinite(x);
function fixSave(o) {
  for (const [k, d] of Object.entries(blank())) {
    const x = o[k];
    if (Array.isArray(d) ? !Array.isArray(x) : typeof d === 'object' ? !isObj(x) : typeof d === 'number' ? !isNum(x) : typeof x !== typeof d) o[k] = d;
  }
  for (const [k, t] of Object.entries(OPT)) { if (!(k in o)) continue; const x = o[k]; if (!(t === 'o' ? isObj(x) : t === 'a' ? Array.isArray(x) : t === 'n' ? isNum(x) : typeof x === 'string')) delete o[k]; }
  for (const k of Object.keys(o.coll)) if (!isNum(o.coll[k])) delete o.coll[k];
  if (o.skins) o.skins = o.skins.filter((x) => typeof x === 'string');
  if (typeof o.daily.last !== 'string') o.daily.last = ''; if (!isNum(o.daily.streak)) o.daily.streak = 0;
  for (const k of Object.keys(o.ch)) if (!isObj(o.ch[k]) || !Array.isArray(o.ch[k].s)) delete o.ch[k];
  for (const m of [o.stars, o.lvl, o.up]) for (const k of Object.keys(m)) if (!isNum(m[k])) delete m[k];   // v17
  if (typeof o.dayBoss.last !== 'string') o.dayBoss.last = ''; if (!isNum(o.dayBoss.streak)) o.dayBoss.streak = 0;
  o.starGoals = o.starGoals.filter(isNum);
  return o;
}
let cloudBad = false;   // облако не прочиталось — в него не пишем, пока не прочитаем
async function loadLocal() {
  const c = await cloudGet(); cloudBad = !!c.err;
  const a = c.err ? null : parse(c.v), b = parse(lsGet());
  const pick = [a, b].filter(Boolean).sort((x, y) => (y.upd || y.rounds || 0) - (x.upd || x.rounds || 0))[0];
  const o = { ...blank(), ...(pick || {}) };
  if (!pick?.v) { o.pts = o.earned = o.total || 0; o.v = 2; }   // переход со старой версии: очки забегов → кошелёк
  return fixSave(o);
}
let saveT = 0;
function save() { me.upd = Date.now(); try { me.snd = audioPrefs?.get?.(); } catch {} const v = JSON.stringify(me); lsSet(v); clearTimeout(saveT); if (cloudBad) return; saveT = setTimeout(() => cloudSet(v).then((ok) => { window.__saved = { cloud: ok, at: Date.now() }; }), 300); }
// облако не прочиталось при старте — раз в 10 с пробуем снова; прочли: свежее (upd) побеждает, флаг снимаем
setInterval(async () => {
  if (!cloudBad) return;
  const c = await cloudGet(); if (c.err) return;
  const r = parse(c.v); cloudBad = false;
  if (r && (r.upd || 0) > (me.upd || 0) && (screen === 'menu' || screen === 'bosses')) { me = fixSave({ ...blank(), ...r }); inv(); renderPts(); if (screen === 'menu') renderMenu(); lsSet(JSON.stringify(me)); }
  else save();
}, 10000);
// ---------- 06.12 веб-версия вне Telegram (PlayBay, каталоги): гостевой режим, прогресс в этом браузере ----------
// Кнопка «Сохранить прогресс в Telegram» — код прогресса уходит в бота игры: t.me/<бот>?startapp=sv_<код> (до 512 знаков,
// deflate + base64url). В Telegram игра читает start_param sv_… и сливает «лучшее из двух» (числа — максимум, списки — объединение):
// повторный перенос того же кода ничего не удваивает. Сервера нет — доверие как к localStorage/CloudStorage.
const WEB = !initData && !Q.get('stream') && !Q.get('dev') && !window.__autoFatal;
const XDROP = ['runs', 'snd', 'upd', 'q', 'coll', 'daily', 'dayBoss', 'st', 'starGoals', 'ch', 'up', 'lvl', 'stars'];   // по порядку: что выбрасываем, если код длинный
const b64u = (u8) => { let t = ''; for (const c of u8) t += String.fromCharCode(c); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64 = (x) => Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function deflate(str, on) {
  const st = new Blob([on ? new TextEncoder().encode(str) : str]).stream().pipeThrough(on ? new CompressionStream('deflate-raw') : new DecompressionStream('deflate-raw'));
  return on ? new Uint8Array(await new Response(st).arrayBuffer()) : new Response(st).text();
}
async function progressCode() {
  const o = JSON.parse(JSON.stringify(me));
  for (let i = 0; ; i++) {
    const code = 'sv_' + b64u(await deflate(JSON.stringify(o), true));
    if (code.length <= 500 || i >= XDROP.length) return code.length <= 512 ? code : null;
    delete o[XDROP[i]];
  }
}
function mergeBest(a, b) {
  if (isNum(a) && isNum(b)) return Math.max(a, b);
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length === b.length && a.every(isNum) && b.every(isNum)) return a.map((x, i) => Math.max(x, b[i]));
    return [...new Set([...a, ...b].filter((x) => typeof x !== 'object'))];
  }
  if (isObj(a) && isObj(b)) { const o = { ...a }; for (const k of Object.keys(b)) o[k] = k in a ? mergeBest(a[k], b[k]) : b[k]; return o; }
  return a === undefined || a === null || a === '' ? b : a;
}
async function importCode(sp) {
  try {
    const o = parse(await deflate(ub64(sp.slice(3)), false)); if (!o) return false;
    for (const k of ['runs', 'snd', 'upd']) delete o[k];
    me = fixSave({ ...blank(), ...mergeBest(me, o) }); save(); inv(); renderPts(); renderMenu();
    toastMsg(lang === 'ru' ? '💾 Прогресс из браузера перенесён в Telegram' : '💾 Browser progress moved to Telegram', true); return true;
  } catch (e) { console.warn('import', e); return false; }
}
window.__xfer = { progressCode, importCode, mergeBest };   // проверки (dev/web_test.mjs)
function webBar() {
  if (!WEB || $('bWeb')) return;
  document.body.classList.add('web');
  const b = document.createElement('button'); b.id = 'bWeb'; b.className = 'subcta webcta';
  b.innerHTML = lang === 'ru' ? '👤 Гостевой режим: прогресс в этом браузере<br><b>💾 Сохранить прогресс в Telegram</b>' : '👤 Guest mode: progress lives in this browser<br><b>💾 Save progress to Telegram</b>';
  b.onclick = async () => {
    const code = await progressCode();
    const url = `https://t.me/${BOT}?startapp=${code || 'play'}`;
    if (!code) toastMsg(lang === 'ru' ? 'Прогресс слишком большой — откроем игру в Telegram' : 'Progress too big — opening the game in Telegram', true);
    window.open(url, '_blank', 'noopener');
  };
  $('bSub').after(b);
}

function award(n, why) {
  if (!n) return; me.pts += n; me.earned += n; market?.onEarn(n, why); save();   // 06.12: ₿P идут и в XP сезона
  const p = $('ptsPlus'); p.textContent = '+' + fmt(n); p.classList.remove('on'); void p.offsetWidth; p.classList.add('on');
  renderPts(); console.debug('award', n, why);
}

// ---------- очки всегда на экране ----------
let live = 0;   // очки текущего забега — сразу видны в плашке
function renderPts() { $('ptsN').textContent = fmt(me.pts + live); $('qDot').classList.toggle('hidden', !questsReady()); }

// ---------- навигация ----------
let screen = 'menu';
const SCREENS = ['menu', 'map', 'bosses', 'hud', 'over', 'battle', 'bover'];
function go(name) {
  closeSheets(); screen = name; hideToast();
  if (name === 'menu' || name === 'bosses') music.start?.('menu');   // v16: музыка меню (в бою/забеге — своя); hideToast — тост прошлого экрана не висит поверх нового
  // 03.12: меню — рисованная картинка (BRAND.art.menu): 3D-мир и шейдер в меню спят — легче для слабых телефонов
  const artMenu = name === 'menu' && !!BRAND.art?.menu;
  const fx = (name === 'menu' && !artMenu) || name === 'bover'; document.body.dataset.scr = name; fx ? bg.start() : bg.stop();
  SCREENS.forEach((s) => show(s, s === name));
  const cover = name === 'map' || name === 'bosses' || name === 'battle' || name === 'bover' || artMenu;
  game.sleep(cover); $('world').style.visibility = cover ? 'hidden' : '';
  const canBack = name !== 'menu' && name !== 'hud';
  show('bBack', canBack); canBack ? tg?.BackButton?.show() : tg?.BackButton?.hide();
  $('barR').innerHTML = '';
  if (name === 'menu') { game.toMenu(); renderSub(); renderMenu(); }
  renderPts();
}
function back() {
  if (closeSheets()) return;
  if (screen === 'battle' && battle && !battle.S?.over) return askGiveUp();   // v16: «‹» в бою — подтверждение
  if (screen === 'battle') { clearTimeout(endT); killFatal(); storyFight?.stop(); storyFight = null; battle?.stop(); battle = null; stage?.stop(); stage = null; return openMap(); }
  if (screen === 'over' || screen === 'bover') return openMap();
  if (screen === 'map' || screen === 'bosses') return go('menu');
}
$('bBack').onclick = back;
function closeSheets() {
  const L6 = ['top', 'invite', 'quests', 'coll', 'tut', 'rew', 'giveup', 'quiz', 'shop', 'storyS', 'winCard'];   // 05.12: + Сюжет   // v17: + Мастерская   // v16 (QA): и викторина
  const open = L6.some((s) => !$(s).classList.contains('hidden'));
  L6.forEach((s) => show(s, false)); document.body.classList.remove('sheeton'); return open;
}
function sheet(id) { show(id); document.body.classList.add('sheeton'); tg?.BackButton?.show(); }
document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => { closeSheets(); if (screen === 'menu') tg?.BackButton?.hide(); }; });

// ---------- карта главы ----------
let chIdx = 0;
// 03.12 v12: побеждённые боссы (свободный выбор); старый прогресс (босс главы) переносится один раз
const chBosses = (ch) => [ch.boss, ...(ch.arenas || [])];
const ALL_BOSSES = BRAND.chapters.flatMap(chBosses).filter((id) => !BRAND.chapters.some((c) => c.final && c.boss === id));
function beat() {
  if (!me.beat) { me.beat = {}; const old = { 1: 'bear', 2: 'whale', 3: 'rug' }; for (const k in old) if (me.ch?.[k]?.boss) me.beat[old[k]] = 1; }
  return me.beat;
}
const bossesLeft = () => ALL_BOSSES.filter((id) => !beat()[id]).length;
const chOpen = (i) => { const ch = BRAND.chapters[i]; if (!ch || ch.soon) return false; if (!ch.gate) return true; if (ch.gate === 'tg') return !!me.q.tg; if (ch.gate === 'ch2') return !!me.ch[2]?.boss || chBosses(BRAND.chapters[1]).some((id) => beat()[id]); return false; };
const chState = (id) => (me.ch[id] ||= { s: [0, 0, 0, 0, 0, 0, 0], boss: 0 });
// точки на карте (в % от экрана): змейка снизу вверх, 8-я — арена босса
// 03.12: рисованная карта-город — точки (ринги и башня босса) в долях КАРТИНКИ (BRAND.art.mapNodes), на экран — с учётом cover
const NODES_OLD = [[84, 84], [49, 78], [33, 67], [66, 65], [49, 54], [14, 50], [43, 40], [49, 21]];   // воксельная карта 30.11 (в % экрана)
if (BRAND.art) document.body.classList.add('toon');   // 03.12: рисованный стиль (карта, бой, меню)
if (BRAND.art?.arena === 'vox' && Q.get('arena') !== 'ring') document.body.classList.add('vox');   // 03.12: бой в стиле референса владельца (чёрный, циан, ₿-монеты)
function mapNodes(chId = 1) {
  const A = BRAND.art; if (!A?.mapNodes) return NODES_OLD;
  const pts = A.mapNodesCh?.[chId] || A.mapNodes;   // у каждой главы своя карта — свои точки (03.12 шаг 2)
  const el = $('map'), W = el.clientWidth || innerWidth, H = el.clientHeight || innerHeight;
  const k = Math.max(W / A.mapSize[0], H / A.mapSize[1]), dw = A.mapSize[0] * k, dh = A.mapSize[1] * k;
  const ox = (W - dw) / 2, oy = (H - dh) * (A.mapY ?? 0.5);
  return pts.map(([x, y]) => [Math.max(9, Math.min(91, (ox + x * dw) / W * 100)), (oy + y * dh) / H * 100]);
}
function openMap() { openBosses(); }   // v14: вместо карты глав — выбор босса
function openChapterMap(i = chIdx) {
  chIdx = i; go('map');
  const NODES = mapNodes(BRAND.chapters[chIdx].id);
  const ch = BRAND.chapters[chIdx], st = chState(ch.id);
  $('chName').textContent = `${lang === 'ru' ? 'ГЛАВА' : 'CHAPTER'} ${ch.id} · ${L(ch).toUpperCase()}`;
  $('mapBg').style.backgroundImage = `url(media/art/map-ch${ch.id}.webp), url(media/art/map-ch1.webp)`;
  $('chTabs').innerHTML = BRAND.chapters.map((c, k) => `<button class="${k === chIdx ? 'on' : ''} ${chOpen(k) ? '' : 'lock'}" data-ch="${k}">${chOpen(k) ? '' : '🔒'}${c.id}</button>`).join('');
  $('chTabs').querySelectorAll('button').forEach((b) => { b.onclick = () => { const k = +b.dataset.ch; if (chOpen(k)) openMap(k); else { const c = BRAND.chapters[k]; toastMsg(T.chLocked[c.soon ? 'ch2' : c.gate] || T.chLocked.ch2); haptic('light'); } }; });
  const open = chOpen(chIdx);
  let cur = st.s.findIndex((s) => !s); if (cur < 0) cur = 7;
  const pts = NODES.map(([x, y]) => `${x},${y}`).join(' ');
  let html = `<svg class="path" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${pts}" /><polyline class="lit" points="${NODES.slice(0, cur + 1).map(([x, y]) => `${x},${y}`).join(' ')}" /></svg>`;
  const finLock = ch.final && bossesLeft() > 0;
  NODES.forEach(([x, y], k) => {
    const boss = k === 7; const done = boss ? beat()[ch.boss] : st.s[k] > 0; const lock = !open || (boss ? finLock : k > cur);
    const stars = boss ? '' : `<span class="st">${'★'.repeat(st.s[k])}${'☆'.repeat(3 - st.s[k])}</span>`;
    const face = boss ? `<span class="bface" style="background-image:url(${bossArt(ch.boss)})"></span>` : `<span class="num">${k + 1}</span>`;
    html += `<button class="node ${boss ? 'boss' : ''} ${done ? 'done' : ''} ${k === cur && open ? 'cur' : ''} ${lock ? 'lock' : ''}" data-k="${k}" style="left:${x}%;top:${y}%">${face}${stars}</button>`;
  });
  // арены боссов: любой в любом порядке
  const AN = arenaNodes(ch);
  (ch.arenas || []).forEach((id, i) => { const p = AN[i]; if (!p) return;
    html += `<button class="node boss anode ${beat()[id] ? 'done' : ''} ${open ? '' : 'lock'}" data-a="${id}" style="left:${p[0]}%;top:${p[1]}%"><span class="bface" style="background-image:url(${bossArt(id)})"></span><span class="aname">${L(BRAND.bosses[id])}</span></button>`; });
  $('mapNodes').innerHTML = html;
  $('mapNodes').querySelectorAll('.node').forEach((b) => { b.onclick = () => (b.dataset.a ? arenaTap(b.dataset.a) : nodeTap(+b.dataset.k)); });
  const bombs = Math.min(BRAND.charge.max, me.bombs + Math.floor(me.charge / BRAND.charge.per));
  const nb = ALL_BOSSES.length - bossesLeft();
  $('mapFoot').innerHTML = open ? `<b>${cur < 7 ? T.level(cur + 1) + ' · ' + L(BRAND.levels[cur]) + ' · ' + T.goal(ch.goal[cur]) : T.bossLvl + ' · ' + L(BRAND.bosses[ch.boss])}</b><span>${T2.bossProg(nb, ALL_BOSSES.length)} · ${T.bombs(bombs)}</span>`
    : `<b>${T.chLocked[ch.gate] || ''}</b>`;
}
function arenaNodes(ch) {
  const A = BRAND.art, pts = A?.arenaNodes?.[ch.id] || []; if (!A?.mapSize) return pts.map(([x, y]) => [x * 100, y * 100]);
  const el = $('map'), W = el.clientWidth || innerWidth, H = el.clientHeight || innerHeight;
  const k = Math.max(W / A.mapSize[0], H / A.mapSize[1]), dw = A.mapSize[0] * k, dh = A.mapSize[1] * k, ox = (W - dw) / 2, oy = (H - dh) * (A.mapY ?? 0.5);
  return pts.map(([x, y]) => [Math.max(15, Math.min(85, (ox + x * dw) / W * 100)), (oy + y * dh) / H * 100]);
}
function arenaTap(id) {
  const ch = BRAND.chapters[chIdx];
  if (!chOpen(chIdx)) { toastMsg(T.locked); haptic('light'); return; }
  haptic('medium'); startBattle({ ...ch, boss: id });
}
function nodeTap(k) {
  const ch = BRAND.chapters[chIdx], st = chState(ch.id);
  let cur = st.s.findIndex((s) => !s); if (cur < 0) cur = 7;
  if (k === 7 && chOpen(chIdx) && ch.final && bossesLeft() > 0) { toastMsg(T2.finalLocked(bossesLeft()), true); haptic('light'); return; }
  if (!chOpen(chIdx) || (k > cur && k < 7)) { toastMsg(T.locked); haptic('light'); return; }
  haptic('medium');
  if (k === 7) startBattle(ch); else startHunt({ ch: ch.id, k, goal: ch.goal[k] });
}

// ---------- забег (остров) ----------
let hunt = null;
function startHunt(h) {
  hunt = h; live = 0; inBonus = false; go('hud');
  $('hGoal').textContent = h ? T.goalHud(0, h.goal) : '';
  show('hGoal', !!h);
  const lv = h ? BRAND.levels[h.k] : null;
  const time = lv ? Math.round((lv.time || 60) * (h.ch > 1 ? 0.85 : 1)) : 60;
  game.start(lv ? { ...lv, time } : null); haptic('medium');
  if (lv) setTimeout(() => toastMsg(`${T.level(h.k + 1)} · ${L(lv)} — ${L(lv.tip)}`, true), 250);
}
function starsFor(score, goal) { return score >= goal * 2 ? 3 : score >= Math.ceil(goal * 1.5) ? 2 : score >= goal ? 1 : 0; }
function finishHunt() {
  const G = game.G; go('over'); $('arrows').innerHTML = '';
  live = 0;
  const prevBest = me.best;
  me.rounds++; me.total += G.score; me.legend += G.l; me.best = Math.max(me.best, G.score);
  me.runs = [...me.runs, { s: G.score, n: G.n, l: G.l, g: G.g || 0, t: Math.floor(Date.now() / 1000) }].sort((x, y) => y.s - x.s).slice(0, 10);
  me.charge += inBonus ? (G.g || 0) * (BRAND.charge.fromGold ?? 2) : G.n + G.l * 5;   // v17: в бонус-забеге бомбы заряжает только золото
  award(G.score, 'hunt');
  $('oScore').textContent = G.score; $('oDetail').textContent = T.detail(G.n, G.l) + (G.score > prevBest && G.score > 0 ? ' · ' + T.newBest : '');
  $('oStars').innerHTML = ''; $('oStats').innerHTML = '';
  if (hunt) {
    const st = chState(hunt.ch); const s = starsFor(G.score, hunt.goal); const was = st.s[hunt.k];
    $('oStars').innerHTML = [1, 2, 3].map((i) => `<i class="${i <= s ? 'on' : ''}" style="animation-delay:${i * 0.15}s">★</i>`).join('');
    $('oStats').innerHTML = `<span>${T.stars(hunt.goal, Math.ceil(hunt.goal * 1.5), hunt.goal * 2)}</span>`;
    if (s > was) { award((s - was) * BRAND.reward.star, 'stars'); st.s[hunt.k] = s; }
    const passed = st.s[hunt.k] > 0;
    $('bNext').textContent = !passed ? T.retry : hunt.k === 6 ? T.toBoss : T.next;
    $('bNext').onclick = () => { if (!passed) return startHunt(hunt); const ch = BRAND.chapters.find((c) => c.id === hunt.ch); if (hunt.k === 6) startBattle(ch); else startHunt({ ch: hunt.ch, k: hunt.k + 1, goal: ch.goal[hunt.k + 1] }); };
    show('bToMap', true);
  } else if (inBonus) {
    // v17: звёзды забега (BRAND.bonus.stars), свой рекорд, сундук за первые ★★★ дня
    const VS = BRAND.bonus.stars || [25, 40, 60], s = VS.filter((x) => G.score >= x).length, rec = G.score > (me.bonusBest || 0) && G.score > 0;
    me.bonusBest = Math.max(me.bonusBest || 0, G.score);
    let star3 = false; if (s === 3 && me.vStarDay !== today()) { me.vStarDay = today(); me.chests = (me.chests || 0) + 1; star3 = true; }
    $('oStars').innerHTML = [1, 2, 3].map((i) => `<i class="${i <= s ? 'on' : ''}" style="animation-delay:${i * 0.15}s">★</i>`).join('');
    $('oStats').innerHTML = `<span>${T.stars(VS[0], VS[1], VS[2])}</span>` + (star3 ? `<span class="hot">${T3.vStar3}</span>` : '');
    $('oDetail').textContent = T3.bonusDetail(G.n, G.g || 0, G.chests || 0) + (rec ? ' · ' + T.newBest : ''); me.chests = (me.chests || 0) + (G.chests || 0);
    $('bNext').textContent = T3.toBosses; $('bNext').onclick = openBosses; show('bToMap', false);
  } else { $('bNext').textContent = T.play; $('bNext').onclick = () => openMap(); }
  $('bGw').textContent = Q.get('gw') ? T.gwClaim : T.gwOffer;
  const wasBonus = inBonus;   // v16 (QA): «Ещё раз» после бонус-забега — снова забег, а не остров
  $('bAgain').onclick = () => (wasBonus ? startBonus() : startHunt(hunt));
  show('bAgain', !inBonus || bonusState().ready); inBonus = false;
  save(); haptic('ok');
}
$('bToMap').onclick = () => openMap();

// ---------- бой с боссом ----------
let battle = null, fightCh = null, stage = null;
// 01.12: тряска всего экрана боя на сильных ударах
function tension() { const S = battle?.S; if (!S || !music.tension) return; music.tension(S.bossHp / S.bossMax < 0.3 ? 1 : S.kaiHp / S.kaiMax < 0.3 ? 0.6 : 0); }
function bigShake() { document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); }
function startBattle(ch, pre = {}) {
  // v16: викторина — раз в день (первый бой дня), не перед каждым боем
  if (!pre.asked && !ch.test && me.quizDay !== today()) return askQuiz((shield) => { me.quizDay = today(); save(); startBattle(ch, { asked: 1, shield }); });
  if (story.open) story.close(true);   // проверки и эфир: бой поверх заставки — заставку убираем
  storyFight?.stop(); storyFight = null;
  clearTimeout(endT); fightCh = ch; go('battle'); supWas = false; firstFight = !!pre.first || !Object.keys(beat() || {}).length; handN = 0; lootWas = 0; fightT0 = performance.now();   // v26: новичок — рука-подсказка сразу
  const b = BRAND.bosses[ch.boss];
  const bombs = Math.min(BRAND.charge.max, me.bombs + Math.floor(me.charge / BRAND.charge.per));
  $('bName').textContent = L(b).toUpperCase() + (ch.lvl2 ? ' · ' + T3.lv2 : ''); $('bTip').textContent = L(b.tip); bossTip = L(b.tip);
  // v16: в легенде полная подпись и короткая (на низких экранах видна короткая, в одну строку)
  const legend = () => { $('bLegend').innerHTML = BRAND.tokens.map((t) => `<span><img src="${icon(t.id, 48)}" alt=""><b class="lf">${L(t)}</b><b class="ls">${T3.legShort[t.id] || L(t).split(' · ')[0]}</b></span>`).join(''); };
  legend(); logosReady.then(legend);
  $('kHpT').style.width = $('bHpT').style.width = '100%';
  const cv = $('board');
  battle?.stop(); stage?.stop();
  stage = createStage($('stage'), { boss: ch.boss, bossImg: `${bossArt(ch.boss)}`, lang, skin: skinCol(), cos: ch.id === 'live' ? {} : arsenal?.cos() || {}, onImpact: (big, crit) => { if (crit) sfx.critLayer?.(); if (big || crit) { bigShake(); ouch(); } } });   // v16: удар звучит из fighters (sfx.move), тряска — в момент удара
  sfx.setBoss?.(ch.boss); music.start?.('fight', ch.boss);
  const boost = me.boost || {};
  taunt(b, 0);
  const sk = me.streak || 0; $('kStreak').textContent = T2.chip(streakMul(sk + 1)); show('kStreak', sk > 0);
  battle = createBattle(cv, {
    boss: ch.boss, bombs, shield: Math.min(40, (pre.shield || 0) + (boost.sh || 0)), superStart: Math.max(me.superNext ? BRAND.chest.superStart : 0, boost.sup || 0),
    ...(ch.id === 'live' ? {} : { ...upOpt(), ...(arsenal?.battleOpt() || {}) }), ...(ch.lvl2 ? { bossHpK: L2().hp, bossHitK: L2().hit } : {}),   // v17: Мастерская KAI и уровень 2 босса
    onState: renderBattle,
    waitStage: (cap) => (stage ? stage.idle(cap) : Promise.resolve()),   // v16: поле ждёт, пока сцена доиграет серию
    onStrike: (info) => { stage?.strike(info); sfx.pop(info.cascade); tension(); if (info.cascade) sfx.combo(info.cascade + 1); if (info.gold) { sfx.coin(); haptic('ok'); } renderBattle(battle?.S || null); },
    onHit: (d, cascade) => { haptic(cascade ? 'heavy' : 'light'); },
    onSwap: () => { sfx.swap(); handOff(); },
    onSpecial: (t) => (t === 'puppet' || t === 'bomb' ? sfx.boom() : sfx.special()),
    onSuper: (d) => { stage?.superMove(d); bigShake(); sfx.super(); },
    onAssist: (d) => { stage?.assist(d); sfx.special(); },
    onBossHit: (hit, blocked) => { stage?.bossHit(hit, blocked); hit >= 18 ? sfx.bossHitHeavy?.() : sfx.bossHit(!hit); if (hit) bigShake(); tension(); },
    onBoss: (k) => { if (k === 'attack') { stage?.bossAttack(); haptic('heavy'); taunt(b, 1); } else if (k === 'super') { stage?.bossSuper(); haptic('heavy'); sfx.super?.(); bigShake(); } else { stage?.bossTrick(k); toastMsg(T.toast[k] || ''); } },
    onFee: (n) => { stage?.fee(n); },
    onToast: (k) => { toastMsg(T.toast[k]); if (k === 'nomatch' || k === 'ice') sfx.bad(); },
    onMake: (id) => { const h = BRAND.heroes.find((x) => x.id === id); if (h) toastMsg(T.toast.made(L(h))); haptic('medium'); sfx.card(); },
    onEnd: (kind, S) => { storyFight?.stop(); storyFight = null; if (kind === 'win') { music.stop?.(0.4); askFatal(S); } else { stage?.end(kind); music.stop?.(0.3); sfx.lose(); endBattle(kind, S); } },   // v18: победа — сначала «ДОБЕЙ!»
  });
  me.boost = null;
  // ₿-бомбы из забегов потрачены
  me.charge = Math.max(0, me.charge - Math.max(0, bombs - me.bombs) * BRAND.charge.per); me.bombs = Math.max(0, me.bombs - bombs); save();
  me.superNext = 0;
  window.__battle = battle; window.__stage = stage;
  storyFight = story.fight(ch.boss, { battle, arena: $('arena'), toast: (t) => toastMsg(t), shake: bigShake });   // 05.12: Станок BRRR — купюры и помощь RUST
  pad = createPad(lang); killFatal(); renderPad(); $('bPL').textContent = T3.padP; $('bKL').textContent = T3.padK;
  if (firstFight) handLater(1500);   // v16: первый бой — показываем рукой, какой ход сделать
  const fr = me.friends || 0; show('bFriend', fr > 0); $('bFriend').classList.remove('used');
  $('bFriend').onclick = () => { if (battle?.S.assisted) return; battle?.assist(20 + 5 * Math.min(fr, 6)); $('bFriend').classList.add('used'); toastMsg(lang === 'ru' ? '👥 Друг пришёл на помощь!' : '👥 Your friend jumps in!'); haptic('heavy'); };
}
// 03.12: фраза босса — облачко над ним (в начале боя и когда бьёт)
let tauntT = 0, ouchT = 0;
// v26: мемная реакция босса на сильный удар / крит — не чаще раза в 4 с
const OUCH = { ru: ['Ауч! Это был мой стоп-лосс.', 'Не по фьючерсам!', 'Скам! Требую возврат!', 'Ладно, это было больно.', 'Я просто похолжу…', 'Лаги! Это лаги!', 'Ой. Ой-ой.', 'Нерф KAI, разрабы!'],
  en: ['Ouch! That was my stop-loss.', 'Not the futures!', 'Scam! Refund please!', 'Ok, that hurt.', "I'll just HODL…", "Lag! It's lag!", 'Oof. Oof-oof.', 'Devs, nerf KAI!'] };
function ouch() {
  const n = performance.now(); if (n - ouchT < 4000 || Math.random() > .5) return; ouchT = n;
  const el = $('bTaunt'), l = OUCH[lang === 'ru' ? 'ru' : 'en']; if (!el) return;
  el.textContent = l[Math.floor(Math.random() * l.length)];
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(tauntT); tauntT = setTimeout(() => el.classList.remove('on'), 1500);
}
// v26: награда видна каждые несколько секунд — «+N ₿P» вылетает из плашки очков, когда растёт добыча боя
let lootWas = 0;
function lootPop(n) {
  const p = $('ptsN')?.getBoundingClientRect(); if (!p || !p.width) return;
  const d = document.createElement('div'); d.className = 'lootpop'; d.textContent = `+${n} ₿P`;
  d.style.left = Math.round(p.left + p.width / 2) + 'px'; d.style.top = Math.round(p.bottom + 4) + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
  const pill = $('ptsN').parentElement; pill?.classList.remove('bump'); void pill?.offsetWidth; pill?.classList.add('bump');
}
function taunt(b, i) {
  const t = b.say?.[lang === 'ru' ? 'ru' : 'en']; const el = $('bTaunt'); if (!t || !el) return;
  el.textContent = i ? t[1 + Math.floor(Math.random() * (t.length - 1))] || t[0] : t[0];
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(tauntT); tauntT = setTimeout(() => el.classList.remove('on'), i ? 1800 : 2600);
}
function renderBattle(S) {
  if (!S || !fightCh) return;
  const b = BRAND.bosses[fightCh.boss];
  const bp = (100 * S.bossHp / S.bossMax) + '%', kp = (100 * S.kaiHp / S.kaiMax) + '%';
  $('bHp').style.width = $('bHpT').style.width = bp; $('bHpN').textContent = `${S.bossHp} / ${S.bossMax}`;
  $('kHp').style.width = $('kHpT').style.width = kp; $('kHpN').textContent = `${S.kaiHp}`;
  if (S.bossHp > 0 && S.bossHp <= S.bossMax * 0.25) stage?.lowHp();
  $('kSh').textContent = '🛡 ' + S.shield; $('kSup').style.width = S.superP + '%';
  renderPad(S);
  const sup = S.superP >= 100; $('bSuper').classList.toggle('ready', sup); $('kSupP').textContent = sup ? '' : Math.floor(S.superP) + '%';
  if (sup && !supWas && !S.over) { toastMsg(T3.superReady, true); haptic('medium'); } supWas = sup;
  // v16: подсказка под ареной — совет по ходу боя, иначе фишка босса
  // v22: одна понятная подсказка «что нажать сейчас» (рецепты комбо скрыты — комбо выходят сами из РУКА/НОГА)
  $('bTip').textContent = S.over ? bossTip : sup ? T3.adv.sup : (S.energy || 0) > 0 ? T3.adv.hit : S.kaiHp <= S.kaiMax * 0.35 ? T3.adv.heal : S.toBoss <= 1 ? T3.adv.strike : S.moves > 0 ? T3.adv.match : bossTip;
  $('bTurn').textContent = T.bossTurn(S.toBoss); $('bTurn').classList.toggle('warn', S.toBoss <= 1);
  if ((S.loot || 0) > lootWas) lootPop(S.loot - lootWas); lootWas = S.loot || 0;
  live = S.loot || 0; renderPts();   // 03.12: добыча боя видна в плашке очков сразу
  void b;
  if (firstFight && !S.over) handLater(S.moves ? 2500 : 700);
}
// v16: рука-подсказка в первом бою — ведёт от шарика к соседу (ход из battle.options())
let supWas = false, firstFight = false, bossTip = '', handT = 0, handN = 0, fightT0 = 0;
function handOff() { clearTimeout(handT); $('bHand').classList.remove('on'); }
function handLater(ms) {
  clearTimeout(handT); if (handN >= 5) return;
  handT = setTimeout(() => {
    if (!battle || battle.busy || battle.S?.over || screen !== 'battle') return handLater(800);
    const mv = battle.options?.()?.[0]?.m; if (!mv) return;
    const r = $('board').getBoundingClientRect(), sc = $('battle').getBoundingClientRect(), c = r.width / 7;
    const at = ([y, x]) => [r.left - sc.left + (x + 0.5) * c, r.top - sc.top + (y + 0.5) * c];
    const [a, b2] = [at(mv[0]), at(mv[1])], h = $('bHand');
    h.style.left = a[0] + 'px'; h.style.top = a[1] + 'px'; h.style.setProperty('--dx', (b2[0] - a[0]) + 'px'); h.style.setProperty('--dy', (b2[1] - a[1]) + 'px');
    h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); handN++;
  }, ms);
}
function askGiveUp() {
  $('giveH').textContent = T3.giveH; $('giveP').textContent = T3.giveP; $('giveNo').textContent = T3.giveNo; $('giveYes').textContent = T3.giveYes;
  sheet('giveup'); haptic('light');
  $('giveNo').onclick = () => closeSheets();
  $('giveYes').onclick = () => { closeSheets(); handOff(); clearTimeout(endT); killFatal(); battle?.stop(); battle = null; stage?.stop(); stage = null; openBosses(); };
}
$('bSuper').onclick = () => { if (fatal) return fatalInput('s'); battle?.superHit(); haptic('heavy'); };
// ---------- v18 (05.12): пульт боя ✊/🦵, комбо, ярость босса, добивание «ХАЛВИНГ» (combo.js) ----------
let pad = null, fatal = null, enWas = 0, padTip = false;
function renderPad(S = battle?.S) {
  if (!S) return;
  const en = S.energy || 0; $('kEn').innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${i < en ? 'on' : ''}"></i>`).join('');
  if (en > enWas) { const e = $('kEn'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  if (en > 0 && !padTip && !me.padTut && !S.over && !Q.get('stream') && S.moves > 0) { padTip = true; me.padTut = 1; save(); setTimeout(() => toastMsg(T3.padTut, true), 900); }
  enWas = en;
  for (const id of ['bP', 'bK']) $(id).classList.toggle('dim', !fatal && (en < 1 || !!S.over));
  $('bRage').style.width = (S.bossSup || 0) + '%'; $('bRageW').classList.toggle('full', (S.bossSup || 0) >= 100);
  if ((S.bossSup || 0) >= 100 && !S.rageSaid && !S.over) { S.rageSaid = 1; toastMsg(T3.bossSup, true); } else if ((S.bossSup || 0) < 100) S.rageSaid = 0;
  if (pad) $('cRow').innerHTML = pad.html();
}
function padPress(k, el) {
  el?.classList.remove('hit'); void el?.offsetWidth; el?.classList.add('hit'); setTimeout(() => el?.classList.remove('hit'), 120);
  if (fatal) return fatalInput(k);
  const S = battle?.S; if (!battle || !stage || !S || S.over) return;
  if (battle.busy) { el?.classList.add('no'); setTimeout(() => el?.classList.remove('no'), 300); return; }
  if ((S.energy || 0) < 1) { toastMsg(T3.noEnergy); sfx.bad(); el?.classList.add('no'); setTimeout(() => el?.classList.remove('no'), 300); return; }
  const r = pad.press(k).recipe, dmg = r ? r.dmg : BASE[k];
  if (!battle.padHit(dmg, r ? r.sup : 4)) return;
  stage.padMove(k, r, dmg); haptic(r ? 'heavy' : 'light');
  if (r) { S.combos++; sfx.combo?.(4); bigShake(); setTimeout(() => { const c = document.querySelector(`.crec[data-r="${r.id}"]`); c?.classList.add('done'); }, 0); }
  setTimeout(() => renderPad(), GAP_UI);
}
const GAP_UI = 1700;   // фишки рецептов гаснут, когда пауза между нажатиями вышла
for (const id of ['bP', 'bK']) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); padPress($(id).dataset.k, $(id)); });
function killFatal() { if (fatal) clearTimeout(fatal.timer); fatal = null; show('fatal', false); padFat(false); }
function padFat(on) { for (const id of ['bP', 'bK', 'bSuper']) $(id).classList.toggle('fat', on); }
// победа: босс оглушён, «ДОБЕЙ!» и последовательность из 3–4 кнопок за 4,2 с. Успел — ХАЛВИНГ (своё добивание у босса, +₿P), нет — обычный K.O.
// В эфире (?stream=1) и в автопроверках (window.__autoFatal) кнопки нажимает бот.
function askFatal(S) {
  const seq = FATAL_SEQ[fightCh.boss] || 'pks';
  fatal = { S, seq, i: 0, t0: performance.now() };
  stage?.dizzy(); sfx.special?.(); haptic('heavy');
  $('fatalH').textContent = T3.fatalH;
  $('fatalSeq').innerHTML = [...seq].map((c, i) => `<i class="${i ? '' : 'cur'}">${ICON[c]}</i>`).join('');
  show('fatal', true); padFat(true); renderPad(S);
  const bar = $('fatalT'); bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)'; void bar.offsetWidth; bar.style.transition = `transform ${FATAL_MS}ms linear`; bar.style.transform = 'scaleX(0)';
  fatal.timer = setTimeout(() => fatalDone(false), FATAL_MS);
  if (Q.get('stream') || window.__autoFatal) { const f = fatal; [...seq].forEach((c, i) => setTimeout(() => { if (fatal === f) fatalInput(c); }, 700 + i * 380)); }
}
function fatalInput(k) {
  const f = fatal; if (!f) return;
  const cells = $('fatalSeq').children;
  if (k === f.seq[f.i]) {
    cells[f.i]?.classList.remove('cur'); cells[f.i]?.classList.add('ok'); f.i++; cells[f.i]?.classList.add('cur'); sfx.pop?.(f.i); haptic('medium');
    if (f.i >= f.seq.length) fatalDone(true);
  } else {   // ошибся — заново с первой кнопки (время идёт)
    f.i = 0; [...cells].forEach((c, i) => { c.classList.remove('ok'); c.classList.toggle('cur', !i); }); const sq = $('fatalSeq'); sq.classList.remove('bad'); void sq.offsetWidth; sq.classList.add('bad'); sfx.bad(); haptic('light');
  }
}
function fatalDone(ok) {
  const f = fatal; if (!f) return; fatal = null; clearTimeout(f.timer);
  show('fatal', false); padFat(false);
  if (ok) {
    f.S.fatal = 1; sfx.super?.(); bigShake();
    stage?.fatality(() => {}); setTimeout(() => sfx.win(), 3200);
    endBattle('win', f.S, { fatal: stage?.fatalName || '' });
  } else { stage?.end('win'); setTimeout(() => sfx.win(), 1600); endBattle('win', f.S); }
  renderPad(f.S);
}
window.__pad = { press: (k) => padPress(k, $(k === 'p' ? 'bP' : k === 's' ? 'bSuper' : 'bK')), fatal: () => fatal && { seq: fatal.seq, i: fatal.i } };
const sndIcon = () => { const a = audioPrefs?.get?.() || { sfx: sfx.on, music: true }; $('bSnd').textContent = a.sfx ? '🔊' : '🔇'; $('mSnd').textContent = a.sfx ? '🔊' : '🔇'; $('mMus').classList.toggle('off', !a.music); };
$('bSnd').onclick = () => { sfx.setOn ? sfx.setOn(!sfx.on) : sfx.toggle(); sndIcon(); save(); };
$('mSnd').onclick = () => { sfx.setOn ? sfx.setOn(!sfx.on) : sfx.toggle(); sndIcon(); save(); };
$('mMus').onclick = () => { music.setOn?.(!music.on); sndIcon(); save(); };
sndIcon();
document.addEventListener('click', (e) => { if (e.target.closest('button') && screen !== 'battle') sfx.tap?.(); }, true);
// серия побед: множитель награды за победу номер n подряд (1-я — ×1, 2-я — ×1,1 … до ×1,5)
const streakMul = (n) => +(1 + BRAND.streak.step * Math.min(Math.max(0, n - 1), BRAND.streak.max)).toFixed(1);
// карта-бонус после победы: 3 рубашкой вверх, открываешь одну — остальные показываются («что могло быть»)
function dealCards() {
  const box = $('boCards'), C = BRAND.cards, tot = C.reduce((a, c) => a + c.w, 0);
  const draw = () => { let r = Math.random() * tot; for (const c of C) if ((r -= c.w) < 0) return c; return C[0]; };
  const hand = [draw(), draw(), draw()]; let done = false;
  box.innerHTML = `<b>${T2.cardsTitle}</b><div class="cards">${hand.map((c, i) => `<button class="bcard" data-i="${i}"><i class="cback">?</i><i class="face"><em>${c.icon}</em><span>${L(c)}</span></i></button>`).join('')}</div><p class="cgot"></p>`;
  show('boCards', true);
  box.querySelectorAll('.bcard').forEach((el) => { el.onclick = () => {
    if (done) return; done = true; const c = hand[+el.dataset.i]; el.classList.add('open', 'mine'); sfx.card(); haptic('ok');
    setTimeout(() => box.querySelectorAll('.bcard:not(.mine)').forEach((o) => o.classList.add('open', 'dim')), 450);
    if (c.id === 'bomb') me.bombs += c.v; else if (c.id === 'pts' || c.id === 'jack') award(c.v, 'card');
    else me.boost = Object.assign(me.boost || {}, c.id === 'shield' ? { sh: c.v } : { sup: c.v });
    box.querySelector('.cgot').textContent = T2.cardsGot(L(c)); save();
  }; });
  window.__cards = hand;
}
function endBattle(kind, S, ex = {}) {
  for (const [t, n] of Object.entries(S.popped)) me.coll[t] = (me.coll[t] || 0) + n;
  for (const [t, n] of Object.entries(S.made)) me.coll[t] = (me.coll[t] || 0) + n;
  const st = fightCh.daily ? {} : chState(fightCh.id); const b = BRAND.bosses[fightCh.boss];
  const wasBeat = !!beat()[fightCh.boss], secs = Math.max(1, Math.round((performance.now() - fightT0) / 1000));
  // v16 (QA): награды и экран итога готовим сразу (экран скрыт), а через 2,6–2,9 с (добивание и K.O.) только показываем.
  // Ушёл «‹» до таймера — clearTimeout(endT): итог не всплывёт поверх нового экрана, а награды уже начислены.
  const fill = () => {
    const win = kind === 'win';
    $('boKick').textContent = win ? T.winKick : T.loseKick; $('boTitle').textContent = win ? T.win : T.lose;
    $('boTitle').classList.toggle('lose', !win);
    $('boDetail').textContent = win ? T.winDetail(S.dealt, S.moves) : T.loseDetail;
    // 03.12: серия побед и добыча боя (сокровища + комбо; за победу — с множителем серии)
    // v17: поражение снимает BRAND.streak.lose ступеней серии, а не всю
    const was = me.streak || 0; me.streak = win ? was + 1 : Math.max(0, was - (BRAND.streak.lose ?? was)); me.bestStreak = Math.max(me.bestStreak || 0, me.streak);
    const counts = fightCh.id !== 'live' && !fightCh.test;
    if (win && counts) me.wins = (me.wins || 0) + 1;
    // v17: звёзды боя: ★ победа · ★★ HP KAI ≥ 50% · ★★★ ещё и за ≤ 16 ходов (BRAND.bossStars)
    const SB = BRAND.bossStars, fx = { stars: 0, lvl2: false, daily: null };
    if (win) fx.stars = 1 + (S.kaiHp >= S.kaiMax * SB.hpPct ? 1 : 0) + (S.kaiHp >= S.kaiMax * SB.hpPct && S.moves <= SB.moves ? 1 : 0);
    const mul = win ? streakMul(me.streak) : 1, loot = Math.round((S.loot || 0) * mul); live = 0;
    if (loot) award(loot, 'loot');
    const lootTxt = T2.loot(loot, S.gold || 0, S.maxCombo || 1, S.crits || 0);
    let fatTxt = '';   // v18: добивание ХАЛВИНГ — бонус ₿P и отметка босса (me.fatals)
    if (win && ex.fatal) { const fb = BRAND.fatalBonus ?? 25; award(fb, 'fatal'); (me.fatals ||= {})[fightCh.boss] = (me.fatals[fightCh.boss] || 0) + 1; fatTxt = `<span class="fire">${T3.fatalWin(ex.fatal)}</span>`; }
    $('boLoot').innerHTML = (win ? `<span class="bstars">${'★'.repeat(fx.stars)}${'☆'.repeat(3 - fx.stars)}<small>${fx.stars < 3 ? T3.starHint(fx.stars) : T3.star3}</small></span>` : '')
      + fatTxt + (lootTxt ? `<span>${lootTxt}</span>` : '') + (win && me.streak > 1 ? `<span class="fire">${T2.streak(me.streak, mul)}</span>` : !win && was > 1 ? `<span>${T2.streakLost(was, me.streak)}</span>` : '');
    show('boCards', false); if (win) dealCards();
    $('boGw').textContent = Q.get('gw') ? T.gwClaim : T.gwOffer;   // 03.12: раньше для «Босса дня» кнопка билета оставалась пустой
    const rw = (n) => Math.round(n * mul);
    $('boStats').innerHTML = Object.entries(S.popped).filter(([t]) => TOKEN_IDS.includes(t)).map(([t, n]) => `<span><img src="${icon(t, 40)}" alt="">${n}</span>`).join('');
    if (win) {
      if (fightCh.daily) {
        const d = (me.day ||= { date: today(), fights: 0, won: 0 }); const firstWin = !d.won; d.won = 1; if (firstWin) award(rw(BRAND.daily.win), 'daily-boss');
        if (firstWin && counts) fx.daily = dayBossWin(fightCh.boss);   // v17: сундук, ★★★ и серия Босса дня
        $('boMain').textContent = T.fight; $('boMain').onclick = () => openDay(); $('boDetail').textContent += firstWin ? ' · ' + T.dayWin(BRAND.daily.win) : '';
        show('boShare', true); $('boShare').onclick = () => shareWin(b, S, fx.stars, secs); renderBossSub(true); haptic('ok'); afterFight(true, false, fx); save(); return;
      }
      // 03.12 v12: награда за каждого босса; глава пройдена — когда побеждены все её боссы (сундук + очки главы)
      const id = fightCh.boss, first = !beat()[id]; beat()[id] = 1;
      if (counts) { me.stars[id] = Math.max(me.stars[id] || 0, fx.stars); if (fightCh.lvl2) { fx.lvl2 = true; me.lvl[id] = 2; } }
      award(rw(first ? BRAND.reward.boss : BRAND.reward.bossRepeat), 'boss');
      const ch = BRAND.chapters.find((c) => c.id === fightCh.id) || fightCh;
      const chDone = !st.boss && chBosses(ch).every((x) => beat()[x]);
      if (chDone) { st.boss = 1; award(BRAND.reward.chapter, 'chapter'); me.bombs += BRAND.chest.bombs; me.superNext = 1; $('boChest').innerHTML = `<i class="cube big"></i><b>${T.chest} +${BRAND.reward.chapter} ₿P</b><span>${T.chestTxt(BRAND.chest.bombs, BRAND.chest.superStart)}</span>`; show('boChest', true); }
      else show('boChest', false);
      if (first && ch.final) $('boDetail').textContent = T2.finalWin;
      else if (first && !bossesLeft()) $('boDetail').textContent += ' · ' + T2.finalOpen;
      const nextOpen = chDone && chOpen(chIdx + 1);
      $('boMain').textContent = nextOpen ? `▶ ${lang === 'ru' ? 'Глава' : 'Chapter'} ${BRAND.chapters[chIdx + 1].id}` : T2.toMap;
      $('boMain').onclick = () => nextOpen ? openMap(chIdx + 1) : openMap();
      haptic('ok');
    } else { $('boMain').textContent = T.fight; $('boMain').onclick = () => fightCh.daily ? openDay() : startBattle(fightCh); }
    if (!win || fightCh.daily) show('boChest', false);
    renderBossSub(win);
    show('boShare', win); $('boGw').textContent = Q.get('gw') ? T.gwClaim : T.gwOffer;
    $('boShare').onclick = () => shareWin(b, S, fx.stars, secs);
    afterFight(win, win && !wasBeat && !fightCh.daily, fx);
    save();
  };
  fill();
  clearTimeout(endT);
  // 05.12: первая победа над генералом — комикс «остров свободен» (Станок — финал и секретная концовка), потом итог
  const storyAfter = kind === 'win' && !wasBeat && !fightCh.daily && !fightCh.test && fightCh.id !== 'live';
  const bossId = fightCh.boss;
  endT = setTimeout(() => { endT = 0; battle?.stop(); battle = null; stage?.stop(); stage = null; if (storyAfter) story.after(bossId, beat(), () => go('bover')); else go('bover'); }, ex.fatal ? 4700 : kind === 'win' ? 2900 : 2600);   // v18: ХАЛВИНГ ~4,5 с   // 01.12: сначала добивание и K.O. на сцене
}
let endT = 0;

// 30.11 розыгрыш KAI (kai/tggrow.py): сыграл раунд → «Забрать билет» → бот получает /start gwplay и даёт билет
function claimTicket() {
  const url = `https://t.me/${BRAND.giveawayBot}?start=gwplay`;
  haptic('ok');
  // v16: без tg.close() — игра остаётся открытой; это одна строка-ссылка внизу итога
  if (tg?.openTelegramLink) tg.openTelegramLink(url); else open(url, '_blank');
}
$('bGw').onclick = claimTicket; $('boGw').onclick = claimTicket;

// ---------- босс дня: от сети и рынка (комиссии mempool.space, цена за 24 ч CoinGecko) ----------
let dayInfo = null;
async function bossOfDay() {
  if (dayInfo?.date === today()) return dayInfo;
  const D = BRAND.daily; let boss = null, why = T.dayWhy.rot;
  const get = (u) => Promise.race([fetch(u).then((r) => r.json()), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]);
  try { const f = await get('https://mempool.space/api/v1/fees/recommended'); if (f.fastestFee >= D.gasFee) { boss = 'gas'; why = T.dayWhy.gas(f.fastestFee); } } catch {}
  if (!boss) try {
    const c = await get('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true');
    const ch = +(c.bitcoin?.usd_24h_change || 0).toFixed(1);
    if (ch <= D.bearPct) { boss = 'bear'; why = T.dayWhy.bear(ch); } else if (ch >= D.pumpPct) { boss = 'pump'; why = T.dayWhy.pump(ch); }
  } catch {}
  if (!boss && D.weekend && [0, 6].includes(new Date().getDay())) { boss = D.weekend; why = T.dayWhy.weekend; }   // 03.12: выходные — финальный Станок
  if (!boss) { const n = Math.floor(Date.now() / 864e5); boss = D.rotate[n % D.rotate.length]; }
  dayInfo = { date: today(), boss, why }; return dayInfo;
}
async function openDay() {
  if (me.day?.date !== today()) me.day = { date: today(), fights: 0, won: 0 };
  const left = BRAND.daily.fights + (me.day.extra || 0) - me.day.fights;   // 06.12: extra — бои из магазина (Ядра/Stars)
  if (left <= 0) { go('menu'); toastMsg(T.dayNone + (lang === 'ru' ? ' · ещё бои — в 🛒 Магазине' : ' · more fights in the 🛒 Shop'), true); return arsenal ? arsenal.open('mk') : market?.openStore(); }
  const info = await bossOfDay();
  me.day.fights++; save();
  startBattle({ id: 'day', boss: info.boss, daily: true });
  toastMsg(`${T.day}: ${L(BRAND.bosses[info.boss])} — ${info.why} · ${T.dayLeft(left - 1)}`, true);
}
$('bDay').onclick = openDay;

// ---------- викторина перед боем ----------
function askQuiz(done) {
  const list = BRAND.quiz[lang]; const n = Math.floor(Math.random() * list.length); const [q, opts, right] = list[n];
  const order = opts.map((o, i) => i).sort(() => Math.random() - 0.5);
  $('qzQ').textContent = q; $('qzR').textContent = '';
  $('qzO').innerHTML = order.map((i) => `<button class="btn alt" data-i="${i}">${opts[i]}</button>`).join('');
  show('quiz'); tg?.BackButton?.show(); window.__quizRight = right;
  $('qzO').querySelectorAll('button').forEach((b) => { b.onclick = () => {
    const ok = +b.dataset.i === right; b.classList.add(ok ? 'right' : 'wrong'); haptic(ok ? 'ok' : 'heavy');
    $('qzO').querySelectorAll('button').forEach((x) => { x.disabled = true; if (+x.dataset.i === right) x.classList.add('right'); });
    $('qzR').textContent = ok ? T.quizOk : T.quizNo(opts[right]);
    setTimeout(() => { if ($('quiz').classList.contains('hidden')) return; show('quiz', false); done(ok ? BRAND.quiz.shield : 0); }, 1300);   // закрыли «‹» — бой не начинаем
  }; });
}

// ---------- задания ----------
function dailyInfo() {
  const d = me.daily; const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const streak = d.last === today() ? d.streak : d.last === y ? d.streak + 1 : 1;
  const day = ((streak - 1) % 7) + 1, D7 = BRAND.daily7;   // v17: награды 7 дней — объекты (₿P, сундук, редкие, скин на 7-й день)
  const rew = D7 ? D7[day - 1] : { pts: BRAND.reward.daily[day - 1] }, next = D7 ? D7[day % 7] : { pts: BRAND.reward.daily[day % 7] };
  return { can: d.last !== today(), day, streak, rew, next, pts: rew.pts || 0 };
}
function questsReady() { return dailyInfo().can || Object.values(qWait).some((t) => t && Date.now() >= t); }
const qWait = {};   // задание → когда можно «Проверить»
const chan = () => BRAND.tg[lang];
const QUESTS = () => [
  { id: 'daily', d: dailyInfo() },
  { id: 'tg', url: `https://t.me/${chan()}`, wait: 3, bot: true, pts: BRAND.reward.tg, gift: () => { me.bombs += 2; } },
  { id: 'x', url: `https://x.com/${BRAND.x}`, wait: 30, pts: BRAND.reward.x, ext: true },
  { id: 'bot', share: true, pts: 50 },
  { id: 'home', home: true, pts: 50 },
  { id: 'friend', info: true },
];
// 02.12 связка игра → канал: бонус за подписку на Telegram KAI виден на первом экране, после победы над боссом — зов в канал
function renderSub() {
  const b = $('bSub'); const done = !!me.q.tg; show('bSub', !done); if (done) return;
  b.textContent = T.subMenu(qWait.tg && Date.now() >= qWait.tg);
  b.onclick = () => { openQuests(); questTap('tg'); };
}
function renderBossSub(win) {
  // v16: зов в канал — только без подписки и раз в 3 победы (1-я, 4-я, 7-я…), иначе экран итога перегружен
  const done = !!me.q.tg; let on = !!win && !done;
  if (on) { me.subN = (me.subN || 0) + 1; on = me.subN % 3 === 1; }
  const box = $('boSub'); show('boSub', on); if (!on) return;
  box.innerHTML = `<span>${T.subWin}</span><div class="subbtns"><button class="btn mini main" data-s="tg">${T.subBtn}</button></div>`;
  box.querySelectorAll('button[data-s]').forEach((b) => { b.onclick = () => {
    haptic('light');
    if (b.dataset.s === 'tg') { go('menu'); openQuests(); return questTap('tg'); }   // бонус и проверка — тем же заданием
    const url = 'https://t.me/kai_games'; if (tg?.openTelegramLink) tg.openTelegramLink(url); else open(url, '_blank');
  }; });
}
function openQuests() { sheet('quests'); renderQuests(); }
function renderQuests() {
  $('qNote').textContent = T.qNote;
  const tgDone = !!me.q.tg, tgCheck = qWait.tg && Date.now() >= qWait.tg;
  $('qHero').innerHTML = `<div class="qhero ${tgDone ? 'ok' : ''}"><div class="gifts">${T.gift.map((g) => `<span>${g}</span>`).join('')}</div><b>${tgDone ? T.heroDone : T.heroTitle}</b>`
    + (tgDone ? '' : `<button class="btn main cta" data-q="tg">${tgCheck ? T.heroCheck : T.heroBtn} <em>+200 ₿P</em> ›</button><p class="micro">${T.heroSub}</p>`) + '</div>';
  $('qHero').querySelectorAll('button[data-q]').forEach((b) => { b.onclick = () => questTap(b.dataset.q); });
  $('qList').innerHTML = QUESTS().filter((q) => q.id !== 'tg').map((q) => {
    const [title, sub] = T.q[q.id];
    let btn = '';
    if (q.id === 'daily') { btn = q.d.can ? `<button class="btn mini main" data-q="daily">${T.take}</button>` : `<button class="btn mini done">${T.done}</button>`; return `<div class="quest"><div><b>${title}</b><span>${sub(q.d.day, rewTxt(q.d.rew))}</span></div>${btn}</div>`; }
    if (me.q[q.id]) btn = `<button class="btn mini done">${T.done}</button>`;
    else if (q.info) btn = `<button class="btn mini alt" data-q="${q.id}">${T.go}</button>`;
    else if (qWait[q.id]) { const s = Math.ceil((qWait[q.id] - Date.now()) / 1000); btn = s > 0 ? `<button class="btn mini alt" disabled>${T.wait(s)}</button>` : `<button class="btn mini main" data-q="${q.id}">${T.check}</button>`; }
    else btn = `<button class="btn mini alt" data-q="${q.id}">${T.go} ›</button>`;
    return `<div class="quest"><div><b>${title}</b><span>${sub}</span></div>${btn}</div>`;
  }).join('');
  $('qList').querySelectorAll('button[data-q]').forEach((b) => { b.onclick = () => questTap(b.dataset.q); });
}
setInterval(() => { if (!$('quests').classList.contains('hidden')) renderQuests(); renderPts(); if (screen === 'menu') renderSub(); }, 1000);
function questTap(id) {
  const q = QUESTS().find((x) => x.id === id); haptic('light');
  if (id === 'daily') { const d = dailyInfo(); if (!d.can) return; me.daily = { last: today(), streak: d.streak }; const got = giveRew(d.rew); save(); sfx.chest?.(); toastMsg(`${T3.dayGot(d.day)}: ${got.join(' · ')}`, true); unlockSkins(); renderMenu(); return renderQuests(); }
  if (id === 'friend') { if (me.friendsAt && Date.now() - me.friendsAt < 3e5) { closeSheets(); return openInvite(); } const url = `https://t.me/${BOT}?start=qchk`; if (tg?.openTelegramLink) { tg.openTelegramLink(url); setTimeout(() => { try { tg.close(); } catch {} }, 400); } else open(url, '_blank'); return; }
  if (q.share) { shareLink(T.shareText); me.q[id] = 1; award(q.pts, id); return renderQuests(); }
  if (q.home) {
    if (tg?.addToHomeScreen) { try { tg.addToHomeScreen(); } catch {} }
    me.q[id] = 1; award(q.pts, id); return renderQuests();
  }
  if (q.bot && qWait[id] && Date.now() >= qWait[id]) {   // «Проверить» — бот смотрит подписку и выдаёт подписанный код (kai/gamequest.py)
    const url = `https://t.me/${BOT}?start=qchk`;
    if (tg?.openTelegramLink) { tg.openTelegramLink(url); setTimeout(() => { try { tg.close(); } catch {} }, 400); } else open(url, '_blank');
    return;
  }
  if (qWait[id] && Date.now() >= qWait[id]) {   // X: проверить нельзя — бонус без проверки (в учёте verified: false)
    me.q[id] = { at: Date.now(), verified: false }; q.gift?.(); award(q.pts, id); delete qWait[id];
    if (id === 'tg') toastMsg(lang === 'ru' ? '🔓 Новые боссы открыты · +2 ₿-бомбы' : '🔓 New bosses unlocked · +2 ₿ bombs');
    return renderQuests();
  }
  qWait[id] = Date.now() + q.wait * 1000;
  if (q.ext) { if (tg?.openLink) tg.openLink(q.url); else open(q.url, '_blank'); }
  else if (tg?.openTelegramLink) tg.openTelegramLink(q.url); else open(q.url, '_blank');
  renderQuests();
}
$('bQuests').onclick = openQuests;

// ---------- коллекция ----------
const LV = [0, 50, 200, 1000];
function openColl() {
  sheet('coll');
  const items = [...BRAND.tokens.map((t) => ({ id: t.id, name: L(t).split(' · ')[0], sub: L(t).split(' · ')[1] })), ...BRAND.heroes.map((h) => ({ id: h.id, name: L(h), sub: L(h.did), hero: true }))];
  $('collGrid').innerHTML = items.map((it) => {
    const n = me.coll[it.id] || 0; const thr = it.hero ? [0, 1, 10, 50] : LV; const lv = thr.filter((x) => n >= x).length - 1; const nx = thr[lv + 1];
    const got = n > 0 || !it.hero;
    return `<div class="ccard lv${lv} ${got ? '' : 'none'} ${it.hero ? 'hero' : ''}"><img src="${icon(it.id, 96)}" alt=""><b>${it.name}</b><span>${it.sub}</span><em>${T.lvl[lv]} · ${n}${nx ? ' / ' + nx : ''}</em></div>`;
  }).join('');
}

// ---------- лидеры и друг ----------
function openTop() {
  sheet('top'); $('top').querySelector('h2').textContent = T.myTitle;
  const runs = me.runs || [];
  $('topList').innerHTML = runs.length ? runs.map((r, i) => `<li><span class="r">${i + 1}</span><span class="n">${T.recRow(r.n, r.g || 0)}</span><span class="s">${r.s}</span></li>`).join('') : `<li>${T.empty}</li>`;
  $('topMe').textContent = T.soon;
}
// 06.12: ссылка друга сразу открывает игру (Main Mini App): startapp=ref_<id>; подарок другу и счёт — через бота (market.js)
function refLink() { const id = tgUser?.id || devUser?.id || 0; return `https://t.me/${BOT}?startapp=ref_${id}`; }
// v26 (владелец: «кнопка поделиться победой с картинкой»): пиксельная карточка K.O. — KAI в позе победы, побитый босс, время, комбо, звёзды.
// Есть системное «Поделиться» с файлами — отправляем картинку и ссылку; нет — показываем карточку (сохранить) и кнопку «Отправить другу».
async function winCard(b, S, stars, secs) {
  const w = 240, h = 300, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#0d0a14'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1b1530'; for (let i = 0; i < 40; i++) g.fillRect((i * 53) % w, (i * 37) % 150, 1, 1);
  g.strokeStyle = '#1f58d6'; g.lineWidth = 1;   // неоновый пол
  for (let y = 205, k = 1; y < h; y += k, k += 2) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(w, y + .5); g.stroke(); }
  for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(w / 2 + i * 8, 205); g.lineTo(w / 2 + i * 60, h); g.stroke(); }
  g.fillStyle = '#ff2bd6'; g.fillRect(0, 204, w, 1);
  const im = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const bs = await im(`media/px/boss-${fightCh.boss}-112.png?v=26`);
  if (bs) g.drawImage(bs, 124 * 5, 0, 124, 124, 112, 84, 124, 124);
  const A = kaiAtlas(82); await A.p;
  if (A.ready) { const f = A.by.win || A.by.idle0; g.drawImage(A.sheet(skinCol()), f[2], f[3], f[4], f[5], 62 - f[4] / 2, 206 - f[5], f[4], f[5]); }
  const txt = (s, x, y, size, col, al = 'center') => { g.font = `${size}px Unbounded`; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = '#0d0a14'; g.fillText(s, x + 1, y + 1); g.fillText(s, x + 2, y + 2); g.fillStyle = col; g.fillText(s, x, y); };
  await document.fonts?.load?.('24px Unbounded').catch(() => {});
  txt('K.O.!', w / 2, 46, 40, '#ffe39a');
  txt((lang === 'ru' ? 'ПОБЕДА НАД: ' : 'DEFEATED: ') + L(b).toUpperCase(), w / 2, 66, 8, '#00f0ff');
  const STAR = ['....#....', '...###...', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '##.....##'];   // пиксельная звезда 9×9
  for (let i = 0; i < 3; i++) { const x = w / 2 - 34 + i * 24, y = 72, on = i < stars;
    STAR.forEach((r, yy) => [...r].forEach((ch, xx) => { if (ch !== '#') return; g.fillStyle = '#0d0a14'; g.fillRect(x + xx * 2 + 1, y + yy * 2 + 1, 2, 2); }));
    STAR.forEach((r, yy) => [...r].forEach((ch, xx) => { if (ch !== '#') return; g.fillStyle = !on ? '#33364a' : yy < 4 ? '#ffe39a' : '#ffb547'; g.fillRect(x + xx * 2, y + yy * 2, 2, 2); })); }
  const mm = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  const row = lang === 'ru' ? [`ВРЕМЯ ${mm}`, `КОМБО x${S.maxCombo || 1}`, `УРОН ${S.dealt || 0}`] : [`TIME ${mm}`, `COMBO x${S.maxCombo || 1}`, `DMG ${S.dealt || 0}`];
  g.fillStyle = '#2e2650'; g.fillRect(8, 222, w - 16, 26); g.fillStyle = '#ff2bd6'; g.fillRect(8, 248, w - 16, 2);
  row.forEach((s, i) => txt(s, 8 + (w - 16) * (i + .5) / 3, 239, 8, '#f4f5ff'));
  txt('BITCOIN HUNTERS', w / 2, 272, 16, '#f7931a');
  txt(lang === 'ru' ? 'ПОБЕЙ МОЙ РЕКОРД · @' + BOT : 'BEAT MY TIME · @' + BOT, w / 2, 290, 8, '#9095aa');
  pixArt(g, w, h, false);
  const o = document.createElement('canvas'); o.width = w * 3; o.height = h * 3; const q = o.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(c, 0, 0, w * 3, h * 3);
  return o;
}
async function shareWin(b, S, stars, secs) {
  haptic('light'); const text = T.shareWinText(L(b));
  let c = null; try { c = await winCard(b, S, stars, secs); } catch { return shareLink(text); }
  try {
    const blob = await new Promise((r) => c.toBlob(r, 'image/png')), file = new File([blob], 'bitcoin-hunters-ko.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: text + ' ' + refLink() }); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  const u = c.toDataURL('image/png'); $('winImg').src = u; $('winSave').href = u;
  $('winH').textContent = lang === 'ru' ? 'Твоя победа' : 'Your win'; $('winP').textContent = lang === 'ru' ? 'Удержи картинку, чтобы сохранить, и отправь другу' : 'Long-press the picture to save it, then send it to a friend';
  $('winSend').textContent = lang === 'ru' ? '📣 Отправить другу' : '📣 Send to a friend'; $('winSave').textContent = lang === 'ru' ? '💾 Сохранить' : '💾 Save';
  $('winSend').onclick = () => shareLink(text); sheet('winCard');
}
window.__winCard = (sec = 47) => winCard(BRAND.bosses[fightCh?.boss || 'bear'], window.__battle?.S || { maxCombo: 5, dealt: 420 }, 3, sec).then((c) => c.toDataURL());   // для проверки карточки
function shareLink(text) {
  const url = `https://t.me/share/url?url=${encodeURIComponent(refLink())}&text=${encodeURIComponent(text)}`;
  if (tg?.openTelegramLink) tg.openTelegramLink(url); else open(url, '_blank');
}
function openInvite() {
  sheet('invite'); $('refLink').textContent = refLink(); $('refCount').textContent = market?.ok ? market.invite(me.friends || 0) : '';
  $('bRefCheck').textContent = market?.T.check || ''; show('bRefCheck', !!market?.ok); $('bRefCheck').onclick = () => market?.checkFriends();
}
$('bStore').onclick = () => arsenal?.open();
$('bShop').onclick = () => openShop(); $('bInvite').onclick = openInvite;   // v17: «Рекорды» переехали в «Награды», на их месте — Мастерская
$('bShare').onclick = () => shareLink(T.shareText);
$('bCopy').onclick = async () => { try { await navigator.clipboard.writeText(refLink()); $('bCopy').textContent = T.copied; } catch {} };
$('bPlay').onclick = () => openMap(chOpen(1) && chState(1).boss ? 1 : 0);
// v16 (QA): код города (startCity, cityGate, миникарта, #bFree) удалён — world.js его больше не строит. Острова оставлены: на них идёт эфир

// ---------- управление и HUD забега ----------
$('world').addEventListener('pointerdown', (e) => { if (game.G.state === 'play') { game.tap(e.clientX, e.clientY); haptic('light'); } });
let toastT = 0;
// v16: тост горит столько, чтобы успеть прочитать (длинный — дольше)
function toastMsg(text, lg) { const t = $('toast'); if (!text) return; t.textContent = text; t.className = 'on' + (lg ? ' lg' : ''); clearTimeout(toastT); toastT = setTimeout(hideToast, Math.min(5000, (lg ? 2500 : 1400) + String(text).length * (lg ? 40 : 25))); }
function hideToast() { clearTimeout(toastT); const t = $('toast'); if (t) t.className = ''; }
document.body.appendChild($('toast'));   // тост виден на всех экранах
let vStreak = 0, vLast = 0, lastTick = 0;
function vSound(ev) {   // v16: звуки бонус-забега
  if (ev.type === 'collect') { if (ev.kind === 'gold') sfx.vgold?.(); else if (ev.kind === 'runner') sfx.vrunner?.(); else if (ev.kind !== 'chest') { const n = performance.now(); vStreak = n - vLast < 1500 ? vStreak + 1 : 0; vLast = n; sfx.vcoin?.(vStreak); } }
  else if (ev.type === 'fud') sfx.vfud?.(); else if (ev.type === 'wave') sfx.vwave?.(); else if (ev.type === 'vchestup') sfx.vchestUp?.(); else if (ev.type === 'vchest') sfx.vchest?.();
  else if (ev.type === 'over') { sfx.vover?.(); music.start?.('menu'); }
}
function hud() {
  const G = game.G;
  for (const ev of game.takeEvents()) {
    if (inBonus) vSound(ev);
    if (ev.type === 'collect') { if (ev.kind === 'gold') toastMsg(T2.gold, true); else if (ev.kind !== 'chest') toastMsg(inBonus ? `+${ev.pts} ₿P${ev.mul > 1 ? ' · ' + T3.combo(ev.mul) : ''}${ev.kind === 'runner' ? ' · ' + T3.runner : ''}` : `+${ev.pts}  ${ev.num}`, ev.legend); haptic(ev.legend || ev.kind === 'gold' ? 'heavy' : 'light'); }
    else if (ev.type === 'legend') { toastMsg(T.legend, true); haptic('medium'); }
    else if (ev.type === 'car') { toastMsg(T.haz.car); haptic('heavy'); }
    else if (ev.type === 'burn') { toastMsg(T.haz.burn, true); haptic('heavy'); }
    else if (ev.type === 'fud') { toastMsg(inBonus ? T3.vfud : T.haz.fud, true); haptic('heavy'); }
    else if (ev.type === 'lavawarn') { toastMsg(T.haz.warn, true); haptic('medium'); }
    else if (ev.type === 'over') finishHunt();
    else if (ev.type === 'chest') { toastMsg(T2.chest, true); haptic('medium'); }
    else if (ev.type === 'wave') { toastMsg(T3.wave(ev.room)); haptic('light'); }
    else if (ev.type === 'vchestup') { toastMsg(T3.vchestUp, true); haptic('medium'); }
    else if (ev.type === 'vchest') { toastMsg(T3.vchest, true); haptic('heavy'); }
  }
  if (G.state === 'play' && screen === 'hud') {
    if (live !== G.score) { live = G.score; renderPts(); }
    if (hunt) { $('hGoal').textContent = T.goalHud(G.score, hunt.goal); $('hGoal').classList.toggle('ok', G.score >= hunt.goal); }
    const s = Math.ceil(G.left); $('hTime').textContent = s; $('hTime').classList.toggle('low', s <= 10);
    if (inBonus && s <= 5 && s > 0 && s !== lastTick) { lastTick = s; sfx.tick?.(s === 1); music.tension?.(1); }
    const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
    $('arrows').innerHTML = game.markers().filter((m) => m.off).map((m) => {
      const a = Math.atan2(-m.y, m.x); const k = Math.min((cx - 26) / Math.abs(Math.cos(a) || 1e-6), (cy - 90) / Math.abs(Math.sin(a) || 1e-6));
      return `<i class="${m.fud ? 'fud' : m.legend ? 'lg' : ''}" style="left:${cx + Math.cos(a) * k}px;top:${cy + Math.sin(a) * k}px;transform:rotate(${a * 180 / Math.PI + 90}deg)"></i>`;
    }).join('');
  }
  requestAnimationFrame(hud);
}
requestAnimationFrame(hud);
window.__bg = bg;
window.__game = game; window.__stars = STARS.enabled;
window.__app = { screen: () => screen, chapters: BRAND.chapters, streamFight: (i) => startBattle(BRAND.chapters[i], { asked: 1 }), streamBoss: (boss) => startBattle({ id: 'live', boss, daily: true }, { asked: 1 }), bosses: BRAND.bosses,openMap, startBattle: (i = 0) => startBattle(BRAND.chapters[i]), fight: (b) => startBattle({ id: 'test', boss: b, daily: true, test: true }), quiz: askQuiz, openDay, startHunt, openQuests, openColl, me: () => me, go, startBonus, openBosses, openRew, showTut, renderMenu, openShop: () => openShop(), questTap: (id) => questTap(id), bossTap: (id, l2) => bossTap(id, l2), save: () => save() };
void HERO_IDS; void ONLINE; void API; void initData;

// код задания от бота: ?qv=<base64 JSON>.<подпись r||s> — проверяем подпись открытым ключом и что код наш и свежий
// 06.12: проверка подписи вынесена — тем же ключом бот подписывает покупки (?pv=) и подарок друга (rf)
async function verifyCode(code, maxAge) {
  const [body, sig] = code.split('.'); const un = (x) => Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((x.length + 3) % 4)), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('jwk', { ...BRAND.questKey, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, un(sig), new TextEncoder().encode(body));
  const d = JSON.parse(new TextDecoder().decode(un(body)));
  return ok && String(d.u) === String(tgUser?.id) && Date.now() / 1000 - d.t <= maxAge ? d : null;
}
async function applyBuyCode(code) {   // покупки Stars от бота: bl = [[товар, id платежа], …], срок кода 30 дней
  try { const d = await verifyCode(code, 30 * 864e2); if (!d || !Array.isArray(d.bl)) throw new Error('bad'); market?.applyBuys(d.bl); arsenal ? arsenal.open('mk') : market?.openStore(); return true; }
  catch (e) { console.warn('pv', e); toastMsg(lang === 'ru' ? 'Код покупки не подошёл — нажми «Восстановить покупки» в Магазине' : 'The purchase code did not fit — tap “Restore purchases” in the Shop', true); return false; }
}
async function applyQuestCode(code) {
  try {
    const d = await verifyCode(code, 3600);
    if (!d) { qvBad(); return false; }   // v16 (QA): не молчим
    const extra = market?.onCode(d) || [];   // 06.12: Ядра за подписку, подарок другу (rf), награда за друзей (f)
    if (!('tg' in d)) { if (extra.length) toastMsg(extra.join(' · '), true); save(); return 'rf'; }   // код подарка друга — без проверки подписки
    me.friends = Math.max(me.friends || 0, d.f || 0); me.friendsAt = Date.now();
    if (extra.length) setTimeout(() => toastMsg(extra.join(' · '), true), 2600);
    if (d.tg) {
      const was = me.q.tg;
      me.q.tg = { at: Date.now(), verified: true };
      if (!was) { me.bombs += 2; award(BRAND.reward.tg, 'tg-verified'); }
      toastMsg(lang === 'ru' ? '✅ Подписка есть — новые боссы открыты' : '✅ Follow verified — new bosses unlocked', true);
    } else toastMsg(lang === 'ru' ? 'Бот не видит подписку — подпишись и нажми «Проверить» ещё раз' : 'The bot doesn’t see your follow — follow and tap “Check” again', true);
    save(); return true;
  } catch (e) { console.warn('qv', e); qvBad(); return false; }
}
function qvBad() { toastMsg(lang === 'ru' ? 'Код проверки устарел — нажми «Проверить» в Заданиях ещё раз' : 'The check code expired — tap “Check” in Quests again', true); }
window.__applyQuestCode = applyQuestCode;

// =====================================================================================
// v14 (03.12, владелец: «при входе непонятно, что делать»): главный экран «В БОЙ», выбор босса, обучение в 3 шага,
// награды (₿P, редкие токены, сундуки, усилители, скины KAI), бонус-забег 30 с в Хранилище — билет за победу или раз в 4 ч.
// =====================================================================================
const N0 = chBosses(BRAND.chapters[0]).length;   // v16: сколько боссов открыто с первого входа
const T3 = lang === 'ru' ? {
  play: '⚔ В БОЙ', playSub: (n, t) => (n ? `боссы ${n}/${t} · бей любого` : 'шарики 3 в ряд = удары KAI'),
  bonus: '🏃 Бонус-забег', bonusReady: (n) => (n > 1 ? `готов · билетов ${n}` : 'готов · 30 секунд'), bonusWait: (t) => `через ${t} · или победи босса`,
  rew: '📦 Награды', bossesT: '// ВЫБЕРИ БОССА', prog: (n, t) => `Побеждено ${n} из ${t} · победи всех — откроется финал`,
  beat: '✓ ПОБЕЖДЁН · ещё раз', fight: '⚔ В БОЙ', finalLock: (n) => `🔒 Победи всех боссов (осталось ${n})`,
  tut: [
    ['Бой шариками', 'Меняй соседние шарики: 3 в ряд — KAI бьёт, 4 и больше — спецприём. Что делает каждый шарик — внизу экрана боя.'],
    ['Выбирай босса', `Начни с любого из ${N0} боссов — остальные откроются по ходу. Победишь всех — финал: Печатный Станок BRRR.`],
    ['Награды и бонус', 'За победу — ₿P, редкие токены, сундуки, усилители и скины KAI. И билет в бонус-забег: 30 секунд собираешь монеты в Хранилище биткоинов.'],
  ],
  tutChips: ['₿P', 'сундук', 'забег'],
  next: 'Дальше ▶', go: '⚔ В бой!', skip: 'Пропустить',
  rewH: '📦 Награды', pts: 'Очки ₿P', rare: 'Редкие токены', chests: 'Сундуки', open: '📦 Открыть сундук', boosts: 'Усилители на следующий бой', skins: 'Скины KAI',
  wear: 'Надеть', worn: '✓ надет', skinNeed: (n) => `победи ${n} боссов`, skinChest: 'выпадает из сундука', noBoost: 'пока нет — после победы выбери карту-бонус', coll: '🧩 Коллекция шариков',
  boostNames: { sh: (v) => `🛡 Щит ${v}`, sup: (v) => `⚡ Суперудар ${v}%`, bombs: (v) => `💣 ₿-бомбы ×${v}` },
  chestGot: '📦 сундук', skinGot: (n) => `👕 скин «${n}»`, ticket: '🏃 билет в бонус-забег',
  chestOpen: { pts: (v) => `📦 +${v} ₿P`, boost: (t) => `📦 Усилитель: ${t}`, rare: (t) => `📦 Редкие токены: ${t}`, skin: (n) => `📦 Новый скин KAI: ${n}` },
  toBonus: '🏃 Бонус-забег', nextBoss: '⚔ Следующий босс', toBosses: '⚔ К выбору босса', retry: '↻ Реванш',
  runner: 'поймал убегающую монету!', vfud: '✕ FUD! −5 и KAI оглушён',
  wave: (r) => `💰 Волна монет: ${({ gold: 'Хранилище', mine: 'Майнинг', srv: 'Серверная', pool: 'Мемпул' })[r] || ''}!`, vchestUp: '📦 Появился сундук — успей забрать!', vchest: '📦 Сундук твой — откроешь в «Наградах»',
  bonusNo: 'Бонус-забег откроется после победы над боссом или через', bonusDetail: (n, g, c) => `монет ${n} · золотых ${g} · сундуков ${c}`, bonusHi: '👆 Тапай, куда бежать. Хватай монеты, красные FUD — мимо!',
  // v16: бой — короткая легенда, СУПЕР, советы, сдаться; вступление бонус-забега
  legShort: { btc: '×2', nat: 'пинок', tap: 'щит', trac: 'лечит', ord: 'супер' },
  superReady: '⚡ СУПЕР готов — жми!',
  padP: 'РУКА', padK: 'НОГА', noEnergy: '⚡ Нет заряда — собери шарики', padTut: '⚡ Заряд есть! Жми ✊ и 🦵 — собирай комбо ✊✊🦵',
  fatalH: 'ДОБЕЙ!', fatalWin: (n) => `ХАЛВИНГ! ${n} · +${BRAND.fatalBonus ?? 25} ₿P`, bossSup: '🔥 Ярость полна — СУПЕР-удар босса! Набери щит 🛡',
  adv: { heal: '❤ Мало HP — собирай Trac (красные): лечит', strike: '⚠ Босс бьёт на этом ходу — TAP даст щит', sup: '⚡ СУПЕР готов — жми кнопку справа', hit: '👊 Заряд есть — жми РУКА или НОГА', match: '🔁 Собери 3 шарика в ряд — заряди удар' },
  giveH: 'Сдаться?', giveP: 'Бой не засчитается, потраченные ₿-бомбы не вернутся.', giveNo: '⚔ Продолжить бой', giveYes: 'Сдаться',
  vIntro: 'Тапни, куда бежать', vIntroSub: 'хватай ₿-монеты · красные FUD — мимо',
  // v17: Мастерская, вход дня, звёзды, уровень 2, скины по победам, забег
  shop: '🔧 Мастерская', shopH: '🔧 Мастерская KAI', shopP: 'Прокачай KAI за ₿P и редкие токены — сильнее в каждом бою.',
  shopFoot: 'Редкие токены падают за победы и из сундуков. Корпус качается на Gator, лечение — на Trac, щит — на TAP, суперудар — на Ordinals.',
  upGo: 'Улучшить', upMax: 'МАКС', upLv: (n) => `ур. ${n}/5`, upDone: (n, v) => `🔧 ${n}: теперь ${v}`,
  dayN: (d) => `День ${d} из 7`, dayTake: '· забери:', dayNext: '· завтра:', dayGot: (d) => `🎁 День ${d}`, rareN: (n) => `редкие ×${n}`,
  dayStreak: (n) => `⚔ Босс дня ${n} дн. подряд`,
  starHint: (n) => (n === 1 ? '★★ — победи, сохранив половину HP' : '★★★ — то же, но за 16 ходов или быстрее'), star3: 'все 3 звезды!',
  lv2: 'Ур. 2', tierT: 'сложность',
  skinWins: (n) => `${n} побед`, skinBrrr2: 'победи BRRR на ур. 2', skinStars: (n) => `${n} звёзд боссов`, skinDay7: '7-й день входа', skinRare: (n) => `по ${n} каждого редкого`, craft: '✨ Собрать',
  combo: (m) => `комбо ×${m}`, vStar3: '★★★ — сундук дня твой!',
} : {
  play: '⚔ FIGHT', playSub: (n, t) => (n ? `bosses ${n}/${t} · fight any` : 'match 3 tokens = KAI strikes'),
  bonus: '🏃 Bonus run', bonusReady: (n) => (n > 1 ? `ready · ${n} tickets` : 'ready · 30 seconds'), bonusWait: (t) => `in ${t} · or beat a boss`,
  rew: '📦 Rewards', bossesT: '// PICK A BOSS', prog: (n, t) => `Beaten ${n} of ${t} · beat them all to unlock the final boss`,
  beat: '✓ BEATEN · again', fight: '⚔ FIGHT', finalLock: (n) => `🔒 Beat every boss first (${n} left)`,
  tut: [
    ['Token fights', 'Swap neighbouring tokens: 3 in a row — KAI strikes, 4+ — a special move. What each token does is shown under the board.'],
    ['Pick a boss', `Start with any of ${N0} bosses — the rest unlock as you go. Beat them all for the final: the Money Printer BRRR.`],
    ['Rewards and bonus', 'Each win gives ₿P, rare tokens, chests, boosters and KAI skins. Plus a bonus-run ticket: 30 seconds of grabbing coins in the Bitcoin Vault.'],
  ],
  tutChips: ['₿P', 'chest', 'run'],
  next: 'Next ▶', go: '⚔ Fight!', skip: 'Skip',
  rewH: '📦 Rewards', pts: '₿P points', rare: 'Rare tokens', chests: 'Chests', open: '📦 Open a chest', boosts: 'Boosters for the next fight', skins: 'KAI skins',
  wear: 'Wear', worn: '✓ equipped', skinNeed: (n) => `beat ${n} bosses`, skinChest: 'drops from chests', noBoost: 'none yet — pick a bonus card after a win', coll: '🧩 Token collection',
  boostNames: { sh: (v) => `🛡 Shield ${v}`, sup: (v) => `⚡ Super ${v}%`, bombs: (v) => `💣 ₿ bombs ×${v}` },
  chestGot: '📦 chest', skinGot: (n) => `👕 skin “${n}”`, ticket: '🏃 bonus-run ticket',
  chestOpen: { pts: (v) => `📦 +${v} ₿P`, boost: (t) => `📦 Booster: ${t}`, rare: (t) => `📦 Rare tokens: ${t}`, skin: (n) => `📦 New KAI skin: ${n}` },
  toBonus: '🏃 Bonus run', nextBoss: '⚔ Next boss', toBosses: '⚔ Pick a boss', retry: '↻ Rematch',
  runner: 'caught a runaway coin!', vfud: '✕ FUD! −5, KAI is stunned',
  wave: (r) => `💰 Coin wave: ${({ gold: 'Vault', mine: 'Mining', srv: 'Servers', pool: 'Mempool' })[r] || ''}!`, vchestUp: '📦 A chest appeared — grab it!', vchest: '📦 Chest is yours — open it in Rewards',
  bonusNo: 'The bonus run opens after a boss win or in', bonusDetail: (n, g, c) => `coins ${n} · gold ${g} · chests ${c}`, bonusHi: '👆 Tap where to run. Grab coins, avoid red FUD!',
  legShort: { btc: '×2', nat: 'kick', tap: 'shield', trac: 'heal', ord: 'super' },
  superReady: '⚡ SUPER is ready — tap it!',
  padP: 'PUNCH', padK: 'KICK', noEnergy: '⚡ No charge — match some orbs', padTut: '⚡ Charged! Tap ✊ and 🦵 — chain combos ✊✊🦵',
  fatalH: 'FINISH IT!', fatalWin: (n) => `HALVING! ${n} · +${BRAND.fatalBonus ?? 25} ₿P`, bossSup: '🔥 Rage is full — boss SUPER incoming! Get a shield 🛡',
  adv: { heal: '❤ Low HP — grab Trac (red): it heals', strike: '⚠ Boss strikes this turn — TAP gives a shield', sup: '⚡ SUPER is ready — tap the button on the right', hit: '👊 Charged — tap PUNCH or KICK', match: '🔁 Match 3 orbs — charge a hit' },
  giveH: 'Give up?', giveP: 'The fight won’t count, spent ₿ bombs are gone.', giveNo: '⚔ Keep fighting', giveYes: 'Give up',
  vIntro: 'Tap where to run', vIntroSub: 'grab ₿ coins · skip red FUD',
  shop: '🔧 Workshop', shopH: '🔧 KAI Workshop', shopP: 'Upgrade KAI with ₿P and rare tokens — stronger in every fight.',
  shopFoot: 'Rare tokens drop for wins and from chests. Hull uses Gator, healing uses Trac, shield uses TAP, super uses Ordinals.',
  upGo: 'Upgrade', upMax: 'MAX', upLv: (n) => `lv ${n}/5`, upDone: (n, v) => `🔧 ${n}: now ${v}`,
  dayN: (d) => `Day ${d} of 7`, dayTake: '· claim:', dayNext: '· tomorrow:', dayGot: (d) => `🎁 Day ${d}`, rareN: (n) => `rare ×${n}`,
  dayStreak: (n) => `⚔ Boss of the day ${n} days in a row`,
  starHint: (n) => (n === 1 ? '★★ — win with half your HP left' : '★★★ — same, in 16 moves or less'), star3: 'all 3 stars!',
  lv2: 'Lv 2', tierT: 'difficulty',
  skinWins: (n) => `${n} wins`, skinBrrr2: 'beat BRRR on Lv 2', skinStars: (n) => `${n} boss stars`, skinDay7: '7th check-in day', skinRare: (n) => `${n} of each rare`, craft: '✨ Craft',
  combo: (m) => `combo ×${m}`, vStar3: '★★★ — today’s chest is yours!',
};
const RARE = BRAND.rare, SKINS = [...BRAND.skins, ...(BRAND.skinsMore || [])];   // v17: + Сатоши, Халвинг, Ордината
const rareIcon = (r, s = 40) => (r.logo ? `<img src="${icon(r.logo, s)}" alt="">` : `<i class="rsign" style="color:${r.color}">${r.sign}</i>`);
function inv() {   // v16 (QA): по типам, а не ||= (skins:"gold" или chests:"2" ломали награды)
  if (!isObj(me.rare)) me.rare = {}; if (!isObj(me.boost)) me.boost = {}; if (!Array.isArray(me.skins) || !me.skins.length) me.skins = ['base'];
  if (typeof me.skin !== 'string') me.skin = 'base'; for (const k of ['chests', 'tickets', 'bonusFree']) if (!isNum(me[k])) me[k] = 0;
  if (!me.wmig) { me.wmig = 1; me.wins = Math.max(me.wins || 0, ALL_BOSSES.filter((id) => beat()[id]).length); }   // v17: старые игроки — победы = побеждённые боссы
  if (ticketsCap() && me.tickets > ticketsCap()) me.tickets = ticketsCap();
  return me;
}
const skinCol = () => SKINS.find((s) => s.id === inv().skin)?.col || null;
const beatN = () => ALL_BOSSES.filter((id) => beat()[id]).length;
function bonusState() {
  inv(); const now = Date.now(), free = now >= me.bonusFree;
  return { ready: free || me.tickets > 0, free, tickets: me.tickets, wait: Math.max(0, me.bonusFree - now) };
}
const hm = (ms) => { const m = Math.ceil(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин`.replace(' ч', lang === 'ru' ? ' ч' : 'h').replace(' мин', lang === 'ru' ? ' мин' : 'm') : `${m} ${lang === 'ru' ? 'мин' : 'min'}`; };
function renderMenu() {
  requestAnimationFrame(() => { const h = document.querySelector(".menuHero"); const u = kaiURL({ size: 420, skin: skinCol() || null }); if (h && h.getAttribute("src") !== u) h.src = u; });   // v17: KAI в меню — та же кукла, что в бою, в цвете скина
  inv();
  $('playT').textContent = T3.play; $('playSub').textContent = T3.playSub(beatN(), ALL_BOSSES.length);
  const b = bonusState();
  $('bonusT').textContent = T3.bonus; $('bonusSub').textContent = b.ready ? T3.bonusReady(b.tickets + (b.free ? 1 : 0)) : T3.bonusWait(hm(b.wait));
  $('bBonus').classList.toggle('ready', b.ready);
  $('rewT').textContent = T3.rew; show('rewDot', me.chests > 0);
  show('bStore', !!arsenal); if (arsenal) { $('storeT').textContent = arsenal.T.h; $('storeSub').textContent = `${fmt(me.pts || 0)} ₿P` + (market?.ok ? ' · ' + market.T.storeSub(market.gems()) : ''); show('storeDot', arsenal.affordable() || !!market?.seasonReady?.()); }   // 06.12
  { const st = document.querySelector('#menu .top .sticker'); if (st) st.textContent = arsenal?.title() || T.sticker;   // 06.12 витрина: титул, рамка и дрон в меню
    const h = document.querySelector('.menuHero'); if (h) h.className = 'menuHero' + (arsenal?.frame() ? ' fr-' + arsenal.frame() : '');
    const dr = arsenal?.drone(); show('menuDrone', !!dr); if (dr) $('menuDrone').className = 'menuDrone ' + dr; }
  // v17: Мастерская и полоска «День N из 7» (вместо строки-описания, когда игрок уже играл)
  $('shopT').textContent = T3.shop; show('shopDot', canUpgrade());
  const d = dailyInfo(), played = !!me.daily.last || (me.wins || 0) > 0;
  show('bDayS', played); show('mTag', !played);
  if (played) { $('bDayS').innerHTML = d.can ? `<b>🎁 ${T3.dayN(d.day)}</b> ${T3.dayTake} ${rewTxt(d.rew)}` : `<b>✓ ${T3.dayN(d.day)}</b> ${T3.dayNext} ${rewTxt(d.next)}`; $('bDayS').classList.toggle('ready', d.can); }
}
$('bDayS').onclick = () => { openQuests(); if (dailyInfo().can) questTap('daily'); };
setInterval(() => { if (screen === 'menu') renderMenu(); }, 30000);

// ---------- выбор босса ----------
function bossLock(id) {
  const ci = BRAND.chapters.findIndex((c) => chBosses(c).includes(id)), ch = BRAND.chapters[ci];
  if (ch.final && ch.boss === id && bossesLeft() > 0) return { ci, ch, why: T3.finalLock(bossesLeft()), final: 1 };
  if (!chOpen(ci)) return { ci, ch, why: T.chLocked[ch.gate] || T.chLocked.ch2 };
  return { ci, ch, why: null };
}
// v16: порядок боссов — BRAND.order (геймдизайн, от лёгкого к трудному), без него — как в главах
// пока в brand.js нет order — порядок руководителя студии 04.12: gas → paper → fud → bear …
const bossOrder = () => { const o = BRAND.order || ['gas', 'paper', 'fud', 'bear']; return [...ALL_BOSSES].sort((a, b) => (o.includes(a) ? o.indexOf(a) : 99) - (o.includes(b) ? o.indexOf(b) : 99)); };
const firstBoss = () => bossOrder().find((id) => !bossLock(id).why) || 'gas';
// первый запуск: один шаг обучения → сразу бой с самым лёгким боссом, без викторины, с рукой-подсказкой
function startFirstFight() { const id = firstBoss(), lk = bossLock(id); chIdx = lk.ci; story.before(id, beat(), () => startBattle({ ...lk.ch, boss: id }, { asked: 1, first: 1 })); }
// 05.12: сюжет (story.js). ?story=0 — без комиксов (старые проверки); в эфире вставок и купюр нет
const STORY_ON = Q.get('story') !== '0';
const story = createStory({ lang, sfx, haptic, me: () => me, save: () => save(), order: [...bossOrder(), 'brrr'], stream: !!Q.get('stream') || !STORY_ON });
let storyFight = null;
window.__story = story;

function openBosses() {
  go('bosses');
  $('bossesT').textContent = T3.bossesT; $('bossProg').textContent = T3.prog(beatN(), ALL_BOSSES.length);
  const fin = BRAND.chapters.find((c) => c.final)?.boss;
  const ids = [...bossOrder(), fin].filter(Boolean);
  $('bossGrid').innerHTML = ids.map((id) => {
    const b = BRAND.bosses[id], lk = bossLock(id), done = beat()[id];
    // v17: сложность ★1–5 (BRAND.bossTier), звёзды боя ★★☆, уровень 2 после ★★★; на узком экране — короткое имя
    const st = lk.why ? lk.why : done ? T3.beat : T3.fight, tier = BRAND.bossTier?.[id] || 0, sN = me.stars[id] || 0, l2 = me.lvl[id] >= 2;
    const nm = innerWidth < 360 && b.short ? L(b.short) : L(b);
    const lv2 = !lk.why && sN >= 3 ? `<em class="lv2 ${l2 ? 'done' : ''}" data-l2="1">${l2 ? '✓ ' : '🔥 '}${T3.lv2}</em>` : '';
    return `<button class="bcard2 ${done ? 'done' : ''} ${lk.why ? 'lock' : ''} ${id === fin ? 'final' : ''}" data-b="${id}"><i style="background-image:url(${bossArt(id)})"></i>`
      + (tier ? `<u class="tier" title="${T3.tierT} ${tier}/5">${pips(tier)}</u>` : '') + (done ? `<u class="bst">${'★'.repeat(sN)}${'☆'.repeat(3 - sN)}</u>` : '')
      + `<b>${nm}</b><span>${L(b.tip)}</span><em>${st}</em>${lv2}</button>`;
  }).join('');
  $('bossGrid').querySelectorAll('.bcard2').forEach((el) => { el.onclick = (e) => bossTap(el.dataset.b, !!e.target.closest('[data-l2]')); });
  // 05.12: карта Империи Станка — острова генералов серые, освобождённые неоновые; тап по острову = выбор босса
  for (let i = 1; i <= 10; i++) setTimeout(() => { if (screen === 'bosses') pxCanvas($('wmap')); }, i * 250);   // v25: карта в пикселях (сюжет дорисовывает её ~1,4 с)
  requestAnimationFrame(() => { const r = story.drawMap($('wmap'), beat(), (id) => bossTap(id)); $('wmapS').textContent = story.T.mapS(r.found); $('bossesT').textContent = story.T.mapT(r.freed, r.total); });
}
function bossTap(id, lvl2 = false) {
  const lk = bossLock(id);
  if (lk.why) { toastMsg(lk.why, true); haptic('light'); if (lk.ch.gate === 'tg' && !lk.final) setTimeout(openQuests, 900); return; }
  haptic('medium'); chIdx = lk.ci;
  const go2 = () => startBattle({ ...lk.ch, boss: id, ...(lvl2 ? { lvl2: 1 } : {}) });
  if (lvl2) go2(); else story.before(id, beat(), go2);   // 05.12: комикс-вставка перед первым боем с генералом
}

// ---------- обучение ----------
let tutI = 0;
function showTut(i = 0, first = false) {
  tutI = i; sheet('tut');
  const [h, p] = T3.tut[i];
  const vis = [
    `<div class="tv">${['btc', 'btc', 'btc'].map((t) => `<img src="${icon(t, 64)}" alt="">`).join('')}<b>→</b><img class="k" src="media/toon/kai-punch.webp" alt=""></div>`,
    `<div class="tv">${bossOrder().slice(0, 4).map((x) => `<img class="bf" src="${bossArt(x)}" alt="">`).join('')}<b>→</b><img class="bf big" src="${bossArt('brrr')}" alt=""></div>`,
    `<div class="tv"><span class="chip">${T3.tutChips[0]}</span>${RARE.slice(0, 3).map((r) => rareIcon(r, 48)).join('')}<span class="chip">📦 ${T3.tutChips[1]}</span><span class="chip">🏃 ${T3.tutChips[2]}</span></div>`,
  ][i];
  $('tutVis').innerHTML = vis; $('tutH').textContent = h; $('tutP').textContent = p;
  const last = first || i === T3.tut.length - 1;
  $('tutDots').innerHTML = first ? '' : T3.tut.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
  $('tutNext').textContent = last ? T3.go : T3.next; $('tutSkip').textContent = T3.skip;
  show('tutSkip', !last || first);   // v16: на последнем шаге справки «Пропустить» не нужна
  $('tutNext').onclick = () => { if (!last) return showTut(tutI + 1); me.tut = 1; save(); closeSheets(); if (first) startFirstFight(); else openBosses(); };
  $('tutSkip').onclick = () => { me.tut = 1; save(); show('tut', false); if (screen === 'menu') tg?.BackButton?.hide(); };
}
$('bHelp').onclick = () => showTut(0);
// 05.12: «Смотреть снова» — пролог, освобождённые острова, финал, секрет
$('mStory').onclick = () => { sheet('storyS'); $('storyH').textContent = story.T.menuT; $('storyP').textContent = story.T.menuP; story.menuList($('storyL'), beat()); };
$('storyL').addEventListener('pick', () => closeSheets());

// ---------- награды ----------
function openRew() {
  inv(); sheet('rew'); $('rewH').textContent = T3.rewH;
  const bo = me.boost || {}, boosts = [bo.sh && T3.boostNames.sh(bo.sh), bo.sup && T3.boostNames.sup(bo.sup), me.bombs && T3.boostNames.bombs(me.bombs)].filter(Boolean);
  $('rewBody').innerHTML = `
    <div class="rsec"><h3>${T3.pts}</h3><div class="rbig">₿P ${fmt(me.pts)}</div></div>
    <div class="rsec"><h3>${T3.rare}</h3><div class="rgrid">${RARE.map((r) => `<div class="rtok">${rareIcon(r, 56)}<b>${L(r)}</b><em>×${me.rare[r.id] || 0}</em></div>`).join('')}</div></div>
    <div class="rsec"><h3>${T3.chests} · ${me.chests}</h3>${me.chests ? `<button class="btn main" id="rewOpen">${T3.open}</button>` : `<p class="sub">${T3.noBoost.split('—')[0].trim() === T3.noBoost ? '' : ''}${lang === 'ru' ? 'сундуки падают за первые победы над боссами и в бонус-забеге' : 'chests drop for first boss wins and in the bonus run'}</p>`}</div>
    <div class="rsec"><h3>${T3.boosts}</h3><p class="sub">${boosts.length ? boosts.join(' · ') : T3.noBoost}</p></div>
    <div class="rsec"><h3>${T3.skins}</h3><div class="sgrid">${SKINS.map((s) => {
      const own = me.skins.includes(s.id), on = me.skin === s.id, craft = !own && s.how === 'rareSet' && rareSetOk(s);
      return `<button class="skin ${own ? 'own' : ''} ${on ? 'on' : ''} ${craft ? 'craft' : ''}" data-s="${s.id}"><img src="${kaiURL({ size: 160, skin: s.col || null })}" alt=""><b>${L(s)}</b><em>${on ? T3.worn : own ? T3.wear : craft ? T3.craft : '🔒 ' + skinCond(s)}</em></button>`;
    }).join('')}</div></div>
    <div class="grid2"><button class="btn alt" id="rewShop">${T3.shop}</button><button class="btn alt" id="rewColl">${T3.coll}</button></div>
    <button class="btn alt" id="rewTop">${T.top}</button>`;
  $('rewShop').onclick = () => { show('rew', false); openShop(); };
  $('rewTop').onclick = () => { show('rew', false); openTop(); };
  $('rewBody').querySelectorAll('.skin.craft').forEach((el) => { el.onclick = () => {   // v17: «Ордината» — собрать из редких токенов
    const s = SKINS.find((x) => x.id === el.dataset.s); if (!s || !rareSetOk(s)) return;
    for (const r of RARE) me.rare[r.id] -= s.v; me.skins.push(s.id); me.skin = s.id; save(); sfx.chest?.(); haptic('ok'); toastMsg(T3.skinGot(L(s)), true); openRew(); }; });
  $('rewOpen') && ($('rewOpen').onclick = openChest);
  $('rewColl').onclick = () => { show('rew', false); openColl(); };
  $('rewBody').querySelectorAll('.skin.own').forEach((el) => { el.onclick = () => { me.skin = el.dataset.s; save(); haptic('ok'); sfx.card?.(); openRew(); }; });
}
$('bColl').onclick = openRew;
// v17: условие скина для подписи «🔒 …»
function skinCond(s) {
  if (s.how === 'chest' || (s.chest && !s.how)) return T3.skinChest;
  if (s.how === 'brrr2') return T3.skinBrrr2;
  if (s.how === 'shop') return market?.T.skinShop || 'shop';   // 06.12: магазин и пропуск сезона
  if (s.how === 'pass') return market?.T.skinPass || 'pass';
  if (s.how === 'stars') return `${T3.skinStars(s.v)} (${Math.min(starSum(), s.v)}/${s.v})`;
  if (s.how === 'day7') return T3.skinDay7;
  if (s.how === 'rareSet') return T3.skinRare(s.v);
  return `${T3.skinWins(s.wins)} (${Math.min(me.wins || 0, s.wins)}/${s.wins})`;
}

// ---------- v17: Мастерская KAI — прокачка за ₿P и редкие токены, применяется в бою через opt createBattle ----------
const pips = (n, of = 5) => `<s class="pips">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</s>`;   // v17: точки уровня/сложности
const upCost = (lv) => ({ pts: UP.cost[lv], rare: UP.rareNeed[lv] });
const canUp = (u) => { const lv = upLv(u.id); if (lv >= 5) return false; const c = upCost(lv); return me.pts >= c.pts && (me.rare[u.rare] || 0) >= c.rare; };
const canUpgrade = () => !!UP && UP.list.some(canUp);
const upVal = (u, v) => (u.opt === 'kaiMax' ? `${v} HP` : u.opt === 'shieldMax' ? `🛡 ${v}` : `×${String(v).replace('.', lang === 'ru' ? ',' : '.')}`);
function openShop() {
  if (!UP) return; inv(); sheet('shop'); $('shopH').textContent = T3.shopH; $('shopP').textContent = T3.shopP;
  $('shopBody').innerHTML = UP.list.map((u) => {
    const lv = upLv(u.id), max = lv >= 5, c = max ? null : upCost(lv), r = RARE.find((x) => x.id === u.rare);
    const okP = c && me.pts >= c.pts, okR = c && (me.rare[u.rare] || 0) >= c.rare;
    return `<div class="upg ${max ? 'max' : ''}"><div class="ui">${rareIcon(r, 40)}</div><div class="ut"><b>${L(u)}</b><span>${L(u.sub)}: <i>${upVal(u, u.v[lv])}</i>${max ? '' : ` → <i class="nx">${upVal(u, u.v[lv + 1])}</i>`}</span>`
      + `<span class="lvl">${pips(lv)} ${T3.upLv(lv)}</span>`
      + (max ? '' : `<span class="cost"><em class="${okP ? '' : 'no'}">₿P ${fmt(c.pts)}</em> <em class="${okR ? '' : 'no'}">${L(r)} ${Math.min(me.rare[u.rare] || 0, c.rare)}/${c.rare}</em></span>`)
      + `</div><button class="btn mini ${max ? 'done' : okP && okR ? 'main' : 'alt'}" data-u="${u.id}" ${max || !(okP && okR) ? 'disabled' : ''}>${max ? T3.upMax : T3.upGo}</button></div>`;
  }).join('') + `<p class="sub">${T3.shopFoot}</p>`;
  $('shopBody').querySelectorAll('button[data-u]').forEach((b) => { b.onclick = () => {
    const u = UP.list.find((x) => x.id === b.dataset.u); if (!u || !canUp(u)) return;
    const c = upCost(upLv(u.id)); me.pts -= c.pts; me.rare[u.rare] -= c.rare; me.up[u.id] = upLv(u.id) + 1;   // трата ₿P: earned не трогаем
    save(); renderPts(); sfx.go?.(); haptic('ok'); toastMsg(T3.upDone(L(u), upVal(u, u.v[me.up[u.id]])), true); openShop(); renderMenu();
  }; });
}

function pickW(list) { const tot = list.reduce((a, c) => a + c.w, 0); let r = Math.random() * tot; for (const c of list) if ((r -= c.w) < 0) return c; return list[0]; }
function giveRare(n) { const got = {}; for (let i = 0; i < n; i++) { const r = RARE[(Math.random() * RARE.length) | 0]; me.rare[r.id] = (me.rare[r.id] || 0) + 1; got[r.id] = (got[r.id] || 0) + 1; } return got; }
const rareTxt = (got) => Object.entries(got).map(([id, n]) => `${L(RARE.find((r) => r.id === id))} ×${n}`).join(', ');
function openChest() {
  inv(); if (me.chests <= 0) return; me.chests--;
  let c = pickW(BRAND.chest2), msg;
  const lockedChestSkin = SKINS.find((s) => (s.chest || s.how === 'chest') && !me.skins.includes(s.id));
  if (c.id === 'skin' && !lockedChestSkin) c = BRAND.chest2[0];
  if (c.id === 'pts') { const v = Math.round(c.v[0] + Math.random() * (c.v[1] - c.v[0])); award(v, 'chest'); msg = T3.chestOpen.pts(v); }
  else if (c.id === 'boost') { const k = Math.random(); let t; if (k < .4) { me.boost.sh = (me.boost.sh || 0) + 15; t = T3.boostNames.sh(15); } else if (k < .75) { me.boost.sup = Math.min(100, (me.boost.sup || 0) + 40); t = T3.boostNames.sup(40); } else { me.bombs += 1; t = T3.boostNames.bombs(1); } msg = T3.chestOpen.boost(t); }
  else if (c.id === 'rare') msg = T3.chestOpen.rare(rareTxt(giveRare(c.v)));
  else { me.skins.push(lockedChestSkin.id); msg = T3.chestOpen.skin(L(lockedChestSkin)); }
  save(); sfx.chest?.(); haptic('ok'); toastMsg(msg, true); openRew(); renderMenu();
}
// v17: скины по числу побед (wins) и особым условиям (how): brrr2 — BRRR на уровне 2, stars — сумма звёзд, day7 — награда 7-го дня,
// rareSet — собрать вручную в «Наградах» (тратит по v каждого редкого), chest — из сундука
const starSum = () => Object.values(me.stars || {}).reduce((a, x) => a + x, 0);
const rareSetOk = (s) => RARE.every((r) => (me.rare[r.id] || 0) >= s.v);
function skinReady(s) {
  if (s.how === 'brrr2') return me.lvl?.brrr >= 2;
  if (s.how === 'stars') return starSum() >= s.v;
  if (s.how) return false;   // chest, day7, rareSet — выдаются отдельно
  return s.wins != null && (me.wins || 0) >= s.wins;
}
function unlockSkins() { inv(); const got = []; for (const s of SKINS) if (!me.skins.includes(s.id) && skinReady(s)) { me.skins.push(s.id); got.push(s); } return got; }
function giveSkin(id) { const s = SKINS.find((x) => x.id === id); if (!s || me.skins.includes(id)) return null; me.skins.push(id); return s; }
// награда-объект (вход дня, звёзды, серия Босса дня): { pts, chests, rare, skin } → выдаём и возвращаем фишки для экрана
function giveRew(r) {
  const out = [];
  if (r.pts) { award(r.pts, 'rew'); out.push(`+${r.pts} ₿P`); }
  if (r.chests) { me.chests += r.chests; out.push(`📦×${r.chests}`); }
  if (r.rare) { const g = giveRare(r.rare); out.push(rareTxt(g)); }
  if (r.skin) { const sk = giveSkin(r.skin); if (sk) out.push(T3.skinGot(L(sk))); }
  if (r.gems && market?.ok) { market.give({ gems: r.gems }); out.push(`🔷+${r.gems}`); }   // 06.12: Ядра
  return out;
}
const rewTxt = (r) => [r.pts && `+${r.pts} ₿P`, r.chests && `📦${r.chests > 1 ? '×' + r.chests : ''}`, r.gems && `🔷${r.gems}`, r.rare && T3.rareN(r.rare), r.skin && !me.skins?.includes(r.skin) && `👕 ${L(SKINS.find((x) => x.id === r.skin))}`].filter(Boolean).join(' · ');
// Босс дня: первая победа дня — сундук, ★★★ этому боссу, серия дней подряд (награды на 3-й и 7-й день)
function dayBossWin(boss) {
  const D = BRAND.dailyBoss || {}, y = new Date(Date.now() - 864e5).toISOString().slice(0, 10), db = me.dayBoss;
  if (db.last === today()) return null;
  db.streak = db.last === y ? db.streak + 1 : 1; db.last = today();
  if (D.stars) me.stars[boss] = Math.max(me.stars[boss] || 0, D.stars);
  const chips = giveRew({ chests: D.chests || 0 });
  const st = D.streakAt?.[db.streak]; if (st) chips.push(...giveRew(st));
  return { streak: db.streak, chips };
}
// Мастерская: уровни прокачек → opt боя (kaiMax, healK, shieldMax, superK)
const UP = BRAND.upgrades;
function ticketsCap() { return BRAND.bonus?.ticketsMax || 0; }   // потолок билетов (v17)
const upLv = (id) => Math.max(0, Math.min(5, me.up?.[id] || 0));
const upOpt = () => (UP ? Object.fromEntries(UP.list.map((u) => [u.opt, u.v[upLv(u.id)]])) : {});
const L2 = () => BRAND.bossStars?.lvl2 || { hp: 1.2, hit: 1.1, pts: 60, rare: 1 };
// награды за бой: показываем «фишками» на экране итога
function afterFight(win, first, fx = {}) {
  inv(); const chips = [];
  if (win) {
    const got = giveRare(1 + (first ? 1 : 0) + (Math.random() < .3 ? 1 : 0) + (me.streak && me.streak % (BRAND.streak.rareAt || 99) === 0 ? 1 : 0));
    for (const [id, n] of Object.entries(got)) { const r = RARE.find((x) => x.id === id); chips.push(`<span>${rareIcon(r, 32)}+${n} ${L(r)}</span>`); }
    // v17: сундук — за первую победу; за повтор — BRAND.chestRepeat + 5% за ступень серии
    const pCh = (BRAND.chestRepeat ?? .25) + (BRAND.streak.chest || 0) * Math.min(me.streak || 0, BRAND.streak.max);
    if (first || Math.random() < pCh) { me.chests++; chips.push(`<span class="hot">${T3.chestGot}</span>`); }
    if (fx.lvl2) { const l = L2(); award(l.pts, 'lvl2'); const g = giveRare(l.rare); chips.push(`<span class="hot">${T3.lv2} · +${l.pts} ₿P · ${rareTxt(g)}</span>`); }
    if (fx.daily) { fx.daily.chips.forEach((c) => chips.push(`<span class="hot">${c}</span>`)); if (fx.daily.streak > 1) chips.push(`<span class="fire">${T3.dayStreak(fx.daily.streak)}</span>`); }
    const gm = market?.fightGems(fightCh?.boss, first, fx.lvl2 && !fightCh?.test); if (gm) chips.push(`<span class="hot">🔷 +${gm}</span>`);   // 06.12: Ядра за нового босса и ур. 2
    // v17: билет в забег — за первую победу над боссом и первую победу дня, больше ticketsMax не копится
    const tMax = BRAND.bonus.ticketsMax ?? 99;
    if ((first || me.firstWinDay !== today()) && me.tickets < tMax) { me.firstWinDay = today(); me.tickets = Math.min(tMax, me.tickets + 1); chips.push(`<span>${T3.ticket}</span>`); }
    else if (first || me.firstWinDay !== today()) me.firstWinDay = today();
    // звёзды боссов: награды за сумму (10 / 20 / 30)
    const sum = starSum();
    for (const g of BRAND.bossStars?.goals || []) if (sum >= g.n && !me.starGoals.includes(g.n)) { me.starGoals.push(g.n); chips.push(`<span class="hot">★${g.n}: ${giveRew(g).join(' · ')}</span>`); }
    for (const s of unlockSkins()) chips.push(`<span class="hot">${T3.skinGot(L(s))}</span>`);
  }
  $('boRew').innerHTML = chips.join(''); show('boRew', chips.length > 0);
  const b = bonusState();
  show('boBonus', b.ready); $('boBonus').textContent = T3.toBonus; $('boBonus').onclick = startBonus;
  if (win) { $('boMain').textContent = T3.nextBoss; $('boMain').onclick = openBosses; }
  else if (!fightCh.daily) $('boMain').textContent = T3.retry;
  save();
}

// ---------- бонус-забег 30 с (Хранилище биткоинов, world.js режим vault) ----------
let inBonus = false;
function startBonus() {
  const b = bonusState();
  if (!b.ready) { toastMsg(`${T3.bonusNo} ${hm(b.wait)}`, true); haptic('light'); return; }
  if (b.free) me.bonusFree = Date.now() + BRAND.bonus.freeHours * 3600e3; else me.tickets--;
  save();
  hunt = null; inBonus = true; live = 0; show('hGoal', false); go('hud');
  music.start?.('vault'); music.tension?.(0); vStreak = 0; vLast = 0; lastTick = 0;
  game.start({ vault: 1, time: BRAND.bonus.time }); $('hTime').textContent = BRAND.bonus.time; $('hTime').classList.remove('low');
  haptic('medium');
  // v16: перед стартом — пауза с подсказкой «Тапни, куда бежать» (первый раз 2,2 с, потом 1,2 с)
  if (Q.get('intro') === '0') return;
  const vi = $('vIntro'), long = !(me.vIntro >= 2); me.vIntro = (me.vIntro || 0) + 1;
  $('vIntroT').textContent = T3.vIntro; $('vIntroS').textContent = T3.vIntroSub; show('vIntro', true);
  game.pause(true);
  setTimeout(() => { show('vIntro', false); game.pause(false); }, long ? 2200 : 1200);
}
$('bBonus').onclick = startBonus;

(async () => {
  me = await loadLocal(); try { if (me.snd) audioPrefs.set(me.snd); } catch {} sndIcon(); renderPts(); inv(); renderMenu();
  // v16 (QA): старт — через go('menu'): мир и шейдер спят под картинкой меню (кроме эфира — там мир виден по бокам)
  if (!Q.get('stream') && screen === 'menu') go('menu');
  if (Q.get('stream') === '1') import('./stream.js').then((m) => m.startStream(window.__app, game));
  // 06.12: магазин и Ядра (market.js; shop.json — список и цены, общий с ботом). В эфире не нужен
  if (!Q.get('stream')) {
    arsenal = createArsenal({ lang, me: () => me, save, toast: toastMsg, sheet, $, show, haptic, sfx, rare: RARE, rareIcon, kaiURL, skins: SKINS, fmt, market: () => market,
      rerender: () => { renderPts(); if (screen === 'menu') renderMenu(); } }); window.__arsenal = arsenal;
    const shop = await loadShop();
    market = createMarket({ lang, tg, uid: tgUser?.id || devUser?.id || 0, bot: BOT, me: () => me, save, award, toast: toastMsg, sheet, $, show, haptic, sfx, skins: SKINS, kaiURL,
      rerender: () => { renderPts(); if (screen === 'menu') renderMenu(); } }, shop);
    renderMenu(); window.__market = market;
  }
  const sp = tg?.initDataUnsafe?.start_param || Q.get('start') || '';
  const qv = !!Q.get('qv') || !!Q.get('pv') || sp.startsWith('ref_');
  if (Q.get('qv') && (await applyQuestCode(Q.get('qv'))) !== 'rf') openQuests();
  if (Q.get('pv')) await applyBuyCode(Q.get('pv'));   // 06.12: покупка Stars — кнопка «Забрать» от бота
  if (sp.startsWith('ref_')) market?.refArrive(sp.slice(4).replace(/\D/g, ''));   // 06.12: пришёл по ссылке друга
  // приглашение по ссылке ?startapp=play / map — сразу на карту
  if (initData && sp.startsWith('sv_')) await importCode(sp);   // 06.12: перенос из веб-версии
  webBar();
  if (sp === 'map' || sp === 'play') openMap();
  // v16: один шаг → сразу бой. Не поверх Заданий после ?qv= и не поверх уже начатого боя (лист затемнял арену)
  // 05.12: игру открыл — начинается сюжет (заставка один раз, и старым игрокам тоже); новичку после неё — шаг обучения и первый бой
  else if (!qv && !Q.get('stream') && STORY_ON && !me.st?.intro) setTimeout(() => { if (screen === 'menu' && !document.body.classList.contains('sheeton') && !story.open) story.intro(() => { if (screen === 'menu' && !me.tut && !Object.keys(beat()).length && !me.rounds) showTut(0, true); }); }, 600);
  else if (!qv && !me.tut && !Q.get('stream') && !Object.keys(beat()).length && !me.rounds) setTimeout(() => { if (screen === 'menu' && !document.body.classList.contains('sheeton')) showTut(0, true); }, 600);
})().finally(() => { $('loading').style.opacity = 0; setTimeout(() => $('loading').remove(), 400); window.__ready = true; });
