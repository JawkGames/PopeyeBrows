// Beş boss (v0.04 Ultra Bütünleşik Heykel & Doygun Renkler):
// Diken Ejder, Topçu Taşbalık, Fırtına İkizleri, Hortum İkizleri, Taş Devler.
// Tüm yapıştırma topçuklar (dots) kaldırılıp tek parça anatomik gövde kabartmaları,
// dikişsiz deri/taş/tüy boyaması, gövdeden kademeli çıkan diken/boynuz/kanat/uzuvlar ve
// kontrollü HDR parıltılı doygun paletlerle yenilendi.
import {
  Rig, K, M, body, limb, sin, cos, pi, tau,
  fan, spike, teeth, barnacles, plate, coralBranch, ironBand,
  onBody, gills, chain, claws, monsterEye,
  makeSkinPaint, makeGradPaint, orgNoise, jointLimb, mouthCavity,
} from './deniz.js';
import { fish, grin } from './enemies3d.js';

const BOSSES = [
  // ── 1. Diken Ejder (10. bölüm) — tek parça kaslı zırhlı gövde, volkanik sırt dikenleri ──
  () => {
    const tl = 0x125e50, tl2 = 0x26947c, dorsal = 0x082c26, belly = 0xcca85c;
    const sp = 0xe05212, sp2 = 0xf29e20, dark = 0x07201c;
    const R = new Rig('dikenejder', M.SCALE);
    R.part('body', [0, 1.15, -0.2], 'root', (s) => {
      const drPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.22, dorsalMax: 0.78,
        belly, bellyAxis: 'y', bellyMin: -0.62, bellyMax: -0.18,
        spot: tl2, spotFreq: 4.5, spotThresh: 0.58, spotStrength: 0.68,
        stripe: dark, stripeAxis: 'z', stripeFreq: 16.0, stripeStrength: 0.35,
        dark, seed: 201.4,
      });
      fish(s, tl, -1.22, 1.05, 0, 0.96, 0.79, [[0, 0.46], [0.25, 0.93], [0.55, 1.0], [0.85, 0.92], [1, 0.66]], {
        n: 40, steps: 26, finish: 0.28, mat: M.SCALE, paint: drPaint,
        warp: (p, a, v) => {
          // Karın zırh kaburga olukları + kaslı omuz/kalça çıkıntıları + sırt omurga sırtlığı
          const under = Math.max(0, -p[1] / 0.79);
          const rib = under > 0.35 ? sin(v * pi * 20) * 0.025 * under : 0;
          const keel = Math.exp(-(p[0] * p[0]) / 0.06) * Math.max(0, p[1] / 0.79) * 0.08;
          return [p[0], p[1] + keel - rib, p[2], p[3]];
        },
      });
      for (const sd of [-1, 1]) {
        gills(s, dark, sd * 0.88, 0.08, 0.58, sd, 4, 0.34, 0.11, tl2);
        for (let i = 0; i < 6; i++) plate(s, tl2, dark, sd * 0.76, 0.30 - Math.abs(i - 2.5) * 0.04, 0.50 - i * 0.28, 0.16, 0.10, 0.15, { mat: M.STONE, baseCol: tl });
      }
      // Çift sıra gövde renginden pürüzsüz çıkan volkanik sırt dikenleri
      for (let i = 0; i < 9; i++) {
        const z = 0.82 - i * 0.22, h = 0.60 - Math.abs(i - 3) * 0.055;
        spike(s, sp, [0, 0.71 - Math.abs(z) * 0.05, z], [0, 1, -0.35], h, 0.148, { baseCol: dorsal, tipCol: sp2, bend: -0.06, mat: M.STONE });
        for (const sd of [-1, 1]) spike(s, sp2, [sd * 0.44, 0.57, z - 0.10], [sd * 0.72, 1, -0.30], h * 0.48, 0.076, { baseCol: tl, tipCol: sp2, mat: M.STONE });
      }
    }, (s) => {
      for (let i = 0; i < 5; i++) {
        const z = 0.60 - i * 0.32;
        for (const sd of [-1, 1]) s.stud(0xe46e18, sd * 0.25, 0.67, z, 0.045, 0.025, 0.065);
      }
    });
    R.part('head', [0, 0.25, 0.92], 'body', (s) => {
      const hPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.14, dorsalMax: 0.52,
        spot: tl2, spotFreq: 6.0, spotThresh: 0.58, spotStrength: 0.65,
        dark, seed: 211.2,
        sockets: [[-0.365, 0.325, 0.39, 0.25, 0.78], [0.365, 0.325, 0.39, 0.25, 0.78], [-0.125, 0.105, 0.98, 0.08, 0.7], [0.125, 0.105, 0.98, 0.08, 0.7]],
      });
      // Boyun gövde içine (-0.22) gömülerek kafatasıyla kesintisiz bütünleşir
      limb(s, tl, [
        [0, -0.04, -0.22, 0.68, 0.60],
        [0, 0.0, -0.04, 0.64, 0.56],
        [0, 0.05, 0.32, 0.63, 0.49],
        [0, 0.0, 0.72, 0.47, 0.31],
        [0, -0.04, 0.98, 0.31, 0.21],
      ], { n: 36, steps: 24, finish: 0.28, mat: M.SCALE, paint: hPaint });
      spike(s, 0xe2d4b0, [0, 0.20, 0.76], [0, 0.7, 0.7], 0.26, 0.076, { baseCol: dorsal, finish: 0.85, mat: M.EYE });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.365, 0.325, 0.39, 0.174, sd, { iris: 0xe6a018, browCol: dark, skinCol: tl, angry: 1.25, slit: true });
        spike(s, 0xe2d4b0, [sd * 0.36, 0.44, -0.10], [sd * 0.5, 0.8, -0.82], 0.66, 0.128, { baseCol: dorsal, bend: 0.08, finish: 0.8, mat: M.EYE });
        spike(s, 0xe2d4b0, [sd * 0.25, 0.48, 0.16], [sd * 0.3, 1, -0.4], 0.34, 0.076, { baseCol: dorsal, finish: 0.8, mat: M.EYE });
        s.stud(dark, sd * 0.125, 0.105, 0.98, 0.042, 0.030, 0.028, { mat: M.SKIN });
        fan(s, tl2, [[sd * 0.48, 0.06, 0.12], [sd * 0.50, -0.16, -0.05]], [[sd * 0.78, 0.08, -0.05], [sd * 0.84, -0.12, -0.18], [sd * 0.74, -0.28, -0.12]], { rib: sp, scallop: 0.32, baseCol: tl });
      }
      teeth(s, 0xe6dcc4, [-0.41, -0.12, 0.61], [0.41, -0.12, 0.61], 11, 0.15, 0.032, -1, 0.45, 0x4e0e18);
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xe45e10, sd * 0.125, 0.11, 0.97, 0.024, 0.018, 0.018);
    });
    R.part('jaw', [0, -0.22, 0.30], 'head', (s) => {
      const jPaint = makeSkinPaint({ belly, bellyAxis: 'y', bellyMin: -0.16, bellyMax: -0.02, dorsal: tl, seed: 215 });
      jointLimb(s, tl, [[0, 0, -0.12, 0.52, 0.20], [0, -0.04, 0.35, 0.41, 0.145], [0, -0.02, 0.63, 0.27, 0.105]], { finish: 0.25, mat: M.SCALE, paint: jPaint, flare: 1.08, embed: 0.08 });
      teeth(s, 0xe6dcc4, [-0.35, 0.082, 0.30], [0.35, 0.082, 0.30], 9, 0.13, 0.030, 1, 0.40, 0x4e0e18);
      s.stud(0x5a0e1e, 0, 0.045, 0.20, 0.30, 0.062, 0.30, { mat: M.SKIN });
    }, (s) => {
      s.stud(0xe4580c, 0, 0.06, 0.05, 0.20, 0.055, 0.15);
    });
    const leg = (nm, x, z, sd, back) => R.part(nm, [x, 0.95, z], 'root', (s) => {
      jointLimb(s, tl, [
        [0, 0, 0, 0.34],
        [sd * 0.28, -0.40, back ? -0.10 : 0.12, 0.27],
        [sd * 0.30, -0.82, back ? -0.02 : 0.20, 0.23],
        [sd * 0.30, -0.90, back ? 0.06 : 0.28, 0.26, 0.12],
      ], { finish: 0.25, mat: M.SCALE, baseCol: dorsal, tipCol: tl2, flare: 1.28, embed: 0.14 });
      plate(s, tl2, dark, sd * 0.29, -0.35, back ? 0.02 : 0.24, 0.14, 0.15, 0.09, { mat: M.STONE, baseCol: tl });
      claws(s, 0xe2d4b0, [sd * 0.30, -0.90, back ? 0.34 : 0.56], [0, -0.3, 1], 3, 0.20, 0.054, 0.145, tl2);
    });
    leg('legFL', -0.74, 0.50, -1, false); leg('legFR', 0.74, 0.50, 1, false); leg('legBL', -0.74, -0.95, -1, true); leg('legBR', 0.74, -0.95, 1, true);
    const tail = chain(R, 'tail', 'body', [0, -0.05, -1.14], [0.52, 0.39, 0.28, 0.18].map((r, i) => ({
      l: 0.52, r, col: tl,
      build: (s, e) => {
        spike(s, sp, [e[0] * 0.5, e[1] * 0.5 + r * 0.78, e[2] * 0.5], [0, 1, -0.4], 0.34 - i * 0.05, 0.086, { baseCol: dorsal, tipCol: sp2, mat: M.STONE });
        if (i === 3) {
          s.stud(dark, e[0], e[1], e[2], 0.20, 0.18, 0.22, { mat: M.STONE, paint: makeGradPaint(tl, dark, { start: 0.1, end: 0.8 }) });
          for (const sd of [-1, 1]) spike(s, sp2, [e[0] + sd * 0.14, e[1], e[2] - 0.05], [sd, 0.2, -0.5], 0.28, 0.060, { baseCol: dark, mat: M.EYE });
        }
      },
    })), [0, -0.25, -1], { droop: -0.1 });
    R.info = { anim: 'quad', h: 2.4, tail };
    return R;
  },

  // ── 2. Topçu Taşbalık (20. bölüm) — tek parça bazalt kaya gövde, perçinli pirinç/demir top ──
  () => {
    const rock = 0x4c4238, rock2 = 0x726452, mot = 0x8e3620, lip = 0x9e5038, dark = 0x1e1814, brass = 0xb4741c;
    const R = new Rig('topcutasbalik', M.STONE);
    const BP = [[0, 0.76], [0.20, 1.0], [0.55, 0.96], [0.85, 0.72], [1, 0.12]];
    R.part('body', [0, 0.25, 0], 'root', (s) => {
      const rockPaint = makeSkinPaint({
        dorsal: 0x302822, dorsalMin: 1.2, dorsalMax: 2.0,
        belly: rock2, bellyAxis: 'y', bellyMin: 0.05, bellyMax: 0.65,
        spot: mot, spotFreq: 3.4, spotThresh: 0.60, spotStrength: 0.75,
        stripe: rock2, stripeAxis: 'y', stripeFreq: 6.5, stripeStrength: 0.35,
        dark, seed: 301.2,
        sockets: [[-0.55, 1.50, 0.96, 0.36, 0.75], [0.55, 1.50, 0.96, 0.36, 0.75], [0, 0.58, 1.18, 0.58, 0.65]],
      });
      body(s, rock, 0, 2.02, 1.56, 1.22, BP, {
        n: 44, steps: 20, finish: 0.08, mat: M.STONE, paint: rockPaint,
        warp: (p, a, v) => {
          // Doğal kaya pütürleri + göz yuvası çıkıntıları tek gövdede yontulmuş!
          const crag = (orgNoise(p[0], p[1], p[2], 3.8, 301) - 0.5) * 0.14;
          const eyeL = Math.exp(-(((p[0] + 0.55) ** 2 + (p[1] - 1.48) ** 2) / 0.12)) * Math.max(0, cos(a)) * 0.18;
          const eyeR = Math.exp(-(((p[0] - 0.55) ** 2 + (p[1] - 1.48) ** 2) / 0.12)) * Math.max(0, cos(a)) * 0.18;
          return [p[0] + sin(a) * crag, p[1] + crag * 0.5, p[2] + cos(a) * crag + eyeL + eyeR, p[3]];
        },
      });
      barnacles(s, 20, (u, v) => onBody(0, 2.02, 1.56, 1.22, BP, u * tau, 0.10 + v * 0.52, 0.99), 0.080, { seed: 317 });
      // Gömülü dev kavisli ağız ve etli taş dudak kıvrımları (uçlarda yanakla birleşir)
      const mz = (x, dz = 0) => 1.22 * Math.sqrt(Math.max(0, 1 - (x / 1.58) ** 2)) + dz;
      const mouthPts = (dy, dz, w, rMax) => Array.from({ length: 15 }, (_, i) => {
        const t = i / 14 - 0.5, x = t * 2 * w, c = 1.0 - (2 * Math.abs(t)) ** 2;
        return [x, 0.66 + dy - (x / w) ** 2 * 0.22, mz(x, dz), rMax * (0.16 + 0.84 * c)];
      });
      s.sweep(0x28060c, mouthPts(-0.10, -0.04, 1.04, 0.072), { n: 10, steps: 24, mat: M.SKIN });
      s.sweep(lip, mouthPts(0.0, 0.02, 1.12, 0.095), { n: 10, steps: 24, mat: M.STONE, paint: makeGradPaint(rock, lip, { start: 0.0, end: 0.45 }) });
      s.sweep(lip, mouthPts(-0.22, 0.01, 1.00, 0.084), { n: 10, steps: 24, mat: M.STONE, paint: makeGradPaint(rock, lip, { start: 0.0, end: 0.45 }) });
      for (let i = 0; i < 11; i++) {
        const x = (i / 10 - 0.5) * 1.80, y = 0.60 - (x / 1.05) ** 2 * 0.22;
        spike(s, 0xe4dac4, [x, y, mz(x, 0.03)], [0, -1, 0.22], 0.135 - Math.abs(x) * 0.03, 0.034, { baseCol: 0x28060c, finish: 0.9, mat: M.EYE });
      }
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.55, 1.51, 1.01, 0.145, sd, { iris: 0xe03c14, browCol: dark, skinCol: rock2, angry: 1.35 });
        for (let k = 0; k < 3; k++) s.stud(0x1c1a1a, sd * (0.20 + k * 0.08), 0.95 - k * 0.04, 1.13 - k * 0.04, 0.030, 0.020, 0.020, { mat: M.STONE });
        coralBranch(s, 0xc83e48, 0xe48878, [sd * 1.28, 1.15, -0.20], [sd * 0.8, 0.6, -0.2], 0.35, 0.062, rock);
      }
      const tips = [], base = [];
      for (let i = 0; i < 7; i++) { const z = 0.62 - i * 0.25; base.push([0, 1.82 - Math.abs(i - 1) * 0.05, z]); tips.push([0, 2.50 - Math.abs(i - 2) * 0.07, z - 0.15]); }
      fan(s, 0x76422c, base, tips, { scallop: 0.42, rib: 0x2c1e18, ribR: 0.034, baseCol: rock });
      for (let i = 0; i < 7; i++) spike(s, 0xdecba6, tips[i], [0, 1, -0.3], 0.14, 0.034, { baseCol: 0x76422c, finish: 0.85, mat: M.EYE });
    }, (s) => {
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) s.stud(0xe46018, sd * (0.80 + i * 0.18), 1.25 - i * 0.12, 0.65 - i * 0.32, 0.036, 0.030, 0.036);
    });
    const can = R.part('cannon', [0, 1.82, -0.50], 'body', (s) => {
      limb(s, 0x2e323c, [[0, -0.22, 0, 0.52], [0, 0.42, 0, 0.40], [0, 0.96, 0, 0.36], [0, 1.04, 0, 0.40]], { n: 26, finish: 0.88, mat: M.METAL });
      ironBand(s, brass, K.gold, 1.00, 0.40, 0.055, 14);
      ironBand(s, brass, K.gold, 0.66, 0.40, 0.042, 12);
      ironBand(s, brass, K.gold, 0.28, 0.44, 0.046, 12);
      for (const sd of [-1, 1]) s.stud(brass, sd * 0.46, 0.30, 0, 0.10, 0.10, 0.10, { finish: 1, mat: M.METAL });
      s.stud(0x0a0a0c, 0, 1.04, 0, 0.28, 0.04, 0.28, { mat: M.METAL });
      coralBranch(s, 0xc83e48, 0xe48878, [-0.35, 0.50, 0.18], [-0.8, 0.7, 0.4], 0.28, 0.052, 0x2e323c);
      barnacles(s, 12, (u, v) => { const a = u * tau; return [sin(a) * (0.42 - v * 0.07), v * 0.85, cos(a) * (0.42 - v * 0.07)]; }, 0.052, { seed: 331 });
    }, (s) => {
      s.stud(0xe45a10, 0, 1.01, 0, 0.18, 0.04, 0.18);
    }, false, M.METAL);
    can.rotation.x = -0.6;
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 1.18, 0.75, 0.58], 'root', (s) => {
        jointLimb(s, rock, [[0, 0, 0, 0.36], [sd * 0.25, -0.35, 0.25, 0.29], [sd * 0.30, -0.62, 0.40, 0.23]], { mat: M.STONE, baseCol: rock, tipCol: rock2, flare: 1.28, embed: 0.16 });
        fan(s, rock2, [sd * 0.30, -0.66, 0.40], [[sd * 0.0, -0.75, 0.78], [sd * 0.30, -0.75, 0.88], [sd * 0.64, -0.75, 0.68]], { rib: dark, scallop: 0.42, baseCol: rock });
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 1.14, 0.55, -0.58], 'root', (s) => {
        jointLimb(s, rock, [[0, 0, 0, 0.44], [sd * 0.35, -0.20, 0.20, 0.33], [sd * 0.40, -0.45, 0.45, 0.23]], { mat: M.STONE, baseCol: rock, tipCol: rock2, flare: 1.25, embed: 0.18 });
        fan(s, rock2, [sd * 0.40, -0.50, 0.45], [[sd * 0.15, -0.55, 0.82], [sd * 0.45, -0.55, 0.88], [sd * 0.76, -0.55, 0.62]], { rib: dark, scallop: 0.42, baseCol: rock });
      });
    }
    R.info = { anim: 'toad', h: 2.7 };
    return R;
  },

  // ── 3. Fırtına İkizleri (30. bölüm) — fırtına gümüşü ve gece kuzgunu tüylü dev harpiler ──
  (v = 0) => {
    const P = v
      ? { f: 0x242840, dorsal: 0x121426, f2: 0x424a6e, belly: 0x5c6688, crest: 0xd81c2e, glow: 0xe84234, eye: 0xe8a418 }
      : { f: 0x8ea0ba, dorsal: 0x445878, f2: 0x62789a, belly: 0xc2cede, crest: 0x1c66e0, glow: 0x32b8f0, eye: 0xdc281c };
    const beak = 0xdc8210, dark = 0x121626;
    const R = new Rig(v ? 'firtina_kara' : 'firtina_ak', M.CLOTH);
    R.part('body', [0, 0.85, 0], 'root', (s) => {
      const birdPaint = makeSkinPaint({
        dorsal: P.dorsal, dorsalMin: 0.10, dorsalMax: 0.52,
        belly: P.belly, bellyAxis: 'y', bellyMin: -0.44, bellyMax: -0.05,
        spot: P.f2, spotFreq: 6.5, spotThresh: 0.52, spotStrength: 0.68,
        dark, seed: 401 + v * 7,
      });
      fish(s, P.f, -0.76, 0.58, 0, 0.56, 0.53, [[0, 0.35], [0.30, 0.93], [0.65, 1.0], [1, 0.68]], {
        n: 36, steps: 24, finish: 0.16, mat: M.CLOTH, paint: birdPaint,
        warp: (p, a, vv) => {
          const feather = sin(a * 12 + vv * 18) * 0.015 * sin(vv * pi);
          return [p[0] + sin(a) * feather, p[1], p[2] + cos(a) * feather, p[3]];
        },
      });
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.125;
        fan(s, i % 2 ? P.f : P.f2, [[x, 0.05, -0.68], [x + 0.05, 0.0, -0.68]], [[x * 1.65, 0.22, -1.42], [x * 1.65 + 0.12, 0.12, -1.36]], { scallop: 0.12, rib: P.crest, baseCol: P.dorsal });
      }
    });
    R.part('head', [0, 0.28, 0.48], 'body', (s) => {
      const hPaint = makeSkinPaint({
        dorsal: P.dorsal, dorsalMin: 0.22, dorsalMax: 0.50,
        belly: P.belly, bellyAxis: 'z', bellyMin: 0.12, bellyMax: 0.36, bellyXMax: 0.28,
        dark, seed: 410 + v,
        sockets: [[-0.205, 0.265, 0.28, 0.16, 0.72], [0.205, 0.265, 0.28, 0.16, 0.72]],
      });
      // Tüylü boyun yakası gövdeye gömülüp kafayla tek parça akış oluşturur
      body(s, P.f, -0.22, 0.72, 0.39, 0.37, [[0, 0.76], [0.26, 0.90], [0.55, 1.0], [0.82, 0.88], [1, 0.08]], { z: 0.04, n: 32, steps: 16, mat: M.CLOTH, paint: hPaint });
      jointLimb(s, beak, [[0, 0.12, 0.24, 0.18, 0.14], [0, 0.08, 0.56, 0.105, 0.084], [0, -0.04, 0.74, 0.052, 0.042], [0, -0.15, 0.74, 0.008, 0.008]], { finish: 0.8, mat: M.EYE, baseCol: P.f, tipCol: 0x9c4608, flare: 1.15, embed: 0.08 });
      teeth(s, 0xe8e0cc, [-0.085, 0.02, 0.40], [-0.04, -0.02, 0.64], 4, 0.065, 0.016, -1, 0, 0x3a1014);
      teeth(s, 0xe8e0cc, [0.085, 0.02, 0.40], [0.04, -0.02, 0.64], 4, 0.065, 0.016, -1, 0, 0x3a1014);
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.205, 0.265, 0.285, 0.112, sd, { iris: P.eye, browCol: dark, skinCol: P.f, angry: 1.45 });
        s.stud(dark, sd * 0.06, 0.165, 0.51, 0.020, 0.015, 0.015, { mat: M.STONE });
      }
      for (let i = 0; i < 6; i++) spike(s, P.crest, [(i - 2.5) * 0.062, 0.43, -0.04 - Math.abs(i - 2.5) * 0.04], [(i - 2.5) * 0.3, 1, -0.9], 0.48 - Math.abs(i - 2.5) * 0.05, 0.054, { baseCol: P.dorsal, tipCol: P.glow, mat: M.FIN });
    }, (s) => {
      for (let i = 0; i < 4; i++) s.stud(P.glow, (i - 1.5) * 0.09, 0.75 - Math.abs(i - 1.5) * 0.05, -0.34, 0.028, 0.036, 0.028);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.40, 1.05, 0.05], 'root', (s) => {
      jointLimb(s, P.f, [[0, 0, 0, 0.155, 0.092], [sd * 0.55, 0.16, -0.05, 0.115, 0.052], [sd * 1.08, 0.11, -0.15, 0.064, 0.032]], { mat: M.CLOTH, baseCol: P.dorsal, flare: 1.32, embed: 0.10 });
      const feathers = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; feathers.push([sd * (0.12 + t * 1.12), 0.12 - t * t * 0.32 - (1 - t) * 0.36, -0.22 - (1 - t) * 0.46]); }
      fan(s, P.f2, [[0, 0, 0], [sd * 0.55, 0.16, -0.05], [sd * 1.08, 0.11, -0.15]], feathers, { scallop: 0.36, rib: P.dorsal, ribR: 0.022, baseCol: P.f });
      for (let i = 0; i < 4; i++) spike(s, P.crest, [sd * (0.78 + i * 0.11), 0.0 - i * 0.06, -0.30 - i * 0.04], [sd * 0.42, -0.2, -1], 0.34, 0.044, { baseCol: P.f2, tipCol: P.glow, mat: M.FIN });
    }, (s) => {
      for (let i = 0; i < 3; i++) s.stud(P.glow, sd * (0.87 + i * 0.14), -0.06 - i * 0.06, -0.56 - i * 0.05, 0.030, 0.030, 0.038);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.22, 0.46, 0.10], 'root', (s) => {
      jointLimb(s, beak, [[0, 0, 0, 0.082], [0, -0.22, 0.05, 0.056], [0, -0.34, 0.08, 0.048]], { mat: M.STONE, baseCol: P.f, flare: 1.35, embed: 0.08 });
      ironBand(s, K.gold, 0xe8d49c, -0.28, 0.062, 0.016, 6, 0.065);
      claws(s, dark, [0, -0.36, 0.10], [0, -0.6, 1], 3, 0.175, 0.038, 0.084, beak);
    });
    R.info = { anim: 'bird', h: 1.6, boss: true };
    return R;
  },

  // ── 4. Hortum İkizleri (40. bölüm) — boğumlu tek parça dev fil fokları (3 öfke kademesi) ──
  (v = 0, tier = 0) => {
    const TIERS = v
      ? [[0x485668, 0x26303e, 0x728296], [0x7a4238, 0x42201c, 0xa86858], [0x641e6c, 0x320c3a, 0x983aa0]]
      : [[0x683c24, 0x3c2012, 0x966442], [0x8e3818, 0x4e1a0a, 0xc06234], [0x841818, 0x420a0a, 0xc63a28]];
    const [skin, dorsal, skin2] = TIERS[tier], belly = 0xc8ae8e, dark = 0x1c100c, tusk = 0xe2d2aa;
    const R = new Rig('hortum' + v + tier, M.SCALE);
    R.part('body', [0, 0.62, -0.20], 'root', (s) => {
      const sealPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.16, dorsalMax: 0.58,
        belly, bellyAxis: 'y', bellyMin: -0.50, bellyMax: -0.14,
        spot: skin2, spotFreq: 4.5, spotThresh: 0.56, spotStrength: 0.65,
        dark, seed: 501 + v * 11,
      });
      // Yağ kıvrımları doğrudan tek parça fok gövdesinin yüzeyinde yontulmuş!
      fish(s, skin, -0.96, 0.78, 0, 0.93, 0.61, [[0, 0.36], [0.30, 0.91], [0.65, 1.0], [1, 0.85]], {
        n: 40, steps: 28, finish: 0.34, mat: M.SCALE, paint: sealPaint,
        warp: (p, a, vv) => {
          const roll = sin(vv * pi * 10) * 0.028 * sin(vv * pi);
          return [p[0] + sin(a) * roll, p[1] + cos(a) * roll * 0.7, p[2], p[3]];
        },
      });
    }, tier > 0 ? (s) => {
      const gc = tier >= 2 ? 0xe44c10 : 0xe8861c;
      for (let i = 0; i < 4 + tier * 2; i++) {
        const z = 0.42 - i * 0.20;
        s.line(gc, 0.020, Array.from({ length: 7 }, (_, j) => { const a = (j / 6 - 0.5) * 2.0; return [sin(a) * 0.92, cos(a) * 0.60, z + (j % 2) * 0.05]; }));
      }
    } : null);
    R.part('head', [0, 0.20, 0.72], 'body', (s) => {
      const hPaint = makeSkinPaint({
        dorsal, dorsalMin: 0.25, dorsalMax: 0.68,
        belly: skin2, bellyAxis: 'z', bellyMin: 0.22, bellyMax: 0.52, bellyXMax: 0.42,
        dark, seed: 508 + v,
        sockets: [[-0.305, 0.425, 0.42, 0.17, 0.75], [0.305, 0.425, 0.42, 0.17, 0.75], [0, -0.10, 0.55, 0.28, 0.55]],
      });
      // Boyun gövdeden kalın akışla kafaya ve şişkin yanaklara geçer
      body(s, skin, -0.36, 1.06, 0.64, 0.54, [[0, 0.80], [0.22, 0.96], [0.50, 1.0], [0.78, 0.88], [1, 0.06]], {
        z: 0.08, n: 36, steps: 18, finish: 0.32, mat: M.SCALE, paint: hPaint,
        warp: (p, a, vv) => {
          const front = Math.max(0, cos(a));
          const muzzle = front ** 2 * sin(Math.max(0, Math.min(1, (vv - 0.14) / 0.42)) * pi) * 0.14;
          return [p[0], p[1], p[2] + muzzle, p[3]];
        },
      });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.305, 0.425, 0.425, 0.115, sd, { iris: tier >= 2 ? 0xe02c10 : 0x3a1c0a, browCol: dark, skinCol: skin, angry: 1.45 });
        spike(s, tusk, [sd * 0.255, -0.12, 0.47], [sd * 0.2, -1, 0.36], 0.48, 0.084, { baseCol: skin, bend: 0.06, finish: 0.9, mat: M.EYE });
        s.oval(K.gold, 0.022, sd * 0.285, -0.28, 0.525, 0.068, 0.028, { finish: 1, mat: M.METAL });
        for (let k = 0; k < 5; k++) s.line(dark, 0.011, [[sd * 0.20, -0.03 + k * 0.028, 0.55], [sd * 0.54, -0.07 + k * 0.058, 0.48]], { mat: M.STONE });
      }
      grin(s, 0.26, -0.12, 0.56, { col: dark, lip: skin2, skin, n: 6, len: 0.065, lower: false });
    });
    R.part('nose', [0, 0.38, 0.50], 'head', (s) => {
      const trPaint = makeGradPaint(skin, dorsal, { start: 0.15, end: 0.92, midCol: skin2 });
      jointLimb(s, skin, [
        [0, 0, 0, 0.23, 0.21],
        [0, -0.08, 0.25, 0.205, 0.185],
        [0, -0.30, 0.425, 0.175, 0.155],
        [0, -0.58, 0.445, 0.155, 0.135],
        [0, -0.76, 0.405, 0.145, 0.125],
      ], {
        n: 24, steps: 26, finish: 0.32, mat: M.SCALE, paint: trPaint, flare: 1.24, embed: 0.12,
      });
      for (const sd of [-1, 1]) s.stud(dark, sd * 0.062, -0.81, 0.425, 0.044, 0.028, 0.044, { mat: M.SKIN });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xe46210, sd * 0.062, -0.81, 0.44, 0.024, 0.016, 0.020);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.70, 0.45, 0.35], 'root', (s) => {
      jointLimb(s, skin, [[0, 0, 0, 0.23, 0.15], [sd * 0.25, -0.28, 0.20, 0.205, 0.084], [sd * 0.30, -0.42, 0.35, 0.165, 0.054]], { mat: M.SCALE, baseCol: dorsal, tipCol: skin2, flare: 1.28, embed: 0.14 });
      claws(s, dark, [sd * 0.30, -0.44, 0.48], [0, -0.3, 1], 4, 0.11, 0.032, 0.082, skin2);
    });
    const tail = chain(R, 'tail', 'body', [0, -0.10, -0.88], [{
      l: 0.42, r: 0.42, d: 0.30, col: skin,
      build: (s, e) => { for (const sd of [-1, 1]) fan(s, skin2, e, [[sd * 0.20, e[1], e[2] - 0.05], [sd * 0.58, e[1] - 0.10, e[2] - 0.36], [sd * 0.26, e[1] - 0.10, e[2] - 0.47]], { scallop: 0.3, rib: dark, baseCol: skin }); },
    }], [0, -0.3, -1]);
    R.info = { anim: 'seal', h: 1.5, tail };
    return R;
  },

  // ── 5. Taş Devler (50. bölüm) — tek blok yontma antik deniz putu, yosun örtüsü ve mistik rünler ──
  (v = 0) => {
    const stone = v ? 0x3e524a : 0x564e44, stone2 = v ? 0x62786e : 0x7c7264, moss = 0x245e22, dark = 0x1a1a18;
    const glowC = v ? 0x28d8a8 : 0xe8901c;
    const R = new Rig('tasdev' + v, M.STONE);
    const HP = [[0, 0.90], [0.25, 1.0], [0.60, 0.95], [0.85, 0.83], [1, 0.36]];
    R.part('body', [0, 0.0, 0], 'root', (s) => {
      body(s, 0x32302c, 0, 0.38, 1.24, 0.98, [[0, 1], [0.7, 0.96], [1, 0.88]], { steps: 5, finish: 0.08, mat: M.STONE });
      const idolPaint = makeSkinPaint({
        dorsal: moss, dorsalMin: 2.25, dorsalMax: 2.95,
        belly: 0x34322e, bellyAxis: 'y', bellyMin: 0.30, bellyMax: 0.85,
        spot: stone2, spotFreq: 3.0, spotThresh: 0.54, spotStrength: 0.65,
        dark, seed: 601 + v * 13,
        sockets: [[-0.42, 1.92, 0.72, 0.34, 0.92], [0.42, 1.92, 0.72, 0.34, 0.92], [0, 1.42, 0.98, 0.22, 0.6]],
      });
      // Göz oyukları, elmacık kemikleri ve alın rölyefi doğrudan tek taş bloğuna yontulmuş!
      body(s, stone, 0.30, 2.72, 1.02, 0.84, HP, {
        n: 44, steps: 22, shape: 0.82, finish: 0.08, mat: M.STONE, paint: idolPaint,
        warp: (p, a, t) => {
          const front = Math.max(0, cos(a));
          const crack = (orgNoise(p[0], p[1], p[2], 4.2, 601 + v) - 0.5) * 0.06;
          // Göz çukurları içeri oyulur, elmacık kemikleri dışarı yontulur
          const caveL = Math.exp(-(((p[0] + 0.42) ** 2 + (p[1] - 1.92) ** 2) / 0.065)) * front * -0.14;
          const caveR = Math.exp(-(((p[0] - 0.42) ** 2 + (p[1] - 1.92) ** 2) / 0.065)) * front * -0.14;
          const cheekL = Math.exp(-(((p[0] + 0.60) ** 2 + (p[1] - 1.32) ** 2) / 0.09)) * front * 0.14;
          const cheekR = Math.exp(-(((p[0] - 0.60) ** 2 + (p[1] - 1.32) ** 2) / 0.09)) * front * 0.14;
          const browRidge = Math.exp(-(((p[1] - 2.24) ** 2) / 0.025)) * front * 0.15;
          return [p[0] * (1 + sin(t * 31 + a * 3) * 0.015) + sin(a) * crack, p[1], p[2] + caveL + caveR + cheekL + cheekR + browRidge + cos(a) * crack, p[3]];
        },
      });
      s.line(stone2, 0.044, Array.from({ length: 25 }, (_, i) => { const a = (i / 24 - 0.5) * 2.8; return [sin(a) * 0.90, 2.52, cos(a) * 0.74]; }), { mat: M.STONE });
      barnacles(s, 24, (u, t) => onBody(0.30, 2.72, 1.02, 0.84, HP, (u - 0.5) * 4, t * 0.48, 0.99), 0.068, { seed: 611 + v });
      // Yontma burun köprüsü ve antik kulaklar gövdeye derin gömülü
      jointLimb(s, stone, [[0, 2.20, 0.68, 0.21, 0.16], [0, 1.75, 0.94, 0.23, 0.17], [0, 1.45, 0.97, 0.26, 0.15]], { finish: 0.08, mat: M.STONE, baseCol: stone2, flare: 1.15, embed: 0.12 });
      for (const sd of [-1, 1]) {
        s.stud(dark, sd * 0.42, 1.92, 0.67, 0.20, 0.15, 0.10, { mat: M.STONE });
        s.stud(stone, sd * 0.96, 1.80, 0.0, 0.16, 0.44, 0.23, { mat: M.STONE, paint: makeGradPaint(stone, stone2, { start: 0.2, end: 0.8 }) });
        s.oval(K.brass, 0.032, sd * 1.04, 1.38, 0.0, 0.12, 0.14, { finish: 0.9, mat: M.METAL });
        s.stud(dark, sd * 0.105, 1.42, 1.04, 0.062, 0.042, 0.042, { mat: M.STONE });
      }
      for (let i = 0; i < 11; i++) {
        const a = (i / 10 - 0.5) * 2.7;
        jointLimb(s, moss, [[sin(a) * 0.70, 2.90, cos(a) * 0.50, 0.065], [sin(a) * 0.87, 2.60, cos(a) * 0.64, 0.052], [sin(a) * 0.92, 2.28, cos(a) * 0.64 + 0.06, 0.018]], { mat: M.FIN, baseCol: stone, tipCol: 0x36802c, embed: 0.08 });
      }
    }, (s) => {
      for (const sd of [-1, 1]) {
        s.stud(glowC, sd * 0.42, 1.92, 0.75, 0.12, 0.088, 0.052);
        s.stud(v ? 0x98ffe0 : 0xffdf8c, sd * 0.42, 1.92, 0.785, 0.046, 0.036, 0.022);
        s.line(glowC, 0.024, [[sd * 0.54, 1.56, 0.74], [sd * 0.72, 1.42, 0.67], [sd * 0.66, 1.18, 0.69]]);
      }
      s.line(glowC, 0.028, [[0, 2.72, 0.72], [0.16, 2.52, 0.77], [0, 2.34, 0.79], [-0.16, 2.52, 0.77], [0, 2.72, 0.72]]);
    });
    R.part('jaw', [0, 1.05, 0.55], 'body', (s) => {
      limb(s, stone, [[-0.58, 0, -0.06, 0.20], [0, -0.05, 0.26, 0.21], [0.58, 0, -0.06, 0.20]], { finish: 0.08, mat: M.STONE, paint: makeSkinPaint({ spot: stone2, spotFreq: 4.5, spotThresh: 0.55, seed: 633 }) });
      s.stud(dark, 0, 0.12, 0.32, 0.30, 0.092, 0.082, { mat: M.STONE });
      barnacles(s, 8, (u, t) => [(u - 0.5) * 1.02, -0.10 + t * 0.06, 0.25 + Math.cos((u - 0.5) * 2) * 0.05], 0.046, { seed: 631 });
    }, (s) => {
      s.stud(glowC, 0, 0.13, 0.34, 0.19, 0.050, 0.036);
    });
    R.info = { anim: 'head', h: 3.0 };
    return R;
  },
];

export const BOSS_VIEWS = [[0, 0], [1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [3, 0, 2], [4, 0], [4, 1]];

const cache = new Map();
export function bossTemplate(i, v = 0, tier = 0) {
  const k = i + ':' + v + ':' + tier;
  if (!cache.has(k)) cache.set(k, BOSSES[i](v, tier));
  return cache.get(k);
}
