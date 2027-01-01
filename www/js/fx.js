// Ultra Parçacık & Şok Dalgası Efektleri (InstancedMesh):
// - solid: fasetli kaya/metal/kabuk parçacıkları (PBR ışıklı)
// - glow:  4 köşeli HDR yıldız parıltıları (kamera yüzlü, Bloom tetikler)
// - soft:  yumuşak dokulu bulut/köpük/duman parçacıkları (kamera yüzlü)
// - ring:  genişleyen 3B HDR enerji/patlama şok halkaları
import * as T from '../lib/three.module.js';
import { vfxTextures } from './textures.js';

const MAX = 900;
const MAX_RINGS = 48;

export class FX {
  constructor(scene, quality = 1) {
    this.q = quality;
    const tex = vfxTextures();

    this.solid = this.pool(
      new T.DodecahedronGeometry(1, 0),
      new T.MeshStandardMaterial({ roughness: 0.38, metalness: 0.25 }),
      MAX,
    );
    this.glow = this.pool(
      new T.PlaneGeometry(2.6, 2.6),
      new T.MeshBasicMaterial({
        map: tex.spark,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
      }),
      MAX,
    );
    this.soft = this.pool(
      new T.PlaneGeometry(2.4, 2.4),
      new T.MeshBasicMaterial({
        map: tex.puff,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      MAX,
    );
    this.rings = this.pool(
      new T.PlaneGeometry(2, 2),
      new T.MeshBasicMaterial({
        map: tex.ring,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
      }),
      MAX_RINGS,
    );

    for (const p of [this.solid, this.glow, this.soft, this.rings]) scene.add(p.mesh);
    this.m = new T.Matrix4();
    this.q4 = new T.Quaternion();
    this.camQ = new T.Quaternion();
    this.spinQ = new T.Quaternion();
    this.zAxis = new T.Vector3(0, 0, 1);
    this.e = new T.Euler();
    this.v = new T.Vector3();
    this.s = new T.Vector3();
    this.c = new T.Color();
  }

  pool(geo, mat, cap) {
    const mesh = new T.InstancedMesh(geo, mat, cap);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    mesh.count = 0;
    mesh.frustumCulled = false;
    return { mesh, list: [], cap };
  }

  // tür: solid | glow | soft
  add(type, x, y, z, vx, vy, vz, { life = 0.8, size = 0.1, grow = 0, g = 0, drag = 0, color = 0xffffff, spin = 0, fade = true } = {}) {
    const pool = this[type];
    if (!pool || pool.list.length >= pool.cap) return;
    pool.list.push({ x, y, z, vx, vy, vz, life, t: 0, size, grow, g, drag, col: new T.Color(color), spin, rx: Math.random() * 6.28, fade });
  }

  burst(type, x, y, z, n, opts = {}) {
    n = Math.ceil(n * this.q);
    const sp = opts.speed ?? 4, up = opts.up ?? 0;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, s = sp * (0.4 + Math.random() * 0.6);
      this.add(type, x, y, z, Math.cos(a) * Math.cos(b) * s, Math.sin(b) * s + up, Math.sin(a) * Math.cos(b) * s * 0.6, {
        ...opts,
        size: (opts.size ?? 0.1) * (0.65 + Math.random() * 0.8),
        life: (opts.life ?? 0.8) * (0.6 + Math.random() * 0.6),
        color: Array.isArray(opts.color) ? opts.color[i % opts.color.length] : opts.color,
      });
    }
  }

  // Genişleyen 3B HDR şok halkası (patlama, tekme, top parçalanması, boss darbesi)
  ring(x, y, z, { from = 0.2, to = 2.2, life = 0.36, color = 0xffe48a, flat = false } = {}) {
    const pool = this.rings;
    if (pool.list.length >= pool.cap) return;
    pool.list.push({ x, y, z, from, to, life, t: 0, col: new T.Color(color), flat });
  }

  update(dt, camera = null) {
    if (camera) this.camQ.copy(camera.quaternion);
    else this.camQ.identity();

    for (const key of ['solid', 'glow', 'soft']) {
      const pool = this[key], L = pool.list, mesh = pool.mesh;
      const billboard = key !== 'solid';
      let n = 0;
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i];
        p.t += dt;
        if (p.t >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue; }
        p.vy -= p.g * dt;
        const k = Math.max(0, 1 - p.drag * dt);
        p.vx *= k; p.vy *= k; p.vz *= k;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rx += (p.spin || (billboard ? 1.5 : 4)) * dt;
        const u = p.t / p.life;
        const s = Math.max(0.0001, (p.size + p.grow * u) * (p.fade ? 1 - u * u : 1));
        if (billboard) {
          this.spinQ.setFromAxisAngle(this.zAxis, p.rx);
          this.q4.copy(this.camQ).multiply(this.spinQ);
        } else {
          this.e.set(p.rx, p.rx * 0.7, 0);
          this.q4.setFromEuler(this.e);
        }
        this.m.compose(this.v.set(p.x, p.y, p.z), this.q4, this.s.set(s, s, s));
        mesh.setMatrixAt(n, this.m);
        this.c.copy(p.col);
        // Kontrollü HDR parıltı (canlı doygun renkli, beyaz patlamasız)
        if (key === 'glow') this.c.multiplyScalar(1.32 * (1 - u * 0.72));
        else if (key === 'soft') this.c.multiplyScalar(0.88 * (1 - u * 0.25));
        mesh.setColorAt(n, this.c);
        n++;
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    // Şok halkaları
    const rp = this.rings, rL = rp.list, rMesh = rp.mesh;
    let rn = 0;
    for (let i = rL.length - 1; i >= 0; i--) {
      const r = rL[i];
      r.t += dt;
      if (r.t >= r.life) { rL[i] = rL[rL.length - 1]; rL.pop(); continue; }
      const u = r.t / r.life;
      const ease = 1 - (1 - u) * (1 - u) * (1 - u);
      const sc = r.from + (r.to - r.from) * ease;
      if (r.flat) {
        this.e.set(-Math.PI / 2, 0, 0);
        this.q4.setFromEuler(this.e);
      } else {
        this.q4.copy(this.camQ);
      }
      this.m.compose(this.v.set(r.x, r.y, r.z), this.q4, this.s.set(sc, sc, sc));
      rMesh.setMatrixAt(rn, this.m);
      this.c.copy(r.col).multiplyScalar(1.38 * (1 - u));
      rMesh.setColorAt(rn, this.c);
      rn++;
    }
    rMesh.count = rn;
    rMesh.instanceMatrix.needsUpdate = true;
    if (rMesh.instanceColor) rMesh.instanceColor.needsUpdate = true;
  }

  clear() {
    for (const k of ['solid', 'glow', 'soft', 'rings']) this[k].list.length = 0;
  }
}
