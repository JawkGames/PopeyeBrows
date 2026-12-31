// Popeye Brows — açılış, menüler, oyun döngüsü
import { C, SURUM, WORLDS, LEVEL_COUNT, LETTERS } from './config.js';
import { Game } from './sim.js';
import { View } from './view.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { t, setLang, lang, LANGS, RTL } from './lang.js';
import { IS_APP, toggleFull, setupApp, exitApp, vibrate } from './platform.js';
import { rewarded, interstitial } from './ads.js';
import { buildLevel } from './levels.js';

const $ = (s) => document.querySelector(s);
const save = {
  get best() { return Number(localStorage.getItem('pb.best') || 0); },
  set best(v) { localStorage.setItem('pb.best', v); },
  get max() { return Number(localStorage.getItem('pb.max') || 0); },
  set max(v) { localStorage.setItem('pb.max', v); },
  get gr() { const g = localStorage.getItem('pb.gr'); return g === null ? null : Number(g); },
  set gr(v) { localStorage.setItem('pb.gr', v); },
};

const audio = new Audio();
const input = new Input();
let view, game = null, mode = 'loading', paused = false, transitioning = false, levelsDone = 0;
let fpsT = 0, fpsN = 0, autoGr = save.gr === null;

// ───────── Yükleme ekranı ─────────
const loadEl = $('#loading');
let shown = 0, target = 0;
function setProgress(p) { target = Math.max(target, p); }
function loadTick() {
  shown += (target - shown) * 0.15;
  loadEl.style.setProperty('--p', shown.toFixed(3));
  if (mode === 'loading') requestAnimationFrame(loadTick);
}
loadTick();

async function boot() {
  document.documentElement.dir = RTL() ? 'rtl' : 'ltr';
  const gr = save.gr ?? (matchMedia('(pointer: coarse)').matches ? 1 : 2);
  view = new View($('#c'), gr);
  addEventListener('resize', () => { view.resize(); checkRotate(); });
  const p1 = view.load((p) => setProgress(p * 0.8));
  const p2 = audio.loadAll((p) => setProgress(0.8 + p * 0.15));
  await Promise.all([p1, p2]);
  setProgress(1);
  // menü arka planı: ilk bölümün sahnesi
  game = new Game();
  game.startLevel(0);
  game.ev.length = 0;
  await view.setLevel(game.lv);
  view.introT = 0;
  for (let i = 0; i < 3; i++) { view.sync(game, 1 / 60); view.render(); }
  setTimeout(() => {
    loadEl.remove();
    mode = 'menu';
    showMenu();
  }, 250);
  input.bindTouch($('#pad'));
  addEventListener('pointerdown', () => audio.resume(), { capture: true });
  addEventListener('keydown', () => audio.resume(), { capture: true });
  input.onKey = onKey;
  setupApp({ onBack, onPause: () => { if (mode === 'play') pause(true); audio.suspend(); }, onResume: () => { audio.resume(); } });
  $('#bPause').onclick = () => { audio.play('click'); pause(!paused); };
  $('#bSound').onclick = () => { audio.resume(); audio.cycle(); soundIcon(); };
  $('#bFull').onclick = () => toggleFull();
  soundIcon();
  translate();
  checkRotate();
  requestAnimationFrame(loop);
}

function soundIcon() { const m = audio.mode; for (const b of document.querySelectorAll('.snd, #bSound')) b.textContent = m === 0 ? '🔊' : m === 1 ? '🔉' : '🔇'; }
function translate() { for (const el of document.querySelectorAll('[data-l]')) el.textContent = t(el.dataset.l); }
function checkRotate() {
  const portrait = innerHeight > innerWidth && matchMedia('(pointer: coarse)').matches && innerWidth < 760;
  $('#rotate').hidden = !portrait;
  $('#rotate').onclick = () => toggleFull();
}

// ───────── Ekranlar ─────────
const scr = $('#scr');
function screen(html, bind) {
  scr.innerHTML = html;
  scr.hidden = false;
  scr.dir = RTL() ? 'rtl' : 'ltr';
  for (const b of scr.querySelectorAll('button')) b.addEventListener('click', () => audio.play('click'));
  bind?.(scr);
  translate();
  soundIcon();
}
function hideScreen() { scr.hidden = true; scr.innerHTML = ''; }
const topRow = () => `<div class="toprow"><button class="ib snd"></button><button class="ib fs fsOnly" id="sFull">⛶</button></div>`;

function showMenu() {
  mode = 'menu';
  $('#hud').hidden = true;
  $('#pad').hidden = true;
  audio.playMusic('');
  screen(`${topRow()}<div class="panel"><h1>Popeye Brows</h1>
    <div class="menu">
      <button class="bt" id="mPlay">${t('play')}</button>
      <button class="bt blue" id="mWorlds">${t('worlds')}</button>
      <button class="bt blue" id="mHelp">${t('howto')}</button>
      <button class="bt gray" id="mSet">${t('settings')}</button>
    </div><p style="opacity:.6;font-size:13px;margin-top:12px">${t('hi')}: ${save.best} · ${SURUM}</p></div>`, (s) => {
    bindTop(s);
    s.querySelector('#mPlay').onclick = () => startGame(0);
    s.querySelector('#mWorlds').onclick = showWorlds;
    s.querySelector('#mHelp').onclick = () => showHelp(showMenu);
    s.querySelector('#mSet').onclick = () => showSettings(showMenu);
  });
}
function bindTop(s) {
  s.querySelector('.snd').onclick = () => { audio.resume(); audio.cycle(); soundIcon(); };
  const f = s.querySelector('#sFull');
  if (f) f.onclick = () => toggleFull();
}
function showWorlds() {
  const unlocked = Math.floor(save.max / 10);
  const icons = ['⚓', '🐠', '🏴‍☠️', '❄️', '👻'];
  screen(`${topRow()}<div class="panel"><h2>${t('worlds')}</h2><div class="worlds">${WORLDS.map((w, i) => `
      <button class="wc ${i > unlocked ? 'lock' : ''}" data-w="${i}"><b>${i > unlocked ? '🔒' : icons[i]}</b>${t('w' + i)}<small>${t('level')} ${w.ilk}-${w.ilk + 9}</small></button>`).join('')}
    </div><button class="bt gray" id="back">${t('back')}</button></div>`, (s) => {
    bindTop(s);
    for (const b of s.querySelectorAll('.wc')) b.onclick = () => { const w = Number(b.dataset.w); if (w <= unlocked) startGame(w * 10); };
    s.querySelector('#back').onclick = showMenu;
  });
}
function showHelp(back) {
  screen(`<div class="panel"><h2>${t('howto')}</h2><div class="help">
      <div><i>🫧</i>${t('h1')}</div><div><i>🦶</i>${t('h2')}</div><div><i>💰</i>${t('h3')}</div><div><i>👻</i>${t('h4')}</div>
      <div><i>⌨️</i><span>← → / A D · ↑ / Space · X / J · P · O</span></div>
    </div><div class="menu"><button class="bt" id="ok">${t('ok')}</button></div></div>`, (s) => { s.querySelector('#ok').onclick = back; });
}
function showSettings(back) {
  const gr = view.gr;
  screen(`<div class="panel"><h2>${t('settings')}</h2>
    <p>${t('graphics')}</p><div class="seg">${['low', 'mid', 'high'].map((k, i) => `<button data-g="${i}" class="${i === gr ? 'on' : ''}">${t(k)}</button>`).join('')}</div>
    <p>${t('language')}</p><div class="langs">${LANGS.map(([c, n]) => `<button data-c="${c}" class="${c === lang() ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="menu"><button class="bt gray" id="back">${t('back')}</button></div></div>`, (s) => {
    for (const b of s.querySelectorAll('[data-g]')) b.onclick = () => { const g = Number(b.dataset.g); save.gr = g; autoGr = false; view.setGraphics(g); showSettings(back); };
    for (const b of s.querySelectorAll('[data-c]')) b.onclick = () => { setLang(b.dataset.c); document.documentElement.dir = RTL() ? 'rtl' : 'ltr'; showSettings(back); };
    s.querySelector('#back').onclick = back;
  });
}

// ───────── Oyun ─────────
async function startGame(levelIndex) {
  audio.resume();
  if (!IS_APP && matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) toggleFull();
  hideScreen();
  game = new Game();
  game.startLevel(levelIndex);
  await enterLevel();
  mode = 'play';
  paused = false;
  $('#hud').hidden = false;
  $('#pad').hidden = false;
}

async function enterLevel() {
  const lv = game.lv;
  await view.setLevel(lv);
  const w = WORLDS[lv.world];
  audio.playMusic(lv.boss >= 0 ? 'm_boss' : w.muzik);
  banner(`${t('level')} ${lv.index + 1}`, lv.boss >= 0 ? t('boss') : t('w' + lv.world));
  if (lv.index > save.max) save.max = lv.index;
  $('#hBoss').hidden = lv.boss < 0;
  $('#hLevel').textContent = `${t('level')} ${lv.index + 1}`;
}

function pause(on) {
  if (mode !== 'play') return;
  paused = on;
  if (on) {
    screen(`${topRow()}<div class="panel"><h2>${t('pause')}</h2><div class="menu">
      <button class="bt" id="pRes">${t('resume')}</button>
      <button class="bt blue" id="pRe">${t('restart')}</button>
      <button class="bt gray" id="pSet">${t('settings')}</button>
      <button class="bt gray" id="pMenu">${t('menu')}</button></div></div>`, (s) => {
      bindTop(s);
      s.querySelector('#pRes').onclick = () => pause(false);
      s.querySelector('#pRe').onclick = async () => { hideScreen(); const keep = { score: game.score, lives: game.lives }; game.startLevel(game.index, false); Object.assign(game, keep); await enterLevel(); paused = false; };
      s.querySelector('#pSet').onclick = () => showSettings(() => pause(true));
      s.querySelector('#pMenu').onclick = () => { paused = false; endRun(); showMenu(); };
    });
  } else hideScreen();
}

function endRun() {
  if (game && game.score > save.best) save.best = game.score;
}

function gameOver() {
  endRun();
  mode = 'over';
  $('#pad').hidden = true;
  screen(`<div class="panel"><h2>${t('over')}</h2>
    <p class="big">${game.score}</p><p>${t('hi')}: ${save.best}</p>
    <div class="menu"><button class="bt" id="gCont">${IS_APP ? '▶ ' + t('contAd') : t('contFree')}</button>
    <button class="bt gray" id="gMenu">${t('menu')}</button></div></div>`, (s) => {
    s.querySelector('#gCont').onclick = () => rewarded((ok) => {
      if (!ok) return;
      hideScreen();
      game.continueGame();
      mode = 'play';
      $('#pad').hidden = false;
    });
    s.querySelector('#gMenu').onclick = showMenu;
  });
}

function winScreen() {
  endRun();
  mode = 'over';
  $('#pad').hidden = true;
  screen(`<div class="panel"><h1>🏆</h1><h2>${t('won')}</h2><p class="big">${game.score}</p>
    <div class="menu"><button class="bt" id="wMenu">${t('menu')}</button></div></div>`, (s) => { s.querySelector('#wMenu').onclick = showMenu; });
}

function banner(text, sub = '') {
  const b = $('#banner');
  b.innerHTML = text + (sub ? `<small>${sub}</small>` : '');
  b.classList.remove('show');
  void b.offsetWidth;
  b.classList.add('show');
}

function pop(x, y, text, big = false) {
  const [sx, sy] = view.project(x, y);
  const el = document.createElement('b');
  el.textContent = text;
  if (big) el.className = 'big';
  el.style.left = sx + 'px';
  el.style.top = sy + 'px';
  $('#pops').appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

// Oyun olaylarını görüntü, ses ve arayüze dağıt
function handleEvents() {
  for (const ev of game.ev) {
    view.event(ev, game);
    audio.event(ev);
    switch (ev.t) {
      case 'points': pop(ev.x, ev.y, ev.n, ev.n >= 2000); break;
      case 'kill': if (ev.combo >= 2) pop(ev.e.x, ev.e.y + 2, t('combo', { n: ev.combo }), true); break;
      case 'hurry': banner(t('hurry')); break;
      case 'clear': banner(t('clear')); vibrate(30); break;
      case 'extralife': banner(t('life')); break;
      case 'spinach': banner(t('spinach')); vibrate(60); break;
      case 'bonus': banner(t('bonus')); break;
      case 'die': vibrate(120); break;
      case 'quake': vibrate(50); break;
      case 'levelEnd': nextLevel(); break;
      case 'gameover': setTimeout(gameOver, 600); break;
      case 'won': winScreen(); break;
    }
  }
  game.ev.length = 0;
  if (view.lightningSound) { view.lightningSound = false; audio.play('thunder', { vol: 0.6 }); }
}

async function nextLevel() {
  if (transitioning) return;
  transitioning = true;
  levelsDone++;
  const keep = game.index;
  if (game.index + 1 >= LEVEL_COUNT) { game.nextLevel(); transitioning = false; return; }
  if (levelsDone % 5 === 0) await interstitial();
  game.nextLevel();
  if (game.index !== keep) await enterLevel();
  transitioning = false;
}

// ───────── HUD ─────────
let hudCache = {};
function hud() {
  const set = (id, v) => { if (hudCache[id] !== v) { hudCache[id] = v; $(id).innerHTML = v; } };
  set('#hScore', String(game.score));
  set('#hBest', String(Math.max(save.best, game.score)));
  set('#hLives', `⚓<b>×${game.lives}</b>`);
  set('#hLetters', LETTERS.map((L, i) => `<i class="${game.letters[i] ? 'on' : ''}">${L}</i>`).join(''));
  const p = game.p;
  const pw = [];
  if (p.spd) pw.push(`<span>👟${'+'.repeat(p.spd)}</span>`);
  if (p.pow) pw.push(`<span>💪${'+'.repeat(p.pow)}</span>`);
  if (p.rng) pw.push(`<span>🔭${'+'.repeat(p.rng)}</span>`);
  if (p.spinach > 0) pw.push(`<span>🥬${Math.ceil(p.spinach)}</span>`);
  set('#hPow', pw.join(''));
  if (game.bosses.length) {
    // ikiz bosslarda çubuk iki gövdenin toplam canını gösterir
    let hp = 0, max = 0;
    for (const b of game.bosses) { hp += Math.max(0, b.state === 'gone' || b.state === 'dead' ? 0 : b.hp); max += b.maxHp; }
    const w = Math.round((hp / max) * 1000) / 10;
    if (hudCache.boss !== w) { hudCache.boss = w; $('#hBoss i').style.width = w + '%'; }
  }
}

// ───────── Tuşlar ─────────
function onKey(code) {
  if (code === 'KeyO') toggleFull();
  if (code === 'KeyP' || code === 'Escape') { if (mode === 'play') pause(!paused); }
  if ((code === 'Enter' || code === 'Space') && mode === 'menu' && !scr.hidden && scr.querySelector('#mPlay')) startGame(0);
}
let backT = 0;
function onBack() {
  if (mode === 'play') return pause(!paused);
  if (mode === 'over') return showMenu();
  if (!scr.querySelector('#mPlay')) return showMenu();
  const now = performance.now();
  if (now - backT < 2000) exitApp();
  backT = now;
}

// ───────── Döngü ─────────
let last = performance.now(), acc = 0;
const STEP = 1 / 120;
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!view || mode === 'loading') return;
  input.pollPad();
  if (mode === 'play' && !paused && !transitioning) {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 6) {
      game.step(STEP, input.read());
      acc -= STEP;
      n++;
    }
    if (n === 6) acc = 0;
    handleEvents();
    hud();
  } else {
    input.read();
    if (mode === 'menu' && game?.p) {
      // menü arka planında Popeye boşta durur
      game.p.vx = 0;
    }
    if (paused || transitioning) dt = mode === 'play' ? 0 : dt;
  }
  view.sync(game, dt);
  view.render();
  autoGraphics(dt);
}

// Oyuncu elle seçmediyse ilk dakikada FPS düşükse grafik bir kademe iner
function autoGraphics(dt) {
  if (!autoGr || mode !== 'play' || paused) return;
  fpsT += dt; fpsN++;
  if (fpsT >= 4) {
    const fps = fpsN / fpsT;
    fpsT = 0; fpsN = 0;
    if (fps < 40 && view.gr > 0) view.setGraphics(view.gr - 1);
    if (performance.now() > 70000) autoGr = false;
  }
}

boot().catch((e) => {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;inset:auto 0 0 0;z-index:99;background:#300;color:#fff;font-size:12px;padding:8px;white-space:pre-wrap">${String(e?.stack || e)}</pre>`);
});
