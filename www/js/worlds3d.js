// Beş dünya (Ultra HDR): Liman, Mercan resifi, Korsan adası, Buzul limanı, Hayalet gemi.
// GPU atmosferik gök kubbe + hacimsel bulutlar, GPU Gerstner + normal-haritalı gerçekçi okyanus,
// su altı kostik ışıkları, GPU Kuzey Işıkları, dönen deniz feneri hüzmesi ve PBR platformlar.
import * as T from '../lib/three.module.js';
import { Sculpt, MAT, GLOW, GLASS, K, M, body, limb, rbox, Merge, sin, cos, pi, tau } from './kit.js';
import { MAT_UNIFORMS } from './hero/sculpt.js';
import { waterNormalTexture } from './textures.js';

const COLS = 16;
const rand = (seed) => { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };

// ───────── GPU Atmosferik Gök Kubbe + Hacimsel Bulut + Güneş/Ay + Yıldız Gölgelendiricisi ─────────
function sky(top, mid, bot, {
  sunDir = [0.22, 0.36, -0.9], sunCol = 0xfff4d0, sunSize = 0.9965, halo = 0.42,
  cloudCol = 0xffffff, cloudRim = 0xffe8c0, cloudDens = 0.52, stars = 0, underwater = 0,
} = {}) {
  const g = new T.SphereGeometry(235, 36, 20);
  const sd = new T.Vector3(...sunDir).normalize();
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new T.Color(top) },
      uMid: { value: new T.Color(mid) },
      uBot: { value: new T.Color(bot) },
      uSunDir: { value: sd },
      uSunCol: { value: new T.Color(sunCol) },
      uSunSize: { value: sunSize },
      uHalo: { value: halo },
      uCloudCol: { value: new T.Color(cloudCol) },
      uCloudRim: { value: new T.Color(cloudRim) },
      uCloudDens: { value: cloudDens },
      uStars: { value: stars },
      uUnderwater: { value: underwater },
      uTime: MAT_UNIFORMS.uTime,
      uUltra: MAT_UNIFORMS.uUltra,
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uMid, uBot, uSunDir, uSunCol, uCloudCol, uCloudRim;
      uniform float uSunSize, uHalo, uCloudDens, uStars, uUnderwater, uTime, uUltra;
      varying vec3 vDir;

      float h21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
                   mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { s += vnoise(p) * a; p = p * 2.05 + vec2(17.1, 31.7); a *= 0.5; }
        return s;
      }

      void main() {
        vec3 d = normalize(vDir + vec3(1e-5));
        float y = d.y;
        vec3 col = y > 0.04
          ? mix(uMid, uTop, pow(max(0.0001, min(1.0, (y - 0.04) / 0.58)), 0.72))
          : mix(uMid, uBot, min(1.0, (0.04 - y) / 0.28));

        // Güneş / Ay diski + kontrollü Mie atmosfer halesi (beyaz patlama yapmaz)
        float sd = clamp(dot(d, normalize(uSunDir + vec3(1e-5))), 0.0, 1.0);
        float disc = smoothstep(uSunSize - 0.002, uSunSize + 0.001, sd);
        float glow = pow(max(0.0001, sd), 12.0) * uHalo * 0.58 + pow(max(0.0001, sd), 85.0) * uHalo * 0.85;
        col += uSunCol * (glow + disc * 1.42);

        // Su altı kostik parıltısı (Mercan Resifi)
        if (uUnderwater > 0.5 && y > 0.05) {
          vec2 cp = d.xz / max(y + 0.15, 0.2) * 2.2;
          float c1 = fbm(cp + vec2(uTime * 0.18, -uTime * 0.12));
          float c2 = fbm(cp * 1.7 - vec2(uTime * 0.14, uTime * 0.2));
          float caust = pow(max(0.0001, 1.0 - abs(c1 - c2) * 2.4), 4.2);
          col += vec3(0.22, 0.72, 0.88) * caust * smoothstep(0.05, 0.55, y) * 0.42 * clamp(uUltra, 0.25, 1.0);
        }

        // Gece yıldızları (Hayalet Gemi)
        if (uStars > 0.5 && y > 0.06) {
          vec2 suv = d.xz / max(y + 0.25, 0.25) * 90.0;
          vec2 cell = floor(suv);
          float rnd = h21(cell);
          if (rnd > 0.986) {
            float tw = 0.55 + 0.45 * sin(uTime * (2.5 + rnd * 5.0) + rnd * 60.0);
            float dist = length(fract(suv) - 0.5);
            float star = smoothstep(0.32, 0.04, dist) * tw * smoothstep(0.06, 0.28, y);
            col += vec3(0.85, 0.92, 1.15) * star * 1.05;
          }
        }

        // Prosedürel hacimsel sürüklenen bulut katmanı (derin gölgeli, patlamasız)
        if (uCloudDens > 0.01 && y > 0.03) {
          vec2 cuv = d.xz / max(y + 0.14, 0.14) * 1.35 + vec2(uTime * 0.022, uTime * 0.009);
          float n = fbm(cuv);
          float n2 = fbm(cuv * 2.1 + vec2(3.4, -2.1) + uTime * 0.012);
          float cMask = smoothstep(1.0 - uCloudDens, 1.0 - uCloudDens + 0.28, n * 0.72 + n2 * 0.28);
          float horizonFade = smoothstep(0.03, 0.22, y) * (1.0 - smoothstep(0.78, 0.98, y));
          float silver = pow(max(0.0001, sd), 6.0);
          vec3 cCol = mix(uCloudCol * (0.64 + 0.30 * n2), uCloudRim * 1.02, silver * 0.58 + smoothstep(0.55, 0.95, n2) * 0.22);
          col = mix(col, cCol, cMask * horizonFade * 0.76);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const m = new T.Mesh(g, mat);
  m.renderOrder = -10;
  m.position.set(8, 0, 0);
  return m;
}

// ───────── GPU Gerçekçi Okyanus Suyu (Gerstner dalga + çift normal harita + Fresnel + kontrollü güneş pırıltısı) ─────────
function sea(deepCol, shallowCol, y, {
  z0 = -1.2, depth = 135, width = 280, amp = 0.22,
  sunDir = [-0.28, 0.48, -0.82], sunCol = 0xffe4a0, skyCol = 0x4e96d4, fogCol = 0x6cb0e0, fogNear = 40, fogFar = 160,
} = {}) {
  const g = new T.PlaneGeometry(width, depth, 110, 48);
  g.rotateX(-pi / 2);
  g.translate(8, y, z0 - depth / 2);
  const wn = waterNormalTexture();
  const mat = new T.ShaderMaterial({
    uniforms: {
      tNormal: { value: wn },
      uTime: MAT_UNIFORMS.uTime,
      uUltra: MAT_UNIFORMS.uUltra,
      uAmp: { value: amp },
      uDeep: { value: new T.Color(deepCol) },
      uShallow: { value: new T.Color(shallowCol) },
      uSky: { value: new T.Color(skyCol) },
      uSunCol: { value: new T.Color(sunCol) },
      uSunDir: { value: new T.Vector3(...sunDir).normalize() },
      uFogCol: { value: new T.Color(fogCol) },
      uFogNear: { value: fogNear },
      uFogFar: { value: fogFar },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uAmp;
      varying vec3 vWorldP;
      varying float vCrest;
      varying float vFogD;
      void main() {
        vec3 p = position;
        float t = uTime;
        float w1 = sin(p.x * 0.34 + t * 1.45 + p.z * 0.14);
        float w2 = sin(p.z * 0.52 - t * 1.15 + p.x * 0.18) * 0.65;
        float w3 = sin((p.x - p.z) * 0.78 + t * 2.2) * 0.3;
        float dy = (w1 + w2 + w3) * uAmp;
        p.y += dy;
        p.x += cos(p.x * 0.34 + t * 1.45) * uAmp * 0.32;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldP = wp.xyz;
        vCrest = clamp((w1 + w2) * 0.35 + 0.45, 0.0, 1.0);
        vec4 mv = viewMatrix * wp;
        vFogD = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tNormal;
      uniform float uTime, uUltra, uFogNear, uFogFar;
      uniform vec3 uDeep, uShallow, uSky, uSunCol, uSunDir, uFogCol;
      varying vec3 vWorldP;
      varying float vCrest;
      varying float vFogD;

      void main() {
        float t = uTime;
        vec2 uv1 = vWorldP.xz * 0.052 + vec2(t * 0.032, t * 0.018);
        vec2 uv2 = vWorldP.xz * 0.115 - vec2(t * 0.026, -t * 0.038);
        vec3 n1 = texture2D(tNormal, uv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(tNormal, uv2).rgb * 2.0 - 1.0;
        float rip = mix(0.28, 0.72, clamp(uUltra, 0.0, 1.0));
        vec3 N = normalize(vec3((n1.x + n2.x * 0.7) * rip, 1.0, (n1.y + n2.y * 0.7) * rip));

        vec3 V = normalize(cameraPosition - vWorldP + vec3(1e-5));
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fres = 0.04 + 0.96 * pow(max(0.0001, 1.0 - ndv), 4.5);

        // Derinlik ve dalga tepesi zengin turkuaz alt-yüzey saçılımı (SSS)
        float distFade = smoothstep(-2.0, -55.0, vWorldP.z);
        vec3 waterCol = mix(uShallow, uDeep, clamp(distFade * 0.75 + (1.0 - vCrest) * 0.25, 0.0, 1.0));
        waterCol += uShallow * pow(max(0.0001, vCrest), 3.0) * 0.20;

        // Gökyüzü Fresnel yansıması (derin su rengini boğmadan)
        vec3 reflCol = mix(uSky * 0.68, uSky * 0.95, clamp(fres, 0.0, 1.0));
        vec3 col = mix(waterCol, reflCol, clamp(fres * 0.65, 0.0, 0.74));

        // Güneş / Ay pırıltı yolu (keskin ama beyaz patlatmayan kıvılcım)
        vec3 L = normalize(uSunDir + vec3(1e-5));
        vec3 H = normalize(L + V + vec3(1e-5));
        float specTight = pow(max(0.0001, dot(N, H)), 240.0);
        float specBroad = pow(max(0.0001, dot(N, H)), 28.0);
        col += uSunCol * (specTight * 1.65 * clamp(uUltra, 0.35, 1.0) + specBroad * 0.16);

        // Dalga tepelerinde ince deniz köpüğü danteli
        float foamN = texture2D(tNormal, vWorldP.xz * 0.16 + vec2(t * 0.02, 0.0)).b;
        float foam = smoothstep(0.72, 0.92, vCrest * 0.65 + foamN * 0.45) * smoothstep(-65.0, -2.0, vWorldP.z);
        col = mix(col, vec3(0.76, 0.88, 0.95), foam * 0.34);

        // Sahne sisiyle kusursuz kaynaşma
        float fogF = smoothstep(uFogNear, uFogFar, vFogD);
        col = mix(col, uFogCol, fogF);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const m = new T.Mesh(g, mat);
  m.receiveShadow = false;
  return m;
}

// ───────── Ortak yüksek detaylı sahne parçaları ─────────
function boat(m, x, y, z, s, hull = 0x8a4b2a, sail = 0xfff8ea, stripe = 0xd83a32) {
  m.add(rbox(3.1 * s, 0.72 * s, 1.06 * s, 0.28 * s), hull, { p: [x, y, z], grain: 0.9, mat: M.WOOD });
  m.add(rbox(3.2 * s, 0.14 * s, 1.1 * s, 0.05 * s), stripe, { p: [x, y + 0.29 * s, z], mat: M.WOOD });
  m.add(rbox(0.8 * s, 0.35 * s, 0.85 * s, 0.06 * s), hull, { p: [x - 0.9 * s, y + 0.42 * s, z], mat: M.WOOD });
  // Pupa feneri ve baş cıvadra
  m.add(new T.CylinderGeometry(0.03 * s, 0.05 * s, 1.1 * s, 8), 0x5a3a22, { p: [x + 1.85 * s, y + 0.4 * s, z], r: [0, 0, -1.2], mat: M.WOOD });
  m.add(new T.CylinderGeometry(0.065 * s, 0.075 * s, 3.6 * s, 10), 0x5a3a22, { p: [x, y + 2.0 * s, z], mat: M.WOOD });
  m.add(new T.CylinderGeometry(0.035 * s, 0.035 * s, 1.7 * s, 8), 0x5a3a22, { p: [x + 0.75 * s, y + 0.9 * s, z], r: [0, 0, pi / 2], mat: M.WOOD });
  m.add(new T.ConeGeometry(1.25 * s, 2.75 * s, 4, 1), sail, { p: [x + 0.58 * s, y + 2.15 * s, z], r: [0, pi / 2, 0], s: [0.1, 1, 1], grain: 0.8, mat: M.CLOTH });
  m.add(new T.ConeGeometry(0.55 * s, 1.6 * s, 3, 1), sail, { p: [x - 0.32 * s, y + 2.05 * s, z], r: [0, -pi / 2, 0], s: [0.08, 1, 1], grain: 0.8, mat: M.CLOTH });
}

function house(m, glowM, x, y, z, w, h, col, roof) {
  m.add(rbox(w, h, 2.2, 0.06), col, { p: [x, y + h / 2, z], mat: M.STONE });
  m.add(new T.ConeGeometry(w * 0.8, 1.35, 4, 1), roof, { p: [x, y + h + 0.65, z], r: [0, pi / 4, 0], s: [1, 1, 0.75], mat: M.WOOD });
  // Baca
  m.add(rbox(0.35, 0.9, 0.35, 0.04), 0x6a5a52, { p: [x + w * 0.25, y + h + 0.9, z - 0.2], mat: M.STONE });
  for (let i = 0; i < Math.floor(w / 1.2); i++) {
    const wx = x - w / 2 + 0.7 + i * 1.2, wy = y + h * 0.6;
    m.add(rbox(0.46, 0.56, 0.08, 0.03), 0x4a382a, { p: [wx, wy, z + 1.09], mat: M.WOOD });
    glowM.add(rbox(0.34, 0.44, 0.04, 0.02), 0xffe49c, { p: [wx, wy, z + 1.13] });
  }
}

function palm(x, y, z, h, lean = 0.3) {
  const pts = [];
  for (let i = 0; i <= 9; i++) { const t = i / 9; pts.push([x + sin(t * 1.45) * lean * h * 0.42, y + t * h, z, 0.3 - t * 0.13]); }
  const s = new Sculpt();
  s.mat = M.WOOD;
  limb(s, 0x8c683e, pts, { n: 12, mat: M.WOOD });
  for (let i = 0; i < 9; i++) s.oval(0x644828, 0.034, pts[i][0], pts[i][1], z, 0.27 - i * 0.012, 0.035, { mat: M.WOOD });
  const top = pts[9];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau;
    limb(s, i % 2 ? 0x3ea438 : 0x2d862e, [
      [top[0], top[1], top[2], 0.22, 0.042],
      [top[0] + cos(a) * 1.7, top[1] + 0.45, top[2] + sin(a) * 1.15, 0.38, 0.032],
      [top[0] + cos(a) * 2.95, top[1] - 0.85, top[2] + sin(a) * 1.9, 0.02, 0.01],
    ], { n: 8, mat: M.FIN });
  }
  for (let i = 0; i < 4; i++) s.stud(0x5e3e22, top[0] + cos(i * 1.6) * 0.26, top[1] - 0.22, top[2] + sin(i * 1.6) * 0.26 + 0.08, 0.17, 0.18, 0.17, { mat: M.WOOD });
  return s.geo();
}

// ───────── Platform stilleri (doygun derin PBR renkler, sıfır pastel/beyaz patlama) ─────────
const PLAT = {
  liman(m, gM, x, y, end, tur, r) {
    for (let i = 0; i < 3; i++) {
      const sh = 0.84 + r() * 0.24;
      m.add(rbox(0.315, 0.165, 1.72, 0.035), 0x7a4620, { p: [x + 0.17 + i * 0.33, y - 0.082, 0], grain: 0.95, mat: M.WOOD, shade: () => sh });
    }
    m.add(rbox(1.0, 0.25, 0.24, 0.04), 0x482814, { p: [x + 0.5, y - 0.27, 0.68], grain: 0.95, mat: M.WOOD });
    m.add(rbox(1.0, 0.25, 0.24, 0.04), 0x482814, { p: [x + 0.5, y - 0.27, -0.68], grain: 0.95, mat: M.WOOD });
    for (const bx of [0.24, 0.76]) {
      m.add(rbox(0.11, 0.2, 0.04, 0.015), 0x363c46, { p: [x + bx, y - 0.27, 0.8], finish: 0.85, mat: M.METAL });
      m.add(new T.SphereGeometry(0.036, 8, 6), K.steel, { p: [x + bx, y - 0.27, 0.83], finish: 1, mat: M.METAL });
    }
    if (end) {
      const px = x + (end < 0 ? 0.12 : 0.88);
      m.add(new T.CylinderGeometry(0.165, 0.175, 0.74, 14), 0x543218, { p: [px, y - 0.2, 0.7], grain: 0.95, mat: M.WOOD });
      m.add(new T.CylinderGeometry(0.175, 0.175, 0.07, 14), 0x3a404a, { p: [px, y + 0.14, 0.7], finish: 0.9, mat: M.METAL });
      m.add(new T.TorusGeometry(0.175, 0.046, 7, 16), 0xa87c42, { p: [px, y - 0.14, 0.7], r: [pi / 2, 0, 0], mat: M.CLOTH });
    }
  },
  resif(m, gM, x, y, end, tur, r) {
    const cols = [0xb82848, 0xd44c24, 0x7e2898, 0x188c78];
    const col = cols[Math.floor(r() * cols.length)];
    m.add(rbox(1.04, 0.5, 1.64, 0.2), 0x524662, { p: [x + 0.5, y - 0.25, 0], grain: 0.95, mat: M.STONE, shade: (px, py) => 0.72 + py * 0.55 });
    for (let i = 0; i < 3; i++) m.add(new T.SphereGeometry(0.12 + r() * 0.1, 12, 8), col, { p: [x + 0.15 + r() * 0.7, y + 0.02, 0.45 + r() * 0.35], grain: 0.5, mat: M.STONE });
    if (r() < 0.48) {
      const bx = x + 0.2 + r() * 0.6;
      for (let i = 0; i < 4; i++) m.add(new T.CylinderGeometry(0.022, 0.052, 0.36 + r() * 0.22, 7), 0xc83258, { p: [bx + (r() - 0.5) * 0.22, y + 0.15, -0.4 + (r() - 0.5) * 0.3], r: [(r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8], mat: M.STONE });
      if (r() < 0.5) gM.add(new T.SphereGeometry(0.05, 8, 6), 0x28d8b4, { p: [bx, y + 0.04, 0.68] });
    }
  },
  ada(m, gM, x, y, end, tur, r) {
    for (let i = 0; i < 3; i++) {
      const z = -0.55 + i * 0.55;
      m.add(new T.CylinderGeometry(0.175, 0.175, 1.02, 12), i % 2 ? 0x9c722a : 0xb28436, { p: [x + 0.5, y - 0.17, z], r: [0, 0, pi / 2], grain: 0.75, mat: M.WOOD });
      m.add(new T.TorusGeometry(0.18, 0.024, 5, 14), 0x62441e, { p: [x + 0.25, y - 0.17, z], r: [0, pi / 2, 0], mat: M.CLOTH });
      m.add(new T.TorusGeometry(0.18, 0.024, 5, 14), 0x62441e, { p: [x + 0.75, y - 0.17, z], r: [0, pi / 2, 0], mat: M.CLOTH });
    }
    m.add(rbox(1.0, 0.11, 0.13, 0.03), 0x683e18, { p: [x + 0.5, y - 0.38, 0.82], mat: M.WOOD });
    if (end && r() < 0.82) {
      const s = new Sculpt(); s.mat = M.FIN;
      for (let i = 0; i < 3; i++) limb(s, 0x227c24, [[x + 0.5, y - 0.05, 0.5, 0.08, 0.02], [x + 0.5 + end * (0.4 + i * 0.12), y + 0.2 - i * 0.15, 0.55 - i * 0.3, 0.145, 0.015], [x + 0.5 + end * (0.82 + i * 0.1), y - 0.26, 0.6 - i * 0.4, 0.01, 0.005]], { n: 7, mat: M.FIN });
      m.list.push(s.geo());
    }
  },
  buzul(m, gM, x, y, end, tur, r) {
    const ice = tur === 2 ? 0x3888c4 : 0x52a0d6;
    m.add(rbox(1.04, 0.48, 1.66, 0.12), ice, { p: [x + 0.5, y - 0.26, 0], finish: tur === 2 ? 1 : 0.75, grain: 0.25, mat: M.ICE, shade: (px, py) => 0.80 + py * 0.38 });
    if (tur !== 2) m.add(rbox(1.06, 0.14, 1.7, 0.07), 0x9ac0da, { p: [x + 0.5, y - 0.04, 0], grain: 0.45, mat: M.STONE, shade: () => 0.92 + r() * 0.08 });
    for (let i = 0; i < 2; i++) if (r() < 0.65) {
      m.add(new T.ConeGeometry(0.065 + r() * 0.05, 0.34 + r() * 0.38, 7), 0x6cb8e4, { p: [x + 0.2 + i * 0.55 + r() * 0.2, y - 0.64, 0.68], r: [pi, 0, 0], finish: 0.95, mat: M.ICE });
    }
  },
  hayalet(m, gM, x, y, end, tur, r) {
    for (let i = 0; i < 3; i++) {
      const sh = 0.72 + r() * 0.28;
      m.add(rbox(0.315, 0.165, 1.72, 0.035), 0x342a40, { p: [x + 0.17 + i * 0.33, y - 0.08 - (r() < 0.2 ? 0.03 : 0), (r() - 0.5) * 0.06], r: [0, 0, (r() - 0.5) * 0.05], grain: 0.95, mat: M.WOOD, shade: () => sh });
    }
    m.add(rbox(1.0, 0.23, 0.22, 0.04), 0x201828, { p: [x + 0.5, y - 0.27, 0.7], grain: 0.95, mat: M.WOOD });
    m.add(new T.SphereGeometry(0.032, 8, 6), 0x5c6270, { p: [x + 0.5, y - 0.27, 0.82], finish: 0.9, mat: M.METAL });
    if (r() < 0.5) gM.add(new T.SphereGeometry(0.08, 8, 6), 0x2cd868, { p: [x + 0.15 + r() * 0.7, y - 0.02, 0.65], s: [1.5, 0.4, 1] });
    if (end) for (let i = 0; i < 4; i++) m.add(new T.TorusGeometry(0.065, 0.02, 6, 12), 0x5e6674, { p: [x + (end < 0 ? 0.1 : 0.9), y - 0.4 - i * 0.105, 0.76], r: [0, i % 2 ? pi / 2 : 0, 0], finish: 0.95, mat: M.METAL });
  },
};

// ───────── Beş Dünya ─────────
function liman(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x164ea4, 0x4e9ee0, 0x3276b8, { sunDir: [0.25, 0.36, -0.9], sunCol: 0xffe098, halo: 0.34, cloudCol: 0xd0dcec, cloudRim: 0xffd8a4, cloudDens: 0.48 }));
  root.add(sea(0x0c3e72, 0x1874a8, -0.4, { sunDir: [0.25, 0.36, -0.9], sunCol: 0xffdc92, skyCol: 0x4e94d4, fogCol: 0x62a4d6, fogNear: 44, fogFar: 170 }));
  const m = new Merge(), gM = new Merge();
  const cols = [0xc6984a, 0xc25438, 0x4882b4, 0xc8beac, 0x629648];
  for (let i = 0; i < 12; i++) house(m, gM, -40 + i * 7 + R() * 2, -0.4, -60 - R() * 6, 3 + R() * 2.5, 3 + R() * 4, cols[i % 5], i % 2 ? 0x98301c : 0x2e3e5e);
  m.add(rbox(104, 1.1, 11, 0.2), 0x5c6068, { p: [8, -0.6, -62], mat: M.STONE });
  const lx = -12, lz = -24;
  m.add(new T.DodecahedronGeometry(3.3, 1), 0x565a62, { p: [lx, -1, lz], s: [1.45, 0.85, 1.25], mat: M.STONE });
  for (let i = 0; i < 6; i++) m.add(new T.CylinderGeometry(1.12 - i * 0.08, 1.2 - i * 0.08, 1.62, 24), i % 2 ? 0xdad4c8 : 0xb8241e, { p: [lx, 1.2 + i * 1.6, lz], mat: M.STONE });
  m.add(new T.CylinderGeometry(1.05, 1.0, 0.25, 20), 0x2a303a, { p: [lx, 10.55, lz], finish: 0.9, mat: M.METAL });
  m.add(new T.CylinderGeometry(0.86, 0.86, 1.25, 18), 0x1c2e4a, { p: [lx, 11.3, lz], finish: 1, mat: M.EYE });
  m.add(new T.ConeGeometry(1.15, 1.25, 18), 0xb8241e, { p: [lx, 12.55, lz], mat: M.METAL });
  gM.add(new T.SphereGeometry(0.52, 14, 10), 0xf4c854, { p: [lx, 11.3, lz] });
  const beamG = new T.Group();
  beamG.position.set(lx, 11.3, lz);
  const coneGeo = new T.ConeGeometry(3.6, 32, 24, 1, true);
  coneGeo.translate(0, -16, 0);
  coneGeo.rotateZ(pi / 2);
  const beamMat = new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.08, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const b1 = new T.Mesh(coneGeo, beamMat), b2 = new T.Mesh(coneGeo, beamMat);
  b2.rotation.y = pi;
  beamG.add(b1, b2);
  root.add(beamG);
  upd.push((t) => { beamG.rotation.y = t * 0.55; });

  for (let i = 0; i < 10; i++) m.add(new T.CylinderGeometry(0.26, 0.29, 4, 12), 0x543218, { p: [-20 + i * 5, -1, -6], grain: 0.95, mat: M.WOOD });
  for (const [x, z, h] of [[-3, -1.6, 1], [-4.2, -1.2, 2], [-2.4, 0.6, 1], [18.6, -1.4, 2], [19.8, 0.4, 1], [17.8, 0.9, 1]]) {
    for (let k = 0; k < h; k++) {
      m.add(rbox(1, 1, 1, 0.06), k % 2 ? 0x8a542a : 0x7e4a22, { p: [x, 1.5 + k, z], grain: 0.95, mat: M.WOOD });
      m.add(rbox(1.04, 0.12, 1.04, 0.02), 0x462814, { p: [x, 1.12 + k, z], mat: M.WOOD });
      m.add(rbox(1.04, 0.12, 1.04, 0.02), 0x462814, { p: [x, 1.88 + k, z], mat: M.WOOD });
    }
  }
  for (const [x, z] of [[-1.8, 1.1], [17.9, -0.4]]) {
    m.add(new T.CylinderGeometry(0.42, 0.46, 1.12, 16), 0x6c3e1e, { p: [x, 1.56, z], grain: 0.95, mat: M.WOOD });
    for (const dy of [-0.3, 0.3]) m.add(new T.TorusGeometry(0.45, 0.028, 6, 18), 0x2e323c, { p: [x, 1.56 + dy, z], r: [pi / 2, 0, 0], finish: 0.9, mat: M.METAL });
  }
  for (const x of [-1.25, COLS + 1.25]) {
    m.add(rbox(0.5, 0.65, 0.5, 0.06), 0x222630, { p: [x, 11.4, 0.1], finish: 0.9, mat: M.METAL });
    m.add(new T.ConeGeometry(0.42, 0.35, 6), 0x222630, { p: [x, 11.9, 0.1], finish: 0.9, mat: M.METAL });
    gM.add(new T.SphereGeometry(0.18, 12, 8), 0xf0a832, { p: [x, 11.38, 0.1] });
  }
  root.add(m.mesh(MAT, false));
  if (gM.list.length) root.add(gM.mesh(GLOW, false));

  for (let i = 0; i < 4; i++) {
    const bm = new Merge();
    boat(bm, 0, 0, 0, 1 + R() * 0.6, [0x6e3618, 0x1c4480, 0xc4b8a4, 0x226034][i], 0xdfd4be, [0xb8221c, 0xcfd6e0, 0x1c4480, 0xdc9414][i]);
    const b = bm.mesh(MAT, false);
    const bx = [-22, 30, -32, 38][i], bz = [-18, -22, -40, -34][i];
    b.position.set(bx, 0, bz);
    b.rotation.y = R() * 0.6 - 0.3;
    root.add(b);
    const ph = R() * 6;
    upd.push((t) => { b.position.y = sin(t * 1.1 + ph) * 0.22; b.rotation.z = sin(t * 0.9 + ph) * 0.055; });
  }
  const gullGeo = (() => {
    const s = new Sculpt(); s.mat = M.CLOTH;
    limb(s, 0xdad6ce, [[-0.65, 0.1, 0, 0.04], [-0.25, 0.18, 0, 0.06], [0, 0, 0, 0.08], [0.25, 0.18, 0, 0.06], [0.65, 0.1, 0, 0.04]], { n: 6 });
    return s.geo();
  })();
  for (let i = 0; i < 5; i++) {
    const gull = new T.Mesh(gullGeo, MAT);
    root.add(gull);
    const rad = 18 + i * 5, spd = 0.22 + i * 0.04, ph = i * 1.4, baseY = 17 + i * 2.2;
    upd.push((t) => {
      const a = t * spd + ph;
      gull.position.set(8 + cos(a) * rad, baseY + sin(t * 1.8 + ph) * 0.8, -28 + sin(a) * 10);
      gull.rotation.y = -a;
      gull.scale.y = 0.6 + 0.5 * sin(t * 5.5 + ph);
    });
  }
  return { root, upd, fog: [0x62a4d6, 46, 175], hemi: [0x90c6f0, 0x4c3422, 0.52], sun: [0xffe8c0, 1.72, [-6, 15, 10]], rim: [0x4ca4ee, 0.65, [10, 8, -14]], amb: 0.06 };
}

function resif(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x041630, 0x0c5272, 0x062038, { sunDir: [-0.15, 0.85, -0.5], sunCol: 0x48c4dc, halo: 0.36, cloudDens: 0, underwater: 1 }));
  const sandGeo = new T.PlaneGeometry(260, 140, 44, 24);
  sandGeo.rotateX(-pi / 2);
  sandGeo.translate(8, -0.05, -70);
  const sandMat = new T.ShaderMaterial({
    uniforms: {
      tNormal: { value: waterNormalTexture() },
      uTime: MAT_UNIFORMS.uTime,
      uUltra: MAT_UNIFORMS.uUltra,
      uFogCol: { value: new T.Color(0x0e4664) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vW;
      varying float vD;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vD = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tNormal;
      uniform float uTime, uUltra;
      uniform vec3 uFogCol;
      varying vec3 vW;
      varying float vD;
      void main() {
        float t = uTime * 0.14;
        float c1 = texture2D(tNormal, vW.xz * 0.08 + vec2(t, t * 0.7)).b;
        float c2 = texture2D(tNormal, vW.xz * 0.11 - vec2(t * 0.8, -t * 0.9)).b;
        float caust = pow(max(0.0001, 1.0 - abs(c1 - c2) * 2.6), 4.2) * clamp(uUltra, 0.2, 1.0);
        vec3 sand = vec3(0.62, 0.50, 0.30) * (0.86 + 0.14 * sin(vW.x * 0.6) * cos(vW.z * 0.7));
        vec3 col = sand * vec3(0.32, 0.68, 0.80) + vec3(0.24, 0.74, 0.88) * caust * 0.52;
        col = mix(col, uFogCol, smoothstep(18.0, 92.0, vD));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  root.add(new T.Mesh(sandGeo, sandMat));

  const m = new Merge(), gM = new Merge();
  const cc = [0xc22848, 0xdc5024, 0x8228a8, 0x18947c, 0xd88e14];
  for (let i = 0; i < 44; i++) {
    const x = -40 + R() * 96, z = -6 - R() * 50, col = cc[i % 5];
    if (i % 3 === 0) {
      for (let j = 0; j < 6; j++) m.add(new T.CylinderGeometry(0.055, 0.145, 1.3 + R() * 1.5, 7), col, { p: [x + (R() - 0.5), 0.65, z + (R() - 0.5)], r: [(R() - 0.5) * 0.9, 0, (R() - 0.5) * 0.9], mat: M.STONE });
    } else {
      m.add(new T.DodecahedronGeometry(0.65 + R() * 1.35, 1), col, { p: [x, 0, z], s: [1, 0.6 + R() * 0.5, 1], grain: 0.9, mat: M.STONE });
    }
    if (i % 5 === 0) gM.add(new T.SphereGeometry(0.22, 10, 8), i % 2 ? 0x24d4b0 : 0xc83898, { p: [x, 0.85, z] });
  }
  m.add(rbox(22, 6, 7, 1.5), 0x382820, { p: [-14, 1.5, -38], r: [0, 0.3, 0.25], grain: 0.95, mat: M.WOOD });
  m.add(new T.CylinderGeometry(0.35, 0.42, 17, 10), 0x2a1c16, { p: [-10, 6.2, -36], r: [0, 0, -0.6], mat: M.WOOD });
  for (const [x, z] of [[-2.6, -1.2], [-3.4, 0.5], [18.4, -0.8], [19.2, 1], [-4.6, -2.5], [20.5, -2.4]]) {
    m.add(new T.DodecahedronGeometry(0.85 + R() * 0.5, 1), 0x524662, { p: [x, 1.2, z], s: [1, 0.85 + R() * 0.6, 1], grain: 0.95, mat: M.STONE });
  }
  root.add(m.mesh(MAT, false));
  if (gM.list.length) root.add(gM.mesh(GLOW, false));

  const rayMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
    uniforms: { uTime: MAT_UNIFORMS.uTime },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv;
      void main() {
        float x = sin(vUv.x * 3.14159);
        float y = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float shimmer = 0.72 + 0.28 * sin(vUv.x * 14.0 + uTime * 1.4 + vUv.y * 5.0);
        float a = x * x * y * shimmer * 0.08;
        gl_FragColor = vec4(vec3(0.28, 0.78, 0.98) * a * 1.35, a);
      }
    `,
  });
  for (let i = 0; i < 8; i++) {
    const ray = new T.Mesh(new T.PlaneGeometry(2.6 + R() * 2.2, 42), rayMat);
    ray.position.set(-14 + i * 5.8 + R() * 2.5, 14, -9 - R() * 14);
    ray.rotation.z = 0.34;
    root.add(ray);
    const ph = R() * 6;
    upd.push((t) => { ray.rotation.z = 0.34 + sin(t * 0.35 + ph) * 0.045; });
  }
  for (let i = 0; i < 18; i++) {
    const s = new Sculpt(); s.mat = M.FIN;
    const h = 3.2 + R() * 5.2;
    const pts = [];
    for (let j = 0; j <= 7; j++) pts.push([sin(j) * 0.22, j * h / 7, 0, 0.1 * (1 - j / 8) + 0.01, 0.024]);
    limb(s, i % 2 ? 0x1a7c32 : 0x2ca242, pts, { n: 7, mat: M.FIN });
    const w = new T.Mesh(s.geo(), MAT);
    w.position.set(i < 9 ? -1.5 - R() * 10 : 17.5 + R() * 10, 0.5, -1 - R() * 12);
    root.add(w);
    const ph = R() * 6;
    upd.push((t) => { w.rotation.z = sin(t * 1.25 + ph) * 0.13; w.rotation.x = sin(t * 0.85 + ph) * 0.08; });
  }
  const fishGeo = (() => {
    const s = new Sculpt(); s.mat = M.SCALE;
    body(s, 0xe8a814, -0.3, 0.6, 0.125, 0.065, [[0, 0.03], [0.4, 1], [1, 0.03]], { steps: 6, finish: 0.6, mat: M.SCALE });
    limb(s, 0x1858b4, [[0, -0.3, 0, 0.02, 0.01], [0, -0.46, 0, 0.15, 0.01]], { mat: M.FIN });
    return s.geo();
  })();
  const school = new T.Group();
  for (let i = 0; i < 20; i++) { const f = new T.Mesh(fishGeo, MAT); f.rotation.z = pi / 2; f.position.set(R() * 6.5, R() * 3.2, R() * 3.2); school.add(f); }
  root.add(school);
  upd.push((t) => { school.position.set(-30 + ((t * 3.2) % 80), 9 + sin(t * 0.55) * 1.5, -14); });
  return { root, upd, fog: [0x0e4664, 20, 94], hemi: [0x46b8dc, 0x103044, 0.54], sun: [0x8adcf0, 1.50, [-4, 16, 9]], rim: [0x22d8b4, 0.78, [10, 6, -12]], amb: 0.08, bubbles: true };
}

function ada(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x281458, 0xc84824, 0xdf7e38, { sunDir: [-0.22, 0.14, -0.96], sunCol: 0xffa634, sunSize: 0.994, halo: 0.44, cloudCol: 0xb65242, cloudRim: 0xffb250, cloudDens: 0.50 }));
  root.add(sea(0x102a54, 0x1e527e, -0.4, { sunDir: [-0.22, 0.14, -0.96], sunCol: 0xffa838, skyCol: 0xc85c34, fogCol: 0xb8643c, fogNear: 44, fogFar: 175 }));
  const m = new Merge(), gM = new Merge();
  m.add(new T.SphereGeometry(14, 24, 12), 0xc49448, { p: [-20, -10, -30], s: [1.4, 0.9, 1], mat: M.STONE });
  m.add(new T.SphereGeometry(12, 24, 12), 0xb8863c, { p: [36, -8, -34], s: [1.5, 0.9, 1], mat: M.STONE });
  m.add(new T.DodecahedronGeometry(5.2, 1), 0x645a52, { p: [44, 2, -40], s: [1, 1.3, 1], mat: M.STONE });
  for (const [x, z] of [[-3.2, -1.5], [-5, 0.5], [19.5, -1.4], [21, 0.8]]) m.add(new T.SphereGeometry(1.5, 14, 8), 0xc49448, { p: [x, 0.6, z], s: [1.2, 0.6, 1], mat: M.STONE });
  m.add(rbox(1.45, 0.82, 0.92, 0.08), 0x6c3818, { p: [18.6, 1.4, 1.1], r: [0, -0.3, 0], grain: 0.9, mat: M.WOOD });
  m.add(rbox(1.5, 0.12, 0.98, 0.03), K.gold, { p: [18.6, 1.62, 1.1], r: [0, -0.3, 0], finish: 1, mat: M.METAL });
  gM.add(new T.SphereGeometry(0.16, 10, 8), 0xf0aa28, { p: [18.6, 1.78, 1.1] });
  for (const x of [-0.45, COLS + 0.45]) {
    m.add(new T.CylinderGeometry(0.24, 0.16, 0.55, 10), 0x482c16, { p: [x, 12.2, 0.65], mat: M.WOOD });
    m.add(new T.TorusGeometry(0.22, 0.035, 6, 14), K.brass, { p: [x, 12.42, 0.65], r: [pi / 2, 0, 0], finish: 1, mat: M.METAL });
    gM.add(new T.ConeGeometry(0.19, 0.56, 10), 0xe86410, { p: [x, 12.74, 0.65] });
    gM.add(new T.SphereGeometry(0.13, 10, 8), 0xf2b428, { p: [x, 12.6, 0.65] });
  }
  root.add(m.mesh(MAT, false));
  if (gM.list.length) root.add(gM.mesh(GLOW, false));

  for (const [x, z, h, l] of [[-3, -2, 7, 0.4], [-7, -6, 9, -0.3], [19, -2.5, 8, -0.4], [24, -7, 10, 0.3], [-14, -12, 10, 0.2], [30, -14, 9, -0.2]]) {
    const p = new T.Mesh(palm(x, 1, z, h, l), MAT);
    p.castShadow = true;
    root.add(p);
  }
  const ship = new T.Group();
  const sm = new Merge(), sg = new Merge();
  sm.add(rbox(18.5, 4.2, 5.2, 1.2), 0x3a2012, { grain: 0.95, mat: M.WOOD });
  sm.add(rbox(18.7, 0.52, 5.3, 0.2), K.gold, { p: [0, 1.65, 0], finish: 1, mat: M.METAL });
  sm.add(rbox(5.2, 2.5, 4.8, 0.4), 0x482616, { p: [-7, 2.65, 0], grain: 0.95, mat: M.WOOD });
  sg.add(rbox(0.35, 0.55, 0.35, 0.05), 0xe89c28, { p: [-9.7, 3.6, 0] });
  sg.add(rbox(1.2, 0.7, 0.2, 0.04), 0xe89420, { p: [-7.0, 2.8, 2.42] });
  for (const [x, h] of [[-3, 14.5], [4, 16.5]]) {
    sm.add(new T.CylinderGeometry(0.25, 0.32, h, 12), 0x462a16, { p: [x, h / 2, 0], mat: M.WOOD });
    for (const [y, w] of [[h * 0.45, 6.2], [h * 0.8, 4.6]]) sm.add(rbox(w, h * 0.3, 0.22, 0.1), 0x1e1822, { p: [x, y, 0.3], grain: 0.8, mat: M.CLOTH });
  }
  ship.add(sm.mesh(MAT, false), sg.mesh(GLOW, false));
  ship.position.set(26, 0, -45);
  ship.rotation.y = -0.4;
  root.add(ship);
  upd.push((t) => { ship.position.y = sin(t * 0.8) * 0.42; ship.rotation.z = sin(t * 0.6) * 0.035; });
  return { root, upd, fog: [0xb8643c, 44, 175], hemi: [0xe69862, 0x42261e, 0.50], sun: [0xffae58, 1.76, [-10, 12, 9]], rim: [0xe86c28, 0.80, [12, 8, -14]], amb: 0.07 };
}

function buzul(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x102854, 0x2c669e, 0x4888ba, { sunDir: [-0.26, 0.34, -0.9], sunCol: 0xdceeff, halo: 0.28, cloudCol: 0x86aec8, cloudRim: 0xa4d8f2, cloudDens: 0.36 }));
  root.add(sea(0x0c2848, 0x1e5c8a, -0.4, { amp: 0.09, sunDir: [-0.26, 0.34, -0.9], sunCol: 0xd8ecff, skyCol: 0x4a88b8, fogCol: 0x5c96be, fogNear: 40, fogFar: 160 }));
  const m = new Merge(), gM = new Merge();
  for (let i = 0; i < 9; i++) {
    const x = -60 + i * 16 + R() * 8, h = 18 + R() * 22, z = -90 - R() * 30;
    m.add(new T.ConeGeometry(10 + R() * 8, h, 7), 0x4e86b4, { p: [x, h / 2 - 2, z], r: [0, R() * 3, 0], mat: M.ICE, shade: (px, py) => 0.72 + py / h * 0.48 });
    m.add(new T.ConeGeometry(5.2, h * 0.36, 7), 0x9ec0d8, { p: [x, h - 2 - h * 0.17, z], r: [0, R() * 3, 0], mat: M.STONE });
  }
  for (let i = 0; i < 9; i++) m.add(new T.IcosahedronGeometry(2.1 + R() * 3, 1), 0x60a4d0, { p: [-42 + i * 11.5 + R() * 6, 0, -20 - R() * 30], s: [1.45, 0.7 + R() * 0.65, 1], finish: 0.9, mat: M.ICE });
  m.add(rbox(14.2, 3.5, 4.1, 1), 0x2a3848, { p: [30, 1, -30], r: [0, -0.5, 0.15], grain: 0.95, mat: M.WOOD });
  m.add(new T.CylinderGeometry(0.22, 0.26, 11.5, 10), 0x3a2c1e, { p: [30, 7, -30], r: [0, 0, 0.15], mat: M.WOOD });
  gM.add(new T.SphereGeometry(0.30, 10, 8), 0xf0aa34, { p: [28.2, 3.2, -28.5] });
  m.add(new T.PlaneGeometry(260, 120).rotateX(-pi / 2), 0x86aec8, { p: [8, -0.3, -110], mat: M.STONE });
  for (const [x, z, h] of [[-3, -1.5, 2.5], [-4.6, 0.5, 1.6], [19, -1.2, 2.2], [20.6, 0.8, 1.4]]) {
    m.add(new T.IcosahedronGeometry(1, 1), 0x5aa4d4, { p: [x, 1 + h / 2, z], s: [1.2, h, 1.1], finish: 0.95, mat: M.ICE });
  }
  for (const x of [-0.45, COLS + 0.45]) gM.add(new T.OctahedronGeometry(0.26, 0), 0x36ccf0, { p: [x, 13.8, 0.35] });
  root.add(m.mesh(MAT, false));
  if (gM.list.length) root.add(gM.mesh(GLOW, false));

  const aurMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide,
    uniforms: { uTime: MAT_UNIFORMS.uTime },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 0.055 + uTime * 0.55) * 6.5 + cos(p.x * 0.11 - uTime * 0.38) * 3.0;
        p.z += cos(p.x * 0.045 + uTime * 0.42) * 8.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float bands = sin(vUv.x * 26.0 + uTime * 0.8 + sin(vUv.x * 9.0 - uTime * 0.4) * 2.5) * 0.5 + 0.5;
        float rays = pow(max(0.0001, bands), 2.2);
        float vFade = smoothstep(0.0, 0.25, vUv.y) * pow(max(0.0001, 1.0 - vUv.y), 1.6);
        float hFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        vec3 col = mix(vec3(0.10, 1.15, 0.65), vec3(0.22, 0.52, 1.35), smoothstep(0.2, 0.85, vUv.y));
        col = mix(col, vec3(0.82, 0.24, 1.25), smoothstep(0.65, 1.0, vUv.y) * 0.6);
        float a = rays * vFade * hFade * 0.42;
        gl_FragColor = vec4(col * 1.15, a);
      }
    `,
  });
  for (let k = 0; k < 2; k++) {
    const aur = new T.Mesh(new T.PlaneGeometry(175, 32, 64, 4), aurMat);
    aur.position.set(8 + k * 14, 46 + k * 6, -138 - k * 16);
    root.add(aur);
  }
  return { root, upd, fog: [0x5c96be, 40, 160], hemi: [0x86c4ec, 0x344e6c, 0.50], sun: [0xdceeff, 1.54, [-6, 15, 10]], rim: [0x34deb6, 0.72, [10, 12, -14]], amb: 0.07, snow: true };
}

function hayalet(R) {
  const root = new T.Group(), upd = [];
  root.add(sky(0x040614, 0x16143a, 0x0d1024, { sunDir: [0.19, 0.32, -0.93], sunCol: 0x9ce2b4, sunSize: 0.9945, halo: 0.38, cloudCol: 0x1e2038, cloudRim: 0x529c7e, cloudDens: 0.56, stars: 1 }));
  root.add(sea(0x08101c, 0x122636, -0.6, { amp: 0.36, sunDir: [0.19, 0.32, -0.93], sunCol: 0x8cdcb0, skyCol: 0x1c2644, fogCol: 0x161a32, fogNear: 26, fogFar: 122 }));
  const m = new Merge();
  m.add(rbox(60, 1.2, 0.34, 0.1), 0x2c2434, { p: [8, 1.6, -2.4], grain: 0.95, mat: M.WOOD });
  m.add(rbox(60, 0.22, 0.44, 0.06), 0x1e1826, { p: [8, 2.25, -2.4], mat: M.WOOD });
  for (let i = 0; i < 16; i++) m.add(new T.CylinderGeometry(0.085, 0.095, 1.25, 10), 0x2c2434, { p: [-20 + i * 3.6, 1.6, -2.3], mat: M.WOOD });
  m.add(rbox(60, 0.42, 30, 0.1), 0x221c2c, { p: [8, 0.2, -17], grain: 0.95, mat: M.WOOD });
  for (const [x, h] of [[-8, 30], [24, 34]]) {
    m.add(new T.CylinderGeometry(0.5, 0.62, h, 14), 0x221a28, { p: [x, h / 2, -10], mat: M.WOOD });
    m.add(new T.CylinderGeometry(0.22, 0.22, 14.5, 10), 0x221a28, { p: [x, h * 0.75, -10], r: [0, 0, pi / 2], mat: M.WOOD });
    for (const dy of [6, 14, 21]) m.add(new T.TorusGeometry(0.58, 0.05, 6, 16), 0x424854, { p: [x, dy, -10], r: [pi / 2, 0, 0], finish: 0.9, mat: M.METAL });
  }
  root.add(m.mesh(MAT, false));

  const sailMat = new T.ShaderMaterial({
    transparent: true, side: T.DoubleSide,
    uniforms: { uTime: MAT_UNIFORMS.uTime },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float billow = sin(p.x * 0.45 + uTime * 2.1) * 0.65 * (1.0 - uv.y);
        p.z += billow + sin(uv.y * 6.0 - uTime * 3.0) * 0.22;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        float tear = sin(vUv.x * 22.0) * 0.08 + sin(vUv.x * 53.0) * 0.04;
        if (vUv.y < 0.14 + tear) discard;
        float shade = 0.50 + 0.45 * vUv.y;
        vec3 col = mix(vec3(0.22, 0.30, 0.36), vec3(0.46, 0.58, 0.54), shade);
        gl_FragColor = vec4(col, 0.76);
      }
    `,
  });
  for (const [x, h] of [[-8, 30], [24, 34]]) {
    const sail = new T.Mesh(new T.PlaneGeometry(13, 12, 20, 12), sailMat);
    sail.position.set(x, h * 0.75 - 4.5, -10.4);
    sail.scale.set(0.85, 0.78, 1);
    root.add(sail);
  }
  for (const [x, y, z] of [[-2.2, 6, -1.5], [18.2, 6, -1.5], [-6, 9, -6], [22, 9, -6]]) {
    const lm = new Merge();
    lm.add(rbox(0.54, 0.74, 0.54, 0.06), 0x20242c, { finish: 0.9, mat: M.METAL });
    lm.add(new T.ConeGeometry(0.45, 0.36, 6), 0x20242c, { p: [0, 0.54, 0], finish: 0.9, mat: M.METAL });
    const l = lm.mesh(MAT, false);
    l.position.set(x, y, z);
    const glow = new T.Mesh(new T.SphereGeometry(0.21, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(0.32, 1.55, 0.62), toneMapped: false }));
    l.add(glow);
    const halo = new T.Mesh(new T.SphereGeometry(0.95, 14, 10), new T.MeshBasicMaterial({ color: 0x28dc68, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    l.add(halo);
    root.add(l);
    const ph = R() * 6;
    upd.push((t) => { halo.material.opacity = 0.09 + 0.05 * sin(t * 7 + ph) * sin(t * 2.3 + ph); l.rotation.z = sin(t * 1.3 + ph) * 0.085; });
  }
  return { root, upd, fog: [0x161a32, 26, 122], hemi: [0x485e96, 0x101420, 0.48], sun: [0x96c0ec, 1.26, [6, 15, 9]], rim: [0x28dc72, 0.85, [-10, 8, -12]], amb: 0.06, lightning: true, rain: true };
}

const WORLD_FN = { liman, resif, ada, buzul, hayalet };

const FRAME = {
  liman:   { floor: 0x76421e, wall: 0x523016, fMat: M.WOOD, wMat: M.WOOD },
  resif:   { floor: 0x6c5e54, wall: 0x524662, fMat: M.STONE, wMat: M.STONE },
  ada:     { floor: 0xc29244, wall: 0x6c4c26, fMat: M.STONE, wMat: M.WOOD },
  buzul:   { floor: 0x98bed8, wall: 0x54a0d6, fMat: M.STONE, wMat: M.ICE },
  hayalet: { floor: 0x2c2234, wall: 0x201826, fMat: M.WOOD, wMat: M.WOOD },
};

export function buildWorld(id) {
  const R = rand(id.length * 977);
  const w = WORLD_FN[id](R);
  const f = FRAME[id];
  const m = new Merge();
  if (id === 'liman' || id === 'hayalet') {
    for (let i = -8; i < 24; i++) for (let k = 0; k < 3; k++) {
      const sh = 0.84 + R() * 0.24;
      m.add(rbox(0.32, 0.3, 2.65, 0.04), f.floor, { p: [i + 0.17 + k * 0.33, 0.85, 0.2], grain: 0.95, mat: M.WOOD, shade: () => sh * (id === 'hayalet' ? 0.82 : 1) });
    }
    m.add(rbox(32, 0.7, 2.65, 0.08), id === 'hayalet' ? 0x1a1420 : 0x462814, { p: [8, 0.35, 0.2], grain: 0.95, mat: M.WOOD });
  } else if (id === 'buzul') {
    m.add(rbox(34, 1.0, 3, 0.25), 0x4c96cc, { p: [8, 0.5, 0.2], finish: 0.85, grain: 0.25, mat: M.ICE });
    m.add(rbox(34.2, 0.18, 3.1, 0.09), 0x9ac0da, { p: [8, 0.97, 0.2], grain: 0.45, mat: M.STONE });
  } else {
    m.add(rbox(34, 1.0, 3, 0.3), f.floor, { p: [8, 0.5, 0.2], grain: 0.95, mat: f.fMat, shade: (x, y) => 0.80 + y * 0.28 });
  }
  for (const x of [-0.45, COLS + 0.45]) {
    if (id === 'ada') {
      m.add(new T.CylinderGeometry(0.42, 0.46, 15, 14), 0x9c722a, { p: [x, 7.5, 0], grain: 0.75, mat: M.WOOD });
      for (let i = 0; i < 4; i++) m.add(new T.TorusGeometry(0.45, 0.05, 6, 16), 0x62441e, { p: [x, 2.5 + i * 3.5, 0], r: [pi / 2, 0, 0], mat: M.CLOTH });
    } else if (id === 'buzul') {
      m.add(rbox(0.92, 15, 1.65, 0.3), 0x4e98ce, { p: [x, 7.5, 0], finish: 0.9, grain: 0.2, mat: M.ICE });
    } else if (id === 'resif') {
      for (let i = 0; i < 8; i++) m.add(new T.DodecahedronGeometry(0.74 + R() * 0.2, 1), 0x524662, { p: [x + (R() - 0.5) * 0.3, 0.8 + i * 1.9, 0], s: [1, 1.3, 1], grain: 0.95, mat: M.STONE });
    } else {
      m.add(new T.CylinderGeometry(0.42, 0.47, 15, 16), f.wall, { p: [x, 7.5, 0], grain: 0.95, mat: M.WOOD });
      for (let i = 0; i < 3; i++) {
        m.add(new T.TorusGeometry(0.48, 0.06, 7, 18), id === 'liman' ? 0xa87c42 : 0x424854, { p: [x, 3 + i * 4, 0], r: [pi / 2, 0, 0], finish: id === 'liman' ? 0.1 : 0.9, mat: id === 'liman' ? M.CLOTH : M.METAL });
      }
    }
  }
  const frame = m.mesh(MAT, true);
  frame.castShadow = false;
  w.root.add(frame);
  return w;
}

// Bölüm platformları (tek ağ + isteğe bağlı HDR parlayan mercan/yosun detayı)
export function buildPlatforms(id, tiles) {
  const m = new Merge(), gM = new Merge(), R = rand(tiles.reduce((a, b, i) => a + b * i, 7));
  const st = PLAT[id];
  for (let r = 1; r < 13; r++) for (let c = 0; c < COLS; c++) {
    const t = tiles[r * COLS + c];
    if (!t) continue;
    const L = c > 0 && tiles[r * COLS + c - 1], Rt = c < COLS - 1 && tiles[r * COLS + c + 1];
    st(m, gM, c, r + 1, !L ? -1 : !Rt ? 1 : 0, t, R);
  }
  const mesh = m.mesh(MAT, true);
  mesh.receiveShadow = true;
  if (gM.list.length) {
    const gm = gM.mesh(GLOW, false);
    mesh.add(gm);
  }
  return mesh;
}
