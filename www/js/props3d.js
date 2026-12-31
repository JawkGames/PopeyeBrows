// Köpük, top, atış, eşyalar, düşman mermileri, ıspanak aurası ve animasyonlu tehlike gölgelendiricileri
import * as T from '../lib/three.module.js';
import { Sculpt, MAT, GLOW, GLASS, FOAM_MAT, K, M, body, limb, rbox, Merge, sin, cos, pi, tau } from './kit.js';
import { MAT_UNIFORMS } from './hero/sculpt.js';

const cache = new Map();
const once = (k, f) => (cache.has(k) ? cache.get(k) : (cache.set(k, f()), cache.get(k)));
const geoOf = (fn, defMat = M.CLOTH) => { const s = new Sculpt(); s.mat = defMat; fn(s); return s.geo(); };

// Köpük topu: yoğun çok ölçekli organik deniz köpüğü kabarcık kümesi (FOAM_MAT ile yanardöner)
export const foamGeo = () => once('foam', () => geoOf((s) => {
  s.stud(0xf4fcff, 0, 0, 0, 1, 1, 1, { n: 34, m: 22, finish: 0.9, mat: M.EYE });
  const rnd = mul(11);
  for (let i = 0; i < 36; i++) {
    const a = i * 2.39996, y = 1 - (i + 0.5) / 18, rr = Math.sqrt(Math.max(0, 1 - y * y));
    const r = 0.14 + rnd() * 0.19, col = rnd() < 0.32 ? 0xd4f2ff : rnd() < 0.65 ? 0xffffff : 0xeaf8ff;
    s.stud(col, cos(a) * rr * 0.92, y * 0.92, sin(a) * rr * 0.92, r, r, r, { n: 14, m: 10, finish: 0.95, mat: M.EYE });
  }
}, M.EYE));

// Düşmanın üzerini kısmen saran köpük (alttan yukarı büyür)
export const foamCapGeo = () => once('foamCap', () => geoOf((s) => {
  const rnd = mul(5);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * tau + rnd(), r = 0.2 + rnd() * 0.14;
    s.stud(i % 3 ? 0xffffff : 0xdcf4ff, cos(a) * 0.38, 0.1 + rnd() * 0.26, sin(a) * 0.32, r, r * 0.92, r, { n: 14, m: 10, finish: 0.9, mat: M.EYE });
  }
  s.stud(0xf2fcff, 0, 0.2, 0, 0.46, 0.31, 0.41, { n: 22, m: 12, finish: 0.9, mat: M.EYE });
}, M.EYE));
function mul(seed) { let a = seed; return () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; }

// Yanardöner sabun köpüğü / su kabarcığı gölgelendiricisi (atış ve Taş Devler kabarcığı için)
function soapBubbleMat(opacity = 0.52, rimBoost = 1.65) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
    uniforms: {
      uTime: MAT_UNIFORMS.uTime,
      uUltra: MAT_UNIFORMS.uUltra,
      uOpacity: { value: opacity },
      uRim: { value: rimBoost },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vP;
      void main() {
        vP = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal + vec3(1e-5));
        vV = normalize(-mv.xyz + vec3(1e-5));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uUltra;
      uniform float uOpacity;
      uniform float uRim;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vP;
      void main() {
        vec3 N = normalize(vN + vec3(1e-5));
        vec3 V = normalize(vV + vec3(1e-5));
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fres = pow(max(0.0001, 1.0 - ndv), 2.4);
        // İnce film gökkuşağı girişimi
        float film = ndv * 3.4 + sin(vP.x * 5.0 + uTime * 2.2) * 0.4 + cos(vP.y * 6.0 - uTime * 1.7) * 0.35;
        vec3 irid = 0.52 + 0.48 * cos(6.2831 * (film * 0.45 + vec3(0.0, 0.33, 0.67)));
        // Çift ayna parıltı noktası
        vec3 R = reflect(-V, N);
        float spec1 = pow(max(0.0001, dot(R, normalize(vec3(-0.45, 0.72, 0.52)))), 48.0);
        float spec2 = pow(max(0.0001, dot(R, normalize(vec3(0.55, -0.35, 0.75)))), 28.0);
        vec3 base = mix(vec3(0.75, 0.94, 1.0), irid * 0.85 + vec3(0.35, 0.62, 0.78), clamp(uUltra, 0.0, 1.0));
        vec3 col = base * (0.55 + fres * uRim) + vec3(1.8, 1.95, 2.1) * (spec1 * 1.4 + spec2 * 0.55);
        float a = clamp(uOpacity * 0.35 + fres * 0.78 + spec1 * 0.65, 0.14, 0.95);
        gl_FragColor = vec4(col, a);
      }
    `,
  });
}

// Atış: yanardöner çoklu sabun köpüğü kümesi + parlak HDR çekirdek
export function shotMesh() {
  const g = new T.Group();
  const geo = once('bub', () => new T.SphereGeometry(1, 20, 14));
  const mat = once('bubMat', () => soapBubbleMat(0.78, 1.85));
  [[0, 0, 0, 1.05], [-0.72, 0.36, 0.12, 0.66], [-0.56, -0.42, -0.1, 0.54], [0.42, -0.35, 0.25, 0.42]].forEach(([x, y, z, r]) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x * 0.26, y * 0.26, z * 0.26);
    m.scale.setScalar(r * 0.26);
    g.add(m);
  });
  const hl = new T.Mesh(geo, GLOWW());
  hl.position.set(0.05, 0.08, 0.18);
  hl.scale.setScalar(0.075);
  g.add(hl);
  return g;
}
const GLOWW = () => once('glowW', () => new T.MeshBasicMaterial({ color: new T.Color(1.4, 1.6, 1.8), toneMapped: false }));

// Ispanak süper güç aurası: dönen 3B zümrüt enerji girdabı + Fresnel güç kalkanı
export function spinachAuraMesh() {
  const g = new T.Group();
  const shellGeo = new T.SphereGeometry(1.05, 28, 20);
  const shellMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: { uTime: MAT_UNIFORMS.uTime, uPower: { value: 1.0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vP;
      void main() {
        vP = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal + vec3(1e-5));
        vV = normalize(-mv.xyz + vec3(1e-5));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vP;
      void main() {
        float ndv = abs(dot(normalize(vN + vec3(1e-5)), normalize(vV + vec3(1e-5))));
        float fres = pow(max(0.0001, 1.0 - ndv), 2.3);
        float ang = atan(vP.z, vP.x);
        float swirl = sin(ang * 4.0 + vP.y * 7.0 - uTime * 8.5) * 0.5 + 0.5;
        float bands = pow(max(0.0001, swirl), 2.5);
        vec3 col = mix(vec3(0.2, 1.35, 0.45), vec3(1.1, 2.2, 0.7), bands) * (0.45 + fres * 1.6) * uPower;
        float alpha = clamp((fres * 0.65 + bands * 0.25) * uPower, 0.0, 0.85);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const shell = new T.Mesh(shellGeo, shellMat);
  shell.name = 'shell';
  g.add(shell);
  // Zemin etrafında dönen enerji halkası
  const ringGeo = new T.RingGeometry(0.65, 1.25, 36);
  ringGeo.rotateX(-pi / 2);
  const ringMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    uniforms: { uTime: MAT_UNIFORMS.uTime, uPower: { value: 1.0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uPower; varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float ring = smoothstep(0.55, 0.74, r) * (1.0 - smoothstep(0.84, 1.0, r));
        float wave = 0.55 + 0.45 * sin(a * 6.0 - uTime * 9.0);
        gl_FragColor = vec4(vec3(0.45, 2.0, 0.65) * ring * wave * uPower, ring * wave * 0.75 * uPower);
      }
    `,
  });
  const ring = new T.Mesh(ringGeo, ringMat);
  ring.position.y = -0.88;
  ring.name = 'ring';
  g.add(ring);
  g.userData.setPower = (p) => { shellMat.uniforms.uPower.value = p; ringMat.uniforms.uPower.value = p; };
  return g;
}

// ───────── Eşyalar ─────────
const ITEM_BUILD = {
  balik: (s) => {
    body(s, 0xff8a36, -0.32, 0.64, 0.175, 0.125, [[0, 0.03], [0.15, 0.72], [0.5, 1], [0.85, 0.62], [1, 0.05]], { steps: 10, finish: 0.45, mat: M.SCALE });
    limb(s, 0xff6826, [[0, -0.32, 0, 0.032, 0.02], [0, -0.5, 0, 0.22, 0.02]], { mat: M.FIN });
    s.stud(K.white, 0.072, 0.15, 0.085, 0.044, 0.044, 0.032, { finish: 1, mat: M.EYE });
    s.stud(K.ink, 0.082, 0.15, 0.108, 0.022, 0.022, 0.016, { finish: 1, mat: M.EYE });
    for (let i = 0; i < 4; i++) s.line(0xffd4a4, 0.013, [[-0.135, -0.14 + i * 0.1, 0.105], [0.135, -0.14 + i * 0.1, 0.105]], { mat: M.SCALE });
  },
  burger: (s) => {
    body(s, 0xd98a38, -0.2, 0.14, 0.285, 0.285, [[0, 0.95], [1, 1]], { steps: 3, mat: M.WOOD });
    body(s, 0x542616, -0.08, 0.1, 0.305, 0.305, [[0, 1], [1, 1]], { steps: 3, mat: M.STONE });
    body(s, 0xffcc24, 0.01, 0.032, 0.315, 0.315, [[0, 1], [1, 1]], { steps: 2, shape: 0.62, finish: 0.65, mat: M.EYE });
    body(s, 0xe83830, 0.02, 0.035, 0.295, 0.295, [[0, 1], [1, 1]], { steps: 2, finish: 0.6, mat: M.EYE });
    body(s, 0x54c636, 0.04, 0.042, 0.335, 0.335, [[0, 1], [1, 0.9]], { steps: 2, mat: M.FIN, warp: (p, a) => [p[0], p[1] + sin(a * 10) * 0.024, p[2], p[3]] });
    body(s, 0xec9e46, 0.07, 0.24, 0.295, 0.295, [[0, 1], [0.5, 0.93], [1, 0.03]], { steps: 7, finish: 0.35, mat: M.SKIN });
    for (let i = 0; i < 8; i++) s.stud(0xfff4cc, cos(i * 0.82) * 0.16, 0.245 + (i % 2) * 0.032, sin(i * 0.82) * 0.16 + 0.04, 0.022, 0.013, 0.014, { finish: 0.6, mat: M.EYE });
  },
  dondurma: (s) => {
    body(s, 0xd89e56, -0.36, 0.41, 0.155, 0.155, [[0, 0.03], [1, 1]], { steps: 6, mat: M.WOOD });
    s.stud(0xffb4d2, 0, 0.1, 0, 0.18, 0.155, 0.18, { finish: 0.35, mat: M.SKIN });
    s.stud(0xfff4d8, 0, 0.285, 0, 0.145, 0.135, 0.145, { finish: 0.35, mat: M.SKIN });
    s.stud(0xe62034, 0.03, 0.44, 0.03, 0.056, 0.056, 0.056, { finish: 1, mat: M.EYE });
    limb(s, 0x3a6a24, [[0.03, 0.48, 0.03, 0.009], [0.08, 0.56, 0.04, 0.007]], { mat: M.WOOD });
  },
  yildiz: (s) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * tau + pi / 2;
      limb(s, 0xff7a36, [[0, 0, 0, 0.105, 0.062], [cos(a) * 0.33, sin(a) * 0.33, 0, 0.022, 0.02]], { mat: M.STONE });
      for (let j = 1; j <= 3; j++) s.stud(0xffcc88, cos(a) * 0.08 * j, sin(a) * 0.08 * j, 0.045, 0.02, 0.02, 0.015, { finish: 0.7, mat: M.EYE });
    }
    s.stud(0xff9e5c, 0, 0, 0, 0.125, 0.125, 0.075, { mat: M.STONE });
    for (const sd of [-1, 1]) s.stud(K.ink, sd * 0.042, 0.03, 0.074, 0.02, 0.024, 0.012, { finish: 1, mat: M.EYE });
  },
  altin: (s) => {
    s.loft(K.gold, [[-0.045, 0.001, 0.001], [-0.045, 0.27, 0.27], [0.045, 0.27, 0.27], [0.045, 0.001, 0.001]], { n: 28, finish: 1, mat: M.METAL });
    s.oval(0xffe678, 0.024, 0, 0, 0.05, 0.18, 0.18, { finish: 1, mat: M.METAL });
    s.oval(0xffe678, 0.024, 0, 0, -0.05, 0.18, 0.18, { finish: 1, mat: M.METAL });
  },
  ispanak: (s) => {
    // Fırçalanmış çelik kenarlı, parlak emaye etiketli gerçek konserve kutusu
    body(s, 0x269e38, -0.3, 0.6, 0.225, 0.225, [[0, 1], [1, 1]], { steps: 4, finish: 0.7, mat: M.METAL });
    body(s, 0xf6f8fa, -0.14, 0.28, 0.232, 0.232, [[0, 1], [1, 1]], { steps: 2, finish: 0.5, mat: M.EYE });
    s.stud(0x28c644, 0, 0.0, 0.236, 0.098, 0.11, 0.032, { mat: M.FIN });
    s.line(0x186624, 0.013, [[0, -0.085, 0.258], [0, 0.085, 0.258]]);
    body(s, K.steel, 0.3, 0.048, 0.234, 0.234, [[0, 1], [0.7, 1.04], [1, 0.02]], { steps: 2, finish: 1, mat: M.METAL });
    body(s, K.steel, -0.348, 0.048, 0.234, 0.234, [[0, 0.02], [0.3, 1.04], [1, 1]], { steps: 2, finish: 1, mat: M.METAL });
  },
};

function pearlClam() {
  const g = new T.Group();
  const geo = once('item_inci_shell', () => geoOf((s) => {
    body(s, 0xf2a4c4, -0.15, 0.12, 0.31, 0.27, [[0, 0.6], [0.5, 1], [1, 0.9]], { steps: 4, shape: 0.9, mat: M.STONE });
    body(s, 0xf8bed8, -0.04, 0.29, 0.31, 0.27, [[0, 1], [0.6, 0.82], [1, 0.05]], { z: -0.12, steps: 6, mat: M.STONE });
    s.stud(0xfff0f8, 0, 0.04, 0.06, 0.125, 0.125, 0.125, { finish: 1, mat: M.EYE });
  }, M.STONE));
  const m = new T.Mesh(geo, MAT); m.castShadow = true; m.receiveShadow = true;
  const glow = new T.Mesh(once('inciGlow', () => new T.SphereGeometry(0.11, 16, 12)), once('inciGlowMat', () => new T.MeshBasicMaterial({ color: new T.Color(1.25, 1.18, 1.35), transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })));
  glow.position.set(0, 0.04, 0.06);
  g.add(m, glow);
  return g;
}

function bottle(color) {
  const g = new T.Group();
  const glassGeo = once('botGlass', () => geoOf((s) => {
    body(s, 0xdcf8ff, -0.31, 0.64, 0.21, 0.21, [[0, 0.8], [0.1, 1], [0.5, 1], [0.7, 0.46], [0.92, 0.36], [1, 0.44]], { steps: 10, finish: 1, mat: M.EYE });
  }, M.EYE));
  const gm = new T.Mesh(glassGeo, GLASS);
  const liqGeo = once('botLiq_' + color, () => geoOf((s) => {
    body(s, color, -0.27, 0.37, 0.175, 0.175, [[0, 0.82], [0.1, 1], [0.86, 1], [1, 0.03]], { steps: 5 });
  }));
  const lm = new T.Mesh(liqGeo, GLOW);
  const corkGeo = once('botCork', () => geoOf((s) => {
    body(s, 0xa87a48, 0.29, 0.15, 0.078, 0.078, [[0, 1], [1, 1.12]], { steps: 3, mat: M.WOOD });
    s.oval(K.gold, 0.018, 0, 0.28, 0, 0.095, 0.095, { finish: 1, mat: M.METAL });
  }, M.WOOD));
  const cm = new T.Mesh(corkGeo, MAT);
  const halo = new T.Mesh(sphere(), glowMat(color, 0.26));
  halo.scale.setScalar(0.36);
  halo.position.y = -0.06;
  g.add(lm, cm, gm, halo);
  return g;
}

function chest() {
  const g = new T.Group();
  const geo = once('item_sandik', () => {
    const m = new Merge();
    m.add(rbox(0.64, 0.35, 0.42, 0.045), 0x864c28, { p: [0, -0.1, 0], grain: 0.9, mat: M.WOOD });
    m.add(new T.CylinderGeometry(0.21, 0.21, 0.64, 18, 1, false, 0, pi), 0x98582e, { p: [0, 0.08, 0], r: [0, 0, pi / 2], grain: 0.9, mat: M.WOOD });
    for (const x of [-0.24, 0.24]) m.add(rbox(0.068, 0.62, 0.45, 0.02), K.gold, { p: [x, 0, 0], finish: 1, mat: M.METAL });
    m.add(rbox(0.66, 0.06, 0.45, 0.02), K.gold, { p: [0, 0.07, 0], finish: 1, mat: M.METAL });
    m.add(rbox(0.14, 0.14, 0.07, 0.025), K.gold, { p: [0, 0.02, 0.22], finish: 1, mat: M.METAL });
    return m.geo();
  });
  const m = new T.Mesh(geo, MAT); m.castShadow = true; m.receiveShadow = true;
  const gleam = new T.Mesh(sphere(), glowMat(0xffd24a, 0.3));
  gleam.scale.set(0.32, 0.12, 0.24);
  gleam.position.set(0, 0.08, 0.06);
  g.add(m, gleam);
  return g;
}

function letterToken(ch) {
  const g = new T.Group();
  const baseGeo = once('letterMedallion', () => geoOf((s) => {
    s.loft(K.gold, [[-0.055, 0.001, 0.001], [-0.055, 0.31, 0.31], [0.055, 0.31, 0.31], [0.055, 0.001, 0.001]], { n: 32, finish: 1, mat: M.METAL });
  }, M.METAL));
  const m = new T.Mesh(baseGeo, MAT);
  m.rotation.x = pi / 2;
  m.castShadow = true;
  g.add(m);
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const rg = x.createRadialGradient(54, 48, 8, 64, 64, 60);
    rg.addColorStop(0, '#ff4848');
    rg.addColorStop(1, '#9e1414');
    x.fillStyle = rg;
    x.beginPath(); x.arc(64, 64, 60, 0, tau); x.fill();
    x.strokeStyle = '#ffe27a'; x.lineWidth = 6; x.stroke();
    x.fillStyle = '#fff';
    x.font = 'bold 88px Fredoka, Arial, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ch, 64, 68);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const f = new T.Mesh(new T.CircleGeometry(0.245, 32), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    f.position.z = 0.06;
    g.add(f);
  }
  return g;
}

export function itemMesh(k, letter) {
  if (k === 'harf') return letterToken(letter);
  if (k === 'kirmizi') return bottle(0xff3040);
  if (k === 'mavi') return bottle(0x3a7aff);
  if (k === 'sari') return bottle(0xffd23a);
  if (k === 'sandik') return chest();
  if (k === 'inci') return pearlClam();
  const geo = once('item_' + k, () => geoOf(ITEM_BUILD[k]));
  const m = new T.Mesh(geo, MAT);
  m.castShadow = true;
  m.receiveShadow = true;
  const g = new T.Group();
  g.add(m);
  if (k === 'balik') m.rotation.z = pi / 2;
  return g;
}

// ───────── Düşman mermileri ─────────
const PROJ_BUILD = {
  star: (s) => {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * tau + pi / 2; limb(s, 0xff8a3a, [[0, 0, 0, 0.095, 0.042], [cos(a) * 0.25, sin(a) * 0.25, 0, 0.022, 0.015]], { mat: M.STONE }); }
    s.stud(0xffc07a, 0, 0, 0.02, 0.085, 0.085, 0.052, { mat: M.STONE });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * tau; s.stud(0xfff0d0, cos(a) * 0.125, sin(a) * 0.125, 0.042, 0.017, 0.017, 0.012, { finish: 0.8, mat: M.EYE }); }
  },
  ice: (s) => {
    for (let i = 0; i < 6; i++) s.stud(i % 2 ? 0xc2f0ff : 0xe4faff, cos(i * 1.15) * 0.11, sin(i * 2.1) * 0.11, sin(i) * 0.08, 0.17, 0.135, 0.135, { n: 7, m: 4, finish: 1, mat: M.ICE });
  },
  bone: (s) => {
    limb(s, 0xf2ebd4, [[-0.31, 0, 0, 0.054], [0.31, 0, 0, 0.054]], { mat: M.STONE });
    for (const x of [-0.33, 0.33]) for (const y of [-0.062, 0.062]) s.stud(0xf2ebd4, x, y, 0, 0.074, 0.074, 0.074, { mat: M.STONE });
  },
  egg: (s) => {
    body(s, 0xfff6e4, -0.3, 0.63, 0.245, 0.245, [[0, 0.03], [0.15, 0.76], [0.45, 1], [0.8, 0.81], [1, 0.03]], { steps: 10, finish: 0.6, mat: M.EYE });
    for (let i = 0; i < 10; i++) s.stud(0x8c9ac4, cos(i * 2.3) * 0.205, -0.16 + (i % 4) * 0.1, sin(i * 2.3) * 0.205, 0.044, 0.044, 0.022, { mat: M.STONE });
  },
  pbomb: (s) => {
    s.stud(0x363a48, 0, 0, 0, 0.325, 0.315, 0.315, { n: 24, m: 16, finish: 0.88, mat: M.METAL });
    for (let i = 0; i < 14; i++) { const a = i * 2.39996, y = 1 - (i + 0.5) / 7, rr = Math.sqrt(Math.max(0, 1 - y * y)); s.stud(0x70788c, cos(a) * rr * 0.31, y * 0.31, sin(a) * rr * 0.31, 0.052, 0.052, 0.052, { finish: 0.95, mat: M.METAL }); }
    body(s, K.brass, 0.26, 0.08, 0.08, 0.08, [[0, 1], [1, 0.9]], { steps: 2, finish: 1, mat: M.METAL });
    limb(s, 0xc9a26b, [[0, 0.32, 0, 0.022], [0.04, 0.42, 0, 0.016]], { mat: M.CLOTH });
  },
  urchin: (s) => {
    s.stud(0x462458, 0, 0, 0, 0.225, 0.225, 0.225, { finish: 0.4, mat: M.SCALE });
    for (let i = 0; i < 28; i++) {
      const a = i * 2.39996, y = 1 - (i + 0.5) / 14, rr = Math.sqrt(Math.max(0, 1 - y * y));
      limb(s, 0x261438, [[cos(a) * rr * 0.2, y * 0.2, sin(a) * rr * 0.2, 0.036], [cos(a) * rr * 0.44, y * 0.44, sin(a) * rr * 0.44, 0.004]], { n: 6, steps: 3, finish: 0.85, mat: M.EYE });
    }
  },
};

const GLOW_PROJ = {
  fire: [0xff7218, 0xffd64a, 0.32], pearl: [0xfff8fc, 0xffc0ec, 0.27], orb: [0xfff8b8, 0xffe878, 0.22],
};
const glowMat = (c, op = 0.36) => once('gm_' + c + '_' + op, () => new T.MeshBasicMaterial({
  color: new T.Color(c).multiplyScalar(1.6), transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
}));
const sphere = () => once('halo', () => new T.SphereGeometry(1, 20, 14));

export function projMesh(kind, carry) {
  const g = new T.Group();
  if (GLOW_PROJ[kind]) {
    const [core, halo, r] = GLOW_PROJ[kind];
    const m = new T.Mesh(sphere(), once('gc_' + core, () => new T.MeshBasicMaterial({ color: new T.Color(core).multiplyScalar(2.0), toneMapped: false })));
    m.scale.setScalar(r * 0.72);
    const h = new T.Mesh(sphere(), glowMat(halo, 0.38));
    h.scale.setScalar(r * 1.65);
    const w = new T.Mesh(sphere(), once('gcw', () => new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.2, 2.2), toneMapped: false })));
    w.scale.setScalar(r * 0.34);
    g.add(w, m, h);
    return g;
  }
  if (kind === 'bubble') {
    const b = new T.Mesh(sphere(), once('bubbleMat', () => soapBubbleMat(0.46, 2.1)));
    b.scale.setScalar(0.62);
    g.add(b);
    const inner = carry === 'urchin' ? projMesh('urchin') : carry === 'j' ? null : carry ? itemMesh(carry) : null;
    if (inner) { inner.scale.setScalar(carry === 'urchin' ? 0.9 : 0.75); g.add(inner); }
    if (carry === 'j') { const m = new T.Mesh(sphere(), once('jcol', () => new T.MeshStandardMaterial({ color: 0x2f9a8a, roughness: 0.45 }))); m.scale.setScalar(0.25); g.add(m); }
    return g;
  }
  const geo = once('pg_' + kind, () => geoOf(PROJ_BUILD[kind]));
  const m = new T.Mesh(geo, kind === 'ice' ? GLASS : MAT);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  if (kind === 'pbomb') {
    const sp = new T.Mesh(sphere(), once('spark', () => new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.9, 0.6), toneMapped: false })));
    sp.scale.setScalar(0.068);
    sp.position.set(0.04, 0.43, 0);
    sp.name = 'spark';
    g.add(sp);
  }
  return g;
}

// ───────── Animasyonlu GPU Tehlike Gölgelendiricileri ─────────
// 1. Lav birikintisi: koyu volkanik kabuk adacıkları arasında akan kızgın HDR magma nehirleri
const lavaMat = () => once('lavaShader', () => new T.ShaderMaterial({
  uniforms: { uTime: MAT_UNIFORMS.uTime, uUltra: MAT_UNIFORMS.uUltra },
  vertexShader: /* glsl */ `
    uniform float uTime;
    varying vec3 vP;
    varying vec3 vN;
    void main() {
      vec3 pos = position;
      float bub = sin(pos.x * 11.0 + uTime * 3.4) * cos(pos.z * 9.0 - uTime * 2.6);
      pos.y += max(0.0, bub) * 0.03 * smoothstep(0.01, 0.08, pos.y);
      vP = pos;
      vN = normal;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    uniform float uUltra;
    varying vec3 vP;
    varying vec3 vN;
    void main() {
      float t = uTime * 1.4;
      float w1 = sin(vP.x * 9.0 + t + sin(vP.z * 7.0 - t * 0.8));
      float w2 = cos(vP.x * 15.0 - t * 1.3 + vP.z * 12.0);
      float flow = 0.5 + 0.5 * (w1 * 0.6 + w2 * 0.4);
      vec3 crust = vec3(0.24, 0.07, 0.05);
      vec3 magma = vec3(1.85, 0.48, 0.06);
      vec3 hot   = vec3(2.6, 1.95, 0.55);
      vec3 col = mix(crust, magma, smoothstep(0.22, 0.58, flow));
      col = mix(col, hot, smoothstep(0.68, 0.94, flow));
      col *= mix(0.85, 1.15, clamp(uUltra, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
}));

export function lavaMesh() {
  const g = new T.Group();
  const geo = once('lavaGeo', () => geoOf((s) => {
    s.loft(0xff6a1a, [[0, 0.001, 0.001], [0.02, 0.52, 0.44], [0.11, 0.49, 0.41], [0.15, 0.001, 0.001]], { n: 24, steps: 8 });
    for (let i = 0; i < 7; i++) s.stud(0xffd04a, (i / 6 - 0.5) * 0.72, 0.13, sin(i * 2.7) * 0.2, 0.075, 0.045, 0.065);
  }));
  g.add(new T.Mesh(geo, lavaMat()));
  return g;
}

// 2. Hayalet alevi: kıvrılarak yükselen soğuk camgöbeği-zümrüt HDR alev sütunu
const ghostFlameMat = () => once('flameShader', () => new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
  uniforms: { uTime: MAT_UNIFORMS.uTime },
  vertexShader: /* glsl */ `
    uniform float uTime;
    varying vec3 vP;
    void main() {
      vec3 pos = position;
      float h = clamp(pos.y / 1.35, 0.0, 1.0);
      pos.x += sin(uTime * 11.0 + pos.y * 6.0) * 0.065 * h;
      pos.z += cos(uTime * 9.5 + pos.y * 5.0) * 0.055 * h;
      vP = pos;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    varying vec3 vP;
    void main() {
      float h = clamp(vP.y / 1.35, 0.0, 1.0);
      float flick = 0.75 + 0.25 * sin(uTime * 16.0 - vP.y * 10.0 + vP.x * 8.0);
      vec3 core = vec3(1.5, 2.5, 2.2);
      vec3 mid  = vec3(0.35, 1.85, 1.35);
      vec3 tip  = vec3(0.22, 0.75, 1.9);
      vec3 col = mix(core, mid, smoothstep(0.08, 0.52, h));
      col = mix(col, tip, smoothstep(0.55, 1.0, h));
      float a = clamp((1.0 - h * 0.55) * flick, 0.15, 0.96);
      gl_FragColor = vec4(col * flick, a);
    }
  `,
}));

export function flameMesh() {
  const g = new T.Group();
  const geo = once('flameGeo', () => geoOf((s) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * tau;
      limb(s, i % 2 ? 0x7affd0 : 0x3a9aff, [
        [cos(a) * 0.19, 0, sin(a) * 0.19, 0.17],
        [cos(a + 0.65) * 0.13, 0.62, sin(a + 0.65) * 0.13, 0.11],
        [cos(a + 1.3) * 0.05, 1.36 - (i % 3) * 0.12, sin(a + 1.3) * 0.05, 0.005],
      ], { n: 10 });
    }
    s.stud(0xd8fff0, 0, 0.32, 0, 0.16, 0.32, 0.16);
  }));
  g.add(new T.Mesh(geo, ghostFlameMat()));
  return g;
}

// 3. Taş Devlerin dikenli tavanı: meşe gemi omurgası (M.WOOD) + perçinli dövme demir kuşaklar & sivri çelik dikenler (M.METAL)
export function ceilingMesh() {
  const m = new Merge();
  m.add(rbox(16.6, 0.52, 1.64, 0.08), 0x4c3a2c, { p: [0, 0.36, 0], grain: 0.95, mat: M.WOOD });
  m.add(rbox(16.6, 0.14, 1.7, 0.03), 0x2c2e34, { p: [0, 0.1, 0], finish: 0.85, mat: M.METAL });
  for (let i = 0; i < 9; i++) {
    const bx = -8 + i * 2;
    m.add(rbox(0.16, 0.58, 1.74, 0.03), 0x363a42, { p: [bx, 0.36, 0], finish: 0.85, mat: M.METAL });
    m.add(new T.SphereGeometry(0.055, 8, 6), K.steel, { p: [bx, 0.36, 0.88], finish: 1, mat: M.METAL });
  }
  const cone = new T.ConeGeometry(0.165, 0.64, 10);
  for (let i = 0; i < 33; i++) {
    m.add(cone, 0x9aa4b2, { p: [-8 + i * 0.5, -0.22, 0.3 * ((i % 2) * 2 - 1) * 0.5], r: [pi, 0, 0], finish: 1, mat: M.METAL });
  }
  const g = new T.Group();
  g.add(m.mesh());
  return g;
}
