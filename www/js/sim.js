// Oyun mantığı (Three.js'siz). Görünüm ve ses bu dosyanın olaylarını (ev) okur.
import { C, SCORE, ENEMY, PROJ, BOSS, ITEMS, FOOD_TIERS, DROP, LEVEL_COUNT, AIR, NOT_COUNTED } from './config.js';
import { buildLevel } from './levels.js';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sgn = (x) => (x < 0 ? -1 : 1);
const overlap = (a, b) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 && a.y < b.y + b.h && b.y < a.y + a.h;

let ID = 1;

export class Game {
  constructor(opts = {}) {
    this.ev = [];
    this.score = 0;
    this.lives = C.LIVES;
    this.letters = [0, 0, 0, 0, 0, 0];
    this.nextLife = C.EXTRA_LIFE[0];
    this.lifeStep = 0;
    this.seed = opts.seed ?? (Date.now() & 0xffff);
    this.state = 'idle';
    this.p = null;
  }

  // ───────── Bölüm kurulumu ─────────
  startLevel(index, keepPlayer = true) {
    const lv = buildLevel(index);
    this.lv = lv;
    this.index = index;
    this.tiles = lv.tiles;
    this.r = rng(this.seed * 977 + index * 131);
    this.enemies = [];
    this.shots = [];
    this.eshots = [];
    this.items = [];
    this.hazards = [];
    this.bosses = [];
    this.ceil = null;
    this.ghost = null;
    this.time = 0;
    this.hurryWarned = false;
    this.clearT = 0;
    this.state = 'play';
    const old = this.p;
    this.p = this.makePlayer();
    if (keepPlayer && old) Object.assign(this.p, { spd: old.spd, pow: old.pow, rng: old.rng });
    let delay = 0;
    for (const s of lv.spawns) {
      this.addEnemy(s.k, s.x, s.y + 0.2, delay);
      delay += 0.12;
    }
    if (lv.boss >= 0) this.addBosses(lv.boss);
    this.hurryAt = C.HURRY_BASE + C.HURRY_PER_ENEMY * lv.spawns.length;
    this.ev.push({ t: 'level', i: index, world: lv.world, boss: lv.boss });
  }

  makePlayer() {
    return {
      id: ID++, x: C.COLS / 2, y: 1, vx: 0, vy: 0, w: C.PW, h: C.PH, dir: 1, ground: true, tile: 1,
      coyote: 0, jumpBuf: 0, cut: false, fireCd: 0, state: 'play', t: 0, inv: 1.2, stun: 0,
      spd: 0, pow: 0, rng: 0, spinach: 0, shoot: 0, push: 0, ride: null, walk: 0,
    };
  }

  addEnemy(k, x, y, delay = 0, minion = false) {
    const d = ENEMY[k];
    const e = {
      id: ID++, k, d, kind: d.kind, x, y, vx: 0, vy: 0, w: d.w, h: d.h, dir: this.r() < 0.5 ? -1 : 1,
      ground: false, state: 'walk', foam: 0, foamT: 9, ballT: 0, angry: false, delay, minion,
      think: 0.6 + this.r() * 1.6, cd: 1.5 + this.r() * 2, act: '', actT: 0, baseY: y, ph: this.r() * 6.28,
      combo: 0, bounces: 0, rollT: 0, rider: null, spin: 0, deadT: 0, phase: 0, tile: 1, life: 0,
    };
    if (AIR.has(e.kind) || e.kind === 'bat') {
      e.fly = true;
      e.baseY = clamp(y, 2, 12.5);
      e.vx = e.dir * d.speed;
      if (e.kind === 'floater') e.vy = (this.r() < 0.5 ? -1 : 1) * d.speed * 0.7;
    }
    if (e.kind === 'bat') e.modeT = d.air[0] + this.r() * (d.air[1] - d.air[0]);
    if (e.kind === 'whirl') e.whirlT = d.whirl[0] + this.r() * (d.whirl[1] - d.whirl[0]);
    if (e.kind === 'climber') e.lavaT = d.lava[0] + this.r() * (d.lava[1] - d.lava[0]);
    if (e.kind === 'bomber') e.fuse = d.fuse;
    if (e.kind === 'hurry') e.wispT = d.wisp[0];
    this.enemies.push(e);
    if (minion) this.ev.push({ t: 'minion', e });
    return e;
  }

  // Boss bölümü: bir ya da iki gövde, ortak çağırma sayacı
  addBosses(i) {
    const d = BOSS[i];
    this.bossCtl = { i, d, minT: 4 };
    d.parts.forEach((pt, n) => {
      const b = {
        id: ID++, i, d, v: pt.v ?? 0, n, x: pt.x, y: pt.y, vx: 0, vy: 0, w: d.w, h: d.h, dir: pt.x > 8 ? -1 : 1,
        hp: d.hp, maxHp: d.hp, state: 'intro', t: 2.2 + n * 0.4, inv: 0, atk: 3 + n * 1.6, ground: !d.fly, fly: !!d.fly,
        phase2: false, act: '', actT: 0, fade: 1, shake: 0, tier: 0, ph: n * 2,
      };
      if (b.fly) { b.vx = (n ? -1 : 1) * d.speed * 0.7; b.vy = (n ? 1 : -1) * d.speed * 0.6; }
      this.bosses.push(b);
      this.ev.push({ t: 'boss', b });
    });
    if (d.ceil) this.ceil = { y: d.ceil.from, ...d.ceil };
    // Taş Devler: orta platformun iki ucunda yanıp sönen hayalet alevleri
    if (i === 4) for (const s of this.surfaceSpots(3).filter((s) => s.y > 2 && Math.abs(s.x - 8) < 2.5)) {
      for (const sd of [-1, 1]) this.hazards.push({ kind: 'flame', x: s.x + sd * (s.n / 2 - 0.55), y: s.y, w: 0.8, h: 1.3, warn: 0, on: 0, cyc: sd > 0 ? 0 : 2.2, fixed: true });
    }
  }

  // ───────── Karo yardımcıları ─────────
  tile(c, r) {
    if (c < 0 || c >= C.COLS || r < 0 || r >= C.ROWS) return 0;
    return this.tiles[r * C.COLS + c];
  }
  // Ayakların altında platform var mı (y yüzeyi)
  groundAt(x, y, hw = 0.3) {
    const r = Math.round(y) - 1;
    if (Math.abs(y - (r + 1)) > 0.05) return 0;
    for (let c = Math.floor(x - hw); c <= Math.floor(x + hw); c++) {
      const t = this.tile(c, r);
      if (t) return t;
    }
    return 0;
  }
  // Fizik: yerçekimi, duvarlar, tek yönlü platformlara iniş
  move(e, dt, grav = 1) {
    e.vy = Math.max(e.vy - C.G * grav * dt, -C.MAXFALL);
    let wall = 0;
    e.x += e.vx * dt;
    const hw = e.w / 2;
    if (e.x < hw) { e.x = hw; wall = -1; }
    if (e.x > C.COLS - hw) { e.x = C.COLS - hw; wall = 1; }
    const prev = e.y;
    e.y += e.vy * dt;
    const wasGround = e.ground;
    e.ground = false;
    if (e.vy <= 0) {
      const hi = Math.floor(prev + 1e-4), lo = Math.ceil(e.y - 1e-4);
      const fw = Math.min(hw * 0.85, 0.42);
      for (let top = hi; top >= lo && top >= 1; top--) {
        const r = top - 1;
        let hit = 0;
        for (let c = Math.floor(e.x - fw); c <= Math.floor(e.x + fw); c++) hit = hit || this.tile(c, r);
        if (hit) {
          e.y = top; e.vy = 0; e.ground = true; e.tile = hit;
          if (!wasGround && prev - top > 0.3) e.landed = true;
          break;
        }
      }
    }
    if (e.y + e.h > C.TOP + 0.6) { e.y = C.TOP + 0.6 - e.h; e.vy = Math.min(e.vy, 0); }
    if (e.y < -3) e.y = -3;
    return wall;
  }

  // ───────── Ana adım ─────────
  step(dt, inp) {
    if (this.state === 'idle' || this.state === 'over' || this.state === 'won') return;
    this.time += dt;
    this.updatePlayer(dt, inp);
    this.updateShots(dt);
    this.updateEnemies(dt);
    if (this.bosses.length) this.updateBosses(dt);
    this.updateEShots(dt);
    this.updateHazards(dt);
    this.updateItems(dt);
    if (this.state === 'play') this.checkProgress(dt);
    else if (this.state === 'clear') {
      this.clearT -= dt;
      if (this.clearT <= 0) {
        this.state = 'next';
        this.ev.push({ t: 'levelEnd', i: this.index });
      }
    }
  }

  nextLevel() {
    if (this.index + 1 >= LEVEL_COUNT) {
      this.state = 'won';
      this.ev.push({ t: 'won' });
      return;
    }
    this.startLevel(this.index + 1);
  }

  addScore(n, x, y) {
    this.score += n;
    if (x !== undefined) this.ev.push({ t: 'points', n, x, y });
    while (this.score >= this.nextLife) {
      this.lives++;
      this.ev.push({ t: 'extralife' });
      this.nextLife = this.lifeStep < C.EXTRA_LIFE.length - 1 ? C.EXTRA_LIFE[++this.lifeStep] : this.nextLife + C.EXTRA_LIFE_STEP;
    }
  }

  // ───────── Oyuncu ─────────
  updatePlayer(dt, inp) {
    const p = this.p;
    p.inv = Math.max(0, p.inv - dt);
    p.shoot = Math.max(0, p.shoot - dt);
    p.push = Math.max(0, p.push - dt);
    p.fireCd -= dt;
    if (p.spinach > 0) {
      p.spinach -= dt;
      if (p.spinach <= 0) this.ev.push({ t: 'spinachEnd' });
    }
    if (p.state === 'dead') {
      p.t -= dt;
      p.vy -= C.G * 0.5 * dt;
      p.y += p.vy * dt;
      if (p.t <= 0) {
        if (this.lives > 0) {
          this.lives--;
          const keep = { spd: 0, pow: 0, rng: 0 };
          this.p = Object.assign(this.makePlayer(), keep, { inv: C.RESPAWN_INV });
          this.p.y = 1;
          this.p.x = C.COLS / 2;
          if (this.ceil) this.ceil.y = Math.min(this.ceil.from, this.ceil.y + 3);
          this.ev.push({ t: 'respawn' });
        } else {
          this.state = 'over';
          this.ev.push({ t: 'gameover' });
        }
      }
      return;
    }
    if (p.state === 'ride') {
      const b = p.ride;
      if (!b || b.state !== 'roll') { this.leaveRide(p); return; }
      p.x = b.x; p.y = b.y + 0.15; p.dir = sgn(b.vx);
      if (inp.jumpPressed) this.leaveRide(p);
      return;
    }
    if (p.stun > 0) { p.stun -= dt; inp = { ...inp, left: 0, right: 0, jumpPressed: 0, firePressed: 0, fire: 0 }; }

    const spd = (C.WALK + C.SPEED_UP * p.spd) * (p.spinach > 0 ? C.SPINACH_SPEED : 1);
    const want = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (want) p.dir = want;
    let target = want * spd;
    // Top itme: yürüdüğü yönde temas eden topu yavaşça iter
    let pushing = null;
    if (want && p.ground) {
      for (const e of this.enemies) {
        if (e.state !== 'ball' || !e.ground) continue;
        const dx = e.x - p.x;
        if (sgn(dx) === want && Math.abs(dx) < C.BALL_R + p.w / 2 + 0.05 && Math.abs(e.y - p.y) < 0.4) { pushing = e; break; }
      }
    }
    if (pushing) {
      target = want * C.PUSH_SPEED;
      p.push = 0.15;
      pushing.vx = target;
      pushing.pushed = 0.1;
    }
    const acc = p.ground ? (p.tile === 2 ? C.ICE_ACC : C.ACC) : C.AIR_ACC;
    const dv = target - p.vx;
    p.vx += clamp(dv, -acc * dt, acc * dt);
    if (Math.abs(p.vx) > 0.2 && p.ground) p.walk += Math.abs(p.vx) * dt;

    // Zıplama: kenar toleransı + basma tamponu + kısa basışta alçak zıplama
    p.coyote = p.ground ? C.COYOTE : p.coyote - dt;
    p.jumpBuf = inp.jumpPressed ? C.JUMP_BUF : p.jumpBuf - dt;
    if (p.jumpBuf > 0 && p.coyote > 0) {
      p.vy = C.JUMP; p.ground = false; p.coyote = 0; p.jumpBuf = 0; p.cut = false;
      this.ev.push({ t: 'jump' });
    }
    if (!inp.jump && p.vy > 0 && !p.cut) { p.vy *= C.JUMP_CUT; p.cut = true; }
    const was = p.ground;
    p.landed = false;
    this.move(p, dt);
    if (!was && p.ground && p.landed) this.ev.push({ t: 'land', x: p.x, y: p.y });

    // Köpük atma / top tekmeleme (basılı tutunca otomatik)
    if ((inp.firePressed || inp.fire) && p.fireCd <= 0) this.fire(p);

    this.playerHits(p);
  }

  fire(p) {
    // Önünde top varsa tekmele
    for (const e of this.enemies) {
      if (e.state !== 'ball') continue;
      const dx = e.x - p.x;
      if (sgn(dx) === p.dir && Math.abs(dx) < C.BALL_R + C.KICK_REACH && Math.abs(e.y - p.y) < 1.0) {
        this.kick(e, p.dir);
        p.fireCd = C.FIRE_CD;
        p.shoot = 0.25;
        return;
      }
    }
    const max = C.MAX_SHOTS[p.pow] + (p.spinach > 0 ? 1 : 0);
    if (this.shots.length >= max) return;
    const pow = p.spinach > 0 ? 3 : 1 + p.pow;
    const s = {
      id: ID++, x: p.x + p.dir * 0.45, y: p.y + 0.95, vx: p.dir * C.SHOT_SPEED + p.vx * 0.3, vy: C.SHOT_VY,
      t: C.SHOT_LIFE + C.SHOT_RANGE_UP * p.rng + (p.spinach > 0 ? 0.12 : 0), pow, r: 0.26 + 0.07 * (pow - 1), dir: p.dir, big: p.spinach > 0,
    };
    this.shots.push(s);
    p.fireCd = C.FIRE_CD;
    p.shoot = 0.22;
    this.ev.push({ t: 'shot', s });
  }

  kick(e, dir) {
    e.state = 'roll';
    e.vx = dir * C.ROLL_SPEED;
    e.combo = 0;
    e.bounces = 0;
    e.rollT = 0;
    e.killedAll = this.alive().length;
    this.addScore(SCORE.KICK);
    this.ev.push({ t: 'kick', e });
  }

  // Temas: köpüklü düşman (ilk vuruştan itibaren) donmuştur ve zararsızdır
  playerHits(p) {
    const safe = p.inv > 0;
    for (const e of this.enemies) {
      if (e.state === 'dead' || e.delay > 0) continue;
      if (e.state === 'roll') {
        if (!safe && p.spinach <= 0 && !e.rider && overlap(p, { x: e.x, y: e.y, w: C.BALL_R * 1.6, h: C.BALL_R * 1.8 })) {
          // Yuvarlanan top oyuncuyu da içine alır
          p.state = 'ride'; p.ride = e; e.rider = p; p.vx = 0; p.vy = 0;
          this.ev.push({ t: 'ride' });
        }
        continue;
      }
      if (e.state === 'ball' || e.foam > 0) continue;
      if (e.kind === 'ghost' && e.phase > 0) continue;
      if (e.kind === 'hurry' && e.fade < 0.6) continue;
      const box = e.kind === 'jelly' && e.pulse > 0 ? { x: e.x, y: e.y - 0.4, w: e.w + 1.2, h: e.h + 0.8 } : e;
      if (!overlap(p, box)) continue;
      if (e.kind === 'bonus') { this.bonusTouch(e); continue; }
      if (p.spinach > 0 && e.kind !== 'hurry' && e.kind !== 'wisp') {
        this.killEnemy(e, sgn(e.x - p.x), 0, SCORE.SPINACH_KILL, 'spinach');
        continue;
      }
      if (!safe) return this.killPlayer();
    }
    for (const b of this.bosses) {
      if (b.state === 'dead' || b.state === 'gone' || b.fade < 0.5) continue;
      if (overlap(p, { x: b.x, y: b.y, w: b.w * 0.8, h: b.h * 0.9 }) && !safe && p.spinach <= 0) return this.killPlayer();
    }
    if (!safe && p.spinach <= 0) {
      for (const s of this.eshots) {
        if (s.harmless) continue;
        if (Math.abs(s.x - p.x) < s.r + p.w / 2 && s.y > p.y - s.r && s.y < p.y + p.h + s.r) return this.killPlayer();
      }
      for (const h of this.hazards) {
        if (h.warn <= 0 && h.on > 0 && overlap(p, h)) return this.killPlayer();
      }
      if (this.ceil && p.y + p.h > this.ceil.y) return this.killPlayer();
    }
    // Kabarcıklar: dokununca patlar, içindekini bırakır
    for (const s of this.eshots) if (s.harmless && Math.hypot(s.x - p.x, s.y - (p.y + 0.8)) < s.r + 0.5) s.t = 0;
  }

  leaveRide(p) {
    if (p.ride) p.ride.rider = null;
    p.ride = null;
    p.state = 'play';
    p.vy = C.JUMP * 0.85;
    p.inv = Math.max(p.inv, 0.8);
    p.ground = false;
    this.ev.push({ t: 'jump' });
  }

  killPlayer() {
    const p = this.p;
    if (p.state === 'dead') return;
    if (p.ride) p.ride.rider = null;
    p.state = 'dead';
    p.t = C.DEATH_TIME;
    p.vy = 9;
    p.spinach = 0;
    this.ev.push({ t: 'die', x: p.x, y: p.y });
  }

  // ───────── Köpük atışları ─────────
  updateShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.t -= dt;
      s.vy -= C.SHOT_G * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      let gone = s.t <= 0 || s.x < 0.1 || s.x > C.COLS - 0.1;
      if (!gone) {
        for (const e of this.enemies) {
          if (e.state === 'dead' || e.state === 'roll' || e.delay > 0) continue;
          if (e.kind === 'wisp' || e.kind === 'bonus') continue;
          const r = e.state === 'ball' ? C.BALL_R : 0;
          const hw = Math.max(e.w / 2, r), h = Math.max(e.h, r * 2);
          if (Math.abs(s.x - e.x) < hw + s.r && s.y > e.y - s.r && s.y < e.y + h + s.r) {
            if (e.kind === 'hurry') { if (e.fade >= 1) this.hurryTeleport(e); }
            else if (e.state === 'ball') this.kick(e, sgn(s.vx));
            else if (e.kind === 'whirl' && e.act === 'whirl') this.ev.push({ t: 'deflect', x: s.x, y: s.y });
            else if (!(e.kind === 'ghost' && e.phase > 0)) this.foamHit(e, s.pow);
            gone = true;
            break;
          }
        }
      }
      if (!gone) {
        for (const b of this.bosses) {
          if (b.state !== 'fight' || b.fade < 0.5) continue;
          if (Math.abs(s.x - b.x) < b.w / 2 + s.r && s.y > b.y && s.y < b.y + b.h) {
            this.hurtBoss(b, C.SHOT_DMG * s.pow * 0.5, false);
            gone = true;
            break;
          }
        }
      }
      if (!gone) for (const o of this.eshots) {
        if (o.harmless && Math.hypot(o.x - s.x, o.y - s.y) < o.r + s.r) { o.t = 0; gone = true; break; }
      }
      if (gone) {
        this.shots.splice(i, 1);
        this.ev.push({ t: 'pop', x: s.x, y: s.y, big: s.big });
      }
    }
  }

  // İlk vuruşta düşman donar: hareket, saldırı ve temas zararı durur
  foamHit(e, pow) {
    const first = e.foam <= 0;
    e.foam = Math.min(e.d.foam, e.foam + pow);
    e.foamT = 0;
    e.act = ''; e.actT = 0;
    e.vx = 0;
    if (e.fly) e.vy = 0;
    this.addScore(SCORE.FOAM);
    if (e.foam >= e.d.foam) {
      if (e.kind === 'fireball') return this.killEnemy(e, 0, 0, SCORE.DOUSE, 'douse');
      e.state = 'ball';
      e.ballT = C.BALL_LIFE;
      e.fly = false;
      this.ev.push({ t: 'ball', e });
    } else this.ev.push({ t: 'foam', e, first });
  }

  // ───────── Düşmanlar ─────────
  updateEnemies(dt) {
    const p = this.p;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.delay > 0) { e.delay -= dt; continue; }
      if (e.state === 'dead') {
        e.deadT += dt;
        e.vy -= C.G * 0.6 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.spin += dt * 14;
        if (e.x < 0.4 || e.x > C.COLS - 0.4) e.vx = -e.vx;
        if (e.deadT > 1.4) {
          this.enemies.splice(i, 1);
          this.ev.push({ t: 'remove', e });
        }
        continue;
      }
      if (e.state === 'ball') { this.updateBall(e, dt); continue; }
      if (e.state === 'roll') { this.updateRoll(e, dt); continue; }
      if (e.kind === 'hurry') { this.updateHurry(e, dt); continue; }
      if (e.kind === 'wisp') { this.wispAI(e, dt, p); continue; }
      if (e.kind === 'bonus') { this.bonusAI(e, dt, i); continue; }
      // Köpük: biraz bekler sonra yavaşça çözülür. Köpük varken düşman donar.
      e.foamT += dt;
      if (e.foam > 0 && e.foamT > C.FOAM_HOLD) {
        const melt = this.onLava(e) ? 3 : 1;
        e.foam = Math.max(0, e.foam - C.FOAM_DECAY * melt * dt);
        if (e.foam <= 0) this.ev.push({ t: 'thaw', e });
      }
      if (e.foam > 0) { this.frozen(e, dt); continue; }
      const fac = e.angry ? C.ANGRY : 1;
      if (e.kind === 'fireball') this.fireballAI(e, dt, fac, i);
      else if (e.kind === 'bat' && e.fly) this.batAir(e, dt, fac, p);
      else if (e.kind === 'horn') this.hornAI(e, dt, fac, p);
      else if (e.fly) this.flyAI(e, dt, fac, p);
      else this.walkAI(e, dt, fac, p);
    }
  }

  // Donmuş düşman: uçan olduğu yerde asılı kalır, yürüyen yere iner ve kıpırdamaz
  frozen(e, dt) {
    e.vx = 0;
    if (e.fly) { e.vy = 0; return; }
    this.move(e, dt);
  }

  walkAI(e, dt, fac, p) {
    const d = e.d;
    e.think -= dt;
    e.cd -= dt;
    if (e.actT > 0) e.actT -= dt;
    let speed = d.speed * fac;
    if (e.kind === 'turret') speed = 0;
    // Hücum (buz müreninesi) ve girdap (vatoz)
    if (e.act === 'charge') {
      speed = d.charge * fac;
      if (e.actT <= 0) { e.act = 'rest'; e.actT = 0.8; }
    } else if (e.act === 'whirl') {
      speed = 5.5 * fac;
      if (e.think <= 0 && p.state === 'play') { e.dir = sgn(p.x - e.x); e.think = 0.5; }
      if (e.actT <= 0) { e.act = 'rest'; e.actT = 0.6; this.ev.push({ t: 'whirlEnd', e }); }
    } else if (e.act === 'arm') {
      speed = 0;
      if (e.actT <= 0) return this.explodeBomber(e);
    } else if (e.act === 'rest' || e.act === 'aim' || e.act === 'open') {
      speed = 0;
      if (e.actT <= 0) {
        if (e.act === 'aim' || e.act === 'open') this.enemyShoot(e, p);
        e.act = e.act === 'open' ? 'rest' : '';
        if (e.act === 'rest') e.actT = 0.5;
        e.cd = d.cd ? d.cd[0] + this.r() * (d.cd[1] - d.cd[0]) : 2.5;
      }
    }
    const pAlive = p.state === 'play';
    const dy = p.y - e.y, dx = p.x - e.x;
    const sameRow = pAlive && Math.abs(dy) < 1.1;
    const ahead = sgn(dx) === e.dir;
    if (e.ground && e.act === '' && pAlive) {
      const k = e.kind;
      if (k === 'charger' && e.cd <= 0 && sameRow && ahead && Math.abs(dx) < 8) {
        e.act = 'charge'; e.actT = 1.3; e.cd = 3 + this.r() * 2;
        this.ev.push({ t: 'charge', e });
      } else if (k === 'spitter' && e.cd <= 0 && ((sameRow && ahead && Math.abs(dx) < 9) || (dy < -1.5 && Math.abs(dx) < 2.2))) {
        e.down = !sameRow;
        e.act = 'aim'; e.actT = 0.42;
        this.ev.push({ t: 'aim', e });
      } else if (k === 'whirl' && e.cd <= 0 && Math.abs(dx) < 9 && Math.abs(dy) < 3.5) {
        e.dir = sgn(dx); e.act = 'aim'; e.actT = 0.35;
        this.ev.push({ t: 'aim', e });
      } else if (k === 'lobber' && e.cd <= 0 && Math.abs(dx) < 9 && Math.abs(dy) < 6) {
        e.dir = sgn(dx); e.act = 'aim'; e.actT = 0.45;
        this.ev.push({ t: 'aim', e });
      } else if (k === 'turret' && e.cd <= 0 && Math.abs(dx) < 10) {
        e.act = 'open'; e.actT = 0.7;
        this.ev.push({ t: 'aim', e });
      } else if (k === 'bomber') {
        e.dir = sgn(dx);
        e.fuse -= dt;
        if (e.fuse <= 0 || (sameRow && Math.abs(dx) < 1.2)) { e.act = 'arm'; e.actT = 0.55; this.ev.push({ t: 'arm', e }); }
      }
    }
    // Vatoz zaman zaman girdaba dönüşür: hızlanır, köpük tutmaz
    if (e.kind === 'whirl' && e.act === '' && e.ground) {
      e.whirlT -= dt;
      if (e.whirlT <= 0) {
        e.whirlT = d.whirl[0] + this.r() * (d.whirl[1] - d.whirl[0]);
        e.act = 'whirl'; e.actT = 2.4; e.think = 0;
        this.ev.push({ t: 'whirl', e });
      }
    }
    // Lav semenderi arkasında köpüğü eriten, dokununca yakan lav bırakır
    if (e.kind === 'climber' && e.ground && e.act === '') {
      e.lavaT -= dt;
      if (e.lavaT <= 0) {
        e.lavaT = d.lava[0] + this.r() * (d.lava[1] - d.lava[0]);
        this.hazards.push({ kind: 'lava', x: e.x - e.dir * 0.4, y: e.y, w: 1.1, h: 0.3, warn: 0.4, on: 4.5 });
        this.ev.push({ t: 'lava', e });
      }
    }
    if (e.ground && e.think <= 0 && e.act === '' && e.kind !== 'turret') {
      e.think = (e.kind === 'hopper' ? 0.55 : 1.0) + this.r() * (e.kind === 'hopper' ? 1.2 : 2.2);
      const rr = this.r();
      // Zıplayabilen her tür üstteki platforma çıkar; zıpzıp ve semender daha yükseğe ve sık
      const reach = e.kind === 'hopper' ? 4 : 3;
      const up = e.kind === 'climber' || (pAlive && dy > 1.5) ? Math.max(d.jump, 0.7) : d.jump;
      if (d.jump && rr < up && this.platformAbove(e, reach)) {
        e.vy = C.EJUMP * (d.hop || 1); e.ground = false;
        e.vx = e.dir * speed * 0.4;
        this.ev.push({ t: 'ejump', e });
      } else if (rr < up + 0.35 && pAlive) e.dir = sgn(dx);
      else if (rr > 0.9) e.dir = -e.dir;
    }
    if (e.ground) {
      // Kenarda: dönmek ya da düşmek
      const ahead2 = e.x + e.dir * (e.w / 2 + 0.08);
      if (e.y > 1.05 && !this.groundAt(ahead2, e.y, 0.05) && e.act !== 'charge') {
        if (e.edgeDecided !== Math.round(e.x * 4)) {
          e.edgeDecided = Math.round(e.x * 4);
          e.edgeDrop = this.r() < (d.drop ?? 0.5);
        }
        if (!e.edgeDrop) e.dir = -e.dir;
      } else if (e.act === 'charge' && !d.slide && e.y > 1.05 && !this.groundAt(ahead2, e.y, 0.05)) {
        e.act = 'rest'; e.actT = 0.6;
      }
      const target = e.dir * speed;
      const acc = e.tile === 2 ? 10 : 40;
      e.vx += clamp(target - e.vx, -acc * dt, acc * dt);
    }
    // Yarasabalık yerdeyken bir süre yürür, sonra havalanır
    if (e.kind === 'bat') {
      e.modeT -= dt;
      if (e.modeT <= 0 && e.ground) {
        e.fly = true; e.vy = 5; e.baseY = clamp(e.y + 3 + this.r() * 3, 3, 12.2);
        e.modeT = d.air[0] + this.r() * (d.air[1] - d.air[0]);
        this.ev.push({ t: 'takeoff', e });
      }
    }
    const wall = this.move(e, dt);
    if (wall) {
      e.dir = -wall;
      if (e.act === 'charge') { e.act = 'rest'; e.actT = 0.6; this.ev.push({ t: 'bump', e }); }
    }
  }

  platformAbove(e, reach = 3) {
    const r = Math.round(e.y) - 1;
    for (let up = 2; up <= reach; up++)
      for (let dc = -1; dc <= 1; dc++) if (this.tile(Math.floor(e.x) + dc, r + up)) return true;
    return false;
  }

  onLava(e) {
    for (const h of this.hazards) if (h.kind === 'lava' && h.warn <= 0 && h.on > 0 && Math.abs(e.x - h.x) < h.w / 2 + 0.3 && Math.abs(e.y - h.y) < 0.4) return true;
    return false;
  }

  explodeBomber(e) {
    const r = 1.3;
    this.hazards.push({ x: e.x, y: e.y - 0.2, w: r * 2, h: r * 1.6, warn: 0, on: 0.25 });
    this.ev.push({ t: 'explode', x: e.x, y: e.y + 0.4, r });
    e.state = 'dead'; e.deadT = 1.4; // patlayan gövde kalmaz
  }

  // Yarasabalık havada: dalgalı uçar, oyuncuya yaklaşır, sonra bir platforma konar
  batAir(e, dt, fac, p) {
    const d = e.d;
    e.ph += dt;
    e.modeT -= dt;
    const pAlive = p.state === 'play';
    const ty = pAlive && this.r() < dt * 0.5 ? clamp(p.y + 1.5, 2.5, 12) : null;
    if (ty !== null) e.baseY = ty;
    e.vx = e.dir * d.speed * fac;
    e.vy = (e.baseY + Math.sin(e.ph * 3.2) * 0.7 - e.y) * 2.6;
    if (pAlive && this.r() < dt * 0.4) e.dir = sgn(p.x - e.x);
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    this.airBounds(e);
    if (e.modeT <= 0) {
      e.fly = false; e.vy = -1;
      e.modeT = d.land[0] + this.r() * (d.land[1] - d.land[0]);
      this.ev.push({ t: 'perch', e });
    }
  }

  // Narvalcık: oyuncunun hizasına süzülür, aynı hizaya gelince boynuzuyla düz hücum eder
  hornAI(e, dt, fac, p) {
    const d = e.d;
    e.ph += dt;
    e.cd -= dt;
    const pAlive = p.state === 'play';
    if (e.act === 'tele') {
      e.actT -= dt;
      e.vx = 0; e.vy = 0;
      if (e.actT <= 0) { e.act = 'charge'; e.actT = 2.2; this.ev.push({ t: 'charge', e }); }
    } else if (e.act === 'charge') {
      e.actT -= dt;
      e.vx = e.dir * d.charge * fac; e.vy = 0;
      if (e.actT <= 0 || e.x <= e.w / 2 + 0.05 || e.x >= C.COLS - e.w / 2 - 0.05) { e.act = 'rest'; e.actT = 0.7; this.ev.push({ t: 'bump', e }); }
    } else if (e.act === 'rest') {
      e.actT -= dt;
      e.vx *= 0.9; e.vy = Math.sin(e.ph * 2) * 0.3;
      if (e.actT <= 0) { e.act = ''; e.dir = pAlive ? sgn(p.x - e.x) : -e.dir; e.cd = 1.8 + this.r(); }
    } else {
      const ty = pAlive ? p.y + 0.45 : e.baseY;
      e.vy = clamp((ty - e.y) * 1.2, -d.speed, d.speed) * fac + Math.sin(e.ph * 2.5) * 0.25;
      e.vx = e.dir * d.speed * 0.6 * fac;
      if (pAlive && this.r() < dt * 0.6) e.dir = sgn(p.x - e.x);
      if (pAlive && e.cd <= 0 && Math.abs(p.y + 0.45 - e.y) < 0.55 && Math.abs(p.x - e.x) < 10) {
        e.dir = sgn(p.x - e.x); e.act = 'tele'; e.actT = 0.45;
        this.ev.push({ t: 'aim', e });
      }
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    this.airBounds(e);
  }

  airBounds(e) {
    const hw = e.w / 2;
    if (e.x < hw) { e.x = hw; e.vx = Math.abs(e.vx); e.dir = 1; }
    if (e.x > C.COLS - hw) { e.x = C.COLS - hw; e.vx = -Math.abs(e.vx); e.dir = -1; }
    if (e.y < 1) { e.y = 1; e.vy = Math.abs(e.vy); }
    if (e.y > C.TOP - e.h) e.y = C.TOP - e.h;
  }

  flyAI(e, dt, fac, p) {
    const d = e.d;
    e.ph += dt;
    e.cd -= dt;
    const pAlive = p.state === 'play';
    if (e.kind === 'flyer') {
      if (e.act === 'dive') {
        e.actT -= dt;
        e.vy += 9 * dt;
        if (e.actT <= 0 || e.y < 1.3) { e.act = 'rise'; }
      } else if (e.act === 'rise') {
        e.vy = 3.5 * fac;
        if (e.y >= e.baseY) { e.act = ''; e.vy = 0; }
      } else {
        e.vy = (e.baseY + Math.sin(e.ph * 2.1) * 0.5 - e.y) * 3;
        if (pAlive && e.cd <= 0 && p.y < e.y - 1 && Math.abs(p.x - e.x) < 3.5) {
          e.act = 'dive'; e.actT = 0.9; e.cd = 4 + this.r() * 2;
          const T = 0.7;
          e.vx = clamp((p.x - e.x) / T, -d.dive, d.dive);
          e.vy = -d.dive;
          this.ev.push({ t: 'dive', e });
        }
        e.vx = e.dir * d.speed * fac;
        if (this.r() < dt * 0.15) e.baseY = clamp(e.baseY + (this.r() - 0.5) * 5, 3, 12.2);
      }
    } else if (e.kind === 'floater') {
      if (Math.abs(e.vx) < 0.2) e.vx = e.dir * d.speed;
      if (Math.abs(e.vy) < 0.2) e.vy = d.speed * 0.7;
      e.vx = sgn(e.vx) * d.speed * fac;
      e.vy = sgn(e.vy) * d.speed * 0.72 * fac;
      if (e.y < 1.2) e.vy = Math.abs(e.vy);
      if (e.y + e.h > C.TOP - 0.5) e.vy = -Math.abs(e.vy);
      e.inflate = (Math.sin(e.ph * 1.3) + 1) / 2;
    } else if (e.kind === 'jelly') {
      e.vy = (e.baseY + Math.sin(e.ph * 1.2) * 1.6 - e.y) * 1.8 * fac;
      e.vx = e.dir * d.speed * fac;
      e.pulse = e.pulse > 0 ? e.pulse - dt : 0;
      if (e.cd <= 0) { e.pulse = 1.0; e.cd = 3.2 + this.r() * 1.8; this.ev.push({ t: 'pulse', e }); }
    } else if (e.kind === 'ghost') {
      e.phase = Math.max(0, e.phase - dt);
      if (e.cd <= 0) { e.phase = 1.6; e.cd = 4.5 + this.r() * 2; this.ev.push({ t: 'phase', e }); }
      if (pAlive) {
        const dx = p.x - e.x, dy = p.y + 0.6 - e.y, l = Math.hypot(dx, dy) || 1;
        e.vx += (dx / l * d.speed * fac - e.vx) * dt * 1.5;
        e.vy += (dy / l * d.speed * fac - e.vy) * dt * 1.5;
      }
    } else if (e.kind === 'lantern') {
      e.vx = e.dir * d.speed * fac;
      e.vy = (e.baseY + Math.sin(e.ph * 1.7) * 0.8 - e.y) * 2;
      if (pAlive && e.cd <= 0) {
        e.cd = d.cd[0] + this.r() * (d.cd[1] - d.cd[0]);
        this.enemyShoot(e, p);
      }
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    this.airBounds(e);
    if (e.kind !== 'ghost') e.dir = sgn(e.vx);
  }

  // Alev topu: seke seke dolaşır, değdiği köpük topunu eritir, söner
  fireballAI(e, dt, fac, i) {
    e.life += dt;
    if (!e.vx) e.vx = e.dir * e.d.speed;
    e.vx = sgn(e.vx) * e.d.speed * fac;
    const wall = this.move(e, dt, 0.55);
    if (wall) e.vx = -wall * e.d.speed;
    if (e.ground) { e.vy = 7.5 + this.r() * 2.5; e.ground = false; }
    e.dir = sgn(e.vx);
    for (const o of this.enemies) if (o.state === 'ball' && overlap(e, { x: o.x, y: o.y, w: C.BALL_R * 2, h: C.BALL_R * 2 }) && o.ballT > 0.5) {
      o.ballT = 0.5; this.ev.push({ t: 'melt', e: o });
    }
    if (e.life > e.d.life) { e.state = 'dead'; e.deadT = 1.4; this.ev.push({ t: 'fizzle', x: e.x, y: e.y }); }
  }

  enemyShoot(e, p) {
    const kind = e.d.proj;
    const P = PROJ[kind];
    const sx = e.x + e.dir * 0.45, sy = e.y + e.h * 0.62;
    if (e.kind === 'turret') {
      // Dev istiridye: dört yöne inci (ikisi aşağı çapraz)
      for (const a of [-0.25, -0.85, -2.29, -2.89]) this.addEShot(kind, e.x, e.y + e.h * 0.55, Math.cos(a) * P.speed, Math.sin(a) * P.speed);
    } else if (P.g > 0) this.lob(kind, sx, sy, p.x + (this.r() - 0.5), p.y + 0.6, 0.95 + this.r() * 0.25);
    else if (kind === 'fire') {
      if (e.down) this.addEShot(kind, e.x + e.dir * 0.2, e.y + 0.2, 0, -P.speed);
      else this.addEShot(kind, sx, sy, e.dir * P.speed, 0);
    } else {
      const dx = p.x - sx, dy = p.y + 0.7 - sy, l = Math.hypot(dx, dy) || 1;
      this.addEShot(kind, sx, sy, (dx / l) * P.speed, (dy / l) * P.speed);
    }
    this.ev.push({ t: 'eshoot', e, kind });
  }

  lob(kind, x, y, tx, ty, T) {
    const g = PROJ[kind].g;
    const vx = (tx - x) / T;
    const vy = (ty - y + 0.5 * g * T * T) / T;
    return this.addEShot(kind, x, y, vx, vy);
  }

  addEShot(kind, x, y, vx, vy, extra) {
    const P = PROJ[kind];
    const s = { id: ID++, kind, x, y, vx, vy, r: P.r, t: P.life, g: P.g, spin: 0, harmless: !!P.bubble, ...extra };
    this.eshots.push(s);
    return s;
  }

  updateBall(e, dt) {
    e.ballT -= dt * (this.onLava(e) ? 3 : 1);
    e.pushed = (e.pushed || 0) - dt;
    if (e.pushed <= 0) e.vx *= 0.8;
    e.spin += e.vx * dt / C.BALL_R;
    const w0 = e.w;
    e.w = C.BALL_R * 2;
    this.move(e, dt);
    e.w = w0;
    if (e.ballT <= 0) {
      // Köpükten kurtulma: daha hızlı ve kızgın
      e.state = 'walk'; e.foam = 0; e.foamT = 9; e.angry = true; e.act = '';
      e.vy = 9; e.ground = false;
      if (AIR.has(e.kind) || e.kind === 'bat') { e.fly = true; e.baseY = clamp(e.y + 1.5, 2, 12); e.vy = 2; }
      if (e.kind === 'bomber') e.fuse = 1.2;
      this.ev.push({ t: 'free', e });
    }
  }

  updateRoll(e, dt) {
    e.rollT += dt;
    e.spin += e.vx * dt / C.BALL_R;
    const w0 = e.w;
    e.w = C.BALL_R * 2;
    const wall = this.move(e, dt);
    e.w = w0;
    if (wall) {
      e.vx = -wall * C.ROLL_SPEED;
      e.bounces++;
      this.ev.push({ t: 'bounce', e });
    }
    if (e.landed) { e.landed = false; this.ev.push({ t: 'thud', e }); }
    // Çarptığı düşmanları alır
    const box = { x: e.x, y: e.y, w: C.BALL_R * 2, h: C.BALL_R * 2 };
    for (const o of this.enemies) {
      if (o === e || o.state === 'dead' || o.state === 'roll' || o.delay > 0) continue;
      if (o.kind === 'hurry' || o.kind === 'wisp' || o.kind === 'bonus') continue;
      if (!overlap(box, o.state === 'ball' ? { x: o.x, y: o.y, w: C.BALL_R * 2, h: C.BALL_R * 2 } : o)) continue;
      if (o.state === 'ball') { this.kick(o, sgn(e.vx)); o.combo = e.combo; continue; }
      if (o.kind === 'ghost' && o.phase > 0) continue;
      this.comboKill(e, o);
    }
    for (const b of this.bosses) {
      if (b.state !== 'fight' || b.inv > 0 || b.fade < 0.5) continue;
      if (overlap(box, { x: b.x, y: b.y, w: b.w, h: b.h })) {
        this.hurtBoss(b, C.ROLL_DMG, true);
        this.shatter(e);
        return;
      }
    }
    if (e.bounces >= C.ROLL_BOUNCES || e.rollT > C.ROLL_TIME || e.y < 0.5) this.shatter(e);
  }

  comboKill(ball, o) {
    const n = SCORE.COMBO[Math.min(ball.combo, SCORE.COMBO.length - 1)];
    ball.combo++;
    this.killEnemy(o, sgn(ball.vx), ball.combo, n, 'roll');
  }

  shatter(e) {
    const n = SCORE.COMBO[Math.min(e.combo, SCORE.COMBO.length - 1)];
    e.combo++;
    if (e.rider) { const p = e.rider; e.rider = null; if (p.state === 'ride') { p.ride = e; e.state = 'shattering'; this.leaveRide(p); } }
    this.killEnemy(e, sgn(e.vx || 1), e.combo, n, 'shatter');
    this.ev.push({ t: 'shatter', e, x: e.x, y: e.y });
    // Tek topla hepsini temizlediyse altın yağmuru
    const alive = this.alive();
    if (!alive.length && e.combo >= 2 && e.combo >= (e.killedAll || 99) && !this.bosses.length) {
      for (let i = 0; i < 12; i++) this.spawnItem('altin', 1 + this.r() * 14, 13.5 + this.r() * 2);
      this.ev.push({ t: 'bonus' });
    }
  }

  alive() { return this.enemies.filter((o) => o.state !== 'dead' && !NOT_COUNTED.has(o.kind)); }

  killEnemy(e, dir, combo, points, how) {
    e.state = 'dead';
    e.deadT = 0;
    e.vx = dir * (3 + this.r() * 2);
    e.vy = 8 + this.r() * 3;
    e.foam = 0;
    if (points) this.addScore(points, e.x, e.y + 1);
    this.ev.push({ t: 'kill', e, combo, how });
    if (how === 'roll' || how === 'shatter') this.dropItem(e.x, e.y + 0.4, combo);
  }

  dropItem(x, y, combo) {
    const r = this.r();
    let k;
    const missing = this.letters.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    if (r < DROP.spinach) k = 'ispanak';
    else if (r < DROP.spinach + DROP.potion) k = ['kirmizi', 'mavi', 'sari'][Math.floor(this.r() * 3)];
    else if (r < DROP.spinach + DROP.potion + DROP.letter && missing.length) k = 'harf';
    else k = FOOD_TIERS[Math.min(FOOD_TIERS.length - 1, Math.max(0, combo - 1) + (this.r() < 0.25 ? 1 : 0))];
    const it = this.spawnItem(k, x, y);
    if (k === 'harf') it.letter = missing[Math.floor(this.r() * missing.length)];
  }

  spawnItem(k, x, y) {
    const it = { id: ID++, k, d: ITEMS[k], x: clamp(x, 0.6, C.COLS - 0.6), y, vx: 0, vy: 3, w: 0.7, h: 0.7, t: 0, ground: false };
    this.items.push(it);
    this.ev.push({ t: 'item', it });
    return it;
  }

  updateItems(dt) {
    const p = this.p;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.t += dt;
      this.move(it, dt, 0.7);
      if (it.t > C.ITEM_LIFE) { this.items.splice(i, 1); this.ev.push({ t: 'itemGone', it }); continue; }
      if ((p.state === 'play' || p.state === 'ride') && overlap(p, it)) {
        this.items.splice(i, 1);
        this.pickup(it);
      }
    }
  }

  pickup(it) {
    const p = this.p, d = it.d;
    if (d.tur === 'food') this.addScore(d.puan, it.x, it.y + 0.8);
    else if (d.tur === 'potion') {
      if (p[d.guc] >= 2) this.addScore(SCORE.MAX_POTION, it.x, it.y + 0.8);
      else p[d.guc]++;
    } else if (d.tur === 'spinach') {
      p.spinach = C.SPINACH_TIME;
      this.ev.push({ t: 'spinach' });
      this.spawnBonus();
    } else if (d.tur === 'letter') this.giveLetter(it.letter);
    this.ev.push({ t: 'pickup', it });
  }

  giveLetter(i) {
    const p = this.p;
    this.letters[i] = 1;
    if (this.letters.every(Boolean)) {
      this.letters = [0, 0, 0, 0, 0, 0];
      this.lives++;
      this.addScore(SCORE.LETTERS, p.x, p.y + 2);
      this.ev.push({ t: 'letters' });
      this.ev.push({ t: 'extralife' });
    }
  }

  // Ispanaktan sonra harf taşıyan altın denizatları geçer (Snow Bros'taki bonus taşıyıcıları)
  spawnBonus() {
    if (this.bosses.length) return;
    for (let n = 0; n < 2; n++) {
      const left = this.r() < 0.5;
      const e = this.addEnemy('z', left ? -0.6 : C.COLS + 0.6, 3 + this.r() * 8, 0.8 + n * 1.6);
      e.dir = left ? 1 : -1;
      e.vx = e.dir * e.d.speed;
      const missing = this.letters.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      e.letter = missing.length ? missing[Math.floor(this.r() * missing.length)] : -1;
    }
  }

  bonusAI(e, dt, i) {
    e.ph += dt;
    e.x += e.vx * dt;
    e.y += Math.sin(e.ph * 3) * 0.9 * dt;
    if ((e.dir > 0 && e.x > C.COLS + 1) || (e.dir < 0 && e.x < -1)) { this.enemies.splice(i, 1); this.ev.push({ t: 'remove', e }); }
  }

  bonusTouch(e) {
    if (e.letter >= 0) this.giveLetter(e.letter);
    else this.addScore(SCORE.BONUS_LETTER, e.x, e.y + 1);
    e.state = 'dead'; e.deadT = 1.4;
    this.ev.push({ t: 'bonusGet', e });
  }

  // ───────── Düşman mermileri ve tehlike alanları ─────────
  updateEShots(dt) {
    const p = this.p;
    for (let i = this.eshots.length - 1; i >= 0; i--) {
      const s = this.eshots[i];
      s.t -= dt;
      const P = PROJ[s.kind];
      if (P.home && p.state === 'play') {
        const dx = p.x - s.x, dy = p.y + 0.7 - s.y, l = Math.hypot(dx, dy) || 1;
        s.vx += (dx / l * P.speed - s.vx) * P.home * dt;
        s.vy += (dy / l * P.speed - s.vy) * P.home * dt;
      }
      if (P.bubble) {
        // Kabarcık: süzülür, yukarı doğru salınır, kenarlardan seker
        s.ph = (s.ph || 0) + dt;
        s.vy = 0.45 + Math.sin(s.ph * 2.3) * 0.5;
        if (s.x < 0.8 || s.x > C.COLS - 0.8) s.vx = -s.vx;
        if (s.y > C.TOP - 1.2) s.vy = -0.4;
      }
      s.vy -= s.g * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.spin += dt * 10;
      let gone = s.t <= 0 || s.x < -0.5 || s.x > C.COLS + 0.5 || s.y < 0.2;
      let landed = false;
      if (!gone && s.g > 0 && s.vy < 0) {
        const r = Math.floor(s.y - 0.05);
        const top = r + 1;
        if (s.y - top < 0.12 && s.y - top > -0.3 && this.tile(Math.floor(s.x), r)) { gone = true; landed = true; s.y = top; }
      }
      if ((s.kind === 'fire' || s.kind === 'star') && (s.x < 0.2 || s.x > C.COLS - 0.2)) gone = true;
      if (!gone) continue;
      this.eshots.splice(i, 1);
      if (P.bubble) { this.popBubble(s); continue; }
      // Yumurta ve bomba yere düşünce yardımcıya dönüşür (sınır dolduysa yumurta kırılır, bomba patlar)
      if (P.hatch && landed && this.minionCount() < (this.bossCtl?.d.maxMin ?? 4)) {
        const m = this.addEnemy(P.hatch, s.x, s.y + 0.05, 0, true);
        m.dir = sgn(p.x - s.x);
        if (m.fly) m.baseY = clamp(s.y + 3, 3, 11);
        this.ev.push({ t: 'hatch', x: s.x, y: s.y, k: P.hatch });
        continue;
      }
      if (P.blast) {
        this.hazards.push({ x: s.x, y: s.y - P.blast * 0.4, w: P.blast * 2, h: P.blast * 1.4, warn: 0, on: 0.22 });
        this.ev.push({ t: 'explode', x: s.x, y: s.y, r: P.blast });
      } else this.ev.push({ t: 'splat', x: s.x, y: s.y, kind: s.kind });
    }
  }

  minionCount() { return this.enemies.filter((e) => e.minion && e.state !== 'dead').length; }

  // Taş Devlerin kabarcığı: içinden deniz kestanesi, yavru ya da iksir çıkar
  popBubble(s) {
    this.ev.push({ t: 'bubblePop', x: s.x, y: s.y });
    const c = s.carry;
    if (c === 'urchin') this.addEShot('urchin', s.x, s.y, 0, 0);
    else if (c === 'j') { if (this.minionCount() < (this.bossCtl?.d.maxMin ?? 5)) this.addEnemy('j', s.x, s.y - 0.3, 0, true); }
    else if (c) this.spawnItem(c, s.x, s.y);
  }

  updateHazards(dt) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.fixed) {
        // Sabit hayalet alevi: 1.6 sn yanar, 2.8 sn söner, yanmadan önce titrer
        h.cyc += dt;
        const ph = h.cyc % 4.4;
        const was = h.on > 0;
        h.on = ph < 1.6 ? 1 : 0;
        h.warn = ph > 3.85 ? 1 : 0;
        if (!was && h.on) this.ev.push({ t: 'hazardOn', h });
        continue;
      }
      if (h.warn > 0) {
        h.warn -= dt;
        if (h.warn <= 0) this.ev.push({ t: 'hazardOn', h });
      } else {
        h.on -= dt;
        if (h.on <= 0) this.hazards.splice(i, 1);
      }
    }
    // Taş Devlerin dikenli tavanı yavaşça iner
    if (this.ceil && this.state === 'play') this.ceil.y = Math.max(this.ceil.to, this.ceil.y - this.ceil.speed * dt);
  }

  // ───────── Acele canavarı: Batık Fener ─────────
  // Ölümsüz, kovalar; köpük değince başka yere ışınlanır; ruh balıkları çağırır.
  updateHurry(e, dt) {
    const p = this.p, d = e.d;
    e.fade = e.fade ?? 1;
    if (e.act === 'out') {
      e.fade = Math.max(0, e.fade - dt * 3);
      if (e.fade <= 0) {
        const far = p.x < 8 ? 11 + this.r() * 4 : 1 + this.r() * 4;
        e.x = far; e.y = 3 + this.r() * 8; e.vx = e.vy = 0; e.act = 'in';
      }
      return;
    }
    if (e.act === 'in') { e.fade = Math.min(1, e.fade + dt * 2); if (e.fade >= 1) e.act = ''; return; }
    if (p.state === 'play') {
      const dx = p.x - e.x, dy = p.y + 0.5 - e.y, l = Math.hypot(dx, dy) || 1;
      const sp = C.GHOST_SPEED * (1 + Math.min(1, (this.time - this.hurryAt) / 40));
      e.vx += (dx / l * sp - e.vx) * dt * 2;
      e.vy += (dy / l * sp - e.vy) * dt * 2;
      e.wispT -= dt;
      const wisps = this.enemies.filter((o) => o.kind === 'wisp' && o.state !== 'dead').length;
      if (e.wispT <= 0 && wisps < d.maxWisp) {
        e.wispT = d.wisp[0] + this.r() * (d.wisp[1] - d.wisp[0]);
        const w = this.addEnemy('q', e.x, e.y + 0.4, 0);
        w.vx = -e.dir * 2; w.vy = 2;
        this.ev.push({ t: 'wisp', e: w });
      }
    } else { e.vx *= 0.95; e.vy *= 0.95; }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.dir = sgn(e.vx);
  }

  hurryTeleport(e) {
    e.act = 'out';
    this.ev.push({ t: 'teleport', e });
  }

  // Ruh balığı: yavaş, dalgalı kovalar; öldürülemez, bölüm bitince kaybolur
  wispAI(e, dt, p) {
    e.ph += dt;
    if (p.state === 'play') {
      const dx = p.x - e.x, dy = p.y + 0.7 - e.y, l = Math.hypot(dx, dy) || 1;
      e.vx += (dx / l * e.d.speed - e.vx) * dt * 0.9;
      e.vy += (dy / l * e.d.speed - e.vy) * dt * 0.9;
    }
    e.x += (e.vx + Math.cos(e.ph * 2.1) * 0.6) * dt;
    e.y += (e.vy + Math.sin(e.ph * 2.7) * 0.6) * dt;
    this.airBounds(e);
    e.dir = sgn(e.vx);
  }

  // ───────── İlerleme ─────────
  checkProgress() {
    const alive = this.alive();
    if (!this.bosses.length) {
      if (!alive.length) return this.levelClear();
      const fresh = alive.filter((e) => e.state !== 'ball' && e.state !== 'roll');
      if (alive.length === 1 && fresh.length === 1 && !fresh[0].angry) { fresh[0].angry = true; this.ev.push({ t: 'angry', e: fresh[0] }); }
      if (!this.hurryWarned && this.time > this.hurryAt - C.HURRY_WARN) { this.hurryWarned = true; this.ev.push({ t: 'hurry' }); }
      if (!this.ghost && this.time > this.hurryAt) {
        this.ghost = this.addEnemy('X', this.p.x < 8 ? 15 : 1, 13, 0);
        this.ev.push({ t: 'ghost', e: this.ghost });
      }
    } else if (this.bosses.every((b) => b.state === 'gone')) this.levelClear();
  }

  levelClear() {
    if (this.state !== 'play') return;
    this.state = 'clear';
    this.clearT = C.CLEAR_TIME;
    for (const e of this.enemies) if (e.state !== 'dead' && NOT_COUNTED.has(e.kind) && e.kind !== 'bonus') { e.state = 'dead'; e.deadT = 0.6; e.vx = 0; e.vy = 4; }
    this.eshots.length = 0;
    this.hazards.length = 0;
    this.ceil = null;
    this.ev.push({ t: 'clear', i: this.index });
  }

  continueGame() {
    if (this.state !== 'over') return;
    this.lives = C.LIVES - 1;
    this.letters = [0, 0, 0, 0, 0, 0];
    this.p = Object.assign(this.makePlayer(), { inv: C.RESPAWN_INV });
    if (this.ceil) this.ceil.y = Math.min(this.ceil.from, this.ceil.y + 3);
    this.state = this.bosses.length && this.bosses.every((b) => b.state === 'gone') ? 'clear' : 'play';
    this.ev.push({ t: 'respawn' });
  }

  // ───────── Bosslar ─────────
  hurtBoss(b, n, big) {
    if (b.inv > 0 && big) return;
    b.hp -= n;
    if (big) b.inv = 0.6;
    this.ev.push({ t: 'bosshit', b, big });
    if (b.hp <= b.maxHp / 2 && !b.phase2) { b.phase2 = true; this.ev.push({ t: 'bossRage', b }); }
    if (b.d.tiers) {
      const tier = Math.min(b.d.tiers - 1, Math.floor((1 - b.hp / b.maxHp) * b.d.tiers));
      if (tier > b.tier) { b.tier = tier; this.ev.push({ t: 'bossTier', b }); }
    }
    if (b.hp <= 0) {
      b.state = 'dead';
      b.t = 2.6;
      b.vx = 0;
      this.addScore(SCORE.BOSS / this.bosses.length, b.x, b.y + b.h);
      this.ev.push({ t: 'bossdie', b });
      const rest = this.bosses.filter((o) => o.state === 'fight');
      if (!rest.length) {
        for (const e of this.enemies) if (e.state !== 'dead') this.killEnemy(e, sgn(e.x - b.x), 1, 500, 'boss');
        this.eshots.length = 0;
        this.hazards.length = 0;
        this.ceil = null;
      } else for (const o of rest) { o.phase2 = true; o.lonely = true; this.ev.push({ t: 'bossRage', b: o }); }
    }
  }

  updateBosses(dt) {
    const ctl = this.bossCtl, d = ctl.d, p = this.p;
    const fighting = this.bosses.filter((b) => b.state === 'fight');
    const rageAll = this.bosses.some((b) => b.phase2) ? 1.3 : 1;
    // Ortak yardımcı çağırma (tavandan düşerler)
    ctl.minT -= dt;
    if (fighting.length && ctl.minT <= 0) {
      ctl.minT = d.cdMin / rageAll;
      const n = this.minionCount();
      if (d.minion.length && n < d.maxMin) {
        const k = d.minion[Math.floor(this.r() * d.minion.length)];
        this.addEnemy(k, 1.5 + this.r() * 13, 13.2, 0, true);
        if (this.r() < 0.5 && n + 1 < d.maxMin) this.addEnemy(k, 1.5 + this.r() * 13, 13.2, 0.4, true);
        this.ev.push({ t: 'summon', b: fighting[0] });
      }
    }
    for (const b of this.bosses) {
      b.inv = Math.max(0, b.inv - dt);
      b.shake = Math.max(0, b.shake - dt);
      b.ph += dt;
      if (b.state === 'gone') continue;
      if (b.state === 'dead') {
        b.t -= dt;
        if (b.fly) { b.vy -= 12 * dt; b.y = Math.max(1, b.y + b.vy * dt); }
        if (b.t <= 0) {
          b.state = 'gone';
          if (this.bosses.every((o) => o.state === 'gone' || o.state === 'dead'))
            for (let i = 0; i < 14; i++) this.spawnItem(i % 5 === 0 ? 'sandik' : 'altin', 1 + this.r() * 14, 12 + this.r() * 3);
        }
        continue;
      }
      if (b.state === 'intro') {
        b.t -= dt;
        if (b.t <= 0) { b.state = 'fight'; }
        if (!b.fly) this.move(b, dt);
        continue;
      }
      const rage = (b.phase2 ? 1.35 : 1) * (b.lonely ? 1.15 : 1);
      b.atk -= dt * rage;
      [this.bossDragon, this.bossToad, this.bossHarpy, this.bossSeal, this.bossHead][b.i].call(this, b, dt, p, rage);
    }
  }

  // Ağızdan yardımcı tükürme
  spit(b, k, n = 1) {
    for (let j = 0; j < n; j++) {
      if (this.minionCount() >= b.d.maxMin) return;
      const m = this.addEnemy(k, clamp(b.x + b.dir * b.w * 0.45, 1, 15), b.y + b.h * 0.55, j * 0.15, true);
      m.dir = b.dir; m.vx = b.dir * (3 + j * 1.5); m.vy = 6; m.ground = false;
    }
  }

  // 1: Diken Ejder (eski 10. kat bossunun karşılığı) — yürür, sıçrayıp yeri sarsar, ağzından yavru tükürür
  bossDragon(b, dt, p, rage) {
    if (b.act === 'jump') {
      b.actT -= dt;
      if (b.jumpTo !== undefined) b.vx = clamp(b.jumpTo - b.x, -6, 6);
      if (b.ground && b.actT <= 0) {
        b.act = ''; b.shake = 0.5; b.jumpTo = undefined;
        this.ev.push({ t: 'quake', b });
        if (p.state === 'play' && p.ground && p.y < 1.1) p.stun = 0.9;
      }
    } else if (b.act === 'spit') {
      b.vx = 0;
      b.actT -= dt;
      if (b.actT <= 0) { this.spit(b, 'j', b.phase2 ? 3 : 2); b.act = ''; }
    } else {
      b.vx = b.dir * b.d.speed * rage;
      if (b.atk <= 0) {
        b.atk = 3.8 + this.r() * 1.8;
        b.dir = sgn(p.x - b.x) || -1;
        if (this.r() < 0.5) {
          b.act = 'jump'; b.vy = 14; b.ground = false; b.actT = 0.3; b.jumpTo = clamp(p.x, 2, 14);
          this.ev.push({ t: 'bossattack', b, a: 'jump' });
        } else {
          b.act = 'spit'; b.actT = 0.6;
          this.ev.push({ t: 'bossattack', b, a: 'spit' });
        }
      }
    }
    const wall = this.move(b, dt);
    if (wall) b.dir = -wall;
  }

  // 2: Topçu Taşbalık (eski 20. kat bossunun karşılığı) — sırtındaki toptan patlak bombalar atar, kocaman sıçrar
  bossToad(b, dt, p, rage) {
    b.vx = 0;
    if (b.atk <= 0) {
      b.atk = 3.2;
      b.dir = sgn(p.x - b.x) || -1;
      if (this.r() < 0.7 || !b.ground) {
        const n = b.phase2 ? 3 : 2;
        for (let j = 0; j < n; j++) {
          const tx = clamp(p.x + (j - (n - 1) / 2) * 2.6 + (this.r() - 0.5), 1, 15);
          this.lob('pbomb', b.x - b.dir * 0.3, b.y + b.h + 0.3, tx, 1 + Math.floor(this.r() * 2) * 3, 1.25 + j * 0.12);
        }
        b.recoil = 0.35;
        this.ev.push({ t: 'bossattack', b, a: 'cannon' });
      } else {
        b.vy = 16; b.ground = false; b.jumpTo = clamp(16 - b.x + (this.r() - 0.5) * 3, 2.5, 13.5);
        this.ev.push({ t: 'bossattack', b, a: 'jump' });
      }
    }
    b.recoil = Math.max(0, (b.recoil || 0) - dt);
    if (!b.ground && b.jumpTo !== undefined) b.vx = clamp((b.jumpTo - b.x) * 1.4, -7, 7);
    const was = b.ground;
    const wall = this.move(b, dt);
    if (!was && b.ground) { b.jumpTo = undefined; b.shake = 0.45; this.ev.push({ t: 'quake', b }); if (p.state === 'play' && p.ground && p.y < 1.1) p.stun = 0.7; }
    if (wall) b.dir = -wall;
  }

  // 3: Fırtına İkizleri (eski 30. kat ikiz kuşlarının karşılığı) — çapraz seker, yumurta bırakır, dalış yapar
  bossHarpy(b, dt, p, rage) {
    const sp = b.d.speed * rage;
    if (b.act === 'dive') {
      b.actT -= dt;
      if (b.actT <= 0 || b.y < 1.2) { b.act = ''; b.vy = Math.abs(b.vy) || sp * 0.6; }
    } else {
      const l = Math.hypot(b.vx, b.vy) || 1;
      b.vx = (b.vx / l) * sp; b.vy = (b.vy / l) * sp * 0.75;
      if (b.atk <= 0) {
        b.atk = 2.6 + this.r() * 1.6;
        if (this.r() < 0.55 && p.state === 'play') {
          const dx = p.x - b.x, dy = p.y + 0.5 - (b.y + 0.5), dl = Math.hypot(dx, dy) || 1;
          b.vx = dx / dl * sp * 2.1; b.vy = dy / dl * sp * 2.1;
          b.act = 'dive'; b.actT = 1.1;
          this.ev.push({ t: 'bossattack', b, a: 'dive' });
        } else {
          this.addEShot('egg', b.x, b.y + 0.2, b.vx * 0.3, 0);
          this.ev.push({ t: 'bossattack', b, a: 'egg' });
        }
      }
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const hw = b.w / 2;
    if (b.x < hw) { b.x = hw; b.vx = Math.abs(b.vx); }
    if (b.x > C.COLS - hw) { b.x = C.COLS - hw; b.vx = -Math.abs(b.vx); }
    if (b.y < 1) { b.y = 1; b.vy = Math.abs(b.vy); }
    if (b.y > C.TOP - b.h) { b.y = C.TOP - b.h; b.vy = -Math.abs(b.vy); }
    b.dir = sgn(b.vx);
  }

  // 4: Hortum İkizleri (eski 40. kat ikizlerinin karşılığı) — sürünür, alev topu tükürür,
  // tavandan mor çamurcuk düşürür (ortak sayaç), canları üçte bir azaldıkça renk değiştirir
  bossSeal(b, dt, p, rage) {
    const spd = b.d.speed * rage * (1 + b.tier * 0.25);
    if (b.act === 'spit') {
      b.vx = 0;
      b.actT -= dt;
      if (b.actT <= 0) {
        b.act = '';
        const fb = this.enemies.filter((e) => e.kind === 'fireball' && e.state !== 'dead').length;
        if (fb < 4) {
          const f = this.addEnemy('f', clamp(b.x + b.dir * b.w * 0.5, 1, 15), b.y + b.h * 0.6, 0, true);
          f.dir = b.dir; f.vx = b.dir * f.d.speed; f.vy = 4;
        }
      }
    } else {
      b.vx = b.dir * spd;
      if (b.atk <= 0) {
        b.atk = 3 + this.r() * 1.5;
        b.dir = sgn(p.x - b.x) || b.dir;
        b.act = 'spit'; b.actT = 0.55;
        this.ev.push({ t: 'bossattack', b, a: 'spit' });
      }
    }
    // İkizler birbirine çarpınca geri döner
    for (const o of this.bosses) if (o !== b && o.state === 'fight' && Math.abs(o.x - b.x) < (o.w + b.w) * 0.45 && sgn(o.x - b.x) === b.dir) b.dir = -b.dir;
    const wall = this.move(b, dt);
    if (wall) b.dir = -wall;
  }

  // 5: Taş Devler (eski 50. kat taş başlarının karşılığı) — duvardaki iki taş baş kabarcık üfler;
  // dikenli tavan yavaşça iner, orta platformun iki ucunda alev yanıp söner
  bossHead(b, dt, p, rage) {
    b.dir = b.x < 8 ? 1 : -1;
    b.vx = 0;
    if (b.act === 'blow') {
      b.actT -= dt;
      if (b.actT <= 0) {
        b.act = '';
        const bubbles = this.eshots.filter((s) => s.kind === 'bubble').length;
        if (bubbles < 6) {
          const r = this.r();
          const carry = r < 0.38 ? 'urchin' : r < 0.68 ? 'j' : r < 0.82 ? ['kirmizi', 'mavi', 'sari'][Math.floor(this.r() * 3)] : r < 0.9 ? 'ispanak' : FOOD_TIERS[Math.floor(this.r() * 4)];
          this.addEShot('bubble', b.x + b.dir * 1.3, b.y + b.h * 0.42, b.dir * (PROJ.bubble.speed + this.r()), 0.4, { carry, t: PROJ.bubble.life + this.r() * 2 });
        }
      }
    } else if (b.atk <= 0) {
      b.atk = 2.6 + this.r() * 1.4;
      b.act = 'blow'; b.actT = 0.7;
      this.ev.push({ t: 'bossattack', b, a: 'blow' });
    }
    // Büyük darbede tavan biraz geri çekilir
    if (b.inv > 0.55 && this.ceil && !b.pushedCeil) { this.ceil.y = Math.min(this.ceil.from, this.ceil.y + this.ceil.back); b.pushedCeil = true; }
    if (b.inv <= 0) b.pushedCeil = false;
  }

  // Bossun durabileceği yüzey noktaları (en az n karo genişlikte)
  surfaceSpots(n) {
    const out = [];
    for (let r = 0; r < C.ROWS - 2; r++) {
      let run = 0;
      for (let c = 0; c <= C.COLS; c++) {
        if (c < C.COLS && this.tile(c, r) && !this.tile(c, r + 1) && !this.tile(c, r + 2)) run++;
        else {
          if (run >= n) out.push({ x: c - run / 2, y: r + 1, n: run });
          run = 0;
        }
      }
    }
    return out;
  }
}
