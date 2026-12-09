// v15 (04.12, владелец: «приёмы сдвигом картинки — сделай настоящие движения рук и ног»): KAI — кукла на шарнирах.
// Детали (шлем, корпус, плечо, предплечье, перчатка, бедро, голень, ботинок) рисуются ОДИН раз в маленькие холсты,
// в кадре — только поворот суставов (≈14 drawImage на кадр). Стиль — рисованный робот KAI: серый металл, чёрный контур,
// циан-визор, оранжевые перчатки и ботинки (скин меняет оранжевый). Свой рисунок, без чужих персонажей.
//
// Поза = углы суставов (радианы, 0 — конечность вниз, +π/2 — вперёд к сопернику, π — вверх):
//   aF/aB — рука ближняя/дальняя [плечо, локоть], lF/lB — нога [бедро, колено (минус — голень назад)],
//   lean — наклон корпуса (+ вперёд), head — наклон головы, rot — поворот всего тела (лёжа ≈ −1.5).
// Ноги сами встают на пол: самая низкая точка куклы ставится на линию пола (присед опускает таз).
const PI = Math.PI;
const P = (lean, head, aF, aB, lF, lB, rot = 0) => ({ lean, head, aF, aB, lF, lB, rot });
export const POSES = {
  idle:   P(.1, 0, [.55, 1.9], [.25, 2.2], [.35, -.5], [-.3, -.3]),
  jabW:   P(.04, 0, [.3, 2.25], [.25, 2.2], [.35, -.55], [-.3, -.35]),
  jab:    P(.25, .05, [1.6, .05], [.3, 2.1], [.5, -.45], [-.5, -.1]),
  crossW: P(-.05, 0, [.6, 1.9], [-.25, 2.0], [.35, -.55], [-.3, -.35]),
  cross:  P(.42, .08, [.5, 1.8], [1.62, 0], [.6, -.6], [-.55, 0]),
  hookW:  P(-.15, 0, [-.6, 2.3], [.4, 2.0], [.3, -.5], [-.35, -.3]),
  hook:   P(.45, .1, [1.95, -.8], [.35, 1.9], [.6, -.6], [-.55, -.05]),
  hookE:  P(.5, .12, [1.7, -1.3], [.35, 1.9], [.6, -.6], [-.55, -.05]),
  kickW:  P(-.1, 0, [.7, 1.7], [.2, 2.0], [1.5, -2.0], [-.05, -.15]),
  kick:   P(-.42, .15, [.9, 1.6], [-.7, 1.3], [1.8, -.05], [-.1, -.05]),
  run:    P(.45, .1, [-.6, 1.5], [.9, 1.3], [1.0, -1.3], [-.7, -.9]),
  sweep:  P(.35, 0, [.4, .7], [-.9, .9], [1.5, .1], [-.3, -2.4]),
  spinM:  P(-.2, 0, [1.2, 1.0], [-1.0, 1.0], [1.0, -1.5], [-.1, -.1]),
  round:  P(-.55, .2, [1.0, 1.4], [-.9, 1.0], [2.05, -.05], [-.15, -.05]),
  upW:    P(.32, .1, [0, .6], [.5, 2.0], [.75, -1.4], [-.45, -1.1]),
  upper:  P(-.2, -.2, [2.85, .15], [.3, 1.9], [.2, -.15], [-.3, -.1]),
  grab:   P(.2, 0, [1.45, .25], [1.35, .35], [.45, -.5], [-.45, -.2]),
  knee:   P(.08, .1, [1.4, .6], [1.3, .7], [1.75, -2.3], [-.1, -.05]),
  throw:  P(-.55, -.2, [2.7, .25], [2.55, .3], [.4, -.4], [-.55, -.2]),
  throwE: P(.45, .1, [1.2, .1], [1.1, .2], [.55, -.6], [-.5, -.1]),
  crouch: P(.3, 0, [.6, 1.9], [.3, 2.1], [.8, -1.6], [-.4, -1.2]),
  tuck:   P(.2, 0, [.9, 2.0], [.6, 2.1], [1.4, -2.3], [.9, -2.2]),
  flyK:   P(-.35, .1, [1.1, 1.2], [-.9, 1.0], [1.25, -.02], [-.2, -1.9]),
  slamUp: P(-.1, -.2, [2.8, .2], [2.6, .3], [.5, -1.3], [-.2, -1.5]),
  slam:   P(.55, .2, [1.0, .05], [.9, .1], [.7, -1.1], [-.6, -.5]),
  block:  P(-.05, -.1, [1.0, 2.05], [.75, 2.25], [.45, -.6], [-.4, -.35]),
  heal:   P(-.1, -.15, [2.4, .9], [.4, 1.7], [.2, -.2], [-.2, -.2]),
  chargeW:P(.15, 0, [-.5, 1.9], [-.6, 1.9], [.6, -1.0], [-.5, -.6]),
  charge: P(.15, .05, [1.5, .15], [1.4, .25], [.55, -.5], [-.55, -.1]),
  hurt:   P(-.45, -.35, [-.5, .9], [-.9, .5], [.5, -.25], [-.2, -.5]),
  down:   P(0, -.2, [2.4, .3], [2.2, .4], [.4, -.6], [.2, -.9], -1.45),
  ko:     P(0, -.3, [2.9, .1], [2.5, .2], [.25, -.2], [.1, -.5], -1.55),
  win:    P(-.05, -.15, [2.75, .35], [2.95, -.3], [.3, -.15], [-.3, -.1]),
};
// для режима ?kai=sprite (старые картинки) — какой спрайт у позы
export const POSE_SPR = { idle: 'idle', jabW: 'guard', jab: 'punch', crossW: 'guard', cross: 'punch', hookW: 'guard', hook: 'punch', hookE: 'punch', kickW: 'guard', kick: 'kick',
  run: 'run', sweep: 'sweep', spinM: 'kick', round: 'kick', upW: 'guard', upper: 'upper', grab: 'punch', knee: 'kick', throw: 'guard', throwE: 'punch', crouch: 'guard',
  tuck: 'guard', flyK: 'kick', slamUp: 'upper', slam: 'punch', block: 'guard', heal: 'win', chargeW: 'special', charge: 'special', hurt: 'hit', down: 'hit', ko: 'ko', win: 'win' };

export const copyPose = (p) => ({ lean: p.lean, head: p.head, rot: p.rot || 0, aF: [p.aF[0], p.aF[1]], aB: [p.aB[0], p.aB[1]], lF: [p.lF[0], p.lF[1]], lB: [p.lB[0], p.lB[1]] });
// v17: наложение движения — lead (бьющая конечность: aF/aB/lF/lB) приходит в позу раньше (к 80 % ключа) и держит её,
// голова и вторая рука догоняют с запаздыванием 15 %, корпус — по общему k. В конце ключа (k=1) всё совпадает с позой.
const JOINTS = ['aF', 'aB', 'lF', 'lB'];
export function lerpPose(o, a, b, k, lead) {
  const kl = Math.min(1, k * 1.25), kd = lead ? Math.max(0, (k - .15) / .85) : k;
  o.lean = a.lean + (b.lean - a.lean) * k; o.head = a.head + (b.head - a.head) * kd; o.rot = (a.rot || 0) + ((b.rot || 0) - (a.rot || 0)) * k;
  for (const j of JOINTS) {
    const q = !lead ? k : j === lead ? kl : (j[0] === 'a' ? kd : k);
    o[j][0] = a[j][0] + (b[j][0] - a[j][0]) * q; o[j][1] = a[j][1] + (b[j][1] - a[j][1]) * q;
  }
  return o;
}

// размеры в долях роста s
const TOR = .2, R = .19, UA = .115, FA = .105, GL = .07, TH = .13, SH = .125, AW = .062, LW = .078;
const BOOT = [[-.04, .0], [.11, .068]];   // ботинок от лодыжки: левый верх, правый низ (носок вперёд)

function shade(hex, k) {   // k<0 — темнее, k>0 — светлее
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function rr(b, x, y, w, h, r) { b.beginPath(); b.moveTo(x + r, y); b.arcTo(x + w, y, x + w, y + h, r); b.arcTo(x + w, y + h, x, y + h, r); b.arcTo(x, y + h, x, y, r); b.arcTo(x, y, x + w, y, r); b.closePath(); }

export function createRig(opt = {}) {
  const acc = opt.skin || '#FF8A1A';
  const C = { metal: '#D6DBE3', metalS: '#9AA3B0', dark: '#454C58', darkS: '#2A2F38', ink: '#0B0620', acc, accS: shade(acc, -.3), accL: shade(acc, .35), visor: '#0A1220', glow: '#3FF6FF' };
  let parts = null, partsU = 0;

  // деталь: холст w×h (в долях s), опорная точка (px, py); draw рисует в единицах s
  function mk(u, w, h, px, py, draw, dim) {
    const c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(w * u)); c.height = Math.max(2, Math.ceil(h * u));
    const b = c.getContext('2d'); b.scale(u, u); b.translate(px, py); b.lineJoin = 'round'; b.lineCap = 'round'; draw(b);
    if (dim) { b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-atop'; b.fillStyle = 'rgba(8,4,32,.38)'; b.fillRect(0, 0, c.width, c.height); }
    return { c, w, h, px, py };
  }
  const OW = .016;   // толщина контура
  function capsule(b, L, w, fill, fillS, band) {
    rr(b, -w / 2, -w / 2, w, L + w, w / 2); b.fillStyle = fill; b.fill();
    b.save(); b.clip(); b.fillStyle = fillS; b.fillRect(w * .12, -w, w, L + w * 2); if (band) { b.fillStyle = band; b.fillRect(-w, L - w * .35, w * 2, w * .55); } b.restore();
    rr(b, -w / 2, -w / 2, w, L + w, w / 2); b.strokeStyle = C.ink; b.lineWidth = OW; b.stroke();
  }
  function build(u) {
    const p = {};
    for (const dim of [0, 1]) {
      const s = dim ? 'B' : 'F';
      p['ua' + s] = mk(u, AW + .04, UA + AW + .04, AW / 2 + .02, AW / 2 + .02, (b) => {
        capsule(b, UA, AW, C.dark, C.darkS);
        b.beginPath(); b.arc(0, 0, AW * .72, PI, 0); b.lineTo(AW * .72, AW * .25); b.lineTo(-AW * .72, AW * .25); b.closePath(); b.fillStyle = C.acc; b.fill(); b.strokeStyle = C.ink; b.lineWidth = OW; b.stroke();
      }, dim);
      p['fa' + s] = mk(u, AW + .04, FA + AW + .04, AW / 2 + .02, AW / 2 + .02, (b) => capsule(b, FA, AW * .95, C.metal, C.metalS, C.acc), dim);
      p['gl' + s] = mk(u, GL * 2 + .05, GL * 2 + .06, GL + .025, .02, (b) => {   // кулак: опора — запястье, кулак ниже
        rr(b, -GL, 0, GL * 2, GL * 1.9, GL * .55); b.fillStyle = C.acc; b.fill();
        b.save(); b.clip(); b.fillStyle = C.accS; b.fillRect(GL * .25, 0, GL, GL * 2); b.fillStyle = C.accL; b.fillRect(-GL * .75, GL * .2, GL * .35, GL * .9); b.restore();
        b.strokeStyle = C.ink; b.lineWidth = OW; rr(b, -GL, 0, GL * 2, GL * 1.9, GL * .55); b.stroke();
        b.lineWidth = OW * .7; b.beginPath(); for (let i = 1; i < 3; i++) { b.moveTo(-GL * .9 + i * GL * .6, GL * 1.25); b.lineTo(-GL * .9 + i * GL * .6, GL * 1.85); } b.stroke();
        b.beginPath(); b.moveTo(-GL, GL * .45); b.lineTo(GL, GL * .45); b.stroke();
      }, dim);
      p['th' + s] = mk(u, LW + .04, TH + LW + .04, LW / 2 + .02, LW / 2 + .02, (b) => capsule(b, TH, LW, C.dark, C.darkS), dim);
      p['sh' + s] = mk(u, LW + .06, SH + LW + .04, LW / 2 + .03, LW / 2 + .02, (b) => {
        capsule(b, SH, LW * .92, C.metal, C.metalS);
        b.beginPath(); b.arc(0, LW * .1, LW * .5, 0, PI * 2); b.fillStyle = C.acc; b.fill(); b.strokeStyle = C.ink; b.lineWidth = OW; b.stroke();   // наколенник
      }, dim);
      p['bt' + s] = mk(u, .2, .12, .06, .025, (b) => {
        const [[x0, y0], [x1, y1]] = BOOT;
        b.beginPath(); b.moveTo(x0, y0 - .012); b.lineTo(x0 + .07, y0 - .02); b.quadraticCurveTo(x1, y0 + .01, x1, y1 - .015); b.lineTo(x1, y1); b.lineTo(x0, y1); b.closePath();
        b.fillStyle = C.acc; b.fill(); b.save(); b.clip(); b.fillStyle = C.accL; b.fillRect(x0 + .012, y0, .025, .03); b.fillStyle = C.darkS; b.fillRect(x0 - .02, y1 - .018, .2, .03); b.restore();
        b.strokeStyle = C.ink; b.lineWidth = OW; b.stroke();
      }, dim);
    }
    // корпус: опора — таз (0,0), вверх — минус y. Рюкзак сзади, грудная плита, значок ₿-ядра.
    p.torso = mk(u, .4, .34, .2, .29, (b) => {
      rr(b, -.17, -.205, .085, .15, .02); b.fillStyle = C.acc; b.fill(); b.save(); b.clip(); b.fillStyle = C.accS; b.fillRect(-.17, -.08, .1, .05); b.restore(); b.strokeStyle = C.ink; b.lineWidth = OW; b.stroke();
      rr(b, -.09, -.045, .18, .085, .035); b.fillStyle = C.darkS; b.fill(); b.stroke();   // таз
      rr(b, -.11, -.215, .215, .19, .055); b.fillStyle = C.metal; b.fill();
      b.save(); b.clip(); b.fillStyle = C.metalS; b.fillRect(.035, -.23, .1, .22); b.fillStyle = 'rgba(255,255,255,.16)'; b.fillRect(-.09, -.19, .022, .09); b.restore();   // v16: матовый корпус
      b.stroke();
      rr(b, -.045, -.175, .125, .11, .025); b.fillStyle = C.dark; b.fill(); b.stroke();    // грудная плита
      rr(b, -.005, -.155, .06, .06, .012); b.fillStyle = C.acc; b.fill(); b.stroke();
      b.fillStyle = '#FFE36B'; b.fillRect(.012, -.138, .026, .026);
      b.fillStyle = C.ink; b.fillRect(-.11, -.045, .215, .018);                          // пояс
    });
    // голова-шлем: опора — шея (0,0), центр шлема выше. Визор смотрит вперёд (+x).
    p.head = mk(u, .5, .56, .25, .5, (b) => {
      const cy = -R * .95;
      b.strokeStyle = C.ink; b.lineWidth = OW * .8; b.beginPath(); b.moveTo(-.01, cy - R); b.lineTo(-.02, cy - R - .07); b.stroke();
      b.beginPath(); b.arc(-.02, cy - R - .08, .018, 0, PI * 2); b.fillStyle = C.ink; b.fill();
      b.fillStyle = C.darkS; b.fillRect(-.03, -.05, .06, .06);                             // шея
      b.beginPath(); b.arc(0, cy, R, 0, PI * 2); b.fillStyle = C.metal; b.fill();
      b.save(); b.clip(); b.fillStyle = C.metalS; b.beginPath(); b.arc(-R * .25, cy - R * .2, R * 1.08, 0, PI * 2); b.arc(0, cy, R * 2, 0, PI * 2, true); b.fill('evenodd');
      // v16: матовый шлем (отдел арта: без глянца) — вместо белого блика мягкий светлый край сверху-сзади
      b.fillStyle = 'rgba(255,255,255,.14)'; b.beginPath(); b.arc(-R * .15, cy - R * .15, R * .95, PI * 1.05, PI * 1.6); b.arc(-R * .05, cy - R * .02, R * .78, PI * 1.6, PI * 1.05, true); b.closePath(); b.fill(); b.restore();
      b.beginPath(); b.arc(0, cy, R, 0, PI * 2); b.lineWidth = OW; b.stroke();
      rr(b, -R * .25, cy - R * .42, R * 1.22, R * .62, R * .3); b.fillStyle = C.visor; b.fill(); b.stroke();       // визор
      rr(b, -R * .05, cy - R * .22, R * .98, R * .2, R * .1); b.fillStyle = C.glow; b.fill();
      b.fillStyle = 'rgba(255,255,255,.85)'; b.fillRect(R * .1, cy - R * .17, R * .5, R * .06);
      b.beginPath(); b.arc(-R * .62, cy + R * .05, R * .3, 0, PI * 2); b.fillStyle = C.acc; b.fill(); b.stroke();       // «ухо»
      b.beginPath(); b.arc(-R * .62, cy + R * .05, R * .14, 0, PI * 2); b.fillStyle = C.metalS; b.fill(); b.stroke();
    });
    return p;
  }

  // ---- прямая кинематика: точки в долях s, таз в (0,0), y вниз ----
  const v = (a) => [Math.sin(a), Math.cos(a)];
  const J = {};   // переиспользуемые точки (без мусора в кадре)
  function solve(p) {
    const up = [Math.sin(p.lean), -Math.cos(p.lean)];
    J.neck = [up[0] * TOR, up[1] * TOR];
    const sF = [up[0] * TOR * .8 + .01, up[1] * TOR * .8], sB = [up[0] * TOR * .8 - .03, up[1] * TOR * .8];
    const arm = (s, a) => { const d1 = v(a[0]), d2 = v(a[0] + a[1]); const e = [s[0] + d1[0] * UA, s[1] + d1[1] * UA]; const w = [e[0] + d2[0] * FA, e[1] + d2[1] * FA];
      return { s, e, w, a1: a[0], a2: a[0] + a[1], fist: [w[0] + d2[0] * GL, w[1] + d2[1] * GL] }; };
    const leg = (h, l) => { const d1 = v(l[0]), d2 = v(l[0] + l[1]); const k = [h[0] + d1[0] * TH, h[1] + d1[1] * TH]; const an = [k[0] + d2[0] * SH, k[1] + d2[1] * SH];
      const c = Math.cos(-(l[0] + l[1])), sn = Math.sin(-(l[0] + l[1])), pt = (x, y) => [an[0] + x * c - y * sn, an[1] + x * sn + y * c];
      return { h, k, an, a1: l[0], a2: l[0] + l[1], toe: pt(BOOT[1][0], BOOT[1][1]), heel: pt(BOOT[0][0], BOOT[1][1]) }; };
    J.aF = arm(sF, p.aF); J.aB = arm(sB, p.aB); J.lF = leg([.025, 0], p.lF); J.lB = leg([-.03, 0], p.lB);
    J.headC = [J.neck[0] + Math.sin(p.lean + p.head) * R * .95, J.neck[1] - Math.cos(p.lean + p.head) * R * .95];
  }
  const rot = (pt, c, s) => [pt[0] * c - pt[1] * s, pt[0] * s + pt[1] * c];

  // нарисовать куклу. A — актёр (x/y уже пересчитаны в экран: rootX, footY), pose — текущая поза.
  // Возвращает экранные точки кулаков/стоп для искр и следов.
  const out = { fF: [0, 0], fB: [0, 0], kF: [0, 0], kB: [0, 0], chest: [0, 0], head: [0, 0] };
  function draw(g, pose, rootX, footY, s, o = {}) {
    const u = Math.round(s * (o.res || 2.6)); if (!o.nd && (!parts || Math.abs(u - partsU) > partsU * .2)) { parts = build(u); partsU = u; }
    solve(pose);
    const ph = (pose.rot || 0) + (o.rot || 0), c = Math.cos(ph), sn = Math.sin(ph);
    // самая низкая точка — на пол (стопы, колени, кулаки, низ шлема, таз)
    const hb = [J.headC[0], J.headC[1] + R], pts = [J.lF.toe, J.lF.heel, J.lB.toe, J.lB.heel, J.lF.k, J.lB.k, J.aF.fist, J.aB.fist, hb, [0, .04], [-.1, -.2]];
    let low = -9; for (const q of pts) { const y = q[0] * sn + q[1] * c; if (y > low) low = y; }
    const f = o.face ?? 1, sx = o.sx ?? 1, sy = o.sy ?? 1;
    if (!o.nd) {   // v26: nd — только точки (кадр рисует атлас kaiSprite.js)
    g.save(); g.translate(rootX, footY); g.scale(f * sx * s, sy * s); g.translate(0, -low);
    g.rotate(ph);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    const base = g.getTransform(), ba = base.a, bb = base.b, bc = base.c, bd = base.d, be = base.e, bf = base.f;
    const put = (pt, ang, pr) => {   // деталь: поворот вокруг опорной точки одной матрицей (без save/restore)
      const co = Math.cos(ang), si = Math.sin(ang);
      g.setTransform(ba * co + bc * si, bb * co + bd * si, -ba * si + bc * co, -bb * si + bd * co, ba * pt[0] + bc * pt[1] + be, bb * pt[0] + bd * pt[1] + bf);
      g.drawImage(pr.c, -pr.px, -pr.py, pr.w, pr.h);
    };
    const limb = (L, sfx, a, arm) => {
      put(arm ? L.s : L.h, -L.a1, parts[(arm ? 'ua' : 'th') + sfx]);
      put(arm ? L.e : L.k, -L.a2, parts[(arm ? 'fa' : 'sh') + sfx]);
      put(arm ? L.w : L.an, -L.a2, parts[(arm ? 'gl' : 'bt') + sfx]);
    };
    limb(J.aB, 'B', 0, 1); limb(J.lB, 'B', 0, 0);
    put([0, 0], pose.lean, parts.torso);
    limb(J.lF, 'F', 0, 0);
    put(J.neck, pose.lean + pose.head, parts.head);
    limb(J.aF, 'F', 0, 1);
    g.restore();
    }
    // экранные точки
    const scr = (q, dst) => { const r = rot(q, c, sn); dst[0] = rootX + f * sx * s * r[0]; dst[1] = footY + sy * s * (r[1] - low); return dst; };
    scr(J.aF.fist, out.fF); scr(J.aB.fist, out.fB); scr(J.lF.toe, out.kF); scr(J.lB.toe, out.kB);
    scr([J.neck[0] * .5, J.neck[1] * .5], out.chest); scr(J.headC, out.head);
    return out;
  }
  // где окажется кулак/стопа (доли s, от корня по x) в позе — чтобы подойти ровно на касание соперника
  function tip(pose, limb) {
    solve(pose); const L = J[limb]; if (!L) return .3;
    const c = Math.cos(pose.rot || 0), sn = Math.sin(pose.rot || 0), q = L.fist || L.toe; return q[0] * c - q[1] * sn;
  }
  return { draw, tip, warm: (s) => { const u = Math.round(s * 2.6); parts = build(u); partsU = u; } };
}
