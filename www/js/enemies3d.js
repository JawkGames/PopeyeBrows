// Deniz canavarları (v0.04 Ultra Bütünleşik Organik Heykel & Doygun Renkler):
// Tüm 23 deniz canavarı yapıştırma parça (oyun hamuru) görünümünden arındırılıp tek parça
// akışkan gövde, gövde içine gömülü kaslı uzuv kökleri, yüzeyden pürüzsüz renk geçişiyle
// çıkan boynuz/diken/yüzgeçler, gömülü göz yuvaları ve derin doygun paletlerle yenilendi.
import {
  Rig, K, M, body, limb, sin, cos, pi, tau,
  fan, spike, teeth, barnacles, plate, coralBranch, ironBand,
  onBody, gills, brow, chain, claws, monsterEye, lerp,
  makeSkinPaint, makeGradPaint, orgNoise, jointLimb, dorsalCrest, mouthCavity,
} from './deniz.js';
import { eye } from './kit.js';

// Yatay (z boyunca) pürüzsüz organik gövde: prof [[t, k]] t=0 arka, 1 ön.
// Artık sürekli vertex paint ve anatomik warp destekler (tek parça kaslı/benekli gövde!).
export function fish(s, col, z0, z1, y, rw, rh, prof, {
  x = 0, steps = 22, n = 32, finish = 0.22, mat = null, dy, warp = null, paint = null,
} = {}) {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    let k = prof[prof.length - 1][1];
    for (let j = 1; j < prof.length; j++) if (t <= prof[j][0]) {
      const [a, wa] = prof[j - 1], [b, wb] = prof[j], u = (t - a) / (b - a || 1);
      k = wa + (wb - wa) * (u * u * (3 - 2 * u)); break;
    }
    k = Math.max(0.004, k);
    pts.push([x, y + (dy ? dy(t) : 0), lerp(z0, z1, t), rw * k, rh * k]);
  }
  limb(s, col, pts, { n, steps, finish, mat, warp, paint });
}

// Bütünleşik anatomik ağız (yapıştırma sosis çizgi yerine gövdeye gömülü ağız boşluğu)
export function grin(s, w, y, z, {
  col = 0x2a0810, lip = 0x7c2020, skin = null, tooth = K.white, n = 7, depth = 0.032, len = 0.054, lower = true,
} = {}) {
  mouthCavity(s, w, y, z, { inside: col, lip: lip || skin || col, skin, tooth, n, depth, len, lower });
}

const MODELS = {
  // ── t: Mercancık — volkanik kızıl tek parça pullu gövde, kafadan çıkan mercan tacı ──
  t: () => {
    const red = 0xa81c1a, red2 = 0xd23828, dorsal = 0x5c0c10, belly = 0xd4824e, dark = 0x3a090d;
    const coral = 0xd84c2c, coralTip = 0xec9e58;
    const R = new Rig('mercancik', M.SCALE);
    const TP = [[0, 0.56], [0.18, 0.94], [0.48, 1.0], [0.78, 0.88], [1, 0.56]];
    R.part('body', [0, 0.3, 0], 'root', (s) => {
      const bodyPaint = makeSkinPaint({
        dorsal, dorsalMin: -0.02, dorsalMax: 0.28,
        belly, bellyAxis: 'z', bellyMin: 0.10, bellyMax: 0.25, bellyXMax: 0.24,
        spot: coralTip, spotFreq: 9.0, spotThresh: 0.67, spotStrength: 0.55,
        dark, seed: 5.2,
      });
      body(s, red, -0.04, 0.50, 0.33, 0.30, TP, {
        n: 36, steps: 16, finish: 0.24, mat: M.SCALE, paint: bodyPaint,
        warp: (p, a, v) => {
          // Karın zırh kaburga olukları + kaslı omuz kabartması doğrudan gövdede!
          const front = Math.max(0, cos(a));
          const rib = front > 0.45 && v > 0.12 && v < 0.82 ? sin(v * pi * 8) * 0.012 * front : 0;
          const shoulder = v > 0.55 && v < 0.92 ? Math.abs(sin(a)) * 0.032 * sin((v - 0.55) / 0.37 * pi) : 0;
          const spine = cos(a) < -0.7 ? (-cos(a) - 0.7) * 0.06 : 0;
          return [p[0] + Math.sign(p[0]) * shoulder, p[1], p[2] + rib - spine, p[3]];
        },
      });
      for (const sd of [-1, 1]) {
        plate(s, coral, dark, sd * 0.27, 0.37, 0.0, 0.11, 0.072, 0.12, { mat: M.STONE, baseCol: red });
        gills(s, dark, sd * 0.30, 0.24, 0.05, sd, 3, 0.10, 0.042, red2);
      }
      // Sırt dikenleri gövde renginden pürüzsüz çıkarak mercana dönüşür
      for (let i = 0; i < 5; i++) {
        const p = onBody(-0.04, 0.50, 0.33, 0.30, TP, pi, 0.22 + i * 0.16, 0.94);
        spike(s, coral, p, [0, 0.45, -1], 0.145 - i * 0.014, 0.038, { baseCol: dorsal, tipCol: coralTip, mat: M.STONE });
      }
    }, (s) => {
      for (let i = 0; i < 4; i++) {
        const p = onBody(-0.04, 0.50, 0.33, 0.30, TP, pi + (i % 2 ? 0.38 : -0.38), 0.32 + i * 0.15, 0.99);
        s.stud(0xe87828, p[0], p[1], p[2], 0.018, 0.018, 0.012);
      }
    });
    R.part('head', [0, 0.37, 0.03], 'body', (s) => {
      const headPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.22, dorsalMax: 0.48,
        spot: coralTip, spotFreq: 10.5, spotThresh: 0.69, spotStrength: 0.45,
        dark, seed: 8.4,
        sockets: [[-0.132, 0.285, 0.23, 0.14, 0.72], [0.132, 0.285, 0.23, 0.14, 0.72], [0, 0.13, 0.30, 0.14, 0.55]],
      });
      // Boyun yakası gövdenin içine (-0.06) gömülerek kafaya kesintisiz bağlanır
      body(s, red, -0.06, 0.55, 0.34, 0.31, [[0, 0.46], [0.14, 0.74], [0.30, 0.94], [0.54, 1.0], [0.78, 0.88], [1, 0.05]], {
        n: 36, steps: 16, finish: 0.22, mat: M.SCALE, paint: headPaint,
        warp: (p, a, v) => {
          const front = Math.max(0, cos(a));
          // Burun köprüsü ve çıkık yanak kemikleri doğrudan kafa heykeline gömülü
          const snout = front ** 2 * sin(Math.max(0, Math.min(1, (v - 0.2) / 0.55)) * pi) * 0.055;
          const cheek = Math.abs(sin(a)) * front * sin(Math.max(0, Math.min(1, (v - 0.18) / 0.42)) * pi) * 0.04;
          return [p[0] + Math.sign(p[0]) * cheek, p[1], p[2] + snout, p[3]];
        },
      });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.132, 0.285, 0.245, 0.095, sd, { iris: 0xe8a418, browCol: dark, skinCol: red, angry: 0.95 });
        s.stud(dark, sd * 0.036, 0.21, 0.33, 0.015, 0.010, 0.010, { mat: M.SKIN });
        fan(s, red2, [sd * 0.29, 0.26, -0.02], [[sd * 0.34, 0.42, -0.06], [sd * 0.52, 0.37, -0.08], [sd * 0.58, 0.24, -0.06], [sd * 0.48, 0.13, -0.02]], { rib: dark, scallop: 0.32, baseCol: red });
        coralBranch(s, coral, coralTip, [sd * 0.13, 0.42, -0.02], [sd * 0.35, 1.0, -0.1], 0.35, 0.052, dorsal);
        coralBranch(s, coral, coralTip, [sd * 0.20, 0.44, -0.08], [sd * 0.85, 0.65, -0.35], 0.21, 0.034, dorsal);
      }
      grin(s, 0.15, 0.13, 0.31, { col: dark, lip: red2, skin: red, n: 7 });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xe89038, sd * 0.24, 0.75, -0.05, 0.020, 0.020, 0.020);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.28, 0.34, 0.02], 'body', (s) => {
        jointLimb(s, red, [
          [0, 0.02, 0, 0.084],
          [sd * 0.08, -0.12, 0.03, 0.070],
          [sd * 0.11, -0.25, 0.07, 0.068],
          [sd * 0.11, -0.29, 0.09, 0.058],
        ], { mat: M.SCALE, baseCol: dorsal, tipCol: red2, flare: 1.32, embed: 0.05 });
        claws(s, 0xe2cba0, [sd * 0.11, -0.31, 0.10], [0, -0.5, 1], 3, 0.066, 0.018, 0.035, red2);
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.15, 0.30, 0], 'root', (s) => {
        jointLimb(s, red, [
          [0, 0.02, 0, 0.108],
          [sd * 0.02, -0.14, 0.02, 0.090],
          [sd * 0.02, -0.26, 0.04, 0.078],
          [sd * 0.02, -0.28, 0.09, 0.066, 0.040],
        ], { mat: M.SCALE, baseCol: dorsal, tipCol: red2, flare: 1.28, embed: 0.05 });
        fan(s, red2, [sd * 0.02, -0.28, 0.05], [[sd * -0.07, -0.30, 0.18], [sd * 0.02, -0.30, 0.23], [sd * 0.11, -0.30, 0.18]], { rib: dark, scallop: 0.36, baseCol: red });
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0.06, -0.24], [
      { l: 0.16, r: 0.082, col: red, paint: makeGradPaint(dorsal, red, { start: 0.0, end: 0.6 }), build: (s, e) => spike(s, coral, [0, 0.05, e[2] * 0.5], [0, 1, -0.4], 0.072, 0.022, { baseCol: red, tipCol: coralTip, mat: M.STONE }) },
      { l: 0.14, r: 0.056, col: red },
      { l: 0.12, r: 0.038, col: red, build: (s, e) => fan(s, red2, e, [[e[0], e[1] + 0.14, e[2] - 0.09], [e[0], e[1] + 0.02, e[2] - 0.18], [e[0], e[1] - 0.09, e[2] - 0.07]], { rib: dark, baseCol: red }) },
    ], [0, -0.35, -1], { droop: -0.25 });
    R.info = { anim: 'biped', h: 1.15, tail };
    return R;
  },

  // ── y: Zıpzıp — doygun kehribar-bronz benekli amfibi kurbağabalık (yapıştırma topçuksuz!) ──
  y: () => {
    const yel = 0xc68214, dorsal = 0x6c3e0c, belly = 0xdba648, spot = 0x4e2408, lip = 0xb64218;
    const R = new Rig('zipzip', M.SCALE);
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      const frogPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.10, dorsalMax: 0.36,
        belly, bellyAxis: 'y', bellyMin: -0.28, bellyMax: -0.02,
        spot, spotFreq: 8.5, spotThresh: 0.58, spotStrength: 0.78,
        dark: 0x2c1204, seed: 11.4,
        sockets: [[-0.16, 0.30, 0.22, 0.13, 0.65], [0.16, 0.30, 0.22, 0.13, 0.65], [0, 0.06, 0.40, 0.18, 0.5]],
      });
      fish(s, yel, -0.42, 0.42, 0, 0.42, 0.36, [[0, 0.25], [0.2, 0.80], [0.5, 1.0], [0.8, 0.96], [1, 0.56]], {
        n: 36, steps: 24, finish: 0.26, mat: M.SCALE, paint: frogPaint,
        warp: (p, a, v) => {
          // Şişkin boğaz kesesi (alt-ön) + kafadan çıkan göz yuvası tepecikleri tek gövdeye entegre!
          const under = Math.max(0, -p[1] / 0.36);
          const sac = under * sin(Math.max(0, Math.min(1, (v - 0.15) / 0.8)) * pi) * 0.085;
          const browL = Math.exp(-(((p[0] + 0.16) ** 2 + (p[2] - 0.20) ** 2) / 0.018)) * Math.max(0, p[1] / 0.3) * 0.11;
          const browR = Math.exp(-(((p[0] - 0.16) ** 2 + (p[2] - 0.20) ** 2) / 0.018)) * Math.max(0, p[1] / 0.3) * 0.11;
          return [p[0], p[1] - sac + browL + browR, p[2], p[3]];
        },
      });
      mouthCavity(s, 0.22, 0.08, 0.41, { inside: 0x3a0c14, lip, skin: yel, tooth: K.white, n: 8, depth: 0.036, len: 0.048, lower: false, curveZ: 0.35 });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.16, 0.33, 0.23, 0.080, sd, { iris: 0x26a032, browCol: spot, skinCol: yel, angry: 0.35 });
        gills(s, spot, sd * 0.38, 0.08, 0.08, sd, 3, 0.12, 0.045, dorsal);
      }
      jointLimb(s, spot, [[0, 0.32, 0.26, 0.024], [0, 0.47, 0.34, 0.015], [0, 0.51, 0.46, 0.011]], { mat: M.STONE, baseCol: dorsal, tipCol: lip, flare: 1.4, embed: 0.04 });
      fan(s, 0xd89020, [[0, 0.30, 0.08], [0, 0.33, -0.10], [0, 0.26, -0.28]], [[0, 0.48, 0.04], [0, 0.52, -0.09], [0, 0.45, -0.22], [0, 0.34, -0.34]], { rib: spot, scallop: 0.42, baseCol: dorsal });
    }, (s) => {
      s.stud(0xe42e76, 0, 0.51, 0.49, 0.052, 0.044, 0.044);
      s.stud(0xff84b4, 0, 0.52, 0.51, 0.022, 0.018, 0.018);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'finFL' : 'finFR', [sd * 0.32, 0.26, 0.16], 'root', (s) => {
        jointLimb(s, yel, [[0, 0, 0, 0.072], [sd * 0.12, -0.10, 0.05, 0.056], [sd * 0.14, -0.22, 0.10, 0.046]], { mat: M.SCALE, baseCol: dorsal, tipCol: lip, flare: 1.35, embed: 0.05 });
        fan(s, 0xdc8c1e, [sd * 0.14, -0.22, 0.10], [[sd * 0.05, -0.27, 0.21], [sd * 0.14, -0.27, 0.24], [sd * 0.25, -0.27, 0.19]], { rib: spot, scallop: 0.4, baseCol: yel });
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.22, 0.20, -0.22], 'root', (s) => {
        jointLimb(s, yel, [[0, 0, 0, 0.082], [sd * 0.08, -0.12, 0.0, 0.062], [sd * 0.10, -0.17, 0.05, 0.046]], { mat: M.SCALE, baseCol: dorsal, tipCol: lip, flare: 1.32, embed: 0.05 });
        fan(s, 0xdc8c1e, [sd * 0.10, -0.18, 0.05], [[sd * 0.02, -0.19, 0.17], [sd * 0.12, -0.19, 0.19], [sd * 0.21, -0.19, 0.13]], { rib: spot, scallop: 0.4, baseCol: yel });
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0.02, -0.38], [{
      l: 0.12, r: 0.12, d: 0.098, col: yel, paint: makeGradPaint(dorsal, yel, { start: 0.0, end: 0.6 }),
      build: (s, e) => fan(s, 0xdc8c1e, e, [[0, e[1] + 0.22, e[2] - 0.13], [0, e[1] + 0.02, e[2] - 0.24], [0, e[1] - 0.18, e[2] - 0.11]], { rib: spot, scallop: 0.32, baseCol: yel }),
    }]);
    R.info = { anim: 'hop', h: 0.8, tail };
    return R;
  },

  // ── a: Yosun Ejderi — derin yosun zümrüdü gövdeli, kaburgalı altın karınlı deniz ejderi ──
  a: () => {
    const grn = 0x1c6828, grn2 = 0x4ca432, dorsal = 0x0d3616, ylw = 0xc29c24, dark = 0x0a2610, leaf = 0x2c8a36;
    const R = new Rig('yosunejder', M.SCALE);
    R.part('body', [0, 0.42, 0], 'root', (s) => {
      const dragPaint = makeSkinPaint({
        dorsal, dorsalMin: -0.02, dorsalMax: 0.18,
        belly: ylw, bellyAxis: 'z', bellyMin: 0.06, bellyMax: 0.16, bellyXMax: 0.14,
        stripe: dark, stripeAxis: 'y', stripeFreq: 42.0, stripeStrength: 0.42,
        dark, seed: 13.7,
      });
      limb(s, grn, [
        [0, -0.06, -0.08, 0.175, 0.155],
        [0, 0.12, 0.0, 0.205, 0.195],
        [0, 0.32, 0.06, 0.205, 0.195],
        [0, 0.50, 0.02, 0.165, 0.155],
        [0, 0.65, -0.03, 0.130, 0.120],
      ], {
        n: 28, steps: 24, finish: 0.28, mat: M.SCALE, paint: dragPaint,
        warp: (p, a, v) => {
          const rib = sin(v * pi * 14) * 0.008;
          return [p[0] * (1 + rib * 2.5), p[1], p[2] + rib * (p[2] > 0 ? 1.5 : -0.6), p[3]];
        },
      });
      const L = [[0.14, 0.46, -0.09, 1, 0.32], [-0.14, 0.41, -0.09, -1, 0.36], [0.16, 0.15, -0.04, 1, -0.2], [-0.16, 0.20, -0.04, -1, -0.1], [0, 0.56, -0.13, 0, 0.62]];
      for (const [x, y, z, sd, up] of L) {
        const d = [sd * 0.26 || 0.02, 0.12 + up * 0.26, -0.13];
        const tip = [x + d[0], y + d[1], z + d[2]];
        const sx = sd || 1;
        jointLimb(s, grn, [[x, y, z, 0.026], [...tip, 0.009]], { mat: M.SCALE, baseCol: dorsal, tipCol: leaf, embed: 0.04 });
        fan(s, leaf, [[x, y, z], [...tip]], [[x + sx * 0.07, y + 0.11, z + 0.02], [tip[0] + sx * 0.13, tip[1] + 0.17, tip[2] + 0.02], [tip[0] + sx * 0.17, tip[1] + 0.02, tip[2] - 0.02]], { rib: grn2, scallop: 0.36, baseCol: grn });
        fan(s, 0x227228, [[x, y, z], [...tip]], [[x - sx * 0.02, y - 0.11, z - 0.04], [tip[0] - sx * 0.02, tip[1] - 0.15, tip[2] - 0.06], [tip[0] + sx * 0.11, tip[1] - 0.09, tip[2] - 0.06]], { rib: grn2, scallop: 0.36, baseCol: grn });
      }
      for (let i = 0; i < 6; i++) spike(s, grn2, [0, 0.06 + i * 0.105, -0.155 + i * 0.01], [0, 0.45, -1], 0.098, 0.027, { baseCol: dorsal, tipCol: ylw, mat: M.STONE });
    }, (s) => {
      s.stud(0xe05e12, 0, 0.46, 0.16, 0.048, 0.072, 0.032);
    });
    R.part('head', [0, 0.65, -0.02], 'body', (s) => {
      const hPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.14, dorsalMax: 0.28,
        belly: ylw, bellyAxis: 'y', bellyMin: -0.04, bellyMax: 0.06,
        dark, seed: 14.1,
        sockets: [[-0.115, 0.175, 0.085, 0.10, 0.7], [0.115, 0.175, 0.085, 0.10, 0.7]],
      });
      body(s, grn, -0.10, 0.34, 0.155, 0.175, [[0, 0.66], [0.25, 0.92], [0.52, 1.0], [0.80, 0.92], [1, 0.12]], { n: 28, steps: 12, finish: 0.26, mat: M.SCALE, paint: hPaint });
      jointLimb(s, grn, [[0, 0.10, 0.06, 0.102, 0.094], [0, 0.08, 0.27, 0.060, 0.056], [0, 0.06, 0.43, 0.056, 0.050]], {
        n: 20, finish: 0.26, mat: M.SCALE, paint: makeSkinPaint({ belly: ylw, bellyAxis: 'y', bellyMin: 0.01, bellyMax: 0.06, dorsal, dorsalMin: 0.09, dorsalMax: 0.16, seed: 14.5 }), flare: 1.18, embed: 0.05,
      });
      s.stud(0x4a100c, 0, 0.06, 0.435, 0.038, 0.028, 0.020, { mat: M.SKIN });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.115, 0.175, 0.088, 0.072, sd, { iris: 0xe68414, browCol: dark, skinCol: grn, angry: 0.85, slit: true });
        fan(s, grn2, [sd * 0.09, 0.23, -0.05], [[sd * 0.22, 0.38, -0.14], [sd * 0.28, 0.27, -0.22], [sd * 0.22, 0.16, -0.19]], { rib: dark, baseCol: grn });
      }
      for (let i = 0; i < 4; i++) spike(s, grn2, [0, 0.22 - i * 0.036, -0.07 - i * 0.042], [0, 0.65, -1], 0.135, 0.025, { baseCol: dorsal, tipCol: ylw, mat: M.STONE });
    }, (s) => {
      s.stud(0xe45a10, 0, 0.06, 0.448, 0.028, 0.020, 0.014);
      for (const sd of [-1, 1]) s.stud(0xf09c1c, sd * 0.025, 0.095, 0.38, 0.012, 0.010, 0.010);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'finL' : 'finR', [sd * 0.16, 0.50, 0.04], 'body', (s) =>
      fan(s, grn2, [0, 0, 0], [[sd * 0.15, 0.09, -0.04], [sd * 0.19, -0.02, -0.06], [sd * 0.12, -0.11, -0.02]], { rib: dark, baseCol: grn }));
    const tail = chain(R, 'tail', 'body', [0, -0.05, -0.08], [
      { l: 0.16, r: 0.135, col: grn },
      { l: 0.15, r: 0.105, col: grn },
      { l: 0.14, r: 0.078, col: grn },
      { l: 0.12, r: 0.052, col: grn, build: (s, e) => fan(s, leaf, [[0, 0, 0], [...e]], [[0, e[1] + 0.04, e[2] - 0.12], [0, e[1] - 0.08, e[2] - 0.14]], { rib: grn2, baseCol: grn }) },
    ], [0, -1, -0.2], { droop: -0.9 });
    R.info = { anim: 'dragon', h: 1.4, tail };
    return R;
  },

  // ── r: Girdap Vatozu — derin okyanus laciverti, elektrik-turkuaz desenli manta ──
  r: () => {
    const navy = 0x122650, navy2 = 0x224c8c, cyan = 0x1ed4ee, belly = 0x8ea6be, dark = 0x0a142c;
    const R = new Rig('girdapvatoz', M.SCALE);
    R.part('body', [0, 0.45, 0], 'root', (s) => {
      const mantaPaint = makeSkinPaint({
        dorsal: dark, dorsalMin: 0.08, dorsalMax: 0.22,
        belly, bellyAxis: 'y', bellyMin: -0.12, bellyMax: 0.02,
        spot: navy2, spotFreq: 9.5, spotThresh: 0.56, spotStrength: 0.72,
        ridge: navy2, ridgeY: 0.12, ridgeXMax: 0.08,
        dark, seed: 23.4,
        sockets: [[-0.175, 0.165, 0.32, 0.12, 0.65], [0.175, 0.165, 0.32, 0.12, 0.65]],
      });
      limb(s, navy, [
        [0, -0.02, -0.42, 0.06, 0.036],
        [0, 0.0, -0.25, 0.23, 0.125],
        [0, 0.03, 0.02, 0.33, 0.175],
        [0, 0.07, 0.25, 0.29, 0.155],
        [0, 0.10, 0.41, 0.155, 0.092],
      ], {
        n: 32, steps: 22, finish: 0.38, mat: M.SCALE, paint: mantaPaint,
        warp: (p) => {
          // Sırt omurga çıkıntısı tek parça gövdeye gömülü
          const keel = Math.exp(-(p[0] * p[0]) / 0.004) * Math.max(0, p[1]) * 0.18;
          return [p[0], p[1] + keel, p[2], p[3]];
        },
      });
      mouthCavity(s, 0.12, -0.01, 0.42, { inside: 0x0a0d1a, lip: navy2, skin: navy, tooth: K.white, n: 6, depth: 0.02, len: 0.036, lower: false });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.175, 0.165, 0.325, 0.076, sd, { iris: cyan, browCol: dark, skinCol: navy, angry: 1.05 });
        for (let i = 0; i < 5; i++) s.line(dark, 0.008, [[sd * (0.09 + i * 0.034), -0.082, 0.16 - i * 0.025], [sd * (0.12 + i * 0.034), -0.092, 0.08 - i * 0.025]]);
        jointLimb(s, navy2, [[sd * 0.15, 0.06, 0.36, 0.056, 0.034], [sd * 0.21, 0.12, 0.54, 0.038, 0.022], [sd * 0.17, 0.21, 0.62, 0.008, 0.008]], { mat: M.SCALE, baseCol: navy, tipCol: cyan, flare: 1.25, embed: 0.05 });
      }
    }, (s) => {
      // Sırt boyunca akıcı biyolüminesans şeritler (topçuk yerine organik enerji hatları)
      for (const sd of [-1, 1]) {
        s.line(cyan, 0.011, [[sd * 0.14, 0.15, 0.28], [sd * 0.22, 0.14, 0.06], [sd * 0.15, 0.10, -0.18]], { n: 6 });
      }
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.24, 0.48, 0.02], 'root', (s) => {
      fan(s, navy2, [[0, 0, 0.30], [0, 0, 0.05], [0, -0.02, -0.25]], [[sd * 0.16, 0.02, 0.35], [sd * 0.54, 0.15, 0.13], [sd * 0.70, 0.19, -0.08], [sd * 0.34, 0.0, -0.32]], { scallop: 0.16, rib: dark, mat: M.SCALE, baseCol: navy });
    }, (s) => {
      s.line(cyan, 0.010, [[sd * 0.18, 0.07, 0.14], [sd * 0.42, 0.13, 0.02], [sd * 0.56, 0.15, -0.08]], { n: 6 });
    });
    const tail = chain(R, 'tail', 'body', [0, -0.02, -0.38], [
      { l: 0.22, r: 0.046, col: navy },
      { l: 0.22, r: 0.034, col: navy },
      { l: 0.20, r: 0.024, col: navy, build: (s, e) => spike(s, 0x9ce8f8, e, [0, 0.22, -1], 0.16, 0.032, { baseCol: navy, finish: 0.9, mat: M.EYE }) },
    ], [0, 0.05, -1]);
    R.part('star', [0.36, 0.50, 0.25], 'root', (s) => {
      for (let i = 0; i < 5; i++) { const a = (i / 5) * tau; jointLimb(s, 0xd85216, [[0, 0, 0, 0.048, 0.026], [cos(a) * 0.145, sin(a) * 0.145, 0, 0.010, 0.008]], { mat: M.STONE, tipCol: 0xec8c28, flare: 1.15, embed: 0.01 }); }
      s.stud(0xe4741e, 0, 0, 0.010, 0.048, 0.048, 0.028, { mat: M.STONE });
    });
    R.info = { anim: 'ray', h: 0.9, tail };
    return R;
  },

  // ── w: Dev İstiridye — derin çelik-slate oluklu dev kabuk, kıvrımlı manto ve parlayan inci ──
  w: () => {
    const shell = 0x525a6a, shell2 = 0x768092, rim = 0xc6baa4, flesh = 0x6c1846, flesh2 = 0xa82e6c;
    const R = new Rig('devistiridye', M.STONE);
    const half = (s, up, oy = 0, oz = 0) => {
      const P = (a, v) => {
        const r = 0.63 * (0.22 + 0.78 * v), rib = 1 + 0.072 * Math.abs(sin(a * 9)) * v;
        return [sin(a) * r * rib, oy + up * (0.05 + (1 - v * v) * 0.39) * (0.6 + 0.4 * cos(a)), oz + cos(a) * r * 0.86 * rib - 0.18];
      };
      const shPaint = makeGradPaint(0x323846, shell2, { start: 0.05, end: 0.92, midCol: shell });
      s.grid(shell, 48, 12, (u, v) => [...P((u - 0.5) * pi * 1.06, v), 0.78 + 0.28 * v], false, up < 0, 0.22, 0.75, M.STONE, 1, shPaint);
      // İç sedef astar (göz almayan sedef-turkuaz)
      s.grid(0xa4bed0, 28, 6, (u, v) => { const p = P((u - 0.5) * pi * 0.98, 0.15 + v * 0.82); return [p[0] * 0.94, p[1] - up * 0.025, p[2] * 0.94 + (up > 0 ? 0.02 : 0), 0.92]; }, false, up > 0, 0.95, 0.1, M.EYE);
      s.line(rim, 0.032, Array.from({ length: 29 }, (_, i) => P((i / 28 - 0.5) * pi * 1.06, 1)), { mat: M.STONE });
      barnacles(s, 10, (u2, v2) => P((u2 - 0.5) * 2.3, 0.34 + v2 * 0.42), 0.042, { seed: up > 0 ? 41 : 43 });
    };
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      half(s, -1);
      // Tek parça dalgalı kenarlı manto eti (13 ayrı topçuk yok!)
      const mPaint = makeSkinPaint({ dorsal: flesh, belly: flesh2, bellyAxis: 'z', bellyMin: 0.12, bellyMax: 0.34, bellyXMax: 0.54, dark: 0x320820, seed: 42.1 });
      body(s, flesh, -0.12, 0.22, 0.52, 0.42, [[0, 0.95], [0.45, 1.02], [0.78, 0.98], [1, 0.56]], {
        z: -0.10, n: 40, steps: 8, mat: M.SKIN, paint: mPaint,
        warp: (p, a, v) => {
          const ruffle = v > 0.35 && v < 0.88 ? sin(a * 11) * 0.045 * sin((v - 0.35) / 0.53 * pi) : 0;
          return [p[0] + sin(a) * ruffle, p[1] + ruffle * 0.45, p[2] + cos(a) * ruffle, p[3]];
        },
      });
      for (const sd of [-1, 1]) jointLimb(s, flesh2, [[sd * 0.28, 0.02, -0.24, 0.062], [sd * 0.42, 0.12, -0.45, 0.040], [sd * 0.44, 0.18, -0.55, 0.026]], { mat: M.SKIN, baseCol: flesh, embed: 0.05 });
      monsterEye(s, 0, 0.115, 0.18, 0.132, 1, { iris: 0x1cb4dc, browCol: flesh, skinCol: flesh2, angry: 0.2 });
      body(s, 0x3c342e, -0.40, 0.19, 0.52, 0.38, [[0, 0.8], [0.6, 1], [1, 0.72]], { z: -0.15, steps: 5, mat: M.STONE });
      barnacles(s, 6, (u, v) => [(u - 0.5) * 0.85, -0.28 + v * 0.08, 0.14], 0.042, { seed: 3 });
    }, (s) => {
      s.stud(0xd0e8f4, 0.28, 0.075, 0.21, 0.074, 0.074, 0.074);
      for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; s.stud(0x28c8e8, sin(a) * 0.53, 0.065, cos(a) * 0.43 - 0.08, 0.015, 0.015, 0.015); }
    });
    R.part('lid', [0, 0.02, -0.62], 'body', (s) => half(s, 1, -0.02, 0.62));
    R.info = { anim: 'clam', h: 1.0 };
    return R;
  },

  // ── b: Lav Semenderi — bazalt-obsidiyen tek parça gövde, kor solungaçlı magma semenderi ──
  b: () => {
    const rock = 0x1e181e, rock2 = 0x3e3032, belly = 0x7e200c, lava = 0xe8500a, lava2 = 0xf4aa20;
    const R = new Rig('lavsemender', M.STONE);
    R.part('body', [0, 0.32, 0], 'root', (s) => {
      const magPaint = makeSkinPaint({
        dorsal: 0x120e14, dorsalMin: 0.06, dorsalMax: 0.18,
        belly, bellyAxis: 'y', bellyMin: -0.16, bellyMax: -0.02,
        spot: rock2, spotFreq: 10.5, spotThresh: 0.52, spotStrength: 0.72,
        dark: 0x0c080c, seed: 51.3,
      });
      fish(s, rock, -0.44, 0.36, 0, 0.25, 0.18, [[0, 0.56], [0.25, 0.92], [0.6, 1.0], [1, 0.80]], {
        n: 32, steps: 22, finish: 0.10, mat: M.STONE, paint: magPaint,
        warp: (p) => {
          const crag = (orgNoise(p[0], p[1], p[2], 14.0, 51) - 0.5) * 0.028;
          return [p[0] + Math.sign(p[0]) * crag, p[1] + crag * 0.7, p[2], p[3]];
        },
      });
      for (let i = 0; i < 7; i++) spike(s, rock2, [0, 0.155, -0.36 + i * 0.11], [0, 1, -0.32], 0.095, 0.034, { baseCol: rock, tipCol: lava, mat: M.STONE });
    }, (s) => {
      for (let i = 0; i < 7; i++) {
        const z = -0.36 + i * 0.10, a0 = (i % 2 ? -1 : 1) * 0.52;
        s.line(i % 2 ? lava : lava2, 0.012, Array.from({ length: 6 }, (_, j) => { const a = a0 + (j / 5 - 0.5) * 1.15; return [sin(a) * 0.242, cos(a) * 0.175, z + (j % 2) * 0.028]; }));
      }
    });
    R.part('head', [0, 0.02, 0.29], 'body', (s) => {
      const hPaint = makeSkinPaint({
        spot: rock2, spotFreq: 11.0, spotThresh: 0.55, spotStrength: 0.65,
        belly, bellyAxis: 'y', bellyMin: -0.10, bellyMax: -0.02,
        dark: 0x0c080c, seed: 52.1,
        sockets: [[-0.142, 0.095, 0.20, 0.10, 0.75], [0.142, 0.095, 0.20, 0.10, 0.75]],
      });
      jointLimb(s, rock, [[0, 0, -0.04, 0.23, 0.15], [0, 0.0, 0.14, 0.265, 0.135], [0, -0.01, 0.29, 0.205, 0.095]], { finish: 0.10, mat: M.STONE, paint: hPaint, flare: 1.08, embed: 0.06 });
      mouthCavity(s, 0.18, -0.04, 0.29, { inside: 0x3a0c06, lip: rock2, skin: rock, tooth: 0xdccaa4, n: 6, depth: 0.02, len: 0.032, lower: false });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.142, 0.095, 0.205, 0.064, sd, { iris: lava2, browCol: rock2, skinCol: rock, angry: 0.65, slit: true });
    }, (s) => {
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
        const b = [sd * 0.19, 0.05 + i * 0.032, 0.05 - i * 0.05], d = [sd * 0.22, 0.085 + i * 0.075 - 0.08, -0.10];
        const tip = [b[0] + d[0], b[1] + d[1], b[2] + d[2]];
        s.line(lava, 0.018, [b, tip]);
        for (let j = 1; j < 6; j++) {
          const p = [b[0] + d[0] * j / 6, b[1] + d[1] * j / 6, b[2] + d[2] * j / 6];
          s.line(lava2, 0.009, [p, [p[0] + sd * 0.024, p[1] + 0.052, p[2] - 0.02]]);
          s.line(lava2, 0.009, [p, [p[0] + sd * 0.024, p[1] - 0.042, p[2] - 0.02]]);
        }
      }
      s.stud(lava2, 0, -0.055, 0.295, 0.09, 0.022, 0.028);
    });
    const leg = (nm, x, z, sd, back) => R.part(nm, [x, 0.27, z], 'root', (s) => {
      jointLimb(s, rock, [[0, 0, 0, 0.078], [sd * 0.12, -0.08, back ? -0.04 : 0.04, 0.060], [sd * 0.14, -0.24, back ? -0.02 : 0.06, 0.050]], { mat: M.STONE, baseCol: rock, tipCol: rock2, flare: 1.32, embed: 0.05 });
      for (let k = 0; k < 4; k++) spike(s, rock2, [sd * 0.14, -0.25, back ? -0.02 : 0.06], [sd * (0.2 + k * 0.1) - 0.1 * sd, -0.05, 0.5 - k * 0.3], 0.082, 0.022, { baseCol: rock, mat: M.STONE });
    });
    leg('legFL', -0.19, 0.18, -1, false); leg('legFR', 0.19, 0.18, 1, false); leg('legBL', -0.19, -0.28, -1, true); leg('legBR', 0.19, -0.28, 1, true);
    const tail = chain(R, 'tail', 'body', [0, 0.0, -0.40], [
      { l: 0.18, r: 0.108, d: 0.128, col: rock, glow: (s) => s.line(lava, 0.012, [[0, 0.11, -0.02], [0, 0.10, -0.16]]) },
      { l: 0.16, r: 0.076, d: 0.105, col: rock, build: (s, e) => fan(s, rock2, [[0, 0.08, 0], [...e]], [[0, 0.19, 0.02], [0, 0.17, e[2]]], { scallop: 0.1, mat: M.STONE, baseCol: rock }) },
      { l: 0.14, r: 0.050, d: 0.072, col: rock },
    ], [0, -0.05, -1], { droop: 0.05 });
    R.info = { anim: 'quad', h: 0.75, tail };
    return R;
  },

  // ── m: Yarasabalık — derin safir-mor gece yarasabalığı, tek parça kaslı gövde ve deri kanat ──
  m: () => {
    const blue = 0x1a4296, blue2 = 0x3470d0, dorsal = 0x0e2054, silver = 0x8ea4be, mem = 0x4e2078, dark = 0x0d1a3a;
    const R = new Rig('yarasabalik', M.SCALE);
    R.part('body', [0, 0.36, 0], 'root', (s) => {
      const batPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.08, dorsalMax: 0.22,
        belly: silver, bellyAxis: 'y', bellyMin: -0.18, bellyMax: -0.02,
        stripe: blue2, stripeAxis: 'z', stripeFreq: 28.0, stripeStrength: 0.45,
        dark, seed: 33.1,
        sockets: [[-0.132, 0.105, 0.24, 0.10, 0.7], [0.132, 0.105, 0.24, 0.10, 0.7], [0, -0.03, 0.32, 0.14, 0.75]],
      });
      fish(s, blue, -0.36, 0.34, 0, 0.22, 0.23, [[0, 0.30], [0.30, 0.94], [0.65, 1.0], [1, 0.64]], { n: 32, steps: 22, finish: 0.38, mat: M.SCALE, paint: batPaint });
      mouthCavity(s, 0.13, -0.02, 0.33, { inside: 0x340812, lip: blue2, skin: blue, tooth: K.white, n: 5, depth: 0.024, len: 0.034, lower: false });
      for (const sd of [-1, 1]) {
        spike(s, K.white, [sd * 0.082, 0.015, 0.335], [0, -1, 0.18], 0.115, 0.023, { bend: -0.08, finish: 0.95, mat: M.EYE, baseCol: 0x340812 });
        spike(s, K.white, [sd * 0.052, -0.09, 0.325], [0, 1, 0.12], 0.062, 0.016, { finish: 0.95, mat: M.EYE, baseCol: 0x340812 });
        monsterEye(s, sd * 0.132, 0.105, 0.245, 0.072, sd, { iris: 0xdc1e2e, browCol: dark, skinCol: blue, angry: 1.05 });
        fan(s, blue2, [sd * 0.13, 0.165, 0.12], [[sd * 0.16, 0.40, 0.10], [sd * 0.26, 0.33, 0.02], [sd * 0.23, 0.18, 0.0]], { rib: dark, scallop: 0.28, baseCol: blue });
      }
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xe42438, sd * 0.13, 0.105, 0.295, 0.018, 0.018, 0.010);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.16, 0.44, 0.05], 'root', (s) => {
      const f = [[sd * 0.34, 0.21, 0.06], [sd * 0.66, 0.13, -0.02], [sd * 0.77, -0.05, -0.08], [sd * 0.53, -0.13, -0.17], [sd * 0.21, -0.06, -0.25]];
      fan(s, mem, [0, 0, 0], f, { scallop: 0.34, rib: dark, ribR: 0.015, baseCol: blue });
      jointLimb(s, blue, [[0, 0, 0, 0.054], [sd * 0.20, 0.145, 0.04, 0.038], [sd * 0.34, 0.21, 0.06, 0.022]], { mat: M.SCALE, baseCol: dorsal, flare: 1.3, embed: 0.04 });
      spike(s, 0xd8cba8, [sd * 0.34, 0.22, 0.06], [sd * 0.3, 0.65, 0.2], 0.088, 0.020, { baseCol: blue, finish: 0.9, mat: M.EYE });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.09, 0.20, 0.02], 'root', (s) => {
      jointLimb(s, dark, [[0, 0, 0, 0.042], [0, -0.10, 0.02, 0.032], [0, -0.17, 0.03, 0.025]], { mat: M.SCALE, baseCol: blue, flare: 1.25, embed: 0.04 });
      claws(s, 0xd8cba8, [0, -0.19, 0.04], [0, -0.3, 1], 3, 0.054, 0.013, 0.03, dark);
    });
    const tail = chain(R, 'tail', 'body', [0, 0.0, -0.32], [{
      l: 0.12, r: 0.064, d: 0.084, col: blue,
      build: (s, e) => fan(s, blue2, e, [[0, e[1] + 0.22, e[2] - 0.13], [0, e[1] + 0.03, e[2] - 0.07], [0, e[1] - 0.20, e[2] - 0.14]], { rib: dark, scallop: 0.52, baseCol: blue }),
    }]);
    R.info = { anim: 'bat', h: 0.75, tail };
    return R;
  },

  // ── k: Narvalcık — derin kutup slate balinası, dikişsiz benekli sırt ve sarmal fildişi boynuz ──
  k: () => {
    const gray = 0x3c5878, gray2 = 0x5c7ca0, dorsal = 0x1e324c, belly = 0x9cb4c8, spot = 0x18263a, ivory = 0xdccaa2;
    const R = new Rig('narvalcik', M.SCALE);
    R.part('body', [0, 0.42, 0], 'root', (s) => {
      const whalePaint = makeSkinPaint({
        dorsal, dorsalMin: 0.08, dorsalMax: 0.28,
        belly, bellyAxis: 'y', bellyMin: -0.24, bellyMax: -0.02,
        spot, spotFreq: 9.0, spotThresh: 0.58, spotStrength: 0.76,
        dark: 0x121c2a, seed: 61.2,
        sockets: [[-0.205, 0.085, 0.26, 0.10, 0.65], [0.205, 0.085, 0.26, 0.10, 0.65], [0, 0.03, 0.34, 0.10, 0.55]],
      });
      fish(s, gray, -0.50, 0.36, 0, 0.325, 0.305, [[0, 0.35], [0.30, 0.92], [0.65, 1.0], [0.90, 0.92], [1, 0.56]], { n: 36, steps: 24, finish: 0.36, mat: M.SCALE, paint: whalePaint });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.205, 0.085, 0.265, 0.066, sd, { iris: 0x5c3614, browCol: spot, skinCol: gray, angry: 1.2 });
      s.sweep(spot, [[-0.15, -0.08, 0.30, 0.006], [-0.05, -0.105, 0.345, 0.016], [0.05, -0.105, 0.345, 0.016], [0.15, -0.06, 0.30, 0.006]], { n: 8, steps: 14, mat: M.SKIN });
      // Sarmal fildişi boynuz doğrudan burun etinin içinden genişleyerek çıkar ve buz uca geçer!
      const L = 0.66, pts = [], helix = [];
      pts.push([0.03, 0.03, 0.26, 0.084]);
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        pts.push([0.03, 0.03, 0.32 + t * L, 0.056 * (1 - t) + 0.005]);
        helix.push([0.03 + cos(t * 26) * 0.054 * (1 - t), 0.03 + sin(t * 26) * 0.054 * (1 - t), 0.32 + t * L]);
      }
      limb(s, ivory, pts, { finish: 0.88, n: 14, mat: M.EYE, paint: makeGradPaint(gray, 0x3ec0e8, { start: 0.06, end: 0.96, midCol: ivory }) });
      s.line(0x9a8254, 0.010, helix, { steps: 48, mat: M.STONE });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'finL' : 'finR', [sd * 0.28, 0.30, 0.12], 'root', (s) => {
      fan(s, gray2, [0, 0, 0], [[sd * 0.14, -0.02, 0.06], [sd * 0.26, -0.13, -0.04], [sd * 0.09, -0.09, -0.13]], { scallop: 0.12, rib: spot, baseCol: gray });
    });
    const tail = chain(R, 'tail', 'body', [0, 0.02, -0.46], [
      { l: 0.16, r: 0.128, d: 0.108, col: gray },
      { l: 0.12, r: 0.074, d: 0.054, col: gray, build: (s, e) => { for (const sd of [-1, 1]) fan(s, gray2, e, [[sd * 0.06, e[1], e[2] - 0.04], [sd * 0.33, e[1] + 0.03, e[2] - 0.15], [sd * 0.22, e[1], e[2] - 0.22], [sd * 0.02, e[1], e[2] - 0.08]], { scallop: 0.3, rib: spot, baseCol: gray }); } },
    ]);
    R.info = { anim: 'swim', h: 0.85, tail };
    return R;
  },

  // ── p: Diken Balon — doygun toprak-altın tek parça kirpi balığı, deriden çıkan dikenler ──
  p: () => {
    const och = 0xc67e16, dorsal = 0x6e3a0c, belly = 0xdcb464, spot = 0x4c240a;
    const R = new Rig('dikenbalon', M.SCALE);
    R.part('body', [0, 0.50, 0], 'root', (s) => {
      const pufPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.08, dorsalMax: 0.38,
        belly, bellyAxis: 'y', bellyMin: -0.34, bellyMax: -0.04,
        spot, spotFreq: 8.5, spotThresh: 0.60, spotStrength: 0.78,
        dark: 0x2c1404, seed: 71.5,
        sockets: [[-0.172, 0.125, 0.33, 0.15, 0.65], [0.172, 0.125, 0.33, 0.15, 0.65], [0, -0.10, 0.43, 0.11, 0.55]],
      });
      body(s, och, -0.43, 0.86, 0.45, 0.43, [[0, 0.03], [0.10, 0.62], [0.30, 0.95], [0.55, 1.0], [0.80, 0.88], [0.95, 0.48], [1, 0.03]], {
        n: 36, steps: 18, finish: 0.26, mat: M.SCALE, paint: pufPaint,
      });
      for (let i = 0; i < 42; i++) {
        const a = i * 2.39996, y = 1 - (i + 0.5) / 21, rr = Math.sqrt(Math.max(0, 1 - y * y));
        if (y < -0.92) continue;
        const nx = cos(a) * rr, nz = sin(a) * rr;
        if (nz > 0.52 && y > -0.34 && y < 0.62) continue;
        const bCol = y < -0.1 ? belly : (y > 0.25 ? dorsal : och);
        spike(s, 0x864c16, [nx * 0.41, y * 0.39, nz * 0.39], [nx, y, nz], 0.21, 0.042, { baseCol: bCol, tipCol: 0xdab874, finish: 0.65, mat: M.EYE, embed: 0.95 });
      }
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.172, 0.125, 0.335, 0.120, sd, { iris: 0x16889c, browCol: spot, skinCol: och, angry: 0.55 });
      // Bütünleşik şişkin dudak (oyuncak halka değil, yüze gömülü)
      s.sweep(0xb8462c, Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * tau; return [sin(a) * 0.082, -0.10 + cos(a) * 0.050, 0.418, 0.034, 0.028]; }), { n: 10, steps: 26, mat: M.SKIN, paint: makeGradPaint(belly, 0xb8462c, { start: 0.0, end: 0.4 }) });
      s.stud(0x3a0c12, 0, -0.10, 0.422, 0.058, 0.028, 0.020, { mat: M.SKIN });
      fan(s, 0xd87a1c, [[0, 0.05, -0.38], [0, -0.05, -0.40]], [[0, 0.32, -0.64], [0, 0.05, -0.75], [0, -0.22, -0.66]], { rib: spot, scallop: 0.32, baseCol: och });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.40, 0.45, 0.06], 'root', (s) =>
      fan(s, 0xd87a1c, [0, 0, 0], [[sd * 0.12, 0.11, -0.02], [sd * 0.23, 0.0, -0.06], [sd * 0.14, -0.11, -0.04]], { rib: spot, scallop: 0.36, baseCol: och }));
    R.info = { anim: 'float', h: 1.0 };
    return R;
  },

  // ── d: Hayalet Denizanası — derin orkide-mor Fresnel çan ve kontrollü camgöbeği çekirdek ──
  d: () => {
    const bellCol = 0xb02274, crownCol = 0x5c1258, rimCol = 0xd8469a, cyan = 0x24c6dc;
    const R = new Rig('hayaletdenizanasi', M.FIN);
    const bell = [[0, 0.88], [0.12, 1.0], [0.55, 0.86], [0.85, 0.50], [1, 0.03]];
    R.part('body', [0, 0.55, 0], 'root', (s) => {
      const jellyPaint = makeSkinPaint({
        dorsal: crownCol, dorsalMin: 0.22, dorsalMax: 0.48,
        belly: rimCol, bellyAxis: 'y', bellyMin: -0.02, bellyMax: 0.16,
        dark: 0x360836, seed: 44.1,
      });
      body(s, bellCol, -0.02, 0.51, 0.465, 0.465, bell, {
        n: 40, steps: 16, paint: jellyPaint,
        warp: (p, a, v) => {
          const rib = sin(a * 12) * 0.014 * sin(v * pi);
          const hem = v < 0.14 ? sin(a * 12) * 0.038 * (1 - v * 7) : 0;
          return [p[0] + sin(a) * rib, p[1] + hem, p[2] + cos(a) * rib, p[3]];
        },
      });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.135, 0.21, 0.375, 0.086, sd, { iris: 0x621456, browCol: crownCol, skinCol: bellCol, angry: -0.4 });
      s.sweep(0x521242, [[-0.07, 0.08, 0.415, 0.005], [0, 0.05, 0.442, 0.014], [0.07, 0.08, 0.415, 0.005]], { n: 8, steps: 12 });
    }, (s) => {
      s.stud(0xd43c92, 0, 0.21, 0, 0.19, 0.15, 0.19);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * tau; s.stud(cyan, cos(a) * 0.14, 0.14, sin(a) * 0.14, 0.046, 0.036, 0.046); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * tau; s.stud(0xdc449e, cos(a) * 0.44, 0.01, sin(a) * 0.44, 0.020, 0.018, 0.020); }
    }, true);
    R.part('arms', [0, 0.52, 0], 'root', (s) => {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * tau + 0.4;
        limb(s, 0xc83a8c, Array.from({ length: 7 }, (_, j) => { const t = j / 6; return [cos(a) * 0.08 + sin(t * 10 + i) * 0.055, -t * 0.52, sin(a) * 0.08 + cos(t * 10 + i) * 0.055, 0.052 * (1 - t) + 0.008, 0.022]; }), { n: 8, paint: makeGradPaint(bellCol, 0x5c1868, { start: 0.1, end: 0.9 }) });
      }
    }, null, true);
    const legs = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * tau, x = cos(a) * 0.365, z = sin(a) * 0.365, nm = 'tent' + i;
      legs.push(nm);
      R.part(nm, [x, 0.53, z], 'root', (s) =>
        limb(s, 0xb8247c, [[0, 0.02, 0, 0.028], [x * 0.15, -0.20, z * 0.15, 0.021], [-x * 0.10, -0.42, -z * 0.10, 0.016], [x * 0.10, -0.62, z * 0.10, 0.003]], { n: 7, paint: makeGradPaint(bellCol, cyan, { start: 0.25, end: 0.95 }) }),
      (s) => { s.stud(cyan, -x * 0.10, -0.42, -z * 0.10, 0.018, 0.018, 0.018); s.stud(rimCol, x * 0.10, -0.60, z * 0.10, 0.015, 0.015, 0.015); }, true);
    }
    R.info = { anim: 'jelly', h: 1.0, legs };
    return R;
  },

  // ── n: Buz Mürenası — derin buzul turkuazı gövde, deriden çıkan kristal buz dikenleri ──
  n: () => {
    const ice = 0x226a8e, dorsal = 0x10385c, belly = 0x7cb4cc, dark = 0x0d243c, crys = 0x42bce8, crysTip = 0x9ce2f8, mouth = 0x2c0e32;
    const R = new Rig('buzmurena', M.SCALE);
    R.part('body', [0, 0.30, 0.32], 'root', (s) => {
      const eelPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.06, dorsalMax: 0.18,
        belly, bellyAxis: 'y', bellyMin: -0.14, bellyMax: -0.02,
        spot: dark, spotFreq: 11.0, spotThresh: 0.60, spotStrength: 0.72,
        dark, seed: 81.2,
        sockets: [[-0.10, 0.10, 0.105, 0.08, 0.75], [0.10, 0.10, 0.105, 0.08, 0.75]],
      });
      limb(s, ice, [[0, 0, -0.14, 0.178, 0.178], [0, 0.03, 0.06, 0.168, 0.168], [0, 0.04, 0.20, 0.125, 0.115], [0, 0.03, 0.31, 0.072, 0.062]], { n: 28, steps: 20, finish: 0.42, mat: M.SCALE, paint: eelPaint });
      s.stud(mouth, 0, -0.02, 0.23, 0.072, 0.040, 0.072, { mat: M.SKIN });
      teeth(s, K.white, [-0.062, 0.0, 0.18], [-0.02, 0.0, 0.32], 5, 0.052, 0.013, -1, 0, mouth);
      teeth(s, K.white, [0.062, 0.0, 0.18], [0.02, 0.0, 0.32], 5, 0.052, 0.013, -1, 0, mouth);
      for (const sd of [-1, 1]) {
        brow(s, dark, sd * 0.10, 0.155, 0.095, sd, 0.115, 0.030, 1.05, M.SCALE, ice);
        gills(s, dark, sd * 0.16, 0.0, -0.06, sd, 3, 0.11, 0.045, belly);
      }
      for (let i = 0; i < 5; i++) spike(s, crys, [0, 0.155, 0.12 - i * 0.085], [0, 1, -0.4], 0.16 - i * 0.014, 0.034, { baseCol: dorsal, tipCol: crysTip, finish: 0.95, mat: M.ICE });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0x32e0f8, sd * 0.10, 0.102, 0.105, 0.034, 0.028, 0.022);
      s.stud(0x48d8f0, 0, 0.0, 0.22, 0.034, 0.018, 0.044);
    });
    R.part('jaw', [0, -0.06, 0.12], 'body', (s) => {
      jointLimb(s, ice, [[0, 0, -0.08, 0.125, 0.072], [0, -0.02, 0.185, 0.062, 0.032]], { mat: M.SCALE, baseCol: belly, flare: 1.1, embed: 0.04 });
      teeth(s, K.white, [-0.052, 0.022, 0.0], [-0.02, 0.0, 0.175], 4, 0.042, 0.011, 1, 0, mouth);
      teeth(s, K.white, [0.052, 0.022, 0.0], [0.02, 0.0, 0.175], 4, 0.042, 0.011, 1, 0, mouth);
    });
    const crest = (s, e) => { for (const t of [0.25, 0.78]) spike(s, crys, [e[0] * t, e[1] * t + 0.11, e[2] * t], [0, 1, -0.32], 0.145, 0.034, { baseCol: dorsal, tipCol: crysTip, finish: 0.95, mat: M.ICE }); };
    const segPaint = makeSkinPaint({ dorsal, dorsalMin: 0.04, dorsalMax: 0.14, belly, bellyAxis: 'y', bellyMin: -0.12, bellyMax: -0.02, spot: dark, spotFreq: 11.0, spotThresh: 0.62, seed: 83 });
    const tail = chain(R, 'tail', 'body', [0, 0, -0.14], [
      { l: 0.24, r: 0.155, col: ice, paint: segPaint, build: crest },
      { l: 0.24, r: 0.135, col: ice, paint: segPaint, build: crest },
      { l: 0.22, r: 0.105, col: ice, paint: segPaint, build: crest },
      { l: 0.20, r: 0.072, col: ice, paint: segPaint, build: (s, e) => fan(s, crys, [[0, 0.065, 0], [...e]], [[0, 0.18, 0], [0, 0.11, e[2]], [0, -0.07, e[2] - 0.05]], { scallop: 0.22, rib: dark, baseCol: ice }) },
    ], [0, -0.05, -1]);
    R.info = { anim: 'eel', h: 0.7, tail };
    return R;
  },

  // ── g: Buz Salyangozu — derin ametist-çivit mantolu, turuncu boynuzlu buz deniz tavşanı ──
  g: () => {
    const lil = 0x5c2ca8, lil2 = 0x864ed8, stripe = 0xd2a8f8, skirt = 0x361878, tipC = 0x2cc2e8, orange = 0xd85810;
    const R = new Rig('buzsalyangoz', M.SCALE);
    R.part('body', [0, 0.20, 0], 'root', (s) => {
      const slugPaint = makeSkinPaint({
        dorsal: lil, dorsalMin: 0.05, dorsalMax: 0.22,
        belly: skirt, bellyAxis: 'y', bellyMin: -0.10, bellyMax: 0.02,
        ridge: stripe, ridgeY: 0.19, ridgeXMax: 0.07,
        dark: 0x200c46, seed: 88.1,
        sockets: [[-0.132, 0.125, 0.36, 0.09, 0.65], [0.132, 0.125, 0.36, 0.09, 0.65]],
      });
      // Gövde ve dalgalı manto eteği tek sürekli heykel!
      fish(s, lil, -0.55, 0.42, 0.04, 0.31, 0.21, [[0, 0.12], [0.20, 0.74], [0.55, 1.0], [0.85, 0.90], [1, 0.52]], {
        n: 36, steps: 26, finish: 0.36, mat: M.SCALE, paint: slugPaint,
        warp: (p, a, v) => {
          // Alt kenarda dalgalanan doğal manto eteği genişlemesi
          const low = Math.max(0, -(p[1] - 0.02) / 0.22);
          const flare = low * low * 0.15 * sin(v * pi);
          const wave = low * sin(v * 24) * 0.018;
          return [p[0] + Math.sign(p[0]) * flare, p[1] + wave, p[2], p[3]];
        },
      });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.132, 0.125, 0.365, 0.064, sd, { iris: 0x1c1464, browCol: skirt, skinCol: lil, angry: 0.85 });
      s.sweep(0x280e3c, [[-0.085, -0.02, 0.41, 0.005], [0, -0.042, 0.44, 0.014], [0.085, -0.02, 0.41, 0.005]], { n: 8, steps: 12 });
      for (const sd of [-1, 1]) jointLimb(s, lil2, [[sd * 0.10, -0.06, 0.37, 0.032], [sd * 0.21, -0.10, 0.51, 0.010]], { mat: M.SCALE, baseCol: lil, embed: 0.04 });
    });
    R.part('head', [0, 0.35, 0.28], 'root', (s) => {
      for (const sd of [-1, 1]) {
        jointLimb(s, orange, [[sd * 0.06, -0.02, 0, 0.042], [sd * 0.105, 0.18, 0.06, 0.032], [sd * 0.125, 0.28, 0.085, 0.008]], {
          mat: M.SCALE, baseCol: lil, tipCol: 0xf0a028, flare: 1.3, embed: 0.05,
        });
      }
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'ceraL' : 'ceraR', [sd * 0.08, 0.34, -0.05], 'root', (s) => {
      const ceraPaint = makeGradPaint(lil, tipC, { start: 0.20, end: 0.92, midCol: lil2, darkRoot: 0.15 });
      for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) {
        const z = 0.24 - i * 0.09, x = sd * (0.03 + j * 0.105), len = 0.34 - Math.abs(i - 3) * 0.028 - j * 0.04;
        const d = [sd * (0.35 + j * 0.32), 1, -0.15];
        const l = Math.hypot(...d);
        const u = d.map((v) => v / l);
        limb(s, lil2, [
          [x - u[0] * 0.04, -u[1] * 0.04, z - u[2] * 0.04, 0.048],
          [x + u[0] * len * 0.45, u[1] * len * 0.45, z + u[2] * len * 0.45, 0.036],
          [x + u[0] * len * 0.80, u[1] * len * 0.80, z + u[2] * len * 0.80, 0.024],
          [x + u[0] * len, u[1] * len, z + u[2] * len, 0.004],
        ], { n: 10, steps: 10, finish: 0.72, mat: M.ICE, paint: ceraPaint });
      }
    }, (s) => {
      for (let i = 0; i < 7; i += 2) {
        const z = 0.24 - i * 0.09, len = 0.34 - Math.abs(i - 3) * 0.028;
        s.stud(0x36d4f4, sd * (0.03 + 0.32 * len * 0.90), len * 0.92, z - 0.14 * len * 0.90, 0.018, 0.024, 0.018);
      }
    });
    R.info = { anim: 'slug', h: 0.9 };
    return R;
  },

  // ── s: Kemik Balık — eski deniz parşömeni iskelet, oyuk zümrüt gözlü kafatası ──
  s: () => {
    const bone = 0xc6b48c, bone2 = 0x8e7c58, hole = 0x120c18, fin = 0x26544e, glow = 0x2ad868;
    const R = new Rig('kemikbalik', M.STONE);
    R.part('body', [0, 0.56, 0], 'root', (s) => {
      limb(s, bone, Array.from({ length: 10 }, (_, i) => [0, sin(i * 0.5) * 0.02, -0.56 + i * 0.072, 0.040]), { finish: 0.28, mat: M.STONE, paint: makeSkinPaint({ spot: bone2, spotFreq: 14, spotThresh: 0.5, seed: 91 }) });
      for (let i = 0; i < 9; i++) {
        const z = -0.52 + i * 0.075;
        s.stud(bone2, 0, sin(i * 0.5) * 0.02, z, 0.052, 0.050, 0.030, { mat: M.STONE });
        if (i % 2 === 0) spike(s, bone2, [0, 0.025, z], [0, 1, -0.32], 0.195 - i * 0.011, 0.022, { baseCol: bone, mat: M.STONE });
      }
      for (let i = 0; i < 6; i++) {
        const z = -0.28 + i * 0.075, rw = 0.215 - Math.abs(i - 2) * 0.02;
        s.line(bone, 0.020, Array.from({ length: 15 }, (_, j) => { const a = -2.55 + j * 5.1 / 14; return [rw * sin(a), -0.02 - (1 - cos(a)) * 0.125 + 0.01, z + 0.01 * cos(a)]; }), { mat: M.STONE });
      }
      fan(s, fin, [[0, 0.03, -0.44], [0, 0.03, -0.10]], [[0, 0.32, -0.52], [0, 0.27, -0.31], [0, 0.29, -0.14]], { scallop: 0.52, rib: bone2, baseCol: bone2 });
    }, (s) => {
      s.stud(glow, 0, -0.04, -0.10, 0.052, 0.062, 0.085);
    });
    R.part('head', [0, 0.02, 0.10], 'body', (s) => {
      const skPaint = makeSkinPaint({
        dorsal: bone2, dorsalMin: 0.10, dorsalMax: 0.24,
        spot: bone2, spotFreq: 12, spotThresh: 0.58, spotStrength: 0.55,
        dark: hole, seed: 92.3,
        sockets: [[-0.12, 0.082, 0.19, 0.10, 0.92], [0.12, 0.082, 0.19, 0.10, 0.92], [0, -0.01, 0.39, 0.05, 0.9]],
      });
      limb(s, bone, [[0, 0.02, -0.04, 0.205, 0.205], [0, 0.04, 0.14, 0.215, 0.185], [0, 0.02, 0.30, 0.145, 0.105], [0, -0.02, 0.41, 0.062, 0.052]], { n: 28, steps: 20, finish: 0.26, mat: M.STONE, paint: skPaint });
      for (const sd of [-1, 1]) {
        s.stud(hole, sd * 0.12, 0.082, 0.175, 0.082, 0.086, 0.050, { mat: M.STONE });
        brow(s, bone2, sd * 0.12, 0.145, 0.20, sd, 0.11, 0.024, 0.8, M.STONE, bone);
      }
      teeth(s, bone, [-0.115, -0.06, 0.28], [0.115, -0.06, 0.28], 7, 0.064, 0.015, -1, 0.12, bone2);
      spike(s, bone2, [0, 0.195, 0.05], [0, 1, -0.6], 0.195, 0.032, { baseCol: bone, mat: M.STONE });
    }, (s) => {
      for (const sd of [-1, 1]) { s.stud(glow, sd * 0.12, 0.082, 0.205, 0.034, 0.034, 0.020); s.stud(0x9cf8a8, sd * 0.12, 0.082, 0.216, 0.015, 0.015, 0.010); }
    });
    R.part('jaw', [0, -0.10, 0.12], 'head', (s) => {
      jointLimb(s, bone, [[0, 0, 0, 0.145, 0.054], [0, -0.02, 0.225, 0.084, 0.032]], { mat: M.STONE, baseCol: bone2, flare: 1.08, embed: 0.03 });
      teeth(s, bone, [-0.085, 0.022, 0.14], [0.085, 0.022, 0.14], 5, 0.054, 0.014, 1, 0.10, bone2);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.13, 0.50, 0.0], 'root', (s) => {
        jointLimb(s, bone, [[0, 0, 0, 0.042], [sd * 0.05, -0.25, 0.04, 0.034], [sd * 0.05, -0.46, 0.06, 0.028]], { mat: M.STONE, baseCol: bone2, flare: 1.28, embed: 0.04 });
        for (let k = 0; k < 3; k++) spike(s, bone, [sd * 0.05, -0.48, 0.06], [(k - 1) * 0.4, -0.15, 1], 0.13, 0.022, { baseCol: bone2, mat: M.STONE });
        fan(s, fin, [[0, 0, 0], [sd * 0.05, -0.25, 0.04]], [[sd * 0.11, -0.05, -0.13], [sd * 0.13, -0.28, -0.09]], { scallop: 0.42, baseCol: bone2 });
      });
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.19, 0.50, 0.08], 'root', (s) => {
        jointLimb(s, bone, [[0, 0, 0, 0.036], [sd * 0.12, -0.15, 0.06, 0.028], [sd * 0.14, -0.28, 0.10, 0.024]], { mat: M.STONE, baseCol: bone2, flare: 1.3, embed: 0.04 });
        for (let k = 0; k < 3; k++) spike(s, bone, [sd * 0.14, -0.29, 0.10], [sd * 0.2, -1, (k - 1) * 0.5], 0.082, 0.016, { baseCol: bone2, mat: M.STONE });
        if (sd > 0) {
          limb(s, bone, [[0.14, -0.32, -0.06, 0.032], [0.14, -0.32, 0.26, 0.032]], { mat: M.STONE });
          for (const z of [-0.07, 0.27]) for (const y of [-0.29, -0.35]) s.stud(bone, 0.14, y, z, 0.036, 0.036, 0.036, { mat: M.STONE });
        }
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0, -0.54], [{
      l: 0.12, r: 0.034, col: bone,
      build: (s, e) => fan(s, fin, e, [[0, e[1] + 0.24, e[2] - 0.13], [0, e[1] + 0.04, e[2] - 0.06], [0, e[1] - 0.20, e[2] - 0.13]], { scallop: 0.56, rib: bone2, baseCol: bone2 }),
    }]);
    R.info = { anim: 'biped', h: 1.05, tail };
    return R;
  },

  // ── h: Sis Yılanı — derin hayalet turkuaz-çivit deniz ejderi ──
  h: () => {
    const g1 = 0x2692ae, g2 = 0x1a6890, mane = 0x2a48b8;
    const R = new Rig('sisyilan', M.FIN);
    R.part('body', [0, 0.72, 0.15], 'root', (s) => {
      const spPaint = makeSkinPaint({ dorsal: mane, dorsalMin: 0.05, dorsalMax: 0.18, belly: 0x52c4dc, bellyAxis: 'y', bellyMin: -0.14, bellyMax: -0.02, dark: 0x0c203c, seed: 94 });
      limb(s, g1, [[0, 0, -0.14, 0.178, 0.168], [0, 0.02, 0.08, 0.185, 0.155], [0, 0.0, 0.24, 0.135, 0.105], [0, -0.03, 0.37, 0.082, 0.062]], { n: 24, steps: 20, paint: spPaint });
      mouthCavity(s, 0.095, -0.05, 0.36, { inside: 0x0d1c34, lip: g2, skin: g1, tooth: 0xd0eef8, n: 6, depth: 0.018, len: 0.042, lower: false });
      for (const sd of [-1, 1]) {
        jointLimb(s, g2, [[sd * 0.09, 0.11, 0.0, 0.034], [sd * 0.23, 0.29, -0.12, 0.022], [sd * 0.32, 0.36, -0.27, 0.004]], { baseCol: g1, tipCol: mane, embed: 0.04 });
        fan(s, mane, [[sd * 0.11, 0.10, 0.05], [sd * 0.13, 0.06, -0.12]], [[sd * 0.34, 0.22, 0.0], [sd * 0.42, 0.06, -0.14], [sd * 0.32, -0.06, -0.23]], { scallop: 0.42, baseCol: g1 });
        jointLimb(s, g2, [[sd * 0.09, -0.05, 0.29, 0.015], [sd * 0.23, -0.17, 0.37, 0.009], [sd * 0.32, -0.12, 0.46, 0.003]], { baseCol: g1, embed: 0.03 });
      }
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0x3ce4f8, sd * 0.105, 0.075, 0.18, 0.046, 0.056, 0.030);
      s.stud(0x3a98e8, 0, 0.02, 0.06, 0.062, 0.062, 0.10);
    }, true);
    const segs = [0.155, 0.145, 0.132, 0.112, 0.092, 0.072].map((r, i) => ({
      l: 0.20, r, col: i % 2 ? g1 : g2, ghost: true,
      build: (s, e) => fan(s, mane, [[0, r * 0.72, 0], [e[0], e[1] + r * 0.65, e[2]]], [[0, r + 0.14, 0], [e[0], e[1] + r + 0.10, e[2]]], { scallop: 0.5, baseCol: g1 }),
      glow: i % 2 === 0 ? (s) => s.stud(0x36c4ec, 0, 0, -0.08, r * 0.40, r * 0.40, 0.06) : null,
    }));
    const tail = chain(R, 'tail', 'body', [0, -0.05, -0.10], segs, [0, -0.7, -0.6], { droop: -0.35 });
    for (const nm of tail) R.bones[nm].traverse((m) => { if (m.isMesh && m.name.endsWith('_m')) { m.material = R.bones.body.children[0].material; m.castShadow = false; } });
    R.info = { anim: 'serpent', h: 1.1, tail };
    return R;
  },

  // ── l: Fener Balığı — derin abisal çivit tek parça zırhlı gövde ve sıcak kehribar fener ──
  l: () => {
    const navy = 0x162248, navy2 = 0x2c4076, dark = 0x0a1026;
    const R = new Rig('fenerbalik', M.SCALE);
    R.part('body', [0, 0.50, 0], 'root', (s) => {
      const angPaint = makeSkinPaint({
        dorsal: dark, dorsalMin: 0.10, dorsalMax: 0.42,
        spot: navy2, spotFreq: 9.0, spotThresh: 0.54, spotStrength: 0.72,
        dark: 0x080c1c, seed: 91.4,
        sockets: [[-0.175, 0.205, 0.33, 0.13, 0.75], [0.175, 0.205, 0.33, 0.13, 0.75], [0, -0.14, 0.38, 0.32, 0.85]],
      });
      body(s, navy, -0.45, 0.90, 0.465, 0.445, [[0, 0.03], [0.10, 0.62], [0.30, 0.95], [0.55, 1.0], [0.80, 0.88], [0.95, 0.48], [1, 0.03]], {
        n: 36, steps: 18, finish: 0.32, mat: M.SCALE, paint: angPaint,
        warp: (p) => {
          // Derin deniz pütürlü kabartma + ağız oyuğu çöküntüsü doğrudan gövdede!
          const bump = (orgNoise(p[0], p[1], p[2], 12.0, 91) - 0.5) * 0.024;
          const maw = p[2] > 0.22 && p[1] < 0.04 && p[1] > -0.30 && Math.abs(p[0]) < 0.32 ? -0.07 * Math.cos(p[0] / 0.32 * pi * 0.5) : 0;
          return [p[0] + Math.sign(p[0]) * bump, p[1] + bump * 0.6, p[2] + maw, p[3]];
        },
      });
      s.stud(0x520c1c, 0, -0.14, 0.28, 0.30, 0.15, 0.12, { mat: M.SKIN });
      for (let i = -5; i <= 5; i++) {
        spike(s, 0xe4dcc6, [i * 0.052, 0.0 - Math.abs(i) * 0.008, 0.39 - Math.abs(i) * 0.012], [i * 0.08, -1, 0.36], 0.11 - Math.abs(i) * 0.005, 0.017, { bend: -0.08, finish: 0.95, mat: M.EYE, baseCol: 0x520c1c });
        spike(s, 0xe4dcc6, [i * 0.052, -0.27 + Math.abs(i) * 0.006, 0.37 - Math.abs(i) * 0.012], [i * 0.08, 1, 0.46], 0.13 - Math.abs(i) * 0.006, 0.018, { bend: 0.08, finish: 0.95, mat: M.EYE, baseCol: 0x520c1c });
      }
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.175, 0.205, 0.335, 0.080, sd, { iris: 0xe6a018, browCol: dark, skinCol: navy, angry: 1.15 });
        gills(s, dark, sd * 0.44, 0.02, -0.05, sd, 3, 0.15, 0.05, navy2);
      }
      jointLimb(s, dark, [[0, 0.40, -0.05, 0.040], [0, 0.67, 0.05, 0.027], [0, 0.69, 0.31, 0.020], [0, 0.57, 0.45, 0.015]], { mat: M.STONE, baseCol: navy, flare: 1.4, embed: 0.06 });
      fan(s, navy2, [[0, 0.38, -0.10], [0, 0.28, -0.35]], [[0, 0.58, -0.20], [0, 0.50, -0.44]], { scallop: 0.32, rib: dark, baseCol: navy });
      fan(s, navy2, [[0, 0.06, -0.40], [0, -0.10, -0.40]], [[0, 0.28, -0.72], [0, 0.0, -0.68], [0, -0.24, -0.70]], { rib: dark, scallop: 0.38, baseCol: navy });
    }, (s) => {
      s.stud(0xf0b228, 0, 0.53, 0.475, 0.076, 0.076, 0.076);
      s.stud(0x38d0ec, 0, 0.53, 0.475, 0.036, 0.036, 0.036);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * tau;
        s.line(0x32c8e8, 0.008, [[0, 0.47, 0.475], [cos(a) * 0.058, 0.40, 0.475 + sin(a) * 0.058]]);
      }
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) s.stud(0x28c4ec, sd * 0.44, -0.05 + sin(i) * 0.06, 0.14 - i * 0.12, 0.014, 0.014, 0.014);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.40, 0.42, 0.05], 'root', (s) =>
      fan(s, navy2, [0, 0, 0], [[sd * 0.14, 0.11, -0.02], [sd * 0.27, 0.0, -0.06], [sd * 0.16, -0.13, -0.05]], { rib: dark, scallop: 0.36, baseCol: navy }));
    R.info = { anim: 'float', h: 0.95 };
    return R;
  },

  // ── j: Diken Yavrusu — derin deniz yeşimi gövde, sıcak kum-altın karınlı yavru ejder ──
  j: () => {
    const tl = 0x166c5c, tl2 = 0x2ca488, dorsal = 0x0a3c34, belly = 0xd2ac56, sp = 0xdc5812, dark = 0x0a2824;
    const R = new Rig('dikenyavru', M.SCALE);
    R.part('body', [0, 0.18, 0], 'root', (s) => {
      const babyPaint = makeSkinPaint({
        dorsal, dorsalMin: -0.02, dorsalMax: 0.20,
        belly, bellyAxis: 'z', bellyMin: 0.06, bellyMax: 0.18, bellyXMax: 0.16,
        spot: tl2, spotFreq: 12.0, spotThresh: 0.62, spotStrength: 0.52,
        dark, seed: 96.2,
      });
      body(s, tl, -0.02, 0.32, 0.225, 0.205, [[0, 0.68], [0.30, 1.0], [0.70, 0.92], [1, 0.58]], {
        n: 30, steps: 14, finish: 0.26, mat: M.SCALE, paint: babyPaint,
        warp: (p, a, v) => {
          const front = Math.max(0, cos(a));
          const rib = front > 0.5 && v > 0.15 && v < 0.85 ? sin(v * pi * 6) * 0.008 * front : 0;
          return [p[0], p[1], p[2] + rib, p[3]];
        },
      });
      for (let i = 0; i < 4; i++) spike(s, sp, [0, 0.09 + i * 0.072, -0.175 + i * 0.01], [0, 0.6, -1], 0.092, 0.026, { baseCol: dorsal, tipCol: 0xf09c24, mat: M.STONE });
    });
    R.part('head', [0, 0.27, 0.04], 'body', (s) => {
      const hPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.15, dorsalMax: 0.30,
        spot: tl2, spotFreq: 13.0, spotThresh: 0.64, spotStrength: 0.45,
        dark, seed: 97.1,
        sockets: [[-0.082, 0.192, 0.145, 0.09, 0.65], [0.082, 0.192, 0.145, 0.09, 0.65]],
      });
      body(s, tl, -0.05, 0.35, 0.205, 0.195, [[0, 0.56], [0.22, 0.92], [0.55, 1.0], [0.80, 0.88], [1, 0.10]], { n: 30, steps: 14, finish: 0.26, mat: M.SCALE, paint: hPaint });
      jointLimb(s, tl, [[0, 0.10, 0.08, 0.135, 0.084], [0, 0.08, 0.245, 0.094, 0.062]], { mat: M.SCALE, baseCol: tl, tipCol: tl2, flare: 1.15, embed: 0.04 });
      mouthCavity(s, 0.08, 0.05, 0.285, { inside: 0x2c0a10, lip: tl2, skin: tl, tooth: K.white, n: 4, depth: 0.015, len: 0.032, lower: false });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.082, 0.192, 0.148, 0.072, sd, { iris: 0xe69c18, browCol: dark, skinCol: tl, angry: 0.32 });
        s.stud(dark, sd * 0.03, 0.12, 0.305, 0.010, 0.008, 0.008, { mat: M.SKIN });
      }
      for (let i = 0; i < 3; i++) spike(s, sp, [0, 0.275 - i * 0.05, -0.02 - i * 0.072], [0, 1, -0.5], 0.092, 0.026, { baseCol: dorsal, tipCol: 0xf09c24, mat: M.STONE });
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.18, 0.22, 0.06], 'body', (s) => {
        jointLimb(s, tl, [[0, 0, 0, 0.046], [sd * 0.06, -0.08, 0.05, 0.034]], { mat: M.SCALE, baseCol: dorsal, flare: 1.3, embed: 0.04 });
        claws(s, K.white, [sd * 0.06, -0.10, 0.07], [0, -0.4, 1], 3, 0.040, 0.011, 0.02, tl2);
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.10, 0.18, 0], 'root', (s) => {
        jointLimb(s, tl, [[0, 0, 0, 0.074], [0, -0.10, 0.02, 0.062], [0, -0.15, 0.05, 0.054], [0, -0.16, 0.10, 0.048, 0.026]], { mat: M.SCALE, baseCol: dorsal, tipCol: tl2, flare: 1.25, embed: 0.04 });
        claws(s, K.white, [0, -0.16, 0.14], [0, 0, 1], 3, 0.034, 0.011, 0.03, tl2);
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0.04, -0.16], [
      { l: 0.12, r: 0.074, col: tl },
      { l: 0.12, r: 0.048, col: tl, build: (s, e) => spike(s, sp, e, [0, 0.3, -1], 0.092, 0.032, { baseCol: dorsal, tipCol: 0xf09c24, mat: M.STONE }) },
    ], [0, -0.4, -1]);
    R.info = { anim: 'biped', h: 0.65, tail };
    return R;
  },

  // ── e: Harpi Yavrusu — fırtına arduvaz-çivit tüylü, tek parça gövdeli harpi civcivi ──
  e: () => {
    const fluff = 0x465682, dorsal = 0x222c4c, chest = 0x8e9cb8, beak = 0xdc8210, dark = 0x181e36;
    const R = new Rig('harpiyavru', M.CLOTH);
    R.part('body', [0, 0.30, 0], 'root', (s) => {
      const chickPaint = makeSkinPaint({
        dorsal, dorsalMin: -0.02, dorsalMax: 0.24,
        belly: chest, bellyAxis: 'z', bellyMin: 0.06, bellyMax: 0.22, bellyXMax: 0.20,
        spot: 0x303c62, spotFreq: 13.0, spotThresh: 0.56, spotStrength: 0.55,
        dark, seed: 101.3,
        sockets: [[-0.102, 0.102, 0.195, 0.09, 0.65], [0.102, 0.102, 0.195, 0.09, 0.65]],
      });
      body(s, fluff, -0.26, 0.53, 0.275, 0.255, [[0, 0.04], [0.15, 0.72], [0.45, 1.0], [0.78, 0.88], [1, 0.08]], {
        n: 30, steps: 16, mat: M.CLOTH, paint: chickPaint,
        warp: (p, a, v) => {
          const tu = sin(a * 10 + v * 12) * 0.010 * sin(v * pi);
          return [p[0] + sin(a) * tu, p[1], p[2] + cos(a) * tu, p[3]];
        },
      });
      jointLimb(s, beak, [[0, 0.04, 0.19, 0.074, 0.054], [0, 0.0, 0.335, 0.036, 0.026], [0, -0.052, 0.38, 0.006, 0.006]], { finish: 0.8, mat: M.EYE, baseCol: fluff, tipCol: 0x9c4a08, flare: 1.15, embed: 0.04 });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.102, 0.102, 0.195, 0.066, sd, { iris: 0xdc281c, browCol: dark, skinCol: fluff, angry: 0.85 });
      for (let i = 0; i < 3; i++) spike(s, 0x2252e4, [(i - 1) * 0.052, 0.21, 0.0], [(i - 1) * 0.5, 1, -0.4], 0.135, 0.024, { baseCol: dorsal, tipCol: 0x48a8f4, mat: M.FIN });
      // Eskitilmiş sıcak tonlu zikzak yumurta kabuğu kaskı
      s.grid(0xcabca6, 20, 4, (u, v) => { const a = u * tau, b = v * 0.52; return [sin(a) * 0.205 * sin(b + 0.58), 0.16 + cos(b + 0.58) * 0.125 + (v === 1 ? sin(a * 7) * 0.026 : 0), cos(a) * 0.195 * sin(b + 0.58) - 0.04]; }, true, false, 0.45, 0.25, M.STONE);
    }, (s) => {
      for (let i = 0; i < 3; i++) s.stud(0x3cb4f4, (i - 1) * 0.095, 0.34, -0.04, 0.015, 0.018, 0.015);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.22, 0.32, -0.02], 'root', (s) => fan(s, chest, [0, 0, 0], [[sd * 0.18, 0.11, 0.02], [sd * 0.29, 0.0, -0.06], [sd * 0.16, -0.11, -0.08]], { rib: dorsal, scallop: 0.42, baseCol: fluff }));
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.08, 0.09, 0], 'root', (s) => {
        jointLimb(s, beak, [[0, 0, 0, 0.028], [0, -0.08, 0.02, 0.020]], { mat: M.EYE, baseCol: fluff, flare: 1.25, embed: 0.03 });
        claws(s, beak, [0, -0.08, 0.03], [0, -0.2, 1], 3, 0.044, 0.011, 0.025, beak);
      });
    }
    R.info = { anim: 'bird', h: 0.6 };
    return R;
  },

  // ── o: Patlak — koyu dövme demir/bakır perçinli deniz mayını bombası ──
  o: () => {
    const iron = 0x282c38, iron2 = 0x484e60, copper = 0xa06028, dark = 0x12141c;
    const R = new Rig('patlak', M.METAL);
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      const minePaint = makeSkinPaint({
        dorsal: 0x1a1d26, dorsalMin: -0.2, dorsalMax: 0.3,
        spot: 0x523424, spotFreq: 10.5, spotThresh: 0.66, spotStrength: 0.45,
        dark, seed: 105.2,
        sockets: [[-0.112, 0.062, 0.25, 0.10, 0.8], [0.112, 0.062, 0.25, 0.10, 0.8]],
      });
      body(s, iron, -0.315, 0.63, 0.325, 0.315, [[0, 0.04], [0.12, 0.64], [0.35, 0.96], [0.55, 1.0], [0.80, 0.86], [0.95, 0.48], [1, 0.04]], { n: 32, steps: 16, finish: 0.85, mat: M.METAL, paint: minePaint });
      ironBand(s, iron2, copper, 0, 0.325, 0.028, 16);
      for (let i = 0; i < 24; i++) {
        const a = i * 2.39996, y = 1 - (i + 0.5) / 12, rr = Math.sqrt(Math.max(0, 1 - y * y));
        const nx = cos(a) * rr, nz = sin(a) * rr;
        if (nz > 0.5 && y > -0.4 && y < 0.5) continue;
        spike(s, iron2, [nx * 0.295, y * 0.295, nz * 0.295], [nx, y, nz], 0.11, 0.036, { baseCol: iron, tipCol: copper, finish: 0.9, mat: M.METAL, embed: 0.85 });
      }
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.112, 0.062, 0.245, 0.076, sd, { iris: 0xdc2214, browCol: dark, skinCol: iron2, angry: 1.35 });
      grin(s, 0.115, -0.08, 0.285, { col: dark, lip: iron2, skin: iron, n: 5, len: 0.038 });
      body(s, copper, 0.255, 0.10, 0.082, 0.082, [[0, 1.15], [0.75, 1.0], [1, 0.88]], { steps: 4, finish: 0.95, mat: M.METAL });
      jointLimb(s, 0x9c7644, [[0, 0.34, 0, 0.022], [0.03, 0.41, 0.02, 0.017], [0.05, 0.45, 0.0, 0.014]], { mat: M.CLOTH, embed: 0.03 });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xe42a16, sd * 0.11, 0.06, 0.305, 0.020, 0.020, 0.010);
    });
    R.part('fuse', [0.05, 0.85, 0.0], 'root', null, (s) => {
      s.stud(0xf2b428, 0, 0, 0, 0.044, 0.044, 0.044);
      s.stud(0xe4580c, 0, 0, 0, 0.076, 0.076, 0.076);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.13, 0.13, 0], 'root', (s) => {
      jointLimb(s, dark, [[0, 0, 0, 0.046], [0, -0.09, 0.02, 0.038], [0, -0.11, 0.06, 0.056, 0.032]], { mat: M.METAL, baseCol: iron, tipCol: iron2, flare: 1.3, embed: 0.04 });
    });
    R.info = { anim: 'biped', h: 0.75 };
    return R;
  },

  // ── u: Mor Çamurcuk — derin imparatorluk moru deniz hıyarı (kabartmalı tek parça deri!) ──
  u: () => {
    const pur = 0x521894, pur2 = 0x8636d4, dorsal = 0x2c0a58, spot = 0xd248e8, dark = 0x1e083c;
    const R = new Rig('morcamur', M.SCALE);
    R.part('body', [0, 0.20, 0], 'root', (s) => {
      const UP = [[0, 0.76], [0.25, 1.0], [0.60, 0.96], [0.85, 0.78], [1, 0.28]];
      const cPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.25, dorsalMax: 0.48,
        spot: pur2, spotFreq: 11.5, spotThresh: 0.56, spotStrength: 0.78,
        dark, seed: 111.3,
        sockets: [[-0.102, 0.345, 0.225, 0.10, 0.65], [0.102, 0.345, 0.225, 0.10, 0.65]],
      });
      body(s, pur, -0.02, 0.50, 0.305, 0.275, UP, {
        n: 36, steps: 18, finish: 0.40, mat: M.SCALE, paint: cPaint,
        warp: (p, a, v) => {
          // Deniz hıyarı papil kabartmaları ve yatay boğumlar doğrudan tek yüzeyde!
          const rib = sin(v * 16) * 0.014;
          const bump = Math.max(0, orgNoise(p[0], p[1], p[2], 14.0, 111) - 0.56) * 0.08 * sin(v * pi);
          return [p[0] + sin(a) * (rib + bump), p[1], p[2] + cos(a) * (rib + bump), p[3]];
        },
      });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.102, 0.345, 0.225, 0.072, sd, { iris: 0xe6a818, browCol: dark, skinCol: pur, angry: 1.05 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau;
        jointLimb(s, pur2, [[cos(a) * 0.05, 0.44, sin(a) * 0.05, 0.036], [cos(a) * 0.145, 0.57, sin(a) * 0.145, 0.022], [cos(a) * 0.18, 0.53, sin(a) * 0.18, 0.008]], { mat: M.SCALE, baseCol: dorsal, tipCol: spot, flare: 1.35, embed: 0.04 });
      }
      s.sweep(dark, [[-0.082, 0.20, 0.255, 0.005], [0, 0.17, 0.282, 0.015], [0.082, 0.20, 0.255, 0.005]], { n: 8, steps: 12 });
    }, (s) => {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * tau; s.stud(spot, cos(a) * 0.18, 0.53, sin(a) * 0.18, 0.018, 0.018, 0.018); }
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.12, 0.20, 0.02], 'root', (s) => {
      jointLimb(s, pur, [[0, 0, 0, 0.084], [0, -0.10, 0.02, 0.068], [0, -0.17, 0.05, 0.056], [0, -0.19, 0.09, 0.048, 0.028]], { mat: M.SCALE, baseCol: dorsal, tipCol: pur2, flare: 1.3, embed: 0.05 });
    });
    R.info = { anim: 'biped', h: 0.7 };
    return R;
  },

  // ── f: Alev Topu — doygun volkanik kızıl-turuncu-altın akışkan alev gövdesi (beyaz patlamasız!) ──
  f: () => {
    const R = new Rig('alevtopu', M.EYE);
    R.part('body', [0, 0.32, 0], 'root', null, (s) => {
      const fPaint = makeGradPaint(0xc41e06, 0xf2b41c, { start: 0.10, end: 0.88, midCol: 0xe85a08 });
      body(s, 0xdc3e08, -0.26, 0.62, 0.275, 0.275, [[0, 0.04], [0.16, 0.78], [0.40, 1.0], [0.68, 0.82], [0.88, 0.40], [1, 0.03]], {
        n: 28, steps: 16, paint: fPaint,
        warp: (p, a, v) => {
          const lick = v > 0.3 ? sin(a * 5 + v * 6) * 0.032 * (v - 0.3) : 0;
          return [p[0] + sin(a) * lick, p[1], p[2] + cos(a) * lick, p[3]];
        },
      });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * tau;
        spike(s, 0xe8640c, [cos(a) * 0.14, 0.08, sin(a) * 0.14], [cos(a) * 0.42, 1, sin(a) * 0.42], 0.32 - (i % 3) * 0.05, 0.095, { bend: 0.10, baseCol: 0xc41e06, tipCol: 0xf4c428, embed: 0.9 });
      }
      for (const sd of [-1, 1]) { s.stud(0xf4e4a8, sd * 0.085, 0.05, 0.235, 0.054, 0.064, 0.028); s.stud(K.ink, sd * 0.075, 0.04, 0.258, 0.028, 0.036, 0.015); }
      s.stud(0x520c04, 0, -0.075, 0.25, 0.062, 0.032, 0.020);
    });
    R.info = { anim: 'flame', h: 0.65 };
    return R;
  },

  // ── X: Batık Fener — küflü bronz-pas patinalı tek parça fener gövdesi, derin zümrüt hayalet ateşi ──
  X: () => {
    const bronze = 0x24382c, bronze2 = 0x4c6244, rust = 0x6c3618, glowC = 0x48d838;
    const R = new Rig('batikfener', M.METAL);
    R.part('body', [0, 0.65, 0], 'root', (s) => {
      const FP = [[0, 0.36], [0.12, 0.82], [0.40, 1.0], [0.70, 0.92], [0.90, 0.56], [1, 0.05]];
      const patPaint = makeSkinPaint({
        dorsal: 0x16241c, dorsalMin: 0.05, dorsalMax: 0.45,
        spot: rust, spotFreq: 8.0, spotThresh: 0.58, spotStrength: 0.72,
        stripe: 0x1e4a22, stripeAxis: 'y', stripeFreq: 16.0, stripeStrength: 0.45,
        dark: 0x101812, seed: 121.3,
      });
      body(s, bronze, -0.55, 1.05, 0.585, 0.555, FP, { n: 36, steps: 16, finish: 0.72, mat: M.METAL, paint: patPaint });
      ironBand(s, bronze2, K.brass, -0.42, 0.49, 0.032, 12);
      ironBand(s, bronze2, K.brass, 0.36, 0.44, 0.032, 12);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau + 0.2;
        s.line(bronze2, 0.032, Array.from({ length: 8 }, (_, j) => onBody(-0.55, 1.05, 0.60, 0.57, FP, a, 0.05 + j * 0.13, 1.0)), { finish: 0.88, mat: M.METAL });
      }
      barnacles(s, 12, (u, v) => onBody(-0.55, 1.05, 0.575, 0.545, FP, u * tau, 0.15 + v * 0.68, 1.0), 0.048, { seed: 125 });
      teeth(s, 0xbcb08e, [-0.37, -0.12, 0.49], [0.37, -0.12, 0.49], 9, 0.17, 0.034, -1, 0.25, rust);
      teeth(s, 0xbcb08e, [-0.31, -0.39, 0.45], [0.31, -0.39, 0.45], 7, 0.15, 0.030, 1, 0.22, rust);
      for (const sd of [-1, 1]) {
        brow(s, rust, sd * 0.22, 0.30, 0.46, sd, 0.19, 0.052, 1.25, M.METAL, bronze);
        fan(s, bronze2, [sd * 0.49, 0.0, -0.10], [[sd * 0.78, 0.32, -0.20], [sd * 0.94, 0.0, -0.32], [sd * 0.78, -0.32, -0.20]], { scallop: 0.52, rib: rust, baseCol: bronze });
      }
      jointLimb(s, bronze2, [[0, 0.46, -0.10, 0.056], [0, 0.87, 0.0, 0.044], [0, 0.97, 0.31, 0.032], [0, 0.83, 0.49, 0.028]], { finish: 0.8, mat: M.METAL, baseCol: bronze, flare: 1.35, embed: 0.06 });
      body(s, bronze2, 0.62, 0.13, 0.13, 0.13, [[0, 0.6], [0.5, 1], [1, 0.3]], { z: 0.50, steps: 4, finish: 0.9, mat: M.METAL });
    }, (s) => {
      s.stud(glowC, 0, -0.25, 0.41, 0.35, 0.14, 0.10);
      for (const sd of [-1, 1]) { s.stud(glowC, sd * 0.22, 0.185, 0.47, 0.125, 0.094, 0.058); s.stud(0x102008, sd * 0.20, 0.175, 0.51, 0.050, 0.060, 0.028); }
      s.stud(0x9ce838, 0, 0.70, 0.50, 0.10, 0.10, 0.10);
    });
    R.part('armL', [-0.52, 0.65, 0], 'root', (s) => fan(s, 0x366e46, [0, 0, 0], [[-0.27, 0.16, -0.05], [-0.38, -0.10, -0.11], [-0.16, -0.32, -0.05]], { scallop: 0.52, baseCol: bronze }), null, true);
    R.part('armR', [0.52, 0.65, 0], 'root', (s) => fan(s, 0x366e46, [0, 0, 0], [[0.27, 0.16, -0.05], [0.38, -0.10, -0.11], [0.16, -0.32, -0.05]], { scallop: 0.52, baseCol: bronze }), null, true);
    R.info = { anim: 'ghost', h: 1.4 };
    return R;
  },

  // ── q: Ruh Balığı — derin hayalet zümrüt gövdeli spektral balık ──
  q: () => {
    const R = new Rig('ruhbalik', M.FIN);
    R.part('body', [0, 0.28, 0], 'root', (s) => {
      const wPaint = makeSkinPaint({ dorsal: 0x105c4a, dorsalMin: 0.04, dorsalMax: 0.18, belly: 0x3cd4a4, bellyAxis: 'y', bellyMin: -0.14, bellyMax: 0.0, dark: 0x0a3026, seed: 129 });
      fish(s, 0x1e9c78, -0.25, 0.25, 0, 0.175, 0.205, [[0, 0.20], [0.40, 0.96], [0.80, 1.0], [1, 0.50]], { paint: wPaint });
      fan(s, 0x26b48c, [[0, 0.04, -0.21], [0, -0.04, -0.21]], [[0, 0.24, -0.44], [0, 0.0, -0.36], [0, -0.22, -0.46]], { scallop: 0.52, baseCol: 0x16745a });
      fan(s, 0x26b48c, [[0, 0.15, 0.05], [0, 0.14, -0.12]], [[0, 0.32, 0.0], [0, 0.28, -0.17]], { scallop: 0.42, baseCol: 0x16745a });
    }, (s) => {
      s.stud(0x48e0b0, 0, 0.02, 0.0, 0.085, 0.095, 0.105);
      for (const sd of [-1, 1]) s.stud(0x0d3c2a, sd * 0.072, 0.052, 0.185, 0.044, 0.054, 0.028);
      s.stud(0x0d3c2a, 0, -0.07, 0.225, 0.040, 0.024, 0.020);
    }, true);
    R.info = { anim: 'wisp', h: 0.55 };
    return R;
  },

  // ── z: Altın Denizatı — tek parça zırh boğumlu 24 ayar kraliyet denizat ──
  z: () => {
    const gold = 0xc88a14, gold2 = 0xeab838, dark = 0x5c3608;
    const R = new Rig('altindenizati', M.METAL);
    R.part('body', [0, 0.10, 0], 'root', (s) => {
      const seaPaint = makeSkinPaint({
        dorsal: dark, dorsalMin: -0.05, dorsalMax: 0.12,
        belly: gold2, bellyAxis: 'z', bellyMin: 0.02, bellyMax: 0.14, bellyXMax: 0.14,
        stripe: dark, stripeAxis: 'y', stripeFreq: 48.0, stripeStrength: 0.48,
        dark, seed: 135,
      });
      // Kuyruktan göğse, boyna ve başa tek kesintisiz kıvrım heykeli!
      limb(s, gold, [
        [0, 0.175, 0.125, 0.020],
        [0, 0.08, 0.125, 0.038],
        [0, 0.06, 0.02, 0.054],
        [0, 0.18, -0.06, 0.076],
        [0, 0.35, -0.02, 0.122],
        [0, 0.55, 0.04, 0.155],
        [0, 0.72, 0.02, 0.132],
        [0, 0.86, -0.04, 0.108],
        [0, 0.94, -0.02, 0.095],
      ], {
        n: 24, steps: 42, finish: 0.96, mat: M.METAL, paint: seaPaint,
        warp: (p, a, v) => {
          const ring = sin(v * pi * 26) * 0.008;
          return [p[0] * (1 + ring * 5), p[1], p[2] + cos(a) * ring, p[3]];
        },
      });
      jointLimb(s, gold, [[0, 0.88, -0.01, 0.086], [0, 0.88, 0.165, 0.038], [0, 0.86, 0.29, 0.034]], { finish: 0.96, mat: M.METAL, baseCol: gold, tipCol: gold2, flare: 1.15, embed: 0.04 });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.062, 0.925, 0.052, 0.046, sd, { iris: 0x1668d8, browCol: dark, skinCol: gold });
      for (let i = 0; i < 5; i++) spike(s, gold2, [(i - 2) * 0.030, 0.97, -0.05], [(i - 2) * 0.3, 1, -0.2], 0.092, 0.017, { baseCol: gold, finish: 1, mat: M.METAL });
      fan(s, gold2, [[0, 0.45, -0.10], [0, 0.65, -0.10]], [[0, 0.42, -0.30], [0, 0.60, -0.33], [0, 0.74, -0.22]], { rib: dark, scallop: 0.42, baseCol: gold });
    }, (s) => {
      s.stud(0xd81834, 0, 1.03, -0.02, 0.020, 0.020, 0.020);
      s.stud(0xecc034, 0, 0.60, -0.24, 0.020, 0.020, 0.020);
    });
    R.part('bubble', [0, 0.55, 0.32], 'root', (s) => s.stud(0x70bcd8, 0, 0, 0, 0.22, 0.22, 0.22, { n: 22, m: 14, finish: 1, mat: M.EYE }), null, true);
    R.info = { anim: 'seahorse', h: 1.0 };
    return R;
  },
};

const cache = {};
export function enemyTemplate(k) {
  if (!cache[k]) cache[k] = MODELS[k]();
  return cache[k];
}
export const ENEMY_KEYS = Object.keys(MODELS);
