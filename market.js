// BITCOIN HUNTERS — экономика и магазин (06.12.2026, задача владельца «довести игру до монетизации»).
// Две валюты: ₿P (очки, уже были) и 🔷 Ядра — редкий ресурс: первая победа над боссом, вход дня, подписка на канал KAI,
// друзья по ссылке, пропуск сезона, магазин за Telegram Stars. Тратятся на лишние бои с Боссом дня, сундуки, билеты,
// усилители и скины. Ядра и ₿P — очки игры, не деньги.
// Stars: счёт открывает Telegram (openInvoice по ссылке из shop.json → createInvoiceLink бота), бот подтверждает
// pre_checkout_query и пишет successful_payment в data/game_purchases.jsonl (kai/gamebot.py). Игра выдаёт покупку сразу
// по статусу «paid», а бот вдобавок шлёт кнопку с подписанным кодом ?pv= — по нему покупка придёт и на другом телефоне
// (или если игра закрылась). Повтор не задваивается: me.pend — выдано по «paid», ждём код; me.buys — коды, что уже были.
// Пропуск сезона: XP сезона = ₿P, заработанные в сезоне; 10 уровней × xp; две дорожки — бесплатная и с пропуском.
// Рефералы: ссылка t.me/<бот>?startapp=ref_<id>. Друг забирает подарок через бота (бот засчитывает приглашение и даёт
// подписанный код rf), пригласивший — по «Проверить друзей» (код f — число друзей у бота).

const RU = {
  store: '🛒 Магазин', storeSub: (g) => `🔷 ${g} Ядер`, gems: 'Ядра', h: '🛒 Магазин',
  forGems: 'За Ядра', forStars: 'За Telegram Stars', how: 'Где брать Ядра',
  howList: ['первая победа над боссом — 🔷2, над Станком BRRR — 🔷10', 'вход 3-го и 7-го дня — 🔷1 и 🔷5', 'подписка на канал KAI — 🔷5',
    'друг по твоей ссылке — тебе 🔷5 + 100 ₿P, ему 🔷3 + 100 ₿P', 'пропуск сезона и уровень 2 у боссов'],
  foot: 'Ядра и ₿P — очки игры, не деньги и не токены. Покупка проходит в Telegram, оплата — Stars. Награды и airdrop — для активных игроков, по правилам сезона.',
  buy: (s) => `⭐ ${s}`, owned: '✓ есть', noGems: 'Не хватает Ядер', got: (t) => `✅ ${t}`, wait: 'Открываю счёт…',
  paidLater: 'Покупка придёт в игру — бот пришлёт кнопку «Забрать»', cancelled: 'Покупка отменена', failed: 'Не вышло — попробуй ещё раз',
  season: 'Сезон', ends: (d) => `до конца ${d} дн.`, lvl: (n, x, of) => `Уровень ${n}/10 · ${x}/${of} XP`, xpHow: 'XP сезона = ₿P, заработанные в боях, забегах и заданиях',
  free: 'Бесплатно', prem: 'Пропуск', take: 'Забрать', passOn: '🎟 Пропуск активен', passBuy: (s) => `🎟 Пропуск сезона · ⭐ ${s}`,
  restore: 'Восстановить покупки', restoreSub: 'бот пришлёт кнопку со всеми покупками',
  rew: { pts: (n) => `+${n} ₿P`, gems: (n) => `🔷${n}`, chests: (n) => `📦${n > 1 ? '×' + n : ''}`, boost: () => '⚡ усилители', skin: (n) => `👕 ${n}`, tries: (n) => `⚔ +${n} боя`, tickets: (n) => `🏃 билет${n > 1 ? ' ×' + n : ''}` },
  friendH: '🎁 Тебя позвал друг', friendT: 'Забери подарок: 🔷3 Ядра и 100 ₿P. Один тап — бот засчитает приглашение, другу тоже будет награда.',
  friendBtn: '🎁 Забрать подарок', friendGot: '🎁 Подарок от друга: 🔷3 + 100 ₿P', friendsPaid: (n) => `👥 Друзей +${n}: 🔷${n * 5} + ${n * 100} ₿P`,
  inviteH: (n) => `Друзей по ссылке: ${n}. За каждого — 🔷5 и 100 ₿P тебе, 🔷3 и 100 ₿P другу.`, check: '🔄 Проверить друзей',
  gemGot: (n, why) => `🔷 +${n} ${why}`, whyBoss: 'за нового босса', whyLvl2: 'за уровень 2', whyTg: 'за подписку',
  skinShop: 'в магазине', skinPass: 'пропуск сезона',
};
const EN = {
  store: '🛒 Shop', storeSub: (g) => `🔷 ${g} Cores`, gems: 'Cores', h: '🛒 Shop',
  forGems: 'For Cores', forStars: 'For Telegram Stars', how: 'How to get Cores',
  howList: ['first win over a boss — 🔷2, over the BRRR Printer — 🔷10', 'check-in day 3 and day 7 — 🔷1 and 🔷5', 'following the KAI channel — 🔷5',
    'a friend via your link — 🔷5 + 100 ₿P for you, 🔷3 + 100 ₿P for them', 'the season pass and boss level 2'],
  foot: 'Cores and ₿P are game points, not money and not tokens. Purchases go through Telegram and are paid in Stars. Rewards and airdrops are for active players, under the season rules.',
  buy: (s) => `⭐ ${s}`, owned: '✓ owned', noGems: 'Not enough Cores', got: (t) => `✅ ${t}`, wait: 'Opening the invoice…',
  paidLater: 'Your purchase is on the way — the bot will send a “Claim” button', cancelled: 'Purchase cancelled', failed: 'It didn’t work — try again',
  season: 'Season', ends: (d) => `${d} days left`, lvl: (n, x, of) => `Level ${n}/10 · ${x}/${of} XP`, xpHow: 'Season XP = ₿P earned in fights, runs and quests',
  free: 'Free', prem: 'Pass', take: 'Claim', passOn: '🎟 Pass active', passBuy: (s) => `🎟 Season pass · ⭐ ${s}`,
  restore: 'Restore purchases', restoreSub: 'the bot sends a button with all your purchases',
  rew: { pts: (n) => `+${n} ₿P`, gems: (n) => `🔷${n}`, chests: (n) => `📦${n > 1 ? '×' + n : ''}`, boost: () => '⚡ boosters', skin: (n) => `👕 ${n}`, tries: (n) => `⚔ +${n} fights`, tickets: (n) => `🏃 ticket${n > 1 ? ' ×' + n : ''}` },
  friendH: '🎁 A friend invited you', friendT: 'Claim your gift: 🔷3 Cores and 100 ₿P. One tap — the bot counts the invite and your friend gets a reward too.',
  friendBtn: '🎁 Claim the gift', friendGot: '🎁 Friend gift: 🔷3 + 100 ₿P', friendsPaid: (n) => `👥 +${n} friends: 🔷${n * 5} + ${n * 100} ₿P`,
  inviteH: (n) => `Friends via your link: ${n}. Each one gives you 🔷5 and 100 ₿P, and them 🔷3 and 100 ₿P.`, check: '🔄 Check friends',
  gemGot: (n, why) => `🔷 +${n} ${why}`, whyBoss: 'for a new boss', whyLvl2: 'for level 2', whyTg: 'for following',
  skinShop: 'in the shop', skinPass: 'season pass',
};

export async function loadShop() {
  try { const r = await fetch('shop.json?v=23', { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch {}
  return null;
}

// ctx: { lang, tg, uid, bot, me(), save(), award(n,why), toast(t,lg), sheet(id), $(id), show(id,on), haptic(k), sfx, skins, kaiURL, rerender() }
export function createMarket(ctx, SHOP) {
  const T = ctx.lang === 'ru' ? RU : EN, L = (o) => (ctx.lang === 'ru' ? o.ru : o.en) ?? o.en;
  const me = () => { const m = ctx.me(); if (typeof m.gems !== 'number' || !Number.isFinite(m.gems)) m.gems = 0; if (!m.mk || typeof m.mk !== 'object') m.mk = {}; return m; };
  const ok = !!SHOP;
  const E = SHOP?.earn || {}, S = SHOP?.season;
  const day = () => new Date().toISOString().slice(0, 10);
  const skin = (id) => ctx.skins.find((s) => s.id === id);

  function addGems(n, why) { if (!n) return; const m = me(); m.gems += n; m.mk.gemsIn = (m.mk.gemsIn || 0) + n; ctx.save(); if (why) ctx.toast(T.gemGot(n, why), true); ctx.rerender?.(); }
  // выдача по описанию give: { gems, pts, chests, tries, tickets, boost, skin, pass }
  function give(g) {
    const m = me(), out = [];
    if (g.gems) { m.gems += g.gems; out.push(T.rew.gems(g.gems)); }
    if (g.pts) { ctx.award(g.pts, 'shop'); out.push(T.rew.pts(g.pts)); }
    if (g.chests) { m.chests = (m.chests || 0) + g.chests; out.push(T.rew.chests(g.chests)); }
    if (g.tickets) { m.tickets = (m.tickets || 0) + g.tickets; out.push(T.rew.tickets(g.tickets)); }
    if (g.tries) { if (m.day?.date !== day()) m.day = { date: day(), fights: 0, won: 0 }; m.day.extra = (m.day.extra || 0) + g.tries; out.push(T.rew.tries(g.tries)); }
    if (g.boost) { if (!m.boost || typeof m.boost !== 'object') m.boost = {}; m.boost.sh = (m.boost.sh || 0) + 15 * g.boost; m.boost.sup = Math.min(100, (m.boost.sup || 0) + 40 * g.boost); m.bombs = (m.bombs || 0) + 2 * g.boost; out.push(T.rew.boost()); }
    if (g.skin) { const s = skin(g.skin); if (!Array.isArray(m.skins)) m.skins = ['base']; if (s && !m.skins.includes(s.id)) { m.skins.push(s.id); m.skin = s.id; } if (s) out.push(T.rew.skin(L(s))); }
    if (g.pass && S) { seas().pass = 1; out.push('🎟'); }
    return out;
  }
  const rewTxt = (g) => Object.entries(g).map(([k, v]) => (k === 'skin' ? T.rew.skin(L(skin(v) || { en: v })) : T.rew[k]?.(v) || '')).filter(Boolean).join(' ');

  // ---------- сезон ----------
  const active = () => !!S && day() >= S.from && day() <= S.to;
  function seas() { const m = me(); if (!m.ss || m.ss.id !== S?.id) m.ss = { id: S?.id, xp: 0, f: [], p: [], pass: 0 }; return m.ss; }
  const level = () => Math.min(10, Math.floor(seas().xp / S.xp));
  function onEarn(n, why) { if (!active() || !(n > 0) || why === 'shop') return; seas().xp += n; }   // зовёт award() в app.js (без save: award сохранит сам)
  const seasonReady = () => active() && (() => { const s = seas(), lv = level(); for (let i = 0; i < lv; i++) if (!s.f.includes(i) || (s.pass && !s.p.includes(i))) return true; return false; })();
  function claimSeason() {
    const s = seas(), lv = level(), got = [];
    for (let i = 0; i < lv; i++) {
      if (!s.f.includes(i)) { s.f.push(i); got.push(...give(S.free[i])); }
      if (s.pass && !s.p.includes(i)) { s.p.push(i); got.push(...give(S.prem[i])); }
    }
    ctx.save(); if (got.length) { ctx.sfx.chest?.(); ctx.haptic('ok'); ctx.toast(got.join(' · '), true); }
    open(); ctx.rerender?.();
  }

  // ---------- покупки ----------
  const items = () => SHOP?.items || [];
  const owned = (it) => (it.give.skin && me().skins?.includes(it.give.skin)) || (it.give.pass && seas().pass);
  function grant(it, how) {
    const m = me(); m.mk.paid = (m.mk.paid || 0) + 1;
    if (how === 'client') { m.pend = m.pend && typeof m.pend === 'object' ? m.pend : {}; m.pend[it.id] = (m.pend[it.id] || 0) + 1; }
    const out = give(it.give); ctx.save(); ctx.sfx.chest?.(); ctx.haptic('ok'); ctx.toast(T.got(`${L(it)} · ${out.join(' ')}`), true); ctx.rerender?.();
    if (!document.getElementById('store')?.classList.contains('hidden')) open();
  }
  // код от бота: bl = [[item, c], …] — c (короткий id платежа) не даёт выдать покупку дважды
  function applyBuys(bl) {
    const m = me(); if (!Array.isArray(m.buys)) m.buys = []; m.pend = m.pend && typeof m.pend === 'object' ? m.pend : {};
    let n = 0;
    for (const [id, c] of bl || []) {
      if (!c || m.buys.includes(c)) continue; m.buys.push(c);
      const it = items().find((x) => x.id === id); if (!it) continue;
      if (m.pend[id] > 0) { m.pend[id]--; continue; }   // уже выдали по «paid» в этом телефоне
      give(it.give); n++;
    }
    if (m.buys.length > 300) m.buys = m.buys.slice(-300);
    ctx.save(); if (n) { ctx.sfx.chest?.(); ctx.toast(T.got(`${n} × 🛒`), true); } ctx.rerender?.(); return n;
  }
  function viaBot(arg) {
    const u = `https://t.me/${ctx.bot}?start=${arg}`;
    if (ctx.tg?.openTelegramLink) ctx.tg.openTelegramLink(u); else window.open(u, '_blank');
  }
  function buyStars(it) {
    const link = SHOP.invoice?.[it.id];
    ctx.haptic('light');
    if (!ctx.tg?.openInvoice || !link) {
      if (new URLSearchParams(location.search).get('shoptest') === '1') return grant(it, 'test');   // проверка без Telegram
      return viaBot('buy_' + it.id);   // нет ссылки счёта — счёт пришлёт бот в чат
    }
    try {
      ctx.tg.openInvoice(link, (st) => {
        if (st === 'paid') grant(it, 'client');
        else if (st === 'pending') ctx.toast(T.paidLater, true);
        else if (st === 'failed') ctx.toast(T.failed, true);
      });
    } catch { viaBot('buy_' + it.id); }
  }
  function buyGems(it) {
    const m = me(); if (m.gems < it.gems) { ctx.haptic('heavy'); return ctx.toast(T.noGems, true); }
    m.gems -= it.gems; m.mk.gemsOut = (m.mk.gemsOut || 0) + it.gems;
    const out = give(it.give); ctx.save(); ctx.sfx.chest?.(); ctx.haptic('ok'); ctx.toast(T.got(`${L(it)} · ${out.join(' ')}`), true); open(); ctx.rerender?.();
  }

  // ---------- рефералы ----------
  function refArrive(by) {   // игра открыта по ссылке друга (start_param ref_<id>)
    const m = me(); if (!by || String(by) === String(ctx.uid) || m.refBy) return false;
    m.refBy = String(by); ctx.save();
    const $ = ctx.$; $('mkFrH').textContent = T.friendH; $('mkFrT').textContent = T.friendT; $('mkFrB').textContent = T.friendBtn;
    $('mkFrB').onclick = () => { ctx.show('mkFriend', false); viaBot('r' + by); };
    ctx.sheet('mkFriend'); return true;
  }
  // подписанный код бота (проверен в app.js): rf — подарок другу; f — сколько друзей у пригласившего; tg — подписка
  function onCode(d) {
    const m = me(), msg = [];
    if (d.rf && !m.mk.refGift && String(d.rf) !== String(ctx.uid)) { m.mk.refGift = String(d.rf); m.gems += E.refFriend || 3; ctx.award(E.refFriendPts || 100, 'ref'); msg.push(T.friendGot); }
    if (typeof d.f === 'number') {
      const was = m.mk.refPaid || 0, now = Math.min(d.f, E.refMax || 50);
      if (now > was) { const n = now - was; m.mk.refPaid = now; m.gems += n * (E.refInviter || 5); ctx.award(n * (E.refInviterPts || 100), 'ref'); msg.push(T.friendsPaid(n)); }
    }
    if (d.tg && !m.mk.tgGems) { m.mk.tgGems = 1; m.gems += E.tg || 5; msg.push(T.gemGot(E.tg || 5, T.whyTg)); }
    ctx.save(); return msg;
  }
  // за бой (зовёт afterFight в app.js): первая победа над боссом, BRRR, уровень 2
  function fightGems(boss, first, lvl2) {
    let n = 0;
    if (first) n += boss === 'brrr' ? (E.brrrFirst || 10) : (E.bossFirst || 2);
    if (lvl2) n += E.lvl2 || 2;
    if (n) { me().gems += n; me().mk.gemsIn = (me().mk.gemsIn || 0) + n; }
    return n;
  }

  // ---------- экран магазина ----------
  function open() {
    if (!ok) return;
    const $ = ctx.$, m = me();
    $('mkH').textContent = T.h; $('mkBal').innerHTML = `<b>🔷 ${m.gems}</b><span>${T.gems}</span>`;
    let h = '';
    if (S && active()) {
      const s = seas(), lv = level(), left = Math.max(0, Math.ceil((Date.parse(S.to + 'T23:59:59Z') - Date.now()) / 864e5)), x = s.xp - lv * S.xp;
      const passIt = items().find((i) => i.give.pass);
      h += `<div class="mkSeason"><div class="mkSH"><b>${L(S)}</b><span>${T.ends(left)}</span></div>`
        + `<div class="mkBar"><i style="width:${lv >= 10 ? 100 : Math.round(x / S.xp * 100)}%"></i></div><p class="mkLv">${lv >= 10 ? T.lvl(10, S.xp, S.xp) : T.lvl(lv, x, S.xp)}</p>`
        + `<div class="mkTrack">${S.free.map((f, i) => { const open_ = i < lv;
          return `<div class="mkCell ${open_ ? 'open' : ''}"><em>${i + 1}</em><span class="${s.f.includes(i) ? 'got' : ''}">${rewTxt(f)}</span><span class="pr ${s.pass ? '' : 'lock'} ${s.p.includes(i) ? 'got' : ''}">${rewTxt(S.prem[i])}</span></div>`; }).join('')}</div>`
        + `<div class="mkRow2"><span class="mkTag">${T.free}</span><span class="mkTag pr">${T.prem}</span></div>`
        + (seasonReady() ? `<button class="btn main" id="mkClaim">${T.take}</button>` : '')
        + (s.pass ? `<p class="mkOn">${T.passOn}</p>` : passIt ? `<button class="btn alt mkPass" data-buy="${passIt.id}">${T.passBuy(passIt.stars)}</button>` : '')
        + `<p class="sub">${T.xpHow}</p></div>`;
    }
    const row = (it, price, act, dis, own = false) => `<div class="mkIt ${dis ? 'dis' : ''}"><i class="mkI">${it.give.skin ? `<img src="${ctx.kaiURL({ size: 96, skin: skin(it.give.skin)?.col || null })}" alt="">` : it.icon}</i>`
      + `<div class="mkT"><b>${L(it)}</b>${it.dru ? `<span>${ctx.lang === 'ru' ? it.dru : it.den}</span>` : ''}</div><button class="btn mini ${own ? 'done' : dis ? 'alt' : 'main'}" ${act} ${dis ? 'disabled' : ''}>${price}</button></div>`;
    h += `<div class="rsec"><h3>${T.forGems}</h3>`
      + (SHOP.spend || []).map((it) => row(it, `🔷 ${it.gems}`, `data-gem="${it.id}"`, m.gems < it.gems)).join('')
      + items().filter((it) => it.gems).map((it) => row(it, owned(it) ? T.owned : `🔷 ${it.gems}`, `data-gem="${it.id}"`, owned(it) || m.gems < it.gems, owned(it))).join('') + '</div>';
    h += `<div class="rsec"><h3>${T.forStars}</h3>`
      + items().filter((it) => !it.give.pass).map((it) => row(it, owned(it) ? T.owned : T.buy(it.stars), `data-buy="${it.id}"`, owned(it), owned(it))).join('') + '</div>';
    h += `<div class="rsec"><h3>${T.how}</h3><ul class="mkHow">${T.howList.map((x) => `<li>${x}</li>`).join('')}</ul></div>`
      + `<button class="btn ghost" id="mkRestore">${T.restore} · ${T.restoreSub}</button><p class="sub mkFoot">${T.foot}</p>`;
    $('mkBody').innerHTML = h;
    $('mkBody').querySelectorAll('[data-buy]').forEach((b) => { b.onclick = () => { const it = items().find((x) => x.id === b.dataset.buy); if (it && !owned(it)) buyStars(it); }; });
    $('mkBody').querySelectorAll('[data-gem]').forEach((b) => { b.onclick = () => { const it = [...(SHOP.spend || []), ...items()].find((x) => x.id === b.dataset.gem); if (it && !owned(it)) buyGems(it); }; });
    const c = $('mkClaim'); if (c) c.onclick = claimSeason;
    $('mkRestore').onclick = () => viaBot('buys');
  }
  function openStore() { if (!ok) return; ctx.sheet('store'); open(); }

  return { ok, T, gems: () => me().gems, addGems, onEarn, openStore, refresh: () => { if (!document.getElementById('store')?.classList.contains('hidden')) open(); },
    applyBuys, onCode, refArrive, fightGems, seasonReady, invite: (f) => T.inviteH(f), checkFriends: () => viaBot('qchk'), give };
}
