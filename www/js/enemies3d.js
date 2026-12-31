// Denizci düşmanlar: hepsi kodla modellenmiş, +Z'ye (kameraya) bakar, ayaklar y=0.
import { Rig, K, eye, body, bands, limb, ROUND, sin, cos, pi, tau } from './kit.js';

const stripe = [0xe23b32, 0xfff4ea];
const TORSO = [[0, 0.82], [0.2, 0.95], [0.5, 1], [0.8, 0.92], [1, 0.62]];
const HEAD = [[0, 0.05], [0.12, 0.62], [0.35, 0.96], [0.6, 1], [0.85, 0.82], [1, 0.03]];

// İnsan biçimli denizci iskeleti (tayfa, bombacı, buz topçusu, köpekbalığı, iskelet)
function biped(name, o) {
  const R = new Rig(name);
  const hip = o.hip ?? 0.52, tor = o.torso ?? 0.5, w = o.w ?? 0.34;
  R.part('body', [0, hip, 0], 'root', (s) => {
    if (o.shirt) bands(s, o.shirt, -0.05, tor, w, w * 0.8, TORSO);
    else body(s, o.coat ?? K.navy, -0.05, tor, w, w * 0.8, TORSO, { steps: 10 });
    body(s, o.belt ?? K.dark, -0.06, 0.09, w * 0.99, w * 0.82, [[0, 1], [1, 1]], { steps: 2 });
    s.stud(K.gold, 0, -0.02, w * 0.8, 0.06, 0.05, 0.03, { finish: 1 });
    o.torsoExtra?.(s, w, tor);
  });
  R.part('head', [0, tor - 0.02, 0], 'body', (s) => o.head(s));
  for (const side of [-1, 1]) {
    const nm = side < 0 ? 'armL' : 'armR';
    R.part(nm, [side * (w + 0.04), tor - 0.1, 0], 'body', (s) => {
      limb(s, o.sleeve ?? o.coat ?? K.navy, [[0, 0.04, 0, 0.1], [side * 0.08, -0.16, 0.02, 0.095], [side * 0.1, -0.32, 0.05, 0.085]]);
      s.stud(o.hand ?? K.skin, side * 0.1, -0.4, 0.06, 0.1, 0.1, 0.09, { finish: o.handFinish ?? -1 });
      if (side > 0) o.rightHand?.(s);
      if (side < 0) o.leftHand?.(s);
    });
    R.part(side < 0 ? 'legL' : 'legR', [side * w * 0.46, hip, 0], 'root', (s) => {
      limb(s, o.pants ?? K.navy, [[0, 0.02, 0, 0.13], [0, -hip * 0.5, 0.01, 0.12], [0, -hip + 0.12, 0.02, 0.1]]);
      body(s, o.boot ?? K.black, -hip, 0.16, 0.12, 0.17, [[0, 0.8], [0.4, 1], [1, 0.7]], { z: 0.05, steps: 4 });
    });
  }
  R.info = { anim: 'biped', h: o.h ?? 1.45 };
  return R;
}

// Burun, yanak, kaş ile yuvarlak insan kafası
function humanHead(s, { skin = K.skin, r = 0.27, nose = 1, brow = K.dark, angry = 0.6, eyeR = 0.075, beard, y0 = 0 } = {}) {
  body(s, skin, y0, r * 2.05, r, r * 0.96, HEAD, { steps: 10, finish: -1 });
  s.stud(skin, 0, y0 + r * 0.82, r * 0.93, 0.085 * nose, 0.075 * nose, 0.08 * nose, { finish: -1 });
  for (const sd of [-1, 1]) {
    eye(s, sd * r * 0.36, y0 + r * 1.12, r * 0.74, eyeR, { angry: sd * angry * 0 });
    s.line(brow, 0.028, [[sd * r * 0.58, y0 + r * 1.42 - angry * 0.04, r * 0.82], [sd * r * 0.14, y0 + r * 1.34 + angry * 0.02, r * 0.95]]);
    s.stud(0xff9a8a, sd * r * 0.62, y0 + r * 0.78, r * 0.72, 0.06, 0.04, 0.03, { finish: -1 });
    s.stud(skin, sd * r * 0.98, y0 + r * 1.0, 0, 0.06, 0.08, 0.04, { finish: -1 });
  }
  s.line(0x8a3b30, 0.02, [[-0.07, y0 + r * 0.55, r * 0.88], [0, y0 + r * 0.5, r * 0.92], [0.07, y0 + r * 0.55, r * 0.88]]);
  if (beard) body(s, beard, y0 + r * 0.05, r * 0.75, r * 0.9, r * 0.75, [[0, 0.3], [0.4, 0.95], [1, 0.85]], { z: r * 0.18, steps: 5 });
}

const MODELS = {
  // Tayfa: çizgili tişörtlü, bandanalı korsan tayfası, elinde pala
  t: () => biped('tayfa', {
    shirt: [stripe[0], stripe[1], stripe[0], stripe[1], stripe[0]], pants: 0x2b3a6e, sleeve: stripe[1],
    head: (s) => {
      humanHead(s, { r: 0.26 });
      body(s, K.red, 0.31, 0.24, 0.275, 0.27, [[0, 1], [0.6, 0.85], [1, 0.02]], { steps: 5 });
      for (const k of [0, 1]) limb(s, K.red, [[-0.05, 0.36, -0.26, 0.04], [-0.12 - k * 0.05, 0.28, -0.36 - k * 0.05, 0.03], [-0.16 - k * 0.1, 0.18, -0.4, 0.005]]);
      s.oval(K.gold, 0.012, 0.27, 0.22, 0.02, 0.035, 0.035);
    },
    rightHand: (s) => {
      limb(s, K.steel, [[0.1, -0.42, 0.14, 0.035, 0.012], [0.1, -0.42, 0.45, 0.04, 0.012], [0.1, -0.38, 0.62, 0.005, 0.005]], { finish: 1 });
      s.stud(K.brass, 0.1, -0.42, 0.13, 0.06, 0.02, 0.05, { finish: 1 });
    },
  }),

  // Bombacı korsan: kara sakal, iki köşeli şapka, elinde bomba
  b: () => {
    const R = biped('bombaci', {
      coat: 0x2e2633, pants: 0x4b3a2f, belt: 0x6b3a1f, w: 0.37,
      torsoExtra: (s, w) => { for (const y of [0.1, 0.22, 0.34]) s.stud(K.gold, 0, y, w * 0.82, 0.03, 0.03, 0.02, { finish: 1 }); },
      head: (s) => {
        humanHead(s, { r: 0.27, beard: 0x1e1a22 });
        body(s, 0x1e1a22, 0.43, 0.2, 0.42, 0.18, [[0, 1], [0.5, 0.9], [1, 0.05]], { steps: 5, shape: 0.7 });
        s.patch(K.white, [[-0.06, 0.56, 0.17], [0.06, 0.56, 0.17], [0.05, 0.5, 0.17], [-0.05, 0.5, 0.17]], 0.01);
      },
      rightHand: (s) => {
        s.stud(K.black, 0.1, -0.32, 0.18, 0.16, 0.16, 0.16, { finish: 1 });
        limb(s, 0xc9a26b, [[0.1, -0.17, 0.18, 0.018], [0.12, -0.1, 0.2, 0.014]]);
      },
    });
    R.part('fuse', [0.1, -0.1, 0.2], 'armR', null, (s) => s.stud(0xffd24a, 0, 0, 0, 0.05, 0.05, 0.05));
    return R;
  },

  // Buz topçusu: kürklü parka, elinde buz parçası
  g: () => biped('buztopcu', {
    coat: 0x2d78c8, pants: 0x30416e, boot: 0x5a3c2a, sleeve: 0x2d78c8, hand: 0x7a4a2e, handFinish: 0,
    torsoExtra: (s, w, t) => body(s, K.white, -0.08, 0.1, w * 1.05, w * 0.88, [[0, 1], [1, 1]], { steps: 2 }),
    head: (s) => {
      humanHead(s, { r: 0.25, skin: 0xf2b08c });
      body(s, 0x2d78c8, 0.02, 0.62, 0.33, 0.33, [[0, 0.7], [0.5, 1], [0.9, 0.7], [1, 0.02]], { z: -0.07, steps: 6 });
      s.oval(K.white, 0.07, 0, 0.27, 0.2, 0.23, 0.27);
    },
    rightHand: (s) => s.stud(0xbfe9ff, 0.1, -0.4, 0.2, 0.15, 0.13, 0.13, { finish: 1 }),
  }),

  // İskelet denizci: kafatası, kaburga, yırtık şapka
  s: () => {
    const bone = 0xf1ead2;
    const R = new Rig('iskelet');
    R.part('body', [0, 0.6, 0], 'root', (s) => {
      limb(s, bone, [[0, -0.05, -0.05, 0.05], [0, 0.45, -0.06, 0.05]]);
      for (let i = 0; i < 4; i++) { const rw = 0.22 - i * 0.02; s.line(bone, 0.026, Array.from({ length: 15 }, (_, j) => { const a = -2.6 + j * 5.2 / 14; return [rw * sin(a), 0.12 + i * 0.09 - abs2(a) * 0.015, -0.05 + 0.17 * cos(a)]; })); }
      body(s, bone, -0.12, 0.14, 0.2, 0.14, [[0, 0.5], [0.5, 1], [1, 0.6]], { steps: 4 });
      body(s, 0x3a2e3e, 0.35, 0.18, 0.3, 0.22, [[0, 0.9], [1, 1]], { steps: 3 });
    });
    R.part('head', [0, 0.52, 0], 'body', (s) => {
      body(s, bone, 0, 0.5, 0.25, 0.24, HEAD, { steps: 10 });
      for (const sd of [-1, 1]) s.stud(0x1a1420, sd * 0.1, 0.24, 0.2, 0.075, 0.085, 0.05);
      s.stud(0x1a1420, 0, 0.13, 0.23, 0.03, 0.04, 0.02);
      for (let i = -2; i <= 2; i++) s.stud(bone, i * 0.04, 0.05, 0.21, 0.018, 0.03, 0.02);
      body(s, 0x2c2430, 0.36, 0.22, 0.38, 0.32, [[0, 1], [0.35, 0.62], [1, 0.03]], { steps: 5, shape: 0.9 });
    }, (s) => { for (const sd of [-1, 1]) s.stud(0x7dff9a, sd * 0.1, 0.24, 0.24, 0.032, 0.032, 0.02); });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.24, 0.38, 0], 'body', (s) => {
        limb(s, bone, [[0, 0, 0, 0.04], [sd * 0.06, -0.35, 0.04, 0.035]]);
        s.stud(bone, sd * 0.07, -0.4, 0.05, 0.06, 0.07, 0.04);
        if (sd > 0) limb(s, bone, [[0.07, -0.42, 0.06, 0.035], [0.07, -0.42, 0.36, 0.035]]);
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.11, 0.52, 0], 'root', (s) => {
        limb(s, bone, [[0, 0, 0, 0.045], [0, -0.48, 0.02, 0.04]]);
        body(s, 0x2c2430, -0.53, 0.1, 0.09, 0.15, [[0, 1], [1, 0.6]], { z: 0.05, steps: 2 });
      });
    }
    R.info = { anim: 'biped', h: 1.45 };
    return R;
  },

  // Köpekbalığı adam: gri, sırt yüzgeci, dişler, denizci pantolonu
  k: () => {
    const gray = 0x6f88a6, belly = 0xe9eef2;
    const R = biped('kopekbaligi', {
      coat: gray, sleeve: gray, pants: 0x1f2d5c, hand: gray, handFinish: 0, w: 0.38, torso: 0.55,
      torsoExtra: (s, w, t) => {
        body(s, belly, 0, t * 0.9, w * 0.62, w * 0.3, [[0, 0.6], [0.5, 1], [1, 0.7]], { z: w * 0.55, steps: 5 });
        limb(s, gray, [[0, t * 0.2, -w * 0.75, 0.1, 0.03], [0, t * 0.75, -w * 1.1, 0.04, 0.015], [0, t * 0.95, -w * 1.25, 0.004, 0.004]]);
      },
      head: (s) => {
        body(s, gray, 0, 0.62, 0.33, 0.34, [[0, 0.85], [0.4, 1], [0.75, 0.8], [1, 0.03]], { steps: 8 });
        body(s, belly, 0.0, 0.3, 0.27, 0.15, [[0, 0.6], [0.5, 1], [1, 0.3]], { z: 0.24, steps: 4 });
        s.line(0x3b1820, 0.035, [[-0.2, 0.12, 0.27], [0, 0.07, 0.33], [0.2, 0.12, 0.27]]);
        for (let i = -3; i <= 3; i++) s.stud(K.white, i * 0.055, 0.12 - abs2(i) * 0.008, 0.31 - abs2(i) * 0.01, 0.018, 0.03, 0.015);
        for (const sd of [-1, 1]) { eye(s, sd * 0.16, 0.38, 0.26, 0.07, { iris: 0x2d3a52 }); s.line(0x47586f, 0.012, [[sd * 0.3, 0.25, 0.1], [sd * 0.31, 0.15, 0.1]]); }
      },
    });
    return R;
  },

  // Yengeç: geniş kabuk, sapta gözler, iki büyük kıskaç, altı bacak
  y: () => {
    const shell = 0xe6492e, shell2 = 0xff7a4a;
    const R = new Rig('yengec');
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      body(s, shell, -0.14, 0.36, 0.5, 0.36, [[0, 0.65], [0.3, 1], [0.7, 0.92], [1, 0.05]], { steps: 8, finish: 0.4 });
      body(s, 0xffd6b0, -0.16, 0.1, 0.42, 0.3, [[0, 0.3], [0.5, 1], [1, 0.8]], { steps: 3 });
      for (const sd of [-1, 1]) {
        limb(s, shell2, [[sd * 0.13, 0.15, 0.2, 0.04], [sd * 0.15, 0.36, 0.26, 0.035]]);
        eye(s, sd * 0.15, 0.42, 0.28, 0.08, { iris: 0x2b2b3a });
        for (let i = 0; i < 3; i++) s.stud(shell2, sd * (0.15 + i * 0.12), 0.18, 0.28 - i * 0.05, 0.04, 0.03, 0.02);
      }
      s.line(0x7a1d18, 0.022, [[-0.08, 0.02, 0.33], [0, -0.02, 0.35], [0.08, 0.02, 0.33]]);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.45, 0.4, 0.1], 'root', (s) => {
        limb(s, shell, [[0, 0, 0, 0.07], [sd * 0.14, 0.12, 0.14, 0.06]]);
        body(s, shell, 0.08, 0.32, 0.15, 0.11, [[0, 0.5], [0.4, 1], [1, 0.4]], { x: sd * 0.2, z: 0.2, steps: 5, finish: 0.4 });
        limb(s, shell2, [[sd * 0.25, 0.38, 0.22, 0.06], [sd * 0.32, 0.55, 0.24, 0.035], [sd * 0.3, 0.62, 0.22, 0.008]]);
        limb(s, shell, [[sd * 0.13, 0.36, 0.22, 0.05], [sd * 0.12, 0.52, 0.24, 0.03], [sd * 0.14, 0.58, 0.22, 0.008]]);
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.4, 0.3, 0], 'root', (s) => {
        for (let i = 0; i < 3; i++) {
          const z = 0.12 - i * 0.15;
          limb(s, shell2, [[0, 0, z, 0.045], [sd * 0.25, 0.08, z, 0.035], [sd * 0.33, -0.3, z, 0.012]]);
        }
      });
    }
    R.info = { anim: 'crab', h: 0.85 };
    return R;
  },

  // Martı: beyaz gövde, sarı gaga, mavi denizci fuları, açılıp kapanan kanatlar
  m: () => {
    const R = new Rig('marti');
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      body(s, K.white, -0.25, 0.55, 0.3, 0.3, ROUND, { steps: 8 });
      body(s, 0xb9c3d1, 0.1, 0.25, 0.3, 0.3, [[0, 0.4], [0.5, 0.8], [1, 0.3]], { z: -0.08, steps: 4 });
      limb(s, 0xb9c3d1, [[0, -0.15, -0.25, 0.12, 0.04], [0, -0.22, -0.48, 0.06, 0.02], [0, -0.2, -0.55, 0.004, 0.004]]);
      body(s, K.blue, 0.02, 0.1, 0.27, 0.27, [[0, 1], [1, 1]], { steps: 2 });
      limb(s, K.blue, [[0, 0.04, 0.26, 0.05], [0.06, -0.08, 0.3, 0.04], [0.02, -0.16, 0.29, 0.01]]);
    });
    R.part('head', [0, 0.26, 0.08], 'body', (s) => {
      body(s, K.white, 0, 0.36, 0.2, 0.2, HEAD, { steps: 8 });
      limb(s, 0xffbf2a, [[0, 0.16, 0.16, 0.06, 0.045], [0, 0.13, 0.33, 0.035, 0.025], [0, 0.09, 0.42, 0.005, 0.005]], { finish: 0.5 });
      s.stud(0xff4b2a, 0, 0.11, 0.36, 0.02, 0.018, 0.015);
      for (const sd of [-1, 1]) eye(s, sd * 0.1, 0.24, 0.15, 0.055, { iris: 0x3a2a12 });
      body(s, K.white, 0.32, 0.09, 0.15, 0.15, [[0, 1], [1, 0.9]], { steps: 2 });
      body(s, K.navy, 0.4, 0.06, 0.16, 0.16, [[0, 1], [1, 0.02]], { steps: 2 });
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.24, 0.48, -0.02], 'root', (s) => {
        limb(s, K.white, [[0, 0, 0, 0.1, 0.05], [sd * 0.35, 0.06, -0.05, 0.12, 0.03], [sd * 0.65, 0.02, -0.1, 0.06, 0.015]]);
        limb(s, 0x2a2e38, [[sd * 0.5, 0.03, -0.09, 0.07, 0.014], [sd * 0.75, 0.01, -0.12, 0.004, 0.004]]);
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.1, 0.18, 0], 'root', (s) => {
        limb(s, 0xffa62a, [[0, 0, 0, 0.025], [0, -0.16, 0.04, 0.02]]);
        s.stud(0xffa62a, 0, -0.17, 0.08, 0.05, 0.015, 0.07);
      });
    }
    R.info = { anim: 'bird', h: 0.7, fly: true };
    return R;
  },

  // Papağan: kırmızı-mavi-sarı tüyler, kıvrık gaga, korsan bandanası
  r: () => {
    const R = new Rig('papagan');
    R.part('body', [0, 0.35, 0], 'root', (s) => {
      body(s, 0xe0342b, -0.25, 0.6, 0.26, 0.26, ROUND, { steps: 8 });
      body(s, 0xffd34a, -0.05, 0.32, 0.18, 0.1, [[0, 0.4], [0.5, 1], [1, 0.5]], { z: 0.2, steps: 4 });
      limb(s, K.blue, [[0, -0.15, -0.22, 0.1, 0.03], [0, -0.35, -0.5, 0.06, 0.02], [0, -0.42, -0.62, 0.005, 0.005]]);
      limb(s, 0xffd34a, [[0.04, -0.17, -0.22, 0.06, 0.02], [0.05, -0.33, -0.45, 0.004, 0.004]]);
    });
    R.part('head', [0, 0.3, 0.05], 'body', (s) => {
      body(s, 0xe0342b, 0, 0.36, 0.19, 0.19, HEAD, { steps: 8 });
      s.stud(K.white, 0, 0.16, 0.14, 0.12, 0.1, 0.06);
      limb(s, 0x2c2a33, [[0, 0.2, 0.15, 0.06, 0.05], [0, 0.17, 0.27, 0.04, 0.03], [0, 0.08, 0.3, 0.01, 0.01]], { finish: 0.6 });
      for (const sd of [-1, 1]) eye(s, sd * 0.1, 0.24, 0.14, 0.05, { iris: 0x1c1c1c });
      body(s, 0x1b1b2b, 0.25, 0.14, 0.2, 0.2, [[0, 1], [0.6, 0.8], [1, 0.02]], { steps: 3 });
      for (let i = 0; i < 4; i++) s.stud(K.white, cos(i * 1.6) * 0.18, 0.31, sin(i * 1.6) * 0.18, 0.025, 0.025, 0.012);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.2, 0.48, -0.02], 'root', (s) => {
        limb(s, 0xe0342b, [[0, 0, 0, 0.1, 0.05], [sd * 0.3, 0.05, -0.05, 0.12, 0.03], [sd * 0.55, 0.02, -0.08, 0.06, 0.012]]);
        limb(s, K.blue, [[sd * 0.38, 0.04, -0.07, 0.09, 0.012], [sd * 0.7, 0.0, -0.1, 0.004, 0.004]]);
        limb(s, 0x2fb54a, [[sd * 0.2, 0.02, -0.06, 0.08, 0.012], [sd * 0.45, -0.04, -0.09, 0.004, 0.004]]);
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.09, 0.12, 0], 'root', (s) => {
        limb(s, 0x6b6670, [[0, 0, 0, 0.022], [0, -0.1, 0.03, 0.018]]);
        s.stud(0x6b6670, 0, -0.11, 0.06, 0.05, 0.015, 0.06);
      });
    }
    R.info = { anim: 'bird', h: 0.75, fly: true };
    return R;
  },

  // Kirpi balığı: dikenli top, kocaman gözler, dudaklar, yüzgeçler
  p: () => {
    const R = new Rig('kirpi');
    R.part('body', [0, 0.5, 0], 'root', (s) => {
      s.stud(0xf2c45a, 0, 0, 0, 0.45, 0.43, 0.43, { n: 28, m: 18 });
      s.stud(0xfff0c6, 0, -0.14, 0.1, 0.36, 0.28, 0.32, { n: 24, m: 14 });
      for (let i = 0; i < 34; i++) {
        const a = i * 2.39996, y = 1 - (i + 0.5) / 17, rr = Math.sqrt(1 - y * y);
        if (y < -0.95) continue;
        const nx = cos(a) * rr, nz = sin(a) * rr;
        if (nz > 0.55 && y > -0.3 && y < 0.6) continue;
        limb(s, 0xa36a2a, [[nx * 0.4, y * 0.4, nz * 0.4, 0.04], [nx * 0.58, y * 0.58, nz * 0.58, 0.003]], { n: 6, steps: 3 });
      }
      for (const sd of [-1, 1]) eye(s, sd * 0.17, 0.1, 0.34, 0.12, { iris: 0x2b6a8a });
      s.stud(0xff7a6a, 0, -0.08, 0.42, 0.1, 0.06, 0.07);
      s.stud(0x8a2c2a, 0, -0.08, 0.47, 0.05, 0.025, 0.03);
      limb(s, 0xf2a03a, [[0, 0.02, -0.4, 0.06, 0.03], [0, 0.14, -0.62, 0.17, 0.02]]);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.42, 0.45, 0.05], 'root', (s) =>
      limb(s, 0xf2a03a, [[0, 0, 0, 0.05, 0.02], [sd * 0.15, 0.03, -0.02, 0.1, 0.015], [sd * 0.22, 0.0, -0.04, 0.004, 0.004]]));
    R.info = { anim: 'float', h: 1.0, fly: true };
    return R;
  },

  // Ahtapot: mor kubbe kafa, denizci şapkası, kıvrık kollar
  a: () => {
    const purple = 0x9b4fd1, light = 0xd7a6ff;
    const R = new Rig('ahtapot');
    R.part('body', [0, 0.42, 0], 'root', (s) => {
      body(s, purple, -0.1, 0.78, 0.4, 0.38, [[0, 0.8], [0.25, 1], [0.6, 0.95], [0.88, 0.7], [1, 0.03]], { steps: 10 });
      for (let i = 0; i < 6; i++) s.stud(light, cos(i) * 0.3, 0.35 + sin(i * 2) * 0.15, 0.25 + sin(i) * 0.05, 0.04, 0.04, 0.02);
      for (const sd of [-1, 1]) eye(s, sd * 0.15, 0.2, 0.32, 0.1, { iris: 0xffc93a, angry: sd });
      s.stud(0x5b2a7e, 0, 0.03, 0.37, 0.06, 0.04, 0.04);
      body(s, K.white, 0.6, 0.1, 0.24, 0.24, [[0, 1], [1, 0.9]], { steps: 2 });
      body(s, K.white, 0.68, 0.05, 0.27, 0.27, [[0, 1], [1, 0.9]], { steps: 2 });
      s.oval(K.navy, 0.02, 0, 0.66, 0.24, 0.14, 0.02);
    });
    const legs = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * tau + 0.5, x = cos(a) * 0.28, z = sin(a) * 0.24, nm = 'tent' + i;
      legs.push(nm);
      R.part(nm, [x, 0.36, z], 'root', (s) => limb(s, i % 2 ? purple : 0x8a42bd, [
        [0, 0, 0, 0.11], [x * 0.5, -0.2, z * 0.5, 0.08], [x * 0.9, -0.33, z * 0.9, 0.05], [x * 1.4, -0.3, z * 1.4, 0.025], [x * 1.55, -0.2, z * 1.55, 0.004]]));
    }
    R.info = { anim: 'octo', h: 1.15, legs };
    return R;
  },

  // Denizanası: saydam pembe çan, ışıldayan çekirdek, sarkan dokunaçlar
  d: () => {
    const R = new Rig('denizanasi');
    R.part('body', [0, 0.55, 0], 'root', (s) => {
      body(s, 0xff8fd2, -0.05, 0.48, 0.45, 0.45, [[0, 0.9], [0.15, 1], [0.6, 0.85], [1, 0.03]], { steps: 8, warp: (p, a, v) => (v < 0.1 ? [p[0], p[1] + sin(a * 8) * 0.03, p[2], p[3]] : p) });
      for (const sd of [-1, 1]) eye(s, sd * 0.13, 0.17, 0.36, 0.08, { iris: 0x8a2a6a });
      s.line(0x8a2a6a, 0.018, [[-0.06, 0.06, 0.41], [0, 0.03, 0.43], [0.06, 0.06, 0.41]]);
    }, (s) => s.stud(0xffd0f0, 0, 0.18, 0, 0.18, 0.14, 0.18), true);
    const legs = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * tau, x = cos(a) * 0.28, z = sin(a) * 0.28, nm = 'tent' + i;
      legs.push(nm);
      R.part(nm, [x, 0.52, z], 'root', (s) => limb(s, 0xff6fc0, [[0, 0, 0, 0.035], [x * 0.2, -0.2, z * 0.2, 0.03], [-x * 0.1, -0.38, -z * 0.1, 0.022], [x * 0.1, -0.52, z * 0.1, 0.004]], { n: 6 }));
    }
    R.info = { anim: 'jelly', h: 1.0, fly: true, legs };
    return R;
  },

  // Mors: iri kahverengi gövde, fildişi dişler, bıyık, denizci kepi
  w: () => {
    const brown = 0x8b5a3c, dark = 0x6b4128;
    const R = new Rig('mors');
    R.part('body', [0, 0.0, 0], 'root', (s) => {
      body(s, brown, 0, 1.0, 0.6, 0.55, [[0, 0.85], [0.25, 1], [0.6, 0.85], [0.85, 0.6], [1, 0.05]], { steps: 10, finish: 0.1 });
      body(s, 0xc28a62, 0.1, 0.6, 0.45, 0.3, [[0, 0.5], [0.5, 1], [1, 0.4]], { z: 0.3, steps: 5 });
    });
    R.part('head', [0, 0.9, 0.12], 'body', (s) => {
      body(s, brown, -0.12, 0.5, 0.38, 0.36, HEAD, { steps: 8 });
      for (const sd of [-1, 1]) {
        s.stud(0xc28a62, sd * 0.11, -0.02, 0.3, 0.13, 0.11, 0.1);
        limb(s, 0xfff7e2, [[sd * 0.1, -0.06, 0.34, 0.035], [sd * 0.12, -0.3, 0.36, 0.025], [sd * 0.13, -0.42, 0.33, 0.006]], { finish: 0.6 });
        eye(s, sd * 0.14, 0.18, 0.27, 0.07, { iris: 0x2b1b10 });
        for (let j = 0; j < 3; j++) s.line(0x3a2618, 0.008, [[sd * 0.15, -0.02 + j * 0.03, 0.39], [sd * 0.33, -0.05 + j * 0.05, 0.36]]);
      }
      s.stud(0x2a1a12, 0, 0.06, 0.37, 0.05, 0.035, 0.03);
      body(s, K.white, 0.3, 0.1, 0.27, 0.27, [[0, 1], [1, 0.95]], { steps: 2 });
      body(s, K.navy, 0.39, 0.07, 0.29, 0.29, [[0, 1], [1, 0.02]], { steps: 2 });
      s.stud(K.navy, 0, 0.33, 0.27, 0.15, 0.03, 0.06);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.55, 0.55, 0.1], 'root', (s) =>
        limb(s, dark, [[0, 0, 0, 0.12, 0.06], [sd * 0.12, -0.25, 0.08, 0.13, 0.04], [sd * 0.14, -0.4, 0.12, 0.005, 0.005]]));
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.25, 0.12, -0.3], 'root', (s) =>
        limb(s, dark, [[0, 0, 0, 0.1, 0.05], [sd * 0.18, -0.08, -0.15, 0.13, 0.03], [sd * 0.25, -0.1, -0.25, 0.005, 0.005]]));
    }
    R.info = { anim: 'waddle', h: 1.35 };
    return R;
  },

  // Penguen denizci: siyah-beyaz, turuncu gaga, mavi yaka ve kep
  n: () => {
    const R = new Rig('penguen');
    R.part('body', [0, 0.08, 0], 'root', (s) => {
      body(s, 0x1c1f2e, 0, 0.95, 0.38, 0.35, [[0, 0.7], [0.3, 1], [0.7, 0.85], [0.9, 0.62], [1, 0.03]], { steps: 10, finish: 0.3 });
      body(s, K.white, 0.05, 0.75, 0.28, 0.2, [[0, 0.5], [0.4, 1], [0.85, 0.7], [1, 0.2]], { z: 0.17, steps: 6 });
      for (const sd of [-1, 1]) eye(s, sd * 0.1, 0.78, 0.29, 0.06, { iris: 0x283048 });
      limb(s, 0xff9a26, [[0, 0.7, 0.32, 0.055, 0.035], [0, 0.66, 0.45, 0.004, 0.004]], { finish: 0.5 });
      body(s, K.blue, 0.5, 0.08, 0.33, 0.3, [[0, 1], [1, 0.9]], { steps: 2 });
      limb(s, K.white, [[-0.2, 0.55, 0.22, 0.018], [0, 0.45, 0.31, 0.018], [0.2, 0.55, 0.22, 0.018]]);
      body(s, K.white, 0.9, 0.09, 0.2, 0.2, [[0, 1], [1, 0.95]], { steps: 2 });
      body(s, K.blue, 0.99, 0.05, 0.21, 0.21, [[0, 1], [1, 0.02]], { steps: 2 });
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.36, 0.7, 0], 'root', (s) =>
        limb(s, 0x1c1f2e, [[0, 0, 0, 0.08, 0.035], [sd * 0.08, -0.25, 0.02, 0.09, 0.025], [sd * 0.12, -0.42, 0.02, 0.005, 0.005]]));
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.14, 0.1, 0.05], 'root', (s) => s.stud(0xff9a26, 0, -0.08, 0.08, 0.1, 0.03, 0.14));
    }
    R.info = { anim: 'waddle', h: 1.05 };
    return R;
  },

  // Hayalet: dalgalı etekli çarşaf, kocaman karanlık gözler, eski kaptan şapkası
  h: () => {
    const R = new Rig('hayalet');
    R.part('body', [0, 0.1, 0], 'root', (s) => {
      body(s, 0xcff7ff, 0, 1.1, 0.45, 0.4, [[0, 1], [0.4, 0.92], [0.75, 0.82], [0.92, 0.6], [1, 0.03]], {
        steps: 10, warp: (p, a, v) => (v < 0.06 ? [p[0], p[1] + sin(a * 7) * 0.08, p[2], p[3]] : p),
      });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0x152238, sd * 0.14, 0.78, 0.33, 0.09, 0.12, 0.04);
      s.stud(0x152238, 0, 0.55, 0.36, 0.07, 0.09, 0.03);
    }, true);
    R.part('head', [0, 1.02, 0], 'body', (s) => {
      body(s, 0x2a2d3e, 0.0, 0.22, 0.36, 0.3, [[0, 1], [0.4, 0.75], [1, 0.05]], { steps: 4, shape: 0.8 });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.38, 0.75, 0.05], 'body', (s) =>
      limb(s, 0xcff7ff, [[0, 0, 0, 0.1], [sd * 0.18, -0.14, 0.1, 0.07], [sd * 0.22, -0.3, 0.14, 0.004]]), null, true);
    R.info = { anim: 'ghost', h: 1.2, fly: true };
    return R;
  },

  // Fener balığı: lacivert gövde, dişli ağız, ışıldayan yem
  l: () => {
    const R = new Rig('fener');
    R.part('body', [0, 0.5, 0], 'root', (s) => {
      body(s, 0x26335e, -0.45, 0.9, 0.46, 0.44, ROUND, { steps: 10, finish: 0.3 });
      s.stud(0x8a2a3a, 0, -0.12, 0.3, 0.3, 0.15, 0.12);
      for (let i = -4; i <= 4; i++) {
        s.stud(K.white, i * 0.06, -0.02 - Math.abs(i) * 0.01, 0.39 - Math.abs(i) * 0.012, 0.018, 0.045, 0.015);
        s.stud(K.white, i * 0.06, -0.22 + Math.abs(i) * 0.008, 0.37 - Math.abs(i) * 0.012, 0.018, 0.04, 0.015);
      }
      for (const sd of [-1, 1]) eye(s, sd * 0.16, 0.18, 0.32, 0.09, { iris: 0xffd040, angry: sd });
      limb(s, 0x1b2546, [[0, 0.42, -0.05, 0.03], [0, 0.65, 0.05, 0.025], [0, 0.66, 0.3, 0.018], [0, 0.55, 0.42, 0.015]]);
      limb(s, 0x3a4a7a, [[0, -0.05, -0.42, 0.06, 0.03], [0, 0.1, -0.68, 0.22, 0.02]]);
    }, (s) => s.stud(0xfff3a0, 0, 0.5, 0.45, 0.07, 0.07, 0.07));
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.42, 0.4, 0.05], 'root', (s) =>
      limb(s, 0x3a4a7a, [[0, 0, 0, 0.06, 0.02], [sd * 0.18, -0.03, -0.02, 0.11, 0.015], [sd * 0.25, -0.05, -0.05, 0.004, 0.004]]));
    R.info = { anim: 'float', h: 0.95, fly: true };
    return R;
  },

  // Uçan Hollandalı: acele edilmezse gelen, öldürülemeyen hayalet kaptan
  X: () => {
    const R = new Rig('hollandali');
    R.part('body', [0, 0.2, 0], 'root', (s) => {
      body(s, 0x9fffd5, 0, 1.3, 0.55, 0.5, [[0, 0.02], [0.2, 0.6], [0.55, 1], [0.85, 0.9], [1, 0.03]], { steps: 10 });
    }, (s) => {
      for (const sd of [-1, 1]) s.stud(0xff3355, sd * 0.17, 0.92, 0.5, 0.09, 0.07, 0.05);
      s.stud(0x0b1a12, 0, 0.6, 0.53, 0.16, 0.1, 0.05);
    }, true);
    R.part('head', [0, 1.2, 0], 'body', (s) => {
      body(s, 0x1c1828, 0, 0.32, 0.6, 0.3, [[0, 1], [0.3, 0.6], [1, 0.05]], { steps: 4, shape: 0.6 });
      s.patch(K.white, [[-0.07, 0.17, 0.3], [0.07, 0.17, 0.3], [0.05, 0.08, 0.3], [-0.05, 0.08, 0.3]], 0.01);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.5, 0.95, 0.05], 'body', (s) =>
      limb(s, 0x9fffd5, [[0, 0, 0, 0.12], [sd * 0.25, -0.2, 0.2, 0.08], [sd * 0.3, -0.35, 0.35, 0.004]]), null, true);
    R.info = { anim: 'ghost', h: 1.5, fly: true };
    return R;
  },
};
function abs2(x) { return x < 0 ? -x : x; }

const cache = {};
export function enemyTemplate(k) {
  if (!cache[k]) cache[k] = MODELS[k]();
  return cache[k];
}
export const ENEMY_KEYS = Object.keys(MODELS);
