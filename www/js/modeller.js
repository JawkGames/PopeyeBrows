// Bütün modeller sayfası: Popeye, düşmanlar, bosslar, eşyalar, mermiler ve tehlikeler.
// Tek WebGL tuvali; her kart kendi alanına (scissor) çizilir, modeller oyundaki hareketleriyle oynar.
import * as T from '../lib/three.module.js';
import { SURUM, ENEMY, BOSS } from './config.js';
import { makeHero } from './hero/hero.js';
import { enemyTemplate, ENEMY_KEYS } from './enemies3d.js';
import { bossTemplate, BOSS_VIEWS } from './bosses3d.js';
import { cloneRig, MAT, FOAM_MAT, setUltraDetail, updateMaterialTime } from './kit.js';
import { animate } from './anim3d.js';
import { itemMesh, projMesh, lavaMesh, flameMesh, foamGeo } from './props3d.js';
import { getWorldEnv, vfxTextures } from './textures.js';

// Kartlardaki ad ve kısa açıklama (rol: Snow Bros'taki karşılığı)
const AD = {
  t: ['Mercancık', 'Yürür, platformlara zıplar. Karşılığı: kırmızı temel düşman.'],
  y: ['Zıpzıp', 'Dört yüzgeciyle hızlı koşar, çok yükseğe sıçrar. Karşılığı: sarı hızlı düşman.'],
  a: ['Yosun Ejderi', 'Önüne ya da aşağıya ateş tükürür. Karşılığı: yeşil ateş tüküren.'],
  r: ['Girdap Vatozu', 'Deniz yıldızı fırlatır, girdaba dönünce köpük tutmaz. Karşılığı: kasırga düşmanı.'],
  w: ['Dev İstiridye', 'Yerinden kıpırdamaz, kabuğunu açıp dört yöne inci atar. Karşılığı: sumo hayaleti.'],
  b: ['Lav Semenderi', 'Yükseğe tırmanır, ardında köpüğü eriten lav bırakır. Karşılığı: ateş maymunu.'],
  m: ['Yarasabalık', 'Uçar, platforma konup yürür, yeniden kalkar. Karşılığı: mavi yarasa.'],
  k: ['Narvalcık', 'Süzülür, aynı hizaya gelince boynuzuyla düz hücum eder. Karşılığı: tek boynuzlu uçan.'],
  p: ['Diken Balon', 'Çapraz süzülür, şişip söner. Bizim eklediğimiz tür.'],
  d: ['Hayalet Denizanası', 'Süzülür, aralıklarla elektrik halkası yayar. Bizim eklediğimiz tür.'],
  n: ['Buz Mürenası', 'Buzda kayarak hücum eder. Bizim eklediğimiz tür.'],
  g: ['Buz Salyangozu', 'Buz parçası fırlatır. Bizim eklediğimiz tür.'],
  s: ['Kemik Balık', 'Kemik fırlatan iskelet balık. Bizim eklediğimiz tür.'],
  h: ['Sis Yılanı', 'Görünüp kaybolur, kovalar. Bizim eklediğimiz tür.'],
  l: ['Fener Balığı', 'Takip eden ışık topu atar. Bizim eklediğimiz tür.'],
  j: ['Diken Yavrusu', '1. bossun tükürdüğü yavru. Karşılığı: yavru dinozor.'],
  e: ['Harpi Yavrusu', '3. bossun yumurtasından çıkar, dalış yapar. Karşılığı: yavru kuş.'],
  o: ['Patlak', '2. bossun topundan düşer, yaklaşınca patlar. Karşılığı: bomba yaratığı.'],
  u: ['Mor Çamurcuk', '4. bossun tavandan düşürdüğü hızlı yürüyen. Karşılığı: mor yürüyen.'],
  f: ['Alev Topu', '4. bossun tükürdüğü, köpük topunu eriten kor. Karşılığı: zıplayan ateş topu.'],
  X: ['Batık Fener', 'Acele etmezsen gelir, öldürülemez, vurunca ışınlanır. Karşılığı: acele etmeyeni kovalayan ölümsüz düşman.'],
  q: ['Ruh Balığı', 'Batık Fener\'in çağırdığı ruhlar (en çok 8). Karşılığı: acele düşmanının çağırdığı ruhlar.'],
  z: ['Altın Denizatı', 'Ispanaktan sonra harf taşıyarak geçer. Karşılığı: bonus taşıyıcı.'],
};
const BOSS_AD = [
  ['Diken Ejder', '10. bölüm. Sıçrayıp yeri sarsar, ağzından yavru tükürür.'],
  ['Topçu Taşbalık', '20. bölüm. Sırtındaki toptan yürüyen bombalar atar, kocaman sıçrar.'],
  ['Fırtına İkizleri', '30. bölüm. İki harpi çapraz seker, yumurta bırakır, dalış yapar.'],
  ['Hortum İkizleri', '40. bölüm. Alev topu tükürür, tavandan yardımcı düşürür; canı azaldıkça renk değiştirir.'],
  ['Taş Devler', '50. bölüm. Kabarcık üfler, dikenli tavan iner, orta platformda alev yanar.'],
];
const ITEM_AD = { balik: 'Balık 300', burger: 'Burger 500', dondurma: 'Dondurma 800', yildiz: 'Yıldız 1200', inci: 'İnci 2000', sandik: 'Hazine sandığı 5000', altin: 'Altın 1000', kirmizi: 'Kırmızı iksir: hız', mavi: 'Mavi iksir: güç', sari: 'Sarı iksir: menzil', ispanak: 'Ispanak: süper Popeye', harf: 'POPEYE harfi' };
const PROJ_AD = { fire: 'Ateş (Yosun Ejderi)', star: 'Deniz yıldızı (Girdap Vatozu)', pearl: 'İnci (Dev İstiridye)', ice: 'Buz (Buz Salyangozu)', bone: 'Kemik (Kemik Balık)', orb: 'Işık topu (Fener Balığı)', egg: 'Yumurta (Fırtına İkizleri)', pbomb: 'Bomba (Topçu Taşbalık)', urchin: 'Deniz kestanesi (Taş Devler)', bubble: 'Kabarcık (Taş Devler)' };

const canvas = document.getElementById('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.setScissorTest(true);
renderer.setClearColor(0x000000, 0);
setUltraDetail(1.0);
const studioEnv = getWorldEnv(renderer, 'studio');
const shadowTex = vfxTextures().contactShadow;
const cards = [];

function sceneFor(obj, { spin = 0.6, h, y = 0 } = {}) {
  const scene = new T.Scene();
  if (studioEnv) { scene.environment = studioEnv; scene.environmentIntensity = 0.56; }
  scene.add(new T.HemisphereLight(0xa4ccf0, 0x263448, 0.52));
  const sun = new T.DirectionalLight(0xffeacc, 1.65);
  sun.position.set(-4, 6, 7);
  scene.add(sun);
  const rim = new T.DirectionalLight(0x4caae8, 0.68);
  rim.position.set(5, 4, -6);
  scene.add(rim);
  const wrap = new T.Group();
  wrap.add(obj);
  scene.add(wrap);
  const box = new T.Box3().setFromObject(obj), size = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
  obj.position.sub(new T.Vector3(c.x, box.min.y, c.z));
  const H = Math.max(size.y, size.x * 0.75, size.z * 0.75, h || 0);
  // Yumuşak zemin temas gölgesi
  const sh = new T.Mesh(
    new T.PlaneGeometry(Math.max(size.x, size.z) * 1.45, Math.max(size.x, size.z) * 1.45).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.7, depthWrite: false }),
  );
  sh.position.y = 0.01;
  scene.add(sh);
  const cam = new T.PerspectiveCamera(30, 1, 0.05, 200);
  const d = H * 2.3;
  cam.position.set(0, size.y * 0.55 + H * 0.25, d);
  cam.lookAt(0, size.y * 0.45, 0);
  wrap.rotation.y = spin;
  return { scene, cam, wrap };
}

function section(title, big) {
  const h = document.createElement('h2');
  h.textContent = title;
  const g = document.createElement('div');
  g.className = 'grid' + (big ? ' big' : '');
  document.getElementById('list').append(h, g);
  return g;
}
function card(grid, name, desc, obj, opts = {}) {
  const el = document.createElement('div');
  el.className = 'card';
  el.innerHTML = '<div class="view"></div><b></b><span></span>';
  el.querySelector('b').textContent = name;
  el.querySelector('span').textContent = desc;
  grid.appendChild(el);
  const s = sceneFor(obj, opts);
  cards.push({ el: el.querySelector('.view'), ...s, ...opts, t: Math.random() * 5 });
}

async function build() {
  document.getElementById('sv').textContent = `${SURUM} · ${ENEMY_KEYS.length} düşman, ${BOSS.length} boss (${BOSS_VIEWS.length} görünüş). Modeller oyundaki hareketleriyle ve Ultra PBR malzemeleriyle oynar.`;
  const hero = await makeHero();
  hero.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  const gHero = section('Ana karakter');
  card(gHero, 'Popeye', 'Köpük atar, top haline gelen düşmanı tekmeler. Kafa Popeye Hero\'dan.', hero, { hero: true });

  const groups = [
    ['Düşmanlar (Snow Bros karşılıkları)', ['t', 'y', 'a', 'r', 'w', 'b', 'm', 'k']],
    ['Bizim eklediğimiz düşmanlar', ['p', 'd', 'n', 'g', 's', 'h', 'l']],
    ['Bossların yardımcıları', ['j', 'e', 'o', 'u', 'f']],
    ['Özel', ['X', 'q', 'z']],
  ];
  for (const [title, keys] of groups) {
    const g = section(title);
    for (const k of keys) {
      const rig = cloneRig(enemyTemplate(k));
      const kind = ENEMY[k].kind;
      card(g, AD[k][0], AD[k][1], rig.root, { rig, fake: { ground: true, fly: ['flyer', 'floater', 'jelly', 'ghost', 'lantern', 'hurry', 'horn', 'wisp', 'bonus', 'bat'].includes(kind), vx: 1, dir: 1, act: '', inflate: 0, letter: 0, k } });
    }
  }
  const gb = section('Bosslar', true);
  for (const [i, v, tier] of BOSS_VIEWS) {
    const rig = cloneRig(bossTemplate(i, v, tier));
    const twin = BOSS[i].parts.length > 1;
    const name = BOSS_AD[i][0] + (twin ? (i === 3 && tier ? ' · son can kademesi' : v ? ' · ikinci' : ' · birinci') : '');
    card(gb, name, BOSS_AD[i][1], rig.root, { rig, fake: { ground: true, fly: !!BOSS[i].fly, vx: 1, dir: 1, act: '', boss: true } });
  }
  const gi = section('Eşyalar');
  for (const k of Object.keys(ITEM_AD)) card(gi, ITEM_AD[k], '', itemMesh(k, 'P'), { h: 0.9, spin: 0 });
  const foam = new T.Mesh(foamGeo(), FOAM_MAT);
  foam.scale.setScalar(0.82);
  card(gi, 'Köpük topu', 'Düşman tam köpüklenince bu topa döner, itilir ve tekmelenir.', foam, { spin: 0 });
  const gp = section('Düşman mermileri ve tehlikeler');
  for (const k of Object.keys(PROJ_AD)) card(gp, PROJ_AD[k], '', projMesh(k, k === 'bubble' ? 'kirmizi' : undefined), { h: 1, spin: 0 });
  const lava = lavaMesh(); lava.scale.x = 1.1;
  card(gp, 'Lav birikintisi', 'Lav Semenderi bırakır: dokununca yakar, üstündeki köpük topu hızla erir.', lava, { h: 0.8, spin: 0.4 });
  card(gp, 'Hayalet alevi', 'Son bossun orta platformunda yanıp söner.', flameMesh(), { spin: 0 });
  document.getElementById('wait').remove();
}

let last = performance.now(), elapsed = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  updateMaterialTime(elapsed);
  const W = innerWidth, H = innerHeight;
  if (canvas.width !== Math.floor(W * renderer.getPixelRatio()) || canvas.height !== Math.floor(H * renderer.getPixelRatio())) renderer.setSize(W, H, false);
  renderer.setScissor(0, 0, W, H);
  renderer.clear();
  for (const c of cards) {
    const r = c.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) continue;
    c.t += dt;
    c.wrap.rotation.y += dt * 0.5;
    if (c.rig) animate({ rig: c.rig, holder: c.wrap }, c.t, 0.6, c.fake, dt);
    if (c.hero) c.wrap.children[0].userData.pose?.(c.t, dt, true, 0, false, false, false, false, 0, 0, 0, 0, 0.6);
    c.cam.aspect = r.width / r.height;
    c.cam.updateProjectionMatrix();
    renderer.setViewport(r.left, H - r.bottom, r.width, r.height);
    renderer.setScissor(r.left, H - r.bottom, r.width, r.height);
    renderer.render(c.scene, c.cam);
  }
  requestAnimationFrame(frame);
}
build().then(() => requestAnimationFrame(frame)).catch((e) => { document.getElementById('wait').textContent = 'Hata: ' + e.message; console.error(e); });
