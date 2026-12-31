// Three.js görünümü: sahne, kamera, ışık, varlıkların 3D karşılıkları, efektler
import * as T from '../lib/three.module.js';
import { C, GRAPHICS, WORLDS } from './config.js';
import { makeHero } from './hero/hero.js';
import { enemyTemplate, ENEMY_KEYS } from './enemies3d.js';
import { bossTemplate } from './bosses3d.js';
import { cloneRig } from './kit.js';
import { buildWorld, buildPlatforms } from './worlds3d.js';
import { foamGeo, foamCapGeo, shotMesh, itemMesh, projMesh, tentacleMesh, warnMesh } from './props3d.js';
import { MAT } from './kit.js';
import { FX } from './fx.js';

const FACE = { biped: 0.95, crab: 0.22, bird: 1.25, float: 0.9, octo: 0.5, jelly: 0, waddle: 0.9, ghost: 0.55, boss: 0.75, kraken: 0.2 };
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const TAU = Math.PI * 2;

export class View {
  constructor(canvas, gr = 2) {
    this.canvas = canvas;
    this.gr = gr;
    const G = GRAPHICS[gr];
    this.renderer = new T.WebGLRenderer({ canvas, antialias: G.aa, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = G.shadow > 0;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(30, 1, 0.5, 500);
    this.hemi = new T.HemisphereLight(0xffffff, 0x664433, 1);
    this.scene.add(this.hemi);
    this.amb = new T.AmbientLight(0xffffff, 0.2);
    this.scene.add(this.amb);
    this.sun = new T.DirectionalLight(0xffffff, 2);
    this.sun.castShadow = G.shadow > 0;
    if (G.shadow) {
      this.sun.shadow.mapSize.set(G.shadow, G.shadow);
      const sc = this.sun.shadow.camera;
      sc.left = -12; sc.right = 12; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 60;
      this.sun.shadow.bias = -0.0008;
      this.sun.shadow.normalBias = 0.03;
    }
    this.sun.target.position.set(8, 7, 0);
    this.scene.add(this.sun, this.sun.target);
    this.fx = new FX(this.scene, G.fx);
    this.worlds = new Map();
    this.objs = new Map();
    this.shake = 0;
    this.flash = 0;
    this.time = 0;
    this.camFit = { dist: 40 };
    this.tmpV = new T.Vector3();
    this.setGraphics(gr);
  }

  setGraphics(gr) {
    this.gr = gr;
    const G = GRAPHICS[gr];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, G.dpr));
    this.renderer.shadowMap.enabled = G.shadow > 0;
    this.sun.castShadow = G.shadow > 0;
    this.fx.q = G.fx;
    this.resize();
  }

  // ───────── Yükleme ─────────
  async load(progress = () => {}) {
    progress(0.05);
    this.hero = await makeHero();
    const box = new T.Box3().setFromObject(this.hero);
    this.heroScale = 1.78 / (box.max.y - box.min.y);
    this.hero.scale.setScalar(this.heroScale);
    this.hero.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    this.heroWrap = new T.Group();
    this.heroWrap.add(this.hero);
    this.scene.add(this.heroWrap);
    this.spinAura = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0x6aff5a, transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false }));
    this.spinAura.visible = false;
    this.heroWrap.add(this.spinAura);
    progress(0.35);
    // Şablonları önceden kur (ilk görünüşte takılma olmasın)
    const keys = ENEMY_KEYS;
    for (let i = 0; i < keys.length; i++) {
      enemyTemplate(keys[i]);
      progress(0.35 + 0.3 * (i / keys.length));
      await idle();
    }
    for (let i = 0; i < 5; i++) { bossTemplate(i); progress(0.65 + 0.1 * (i / 5)); await idle(); }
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
    this.amb.intensity = w.amb;
    this.baseHemi = w.hemi[2];
  }

  // ───────── Bölüm ─────────
  async setLevel(lv) {
    await this.useWorld(lv.theme);
    if (this.plat) { this.scene.remove(this.plat); this.plat.geometry.dispose(); }
    this.plat = buildPlatforms(lv.theme, lv.tiles);
    this.scene.add(this.plat);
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
    this.renderer.setSize(w, h, false);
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
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 0.5 : 0, sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 0.5 : 0;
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
    const cap = new T.Mesh(foamCapGeo(), MAT);
    cap.visible = false;
    cap.castShadow = true;
    g.add(cap);
    const ball = new T.Group();
    const bm = new T.Mesh(foamGeo(), MAT);
    bm.castShadow = true;
    ball.add(bm);
    ball.visible = false;
    g.add(ball);
    rig.root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    return { g, holder, rig, cap, ball, bm, ph: Math.random() * 10, face: 0, kind: 'enemy' };
  }

  // ───────── Kare güncellemesi ─────────
  sync(game, dt) {
    this.time += dt;
    const t = this.time;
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
      if (game.boss) this.syncBoss(game.boss, dt, game);
    }
    for (const [id, o] of this.objs) if (!o.seen) { this.dropObj(id, o); this.objs.delete(id); }
    this.fx.update(dt);
    if (this.flash > 0) {
      this.flash -= dt;
      this.hemi.intensity = this.baseHemi + Math.max(0, this.flash) * 6;
    }
    this.placeCamera(dt);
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
      H.rotation.z += dt * 0;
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
      const k = 0.5 + 0.5 * Math.sin(this.time * 10);
      this.spinAura.scale.set(1.1, 1.3, 1.1);
      this.spinAura.position.y = 0.95;
      this.spinAura.material.opacity = 0.12 + k * 0.1 * Math.min(1, p.spinach);
      if (Math.random() < dt * 30) this.fx.add('glow', p.x + (Math.random() - 0.5), p.y + Math.random() * 1.8, 0.3, 0, 1.5, 0, { size: 0.07, life: 0.6, color: 0x8aff6a });
    }
  }

  syncEnemy(e, dt, game) {
    const o = this.obj(e.id, () => this.makeEnemy(e));
    const info = o.rig.info, b = o.rig.bones;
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
      // düşman topun içinde küçülmüş, başı dışarıda
      o.holder.position.set(sx, R * 0.25, 0);
      o.holder.scale.setScalar(0.55);
      o.holder.rotation.set(0, 0, -e.spin * (e.state === 'roll' ? 1 : 0));
      o.rig.root.rotation.y = 0;
      if (e.state === 'roll' && e.rider) o.ball.scale.setScalar(R * 1.08);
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
    const stuck = ratio >= C.STUCK_AT;
    const speed = stuck ? 0 : Math.min(2, Math.abs(e.vx) / Math.max(1, e.d.speed));
    const fb = FACE[info.anim] ?? 0.9;
    o.face = damp(o.face, e.dir * fb, 10, dt);
    o.rig.root.rotation.set(0, o.face, 0);
    this.animate(o, info.anim, t, speed, e, dt);
    if (e.angry && Math.random() < dt * 8) this.fx.add('glow', e.x + (Math.random() - 0.5) * 0.5, e.y + e.h, 0.2, 0, 1.2, 0, { size: 0.07, life: 0.4, color: 0xff4a3a });
  }

  animate(o, anim, t, speed, e, dt) {
    const b = o.rig.bones;
    const walk = t * (6 + speed * 6);
    const sw = Math.sin(walk) * speed;
    const air = e && !e.ground && !e.fly;
    if (anim === 'biped' || anim === 'boss') {
      if (b.legL) { b.legL.rotation.x = air ? -0.5 : sw * 0.7; b.legR.rotation.x = air ? 0.3 : -sw * 0.7; }
      if (b.body) { b.body.position.y = (b.body.userData.y0 ??= b.body.position.y) + Math.abs(sw) * 0.04; b.body.rotation.x = e?.act === 'charge' ? 0.35 : 0; }
      if (b.armL) { b.armL.rotation.x = -sw * 0.6; b.armR.rotation.x = sw * 0.6; b.armL.rotation.z = air ? -0.9 : -0.1; b.armR.rotation.z = air ? 0.9 : 0.1; }
      if (e?.act === 'aim' && b.armR) { b.armR.rotation.x = -2.2 + (e.actT || 0) * 1.5; }
      if (e?.boss && e.act === 'lunge' && b.armR) b.armR.rotation.x = -1.4;
      if (b.head) b.head.rotation.y = Math.sin(t * 1.3) * 0.15;
    } else if (anim === 'crab') {
      const s2 = Math.sin(t * 16) * (0.15 + speed * 0.25);
      if (b.legL) { b.legL.rotation.z = s2; b.legR.rotation.z = -s2; }
      if (b.armL) { b.armL.rotation.z = Math.sin(t * 5) * 0.15 - 0.05; b.armR.rotation.z = -Math.sin(t * 5 + 1) * 0.15 + 0.05; }
      if (e?.boss && e.act === 'lunge') { b.armL.rotation.x = -0.6; b.armR.rotation.x = -0.6; }
      if (b.body) b.body.position.y = (b.body.userData.y0 ??= b.body.position.y) + Math.abs(Math.sin(t * 16)) * 0.03 * (speed + 0.2);
    } else if (anim === 'bird') {
      const f = Math.sin(t * 14);
      if (b.wingL) { b.wingL.rotation.z = f * 0.7; b.wingR.rotation.z = -f * 0.7; }
      if (b.body) b.body.rotation.x = e?.act === 'dive' ? 0.6 : 0.1;
      if (b.legL) { b.legL.rotation.x = 0.8; b.legR.rotation.x = 0.8; }
    } else if (anim === 'float') {
      if (b.body) {
        b.body.position.y = (b.body.userData.y0 ??= b.body.position.y) + Math.sin(t * 2.4) * 0.06;
        const inf = e?.inflate ?? 0;
        b.body.scale.setScalar(1 + inf * 0.18);
      }
      if (b.wingL) { b.wingL.rotation.y = Math.sin(t * 8) * 0.5; b.wingR.rotation.y = -Math.sin(t * 8) * 0.5; }
    } else if (anim === 'octo' || anim === 'jelly' || anim === 'kraken') {
      const legs = o.rig.info.legs || [];
      const amp = anim === 'kraken' ? 0.22 : 0.35;
      legs.forEach((nm, i) => {
        const L = b[nm];
        if (!L) return;
        L.rotation.x = Math.sin(t * (anim === 'jelly' ? 3 : 6) + i * 1.3) * amp * (0.5 + speed);
        L.rotation.z = Math.cos(t * 4 + i) * amp * 0.6;
      });
      if (b.body) {
        const y0 = (b.body.userData.y0 ??= b.body.position.y);
        if (anim === 'jelly') {
          const p = Math.sin(t * 3);
          b.body.scale.set(1 + p * 0.06, 1 - p * 0.08, 1 + p * 0.06);
          if (e?.pulse > 0 && Math.random() < dt * 40) this.fx.add('glow', e.x + (Math.random() - 0.5) * 1.6, e.y + Math.random() * 1.2, 0.3, 0, 0, 0, { size: 0.09, life: 0.15, color: 0x9ff3ff });
        } else b.body.position.y = y0 + Math.sin(t * 3) * 0.05;
      }
    } else if (anim === 'waddle') {
      const slide = e?.act === 'charge' || e?.act === 'slide';
      if (b.body) {
        b.body.rotation.z = slide ? 0 : Math.sin(walk * 0.5) * 0.12 * (speed + 0.2);
        b.body.rotation.x = slide ? 1.25 : 0;
        b.body.position.y = slide ? 0.35 : 0;
      }
      if (b.armL) { b.armL.rotation.z = -0.3 - Math.abs(Math.sin(t * 6)) * 0.4; b.armR.rotation.z = 0.3 + Math.abs(Math.sin(t * 6)) * 0.4; }
      if (b.legL) { b.legL.rotation.x = sw * 0.4; b.legR.rotation.x = -sw * 0.4; }
    } else if (anim === 'ghost') {
      if (b.body) b.body.position.y = (b.body.userData.y0 ??= b.body.position.y) + Math.sin(t * 2.2) * 0.1;
      if (b.armL) { b.armL.rotation.z = Math.sin(t * 3) * 0.3; b.armR.rotation.z = -Math.sin(t * 3 + 1) * 0.3; }
      const ph = e?.phase > 0;
      o.rig.root.visible = !ph || Math.floor(t * 12) % 3 === 0;
    }
  }

  syncBoss(bs, dt, game) {
    const o = this.obj('boss' + bs.id, () => {
      const rig = cloneRig(bossTemplate(bs.i));
      const g = new T.Group();
      const holder = new T.Group();
      holder.add(rig.root);
      g.add(holder);
      rig.root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
      return { g, holder, rig, ph: 0, face: -0.7, kind: 'boss' };
    });
    o.ph += dt;
    if (bs.state === 'gone') { o.g.visible = false; return; }
    o.g.visible = true;
    const info = o.rig.info;
    let y = bs.y;
    if (bs.state === 'intro') y += Math.max(0, bs.t - 0.8) * 8;
    o.g.position.set(bs.x, y, -0.2);
    o.face = damp(o.face, (bs.dir || -1) * (FACE[info.anim] ?? 0.7), 6, dt);
    o.rig.root.rotation.y = o.face;
    const flick = bs.inv > 0 && Math.floor(o.ph * 20) % 2 === 0;
    const sc = bs.fade ?? 1;
    o.holder.scale.set(sc * (flick ? 1.06 : 1), sc * (flick ? 0.94 : 1), sc);
    if (bs.state === 'dead') {
      o.holder.rotation.z = Math.sin(o.ph * 30) * 0.08;
      o.holder.scale.multiplyScalar(Math.max(0.01, bs.t / 2.6));
      if (Math.random() < dt * 20) this.fx.burst('glow', bs.x + (Math.random() - 0.5) * bs.w, bs.y + Math.random() * bs.h, 0.5, 6, { speed: 5, size: 0.15, life: 0.5, color: [0xffd24a, 0xff6a3a, 0xffffff] });
      return;
    }
    o.holder.rotation.z = 0;
    const speed = Math.min(2, Math.abs(bs.vx) / 2);
    this.animate(o, info.anim, o.ph, speed, { ...bs, boss: true, ground: bs.ground !== false || bs.fly, fly: bs.fly }, dt);
    if (bs.act === 'tele' && Math.random() < dt * 30) this.fx.add('soft', bs.x - bs.dir, bs.y + 0.3, 0.5, -bs.dir * 2, 1, 0, { size: 0.3, grow: 0.5, life: 0.5, color: 0xffffff });
    if (bs.act === 'slide' && Math.random() < dt * 40) this.fx.add('soft', bs.x - bs.dir * 1.2, bs.y + 0.2, 0.4, -bs.dir * 3, 1.5, 0, { size: 0.25, grow: 0.4, life: 0.5, color: 0xeaf6ff });
  }

  syncShot(s, dt) {
    const o = this.obj(s.id, () => ({ g: shotMesh(), kind: 'shot' }));
    o.g.position.set(s.x, s.y, 0.1);
    o.g.scale.setScalar(s.big ? 1.9 : 1 + (s.pow - 1) * 0.3);
    o.g.rotation.z += dt * 8;
    if (Math.random() < dt * 25) this.fx.add('soft', s.x, s.y, 0.1, -s.vx * 0.05, 0.4, 0, { size: 0.08, life: 0.35, color: 0xffffff });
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
    const o = this.obj(s.id, () => ({ g: projMesh(s.kind), kind: 'eshot' }));
    o.g.position.set(s.x, s.y, 0.15);
    if (s.kind === 'icicle') o.g.rotation.set(0, 0, 0);
    else if (s.kind === 'bone' || s.kind === 'ice') o.g.rotation.z = s.spin;
    else if (s.kind === 'ink' || s.kind === 'orb' || s.kind === 'skull') { o.g.rotation.y = s.vx > 0 ? 0.6 : -0.6; }
    const sp = o.g.getObjectByName('spark');
    if (sp) { sp.scale.setScalar(0.05 + Math.random() * 0.05); if (Math.random() < dt * 30) this.fx.add('glow', s.x + 0.04, s.y + 0.44, 0.15, 0, 1.2, 0, { size: 0.04, life: 0.25, color: 0xffb02a }); }
    if (s.kind === 'skull' || s.kind === 'orb') if (Math.random() < dt * 20) this.fx.add('glow', s.x, s.y, 0.1, 0, 0.3, 0, { size: 0.12, life: 0.4, color: s.kind === 'orb' ? 0xffe680 : 0x6aff9c });
  }

  syncHazard(h, dt) {
    const key = 'hz' + (h.uid ??= Math.random());
    if (h.kind === 'tentacle') {
      const o = this.obj(key, () => {
        const g = new T.Group();
        const warn = warnMesh();
        warn.scale.set(h.w, 15, 1);
        warn.position.set(0, 7.5, 0.95);
        g.add(warn);
        const tent = tentacleMesh();
        tent.position.y = -15;
        g.add(tent);
        return { g, warn, tent, kind: 'hz' };
      });
      o.g.position.set(h.x, 0, 0);
      o.warn.visible = h.warn > 0;
      o.warn.material.opacity = 0.15 + 0.15 * Math.abs(Math.sin(this.time * 14));
      const target = h.warn > 0 ? -15 : h.on > 0.15 ? 0 : -15;
      o.tent.position.y = damp(o.tent.position.y, target, h.warn > 0 ? 3 : 18, dt);
      o.tent.rotation.y = this.time * 2;
    } else if (h.kind === 'icicleMark') {
      const o = this.obj(key, () => {
        const g = new T.Group();
        const warn = warnMesh();
        warn.scale.set(0.9, 1.2, 1);
        g.add(warn);
        return { g, warn, kind: 'hz' };
      });
      o.g.position.set(h.x, 13.6, 0.9);
      o.g.visible = h.warn > 0;
      o.warn.material.opacity = 0.2 + 0.3 * Math.abs(Math.sin(this.time * 18));
    } else {
      // patlama alanı: görsel efektle gösterildi
      this.obj(key, () => ({ g: new T.Group(), kind: 'hz' }));
    }
  }

  // ───────── Ortam parçacıkları ─────────
  ambient(dt) {
    const w = this.world;
    if (!w) return;
    const q = this.fx.q;
    if (w.snow && Math.random() < dt * 40 * q) this.fx.add('soft', -6 + Math.random() * 28, 15, -2 + Math.random() * 4, (Math.random() - 0.3) * 0.6, -1.2 - Math.random(), 0, { size: 0.05 + Math.random() * 0.05, life: 12, fade: false, color: 0xffffff });
    if (w.bubbles && Math.random() < dt * 14 * q) this.fx.add('soft', -6 + Math.random() * 28, -0.5, -3 + Math.random() * 3, 0, 1.2 + Math.random(), 0, { size: 0.05 + Math.random() * 0.08, life: 12, fade: false, color: 0xd8f6ff });
    if (w.rain && Math.random() < dt * 60 * q) this.fx.add('soft', -6 + Math.random() * 28, 15, -4 + Math.random() * 6, -2, -16, 0, { size: 0.03, life: 1.2, fade: false, color: 0x9fb8d8 });
    if (w.lightning && Math.random() < dt * 0.08) { this.flash = 0.18; this.lightningSound = true; }
  }

  // ───────── Olay efektleri ─────────
  event(ev, game) {
    const fx = this.fx, p = game?.p;
    switch (ev.t) {
      case 'shot': fx.burst('soft', ev.s.x, ev.s.y, 0.1, 4, { speed: 1.5, size: 0.08, life: 0.3, color: 0xffffff }); break;
      case 'pop': fx.burst('soft', ev.x, ev.y, 0.2, ev.big ? 10 : 6, { speed: 2.5, size: 0.12, life: 0.4, color: 0xffffff, g: 4 }); break;
      case 'foam': fx.burst('soft', ev.e.x, ev.e.y + ev.e.h * 0.5, 0.3, 6, { speed: 2, size: 0.14, life: 0.45, color: 0xffffff, g: 6 }); break;
      case 'ball': fx.burst('soft', ev.e.x, ev.e.y + 0.8, 0.3, 14, { speed: 3.5, size: 0.2, life: 0.55, color: [0xffffff, 0xd8f1ff], g: 5 }); break;
      case 'kick': fx.burst('glow', ev.e.x, ev.e.y + 0.8, 0.4, 10, { speed: 5, size: 0.08, life: 0.35, color: [0xffffff, 0x9fe8ff] }); break;
      case 'bounce': fx.burst('glow', ev.e.x - Math.sign(ev.e.vx) * 0.8, ev.e.y + 0.8, 0.4, 8, { speed: 4, size: 0.07, life: 0.3, color: 0xffe08a }); this.shake = Math.max(this.shake, 0.15); break;
      case 'kill': fx.burst('glow', ev.e.x, ev.e.y + 0.7, 0.5, 14 + (ev.combo || 0) * 2, { speed: 6, size: 0.1, life: 0.6, color: [0xffd24a, 0xff6a9a, 0x6ad0ff, 0xffffff], g: 6 }); break;
      case 'shatter': fx.burst('soft', ev.x, ev.y + 0.8, 0.4, 22, { speed: 6, size: 0.22, life: 0.7, color: [0xffffff, 0xd8f1ff], g: 9 }); this.shake = Math.max(this.shake, 0.3); break;
      case 'free': fx.burst('soft', ev.e.x, ev.e.y + 0.8, 0.4, 16, { speed: 5, size: 0.18, life: 0.5, color: 0xffffff, g: 8 }); break;
      case 'jump': if (p) fx.burst('soft', p.x, p.y + 0.05, 0.3, 4, { speed: 1.2, size: 0.12, life: 0.35, color: 0xe8e0d0 }); break;
      case 'land': fx.burst('soft', ev.x, ev.y + 0.05, 0.3, 5, { speed: 1.6, size: 0.12, life: 0.35, color: 0xe8e0d0 }); break;
      case 'die': fx.burst('glow', ev.x, ev.y + 1, 0.5, 26, { speed: 7, size: 0.12, life: 0.8, color: [0xff4a3a, 0xffd24a, 0xffffff], g: 6 }); this.shake = 0.6; break;
      case 'explode':
        fx.burst('glow', ev.x, ev.y, 0.4, 18, { speed: 6, size: 0.16, life: 0.45, color: [0xffb02a, 0xff5a2a, 0xffe08a] });
        fx.burst('soft', ev.x, ev.y, 0.2, 10, { speed: 2.5, size: 0.35, grow: 0.6, life: 0.8, color: 0x55505a, up: 1 });
        this.shake = Math.max(this.shake, 0.35); break;
      case 'splat': fx.burst('solid', ev.x, ev.y, 0.2, 6, { speed: 3, size: 0.07, life: 0.4, g: 10, color: ev.kind === 'ink' ? 0x3b1f4a : ev.kind === 'ice' || ev.kind === 'icicle' ? 0xbfeaff : 0xf1ead2 }); break;
      case 'quake': this.shake = Math.max(this.shake, 0.55); for (let i = 0; i < 20; i++) fx.add('soft', Math.random() * 16, 1.05, 0.5, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, 0, { size: 0.25, grow: 0.3, life: 0.6, color: 0xc8b8a0 }); break;
      case 'bosshit': fx.burst('glow', ev.b.x, ev.b.y + ev.b.h * 0.6, 0.8, ev.big ? 26 : 5, { speed: ev.big ? 8 : 3, size: 0.12, life: 0.5, color: [0xffffff, 0xffd24a] }); if (ev.big) this.shake = Math.max(this.shake, 0.4); break;
      case 'bossdie': this.shake = 1; this.flash = 0.25; break;
      case 'pickup': fx.burst('glow', ev.it.x, ev.it.y + 0.4, 0.4, 10, { speed: 3, size: 0.07, life: 0.4, color: [0xfff3a0, 0xffffff] }); break;
      case 'spinach': if (p) fx.burst('glow', p.x, p.y + 1, 0.5, 30, { speed: 6, size: 0.12, life: 0.7, color: [0x6aff5a, 0xffffff] }); break;
      case 'clear': for (let i = 0; i < 60 * this.fx.q; i++) fx.add('solid', 1 + Math.random() * 14, 14, (Math.random() - 0.5), (Math.random() - 0.5) * 2, -1 - Math.random() * 2, 0, { size: 0.08, life: 3, spin: 8, g: 1, fade: false, color: [0xff4a5a, 0xffd24a, 0x4ad0ff, 0x6aff7a, 0xffffff][i % 5] }); break;
      case 'ghost': fx.burst('soft', ev.e.x, ev.e.y, 0.3, 20, { speed: 3, size: 0.3, grow: 0.5, life: 0.8, color: 0x6a4a8a }); break;
      case 'minion': fx.burst('soft', ev.e.x, ev.e.y + 0.5, 0.3, 8, { speed: 2, size: 0.25, grow: 0.3, life: 0.5, color: 0xffffff }); break;
      case 'pulse': fx.burst('glow', ev.e.x, ev.e.y + 0.6, 0.3, 14, { speed: 4, size: 0.08, life: 0.3, color: [0x9ff3ff, 0xffffff] }); break;
      case 'level': this.introT = 1; break;
    }
  }

  render() { this.renderer.render(this.scene, this.camera); }
}

function idle() { return new Promise((r) => setTimeout(r, 0)); }
function dispose(root) {
  root.traverse((o) => {
    if (o.isMesh || o.isPoints) { o.geometry?.dispose(); if (o.material && o.material !== MAT) o.material.dispose?.(); }
  });
}
