// Deniz canavarı modelleme yardımcıları (Sculpt üzerinde): yüzgeç zarı, diken, diş,
// pul, solungaç, zincir kuyruk. Düşman ve boss modelleri bunları paylaşır.
import { Rig, K, eye, body, limb, sin, cos, pi, tau } from './kit.js';

const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// Yüzgeç zarı: tabandan (nokta ya da nokta dizisi) uçlara gerilen ince zar.
// tips: uç noktaları. Uçlar arası kenar içeri kavislenir (scallop). rib: ışın rengi.
export function fan(s, col, base, tips, { scallop = 0.22, cols = 5, rows = 5, rib = 0, ribR = 0.009, finish } = {}) {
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
    const p = lerp3(b, tip, v * dip);
    return [p[0], p[1], p[2], 0.82 + 0.25 * v];
  }, false, false, finish, 0.3);
  if (rib) tips.forEach((t, i) => s.line(rib, ribR, [bAt(i / segs), lerp3(bAt(i / segs), t, 0.5), t]));
}

// Diken/boynuz: taban noktası, yön, boy, taban yarıçapı (sivri uç)
export function spike(s, col, p, dir, len, r, { bend = 0, finish } = {}) {
  const l = Math.hypot(...dir) || 1, d = dir.map((v) => v / l);
  const m = [p[0] + d[0] * len * 0.55, p[1] + d[1] * len * 0.55 + bend * len, p[2] + d[2] * len * 0.55];
  const e = [p[0] + d[0] * len, p[1] + d[1] * len + bend * len * 1.6, p[2] + d[2] * len];
  limb(s, col, [[...p, r], [...m, r * 0.55], [...e, r * 0.04]], { n: 8, finish });
}

// Diş sırası: a'dan b'ye n diş, aşağı (down=-1) ya da yukarı (1)
export function teeth(s, col, a, b, n, len, r, down = -1, curve = 0) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const p = lerp3(a, b, t);
    p[2] += -Math.abs(t - 0.5) * curve;
    const k = 0.7 + 0.3 * sin(pi * t);
    spike(s, col, p, [0, down, 0.12], len * k, r * k, { finish: 0.5 });
  }
}

// Pul/benek: bir yüzey fonksiyonu f(u,v)->[x,y,z,nx,ny,nz] üzerine çok sayıda yassı benek
export function dots(s, col, n, f, r, { seed = 3, jitter = 0.35, flat = 0.35 } = {}) {
  let a = seed * 9301 + 49297;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const u = (i + rnd() * jitter) / n, v = rnd();
    const q = f(u, v);
    if (!q) continue;
    const k = r * (0.6 + rnd() * 0.6);
    s.stud(col, q[0], q[1], q[2], k, k, k * flat, { n: 8, m: 5 });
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

// Solungaç yarıkları (yan yüzeyde kavisli çizgiler)
export function gills(s, col, x, y, z, side, n = 3, h = 0.12, gap = 0.045) {
  for (let i = 0; i < n; i++) {
    const zz = z - i * gap;
    s.line(col, 0.012, [[x, y + h * 0.5, zz + 0.01], [x + side * 0.012, y, zz], [x, y - h * 0.5, zz + 0.01]]);
  }
}

// Kaş çıkıntısı (kızgın görünüm): göz üstünde kalın kavis
export function brow(s, col, x, y, z, side, w = 0.12, r = 0.03, tilt = 0.5) {
  s.sweep(col, [[x - side * w * 0.6, y + w * 0.2 * tilt, z, r * 0.6], [x, y, z + r * 0.4, r], [x + side * w * 0.6, y - w * 0.35 * tilt, z, r * 0.5]], { n: 8, steps: 8 });
}

// Zincir kuyruk: art arda eklemli parçalar (tail0..tailN). Her parça kendinden sonrakinin ebeveyni.
// segs: [{ l: boy, r: yarıçap, col, build? }]. dir: ilk parçanın yönü (ör. [0,0,-1]).
export function chain(R, prefix, parent, pivot, segs, dir = [0, 0, -1], { droop = 0, finish } = {}) {
  let par = parent, piv = pivot, names = [];
  segs.forEach((sg, i) => {
    const nm = prefix + i, next = segs[i + 1];
    const d = [dir[0], dir[1] - droop * i, dir[2]];
    const l = Math.hypot(...d) || 1;
    const e = d.map((v) => (v / l) * sg.l);
    R.part(nm, piv, par, (s) => {
      limb(s, sg.col, [[0, 0, 0, sg.r, sg.d ?? sg.r], [e[0] * 0.5, e[1] * 0.5, e[2] * 0.5, (sg.r + (next?.r ?? sg.r * 0.3)) / 2, ((sg.d ?? sg.r) + (next?.d ?? next?.r ?? sg.r * 0.3)) / 2], [...e, next?.r ?? sg.r * 0.3, next?.d ?? next?.r ?? sg.r * 0.3]], { finish });
      sg.build?.(s, e);
    }, sg.glow, sg.ghost);
    names.push(nm);
    par = nm; piv = e;
  });
  return names;
}

// Kurulum kolaylığı: çift taraflı parça (L/R), kurucu sd (−1 sol, +1 sağ) alır
export function pair(R, name, pivot, parent, build, glow, ghost) {
  for (const sd of [-1, 1]) R.part(name + (sd < 0 ? 'L' : 'R'), [pivot[0] * sd, pivot[1], pivot[2]], parent, build && ((s) => build(s, sd)), glow && ((s) => glow(s, sd)), ghost);
}

// Kıskaç/pençe ucu: üç sivri tırnak
export function claws(s, col, p, dir, n = 3, len = 0.08, r = 0.02, spread = 0.05) {
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * spread;
    spike(s, col, [p[0] + o, p[1], p[2]], [dir[0] + o * 2, dir[1], dir[2]], len, r, { finish: 0.6 });
  }
}

// Göz + kaş + göz kapağı birlikte (canavar gözü)
export function monsterEye(s, x, y, z, r, side, { iris = 0xffc93a, pupil = K.ink, browCol = 0, lid = 0, angry = 0.6, slit = false } = {}) {
  eye(s, x, y, z, r, { iris, pupil, lid, look: [-side * 0.15, -0.1] });
  if (slit) s.stud(K.ink, x - side * r * 0.05, y - r * 0.03, z + r * 0.74, r * 0.12, r * 0.42, r * 0.1, { n: 8, m: 6 });
  if (browCol) brow(s, browCol, x, y + r * 0.95, z + r * 0.35, side, r * 1.6, r * 0.32, angry);
}

export { Rig, K, eye, body, limb, sin, cos, pi, tau, lerp, lerp3 };
