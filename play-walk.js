// Walking: WASD (or the arrow keys) moves the figure around its room. In the phone layout a joystick does, while Play is open.
// app.js calls before() ahead of the pose and after() behind it, every frame. The walk is laid over
// whatever pose is playing, so it blends in and out of any of them.
//   window 'figure:move'  is sent when the visitor starts walking.
//   window 'figure:pose'  stops the walk and lets the picked pose play where the figure stands. If a key or the joystick
//                         is still held, the figure holds the pose for BEAT seconds, then walks on.
//   window 'figure:normal' walks the figure back to its spot.
import * as THREE from './vendor/three.module.min.js';

const D = Math.PI / 180, TAU = Math.PI * 2;
const SPEED = 1.25;       // metres a second
const BODY = .36;         // the figure's radius, for bumping into things
const IDLE_HOME = 12;     // seconds of standing still before it walks back to its spot
const IDLE_POSED = 30;    // the same, when the visitor picked a pose there
const BEAT = .8;          // seconds a pose picked mid-walk plays (just long enough to hit it) before a still-held key or joystick walks on
const DUTY = .62;         // part of each step cycle a foot spends on the floor
const THIGH = .45, SHIN = .44, ANKLE = .06; // the rig's leg, from app.js

// What's solid, in each room's own coordinates (the back wall is at -z).
// area: how far the figure's middle may go, [x from, x to, z from, z to].
// solid: circles [x, z, radius] and boxes [x, z, width, depth, turn, shift x, shift z]; the shift is inside the turned box.
const ROOMS = {
  about: { area: [-3, 3, -2.9, 2.4], solid: [[-2.55, -.9, 1.1, 1.15, .95, 0, -.25], [2.6, -1.1, 1.1, 1.15, -.95, 0, -.25], [-3.3, -2.6, .66, .92, .5], [3.3, -2.6, .66, .92, -.5], [-2.4, -3.2, .66, .92, .32], [2.4, -3.2, .66, .92, -.32], [-1.45, -3.6, .66, .92, .15], [1.45, -3.6, .66, .92, -.15]] },
  flex: { area: [-3.2, 3.2, -3.5, 2.4], solid: [[0, -2.27, 2.35, 1.2], [-2.9, -2.2, 1.95, .5, .55], [2.6, -1.9, 1.25, .46, -.7], [3.5, -3, .6, .6], [-1.9, -3.2, .17], [-1.55, -3.3, .14], [2.2, -1.3, .46, .46]] },
  timelog: { area: [-3.2, 3.2, -3.05, 2.4], solid: [[2.5, -2.4, 1.1, .6, -.5], [2.5, -2.4, .44, .5, -.5, 0, .62], [-2.6, -2.6, .62, .4], [-1.9, -2.9, .36, .15], [1.2, -3.17, .34, .28]] },
  pera: { area: [-3.2, 3.2, -2.75, 2.4], solid: [[-2.45, -2.2, 1.56, .52, .45], [1.75, -1.75, .42], [2.36, -3.07, 1.9, .55, .42]] },
  coaching: { area: [-3.1, 3.1, -1.1, 2.4], solid: [[-2.5, -.9, .45], [2.5, -.9, .45], [-1.5, 1.2, .5], [1.75, -1.2, .42]] },
  posing: { area: [-3.1, 3.1, -2.6, 2.2], solid: [[-2.9, -1.2, 1.6, .5, .8], [2.9, -1.2, 1.6, .5, -.8], [-1.9, -2.2, .5, .5], [-3.1, -1.65, .5, .5], [3.1, -1.65, .5, .5]] },
  ops: { area: [-3.2, 3.2, -1.25, 2.4], solid: [[-2.9, -.9, 1, .8, .4], [2.55, -1, 1.5, .2, -.7], [2.55, -1, .3]] },
  hq: { area: [-3.2, 3.2, -2.9, 2.4], solid: [[-1.75, -1.6, 1, .6, .5], [1.25, -.9, .2], [-1.15, .5, .6, .4]] },
  tanod: { area: [-3.2, 3.2, -2.95, 2.4], solid: [[2, -1.2, .9, .5, -.4]] },
  experience: { area: [-3.2, 3.2, -3, 2.4], solid: [[0, 0, 1.25, .56, -.62, 0, .65]] },
  contact: { area: [-3.2, 3.2, -2.9, 2.4], solid: [[.777, -2.83, 1, .06, -1.1]] },
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Pushes a point out of everything solid. Returns the point, and the way it was pushed.
const out = { x: 0, z: 0, nx: 0, nz: 0 };
function pushOut(room, x, z) {
  const x0 = x, z0 = z;
  for (const s of room.solid) {
    if (s.off) continue;
    if (s.length === 3) {
      const dx = x - s[0], dz = z - s[1], d = Math.hypot(dx, dz) || 1e-4, r = s[2] + BODY;
      if (d < r) { x += dx / d * (r - d); z += dz / d * (r - d); }
      continue;
    }
    const c = Math.cos(s[4] || 0), n = Math.sin(s[4] || 0), px = x - s[0], pz = z - s[1];
    let lx = px * c - pz * n - (s[5] || 0), lz = px * n + pz * c - (s[6] || 0); // into the box's own directions
    const hw = s[2] / 2, hd = s[3] / 2, nx = clamp(lx, -hw, hw), nz = clamp(lz, -hd, hd), dx = lx - nx, dz = lz - nz, d = Math.hypot(dx, dz);
    if (d >= BODY) continue;
    let mx = 0, mz = 0;
    if (d > 1e-5) { mx = dx / d * (BODY - d); mz = dz / d * (BODY - d); }
    else if (hw - Math.abs(lx) < hd - Math.abs(lz)) mx = Math.sign(lx || 1) * (hw - Math.abs(lx) + BODY);
    else mz = Math.sign(lz || 1) * (hd - Math.abs(lz) + BODY);
    x += mx * c + mz * n; z += -mx * n + mz * c;
  }
  const [a, b, e, f] = room.area;
  x = clamp(x, a, b); z = clamp(z, e, f);
  out.x = x; out.z = z; out.nx = x - x0; out.nz = z - z0;
  return out;
}
const isFree = (room, x, z) => { const o = pushOut(room, x, z); return Math.hypot(o.nx, o.nz) < .012; };

// The way home around the furniture: every free spot on a grid knows how far it is from the middle of the room.
const CELL = .15;
function homeMap(room) {
  if (room.map) return room.map;
  const [a, b, e, f] = room.area, nx = Math.floor((b - a) / CELL) + 1, nz = Math.floor((f - e) / CELL) + 1;
  const far = new Float32Array(nx * nz).fill(Infinity), free = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) free[j * nx + i] = isFree(room, a + i * CELL, e + j * CELL);
  const cell = (x, z) => [clamp(Math.round((x - a) / CELL), 0, nx - 1), clamp(Math.round((z - e) / CELL), 0, nz - 1)];
  const [hi, hj] = cell(0, 0); let list = [];
  for (let j = hj - 1; j <= hj + 1; j++) for (let i = hi - 1; i <= hi + 1; i++) if (free[j * nx + i]) { far[j * nx + i] = Math.hypot(a + i * CELL, e + j * CELL); list.push(j * nx + i); }
  while (list.length) {
    const next = [];
    for (const k of list) {
      const i = k % nx, j = (k - i) / nx;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const u = i + di, v = j + dj, q = v * nx + u, d = far[k] + Math.hypot(di, dj);
        if (u < 0 || v < 0 || u >= nx || v >= nz || !free[q] || d >= far[q] - 1e-4) continue;
        if (di && dj && !(free[j * nx + u] && free[v * nx + i])) continue; // no cutting corners
        far[q] = d; next.push(q);
      }
    }
    list = next;
  }
  return (room.map = { nx, nz, far, cell, at: (i, j) => [a + i * CELL, e + j * CELL] });
}
function clearLine(room, x, z, tx, tz) {
  const d = Math.hypot(tx - x, tz - z), n = Math.ceil(d / .08);
  for (let i = 1; i <= n; i++) if (!isFree(room, mix(x, tx, i / n), mix(z, tz, i / n))) return false;
  return true;
}
// The farthest point on the way home that can be reached in a straight line from here.
function wayHome(room, x, z) {
  if (clearLine(room, x, z, 0, 0)) return [0, 0];
  const m = homeMap(room); let [i, j] = m.cell(x, z), best = null;
  for (let n = 0; n < 40; n++) {
    let bi = i, bj = j, bd = m.far[j * m.nx + i];
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const u = i + di, v = j + dj;
      if (u >= 0 && v >= 0 && u < m.nx && v < m.nz && m.far[v * m.nx + u] < bd) { bd = m.far[v * m.nx + u]; bi = u; bj = v; }
    }
    if (bi === i && bj === j) break;
    i = bi; j = bj;
    const p = m.at(i, j);
    if (best && !clearLine(room, x, z, p[0], p[1])) break;
    best = p;
  }
  return best || [0, 0];
}

const STYLE = `
.stick { display: none; }
@media (max-width: 980px) {
  body.play-open:not(.plain) .stick { display: block; }
  body.play-open .hint { display: none; } /* no room for it next to the joystick */
  .stick { --d: 104px; position: absolute; z-index: 5; left: max(14px, var(--side, 0px)); top: calc(var(--stage, 40svh) - var(--d) - 12px); width: var(--d); height: var(--d); border-radius: 50%; touch-action: none; cursor: grab; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
  .stick svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke: var(--soft, #777); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .stick i { position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; margin: -22px; border-radius: 50%; background: var(--ink, #111); opacity: .85; transition: transform .2s; }
  .stick.on i { transition: none; opacity: 1; }
}
`;

// Turns one solid off or on (a door that swings away, say).
export function setSolid(id, i, on) { ROOMS[id].solid[i].off = !on; }

export function makeWalk({ fig, J, canvas, hint, isPhone }) {
  /* --- keys --- */
  const KEYS = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  const held = new Set();
  const letGo = () => { held.clear(); drop(); };

  /* --- joystick --- */
  const css = document.createElement('style'); css.textContent = STYLE; document.head.append(css);
  const pad = document.createElement('div'), REACH = 32; // how far the knob goes, px
  pad.className = 'stick glass'; pad.setAttribute('aria-hidden', 'true');
  pad.innerHTML = '<svg viewBox="0 0 104 104"><path d="M47 14l5-5 5 5M47 90l5 5 5-5M14 47l-5 5 5 5M90 47l5 5-5 5"/></svg><i></i>';
  document.body.append(pad);
  const knob = pad.querySelector('i'), stick = { x: 0, y: 0, id: null };
  function push(ev) {
    const r = pad.getBoundingClientRect(); let dx = ev.clientX - r.left - r.width / 2, dy = ev.clientY - r.top - r.height / 2;
    const l = Math.hypot(dx, dy); if (l > REACH) { dx *= REACH / l; dy *= REACH / l; }
    knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    const far = Math.min(1, l / REACH) > .18; // a resting thumb doesn't walk
    stick.x = far ? dx / REACH : 0; stick.y = far ? -dy / REACH : 0;
  }
  function drop() { stick.x = stick.y = 0; stick.id = null; knob.style.transform = ''; pad.classList.remove('on'); }
  pad.addEventListener('pointerdown', ev => { if (stick.id !== null) return; ev.preventDefault(); stick.id = ev.pointerId; pad.setPointerCapture(ev.pointerId); pad.classList.add('on'); push(ev); });
  pad.addEventListener('pointermove', ev => { if (ev.pointerId === stick.id) push(ev); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, ev => { if (ev.pointerId === stick.id) drop(); });
  pad.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false }); // no page scroll, no long-press menu
  pad.addEventListener('contextmenu', ev => ev.preventDefault());

  /* --- key presses --- */
  // Arrow keys change pages, so they only walk once the visitor is using the figure: after a click on the stage or a WASD step.
  // Clicking or tabbing to anything else gives them back.
  let mine = false;
  addEventListener('pointerdown', e => { mine = e.target === canvas; }, true);
  addEventListener('focusin', () => { mine = false; });
  addEventListener('keydown', e => {
    if (!KEYS[e.code]) { if (e.ctrlKey || e.metaKey || e.altKey) letGo(); return; } // a Mac sends no keyup while Cmd is down
    if (e.ctrlKey || e.metaKey || e.altKey) { letGo(); return; }
    if (document.body.classList.contains('plain') || document.querySelector('.menu.open, dialog[open], [aria-modal="true"]:not([hidden])')) { letGo(); return; }
    const el = document.activeElement, arrow = e.code.startsWith('Arrow');
    if (held.has(e.code)) { if (arrow) { e.preventDefault(); e.stopImmediatePropagation(); } return; } // still walking with it (e.g. a pose was clicked mid-walk)
    if (el && el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    if (arrow && (isPhone() || !mine || (el && el.closest('summary, .panel')))) return;
    if (arrow) { e.preventDefault(); e.stopImmediatePropagation(); } // ahead of the page switch in app.js
    else mine = true;
    if (!e.repeat) held.add(e.code); // a key still down after a page change has to be pressed again
  }, true);
  addEventListener('keyup', e => held.delete(e.code), true);
  addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', letGo);

  /* --- state --- */
  // home: on its spot, nothing to do. free: the visitor walked it somewhere. back: walking home. leave: the page changed.
  let mode = 'home', picked = false, idle = 0, beat = 0;
  let x = 0, z = 0, face = 0, v = 0, phase = 0, w = 0, pace = 0, roomYaw = 0;
  const at = new THREE.Vector3(); // what the camera follows
  const feet = { L: { s: 1, ax: 0, az: 0, lz: 0, up: true }, R: { s: -1, ax: 0, az: 0, lz: 0, up: true } };
  const JOINTS = Object.keys(J).filter(n => !/^(hand|toe)/.test(n));
  const kept = Object.fromEntries(JOINTS.map(n => [n, new THREE.Quaternion()])), keptHips = new THREE.Vector3();
  const pose = Object.fromEntries(JOINTS.map(n => [n, new THREE.Quaternion()])), hips = new THREE.Vector3();
  let laid = false;
  // E-interactions (app.js): turn toward a prop, and maybe step onto a spot (a bench, a chair) while using it.
  let faceTo = null, spot = null;

  addEventListener('figure:pose', () => { idle = 0; beat = BEAT; if (mode === 'home' || mode === 'leave') return; mode = 'free'; picked = true; }); // keys and joystick stay held

  addEventListener('figure:normal', () => { letGo(); picked = false; idle = 0; if (mode === 'free') mode = 'back'; });

  function wish(dt, camYaw, busy) {
    // which way to go, in world directions, or null to stand
    let kx = 0, ky = 0;
    for (const k of held) { kx += KEYS[k][0]; ky += KEYS[k][1]; }
    kx = Math.sign(kx); ky = Math.sign(ky);
    if (!kx && !ky) { kx = stick.x; ky = stick.y; }
    if (beat > 0) { beat -= dt; if (kx || ky) { idle = 0; return null; } } // holding the picked pose; walk on after
    if (kx || ky) {
      faceTo = null; spot = null;
      if (mode !== 'free' || picked || idle > .3) dispatchEvent(new CustomEvent('figure:move'));
      mode = 'free'; picked = false; idle = 0; hint.classList.add('gone');
      const far = Math.hypot(kx, ky), s = Math.sin(camYaw), c = Math.cos(camYaw);
      return [(kx * c - ky * s) / far, (-kx * s - ky * c) / far, Math.min(1, far)];
    }
    if (mode === 'free') {
      idle = busy ? 0 : idle + dt; // turning the camera counts as still using it
      if (idle > (picked ? IDLE_POSED : IDLE_HOME)) mode = 'back';
    }
    if (mode !== 'back') return null;
    const d = Math.hypot(x, z);
    if (d < .04) return null;
    const c = Math.cos(roomYaw), s = Math.sin(roomYaw), p = wayHome(ROOMS[roomId], x * c - z * s, x * s + z * c);
    const gx = p[0] * c + p[1] * s - x, gz = -p[0] * s + p[1] * c - z, l = Math.hypot(gx, gz) || 1;
    return [gx / l, gz / l, Math.min(1, d * 3 + .12)];
  }

  let roomId = 'about';
  function before(dt, id, yaw, camYaw, busy) {
    if (laid) { for (const n of JOINTS) J[n].quaternion.copy(kept[n]); J.hips.position.copy(keptHips); laid = false; } // take last frame's walk off again
    roomId = id; roomYaw = yaw;
    if (mode === 'home' && !held.size && !stick.x && !stick.y) { if (w) w = w < .004 ? 0 : w * Math.exp(-dt * 7); return; }
    const x0 = x, z0 = z, f0 = face, room = ROOMS[id];
    if (mode === 'leave') {
      // The camera moves back together with the figure, so on screen it stays put while the rooms change.
      const k = Math.exp(-dt * 7); x *= k; z *= k; face *= k; v = 0; at.multiplyScalar(k);
      if (Math.hypot(x, z) < .004 && Math.abs(face) < .01) settle();
    } else {
      const go = wish(dt, camYaw, busy), c = Math.cos(yaw), s = Math.sin(yaw);
      let want = 0, aim = face;
      if (go) {
        let gx = go[0] * c - go[1] * s, gz = go[0] * s + go[1] * c, rx = x * c - z * s, rz = x * s + z * c, n = 1; // in the room's directions
        aim = Math.atan2(go[0], go[1]);
        for (let i = 0; i < 3; i++) { // something ahead: walk along it
          const o = pushOut(room, rx + gx * .1, rz + gz * .1), l = Math.hypot(o.nx, o.nz);
          if (l < .004) break;
          const nx = o.nx / l, nz = o.nz / l, into = gx * nx + gz * nz;
          if (into >= 0) break;
          gx -= into * nx; gz -= into * nz; n = Math.hypot(gx, gz);
          if (n < .3) { n = 0; break; }
        }
        if (n) { aim = Math.atan2(gx * c + gz * s, -gx * s + gz * c); }
        want = SPEED * go[2] * Math.min(1, n);
      } else if (mode === 'back') aim = 0;
      else if (spot) { aim = spot[2]; const k = 1 - Math.exp(-dt * 4); x += (spot[0] - x) * k; z += (spot[1] - z) * k; }
      else if (faceTo !== null) aim = faceTo;
      const turn = wrap(aim - face);
      face = wrap(face + turn * (1 - Math.exp(-dt * 9)));
      want *= Math.max(0, Math.cos(turn)); // turn first, then go
      v += (want - v) * (1 - Math.exp(-dt * (want > v ? 7 : 10)));
      if (v < .01 && !want) v = 0;
      x += Math.sin(face) * v * dt; z += Math.cos(face) * v * dt;
      if (!spot) { // a big push (a use ended with the figure inside a prop, like under the rack) slides out instead of jumping
        const o = pushOut(room, x * c - z * s, x * s + z * c), nx = o.x * c + o.z * s, nz = -o.x * s + o.z * c, k = Math.hypot(nx - x, nz - z) > .06 ? 1 - Math.exp(-dt * 6) : 1;
        x += (nx - x) * k; z += (nz - z) * k;
      }
      if (mode === 'back' && !go) {
        x *= Math.exp(-dt * 6); z *= Math.exp(-dt * 6);
        if (Math.abs(face) < .02) settle();
      }
      const kf = 1 - Math.exp(-dt * 6);
      at.x += (x - at.x) * kf; at.z += (z - at.z) * kf;
      if (mode === 'home') at.set(0, 0, 0);
    }
    fig.position.set(x, 0, z); fig.rotation.y = face;

    // How far the feet have to carry the body this frame; turning on the spot takes small steps too.
    const step = mode === 'leave' ? 0 : Math.hypot(x - x0, z - z0) + Math.abs(wrap(face - f0)) * .16, now = step / Math.max(dt, .001);
    pace += (Math.min(1, now / SPEED) - pace) * (1 - Math.exp(-dt * 14));
    const on = now > .1;
    if (on && w < .02) { phase = DUTY; for (const k in feet) feet[k].up = true; }
    w += ((on ? 1 : 0) - w) * (1 - Math.exp(-dt * (on ? 10 : 6)));
    if (w < .004) w = 0;
    if (w) { const stride = mix(.5, 1.1, pace); phase = (phase + step / stride) % 1; gait(stride); }
  }
  function settle() { mode = 'home'; picked = false; x = z = face = v = idle = 0; at.set(0, 0, 0); fig.position.set(0, 0, 0); fig.rotation.y = 0; }
  function reset() { faceTo = null; spot = null; letGo(); picked = false; idle = 0; beat = 0; if (mode !== 'home') mode = 'leave'; }

  /* --- the walk cycle, worked out from where the feet are --- */
  const e = new THREE.Euler(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), p3 = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), X = new THREE.Vector3(1, 0, 0);
  const set = (n, a = 0, b = 0, c = 0) => pose[n].setFromEuler(e.set(a * D, b * D, c * D));
  function gait(stride) {
    const span = DUTY * stride, front = span * .45, mid = Math.cos(TAU * (phase - DUTY / 2)), swing = Math.cos(TAU * phase) * pace;
    hips.set(.018 * mid * pace, .968 + .018 * Math.cos(2 * TAU * (phase - DUTY / 2)) * pace, 0); // up over the standing leg, down between steps
    set('hips', 2 * pace, -6 * swing, 2.2 * mid * pace);
    set('spine', 2 * pace, 5 * swing, -2 * mid * pace); set('chest', -2, 7 * swing, -.6 * mid * pace);
    set('neck'); set('head', -1.5 * pace, -6 * swing, 0);
    for (const k in feet) {
      const f = feet[k], s = f.s, u = (phase + (s > 0 ? 0 : .5)) % 1, out = s > 0 ? swing : -swing; // out: 1 when this leg reaches forward
      // arms go against the legs; the elbow folds a little more in front
      set('sh' + k, 3 + 23 * out, 0, s * 15); set('el' + k, -20 + 11 * out, 0, 0); set('wr' + k);
      // the foot: planted on one spot of the floor, then swung to the next
      const fx = s * .09; let lz, lx = fx, lift = 0, tip;
      const c = Math.cos(face), n = Math.sin(face);
      if (u < DUTY) {
        const t = u / DUTY, plan = front - span * t;
        if (f.up) { f.up = false; f.ax = x + fx * c + plan * n; f.az = z - fx * n + plan * c; }
        const dx = f.ax - x, dz = f.az - z; let ox = dx * c - dz * n - fx, oz = dx * n + dz * c - plan; const o = Math.hypot(ox, oz);
        if (o > .1) { ox *= .1 / o; oz *= .1 / o; const gx = fx + ox, gz = plan + oz; f.ax = x + gx * c + gz * n; f.az = z - gx * n + gz * c; } // a sharp turn drags it along
        lx = fx + ox; lz = plan + oz; f.lz = lz; f.lx = lx;
        tip = (-15 * (1 - ease(t / .2)) + 36 * ease((t - .55) / .45)) * pace;
      } else {
        if (!f.up) f.up = true;
        const t = (u - DUTY) / (1 - DUTY), t2 = t * t, t3 = t2 * t, m = -stride * (1 - DUTY), from = f.lz || front - span;
        lz = (2 * t3 - 3 * t2 + 1) * from + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * front + (t3 - t2) * m; // leaves and lands at the floor's own speed
        lx = mix(f.lx ?? fx, fx, ease(t)); lift = .05 * Math.sin(Math.PI * t) * (.4 + .6 * pace);
        tip = (36 * (1 - ease(t / .7)) - 15 * ease((t - .45) / .55)) * pace;
      }
      // rolling over the heel or the toes moves the ankle
      const a = tip * D, py = tip > 0 ? -.04 : -.06, pz = tip > 0 ? .16 : -.05, ay = ANKLE + lift + py - (py * Math.cos(a) - pz * Math.sin(a)), az = lz + pz - (py * Math.sin(a) + pz * Math.cos(a));
      // two-bone reach from the hip to the ankle
      qi.copy(pose.hips).invert();
      p3.set(lx, ay, az).sub(hips).applyQuaternion(qi); p3.x -= s * .11; p3.y += .05;
      const L = clamp(p3.length(), .3, THIGH + SHIN - .002);
      pose['hp' + k].setFromUnitVectors(DOWN, p3.normalize()).multiply(q.setFromAxisAngle(X, -Math.acos((THIGH * THIGH + L * L - SHIN * SHIN) / (2 * THIGH * L))));
      pose['kn' + k].setFromAxisAngle(X, Math.PI - Math.acos((THIGH * THIGH + SHIN * SHIN - L * L) / (2 * THIGH * SHIN)));
      pose['an' + k].copy(pose.hips).multiply(pose['hp' + k]).multiply(pose['kn' + k]).invert().multiply(q.setFromEuler(e.set(a, s * 5 * D, 0)));
    }
  }
  // Lay the walk over the pose that app.js just set.
  function after() {
    if (!w) return;
    laid = true; keptHips.copy(J.hips.position);
    const k = ease(w);
    for (const n of JOINTS) { kept[n].copy(J[n].quaternion); J[n].quaternion.slerp(pose[n], k); }
    J.hips.position.lerp(hips, k);
  }

  return {
    before, after, reset, at, hint,
    // face: turn to this world angle. place: [x, z, angle] in world coordinates to step onto, or null.
    use(face, place = null) { if (mode === 'home' || mode === 'leave') { mode = 'free'; picked = false; } idle = 0; beat = 0; faceTo = face; spot = place; },
    unuse() { faceTo = null; spot = null; },
    get spot() { return !!spot; },
    get rest() { return (mode === 'free' || mode === 'back') && !picked; }, // stand relaxed instead of playing the room's scene
    get moving() { return v > .15; },
    get away() { return mode !== 'home'; },
  };
}
