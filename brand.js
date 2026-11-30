// BLOCK HUNTERS — всё брендовое в одном месте (шаг 5 концепта, 30.11).
// Поменять название, героя, каналы, боссов, значки или тексты — правка только этого файла.
// Значки (tokens) и персонажи — наша отрисовка в стиле игры (tokens.js), не чужие логотипы.
export const BRAND = {
  name: 'BLOCK HUNTERS',
  points: { ru: 'очки', en: 'points', icon: '₿P' },
  hero: { id: 'kai', name: 'KAI', colors: ['#00F0FF', '#FF9A1F'] },
  rival: 'RUST', drone: 'PING',
  bot: 'kai_chain_bot',          // бот игры по умолчанию; свой бот игры передаёт имя в ссылке (?bot=)
  giveawayBot: 'kai_chain_bot',  // розыгрыш KAI (kai/tggrow.py): /start gwplay
  tg: { ru: 'kai_chain_ru', en: 'kai_blockchain' },
  x: 'KAI_blockchain',
  colors: { ink: '#140A2E', inkDeep: '#0B0620', night: '#07090D', violet: '#6B2BFF', mg: '#FF2BD6', cy: '#00F0FF', sun: '#FF9A1F' },
  airdrop: {
    on: false,
    ru: 'Будущий airdrop для активных игроков — условия объявим отдельно.',
    en: 'Future airdrop for active players — terms will be announced separately.',
  },
  stars: { on: false },

  // Значки движухи на поле боя: цвет, сила, подпись. Рисунки — tokens.js (ключ = id).
  tokens: [
    { id: 'btc',   color: '#FF9A1F', power: 'dmg2',   ru: 'Bitcoin · урон ×2',          en: 'Bitcoin · damage ×2' },
    { id: 'tap',   color: '#00F0FF', power: 'shield', ru: 'TAP · щит',                  en: 'TAP · shield' },
    { id: 'trac',  color: '#3CFF8A', power: 'heal',   ru: 'Trac · нода лечит KAI',      en: 'Trac · node heals KAI' },
    { id: 'gator', color: '#D9FF3A', power: 'bite',   ru: 'Gator · укус, урон ×1,5',    en: 'Gator · bite, damage ×1.5' },
    { id: 'ord',   color: '#FF2BD6', power: 'super',  ru: 'Ordinal · копит суперудар',  en: 'Ordinal · charges super' },
  ],
  // Персонажи Ordinals — редкие фигуры поля (наши архетипы, без чужих коллекций).
  heroes: [
    { id: 'ape',    make: 4,  ru: 'Мартышка-майнер', en: 'Miner Ape',    did: { ru: 'чистит ряд', en: 'clears a row' } },
    { id: 'cat',    make: 5,  ru: 'Сат-кот',         en: 'Sat Cat',      did: { ru: 'чистит весь цвет', en: 'clears a color' } },
    { id: 'puppet', make: 'L', ru: 'Глитч-кукла',    en: 'Glitch Puppet', did: { ru: 'взрыв 3×3', en: '3×3 blast' } },
  ],

  // Боссы: hp, ход раз в N ходов, удар, фишка. Арт — media/art/boss-<id>.webp (FLUX в стиле xworld).
  bosses: {
    bear:   { ru: 'Медвежий рынок', en: 'Bear Market', hp: 400, every: 3, hit: 15, trick: 'freeze',
              tip: { ru: 'Замораживает 3 значка. Лопни рядом — лёд треснет.', en: 'Freezes 3 tokens. Pop next to them to crack the ice.' } },
    whale:  { ru: 'Кит',            en: 'Whale',       hp: 420, every: 3, hit: 16, trick: 'eat',
              tip: { ru: 'Глотает ₿-значки и лечится ими. Не копи ₿ — бей сразу.', en: 'Swallows ₿ tokens to heal. Don’t hoard ₿ — strike fast.' } },
    rug:    { ru: 'Раг-пуллер',     en: 'Rug Puller',  hp: 380, every: 3, hit: 15, trick: 'shuffle', soon: true },
    gas:    { ru: 'Газ-гоблин',     en: 'Gas Goblin',  hp: 360, every: 2, hit: 9,  trick: 'gas', soon: true },
    reg:    { ru: 'Регулятор',      en: 'Regulator',   hp: 450, every: 3, hit: 17, trick: 'lock', soon: true },
    laser:  { ru: 'Лазерные глаза', en: 'Laser Eyes',  hp: 400, every: 3, hit: 18, trick: 'laser', soon: true },
    pump:   { ru: 'Памп-н-дамп',    en: 'Pump & Dump', hp: 380, every: 3, hit: 15, trick: 'pump', soon: true },
    twin51: { ru: 'Близнецы 51%',   en: '51% Twins',   hp: 520, every: 3, hit: 20, trick: 'twin', soon: true },
  },

  // Главы по эпохам Bitcoin. 7 островов-забегов + босс. gate: что открывает главу.
  chapters: [
    { id: 1, ru: 'Генезис',        en: 'Genesis',      boss: 'bear',  gate: null,  goal: [6, 8, 10, 12, 14, 16, 18] },
    { id: 2, ru: '1-й халвинг',    en: '1st Halving',  boss: 'whale', gate: 'tg',  goal: [10, 12, 14, 16, 18, 20, 22] },
    { id: 3, ru: 'Bitmap-город',   en: 'Bitmap City',  boss: 'rug',   gate: 'ch2', goal: [12, 14, 16, 18, 20, 22, 24], soon: true },
  ],

  // Очки (черновик концепта, раздел 5)
  reward: { star: 20, boss: 100, bossRepeat: 10, chapter: 300, tg: 200, x: 100, daily: [10, 15, 20, 25, 30, 40, 50], invite: 50 },
  // каждые N ₿-блоков из забегов = +1 ₿-бомба в начале боя (максимум max)
  charge: { per: 5, max: 3 },
};
export default BRAND;
