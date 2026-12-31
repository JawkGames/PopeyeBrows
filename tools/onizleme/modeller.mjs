// Model önizleme sayfası (PNG): node tools/onizleme/modeller.mjs e [t,y,a] [roty] → /tmp/modeller.png
import fs from 'fs';
import { execFileSync } from 'child_process';
import { renderObjects } from './raster.mjs';
import { enemyTemplate, ENEMY_KEYS } from '../../www/js/enemies3d.js';
const which = process.argv[2] || 'e', list = process.argv[3] && process.argv[3] !== '-' ? process.argv[3].split(',') : null, ry = Number(process.argv[4] || 0.55);
const { bossTemplate, BOSS_VIEWS } = which === 'e' ? {} : await import('../../www/js/bosses3d.js');
const objs = which === 'e' ? (list || ENEMY_KEYS).map((k) => enemyTemplate(k).root) : (list ? list.map((s) => s.split(':').map(Number)) : BOSS_VIEWS).map(([i, v, t]) => bossTemplate(i, v, t).root);
const cols = Math.min(objs.length, which === 'e' ? 5 : 4), cell = which === 'e' ? 240 : 320;
const W = cols * cell, H = Math.ceil(objs.length / cols) * cell;
const img = renderObjects(objs, W, H, { cols, cell, roty: ry });
fs.writeFileSync('/tmp/modeller.raw', img);
execFileSync('python3', ['-c', `from PIL import Image;Image.frombytes('RGB',(${W},${H}),open('/tmp/modeller.raw','rb').read()).save('/tmp/modeller.png')`]);
console.log('/tmp/modeller.png', W, H);
