// BLOCK HUNTERS — мини-приложение Telegram: меню → карта главы → забеги по островам → бой с боссом «значки».
// Очки всегда в верхней плашке. Задания (подписки, друг, вход по дням) дают очки, ₿-бомбы и открывают главу 2.
// Прогресс — Telegram CloudStorage (на пользователя), запасной — localStorage. Сервер (Worker) — позже.
import { game } from './world.js';
import { STARS } from './stars.js';   // платежи Stars выключены (STARS.enabled = false)
import { BRAND } from './brand.js';
import { createBattle } from './battle.js';
import { icon, TOKEN_IDS, HERO_IDS, logosReady } from './tokens.js';
import { createStage } from './fighters.js';
import { createBg } from './bg.js';
import { sfx } from './sfx.js';

const tg = window.Telegram?.WebApp;
const Q = new URLSearchParams(location.search);
// 03.12: название игры — только BRAND.name (владелец выбирает Block Hunters / Bitcoin Hunters); логотип и заголовок ставятся отсюда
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
    play: '▶ Играть', quests: '🎁 Задания', coll: '🧩 Коллекция', top: '🏆 Лидеры', invite: '👥 Друг', free: '🏙 Город Биткоина · 90 с',
    map: 'Карта', again: '↻ Ещё раз', result: '// забег окончен', super: 'СУПЕР',
    level: (n) => `Остров ${n}`, bossLvl: 'Босс', goal: (g) => `Цель: ${g} очков`, goalHud: (s, g) => `${s} / ${g}`,
    next: '▶ Дальше', toBoss: '⚔ К боссу', retry: '↻ Ещё раз',
    stars: (a, b, c) => `★ ${a} · ★★ ${b} · ★★★ ${c}`, locked: 'Сначала пройди прошлый остров',
    chLocked: { tg: '🔒 Глава 2 — за подписку на канал KAI в Telegram (задание в 🎁)', ch2: '🔒 Глава 3 — победи любого босса главы 2' },
    bombs: (n) => `₿-бомбы на бой: ${n} (каждые ${BRAND.charge.per} ₿-блоков из забегов = 1)`,
    bossTurn: (n) => n <= 1 ? 'удар на этом ходу!' : `удар через ${n}`,
    win: 'ПОБЕДА', lose: 'KAI упал', winKick: '// босс повержен', loseKick: '// попробуй ещё',
    winDetail: (d, m) => `урон ${d} · ходов ${m}`, loseDetail: 'Собирай Trac — лечит, TAP — щит. Пробеги острова ещё раз: больше ₿-бомб на старте.',
    nextCh: '▶ Глава 2', fight: '⚔ Ещё бой', shareWin: '📣 Поделиться победой',
    toast: { ice: '❄ Значок во льду — лопни рядом', nomatch: 'Нужно 3 в ряд', shuffle: '🔀 Ходов нет — перемешал', freeze: '❄ Медведь заморозил значки', eat: '🐋 Кит проглотил ₿ и лечится', gas: '☁ Монстр Газа надул газа', fog: '🌫 FUD-Лорд напустил туман страха', paper: '🧻 Бумажные Руки слили твой супер и щит', hack: '🦝 Хакер украл 10 ₿P и сломал спецшарики', margin: '⚠ МАРЖИН-КОЛЛ! Удар ×2', print: '🖨 BRRR! Станок печатает купюры', lock: '📛 Регулятор опечатал ряд', rug: '🧞 Ковёр выдернут — щит утащен!', laser: '🔴 Лазер выжег столбец', pump: '📈 Памп — босс лечится', dump: '📉 Дамп — сильный удар', made: (n) => `✨ ${n}!` },
    questsTitle: 'Задания и подарки', collTitle: 'Коллекция значков', collText: 'Лопай значки в боях — растут уровни карточек. Персонажи Ordinals появляются за 4, 5 и углы.',
    lvl: ['новичок', 'бронза', 'серебро', 'золото'],
    q: {
      tg: ['Подписка на KAI в Telegram', '+200 ₿P · 2 ₿-бомбы · открывает главу 2'],
      x: ['Подписка на KAI в X', '+100 ₿P'],
      bot: ['Поделиться игрой в чат', '+50 ₿P'],
      home: ['Игра на главный экран', '+50 ₿P'],
      daily: ['Вход дня', (d, p) => `день ${d} из 7 · +${p} ₿P`],
      friend: ['Друзья-помощники', 'Позови друга — его KAI выходит в бой с боссом. Проверка — ботом'],
    },
    go: 'Открыть', check: 'Проверить', take: 'Забрать', done: '✓', wait: (s) => `${s} с…`,
    qNote: 'Подписку на канал и друзей проверяет бот: «Проверить» → бот → «Вернуться в игру». X проверить нельзя — бонус без проверки.',
    topTitle: `Лидеры ${GN}`, myTitle: 'Мои лучшие забеги', empty: 'Пока никого — будь первым!',
    soon: 'Общий топ охотников — скоро. Твой прогресс уже сохранён в Telegram.',
    inviteTitle: 'Позови друга', inviteText: 'Отправь другу ссылку — посоревнуйтесь, кто дальше пройдёт карту и победит босса.',
    share: 'Отправить другу', copy: 'Скопировать ссылку', copied: 'Скопировано ✓',
    shareText: `Охочусь за легендарными блоками Bitcoin в ${GN}. Побьёшь мой рекорд?`,
    shareWinText: (b) => `Я победил босса «${b}» в ${GN} — шариками Bitcoin, DMT-NAT, TAP и Trac. Твоя очередь:`,
    quizKick: '// вопрос перед боем · верно = щит 🛡 20', quizOk: '✅ Верно! KAI начинает бой со щитом 🛡 20', quizNo: (a) => `Не совсем: ${a}. В бой без щита.`, chest: '🎁 СУНДУК ГЛАВЫ', chestTxt: (b, s) => `+${b} ₿-бомбы на следующий бой · суперудар заряжен на ${s}%`,
    day: '⚔ Босс дня', dayWhy: { gas: (f) => `комиссии сети высокие (${f} sat/vB)`, bear: (p) => `рынок падает (${p}% за сутки)`, pump: (p) => `рынок растёт (+${p}% за сутки)`, rot: 'по расписанию дня', weekend: 'выходные — финальный босс' }, dayLeft: (n) => `боёв сегодня: ${n}`, dayNone: 'Бои на сегодня кончились — приходи завтра', dayWin: (p) => `+${p} ₿P за первую победу дня`,
    haz: { car: '💥 Машинка! KAI оглушён', burn: '🔥 Лава! −2', fud: '✕ FUD-блок! −3', warn: '⚠ Лава закипает — беги!' },
    gwClaim: '🎟 Забрать билет', gwOffer: '🎟 Забрать билет', gwMicro: 'бесплатно · 1 тап · розыгрыш 10 USDT каждую неделю',
    subMenu: (c) => c ? '✅ Проверить подписку — забрать подарок' : '🎁 Подпишись на Telegram KAI: +200 ₿P · 2 ₿-бомбы · глава 2', subWin: 'Завтра новый Босс дня, а каждую неделю — розыгрыш 10 USDT. Подпишись, чтобы не пропустить: +200 ₿P за Telegram KAI', subWinOk: 'Завтра новый Босс дня — анонс в канале игры @kai_games', subBtn: 'Подписаться ›', subBtnOk: 'Босс дня ›',
    heroTitle: 'Подпишись на KAI — забери подарок', heroSub: '1 тап · бесплатно · подписку проверит бот', heroBtn: 'Подписаться', heroCheck: 'Проверить подписку', heroDone: 'Подписка есть ✓ — глава 2 открыта', gift: ['+200 ₿P', '2 ₿-бомбы', 'глава 2'],
    legend: '⚡ ЛЕГЕНДАРНЫЙ БЛОК!', newBest: '🔥 Новый рекорд!',
    detail: (n, l) => `блоков ${n} · легендарных ${l}`, total: 'всего', best: 'рекорд', rounds: 'забегов',
  },
  en: {
    tag: 'Beat crypto-world bosses with tokens: 3 in a row — KAI strikes, chains — hit combos.',
    play: '▶ Play', quests: '🎁 Quests', coll: '🧩 Collection', top: '🏆 Leaders', invite: '👥 Friend', free: '🏙 Bitcoin City · 90 s',
    map: 'Map', again: '↻ Again', result: '// run over', super: 'SUPER',
    level: (n) => `Island ${n}`, bossLvl: 'Boss', goal: (g) => `Goal: ${g} points`, goalHud: (s, g) => `${s} / ${g}`,
    next: '▶ Next', toBoss: '⚔ To the boss', retry: '↻ Retry',
    stars: (a, b, c) => `★ ${a} · ★★ ${b} · ★★★ ${c}`, locked: 'Clear the previous island first',
    chLocked: { tg: '🔒 Chapter 2 — subscribe to KAI on Telegram (quest in 🎁)', ch2: '🔒 Chapter 3 — beat any boss of chapter 2' },
    bombs: (n) => `₿ bombs for the fight: ${n} (every ${BRAND.charge.per} ₿ blocks from runs = 1)`,
    bossTurn: (n) => n <= 1 ? 'strikes this turn!' : `strikes in ${n}`,
    win: 'VICTORY', lose: 'KAI is down', winKick: '// boss defeated', loseKick: '// try again',
    winDetail: (d, m) => `damage ${d} · moves ${m}`, loseDetail: 'Trac heals, TAP shields. Run the islands again for more ₿ bombs at the start.',
    nextCh: '▶ Chapter 2', fight: '⚔ Fight again', shareWin: '📣 Share the win',
    toast: { ice: '❄ Frozen — pop next to it', nomatch: 'Need 3 in a row', shuffle: '🔀 No moves — shuffled', freeze: '❄ The Bear froze tokens', eat: '🐋 The Whale ate ₿ to heal', gas: '☁ Gas Monster gassed tokens', fog: '🌫 FUD Lord spreads the fog of fear', paper: '🧻 Paper Hands dumped your super and shield', hack: '🦝 Hacker stole 10 ₿P and broke specials', margin: '⚠ MARGIN CALL! Hit ×2', print: '🖨 BRRR! The Printer prints cash', lock: '📛 Regulator sealed a row', rug: '🧞 Rug pulled — shield gone!', laser: '🔴 Laser burned a column', pump: '📈 Pump — boss heals', dump: '📉 Dump — heavy hit', made: (n) => `✨ ${n}!` },
    questsTitle: 'Quests & gifts', collTitle: 'Token collection', collText: 'Pop tokens in fights to level up the cards. Ordinals characters appear for 4, 5 and corners.',
    lvl: ['rookie', 'bronze', 'silver', 'gold'],
    q: {
      tg: ['Follow KAI on Telegram', '+200 ₿P · 2 ₿ bombs · unlocks chapter 2'],
      x: ['Follow KAI on X', '+100 ₿P'],
      bot: ['Share the game to a chat', '+50 ₿P'],
      home: ['Add the game to home screen', '+50 ₿P'],
      daily: ['Daily check-in', (d, p) => `day ${d} of 7 · +${p} ₿P`],
      friend: ['Friend helpers', 'Invite a friend — their KAI joins your boss fights. Checked by the bot'],
    },
    go: 'Open', check: 'Check', take: 'Claim', done: '✓', wait: (s) => `${s} s…`,
    qNote: 'The bot checks your channel follow and friends: «Check» → bot → «Back to the game». X can’t be verified — bonus is unverified.',
    topTitle: `${GN} leaderboard`, myTitle: 'My best runs', empty: 'Nobody yet — be the first!',
    soon: 'Global hunters leaderboard is coming. Your progress is already saved in Telegram.',
    inviteTitle: 'Invite a friend', inviteText: 'Send a friend your link — see who gets further on the map and beats the boss.',
    share: 'Send to a friend', copy: 'Copy link', copied: 'Copied ✓',
    shareText: `I hunt legendary Bitcoin blocks in ${GN}. Can you beat my best?`,
    shareWinText: (b) => `I beat the “${b}” boss in ${GN} with Bitcoin, DMT-NAT, TAP and Trac. Your turn:`,
    quizKick: '// question before the fight · right = 🛡 20 shield', quizOk: '✅ Correct! KAI starts with a 🛡 20 shield', quizNo: (a) => `Not quite: ${a}. No shield this time.`, chest: '🎁 CHAPTER CHEST', chestTxt: (b, s) => `+${b} ₿ bombs for the next fight · super charged to ${s}%`,
    day: '⚔ Boss of the day', dayWhy: { gas: (f) => `network fees are high (${f} sat/vB)`, bear: (p) => `market is down (${p}% in 24h)`, pump: (p) => `market is up (+${p}% in 24h)`, rot: 'by the daily rotation', weekend: 'weekend — the final boss' }, dayLeft: (n) => `fights today: ${n}`, dayNone: 'No fights left today — come back tomorrow', dayWin: (p) => `+${p} ₿P for the first win of the day`,
    haz: { car: '💥 Car! KAI is stunned', burn: '🔥 Lava! −2', fud: '✕ FUD block! −3', warn: '⚠ Lava is boiling — run!' },
    gwClaim: '🎟 Claim ticket', gwOffer: '🎟 Claim free ticket', gwMicro: 'free · 1 tap · 10 USDT giveaway every week',
    subMenu: (c) => c ? '✅ Check your follow — claim the gift' : '🎁 Follow KAI on Telegram: +200 ₿P · 2 ₿ bombs · chapter 2', subWin: 'New Boss of the day tomorrow, 10 USDT giveaway every week. Follow so you don’t miss it: +200 ₿P for KAI on Telegram', subWinOk: 'New Boss of the day tomorrow — announced in @kai_games', subBtn: 'Follow KAI ›', subBtnOk: 'Boss of the day ›',
    heroTitle: 'Follow KAI — get a gift', heroSub: '1 tap · free · the bot checks your follow', heroBtn: 'Follow', heroCheck: 'Check follow', heroDone: 'Following ✓ — chapter 2 unlocked', gift: ['+200 ₿P', '2 ₿ bombs', 'chapter 2'],
    legend: '⚡ LEGENDARY BLOCK!', newBest: '🔥 New best!',
    detail: (n, l) => `blocks ${n} · legendary ${l}`, total: 'total', best: 'best', rounds: 'runs',
  },
}[lang];
// 03.12: серия побед, добыча боя, карта-бонус
const T2 = lang === 'ru' ? {
  streak: (n, m) => `🔥 Серия побед ${n} · награда ×${m}`, streakLost: (n) => `Серия ${n} прервана — начни новую`,
  loot: (p, g, c, k) => `Добыча боя +${p} ₿P · сокровищ ${g} · лучшее комбо ×${c} · критов ${k}`,
  cardsTitle: '🎴 Выбери карту-бонус', cardsGot: (t) => `Твоя карта: ${t}`, chip: (m) => `🔥×${m}`,
  bossProg: (n, t) => `Боссы ${n}/${t} · бей любого`, finalLocked: (n) => `🔒 Станок BRRR откроется, когда победишь всех боссов (осталось ${n})`,
  finalOpen: '🖨 Все боссы повержены — Станок BRRR ждёт!', finalWin: `👑 СТАНОК ОСТАНОВЛЕН! Ты прошёл ${GN}`, toMap: '🗺 К карте', chDone: (n) => `🏁 Глава пройдена: +${n} ₿P`,
  // v13: город
  cityHi: '🏙 Город Биткоина: собирай ₿, ищи 3 тайных двора, заходи в двери боссов', toCity: '🏙 В город', again: '🏙 Ещё забег',
  gold: '+5 ₿ ЗОЛОТОЙ БЛОК', chest: '📦 Мемпул-сундук! Вылетели ещё 3 блока', pad: '🌀 Телепорт — шорткат через город', padSecret: '🌀 Тайный телепорт!',
  secret: (n, of) => `🗝 Тайный двор ${n}/${of} · +5`, rainWarn: '⛈ Халвинг близко — сейчас посыплются блоки!', rain: '⛈ ДОЖДЬ ХАЛВИНГА — лови блоки!',
  raid: '🖨 Облава Станка! Беги от дронов BRRR', raided: '🖨 Дрон BRRR догнал: −2', raidEnd: '🖨 Облава кончилась',
  gateGo: '⚔ В бой', gateNo: '🏃 Бежать дальше', gateBeaten: '✓ уже побеждён — можно ещё раз', cityDetail: (n, g, s) => `блоков ${n} · золотых ${g} · тайных дворов ${s}/3`,
} : {
  streak: (n, m) => `🔥 Win streak ${n} · reward ×${m}`, streakLost: (n) => `Streak of ${n} lost — start a new one`,
  loot: (p, g, c, k) => `Fight loot +${p} ₿P · treasures ${g} · best combo ×${c} · crits ${k}`,
  cardsTitle: '🎴 Pick a bonus card', cardsGot: (t) => `Your card: ${t}`, chip: (m) => `🔥×${m}`,
  bossProg: (n, t) => `Bosses ${n}/${t} · fight any`, finalLocked: (n) => `🔒 The BRRR Printer opens after you beat every boss (${n} left)`,
  finalOpen: '🖨 All bosses down — the BRRR Printer awaits!', finalWin: `👑 PRINTER STOPPED! You beat ${GN}`, toMap: '🗺 To the map', chDone: (n) => `🏁 Chapter cleared: +${n} ₿P`,
  cityHi: '🏙 Bitcoin City: grab ₿, find 3 secret yards, enter boss doors', toCity: '🏙 Back to the city', again: '🏙 Run again',
  gold: '+5 ₿ GOLD BLOCK', chest: '📦 Mempool chest! 3 more blocks popped out', pad: '🌀 Teleport — a shortcut across town', padSecret: '🌀 Secret teleport!',
  secret: (n, of) => `🗝 Secret yard ${n}/${of} · +5`, rainWarn: '⛈ Halving is near — blocks incoming!', rain: '⛈ HALVING RAIN — catch the blocks!',
  raid: '🖨 Printer raid! Run from the BRRR drones', raided: '🖨 A BRRR drone got you: −2', raidEnd: '🖨 Raid is over',
  gateGo: '⚔ Fight', gateNo: '🏃 Keep running', gateBeaten: '✓ already beaten — fight again', cityDetail: (n, g, s) => `blocks ${n} · gold ${g} · secret yards ${s}/3`,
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
function cloudGet() { return new Promise((res) => { if (!cloud) return res(null); try { cloud.getItem(KEY, (err, v) => res(err ? null : (v || null))); } catch { res(null); } setTimeout(() => res(null), 4000); }); }
function cloudSet(v) { return new Promise((res) => { if (!cloud) return res(false); try { cloud.setItem(KEY, v, (err, ok) => res(!err && ok !== false)); } catch { res(false); } setTimeout(() => res(false), 4000); }); }
const parse = (v) => { try { const o = JSON.parse(v); return o && typeof o === 'object' ? o : null; } catch { return null; } };
// pts — кошелёк (можно тратить), earned — заработано всего (под будущий учёт), ch — главы, coll — коллекция, q — задания
const blank = () => ({ v: 2, pts: 0, earned: 0, total: 0, best: 0, rounds: 0, legend: 0, runs: [], ch: {}, coll: {}, q: {}, daily: { last: '', streak: 0 }, charge: 0, bombs: 0, upd: 0 });
let me = blank();
async function loadLocal() {
  const a = parse(await cloudGet()), b = parse(lsGet());
  const pick = [a, b].filter(Boolean).sort((x, y) => (y.upd || y.rounds || 0) - (x.upd || x.rounds || 0))[0];
  const o = { ...blank(), ...(pick || {}) };
  if (!pick?.v) { o.pts = o.earned = o.total || 0; o.v = 2; }   // переход со старой версии: очки забегов → кошелёк
  return o;
}
let saveT = 0;
function save() { me.upd = Date.now(); const v = JSON.stringify(me); lsSet(v); clearTimeout(saveT); saveT = setTimeout(() => cloudSet(v).then((ok) => { window.__saved = { cloud: ok, at: Date.now() }; }), 300); }
function award(n, why) {
  if (!n) return; me.pts += n; me.earned += n; save();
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
  closeSheets(); screen = name;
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
  if (screen === 'battle') { battle?.stop(); battle = null; stage?.stop(); stage = null; return openMap(); }
  if (screen === 'over' || screen === 'bover') return openMap();
  if (screen === 'map' || screen === 'bosses') return go('menu');
}
$('bBack').onclick = back;
function closeSheets() {
  const open = ['top', 'invite', 'quests', 'coll', 'tut', 'rew'].some((s) => !$(s).classList.contains('hidden'));
  ['top', 'invite', 'quests', 'coll', 'tut', 'rew'].forEach((s) => show(s, false)); return open;
}
function sheet(id) { show(id); tg?.BackButton?.show(); }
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
    const face = boss ? `<span class="bface" style="background-image:url(media/art/boss-${ch.boss}.webp)"></span>` : `<span class="num">${k + 1}</span>`;
    html += `<button class="node ${boss ? 'boss' : ''} ${done ? 'done' : ''} ${k === cur && open ? 'cur' : ''} ${lock ? 'lock' : ''}" data-k="${k}" style="left:${x}%;top:${y}%">${face}${stars}</button>`;
  });
  // арены боссов: любой в любом порядке
  const AN = arenaNodes(ch);
  (ch.arenas || []).forEach((id, i) => { const p = AN[i]; if (!p) return;
    html += `<button class="node boss anode ${beat()[id] ? 'done' : ''} ${open ? '' : 'lock'}" data-a="${id}" style="left:${p[0]}%;top:${p[1]}%"><span class="bface" style="background-image:url(media/art/boss-${id}.webp)"></span><span class="aname">${L(BRAND.bosses[id])}</span></button>`; });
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
  hunt = h; live = 0; inCity = false; inBonus = false; show('miniMap', false); show('gateCard', false); go('hud');
  $('hGoal').textContent = h ? T.goalHud(0, h.goal) : '';
  show('hGoal', !!h);
  const lv = h ? BRAND.levels[h.k] : null;
  const time = lv ? Math.round((lv.time || 60) * (h.ch > 1 ? 0.85 : 1)) : 60;
  game.start(lv ? { ...lv, time } : null); haptic('medium');
  if (lv) setTimeout(() => toastMsg(`${T.level(h.k + 1)} · ${L(lv)} — ${L(lv.tip)}`, true), 250);
}
function starsFor(score, goal) { return score >= goal * 2 ? 3 : score >= Math.ceil(goal * 1.5) ? 2 : score >= goal ? 1 : 0; }
function finishHunt() {
  const G = game.G; go('over'); $('arrows').innerHTML = ''; show('miniMap', false); show('gateCard', false);
  live = 0;
  const prevBest = me.best;
  me.rounds++; me.total += G.score; me.legend += G.l; me.best = Math.max(me.best, G.score);
  me.runs = [...me.runs, { s: G.score, n: G.n, l: G.l, t: Math.floor(Date.now() / 1000) }].sort((x, y) => y.s - x.s).slice(0, 10);
  me.charge += G.n + G.l * 5;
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
    $('oDetail').textContent = T3.bonusDetail(G.n, G.g || 0, G.chests || 0); me.chests = (me.chests || 0) + (G.chests || 0);
    $('bNext').textContent = T3.toBosses; $('bNext').onclick = openBosses; show('bToMap', false);
  } else if (inCity) {
    $('oDetail').textContent = T2.cityDetail(G.n, G.g || 0, G.secrets || 0) + (G.score > prevBest && G.score > 0 ? ' · ' + T.newBest : '');
    $('bNext').textContent = T2.again; $('bNext').onclick = startCity; show('bToMap', true);
  } else { $('bNext').textContent = T.play; $('bNext').onclick = () => openMap(); }
  $('bGw').textContent = Q.get('gw') ? T.gwClaim : T.gwOffer;
  $('bAgain').onclick = () => (inBonus ? startBonus() : inCity ? startCity() : startHunt(hunt));
  show('bAgain', !inBonus || bonusState().ready); inBonus = false;
  save(); haptic('ok');
}
$('bToMap').onclick = () => openMap();

// ---------- бой с боссом ----------
let battle = null, fightCh = null, stage = null;
// 01.12: тряска всего экрана боя на сильных ударах
function bigShake() { document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); }
function startBattle(ch, pre = {}) {
  if (!pre.asked && !ch.test) return askQuiz((shield) => startBattle(ch, { asked: 1, shield }));
  fightCh = ch; go('battle');
  const b = BRAND.bosses[ch.boss];
  const bombs = Math.min(BRAND.charge.max, me.bombs + Math.floor(me.charge / BRAND.charge.per));
  $('bName').textContent = L(b).toUpperCase(); $('bTip').textContent = L(b.tip);
  const legend = () => { $('bLegend').innerHTML = BRAND.tokens.map((t) => `<span><img src="${icon(t.id, 48)}" alt="">${L(t)}</span>`).join(''); };
  legend(); logosReady.then(legend);
  $('kHpT').style.width = $('bHpT').style.width = '100%';
  const cv = $('board');
  battle?.stop(); stage?.stop();
  stage = createStage($('stage'), { boss: ch.boss, bossImg: `media/art/boss-${ch.boss}.webp`, lang, skin: skinCol(), onImpact: (big, crit) => (crit ? sfx.crit() : sfx.hit(big)) });
  const boost = me.boost || {};
  taunt(b, 0);
  const sk = me.streak || 0; $('kStreak').textContent = T2.chip(streakMul(sk + 1)); show('kStreak', sk > 0);
  battle = createBattle(cv, {
    boss: ch.boss, bombs, shield: Math.min(40, (pre.shield || 0) + (boost.sh || 0)), superStart: Math.max(me.superNext ? BRAND.chest.superStart : 0, boost.sup || 0),
    onState: renderBattle,
    onStrike: (info) => { stage?.strike(info); if (info.cascade >= 2 || info.special) bigShake(); sfx.pop(info.cascade); if (info.cascade) sfx.combo(info.cascade + 1); if (info.gold) { sfx.coin(); haptic('ok'); } renderBattle(battle?.S || null); },
    onHit: (d, cascade) => { haptic(cascade ? 'heavy' : 'light'); },
    onSwap: () => sfx.swap(),
    onSpecial: (t) => (t === 'puppet' || t === 'bomb' ? sfx.boom() : sfx.special()),
    onSuper: (d) => { stage?.superMove(d); bigShake(); sfx.super(); },
    onAssist: (d) => { stage?.assist(d); sfx.special(); },
    onBossHit: (hit, blocked) => { stage?.bossHit(hit, blocked); sfx.bossHit(!hit); if (hit) bigShake(); },
    onBoss: (k) => { if (k === 'attack') { stage?.bossAttack(); haptic('heavy'); sfx.bossWarn(); taunt(b, 1); } else { stage?.bossTrick(k); toastMsg(T.toast[k] || ''); } },
    onFee: (n) => { stage?.fee(n); },
    onToast: (k) => { toastMsg(T.toast[k]); if (k === 'nomatch' || k === 'ice') sfx.bad(); },
    onMake: (id) => { const h = BRAND.heroes.find((x) => x.id === id); if (h) toastMsg(T.toast.made(L(h))); haptic('medium'); sfx.card(); },
    onEnd: (kind, S) => { stage?.end(kind); kind === 'win' ? sfx.win() : sfx.lose(); endBattle(kind, S); },
  });
  me.boost = null;
  // ₿-бомбы из забегов потрачены
  me.charge = Math.max(0, me.charge - Math.max(0, bombs - me.bombs) * BRAND.charge.per); me.bombs = Math.max(0, me.bombs - bombs); save();
  me.superNext = 0;
  window.__battle = battle; window.__stage = stage;
  const fr = me.friends || 0; show('bFriend', fr > 0); $('bFriend').classList.remove('used');
  $('bFriend').onclick = () => { if (battle?.S.assisted) return; battle?.assist(20 + 5 * Math.min(fr, 6)); $('bFriend').classList.add('used'); toastMsg(lang === 'ru' ? '👥 Друг пришёл на помощь!' : '👥 Your friend jumps in!'); haptic('heavy'); };
}
// 03.12: фраза босса — облачко над ним (в начале боя и когда бьёт)
let tauntT = 0;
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
  $('bSuper').classList.toggle('ready', S.superP >= 100);
  $('bTurn').textContent = T.bossTurn(S.toBoss); $('bTurn').classList.toggle('warn', S.toBoss <= 1);
  live = S.loot || 0; renderPts();   // 03.12: добыча боя видна в плашке очков сразу
  void b;
}
$('bSuper').onclick = () => { battle?.superHit(); haptic('heavy'); };
const sndIcon = () => { $('bSnd').textContent = sfx.on ? '🔊' : '🔇'; };
$('bSnd').onclick = () => { sfx.toggle(); sndIcon(); }; sndIcon();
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
function endBattle(kind, S) {
  for (const [t, n] of Object.entries(S.popped)) me.coll[t] = (me.coll[t] || 0) + n;
  for (const [t, n] of Object.entries(S.made)) me.coll[t] = (me.coll[t] || 0) + n;
  const st = fightCh.daily ? {} : chState(fightCh.id); const b = BRAND.bosses[fightCh.boss];
  const wasBeat = !!beat()[fightCh.boss];
  setTimeout(() => {
    battle?.stop(); battle = null; stage?.stop(); stage = null; go('bover');
    const win = kind === 'win';
    $('boKick').textContent = win ? T.winKick : T.loseKick; $('boTitle').textContent = win ? T.win : T.lose;
    $('boTitle').classList.toggle('lose', !win);
    $('boDetail').textContent = win ? T.winDetail(S.dealt, S.moves) : T.loseDetail;
    // 03.12: серия побед и добыча боя (сокровища + комбо; за победу — с множителем серии)
    const was = me.streak || 0; me.streak = win ? was + 1 : 0; me.bestStreak = Math.max(me.bestStreak || 0, me.streak);
    const mul = win ? streakMul(me.streak) : 1, loot = Math.round((S.loot || 0) * mul); live = 0;
    if (loot) award(loot, 'loot');
    $('boLoot').innerHTML = `<span>${T2.loot(loot, S.gold || 0, S.maxCombo || 1, S.crits || 0)}</span>` + (win && me.streak > 1 ? `<span class="fire">${T2.streak(me.streak, mul)}</span>` : !win && was > 1 ? `<span>${T2.streakLost(was)}</span>` : '');
    show('boCards', false); if (win) dealCards();
    $('boGw').textContent = Q.get('gw') ? T.gwClaim : T.gwOffer;   // 03.12: раньше для «Босса дня» кнопка билета оставалась пустой
    const rw = (n) => Math.round(n * mul);
    $('boStats').innerHTML = Object.entries(S.popped).filter(([t]) => TOKEN_IDS.includes(t)).map(([t, n]) => `<span><img src="${icon(t, 40)}" alt="">${n}</span>`).join('');
    if (win) {
      if (fightCh.daily) {
        const d = (me.day ||= { date: today(), fights: 0, won: 0 }); const firstWin = !d.won; d.won = 1; if (firstWin) award(rw(BRAND.daily.win), 'daily-boss');
        $('boMain').textContent = T.fight; $('boMain').onclick = () => openDay(); $('boDetail').textContent += firstWin ? ' · ' + T.dayWin(BRAND.daily.win) : '';
        show('boShare', true); $('boShare').onclick = () => shareLink(T.shareWinText(L(b))); renderBossSub(true); haptic('ok'); afterFight(true, false); save(); return;
      }
      // 03.12 v12: награда за каждого босса; глава пройдена — когда побеждены все её боссы (сундук + очки главы)
      const id = fightCh.boss, first = !beat()[id]; beat()[id] = 1;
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
      if (fightCh.fromCity) { $('boMain').textContent = T2.toCity; $('boMain').onclick = startCity; }
      haptic('ok');
    } else { $('boMain').textContent = T.fight; $('boMain').onclick = () => fightCh.daily ? openDay() : startBattle(fightCh); }
    if (!win || fightCh.daily) show('boChest', false);
    renderBossSub(win);
    show('boShare', win); $('boGw').textContent = Q.get('gw') ? T.gwClaim : T.gwOffer;
    $('boShare').onclick = () => shareLink(T.shareWinText(L(b)));
    afterFight(win, win && !wasBeat && !fightCh.daily);
    save();
  }, kind === 'win' ? 2900 : 2600);   // 01.12: сначала добивание и K.O. на сцене
}
$('boMap').onclick = () => openMap();

// 30.11 розыгрыш KAI (kai/tggrow.py): сыграл раунд → «Забрать билет» → бот получает /start gwplay и даёт билет
function claimTicket() {
  const url = `https://t.me/${BRAND.giveawayBot}?start=gwplay`;
  haptic('ok');
  if (tg?.openTelegramLink) { tg.openTelegramLink(url); setTimeout(() => { try { tg.close(); } catch {} }, 400); } else open(url, '_blank');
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
  const left = BRAND.daily.fights - me.day.fights;
  if (left <= 0) { toastMsg(T.dayNone); return go('menu'); }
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
  show('quiz'); window.__quizRight = right;
  $('qzO').querySelectorAll('button').forEach((b) => { b.onclick = () => {
    const ok = +b.dataset.i === right; b.classList.add(ok ? 'right' : 'wrong'); haptic(ok ? 'ok' : 'heavy');
    $('qzO').querySelectorAll('button').forEach((x) => { x.disabled = true; if (+x.dataset.i === right) x.classList.add('right'); });
    $('qzR').textContent = ok ? T.quizOk : T.quizNo(opts[right]);
    setTimeout(() => { show('quiz', false); done(ok ? BRAND.quiz.shield : 0); }, 1300);
  }; });
}

// ---------- задания ----------
function dailyInfo() {
  const d = me.daily; const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const streak = d.last === today() ? d.streak : d.last === y ? d.streak + 1 : 1;
  const day = ((streak - 1) % 7) + 1; return { can: d.last !== today(), day, streak, pts: BRAND.reward.daily[day - 1] };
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
  const box = $('boSub'); show('boSub', !!win); if (!win) return;
  const done = !!me.q.tg;
  box.innerHTML = `<span>${done ? T.subWinOk : T.subWin}</span><div class="subbtns">`
    + (done ? '' : `<button class="btn mini main" data-s="tg">${T.subBtn}</button>`)
    + `<button class="btn mini ${done ? 'main' : 'alt'}" data-s="day">${T.subBtnOk}</button></div>`;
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
    if (q.id === 'daily') { btn = q.d.can ? `<button class="btn mini main" data-q="daily">${T.take}</button>` : `<button class="btn mini done">${T.done}</button>`; return `<div class="quest"><div><b>${title}</b><span>${sub(q.d.day, q.d.pts)}</span></div>${btn}</div>`; }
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
  if (id === 'daily') { const d = dailyInfo(); if (!d.can) return; me.daily = { last: today(), streak: d.streak }; award(d.pts, 'daily'); return renderQuests(); }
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
    if (id === 'tg') toastMsg(lang === 'ru' ? '🔓 Глава 2 открыта · +2 ₿-бомбы' : '🔓 Chapter 2 unlocked · +2 ₿ bombs');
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
  $('topList').innerHTML = runs.length ? runs.map((r, i) => `<li><span class="r">${i + 1}</span><span class="n">${T.detail(r.n, r.l)}</span><span class="s">${r.s}</span></li>`).join('') : `<li>${T.empty}</li>`;
  $('topMe').textContent = T.soon;
}
function refLink() { const id = tgUser?.id || devUser?.id || 0; return `https://t.me/${BOT}?start=r${id}`; }
function shareLink(text) {
  const url = `https://t.me/share/url?url=${encodeURIComponent(refLink())}&text=${encodeURIComponent(text)}`;
  if (tg?.openTelegramLink) tg.openTelegramLink(url); else open(url, '_blank');
}
function openInvite() { sheet('invite'); $('refLink').textContent = refLink(); $('refCount').textContent = ''; }
$('bTop').onclick = openTop; $('bInvite').onclick = openInvite;
$('bShare').onclick = () => shareLink(T.shareText);
$('bCopy').onclick = async () => { try { await navigator.clipboard.writeText(refLink()); $('bCopy').textContent = T.copied; } catch {} };
$('bPlay').onclick = () => openMap(chOpen(1) && chState(1).boss ? 1 : 0);
$('bFree').onclick = () => startCity();

// ---------- v13: город Биткоина (city.js) — большой забег, входы к боссам, миникарта ----------
let inCity = false;
const cityLocks = () => BRAND.chapters.flatMap((c, k) => (chOpen(k) ? [] : chBosses(c)));
function startCity() {
  hunt = null; inCity = true; live = 0; go('hud'); show('hGoal', false); show('gateCard', false); show('miniMap', true);
  game.start({ city: 1, time: BRAND.city?.time || 90 });
  game.city.setGates(beat(), bossesLeft() === 0, cityLocks());
  miniBase = null; haptic('medium'); setTimeout(() => toastMsg(T2.cityHi, true), 250);
}
function bankRun() {   // вошёл к боссу посреди забега — очки забега засчитываем
  const G = game.G; game.end(); inCity = false; show('miniMap', false); $('arrows').innerHTML = '';
  if (G.score > 0) { me.rounds++; me.total += G.score; me.legend += G.l; me.best = Math.max(me.best, G.score); me.charge += G.n + G.l * 5; award(G.score, 'hunt'); save(); }
}
function cityGate(id) {
  const ci = BRAND.chapters.findIndex((c) => chBosses(c).includes(id)), ch = BRAND.chapters[ci], b = BRAND.bosses[id];
  if (!ch || !b) return;
  if (ch.final && ch.boss === id && bossesLeft() > 0) { toastMsg(T2.finalLocked(bossesLeft()), true); haptic('light'); return; }
  if (!chOpen(ci)) { toastMsg(T.chLocked[ch.gate] || T.locked, true); haptic('light'); return; }
  game.pause(true); haptic('medium');
  $('gcImg').style.backgroundImage = `url(media/art/boss-${id}.webp)`; $('gcName').textContent = L(b).toUpperCase();
  $('gcTip').textContent = L(b.tip); $('gcSay').textContent = beat()[id] ? T2.gateBeaten : '«' + (L(b.say)?.[0] || '') + '»';
  $('gcGo').textContent = T2.gateGo; $('gcNo').textContent = T2.gateNo; show('gateCard', true);
  $('gcGo').onclick = () => { show('gateCard', false); bankRun(); chIdx = ci; startBattle({ ...ch, boss: id, fromCity: 1 }); };
  $('gcNo').onclick = () => { show('gateCard', false); game.pause(false); };
}
// миникарта: круг в углу, повёрнута как камера; тап — KAI бежит туда
let miniBase = null; const MM_ROT = -30 * Math.PI / 180;
function miniDraw() {
  const C = game.city, cv = $('miniMap'), x = cv.getContext('2d'), W = cv.width, N = C.TN;
  if (!miniBase) {
    miniBase = document.createElement('canvas'); miniBase.width = miniBase.height = N * 6; const b = miniBase.getContext('2d');
    const COL = { '#': '#2b3354', s: '#2b3354', P: '#1f8a4c', G: '#ff9a1f', '.': '#0b0e1a', '$': '#0b0e1a', o: '#3b2a63', S: '#ffb02e', g: '#1d5a30', t: '#2f9a4a' };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { b.fillStyle = COL[C.tiles[i][j]] || '#0b0e1a'; b.fillRect(i * 6, j * 6, 6, 6); }
  }
  x.clearRect(0, 0, W, W); x.save(); x.translate(W / 2, W / 2); x.rotate(MM_ROT); x.translate(-W / 2, -W / 2);
  x.drawImage(miniBase, 0, 0, W, W);
  const k = W / (N * C.TS), off = (N * C.TS) / 2, P = (wx, wz) => [(wx + off) * k, (wz + off) * k], G = game.G;
  const dot = (wx, wz, r, c) => { const [a, bb] = P(wx, wz); x.fillStyle = c; x.beginPath(); x.arc(a, bb, r, 0, 7); x.fill(); };
  for (const s of C.secrets) if (G.found?.has(s.i * 100 + s.j)) dot(s.x, s.z, 4, '#ffd35a');
  for (const p of C.pads) if (!p.secret) dot(p.x, p.z, 2.5, '#19e3ff');
  for (const gt of C.gates) dot(gt.fx, gt.fz, gt.final ? 5 : 3.5, beat()[gt.id] ? '#3dff8a' : gt.final ? '#ff4f6a' : '#ff9a1f');
  for (const bl of G.blocks) dot(bl.g.position.x, bl.g.position.z, bl.kind === 'gold' || bl.legend ? 3 : 2, bl.fud ? '#ff2850' : bl.legend ? '#ff4fae' : bl.kind === 'gold' ? '#ffd35a' : bl.kind === 'chest' ? '#c58bff' : '#ffb02e');
  for (const d of C.drones) if (d.on) dot(d.x, d.z, 3.5, '#3dff8a');
  const kp = game.kaiPos(); dot(kp.x, kp.z, 4.5, '#ffffff'); dot(kp.x, kp.z, 2.5, '#19e3ff');
  x.restore();
}
$('miniMap').addEventListener('pointerdown', (e) => {
  e.stopPropagation(); if (!inCity || game.G.state !== 'play') return;
  const r = $('miniMap').getBoundingClientRect(), C = game.city;
  let px = e.clientX - r.left - r.width / 2, py = e.clientY - r.top - r.height / 2;
  const c = Math.cos(-MM_ROT), sn = Math.sin(-MM_ROT); [px, py] = [px * c - py * sn, px * sn + py * c];
  const size = C.TN * C.TS; game.goTo(px / r.width * size, py / r.height * size); haptic('light');
});

// ---------- управление и HUD забега ----------
$('world').addEventListener('pointerdown', (e) => { if (game.G.state === 'play') { game.tap(e.clientX, e.clientY); haptic('light'); } });
let toastT = 0, miniT = 0;
function toastMsg(text, lg) { const t = $('toast'); t.textContent = text; t.className = 'on' + (lg ? ' lg' : ''); clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, lg ? 1600 : 1400); }
document.body.appendChild($('toast'));   // тост виден на всех экранах
function hud() {
  const G = game.G;
  for (const ev of game.takeEvents()) {
    if (ev.type === 'collect') { if (ev.kind === 'gold') toastMsg(T2.gold, true); else if (ev.kind !== 'chest') toastMsg(inBonus ? `+${ev.pts} ₿P${ev.kind === 'runner' ? ' · ' + T3.runner : ''}` : `+${ev.pts}  ${ev.num}`, ev.legend); haptic(ev.legend || ev.kind === 'gold' ? 'heavy' : 'light'); }
    else if (ev.type === 'legend') { toastMsg(T.legend, true); haptic('medium'); }
    else if (ev.type === 'car') { toastMsg(T.haz.car); haptic('heavy'); }
    else if (ev.type === 'burn') { toastMsg(T.haz.burn, true); haptic('heavy'); }
    else if (ev.type === 'fud') { toastMsg(T.haz.fud, true); haptic('heavy'); }
    else if (ev.type === 'lavawarn') { toastMsg(T.haz.warn, true); haptic('medium'); }
    else if (ev.type === 'over') finishHunt();
    else if (ev.type === 'chest') { toastMsg(T2.chest, true); haptic('medium'); }
    else if (ev.type === 'pad') { toastMsg(ev.secret ? T2.padSecret : T2.pad, ev.secret); haptic('medium'); }
    else if (ev.type === 'secret') { toastMsg(T2.secret(ev.n, ev.of), true); haptic('heavy'); }
    else if (ev.type === 'rainwarn') { toastMsg(T2.rainWarn, true); haptic('medium'); }
    else if (ev.type === 'rain') { toastMsg(T2.rain, true); haptic('heavy'); }
    else if (ev.type === 'raid') { toastMsg(T2.raid, true); haptic('heavy'); }
    else if (ev.type === 'raided') { toastMsg(T2.raided, true); haptic('heavy'); }
    else if (ev.type === 'raidend') toastMsg(T2.raidEnd);
    else if (ev.type === 'gate') cityGate(ev.id);
    else if (ev.type === 'wave') { toastMsg(T3.wave(ev.room)); haptic('light'); }
    else if (ev.type === 'vchestup') { toastMsg(T3.vchestUp, true); haptic('medium'); }
    else if (ev.type === 'vchest') { toastMsg(T3.vchest, true); haptic('heavy'); }
  }
  if (inCity && screen === 'hud' && (miniT = (miniT + 1) % 4) === 0) miniDraw();
  if (G.state === 'play' && screen === 'hud') {
    if (live !== G.score) { live = G.score; renderPts(); }
    if (hunt) { $('hGoal').textContent = T.goalHud(G.score, hunt.goal); $('hGoal').classList.toggle('ok', G.score >= hunt.goal); }
    const s = Math.ceil(G.left); $('hTime').textContent = s; $('hTime').classList.toggle('low', s <= 10);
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
window.__app = { startCity, cityGate, screen: () => screen, chapters: BRAND.chapters, streamFight: (i) => startBattle(BRAND.chapters[i], { asked: 1 }), streamBoss: (boss) => startBattle({ id: 'live', boss, daily: true }, { asked: 1 }), bosses: BRAND.bosses,openMap, startBattle: (i = 0) => startBattle(BRAND.chapters[i]), fight: (b) => startBattle({ id: 'test', boss: b, daily: true, test: true }), quiz: askQuiz, openDay, startHunt, openQuests, openColl, me: () => me, go, startBonus, openBosses, openRew, showTut, renderMenu };
void HERO_IDS; void ONLINE; void API; void initData;

// код задания от бота: ?qv=<base64 JSON>.<подпись r||s> — проверяем подпись открытым ключом и что код наш и свежий
async function applyQuestCode(code) {
  try {
    const [body, sig] = code.split('.'); const un = (x) => Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((x.length + 3) % 4)), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('jwk', { ...BRAND.questKey, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, un(sig), new TextEncoder().encode(body));
    const d = JSON.parse(new TextDecoder().decode(un(body)));
    if (!ok || String(d.u) !== String(tgUser?.id) || Date.now() / 1000 - d.t > 3600) return false;
    me.friends = Math.max(me.friends || 0, d.f || 0); me.friendsAt = Date.now();
    if (d.tg) {
      const was = me.q.tg;
      me.q.tg = { at: Date.now(), verified: true };
      if (!was) { me.bombs += 2; award(BRAND.reward.tg, 'tg-verified'); }
      toastMsg(lang === 'ru' ? '✅ Подписка проверена ботом · глава 2 открыта' : '✅ Follow verified by the bot · chapter 2 unlocked', true);
    } else toastMsg(lang === 'ru' ? 'Бот не видит подписку на канал KAI' : 'The bot doesn’t see your KAI follow', true);
    save(); return true;
  } catch (e) { console.warn('qv', e); return false; }
}
window.__applyQuestCode = applyQuestCode;

// =====================================================================================
// v14 (03.12, владелец: «при входе непонятно, что делать»): главный экран «В БОЙ», выбор босса, обучение в 3 шага,
// награды (₿P, редкие токены, сундуки, усилители, скины KAI), бонус-забег 30 с в Хранилище — билет за победу или раз в 4 ч.
// =====================================================================================
const T3 = lang === 'ru' ? {
  play: '⚔ В БОЙ', playSub: (n, t) => (n ? `боссы ${n}/${t} · бей любого` : 'шарики 3 в ряд = удары KAI'),
  bonus: '🏃 Бонус-забег', bonusReady: (n) => (n > 1 ? `готов · билетов ${n}` : 'готов · 30 секунд'), bonusWait: (t) => `через ${t} · или победи босса`,
  rew: '🎁 Награды', bossesT: '// ВЫБЕРИ БОССА', prog: (n, t) => `Побеждено ${n} из ${t} · после всех — финал: Станок BRRR`,
  beat: '✓ ПОБЕЖДЁН · ещё раз', fight: '⚔ В БОЙ', finalLock: (n) => `🔒 откроется после всех (ещё ${n})`,
  tut: [
    ['Бой шариками', 'Меняй местами соседние значки: 3 в ряд — KAI бьёт. Цепочка — серия ударов, 4 и больше — спецприём. Bitcoin бьёт, DMT-NAT пинает, TAP — щит, Trac лечит, Ordinals копит суперудар.'],
    ['Выбирай любого босса', '9 боссов крипто-мира — в любом порядке. Победишь всех — откроется финал: Печатный Станок BRRR.'],
    ['Награды и бонус', 'За победу — ₿P, редкие токены, сундуки, усилители и скины KAI. И билет в бонус-забег: 30 секунд собираешь монеты в Хранилище биткоинов.'],
  ],
  next: 'Дальше ▶', go: '⚔ В бой!', skip: 'Пропустить',
  rewH: '🎁 Награды', pts: 'Очки ₿P', rare: 'Редкие токены', chests: 'Сундуки', open: '📦 Открыть сундук', boosts: 'Усилители на следующий бой', skins: 'Скины KAI',
  wear: 'Надеть', worn: '✓ надет', skinNeed: (n) => `победи ${n} боссов`, skinChest: 'выпадает из сундука', noBoost: 'пока нет — после победы выбери карту-бонус', coll: '🧩 Коллекция значков',
  boostNames: { sh: (v) => `🛡 Щит ${v}`, sup: (v) => `⚡ Суперудар ${v}%`, bombs: (v) => `💣 ₿-бомбы ×${v}` },
  chestGot: '📦 сундук', skinGot: (n) => `👕 скин «${n}»`, ticket: '🎟 билет в бонус-забег',
  chestOpen: { pts: (v) => `📦 +${v} ₿P`, boost: (t) => `📦 Усилитель: ${t}`, rare: (t) => `📦 Редкие токены: ${t}`, skin: (n) => `📦 Новый скин KAI: ${n}` },
  toBonus: '🏃 Бонус-забег · 30 с', nextBoss: '⚔ Следующий босс', toBosses: '⚔ К выбору босса', retry: '↻ Реванш',
  runner: 'догнал беглянку!',
  wave: (r) => `💰 Волна монет: ${({ gold: 'Хранилище', mine: 'Майнинг', srv: 'Серверная', pool: 'Мемпул' })[r] || ''}!`, vchestUp: '📦 Появился сундук — успей забрать!', vchest: '📦 Сундук твой — откроешь в «Наградах»',
  bonusNo: 'Бонус-забег откроется после победы над боссом или через', bonusDetail: (n, g, c) => `монет ${n} · золотых ${g} · сундуков ${c}`, bonusHi: '🏃 Хранилище биткоинов: 30 секунд — хватай монеты, золотые дороже, красные FUD не трогай!',
} : {
  play: '⚔ FIGHT', playSub: (n, t) => (n ? `bosses ${n}/${t} · fight any` : 'match 3 tokens = KAI strikes'),
  bonus: '🏃 Bonus run', bonusReady: (n) => (n > 1 ? `ready · ${n} tickets` : 'ready · 30 seconds'), bonusWait: (t) => `in ${t} · or beat a boss`,
  rew: '🎁 Rewards', bossesT: '// PICK A BOSS', prog: (n, t) => `Beaten ${n} of ${t} · after all — the final: BRRR Printer`,
  beat: '✓ BEATEN · again', fight: '⚔ FIGHT', finalLock: (n) => `🔒 opens after all (${n} left)`,
  tut: [
    ['Token fights', 'Swap neighbour tokens: 3 in a row — KAI strikes. Chains are hit combos, 4+ is a special move. Bitcoin punches, DMT-NAT kicks, TAP shields, Trac heals, Ordinals charge the super.'],
    ['Pick any boss', '9 crypto-world bosses — in any order. Beat them all to unlock the final: the Great BRRR Printer.'],
    ['Rewards and bonus', 'Each win gives ₿P, rare tokens, chests, boosters and KAI skins. Plus a bonus-run ticket: 30 seconds of grabbing coins in the Bitcoin Vault.'],
  ],
  next: 'Next ▶', go: '⚔ Fight!', skip: 'Skip',
  rewH: '🎁 Rewards', pts: '₿P points', rare: 'Rare tokens', chests: 'Chests', open: '📦 Open a chest', boosts: 'Boosters for the next fight', skins: 'KAI skins',
  wear: 'Wear', worn: '✓ on', skinNeed: (n) => `beat ${n} bosses`, skinChest: 'drops from chests', noBoost: 'none yet — pick a bonus card after a win', coll: '🧩 Token collection',
  boostNames: { sh: (v) => `🛡 Shield ${v}`, sup: (v) => `⚡ Super ${v}%`, bombs: (v) => `💣 ₿ bombs ×${v}` },
  chestGot: '📦 chest', skinGot: (n) => `👕 skin “${n}”`, ticket: '🎟 bonus-run ticket',
  chestOpen: { pts: (v) => `📦 +${v} ₿P`, boost: (t) => `📦 Booster: ${t}`, rare: (t) => `📦 Rare tokens: ${t}`, skin: (n) => `📦 New KAI skin: ${n}` },
  toBonus: '🏃 Bonus run · 30 s', nextBoss: '⚔ Next boss', toBosses: '⚔ Pick a boss', retry: '↻ Rematch',
  runner: 'caught a runner!',
  wave: (r) => `💰 Coin wave: ${({ gold: 'Vault', mine: 'Mining', srv: 'Servers', pool: 'Mempool' })[r] || ''}!`, vchestUp: '📦 A chest appeared — grab it!', vchest: '📦 Chest is yours — open it in Rewards',
  bonusNo: 'The bonus run opens after a boss win or in', bonusDetail: (n, g, c) => `coins ${n} · gold ${g} · chests ${c}`, bonusHi: '🏃 Bitcoin Vault: 30 seconds — grab coins, gold is worth more, avoid red FUD!',
};
const RARE = BRAND.rare, SKINS = BRAND.skins;
const rareIcon = (r, s = 40) => (r.logo ? `<img src="${icon(r.logo, s)}" alt="">` : `<i class="rsign" style="color:${r.color}">${r.sign}</i>`);
function inv() { me.rare ||= {}; me.chests ||= 0; me.skins ||= ['base']; me.skin ||= 'base'; me.tickets ||= 0; me.bonusFree ||= 0; me.boost ||= {}; return me; }
const skinCol = () => SKINS.find((s) => s.id === inv().skin)?.col || null;
const beatN = () => ALL_BOSSES.filter((id) => beat()[id]).length;
function bonusState() {
  inv(); const now = Date.now(), free = now >= me.bonusFree;
  return { ready: free || me.tickets > 0, free, tickets: me.tickets, wait: Math.max(0, me.bonusFree - now) };
}
const hm = (ms) => { const m = Math.ceil(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин`.replace(' ч', lang === 'ru' ? ' ч' : 'h').replace(' мин', lang === 'ru' ? ' мин' : 'm') : `${m} ${lang === 'ru' ? 'мин' : 'min'}`; };
function renderMenu() {
  inv();
  $('playT').textContent = T3.play; $('playSub').textContent = T3.playSub(beatN(), ALL_BOSSES.length);
  const b = bonusState();
  $('bonusT').textContent = T3.bonus; $('bonusSub').textContent = b.ready ? T3.bonusReady(b.tickets + (b.free ? 1 : 0)) : T3.bonusWait(hm(b.wait));
  $('bBonus').classList.toggle('ready', b.ready);
  $('rewT').textContent = T3.rew; show('rewDot', me.chests > 0);
}
setInterval(() => { if (screen === 'menu') renderMenu(); }, 30000);

// ---------- выбор босса ----------
function bossLock(id) {
  const ci = BRAND.chapters.findIndex((c) => chBosses(c).includes(id)), ch = BRAND.chapters[ci];
  if (ch.final && ch.boss === id && bossesLeft() > 0) return { ci, ch, why: T3.finalLock(bossesLeft()), final: 1 };
  if (!chOpen(ci)) return { ci, ch, why: T.chLocked[ch.gate] || T.chLocked.ch2 };
  return { ci, ch, why: null };
}
function openBosses() {
  go('bosses');
  $('bossesT').textContent = T3.bossesT; $('bossProg').textContent = T3.prog(beatN(), ALL_BOSSES.length);
  const fin = BRAND.chapters.find((c) => c.final)?.boss;
  const ids = [...ALL_BOSSES, fin].filter(Boolean);
  $('bossGrid').innerHTML = ids.map((id) => {
    const b = BRAND.bosses[id], lk = bossLock(id), done = beat()[id];
    const st = lk.why ? lk.why : done ? T3.beat : T3.fight;
    return `<button class="bcard2 ${done ? 'done' : ''} ${lk.why ? 'lock' : ''} ${id === fin ? 'final' : ''}" data-b="${id}"><i style="background-image:url(media/art/boss-${id}.webp)"></i><b>${L(b)}</b><span>${L(b.tip)}</span><em>${st}</em></button>`;
  }).join('');
  $('bossGrid').querySelectorAll('.bcard2').forEach((el) => { el.onclick = () => bossTap(el.dataset.b); });
}
function bossTap(id) {
  const lk = bossLock(id);
  if (lk.why) { toastMsg(lk.why, true); haptic('light'); if (lk.ch.gate === 'tg' && !lk.final) setTimeout(openQuests, 900); return; }
  haptic('medium'); chIdx = lk.ci; startBattle({ ...lk.ch, boss: id });
}

// ---------- обучение ----------
let tutI = 0;
function showTut(i = 0) {
  tutI = i; sheet('tut');
  const [h, p] = T3.tut[i];
  const vis = [
    `<div class="tv">${['btc', 'btc', 'btc'].map((t) => `<img src="${icon(t, 64)}" alt="">`).join('')}<b>→</b><img class="k" src="media/toon/kai-punch.webp" alt=""></div>`,
    `<div class="tv">${['bear', 'fud', 'gas', 'whale'].map((x) => `<img class="bf" src="media/art/boss-${x}.webp" alt="">`).join('')}<b>→</b><img class="bf big" src="media/art/boss-brrr.webp" alt=""></div>`,
    `<div class="tv"><span class="chip">₿P</span>${RARE.slice(0, 3).map((r) => rareIcon(r, 48)).join('')}<span class="chip">📦</span><span class="chip">🏃</span></div>`,
  ][i];
  $('tutVis').innerHTML = vis; $('tutH').textContent = h; $('tutP').textContent = p;
  $('tutDots').innerHTML = T3.tut.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
  $('tutNext').textContent = i < T3.tut.length - 1 ? T3.next : T3.go; $('tutSkip').textContent = T3.skip;
  $('tutNext').onclick = () => { if (tutI < T3.tut.length - 1) return showTut(tutI + 1); me.tut = 1; save(); show('tut', false); openBosses(); };
  $('tutSkip').onclick = () => { me.tut = 1; save(); show('tut', false); if (screen === 'menu') tg?.BackButton?.hide(); };
}
$('bHelp').onclick = () => showTut(0);

// ---------- награды ----------
function openRew() {
  inv(); sheet('rew'); $('rewH').textContent = T3.rewH;
  const bo = me.boost || {}, boosts = [bo.sh && T3.boostNames.sh(bo.sh), bo.sup && T3.boostNames.sup(bo.sup), me.bombs && T3.boostNames.bombs(me.bombs)].filter(Boolean);
  const nb = beatN();
  $('rewBody').innerHTML = `
    <div class="rsec"><h3>${T3.pts}</h3><div class="rbig">₿P ${fmt(me.pts)}</div></div>
    <div class="rsec"><h3>${T3.rare}</h3><div class="rgrid">${RARE.map((r) => `<div class="rtok">${rareIcon(r, 56)}<b>${L(r)}</b><em>×${me.rare[r.id] || 0}</em></div>`).join('')}</div></div>
    <div class="rsec"><h3>${T3.chests} · ${me.chests}</h3>${me.chests ? `<button class="btn main" id="rewOpen">${T3.open}</button>` : `<p class="sub">${T3.noBoost.split('—')[0].trim() === T3.noBoost ? '' : ''}${lang === 'ru' ? 'сундуки падают за первые победы над боссами и в бонус-забеге' : 'chests drop for first boss wins and in the bonus run'}</p>`}</div>
    <div class="rsec"><h3>${T3.boosts}</h3><p class="sub">${boosts.length ? boosts.join(' · ') : T3.noBoost}</p></div>
    <div class="rsec"><h3>${T3.skins}</h3><div class="sgrid">${SKINS.map((s) => {
      const own = me.skins.includes(s.id), on = me.skin === s.id;
      const cond = s.chest ? T3.skinChest : T3.skinNeed(s.need) + ` (${Math.min(nb, s.need)}/${s.need})`;
      return `<button class="skin ${own ? 'own' : ''} ${on ? 'on' : ''}" data-s="${s.id}"><img src="media/toon/kai-idle.webp" alt="" style="${s.col ? `filter:drop-shadow(0 0 10px ${s.col}) drop-shadow(0 0 3px ${s.col})` : ''}"><b>${L(s)}</b><em>${on ? T3.worn : own ? T3.wear : '🔒 ' + cond}</em></button>`;
    }).join('')}</div></div>
    <button class="btn alt" id="rewColl">${T3.coll}</button>`;
  $('rewOpen') && ($('rewOpen').onclick = openChest);
  $('rewColl').onclick = () => { show('rew', false); openColl(); };
  $('rewBody').querySelectorAll('.skin.own').forEach((el) => { el.onclick = () => { me.skin = el.dataset.s; save(); haptic('ok'); sfx.card?.(); openRew(); }; });
}
$('bColl').onclick = openRew;
function pickW(list) { const tot = list.reduce((a, c) => a + c.w, 0); let r = Math.random() * tot; for (const c of list) if ((r -= c.w) < 0) return c; return list[0]; }
function giveRare(n) { const got = {}; for (let i = 0; i < n; i++) { const r = RARE[(Math.random() * RARE.length) | 0]; me.rare[r.id] = (me.rare[r.id] || 0) + 1; got[r.id] = (got[r.id] || 0) + 1; } return got; }
const rareTxt = (got) => Object.entries(got).map(([id, n]) => `${L(RARE.find((r) => r.id === id))} ×${n}`).join(', ');
function openChest() {
  inv(); if (me.chests <= 0) return; me.chests--;
  let c = pickW(BRAND.chest2), msg;
  const lockedChestSkin = SKINS.find((s) => s.chest && !me.skins.includes(s.id));
  if (c.id === 'skin' && !lockedChestSkin) c = BRAND.chest2[0];
  if (c.id === 'pts') { const v = Math.round(c.v[0] + Math.random() * (c.v[1] - c.v[0])); award(v, 'chest'); msg = T3.chestOpen.pts(v); }
  else if (c.id === 'boost') { const k = Math.random(); let t; if (k < .4) { me.boost.sh = (me.boost.sh || 0) + 15; t = T3.boostNames.sh(15); } else if (k < .75) { me.boost.sup = Math.min(100, (me.boost.sup || 0) + 40); t = T3.boostNames.sup(40); } else { me.bombs += 1; t = T3.boostNames.bombs(1); } msg = T3.chestOpen.boost(t); }
  else if (c.id === 'rare') msg = T3.chestOpen.rare(rareTxt(giveRare(c.v)));
  else { me.skins.push(lockedChestSkin.id); msg = T3.chestOpen.skin(L(lockedChestSkin)); }
  save(); sfx.coin?.(); haptic('ok'); toastMsg(msg, true); openRew(); renderMenu();
}
function unlockSkins() { inv(); const nb = beatN(), got = []; for (const s of SKINS) if (!s.chest && s.need && nb >= s.need && !me.skins.includes(s.id)) { me.skins.push(s.id); got.push(s); } return got; }
// награды за бой: показываем «фишками» на экране итога
function afterFight(win, first) {
  inv(); const chips = [];
  if (win) {
    const got = giveRare(1 + (first ? 1 : 0) + (Math.random() < .3 ? 1 : 0));
    for (const [id, n] of Object.entries(got)) { const r = RARE.find((x) => x.id === id); chips.push(`<span>${rareIcon(r, 32)}+${n} ${L(r)}</span>`); }
    if (first || Math.random() < .25) { me.chests++; chips.push(`<span class="hot">${T3.chestGot}</span>`); }
    me.tickets++; chips.push(`<span>${T3.ticket}</span>`);
    for (const s of unlockSkins()) chips.push(`<span class="hot">${T3.skinGot(L(s))}</span>`);
  }
  $('boRew').innerHTML = chips.join(''); show('boRew', chips.length > 0);
  const b = bonusState();
  show('boBonus', b.ready); $('boBonus').textContent = T3.toBonus; $('boBonus').onclick = startBonus;
  if (!fightCh.fromCity) {
    if (win) { $('boMain').textContent = T3.nextBoss; $('boMain').onclick = openBosses; }
    else if (!fightCh.daily) $('boMain').textContent = T3.retry;
  }
  $('boMap').textContent = T3.toBosses; save();
}

// ---------- бонус-забег 30 с (Хранилище биткоинов, world.js режим vault) ----------
let inBonus = false;
function startBonus() {
  const b = bonusState();
  if (!b.ready) { toastMsg(`${T3.bonusNo} ${hm(b.wait)}`, true); haptic('light'); return; }
  if (b.free) me.bonusFree = Date.now() + BRAND.bonus.freeHours * 3600e3; else me.tickets--;
  save();
  hunt = null; inCity = false; inBonus = true; live = 0; show('miniMap', false); show('gateCard', false); show('hGoal', false); go('hud');
  game.start({ vault: 1, time: BRAND.bonus.time });
  haptic('medium'); setTimeout(() => toastMsg(T3.bonusHi, true), 250);
}
$('bBonus').onclick = startBonus;

(async () => {
  me = await loadLocal(); renderPts(); inv(); renderMenu();
  if (Q.get('stream') === '1') import('./stream.js').then((m) => m.startStream(window.__app, game));
  if (Q.get('qv')) { await applyQuestCode(Q.get('qv')); openQuests(); }
  // приглашение по ссылке ?startapp=play / map — сразу на карту
  const sp = tg?.initDataUnsafe?.start_param || Q.get('start') || '';
  if (sp === 'map' || sp === 'play') openMap();
  else if (!me.tut && !Q.get('stream') && !Object.keys(beat()).length && !me.rounds) setTimeout(() => showTut(0), 600);
})().finally(() => { $('loading').style.opacity = 0; setTimeout(() => $('loading').remove(), 400); window.__ready = true; });
