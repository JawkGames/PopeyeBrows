// Oyun mantığı (Three.js'siz). Görünüm ve ses bu dosyanın olaylarını (ev) okur.
import { C, SCORE, ENEMY, PROJ, BOSS, ITEMS, FOOD_TIERS, LETTERS, DROP, LEVEL_COUNT } from './config.js';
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
    this.boss = null;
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
    if (lv.boss >= 0) this.addBoss(lv.boss);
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
      combo: 0, bounces: 0, rollT: 0, rider: null, spin: 0, deadT: 0, phase: 0, tile: 1,
    };
    if (e.kind === 'flyer' || e.kind === 'floater' || e.kind === 'jelly' || e.kind === 'ghost' || e.kind === 'lantern' || e.kind === 'hurry') {
      e.fly = true;
      e.baseY = clamp(y, 2, 12.5);
      e.vx = e.dir * d.speed;
      if (e.kind === 'floater') e.vy = (this.r() < 0.5 ? -1 : 1) * d.speed * 0.7;
    }
    this.enemies.push(e);
    if (minion) this.ev.push({ t: 'minion', e });
    return e;
  }

  addBoss(i) {
    const d = BOSS[i];
    const b = {
      id: ID++, i, d, x: 12, y: 1, vx: 0, vy: 0, w: d.w, h: d.h, dir: -1, hp: d.hp, maxHp: d.hp,
      state: 'intro', t: 2.2, inv: 0, atk: 3, minT: 4, ground: true, phase2: false, act: '', actT: 0, fade: 1, shake: 0,
    };
    if (i === 2) b.x = 9.5;
    if (i === 4) { b.fly = true; b.y = 7.2; b.x = 8; }
    this.boss = b;
    this.ev.push({ t: 'boss', b });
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
    if (this.boss) this.updateBoss(dt);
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
    e.killedAll = this.enemies.filter((o) => o.state !== 'dead' && o.kind !== 'hurry').length;
    this.addScore(SCORE.KICK);
    this.ev.push({ t: 'kick', e });
  }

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
      if (e.state === 'ball') continue;
      if (e.kind === 'ghost' && e.phase > 0) continue;
      const box = e.kind === 'jelly' && e.pulse > 0 ? { x: e.x, y: e.y - 0.4, w: e.w + 1.2, h: e.h + 0.8 } : e;
      if (!overlap(p, box)) continue;
      if (p.spinach > 0 && e.kind !== 'hurry') {
        this.killEnemy(e, sgn(e.x - p.x), 0, SCORE.SPINACH_KILL, 'spinach');
        continue;
      }
      if (!safe) return this.killPlayer();
    }
    if (this.boss && this.boss.state !== 'dead' && this.boss.fade > 0.5) {
      const b = this.boss;
      if (overlap(p, { x: b.x, y: b.y, w: b.w * 0.8, h: b.h * 0.9 }) && !safe && p.spinach <= 0) return this.killPlayer();
    }
    if (!safe && p.spinach <= 0) {
      for (const s of this.eshots) {
        if (Math.abs(s.x - p.x) < s.r + p.w / 2 && s.y > p.y - s.r && s.y < p.y + p.h + s.r) return this.killPlayer();
      }
      for (const h of this.hazards) {
        if (h.warn <= 0 && h.on > 0 && overlap(p, h)) return this.killPlayer();
      }
    }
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
          if (e.state === 'dead' || e.state === 'roll' || e.kind === 'hurry' || e.delay > 0) continue;
          const r = e.state === 'ball' ? C.BALL_R : 0;
          const hw = Math.max(e.w / 2, r), h = Math.max(e.h, r * 2);
          if (Math.abs(s.x - e.x) < hw + s.r && s.y > e.y - s.r && s.y < e.y + h + s.r) {
            if (e.state === 'ball') this.kick(e, sgn(s.vx));
            else if (!(e.kind === 'ghost' && e.phase > 0)) this.foamHit(e, s.pow);
            gone = true;
            break;
          }
        }
      }
      const b = this.boss;
      if (!gone && b && b.state !== 'dead' && b.fade > 0.5 && b.state !== 'intro') {
        if (Math.abs(s.x - b.x) < b.w / 2 + s.r && s.y > b.y && s.y < b.y + b.h) {
          this.hurtBoss(C.SHOT_DMG * s.pow * 0.5, false);
          gone = true;
        }
      }
      if (gone) {
        this.shots.splice(i, 1);
        this.ev.push({ t: 'pop', x: s.x, y: s.y, big: s.big });
      }
    }
  }

  foamHit(e, pow) {
    e.foam = Math.min(e.d.foam, e.foam + pow);
    e.foamT = 0;
    this.addScore(SCORE.FOAM);
    if (e.foam >= e.d.foam) {
      e.state = 'ball';
      e.ballT = C.BALL_LIFE;
      e.vx = 0;
      e.fly = false;
      e.act = '';
      this.ev.push({ t: 'ball', e });
    } else this.ev.push({ t: 'foam', e });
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
      // Köpük çözülmesi
      e.foamT += dt;
      if (e.foam > 0 && e.foamT > C.FOAM_HOLD) {
        e.foam = Math.max(0, e.foam - C.FOAM_DECAY * dt);
      }
      const ratio = e.foam / e.d.foam;
      const fac = (1 - ratio) * (e.angry ? C.ANGRY : 1);
      const stuck = ratio >= C.STUCK_AT;
      if (e.fly) this.flyAI(e, dt, fac, stuck, p);
      else this.walkAI(e, dt, fac, stuck, p);
    }
  }

  walkAI(e, dt, fac, stuck, p) {
    const d = e.d;
    e.think -= dt;
    e.cd -= dt;
    if (e.actT > 0) e.actT -= dt;
    let speed = d.speed * fac;
    if (stuck) speed = 0;
    // Hücum (köpekbalığı, penguen, mors)
    if (e.act === 'charge') {
      speed = d.charge * fac;
      if (e.actT <= 0 || stuck) { e.act = 'rest'; e.actT = 0.8; }
    } else if (e.act === 'rest' || e.act === 'aim') {
      speed = 0;
      if (e.actT <= 0) {
        if (e.act === 'aim' && !stuck) this.enemyShoot(e, p);
        e.act = ''; e.cd = d.cd ? d.cd[0] + this.r() * (d.cd[1] - d.cd[0]) : 2.5;
      }
    }
    const pAlive = p.state === 'play';
    const sameRow = pAlive && Math.abs(p.y - e.y) < 1.1;
    const ahead = sgn(p.x - e.x) === e.dir;
    if (e.ground && !stuck && e.act === '' && pAlive) {
      if (e.kind === 'charger' && e.cd <= 0 && sameRow && ahead && Math.abs(p.x - e.x) < 8) {
        e.act = 'charge'; e.actT = 1.3; e.cd = 3 + this.r() * 2;
        this.ev.push({ t: 'charge', e });
      } else if ((e.kind === 'shooter' && e.cd <= 0 && sameRow && ahead && Math.abs(p.x - e.x) < 9) ||
        (e.kind === 'lobber' && e.cd <= 0 && Math.abs(p.x - e.x) < 9 && Math.abs(p.y - e.y) < 6)) {
        if (e.kind === 'lobber') e.dir = sgn(p.x - e.x);
        e.act = 'aim'; e.actT = 0.45;
        this.ev.push({ t: 'aim', e });
      }
    }
    if (e.ground && e.think <= 0 && !stuck && e.act === '') {
      e.think = 1.0 + this.r() * 2.2;
      const rr = this.r();
      if (rr < d.jump && this.platformAbove(e)) {
        e.vy = C.EJUMP; e.ground = false;
        e.vx = e.dir * speed * 0.4;
        this.ev.push({ t: 'ejump', e });
      } else if (rr < d.jump + 0.35 && pAlive) e.dir = sgn(p.x - e.x);
      else if (rr > 0.9) e.dir = -e.dir;
    }
    if (e.ground) {
      // Kenarda: dönmek ya da düşmek
      const ahead2 = e.x + e.dir * (e.w / 2 + 0.08);
      if (e.y > 1.05 && !this.groundAt(ahead2, e.y, 0.05) && e.act !== 'charge') {
        if (e.edgeDecided !== Math.round(e.x * 4)) {
          e.edgeDecided = Math.round(e.x * 4);
          e.edgeDrop = this.r() < d.drop;
        }
        if (!e.edgeDrop) e.dir = -e.dir;
      } else if (e.act === 'charge' && !d.slide && e.y > 1.05 && !this.groundAt(ahead2, e.y, 0.05)) {
        e.act = 'rest'; e.actT = 0.6;
      }
      const target = e.dir * speed;
      const acc = e.tile === 2 ? 10 : 40;
      e.vx += clamp(target - e.vx, -acc * dt, acc * dt);
    }
    const wall = this.move(e, dt);
    if (wall) { e.dir = -wall; if (e.act === 'charge') { e.act = 'rest'; e.actT = 0.6; this.ev.push({ t: 'bump', e }); } }
  }

  platformAbove(e) {
    const r = Math.round(e.y) - 1;
    for (let up = 2; up <= 3; up++)
      for (let dc = -1; dc <= 1; dc++) if (this.tile(Math.floor(e.x) + dc, r + up)) return true;
    return false;
  }

  flyAI(e, dt, fac, stuck, p) {
    const d = e.d;
    e.ph += dt;
    e.cd -= dt;
    const pAlive = p.state === 'play';
    if (stuck) { e.vx *= 0.9; e.vy *= 0.9; e.x += e.vx * dt; e.y += e.vy * dt; return; }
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
    const hw = e.w / 2;
    if (e.x < hw) { e.x = hw; e.vx = Math.abs(e.vx); e.dir = 1; }
    if (e.x > C.COLS - hw) { e.x = C.COLS - hw; e.vx = -Math.abs(e.vx); e.dir = -1; }
    if (e.y < 1) { e.y = 1; e.vy = Math.abs(e.vy); }
    if (e.y > C.TOP - e.h) e.y = C.TOP - e.h;
    if (e.kind === 'floater' || e.kind === 'flyer' || e.kind === 'jelly' || e.kind === 'lantern') e.dir = sgn(e.vx);
  }

  enemyShoot(e, p) {
    const kind = e.d.proj;
    const P = PROJ[kind];
    const sx = e.x + e.dir * 0.4, sy = e.y + e.h * 0.62;
    if (P.g > 0) this.lob(kind, sx, sy, p.x + (this.r() - 0.5), p.y + 0.6, 0.95 + this.r() * 0.25);
    else {
      const dx = p.x - sx, dy = p.y + 0.7 - sy, l = Math.hypot(dx, dy) || 1;
      if (kind === 'ink') this.addEShot(kind, sx, sy, e.dir * P.speed, 0);
      else this.addEShot(kind, sx, sy, (dx / l) * P.speed, (dy / l) * P.speed);
    }
    this.ev.push({ t: 'eshoot', e, kind });
  }

  lob(kind, x, y, tx, ty, T) {
    const g = PROJ[kind].g;
    const vx = (tx - x) / T;
    const vy = (ty - y + 0.5 * g * T * T) / T;
    return this.addEShot(kind, x, y, vx, vy);
  }

  addEShot(kind, x, y, vx, vy) {
    const P = PROJ[kind];
    const s = { id: ID++, kind, x, y, vx, vy, r: P.r, t: P.life, g: P.g, spin: 0 };
    this.eshots.push(s);
    return s;
  }

  updateBall(e, dt) {
    e.ballT -= dt;
    e.pushed = (e.pushed || 0) - dt;
    if (e.pushed <= 0) e.vx *= 0.8;
    e.spin += e.vx * dt / C.BALL_R;
    const w0 = e.w;
    e.w = C.BALL_R * 2;
    this.move(e, dt);
    e.w = w0;
    if (e.ballT <= 0) {
      // Köpükten kurtulma: daha hızlı ve kızgın
      e.state = 'walk'; e.foam = 0; e.foamT = 9; e.angry = true;
      e.vy = 9; e.ground = false;
      if (['flyer', 'floater', 'jelly', 'ghost', 'lantern'].includes(e.kind)) { e.fly = true; e.baseY = clamp(e.y + 1.5, 2, 12); e.vy = 2; }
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
      if (o.kind === 'hurry') continue;
      if (!overlap(box, o.state === 'ball' ? { x: o.x, y: o.y, w: C.BALL_R * 2, h: C.BALL_R * 2 } : o)) continue;
      if (o.state === 'ball') { this.kick(o, sgn(e.vx)); o.combo = e.combo; continue; }
      if (o.kind === 'ghost' && o.phase > 0) continue;
      this.comboKill(e, o);
    }
    const b = this.boss;
    if (b && b.state !== 'dead' && b.inv <= 0 && b.fade > 0.5 && b.state !== 'intro' && overlap(box, { x: b.x, y: b.y, w: b.w, h: b.h })) {
      this.hurtBoss(C.ROLL_DMG, true);
      this.shatter(e);
      return;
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
    const alive = this.enemies.filter((o) => o.state !== 'dead' && o.kind !== 'hurry');
    if (!alive.length && e.combo >= 2 && e.combo >= (e.killedAll || 99) && !this.boss) {
      for (let i = 0; i < 12; i++) this.spawnItem('altin', 1 + this.r() * 14, 13.5 + this.r() * 2);
      this.ev.push({ t: 'bonus' });
    }
  }

  killEnemy(e, dir, combo, points, how) {
    e.state = 'dead';
    e.deadT = 0;
    e.vx = dir * (3 + this.r() * 2);
    e.vy = 8 + this.r() * 3;
    e.foam = 0;
    this.addScore(points, e.x, e.y + 1);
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
    } else if (d.tur === 'letter') {
      this.letters[it.letter] = 1;
      if (this.letters.every(Boolean)) {
        this.letters = [0, 0, 0, 0, 0, 0];
        this.lives++;
        this.addScore(SCORE.LETTERS, p.x, p.y + 2);
        this.ev.push({ t: 'letters' });
        this.ev.push({ t: 'extralife' });
      }
    }
    this.ev.push({ t: 'pickup', it });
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
      s.vy -= s.g * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.spin += dt * 10;
      let gone = s.t <= 0 || s.x < -0.5 || s.x > C.COLS + 0.5 || s.y < 0.2;
      if (!gone && s.g > 0 && s.vy < 0) {
        const r = Math.floor(s.y - 0.05) - 0;
        const top = r + 1;
        if (s.y - top < 0.12 && s.y - top > -0.3 && this.tile(Math.floor(s.x), r)) gone = true;
      }
      if (s.kind === 'ink' && (s.x < 0.2 || s.x > C.COLS - 0.2)) gone = true;
      if (gone) {
        this.eshots.splice(i, 1);
        const blast = P.blast;
        if (blast) {
          this.hazards.push({ x: s.x, y: s.y - blast * 0.4, w: blast * 2, h: blast * 1.4, warn: 0, on: 0.22 });
          this.ev.push({ t: 'explode', x: s.x, y: s.y, r: blast });
        } else this.ev.push({ t: 'splat', x: s.x, y: s.y, kind: s.kind });
      }
    }
  }

  updateHazards(dt) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.warn > 0) {
        h.warn -= dt;
        if (h.warn <= 0) this.ev.push({ t: 'hazardOn', h });
      } else {
        h.on -= dt;
        if (h.on <= 0) this.hazards.splice(i, 1);
      }
    }
  }

  // ───────── Acele hayaleti ─────────
  updateHurry(e, dt) {
    const p = this.p;
    if (p.state === 'play') {
      const dx = p.x - e.x, dy = p.y + 0.5 - e.y, l = Math.hypot(dx, dy) || 1;
      const sp = C.GHOST_SPEED * (1 + Math.min(1, (this.time - this.hurryAt) / 40));
      e.vx += (dx / l * sp - e.vx) * dt * 2;
      e.vy += (dy / l * sp - e.vy) * dt * 2;
    } else { e.vx *= 0.95; e.vy *= 0.95; }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.dir = sgn(e.vx);
  }

  // ───────── İlerleme ─────────
  checkProgress() {
    const alive = this.enemies.filter((e) => e.state !== 'dead' && e.kind !== 'hurry');
    if (!this.boss) {
      if (!alive.length) return this.levelClear();
      const fresh = alive.filter((e) => e.state !== 'ball' && e.state !== 'roll');
      if (alive.length === 1 && fresh.length === 1 && !fresh[0].angry) { fresh[0].angry = true; this.ev.push({ t: 'angry', e: fresh[0] }); }
      if (!this.hurryWarned && this.time > this.hurryAt - C.HURRY_WARN) { this.hurryWarned = true; this.ev.push({ t: 'hurry' }); }
      if (!this.ghost && this.time > this.hurryAt) {
        this.ghost = this.addEnemy('X', this.p.x < 8 ? 15 : 1, 13, 0);
        this.ev.push({ t: 'ghost', e: this.ghost });
      }
    } else if (this.boss.state === 'gone') this.levelClear();
  }

  levelClear() {
    if (this.state !== 'play') return;
    this.state = 'clear';
    this.clearT = C.CLEAR_TIME;
    if (this.ghost) { this.ghost.state = 'dead'; this.ghost.deadT = 0.6; this.ghost.vx = 0; this.ghost.vy = 4; }
    this.eshots.length = 0;
    this.hazards.length = 0;
    this.ev.push({ t: 'clear', i: this.index });
  }

  continueGame() {
    if (this.state !== 'over') return;
    this.lives = C.LIVES - 1;
    this.letters = [0, 0, 0, 0, 0, 0];
    this.p = Object.assign(this.makePlayer(), { inv: C.RESPAWN_INV });
    this.state = this.boss?.state === 'gone' ? 'clear' : 'play';
    this.ev.push({ t: 'respawn' });
  }

  // ───────── Bosslar ─────────
  hurtBoss(n, big) {
    const b = this.boss;
    if (b.inv > 0 && big) return;
    b.hp -= n;
    if (big) b.inv = 0.6;
    this.ev.push({ t: 'bosshit', b, big });
    if (b.hp <= b.maxHp / 2 && !b.phase2) { b.phase2 = true; this.ev.push({ t: 'bossRage', b }); }
    if (b.hp <= 0) {
      b.state = 'dead';
      b.t = 2.6;
      b.vx = 0;
      this.addScore(SCORE.BOSS, b.x, b.y + b.h);
      for (const e of this.enemies) if (e.state !== 'dead') this.killEnemy(e, sgn(e.x - b.x), 1, 500, 'boss');
      this.eshots.length = 0;
      this.hazards.length = 0;
      this.ev.push({ t: 'bossdie', b });
    }
  }

  updateBoss(dt) {
    const b = this.boss, p = this.p, d = b.d;
    b.inv = Math.max(0, b.inv - dt);
    b.shake = Math.max(0, b.shake - dt);
    if (b.state === 'gone') return;
    if (b.state === 'dead') {
      b.t -= dt;
      if (b.t <= 0) {
        b.state = 'gone';
        for (let i = 0; i < 14; i++) this.spawnItem(i % 5 === 0 ? 'sandik' : 'altin', 1 + this.r() * 14, 12 + this.r() * 3);
      }
      return;
    }
    if (b.state === 'intro') {
      b.t -= dt;
      if (b.t <= 0) { b.state = 'idle'; b.t = 1; }
      if (!b.fly) this.move(b, dt);
      return;
    }
    const rage = b.phase2 ? 1.35 : 1;
    b.atk -= dt * rage;
    b.minT -= dt;
    // Yardımcı çağırma
    const minions = this.enemies.filter((e) => e.minion && e.state !== 'dead').length;
    if (b.minT <= 0) {
      b.minT = d.cdMin / rage;
      if (minions < d.maxMin) {
        const k = d.minion[Math.floor(this.r() * d.minion.length)];
        const fly = ['p', 'h'].includes(k);
        this.addEnemy(k, 1.5 + this.r() * 13, fly ? 11.5 : 13.2, 0, true);
        if (this.r() < 0.5 && minions + 1 < d.maxMin) this.addEnemy(k, 1.5 + this.r() * 13, fly ? 11 : 13.2, 0.4, true);
        this.ev.push({ t: 'summon', b });
      }
    }
    const fn = [this.bossCrab, this.bossPirate, this.bossKraken, this.bossWalrus, this.bossGhost][b.i];
    fn.call(this, b, dt, p, rage);
  }

  // 1: Kral Kıskaç — zeminde gezer, sıçrayıp yeri sarsar, kıskaçla atılır
  bossCrab(b, dt, p, rage) {
    if (b.act === 'jump') {
      if (b.ground && b.actT <= 0) {
        b.act = ''; b.shake = 0.5;
        this.ev.push({ t: 'quake', b });
        if (p.state === 'play' && p.ground && p.y < 1.1) p.stun = 0.9;
      }
      b.actT -= dt;
    } else if (b.act === 'lunge') {
      b.actT -= dt;
      b.vx = b.dir * 7.5;
      if (b.actT <= 0) { b.act = ''; }
    } else {
      b.vx = b.dir * b.d.speed * rage;
      if (b.atk <= 0) {
        b.atk = 4 + this.r() * 2;
        if (this.r() < 0.5) {
          b.act = 'jump'; b.vy = 14; b.ground = false; b.actT = 0.3;
          this.ev.push({ t: 'bossattack', b, a: 'jump' });
        } else {
          b.dir = sgn(p.x - b.x);
          b.act = 'lunge'; b.actT = 0.7;
          this.ev.push({ t: 'bossattack', b, a: 'lunge' });
        }
      }
    }
    const wall = this.move(b, dt);
    if (wall) b.dir = -wall;
  }

  // 2: Kaptan Demirkanca — top ateşi, öfkede sıçrar
  bossPirate(b, dt, p, rage) {
    b.vx = 0;
    if (b.act === 'walk') {
      b.vx = b.dir * b.d.speed * rage;
      b.actT -= dt;
      if (b.actT <= 0) b.act = '';
    }
    if (b.atk <= 0) {
      b.atk = 3.4;
      const r = this.r();
      if (r < 0.65 || !b.ground) {
        b.dir = sgn(p.x - b.x) || -1;
        const n = b.phase2 ? 5 : 3;
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * 1.8;
          this.lob('cannon', b.x + b.dir * 1.0, b.y + b.h * 0.75, p.x + off, p.y + 0.3, 1.05 + i * 0.08);
        }
        this.ev.push({ t: 'bossattack', b, a: 'cannon' });
      } else if (b.phase2) {
        b.vy = 15; b.vx = 0; b.ground = false;
        b.jumpTo = p.x;
        this.ev.push({ t: 'bossattack', b, a: 'jump' });
      } else {
        b.act = 'walk'; b.actT = 1.2; b.dir = sgn(p.x - b.x) || 1;
      }
    }
    if (!b.ground && b.jumpTo !== undefined) b.vx = clamp(b.jumpTo - b.x, -5, 5);
    const was = b.ground;
    const wall = this.move(b, dt);
    if (!was && b.ground) { b.jumpTo = undefined; b.shake = 0.35; this.ev.push({ t: 'quake', b }); }
    if (wall) b.dir = -wall;
  }

  // 3: Kraken — kollarla sütun ezer, mürekkep yağdırır
  bossKraken(b, dt, p, rage) {
    b.ph = (b.ph || 0) + dt;
    b.vx = Math.sin(b.ph * 0.4) * b.d.speed * rage;
    if (b.atk <= 0) {
      b.atk = 3.6;
      if (this.r() < 0.6) {
        const n = b.phase2 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const x = clamp(p.x + (i ? (this.r() < 0.5 ? -3 : 3) : 0), 1, 15);
          this.hazards.push({ x, y: 0, w: 1.5, h: C.TOP, warn: 1.0, on: 0.55, kind: 'tentacle' });
        }
        this.ev.push({ t: 'bossattack', b, a: 'tentacle' });
      } else {
        const n = b.phase2 ? 6 : 4;
        for (let i = 0; i < n; i++) this.lob('ink2', b.x, b.y + b.h * 0.8, 1 + this.r() * 14, 1 + Math.floor(this.r() * 3) * 3, 1.2 + this.r() * 0.4);
        this.ev.push({ t: 'bossattack', b, a: 'ink' });
      }
    }
    b.x = clamp(b.x + b.vx * dt, 3, 13);
  }

  // 4: Mors Amiral — buz üstünde karınla kayar, sıçrayınca buz sarkıtları düşer
  bossWalrus(b, dt, p, rage) {
    if (b.act === 'slide') {
      b.vx = b.dir * 9 * rage;
      b.actT -= dt;
      if (b.actT <= 0) b.act = '';
    } else if (b.act === 'tele') {
      b.vx = 0;
      b.actT -= dt;
      if (b.actT <= 0) { b.act = 'slide'; b.actT = 2.2; this.ev.push({ t: 'bossattack', b, a: 'slide' }); }
    } else {
      b.vx = b.dir * b.d.speed;
      if (b.atk <= 0) {
        b.atk = 4.2;
        if (this.r() < 0.55) { b.act = 'tele'; b.actT = 0.6; b.dir = sgn(p.x - b.x) || 1; this.ev.push({ t: 'bossattack', b, a: 'tele' }); }
        else {
          b.vy = 13; b.ground = false; b.icicles = true;
          this.ev.push({ t: 'bossattack', b, a: 'jump' });
        }
      }
    }
    const was = b.ground;
    const wall = this.move(b, dt);
    if (wall) { b.dir = -wall; if (b.act === 'slide') { b.act = ''; b.shake = 0.4; this.ev.push({ t: 'quake', b }); } }
    if (!was && b.ground && b.icicles) {
      b.icicles = false; b.shake = 0.5;
      this.ev.push({ t: 'quake', b });
      const n = b.phase2 ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const x = i === 0 ? p.x : 1 + this.r() * 14;
        this.hazards.push({ x, y: C.TOP, w: 0.6, h: 0.2, warn: 0.7 + i * 0.12, on: 0, kind: 'icicleMark', drop: true });
      }
    }
    // İşaretli yerlerden sarkıt düşür
    for (const h of this.hazards) if (h.drop && h.warn <= 0 && !h.done) { h.done = true; this.addEShot('icicle', h.x, C.TOP - 0.3, 0, -2); }
  }

  // 5: Hayalet Kaptan — platformlar arası ışınlanır, kafatası yaylımı
  bossGhost(b, dt, p, rage) {
    b.ph = (b.ph || 0) + dt;
    if (b.act === 'out') {
      b.fade = Math.max(0, b.fade - dt * 2.5);
      if (b.fade <= 0) {
        const spots = this.bossSpots || (this.bossSpots = this.surfaceSpots(3));
        let s = spots[Math.floor(this.r() * spots.length)];
        if (Math.abs(s.x - p.x) < 2.5) s = spots[Math.floor(this.r() * spots.length)];
        b.x = s.x; b.y = s.y + 0.1; b.act = 'in';
      }
    } else if (b.act === 'in') {
      b.fade = Math.min(1, b.fade + dt * 2.5);
      if (b.fade >= 1) b.act = '';
    } else {
      b.y += Math.sin(b.ph * 2) * 0.004;
      b.dir = sgn(p.x - b.x) || 1;
      if (b.atk <= 0) {
        b.atk = 3.2;
        if (this.r() < 0.4) { b.act = 'out'; this.ev.push({ t: 'bossattack', b, a: 'teleport' }); }
        else {
          const n = b.phase2 ? 7 : 5;
          for (let i = 0; i < n; i++) {
            const a = (i - (n - 1) / 2) * 0.32 + (b.dir > 0 ? 0 : Math.PI);
            this.addEShot('skull', b.x + b.dir * 0.8, b.y + b.h * 0.7, Math.cos(a) * 3.2, Math.sin(a) * 3.2);
          }
          this.ev.push({ t: 'bossattack', b, a: 'skulls' });
        }
      }
    }
  }

  // Bossun durabileceği yüzey noktaları (en az n karo genişlikte)
  surfaceSpots(n) {
    const out = [];
    for (let r = 0; r < C.ROWS - 2; r++) {
      let run = 0;
      for (let c = 0; c <= C.COLS; c++) {
        if (c < C.COLS && this.tile(c, r) && !this.tile(c, r + 1) && !this.tile(c, r + 2)) run++;
        else {
          if (run >= n) out.push({ x: c - run / 2, y: r + 1 });
          run = 0;
        }
      }
    }
    return out;
  }
}
