// Popeye Brows — tek ayar kaynağı. Oyun değerleri OYUN.md ile aynı tutulur.
export const SURUM = 'v0.04';

// Arena: 16 sütun, satır 0 zemin (üstü y=1). Tasarlanan 12 satır r=12..1.
export const C = {
  COLS: 16, ROWS: 13, TOP: 14.2,
  G: 36, JUMP: 16.1, MAXFALL: 15, EJUMP: 15.6,
  WALK: 4.3, SPEED_UP: 0.9, ACC: 48, AIR_ACC: 30, ICE_ACC: 9,
  PW: 0.7, PH: 1.55,
  COYOTE: 0.09, JUMP_BUF: 0.12, JUMP_CUT: 0.55,
  FIRE_CD: 0.22, SHOT_SPEED: 10, SHOT_LIFE: 0.32, SHOT_RANGE_UP: 0.12, SHOT_VY: 1.2, SHOT_G: 8,
  MAX_SHOTS: [2, 2, 3],
  PUSH_SPEED: 1.7, KICK_REACH: 1.0,
  BALL_R: 0.82, BALL_LIFE: 6, BALL_SHAKE: 1.5,
  ROLL_SPEED: 11, ROLL_BOUNCES: 4, ROLL_TIME: 8,
  FOAM_DECAY: 0.7, FOAM_HOLD: 1.1, STUCK_AT: 0.5,
  RESPAWN_INV: 2.5, DEATH_TIME: 1.7, LIVES: 3,
  SPINACH_TIME: 10, SPINACH_SPEED: 1.4,
  CLEAR_TIME: 3.2, ITEM_LIFE: 12, ITEM_BLINK: 9,
  HURRY_BASE: 40, HURRY_PER_ENEMY: 4, HURRY_WARN: 5, GHOST_SPEED: 2.1,
  ROLL_DMG: 20, SHOT_DMG: 1,
  EXTRA_LIFE: [50000, 150000], EXTRA_LIFE_STEP: 150000,
  ANGRY: 1.45,
};

// Puanlar
export const SCORE = {
  FOAM: 10, KICK: 50, COMBO: [500, 1000, 2000, 4000, 8000, 16000, 32000],
  SPINACH_KILL: 1000, MAX_POTION: 2000, BOSS: 30000, LETTERS: 20000, DOUSE: 200, BONUS_LETTER: 3000,
};

// Düşmanlar (harf = bölüm tasarımındaki harf). kind = yapay zekâ türü.
// foam: kaç köpük vuruşuyla top olur. speed: karo/sn. w,h: çarpışma kutusu.
// İlk köpük vuruşundan itibaren düşman donar ve zararsızdır (bkz. OYUN.md).
// sb: Snow Bros'taki karşılığı (davranış aynı, görünüş ve ad bizim).
export const ENEMY = {
  // ── Snow Bros karşılıkları ──
  t: { ad: 'mercancik', sb: 'kirmizi', kind: 'walker', speed: 2.4, foam: 4, w: 0.8, h: 1.15, jump: 0.45, drop: 0.5 },
  y: { ad: 'zipzip', sb: 'sari', kind: 'hopper', speed: 3.6, foam: 3, w: 0.95, h: 0.8, jump: 0.75, drop: 0.6, hop: 1.13 },
  a: { ad: 'yosunejder', sb: 'yesil', kind: 'spitter', speed: 2.0, foam: 4, w: 0.85, h: 1.4, jump: 0.35, drop: 0.5, proj: 'fire', cd: [2.2, 3.4] },
  r: { ad: 'girdapvatoz', sb: 'kasirga', kind: 'whirl', speed: 2.3, foam: 4, w: 1.15, h: 0.9, jump: 0.3, drop: 0.5, proj: 'star', cd: [2.4, 3.6], whirl: [4.5, 7] },
  w: { ad: 'devistiridye', sb: 'sumo', kind: 'turret', speed: 0, foam: 6, w: 1.25, h: 1.0, proj: 'pearl', cd: [2.6, 3.6] },
  b: { ad: 'lavsemender', sb: 'atesmaymun', kind: 'climber', speed: 2.6, foam: 4, w: 1.05, h: 0.75, jump: 0.85, drop: 0.25, lava: [3, 5] },
  m: { ad: 'yarasabalik', sb: 'yarasa', kind: 'bat', speed: 3.0, foam: 3, w: 1.0, h: 0.75, air: [4, 7], land: [3, 5] },
  k: { ad: 'narvalcik', sb: 'tekboynuz', kind: 'horn', speed: 1.8, foam: 4, w: 1.15, h: 0.85, charge: 9 },
  // ── Bizim eklediğimiz türler ──
  p: { ad: 'dikenbalon', kind: 'floater', speed: 1.7, foam: 5, w: 1.0, h: 1.0 },
  d: { ad: 'hayaletdenizanasi', kind: 'jelly', speed: 0.9, foam: 3, w: 0.9, h: 1.0 },
  n: { ad: 'buzmurena', kind: 'charger', speed: 2.6, foam: 4, w: 1.25, h: 0.7, jump: 0.25, drop: 0.6, charge: 9.5, slide: true },
  g: { ad: 'buzsalyangoz', kind: 'lobber', speed: 1.6, foam: 5, w: 1.15, h: 0.9, jump: 0.2, drop: 0.5, proj: 'ice', cd: [2.8, 4] },
  s: { ad: 'kemikbalik', kind: 'lobber', speed: 2.5, foam: 4, w: 0.95, h: 1.05, jump: 0.5, drop: 0.5, proj: 'bone', cd: [2.6, 3.8] },
  h: { ad: 'sisyilan', kind: 'ghost', speed: 1.5, foam: 4, w: 1.0, h: 1.1 },
  l: { ad: 'fenerbalik', kind: 'lantern', speed: 1.5, foam: 4, w: 1.0, h: 0.95, proj: 'orb', cd: [3, 4.2] },
  // ── Bossların ve acele canavarının yardımcıları (yavru dinozor, yavru kuş, bomba yaratığı, mor yürüyen, ateş topu karşılıkları) ──
  j: { ad: 'dikenyavru', sb: 'yavrudino', kind: 'walker', speed: 3.2, foam: 2, w: 0.75, h: 0.65, jump: 0.55, drop: 0.7 },
  e: { ad: 'harpiyavru', sb: 'yavrukus', kind: 'flyer', speed: 2.8, foam: 2, w: 0.75, h: 0.6, dive: 6.5 },
  o: { ad: 'patlak', sb: 'bomba', kind: 'bomber', speed: 3.0, foam: 2, w: 0.75, h: 0.75, fuse: 4.5 },
  u: { ad: 'morcamur', sb: 'mor', kind: 'walker', speed: 4.0, foam: 3, w: 0.85, h: 0.7, jump: 0.4, drop: 0.7 },
  f: { ad: 'alevtopu', sb: 'atestopu', kind: 'fireball', speed: 3.4, foam: 2, w: 0.65, h: 0.65, life: 12 },
  // ── Özel ──
  X: { ad: 'batikfener', sb: 'acele', kind: 'hurry', speed: 2.1, foam: 0, w: 1.3, h: 1.4, wisp: [3.5, 5], maxWisp: 8 },
  q: { ad: 'ruhbalik', sb: 'balcik', kind: 'wisp', speed: 1.6, foam: 0, w: 0.6, h: 0.55 },
  z: { ad: 'altindenizati', sb: 'bonustasiyici', kind: 'bonus', speed: 3.2, foam: 0, w: 0.8, h: 1.0 },
};
// Bu türler uçar (yerçekimi yok). Yarasabalık konup kalkar, kendisi yönetir.
export const AIR = new Set(['flyer', 'floater', 'jelly', 'ghost', 'lantern', 'hurry', 'horn', 'wisp', 'bonus']);
// Bölümde "kalan düşman" sayılmayanlar
export const NOT_COUNTED = new Set(['hurry', 'wisp', 'bonus', 'fireball']);

// Düşman mermileri: g yerçekimi, r yarıçap, life sn
export const PROJ = {
  fire: { g: 0, r: 0.3, life: 3, speed: 7 },
  star: { g: 0, r: 0.3, life: 2.6, speed: 8 },
  pearl: { g: 0, r: 0.26, life: 3.2, speed: 4.6 },
  ice: { g: 18, r: 0.28, life: 3 },
  bone: { g: 18, r: 0.3, life: 3 },
  orb: { g: 0, r: 0.3, life: 4, speed: 3.6, home: 1.4 },
  egg: { g: 16, r: 0.3, life: 4, hatch: 'e' },
  pbomb: { g: 18, r: 0.36, life: 4, hatch: 'o', blast: 1.2 },
  urchin: { g: 16, r: 0.34, life: 4 },
  bubble: { g: 0, r: 0.6, life: 6, speed: 1.6, bubble: true },
};

// Bosslar: bölüm 10, 20, 30, 40, 50. parts: aynı anda sahnedeki gövdeler (ikiz bosslar).
// v: model çeşidi. Hepsi yalnız yuvarlanan köpük topuyla ciddi hasar alır.
export const BOSS = [
  { ad: 'dikenejder', sb: 'kat10', hp: 110, w: 3.4, h: 2.4, speed: 2.0, parts: [{ x: 12, y: 1 }], minion: ['j'], cdMin: 6, maxMin: 5 },
  { ad: 'topcutasbalik', sb: 'kat20', hp: 130, w: 3.3, h: 2.7, speed: 1.2, parts: [{ x: 12, y: 1 }], minion: [], cdMin: 99, maxMin: 5 },
  { ad: 'firtinaikizleri', sb: 'kat30', hp: 70, w: 2.3, h: 1.6, speed: 3.4, fly: true, parts: [{ x: 4, y: 9, v: 0 }, { x: 12, y: 6, v: 1 }], minion: [], cdMin: 99, maxMin: 6 },
  { ad: 'hortumikizleri', sb: 'kat40', hp: 80, w: 2.5, h: 1.5, speed: 1.8, parts: [{ x: 3, y: 1, v: 0 }, { x: 13, y: 1, v: 1 }], minion: ['u'], cdMin: 6.5, maxMin: 4, tiers: 3 },
  { ad: 'tasdevler', sb: 'kat50', hp: 110, w: 2.6, h: 3.0, speed: 0, parts: [{ x: 1.75, y: 1, v: 0 }, { x: 14.25, y: 1, v: 1 }], minion: [], cdMin: 99, maxMin: 5, ceil: { from: 14.6, to: 9.6, speed: 0.075, back: 1.2 } },
];

// Eşyalar. food: puan; potion: güçlendirme; spinach: süper Popeye; letter: P-O-P-E-Y-E
export const ITEMS = {
  balik: { tur: 'food', puan: 300 },
  burger: { tur: 'food', puan: 500 },
  dondurma: { tur: 'food', puan: 800 },
  yildiz: { tur: 'food', puan: 1200 },
  inci: { tur: 'food', puan: 2000 },
  sandik: { tur: 'food', puan: 5000 },
  kirmizi: { tur: 'potion', guc: 'spd' },
  mavi: { tur: 'potion', guc: 'pow' },
  sari: { tur: 'potion', guc: 'rng' },
  ispanak: { tur: 'spinach' },
  harf: { tur: 'letter' },
  altin: { tur: 'food', puan: 1000 },
};
export const FOOD_TIERS = ['balik', 'burger', 'dondurma', 'yildiz', 'inci', 'sandik'];
export const LETTERS = ['P', 'O', 'P', 'E', 'Y', 'E'];
// Düşüş şansları (kombo öldürmede)
export const DROP = { potion: 0.11, spinach: 0.035, letter: 0.06 };

// Dünyalar: tema, müzik, bölüm başlangıcı
export const WORLDS = [
  { id: 'liman', ilk: 1, muzik: 'm_liman', sis: 0x9fd6f2 },
  { id: 'resif', ilk: 11, muzik: 'm_resif', sis: 0x1f6f8f },
  { id: 'ada', ilk: 21, muzik: 'm_ada', sis: 0xffc98a },
  { id: 'buzul', ilk: 31, muzik: 'm_buzul', sis: 0xcfe6ff },
  { id: 'hayalet', ilk: 41, muzik: 'm_hayalet', sis: 0x22263f },
];
export const LEVEL_COUNT = 50;

// Grafik kademeleri: 0 düşük (hafif/eski görünüm), 1 orta, 2 yüksek, 3 ultra (HDR + MSAA + RCAS + dinamik ışık)
export const GRAPHICS = [
  { dpr: 1,    shadow: 0,    aa: false, fx: 0.5,  ultra: 0.0,  env: false, post: false, bloom: false, msaa: 0, sharp: 0.0,  dlights: 0, contact: false },
  { dpr: 1.5,  shadow: 1024, aa: false, fx: 0.8,  ultra: 0.55, env: true,  post: true,  bloom: true,  msaa: 0, sharp: 0.28, dlights: 1, contact: true  },
  { dpr: 2,    shadow: 2048, aa: true,  fx: 1.0,  ultra: 0.85, env: true,  post: true,  bloom: true,  msaa: 2, sharp: 0.50, dlights: 2, contact: true  },
  { dpr: 2.25, shadow: 4096, aa: true,  fx: 1.35, ultra: 1.0,  env: true,  post: true,  bloom: true,  msaa: 4, sharp: 0.68, dlights: 3, contact: true  },
];
