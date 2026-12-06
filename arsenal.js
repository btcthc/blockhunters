// BITCOIN HUNTERS — Витрина «Неон-города» (06.12.2026, владелец: «добавь больше интересных покупок»).
// Только игровая валюта: ₿P и редкие токены (Trac, TAP, Gator, Ordinals). Реальные деньги, Stars и крипта — не здесь
// (Ядра и Stars — в market.js, вкладка «Ядра и Stars»).
// Каждая покупка видна: скины, удары, дроны, супер-удары и арены — в бою (fighters.js, opt.cos); дроны, супер и
// усилители меняют бой (battle.js: dmgAdd, regen, dbl, extraTurn, superK2); титул, рамка и дрон — в меню.
// Баланс: первая победа над боссом ≈ 150–250 ₿P → первая покупка (титул, щит, лишний ход) после 1–2 боёв; скины и дроны —
// 450–1200 ₿P + 2–3 токена (5–10 боёв); легендарный супер — 1500 ₿P + по 2 каждого токена. Витрина дня: 3 вещи −30%.
// Сохранение: me.ar = { own: [id…], eq: { fx, drone, sup, arena, title, frame }, next: { dbl, turn } }; скины — в me.skins/me.skin.

const R = { c: { ru: 'обычный', en: 'common', col: '#9fb4c8' }, r: { ru: 'редкий', en: 'rare', col: '#00f0ff' },
  e: { ru: 'эпический', en: 'epic', col: '#ff2bd6' }, l: { ru: 'легендарный', en: 'legendary', col: '#ffd34d' } };

// cat: skin | fx | drone | sup | arena | boost | chest | title | frame. p — ₿P, t — токены {trac,tap,gator,ord}
export const ITEMS = [
  // усилители на один бой
  { id: 'b_shield', cat: 'boost', r: 'c', p: 120, icon: '🛡', ru: 'Щит +20', en: 'Shield +20', dru: 'бой начинается со щитом 20', den: 'start the fight with a 20 shield' },
  { id: 'b_turn', cat: 'boost', r: 'c', p: 150, icon: '⏳', ru: 'Лишний ход', en: 'Extra turn', dru: 'босс ударит на 2 хода позже', den: 'the boss strikes 2 moves later' },
  { id: 'b_dbl', cat: 'boost', r: 'c', p: 180, icon: '✖2', ru: 'Двойной урон', en: 'Double damage', dru: 'первые 3 удара — урон ×2', den: 'first 3 hits deal ×2' },
  { id: 'b_bombs', cat: 'boost', r: 'r', p: 200, icon: '💣', ru: '₿-бомбы ×3', en: '₿ bombs ×3', dru: 'особые шарики на поле: взрыв 3×3', den: 'special orbs on the board: 3×3 blast' },
  { id: 'b_sup', cat: 'boost', r: 'r', p: 220, icon: '⚡', ru: 'Заряд супера 50%', en: 'Super charge 50%', dru: 'супер-удар заряжен наполовину', den: 'super starts half charged' },
  // сундуки
  { id: 'c_chest', cat: 'chest', r: 'r', p: 250, icon: '📦', ru: 'Сундук', en: 'Chest', dru: '₿P, редкие токены, усилитель или скин', den: '₿P, rare tokens, a booster or a skin' },
  { id: 'c_legend', cat: 'chest', r: 'l', p: 700, t: { trac: 1, tap: 1, gator: 1, ord: 1 }, icon: '🧰', ru: 'Легендарный сундук', en: 'Legendary chest', dru: '4 сундука разом', den: '4 chests at once' },
  // скины KAI — свой вид в бою
  { id: 'miner', cat: 'skin', r: 'r', p: 450, t: { gator: 2 }, col: '#FFB02E', ru: 'Майнер', en: 'Miner', dru: 'в бою: налобный фонарь и золотые искры', den: 'in battle: a headlamp and gold sparks' },
  { id: 'ninja', cat: 'skin', r: 'e', p: 900, t: { tap: 3 }, col: '#B0123C', ru: 'Киберниндзя', en: 'Cyber ninja', dru: 'в бою: красные росчерки клинка и тени', den: 'in battle: red blade slashes and shadows' },
  { id: 'whaler', cat: 'skin', r: 'e', p: 1200, t: { trac: 3 }, col: '#1FA8FF', ru: 'Кит-охотник', en: 'Whale hunter', dru: 'в бою: волна брызг на каждом ударе', den: 'in battle: a splash wave on every hit' },
  // эффекты ударов
  { id: 'fx_bolt', cat: 'fx', r: 'r', p: 350, t: { ord: 1 }, icon: '⚡', ru: 'Молнии', en: 'Lightning', dru: 'удары бьют молнией', den: 'hits strike with lightning' },
  { id: 'fx_glitch', cat: 'fx', r: 'e', p: 500, t: { tap: 2 }, icon: '📺', ru: 'Глитч', en: 'Glitch', dru: 'босс рвётся на цветные полосы', den: 'the boss tears into colour bars' },
  { id: 'fx_fire', cat: 'fx', r: 'e', p: 600, t: { ord: 2 }, icon: '🔥', ru: 'Огненный ₿', en: 'Fire ₿', dru: 'горящий знак ₿ на попадании', den: 'a burning ₿ on every hit' },
  // дроны-помощники
  { id: 'dr_medic', cat: 'drone', r: 'e', p: 700, t: { trac: 2 }, icon: '💚', ru: 'Дрон-медик', en: 'Medic drone', dru: '+3 HP после каждого удара босса', den: '+3 HP after every boss strike' },
  { id: 'dr_hash', cat: 'drone', r: 'e', p: 800, t: { gator: 2 }, icon: '🛸', ru: 'Дрон-хешер', en: 'Hasher drone', dru: 'лазер: +2 урона к каждому сбору', den: 'laser: +2 damage to every match' },
  // супер-удары
  { id: 'sp_storm', cat: 'sup', r: 'e', p: 1000, t: { ord: 3 }, icon: '🧱', ru: 'Шторм блоков', en: 'Block storm', dru: 'супер: на босса падают блоки, урон +10%', den: 'super: blocks rain on the boss, +10% damage' },
  { id: 'sp_orbit', cat: 'sup', r: 'l', p: 1500, t: { trac: 2, tap: 2, gator: 2, ord: 2 }, icon: '🛰', ru: 'Орбитальный ₿-луч', en: 'Orbital ₿ beam', dru: 'супер: луч с орбиты, урон +20%', den: 'super: a beam from orbit, +20% damage' },
  // оформление арены
  { id: 'ar_gold', cat: 'arena', r: 'r', p: 400, icon: '🌇', ru: 'Золотой город', en: 'Golden city', dru: 'арена в золоте, ₿-вывески', den: 'a golden arena with ₿ signs' },
  { id: 'ar_sakura', cat: 'arena', r: 'r', p: 550, t: { trac: 1 }, icon: '🌸', ru: 'Сакура-неон', en: 'Sakura neon', dru: 'розовый город и лепестки', den: 'a pink city and petals' },
  { id: 'ar_matrix', cat: 'arena', r: 'e', p: 800, t: { tap: 2 }, icon: '🟩', ru: 'Матрица', en: 'Matrix', dru: 'зелёный код льётся с неба', den: 'green code rains from the sky' },
  // профиль: титулы и рамки (меню)
  { id: 't_hodl', cat: 'title', r: 'c', p: 100, icon: '🏷', ru: '// HODL-ВОИН', en: '// HODL WARRIOR', dru: 'титул в меню', den: 'title in the menu' },
  { id: 't_whale', cat: 'title', r: 'r', p: 300, icon: '🏷', ru: '// ОХОТНИК НА КИТОВ', en: '// WHALE HUNTER', dru: 'титул в меню', den: 'title in the menu' },
  { id: 't_satoshi', cat: 'title', r: 'l', p: 1000, t: { trac: 1, tap: 1, gator: 1, ord: 1 }, icon: '🏷', ru: '// УЧЕНИК САТОШИ', en: '// SATOSHI’S APPRENTICE', dru: 'титул в меню', den: 'title in the menu' },
  { id: 'f_neon', cat: 'frame', r: 'c', p: 200, icon: '🔷', ru: 'Рамка «Неон»', en: '“Neon” frame', dru: 'неоновое кольцо вокруг KAI в меню', den: 'a neon ring around KAI in the menu' },
  { id: 'f_gold', cat: 'frame', r: 'r', p: 600, t: { gator: 1 }, icon: '🟨', ru: 'Рамка «Золото»', en: '“Gold” frame', dru: 'золотой пьедестал и сияние', den: 'a golden pedestal and glow' },
  { id: 'f_glitch', cat: 'frame', r: 'e', p: 900, t: { ord: 2 }, icon: '🟪', ru: 'Рамка «Глитч»', en: '“Glitch” frame', dru: 'KAI мерцает цветными сдвигами', den: 'KAI flickers with colour shifts' },
];
const SLOT = { fx: 'fx', drone: 'drone', sup: 'sup', arena: 'arena', title: 'title', frame: 'frame' };
const CONS = new Set(['boost', 'chest']);
const CATS = ['skin', 'fx', 'drone', 'sup', 'arena', 'boost', 'chest', 'title', 'frame'];

const RU = { tab: '🛒 Витрина', tab2: '🔷 Ядра и Stars', h: '🛒 Магазин', day: '🔥 Витрина дня · −30%', dayEnd: 'обновится в полночь',
  cat: { skin: '👕 Скины KAI', fx: '💥 Эффекты ударов', drone: '🛸 Дроны-помощники', sup: '🌠 Супер-удары', arena: '🌃 Оформление арены', boost: '⚡ Усилители на бой', chest: '📦 Сундуки', title: '🏷 Титулы', frame: '🖼 Рамки' },
  buy: 'Купить', eq: 'Надеть', on: '✓ Надето', off: 'Снять', got: (n) => `✅ ${n}`, no: 'Не хватает', foot: '₿P и токены — очки игры, не деньги. Копи за победы, звёзды, задания и забеги.',
  next: (t) => `Готово к следующему бою: ${t}`, worn: (n) => `Надето: ${n}`, pts: '₿P' };
const EN = { tab: '🛒 Showcase', tab2: '🔷 Cores & Stars', h: '🛒 Shop', day: '🔥 Deal of the day · −30%', dayEnd: 'refreshes at midnight',
  cat: { skin: '👕 KAI skins', fx: '💥 Hit effects', drone: '🛸 Helper drones', sup: '🌠 Super moves', arena: '🌃 Arena themes', boost: '⚡ Fight boosters', chest: '📦 Chests', title: '🏷 Titles', frame: '🖼 Frames' },
  buy: 'Buy', eq: 'Equip', on: '✓ Equipped', off: 'Remove', got: (n) => `✅ ${n}`, no: 'Not enough', foot: '₿P and tokens are game points, not money. Earn them with wins, stars, quests and runs.',
  next: (t) => `Ready for the next fight: ${t}`, worn: (n) => `Equipped: ${n}`, pts: '₿P' };

// ctx: { lang, me(), save(), toast(t,lg), sheet(id), $, show, haptic(k), sfx, rare (BRAND.rare), rareIcon(r,s), kaiURL, skins (SKINS), fmt, rerender(), market() }
export function createArsenal(ctx) {
  const T = ctx.lang === 'ru' ? RU : EN, L = (o) => (ctx.lang === 'ru' ? o.ru : o.en) ?? o.en;
  const me = () => { const m = ctx.me(); if (!m.ar || typeof m.ar !== 'object') m.ar = {}; const a = m.ar;
    if (!Array.isArray(a.own)) a.own = []; if (!a.eq || typeof a.eq !== 'object') a.eq = {}; if (!a.next || typeof a.next !== 'object') a.next = {};
    if (!Array.isArray(m.skins)) m.skins = ['base']; if (!m.rare || typeof m.rare !== 'object') m.rare = {}; if (!m.boost || typeof m.boost !== 'object') m.boost = {}; return m; };
  const byId = (id) => ITEMS.find((i) => i.id === id);
  const owned = (it) => (it.cat === 'skin' ? me().skins.includes(it.id) : me().ar.own.includes(it.id));
  const worn = (it) => (it.cat === 'skin' ? me().skin === it.id : me().ar.eq[SLOT[it.cat]] === it.id);
  // витрина дня: 3 вещи (не купленные, не усилители), по дате — у всех одна и та же; скидка 30% на ₿P
  const today = () => new Date().toISOString().slice(0, 10);
  function deals() {
    let h = 0; for (const ch of today()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = ITEMS.filter((i) => !CONS.has(i.cat) && !owned(i)), out = [];
    while (pool.length && out.length < 3) { h = (h * 1103515245 + 12345) >>> 0; out.push(pool.splice(h % pool.length, 1)[0].id); }
    return out;
  }
  const price = (it) => (deals().includes(it.id) ? Math.round(it.p * .7 / 10) * 10 : it.p);
  const can = (it) => { const m = me(); if ((m.pts || 0) < price(it)) return false; for (const [k, v] of Object.entries(it.t || {})) if ((m.rare[k] || 0) < v) return false; return true; };
  const rareBy = (id) => ctx.rare.find((r) => r.id === id);
  const cost = (it) => { const m = me(), dl = deals().includes(it.id);
    return `<span class="arCost">${dl ? `<s>${ctx.fmt(it.p)}</s>` : ''}<em class="${(m.pts || 0) >= price(it) ? '' : 'no'}">${ctx.fmt(price(it))} ₿P</em>`
      + Object.entries(it.t || {}).map(([k, v]) => `<em class="tk ${(m.rare[k] || 0) >= v ? '' : 'no'}">${ctx.rareIcon(rareBy(k), 32)}${v}</em>`).join('') + '</span>'; };
  function pic(it) {
    if (it.cat === 'skin') return `<img src="${ctx.kaiURL({ size: 128, skin: it.col })}" alt="">`;
    return `<b class="arIco ar-${it.cat}">${it.icon}</b>`;
  }
  function card(it, big = false) {
    const own = owned(it), cons = CONS.has(it.cat), on = own && worn(it), r = R[it.r];
    const btn = !cons && own ? (on ? (it.cat === 'skin' ? `<button class="btn mini done" disabled>${T.on}</button>` : `<button class="btn mini done" data-off="${it.id}">${T.on}</button>`) : `<button class="btn mini alt" data-eq="${it.id}">${T.eq}</button>`)
      : `<button class="btn mini ${can(it) ? 'main' : 'alt'}" data-buy="${it.id}" ${can(it) ? '' : 'disabled'}>${can(it) ? T.buy : T.no}</button>`;
    return `<div class="arIt r-${it.r} ${big ? 'big' : ''} ${on ? 'on' : ''}" style="--rc:${r.col}"><i class="arPic">${pic(it)}</i><u>${L(r)}</u>`
      + `<b class="arN">${L(it)}</b><span class="arD">${ctx.lang === 'ru' ? it.dru : it.den}</span>${!cons && own ? '' : cost(it)}${btn}</div>`;
  }
  function render() {
    const m = me(), $ = ctx.$;
    const bal = `<b>${ctx.fmt(m.pts || 0)} ₿P</b><span class="arToks">${ctx.rare.map((r) => `<em>${ctx.rareIcon(r, 32)}${m.rare[r.id] || 0}</em>`).join('')}</span>`;
    $('mkBal').innerHTML = bal; $('mkH').textContent = T.h;
    const nx = [m.boost.sh && `🛡${m.boost.sh}`, m.boost.sup && `⚡${m.boost.sup}%`, m.ar.next.dbl && '✖2', m.ar.next.turn && '⏳', m.bombs && `💣${m.bombs}`].filter(Boolean);
    let h = `<div class="arDay"><div class="arDayH"><b>${T.day}</b><span>${T.dayEnd}</span></div><div class="arRow">${deals().map((id) => card(byId(id), true)).join('')}</div></div>`;
    if (nx.length) h += `<p class="arNext">${T.next(nx.join(' · '))}</p>`;
    for (const c of CATS) h += `<div class="rsec"><h3>${T.cat[c]}</h3><div class="arGrid">${ITEMS.filter((i) => i.cat === c).map((i) => card(i)).join('')}</div></div>`;
    h += `<p class="sub mkFoot">${T.foot}</p>`;
    $('arBody').innerHTML = h;
    $('arBody').querySelectorAll('[data-buy]').forEach((b) => { b.onclick = () => buy(byId(b.dataset.buy)); });
    $('arBody').querySelectorAll('[data-eq]').forEach((b) => { b.onclick = () => equip(byId(b.dataset.eq)); });
    $('arBody').querySelectorAll('[data-off]').forEach((b) => { b.onclick = () => { const it = byId(b.dataset.off); delete me().ar.eq[SLOT[it.cat]]; ctx.save(); render(); ctx.rerender?.(); }; });
  }
  function buy(it) {
    if (!it || (!CONS.has(it.cat) && owned(it))) return;
    if (!can(it)) { ctx.toast(T.no); ctx.sfx?.bad?.(); return; }
    const m = me(); m.pts -= price(it); for (const [k, v] of Object.entries(it.t || {})) m.rare[k] -= v;
    if (it.cat === 'skin') { m.skins.push(it.id); m.skin = it.id; }
    else if (it.cat === 'boost') {
      if (it.id === 'b_shield') m.boost.sh = Math.min(40, (m.boost.sh || 0) + 20);
      else if (it.id === 'b_sup') m.boost.sup = Math.min(100, (m.boost.sup || 0) + 50);
      else if (it.id === 'b_bombs') m.bombs = (m.bombs || 0) + 3;
      else if (it.id === 'b_dbl') m.ar.next.dbl = (m.ar.next.dbl || 0) + 3;
      else if (it.id === 'b_turn') m.ar.next.turn = Math.min(4, (m.ar.next.turn || 0) + 2);
    } else if (it.cat === 'chest') m.chests = (m.chests || 0) + (it.id === 'c_legend' ? 4 : 1);
    else { m.ar.own.push(it.id); m.ar.eq[SLOT[it.cat]] = it.id; }
    ctx.save(); ctx.sfx?.chest?.(); ctx.haptic?.('ok'); ctx.toast(T.got(L(it)), true); render(); ctx.rerender?.();
  }
  function equip(it) { if (!it || !owned(it)) return; const m = me(); if (it.cat === 'skin') m.skin = it.id; else m.ar.eq[SLOT[it.cat]] = it.id; ctx.save(); ctx.toast(T.worn(L(it))); render(); ctx.rerender?.(); }
  // экран магазина: вкладки «Витрина» (здесь) и «Ядра и Stars» (market.js)
  function open(tab = 'ar') {
    const $ = ctx.$, mk = ctx.market?.();
    ctx.sheet('store');
    $('stTabs').innerHTML = `<button class="${tab === 'ar' ? 'on' : ''}" data-tab="ar">${T.tab}</button>` + (mk?.ok ? `<button class="${tab === 'mk' ? 'on' : ''}" data-tab="mk">${T.tab2}</button>` : '');
    $('stTabs').querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => open(b.dataset.tab); });
    ctx.show('arBody', tab === 'ar'); ctx.show('mkBody', tab === 'mk');
    if (tab === 'mk' && mk?.ok) mk.openStore(); else render();
    $('arBody').parentElement.scrollTop = 0;
  }
  // что надето — для боя и меню
  function cos() { const m = me(), e = m.ar.eq; return { skin: m.skin, fx: e.fx || null, drone: e.drone || null, sup: e.sup || null, arena: e.arena || null }; }
  function battleOpt() {   // и сразу тратит разовые усилители (как me.boost в app.js)
    const m = me(), e = m.ar.eq, n = m.ar.next, o = {};
    if (e.drone === 'dr_hash') o.dmgAdd = 2; if (e.drone === 'dr_medic') o.regen = 3;
    if (e.sup === 'sp_orbit') o.superK2 = 1.2; else if (e.sup === 'sp_storm') o.superK2 = 1.1;
    if (n.dbl) o.dbl = n.dbl; if (n.turn) o.extraTurn = n.turn; m.ar.next = {};
    return o;
  }
  const title = () => { const it = byId(me().ar.eq.title); return it ? L(it) : null; };
  const frame = () => (me().ar.eq.frame || '').replace('f_', '') || null;
  const drone = () => me().ar.eq.drone || null;
  const affordable = () => ITEMS.some((i) => (CONS.has(i.cat) ? false : !owned(i)) && can(i));
  return { open, render, cos, battleOpt, title, frame, drone, affordable, T, ITEMS };
}
