// BLOCK HUNTERS — мини-приложение Telegram. Мир взят из game/xworld/scene.js (стиль xworld 25.11), сверху — игра «охота за блоками».
// Лёгкий: изометрическая камера, инстансинг, без теней; свой bloom на 1/4 разрешения. Качество само снижается, если телефон не тянет.
import * as THREE from 'three';
import { BRAND } from './brand.js';

const Q = new URLSearchParams(location.search);
// 03.12 шаг 2: рисованный режим (BRAND.art): плоская заливка в 3 тона, чёрный контур по глубине, фон — нарисованный город. ?toon=0 — старый неон
const TOON = !!BRAND.art && Q.get('toon') !== '0';
const BLOOM = !TOON && Q.get('bloom') !== '0';
let QUAL = +(Q.get('q') || 1);
const CY = 0x19e3ff, MG = 0xff2e97, OR = 0xff8a1a;

// ---------- рендер ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
let PR = Math.min(devicePixelRatio, 1.5) * QUAL;
renderer.setPixelRatio(PR); renderer.setSize(innerWidth, innerHeight);
document.getElementById('world').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05060a);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -400, 400);
function fit(zoom) { const a = innerWidth / innerHeight; camera.left = -zoom * a; camera.right = zoom * a; camera.top = zoom; camera.bottom = -zoom; camera.updateProjectionMatrix(); }
scene.add(new THREE.HemisphereLight(0x8a9cc8, 0x14141c, 1.25));
const key = new THREE.DirectionalLight(0xb4c6ff, 1.0); key.position.set(-30, 60, 40); scene.add(key);

// ---------- текстуры (маленькие canvas, без файлов) ----------
function tex(w, h, draw, nearest = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (nearest) t.magFilter = t.minFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function noise(g, w, h, base, spread) {
  if (TOON) spread *= 0.18;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = base + (Math.random() - 0.5) * spread; g.fillStyle = `rgb(${v * 0.9 | 0},${v * 0.95 | 0},${v * 1.15 | 0})`; g.fillRect(x, y, 1, 1); }
}
const stone = tex(16, 16, (g) => noise(g, 16, 16, 62, 30));
const soil = tex(16, 16, (g) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 34 + Math.random() * 22; g.fillStyle = `rgb(${v * 1.25 | 0},${v * 0.95 | 0},${v * 0.8 | 0})`; g.fillRect(x, y, 1, 1); } });
const grass = tex(16, 16, (g) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 30 + Math.random() * 26; g.fillStyle = `rgb(${v * 0.6 | 0},${v * 1.6 | 0},${v * 0.65 | 0})`; g.fillRect(x, y, 1, 1); } });
// ₿: тёмный камень + горящий оранжевый знак (эмиссив)
const btcE = TOON   // рисованный режим: ₿ крупнее, с тёмной обводкой, без пикселей
  ? tex(64, 64, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.font = '900 46px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#3a1800'; g.strokeText('₿', 32, 34); g.fillStyle = '#ffb02e'; g.fillText('₿', 32, 34); g.fillStyle = '#ffe08a'; g.fillText('₿', 31, 32); }, false)
  : tex(32, 32, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#ff9a2a'; g.font = 'bold 24px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₿', 16, 17); g.fillStyle = '#ffd27a'; g.fillText('₿', 15.5, 16.5); }, false);
const codeE = TOON ? tex(128, 128, (g) => {   // рисованный: крупный ₿ с обводкой и «строки кода» полосками
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.font = '900 70px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 9; g.strokeStyle = '#3a1800'; g.strokeText('₿', 46, 64); g.fillStyle = '#ffb02e'; g.fillText('₿', 46, 64);
  g.fillStyle = '#ffcf6a'; for (let y = 22; y < 110; y += 11) { g.fillRect(88, y, 8 + Math.random() * 24, 5); }
}, false) : tex(64, 64, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ff9a2a'; g.font = 'bold 34px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₿', 22, 30);
  g.fillStyle = 'rgba(255,190,120,.7)'; for (let y = 10; y < 58; y += 5) g.fillRect(42, y, 4 + Math.random() * 14, 2);
}, false);
const winE = (c) => tex(16, 32, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 16, 32); for (let y = 2; y < 32; y += 4) for (let x = 2; x < 16; x += 4) if (Math.random() < 0.55) { g.fillStyle = Math.random() < 0.8 ? c : '#ffffff'; g.fillRect(x, y, 2, 2); } });

const M = {
  stone: new THREE.MeshLambertMaterial({ map: stone }),
  soil: new THREE.MeshLambertMaterial({ map: soil }),
  grass: new THREE.MeshLambertMaterial({ map: grass }),
  asphalt: new THREE.MeshLambertMaterial({ color: 0x24263a }),
  btc: new THREE.MeshLambertMaterial({ map: stone, emissive: 0xffffff, emissiveMap: btcE, emissiveIntensity: 1.35 }),
  core: new THREE.MeshLambertMaterial({ map: stone, emissive: 0xffffff, emissiveMap: codeE, emissiveIntensity: 1.4 }),
  cy: new THREE.MeshBasicMaterial({ color: new THREE.Color(CY).multiplyScalar(1.6) }),
  mg: new THREE.MeshBasicMaterial({ color: new THREE.Color(MG).multiplyScalar(1.6) }),
  white: new THREE.MeshBasicMaterial({ color: 0xffffff }),
};

// рисованный режим: стены небоскрёбов с жёлтыми окнами (как на карте главы), оранжевый бортик крыши
const TM = TOON ? (() => {
  const wt = tex(32, 64, (g) => { g.fillStyle = '#22344a'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#1a2a3e'; g.fillRect(0, 0, 32, 2);
    for (let y = 4; y < 64; y += 8) for (let x = 3; x < 32; x += 8) { const r = Math.random(); g.fillStyle = r < 0.45 ? '#ffc93d' : r < 0.6 ? '#ffe27a' : '#2c4560'; g.fillRect(x, y, 4, 5); } });
  wt.repeat.set(0.5, 0.5);
  return { wall: new THREE.MeshLambertMaterial({ map: wt, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.35 }),
           rim: new THREE.MeshBasicMaterial({ color: 0xff9a1f }) };
})() : null;
// ---------- остров: каменная плита, верх по типу, неоновая кайма (циан сверху, маджента снизу) ----------
const islands = [];
const rimGeo = new THREE.BoxGeometry(1, 1, 1);
function island(x, y, z, w, d, top = 'stone', h = 3.6) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const tops = { stone: M.stone, soil: M.soil, grass: M.grass, asphalt: M.asphalt };
  if (TOON) h = 16 + ((x * 7 + z * 3) % 5 + 5) % 5;   // остров = крыша небоскрёба: высокий корпус с окнами, как на карте
  const side = TOON ? TM.wall : M.stone;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, tops[top], side, side, side]);
  const uv = slab.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * (i >= 8 && i < 12 ? d : h) / 4);
  slab.position.y = -h / 2; g.add(slab);
  const rim = (yy, m, t) => {
    for (const [px, pz, sx, sz] of [[0, d / 2 + 0.06, w + 0.2, t], [0, -d / 2 - 0.06, w + 0.2, t], [w / 2 + 0.06, 0, t, d + 0.2], [-w / 2 - 0.06, 0, t, d + 0.2]]) {
      const r = new THREE.Mesh(rimGeo, m); r.scale.set(sx, t, sz); r.position.set(px, yy, pz); g.add(r);
    }
  };
  if (TOON) rim(-0.12, TM.rim, 0.24); else { rim(-0.15, M.cy, 0.14); rim(-h + 0.25, M.mg, 0.16); }
  g.userData.size = [w, d]; islands.push(g); return g;
}

// ---------- сцена как xworld-014 ----------
// ядро: большой куб ₿ с «кодом»
const coreIs = island(-4, 0, -6, 9, 9, 'stone');
const core = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 7), [M.core, M.core, M.btc, M.stone, M.core, M.core]); core.position.y = 3.5; coreIs.add(core);
const coreEdge = new THREE.LineSegments(new THREE.EdgesGeometry(core.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color(CY).multiplyScalar(1.3) })); coreEdge.position.copy(core.position); coreIs.add(coreEdge);

// город-башни на приподнятом острове
const city = island(-8, 3.2, -19, 13, 8, 'stone', 2.6);
const wc = winE('#19e3ff'), wm = winE('#ff2e97');
const tw = [[-4.5, 0, 6], [-2, -1.5, 9], [0.5, 1, 12], [3, -1, 8], [5, 1.5, 10], [-5, 2.5, 5], [1.5, 2.8, 7], [4, -2.5, 6]];
tw.forEach(([x, z, h], k) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 1.8), new THREE.MeshLambertMaterial({ color: 0x24304a, emissive: 0xffffff, emissiveMap: k % 3 ? wc : wm, emissiveIntensity: 1.0 }));
  m.material.emissiveMap = m.material.emissiveMap.clone(); m.material.emissiveMap.repeat.set(1, h / 4);
  m.position.set(x, h / 2, z); city.add(m);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.18, 1.95), k % 3 ? M.cy : M.mg); cap.position.set(x, h, z); city.add(cap);
});

// шахта: яма с лавой, экскаватор, грузовички, бассейн
const mine = island(-21, 0, -1, 15, 13, 'soil', 3);
const lavaGeo = new THREE.BoxGeometry(0.9, 0.9, 0.9);
const LN = 260; const lava = new THREE.InstancedMesh(lavaGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), LN);
const o = new THREE.Object3D(), col = new THREE.Color();
for (let n = 0; n < LN; n++) {
  const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 4.4;
  o.position.set(-2 + Math.cos(a) * r, 0.1 + Math.random() * 0.25 + (r / 4.4) * 0.5, 1 + Math.sin(a) * r * 0.85); o.rotation.set(0, Math.random(), 0); o.updateMatrix(); lava.setMatrixAt(n, o.matrix);
  const rr = Math.random(); lava.setColorAt(n, rr < 0.12 ? col.set(0x2a1a14) : col.set(rr < 0.4 ? 0xffd35a : rr < 0.75 ? 0xff7a1a : 0xff3d0a).multiplyScalar(1.4));
}
mine.add(lava);
const pit = new THREE.Mesh(new THREE.CircleGeometry(4.7, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4a0a).multiplyScalar(1.2) })); pit.rotation.x = -Math.PI / 2; pit.scale.set(1, 0.85, 1); pit.position.set(-2, 0.06, 1); mine.add(pit);
const rimS = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.55, 4, 20), M.soil); rimS.rotation.x = Math.PI / 2; rimS.scale.set(1, 0.85, 1.4); rimS.position.set(-2, 0.35, 1); mine.add(rimS);
const lavaLight = new THREE.PointLight(0xff7a1a, 40, 22, 1.5); lavaLight.position.set(-2, 2, 1); mine.add(lavaLight);
function machine(parent, x, z, rot, arm) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), new THREE.MeshLambertMaterial({ color: 0x2a3550, emissive: CY, emissiveIntensity: 0.5 })); body.position.y = 0.6; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.8), M.cy); cab.position.set(-0.3, 1.3, 0); g.add(cab);
  if (arm) { const a = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 0.3), new THREE.MeshLambertMaterial({ color: 0x2a3550, emissive: CY, emissiveIntensity: 0.8 })); a.position.set(1.6, 2.1, 0); a.rotation.z = 0.55; g.add(a); g.userData.arm = a; }
  return g;
}
const exc = machine(mine, 3.8, -1.5, -0.6, true); exc.scale.setScalar(1.7); machine(mine, -5.5, -4.2, 0.4, false).scale.setScalar(1.6); const truck = machine(mine, 0.5, 4.8, 1.2, false); truck.scale.setScalar(1.6);
const waterT = tex(16, 16, (g) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = Math.random(); g.fillStyle = v < 0.15 ? '#9ff3ff' : v < 0.6 ? '#1a8fd0' : '#0d5f9a'; g.fillRect(x, y, 1, 1); } }); waterT.repeat.set(3, 3);
const pool = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 4), new THREE.MeshBasicMaterial({ map: waterT, color: new THREE.Color(1.1, 1.1, 1.1) })); pool.position.set(5.5, 0.05, -4); mine.add(pool);
// башенка ₿ над шахтой
const towerIs = island(-21, 1.5, -12, 5, 5, 'stone', 1.6);
const tB = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 3.4), M.btc); tB.position.y = 1.7; towerIs.add(tB);

// трасса: S-образное кольцо, огни по краям, машинки
const trackIs = island(-6, 0, 11, 18, 13, 'stone');
const curve = new THREE.CatmullRomCurve3([[-7, -4], [-7, 4], [-3, 5.3], [0, 3.4], [3, 5.3], [7, 4], [7, -4], [3, -5.3], [0, -3.4], [-3, -5.3]].map(([x, z]) => new THREE.Vector3(x, 0.05, z)), true, 'catmullrom', 0.5);
{
  const N = 220, pos = [], idx = [], dots = [];
  for (let i = 0; i <= N; i++) {
    const p = curve.getPointAt(i / N), tg = curve.getTangentAt(i / N), nx = -tg.z, nz = tg.x, hw = 1.1;
    pos.push(p.x + nx * hw, 0.06, p.z + nz * hw, p.x - nx * hw, 0.06, p.z - nz * hw);
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    if (i % 2 === 0) dots.push([p.x + nx * (hw + 0.15), p.z + nz * (hw + 0.15), i % 4 ? MG : 0xffffff], [p.x - nx * (hw + 0.15), p.z - nz * (hw + 0.15), i % 4 ? MG : 0xffffff]);
  }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
  trackIs.add(new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ color: 0x4a4f72, side: THREE.DoubleSide })));
  const dm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.12, 0.22), new THREE.MeshBasicMaterial({ color: 0xffffff }), dots.length);
  dots.forEach(([x, z, c], n) => { o.position.set(x, 0.12, z); o.rotation.set(0, 0, 0); o.updateMatrix(); dm.setMatrixAt(n, o.matrix); dm.setColorAt(n, col.set(c).multiplyScalar(1.5)); });
  trackIs.add(dm);
}
const cars = [];
[0xff5a5a, 0x5ab0ff, 0xffd35a, 0xb07aff, 0x7affc1].forEach((c, n) => {
  const car = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.5), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 })); b.position.y = 0.3; car.add(b);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.42), M.mg); tail.position.set(-0.46, 0.32, 0); car.add(tail);
  trackIs.add(car); cars.push({ car, u: n / 5 });
});
// маленький «гараж» на трассе
const garage = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 2.2), M.stone); garage.position.set(0, 0.7, 0); trackIs.add(garage);

// поле кубов ₿ (инстансинг) и лучи-связи от ядра
const field = island(11, 0, 6, 15, 11, 'grass');
const fc = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) fc.push([-5 + i * 3.4, -3 + j * 3.2]);
const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), M.btc, fc.length);
fc.forEach(([x, z], n) => { o.position.set(x, 1.2, z); o.rotation.set(0, 0, 0); o.updateMatrix(); cubes.setMatrixAt(n, o.matrix); });
field.add(cubes);
const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(CY).multiplyScalar(1.2), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
const beams = [];
function beam(a, b, r = 0.35) {
  const len = a.distanceTo(b); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8, 1, true), beamMat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); m.rotateX(Math.PI / 2); scene.add(m); beams.push(m); return m;
}
const coreW = new THREE.Vector3(-4, 4, -6);
[[0, 0], [1, 1], [2, 0], [3, 2]].forEach(([i, j]) => beam(coreW, new THREE.Vector3(11 + fc[i * 3 + j][0], 1.4, 6 + fc[i * 3 + j][1]), 0.42));

// портал: две колонны с ₿, маджента внутри, рамка с кристаллами
const portalIs = island(20, 0, -9, 17, 11, 'grass');
const pillarE = btcE.clone(); pillarE.repeat.set(1, 3); const pillarM = new THREE.MeshLambertMaterial({ map: stone, emissive: 0xffffff, emissiveMap: pillarE, emissiveIntensity: 1.0 });
[-2.2, 2.2].forEach((x) => {
  const p = new THREE.Mesh(new THREE.BoxGeometry(2.6, 10, 2.6), pillarM); p.position.set(x - 3, 5, -1); portalIs.add(p);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(p.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color(CY).multiplyScalar(1.4) })); e.position.copy(p.position); portalIs.add(e);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.5, 2.7), M.mg); inner.position.set(x - 3 + (x < 0 ? 1.4 : -1.4), 4.6, -1); portalIs.add(inner);
});
const frame = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5, 2), M.stone); frame.position.set(5, 2.5, 1); portalIs.add(frame);
const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.8), new THREE.MeshBasicMaterial({ color: 0x14081a })); glass.position.set(5, 2.6, 2.01); portalIs.add(glass);
const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4.3, 3.9, 0.1)), new THREE.LineBasicMaterial({ color: new THREE.Color(MG).multiplyScalar(1.6) })); fr.position.set(5, 2.6, 2.05); portalIs.add(fr);
const cr1 = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), M.cy); cr1.scale.set(0.8, 1.4, 0.8); cr1.position.set(4.2, 2.6, 2.3); portalIs.add(cr1);
const cr2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), M.mg); cr2.scale.set(0.8, 1.4, 0.8); cr2.position.set(5.9, 2.3, 2.3); portalIs.add(cr2);
beam(new THREE.Vector3(14, 0.3, -2.5), new THREE.Vector3(14, 0.3, -6), 0.15);

// мельница на краю поля
const mill = new THREE.Group(); mill.position.set(5.5, 0, -3.5); field.add(mill);
const mt = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6, 1.8), M.btc); mt.position.y = 3; mill.add(mt);
const blades = new THREE.Group(); blades.position.set(0, 5.6, 1); mill.add(blades);
for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 0.1), M.cy); b.position.y = 1.7; const p = new THREE.Group(); p.rotation.z = k * Math.PI / 2; p.add(b); blades.add(p); }

// ---------- KAI по аватарке ₿88 ----------
function kaiModel(visor = CY) {
  const k = new THREE.Group();
  const silver = new THREE.MeshLambertMaterial({ color: 0xc9d0da, emissive: 0x30384a }), dark = new THREE.MeshLambertMaterial({ color: 0x1c1f2a });
  const vis = new THREE.MeshBasicMaterial({ color: new THREE.Color(visor).multiplyScalar(1.8) });
  const add = (geo, m, x, y, z, p = k) => { const s = new THREE.Mesh(geo, m); s.position.set(x, y, z); p.add(s); return s; };
  const lg = new THREE.BoxGeometry(0.28, 0.8, 0.3); lg.translate(0, -0.4, 0);
  const legL = new THREE.Group(); legL.position.set(-0.17, 0.82, 0); k.add(legL); add(lg, dark, 0, 0, 0, legL);
  const legR = new THREE.Group(); legR.position.set(0.17, 0.82, 0); k.add(legR); add(lg, dark, 0, 0, 0, legR);
  add(new THREE.BoxGeometry(0.7, 0.7, 0.4), silver, 0, 1.18, 0);
  const em = add(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: btcE, transparent: true, blending: THREE.AdditiveBlending }), 0, 1.25, 0.21);
  em.material.color = new THREE.Color(1.4, 1.4, 1.4);
  add(new THREE.BoxGeometry(0.2, 0.16, 0.2), dark, 0, 1.6, 0);
  const helm = new THREE.Group(); helm.position.y = 1.92; k.add(helm);
  add(new THREE.BoxGeometry(0.64, 0.56, 0.6), silver, 0, 0.04, 0, helm);
  add(new THREE.BoxGeometry(0.66, 0.16, 0.62), dark, 0, -0.06, 0, helm);
  add(new THREE.BoxGeometry(0.46, 0.06, 0.04), vis, 0, -0.06, 0.32, helm);
  [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.08, 0.2, 0.2), silver, s * 0.36, -0.06, 0, helm));
  k.userData = { legL, legR };
  return k;
}
const kai = kaiModel(); kai.scale.setScalar(1.7); kai.position.set(-6.2, 0, 4.2); field.add(kai); kai.rotation.y = 0.4;
// монеты-награды над полем
const coinGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.12, 12); coinGeo.rotateX(Math.PI / 2);
const coins = new THREE.InstancedMesh(coinGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb52a).multiplyScalar(1.4) }), 5);
field.add(coins);

// ---------- дешёвый bloom: яркое → 1/4 разрешения → размытие по X и Y → сложение ----------
const W = () => Math.floor(innerWidth * PR), H = () => Math.floor(innerHeight * PR);
const rtMain = new THREE.WebGLRenderTarget(W(), H(), TOON ? { depthTexture: new THREE.DepthTexture(W(), H()) } : {});
const rtA = new THREE.WebGLRenderTarget(W() >> 2, H() >> 2), rtB = new THREE.WebGLRenderTarget(W() >> 2, H() >> 2);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const brightM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: vs,
  fragmentShader: 'uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = (texture2D(t, vUv+px).rgb + texture2D(t, vUv-px).rgb + texture2D(t, vUv+vec2(px.x,-px.y)).rgb + texture2D(t, vUv+vec2(-px.x,px.y)).rgb) * 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.85, 1.6, l), 1.0); }' });
const blurM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: vs,
  fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d*1.38).rgb + texture2D(t, vUv - d*1.38).rgb) * 0.316; c += (texture2D(t, vUv + d*3.23).rgb + texture2D(t, vUv - d*3.23).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }' });
const finalM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b: { value: null }, k: { value: BLOOM ? 0.9 : 0 } }, vertexShader: vs,
  fragmentShader: 'uniform sampler2D t; uniform sampler2D b; uniform float k; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb * k; c = c / (1.0 + c * 0.12); float v = smoothstep(1.15, 0.35, length(vUv - 0.5) * 1.4); gl_FragColor = vec4(c * mix(0.55, 1.0, v), 1.0);\n#include <colorspace_fragment>\n}' });
// рисованный проход: контур по второй производной глубины (рёбра и силуэты), лёгкая постеризация, фон-город по «cover»
const bgT = TOON ? new THREE.TextureLoader().load('media/art/map-ch1.webp') : null; if (bgT) bgT.colorSpace = THREE.SRGBColorSpace;
const toonM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dep: { value: null }, bg: { value: bgT }, px: { value: new THREE.Vector2() }, asp: { value: 1 }, bgA: { value: 768 / 1344 }, dz: { value: 1e-4 } }, vertexShader: vs,
  fragmentShader: `uniform sampler2D t; uniform sampler2D dep; uniform sampler2D bg; uniform vec2 px; uniform float asp; uniform float bgA; uniform float dz; varying vec2 vUv;
  void main(){
    float c = texture2D(dep, vUv).r;
    float l = texture2D(dep, vUv - vec2(px.x, 0.)).r, r = texture2D(dep, vUv + vec2(px.x, 0.)).r, u = texture2D(dep, vUv + vec2(0., px.y)).r, d = texture2D(dep, vUv - vec2(0., px.y)).r;
    float lap = abs(l + r + u + d - 4.0 * c);
    float sil = max(max(abs(l - c), abs(r - c)), max(abs(u - c), abs(d - c)));
    float e = max(smoothstep(dz * 0.5, dz * 1.4, lap), smoothstep(dz * 6.0, dz * 14.0, sil));
    vec3 col;
    if (c > 0.9999 && l > 0.9999 && r > 0.9999 && u > 0.9999 && d > 0.9999) {
      vec2 b = vUv - 0.5; if (asp < bgA) b.x *= asp / bgA; else b.y *= bgA / asp; b += 0.5;
      col = texture2D(bg, b).rgb * 0.5 + vec3(0.02, 0.03, 0.06);
    } else {
      col = texture2D(t, vUv).rgb;
      col = min(col, vec3(1.0));
      col = floor(col * 6.0 + 0.5) / 6.0 * 0.35 + col * 0.65;
    }
    col = mix(col, vec3(0.043, 0.024, 0.125), e);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }` });
function pass(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qc); }
function draw() {
  if (TOON) { renderer.setRenderTarget(rtMain); renderer.render(scene, camera); toonM.uniforms.t.value = rtMain.texture; toonM.uniforms.dep.value = rtMain.depthTexture;
    toonM.uniforms.px.value.set(1.8 / W(), 1.8 / H()); toonM.uniforms.asp.value = innerWidth / innerHeight;
    toonM.uniforms.dz.value = (camera.top - camera.bottom) / H() / 800 * 1.8;   // шаг глубины на пиксель: контур одной толщины при любом зуме
    pass(toonM, null); return; }
  if (!BLOOM) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
  renderer.setRenderTarget(rtMain); renderer.render(scene, camera);
  brightM.uniforms.t.value = rtMain.texture; brightM.uniforms.px.value.set(1 / W(), 1 / H()); pass(brightM, rtA);
  for (let i = 0; i < 2; i++) {
    blurM.uniforms.t.value = rtA.texture; blurM.uniforms.d.value.set(4 / W() * (i + 1), 0); pass(blurM, rtB);
    blurM.uniforms.t.value = rtB.texture; blurM.uniforms.d.value.set(0, 4 / H() * (i + 1)); pass(blurM, rtA);
  }
  finalM.uniforms.t.value = rtMain.texture; finalM.uniforms.b.value = rtA.texture; pass(finalM, null);
}
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); rtMain.setSize(W(), H()); if (rtMain.depthTexture) { rtMain.depthTexture.image.width = W(); rtMain.depthTexture.image.height = H(); } rtA.setSize(W() >> 2, H() >> 2); rtB.setSize(W() >> 2, H() >> 2); });


// =====================================================================================
// ---------- игра «охота за блоками»: тап — KAI летит туда на ховерборде, собирает блоки ----------
// =====================================================================================
field.remove(kai); scene.add(kai); kai.position.set(7.7, 0, 4.6); kai.rotation.y = 0.4;
const board = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.5), M.cy); board.position.y = 0.06; kai.add(board);
field.remove(coins); scene.add(coins);
// 03.12: рисованный KAI (выбор владельца, вариант 1) — спрайт-картинка вместо кубического робота: стойка, бег, оглушение.
// Смотрит по ходу движения (отражение по экрану). Кубическая модель скрыта, ховерборд — только над пропастью.
const kaiSpr = (() => {
  const L = new THREE.TextureLoader(), t = {};
  for (const k of ['idle', 'run', 'hit']) { const tx = L.load('media/toon/kai-' + k + '.webp'); tx.colorSpace = THREE.SRGBColorSpace; t[k] = tx; }
  const m = new THREE.SpriteMaterial({ map: t.idle, transparent: true, depthWrite: false, alphaTest: 0.35 }); m.color.setScalar(0.9);
  const s = new THREE.Sprite(m); s.center.set(0.5, 0.03); s.scale.set(2.4, 2.4, 1); s.renderOrder = 3; kai.add(s);
  kai.children.forEach((c) => { if (c !== s && c !== board) c.visible = false; });
  return { s, m, t, flip: false, cur: 'idle' };
})();
const camR = new THREE.Vector3();
function kaiLook(moving, stun, dx, dz) {
  const want = stun ? 'hit' : moving ? 'run' : 'idle';
  if (want !== kaiSpr.cur) { kaiSpr.cur = want; kaiSpr.m.map = kaiSpr.t[want]; kaiSpr.m.needsUpdate = true; }
  if (moving) {
    camR.setFromMatrixColumn(camera.matrixWorld, 0);
    const f = dx * camR.x + dz * camR.z < -0.05 ? true : dx * camR.x + dz * camR.z > 0.05 ? false : kaiSpr.flip;
    if (f !== kaiSpr.flip) { kaiSpr.flip = f; for (const k in kaiSpr.t) { kaiSpr.t[k].repeat.x = f ? -1 : 1; kaiSpr.t[k].offset.x = f ? 1 : 0; } }
  }
  kaiSpr.s.position.y = moving ? Math.abs(Math.sin(t * 13)) * 0.09 : Math.sin(t * 4) * 0.02;
}

// точки, где появляются блоки (верх островов, без зданий)
const SPOTS = [
  [-13, 6], [-13, 16], [1, 16], [1, 6], [-6, 16.5], [-6, 5.5], [-10, 11], [-2, 11],          // трасса
  [4.5, 11], [8, 1.2], [11, 11.1], [18, 11], [4.2, 6.2], [11.1, 1.2], [18, 7.8], [18, 1.5],   // поле
  [13, -5], [17, -5], [22, -5], [27, -13], [27, -5], [17, -13], [22, -13],                    // портал
  [-15, -6], [-15, 4], [-24, -6], [-27.5, 4.5], [-16, 0], [-28, 0],                          // шахта
  [-8, -2], [0, -2], [0, -10], [-8, -10],                                                     // ядро
];
const LEGEND = [0, 9, 170, 57043, 100000, 210000, 420000, 481824, 500000, 630000, 709632, 767430, 777777, 840000];
const fmt = (n) => '#' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const blockGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5), ringGeo = new THREE.TorusGeometry(1.3, 0.09, 4, 24); ringGeo.rotateX(Math.PI / 2);
const skyGeo = new THREE.CylinderGeometry(0.25, 0.25, 30, 6, 1, true);
const mBlock = new THREE.MeshLambertMaterial({ map: stone, emissive: 0xffffff, emissiveMap: btcE, emissiveIntensity: 1.5 });
const mLegend = new THREE.MeshLambertMaterial({ color: 0xff6ab8, emissive: new THREE.Color(MG), emissiveIntensity: 1.6 });
const mSky = new THREE.MeshBasicMaterial({ color: new THREE.Color(MG).multiplyScalar(1.3), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
function label(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = 'rgba(5,8,14,.82)'; g.fillRect(0, 8, 256, 48); g.strokeStyle = color; g.lineWidth = 3; g.strokeRect(2, 9, 252, 46);
  g.fillStyle = color; g.font = 'bold 30px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 33);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); s.scale.set(4, 1, 1); s.renderOrder = 5; return s;
}
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
const CAM_OFF = new THREE.Vector3(-26, 34, 45).normalize().multiplyScalar(80);

const G = {
  state: 'menu', time: 0, left: 60, score: 0, n: 0, l: 0, blocks: [], target: null, nextLegend: 10, events: [],
  camPos: new THREE.Vector3(0, 0, -1), fps: 0,
};
function islandTop(x, z) {
  let y = null;
  for (const g of islands) { const [w, d] = g.userData.size; if (Math.abs(x - g.position.x) <= w / 2 && Math.abs(z - g.position.z) <= d / 2) y = Math.max(y ?? -99, g.position.y); }
  return y;
}
// ---------- стены: KAI не проходит сквозь здания (прямоугольники в мировых координатах: x, z, полуширина, полуглубина) ----------
const SOLIDS = [
  [-4, -6, 3.5, 3.5],                                            // куб ядра
  ...tw.map(([x, z]) => [-8 + x, -19 + z, 0.9, 0.9]),             // башни города
  [-21, -12, 1.7, 1.7],                                          // куб ₿ на башне
  [-17.2, -2.5, 1.4, 1.1], [-26.5, -5.2, 1.3, 1], [-20.5, 3.8, 1.3, 1],   // машины шахты
  [-6, 11, 1.3, 1.1],                                            // гараж
  ...fc.map(([x, z]) => [11 + x, 6 + z, 1.2, 1.2]),               // поле кубов ₿
  [16.5, 2.5, 0.9, 0.9],                                         // мельница
  [14.8, -10, 1.3, 1.3], [19.2, -10, 1.3, 1.3], [25, -8, 2.75, 1], // колонны портала и рамка
];
const KR = 0.45;   // «толщина» KAI
function collide(p) {
  for (let it = 0; it < 2; it++) for (const [x, z, hw, hd] of SOLIDS) {
    const dx = p.x - x, dz = p.z - z, ox = hw + KR - Math.abs(dx), oz = hd + KR - Math.abs(dz);
    if (ox > 0 && oz > 0) { if (ox < oz) p.x += Math.sign(dx || 1) * ox; else p.z += Math.sign(dz || 1) * oz; }
  }
}
// сетка 0.5 м и поиск пути (A*): KAI обходит здания, а не упирается в них
const GC = 0.5, GX0 = -32, GZ0 = -24, GNX = 128, GNZ = 92, wall = new Uint8Array(GNX * GNZ);
for (let i = 0; i < GNX; i++) for (let j = 0; j < GNZ; j++) {
  const x = GX0 + (i + 0.5) * GC, z = GZ0 + (j + 0.5) * GC;
  wall[i * GNZ + j] = SOLIDS.some(([sx, sz, hw, hd]) => Math.abs(x - sx) < hw + KR && Math.abs(z - sz) < hd + KR) ? 1 : 0;
}
const cellOf = (x, z) => Math.min(GNX - 1, Math.max(0, Math.floor((x - GX0) / GC))) * GNZ + Math.min(GNZ - 1, Math.max(0, Math.floor((z - GZ0) / GC)));
const cellXZ = (k) => [GX0 + (Math.floor(k / GNZ) + 0.5) * GC, GZ0 + (k % GNZ + 0.5) * GC];
function nearestFree(k) {
  if (!wall[k]) return k; const ci = Math.floor(k / GNZ), cj = k % GNZ;
  for (let r = 1; r < 20; r++) { let best = -1, bd = 1e9; for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { if (i < 0 || j < 0 || i >= GNX || j >= GNZ || wall[i * GNZ + j]) continue; const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = i * GNZ + j; } } if (best >= 0) return best; }
  return k;
}
function clear(ax, az, bx, bz) {   // прямая без стен?
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (GC * 0.5));
  for (let s = 1; s <= n; s++) if (wall[cellOf(ax + (bx - ax) * s / n, az + (bz - az) * s / n)]) return false;
  return true;
}
const gScore = new Float32Array(GNX * GNZ), from = new Int32Array(GNX * GNZ), seen = new Uint8Array(GNX * GNZ);
function findPath(sx, sz, tx, tz) {
  const s = nearestFree(cellOf(sx, sz)), goal = nearestFree(cellOf(tx, tz));
  const [gx, gz] = wall[cellOf(tx, tz)] ? cellXZ(goal) : [tx, tz];
  if (clear(sx, sz, gx, gz)) return [[gx, gz]];
  seen.fill(0); gScore.fill(1e9); gScore[s] = 0; from[s] = -1;
  const gi = Math.floor(goal / GNZ), gj = goal % GNZ, h = (k) => Math.hypot(Math.floor(k / GNZ) - gi, k % GNZ - gj);
  const heap = [[h(s), s]];
  const push = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  let found = false;
  while (heap.length) {
    const [, k] = pop(); if (seen[k]) continue; seen[k] = 1; if (k === goal) { found = true; break; }
    const i = Math.floor(k / GNZ), j = k % GNZ;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= GNX || nj >= GNZ) continue;
      const n = ni * GNZ + nj; if (wall[n] || seen[n]) continue; if (di && dj && (wall[ni * GNZ + j] || wall[i * GNZ + nj])) continue;
      const g = gScore[k] + (di && dj ? 1.414 : 1); if (g < gScore[n]) { gScore[n] = g; from[n] = k; push([g + h(n), n]); }
    }
  }
  if (!found) return [[gx, gz]];
  const cells = []; for (let k = goal; k !== -1 && k !== s; k = from[k]) cells.unshift(cellXZ(k));
  cells[cells.length - 1] = [gx, gz];
  // сглаживание: пропускаем точки, до которых видно по прямой
  const out = []; let cx = sx, cz = sz, i = 0;
  while (i < cells.length) { let j = cells.length - 1; while (j > i && !clear(cx, cz, cells[j][0], cells[j][1])) j--; out.push(cells[j]); [cx, cz] = cells[j]; i = j + 1; }
  return out;
}
function freeSpot() {
  const busy = G.blocks.map((b) => b.spot);
  const pool = LV?.spots || SPOTS.map((s, i) => i);
  let cand = pool.filter((i) => !busy.includes(i) && Math.hypot(SPOTS[i][0] - kai.position.x, SPOTS[i][1] - kai.position.z) > 5);
  if (!cand.length) cand = pool.filter((i) => !busy.includes(i));
  return cand[(Math.random() * cand.length) | 0];
}
function spawn(legend = false, fud = false) {
  const spot = freeSpot(); if (spot === undefined) return;
  const [x, z] = SPOTS[spot]; const y = islandTop(x, z) ?? 0;
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const cube = new THREE.Mesh(blockGeo, fud ? mFud : legend ? mLegend : mBlock); cube.position.y = 1.4; if (legend) cube.scale.setScalar(1.25); g.add(cube);
  const ring = new THREE.Mesh(ringGeo, legend ? M.mg : M.cy); ring.position.y = 0.1; g.add(ring);
  const num = legend ? LEGEND[(Math.random() * LEGEND.length) | 0] : 870000 + ((Math.random() * 55000) | 0);
  const lab = label(fud ? 'FUD ✕' : fmt(num), fud ? '#ff2850' : legend ? '#ff4fae' : '#5ff0ff'); lab.position.y = 3.3; g.add(lab);
  if (legend) { const sky = new THREE.Mesh(skyGeo, mSky); sky.position.y = 15; g.add(sky); }
  G.blocks.push({ g, cube, lab, spot, legend, fud, num, born: G.time, life: fud ? 9 : legend ? 8 : LV?.haz.fast ? 7 : 1e9 });
}
function removeBlock(b) {
  scene.remove(b.g); b.lab.material.map.dispose(); b.lab.material.dispose(); G.blocks.splice(G.blocks.indexOf(b), 1);
}

// ---------- уровни островов (шаг 2, 30.11): зона, опасности, FX ----------
const ZONES = { track: [0, 8], field: [8, 16], portal: [16, 23], mine: [23, 29], core: [29, 33] };
const zoneSpots = (zs) => zs.flatMap((z) => { const [a, b] = ZONES[z]; return Array.from({ length: b - a }, (_, i) => a + i); });
let LV = null;   // текущий уровень: { zones, haz: { cars, lava, fud, fast }, time, legendEvery }
const mFud = new THREE.MeshLambertMaterial({ color: 0x551018, emissive: new THREE.Color(0xff2850), emissiveIntensity: 1.2 });
// частицы: пул кубиков (вспышка при сборе, пыль ховерборда, брызги лавы)
const PN = 160; const parts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff }), PN);
parts.frustumCulled = false; scene.add(parts);
const P = Array.from({ length: PN }, () => ({ life: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, s: 1 }));
let pI = 0;
function burst(x, y, z, n, color, speed = 6, up = 6, size = 1) {
  for (let i = 0; i < n; i++) {
    const p = P[pI = (pI + 1) % PN]; const a = Math.random() * Math.PI * 2, r = Math.random() * speed;
    Object.assign(p, { life: 0.6 + Math.random() * 0.5, x, y, z, vx: Math.cos(a) * r, vy: up * (0.5 + Math.random()), vz: Math.sin(a) * r, s: size * (0.6 + Math.random() * 0.7) });
    parts.setColorAt(pI, col.set(color).multiplyScalar(1.6));
  }
  parts.instanceColor.needsUpdate = true;
}
burst(0, -99, 0, 1, 0xffffff);
function stepParts(dt) {
  for (let i = 0; i < PN; i++) {
    const p = P[i];
    if (p.life > 0) { p.life -= dt; p.vy -= 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    o.position.set(p.x, p.life > 0 ? p.y : -99, p.z); o.rotation.set(p.life * 6, p.life * 4, 0); o.scale.setScalar(p.life > 0 ? p.s * Math.min(1, p.life * 2.5) : 0.0001); o.updateMatrix(); parts.setMatrixAt(i, o.matrix);
  }
  parts.instanceMatrix.needsUpdate = true;
}
// тень KAI (пятно)
const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
// лава шахты: извержение (предупреждение 1.2 с, выброс 0.8 с) — центр ямы в мировых координатах
const LAVA_C = [mine.position.x - 2, mine.position.z + 1];
const lavaS = { t: 0, phase: 'calm' };
const carWorld = (c) => [trackIs.position.x + c.car.position.x, trackIs.position.z + c.car.position.z];
function start(level = null) {
  while (G.blocks.length) removeBlock(G.blocks[0]);
  LV = level ? { zones: level.zones || null, haz: level.haz || {}, time: level.time || 60, legendEvery: level.legendEvery || 13 } : { zones: null, haz: {}, time: 60, legendEvery: 13 };
  LV.spots = LV.zones ? zoneSpots(LV.zones) : null;
  Object.assign(G, { state: 'play', time: 0, left: LV.time, score: 0, n: 0, l: 0, fud: 0, hits: 0, stun: 0, target: null, path: null, pathFor: null, nextLegend: LV.legendEvery * 0.7 + Math.random() * 4, nextFud: 4, events: [] });
  if (LV.spots) { const [x, z] = SPOTS[LV.spots[(Math.random() * LV.spots.length) | 0]]; kai.position.set(x + 1.5, 0, z + 1.5); collide(kai.position); } else kai.position.set(4.2, 0, 4.6);
  lavaS.t = 0; lavaS.phase = 'calm';
  for (let i = 0; i < (LV.spots ? Math.min(5, LV.spots.length - 2) : 5); i++) spawn(false);
}
function tap(clientX, clientY) {
  if (G.state !== 'play') return;
  ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  // сначала — попали ли в блок (он выше земли), потом — точка на земле
  const hits = ray.intersectObjects(G.blocks.map((b) => b.cube), false);
  if (hits.length) { const b = G.blocks.find((x) => x.cube === hits[0].object); G.target = new THREE.Vector3(b.g.position.x, 0, b.g.position.z); return; }
  if (ray.ray.intersectPlane(ground, hit)) G.target = new THREE.Vector3(THREE.MathUtils.clamp(hit.x, -30, 30), 0, THREE.MathUtils.clamp(hit.z, -22, 20));
}
function fitView() {
  const a = innerWidth / innerHeight;
  const zoom = G.state === 'play' ? Math.min(20, Math.max(11, 12.5 / a)) : Math.min(46, Math.max(19, 27 / a));
  fit(zoom);
}
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
let t = 0;
function gameStep(dt) {
  t += dt; G.time += dt;
  // жизнь мира (как в xworld)
  cars.forEach((c) => { c.u = (c.u + dt * 0.06) % 1; const p = curve.getPointAt(c.u), tg = curve.getTangentAt(c.u); c.car.position.set(p.x, 0, p.z); c.car.rotation.y = Math.atan2(-tg.z, tg.x); });
  blades.rotation.z = t * 1.2; exc.userData.arm.rotation.z = 0.55 + Math.sin(t * 1.5) * 0.25;
  lava.material.color.setScalar(0.85 + 0.15 * Math.sin(t * 5)); lavaLight.intensity = 34 + Math.sin(t * 7) * 8;
  beamMat.opacity = 0.22 + 0.1 * Math.sin(t * 3); cr1.rotation.y = t; cr2.rotation.y = -t * 1.3;
  // KAI
  let moving = false;
  if (G.stun > 0) { G.stun -= dt; kai.rotation.y += dt * 14; }
  else if (G.state === 'play' && G.target) {
    // новая цель — строим путь в обход зданий
    if (G.pathFor !== G.target) { G.pathFor = G.target; G.path = findPath(kai.position.x, kai.position.z, G.target.x, G.target.z); }
    const wp = G.path[0], last = G.path.length === 1;
    tmp.set(wp[0] - kai.position.x, 0, wp[1] - kai.position.z); const d = tmp.length();
    if (d > (last ? 0.15 : 0.3)) {
      const sp = Math.min(d, 11 * dt); tmp.normalize();
      kai.position.addScaledVector(tmp, sp); collide(kai.position);
      kai.rotation.y = Math.atan2(tmp.x, tmp.z); moving = true;
      if (Math.random() < dt * 30) burst(kai.position.x - tmp.x * 0.8, kai.position.y + 0.15, kai.position.z - tmp.z * 0.8, 1, 0x00f0ff, 0.6, 1.2, 0.6);
    } else if (last) { G.target = null; G.path = null; G.pathFor = null; } else G.path.shift();
  }
  const top = islandTop(kai.position.x, kai.position.z);
  kai.position.y += ((top === null ? 0.6 : top) - kai.position.y) * Math.min(1, dt * 10);
  board.visible = top === null;
  kaiLook(moving, G.stun > 0, tmp.x, tmp.z);
  if (G.state === 'menu') kai.rotation.y += dt * 0.6;
  // монеты кружат над KAI (в меню)
  for (let n = 0; n < 5; n++) { const a = t * 1.5 + n * 1.25; o.position.set(kai.position.x + Math.cos(a) * 1.6, kai.position.y + 4.4 + Math.sin(t * 3 + n) * 0.25, kai.position.z + Math.sin(a) * 1.3); o.rotation.set(0, t * 4 + n, 0); o.scale.setScalar(G.state === 'play' ? 0.0001 : 1); o.updateMatrix(); coins.setMatrixAt(n, o.matrix); }
  coins.instanceMatrix.needsUpdate = true;
  // блоки
  for (const b of [...G.blocks]) {
    b.cube.rotation.y += dt * (b.legend ? 2.2 : 1.1); b.cube.position.y = 1.4 + Math.sin(t * 3 + b.spot) * 0.15;
    if (G.state !== 'play') continue;
    if (Math.hypot(b.g.position.x - kai.position.x, b.g.position.z - kai.position.z) < 1.7) {
      const bx = b.g.position.x, by = b.g.position.y + 1.4, bz = b.g.position.z;
      if (b.fud) { G.score = Math.max(0, G.score - 3); G.fud++; G.events.push({ type: 'fud', pts: -3 }); burst(bx, by, bz, 14, 0xff2850, 5, 5); removeBlock(b); continue; }
      const pts = b.legend ? 10 : 1; G.score += pts; if (b.legend) G.l++; else G.n++;
      burst(bx, by, bz, b.legend ? 26 : 12, b.legend ? 0xff2bd6 : 0xff9a1f, b.legend ? 7 : 5, b.legend ? 9 : 6);
      G.events.push({ type: 'collect', legend: b.legend, pts, num: fmt(b.num) }); removeBlock(b); if (!b.legend) spawn(false);
    } else if (G.time - b.born > b.life) { const wasN = !b.legend && !b.fud; G.events.push({ type: 'miss', num: fmt(b.num) }); removeBlock(b); if (wasN) spawn(false); }
  }
  if (G.state === 'play') {
    if (G.time >= G.nextLegend) { spawn(true); G.events.push({ type: 'legend' }); G.nextLegend = G.time + LV.legendEvery - 2 + Math.random() * 5; }
    if (LV.haz.fud && G.time >= G.nextFud) { spawn(false, true); G.nextFud = G.time + 5 + Math.random() * 4; }
    if (LV.haz.cars && G.stun <= 0) for (const c of cars) { const [cx, cz] = carWorld(c); if (Math.hypot(cx - kai.position.x, cz - kai.position.z) < 1.1) { G.stun = 0.9; G.hits++; G.target = null; G.events.push({ type: 'car' }); burst(kai.position.x, 1, kai.position.z, 12, 0xffffff, 5, 4); break; } }
    if (LV.haz.lava) {
      lavaS.t += dt; const cyc = lavaS.t % 7;
      const ph = cyc < 5 ? 'calm' : cyc < 6.2 ? 'warn' : 'boom';
      if (ph !== lavaS.phase) { lavaS.phase = ph; if (ph === 'warn') G.events.push({ type: 'lavawarn' }); }
      if (ph === 'warn') pit.material.color.setRGB(2.4, 0.9 + Math.sin(t * 30) * 0.5, 0.2);
      if (ph === 'boom') {
        if (Math.random() < dt * 40) burst(LAVA_C[0] + (Math.random() - 0.5) * 6, 0.5, LAVA_C[1] + (Math.random() - 0.5) * 5, 2, Math.random() < 0.5 ? 0xff7a1a : 0xffd35a, 3, 14);
        if (G.stun <= 0 && Math.hypot(kai.position.x - LAVA_C[0], kai.position.z - LAVA_C[1]) < 7.5) { G.stun = 0.8; G.hits++; G.score = Math.max(0, G.score - 2); G.target = null; G.events.push({ type: 'burn', pts: -2 }); }
      }
      if (ph === 'calm') pit.material.color.setRGB(1.2, 0.35, 0.05);
    }
    G.left = Math.max(0, LV.time - G.time);
    if (G.left <= 0) { G.state = 'over'; G.target = null; G.events.push({ type: 'over' }); }
  }
  shadow.position.set(kai.position.x, kai.position.y + 0.04, kai.position.z); shadow.scale.setScalar(board.visible ? 0.8 : 1);
  stepParts(dt);
  // камера: в игре — за KAI, в меню — общий план с медленным облётом
  const focus = G.state === 'menu' ? tmp2.set(0, 0, -1) : kai.position;
  G.camPos.lerp(focus, Math.min(1, dt * 4));
  const ang = G.state === 'menu' ? Math.sin(t * 0.1) * 0.25 : 0;
  camera.position.copy(CAM_OFF).applyAxisAngle(THREE.Object3D.DEFAULT_UP, ang).add(G.camPos); camera.lookAt(G.camPos);
  fitView();
  draw();
}
// метки блоков на экране (для стрелок интерфейса к блокам за краем)
function markers() {
  return G.blocks.map((b) => { tmp.copy(b.g.position); tmp.y += 1.4; tmp.project(camera); return { x: tmp.x, y: tmp.y, legend: b.legend, fud: b.fud, off: Math.abs(tmp.x) > 0.9 || Math.abs(tmp.y) > 0.85 }; });
}
// авто-качество: если меньше ~40 кадров/с за 2 с — снижаем разрешение (до 0.6)
let fpsN = 0, fpsT = 0;
function autoQuality(dt) {
  fpsN++; fpsT += dt; if (fpsT < 2) return;
  const fps = fpsN / fpsT; fpsN = 0; fpsT = 0; G.fps = Math.round(fps);
  if (fps < 40 && QUAL > 0.6) { QUAL = Math.max(0.6, QUAL - 0.2); PR = Math.min(devicePixelRatio, 1.5) * QUAL; renderer.setPixelRatio(PR); renderer.setSize(innerWidth, innerHeight); rtMain.setSize(W(), H()); rtA.setSize(W() >> 2, H() >> 2); rtB.setSize(W() >> 2, H() >> 2); }
}
let last = performance.now(), paused = false, sleeping = false;   // sleeping — мир под картой/боем, не рисуем (экономия батареи)
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (!paused && !sleeping && !window.__capture) { gameStep(dt); autoQuality(dt); }
  requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { paused = document.hidden; last = performance.now(); });
window.__frame = (n = 1) => { for (let i = 0; i < n; i++) gameStep(1 / 30); return { t }; };
gameStep(0.01); requestAnimationFrame(loop);

export const game = {
  G, start, tap, markers, takeEvents: () => G.events.splice(0), solids: SOLIDS,
  kaiPos: () => ({ x: kai.position.x, z: kai.position.z }), goTo: (x, z) => { G.target = new THREE.Vector3(x, 0, z); },
  sleep: (on) => { sleeping = !!on; last = performance.now(); },
  toMenu: () => { G.state = 'menu'; G.target = null; while (G.blocks.length) removeBlock(G.blocks[0]); },
};
