// Deniz canavarları (Ultra PBR detaylı 3B modeller): hepsi kodla heykeltraşlık yöntemiyle kuruldu.
// +Z'ye (kameraya) bakar, taban y=0. Her yüzey gerçek PBR doku türü (pul, taş, metal, buz, zar, kornea)
// ve HDR biyolüminesans parıltı katmanı taşır.
import {
  Rig, K, M, body, limb, sin, cos, pi, tau,
  fan, spike, teeth, dots, barnacles, plate, coralBranch, ironBand,
  onBody, gills, brow, chain, claws, monsterEye, lerp,
} from './deniz.js';
import { eye } from './kit.js';

// Yatay (z boyunca) pürüzsüz organik gövde: prof [[t, k]] t=0 arka, 1 ön
export function fish(s, col, z0, z1, y, rw, rh, prof, { x = 0, steps = 20, n = 28, finish = 0.2, mat = null, dy } = {}) {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    let k = prof[prof.length - 1][1];
    for (let j = 1; j < prof.length; j++) if (t <= prof[j][0]) {
      const [a, wa] = prof[j - 1], [b, wb] = prof[j], u = (t - a) / (b - a || 1);
      k = wa + (wb - wa) * (u * u * (3 - 2 * u)); break;
    }
    k = Math.max(0.004, k);
    pts.push([x, y + (dy ? dy(t) : 0), lerp(z0, z1, t), rw * k, rh * k]);
  }
  limb(s, col, pts, { n, steps, finish, mat });
}

// Sırıtan ağız: etli dudak çerçevesi, karanlık ağız boşluğu + parlak kavisli üst ve alt diş sırası
export function grin(s, w, y, z, { col = 0x3a1018, lip = 0, tooth = K.white, n = 7, depth = 0.032, len = 0.055, lower = true } = {}) {
  const curvePts = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10 - 0.5;
    return [t * w * 2, y + (1 - cos(t * pi)) * depth * 0.65 - depth, z - Math.abs(t) * w * 0.48];
  });
  s.line(col, 0.032, curvePts, { n: 9, mat: M.SKIN });
  if (lip) s.line(lip, 0.018, curvePts.map(([a, b, c]) => [a, b + 0.022, c + 0.014]), { n: 8, mat: M.SCALE });
  teeth(s, tooth, [-w * 0.76, y - depth * 0.5, z - w * 0.08], [w * 0.76, y - depth * 0.5, z - w * 0.08], n, len, 0.021, -1, w * 0.3);
  if (lower) teeth(s, tooth, [-w * 0.56, y - depth * 1.4, z - w * 0.07], [w * 0.56, y - depth * 1.4, z - w * 0.07], Math.max(3, n - 2), len * 0.76, 0.018, 1, w * 0.22);
}

const MODELS = {
  // ── t: Mercancık — dallanan mercan taçlı, zırh omuzlu, parlak polipli kırmızı deniz cini ──
  t: () => {
    const red = 0xd23b2c, red2 = 0xf46048, belly = 0xffbc96, dark = 0x6e1816, coral = 0xff8c78, coralTip = 0xffe4d6;
    const R = new Rig('mercancik', M.SCALE);
    const TP = [[0, 0.62], [0.2, 0.96], [0.5, 1], [0.8, 0.87], [1, 0.52]];
    R.part('body', [0, 0.3, 0], 'root', (s) => {
      body(s, red, -0.04, 0.5, 0.33, 0.3, TP, { steps: 12, finish: 0.22, mat: M.SCALE });
      // Karın zırh plakaları (kabartmalı segmentli plastron)
      body(s, belly, 0.02, 0.36, 0.22, 0.125, [[0, 0.4], [0.3, 0.96], [0.75, 0.9], [1, 0.3]], { z: 0.21, steps: 8, mat: M.SKIN });
      for (const y of [0.09, 0.17, 0.25, 0.32]) {
        s.line(0xe28a64, 0.01, Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 1.65; return [sin(a) * 0.21, y, 0.215 + cos(a) * 0.118]; }), { mat: M.STONE });
      }
      // Mercan omuzluk kabukları ve sırt osteoderm plakaları
      for (const sd of [-1, 1]) {
        plate(s, coral, coralTip, sd * 0.28, 0.38, 0.0, 0.11, 0.075, 0.12, { mat: M.STONE });
        gills(s, dark, sd * 0.305, 0.24, 0.06, sd, 3, 0.1, 0.042, red2);
      }
      dots(s, 0xffcbb6, 26, (u, v) => onBody(-0.04, 0.5, 0.33, 0.3, TP, pi + (u - 0.5) * 2.6, 0.14 + v * 0.76, 1.0), 0.028, { seed: 5, mat: M.STONE });
      for (let i = 0; i < 5; i++) {
        const p = onBody(-0.04, 0.5, 0.33, 0.3, TP, pi, 0.24 + i * 0.16, 0.96);
        spike(s, coral, p, [0, 0.45, -1], 0.14 - i * 0.014, 0.036, { root: dark, mat: M.STONE });
      }
    }, (s) => {
      // Sırt mercanlarında ince biyolüminesans polipler
      for (let i = 0; i < 4; i++) {
        const p = onBody(-0.04, 0.5, 0.33, 0.3, TP, pi + (i % 2 ? 0.42 : -0.42), 0.32 + i * 0.15, 1.03);
        s.stud(0xffaa68, p[0], p[1], p[2], 0.022, 0.022, 0.018);
      }
    });
    R.part('head', [0, 0.38, 0.03], 'body', (s) => {
      body(s, red, 0, 0.49, 0.34, 0.31, [[0, 0.52], [0.15, 0.86], [0.45, 1], [0.76, 0.9], [1, 0.05]], { steps: 14, finish: 0.2, mat: M.SCALE });
      // Çıkıntılı burun sırtı ve yanak kabartmaları
      s.stud(red2, 0, 0.21, 0.275, 0.15, 0.082, 0.065, { mat: M.SCALE });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.132, 0.285, 0.235, 0.098, sd, { iris: 0xffd23a, browCol: dark, angry: 0.95 });
        s.stud(dark, sd * 0.038, 0.2, 0.32, 0.016, 0.011, 0.012, { mat: M.STONE });
        s.stud(red2, sd * 0.22, 0.16, 0.2, 0.075, 0.055, 0.055, { mat: M.SCALE });
        fan(s, red2, [sd * 0.3, 0.26, -0.02], [[sd * 0.34, 0.42, -0.06], [sd * 0.52, 0.37, -0.08], [sd * 0.58, 0.24, -0.06], [sd * 0.48, 0.13, -0.02]], { rib: dark, scallop: 0.32 });
        // Dallanan gerçek mercan boynuz tacı
        coralBranch(s, coral, coralTip, [sd * 0.13, 0.42, -0.02], [sd * 0.35, 1.0, -0.1], 0.36, 0.052);
        coralBranch(s, coral, coralTip, [sd * 0.2, 0.45, -0.08], [sd * 0.85, 0.65, -0.35], 0.22, 0.034);
      }
      grin(s, 0.155, 0.13, 0.3, { col: dark, lip: red2, n: 7 });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xffcf88, sd * 0.24, 0.76, -0.05, 0.025, 0.025, 0.025);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.3, 0.34, 0.02], 'body', (s) => {
        limb(s, red, [[0, 0.03, 0, 0.08], [sd * 0.08, -0.12, 0.03, 0.068], [sd * 0.1, -0.24, 0.07, 0.064]], { mat: M.SCALE });
        s.oval(coral, 0.015, sd * 0.09, -0.18, 0.05, 0.068, 0.02, { mat: M.STONE });
        s.stud(red2, sd * 0.1, -0.28, 0.08, 0.074, 0.068, 0.068, { mat: M.SCALE });
        claws(s, 0xfff2e0, [sd * 0.1, -0.31, 0.1], [0, -0.5, 1], 3, 0.068, 0.018, 0.036);
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.15, 0.3, 0], 'root', (s) => {
        limb(s, red, [[0, 0.02, 0, 0.105], [sd * 0.02, -0.14, 0.02, 0.088], [sd * 0.02, -0.25, 0.03, 0.074]], { mat: M.SCALE });
        fan(s, red2, [sd * 0.02, -0.28, 0.02], [[sd * -0.07, -0.3, 0.17], [sd * 0.02, -0.3, 0.22], [sd * 0.11, -0.3, 0.17]], { rib: dark, scallop: 0.36 });
        s.stud(red, sd * 0.02, -0.28, 0.05, 0.084, 0.038, 0.105, { mat: M.SCALE });
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0.06, -0.26], [
      { l: 0.16, r: 0.075, col: red, build: (s, e) => spike(s, coral, [0, 0.06, e[2] * 0.5], [0, 1, -0.4], 0.07, 0.022, { mat: M.STONE }) },
      { l: 0.14, r: 0.052, col: red },
      { l: 0.12, r: 0.036, col: red, build: (s, e) => fan(s, red2, e, [[e[0], e[1] + 0.14, e[2] - 0.09], [e[0], e[1] + 0.02, e[2] - 0.18], [e[0], e[1] - 0.09, e[2] - 0.07]], { rib: dark }) },
    ], [0, -0.35, -1], { droop: -0.25 });
    R.info = { anim: 'biped', h: 1.15, tail };
    return R;
  },

  // ── y: Zıpzıp — ıslak benekli amfibi kurbağabalık, parlak olta yemi ve boğaz kesesi ──
  y: () => {
    const yel = 0xf4c22c, yel2 = 0xffe266, spot = 0xa85816, lip = 0xff8442;
    const R = new Rig('zipzip', M.SCALE);
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      fish(s, yel, -0.42, 0.42, 0, 0.42, 0.36, [[0, 0.25], [0.2, 0.78], [0.5, 1], [0.8, 0.96], [1, 0.56]], { finish: 0.25, mat: M.SCALE });
      // Şişkin amfibi boğaz kesesi
      fish(s, 0xfff2c2, -0.3, 0.38, -0.13, 0.33, 0.23, [[0, 0.3], [0.4, 1], [0.85, 0.95], [1, 0.58]], { mat: M.SKIN });
      const surf = (u, v) => { const a = (u - 0.5) * 3.4, z = -0.32 + v * 0.66; const k = 1 - Math.pow(Math.abs(z) / 0.45, 3); return [sin(a) * 0.42 * k, cos(a) * 0.34 * k, z]; };
      dots(s, spot, 34, surf, 0.046, { seed: 11, flat: 0.32, mat: M.SCALE });
      dots(s, yel2, 28, surf, 0.032, { seed: 17, flat: 0.7, mat: M.SCALE });
      s.sweep(lip, Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * tau; return [sin(a) * 0.245, 0.06 + cos(a) * 0.105, 0.42 + Math.abs(cos(a)) * 0.025, 0.036, 0.032]; }), { n: 10, steps: 28, mat: M.SKIN });
      s.stud(0x52161e, 0, 0.06, 0.4, 0.215, 0.085, 0.055, { mat: M.SKIN });
      teeth(s, K.white, [-0.18, 0.145, 0.43], [0.18, 0.145, 0.43], 8, 0.048, 0.015, -1, 0.04);
      for (const sd of [-1, 1]) {
        s.stud(yel2, sd * 0.16, 0.31, 0.18, 0.11, 0.095, 0.1, { mat: M.SCALE });
        monsterEye(s, sd * 0.16, 0.33, 0.23, 0.08, sd, { iris: 0x44c44a, browCol: spot, angry: 0.35 });
        gills(s, spot, sd * 0.38, 0.08, 0.08, sd, 3, 0.12, 0.045, yel2);
      }
      // İnce olta sapı (ucu glow ile parlar)
      limb(s, spot, [[0, 0.33, 0.28, 0.02], [0, 0.47, 0.34, 0.015], [0, 0.51, 0.46, 0.012]], { mat: M.STONE });
      fan(s, yel2, [[0, 0.32, 0.08], [0, 0.35, -0.1], [0, 0.28, -0.28]], [[0, 0.48, 0.04], [0, 0.52, -0.09], [0, 0.45, -0.22], [0, 0.34, -0.34]], { rib: spot, scallop: 0.42 });
    }, (s) => {
      s.stud(0xff6eb0, 0, 0.51, 0.49, 0.056, 0.046, 0.046);
      s.stud(0xffe0f0, 0, 0.52, 0.51, 0.025, 0.022, 0.022);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'finFL' : 'finFR', [sd * 0.34, 0.26, 0.16], 'root', (s) => {
        limb(s, yel, [[0, 0, 0, 0.065], [sd * 0.12, -0.1, 0.05, 0.054], [sd * 0.14, -0.22, 0.1, 0.044]], { mat: M.SCALE });
        fan(s, 0xffb84a, [sd * 0.14, -0.22, 0.1], [[sd * 0.05, -0.27, 0.21], [sd * 0.14, -0.27, 0.24], [sd * 0.25, -0.27, 0.19]], { rib: spot, scallop: 0.4 });
        for (const ox of [0.05, 0.14, 0.25]) s.stud(lip, sd * ox, -0.27, ox === 0.14 ? 0.24 : 0.2, 0.022, 0.016, 0.022, { mat: M.EYE });
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.24, 0.2, -0.22], 'root', (s) => {
        limb(s, yel, [[0, 0, 0, 0.076], [sd * 0.08, -0.12, 0.0, 0.06], [sd * 0.1, -0.17, 0.05, 0.044]], { mat: M.SCALE });
        fan(s, 0xffb84a, [sd * 0.1, -0.18, 0.05], [[sd * 0.02, -0.19, 0.17], [sd * 0.12, -0.19, 0.19], [sd * 0.21, -0.19, 0.13]], { rib: spot, scallop: 0.4 });
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0.02, -0.4], [{
      l: 0.12, r: 0.115, d: 0.095, col: yel,
      build: (s, e) => fan(s, 0xffb84a, e, [[0, e[1] + 0.22, e[2] - 0.13], [0, e[1] + 0.02, e[2] - 0.24], [0, e[1] - 0.18, e[2] - 0.11]], { rib: spot, scallop: 0.32 }),
    }]);
    R.info = { anim: 'hop', h: 0.8, tail };
    return R;
  },

  // ── a: Yosun Ejderi — yarı saydam yosun yapraklı, kor burunlu ateş tüküren deniz ejderi ──
  a: () => {
    const grn = 0x3b9838, grn2 = 0x7fd04a, ylw = 0xeed84c, dark = 0x1a421e, leaf = 0x5ab846;
    const R = new Rig('yosunejder', M.SCALE);
    R.part('body', [0, 0.42, 0], 'root', (s) => {
      limb(s, grn, [[0, -0.05, -0.08, 0.175, 0.155], [0, 0.12, 0.0, 0.205, 0.195], [0, 0.32, 0.06, 0.205, 0.195], [0, 0.5, 0.02, 0.165, 0.155], [0, 0.62, -0.04, 0.125, 0.115]], { finish: 0.28, mat: M.SCALE });
      limb(s, ylw, [[0, 0.0, 0.05, 0.105, 0.065], [0, 0.18, 0.145, 0.125, 0.072], [0, 0.38, 0.185, 0.115, 0.065], [0, 0.55, 0.115, 0.075, 0.042]], { mat: M.STONE });
      for (let i = 0; i < 7; i++) {
        const y = 0.0 + i * 0.092;
        s.line(dark, 0.011, Array.from({ length: 9 }, (_, j) => { const a = (j / 8 - 0.5) * 2.1; return [sin(a) * 0.196, y, 0.02 + cos(a) * 0.186]; }), { mat: M.STONE });
      }
      const L = [[0.15, 0.46, -0.1, 1, 0.32], [-0.15, 0.41, -0.1, -1, 0.36], [0.17, 0.15, -0.05, 1, -0.2], [-0.17, 0.2, -0.05, -1, -0.1], [0, 0.56, -0.15, 0, 0.62]];
      for (const [x, y, z, sd, up] of L) {
        const d = [sd * 0.26 || 0.02, 0.12 + up * 0.26, -0.13];
        const tip = [x + d[0], y + d[1], z + d[2]];
        const sx = sd || 1;
        limb(s, grn, [[x, y, z, 0.024], [...tip, 0.01]], { mat: M.SCALE });
        fan(s, leaf, [[x, y, z], [...tip]], [[x + sx * 0.07, y + 0.11, z + 0.02], [tip[0] + sx * 0.13, tip[1] + 0.17, tip[2] + 0.02], [tip[0] + sx * 0.17, tip[1] + 0.02, tip[2] - 0.02]], { rib: grn2, scallop: 0.36 });
        fan(s, 0x489a3a, [[x, y, z], [...tip]], [[x - sx * 0.02, y - 0.11, z - 0.04], [tip[0] - sx * 0.02, tip[1] - 0.15, tip[2] - 0.06], [tip[0] + sx * 0.11, tip[1] - 0.09, tip[2] - 0.06]], { rib: grn2, scallop: 0.36 });
      }
      for (let i = 0; i < 6; i++) spike(s, grn2, [0, 0.06 + i * 0.105, -0.165 + i * 0.01], [0, 0.45, -1], 0.095, 0.026, { root: dark, mat: M.STONE });
    }, (s) => {
      // Boğazda kızaran ateş kesesi parıltısı
      s.stud(0xff8a24, 0, 0.46, 0.16, 0.055, 0.08, 0.04);
    });
    R.part('head', [0, 0.66, -0.02], 'body', (s) => {
      body(s, grn, -0.06, 0.29, 0.155, 0.175, [[0, 0.5], [0.3, 1], [0.7, 0.95], [1, 0.1]], { steps: 10, finish: 0.25, mat: M.SCALE });
      limb(s, grn, [[0, 0.1, 0.1, 0.095, 0.09], [0, 0.08, 0.28, 0.058, 0.054], [0, 0.06, 0.43, 0.054, 0.05]], { finish: 0.25, mat: M.SCALE });
      limb(s, ylw, [[0, 0.04, 0.12, 0.054, 0.032], [0, 0.03, 0.41, 0.038, 0.022]], { mat: M.STONE });
      s.oval(0x7a1a14, 0.014, 0, 0.06, 0.445, 0.042, 0.034, { mat: M.STONE });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.115, 0.175, 0.085, 0.072, sd, { iris: 0xffa020, browCol: dark, angry: 0.85, slit: true });
        fan(s, grn2, [sd * 0.1, 0.24, -0.05], [[sd * 0.22, 0.38, -0.14], [sd * 0.28, 0.27, -0.22], [sd * 0.22, 0.16, -0.19]], { rib: dark });
      }
      for (let i = 0; i < 4; i++) spike(s, grn2, [0, 0.23 - i * 0.036, -0.08 - i * 0.042], [0, 0.65, -1], 0.135, 0.024, { root: dark, mat: M.STONE });
    }, (s) => {
      // Ağız ucu ve burun deliklerinde ateş koru
      s.stud(0xff7218, 0, 0.06, 0.45, 0.032, 0.024, 0.018);
      for (const sd of [-1, 1]) s.stud(0xffb830, sd * 0.025, 0.095, 0.38, 0.014, 0.012, 0.012);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'finL' : 'finR', [sd * 0.18, 0.5, 0.04], 'body', (s) =>
      fan(s, grn2, [0, 0, 0], [[sd * 0.14, 0.09, -0.04], [sd * 0.18, -0.02, -0.06], [sd * 0.11, -0.11, -0.02]], { rib: dark }));
    const tail = chain(R, 'tail', 'body', [0, -0.06, -0.08], [
      { l: 0.16, r: 0.135, col: grn },
      { l: 0.15, r: 0.105, col: grn },
      { l: 0.14, r: 0.078, col: grn },
      { l: 0.12, r: 0.052, col: grn, build: (s, e) => fan(s, leaf, [[0, 0, 0], [...e]], [[0, e[1] + 0.04, e[2] - 0.12], [0, e[1] - 0.08, e[2] - 0.14]], { rib: grn2 }) },
    ], [0, -1, -0.2], { droop: -0.9 });
    R.info = { anim: 'dragon', h: 1.4, tail };
    return R;
  },

  // ── r: Girdap Vatozu — elektrik-mavi biyolüminesans desenli, zehir iğneli manta vatozu ──
  r: () => {
    const navy = 0x1e3866, navy2 = 0x2f5a98, cyan = 0x5ff4ff, belly = 0xecf4f8, dark = 0x0e1b34;
    const R = new Rig('girdapvatoz', M.SCALE);
    R.part('body', [0, 0.45, 0], 'root', (s) => {
      limb(s, navy, [[0, -0.02, -0.42, 0.055, 0.032], [0, 0.0, -0.25, 0.23, 0.125], [0, 0.03, 0.02, 0.33, 0.175], [0, 0.07, 0.25, 0.29, 0.155], [0, 0.1, 0.41, 0.155, 0.092]], { finish: 0.4, mat: M.SCALE });
      limb(s, belly, [[0, -0.07, -0.25, 0.185, 0.072], [0, -0.06, 0.05, 0.285, 0.105], [0, -0.02, 0.32, 0.205, 0.072]], { mat: M.SKIN });
      // Sırt omurga sırtı ve pul kabartmaları
      for (let i = 0; i < 6; i++) plate(s, navy2, cyan, 0, 0.175 - Math.abs(i - 2.5) * 0.015, -0.22 + i * 0.1, 0.045, 0.028, 0.055, { mat: M.SCALE });
      s.line(0x0a0f1a, 0.016, [[-0.12, -0.02, 0.41], [0, -0.04, 0.45], [0.12, -0.02, 0.41]]);
      teeth(s, K.white, [-0.105, -0.03, 0.425], [0.105, -0.03, 0.425], 6, 0.038, 0.011, -1, 0.03);
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.175, 0.165, 0.325, 0.078, sd, { iris: cyan, browCol: dark, angry: 1.05 });
        for (let i = 0; i < 5; i++) s.line(dark, 0.009, [[sd * (0.09 + i * 0.035), -0.075, 0.16 - i * 0.025], [sd * (0.12 + i * 0.035), -0.085, 0.08 - i * 0.025]]);
        // Manta kafa boynuzları
        limb(s, navy2, [[sd * 0.16, 0.06, 0.38, 0.054, 0.032], [sd * 0.21, 0.12, 0.54, 0.038, 0.022], [sd * 0.17, 0.21, 0.62, 0.01, 0.01]], { mat: M.SCALE });
      }
    }, (s) => {
      // Sırt boyunca biyolüminesans elektrik-camgöbeği desenler (HDR bloom)
      dots(s, cyan, 18, (u, v) => { const z = -0.2 + v * 0.52, a = (u - 0.5) * 2.1; return [sin(a) * 0.275, 0.085 + cos(a) * 0.145, z]; }, 0.028, { seed: 23, flat: 0.25 });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.28, 0.48, 0.02], 'root', (s) => {
      fan(s, navy, [[0, 0, 0.3], [0, 0, 0.05], [0, -0.02, -0.25]], [[sd * 0.13, 0.02, 0.35], [sd * 0.5, 0.15, 0.13], [sd * 0.66, 0.19, -0.08], [sd * 0.3, 0.0, -0.32]], { scallop: 0.16, rib: navy2, mat: M.SCALE });
    }, (s) => {
      dots(s, cyan, 9, (u, v) => [sd * (0.14 + v * 0.38), 0.07 + v * 0.065, 0.15 - u * 0.34], 0.023, { seed: 31 + sd, flat: 0.2 });
    });
    const tail = chain(R, 'tail', 'body', [0, -0.02, -0.4], [
      { l: 0.22, r: 0.044, col: navy },
      { l: 0.22, r: 0.032, col: navy },
      { l: 0.2, r: 0.022, col: navy, build: (s, e) => spike(s, 0xe0f4ff, e, [0, 0.22, -1], 0.16, 0.032, { finish: 0.9, mat: M.EYE }) },
    ], [0, 0.05, -1]);
    R.part('star', [0.36, 0.5, 0.25], 'root', (s) => {
      for (let i = 0; i < 5; i++) { const a = (i / 5) * tau; limb(s, 0xff8a3a, [[0, 0, 0, 0.054, 0.028], [cos(a) * 0.145, sin(a) * 0.145, 0, 0.012, 0.01]], { mat: M.STONE }); }
      s.stud(0xffb860, 0, 0, 0.012, 0.054, 0.054, 0.032, { mat: M.STONE });
    });
    R.info = { anim: 'ray', h: 0.9, tail };
    return R;
  },

  // ── w: Dev İstiridye — deniz palamudu kaplı oluklu dev kabuk, sedef iç yüzey ve parlayan inci ──
  w: () => {
    const shell = 0x868c98, shell2 = 0xb8bec8, rim = 0xf0e8da, flesh = 0x9c3870, flesh2 = 0xde72a8;
    const R = new Rig('devistiridye', M.STONE);
    const half = (s, up, oy = 0, oz = 0) => {
      const P = (a, v) => {
        const r = 0.63 * (0.22 + 0.78 * v), rib = 1 + 0.068 * Math.abs(sin(a * 9)) * v;
        return [sin(a) * r * rib, oy + up * (0.05 + (1 - v * v) * 0.39) * (0.6 + 0.4 * cos(a)), oz + cos(a) * r * 0.86 * rib - 0.18];
      };
      s.grid(shell, 44, 10, (u, v) => [...P((u - 0.5) * pi * 1.06, v), 0.78 + 0.32 * v], false, up < 0, 0.2, 0.75, M.STONE);
      // İç sedef parlak astar (M.EYE yanardönerlik!)
      s.grid(0xfff0f8, 28, 6, (u, v) => { const p = P((u - 0.5) * pi * 0.98, 0.15 + v * 0.82); return [p[0] * 0.94, p[1] - up * 0.025, p[2] * 0.94 + (up > 0 ? 0.02 : 0), 0.95]; }, false, up > 0, 1.0, 0.1, M.EYE);
      for (let i = 0; i < 11; i++) {
        const a = (i / 10 - 0.5) * pi;
        s.line(shell2, 0.015, Array.from({ length: 7 }, (_, j) => { const p = P(a, 0.28 + j * 0.12); return [p[0] * 1.02, p[1] + up * 0.015, p[2]]; }), { mat: M.STONE });
      }
      s.line(rim, 0.034, Array.from({ length: 29 }, (_, i) => P((i / 28 - 0.5) * pi * 1.06, 1)), { mat: M.STONE });
      barnacles(s, 11, (u2, v2) => P((u2 - 0.5) * 2.3, 0.34 + v2 * 0.42), 0.044, { seed: up > 0 ? 41 : 43 });
    };
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      half(s, -1);
      body(s, flesh, -0.12, 0.2, 0.52, 0.42, [[0, 1], [0.5, 1], [1, 0.6]], { z: -0.1, steps: 4, mat: M.SKIN });
      for (let i = 0; i < 13; i++) { const a = (i / 12 - 0.5) * 2.65; s.stud(flesh2, sin(a) * 0.51, 0.06, cos(a) * 0.41 - 0.08, 0.062, 0.042, 0.052, { mat: M.SKIN }); }
      for (const sd of [-1, 1]) limb(s, flesh2, [[sd * 0.3, 0.02, -0.25, 0.062], [sd * 0.42, 0.12, -0.45, 0.042], [sd * 0.44, 0.18, -0.55, 0.032]], { mat: M.SKIN });
      eye(s, 0, 0.115, 0.165, 0.138, { iris: 0x3ad8ff, look: [0, -0.18] });
      s.oval(flesh, 0.028, 0, 0.115, 0.245, 0.155, 0.148, { mat: M.SKIN });
      body(s, 0x584e46, -0.4, 0.19, 0.52, 0.38, [[0, 0.8], [0.6, 1], [1, 0.72]], { z: -0.15, steps: 4, mat: M.STONE });
      barnacles(s, 7, (u, v) => [(u - 0.5) * 0.85, -0.28 + v * 0.08, 0.14], 0.045, { seed: 3 });
    }, (s) => {
      // Parlak HDR inci + manto kenarlarında mavi biyolüminesans göz noktaları
      s.stud(0xfff4fc, 0.28, 0.075, 0.21, 0.078, 0.078, 0.078);
      for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; s.stud(0x60e8ff, sin(a) * 0.53, 0.065, cos(a) * 0.43 - 0.08, 0.018, 0.018, 0.018); }
    });
    R.part('lid', [0, 0.02, -0.62], 'body', (s) => half(s, 1, -0.02, 0.62));
    R.info = { anim: 'clam', h: 1.0 };
    return R;
  },

  // ── b: Lav Semenderi — bazalt zırh plakalı, kızgın HDR magma çatlaklı ve kor solungaçlı semender ──
  b: () => {
    const rock = 0x262026, rock2 = 0x483a3c, belly = 0x8a2c16, lava = 0xff7214, lava2 = 0xffdc52;
    const R = new Rig('lavsemender', M.STONE);
    R.part('body', [0, 0.32, 0], 'root', (s) => {
      fish(s, rock, -0.44, 0.34, 0, 0.245, 0.175, [[0, 0.55], [0.25, 0.92], [0.6, 1], [1, 0.76]], { finish: 0.08, mat: M.STONE });
      fish(s, belly, -0.36, 0.3, -0.07, 0.195, 0.105, [[0, 0.5], [0.5, 1], [1, 0.7]], { mat: M.STONE });
      dots(s, rock2, 38, (u, v) => { const a = (u - 0.5) * 2.8, z = -0.38 + v * 0.66; return [sin(a) * 0.24, cos(a) * 0.17, z]; }, 0.042, { seed: 51, flat: 0.5, mat: M.STONE });
      for (let i = 0; i < 7; i++) spike(s, rock2, [0, 0.165, -0.36 + i * 0.11], [0, 1, -0.32], 0.095, 0.032, { root: rock, mat: M.STONE });
    }, (s) => {
      for (let i = 0; i < 8; i++) {
        const z = -0.38 + i * 0.095, a0 = (i % 2 ? -1 : 1) * 0.55;
        s.line(i % 2 ? lava : lava2, 0.014, Array.from({ length: 6 }, (_, j) => { const a = a0 + (j / 5 - 0.5) * 1.2; return [sin(a) * 0.25, cos(a) * 0.18, z + (j % 2) * 0.03]; }));
      }
    });
    R.part('head', [0, 0.02, 0.3], 'body', (s) => {
      limb(s, rock, [[0, 0, 0, 0.225, 0.145], [0, 0.0, 0.14, 0.265, 0.135], [0, -0.01, 0.29, 0.205, 0.095]], { finish: 0.08, mat: M.STONE });
      s.line(0x0e0a0c, 0.02, Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 2.2; return [sin(a) * 0.225, -0.05 + (1 - cos(a)) * 0.05, 0.16 + cos(a) * 0.155]; }), { mat: M.STONE });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.142, 0.095, 0.205, 0.064, sd, { iris: lava2, browCol: rock2, angry: 0.65, slit: true });
      dots(s, rock2, 12, (u, v) => [(u - 0.5) * 0.36, 0.125, 0.05 + v * 0.18], 0.032, { seed: 7, mat: M.STONE });
    }, (s) => {
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
        const b = [sd * 0.2, 0.05 + i * 0.032, 0.05 - i * 0.05], d = [sd * 0.22, 0.085 + i * 0.075 - 0.08, -0.1];
        const tip = [b[0] + d[0], b[1] + d[1], b[2] + d[2]];
        s.line(lava, 0.02, [b, tip]);
        for (let j = 1; j < 6; j++) {
          const p = [b[0] + d[0] * j / 6, b[1] + d[1] * j / 6, b[2] + d[2] * j / 6];
          s.line(lava2, 0.01, [p, [p[0] + sd * 0.025, p[1] + 0.055, p[2] - 0.02]]);
          s.line(lava2, 0.01, [p, [p[0] + sd * 0.025, p[1] - 0.045, p[2] - 0.02]]);
        }
      }
      s.stud(lava2, 0, -0.055, 0.305, 0.11, 0.026, 0.035);
    });
    const leg = (nm, x, z, sd, back) => R.part(nm, [x, 0.27, z], 'root', (s) => {
      limb(s, rock, [[0, 0, 0, 0.074], [sd * 0.12, -0.08, back ? -0.04 : 0.04, 0.058], [sd * 0.14, -0.24, back ? -0.02 : 0.06, 0.048]], { mat: M.STONE });
      for (let k = 0; k < 4; k++) spike(s, rock2, [sd * 0.14, -0.26, back ? -0.02 : 0.06], [sd * (0.2 + k * 0.1) - 0.1 * sd, -0.05, 0.5 - k * 0.3], 0.085, 0.022, { mat: M.STONE });
    });
    leg('legFL', -0.2, 0.18, -1, false); leg('legFR', 0.2, 0.18, 1, false); leg('legBL', -0.2, -0.28, -1, true); leg('legBR', 0.2, -0.28, 1, true);
    const tail = chain(R, 'tail', 'body', [0, 0.0, -0.42], [
      { l: 0.18, r: 0.105, d: 0.125, col: rock, glow: (s) => s.line(lava, 0.014, [[0, 0.11, -0.02], [0, 0.1, -0.16]]) },
      { l: 0.16, r: 0.074, d: 0.105, col: rock, build: (s, e) => fan(s, rock2, [[0, 0.08, 0], [...e]], [[0, 0.19, 0.02], [0, 0.17, e[2]]], { scallop: 0.1, mat: M.STONE }) },
      { l: 0.14, r: 0.048, d: 0.072, col: rock },
    ], [0, -0.05, -1], { droop: 0.05 });
    R.info = { anim: 'quad', h: 0.75, tail };
    return R;
  },

  // ── m: Yarasabalık — yarı saydam deri kanatlı, kılıç dişli, kızıl gözlü gece yarasabalığı ──
  m: () => {
    const blue = 0x2a62c6, blue2 = 0x5296f8, silver = 0xe4edf6, mem = 0x623a98, dark = 0x14264e;
    const R = new Rig('yarasabalik', M.SCALE);
    R.part('body', [0, 0.36, 0], 'root', (s) => {
      fish(s, blue, -0.36, 0.34, 0, 0.215, 0.225, [[0, 0.3], [0.3, 0.94], [0.65, 1], [1, 0.64]], { finish: 0.42, mat: M.SCALE });
      fish(s, silver, -0.3, 0.3, -0.072, 0.175, 0.155, [[0, 0.3], [0.5, 1], [1, 0.6]], { finish: 0.65, mat: M.SCALE });
      for (let i = 0; i < 8; i++) s.line(blue2, 0.01, [[-0.205, 0.06, -0.25 + i * 0.068], [0, 0.178, -0.23 + i * 0.068], [0.205, 0.06, -0.25 + i * 0.068]], { mat: M.SCALE });
      s.stud(0x3a0c16, 0, -0.03, 0.315, 0.145, 0.075, 0.055, { mat: M.SKIN });
      for (const sd of [-1, 1]) {
        spike(s, K.white, [sd * 0.082, 0.025, 0.335], [0, -1, 0.18], 0.115, 0.024, { bend: -0.08, finish: 0.95, mat: M.EYE });
        spike(s, K.white, [sd * 0.052, -0.095, 0.325], [0, 1, 0.12], 0.065, 0.017, { finish: 0.95, mat: M.EYE });
        monsterEye(s, sd * 0.132, 0.105, 0.245, 0.074, sd, { iris: 0xff3a4a, browCol: dark, angry: 1.05 });
        fan(s, blue2, [sd * 0.14, 0.175, 0.12], [[sd * 0.16, 0.4, 0.1], [sd * 0.26, 0.33, 0.02], [sd * 0.23, 0.18, 0.0]], { rib: dark, scallop: 0.28 });
      }
      teeth(s, K.white, [-0.085, -0.01, 0.345], [0.085, -0.01, 0.345], 5, 0.034, 0.011, -1, 0.02);
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xff5268, sd * 0.13, 0.105, 0.305, 0.022, 0.022, 0.012);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.18, 0.44, 0.05], 'root', (s) => {
      const f = [[sd * 0.33, 0.21, 0.06], [sd * 0.65, 0.13, -0.02], [sd * 0.76, -0.05, -0.08], [sd * 0.52, -0.13, -0.17], [sd * 0.2, -0.06, -0.25]];
      fan(s, mem, [0, 0, 0], f, { scallop: 0.34, rib: dark, ribR: 0.015 });
      limb(s, blue, [[0, 0, 0, 0.052], [sd * 0.2, 0.145, 0.04, 0.038], [sd * 0.33, 0.21, 0.06, 0.022]], { mat: M.SCALE });
      spike(s, 0xf4ecd6, [sd * 0.33, 0.22, 0.06], [sd * 0.3, 0.65, 0.2], 0.09, 0.02, { finish: 0.9, mat: M.EYE });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.09, 0.2, 0.02], 'root', (s) => {
      limb(s, dark, [[0, 0, 0, 0.038], [0, -0.1, 0.02, 0.03], [0, -0.17, 0.03, 0.024]], { mat: M.SCALE });
      claws(s, 0xf4ecd6, [0, -0.19, 0.04], [0, -0.3, 1], 3, 0.055, 0.013, 0.03);
    });
    const tail = chain(R, 'tail', 'body', [0, 0.0, -0.34], [{
      l: 0.12, r: 0.062, d: 0.082, col: blue,
      build: (s, e) => fan(s, blue2, e, [[0, e[1] + 0.22, e[2] - 0.13], [0, e[1] + 0.03, e[2] - 0.07], [0, e[1] - 0.2, e[2] - 0.14]], { rib: dark, scallop: 0.52 }),
    }]);
    R.info = { anim: 'bat', h: 0.75, tail };
    return R;
  },

  // ── k: Narvalcık — parlak kutup balinası derisi, oyma sarmal fildişi ve buz uçlu boynuz ──
  k: () => {
    const gray = 0x7086a2, gray2 = 0x98acc4, belly = 0xeaf2f8, spot = 0x3a4860, ivory = 0xf7efe0;
    const R = new Rig('narvalcik', M.SCALE);
    R.part('body', [0, 0.42, 0], 'root', (s) => {
      fish(s, gray, -0.5, 0.36, 0, 0.325, 0.305, [[0, 0.35], [0.3, 0.92], [0.65, 1], [0.9, 0.92], [1, 0.56]], { finish: 0.38, mat: M.SCALE });
      fish(s, belly, -0.42, 0.34, -0.1, 0.265, 0.195, [[0, 0.3], [0.5, 1], [1, 0.7]], { finish: 0.3, mat: M.SKIN });
      dots(s, spot, 32, (u, v) => { const a = (u - 0.5) * 2.6, z = -0.42 + v * 0.7; const k = 1 - Math.pow(Math.abs(z + 0.05) / 0.48, 4); return [sin(a) * 0.325 * k, cos(a) * 0.305 * k, z]; }, 0.042, { seed: 61, flat: 0.25, mat: M.SCALE });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.205, 0.085, 0.265, 0.068, sd, { iris: 0x5c3e1e, browCol: spot, angry: 1.25 });
      s.line(spot, 0.019, [[-0.15, -0.08, 0.32], [-0.05, -0.105, 0.355], [0.05, -0.105, 0.355], [0.15, -0.06, 0.32]]);
      s.stud(spot, 0, 0.305, -0.02, 0.055, 0.018, 0.032, { mat: M.STONE });
      // Altın/buz kaideli sarmal fildişi boynuz (M.EYE ayna parıltı + kristal uç)
      s.stud(0xc9b48a, 0.03, 0.03, 0.33, 0.064, 0.064, 0.04, { mat: M.STONE });
      const L = 0.66, pts = [], helix = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        pts.push([0.03, 0.03, 0.33 + t * L, 0.054 * (1 - t) + 0.005]);
        helix.push([0.03 + cos(t * 26) * 0.054 * (1 - t), 0.03 + sin(t * 26) * 0.054 * (1 - t), 0.33 + t * L]);
      }
      limb(s, ivory, pts, { finish: 0.9, n: 14, mat: M.EYE });
      s.line(0xbba272, 0.011, helix, { steps: 48, mat: M.STONE });
      spike(s, 0xb8f4ff, [0.03, 0.03, 0.33 + L * 0.85], [0, 0, 1], 0.14, 0.016, { finish: 1, mat: M.ICE });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'finL' : 'finR', [sd * 0.3, 0.3, 0.12], 'root', (s) => {
      fan(s, gray2, [0, 0, 0], [[sd * 0.13, -0.02, 0.06], [sd * 0.24, -0.13, -0.04], [sd * 0.08, -0.09, -0.13]], { scallop: 0.12, rib: spot });
    });
    const tail = chain(R, 'tail', 'body', [0, 0.02, -0.48], [
      { l: 0.16, r: 0.125, d: 0.105, col: gray },
      { l: 0.12, r: 0.072, d: 0.052, col: gray, build: (s, e) => { for (const sd of [-1, 1]) fan(s, gray2, e, [[sd * 0.06, e[1], e[2] - 0.04], [sd * 0.33, e[1] + 0.03, e[2] - 0.15], [sd * 0.22, e[1], e[2] - 0.22], [sd * 0.02, e[1], e[2] - 0.08]], { scallop: 0.3, rib: spot }); } },
    ]);
    R.info = { anim: 'swim', h: 0.85, tail };
    return R;
  },

  // ── p: Diken Balon — köklü zehirli dikenler, şişkin kirpi derisi ve iri cam gözler ──
  p: () => {
    const R = new Rig('dikenbalon', M.SCALE);
    R.part('body', [0, 0.5, 0], 'root', (s) => {
      s.stud(0xecb648, 0, 0, 0, 0.45, 0.43, 0.43, { n: 34, m: 22, finish: 0.25, mat: M.SCALE });
      s.stud(0xfff4d0, 0, -0.14, 0.1, 0.365, 0.285, 0.325, { n: 26, m: 16, mat: M.SKIN });
      dots(s, 0x6a4820, 30, (u, v) => { const a = u * tau, y = 0.05 + v * 0.38; const rr = Math.sqrt(Math.max(0, 0.2 - y * y)) * 2.1; const p = [cos(a) * rr * 0.45, y, sin(a) * rr * 0.45]; return p[2] > 0.3 && y < 0.25 ? null : p; }, 0.052, { seed: 71, flat: 0.25, mat: M.SCALE });
      for (let i = 0; i < 48; i++) {
        const a = i * 2.39996, y = 1 - (i + 0.5) / 24, rr = Math.sqrt(1 - y * y);
        if (y < -0.95) continue;
        const nx = cos(a) * rr, nz = sin(a) * rr;
        if (nz > 0.55 && y > -0.3 && y < 0.6) continue;
        spike(s, 0x946028, [nx * 0.4, y * 0.4, nz * 0.4], [nx, y, nz], 0.22, 0.042, { root: 0x5c3814, finish: 0.65, mat: M.EYE });
      }
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.172, 0.125, 0.335, 0.125, sd, { iris: 0x229eb0, browCol: 0x8a5a26, angry: 0.55 });
      s.sweep(0xff8464, Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * tau; return [sin(a) * 0.085, -0.1 + cos(a) * 0.054, 0.435, 0.038, 0.038]; }), { n: 10, steps: 26, mat: M.SKIN });
      s.stud(0x52161e, 0, -0.1, 0.445, 0.064, 0.032, 0.022, { mat: M.SKIN });
      fan(s, 0xf6a438, [[0, 0.05, -0.4], [0, -0.05, -0.42]], [[0, 0.32, -0.64], [0, 0.05, -0.75], [0, -0.22, -0.66]], { rib: 0x8a5a26, scallop: 0.32 });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.42, 0.45, 0.06], 'root', (s) =>
      fan(s, 0xf6a438, [0, 0, 0], [[sd * 0.11, 0.11, -0.02], [sd * 0.22, 0.0, -0.06], [sd * 0.13, -0.11, -0.04]], { rib: 0x8a5a26, scallop: 0.36 }));
    R.info = { anim: 'float', h: 1.0 };
    return R;
  },

  // ── d: Hayalet Denizanası — spektral Fresnel çan, parlayan HDR iç organlar ve elektrik dokunaçları ──
  d: () => {
    const R = new Rig('hayaletdenizanasi', M.FIN);
    const bell = [[0, 0.88], [0.12, 1], [0.55, 0.86], [0.85, 0.5], [1, 0.03]];
    R.part('body', [0, 0.55, 0], 'root', (s) => {
      body(s, 0xff8ed6, -0.02, 0.51, 0.465, 0.465, bell, { steps: 14, warp: (p, a, v) => (v < 0.14 ? [p[0], p[1] + sin(a * 12) * 0.04 * (1 - v * 7), p[2], p[3]] : p) });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau;
        s.line(0xffd0f0, 0.013, Array.from({ length: 6 }, (_, j) => {
          const t = 0.08 + j * 0.18;
          const k = bell.reduce((acc, q, n) => (t >= q[0] && bell[n + 1] && t <= bell[n + 1][0] ? q[1] + (bell[n + 1][1] - q[1]) * (t - q[0]) / (bell[n + 1][0] - q[0]) : acc), 1);
          return [sin(a) * 0.475 * k, -0.02 + t * 0.51, cos(a) * 0.475 * k];
        }));
      }
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.135, 0.21, 0.375, 0.088, sd, { iris: 0x902872, browCol: 0xc64a96, angry: -0.4 });
      s.line(0x8a2a6a, 0.017, [[-0.072, 0.08, 0.425], [0, 0.05, 0.445], [0.072, 0.08, 0.425]]);
    }, (s) => {
      // Parlayan HDR biyolüminesans gonat çekirdeği ve ışıltılı çan kenarı
      s.stud(0xffd6f4, 0, 0.21, 0, 0.21, 0.16, 0.21);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * tau; s.stud(0x98f6ff, cos(a) * 0.14, 0.14, sin(a) * 0.14, 0.055, 0.04, 0.055); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * tau; s.stud(0xff98ea, cos(a) * 0.44, 0.01, sin(a) * 0.44, 0.025, 0.022, 0.025); }
    }, true);
    R.part('arms', [0, 0.52, 0], 'root', (s) => {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * tau + 0.4;
        limb(s, 0xffb4e4, Array.from({ length: 7 }, (_, j) => { const t = j / 6; return [cos(a) * 0.08 + sin(t * 10 + i) * 0.055, -t * 0.52, sin(a) * 0.08 + cos(t * 10 + i) * 0.055, 0.052 * (1 - t) + 0.008, 0.022]; }), { n: 8 });
      }
    }, null, true);
    const legs = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * tau, x = cos(a) * 0.365, z = sin(a) * 0.365, nm = 'tent' + i;
      legs.push(nm);
      R.part(nm, [x, 0.53, z], 'root', (s) =>
        limb(s, 0xff70c4, [[0, 0, 0, 0.026], [x * 0.15, -0.2, z * 0.15, 0.021], [-x * 0.1, -0.42, -z * 0.1, 0.016], [x * 0.1, -0.62, z * 0.1, 0.003]], { n: 7 }),
      (s) => { s.stud(0x9ff6ff, -x * 0.1, -0.42, -z * 0.1, 0.022, 0.022, 0.022); s.stud(0xffb4f0, x * 0.1, -0.6, z * 0.1, 0.018, 0.018, 0.018); }, true);
    }
    R.info = { anim: 'jelly', h: 1.0, legs };
    return R;
  },

  // ── n: Buz Mürenası — kristal buzul dikenli, kriyo-parlayan gözlü ve menteşeli çeneli müren ──
  n: () => {
    const ice = 0x86c6e0, ice2 = 0xd2f2ff, dark = 0x244868, crys = 0xe4faff, mouth = 0x36143a;
    const R = new Rig('buzmurena', M.SCALE);
    R.part('body', [0, 0.3, 0.32], 'root', (s) => {
      limb(s, ice, [[0, 0, -0.12, 0.175, 0.175], [0, 0.03, 0.06, 0.165, 0.165], [0, 0.04, 0.2, 0.125, 0.115], [0, 0.03, 0.31, 0.072, 0.062]], { finish: 0.45, mat: M.SCALE });
      limb(s, ice2, [[0, -0.07, -0.1, 0.135, 0.082], [0, -0.05, 0.18, 0.082, 0.042]], { mat: M.ICE });
      dots(s, dark, 18, (u, v) => { const a = (u - 0.5) * 2.4, z = -0.1 + v * 0.3; return [sin(a) * 0.17, 0.03 + cos(a) * 0.165, z]; }, 0.036, { seed: 81, flat: 0.25, mat: M.SCALE });
      s.stud(mouth, 0, -0.02, 0.24, 0.075, 0.042, 0.075, { mat: M.SKIN });
      teeth(s, K.white, [-0.062, 0.0, 0.18], [-0.02, 0.0, 0.32], 5, 0.054, 0.013, -1);
      teeth(s, K.white, [0.062, 0.0, 0.18], [0.02, 0.0, 0.32], 5, 0.054, 0.013, -1);
      for (const sd of [-1, 1]) { brow(s, dark, sd * 0.1, 0.172, 0.085, sd, 0.11, 0.028, 1.05); gills(s, dark, sd * 0.16, 0.0, -0.06, sd, 3, 0.11, 0.045, ice2); }
      for (let i = 0; i < 5; i++) spike(s, crys, [0, 0.165, 0.12 - i * 0.085], [0, 1, -0.4], 0.16 - i * 0.014, 0.032, { finish: 1, mat: M.ICE });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0x70ffff, sd * 0.1, 0.102, 0.105, 0.038, 0.032, 0.026);
      s.stud(0x98ffff, 0, 0.0, 0.22, 0.04, 0.02, 0.05);
    });
    R.part('jaw', [0, -0.06, 0.12], 'body', (s) => {
      limb(s, ice, [[0, 0, -0.1, 0.125, 0.072], [0, -0.02, 0.185, 0.062, 0.032]], { mat: M.SCALE });
      teeth(s, K.white, [-0.052, 0.022, 0.0], [-0.02, 0.0, 0.175], 4, 0.044, 0.011, 1);
      teeth(s, K.white, [0.052, 0.022, 0.0], [0.02, 0.0, 0.175], 4, 0.044, 0.011, 1);
    });
    const crest = (s, e) => { for (const t of [0.25, 0.78]) spike(s, crys, [e[0] * t, e[1] * t + 0.12, e[2] * t], [0, 1, -0.32], 0.145, 0.034, { finish: 1, mat: M.ICE }); };
    const tail = chain(R, 'tail', 'body', [0, 0, -0.16], [
      { l: 0.24, r: 0.155, col: ice, build: crest },
      { l: 0.24, r: 0.135, col: ice, build: crest },
      { l: 0.22, r: 0.105, col: ice, build: crest },
      { l: 0.2, r: 0.072, col: ice, build: (s, e) => fan(s, ice2, [[0, 0.065, 0], [...e]], [[0, 0.18, 0], [0, 0.11, e[2]], [0, -0.07, e[2] - 0.05]], { scallop: 0.22, rib: dark }) },
    ], [0, -0.05, -1]);
    R.info = { anim: 'eel', h: 0.7, tail };
    return R;
  },

  // ── g: Buz Salyangozu — parlak deniz tavşanı mantosu ve kristal buz uçlu ışıldayan seratalar ──
  g: () => {
    const lil = 0x9c76ea, lil2 = 0xccafff, stripe = 0xfff6ff, skirt = 0x7654d2, tipC = 0xa2f6ff, orange = 0xff9a36;
    const R = new Rig('buzsalyangoz', M.SCALE);
    R.part('body', [0, 0.2, 0], 'root', (s) => {
      fish(s, lil, -0.55, 0.42, 0.04, 0.305, 0.205, [[0, 0.12], [0.2, 0.72], [0.55, 1], [0.85, 0.9], [1, 0.52]], { finish: 0.38, mat: M.SCALE });
      fish(s, skirt, -0.52, 0.41, -0.08, 0.43, 0.064, [[0, 0.22], [0.3, 0.92], [0.7, 1], [1, 0.62]], { dy: (t) => sin(t * 22) * 0.015, mat: M.FIN });
      fish(s, stripe, -0.45, 0.4, 0.205, 0.054, 0.042, [[0, 0.2], [0.5, 1], [1, 0.5]], { finish: 0.6, mat: M.EYE });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.132, 0.125, 0.365, 0.064, sd, { iris: 0x3a2a84, browCol: skirt, angry: 0.85 });
      s.line(0x3a1a4a, 0.015, [[-0.085, -0.02, 0.425], [0, -0.042, 0.445], [0.085, -0.02, 0.425]]);
      for (const sd of [-1, 1]) limb(s, lil2, [[sd * 0.1, -0.06, 0.38, 0.032], [sd * 0.21, -0.1, 0.51, 0.012]], { mat: M.SCALE });
    });
    R.part('head', [0, 0.38, 0.28], 'root', (s) => {
      for (const sd of [-1, 1]) {
        limb(s, orange, [[sd * 0.06, 0, 0, 0.038], [sd * 0.105, 0.18, 0.06, 0.032], [sd * 0.125, 0.27, 0.085, 0.008]], { mat: M.SCALE });
        for (let i = 0; i < 5; i++) s.oval(0xffd890, 0.009, sd * (0.072 + i * 0.011), 0.05 + i * 0.042, 0.018 + i * 0.014, 0.032, 0.012, { mat: M.EYE });
      }
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'ceraL' : 'ceraR', [sd * 0.08, 0.38, -0.05], 'root', (s) => {
      for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) {
        const z = 0.24 - i * 0.09, x = sd * (0.03 + j * 0.105), len = 0.27 - Math.abs(i - 3) * 0.025 - j * 0.04;
        const d = [sd * (0.35 + j * 0.32), 1, -0.15];
        limb(s, lil2, [[x, 0, z, 0.042], [x + d[0] * len * 0.5, d[1] * len * 0.5, z + d[2] * len * 0.5, 0.034], [x + d[0] * len * 0.85, d[1] * len * 0.85, z + d[2] * len * 0.85, 0.029]], { mat: M.SCALE });
        spike(s, tipC, [x + d[0] * len * 0.82, d[1] * len * 0.82, z + d[2] * len * 0.82], d, 0.115, 0.032, { finish: 1, mat: M.ICE });
      }
    }, (s) => {
      for (let i = 0; i < 7; i += 2) {
        const z = 0.24 - i * 0.09, len = 0.27 - Math.abs(i - 3) * 0.025;
        s.stud(0x98ffff, sd * (0.03 + 0.35 * len * 0.95), len * 0.98, z - 0.15 * len * 0.95, 0.022, 0.028, 0.022);
      }
    });
    R.info = { anim: 'slug', h: 0.9 };
    return R;
  },

  // ── s: Kemik Balık — çatlaklı eski kemik iskelet, zümrüt hayalet gözleri ve parçalanmış yüzgeç ──
  s: () => {
    const bone = 0xf0e8d0, bone2 = 0xc6b894, hole = 0x16101c, fin = 0x627c78, glow = 0x7eff9c;
    const R = new Rig('kemikbalik', M.STONE);
    R.part('body', [0, 0.56, 0], 'root', (s) => {
      limb(s, bone, Array.from({ length: 10 }, (_, i) => [0, sin(i * 0.5) * 0.02, -0.56 + i * 0.072, 0.038]), { finish: 0.3, mat: M.STONE });
      for (let i = 0; i < 9; i++) {
        const z = -0.52 + i * 0.075;
        s.stud(bone2, 0, sin(i * 0.5) * 0.02, z, 0.052, 0.05, 0.032, { mat: M.STONE });
        if (i % 2 === 0) spike(s, bone2, [0, 0.025, z], [0, 1, -0.32], 0.195 - i * 0.011, 0.022, { mat: M.STONE });
      }
      for (let i = 0; i < 6; i++) {
        const z = -0.28 + i * 0.075, rw = 0.215 - Math.abs(i - 2) * 0.02;
        s.line(bone, 0.02, Array.from({ length: 15 }, (_, j) => { const a = -2.55 + j * 5.1 / 14; return [rw * sin(a), -0.02 - (1 - cos(a)) * 0.125 + 0.01, z + 0.01 * cos(a)]; }), { mat: M.STONE });
      }
      fan(s, fin, [[0, 0.03, -0.44], [0, 0.03, -0.1]], [[0, 0.32, -0.52], [0, 0.27, -0.31], [0, 0.29, -0.14]], { scallop: 0.52, rib: bone2 });
    }, (s) => {
      // Göğüs kafesi içinde ürkütücü yeşil ruh çekirdeği
      s.stud(glow, 0, -0.04, -0.1, 0.055, 0.065, 0.09);
    });
    R.part('head', [0, 0.02, 0.1], 'body', (s) => {
      limb(s, bone, [[0, 0.02, -0.02, 0.205, 0.205], [0, 0.04, 0.14, 0.215, 0.185], [0, 0.02, 0.3, 0.145, 0.105], [0, -0.02, 0.41, 0.062, 0.052]], { finish: 0.28, mat: M.STONE });
      for (const sd of [-1, 1]) {
        s.stud(hole, sd * 0.12, 0.082, 0.175, 0.084, 0.088, 0.052, { mat: M.STONE });
        s.oval(bone2, 0.016, sd * 0.12, 0.082, 0.205, 0.082, 0.086, { mat: M.STONE });
        s.line(bone2, 0.014, [[sd * 0.205, -0.05, 0.05], [sd * 0.165, -0.085, 0.2], [sd * 0.1, -0.06, 0.3]], { mat: M.STONE });
      }
      s.stud(hole, 0, -0.01, 0.39, 0.032, 0.022, 0.022, { mat: M.STONE });
      teeth(s, bone, [-0.115, -0.06, 0.28], [0.115, -0.06, 0.28], 7, 0.064, 0.015, -1, 0.12);
      spike(s, bone2, [0, 0.205, 0.05], [0, 1, -0.6], 0.195, 0.032, { mat: M.STONE });
    }, (s) => {
      for (const sd of [-1, 1]) { s.stud(glow, sd * 0.12, 0.082, 0.205, 0.038, 0.038, 0.024); s.stud(0xe8fff0, sd * 0.12, 0.082, 0.218, 0.018, 0.018, 0.012); }
    });
    R.part('jaw', [0, -0.1, 0.12], 'head', (s) => {
      limb(s, bone, [[0, 0, 0, 0.145, 0.054], [0, -0.02, 0.225, 0.084, 0.032]], { mat: M.STONE });
      teeth(s, bone, [-0.085, 0.022, 0.14], [0.085, 0.022, 0.14], 5, 0.054, 0.014, 1, 0.1);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.13, 0.5, 0.0], 'root', (s) => {
        limb(s, bone, [[0, 0, 0, 0.038], [sd * 0.05, -0.25, 0.04, 0.032], [sd * 0.05, -0.46, 0.06, 0.026]], { mat: M.STONE });
        s.stud(bone2, sd * 0.05, -0.25, 0.04, 0.048, 0.048, 0.048, { mat: M.STONE });
        for (let k = 0; k < 3; k++) spike(s, bone, [sd * 0.05, -0.48, 0.06], [(k - 1) * 0.4, -0.15, 1], 0.13, 0.022, { mat: M.STONE });
        fan(s, fin, [[0, 0, 0], [sd * 0.05, -0.25, 0.04]], [[sd * 0.11, -0.05, -0.13], [sd * 0.13, -0.28, -0.09]], { scallop: 0.42 });
      });
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.2, 0.5, 0.08], 'root', (s) => {
        limb(s, bone, [[0, 0, 0, 0.032], [sd * 0.12, -0.15, 0.06, 0.026], [sd * 0.14, -0.28, 0.1, 0.022]], { mat: M.STONE });
        for (let k = 0; k < 3; k++) spike(s, bone, [sd * 0.14, -0.29, 0.1], [sd * 0.2, -1, (k - 1) * 0.5], 0.085, 0.016, { mat: M.STONE });
        if (sd > 0) {
          limb(s, bone, [[0.14, -0.32, -0.06, 0.032], [0.14, -0.32, 0.26, 0.032]], { mat: M.STONE });
          for (const z of [-0.07, 0.27]) for (const y of [-0.29, -0.35]) s.stud(bone, 0.14, y, z, 0.038, 0.038, 0.038, { mat: M.STONE });
        }
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0, -0.55], [{
      l: 0.12, r: 0.032, col: bone,
      build: (s, e) => fan(s, fin, e, [[0, e[1] + 0.24, e[2] - 0.13], [0, e[1] + 0.04, e[2] - 0.06], [0, e[1] - 0.2, e[2] - 0.13]], { scallop: 0.56, rib: bone2 }),
    }]);
    R.info = { anim: 'biped', h: 1.05, tail };
    return R;
  },

  // ── h: Sis Yılanı — yarı saydam Fresnel hayalet deniz ejderi, ışıldayan omurga ──
  h: () => {
    const g1 = 0xc6f8ff, g2 = 0x86e0f6, mane = 0x6c8cff;
    const R = new Rig('sisyilan', M.FIN);
    R.part('body', [0, 0.72, 0.15], 'root', (s) => {
      limb(s, g1, [[0, 0, -0.12, 0.175, 0.165], [0, 0.02, 0.08, 0.185, 0.155], [0, 0.0, 0.24, 0.135, 0.105], [0, -0.03, 0.37, 0.082, 0.062]]);
      s.line(0x1a2a48, 0.017, [[-0.1, -0.06, 0.32], [0, -0.072, 0.385], [0.1, -0.06, 0.32]]);
      teeth(s, K.white, [-0.082, -0.06, 0.3], [0.082, -0.06, 0.3], 6, 0.044, 0.011, -1, 0.1);
      for (const sd of [-1, 1]) {
        limb(s, g2, [[sd * 0.1, 0.12, 0.0, 0.032], [sd * 0.23, 0.29, -0.12, 0.022], [sd * 0.32, 0.36, -0.27, 0.004]]);
        fan(s, mane, [[sd * 0.12, 0.1, 0.05], [sd * 0.14, 0.06, -0.12]], [[sd * 0.34, 0.22, 0.0], [sd * 0.42, 0.06, -0.14], [sd * 0.32, -0.06, -0.23]], { scallop: 0.42 });
        limb(s, g2, [[sd * 0.1, -0.05, 0.3, 0.014], [sd * 0.23, -0.17, 0.37, 0.009], [sd * 0.32, -0.12, 0.46, 0.003]]);
      }
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0x98ffff, sd * 0.105, 0.075, 0.18, 0.052, 0.062, 0.035);
      s.stud(0xb8d8ff, 0, 0.02, 0.06, 0.07, 0.07, 0.12);
    }, true);
    const segs = [0.155, 0.145, 0.132, 0.112, 0.092, 0.072].map((r, i) => ({
      l: 0.2, r, col: i % 2 ? g1 : g2, ghost: true,
      build: (s, e) => fan(s, mane, [[0, r * 0.8, 0], [e[0], e[1] + r * 0.7, e[2]]], [[0, r + 0.14, 0], [e[0], e[1] + r + 0.1, e[2]]], { scallop: 0.5 }),
      glow: i % 2 === 0 ? (s) => s.stud(0x90e8ff, 0, 0, -0.08, r * 0.45, r * 0.45, 0.07) : null,
    }));
    const tail = chain(R, 'tail', 'body', [0, -0.05, -0.12], segs, [0, -0.7, -0.6], { droop: -0.35 });
    for (const nm of tail) R.bones[nm].traverse((m) => { if (m.isMesh && m.name.endsWith('_m')) { m.material = R.bones.body.children[0].material; m.castShadow = false; } });
    R.info = { anim: 'serpent', h: 1.1, tail };
    return R;
  },

  // ── l: Fener Balığı — derin deniz zırhlı başı, parlak HDR fener yemi ve yan ışıldak benekleri ──
  l: () => {
    const navy = 0x22305a, navy2 = 0x3b4d82, dark = 0x101830;
    const R = new Rig('fenerbalik', M.SCALE);
    R.part('body', [0, 0.5, 0], 'root', (s) => {
      body(s, navy, -0.45, 0.9, 0.465, 0.445, [[0, 0.03], [0.1, 0.62], [0.3, 0.95], [0.55, 1], [0.8, 0.87], [0.95, 0.46], [1, 0.03]], { steps: 14, finish: 0.32, mat: M.SCALE });
      dots(s, navy2, 44, (u, v) => { const a = u * tau, y = -0.35 + v * 0.75; const k = Math.sqrt(Math.max(0, 1 - Math.pow(y / 0.45, 2))); const p = [sin(a) * 0.465 * k, y, cos(a) * 0.445 * k]; return p[2] > 0.25 && y < 0.25 && y > -0.35 ? null : p; }, 0.042, { seed: 91, mat: M.STONE });
      s.stud(0x7e2234, 0, -0.14, 0.325, 0.325, 0.165, 0.125, { mat: M.SKIN });
      for (let i = -5; i <= 5; i++) {
        spike(s, K.white, [i * 0.052, 0.0 - Math.abs(i) * 0.008, 0.405 - Math.abs(i) * 0.012], [i * 0.08, -1, 0.36], 0.11 - Math.abs(i) * 0.005, 0.017, { bend: -0.08, finish: 0.95, mat: M.EYE });
        spike(s, K.white, [i * 0.052, -0.27 + Math.abs(i) * 0.006, 0.385 - Math.abs(i) * 0.012], [i * 0.08, 1, 0.46], 0.13 - Math.abs(i) * 0.006, 0.018, { bend: 0.08, finish: 0.95, mat: M.EYE });
      }
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.175, 0.205, 0.335, 0.08, sd, { iris: 0xffd040, browCol: dark, angry: 1.15 });
        gills(s, dark, sd * 0.44, 0.02, -0.05, sd, 3, 0.15, 0.05, navy2);
      }
      // Boğumlu fener oltası + pirinç halka
      limb(s, dark, [[0, 0.42, -0.05, 0.034], [0, 0.67, 0.05, 0.027], [0, 0.69, 0.31, 0.02], [0, 0.57, 0.45, 0.016]], { mat: M.STONE });
      fan(s, navy2, [[0, 0.4, -0.1], [0, 0.3, -0.35]], [[0, 0.58, -0.2], [0, 0.5, -0.44]], { scallop: 0.32, rib: dark });
      fan(s, navy2, [[0, 0.06, -0.42], [0, -0.1, -0.42]], [[0, 0.28, -0.72], [0, 0.0, -0.68], [0, -0.24, -0.7]], { rib: dark, scallop: 0.38 });
    }, (s) => {
      // Parlak HDR fener ampulü + biyolüminesans yan hat noktaları
      s.stud(0xfff6a8, 0, 0.53, 0.475, 0.082, 0.082, 0.082);
      s.stud(0xa8f8ff, 0, 0.53, 0.475, 0.04, 0.04, 0.04);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * tau;
        s.line(0x98f2ff, 0.008, [[0, 0.47, 0.475], [cos(a) * 0.06, 0.4, 0.475 + sin(a) * 0.06]]);
      }
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) s.stud(0x70e8ff, sd * 0.44, -0.05 + sin(i) * 0.06, 0.14 - i * 0.12, 0.018, 0.018, 0.018);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.42, 0.42, 0.05], 'root', (s) =>
      fan(s, navy2, [0, 0, 0], [[sd * 0.13, 0.11, -0.02], [sd * 0.26, 0.0, -0.06], [sd * 0.15, -0.13, -0.05]], { rib: dark, scallop: 0.36 }));
    R.info = { anim: 'float', h: 0.95 };
    return R;
  },

  // ── j: Diken Yavrusu — parlak pullu, turuncu sırt dikenli yavru deniz ejderi ──
  j: () => {
    const tl = 0x2a9888, tl2 = 0x70dab8, belly = 0xf6e8b2, sp = 0xff8636, dark = 0x15443e;
    const R = new Rig('dikenyavru', M.SCALE);
    R.part('body', [0, 0.18, 0], 'root', (s) => {
      body(s, tl, -0.02, 0.32, 0.225, 0.205, [[0, 0.7], [0.3, 1], [0.7, 0.92], [1, 0.55]], { steps: 10, finish: 0.25, mat: M.SCALE });
      body(s, belly, 0.02, 0.24, 0.155, 0.084, [[0, 0.5], [0.4, 1], [1, 0.6]], { z: 0.15, steps: 5, mat: M.SKIN });
      for (const y of [0.08, 0.15, 0.21]) s.line(0xdcc888, 0.008, [[-0.12, y, 0.21], [0, y, 0.23], [0.12, y, 0.21]], { mat: M.STONE });
      for (let i = 0; i < 4; i++) spike(s, sp, [0, 0.09 + i * 0.072, -0.185 + i * 0.01], [0, 0.6, -1], 0.09, 0.026, { root: dark, mat: M.STONE });
    });
    R.part('head', [0, 0.28, 0.04], 'body', (s) => {
      body(s, tl, 0, 0.3, 0.205, 0.195, [[0, 0.6], [0.3, 1], [0.7, 0.9], [1, 0.1]], { steps: 10, finish: 0.25, mat: M.SCALE });
      limb(s, tl, [[0, 0.1, 0.12, 0.135, 0.084], [0, 0.08, 0.245, 0.094, 0.062]], { mat: M.SCALE });
      s.line(dark, 0.013, [[-0.082, 0.05, 0.245], [0, 0.03, 0.295], [0.082, 0.05, 0.245]]);
      teeth(s, K.white, [-0.042, 0.052, 0.285], [0.042, 0.052, 0.285], 2, 0.034, 0.011, -1);
      for (const sd of [-1, 1]) { monsterEye(s, sd * 0.082, 0.192, 0.145, 0.074, sd, { iris: 0xffc440, browCol: dark, angry: 0.32 }); s.stud(dark, sd * 0.03, 0.12, 0.315, 0.011, 0.009, 0.009); }
      for (let i = 0; i < 3; i++) spike(s, sp, [0, 0.285 - i * 0.05, -0.02 - i * 0.072], [0, 1, -0.5], 0.09, 0.026, { root: dark, mat: M.STONE });
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.2, 0.22, 0.06], 'body', (s) => { limb(s, tl, [[0, 0, 0, 0.042], [sd * 0.05, -0.08, 0.05, 0.032]], { mat: M.SCALE }); claws(s, K.white, [sd * 0.05, -0.1, 0.07], [0, -0.4, 1], 3, 0.04, 0.011, 0.02); });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.1, 0.18, 0], 'root', (s) => { limb(s, tl, [[0, 0, 0, 0.072], [0, -0.1, 0.02, 0.062], [0, -0.15, 0.04, 0.052]], { mat: M.SCALE }); s.stud(tl2, 0, -0.16, 0.08, 0.064, 0.026, 0.084, { mat: M.SCALE }); claws(s, K.white, [0, -0.16, 0.15], [0, 0, 1], 3, 0.034, 0.011, 0.03); });
    }
    const tail = chain(R, 'tail', 'body', [0, 0.04, -0.18], [{ l: 0.12, r: 0.072, col: tl }, { l: 0.12, r: 0.048, col: tl, build: (s, e) => spike(s, sp, e, [0, 0.3, -1], 0.09, 0.032, { root: dark, mat: M.STONE }) }], [0, -0.4, -1]);
    R.info = { anim: 'biped', h: 0.65, tail };
    return R;
  },

  // ── e: Harpi Yavrusu — fırtına tüyü katmanlı, çatlak yumurta kabuklu dalış civcivi ──
  e: () => {
    const fluff = 0x9aa6c8, fluff2 = 0xdce2f4, beak = 0xffb22a, dark = 0x282e4e;
    const R = new Rig('harpiyavru', M.CLOTH);
    R.part('body', [0, 0.3, 0], 'root', (s) => {
      s.stud(fluff, 0, 0, 0, 0.275, 0.265, 0.255, { n: 26, m: 16, mat: M.CLOTH });
      s.stud(fluff2, 0, -0.04, 0.1, 0.195, 0.185, 0.165, { n: 20, m: 14, mat: M.CLOTH });
      dots(s, fluff2, 28, (u, v) => { const a = u * tau, y = -0.2 + v * 0.4; const k = Math.sqrt(Math.max(0, 1 - Math.pow(y / 0.26, 2))); return [sin(a) * 0.275 * k, y, cos(a) * 0.255 * k]; }, 0.052, { seed: 101, flat: 0.5, mat: M.CLOTH });
      limb(s, beak, [[0, 0.04, 0.22, 0.072, 0.052], [0, 0.0, 0.335, 0.036, 0.026], [0, -0.052, 0.38, 0.006, 0.006]], { finish: 0.8, mat: M.EYE });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.102, 0.102, 0.195, 0.068, sd, { iris: 0xff4636, browCol: dark, angry: 0.85 });
      for (let i = 0; i < 3; i++) spike(s, 0x466aff, [(i - 1) * 0.052, 0.22, 0.0], [(i - 1) * 0.5, 1, -0.4], 0.135, 0.022, { mat: M.FIN });
      // Zikzak kenarlı porselen yumurta kabuğu kaskı
      s.grid(0xfffaf0, 18, 4, (u, v) => { const a = u * tau, b = v * 0.52; return [sin(a) * 0.205 * sin(b + 0.58), 0.16 + cos(b + 0.58) * 0.125 + (v === 1 ? sin(a * 7) * 0.026 : 0), cos(a) * 0.195 * sin(b + 0.58) - 0.04]; }, true, false, 0.55, 0.2, M.EYE);
    }, (s) => {
      for (let i = 0; i < 3; i++) s.stud(0x78c8ff, (i - 1) * 0.095, 0.34, -0.04, 0.018, 0.02, 0.018);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.24, 0.32, -0.02], 'root', (s) => fan(s, fluff, [0, 0, 0], [[sd * 0.17, 0.11, 0.02], [sd * 0.28, 0.0, -0.06], [sd * 0.15, -0.11, -0.08]], { rib: fluff2, scallop: 0.42 }));
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.08, 0.08, 0], 'root', (s) => { limb(s, beak, [[0, 0, 0, 0.024], [0, -0.07, 0.02, 0.019]], { mat: M.EYE }); claws(s, beak, [0, -0.08, 0.03], [0, -0.2, 1], 3, 0.044, 0.011, 0.025); });
    }
    R.info = { anim: 'bird', h: 0.6 };
    return R;
  },

  // ── o: Patlak — gerçek dövme demir/perçinli deniz mayını bombası + HDR kıvılcım fitili ──
  o: () => {
    const iron = 0x383c4a, iron2 = 0x5c6274, rivet = 0xb4bcc8, dark = 0x181a22;
    const R = new Rig('patlak', M.METAL);
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      s.stud(iron, 0, 0, 0, 0.325, 0.315, 0.315, { n: 30, m: 18, finish: 0.85, mat: M.METAL });
      // Perçinli ağır ekvator kaynak kuşağı
      ironBand(s, iron2, rivet, 0, 0.325, 0.028, 16);
      for (let i = 0; i < 24; i++) {
        const a = i * 2.39996, y = 1 - (i + 0.5) / 12, rr = Math.sqrt(Math.max(0, 1 - y * y));
        const nx = cos(a) * rr, nz = sin(a) * rr;
        if (nz > 0.5 && y > -0.4 && y < 0.5) continue;
        spike(s, iron2, [nx * 0.295, y * 0.295, nz * 0.295], [nx, y, nz], 0.11, 0.034, { root: rivet, finish: 0.9, mat: M.METAL });
      }
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.112, 0.062, 0.245, 0.078, sd, { iris: 0xff3624, browCol: dark, angry: 1.35 });
      grin(s, 0.115, -0.08, 0.285, { col: dark, n: 5, len: 0.038 });
      // Pirinç fitil yakası ve örgülü halat fitil
      body(s, K.brass, 0.265, 0.09, 0.078, 0.078, [[0, 1], [0.8, 1.05], [1, 0.88]], { steps: 3, finish: 1, mat: M.METAL });
      limb(s, 0xc9a26b, [[0, 0.34, 0, 0.02], [0.03, 0.41, 0.02, 0.017], [0.05, 0.45, 0.0, 0.014]], { mat: M.CLOTH });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xff4228, sd * 0.11, 0.06, 0.31, 0.024, 0.024, 0.014);
    });
    R.part('fuse', [0.05, 0.85, 0.0], 'root', null, (s) => {
      s.stud(0xfff6b0, 0, 0, 0, 0.048, 0.048, 0.048);
      s.stud(0xff8418, 0, 0, 0, 0.082, 0.082, 0.082);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.13, 0.12, 0], 'root', (s) => {
      limb(s, dark, [[0, 0, 0, 0.042], [0, -0.08, 0.02, 0.036]], { mat: M.METAL });
      s.stud(iron2, 0, -0.1, 0.05, 0.074, 0.032, 0.095, { finish: 0.85, mat: M.METAL });
    });
    R.info = { anim: 'biped', h: 0.75 };
    return R;
  },

  // ── u: Mor Çamurcuk — ıslak mor deniz hıyarı, parlak lila dokunaç tacı ──
  u: () => {
    const pur = 0x7632c8, pur2 = 0xac6eff, spot = 0xffd6ff, dark = 0x361666;
    const R = new Rig('morcamur', M.SCALE);
    R.part('body', [0, 0.2, 0], 'root', (s) => {
      const UP = [[0, 0.76], [0.25, 1], [0.6, 0.96], [0.85, 0.76], [1, 0.26]];
      body(s, pur, -0.02, 0.5, 0.305, 0.275, UP, { steps: 12, finish: 0.42, mat: M.SCALE, warp: (p, a, v) => [p[0] * (1 + sin(v * 14) * 0.035), p[1], p[2] * (1 + sin(v * 14) * 0.035), p[3]] });
      dots(s, pur2, 34, (u, v) => onBody(-0.02, 0.5, 0.305, 0.275, UP, u * tau, 0.1 + v * 0.75, 1), 0.042, { seed: 111, flat: 0.8, mat: M.SCALE });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.102, 0.345, 0.225, 0.074, sd, { iris: 0xffe44a, browCol: dark, angry: 1.05 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau;
        limb(s, pur2, [[cos(a) * 0.05, 0.46, sin(a) * 0.05, 0.032], [cos(a) * 0.145, 0.57, sin(a) * 0.145, 0.022], [cos(a) * 0.18, 0.53, sin(a) * 0.18, 0.009]], { mat: M.SCALE });
      }
      s.line(dark, 0.015, [[-0.082, 0.2, 0.265], [0, 0.17, 0.285], [0.082, 0.2, 0.265]]);
    }, (s) => {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * tau; s.stud(spot, cos(a) * 0.18, 0.53, sin(a) * 0.18, 0.022, 0.022, 0.022); }
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.12, 0.2, 0.02], 'root', (s) => {
      limb(s, pur, [[0, 0, 0, 0.082], [0, -0.1, 0.02, 0.068], [0, -0.17, 0.04, 0.052]], { mat: M.SCALE });
      for (let k = 0; k < 3; k++) s.stud(pur2, (k - 1) * 0.042, -0.19, 0.092, 0.032, 0.026, 0.042, { mat: M.SCALE });
    });
    R.info = { anim: 'biped', h: 0.7 };
    return R;
  },

  // ── f: Alev Topu — katmanlı HDR plazma koru, kıvrılan alev dilleri ve köz taç ──
  f: () => {
    const R = new Rig('alevtopu', M.EYE);
    R.part('body', [0, 0.32, 0], 'root', null, (s) => {
      s.stud(0xff5e12, 0, 0, 0, 0.275, 0.275, 0.275, { n: 22, m: 14 });
      s.stud(0xffd044, 0, 0.02, 0.06, 0.21, 0.21, 0.21, { n: 18, m: 12 });
      s.stud(0xfff8c8, 0, 0.03, 0.09, 0.13, 0.13, 0.13, { n: 14, m: 10 });
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * tau;
        spike(s, i % 2 ? 0xff7e1e : 0xffdc50, [cos(a) * 0.145, 0.08, sin(a) * 0.145], [cos(a) * 0.45, 1, sin(a) * 0.45], 0.33 - (i % 3) * 0.055, 0.105, { bend: 0.1 });
      }
      for (const sd of [-1, 1]) { s.stud(K.white, sd * 0.085, 0.05, 0.23, 0.058, 0.068, 0.032); s.stud(K.ink, sd * 0.075, 0.04, 0.258, 0.028, 0.036, 0.016); }
      s.stud(0x6e1408, 0, -0.075, 0.25, 0.064, 0.034, 0.022);
    });
    R.info = { anim: 'flame', h: 0.65 };
    return R;
  },

  // ── X: Batık Fener — küflü bronz kafesli, midyeli, şiddetli yeşil HDR hayalet fener canavarı ──
  X: () => {
    const bronze = 0x384c3a, bronze2 = 0x627852, rust = 0x7c4a28, glowC = 0xbcff58;
    const R = new Rig('batikfener', M.METAL);
    R.part('body', [0, 0.65, 0], 'root', (s) => {
      const FP = [[0, 0.36], [0.12, 0.82], [0.4, 1], [0.7, 0.92], [0.9, 0.56], [1, 0.05]];
      body(s, bronze, -0.55, 1.05, 0.585, 0.555, FP, { steps: 14, finish: 0.72, mat: M.METAL });
      // Alt ve üst ağır perçinli pirinç fener çerçeveleri
      ironBand(s, bronze2, K.gold, -0.42, 0.49, 0.032, 12);
      ironBand(s, bronze2, K.gold, 0.36, 0.44, 0.032, 12);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau + 0.2;
        s.line(bronze2, 0.034, Array.from({ length: 8 }, (_, j) => {
          const t = 0.05 + j * 0.13;
          const p = onBody(-0.55, 1.05, 0.605, 0.575, FP, a, t, 1.0);
          return p;
        }), { finish: 0.9, mat: M.METAL });
      }
      barnacles(s, 14, (u, v) => onBody(-0.55, 1.05, 0.58, 0.55, FP, u * tau, 0.15 + v * 0.68, 1.01), 0.052, { seed: 125 });
      dots(s, 0x265c28, 22, (u, v) => onBody(-0.55, 1.05, 0.57, 0.54, FP, u * tau, 0.12 + v * 0.72, 1.0), 0.07, { seed: 121, flat: 0.4, mat: M.STONE });
      dots(s, rust, 16, (u, v) => onBody(-0.55, 1.05, 0.58, 0.55, FP, u * tau, 0.15 + v * 0.7, 1.0), 0.052, { seed: 131, flat: 0.3, mat: M.STONE });
      teeth(s, 0xddd4b4, [-0.37, -0.12, 0.49], [0.37, -0.12, 0.49], 9, 0.17, 0.036, -1, 0.25);
      teeth(s, 0xddd4b4, [-0.31, -0.39, 0.45], [0.31, -0.39, 0.45], 7, 0.15, 0.032, 1, 0.22);
      for (const sd of [-1, 1]) {
        brow(s, rust, sd * 0.22, 0.31, 0.47, sd, 0.19, 0.054, 1.25, M.METAL);
        fan(s, bronze2, [sd * 0.51, 0.0, -0.1], [[sd * 0.78, 0.32, -0.2], [sd * 0.94, 0.0, -0.32], [sd * 0.78, -0.32, -0.2]], { scallop: 0.52, rib: rust });
      }
      limb(s, bronze2, [[0, 0.48, -0.1, 0.054], [0, 0.87, 0.0, 0.044], [0, 0.97, 0.31, 0.032], [0, 0.83, 0.49, 0.028]], { finish: 0.8, mat: M.METAL });
      body(s, bronze2, 0.62, 0.13, 0.13, 0.13, [[0, 0.6], [0.5, 1], [1, 0.3]], { z: 0.5, steps: 4, finish: 0.9, mat: M.METAL });
    }, (s) => {
      s.stud(glowC, 0, -0.25, 0.41, 0.36, 0.15, 0.11);
      for (const sd of [-1, 1]) { s.stud(glowC, sd * 0.22, 0.185, 0.47, 0.13, 0.098, 0.064); s.stud(0x182808, sd * 0.2, 0.175, 0.515, 0.052, 0.062, 0.032); }
      s.stud(0xfffca8, 0, 0.7, 0.5, 0.11, 0.11, 0.11);
    });
    R.part('armL', [-0.55, 0.65, 0], 'root', (s) => fan(s, 0x6c946c, [0, 0, 0], [[-0.27, 0.16, -0.05], [-0.38, -0.1, -0.11], [-0.16, -0.32, -0.05]], { scallop: 0.52 }), null, true);
    R.part('armR', [0.55, 0.65, 0], 'root', (s) => fan(s, 0x6c946c, [0, 0, 0], [[0.27, 0.16, -0.05], [0.38, -0.1, -0.11], [0.16, -0.32, -0.05]], { scallop: 0.52 }), null, true);
    R.info = { anim: 'ghost', h: 1.4 };
    return R;
  },

  // ── q: Ruh Balığı — spektral Fresnel gövde ve parlayan HDR ruh çekirdeği ──
  q: () => {
    const R = new Rig('ruhbalik', M.FIN);
    R.part('body', [0, 0.28, 0], 'root', (s) => {
      fish(s, 0xc4ffe4, -0.25, 0.25, 0, 0.175, 0.205, [[0, 0.2], [0.4, 0.96], [0.8, 1], [1, 0.5]]);
      fan(s, 0x8effce, [[0, 0.04, -0.22], [0, -0.04, -0.22]], [[0, 0.24, -0.44], [0, 0.0, -0.36], [0, -0.22, -0.46]], { scallop: 0.52 });
      fan(s, 0x8effce, [[0, 0.16, 0.05], [0, 0.15, -0.12]], [[0, 0.32, 0.0], [0, 0.28, -0.17]], { scallop: 0.42 });
    }, (s) => {
      s.stud(0xd4ffef, 0, 0.02, 0.0, 0.09, 0.1, 0.11);
      for (const sd of [-1, 1]) s.stud(0x145a3e, sd * 0.072, 0.052, 0.185, 0.046, 0.056, 0.032);
      s.stud(0x145a3e, 0, -0.07, 0.225, 0.042, 0.026, 0.022);
    }, true);
    R.info = { anim: 'wisp', h: 0.55 };
    return R;
  },

  // ── z: Altın Denizatı — gerçek altın IBL yansımalı kraliyet denizat ve mücevher taç ──
  z: () => {
    const gold = 0xffc438, gold2 = 0xffe894, dark = 0x8a5a10;
    const R = new Rig('altindenizati', M.METAL);
    R.part('body', [0, 0.1, 0], 'root', (s) => {
      limb(s, gold, [[0, 0.35, -0.02, 0.125], [0, 0.55, 0.04, 0.155], [0, 0.72, 0.02, 0.135], [0, 0.86, -0.04, 0.105]], { finish: 1, mat: M.METAL });
      for (let i = 0; i < 7; i++) s.oval(gold2, 0.014, 0, 0.35 + i * 0.082, 0.03 + sin(i) * 0.01, 0.126, 0.032, { finish: 1, mat: M.METAL });
      limb(s, gold, [[0, 0.35, -0.02, 0.105], [0, 0.18, -0.06, 0.074], [0, 0.06, 0.02, 0.054], [0, 0.08, 0.125, 0.038], [0, 0.175, 0.125, 0.022]], { finish: 1, mat: M.METAL });
      limb(s, gold, [[0, 0.88, 0.0, 0.084], [0, 0.88, 0.165, 0.038], [0, 0.86, 0.29, 0.034]], { finish: 1, mat: M.METAL });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.062, 0.925, 0.052, 0.048, sd, { iris: 0x268cff });
      for (let i = 0; i < 5; i++) spike(s, gold2, [(i - 2) * 0.032, 0.985, -0.06], [(i - 2) * 0.3, 1, -0.2], 0.09, 0.017, { finish: 1, mat: M.METAL });
      fan(s, gold2, [[0, 0.45, -0.12], [0, 0.65, -0.12]], [[0, 0.42, -0.3], [0, 0.6, -0.33], [0, 0.74, -0.22]], { rib: dark, scallop: 0.42 });
    }, (s) => {
      // Kraliyet tacında parlayan yakut & elmas uçları
      s.stud(0xff3858, 0, 1.04, -0.02, 0.022, 0.022, 0.022);
      s.stud(0xfff4a8, 0, 0.6, -0.24, 0.025, 0.025, 0.025);
    });
    R.part('bubble', [0, 0.55, 0.32], 'root', (s) => s.stud(0xdcf8ff, 0, 0, 0, 0.225, 0.225, 0.225, { n: 22, m: 14, finish: 1, mat: M.EYE }), null, true);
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
