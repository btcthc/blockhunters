// BLOCK HUNTERS — всё брендовое в одном месте (шаг 5 концепта, 30.11).
// Поменять название, героя, каналы, боссов, значки или тексты — правка только этого файла.
// Шарики (tokens) — логотипы проектов (media/logos), персонажи и бойцы — наша отрисовка (tokens.js, fighters.js).
export const BRAND = {
  name: 'BLOCK HUNTERS',
  points: { ru: 'очки', en: 'points', icon: '₿P' },
  // 03.12: герой — рисованный робот KAI (выбор владельца, вариант 1): спрайты поз media/toon/kai-<поза>.webp (game/tools/kai_art.py → kai_cut.py)
  hero: { id: 'kai', name: 'KAI', colors: ['#00F0FF', '#FF9A1F'],
          sprites: { base: 'media/toon/kai-', list: ['idle', 'run', 'punch', 'kick', 'guard', 'hit', 'win'] } },
  // рисованный стиль (03.12): ринг боя, меню; боссы и карта — media/art/ (вырезаны, прозрачный фон → cut)
  art: { arena: 'vox', ring: 'media/toon/ring.webp', ringFloor: .78, menu: 'media/art/map-ch1.webp', cut: true,
         // карта-город (media/art/map-ch1.webp, 768×1344): ринги 1–7 по дороге и башня босса — в долях картинки
         mapSize: [768, 1344], mapNodes: [[.35, .856], [.47, .74], [.31, .66], [.19, .628], [.21, .545], [.62, .55], [.73, .36], [.5, .17]],
         mapNodesCh: { 2: [[.2, .8], [.32, .71], [.47, .63], [.47, .55], [.38, .48], [.3, .41], [.45, .35], [.61, .24]],   // гавань Кита
                       3: [[.62, .9], [.57, .78], [.49, .68], [.49, .59], [.63, .51], [.28, .45], [.66, .37], [.52, .15]] } },   // Bitmap-город
  rival: 'RUST', drone: 'PING',
  bot: 'blockhuntersgame_bot',   // бот игры (kai/gamebot.py, 30.11); ?bot= в ссылке переопределяет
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
  // открытый ключ проверки заданий ботом (kai/gamequest.py): код ?qv=… подписан закрытым ключом на ПК
  questKey: {"kty": "EC", "crv": "P-256", "x": "2CBZsqzKbbbzzzf-J0NFixq-TJ7oEU_VwjiSJ_xb5U4", "y": "2bUC28_59z96ho6vnuNrtdby7wtQkxq6OjsnLKCRu8A"},

  // Шарики поля боя (01.12): настоящие логотипы проектов, как на биржах — media/logos/<id>.webp (ИСТОЧНИКИ.md там же).
  // color — кромка и свечение шарика, move — каким ударом бьёт герой (fighters.js), power — сила в бою (battle.js).
  tokens: [
    { id: 'btc',  color: '#F7931A', power: 'dmg2',   move: 'punch', ru: 'Bitcoin · урон ×2',            en: 'Bitcoin · damage ×2' },
    { id: 'nat',  color: '#3CFF8A', power: 'bite',   move: 'kick',  ru: 'DMT-NAT · пинок, урон ×1,5',   en: 'DMT-NAT · kick, damage ×1.5' },
    { id: 'tap',  color: '#00F0FF', power: 'shield', move: 'block', ru: 'TAP · щит',                    en: 'TAP · shield' },
    { id: 'trac', color: '#FF2850', power: 'heal',   move: 'heal',  ru: 'Trac · нода лечит KAI',        en: 'Trac · node heals KAI' },
    { id: 'ord',  color: '#B16CFF', power: 'super',  move: 'charge', ru: 'Ordinals · копит суперудар',  en: 'Ordinals · charges super' },
  ],
  // Персонажи Ordinals — редкие фигуры поля (наши архетипы, без чужих коллекций).
  heroes: [
    { id: 'ape',    make: 4,  ru: 'Мартышка-майнер', en: 'Miner Ape',    did: { ru: 'чистит ряд', en: 'clears a row' } },
    { id: 'cat',    make: 5,  ru: 'Сат-кот',         en: 'Sat Cat',      did: { ru: 'чистит весь цвет', en: 'clears a color' } },
    { id: 'puppet', make: 'L', ru: 'Глитч-кукла',    en: 'Glitch Puppet', did: { ru: 'взрыв 3×3', en: '3×3 blast' } },
  ],

  // Боссы: hp, ход раз в N ходов, удар, фишка. Арт — media/art/boss-<id>.webp (FLUX в стиле xworld).
  bosses: {
    bear:   { ru: 'Медвежий рынок', en: 'Bear Market', hp: 400, every: 3, hit: 19, trick: 'freeze',
              tip: { ru: 'Замораживает 3 значка. Лопни рядом — лёд треснет.', en: 'Freezes 3 tokens. Pop next to them to crack the ice.' } },
    whale:  { ru: 'Кит',            en: 'Whale',       hp: 420, every: 3, hit: 20, trick: 'eat',
              tip: { ru: 'Глотает ₿-значки и лечится ими. Не копи ₿ — бей сразу.', en: 'Swallows ₿ tokens to heal. Don’t hoard ₿ — strike fast.' } },
    rug:    { ru: 'Раг-пуллер',     en: 'Rug Puller',  hp: 380, every: 3, hit: 19, trick: 'shuffle',
              tip: { ru: 'Выдёргивает ковёр: перемешивает ряд значков.', en: 'Pulls the rug: shuffles a row of tokens.' } },
    gas:    { ru: 'Газ-гоблин',     en: 'Gas Goblin',  hp: 360, every: 2, hit: 12,  trick: 'gas',
              tip: { ru: 'Бьёт часто, но слабо. Окутывает значки газом — лопни рядом.', en: 'Hits often but weak. Gasses tokens — pop next to them.' } },
    reg:    { ru: 'Регулятор',      en: 'Regulator',   hp: 450, every: 3, hit: 21, trick: 'lock',
              tip: { ru: 'Опечатывает 4 значка в ряд красной лентой. Лопай рядом.', en: 'Seals 4 tokens with red tape. Pop next to them.' } },
    laser:  { ru: 'Лазерные глаза', en: 'Laser Eyes',  hp: 400, every: 3, hit: 22, trick: 'laser',
              tip: { ru: 'Выжигает целый столбец значков.', en: 'Burns a whole column of tokens.' } },
    pump:   { ru: 'Памп-н-дамп',    en: 'Pump & Dump', hp: 380, every: 3, hit: 16, trick: 'pump',
              tip: { ru: 'Памп: лечится. Дамп: бьёт сильно. По очереди — держи щит TAP к дампу.', en: 'Pump: heals. Dump: hits hard. Keep TAP shield for the dump.' } },
    twin51: { ru: 'Близнецы 51%',   en: '51% Twins',   hp: 520, every: 3, hit: 24, trick: 'twin',
              tip: { ru: 'Пока у близнецов больше 51% — урон вдвое меньше. Копи суперудар.', en: 'Above 51% the twins take half damage. Save your super.' } },
  },

  // Главы по эпохам Bitcoin. 7 островов-забегов + босс. gate: что открывает главу.
  // Острова-забеги 1–7 (шаг 2): зона мира, опасности, время. В главе 2 те же острова быстрее (time × 0.85).
  // haz: cars — машины на трассе оглушают; lava — извержение ямы (−2 очка); fud — красные FUD-блоки (−3); fast — блоки живут 7 с
  levels: [
    { zones: ['track'],          haz: { cars: 1 },                     ru: 'Трасса',        en: 'Race track',  tip: { ru: 'Не попади под машинки — оглушат.', en: 'Dodge the cars — they stun you.' } },
    { zones: ['field'],          haz: { fud: 1 },                      ru: 'Поле кубов',    en: 'Cube field',  tip: { ru: 'Красные FUD-блоки не бери: −3.', en: 'Skip red FUD blocks: −3.' } },
    { zones: ['mine', 'core'],   haz: { lava: 1 },                     ru: 'Шахта лавы',    en: 'Lava mine',   tip: { ru: 'Лава мигает — беги от ямы!', en: 'Lava flashes — run from the pit!' } },
    { zones: ['portal'],         haz: { fast: 1 },                     ru: 'Портал',        en: 'Portal',      tip: { ru: 'Блоки живут 7 секунд — спеши.', en: 'Blocks last 7 seconds — hurry.' } },
    { zones: ['core', 'field'],  haz: { fud: 1 }, legendEvery: 8,      ru: 'Ядро',          en: 'Core',        tip: { ru: 'Легендарные чаще, но и FUD рядом.', en: 'More legendaries, more FUD.' } },
    { zones: null,               haz: { cars: 1, lava: 1 },            ru: 'Весь мир',      en: 'Whole world', tip: { ru: 'Машинки и лава сразу.', en: 'Cars and lava at once.' } },
    { zones: null,               haz: { cars: 1, lava: 1, fud: 1, fast: 1 }, time: 50, ru: 'Финал главы', en: 'Chapter finale', tip: { ru: '50 секунд, всё сразу.', en: '50 seconds, everything at once.' } },
  ],
  chapters: [
    { id: 1, ru: 'Генезис',        en: 'Genesis',      boss: 'bear',  gate: null,  goal: [6, 8, 10, 12, 14, 16, 18] },
    { id: 2, ru: '1-й халвинг',    en: '1st Halving',  boss: 'whale', gate: 'tg',  goal: [10, 12, 14, 16, 18, 20, 22] },
    { id: 3, ru: 'Bitmap-город',   en: 'Bitmap City',  boss: 'rug',   gate: 'ch2', goal: [12, 14, 16, 18, 20, 22, 24] },
  ],

  // Очки (черновик концепта, раздел 5)
  reward: { star: 20, boss: 100, bossRepeat: 10, chapter: 300, tg: 200, x: 100, daily: [10, 15, 20, 25, 30, 40, 50], invite: 50 },
  // Викторина перед боем (шаг 8): верно — щит на старте боя. [вопрос, варианты, номер верного]
  quiz: {
    shield: 20,
    ru: [
      ['Сколько всего будет биткоинов?', ['21 миллион', '100 миллионов', 'бесконечно'], 0],
      ['Как называется первый блок Bitcoin?', ['Генезис', 'Сатоши', 'Халвинг'], 0],
      ['Как часто в среднем находят блок?', ['раз в 10 минут', 'раз в час', 'раз в секунду'], 0],
      ['Что происходит на халвинге?', ['награда за блок делится пополам', 'цена делится пополам', 'сеть останавливается'], 0],
      ['Что такое сатоши?', ['самая маленькая часть биткоина', 'кошелёк', 'майнер'], 0],
      ['Что делают Ordinals?', ['нумеруют сатоши и записывают на них данные', 'ускоряют блоки', 'хранят пароли'], 0],
      ['Сколько сатоши в одном биткоине?', ['100 000 000', '1 000 000', '1000'], 0],
      ['Кто подтверждает блоки в Bitcoin?', ['майнеры', 'банк', 'одна компания'], 0],
      ['Что такое мемпул?', ['очередь транзакций, ждущих блока', 'биржа', 'вид кошелька'], 0],
      ['Как называется блок № 840 000?', ['блок 4-го халвинга', 'первый блок', 'последний блок'], 0],
      ['Что нужно, чтобы владеть биткоином?', ['ключи от кошелька', 'паспорт', 'банковский счёт'], 0],
      ['TAP и Trac работают поверх…', ['Bitcoin', 'почты', 'облака'], 0],
    ],
    en: [
      ['How many bitcoins will ever exist?', ['21 million', '100 million', 'unlimited'], 0],
      ['What is the first Bitcoin block called?', ['Genesis', 'Satoshi', 'Halving'], 0],
      ['How often is a block found on average?', ['every 10 minutes', 'every hour', 'every second'], 0],
      ['What happens at a halving?', ['block reward is cut in half', 'price is cut in half', 'the network stops'], 0],
      ['What is a satoshi?', ['the smallest unit of bitcoin', 'a wallet', 'a miner'], 0],
      ['What do Ordinals do?', ['number sats and inscribe data on them', 'speed up blocks', 'store passwords'], 0],
      ['How many sats in one bitcoin?', ['100,000,000', '1,000,000', '1,000'], 0],
      ['Who confirms Bitcoin blocks?', ['miners', 'a bank', 'one company'], 0],
      ['What is the mempool?', ['the queue of transactions waiting for a block', 'an exchange', 'a wallet type'], 0],
      ['What is block 840,000?', ['the 4th halving block', 'the first block', 'the last block'], 0],
      ['What do you need to own bitcoin?', ['your wallet keys', 'a passport', 'a bank account'], 0],
      ['TAP and Trac are built on top of…', ['Bitcoin', 'email', 'the cloud'], 0],
    ],
  },
  // Сундук главы: за первую победу над боссом главы (сверх очков главы)
  chest: { bombs: 2, superStart: 50 },
  // Босс дня: зависит от сети и рынка (mempool.space комиссии, CoinGecko 24 ч); 5 бесплатных боёв в день
  daily: { fights: 5, win: 50, gasFee: 25, bearPct: -3, pumpPct: 5, rotate: ['rug', 'reg', 'whale', 'twin51', 'laser'] },
  // каждые N ₿-блоков из забегов = +1 ₿-бомба в начале боя (максимум max)
  charge: { per: 5, max: 3 },
  // 03.12: добыча боя — сокровища (золотые шарики, шанс на новый шарик, не больше goldMax на поле), ₿P за каскад, криты
  loot: { gold: 15, combo: 2, goldChance: 0.035, goldMax: 2, crit: 0.1, critMul: 1.5 },
  // серия побед над боссами подряд: каждая следующая победа +10% к награде, до +50%; поражение сбрасывает
  streak: { step: 0.1, max: 5 },
  // карта-бонус после победы: 3 рубашкой вверх, выбираешь одну (w — вес, чем больше, тем чаще)
  cards: [
    { id: 'bomb',   w: 5, v: 1,  icon: '💣', ru: '₿-бомба на следующий бой', en: '₿ bomb for the next fight' },
    { id: 'shield', w: 5, v: 15, icon: '🛡', ru: 'Щит 15 на следующий бой',  en: '15 shield for the next fight' },
    { id: 'super',  w: 4, v: 40, icon: '⚡', ru: 'Суперудар заряжен на 40%', en: 'Super charged to 40%' },
    { id: 'pts',    w: 6, v: 40, icon: '₿', ru: '+40 ₿P',                   en: '+40 ₿P' },
    { id: 'jack',   w: 1, v: 150, icon: '👑', ru: 'ДЖЕКПОТ +150 ₿P',         en: 'JACKPOT +150 ₿P' },
  ],
};
export default BRAND;
