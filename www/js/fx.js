// Parçacık efektleri: tek çizim çağrısında yüzlerce parçacık (InstancedMesh)
import * as T from '../lib/three.module.js';

const MAX = 700;
export class FX {
  constructor(scene, quality = 1) {
    this.q = quality;
    this.solid = this.pool(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.5, metalness: 0 }));
    this.glow = this.pool(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.soft = this.pool(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ transparent: true, opacity: 0.55, roughness: 0.9, depthWrite: false }));
    for (const p of [this.solid, this.glow, this.soft]) scene.add(p.mesh);
    this.m = new T.Matrix4();
    this.q4 = new T.Quaternion();
    this.e = new T.Euler();
    this.v = new T.Vector3();
    this.s = new T.Vector3();
    this.c = new T.Color();
  }
  pool(geo, mat) {
    const mesh = new T.InstancedMesh(geo, mat, MAX);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    mesh.count = 0;
    mesh.frustumCulled = false;
    return { mesh, list: [] };
  }
  // tür: solid | glow | soft
  add(type, x, y, z, vx, vy, vz, { life = 0.8, size = 0.1, grow = 0, g = 0, drag = 0, color = 0xffffff, spin = 0, fade = true } = {}) {
    const pool = this[type];
    if (pool.list.length >= MAX) return;
    pool.list.push({ x, y, z, vx, vy, vz, life, t: 0, size, grow, g, drag, col: new T.Color(color), spin, rx: Math.random() * 6, fade });
  }
  burst(type, x, y, z, n, opts = {}) {
    n = Math.ceil(n * this.q);
    const sp = opts.speed ?? 4, up = opts.up ?? 0;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, s = sp * (0.4 + Math.random() * 0.6);
      this.add(type, x, y, z, Math.cos(a) * Math.cos(b) * s, Math.sin(b) * s + up, Math.sin(a) * Math.cos(b) * s * 0.6, {
        ...opts, size: (opts.size ?? 0.1) * (0.6 + Math.random() * 0.8), life: (opts.life ?? 0.8) * (0.6 + Math.random() * 0.6),
        color: Array.isArray(opts.color) ? opts.color[i % opts.color.length] : opts.color,
      });
    }
  }
  update(dt) {
    for (const key of ['solid', 'glow', 'soft']) {
      const pool = this[key], L = pool.list, mesh = pool.mesh;
      let n = 0;
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i];
        p.t += dt;
        if (p.t >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue; }
        p.vy -= p.g * dt;
        const k = 1 - p.drag * dt;
        p.vx *= k; p.vy *= k; p.vz *= k;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rx += p.spin * dt;
        const u = p.t / p.life;
        const s = Math.max(0.0001, (p.size + p.grow * u) * (p.fade ? 1 - u * u : 1));
        this.e.set(p.rx, p.rx * 0.7, 0);
        this.q4.setFromEuler(this.e);
        this.m.compose(this.v.set(p.x, p.y, p.z), this.q4, this.s.set(s, s, s));
        mesh.setMatrixAt(n, this.m);
        this.c.copy(p.col);
        if (key === 'glow') this.c.multiplyScalar(1 - u * 0.6);
        mesh.setColorAt(n, this.c);
        n++;
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  clear() { for (const k of ['solid', 'glow', 'soft']) this[k].list.length = 0; }
}
