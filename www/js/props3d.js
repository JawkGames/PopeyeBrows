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
  ink: (s) => { s.stud(0x3b1f4a, 0, 0, 0, 0.26, 0.24, 0.24, { finish: 1 }); s.stud(0x5a2f6e, -0.12, 0.08, 0.1, 0.1, 0.1, 0.1, { finish: 1 }); },
  ink2: (s) => { s.stud(0x0f2a24, 0, 0, 0, 0.32, 0.3, 0.3, { finish: 1 }); s.stud(0x1f4a3e, 0.12, 0.1, 0.12, 0.12, 0.12, 0.12, { finish: 1 }); },
  bomb: (s) => { s.stud(0x1c1c22, 0, 0, 0, 0.28, 0.28, 0.28, { finish: 1 }); body(s, 0x55555e, 0.24, 0.08, 0.08, 0.08, [[0, 1], [1, 1]], { steps: 1, finish: 1 }); limb(s, 0xc9a26b, [[0, 0.3, 0, 0.02], [0.04, 0.42, 0, 0.015]]); },
  cannon: (s) => { s.stud(0x202026, 0, 0, 0, 0.42, 0.42, 0.42, { finish: 1 }); s.stud(0x4a4a52, -0.15, 0.18, 0.25, 0.08, 0.08, 0.05, { finish: 1 }); },
  ice: (s) => { for (let i = 0; i < 5; i++) s.stud(0xbfeaff, cos(i * 1.3) * 0.1, sin(i * 2.1) * 0.1, sin(i) * 0.08, 0.16, 0.13, 0.13, { n: 6, m: 4, finish: 1 }); },
  bone: (s) => { limb(s, 0xf1ead2, [[-0.3, 0, 0, 0.05], [0.3, 0, 0, 0.05]]); for (const x of [-0.32, 0.32]) for (const y of [-0.06, 0.06]) s.stud(0xf1ead2, x, y, 0, 0.07, 0.07, 0.07); },
  icicle: (s) => { body(s, 0xcff3ff, -0.6, 0.75, 0.2, 0.2, [[0, 0.02], [0.7, 0.8], [1, 1]], { steps: 5, finish: 1 }); },
};
export function projMesh(kind) {
  if (kind === 'orb' || kind === 'skull') {
    const g = new T.Group();
    const s = new Sculpt();
    if (kind === 'orb') {
      s.stud(0xfff5b0, 0, 0, 0, 0.2, 0.2, 0.2);
    } else {
      s.stud(0xb8ffcf, 0, 0, 0, 0.3, 0.28, 0.28);
      for (const sd of [-1, 1]) s.stud(0x0a2a14, sd * 0.11, 0.03, 0.22, 0.08, 0.09, 0.05);
      s.stud(0x0a2a14, 0, -0.12, 0.24, 0.05, 0.04, 0.03);
    }
    g.add(new T.Mesh(once('pg_' + kind, () => s.geo()), GLOW));
    const halo = new T.Mesh(once('halo', () => new T.SphereGeometry(1, 16, 12)), once('haloMat_' + kind, () => new T.MeshBasicMaterial({ color: kind === 'orb' ? 0xffe680 : 0x6aff9c, transparent: true, opacity: 0.28, depthWrite: false, blending: T.AdditiveBlending })));
    halo.scale.setScalar(kind === 'orb' ? 0.4 : 0.55);
    g.add(halo);
    return g;
  }
  const geo = once('pg_' + kind, () => geoOf(PROJ_BUILD[kind]));
  const g = new T.Group();
  const m = new T.Mesh(geo, kind === 'ice' || kind === 'icicle' ? GLASS : MAT);
  m.castShadow = true;
  g.add(m);
  if (kind === 'bomb' || kind === 'cannon') {
    const sp = new T.Mesh(once('halo', () => new T.SphereGeometry(1, 16, 12)), once('spark', () => new T.MeshBasicMaterial({ color: 0xffd24a, toneMapped: false })));
    sp.scale.setScalar(0.06);
    sp.position.set(0.04, kind === 'bomb' ? 0.44 : 0.4, 0);
    sp.name = 'spark';
    g.add(sp);
  }
  return g;
}

// ───────── Tehlike görselleri ─────────
export function tentacleMesh() {
  const s = new Sculpt();
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push([sin(t * 5) * 0.25, t * 14, 0, 0.75 * (1 - t * 0.85) + 0.02]);
  }
  limb(s, 0x2f9a7a, pts, { n: 16 });
  for (let i = 0; i < 9; i++) s.stud(0x9ff0c8, sin(i * 0.55 * 5 / 9 * 1.6) * 0.25, 1 + i * 1.3, 0.55 - i * 0.05, 0.14 - i * 0.01, 0.14 - i * 0.01, 0.06);
  const m = new T.Mesh(s.geo(), MAT);
  m.castShadow = true;
  return m;
}
export function warnMesh() {
  return new T.Mesh(once('warnGeo', () => new T.PlaneGeometry(1, 1)), new T.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.25, depthWrite: false, blending: T.AdditiveBlending }));
}
