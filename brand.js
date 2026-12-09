// BITCOIN HUNTERS — всё брендовое в одном месте (шаг 5 концепта, 30.11).
// Поменять название, героя, каналы, боссов, значки или тексты — правка только этого файла.
// Шарики (tokens) — логотипы проектов (media/logos), персонажи и бойцы — наша отрисовка (tokens.js, fighters.js).
export const BRAND = {
  name: 'BITCOIN HUNTERS',
  points: { ru: 'очки', en: 'points', icon: '₿P' },
  // 03.12: герой — рисованный робот KAI (выбор владельца, вариант 1): спрайты поз media/toon/kai-<поза>.webp (game/tools/kai_art.py → kai_cut.py)
  hero: { id: 'kai', name: 'KAI', colors: ['#00F0FF', '#FF9A1F'],
          sprites: { base: 'media/toon/kai-', list: ['idle', 'run', 'punch', 'kick', 'guard', 'hit', 'win', 'upper', 'sweep', 'special', 'ko'] } },
  // рисованный стиль (03.12): ринг боя, меню; боссы и карта — media/art/ (вырезаны, прозрачный фон → cut)
  art: { arena: 'vox', ring: 'media/toon/ring.webp', ringFloor: .78, menu: 'media/art/neon-menu.webp', cut: true,
         // карта-город (media/art/map-ch1.webp, 768×1344): ринги 1–7 по дороге и башня босса — в долях картинки
         mapSize: [768, 1344], mapNodes: [[.35, .856], [.47, .74], [.31, .66], [.19, .628], [.21, .545], [.62, .55], [.73, .36], [.5, .17]],
         mapNodesCh: { 2: [[.2, .8], [.32, .71], [.47, .63], [.47, .55], [.38, .48], [.3, .41], [.45, .35], [.61, .24]],   // гавань Кита
                       3: [[.62, .9], [.57, .78], [.49, .68], [.49, .59], [.63, .51], [.28, .45], [.66, .37], [.52, .15]] },   // Bitmap-город
         // 03.12 v12: арены боссов на картах глав (в долях картинки, по порядку chapters[].arenas)
         arenaNodes: { 1: [[.26, .3], [.76, .24], [.76, .68]], 2: [[.27, .3], [.77, .46]], 3: [[.26, .63], [.76, .7]] } },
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
    { id: 'trac', color: '#FF2850', power: 'heal',   move: 'heal',  ru: 'Trac · лечит KAI',             en: 'Trac · heals KAI' },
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
    // 03.12 (владелец: «боссов поинтереснее, из мира криптовалют»): мемы и архетипы крипты — без реальных людей, лиц, имён и логотипов.
    // say — фразы босса (в начале боя и при ударе), trick — его механика против шариков (battle.js bossTurn).
    bear:   { ru: 'Медвежий рынок', en: 'Bear Market', short: { ru: 'Медведь', en: 'Bear' }, hp: 400, every: 3, hit: 17, trick: 'freeze',
              say: { ru: ['Зимуем. Лет пять.', 'Минус 80% — это скидка!', 'Шорт до нуля, бро.', 'Зимой даже лаги холоднее.', 'Я не злой, я просто медвежий.'], en: ['Winter is here. For 5 years.', '-80% is a discount!', 'Short it to zero, bro.', 'Even the lag is frozen.', 'Not evil. Just bearish.'] },
              tip: { ru: 'Замораживает 3 шарика. Лопни рядом — лёд треснет.', en: 'Freezes 3 tokens. Pop next to them to crack the ice.' } },
    whale:  { ru: 'Кит-манипулятор', en: 'Whale', short: { ru: 'Кит', en: 'Whale' }, hp: 420, every: 3, hit: 21, trick: 'eat', healPer: 8,
              say: { ru: ['Ваши ₿ — мои ₿.', 'Одна свеча — и вас нет.', 'Я двигаю цену. А ты?', 'Купил твою монету. Всю.', 'Плаваю по твоим стопам.'], en: ['Your ₿ is my ₿.', 'One candle and you’re gone.', 'I move the price. You?', 'Bought your coin. All of it.', 'I swim on your stop-losses.'] },
              tip: { ru: 'Глотает ₿-шарики и лечится ими. Не копи ₿ — бей сразу.', en: 'Swallows ₿ tokens to heal. Don’t hoard ₿ — strike fast.' } },
    rug:    { ru: 'Раг-пуллер', en: 'Rug Puller', short: { ru: 'Раг', en: 'Rug' }, hp: 470, every: 3, hit: 22, trick: 'shuffle',
              say: { ru: ['Ликвидность? Какая ликвидность?', 'Команда ушла в отпуск. Навсегда.', 'Дорожная карта? Сюрприз!', 'Ковёр мягкий, падать удобно.', 'Минт закрыт, пока!'], en: ['Liquidity? What liquidity?', 'The team is on vacation. Forever.', 'Roadmap? Surprise!', 'Soft rug, comfy fall.', 'Mint closed, bye!'] },
              tip: { ru: 'Утаскивает твой щит и перемешивает ряд.', en: 'Pulls the liquidity — your shield — and shuffles a row.' } },
    fud:    { ru: 'FUD-Лорд', en: 'FUD Lord', short: { ru: 'FUD', en: 'FUD' }, hp: 400, every: 3, hit: 18, trick: 'fog',
              say: { ru: ['Биткоин умер. Опять.', 'Я слышал, завтра запретят.', 'Источник? Мне так сказали.', 'Лайк, если страшно.', 'Это не совет. Это страх.'], en: ['Bitcoin is dead. Again.', 'I heard they ban it tomorrow.', 'Source? Trust me bro.', 'Like if you’re scared.', 'Not advice. Just fear.'] },
              tip: { ru: 'Туман страха прячет шарики. Лопай рядом — туман уйдёт.', en: 'Fog of fear hides tokens. Pop next to them to clear it.' } },
    gas:    { ru: 'Монстр Газа', en: 'Gas Monster', short: { ru: 'Газ', en: 'Gas' }, hp: 400, every: 2, hit: 9, trick: 'gas', fee: 2,
              say: { ru: ['Комиссия 500 сат/байт!', 'Каждый ход — плати мне.', 'Ждём блок… ещё ждём…', 'Мемпул полон, как я.', 'Ускорить? Ещё 500 сат!'], en: ['Fee: 500 sat/vB!', 'Every move — pay me.', 'Waiting for a block… still…', 'Mempool’s full. Like me.', 'Speed up? +500 sats!'] },
              tip: { ru: 'Каждый твой ход сжигает 2 HP газом. Бей быстро, лечись Trac.', en: 'Each of your moves burns 2 HP in gas. Be quick, heal with Trac.' } },
    paper:  { ru: 'Бумажные Руки', en: 'Paper Hands', short: { ru: 'Бумажка', en: 'Paper' }, hp: 360, every: 3, hit: 15, trick: 'paper',
              say: { ru: ['Продаю всё! Это дно!', 'А-а-а, минус 2%! Сливаю!', 'Купил на хаях, продал на лоях.', 'Я не паникую, ТЫ паникуешь!', 'Бро, оно падает?!'], en: ['Selling everything! This is the bottom!', 'Aaah, -2%! Dumping!', 'Bought the top, sold the bottom.', 'I’m not panicking, YOU are!', 'Bro, is it dumping?!'] },
              tip: { ru: 'В панике сливает твой суперудар (−35%) и полщита. Жми СУПЕР вовремя.', en: 'Panic-dumps your super (−35%) and half your shield. Use SUPER in time.' } },
    pump:   { ru: 'Памп-н-Дамп', en: 'Pump & Dump', short: { ru: 'Памп', en: 'Pump' }, hp: 380, every: 3, hit: 16, trick: 'pump', dump: 12, heal: 20,
              say: { ru: ['To the moon! …и обратно.', 'Иксы гарантирую!', 'Билет на Луну — со скидкой 99%.', 'Это не памп, это сигнал!', 'Ты зашёл? Всё, я вышел.'], en: ['To the moon! …and back.', 'Guaranteed 100x!', 'Moon ticket — 99% off.', 'Not a pump, a signal!', 'You’re in? Cool, I’m out.'] },
              tip: { ru: 'Чередует: памп — лечится, дамп — бьёт сильно. К дампу держи щит TAP.', en: 'Pump: heals. Dump: hits hard. Keep TAP shield for the dump.' } },
    bridge: { ru: 'Хакер Моста', en: 'Bridge Hacker', short: { ru: 'Хакер', en: 'Hacker' }, hp: 400, every: 3, hit: 16, trick: 'hack', breaks: 1, steal: 10,
              say: { ru: ['Мост? Был мост.', 'Спасибо за аудит, лол.', 'Твой мост — мой выход.', 'Пароль 1234? Серьёзно?', 'Смарт-контракт, а код не очень.'], en: ['Bridge? There was a bridge.', 'Thanks for the audit, lol.', 'Your bridge is my exit.', 'Password 1234? Really?', 'Smart contract, not-so-smart code.'] },
              tip: { ru: 'Через ход крадёт добычу (−10 ₿P), ломает спецшарик и бьёт на ход раньше.', en: 'Every other turn steals loot (−10 ₿P), breaks a special and strikes a turn earlier.' } },
    liq:    { ru: 'Ликвидатор x100', en: 'Liquidator x100', short: { ru: 'Ликвидатор', en: 'Liquidator' }, hp: 480, every: 4, hit: 27, trick: 'margin',
              say: { ru: ['Плечо x100? Обожаю.', 'Маржин-колл, дружок.', 'Одна свеча — и ты в нуле.', 'Стоп-лосс? Не слышал.', 'Больше плеча — больше веселья.'], en: ['x100 leverage? I love it.', 'Margin call, buddy.', 'One wick and you’re zero.', 'Stop-loss? Never heard of it.', 'More leverage, more fun.'] },
              tip: { ru: 'Бьёт редко, но когда у KAI меньше 40% HP — удар ×2 (маржин-колл). Держи HP высоким.', en: 'Hits rarely, but when KAI is below 40% HP, his hit doubles (margin call). Keep HP high.' } },
    brrr:   { ru: 'Печатный Станок BRRR', en: 'Money Printer BRRR', short: { ru: 'BRRR', en: 'BRRR' }, hp: 620, every: 3, hit: 20, trick: 'print', heal: 12,
              art: 'boss-brrr-v2',   // v17: долларовый «станок фиата» — включить, когда появится media/art/boss-brrr-v2.webp (kai_art → kai_cut)
              say: { ru: ['BRRRRRRR!', 'Напечатаю ещё. И ещё.', 'Инфляция? Это фича!', 'Печатаю быстрее, чем ты тапаешь.', 'Твои сбережения? Мило.'], en: ['BRRRRRRR!', 'I’ll print more. And more.', 'Inflation? It’s a feature!', 'I print faster than you tap.', 'Your savings? Cute.'] },
              tip: { ru: 'Финальный босс: печатает купюры (3 шарика в бумаге) и лечится. Лопай рядом.', en: 'Final boss: prints cash over 3 tokens and heals. Pop next to them.' } },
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
    // 03.12 v12: боссы выбираются свободно — boss (башня) + arenas (арены на карте главы), в любом порядке.
    // Станок BRRR (башня главы 3) открывается, когда побеждены все остальные (final).
    { id: 1, ru: 'Генезис',        en: 'Genesis',      boss: 'bear',  arenas: ['fud', 'gas', 'paper'], gate: null,  goal: [6, 8, 10, 12, 14, 16, 18] },
    { id: 2, ru: '1-й халвинг',    en: '1st Halving',  boss: 'whale', arenas: ['pump', 'bridge'],      gate: 'tg',  goal: [10, 12, 14, 16, 18, 20, 22] },
    { id: 3, ru: 'Bitmap-город',   en: 'Bitmap City',  boss: 'brrr',  arenas: ['rug', 'liq'],          gate: 'ch2', goal: [12, 14, 16, 18, 20, 22, 24], final: true },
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
      ['Чем известен блок № 840 000?', ['блок 4-го халвинга', 'первый блок', 'последний блок'], 0],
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
      ['What is block 840,000 known for?', ['the 4th halving block', 'the first block', 'the last block'], 0],
      ['What do you need to own bitcoin?', ['your wallet keys', 'a passport', 'a bank account'], 0],
      ['TAP and Trac are built on top of…', ['Bitcoin', 'email', 'the cloud'], 0],
    ],
  },
  // Сундук главы: за первую победу над боссом главы (сверх очков главы)
  chest: { bombs: 2, superStart: 50 },
  // Босс дня: зависит от сети и рынка (mempool.space комиссии, CoinGecko 24 ч); 5 бесплатных боёв в день
  daily: { fights: 5, win: 50, gasFee: 25, bearPct: -3, pumpPct: 5, rotate: ['fud', 'rug', 'paper', 'whale', 'bridge', 'liq'], weekend: 'brrr' },   // 03.12: по выходным — финальный Станок BRRR
  // каждые N ₿-блоков из забегов = +1 ₿-бомба в начале боя (максимум max)
  // v16: max 3 → 2; fromGold — сколько зарядов даёт 1 золотая монета бонус-забега (app.js finishHunt: в забеге заряд только от золота)
  charge: { per: 5, max: 2, fromGold: 2 },
  // 03.12: добыча боя — сокровища (золотые шарики, шанс на новый шарик, не больше goldMax на поле), ₿P за каскад, криты
  loot: { gold: 15, combo: 2, goldChance: 0.035, goldMax: 2, crit: 0.1, critMul: 1.5 },
  // серия побед над боссами подряд: каждая следующая победа +10% к награде, до +50%; поражение сбрасывает
  // v16: chest — +5% к шансу сундука за ступень серии; lose — сколько ступеней снимает поражение (было: вся серия); rareAt — гарантированный редкий на N-й победе подряд
  streak: { step: 0.1, max: 5, chest: 0.05, lose: 2, rareAt: 5 },
  // карта-бонус после победы: 3 рубашкой вверх, выбираешь одну (w — вес, чем больше, тем чаще)
  cards: [
    { id: 'bomb',   w: 5, v: 1,  icon: '💣', ru: '₿-бомба в следующем бою', en: '₿ bomb for the next fight' },
    { id: 'shield', w: 5, v: 15, icon: '🛡', ru: 'Щит 15 в следующем бою',  en: '15 shield for the next fight' },
    { id: 'super',  w: 4, v: 40, icon: '⚡', ru: 'Суперудар заряжен на 40%', en: 'Super charged to 40%' },
    { id: 'pts',    w: 6, v: 40, icon: '₿', ru: '+40 ₿P',                   en: '+40 ₿P' },
    { id: 'jack',   w: 1, v: 150, icon: '👑', ru: 'ДЖЕКПОТ +150 ₿P',         en: 'JACKPOT +150 ₿P' },
  ],
  // v14 (03.12): редкие токены движухи — падают за победу и из сундуков (иконка: логотип из media/logos или знак)
  rare: [
    { id: 'trac',  ru: 'Trac',     en: 'Trac',     logo: 'trac' },
    { id: 'tap',   ru: 'TAP',      en: 'TAP',      logo: 'tap' },
    { id: 'gator', ru: 'Gator',    en: 'Gator',    sign: '🐊', color: '#3CFF8A' },
    { id: 'ord',   ru: 'Ordinals', en: 'Ordinals', logo: 'ord' },
  ],
  // скины KAI: цвет подсветки и оттенок спрайта; need — сколько боссов победить, chest — выпадает из сундука
  // скины KAI: цвет подсветки и оттенок спрайта.
  // v16: открываются по числу ПОБЕД (wins, считаются все победы: боссы, повторы, Босс дня) — need (боссов) оставлен для app.js v15, пока не перешёл на wins.
  // how — особое условие: chest — из сундука; brrr2 — победа над BRRR на уровне 2; day7 — 7-й день входа (1-й цикл); stars — звёзд боссов; rareSet — по N каждого редкого токена
  skins: [
    { id: 'base',   col: null,      need: 0, wins: 0,  ru: 'Классика',     en: 'Classic' },
    { id: 'gold',   col: '#FFC400', need: 3, wins: 10, ru: 'Золотой',      en: 'Gold' },
    { id: 'neon',   col: '#00F0FF', need: 6, wins: 30, ru: 'Неон',         en: 'Neon' },
    { id: 'magma',  col: '#FF4A1A', chest: 1, how: 'chest', ru: 'Магма',   en: 'Magma' },
    { id: 'shadow', col: '#3DFF8A', need: 9, how: 'brrr2', ru: 'Тень Станка',  en: 'Printer Shadow' },
  ],
  // v16: новые скины — app.js добавляет их к skins, когда перейдёт на wins/how (до этого не показывать: у них нет need)
  skinsMore: [
    { id: 'satoshi',  col: '#FF9A1F', how: 'day7',    ru: 'Сатоши',   en: 'Satoshi',  hint: { ru: '7-й день входа подряд', en: '7th check-in day in a row' } },
    { id: 'halving',  col: '#FF2BD6', how: 'stars', v: 30, ru: 'Халвинг', en: 'Halving', hint: { ru: 'собери 30 звёзд боссов', en: 'collect 30 boss stars' } },
    { id: 'ordinata', col: '#B16CFF', how: 'rareSet', v: 10, ru: 'Ордината', en: 'Ordinata', hint: { ru: 'по 10 каждого редкого токена', en: '10 of each rare token' } },
    // 06.12 магазин (market.js, shop.json): shop — за Ядра или Stars, pass — награда пропуска сезона
    { id: 'cobalt',   col: '#2F6BFF', how: 'shop', ru: 'Кобальт',    en: 'Cobalt' },
    { id: 'chrome',   col: '#D9E6F2', how: 'shop', ru: 'Хром',       en: 'Chrome' },
    { id: 'city',     col: '#00FFC6', how: 'pass', ru: 'Неон-город', en: 'Neon City' },
    // 06.12 Витрина (arsenal.js) — за ₿P и редкие токены; в бою свой эффект (fighters.js, SKIN_FX)
    { id: 'miner',    col: '#FFB02E', how: 'shop', ru: 'Майнер',      en: 'Miner' },
    { id: 'ninja',    col: '#B0123C', how: 'shop', ru: 'Киберниндзя', en: 'Cyber ninja' },
    { id: 'whaler',   col: '#1FA8FF', how: 'shop', ru: 'Кит-охотник', en: 'Whale hunter' },
  ],

  // сундук: что внутри (w — вес)
  chest2: [
    { id: 'pts',   w: 5, v: [60, 150] }, { id: 'boost', w: 3 }, { id: 'rare', w: 4, v: 3 }, { id: 'skin', w: 1 },   // v16: ₿P 40–120 → 60–150, rare вес 3 → 4
  ],
  // бонус-забег 30 с в Хранилище биткоинов: билет за каждую победу, бесплатно — раз в freeHours часов
  // v16: ticketsMax — больше билетов не копится; ticketFor — за что дают билет (первая победа над боссом и первая победа дня, а не каждая);
  // chestTries/chestChance — сундук в забеге (world.js vaultPlay); fud — штраф, оглушение, скорость, первый FUD на секунде; stars — ₿P забега на ★1–3
  bonus: { time: 30, freeHours: 4, ticketsMax: 2, ticketFor: ['firstBoss', 'firstDaily'], chestTries: 1, chestChance: 0.5,
           fud: { pts: -5, stun: 0.6, speed: 3.4, first: 5 }, stars: [25, 40, 60], combo: { win: 1.5, max: 4 } },

  // v16: порядок боссов в выборе (от лёгкого к тяжёлому) и сложность ★1–5 для метки на карточке
  order: ['gas', 'paper', 'fud', 'bear', 'pump', 'whale', 'bridge', 'rug', 'liq', 'brrr'],   // app.js (отдел UI) читает BRAND.order
  bossTier: { gas: 1, paper: 1, fud: 2, bear: 2, pump: 3, whale: 3, bridge: 3, rug: 4, liq: 4, brrr: 5 },
  // v16: звёзды босса (1–3): ★ победа · ★★ победа с HP KAI ≥ hpPct · ★★★ победа за ≤ moves ходов (звёзды копятся, лучший результат);
  // goals — награды за сумму звёзд (из 30); lvl2 — уровень 2 босса открывается после ★★★: hp ×, hit ×, награда за победу
  bossStars: { hpPct: 0.5, moves: 16,
               goals: [ { n: 10, chests: 1 }, { n: 20, chests: 2, pts: 500 }, { n: 30, skin: 'halving' } ],
               lvl2: { hp: 1.2, hit: 1.1, pts: 60, rare: 1 } },
  // v16: награды входа дня (7 дней по кругу; skin — только в 1-м цикле). Заменяет reward.daily (числа оставлены для app.js v15)
  daily7: [ { pts: 20 }, { pts: 30 }, { chests: 1, gems: 1 }, { pts: 50 }, { rare: 2 }, { pts: 80 }, { chests: 2, pts: 100, gems: 5, skin: 'satoshi' } ],   // 06.12: + Ядра (market.js)
  // v16: Босс дня — первая победа дня: сундук + ₿P (daily.win) и сразу ★★★ этому боссу; streakAt — награда за N дней Босса дня подряд
  dailyBoss: { chests: 1, stars: 3, streakAt: { 3: { chests: 1 }, 7: { chests: 2, rare: 3 } } },
  // v16: шанс сундука за повторную победу (было 0,25 в app.js afterFight)
  chestRepeat: 0.15,
  // v16: Мастерская KAI — 4 прокачки × 5 уровней. cost — ₿P за уровень 1…5; rare — сколько редких токенов вида rare нужно для уровня;
  // v — значение на уровнях 0…5, уходит в createBattle(opt): kaiMax (HP), healK (×лечение Trac), shieldMax (потолок щита TAP), superK (×заряд Ordinals)
  upgrades: {
    cost: [150, 300, 600, 1200, 2400],
    rareNeed: [2, 4, 8, 12, 16],
    list: [
      { id: 'hull',   opt: 'kaiMax',    rare: 'gator', v: [100, 110, 120, 130, 140, 150], ru: 'Корпус',      en: 'Hull',     sub: { ru: 'HP KAI', en: 'KAI HP' } },
      { id: 'trac',   opt: 'healK',     rare: 'trac',  v: [1, 1.25, 1.5, 1.75, 2, 2.25],   ru: 'Нода Trac',   en: 'Trac node', sub: { ru: 'лечение Trac', en: 'Trac healing' } },
      { id: 'tap',    opt: 'shieldMax', rare: 'tap',   v: [30, 35, 40, 45, 50, 55],        ru: 'Щит TAP',     en: 'TAP shield', sub: { ru: 'предел щита', en: 'shield cap' } },
      { id: 'ord',    opt: 'superK',    rare: 'ord',   v: [1, 1.15, 1.3, 1.45, 1.6, 1.75], ru: 'Заряд Ordinals', en: 'Ordinals charge', sub: { ru: 'заряд суперудара', en: 'super charge' } },
    ],
  },
};
// v17 (отдел арта): путь к картинке босса — одно место для игры и эфира. Поле art у босса (имя файла без .webp) переопределяет boss-<id>.
// v25: пиксельные спрайты боссов (media/px, 112×112, палитра ORD32) — бой, карта, сюжет и меню в одном стиле; ?pix=0 — прежние картинки
const PIXQ = new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('pix');
export const bossArt = (id) => (PIXQ === '0' ? `media/art/${BRAND.bosses[id]?.art || 'boss-' + id}.webp` : `media/px/boss-${id}.png`);
export default BRAND;
