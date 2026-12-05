// BITCOIN HUNTERS — бонус-забег 30 с в помещениях: Хранилище биткоинов (v14, 03.12; владелец: «город не подходит — сделай в помещениях»).
// Сетка 15×13 тайлов по 4 м: Золотое хранилище (слитки, круглая дверь сейфа), Майнинг-зал (ряды ASIC), Серверная (стойки с огоньками),
// Туннель мемпула (трубы). Стены низкие, стены перед KAI опускаются. Всё — InstancedMesh, без источников света: лёгкое для телефона.
import * as THREE from 'three';

export const TS = 4;
const MAP = [
  '###############',
  '#.....#.......#',
  '#.V.V.#.A.A.A.#',
  '#.............#',
  '#.V.V.#.A.A.A.#',
  '#.....#.......#',
  '##.####.###.###',
  '#.............#',
  '#.S.S.S.S.S.S.#',
  '#.............#',
  '###.#######.###',
  '#.............#',
  '###############',
];
const NX = MAP[0].length, NZ = MAP.length;
const SOLID = new Set(['#', 'V', 'A', 'S']);
// комната по тайлу: цвет пола и подписи
const ROOM = (i, j) => (j <= 5 ? (i <= 5 ? 'gold' : 'mine') : j <= 9 ? 'srv' : 'pool');
const FLOOR = { gold: ['#3b2a0c', '#5a4114'], mine: ['#2a170c', '#4a2812'], srv: ['#141a33', '#1f2850'], pool: ['#0c1d24', '#123540'] };
const tc = (i, n) => (i - (n - 1) / 2) * TS;

function canvasTex(w, h, draw, nearest = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (nearest) t.magFilter = t.minFilter = THREE.NearestFilter; return t;
}

export function buildVault({ btcMat, label }) {
  const root = new THREE.Group(); root.visible = false;
  const x = (i) => tc(i, NX), z = (j) => tc(j, NZ);
  const ti = (wx) => Math.round(wx / TS + (NX - 1) / 2), tj = (wz) => Math.round(wz / TS + (NZ - 1) / 2);
  const tile = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NZ ? '#' : MAP[j][i]);
  const isSolidAt = (wx, wz) => SOLID.has(tile(ti(wx), tj(wz)));

  // пол: плитка по комнатам, в Хранилище — ромбы ₿, в Туннеле — трубы
  const PX = 32;
  const floorT = canvasTex(NX * PX, NZ * PX, (c) => {
    c.fillStyle = '#05060a'; c.fillRect(0, 0, NX * PX, NZ * PX);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      if (MAP[j][i] === '#') continue;
      const [a, b] = FLOOR[ROOM(i, j)], X = i * PX, Y = j * PX;
      c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(X, Y, PX, PX);
      c.strokeStyle = 'rgba(255,255,255,.07)'; c.strokeRect(X + .5, Y + .5, PX - 1, PX - 1);
      const r = ROOM(i, j);
      if (r === 'gold' && (i + j) % 3 === 0) { c.fillStyle = 'rgba(255,190,60,.35)'; c.font = `900 ${PX * .55}px Arial Black, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₿', X + PX / 2, Y + PX / 2 + 1); }
      if (r === 'pool') { c.fillStyle = 'rgba(0,240,255,.28)'; c.fillRect(X, Y + PX * .2, PX, 3); c.fillRect(X, Y + PX * .75, PX, 3); }
      if (r === 'mine') { c.fillStyle = 'rgba(255,120,30,.25)'; c.fillRect(X + PX * .45, Y, 3, PX); }
      if (r === 'srv') { c.fillStyle = 'rgba(120,90,255,.25)'; c.fillRect(X, Y + PX - 3, PX, 2); }
    }
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(NX * TS, NZ * TS), new THREE.MeshBasicMaterial({ map: floorT }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; root.add(floor);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ color: 0x05060a })); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.05; root.add(outer);

  // стены (низкие, сталь с неоновой кромкой) и объекты комнат
  const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, 0.5, 0);
  const steelT = canvasTex(32, 32, (c) => { c.fillStyle = '#1b2233'; c.fillRect(0, 0, 32, 32); c.fillStyle = '#232d45'; for (let k = 0; k < 32; k += 8) c.fillRect(0, k, 32, 3); c.fillStyle = '#0d111c'; c.fillRect(0, 30, 32, 2); }, true);
  const wallM = new THREE.MeshLambertMaterial({ map: steelT }), topM = new THREE.MeshLambertMaterial({ color: 0x10141f });
  const W = []; const items = { V: [], A: [], S: [] };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const ch = MAP[j][i]; if (ch === '#') W.push({ x: x(i), z: z(j), h: 2.6, cur: 2.6, tgt: 2.6 }); else if (items[ch]) items[ch].push([x(i), z(j)]); }
  const walls = new THREE.InstancedMesh(bGeo, [wallM, wallM, topM, topM, wallM, wallM], W.length);
  const rim = new THREE.InstancedMesh(bGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0x19e3ff).multiplyScalar(1.1) }), W.length);
  const cap = new THREE.InstancedMesh(bGeo, new THREE.MeshBasicMaterial({ color: 0x161a2e }), W.length);   // тёмная крышка: от кромки остаётся неоновая рамка
  const o = new THREE.Object3D();
  const setW = (k) => { const w = W[k]; o.rotation.set(0, 0, 0); o.position.set(w.x, 0, w.z); o.scale.set(TS, w.cur, TS); o.updateMatrix(); walls.setMatrixAt(k, o.matrix); o.position.set(w.x, w.cur - 0.08, w.z); o.scale.set(TS + 0.06, 0.16, TS + 0.06); o.updateMatrix(); rim.setMatrixAt(k, o.matrix); o.position.set(w.x, w.cur + 0.08, w.z); o.scale.set(TS - 0.7, 0.04, TS - 0.7); o.updateMatrix(); cap.setMatrixAt(k, o.matrix); };
  W.forEach((_, k) => setW(k)); root.add(walls, rim, cap);
  // слитки (стопки), ASIC-стойки с ₿, серверные стойки с огоньками
  const goldM = new THREE.MeshLambertMaterial({ color: 0xffc23a, emissive: 0x8a5a00, emissiveIntensity: 0.8 });
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.5, 0.8), goldM, items.V.length * 6);
  let n = 0; for (const [vx, vz] of items.V) for (let k = 0; k < 6; k++) { o.position.set(vx + (k % 2 ? 0.8 : -0.8), 0.25 + Math.floor(k / 2) * 0.5, vz + (Math.floor(k / 2) % 2 ? 0.4 : -0.4)); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrix(); bars.setMatrixAt(n++, o.matrix); }
  // ASIC-майнер: тёмный корпус, вентилятор и оранжевые огоньки (не путать с ₿-монетами)
  const asicT = canvasTex(32, 32, (c) => { c.fillStyle = '#2a2f3d'; c.fillRect(0, 0, 32, 32); c.strokeStyle = '#11141c'; c.lineWidth = 2; c.beginPath(); c.arc(16, 15, 10, 0, 6.29); c.stroke(); for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(16, 15); c.lineTo(16 + Math.cos(k) * 9, 15 + Math.sin(k) * 9); c.stroke(); } c.fillStyle = '#ff9a1f'; c.fillRect(3, 28, 4, 2); c.fillRect(10, 28, 4, 2); c.fillStyle = '#3dff8a'; c.fillRect(25, 28, 4, 2); }, true);
  const asicE = canvasTex(32, 32, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 32, 32); c.fillStyle = '#ff9a1f'; c.fillRect(3, 28, 4, 2); c.fillRect(10, 28, 4, 2); c.fillStyle = '#3dff8a'; c.fillRect(25, 28, 4, 2); }, true);
  const asicM = new THREE.MeshLambertMaterial({ map: asicT, emissive: 0xffffff, emissiveMap: asicE });
  const asic = new THREE.InstancedMesh(new THREE.BoxGeometry(2.8, 2.0, 2.8), asicM, items.A.length);
  items.A.forEach(([ax, az], k) => { o.position.set(ax, 1, az); o.updateMatrix(); asic.setMatrixAt(k, o.matrix); });
  const ledT = canvasTex(16, 32, (c) => { c.fillStyle = '#0c1020'; c.fillRect(0, 0, 16, 32); for (let y = 2; y < 32; y += 4) for (let xx = 2; xx < 16; xx += 4) if (Math.random() < .6) { c.fillStyle = Math.random() < .5 ? '#3dff8a' : '#19e3ff'; c.fillRect(xx, y, 2, 2); } }, true);
  const srvM = new THREE.MeshLambertMaterial({ map: ledT, emissive: 0xffffff, emissiveMap: ledT, emissiveIntensity: 1 });
  const srv = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 3.2, 2.4), srvM, items.S.length);
  items.S.forEach(([sx, sz], k) => { o.position.set(sx, 1.6, sz); o.updateMatrix(); srv.setMatrixAt(k, o.matrix); });
  root.add(bars, asic, srv);
  // круглая дверь сейфа на северной стене Хранилища (крутится)
  const doorG = new THREE.Group(); doorG.position.set(x(3), 2.6, z(0) + TS / 2 + 0.3); root.add(doorG);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.5, 24).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x9aa4b8, emissive: 0x202836 })); doorG.add(disc);
  const emb = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.6, 20).rotateX(Math.PI / 2), btcMat); doorG.add(emb);
  const spokes = new THREE.Group(); doorG.add(spokes);
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.6, 0.3), new THREE.MeshBasicMaterial({ color: 0xffc23a })); s.rotation.z = k * Math.PI / 4; s.position.z = 0.4; spokes.add(s); }
  // табличка комнат
  const signs = [['ХРАНИЛИЩЕ', 'VAULT', 3, 1, '#ffc23a'], ['МАЙНИНГ', 'MINING', 10, 1, '#ff9a1f'], ['СЕРВЕРНАЯ', 'SERVERS', 7, 7, '#19e3ff'], ['МЕМПУЛ', 'MEMPOOL', 7, 11, '#3dff8a']];
  const signObjs = signs.map(([ru, en, i, j, col]) => { const l = label(document.documentElement.lang === 'ru' ? ru : en, col); l.scale.set(5, 1.25, 1); l.position.set(x(i), 5.2, z(j)); root.add(l); return l; });
  void signObjs;

  // точки появления: весь пол, кроме стен и объектов
  const spots = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (!SOLID.has(MAP[j][i])) spots.push([x(i), z(j), ROOM(i, j)]);

  // срез стен перед KAI (камера смотрит с юго-запада, как в world.js)
  const CD = new THREE.Vector2(-26, 45).normalize(); let lastK = [1e9, 1e9];
  function update(t, dt, kx, kz) {
    if (Math.hypot(kx - lastK[0], kz - lastK[1]) > 0.4) {
      lastK = [kx, kz];
      for (const w of W) { const dx = w.x - kx, dz = w.z - kz, al = dx * CD.x + dz * CD.y, pe = Math.abs(dx * CD.y - dz * CD.x); w.tgt = al > -1 && al < 7 && pe < 5 ? 0.5 : w.h; }
    }
    let ch = false;
    for (let k = 0; k < W.length; k++) { const w = W[k]; if (Math.abs(w.cur - w.tgt) > 0.02) { w.cur += (w.tgt - w.cur) * Math.min(1, dt * 9); setW(k); ch = true; } }
    if (ch) { walls.instanceMatrix.needsUpdate = true; rim.instanceMatrix.needsUpdate = true; cap.instanceMatrix.needsUpdate = true; }
    spokes.rotation.z = t * 0.4; emb.rotation.z = -t * 0.8;
    srvM.emissiveIntensity = 0.8 + Math.sin(t * 6) * 0.25;
  }
  return {
    root, TS, TN: Math.max(NX, NZ), tiles: null, start: [x(7), z(7)], half: (Math.max(NX, NZ) * TS) / 2, lim: [x(0) + 2, x(NX - 1) - 2, z(0) + 2, z(NZ - 1) - 2],
    isSolidAt, tileIJ: (wx, wz) => [ti(wx), tj(wz)], tc: (i) => i, tcX: x, tcZ: z, spots, room: (wx, wz) => ROOM(ti(wx), tj(wz)),
    update, size: [NX * TS, NZ * TS],
  };
}
