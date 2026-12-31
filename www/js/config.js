// Popeye Brows — tek ayar kaynağı. Oyun değerleri OYUN.md ile aynı tutulur.
export const SURUM = 'v0.01';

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
  SPINACH_KILL: 1000, MAX_POTION: 2000, BOSS: 30000, LETTERS: 20000,
};

// Düşmanlar (harf = bölüm tasarımındaki harf). kind = yapay zekâ türü.
// foam: kaç köpük vuruşuyla top olur. speed: karo/sn. w,h: çarpışma kutusu.
export const ENEMY = {
  t: { ad: 'tayfa', kind: 'walker', speed: 2.4, foam: 4, w: 0.8, h: 1.45, jump: 0.45, drop: 0.5 },
  y: { ad: 'yengec', kind: 'walker', speed: 3.4, foam: 3, w: 1.0, h: 0.85, jump: 0.3, drop: 0.6 },
  m: { ad: 'marti', kind: 'flyer', speed: 2.6, foam: 3, w: 0.95, h: 0.7, dive: 6 },
  p: { ad: 'kirpi', kind: 'floater', speed: 1.7, foam: 5, w: 1.0, h: 1.0 },
  a: { ad: 'ahtapot', kind: 'shooter', speed: 2.0, foam: 4, w: 0.95, h: 1.15, jump: 0.35, drop: 0.5, proj: 'ink', cd: [2.4, 3.6] },
  d: { ad: 'denizanasi', kind: 'jelly', speed: 0.9, foam: 3, w: 0.9, h: 1.0 },
  b: { ad: 'bombaci', kind: 'lobber', speed: 2.2, foam: 4, w: 0.85, h: 1.45, jump: 0.35, drop: 0.5, proj: 'bomb', cd: [3, 4.5] },
  k: { ad: 'kopekbaligi', kind: 'charger', speed: 2.6, foam: 5, w: 1.0, h: 1.5, jump: 0.3, drop: 0.4, charge: 8 },
  r: { ad: 'papagan', kind: 'flyer', speed: 3.2, foam: 3, w: 0.9, h: 0.75, dive: 7.5 },
  w: { ad: 'mors', kind: 'charger', speed: 1.6, foam: 7, w: 1.25, h: 1.35, jump: 0.2, drop: 0.5, charge: 7 },
  n: { ad: 'penguen', kind: 'charger', speed: 2.8, foam: 3, w: 0.8, h: 1.05, jump: 0.35, drop: 0.7, charge: 9.5, slide: true },
  g: { ad: 'buztopcu', kind: 'lobber', speed: 2.0, foam: 4, w: 0.85, h: 1.45, jump: 0.35, drop: 0.5, proj: 'ice', cd: [2.8, 4] },
  s: { ad: 'iskelet', kind: 'lobber', speed: 2.5, foam: 4, w: 0.8, h: 1.45, jump: 0.5, drop: 0.5, proj: 'bone', cd: [2.6, 3.8] },
  h: { ad: 'hayalet', kind: 'ghost', speed: 1.4, foam: 4, w: 0.95, h: 1.2 },
  l: { ad: 'fener', kind: 'lantern', speed: 1.5, foam: 4, w: 1.0, h: 0.95, proj: 'orb', cd: [3, 4.2] },
  X: { ad: 'hollandali', kind: 'hurry', speed: 2.1, foam: 0, w: 1.1, h: 1.5 },
};

// Düşman mermileri: g yerçekimi, r yarıçap, life sn
export const PROJ = {
  ink: { g: 0, r: 0.28, life: 3, speed: 6.5 },
  bomb: { g: 18, r: 0.3, life: 3, blast: 1.25 },
  ice: { g: 18, r: 0.28, life: 3 },
  bone: { g: 18, r: 0.3, life: 3 },
  orb: { g: 0, r: 0.3, life: 4, speed: 3.6, home: 1.4 },
  cannon: { g: 16, r: 0.42, life: 4, blast: 1.6 },
  skull: { g: 0, r: 0.36, life: 5, speed: 3.4, home: 1.1 },
  icicle: { g: 30, r: 0.32, life: 3 },
  ink2: { g: 16, r: 0.34, life: 3 },
};

// Bosslar: bölüm 10, 20, 30, 40, 50
export const BOSS = [
  { ad: 'kiskac', hp: 100, w: 3.2, h: 2.3, speed: 2.0, minion: ['y'], cdMin: 7, maxMin: 4 },
  { ad: 'demirkanca', hp: 120, w: 2.2, h: 3.5, speed: 1.5, minion: ['t', 'b'], cdMin: 8, maxMin: 4 },
  { ad: 'kraken', hp: 140, w: 3.6, h: 3.2, speed: 1.2, minion: ['a', 'p'], cdMin: 8, maxMin: 4 },
  { ad: 'mors', hp: 160, w: 3.0, h: 2.7, speed: 1.8, minion: ['n', 'g'], cdMin: 8, maxMin: 4 },
  { ad: 'hayaletkaptan', hp: 200, w: 2.3, h: 3.3, speed: 2.5, minion: ['s', 'h'], cdMin: 7, maxMin: 5 },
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

// Grafik kademeleri: 0 düşük, 1 orta, 2 yüksek
export const GRAPHICS = [
  { dpr: 1, shadow: 0, aa: false, fx: 0.5 },
  { dpr: 1.5, shadow: 1024, aa: false, fx: 0.8 },
  { dpr: 2, shadow: 2048, aa: true, fx: 1 },
];
