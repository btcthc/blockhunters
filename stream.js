// Режим эфира BITCOIN HUNTERS (?stream=1) — экран 16:9 (1920×1080, захват 1280×720).
// 02.12 (владелец: «что-то поинтереснее шахмат, что люди смотрят»): «чат управляет игрой».
//  • !left !right !up !down (!влево …) — куда бежит KAI на острове; окно голосования 30 с, большинство ведёт, ник — на экране.
//  • !boss 1|2|3 — на последнем острове главы чат выбирает босса из трёх.
//  • !win / !lose — прогноз на бой до его начала; угадал +10 очков (проигрыш KAI +20), топ-5 дня на экране. Без денег и ставок.
//  • В бою: !move 1|2|3 (или «2») — ход, !help — щит.
//  • Курс BTC: движение > 0,5 % за 5 мин — на остров врывается Медведь (падение) или Памп-бык (рост), плашка с ценой, бонус-бой.
//  • KAI комментирует: приветствует новых по нику, реагирует на победы/поражения/рынок. Внизу строка: Telegram KAI и X @kai_blockchain.
// Чат: Twitch kai_blockchain (анонимно) и Kick через мост game/tools/chatbridge.js (http://localhost:8788).
// Параметры: ?twitch= · ?kickroom= · ?bridge= · ?chat=0 · ?vote=8 (с на ход) · ?steer=30 (окно руля) · ?pre=12 (прогноз перед боем)
//            ?btcthr=0.5 (% за 5 мин) · ?danger=0|1 · ?sfight=1. Проверки: window.__streamChat(platform, user, text), window.__btcTest(pct)
import { connectTwitch, connectKick } from './chat.js';
import { BRAND, bossArt } from './brand.js';

const Q = new URLSearchParams(location.search);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BRIDGE = Q.get('bridge') || 'http://localhost:8788';
const VOTE_S = +(Q.get('vote') || 8);
const STEER_S = +(Q.get('steer') || 30);
const PRE_S = +(Q.get('pre') || 12);
const BOSS_MIN_S = 30;                       // голосование за босса открыто не меньше 30 с
const BTC_THR = +(Q.get('btcthr') || 0.5);   // % за 5 минут
const BTC_COOL = 15 * 60e3;                  // не чаще раза в 15 минут
const ru = (document.documentElement.lang || 'ru') === 'ru';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (a) => a[(Math.random() * a.length) | 0];
const fmt$ = (p) => '$' + Math.round(p).toLocaleString('en-US');
const TX = ru ? {
  play: 'ИГРАЙ САМ', bot: BRAND.name + ' AI', gamel: '▶ t.me/blockhuntersgame_bot', tgl: 'Telegram KAI:<br>t.me/kai_chain_ru',
  tgS: 'НОВОСТИ KAI · TELEGRAM', tgB: 't.me/kai_chain_ru', ctaH: 'ПОДПИШИСЬ НА KAI В TELEGRAM', ctaS: 'наведи камеру на QR · находки, Босс дня и розыгрыш каждую неделю', ctaP: '🎮 Играй сам: t.me/blockhuntersgame_bot', ctaSay: 'Подписывайся на мой Telegram — QR на экране!',
  score: 'СЧЁТ ЭФИРА', pts: 'очки KAI', wins: 'победы', losses: 'поражения', round: 'раунд',
  cmds: 'ЧАТ УПРАВЛЯЕТ', c: ['<b>!влево !вправо !вверх !вниз</b> — куда бежит KAI', '<b>!босс 1·2·3</b> — выбрать босса', '<b>!победа / !проигрыш</b> — прогноз на бой', '<b>!ход 1·2·3</b> — ход в бою · <b>!помощь</b> — щит'],
  ctrl: 'РУЛЬ ЧАТА', auto: 'KAI бежит сам — пиши !влево / !вправо', by: 'ведёт', votes: 'голосов', left: 'с',
  vote: 'ГОЛОСОВАНИЕ', moveV: 'ход в бою', bossV: 'кого бить: !босс 1 · 2 · 3', idle: 'перед боем — выбор босса',
  pred: 'ПРОГНОЗ НА БОЙ', pWin: 'KAI ПОБЕДИТ  !победа', pLose: 'KAI ПРОИГРАЕТ  !проигрыш', pOpen: 'приём прогнозов', pLock: 'прогнозы закрыты — бой идёт', pIdle: 'откроется перед боем',
  topd: 'ТОП ПРОГНОЗОВ ДНЯ', none: '—', helpers: 'щит дали',
  next: 'СЛЕДУЮЩИЙ БОЙ', predictNow: 'ПРОГНОЗ: !победа или !проигрыш', danger: '⚠ KAI входит раненым', bonus: 'БОНУС-БОЙ ОТ РЫНКА',
  dirs: ['ВВЕРХ', 'ВПРАВО', 'ВНИЗ', 'ВЛЕВО'],
  ticker: (p) => `▶ Telegram KAI: t.me/kai_chain_ru  ·  X: @kai_blockchain  ·  Играй: t.me/blockhuntersgame_bot${p ? '  ·  BTC ' + p : ''}`,
  chat: (t, k) => `чат: Twitch ${t} · Kick ${k}`,
} : {
  play: 'PLAY IT YOURSELF', bot: BRAND.name + ' AI', gamel: '▶ t.me/blockhuntersgame_bot', tgl: 'Telegram KAI:<br>t.me/kai_blockchain',
  tgS: 'KAI ON TELEGRAM', tgB: 't.me/kai_blockchain', ctaH: 'FOLLOW KAI ON TELEGRAM', ctaS: 'scan the QR · finds first, Boss of the day, weekly giveaway', ctaP: '🎮 Play it yourself: t.me/blockhuntersgame_bot', ctaSay: 'Follow my Telegram — the QR is on screen!',
  score: 'STREAM SCORE', pts: 'KAI points', wins: 'wins', losses: 'losses', round: 'round',
  cmds: 'CHAT CONTROLS KAI', c: ['<b>!left !right !up !down</b> — steer KAI', '<b>!boss 1·2·3</b> — pick the boss', '<b>!win / !lose</b> — predict the fight', '<b>!move 1·2·3</b> — fight move · <b>!help</b> — shield'],
  ctrl: 'CHAT STEERING', auto: 'KAI runs solo — type !left / !right', by: 'by', votes: 'votes', left: 's',
  vote: 'CHAT VOTE', moveV: 'fight move', bossV: 'who to fight: !boss 1 · 2 · 3', idle: 'boss vote opens before the fight',
  pred: 'FIGHT PREDICTION', pWin: 'KAI WINS  !win', pLose: 'KAI LOSES  !lose', pOpen: 'predictions open', pLock: 'locked — fight is on', pIdle: 'opens before the fight',
  topd: 'TOP PREDICTORS TODAY', none: '—', helpers: 'shield from',
  next: 'NEXT FIGHT', predictNow: 'PREDICT: type !win or !lose', danger: '⚠ KAI enters wounded', bonus: 'MARKET BONUS FIGHT',
  dirs: ['UP', 'RIGHT', 'DOWN', 'LEFT'],
  ticker: (p) => `▶ Telegram KAI: t.me/kai_blockchain  ·  X: @kai_blockchain  ·  Play: t.me/blockhuntersgame_bot${p ? '  ·  BTC ' + p : ''}`,
  chat: (t, k) => `chat: Twitch ${t} · Kick ${k}`,
};
const ARROW = ['⬆', '➡', '⬇', '⬅'];
// реплики KAI: короткие, без обещаний денег
const SAY = ru ? {
  hi: (n) => pick([`Привет, ${n}! Рули мной: !влево / !вправо`, `${n}, добро пожаловать! Ставь прогноз на бой: !победа или !проигрыш`, `О, ${n} в чате! Куда бежим? !вверх / !вниз`]),
  steer: (d, n) => pick([`Беру ${d.toLowerCase()} — спасибо, ${n}`, `${n} сказал ${d.toLowerCase()} — бегу`, `Окей, ${n}, ${d.toLowerCase()}!`]),
  boss: (b) => pick([`Чат выбрал: ${b}. Смело.`, `${b}? Ну держитесь…`, `Решено — бьём ${b}`]),
  win: (b, k) => pick([`GG! ${b} повержен. ${k} из вас это знали`, `${b} — всё. Чат, спасибо за ходы!`, `Победа! ${k} угадали — плюс очки`]),
  lose: (b, k) => pick([`${b} меня уронил… ${k} это предсказали 😤`, `Больно. Реванш в следующем бою`, `Проиграл. Чат, нужны были щиты: !помощь`]),
  market: (up, p) => up ? `BTC ${p} за 5 минут — рынок зовёт быка!` : `BTC ${p} за 5 минут — Медведь уже здесь!`,
  pre: () => pick(['Прогнозы! !победа или !проигрыш', 'Ставьте прогноз — очки, не деньги', 'Думаете, вытащу? Пишите !победа']),
  idle: () => pick(['Рули мной в чате: !влево !вправо !вверх !вниз', 'Сыграй сам: t.me/blockhuntersgame_bot', 'Новости KAI — в Telegram t.me/kai_chain_ru', 'Каждый босс — враг биткоина. Охотимся!']),
} : {
  hi: (n) => pick([`Hey ${n}! Steer me: !left / !right`, `Welcome ${n}! Predict the next fight: !win or !lose`, `${n} is here! Where do we run? !up / !down`]),
  steer: (d, n) => pick([`Going ${d.toLowerCase()} — thanks ${n}`, `${n} said ${d.toLowerCase()}, I obey`, `OK ${n}, ${d.toLowerCase()} it is!`]),
  boss: (b) => pick([`Chat picked ${b}. Bold.`, `${b}? Oh no…`, `Decided — we fight ${b}`]),
  win: (b, k) => pick([`GG! ${b} is down. ${k} of you called it`, `${b} defeated. Thanks for the moves, chat!`, `Victory! ${k} predicted it — points in`]),
  lose: (b, k) => pick([`${b} got me… ${k} of you saw it coming 😤`, `That hurt. Rematch next fight`, `I lost. Chat, I needed shields: !help`]),
  market: (up, p) => up ? `BTC ${p} in 5 min — the bull is coming!` : `BTC ${p} in 5 min — the Bear is here!`,
  pre: () => pick(['Predictions! !win or !lose', 'Call it: !win or !lose — points, not money', 'Think I can make it? Type !win']),
  idle: () => pick(['Chat controls me: !left !right !up !down', 'Play it yourself: t.me/blockhuntersgame_bot', 'KAI news on Telegram: t.me/kai_blockchain', 'Every boss is a Bitcoin villain. Hunting!']),
};
const BOTS = /^(nightbot|streamelements|streamlabs|moobot|fossabot|botrixoficial|kicklet|kai_blockchain|kaiblockchain|justinfan\d+)$/i;

export function startStream(app, game) {
  document.body.classList.add('stream');
  const BN = (id) => { const b = app.bosses?.[id]; return b ? (ru ? b.ru : b.en) : id; };
  const L = document.createElement('aside'); L.className = 'spanel left';
  // 06.12 (владелец: трафик из эфира в Telegram KAI): крупный QR — Telegram KAI первым, «Играй сам» с ботом игры — вторым
  L.innerHTML = `<div class="sticker">${TX.tgS}</div><img class="qr" src="media/qr-tg-${ru ? 'ru' : 'en'}.png" alt=""><b class="bot tgb">${TX.tgB}</b>
    <div class="tgrow"><img class="qrtg" src="media/qr-play.png" alt=""><p class="tgl game">${TX.play}<br>${TX.gamel}</p></div>
    <div class="ksay"><i>KAI</i><p id="sSay">…</p></div>
    <div class="sh">${TX.cmds}</div><div class="cmds">${TX.c.map((c) => `<p>${c}</p>`).join('')}</div><p class="dim" id="sChat"></p>`;
  const R = document.createElement('aside'); R.className = 'spanel right';
  R.innerHTML = `<div id="sScore" class="sscore"></div>
    <div class="sh">${TX.ctrl}</div><div id="sSteer" class="steer"></div>
    <div class="sh" id="sVoteH">${TX.vote}</div><div id="sVote" class="vote"></div>
    <div class="sh">${TX.pred}</div><div id="sPred" class="pred"></div>
    <div class="sh">${TX.topd}</div><ol id="sTop"></ol>`;
  const tick = document.createElement('div'); tick.className = 'sticker-line'; tick.innerHTML = `<span id="sTick"></span>`;
  const flash = document.createElement('div'); flash.className = 'sflash';
  const mkt = document.createElement('div'); mkt.className = 'smarket';
  const pre = document.createElement('div'); pre.className = 'spre';
  document.body.append(L, R, tick, flash, mkt, pre);
  const $ = (id) => document.getElementById(id);

  // ---------- реплики KAI ----------
  const sayQ = []; let sayBusy = false, lastSay = Date.now();
  function say(text, prio = false) {
    if (prio) sayQ.unshift(text); else if (sayQ.length < 4) sayQ.push(text);
    if (!sayBusy) nextSay();
  }
  async function nextSay() {
    sayBusy = true;
    while (sayQ.length) {
      const el = $('sSay'); el.textContent = sayQ.shift(); el.parentElement.classList.remove('pop'); void el.offsetWidth; el.parentElement.classList.add('pop');
      lastSay = Date.now(); await sleep(4500);
    }
    sayBusy = false;
  }
  setInterval(() => { if (Date.now() - lastSay > 150e3) say(SAY.idle()); }, 20e3);

  // 06.12: крупная плашка-призыв раз в ?cta=12 мин на ?ctas=18 с (первая — через 3 мин после старта): QR Telegram KAI + бот игры
  const CTA_MIN = +(Q.get('cta') || 12), CTA_S = +(Q.get('ctas') || 18);
  const cta = document.createElement('div'); cta.className = 'scta';
  cta.innerHTML = `<img src="media/qr-tg-${ru ? 'ru' : 'en'}.png" alt=""><div><b>${TX.ctaH}</b><p class="u">${TX.tgB}</p><p>${TX.ctaS}</p><p class="g">${TX.ctaP}</p></div>`;
  document.body.append(cta);
  const showCta = () => { cta.classList.add('on'); say(TX.ctaSay, true); setTimeout(() => cta.classList.remove('on'), CTA_S * 1000); };
  window.__cta = showCta;
  if (CTA_MIN > 0) { setTimeout(showCta, Math.min(180e3, CTA_MIN * 60e3)); setInterval(showCta, CTA_MIN * 60e3); }

  // ---------- день (МСК) и прогнозисты ----------
  const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  let DAY = { date: today(), players: {}, greeted: [] };
  try { const d = JSON.parse(localStorage.getItem('bhPredDay') || '{}'); if (d.date === DAY.date) DAY = { ...DAY, ...d }; } catch {}
  const saveDay = () => { try { localStorage.setItem('bhPredDay', JSON.stringify(DAY)); } catch {} };
  function rollDay() { if (DAY.date !== today()) { DAY = { date: today(), players: {}, greeted: [] }; saveDay(); renderTop(); } }
  function renderTop() {
    const top = Object.values(DAY.players).filter((p) => p.pts > 0).sort((a, b) => b.pts - a.pts || b.ok - a.ok).slice(0, 5);
    $('sTop').innerHTML = top.map((p) => `<li><span>${esc(p.name)}</span><em>${p.ok}/${p.n}</em><b>${p.pts}</b></li>`).join('') || `<li class="dim">${ru ? 'пока никого — пиши !победа / !проигрыш' : 'nobody yet — type !win / !lose'}</li>`;
  }

  // ---------- чат ----------
  let ballot = null;            // ход в бою: { opts, votes: Map(key→n) }
  let bossB = null;             // выбор босса: { opts:[id,id,id], votes: Map(key→i), by: Map(i→name) }
  let pred = null;              // прогноз: { open, votes: Map(key→{name, platform, w}) }
  let helpers = new Map();
  const steer = { win: new Map(), t0: Date.now(), dir: -1, by: '', until: 0, lastAnn: 0 };
  const DIRW = [['!up', '!u', '!вверх', '!север', '!n', '!north', '!↑'], ['!right', '!r', '!вправо', '!восток', '!e', '!east', '!→'],
    ['!down', '!d', '!вниз', '!юг', '!s', '!south', '!↓'], ['!left', '!l', '!влево', '!запад', '!w', '!west', '!←']];
  function onMsg(platform, user, text) {
    user = String(user || '').slice(0, 32); if (!user) return;
    const t = String(text).trim().toLowerCase(); const key = platform + ':' + user.toLowerCase();
    rollDay();
    if (!BOTS.test(user) && !DAY.greeted.includes(key)) { DAY.greeted.push(key); if (DAY.greeted.length > 3000) DAY.greeted.shift(); saveDay(); say(SAY.hi(user)); }
    const w0 = t.split(/\s+/)[0];
    const d = DIRW.findIndex((ws) => ws.includes(w0));
    if (d >= 0) { steerVote(key, user, d); return; }
    let m = t.match(/^!(?:boss|босс|b)\s*([1-3])$/);
    if (m && bossB) { const i = +m[1] - 1; bossB.votes.set(key, i); if (!bossB.by.has(i)) bossB.by.set(i, user); renderVote(); return; }
    if (/^!(win|победа|w1n|gg)$/.test(w0) || /^!(lose|loss|проигрыш|поражение|rip)$/.test(w0)) {
      if (pred?.open) { pred.votes.set(key, { name: user, platform, w: /^!(win|победа|w1n|gg)$/.test(w0) }); renderPred(); }
      return;
    }
    m = t.match(/^!?(?:ход|move|m)?\s*([1-3])$/);
    if (m && ballot) { ballot.votes.set(key, +m[1]); ballot.by.set(+m[1], ballot.by.get(+m[1]) || user); renderVote(); return; }
    if (/^!(помощь|help|щит|shield)(\s|$)/.test(t)) {   // \b не работает с кириллицей
      if (!helpers.has(key) && window.__battle && !window.__battle.S.over) { helpers.set(key, { name: user, platform }); window.__battle.addShield(3); renderVote(); }
    }
  }
  if (Q.get('chat') !== '0') {
    try { connectTwitch(Q.get('twitch') || 'kai_blockchain', onMsg); } catch {}
    try { connectKick(Q.get('kickroom') || '132607858', onMsg, BRIDGE); } catch {}
  }
  window.__streamChat = onMsg;   // для проверок: эмуляция сообщений чата
  setInterval(async () => {
    const { chatState } = await import('./chat.js'); $('sChat').textContent = TX.chat(chatState.twitch, chatState.kick);
  }, 2000);

  // ---------- руль чата: окно 30 с, ведёт большинство (при равенстве — последний голос) ----------
  function steerVote(key, user, d) {
    steer.win.set(key, { d, user, at: Date.now() });
    const cnt = [0, 0, 0, 0], lastBy = []; for (const v of steer.win.values()) { cnt[v.d]++; lastBy[v.d] = v.user; }
    const best = Math.max(...cnt); const lead = cnt[d] === best ? d : cnt.indexOf(best);
    const changed = lead !== steer.dir || Date.now() > steer.until;
    steer.dir = lead; steer.by = lead === d ? user : lastBy[lead]; steer.until = Date.now() + STEER_S * 2000;
    if (changed) {
      flash.textContent = `${ARROW[lead]} ${TX.dirs[lead]} · ${steer.by}`; flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
      if (Date.now() - steer.lastAnn > 12e3) { steer.lastAnn = Date.now(); say(SAY.steer(TX.dirs[lead], steer.by)); }
      ev({ type: 'chat_steer', dir: ['up', 'right', 'down', 'left'][lead], by: steer.by, votes: steer.win.size });
    }
    renderSteer();
  }
  function renderSteer() {
    const left = Math.max(0, Math.ceil((steer.t0 + STEER_S * 1000 - Date.now()) / 1000));
    if (steer.dir < 0 || Date.now() > steer.until) { $('sSteer').innerHTML = `<p class="dim">${TX.auto}</p><p class="dim">${steer.win.size} ${TX.votes} · ${left} ${TX.left}</p>`; return; }
    const cnt = [0, 0, 0, 0]; for (const v of steer.win.values()) cnt[v.d]++;
    $('sSteer').innerHTML = `<div class="srow"><i>${ARROW[steer.dir]}</i><div><b>${TX.dirs[steer.dir]}</b><span>${TX.by} <u>${esc(steer.by)}</u></span></div></div>`
      + `<p class="dim">${ARROW.map((a, i) => `${a} ${cnt[i]}`).join('  ')} · ${left} ${TX.left}</p>`;
  }
  setInterval(() => {
    if (Date.now() - steer.t0 >= STEER_S * 1000) { steer.t0 = Date.now(); steer.win.clear(); }
    renderSteer();
  }, 1000);
  // выбор цели на острове: руль чата — ближайшие к выбранному краю блоки
  function steerPick(vis) {
    if (steer.dir < 0 || Date.now() > steer.until || !vis.length) return null;
    const sc = [(m) => m.y, (m) => m.x, (m) => -m.y, (m) => -m.x][steer.dir];
    const s = vis.slice().sort((a, b) => sc(b) - sc(a));
    return s[(Math.random() * Math.min(2, s.length)) | 0];
  }

  // ---------- голосования (ход в бою / босс) ----------
  function renderVote(leftS) {
    const box = $('sVote');
    if (ballot) {
      const cnt = [0, 0, 0, 0]; for (const n of ballot.votes.values()) cnt[n]++;
      const total = ballot.votes.size || 1;
      box.innerHTML = `<p class="dim">${TX.moveV}${leftS != null ? ' · ' + leftS + ' ' + TX.left : ''}</p>` + ballot.opts.map((o) => `<div class="vrow"><i>${o.n}</i><span style="width:${(100 * cnt[o.n] / total) | 0}%"></span><em>${ballot.by.get(o.n) ? esc(ballot.by.get(o.n)) : ''}</em><b>${cnt[o.n]}</b></div>`).join('')
        + (helpers.size ? `<p class="dim">${TX.helpers}: ${[...helpers.values()].slice(-5).map((h) => esc(h.name)).join(', ')}</p>` : '');
      return;
    }
    if (bossB) {
      const cnt = [0, 0, 0]; for (const i of bossB.votes.values()) cnt[i]++;
      const total = bossB.votes.size || 1;
      box.innerHTML = `<p class="dim">${TX.bossV}${leftS != null ? ' · ' + leftS + ' ' + TX.left : ''}</p>` + bossB.opts.map((b, i) => `<div class="vrow boss"><i style="background-image:url(${bossArt(b)})"></i><span style="width:${(100 * cnt[i] / total) | 0}%"></span><strong>${i + 1}. ${esc(BN(b))}</strong><b>${cnt[i]}</b></div>`).join('');
      return;
    }
    box.innerHTML = `<p class="dim">${TX.idle}</p>`;
  }
  function renderPred(leftS) {
    const box = $('sPred');
    if (!pred) { box.innerHTML = `<p class="dim">${TX.pIdle}</p>`; return; }
    let w = 0, l = 0; for (const v of pred.votes.values()) v.w ? w++ : l++;
    const tot = w + l || 1;
    box.innerHTML = `<div class="prow win"><span style="width:${(100 * w / tot) | 0}%"></span><strong>${TX.pWin}</strong><b>${w}</b></div>`
      + `<div class="prow lose"><span style="width:${(100 * l / tot) | 0}%"></span><strong>${TX.pLose}</strong><b>${l}</b></div>`
      + `<p class="dim">${pred.open ? TX.pOpen + (leftS != null ? ' · ' + leftS + ' ' + TX.left : '') : TX.pLock}</p>`;
  }

  // ---------- счёт эфира (localStorage профиля захвата — перезагрузка не обнуляет) ----------
  const SC = { pts: 0, w: 0, l: 0, round: 0, last: '' };
  try { Object.assign(SC, JSON.parse(localStorage.getItem('bhStreamScore') || '{}')); } catch {}
  function renderScore() {
    try { localStorage.setItem('bhStreamScore', JSON.stringify(SC)); } catch {}
    $('sScore').innerHTML = `<div><b>${SC.pts}</b><span>${TX.pts}</span></div><div><b>${SC.w}</b><span>${TX.wins}</span></div>`
      + `<div><b>${SC.l}</b><span>${TX.losses}</span></div>`;
  }
  renderSteer(); renderVote(); renderPred(); renderTop(); renderScore();

  // ---------- курс BTC: рынок вызывает босса ----------
  const px = [];                 // [t, price]
  let lastPx = 0, lastChg = 0, mktAt = 0, marketBoss = null;
  function renderTick() { $('sTick').textContent = TX.ticker(lastPx ? `${fmt$(lastPx)} (${lastChg >= 0 ? '+' : ''}${lastChg.toFixed(2)}% 5m)` : ''); }
  async function price() {
    const srcs = [async () => +(await (await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT')).json()).price,
      async () => +(await (await fetch('https://api.coinbase.com/v2/prices/BTC-USD/spot')).json()).data.amount,
      async () => +(await (await fetch('https://mempool.space/api/v1/prices')).json()).USD];
    for (const s of srcs) { try { const p = await s(); if (p > 0) return p; } catch {} }
    return 0;
  }
  function market(pct, p) {
    mktAt = Date.now(); const up = pct > 0; marketBoss = up ? 'pump' : 'bear';
    const ps = `${up ? '+' : ''}${pct.toFixed(2)}%`;
    mkt.className = 'smarket ' + (up ? 'up' : 'down');
    mkt.innerHTML = `<img src="${bossArt(marketBoss)}" alt=""><div><b>${up ? '📈' : '📉'} BTC ${ps} · 5 min</b><strong>${fmt$(p)}</strong>`
      + `<span>${up ? (ru ? 'БЫК ВРЫВАЕТСЯ В БОЙ — бонус-бой!' : 'A BULL STORMS IN — bonus fight!') : (ru ? 'МЕДВЕДЬ ВЫХОДИТ НА РИНГ — бонус-бой!' : 'THE BEAR ENTERS THE RING — bonus fight!')}</span></div>`;
    mkt.classList.add('on'); setTimeout(() => mkt.classList.remove('on'), 14000);
    say(SAY.market(up, ps), true);
    ev({ type: 'market', pct: +pct.toFixed(3), price: Math.round(p), boss: marketBoss });
  }
  async function pollPx() {
    const p = await price(); if (!p) return;
    const now = Date.now(); px.push([now, p]); while (px.length && now - px[0][0] > 6.5 * 60e3) px.shift();
    lastPx = p; const base = px.find(([t]) => now - t <= 5.2 * 60e3) || px[0];
    lastChg = (p / base[1] - 1) * 100; renderTick();
    if (now - base[0] >= 60e3 && Math.abs(lastChg) >= BTC_THR && now - mktAt > BTC_COOL && !marketBoss) market(lastChg, p);
  }
  window.__btcTest = (pct = 0.8) => market(+pct, lastPx || 97000);
  renderTick(); pollPx(); setInterval(pollPx, 30e3);

  // ---------- автопилот ----------
  async function hunt(ch, k, goal) {
    app.startHunt({ ch, k, goal });
    await sleep(900);
    while (game.G.state === 'play') {
      const ms = game.markers().filter((x) => !x.fud);
      const vis = ms.filter((x) => !x.off);
      const t = steerPick(vis) || vis.find((x) => x.legend) || vis[(Math.random() * Math.min(2, vis.length)) | 0] || ms[0];
      if (t && game.G.stun <= 0) {
        const miss = Math.random() < 0.15 ? 60 : 0;   // «как человек»: иногда мажет мимо
        const x = (t.x + 1) / 2 * innerWidth + (Math.random() - 0.5) * miss, y = (1 - t.y) / 2 * innerHeight + (Math.random() - 0.5) * miss;
        game.tap(Math.max(5, Math.min(innerWidth - 5, x)), Math.max(90, Math.min(innerHeight - 10, y)));
      }
      await sleep(550 + Math.random() * 500);
    }
    SC.pts += game.G.score | 0; SC.round++; SC.last = `+${game.G.score | 0}`; renderScore();
    await sleep(2500 + Math.random() * 3500);   // экран итога; «человек» медлит по-разному
  }
  // моменты для шортов и X (мост пишет data/stream/bh/events.jsonl)
  const ev = (e) => { try { fetch(BRIDGE + '/event', { method: 'POST', body: JSON.stringify(e) }).catch(() => {}); } catch {} };
  const DANGER_TX = ru ? '⚠ KAI В ОПАСНОСТИ — ЧАТ, ПОМОГИТЕ: !помощь' : '⚠ KAI IN DANGER — CHAT, HELP: type !help';
  const banner = document.createElement('div'); banner.className = 'sdanger'; banner.textContent = DANGER_TX;
  document.body.append(banner);

  function openPredict() { if (!pred) { pred = { open: true, votes: new Map() }; renderPred(); say(SAY.pre()); } }
  function openBossVote(chBoss) {
    const others = Object.keys(app.bosses || {}).filter((b) => b !== chBoss).sort(() => Math.random() - 0.5);
    bossB = { opts: [chBoss, others[0], others[1]].filter(Boolean), votes: new Map(), by: new Map(), t0: Date.now() };
    renderVote();
  }
  // экран перед боем: досиживаем голосование за босса (≥30 с) и последние секунды прогноза
  async function preFight(boss, danger, bonus) {
    if (bossB) {
      while (Date.now() - bossB.t0 < BOSS_MIN_S * 1000) {
        const s = Math.ceil((BOSS_MIN_S * 1000 - (Date.now() - bossB.t0)) / 1000);
        pre.innerHTML = `<div class="sh">${TX.bossV}</div><p class="big">${s}</p>`; pre.classList.add('on'); renderVote(s); renderPred(); await sleep(1000);
      }
      const cnt = [0, 0, 0]; for (const i of bossB.votes.values()) cnt[i]++;
      const best = Math.max(...cnt);
      if (best) { const i = cnt.indexOf(best); boss = bossB.opts[i]; say(SAY.boss(BN(boss)), true); ev({ type: 'chat_boss', boss, votes: bossB.votes.size, by: bossB.by.get(i) }); }
      bossB = null; renderVote();
    }
    openPredict();
    for (let s = bonus ? PRE_S + 8 : PRE_S; s > 0; s--) {   // бонус-бой рынка внезапный — прогнозу дольше
      pre.innerHTML = `<div class="sticker">${bonus ? TX.bonus : TX.next}</div><img src="${bossArt(boss)}" alt=""><b>KAI vs ${esc(BN(boss).toUpperCase())}</b>`
        + (danger ? `<p class="warn">${TX.danger}</p>` : '') + `<p>${TX.predictNow}</p><p class="big">${s}</p>`;
      pre.classList.add('on'); renderPred(s); await sleep(1000);
    }
    pre.classList.remove('on');
    return boss;
  }
  function settle(res, boss) {
    if (!pred) return 0;
    pred.open = false; let ok = 0; const pay = [];
    for (const [key, v] of pred.votes) {
      const p = DAY.players[key] || (DAY.players[key] = { name: v.name, platform: v.platform, pts: 0, ok: 0, n: 0 });
      p.n++; if (v.w === (res === 'win')) { const pts = res === 'win' ? 10 : 20; p.ok++; p.pts += pts; ok++; pay.push({ name: v.name, platform: v.platform, pts, why: 'bet-win' }); }
    }
    saveDay(); renderTop();
    if (pay.length) fetch(BRIDGE + '/score', { method: 'POST', body: JSON.stringify(pay) }).catch(() => {});
    if (pred.votes.size) ev({ type: 'predict', boss, res, votes: pred.votes.size, ok });
    return ok;
  }

  async function fight(chIdx, bossOverride, bonus = false) {
    const chBoss = app.chapters[chIdx]?.boss || 'bear', chap = app.chapters[chIdx]?.id || 0; let chatMoves = 0;
    const danger = Q.get('danger') === '1' || (Q.get('danger') !== '0' && Math.random() < 0.25);
    const boss = await preFight(bossOverride || chBoss, danger, bonus);
    if (pred) { pred.open = false; renderPred(); }
    helpers = new Map();
    if (boss === chBoss && !bonus) app.streamFight(chIdx); else app.streamBoss(boss);
    await sleep(1800);
    if (danger && window.__battle) { const S = window.__battle.S; S.kaiHp = 50 + ((Math.random() * 16) | 0); S.rage = 1.85 + Math.random() * 0.35; }
    let low = 100;
    for (;;) {
      const b = window.__battle; if (!b || b.S.over) break;
      low = Math.min(low, b.S.kaiHp);
      banner.classList.toggle('on', danger || b.S.kaiHp < 40);
      while (b.busy) await sleep(150);
      if (b.S.over) break;
      if (b.S.superP >= 100) { await b.superHit(); continue; }
      const opts = b.options(); if (!opts.length) { await sleep(500); continue; }
      ballot = { opts, votes: new Map(), by: new Map() }; b.mark(opts);
      for (let s = VOTE_S; s > 0; s--) { renderVote(s); await sleep(1000); }
      const cnt = [0, 0, 0, 0]; for (const n of ballot.votes.values()) cnt[n]++;
      const best = Math.max(cnt[1], cnt[2], cnt[3]);
      const pk = best ? opts.find((o) => cnt[o.n] === best) : opts.slice().sort((a, x) => x.v - a.v)[Math.random() < (danger ? 0.45 : 0.7) ? 0 : opts.length - 1];
      if (best) { chatMoves++; ev({ type: 'chat_move', boss, ch: chap, votes: ballot.votes.size, move: pk.n, voters: [...ballot.votes.keys()].slice(0, 5).map((k) => k.split(':')[1]) }); }
      ballot = null; renderVote();
      await b.play(pk.m); await sleep(500);
    }
    if (helpers.size && window.__battle?.S.over === 'win') {
      try { await fetch(BRIDGE + '/score', { method: 'POST', body: JSON.stringify([...helpers.values()].map((h) => ({ name: h.name, platform: h.platform, pts: 10, why: 'boss-help' }))) }); } catch {}
    }
    const res = window.__battle?.S.over; banner.classList.remove('on');
    const hp = window.__battle?.S.kaiHp ?? 0;
    if (res) ev({ type: res === 'win' ? (hp <= 30 ? 'boss_comeback' : 'boss_win') : 'boss_lose', boss, ch: chap, kai_hp: hp, low_hp: low, danger, helpers: [...helpers.values()].map((h) => h.name).slice(0, 5), chat_moves: chatMoves, moves: window.__battle?.S.moves, pts: SC.pts + (res === 'win' ? 100 : 0), market: bonus || undefined });
    const ok = settle(res, boss); pred = null; renderPred();
    if (res === 'win') { SC.w++; SC.pts += 100; say(SAY.win(BN(boss), ok), true); } else if (res) { SC.l++; say(SAY.lose(BN(boss), ok), true); }
    renderScore(); renderVote();
    await sleep(6000);
  }
  async function marketFight(ci) {
    if (!marketBoss) return;
    const b = marketBoss; await fight(ci, b, true); marketBoss = null;
  }
  (async () => {
    await sleep(2000);
    say(SAY.idle());
    if (Q.get('sfight')) { openBossVote(app.chapters[0].boss); openPredict(); await fight(0); }   // для проверки: сразу выбор босса и бой
    for (let loop = 0; ; loop++) {
      for (let ci = 0; ci < 3; ci++) {
        const ch = app.chapters[ci];
        for (let k = 0; k < 7; k++) {
          if (k === 6) { openBossVote(ch.boss); openPredict(); }
          await hunt(ch.id, k, ch.goal[k]);
          if (marketBoss && k < 6) await marketFight(ci);
        }
        await fight(ci);
        if (marketBoss) await marketFight(ci);
      }
    }
  })();
}
