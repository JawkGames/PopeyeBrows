// HDR Ultra Post-İşleme Hattı (bağımlılıksız, saf Three.js r160):
// HalfFloat MSAA sahne tamponu → Çift-Filtre Kawase HDR Bloom (5 mip) →
// AgX/ACES HDR Ton Eşleme + AMD RCAS (DLSS/FSR seviyesi keskinleştirme) +
// Optik Şok Dalgası / Kromatik Darbe / Atmosferik Renk Derecelendirme & Vinyet.
import * as T from '../lib/three.module.js';

const FULLSCREEN_VS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// 1. HDR Bloom ön-filtre: yumuşak eşik + NaN/Inf temizleme (bloom kararmasına karşı tam koruma)
const PREFILTER_FS = /* glsl */ `
  uniform sampler2D tInput;
  uniform float uThreshold;
  uniform float uKnee;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tInput, vUv).rgb;
    // NaN / Inf koruması (sonlu sabitler ilk argümanda)
    c = min(vec3(12.0), max(vec3(0.0), c));
    float br = max(c.r, max(c.g, c.b));
    float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = (soft * soft) / max(4.0 * uKnee, 0.0001);
    float contrib = max(soft, br - uThreshold) / max(br, 0.0001);
    gl_FragColor = vec4(c * contrib, 1.0);
  }
`;

// 2. Dual-Kawase 13-tap Downsample (karıncalanmasız, ipeksi sinematik bloom)
const DOWN_FS = /* glsl */ `
  uniform sampler2D tInput;
  uniform vec2 uTexel;
  varying vec2 vUv;
  void main() {
    vec2 t = uTexel;
    vec3 a = texture2D(tInput, vUv + vec2(-2.0,  2.0) * t).rgb;
    vec3 b = texture2D(tInput, vUv + vec2( 0.0,  2.0) * t).rgb;
    vec3 c = texture2D(tInput, vUv + vec2( 2.0,  2.0) * t).rgb;
    vec3 d = texture2D(tInput, vUv + vec2(-2.0,  0.0) * t).rgb;
    vec3 e = texture2D(tInput, vUv).rgb;
    vec3 f = texture2D(tInput, vUv + vec2( 2.0,  0.0) * t).rgb;
    vec3 g = texture2D(tInput, vUv + vec2(-2.0, -2.0) * t).rgb;
    vec3 h = texture2D(tInput, vUv + vec2( 0.0, -2.0) * t).rgb;
    vec3 i = texture2D(tInput, vUv + vec2( 2.0, -2.0) * t).rgb;
    vec3 j = texture2D(tInput, vUv + vec2(-1.0,  1.0) * t).rgb;
    vec3 k = texture2D(tInput, vUv + vec2( 1.0,  1.0) * t).rgb;
    vec3 l = texture2D(tInput, vUv + vec2(-1.0, -1.0) * t).rgb;
    vec3 m = texture2D(tInput, vUv + vec2( 1.0, -1.0) * t).rgb;
    vec3 sum = e * 0.125;
    sum += (a + c + g + i) * 0.03125;
    sum += (b + d + f + h) * 0.0625;
    sum += (j + k + l + m) * 0.125;
    gl_FragColor = vec4(max(vec3(0.0), sum), 1.0);
  }
`;

// 3. Dual-Kawase 9-tap Tent Upsample (enerji-korumalı dengeli birleştirme, patlama yok)
const UP_FS = /* glsl */ `
  uniform sampler2D tLow;
  uniform sampler2D tHigh;
  uniform vec2 uTexel;
  uniform float uRadius;
  varying vec2 vUv;
  void main() {
    vec2 t = uTexel * uRadius;
    vec3 s = texture2D(tLow, vUv + vec2(-t.x,  t.y)).rgb;
    s += texture2D(tLow, vUv + vec2( 0.0,  t.y)).rgb * 2.0;
    s += texture2D(tLow, vUv + vec2( t.x,  t.y)).rgb;
    s += texture2D(tLow, vUv + vec2(-t.x,  0.0)).rgb * 2.0;
    s += texture2D(tLow, vUv).rgb * 4.0;
    s += texture2D(tLow, vUv + vec2( t.x,  0.0)).rgb * 2.0;
    s += texture2D(tLow, vUv + vec2(-t.x, -t.y)).rgb;
    s += texture2D(tLow, vUv + vec2( 0.0, -t.y)).rgb * 2.0;
    s += texture2D(tLow, vUv + vec2( t.x, -t.y)).rgb;
    vec3 high = texture2D(tHigh, vUv).rgb;
    gl_FragColor = vec4(high * 0.55 + s * (0.45 / 16.0), 1.0);
  }
`;

// 4. Nihai HDR Bileşim: Optik Şok Dalgası + Sıkı HDR Bloom + Renk-Doygunluğunu Koruyan Filmic Ton Eşleme + RCAS
const COMPOSITE_FS = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform vec2 uTexel;
  uniform float uAspect;
  uniform float uExposure;
  uniform float uBloomStrength;
  uniform float uSharpness;
  uniform float uVignette;
  uniform float uContrast;
  uniform float uSaturation;
  uniform vec3 uTintWarm;
  uniform vec3 uTintShadow;
  uniform float uTime;
  // Optik darbe efektleri
  uniform vec2 uShockCenter;
  uniform float uShockProgress;
  uniform float uShockStrength;
  uniform float uChroma;
  uniform float uFlash;
  varying vec2 vUv;

  // Renk doygunluğunu beyazlatmadan koruyan zengin Filmic HDR ton eşleme
  vec3 richFilmic(vec3 x) {
    // Önce hafif parlak doygunluk koruması (parlak kırmızı/altın/turkuaz beyaza kaçmaz)
    float l = dot(x, vec3(0.2126, 0.7152, 0.0722));
    float mappedL = (l * (2.35 * l + 0.03)) / (l * (2.30 * l + 0.58) + 0.14);
    vec3 aces = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    vec3 chromaPres = clamp(x * (mappedL / max(l, 0.0001)), 0.0, 1.0);
    return mix(aces, chromaPres, 0.42);
  }

  vec3 sampleHDR(vec2 uv) {
    vec3 c = texture2D(tScene, uv).rgb;
    return min(vec3(12.0), max(vec3(0.0), c));
  }

  void main() {
    vec2 uv = vUv;
    float chromaAmt = uChroma;

    // Radyal optik şok dalgası kırılması
    if (uShockStrength > 0.001) {
      vec2 delta = uv - uShockCenter;
      delta.x *= uAspect;
      float dist = length(delta);
      float radius = uShockProgress * 0.72;
      float band = (dist - radius) / 0.065;
      float ring = exp(-(band * band)) * (1.0 - uShockProgress);
      vec2 dir = delta / max(dist, 0.0001);
      dir.x /= max(uAspect, 0.0001);
      uv -= dir * ring * uShockStrength * 0.024;
      chromaAmt += ring * uShockStrength * 0.009;
    }

    // RCAS (DLSS/FSR tarzı keskinleştirme)
    vec3 center;
    if (chromaAmt > 0.0005) {
      vec2 dir = (uv - vec2(0.5)) * chromaAmt;
      center = vec3(
        sampleHDR(uv + dir).r,
        sampleHDR(uv).g,
        sampleHDR(uv - dir).b
      );
    } else {
      center = sampleHDR(uv);
    }

    if (uSharpness > 0.001) {
      vec3 n = sampleHDR(uv + vec2(0.0,  uTexel.y));
      vec3 s = sampleHDR(uv + vec2(0.0, -uTexel.y));
      vec3 e = sampleHDR(uv + vec2( uTexel.x, 0.0));
      vec3 w = sampleHDR(uv + vec2(-uTexel.x, 0.0));
      vec3 mn = min(center, min(min(n, s), min(e, w)));
      vec3 mx = max(center, max(max(n, s), max(e, w)));
      vec3 amp = clamp(min(mn, max(vec3(0.0), 2.0 - mx)) / max(mx, vec3(0.001)), 0.0, 1.0);
      amp = sqrt(amp);
      vec3 weight = amp * (-uSharpness * 0.22);
      vec3 sharp = (center + (n + s + e + w) * weight) / max(vec3(0.001), 1.0 + 4.0 * weight);
      center = max(vec3(0.0), sharp);
    }

    // Sıkı kontrollü seçici HDR Bloom (beyaz sis yapmaz, yalnız sıcak ışık kaynakları parlar)
    vec3 bloom = min(vec3(1.2), max(vec3(0.0), texture2D(tBloom, uv).rgb));
    vec3 hdr = center + bloom * uBloomStrength;

    // Kontrollü şimşek / boss darbesi vurgusu (asla ekranı tamamen beyazlatmaz)
    hdr += vec3(0.85, 0.9, 1.0) * min(0.35, uFlash * 0.25);

    // Dengeli pozlama + zengin doygun Filmic ton eşleme
    hdr *= uExposure;
    vec3 col = richFilmic(hdr);

    // Zengin gölge derinliği ve canlı doygunluk derecelendirmesi
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(col * uTintShadow, col * uTintWarm, smoothstep(0.18, 0.82, luma));
    // Güçlü, pastel olmayan canlı doygunluk + temiz S-eğrisi kontrast
    float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(l2), col, uSaturation);
    col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);
    // Derin gölge çapa (pastel griliği keser)
    col = pow(max(vec3(0.0), col), vec3(1.06));

    // Sinematik yumuşak vinyet
    vec2 vigUv = (vUv - 0.5) * vec2(1.0, 0.88);
    float vig = smoothstep(0.88, 0.36, length(vigUv));
    col *= mix(1.0, vig, uVignette);

    // Linear → sRGB dönüşümü + mikro dither
    col = pow(max(vec3(0.0), col), vec3(1.0 / 2.2));
    float dither = (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 37.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
    gl_FragColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);
  }
`;

// Her dünya için zengin, doygun ve patlamasız HDR renk profili
const WORLD_GRADES = {
  liman:   { exp: 0.90, bloom: 0.16, sat: 1.26, con: 1.08, vig: 0.22, warm: [1.04, 1.00, 0.94], shad: [0.88, 0.95, 1.08] },
  resif:   { exp: 0.92, bloom: 0.20, sat: 1.28, con: 1.10, vig: 0.26, warm: [0.94, 1.03, 1.05], shad: [0.82, 0.94, 1.08] },
  ada:     { exp: 0.90, bloom: 0.18, sat: 1.28, con: 1.09, vig: 0.26, warm: [1.08, 0.97, 0.88], shad: [0.90, 0.84, 1.06] },
  buzul:   { exp: 0.86, bloom: 0.15, sat: 1.24, con: 1.10, vig: 0.24, warm: [0.99, 1.02, 1.06], shad: [0.82, 0.92, 1.10] },
  hayalet: { exp: 0.98, bloom: 0.24, sat: 1.24, con: 1.11, vig: 0.34, warm: [0.96, 1.04, 0.98], shad: [0.84, 0.86, 1.10] },
};

export class PostFX {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = false;
    this.bloomOn = false;
    this.samples = 0;
    this.mips = [];
    this.sceneRT = null;
    this.width = 1;
    this.height = 1;

    const caps = renderer?.capabilities;
    this.isWebGL2 = !!caps?.isWebGL2;
    this.useHalfFloat = this.isWebGL2 && !!(
      renderer.extensions?.has?.('EXT_color_buffer_half_float') ||
      renderer.extensions?.has?.('EXT_color_buffer_float')
    );

    this.ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new T.PlaneGeometry(2, 2);
    this.quadScene = new T.Scene();

    this.prefilterMat = new T.ShaderMaterial({
      vertexShader: FULLSCREEN_VS,
      fragmentShader: PREFILTER_FS,
      uniforms: { tInput: { value: null }, uThreshold: { value: 1.55 }, uKnee: { value: 0.18 } },
      depthTest: false, depthWrite: false,
    });
    this.downMat = new T.ShaderMaterial({
      vertexShader: FULLSCREEN_VS,
      fragmentShader: DOWN_FS,
      uniforms: { tInput: { value: null }, uTexel: { value: new T.Vector2(1, 1) } },
      depthTest: false, depthWrite: false,
    });
    this.upMat = new T.ShaderMaterial({
      vertexShader: FULLSCREEN_VS,
      fragmentShader: UP_FS,
      uniforms: { tLow: { value: null }, tHigh: { value: null }, uTexel: { value: new T.Vector2(1, 1) }, uRadius: { value: 0.95 } },
      depthTest: false, depthWrite: false,
    });
    this.compMat = new T.ShaderMaterial({
      vertexShader: FULLSCREEN_VS,
      fragmentShader: COMPOSITE_FS,
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uTexel: { value: new T.Vector2(1, 1) },
        uAspect: { value: 1.77 },
        uExposure: { value: 0.90 },
        uBloomStrength: { value: 0.16 },
        uSharpness: { value: 0.55 },
        uVignette: { value: 0.24 },
        uContrast: { value: 1.08 },
        uSaturation: { value: 1.26 },
        uTintWarm: { value: new T.Vector3(1.04, 1.00, 0.94) },
        uTintShadow: { value: new T.Vector3(0.88, 0.95, 1.08) },
        uTime: { value: 0 },
        uShockCenter: { value: new T.Vector2(0.5, 0.5) },
        uShockProgress: { value: 0 },
        uShockStrength: { value: 0 },
        uChroma: { value: 0 },
        uFlash: { value: 0 },
      },
      depthTest: false, depthWrite: false,
    });
    this.quad = new T.Mesh(this.quadGeo, this.compMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    this.blackTex = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, T.RGBAFormat);
    this.blackTex.needsUpdate = true;

    this.shockT = 0;
    this.shockDur = 0.45;
    this.shockStr = 0;
    this.chroma = 0;
    this.flash = 0;
    this.baseBloom = 0.16;
  }

  configure(G) {
    this.enabled = !!G.post && this.isWebGL2;
    this.bloomOn = !!G.bloom && this.enabled;
    const wantSamples = this.isWebGL2 ? (G.msaa || 0) : 0;
    this.compMat.uniforms.uSharpness.value = G.sharp ?? 0;
    if (wantSamples !== this.samples || (this.enabled && !this.sceneRT)) {
      this.samples = wantSamples;
      this.rebuildTargets(this.width, this.height);
    }
  }

  setWorldGrade(id) {
    const g = WORLD_GRADES[id] || WORLD_GRADES.liman;
    const u = this.compMat.uniforms;
    u.uExposure.value = g.exp;
    this.baseBloom = g.bloom;
    u.uBloomStrength.value = this.bloomOn ? g.bloom : 0;
    u.uSaturation.value = g.sat;
    u.uContrast.value = g.con;
    u.uVignette.value = g.vig;
    u.uTintWarm.value.set(...g.warm);
    u.uTintShadow.value.set(...g.shad);
  }

  triggerShockwave(uvX, uvY, strength = 1.0, dur = 0.48) {
    this.compMat.uniforms.uShockCenter.value.set(uvX, 1 - uvY);
    this.shockT = 0.001;
    this.shockDur = dur;
    this.shockStr = Math.max(this.shockStr, strength);
    this.chroma = Math.max(this.chroma, strength * 0.008);
  }

  triggerPunch(chroma = 0.009, flash = 0.35) {
    this.chroma = Math.max(this.chroma, chroma);
    this.flash = Math.max(this.flash, flash);
  }

  update(dt, time) {
    const u = this.compMat.uniforms;
    u.uTime.value = time;
    if (this.shockT > 0) {
      this.shockT += dt;
      const p = Math.min(1, this.shockT / this.shockDur);
      u.uShockProgress.value = p;
      u.uShockStrength.value = this.shockStr * (1 - p);
      if (p >= 1) { this.shockT = 0; this.shockStr = 0; u.uShockStrength.value = 0; }
    } else {
      u.uShockStrength.value = 0;
    }
    this.chroma = Math.max(0, this.chroma - dt * 0.035);
    this.flash = Math.max(0, this.flash - dt * 1.8);
    u.uChroma.value = this.chroma;
    u.uFlash.value = this.flash;
  }

  setSize(cssW, cssH, dpr) {
    const pw = Math.max(2, Math.floor(cssW * dpr));
    const ph = Math.max(2, Math.floor(cssH * dpr));
    this.compMat.uniforms.uAspect.value = pw / Math.max(1, ph);
    this.compMat.uniforms.uTexel.value.set(1 / pw, 1 / ph);
    if (pw === this.width && ph === this.height && this.sceneRT) return;
    this.width = pw;
    this.height = ph;
    if (this.enabled) this.rebuildTargets(pw, ph);
  }

  rebuildTargets(pw, ph) {
    this.disposeTargets();
    if (!this.enabled) return;
    const type = this.useHalfFloat ? T.HalfFloatType : T.UnsignedByteType;
    const maxS = this.renderer?.capabilities?.maxSamples || 4;
    const samples = Math.min(this.samples, maxS);
    this.sceneRT = new T.WebGLRenderTarget(pw, ph, {
      type,
      samples,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
    });
    // 5 seviyeli bloom mip zinciri (yarım çözünürlükten başlayarak)
    let mw = Math.max(2, pw >> 1), mh = Math.max(2, ph >> 1);
    for (let i = 0; i < 5; i++) {
      const down = new T.WebGLRenderTarget(mw, mh, { type, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
      const up = new T.WebGLRenderTarget(mw, mh, { type, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
      this.mips.push({ down, up, w: mw, h: mh });
      mw = Math.max(2, mw >> 1);
      mh = Math.max(2, mh >> 1);
    }
  }

  disposeTargets() {
    this.sceneRT?.dispose();
    this.sceneRT = null;
    for (const m of this.mips) { m.down.dispose(); m.up.dispose(); }
    this.mips.length = 0;
  }

  render(scene, camera) {
    const r = this.renderer;
    if (!this.enabled || !this.sceneRT) {
      r.render(scene, camera);
      return;
    }
    const prevTM = r.toneMapping;
    // Sahneyi lineer HDR olarak MSAA hedefine çiz (ton eşleme en sonda PostFX'te bir kez yapılır)
    r.toneMapping = T.NoToneMapping;
    r.setRenderTarget(this.sceneRT);
    r.clear();
    r.render(scene, camera);

    let bloomTex = this.blackTex;
    if (this.bloomOn && this.mips.length >= 4) {
      // Ön-filtre -> mip[0].down
      this.quad.material = this.prefilterMat;
      this.prefilterMat.uniforms.tInput.value = this.sceneRT.texture;
      r.setRenderTarget(this.mips[0].down);
      r.render(this.quadScene, this.ortho);

      // Kademeli küçültme (Downsample)
      this.quad.material = this.downMat;
      for (let i = 1; i < this.mips.length; i++) {
        const prev = this.mips[i - 1], cur = this.mips[i];
        this.downMat.uniforms.tInput.value = prev.down.texture;
        this.downMat.uniforms.uTexel.value.set(1 / prev.w, 1 / prev.h);
        r.setRenderTarget(cur.down);
        r.render(this.quadScene, this.ortho);
      }

      // Kademeli büyütme & birleştirme (Upsample)
      this.quad.material = this.upMat;
      let lowTex = this.mips[this.mips.length - 1].down.texture;
      let lowW = this.mips[this.mips.length - 1].w, lowH = this.mips[this.mips.length - 1].h;
      for (let i = this.mips.length - 2; i >= 0; i--) {
        const cur = this.mips[i];
        this.upMat.uniforms.tLow.value = lowTex;
        this.upMat.uniforms.tHigh.value = cur.down.texture;
        this.upMat.uniforms.uTexel.value.set(1 / lowW, 1 / lowH);
        r.setRenderTarget(cur.up);
        r.render(this.quadScene, this.ortho);
        lowTex = cur.up.texture;
        lowW = cur.w; lowH = cur.h;
      }
      bloomTex = lowTex;
      this.compMat.uniforms.uBloomStrength.value = this.baseBloom;
    } else {
      this.compMat.uniforms.uBloomStrength.value = 0;
    }

    // Nihai HDR kompozisyon -> ekrana
    this.quad.material = this.compMat;
    this.compMat.uniforms.tScene.value = this.sceneRT.texture;
    this.compMat.uniforms.tBloom.value = bloomTex;
    r.setRenderTarget(null);
    r.render(this.quadScene, this.ortho);
    r.toneMapping = prevTM;
  }
}
