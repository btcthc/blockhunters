// BITCOIN HUNTERS — сюжет «Империя Печатного Станка» (05.12, владелец одобрил game/СЮЖЕТ.md; полный сценарий — там же).
// Всё сюжетное в одном файле: сценарий RU/EN, плеер комикса (кадры с движением, тряска, текст по буквам, звук),
// вставки до/после боссов, RUST, финал и секретная концовка, карта островов (серые → неон), купюры Станка в финальном бою.
// Лёгкий для слабых телефонов: только DOM + CSS transform/opacity, карта — 2D-холст, рисуется один раз (анимация — 1,4 с после победы).
// Арт кадров — media/story/*.webp (game/tools/story_art.py, FLUX через kai/heavy), KAI — та же кукла, что в бою (kaiPortrait.js).
import { BRAND, bossArt } from './brand.js';
import { kaiURL } from './kaiPortrait.js';

const IMG = (n) => `media/story/${n}.webp`;
const RUST = 'media/story/rust.webp';
// 9 генералов Станка × 2,1 млн блоков + 2,1 млн за Станком = 21 млн
const PER = 2.1;

// ---------------------------------------------------------------- сценарий ----------------------------------------------------------------
// кадр: bg — картинка, grey — серый мир (color — на кадре становится неоновым), pan — движение камеры (up/down/zoom/left/right),
// shake — тряска, big — звуковое слово, cap — подпись рассказчика, say — реплики [кто, текст], sp — фигуры в кадре, snd — звук, btn — кнопки
const TX = {
  ru: {
    skip: 'Пропустить ›', tap: 'тап — дальше', go: '⚔ В БОЙ', issue: '#1 · ИМПЕРИЯ СТАНКА',
    open: '🔓 Открыть последний блок', later: 'Потом',
    freed: 'ОСТРОВ СВОБОДЕН!', found: (n) => `₿ найдено: ${fmtM(n)} из 21 млн блоков`,
    mapT: (n, t) => `Империя Станка · освобождено ${n} из ${t}`, mapS: (n) => `₿ ${fmtM(n)} из 21 млн блоков · тапни остров`,
    general: (i, t, n) => `Остров ${i} из ${t} · генерал Станка: ${n}`, finalCap: 'Башня Станка · последний бой',
    menuT: '📖 Сюжет', menuP: 'Смотри снова любую главу. Новые открываются по мере охоты.',
    prolog: '▶ Пролог · «Империя Станка»', finale: '▶ Финал · «Станок остановлен»', secret: '▶ Секрет · «Первый блок»',
    lockedFinal: '🔒 Финал — после победы над Станком BRRR', chapter: (n) => `▶ Остров «${n}»`,
    rustHelp: 'Хватит печатать! KAI, я с тобой!', bill: 'Сбивай купюры — тапай!', heal: (n) => `+${n} Станку`,
    names: { kai: 'KAI', rust: 'RUST', hunter: 'Охотник', brrr: 'СТАНОК' },
  },
  en: {
    skip: 'Skip ›', tap: 'tap — next', go: '⚔ FIGHT', issue: '#1 · EMPIRE OF THE PRINTER',
    open: '🔓 Open the last block', later: 'Later',
    freed: 'ISLAND FREED!', found: (n) => `₿ found: ${fmtM(n, 'en')} of 21M blocks`,
    mapT: (n, t) => `Printer Empire · freed ${n} of ${t}`, mapS: (n) => `₿ ${fmtM(n, 'en')} of 21M blocks · tap an island`,
    general: (i, t, n) => `Island ${i} of ${t} · Printer general: ${n}`, finalCap: 'Printer Tower · the last fight',
    menuT: '📖 Story', menuP: 'Rewatch any chapter. New ones unlock as you hunt.',
    prolog: '▶ Prologue · “Printer Empire”', finale: '▶ Finale · “Printer stopped”', secret: '▶ Secret · “The first block”',
    lockedFinal: '🔒 Finale — after you beat the BRRR Printer', chapter: (n) => `▶ Island “${n}”`,
    rustHelp: 'Stop printing! KAI, I’m with you!', bill: 'Knock the bills down — tap!', heal: (n) => `+${n} to the Printer`,
    names: { kai: 'KAI', rust: 'RUST', hunter: 'Hunter', brrr: 'PRINTER' },
  },
};
function fmtM(n, lang = 'ru') { const s = (Math.round(n * 10) / 10).toString(); return lang === 'ru' ? `${s.replace('.', ',')} млн` : `${s}M`; }

const INTRO = [
  { bg: 'st-1-city', pan: 'down', shake: 1, snd: 'boom', big: { ru: 'BRRRRR!', en: 'BRRRRR!' },
    cap: { ru: 'Мир захватила Империя Станка. Великий Печатный Станок печатает деньги днём и ночью.', en: 'The Printer Empire rules the world. The Great Money Printer prints cash day and night.' },
    cap2: { ru: 'Цены растут. Город посерел.', en: 'Prices climb. The city turned grey.' } },
  { bg: 'st-2-satoshi', pan: 'zoom', snd: 'special',
    cap: { ru: 'Перед тем как исчезнуть, Сатоши спрятал по миру 21 миллион блоков.', en: 'Before he vanished, Satoshi hid 21 million blocks across the world.' },
    cap2: { ru: 'Их нельзя напечатать. Их можно только найти.', en: 'They can’t be printed. They can only be found.' } },
  { bg: 'st-3-islands', pan: 'up', snd: 'bossWarn', gens: 1,
    cap: { ru: 'Станок разослал генералов. Каждый захватил остров и сторожит блоки.', en: 'The Printer sent its generals. Each one seized an island to guard the blocks.' } },
  { bg: 'st-4-hunter', pan: 'left', snd: 'go', sp: [{ k: 'kai', pose: 'idle', side: 'l', anim: 'in-l' }],
    cap: { ru: 'Ты — Охотник за блоками.', en: 'You are a Block Hunter.' },
    say: [['kai', { ru: 'Я KAI, твой напарник. Ты ищешь блоки — я дерусь.', en: 'I’m KAI, your partner. You find the blocks — I fight.' }]] },
  { bg: 'st-1-city', grey: 1, pan: 'right', snd: 'whoosh', sp: [{ k: 'rust', side: 'r', anim: 'in-r' }, { k: 'kai', pose: 'block', side: 'l', anim: 'in-l', small: 1 }],
    cap: { ru: 'Но за блоками охотятся не только люди.', en: 'But people aren’t the only ones hunting.' },
    say: [['rust', { ru: 'Я RUST. Станок платит за блоки втрое. Не путайся под ногами, железка.', en: 'I’m RUST. The Printer pays triple for blocks. Stay out of my way, tin can.' }],
          ['kai', { ru: 'Посмотрим, кто найдёт первым.', en: 'We’ll see who finds them first.' }]] },
  { bg: 'st-isl', grey: 1, color: 1, pan: 'zoom', snd: 'win', sp: [{ k: 'kai', pose: 'win', side: 'c', anim: 'drop' }], big: { ru: 'ОХОТА НАЧАЛАСЬ', en: 'THE HUNT BEGINS' },
    cap: { ru: 'Освободи острова. Победи генералов. Доберись до Станка.', en: 'Free the islands. Beat the generals. Reach the Printer.' }, last: 1 },
];

// реплики генералов: до боя [босс, KAI], после победы [босс, KAI]
const LINES = {
  bear:   { pre: [{ ru: 'Станок поставил меня сторожить остров. Зима будет долгой, охотник.', en: 'The Printer set me to guard this island. Winter will be long, hunter.' }, { ru: 'Медведи зимой спят. Помогу уснуть.', en: 'Bears sleep in winter. Let me help.' }],
            post: [{ ru: 'Р-р… уже весна?', en: 'Grr… is it spring already?' }, { ru: 'Зима кончилась. Остров снова светится.', en: 'Winter’s over. The island glows again.' }] },
  whale:  { pre: [{ ru: 'Блоки? Проглочу все одним глотком.', en: 'Blocks? I’ll swallow them in one gulp.' }, { ru: 'Подавишься, Кит. Их 21 миллион.', en: 'You’ll choke, Whale. There are 21 million.' }],
            post: [{ ru: 'Буль… меня выбросило на берег…', en: 'Blub… I’m beached…' }, { ru: 'Блоки возвращаются к людям.', en: 'The blocks go back to the people.' }] },
  rug:    { pre: [{ ru: 'Остров? Какой остров? Дёрну ковёр — и нет острова.', en: 'Island? What island? One pull of the rug and it’s gone.' }, { ru: 'Мы стоим на блоках. Их не выдернешь.', en: 'We stand on blocks. You can’t pull those.' }],
            post: [{ ru: 'Ковёр… выдернули… из-под меня…', en: 'Someone pulled… the rug… from under me…' }, { ru: 'Ликвидность вернулась. И свет тоже.', en: 'Liquidity’s back. And the lights too.' }] },
  fud:    { pre: [{ ru: 'Биткоин умер. Охоты не будет. Блоки — выдумка.', en: 'Bitcoin is dead. No hunt. The blocks are a myth.' }, { ru: 'Он умирал сто раз. И сто раз ожил.', en: 'It died a hundred times. And came back a hundred times.' }],
            post: [{ ru: 'Туман… рассеивается…', en: 'The fog… is lifting…' }, { ru: 'Страх ушёл — и остров видно.', en: 'Fear is gone — now you can see the island.' }] },
  gas:    { pre: [{ ru: 'Хочешь пройти? Плати комиссию. 500 сат за шаг!', en: 'Want through? Pay the fee. 500 sats a step!' }, { ru: 'Мемпул остынет. А ты — нет.', en: 'The mempool will cool down. You won’t.' }],
            post: [{ ru: 'Пш-ш-ш… бак пустой…', en: 'Pfff… tank’s empty…' }, { ru: 'Комиссии упали. Проход свободен.', en: 'Fees dropped. The way is clear.' }] },
  paper:  { pre: [{ ru: 'А-а-а! Всё продаю! Блоки, остров, себя!', en: 'Aaah! Selling it all! Blocks, island, myself!' }, { ru: 'На дне не продают. На дне собирают.', en: 'You don’t sell the bottom. You stack it.' }],
            post: [{ ru: 'Надо было просто держать…', en: 'I should have just held…' }, { ru: 'Держи крепче. Это было не дно, а распродажа.', en: 'Hold tight. That wasn’t the bottom — it was a sale.' }] },
  pump:   { pre: [{ ru: 'Остров x100! Заходи, пока не поздно!', en: 'Island 100x! Get in before it’s too late!' }, { ru: 'Где памп — там и дамп.', en: 'Where there’s a pump, there’s a dump.' }],
            post: [{ ru: 'Ракета… упала…', en: 'The rocket… crashed…' }, { ru: 'Никаких иксов. Только честные блоки.', en: 'No 100x. Just honest blocks.' }] },
  bridge: { pre: [{ ru: 'Мост на остров? Был мост. Я его взломал.', en: 'A bridge to the island? There was one. I hacked it.' }, { ru: 'Значит, пройдём по блокчейну.', en: 'Then we’ll walk the blockchain.' }],
            post: [{ ru: 'Аудит… меня нашёл…', en: 'The audit… found me…' }, { ru: 'Ключи — владельцам. Остров — свободен.', en: 'Keys to the owners. The island is free.' }] },
  liq:    { pre: [{ ru: 'Плечо x100? Одна свеча — и ты ликвидирован.', en: 'x100 leverage? One candle and you’re liquidated.' }, { ru: 'А я без плеча. Только спот.', en: 'I don’t use leverage. Spot only.' }],
            post: [{ ru: 'Маржин-колл… мне?..', en: 'A margin call… for me?..' }, { ru: 'Без плеча нет ликвидаций.', en: 'No leverage, no liquidations.' }] },
  brrr:   { pre: [{ ru: 'Я — ВЕЛИКИЙ ПЕЧАТНЫЙ СТАНОК! Напечатаю столько денег, что твои блоки утонут!', en: 'I AM THE GREAT MONEY PRINTER! I’ll print so much cash your blocks will drown!' }, { ru: 'Печатай что хочешь. Кроме 21 миллиона.', en: 'Print whatever you want. Except 21 million.' }] },
};
// RUST по ходу охоты: после 3-го и 6-го освобождённого острова, перед Станком
const RUSTL = {
  3: [{ ru: 'Три острова? Неплохо, железка. Но Станок всё равно сильнее.', en: 'Three islands? Not bad, tin can. But the Printer is still stronger.' }, { ru: 'Сильнее — не значит прав.', en: 'Stronger doesn’t mean right.' }],
  6: [{ ru: 'Станок перестал платить… Он печатает, а цена моих денег тает.', en: 'The Printer stopped paying… It prints, and my money melts.' }, { ru: 'Так работает любой станок. Подумай, RUST.', en: 'That’s how every printer works. Think about it, RUST.' }],
  9: [{ ru: 'Все генералы пали. Станок проснулся. Он велел мне тебя остановить.', en: 'All generals are down. The Printer is awake. It ordered me to stop you.' }, { ru: 'А ты сам чего хочешь?', en: 'And what do you want?' }, { ru: '…Посмотрим.', en: '…We’ll see.' }],
};
const FINALE = [
  { bg: 'st-6-fall', pan: 'up', shake: 1, snd: 'boom', big: { ru: 'BRRR… r… r…', en: 'BRRR… r… r…' },
    cap: { ru: 'Станок захлебнулся собственной бумагой.', en: 'The Printer choked on its own paper.' } },
  { bg: 'st-8-dawn', grey: 1, color: 1, pan: 'zoom', snd: 'win', sp: [{ k: 'rust', side: 'r', anim: 'in-r', small: 1 }, { k: 'kai', pose: 'win', side: 'l', anim: 'in-l' }],
    cap: { ru: 'Острова горят неоном. Город снова в цвете.', en: 'The islands glow neon. The city has its colors back.' },
    say: [['rust', { ru: 'Я гнался за деньгами Станка. А ценность была в блоках.', en: 'I chased the Printer’s cash. The value was in the blocks.' }], ['kai', { ru: 'Добро пожаловать в охотники, RUST.', en: 'Welcome to the hunters, RUST.' }]] },
  { bg: 'st-7-genesis', pan: 'zoom', snd: 'special', secret: 1,
    cap: { ru: 'В сердце Станка лежал последний блок. Самый первый. Он светился.', en: 'In the Printer’s heart lay the last block. The very first one. It glowed.' } },
];
const SECRET = [
  { bg: 'st-7-genesis', pan: 'down', snd: 'chest', genesis: 1,
    cap: { ru: 'Блок № 0 · 3 января 2009 года', en: 'Block #0 · January 3, 2009' },
    cap2: { ru: '«Канцлер на пороге второго спасения банков». Банки спасали печатным станком — и Сатоши создал деньги, которые нельзя напечатать.', en: 'Banks were rescued with the printer — so Satoshi made money that can’t be printed.' },
    say: [['kai', { ru: 'Вот зачем он спрятал 21 миллион блоков.', en: 'That’s why he hid 21 million blocks.' }]] },
  { bg: 'st-8-dawn', pan: 'up', credits: 1, snd: 'win' },
  { bg: 'st-9-s2', grey: 1, pan: 'zoom', snd: 'bossWarn', big: { ru: 'СЕЗОН 2', en: 'SEASON 2' },
    cap: { ru: 'Далеко за морем проснулось что-то новое…', en: 'Far beyond the sea, something new has woken up…' }, cap2: { ru: 'Продолжение следует.', en: 'To be continued.' }, last: 1 },
];
const GENESIS = 'The Times 03/Jan/2009 Chancellor on brink of second bailout for banks';

// ---------------------------------------------------------------- плеер комикса ----------------------------------------------------------------
export function createStory({ lang = 'ru', sfx = {}, haptic = () => {}, me = () => ({}), save = () => {}, order = [], stream = false } = {}) {
  const T = TX[lang] || TX.en, L = (o) => o?.[lang] ?? o?.en ?? '';
  const st = () => { const m = me(); if (!m.st || typeof m.st !== 'object') m.st = {}; return m.st; };
  const generals = () => order.filter((id) => id !== 'brrr');
  const freedN = (beat) => generals().filter((id) => beat[id]).length;
  const foundM = (beat) => +(freedN(beat) * PER + (beat.brrr ? PER : 0)).toFixed(1);
  const snd = (k) => { try { sfx[k]?.(); } catch {} };
  const auto = /story=auto/.test(location.search);   // запись видео: кадры листаются сами быстрее
  let cur = null;

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  function sprite(s) {
    const src = s.k === 'kai' ? kaiURL({ size: 360, pose: s.pose || 'idle', face: s.side === 'r' ? -1 : 1 }) : s.k === 'rust' ? RUST : bossArt(s.k);
    const im = el('img', `csp ${s.side || 'l'} ${s.anim || ''} ${s.small ? 'sm' : ''} ${s.k === 'kai' ? 'kai' : s.k === 'rust' ? 'rust' : 'boss'} ${s.out ? 'out' : ''}`);
    im.src = src; im.alt = ''; im.draggable = false; return im;
  }

  // panels: массив кадров; done(btnId) — по окончании (или пропуску)
  function play(panels, done = () => {}, opt = {}) {
    close(true);
    const root = el('div', 'comic'); root.id = 'comic';
    const ui = el('div', 'cui');
    const dots = el('div', 'cdots', panels.map(() => '<i></i>').join(''));
    const skip = el('button', 'cskip', T.skip);
    const issue = el('div', 'cissue', esc(opt.issue || T.issue));
    ui.append(issue, skip); root.append(ui, dots);
    const hint = el('div', 'chint', T.tap); root.append(hint);
    document.body.append(root); document.body.classList.add('comicon');
    let i = -1, typing = null, timer = 0, ended = false, panelEl = null;
    const finish = (r) => { if (ended) return; ended = true; clearTimeout(timer); if (typing) typing.stop(); root.classList.add('bye'); setTimeout(() => { root.remove(); document.body.classList.remove('comicon'); }, 260); cur = null; done(r); };
    function next() {
      clearTimeout(timer);
      if (typing && !typing.done) { typing.all(); return; }
      if (i >= panels.length - 1) return finish('end');
      show(++i);
    }
    function show(k) {
      const P = panels[k], old = panelEl;
      dots.querySelectorAll('i').forEach((d, j) => d.classList.toggle('on', j <= k));
      const pe = el('div', `cpanel ${P.shake ? 'shake' : ''}`);
      const bg = el('div', `cbg pan-${P.pan || 'zoom'} ${P.grey ? 'grey' : ''}`); bg.style.backgroundImage = `url(${IMG(P.bg)})`;
      pe.append(bg, el('div', 'ctone'));
      if (P.gens) { const g = el('div', 'cgens'); generals().slice(0, 9).forEach((id, j) => { const im = el('img'); im.src = bossArt(id); im.alt = ''; im.style.animationDelay = `${0.25 + j * 0.12}s`; g.append(im); }); pe.append(g); }
      for (const s of P.sp || []) pe.append(sprite(s));
      if (P.big) { const b = el('div', 'cbig', esc(L(P.big))); pe.append(b); }
      const seq = [];   // что печатаем по буквам, по порядку
      const box = el('div', 'ctext');
      if (P.cap) { const c = el('div', 'ccap'); box.append(c); seq.push([c, L(P.cap)]); }
      if (P.genesis) { const g = el('div', 'cgen'); box.append(g); seq.push([g, GENESIS]); }   // послание генезис-блока — сразу под «Блок № 0»
      if (P.cap2) { const c = el('div', 'ccap c2'); box.append(c); seq.push([c, L(P.cap2)]); }
      for (const [who, t] of P.say || []) {
        const side = who === 'kai' ? 'l' : 'r';
        const nm = T.names[who] || L(BRAND.bosses[who]) || who;
        const b = el('div', `cbub ${side} ${who === 'kai' ? 'kai' : who === 'rust' ? 'rust' : 'boss'}`, `<b>${esc(nm)}</b><span></span>`);
        box.append(b); seq.push([b.querySelector('span'), L(t), b]);
      }
      if (P.credits) pe.append(credits());
      if (P.found != null) { const f = el('div', 'cfound', `<span>${esc(T.found(P.found))}</span><u><i style="width:${Math.min(100, P.found / 21 * 100)}%"></i></u>`); box.append(f); }
      pe.append(box);
      let btns = null;
      if (P.secret || P.btn) {
        btns = el('div', `cbtns ${P.secret ? 'sec' : ''}`);
        const b1 = el('button', 'btn main', esc(P.secret ? T.open : P.btn)); b1.onclick = (e) => { e.stopPropagation(); snd('chest'); haptic('heavy'); finish(P.secret ? 'secret' : 'go'); };
        btns.append(b1);
        if (P.secret) { const b2 = el('button', 'btn ghost', esc(T.later)); b2.onclick = (e) => { e.stopPropagation(); finish('end'); }; btns.append(b2); }
        btns.style.visibility = 'hidden'; pe.append(btns); pe.classList.add(P.secret ? 'hassec' : 'hasbtn');
      }
      root.insertBefore(pe, ui);
      requestAnimationFrame(() => { pe.classList.add('in'); if (P.color) setTimeout(() => bg.classList.add('tocolor'), 900); });
      if (old) { old.classList.add('gone'); setTimeout(() => old.remove(), 450); }
      panelEl = pe;
      if (P.snd) setTimeout(() => snd(P.snd), 120);
      if (P.shake) haptic('heavy');
      hint.classList.toggle('hide', !!btns);
      root.dataset.typed = ''; root.dataset.panel = k;   // для записи видео: текст кадра допечатан
      typing = typeSeq(seq, () => {
        root.dataset.typed = '1';
        if (btns) { btns.style.visibility = ''; if (auto) timer = setTimeout(() => finish(P.secret ? 'secret' : 'go'), 1400); return; }
        if (P.credits) { timer = setTimeout(next, auto ? 5200 : 9000); return; }
        timer = setTimeout(next, auto ? 1300 : (P.last ? 4200 : 3600));
      }, P.credits ? 0 : 500);
    }
    root.addEventListener('pointerdown', (e) => { if (e.target.closest('.cskip,.cbtns')) return; const bt = panelEl?.querySelector('.cbtns'); if (bt && !(typing && !typing.done)) { if (!bt.classList.contains('sec')) { snd('go'); finish('go'); } return; } snd('tap'); next(); });   // кадр «В БОЙ»: тап в любом месте = в бой
    skip.onclick = (e) => { e.stopPropagation(); finish('skip'); };
    cur = { finish };
    next();
  }
  function typeSeq(seq, onDone, delay = 0) {
    let si = 0, ci = 0, t = 0, stopped = false;
    const o = { done: false, stop() { stopped = true; clearTimeout(t); }, all() { clearTimeout(t); for (const [e, s, wrap] of seq) { e.textContent = s; wrap?.classList.add('on'); e.classList.add('on'); } o.done = true; onDone(); } };
    const step = () => {
      if (stopped) return;
      if (si >= seq.length) { o.done = true; return onDone(); }
      const [e, s, wrap] = seq[si];
      if (ci === 0) { (wrap || e).classList.add('on'); if (wrap) snd('card'); }
      ci++; e.textContent = s.slice(0, ci);
      if (ci % 5 === 0 && !wrap) snd('tap');
      if (ci >= s.length) { si++; ci = 0; t = setTimeout(step, auto ? 150 : 380); } else t = setTimeout(step, auto ? 12 : s[ci - 1] === '.' || s[ci - 1] === ',' ? 110 : 26);
    };
    if (!seq.length) { t = setTimeout(() => { o.done = true; onDone(); }, 300); return o; }
    t = setTimeout(step, delay);
    return o;
  }
  function credits() {
    const g = generals().map((id) => L(BRAND.bosses[id])).join(' · ');
    const R = lang === 'ru'
      ? [['BITCOIN HUNTERS', 'Сезон 1 · «Империя Печатного Станка»'], ['Герой', 'KAI'], ['Охотник за блоками', 'ты'], ['Соперник, ставший другом', 'RUST'],
         ['Генералы Станка', g], ['Финальный босс', 'Великий Печатный Станок BRRR'], ['Блоков найдено', '21 000 000 из 21 000 000'], ['Спасибо', 'Сатоши Накамото'], ['Сделано KAI', '@' + BRAND.tg.ru]]
      : [['BITCOIN HUNTERS', 'Season 1 · “Empire of the Money Printer”'], ['Hero', 'KAI'], ['Block Hunter', 'you'], ['Rival turned friend', 'RUST'],
         ['Printer generals', g], ['Final boss', 'The Great Money Printer BRRR'], ['Blocks found', '21,000,000 of 21,000,000'], ['Thanks to', 'Satoshi Nakamoto'], ['Made by KAI', '@' + BRAND.tg.en]];
    const c = el('div', 'ccred'), roll = el('div', 'croll', R.map(([a, b], i) => `<p class="${i ? '' : 'h'}"><small>${esc(a)}</small><b>${esc(b)}</b></p>`).join(''));
    roll.style.animationDuration = auto ? '5s' : '9s';
    c.append(roll); return c;
  }
  function close(silent) { if (cur) { const f = cur.finish; cur = null; if (!silent) f('close'); else document.getElementById('comic')?.remove(), document.body.classList.remove('comicon'); } }

  // ---------------------------------------------------------------- вставки ----------------------------------------------------------------
  const done = (k) => { st()[k] = 1; save(); };
  function intro(cb = () => {}) { play(INTRO, () => { done('intro'); cb(); }); }
  // до боя с боссом — один кадр: генерал на сером острове, реплики, «В БОЙ». Только первый раз (или force из «Сюжета»)
  function before(id, beat, cb, force = false) {
    const ln = LINES[id]; const s = st(); s.pre ||= {};
    if (stream || !ln?.pre || (!force && s.pre[id])) return cb();
    const isF = id === 'brrr', gi = generals().indexOf(id) + 1;
    const P = [{ bg: isF ? 'st-1-city' : 'st-isl', grey: 1, pan: isF ? 'up' : 'zoom', shake: isF ? 1 : 0, snd: isF ? 'boom' : 'bossWarn',
      big: isF ? { ru: 'BRRRRR!', en: 'BRRRRR!' } : null,
      sp: [{ k: id, side: 'r', anim: 'drop' }, { k: 'kai', pose: 'block', side: 'l', anim: 'in-l' }],
      cap: isF ? { ru: T.finalCap, en: T.finalCap } : { ru: T.general(gi, generals().length, L(BRAND.bosses[id])), en: T.general(gi, generals().length, L(BRAND.bosses[id])) },
      say: [[id, ln.pre[0]], ['kai', ln.pre[1]]], btn: T.go }];
    if (isF && !force && !s.rust9) P.unshift({ bg: 'st-3-islands', grey: 1, pan: 'up', snd: 'whoosh', sp: [{ k: 'rust', side: 'r', anim: 'in-r' }, { k: 'kai', pose: 'idle', side: 'l', anim: 'in-l', small: 1 }],
      say: [['rust', RUSTL[9][0]], ['kai', RUSTL[9][1]], ['rust', RUSTL[9][2]]] });
    play(P, (r) => { s.pre[id] = 1; if (isF) s.rust9 = 1; save(); if (r === 'close') return; cb(); });
  }
  // после первой победы над генералом: остров из серого становится неоновым; RUST после 3-го и 6-го
  function after(id, beat, cb, force = false) {
    const ln = LINES[id]; const s = st(); s.post ||= {};
    if (stream || !ln || (!force && s.post[id])) return cb();
    if (id === 'brrr') return finale(cb, force);
    const n = freedN(beat);
    const P = [{ bg: 'st-isl', grey: 1, color: 1, pan: 'zoom', snd: 'win', big: { ru: TX.ru.freed, en: TX.en.freed },
      sp: [{ k: id, side: 'r', anim: 'out' , out: 1 }, { k: 'kai', pose: 'win', side: 'l', anim: 'in-l' }],
      say: [[id, ln.post[0]], ['kai', ln.post[1]]], found: foundM(beat) }];
    const rk = n >= 3 && !s.rust3 ? 3 : n >= 6 && !s.rust6 ? 6 : 0;
    if (!force && rk) P.push({ bg: 'st-1-city', grey: 1, pan: 'right', snd: 'whoosh', sp: [{ k: 'rust', side: 'r', anim: 'in-r' }, { k: 'kai', pose: 'idle', side: 'l', anim: 'in-l', small: 1 }],
      say: [['rust', RUSTL[rk][0]], ['kai', RUSTL[rk][1]]] });
    if (!force && n === generals().length && !s.allFree) P.push({ bg: 'st-1-city', grey: 1, pan: 'up', shake: 1, snd: 'boom', big: { ru: 'BRRRRR!', en: 'BRRRRR!' },
      sp: [{ k: 'brrr', side: 'r', anim: 'drop' }], cap: { ru: 'Все генералы пали. Станок проснулся и ждёт в своей башне.', en: 'All generals have fallen. The Printer woke up and waits in its tower.' } });
    play(P, (r) => { s.post[id] = 1; if (rk) s['rust' + rk] = 1; if (n === generals().length) s.allFree = 1; s.fresh = id; save(); cb(r); });
  }
  function finale(cb = () => {}, force = false) {
    play(FINALE, (r) => { done('fin'); if (r === 'secret') return secret(cb); cb(r); });
    void force;
  }
  function secret(cb = () => {}) { play(SECRET, (r) => { done('sec'); cb(r); }, { issue: lang === 'ru' ? 'СЕКРЕТНАЯ КОНЦОВКА' : 'SECRET ENDING' }); }

  // «Смотреть снова» — список глав (лист #storyS в index.html)
  function menuList(box, beat) {
    const s = st(); const items = [['intro', T.prolog]];
    for (const id of generals()) if (s.post?.[id] || beat[id]) items.push(['b:' + id, T.chapter(L(BRAND.bosses[id]))]);
    items.push(s.fin || beat.brrr ? ['fin', T.finale] : ['lock', T.lockedFinal]);
    if (s.sec) items.push(['sec', T.secret]);
    box.innerHTML = items.map(([k, t]) => `<button class="btn ${k === 'lock' ? 'ghost' : 'alt'} sitem" data-k="${k}" ${k === 'lock' ? 'disabled' : ''}>${esc(t)}</button>`).join('');
    box.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => {
      const k = b.dataset.k; if (k === 'lock') return;
      box.dispatchEvent(new CustomEvent('pick'));
      if (k === 'intro') play(INTRO, () => {}); else if (k === 'fin') finale(() => {}, true); else if (k === 'sec') secret(); else after(k.slice(2), beat, () => {}, true);
    }; });
  }

  // ---------------------------------------------------------------- карта островов ----------------------------------------------------------------
  // острова генералов 3×3 (снизу лёгкие, вверху трудные) + башня Станка; серые — у генерала, неоновые — освобождены
  const imgs = {};
  function img(src, redraw) { if (!src) return null; if (!imgs[src]) { const im = new Image(); im.onload = redraw; im.src = src; imgs[src] = im; } return imgs[src]; }
  let mapState = null;
  function drawMap(cv, beat, onTap) {
    const ids = generals().slice(0, 9), fin = 'brrr', dpr = Math.min(2, devicePixelRatio || 1);
    const W = cv.clientWidth || 360, H = Math.round(Math.min(330, W * 0.86));
    cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d');
    const pos = ids.map((id, i) => { const r = 2 - Math.floor(i / 3), c = i % 3; return { id, x: W * (0.2 + c * 0.3 + (r % 2 ? 0.05 : -0.03)), y: H * (0.42 + r * 0.205), s: Math.min(W, 420) * 0.05 }; });
    pos.push({ id: fin, x: W * 0.5, y: H * 0.15, s: Math.min(W, 420) * 0.065, fin: 1 });
    const allFree = ids.every((id) => beat[id]);
    const fresh = st().fresh && beat[st().fresh] ? st().fresh : null;
    let t0 = 0, raf = 0;
    const redraw = () => frame(fresh ? Math.min(1, (performance.now() - t0) / 1400) : 1);
    function frame(k) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      // мосты-цепи между островами
      g.lineWidth = 2; g.setLineDash([4, 5]);
      for (let i = 0; i < pos.length - 1; i++) { const a = pos[i], b = pos[i + 1 < 9 ? i + 1 : 9]; if (i % 3 === 2 && i < 8) continue; g.strokeStyle = beat[a.id] ? '#00F0FF55' : '#ffffff1c'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
      for (let c = 0; c < 3; c++) { const a = pos[6 + c]; g.strokeStyle = allFree ? '#FF9A1F66' : '#ff28501f'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(pos[9].x, pos[9].y); g.stroke(); }
      g.setLineDash([]);
      for (const p of pos) {
        const free = !!beat[p.id], amt = p.id === fresh ? k : free ? 1 : 0;
        island(g, p.x, p.y, p.s, amt, p.fin, p.id);
        const im = img(p.fin && !free ? bossArt('brrr') : free ? null : bossArt(p.id), redraw);
        const sz = p.s * (p.fin ? 2.7 : 2.3);
        if (im && im.complete && im.naturalWidth && amt < 1) { g.globalAlpha = 1 - amt; g.drawImage(im, p.x - sz / 2, p.y - p.s * 1.15 - sz * 0.92, sz, sz); g.globalAlpha = 1; }
        if (amt > 0) { // освобождён: светящийся ₿-блок над островом
          g.globalAlpha = amt; const b = p.s * 0.9, y = p.y - p.s * 1.6 - Math.sin(amt * Math.PI) * 6;
          g.fillStyle = '#FF9A1F'; g.shadowColor = '#FF9A1F'; g.shadowBlur = 14; g.fillRect(p.x - b / 2, y - b / 2, b, b); g.shadowBlur = 0;
          g.fillStyle = '#0B0620'; g.font = `900 ${Math.round(b * 0.7)}px Unbounded,system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₿', p.x, y + 1); g.globalAlpha = 1;
          if (p.id === fresh && k < 1) { g.strokeStyle = `rgba(0,240,255,${1 - k})`; g.lineWidth = 3; g.beginPath(); g.ellipse(p.x, p.y, p.s * 3 * k + 4, p.s * 1.5 * k + 2, 0, 0, Math.PI * 2); g.stroke(); }
        }
        if (p.fin && !allFree) { g.font = `900 ${Math.round(p.s * 0.9)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🔒', p.x + p.s * 1.6, p.y - p.s * 0.4); }
      }
      if (fresh && k < 1) raf = requestAnimationFrame(redraw); else if (fresh) { st().fresh = null; save(); }
    }
    t0 = performance.now(); frame(fresh ? 0 : 1);
    if (fresh) { setTimeout(() => snd('win'), 200); raf = requestAnimationFrame(redraw); }
    cv.onclick = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 1e9; for (const p of pos) { const d = Math.hypot(p.x - x, p.y - p.s * 0.8 - y); if (d < bd) { bd = d; best = p; } } if (best && bd < best.s * 3) onTap(best.id); };
    mapState = { stop: () => cancelAnimationFrame(raf) };
    return { freed: freedN(beat), total: ids.length, found: foundM(beat) };
  }
  // воксельный остров: 7 кубов ромбом, у основания — неон (освобождён) или серый
  function island(g, x, y, s, amt, fin, id) {
    const seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
    const cells = fin ? [[0, 0, 3], [-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1], [1, 1, 1], [1, -1, 2], [-1, 1, 2]] : [[0, 0, 1], [-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [1, -1, 1], [-1, 1, 1]];
    cells.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    for (const [i, j, h0] of cells) {
      const h = h0 + ((seed + i * 3 + j * 7) % 3 === 0 ? 1 : 0) * (fin ? 0 : 1);
      const cx = x + (i - j) * s * 0.87, cy = y + (i + j) * s * 0.5;
      cube(g, cx, cy, s, h, amt);
    }
  }
  const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  function cube(g, cx, cy, s, h, amt) {
    const w = s * 0.87, hh = s * 0.55 * h;
    const top = mix('#5a5d66', '#1d2030', amt), lf = mix('#3a3c43', '#11131c', amt), rt = mix('#2a2b30', '#0a0b12', amt);
    g.fillStyle = lf; g.beginPath(); g.moveTo(cx - w, cy - hh); g.lineTo(cx, cy + s * 0.5 - hh); g.lineTo(cx, cy + s * 0.5); g.lineTo(cx - w, cy); g.closePath(); g.fill();
    g.fillStyle = rt; g.beginPath(); g.moveTo(cx + w, cy - hh); g.lineTo(cx, cy + s * 0.5 - hh); g.lineTo(cx, cy + s * 0.5); g.lineTo(cx + w, cy); g.closePath(); g.fill();
    g.fillStyle = top; g.beginPath(); g.moveTo(cx, cy - s * 0.5 - hh); g.lineTo(cx + w, cy - hh); g.lineTo(cx, cy + s * 0.5 - hh); g.lineTo(cx - w, cy - hh); g.closePath(); g.fill();
    // нижние рёбра: неон циан (освобождён) или тусклые
    g.strokeStyle = amt > 0 ? `rgba(0,240,255,${0.25 + 0.75 * amt})` : 'rgba(255,255,255,.08)'; g.lineWidth = amt > 0 ? 2 : 1;
    g.beginPath(); g.moveTo(cx - w, cy); g.lineTo(cx, cy + s * 0.5); g.lineTo(cx + w, cy); g.stroke();
    if (amt > 0.5 && h > 1) { g.fillStyle = `rgba(255,154,31,${amt})`; g.beginPath(); g.arc(cx, cy - hh, s * 0.16, 0, Math.PI * 2); g.fill(); }
  }

  // ---------------------------------------------------------------- финальный бой: купюры Станка, RUST помогает ----------------------------------------------------------------
  // battle — объект createBattle (extHit), arena — #arena; купюры летят от Станка, тап — сбил (урон), улетела — Станок +HP
  function fight(id, { battle, arena, toast, shake, onRust } = {}) {
    if (id !== 'brrr' || stream || !battle?.extHit || !arena) return { stop() {} };
    let alive = true, spawnT = 0, rustDone = false, n = 0;
    const layer = el('div', 'bills'); arena.append(layer); layer.style.setProperty('--aw', (arena.clientWidth + 150) + 'px');
    const S = battle.S;
    const spawn = () => {
      if (!alive) return;
      const busy = S.over || document.getElementById('fatal')?.classList.contains('hidden') === false || document.body.classList.contains('comicon');
      if (!busy) {
        const k = 1 + (Math.random() < 0.45 ? 1 : 0);
        for (let j = 0; j < k; j++) bill(j * 260);
        if (n === 0) toast?.(T.bill);
        n++;
      }
      // RUST: когда у Станка меньше половины HP — врезка и удар (один раз за бой)
      if (!rustDone && !S.over && S.bossHp < S.bossMax * 0.5 && S.bossHp > 1) { rustDone = true; rust(); }
      spawnT = setTimeout(spawn, 3200 + Math.random() * 1400);
    };
    function bill(delay) {
      const b = el('button', 'bill', '<i></i>'); b.setAttribute('aria-label', 'bill');
      const top = 18 + Math.random() * 52; b.style.top = top + '%'; b.style.animationDelay = delay + 'ms';
      b.style.setProperty('--r', (Math.random() * 50 - 25).toFixed(0) + 'deg'); b.style.setProperty('--dy', (Math.random() * 40 - 20).toFixed(0) + 'px');
      let hit = false;
      b.onpointerdown = (e) => { e.stopPropagation(); if (hit || S.over) return; hit = true; b.style.animationPlayState = 'paused'; b.classList.add('hit'); const d = 6; battle.extHit(d); pop(b, `−${d}`, '#FF9A1F'); snd('coin'); haptic('light'); setTimeout(() => b.remove(), 300); };
      b.addEventListener('animationend', (e) => { if (e.animationName !== 'billfly' || hit) return; b.remove(); if (!S.over && alive) { battle.extHit(-3); pop(null, T.heal(3), '#3CFF8A'); } });
      layer.append(b);
    }
    function pop(b, txt, col) {
      const p = el('div', 'billpop', esc(txt)); p.style.color = col;
      const r = b?.getBoundingClientRect(), a = arena.getBoundingClientRect();
      p.style.left = (r ? r.left - a.left + r.width / 2 : a.width * 0.78) + 'px'; p.style.top = (r ? r.top - a.top : a.height * 0.3) + 'px';
      layer.append(p); setTimeout(() => p.remove(), 900);
    }
    function rust() {
      const c = el('div', 'rustin', `<img src="${RUST}" alt=""><div class="cbub r rust on"><b>RUST</b><span>${esc(T.rustHelp)}</span></div><i class="beam"></i>`);
      arena.append(c); snd('super'); haptic('heavy');
      setTimeout(() => { battle.extHit(45); shake?.(); pop(null, '−45', '#FF2850'); snd('boom'); onRust?.(); }, 1300);
      setTimeout(() => c.classList.add('bye'), 2500); setTimeout(() => c.remove(), 2900);
    }
    spawnT = setTimeout(spawn, 2600);
    return { stop() { alive = false; clearTimeout(spawnT); layer.remove(); arena.querySelectorAll('.rustin').forEach((x) => x.remove()); } };
  }

  return { intro, before, after, finale, secret, play, close, drawMap, menuList, fight, seen: () => ({ ...st() }), T, foundM, freedN,
           get open() { return !!cur; } };
}
