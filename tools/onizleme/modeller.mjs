import fs from 'fs';
import {renderObjects} from './raster.mjs';
import {enemyTemplate, ENEMY_KEYS} from '../../www/js/enemies3d.js';
import {bossTemplate} from '../../www/js/bosses3d.js';
const which=process.argv[2]||'e'; const ry=Number(process.argv[3]||0.55);
const objs= which==='e'? ENEMY_KEYS.map(k=>enemyTemplate(k).root) : [0,1,2,3,4].map(i=>bossTemplate(i).root);
const cols=which==='e'?4:3, cell=which==='e'?220:300; const W=cols*cell,H=Math.ceil(objs.length/cols)*cell;
const img=renderObjects(objs,W,H,{cols,cell,roty:ry});
fs.writeFileSync('modeller.raw',img); fs.writeFileSync('modeller.json',JSON.stringify({W,H}));
