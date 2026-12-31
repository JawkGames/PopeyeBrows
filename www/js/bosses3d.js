// Beş boss (Ultra PBR başyapıt modeller):
// Diken Ejder, Topçu Taşbalık, Fırtına İkizleri, Hortum İkizleri, Taş Devler.
// Gerçek PBR yüzey dokuları (pul, kaya, metal, buz, zar, parlak kornea), deniz palamudu,
// zırh plakaları, perçinli pirinç top ve HDR parlayan antik rün/kor detayları.
import {
  Rig, K, M, body, limb, sin, cos, pi, tau,
  fan, spike, teeth, dots, barnacles, plate, coralBranch, ironBand,
  onBody, gills, brow, chain, claws, monsterEye, lerp,
} from './deniz.js';
import { fish, grin } from './enemies3d.js';

const BOSSES = [
  // ── 1. Diken Ejder (10. bölüm) — zırh plakalı, parlayan ateş boğazlı dev derin deniz ejderi ──
  () => {
    const tl = 0x207e6c, tl2 = 0x3eb89e, belly = 0xf2dea2, sp = 0xff7626, sp2 = 0xffc64a, dark = 0x0d342e;
    const R = new Rig('dikenejder', M.SCALE);
    R.part('body', [0, 1.15, -0.2], 'root', (s) => {
      fish(s, tl, -1.22, 1.02, 0, 0.96, 0.79, [[0, 0.45], [0.25, 0.93], [0.55, 1], [0.85, 0.91], [1, 0.64]], { finish: 0.28, mat: M.SCALE });
      fish(s, belly, -0.96, 0.92, -0.38, 0.73, 0.43, [[0, 0.4], [0.4, 1], [1, 0.76]], { mat: M.SKIN });
      // Karın zırh şeritleri
      for (let i = 0; i < 10; i++) s.line(0xd4b876, 0.022, Array.from({ length: 9 }, (_, j) => { const a = (j / 8 - 0.5) * 1.95; return [sin(a) * 0.73, -0.38 - cos(a) * 0.41 + 0.06, -0.84 + i * 0.19]; }), { mat: M.STONE });
      // Yan zırh osteoderm plakaları ve derin solungaç yarıkları
      for (const sd of [-1, 1]) {
        gills(s, dark, sd * 0.88, 0.08, 0.58, sd, 4, 0.34, 0.11, tl2);
        for (let i = 0; i < 6; i++) plate(s, tl2, dark, sd * 0.78, 0.32 - Math.abs(i - 2.5) * 0.04, 0.5 - i * 0.28, 0.16, 0.11, 0.15, { mat: M.STONE });
      }
      dots(s, tl2, 68, (u, v) => { const a = (u - 0.5) * 3.6, z = -1.0 + v * 1.9; const k = 1 - Math.pow(Math.abs(z + 0.1) / 1.15, 4); return [sin(a) * 0.96 * k, cos(a) * 0.79 * k, z]; }, 0.082, { seed: 201, flat: 0.35, mat: M.SCALE });
      // Çift sıra köklü volkanik sırt dikenleri
      for (let i = 0; i < 9; i++) {
        const z = 0.82 - i * 0.22, h = 0.6 - Math.abs(i - 3) * 0.055;
        spike(s, sp, [0, 0.73 - Math.abs(z) * 0.05, z], [0, 1, -0.35], h, 0.145, { root: dark, bend: -0.06, mat: M.STONE });
        for (const sd of [-1, 1]) spike(s, sp2, [sd * 0.46, 0.59, z - 0.1], [sd * 0.72, 1, -0.3], h * 0.48, 0.075, { root: dark, mat: M.STONE });
      }
    }, (s) => {
      // Sırt diken köklerinde ve göğüs yarıklarında parlayan ateş enerji hatları
      for (let i = 0; i < 5; i++) {
        const z = 0.6 - i * 0.32;
        for (const sd of [-1, 1]) s.stud(0xff9228, sd * 0.26, 0.68, z, 0.05, 0.03, 0.07);
      }
    });
    R.part('head', [0, 0.25, 0.95], 'body', (s) => {
      limb(s, tl, [[0, 0, -0.1, 0.63, 0.56], [0, 0.05, 0.3, 0.63, 0.49], [0, 0.0, 0.72, 0.47, 0.31], [0, -0.04, 0.98, 0.31, 0.21]], { finish: 0.28, mat: M.SCALE });
      // Burun üstü ejder boynuzu ve zırh sırtı
      spike(s, 0xf6ebd0, [0, 0.22, 0.76], [0, 0.7, 0.7], 0.26, 0.075, { root: dark, finish: 0.85, mat: M.EYE });
      dots(s, tl2, 28, (u, v) => { const a = (u - 0.5) * 3, z = 0.0 + v * 0.82; return [sin(a) * 0.56 * (1 - z * 0.4), 0.05 + cos(a) * 0.46 * (1 - z * 0.5), z]; }, 0.064, { seed: 211, mat: M.SCALE });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.365, 0.325, 0.39, 0.178, sd, { iris: 0xffd040, browCol: dark, angry: 1.25, slit: true });
        spike(s, 0xf6ecd0, [sd * 0.38, 0.46, -0.1], [sd * 0.5, 0.8, -0.82], 0.66, 0.125, { root: dark, bend: 0.08, finish: 0.8, mat: M.EYE });
        spike(s, 0xf6ecd0, [sd * 0.26, 0.51, 0.16], [sd * 0.3, 1, -0.4], 0.34, 0.075, { root: dark, finish: 0.8, mat: M.EYE });
        s.stud(dark, sd * 0.125, 0.105, 0.99, 0.044, 0.032, 0.032, { mat: M.STONE });
        // Yanak yüzgeç zarı ve dikenleri
        fan(s, tl2, [[sd * 0.52, 0.06, 0.12], [sd * 0.54, -0.16, -0.05]], [[sd * 0.78, 0.08, -0.05], [sd * 0.84, -0.12, -0.18], [sd * 0.74, -0.28, -0.12]], { rib: sp, scallop: 0.32 });
      }
      teeth(s, K.white, [-0.41, -0.12, 0.61], [0.41, -0.12, 0.61], 11, 0.15, 0.032, -1, 0.45);
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xff8420, sd * 0.125, 0.11, 0.98, 0.028, 0.02, 0.02);
    });
    R.part('jaw', [0, -0.22, 0.3], 'head', (s) => {
      limb(s, tl, [[0, 0, -0.1, 0.51, 0.19], [0, -0.04, 0.35, 0.41, 0.145], [0, -0.02, 0.63, 0.27, 0.105]], { finish: 0.25, mat: M.SCALE });
      limb(s, belly, [[0, -0.105, 0.0, 0.41, 0.084], [0, -0.105, 0.5, 0.245, 0.062]], { mat: M.SKIN });
      teeth(s, K.white, [-0.35, 0.082, 0.3], [0.35, 0.082, 0.3], 9, 0.13, 0.03, 1, 0.4);
      s.stud(0x7a1a2a, 0, 0.045, 0.2, 0.31, 0.064, 0.31, { mat: M.SKIN });
    }, (s) => {
      s.stud(0xff7818, 0, 0.06, 0.05, 0.22, 0.06, 0.16);
    });
    const leg = (nm, x, z, sd, back) => R.part(nm, [x, 0.95, z], 'root', (s) => {
      limb(s, tl, [[0, 0, 0, 0.33], [sd * 0.28, -0.4, back ? -0.1 : 0.12, 0.27], [sd * 0.3, -0.82, back ? -0.02 : 0.2, 0.23]], { finish: 0.25, mat: M.SCALE });
      plate(s, tl2, dark, sd * 0.29, -0.35, back ? 0.02 : 0.24, 0.14, 0.16, 0.09, { mat: M.STONE });
      s.stud(tl2, sd * 0.3, -0.9, back ? 0.04 : 0.26, 0.29, 0.105, 0.35, { mat: M.SCALE });
      claws(s, 0xf6ebd0, [sd * 0.3, -0.9, back ? 0.34 : 0.56], [0, -0.3, 1], 3, 0.2, 0.054, 0.145);
    });
    leg('legFL', -0.78, 0.5, -1, false); leg('legFR', 0.78, 0.5, 1, false); leg('legBL', -0.78, -0.95, -1, true); leg('legBR', 0.78, -0.95, 1, true);
    const tail = chain(R, 'tail', 'body', [0, -0.05, -1.18], [0.51, 0.39, 0.28, 0.18].map((r, i) => ({
      l: 0.52, r, col: tl,
      build: (s, e) => {
        spike(s, sp, [e[0] * 0.5, e[1] * 0.5 + r * 0.82, e[2] * 0.5], [0, 1, -0.4], 0.34 - i * 0.05, 0.085, { root: dark, mat: M.STONE });
        if (i === 3) {
          s.stud(dark, e[0], e[1], e[2], 0.2, 0.18, 0.22, { mat: M.STONE });
          for (const sd of [-1, 1]) spike(s, sp2, [e[0] + sd * 0.15, e[1], e[2] - 0.05], [sd, 0.2, -0.5], 0.28, 0.06, { mat: M.EYE });
        }
      },
    })), [0, -0.25, -1], { droop: -0.1 });
    R.info = { anim: 'quad', h: 2.4, tail };
    return R;
  },

  // ── 2. Topçu Taşbalık (20. bölüm) — midyeli kaya gövde, perçinli gerçek pirinç/demir havan topu ──
  () => {
    const rock = 0x6b6054, rock2 = 0x90846e, mot = 0xb4543a, lip = 0xcc7c5c, dark = 0x261e1a, brass = 0xc88438;
    const R = new Rig('topcutasbalik', M.STONE);
    const BP = [[0, 0.76], [0.2, 1], [0.55, 0.96], [0.85, 0.72], [1, 0.12]];
    R.part('body', [0, 0.25, 0], 'root', (s) => {
      body(s, rock, 0, 2.02, 1.56, 1.22, BP, { steps: 14, finish: 0.08, mat: M.STONE, warp: (p, a, v) => [p[0] * (1 + sin(a * 7 + v * 9) * 0.042), p[1], p[2] * (1 + cos(a * 5 + v * 7) * 0.042), p[3]] });
      dots(s, rock2, 76, (u, v) => onBody(0, 2.02, 1.56, 1.22, BP, u * tau, 0.08 + v * 0.8, 1.0), 0.125, { seed: 301, flat: 0.55, mat: M.STONE });
      dots(s, mot, 28, (u, v) => onBody(0, 2.02, 1.56, 1.22, BP, u * tau, 0.1 + v * 0.75, 1.01), 0.145, { seed: 311, flat: 0.22, mat: M.STONE });
      barnacles(s, 22, (u, v) => onBody(0, 2.02, 1.56, 1.22, BP, u * tau, 0.1 + v * 0.52, 1.01), 0.085, { seed: 317 });
      // Dev kavisli ağız ve sarkık kaya bıyıkları
      const mz = (x, dz = 0) => 1.225 * Math.sqrt(Math.max(0, 1 - (x / 1.58) ** 2)) + dz;
      const mouth = (dy, dz, w) => Array.from({ length: 15 }, (_, i) => { const x = (i / 14 - 0.5) * 2 * w; return [x, 0.66 + dy - (x / w) ** 2 * 0.22, mz(x, dz)]; });
      s.line(0x360810, 0.075, mouth(-0.1, -0.02, 1.06), { mat: M.SKIN });
      s.line(lip, 0.108, mouth(0.0, 0.032, 1.14), { mat: M.STONE });
      s.line(lip, 0.095, mouth(-0.22, 0.022, 1.02), { mat: M.STONE });
      for (let i = 0; i < 11; i++) { const x = (i / 10 - 0.5) * 1.82, y = 0.6 - (x / 1.05) ** 2 * 0.22; spike(s, 0xf6eedc, [x, y, mz(x, 0.045)], [0, -1, 0.22], 0.135 - Math.abs(x) * 0.03, 0.034, { finish: 0.9, mat: M.EYE }); }
      for (const sd of [-1, 1]) {
        s.stud(rock2, sd * 0.55, 1.43, 0.83, 0.31, 0.27, 0.27, { mat: M.STONE });
        monsterEye(s, sd * 0.55, 1.51, 0.99, 0.148, sd, { iris: 0xff5a28, browCol: dark, angry: 1.35 });
        for (let k = 0; k < 3; k++) s.stud(0x282828, sd * (0.2 + k * 0.08), 0.95 - k * 0.04, 1.13 - k * 0.04, 0.032, 0.022, 0.022, { mat: M.STONE });
        // Yan yüzgeç dikenleri ve mercan büyümeleri
        coralBranch(s, 0xff7a88, 0xffd0d6, [sd * 1.32, 1.15, -0.2], [sd * 0.8, 0.6, -0.2], 0.35, 0.06);
      }
      const tips = [], base = [];
      for (let i = 0; i < 7; i++) { const z = 0.62 - i * 0.25; base.push([0, 1.86 - Math.abs(i - 1) * 0.05, z]); tips.push([0, 2.5 - Math.abs(i - 2) * 0.07, z - 0.15]); }
      fan(s, 0x8e5c44, base, tips, { scallop: 0.42, rib: 0x3a2a22, ribR: 0.034 });
      for (let i = 0; i < 7; i++) spike(s, 0xf4e4c4, tips[i], [0, 1, -0.3], 0.14, 0.034, { finish: 0.85, mat: M.EYE });
    }, (s) => {
      // Zehirli sırt bezelerinde turuncu biyolüminesans noktalar
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) s.stud(0xff8438, sd * (0.8 + i * 0.18), 1.25 - i * 0.12, 0.65 - i * 0.32, 0.042, 0.035, 0.042);
    });
    // Gerçek dövme demir ve perçinli pirinç çemberli deniz topu (M.METAL + HDR kor namlu içi!)
    const can = R.part('cannon', [0, 1.85, -0.5], 'body', (s) => {
      limb(s, 0x464852, [[0, -0.14, 0, 0.48], [0, 0.42, 0, 0.40], [0, 0.96, 0, 0.36], [0, 1.04, 0, 0.40]], { n: 24, finish: 0.88, mat: M.METAL });
      ironBand(s, brass, K.gold, 1.0, 0.40, 0.055, 14);
      ironBand(s, brass, K.gold, 0.66, 0.40, 0.042, 12);
      ironBand(s, brass, K.gold, 0.28, 0.44, 0.046, 12);
      // Top kundak kulakları (trunnions)
      for (const sd of [-1, 1]) s.stud(brass, sd * 0.46, 0.3, 0, 0.1, 0.1, 0.1, { finish: 1, mat: M.METAL });
      s.stud(0x0a0a0a, 0, 1.04, 0, 0.28, 0.04, 0.28, { mat: M.METAL });
      coralBranch(s, 0xff7a8a, 0xffd8e0, [-0.36, 0.5, 0.18], [-0.8, 0.7, 0.4], 0.28, 0.05);
      barnacles(s, 14, (u, v) => { const a = u * tau; return [sin(a) * (0.43 - v * 0.07), v * 0.85, cos(a) * (0.43 - v * 0.07)]; }, 0.055, { seed: 331 });
    }, (s) => {
      s.stud(0xff7c20, 0, 1.01, 0, 0.19, 0.04, 0.19);
    }, false, M.METAL);
    can.rotation.x = -0.6;
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 1.25, 0.75, 0.6], 'root', (s) => {
        limb(s, rock, [[0, 0, 0, 0.35], [sd * 0.25, -0.35, 0.25, 0.29], [sd * 0.3, -0.62, 0.4, 0.23]], { mat: M.STONE });
        fan(s, rock2, [sd * 0.3, -0.66, 0.4], [[sd * 0.0, -0.75, 0.78], [sd * 0.3, -0.75, 0.88], [sd * 0.64, -0.75, 0.68]], { rib: dark, scallop: 0.42 });
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 1.2, 0.55, -0.6], 'root', (s) => {
        limb(s, rock, [[0, 0, 0, 0.43], [sd * 0.35, -0.2, 0.2, 0.33], [sd * 0.4, -0.45, 0.45, 0.23]], { mat: M.STONE });
        fan(s, rock2, [sd * 0.4, -0.5, 0.45], [[sd * 0.15, -0.55, 0.82], [sd * 0.45, -0.55, 0.88], [sd * 0.76, -0.55, 0.62]], { rib: dark, scallop: 0.42 });
      });
    }
    R.info = { anim: 'toad', h: 2.7 };
    return R;
  },

  // ── 3. Fırtına İkizleri (30. bölüm) — elektrik parıltılı kanat tüylü fırtına harpileri ──
  (v = 0) => {
    const P = v
      ? { f: 0x363a50, f2: 0x5c6482, belly: 0x8c94b0, crest: 0xff364a, glow: 0xff6870, eye: 0xffd040 }
      : { f: 0xe6eaf4, f2: 0xb6c2d8, belly: 0xffffff, crest: 0x308eff, glow: 0x70d8ff, eye: 0xff4636 };
    const beak = 0xffb22a, dark = 0x181c2c;
    const R = new Rig(v ? 'firtina_kara' : 'firtina_ak', M.CLOTH);
    R.part('body', [0, 0.85, 0], 'root', (s) => {
      fish(s, P.f, -0.76, 0.56, 0, 0.56, 0.53, [[0, 0.35], [0.3, 0.93], [0.65, 1], [1, 0.66]], { finish: 0.15, mat: M.CLOTH });
      fish(s, P.belly, -0.56, 0.52, -0.15, 0.45, 0.37, [[0, 0.3], [0.5, 1], [1, 0.72]], { mat: M.CLOTH });
      // Göğüs zırh tüy katmanları
      dots(s, P.f2, 48, (u, v2) => { const a = (u - 0.5) * 3.6, z = -0.6 + v2 * 1.12; const k = 1 - Math.pow(Math.abs(z + 0.1) / 0.72, 4); return [sin(a) * 0.56 * k, cos(a) * 0.53 * k, z]; }, 0.095, { seed: 401 + v, flat: 0.32, mat: M.CLOTH });
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.125;
        fan(s, i % 2 ? P.f : P.f2, [[x, 0.05, -0.7], [x + 0.05, 0.0, -0.7]], [[x * 1.65, 0.22, -1.42], [x * 1.65 + 0.12, 0.12, -1.36]], { scallop: 0.12, rib: P.crest });
      }
    });
    R.part('head', [0, 0.3, 0.5], 'body', (s) => {
      s.stud(P.f, 0, 0.15, 0.05, 0.39, 0.37, 0.37, { n: 26, m: 16, mat: M.CLOTH });
      limb(s, beak, [[0, 0.12, 0.3, 0.175, 0.135], [0, 0.08, 0.56, 0.105, 0.084], [0, -0.04, 0.74, 0.052, 0.042], [0, -0.15, 0.74, 0.01, 0.01]], { finish: 0.8, mat: M.EYE });
      teeth(s, 0xffffff, [-0.085, 0.02, 0.4], [-0.04, -0.02, 0.64], 4, 0.065, 0.016, -1);
      teeth(s, 0xffffff, [0.085, 0.02, 0.4], [0.04, -0.02, 0.64], 4, 0.065, 0.016, -1);
      for (const sd of [-1, 1]) { monsterEye(s, sd * 0.205, 0.265, 0.285, 0.115, sd, { iris: P.eye, browCol: dark, angry: 1.45 }); s.stud(dark, sd * 0.06, 0.165, 0.51, 0.022, 0.016, 0.016); }
      for (let i = 0; i < 6; i++) spike(s, P.crest, [(i - 2.5) * 0.062, 0.45, -0.05 - Math.abs(i - 2.5) * 0.04], [(i - 2.5) * 0.3, 1, -0.9], 0.48 - Math.abs(i - 2.5) * 0.05, 0.052, { mat: M.FIN });
    }, (s) => {
      for (let i = 0; i < 4; i++) s.stud(P.glow, (i - 1.5) * 0.09, 0.76 - Math.abs(i - 1.5) * 0.05, -0.34, 0.032, 0.04, 0.032);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.45, 1.05, 0.05], 'root', (s) => {
      limb(s, P.f, [[0, 0, 0, 0.145, 0.085], [sd * 0.52, 0.16, -0.05, 0.115, 0.052], [sd * 1.05, 0.11, -0.15, 0.064, 0.032]], { mat: M.CLOTH });
      const feathers = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; feathers.push([sd * (0.1 + t * 1.1), 0.12 - t * t * 0.32 - (1 - t) * 0.36, -0.22 - (1 - t) * 0.46]); }
      fan(s, P.f2, [[0, 0, 0], [sd * 0.52, 0.16, -0.05], [sd * 1.05, 0.11, -0.15]], feathers, { scallop: 0.36, rib: P.f, ribR: 0.022 });
      for (let i = 0; i < 4; i++) spike(s, P.crest, [sd * (0.76 + i * 0.11), 0.0 - i * 0.06, -0.3 - i * 0.04], [sd * 0.42, -0.2, -1], 0.34, 0.044, { mat: M.FIN });
    }, (s) => {
      for (let i = 0; i < 3; i++) s.stud(P.glow, sd * (0.85 + i * 0.14), -0.06 - i * 0.06, -0.56 - i * 0.05, 0.035, 0.035, 0.045);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.22, 0.45, 0.1], 'root', (s) => {
      limb(s, beak, [[0, 0, 0, 0.074], [0, -0.22, 0.05, 0.054], [0, -0.34, 0.08, 0.048]], { mat: M.STONE });
      ironBand(s, K.gold, K.white, -0.28, 0.062, 0.016, 6, 0.065);
      claws(s, dark, [0, -0.36, 0.1], [0, -0.6, 1], 3, 0.175, 0.038, 0.084);
    });
    R.info = { anim: 'bird', h: 1.6, boss: true };
    return R;
  },

  // ── 4. Hortum İkizleri (40. bölüm) — altın halkalı dişli, can azaldıkça kor çatlaklı dev fil fokları ──
  (v = 0, tier = 0) => {
    const TIERS = v ? [[0x768294, 0xa8b4c4], [0xa86858, 0xd49280], [0x88368a, 0xc46ac4]] : [[0x88583a, 0xbc8c64], [0xb8522c, 0xe48c5a], [0xa42828, 0xe45a48]];
    const [skin, skin2] = TIERS[tier], belly = 0xecdac4, dark = 0x261812, tusk = 0xfff6e0;
    const R = new Rig('hortum' + v + tier, M.SCALE);
    R.part('body', [0, 0.62, -0.2], 'root', (s) => {
      fish(s, skin, -0.96, 0.76, 0, 0.93, 0.61, [[0, 0.35], [0.3, 0.91], [0.65, 1], [1, 0.83]], { finish: 0.35, mat: M.SCALE });
      fish(s, belly, -0.72, 0.72, -0.3, 0.77, 0.33, [[0, 0.35], [0.5, 1], [1, 0.72]], { mat: M.SKIN });
      for (let i = 0; i < 5; i++) {
        const z = 0.48 - i * 0.28, k = 1 - Math.pow(Math.abs(z + 0.1) / 1.0, 4) * 0.3;
        s.line(skin2, 0.038, Array.from({ length: 11 }, (_, j) => { const a = (j / 10 - 0.5) * 2.45; return [sin(a) * 0.91 * k, cos(a) * 0.59 * k, z]; }), { mat: M.SCALE });
      }
      dots(s, skin2, 32, (u, v2) => { const a = (u - 0.5) * 3, z = -0.7 + v2 * 1.32; return [sin(a) * 0.91, cos(a) * 0.59, z]; }, 0.072, { seed: 501 + v, flat: 0.3, mat: M.SCALE });
    }, tier > 0 ? (s) => {
      // Öfke kademelerinde gövdede kızaran ateş damarları (HDR bloom)
      const gc = tier >= 2 ? 0xff7018 : 0xffaa38;
      for (let i = 0; i < 4 + tier * 2; i++) {
        const z = 0.42 - i * 0.2;
        s.line(gc, 0.022, Array.from({ length: 7 }, (_, j) => { const a = (j / 6 - 0.5) * 2.0; return [sin(a) * 0.92, cos(a) * 0.6, z + (j % 2) * 0.05]; }));
      }
    } : null);
    R.part('head', [0, 0.2, 0.75], 'body', (s) => {
      s.stud(skin, 0, 0.15, 0.1, 0.63, 0.57, 0.51, { n: 30, m: 18, finish: 0.32, mat: M.SCALE });
      s.stud(skin2, 0, 0.0, 0.355, 0.46, 0.31, 0.26, { mat: M.SKIN });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.305, 0.425, 0.425, 0.118, sd, { iris: tier >= 2 ? 0xff4018 : 0x3a2010, browCol: dark, angry: 1.45 });
        spike(s, tusk, [sd * 0.255, -0.12, 0.485], [sd * 0.2, -1, 0.36], 0.48, 0.084, { bend: 0.06, finish: 0.9, mat: M.EYE });
        // Fildişinde altın korsan halkası!
        s.oval(K.gold, 0.022, sd * 0.285, -0.28, 0.535, 0.068, 0.028, { finish: 1, mat: M.METAL });
        for (let k = 0; k < 5; k++) s.line(dark, 0.011, [[sd * 0.2, -0.03 + k * 0.028, 0.56], [sd * 0.54, -0.07 + k * 0.058, 0.48]], { mat: M.STONE });
      }
      grin(s, 0.26, -0.12, 0.56, { col: dark, n: 6, len: 0.065, lower: false });
    });
    R.part('nose', [0, 0.38, 0.55], 'head', (s) => {
      limb(s, skin, [[0, 0, 0, 0.225, 0.205], [0, -0.08, 0.25, 0.205, 0.185], [0, -0.3, 0.425, 0.175, 0.155], [0, -0.58, 0.445, 0.155, 0.135], [0, -0.76, 0.405, 0.145, 0.125]], { finish: 0.32, mat: M.SCALE });
      for (let i = 0; i < 6; i++) s.oval(skin2, 0.022, 0, -0.08 - i * 0.12, 0.32 + Math.min(i, 2) * 0.04, 0.205 - i * 0.012, 0.062, { mat: M.SCALE });
      for (const sd of [-1, 1]) s.stud(dark, sd * 0.062, -0.81, 0.425, 0.044, 0.028, 0.044, { mat: M.STONE });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xff8420, sd * 0.062, -0.81, 0.44, 0.028, 0.018, 0.024);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.75, 0.45, 0.35], 'root', (s) => {
      limb(s, skin, [[0, 0, 0, 0.225, 0.145], [sd * 0.25, -0.28, 0.2, 0.205, 0.084], [sd * 0.3, -0.42, 0.35, 0.165, 0.054]], { mat: M.SCALE });
      claws(s, dark, [sd * 0.3, -0.44, 0.48], [0, -0.3, 1], 4, 0.11, 0.032, 0.082);
    });
    const tail = chain(R, 'tail', 'body', [0, -0.1, -0.92], [{
      l: 0.42, r: 0.41, d: 0.29, col: skin,
      build: (s, e) => { for (const sd of [-1, 1]) fan(s, skin2, e, [[sd * 0.2, e[1], e[2] - 0.05], [sd * 0.58, e[1] - 0.1, e[2] - 0.36], [sd * 0.26, e[1] - 0.1, e[2] - 0.47]], { scallop: 0.3, rib: dark }); },
    }], [0, -0.3, -1]);
    R.info = { anim: 'seal', h: 1.5, tail };
    return R;
  },

  // ── 5. Taş Devler (50. bölüm) — antik rün oymalı, yosunlu, midyeli dev batık deniz putları ──
  (v = 0) => {
    const stone = v ? 0x667870 : 0x787266, stone2 = v ? 0x8a9c92 : 0x9c9484, moss = 0x3b7c36, dark = 0x242422, glowC = v ? 0x60ffd6 : 0xffb240;
    const R = new Rig('tasdev' + v, M.STONE);
    const HP = [[0, 0.9], [0.25, 1], [0.6, 0.95], [0.85, 0.83], [1, 0.36]];
    R.part('body', [0, 0.0, 0], 'root', (s) => {
      // Oymalı basamaklı kaide ve antik moai-put başı
      body(s, 0x444440, 0, 0.38, 1.24, 0.98, [[0, 1], [0.7, 0.96], [1, 0.88]], { steps: 4, finish: 0.08, mat: M.STONE });
      body(s, stone, 0.3, 2.72, 1.02, 0.84, HP, { steps: 16, shape: 0.82, finish: 0.08, mat: M.STONE, warp: (p, a, t) => [p[0] * (1 + sin(t * 31 + a * 3) * 0.018), p[1], p[2], p[3]] });
      // Alın ve şakak geometrik taş rölyef şeridi
      s.line(stone2, 0.048, Array.from({ length: 25 }, (_, i) => { const a = (i / 24 - 0.5) * 2.8; return [sin(a) * 0.91, 2.52, cos(a) * 0.74]; }), { mat: M.STONE });
      dots(s, stone2, 52, (u, t) => onBody(0.3, 2.72, 1.02, 0.84, HP, u * tau, 0.05 + t * 0.9, 1.0), 0.105, { seed: 601 + v, flat: 0.5, mat: M.STONE });
      barnacles(s, 28, (u, t) => onBody(0.3, 2.72, 1.02, 0.84, HP, (u - 0.5) * 4, t * 0.48, 1.01), 0.072, { seed: 611 + v });
      dots(s, moss, 34, (u, t) => onBody(0.3, 2.72, 1.02, 0.84, HP, u * tau, 0.74 + t * 0.25, 1.0), 0.135, { seed: 621 + v, flat: 0.5, mat: M.CLOTH });
      // Ağır oyma kaş kemeri, dik burun, oyma kulak küpeleri
      s.sweep(stone2, [[-0.8, 2.29, 0.61, 0.16, 0.13], [-0.3, 2.19, 0.8, 0.18, 0.15], [0.3, 2.19, 0.8, 0.18, 0.15], [0.8, 2.29, 0.61, 0.16, 0.13]], { n: 12, steps: 20, mat: M.STONE });
      limb(s, stone, [[0, 2.16, 0.76, 0.19, 0.15], [0, 1.75, 0.94, 0.23, 0.17], [0, 1.45, 0.97, 0.26, 0.15]], { finish: 0.08, mat: M.STONE });
      for (const sd of [-1, 1]) {
        s.stud(dark, sd * 0.42, 1.92, 0.69, 0.21, 0.16, 0.11, { mat: M.STONE });
        s.stud(stone, sd * 1.0, 1.8, 0.0, 0.15, 0.44, 0.23, { mat: M.STONE });
        // Antik altın kulak halkası
        s.oval(K.brass, 0.032, sd * 1.04, 1.38, 0.0, 0.12, 0.14, { finish: 0.9, mat: M.METAL });
        s.stud(dark, sd * 0.105, 1.42, 1.04, 0.064, 0.044, 0.044, { mat: M.STONE });
        s.stud(stone2, sd * 0.61, 1.3, 0.56, 0.31, 0.26, 0.23, { mat: M.STONE });
      }
      for (let i = 0; i < 11; i++) {
        const a = (i / 10 - 0.5) * 2.7;
        limb(s, moss, [[sin(a) * 0.72, 2.92, cos(a) * 0.52, 0.065], [sin(a) * 0.87, 2.6, cos(a) * 0.64, 0.052], [sin(a) * 0.92, 2.28, cos(a) * 0.64 + 0.06, 0.02]], { mat: M.FIN });
      }
    }, (s) => {
      // Mistik parlayan HDR kristal gözler + alın ve yanak antik rün oymaları!
      for (const sd of [-1, 1]) {
        s.stud(glowC, sd * 0.42, 1.92, 0.77, 0.125, 0.092, 0.058);
        s.stud(0xffffff, sd * 0.42, 1.92, 0.805, 0.05, 0.04, 0.028);
        // Yanak rün çizgileri
        s.line(glowC, 0.026, [[sd * 0.54, 1.56, 0.73], [sd * 0.72, 1.42, 0.66], [sd * 0.66, 1.18, 0.68]]);
      }
      // Alın merkezi mistik rün elması
      s.line(glowC, 0.03, [[0, 2.72, 0.72], [0.16, 2.52, 0.76], [0, 2.34, 0.78], [-0.16, 2.52, 0.76], [0, 2.72, 0.72]]);
    });
    R.part('jaw', [0, 1.05, 0.55], 'body', (s) => {
      limb(s, stone, [[-0.56, 0, 0, 0.19], [0, -0.05, 0.26, 0.21], [0.56, 0, 0, 0.19]], { finish: 0.08, mat: M.STONE });
      s.stud(dark, 0, 0.12, 0.33, 0.31, 0.095, 0.085, { mat: M.STONE });
      barnacles(s, 8, (u, t) => [(u - 0.5) * 1.02, -0.1 + t * 0.06, 0.26 + Math.cos((u - 0.5) * 2) * 0.05], 0.048, { seed: 631 });
    }, (s) => {
      s.stud(glowC, 0, 0.13, 0.35, 0.2, 0.055, 0.04);
    });
    R.info = { anim: 'head', h: 3.0 };
    return R;
  },
];

// Önizleme sayfası için bütün görünüşler [boss, çeşit, kademe]
export const BOSS_VIEWS = [[0, 0], [1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [3, 0, 2], [4, 0], [4, 1]];

const cache = new Map();
export function bossTemplate(i, v = 0, tier = 0) {
  const k = i + ':' + v + ':' + tier;
  if (!cache.has(k)) cache.set(k, BOSSES[i](v, tier));
  return cache.get(k);
}
