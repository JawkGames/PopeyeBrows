// Düşman ve boss canlandırması: her model info.anim ile bir hareket türü seçer,
// kemik adları ortak (legL/legR, armL/armR, wingL/wingR, finL/finR, legFL.., tail0..).
export const FACE = {
  biped: 0.95, hop: 1.1, dragon: 0.85, ray: 1.0, clam: 0.25, quad: 1.2, bat: 1.1, swim: 1.25, float: 0.9, jelly: 0,
  eel: 1.3, slug: 1.2, serpent: 0.9, flame: 0, ghost: 0.5, wisp: 1.2, seahorse: 1.0, bird: 1.2, toad: 0.5, seal: 1.0, head: 0.6,
};

const y0 = (b) => (b.userData.y0 ??= b.position.y);
function tailSway(B, tail, t, amp, freq, axis = 'y', lag = 0.8) {
  if (!tail) return;
  tail.forEach((nm, i) => { const b = B[nm]; if (b) b.rotation[axis] = Math.sin(t * freq - i * lag) * amp; });
}
const pair = (B, n, f) => { if (B[n + 'L']) { f(B[n + 'L'], -1); f(B[n + 'R'], 1); } };

// o: { rig, holder } görünüm nesnesi. e: oyun varlığı (düşman ya da boss). Dönen değer: ek y dönüşü.
export function animate(o, t, speed, e, dt) {
  const B = o.rig.bones, info = o.rig.info, a = info.anim;
  const walk = t * (6 + speed * 6), sw = Math.sin(walk) * speed;
  const air = e && !e.ground && !e.fly;
  const act = e?.act || '';
  const body = B.body;
  switch (a) {
    case 'biped': {
      pair(B, 'leg', (L, sd) => { L.rotation.x = air ? (sd < 0 ? -0.5 : 0.3) : sd * sw * 0.7; });
      pair(B, 'arm', (A, sd) => { A.rotation.x = -sd * sw * 0.6; A.rotation.z = air ? sd * 0.9 : sd * 0.1; });
      if (body) body.position.y = y0(body) + Math.abs(sw) * 0.04;
      if (act === 'aim' && B.armR) B.armR.rotation.x = -2.2 + (e.actT || 0) * 1.5;
      if (act === 'arm' && body) body.scale.setScalar(1 + Math.abs(Math.sin(t * 30)) * 0.08);
      else if (body) body.scale.setScalar(1);
      if (B.head) B.head.rotation.y = Math.sin(t * 1.3) * 0.15;
      if (B.jaw) B.jaw.rotation.x = act === 'aim' ? 0.5 : 0.08 + Math.sin(t * 3) * 0.06;
      tailSway(B, info.tail, t, 0.25 + speed * 0.15, 4);
      break;
    }
    case 'hop': {
      const st = air ? (e.vy > 0 ? 1.12 : 0.95) : 1 - Math.abs(Math.sin(walk)) * 0.05 * speed;
      if (body) { body.scale.set(2 - st, st, 1); body.position.y = y0(body) + (air ? 0 : Math.abs(Math.sin(walk)) * 0.1 * speed); }
      pair(B, 'leg', (L) => { L.rotation.x = air ? -0.9 : Math.sin(walk) * 0.5 * speed; });
      pair(B, 'finF', (F, sd) => { F.rotation.x = air ? 0.6 : -Math.sin(walk) * 0.5 * speed; F.rotation.z = sd * Math.sin(t * 6) * 0.1; });
      tailSway(B, info.tail, t, 0.35, 7);
      break;
    }
    case 'dragon': {
      if (body) { body.position.y = y0(body) + Math.abs(Math.sin(t * 7)) * 0.07 * (speed + 0.25); body.rotation.x = Math.sin(t * 2) * 0.04; }
      if (B.head) B.head.rotation.x = act === 'aim' ? (e.down ? 0.9 : -0.3 + (0.42 - (e.actT || 0)) * 1.2) : Math.sin(t * 2.2) * 0.08;
      pair(B, 'fin', (F, sd) => { F.rotation.y = sd * Math.sin(t * 12) * 0.4; });
      tailSway(B, info.tail, t, 0.08, 3, 'z');
      break;
    }
    case 'ray': {
      const whirl = act === 'whirl';
      pair(B, 'wing', (W, sd) => { W.rotation.z = sd * Math.sin(t * (whirl ? 20 : 5)) * (whirl ? 0.2 : 0.35) - sd * (whirl ? 0.5 : 0); });
      if (body) body.position.y = y0(body) + Math.sin(t * 2.5) * 0.06;
      tailSway(B, info.tail, t, 0.3, 5);
      if (B.star) B.star.visible = act === 'aim';
      if (B.star) B.star.rotation.z += dt * 12;
      o.spinY = whirl ? (o.spinY || 0) + dt * 26 : 0;
      o.tiltX = whirl ? -0.5 : 0;
      break;
    }
    case 'clam': {
      const want = act === 'open' ? 0.9 : act === 'rest' ? 0.5 : 0.18 + Math.sin(t * 1.5) * 0.05;
      o.lid = (o.lid ?? 0.2) + (want - (o.lid ?? 0.2)) * Math.min(1, dt * 8);
      if (B.lid) B.lid.rotation.x = -o.lid;
      if (body) body.scale.set(1, 1 + Math.sin(t * 2) * 0.02, 1);
      break;
    }
    case 'quad': {
      const s = e?.boss ? 0.35 : 0.5;
      const g = (n, ph) => { if (B[n]) B[n].rotation.x = air ? (n.includes('F') ? -0.7 : 0.6) : Math.sin(walk + ph) * s * (speed + (e?.boss ? 0.15 : 0)); };
      g('legFL', 0); g('legBR', 0); g('legFR', Math.PI); g('legBL', Math.PI);
      if (body) { body.rotation.z = Math.sin(walk) * 0.05 * speed; body.position.y = y0(body) + Math.abs(Math.sin(walk)) * 0.03; }
      if (B.head) B.head.rotation.x = Math.sin(t * 1.7) * 0.06;
      if (B.jaw) B.jaw.rotation.x = act === 'spit' ? 0.55 : 0.08 + Math.sin(t * 2.4) * 0.05;
      tailSway(B, info.tail, t, 0.3, e?.boss ? 2.5 : 5);
      break;
    }
    case 'bat': {
      if (e?.fly) {
        pair(B, 'wing', (W, sd) => { W.rotation.set(0, 0, sd * Math.sin(t * 14) * 0.75); });
        pair(B, 'leg', (L) => { L.rotation.x = 0.9; });
        if (body) body.rotation.x = 0.1;
      } else {
        pair(B, 'wing', (W, sd) => { W.rotation.set(0.3, -sd * 1.1, sd * 0.5); });
        pair(B, 'leg', (L, sd) => { L.rotation.x = sd * sw * 0.8; });
        if (body) body.rotation.x = Math.sin(walk) * 0.05;
      }
      tailSway(B, info.tail, t, 0.3, 6);
      break;
    }
    case 'swim': {
      const fast = act === 'charge' ? 2.4 : 1;
      tailSway(B, info.tail, t, 0.35, 4 * fast, 'x', 0.9);
      pair(B, 'fin', (F, sd) => { F.rotation.z = sd * Math.sin(t * 5) * 0.3; });
      if (body) { body.rotation.z = Math.sin(t * 1.8) * 0.08; body.rotation.x = act === 'charge' ? 0 : Math.sin(t * 1.4) * 0.06; }
      o.shakeX = act === 'tele' ? Math.sin(t * 60) * 0.05 : 0;
      break;
    }
    case 'float': {
      if (body) { body.position.y = y0(body) + Math.sin(t * 2.4) * 0.06; body.scale.setScalar(1 + (e?.inflate ?? 0) * 0.18); }
      pair(B, 'wing', (W, sd) => { W.rotation.y = sd * Math.sin(t * 8) * 0.5; });
      break;
    }
    case 'jelly': {
      (info.legs || []).forEach((nm, i) => { const L = B[nm]; if (!L) return; L.rotation.x = Math.sin(t * 3 + i * 1.3) * 0.35 * (0.5 + speed); L.rotation.z = Math.cos(t * 4 + i) * 0.2; });
      if (body) { const p = Math.sin(t * 3); body.scale.set(1 + p * 0.06, 1 - p * 0.08, 1 + p * 0.06); }
      if (B.arms) B.arms.rotation.y = t * 0.6;
      break;
    }
    case 'eel': {
      const ch = act === 'charge';
      tailSway(B, info.tail, t, ch ? 0.12 : 0.35 * (0.4 + speed), ch ? 14 : 6, 'y', 0.9);
      if (B.jaw) B.jaw.rotation.x = ch || act === 'rest' ? 0.5 : 0.12 + Math.sin(t * 3) * 0.08;
      if (body) body.rotation.y = Math.sin(t * 6 + 0.8) * (ch ? 0.05 : 0.15);
      break;
    }
    case 'slug': {
      if (body) { body.scale.set(1, 1 + Math.sin(t * 4) * 0.03, 1 + Math.sin(t * 4) * 0.06 * (speed + 0.3)); body.scale.y *= act === 'aim' ? 0.85 : 1; }
      pair(B, 'cera', (C, sd) => { C.rotation.z = sd * (0.05 + Math.sin(t * 2.2 + sd) * 0.12); C.rotation.x = act === 'aim' ? -0.4 : 0; });
      if (B.head) B.head.rotation.x = Math.sin(t * 3) * 0.1;
      break;
    }
    case 'serpent': {
      if (body) body.position.y = y0(body) + Math.sin(t * 2.2) * 0.1;
      (info.tail || []).forEach((nm, i) => { const b = B[nm]; if (b) { b.rotation.x = Math.sin(t * 2.6 - i * 0.9) * 0.22; b.rotation.y = Math.cos(t * 2 - i * 0.8) * 0.25; } });
      o.rig.root.visible = !(e?.phase > 0) || Math.floor(t * 12) % 3 === 0;
      break;
    }
    case 'flame': {
      if (body) { body.rotation.y += dt * 7; const k = 1 + Math.sin(t * 27) * 0.06; body.scale.set(k, 2 - k, k); }
      break;
    }
    case 'ghost': {
      if (body) body.position.y = y0(body) + Math.sin(t * 2.2) * 0.1;
      pair(B, 'arm', (A, sd) => { A.rotation.z = sd * Math.sin(t * 3 + (sd > 0 ? 1 : 0)) * 0.3; });
      break;
    }
    case 'wisp': {
      if (body) { body.position.y = y0(body) + Math.sin(t * 3) * 0.08; body.rotation.y = Math.sin(t * 6) * 0.25; }
      break;
    }
    case 'seahorse': {
      if (body) { body.position.y = y0(body) + Math.sin(t * 3) * 0.08; body.rotation.z = Math.sin(t * 2) * 0.08; }
      if (B.bubble) B.bubble.rotation.y = t;
      break;
    }
    case 'bird': {
      const dive = act === 'dive';
      pair(B, 'wing', (W, sd) => { W.rotation.z = dive ? -sd * 0.6 : sd * Math.sin(t * (e?.boss ? 7 : 14)) * 0.7; W.rotation.y = dive ? sd * 0.8 : 0; });
      pair(B, 'leg', (L) => { L.rotation.x = dive ? -0.6 : 0.7; });
      if (body) body.rotation.x = dive ? 0.5 : 0.08;
      if (B.head) B.head.rotation.x = dive ? -0.3 : Math.sin(t * 2) * 0.08;
      break;
    }
    case 'toad': {
      const up = !e?.ground;
      if (body) { const k = up ? 1.1 : 1 + Math.sin(t * 2) * 0.025; body.scale.set(2 - k, k, 1); }
      if (B.cannon) B.cannon.position.y = y0(B.cannon) - (e?.recoil || 0) * 0.8;
      pair(B, 'arm', (A) => { A.rotation.x = up ? -0.6 : 0; });
      pair(B, 'leg', (L) => { L.rotation.x = up ? 0.6 : 0; });
      break;
    }
    case 'seal': {
      if (body) { body.rotation.x = Math.sin(walk * 0.7) * 0.06 * (speed + 0.2); body.position.y = y0(body) + Math.abs(Math.sin(walk * 0.7)) * 0.08 * speed; }
      pair(B, 'arm', (A, sd) => { A.rotation.x = Math.sin(walk * 0.7 + (sd > 0 ? 0.6 : 0)) * 0.5 * (speed + 0.2); });
      if (B.nose) B.nose.rotation.x = act === 'spit' ? -0.9 : Math.sin(t * 2.3) * 0.12;
      if (B.nose) B.nose.rotation.z = Math.sin(t * 1.7) * 0.1;
      tailSway(B, info.tail, t, 0.3, 3, 'y');
      break;
    }
    case 'head': {
      const blow = act === 'blow';
      if (B.jaw) B.jaw.rotation.x = blow ? 0.32 : Math.sin(t * 1.2) * 0.03;
      if (body) body.scale.set(blow ? 1.04 : 1, 1, blow ? 1.03 : 1);
      break;
    }
  }
}
