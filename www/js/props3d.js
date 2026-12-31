// Köpük, top, atış, eşyalar, düşman mermileri ve tehlike görselleri
import * as T from '../lib/three.module.js';
import { Sculpt, MAT, GLOW, GLASS, K, body, limb, rbox, Merge, sin, cos, pi, tau } from './kit.js';

const cache = new Map();
const once = (k, f) => (cache.has(k) ? cache.get(k) : (cache.set(k, f()), cache.get(k)));
const geoOf = (fn) => { const s = new Sculpt(); fn(s); return s.geo(); };

// Köpük topu: büyük yumuşak küre + kabarcıklar (deniz köpüğü)
export const foamGeo = () => once('foam', () => geoOf((s) => {
  s.stud(0xf4fbff, 0, 0, 0, 1, 1, 1, { n: 30, m: 20 });
  const rnd = mul(11);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, y = 1 - (i + 0.5) / 13, rr = Math.sqrt(Math.max(0, 1 - y * y));
    const r = 0.16 + rnd() * 0.16, col = rnd() < 0.3 ? 0xd8f1ff : 0xffffff;
    s.stud(col, cos(a) * rr * 0.92, y * 0.92, sin(a) * rr * 0.92, r, r, r, { n: 12, m: 8 });
  }
}));
// Düşmanın üzerini kısmen saran köpük (alttan yukarı büyür)
export const foamCapGeo = () => once('foamCap', () => geoOf((s) => {
  const rnd = mul(5);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * tau + rnd(), r = 0.22 + rnd() * 0.12;
    s.stud(0xffffff, cos(a) * 0.38, 0.12 + rnd() * 0.25, sin(a) * 0.32, r, r * 0.9, r, { n: 12, m: 8 });
  }
  s.stud(0xf2fbff, 0, 0.2, 0, 0.45, 0.3, 0.4, { n: 20, m: 10 });
}));
function mul(seed) { let a = seed; return () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; }

// Atış: üç kabarcık (saydam) + parıltı
export function shotMesh() {
  const g = new T.Group();
  const geo = once('bub', () => new T.SphereGeometry(1, 16, 12));
  const mat = once('bubMat', () => new T.MeshStandardMaterial({ color: 0xe9fbff, transparent: true, opacity: 0.8, roughness: 0.1, emissive: 0x4fb6ff, emissiveIntensity: 0.25, depthWrite: false }));
  [[0, 0, 0, 1], [-0.7, 0.35, 0.1, 0.62], [-0.55, -0.4, -0.1, 0.5]].forEach(([x, y, z, r]) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x * 0.26, y * 0.26, z * 0.26);
    m.scale.setScalar(r * 0.26);
    g.add(m);
  });
  const hl = new T.Mesh(geo, GLOWW());
  hl.position.set(0.06, 0.08, 0.2);
  hl.scale.setScalar(0.06);
  g.add(hl);
  return g;
}
const GLOWW = () => once('glowW', () => new T.MeshBasicMaterial({ color: 0xffffff }));

// ───────── Eşyalar ─────────
const ITEM_BUILD = {
  balik: (s) => {
    body(s, 0xff8a3a, -0.32, 0.64, 0.17, 0.12, [[0, 0.03], [0.15, 0.7], [0.5, 1], [0.85, 0.6], [1, 0.05]], { steps: 8 });
    limb(s, 0xff6a2a, [[0, -0.32, 0, 0.03, 0.02], [0, -0.48, 0, 0.2, 0.02]]);
    s.stud(K.white, 0.07, 0.15, 0.08, 0.04, 0.04, 0.03);
    s.stud(K.ink, 0.08, 0.15, 0.1, 0.02, 0.02, 0.015);
    for (let i = 0; i < 3; i++) s.line(0xffd0a0, 0.012, [[-0.13, -0.1 + i * 0.12, 0.1], [0.13, -0.1 + i * 0.12, 0.1]]);
  },
  burger: (s) => {
    body(s, 0xd98a3a, -0.2, 0.14, 0.28, 0.28, [[0, 0.95], [1, 1]], { steps: 2 });
    body(s, 0x5a2c1a, -0.08, 0.1, 0.3, 0.3, [[0, 1], [1, 1]], { steps: 2 });
    body(s, 0xffc928, 0.01, 0.03, 0.31, 0.31, [[0, 1], [1, 1]], { steps: 1, shape: 0.6 });
    body(s, 0x58c23a, 0.03, 0.04, 0.33, 0.33, [[0, 1], [1, 0.9]], { steps: 1, warp: (p, a) => [p[0], p[1] + sin(a * 9) * 0.02, p[2], p[3]] });
    body(s, 0xe8a04a, 0.06, 0.24, 0.29, 0.29, [[0, 1], [0.5, 0.92], [1, 0.03]], { steps: 5 });
    for (let i = 0; i < 6; i++) s.stud(0xfff1c8, cos(i * 1.1) * 0.15, 0.24 + (i % 2) * 0.03, sin(i * 1.1) * 0.15 + 0.05, 0.02, 0.012, 0.012);
  },
  dondurma: (s) => {
    body(s, 0xd9a05a, -0.35, 0.4, 0.15, 0.15, [[0, 0.03], [1, 1]], { steps: 4 });
    s.stud(0xffb3cf, 0, 0.1, 0, 0.17, 0.15, 0.17);
    s.stud(0xfff3d6, 0, 0.28, 0, 0.14, 0.13, 0.14);
    s.stud(0xe0283a, 0.03, 0.43, 0.03, 0.05, 0.05, 0.05, { finish: 1 });
  },
  yildiz: (s) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * tau + pi / 2;
      limb(s, 0xff7a3a, [[0, 0, 0, 0.1, 0.06], [cos(a) * 0.32, sin(a) * 0.32, 0, 0.02, 0.02]]);
    }
    s.stud(0xff9a5a, 0, 0, 0, 0.12, 0.12, 0.07);
    for (const sd of [-1, 1]) s.stud(K.ink, sd * 0.04, 0.03, 0.07, 0.018, 0.022, 0.01);
  },
  inci: (s) => {
    body(s, 0xf2a6c4, -0.15, 0.12, 0.3, 0.26, [[0, 0.6], [0.5, 1], [1, 0.9]], { steps: 3, shape: 0.9 });
    body(s, 0xf7bcd4, -0.04, 0.28, 0.3, 0.26, [[0, 1], [0.6, 0.8], [1, 0.05]], { z: -0.12, steps: 5 });
    s.stud(0xffffff, 0, 0.04, 0.06, 0.12, 0.12, 0.12, { finish: 1 });
  },
  altin: (s) => {
    s.loft(K.gold, [[-0.04, 0.001, 0.001], [-0.04, 0.26, 0.26], [0.04, 0.26, 0.26], [0.04, 0.001, 0.001]], { n: 24, finish: 1 });
    s.oval(0xffdf6a, 0.02, 0, 0, 0.05, 0.17, 0.17, { finish: 1 });
  },
  ispanak: (s) => {
    body(s, 0x2a9a3a, -0.3, 0.6, 0.22, 0.22, [[0, 1], [1, 1]], { steps: 3, finish: 0.6 });
    body(s, 0xf4f6f8, -0.13, 0.26, 0.225, 0.225, [[0, 1], [1, 1]], { steps: 2 });
    s.stud(0x2fbf4a, 0, 0.0, 0.23, 0.09, 0.1, 0.03);
    s.line(0x1e6e2a, 0.012, [[0, -0.08, 0.25], [0, 0.08, 0.25]]);
    body(s, K.steel, 0.3, 0.04, 0.22, 0.22, [[0, 1], [1, 0.02]], { steps: 1, finish: 1 });
    body(s, K.steel, -0.34, 0.04, 0.22, 0.22, [[0, 0.02], [1, 1]], { steps: 1, finish: 1 });
  },
};

function bottle(color) {
  const g = new T.Group();
  const glass = new Sculpt();
  body(glass, 0xd9f6ff, -0.3, 0.62, 0.2, 0.2, [[0, 0.8], [0.1, 1], [0.5, 1], [0.7, 0.45], [1, 0.35]], { steps: 8 });
  const gm = new T.Mesh(glass.geo(), GLASS);
  const liq = new Sculpt();
  body(liq, color, -0.27, 0.36, 0.17, 0.17, [[0, 0.8], [0.1, 1], [0.85, 1], [1, 0.03]], { steps: 4 });
  const lm = new T.Mesh(liq.geo(), GLOW);
  const ck = new Sculpt();
  body(ck, 0xa77a4a, 0.28, 0.14, 0.075, 0.075, [[0, 1], [1, 1.1]], { steps: 2 });
  const cm = new T.Mesh(ck.geo(), MAT);
  g.add(lm, cm, gm);
  return g;
}
function chest() {
  const m = new Merge();
  m.add(rbox(0.62, 0.34, 0.4, 0.04), 0x8a4f2a, { p: [0, -0.1, 0], grain: 0.8 });
  m.add(new T.CylinderGeometry(0.2, 0.2, 0.62, 16, 1, false, 0, pi), 0x9a5a30, { p: [0, 0.07, 0], r: [0, 0, pi / 2], grain: 0.8 });
  for (const x of [-0.22, 0.22]) m.add(rbox(0.06, 0.6, 0.43, 0.02), K.gold, { p: [x, 0, 0], finish: 1 });
  m.add(rbox(0.12, 0.12, 0.06, 0.02), K.gold, { p: [0, 0.02, 0.21], finish: 1 });
  return m.mesh();
}
function letterToken(ch) {
  const g = new T.Group();
  const s = new Sculpt();
  s.loft(K.gold, [[-0.05, 0.001, 0.001], [-0.05, 0.3, 0.3], [0.05, 0.3, 0.3], [0.05, 0.001, 0.001]], { n: 28, finish: 1 });
  const m = new T.Mesh(s.geo(), MAT);
  m.rotation.x = pi / 2;
  g.add(m);
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#c62828';
    x.beginPath(); x.arc(64, 64, 60, 0, tau); x.fill();
    x.fillStyle = '#fff';
    x.font = 'bold 92px Fredoka, Arial, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ch, 64, 70);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const f = new T.Mesh(new T.CircleGeometry(0.24, 28), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    f.position.z = 0.056;
    g.add(f);
  }
  return g;
}

// Eşya modeli: her biri ayrı grup, paylaşılan geometri
export function itemMesh(k, letter) {
  if (k === 'harf') return letterToken(letter);
  if (k === 'kirmizi') return bottle(0xff3040);
  if (k === 'mavi') return bottle(0x3a7aff);
  if (k === 'sari') return bottle(0xffd23a);
  if (k === 'sandik') return chest();
  const geo = once('item_' + k, () => geoOf(ITEM_BUILD[k]));
  const m = new T.Mesh(geo, MAT);
  m.castShadow = true;
  const g = new T.Group();
  g.add(m);
  if (k === 'balik') m.rotation.z = pi / 2;
  return g;
}

// ───────── Düşman mermileri ─────────
const PROJ_BUILD = {
  star: (s) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * tau + pi / 2; limb(s, 0xff8a3a, [[0, 0, 0, 0.09, 0.04], [cos(a) * 0.24, sin(a) * 0.24, 0, 0.02, 0.015]]); } s.stud(0xffc07a, 0, 0, 0.02, 0.08, 0.08, 0.05); for (let i = 0; i < 10; i++) { const a = (i / 10) * tau; s.stud(0xfff0d0, cos(a) * 0.12, sin(a) * 0.12, 0.04, 0.015, 0.015, 0.01); } },
  ice: (s) => { for (let i = 0; i < 5; i++) s.stud(0xbfeaff, cos(i * 1.3) * 0.1, sin(i * 2.1) * 0.1, sin(i) * 0.08, 0.16, 0.13, 0.13, { n: 6, m: 4, finish: 1 }); },
  bone: (s) => { limb(s, 0xf1ead2, [[-0.3, 0, 0, 0.05], [0.3, 0, 0, 0.05]]); for (const x of [-0.32, 0.32]) for (const y of [-0.06, 0.06]) s.stud(0xf1ead2, x, y, 0, 0.07, 0.07, 0.07); },
  egg: (s) => { body(s, 0xfff4e0, -0.3, 0.62, 0.24, 0.24, [[0, 0.03], [0.15, 0.75], [0.45, 1], [0.8, 0.8], [1, 0.03]], { steps: 8 }); for (let i = 0; i < 8; i++) s.stud(0x9aa6c8, cos(i * 2.3) * 0.2, -0.15 + (i % 4) * 0.1, sin(i * 2.3) * 0.2, 0.04, 0.04, 0.02); },
  pbomb: (s) => { s.stud(0x3c3f4c, 0, 0, 0, 0.32, 0.31, 0.31, { finish: 0.7 }); for (let i = 0; i < 12; i++) { const a = i * 2.39996, y = 1 - (i + 0.5) / 6, rr = Math.sqrt(Math.max(0, 1 - y * y)); s.stud(0x5a5e6e, cos(a) * rr * 0.3, y * 0.3, sin(a) * rr * 0.3, 0.05, 0.05, 0.05, { finish: 0.8 }); } limb(s, 0xc9a26b, [[0, 0.3, 0, 0.02], [0.04, 0.4, 0, 0.015]]); },
  urchin: (s) => { s.stud(0x4a2a5a, 0, 0, 0, 0.22, 0.22, 0.22); for (let i = 0; i < 26; i++) { const a = i * 2.39996, y = 1 - (i + 0.5) / 13, rr = Math.sqrt(Math.max(0, 1 - y * y)); limb(s, 0x2a1a3a, [[cos(a) * rr * 0.2, y * 0.2, sin(a) * rr * 0.2, 0.035], [cos(a) * rr * 0.42, y * 0.42, sin(a) * rr * 0.42, 0.004]], { n: 6, steps: 3 }); } },
};
const GLOW_PROJ = {
  fire: [0xff6a1a, 0xffd04a, 0.3], pearl: [0xfff6fb, 0xffc0e8, 0.26], orb: [0xfff5b0, 0xffe680, 0.2],
};
const glowMat = (c) => once('gm' + c, () => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending }));
const sphere = () => once('halo', () => new T.SphereGeometry(1, 16, 12));
export function projMesh(kind, carry) {
  const g = new T.Group();
  if (GLOW_PROJ[kind]) {
    const [core, halo, r] = GLOW_PROJ[kind];
    const m = new T.Mesh(sphere(), once('gc' + core, () => new T.MeshBasicMaterial({ color: core, toneMapped: false })));
    m.scale.setScalar(r * 0.7);
    const h = new T.Mesh(sphere(), glowMat(halo));
    h.scale.setScalar(r * 1.5);
    g.add(m, h);
    return g;
  }
  if (kind === 'bubble') {
    // Taş Devlerin kabarcığı: saydam küre, içinde taşıdığı şey görünür
    const b = new T.Mesh(sphere(), once('bubbleMat', () => new T.MeshStandardMaterial({ color: 0xd9f6ff, transparent: true, opacity: 0.35, roughness: 0.05, emissive: 0x4fb6ff, emissiveIntensity: 0.2, depthWrite: false })));
    b.scale.setScalar(0.6);
    g.add(b);
    const inner = carry === 'urchin' ? projMesh('urchin') : carry === 'j' ? null : carry ? itemMesh(carry) : null;
    if (inner) { inner.scale.setScalar(carry === 'urchin' ? 0.9 : 0.75); g.add(inner); }
    if (carry === 'j') { const m = new T.Mesh(sphere(), once('jcol', () => new T.MeshStandardMaterial({ color: 0x2f9a8a, roughness: 0.6 }))); m.scale.setScalar(0.25); g.add(m); }
    return g;
  }
  const geo = once('pg_' + kind, () => geoOf(PROJ_BUILD[kind]));
  const m = new T.Mesh(geo, kind === 'ice' ? GLASS : MAT);
  m.castShadow = true;
  g.add(m);
  if (kind === 'pbomb') {
    const sp = new T.Mesh(sphere(), once('spark', () => new T.MeshBasicMaterial({ color: 0xffd24a, toneMapped: false })));
    sp.scale.setScalar(0.06);
    sp.position.set(0.04, 0.42, 0);
    sp.name = 'spark';
    g.add(sp);
  }
  return g;
}

// ───────── Tehlike görselleri ─────────
// Lav birikintisi: platform üstünde parlayan ince tabaka (genişlik ölçekle)
export function lavaMesh() {
  const g = new T.Group();
  const s = new Sculpt();
  s.loft(0xff6a1a, [[0, 0.001, 0.001], [0.02, 0.5, 0.42], [0.1, 0.48, 0.4], [0.14, 0.001, 0.001]], { n: 20 });
  for (let i = 0; i < 6; i++) s.stud(0xffd04a, (i / 5 - 0.5) * 0.7, 0.12, sin(i * 2.7) * 0.2, 0.07, 0.04, 0.06);
  g.add(new T.Mesh(once('lavaGeo', () => s.geo()), GLOW));
  return g;
}
// Hayalet alevi: yerden yükselen soğuk mavi-yeşil alev sütunu (y ölçeğiyle yanar/söner)
export function flameMesh() {
  const g = new T.Group();
  const geo = once('flameGeo', () => geoOf((s) => {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * tau; limb(s, i % 2 ? 0x7affd0 : 0x3a9aff, [[cos(a) * 0.18, 0, sin(a) * 0.18, 0.16], [cos(a + 0.6) * 0.12, 0.6, sin(a + 0.6) * 0.12, 0.1], [cos(a + 1.2) * 0.05, 1.3 - (i % 3) * 0.12, sin(a + 1.2) * 0.05, 0.005]], { n: 8 }); }
    s.stud(0xd8fff0, 0, 0.3, 0, 0.14, 0.3, 0.14);
  }));
  g.add(new T.Mesh(geo, GLOW));
  return g;
}
// Taş Devlerin dikenli tavanı: batık gemi omurgası, altında sivri demirler
export function ceilingMesh() {
  const m = new Merge();
  m.add(rbox(16.6, 0.5, 1.6, 0.08), 0x4a3a2e, { p: [0, 0.35, 0], grain: 0.9 });
  m.add(rbox(16.6, 0.12, 1.66, 0.03), 0x2a2220, { p: [0, 0.1, 0] });
  for (let i = 0; i < 9; i++) m.add(rbox(0.14, 0.55, 1.68, 0.03), 0x2e2420, { p: [-8 + i * 2, 0.36, 0] });
  const cone = new T.ConeGeometry(0.16, 0.6, 8);
  for (let i = 0; i < 33; i++) m.add(cone, 0x8a8f9a, { p: [-8 + i * 0.5, -0.2, 0.3 * ((i % 2) * 2 - 1) * 0.5], r: [pi, 0, 0], finish: 1 });
  const g = new T.Group();
  g.add(m.mesh());
  return g;
}
