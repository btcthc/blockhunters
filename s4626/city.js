// BITCOIN HUNTERS — большой город для бега (03.12, v13, просьба владельца: «карта сильно больше и лучше»).
// Сетка 25×25 тайлов по 4 м (100×100 м, старые острова — ~60×44). Улицы через каждые 4 тайла, кварталы 3×3 — стены.
// Районы: север — Станок (зелёный), середина — Мемпул (фиолетовый), юг — Майнинг-ферма (оранжевый).
// Секретные дворы (вход через крытый переулок), сквозные проходы, пары телепорт-площадок, входы-арены 9 боссов
// и башня Станка BRRR (финал). Всё рисуется несколькими InstancedMesh — лёгкое для слабых телефонов.
// Здания между KAI и камерой «срезаются» до пня, чтобы KAI не терялся за домами.
import * as THREE from 'three';

export const TS = 4, TN = 25;
const tc = (i) => (i - 12) * TS;                       // центр тайла → мир
const ti = (x) => Math.round(x / TS + 12);             // мир → тайл
const SOLID = new Set(['#', 'P', 'S', 't', 'G']);
const DIST = (j) => (j <= 8 ? 'print' : j <= 16 ? 'mem' : 'mine');
const DCOL = { print: 0x3dff8a, mem: 0xb26bff, mine: 0xff9a1f };
// вход-арена: [босс, квартал x, квартал z, сторона]
const GATES = [
  ['bear', 0, 5, 'e'], ['paper', 4, 5, 'n'], ['whale', 5, 4, 'w'],
  ['gas', 1, 3, 'e'], ['fud', 4, 3, 's'], ['bridge', 0, 2, 'e'],
  ['pump', 1, 0, 's'], ['rug', 4, 1, 'w'], ['liq', 5, 0, 's'],
];
const SIDE = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
// телепорт-площадки (шорткаты): [из тайла, в тайл, секретная — в одну сторону]
const PADS = [[[8, 20], [16, 4]], [[0, 8], [24, 16]], [[6, 22], [12, 8], 1]];

function rnd(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function layout() {
  const g = Array.from({ length: TN }, (_, i) => Array.from({ length: TN }, (_, j) => (i % 4 === 0 || j % 4 === 0 ? '.' : '#')));
  const block = (bi, bj, c) => { for (let i = 4 * bi + 1; i <= 4 * bi + 3; i++) for (let j = 4 * bj + 1; j <= 4 * bj + 3; j++) g[i][j] = c; };
  for (let i = 9; i <= 15; i++) for (let j = 1; j <= 3; j++) g[i][j] = 'P';      // башня Станка — два квартала
  block(2, 3, 'o'); g[10][14] = 'S';                                              // площадь Генезиса с памятником ₿
  block(3, 2, 'g'); g[13][9] = 't'; g[15][11] = 't'; g[13][11] = 't';             // сквер Сатоши
  // секретные дворы: двор ($) + крытый переулок (s)
  g[2][6] = '$'; g[1][6] = 's';
  g[22][14] = '$'; g[23][14] = 's';
  g[6][22] = '$'; g[6][23] = 's';
  // сквозные проходы через кварталы
  for (let i = 5; i <= 7; i++) g[i][6] = '.';
  for (let i = 13; i <= 15; i++) g[i][18] = '.';
  for (const [, bi, bj, sd] of GATES) { const [i, j] = gateTile(bi, bj, sd); g[i][j] = 'G'; }
  g[12][3] = 'G';
  return g;
}
function gateTile(bi, bj, sd) {
  const ci = 4 * bi + 2, cj = 4 * bj + 2, [fx, fz] = SIDE[sd];
  return [ci + fx, cj + fz];
}

function canvasTex(w, h, draw, nearest = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (nearest) t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

export function buildCity({ btcMat, label }) {
  const g = layout(), R = rnd(88);
  const root = new THREE.Group(); root.visible = false;
  const tile = (i, j) => (i < 0 || j < 0 || i >= TN || j >= TN ? '#' : g[i][j]);
  const isSolidAt = (x, z) => SOLID.has(tile(ti(x), ti(z)));

  // ---------- земля: улицы с разметкой, площадь, сквер, дворы ----------
  const PX = 24;
  const groundT = canvasTex(TN * PX, TN * PX, (c) => {
    c.fillStyle = '#07080f'; c.fillRect(0, 0, TN * PX, TN * PX);
    for (let i = 0; i < TN; i++) for (let j = 0; j < TN; j++) {
      const ch = g[i][j], x = i * PX, y = j * PX;
      const col = { '.': '#1a1e33', o: '#2b2446', g: '#1d4a2c', '$': '#4a3410', s: '#1a1e33', S: '#2b2446', t: '#1d4a2c' }[ch];
      if (!col) continue;
      c.fillStyle = col; c.fillRect(x, y, PX, PX);
      if (ch === '.') {
        const vert = i % 4 === 0, hor = j % 4 === 0;
        c.fillStyle = '#ffd35a';
        if (vert && !hor) for (let k = 2; k < PX; k += 8) c.fillRect(x + PX / 2 - 1, y + k, 2, 4);
        else if (hor && !vert) for (let k = 2; k < PX; k += 8) c.fillRect(x + k, y + PX / 2 - 1, 4, 2);
        else { c.fillStyle = 'rgba(255,255,255,.28)'; for (let k = 3; k < PX - 2; k += 5) { c.fillRect(x + k, y + 1, 2, 3); c.fillRect(x + k, y + PX - 4, 2, 3); } }
        // тротуар у домов
        c.fillStyle = '#343a5e';
        if (SOLID.has(tile(i - 1, j))) c.fillRect(x, y, 3, PX);
        if (SOLID.has(tile(i + 1, j))) c.fillRect(x + PX - 3, y, 3, PX);
        if (SOLID.has(tile(i, j - 1))) c.fillRect(x, y, PX, 3);
        if (SOLID.has(tile(i, j + 1))) c.fillRect(x, y + PX - 3, PX, 3);
      }
      if (ch === 'o' || ch === 'S') { c.strokeStyle = 'rgba(178,107,255,.35)'; c.strokeRect(x + 1.5, y + 1.5, PX - 3, PX - 3); }
      if (ch === '$') { c.fillStyle = '#ffb02e'; c.font = `900 ${PX * 0.7}px Arial Black, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₿', x + PX / 2, y + PX / 2 + 1); }
    }
  });
  groundT.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(TN * TS, TN * TS), new THREE.MeshBasicMaterial({ map: groundT }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.01; root.add(ground);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x07080f }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.05; root.add(outer);

  // ---------- дома: один InstancedMesh (стены с окнами) + один для бортиков крыш ----------
  const winT = canvasTex(32, 64, (c) => {
    c.fillStyle = '#202c44'; c.fillRect(0, 0, 32, 64);
    for (let y = 3; y < 62; y += 7) for (let x = 3; x < 32; x += 7) { const r = Math.random(); c.fillStyle = r < 0.42 ? '#ffc93d' : r < 0.55 ? '#7ff6ff' : '#2a3a56'; c.fillRect(x, y, 4, 4); }
  }, true);
  const wallM = new THREE.MeshLambertMaterial({ map: winT, emissive: 0xffffff, emissiveMap: winT, emissiveIntensity: 0.35 });
  const roofM = new THREE.MeshLambertMaterial({ color: 0x1b2236 });
  const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, 0.5, 0);
  const B = [];   // { x, z, h, cur, tgt, d }
  for (let i = -1; i <= TN; i++) for (let j = -1; j <= TN; j++) {
    const edge = i < 0 || j < 0 || i >= TN || j >= TN;
    if (!edge && g[i][j] !== '#') continue;
    const d = DIST(Math.max(0, Math.min(TN - 1, j)));
    const h = edge ? 12 + R() * 8 : d === 'mine' ? 4 + R() * 4 : d === 'mem' ? 6 + R() * 6 : 8 + R() * 6;
    B.push({ x: tc(i), z: tc(j), h, cur: h, tgt: h, d, asic: !edge && d === 'mine' && R() < 0.55 });
  }
  const bMesh = new THREE.InstancedMesh(bGeo, [wallM, wallM, roofM, roofM, wallM, wallM], B.length);
  const rim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), B.length);
  const asics = B.filter((b) => b.asic);
  const asic = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1.1, 2), btcMat, Math.max(1, asics.length));
  const o = new THREE.Object3D(), col = new THREE.Color();
  const TINT = { mine: [1.08, 0.9, 0.78], mem: [0.92, 0.86, 1.12], print: [0.84, 1.08, 0.9] };
  function setB(k) {
    const b = B[k];
    o.position.set(b.x, 0, b.z); o.rotation.set(0, 0, 0); o.scale.set(TS, b.cur, TS); o.updateMatrix(); bMesh.setMatrixAt(k, o.matrix);
    o.position.set(b.x, b.cur - 0.1, b.z); o.scale.set(TS + 0.12, 0.32, TS + 0.12); o.updateMatrix(); rim.setMatrixAt(k, o.matrix);
    if (b.asic) { o.position.set(b.x, b.cur + 0.55, b.z); o.scale.setScalar(b.cur > 2 ? 1 : 0.0001); o.updateMatrix(); asic.setMatrixAt(b.ai, o.matrix); }
  }
  asics.forEach((b, n) => { b.ai = n; });
  B.forEach((b, k) => {
    const [r, gg, bb] = TINT[b.d]; bMesh.setColorAt(k, col.setRGB(r, gg, bb));
    rim.setColorAt(k, col.set(DCOL[b.d]).multiplyScalar(0.72)); setB(k);
  });
  root.add(bMesh, rim, asic);

  // ---------- Станок BRRR: огромная зелёная башня с купюрами ----------
  const cashT = canvasTex(128, 128, (c) => {
    c.fillStyle = '#0c3a1f'; c.fillRect(0, 0, 128, 128);
    for (let y = 6; y < 128; y += 20) for (let x = 4; x < 128; x += 40) { c.fillStyle = '#2f9e57'; c.fillRect(x, y, 34, 14); c.fillStyle = '#0c3a1f'; c.font = 'bold 11px monospace'; c.fillText('$100', x + 5, y + 11); }
  });
  cashT.wrapS = cashT.wrapT = THREE.RepeatWrapping; cashT.repeat.set(3, 2);
  const printerM = new THREE.MeshLambertMaterial({ map: cashT, emissive: 0xffffff, emissiveMap: cashT, emissiveIntensity: 0.55 });
  const PR = { x: 0, z: tc(2), w: 28, d: 12, h: 20, cur: 20, tgt: 20 };
  const printer = new THREE.Mesh(bGeo, [printerM, printerM, roofM, roofM, printerM, printerM]);
  printer.position.set(PR.x, 0, PR.z); printer.scale.set(PR.w, PR.h, PR.d); root.add(printer);
  const prCoin = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.6, 20).rotateX(Math.PI / 2), btcMat); root.add(prCoin);
  const prLab = label('BRRR', '#3dff8a'); prLab.scale.set(8, 2, 1); root.add(prLab);

  // ---------- площадь: памятник ₿, сквер: деревья, дворы: арки переулков ----------
  const statue = new THREE.Group(); statue.position.set(tc(10), 0, tc(14)); root.add(statue);
  const ped = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 3.2), roofM); ped.position.y = 0.6; statue.add(ped);
  const sCube = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), btcMat); sCube.position.y = 2.7; statue.add(sCube);
  const trees = []; for (let i = 0; i < TN; i++) for (let j = 0; j < TN; j++) if (g[i][j] === 't') trees.push([tc(i), tc(j)]);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.45, 2, 6), new THREE.MeshLambertMaterial({ color: 0x5a3a22 }), trees.length);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.8, 4, 7), new THREE.MeshLambertMaterial({ color: 0x2fbf5a, emissive: 0x0c3a1a }), trees.length);
  trees.forEach(([x, z], n) => { o.scale.setScalar(1); o.position.set(x, 1, z); o.updateMatrix(); trunk.setMatrixAt(n, o.matrix); o.position.set(x, 4, z); o.updateMatrix(); crown.setMatrixAt(n, o.matrix); });
  root.add(trunk, crown);
  const arches = [];
  for (let i = 0; i < TN; i++) for (let j = 0; j < TN; j++) if (g[i][j] === 's') {
    const a = new THREE.Mesh(bGeo, [wallM, wallM, roofM, roofM, wallM, wallM]); a.position.set(tc(i), 3.2, tc(j)); a.scale.set(TS, 3.5, TS); root.add(a); arches.push(a);
  }
  const secrets = [];
  for (let i = 0; i < TN; i++) for (let j = 0; j < TN; j++) if (g[i][j] === '$') {
    const glow = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.8, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb02e).multiplyScalar(1.4), transparent: true, opacity: 0.7 }));
    glow.rotation.x = -Math.PI / 2; glow.position.set(tc(i), 0.05, tc(j)); root.add(glow);
    secrets.push({ x: tc(i), z: tc(j), i, j, glow });
  }

  // ---------- телепорт-площадки ----------
  const padGeo = new THREE.TorusGeometry(1.3, 0.22, 6, 20).rotateX(Math.PI / 2), discGeo = new THREE.CircleGeometry(1.1, 20).rotateX(-Math.PI / 2);
  const pads = [];
  for (const [a, b, oneWay] of PADS) {
    const mk = (p, q, secret) => {
      const m = new THREE.Group(); m.position.set(tc(p[0]), 0.08, tc(p[1])); root.add(m);
      const c = secret ? 0xff2bd6 : 0x19e3ff;
      m.add(new THREE.Mesh(padGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5) })));
      m.add(new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35 })));
      pads.push({ x: tc(p[0]), z: tc(p[1]), tx: tc(q[0]), tz: tc(q[1]), m, secret: !!secret });
    };
    mk(a, b, oneWay); if (!oneWay) mk(b, a, false);
  }

  // ---------- входы-арены боссов ----------
  const gateM = new THREE.MeshLambertMaterial({ color: 0x141826 });
  const spL = new THREE.TextureLoader();
  const gates = [...GATES.map(([id, bi, bj, sd]) => { const [i, j] = gateTile(bi, bj, sd); return { id, i, j, f: SIDE[sd] }; }), { id: 'brrr', i: 12, j: 3, f: [0, 1], final: true }];
  gates.forEach((gt) => {
    gt.x = tc(gt.i); gt.z = tc(gt.j); gt.fx = gt.x + gt.f[0] * 2.6; gt.fz = gt.z + gt.f[1] * 2.6;   // точка у самой двери: вход — только если упёрся в дверь
    const d = gt.final ? 'print' : DIST(gt.j), c = DCOL[d];
    const grp = new THREE.Group(); grp.position.set(gt.x, 0, gt.z); grp.userData.gate = gt; root.add(grp); gt.g = grp;
    if (!gt.final) { const body = new THREE.Mesh(bGeo, gateM); body.scale.set(TS, 6, TS); grp.add(body); }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.25) }));
    door.position.set(gt.f[0] * 2.03, 1.9, gt.f[1] * 2.03); door.rotation.y = Math.atan2(gt.f[0], gt.f[1]); grp.add(door); gt.door = door;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    frame.position.set(gt.f[0] * 2.1, 4.1, gt.f[1] * 2.1); frame.rotation.y = door.rotation.y; grp.add(frame);
    const tx = spL.load(`media/art/boss-${gt.id}.webp`); tx.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, alphaTest: 0.3, depthWrite: false }));
    sp.center.set(0.5, 0); sp.position.set(0, gt.final ? 21 : 6.2, 0); const s = gt.final ? 9 : 5.6; sp.scale.set(s, s, 1); sp.renderOrder = 4; grp.add(sp); gt.sp = sp;
    gt.mark = null;
  });

  // ---------- облава Станка: летающие станочки-дроны ----------
  const droneM = new THREE.MeshLambertMaterial({ map: cashT, emissive: 0xffffff, emissiveMap: cashT, emissiveIntensity: 0.8 });
  const drones = [0, 1, 2].map(() => {
    const d = new THREE.Group(); d.visible = false; root.add(d);
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 1.9), droneM); d.add(b);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 0.1), new THREE.MeshBasicMaterial({ color: 0xff2850 })); eye.position.set(0, 0.25, 0.98); d.add(eye);
    const l = label('BRRR', '#3dff8a'); l.scale.set(3.4, 0.85, 1); l.position.y = 1.9; d.add(l);
    return { d, x: 0, z: 0, on: false };
  });

  // ---------- точки появления блоков: все проходимые тайлы, кроме площадок ----------
  const spots = [];
  for (let i = 0; i < TN; i++) for (let j = 0; j < TN; j++) {
    const ch = g[i][j]; if (SOLID.has(ch) || ch === 's') continue;
    if (pads.some((p) => Math.abs(p.x - tc(i)) < 1 && Math.abs(p.z - tc(j)) < 1)) continue;
    spots.push([tc(i), tc(j), ch === '$' ? 1 : 0]);
  }

  // ---------- кадр: срез домов перед KAI, анимации ----------
  const CD = new THREE.Vector2(-26, 45).normalize();   // направление на камеру по земле (как CAM_OFF в world.js)
  let lastK = [1e9, 1e9];
  function update(t, dt, kx, kz) {
    if (Math.hypot(kx - lastK[0], kz - lastK[1]) > 0.4) {
      lastK = [kx, kz];
      for (const b of B) {
        const dx = b.x - kx, dz = b.z - kz, along = dx * CD.x + dz * CD.y, perp = Math.abs(dx * CD.y - dz * CD.x);
        b.tgt = along > -2.5 && along < b.h * 1.6 + 3 && perp < 6.5 ? 1.2 : b.h;
      }
      const dx = PR.x - kx, dz = PR.z - kz, along = dx * CD.x + dz * CD.y;
      PR.tgt = along > 0 && Math.abs(dx * CD.y - dz * CD.x) < PR.w / 2 + 5 && Math.abs(dz) < PR.d ? 2 : PR.h;
    }
    let ch = false;
    for (let k = 0; k < B.length; k++) { const b = B[k]; if (Math.abs(b.cur - b.tgt) > 0.02) { b.cur += (b.tgt - b.cur) * Math.min(1, dt * 9); setB(k); ch = true; } }
    if (ch) { bMesh.instanceMatrix.needsUpdate = true; rim.instanceMatrix.needsUpdate = true; asic.instanceMatrix.needsUpdate = true; }
    if (Math.abs(PR.cur - PR.tgt) > 0.02) { PR.cur += (PR.tgt - PR.cur) * Math.min(1, dt * 9); printer.scale.y = PR.cur; }
    prCoin.position.set(PR.x, PR.cur + 4.5, PR.z); prCoin.rotation.y = t * 1.5; prLab.position.set(PR.x, PR.cur + 9, PR.z);
    gates[gates.length - 1].sp.position.y = PR.cur + 1;
    sCube.rotation.y = t * 0.8; sCube.position.y = 2.7 + Math.sin(t * 2) * 0.2;
    for (const p of pads) { const s = 1 + Math.sin(t * 4 + p.x) * 0.08; p.m.scale.set(s, 1, s); p.m.rotation.y = t * (p.secret ? -1.5 : 1); }
    for (const s of secrets) s.glow.material.opacity = 0.45 + Math.sin(t * 3 + s.x) * 0.25;
    for (const gt of gates) gt.door.material.color.setScalar(1).multiply(col.set(gt.lockC ?? DCOL[gt.final ? 'print' : DIST(gt.j)])).multiplyScalar(1 + Math.sin(t * 3 + gt.x) * 0.25);
  }
  // отметки над входами: ✓ побеждён, 🔒 закрыт
  function setGates(beat, finalOpen, lockedIds = []) {
    for (const gt of gates) {
      if (gt.mark) { gt.g.remove(gt.mark); gt.mark.material.map.dispose(); gt.mark.material.dispose(); gt.mark = null; }
      const done = !!beat[gt.id], locked = gt.final ? !finalOpen : lockedIds.includes(gt.id);
      gt.lockC = locked ? 0x553344 : null;
      gt.sp.material.color.setScalar(locked ? 0.35 : done ? 0.6 : 1);
      if (done || locked) { const m = label(done ? '✓' : '🔒', done ? '#3dff8a' : '#ff4f6a'); m.scale.set(3, 0.75, 1); m.position.set(0, gt.final ? 0 : 5.4, 0); if (gt.final) m.position.y = -1; gt.g.add(m); gt.mark = m; }
    }
  }
  return {
    root, tiles: g, TS, TN, start: [tc(9), tc(13)], half: (TN * TS) / 2,
    isSolidAt, tileAt: (x, z) => tile(ti(x), ti(z)), tileIJ: (x, z) => [ti(x), ti(z)], tc,
    spots, secrets, pads, gates, drones, printer: [PR.x, PR.z + PR.d / 2 + 2],
    update, setGates, district: (z) => DIST(Math.max(0, Math.min(TN - 1, ti(z)))),
  };
}
