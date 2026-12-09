// Бой с боссом «значки» (три в ряд, 7×7) — шаг 3 концепта, 30.11.
// Шарики-логотипы (brand.js → tokens): ₿ урон ×2, DMT-NAT пинок ×1,5, TAP щит, Trac лечит, Ordinals копит суперудар.
// 01.12: каждый сбор сообщает сцене файтинга (fighters.js) через opt.onStrike — герой бьёт, каскады идут комбо.
// 4 в ряд → Мартышка-майнер (чистит ряд), 5 → Сат-кот (чистит цвет), угол L/T → Глитч-кукла (взрыв 3×3).
// ₿-бомбы — заряды из забегов (каждые 5 блоков). Босс ходит раз в N ходов и включает свою фишку.
import { BRAND } from './brand.js';
import { tile, TOKEN_IDS, PIX, pixBuffer, pixBlit, pixDown } from './tokens.js';

const N = 7;
const VOX = BRAND.art?.arena === 'vox' && new URLSearchParams(location.search).get('arena') !== 'ring';
const SPECIAL = { ape: 1, cat: 1, puppet: 1, bomb: 1 };
const rnd = (n) => (Math.random() * n) | 0;
const ease = (x) => 1 - (1 - x) * (1 - x);
// 03.12: качество под телефон — если 1,5 с подряд кадры дольше 21 мс (<48 к/с), чёткость холстов боя снижается 2 → 1,5 → 1,2
// (fighters.js берёт тот же QL.cap). ?q=low — сразу низкое.
// v19 (05.12): холсты в полную плотность экрана, до 3 (было не выше 2 и падало до 1,2 — «мыло»); только если кадры правда тормозят — по шагу 0,5 вниз, не ниже 1,5
export const QL = window.__bhq ||= { cap: new URLSearchParams(location.search).get('q') === 'low' ? 1.5 : 3, slow: 0, gen: 0 };

export function createBattle(canvas, opt) {
  const boss = BRAND.bosses[opt.boss];
  // 03.12 баланс: бой должен быть напряжённым — у босса больше здоровья, бьёт сильнее, щит и лечение скромнее (BRAND.balance)
  // v16: каскад ×(1 + 0,3 за ступень), потолок ×2,2 (BRAND.balance); Мастерская KAI — opt.kaiMax / healK / shieldMax / superK (по умолчанию как раньше)
  const BAL = Object.assign({ hp: 1.05, hit: 1.6, heal: 2, shield: 2, shieldMax: 30, cascade: 0.3, cascadeMax: 2.2 }, BRAND.balance || {});
  if (opt.healK) BAL.heal *= opt.healK; if (opt.shieldMax) BAL.shieldMax = opt.shieldMax;
  if (opt.bossHpK) BAL.hp *= opt.bossHpK; if (opt.bossHitK) BAL.hit *= opt.bossHitK;   // v16: уровень 2 босса (BRAND.bossStars.lvl2)
  // v16 QA: числа из сохранения (усилители, Мастерская) могут быть строкой/NaN — тогда бой не кончался (щит/HP = NaN). Чиним на входе
  const num = (x, d) => (x != null && x !== '' && Number.isFinite(+x) ? +x : d);
  for (const k of ['heal', 'shieldMax', 'hp', 'hit']) if (!(BAL[k] > 0)) BAL[k] = ({ heal: 2, shieldMax: 30, hp: 1.05, hit: 1.6 })[k];
  const EMAX = 5, BSUP = 34, BSUPK = 1.8;   // v18: заряд пульта, ярость босса за ход, сила его супер-удара
  const SUPK = num(opt.superK, 1) || 1, KMAX = Math.max(1, Math.round(num(opt.kaiMax, 100)));
  const S = {
    bossHp: Math.round(boss.hp * BAL.hp), bossMax: Math.round(boss.hp * BAL.hp), kaiHp: KMAX, kaiMax: KMAX, shield: Math.max(0, num(opt.shield, 0)), superP: Math.min(100, Math.max(0, num(opt.superStart, 0))),
    moves: 0, toBoss: boss.every + (opt.extraTurn || 0), dbl: opt.dbl || 0,   // 06.12 витрина: «Лишний ход», «Двойной урон»
    over: null, combo: 0, dealt: 0, popped: {}, made: {},
    loot: 0, gold: 0, crits: 0, maxCombo: 0,   // 03.12: ₿P за бой (сокровища + комбо), криты, лучший каскад
    // v18 (05.12, владелец: «комбинации кнопками, супер-удар, фаталити»): заряд ⚡ для ударов с пульта ✊/🦵 (копится сборами),
    // ярость босса (0–100, +BSUP за его ход) — на 100 босс бьёт своим супер-ударом; приёмы с пульта и комбо-рецепты — combo.js
    energy: Math.min(EMAX, 2), bossSup: 0, padHits: 0, combos: 0,
  };
  const LOOT = BRAND.loot || { gold: 15, combo: 3, goldChance: 0.035, goldMax: 2, crit: 0.1, critMul: 1.5 };
  // v20: пиксельный режим (8-bit) — поле рисуется в буфер pb, потом палитра и увеличение целым масштабом
  const g0 = canvas.getContext('2d'); let g = g0, pb = null, RS = 1;
  let W = 0, cell = 0, dpr = 1, boardBg = null;
  // фон поля в стиле комикса: тёмно-синяя страница с точечным растром, клетки — скруглённые плашки с контуром
  function comicBoard() {
    const c = document.createElement('canvas'); c.width = c.height = Math.round(W * dpr); const b = c.getContext('2d'); b.scale(dpr, dpr);
    if (VOX) {   // 03.12 по референсу владельца: чёрное поле, клетки — торцы тёмных кубов с неоновой кромкой циан
      b.fillStyle = '#04050a'; b.fillRect(0, 0, W, W);
      const gl = b.createRadialGradient(W / 2, 0, 0, W / 2, 0, W); gl.addColorStop(0, 'rgba(255,90,20,.16)'); gl.addColorStop(1, 'rgba(255,90,20,0)'); b.fillStyle = gl; b.fillRect(0, 0, W, W);
      for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) {
        const x = q * cell + cell * 0.05, y = r * cell + cell * 0.05, w = cell * 0.9, d = cell * 0.08;
        b.fillStyle = '#07090f'; b.fillRect(x, y + w - d, w, d);                                   // грань куба снизу
        b.fillStyle = (r + q) % 2 ? '#121722' : '#161c29'; b.fillRect(x, y, w, w - d);              // торец
        b.fillStyle = 'rgba(255,255,255,.05)'; b.fillRect(x, y, w, cell * 0.04);
        b.strokeStyle = 'rgba(0,240,255,.13)'; b.lineWidth = 6; b.beginPath(); b.moveTo(x, y + w); b.lineTo(x + w, y + w); b.stroke();
        b.strokeStyle = 'rgba(63,246,255,.75)'; b.lineWidth = 1.2; b.beginPath(); b.moveTo(x + 1, y + w - 0.5); b.lineTo(x + w - 1, y + w - 0.5); b.stroke();
        b.strokeStyle = 'rgba(0,240,255,.16)'; b.lineWidth = 1; b.strokeRect(x + 0.5, y + 0.5, w - 1, w - 1);
      }
      return c;
    }
    b.fillStyle = '#1b2a4a'; b.fillRect(0, 0, W, W);
    b.fillStyle = 'rgba(255,255,255,.07)'; const st = Math.max(5, cell / 7);
    for (let y = 0; y < W; y += st) for (let x = (y / st) % 2 ? st / 2 : 0; x < W; x += st) { b.beginPath(); b.arc(x, y, st * 0.18, 0, Math.PI * 2); b.fill(); }
    for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) {
      const x = q * cell + cell * 0.06, y = r * cell + cell * 0.06, w = cell * 0.88;
      b.fillStyle = (r + q) % 2 ? '#263a62' : '#2d4570'; b.strokeStyle = '#0B0620'; b.lineWidth = Math.max(1.5, cell * 0.035);
      b.beginPath(); b.roundRect ? b.roundRect(x, y, w, w, cell * 0.16) : b.rect(x, y, w, w); b.fill(); b.stroke();
    }
    return c;
  }
  let grid = [];               // grid[r][c] = { t, ice, y (анимация падения), pop (0..1), id }
  let sel = null, busy = false, hint = null, idle = 0, fx = [], shake = 0, flash = 0;
  let uid = 0;
  const cellOf = (t) => ({ t, ice: 0, y: 0, pop: 0, id: ++uid, sx: 0, sy: 0, land: 0, gold: 0 });
  // 03.12: частицы поля (осколки шариков), лучи спецфигур, ударные кольца — лёгкие: fillRect/линии, максимум 140
  let bp = [], beams = [];
  const tokCol = (t) => BRAND.tokens.find((x) => x.id === t)?.color || (t === 'bomb' ? '#FF2BD6' : '#FFD34D');
  function shards(r, c, col, n = 6, sp = 1) {
    const x = (c + 0.5) * cell, y = (r + 0.5) * cell;
    for (let i = 0; i < n && bp.length < 140; i++) {
      const a = Math.random() * Math.PI * 2, v = (60 + Math.random() * 160) * sp * (cell / 50);
      bp.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80 * sp, col: i % 3 ? col : '#FFFFFF', t: 0, life: 0.35 + Math.random() * 0.3, s: cell * (0.07 + Math.random() * 0.07) });
    }
    beams.push({ k: 'ring', x, y, col, t: 0, life: 0.28 });
  }

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, QL.cap);
    W = canvas.clientWidth; cell = W / N;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(W * dpr);
    if (PIX.px) { pb = pixBuffer(canvas, dpr); pb.q.imageSmoothingEnabled = false; RS = pb.rs; } else { pb = null; RS = dpr; }
  }
  // начальное поле без готовых троек
  function fill() {
    grid = [];
    for (let r = 0; r < N; r++) {
      grid.push([]);
      for (let c = 0; c < N; c++) {
        let t; do { t = TOKEN_IDS[rnd(TOKEN_IDS.length)]; } while (
          (c >= 2 && grid[r][c - 1].t === t && grid[r][c - 2].t === t) || (r >= 2 && grid[r - 1][c].t === t && grid[r - 2][c].t === t));
        const x = cellOf(t); x.y = N + 1 + (N - r) * 0.15 + Math.random() * 0.5; grid[r].push(x);   // 03.12: y — сколько клеток над местом (раньше было со знаком минус, и шарики «всплывали» снизу)
      }
    }
    for (let i = 0; i < (opt.bombs || 0); i++) { const r = 2 + rnd(N - 2), c = rnd(N); grid[r][c].t = 'bomb'; }
    if (!findMove()) fill();
  }
  const color = (r, c) => { const x = grid[r]?.[c]; return x && !SPECIAL[x.t] ? x.t : null; };

  // все ряды 3+ (по горизонтали и вертикали)
  function runs() {
    const out = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N;) {
      const t = color(r, c); let e = c + 1; while (t && e < N && color(r, e) === t) e++;
      if (t && e - c >= 3) out.push({ t, cells: Array.from({ length: e - c }, (_, i) => [r, c + i]), h: 1 });
      c = e;
    }
    for (let c = 0; c < N; c++) for (let r = 0; r < N;) {
      const t = color(r, c); let e = r + 1; while (t && e < N && color(e, c) === t) e++;
      if (t && e - r >= 3) out.push({ t, cells: Array.from({ length: e - r }, (_, i) => [r + i, c]), h: 0 });
      r = e;
    }
    return out;
  }
  function swap(a, b) { const t = grid[a[0]][a[1]]; grid[a[0]][a[1]] = grid[b[0]][b[1]]; grid[b[0]][b[1]] = t; }
  function findMove() {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r2 = r + dr, c2 = c + dc; if (r2 >= N || c2 >= N) continue;
      if (grid[r][c].ice || grid[r2][c2].ice) continue;
      if (SPECIAL[grid[r][c].t] || SPECIAL[grid[r2][c2].t]) return [[r, c], [r2, c2]];
      swap([r, c], [r2, c2]); const ok = runs().length > 0; swap([r, c], [r2, c2]);
      if (ok) return [[r, c], [r2, c2]];
    }
    return null;
  }

  // все допустимые ходы с оценкой (сколько значков лопнет сразу) — для эфира: чат выбирает из 3
  function allMoves() {
    const out = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r2 = r + dr, c2 = c + dc; if (r2 >= N || c2 >= N) continue;
      if (grid[r][c].ice || grid[r2][c2].ice) continue;
      if (SPECIAL[grid[r][c].t] || SPECIAL[grid[r2][c2].t]) { out.push({ m: [[r, c], [r2, c2]], v: 9 }); continue; }
      swap([r, c], [r2, c2]); const rs = runs(); swap([r, c], [r2, c2]);
      if (rs.length) out.push({ m: [[r, c], [r2, c2]], v: rs.reduce((a, x) => a + x.cells.length, 0), t: rs[0].t });
    }
    return out;
  }
  let marks = [];   // [{ m, n }] — подсвеченные варианты с номерами

  // ---------- удары ----------
  function popCells(set, cascade) {
    // set: Map key→[r,c]; считаем силу по значкам
    let dmg = 0, heal = 0, sh = 0, sup = 0, special = null, gold = 0, crit = false;
    const mult = Math.min(BAL.cascadeMax, 1 + cascade * BAL.cascade), tokens = {}, cols = [];
    const SP_RANK = { cat: 4, puppet: 3, ape: 2, bomb: 1 };
    for (const [r, c] of set.values()) {
      const x = grid[r][c]; if (!x || x.pop) continue;
      x.pop = 0.001;
      const t = x.t; S.popped[t] = (S.popped[t] || 0) + 1;
      shards(r, c, tokCol(t), SPECIAL[t] ? 10 : 5, SPECIAL[t] ? 1.4 : 1);
      if (x.gold) { gold++; shards(r, c, '#FFD34D', 10, 1.3); fx.push({ txt: `+${LOOT.gold} ₿P`, x: (c + 0.5) * cell, y: (r + 0.3) * cell, t: 0, col: '#FFD34D', big: 1 }); }
      if (SPECIAL[t]) { if (!special || SP_RANK[t] > SP_RANK[special]) special = t; } else { tokens[t] = (tokens[t] || 0) + 1; cols.push([c, t]); }
      if (t === 'btc' || t === 'bomb') dmg += 6; else if (t === 'nat') dmg += 4.5; else dmg += 3;
      if (t === 'tap') sh += BAL.shield; if (t === 'trac') heal += BAL.heal; if (t === 'ord') sup += 7 * SUPK;
      // лёд рядом трескается
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const y = grid[r + dr]?.[c + dc]; if (y?.ice) y.ice = 0; if (y?.fog) y.fog = 0; }
    }
    dmg = Math.round(dmg * mult);
    // 03.12: крит ×1,5 — шанс 10% и +5% за каждую ступень каскада
    if (dmg && Math.random() < LOOT.crit + Math.min(cascade, 4) * 0.05) { crit = true; dmg = Math.round(dmg * LOOT.critMul); S.crits++; }
    // ₿P за бой: сокровища и каскады (×2 = +3, ×3 = +6 …) — копятся в S.loot, начисляются в конце боя
    const loot = gold * LOOT.gold + cascade * LOOT.combo; S.gold += gold; S.loot += loot; S.maxCombo = Math.max(S.maxCombo, cascade + 1);
    if (dmg && opt.dmgAdd) dmg += opt.dmgAdd;   // 06.12: Дрон-хешер
    if (dmg && S.dbl > 0) { dmg *= 2; S.dbl--; }   // 06.12: Двойной урон
    if (boss.trick === 'twin' && S.bossHp > S.bossMax * 0.51) dmg = Math.round(dmg * 0.5);   // 51%: пока у близнецов больше половины — урон вдвое меньше
    S.bossHp = Math.max(0, S.bossHp - dmg); S.dealt += dmg;
    S.kaiHp = Math.min(S.kaiMax, S.kaiHp + heal); S.shield = Math.min(BAL.shieldMax, S.shield + sh); S.superP = Math.min(100, S.superP + sup);
    S.energy = Math.min(EMAX, S.energy + 1);   // v18: каждый сбор (и каждая ступень каскада) — +1 заряд пульта
    opt.onStrike?.({ dmg, heal, sh, sup, cascade, tokens, special, cols, crit, gold, loot });
    if (cascade >= 1) { let cx = 0, cy = 0, n = 0; for (const [r, c] of set.values()) { cx += c; cy += r; n++; } if (n) fx.push({ txt: `×${cascade + 1}`, x: (cx / n + 0.5) * cell, y: (cy / n + 0.5) * cell, t: 0, col: cascade >= 3 ? '#FF2BD6' : '#00F0FF', big: 1 }); }
    if (dmg) { shake = Math.min(17, 4 + dmg / 6 + cascade * 2.5); opt.onHit?.(dmg, cascade); }   // v20: каждый каскад трясёт поле сильнее
    // 01.12: числа урона, щита и лечения теперь на сцене файтинга (fighters.js), не на поле
  }
  // действие спецфигуры: добавляет клетки в set
  function trigger(r, c, set, partnerColor) {
    const x = grid[r][c]; const k = (a, b) => a * N + b;
    if (x.t === 'ape') { for (let i = 0; i < N; i++) set.set(k(r, i), [r, i]); beams.push({ k: 'row', y: (r + 0.5) * cell, col: '#FFD34D', t: 0, life: 0.4 }); }
    else if (x.t === 'cat') {
      const col = partnerColor || TOKEN_IDS[rnd(TOKEN_IDS.length)];
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (grid[a][b].t === col) { set.set(k(a, b), [a, b]); beams.push({ k: 'zap', x: (c + 0.5) * cell, y: (r + 0.5) * cell, x2: (b + 0.5) * cell, y2: (a + 0.5) * cell, col: tokCol(col), t: 0, life: 0.45 }); }
      set.set(k(r, c), [r, c]);
    }
    else if (x.t === 'puppet' || x.t === 'bomb') { for (let a = r - 1; a <= r + 1; a++) for (let b = c - 1; b <= c + 1; b++) if (grid[a]?.[b]) set.set(k(a, b), [a, b]); beams.push({ k: 'blast', x: (c + 0.5) * cell, y: (r + 0.5) * cell, col: '#FF2BD6', t: 0, life: 0.45 }); shake = 12; }
    opt.onSpecial?.(x.t);
  }
  // цепочка: спецфигуры, попавшие в set, тоже срабатывают
  function expand(set) {
    const done = new Set(); let more = true;
    while (more) {
      more = false;
      for (const [key, [r, c]] of [...set]) if (SPECIAL[grid[r][c].t] && !done.has(key)) { done.add(key); trigger(r, c, set); more = true; }
    }
  }
  async function resolve(swapAt) {
    let cascade = 0;
    for (;;) {
      const rs = runs(); if (!rs.length) break;
      const set = new Map(); const makes = [];
      const count = new Map();
      for (const run of rs) for (const [r, c] of run.cells) { set.set(r * N + c, [r, c]); count.set(r * N + c, (count.get(r * N + c) || 0) + 1); }
      // спецфигуры: 5 → кот, 4 → мартышка, пересечение → кукла (рождаются на месте хода или в середине ряда)
      const used = new Set();
      for (const run of rs) {
        let at = run.cells.find(([r, c]) => swapAt && swapAt.some(([a, b]) => a === r && b === c)) || run.cells[run.cells.length >> 1];
        const cross = run.cells.find(([r, c]) => count.get(r * N + c) > 1);
        if (cross) at = cross;
        const key = at[0] * N + at[1]; if (used.has(key)) continue;
        const t = run.cells.length >= 5 ? 'cat' : cross ? 'puppet' : run.cells.length === 4 ? 'ape' : null;
        if (t) { used.add(key); makes.push([at, t]); }
      }
      expand(set);
      popCells(set, cascade);
      await anim(220, (k) => { for (const [r, c] of set.values()) if (grid[r][c].pop) grid[r][c].pop = k; });
      for (const [r, c] of set.values()) grid[r][c] = null;
      for (const [[r, c], t] of makes) { grid[r][c] = cellOf(t); S.made[t] = (S.made[t] || 0) + 1; opt.onMake?.(t); }
      await gravity();
      cascade++; S.combo = cascade; swapAt = null;
      if (S.bossHp <= 0) break;
    }
    return cascade;
  }
  async function gravity() {
    for (let c = 0; c < N; c++) {
      let w = N - 1;
      for (let r = N - 1; r >= 0; r--) if (grid[r][c]) { const x = grid[r][c]; if (w !== r) { x.y = w - r; grid[w][c] = x; grid[r][c] = null; } w--; }
      for (let r = w, k = 1; r >= 0; r--, k++) { const x = cellOf(TOKEN_IDS[rnd(TOKEN_IDS.length)]); x.y = (w + 1) + k * 0.15; if (Math.random() < LOOT.goldChance && goldOn() < LOOT.goldMax) x.gold = 1; grid[r][c] = x; }
    }
    await fall();
  }
  const goldOn = () => { let n = 0; for (const row of grid) for (const x of row) if (x?.gold) n++; return n; };
  // 03.12: падение с ускорением (как под силой тяжести), волна по столбцам и «пружинка» при приземлении
  async function fall(base = 90, per = 60) {
    const start = grid.map((row) => row.map((x) => x.y));
    const T = (d, c) => d > 0 ? base + per * Math.sqrt(d) + c * 12 : 0;
    let max = 0; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) max = Math.max(max, T(start[r][c], c));
    if (!max) return;
    await anim(max, (k) => {
      const ms = k * max;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const d = start[r][c]; if (d <= 0) continue; const x = grid[r][c];
        const q = Math.min(1, ms / T(d, c)); x.y = d * (1 - q * q);
        if (q >= 1 && !x.landed) { x.landed = 1; x.land = Math.min(1, 0.4 + d * 0.15); }
      }
    });
    for (const row of grid) for (const x of row) { x.y = 0; x.landed = 0; }
  }
  function anim(ms, f) {
    return new Promise((res) => { const t0 = performance.now(); const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); f(k); if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
  }

  // ---------- ход игрока ----------
  async function tryMove(a, b) {
    if (busy || S.over) return;
    const A = grid[a[0]][a[1]], B = grid[b[0]][b[1]];
    if (A.ice || B.ice) { opt.onToast?.('ice'); return; }
    busy = true; hint = null; idle = 0; sel = null; opt.onSwap?.();
    await slide(a, b); swap(a, b);
    const spA = SPECIAL[A.t], spB = SPECIAL[B.t];
    if (spA || spB) {
      // спецфигура + сосед: срабатывает сразу (кот берёт цвет соседа)
      const set = new Map();
      if (spA) trigger(b[0], b[1], set, B.t); if (spB) trigger(a[0], a[1], set, A.t);
      expand(set); popCells(set, 0);
      await anim(220, (k) => { for (const [r, c] of set.values()) if (grid[r][c].pop) grid[r][c].pop = k; });
      for (const [r, c] of set.values()) grid[r][c] = null;
      await gravity(); await resolve(null);
    } else if (!runs().length) {
      await slide(a, b); swap(a, b); busy = false; opt.onToast?.('nomatch'); return;
    } else await resolve([a, b]);
    S.moves++; S.toBoss--;
    if (boss.fee && !S.over) { S.kaiHp = Math.max(0, S.kaiHp - boss.fee); opt.onFee?.(boss.fee); }   // Монстр Газа: каждый ход сжигает HP
    if (S.bossHp <= 0) { await opt.waitStage?.(2500); return end('win'); }   // v16: сцена доигрывает удары, потом добивание
    if (S.toBoss <= 0) { await opt.waitStage?.(2500); await bossTurn(); }   // v16: серия KAI не обрывается ходом босса
    if (S.kaiHp <= 0) return end('lose');
    if (!findMove()) { opt.onToast?.('shuffle'); fill(); }
    busy = false; opt.onState?.(S);
  }
  async function slide(a, b) {
    const A = grid[a[0]][a[1]], B = grid[b[0]][b[1]];
    const dx = b[1] - a[1], dy = b[0] - a[0];
    await anim(140, (k) => { A.sx = dx * ease(k); A.sy = dy * ease(k); B.sx = -dx * ease(k); B.sy = -dy * ease(k); });
    A.sx = A.sy = B.sx = B.sy = 0;
  }
  async function bossTurn() {
    S.toBoss = boss.every;
    const sup = S.bossSup >= 100;   // v18: ярость полна — супер-удар босса (сцена: затемнение, имя приёма, камера на босса), урон ×1,8
    if (sup) { S.bossSup = 0; opt.onState?.(S); opt.onBoss?.('super'); await anim(1300, () => {}); }
    else { opt.onBoss?.('attack'); await anim(500, () => {}); }   // v14: босс успевает добежать/долететь до KAI своим приёмом
    S.turns = (S.turns || 0) + 1;
    let hit = Math.round((boss.trick === 'pump' ? (S.turns % 2 ? 6 : boss.hit + (boss.dump ?? 12)) : boss.hit) * BAL.hit);   // памп-н-дамп: слабый / сильный удар по очереди
    if (sup) hit = Math.round(hit * BSUPK);
    else S.bossSup = Math.min(100, S.bossSup + BSUP);
    if (S.rage) hit = Math.round(hit * S.rage);
    if (boss.trick === 'margin' && S.kaiHp < S.kaiMax * 0.4) { hit *= 2; opt.onBoss?.('margin'); }   // ликвидатор: маржин-колл — удар ×2 при HP < 40%   // 30.11: «опасный бой» эфира (stream.js) — босс в ярости; в игре S.rage нет
    const blocked = Math.min(S.shield, hit); S.shield -= blocked; hit -= blocked;
    S.kaiHp = Math.max(0, S.kaiHp - hit); flash = 1; opt.onBossHit?.(hit, blocked);
    if (opt.regen && S.kaiHp > 0) S.kaiHp = Math.min(S.kaiMax, S.kaiHp + opt.regen);   // 06.12: Дрон-медик
    if (boss.trick === 'freeze') {
      const free = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!grid[r][c].ice && !SPECIAL[grid[r][c].t]) free.push([r, c]);
      for (let i = 0; i < 3 && free.length; i++) { const [r, c] = free.splice(rnd(free.length), 1)[0]; grid[r][c].ice = 1; }
      opt.onBoss?.('freeze');
    } else if (boss.trick === 'eat') {
      const btc = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (grid[r][c].t === 'btc') btc.push([r, c]);
      const eat = btc.sort(() => Math.random() - 0.5).slice(0, 3);
      if (eat.length) {
        await anim(240, (k) => { for (const [r, c] of eat) grid[r][c].pop = k; });
        for (const [r, c] of eat) grid[r][c] = null; await gravity();
        const h = eat.length * (boss.healPer ?? 8); S.bossHp = Math.min(S.bossMax, S.bossHp + h);
        fx.push({ txt: `+${h}`, x: W / 2, y: 0, t: 0, col: '#3CFF8A' }); opt.onBoss?.('eat');
        await resolve(null);
      }
    } else if (boss.trick === 'gas' || boss.trick === 'lock') {
      // газ-гоблин: 2 значка в облаке газа; регулятор: опечатывает 4 значка в одном ряду (снимается, если лопнуть рядом)
      const cells = [];
      if (boss.trick === 'lock') { const r = 1 + rnd(N - 2), c0 = rnd(N - 3); for (let c = c0; c < c0 + 4; c++) if (!SPECIAL[grid[r][c].t]) cells.push([r, c]); }
      else { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!grid[r][c].ice && !SPECIAL[grid[r][c].t]) cells.push([r, c]); cells.sort(() => Math.random() - 0.5).splice(2); }
      for (const [r, c] of cells) grid[r][c].ice = boss.trick === 'gas' ? 2 : 3;
      opt.onBoss?.(boss.trick);
    } else if (boss.trick === 'fog') {
      // FUD-Лорд: туман страха — 5 значков скрыты (цвет не виден, но собираются как обычно); лопни рядом — туман уйдёт
      const cells = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!grid[r][c].fog && !SPECIAL[grid[r][c].t]) cells.push([r, c]);
      cells.sort(() => Math.random() - 0.5).slice(0, 5).forEach(([r, c]) => { grid[r][c].fog = 1; });
      opt.onBoss?.('fog');
    } else if (boss.trick === 'paper') {
      // Бумажные Руки: паника — сливает 35% суперудара и половину щита
      S.superP = Math.max(0, S.superP - 35); S.shield = Math.floor(S.shield / 2); opt.onBoss?.('paper');
    } else if (boss.trick === 'hack' && S.turns % 2) {
      // Хакер Моста: крадёт 10 ₿P добычи, ломает спецшарики (boss.breaks, v16: 1), следующий удар — на ход раньше; v16: взлом через ход (1-й, 3-й, 5-й…)
      S.loot = Math.max(0, S.loot - (boss.steal ?? 10));
      const sp = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (SPECIAL[grid[r][c].t]) sp.push([r, c]);
      for (const [r, c] of sp.sort(() => Math.random() - 0.5).slice(0, boss.breaks ?? 2)) { grid[r][c] = cellOf(TOKEN_IDS[rnd(TOKEN_IDS.length)]); shards(r, c, '#00F0FF', 8); }
      S.toBoss = Math.max(1, boss.every - 1); opt.onBoss?.('hack'); await resolve(null);
    } else if (boss.trick === 'print') {
      // Станок BRRR: печатает купюры поверх 3 значков (не двигаются, как лёд) и лечится на 12
      const cells = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!grid[r][c].ice && !SPECIAL[grid[r][c].t]) cells.push([r, c]);
      cells.sort(() => Math.random() - 0.5).slice(0, 3).forEach(([r, c]) => { grid[r][c].ice = 4; });
      const h = boss.heal ?? 12; S.bossHp = Math.min(S.bossMax, S.bossHp + h); fx.push({ txt: `+${h}`, x: W / 2, y: W * 0.12, t: 0, col: '#3CFF8A' }); opt.onBoss?.('print');
    } else if (boss.trick === 'shuffle') {
      // раг-пуллер выдёргивает ковёр: утаскивает ликвидность (щит) и перемешивает ряд
      S.shield = 0;
      const r = rnd(N); const row = grid[r].slice().sort(() => Math.random() - 0.5);
      await anim(260, (k) => { for (const x of grid[r]) x.sx = Math.sin(k * Math.PI) * 0.4; });
      grid[r] = row.map((x) => { x.sx = 0; return x; }); opt.onBoss?.('rug');
      await resolve(null);
    } else if (boss.trick === 'laser') {
      // лазерные глаза выжигают столбец значков
      const c = rnd(N); const set = []; for (let r = 0; r < N; r++) set.push([r, c]);
      await anim(300, (k) => { for (const [r] of set) grid[r][c].pop = k; });
      for (const [r] of set) grid[r][c] = null; await gravity(); opt.onBoss?.('laser'); await resolve(null);
    } else if (boss.trick === 'pump') {
      if (S.turns % 2) { const h = boss.heal ?? 20; S.bossHp = Math.min(S.bossMax, S.bossHp + h); fx.push({ txt: `+${h}`, x: W / 2, y: 0, t: 0, col: '#3CFF8A' }); opt.onBoss?.('pump'); }
      else opt.onBoss?.('dump');
    }
    opt.onState?.(S);
  }
  function end(kind) { S.over = kind; busy = false; opt.onState?.(S); opt.onEnd?.(kind, S); }
  // друг-помощник: его KAI выходит раз за бой и бьёт (шаг 6)
  async function assist(dmg) {
    if (busy || S.over || S.assisted) return;
    busy = true; S.assisted = 1; S.bossHp = Math.max(0, S.bossHp - dmg); S.dealt += dmg; shake = 14; opt.onAssist?.(dmg);
    opt.onHit?.(dmg, 2);
    await (opt.waitStage ? opt.waitStage(2500) : anim(450, () => {}));   // v16: ждём, пока друг доиграет удар на сцене
    busy = false; opt.onState?.(S);
    if (S.bossHp <= 0) end('win');
  }
  // v18: удар с пульта (✊/🦵, combo.js): тратит 1 заряд, ход не тратит; dmg/sup считает пульт (рецепт комбо — больше)
  function padHit(dmg, sup = 4) {
    if (busy || S.over || S.energy < 1) return false;
    S.energy--; S.padHits++; dmg = Math.max(1, Math.round(dmg)); if (S.dbl > 0) { dmg *= 2; S.dbl--; }
    S.bossHp = Math.max(0, S.bossHp - dmg); S.dealt += dmg; S.superP = Math.min(100, S.superP + sup * SUPK);
    opt.onState?.(S);
    if (S.bossHp <= 0) { busy = true; (opt.waitStage ? opt.waitStage(2500) : anim(600, () => {})).then(() => { busy = false; if (!S.over) end('win'); }); }
    return true;
  }
  // сюжет (story.js): удар извне — сбитая купюра Станка (dmg > 0), улетевшая купюра лечит Станок (dmg < 0), помощь RUST.
  // Ход не тратит и босса не добивает (HP ≥ 1): последний удар — за KAI, дальше «ДОБЕЙ!» как обычно
  function extHit(dmg) {
    if (S.over || S.bossHp <= 0) return false;
    dmg = Math.round(dmg);
    if (dmg > 0) { const d = Math.min(dmg, S.bossHp - 1); S.bossHp -= d; S.dealt += d; } else S.bossHp = Math.min(S.bossMax, S.bossHp - dmg);
    opt.onState?.(S); return true;
  }
  async function superHit() {
    if (busy || S.over || S.superP < 100) return;
    busy = true; S.superP = 0; const dmg = Math.round(70 * (opt.superK2 || 1)); S.bossHp = Math.max(0, S.bossHp - dmg); S.dealt += dmg; shake = 18; opt.onSuper?.(dmg);
    opt.onHit?.(dmg, 3);
    await (opt.waitStage ? opt.waitStage(3600) : anim(900, () => {}));   // v18: с врезкой ~2,6 с; v16: суперудар на сцене (~1,9 с) доигрывается целиком
    busy = false; opt.onState?.(S);
    if (S.bossHp <= 0) end('win');
  }

  // ---------- ввод: тап-тап или свайп ----------
  let down = null;
  // v16 QA «призрачный бой»: поле #board общее для всех боёв — обработчики снимаются в stop() (раньше брошенный бой ловил свайпы нового и мог «победить»)
  const inAC = new AbortController(), sig = { signal: inAC.signal };
  const at = (e) => { const b = canvas.getBoundingClientRect(); const c = Math.floor((e.clientX - b.left) / cell), r = Math.floor((e.clientY - b.top) / cell); return r >= 0 && r < N && c >= 0 && c < N ? [r, c] : null; };
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); down = { p: at(e), x: e.clientX, y: e.clientY }; }, sig);
  canvas.addEventListener('pointermove', (e) => {
    if (!down?.p) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) > cell * 0.45) {
      const [r, c] = down.p; const b = Math.abs(dx) > Math.abs(dy) ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c];
      down = null; sel = null; if (b[0] >= 0 && b[0] < N && b[1] >= 0 && b[1] < N) tryMove([r, c], b);
    }
  }, sig);
  canvas.addEventListener('pointerup', () => {
    if (!down?.p) { down = null; return; } const p = down.p; down = null;
    if (sel && Math.abs(sel[0] - p[0]) + Math.abs(sel[1] - p[1]) === 1) { const a = sel; sel = null; tryMove(a, p); }
    else { sel = sel && sel[0] === p[0] && sel[1] === p[1] ? null : p; opt.onSelect?.(); }
  }, sig);

  // ---------- рисование ----------
  // золотое кольцо сокровища — рисуется один раз на размер
  let goldC = null;
  function goldRing(ts) {
    if (goldC?.width === ts) return goldC;
    goldC = document.createElement('canvas'); goldC.width = goldC.height = ts; const q = goldC.getContext('2d'), m = ts / 2;
    q.lineWidth = ts * 0.1; q.strokeStyle = '#0B0620'; q.beginPath(); q.arc(m, m, ts * 0.45, 0, Math.PI * 2); q.stroke();
    q.lineWidth = ts * 0.06; q.strokeStyle = '#FFD34D'; q.stroke();
    q.fillStyle = '#FFD34D'; q.strokeStyle = '#0B0620'; q.lineWidth = ts * 0.025;   // корона-«сундук» сверху
    q.beginPath(); q.moveTo(m - ts * 0.16, ts * 0.13); q.lineTo(m - ts * 0.16, ts * 0.02); q.lineTo(m - ts * 0.08, ts * 0.08); q.lineTo(m, 0); q.lineTo(m + ts * 0.08, ts * 0.08); q.lineTo(m + ts * 0.16, ts * 0.02); q.lineTo(m + ts * 0.16, ts * 0.13); q.closePath(); q.fill(); q.stroke();
    return goldC;
  }
  let raf = 0, last = performance.now();
  let skip = 0;
  function frame(now) {
    const real = (now - last) / 1000, dt = Math.min(0.05, real); last = now;
    if (real < 0.2) { QL.slow = real > 0.021 ? QL.slow + real : Math.max(0, QL.slow - real * 0.5); if (QL.slow > 1.5 && QL.cap > 1.5 && Math.min(devicePixelRatio, QL.cap) > 1.5) { QL.cap = Math.max(1.5, Math.min(devicePixelRatio, QL.cap) - .5); QL.slow = 0; QL.gen++; resize(); boardBg = null; } }
    // поле стоит (ход игрока думает): перерисовка через кадр — экономия батареи и видеокарты
    const live = busy || bp.length || beams.length || fx.length || marks.length || sel || shake > 0.3 || flash > 0.02 || down;
    if (!live && (skip ^= 1)) { raf = requestAnimationFrame(frame); return; }
    idle += dt; if (!busy && !S.over && idle > 6 && !hint) hint = findMove();
    shake *= 0.86; flash *= 0.9;
    g = pb ? pb.q : g0;
    g.setTransform(RS, 0, 0, RS, 0, 0); g.clearRect(0, 0, W, W);
    // подложка поля: сетка с неоновой кромкой (рисованный стиль — клетки-«плашки» комикса с точечным растром, рисуются один раз)
    if (BRAND.art) { if (!boardBg || boardBg.width !== Math.round(W * dpr)) { boardBg = comicBoard(); if (pb) boardBg.small = pixDown(boardBg, W * RS, W * RS); } g.drawImage(boardBg.small || boardBg, 0, 0, W, W); }
    else {
    g.fillStyle = 'rgba(11,6,32,.78)'; g.fillRect(0, 0, W, W);
    g.strokeStyle = 'rgba(0,240,255,.09)'; g.lineWidth = 1;
    for (let i = 1; i < N; i++) { g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, W); g.moveTo(0, i * cell); g.lineTo(W, i * cell); g.stroke(); }
    }
    const ox = (Math.random() - 0.5) * shake * 0.5, oy = (Math.random() - 0.5) * shake * 0.5;
    const ts = Math.round(cell * RS), PO = pb ? { pix: 1 } : {};
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = grid[r][c]; if (!x) continue;
      let px = (c + x.sx) * cell + ox, py = (r + x.sy - x.y) * cell + oy;
      if (py < -cell) continue;
      let s = 1;
      // v20: лопание как в лучших match-3 — сначала белая вспышка и «вдох» (35%), потом резко сжимается в точку и разлетается осколками
      const popW = x.pop && x.pop < 0.35;
      if (x.pop) s = popW ? 1 + x.pop / 0.35 * 0.2 : 1.2 * (1 - (x.pop - 0.35) / 0.65);
      const isSel = sel && sel[0] === r && sel[1] === c;
      const isHint = hint && hint.some(([a, b]) => a === r && b === c);
      if (isSel) s *= 1.08;
      if (isHint) s *= 1 + Math.sin(now / 160) * 0.05;
      g.globalAlpha = 1;
      const img = x.t === 'bomb' ? tile('btc', ts, { bomb: true, ...PO, white: popW }) : tile(x.t, ts, { ...PO, white: popW });
      // спецфигура: вращающийся ореол; сокровище: золотое кольцо с бликом
      if (SPECIAL[x.t] && !x.pop) {
        const cx = px + cell / 2, cy = py + cell / 2, R = cell * (0.47 + Math.sin(now / 180 + x.id) * 0.03);
        g.strokeStyle = x.t === 'bomb' ? '#FF2BD6' : '#FFD34D'; g.lineWidth = cell * 0.06; g.setLineDash([cell * 0.12, cell * 0.09]); g.lineDashOffset = -now / 40;
        g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      }
      if (x.land > 0.02) {   // приземление: сплющился и распрямился
        const q = Math.sin(x.land * Math.PI) * x.land * 0.22, dw = cell * s * (1 + q), dh = cell * s * (1 - q);
        g.drawImage(img, px + (cell - dw) / 2, py + cell - (cell - cell * s) / 2 - dh, dw, dh); x.land *= 0.82;
      } else { const d = cell * s; g.drawImage(img, px + (cell - d) / 2, py + (cell - d) / 2, d, d); }
      if (x.gold) { g.drawImage(goldRing(ts), px, py, cell, cell); const a = now / 300 + x.id; g.fillStyle = '#FFFFFF'; g.globalAlpha *= 0.5 + 0.5 * Math.sin(a * 2); g.beginPath(); g.arc(px + cell * (0.5 + Math.cos(a) * 0.36), py + cell * (0.5 + Math.sin(a) * 0.36), cell * 0.05, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
      if (x.fog && !x.pop) {   // туман FUD: тёмная завеса с «?»
        g.fillStyle = 'rgba(40,16,70,.93)'; g.strokeStyle = '#B16CFF'; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(px + 3, py + 3, cell - 6, cell - 6, 10) : g.rect(px + 3, py + 3, cell - 6, cell - 6); g.fill(); g.stroke();
        g.fillStyle = '#FF2850'; g.font = `900 ${Math.round(cell * 0.42)}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', px + cell / 2, py + cell / 2 + 1); g.textBaseline = 'alphabetic';
      }
      if (x.ice === 4) {   // купюра Станка: зелёная бумажка поверх значка
        g.fillStyle = 'rgba(150,220,120,.88)'; g.strokeStyle = '#1d4d1a'; g.lineWidth = 2; g.fillRect(px + 3, py + cell * 0.22, cell - 6, cell * 0.56); g.strokeRect(px + 3, py + cell * 0.22, cell - 6, cell * 0.56);
        g.strokeStyle = '#2f7a2a'; g.beginPath(); g.arc(px + cell / 2, py + cell / 2, cell * 0.16, 0, Math.PI * 2); g.stroke();
        g.fillStyle = '#1d4d1a'; g.font = `900 ${Math.round(cell * 0.22)}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', px + cell / 2, py + cell / 2 + 1); g.textBaseline = 'alphabetic';
      } else if (x.ice) { const IC = { 1: ['rgba(170,230,255,.42)', '#cdf6ff'], 2: ['rgba(120,255,90,.40)', '#b8ff7a'], 3: ['rgba(255,40,80,.38)', '#ff6a86'] }[x.ice]; g.fillStyle = IC[0]; g.strokeStyle = IC[1]; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(px + 4, py + 4, cell - 8, cell - 8, 8) : g.rect(px + 4, py + 4, cell - 8, cell - 8); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(px + cell * 0.3, py + cell * 0.25); g.lineTo(px + cell * 0.5, py + cell * 0.5); g.lineTo(px + cell * 0.42, py + cell * 0.75); g.stroke(); }
      if (isSel || isHint) { g.strokeStyle = isSel ? '#FFFFFF' : 'rgba(255,255,255,.6)'; g.lineWidth = 2.5; g.strokeRect(px + 2, py + 2, cell - 4, cell - 4); }
    }
    for (const mk of marks) {
      const [[r1, c1], [r2, c2]] = mk.m; const x = ((c1 + c2) / 2 + 0.5) * cell, y = ((r1 + r2) / 2 + 0.5) * cell;
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.strokeRect(Math.min(c1, c2) * cell + 2, Math.min(r1, r2) * cell + 2, (Math.abs(c2 - c1) + 1) * cell - 4, (Math.abs(r2 - r1) + 1) * cell - 4);
      g.fillStyle = '#FF2BD6'; g.beginPath(); g.arc(x, y, cell * 0.32, 0, Math.PI * 2); g.fill(); g.lineWidth = 3; g.strokeStyle = '#0B0620'; g.stroke();
      g.fillStyle = '#fff'; g.font = `900 ${Math.round(cell * 0.38)}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(mk.n), x, y + 1); g.textBaseline = 'alphabetic';
    }
    // лучи спецфигур и кольца лопнувших шариков
    beams = beams.filter((b) => (b.t += dt) < b.life);
    for (const b of beams) {
      const k = b.t / b.life; g.globalAlpha = 1 - k; g.strokeStyle = b.col;
      if (b.k === 'ring') { g.lineWidth = cell * 0.08 * (1 - k) + 1; g.beginPath(); g.arc(b.x, b.y, cell * (0.25 + k * 0.45), 0, Math.PI * 2); g.stroke(); }
      else if (b.k === 'row') { const h = cell * (0.9 - k * 0.6); g.fillStyle = b.col; g.fillRect(0, b.y - h / 2, W, h); g.fillStyle = '#FFFFFF'; g.fillRect(0, b.y - h / 6, W, h / 3); }
      else if (b.k === 'zap') { g.lineWidth = cell * 0.09 * (1 - k) + 1.5; g.beginPath(); g.moveTo(b.x, b.y); const sx = (b.x2 - b.x) / 4, sy = (b.y2 - b.y) / 4; for (let i = 1; i < 4; i++) g.lineTo(b.x + sx * i + (Math.random() - 0.5) * cell * 0.4, b.y + sy * i + (Math.random() - 0.5) * cell * 0.4); g.lineTo(b.x2, b.y2); g.stroke(); }
      else if (b.k === 'blast') { g.fillStyle = b.col; g.globalAlpha = (1 - k) * 0.45; g.beginPath(); g.arc(b.x, b.y, cell * (0.6 + k * 1.6), 0, Math.PI * 2); g.fill(); g.globalAlpha = 1 - k; g.lineWidth = cell * 0.12 * (1 - k) + 1; g.beginPath(); g.arc(b.x, b.y, cell * (0.5 + k * 1.9), 0, Math.PI * 2); g.stroke(); }
    }
    g.globalAlpha = 1;
    bp = bp.filter((p) => (p.t += dt) < p.life);
    for (const p of bp) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt * (cell / 50); g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.col; const z = p.s * (1 - p.t / p.life * 0.5); g.fillRect(p.x - z / 2, p.y - z / 2, z, z); }
    g.globalAlpha = 1;
    if (flash > 0.02) { g.fillStyle = `rgba(255,40,80,${flash * 0.35})`; g.fillRect(0, 0, W, W); }
    if (pb) { pixBlit(pb, g0); g = g0; g.setTransform(dpr, 0, 0, dpr, 0, 0); }   // v20: числа и «×2» — чётко поверх пикселей
    // всплывающие числа
    fx = fx.filter((f) => (f.t += dt) < 1.1);
    for (const f of fx) {
      const pin = f.t < 0.12 ? 1.6 - f.t / 0.12 * 0.6 : 1;
      g.globalAlpha = f.t > 0.7 ? 1 - (f.t - 0.7) / 0.4 : 1; g.font = `900 ${Math.round((f.big ? cell * 0.5 : cell * 0.36) * pin)}px Unbounded, system-ui`; g.textAlign = 'center'; g.lineJoin = 'round';
      const y = (f.y || W * 0.12) - f.t * cell * 0.9;
      g.lineWidth = 5; g.strokeStyle = '#0B0620'; g.strokeText(f.txt, f.x, y); g.fillStyle = f.col; g.fillText(f.txt, f.x, y); g.globalAlpha = 1;
    }
    raf = requestAnimationFrame(frame);
  }
  resize(); fill();
  // стартовое падение значков
  busy = true; anim(1, () => {}).then(gravityIn).then(() => { busy = false; opt.onState?.(S); });
  async function gravityIn() { await fall(160, 90); }
  raf = requestAnimationFrame(frame);
  addEventListener('resize', resize);
  return {
    S, superHit, assist, resize, padHit, extHit,
    get busy() { return busy; },
    // эфир: 3 разных варианта хода (лучший, средний, случайный), подсветка с номерами, сделать выбранный
    options() { const all = allMoves().sort((a, b) => b.v - a.v); if (!all.length) return []; const pick = [all[0]]; const rest = all.slice(1).sort(() => Math.random() - 0.5); for (const x of rest) { if (pick.length >= 3) break; if (!pick.some((p) => p.m[0][0] === x.m[0][0] && p.m[0][1] === x.m[0][1])) pick.push(x); } return pick.sort(() => Math.random() - 0.5).map((x, i) => ({ m: x.m, n: i + 1, v: x.v })); },
    mark(list) { marks = list || []; },
    async play(m) { marks = []; await tryMove(m[0], m[1]); return S; },
    addShield(n) { S.shield = Math.min(40, S.shield + n); opt.onState?.(S); },
    stop() {
      cancelAnimationFrame(raf); removeEventListener('resize', resize); inAC.abort();
      // v16 QA: анимация хода, начатая до stop(), не должна писать в экран нового боя (HP, итог) — глушим колбэки
      for (const k in opt) if (typeof opt[k] === 'function') opt[k] = () => {};
    },
    // для автопроверок: сделать подсказанный ход
    async auto() { const m = findMove(); if (m) await tryMove(m[0], m[1]); return S; },
  };
}
