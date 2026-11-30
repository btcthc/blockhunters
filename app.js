// BLOCK HUNTERS — мини-приложение Telegram: экраны, вход через initData, очки, лидеры, приглашение друга.
import { game } from './world.js';
import { STARS } from './stars.js';   // платежи Stars выключены (STARS.enabled = false)

const tg = window.Telegram?.WebApp;
const Q = new URLSearchParams(location.search);
const API_META = (document.querySelector('meta[name=kai-api]')?.content || '').trim();
const API = API_META.replace(/\/$/, '') + '/api';
// Без адреса бэкенда (или на GitHub Pages до Cloudflare) — «локальный» режим: прогресс в Telegram CloudStorage, запасной — localStorage.
// ?dev=Имя на локальном dev-сервере — старый режим с сервером (/api на том же сайте).
const ONLINE = !!API_META || !!Q.get('dev');
const BOT = 'kai_chain_bot';
const initData = tg?.initData || '';
const tgUser = tg?.initDataUnsafe?.user;
// вне Telegram (локальная проверка): ?dev=Имя — сервер в dev-режиме примет без подписи
const devUser = !initData && Q.get('dev') ? { id: 1000 + [...Q.get('dev')].reduce((a, c) => a + c.charCodeAt(0), 0), first_name: Q.get('dev') } : null;
const lang = (Q.get('lang') || tgUser?.language_code || navigator.language || 'en').startsWith('ru') ? 'ru' : 'en';

const T = {
  ru: {
    tag: 'Каждый остров — блок Bitcoin. Собирай блоки, лови легендарные — за них ×10.',
    play: '▶ Играть', top: '🏆 Лидеры', invite: '👥 Позвать друга', menu: 'В меню', again: '▶ Ещё раз', result: '// раунд окончен',
    how: 'Тапни — KAI летит туда. 60 секунд. Блок = 1 очко, легендарный = 10.',
    topTitle: 'Лидеры Block Hunters', inviteTitle: 'Позови друга', share: 'Отправить другу', copy: 'Скопировать ссылку', copied: 'Скопировано ✓',
    inviteText: 'Друг заходит по твоей ссылке и играет первый раунд — тебе +50 очков, другу +25 на старте.',
    you: 'ты', pts: 'очков', best: 'рекорд', place: 'место', friends: 'друзей', total: 'всего',
    legend: '⚡ ЛЕГЕНДАРНЫЙ БЛОК!', missed: 'Ушёл', offline: 'Нет связи — очки этого раунда не сохранены',
    detail: (n, l) => `блоков ${n} · легендарных ${l}`, newBest: '🔥 Новый рекорд!',
    shareText: 'Охочусь за легендарными блоками Bitcoin в BLOCK HUNTERS. Заходи — тебе +25 очков на старте:',
    refs: (n) => `Пришло друзей: ${n}`, empty: 'Пока никого — будь первым!',
    myTitle: 'Мои лучшие раунды', rounds: 'раундов', soon: 'Общий топ охотников — скоро. Твой прогресс уже сохранён в Telegram.',
    inviteLocal: 'Отправь другу ссылку — посоревнуйтесь, кто поймает больше легендарных блоков.',
    shareLocal: 'Охочусь за легендарными блоками Bitcoin в BLOCK HUNTERS. Побьёшь мой рекорд?',
    gwClaim: '🎟 Забрать билет', gwOffer: '🎟 Билет в розыгрыш 10 USDT',
  },
  en: {
    tag: 'Every island is a Bitcoin block. Grab blocks, catch the legendary ones — ×10.',
    play: '▶ Play', top: '🏆 Leaders', invite: '👥 Invite', menu: 'Menu', again: '▶ Again', result: '// round over',
    how: 'Tap — KAI flies there. 60 seconds. Block = 1 point, legendary = 10.',
    topTitle: 'Block Hunters leaderboard', inviteTitle: 'Invite a friend', share: 'Send to a friend', copy: 'Copy link', copied: 'Copied ✓',
    inviteText: 'Your friend opens your link and plays one round — you get +50 points, they start with +25.',
    you: 'you', pts: 'pts', best: 'best', place: 'rank', friends: 'friends', total: 'total',
    legend: '⚡ LEGENDARY BLOCK!', missed: 'Gone', offline: 'Offline — this round was not saved',
    detail: (n, l) => `blocks ${n} · legendary ${l}`, newBest: '🔥 New best!',
    shareText: 'I hunt legendary Bitcoin blocks in BLOCK HUNTERS. Join — you start with +25 points:',
    refs: (n) => `Friends joined: ${n}`, empty: 'Nobody yet — be the first!',
    myTitle: 'My best rounds', rounds: 'rounds', soon: 'Global hunters leaderboard is coming. Your progress is already saved in Telegram.',
    inviteLocal: 'Send a friend your link — see who catches more legendary blocks.',
    shareLocal: 'I hunt legendary Bitcoin blocks in BLOCK HUNTERS. Can you beat my best?',
    gwClaim: '🎟 Claim ticket', gwOffer: '🎟 Free ticket · 10 USDT giveaway',
  },
}[lang];
document.documentElement.lang = lang;
document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = T[e.dataset.t]; });

const $ = (id) => document.getElementById(id);
const show = (id, on = true) => $(id).classList.toggle('hidden', !on);
const haptic = (k) => { try { tg?.HapticFeedback?.[k === 'ok' ? 'notificationOccurred' : 'impactOccurred'](k === 'ok' ? 'success' : k); } catch {} };

// ---------- Telegram ----------
if (tg) {
  tg.ready(); tg.expand();
  try { tg.disableVerticalSwipes?.(); tg.setHeaderColor?.('#05060a'); tg.setBackgroundColor?.('#05060a'); tg.setBottomBarColor?.('#05060a'); } catch {}
  tg.BackButton?.onClick(() => closeSheets() || toMenu());
}

// ---------- API ----------
let me = null, run = null;
// ---------- хранилище: Telegram CloudStorage (на пользователя, бесплатно) → localStorage ----------
const KEY = 'bh_me_v1';
const cloud = tg?.CloudStorage && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null;
const lsGet = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const lsSet = (v) => { try { localStorage.setItem(KEY, v); } catch {} };
function cloudGet() { return new Promise((res) => { if (!cloud) return res(null); try { cloud.getItem(KEY, (err, v) => res(err ? null : (v || null))); } catch { res(null); } setTimeout(() => res(null), 4000); }); }
function cloudSet(v) { return new Promise((res) => { if (!cloud) return res(false); try { cloud.setItem(KEY, v, (err, ok) => res(!err && ok !== false)); } catch { res(false); } setTimeout(() => res(false), 4000); }); }
const parse = (v) => { try { const o = JSON.parse(v); return o && typeof o === 'object' ? o : null; } catch { return null; } };
const blank = () => ({ total: 0, best: 0, rounds: 0, legend: 0, runs: [] });
async function loadLocal() {
  const a = parse(await cloudGet()), b = parse(lsGet());
  const pick = [a, b].filter(Boolean).sort((x, y) => (y.rounds || 0) - (x.rounds || 0))[0];   // где больше раундов — то свежее
  return { ...blank(), ...(pick || {}) };
}
async function saveLocal(o) { const v = JSON.stringify(o); lsSet(v); const ok = await cloudSet(v); window.__saved = { cloud: ok, at: Date.now() }; return ok; }
function addRound(o, G) {
  o.rounds++; o.total += G.score; o.legend += G.l; o.best = Math.max(o.best, G.score);
  o.runs = [...o.runs, { s: G.score, n: G.n, l: G.l, t: Math.floor(Date.now() / 1000) }].sort((x, y) => y.s - x.s).slice(0, 10);
  return o;
}
async function api(path, body = {}) {
  const r = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ initData, dev: devUser, ...body }) });
  if (!r.ok) throw new Error((await r.text()) || r.status);
  return r.json();
}
function renderMe(box) {
  if (!me) { box.innerHTML = ''; return; }
  box.innerHTML = `<span>${T.total} <b>${me.total}</b></span><span>${T.best} <b>${me.best}</b></span>`
    + (me.rank ? `<span>${T.place} <b>#${me.rank}</b></span>` : '')
    + (ONLINE ? `<span>${T.friends} <b>${me.refs}</b></span>` : `<span>${T.rounds} <b>${me.rounds}</b></span>`);
}
async function login() {
  if (!ONLINE) { me = await loadLocal(); renderMe($('mestats')); return; }
  try { me = (await api('/login')).me; } catch (e) { me = null; console.warn('login', e); }
  renderMe($('mestats'));
}

// ---------- экраны ----------
function toMenu() { game.toMenu(); show('hud', false); show('over', false); show('menu'); tg?.BackButton?.hide(); renderMe($('mestats')); }
function closeSheets() { const open = !$('top').classList.contains('hidden') || !$('invite').classList.contains('hidden'); show('top', false); show('invite', false); if (game.G.state === 'menu') tg?.BackButton?.hide(); return open; }
async function play() {
  closeSheets(); show('menu', false); show('over', false); show('hud'); tg?.BackButton?.show();
  run = null; if (ONLINE) api('/start').then((r) => { run = r.run; }).catch(() => {});
  game.start(); haptic('medium');
}
async function finish() {
  const G = game.G; show('hud', false); show('over'); $('arrows').innerHTML = '';
  $('oScore').textContent = G.score; $('oDetail').textContent = T.detail(G.n, G.l); $('oStats').innerHTML = ''; haptic('ok');
  $('bGw').textContent = Q.get('gw') ? T.gwClaim : T.gwOffer;
  const prevBest = me?.best || 0;
  if (!ONLINE) {
    me = addRound(me || blank(), G); await saveLocal(me); renderMe($('oStats'));
    if (G.score > prevBest && G.score > 0) $('oDetail').textContent += ' · ' + T.newBest;
    return;
  }
  try {
    if (!run) throw new Error('no run');
    me = (await api('/finish', { run, score: G.score, n: G.n, l: G.l })).me;
    renderMe($('oStats'));
    if (G.score > prevBest && G.score > 0) $('oDetail').textContent += ' · ' + T.newBest;
  } catch (e) { $('oStats').innerHTML = `<span>${T.offline}</span>`; console.warn('finish', e); }
}
async function openTop() {
  show('top'); tg?.BackButton?.show(); $('topList').innerHTML = '<li>…</li>'; $('topMe').textContent = '';
  if (!ONLINE) {
    $('top').querySelector('h2').textContent = T.myTitle;
    const runs = me?.runs || [];
    $('topList').innerHTML = runs.length ? runs.map((r, i) => `<li><span class="r">${i + 1}</span><span class="n">${T.detail(r.n, r.l)}</span><span class="s">${r.s}</span></li>`).join('') : `<li>${T.empty}</li>`;
    $('topMe').textContent = T.soon; return;
  }
  try {
    const r = await api('/top');
    $('topList').innerHTML = r.top.length ? r.top.map((u, i) => `<li class="${me && u.id === me.id ? 'mine' : ''}"><span class="r">${i + 1}</span><span class="n"></span><span class="s">${u.total}</span></li>`).join('') : `<li>${T.empty}</li>`;
    [...$('topList').querySelectorAll('.n')].forEach((e, i) => { e.textContent = r.top[i].name + (me && r.top[i].id === me.id ? ` (${T.you})` : ''); });
    if (r.me) $('topMe').textContent = `${T.place} #${r.me.rank} · ${r.me.total} ${T.pts}`;
  } catch { $('topList').innerHTML = `<li>${T.offline}</li>`; }
}
function refLink() { const id = me?.id || tgUser?.id || devUser?.id || 0; return `https://t.me/${BOT}?startapp=r${id}`; }
function openInvite() {
  show('invite'); tg?.BackButton?.show(); $('refLink').textContent = refLink();
  if (!ONLINE) { $('invite').querySelector('p').textContent = T.inviteLocal; $('refCount').textContent = ''; } else $('refCount').textContent = T.refs(me?.refs || 0);
}
// 30.11 розыгрыш KAI (kai/tggrow.py): сыграл раунд → «Забрать билет» → бот получает /start gwplay и даёт билет
function claimTicket() {
  const url = `https://t.me/${BOT}?start=gwplay`;
  haptic('ok');
  if (tg?.openTelegramLink) { tg.openTelegramLink(url); setTimeout(() => { try { tg.close(); } catch {} }, 400); } else open(url, '_blank');
}
$('bGw').onclick = claimTicket;
$('bPlay').onclick = play; $('bAgain').onclick = play; $('bMenu').onclick = toMenu;
$('bTop').onclick = $('bTop2').onclick = openTop; $('bInvite').onclick = $('bInvite2').onclick = openInvite;
document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = closeSheets; });
$('bShare').onclick = () => {
  const url = `https://t.me/share/url?url=${encodeURIComponent(refLink())}&text=${encodeURIComponent(ONLINE ? T.shareText : T.shareLocal)}`;
  if (tg?.openTelegramLink) tg.openTelegramLink(url); else open(url, '_blank');
};
$('bCopy').onclick = async () => { try { await navigator.clipboard.writeText(refLink()); $('bCopy').textContent = T.copied; } catch {} };

// ---------- управление и HUD ----------
$('world').addEventListener('pointerdown', (e) => { if (game.G.state === 'play') { game.tap(e.clientX, e.clientY); haptic('light'); } });
let toastT = 0;
function toast(text, lg) { const t = $('toast'); t.textContent = text; t.className = 'on' + (lg ? ' lg' : ''); clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, lg ? 1600 : 700); }
function hud() {
  const G = game.G;
  for (const ev of game.takeEvents()) {
    if (ev.type === 'collect') { toast(`+${ev.pts}  ${ev.num}`, ev.legend); haptic(ev.legend ? 'heavy' : 'light'); }
    else if (ev.type === 'legend') { toast(T.legend, true); haptic('medium'); }
    else if (ev.type === 'over') finish();
  }
  if (G.state === 'play') {
    $('hScore').textContent = G.score; const s = Math.ceil(G.left); $('hTime').textContent = s; $('hTime').classList.toggle('low', s <= 10);
    // стрелки к блокам за краем экрана
    const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
    $('arrows').innerHTML = game.markers().filter((m) => m.off).map((m) => {
      const a = Math.atan2(-m.y, m.x); const k = Math.min((cx - 26) / Math.abs(Math.cos(a) || 1e-6), (cy - 90) / Math.abs(Math.sin(a) || 1e-6));
      return `<i class="${m.legend ? 'lg' : ''}" style="left:${cx + Math.cos(a) * k}px;top:${cy + Math.sin(a) * k}px;transform:rotate(${a * 180 / Math.PI + 90}deg)"></i>`;
    }).join('');
  }
  requestAnimationFrame(hud);
}
requestAnimationFrame(hud);
window.__game = game; window.__stars = STARS.enabled;   // для автопроверок (кадры, замер fps)

login().finally(() => { $('loading').style.opacity = 0; setTimeout(() => $('loading').remove(), 400); window.__ready = true; });
