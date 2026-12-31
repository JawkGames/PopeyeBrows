// Görünüm testi: WebGL olmadan View mantığını oyun botuyla çalıştır
globalThis.window = globalThis; globalThis.devicePixelRatio = 1; globalThis.innerWidth = 1600; globalThis.innerHeight = 740;
globalThis.localStorage = { getItem: () => null, setItem: () => {} };

const T = await import('../../www/lib/three.module.js');
const { View } = await import('../../www/js/view.js');
const { Game } = await import('../../www/js/sim.js');
const { rigHero } = await import('../../www/js/hero/hero.js');
const { FX } = await import('../../www/js/fx.js');
const { buildLevel } = await import('../../www/js/levels.js');
const v = Object.create(View.prototype);
Object.assign(v, { canvas: { clientWidth: 1600, clientHeight: 740 }, scene: new T.Scene(), camera: new T.PerspectiveCamera(30, 1600 / 740, 0.5, 500), hemi: new T.HemisphereLight(), amb: new T.AmbientLight(), sun: new T.DirectionalLight(), worlds: new Map(), objs: new Map(), shake: 0, flash: 0, time: 0, camFit: { dist: 40, yOff: 0 }, tmpV: new T.Vector3(), gr: 2 });
v.fx = new FX(v.scene, 1);
v.renderer = { setSize() {}, setPixelRatio() {}, shadowMap: {}, render() {}, compile() {} };
v.resize();
// kahraman: sahte kafa
const face = new T.Group(); const fm = new T.Mesh(new T.SphereGeometry(0.5), new T.MeshStandardMaterial()); fm.name = 'x'; face.add(fm);
v.hero = rigHero(face); v.heroWrap = new T.Group(); v.heroWrap.add(v.hero); v.scene.add(v.heroWrap);
v.spinAura = new T.Mesh(new T.SphereGeometry(1), new T.MeshBasicMaterial()); v.heroWrap.add(v.spinAura);
const levels = process.argv[2] ? process.argv[2].split(',').map(Number) : [0, 9, 10, 19, 20, 29, 30, 39, 40, 49];
for (const li of levels) {
  const g = new Game({ seed: 3 }); g.startLevel(li);
  await v.setLevel(g.lv);
  const dt = 1 / 120; let frames = 0, evs = 0;
  for (let t = 0; t < 70; t += dt) {
    const p = g.p; p.inv = 5;
    const tg = g.enemies.find(e => e.state !== 'dead' && e.kind !== 'hurry');
    const inp = { left: 0, right: 0, jump: 0, jumpPressed: 0, fire: 1, firePressed: Math.random() < 0.1 ? 1 : 0 };
    if (tg) { if (tg.x > p.x + 1.5) inp.right = 1; else if (tg.x < p.x - 1.5) inp.left = 1; if (tg.y > p.y + 1) { inp.jump = 1; inp.jumpPressed = Math.random() < 0.05 ? 1 : 0; } }
    if (Math.random() < 0.002) p.spinach = 3;
    g.step(dt, inp);
    for (const ev of g.ev) { v.event(ev, g); evs++; if (ev.t === 'levelEnd') { g.nextLevel(); if (g.lv.index !== li) await v.setLevel(g.lv); } }
    g.ev.length = 0;
    if ((frames++ & 1) === 0) v.sync(g, dt * 2);
    if (g.state !== 'play' && g.state !== 'clear' && g.state !== 'next') break;
  }
  console.log('bölüm', li + 1, 'ok', 'olay', evs, 'nesne', v.objs.size, 'parçacık', v.fx.solid.list.length + v.fx.glow.list.length + v.fx.soft.list.length, 'durum', g.state);
}
// kamera çerçevesi: arena köşeleri ekranda mı
v.placeCamera(0); v.camera.updateMatrixWorld();
for (const [x, y] of [[0, 0], [16, 0], [0, 14.2], [16, 14.2]]) console.log('köşe', x, y, v.project(x, y).map(n => n.toFixed(0)).join(','));
const { renderCamera } = await import('./rcam.mjs');
const fs = await import('fs');
const shot = Number(process.env.SHOT ?? -1);
if (shot >= 0) {
  const g = new Game({ seed: 5 }); g.startLevel(shot); await v.setLevel(g.lv);
  for (let t = 0; t < 2.5; t += 1/120) { g.step(1/120, { left: 0, right: 0, jump: 0, fire: 0 }); g.p.inv = 9; for (const ev of g.ev) v.event(ev, g); g.ev.length = 0; }
  // birkaç düşmanı köpükle
  g.enemies[0] && g.foamHit(g.enemies[0], 99); g.enemies[1] && g.foamHit(g.enemies[1], 2);
  v.introT = 0; v.sync(g, 1/60); v.camera.aspect = 1600/740; v.camera.updateProjectionMatrix();
  const W = 1200, H = 555; const sky = v.world.fog[0]; const sc = [(sky >> 16) & 255, (sky >> 8) & 255, sky & 255];
  const img = renderCamera(v.scene, v.camera, W, H, sc, [sc, v.world.fog[1], v.world.fog[2]]);
  fs.writeFileSync('sahne.raw', img); fs.writeFileSync('sahne.json', JSON.stringify({ W, H }));
}
