// v18 (05.12): пульт боя — кнопки ✊ РУКА и 🦵 НОГА, комбо-рецепты и ввод добивания «ХАЛВИНГ».
// Владелец: «когда они дерутся — комбинации, нажимать на кнопки, супер-удар, фаталити». Своя механика под шарики:
// каждый сбор на поле даёт +1 заряд ⚡ (battle.js S.energy, до 5), каждое нажатие тратит 1 заряд и бьёт сразу (ход не тратит).
// Нажатия подряд (пауза < GAP мс) складываются в рецепт — крупный приём, больше урона и супер-шкалы.
// Рецепты показаны фишками под пультом: набранная часть подсвечивается. Добивание — своя последовательность у каждого босса (⚡ — кнопка СУПЕР).
export const GAP = 1600;
export const RECIPES = [
  { id: 'whirl', seq: 'ppk', move: 'spin', dmg: 16, sup: 14, ru: 'ВИХРЬ ₿', en: '₿ WHIRL', sru: 'ВИХРЬ', sen: 'WHIRL' },
  { id: 'core', seq: 'kpp', move: 'upper', dmg: 18, sup: 14, ru: 'АППЕРКОТ ЯДРА', en: 'CORE UPPERCUT', sru: 'АППЕРКОТ', sen: 'UPPERCUT' },
  { id: 'rush', seq: 'pkpk', move: 'rush', dmg: 30, sup: 22, ru: 'ШКВАЛ KAI', en: 'KAI RUSH', sru: 'ШКВАЛ', sen: 'RUSH' },
];
export const BASE = { p: 6, k: 8 };   // одиночный удар рукой / ногой
export const ICON = { p: '✊', k: '🦵', s: '⚡' };
// добивание: 3 нажатия за FATAL_MS; s — кнопка СУПЕР
export const FATAL_MS = 4200;
export const FATAL_SEQ = { bear: 'kps', whale: 'pks', rug: 'kkp', fud: 'pps', gas: 'ppk', paper: 'pkp', pump: 'kps', bridge: 'pkk', liq: 'psk', brrr: 'kpks' };

export function createPad(lang) {
  let buf = '', last = 0;
  const name = (r) => (lang === 'ru' ? r.ru : r.en);
  return {
    // нажатие: вернёт { recipe } если рецепт собран (буфер очищается)
    press(k, now = performance.now()) {
      if (now - last > GAP) buf = '';
      last = now; buf = (buf + k).slice(-4);
      const r = RECIPES.find((x) => buf.endsWith(x.seq));
      if (r) { buf = ''; return { recipe: { ...r, name: name(r) } }; }
      return {};
    },
    reset() { buf = ''; },
    // сколько первых символов рецепта уже набрано (самый длинный префикс рецепта, который — хвост буфера)
    progress(r, now = performance.now()) {
      if (now - last > GAP) return 0;
      for (let n = Math.min(r.seq.length - 1, buf.length); n > 0; n--) if (buf.endsWith(r.seq.slice(0, n))) return n;
      return 0;
    },
    html(now = performance.now()) {
      return RECIPES.map((r) => { const n = this.progress(r, now);
        return `<span class="crec${n ? ' on' : ''}" data-r="${r.id}">${[...r.seq].map((c, i) => `<i class="${i < n ? 'ok' : ''}">${ICON[c]}</i>`).join('')}<b>${lang === 'ru' ? r.sru : r.sen}</b></span>`; }).join('');
    },
  };
}
