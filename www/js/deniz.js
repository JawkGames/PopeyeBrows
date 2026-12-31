// Deniz canavarı modelleme yardımcıları (Ultra PBR Sculpt üzerinde):
// yarı saydam yüzgeç zarı, boğumlu diken/boynuz, kavisli diş, zırh plakası, deniz palamudu
// (midye kabarcığı), dallanan mercan, solungaç kapakları, perçin bandı, zincir kuyruk.
import { Rig, K, M, eye, body, limb, sin, cos, pi, tau } from './kit.js';

const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// Yüzgeç zarı: arkadan ışık geçiren (M.FIN) yüksek çözünürlüklü zar + konik yüzgeç ışınları
export function fan(s, col, base, tips, { scallop = 0.22, cols = 6, rows = 6, rib = 0, ribR = 0.009, finish = 0.25, mat = M.FIN } = {}) {
  const multi = Array.isArray(base[0]);
  const bAt = (u) => {
    if (!multi) return base;
    const x = u * (base.length - 1), i = Math.min(base.length - 2, Math.floor(x));
    return lerp3(base[i], base[i + 1], x - i);
  };
  const segs = tips.length - 1, n = segs * cols;
  s.grid(col, n, rows, (u, v) => {
    const x = u * segs, i = Math.min(segs - 1, Math.floor(x)), f = x - i;
    const tip = lerp3(tips[i], tips[i + 1], f);
    const b = bAt(u);
    const dip = 1 - scallop * sin(pi * f) * v * v;
    const wave = sin(pi * f) * 0.012 * v;
    const p = lerp3(b, tip, v * dip);
    return [p[0], p[1] + wave, p[2], 0.78 + 0.30 * v];
  }, false, false, finish, 0.25, mat);
  if (rib) {
    tips.forEach((t, i) => {
      const b = bAt(i / segs);
      const mid = lerp3(b, t, 0.52);
      limb(s, rib, [[...b, ribR * 1.35], [...mid, ribR * 0.9], [...t, ribR * 0.28]], { n: 8, steps: 6, finish: 0.45, mat: M.STONE });
    });
  }
}

// Diken/boynuz: koyu kök halkalı, kavisli ve konik sivri uçlu boynuz/diken
export function spike(s, col, p, dir, len, r, { bend = 0, finish = 0.45, mat = M.STONE, root = 0 } = {}) {
  const l = Math.hypot(...dir) || 1, d = dir.map((v) => v / l);
  const q1 = [p[0] + d[0] * len * 0.3, p[1] + d[1] * len * 0.3 + bend * len * 0.4, p[2] + d[2] * len * 0.3];
  const m = [p[0] + d[0] * len * 0.65, p[1] + d[1] * len * 0.65 + bend * len * 1.05, p[2] + d[2] * len * 0.65];
  const e = [p[0] + d[0] * len, p[1] + d[1] * len + bend * len * 1.7, p[2] + d[2] * len];
  if (root) s.stud(root, p[0], p[1], p[2], r * 1.28, r * 1.28, r * 1.28, { n: 10, m: 6, mat: M.STONE });
  limb(s, col, [[...p, r], [...q1, r * 0.78], [...m, r * 0.45], [...e, r * 0.03]], { n: 10, steps: 10, finish, mat });
}

// Diş sırası: parlak emaye (M.EYE) kavisli köpek dişleri
export function teeth(s, col, a, b, n, len, r, down = -1, curve = 0) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const p = lerp3(a, b, t);
    p[2] += -Math.abs(t - 0.5) * curve;
    const k = 0.68 + 0.36 * sin(pi * t);
    spike(s, col, p, [0, down, 0.16], len * k, r * k, { bend: down * 0.06, finish: 0.9, mat: M.EYE });
  }
}

// Pul/benek: yüzey üzerinde çok sayıda kabartmalı benek/siğil
export function dots(s, col, n, f, r, { seed = 3, jitter = 0.35, flat = 0.35, mat = null, finish = 0.25 } = {}) {
  let a = seed * 9301 + 49297;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const u = (i + rnd() * jitter) / n, v = rnd();
    const q = f(u, v);
    if (!q) continue;
    const k = r * (0.58 + rnd() * 0.65);
    s.stud(col, q[0], q[1], q[2], k, k, k * flat, { n: 10, m: 6, finish, mat });
  }
}

// Deniz palamudu (barnacle) kümesi: içi koyu delikli kireçli deniz kabukçuğu
export function barnacles(s, n, f, r = 0.055, { seed = 19, col = 0xe4ddd0, rim = 0xc8bfa8, hole = 0x241e22 } = {}) {
  let a = seed * 9301 + 49297;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const u = (i + rnd() * 0.5) / n, v = rnd();
    const q = f(u, v);
    if (!q) continue;
    const k = r * (0.65 + rnd() * 0.7);
    s.stud(col, q[0], q[1], q[2], k, k * 0.75, k, { n: 9, m: 5, mat: M.STONE, finish: 0.1 });
    s.stud(rim, q[0], q[1] + k * 0.25, q[2] + k * 0.18, k * 0.62, k * 0.45, k * 0.62, { n: 8, m: 4, mat: M.STONE });
    s.stud(hole, q[0], q[1] + k * 0.36, q[2] + k * 0.28, k * 0.32, k * 0.22, k * 0.32, { n: 7, m: 4, mat: M.STONE });
  }
}

// Zırh plakası / sırt osteodermi (ejder, taşbalık, dev yaratıklar için katmanlı kalkan pul)
export function plate(s, col, rim, x, y, z, rw, rh, rd, { mat = M.STONE } = {}) {
  s.stud(col, x, y, z, rw, rh, rd, { n: 10, m: 6, finish: 0.25, mat });
  if (rim) s.stud(rim, x, y + rh * 0.25, z + rd * 0.2, rw * 0.68, rh * 0.55, rd * 0.65, { n: 8, m: 5, finish: 0.4, mat });
}

// Dallanan mercan / deniz dalı
export function coralBranch(s, col, tipCol, base, dir, len, r) {
  const l = Math.hypot(...dir) || 1, d = dir.map((v) => v / l);
  const mid = [base[0] + d[0] * len * 0.55, base[1] + d[1] * len * 0.55, base[2] + d[2] * len * 0.55];
  const tip = [base[0] + d[0] * len, base[1] + d[1] * len, base[2] + d[2] * len];
  limb(s, col, [[...base, r], [...mid, r * 0.72], [...tip, r * 0.35]], { n: 10, finish: 0.18, mat: M.STONE });
  s.stud(tipCol, tip[0], tip[1], tip[2], r * 0.45, r * 0.45, r * 0.45, { n: 8, m: 6, finish: 0.4, mat: M.STONE });
  const sideA = [mid[0] + d[1] * len * 0.38, mid[1] + 0.35 * len, mid[2] - d[0] * len * 0.25];
  limb(s, col, [[...mid, r * 0.62], [...sideA, r * 0.28]], { n: 8, finish: 0.18, mat: M.STONE });
  s.stud(tipCol, sideA[0], sideA[1], sideA[2], r * 0.35, r * 0.35, r * 0.35, { n: 8, m: 5, finish: 0.4, mat: M.STONE });
}

// Perçinli metal halka (top, bomba, batık fener, zırh)
export function ironBand(s, col, rivetCol, y, r, thick = 0.03, rivets = 12, z = 0) {
  s.line(col, thick, Array.from({ length: 29 }, (_, i) => {
    const a = (i / 28) * tau;
    return [sin(a) * r, y, z + cos(a) * r];
  }), { n: 8, steps: 28, finish: 0.9, mat: M.METAL });
  for (let i = 0; i < rivets; i++) {
    const a = (i / rivets) * tau;
    s.stud(rivetCol, sin(a) * (r + thick * 0.65), y, z + cos(a) * (r + thick * 0.65), thick * 0.72, thick * 0.72, thick * 0.72, { n: 8, m: 5, finish: 1, mat: M.METAL });
  }
}

// Gövde loft'unun yüzeyinde nokta: y0,h,rw,rd,prof ile kurulmuş gövde için (açı a, yükseklik t)
export function onBody(y0, h, rw, rd, prof, a, t, out = 1.0, z = 0) {
  let k = prof[prof.length - 1][1];
  for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) {
    const [p0, w0] = prof[i - 1], [p1, w1] = prof[i], u = (t - p0) / (p1 - p0 || 1);
    k = w0 + (w1 - w0) * (u * u * (3 - 2 * u)); break;
  }
  return [sin(a) * rw * k * out, y0 + h * t, z + cos(a) * rd * k * out];
}

// Solungaç yarıkları (kabartmalı dudaklı kavisli solungaç kapakları)
export function gills(s, col, x, y, z, side, n = 3, h = 0.12, gap = 0.045, flapCol = 0) {
  for (let i = 0; i < n; i++) {
    const zz = z - i * gap;
    s.line(col, 0.013, [[x, y + h * 0.5, zz + 0.012], [x + side * 0.015, y, zz], [x, y - h * 0.5, zz + 0.012]], { n: 8 });
    if (flapCol) s.line(flapCol, 0.01, [[x + side * 0.006, y + h * 0.45, zz + 0.022], [x + side * 0.022, y, zz + 0.01], [x + side * 0.006, y - h * 0.45, zz + 0.022]], { n: 6 });
  }
}

// Kaş çıkıntısı (kızgın anatomik kaş kemeri)
export function brow(s, col, x, y, z, side, w = 0.12, r = 0.03, tilt = 0.5, mat = M.SCALE) {
  s.sweep(col, [
    [x - side * w * 0.65, y + w * 0.22 * tilt, z, r * 0.55],
    [x - side * w * 0.15, y + w * 0.05 * tilt, z + r * 0.48, r * 1.1],
    [x + side * w * 0.65, y - w * 0.36 * tilt, z + r * 0.12, r * 0.5],
  ], { n: 10, steps: 10, mat });
}

// Zincir kuyruk: art arda eklemli parçalar (tail0..tailN). Her parça kendinden sonrakinin ebeveyni.
export function chain(R, prefix, parent, pivot, segs, dir = [0, 0, -1], { droop = 0, finish = 0.2, mat = null } = {}) {
  let par = parent, piv = pivot, names = [];
  segs.forEach((sg, i) => {
    const nm = prefix + i, next = segs[i + 1];
    const d = [dir[0], dir[1] - droop * i, dir[2]];
    const l = Math.hypot(...d) || 1;
    const e = d.map((v) => (v / l) * sg.l);
    R.part(nm, piv, par, (s) => {
      limb(s, sg.col, [
        [0, 0, 0, sg.r, sg.d ?? sg.r],
        [e[0] * 0.5, e[1] * 0.5, e[2] * 0.5, (sg.r + (next?.r ?? sg.r * 0.3)) / 2, ((sg.d ?? sg.r) + (next?.d ?? next?.r ?? sg.r * 0.3)) / 2],
        [...e, next?.r ?? sg.r * 0.3, next?.d ?? next?.r ?? sg.r * 0.3],
      ], { finish, mat: sg.mat ?? mat });
      sg.build?.(s, e);
    }, sg.glow, sg.ghost, sg.mat ?? mat ?? R.defMat);
    names.push(nm);
    par = nm; piv = e;
  });
  return names;
}

// Kurulum kolaylığı: çift taraflı parça (L/R), kurucu sd (−1 sol, +1 sağ) alır
export function pair(R, name, pivot, parent, build, glow, ghost) {
  for (const sd of [-1, 1]) R.part(name + (sd < 0 ? 'L' : 'R'), [pivot[0] * sd, pivot[1], pivot[2]], parent, build && ((s) => build(s, sd)), glow && ((s) => glow(s, sd)), ghost);
}

// Kıskaç/pençe ucu: parlak keratin kavisli sivri tırnaklar
export function claws(s, col, p, dir, n = 3, len = 0.08, r = 0.02, spread = 0.05) {
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * spread;
    spike(s, col, [p[0] + o, p[1], p[2]], [dir[0] + o * 2, dir[1], dir[2]], len, r, { bend: -0.08, finish: 0.85, mat: M.EYE });
  }
}

// Canavar gözü: göz çukuru halkası + parlak ıslak göz + dikey sürüngen gözbebeği + kalın kaş çıkıntısı
export function monsterEye(s, x, y, z, r, side, { iris = 0xffc93a, pupil = K.ink, browCol = 0, lid = 0, angry = 0.6, slit = false } = {}) {
  // Göz çukuru kabartma çerçevesi (gözü gövdeye doğal oturtur)
  if (browCol) s.stud(browCol, x, y, z - r * 0.2, r * 1.16, r * 1.18, r * 0.62, { n: 14, m: 8, mat: M.SCALE });
  eye(s, x, y, z, r, { iris, pupil, lid, look: [-side * 0.14, -0.08] });
  if (slit) s.stud(K.ink, x - side * r * 0.04, y - r * 0.02, z + r * 0.77, r * 0.11, r * 0.46, r * 0.11, { n: 10, m: 6, finish: 1, mat: M.EYE });
  if (browCol) brow(s, browCol, x, y + r * 0.96, z + r * 0.36, side, r * 1.65, r * 0.33, angry);
}

export { Rig, K, M, eye, body, limb, sin, cos, pi, tau, lerp, lerp3 };
