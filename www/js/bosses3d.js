// Beş boss (Snow Bros'taki beş bossun davranış karşılıkları; görünüş ve adlar bizim):
// Diken Ejder, Topçu Taşbalık, Fırtına İkizleri, Hortum İkizleri, Taş Devler. Hepsi deniz canavarı.
// bossTemplate(i, v, tier): v ikizlerin çeşidi, tier canı azaldıkça değişen renk kademesi.
import { Rig, K, body, limb, sin, cos, pi, tau, fan, spike, teeth, dots, onBody, gills, brow, chain, claws, monsterEye, lerp } from './deniz.js';
import { fish, grin } from './enemies3d.js';

const BOSSES = [
  // ── 1. Diken Ejder (eski 10. kat bossunun karşılığı) — dikenli sırtlı dev deniz kertenkelesi ──
  () => {
    const tl = 0x24806f, tl2 = 0x3fb39a, belly = 0xf0dca0, sp = 0xff7a2a, sp2 = 0xffc04a, dark = 0x0f3a34;
    const R = new Rig('dikenejder');
    R.part('body', [0, 1.15, -0.2], 'root', (s) => {
      fish(s, tl, -1.2, 1.0, 0, 0.95, 0.78, [[0, 0.45], [0.25, 0.92], [0.55, 1], [0.85, 0.9], [1, 0.62]], { finish: 0.2 });
      fish(s, belly, -0.95, 0.9, -0.38, 0.72, 0.42, [[0, 0.4], [0.4, 1], [1, 0.75]]);
      for (let i = 0; i < 9; i++) s.line(0xd8bf80, 0.018, Array.from({ length: 7 }, (_, j) => { const a = (j / 6 - 0.5) * 1.9; return [sin(a) * 0.72, -0.38 - cos(a) * 0.4 + 0.06, -0.8 + i * 0.2]; }));
      dots(s, tl2, 60, (u, v) => { const a = (u - 0.5) * 3.6, z = -1.0 + v * 1.9; const k = 1 - Math.pow(Math.abs(z + 0.1) / 1.15, 4); return [sin(a) * 0.95 * k, cos(a) * 0.78 * k, z]; }, 0.08, { seed: 201, flat: 0.35 });
      // sırt dikenleri: iki sıra, turuncu-sarı
      for (let i = 0; i < 9; i++) {
        const z = 0.8 - i * 0.22, h = 0.55 - Math.abs(i - 3) * 0.05;
        spike(s, sp, [0, 0.72 - Math.abs(z) * 0.05, z], [0, 1, -0.35], h, 0.14);
        for (const sd of [-1, 1]) spike(s, sp2, [sd * 0.45, 0.58, z - 0.1], [sd * 0.7, 1, -0.3], h * 0.45, 0.07);
      }
    });
    R.part('head', [0, 0.25, 0.95], 'body', (s) => {
      limb(s, tl, [[0, 0, -0.1, 0.62, 0.55], [0, 0.05, 0.3, 0.62, 0.48], [0, 0.0, 0.7, 0.46, 0.3], [0, -0.04, 0.95, 0.3, 0.2]], { finish: 0.2 });
      dots(s, tl2, 24, (u, v) => { const a = (u - 0.5) * 3, z = 0.0 + v * 0.8; return [sin(a) * 0.55 * (1 - z * 0.4), 0.05 + cos(a) * 0.45 * (1 - z * 0.5), z]; }, 0.06, { seed: 211 });
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.36, 0.32, 0.38, 0.17, sd, { iris: 0xffd040, browCol: dark, angry: 1.2, slit: true });
        spike(s, 0xf4e8c8, [sd * 0.38, 0.45, -0.1], [sd * 0.5, 0.8, -0.8], 0.6, 0.12, { finish: 0.5 });
        spike(s, 0xf4e8c8, [sd * 0.25, 0.5, 0.15], [sd * 0.3, 1, -0.4], 0.3, 0.07, { finish: 0.5 });
        s.stud(dark, sd * 0.12, 0.1, 0.97, 0.04, 0.03, 0.03);
        for (let k = 0; k < 3; k++) spike(s, sp, [sd * 0.55, -0.1 - k * 0.12, 0.1 - k * 0.1], [sd, -0.2, -0.4], 0.22, 0.05);
      }
      teeth(s, K.white, [-0.4, -0.12, 0.6], [0.4, -0.12, 0.6], 11, 0.14, 0.03, -1, 0.45);
    });
    R.part('jaw', [0, -0.22, 0.3], 'head', (s) => {
      limb(s, tl, [[0, 0, -0.1, 0.5, 0.18], [0, -0.04, 0.35, 0.4, 0.14], [0, -0.02, 0.62, 0.26, 0.1]], { finish: 0.2 });
      limb(s, belly, [[0, -0.1, 0.0, 0.4, 0.08], [0, -0.1, 0.5, 0.24, 0.06]]);
      teeth(s, K.white, [-0.34, 0.08, 0.3], [0.34, 0.08, 0.3], 9, 0.12, 0.028, 1, 0.4);
      s.stud(0x7a1a2a, 0, 0.04, 0.2, 0.3, 0.06, 0.3);
    });
    const leg = (nm, x, z, sd, back) => R.part(nm, [x, 0.95, z], 'root', (s) => {
      limb(s, tl, [[0, 0, 0, 0.32], [sd * 0.28, -0.4, back ? -0.1 : 0.12, 0.26], [sd * 0.3, -0.82, back ? -0.02 : 0.2, 0.22]], { finish: 0.2 });
      s.stud(tl2, sd * 0.3, -0.9, back ? 0.04 : 0.26, 0.28, 0.1, 0.34);
      claws(s, 0xf4e8c8, [sd * 0.3, -0.9, back ? 0.34 : 0.56], [0, -0.3, 1], 3, 0.18, 0.05, 0.14);
    });
    leg('legFL', -0.78, 0.5, -1, false); leg('legFR', 0.78, 0.5, 1, false); leg('legBL', -0.78, -0.95, -1, true); leg('legBR', 0.78, -0.95, 1, true);
    const tail = chain(R, 'tail', 'body', [0, -0.05, -1.18], [0.5, 0.38, 0.27, 0.17].map((r, i) => ({ l: 0.5, r, col: tl, build: (s, e) => spike(s, sp, [e[0] * 0.5, e[1] * 0.5 + r * 0.8, e[2] * 0.5], [0, 1, -0.4], 0.3 - i * 0.05, 0.08) })), [0, -0.25, -1], { droop: -0.1 });
    R.info = { anim: 'quad', h: 2.4, tail };
    return R;
  },

  // ── 2. Topçu Taşbalık (eski 20. kat bossunun karşılığı) — sırtında mercan topu taşıyan dev taş balığı-kurbağa ──
  () => {
    const rock = 0x6e6458, rock2 = 0x8e826e, mot = 0xb0543a, lip = 0xc87a5a, dark = 0x2a221e, brass = 0xb17435;
    const R = new Rig('topcutasbalik');
    const BP = [[0, 0.75], [0.2, 1], [0.55, 0.95], [0.85, 0.7], [1, 0.12]];
    R.part('body', [0, 0.25, 0], 'root', (s) => {
      body(s, rock, 0, 2.0, 1.55, 1.2, BP, { steps: 12, finish: 0.05, warp: (p, a, v) => [p[0] * (1 + sin(a * 7 + v * 9) * 0.035), p[1], p[2] * (1 + cos(a * 5 + v * 7) * 0.035), p[3]] });
      dots(s, rock2, 70, (u, v) => onBody(0, 2.0, 1.55, 1.2, BP, u * tau, 0.08 + v * 0.8, 1.0), 0.12, { seed: 301, flat: 0.55 });
      dots(s, mot, 26, (u, v) => onBody(0, 2.0, 1.55, 1.2, BP, u * tau, 0.1 + v * 0.75, 1.01), 0.14, { seed: 311, flat: 0.2 });
      // kocaman aşağı kıvrık ağız: gövde yüzeyine oturan dudaklar, arasında karanlık yarık ve dişler
      const mz = (x, dz = 0) => 1.21 * Math.sqrt(Math.max(0, 1 - (x / 1.56) ** 2)) + dz;
      const mouth = (dy, dz, w) => Array.from({ length: 13 }, (_, i) => { const x = (i / 12 - 0.5) * 2 * w; return [x, 0.66 + dy - (x / w) ** 2 * 0.22, mz(x, dz)]; });
      s.line(0x3a0a12, 0.07, mouth(-0.1, -0.02, 1.05));
      s.line(lip, 0.1, mouth(0.0, 0.03, 1.12));
      s.line(lip, 0.09, mouth(-0.22, 0.02, 1.0));
      for (let i = 0; i < 11; i++) { const x = (i / 10 - 0.5) * 1.8, y = 0.6 - (x / 1.05) ** 2 * 0.22; spike(s, 0xf4ecd8, [x, y, mz(x, 0.04)], [0, -1, 0.2], 0.12 - Math.abs(x) * 0.03, 0.03); }
      for (const sd of [-1, 1]) {
        // tümsek üstünde küçük gözler
        s.stud(rock2, sd * 0.55, 1.42, 0.82, 0.3, 0.26, 0.26);
        monsterEye(s, sd * 0.55, 1.5, 0.98, 0.14, sd, { iris: 0xff5a2a, browCol: dark, angry: 1.3 });
        for (let k = 0; k < 3; k++) s.stud(0x2a2a2a, sd * (0.2 + k * 0.08), 0.95 - k * 0.04, 1.12 - k * 0.04, 0.03, 0.02, 0.02);
      }
      // zehirli sırt dikenleri ve aralarındaki zar
      const tips = [], base = [];
      for (let i = 0; i < 7; i++) { const z = 0.6 - i * 0.25; base.push([0, 1.85 - Math.abs(i - 1) * 0.05, z]); tips.push([0, 2.45 - Math.abs(i - 2) * 0.07, z - 0.15]); }
      fan(s, 0x8a5a44, base, tips, { scallop: 0.4, rib: 0x3a2a22, ribR: 0.03 });
      for (let i = 0; i < 7; i++) spike(s, 0xf0e0c0, tips[i], [0, 1, -0.3], 0.12, 0.03);
    });
    // sırttaki mercanla kaplı top (namlu arkaya-yukarı bakar)
    // sırttaki mercanla kaplı top (namlu arkaya-yukarı eğik)
    const can = R.part('cannon', [0, 1.85, -0.5], 'body', (s) => {
      limb(s, 0x5a5050, [[0, -0.1, 0, 0.44], [0, 0.45, 0, 0.38], [0, 0.95, 0, 0.34]], { finish: 0.8 });
      const ring = (y, r, w) => s.line(brass, w, Array.from({ length: 25 }, (_, i) => [sin((i / 24) * tau) * r, y, cos((i / 24) * tau) * r]), { finish: 1 });
      ring(0.97, 0.36, 0.08); ring(0.3, 0.42, 0.05); ring(0.65, 0.39, 0.05);
      s.stud(0x0a0a0a, 0, 1.0, 0, 0.27, 0.03, 0.27);
      dots(s, 0xff7a8a, 14, (u, v) => { const a = u * tau; return [sin(a) * (0.43 - v * 0.08), v * 0.85, cos(a) * (0.43 - v * 0.08)]; }, 0.07, { seed: 321 });
      dots(s, 0xf0e8d8, 9, (u, v) => { const a = u * tau; return [sin(a) * (0.42 - v * 0.08), v * 0.8, cos(a) * (0.42 - v * 0.08)]; }, 0.06, { seed: 331 });
    });
    can.rotation.x = -0.6;
    for (const sd of [-1, 1]) {
      R.part(sd < 0 ? 'armL' : 'armR', [sd * 1.25, 0.75, 0.6], 'root', (s) => {
        limb(s, rock, [[0, 0, 0, 0.34], [sd * 0.25, -0.35, 0.25, 0.28], [sd * 0.3, -0.62, 0.4, 0.22]]);
        fan(s, rock2, [sd * 0.3, -0.66, 0.4], [[sd * 0.0, -0.75, 0.75], [sd * 0.3, -0.75, 0.85], [sd * 0.62, -0.75, 0.65]], { rib: dark, scallop: 0.4 });
      });
      R.part(sd < 0 ? 'legL' : 'legR', [sd * 1.2, 0.55, -0.6], 'root', (s) => {
        limb(s, rock, [[0, 0, 0, 0.42], [sd * 0.35, -0.2, 0.2, 0.32], [sd * 0.4, -0.45, 0.45, 0.22]]);
        fan(s, rock2, [sd * 0.4, -0.5, 0.45], [[sd * 0.15, -0.55, 0.8], [sd * 0.45, -0.55, 0.85], [sd * 0.75, -0.55, 0.6]], { rib: dark, scallop: 0.4 });
      });
    }
    R.info = { anim: 'toad', h: 2.7 };
    return R;
  },

  // ── 3. Fırtına İkizleri (eski 30. kat ikiz kuşlarının karşılığı) — dişli gagalı fırtına harpileri ──
  (v = 0) => {
    const P = v ? { f: 0x3a3e52, f2: 0x5a607a, belly: 0x8a90a8, crest: 0xff3a4a, eye: 0xffd040 } : { f: 0xe4e8f0, f2: 0xb8c2d4, belly: 0xffffff, crest: 0x3a8aff, eye: 0xff4a3a };
    const beak = 0xffb02a, dark = 0x1a1e2e;
    const R = new Rig(v ? 'firtina_kara' : 'firtina_ak');
    R.part('body', [0, 0.85, 0], 'root', (s) => {
      fish(s, P.f, -0.75, 0.55, 0, 0.55, 0.52, [[0, 0.35], [0.3, 0.92], [0.65, 1], [1, 0.65]], { finish: 0.1 });
      fish(s, P.belly, -0.55, 0.5, -0.15, 0.44, 0.36, [[0, 0.3], [0.5, 1], [1, 0.7]]);
      dots(s, P.f2, 40, (u, v2) => { const a = (u - 0.5) * 3.6, z = -0.6 + v2 * 1.1; const k = 1 - Math.pow(Math.abs(z + 0.1) / 0.7, 4); return [sin(a) * 0.55 * k, cos(a) * 0.52 * k, z]; }, 0.09, { seed: 401 + v, flat: 0.3 });
      // kuyruk tüyleri
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.13; fan(s, i % 2 ? P.f : P.f2, [[x, 0.05, -0.7], [x + 0.05, 0.0, -0.7]], [[x * 1.6, 0.2, -1.35], [x * 1.6 + 0.12, 0.12, -1.3]], { scallop: 0.1 }); }
    });
    R.part('head', [0, 0.3, 0.5], 'body', (s) => {
      s.stud(P.f, 0, 0.15, 0.05, 0.38, 0.36, 0.36, { n: 22, m: 14 });
      // kancalı, testere dişli gaga
      limb(s, beak, [[0, 0.12, 0.3, 0.17, 0.13], [0, 0.08, 0.55, 0.1, 0.08], [0, -0.04, 0.72, 0.05, 0.04], [0, -0.14, 0.72, 0.01, 0.01]], { finish: 0.5 });
      teeth(s, 0xffffff, [-0.08, 0.02, 0.4], [-0.04, -0.02, 0.62], 4, 0.06, 0.015, -1);
      teeth(s, 0xffffff, [0.08, 0.02, 0.4], [0.04, -0.02, 0.62], 4, 0.06, 0.015, -1);
      for (const sd of [-1, 1]) { monsterEye(s, sd * 0.2, 0.26, 0.28, 0.11, sd, { iris: P.eye, browCol: dark, angry: 1.4 }); s.stud(dark, sd * 0.06, 0.16, 0.5, 0.02, 0.015, 0.015); }
      for (let i = 0; i < 6; i++) spike(s, P.crest, [(i - 2.5) * 0.06, 0.45, -0.05 - Math.abs(i - 2.5) * 0.04], [(i - 2.5) * 0.3, 1, -0.9], 0.45 - Math.abs(i - 2.5) * 0.05, 0.05);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'wingL' : 'wingR', [sd * 0.45, 1.05, 0.05], 'root', (s) => {
      limb(s, P.f, [[0, 0, 0, 0.14, 0.08], [sd * 0.5, 0.15, -0.05, 0.11, 0.05], [sd * 1.0, 0.1, -0.15, 0.06, 0.03]]);
      const feathers = [];
      for (let i = 0; i <= 7; i++) { const t = i / 7; feathers.push([sd * (0.1 + t * 1.05), 0.12 - t * t * 0.3 - (1 - t) * 0.35, -0.2 - (1 - t) * 0.45]); }
      fan(s, P.f2, [[0, 0, 0], [sd * 0.5, 0.15, -0.05], [sd * 1.0, 0.1, -0.15]], feathers, { scallop: 0.35, rib: P.f, ribR: 0.02 });
      for (let i = 0; i < 4; i++) spike(s, P.crest, [sd * (0.75 + i * 0.1), 0.0 - i * 0.06, -0.3 - i * 0.04], [sd * 0.4, -0.2, -1], 0.3, 0.04);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'legL' : 'legR', [sd * 0.22, 0.45, 0.1], 'root', (s) => {
      limb(s, beak, [[0, 0, 0, 0.07], [0, -0.22, 0.05, 0.05], [0, -0.34, 0.08, 0.045]]);
      claws(s, dark, [0, -0.36, 0.1], [0, -0.6, 1], 3, 0.16, 0.035, 0.08);
    });
    R.info = { anim: 'bird', h: 1.6, boss: true };
    return R;
  },

  // ── 4. Hortum İkizleri (eski 40. kat ikizlerinin karşılığı) — sarkık hortum burunlu fil foku canavarları ──
  (v = 0, tier = 0) => {
    const TIERS = v ? [[0x7a8494, 0xa8b2c0], [0xa86a5a, 0xd09080], [0x8a3a8a, 0xc06ac0]] : [[0x8a5a3c, 0xb88a62], [0xb8542e, 0xe08a5a], [0xa02a2a, 0xe05a4a]];
    const [skin, skin2] = TIERS[tier], belly = 0xe8d6c0, dark = 0x2a1a14, tusk = 0xfff4dc;
    const R = new Rig('hortum' + v + tier);
    R.part('body', [0, 0.62, -0.2], 'root', (s) => {
      fish(s, skin, -0.95, 0.75, 0, 0.92, 0.6, [[0, 0.35], [0.3, 0.9], [0.65, 1], [1, 0.82]], { finish: 0.25 });
      fish(s, belly, -0.7, 0.7, -0.3, 0.76, 0.32, [[0, 0.35], [0.5, 1], [1, 0.7]]);
      // yağ kıvrımları ve yaralar
      for (let i = 0; i < 4; i++) { const z = 0.45 - i * 0.3, k = 1 - Math.pow(Math.abs(z + 0.1) / 1.0, 4) * 0.3; s.line(skin2, 0.035, Array.from({ length: 9 }, (_, j) => { const a = (j / 8 - 0.5) * 2.4; return [sin(a) * 0.9 * k, cos(a) * 0.58 * k, z]; })); }
      dots(s, skin2, 26, (u, v2) => { const a = (u - 0.5) * 3, z = -0.7 + v2 * 1.3; return [sin(a) * 0.9, cos(a) * 0.58, z]; }, 0.07, { seed: 501 + v, flat: 0.3 });
    });
    R.part('head', [0, 0.2, 0.75], 'body', (s) => {
      s.stud(skin, 0, 0.15, 0.1, 0.62, 0.56, 0.5, { n: 26, m: 16 });
      s.stud(skin2, 0, 0.0, 0.35, 0.45, 0.3, 0.25);
      for (const sd of [-1, 1]) {
        monsterEye(s, sd * 0.3, 0.42, 0.42, 0.11, sd, { iris: 0x3a2010, browCol: dark, angry: 1.4 });
        spike(s, tusk, [sd * 0.25, -0.12, 0.48], [sd * 0.2, -1, 0.35], 0.45, 0.08, { finish: 0.6 });
        for (let k = 0; k < 4; k++) s.line(dark, 0.01, [[sd * 0.2, -0.02 + k * 0.03, 0.55], [sd * 0.5, -0.06 + k * 0.06, 0.48]]);
      }
      grin(s, 0.25, -0.12, 0.55, { col: dark, n: 6, len: 0.06, lower: false });
    });
    // kocaman sarkık hortum burun (ayrı eklem: sallanır, tükürürken kalkar)
    R.part('nose', [0, 0.38, 0.55], 'head', (s) => {
      limb(s, skin, [[0, 0, 0, 0.22, 0.2], [0, -0.08, 0.25, 0.2, 0.18], [0, -0.3, 0.42, 0.17, 0.15], [0, -0.58, 0.44, 0.15, 0.13], [0, -0.75, 0.4, 0.14, 0.12]], { finish: 0.25 });
      for (let i = 0; i < 5; i++) s.oval(skin2, 0.02, 0, -0.1 - i * 0.13, 0.32 + Math.min(i, 2) * 0.04, 0.2 - i * 0.012, 0.06);
      for (const sd of [-1, 1]) s.stud(dark, sd * 0.06, -0.8, 0.42, 0.04, 0.025, 0.04);
    });
    for (const sd of [-1, 1]) R.part(sd < 0 ? 'armL' : 'armR', [sd * 0.75, 0.45, 0.35], 'root', (s) => {
      limb(s, skin, [[0, 0, 0, 0.22, 0.14], [sd * 0.25, -0.28, 0.2, 0.2, 0.08], [sd * 0.3, -0.42, 0.35, 0.16, 0.05]]);
      claws(s, dark, [sd * 0.3, -0.44, 0.48], [0, -0.3, 1], 4, 0.1, 0.03, 0.08);
    });
    const tail = chain(R, 'tail', 'body', [0, -0.1, -0.92], [{ l: 0.4, r: 0.4, d: 0.28, col: skin, build: (s, e) => { for (const sd of [-1, 1]) fan(s, skin2, e, [[sd * 0.2, e[1], e[2] - 0.05], [sd * 0.55, e[1] - 0.1, e[2] - 0.35], [sd * 0.25, e[1] - 0.1, e[2] - 0.45]], { scallop: 0.3, rib: dark }); } }], [0, -0.3, -1]);
    R.info = { anim: 'seal', h: 1.5, tail };
    return R;
  },

  // ── 5. Taş Devler (eski 50. kat taş başlarının karşılığı) — midyeli, yosunlu dev taş deniz putları ──
  (v = 0) => {
    const stone = v ? 0x6a7a72 : 0x7a7468, stone2 = v ? 0x8a9a90 : 0x9a9282, moss = 0x3f7a3a, dark = 0x2a2a28, glowC = v ? 0x6affd0 : 0xffb04a;
    const R = new Rig('tasdev' + v);
    const HP = [[0, 0.9], [0.25, 1], [0.6, 0.95], [0.85, 0.82], [1, 0.35]];
    R.part('body', [0, 0.0, 0], 'root', (s) => {
      // kaide ve uzun yüzlü baş
      body(s, 0x4a4a46, 0, 0.35, 1.2, 0.95, [[0, 1], [1, 0.9]], { steps: 3, finish: 0.05 });
      body(s, stone, 0.3, 2.7, 1.0, 0.82, HP, { steps: 14, shape: 0.82, finish: 0.05, warp: (p, a, t) => [p[0] * (1 + sin(t * 31 + a * 3) * 0.015), p[1], p[2], p[3]] });
      dots(s, stone2, 46, (u, t) => onBody(0.3, 2.7, 1.0, 0.82, HP, u * tau, 0.05 + t * 0.9, 1.0), 0.1, { seed: 601 + v, flat: 0.5 });
      dots(s, 0xe8e0d0, 30, (u, t) => onBody(0.3, 2.7, 1.0, 0.82, HP, (u - 0.5) * 4, t * 0.45, 1.01), 0.07, { seed: 611 + v, flat: 0.9 });
      dots(s, moss, 30, (u, t) => onBody(0.3, 2.7, 1.0, 0.82, HP, u * tau, 0.75 + t * 0.25, 1.0), 0.13, { seed: 621 + v, flat: 0.5 });
      // ağır kaş, uzun burun, kulaklar
      s.sweep(stone2, [[-0.78, 2.28, 0.6, 0.15, 0.12], [-0.3, 2.18, 0.78, 0.17, 0.14], [0.3, 2.18, 0.78, 0.17, 0.14], [0.78, 2.28, 0.6, 0.15, 0.12]], { n: 10, steps: 18 });
      limb(s, stone, [[0, 2.15, 0.75, 0.18, 0.14], [0, 1.75, 0.92, 0.22, 0.16], [0, 1.45, 0.95, 0.25, 0.14]], { finish: 0.05 });
      for (const sd of [-1, 1]) {
        s.stud(dark, sd * 0.42, 1.92, 0.68, 0.2, 0.15, 0.1);
        s.stud(stone, sd * 0.98, 1.8, 0.0, 0.14, 0.42, 0.22);
        s.stud(dark, sd * 0.1, 1.42, 1.02, 0.06, 0.04, 0.04);
        // yanak (üflerken şişer: görünümde 'jaw' ile)
        s.stud(stone2, sd * 0.6, 1.3, 0.55, 0.3, 0.25, 0.22);
      }
      // yosun saçlar
      for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; limb(s, moss, [[sin(a) * 0.7, 2.9, cos(a) * 0.5, 0.06], [sin(a) * 0.85, 2.6, cos(a) * 0.62, 0.05], [sin(a) * 0.9, 2.3, cos(a) * 0.62 + 0.05, 0.02]]); }
    }, (s) => { for (const sd of [-1, 1]) s.stud(glowC, sd * 0.42, 1.92, 0.75, 0.11, 0.08, 0.05); });
    R.part('jaw', [0, 1.05, 0.55], 'body', (s) => {
      limb(s, stone, [[-0.55, 0, 0, 0.18], [0, -0.05, 0.25, 0.2], [0.55, 0, 0, 0.18]], { finish: 0.05 });
      s.stud(dark, 0, 0.12, 0.32, 0.3, 0.09, 0.08);
      dots(s, 0xe8e0d0, 8, (u, t) => [(u - 0.5) * 1.0, -0.1 + t * 0.06, 0.25 + Math.cos((u - 0.5) * 2) * 0.05], 0.05, { seed: 631 });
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
