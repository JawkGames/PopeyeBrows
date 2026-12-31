// Prosedürel PBR doku kütüphanesi ve dünyaya özel HDR çevre haritaları (IBL).
// Başlangıçta bir kez üretilir, bellekte paylaşılır; Node ortamında (document yok) güvenle atlanır.
import * as T from '../lib/three.module.js';

const hasDoc = () => typeof document !== 'undefined';
const texCache = new Map();
const envCache = new Map();

// Deterministik hızlı 2B periyodik gürültü (dikişsiz döşeme)
function hash2(ix, iy, seed) {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function smoothNoise(x, y, px, py, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % px) + px) % px, x1 = (x0 + 1) % px;
  const y0 = ((iy % py) + py) % py, y1 = (y0 + 1) % py;
  const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbmPeriodic(u, v, px, py, octaves, seed) {
  let sum = 0, amp = 0.5, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const s = 1 << o;
    sum += smoothNoise(u * px * s, v * py * s, px * s, py * s, seed + o * 31) * amp;
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

// Yükseklik haritasından dikişsiz normal + roughness/AO veri dokusu üretir (RG: normal xy, B: height, A: rough/detail)
function buildHeightPack(size, heightFn, strength = 2.4) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      h[y * size + x] = heightFn(x / size, v);
    }
  }
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size, yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size, xp = (x + 1) % size;
      const dx = (h[y * size + xp] - h[y * size + xm]) * strength;
      const dy = (h[yp * size + x] - h[ym * size + x]) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const nx = -dx * inv, ny = -dy * inv;
      const cur = h[y * size + x];
      // Mikro oyuk tespiti (Laplacian): derin yarık ve pul aralarını vurgular
      const avg = (h[y * size + xm] + h[y * size + xp] + h[ym * size + x] + h[yp * size + x]) * 0.25;
      const cav = Math.max(0, Math.min(1, 0.5 + (cur - avg) * 3.5));
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(Math.max(0, Math.min(1, cur)) * 255);
      data[idx + 3] = Math.round(cav * 255);
    }
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// 1. Balık / deniz canavarı pul + ıslak deri normal/detay dokusu
export function scaleTexture() {
  if (texCache.has('scale')) return texCache.get('scale');
  const tex = buildHeightPack(256, (u, v) => {
    const cols = 10, rows = 10;
    const gx = u * cols, gy = v * rows;
    const row = Math.floor(gy);
    const shift = (row & 1) * 0.5;
    let best = 0;
    for (let dy = -1; dy <= 1; dy++) {
      const r = row + dy;
      const sh = (r & 1) * 0.5;
      for (let dx = -1; dx <= 1; dx++) {
        const cx = Math.floor(gx - sh) + dx + sh + 0.5;
        const cy = r + 0.5;
        const px = (gx - cx) * 1.05, py = (gy - cy) * 0.92;
        const d = Math.hypot(px, py);
        if (d < 0.72) {
          const dome = Math.sqrt(Math.max(0, 1 - (d / 0.72) ** 2));
          const ridge = 0.08 * Math.sin(Math.atan2(py, px) * 7) * (1 - dome);
          const layer = Math.max(0, dome * 0.85 + (0.5 - py) * 0.25 + ridge);
          if (layer > best) best = layer;
        }
      }
    }
    const micro = fbmPeriodic(u, v, 8, 8, 3, 17) * 0.14;
    return Math.min(1, best * 0.86 + micro);
  }, 3.6);
  texCache.set('scale', tex);
  return tex;
}

// 2. Doğal taş / mercan / volkanik bazalt çatlak & gözenek dokusu
export function stoneTexture() {
  if (texCache.has('stone')) return texCache.get('stone');
  const tex = buildHeightPack(256, (u, v) => {
    const base = fbmPeriodic(u, v, 6, 6, 5, 43);
    const w1 = fbmPeriodic(u + base * 0.15, v - base * 0.12, 5, 5, 4, 89);
    const crack = Math.abs(w1 - 0.5) * 2;
    const fissure = Math.pow(Math.min(1, crack * 2.8), 0.45);
    const pores = fbmPeriodic(u, v, 16, 16, 3, 131);
    const pit = pores < 0.28 ? pores * 1.4 : 0.4 + (pores - 0.28) * 0.5;
    return Math.max(0, Math.min(1, base * 0.45 + fissure * 0.35 + pit * 0.2));
  }, 4.2);
  texCache.set('stone', tex);
  return tex;
}

// 3. Denizci ahşap kalas / yıpranmış kereste lif dokusu
export function woodTexture() {
  if (texCache.has('wood')) return texCache.get('wood');
  const tex = buildHeightPack(256, (u, v) => {
    const warp = fbmPeriodic(u, v, 4, 4, 3, 211) * 0.12;
    const rings = Math.sin((u * 14 + warp * 12) * Math.PI * 2) * 0.5 + 0.5;
    const fiber = fbmPeriodic(u, v, 24, 4, 3, 257);
    const plankEdge = Math.abs(((u * 4) % 1) - 0.5) * 2;
    const seam = plankEdge > 0.94 ? (1 - (plankEdge - 0.94) / 0.06) * 0.45 : 1;
    return Math.max(0, Math.min(1, (rings * 0.35 + fiber * 0.65) * seam));
  }, 3.4);
  texCache.set('wood', tex);
  return tex;
}

// 4. Dövme demir / fırçalanmış pirinç & altın metalik mikro-doku
export function metalTexture() {
  if (texCache.has('metal')) return texCache.get('metal');
  const tex = buildHeightPack(256, (u, v) => {
    const brush = fbmPeriodic(u, v, 32, 4, 3, 307);
    const hammer = fbmPeriodic(u, v, 8, 8, 3, 353);
    const scratches = fbmPeriodic(u * 1.5, v * 0.5, 16, 16, 2, 401);
    return Math.max(0, Math.min(1, brush * 0.42 + hammer * 0.44 + scratches * 0.14));
  }, 2.0);
  texCache.set('metal', tex);
  return tex;
}

// 5. Kristal buzul buzu / fasetli iç çatlak & kırağı dokusu
export function iceTexture() {
  if (texCache.has('ice')) return texCache.get('ice');
  const tex = buildHeightPack(256, (u, v) => {
    // Periyodik Voronoi benzeri kristal fasetler
    const cells = 7;
    const gx = u * cells, gy = v * cells;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    let d1 = 9, d2 = 9;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = ((ix + dx) % cells + cells) % cells;
        const cy = ((iy + dy) % cells + cells) % cells;
        const px = ix + dx + hash2(cx, cy, 503) * 0.8 + 0.1;
        const py = iy + dy + hash2(cx, cy, 541) * 0.8 + 0.1;
        const d = Math.hypot(gx - px, gy - py);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
    }
    const ridge = Math.min(1, (d2 - d1) * 2.8);
    const frost = fbmPeriodic(u, v, 12, 12, 3, 577) * 0.25;
    return Math.max(0, Math.min(1, ridge * 0.75 + frost));
  }, 3.2);
  texCache.set('ice', tex);
  return tex;
}

// 6. Deniz yüzeyi çok katmanlı dalga normal dokusu
export function waterNormalTexture() {
  if (texCache.has('water')) return texCache.get('water');
  const tex = buildHeightPack(256, (u, v) => {
    const a = fbmPeriodic(u, v, 5, 5, 4, 601);
    const b = fbmPeriodic(u + 0.37, v + 0.19, 10, 10, 3, 643);
    const ripple = Math.sin((u * 6 + v * 4 + a * 0.7) * Math.PI * 2) * 0.12;
    return Math.max(0, Math.min(1, a * 0.55 + b * 0.33 + 0.12 + ripple));
  }, 3.0);
  texCache.set('water', tex);
  return tex;
}

// 7. Parçacık & VFX dokuları (4 köşeli yıldız parıltı, yumuşak bulut/köpük, şok halkası, gölge diski)
export function vfxTextures() {
  if (texCache.has('vfx')) return texCache.get('vfx');
  const mk = (size, draw) => {
    if (!hasDoc()) return new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  const spark = mk(128, (ctx, S) => {
    const h = S / 2;
    const g = ctx.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,250,235,0.85)');
    g.addColorStop(0.55, 'rgba(255,230,190,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // 4 köşeli keskin yıldız ışınları
    ctx.save();
    ctx.translate(h, h);
    for (let i = 0; i < 2; i++) {
      ctx.rotate(Math.PI / 2);
      const lg = ctx.createLinearGradient(-h, 0, h, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.45, 'rgba(255,255,255,0.85)');
      lg.addColorStop(0.5, 'rgba(255,255,255,1)');
      lg.addColorStop(0.55, 'rgba(255,255,255,0.85)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.ellipse(0, 0, h * 0.96, h * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
  const puff = mk(128, (ctx, S) => {
    const h = S / 2;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = i === 0 ? 0 : h * 0.24;
      const cx = h + Math.cos(a) * r, cy = h + Math.sin(a) * r;
      const rad = i === 0 ? h * 0.72 : h * 0.45;
      const g = ctx.createRadialGradient(cx, cy - rad * 0.12, 0, cx, cy, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.52)');
      g.addColorStop(0.6, 'rgba(235,244,252,0.28)');
      g.addColorStop(1, 'rgba(220,235,248,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
    }
  });
  const contactShadow = mk(128, (ctx, S) => {
    const h = S / 2;
    const g = ctx.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, 'rgba(8,14,24,0.68)');
    g.addColorStop(0.45, 'rgba(8,14,24,0.36)');
    g.addColorStop(0.78, 'rgba(8,14,24,0.10)');
    g.addColorStop(1, 'rgba(8,14,24,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  });
  const ring = mk(128, (ctx, S) => {
    const h = S / 2;
    const g = ctx.createRadialGradient(h, h, h * 0.42, h, h, h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.48, 'rgba(255,255,255,0.15)');
    g.addColorStop(0.72, 'rgba(255,255,255,1)');
    g.addColorStop(0.86, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  });
  const set = { spark, puff, contactShadow, ring };
  texCache.set('vfx', set);
  return set;
}

// 8. Dünyaya özel HDR IBL çevre haritaları (PMREMGenerator ile gerçek metalik ve ıslak yansımalar)
const ENV_PRESETS = {
  liman:   { sky: 0x56b2ff, horizon: 0xdff4ff, ground: 0x1a5e8f, sun: 0xfff5d6, sunPos: [-12, 18, 12], sunPow: 10, fill: 0x7fd4ff, fillPos: [15, 6, 10], fillPow: 3.5, rim: 0xffe2b0, rimPos: [4, 14, -18], rimPow: 4.5 },
  resif:   { sky: 0x24b4d8, horizon: 0x12789a, ground: 0x1a3846, sun: 0xb8f6ff, sunPos: [-6, 22, 8],   sunPow: 8,  fill: 0x4ae8cc, fillPos: [14, -4, 10], fillPow: 3.2, rim: 0xff88a8, rimPos: [-12, 8, -14], rimPow: 2.8 },
  ada:     { sky: 0x52368a, horizon: 0xff985a, ground: 0x3b2c32, sun: 0xffcc6a, sunPos: [-16, 10, 10], sunPow: 11, fill: 0xff7048, fillPos: [14, 4, 12],  fillPow: 3.5, rim: 0xffd088, rimPos: [0, 12, -16],  rimPow: 4.5 },
  buzul:   { sky: 0x74aee8, horizon: 0xeaf6ff, ground: 0x50769a, sun: 0xfffaf2, sunPos: [-10, 17, 12], sunPow: 9,  fill: 0x6effcc, fillPos: [14, 14, -12], fillPow: 4.2, rim: 0xb8e8ff, rimPos: [8, 10, -14],  rimPow: 4.0 },
  hayalet: { sky: 0x101430, horizon: 0x262856, ground: 0x0d1220, sun: 0xc2e4ff, sunPos: [10, 18, 10],  sunPow: 7,  fill: 0x4aff8e, fillPos: [-14, 6, 8],  fillPow: 4.0, rim: 0x8a9aff, rimPos: [-8, 14, -16], rimPow: 3.8 },
  studio:  { sky: 0xaad6ff, horizon: 0xf4f8ff, ground: 0x3a4a5c, sun: 0xfff6e4, sunPos: [-10, 16, 14], sunPow: 9,  fill: 0x88ccff, fillPos: [14, 8, 10],  fillPow: 4.0, rim: 0xffd8aa, rimPos: [6, 12, -14],  rimPow: 5.0 },
};

export function getWorldEnv(renderer, id = 'studio') {
  if (!renderer || !renderer.capabilities || !hasDoc()) return null;
  const key = id;
  if (envCache.has(key)) return envCache.get(key);
  const P = ENV_PRESETS[id] || ENV_PRESETS.studio;
  const pmrem = new T.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const s = new T.Scene();
  // Gök kubbe gradyanı
  const domeGeo = new T.SphereGeometry(40, 24, 16);
  const pos = domeGeo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cTop = new T.Color(P.sky), cMid = new T.Color(P.horizon), cBot = new T.Color(P.ground), tmp = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 40;
    if (y >= 0) tmp.copy(cMid).lerp(cTop, Math.pow(Math.min(1, y), 0.7));
    else tmp.copy(cMid).lerp(cBot, Math.pow(Math.min(1, -y), 0.55));
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  domeGeo.setAttribute('color', new T.BufferAttribute(cols, 3));
  const domeMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, toneMapped: false });
  s.add(new T.Mesh(domeGeo, domeMat));

  // Parlak HDR stüdyo / güneş ışık panelleri (keskin yansımalar için >1 HDR şiddet)
  const panels = [];
  const addPanel = (col, power, position, sx, sy) => {
    const c = new T.Color(col).multiplyScalar(power);
    const m = new T.Mesh(new T.PlaneGeometry(sx, sy), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, toneMapped: false }));
    m.position.set(...position);
    m.lookAt(0, 0, 0);
    s.add(m);
    panels.push(m);
  };
  addPanel(P.sun, P.sunPow, P.sunPos, 9, 9);
  addPanel(P.fill, P.fillPow, P.fillPos, 16, 10);
  addPanel(P.rim, P.rimPow, P.rimPos, 18, 8);
  // Üst yumuşak yansıma şeridi (metal ve göz parıltısı için)
  addPanel(P.horizon, 2.2, [0, 26, 4], 22, 6);

  const rt = pmrem.fromScene(s, 0.035);
  domeGeo.dispose(); domeMat.dispose();
  for (const m of panels) { m.geometry.dispose(); m.material.dispose(); }
  pmrem.dispose();
  envCache.set(key, rt.texture);
  return rt.texture;
}

export function pbrTextures() {
  return {
    scale: scaleTexture(),
    stone: stoneTexture(),
    wood: woodTexture(),
    metal: metalTexture(),
    ice: iceTexture(),
    water: waterNormalTexture(),
  };
}
