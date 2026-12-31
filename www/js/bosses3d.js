// Beş boss: Kral Kıskaç, Kaptan Demirkanca, Kraken, Mors Amiral, Hayalet Kaptan
import { Rig, K, eye, body, bands, limb, ROUND, sin, cos, pi, tau } from './kit.js';

const HEAD = [[0, 0.05], [0.12, 0.62], [0.35, 0.96], [0.6, 1], [0.85, 0.82], [1, 0.03]];

function crown(s, y, r, h = 0.22) {
  body(s, K.gold, y, h * 0.55, r, r, [[0, 1], [1, 1]], { steps: 2, finish: 1 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * tau;
    limb(s, K.gold, [[cos(a) * r, y + h * 0.5, sin(a) * r, 0.05], [cos(a) * r * 0.95, y + h, sin(a) * r * 0.95, 0.006]], { finish: 1 });
    s.stud(i % 2 ? 0xff3355 : 0x33c9ff, cos(a) * r * 1.01, y + h * 0.28, sin(a) * r * 1.01, 0.035, 0.035, 0.02, { finish: 1 });
  }
}

const BOSSES = [
  // 1. Kral Kıskaç
  () => {
    const shell = 0xd93a24, shell2 = 0xff7040;
    const R = new Rig('kiskac');
    R.part('body', [0, 0.95, 0], 'root', (s) => {
      body(s, shell, -0.4, 1.05, 1.45, 0.95, [[0, 0.6], [0.3, 1], [0.7, 0.93], [1, 0.04]], { steps: 10, finish: 0.4 });
      body(s, 0xffd6b0, -0.44, 0.3, 1.2, 0.8, [[0, 0.3], [0.5, 1], [1, 0.85]], { steps: 3 });
      for (let i = 0; i < 9; i++) s.stud(shell2, (i - 4) * 0.28, 0.42 + sin(i) * 0.08, 0.83 - abs(i - 4) * 0.04, 0.07, 0.05, 0.03);
      for (const sd of [-1, 1]) {
        limb(s, shell2, [[sd * 0.35, 0.4, 0.55, 0.09], [sd * 0.42, 0.9, 0.62, 0.08]]);
        eye(s, sd * 0.42, 1.02, 0.62, 0.22, { iris: 0x2b2b3a, angry: sd * 1.4 });
      }
      limb(s, 0x6a1610, [[-0.3, 0.05, 0.88, 0.05], [0, -0.05, 0.94, 0.06], [0.3, 0.05, 0.88, 0.05]]);
      for (let i = -2; i <= 2; i++) s.stud(K.white, i * 0.12, -0.02, 0.93, 0.035, 0.05, 0.03);
      crown(s, 0.55, 0.42, 0.55);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 1.3, 1.0, 0.3], 'root', (s) => {
        limb(s, shell, [[0, 0, 0, 0.2], [sd * 0.35, 0.3, 0.3, 0.17]]);
        body(s, shell, 0.2, 0.9, 0.42, 0.3, [[0, 0.5], [0.4, 1], [1, 0.4]], { x: sd * 0.5, z: 0.45, steps: 6, finish: 0.4 });
        limb(s, shell2, [[sd * 0.62, 1.05, 0.5, 0.17], [sd * 0.78, 1.55, 0.55, 0.1], [sd * 0.72, 1.75, 0.5, 0.02]]);
        limb(s, shell, [[sd * 0.32, 1.0, 0.5, 0.14], [sd * 0.3, 1.45, 0.55, 0.08], [sd * 0.36, 1.6, 0.5, 0.02]]);
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 1.1, 0.7, 0], 'root', (s) => {
        for (let i = 0; i < 3; i++) {
          const z = 0.4 - i * 0.4;
          limb(s, shell2, [[0, 0, z, 0.12], [sd * 0.55, 0.25, z, 0.1], [sd * 0.75, -0.7, z, 0.03]]);
        }
      });
    }
    R.info = { anim: 'crab', h: 2.3 };
    return R;
  },

  // 2. Kaptan Demirkanca: kanca el, kırmızı ceket, kocaman tromblon
  () => {
    const coat = 0xa3202c;
    const R = new Rig('demirkanca');
    R.part('body', [0, 1.3, 0], 'root', (s) => {
      body(s, coat, -0.15, 1.35, 0.78, 0.62, [[0, 0.95], [0.3, 1.05], [0.6, 1], [0.85, 0.9], [1, 0.6]], { steps: 10 });
      body(s, 0xfff2d8, 0.45, 0.85, 0.32, 0.2, [[0, 0.4], [0.5, 1], [1, 0.8]], { z: 0.48, steps: 5 });
      body(s, 0x3a2016, -0.12, 0.2, 0.8, 0.64, [[0, 1], [1, 1]], { steps: 2 });
      s.stud(K.gold, 0, -0.02, 0.64, 0.14, 0.12, 0.05, { finish: 1 });
      for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) s.stud(K.gold, sd * 0.38, 0.35 + i * 0.22, 0.55, 0.045, 0.045, 0.03, { finish: 1 });
      for (const sd of [-1, 1]) {
        body(s, K.gold, 1.05, 0.12, 0.2, 0.2, [[0, 0.3], [0.5, 1], [1, 0.3]], { x: sd * 0.72, steps: 3, finish: 1 });
        for (let i = 0; i < 5; i++) limb(s, K.gold, [[sd * (0.58 + i * 0.07), 1.02, 0.1, 0.02], [sd * (0.6 + i * 0.07), 0.85, 0.12, 0.012]], { finish: 1 });
      }
    });
    R.part('head', [0, 1.15, 0], 'body', (s) => {
      body(s, K.skin, 0, 0.95, 0.46, 0.44, HEAD, { steps: 10, finish: -1 });
      body(s, 0x17131c, -0.05, 0.6, 0.47, 0.4, [[0, 0.4], [0.3, 1], [0.7, 0.95], [1, 0.8]], { z: 0.1, steps: 6 });
      s.stud(K.skin2, 0, 0.5, 0.44, 0.13, 0.11, 0.1, { finish: -1 });
      eye(s, 0.17, 0.62, 0.36, 0.1, { angry: 1 });
      s.stud(0x111111, -0.17, 0.62, 0.38, 0.12, 0.1, 0.04);
      s.line(0x111111, 0.02, [[-0.45, 0.85, 0.05], [-0.17, 0.66, 0.42], [0.35, 0.95, 0.15]]);
      s.line(0x17131c, 0.045, [[-0.32, 0.8, 0.36], [-0.05, 0.75, 0.44]]);
      s.line(0x17131c, 0.045, [[0.32, 0.8, 0.36], [0.05, 0.75, 0.44]]);
      body(s, 0x1e1a24, 0.72, 0.42, 1.05, 0.42, [[0, 1], [0.4, 0.85], [1, 0.05]], { steps: 6, shape: 0.6 });
      s.oval(K.gold, 0.025, 0, 0.88, 0.42, 0.85, 0.03);
      s.stud(K.white, 0, 1.0, 0.36, 0.1, 0.09, 0.03);
      for (const sd of [-1, 1]) s.stud(K.white, sd * 0.05, 0.9, 0.37, 0.025, 0.06, 0.015);
    });
    R.part('armL', [-0.85, 0.95, 0], 'body', (s) => {
      limb(s, coat, [[0, 0, 0, 0.22], [-0.1, -0.45, 0.1, 0.2], [-0.12, -0.8, 0.2, 0.16]]);
      body(s, 0xfff2d8, -0.95, 0.12, 0.15, 0.15, [[0, 1], [1, 1]], { x: -0.12, z: 0.2, steps: 2 });
      limb(s, K.steel, [[-0.12, -0.98, 0.2, 0.05], [-0.12, -1.25, 0.25, 0.045], [-0.05, -1.4, 0.4, 0.04], [0.05, -1.3, 0.48, 0.03], [0.07, -1.18, 0.44, 0.01]], { finish: 1 });
    });
    R.part('armR', [0.85, 0.95, 0], 'body', (s) => {
      limb(s, coat, [[0, 0, 0, 0.22], [0.1, -0.35, 0.25, 0.2], [0.12, -0.55, 0.5, 0.16]]);
      s.stud(K.skin, 0.12, -0.62, 0.65, 0.16, 0.16, 0.15, { finish: -1 });
      limb(s, 0x5a3a24, [[0.12, -0.75, 0.55, 0.09], [0.12, -0.62, 0.95, 0.1]]);
      limb(s, K.brass, [[0.12, -0.6, 0.75, 0.12], [0.12, -0.55, 1.4, 0.14], [0.12, -0.55, 1.55, 0.22], [0.12, -0.55, 1.58, 0.2]], { finish: 1 });
    });
    R.part('legL', [-0.35, 1.25, 0], 'root', (s) => {
      limb(s, 0x2b2230, [[0, 0, 0, 0.24], [0, -0.6, 0.05, 0.2], [0, -1.05, 0.08, 0.16]]);
      body(s, K.black, -1.25, 0.35, 0.2, 0.3, [[0, 0.8], [0.4, 1], [1, 0.75]], { z: 0.12, steps: 4, finish: 0.3 });
    });
    R.part('legR', [0.35, 1.25, 0], 'root', (s) => {
      limb(s, 0x2b2230, [[0, 0, 0, 0.24], [0, -0.5, 0.05, 0.2]]);
      limb(s, 0x7a5232, [[0, -0.55, 0.05, 0.12], [0, -1.25, 0.05, 0.07]]);
      s.stud(K.steel, 0, -1.25, 0.05, 0.08, 0.04, 0.08, { finish: 1 });
    });
    R.info = { anim: 'boss', h: 3.5 };
    return R;
  },

  // 3. Kraken: dev yeşil ahtapot kafa, kocaman gözler, yükselen kollar
  () => {
    const sk = 0x2f9a7a, sk2 = 0x6fd6a6;
    const R = new Rig('kraken');
    R.part('body', [0, 0.4, 0], 'root', (s) => {
      body(s, sk, -0.4, 3.2, 1.7, 1.4, [[0, 0.95], [0.2, 1], [0.5, 0.95], [0.78, 0.72], [0.93, 0.4], [1, 0.03]], { steps: 12, finish: 0.3 });
      for (let i = 0; i < 18; i++) s.stud(sk2, cos(i * 2.4) * 1.3, 1.2 + (i % 6) * 0.3, sin(i * 2.4) * 1.0 + 0.2, 0.09, 0.09, 0.04);
      for (const sd of [-1, 1]) {
        eye(s, sd * 0.62, 0.75, 1.15, 0.38, { iris: 0xffc12a, angry: sd * 1.5, pupil: 0x150a0a });
      }
      body(s, 0x1d5e4a, -0.35, 0.45, 0.65, 0.4, [[0, 0.3], [0.5, 1], [1, 0.4]], { z: 1.1, steps: 4 });
      limb(s, 0x2a1a1a, [[-0.18, -0.1, 1.45, 0.1], [0, -0.32, 1.55, 0.05]], { finish: 0.6 });
      limb(s, 0x2a1a1a, [[0.18, -0.1, 1.45, 0.1], [0, -0.32, 1.55, 0.05]], { finish: 0.6 });
    });
    const legs = [];
    for (let i = 0; i < 8; i++) {
      const sd = i < 4 ? -1 : 1, j = i % 4, nm = 'tent' + i;
      legs.push(nm);
      R.part(nm, [sd * (1.2 + j * 0.25), 0.35, 0.8 - j * 0.5], 'root', (s) => limb(s, j % 2 ? sk : 0x268567, [
        [0, 0, 0, 0.32], [sd * 0.7, -0.1, 0.4, 0.25], [sd * 1.3, 0.25, 0.6, 0.17], [sd * 1.6, 0.9, 0.5, 0.1], [sd * 1.5, 1.4, 0.4, 0.04], [sd * 1.3, 1.55, 0.35, 0.005]]));
    }
    R.info = { anim: 'kraken', h: 3.2, legs };
    return R;
  },

  // 4. Mors Amiral: iki köşeli amiral şapkası, apoletler, madalyalar
  () => {
    const brown = 0x8b5a3c, dark = 0x6b4128;
    const R = new Rig('morsamiral');
    R.part('body', [0, 0, 0], 'root', (s) => {
      body(s, 0x1d2a5e, 0, 1.9, 1.3, 1.15, [[0, 0.85], [0.25, 1], [0.6, 0.9], [0.85, 0.65], [1, 0.3]], { steps: 10 });
      body(s, 0xc28a62, 0.3, 1.0, 0.7, 0.45, [[0, 0.4], [0.5, 1], [1, 0.4]], { z: 0.78, steps: 5 });
      for (let i = 0; i < 3; i++) s.stud(i ? K.gold : 0xd83a3a, -0.5 + i * 0.22, 1.3, 1.0, 0.09, 0.09, 0.04, { finish: 1 });
      for (const sd of [-1, 1]) {
        body(s, K.gold, 1.62, 0.18, 0.35, 0.32, [[0, 0.3], [0.5, 1], [1, 0.3]], { x: sd * 1.0, steps: 3, finish: 1 });
        for (let i = 0; i < 6; i++) limb(s, K.gold, [[sd * (0.72 + i * 0.1), 1.62, 0.1, 0.03], [sd * (0.75 + i * 0.1), 1.35, 0.12, 0.02]], { finish: 1 });
      }
      for (let i = 0; i < 4; i++) s.stud(K.gold, 0, 0.3 + i * 0.3, 1.12, 0.06, 0.06, 0.03, { finish: 1 });
    });
    R.part('head', [0, 1.75, 0.25], 'body', (s) => {
      body(s, brown, -0.2, 0.95, 0.75, 0.7, HEAD, { steps: 10 });
      for (const sd of [-1, 1]) {
        s.stud(0xc28a62, sd * 0.22, 0.05, 0.6, 0.26, 0.22, 0.2);
        limb(s, 0xfff7e2, [[sd * 0.2, -0.05, 0.7, 0.08], [sd * 0.24, -0.6, 0.75, 0.055], [sd * 0.26, -0.85, 0.66, 0.012]], { finish: 0.6 });
        eye(s, sd * 0.27, 0.4, 0.55, 0.13, { iris: 0x2b1b10, angry: sd * 1.2 });
        for (let j = 0; j < 4; j++) s.line(0x3a2618, 0.014, [[sd * 0.3, -0.03 + j * 0.05, 0.78], [sd * 0.65, -0.08 + j * 0.09, 0.7]]);
      }
      s.stud(0x2a1a12, 0, 0.15, 0.75, 0.1, 0.07, 0.06);
      body(s, 0x141b3e, 0.62, 0.42, 1.25, 0.42, [[0, 1], [0.4, 0.85], [1, 0.05]], { steps: 6, shape: 0.6 });
      s.oval(K.gold, 0.03, 0, 0.82, 0.42, 1.05, 0.04);
      s.stud(K.gold, 0, 0.82, 0.43, 0.12, 0.12, 0.04, { finish: 1 });
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 1.15, 1.25, 0.2], 'root', (s) =>
        limb(s, dark, [[0, 0, 0, 0.26, 0.13], [sd * 0.3, -0.55, 0.2, 0.28, 0.08], [sd * 0.34, -0.85, 0.3, 0.01, 0.01]]));
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.55, 0.2, -0.6], 'root', (s) =>
        limb(s, dark, [[0, 0, 0, 0.22, 0.1], [sd * 0.4, -0.15, -0.35, 0.28, 0.06], [sd * 0.55, -0.18, -0.55, 0.01, 0.01]]));
    }
    R.info = { anim: 'waddle', h: 2.7 };
    return R;
  },

  // 5. Hayalet Kaptan: saydam uzun ceket, yeşil yanan gözler, zincir
  () => {
    const R = new Rig('hayaletkaptan');
    R.part('body', [0, 0.3, 0], 'root', (s) => {
      body(s, 0x7fe8c0, 0, 2.2, 0.85, 0.65, [[0, 0.5], [0.15, 0.9], [0.5, 0.85], [0.8, 0.95], [1, 0.7]], {
        steps: 10, warp: (p, a, v) => (v < 0.1 ? [p[0], p[1] + sin(a * 9) * 0.12, p[2], p[3]] : p),
      });
    }, (s) => {
      for (let i = 0; i < 5; i++) s.oval(0xbfffe6, 0.02, 0.15 + i * 0.06, 0.8 - i * 0.12, 0.72, 0.08, 0.05);
    }, true);
    R.part('head', [0, 2.45, 0], 'root', (s) => {
      body(s, 0x7fe8c0, 0, 0.8, 0.45, 0.42, HEAD, { steps: 10 });
      body(s, 0x5fc8a0, -0.25, 0.5, 0.45, 0.38, [[0, 0.3], [0.4, 1], [1, 0.8]], { z: 0.1, steps: 5 });
      body(s, 0x1a1a2e, 0.58, 0.45, 0.95, 0.42, [[0, 1], [0.35, 0.8], [1, 0.05]], { steps: 6, shape: 0.6 });
      s.stud(K.white, 0, 0.88, 0.4, 0.1, 0.09, 0.03);
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0x9cff6a, sd * 0.17, 0.48, 0.42, 0.12, 0.09, 0.05);
    }, true);
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.85, 2.1, 0.05], 'root', (s) => {
      limb(s, 0x7fe8c0, [[0, 0, 0, 0.2], [sd * 0.25, -0.5, 0.3, 0.16], [sd * 0.3, -0.85, 0.55, 0.12]]);
      for (let i = 0; i < 6; i++) s.oval(0x8a8f9a, 0.025, sd * 0.32, -0.95 - i * 0.12, 0.6, 0.06, 0.08, { finish: 1 });
    }, null, true);
    R.info = { anim: 'ghost', h: 3.3, fly: true };
    return R;
  },
];
function abs(x) { return x < 0 ? -x : x; }

const cache = [];
export function bossTemplate(i) {
  if (!cache[i]) cache[i] = BOSSES[i]();
  return cache[i];
}
