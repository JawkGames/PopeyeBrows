// Three.js Ultra HDR görünümü: 3 noktalı ışık + dünya HDR çevre yansımaları (IBL),
// dinamik savaş ışıkları, temas gölgeleri, HalfFloat MSAA + Dual-Kawase Bloom + RCAS keskinleştirme.
import * as T from '../lib/three.module.js';
import { C, GRAPHICS, WORLDS } from './config.js';
import { makeHero } from './hero/hero.js';
import { enemyTemplate, ENEMY_KEYS } from './enemies3d.js';
import { bossTemplate, BOSS_VIEWS } from './bosses3d.js';
import { animate, FACE } from './anim3d.js';
import { cloneRig, MAT, FOAM_MAT, setUltraDetail, updateMaterialTime } from './kit.js';
import { buildWorld, buildPlatforms } from './worlds3d.js';
import { foamGeo, foamCapGeo, shotMesh, itemMesh, projMesh, lavaMesh, flameMesh, ceilingMesh, spinachAuraMesh } from './props3d.js';
import { FX } from './fx.js';
import { PostFX } from './postfx.js';
import { getWorldEnv, vfxTextures } from './textures.js';

const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const MAX_SHADOWS = 64;

export class View {
  constructor(canvas, gr = 3) {
    this.canvas = canvas;
    this.gr = Math.max(0, Math.min(GRAPHICS.length - 1, gr));
    const G = GRAPHICS[this.gr];
    this.renderer = new T.WebGLRenderer({ canvas, antialias: G.aa, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.90;
    this.renderer.shadowMap.enabled = G.shadow > 0;
    this.renderer.shadowMap.type = T.PCFShadowMap;

    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(30, 1, 0.5, 500);

    // 3 noktalı sinematik ışık düzeneği (Hemisphere + Ambient + Key Sun + Atmospheric Rim)
    this.hemi = new T.HemisphereLight(0x90c6f0, 0x4c3422, 0.52);
    this.scene.add(this.hemi);
    this.amb = new T.AmbientLight(0xffffff, 0.06);
    this.scene.add(this.amb);
    this.sun = new T.DirectionalLight(0xffe8c0, 1.72);
    this.sun.castShadow = G.shadow > 0;
    const sc = this.sun.shadow.camera;
    sc.left = -12; sc.right = 12; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 62;
    this.sun.shadow.bias = -0.00045;
    this.sun.shadow.normalBias = 0.025;
    this.sun.shadow.radius = 2.4;
    this.sun.target.position.set(8, 7, 0);
    this.scene.add(this.sun, this.sun.target);

    // Arka kenar ışığı (karakter ve canavar siluetlerini arka plandan jilet gibi ayırır)
    this.rim = new T.DirectionalLight(0x4ca4ee, 0.65);
    this.rim.position.set(16, 12, -14);
    this.rim.target.position.set(8, 6, 0);
    this.scene.add(this.rim, this.rim.target);

    // Havuzlu 3 dinamik savaş nokta ışığı (sıfır yeni nesne / sıfır shader yeniden derleme!)
    this.dlights = [];
    for (let i = 0; i < 3; i++) {
      const pl = new T.PointLight(0xffffff, 0, 11, 2);
      pl.position.set(8, 7, 2);
      this.scene.add(pl);
      this.dlights.push({ light: pl, life: 0, maxLife: 0.4, peak: 0 });
    }
    this.maxDLights = G.dlights ?? 3;

    // Zemin temas gölgeleri havuzu (tek InstancedMesh ile 64 varlık yere oturur)
    const shGeo = new T.PlaneGeometry(1, 1);
    shGeo.rotateX(-Math.PI / 2);
    const shMat = new T.MeshBasicMaterial({
      map: vfxTextures().contactShadow,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.shadowPool = new T.InstancedMesh(shGeo, shMat, MAX_SHADOWS);
    this.shadowPool.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.shadowPool.count = 0;
    this.shadowPool.frustumCulled = false;
    this.shadowPool.renderOrder = 1;
    this.scene.add(this.shadowPool);
    this._sm = new T.Matrix4();
    this._sv = new T.Vector3();
    this._sq = new T.Quaternion();
    this._ss = new T.Vector3();

    this.fx = new FX(this.scene, G.fx);
    this.post = new PostFX(this.renderer);
    this.worlds = new Map();
    this.objs = new Map();
    this.shake = 0;
    this.flash = 0;
    this.time = 0;
    this.camFit = { dist: 40, yOff: 0 };
    this.tmpV = new T.Vector3();
    this.setGraphics(this.gr);
  }

  setGraphics(gr) {
    this.gr = Math.max(0, Math.min(GRAPHICS.length - 1, gr));
    const G = GRAPHICS[this.gr];
    const dpr = Math.min(window.devicePixelRatio || 1, G.dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = G.shadow > 0;
    this.sun.castShadow = G.shadow > 0;
    if (G.shadow > 0 && (this.sun.shadow.mapSize.x !== G.shadow || !this.sun.shadow.map)) {
      this.sun.shadow.mapSize.set(G.shadow, G.shadow);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
      this.sun.shadow.needsUpdate = true;
    }
    setUltraDetail(G.ultra ?? 1);
    this.fx.q = G.fx;
    this.maxDLights = G.dlights ?? 0;
    if (this.shadowPool) this.shadowPool.visible = !!G.contact;
    if (this.dlights) for (const d of this.dlights) d.light.intensity = 0;
    if (this.world) {
      this.scene.environment = G.env ? getWorldEnv(this.renderer, this.world.id) : null;
      this.scene.environmentIntensity = G.env ? (0.42 + 0.18 * (G.ultra ?? 1)) : 0;
    }
    this.post?.configure(G);
    if (this.world) this.post?.setWorldGrade(this.world.id);
    this.resize();
  }

  // Dinamik savaş nokta ışığı yak (patlama, top darbesi, ıspanak, ateş)
  flashLight(x, y, z, color, peak = 16, life = 0.36) {
    if (!this.dlights || this.maxDLights <= 0) return;
    let pick = this.dlights[0];
    for (let i = 0; i < this.maxDLights; i++) {
      const slot = this.dlights[i];
      if (slot.life <= 0) { pick = slot; break; }
      if (slot.life < pick.life) pick = slot;
    }
    pick.light.color.setHex(color);
    pick.light.position.set(x, y, z);
    pick.light.intensity = peak;
    pick.peak = peak;
    pick.life = life;
    pick.maxLife = life;
  }

  // Ekran uzayı optik şok dalgası tetikle (patlama, sarsıntı, top parçalanması)
  shockAt(x, y, strength = 1.0, dur = 0.46) {
    if (!this.post?.enabled) return;
    const v = this.tmpV.set(x, y, 0.2).project(this.camera);
    if (v.z > 1) return;
    this.post.triggerShockwave(v.x * 0.5 + 0.5, 0.5 - v.y * 0.5, strength, dur);
  }

  // ───────── Yükleme ─────────
  async load(progress = () => {}) {
    progress(0.05);
    this.hero = await makeHero();
    const box = new T.Box3().setFromObject(this.hero);
    this.heroScale = 1.78 / (box.max.y - box.min.y);
    this.hero.scale.setScalar(this.heroScale);
    this.hero.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.heroWrap = new T.Group();
    this.heroWrap.add(this.hero);
    this.scene.add(this.heroWrap);
    this.spinAura = spinachAuraMesh();
    this.spinAura.visible = false;
    this.heroWrap.add(this.spinAura);
    progress(0.35);
    const keys = ENEMY_KEYS;
    for (let i = 0; i < keys.length; i++) {
      enemyTemplate(keys[i]);
      progress(0.35 + 0.3 * (i / keys.length));
      await idle();
    }
    for (let i = 0; i < BOSS_VIEWS.length; i++) {
      const [b, v, t] = BOSS_VIEWS[i];
      bossTemplate(b, v, t);
      progress(0.65 + 0.1 * (i / BOSS_VIEWS.length));
      await idle();
    }
    foamGeo(); foamCapGeo();
    progress(0.8);
    await this.useWorld('liman');
    progress(0.95);
    this.compile();
  }

  compile() { try { this.renderer.compile(this.scene, this.camera); } catch (e) { /* bazı tarayıcılarda gerek yok */ } }

  async useWorld(id) {
    if (this.world?.id === id) return;
    if (this.world) this.scene.remove(this.world.root);
    let w = this.worlds.get(id);
    if (!w) { w = buildWorld(id); w.id = id; this.worlds.set(id, w); }
    if (this.worlds.size > 2) for (const [k, v] of this.worlds) if (k !== id && k !== this.world?.id) { dispose(v.root); this.worlds.delete(k); break; }
    this.world = w;
    this.scene.add(w.root);
    this.scene.fog = new T.Fog(...w.fog);
    this.hemi.color.set(w.hemi[0]); this.hemi.groundColor.set(w.hemi[1]); this.hemi.intensity = w.hemi[2];
    this.sun.color.set(w.sun[0]); this.sun.intensity = w.sun[1];
    this.sun.position.set(8 + w.sun[2][0], 7 + w.sun[2][1], w.sun[2][2]);
    if (this.rim && w.rim) {
      this.rim.color.set(w.rim[0]); this.rim.intensity = w.rim[1];
      this.rim.position.set(8 + w.rim[2][0], 7 + w.rim[2][1], w.rim[2][2]);
    }
    this.amb.intensity = w.amb;
    this.baseHemi = w.hemi[2];
    const G = GRAPHICS[this.gr] || GRAPHICS[2];
    this.scene.environment = G.env ? getWorldEnv(this.renderer, id) : null;
    this.scene.environmentIntensity = G.env ? (0.42 + 0.18 * (G.ultra ?? 1)) : 0;
    this.post?.setWorldGrade(id);
  }

  // ───────── Bölüm ─────────
  async setLevel(lv) {
    await this.useWorld(lv.theme);
    if (this.plat) { this.scene.remove(this.plat); dispose(this.plat); }
    this.plat = buildPlatforms(lv.theme, lv.tiles);
    this.scene.add(this.plat);
    this.lvTiles = lv.tiles;
    for (const [id, o] of this.objs) this.dropObj(id, o);
    this.objs.clear();
    this.fx.clear();
    this.introT = 1;
  }

  dropObj(id, o) {
    this.scene.remove(o.g);
    if (o.own) o.g.traverse((m) => { if (m.isMesh && m.material?.map) m.material.map.dispose(); });
  }

  // ───────── Kamera ─────────
  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    const G = GRAPHICS[this.gr] || GRAPHICS[2];
    const dpr = Math.min(window.devicePixelRatio || 1, G.dpr);
    this.renderer.setSize(w, h, false);
    this.post?.setSize(w, h, dpr);
    this.camera.aspect = w / h;
    const H = 15.4, W = 17.9;
    const portrait = h > w;
    const ctrl = portrait ? 0 : Math.min(230, w * 0.16);
    const s = Math.min(h / H, (w - 2 * ctrl) / W, portrait ? (h * 0.62) / H : 1e9);
    const visH = h / s;
    this.camFit.dist = visH / 2 / Math.tan((this.camera.fov * Math.PI) / 360);
    this.camFit.yOff = portrait ? -(visH - H) * 0.28 : 0;
    this.camera.updateProjectionMatrix();
  }

  placeCamera(dt) {
    const d = this.camFit.dist;
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 0.5 : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 0.5 : 0;
    const intro = this.introT > 0 ? this.introT * this.introT : 0;
    this.camera.position.set(8 + sx, 7.2 + 1.8 + this.camFit.yOff + sy + intro * 4, d + intro * 6);
    this.camera.lookAt(8 + sx * 0.5, 7.0 + this.camFit.yOff + intro * 2, 0);
  }

  project(x, y, z = 0) {
    const v = this.tmpV.set(x, y, z).project(this.camera);
    return [(v.x + 1) / 2 * this.canvas.clientWidth, (1 - v.y) / 2 * this.canvas.clientHeight];
  }

  // ───────── Varlık eşleme ─────────
  obj(id, make) {
    let o = this.objs.get(id);
    if (!o) { o = make(); o.seen = true; this.objs.set(id, o); this.scene.add(o.g); }
    o.seen = true;
    return o;
  }

  makeEnemy(e) {
    const tpl = e.k === 'boss' ? null : enemyTemplate(e.k);
    const rig = cloneRig(tpl);
    const g = new T.Group();
    const holder = new T.Group();
    holder.add(rig.root);
    g.add(holder);
    const cap = new T.Mesh(foamCapGeo(), FOAM_MAT);
    cap.visible = false;
    cap.castShadow = true;
    cap.receiveShadow = true;
    g.add(cap);
    const ball = new T.Group();
    const bm = new T.Mesh(foamGeo(), FOAM_MAT);
    bm.castShadow = true;
    bm.receiveShadow = true;
    ball.add(bm);
    ball.visible = false;
    g.add(ball);
    rig.root.traverse((m) => { if (m.isMesh && m.material === MAT) { m.castShadow = true; m.receiveShadow = true; } });
    return { g, holder, rig, cap, ball, bm, ph: Math.random() * 10, face: 0, kind: 'enemy' };
  }

  // En yakın zemin/platform yüksekliği (temas gölgesi için)
  surfaceUnder(x, y) {
    const tiles = this.lvTiles;
    const c = Math.max(0, Math.min(C.COLS - 1, Math.floor(x)));
    if (tiles) {
      const topR = Math.min(12, Math.floor(y + 0.05));
      for (let r = topR; r >= 1; r--) if (tiles[r * C.COLS + c]) return r + 1;
    }
    return 1;
  }

  // ───────── Kare güncellemesi ─────────
  sync(game, dt) {
    this.time += dt;
    const t = this.time;
    updateMaterialTime(t);
    if (this.world) for (const f of this.world.upd) f(t);
    this.introT = Math.max(0, (this.introT || 0) - dt * 1.4);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.ambient(dt);
    for (const o of this.objs.values()) o.seen = false;
    if (game && game.p) {
      this.syncHero(game, dt);
      for (const e of game.enemies) this.syncEnemy(e, dt, game);
      for (const s of game.shots) this.syncShot(s, dt);
      for (const it of game.items) this.syncItem(it, dt);
      for (const s of game.eshots) this.syncEShot(s, dt);
      for (const h of game.hazards) this.syncHazard(h, dt);
      for (const b of game.bosses) this.syncBoss(b, dt, game);
      this.syncCeil(game);
      this.syncShadows(game);
    }
    for (const [id, o] of this.objs) if (!o.seen) { this.dropObj(id, o); this.objs.delete(id); }

    // Dinamik savaş nokta ışıklarını sönümle
    if (this.dlights) {
      for (let i = 0; i < this.dlights.length; i++) {
        const d = this.dlights[i];
        if (i >= this.maxDLights) { d.light.intensity = 0; d.life = 0; continue; }
        if (d.life > 0) {
          d.life = Math.max(0, d.life - dt);
          const u = d.life / Math.max(0.01, d.maxLife);
          d.light.intensity = d.peak * u * u;
        } else {
          d.light.intensity = 0;
        }
      }
    }

    this.placeCamera(dt);
    this.fx.update(dt, this.camera);
    this.post?.update(dt, t);
    if (this.flash > 0) {
      this.flash -= dt;
      this.hemi.intensity = (this.baseHemi || 0.5) + Math.max(0, this.flash) * 2.2;
    }
  }

  syncShadows(game) {
    if (!this.shadowPool || !this.shadowPool.visible) return;
    let n = 0;
    const addSh = (x, y, rad, maxH = 3.5) => {
      if (n >= MAX_SHADOWS) return;
      const sy = this.surfaceUnder(x, y);
      const dh = Math.max(0, y - sy);
      if (dh > maxH) return;
      const fade = 1 - dh / maxH;
      const r = rad * (0.65 + 0.35 * fade);
      this._sm.compose(this._sv.set(x, sy + 0.025, 0.02), this._sq, this._ss.set(r, 1, r * 0.72));
      this.shadowPool.setMatrixAt(n++, this._sm);
    };
    const p = game.p;
    if (p && p.state !== 'ride') addSh(p.x, p.y, 1.35);
    for (const e of game.enemies) {
      if (e.delay > 0 || e.state === 'dead') continue;
      addSh(e.x, e.y, Math.max(1.05, e.w * 1.35), e.fly ? 5.0 : 3.5);
    }
    for (const b of game.bosses) {
      if (b.state === 'gone' || b.state === 'dead') continue;
      addSh(b.x, b.y, b.w * 1.15, 7.0);
    }
    for (const it of game.items) addSh(it.x, it.y, 0.75, 2.2);
    this.shadowPool.count = n;
    this.shadowPool.instanceMatrix.needsUpdate = true;
  }

  syncHero(game, dt) {
    const p = game.p, H = this.heroWrap, hero = this.hero;
    if (!hero) return;
    const ud = hero.userData, rig = ud.rig;
    H.visible = p.state !== 'ride' && !(p.inv > 0 && p.state === 'play' && Math.floor(this.time * 14) % 2 === 0 && p.inv < C.RESPAWN_INV);
    H.position.set(p.x, p.y, 0);
    this.heroFace = damp(this.heroFace ?? 1.1, p.dir * 1.1, 14, dt);
    H.rotation.set(0, this.heroFace, 0);
    const moving = p.ground && Math.abs(p.vx) > 0.4 && p.state === 'play';
    const shoot = p.shoot > 0 ? p.shoot / 0.22 : 0;
    const push = p.push > 0;
    if (p.state === 'dead') {
      ud.pose(this.time, dt, false, 0, false, false, false);
      this.deathSpin = (this.deathSpin || 0) + dt * 9;
      H.rotation.set(0, this.heroFace + this.deathSpin, Math.min(1.4, this.deathSpin * 0.2));
      rig.neck.rotation.x = 0.4;
    } else {
      this.deathSpin = 0;
      ud.pose(this.time, dt, moving, shoot * 0.4, p.spinach > 0, !moving && !shoot && !push && p.ground, shoot > 0 || push, push, push ? 0.3 : 0, shoot, 0, 0, Math.abs(p.vx) / C.WALK);
      if (!p.ground && p.state === 'play') {
        const up = p.vy > 0 ? 1 : 0.5;
        rig.legs[0].rotation.x = -0.75 * up; rig.legs[1].rotation.x = 0.35;
        ud.legPose[0].bend.value = 0.9 * up; ud.legPose[1].bend.value = 0.6;
        if (!shoot) { rig.arms[0].rotation.set(-0.4, 0, -1.3 * up); rig.arms[1].rotation.set(-0.4, 0, 1.3 * up); }
      }
      rig.neck.rotation.y = -p.dir * 0.42;
      if (p.stun > 0) rig.neck.rotation.z = Math.sin(this.time * 20) * 0.2;
    }
    const big = p.spinach > 0 ? 1.45 : 1;
    for (const f of rig.forearms) { const s = damp(f.scale.x, big, 8, dt); f.scale.setScalar(s); }
    this.spinAura.visible = p.spinach > 0;
    if (p.spinach > 0) {
      const k = 0.72 + 0.28 * Math.sin(this.time * 10);
      this.spinAura.scale.set(1.05, 1.25, 1.05);
      this.spinAura.position.y = 0.96;
      this.spinAura.userData?.setPower?.(k * Math.min(1, p.spinach));
      if (this.dlights && this.maxDLights > 0) {
        const d = this.dlights[0];
        if (d.life <= 0.05) { d.light.color.setHex(0x28d844); d.light.position.set(p.x, p.y + 1.0, 1.2); d.light.intensity = 8.5 * k; }
      }
      if (Math.random() < dt * 30 * this.fx.q) this.fx.add('glow', p.x + (Math.random() - 0.5) * 1.1, p.y + Math.random() * 1.8, 0.3, (Math.random() - 0.5) * 0.8, 1.8, 0, { size: 0.08, life: 0.55, color: Math.random() < 0.3 ? 0x9ce838 : 0x28d844 });
    }
  }

  syncEnemy(e, dt, game) {
    const o = this.obj(e.id, () => this.makeEnemy(e));
    const info = o.rig.info;
    o.ph += dt;
    const t = o.ph;
    const inBall = e.state === 'ball' || e.state === 'roll' || e.state === 'shattering';
    o.g.visible = e.delay <= 0;
    const R = C.BALL_R;
    if (inBall) {
      o.ball.visible = true;
      o.cap.visible = false;
      o.g.position.set(e.x, e.y, 0);
      o.ball.position.set(0, R, 0);
      o.ball.scale.setScalar(R);
      o.ball.rotation.z = -e.spin;
      let sx = 0;
      if (e.state === 'ball' && e.ballT < C.BALL_SHAKE) sx = Math.sin(t * 60) * 0.06 * (1 - e.ballT / C.BALL_SHAKE + 0.3);
      o.ball.position.x = sx;
      o.holder.position.set(sx, R * 0.25, 0);
      o.holder.scale.setScalar(0.55);
      o.holder.rotation.set(0, 0, -e.spin * (e.state === 'roll' ? 1 : 0));
      o.rig.root.rotation.y = 0;
      if (e.state === 'roll' && e.rider) o.ball.scale.setScalar(R * 1.08);
      if (e.state === 'roll' && Math.random() < dt * 28 * this.fx.q) {
        this.fx.add('soft', e.x - Math.sign(e.vx) * 0.5, e.y + 0.2, 0.25, -e.vx * 0.12, 0.7, 0, { size: 0.14, grow: 0.18, life: 0.35, color: 0x9cd2ea });
      }
      return;
    }
    o.ball.visible = false;
    o.holder.scale.setScalar(1);
    o.holder.position.set(0, 0, 0);
    const ratio = e.foam / (e.d.foam || 1);
    o.cap.visible = ratio > 0.02 && e.state !== 'dead';
    if (o.cap.visible) {
      const w = Math.max(0.85, e.w) * 1.15;
      o.cap.scale.set(w, Math.max(0.05, (e.h * ratio * 1.15) / 0.55), w);
      o.cap.position.y = e.fly ? e.h * 0.1 : 0;
    }
    o.g.position.set(e.x, e.y, 0);
    if (e.state === 'dead') {
      o.holder.rotation.z += dt * 12 * Math.sign(e.vx || 1);
      o.holder.position.y = e.h * 0.5;
      o.rig.root.position.y = -e.h * 0.5;
      const k = Math.max(0, 1 - e.deadT / 1.4);
      o.holder.scale.setScalar(0.4 + 0.6 * k);
      return;
    }
    o.holder.rotation.z = 0;
    o.rig.root.position.y = 0;
    if (e.kind === 'hurry') o.holder.scale.setScalar(Math.max(0.02, e.fade ?? 1));
    if (e.kind === 'bonus' && o.rig.bones.bubble) o.rig.bones.bubble.visible = e.letter >= 0;
    const fb = FACE[info.anim] ?? 0.9;
    if (e.foam > 0) {
      o.rig.root.rotation.set(0, o.face, 0);
      o.rig.root.position.x = Math.sin(t * 50) * 0.012;
      return;
    }
    o.rig.root.position.x = o.shakeX || 0;
    const speed = Math.min(2, Math.abs(e.vx) / Math.max(1, e.d.speed || 1));
    o.face = damp(o.face, e.dir * fb, 10, dt);
    animate(o, t, speed, e, dt);
    o.rig.root.rotation.set(o.tiltX || 0, o.face + (o.spinY || 0), 0);
    if (e.angry && Math.random() < dt * 10 * this.fx.q) this.fx.add('glow', e.x + (Math.random() - 0.5) * 0.5, e.y + e.h, 0.2, 0, 1.3, 0, { size: 0.08, life: 0.4, color: 0xe03224 });
    if (e.kind === 'fireball' && Math.random() < dt * 30 * this.fx.q) this.fx.add('glow', e.x + (Math.random() - 0.5) * 0.3, e.y + 0.3, 0.2, 0, 1.5, 0, { size: 0.10, life: 0.35, color: Math.random() < 0.5 ? 0xe85a10 : 0xf0aa24 });
    if (e.kind === 'bomber' && Math.random() < dt * 26 * this.fx.q) this.fx.add('glow', e.x + 0.05, e.y + 0.86, 0.1, (Math.random() - 0.5) * 0.8, 1.2, 0, { size: 0.05, life: 0.25, color: 0xec941c });
    if (e.kind === 'climber' && Math.random() < dt * 8 * this.fx.q) this.fx.add('glow', e.x + (Math.random() - 0.5) * 0.6, e.y + 0.4, 0.2, 0, 0.9, 0, { size: 0.06, life: 0.5, color: 0xe85a10 });
    if (e.kind === 'whirl' && e.act === 'whirl' && Math.random() < dt * 40 * this.fx.q) this.fx.add('soft', e.x + (Math.random() - 0.5), e.y + Math.random() * 1.2, 0.3, (Math.random() - 0.5) * 3, 1.5, 0, { size: 0.14, grow: 0.3, life: 0.4, color: 0x6cbce4 });
  }

  syncBoss(bs, dt, game) {
    const o = this.obj('boss' + bs.id, () => { const g = new T.Group(), holder = new T.Group(); g.add(holder); return { g, holder, rig: null, tier: -1, ph: 0, face: -0.7, kind: 'boss' }; });
    if (o.tier !== bs.tier) {
      if (o.rig) o.holder.remove(o.rig.root);
      o.rig = cloneRig(bossTemplate(bs.i, bs.v, bs.tier));
      o.rig.root.traverse((m) => { if (m.isMesh && m.material === MAT) { m.castShadow = true; m.receiveShadow = true; } });
      o.holder.add(o.rig.root);
      if (o.tier >= 0) {
        this.fx.burst('glow', bs.x, bs.y + bs.h * 0.6, 0.8, 30, { speed: 6.5, size: 0.15, life: 0.65, color: [0xe03220, 0xe89c18, 0xf2c048] });
        this.fx.ring(bs.x, bs.y + bs.h * 0.5, 0.8, { from: 0.5, to: 3.4, life: 0.42, color: 0xe86418 });
        this.shockAt(bs.x, bs.y + bs.h * 0.5, 0.85, 0.45);
        this.flashLight(bs.x, bs.y + bs.h * 0.6, 1.6, 0xe86418, 22, 0.42);
      }
      o.tier = bs.tier;
    }
    o.ph += dt;
    if (bs.state === 'gone') { o.g.visible = false; return; }
    o.g.visible = true;
    const info = o.rig.info;
    let y = bs.y;
    if (bs.state === 'intro') y += Math.max(0, bs.t - 0.8) * 8;
    o.g.position.set(bs.x, y, -0.2);
    o.face = damp(o.face, (bs.dir || -1) * (FACE[info.anim] ?? 0.7), 6, dt);
    const flick = bs.inv > 0 && Math.floor(o.ph * 20) % 2 === 0;
    o.holder.scale.set(flick ? 1.06 : 1, flick ? 0.94 : 1, 1);
    if (bs.state === 'dead') {
      o.holder.rotation.z = Math.sin(o.ph * 30) * 0.08;
      o.holder.scale.multiplyScalar(Math.max(0.01, bs.t / 2.6));
      if (Math.random() < dt * 20 * this.fx.q) {
        this.fx.burst('glow', bs.x + (Math.random() - 0.5) * bs.w, bs.y + Math.random() * bs.h, 0.5, 6, { speed: 5.5, size: 0.15, life: 0.55, color: [0xf0a820, 0xe84c18, 0xf4c858] });
        this.flashLight(bs.x, bs.y + bs.h * 0.5, 1.5, 0xe88020, 18, 0.25);
      }
      return;
    }
    o.holder.rotation.z = 0;
    const speed = Math.min(2, Math.abs(bs.vx) / 2);
    animate(o, o.ph, speed, { ...bs, boss: true, ground: bs.ground !== false || bs.fly }, dt);
    o.rig.root.rotation.set(0, o.face, 0);
    if (bs.act === 'blow' && Math.random() < dt * 30 * this.fx.q) this.fx.add('soft', bs.x + bs.dir * 1.3, bs.y + bs.h * 0.42, 0.4, bs.dir * 3, 0.3, 0, { size: 0.14, grow: 0.3, life: 0.4, color: 0x8ccce8 });
  }

  syncCeil(game) {
    const c = game.ceil;
    if (!c) { if (this.ceilObj) this.ceilObj.visible = false; return; }
    if (!this.ceilObj) { this.ceilObj = ceilingMesh(); this.scene.add(this.ceilObj); }
    this.ceilObj.visible = true;
    this.ceilObj.position.set(8, c.y, 0);
  }

  syncShot(s, dt) {
    const o = this.obj(s.id, () => ({ g: shotMesh(), kind: 'shot' }));
    o.g.position.set(s.x, s.y, 0.1);
    o.g.scale.setScalar(s.big ? 1.9 : 1 + (s.pow - 1) * 0.3);
    o.g.rotation.z += dt * 8;
    if (Math.random() < dt * 24 * this.fx.q) this.fx.add('soft', s.x, s.y, 0.1, -s.vx * 0.05, 0.45, 0, { size: 0.09, life: 0.35, color: 0x9cd4ee });
  }

  syncItem(it, dt) {
    const o = this.obj(it.id, () => ({ g: itemMesh(it.k, ['P', 'O', 'P', 'E', 'Y', 'E'][it.letter ?? 0]), kind: 'item', own: true }));
    const bob = Math.sin(this.time * 4 + it.id) * 0.08;
    o.g.position.set(it.x, it.y + 0.35 + bob, 0.2);
    o.g.rotation.y += dt * 2;
    if (it.k === 'altin' && !o.fixed) { o.g.children[0].rotation.x = Math.PI / 2; o.fixed = true; }
    o.g.visible = it.t < 9 || Math.floor(this.time * 10) % 2 === 0;
    const sc = Math.min(1, it.t * 5);
    o.g.scale.setScalar(sc);
  }

  syncEShot(s, dt) {
    const o = this.obj(s.id, () => ({ g: projMesh(s.kind, s.carry), kind: 'eshot' }));
    o.g.position.set(s.x, s.y, 0.15);
    if (s.kind === 'star') o.g.rotation.z = s.spin * 2;
    else if (s.kind === 'bone' || s.kind === 'ice' || s.kind === 'urchin') o.g.rotation.z = s.spin;
    else if (s.kind === 'egg' || s.kind === 'pbomb') o.g.rotation.z = Math.atan2(s.vy, s.vx) * 0.3;
    else if (s.kind === 'bubble') { const k = 1 + Math.sin(this.time * 5 + s.id) * 0.05; o.g.scale.set(k, 2 - k, k); }
    const sp = o.g.getObjectByName('spark');
    if (sp) { sp.scale.setScalar(0.055 + Math.random() * 0.055); if (Math.random() < dt * 28 * this.fx.q) this.fx.add('glow', s.x, s.y + 0.4, 0.15, 0, 1.3, 0, { size: 0.05, life: 0.25, color: 0xec941c }); }
    const tr = { fire: [0xe85a10, 0xf0a820], orb: [0xf0b228], pearl: [0x9cd8f0, 0xd460a8] }[s.kind];
    if (tr && Math.random() < dt * 32 * this.fx.q) this.fx.add('glow', s.x, s.y, 0.1, -s.vx * 0.05, 0.3, 0, { size: 0.12, life: 0.35, color: tr[Math.floor(Math.random() * tr.length)] });
  }

  syncHazard(h, dt) {
    const key = 'hz' + (h.uid ??= Math.random());
    if (h.kind === 'lava') {
      const o = this.obj(key, () => ({ g: lavaMesh(), kind: 'hz' }));
      o.g.position.set(h.x, h.y + 0.02, 0);
      const grow = h.warn > 0 ? 1 - h.warn / 0.4 : Math.min(1, h.on * 1.5);
      o.g.scale.set(Math.max(0.01, h.w * grow), 1, 1);
      if (h.warn <= 0 && Math.random() < dt * 12 * this.fx.q) this.fx.add('glow', h.x + (Math.random() - 0.5) * h.w, h.y + 0.1, 0.2, 0, 1.3, 0, { size: 0.07, life: 0.5, color: Math.random() < 0.5 ? 0xe85a10 : 0xf0a820 });
    } else if (h.kind === 'flame') {
      const o = this.obj(key, () => ({ g: flameMesh(), kind: 'hz' }));
      o.g.position.set(h.x, h.y, 0);
      const on = h.on > 0, warn = h.warn > 0;
      o.g.scale.set(1, on ? 1 + Math.sin(this.time * 30) * 0.08 : warn ? 0.25 + Math.random() * 0.1 : 0.06, 1);
      if (on && Math.random() < dt * 28 * this.fx.q) this.fx.add('glow', h.x + (Math.random() - 0.5) * 0.5, h.y + Math.random() * 1.2, 0.3, 0, 2.1, 0, { size: 0.10, life: 0.4, color: Math.random() < 0.5 ? 0x28d898 : 0x2884dc });
    } else {
      this.obj(key, () => ({ g: new T.Group(), kind: 'hz' }));
    }
  }

  // ───────── Ortam parçacıkları ─────────
  ambient(dt) {
    const w = this.world;
    if (!w) return;
    const q = this.fx.q;
    if (w.snow && Math.random() < dt * 45 * q) this.fx.add('soft', -6 + Math.random() * 28, 15, -2 + Math.random() * 4, (Math.random() - 0.3) * 0.6, -1.2 - Math.random(), 0, { size: 0.06 + Math.random() * 0.06, life: 12, fade: false, color: 0xbcd8ea });
    if (w.bubbles && Math.random() < dt * 18 * q) this.fx.add('glow', -6 + Math.random() * 28, -0.5, -3 + Math.random() * 3, 0, 1.2 + Math.random(), 0, { size: 0.055 + Math.random() * 0.075, life: 12, fade: false, color: 0x3ec8e8 });
    if (w.rain && Math.random() < dt * 65 * q) this.fx.add('soft', -6 + Math.random() * 28, 15, -4 + Math.random() * 6, -2.2, -16, 0, { size: 0.035, life: 1.2, fade: false, color: 0x7698be });
    if (w.lightning && Math.random() < dt * 0.08) {
      this.flash = 0.18;
      this.lightningSound = true;
      this.post?.triggerPunch(0.005, 0.22);
    }
  }

  // ───────── Olay efektleri (3B şok halkaları + dengeli dinamik ışık + optik darbe) ─────────
  event(ev, game) {
    const fx = this.fx, p = game?.p;
    switch (ev.t) {
      case 'shot': fx.burst('soft', ev.s.x, ev.s.y, 0.15, 5, { speed: 1.7, size: 0.1, life: 0.3, color: 0x9cd4ee }); break;
      case 'pop': fx.burst('soft', ev.x, ev.y, 0.2, ev.big ? 12 : 7, { speed: 2.6, size: 0.14, life: 0.4, color: 0xb6def0, g: 4 }); break;
      case 'foam': fx.burst('soft', ev.e.x, ev.e.y + ev.e.h * 0.5, 0.3, 7, { speed: 2.2, size: 0.15, life: 0.45, color: 0xaad8ee, g: 6 }); break;
      case 'ball':
        fx.burst('soft', ev.e.x, ev.e.y + 0.8, 0.3, 16, { speed: 3.8, size: 0.22, life: 0.55, color: [0xbce2f2, 0x7ac2e4], g: 5 });
        fx.ring(ev.e.x, ev.e.y + 0.8, 0.35, { from: 0.3, to: 1.7, life: 0.3, color: 0x56c8ea });
        break;
      case 'kick':
        fx.burst('glow', ev.e.x, ev.e.y + 0.8, 0.45, 14, { speed: 5.5, size: 0.1, life: 0.35, color: [0x68d4f4, 0x389ce4] });
        fx.ring(ev.e.x, ev.e.y + 0.8, 0.45, { from: 0.25, to: 1.9, life: 0.28, color: 0x48c6ec });
        this.flashLight(ev.e.x, ev.e.y + 0.8, 1.2, 0x48c6ec, 12, 0.22);
        break;
      case 'bounce':
        fx.burst('glow', ev.e.x - Math.sign(ev.e.vx) * 0.8, ev.e.y + 0.8, 0.4, 10, { speed: 4.5, size: 0.08, life: 0.3, color: 0xf0aa28 });
        fx.ring(ev.e.x - Math.sign(ev.e.vx) * 0.7, ev.e.y + 0.8, 0.4, { from: 0.2, to: 1.35, life: 0.24, color: 0xf0aa28 });
        this.shake = Math.max(this.shake, 0.16);
        break;
      case 'kill':
        fx.burst('glow', ev.e.x, ev.e.y + 0.7, 0.5, 16 + (ev.combo || 0) * 3, { speed: 6.5, size: 0.11, life: 0.65, color: [0xf0aa20, 0xe03a78, 0x32b8f0, 0x42d868], g: 6 });
        fx.ring(ev.e.x, ev.e.y + 0.7, 0.5, { from: 0.25, to: 1.9 + (ev.combo || 0) * 0.22, life: 0.32, color: 0xf0b228 });
        this.flashLight(ev.e.x, ev.e.y + 0.7, 1.3, 0xf0a828, 14, 0.26);
        break;
      case 'shatter':
        fx.burst('soft', ev.x, ev.y + 0.8, 0.4, 24, { speed: 6.2, size: 0.24, life: 0.7, color: [0xbce2f2, 0x7ac2e4], g: 9 });
        fx.ring(ev.x, ev.y + 0.8, 0.45, { from: 0.3, to: 2.5, life: 0.36, color: 0x58ccf0 });
        this.shockAt(ev.x, ev.y + 0.8, 0.65, 0.38);
        this.shake = Math.max(this.shake, 0.32);
        break;
      case 'free': fx.burst('soft', ev.e.x, ev.e.y + 0.8, 0.4, 16, { speed: 5, size: 0.2, life: 0.5, color: 0xb6def0, g: 8 }); break;
      case 'jump': if (p) fx.burst('soft', p.x, p.y + 0.05, 0.3, 5, { speed: 1.3, size: 0.14, life: 0.35, color: 0xbca88c }); break;
      case 'land': fx.burst('soft', ev.x, ev.y + 0.05, 0.3, 6, { speed: 1.7, size: 0.14, life: 0.35, color: 0xbca88c }); break;
      case 'die':
        fx.burst('glow', ev.x, ev.y + 1, 0.5, 28, { speed: 7.5, size: 0.13, life: 0.85, color: [0xe02c1c, 0xf0a820, 0xf4c850], g: 6 });
        fx.ring(ev.x, ev.y + 1, 0.5, { from: 0.3, to: 2.8, life: 0.42, color: 0xe84220 });
        this.shockAt(ev.x, ev.y + 1, 0.9, 0.48);
        this.post?.triggerPunch(0.012, 0.16);
        this.flashLight(ev.x, ev.y + 1, 1.5, 0xe84220, 22, 0.42);
        this.shake = 0.65;
        break;
      case 'explode':
        fx.burst('glow', ev.x, ev.y, 0.4, 22, { speed: 6.8, size: 0.16, life: 0.48, color: [0xf08814, 0xdc3810, 0xf2ba28] });
        fx.burst('soft', ev.x, ev.y, 0.2, 14, { speed: 2.8, size: 0.38, grow: 0.65, life: 0.85, color: 0x3e3842, up: 1.1 });
        fx.ring(ev.x, ev.y, 0.45, { from: 0.3, to: 2.9, life: 0.38, color: 0xe87c18 });
        this.shockAt(ev.x, ev.y, 1.0, 0.45);
        this.flashLight(ev.x, ev.y, 1.5, 0xe87818, 24, 0.40);
        this.shake = Math.max(this.shake, 0.4);
        break;
      case 'splat': fx.burst('solid', ev.x, ev.y, 0.2, 8, { speed: 3.2, size: 0.08, life: 0.45, g: 10, color: { fire: 0xe85a10, star: 0xd8621c, pearl: 0xc498c8, ice: 0x5cb8e4, urchin: 0x3a184c }[ev.kind] ?? 0xc8b896 }); break;
      case 'quake':
        this.shake = Math.max(this.shake, 0.6);
        this.shockAt(8, 2, 0.85, 0.5);
        this.post?.triggerPunch(0.007, 0.08);
        for (let i = 0; i < 22; i++) fx.add('soft', Math.random() * 16, 1.05, 0.5, (Math.random() - 0.5) * 3, 1.1 + Math.random() * 2.2, 0, { size: 0.28, grow: 0.35, life: 0.65, color: 0x9c8870 });
        break;
      case 'bosshit':
        fx.burst('glow', ev.b.x, ev.b.y + ev.b.h * 0.6, 0.8, ev.big ? 28 : 7, { speed: ev.big ? 8.5 : 3.5, size: 0.13, life: 0.55, color: [0xf4c438, 0xe86418, 0xe03220] });
        if (ev.big) {
          fx.ring(ev.b.x, ev.b.y + ev.b.h * 0.6, 0.85, { from: 0.4, to: 3.4, life: 0.38, color: 0xf0aa24 });
          this.shockAt(ev.b.x, ev.b.y + ev.b.h * 0.6, 0.95, 0.44);
          this.post?.triggerPunch(0.010, 0.12);
          this.flashLight(ev.b.x, ev.b.y + ev.b.h * 0.6, 1.8, 0xf0a024, 24, 0.36);
          this.shake = Math.max(this.shake, 0.45);
        }
        break;
      case 'bossdie':
        this.shake = 1.1;
        this.flash = 0.22;
        this.shockAt(8, 6, 1.35, 0.72);
        this.post?.triggerPunch(0.016, 0.24);
        this.flashLight(8, 6, 2.5, 0xf0aa32, 34, 0.65);
        break;
      case 'pickup': fx.burst('glow', ev.it.x, ev.it.y + 0.4, 0.4, 12, { speed: 3.4, size: 0.085, life: 0.45, color: [0xf0b828, 0xffe070] }); break;
      case 'spinach':
        if (p) {
          fx.burst('glow', p.x, p.y + 1, 0.5, 32, { speed: 6.5, size: 0.13, life: 0.75, color: [0x28d844, 0x8ce838, 0xf0c830] });
          fx.ring(p.x, p.y + 1, 0.5, { from: 0.3, to: 3.2, life: 0.44, color: 0x32dc48 });
          this.shockAt(p.x, p.y + 1, 0.8, 0.45);
          this.post?.triggerPunch(0.008, 0.10);
          this.flashLight(p.x, p.y + 1, 1.6, 0x32dc48, 22, 0.45);
        }
        break;
      case 'clear': for (let i = 0; i < 70 * this.fx.q; i++) fx.add('solid', 1 + Math.random() * 14, 14, (Math.random() - 0.5), (Math.random() - 0.5) * 2.2, -1 - Math.random() * 2, 0, { size: 0.09, life: 3.2, spin: 8, g: 1, fade: false, color: [0xdc2838, 0xeca418, 0x249ce8, 0x28b848, 0xc848c8][i % 5] }); break;
      case 'ghost': fx.burst('soft', ev.e.x, ev.e.y, 0.3, 22, { speed: 3.2, size: 0.32, grow: 0.5, life: 0.8, color: 0x522e78 }); break;
      case 'minion': fx.burst('soft', ev.e.x, ev.e.y + 0.5, 0.3, 9, { speed: 2.2, size: 0.26, grow: 0.3, life: 0.5, color: 0xb2d8ec }); break;
      case 'pulse':
        fx.burst('glow', ev.e.x, ev.e.y + 0.6, 0.3, 18, { speed: 4.4, size: 0.1, life: 0.35, color: [0x2cd4f0, 0xc840a8] });
        fx.ring(ev.e.x, ev.e.y + 0.6, 0.35, { from: 0.25, to: 2.2, life: 0.32, color: 0x2cd4f0 });
        this.flashLight(ev.e.x, ev.e.y + 0.6, 1.2, 0x2cd4f0, 14, 0.28);
        break;
      case 'level': this.introT = 1; break;
      case 'thaw': fx.burst('soft', ev.e.x, ev.e.y + ev.e.h * 0.5, 0.3, 7, { speed: 2.2, size: 0.14, life: 0.4, color: 0x9cd2ea, g: 4 }); break;
      case 'deflect':
        fx.burst('glow', ev.x, ev.y, 0.25, 10, { speed: 4.2, size: 0.075, life: 0.3, color: 0x52c4ec });
        fx.ring(ev.x, ev.y, 0.25, { from: 0.15, to: 1.1, life: 0.22, color: 0x52c4ec });
        break;
      case 'whirl': fx.burst('soft', ev.e.x, ev.e.y + 0.5, 0.4, 16, { speed: 4.2, size: 0.22, grow: 0.32, life: 0.5, color: 0x52b8e0 }); break;
      case 'melt': fx.burst('soft', ev.e.x, ev.e.y + 0.8, 0.5, 14, { speed: 2.2, size: 0.22, grow: 0.4, life: 0.6, color: 0xa4b0b8, up: 1 }); break;
      case 'fizzle': fx.burst('soft', ev.x, ev.y + 0.3, 0.2, 12, { speed: 2.2, size: 0.22, grow: 0.4, life: 0.6, color: 0x505058, up: 1 }); break;
      case 'hatch': fx.burst('solid', ev.x, ev.y + 0.2, 0.2, 12, { speed: 3.2, size: 0.08, life: 0.5, g: 10, color: ev.k === 'e' ? 0xc8baa0 : 0x2c303c }); break;
      case 'bubblePop':
        fx.burst('soft', ev.x, ev.y, 0.4, 16, { speed: 3.8, size: 0.14, life: 0.4, color: [0x78c4e4, 0xb6def0] });
        fx.ring(ev.x, ev.y, 0.4, { from: 0.3, to: 1.5, life: 0.25, color: 0x58c8ec });
        break;
      case 'teleport':
        fx.burst('glow', ev.e.x, ev.e.y + 0.7, 0.6, 22, { speed: 4.4, size: 0.13, life: 0.55, color: [0x48d838, 0x208828] });
        fx.ring(ev.e.x, ev.e.y + 0.7, 0.6, { from: 0.25, to: 2.2, life: 0.35, color: 0x48d838 });
        this.flashLight(ev.e.x, ev.e.y + 0.7, 1.4, 0x48d838, 15, 0.35);
        break;
      case 'wisp': fx.burst('soft', ev.e.x, ev.e.y, 0.3, 9, { speed: 2.2, size: 0.22, grow: 0.3, life: 0.5, color: 0x40c898 }); break;
      case 'bonusGet':
        fx.burst('glow', ev.e.x, ev.e.y + 0.6, 0.5, 24, { speed: 5.5, size: 0.11, life: 0.65, color: [0xf0aa20, 0xffe068] });
        fx.ring(ev.e.x, ev.e.y + 0.6, 0.5, { from: 0.25, to: 2.5, life: 0.38, color: 0xf0aa20 });
        this.flashLight(ev.e.x, ev.e.y + 0.6, 1.5, 0xf0aa20, 18, 0.35);
        break;
      case 'perch': case 'takeoff': fx.burst('soft', ev.e.x, ev.e.y + 0.2, 0.3, 6, { speed: 1.6, size: 0.12, life: 0.35, color: 0xb8aa98 }); break;
    }
  }

  render() {
    if (this.post?.enabled) this.post.render(this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
  }
}

function idle() { return new Promise((r) => setTimeout(r, 0)); }
function dispose(root) {
  root.traverse((o) => {
    if (o.isMesh || o.isPoints) {
      o.geometry?.dispose();
      if (o.material && o.material !== MAT && o.material !== FOAM_MAT && !o.material.userData?._shared) o.material.dispose?.();
    }
  });
}
