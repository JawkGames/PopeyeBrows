// Model kiti: Popeye Hero'nun Sculpt sistemiyle (yumuşak loft/sweep, gömülü gölge)
// eklemli karakter parçaları kurar. Her parça kendi ekleminde döner.
import * as T from '../lib/three.module.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { Sculpt, studioMaterial } from './hero/sculpt.js';

export { Sculpt };
export const MAT = studioMaterial();
export const GLOW = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export const GHOST = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, roughness: 0.25, depthWrite: false, emissive: 0x335566, emissiveIntensity: 0.5 });
export const GLASS = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.1, depthWrite: false });
export const { sin, cos, abs, PI: pi } = Math;
export const tau = pi * 2;

// Ortak renkler
export const K = {
  ink: 0x1d1a2c, white: 0xfffdf6, skin: 0xf4b48c, skin2: 0xe89f78, red: 0xe23b32, navy: 0x203063,
  blue: 0x2f6fd0, gold: 0xffc23a, brass: 0xb17435, steel: 0xa0a9b6, wood: 0x8a5a36, dark: 0x3a2a2a,
  black: 0x24202a, cream: 0xffedcd, green: 0x4fae4a, teal: 0x1b8f99, pink: 0xff8fb1, orange: 0xff8a2a,
};

// Göz: beyaz, bebek, parıltı. +Z yönüne bakar.
export function eye(s, x, y, z, r, { pupil = K.ink, iris = 0, look = [0, 0], lid = 0, angry = 0 } = {}) {
  s.stud(K.white, x, y, z, r, r * 1.08, r * 0.8, { n: 16, m: 10, finish: 1 });
  const px = x + look[0] * r * 0.35, py = y + look[1] * r * 0.35, pz = z + r * 0.66;
  if (iris) s.stud(iris, px, py, pz, r * 0.62, r * 0.66, r * 0.25, { n: 14, m: 8 });
  s.stud(pupil, px, py, pz + r * 0.07, r * 0.42, r * 0.46, r * 0.22, { n: 14, m: 8, finish: 1 });
  s.stud(K.white, px - r * 0.16, py + r * 0.2, pz + r * 0.2, r * 0.13, r * 0.13, r * 0.07, { n: 8, m: 5 });
  if (lid) s.loft(lid, [[y + r * 0.2, r * 1.04, r * 0.84], [y + r * 0.6, r * 0.9, r * 0.7], [y + r * 1.1, 0.001, 0.001]], { n: 16 });
  if (angry) s.line(K.ink, r * 0.14, [[x - angry * r * 0.9, y + r * 1.05, z + r * 0.6], [x + angry * r * 0.7, y + r * 1.35, z + r * 0.5]]);
}

// Yuvarlatılmış kutu (platformlar, sahne)
export function rbox(w, h, d, r = 0.06, seg = 1) {
  const g = new T.BoxGeometry(w, h, d, seg + 2, seg + 2, seg + 2);
  const p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    v.sub(c);
    if (v.lengthSq() > 1e-9) v.normalize().multiplyScalar(r);
    p.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z);
  }
  g.computeVertexNormals();
  return g;
}

// Basit geometri birleştirici (sahne, platform): renk + parlaklık (uv.x) + doku (uv.y)
export class Merge {
  list = [];
  m = new T.Matrix4();
  add(geo, col, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], finish = 0, grain = 0.6, shade = null } = {}) {
    const g = geo.index ? geo.clone() : geo.clone();
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, cl = new T.Color(col), cs = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    const pos = g.attributes.position;
    for (let i = 0; i < n; i++) {
      const k = shade ? shade(pos.getX(i), pos.getY(i), pos.getZ(i)) : 1;
      cs[i * 3] = cl.r * k; cs[i * 3 + 1] = cl.g * k; cs[i * 3 + 2] = cl.b * k;
      uv[i * 2] = finish; uv[i * 2 + 1] = grain;
    }
    g.setAttribute('color', new T.BufferAttribute(cs, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (g.attributes.normal === undefined) g.computeVertexNormals();
    this.m.compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s));
    g.applyMatrix4(this.m);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k);
    this.list.push(g);
    return this;
  }
  geo() {
    if (!this.list.length) return new T.BufferGeometry();
    const idx = this.list.some((g) => g.index);
    const arr = idx ? this.list.map((g) => (g.index ? g : indexed(g))) : this.list;
    const out = mergeGeometries(arr);
    out.computeBoundingSphere();
    return out;
  }
  mesh(mat = MAT, shadow = true) {
    const m = new T.Mesh(this.geo(), mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  }
}
function indexed(g) {
  const n = g.attributes.position.count;
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

// Eklemli model kurucu. part(ad, eklem[x,y,z], ebeveyn, kurucu(s)).
export class Rig {
  constructor(name) {
    this.root = new T.Group();
    this.root.name = name;
    this.bones = { root: this.root };
  }
  part(name, pivot, parent, build, glow, ghost) {
    const g = new T.Group();
    g.name = name;
    g.position.set(...pivot);
    (this.bones[parent] || this.root).add(g);
    this.bones[name] = g;
    if (build) {
      const s = new Sculpt();
      build(s);
      if (s.idx.length) {
        const m = new T.Mesh(s.geo(), ghost ? GHOST : MAT);
        m.castShadow = !ghost;
        m.name = name + '_m';
        g.add(m);
      }
    }
    if (glow) {
      const s = new Sculpt();
      glow(s);
      if (s.idx.length) {
        const m = new T.Mesh(s.geo(), GLOW);
        m.name = name + '_g';
        g.add(m);
      }
    }
    return g;
  }
}

// Şablonu kopyala: geometri ve malzemeler paylaşılır
export function cloneRig(tpl) {
  const root = tpl.root.clone(true);
  const bones = { root };
  root.traverse((o) => { if (o.isGroup && o.name) bones[o.name] = o; });
  bones.root = root;
  return { root, bones, info: tpl.info };
}

// Profil boyunca gövde: prof = [[t, genişlik oranı], ...] (t 0..1 aşağıdan yukarı)
export function profAt(prof, t) {
  for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) {
    const [a, wa] = prof[i - 1], [b, wb] = prof[i], u = (t - a) / (b - a || 1);
    return wa + (wb - wa) * (u * u * (3 - 2 * u));
  }
  return prof[prof.length - 1][1];
}
// Tek renk gövde
export function body(s, col, y0, h, rw, rd, prof, { z = 0, x = 0, n = 28, steps = 12, shape = 1, warp, finish } = {}) {
  const rows = [];
  for (let i = 0; i <= steps; i++) { const t = i / steps, k = Math.max(0.001, profAt(prof, t)); rows.push([y0 + h * t, rw * k, rd * k, z, x]); }
  s.loft(col, rows, { n, steps: steps * 2, shape, warp, finish });
}
// Çizgili/kuşaklı gövde: renkler bantlara bölünür, yüzey kesintisiz
export function bands(s, cols, y0, h, rw, rd, prof, { z = 0, cuts, n = 28, shape = 1 } = {}) {
  const k = cols.length, edges = cuts || Array.from({ length: k + 1 }, (_, i) => i / k);
  for (let b = 0; b < k; b++) {
    const t0 = edges[b], t1 = edges[b + 1], rows = [];
    for (let i = 0; i <= 4; i++) { const t = t0 + (t1 - t0) * i / 4, w = Math.max(0.001, profAt(prof, t)); rows.push([y0 + h * t, rw * w, rd * w, z]); }
    s.loft(cols[b], rows, { n, steps: 6, shape });
  }
}
// Uzuv: noktalar [x,y,z,r]
export function limb(s, col, pts, opts = {}) {
  s.sweep(col, pts.map(([x, y, z, r, d]) => [x, y, z, r, d ?? r]), { n: 12, steps: Math.max(6, pts.length * 4), ...opts });
}
export const ROUND = [[0, 0.02], [0.08, 0.6], [0.3, 0.95], [0.55, 1], [0.8, 0.85], [0.95, 0.45], [1, 0.02]];
