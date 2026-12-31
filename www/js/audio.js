// Sesler (sfx-kit CC0) ve müzikler (OpenGameArt CC0). Hoparlör düğmesi 3 dokunuş:
// 1. müzik kapanır, 2. efektler de kapanır, 3. hepsi açılır.
const SFX = ['shot', 'foam', 'pop', 'ball', 'kick', 'bounce', 'kill', 'ding', 'shatter', 'free', 'jump', 'land', 'die', 'item', 'food', 'potion', 'spinach', 'letter', 'coin', 'life', 'clear', 'popper', 'hurry', 'ghost', 'explode', 'throw', 'splat', 'quake', 'heavy', 'bosshit', 'bossdie', 'fireworks', 'bossatk', 'bossin', 'summon', 'charge', 'pulse', 'start', 'gameover', 'click', 'thunder', 'dive', 'bonus'];
const VOL = { shot: 0.5, foam: 0.5, pop: 0.35, jump: 0.35, land: 0.3, kill: 0.7, ding: 0.45, item: 0.3, quake: 0.9, thunder: 0.5, pulse: 0.3, throw: 0.4, charge: 0.4, bounce: 0.5 };

export class Audio {
  constructor() {
    this.mode = Number(localStorage.getItem('pb.ses') || 0); // 0 hepsi açık, 1 müzik kapalı, 2 hepsi kapalı
    this.buf = {};
    this.ctx = null;
    this.music = null;
    this.musicName = '';
    this.wantMusic = '';
    this.last = {};
  }
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.sfxGain = this.ctx.createGain();
    this.musGain = this.ctx.createGain();
    this.sfxGain.connect(this.ctx.destination);
    this.musGain.connect(this.ctx.destination);
    this.apply();
  }
  async loadAll(progress = () => {}) {
    this.init();
    let n = 0;
    await Promise.all(SFX.map(async (k) => {
      this.buf[k] = await this.fetch('audio/' + k + '.ogg');
      progress(++n / SFX.length);
    }));
  }
  async fetch(url) {
    try {
      const r = await fetch(url);
      const a = await r.arrayBuffer();
      if (!this.ctx) return null;
      return await new Promise((res) => this.ctx.decodeAudioData(a, res, () => res(null)));
    } catch (e) { return null; }
  }
  resume() { this.init(); if (this.ctx?.state === 'suspended') this.ctx.resume(); }
  suspend() { if (this.ctx?.state === 'running') this.ctx.suspend(); }
  apply() {
    if (!this.ctx) return;
    this.sfxGain.gain.value = this.mode === 2 ? 0 : 1;
    this.musGain.gain.value = this.mode === 0 ? 0.45 : 0;
  }
  cycle() {
    this.mode = (this.mode + 1) % 3;
    localStorage.setItem('pb.ses', this.mode);
    this.apply();
    return this.mode;
  }
  play(k, { rate = 1, vol = 1, gap = 0.04 } = {}) {
    if (!this.ctx || this.mode === 2) return;
    const b = this.buf[k];
    if (!b) return;
    const now = this.ctx.currentTime;
    if (this.last[k] && now - this.last[k] < gap) return;
    this.last[k] = now;
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = (VOL[k] ?? 0.6) * vol;
    s.connect(g).connect(this.sfxGain);
    s.start();
  }
  async playMusic(name) {
    this.wantMusic = name;
    if (!this.ctx || this.musicName === name) return;
    if (this.music) { try { this.music.stop(); } catch (e) {} this.music = null; }
    this.musicName = name;
    if (!name) return;
    this.musicBuf = this.musicBuf || {};
    const b = this.musicBuf[name] || (this.musicBuf[name] = await this.fetch('audio/' + name + '.ogg'));
    for (const k of Object.keys(this.musicBuf)) if (k !== name && k !== 'm_boss') delete this.musicBuf[k];
    if (!b || this.wantMusic !== name) return;
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.loop = true;
    s.connect(this.musGain);
    s.start();
    this.music = s;
  }

  // Oyun olaylarına ses
  event(ev) {
    switch (ev.t) {
      case 'shot': this.play('shot', { rate: 0.9 + Math.random() * 0.2 }); break;
      case 'foam': this.play('foam', { rate: 0.95 + (ev.e.foam / ev.e.d.foam) * 0.4 }); break;
      case 'pop': this.play('pop', { rate: 1.2 }); break;
      case 'ball': this.play('ball'); break;
      case 'kick': this.play('kick'); break;
      case 'bounce': this.play('bounce', { rate: 0.9 + Math.random() * 0.2 }); break;
      case 'kill': this.play('kill'); this.play('ding', { rate: Math.min(2.2, 0.8 + (ev.combo || 0) * 0.15), gap: 0 }); break;
      case 'shatter': this.play('shatter'); break;
      case 'free': this.play('free'); break;
      case 'jump': this.play('jump', { rate: 1.1 }); break;
      case 'land': this.play('land'); break;
      case 'die': this.play('die'); break;
      case 'item': this.play('item', { rate: 1.3 }); break;
      case 'pickup': {
        const d = ev.it.d;
        this.play(d.tur === 'potion' ? 'potion' : d.tur === 'letter' ? 'letter' : ev.it.k === 'altin' ? 'coin' : d.tur === 'spinach' ? 'spinach' : 'food');
        break;
      }
      case 'extralife': this.play('life'); break;
      case 'clear': this.play('clear'); this.play('popper'); break;
      case 'hurry': this.play('hurry'); break;
      case 'ghost': this.play('ghost'); break;
      case 'explode': this.play('explode', { rate: 0.9 + Math.random() * 0.2 }); break;
      case 'eshoot': this.play('throw'); break;
      case 'splat': this.play('splat', { vol: 0.5, rate: 1.3 }); break;
      case 'quake': this.play('quake'); this.play('heavy'); break;
      case 'bosshit': this.play(ev.big ? 'bosshit' : 'pop', { rate: ev.big ? 1 : 0.7 }); break;
      case 'bossdie': this.play('bossdie'); setTimeout(() => this.play('fireworks'), 900); break;
      case 'bossattack': this.play('bossatk'); break;
      case 'boss': this.play('bossin'); break;
      case 'summon': this.play('summon'); break;
      case 'charge': this.play('charge'); break;
      case 'pulse': this.play('pulse'); break;
      case 'dive': this.play('dive'); break;
      case 'bonus': this.play('bonus'); break;
      case 'gameover': this.play('gameover'); break;
      case 'won': this.play('life'); this.play('fireworks'); break;
      case 'level': this.play('start'); break;
      case 'thaw': case 'melt': this.play('free', { vol: 0.6, rate: 1.2 }); break;
      case 'deflect': this.play('ding', { rate: 1.6, vol: 0.6 }); break;
      case 'whirl': this.play('charge', { rate: 1.3 }); break;
      case 'lava': case 'fizzle': this.play('splat', { vol: 0.5, rate: 0.7 }); break;
      case 'hatch': case 'bubblePop': this.play('pop', { rate: 0.8 + Math.random() * 0.3 }); break;
      case 'teleport': this.play('ghost', { rate: 1.4, vol: 0.7 }); break;
      case 'wisp': this.play('summon', { rate: 1.3, vol: 0.6 }); break;
      case 'bonusGet': this.play('letter'); break;
      case 'arm': this.play('popper', { rate: 1.5, vol: 0.6 }); break;
      case 'bossTier': this.play('bossatk', { rate: 0.8 }); break;
    }
  }
}
