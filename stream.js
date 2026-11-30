// Режим эфира BLOCK HUNTERS (шаг 9, 30.11): ?stream=1 — экран 16:9 для OBS (1920×1080).
// KAI сам проходит карту «как человек» (ошибается, медлит), в бою с боссом чат выбирает ход: !ход 1|2|3 (или !move 2, или просто «2»).
// !помощь / !help — зритель даёт KAI щит +3 (раз за бой). Победа над боссом — +10 очков эфира каждому помощнику (мост чата /score → game/live/top.json).
// Чат: Twitch kai_blockchain (анонимно) и Kick через локальный мост game/tools/chatbridge.js (http://localhost:8788).
// Параметры: ?twitch=канал · ?kickroom=id · ?bridge=http://localhost:8788 · ?chat=0 · ?vote=8 (секунд на голосование)
import { connectTwitch, connectKick } from './chat.js';

const Q = new URLSearchParams(location.search);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BRIDGE = Q.get('bridge') || 'http://localhost:8788';
const VOTE_S = +(Q.get('vote') || 8);
const ru = (document.documentElement.lang || 'ru') === 'ru';
const TX = ru ? {
  play: 'ИГРАЙ В TELEGRAM', bot: '@blockhuntersgame_bot', cmds: 'КОМАНДЫ ЧАТА', c1: '!ход 1 · 2 · 3 — выбрать ход в бою', c2: '!помощь — дать KAI щит', c3: 'помощникам +10 очков эфира за победу',
  vote: 'ЧАТ ВЫБИРАЕТ ХОД', votes: 'голосов', left: 'с', kai: 'KAI выбирает сам', helpers: 'ПОМОЩНИКИ БОЯ', none: 'пока никого — пиши !помощь', top: 'ТОП НЕДЕЛИ ЭФИРА',
  chat: (t, k) => `чат: Twitch ${t} · Kick ${k}`,
} : {
  play: 'PLAY IN TELEGRAM', bot: '@blockhuntersgame_bot', cmds: 'CHAT COMMANDS', c1: '!move 1 · 2 · 3 — pick the fight move', c2: '!help — give KAI a shield', c3: 'helpers get +10 stream points per win',
  vote: 'CHAT PICKS THE MOVE', votes: 'votes', left: 's', kai: 'KAI picks', helpers: 'FIGHT HELPERS', none: 'nobody yet — type !help', top: 'STREAM TOP OF THE WEEK',
  chat: (t, k) => `chat: Twitch ${t} · Kick ${k}`,
};

export function startStream(app, game) {
  document.body.classList.add('stream');
  const L = document.createElement('aside'); L.className = 'spanel left';
  L.innerHTML = `<div class="sticker">${TX.play}</div><img class="qr" src="media/qr-play.png" alt=""><b class="bot">${TX.bot}</b>
    <div class="sh">${TX.cmds}</div><p>${TX.c1}</p><p>${TX.c2}</p><p class="dim">${TX.c3}</p><p class="dim" id="sChat"></p>`;
  const R = document.createElement('aside'); R.className = 'spanel right';
  R.innerHTML = `<div class="sh">${TX.vote}</div><div id="sVote" class="vote"></div><div class="sh">${TX.helpers}</div><div id="sHelp" class="helpers"></div><div class="sh">${TX.top}</div><ol id="sTop"></ol>`;
  document.body.append(L, R);
  const $ = (id) => document.getElementById(id);

  // ---------- чат ----------
  const chat = { twitch: 'off', kick: 'off' };
  let ballot = null;            // { opts, votes: Map(user→n) }
  let helpers = new Map();      // key → { name, platform }
  function onMsg(platform, user, text) {
    const t = String(text).trim().toLowerCase();
    const m = t.match(/^!?(?:ход|move|m)?\s*([1-3])$/);
    if (m && ballot) { ballot.votes.set(platform + ':' + user, +m[1]); renderVote(); return; }
    if (/^!(помощь|help|щит|shield)(\s|$)/.test(t)) {   // \b не работает с кириллицей
      const key = platform + ':' + user.toLowerCase();
      if (!helpers.has(key) && window.__battle && !window.__battle.S.over) { helpers.set(key, { name: user, platform }); window.__battle.addShield(3); renderHelp(); }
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
  function renderVote(leftS) {
    if (!ballot) { $('sVote').innerHTML = `<p class="dim">—</p>`; return; }
    const cnt = [0, 0, 0, 0]; for (const n of ballot.votes.values()) cnt[n]++;
    const total = ballot.votes.size || 1;
    $('sVote').innerHTML = ballot.opts.map((o) => `<div class="vrow"><i>${o.n}</i><span style="width:${(100 * cnt[o.n] / total) | 0}%"></span><b>${cnt[o.n]}</b></div>`).join('')
      + `<p class="dim">${ballot.votes.size} ${TX.votes}${leftS != null ? ' · ' + leftS + ' ' + TX.left : ''}</p>`;
  }
  function renderHelp() { $('sHelp').innerHTML = helpers.size ? [...helpers.values()].slice(-8).map((h) => `<span>${h.name}</span>`).join('') : `<p class="dim">${TX.none}</p>`; }
  async function renderTop() {
    try { const r = await fetch('../live/top.json?' + Date.now()); if (!r.ok) throw 0; const d = await r.json(); $('sTop').innerHTML = (d.top10 || []).slice(0, 5).map((p) => `<li><span>${p.name}</span><b>${p.pts}</b></li>`).join('') || `<li class="dim">—</li>`; }
    catch { $('sTop').innerHTML = `<li class="dim">—</li>`; }
  }
  renderVote(); renderHelp(); renderTop(); setInterval(renderTop, 60000);

  // ---------- автопилот ----------
  async function hunt(ch, k, goal) {
    app.startHunt({ ch, k, goal });
    await sleep(900);
    while (game.G.state === 'play') {
      const ms = game.markers().filter((x) => !x.fud);
      const vis = ms.filter((x) => !x.off);
      const t = vis.find((x) => x.legend) || vis[(Math.random() * Math.min(2, vis.length)) | 0] || ms[0];
      if (t && game.G.stun <= 0) {
        const miss = Math.random() < 0.15 ? 60 : 0;   // «как человек»: иногда мажет мимо
        const x = (t.x + 1) / 2 * innerWidth + (Math.random() - 0.5) * miss, y = (1 - t.y) / 2 * innerHeight + (Math.random() - 0.5) * miss;
        game.tap(Math.max(5, Math.min(innerWidth - 5, x)), Math.max(90, Math.min(innerHeight - 10, y)));
      }
      await sleep(550 + Math.random() * 500);
    }
    await sleep(4500);   // экран итога
  }
  async function fight(chIdx) {
    helpers = new Map(); renderHelp();
    app.streamFight(chIdx); await sleep(1800);
    for (;;) {
      const b = window.__battle; if (!b || b.S.over) break;
      while (b.busy) await sleep(150);
      if (b.S.over) break;
      if (b.S.superP >= 100) { await b.superHit(); continue; }
      const opts = b.options(); if (!opts.length) { await sleep(500); continue; }
      ballot = { opts, votes: new Map() }; b.mark(opts);
      for (let s = VOTE_S; s > 0; s--) { renderVote(s); await sleep(1000); }
      const cnt = [0, 0, 0, 0]; for (const n of ballot.votes.values()) cnt[n]++;
      const best = Math.max(cnt[1], cnt[2], cnt[3]);
      const pick = best ? opts.find((o) => cnt[o.n] === best) : opts.slice().sort((a, x) => x.v - a.v)[Math.random() < 0.7 ? 0 : opts.length - 1];
      ballot = null; renderVote();
      await b.play(pick.m); await sleep(500);
    }
    const win = window.__battle?.S.over === 'win' || document.getElementById('boTitle')?.textContent;
    if (helpers.size && window.__battle?.S.over === 'win') {
      try { await fetch(BRIDGE + '/score', { method: 'POST', body: JSON.stringify([...helpers.values()].map((h) => ({ name: h.name, platform: h.platform, pts: 10, why: 'boss-help' }))) }); } catch {}
    }
    void win; await sleep(6000);
  }
  (async () => {
    await sleep(2000);
    if (Q.get('sfight')) await fight(0);   // для проверки: сразу бой
    for (let loop = 0; ; loop++) {
      for (let ci = 0; ci < 3; ci++) {
        const ch = app.chapters[ci];
        for (let k = 0; k < 7; k++) { await hunt(ch.id, k, ch.goal[k]); }
        await fight(ci);
      }
    }
  })();
}
