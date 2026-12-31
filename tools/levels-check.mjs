// Bölüm denetimi: her platform karosuna zeminden ulaşılabiliyor mu, düşman sayıları.
import { LEVELS, buildLevel } from '../www/js/levels.js';
import { C, ENEMY } from '../www/js/config.js';
let bad = 0;
const REACH = { 0: 3, 1: 3, 2: 3, 3: 2 };
for (let i = 0; i < LEVELS.length; i++) {
  const lv = buildLevel(i), t = (c, r) => c >= 0 && c < C.COLS && r >= 0 && r < C.ROWS && lv.tiles[r * C.COLS + c] > 0;
  const seen = new Set(), q = [];
  const push = (c, r) => { const k = r * 100 + c; if (!seen.has(k) && t(c, r)) { seen.add(k); q.push([c, r]); } };
  for (let c = 0; c < C.COLS; c++) push(c, 0);
  while (q.length) {
    const [c, r] = q.shift();
    push(c - 1, r); push(c + 1, r);
    for (let r2 = 0; r2 < C.ROWS; r2++) for (let c2 = 0; c2 < C.COLS; c2++) {
      if (!t(c2, r2)) continue;
      const d = r2 - r;
      if (d > 0 && d <= 3 && Math.abs(c2 - c) <= REACH[d]) push(c2, r2);
      if (d < 0 && Math.abs(c2 - c) <= 2 - d) push(c2, r2);
    }
  }
  const unreach = [];
  for (let r = 1; r < C.ROWS; r++) for (let c = 0; c < C.COLS; c++) if (t(c, r) && !seen.has(r * 100 + c)) unreach.push(c + ',' + r);
  // Üst üste bitişik platform (r ve r+1) yasak: karakter sıkışır
  const stack = [];
  for (let r = 1; r < C.ROWS - 1; r++) for (let c = 0; c < C.COLS; c++) if (t(c, r) && t(c, r + 1)) stack.push(c + ',' + r);
  const counts = {};
  lv.spawns.forEach(s => counts[s.k] = (counts[s.k] || 0) + 1);
  const n = lv.spawns.length;
  const flag = unreach.length || stack.length || (lv.boss < 0 && (n < 4 || n > 10));
  if (flag) bad++;
  console.log(String(i + 1).padStart(2), lv.theme.padEnd(8), lv.boss >= 0 ? 'BOSS' : n + ' düşman', JSON.stringify(counts), unreach.length ? 'ULAŞILAMAZ:' + unreach.join(' ') : '', stack.length ? 'BİTİŞİK:' + stack.join(' ') : '');
}
console.log(bad ? 'SORUN: ' + bad : 'Tüm bölümler geçerli');
process.exit(bad ? 1 : 0);
