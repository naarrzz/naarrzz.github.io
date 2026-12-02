// Play: a small optional control to hold a pose and (on desktop) make the head follow the cursor.
// app.js hands in the rig; this file owns the UI, the held pose and the look maths.
const NAMES = [ // [POSE key, button label]
  ['frontDouble', 'Front double biceps'], ['latSpread', 'Front lat spread'], ['sideChest', 'Side chest'],
  ['backDouble', 'Back double biceps'], ['backLat', 'Back lat spread'], ['absThigh', 'Abs and thigh'],
  ['mostMuscular', 'Most muscular'], ['arnold', 'Three-quarter twist'], ['victory', 'Classic pose'],
  ['relaxed', 'Relaxed'], ['handsHips', 'Hands on hips'], ['wave', 'Wave'], ['pointing', 'Pointing'],
  ['thinking', 'Thinking'], ['watch', 'Check the time'], ['onCall', 'On a call'], ['typing', 'Typing'],
];
const STYLE = `
.play { position: fixed; z-index: 4; bottom: 22px; left: var(--mid, 50%); width: 0; height: 36px; } /* a point in the middle of the free strip between the two cards */
.play-pill { position: absolute; right: 46px; bottom: 0; padding: 3px; border-radius: 99px; }
.play-btn { display: block; height: 30px; padding: 0 16px; border: 0; border-radius: 99px; font: 600 13px/1 var(--font, system-ui); color: var(--ink, inherit); background: transparent; cursor: pointer; }
.play-btn:hover { background: rgba(128,128,128,.18); }
.play-btn[aria-expanded="true"] { background: rgba(128,128,128,.22); }
.play-btn.glass { background: transparent; }
.play-menu { --w: clamp(250px, calc(var(--gap, 380px) - 24px), 440px); position: absolute; bottom: 46px; left: calc(var(--w) / -2); width: var(--w); padding: 12px; border-radius: 22px; display: none; }
.play.open .play-menu { display: block; }
.play-menu h3 { margin: 0 0 8px; font: 500 11px var(--mono, monospace); letter-spacing: .04em; text-transform: uppercase; color: var(--faint, #888); }
.play-grid { display: flex; flex-wrap: wrap; gap: 6px; max-height: 122px; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(128,128,128,.5) transparent; } /* low, so the figure stays in view; the last row is cut to show there is more */
.play-grid button { border: 0; border-radius: 99px; padding: 8px 12px; font: 600 12.5px/1.1 var(--font, system-ui); color: var(--ink, inherit); background: rgba(128,128,128,.16); cursor: pointer; }
.play-grid button:hover { background: rgba(128,128,128,.28); }
.play-grid button[aria-pressed="true"] { background: var(--ink, #111); color: var(--page, #fff); }
.play-grid button.normal { background: transparent; box-shadow: inset 0 0 0 1px rgba(128,128,128,.4); }
.play-note { margin: 10px 2px 0; font: 500 11.5px/1.35 var(--font, system-ui); color: var(--soft, #777); }
body.plain .play { display: none; }
@media (max-width: 980px) {
  .play { position: absolute; z-index: 5; bottom: auto; left: auto; right: max(14px, var(--side, 0px)); top: calc(var(--stage, 40svh) - 58px); }
  .play-pill { right: 0; left: auto; }
  .play-btn { height: 36px; }
  .play-grid { max-height: none; overflow: visible; }
  .play-menu { bottom: auto; left: auto; right: 0; top: 50px; width: min(360px, calc(100vw - 28px)); }
  .play-note.desk { display: none; }
}
`;

export function createPlay({ THREE, POSE, J, camera, canvas, isPhone, D, onPick }) {
  const st = { open: false, held: null };
  const mouse = { x: 0, y: 0, seen: false };
  const off = { yaw: 0, pitch: 0 }; // smoothed head offset
  const saved = {}; // the quaternions before our offset, so applyPose's slerp does not feed on it
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Vector3();

  const css = document.createElement('style'); css.textContent = STYLE; document.head.append(css);
  const root = document.createElement('div'); root.className = 'play';
  root.innerHTML = `<div class="play-menu glass" id="play-menu" role="group" aria-label="Pose buttons"><h3>Pick a pose</h3><div class="play-grid"></div>
    <p class="play-note desk">Your cursor moves the head too.</p></div>
    <div class="play-pill glass"><button type="button" class="play-btn" aria-expanded="false" aria-controls="play-menu">Play</button></div>`;
  document.body.append(root);
  const btn = root.querySelector('.play-btn'), grid = root.querySelector('.play-grid');
  const buttons = new Map();
  for (const [key, label] of NAMES) {
    if (!POSE[key]) continue;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => pick(key)); grid.append(b); buttons.set(key, b);
  }
  const back = document.createElement('button'); back.type = 'button'; back.className = 'normal'; back.textContent = 'Back to normal';
  back.addEventListener('click', () => { release(); window.dispatchEvent(new CustomEvent('figure:normal')); }); // play-walk.js sends the figure home
  grid.append(back);

  function mark() { for (const [k, b] of buttons) b.setAttribute('aria-pressed', String(k === st.held)); }
  function pick(key) { st.held = key; mark(); window.dispatchEvent(new CustomEvent('figure:pose')); if (onPick) onPick(key); }
  function release() { st.held = null; mark(); }
  btn.addEventListener('click', () => { st.open = !st.open; root.classList.toggle('open', st.open); document.body.classList.toggle('play-open', st.open); /* shows the joystick, see play-walk.js */ btn.setAttribute('aria-expanded', String(st.open)); });
  window.addEventListener('figure:move', release); // the walking session takes over
  addEventListener('pointermove', ev => {
    if (ev.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    mouse.x = (ev.clientX - r.left) / r.width * 2 - 1; mouse.y = -((ev.clientY - r.top) / r.height * 2 - 1); mouse.seen = true;
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && st.open) btn.click(); });

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const parts = [['chest', .15], ['neck', .35], ['head', .5]]; // share of the turn each joint takes

  // Call right before applyPose: take our offset back off so the pose blend starts from the clean pose.
  function unlook() { for (const n in saved) J[n].quaternion.copy(saved[n]); }

  // Call right after applyPose and before the world matrices update. Turns the chest, neck and head toward the cursor.
  function look(dt, reduced) {
    const on = st.open && !isPhone() && mouse.seen;
    let ty = 0, tp = 0;
    if (on) {
      J.chest.updateWorldMatrix(true, true);
      // a point on the cursor's ray, between the camera and the figure, so a centred cursor means "look at me"
      J.head.getWorldPosition(w);
      const dist = camera.position.distanceTo(w) * .6;
      m.set(mouse.x, mouse.y, .5).unproject(camera).sub(camera.position).normalize().multiplyScalar(dist).add(camera.position);
      // the pose's own head turn, so the head ends up pointing at the target, not turned that far more
      const cur = (n, a) => { e.setFromQuaternion(J[n].quaternion, 'XYZ'); return e[a]; };
      const poseYaw = cur('neck', 'y') + cur('head', 'y'), posePitch = cur('neck', 'x') + cur('head', 'x');
      J.neck.parent.worldToLocal(v.copy(m)); // chest space: +z is the way the figure faces, whatever the camera does
      const hy = J.neck.position.y + J.head.position.y;
      const yaw = Math.atan2(v.x, v.z), pitch = Math.atan2(v.y - hy, Math.hypot(v.x, v.z));
      const a = Math.abs(yaw), lim = 75 * D, fade = a < lim ? 1 : clamp(1 - (a - lim) / (65 * D), 0, 1); // target behind the figure: ease back to neutral
      ty = clamp(yaw, -lim, lim) * fade - poseYaw * fade;
      tp = (-clamp(pitch, -25 * D, 22 * D) - posePitch) * fade; // negative x looks up
      ty = clamp(ty, -80 * D, 80 * D); tp = clamp(tp, -35 * D, 30 * D);
    }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
    off.yaw += (ty - off.yaw) * k; off.pitch += (tp - off.pitch) * k;
    for (const n in saved) delete saved[n];
    if (Math.abs(off.yaw) + Math.abs(off.pitch) < 1e-4) return;
    for (const [n, s] of parts) {
      saved[n] = J[n].quaternion.clone();
      e.set(off.pitch * s * (n === 'chest' ? .5 : 1), off.yaw * s, 0, 'XYZ'); q.setFromEuler(e);
      J[n].quaternion.premultiply(q); // offset in the parent's frame
    }
  }

  return { get held() { return st.held; }, get label() { return (NAMES.find(n => n[0] === st.held) || [])[1] || ''; }, release, unlook, look };
}
