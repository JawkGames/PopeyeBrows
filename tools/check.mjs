// Tüm denetimler: sözdizimi, diller, bölümler, oyun mantığı (bot), görünüm (WebGL'siz)
import { execSync } from 'child_process';
import { readdirSync } from 'fs';
const run = (c) => execSync(c, { stdio: 'inherit', cwd: new URL('..', import.meta.url).pathname });
const files = [];
const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) { const p = d + '/' + f.name; if (f.isDirectory()) walk(p); else if (p.endsWith('.js') || p.endsWith('.mjs')) files.push(p); } };
walk('www/js'); walk('tools');
for (const f of files) run('node --check ' + f);
const { checkLangs } = await import('../www/js/lang.js');
const bad = checkLangs();
if (bad.length) { console.error('Dil eksik:', bad); process.exit(1); }
run('node tools/levels-check.mjs');
console.log('Sözdizimi ve diller tamam');
