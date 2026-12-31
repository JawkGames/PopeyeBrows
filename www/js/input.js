// Girdi: klavye, dokunmatik düğmeler (tarayıcıda da görünür), oyun kolu
export class Input {
  constructor() {
    this.k = { left: 0, right: 0, jump: 0, fire: 0 };
    this.touch = { left: 0, right: 0, jump: 0, fire: 0 };
    this.pad = { left: 0, right: 0, jump: 0, fire: 0 };
    this.prev = { jump: 0, fire: 0 };
    this.onKey = null;
    const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump', KeyK: 'jump', KeyX: 'fire', KeyJ: 'fire', ControlLeft: 'fire', KeyC: 'fire' };
    addEventListener('keydown', (e) => {
      const a = map[e.code];
      if (a) { this.k[a] = 1; e.preventDefault(); }
      if (!e.repeat) this.onKey?.(e.code);
    });
    addEventListener('keyup', (e) => { const a = map[e.code]; if (a) this.k[a] = 0; });
    addEventListener('blur', () => { for (const s of [this.k, this.touch]) for (const k in s) s[k] = 0; });
  }
  // Dokunmatik düğmeler: çoklu dokunuş, parmak kayınca bırakılır
  bindTouch(root) {
    const btns = [...root.querySelectorAll('[data-act]')];
    const owners = new Map();
    const refresh = () => {
      for (const k in this.touch) this.touch[k] = 0;
      for (const act of owners.values()) this.touch[act] = 1;
      for (const b of btns) b.classList.toggle('on', [...owners.values()].includes(b.dataset.act));
    };
    const hit = (x, y) => {
      for (const b of btns) {
        const r = b.getBoundingClientRect(), pad = 12;
        if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return b.dataset.act;
      }
      return null;
    };
    root.addEventListener('pointerdown', (e) => { const a = hit(e.clientX, e.clientY); if (a) { owners.set(e.pointerId, a); refresh(); e.preventDefault(); } });
    addEventListener('pointermove', (e) => {
      if (!owners.has(e.pointerId)) return;
      const a = hit(e.clientX, e.clientY);
      const cur = owners.get(e.pointerId);
      // Yön düğmeleri arasında parmak kaydırılabilir
      if (a && a !== cur && (a === 'left' || a === 'right') && (cur === 'left' || cur === 'right')) { owners.set(e.pointerId, a); refresh(); }
    });
    const up = (e) => { if (owners.delete(e.pointerId)) refresh(); };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  pollPad() {
    const gp = navigator.getGamepads?.() || [];
    const g = [...gp].find((x) => x && x.connected);
    if (!g) { for (const k in this.pad) this.pad[k] = 0; return; }
    const ax = g.axes[0] || 0, b = (i) => (g.buttons[i] ? g.buttons[i].pressed : false);
    this.pad.left = ax < -0.4 || b(14) ? 1 : 0;
    this.pad.right = ax > 0.4 || b(15) ? 1 : 0;
    this.pad.jump = b(0) || b(12) ? 1 : 0;
    this.pad.fire = b(2) || b(1) || b(5) || b(7) ? 1 : 0;
    this.padStart = b(9);
  }
  // Simülasyon adımı için durum (basılış kenarlarıyla)
  read() {
    const s = {};
    for (const k of ['left', 'right', 'jump', 'fire']) s[k] = this.k[k] || this.touch[k] || this.pad[k] ? 1 : 0;
    s.jumpPressed = s.jump && !this.prev.jump ? 1 : 0;
    s.firePressed = s.fire && !this.prev.fire ? 1 : 0;
    this.prev.jump = s.jump;
    this.prev.fire = s.fire;
    return s;
  }
}
