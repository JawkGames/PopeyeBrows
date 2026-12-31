// Kameradan yazılım render (gök kubbe/parçacık hariç), basit lambert + sis
import * as T from '../../www/lib/three.module.js';
export function renderCamera(scene, camera, W, H, bg = [150, 190, 220], fog = null) {
  const img = new Uint8Array(W * H * 3); for (let i = 0; i < W * H; i++) { img[i * 3] = bg[0]; img[i * 3 + 1] = bg[1]; img[i * 3 + 2] = bg[2]; }
  const zb = new Float32Array(W * H).fill(1e9);
  const L = new T.Vector3(-0.4, 0.8, 0.6).normalize();
  scene.updateMatrixWorld(true); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  const vp = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const v4 = new T.Vector4(), wv = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  scene.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh) return;
    let vis = true; m.traverseAncestors((a) => { if (!a.visible) vis = false; }); if (!vis || !m.visible) return;
    if (m.material.side === T.BackSide) return;
    const g = m.geometry, P = g.attributes.position, Cc = g.attributes.color; if (!P) return;
    const idx = g.index ? g.index.array : null, n = idx ? idx.length : P.count;
    const mc = m.material.color || new T.Color(1, 1, 1); const basic = m.material.type === 'MeshBasicMaterial';
    const op = m.material.transparent ? (m.material.opacity ?? 1) : 1;
    const s = [[], [], []];
    for (let t = 0; t < n; t += 3) {
      let bad = false;
      for (let k = 0; k < 3; k++) {
        const vi = idx ? idx[t + k] : t + k;
        wv[k].fromBufferAttribute(P, vi).applyMatrix4(m.matrixWorld);
        v4.set(wv[k].x, wv[k].y, wv[k].z, 1).applyMatrix4(vp);
        if (v4.w <= 0.1) { bad = true; break; }
        s[k] = [(v4.x / v4.w + 1) / 2 * W, (1 - v4.y / v4.w) / 2 * H, v4.w, vi];
      }
      if (bad) continue;
      const nrm = new T.Vector3().subVectors(wv[1], wv[0]).cross(new T.Vector3().subVectors(wv[2], wv[0]));
      if (nrm.lengthSq() === 0) continue; nrm.normalize();
      const toCam = new T.Vector3().subVectors(camera.position, wv[0]); if (nrm.dot(toCam) < 0) nrm.negate();
      const lam = basic ? 1 : 0.45 + 0.7 * Math.max(0, nrm.dot(L));
      let col; if (Cc) { col = [0, 0, 0]; for (let k = 0; k < 3; k++) { col[0] += Cc.getX(s[k][3]) / 3; col[1] += Cc.getY(s[k][3]) / 3; col[2] += Cc.getZ(s[k][3]) / 3; } col = [col[0] * mc.r, col[1] * mc.g, col[2] * mc.b]; } else col = [mc.r, mc.g, mc.b];
      let c = col.map((x) => Math.min(255, Math.pow(Math.max(0, x) * lam, 1 / 2.2) * 255));
      if (fog) { const d = (s[0][2] + s[1][2] + s[2][2]) / 3, f = Math.min(1, Math.max(0, (d - fog[1]) / (fog[2] - fog[1]))); c = c.map((x, i) => x * (1 - f) + fog[0][i] * f); }
      const [a, b, cc] = s;
      const area = (b[0] - a[0]) * (cc[1] - a[1]) - (b[1] - a[1]) * (cc[0] - a[0]); if (Math.abs(area) < 1e-9) continue;
      const minx = Math.max(0, Math.floor(Math.min(a[0], b[0], cc[0]))), maxx = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], cc[0])));
      const miny = Math.max(0, Math.floor(Math.min(a[1], b[1], cc[1]))), maxy = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], cc[1])));
      if (maxx - minx > W * 3) continue;
      for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
        const w0 = ((b[0] - x) * (cc[1] - y) - (b[1] - y) * (cc[0] - x)) / area, w1 = ((cc[0] - x) * (a[1] - y) - (cc[1] - y) * (a[0] - x)) / area, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * a[2] + w1 * b[2] + w2 * cc[2]; const i = y * W + x;
        if (op < 1) { img[i * 3] = img[i * 3] * (1 - op) + c[0] * op; img[i * 3 + 1] = img[i * 3 + 1] * (1 - op) + c[1] * op; img[i * 3 + 2] = img[i * 3 + 2] * (1 - op) + c[2] * op; continue; }
        if (z >= zb[i]) continue; zb[i] = z; img[i * 3] = c[0]; img[i * 3 + 1] = c[1]; img[i * 3 + 2] = c[2];
      }
    }
  });
  return img;
}
