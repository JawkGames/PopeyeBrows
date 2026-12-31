// Beş dünya: Liman, Mercan resifi, Korsan adası, Buzul limanı, Hayalet gemi.
// Her dünya: gökyüzü, arka plan sahnesi, yan duvarlar, zemin, platform stili, ışık ve sis.
import * as T from '../lib/three.module.js';
import { Sculpt, MAT, GLOW, GLASS, K, body, limb, rbox, Merge, sin, cos, pi, tau } from './kit.js';

const COLS = 16;
const rand = (seed) => { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };

// Dikey renk geçişli gök kubbesi
function sky(top, mid, bot) {
  const g = new T.SphereGeometry(220, 32, 16);
  const c = new Float32Array(g.attributes.position.count * 3), ct = new T.Color(top), cm = new T.Color(mid), cb = new T.Color(bot), tmp = new T.Color();
  for (let i = 0; i < g.attributes.position.count; i++) {
    const y = g.attributes.position.getY(i) / 220;
    if (y > 0.05) tmp.copy(cm).lerp(ct, Math.min(1, (y - 0.05) / 0.5));
    else tmp.copy(cm).lerp(cb, Math.min(1, (0.05 - y) / 0.25));
    c.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10;
  m.position.set(8, 0, 0);
  return m;
}

// Dalgalı deniz: CPU ile hafif dalga (düşük segment)
function sea(color, y, { z0 = -1.5, depth = 120, width = 260, amp = 0.18, opacity = 1 } = {}) {
  const g = new T.PlaneGeometry(width, depth, 70, 26);
  g.rotateX(-pi / 2);
  g.translate(8, y, z0 - depth / 2);
  const base = g.attributes.position.array.slice();
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.15, transparent: opacity < 1, opacity, flatShading: true });
  const m = new T.Mesh(g, mat);
  m.receiveShadow = true;
  m.userData.update = (t) => {
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = base[i], z = base[i + 2];
      p[i + 1] = base[i + 1] + (sin(x * 0.35 + t * 1.3) + sin(z * 0.5 + t * 0.9) * 0.7 + sin((x + z) * 0.8 + t * 2.1) * 0.3) * amp;
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  };
  return m;
}

function cloud(m, x, y, z, s, col = 0xffffff) {
  const r = rand(Math.floor(x * 13 + z * 7));
  for (let i = 0; i < 6; i++) {
    const g = new T.SphereGeometry(1, 12, 8);
    m.add(g, col, { p: [x + (i - 2.5) * s * 0.55, y + r() * s * 0.4, z + r() * s * 0.3], s: [s * (0.6 + r() * 0.5), s * (0.45 + r() * 0.3), s * 0.5], grain: 0 });
  }
}

function sculptMesh(fn, mat = MAT, shadow = true) {
  const s = new Sculpt();
  fn(s);
  const m = new T.Mesh(s.geo(), mat);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

// ───────── Ortak sahne parçaları ─────────
function boat(m, x, y, z, s, hull = 0x8a4b2a, sail = 0xfff8ea, stripe = 0xd83a32) {
  m.add(rbox(3 * s, 0.7 * s, 1 * s, 0.25 * s), hull, { p: [x, y, z], grain: 0.8 });
  m.add(rbox(3.1 * s, 0.12 * s, 1.05 * s, 0.05 * s), stripe, { p: [x, y + 0.28 * s, z] });
  m.add(new T.CylinderGeometry(0.06 * s, 0.07 * s, 3.4 * s, 8), 0x5a3a22, { p: [x, y + 1.9 * s, z] });
  m.add(new T.ConeGeometry(1.2 * s, 2.6 * s, 3, 1), sail, { p: [x + 0.55 * s, y + 2.1 * s, z], r: [0, pi / 2, 0], s: [0.06, 1, 1], grain: 0.7 });
}
function house(m, x, y, z, w, h, col, roof) {
  m.add(rbox(w, h, 2, 0.05), col, { p: [x, y + h / 2, z] });
  m.add(new T.ConeGeometry(w * 0.78, 1.2, 4, 1), roof, { p: [x, y + h + 0.6, z], r: [0, pi / 4, 0], s: [1, 1, 0.7] });
  for (let i = 0; i < Math.floor(w / 1.2); i++) m.add(rbox(0.4, 0.5, 0.05, 0.03), 0x2a3a5a, { p: [x - w / 2 + 0.7 + i * 1.2, y + h * 0.6, z + 1.01], finish: 1 });
}
function palm(m, x, y, z, h, lean = 0.3) {
  const pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([x + sin(t * 1.4) * lean * h * 0.4, y + t * h, z, 0.28 - t * 0.12]); }
  const s = new Sculpt();
  limb(s, 0x8a6a42, pts, { n: 10 });
  for (let i = 0; i < 8; i++) s.oval(0x6a4e30, 0.03, pts[i][0], pts[i][1], z, 0.26 - i * 0.012, 0.03);
  const top = pts[8];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * tau;
    limb(s, i % 2 ? 0x3c9a3a : 0x2f8530, [[top[0], top[1], top[2], 0.2, 0.04], [top[0] + cos(a) * 1.6, top[1] + 0.4, top[2] + sin(a) * 1.1, 0.35, 0.03], [top[0] + cos(a) * 2.8, top[1] - 0.8, top[2] + sin(a) * 1.8, 0.02, 0.01]], { n: 8 });
  }
  for (let i = 0; i < 3; i++) s.stud(0x6a4a2a, top[0] + cos(i * 2) * 0.25, top[1] - 0.2, top[2] + sin(i * 2) * 0.25 + 0.1, 0.16, 0.16, 0.16);
  return s.geo();
}

// ───────── Platform stilleri ─────────
// Her karo için çağrılır: (m: Merge, x: karo sol kenarı, y: karo üstü, end: -1 sol uç/1 sağ uç/0, tur: 1 normal 2 buz, r: rastgele)
const PLAT = {
  liman(m, x, y, end, tur, r) {
    for (let i = 0; i < 3; i++) {
      const sh = 0.85 + r() * 0.25;
      m.add(rbox(0.31, 0.16, 1.7, 0.035), 0x9a6238, { p: [x + 0.17 + i * 0.33, y - 0.08, 0], grain: 0.9, shade: () => sh });
    }
    m.add(rbox(1.0, 0.24, 0.22, 0.04), 0x5e3a22, { p: [x + 0.5, y - 0.27, 0.68], grain: 0.9 });
    m.add(rbox(1.0, 0.24, 0.22, 0.04), 0x5e3a22, { p: [x + 0.5, y - 0.27, -0.68], grain: 0.9 });
    for (const z of [0.79]) m.add(new T.SphereGeometry(0.035, 8, 6), K.steel, { p: [x + 0.25, y - 0.27, z], finish: 1 }).add(new T.SphereGeometry(0.035, 8, 6), K.steel, { p: [x + 0.75, y - 0.27, z], finish: 1 });
    if (end) {
      m.add(new T.CylinderGeometry(0.16, 0.17, 0.7, 12), 0x6e4628, { p: [x + (end < 0 ? 0.12 : 0.88), y - 0.2, 0.7], grain: 0.9 });
      m.add(new T.TorusGeometry(0.17, 0.045, 6, 14), 0xc9a26b, { p: [x + (end < 0 ? 0.12 : 0.88), y - 0.15, 0.7], r: [pi / 2, 0, 0] });
    }
  },
  resif(m, x, y, end, tur, r) {
    const cols = [0xd77a8a, 0xe98a6a, 0xb76ab0, 0x6ab7a8];
    const col = cols[Math.floor(r() * cols.length)];
    m.add(rbox(1.04, 0.5, 1.6, 0.2), 0x8a7a8e, { p: [x + 0.5, y - 0.25, 0], grain: 0.9, shade: (px, py) => 0.75 + py * 0.6 });
    for (let i = 0; i < 3; i++) m.add(new T.SphereGeometry(0.12 + r() * 0.1, 10, 8), col, { p: [x + 0.15 + r() * 0.7, y + 0.02, 0.45 + r() * 0.35], grain: 0.3 });
    if (r() < 0.45) {
      const bx = x + 0.2 + r() * 0.6;
      for (let i = 0; i < 4; i++) m.add(new T.CylinderGeometry(0.02, 0.05, 0.35 + r() * 0.2, 6), 0xff7a9a, { p: [bx + (r() - 0.5) * 0.2, y + 0.15, -0.4 + (r() - 0.5) * 0.3], r: [(r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8] });
    }
  },
  ada(m, x, y, end, tur, r) {
    for (let i = 0; i < 3; i++) {
      const z = -0.55 + i * 0.55;
      m.add(new T.CylinderGeometry(0.17, 0.17, 1.02, 10), i % 2 ? 0xc9a85a : 0xd8b866, { p: [x + 0.5, y - 0.17, z], r: [0, 0, pi / 2], grain: 0.6 });
      m.add(new T.TorusGeometry(0.175, 0.02, 4, 12), 0x8a6a3a, { p: [x + 0.25, y - 0.17, z], r: [0, pi / 2, 0] });
      m.add(new T.TorusGeometry(0.175, 0.02, 4, 12), 0x8a6a3a, { p: [x + 0.75, y - 0.17, z], r: [0, pi / 2, 0] });
    }
    m.add(rbox(1.0, 0.1, 0.12, 0.03), 0x8a5a2a, { p: [x + 0.5, y - 0.38, 0.82] });
    if (end && r() < 0.8) {
      const s = new Sculpt();
      for (let i = 0; i < 3; i++) limb(s, 0x3fa83a, [[x + 0.5, y - 0.05, 0.5, 0.08, 0.02], [x + 0.5 + end * (0.4 + i * 0.12), y + 0.2 - i * 0.15, 0.55 - i * 0.3, 0.14, 0.015], [x + 0.5 + end * (0.8 + i * 0.1), y - 0.25, 0.6 - i * 0.4, 0.01, 0.005]], { n: 6 });
      m.list.push(...splitSculpt(s));
    }
  },
  buzul(m, x, y, end, tur, r) {
    const ice = tur === 2 ? 0x9fdcff : 0xbfe7ff;
    m.add(rbox(1.04, 0.48, 1.65, 0.12), ice, { p: [x + 0.5, y - 0.26, 0], finish: tur === 2 ? 1 : 0.5, grain: 0.15, shade: (px, py) => 0.85 + py * 0.4 });
    if (tur !== 2) m.add(rbox(1.06, 0.14, 1.68, 0.07), 0xffffff, { p: [x + 0.5, y - 0.04, 0], grain: 0.4, shade: () => 0.95 + r() * 0.05 });
    for (let i = 0; i < 2; i++) if (r() < 0.6) m.add(new T.ConeGeometry(0.06 + r() * 0.05, 0.3 + r() * 0.35, 6), 0xdff6ff, { p: [x + 0.2 + i * 0.55 + r() * 0.2, y - 0.62, 0.65], r: [pi, 0, 0], finish: 1 });
  },
  hayalet(m, x, y, end, tur, r) {
    for (let i = 0; i < 3; i++) {
      const sh = 0.7 + r() * 0.3;
      m.add(rbox(0.31, 0.16, 1.7, 0.035), 0x4a3f52, { p: [x + 0.17 + i * 0.33, y - 0.08 - (r() < 0.2 ? 0.03 : 0), (r() - 0.5) * 0.06], r: [0, 0, (r() - 0.5) * 0.05], grain: 0.9, shade: () => sh });
    }
    m.add(rbox(1.0, 0.22, 0.2, 0.04), 0x2e2636, { p: [x + 0.5, y - 0.27, 0.7], grain: 0.9 });
    if (r() < 0.5) m.add(new T.SphereGeometry(0.09, 8, 6), 0x6aff9a, { p: [x + r(), y - 0.02, 0.6], s: [1.5, 0.4, 1] });
    if (end) for (let i = 0; i < 4; i++) m.add(new T.TorusGeometry(0.06, 0.018, 5, 10), 0x7a7f8a, { p: [x + (end < 0 ? 0.1 : 0.9), y - 0.4 - i * 0.1, 0.75], r: [0, i % 2 ? pi / 2 : 0, 0], finish: 1 });
  },
};
function splitSculpt(s) {
  const g = s.geo();
  return [g];
}

// ───────── Dünyalar ─────────
function liman(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x4fa8f0, 0xbfe6ff, 0x9fd6f2));
  const sun = new T.Mesh(new T.SphereGeometry(6, 24, 16), new T.MeshBasicMaterial({ color: 0xfff6c8, fog: false }));
  sun.position.set(40, 60, -150);
  root.add(sun);
  const s = sea(0x2a86c8, -0.4);
  root.add(s); upd.push(s.userData.update);
  const m = new Merge();
  for (let i = 0; i < 9; i++) cloud(m, -50 + i * 16 + R() * 6, 28 + R() * 14, -90 - R() * 40, 4 + R() * 3);
  // uzak kasaba
  const cols = [0xf2d08a, 0xe88a6a, 0x8ac6e8, 0xf4f0e8, 0xa8d88a];
  for (let i = 0; i < 12; i++) house(m, -40 + i * 7 + R() * 2, -0.4, -60 - R() * 6, 3 + R() * 2.5, 3 + R() * 4, cols[i % 5], i % 2 ? 0xb8462e : 0x4a5a7a);
  m.add(rbox(100, 1, 10, 0.2), 0x8a8a8a, { p: [8, -0.6, -62] });
  // deniz feneri
  const lx = -12, lz = -24;
  m.add(new T.SphereGeometry(3, 12, 8), 0x7a7a82, { p: [lx, -1, lz], s: [1.4, 0.8, 1.2] });
  for (let i = 0; i < 6; i++) m.add(new T.CylinderGeometry(1.1 - i * 0.08, 1.18 - i * 0.08, 1.6, 20), i % 2 ? 0xf4f4f4 : 0xd83a32, { p: [lx, 1.2 + i * 1.6, lz] });
  m.add(new T.CylinderGeometry(0.9, 0.9, 1.2, 16), 0x2a3a5a, { p: [lx, 11.2, lz], finish: 1 });
  m.add(new T.ConeGeometry(1.1, 1.2, 16), 0xd83a32, { p: [lx, 12.4, lz] });
  // iskele kazıkları ve sandıklar (kenarda)
  for (let i = 0; i < 10; i++) m.add(new T.CylinderGeometry(0.25, 0.28, 4, 10), 0x6e4628, { p: [-20 + i * 5, -1, -6], grain: 0.9 });
  for (const [x, z, h] of [[-3, -1.6, 1], [-4.2, -1.2, 2], [-2.4, 0.6, 1], [18.6, -1.4, 2], [19.8, 0.4, 1], [17.8, 0.9, 1]]) {
    for (let k = 0; k < h; k++) m.add(rbox(1, 1, 1, 0.06), k % 2 ? 0xb07a48 : 0xa86e3e, { p: [x, 1.5 + k, z], grain: 0.9 });
  }
  for (const [x, z] of [[-1.8, 1.1], [17.9, -0.4]]) m.add(new T.CylinderGeometry(0.45, 0.45, 1.1, 14), 0x8a5432, { p: [x, 1.55, z], grain: 0.9 });
  root.add(m.mesh(MAT, false));
  // sallanan tekneler
  for (let i = 0; i < 4; i++) {
    const bm = new Merge();
    boat(bm, 0, 0, 0, 1 + R() * 0.6, [0x8a4b2a, 0x2a5a9a, 0xe8e0d0, 0x3a7a4a][i], 0xfff8ea, [0xd83a32, 0xf4f4f4, 0x2a5a9a, 0xffc23a][i]);
    const b = bm.mesh(MAT, false);
    const bx = [-22, 30, -32, 38][i], bz = [-18, -22, -40, -34][i];
    b.position.set(bx, 0, bz);
    b.rotation.y = R() * 0.6 - 0.3;
    root.add(b);
    const ph = R() * 6;
    upd.push((t) => { b.position.y = sin(t * 1.1 + ph) * 0.2; b.rotation.z = sin(t * 0.9 + ph) * 0.05; });
  }
  return { root, upd, fog: [0xbfe6ff, 40, 160], hemi: [0xdff2ff, 0x8a6a4a, 1.0], sun: [0xfff2dc, 2.4, [-6, 14, 9]], amb: 0.25 };
}

function resif(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x0a2f55, 0x1f7fa6, 0x0d3d5a));
  const m = new Merge();
  m.add(new T.PlaneGeometry(260, 140, 40, 20).rotateX(-pi / 2), 0xd8c08a, { p: [8, -0.05, -70], grain: 0.5, shade: (x, y, z) => 0.85 + sin(x * 0.7) * 0.05 + cos(z * 0.9) * 0.05 });
  const cc = [0xe0607a, 0xff8a5a, 0xb06ad0, 0x5ad0b0, 0xffc04a];
  for (let i = 0; i < 40; i++) {
    const x = -40 + R() * 96, z = -6 - R() * 50, col = cc[i % 5];
    if (i % 3 === 0) for (let j = 0; j < 6; j++) m.add(new T.CylinderGeometry(0.05, 0.14, 1.2 + R() * 1.4, 6), col, { p: [x + (R() - 0.5), 0.6, z + (R() - 0.5)], r: [(R() - 0.5) * 0.9, 0, (R() - 0.5) * 0.9] });
    else m.add(new T.SphereGeometry(0.6 + R() * 1.4, 12, 8), col, { p: [x, 0, z], s: [1, 0.6 + R() * 0.5, 1], grain: 0.8 });
  }
  // batık gemi gövdesi
  m.add(rbox(22, 6, 7, 1.5), 0x4a3a32, { p: [-14, 1.5, -38], r: [0, 0.3, 0.25], grain: 0.9 });
  m.add(new T.CylinderGeometry(0.35, 0.4, 16, 8), 0x3a2a22, { p: [-10, 6, -36], r: [0, 0, -0.6] });
  for (const [x, z] of [[-2.6, -1.2], [-3.4, 0.5], [18.4, -0.8], [19.2, 1], [-4.6, -2.5], [20.5, -2.4]]) m.add(new T.SphereGeometry(0.8 + R() * 0.5, 12, 8), 0x8a7a8e, { p: [x, 1.2, z], s: [1, 0.8 + R() * 0.6, 1], grain: 0.9 });
  root.add(m.mesh(MAT, false));
  // ışık hüzmeleri
  const rayMat = new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
  for (let i = 0; i < 7; i++) {
    const ray = new T.Mesh(new T.PlaneGeometry(2 + R() * 2, 40), rayMat);
    ray.position.set(-12 + i * 6 + R() * 3, 14, -10 - R() * 14);
    ray.rotation.z = 0.35;
    root.add(ray);
    const ph = R() * 6;
    upd.push((t) => { ray.material.opacity = 0.05 + 0.03 * sin(t * 0.7 + ph); ray.rotation.z = 0.35 + sin(t * 0.3 + ph) * 0.05; });
  }
  // yosunlar (sallanan)
  for (let i = 0; i < 16; i++) {
    const s = new Sculpt();
    const h = 3 + R() * 5;
    const pts = [];
    for (let j = 0; j <= 6; j++) pts.push([sin(j) * 0.2, j * h / 6, 0, 0.09 * (1 - j / 7) + 0.01, 0.02]);
    limb(s, i % 2 ? 0x2f9a4a : 0x4fb85a, pts, { n: 6 });
    const w = new T.Mesh(s.geo(), MAT);
    w.position.set(i < 8 ? -1.5 - R() * 10 : 17.5 + R() * 10, 0.5, -1 - R() * 12);
    root.add(w);
    const ph = R() * 6;
    upd.push((t) => { w.rotation.z = sin(t * 1.2 + ph) * 0.12; w.rotation.x = sin(t * 0.8 + ph) * 0.08; });
  }
  // balık sürüsü
  const fishGeo = (() => { const s = new Sculpt(); body(s, 0xffd23a, -0.3, 0.6, 0.12, 0.06, [[0, 0.03], [0.4, 1], [1, 0.03]], { steps: 5 }); limb(s, 0x2a7ad0, [[0, -0.3, 0, 0.02, 0.01], [0, -0.45, 0, 0.14, 0.01]]); return s.geo(); })();
  const school = new T.Group();
  for (let i = 0; i < 18; i++) { const f = new T.Mesh(fishGeo, MAT); f.rotation.z = pi / 2; f.position.set(R() * 6, R() * 3, R() * 3); school.add(f); }
  root.add(school);
  upd.push((t) => { school.position.set(-30 + ((t * 3) % 80), 9 + sin(t * 0.5) * 1.5, -14); });
  return { root, upd, fog: [0x1f6f8f, 18, 90], hemi: [0x8fe0ff, 0x204a5a, 0.95], sun: [0xbff0ff, 1.8, [-4, 16, 8]], amb: 0.3, bubbles: true };
}

function ada(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x6a4aa0, 0xff9a6a, 0xffc98a));
  const sun = new T.Mesh(new T.SphereGeometry(9, 24, 16), new T.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
  sun.position.set(-30, 14, -160);
  root.add(sun);
  const s = sea(0x2a6aa0, -0.4);
  root.add(s); upd.push(s.userData.update);
  const m = new Merge();
  for (let i = 0; i < 7; i++) cloud(m, -50 + i * 20 + R() * 6, 22 + R() * 10, -100 - R() * 30, 4 + R() * 3, 0xffc0a8);
  // kum tepeleri ve kayalık
  m.add(new T.SphereGeometry(14, 24, 12), 0xf0d08a, { p: [-20, -10, -30], s: [1.4, 0.9, 1] });
  m.add(new T.SphereGeometry(12, 24, 12), 0xe8c47a, { p: [36, -8, -34], s: [1.5, 0.9, 1] });
  m.add(new T.SphereGeometry(5, 16, 10), 0x8a8078, { p: [44, 2, -40], s: [1, 1.3, 1] });
  for (const [x, z] of [[-3.2, -1.5], [-5, 0.5], [19.5, -1.4], [21, 0.8]]) m.add(new T.SphereGeometry(1.5, 12, 8), 0xf0d08a, { p: [x, 0.6, z], s: [1.2, 0.6, 1] });
  // hazine sandığı (kenarda)
  m.add(rbox(1.4, 0.8, 0.9, 0.08), 0x8a4f2a, { p: [18.6, 1.4, 1.1], r: [0, -0.3, 0], grain: 0.8 });
  m.add(rbox(1.45, 0.1, 0.95, 0.03), K.gold, { p: [18.6, 1.6, 1.1], r: [0, -0.3, 0], finish: 1 });
  root.add(m.mesh(MAT, false));
  for (const [x, z, h, l] of [[-3, -2, 7, 0.4], [-7, -6, 9, -0.3], [19, -2.5, 8, -0.4], [24, -7, 10, 0.3], [-14, -12, 10, 0.2], [30, -14, 9, -0.2]]) {
    const p = new T.Mesh(palm(new Merge(), x, 1, z, h, l), MAT);
    p.castShadow = true;
    root.add(p);
  }
  // korsan gemisi (uzakta sallanır)
  const ship = new T.Group();
  const sm = new Merge();
  sm.add(rbox(18, 4, 5, 1.2), 0x4a2c1c, { grain: 0.9 });
  sm.add(rbox(18.2, 0.5, 5.1, 0.2), 0xc9a24a, { p: [0, 1.6, 0], finish: 1 });
  sm.add(rbox(5, 2.4, 4.6, 0.4), 0x5a3422, { p: [-7, 2.6, 0], grain: 0.9 });
  for (const [x, h] of [[-3, 14], [4, 16]]) {
    sm.add(new T.CylinderGeometry(0.25, 0.3, h, 10), 0x5a3a22, { p: [x, h / 2, 0] });
    for (const [y, w] of [[h * 0.45, 6], [h * 0.8, 4.5]]) sm.add(rbox(w, h * 0.3, 0.2, 0.1), 0x2a2228, { p: [x, y, 0.3], grain: 0.7 });
  }
  ship.add(sm.mesh(MAT, false));
  ship.position.set(26, 0, -45);
  ship.rotation.y = -0.4;
  root.add(ship);
  upd.push((t) => { ship.position.y = sin(t * 0.8) * 0.4; ship.rotation.z = sin(t * 0.6) * 0.03; });
  return { root, upd, fog: [0xffb888, 40, 170], hemi: [0xffd6b0, 0x6a4a3a, 1.0], sun: [0xffc890, 2.3, [-10, 12, 8]], amb: 0.3 };
}

function buzul(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x7fb0e0, 0xe4f2ff, 0xcfe6ff));
  const s = sea(0x3a6a90, -0.4, { amp: 0.08 });
  root.add(s); upd.push(s.userData.update);
  const m = new Merge();
  for (let i = 0; i < 9; i++) {
    const x = -60 + i * 16 + R() * 8, h = 18 + R() * 22, z = -90 - R() * 30;
    m.add(new T.ConeGeometry(10 + R() * 8, h, 7), 0xdfe9f6, { p: [x, h / 2 - 2, z], r: [0, R() * 3, 0], shade: (px, py) => 0.75 + py / h * 0.5 });
    m.add(new T.ConeGeometry(5, h * 0.35, 7), 0xffffff, { p: [x, h - 2 - h * 0.17, z], r: [0, R() * 3, 0] });
  }
  for (let i = 0; i < 8; i++) m.add(new T.IcosahedronGeometry(2 + R() * 3, 1), 0xeaf6ff, { p: [-40 + i * 12 + R() * 6, 0, -20 - R() * 30], s: [1.4, 0.7 + R() * 0.6, 1], finish: 0.4 });
  // buza sıkışmış gemi
  m.add(rbox(14, 3.4, 4, 1), 0x3a4a5a, { p: [30, 1, -30], r: [0, -0.5, 0.15], grain: 0.9 });
  m.add(new T.CylinderGeometry(0.2, 0.25, 11, 8), 0x4a3a2a, { p: [30, 7, -30], r: [0, 0, 0.15] });
  m.add(new T.PlaneGeometry(260, 120).rotateX(-pi / 2), 0xf4f9ff, { p: [8, -0.3, -110] });
  for (const [x, z, h] of [[-3, -1.5, 2.5], [-4.6, 0.5, 1.6], [19, -1.2, 2.2], [20.6, 0.8, 1.4]]) m.add(new T.IcosahedronGeometry(1, 1), 0xeaf6ff, { p: [x, 1 + h / 2, z], s: [1.2, h, 1.1], finish: 0.5 });
  root.add(m.mesh(MAT, false));
  // kuzey ışıkları
  const aur = new T.Mesh(new T.PlaneGeometry(160, 26, 40, 1), new T.MeshBasicMaterial({ color: 0x6affc8, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide }));
  aur.position.set(8, 48, -140);
  const ab = aur.geometry.attributes.position.array.slice();
  root.add(aur);
  upd.push((t) => { const p = aur.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 1] = ab[i + 1] + sin(ab[i] * 0.06 + t * 0.4) * 6; aur.geometry.attributes.position.needsUpdate = true; });
  return { root, upd, fog: [0xdcecff, 35, 150], hemi: [0xeaf6ff, 0x7a90b0, 1.1], sun: [0xfff8f0, 2.0, [-6, 15, 9]], amb: 0.35, snow: true };
}

function hayalet(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x0a0b1e, 0x2a2650, 0x1a1c34));
  const moon = new T.Mesh(new T.SphereGeometry(7, 24, 16), new T.MeshBasicMaterial({ color: 0xe8ffe0, fog: false }));
  moon.position.set(30, 50, -150);
  root.add(moon);
  const stars = new T.BufferGeometry(), sp = [];
  for (let i = 0; i < 400; i++) { const a = R() * pi - pi / 2, b = R() * 0.9 + 0.1; sp.push(8 + sin(a) * 200 * cos(b * 0.5), 20 + b * 120, -cos(a) * 200); }
  stars.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  root.add(new T.Points(stars, new T.PointsMaterial({ color: 0xffffff, size: 0.7, fog: false })));
  const s = sea(0x1a2a3a, -0.6, { amp: 0.35 });
  root.add(s); upd.push(s.userData.update);
  const m = new Merge();
  for (let i = 0; i < 8; i++) cloud(m, -50 + i * 18 + R() * 6, 30 + R() * 10, -80 - R() * 30, 5 + R() * 3, 0x3a3a5a);
  // gemi güvertesi: arkada küpeşte, direkler, yırtık yelkenler
  m.add(rbox(60, 1.2, 0.3, 0.1), 0x3a3040, { p: [8, 1.6, -2.4], grain: 0.9 });
  for (let i = 0; i < 16; i++) m.add(new T.CylinderGeometry(0.08, 0.08, 1.2, 8), 0x3a3040, { p: [-20 + i * 3.6, 1.6, -2.3] });
  m.add(rbox(60, 0.4, 30, 0.1), 0x2e2636, { p: [8, 0.2, -17], grain: 0.9 });
  for (const [x, h] of [[-8, 30], [24, 34]]) {
    m.add(new T.CylinderGeometry(0.5, 0.6, h, 12), 0x2e2430, { p: [x, h / 2, -10] });
    m.add(new T.CylinderGeometry(0.2, 0.2, 14, 8), 0x2e2430, { p: [x, h * 0.75, -10], r: [0, 0, pi / 2] });
  }
  root.add(m.mesh(MAT, false));
  const sailMat = new T.MeshStandardMaterial({ color: 0x9a9488, roughness: 0.9, side: T.DoubleSide, transparent: true, opacity: 0.85 });
  for (const [x, h] of [[-8, 30], [24, 34]]) {
    const g = new T.PlaneGeometry(13, 12, 16, 8);
    const b = g.attributes.position.array.slice();
    const sail = new T.Mesh(g, sailMat);
    sail.position.set(x, h * 0.75 - 4.5, -10.4);
    sail.scale.set(0.85, 0.75, 1);
    root.add(sail);
    const ph = R() * 5;
    upd.push((t) => { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 2] = b[i + 2] + sin(b[i] * 0.4 + t * 1.6 + ph) * 0.5 * (0.5 - b[i + 1] / 12); g.attributes.position.needsUpdate = true; });
  }
  // fenerler
  for (const [x, y, z] of [[-2.2, 6, -1.5], [18.2, 6, -1.5], [-6, 9, -6], [22, 9, -6]]) {
    const lm = new Merge();
    lm.add(rbox(0.5, 0.7, 0.5, 0.06), 0x2a2a30, { finish: 1 });
    const l = lm.mesh(MAT, false);
    l.position.set(x, y, z);
    const glow = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), new T.MeshBasicMaterial({ color: 0x9cff9a, toneMapped: false }));
    l.add(glow);
    const halo = new T.Mesh(new T.SphereGeometry(0.9, 12, 8), new T.MeshBasicMaterial({ color: 0x6aff8a, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false }));
    l.add(halo);
    root.add(l);
    const ph = R() * 6;
    upd.push((t) => { halo.material.opacity = 0.1 + 0.05 * sin(t * 7 + ph) * sin(t * 2.3 + ph); l.rotation.z = sin(t * 1.3 + ph) * 0.08; });
  }
  return { root, upd, fog: [0x22263f, 25, 120], hemi: [0x6a7ab0, 0x1a1a2a, 0.7], sun: [0xb8d8ff, 1.2, [6, 14, 8]], amb: 0.2, lightning: true, rain: true };
}

const WORLD_FN = { liman, resif, ada, buzul, hayalet };

// Yan duvarlar ve zemin (dünyaya göre)
const FRAME = {
  liman: { floor: 0x9a6238, wall: 0x6e4628 },
  resif: { floor: 0x9a8a7a, wall: 0x7a6a7e },
  ada: { floor: 0xe8c47a, wall: 0x8a6a42 },
  buzul: { floor: 0xf4faff, wall: 0xbfe7ff },
  hayalet: { floor: 0x3a3040, wall: 0x2e2430 },
};

export function buildWorld(id) {
  const R = rand(id.length * 977);
  const w = WORLD_FN[id](R);
  const f = FRAME[id];
  const m = new Merge();
  // Zemin: arena boyunca, iki yana taşar
  if (id === 'liman' || id === 'hayalet') {
    for (let i = -8; i < 24; i++) for (let k = 0; k < 3; k++) {
      const sh = 0.85 + R() * 0.25;
      m.add(rbox(0.32, 0.3, 2.6, 0.04), f.floor, { p: [i + 0.17 + k * 0.33, 0.85, 0.2], grain: 0.9, shade: () => sh * (id === 'hayalet' ? 0.8 : 1) });
    }
    m.add(rbox(32, 0.7, 2.6, 0.08), id === 'hayalet' ? 0x241c2a : 0x5e3a22, { p: [8, 0.35, 0.2], grain: 0.9 });
  } else if (id === 'buzul') {
    m.add(rbox(34, 1.0, 3, 0.25), 0xcfeaff, { p: [8, 0.5, 0.2], finish: 0.5, grain: 0.2 });
    m.add(rbox(34.2, 0.18, 3.1, 0.09), 0xffffff, { p: [8, 0.97, 0.2], grain: 0.4 });
  } else {
    m.add(rbox(34, 1.0, 3, 0.3), f.floor, { p: [8, 0.5, 0.2], grain: 0.9, shade: (x, y) => 0.8 + y * 0.3 });
  }
  // Yan duvarlar: kazık/sütun
  for (const x of [-0.45, COLS + 0.45]) {
    if (id === 'ada') m.add(new T.CylinderGeometry(0.4, 0.45, 15, 12), 0xc9a85a, { p: [x, 7.5, 0], grain: 0.6 });
    else if (id === 'buzul') m.add(rbox(0.9, 15, 1.6, 0.3), 0xbfe7ff, { p: [x, 7.5, 0], finish: 0.6, grain: 0.15 });
    else if (id === 'resif') for (let i = 0; i < 8; i++) m.add(new T.SphereGeometry(0.7 + R() * 0.2, 12, 8), 0x8a7a8e, { p: [x + (R() - 0.5) * 0.3, 0.8 + i * 1.9, 0], s: [1, 1.3, 1], grain: 0.9 });
    else m.add(new T.CylinderGeometry(0.42, 0.46, 15, 14), f.wall, { p: [x, 7.5, 0], grain: 0.9 });
    if (id === 'liman') for (let i = 0; i < 3; i++) m.add(new T.TorusGeometry(0.47, 0.06, 6, 18), 0xc9a26b, { p: [x, 3 + i * 4, 0], r: [pi / 2, 0, 0] });
  }
  const frame = m.mesh(MAT, true);
  frame.castShadow = false;
  w.root.add(frame);
  return w;
}

// Bölüm platformları (tek ağ)
export function buildPlatforms(id, tiles) {
  const m = new Merge(), R = rand(tiles.reduce((a, b, i) => a + b * i, 7));
  const st = PLAT[id];
  for (let r = 1; r < 13; r++) for (let c = 0; c < COLS; c++) {
    const t = tiles[r * COLS + c];
    if (!t) continue;
    const L = c > 0 && tiles[r * COLS + c - 1], Rt = c < COLS - 1 && tiles[r * COLS + c + 1];
    st(m, c, r + 1, !L ? -1 : !Rt ? 1 : 0, t, R);
  }
  const mesh = m.mesh(MAT, true);
  mesh.receiveShadow = true;
  return mesh;
}
