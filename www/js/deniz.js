// Deniz canavarı organik modelleme yardımcıları (v0.04 Ultra Bütünleşik Heykel):
// Yapıştırma parça ("oyun hamuru") hissini yok eden, tek parça gövdeye akıcı bağlanan
// kaslı uzuvlar, gövde renginden kademeli çıkan boynuz/diken/yüzgeçler, gömülü göz
// yuvaları, etli ağız boşlukları ve dikişsiz prosedürel deri boyama (vertex paint).
import * as T from '../lib/three.module.js';
import { Rig, K, M, eye, body, limb, sin, cos, pi, tau } from './kit.js';

const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a || 1e-5));
  return t * t * (3 - 2 * t);
};

// Pürüzsüz sürekli 3B organik gürültü (benek, kaplan çizgisi, kaya damarı ve kas kabartması için)
export function orgNoise(x, y, z, freq = 6.0, seed = 1.0) {
  const px = x * freq + seed * 1.73, py = y * freq - seed * 2.19, pz = z * freq + seed * 0.91;
  const n1 = sin(px + sin(py * 1.31 + pz * 0.77)) * cos(pz * 1.13 - sin(px * 0.83 - py * 0.67));
  const n2 = sin(py * 1.97 - pz * 1.53 + sin(px * 1.41)) * cos(px * 1.67 + py * 0.91);
  return 0.5 + 0.34 * n1 + 0.16 * n2;
}

// Tek parça sürekli gövde boyama üreticisi (sıfır çöp nesne, doğrusal renk uzayında harmanlama):
// - dorsal/belly counter-shading (sırt koyu doygun -> karın sıcak açık)
// - organik benek/leke veya kaplan/mercan şeritleri (yapıştırma topçuk yerine deri üstü desen!)
// - göz yuvası, ağız kenarı ve solungaç oyuk karartması (sockets)
export function makeSkinPaint({
  dorsal = null,
  belly = null,
  bellyAxis = 'y',     // 'y': yatay balık (alt karın), 'z': dik yaratık (+Z göğüs/karın)
  bellyMin = -0.35,
  bellyMax = 0.08,
  bellyFrontZ = -1.0,  // 'z' ekseninde sadece ön yüz karın olsun diye X daraltma desteği
  bellyXMax = 9.0,
  dorsalMin = 0.06,
  dorsalMax = 0.38,
  spot = null,
  spotFreq = 7.5,
  spotThresh = 0.64,
  spotStrength = 0.72,
  spotMask = null,     // (x, y, z, u, v) => 0..1
  stripe = null,
  stripeAxis = 'z',
  stripeFreq = 18.0,
  stripeStrength = 0.55,
  ridge = null,
  ridgeY = 0.25,
  ridgeXMax = 0.12,
  dark = 0x120d16,
  sockets = null,      // [[sx, sy, sz, rad, strength], ...]
  seed = 3.1,
} = {}) {
  const cDorsal = dorsal !== null ? new T.Color(dorsal) : null;
  const cBelly = belly !== null ? new T.Color(belly) : null;
  const cSpot = spot !== null ? new T.Color(spot) : null;
  const cStripe = stripe !== null ? new T.Color(stripe) : null;
  const cRidge = ridge !== null ? new T.Color(ridge) : null;
  const cDark = new T.Color(dark);

  return (col, x, y, z, u, v) => {
    const n1 = orgNoise(x, y, z, spotFreq, seed);
    const n2 = orgNoise(x * 1.4, y * 1.4, z * 1.4, spotFreq * 0.55, seed + 7.3);

    // 1) Sırt koyulaşması (doğal üst-alt renk derinliği)
    if (cDorsal) {
      const dCoord = bellyAxis === 'z' ? -z : y;
      const dMix = smoothstep(dorsalMin, dorsalMax, dCoord + (n2 - 0.5) * 0.06);
      col.lerp(cDorsal, dMix * 0.78);
    }

    // 2) Karın / göğüs geçişi (doğal organik kenarlı)
    let bellyAmt = 0;
    if (cBelly) {
      if (bellyAxis === 'y') {
        bellyAmt = 1.0 - smoothstep(bellyMin, bellyMax, y + (n2 - 0.5) * 0.05);
      } else {
        const front = smoothstep(bellyMin, bellyMax, z + (n2 - 0.5) * 0.04);
        const sideFade = 1.0 - smoothstep(bellyXMax * 0.55, bellyXMax, Math.abs(x));
        bellyAmt = front * sideFade;
      }
      if (bellyAmt > 0.005) col.lerp(cBelly, bellyAmt * 0.92);
    }

    // 3) Doğal deri lekeleri / benekleri (yapıştırma küre olmadan pürüzsüz yüzey deseni)
    if (cSpot) {
      const mask = (1.0 - bellyAmt * 0.85) * (spotMask ? spotMask(x, y, z, u, v) : 1.0);
      const sp = smoothstep(spotThresh, spotThresh + 0.14, n1) * mask;
      if (sp > 0.005) col.lerp(cSpot, sp * spotStrength);
    }

    // 4) Organik kaplan / balık şeritleri
    if (cStripe) {
      const axisVal = stripeAxis === 'y' ? y : stripeAxis === 'x' ? x : z;
      const wave = 0.5 + 0.5 * sin(axisVal * stripeFreq + (n2 - 0.5) * 3.4);
      const st = smoothstep(0.62, 0.86, wave) * (1.0 - bellyAmt * 0.88);
      if (st > 0.005) col.lerp(cStripe, st * stripeStrength);
    }

    // 5) Sırt omurga hattı vurgusu
    if (cRidge) {
      const rx = 1.0 - smoothstep(ridgeXMax * 0.35, ridgeXMax, Math.abs(x));
      const ry = smoothstep(ridgeY - 0.08, ridgeY + 0.06, y);
      const rm = rx * ry;
      if (rm > 0.005) col.lerp(cRidge, rm * 0.65);
    }

    // 6) İnce mikro renk varyasyonu (tekdüze plastik hissini kırar)
    col.multiplyScalar(0.92 + 0.15 * n2);

    // 7) Göz yuvası, ağız kenarı ve eklem çukuru karartması (organik gölge entegrasyonu)
    if (sockets) {
      let occ = 0;
      for (let i = 0; i < sockets.length; i++) {
        const [sx, sy, sz, rad, str = 0.72] = sockets[i];
        const dx = x - sx, dy = y - sy, dz = z - sz;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < rad) {
          const f = (1.0 - dist / rad);
          occ = Math.max(occ, f * f * str);
        }
      }
      if (occ > 0.005) col.lerp(cDark, occ);
    }
  };
}

// Kökten uca pürüzsüz renk geçişi boyayıcısı (diken, boynuz, yüzgeç, mercan, uzuv kökleri gövdeyle bütünleşir!)
export function makeGradPaint(baseCol, tipCol, { start = 0.08, end = 0.72, midCol = null, darkRoot = 0.0 } = {}) {
  const cBase = new T.Color(baseCol);
  const cTip = new T.Color(tipCol);
  const cMid = midCol !== null ? new T.Color(midCol) : null;
  return (col, x, y, z, u, v) => {
    col.copy(cBase);
    if (cMid) {
      const m1 = smoothstep(start, (start + end) * 0.5, v);
      const m2 = smoothstep((start + end) * 0.5, end, v);
      col.lerp(cMid, m1).lerp(cTip, m2);
    } else {
      col.lerp(cTip, smoothstep(start, end, v));
    }
    if (darkRoot > 0) {
      const rootShade = 1.0 - darkRoot * (1.0 - smoothstep(0.0, 0.22, v));
      col.multiplyScalar(rootShade);
    }
  };
}

// Yüzgeç zarı: gövde renginden kademeli çıkan yarı saydam zar + kökü gömülü konik ışınlar
export function fan(s, col, base, tips, {
  scallop = 0.22, cols = 6, rows = 7, rib = 0, ribR = 0.009,
  finish = 0.25, mat = M.FIN, baseCol = null,
} = {}) {
  const multi = Array.isArray(base[0]);
  const bAt = (u) => {
    if (!multi) return base;
    const x = u * (base.length - 1), i = Math.min(base.length - 2, Math.floor(x));
    return lerp3(base[i], base[i + 1], x - i);
  };
  const paint = baseCol !== null ? makeGradPaint(baseCol, col, { start: 0.02, end: 0.45, darkRoot: 0.14 }) : null;
  const segs = tips.length - 1, n = segs * cols;
  s.grid(col, n, rows, (u, v) => {
    const x = u * segs, i = Math.min(segs - 1, Math.floor(x)), f = x - i;
    const tip = lerp3(tips[i], tips[i + 1], f);
    const b = bAt(u);
    const dip = 1 - scallop * sin(pi * f) * v * v;
    const wave = sin(pi * f) * 0.011 * v;
    const p = lerp3(b, tip, v * dip);
    return [p[0], p[1] + wave, p[2], 0.80 + 0.24 * v];
  }, false, false, finish, 0.25, mat, 1, paint);
  if (rib) {
    const ribPaint = baseCol !== null ? makeGradPaint(baseCol, rib, { start: 0.0, end: 0.35 }) : null;
    tips.forEach((t, i) => {
      const b = bAt(i / segs);
      const mid = lerp3(b, t, 0.52);
      limb(s, rib, [[...b, ribR * 1.42], [...mid, ribR * 0.84], [...t, ribR * 0.22]], { n: 8, steps: 6, finish: 0.4, mat: M.STONE, paint: ribPaint });
    });
  }
}

// Bütünleşik organik diken / boynuz: ayrı yapıştırma kök topu YOKTUR!
// Taban gövdenin derinliğine gömülüp etli/kemikli konik yaka ile genişleyerek çıkar ve
// isteğe bağlı baseCol verilirse gövde renginden boynuz/keratin rengine pürüzsüz akar.
export function spike(s, col, p, dir, len, r, {
  bend = 0, finish = 0.45, mat = M.STONE, root = 0, baseCol = null, tipCol = null, embed = 0.65,
} = {}) {
  const l = Math.hypot(...dir) || 1, d = dir.map((v) => v / l);
  const sink = Math.max(r * embed, len * 0.14);
  const p0 = [p[0] - d[0] * sink, p[1] - d[1] * sink, p[2] - d[2] * sink];
  const pBase = [p[0] + d[0] * len * 0.06, p[1] + d[1] * len * 0.06, p[2] + d[2] * len * 0.06];
  const q1 = [p[0] + d[0] * len * 0.34, p[1] + d[1] * len * 0.34 + bend * len * 0.4, p[2] + d[2] * len * 0.34];
  const m = [p[0] + d[0] * len * 0.68, p[1] + d[1] * len * 0.68 + bend * len * 1.05, p[2] + d[2] * len * 0.68];
  const e = [p[0] + d[0] * len, p[1] + d[1] * len + bend * len * 1.7, p[2] + d[2] * len];
  const bCol = baseCol ?? (root || null);
  const paint = bCol !== null
    ? makeGradPaint(bCol, tipCol ?? col, { start: 0.08, end: tipCol ? 0.92 : 0.42, midCol: tipCol ? col : null, darkRoot: 0.12 })
    : (tipCol !== null ? makeGradPaint(col, tipCol, { start: 0.35, end: 0.95 }) : null);
  limb(s, col, [
    [...p0, r * 1.48],
    [...pBase, r * 1.02],
    [...q1, r * 0.72],
    [...m, r * 0.40],
    [...e, r * 0.025],
  ], { n: 10, steps: 12, finish, mat, paint });
}

// Sürekli sırt omurga tarak/yüzgeci: gövdeden taşan yapıştırma çubuklar yerine tek akışkan sırt çıkıntısı
export function dorsalCrest(s, baseCol, ridgeCol, tipCol, spinePts, heights, {
  baseW = 0.06, bendBack = 0.25, mat = M.SCALE, finMat = M.FIN,
} = {}) {
  const nPts = spinePts.length;
  const baseLine = spinePts.map(([x, y, z]) => [x, y - baseW * 0.5, z]);
  const tipLine = spinePts.map(([x, y, z], i) => [x, y + heights[i], z - heights[i] * bendBack]);
  // Kaslı sırt taban sırtlığı (gövdeye gömülü)
  limb(s, baseCol, spinePts.map(([x, y, z], i) => {
    const t = i / (nPts - 1 || 1);
    const w = baseW * (0.55 + 0.55 * sin(t * pi));
    return [x, y - w * 0.2, z, w, w * 0.85];
  }), { n: 10, steps: nPts * 3, mat, paint: makeGradPaint(baseCol, ridgeCol, { start: 0.1, end: 0.9 }) });
  // Zar ve bütünleşik sırt dikenleri
  fan(s, tipCol, baseLine, tipLine, { scallop: 0.34, rib: ridgeCol, ribR: baseW * 0.26, mat: finMat, baseCol });
}

// Kaslı, omuz/kalça yuvasına gömülü sürekli uzuv: eklem yerlerinde kopuk çubuk görüntüsünü yok eder
export function jointLimb(s, col, pts, {
  n = 16, steps = 0, finish = 0.24, mat = M.SCALE, baseCol = null, tipCol = null, flare = 1.28, embed = 0.035, paint = null,
} = {}) {
  const p0 = pts[0], p1 = pts[1] || pts[0];
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const l = Math.hypot(dx, dy, dz) || 1;
  const r0 = p0[3], d0 = p0[4] ?? r0;
  // Başlangıç noktasını gövde içine doğru yumuşakça genişleterek soket bağlantısı kur
  const rootPt = [p0[0] - (dx / l) * embed, p0[1] - (dy / l) * embed, p0[2] - (dz / l) * embed, r0 * flare, d0 * flare];
  const fullPts = [rootPt, ...pts];
  const pFn = paint ?? (baseCol !== null || tipCol !== null
    ? makeGradPaint(baseCol ?? col, tipCol ?? col, { start: 0.1, end: 0.88, midCol: (baseCol && tipCol) ? col : null, darkRoot: 0.10 })
    : null);
  limb(s, col, fullPts, { n, steps: steps || Math.max(12, fullPts.length * 4), finish, mat, paint: pFn });
}

// Diş sırası: karanlık diş etinin içinden çıkan kavisli emaye dişler
export function teeth(s, col, a, b, n, len, r, down = -1, curve = 0, gumCol = 0x341018) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const p = lerp3(a, b, t);
    p[2] += -Math.abs(t - 0.5) * curve;
    const k = 0.68 + 0.36 * sin(pi * t);
    spike(s, col, p, [0, down, 0.16], len * k, r * k, { bend: down * 0.06, finish: 0.9, mat: M.EYE, baseCol: gumCol, embed: 0.9 });
  }
}

// Anatomik etli ağız boşluğu (yapıştırma sosis şerit yerine gövdeye gömülü ağız yarığı + uçlara sönümlenen etli dudak kıvrımı)
export function mouthCavity(s, w, y, z, {
  inside = 0x2a0810, lip = 0x7c2020, skin = null, tooth = K.white,
  n = 7, depth = 0.032, len = 0.055, lower = true, curveZ = 0.45,
} = {}) {
  const pts = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10 - 0.5;
    const corner = 1.0 - (2 * Math.abs(t)) ** 2;
    return [t * w * 2, y + (1 - cos(t * pi)) * depth * 0.6 - depth, z - Math.abs(t) * w * curveZ, corner];
  });
  // Gömülü karanlık ağız boşluğu (köşelerde incecik sönümlenir)
  s.sweep(inside, pts.map(([x, py, pz, c]) => [x, py, pz - 0.014, 0.026 * (0.18 + 0.82 * c), 0.022 * (0.18 + 0.82 * c)]), { n: 10, steps: 20, mat: M.SKIN });
  // Üst dudak kıvrımı: uçlarda yanak içine eriyerek sıfırlanır
  const lipPaint = skin !== null ? makeGradPaint(skin, lip, { start: 0.0, end: 0.5 }) : null;
  s.sweep(lip, pts.map(([x, py, pz, c]) => [x, py + 0.022 * (0.35 + 0.65 * c), pz + 0.008 * c, 0.024 * (0.15 + 0.85 * c), 0.020 * (0.15 + 0.85 * c)]), { n: 10, steps: 20, mat: M.SCALE, paint: lipPaint });
  // Alt dudak / çene kenarı kıvrımı
  s.sweep(lip, pts.map(([x, py, pz, c]) => [x, py - 0.022 * (0.35 + 0.65 * c), pz + 0.004 * c, 0.020 * (0.15 + 0.85 * c), 0.017 * (0.15 + 0.85 * c)]), { n: 10, steps: 20, mat: M.SCALE, paint: lipPaint });
  teeth(s, tooth, [-w * 0.74, y - depth * 0.42, z - w * 0.08], [w * 0.74, y - depth * 0.42, z - w * 0.08], n, len, 0.019, -1, w * 0.28, inside);
  if (lower) teeth(s, tooth, [-w * 0.54, y - depth * 1.32, z - w * 0.08], [w * 0.54, y - depth * 1.32, z - w * 0.08], Math.max(3, n - 2), len * 0.74, 0.016, 1, w * 0.22, inside);
}

// Geriye uyumluluk için minimal düz kabartma (artık deri desenleri makeSkinPaint ile yapılır)
export function dots(s, col, n, f, r, { seed = 3, jitter = 0.35, flat = 0.22, mat = null, finish = 0.25 } = {}) {
  let a = seed * 9301 + 49297;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const u = (i + rnd() * jitter) / n, v = rnd();
    const q = f(u, v);
    if (!q) continue;
    const k = r * (0.58 + rnd() * 0.55);
    s.stud(col, q[0], q[1], q[2], k, k, k * flat, { n: 10, m: 6, finish, mat });
  }
}

// Deniz palamudu (barnacle): kabuğa derin gömülü, kireçli tabanı gövdeyle harmanlanan deniz kabukçuğu
export function barnacles(s, n, f, r = 0.052, { seed = 19, col = 0xc8beaa, rim = 0xa0947e, hole = 0x1e181e } = {}) {
  let a = seed * 9301 + 49297;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const bPaint = makeGradPaint(rim, col, { start: 0.1, end: 0.75, darkRoot: 0.22 });
  for (let i = 0; i < n; i++) {
    const u = (i + rnd() * 0.5) / n, v = rnd();
    const q = f(u, v);
    if (!q) continue;
    const k = r * (0.62 + rnd() * 0.62);
    s.stud(col, q[0], q[1], q[2], k, k * 0.58, k, { n: 9, m: 5, mat: M.STONE, finish: 0.12, paint: bPaint });
    s.stud(hole, q[0], q[1] + k * 0.24, q[2] + k * 0.16, k * 0.34, k * 0.18, k * 0.34, { n: 7, m: 4, mat: M.STONE });
  }
}

// Zırh plakası / sırt osteodermi: gövdeye gömülü geniş tabanlı zırh kabartması (yapıştırma disk değil!)
export function plate(s, col, rim, x, y, z, rw, rh, rd, { mat = M.STONE, baseCol = null } = {}) {
  const paint = baseCol !== null
    ? makeGradPaint(baseCol, col, { start: 0.05, end: 0.55, darkRoot: 0.18 })
    : (rim ? makeGradPaint(rim, col, { start: 0.08, end: 0.65 }) : null);
  s.stud(col, x, y, z, rw, rh, rd, { n: 12, m: 7, finish: 0.28, mat, paint });
}

// Dallanan organik mercan / deniz boynuzu: tabanı kafaya/kabuğa gömülü, pürüzsüz yuvarlak uçlu
export function coralBranch(s, col, tipCol, base, dir, len, r, baseCol = null) {
  const l = Math.hypot(...dir) || 1, d = dir.map((v) => v / l);
  const sink = r * 0.9;
  const b0 = [base[0] - d[0] * sink, base[1] - d[1] * sink, base[2] - d[2] * sink];
  const mid = [base[0] + d[0] * len * 0.55, base[1] + d[1] * len * 0.55, base[2] + d[2] * len * 0.55];
  const tip = [base[0] + d[0] * len, base[1] + d[1] * len, base[2] + d[2] * len];
  const mainPaint = makeGradPaint(baseCol ?? col, tipCol, { start: 0.12, end: 0.92, midCol: baseCol ? col : null, darkRoot: 0.15 });
  limb(s, col, [[...b0, r * 1.42], [...base, r * 1.05], [...mid, r * 0.72], [...tip, r * 0.34], [tip[0] + d[0] * r * 0.32, tip[1] + d[1] * r * 0.32, tip[2] + d[2] * r * 0.32, r * 0.04]], { n: 10, steps: 12, finish: 0.22, mat: M.STONE, paint: mainPaint });
  const sideA = [mid[0] + d[1] * len * 0.38, mid[1] + 0.34 * len, mid[2] - d[0] * len * 0.24];
  const sd = [sideA[0] - mid[0], sideA[1] - mid[1], sideA[2] - mid[2]];
  const sl = Math.hypot(...sd) || 1;
  const subPaint = makeGradPaint(col, tipCol, { start: 0.1, end: 0.9 });
  limb(s, col, [[...mid, r * 0.62], [mid[0] + sd[0] * 0.55, mid[1] + sd[1] * 0.55, mid[2] + sd[2] * 0.55, r * 0.44], [...sideA, r * 0.26], [sideA[0] + (sd[0] / sl) * r * 0.25, sideA[1] + (sd[1] / sl) * r * 0.25, sideA[2] + (sd[2] / sl) * r * 0.25, r * 0.03]], { n: 8, steps: 8, finish: 0.22, mat: M.STONE, paint: subPaint });
}

// Perçinli metal halka (top, bomba, batık fener, zırh)
export function ironBand(s, col, rivetCol, y, r, thick = 0.03, rivets = 12, z = 0) {
  s.line(col, thick, Array.from({ length: 29 }, (_, i) => {
    const a = (i / 28) * tau;
    return [sin(a) * r, y, z + cos(a) * r];
  }), { n: 8, steps: 28, finish: 0.9, mat: M.METAL });
  for (let i = 0; i < rivets; i++) {
    const a = (i / rivets) * tau;
    s.stud(rivetCol, sin(a) * (r + thick * 0.55), y, z + cos(a) * (r + thick * 0.55), thick * 0.64, thick * 0.64, thick * 0.58, { n: 8, m: 5, finish: 1, mat: M.METAL });
  }
}

// Gövde loft'unun yüzeyinde nokta
export function onBody(y0, h, rw, rd, prof, a, t, out = 1.0, z = 0) {
  let k = prof[prof.length - 1][1];
  for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) {
    const [p0, w0] = prof[i - 1], [p1, w1] = prof[i], u = (t - p0) / (p1 - p0 || 1);
    k = w0 + (w1 - w0) * (u * u * (3 - 2 * u)); break;
  }
  return [sin(a) * rw * k * out, y0 + h * t, z + cos(a) * rd * k * out];
}

// Gömülü solungaç yarıkları (uçları deriye sönümlenen kavisli solungaç kapakları)
export function gills(s, col, x, y, z, side, n = 3, h = 0.12, gap = 0.045, flapCol = 0) {
  for (let i = 0; i < n; i++) {
    const zz = z - i * gap;
    s.sweep(col, [
      [x - side * 0.004, y + h * 0.5, zz + 0.008, 0.004],
      [x + side * 0.006, y, zz, 0.013],
      [x - side * 0.004, y - h * 0.5, zz + 0.008, 0.004],
    ], { n: 8, steps: 8, mat: M.SKIN });
    if (flapCol) {
      s.sweep(flapCol, [
        [x, y + h * 0.44, zz + 0.018, 0.004],
        [x + side * 0.014, y, zz + 0.008, 0.011],
        [x, y - h * 0.44, zz + 0.018, 0.004],
      ], { n: 6, steps: 8, mat: M.SCALE });
    }
  }
}

// Anatomik kaş kemeri: uçları kafatasına sıfırlanarak eriyen bütünleşik kaş çıkıntısı (havada duran sosis değil!)
export function brow(s, col, x, y, z, side, w = 0.12, r = 0.03, tilt = 0.5, mat = M.SCALE, skinCol = null) {
  const paint = skinCol !== null ? makeGradPaint(skinCol, col, { start: 0.0, end: 0.55 }) : null;
  s.sweep(col, [
    [x - side * w * 0.72, y - w * 0.28 * tilt, z - r * 0.45, r * 0.18, r * 0.16],
    [x - side * w * 0.22, y - w * 0.10 * tilt, z + r * 0.24, r * 1.02, r * 0.76],
    [x + side * w * 0.24, y + w * 0.08 * tilt, z + r * 0.20, r * 0.96, r * 0.72],
    [x + side * w * 0.74, y + w * 0.22 * tilt, z - r * 0.50, r * 0.18, r * 0.16],
  ], { n: 10, steps: 12, mat, paint });
}

// Bütünleşik zincir kuyruk: her segment bir önceki eklemin içine hafif gömülü başlar, eklem boşluğu/kopukluk oluşmaz!
export function chain(R, prefix, parent, pivot, segs, dir = [0, 0, -1], { droop = 0, finish = 0.24, mat = null } = {}) {
  let par = parent, piv = pivot, names = [];
  segs.forEach((sg, i) => {
    const nm = prefix + i, next = segs[i + 1];
    const d = [dir[0], dir[1] - droop * i, dir[2]];
    const l = Math.hypot(...d) || 1;
    const u = d.map((v) => v / l);
    const e = u.map((v) => v * sg.l);
    const r0 = sg.r, d0 = sg.d ?? sg.r;
    const r1 = next?.r ?? sg.r * 0.28, d1 = next?.d ?? next?.r ?? d0 * 0.28;
    const overlap = Math.min(r0 * 0.65, sg.l * 0.32);
    R.part(nm, piv, par, (s) => {
      limb(s, sg.col, [
        [-u[0] * overlap, -u[1] * overlap, -u[2] * overlap, r0 * 1.08, d0 * 1.08],
        [0, 0, 0, r0, d0],
        [e[0] * 0.5, e[1] * 0.5, e[2] * 0.5, (r0 + r1) * 0.52, (d0 + d1) * 0.52],
        [...e, r1 * 1.04, d1 * 1.04],
      ], { finish, mat: sg.mat ?? mat, paint: sg.paint ?? null });
      sg.build?.(s, e);
    }, sg.glow, sg.ghost, sg.mat ?? mat ?? R.defMat);
    names.push(nm);
    par = nm; piv = e;
  });
  return names;
}

export function pair(R, name, pivot, parent, build, glow, ghost) {
  for (const sd of [-1, 1]) R.part(name + (sd < 0 ? 'L' : 'R'), [pivot[0] * sd, pivot[1], pivot[2]], parent, build && ((s) => build(s, sd)), glow && ((s) => glow(s, sd)), ghost);
}

// Bütünleşik keratin pençe tırnakları (parmak ucundan pürüzsüz renk geçişiyle çıkan kavisli pençeler)
export function claws(s, col, p, dir, n = 3, len = 0.08, r = 0.02, spread = 0.05, baseCol = null) {
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * spread;
    spike(s, col, [p[0] + o, p[1], p[2]], [dir[0] + o * 2, dir[1], dir[2]], len, r, { bend: -0.08, finish: 0.85, mat: M.EYE, baseCol, embed: 0.85 });
  }
}

// Anatomik gömülü canavar gözü:
// Göz dışarı fırlamış oyuncak top gibi değil; gövde rengiyle uyumlu etli üst-alt göz kapağı
// ve şakağa doğru sıfırlanarak eriyen kaş kemerinin içine derinlemesine oturur!
export function monsterEye(s, x, y, z, r, side, {
  iris = 0xe8a418, pupil = K.ink, browCol = 0, skinCol = null, lid = 0, angry = 0.6, slit = false,
} = {}) {
  const hoodCol = skinCol ?? browCol;
  // Gömülü göz küresi (yüzeyin içine doğru çekilmiş)
  const gz = z - r * 0.14;
  // Koyu göz çukuru derinliği (göz ile et arasındaki doğal gölge oyuğu)
  s.stud(0x160e18, x, y, gz - r * 0.12, r * 1.06, r * 1.04, r * 0.54, { n: 14, m: 8, mat: M.SKIN });
  eye(s, x, y, z, r, { iris, pupil, lid: 0, look: [-side * 0.14, -0.08] });
  if (slit) s.stud(K.ink, x - side * r * 0.04, y - r * 0.02, gz + r * 0.66, r * 0.10, r * 0.44, r * 0.10, { n: 10, m: 6, finish: 1, mat: M.EYE });
  // Gözü üstten saran etli kapak + şakağa eriyen kemer (uçları sıfırlanır)
  if (hoodCol) {
    const lidCol = lid || hoodCol;
    const tilt = angry * 0.28;
    const browPaint = (skinCol && browCol && skinCol !== browCol)
      ? makeGradPaint(skinCol, browCol, { start: 0.15, end: 0.85 })
      : null;
    // Üst kapak & kaş kemeri: iç burun köprüsünde aşağı iner, dış şakağa doğru kıvrılır
    s.sweep(lidCol, [
      [x - side * r * 1.24, y + r * (0.14 - tilt * 0.65), gz - r * 0.36, r * 0.14, r * 0.14],
      [x - side * r * 0.36, y + r * (0.82 - tilt * 0.35), gz + r * 0.36, r * 0.44, r * 0.34],
      [x + side * r * 0.52, y + r * (0.94 + tilt * 0.35), gz + r * 0.26, r * 0.40, r * 0.32],
      [x + side * r * 1.32, y + r * (0.28 + tilt * 0.55), gz - r * 0.42, r * 0.14, r * 0.14],
    ], { n: 12, steps: 14, mat: M.SCALE, paint: browPaint });
    // Alt göz kapağı kesesi (gözü aşağıdan gövdeye akıcı biçimde bağlar)
    s.sweep(skinCol ?? lidCol, [
      [x - side * r * 1.15, y - r * 0.16, gz - r * 0.34, r * 0.12, r * 0.12],
      [x, y - r * 0.86, gz + r * 0.24, r * 0.28, r * 0.24],
      [x + side * r * 1.15, y - r * 0.12, gz - r * 0.34, r * 0.12, r * 0.12],
    ], { n: 10, steps: 12, mat: M.SCALE });
  }
}

export { Rig, K, M, eye, body, limb, sin, cos, pi, tau, lerp, lerp3, smoothstep };
