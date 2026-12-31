// Deniz canavarları: hepsi kodla modellendi, hiçbiri insan değil. +Z'ye (kameraya) bakar, taban y=0.
// Snow Bros'taki her düşman davranışının bir karşılığı var (config.js ENEMY.sb); görünüş ve adlar bizim.
import { Rig, K, body, limb, sin, cos, pi, tau, fan, spike, teeth, dots, onBody, gills, brow, chain, claws, monsterEye, lerp } from './deniz.js';
import { eye } from './kit.js';

// Yatay (z boyunca) gövde: prof [[t, k]] t=0 arka, 1 ön
export function fish(s, col, z0, z1, y, rw, rh, prof, { x = 0, steps = 16, finish, dy } = {}) {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    let k = prof[prof.length - 1][1];
    for (let j = 1; j < prof.length; j++) if (t <= prof[j][0]) { const [a, wa] = prof[j - 1], [b, wb] = prof[j], u = (t - a) / (b - a || 1); k = wa + (wb - wa) * (u * u * (3 - 2 * u)); break; }
    k = Math.max(0.004, k);
    pts.push([x, y + (dy ? dy(t) : 0), lerp(z0, z1, t), rw * k, rh * k]);
  }
  limb(s, col, pts, { n: 22, steps, finish });
}
// Sırıtan ağız: kavis + üst ve alt diş sırası
export function grin(s, w, y, z, { col = 0x3a1018, tooth = K.white, n = 7, depth = 0.03, len = 0.05, lower = true } = {}) {
  s.line(col, 0.026, Array.from({ length: 9 }, (_, i) => { const t = i / 8 - 0.5; return [t * w * 2, y + (1 - cos(t * pi)) * depth * 0.6 - depth, z - Math.abs(t) * w * 0.5]; }));
  teeth(s, tooth, [-w * 0.75, y - depth * 0.55, z - w * 0.1], [w * 0.75, y - depth * 0.55, z - w * 0.1], n, len, 0.02, -1, w * 0.3);
  if (lower) teeth(s, tooth, [-w * 0.55, y - depth * 1.35, z - w * 0.08], [w * 0.55, y - depth * 1.35, z - w * 0.08], n - 2, len * 0.75, 0.017, 1, w * 0.22);
}

const MODELS = {
  // ── t: Mercancık (Snow Bros kırmızısı) — mercan boynuzlu kırmızı deniz cini ──
  t: () => {
    const red = 0xcf3a2c, red2 = 0xf25a43, belly = 0xffb48e, dark = 0x7a1a18, coral = 0xff8c7a;
    const R = new Rig('mercancik');
    const TP = [[0, 0.62], [0.2, 0.95], [0.5, 1], [0.8, 0.86], [1, 0.5]];
    R.part('body', [0, 0.3, 0], 'root', (s) => {
      body(s, red, -0.04, 0.5, 0.33, 0.3, TP, { steps: 10, finish: 0.15 });
      body(s, belly, 0.02, 0.36, 0.22, 0.12, [[0, 0.4], [0.3, 0.95], [0.75, 0.9], [1, 0.3]], { z: 0.21, steps: 6 });
      for (const y of [0.1, 0.19, 0.28]) s.line(0xe8906a, 0.008, Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - 0.5) * 1.6; return [sin(a) * 0.2, y, 0.21 + cos(a) * 0.115]; }));
      dots(s, 0xffc8b6, 22, (u, v) => onBody(-0.04, 0.5, 0.33, 0.3, TP, pi + (u - 0.5) * 2.6, 0.15 + v * 0.75, 1.0), 0.028, { seed: 5 });
      for (let i = 0; i < 4; i++) spike(s, coral, onBody(-0.04, 0.5, 0.33, 0.3, TP, pi, 0.3 + i * 0.18, 0.95), [0, 0.5, -1], 0.12 - i * 0.015, 0.035);
    });
    R.part('head', [0, 0.38, 0.03], 'body', (s) => {
      body(s, red, 0, 0.48, 0.34, 0.31, [[0, 0.5], [0.15, 0.85], [0.45, 1], [0.75, 0.9], [1, 0.05]], { steps: 12, finish: 0.15 });
      s.stud(red2, 0, 0.2, 0.27, 0.15, 0.08, 0.06);
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.13, 0.28, 0.23, 0.095, sd, { iris: 0xffd23a, browCol: dark, angry: 0.9 });
        s.stud(dark, sd * 0.035, 0.19, 0.31, 0.014, 0.01, 0.01);
        fan(s, red2, [sd * 0.3, 0.26, -0.02], [[sd * 0.33, 0.4, -0.06], [sd * 0.5, 0.36, -0.08], [sd * 0.56, 0.24, -0.06], [sd * 0.46, 0.14, -0.02]], { rib: dark, scallop: 0.3 });
        const b0 = [sd * 0.14, 0.42, -0.02], b1 = [sd * 0.24, 0.6, 0.0], b2 = [sd * 0.22, 0.76, -0.04];
        limb(s, coral, [[...b0, 0.05], [...b1, 0.04], [...b2, 0.012]], { finish: 0.3 });
        spike(s, coral, b1, [sd * 0.9, 0.6, 0.1], 0.13, 0.03);
        spike(s, coral, [sd * 0.2, 0.52, -0.01], [-sd * 0.3, 0.8, -0.4], 0.1, 0.025);
        for (const p of [b2, [b1[0] + sd * 0.11, b1[1] + 0.07, b1[2] + 0.01]]) s.stud(0xffe2d6, ...p, 0.018, 0.018, 0.018);
      }
      grin(s, 0.15, 0.13, 0.3, { col: dark, n: 7 });
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.3, 0.34, 0.02], 'body', (s) => {
        limb(s, red, [[0, 0.03, 0, 0.075], [sd * 0.08, -0.12, 0.03, 0.065], [sd * 0.1, -0.24, 0.07, 0.06]]);
        s.stud(red2, sd * 0.1, -0.28, 0.08, 0.07, 0.065, 0.065);
        claws(s, 0xfff0e0, [sd * 0.1, -0.31, 0.1], [0, -0.5, 1], 3, 0.06, 0.016, 0.035);
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.15, 0.3, 0], 'root', (s) => {
        limb(s, red, [[0, 0.02, 0, 0.1], [sd * 0.02, -0.14, 0.02, 0.085], [sd * 0.02, -0.25, 0.03, 0.07]]);
        fan(s, red2, [sd * 0.02, -0.28, 0.02], [[sd * -0.06, -0.3, 0.16], [sd * 0.02, -0.3, 0.2], [sd * 0.1, -0.3, 0.16]], { rib: dark, scallop: 0.35 });
        s.stud(red, sd * 0.02, -0.28, 0.05, 0.08, 0.035, 0.1);
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0.06, -0.26], [{ l: 0.16, r: 0.07, col: red }, { l: 0.14, r: 0.05, col: red }, { l: 0.12, r: 0.035, col: red, build: (s, e) => fan(s, red2, e, [[e[0], e[1] + 0.12, e[2] - 0.08], [e[0], e[1] + 0.02, e[2] - 0.16], [e[0], e[1] - 0.08, e[2] - 0.06]], { rib: dark }) }], [0, -0.35, -1], { droop: -0.25 });
    R.info = { anim: 'biped', h: 1.15, tail };
    return R;
  },

  // ── y: Zıpzıp (Snow Bros sarısı) — dört yüzgeciyle sıçrayan benekli kurbağabalık ──
  y: () => {
    const yel = 0xf2c12e, yel2 = 0xffdb5c, spot = 0xb5641e, lip = 0xff8a4a;
    const R = new Rig('zipzip');
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      fish(s, yel, -0.42, 0.42, 0, 0.42, 0.36, [[0, 0.25], [0.2, 0.75], [0.5, 1], [0.8, 0.95], [1, 0.55]], { finish: 0.1 });
      fish(s, 0xfff0c0, -0.3, 0.36, -0.12, 0.32, 0.22, [[0, 0.3], [0.4, 1], [1, 0.6]]);
      const surf = (u, v) => { const a = (u - 0.5) * 3.4, z = -0.32 + v * 0.66; const k = 1 - Math.pow(Math.abs(z) / 0.45, 3); return [sin(a) * 0.42 * k, cos(a) * 0.34 * k, z]; };
      dots(s, spot, 30, surf, 0.045, { seed: 11, flat: 0.3 });
      dots(s, yel2, 26, surf, 0.03, { seed: 17, flat: 0.7 });
      s.sweep(lip, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * tau; return [sin(a) * 0.24, 0.06 + cos(a) * 0.1, 0.42 + Math.abs(cos(a)) * 0.02, 0.032, 0.03]; }), { n: 8, steps: 26 });
      s.stud(0x5c1a22, 0, 0.06, 0.4, 0.21, 0.08, 0.05);
      teeth(s, K.white, [-0.17, 0.14, 0.43], [0.17, 0.14, 0.43], 8, 0.045, 0.014, -1, 0.04);
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.16, 0.32, 0.22, 0.075, sd, { iris: 0x47b84a, browCol: spot, angry: 0.3 });
      limb(s, spot, [[0, 0.33, 0.28, 0.018], [0, 0.46, 0.34, 0.014], [0, 0.5, 0.45, 0.012]]);
      s.stud(0xff6aa0, 0, 0.5, 0.48, 0.05, 0.04, 0.04);
      fan(s, yel2, [[0, 0.32, 0.05], [0, 0.34, -0.12], [0, 0.28, -0.28]], [[0, 0.45, 0.02], [0, 0.48, -0.1], [0, 0.42, -0.22], [0, 0.32, -0.32]], { rib: spot, scallop: 0.4 });
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'finFL' : 'finFR', [sd * 0.34, 0.26, 0.16], 'root', (s) => {
        limb(s, yel, [[0, 0, 0, 0.06], [sd * 0.12, -0.1, 0.05, 0.05], [sd * 0.14, -0.22, 0.1, 0.04]]);
        fan(s, 0xffb84a, [sd * 0.14, -0.22, 0.1], [[sd * 0.06, -0.27, 0.2], [sd * 0.14, -0.27, 0.23], [sd * 0.24, -0.27, 0.18]], { rib: spot, scallop: 0.4 });
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.24, 0.2, -0.22], 'root', (s) => {
        limb(s, yel, [[0, 0, 0, 0.07], [sd * 0.08, -0.12, 0.0, 0.055], [sd * 0.1, -0.17, 0.05, 0.04]]);
        fan(s, 0xffb84a, [sd * 0.1, -0.18, 0.05], [[sd * 0.02, -0.19, 0.16], [sd * 0.12, -0.19, 0.18], [sd * 0.2, -0.19, 0.12]], { rib: spot, scallop: 0.4 });
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0.02, -0.4], [{ l: 0.12, r: 0.11, d: 0.09, col: yel, build: (s, e) => fan(s, 0xffb84a, e, [[0, e[1] + 0.2, e[2] - 0.12], [0, e[1] + 0.02, e[2] - 0.22], [0, e[1] - 0.16, e[2] - 0.1]], { rib: spot, scallop: 0.3 }) }]);
    R.info = { anim: 'hop', h: 0.8, tail };
    return R;
  },

  // ── a: Yosun Ejderi (Snow Bros yeşili) — kuyruğu üstünde dikilen, ateş tüküren yapraklı deniz ejderi ──
  a: () => {
    const grn = 0x3f9a3a, grn2 = 0x7cc84a, ylw = 0xe6d24a, dark = 0x1f4a22, leaf = 0x5fb04a;
    const R = new Rig('yosunejder');
    R.part('body', [0, 0.42, 0], 'root', (s) => {
      limb(s, grn, [[0, -0.05, -0.08, 0.17, 0.15], [0, 0.12, 0.0, 0.2, 0.19], [0, 0.32, 0.06, 0.2, 0.19], [0, 0.5, 0.02, 0.16, 0.15], [0, 0.62, -0.04, 0.12, 0.11]], { finish: 0.2 });
      limb(s, ylw, [[0, 0.0, 0.05, 0.1, 0.06], [0, 0.18, 0.14, 0.12, 0.07], [0, 0.38, 0.18, 0.11, 0.06], [0, 0.55, 0.11, 0.07, 0.04]]);
      for (let i = 0; i < 6; i++) s.line(dark, 0.009, Array.from({ length: 7 }, (_, j) => { const a = (j / 6 - 0.5) * 2; const y = 0.02 + i * 0.1; return [sin(a) * 0.19, y, 0.02 + cos(a) * 0.18]; }));
      const L = [[0.15, 0.45, -0.1, 1, 0.3], [-0.15, 0.4, -0.1, -1, 0.35], [0.17, 0.15, -0.05, 1, -0.2], [-0.17, 0.2, -0.05, -1, -0.1], [0, 0.55, -0.15, 0, 0.6]];
      for (const [x, y, z, sd, up] of L) {
        const d = [sd * 0.25 || 0.02, 0.12 + up * 0.25, -0.12];
        const tip = [x + d[0], y + d[1], z + d[2]];
        const sx = sd || 1;
        limb(s, grn, [[x, y, z, 0.022], [...tip, 0.01]]);
        // iki loblu yosun yaprağı: sap boyunca iki yana açılır
        fan(s, leaf, [[x, y, z], [...tip]], [[x + sx * 0.06, y + 0.1, z + 0.02], [tip[0] + sx * 0.12, tip[1] + 0.16, tip[2] + 0.02], [tip[0] + sx * 0.16, tip[1] + 0.02, tip[2] - 0.02]], { rib: grn2, scallop: 0.35 });
        fan(s, 0x4e9a3e, [[x, y, z], [...tip]], [[x - sx * 0.02, y - 0.1, z - 0.04], [tip[0] - sx * 0.02, tip[1] - 0.14, tip[2] - 0.06], [tip[0] + sx * 0.1, tip[1] - 0.08, tip[2] - 0.06]], { rib: grn2, scallop: 0.35 });
      }
      for (let i = 0; i < 5; i++) spike(s, grn2, [0, 0.08 + i * 0.12, -0.16 + i * 0.01], [0, 0.4, -1], 0.08, 0.025);
    });
    R.part('head', [0, 0.66, -0.02], 'body', (s) => {
      body(s, grn, -0.06, 0.28, 0.15, 0.17, [[0, 0.5], [0.3, 1], [0.7, 0.95], [1, 0.1]], { steps: 8, finish: 0.2 });
      limb(s, grn, [[0, 0.1, 0.1, 0.09, 0.085], [0, 0.08, 0.28, 0.055, 0.05], [0, 0.06, 0.42, 0.05, 0.045]], { finish: 0.2 });
      limb(s, ylw, [[0, 0.04, 0.12, 0.05, 0.03], [0, 0.03, 0.4, 0.035, 0.02]]);
      s.oval(0x7a1a14, 0.012, 0, 0.06, 0.44, 0.038, 0.03);
      s.stud(0x2a0a0a, 0, 0.06, 0.44, 0.03, 0.022, 0.01);
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.11, 0.17, 0.08, 0.07, sd, { iris: 0xffa020, browCol: dark, angry: 0.8, slit: true });
        fan(s, grn2, [sd * 0.1, 0.24, -0.05], [[sd * 0.2, 0.36, -0.14], [sd * 0.26, 0.26, -0.2], [sd * 0.2, 0.16, -0.18]], { rib: dark });
      }
      for (let i = 0; i < 3; i++) spike(s, grn2, [0, 0.22 - i * 0.04, -0.1 - i * 0.04], [0, 0.6, -1], 0.12, 0.022);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'finL' : 'finR', [sd * 0.18, 0.5, 0.04], 'body', (s) =>
      fan(s, grn2, [0, 0, 0], [[sd * 0.12, 0.08, -0.04], [sd * 0.16, -0.02, -0.06], [sd * 0.1, -0.1, -0.02]], { rib: dark }));
    const tail = chain(R, 'tail', 'body', [0, -0.06, -0.08], [{ l: 0.16, r: 0.13, col: grn }, { l: 0.15, r: 0.1, col: grn }, { l: 0.14, r: 0.075, col: grn }, { l: 0.12, r: 0.05, col: grn, build: (s, e) => s.stud(grn2, ...e, 0.04, 0.04, 0.04) }], [0, -1, -0.2], { droop: -0.9 });
    R.info = { anim: 'dragon', h: 1.4, tail };
    return R;
  },

  // ── r: Girdap Vatozu (Snow Bros kasırga adamı) — deniz yıldızı fırlatan, girdaba dönen vatoz ──
  r: () => {
    const navy = 0x203a66, navy2 = 0x2d5590, cyan = 0x5ff0ff, belly = 0xeaf2f6, dark = 0x101e38;
    const R = new Rig('girdapvatoz');
    R.part('body', [0, 0.45, 0], 'root', (s) => {
      limb(s, navy, [[0, -0.02, -0.42, 0.05, 0.03], [0, 0.0, -0.25, 0.22, 0.12], [0, 0.03, 0.02, 0.32, 0.17], [0, 0.07, 0.25, 0.28, 0.15], [0, 0.1, 0.4, 0.15, 0.09]], { finish: 0.3 });
      limb(s, belly, [[0, -0.07, -0.25, 0.18, 0.07], [0, -0.06, 0.05, 0.28, 0.1], [0, -0.02, 0.32, 0.2, 0.07]]);
      dots(s, cyan, 20, (u, v) => { const z = -0.2 + v * 0.55, a = (u - 0.5) * 2.2; return [sin(a) * 0.27, 0.08 + cos(a) * 0.14, z]; }, 0.03, { seed: 23, flat: 0.25 });
      s.line(0x0a0f1a, 0.014, [[-0.12, -0.02, 0.4], [0, -0.04, 0.44], [0.12, -0.02, 0.4]]);
      teeth(s, K.white, [-0.1, -0.03, 0.42], [0.1, -0.03, 0.42], 6, 0.035, 0.01, -1, 0.03);
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.17, 0.16, 0.32, 0.075, sd, { iris: cyan, browCol: dark, angry: 1 });
        for (let i = 0; i < 4; i++) s.line(dark, 0.008, [[sd * (0.1 + i * 0.04), -0.07, 0.15 - i * 0.02], [sd * (0.12 + i * 0.04), -0.08, 0.08 - i * 0.02]]);
        limb(s, navy2, [[sd * 0.16, 0.06, 0.38, 0.05, 0.03], [sd * 0.2, 0.12, 0.52, 0.035, 0.02], [sd * 0.17, 0.2, 0.6, 0.01, 0.01]]);
      }
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.28, 0.48, 0.02], 'root', (s) => {
      fan(s, navy, [[0, 0, 0.3], [0, 0, 0.05], [0, -0.02, -0.25]], [[sd * 0.12, 0.02, 0.34], [sd * 0.48, 0.14, 0.12], [sd * 0.62, 0.18, -0.08], [sd * 0.28, 0.0, -0.3]], { scallop: 0.15, rib: navy2 });
      dots(s, cyan, 8, (u, v) => [sd * (0.12 + v * 0.35), 0.06 + v * 0.06, 0.15 - u * 0.35], 0.022, { seed: 31 + sd, flat: 0.2 });
    });
    const tail = chain(R, 'tail', 'body', [0, -0.02, -0.4], [{ l: 0.22, r: 0.04, col: navy }, { l: 0.22, r: 0.03, col: navy }, { l: 0.2, r: 0.02, col: navy, build: (s, e) => spike(s, 0xd8e8ff, e, [0, 0.2, -1], 0.14, 0.03) }], [0, 0.05, -1]);
    R.part('star', [0.36, 0.5, 0.25], 'root', (s) => {
      for (let i = 0; i < 5; i++) { const a = (i / 5) * tau; limb(s, 0xff8a3a, [[0, 0, 0, 0.05, 0.025], [cos(a) * 0.13, sin(a) * 0.13, 0, 0.012, 0.01]]); }
      s.stud(0xffb35a, 0, 0, 0.01, 0.05, 0.05, 0.03);
    });
    R.info = { anim: 'ray', h: 0.9, tail };
    return R;
  },

  // ── w: Dev İstiridye (Snow Bros sumo hayaleti) — yerinden kıpırdamayan, dört yöne inci atan dev midye ──
  w: () => {
    const shell = 0x8a8f9a, shell2 = 0xb4b9c2, rim = 0xe8e2d6, flesh = 0x9a3a6e, flesh2 = 0xd56aa0, dark = 0x3a3e48;
    const R = new Rig('devistiridye');
    // dalgalı kenarlı, oluklu kabuk yarısı (up: 1 üst, -1 alt). Menteşe arkada (z=-0.62).
    const half = (s, up, oy = 0, oz = 0) => {
      const P = (a, v) => { const r = 0.62 * (0.22 + 0.78 * v), rib = 1 + 0.06 * Math.abs(sin(a * 9)) * v; return [sin(a) * r * rib, oy + up * (0.05 + (1 - v * v) * 0.38) * (0.6 + 0.4 * cos(a)), oz + cos(a) * r * 0.85 * rib - 0.18]; };
      s.grid(shell, 40, 8, (u, v) => [...P((u - 0.5) * pi * 1.05, v), 0.8 + 0.3 * v], false, up < 0, 0.25, 0.7);
      for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * pi; s.line(shell2, 0.012, Array.from({ length: 6 }, (_, j) => { const p = P(a, 0.3 + j * 0.14); return [p[0] * 1.02, p[1] + up * 0.012, p[2]]; })); }
      s.line(rim, 0.03, Array.from({ length: 25 }, (_, i) => P((i / 24 - 0.5) * pi * 1.05, 1)));
      dots(s, 0xd9d2c4, 10, (u2, v2) => P((u2 - 0.5) * 2.4, 0.35 + v2 * 0.4), 0.04, { seed: up > 0 ? 41 : 43, flat: 0.8 });
    };
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      half(s, -1);
      body(s, flesh, -0.12, 0.2, 0.52, 0.42, [[0, 1], [0.5, 1], [1, 0.6]], { z: -0.1, steps: 3 });
      for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.6; s.stud(flesh2, sin(a) * 0.5, 0.06, cos(a) * 0.4 - 0.08, 0.06, 0.04, 0.05); }
      for (const sd of [-1, 1]) limb(s, flesh2, [[sd * 0.3, 0.02, -0.25, 0.06], [sd * 0.42, 0.12, -0.45, 0.04], [sd * 0.44, 0.18, -0.55, 0.03]]);
      eye(s, 0, 0.11, 0.16, 0.13, { iris: 0x3ad0ff, look: [0, -0.2] });
      s.oval(flesh, 0.025, 0, 0.11, 0.24, 0.15, 0.14);
      body(s, 0x5a5048, -0.4, 0.18, 0.5, 0.36, [[0, 0.8], [0.6, 1], [1, 0.7]], { z: -0.15, steps: 3 });
      dots(s, 0x2a2a3a, 8, (u, v) => [(u - 0.5) * 0.8, -0.3 + v * 0.06, 0.12], 0.05, { seed: 3 });
    }, (s) => s.stud(0xfff2fa, 0.28, 0.07, 0.2, 0.07, 0.07, 0.07));
    R.part('lid', [0, 0.02, -0.62], 'body', (s) => half(s, 1, -0.02, 0.62));
    R.info = { anim: 'clam', h: 1.0 };
    return R;
  },
  // ── b: Lav Semenderi (Snow Bros ateş maymunu) — yükseğe tırmanan, ardında lav bırakan kara semender ──
  b: () => {
    const rock = 0x2a2328, rock2 = 0x45383a, belly = 0x7a2a18, lava = 0xff7a1a, lava2 = 0xffd24a;
    const R = new Rig('lavsemender');
    R.part('body', [0, 0.32, 0], 'root', (s) => {
      fish(s, rock, -0.44, 0.34, 0, 0.24, 0.17, [[0, 0.55], [0.25, 0.9], [0.6, 1], [1, 0.75]], { finish: 0.05 });
      fish(s, belly, -0.36, 0.3, -0.07, 0.19, 0.1, [[0, 0.5], [0.5, 1], [1, 0.7]]);
      dots(s, rock2, 34, (u, v) => { const a = (u - 0.5) * 2.8, z = -0.38 + v * 0.66; return [sin(a) * 0.235, cos(a) * 0.165, z]; }, 0.04, { seed: 51, flat: 0.5 });
      for (let i = 0; i < 6; i++) spike(s, rock2, [0, 0.16, -0.34 + i * 0.12], [0, 1, -0.3], 0.08, 0.03);
    }, (s) => {
      // gövdedeki kızgın lav çatlakları
      for (let i = 0; i < 7; i++) { const z = -0.36 + i * 0.1, a0 = (i % 2 ? -1 : 1) * 0.6; s.line(lava, 0.011, Array.from({ length: 5 }, (_, j) => { const a = a0 + (j / 4 - 0.5) * 1.1; return [sin(a) * 0.245, cos(a) * 0.175, z + (j % 2) * 0.03]; })); }
    });
    R.part('head', [0, 0.02, 0.3], 'body', (s) => {
      limb(s, rock, [[0, 0, 0, 0.22, 0.14], [0, 0.0, 0.14, 0.26, 0.13], [0, -0.01, 0.28, 0.2, 0.09]], { finish: 0.05 });
      s.line(0x0e0a0c, 0.018, Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 2.2; return [sin(a) * 0.22, -0.05 + (1 - cos(a)) * 0.05, 0.16 + cos(a) * 0.15]; }));
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.14, 0.09, 0.2, 0.06, sd, { iris: lava2, browCol: rock2, angry: 0.6, slit: true });
      dots(s, rock2, 10, (u, v) => [(u - 0.5) * 0.36, 0.12, 0.05 + v * 0.18], 0.03, { seed: 7 });
    }, (s) => {
      // tüylü dış solungaçlar (kor gibi parlar)
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
        const b = [sd * 0.2, 0.05 + i * 0.03, 0.05 - i * 0.05], d = [sd * 0.2, 0.08 + i * 0.07 - 0.08, -0.1];
        const tip = [b[0] + d[0], b[1] + d[1], b[2] + d[2]];
        s.line(lava, 0.018, [b, tip]);
        for (let j = 1; j < 5; j++) { const p = [b[0] + d[0] * j / 5, b[1] + d[1] * j / 5, b[2] + d[2] * j / 5]; s.line(lava2, 0.008, [p, [p[0] + sd * 0.02, p[1] + 0.05, p[2] - 0.02]]); s.line(lava2, 0.008, [p, [p[0] + sd * 0.02, p[1] - 0.04, p[2] - 0.02]]); }
      }
      s.stud(lava, 0, -0.06, 0.3, 0.1, 0.02, 0.03);
    });
    const leg = (nm, x, z, sd, back) => R.part(nm, [x, 0.27, z], 'root', (s) => {
      limb(s, rock, [[0, 0, 0, 0.07], [sd * 0.12, -0.08, back ? -0.04 : 0.04, 0.055], [sd * 0.14, -0.24, back ? -0.02 : 0.06, 0.045]]);
      for (let k = 0; k < 4; k++) spike(s, rock2, [sd * 0.14, -0.26, back ? -0.02 : 0.06], [sd * (0.2 + k * 0.1) - 0.1 * sd, -0.05, 0.5 - k * 0.3], 0.08, 0.02);
    });
    leg('legFL', -0.2, 0.18, -1, false); leg('legFR', 0.2, 0.18, 1, false); leg('legBL', -0.2, -0.28, -1, true); leg('legBR', 0.2, -0.28, 1, true);
    const tail = chain(R, 'tail', 'body', [0, 0.0, -0.42], [{ l: 0.18, r: 0.1, d: 0.12, col: rock }, { l: 0.16, r: 0.07, d: 0.1, col: rock, build: (s, e) => fan(s, rock2, [[0, 0.08, 0], [...e]], [[0, 0.18, 0.02], [0, 0.16, e[2]]], { scallop: 0.1 }) }, { l: 0.14, r: 0.045, d: 0.07, col: rock }], [0, -0.05, -1], { droop: 0.05 });
    R.info = { anim: 'quad', h: 0.75, tail };
    return R;
  },

  // ── m: Yarasabalık (Snow Bros mavi yarasası) — uçar, konar, yürür, yeniden kalkar ──
  m: () => {
    const blue = 0x2f68c8, blue2 = 0x4c8ff0, silver = 0xdfe8f2, mem = 0x5a3a8a, dark = 0x162a52;
    const R = new Rig('yarasabalik');
    R.part('body', [0, 0.36, 0], 'root', (s) => {
      fish(s, blue, -0.36, 0.34, 0, 0.21, 0.22, [[0, 0.3], [0.3, 0.92], [0.65, 1], [1, 0.62]], { finish: 0.4 });
      fish(s, silver, -0.3, 0.3, -0.07, 0.17, 0.15, [[0, 0.3], [0.5, 1], [1, 0.6]], { finish: 0.6 });
      for (let i = 0; i < 7; i++) s.line(blue2, 0.008, [[-0.2, 0.06, -0.24 + i * 0.07], [0, 0.17, -0.22 + i * 0.07], [0.2, 0.06, -0.24 + i * 0.07]]);
      // iri ağız, sivri dişler
      s.stud(0x40101a, 0, -0.03, 0.31, 0.14, 0.07, 0.05);
      for (const sd of [-1, 1]) {
        spike(s, K.white, [sd * 0.08, 0.02, 0.33], [0, -1, 0.15], 0.1, 0.022);
        spike(s, K.white, [sd * 0.05, -0.09, 0.32], [0, 1, 0.1], 0.06, 0.016);
        monsterEye(s, sd * 0.13, 0.1, 0.24, 0.07, sd, { iris: 0xff4a5a, browCol: dark, angry: 1 });
        fan(s, blue2, [sd * 0.14, 0.17, 0.12], [[sd * 0.16, 0.38, 0.1], [sd * 0.24, 0.32, 0.02], [sd * 0.22, 0.18, 0.0]], { rib: dark, scallop: 0.25 });
      }
      teeth(s, K.white, [-0.08, -0.01, 0.34], [0.08, -0.01, 0.34], 5, 0.03, 0.01, -1, 0.02);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.18, 0.44, 0.05], 'root', (s) => {
      // yarasa kanadı: kemikli parmak ışınları arasında zar
      const f = [[sd * 0.32, 0.2, 0.06], [sd * 0.62, 0.12, -0.02], [sd * 0.72, -0.05, -0.08], [sd * 0.5, -0.12, -0.16], [sd * 0.2, -0.06, -0.24]];
      fan(s, mem, [0, 0, 0], f, { scallop: 0.32, rib: dark, ribR: 0.014 });
      limb(s, blue, [[0, 0, 0, 0.05], [sd * 0.2, 0.14, 0.04, 0.035], [sd * 0.32, 0.2, 0.06, 0.02]]);
      spike(s, 0xf0e8d0, [sd * 0.32, 0.21, 0.06], [sd * 0.3, 0.6, 0.2], 0.08, 0.018);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.09, 0.2, 0.02], 'root', (s) => {
      limb(s, dark, [[0, 0, 0, 0.035], [0, -0.1, 0.02, 0.028], [0, -0.17, 0.03, 0.022]]);
      claws(s, 0xf0e8d0, [0, -0.19, 0.04], [0, -0.3, 1], 3, 0.05, 0.012, 0.03);
    });
    const tail = chain(R, 'tail', 'body', [0, 0.0, -0.34], [{ l: 0.12, r: 0.06, d: 0.08, col: blue, build: (s, e) => {
      fan(s, blue2, e, [[0, e[1] + 0.2, e[2] - 0.12], [0, e[1] + 0.03, e[2] - 0.07], [0, e[1] - 0.18, e[2] - 0.13]], { rib: dark, scallop: 0.5 });
    } }]);
    R.info = { anim: 'bat', h: 0.75, tail };
    return R;
  },

  // ── k: Narvalcık (Snow Bros tek boynuzlu) — süzülür, aynı hizaya gelince boynuzuyla hücum eder ──
  k: () => {
    const gray = 0x7488a2, gray2 = 0x93a6bd, belly = 0xe4ecf2, spot = 0x3f4c62, ivory = 0xf3ead2;
    const R = new Rig('narvalcik');
    R.part('body', [0, 0.42, 0], 'root', (s) => {
      fish(s, gray, -0.5, 0.36, 0, 0.32, 0.3, [[0, 0.35], [0.3, 0.9], [0.65, 1], [0.9, 0.9], [1, 0.55]], { finish: 0.2 });
      fish(s, belly, -0.42, 0.34, -0.1, 0.26, 0.19, [[0, 0.3], [0.5, 1], [1, 0.7]]);
      dots(s, spot, 28, (u, v) => { const a = (u - 0.5) * 2.6, z = -0.42 + v * 0.7; const k = 1 - Math.pow(Math.abs(z + 0.05) / 0.48, 4); return [sin(a) * 0.32 * k, cos(a) * 0.3 * k, z]; }, 0.04, { seed: 61, flat: 0.25 });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.2, 0.08, 0.26, 0.065, sd, { iris: 0x6a4a2a, browCol: spot, angry: 1.2 });
      s.line(spot, 0.018, [[-0.15, -0.08, 0.32], [-0.05, -0.1, 0.35], [0.05, -0.1, 0.35], [0.15, -0.06, 0.32]]);
      s.stud(spot, 0, 0.3, -0.02, 0.05, 0.015, 0.03);
      // sarmal tek boynuz
      const L = 0.62, pts = [], helix = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([0.03, 0.03, 0.33 + t * L, 0.05 * (1 - t) + 0.006]); helix.push([0.03 + cos(t * 22) * 0.05 * (1 - t), 0.03 + sin(t * 22) * 0.05 * (1 - t), 0.33 + t * L]); }
      limb(s, ivory, pts, { finish: 0.6, n: 10 });
      s.line(0xc9b48a, 0.01, helix, { steps: 40 });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'finL' : 'finR', [sd * 0.3, 0.3, 0.12], 'root', (s) => {
      fan(s, gray2, [0, 0, 0], [[sd * 0.12, -0.02, 0.06], [sd * 0.22, -0.12, -0.04], [sd * 0.08, -0.08, -0.12]], { scallop: 0.1 });
    });
    const tail = chain(R, 'tail', 'body', [0, 0.02, -0.48], [{ l: 0.16, r: 0.12, d: 0.1, col: gray }, { l: 0.12, r: 0.07, d: 0.05, col: gray, build: (s, e) => {
      for (const sd of [-1, 1]) fan(s, gray2, e, [[sd * 0.06, e[1], e[2] - 0.04], [sd * 0.3, e[1] + 0.03, e[2] - 0.14], [sd * 0.2, e[1], e[2] - 0.2], [sd * 0.02, e[1], e[2] - 0.08]], { scallop: 0.3 });
    } }]);
    R.info = { anim: 'swim', h: 0.85, tail };
    return R;
  },

  // ── p: Diken Balon — çapraz süzülen, şişip sönen kirpi balığı ──
  p: () => {
    const R = new Rig('dikenbalon');
    R.part('body', [0, 0.5, 0], 'root', (s) => {
      s.stud(0xeab64a, 0, 0, 0, 0.45, 0.43, 0.43, { n: 30, m: 20 });
      s.stud(0xfff2cc, 0, -0.14, 0.1, 0.36, 0.28, 0.32, { n: 24, m: 14 });
      dots(s, 0x6a4a22, 26, (u, v) => { const a = u * tau, y = 0.05 + v * 0.38; const rr = Math.sqrt(Math.max(0, 0.2 - y * y)) * 2.1; const p = [cos(a) * rr * 0.45, y, sin(a) * rr * 0.45]; return p[2] > 0.3 && y < 0.25 ? null : p; }, 0.05, { seed: 71, flat: 0.25 });
      for (let i = 0; i < 46; i++) {
        const a = i * 2.39996, y = 1 - (i + 0.5) / 23, rr = Math.sqrt(1 - y * y);
        if (y < -0.95) continue;
        const nx = cos(a) * rr, nz = sin(a) * rr;
        if (nz > 0.55 && y > -0.3 && y < 0.6) continue;
        spike(s, 0x8a5a26, [nx * 0.4, y * 0.4, nz * 0.4], [nx, y, nz], 0.2, 0.04);
      }
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.17, 0.12, 0.33, 0.12, sd, { iris: 0x2b8a9a, browCol: 0x8a5a26, angry: 0.5 });
      s.sweep(0xff8a6a, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * tau; return [sin(a) * 0.08, -0.1 + cos(a) * 0.05, 0.43, 0.035, 0.035]; }), { n: 8, steps: 24 });
      s.stud(0x5a1a22, 0, -0.1, 0.44, 0.06, 0.03, 0.02);
      fan(s, 0xf2a03a, [[0, 0.05, -0.4], [0, -0.05, -0.42]], [[0, 0.3, -0.62], [0, 0.05, -0.72], [0, -0.2, -0.64]], { rib: 0x8a5a26, scallop: 0.3 });
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.42, 0.45, 0.06], 'root', (s) =>
      fan(s, 0xf2a03a, [0, 0, 0], [[sd * 0.1, 0.1, -0.02], [sd * 0.2, 0.0, -0.06], [sd * 0.12, -0.1, -0.04]], { rib: 0x8a5a26, scallop: 0.35 }));
    R.info = { anim: 'float', h: 1.0 };
    return R;
  },

  // ── d: Hayalet Denizanası — süzülür, aralıklarla elektrik halkası yayar ──
  d: () => {
    const R = new Rig('hayaletdenizanasi');
    const bell = [[0, 0.88], [0.12, 1], [0.55, 0.86], [0.85, 0.5], [1, 0.03]];
    R.part('body', [0, 0.55, 0], 'root', (s) => {
      body(s, 0xff8fd2, -0.02, 0.5, 0.46, 0.46, bell, { steps: 10, warp: (p, a, v) => (v < 0.12 ? [p[0], p[1] + sin(a * 10) * 0.035 * (1 - v * 8), p[2], p[3]] : p) });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * tau; s.line(0xffc0e8, 0.012, Array.from({ length: 5 }, (_, j) => { const t = 0.1 + j * 0.2; const k = bell.reduce((acc, q, n) => (t >= q[0] && bell[n + 1] && t <= bell[n + 1][0] ? q[1] + (bell[n + 1][1] - q[1]) * (t - q[0]) / (bell[n + 1][0] - q[0]) : acc), 1); return [sin(a) * 0.47 * k, -0.02 + t * 0.5, cos(a) * 0.47 * k]; })); }
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.13, 0.2, 0.37, 0.085, sd, { iris: 0x8a2a6a, browCol: 0xc04a90, angry: -0.4 });
      s.line(0x8a2a6a, 0.016, [[-0.07, 0.08, 0.42], [0, 0.05, 0.44], [0.07, 0.08, 0.42]]);
    }, (s) => { s.stud(0xffd0f0, 0, 0.2, 0, 0.2, 0.15, 0.2); for (let i = 0; i < 4; i++) { const a = (i / 4) * tau; s.stud(0xff9ae0, cos(a) * 0.12, 0.12, sin(a) * 0.12, 0.06, 0.04, 0.06); } }, true);
    // kıvrımlı ağız kolları
    R.part('arms', [0, 0.52, 0], 'root', (s) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * tau + 0.4; limb(s, 0xffb0e0, Array.from({ length: 6 }, (_, j) => { const t = j / 5; return [cos(a) * 0.08 + sin(t * 9 + i) * 0.05, -t * 0.5, sin(a) * 0.08 + cos(t * 9 + i) * 0.05, 0.05 * (1 - t) + 0.008, 0.02]; }), { n: 8 }); } }, null, true);
    const legs = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * tau, x = cos(a) * 0.36, z = sin(a) * 0.36, nm = 'tent' + i;
      legs.push(nm);
      R.part(nm, [x, 0.53, z], 'root', (s) => limb(s, 0xff6fc0, [[0, 0, 0, 0.025], [x * 0.15, -0.2, z * 0.15, 0.02], [-x * 0.1, -0.42, -z * 0.1, 0.015], [x * 0.1, -0.6, z * 0.1, 0.003]], { n: 6 }), null, true);
    }
    R.info = { anim: 'jelly', h: 1.0, legs };
    return R;
  },

  // ── n: Buz Mürenası — buz üstünde kayarak hücum eden, buz kristalli müren ──
  n: () => {
    const ice = 0x8cc6dc, ice2 = 0xc9ecf8, dark = 0x2a4a6a, crys = 0xdff8ff, mouth = 0x3a1a3a;
    const R = new Rig('buzmurena');
    R.part('body', [0, 0.3, 0.32], 'root', (s) => {
      limb(s, ice, [[0, 0, -0.12, 0.17, 0.17], [0, 0.03, 0.06, 0.16, 0.16], [0, 0.04, 0.2, 0.12, 0.11], [0, 0.03, 0.3, 0.07, 0.06]], { finish: 0.4 });
      limb(s, ice2, [[0, -0.07, -0.1, 0.13, 0.08], [0, -0.05, 0.18, 0.08, 0.04]]);
      dots(s, dark, 16, (u, v) => { const a = (u - 0.5) * 2.4, z = -0.1 + v * 0.3; return [sin(a) * 0.165, 0.03 + cos(a) * 0.16, z]; }, 0.035, { seed: 81, flat: 0.25 });
      s.stud(mouth, 0, -0.02, 0.24, 0.07, 0.04, 0.07);
      teeth(s, K.white, [-0.06, 0.0, 0.18], [-0.02, 0.0, 0.32], 4, 0.05, 0.012, -1);
      teeth(s, K.white, [0.06, 0.0, 0.18], [0.02, 0.0, 0.32], 4, 0.05, 0.012, -1);
      for (const sd of [-1, 1]) { brow(s, dark, sd * 0.1, 0.17, 0.08, sd, 0.1, 0.025, 1); gills(s, dark, sd * 0.155, 0.0, -0.06, sd, 3, 0.1); }
      for (let i = 0; i < 4; i++) spike(s, crys, [0, 0.16, 0.1 - i * 0.1], [0, 1, -0.4], 0.14 - i * 0.015, 0.03, { finish: 1 });
    }, (s) => { for (const sd of [-1, 1]) s.stud(0x7affff, sd * 0.1, 0.1, 0.1, 0.035, 0.03, 0.025); });
    R.part('jaw', [0, -0.06, 0.12], 'body', (s) => {
      limb(s, ice, [[0, 0, -0.1, 0.12, 0.07], [0, -0.02, 0.18, 0.06, 0.03]]);
      teeth(s, K.white, [-0.05, 0.02, 0.0], [-0.02, 0.0, 0.17], 4, 0.04, 0.01, 1);
      teeth(s, K.white, [0.05, 0.02, 0.0], [0.02, 0.0, 0.17], 4, 0.04, 0.01, 1);
    });
    const crest = (s, e) => { for (const t of [0.3, 0.8]) spike(s, crys, [e[0] * t, e[1] * t + 0.12, e[2] * t], [0, 1, -0.3], 0.12, 0.03, { finish: 1 }); };
    const tail = chain(R, 'tail', 'body', [0, 0, -0.16], [
      { l: 0.24, r: 0.15, col: ice, build: crest }, { l: 0.24, r: 0.13, col: ice, build: crest }, { l: 0.22, r: 0.1, col: ice, build: crest },
      { l: 0.2, r: 0.07, col: ice, build: (s, e) => fan(s, ice2, [[0, 0.06, 0], [...e]], [[0, 0.16, 0], [0, 0.1, e[2]], [0, -0.06, e[2] - 0.04]], { scallop: 0.2, rib: dark }) },
    ], [0, -0.05, -1]);
    R.info = { anim: 'eel', h: 0.7, tail };
    return R;
  },

  // ── g: Buz Salyangozu — sırtı buz sarkıtlı dikenlerle dolu, buz parçası fırlatan deniz salyangozu ──
  g: () => {
    const lil = 0x9d7ae8, lil2 = 0xc8b0ff, stripe = 0xfff4ff, skirt = 0x7a5ad0, tipC = 0x9ff4ff, orange = 0xff9a3a;
    const R = new Rig('buzsalyangoz');
    R.part('body', [0, 0.2, 0], 'root', (s) => {
      fish(s, lil, -0.55, 0.42, 0.04, 0.3, 0.2, [[0, 0.1], [0.2, 0.7], [0.55, 1], [0.85, 0.9], [1, 0.5]], { finish: 0.3 });
      fish(s, skirt, -0.5, 0.4, -0.08, 0.42, 0.06, [[0, 0.2], [0.3, 0.9], [0.7, 1], [1, 0.6]], { dy: (t) => sin(t * 18) * 0.012 });
      fish(s, stripe, -0.45, 0.4, 0.2, 0.05, 0.04, [[0, 0.2], [0.5, 1], [1, 0.5]]);
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.13, 0.12, 0.36, 0.06, sd, { iris: 0x3a2a7a, browCol: skirt, angry: 0.8 });
      s.line(0x3a1a4a, 0.014, [[-0.08, -0.02, 0.42], [0, -0.04, 0.44], [0.08, -0.02, 0.42]]);
      for (const sd of [-1, 1]) limb(s, lil2, [[sd * 0.1, -0.06, 0.38, 0.03], [sd * 0.2, -0.1, 0.5, 0.012]]);
    });
    // dokunaç boynuzlar (rinofor)
    R.part('head', [0, 0.38, 0.28], 'root', (s) => { for (const sd of [-1, 1]) { limb(s, orange, [[sd * 0.06, 0, 0, 0.035], [sd * 0.1, 0.18, 0.06, 0.03], [sd * 0.12, 0.26, 0.08, 0.008]]); for (let i = 0; i < 4; i++) s.oval(0xffd08a, 0.008, sd * (0.075 + i * 0.01), 0.06 + i * 0.045, 0.02 + i * 0.015, 0.03, 0.012); } });
    // buz uçlu sırt dikenleri (seratalar): iki yana iki demet
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'ceraL' : 'ceraR', [sd * 0.08, 0.38, -0.05], 'root', (s) => {
      for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) {
        const z = 0.24 - i * 0.09, x = sd * (0.03 + j * 0.1), len = 0.26 - Math.abs(i - 3) * 0.025 - j * 0.04;
        const d = [sd * (0.35 + j * 0.3), 1, -0.15];
        limb(s, lil2, [[x, 0, z, 0.04], [x + d[0] * len * 0.5, d[1] * len * 0.5, z + d[2] * len * 0.5, 0.032], [x + d[0] * len * 0.85, d[1] * len * 0.85, z + d[2] * len * 0.85, 0.028]]);
        spike(s, tipC, [x + d[0] * len * 0.82, d[1] * len * 0.82, z + d[2] * len * 0.82], d, 0.1, 0.03, { finish: 1 });
      }
    });
    R.info = { anim: 'slug', h: 0.9 };
    return R;
  },

  // ── s: Kemik Balık — iki kemik yüzgeci üstünde yürüyen, kemik fırlatan balık iskeleti ──
  s: () => {
    const bone = 0xeee6cf, bone2 = 0xc9bd9c, hole = 0x1a1420, fin = 0x6a7a7a, glow = 0x7dff9a;
    const R = new Rig('kemikbalik');
    R.part('body', [0, 0.56, 0], 'root', (s) => {
      limb(s, bone, Array.from({ length: 9 }, (_, i) => [0, sin(i * 0.5) * 0.02, -0.55 + i * 0.08, 0.035]), { finish: 0.3 });
      for (let i = 0; i < 8; i++) { if (i % 2) continue; const z = -0.5 + i * 0.08; spike(s, bone2, [0, 0.02, z], [0, 1, -0.3], 0.18 - i * 0.012, 0.02); }
      for (let i = 0; i < 6; i++) {
        const z = -0.28 + i * 0.075, rw = 0.21 - Math.abs(i - 2) * 0.02;
        s.line(bone, 0.018, Array.from({ length: 13 }, (_, j) => { const a = -2.5 + j * 5 / 12; return [rw * sin(a), -0.02 - (1 - cos(a)) * 0.12 + 0.01, z + 0.01 * cos(a)]; }));
      }
      fan(s, fin, [[0, 0.03, -0.42], [0, 0.03, -0.1]], [[0, 0.3, -0.5], [0, 0.26, -0.3], [0, 0.28, -0.14]], { scallop: 0.5, rib: bone2 });
    });
    R.part('head', [0, 0.02, 0.1], 'body', (s) => {
      limb(s, bone, [[0, 0.02, -0.02, 0.2, 0.2], [0, 0.04, 0.14, 0.21, 0.18], [0, 0.02, 0.3, 0.14, 0.1], [0, -0.02, 0.4, 0.06, 0.05]], { finish: 0.25 });
      for (const sd of [-1, 1]) { s.stud(hole, sd * 0.12, 0.08, 0.17, 0.08, 0.085, 0.05); s.line(bone2, 0.012, [[sd * 0.2, -0.05, 0.05], [sd * 0.16, -0.08, 0.2], [sd * 0.1, -0.06, 0.3]]); }
      s.stud(hole, 0, -0.01, 0.38, 0.03, 0.02, 0.02);
      teeth(s, bone, [-0.11, -0.06, 0.28], [0.11, -0.06, 0.28], 7, 0.06, 0.014, -1, 0.12);
      spike(s, bone2, [0, 0.2, 0.05], [0, 1, -0.6], 0.18, 0.03);
    }, (s) => { for (const sd of [-1, 1]) s.stud(glow, sd * 0.12, 0.08, 0.2, 0.032, 0.032, 0.02); });
    R.part('jaw', [0, -0.1, 0.12], 'head', (s) => {
      limb(s, bone, [[0, 0, 0, 0.14, 0.05], [0, -0.02, 0.22, 0.08, 0.03]]);
      teeth(s, bone, [-0.08, 0.02, 0.14], [0.08, 0.02, 0.14], 5, 0.05, 0.013, 1, 0.1);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.13, 0.5, 0.0], 'root', (s) => {
        limb(s, bone, [[0, 0, 0, 0.035], [sd * 0.05, -0.25, 0.04, 0.03], [sd * 0.05, -0.46, 0.06, 0.025]]);
        for (let k = 0; k < 3; k++) spike(s, bone, [sd * 0.05, -0.48, 0.06], [(k - 1) * 0.4, -0.15, 1], 0.12, 0.02);
        fan(s, fin, [[0, 0, 0], [sd * 0.05, -0.25, 0.04]], [[sd * 0.1, -0.05, -0.12], [sd * 0.12, -0.28, -0.08]], { scallop: 0.4 });
      });
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.2, 0.5, 0.08], 'root', (s) => {
        limb(s, bone, [[0, 0, 0, 0.03], [sd * 0.12, -0.15, 0.06, 0.025], [sd * 0.14, -0.28, 0.1, 0.02]]);
        for (let k = 0; k < 3; k++) spike(s, bone, [sd * 0.14, -0.29, 0.1], [sd * 0.2, -1, (k - 1) * 0.5], 0.08, 0.015);
        if (sd > 0) { limb(s, bone, [[0.14, -0.32, -0.05, 0.03], [0.14, -0.32, 0.25, 0.03]]); for (const z of [-0.06, 0.26]) for (const y of [-0.29, -0.35]) s.stud(bone, 0.14, y, z, 0.035, 0.035, 0.035); }
      });
    }
    const tail = chain(R, 'tail', 'body', [0, 0, -0.55], [{ l: 0.12, r: 0.03, col: bone, build: (s, e) => fan(s, fin, e, [[0, e[1] + 0.22, e[2] - 0.12], [0, e[1] + 0.04, e[2] - 0.06], [0, e[1] - 0.18, e[2] - 0.12]], { scallop: 0.55, rib: bone2 }) }]);
    R.info = { anim: 'biped', h: 1.05, tail };
    return R;
  },

  // ── h: Sis Yılanı — görünüp kaybolan, kovalayan hayalet deniz yılanı ──
  h: () => {
    const g1 = 0xbff6ff, g2 = 0x8adcf0, mane = 0x6a8aff;
    const R = new Rig('sisyilan');
    R.part('body', [0, 0.72, 0.15], 'root', (s) => {
      limb(s, g1, [[0, 0, -0.12, 0.17, 0.16], [0, 0.02, 0.08, 0.18, 0.15], [0, 0.0, 0.24, 0.13, 0.1], [0, -0.03, 0.36, 0.08, 0.06]]);
      s.line(0x1a2a48, 0.016, [[-0.1, -0.06, 0.32], [0, -0.07, 0.38], [0.1, -0.06, 0.32]]);
      teeth(s, K.white, [-0.08, -0.06, 0.3], [0.08, -0.06, 0.3], 6, 0.04, 0.01, -1, 0.1);
      for (const sd of [-1, 1]) {
        limb(s, g2, [[sd * 0.1, 0.12, 0.0, 0.03], [sd * 0.22, 0.28, -0.12, 0.02], [sd * 0.3, 0.34, -0.26, 0.004]]);
        fan(s, mane, [[sd * 0.12, 0.1, 0.05], [sd * 0.14, 0.06, -0.12]], [[sd * 0.32, 0.2, 0.0], [sd * 0.4, 0.06, -0.14], [sd * 0.3, -0.06, -0.22]], { scallop: 0.4 });
        limb(s, g2, [[sd * 0.1, -0.05, 0.3, 0.012], [sd * 0.22, -0.16, 0.36, 0.008], [sd * 0.3, -0.12, 0.44, 0.003]]);
      }
    }, (s) => { for (const sd of [-1, 1]) s.stud(0x152238, sd * 0.1, 0.07, 0.17, 0.06, 0.07, 0.04); }, true);
    const segs = [0.15, 0.14, 0.13, 0.11, 0.09, 0.07].map((r, i) => ({ l: 0.2, r, col: i % 2 ? g1 : g2, ghost: true, build: (s, e) => fan(s, mane, [[0, r * 0.8, 0], [e[0], e[1] + r * 0.7, e[2]]], [[0, r + 0.12, 0], [e[0], e[1] + r + 0.08, e[2]]], { scallop: 0.5 }) }));
    const tail = chain(R, 'tail', 'body', [0, -0.05, -0.12], segs, [0, -0.7, -0.6], { droop: -0.35 });
    // zincirdeki parçalar hayalet malzemesiyle kurulsun
    for (const nm of tail) R.bones[nm].traverse((m) => { if (m.isMesh) { m.material = R.bones.body.children[0].material; m.castShadow = false; } });
    R.info = { anim: 'serpent', h: 1.1, tail };
    return R;
  },

  // ── l: Fener Balığı — ışıklı yemiyle süzülür, ardından takip eden ışık topu atar ──
  l: () => {
    const navy = 0x26335e, navy2 = 0x3a4a7a, dark = 0x121a34;
    const R = new Rig('fenerbalik');
    R.part('body', [0, 0.5, 0], 'root', (s) => {
      body(s, navy, -0.45, 0.9, 0.46, 0.44, [[0, 0.03], [0.1, 0.6], [0.3, 0.94], [0.55, 1], [0.8, 0.86], [0.95, 0.45], [1, 0.03]], { steps: 10, finish: 0.3 });
      dots(s, navy2, 40, (u, v) => { const a = u * tau, y = -0.35 + v * 0.75; const k = Math.sqrt(Math.max(0, 1 - Math.pow(y / 0.45, 2))); const p = [sin(a) * 0.46 * k, y, cos(a) * 0.44 * k]; return p[2] > 0.25 && y < 0.25 && y > -0.35 ? null : p; }, 0.04, { seed: 91 });
      s.stud(0x8a2a3a, 0, -0.14, 0.32, 0.32, 0.16, 0.12);
      for (let i = -5; i <= 5; i++) {
        spike(s, K.white, [i * 0.05, 0.0 - Math.abs(i) * 0.008, 0.4 - Math.abs(i) * 0.012], [i * 0.08, -1, 0.35], 0.1 - Math.abs(i) * 0.005, 0.016);
        spike(s, K.white, [i * 0.05, -0.27 + Math.abs(i) * 0.006, 0.38 - Math.abs(i) * 0.012], [i * 0.08, 1, 0.45], 0.12 - Math.abs(i) * 0.006, 0.017);
      }
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.17, 0.2, 0.33, 0.075, sd, { iris: 0xffd040, browCol: dark, angry: 1.1 });
      limb(s, dark, [[0, 0.42, -0.05, 0.03], [0, 0.66, 0.05, 0.025], [0, 0.68, 0.3, 0.018], [0, 0.56, 0.44, 0.015]]);
      fan(s, navy2, [[0, 0.4, -0.1], [0, 0.3, -0.35]], [[0, 0.55, -0.2], [0, 0.48, -0.42]], { scallop: 0.3, rib: dark });
      fan(s, navy2, [[0, 0.05, -0.42], [0, -0.1, -0.42]], [[0, 0.25, -0.7], [0, 0.0, -0.66], [0, -0.22, -0.68]], { rib: dark, scallop: 0.35 });
    }, (s) => { s.stud(0xfff3a0, 0, 0.53, 0.47, 0.075, 0.075, 0.075); s.stud(0x9ff0ff, 0, 0.53, 0.47, 0.035, 0.035, 0.035); });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.42, 0.42, 0.05], 'root', (s) =>
      fan(s, navy2, [0, 0, 0], [[sd * 0.12, 0.1, -0.02], [sd * 0.24, 0.0, -0.06], [sd * 0.14, -0.12, -0.05]], { rib: dark, scallop: 0.35 }));
    R.info = { anim: 'float', h: 0.95 };
    return R;
  },

  // ── j: Diken Yavrusu (Snow Bros yavru dinozoru) — Diken Ejder'in yavrusu ──
  j: () => {
    const tl = 0x2f9a8a, tl2 = 0x6fd6b8, belly = 0xf4e6b0, sp = 0xff8a3a, dark = 0x174a44;
    const R = new Rig('dikenyavru');
    R.part('body', [0, 0.18, 0], 'root', (s) => {
      body(s, tl, -0.02, 0.32, 0.22, 0.2, [[0, 0.7], [0.3, 1], [0.7, 0.92], [1, 0.55]], { steps: 8, finish: 0.2 });
      body(s, belly, 0.02, 0.24, 0.15, 0.08, [[0, 0.5], [0.4, 1], [1, 0.6]], { z: 0.15, steps: 4 });
      for (let i = 0; i < 4; i++) spike(s, sp, [0, 0.1 + i * 0.07, -0.18 + i * 0.01], [0, 0.6, -1], 0.08, 0.025);
    });
    R.part('head', [0, 0.28, 0.04], 'body', (s) => {
      body(s, tl, 0, 0.3, 0.2, 0.19, [[0, 0.6], [0.3, 1], [0.7, 0.9], [1, 0.1]], { steps: 8, finish: 0.2 });
      limb(s, tl, [[0, 0.1, 0.12, 0.13, 0.08], [0, 0.08, 0.24, 0.09, 0.06]]);
      s.line(dark, 0.012, [[-0.08, 0.05, 0.24], [0, 0.03, 0.29], [0.08, 0.05, 0.24]]);
      teeth(s, K.white, [-0.04, 0.05, 0.28], [0.04, 0.05, 0.28], 2, 0.03, 0.01, -1);
      for (const sd of [-1, 1]) { monsterEye(s, sd * 0.08, 0.19, 0.14, 0.07, sd, { iris: 0xffc040, browCol: dark, angry: 0.3 }); s.stud(dark, sd * 0.03, 0.12, 0.31, 0.01, 0.008, 0.008); }
      for (let i = 0; i < 3; i++) spike(s, sp, [0, 0.28 - i * 0.05, -0.02 - i * 0.07], [0, 1, -0.5], 0.08, 0.025);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.2, 0.22, 0.06], 'body', (s) => { limb(s, tl, [[0, 0, 0, 0.04], [sd * 0.05, -0.08, 0.05, 0.03]]); claws(s, K.white, [sd * 0.05, -0.1, 0.07], [0, -0.4, 1], 3, 0.035, 0.01, 0.02); });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.1, 0.18, 0], 'root', (s) => { limb(s, tl, [[0, 0, 0, 0.07], [0, -0.1, 0.02, 0.06], [0, -0.15, 0.04, 0.05]]); s.stud(tl2, 0, -0.16, 0.08, 0.06, 0.025, 0.08); claws(s, K.white, [0, -0.16, 0.15], [0, 0, 1], 3, 0.03, 0.01, 0.03); });
    }
    const tail = chain(R, 'tail', 'body', [0, 0.04, -0.18], [{ l: 0.12, r: 0.07, col: tl }, { l: 0.12, r: 0.045, col: tl, build: (s, e) => spike(s, sp, e, [0, 0.3, -1], 0.08, 0.03) }], [0, -0.4, -1]);
    R.info = { anim: 'biped', h: 0.65, tail };
    return R;
  },

  // ── e: Harpi Yavrusu (Snow Bros yavru kuşu) — yumurtadan çıkan, dalış yapan fırtına civcivi ──
  e: () => {
    const fluff = 0x9aa6c8, fluff2 = 0xd8def0, beak = 0xffb02a, dark = 0x2a3050;
    const R = new Rig('harpiyavru');
    R.part('body', [0, 0.3, 0], 'root', (s) => {
      s.stud(fluff, 0, 0, 0, 0.27, 0.26, 0.25, { n: 22, m: 14 });
      s.stud(fluff2, 0, -0.04, 0.1, 0.19, 0.18, 0.16, { n: 18, m: 12 });
      dots(s, fluff2, 24, (u, v) => { const a = u * tau, y = -0.2 + v * 0.4; const k = Math.sqrt(Math.max(0, 1 - Math.pow(y / 0.26, 2))); return [sin(a) * 0.27 * k, y, cos(a) * 0.25 * k]; }, 0.05, { seed: 101, flat: 0.5 });
      limb(s, beak, [[0, 0.04, 0.22, 0.07, 0.05], [0, 0.0, 0.33, 0.035, 0.025], [0, -0.05, 0.37, 0.006, 0.006]], { finish: 0.5 });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.1, 0.1, 0.19, 0.065, sd, { iris: 0xff4a3a, browCol: dark, angry: 0.8 });
      for (let i = 0; i < 3; i++) spike(s, 0x4a6aff, [(i - 1) * 0.05, 0.22, 0.0], [(i - 1) * 0.5, 1, -0.4], 0.12, 0.02);
      // tepesinde yumurta kabuğu parçası
      s.grid(0xfff8ea, 14, 3, (u, v) => { const a = u * tau, b = v * 0.5; return [sin(a) * 0.2 * sin(b + 0.6), 0.16 + cos(b + 0.6) * 0.12 + (v === 1 ? sin(a * 6) * 0.02 : 0), cos(a) * 0.19 * sin(b + 0.6) - 0.04]; }, true, false, 0, 0.5);
    });
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.24, 0.32, -0.02], 'root', (s) => fan(s, fluff, [0, 0, 0], [[sd * 0.16, 0.1, 0.02], [sd * 0.26, 0.0, -0.06], [sd * 0.14, -0.1, -0.08]], { rib: fluff2, scallop: 0.4 }));
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.08, 0.08, 0], 'root', (s) => { limb(s, beak, [[0, 0, 0, 0.022], [0, -0.07, 0.02, 0.018]]); claws(s, beak, [0, -0.08, 0.03], [0, -0.2, 1], 3, 0.04, 0.01, 0.025); });
    }
    R.info = { anim: 'bird', h: 0.6 };
    return R;
  },

  // ── o: Patlak (bomba yaratığının karşılığı) — fitili yanan, yaklaşınca patlayan demir balon balığı ──
  o: () => {
    const iron = 0x3c3f4c, iron2 = 0x5a5e6e, rivet = 0xa0a8b8, dark = 0x1a1c24;
    const R = new Rig('patlak');
    R.part('body', [0, 0.38, 0], 'root', (s) => {
      s.stud(iron, 0, 0, 0, 0.32, 0.31, 0.31, { n: 26, m: 16, finish: 0.7 });
      s.line(iron2, 0.025, Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * tau; return [cos(a) * 0.322, 0, sin(a) * 0.312]; }));
      for (let i = 0; i < 14; i++) { const a = (i / 14) * tau; s.stud(rivet, cos(a) * 0.322, 0, sin(a) * 0.312, 0.025, 0.025, 0.025, { finish: 1 }); }
      for (let i = 0; i < 24; i++) { const a = i * 2.39996, y = 1 - (i + 0.5) / 12, rr = Math.sqrt(Math.max(0, 1 - y * y)); const nx = cos(a) * rr, nz = sin(a) * rr; if (nz > 0.5 && y > -0.4 && y < 0.5) continue; spike(s, iron2, [nx * 0.29, y * 0.29, nz * 0.29], [nx, y, nz], 0.1, 0.03, { finish: 0.8 }); }
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.11, 0.06, 0.24, 0.075, sd, { iris: 0xff3a2a, browCol: dark, angry: 1.3 });
      grin(s, 0.11, -0.08, 0.28, { col: dark, n: 5, len: 0.035 });
      body(s, iron2, 0.26, 0.08, 0.07, 0.07, [[0, 1], [1, 0.9]], { steps: 2, finish: 0.8 });
      limb(s, 0xc9a26b, [[0, 0.33, 0, 0.018], [0.03, 0.4, 0.02, 0.015], [0.05, 0.44, 0.0, 0.012]]);
    });
    R.part('fuse', [0.05, 0.84, 0.0], 'root', null, (s) => { s.stud(0xffe04a, 0, 0, 0, 0.05, 0.05, 0.05); s.stud(0xff7a1a, 0, 0, 0, 0.075, 0.075, 0.075); });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.13, 0.12, 0], 'root', (s) => { limb(s, dark, [[0, 0, 0, 0.04], [0, -0.08, 0.02, 0.035]]); s.stud(iron2, 0, -0.1, 0.05, 0.07, 0.03, 0.09, { finish: 0.7 }); });
    R.info = { anim: 'biped', h: 0.75 };
    return R;
  },

  // ── u: Mor Çamurcuk (Snow Bros mor yürüyeni) — tavandan düşen, hızlı koşan deniz hıyarı ──
  u: () => {
    const pur = 0x7a36c8, pur2 = 0xa66af0, spot = 0xffd0ff, dark = 0x3a1a6a;
    const R = new Rig('morcamur');
    R.part('body', [0, 0.2, 0], 'root', (s) => {
      body(s, pur, -0.02, 0.5, 0.3, 0.27, [[0, 0.75], [0.25, 1], [0.6, 0.95], [0.85, 0.75], [1, 0.25]], { steps: 10, finish: 0.35, warp: (p, a, v) => [p[0] * (1 + sin(v * 14) * 0.03), p[1], p[2] * (1 + sin(v * 14) * 0.03), p[3]] });
      dots(s, pur2, 30, (u, v) => { const a = u * tau, t = 0.1 + v * 0.75; return onBody(-0.02, 0.5, 0.3, 0.27, [[0, 0.75], [0.25, 1], [0.6, 0.95], [0.85, 0.75], [1, 0.25]], a, t, 1); }, 0.04, { seed: 111, flat: 0.8 });
      dots(s, spot, 12, (u, v) => { const a = pi + (u - 0.5) * 3, t = 0.15 + v * 0.65; return onBody(-0.02, 0.5, 0.3, 0.27, [[0, 0.75], [0.25, 1], [0.6, 0.95], [0.85, 0.75], [1, 0.25]], a, t, 1); }, 0.025, { seed: 7 });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.1, 0.34, 0.22, 0.07, sd, { iris: 0xffe04a, browCol: dark, angry: 1 });
      // tepedeki dokunaç tacı (ağız)
      for (let i = 0; i < 8; i++) { const a = (i / 8) * tau; limb(s, pur2, [[cos(a) * 0.05, 0.46, sin(a) * 0.05, 0.03], [cos(a) * 0.14, 0.56, sin(a) * 0.14, 0.02], [cos(a) * 0.17, 0.52, sin(a) * 0.17, 0.008]]); s.stud(spot, cos(a) * 0.17, 0.52, sin(a) * 0.17, 0.018, 0.018, 0.018); }
      s.line(dark, 0.014, [[-0.08, 0.2, 0.26], [0, 0.17, 0.28], [0.08, 0.2, 0.26]]);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.12, 0.2, 0.02], 'root', (s) => {
      limb(s, pur, [[0, 0, 0, 0.08], [0, -0.1, 0.02, 0.065], [0, -0.17, 0.04, 0.05]]);
      for (let k = 0; k < 3; k++) s.stud(pur2, (k - 1) * 0.04, -0.19, 0.09, 0.03, 0.025, 0.04);
    });
    R.info = { anim: 'biped', h: 0.7 };
    return R;
  },

  // ── f: Alev Topu (zıplayan ateş topunun karşılığı) — seke seke dolaşan, köpük topunu eriten kor ──
  f: () => {
    const R = new Rig('alevtopu');
    R.part('body', [0, 0.32, 0], 'root', null, (s) => {
      s.stud(0xff6a1a, 0, 0, 0, 0.26, 0.26, 0.26);
      s.stud(0xffc23a, 0, 0.02, 0.06, 0.2, 0.2, 0.2);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * tau; spike(s, i % 2 ? 0xff8a2a : 0xffd04a, [cos(a) * 0.14, 0.08, sin(a) * 0.14], [cos(a) * 0.5, 1, sin(a) * 0.5], 0.3 - (i % 3) * 0.05, 0.1); }
      for (const sd of [-1, 1]) { s.stud(K.white, sd * 0.08, 0.05, 0.22, 0.055, 0.065, 0.03); s.stud(K.ink, sd * 0.07, 0.04, 0.245, 0.028, 0.035, 0.015); }
      s.stud(0x7a1a0a, 0, -0.07, 0.24, 0.06, 0.03, 0.02);
    });
    R.info = { anim: 'flame', h: 0.65 };
    return R;
  },

  // ── X: Batık Fener (acele düşmanının karşılığı) — acele et diye gelen, öldürülemeyen fener balığı hayaleti ──
  X: () => {
    const bronze = 0x3a4a3a, bronze2 = 0x5a6a4a, rust = 0x7a4a2a, glowC = 0xb8ff5a;
    const R = new Rig('batikfener');
    R.part('body', [0, 0.65, 0], 'root', (s) => {
      // eski, yosunlu fener-kafa: kafes çubukları arasında yeşil ışık
      body(s, bronze, -0.55, 1.05, 0.58, 0.55, [[0, 0.35], [0.12, 0.8], [0.4, 1], [0.7, 0.92], [0.9, 0.55], [1, 0.05]], { steps: 12, finish: 0.6 });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * tau + 0.2; s.line(bronze2, 0.03, Array.from({ length: 7 }, (_, j) => { const t = 0.05 + j * 0.15; const k = [0.35, 0.8, 1, 0.92, 0.55, 0.05]; const w = t < 0.12 ? 0.35 + (0.8 - 0.35) * t / 0.12 : t < 0.4 ? 0.8 + 0.2 * (t - 0.12) / 0.28 : t < 0.7 ? 1 - 0.08 * (t - 0.4) / 0.3 : 0.92 - 0.37 * (t - 0.7) / 0.2; return [sin(a) * 0.59 * w, -0.55 + t * 1.05, cos(a) * 0.56 * w]; }), { finish: 0.8 }); }
      dots(s, 0x2a5a2a, 22, (u, v) => { const a = u * tau, y = -0.4 + v * 0.8; return [sin(a) * 0.56, y, cos(a) * 0.53]; }, 0.07, { seed: 121, flat: 0.4 });
      dots(s, rust, 14, (u, v) => { const a = u * tau, y = -0.4 + v * 0.8; return [sin(a) * 0.57, y, cos(a) * 0.54]; }, 0.05, { seed: 131, flat: 0.3 });
      // dişli kocaman ağız (içi ışık)
      teeth(s, 0xd8d0b0, [-0.36, -0.12, 0.48], [0.36, -0.12, 0.48], 9, 0.16, 0.035, -1, 0.25);
      teeth(s, 0xd8d0b0, [-0.3, -0.38, 0.44], [0.3, -0.38, 0.44], 7, 0.14, 0.03, 1, 0.22);
      for (const sd of [-1, 1]) { brow(s, rust, sd * 0.22, 0.3, 0.46, sd, 0.18, 0.05, 1.2); fan(s, bronze2, [sd * 0.5, 0.0, -0.1], [[sd * 0.75, 0.3, -0.2], [sd * 0.9, 0.0, -0.3], [sd * 0.75, -0.3, -0.2]], { scallop: 0.5, rib: rust }); }
      limb(s, bronze2, [[0, 0.48, -0.1, 0.05], [0, 0.85, 0.0, 0.04], [0, 0.95, 0.3, 0.03], [0, 0.82, 0.48, 0.025]], { finish: 0.6 });
      body(s, bronze2, 0.62, 0.12, 0.12, 0.12, [[0, 0.6], [0.5, 1], [1, 0.3]], { z: 0.5, steps: 3, finish: 0.8 });
    }, (s) => {
      s.stud(glowC, 0, -0.25, 0.4, 0.34, 0.14, 0.1);
      for (const sd of [-1, 1]) { s.stud(glowC, sd * 0.22, 0.18, 0.46, 0.12, 0.09, 0.06); s.stud(0x1a2a0a, sd * 0.2, 0.17, 0.5, 0.05, 0.06, 0.03); }
      s.stud(0xfff8a0, 0, 0.7, 0.5, 0.1, 0.1, 0.1);
    });
    R.part('armL', [-0.55, 0.65, 0], 'root', (s) => fan(s, 0x6a8a6a, [0, 0, 0], [[-0.25, 0.15, -0.05], [-0.35, -0.1, -0.1], [-0.15, -0.3, -0.05]], { scallop: 0.5 }), null, true);
    R.part('armR', [0.55, 0.65, 0], 'root', (s) => fan(s, 0x6a8a6a, [0, 0, 0], [[0.25, 0.15, -0.05], [0.35, -0.1, -0.1], [0.15, -0.3, -0.05]], { scallop: 0.5 }), null, true);
    R.info = { anim: 'ghost', h: 1.4 };
    return R;
  },

  // ── q: Ruh Balığı (acele düşmanının ruhlarının karşılığı) — Batık Fener'in çağırdığı yavaş kovalayan ruhlar ──
  q: () => {
    const R = new Rig('ruhbalik');
    R.part('body', [0, 0.28, 0], 'root', (s) => {
      fish(s, 0xbfffe0, -0.25, 0.25, 0, 0.17, 0.2, [[0, 0.2], [0.4, 0.95], [0.8, 1], [1, 0.5]]);
      fan(s, 0x8affc8, [[0, 0.04, -0.22], [0, -0.04, -0.22]], [[0, 0.22, -0.42], [0, 0.0, -0.34], [0, -0.2, -0.44]], { scallop: 0.5 });
      fan(s, 0x8affc8, [[0, 0.16, 0.05], [0, 0.15, -0.12]], [[0, 0.3, 0.0], [0, 0.26, -0.16]], { scallop: 0.4 });
    }, (s) => { for (const sd of [-1, 1]) s.stud(0x1a6a4a, sd * 0.07, 0.05, 0.18, 0.045, 0.055, 0.03); s.stud(0x1a6a4a, 0, -0.07, 0.22, 0.04, 0.025, 0.02); }, true);
    R.info = { anim: 'wisp', h: 0.55 };
    return R;
  },

  // ── z: Altın Denizatı (Snow Bros bonus taşıyıcısı) — ıspanaktan sonra harf taşıyarak geçer ──
  z: () => {
    const gold = 0xffc23a, gold2 = 0xffe28a, dark = 0x8a5a10;
    const R = new Rig('altindenizati');
    R.part('body', [0, 0.1, 0], 'root', (s) => {
      limb(s, gold, [[0, 0.35, -0.02, 0.12], [0, 0.55, 0.04, 0.15], [0, 0.72, 0.02, 0.13], [0, 0.86, -0.04, 0.1]], { finish: 0.9 });
      for (let i = 0; i < 6; i++) s.oval(gold2, 0.012, 0, 0.36 + i * 0.09, 0.03 + sin(i) * 0.01, 0.12, 0.03, { finish: 1 });
      limb(s, gold, [[0, 0.35, -0.02, 0.1], [0, 0.18, -0.06, 0.07], [0, 0.06, 0.02, 0.05], [0, 0.08, 0.12, 0.035], [0, 0.17, 0.12, 0.02]], { finish: 0.9 });
      limb(s, gold, [[0, 0.88, 0.0, 0.08], [0, 0.88, 0.16, 0.035], [0, 0.86, 0.28, 0.03]], { finish: 0.9 });
      for (const sd of [-1, 1]) monsterEye(s, sd * 0.06, 0.92, 0.05, 0.045, sd, { iris: 0x2a8aff });
      for (let i = 0; i < 5; i++) spike(s, gold2, [(i - 2) * 0.03, 0.98, -0.06], [(i - 2) * 0.3, 1, -0.2], 0.08, 0.015, { finish: 1 });
      fan(s, gold2, [[0, 0.45, -0.12], [0, 0.65, -0.12]], [[0, 0.42, -0.28], [0, 0.6, -0.3], [0, 0.72, -0.2]], { rib: dark, scallop: 0.4 });
    });
    R.part('bubble', [0, 0.55, 0.32], 'root', (s) => s.stud(0xd9f6ff, 0, 0, 0, 0.22, 0.22, 0.22, { n: 18, m: 12 }), null, true);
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
