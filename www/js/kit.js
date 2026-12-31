// Model kiti: Ultra PBR Sculpt sistemi (çoklu yüzey doku/normal, gerçek metalik IBL,
// HDR parlama, spektral hayalet, yanardöner deniz köpüğü ve eklemli karakter parçaları).
import * as T from '../lib/three.module.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { Sculpt, studioMaterial, M, MAT_UNIFORMS, setUltraDetail, updateMaterialTime } from './hero/sculpt.js';

export { Sculpt, M, setUltraDetail, updateMaterialTime };
export const MAT = studioMaterial();

// HDR Emissive parlama malzemesi (HalfFloat Bloom'u tetikler, hafif canlı nabız atar)
export const GLOW = (() => {
  const m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = MAT_UNIFORMS.uTime;
    shader.uniforms.uUltra = MAT_UNIFORMS.uUltra;
    shader.vertexShader = 'varying vec3 vGlowP;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvGlowP = position;'
    );
    shader.fragmentShader = 'uniform float uTime;\nuniform float uUltra;\nvarying vec3 vGlowP;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float pulse = 0.92 + 0.12 * sin(uTime * 5.2 + vGlowP.y * 6.0 + vGlowP.x * 4.0);
        // Ultra'da >1.0 HDR parlaklık seçici bloom halesi üretir
        float hdr = mix(1.05, 1.95, clamp(uUltra, 0.0, 1.0)) * pulse;
        outgoingLight *= hdr;
        #include <opaque_fragment>
      `
    );
  };
  m.customProgramCacheKey = () => 'pb-hdr-glow-v3';
  return m;
})();

// Spektral hayalet / yarı saydam biyolüminesans (Fresnel HDR kenar + akan enerji dalgası)
export const GHOST = (() => {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.64,
    roughness: 0.18,
    metalness: 0.05,
    depthWrite: false,
    side: T.DoubleSide,
    emissive: 0x224860,
    emissiveIntensity: 0.65,
  });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = MAT_UNIFORMS.uTime;
    shader.uniforms.uUltra = MAT_UNIFORMS.uUltra;
    shader.vertexShader = 'varying vec3 vGhostP;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvGhostP = position;'
    );
    shader.fragmentShader = 'uniform float uTime;\nuniform float uUltra;\nvarying vec3 vGhostP;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec3 gView = normalize(vViewPosition + vec3(1e-5));
        float gFres = pow(max(0.0001, 1.0 - abs(dot(normalize(normal + vec3(1e-5)), gView))), 2.2);
        float wisp = 0.72 + 0.28 * sin(vGhostP.y * 12.0 - uTime * 3.8 + sin(vGhostP.x * 8.0 + uTime * 1.9));
        float gHdr = mix(1.0, 2.0, clamp(uUltra, 0.0, 1.0));
        outgoingLight += diffuseColor.rgb * (gFres * 1.45 * gHdr + 0.18 * wisp);
        diffuseColor.a = clamp(diffuseColor.a * (0.42 + gFres * 0.85) * (0.85 + 0.15 * wisp), 0.18, 0.94);
        #include <opaque_fragment>
      `
    );
  };
  m.customProgramCacheKey = () => 'pb-spectral-ghost-v3';
  return m;
})();

// Kristal / şişe camı: yüksek clearcoat, IBL yansıma ve keskin Fresnel kenarı
export const GLASS = (() => {
  const m = new T.MeshPhysicalMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    roughness: 0.05,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 1.8,
    depthWrite: false,
  });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float glF = pow(max(0.0001, 1.0 - abs(dot(normalize(normal + vec3(1e-5)), normalize(vViewPosition + vec3(1e-5))))), 2.8);
        outgoingLight += vec3(0.65, 0.92, 1.15) * glF * 0.95;
        diffuseColor.a = clamp(diffuseColor.a + glF * 0.48, 0.2, 0.92);
        #include <opaque_fragment>
      `
    );
  };
  m.customProgramCacheKey = () => 'pb-crystal-glass-v3';
  return m;
})();

// Yanardöner deniz köpüğü (sabun köpüğü ince film gökkuşağı Fresnel + yumuşak SSS)
export const FOAM_MAT = (() => {
  const m = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.35,
  });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = MAT_UNIFORMS.uTime;
    shader.uniforms.uUltra = MAT_UNIFORMS.uUltra;
    shader.vertexShader = 'varying vec3 vFoamP;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvFoamP = position;'
    );
    shader.fragmentShader = 'uniform float uTime;\nuniform float uUltra;\nvarying vec3 vFoamP;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec3 fv = normalize(vViewPosition + vec3(1e-5));
        float fnd = clamp(dot(normalize(normal + vec3(1e-5)), fv), 0.0, 1.0);
        float ffres = pow(max(0.0001, 1.0 - fnd), 2.6);
        float phase = fnd * 3.8 + dot(vFoamP, vec3(2.2, 3.1, 1.7)) + uTime * 0.9;
        vec3 soap = 0.5 + 0.5 * cos(6.2831 * (phase * 0.35 + vec3(0.0, 0.33, 0.67)));
        // Yumuşak deniz köpüğü alt-yüzey parıltısı + sabun gökkuşağı kenarı
        outgoingLight += mix(vec3(0.18, 0.34, 0.44), soap * 0.65 + vec3(0.35, 0.52, 0.62), clamp(uUltra, 0.0, 1.0)) * ffres * 0.85;
        outgoingLight += vec3(0.08, 0.14, 0.19) * (1.0 - ffres);
        #include <opaque_fragment>
      `
    );
  };
  m.customProgramCacheKey = () => 'pb-irid-foam-v3';
  return m;
})();
for (const m of [MAT, GLOW, GHOST, GLASS, FOAM_MAT]) m.userData._shared = true;

export const { sin, cos, abs, PI: pi } = Math;
export const tau = pi * 2;

// Ortak renkler
export const K = {
  ink: 0x1d1a2c, white: 0xfffdf6, skin: 0xf4b48c, skin2: 0xe89f78, red: 0xe23b32, navy: 0x203063,
  blue: 0x2f6fd0, gold: 0xffc23a, brass: 0xb17435, steel: 0xa0a9b6, wood: 0x8a5a36, dark: 0x3a2a2a,
  black: 0x24202a, cream: 0xffedcd, green: 0x4fae4a, teal: 0x1b8f99, pink: 0xff8fb1, orange: 0xff8a2a,
};

// Anatomik 3B Göz: derin göz çukuru halkası, parlak sklera, koyu limbal çerçeveli iris,
// derin gözbebeği, çift ışık noktası ve ıslak kornea parıltısı (M.EYE). +Z yönüne bakar.
export function eye(s, x, y, z, r, { pupil = K.ink, iris = 0, look = [0, 0], lid = 0, angry = 0 } = {}) {
  // Göz küresi (ıslak parlak kornea)
  s.stud(K.white, x, y, z, r, r * 1.08, r * 0.82, { n: 20, m: 12, finish: 1, mat: M.EYE });
  const px = x + look[0] * r * 0.34, py = y + look[1] * r * 0.34, pz = z + r * 0.67;
  if (iris) {
    // Koyu limbal iris dış halkası (derinlik verir)
    s.stud(0x16121e, px, py, pz - r * 0.02, r * 0.68, r * 0.72, r * 0.24, { n: 16, m: 8, finish: 1, mat: M.EYE });
    s.stud(iris, px, py, pz + r * 0.01, r * 0.60, r * 0.64, r * 0.25, { n: 16, m: 8, finish: 1, mat: M.EYE });
    // İris alt parlak yansıma hilali
    s.stud(0xfff4d0, px + r * 0.06, py - r * 0.14, pz + r * 0.14, r * 0.30, r * 0.16, r * 0.14, { n: 10, m: 6, finish: 1, mat: M.EYE });
  }
  s.stud(pupil, px, py, pz + r * 0.09, r * 0.40, r * 0.44, r * 0.22, { n: 16, m: 8, finish: 1, mat: M.EYE });
  // Çift keskin kornea ışık yansıması (büyük üst sol + küçük alt sağ)
  s.stud(K.white, px - r * 0.18, py + r * 0.22, pz + r * 0.23, r * 0.15, r * 0.15, r * 0.08, { n: 10, m: 6, finish: 1, mat: M.EYE });
  s.stud(K.white, px + r * 0.15, py - r * 0.16, pz + r * 0.21, r * 0.07, r * 0.07, r * 0.05, { n: 8, m: 5, finish: 1, mat: M.EYE });
  if (lid) {
    s.sweep(lid, [
      [x - r * 0.92, y + r * 0.25, z + r * 0.22, r * 0.18],
      [x, y + r * 0.98, z + r * 0.56, r * 0.24],
      [x + r * 0.92, y + r * 0.25, z + r * 0.22, r * 0.18],
    ], { n: 10, steps: 10, mat: M.SCALE });
  }
  if (angry) s.line(K.ink, r * 0.15, [[x - angry * r * 0.92, y + r * 1.04, z + r * 0.62], [x + angry * r * 0.72, y + r * 1.36, z + r * 0.52]]);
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

// Basit geometri birleştirici (sahne, platform): renk + parlaklık (uv.x) + doku (uv.y) + PBR malzeme türü (aMat)
export class Merge {
  list = [];
  m = new T.Matrix4();
  add(geo, col, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], finish = 0, grain = 0.6, mat = M.CLOTH, scale = 1, shade = null } = {}) {
    const g = geo.clone();
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, cl = new T.Color(col), cs = new Float32Array(n * 3), uv = new Float32Array(n * 2), am = new Float32Array(n * 2);
    const pos = g.attributes.position;
    for (let i = 0; i < n; i++) {
      const k = shade ? shade(pos.getX(i), pos.getY(i), pos.getZ(i)) : 1;
      cs[i * 3] = cl.r * k; cs[i * 3 + 1] = cl.g * k; cs[i * 3 + 2] = cl.b * k;
      uv[i * 2] = finish; uv[i * 2 + 1] = grain;
      am[i * 2] = mat; am[i * 2 + 1] = scale;
    }
    g.setAttribute('color', new T.BufferAttribute(cs, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setAttribute('aMat', new T.BufferAttribute(am, 2));
    if (g.attributes.normal === undefined) g.computeVertexNormals();
    this.m.compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s));
    g.applyMatrix4(this.m);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv', 'aMat'].includes(k)) g.deleteAttribute(k);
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

// Eklemli model kurucu. part(ad, eklem[x,y,z], ebeveyn, kurucu(s), glow, ghost, defMat).
export class Rig {
  constructor(name, defMat = M.SCALE) {
    this.root = new T.Group();
    this.root.name = name;
    this.bones = { root: this.root };
    this.defMat = defMat;
  }
  part(name, pivot, parent, build, glow, ghost, defMat = this.defMat) {
    const g = new T.Group();
    g.name = name;
    g.position.set(...pivot);
    (this.bones[parent] || this.root).add(g);
    this.bones[name] = g;
    if (build) {
      const s = new Sculpt();
      s.mat = defMat;
      build(s);
      if (s.idx.length) {
        const m = new T.Mesh(s.geo(), ghost ? GHOST : MAT);
        m.castShadow = !ghost;
        m.receiveShadow = !ghost;
        m.name = name + '_m';
        g.add(m);
      }
    }
    if (glow) {
      const s = new Sculpt();
      s.mat = M.EYE;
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
// Tek renk gövde (yüksek poligonlu pürüzsüz profil)
export function body(s, col, y0, h, rw, rd, prof, { z = 0, x = 0, n = 34, steps = 14, shape = 1, warp, finish, grain, mat = null, scale = 1 } = {}) {
  const rows = [];
  for (let i = 0; i <= steps; i++) { const t = i / steps, k = Math.max(0.001, profAt(prof, t)); rows.push([y0 + h * t, rw * k, rd * k, z, x]); }
  s.loft(col, rows, { n, steps: steps * 2, shape, warp, finish, grain, mat, scale });
}
// Çizgili/kuşaklı gövde: renkler bantlara bölünür, yüzey kesintisiz
export function bands(s, cols, y0, h, rw, rd, prof, { z = 0, cuts, n = 32, shape = 1, mat = null } = {}) {
  const k = cols.length, edges = cuts || Array.from({ length: k + 1 }, (_, i) => i / k);
  for (let b = 0; b < k; b++) {
    const t0 = edges[b], t1 = edges[b + 1], rows = [];
    for (let i = 0; i <= 4; i++) { const t = t0 + (t1 - t0) * i / 4, w = Math.max(0.001, profAt(prof, t)); rows.push([y0 + h * t, rw * w, rd * w, z]); }
    s.loft(cols[b], rows, { n, steps: 6, shape, mat });
  }
}
// Uzuv: noktalar [x,y,z,r]
export function limb(s, col, pts, opts = {}) {
  s.sweep(col, pts.map(([x, y, z, r, d]) => [x, y, z, r, d ?? r]), { n: 14, steps: Math.max(8, pts.length * 4), ...opts });
}
export const ROUND = [[0, 0.02], [0.08, 0.6], [0.3, 0.95], [0.55, 1], [0.8, 0.85], [0.95, 0.45], [1, 0.02]];
