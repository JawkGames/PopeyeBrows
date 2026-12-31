// Mantık testi: ölümsüz bir bot her bölümü oynar; hatasız bitiyor mu, ne kadar sürüyor.
import { Game } from '../www/js/sim.js';
import { LEVEL_COUNT } from '../www/js/config.js';
const only = process.argv[2] ? [Number(process.argv[2]) - 1] : [...Array(LEVEL_COUNT).keys()];
let fail = 0;
for (const li of only) {
  const g = new Game({ seed: 7 });
  g.startLevel(li);
  const dt = 1 / 120;
  let t = 0, prevJump = 0, stats = { kick: 0, ball: 0, kill: 0, bonus: 0, bosshit: 0, hurry: 0, ride: 0, hatch: 0, explode: 0, teleport: 0, wisp: 0, whirl: 0, lava: 0, perch: 0, bubblePop: 0 };
  let wander = 1, wt = 0;
  while (t < 240 && g.state === 'play' || (g.state === 'clear')) {
    const p = g.p;
    p.inv = 99; // ölümsüz bot
    if (p.state === 'dead') { p.state = 'play'; }
    // hedef: en yakın normal düşman ya da top
    const targets = g.enemies.filter(e => e.state !== 'dead' && !['hurry', 'wisp', 'bonus', 'fireball'].includes(e.kind) && e.delay <= 0);
    let tg = null, best = 1e9;
    const boss = g.bosses.find(b => b.state === 'fight') || null;
    for (const e of targets) { const d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y) * 3; if (d < best) { best = d; tg = e; } }
    if (boss) {
      const balls = targets.filter(e => e.state === 'ball');
      if (balls.length) tg = balls[0];
      else if (!targets.length) tg = boss;
    }
    const inp = { left: 0, right: 0, jump: 0, jumpPressed: 0, fire: 0, firePressed: 0 };
    wt -= dt; if (wt <= 0) { wander = -wander; wt = 2 + Math.random() * 3; }
    if (tg) {
      const dy = tg.y - p.y, dx = tg.x - p.x;
      if (Math.abs(dy) < 1.2) {
        if (tg.state === 'ball') {
          // topun arkasına geç ve tekmele (topun boss/düşman tarafına)
          const want = boss ? Math.sign(boss.x - tg.x) || 1 : (Math.abs(dx) > 1.6 ? Math.sign(dx) : Math.sign(dx));
          const side = tg.x - want * 1.4;
          if (Math.abs(p.x - side) > 0.3) { if (p.x < side) inp.right = 1; else inp.left = 1; }
          else { p.dir = want; inp.fire = 1; }
        } else {
          if (Math.abs(dx) > 2.5) { if (dx > 0) inp.right = 1; else inp.left = 1; }
          else if (Math.abs(dx) < 1.2) { if (dx > 0) inp.left = 1; else inp.right = 1; }
          p.dir = Math.sign(dx) || 1;
          inp.fire = 1;
        }
      } else if (dy > 1.2) {
        if (wander > 0) inp.right = 1; else inp.left = 1;
        if (p.ground && Math.random() < 0.05) { inp.jumpPressed = 1; }
        inp.jump = 1;
      } else {
        if (wander > 0) inp.right = 1; else inp.left = 1;
      }
    }
    g.step(dt, inp);
    for (const e of g.ev) { if (stats[e.t] !== undefined) stats[e.t]++; if (e.t === 'levelEnd') { t = 1e9; } }
    g.ev.length = 0;
    t += dt;
  }
  const ok = t >= 1e8;
  if (!ok) fail++;
  console.log(String(li + 1).padStart(2), ok ? 'BİTTİ' : 'BİTMEDİ(' + g.enemies.filter(e => e.state !== 'dead').length + ' kaldı' + (g.bosses.length ? ', boss ' + g.bosses.map(b => Math.round(b.hp)).join('/') : '') + ')', JSON.stringify(stats));
}
console.log(fail ? fail + ' bölüm botla bitmedi (bot basit; sorun olmayabilir)' : 'Bot tüm bölümleri bitirdi');
