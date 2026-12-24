// Pose lab: a jointed figure on a 3D stage, drawn the way Flex and Count draws a body
// (bones and joints). Each section of the site gives it a pose and its own 3D world.
import * as THREE from './vendor/three.module.min.js';
import { createPlay } from './play-pose.js?v=6';
import { makeWalk, setSolid } from './play-walk.js?v=11';

const D = Math.PI / 180;
const $ = (s, el = document) => el.querySelector(s);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const SECTIONS = [
  { id: 'about', label: 'How I work', short: 'About', sub: 'start here' },
  { id: 'pera', label: 'Punla', short: 'Punla', sub: 'punla.app', c: '#2F9A5A', video: 'media/punla.mp4?v=3',
    marks: [[0, 'Bank emails become entries'], [12, 'Investments update by themselves'], [27.4, 'Or just type one line']] },
  { id: 'timelog', label: 'Time Log', short: 'Time Log', sub: 'daily use', c: '#0A84FF', video: 'media/timelog.mp4' },
  { id: 'flex', label: 'Flex and Count', short: 'Flex & Count', sub: 'live', c: '#FF2A2F', video: 'media/flex.mp4' },
  { id: 'tanod', label: 'TANOD', short: 'TANOD', sub: 'thesis', c: '#FF453A' },
  { id: 'hq', label: 'LifeOS HQ', short: 'HQ', sub: 'daily use', c: '#BF5AF2' },
  { id: 'ops', label: 'Supplement ops agent', short: 'Ops agent', sub: 'built', c: '#34C759' },
  { id: 'coaching', label: 'Coaching page', short: 'Coaching', sub: 'live', c: '#D93D1A', video: 'media/coaching.mp4' },
  { id: 'posing', label: 'Posing coach', short: 'Posing', sub: 'soon' },
  { id: 'experience', label: 'Experience and skills', short: 'Experience', sub: 'consultant' },
  { id: 'ask', label: 'Ask me anything', short: 'Ask', sub: 'type a question', c: '#30D158' },
  { id: 'contact', label: 'Contact', short: 'Contact', sub: 'say hi' },
];
const byId = Object.fromEntries(SECTIONS.map(s => [s.id, s]));

/* ---------------- navigation ---------------- */
const rail = $('.rail'), dock = $('.dock'), panel = $('#panel');
let current = 'about';

{
  const thumb = document.createElement('span'); thumb.className = 'thumb'; rail.append(thumb);
  for (const s of SECTIONS) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.go = s.id;
    b.innerHTML = `<i style="${s.c ? `--c:${s.c}` : ''}"></i>${s.label}<small>${s.sub}</small>`;
    rail.append(b);
  }
}

/* ---------------- phones: tab bar, project cards, short project pages ---------------- */
const PROJECTS = SECTIONS.filter(s => !['about', 'experience', 'ask', 'contact'].includes(s.id));
const isProject = id => PROJECTS.some(s => s.id === id);
const cards = $('#work');
const ICON = {
  home: '<path d="M4 11 12 4l8 7v8.5h-5.5V14h-5v5.5H4z"/>',
  work: '<rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/>',
  ask: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m7 9.5 3 2.5-3 2.5M12.5 15H17"/>',
  contact: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>',
};
const TABS = [['home', 'Home'], ['work', 'Projects'], ['ask', 'Ask'], ['contact', 'Contact']];
dock.innerHTML = '<span class="thumb"></span>' + TABS.map(([k, label]) => `<button type="button" data-tab="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${label}</button>`).join('');

{
  const card = s => `<button type="button" class="card" data-go="${s.id}" style="${s.c ? `--c:${s.c}` : ''}"><i></i><span><b>${s.label}</b><small>${$(`#${s.id} .tag`).textContent}</small></span><em>${s.sub}</em></button>`;
  // One card per role; each opens the Experience page at that role.
  const job = (h, i) => `<button type="button" class="card" data-go="experience" data-role="${i}"><i></i><span><b>${h.textContent}</b><small>${h.nextElementSibling.textContent}</small></span></button>`;
  cards.innerHTML = `<h2>Projects</h2>${PROJECTS.map(card).join('')}<h2>Experience</h2>${[...document.querySelectorAll('#experience h2')].map(job).join('')}`;
  PROJECTS.forEach((s, i) => {
    const sec = $('#' + s.id);
    // Group each heading with its text, so phones can show Problem and Result first and fold the rest.
    for (const h of [...sec.querySelectorAll('h3')]) {
      const part = document.createElement('div');
      part.className = 'part ' + h.textContent.split(' ')[0].toLowerCase();
      h.before(part);
      let n = h;
      do { const next = n.nextElementSibling; part.append(n); n = next; } while (n && n.tagName !== 'H3');
    }
    if ($('.part', sec)) {
      sec.classList.add('folds');
      const more = document.createElement('button');
      more.type = 'button'; more.className = 'more'; more.textContent = 'Read the full story'; more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', () => { const on = sec.classList.toggle('open'); more.setAttribute('aria-expanded', on); more.textContent = on ? 'Show less' : 'Read the full story'; holdNext(); if (!on) more.scrollIntoView({ block: 'center' }); });
      sec.append(more);
    }
    const nx = PROJECTS[i + 1] || byId.experience, b = document.createElement('button');
    b.type = 'button'; b.className = 'next'; b.dataset.go = nx.id; if (nx.c) b.style.setProperty('--c', nx.c);
    b.innerHTML = `<small>${isProject(nx.id) ? 'Next project' : 'Up next'}</small><b>${nx.label}</b><em>${reduceMotion ? 'Tap to open' : 'Keep scrolling, or tap to open'}</em><i></i>`;
    sec.append(b);
  });
}

// Keep scrolling past the end of a project and the next one opens by itself.
// Only a scroll that starts with the next card in view can open it, so one fast flick down the page stops at the card.
let nextTimer = 0, nextHold = 0, nextP = 0, armed = false, touchY = 0, lastMove = 0;
function stopNext() { clearTimeout(nextTimer); nextTimer = 0; $('.next.filling')?.classList.remove('filling'); }
function holdNext(ms = 900) { stopNext(); nextHold = performance.now() + ms; nextP = 0; armed = false; }
function syncNext(pushed) {
  const b = isPhone() && isProject(current) && !reduceMotion && !document.body.classList.contains('plain') && $(`#${current} .next`);
  if (!b) return;
  const max = document.documentElement.scrollHeight - innerHeight, left = max - scrollY, run = Math.min(160, max);
  nextP = Math.max(0, Math.min(1, 1 - left / run));
  if (left > 6) { stopNext(); return; }
  if (nextTimer || !(armed || pushed) || performance.now() < nextHold) return;
  // The bar fills only now, at the end of the page, so people see it happen. Scrolling back up empties it and cancels.
  b.classList.add('filling');
  nextTimer = setTimeout(() => { nextTimer = 0; go(b.dataset.go, { replace: true }); }, 1000); // .next.filling in style.css takes .9s
}
// A new scroll is a finger going down, or the wheel after a pause. Scroll events don't count: a slow phone leaves gaps in them.
addEventListener('touchstart', e => { touchY = e.touches[0].clientY; armed = nextP > .3; }, { passive: true });
addEventListener('touchmove', e => { if (armed && touchY - e.touches[0].clientY > 24) syncNext(true); }, { passive: true });
addEventListener('wheel', e => { const t = performance.now(); if (t - lastMove > 250) armed = nextP > .3; lastMove = t; if (armed && e.deltaY > 0) syncNext(true); }, { passive: true });

/* The menu at the top right: every project, one tap away. */
const menu = $('#menu'), menuBtn = $('#btn-menu');
menu.innerHTML = [...PROJECTS, { ...byId.experience, label: 'Experience', sub: '' }].map(s => `<button type="button" data-go="${s.id}" style="${s.c ? `--c:${s.c}` : ''}"><i></i>${s.label}<small>${s.sub}</small></button>`).join('');
function toggleMenu(on) { menu.classList.toggle('open', on); menuBtn.setAttribute('aria-expanded', on); }
menuBtn.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')));
document.addEventListener('click', e => { if (!e.target.closest('#btn-menu')) toggleMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { toggleMenu(false); menuBtn.focus(); } });

// Which tab is lit: on Home it follows the scroll, inside a project it stays on Projects.
function currentTab() {
  if (current === 'contact' || current === 'ask') return current;
  if (isProject(current)) return 'work';
  if (current === 'experience') return 'home';
  const r = cards.getBoundingClientRect();
  return r.top < innerHeight * .4 && r.bottom > innerHeight * .4 ? 'work' : 'home';
}
let litTab = '';
function syncDock(force) {
  const k = currentTab();
  if (k === litTab && !force) return;
  litTab = k;
  for (const b of dock.querySelectorAll('[data-tab]')) b.setAttribute('aria-current', b.dataset.tab === k);
  moveThumb(dock, $(`[data-tab="${k}"]`, dock));
}
const workY = () => cards.getBoundingClientRect().top + scrollY - 28;
let homeY = 0; // where Home was scrolled to, so Back returns to the same card
addEventListener('scroll', () => {
  if (!isPhone()) return;
  syncDock(); syncNext();
}, { passive: true });
dock.addEventListener('click', e => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  const k = b.dataset.tab, smooth = reduceMotion ? 'auto' : 'smooth';
  if (byId[k]) go(k);
  else if (current === 'about') scrollTo({ top: k === 'work' ? workY() : 0, behavior: smooth });
  else { homeY = 0; go('about'); if (k === 'work') scrollTo(0, workY()); }
});
$('#btn-back').addEventListener('click', () => go('about'));

function moveThumb(root, b = $(`[data-go="${current}"]`, root)) {
  const t = $('.thumb', root);
  if (!b || !b.offsetWidth) return;
  t.style.width = b.offsetWidth + 'px'; t.style.height = b.offsetHeight + 'px';
  t.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
}

function go(id, { push = true, scroll = true, replace = false } = {}) {
  if (!byId[id]) id = 'about';
  const phone = isPhone() && !document.body.classList.contains('plain'), moved = id !== current;
  if (phone && moved && current === 'about') homeY = scrollY;
  current = id; holdNext();
  document.body.dataset.s = id;
  for (const sec of panel.querySelectorAll('section')) sec.classList.toggle('on', sec.id === id);
  for (const b of document.querySelectorAll('[data-go]')) b.setAttribute('aria-current', b.dataset.go === id);
  $('#btn-back span').textContent = isProject(id) ? 'Projects' : 'Home';
  $('.panel-scroll').scrollTop = 0;
  if (scroll && phone) scrollTo(0, id === 'about' && moved ? homeY : 0);
  moveThumb(rail); syncDock(true);
  // On phones each page is a real history step, so the swipe-back gesture works.
  if (push) history[phone && moved && !replace ? 'pushState' : 'replaceState'](null, '', id === 'about' ? location.pathname + location.search : '#/' + id);
  stage.enter(id === 'ask' ? 'tanod' : id); // Ask borrows the security room
}
// Low-end device: few cores or little memory (the same numbers the Ask check shows), Save-Data on, or ?lite in the address.
// Not by cores on Apple devices: Safari reports 4 even on a smooth iPhone 11, so there the frame-rate watch decides.
const LITE = (() => {
  const n = navigator.hardwareConcurrency || 8, m = navigator.deviceMemory || 8;
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  return (!apple && n <= 4) || m <= 3 || !!(navigator.connection && navigator.connection.saveData) || /[?&]lite\b/.test(location.search);
})();
const isPhone = () => innerWidth <= 980; // the same width as the phone block in style.css and play-pose.js

document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (!b) return;
  e.preventDefault();
  if (document.body.classList.contains('plain')) { togglePlain(false); }
  go(b.dataset.go);
  if (+b.dataset.role) scrollTo(0, document.querySelectorAll('#experience h2')[b.dataset.role].getBoundingClientRect().top + scrollY - 120);
});
const fromHash = () => location.hash.replace(/^#\/?/, '');
addEventListener('hashchange', () => go(fromHash(), { push: false }));
addEventListener('keydown', e => {
  if (e.target.closest('input, textarea, summary') || e.metaKey || e.ctrlKey || e.altKey) return;
  const i = SECTIONS.findIndex(s => s.id === current);
  if (isPhone() && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) return; // the whole page scrolls there
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { go(SECTIONS[(i + 1) % SECTIONS.length].id); e.preventDefault(); }
  if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { go(SECTIONS[(i + SECTIONS.length - 1) % SECTIONS.length].id); e.preventDefault(); }
});

/* ---------------- Ask: the visitor check ----------------
   The visitor types a question, and before any answer the terminal lists what any site can read from a browser.
   The check runs once, on the first question. IP, city and provider need an outside lookup (geojs.io). The page says there is one but doesn't name it.
   Then the question goes to the Ask Worker (ask-worker/ in this repo, Gemini 4 Hydrogen) and the answer shows here. Nothing is stored.
   If the Worker can't answer, the visitor is pointed to the prewritten answers and Contact. */
{
  const box = $('#scan'), lesson = $('#lesson');
  lesson.hidden = true;
  box.className = 'term';
  box.innerHTML = `<form class="term-ask"><label for="ask-q">What do you want to ask?</label>
      <div><span aria-hidden="true">&gt;</span><input id="ask-q" type="text" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="type your question"><button type="submit">Ask</button></div></form>
    <div class="term-log" role="log" aria-label="Answer"></div>
    <p>An AI answers from what's on this site. I don't save your questions.</p>`;
  const form = $('form', box), input = $('input', box), foot = $('p', box), label = $('label', box);
  const ASK_URL = 'https://ask.narzangelo.com/';
  const history = [];
  let checked = false;
  const log = $('.term-log', box);
  const wait = ms => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
  const line = (text, cls = '') => { const p = document.createElement('div'); p.className = cls; p.textContent = text; log.append(p); return p; };
  // The waiting line: a terminal spinner plus a status that changes the longer the answer takes.
  function thinking() {
    const p = line('', 'dim think'), spin = document.createElement('span'), text = document.createElement('span');
    spin.setAttribute('aria-hidden', 'true'); p.append(spin, text);
    const frames = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'; let f = 0;
    spin.textContent = reduceMotion ? '…' : frames[0];
    const steps = [[0, 'thinking'], [4000, 'reading my projects'], [12000, 'still thinking, almost there'], [25000, 'taking longer than usual, hang on']];
    const timers = steps.map(([ms, t]) => setTimeout(() => { text.textContent = t; }, ms));
    const spinner = reduceMotion ? 0 : setInterval(() => { spin.textContent = frames[f = (f + 1) % frames.length]; }, 90);
    return () => { timers.forEach(clearTimeout); clearInterval(spinner); p.remove(); };
  }
  const row = (k, v) => { const p = line('', 'row'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = k; b.textContent = v; p.append(a, b); };

  // Where the visit came from: the linking site, if the browser passes it on, or the app whose browser this is.
  function source() {
    try { if (document.referrer && new URL(document.referrer).origin !== location.origin) return new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
    const app = [[/Instagram/, 'Instagram'], [/FBAN|FBAV/, 'Facebook'], [/LinkedInApp/, 'LinkedIn'], [/TikTok|musical_ly|Bytedance/i, 'TikTok']].find(([re]) => re.test(navigator.userAgent));
    return app ? `the ${app[1]} app` : 'direct link';
  }
  function device() {
    const ua = navigator.userAgent;
    const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'unknown';
    const br = /FBAN|FBAV|Instagram/.test(ua) ? 'in-app browser' : /Edg|EdgiOS/.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome or similar' : /Safari/.test(ua) ? 'Safari' : 'unknown';
    return [os, br];
  }
  async function lookup() {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 6000);
    try {
      const r = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; } finally { clearTimeout(t); }
  }
  async function answer(question) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 50000); // the Worker tries three models, up to 42 s in all
    try {
      const r = await fetch(ASK_URL, { method: 'POST', signal: stop.signal, credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, history: history.slice(-6) }) });
      const j = await r.json().catch(() => ({}));
      return r.ok && j.answer ? j.answer : r.status === 429 ? 'slow' : null;
    } catch (e) { return null; } finally { clearTimeout(t); }
  }
  async function reply(question, pending) {
    const done = thinking(), a = await pending;
    done();
    if (a && a !== 'slow') {
      line(a, 'ai');
      history.push({ role: 'user', text: question }, { role: 'model', text: a });
    } else line(a === 'slow' ? 'too many questions in a minute. give it a moment and try again.' : "I can't answer right now. check the common questions below or message me from Contact.", 'dim');
    label.textContent = 'Ask something else';
    log.after(form); // follow-ups type below the answer, not above the log
    input.value = '';
    form.hidden = false;
  }
  async function run(question) {
    const pending = answer(question);
    if (checked) {
      line('> ' + question, 'cmd');
      return reply(question, pending);
    }
    checked = true;
    const asked = lookup();
    line('> ' + question, 'cmd');
    const think = line('thinking...', 'dim');
    await wait(1600);
    think.textContent = 'wait. before I answer, look at what I already know about you.';
    think.className = 'warn';
    await wait(1400);
    const [os, br] = device(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'hidden';
    const n = navigator.hardwareConcurrency;
    line('your browser told me:', 'dim');
    for (const [k, v] of [
      ['device', os + (n ? `, ${n} cores` : '')], ['browser', br], ['screen', `${screen.width} × ${screen.height}`],
      ['language', navigator.language || 'hidden'], ['time zone', tz],
      ['your time', new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })],
      ['came from', source()],
    ]) { await wait(330); row(k, v); }
    await wait(450);
    const note = line('your connection told me:', 'dim');
    const geo = await asked;
    if (geo && geo.ip) {
      for (const [k, v] of [
        ['ip address', geo.ip],
        ['near', [...new Set([geo.city, geo.region, geo.country])].filter(Boolean).join(', ') || 'unknown'],
        ['provider', (geo.organization_name || geo.organization || 'unknown').replace(/^AS\d+\s+/, '')],
      ]) { await wait(450); row(k, v); }
    } else note.textContent = 'ip lookup: no answer. your browser or network may have blocked it.';
    await wait(600);
    line('no permission pop-up. every site can ask for this.', 'warn');
    line('you only typed a question. nothing saved.', 'ok');
    await wait(900);
    line('now, your question:', 'dim');
    foot.textContent = "An AI answers from what's on this site. Your IP address, city and provider come from a separate lookup service, which never sees your question. I don't save any of it.";
    lesson.hidden = false;
    await reply(question, pending);
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const question = input.value.trim();
    if (!question || form.hidden) return;
    input.blur(); form.hidden = true;
    run(question);
  });
}

/* ---------------- theme and quick view ---------------- */
const root = document.documentElement;
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches;
$('#btn-theme').addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = isDark() ? '#0b0b0d' : '#e9e9ee'; // the phone's status bar follows the button too
  try { localStorage.setItem('narz-theme', root.dataset.theme); } catch (e) {}
  stage.theme();
});
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => stage.theme());

function togglePlain(on = !document.body.classList.contains('plain')) {
  document.body.classList.toggle('plain', on);
  $('#btn-plain').textContent = on ? 'Pose lab' : 'Quick view';
  scrollTo(0, 0);
  stage.resize();
  if (!on) { moveThumb(rail); syncDock(true); }
}
$('#btn-plain').addEventListener('click', () => togglePlain());

// The light inside each glass surface follows the pointer.
addEventListener('pointermove', e => {
  for (const g of document.querySelectorAll('.glass')) {
    const r = g.getBoundingClientRect();
    if (e.clientX < r.left - 200 || e.clientX > r.right + 200 || e.clientY < r.top - 200 || e.clientY > r.bottom + 200) continue;
    g.style.setProperty('--x', (e.clientX - r.left) + 'px'); g.style.setProperty('--y', (e.clientY - r.top) + 'px');
  }
}, { passive: true });

/* ---------------- the stage ---------------- */
const stage = makeStage();
go(fromHash() || 'about', { push: false, scroll: false });
if (isPhone()) { history.scrollRestoration = 'manual'; requestAnimationFrame(() => scrollTo(0, 0)); }
addEventListener('resize', () => { stage.resize(); moveThumb(rail); syncDock(true); });

/* iOS Safari can lose track of the screen (WebKit bug 297779): the page scrolls, but every fixed layer rides up with it and the
   tab bar ends up mid-screen. An empty fixed probe shows where Safari really puts bottom: 0, and .adrift moves the layers back.
   Small gaps are the toolbar folding, and zoom moves the view on purpose, so both are left alone. */
if (window.visualViewport) {
  const vv = visualViewport, root = document.documentElement, probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;bottom:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  let queued = false;
  const seat = () => {
    queued = false;
    const gap = isPhone() && Math.abs(vv.scale - 1) < .01 ? Math.round(vv.offsetTop + vv.height - probe.getBoundingClientRect().bottom) : 0;
    root.classList.toggle('adrift', gap > 60);
    if (gap > 60) root.style.setProperty('--adrift', gap + 'px'); else root.style.removeProperty('--adrift');
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(seat); } };
  for (const e of ['scroll', 'resize']) { vv.addEventListener(e, queue); addEventListener(e, queue, { passive: true }); }
  addEventListener('scrollend', queue);
  addEventListener('pageshow', queue);
}

function makeStage() {
  const canvas = $('#stage');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !LITE, powerPreference: 'high-performance' });
  } catch (e) {
    // No WebGL: the site still works as a plain page.
    document.body.classList.add('plain'); $('#btn-plain').hidden = true;
    return { enter() {}, theme() {}, resize() {} };
  }
  // Graphics level: 0 full, then each step down is cheaper (see gfx() below). Low-end phones start lower, and any device
  // that can't hold the frame rate steps down by itself. The level is kept for the visit, so the next page starts there.
  let gfxLevel = LITE ? 1 : 0; try { gfxLevel = Math.max(gfxLevel, Math.min(5, +sessionStorage.getItem('narz-gfx') || 0)); } catch (e) {}
  const perf = { t: 0, n: 0, wait: 3, slow: 0 };
  const ratioFor = l => Math.min(devicePixelRatio, [2, 1.5, 1.25, 1, 1, .8][l]);
  renderer.setPixelRatio(ratioFor(gfxLevel));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = LITE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x3a3a48, 1.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e6, 3.2); key.position.set(2.6, 5.2, 3.8); scene.add(key);
  key.castShadow = gfxLevel < 4; { const sm = LITE ? 512 : innerWidth <= 820 ? 1024 : 2048; key.shadow.mapSize.set(sm, sm); }
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3, near: .5, far: 16 }); key.shadow.bias = -.0005; key.shadow.normalBias = .03; key.shadow.radius = 5;
  const rimLight = new THREE.DirectionalLight(0x9fc4ff, 1.6); rimLight.position.set(-3, 3.2, -4); scene.add(rimLight);
  // Reflections: a small studio, baked once, so metal, glass and oiled skin have something to mirror.
  {
    const env = new THREE.Scene(), eb = new THREE.BoxGeometry(1, 1, 1);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x20222a, side: THREE.BackSide })); env.add(wall);
    const panel = (c, i, x, y, z, w, h, d) => { const m = new THREE.Mesh(eb, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.scale.set(w, h, d); env.add(m); };
    panel(0xffffff, 9, 0, 5.8, 0, 8, .2, 5); panel(0xfff0dc, 6, 6, 2, 5, .2, 5, 4); panel(0xbcd4ff, 4, -7, 2, -3, .2, 6, 5); panel(0xffffff, 3, 0, 1, 9.5, 9, 3, .2); panel(0x6a5a4a, 1, 0, -5.8, 0, 20, .2, 20);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .03).texture; scene.environmentIntensity = .55; pm.dispose();
  }

  // Grayscale detail textures, drawn once on a canvas; the material's color tints them.
  const texCache = {};
  function tex(kind, rep = 1) {
    const k = kind + rep; if (texCache[k]) return texCache[k];
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    const R = (i) => { const v = Math.sin(i * 127.1 + kind.length * 31.7) * 43758.5453; return v - Math.floor(v); };
    const g = v => `rgb(${v},${v},${v})`;
    x.fillStyle = g(214); x.fillRect(0, 0, 512, 512);
    const speck = (n, a, lo, hi, sz = 2) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${R(i * 3) > .5 ? hi : lo},${R(i * 3) > .5 ? hi : lo},${R(i * 3) > .5 ? hi : lo},${a})`; x.fillRect(R(i) * 512, R(i + .5) * 512, 1 + R(i + .2) * sz, 1 + R(i + .7) * sz); } };
    const blotch = (n, a) => { for (let i = 0; i < n; i++) { const r = 30 + R(i + 9) * 90, px = R(i + 1) * 512, py = R(i + 2) * 512, gr = x.createRadialGradient(px, py, 0, px, py, r), v = R(i + 3) > .5 ? 255 : 90; gr.addColorStop(0, `rgba(${v},${v},${v},${a})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2); } };
    if (kind === 'wood') { // planks with grain
      for (let r = 0; r < 8; r++) { const off = (r % 2) * 128 + R(r) * 60; for (let cx = -1; cx < 3; cx++) { const v = 170 + R(r * 7 + cx) * 70; x.fillStyle = g(v | 0); x.fillRect(cx * 256 + off, r * 64, 254, 62); } for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(60,60,60,${.05 + R(r * 40 + i) * .1})`; x.fillRect(0, r * 64 + R(r * 9 + i) * 62, 512, 1); } x.fillStyle = g(70); x.fillRect(0, r * 64 + 62, 512, 2); }
      for (let r = 0; r < 8; r++) { const off = (r % 2) * 128 + R(r) * 60; x.fillStyle = g(70); for (let cx = -1; cx < 3; cx++) x.fillRect(cx * 256 + off + 254, r * 64, 2, 62); }
    } else if (kind === 'rubber') { x.fillStyle = g(190); x.fillRect(0, 0, 512, 512); speck(5200, .5, 40, 255, 2); x.fillStyle = g(60); for (const v of [0, 255]) { x.fillRect(v, 0, 3, 512); x.fillRect(0, v, 512, 3); }
    } else if (kind === 'tile') { blotch(14, .1); speck(1500, .12, 120, 255, 2); x.fillStyle = g(92); for (const v of [0, 255]) { x.fillRect(v, 0, 4, 512); x.fillRect(0, v, 512, 4); } x.fillStyle = g(250); for (const v of [4, 259]) { x.fillRect(v, 4, 1, 251); x.fillRect(4, v, 251, 1); } for (const [px, py] of [[20, 20], [236, 20], [20, 236], [236, 236], [276, 276], [492, 276], [276, 492], [492, 492], [276, 20], [492, 20], [276, 236], [492, 236], [20, 276], [236, 276], [20, 492], [236, 492]]) { x.fillStyle = g(120); x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); }
    } else if (kind === 'concrete') { blotch(40, .16); speck(4200, .16, 70, 255, 2); x.strokeStyle = 'rgba(70,70,70,.5)'; x.lineWidth = 1; for (let i = 0; i < 4; i++) { x.beginPath(); let px = R(i + 50) * 512, py = R(i + 60) * 512; x.moveTo(px, py); for (let j = 0; j < 7; j++) { px += (R(i * 9 + j) - .5) * 90; py += R(i * 5 + j) * 50; x.lineTo(px, py); } x.stroke(); }
    } else if (kind === 'plaster') { blotch(26, .08); speck(2600, .07, 150, 255, 2);
    } else if (kind === 'stage') { x.fillStyle = g(225); x.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) { x.fillStyle = g(120); x.fillRect(i * 32, 0, 1, 512); } for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,255,255,${R(i) * .16})`; x.fillRect(R(i + 4) * 512, R(i + 8) * 512, 30 + R(i + 2) * 120, 1); }
    } else if (kind === 'brick') { x.fillStyle = g(120); x.fillRect(0, 0, 512, 512); for (let r = 0; r < 16; r++) for (let cx = -1; cx < 8; cx++) { x.fillStyle = g((175 + R(r * 13 + cx) * 70) | 0); x.fillRect(cx * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } speck(2500, .12, 60, 255, 2);
    } else if (kind === 'metal') { x.fillStyle = g(215); x.fillRect(0, 0, 512, 512); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${R(i) > .5 ? 255 : 90},${R(i) > .5 ? 255 : 90},${R(i) > .5 ? 255 : 90},${.05 + R(i + 1) * .08})`; x.fillRect(0, R(i + 2) * 512, 512, 1); }
    } else if (kind === 'velvet') { for (let i = 0; i < 512; i += 2) { const v = 150 + Math.sin(i * .09) * 70 + R(i) * 30; x.fillStyle = g(v | 0); x.fillRect(i, 0, 2, 512); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = Math.min(LITE ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
    return (texCache[k] = t);
  }

  /* --- materials (colors set in theme()) --- */
  const over = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false };
  const mBone = new THREE.MeshBasicMaterial({ ...over, opacity: .75 });
  const mJoint = new THREE.MeshBasicMaterial({ ...over });
  // The body is solid: tanned, slightly oiled skin, dark trunks and hair. The bones and joints are drawn over it.
  const mBody = new THREE.MeshStandardMaterial({ color: 0x9c6645, roughness: .5, metalness: .06 });
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: .6 });
  const mHair = new THREE.MeshStandardMaterial({ color: 0x15110e, roughness: .7 });
  const mHot = new THREE.MeshBasicMaterial({ ...over, color: 0xFF2A2F });
  const mHotJoint = new THREE.MeshBasicMaterial({ ...over, color: 0xffffff });
  const mHotBody = new THREE.MeshStandardMaterial({ color: 0xb5603f, roughness: .44, metalness: .08, emissive: 0xff2a2f, emissiveIntensity: .22 });
  const mFloor = new THREE.LineBasicMaterial({ transparent: true, opacity: .2 });
  const mIron = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: .35, metalness: .9 });

  /* --- rig: bodybuilder proportions (wide shoulders, narrow waist) --- */
  const fig = new THREE.Group(); scene.add(fig);
  const J = {};
  const joint = (name, parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); J[name] = o; return o; };
  joint('hips', fig, 0, 1.0, 0);
  joint('spine', J.hips, 0, .12, 0);
  joint('chest', J.spine, 0, .2, 0);
  joint('neck', J.chest, 0, .22, 0);
  joint('head', J.neck, 0, .12, 0);
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    joint('sh' + k, J.chest, s * .245, .15, 0);
    joint('el' + k, J['sh' + k], 0, -.3, 0);
    joint('wr' + k, J['el' + k], 0, -.27, 0);
    joint('hand' + k, J['wr' + k], 0, -.055, 0);
    joint('hp' + k, J.hips, s * .11, -.05, 0);
    joint('kn' + k, J['hp' + k], 0, -.45, 0);
    joint('an' + k, J['kn' + k], 0, -.44, 0);
    joint('toe' + k, J['an' + k], 0, -.04, .16);
  }

  const Y = new THREE.Vector3(0, 1, 0);
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const arms = { L: { bones: [], joints: [], bodies: [] }, R: { bones: [], joints: [], bodies: [] } };
  function bone(a, b, vol, armKey) {
    const from = J[a], to = J[b];
    const v = to.parent === from ? to.position.clone() : to.position.clone().sub(from.position);
    const host = to.parent === from ? from : from.parent;
    const base = to.parent === from ? new THREE.Vector3() : from.position.clone();
    const len = v.length(), q = new THREE.Quaternion().setFromUnitVectors(Y, v.clone().normalize());
    const line = new THREE.Mesh(new THREE.CylinderGeometry(.0038, .0038, len, 8), mBone);
    line.position.copy(base).addScaledVector(v, .5); line.quaternion.copy(q); line.renderOrder = 20; host.add(line);
    if (armKey) arms[armKey].bones.push(line);
    if (vol) {
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(vol, Math.max(.01, len - vol * 1.2), 6, 16), mBody);
      body.position.copy(line.position); body.quaternion.copy(q); body.castShadow = true; host.add(body);
      if (armKey) arms[armKey].bodies.push(body);
    }
  }
  // a muscle: a stretched sphere hanging off a joint
  function muscle(host, sx, sy, sz, x, y, z, armKey) {
    const o = new THREE.Mesh(sphere, mBody); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; J[host].add(o);
    if (armKey) arms[armKey].bodies.push(o);
    return o;
  }
  const abs = [], absLow = [], pecs = {};
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), pA = new THREE.Vector3(), pB = new THREE.Vector3();
  bone('hips', 'spine'); bone('spine', 'chest'); bone('chest', 'neck'); bone('neck', 'head');
  bone('shL', 'shR'); bone('hpL', 'hpR');
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    bone('sh' + k, 'el' + k, .062, k); bone('el' + k, 'wr' + k, .046, k); bone('wr' + k, 'hand' + k, null, k);
    bone('hp' + k, 'kn' + k, .09); bone('kn' + k, 'an' + k, .056); bone('an' + k, 'toe' + k, .036);
    muscle('sh' + k, .092, .1, .095, s * .012, -.015, 0, k);        // delt
    arms[k].biceps = muscle('sh' + k, .066, .105, .078, 0, -.15, .028, k); // biceps (it peaks when the arm flexes, see frame)
    arms[k].triceps = muscle('sh' + k, .06, .11, .07, s * .012, -.16, -.03, k); // triceps (rounds out under the arm when flexed)
    muscle('el' + k, .056, .1, .058, 0, -.09, .006, k);             // forearm
    muscle('hand' + k, .048, .052, .05, 0, -.01, 0, k);             // fist
    pecs[k] = muscle('chest', .118, .085, .075, s * .1, .075, .075); // pec (it squeezes in when a pose sets pec, see frame)
    { const lat = muscle('chest', .088, .3, .09, s * .14, -.125, -.035); lat.rotation.z = -s * .3; } // lat, from the armpit down to the hip
    muscle('hp' + k, .1, .2, .112, s * .022, -.19, .028);           // quad sweep
    muscle('hp' + k, .085, .15, .09, 0, -.2, -.05);                 // hamstring
    muscle('hp' + k, .058, .115, .075, -s * .05, -.165, .005);         // adductor, closes the gap between the thighs
    muscle('kn' + k, .062, .12, .07, 0, -.14, -.03);                // calf
    muscle('hips', .1, .1, .11, s * .085, -.03, -.05).material = mTrunk; // glute, in trunks
    // abs: the top row rides the chest; the lower two glide between a spot on the chest (standing tall) and one on the spine/hips (bent forward), following the real bend, so they never pop or double up
    abs.push(muscle('chest', .046, .042, .022, s * .044, -.1, .1));
    for (const [y, z, host, alt] of [[-.182, .086, 'spine', [s * .044, .018, .088]], [-.264, .072, 'hips', [s * .044, .058, .082]]]) {
      const m = muscle('chest', .046, .042, .022, s * .044, y, z); m.userData.home = m.position.clone(); m.userData.alt = { host, p: new THREE.Vector3(...alt) }; abs.push(m); absLow.push(m);
    }
    muscle('an' + k, .04, .03, .05, 0, -.01, .0);                    // heel
  }
  // torso: a V from the shoulders down to a narrow waist
  const vTorso = new THREE.Mesh(new THREE.CylinderGeometry(.205, .095, .5, 28), mBody); vTorso.scale.z = .62; vTorso.position.set(0, -.1, 0); vTorso.castShadow = true; J.chest.add(vTorso);
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(.1, .125, .13, 24), mBody); waist.scale.z = .76; waist.position.set(0, .035, 0); waist.castShadow = true; J.hips.add(waist);
  muscle('hips', .168, .095, .128, 0, -.05, 0).material = mTrunk;       // trunks
  { const band = new THREE.Mesh(new THREE.CylinderGeometry(.132, .14, .075, 24), mTrunk); band.scale.z = .82; band.position.set(0, -.012, .004); band.castShadow = true; J.hips.add(band); } // waistband, sits over the skin
  muscle('chest', .17, .06, .08, 0, .2, -.02);                       // traps
  const neckV = new THREE.Mesh(new THREE.CylinderGeometry(.055, .07, .12, 16), mBody); neckV.position.y = .05; J.neck.add(neckV);
  muscle('head', .088, .108, .098, 0, .02, 0);
  { const hair = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, 6.2832, 0, 1.75), mHair); hair.scale.set(.092, .108, .104); hair.position.set(0, .03, -.008); hair.rotation.x = -.35; J.head.add(hair); }
  muscle('head', .016, .022, .02, 0, .0, .096);                      // nose
  // joint dots
  for (const n of Object.keys(J)) {
    if (/^(spine|neck|hand|toe|head)/.test(n)) continue;
    const dot = new THREE.Mesh(sphere, mJoint); dot.scale.setScalar(.013); dot.renderOrder = 21; J[n].add(dot);
    const m = n.match(/^(sh|el|wr)([LR])$/); if (m) arms[m[2]].joints.push(dot);
  }
  // dumbbells, shown in the gym
  const bells = [];
  for (const k of ['L', 'R']) {
    const g = new THREE.Group(); J['hand' + k].add(g); g.scale.setScalar(.001);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .26, 10), mIron); bar.rotation.z = Math.PI / 2; g.add(bar);
    for (const x of [-.1, .1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.044, .044, .055, 18), mIron); h.rotation.z = Math.PI / 2; h.position.x = x; g.add(h); }
    bells.push(g);
  }

  // the same two dumbbells, lying on the floor where the figure put them down
  const floorBells = [], floorBellG = new THREE.Group(); floorBellG.visible = false; scene.add(floorBellG);
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .26, 10), mIron); bar.rotation.z = Math.PI / 2; g.add(bar);
    for (const x of [-.1, .1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.044, .044, .055, 18), mIron); h.rotation.z = Math.PI / 2; h.position.x = x; h.castShadow = true; g.add(h); }
    g.position.y = .05; floorBellG.add(g); floorBells.push(g);
  }

  /* --- floor --- */
  const floor = new THREE.Group(); scene.add(floor);
  const ringPts = (r, n = 96, y = 0) => { const pts = []; for (let i = 0; i <= n; i++) pts.push(new THREE.Vector3(Math.cos(i / n * 6.2832) * r, y, Math.sin(i / n * 6.2832) * r)); return pts; };
  for (const r of [.55, 1.1, 1.75]) floor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts(r)), mFloor));
  const ticksG = [];
  for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832, r2 = i % 6 ? 1.8 : 1.88; ticksG.push(new THREE.Vector3(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75), new THREE.Vector3(Math.cos(a) * r2, 0, Math.sin(a) * r2)); }
  floor.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticksG), mFloor));

  floor.position.y = .006;
  // soft shadow under the figure
  const shC = document.createElement('canvas'); shC.width = shC.height = 128;
  { const x = shC.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .004; scene.add(shadow);
  scene.fog = new THREE.Fog(0x0b0b0d, 5.5, 15);

  /* --- wrist trail --- */
  const TRAIL = 46;
  const trailPos = new Float32Array(TRAIL * 3), trailCol = new Float32Array(TRAIL * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  trail.frustumCulled = false; scene.add(trail);
  let trailInit = false;

  /* --- phone with a screen recording --- */
  const phone = new THREE.Group(); scene.add(phone); phone.scale.setScalar(0);
  const PW = .43, PH = .895; // screen matches the 390 x 844 recordings
  const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const shell = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(PW, PH, .07), { depth: .035, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 3, curveSegments: 12 }),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: .35, metalness: .7 }));
  shell.position.z = -.0435; phone.add(shell);
  const SW = PW - .03, SH = PH - .03;
  const screenGeo = new THREE.ShapeGeometry(rr(SW, SH, .058), 12);
  { const p = screenGeo.attributes.position, uv = screenGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SW + .5, p.getY(i) / SH + .5); }
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x111114, toneMapped: false });
  const screen = new THREE.Mesh(screenGeo, screenMat); screen.position.z = .002; phone.add(screen);
  const videos = {};
  function videoFor(id) {
    const s = byId[id]; if (!s || !s.video) return null;
    if (!videos[id]) {
      const v = document.createElement('video');
      v.src = s.video; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
      v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace;
      // The phone shows the 468 px wide clip at about a third of its size: without mipmaps the shrunk text breaks up and looks blurry.
      tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = Math.min(LITE ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
      videos[id] = { v, tex, ok: false };
      const ready = () => { if (videos[id].ok) return; videos[id].ok = true; if (current === id) showVideo(id); else v.pause(); };
      v.addEventListener('loadeddata', ready); v.addEventListener('playing', ready);
      v.addEventListener('error', () => { videos[id].failed = true; });
    }
    return videos[id];
  }
  function showVideo(id) {
    for (const k in videos) if (k !== id) videos[k].v.pause();
    const e = videoFor(id);
    if (e && e.ok) { screenMat.map = e.tex; screenMat.color.set(0xffffff); screenMat.needsUpdate = true; e.v.currentTime = 0; e.v.play().catch(() => {}); }
    else { screenMat.map = null; screenMat.color.set(0x111114); screenMat.needsUpdate = true; if (e && !e.failed) e.v.play().catch(() => {}); } // iOS only starts loading a video once it is asked to play
  }

  /* --- poses: joint -> [x, y, z] degrees. L is the figure's left (+x).
         Shoulder z lifts the arm out to the side, x swings it forward (negative), y twists it.
         "sh", "el", "hp", "kn", "wr" without a side apply to both, mirrored. --- */
  const mir = r => [r[0], -r[1], -r[2]];
  const P = (o) => { const out = {}; for (const k in o) { if (/^(sh|el|hp|kn|wr|an)$/.test(k)) { out[k + 'L'] = o[k]; out[k + 'R'] = mir(o[k]); } else out[k] = o[k]; } return out; };
  const POSE = {
    relaxed: P({ hips: [0, 0, 3], spine: [0, 0, -3], sh: [4, 0, 18], el: [-16, 0, 0], chest: [-4, 0, 0], hp: [0, 0, 5] }),
    handsHips: P({ x: -.03, hips: [0, -6, 5], spine: [-3, 4, -6], chest: [-7, 0, 0], sh: [14, 0, 46], el: [-10, 0, -112], hpL: [-4, 0, 20], knL: [8, 0, 0], hpR: [0, 0, 3], head: [-3, 0, 2] }),
    frontDouble: P({ peak: 1, x: .02, z: -.06, hips: [12, 5, -4], spine: [-6, -3, 5], chest: [-16, 0, 0], sh: [4, 0, 97], el: [0, 0, 116], wr: [0, 0, 24], hpL: [-6, 0, 9], knL: [6, 0, -13], anL: [0, 12, 0], hpR: [-16, 0, -7], knR: [14, 0, 11], anR: [0, -12, 0], head: [-2, 0, 0] }),
    victory: P({ peak: 1, x: 0, hips: [0, 6, -2], spine: [0, -3, -3], chest: [-7, -4, -4], shR: [0, 0, -152], elR: [0, 0, -50], shL: [0, 0, 106], elL: [0, 0, 100], wrL: [0, 0, 50], wrR: [0, 0, -45], hpR: [-10, 0, -12], knR: [8, 0, 13], anR: [0, -30, 0], hpL: [-2, 0, 9], knL: [6, 0, -16], anL: [0, 18, 0], head: [-10, 22, 0] }),
    mostMuscular: P({ y: -.05, hips: [6, 8, 0], spine: [20, 0, 0], chest: [22, -6, 0], neck: [-16, 0, 0], head: [-22, 0, 0], sh: [0, -40, 52], el: [-106, 0, -41], hp: [-24, 0, 14], kn: [34, 0, 0] }),
    arnold: P({ peak: 1, curl: 45, y: -.12, hips: [0, 100, 0], spine: [4, 18, 15], chest: [2, 22, 22], shL: [0, 13, 98], elL: [-164, 0, 66], shR: [0, 11, -90], elR: [-137, 0, -72], hpL: [-40, 0, 4], knL: [60, 0, 0], hpR: [24, 0, -6], knR: [34, 0, 0], head: [10, -62, -14] }),
    backDouble: P({ peak: 1, x: .02, z: .04, hips: [-4, 180, 3], spine: [-13, 0, -3], sh: [10, 0, 99], el: [0, 0, 117], wr: [0, 0, 24], chest: [-11, 0, 0], head: [-8, 0, 0], hpR: [8, 0, -8], knR: [10, 0, 10], hpL: [14, 0, 5], knL: [30, 0, -9], anL: [0, 14, 0] }),
    latSpread: P({ z: -.06, hips: [12, -5, 4], spine: [-6, 3, -4], sh: [0, -11, 53], el: [-131, 0, -57], chest: [-15, 0, 0], hp: [-6, 0, 8], kn: [6, 0, -12], an: [0, 12, 0] }),
    sideChest: P({ hips: [0, 72, 0], spine: [0, -10, 0], chest: [-9, -22, 0], shR: [0, 37, -14], elR: [-94, 0, 8], shL: [0, -90, 27], elL: [-74, 0, 24], hpR: [-25, 0, 6], knR: [47, 0, 0], anR: [34, 0, 0], hpL: [0, 0, -6], head: [0, -40, 0] }),
    backLat: P({ x: .02, z: .04, hips: [-4, 180, 3], spine: [-13, 0, -3], sh: [0, -11, 53], el: [-131, 0, -57], chest: [-11, 0, 0], head: [-8, 0, 0], hpR: [8, 0, -8], knR: [10, 0, 10], hpL: [14, 0, 5], knL: [30, 0, -9], anL: [0, 14, 0] }),
    absThigh: P({ hips: [0, 6, -4], spine: [5, -3, 4], sh: [0, 0, 152], el: [0, 0, 130], chest: [13, 0, 0], hpL: [-20, 0, 4], knL: [6, 0, 0], hpR: [0, 0, -5] }),
    watch: P({ shL: [-46, -62, 4], elL: [-104, 0, 0], shR: [4, 0, -18], elR: [-16, 0, 0], head: [20, 14, 0], chest: [4, 6, 0], hpR: [0, 0, -5], hpL: [0, 0, 5] }),
    onCall: P({ shR: [-24, 0, -34], elR: [-150, 0, 0], shL: [-30, -50, 6], elL: [-80, 0, 0], head: [4, -10, -10], chest: [0, -8, 0], hips: [0, -10, 0], hpL: [-14, 0, 5], knL: [22, 0, 0], hpR: [8, 0, -5] }),
    thinking: P({ shR: [-34, 0, -4], elR: [-142, 0, 0], shL: [-12, -78, 4], elL: [-96, 0, 0], head: [9, 10, 5], chest: [3, -5, 0], hpL: [0, 0, 6], hpR: [0, 0, -4] }),
    pointing: P({ shL: [-70, 0, 34], elL: [-18, 0, 0], shR: [14, 0, -46], elR: [-10, 0, 112], head: [-4, 26, 0], chest: [-3, 14, 0], hips: [0, 8, 0], hp: [0, 0, 6] }),
    typing: P({ sh: [-22, 0, 10], el: [-78, 0, -10], head: [16, 0, 0], chest: [8, 0, 0], hp: [0, 0, 6] }),
    wave: P({ shR: [0, 0, -152], elR: [0, 0, -40], shL: [4, 0, 18], elL: [-16, 0, 0], head: [0, 0, -7], chest: [0, 0, 3], hpL: [0, 0, 5], hpR: [0, 0, -4] }),
  };
  const FLEXED = new Set(['frontDouble', 'victory', 'mostMuscular', 'arnold', 'backDouble', 'latSpread', 'sideChest', 'backLat', 'absThigh']);
  // Small moves on top of a pose, so it reads as a person holding it, not a mannequin.
  const tw = (r, x = 0, y = 0, z = 0) => [(r ? r[0] : 0) + x, (r ? r[1] : 0) + y, (r ? r[2] : 0) + z];
  function alive(name, t) {
    const p = { ...POSE[name] };
    const breath = Math.sin(t * 1.7);
    p.chest = tw(p.chest, breath * 1.4, Math.sin(t * .7) * 2, 0);
    p.spine = tw(p.spine, 0, 0, Math.sin(t * .9) * 1.6);
    p.head = tw(p.head, Math.sin(t * .8) * 1.5, Math.sin(t * .55) * 4, 0);
    p.hips = tw(p.hips, 0, 0, Math.sin(t * .9 + 1) * -1.2);
    if (FLEXED.has(name)) { // squeeze harder in pulses
      const sq = Math.sin(t * 4.2) * 2.4;
      p.elL = tw(p.elL, 0, 0, sq * (p.elL && p.elL[2] < 0 ? -1 : 1)); p.elR = tw(p.elR, 0, 0, -sq * (p.elR && p.elR[2] > 0 ? -1 : 1));
      p.chest = tw(p.chest, Math.sin(t * 4.2) * .8, 0, 0);
    }
    if (name === 'handsHips') { // the slow side-to-side turn from the hero clip
      const turn = Math.sin(t * .95) * 16;
      p.spine = tw(p.spine, 0, turn * .45, 0); p.chest = tw(p.chest, 0, turn * .55, 0); p.head = tw(p.head, 0, -turn * .5, 0); p.hips = tw(p.hips, 0, turn * .2, 0);
    }
    if (name === 'wave') p.elR = tw(p.elR, 0, 0, Math.sin(t * 7) * -24);
    if (name === 'typing') { p.elL = tw(p.elL, Math.sin(t * 13) * 3, 0, 0); p.elR = tw(p.elR, Math.sin(t * 11 + 1) * 3, 0, 0); }
    return p;
  }
  const seq = (list) => { // [[pose, label, seconds], ...] played in a loop
    const total = list.reduce((a, b) => a + b[2], 0);
    const at = t => { let x = t % total; for (const s of list) { if (x < s[2]) return s; x -= s[2]; } return list[0]; };
    return { pose: t => alive(at(t)[0], t), name: t => at(t)[1] };
  };
  const ease = (x) => x * x * (3 - 2 * x);
  const wave01 = (t, period, hold = .18) => { const p = (t % period) / period, up = p < .5 ? p * 2 : 2 - p * 2; return ease(Math.min(1, Math.max(0, (up - hold / 2) / (1 - hold)))); };

  // the gym's dumbbell rack, in room coordinates (see the flex world and ROOMS.flex in play-walk.js)
  const RACK = [-2.9, -2.2], RACK_REPS = 4, RACK_BEAT = 2.4;
  let rackT = 0, pickT = 0, actT = 0, act = null, carry = true, floorOn = false, floorAt = [0, 0], armed = false, lastId = '', wasAway = false;
  const ACT_LEN = 1.5; // seconds to squat, take or leave the bells, and stand again
  function squatPose(k, t) { // k: 0 standing, 1 all the way down, arms hanging to the floor
    const p = alive('relaxed', t);
    p.y = -.4 * k; p.hips = [10 * k, 0, 3]; p.spine = [22 * k, 0, -3]; p.chest = [14 * k, 0, 0]; p.head = [-20 * k, 0, 0];
    p.hpL = [-80 * k, 0, 8 * k]; p.hpR = [-80 * k, 0, -8 * k]; p.knL = [130 * k, 0, 0]; p.knR = [130 * k, 0, 0]; p.anL = [-40 * k, 0, 0]; p.anR = [-40 * k, 0, 0];
    p.shL = [-40 * k, 0, 8]; p.shR = [-40 * k, 0, -8]; p.elL = [-10 * k, 0, 0]; p.elR = [-10 * k, 0, 0];
    return p;
  }
  function rackPose(rt, t) {
    const p = alive('relaxed', t), lift = ease(Math.min(1, rt / .5)); // arms come up to the bells, then curl in turn
    const curl = (o) => { const u = rt - .5 - o; return u < 0 || u > RACK_REPS * RACK_BEAT ? 0 : wave01(u, RACK_BEAT); };
    p.peak = lift; p.shR = [-4 * lift, 0, -16 * lift]; p.shL = [-4 * lift, 0, 16 * lift];
    p.elR = [-(16 + 126 * curl(0)), 0, 0]; p.elL = [-(16 + 126 * curl(RACK_BEAT / 2)), 0, 0];
    return p;
  }

  /* --- E interactions ---
     USE (w.use in a room builder): {
       label: 'Open the vault' or ['Open the vault', 'Close the vault'] (off, on),
       at: [x, z] the prop, in room coordinates; y: how high it is (for the prompt and the default reach), r: how close counts,
       hold: true keeps the action going until E again or a step; otherwise E flips u.on and the figure gestures for dur seconds,
       once: true leaves u.on alone (a one-shot, use u.e and u.n),
       spot: [x, z, turn] room coordinates to step onto while using it (turn 0 faces +z, toward the camera's side),
       pose(t, e, u): the figure while using it (e: seconds since E), default reaches toward y,
       anim(k, u, t, dt): moves the prop every frame; k eases toward u.on (0 or 1) at speed; u.e counts seconds since the last E,
       when(): only offered while this is true, run(): extra work on E (return true to skip the gesture)
     } */
  const clamp01 = x => Math.max(0, Math.min(1, x));
  // a short reach out and back over dur seconds (0 to 1 to 0)
  const swing = (e, dur) => Math.pow(Math.sin(Math.PI * clamp01(e / dur)), .6);
  // a two-bone arm solver: S shoulder, T where the hand goes, both in the figure's own frame (torso upright); the elbow goes toward pole, the palm faces palm
  const aV = (x, y, z) => new THREE.Vector3(x, y, z), aQ = new THREE.Quaternion(), aE = new THREE.Euler(), aM = new THREE.Matrix4();
  const armIK = (S, T, pole, palm) => {
    const v = T.clone().sub(S), a = .3, b = .325, d = Math.max(.08, Math.min(v.length(), a + b - .002)), dir = v.normalize();
    const A = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
    const pp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const u = dir.clone().multiplyScalar(Math.cos(A)).addScaledVector(pp, Math.sin(A)), f = dir.clone().multiplyScalar(d).addScaledVector(u, -a).normalize();
    const z = f.clone().addScaledVector(u, -f.dot(u)); if (z.lengthSq() < 1e-8) z.copy(pp); z.normalize();
    const y = u.clone().negate(), x = aV(0, 0, 0).crossVectors(y, z), ang = Math.acos(Math.max(-1, Math.min(1, f.dot(u))));
    aQ.setFromRotationMatrix(aM.makeBasis(x, y, z)); aE.setFromQuaternion(aQ, 'XYZ');
    const zh = z.clone().multiplyScalar(Math.cos(ang)).addScaledVector(u, -Math.sin(ang));
    return [[aE.x / D, aE.y / D, aE.z / D], [-ang / D, 0, 0], [0, Math.atan2(x.dot(palm), zh.dot(palm)) / D, 0]];
  };
  // one arm reaching forward to height h (metres off the floor), k 0 to 1; low targets bend the knees and back
  function reachPose(t, k, h = 1.1, side = 'R') {
    const p = alive('relaxed', t), s = side === 'R' ? -1 : 1, low = clamp01((.9 - h) / .7);
    const a = Math.max(20, Math.min(175, 90 + (h - 1.4) * 95)) * (1 - low * .35);
    p['sh' + side] = [-a * k, 0, s * -10 * k + s * -18 * (1 - k)]; p['el' + side] = [-14 * (1 - k) - 8 * k, 0, 0];
    p.spine = [18 * low * k, 0, 0]; p.chest = [10 * low * k - 4, 0, 0]; p.head = [(h < 1.4 ? 14 : -10) * k, 0, 0];
    if (low) { p.y = -.28 * low * k; p.hpL = [-55 * low * k, 0, 6]; p.hpR = [-55 * low * k, 0, -6]; p.knL = p.knR = [95 * low * k, 0, 0]; p.anL = p.anR = [-30 * low * k, 0, 0]; }
    return p;
  }
  // both hands out in front at height h, k 0 to 1 (hold a thing, push a thing)
  function bothPose(t, k, h = 1.1) {
    const p = reachPose(t, k, h, 'R'), q = reachPose(t, k, h, 'L');
    p.shL = q.shL; p.elL = q.elL; p.shR = [p.shR[0], 0, -6 * k - 18 * (1 - k)]; p.shL = [q.shL[0], 0, 6 * k + 18 * (1 - k)];
    return p;
  }
  // sitting on something about .48 m high
  function sitPose(t) {
    const p = alive('relaxed', t);
    p.y = -.42; p.hpL = [-88, 0, 6]; p.hpR = [-88, 0, -6]; p.knL = p.knR = [88, 0, 0]; p.anL = p.anR = [0, 0, 0]; p.spine = [4, 0, 0];
    return p;
  }
  // lying on the back (a bench), arms pushing a bar up and down
  function benchPose(t, e) {
    const p = alive('relaxed', t), u = wave01(e, 2.4, .25);
    p.y = -.46; p.hips = [-90, 0, 0]; p.spine = [0, 0, 0]; p.chest = [0, 0, 0]; p.head = [6, 0, 0];
    p.hpL = [-10, 0, 14]; p.hpR = [-10, 0, -14]; p.knL = p.knR = [96, 0, 0]; p.anL = p.anR = [-10, 0, 0];
    p.shL = [-90 + 70 * (1 - u) * 0 - 20 * (1 - u), 0, 30 + 40 * (1 - u)]; p.shR = [-90 - 20 * (1 - u), 0, -30 - 40 * (1 - u)];
    p.elL = [-(10 + 90 * (1 - u)), 0, 0]; p.elR = [-(10 + 90 * (1 - u)), 0, 0];
    return p;
  }

  const STATES = {
    about: { cam: [-.2, .08, 4.7], ...seq([['frontDouble', 'Front double biceps', 3.8], ['victory', 'Classic pose', 3.8], ['mostMuscular', 'Most muscular', 3.4], ['arnold', 'Three-quarter twist', 3.6], ['backDouble', 'Back double biceps', 3.4]]) },
    flex: { cam: [-.85, .08, 4.6], hot: 'LR', reps: true, angle: 'R', bells: true,
      pose: t => { const p = alive('relaxed', t); p.peak = 1; p.shR = [-4, 0, -16]; p.shL = [-4, 0, 16]; p.elR = [-(6 + 136 * wave01(t, 3.2)), 0, 0]; p.elL = [-(6 + 136 * wave01(t + 1.6, 3.2)), 0, 0]; return p; } },
    timelog: { cam: [.45, .1, 4.7], ...seq([['watch', 'Checking the time', 4], ['onCall', 'On a call, walking', 3.6], ['typing', 'Back to work', 3.2]]) },
    pera: { cam: [.35, .1, 4.7], ...seq([['typing', 'Typing an entry', 4.2], ['pointing', 'Checking the balances', 3.6], ['thinking', 'Planning the month', 3.6]]) },
    coaching: { cam: [0, .06, 4.7], ...seq([['frontDouble', 'Front double biceps', 4.2], ['sideChest', 'Side chest', 4], ['victory', 'Classic pose', 4]]) },
    posing: { cam: [.12, .06, 4.9], sway: .22, ...seq([['frontDouble', 'Front double biceps', 3.2], ['latSpread', 'Front lat spread', 3.2], ['sideChest', 'Side chest', 3.2], ['backDouble', 'Back double biceps', 3.2], ['backLat', 'Back lat spread', 3.2], ['absThigh', 'Abs and thigh', 3.2], ['mostMuscular', 'Most muscular', 3.2]]) },
    ops: { cam: [.4, .1, 4.8], ...seq([['thinking', 'Reading the numbers', 4.2], ['pointing', 'Flagging a low stock', 3.4]]) },
    hq: { cam: [-.35, .12, 4.8], ...seq([['typing', 'Planning the day', 4], ['pointing', 'Ticking the Top 3', 3.4], ['thinking', 'Asking Claude', 3.6]]) },
    tanod: { cam: [.3, .1, 4.8], ...seq([['thinking', 'Watching the feeds', 4], ['pointing', 'Blocking the attacker', 3.4], ['typing', 'Checking the logs', 3.4]]) },
    experience: { cam: [.62, .16, 4.9], ...seq([['typing', 'Patching a cloud VM', 5], ['thinking', 'Finding the root cause', 3.6], ['typing', 'Closing the ticket', 3.4]]) },
    contact: { cam: [.2, .08, 4.7], ...seq([['wave', 'Waving', 60]]) },
  };

  const qTmp = new THREE.Quaternion(), eTmp = new THREE.Euler();
  const POSED = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'hpL', 'hpR', 'knL', 'knR', 'anL', 'anR'];
  function applyPose(p, k) {
    for (const n of POSED) {
      const r = p[n] || [0, 0, 0];
      eTmp.set(r[0] * D, r[1] * D, r[2] * D);
      qTmp.setFromEuler(eTmp);
      J[n].quaternion.slerp(qTmp, k);
    }
  }

  /* --- worlds: one solid, lit 3D set per section. The figure stands on each world's floor. --- */
  // flat: a plane that stays on its surface (readable from the side) instead of a sprite that turns to the camera;
  // fit: the longest text it will ever show, so s.userData.setText can redraw it at the same size
  function makeLabel(text, { size = .15, bg = null, sans = false, weight = 500, flat = false, fit = null } = {}) {
    const fs = 40, pad = bg ? 22 : 6, lh = fs * 1.32;
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const f = `${weight} ${fs}px ${sans ? '-apple-system, "Segoe UI", Roboto, sans-serif' : 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'}`;
    x.font = f;
    const size0 = (fit || text).split('\n'), wpx = Math.ceil(Math.max(...size0.map(l => x.measureText(l).width))) + pad * 2, hpx = Math.ceil(size0.length * lh) + pad * 2;
    c.width = wpx; c.height = hpx;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const draw = t => {
      x.clearRect(0, 0, wpx, hpx); x.font = f; x.textBaseline = 'top'; x.textAlign = fit ? 'center' : 'left';
      if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, wpx, hpx, 20); x.fill(); }
      x.fillStyle = '#fff'; t.split('\n').forEach((l, i) => x.fillText(l, fit ? wpx / 2 : pad, pad + i * lh + 5));
      tex.needsUpdate = true;
    };
    draw(text);
    const s = flat ? new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
      : new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const h = size * hpx / fs; s.scale.set(h * wpx / hpx, h, 1); s.userData.setText = draw;
    return s;
  }
  const worlds = {}, WHITE = new THREE.Color(0xffffff);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  function mkWorld(id, pal, build) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const reg = [], ticks = [], cache = {}, uses = [];
    const R = (m, base, tone, col) => { const e = { m, base, mul: 1, tone, col }; reg.push(e); return e; };
    const w = {
      g, pal,
      // a lit, solid material; the same arguments give back the same material
      mat(color, { rough = .75, metal = 0, glow = 0, flat = false, map = null, rep = 1, bump = .5 } = {}) {
        if (color && color.isMaterial) return color;
        const key = [color, rough, metal, glow, flat, map, rep].join();
        if (!cache[key]) {
          const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: flat, emissive: glow ? color : 0x000000, emissiveIntensity: glow });
          if (map) { m.map = tex(map, rep); if (!LITE) { m.bumpMap = m.map; m.bumpScale = bump; } }
          m.userData.glow = glow > 0;
          R(m, 1, glow ? 'lit' : 'solid', new THREE.Color(color)); cache[key] = m;
        }
        return cache[key];
      },
      lineMat(color, o = .6) { const key = 'l' + color + o; if (!cache[key]) { cache[key] = new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false }); R(cache[key], o, 'raw'); } return cache[key]; },
      beam(color, o = .08) { const key = 'b' + color + o; if (!cache[key]) { cache[key] = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); R(cache[key], o, 'raw'); } return cache[key]; },
      group(x = 0, y = 0, z = 0, parent = g, ry = 0) { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; },
      M(geo, x, y, z, m, parent = g) { const o = new THREE.Mesh(geo, w.mat(m)); o.position.set(x, y, z); if (o.material.isMeshStandardMaterial) { o.receiveShadow = true; o.castShadow = !o.material.userData.glow; } parent.add(o); return o; },
      B(bw, bh, bd, x, y, z, m, parent = g) { const o = w.M(boxGeo, x, y, z, m, parent); o.scale.set(bw, bh, bd); return o; },
      C(r, h, x, y, z, m, { axis = 'y', seg = 20, parent = g, r2 = r } = {}) { const o = w.M(new THREE.CylinderGeometry(r2, r, h, seg), x, y, z, m, parent); if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2; return o; },
      S(r, x, y, z, m, parent = g) { const o = w.M(sphere, x, y, z, m, parent); o.scale.setScalar(r); return o; },
      line(pts, m, parent = g) { const o = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p))), m); parent.add(o); return o; },
      label(text, x, y, z, { tone = 'ink', o = .85, parent = g, ...opts } = {}) { const s = makeLabel(text, opts); s.position.set(x, y, z); if (tone === 'acc') s.material.color.set(pal.acc); s.userData.e = R(s.material, o, tone === 'ink' ? 'ink' : 'raw'); parent.add(s); return s; },
      tick(fn) { ticks.push(fn); },
      // Something the figure can use with E. See USE below for the fields.
      use(o) { const u = { r: 1.3, y: 1.1, dur: 1.4, speed: 3, on: false, k: 0, e: 99, n: 0, out: -1, ...o }; uses.push(u); return u; },
      reg(e) { reg.push(e); },
    };
    const ground = w.M(new THREE.CircleGeometry(16, 56), 0, -.004, 0, w.mat(pal.floor, { rough: pal.floorRough ?? .85, metal: pal.floorMetal ?? 0, map: pal.floorTex || 'concrete', rep: pal.floorRep || 12, bump: pal.floorBump ?? .6 })); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
    build(w);
    worlds[id] = { g, reg, ticks, uses, use: w.use, k: 0 };
  }
  const rnd = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const STEEL = { rough: .4, metal: .8 }, DARK = { rough: .55, metal: .5 };

  // A server rack: steel cabinet, dark glass door, rows of units with blinking lights.
  function rack(w, x, z, ry = 0, h = 2.05) {
    const r = w.group(x, 0, z, w.g, ry);
    w.B(.64, h, .9, 0, h / 2, 0, w.mat(0x1b1e26, DARK), r);
    w.B(.56, h - .14, .02, 0, h / 2, .455, w.mat(0x07090d, { rough: .2, metal: .9 }), r);
    w.B(.66, .05, .92, 0, h + .025, 0, w.mat(0x2a2e38, DARK), r);
    const leds = [w.mat(0x3b9cff, { glow: 2.2 }), w.mat(0x30d158, { glow: 2.2 }), w.mat(0xffb020, { glow: 2.2 })];
    for (let i = 0; i < 9; i++) {
      const y = .2 + i * (h - .36) / 8;
      w.B(.5, .1, .012, 0, y, .468, w.mat(0x232733, { rough: .5, metal: .6 }), r);
      for (let k = 0; k < 3; k++) {
        const led = w.B(.03, .02, .01, -.2 + k * .06, y, .476, leds[(i + k) % 3 === 0 ? 2 : (i + k) % 2], r);
        const sp = 1.5 + rnd(i * 3 + k, x) * 6, ph = rnd(i, x * 2 + k) * 6;
        w.tick(t => { led.visible = Math.sin(t * sp + ph) > -.3; });
      }
    }
    return r;
  }
  // Labels that drift upward and loop.
  function drift(w, items, range = 1.6) {
    items.forEach(([text, x, y, z, opts], i) => {
      const s = w.label(text, x, y, z, { o: .8, ...opts });
      const sp = .05 + rnd(i, 3) * .04, ph = rnd(i, 9);
      w.tick(t => { const u = (t * sp + ph) % 1; s.position.y = y + (u - .5) * range; s.position.x = x + Math.sin(t * .4 + i) * .08; s.userData.e.mul = Math.sin(u * Math.PI) ** .6; });
    });
  }
  // A small desk with a laptop; the screen glows in the given color.
  function laptopDesk(w, parent, screenColor, wood = 0x3a2c20) {
    w.B(1.1, .05, .6, 0, .74, 0, w.mat(wood, { rough: .6 }), parent);
    for (const [x, z] of [[-.5, -.25], [.5, -.25], [-.5, .25], [.5, .25]]) w.B(.05, .72, .05, x, .36, z, w.mat(0x1c1c20, STEEL), parent);
    w.B(.38, .02, .26, 0, .775, .04, w.mat(0x9a9ca3, STEEL), parent);
    const scr = w.B(.38, .25, .012, 0, .9, -.1, w.mat(0x9a9ca3, STEEL), parent); scr.rotation.x = -.2;
    const glow = w.B(.35, .22, .004, 0, .9, -.092, w.mat(screenColor, { glow: 1.6 }), parent); glow.rotation.x = -.2;
    return glow;
  }

  // Falling code on a curved wall behind the racks.
  function codeRain(w) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
    const glyphs = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ0123456789<>=+*:{}[]/$#'.split(''), N = 32, cw = 512 / N;
    const head = Array.from({ length: N }, (_, i) => rnd(i, 4) * 40 | 0), sp = Array.from({ length: N }, (_, i) => .5 + rnd(i, 6) * .8), acc = new Float32Array(N);
    x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); x.font = `bold ${cw - 2}px ui-monospace, Menlo, monospace`; x.textAlign = 'center';
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
    const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, toneMapped: false, fog: false }); const e = { m, base: .9, mul: 1, tone: 'raw' };
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, 7, 40, 1, true, Math.PI * .5, Math.PI), m); wall.position.set(0, 3.4, 0); w.g.add(wall);
    wall.userData.e = e; w.reg(e);
    let last = 0, n = 0;
    const step = () => {
      x.fillStyle = 'rgba(0,0,0,.09)'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < N; i++) {
        acc[i] += sp[i]; if (acc[i] < 1) continue; acc[i] -= 1;
        const y = head[i] * cw;
        x.fillStyle = '#35e06a'; x.fillText(glyphs[(rnd(i * 7 + n, 2) * glyphs.length) | 0], i * cw + cw / 2, y - cw);
        x.fillStyle = '#d8ffe2'; x.fillText(glyphs[(rnd(i * 3 + n, 5) * glyphs.length) | 0], i * cw + cw / 2, y);
        head[i] = y > 512 + rnd(i + n, 8) * 400 ? 0 : head[i] + 1;
      }
      n++; t.needsUpdate = true;
    };
    for (let i = 0; i < 90; i++) step();
    w.tick(tt => { if (tt - last > .07) { last = tt; step(); } });
  }

  // 1. About: a server room under the cloud, a firewall, an AI agent, and two people trying to get in.
  mkWorld('about', { floor: 0x4a5261, floorRough: .32, floorMetal: .35, floorTex: 'tile', floorRep: 26, acc: 0x3b9cff }, w => {
    codeRain(w);
    // back row of racks, slightly curved, plus side rows
    const racks = [[-3.3, -2.6, .5], [-2.4, -3.2, .32], [-1.45, -3.6, .15], [-.48, -3.75, .04], [.48, -3.75, -.04], [1.45, -3.6, -.15], [2.4, -3.2, -.32], [3.3, -2.6, -.5]].map(([x, z, ry]) => rack(w, x, z, ry));
    // E at a rack: one server slides out on its rails, lights racing, and back in
    const rackFront = [[-2.94, -1.94, 1.05], [-2.259, -2.774, 1], [-1.383, -3.155, 1], [-.462, -3.3, 1], [.462, -3.3, 1], [1.383, -3.155, 1], [2.259, -2.774, 1], [2.94, -1.94, 1.05]];
    const chassis = w.mat(0x2b2f3a, { rough: .45, metal: .7 }), fan = w.mat(0x111318, { rough: .6, metal: .4 }), handle = w.mat(0xc4c7cf, { rough: .3, metal: .9 });
    racks.forEach((r, i) => {
      const sy = .2 + 4 * (2.05 - .36) / 8, row = r.children.slice(19, 23), sled = w.group(0, sy, 0, r);
      for (const o of row) { sled.add(o); o.position.y -= sy; }
      w.B(.5, .085, .6, 0, 0, .16, chassis, sled);
      for (const fx of [-.15, 0, .15]) w.C(.045, .01, fx, .045, .02, fan, { parent: sled, seg: 14 });
      for (const s of [-1, 1]) w.B(.02, .07, .03, s * .235, 0, .485, handle, sled);
      const leds = row.slice(1);
      w.use({ label: ['Slide out a server', 'Push the server back'], at: rackFront[i].slice(0, 2), y: 1.05, r: rackFront[i][2], dur: 1.3,
        pose: (t, e) => bothPose(t, swing(e, 1.3), 1.05),
        anim: (k, u, t) => {
          sled.position.z = .36 * k;
          if (k > .3) leds.forEach((l, j) => { l.visible = Math.sin(t * 16 + j * 2.1 + i) > 0; });
        } });
    });
    w.B(7.4, .06, .5, 0, 2.65, -3.3, w.mat(0x2a2e38, DARK)); // cable tray
    for (let i = -3; i <= 3; i++) w.B(.03, .55, .03, i * 1.1, 2.38, -3.3, w.mat(0x2a2e38, DARK));
    for (const x of [-2.2, 0, 2.2]) w.B(1.3, .03, .16, x, 3.05, -2.2, w.mat(0xdfeaff, { glow: 1.3 })); // ceiling lights
    // clouds above, wired down to the racks, with packets riding the links
    const cloudMat = w.mat(0xeaf1fb, { rough: .95 });
    const cloud = (x, y, z, s) => { const c = w.group(x, y, z); for (const [dx, dy, dz, r] of [[0, 0, 0, .46], [-.5, -.08, .05, .33], [.52, -.06, 0, .37], [.2, .2, -.05, .32], [-.24, .17, .04, .29], [.05, -.12, .2, .3]]) w.S(r, dx, dy, dz, cloudMat, c); c.scale.setScalar(s); w.tick(t => { c.position.y = y + Math.sin(t * .5 + x) * .07; c.position.x = x + Math.sin(t * .13 + x) * .15; }); return c; };
    cloud(-1.7, 3.45, -2.6, .9); cloud(1.9, 3.6, -2.8, .85); cloud(.1, 3.95, -3.8, 1.1);
    const links = [[[-1.7, 3.1, -2.6], [-2.4, 2.1, -3.2]], [[-1.7, 3.1, -2.6], [-1.45, 2.1, -3.6]], [[1.9, 3.3, -2.8], [1.45, 2.1, -3.6]], [[1.9, 3.3, -2.8], [2.4, 2.1, -3.2]], [[.1, 3.55, -3.8], [-.48, 2.1, -3.75]], [[.1, 3.55, -3.8], [.48, 2.1, -3.75]]];
    links.forEach(([a, b], i) => {
      w.line([a, b], w.lineMat(0x3b9cff, .45));
      const dot = w.S(.04, 0, 0, 0, w.mat(0x7cc0ff, { glow: 2.5 }));
      const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
      w.tick(t => { const u = (t * (.35 + rnd(i) * .3) + rnd(i, 2)) % 1; dot.position.lerpVectors(i % 2 ? A : Bv, i % 2 ? Bv : A, u); });
    });
    // the firewall: a dome of light around the figure
    const dome = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.0, 2)), w.lineMat(0x3b9cff, .16)); dome.position.y = .2; w.g.add(dome);
    w.tick(t => { dome.rotation.y = t * .05; });
    // a shield with a lock, floating
    const sh = new THREE.Shape(); sh.moveTo(0, .34); sh.lineTo(.27, .24); sh.lineTo(.27, -.02); sh.quadraticCurveTo(.25, -.28, 0, -.4); sh.quadraticCurveTo(-.25, -.28, -.27, -.02); sh.lineTo(-.27, .24); sh.closePath();
    const shield = w.group(1.25, 2.55, -1.3);
    const sm = w.M(new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), 0, 0, -.035, w.mat(0x1f6fe0, { rough: .3, metal: .7 }), shield);
    w.B(.16, .13, .04, 0, -.06, .08, w.mat(0xf2f5fa, { rough: .4, metal: .3 }), shield);
    const hasp = w.M(new THREE.TorusGeometry(.055, .016, 8, 16, Math.PI), 0, .005, .08, w.mat(0xf2f5fa, { rough: .4, metal: .3 }), shield);
    w.tick(t => { shield.rotation.y = Math.sin(t * .7) * .6; shield.position.y = 2.55 + Math.sin(t * .9) * .06; });
    // two people at laptops outside the wall, and their attacks stopping at the dome
    const hood = w.mat(0x15161a, { rough: .9 }), redLine = w.lineMat(0xff453a, .9), spark = w.mat(0xff453a, { glow: 3 });
    [[-2.55, -.9, .95], [2.6, -1.1, -.95]].forEach(([x, z, ry], i) => {
      const h = w.group(x, 0, z, w.g, ry);
      const scr = laptopDesk(w, h, 0xff3b30, 0x23252b);
      const torso = w.C(.27, .78, 0, .78, -.52, hood, { parent: h, r2: .15, seg: 14 });   // body in a hoodie
      const hd = w.S(.17, 0, 1.3, -.5, hood, h); const face = w.S(.115, 0, 1.28, -.42, w.mat(0x050506, { rough: 1 }), h); // hood, face in shadow
      for (const s of [-1, 1]) { const arm = w.B(.08, .08, .42, s * .2, .95, -.3, hood, h); arm.rotation.x = .5; }
      w.B(.4, .05, .4, 0, .42, -.55, w.mat(0x2a2c33, DARK), h); w.C(.03, .42, 0, .21, -.55, w.mat(0x2a2c33, STEEL), { parent: h });
      // attack line from the laptop to where the dome stops it
      const from = new THREE.Vector3(x, .95, z), dir = new THREE.Vector3(0, 1.15, 0).sub(from).normalize(), hit = new THREE.Vector3(0, 1.15, 0).addScaledVector(dir, -1.98);
      const ln = w.line([from, hit], redLine); const sp = w.S(.07, hit.x, hit.y, hit.z, spark);
      const pk = w.S(.035, 0, 0, 0, spark);
      w.tick(t => { const u = (t * .7 + i * .4) % 1; pk.position.lerpVectors(from, hit, u); sp.scale.setScalar(.05 + .05 * Math.abs(Math.sin(t * 9 + i))); });
      const tag = w.label(i ? '403 blocked' : 'threat blocked', hit.x, hit.y + .22, hit.z, { size: .08, o: .9 }); tag.material.color.set(0xff6b61); tag.userData.e.tone = 'raw';
      // E: cut their session. They sag back in the chair, the screen goes dark, the attack stops.
      scr.material = w.mat(0xff3b31 + i, { glow: 1.6 });
      const sm2 = scr.material, red0 = sm2.color.clone(), off = new THREE.Color(0x0b0c0f);
      const lean = w.group(0, .45, -.55, h), arms = h.children.filter(o => o.scale.x === .08 && o.scale.z === .42);
      for (const o of [torso, hd, face, ...arms]) { lean.add(o); o.position.y -= .45; o.position.z += .55; }
      const bye = w.label('session killed', hit.x, hit.y + .22, hit.z, { size: .08, o: .9, tone: 'raw' }); bye.material.color.set(0x30d158); bye.userData.e.mul = 0;
      w.use({ label: ['Kick the attacker off', 'Let them reconnect'], at: [x, z], y: .95, r: 1.05, dur: 1.2,
        pose: (t, e) => { const p = reachPose(t, swing(e, 1.2), 1.0); p.elR = [-30 * swing(e, 1.2), 0, 0]; return p; },
        anim: k => {
          lean.rotation.x = -.32 * k; for (const a of arms) a.rotation.x = .5 - .9 * k;
          sm2.color.copy(red0).lerp(off, k); sm2.emissive.copy(sm2.color); sm2.emissiveIntensity = 1.6 * (1 - k) + .05;
          const live = k < .5; ln.visible = pk.visible = sp.visible = live;
          tag.userData.e.mul = clamp01(1 - k * 2); bye.userData.e.mul = clamp01(k * 2 - 1);
        } });
    });
    // the AI agent: a small neural net over a console
    const net = w.group(-1.2, 2.45, -1.4), layers = [3, 4, 4, 2], nodes = [], nm = w.mat(0x7cc0ff, { glow: 2 });
    layers.forEach((n, li) => { nodes.push([]); for (let i = 0; i < n; i++) nodes[li].push(w.S(.032, li * .3, (i - (n - 1) / 2) * .2, 0, nm, net)); });
    for (let li = 0; li < layers.length - 1; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) w.line([a.position, b.position], w.lineMat(0x7cc0ff, .3), net);
    w.tick(t => { nodes.flat().forEach((d, i) => d.scale.setScalar(.026 + .018 * Math.max(0, Math.sin(t * 2.4 - d.position.x * 7 + i)))); net.position.y = 2.45 + Math.sin(t * .6) * .05; });
    w.label('AI agent', -.75, 2.95, -1.4, { size: .085, tone: 'acc' });
    // E: spin the shield (the lock clicks open and shut), ask the agent for a scan, pulse the firewall
    w.use({ label: 'Spin the shield', at: [1.25, -1.3], y: 2.2, r: .8, once: true, dur: 1.6,
      pose: (t, e) => reachPose(t, swing(e, 1.6), 2.1),
      anim: (k, u, t) => {
        const tt = reduceMotion ? 0 : t, s = ease(clamp01(u.e / 1.6));
        shield.rotation.y = Math.sin(tt * .7) * .6 + (Math.max(0, u.n - 1) + (u.n ? s : 0)) * 6.2832;
        shield.position.y = 2.55 + Math.sin(tt * .9) * .06 + Math.sin(Math.PI * s) * .14;
        hasp.position.y = .005 + .035 * Math.sin(Math.PI * clamp01(u.e / .7));
      } });
    const allNodes = nodes.flat(), scan = w.label('scan done: 0 threats', -.75, 2.0, -1.4, { size: .08, tone: 'acc' }); scan.userData.e.mul = 0;
    w.use({ label: 'Ask the AI agent', at: [-1.2, -1.4], y: 2.0, r: .8, once: true, dur: 2.6,
      pose: (t, e) => e < 1.1 ? reachPose(t, swing(e, 1.1), 1.9, 'L') : alive('thinking', t),
      anim: (k, u, t) => {
        scan.userData.e.mul = clamp01((u.e - 1.4) / .3) * clamp01((4.2 - u.e) / .6);
        if (u.e > 2.4) return;
        const tt = reduceMotion ? 0 : t, front = u.e / 1.8 * 1.3 - .2;
        allNodes.forEach((d, j) => { const g = Math.exp(-((d.position.x - front) ** 2) / .012); d.scale.setScalar(.026 + .018 * Math.max(0, Math.sin(tt * 2.4 - d.position.x * 7 + j)) + .03 * g); });
      } });
    w.use({ label: 'Pulse the firewall', at: [0, 0], y: 1.2, r: .9, once: true, dur: 1.4,
      pose: (t, e) => bothPose(t, swing(e, 1.4), 1.3),
      anim: (k, u, t) => {
        const s = ease(clamp01(u.e / 1.4));
        dome.scale.setScalar(1 + .12 * Math.sin(Math.PI * s));
        dome.rotation.y = (reduceMotion ? 0 : t * .05) + (Math.max(0, u.n - 1) + (u.n ? s : 0)) * 1.2566;
      } });
    drift(w, [
      ['az vm list -d --query "[?powerState==\'VM running\']"', -1.3, 1.7, -2.4, { size: .075 }],
      ['$ sudo dnf update --security\n  15 / 15 findings fixed', 1.3, 1.5, -2.5, { size: .075 }],
      ['agent.run({ tools: [get_stock, list_low_cover] })', .2, 3.2, -2.6, { size: .075 }],
    ]);
  });

  // 2. Flex and Count: a gym.
  mkWorld('flex', { floor: 0x3a3a40, floorRough: .92, floorTex: 'rubber', floorRep: 32, floorBump: .3, acc: 0xFF2A2F }, w => {
    const steel = w.mat(0x5a5e69, STEEL), chrome = w.mat(0xc4c7cf, { rough: .25, metal: 1 }), rubber = w.mat(0x1b1b1f, { rough: .8 }), red = w.mat(0xd0181d, { rough: .6 });
    // back wall with mirrors
    w.B(11, 3.6, .2, 0, 1.8, -4.1, w.mat(0x8a5a48, { rough: .9, map: 'brick', rep: 2 }));
    for (const x of [-3.3, -1.1, 1.1, 3.3]) { w.B(2.1, 2.3, .03, x, 1.45, -3.98, w.mat(0x9fb2c4, { rough: .08, metal: 1 })); w.B(2.16, .05, .05, x, 2.62, -3.97, steel); w.B(2.16, .05, .05, x, .28, -3.97, steel); }
    for (const x of [-3, 0, 3]) w.B(1.8, .04, .22, x, 3.3, -1.5, w.mat(0xfff4e0, { glow: 1.5 })); // lights
    // power rack with a loaded bar
    for (const x of [-.78, .78]) for (const z of [-1.9, -2.8]) w.B(.09, 2.35, .09, x, 1.175, z, steel);
    for (const z of [-1.9, -2.8]) w.B(1.65, .09, .09, 0, 2.35, z, steel);
    for (const x of [-.78, .78]) { w.B(.09, .09, .99, x, 2.35, -2.35, steel); w.B(.09, .09, .99, x, .05, -2.35, steel); w.B(.2, .06, .14, x, 1.4, -1.8, red); }
    for (let i = 0; i < 6; i++) w.C(.02, 1.5, 0, 2.35, -2.0 - i * .13, chrome, { axis: 'x', seg: 8 }); // pull-up bars
    for (const x of [-.78, .78]) w.B(.07, .07, .44, x, 2.35, -1.68, steel); // arms that hold the front pull-up bar out past the barbell
    w.C(.019, 1.72, 0, 2.35, -1.48, chrome, { axis: 'x', seg: 12 }); // the pull-up bar
    w.C(.016, 2.25, 0, 1.47, -1.8, chrome, { axis: 'x', seg: 12 });
    for (const s of [-1, 1]) { w.C(.3, .05, s * .98, 1.47, -1.8, red, { axis: 'x', seg: 32 }); w.C(.3, .05, s * 1.04, 1.47, -1.8, rubber, { axis: 'x', seg: 32 }); w.C(.19, .035, s * 1.095, 1.47, -1.8, w.mat(0x2f6fdf, { rough: .6 }), { axis: 'x', seg: 28 }); w.C(.035, .08, s * 1.14, 1.47, -1.8, chrome, { axis: 'x', seg: 12 }); }
    const bar = w.group(0, 1.47, -1.8);
    for (const o of w.g.children.slice(-10, -1)) { bar.add(o); o.position.y -= 1.47; o.position.z += 1.8; }
    // dumbbell rack
    const dr = w.group(-2.9, 0, -2.2, w.g, .55);
    for (const x of [-.95, .95]) w.B(.06, 1.0, .5, x, .5, 0, steel, dr);
    [.42, .86].forEach((y, lv) => { const sh = w.B(1.9, .04, .44, 0, y, 0, steel, dr); sh.rotation.x = -.18; for (let i = 0; i < 6; i++) { const x = -.78 + i * .31, s = .72 + (i + lv * 2) * .05; w.C(.014, .2, x, y + .1, 0, chrome, { axis: 'z', parent: dr, seg: 8 }); for (const z of [-.11, .11]) w.C(.062 * s, .1, x, y + .1, z, rubber, { axis: 'z', parent: dr, seg: 12 }); } });
    // bench
    const bn = w.group(2.6, 0, -1.9, w.g, -.7);
    w.B(1.25, .09, .32, 0, .47, 0, red, bn); w.B(1.1, .05, .1, 0, .4, 0, steel, bn);
    for (const x of [-.48, .48]) { w.B(.06, .4, .06, x, .2, 0, steel, bn); w.B(.06, .05, .46, x, .025, 0, steel, bn); }
    // plate tree, kettlebells, a water bottle
    w.C(.03, 1.25, 3.5, .625, -3.0, steel); w.B(.6, .05, .6, 3.5, .025, -3.0, steel);
    [[.3, .26, red], [.52, .22, rubber], [.74, .18, rubber], [.94, .15, w.mat(0x2f6fdf, { rough: .6 })]].forEach(([y, r, m]) => { w.C(r, .05, 3.42, y, -3.0, m, { axis: 'x', seg: 24 }); w.C(r, .05, 3.58, y, -3.0, m, { axis: 'x', seg: 24 }); });
    const treePlates = w.g.children.slice(-8);
    [[-1.9, -3.2, .16], [-1.55, -3.3, .13]].forEach(([x, z, r]) => { w.S(r, x, r, z, rubber); const hd = w.M(new THREE.TorusGeometry(r * .62, r * .16, 8, 16), x, r * 1.75, z, rubber); hd.rotation.y = .5; });
    const kbs = [w.g.children.slice(-4, -2), w.g.children.slice(-2)];
    const BOX = 0; // the bottle stands on the floor
    w.C(.04, .22, 2.2, BOX + .11, -1.3, w.mat(0x2f6fdf, { rough: .4 })); w.C(.025, .04, 2.2, BOX + .24, -1.3, w.mat(0xffffff));
    const bottle = w.group(2.2, BOX, -1.3);
    for (const o of w.g.children.slice(-3, -1)) { bottle.add(o); o.position.x -= 2.2; o.position.y -= BOX; o.position.z += 1.3; }
    // E: most of these need free hands, so the dumbbells go down first; the bench presses the ones you carry
    const free = () => !carry, sqDepth = e => e < 1.1 ? 0 : wave01(e - 1.1, 3, .2);
    // an ass-to-grass back squat: d 0 standing, 1 hips well below the knees. Angles are from straight down; the feet stay flat where they stood
    const sqGeo = d => {
      const h = 18 * d, s = 14 * d, c = 8 * d, th = -118 * d, sh = 36 * d;
      const y = .45 * Math.cos(th * D) + .44 * Math.cos(sh * D) - .89, z = .45 * Math.sin(th * D) + .44 * Math.sin(sh * D);
      return { h, s, c, th, sh, y, z };
    };
    // the back squat: face the rack, dip under the bar, stand it up, walk back 3 steps, squat until E, then walk it back in and rack it
    const SQ_Z = -1.88, WALK = .72, IN = 1.2, OUT = 1.65, REPS = IN + OUT + .2, LEAVE = 2.7;
    const steps = (k, n = 3) => { const s = Math.min(n - 1e-6, Math.max(0, k * n)), i = Math.floor(s), f = s - i; return { back: (i + ease(f)) / n, leg: i % 2, lift: Math.sin(Math.PI * f) * (k > 0 && k < 1 ? 1 : 0) }; };
    const sqState = u => { // depth d, walk-out distance back, the stepping leg, and whether the bar is on the back
      const e = u.e, l = u.out;
      let d = 0, back = 0, leg = 0, lift = 0, onBack = e > .85;
      if (e < IN) d = .3 * (e < .35 ? ease(e / .35) : 1 - ease(clamp01((e - .6) / .55)));
      else if (e < IN + OUT) { const s = steps((e - IN) / OUT); back = s.back; leg = s.leg; lift = s.lift; }
      else { back = 1; d = e < REPS ? 0 : wave01(e - REPS, 3, .2); }
      if (l >= 0) {
        d *= 1 - ease(clamp01(l / .5)); // stand up from wherever the rep was
        if (l > .5) { const s = steps(clamp01((l - .5) / OUT)); back = 1 - s.back; leg = s.leg; lift = s.lift; }
        const r = l - .5 - OUT; if (r > 0) { d = .3 * Math.sin(Math.PI * clamp01(r / .5)); if (r > .25) onBack = false; }
      }
      return { d, back: back * WALK, leg, lift, onBack };
    };
    w.use({ label: 'Squat the bar', at: [-.5, -1.75], y: 1.5, r: 1.1, hold: true, outro: LEAVE, freeHands: true, spot: [0, SQ_Z, Math.PI], stop: 'Rack the bar',
      pose: (t, e, u) => {
        const s = sqState(u), d = s.d, g = ease(clamp01(e / .5)), p = alive('relaxed', t), q = sqGeo(d);
        p.y = q.y; p.z = q.z - s.back; p.hips = [q.h, 0, 0]; p.spine = [q.s, 0, 0]; p.chest = [q.c, 0, 0]; p.neck = [0, 0, 0]; p.head = [-30 * d, 0, 0];
        p.hpL = [q.th - q.h, 0, 14 * d]; p.hpR = [q.th - q.h, 0, -14 * d]; p.knL = p.knR = [q.sh - q.th, 0, 0]; p.anL = p.anR = [-q.sh, 0, 0];
        if (s.lift) { const n = s.leg ? 'R' : 'L'; p['hp' + n] = [p['hp' + n][0] + 14 * s.lift, 0, p['hp' + n][2]]; p['kn' + n] = [p['kn' + n][0] + 38 * s.lift, 0, 0]; p.y += .015 * s.lift; } // stepping back: that foot lifts and swings behind
        p.shL = [15 * g, 0, 8 + 32 * g]; p.shR = [15 * g, 0, -8 - 32 * g]; p.elL = [0, 0, 119 * g]; p.elR = [0, 0, -119 * g];
        return p;
      },
      anim: (k, u, t, dt) => { // the bar rides on the upper back (the figure faces the rack, so behind it is +z here)
        let ty = 1.47, tz = -1.8;
        if (useCur === u) {
          const s = sqState(u);
          if (s.onBack) {
            const q = sqGeo(s.d), a1 = q.h * D, a2 = a1 + q.s * D, a3 = a2 + q.c * D;
            const sy = 1 + q.y + .12 * Math.cos(a1) + .2 * Math.cos(a2) + .15 * Math.cos(a3), sz = q.z - s.back + .12 * Math.sin(a1) + .2 * Math.sin(a2) + .15 * Math.sin(a3);
            ty = sy + .04; tz = SQ_Z - sz + .08;
          }
        }
        const f = 1 - Math.exp(-dt * (reduceMotion ? 60 : 9));
        bar.position.y += (ty - bar.position.y) * f; bar.position.z += (tz - bar.position.z) * f;
      } });
    // pull-ups on the front bar: the hands are solved onto the bar every frame, so they stay put while the body goes up and down
    const PU_Y = 2.35, PU_Z = -1.48, PU_SPOT = -1.58, PU_HANG = PU_Y - .6 - 1.47;
    w.use({ label: 'Do pull-ups', at: [.5, -1.6], y: 2.4, r: 1.1, hold: true, freeHands: true, spot: [0, PU_SPOT, 0], stop: 'Drop down', outro: .6,
      pose: (t, e, u) => {
        const p = alive('relaxed', t), drop = u.out >= 0 ? ease(clamp01(u.out / .6)) : 0, up = ease(clamp01(e / .45)) * (1 - drop);
        const c = e < .9 ? 0 : wave01(e - .9, 2.8, .25) * (1 - ease(clamp01((u.out >= 0 ? u.out : 0) / .3)));
        p.y = up * (PU_HANG + .46 * c); p.z = -.03 * c; p.hips = p.spine = p.chest = [0, 0, 0]; p.neck = [-6 * c, 0, 0]; p.head = [-14 * c, 0, 0];
        p.hpL = [-14 * up, 0, 4]; p.hpR = [-8 * up, 0, -4]; p.knL = [62 * up, 0, 0]; p.knR = [52 * up, 0, 0]; p.anL = p.anR = [20 * up, 0, 0]; // knees bent, feet off the floor
        const reach = ease(clamp01(e / .3)) * (1 - drop);
        for (const sd of [1, -1]) {
          const n = sd > 0 ? 'L' : 'R', S = aV(sd * .245, 1.47 + p.y, p.z), bar = aV(sd * .4, PU_Y, PU_Z - PU_SPOT), down = aV(sd * .32, .9 + p.y, .05);
          const a = armIK(S, down.lerp(bar, reach), aV(sd, -.2, .25), aV(0, 0, 1));
          p['sh' + n] = a[0]; p['el' + n] = a[1]; p['wr' + n] = a[2];
        }
        return p;
      } });
    // one arm of the bench press, solved so the forearm stays upright and the palm faces the feet. s: 1 left, -1 right; k: 0 top, 1 bottom
    const pV = (x, y, z) => new THREE.Vector3(x, y, z), pQ = new THREE.Quaternion(), pE = new THREE.Euler(), pM = new THREE.Matrix4(), R2D = 180 / Math.PI;
    const pressArm = (s, k) => {
      const u = pV(s * .06, -.12, 1).normalize().lerp(pV(s * .8, -.45, -.4).normalize(), k).normalize(), f = pV(-s * .07 * (1 - k), -.04, 1).normalize();
      const z = f.clone().addScaledVector(u, -f.dot(u)); if (z.lengthSq() < 1e-8) z.set(0, 1, 0); z.normalize();
      const y = u.clone().negate(), x = pV(0, 0, 0).crossVectors(y, z), ang = Math.acos(Math.max(-1, Math.min(1, f.dot(u))));
      pQ.setFromRotationMatrix(pM.makeBasis(x, y, z)); pE.setFromQuaternion(pQ, 'XYZ'); const sh = [pE.x * R2D, pE.y * R2D, pE.z * R2D];
      const zh = z.clone().multiplyScalar(Math.cos(ang)).addScaledVector(u, -Math.sin(ang)); // the hand's own z after the elbow bends
      return [sh, [-ang * R2D, 0, 0], [0, Math.atan2(-x.y, -zh.y) * R2D, 0]];
    };
    // the bench: lie back along it, hips near the foot end, feet on the floor
    const benchSpot = [2.925, -1.626, .871], lie = (t, e) => { const p = benchPose(t, e); p.y = -.38; p.hpL = [25, 0, 14]; p.hpR = [25, 0, -14]; p.knL = p.knR = [70, 0, 0]; return p; };
    w.use({ label: 'Dumbbell bench press', at: [2.6, -1.9], y: .5, r: 1, hold: true, when: () => carry, spot: benchSpot, stop: 'Sit up',
      pose: (t, e) => { // a real press: bells meet over the chest, elbows drop below the bench with the forearms upright; the wrists turn so the grip stays overhand and the handles stay in line with the shoulders
        const p = lie(t, e), k = wave01(e, 2.4, .25);
        p.pec = Math.pow(1 - k, 1.5); // the chest squeezes as the bells meet at the top
        for (const s of [1, -1]) { const a = pressArm(s, k), n = s > 0 ? 'L' : 'R'; p['sh' + n] = a[0]; p['el' + n] = a[1]; p['wr' + n] = a[2]; }
        return p;
      } });
    w.use({ label: 'Lie on the bench', at: [2.6, -1.9], y: .5, r: 1, hold: true, when: free, spot: benchSpot, stop: 'Get up',
      pose: t => { const p = lie(t, 0); p.shL = [-15, 0, 30]; p.shR = [-15, 0, -30]; p.elL = p.elR = [-70, 0, 0]; return p; } });
    // the top plate on the near horn comes off and goes back
    const plate = treePlates[6];
    w.use({ label: 'Lift a plate off', at: [3.5, -3.0], y: .94, r: 1, once: true, freeHands: true, dur: 2.6,
      pose: (t, e) => bothPose(t, swing(e, 2.6), .95),
      anim: (k, u) => { const s = swing(u.e, 2.6); plate.position.x = 3.42 - .17 * s; plate.position.y = .94 + .05 * s; plate.rotation.y = .12 * Math.sin(u.e * 5) * s; } });
    // kettlebells: squat, lift it to the hips, set it back down
    const dip = e => e < .7 ? ease(e / .7) : e < .9 ? 1 : e < 1.6 ? 1 - ease((e - .9) / .7) : e < 2 ? 0 : e < 2.6 ? ease((e - 2) / .6) : 1 - ease(clamp01((e - 2.6) / .6));
    kbs.forEach(([ball, hnd], i) => {
      const [x, z, r] = [[-1.9, -3.2, .16], [-1.55, -3.3, .13]][i], lift = .85 - r * 1.75;
      w.use({ label: 'Lift the kettlebell', at: [x, z], y: .3, r: .8, once: true, freeHands: true, dur: 3.2, spot: [x, z + .27, Math.PI],
        pose: (t, e) => { const d = dip(e), p = squatPose(d, t); p.shL = [-40 * d - 25 * (1 - d), 0, -8]; p.shR = [-40 * d - 25 * (1 - d), 0, 8]; return p; },
        anim: (k, u) => { const up = u.e > .9 && u.e < 2.6 ? 1 - dip(u.e) : 0; ball.position.y = r + lift * up; hnd.position.y = r * 1.75 + lift * up; } });
    });
    // the water bottle: squat down for it on the floor, bring it to the mouth, drink, put it back. The bottle rides the right hand the whole time
    const hW = new THREE.Vector3(), mW = new THREE.Vector3(), bUp = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), bQ = new THREE.Quaternion(), iQ = new THREE.Quaternion(), dUp = new THREE.Vector3();
    const dn = e => e < .5 ? ease(e / .5) : e < .95 ? 1 : e < 1.35 ? 1 - ease((e - .95) / .4) : e < 2.7 ? 0 : e < 3.15 ? ease((e - 2.7) / .45) : e < 3.6 ? 1 : 1 - ease(clamp01((e - 3.6) / .4)); // squat down to it (held at the bottom so the hand gets there)
    const sip = e => e < 1.3 ? 0 : e < 1.7 ? ease((e - 1.3) / .4) : e < 2.35 ? 1 : e < 2.7 ? 1 - ease((e - 2.35) / .35) : 0; // 0 at the side, 1 at the mouth
    const tip = e => clamp01((e - 1.55) / .25) * clamp01((2.45 - e) / .25); // tilted up while drinking
    const GRIP = .17, SPINE = 20, gW = new THREE.Vector3();
    w.use({ label: 'Drink some water', at: [2.2, -1.3], y: .25, r: .8, once: true, freeHands: true, dur: 4, spot: [2.2, -1.0, Math.PI],
      pose: (t, e) => { // squat down; the right hand is solved in the chest's frame: onto the bottle on the floor, down by the side, then up to the mouth
        const d = dn(e), s = sip(e), k = tip(e), p = squatPose(d, t);
        p.spine = [p.spine[0] + SPINE * d, 0, 0]; p.y -= .11 * d; // all the way down, feet flat on the floor p.head = [p.head[0] - 20 * k, 0, 0]; p.neck = [-8 * k, 0, 0];
        gW.set(2.2, BOX + GRIP, -1.3); bottle.parent.localToWorld(gW); J.chest.worldToLocal(gW);
        const low = aV(-.25, -.42, .26), T = s > 0 ? low.lerp(aV(-.04, .3 + .04 * k, .3), s) : low.lerp(gW, d);
        const a = armIK(aV(-.245, .15, 0), T, aV(-1, -.5, -.2), aV(1, 0, 0));
        p.shR = a[0]; p.elR = a[1]; p.wrR = a[2];
        return p;
      },
      anim: (k, u) => {
        const e = u.e, grab = clamp01((e - .8) / .15), let_ = clamp01((e - 3.45) / .18), held = grab * (1 - let_);
        if (held <= 0) { bottle.position.set(2.2, BOX, -1.3); bottle.quaternion.identity(); return; }
        J.handR.getWorldPosition(hW); J.head.getWorldPosition(mW);
        bottle.parent.getWorldQuaternion(iQ).invert();
        const d = tip(e); dUp.copy(mW).sub(hW).setY(0).normalize().addScaledVector(Y, -.35).normalize(); // drinking: the cap points back at the mouth, the base up
        bUp.copy(Y).lerp(dUp, d).normalize().applyQuaternion(iQ);
        bQ.setFromUnitVectors(Y, bUp);
        bottle.parent.worldToLocal(hW); hW.addScaledVector(bUp, -GRIP); // the hand holds it near the top
        bottle.position.set(2.2, BOX, -1.3).lerp(hW, held); bottle.quaternion.identity().slerp(bQ, held);
      } });
    drift(w, [['strict rep', -1.5, 2.7, -1.6, { size: .085, tone: 'acc' }], ['elbow 47° → rep', 1.6, 2.9, -1.6, { size: .085 }], ['on-device · nothing uploaded', 0, 3.1, -3.4, { size: .08 }]], 1.0);
  });

  // 3. Time Log: a busy day, all in one room.
  mkWorld('timelog', { floor: 0x9a7350, floorRough: .5, floorTex: 'wood', floorRep: 14, acc: 0x0A84FF }, w => {
    w.B(11, 3.6, .2, 0, 1.8, -3.6, w.mat(0x3d4a5e, { rough: .95, map: 'plaster', rep: 2 }));
    // a window with daylight, and a rug
    const win = w.group(2.6, 2.05, -3.48); const glass = w.B(1.5, 1.3, .03, 0, 0, 0, w.mat(0xcfe6ff, { glow: 1.5 }), win); for (const [bw, bh, bx, by] of [[1.6, .07, 0, .68], [1.6, .07, 0, -.68], [.07, 1.4, -.78, 0], [.07, 1.4, .78, 0], [.04, 1.3, 0, 0], [1.5, .04, 0, 0]]) w.B(bw, bh, .08, bx, by, .02, w.mat(0xf1ece2, { rough: .6 }), win);
    const rug = w.C(1.5, .012, 0, .006, -.2, w.mat(0x7a3b3b, { rough: 1, map: 'velvet', rep: 3 }), { seg: 48 }); rug.castShadow = false;
    w.B(11, .12, .05, 0, .06, -3.48, w.mat(0xe9e4da, { rough: .7 }));
    // wall clock
    const clock = w.group(0, 2.35, -3.46);
    w.C(.62, .06, 0, 0, 0, w.mat(0x15161a, STEEL), { axis: 'z', parent: clock, seg: 48 }); w.C(.56, .062, 0, 0, .004, w.mat(0xf4f1ea, { rough: .8 }), { axis: 'z', parent: clock, seg: 48 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, tk = w.B(i % 3 ? .02 : .035, i % 3 ? .07 : .11, .01, Math.sin(a) * .47, Math.cos(a) * .47, .04, 0x15161a, clock); tk.rotation.z = -a; }
    const hand = (len, wd, m) => { const p = w.group(0, 0, .05, clock); w.B(wd, len, .012, 0, len / 2 - .04, 0, m, p); return p; };
    const hr = hand(.3, .035, 0x15161a), mn = hand(.45, .024, 0x15161a), sc = hand(.5, .01, w.mat(0xff453a, { glow: .6 }));
    w.tick(t => { mn.rotation.z = -t * .35; hr.rotation.z = -t * .35 / 12 - 1; sc.rotation.z = -Math.floor(t * 2) / 60 * 6.2832 * 3; });
    // a wall planner made of the day's tiles
    const tiles = [['Work', 0x3A7BD5], ['School', 0x7B4FD6], ['Gym', 0xC99A1E], ['Transport', 0x7F8A93], ['Eat', 0x6FA832], ['Scroll', 0xD94C4C], ['Sleep', 0x4F5BA6], ['Coaching', 0xD9772B], ['Content', 0xC2478E]];
    const board = w.group(-2.35, 2.0, -3.47); w.B(2.0, 1.5, .04, 0, 0, 0, w.mat(0xf0ece3, { rough: .9 }), board); w.B(2.08, 1.58, .03, 0, 0, -.01, w.mat(0x6b5138, { rough: .7 }), board);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { if (rnd(r * 6 + c, 5) < .2) continue; w.B(.27, .26, .012, -.8 + c * .32, .5 - r * .33, .03, w.mat(tiles[Math.floor(rnd(r * 6 + c, 2) * 9)][1], { rough: .8 }), board); }
    // work desk: laptop, lamp, mug, books
    const desk = w.group(2.5, 0, -2.4, w.g, -.5); const scr = laptopDesk(w, desk, 0x6fb6ff);
    w.C(.06, .02, -.4, .775, -.15, 0x15161a, { parent: desk }); const arm = w.B(.02, .42, .02, -.4, .97, -.15, 0x15161a, desk); arm.rotation.z = -.3; const shade = w.C(.09, .1, -.3, 1.18, -.15, 0x15161a, { parent: desk, r2: .04 }); const bulb = w.S(.03, -.3, 1.13, -.15, w.mat(0xffe2a8, { glow: 3 }), desk);
    const lampBeam = w.M(new THREE.ConeGeometry(.36, .4, 24, 1, true), -.3, .95, -.15, w.beam(0xffd58a, .1), desk);
    const mug = w.C(.04, .09, .38, .81, .12, w.mat(0xf4f1ea, { rough: .5 }), { parent: desk }); w.B(.26, .04, .19, .32, .785, -.14, 0x8a2f2f, desk); const book = w.B(.24, .04, .18, .33, .825, -.14, 0x2f5d8a, desk);
    w.B(.44, .05, .44, 0, .46, .6, w.mat(0x1c1c20, DARK), desk); w.B(.44, .5, .05, 0, .72, .82, w.mat(0x1c1c20, DARK), desk); w.C(.03, .44, 0, .22, .6, w.mat(0x55585f, STEEL), { parent: desk });
    // the rest of the day by the wall: gym bag, a dumbbell, a backpack, shoes
    const bag = w.C(.2, .62, -2.6, .21, -2.6, w.mat(0x1d2430, { rough: .9 }), { axis: 'x', seg: 16 }); w.B(.3, .03, .04, -2.6, .42, -2.6, w.mat(0xd0181d));
    w.C(.012, .26, -1.9, .07, -2.9, w.mat(0xc4c7cf, STEEL), { axis: 'x', seg: 8 }); for (const s of [-1, 1]) w.C(.07, .09, -1.9 + s * .13, .07, -2.9, 0x101012, { axis: 'x', seg: 12 });
    const db = w.group(-1.9, .07, -2.9);
    for (const o of w.g.children.slice(-4, -1)) { db.add(o); o.position.x += 1.9; o.position.y -= .07; o.position.z += 2.9; }
    const pack = w.B(.34, .46, .2, 1.2, .23, -3.2, w.mat(0x3a4a6b, { rough: .9 })); const pocket = w.B(.26, .2, .05, 1.2, .2, -3.08, w.mat(0x2b3852, { rough: .9 }));
    // the tiles of the day also circle the figure, like the app
    tiles.forEach(([name, col], i) => {
      const s = w.label(name, 0, 0, 0, { bg: '#' + col.toString(16).padStart(6, '0'), sans: true, weight: 700, size: .085, tone: 'raw', o: .95 });
      w.tick(t => { const a = t * .2 + i / tiles.length * 6.2832; s.position.set(Math.cos(a) * 1.9, .7 + (i * .37) % 1.9 + Math.sin(t * .9 + i) * .06, Math.sin(a) * 1.5 - .6); s.userData.e.mul = Math.min(1, Math.max(0, (.2 - s.position.z) / .8)); });
    });
    // E: sit and work, the lamp, the mug, the books, the clock, the planner, the blinds, and the things by the wall
    const scrMat = scr.material, focus = w.label('Work · 1h 25m focused', 0, 1.25, -.1, { size: .06, tone: 'acc', parent: desk }); focus.userData.e.mul = 0;
    w.use({ label: 'Sit and type', at: [2.212, -1.873], y: .9, r: .85, hold: true, spot: [2.212, -1.873, 2.6416], stop: 'Stand up',
      pose: (t, e) => { // hands rest on the keyboard (solved onto it), fingers tapping in turn
        const p = sitPose(t), k = ease(clamp01(e / .6)); p.spine = p.chest = [0, 0, 0]; p.neck = [8 * k, 0, 0]; p.head = [14 * k, 0, 0];
        for (const sd of [1, -1]) {
          const n = sd > 0 ? 'L' : 'R', tap = .012 * Math.max(0, Math.sin(t * 13 + (sd > 0 ? 0 : 1.9))) * k;
          const S = aV(sd * .245, 1.47 + p.y, 0), rest = aV(sd * .3, .62, .12), key = aV(sd * .1, .815 + tap, .5);
          const a = armIK(S, rest.lerp(key, k), aV(sd, -.6, -.3), aV(0, -1, 0));
          p['sh' + n] = a[0]; p['el' + n] = a[1]; p['wr' + n] = a[2];
        }
        return p;
      },
      anim: (k, u, t) => { scrMat.emissiveIntensity = 1.6 + .9 * k + (k > .5 ? .08 * Math.sin(t * 9) : 0); focus.userData.e.mul = k; } });
    bulb.material = w.mat(0xffe2a9, { glow: 3 });
    const bulbMat = bulb.material, lampLight = new THREE.PointLight(0xffd58a, 1.5, 2.6, 2); lampLight.position.set(-.3, 1.05, -.15); lampLight.castShadow = false; desk.add(lampLight);
    w.use({ label: ['Turn off the lamp', 'Turn on the lamp'], at: [2.265, -2.7], y: .9, r: .95, dur: 1.1, speed: 9,
      pose: (t, e) => reachPose(t, swing(e, 1.1), .85, 'L'),
      anim: k => { const on = 1 - k; bulbMat.emissiveIntensity = .05 + 2.95 * on; lampBeam.visible = on > .5; lampLight.intensity = 1.5 * on; } });
    w.use({ label: 'Pick up the mug', at: [2.776, -2.113], y: .85, r: .85, once: true, dur: 2.4,
      pose: (t, e) => reachPose(t, swing(e, 2.4), 1.0),
      anim: (k, u) => { const s = swing(u.e, 2.4); mug.position.y = .81 + .3 * s; mug.rotation.x = .4 * s * clamp01((u.e - .7) / .3) * clamp01((1.8 - u.e) / .3); } });
    w.use({ label: 'Flip through a book', at: [2.848, -2.37], y: .85, r: .66, once: true, dur: 2.6,
      pose: (t, e) => bothPose(t, swing(e, 2.6), 1.0),
      anim: (k, u) => { const s = swing(u.e, 2.6); book.position.y = .825 + .2 * s; book.rotation.x = .9 * s; book.rotation.z = .06 * s * Math.sin(u.e * 7); } });
    w.use({ label: 'Wind the clock', at: [0, -3.46], y: 2.35, r: 1.3, once: true, dur: 1.8,
      pose: (t, e) => reachPose(t, swing(e, 1.8), 2.2),
      anim: (k, u, t) => {
        const tt = reduceMotion ? 0 : t, off = (Math.max(0, u.n - 1) + (u.n ? ease(clamp01(u.e / 1.6)) : 0)) * 6.2832;
        mn.rotation.z = -tt * .35 - off; hr.rotation.z = -tt * .35 / 12 - 1 - off / 12;
      } });
    // the planner: the tiles flip over in a wave and come up as a new day
    const tileMats = tiles.map(([, c]) => w.mat(c, { rough: .8 })), cards = board.children.slice(2), first = cards.map(c => c.material);
    const dayMat = (j, m) => m > 0 ? tileMats[Math.floor(rnd(j * 7 + m, 11) * 9)] : first[j];
    w.use({ label: 'Plan the day', at: [-2.35, -3.47], y: 2.0, r: 1.8, once: true, dur: 2,
      pose: (t, e) => reachPose(t, swing(e, 2), 2.0, 'L'),
      anim: (k, u) => {
        if (u.e > 2.2) return;
        cards.forEach((c, j) => {
          const col = Math.round((c.position.x + .8) / .32), row = Math.round((.5 - c.position.y) / .33), s = ease(clamp01((u.e - col * .09 - row * .06) / .5));
          c.rotation.y = s * Math.PI; c.material = dayMat(j, s < .5 ? u.n - 1 : u.n);
        });
      } });
    // blinds that roll down over the window and dim the daylight
    const blind = w.group(0, .65, .1, win), slat = w.mat(0xe9e3d6, { rough: .85 }), glassMat = glass.material;
    w.B(1.58, .06, .07, 0, .69, .1, w.mat(0xd9d2c4, { rough: .7 }), win);
    for (let i = 0; i < 12; i++) { const b = w.B(1.46, .1, .012, 0, -.055 - i * .107, 0, slat, blind); b.rotation.x = .25; }
    blind.scale.y = .001; blind.visible = false;
    w.use({ label: ['Close the blinds', 'Open the blinds'], at: [2.75, -3.48], y: 2.05, r: 1.6, dur: 1.4, speed: 2.2,
      pose: (t, e) => reachPose(t, swing(e, 1.4), 1.7),
      anim: k => { blind.scale.y = Math.max(.001, k); blind.visible = k > .01; glassMat.emissiveIntensity = 1.5 - 1.1 * k; } });
    // the gym bag: the zip runs along the top and a towel shows
    const slit = w.B(.46, .012, .07, -2.6, .398, -2.54, w.mat(0x08090b, { rough: 1 })), towel = w.B(.3, .07, .06, -2.6, .34, -2.54, w.mat(0xf2efe8, { rough: 1 })), tab = w.B(.03, .02, .04, -2.83, .41, -2.54, w.mat(0xc4c7cf, STEEL));
    slit.rotation.x = towel.rotation.x = tab.rotation.x = .3;
    w.use({ label: ['Unzip the gym bag', 'Zip it up'], at: [-2.6, -2.6], y: .42, r: .8, dur: 1.5, speed: 2.5,
      pose: (t, e) => reachPose(t, swing(e, 1.5), .4),
      anim: k => { slit.visible = k > .01; slit.scale.x = Math.max(.001, .46 * k); slit.position.x = -2.83 + .23 * k; tab.position.x = -2.83 + .46 * k; towel.visible = k > .25; towel.position.y = .34 + .09 * k; } });
    // the dumbbell: squat to it, stand, curl until E or a step, then it goes back on the floor
    const dbSquat = e => e < .6 ? ease(e / .6) : e < .8 ? 1 : 1 - ease(clamp01((e - .8) / .7)), dbCurl = e => e < 1.5 ? 0 : wave01(e - 1.5, 2.4, .2);
    w.use({ label: 'Curl the dumbbell', at: [-1.9, -2.9], y: .2, r: .75, hold: true, spot: [-1.655, -2.9, 0], stop: 'Put it down',
      pose: (t, e) => {
        if (e < 1.5) return squatPose(dbSquat(e), t);
        const p = alive('relaxed', t), c = dbCurl(e); p.shR = [0, 0, -8]; p.elR = [-(10 + 120 * c), 0, 0]; p.chest = [-3 * c, 0, 0];
        return p;
      },
      anim: (k, u, t, dt) => { // follows the right hand: shoulder at 1.47, elbow under it, hand .35 down the forearm
        let tx = -1.9, ty = .07, tz = -2.9;
        if (u.on && u.e > .8) {
          const up = u.e < 1.5 ? 1 - dbSquat(u.e) : 1, a = (10 + 120 * dbCurl(u.e)) * D;
          tx = -1.9 - .042 * up; ty = .07 + (1.173 - .35 * Math.cos(a) - .07) * up; tz = -2.9 + .35 * Math.sin(a) * up;
        }
        const f = 1 - Math.exp(-dt * (reduceMotion ? 60 : 6));
        db.position.x += (tx - db.position.x) * f; db.position.y += (ty - db.position.y) * f; db.position.z += (tz - db.position.z) * f;
      } });
    // the backpack: the front pocket folds down on its bottom seam
    const flap = w.group(1.2, .1, -3.08); flap.add(pocket); pocket.position.set(0, .1, 0);
    w.B(.22, .16, .006, 1.2, .2, -3.097, w.mat(0x14181f, { rough: 1 }));
    const nb = w.B(.17, .13, .02, 1.2, .2, -3.08, w.mat(0xe8e1d2, { rough: .8 })); nb.visible = false;
    w.use({ label: ['Open the backpack', 'Close the backpack'], at: [1.2, -3.2], y: .35, r: .72, dur: 1.4, speed: 3.5,
      pose: (t, e) => reachPose(t, swing(e, 1.4), .3),
      anim: k => { flap.rotation.x = 1.15 * k; nb.visible = k > .15; } });
    drift(w, [['gap: 45 min unlogged', 1.3, 1.5, -2.4, { size: .08, tone: 'acc' }], ['Alongside: Scroll', -1.3, 3.1, -2.6, { size: .08 }]], 1.0);
  });

  // Punla: a small counting room. The dashboard on the wall, coins moving between accounts, and a vault.
  mkWorld('pera', { floor: 0x7d6a55, floorRough: .45, floorTex: 'wood', floorRep: 14, acc: 0x2fd0b4 }, w => {
    const gold = w.mat(0xe0b040, { rough: .28, metal: .85 }), steel = w.mat(0x8f98a3, { rough: .32, metal: .9 }), dark = w.mat(0x14181c, DARK);
    w.B(11, 4, .2, 0, 2, -3.7, w.mat(0x2c5a50, { rough: .95, map: 'plaster', rep: 2 })); w.B(11, .14, .05, 0, .07, -3.58, w.mat(0xe4ddcf, { rough: .7 }));
    for (const x of [-2.4, 0, 2.4]) w.B(1.3, .03, .16, x, 3.4, -1.6, w.mat(0xfff1d8, { glow: 1.3 }));
    const rug = w.C(1.5, .012, 0, .006, -.2, w.mat(0x1f4a41, { rough: 1, map: 'velvet', rep: 3 }), { seg: 48 }); rug.castShadow = false;
    // the dashboard: total on top, a tile per account, money in and out under them
    const dash = w.group(-.85, 2.1, -3.52); w.B(2.5, 1.86, .06, 0, 0, 0, dark, dash); w.B(2.4, 1.76, .02, 0, 0, .03, w.mat(0x0b0d10, { rough: .35 }), dash);
    w.B(2.2, .36, .02, 0, .62, .045, w.mat(0x23262b, { rough: .6 }), dash); w.label('Total net worth', -.62, .7, .065, { tone: 'raw', size: .06, sans: true, flat: true, parent: dash, o: .7 });
    // the labels lie flat on the screen, so they still read when the camera swings to the side
    const peso = n => (n < 0 ? '-' : '') + '\u20b1' + Math.abs(n).toLocaleString('en-US');
    const accs = [['Cash', 0x2c8a4b, -.75, .2, 2150], ['Wallet', 0x2f6fff, 0, .2, 4820], ['Savings', 0xc4283a, .75, .2, 12400], ['Bank', 0xe8650f, -.75, -.18, 38900], ['Loan', 0x676b7c, 0, -.18, -9000], ['Dollars', 0x6d4bd0, .75, -.18, 2084]];
    let netWorth = accs.reduce((a, c) => a + c[4], 0), savings = accs[2][4];
    const netL = w.label(peso(netWorth), -.6, .57, .065, { tone: 'raw', size: .12, sans: true, weight: 700, flat: true, fit: '\u20b1999,999', parent: dash, o: 1 });
    const tiles = accs.map(([name, col, x, y, amt]) => { const t = w.B(.7, .33, .03, x, y, .05, w.mat(col, { rough: .55, glow: .25 }), dash); w.label(name, x, y + .065, .07, { tone: 'raw', size: .07, sans: true, weight: 700, flat: true, parent: dash, o: 1 }); t.userData.amt = w.label(peso(amt), x, y - .06, .07, { tone: 'raw', size: .06, sans: true, flat: true, fit: '-\u20b199,999', parent: dash, o: .85 }); return t; });
    for (let i = 0; i < 6; i++) { const a = .16 + rnd(i, 4) * .22, b = .08 + rnd(i, 7) * .16, x = -.92 + i * .365; w.B(.1, a, .02, x, -.8 + a / 2, .05, w.mat(0x30d158, { glow: .8 }), dash); w.B(.1, b, .02, x + .12, -.8 + b / 2, .05, w.mat(0xff5f57, { glow: .8 }), dash); }
    // coins hop from one account to another, and the tile they land on gives a small push
    const hops = [[0, 1], [2, 4], [3, 1], [5, 2]].map(([a, b], i) => ({ a: accs[a], b: accs[b], to: tiles[b], off: i / 4, c: w.C(.055, .018, accs[a][2], accs[a][3], .2, gold, { axis: 'z', parent: dash, seg: 24 }) }));
    w.tick(t => { for (const s of tiles) s.position.z = .05; for (const h of hops) {
      const u = (t * .16 + h.off) % 1, k = Math.min(1, u / .55), e = k * k * (3 - 2 * k);
      h.c.visible = u < .55; h.c.position.set(h.a[2] + (h.b[2] - h.a[2]) * e, h.a[3] + (h.b[3] - h.a[3]) * e + Math.sin(e * Math.PI) * .16, .12 + Math.sin(e * Math.PI) * .3); h.c.rotation.z = e * 9;
      if (u > .55 && u < .7) h.to.position.z = .05 + Math.sin((u - .55) / .15 * Math.PI) * .03;
    } });
    // the vault, a little open, with light coming out
    const vault = w.group(2.25, 1.45, -3.56);
    w.M(new THREE.TorusGeometry(1.0, .1, 12, 48), 0, 0, .02, steel, vault); const vaultGlow = w.C(.94, .03, 0, 0, .02, w.mat(0xffcf6b, { glow: .9 }), { axis: 'z', parent: vault, seg: 48 });
    const door = w.group(.98, 0, .1, vault, .42); w.C(.93, .13, -.95, 0, .07, w.mat(0x6f7882, { rough: .35, metal: .85 }), { axis: 'z', parent: door, seg: 48 }); w.M(new THREE.TorusGeometry(.7, .022, 8, 48), -.95, 0, .14, steel, door);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; w.C(.035, .03, -.95 + Math.cos(a) * .82, Math.sin(a) * .82, .145, steel, { axis: 'z', parent: door, seg: 10 }); }
    const wheel = w.group(-.95, 0, .24, door); w.M(new THREE.TorusGeometry(.27, .026, 10, 36), 0, 0, 0, gold, wheel); w.C(.07, .14, 0, 0, -.04, steel, { axis: 'z', parent: wheel }); for (let i = 0; i < 3; i++) { const b = w.B(.54, .03, .03, 0, 0, 0, gold, wheel); b.rotation.z = i * Math.PI / 3; }
    w.tick(t => { wheel.rotation.z = Math.sin(t * .35) * 1.6; });
    // savings as a bar chart of coins, on a low shelf
    const shelf = w.group(-2.45, 0, -2.2, w.g, .45); w.B(1.5, .34, .46, 0, .17, 0, w.mat(0x3f2d20, { rough: .6, map: 'wood', rep: 1 }), shelf); w.B(1.56, .04, .52, 0, .36, 0, w.mat(0xe4ddcf, { rough: .5 }), shelf);
    [3, 5, 4, 8, 11].forEach((n, i) => { for (let k = 0; k < n; k++) w.C(.105, .03, -.56 + i * .28 + (rnd(i * 12 + k, 3) - .5) * .014, .396 + k * .034, (rnd(i * 12 + k, 6) - .5) * .014, gold, { parent: shelf, seg: 24 }); });
    // a piggy bank on a round table, with a coin dropping in
    const tb = w.group(1.75, 0, -1.75, w.g, -.5), pink = w.mat(0xf08fa6, { rough: .4 });
    w.C(.4, .04, 0, .74, 0, w.mat(0xe4ddcf, { rough: .5 }), { parent: tb, seg: 32 }); w.C(.03, .72, 0, .37, 0, dark, { parent: tb }); w.C(.25, .03, 0, .015, 0, dark, { parent: tb, seg: 24 });
    const pig = w.group(0, .76, 0, tb); const body = w.S(.2, 0, .22, 0, pink, pig); body.scale.set(.25, .19, .19); w.C(.07, .07, .26, .22, 0, pink, { axis: 'x', parent: pig }); for (const s of [-1, 1]) { w.S(.012, .3, .225, s * .025, 0x8d3f55, pig); w.S(.016, .2, .3, s * .085, 0x15161a, pig); const ear = w.M(new THREE.ConeGeometry(.045, .09, 10), .12, .41, s * .09, pink, pig); ear.rotation.x = s * .3; for (const x of [-.12, .12]) w.C(.035, .1, x, .05, s * .09, pink, { parent: pig, seg: 12 }); }
    w.B(.1, .006, .02, 0, .411, 0, 0x5a2433, pig); w.M(new THREE.TorusGeometry(.035, .01, 8, 16), -.26, .24, 0, pink, pig);
    const drop = w.C(.055, .014, 0, .8, 0, gold, { axis: 'z', parent: pig, seg: 24 }); w.tick(t => { const u = (t * .35) % 1; drop.position.y = .86 - u * u * .52; drop.visible = u < .96; });
    // E: refresh the dashboard, close or open the vault, count the savings, feed the piggy bank
    const greenM = w.mat(0x30d158, { glow: .8 }), redM = w.mat(0xff5f57, { glow: .8 }), bars = dash.children.filter(o => o.material === greenM || o.material === redM);
    const barH = (b, n) => { const i = b.userData.i, g = b.material === greenM; return n ? (g ? .16 : .08) + rnd(i, (g ? 4 : 7) + n * 13) * (g ? .22 : .16) : b.userData.h0; };
    bars.forEach((b, j) => { b.userData.i = j >> 1; b.userData.h0 = b.scale.y; });
    const synced = w.label('Synced just now', .62, .7, .065, { tone: 'acc', size: .06, sans: true, flat: true, parent: dash }); synced.userData.e.mul = 0;
    w.use({ label: 'Refresh the dashboard', at: [-.85, -3.52], y: 2.1, r: 1.3, once: true, dur: 1.6,
      pose: (t, e) => reachPose(t, swing(e, 1.6), 1.9),
      anim: (k, u) => {
        synced.userData.e.mul = clamp01((u.e - 1.2) / .3) * clamp01((4 - u.e) / .6);
        if (u.e > 2.2) return;
        bars.forEach((b, j) => {
          const s = clamp01((u.e - (j >> 1) * .08 - (j & 1) * .04) / .8), from = barH(b, u.n - 1), to = barH(b, u.n);
          const h = Math.max(.001, s < .5 ? from * (1 - ease(s * 2)) : to * ease(s * 2 - 1));
          b.scale.y = h; b.position.y = -.8 + h / 2;
        });
        if (u.e < 1.2) for (let j = 0; j < tiles.length; j++) tiles[j].position.z = .05 + .03 * Math.sin(Math.PI * clamp01((u.e - j * .1) / .4));
      } });
    // the vault: push the door shut and spin the wheel to lock it; open turns the wheel back and lets the light out again
    const glowMat = vaultGlow.material;
    for (const [gx, gy] of [[-.2, -.6], [.1, -.6], [-.05, -.52]]) w.B(.26, .08, .1, gx, gy, .09, gold, vault);
    let doorY = .42, spinZ = 0;
    w.use({ label: ['Close the vault', 'Open the vault'], at: [2.25, -3.4], y: 1.45, r: 1.3, dur: 2.2,
      pose: (t, e) => bothPose(t, swing(e, 2.2), 1.45),
      anim: (k, u, t, dt) => {
        const e = u.e, toDoor = u.on ? .42 * (1 - ease(clamp01(e))) : .42 * ease(clamp01(e - .9)), toSpin = (u.on ? ease(clamp01(e - 1)) : 1 - ease(clamp01(e))) * 6.2832;
        const f = 1 - Math.exp(-dt * (reduceMotion ? 60 : 8));
        doorY += (toDoor - doorY) * f; spinZ += (toSpin - spinZ) * f;
        door.rotation.y = doorY; wheel.rotation.z = (reduceMotion ? 0 : Math.sin(t * .35) * 1.6) + spinZ;
        glowMat.emissiveIntensity = .15 + .75 * doorY / .42;
      } });
    // the savings shelf: each stack of coins hops in turn as it is counted
    const coins = shelf.children.slice(2), coinY = coins.map(c => c.position.y), coinAt = [];
    [3, 5, 4, 8, 11].forEach((n, i) => { for (let k = 0; k < n; k++) coinAt.push(i * .3 + k * .05); });
    const counted = w.label('31 coins saved', 0, .95, 0, { tone: 'acc', size: .07, sans: true, parent: shelf }); counted.userData.e.mul = 0;
    w.use({ label: 'Count the savings', at: [-2.45, -2.2], y: .45, r: 1, once: true, dur: 3,
      pose: (t, e) => reachPose(t, ease(clamp01(e / .4)) * clamp01((3 - e) / .4), .5),
      anim: (k, u) => {
        counted.userData.e.mul = clamp01((u.e - 2.1) / .3) * clamp01((4.8 - u.e) / .6);
        if (u.e > 3) return;
        coins.forEach((c, j) => { c.position.y = coinY[j] + Math.sin(Math.PI * clamp01((u.e - coinAt[j]) / .3)) * .05; });
      } });
    // the piggy bank: a coin from the hand drops through the slot and the pig rocks
    const myCoin = w.C(.055, .014, 0, .62, 0, gold, { axis: 'z', parent: pig, seg: 24 }); myCoin.visible = false;
    const plus = w.label('+₱20 saved', 0, 1.35, 0, { tone: 'acc', size: .07, sans: true, parent: tb }); plus.userData.e.mul = 0;
    w.use({ label: 'Drop a coin in', at: [1.75, -1.75], y: 1.0, r: 1.1, once: true, dur: 1.4,
      pose: (t, e) => reachPose(t, swing(e, 1.4), 1.25),
      anim: (k, u) => {
        const e = u.e, fall = clamp01((e - .45) / .3), w2 = e - .75;
        myCoin.visible = e > .15 && fall < 1; myCoin.position.y = .62 - .21 * fall * fall;
        pig.rotation.x = w2 > 0 && w2 < 2 ? .12 * Math.sin(w2 * 16) * Math.exp(-w2 * 3.5) : 0;
        pig.position.y = .76 + (w2 > 0 && w2 < .3 ? .015 * Math.sin(w2 / .3 * Math.PI) : 0);
        plus.userData.e.mul = clamp01((e - .8) / .2) * clamp01((2.6 - e) / .5); plus.position.y = 1.35 + .25 * clamp01((e - .8) / 1.8);
        if (u.n && fall >= 1 && !u.paid) { u.paid = true; savings += 20; netWorth += 20; tiles[2].userData.amt.userData.setText(peso(savings)); netL.userData.setText(peso(netWorth)); } // the coin lands: Savings and the total go up by 20
        if (e < .45) u.paid = false;
        if (u.n && w2 > 0 && w2 < .5) tiles[2].position.z = .05 + .04 * Math.sin(w2 / .5 * Math.PI);
      } });
    drift(w, [['150 coffee gcash', 1.0, 2.3, -2.2, { size: .085, tone: 'acc' }], ['mari > gcash 500', 1.1, 2.9, -2.2, { size: .085 }], ['one-time code: refused', 2.4, 3.1, -2.9, { size: .08 }]], .5);
  });

  // 4. Coaching page: the photo studio from the hero clip, with the food that still fits the macros.
  mkWorld('coaching', { floor: 0x3b3b40, floorRough: .7, floorTex: 'concrete', floorRep: 8, acc: 0xD93D1A }, w => {
    const paper = w.mat(0x55555a, { rough: .95, map: 'plaster', rep: 1 }), black = w.mat(0x3a3a3f, { rough: .5, metal: .5 });
    w.B(7, 3.8, .1, 0, 1.9, -3.2, paper); const sweep = w.C(.9, 7, 0, .9, -2.35, paper, { axis: 'x', seg: 24 }); sweep.scale.set(1, 1, 1); // seamless backdrop
    w.C(.04, 7.4, 0, 3.75, -3.1, black, { axis: 'x', seg: 10 }); for (const x of [-3.6, 3.6]) w.C(.03, 3.75, x, 1.875, -3.1, black, { seg: 10 });
    // softboxes
    for (const s of [-1, 1]) {
      const st = w.group(s * 2.5, 0, -.9, w.g, -s * .85);
      w.C(.02, 2.1, 0, 1.05, 0, black, { parent: st, seg: 8 }); for (const a of [0, 2.1, 4.2]) { const lg = w.C(.014, .75, Math.cos(a) * .22, .26, Math.sin(a) * .22, black, { parent: st, seg: 6 }); lg.rotation.z = Math.cos(a) * .62; lg.rotation.x = -Math.sin(a) * .62; }
      const box = w.group(0, 2.2, 0, st); box.rotation.x = .25; w.C(.2, .4, 0, 0, -.2, black, { axis: 'z', parent: box, r2: .5, seg: 4 }); const face = w.B(.72, .72, .02, 0, 0, .01, w.mat(s < 0 ? 0xfffaf0 : 0xfffaf1, { glow: 1.6 }), box);
      const beam = w.M(new THREE.ConeGeometry(1.3, 2.6, 4, 1, true), 0, 0, 1.3, w.beam(0xfff2dc, .05), box); beam.rotation.x = -Math.PI / 2;
      // E: switch the softbox off and on (the face, its beam and a soft light go together; it flickers back on)
      const bulb = new THREE.PointLight(0xfff2dc, 0, 6, 2); bulb.position.set(0, 0, .45); box.add(bulb);
      w.use({ label: ['Switch off the light', 'Switch on the light'], at: [s * 2.5, -.9], y: 1.25, r: 1.2,
        anim: (k, u) => { let lit = 1 - k; if (!u.on && u.e < .45) lit *= Math.sin(u.e * 70) > 0 ? 1 : .25; face.material.emissiveIntensity = 1.6 * lit; beam.visible = lit > .08; bulb.intensity = 3 * lit; } });
    }
    // camera on a tripod
    const cm = w.group(-1.5, 0, 1.2, w.g, 2.3);
    for (const a of [0, 2.1, 4.2]) { const lg = w.C(.016, 1.35, Math.cos(a) * .3, .64, Math.sin(a) * .3, black, { parent: cm, seg: 6 }); lg.rotation.z = Math.cos(a) * .45; lg.rotation.x = -Math.sin(a) * .45; }
    w.B(.22, .15, .14, 0, 1.36, 0, black, cm); w.C(.055, .16, 0, 1.36, .14, black, { axis: 'z', parent: cm, seg: 16 }); w.C(.045, .01, 0, 1.36, .225, w.mat(0x3a5b8a, { rough: .1, metal: 1 }), { axis: 'z', parent: cm, seg: 16 }); w.B(.07, .04, .06, 0, 1.455, 0, black, cm);
    // a small table with a burger, an ice cream and a food scale
    const tb = w.group(1.75, 0, -1.2, w.g, -.3);
    w.C(.42, .04, 0, .8, 0, w.mat(0xf2efe8, { rough: .6 }), { parent: tb, seg: 32 }); w.C(.03, .78, 0, .4, 0, black, { parent: tb }); w.C(.26, .03, 0, .015, 0, black, { parent: tb, seg: 24 });
    const bg = w.group(-.12, .82, .05, tb); const bun = 0xd49a4e;
    w.C(.17, .015, 0, .008, 0, w.mat(0xffffff, { rough: .4 }), { parent: bg, seg: 28 }); w.C(.11, .035, 0, .035, 0, bun, { parent: bg, seg: 20 }); w.C(.118, .012, 0, .058, 0, 0x4f9a3a, { parent: bg, seg: 14 }); w.C(.112, .03, 0, .08, 0, 0x4a2a1a, { parent: bg, seg: 20 }); const ch = w.B(.2, .008, .2, 0, .099, 0, 0xf2b632, bg); ch.rotation.y = .6; w.C(.108, .012, 0, .108, 0, 0xc0392b, { parent: bg, seg: 18 });
    const top = w.M(new THREE.SphereGeometry(.112, 20, 10, 0, 6.2832, 0, Math.PI / 2), 0, .112, 0, bun, bg); top.scale.y = .75;
    const ic = w.group(.2, .82, -.08, tb); w.C(.035, .14, 0, .07, 0, w.mat(0xf2efe8, { rough: .3 }), { parent: ic, r2: .05, seg: 14 }); const cone = w.C(.004, .2, 0, .22, 0, 0xc98b45, { parent: ic, r2: .062, seg: 14 }); w.S(.066, 0, .34, 0, w.mat(0xf6c1cf, { rough: .8 }), ic); w.S(.054, .01, .43, 0, w.mat(0xfff3d6, { rough: .8 }), ic);
    w.B(.2, .03, .16, .02, .835, .26, w.mat(0xd9dbe0, STEEL), tb); w.B(.08, .012, .03, .02, .852, .32, w.mat(0x7dffb0, { glow: 1.6 }), tb);
    // macro rings floating over the table
    const macros = w.group(1.75, 2.0, -1.2);
    [['P 180 g', .78, .2], ['C 320 g', .62, .29], ['F 70 g', .9, .38]].forEach(([txt, frac, r], i) => {
      const ring = w.M(new THREE.TorusGeometry(r, .012, 8, 48, 6.2832 * frac), 0, 0, 0, w.mat(0xD93D1A, { glow: 1.2 }), macros); ring.rotation.z = Math.PI / 2 - 6.2832 * frac;
      w.M(new THREE.TorusGeometry(r, .005, 6, 48), 0, 0, 0, w.mat(0x8a857a), macros);
      w.label(txt, .72, .2 - i * .17, 0, { size: .07, parent: macros });
    });
    w.label('fits your macros', 0, -.56, 0, { size: .08, tone: 'acc', parent: macros });
    w.tick(t => { macros.position.y = 2.0 + Math.sin(t * .7) * .05; macros.rotation.y = Math.sin(t * .4) * .25; });

    // E on the camera: stand behind it and record (a red REC light blinks, the viewfinder lights up)
    const recDot = w.S(.012, .08, 1.41, -.072, w.mat(0xff2a20, { glow: 2.2 }), cm);
    const finder = w.B(.15, .09, .004, -.02, 1.36, -.071, w.mat(0x6f93c4, { rough: .3, glow: .01 }), cm);
    const rec = w.label('● REC', 0, 1.62, 0, { size: .07, parent: cm, tone: 'raw', sans: true, weight: 700 }); rec.material.color.set(0xff453a); rec.userData.e.mul = 0;
    w.use({ label: 'Record a video', stop: 'Stop recording', hold: true, at: [-1.5, 1.2], y: 1.36, r: 1.25, spot: [-2.17, 1.8],
      pose: (t, e) => { const p = bothPose(t, ease(clamp01(e / .5)), 1.36); p.head = [12, 0, 0]; return p; },
      anim: (k, u, t) => { const blink = Math.sin(t * 5.5) > 0 ? 1 : 0; recDot.material.emissiveIntensity = 2.2 * k * blink; recDot.visible = k > .02; finder.material.emissiveIntensity = .01 + 1.3 * k; rec.userData.e.mul = k * (.35 + .65 * blink); } });

    // E at the table: bite the burger, then lick the ice cream, then get more food
    const food = bg.children.slice(1), foodS = food.map(c => c.scale.clone()), cream = ic.children, creamS = cream.map(c => c.scale.clone());
    let bites = 0, licks = 0, fk = 1, ck = 1;
    const AT_BURGER = [1.62, -1.19], AT_CREAM = [1.965, -1.217];
    w.use({ label: 'Take a bite of the burger', at: [...AT_BURGER], y: .9, r: 1.15, once: true, dur: 1.9,
      run() {
        if (bites < 3) bites++; else if (licks < 3) licks++; else bites = licks = 0;
      },
      pose: (t, e) => {
        if (e < .55) return reachPose(t, ease(e / .55), .88);
        const p = alive('relaxed', t), m = ease(clamp01((e - .55) / .35)) * (1 - ease(clamp01((e - 1.45) / .4)));
        p.shR = [-58 * m, 0, -10]; p.elR = [-14 - 118 * m, 0, 0]; p.head = [-4 * m + Math.sin(e * 13) * 2.5 * m, 0, 0];
        return p;
      },
      anim: (k, u, t, dt) => {
        if (u.e > 1.2) { const next = bites < 3 ? AT_BURGER : AT_CREAM; u.at[0] = next[0]; u.at[1] = next[1]; u.label = bites < 3 ? 'Take a bite of the burger' : licks < 3 ? 'Lick the ice cream' : 'Get more food'; }
        const a = 1 - Math.exp(-dt * 4);
        fk += (1 - bites / 3 - fk) * a; ck += (1 - licks / 3 - ck) * a;
        food.forEach((c, i) => { c.scale.set(foodS[i].x * fk, foodS[i].y, foodS[i].z * fk); c.visible = fk > .03; });
        for (const i of [2, 3]) { cream[i].scale.copy(creamS[i]).multiplyScalar(Math.max(.001, ck)); cream[i].visible = ck > .03; }
        cream[1].visible = licks < 3 || ck > .1;
      } });

    // E on the food scale: put a chicken portion on it and read the weight
    const portion = w.B(.11, .03, .075, .02, .865, .26, w.mat(0xe6c49a, { rough: .8 }), tb); portion.rotation.y = .3;
    const readout = w.mat(0x7dffb0, { glow: 1.6 });
    const zero = w.label('0 g', .02, .93, .33, { size: .045, parent: tb, tone: 'raw' }), grams = w.label('150 g · 46 g protein', .02, .93, .33, { size: .045, parent: tb, tone: 'raw' });
    w.use({ label: ['Weigh a chicken portion', 'Clear the scale'], at: [1.69, -.946], y: .86, r: .62, speed: 4,
      anim: k => { portion.visible = k > .02; portion.position.y = .865 + (1 - k) * .16; zero.userData.e.mul = 1 - k; grams.userData.e.mul = k; readout.emissiveIntensity = 1.6 + .8 * k; } });
  });

  // 5. Posing coach: a competition stage.
  mkWorld('posing', { floor: 0x1c1c22, floorRough: .22, floorMetal: .5, floorTex: 'stage', floorRep: 10, floorBump: .15, acc: 0xffc24a }, w => {
    const gold = w.mat(0xd9a93a, { rough: .25, metal: 1 }), alu = w.mat(0xaeb3bd, { rough: .35, metal: 1 }), black = w.mat(0x0e0e11, { rough: .5, metal: .4 });
    w.C(2.6, .3, 0, -.153, -.2, w.mat(0x2a2a30, { rough: .2, metal: .6, map: 'stage', rep: 3, bump: .15 }), { seg: 48 }); w.M(new THREE.TorusGeometry(2.6, .02, 8, 64), 0, .0, -.2, gold).rotation.x = Math.PI / 2;
    // velvet curtain: a row of folds
    const velvet = w.mat(0x7a1420, { rough: .95, map: 'velvet', rep: 1 });
    const folds = [];
    for (let i = 0; i < 34; i++) { const x = -4.6 + i * .28; folds.push(w.C(.17, 4.2, x, 2.1, -3.2 + (i % 2) * .08, velvet, { seg: 8 })); }
    w.B(9.6, .5, .5, 0, 4.2, -3.1, w.mat(0x3a0a10, { rough: .95 }));
    // truss with moving lights
    for (const y of [3.3, 3.6]) for (const z of [-1.5, -1.8]) w.C(.03, 6.2, 0, y, z, alu, { axis: 'x', seg: 8 });
    for (let i = 0; i <= 20; i++) { const x = -3.1 + i * .31, d = w.C(.014, .43, x + .15, 3.45, -1.5, alu, { seg: 6 }); d.rotation.z = i % 2 ? .8 : -.8; }
    for (const x of [-3.1, 3.1]) { w.C(.045, 3.9, x, 1.65, -1.65, alu, { seg: 10 }); w.B(.5, .04, .5, x, -.28, -1.65, alu); }
    const pivs = [];
    [[-2.1, 0xffc24a], [-.7, 0xffffff], [.7, 0xffffff], [2.1, 0xffc24a]].forEach(([x, col], i) => {
      const piv = w.group(x, 3.25, -1.5); w.C(.11, .26, 0, -.1, 0, black, { parent: piv, r2: .08, seg: 14 }); w.C(.1, .01, 0, -.235, 0, w.mat(col, { glow: 3 }), { parent: piv, seg: 14 });
      pivs.push(piv);
      w.M(new THREE.ConeGeometry(.85, 3.7, 32, 1, true), 0, -2.08, 0, w.beam(col, .03), piv);
      w.tick(t => { piv.rotation.z = -x * .2 + Math.sin(t * .7 + i * 1.6) * .14; piv.rotation.x = .4 + Math.sin(t * .5 + i) * .07; });
    });
    // posing-room mirrors at the sides
    for (const s of [-1, 1]) { const mr = w.group(s * 2.9, 0, -1.2, w.g, -s * .8); w.B(1.5, 2.3, .04, 0, 1.25, 0, w.mat(0xa9bccd, { rough: .06, metal: 1 }), mr); w.B(1.6, 2.4, .03, 0, 1.25, -.02, black, mr); for (const x of [-.7, .7]) w.B(.05, .12, .5, x, .06, 0, black, mr); }
    // a trophy
    const tr = w.group(-1.9, 0, -2.2); w.B(.5, .7, .5, 0, .35, 0, black, tr); const cup = w.group(0, 0, 0, tr); w.B(.3, .08, .3, 0, .74, 0, gold, cup); w.C(.03, .2, 0, .88, 0, gold, { parent: cup, seg: 10 }); w.C(.05, .28, 0, 1.12, 0, gold, { parent: cup, r2: .15, seg: 20 });
    for (const s of [-1, 1]) w.M(new THREE.TorusGeometry(.07, .012, 6, 12, Math.PI), s * .13, 1.12, 0, gold, cup).rotation.z = -s * Math.PI / 2;
    const call = w.label('1  FRONT DOUBLE BICEPS', 0, 3.0, -2.9, { size: .11, tone: 'acc', sans: true, weight: 700 });
    w.label('hold 0:30 · match the ghost', 0, 2.75, -2.9, { size: .075 });
    w.tick(t => { call.userData.e.mul = .65 + .35 * Math.abs(Math.sin(t * 1.05)); });

    // E at the curtain: pull it open (the folds bunch to the sides) to show the lit stage screen behind it
    w.B(9.4, 4.4, .1, 0, 2.2, -3.52, w.mat(0x101014, { rough: .9 }));
    const screen = w.B(5.2, 2.5, .02, 0, 2.05, -3.45, w.mat(0xd9a24a, { rough: .5, glow: .01 }));
    const finals = w.label('CLASSIC PHYSIQUE · FINALS', 0, 2.45, -3.4, { size: .16, tone: 'raw', sans: true, weight: 700 }); finals.userData.e.mul = 0;
    const foldX = folds.map(f => f.position.x);
    w.use({ label: ['Open the curtain', 'Close the curtain'], at: [0, -3.2], y: 1.6, r: 1.0, speed: 1.3, dur: 1.6,
      pose: (t, e) => bothPose(t, swing(e, 1.6), 1.75 - .4 * clamp01((e - .5) / .6)),
      anim: k => {
        const o = ease(k);
        folds.forEach((f, i) => { const x = foldX[i], a = Math.abs(x); f.position.x = x + Math.sign(x) * (4.6 - (4.6 - a) * .3 - a) * o; });
        screen.material.emissiveIntensity = .01 + .55 * o; finals.userData.e.mul = clamp01(o * 1.4 - .4);
      } });

    // E at a mirror: step in front of it and run through the poses; the vanity bulbs light up
    for (const s of [-1, 1]) {
      const mg = w.group(s * 2.9, 0, -1.2, w.g, -s * .8), bulbs = w.mat(s < 0 ? 0xfff1d0 : 0xfff1d1, { rough: .3, glow: .01 });
      for (let b = 0; b < 5; b++) w.S(.03, -.6 + b * .3, 2.49, .03, bulbs, mg);
      const POSES = ['frontDouble', 'sideChest', 'mostMuscular', 'absThigh'];
      w.use({ label: 'Check your pose', stop: 'Done posing', hold: true, at: [s * 2.9, -1.2], y: 1.3, r: 1.3, spot: [s * 2.11, -.43],
        pose: (t, e) => alive(POSES[Math.floor(e / 2.6) % POSES.length], t),
        anim: k => { bulbs.emissiveIntensity = .01 + 2.2 * k; } });
    }

    // E at the trophy: lift it overhead (hold), put it back
    const first = w.label('1st place', -1.85, 2.95, -1.6, { size: .1, tone: 'acc', sans: true, weight: 700 }); first.userData.e.mul = 0;
    w.use({ label: 'Lift the trophy', stop: 'Put it back', hold: true, at: [-1.9, -2.2], y: 1.0, r: 1.0, spot: [-1.75, -1.5], speed: 2.2,
      pose: (t, e) => { const p = bothPose(t, ease(clamp01(e / .8)), 2.25 + Math.sin(e * 3) * .06); p.head = [-14, 0, 0]; return p; },
      anim: (k, u, t) => { const up = ease(clamp01(k * 1.25)), out = ease(clamp01(k * 1.6 - .3)); cup.position.set(.14 * out, 1.35 * up + Math.sin(t * 3) * .03 * k, .62 * out); first.userData.e.mul = k; } });

    // E at the light switch on the right truss leg: aim every moving light at the middle of the stage, or let them sweep again
    w.B(.08, .26, .16, 3.03, 1.2, -1.65, black); const btn = w.mat(0xffc24b, { glow: .4 }); w.S(.022, 2.985, 1.24, -1.65, btn); w.S(.022, 2.985, 1.16, -1.65, w.mat(0x3a3a40, { rough: .5 }));
    const AIM = pivs.map(p => [Math.atan2(-p.position.x, 3.25), -.38]);
    w.use({ label: ['Spotlights on the stage', 'Let the lights sweep'], at: [3.1, -1.65], y: 1.2, r: 1.2, speed: 1.6,
      anim: (k, u, t) => { btn.emissiveIntensity = .4 + 2 * k; if (k < .002) return; pivs.forEach((p, i) => { p.rotation.z += (AIM[i][0] - p.rotation.z) * k; p.rotation.x += (AIM[i][1] + Math.sin(t * .8 + i) * .02 - p.rotation.x) * k; }); } });
  });

  // 6. Supplement ops agent: a small warehouse.
  mkWorld('ops', { floor: 0x6a6c72, floorRough: .85, floorTex: 'concrete', floorRep: 7, acc: 0x34c759 }, w => {
    const blue = w.mat(0x1f4f9c, { rough: .5, metal: .4 }), orange = w.mat(0xd9641e, { rough: .5, metal: .3 }), card = w.mat(0xb48a56, { rough: .95 }), tape = w.mat(0xd9c9a3, { rough: .8 }), steel = w.mat(0x8b8f98, STEEL);
    for (const z of [-.6, 1.6]) w.B(9, .004, .08, 0, .003, z, w.mat(0xf2c21a, { rough: .7 })); // safety lines
    w.B(11, 4, .2, 0, 2, -4.3, w.mat(0x7d8088, { rough: .95, map: 'metal', rep: 6 }));
    for (const x of [-2.5, 0, 2.5]) { w.B(1.2, .05, .3, x, 3.6, -1.6, w.mat(0xf3f7ff, { glow: 1.6 })); }
    const tub = (x, y, z, parent, col) => { w.C(.085, .2, x, y + .1, z, w.mat(0xf4f4f1, { rough: .5 }), { parent, seg: 14 }); w.C(.088, .1, x, y + .1, z, col, { parent, seg: 14 }); w.C(.088, .03, x, y + .215, z, 0x111114, { parent, seg: 14 }); };
    const box = (x, y, z, s, parent) => [w.B(.36 * s, .3 * s, .36 * s, x, y + .15 * s, z, card, parent), w.B(.06 * s, .302 * s, .362 * s, x, y + .15 * s, z, tape, parent)];
    // pallet racking with boxes and product tubs
    const shelfBoxes = [];
    [[-2.2, -3.2, .12], [.2, -3.5, 0], [2.6, -3.2, -.12]].forEach(([x, z, ry], ri) => {
      const sh = w.group(x, 0, z, w.g, ry);
      for (const px of [-1.05, 1.05]) for (const pz of [-.3, .3]) w.B(.07, 3.0, .07, px, 1.5, pz, blue, sh);
      for (let lv = 0; lv < 3; lv++) { const y = .15 + lv * .95; for (const pz of [-.3, .3]) w.B(2.1, .09, .05, 0, y, pz, orange, sh); w.B(2.0, .03, .62, 0, y + .05, 0, w.mat(0x9a8566, { rough: .9 }), sh);
        for (let b = 0; b < 5; b++) { const bx = -.8 + b * .4, r = rnd(b + lv * 5, ri + 3); if (r < .15) continue; if (r > .62) { tub(bx - .09, y + .065, .05, sh, [0x2fa85a, 0xd0181d, 0x2f6fdf][(b + lv) % 3]); tub(bx + .09, y + .065, -.06, sh, [0x2fa85a, 0xd0181d, 0x2f6fdf][(b + lv + 1) % 3]); } else shelfBoxes.push({ m: box(bx, y + .065, 0, .85 + r * .3, sh), ri, lv }); } }
    });
    // conveyor with boxes moving along it
    const cv = w.group(0, 0, -1.9);
    for (const z of [-.26, .26]) w.B(7.6, .08, .04, 0, .62, z, steel, cv); for (let i = -9; i <= 9; i++) { w.C(.035, .5, i * .4, .62, 0, w.mat(0xc4c7cf, { rough: .3, metal: 1 }), { axis: 'z', parent: cv, seg: 10 }); if (i % 3 === 0) for (const z of [-.24, .24]) w.B(.05, .6, .05, i * .4, .3, z, steel, cv); }
    for (let i = 0; i < 5; i++) { const b = w.group(0, .66, 0, cv); box(0, 0, 0, i % 2 ? 1 : .8, b); w.tick(t => { b.position.x = ((t * .45 + i * 1.5) % 7.4) - 3.7; }); }
    // a pallet of boxes and a hand truck
    const pl = w.group(-2.9, 0, -.9, w.g, .4); w.B(1.0, .1, .8, 0, .05, 0, w.mat(0x8a6a44, { rough: .95 }), pl); for (let i = 0; i < 6; i++) box(-.28 + (i % 3) * .3, .1 + Math.floor(i / 3) * .3, i % 2 ? .12 : -.14, .8, pl); const topBox = box(0, .7, 0, .8, pl);
    // a dashboard screen on a stand
    const ds = w.group(2.55, 0, -1.0, w.g, -.7);
    w.C(.03, 1.5, 0, .75, 0, steel, { parent: ds }); w.C(.3, .03, 0, .015, 0, steel, { parent: ds, seg: 20 }); w.B(1.5, .9, .05, 0, 1.75, 0, w.mat(0x0a0c10, { rough: .3, metal: .6 }), ds); w.B(1.42, .82, .01, 0, 1.75, .03, w.mat(0x101823, { rough: .4 }), ds);
    const bars = [];
    [.9, .7, .32, .8, .16, .6].forEach((h, i) => { const b = w.B(.14, 1, .01, -.52 + i * .21, 1.42, .04, w.mat(h < .4 ? 0xff453a : 0x34c759, { glow: 1.5 }), ds); bars.push([b, h]); w.tick(t => { const gk = Math.min(1, Math.max(.02, (t * .9 - i * .15) % 6)); b.scale.y = h * .6 * gk; b.position.y = 1.42 + h * .3 * gk; }); });
    w.label('days of cover', -.25, 2.08, .05, { size: .06, parent: ds, tone: 'raw' });
    drift(w, [['row 214: unknown SKU → rejected', -1.5, 1.7, -1.6, { size: .075 }], ['reorder WHEY-2KG × 40 · approve?', 1.2, 2.8, -2.6, { size: .075, tone: 'acc' }], ['demo data', 0, 3.3, -3.6, { size: .085 }]], 1.0);

    // E at a rack: pull a box forward off the shelf (one per rack, at chest height when there is one), or push it back
    [[-2.2, -3.2, 2.5], [.2, -3.5, 2.45], [2.6, -3.2, 2.5]].forEach(([x, z, r], ri) => {
      const mine = shelfBoxes.filter(b => b.ri === ri), pick = (mine.find(b => b.lv === 1) || mine.find(b => b.lv === 0) || mine[0]);
      if (!pick) return;
      const z0 = pick.m.map(m => m.position.z), y = pick.m[0].position.y + .15;
      w.use({ label: ['Pull a box', 'Push it back'], at: [x, z], y: Math.max(.6, y), r,
        anim: k => { const o = ease(k); pick.m.forEach((m, i) => { m.position.z = z0[i] + .3 * o; }); } });
    });

    // E at the belt's control box: stop or start the conveyor (the boxes ride only while it runs)
    const belts = cv.children.filter(c => c.isGroup);
    w.B(.18, .22, .1, -1.0, .72, -1.67, w.mat(0xf2c21a, { rough: .6 }));
    const go = w.mat(0x34c75a, { glow: 1.6 }), cGo = new THREE.Color(0x34c75a), cStop = new THREE.Color(0xff453a);
    w.S(.03, -1.0, .76, -1.615, go);
    let beltT = 0;
    w.use({ label: ['Stop the belt', 'Start the belt'], at: [-1.0, -1.62], y: .76, r: 1.0, speed: 2,
      anim: (k, u, t, dt) => {
        go.color.lerpColors(cGo, cStop, k); go.emissive.copy(go.color);
        if (reduceMotion) return;
        beltT += dt * (1 - k);
        belts.forEach((b, i) => { b.position.x = ((beltT * .45 + i * 1.5) % 7.4) - 3.7; });
      } });

    // E at the pallet: lift the top box off the stack and hold it (walk off or E again to set it back)
    const topY = topBox.map(m => m.position.y), topZ = topBox.map(m => m.position.z);
    w.use({ label: 'Lift the top box', stop: 'Put it back', hold: true, at: [-2.9, -.9], y: .9, r: .9, spot: [-2.57, -.12], speed: 2.4,
      pose: (t, e) => { const p = bothPose(t, ease(clamp01(e / .6)), 1.1); p.spine = [-5, 0, 0]; return p; },
      anim: k => { const up = ease(clamp01(k * 1.6)), out = ease(clamp01(k * 1.6 - .4)); topBox.forEach((m, i) => { m.position.y = topY[i] + .4 * up; m.position.z = topZ[i] + .42 * out; }); } });

    // E at the dashboard: approve the reorder; the two low bars refill and turn green, the alert clears
    const cRed = new THREE.Color(0xff453a), cGreen = new THREE.Color(0x34c759), low = w.mat(0xff453a, { glow: 1.5 });
    const alert = w.label('2 SKUs low · reorder?', .35, 2.08, .05, { size: .05, parent: ds, tone: 'raw' }); alert.material.color.set(0xff6b5e);
    const okay = w.label('reorder sent · all green', .35, 2.08, .05, { size: .05, parent: ds, tone: 'raw' }); okay.material.color.set(0x5fe08a); okay.userData.e.mul = 0;
    w.use({ label: ['Approve the reorder', 'Reset the demo'], at: [2.55, -1.0], y: 1.6, r: 1.0, speed: 1.5,
      anim: (k, u, t) => {
        low.color.lerpColors(cRed, cGreen, k); low.emissive.copy(low.color);
        for (const [b, h] of bars) {
          if (h >= .4) continue;
          const hh = h + (.75 - h) * k, gk = reduceMotion ? 1 : b.scale.y / (h * .6);
          b.scale.y = hh * .6 * gk; b.position.y = 1.42 + hh * .3 * gk;
        }
        alert.userData.e.mul = (1 - k) * (.55 + .45 * Math.abs(Math.sin(t * 2.2))); okay.userData.e.mul = k;
      } });
  });

  // LifeOS HQ: a calm studio. Note cards (the vault) on the left, small agents carrying notes up to a glass dashboard with five coloured tiles.
  mkWorld('hq', { floor: 0x2c2c33, floorRough: .35, floorMetal: .3, floorTex: 'tile', floorRep: 20, acc: 0xbf5af2 }, w => {
    const dark = w.mat(0x1c1c22, DARK), steel = w.mat(0x8b8f98, STEEL), alu = w.mat(0xb9bcc4, { rough: .3, metal: .9 });
    w.B(11, 4, .2, 0, 2, -3.8, w.mat(0x2a2833, { rough: .95, map: 'plaster', rep: 2 }));
    for (const x of [-2.4, 0, 2.4]) w.B(1.3, .03, .16, x, 3.4, -1.6, w.mat(0xf1e9ff, { glow: 1.3 }));
    const SELF = [0x30d158, 0xff9f0a, 0x0a84ff, 0xffd60a, 0xbf5af2];
    // the glass dashboard: five self tiles, a Top 3 list and a dock
    const dash = w.group(.1, 1.9, -3.35); dash.scale.setScalar(.72);
    w.M(new THREE.PlaneGeometry(3.5, 2.0), 0, 0, .06, w.beam(0xdfe6ff, .05), dash);
    w.B(3.44, 1.94, .02, 0, 0, -.02, w.mat(0x15151c, { rough: .4 }), dash);
    SELF.forEach((c, i) => { const t = w.B(.56, .5, .012, -1.3 + i * .65, .5, .03, w.mat(c, { glow: .55 }), dash); w.B(.36, .03, .004, -1.36 + i * .65, .62, .04, w.mat(0xffffff, { glow: 1 }), dash);
      w.tick(tt => { t.scale.y = 1 + Math.sin(tt * 1.2 + i) * .03; }); });
    const checks = [];
    for (let r = 0; r < 3; r++) { checks.push(w.B(.06, .06, .006, -1.45, -.08 - r * .2, .035, w.mat(r ? 0x6e6e73 : 0x30d158, { glow: r ? .3 : 1.4 }), dash)); w.B(.9 - r * .18, .04, .004, -.9 + -(r * .09), -.08 - r * .2, .035, w.mat(0x9a9aa3, { rough: .6 }), dash); }
    [.5, .8, .35, .9, .6, .7].forEach((h, i) => w.B(.1, .5 * h, .004, .4 + i * .16, -.42 + .25 * h, .035, w.mat(SELF[i % 5], { glow: 1.2 }), dash));
    w.B(1.6, .14, .01, 0, -.8, .035, w.mat(0x3a3a44, { rough: .3 }), dash);
    for (let i = 0; i < 8; i++) w.S(.035, -.63 + i * .18, -.8, .045, w.mat(i === 2 ? 0xbf5af2 : 0xd8d8de, { glow: i === 2 ? 1.6 : .4 }), dash);
    w.label('LifeOS HQ', -1.3, .9, .04, { size: .08, parent: dash, tone: 'raw' });
    // the vault: a stack of note cards on a low table
    const vault = w.group(-1.75, 0, -1.6, w.g, .5);
    w.B(1.0, .04, .6, 0, .7, 0, w.mat(0x8a6a4c, { rough: .55, map: 'wood', rep: 1 }), vault); for (const x of [-.44, .44]) for (const z of [-.24, .24]) w.B(.04, .7, .04, x, .35, z, steel, vault);
    const cards = [];
    for (let i = 0; i < 9; i++) cards.push(w.B(.34, .012, .24, -.2 + (i % 3) * .2 + rnd(i, 4) * .04, .73 + Math.floor(i / 3) * .014, (rnd(i, 9) - .5) * .12, w.mat(0xf4f1ea, { rough: .8 }), vault));
    w.label('vault · markdown notes', -.4, 1.0, 0, { size: .06, parent: vault, tone: 'raw' });
    // agents: small glowing bots carrying a note from the vault up to the dashboard
    const from = new THREE.Vector3(-1.75, 1.0, -1.6), to = new THREE.Vector3(.1, 1.9, -3.2);
    const bots = [], eyes = [], eyeMat = w.mat(0x111114, { rough: .3 });
    for (let i = 0; i < 3; i++) {
      const bot = w.group(0, 0, 0); w.S(.08, 0, 0, 0, w.mat(SELF[[1, 2, 4][i]], { glow: 1.4 }), bot); w.B(.12, .01, .09, 0, -.1, 0, w.mat(0xf4f1ea, { rough: .8 }), bot);
      bots.push(bot); for (const s of [-1, 1]) eyes.push(w.S(.016, s * .03, .02, .068, eyeMat, bot));
      w.tick(t => { const u = (t * .16 + i / 3) % 1, k = u * u * (3 - 2 * u); bot.position.lerpVectors(from, to, k); bot.position.y += Math.sin(u * Math.PI) * .9; bot.visible = u < .97; });
    }
    w.line([from, new THREE.Vector3(-.8, 2.5, -2.4), to], w.lineMat(0xbf5af2, .25));
    // a phone on a stand with a widget, beside the figure
    const ph = w.group(1.25, 0, -.9, w.g, -.5); w.C(.02, .9, 0, .45, 0, steel, { parent: ph, seg: 8 }); w.C(.18, .02, 0, .01, 0, steel, { parent: ph, seg: 16 });
    w.B(.22, .44, .02, 0, 1.1, 0, dark, ph); w.B(.19, .4, .004, 0, 1.1, .012, w.mat(0x101018, { rough: .3 }), ph);
    w.B(.16, .1, .004, 0, 1.22, .016, w.mat(0x30d158, { glow: .8 }), ph); w.B(.075, .075, .004, -.04, 1.09, .016, w.mat(0xff9f0a, { glow: .8 }), ph); w.B(.075, .075, .004, .04, 1.09, .016, w.mat(0x0a84ff, { glow: .8 }), ph);
    w.B(.6, .02, .4, -1.15, 1.02, .5, w.mat(0xb08a62, { rough: .55, map: 'wood', rep: 1 })); w.B(.34, .016, .23, -1.15, 1.04, .5, alu);
    for (const x of [-.27, .27]) for (const z of [-.17, .17]) w.B(.03, 1.01, .03, -1.15 + x, .505, .5 + z, steel); // desk legs
    drift(w, [['agents write, HQ reads', -1.3, 3.1, -2.4, { size: .085, tone: 'acc' }], ['- [x] Top 3 · ticked in the note', 1.9, 2.6, -2.2, { size: .07 }], ['demo · no real data', 0, 3.5, -3.5, { size: .075 }]], 1.0);

    // E at the glass dashboard: tick the next Top 3 item (after all three, a new day clears them)
    const chkOn = w.mat(0x30d158, { glow: 1.4 }), chkOff = w.mat(0x6e6e73, { glow: .3 });
    let ticked = 1;
    w.use({ label: 'Tick the next Top 3', at: [.1, -3.35], y: 1.75, r: 1.6, once: true,
      run() { ticked = ticked >= 3 ? 1 : ticked + 1; },
      anim: (k, u) => {
        if (u.e > .45) u.label = ticked >= 3 ? 'Start a new day' : 'Tick the next Top 3';
        checks.forEach((c, r) => { const on = r < ticked && !(r === ticked - 1 && ticked > 1 && u.e < .45); c.material = on ? chkOn : chkOff; c.scale.setScalar(1 + (r === ticked - 1 && ticked > 1 ? .7 * Math.max(0, 1 - Math.abs(u.e - .5) * 3) : 0)); c.scale.x *= .06; c.scale.y *= .06; c.scale.z *= .006; });
      } });

    // E at the vault table: flip through the note cards (the top cards lift and turn over one by one)
    const cardY = cards.map(c => c.position.y), notes = ['# Daily note', '# Top 3', '# Ideas'].map(n => { const l = w.label(n, .1, 1.05, .1, { size: .06, parent: vault, tone: 'raw' }); l.userData.e.mul = 0; return l; });
    w.use({ label: 'Flip through the notes', stop: 'Done reading', hold: true, at: [-1.75, -1.6], y: .8, r: 1.2, spot: [-1.36, -.89],
      pose: (t, e) => { const p = bothPose(t, ease(clamp01(e / .5)), .82); p.head = [22, 0, 0]; p.shR = [p.shR[0] + Math.sin(e * 5.65) * 5, 0, p.shR[2]]; return p; },
      anim: (k, u) => {
        const q = u.e * .9, cur = 6 + Math.floor(q) % 3, f = q % 1;
        cards.forEach((c, i) => { const go = u.on && i === cur; c.position.y = cardY[i] + (go ? Math.sin(f * Math.PI) * .12 : 0); c.rotation.z = go ? Math.PI * ease(f) : 0; });
        notes.forEach((l, i) => { l.userData.e.mul = u.on && i === cur - 6 ? k * Math.sin(f * Math.PI) : 0; });
      } });

    // E under the bots: wave at them; they bob, turn and squint back (they also blink on their own)
    w.use({ label: 'Wave at the bots', at: [-.8, -2.3], y: 2.2, r: 1.0, once: true, dur: 2.4,
      pose: t => alive('wave', t),
      anim: (k, u, t) => {
        if (reduceMotion) return;
        const react = u.n ? swing(u.e, 2.6) : 0;
        bots.forEach((b, i) => { b.position.y += Math.sin(t * 9 + i) * .07 * react; b.rotation.y = Math.sin(t * 6 + i) * .6 * react; });
        eyes.forEach((e, j) => { const blink = (t + Math.floor(j / 2) * 1.3) % 3.7 < .12 ? .15 : 1; e.scale.y = .016 * Math.min(blink, 1 - .6 * react); });
      } });

    // E at the phone: check it (the screen wakes up and a notification shows)
    const scr = w.B(.19, .4, .002, 0, 1.1, .0142, w.mat(0x10101a, { rough: .3, glow: .01 }), ph), cOff = new THREE.Color(0x10101a), cOn = new THREE.Color(0x26324e);
    const widgets = [w.mat(0x30d158, { glow: .8 }), w.mat(0xff9f0a, { glow: .8 }), w.mat(0x0a84ff, { glow: .8 })];
    const ping = w.label('3 notes filed by agents', 0, 1.42, .02, { size: .045, parent: ph, tone: 'raw' }); ping.userData.e.mul = 0;
    w.use({ label: 'Check the phone', stop: 'Put it down', hold: true, at: [1.25, -.9], y: 1.1, r: 1.0, speed: 4,
      pose: (t, e) => { const p = reachPose(t, ease(clamp01(e / .5)) * .85, 1.12); p.elR = [p.elR[0] - 12 + Math.sin(e * 7) * 5, 0, 0]; p.head = [18, 0, 0]; return p; },
      anim: k => { scr.material.color.lerpColors(cOff, cOn, k); scr.material.emissive.copy(scr.material.color); scr.material.emissiveIntensity = .01 + 1.2 * k; for (const m of widgets) m.emissiveIntensity = .8 + 1.2 * k; ping.userData.e.mul = k; } });

    // E at the standing desk: open the laptop and type (the lid hinges up at the back edge, then the screen lights)
    const lid = w.group(-1.15, 1.049, .615); w.B(.34, .008, .23, 0, .006, -.115, alu, lid);
    const lcd = w.B(.31, .002, .2, 0, .001, -.115, w.mat(0x9fc8ff, { rough: .3, glow: .01 }), lid);
    w.use({ label: 'Type at the desk', stop: 'Close the laptop', hold: true, at: [-1.15, .5], y: 1.05, r: 1.0, spot: [-1.15, -.16, 0], speed: 2.2,
      pose: t => alive('typing', t),
      anim: k => { lid.rotation.x = 1.85 * ease(k); lcd.material.emissiveIntensity = .01 + 1.5 * clamp01(k * 2 - 1); } });
  });

  // TANOD: a camera security room. Two cameras, a Pi gateway, and attack packets stopped at a red wall while the feeds keep running.
  mkWorld('tanod', { floor: 0x24272e, floorRough: .7, floorTex: 'concrete', floorRep: 8, acc: 0xff453a }, w => {
    const dark = w.mat(0x15181e, DARK), steel = w.mat(0x8b8f98, STEEL), white = w.mat(0xeceef2, { rough: .45 });
    w.B(11, 4, .2, 0, 2, -3.7, w.mat(0x2b2f38, { rough: .95, map: 'plaster', rep: 2 }));
    for (const x of [-2.4, 0, 2.4]) w.B(1.2, .03, .14, x, 3.4, -1.6, w.mat(0xdfeaff, { glow: 1.1 }));
    // monitor wall: two live feeds, a status strip
    const wall = w.group(-.1, 1.85, -3.45); wall.scale.setScalar(.78); w.B(3.2, 1.6, .06, 0, 0, 0, dark, wall);
    const feeds = [];
    [[-.78, 'CAM-01 · Wi-Fi'], [.78, 'CAM-02 · wired CCTV']].forEach(([x, name], i) => {
      feeds[i] = w.B(1.46, .98, .01, x, .18, .035, w.mat(0x1e3a30, { glow: .35 }), wall);
      for (let k = 0; k < 4; k++) w.B(.25 + rnd(k, i + 2) * .5, .18, .006, x - .4 + rnd(k, i + 5) * .6, .02 + k * .1, .042, w.mat(0x4f8a6c, { glow: .5 }), wall);
      const rec = w.S(.025, x + .62, .58, .045, w.mat(0xff453a, { glow: 2 }), wall); w.tick(t => { rec.visible = (t * 1.2 + i) % 1 < .6; });
      w.label(name, x - .66, .55, .045, { size: .045, parent: wall, tone: 'raw' });
    });
    const strip = w.B(3.0, .2, .01, 0, -.56, .035, w.mat(0x3a1414, { glow: .4 }), wall);
    w.label('ATTACK BLOCKED · attacker MAC banned · camera still recording', -1.42, -.52, .045, { size: .045, parent: wall, tone: 'raw' });
    w.tick(t => { strip.scale.y = .2 * (1 + Math.max(0, Math.sin(t * 3)) * .25); });
    // two cameras on the side walls
    const cam = (x, z, ry) => { const g = w.group(x, 2.6, z, w.g, ry); w.B(.08, .3, .08, 0, .15, 0, steel, g); w.B(.42, .18, .2, 0, 0, .15, white, g); w.C(.07, .06, 0, 0, .27, dark, { parent: g, axis: 'x', seg: 16 }); w.S(.018, .16, .06, .26, w.mat(0x30d158, { glow: 2 }), g); return g; };
    const camL = cam(-3.0, -2.2, .7), camR = cam(3.0, -2.4, -.7);
    // the Pi gateway on a small rack shelf
    const pi = w.group(2.0, 0, -1.2, w.g, -.4);
    w.B(.9, .05, .5, 0, .9, 0, w.mat(0x3a3d47, { rough: .5, metal: .4 }), pi); for (const x of [-.4, .4]) w.B(.05, .9, .05, x, .45, 0, steel, pi);
    w.B(.36, .06, .26, 0, .955, 0, w.mat(0x1f7a3a, { rough: .6 }), pi); w.B(.12, .03, .12, -.06, .99, 0, w.mat(0x22252d, { rough: .4, metal: .6 }), pi);
    for (let i = 0; i < 3; i++) w.B(.05, .04, .06, .14, .985, -.08 + i * .08, steel, pi);
    const led = w.S(.015, -.15, .99, .1, w.mat(0x30d158, { glow: 2.4 }), pi); w.tick(t => { led.visible = (t * 4) % 1 < .5; });
    w.label('Pi 5 gateway', -.3, 1.2, 0, { size: .06, parent: pi, tone: 'raw' });
    // a red wall the attack packets hit; good traffic passes through in green
    const shield = w.M(new THREE.PlaneGeometry(2.2, 2.2), -1.9, 1.3, -.9, w.beam(0xff453a, .1)); shield.rotation.y = .9;
    w.tick(t => { shield.scale.setScalar(1 + Math.sin(t * 2.4) * .03); });
    const out = new THREE.Vector3(-3.6, 1.4, .4), hit = new THREE.Vector3(-1.9, 1.3, -.9), camP = new THREE.Vector3(-3.0, 2.6, -2.2);
    for (let i = 0; i < 4; i++) { const p = w.S(.045, 0, 0, 0, w.mat(0xff453a, { glow: 2.2 })); w.tick(t => { const u = (t * .5 + i / 4) % 1; p.position.lerpVectors(out, hit, u); p.scale.setScalar(.045 * (u > .9 ? (1 - u) * 10 : 1)); }); }
    const piP = new THREE.Vector3(2.0, 1.0, -1.2);
    for (let i = 0; i < 3; i++) { const p = w.S(.03, 0, 0, 0, w.mat(0x30d158, { glow: 2 })); w.tick(t => { p.position.lerpVectors(camP, piP, (t * .3 + i / 3) % 1); }); }
    w.line([camP, piP], w.lineMat(0x30d158, .2));
    drift(w, [['A1 port scan → Suricata', -2.0, 2.9, -1.6, { size: .07 }], ['Isolation Forest · risk 87', 1.4, 3.0, -2.2, { size: .07, tone: 'acc' }], ['block by MAC, not the camera', .1, 3.45, -3.2, { size: .08 }]], 1.0);
    // E: replay the attack on a feed (it goes red, then green with BLOCKED), wave at a camera (it pans to you), ban the attacker on the Pi, lower or raise the shield
    const feedOff = new THREE.Color(0x1e3a30), feedRed = new THREE.Color(0x8a1a1a), feedOk = new THREE.Color(0x1f8a46);
    feeds.forEach((f, i) => { f.material = w.mat(0x1e3a31 + i, { glow: .35 }); });
    const blocked = w.label('BLOCKED', .78, .18, .05, { size: .12, parent: wall, tone: 'raw', sans: true, weight: 700 }); blocked.material.color.set(0x30d158); blocked.userData.e.mul = 0;
    const bsx = blocked.scale.x, bsy = blocked.scale.y;
    w.use({ label: 'Replay the attack', at: [-.1, -3.45], y: 1.85, r: 1.6, once: true, dur: 1.6,
      pose: (t, e) => reachPose(t, swing(e, 1.6), 1.75),
      anim: (k, u) => {
        const e = u.n ? u.e : 99, i = (u.n + 1) % 2, m = feeds[i].material, o = feeds[1 - i].material;
        o.color.copy(feedOff); o.emissive.copy(feedOff); o.emissiveIntensity = .35;
        let gl = .35;
        if (e < .3) { m.color.copy(feedOff); gl = Math.sin(e * 70) > 0 ? .9 : .1; }
        else if (e < 1.7) { m.color.lerpColors(feedOff, feedRed, ease(clamp01((e - .3) / .25))); gl = .5 + .5 * (.6 + .4 * Math.sin(e * 14)); }
        else if (e < 2.1) { m.color.lerpColors(feedRed, feedOk, ease((e - 1.7) / .4)); gl = .8; }
        else if (e < 3.8) { m.color.copy(feedOk); gl = .8; }
        else if (e < 4.6) { m.color.lerpColors(feedOk, feedOff, ease((e - 3.8) / .8)); gl = .8 - .45 * ease((e - 3.8) / .8); }
        else m.color.copy(feedOff);
        m.emissive.copy(m.color); m.emissiveIntensity = gl;
        const b = e < 1.9 || e > 4.4 ? 0 : Math.min(ease(clamp01((e - 1.9) / .2)), 1 - ease(clamp01((e - 4.0) / .4))), pop = 1 + .3 * (1 - ease(clamp01((e - 1.9) / .3)));
        blocked.userData.e.mul = b; blocked.position.x = i ? .78 : -.78; blocked.scale.set(bsx * pop, bsy * pop, 1);
      } });
    [[camL, -3.0, -2.2, .7, [-2.6, -1.0]], [camR, 3.0, -2.4, -.7, [2.1, -2.2]]].forEach(([c, x, z, ry, s]) => {
      c.rotation.order = 'YXZ';
      const yaw = Math.atan2(s[0] - x, s[1] - z), pitch = Math.min(.6, Math.atan2(2.6 - 1.4, Math.hypot(s[0] - x, s[1] - z)));
      w.use({ label: ['Wave at the camera', 'Reset the camera'], at: [x, z], y: 2.6, r: 1.4, spot: [s[0], s[1]], dur: 1.8, speed: 1.8,
        pose: (t, e, u) => u.on ? alive('wave', t) : reachPose(t, swing(e, 1.8), 2.3),
        anim: k => { c.rotation.y = ry + (yaw - ry) * k; c.rotation.x = pitch * k; } });
    });
    const btn = w.B(.035, .012, .035, .1, .991, .09, w.mat(0xd8dade, { rough: .4 }), pi);
    const alarm = w.S(.016, -.1, .99, .1, w.mat(0xff453b, { glow: 2.4 }), pi); alarm.visible = false;
    const ban = w.label('Blocked · MAC banned', 0, 1.3, 0, { size: .07, parent: pi, tone: 'raw' }); ban.material.color.set(0xff6a60); ban.userData.e.mul = 0;
    w.use({ label: 'Ban the attacker', at: [2.0, -1.2], y: 1.0, r: 1.0, once: true, dur: 1.2,
      anim: (k, u) => {
        const e = u.n ? u.e : 99, on = e > .6 && e < 3;
        btn.position.y = .991 - .007 * clamp01(1 - Math.abs(e - .62) / .18);
        alarm.visible = on && (e * 8) % 1 < .5;
        if (on) led.visible = (e * 10) % 1 < .5;
        ban.userData.e.mul = e < .7 || e > 3.8 ? 0 : Math.min(ease(clamp01((e - .7) / .25)), 1 - ease(clamp01((e - 3.3) / .5)));
        ban.position.y = 1.2 + .25 * ease(clamp01((e - .7) / .6));
      } });
    w.use({ label: ['Lower the shield', 'Raise the shield'], at: [-1.9, -.9], y: 1.3, r: 1.2, dur: 1.5, speed: 1.6,
      pose: (t, e, u) => bothPose(t, swing(e, 1.5), u.on ? .9 : 1.7),
      anim: (k, u, t) => { const b = 1 + Math.sin(t * 2.4) * .03; shield.scale.set(b, b * (1 - .96 * k), 1); shield.position.y = 1.3 - 1.1 * b * .96 * k; } });
  });

  // 7. Experience: cloud work. The servers are VMs in the cloud, so the job is a laptop, a standing desk and a status wall.
  mkWorld('experience', { floor: 0x5a5f6b, floorRough: .55, floorTex: 'concrete', floorRep: 9, acc: 0x5ac8fa }, w => {
    const dark = w.mat(0x22252d, DARK), steel = w.mat(0x8b8f98, STEEL), alu = w.mat(0xb9bcc4, { rough: .3, metal: .9 });
    w.B(11, 3.8, .2, 0, 1.9, -3.6, w.mat(0x3a4150, { rough: .95, map: 'plaster', rep: 2 }));
    for (const x of [-2.4, 0, 2.4]) w.B(1.3, .03, .16, x, 3.3, -1.6, w.mat(0xe6efff, { glow: 1.4 }));
    // status wall: one tile per VM, a few being patched
    const wall = w.group(0, 2.0, -3.46); w.B(3.5, 1.7, .06, 0, 0, 0, dark, wall); w.B(3.38, 1.58, .01, 0, 0, .035, w.mat(0x0c1118, { rough: .35 }), wall);
    const ok = w.mat(0x30d158, { glow: 1.6 }), warn = w.mat(0xffb020, { glow: 1.8 }), tile = w.mat(0x18222f, { rough: .5 });
    const flips = []; // the tiles being patched: [led, progress bar]
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      const x = -1.38 + c * .46, y = .5 - r * .36, n = r * 7 + c, patching = n % 6 === 2;
      w.B(.4, .3, .008, x, y, .045, tile, wall); w.B(.24, .02, .004, x - .04, y + .08, .052, w.mat(0x5c6b80, { rough: .6 }), wall); w.B(.16, .02, .004, x - .08, y + .03, .052, w.mat(0x3d4a5c, { rough: .6 }), wall);
      const led = w.S(.022, x + .14, y - .09, .055, patching ? warn : ok, wall);
      if (patching) { const bar = w.B(.3, .022, .004, x, y - .09, .052, w.mat(0x5ac8fa, { glow: 1.6 }), wall); w.tick(t => { const k = ((t * .22 + n * .13) % 1); bar.scale.x = Math.max(.02, .3 * k); bar.position.x = x - .15 + .15 * k - .03; led.visible = Math.sin(t * 6 + n) > 0; }); }
      if (patching) flips.push([led, wall.children[wall.children.length - 1]]);
    }
    w.label('cloud VMs · patch window', -1.05, 1.0, .06, { size: .07, parent: wall, tone: 'raw' });
    // clouds, each holding a few VMs, linked down to the laptop
    const cloudMat = w.mat(0xeaf1fb, { rough: .95 }), vm = w.mat(0x2f7fe0, { rough: .4, metal: .3 });
    const front = w.group(0, 0, 0, w.g, -STATES.experience.cam[0]); // everything in here sits in front of the figure, whichever way the room is turned
    const lap = new THREE.Vector3(0, 1.2, .62).applyAxisAngle(Y, -STATES.experience.cam[0]);
    [[-1.9, 3.0, -1.9, .8], [1.8, 3.15, -2.1, .85], [.1, 3.5, -2.8, 1]].forEach(([x, y, z, sc], i) => {
      const c = w.group(x, y, z); for (const [dx, dy, dz, r] of [[0, 0, 0, .46], [-.5, -.08, .05, .33], [.52, -.06, 0, .37], [.2, .2, -.05, .32], [-.24, .17, .04, .29]]) w.S(r, dx, dy, dz, cloudMat, c); c.scale.setScalar(sc);
      for (let k = 0; k < 3; k++) { const b = w.B(.2, .13, .2, -.32 + k * .32, -.5, .1, vm, c); w.S(.02, -.32 + k * .32 + .06, -.5, .21, ok, c); }
      w.tick(t => { c.position.y = y + Math.sin(t * .5 + i * 2) * .06; });
      const A = lap.clone(), Bv = new THREE.Vector3(x, y - .45, z); w.line([A, Bv], w.lineMat(0x5ac8fa, .35));
      const dot = w.S(.035, 0, 0, 0, w.mat(0x9fe0ff, { glow: 2.5 })); w.tick(t => { dot.position.lerpVectors(A, Bv, (t * (.4 + i * .08) + i * .3) % 1); });
    });
    // standing desk with the laptop, a mug and a second screen
    w.B(1.25, .04, .6, 0, 1.02, .62, w.mat(0xb08a62, { rough: .55, map: 'wood', rep: 1 }), front);
    for (const x of [-.52, .52]) { w.B(.06, 1.0, .08, x, .5, .62, steel, front); w.B(.08, .03, .6, x, .015, .62, steel, front); }
    w.B(.34, .016, .23, 0, 1.048, .58, alu, front);
    const lid = w.group(0, 1.056, .695, front); lid.rotation.x = .32; w.B(.34, .22, .01, 0, .11, 0, alu, lid); const scr = w.B(.31, .19, .004, 0, .112, -.008, w.mat(0x0d2a1a, { glow: 1.2 }), lid);
    for (let i = 0; i < 6; i++) w.B(.07 + rnd(i, 7) * .16, .011, .003, -.13 + (.04 + rnd(i, 7) * .08), .185 - i * .028, -.012, w.mat(0x4dff9a, { glow: 2 }), lid);
    const mug = w.C(.035, .08, .45, 1.08, .52, w.mat(0xf4f1ea, { rough: .5 }), { parent: front });
    const mon = w.group(-.4, 1.04, .82, front); mon.rotation.y = .5; w.C(.012, .2, 0, .1, 0, steel, { parent: mon, seg: 8 }); w.C(.09, .012, 0, .006, 0, steel, { parent: mon, seg: 16 }); w.B(.5, .3, .02, 0, .33, 0, dark, mon); w.B(.46, .26, .004, 0, .33, -.013, w.mat(0x101a2a, { glow: .9 }), mon);
    [.5, .8, .35, .65].forEach((h, i) => w.B(.06, .16 * h, .003, -.15 + i * .1, .25 + .08 * h, -.017, w.mat(i === 2 ? 0xffb020 : 0x5ac8fa, { glow: 1.6 }), mon));
    // a padlock
    const lock = w.group(1.25, 2.5, -1.6); w.B(.34, .28, .1, 0, 0, 0, w.mat(0xd9a93a, { rough: .3, metal: 1 }), lock); const shackle = w.M(new THREE.TorusGeometry(.11, .028, 8, 20, Math.PI), 0, .14, 0, w.mat(0xc4c7cf, { rough: .25, metal: 1 }), lock); w.C(.03, .02, 0, -.02, .055, 0x15161a, { axis: 'z', parent: lock });
    w.tick(t => { lock.rotation.y = Math.sin(t * .6) * .6; lock.position.y = 2.5 + Math.sin(t * .8) * .05; });
    drift(w, [['$ sudo dnf update --security\n  15 / 15 findings fixed', -1.6, 1.5, -1.6, { size: .07 }], ['ticket · closed complete', 1.5, 1.6, -1.8, { size: .075, tone: 'acc' }], ['BEGIN TRAN  -- dry run\nROLLBACK    -- 0 conflicts', .2, 3.0, -3.2, { size: .07 }]], 1.0);
    // E: the laptop (type, then close it, open it again), the second screen, a sip of coffee, the padlock, the status wall
    // the desk sits in `front`, turned by fr inside the room, so its local spots are turned into room coordinates
    const fr = -STATES.experience.cam[0], inRoom = (x, z) => [x * Math.cos(fr) + z * Math.sin(fr), -x * Math.sin(fr) + z * Math.cos(fr)];
    const mixJ = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const code = lid.children.slice(2), codeMat = code[0].material, scrMat = scr.material, monScr = mon.children[3], monBars = mon.children.slice(4);
    let typed = false, ph = 0;
    const desk = inRoom(0, .5), atDesk = [...inRoom(0, -.02), fr];
    const lidU = w.use({ label: ['Close the laptop', 'Open the laptop'], at: desk, y: 1.06, r: .6, spot: atDesk, dur: 1.3, speed: 2.2,
      when: () => lidU.on || typed, run: () => { if (lidU.on) typed = false; },
      pose: (t, e) => reachPose(t, swing(e, 1.3), 1.2),
      anim: k => {
        lid.rotation.x = .32 - 1.85 * k;
        scrMat.emissiveIntensity = (1.2 + 1.0 * typeU.k) * (1 - .95 * k); codeMat.emissiveIntensity = (1.5 + .8 * typeU.k) * (1 - .95 * k);
      } });
    const typeU = w.use({ label: 'Type at the laptop', stop: 'Stop typing', hold: true, at: desk, y: 1.06, r: .6, spot: atDesk,
      when: () => !lidU.on && !typed && lidU.k < .1, run: () => { typed = true; },
      pose: t => alive('typing', t),
      anim: (k, u, t, dt) => { if (k < .01) return; ph += dt * k * 2.4; for (let i = 0; i < code.length; i++) code[i].position.y = .185 - ((i + ph) % code.length) * .028; } });
    w.use({ label: ['Turn off the monitor', 'Turn on the monitor'], at: inRoom(-.4, .82), y: 1.37, r: 1.0, dur: 1.2,
      anim: k => { monScr.material.emissiveIntensity = .9 * (1 - k); for (const b of monBars) b.visible = k < .5; } });
    const mugHome = mug.position.clone(), mugLip = new THREE.Vector3(.29, 1.52, .17);
    const sipLift = e => ease(clamp01((e - .5) / .45)) * (1 - ease(clamp01((e - 1.75) / .45)));
    w.use({ label: 'Sip the coffee', at: inRoom(.45, .52), y: 1.1, r: .9, spot: [...inRoom(.4, -.02), fr], once: true, dur: 2.6,
      pose: (t, e) => {
        const p = reachPose(t, ease(clamp01(e / .5)) * (1 - ease(clamp01((e - 2.1) / .5))), 1.1), lift = sipLift(e);
        if (lift > 0) { p.shR = mixJ(p.shR, [-58, 16, -14], lift); p.elR = mixJ(p.elR, [-128, 0, 0], lift); p.head = mixJ(p.head, [-14, 0, 0], ease(clamp01((e - .95) / .3)) * lift); }
        return p;
      },
      anim: (k, u) => { const lift = sipLift(u.e); mug.position.lerpVectors(mugHome, mugLip, lift); mug.rotation.x = -.7 * ease(clamp01((u.e - .95) / .3)) * lift; } });
    w.use({ label: ['Unlock the padlock', 'Lock the padlock'], at: [1.25, -1.6], y: 2.5, r: 1.1, dur: 1.4, speed: 2.4,
      pose: (t, e) => reachPose(t, swing(e, 1.4), 2.3),
      anim: k => { const a = 1.5 * ease(clamp01(k * 2 - 1)); shackle.rotation.y = a; shackle.position.set(-.11 + .11 * Math.cos(a), .14 + .08 * ease(clamp01(k * 2)), -.11 * Math.sin(a)); } });
    let fixed = 0;
    const statusU = w.use({ label: 'Finish a patch', at: [0, -3.46], y: 2.0, r: 1.8, once: true, dur: 1.2,
      run: () => { fixed = fixed >= flips.length ? 0 : fixed + 1; },
      anim: (k, u) => {
        const done = fixed - (u.e < .5 ? 1 : 0);
        for (let i = 0; i < flips.length; i++) { const [led, bar] = flips[i]; if (i < done) { led.material = ok; led.visible = true; bar.visible = false; } else { led.material = warn; bar.visible = true; } }
        statusU.label = fixed >= flips.length ? 'Start a new patch window' : 'Finish a patch';
      } });
  });

  // 8. Contact: a quiet room, a door left open, paper planes going out.
  mkWorld('contact', { floor: 0x8a6a4c, floorRough: .5, floorTex: 'wood', floorRep: 14, acc: 0xFF453A }, w => {
    w.B(9, 3.8, .2, 0, 1.9, -3.4, w.mat(0x4b4f5c, { rough: .95, map: 'plaster', rep: 2 }));
    const door = w.group(0, 0, -3.28); w.B(1.1, 2.3, .02, 0, 1.15, 0, w.mat(0xfff1d6, { glow: 1.4 }), door); for (const x of [-.6, .6]) w.B(.1, 2.4, .12, x, 1.2, 0, w.mat(0x3a3d47, DARK), door); w.B(1.3, .1, .12, 0, 2.4, 0, w.mat(0x3a3d47, DARK), door);
    const leaf = w.group(.55, 0, 0, door); const lf = w.B(1.0, 2.25, .05, .5, 1.13, 0, w.mat(0x5a4632, { rough: .6 }), leaf); leaf.rotation.y = -1.1; w.S(.035, .9, 1.05, .05, w.mat(0xd9a93a, { rough: .3, metal: 1 }), leaf);
    const spill = w.M(new THREE.PlaneGeometry(1.3, 3.2), 0, .004, 1.6, w.beam(0xffe6b8, .08), door); spill.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 4; i++) { const r = w.line(ringPts(1, 80), w.lineMat(0xFF453A, i % 2 ? .25 : .6)); r.position.y = .006; w.tick(t => { const u = (t * .22 + i / 4) % 1; r.scale.setScalar(.6 + u * 3.0); r.visible = u < .96; }); }
    // paper planes
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .22, -.12, .02, -.12, 0, 0, -.08, 0, 0, .22, 0, 0, -.08, .12, .02, -.12, 0, 0, .22, 0, -.06, -.1, 0, 0, -.08]), 3)); pg.computeVertexNormals();
    const pm = w.mat(0xf4f1ea, { rough: .8 }); pm.side = THREE.DoubleSide;
    for (let i = 0; i < 4; i++) { const p = w.M(pg, 0, 0, 0, pm); w.tick(t => { const a = t * (.5 + i * .08) + i * 1.6, r = 1.9 + i * .25; p.position.set(Math.cos(a) * r, 1.5 + i * .3 + Math.sin(t * 1.3 + i) * .15, Math.sin(a) * r * .7 - .9); p.rotation.set(Math.sin(t * 1.3 + i) * .2, -a, .35); }); }
    [['narzangelo.com', '#111111'], ['LinkedIn', '#0A66C2'], ['Email', '#D93D1A'], ['Open to work', '#248A3D']].forEach(([txt, bg], i) => { const s = w.label(txt, -1.5 + i * 1.0, 2.75 + (i % 2) * .22, -3.2, { bg, sans: true, weight: 700, size: .075, tone: 'raw', o: .95 }); w.tick(t => { s.position.y = 2.75 + (i % 2) * .22 + Math.sin(t * .8 + i) * .04; }); });
    const links = w.g.children.slice(-4);
    // E: close or open the door on its hinge, throw a paper plane out the door, wave at the links
    const doorGlow = door.children[0].material;
    w.use({ label: ['Close the door', 'Open the door'], at: [0, -3.28], y: 1.2, r: 1.6, spot: [-.75, -2.75], dur: 1.8, speed: 1.4,
      pose: (t, e) => reachPose(t, swing(e, 1.8), 1.05),
      anim: k => { leaf.rotation.y = -1.1 - (Math.PI - 1.1) * k; lf.scale.x = 1 + .1 * k; lf.position.x = .5 + .05 * k; doorGlow.emissiveIntensity = 1.4 * (1 - .8 * k); spill.scale.x = Math.max(.001, 1 - k); spill.visible = k < .98; setSolid('contact', 0, k < .5); } });
    // a stack of paper on the floor with one plane folded on top
    const stack = w.B(.22, .03, .3, -1.1, .015, -1.5, w.mat(0xfbf8f1, { rough: .85 })); stack.rotation.y = 2.6;
    const toss = w.M(pg, -1.1, .09, -1.5, pm); toss.rotation.order = 'YXZ'; toss.rotation.y = 2.6;
    const rest = new THREE.Vector3(-1.1, .09, -1.5), hand = new THREE.Vector3(-1.14, 1.8, -1.04), ctrl = new THREE.Vector3(-.4, 2.9, -2.4), gone = new THREE.Vector3(.05, 1.7, -3.15), q0 = new THREE.Vector3(), q1 = new THREE.Vector3();
    const mixJ = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    w.use({ label: 'Throw a paper plane', at: [-1.1, -1.5], y: .4, r: 1.0, spot: [-1.3, -1.2, 2.6], once: true, dur: 2.0,
      pose: (t, e) => {
        if (e < 1.15) return reachPose(t, e < .55 ? ease(e / .55) : 1, e < .55 ? .15 : .15 + 1.6 * ease((e - .55) / .6));
        const p = alive('relaxed', t), up = reachPose(t, 1, 1.75), cock = ease(clamp01((e - 1.15) / .2)), fling = ease(clamp01((e - 1.35) / .18)), back = ease(clamp01((e - 1.6) / .4));
        p.shR = mixJ(mixJ(mixJ(up.shR, [-165, 0, -14], cock), [-72, 0, -10], fling), p.shR, back);
        p.elR = mixJ(mixJ(mixJ(up.elR, [-100, 0, 0], cock), [-6, 0, 0], fling), p.elR, back);
        p.chest = mixJ(p.chest, [6, -14 + 26 * fling, 0], cock * (1 - back));
        return p;
      },
      anim: (k, u) => {
        const e = u.n ? u.e : 99;
        let s = 1;
        if (e < .55 || e > 4.7) { toss.position.copy(rest); toss.rotation.set(0, 2.6, 0); }
        else if (e < 1.35) { toss.position.lerpVectors(rest, hand, ease(clamp01((e - .55) / .6))); toss.rotation.set(-.3 * ease(clamp01((e - .55) / .6)), 2.6, 0); }
        else if (e < 3.6) {
          const f = (e - 1.35) / 2.25, g = 1 - f;
          toss.position.set(g * g * hand.x + 2 * g * f * ctrl.x + f * f * gone.x, g * g * hand.y + 2 * g * f * ctrl.y + f * f * gone.y, g * g * hand.z + 2 * g * f * ctrl.z + f * f * gone.z);
          q0.subVectors(ctrl, hand).multiplyScalar(g); q1.subVectors(gone, ctrl).multiplyScalar(f); q0.add(q1);
          toss.rotation.set(-Math.atan2(q0.y, Math.hypot(q0.x, q0.z)), Math.atan2(q0.x, q0.z), .35 * Math.sin(f * 6));
          s = 1 - ease(clamp01((f - .8) / .2));
        }
        else if (e < 4.2) s = 0;
        else { toss.position.copy(rest); toss.rotation.set(0, 2.6, 0); s = ease((e - 4.2) / .5); }
        toss.scale.setScalar(Math.max(.001, s));
      } });
    w.use({ label: 'Wave at the links', at: [-1.5, -3.2], y: 2.75, r: 1.6, once: true, dur: 2.2,
      pose: t => alive('wave', t),
      anim: (k, u, t) => {
        for (let i = 0; i < links.length; i++) {
          const d = u.e - .3 - i * .15;
          if (d > -.05 && d < .85) links[i].position.y = 2.75 + (i % 2) * .22 + Math.sin(t * .8 + i) * .04 + .18 * Math.sin(Math.PI * clamp01(d / .7));
        }
      } });
  });

  /* --- camera and interaction --- */
  const cam = { yaw: -.5, base: -.5, pitch: .1, dist: 9, tYaw: -.2, tPitch: .08, tDist: 4.7, drag: 0, dragPitch: 0 };
  let dragging = false, lx = 0, ly = 0, dragged = false;
  canvas.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!dragging || pinch) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    const touch = e.pointerType === 'touch';
    if (touch && Math.abs(dy) > Math.abs(dx) * 1.2) return; // let the page scroll
    cam.drag -= dx * (touch ? .012 : .008); // a finger only turns it, so a slanted swipe doesn't tilt the view
    if (!touch) cam.dragPitch = Math.max(-.2, Math.min(.5, cam.dragPitch + dy * .004));
    if (!dragged) { dragged = true; $('#hud-hint').classList.add('gone'); }
  });
  const stop = () => { dragging = false; };
  canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop);
  // zoom: mouse wheel or trackpad, two-finger pinch, or the + and - buttons
  cam.zoom = 1; cam.z = 1;
  const setZoom = z => { cam.zoom = Math.max(.6, Math.min(2.4, z)); $('#hud-hint').classList.add('gone'); };
  canvas.addEventListener('wheel', e => { if (isPhone() && !e.ctrlKey) return; e.preventDefault(); setZoom(cam.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0011))); }, { passive: false });
  let pinch = 0; // targetTouches: a thumb on the joystick is not part of a pinch
  const spread = e => Math.hypot(e.targetTouches[0].clientX - e.targetTouches[1].clientX, e.targetTouches[0].clientY - e.targetTouches[1].clientY);
  canvas.addEventListener('touchstart', e => { if (e.targetTouches.length === 2) { pinch = spread(e); dragging = false; e.preventDefault(); } }, { passive: false });
  canvas.addEventListener('touchmove', e => { if (e.targetTouches.length === 2 && pinch) { e.preventDefault(); const d = spread(e); setZoom(cam.zoom * d / pinch); pinch = d; } }, { passive: false });
  canvas.addEventListener('touchend', e => { if (e.targetTouches.length < 2) pinch = 0; });
  for (const ev of ['gesturestart', 'gesturechange']) canvas.addEventListener(ev, e => e.preventDefault());
  $('#zoom-in').addEventListener('click', () => setZoom(cam.zoom * 1.3));
  $('#zoom-out').addEventListener('click', () => setZoom(cam.zoom / 1.3));
  let px = 0, py = 0;
  addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });

  /* --- HUD --- */
  const hud = { reps: $('#hud-reps'), angle: $('#hud-angle'), pose: $('#hud-pose'), clip: $('#hud-clip'), hint: $('#hud-hint') };
  const v3 = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3();
  let W = 1, H = 1, rectTop = 0, rectLeft = 0;
  function place(el, world, dx = 0, dy = 0, center = false) {
    v3.copy(world).project(camera);
    const x = rectLeft + (v3.x * .5 + .5) * W + dx, y = rectTop + (-v3.y * .5 + .5) * H + dy;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` + (center ? ' translateX(-50%)' : '');
  }
  const elbowAngle = k => {
    J['sh' + k].getWorldPosition(a3); J['el' + k].getWorldPosition(b3); J['wr' + k].getWorldPosition(c3);
    return a3.sub(b3).angleTo(c3.sub(b3)) / D;
  };

  /* --- state --- */
  const dbgYaw = +(new URLSearchParams(location.search).get('yaw') || 0); // ?yaw=1.57 looks from the side, for tuning
  const dbgPose = new URLSearchParams(location.search).get('pose'); // ?pose=mostMuscular holds one pose, for tuning
  let st = STATES.about, stId = 'about', tState = 0, tAll = 0, reps = 0, repDown = { L: true, R: true }, phoneOn = 0, intro = 0, lastName = '', lastClip = '', bellK = 0, peakK = 0, curlK = 0, pecK = 0;
  let play = null; // pose buttons and look control, see play-pose.js
  // walking with WASD or the joystick, see play-walk.js
  const walkHint = document.createElement('div');
  walkHint.className = 'hint'; walkHint.innerHTML = '<span>WASD to walk</span>'; hud.hint.after(walkHint);
  const walk = makeWalk({ fig, J, canvas, hint: walkHint, isPhone });
  // E to use the nearest thing: a prompt floats over it (desktop), a round E button sits above Play (phones).
  const useTip = document.createElement('div');
  useTip.className = 'chip glass use-tip'; useTip.innerHTML = '<kbd>E</kbd><span></span>'; hud.hint.after(useTip);
  const useBtn = document.createElement('button');
  useBtn.className = 'use-btn'; useBtn.type = 'button'; useBtn.className += ' glass'; useBtn.innerHTML = '<span class="use-name"></span>';
  document.body.append(useBtn);
  let useNear = null, useCur = null, useWant = false, useText = '';
  useBtn.addEventListener('click', () => { useWant = true; });
  useBtn.addEventListener('pointerdown', e => e.preventDefault()); // keeps the joystick's thumb free and the page still
  addEventListener('keydown', e => {
    if (e.code !== 'KeyE' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.body.classList.contains('plain') || document.querySelector('.menu.open, dialog[open], [aria-modal="true"]:not([hidden])')) return;
    const el = document.activeElement;
    if (el && el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    useWant = true;
  });
  // room coordinates <-> world coordinates for the room on screen
  const toWorld = (x, z) => { const r = STATES[stId].cam[0], c = Math.cos(r), s = Math.sin(r); return [x * c + z * s, -x * s + z * c]; };
  const toRoom = (x, z) => { const r = STATES[stId].cam[0], c = Math.cos(r), s = Math.sin(r); return [x * c - z * s, x * s + z * c]; };
  let useNext = null; // a use waiting for the dumbbells to go down first
  function startUse(u) {
    if (u.freeHands && carry && stId === 'flex') { if (play && play.held) play.release(); act = 'drop'; actT = 0; useNext = u; return; } // freeHands: put the bells down, then do it
    if (u.run && u.run()) return;
    if (useCur && useCur !== u) { if (useCur.hold) useCur.on = false; useCur.out = -1; }
    if (!u.once) u.on = u.hold ? true : !u.on;
    u.e = 0; u.n++;
    if (play && play.held) play.release();
    const [wx, wz] = toWorld(u.at[0], u.at[1]);
    let spot = null, face = Math.atan2(wx - fig.position.x, wz - fig.position.z);
    if (u.spot) {
      const [sx, sz] = toWorld(u.spot[0], u.spot[1]);
      face = u.spot[2] === undefined ? Math.atan2(wx - sx, wz - sz) : u.spot[2] + STATES[stId].cam[0];
      spot = [sx, sz, face];
    }
    walk.use(face, spot); useCur = u;
  }
  if (/[?&]debug\b/.test(location.search)) window.__use = () => ({ room: stId, at: toRoom(fig.position.x, fig.position.z).map(v => +v.toFixed(2)), near: useNear && useText, cur: useCur && useCur.label, carry, floorOn, act, away: walk.away, uses: (worlds[stId] || { uses: [] }).uses.map(u => [u.label, u.at, u.on]) }); // ?debug, for testing
  if (/[?&]debug\b/.test(location.search)) { window.__go = (x, z) => { const p = toWorld(x, z); walk.use(0, [p[0], p[1], 0]); }; window.__stop = () => walk.unuse(); window.__start = i => startUse(worlds[stId].uses[i]); window.__end = () => endUse(); window.__J = J; window.__slow = v => { slowMo = v; }; window.__cam = cam; window.__worlds = worlds; }
  let slowMo = 1; // ?debug: __slow(.1) plays everything in slow motion
  function endUse(force) { // a hold use with outro plays it out first (say, walking the bar back to the rack); force, or a second E, ends it now
    if (!useCur) return; const u = useCur;
    if (u.outro && !force && u.out < 0) { u.on = false; u.out = 0; return; }
    if (u.hold) u.on = false; u.out = -1; useCur = null; walk.unuse();
  }

  function enter(id) {
    if (play) play.release(); // a page change goes back to the normal pose cycle
    walk.reset();
    stId = STATES[id] ? id : 'about'; st = STATES[stId]; tState = 0; reps = 0; repDown = { L: true, R: true };
    hud.reps.querySelector('b').textContent = '0';
    cam.tYaw = st.cam[0]; cam.tPitch = st.cam[1]; cam.tDist = st.cam[2]; cam.drag = 0; cam.dragPitch = 0; cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)); cam.base = cam.yaw; // after full turns, come back the short way
    if (isPhone()) cam.zoom = 1; // no zoom buttons there to undo a pinch
    showVideo(id);
    trailInit = false;
    perf.wait = 2.5; perf.t = perf.n = perf.slow = 0; // the new room compiles its shaders first
  }

  function theme() {
    const dark = isDark();
    mBone.color.set(0xffffff); mJoint.color.set(0xffffff);
    mFloor.color.set(dark ? 0xffffff : 0x16161c); mFloor.opacity = .08;
    hemi.intensity = dark ? 1.5 : 2.1; key.intensity = dark ? 3.2 : 3.4; renderer.toneMappingExposure = dark ? 1 : 1.04; scene.environmentIntensity = dark ? .55 : .8;
    trail.material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    for (const id in worlds) for (const e of worlds[id].reg) { if (e.tone === 'ink') e.m.color.set(0xffffff); else if (e.tone === 'solid') e.m.color.copy(e.col).lerp(WHITE, dark ? 0 : .14); }
    scene.fog.color.set(dark ? 0x0b0b0d : 0xd9dbe2);
  }
  theme();

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height); rectTop = r.top + (isPhone() ? scrollY : 0); rectLeft = r.left;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // Center the figure in the gap between the intro and the panel on wide screens.
    let viewShift = 0;
    if (!isPhone()) {
      const a = $('.intro').getBoundingClientRect(), b = panel.getBoundingClientRect();
      viewShift = W / 2 - (a.right + b.left) / 2;
      $('#hud-zoom').style.left = ((a.right + b.left) / 2) + 'px';
      document.documentElement.style.setProperty('--mid', ((a.right + b.left) / 2) + 'px'); // the free strip between the cards, for the Play menu
      document.documentElement.style.setProperty('--gap', (b.left - a.right) + 'px');
    }
    else $('#hud-zoom').style.left = '';
    camera.fov = isPhone() ? 36 : 32;
    if (viewShift) camera.setViewOffset(W, H, viewShift, 0, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  const clock = new THREE.Clock();
  const look = new THREE.Vector3(), right = new THREE.Vector3(), tmpCol = new THREE.Color();
  let visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) clock.getDelta(); });

  // Turning the view brings walls and big props between the camera and the figure: hide those, like a dollhouse with one side open.
  // Layers, not .visible, because some props blink through .visible.
  function clearView(w, yaw, dist) {
    if (!w.parts) {
      // measured with the room unturned, so the boxes line up with its walls
      const box = new THREE.Box3(), inv = new THREE.Matrix4(), ry = w.g.rotation.y;
      w.g.rotation.y = 0; w.g.updateMatrixWorld(true); inv.copy(w.g.matrixWorld).invert();
      const bits = [];
      for (const o of w.g.children) {
        const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) continue;
        b.applyMatrix4(inv); if (b.max.y < .4) continue; // the floor, rugs, mats and stage are never in the way
        bits.push({ os: [o], b, flat: o.isLine || o.isSprite, lone: o.isLine || o.isSprite || o.isLineSegments || b.max.x - b.min.x > 3 || b.min.y > 2.1 });
      }
      // pieces that touch are one prop (a rack and its bar, a desk and its legs), so they hide together
      for (let i = 0; i < bits.length; i++) for (let j = i + 1; j < bits.length && !bits[i].lone; j++) {
        if (bits[j].lone || !box.copy(bits[i].b).expandByScalar(.02).intersectsBox(bits[j].b)) continue;
        bits[i].os.push(...bits[j].os); bits[i].b.union(bits[j].b); bits.splice(j, 1); j = i;
      }
      w.parts = bits.map(({ os, b, flat }) => {
        const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), r = Math.hypot(s.x, s.z) / 2;
        return {
          os, off: c.clone().sub(os[0].position), c, hx: s.x / 2, hz: s.z / 2, hid: false, tall: r > .12 && r < 1.4 && s.y > 1.2 && b.min.y < .5,
          slim: flat || b.max.y < .85 || b.min.y > 2.1, // too low, high or thin to cover the figure
          small: r < .12 || s.y < .1 || (r < .4 && s.y < .65), // covers it only from right in front of the camera
        };
      });
      w.g.rotation.y = ry; w.g.updateMatrixWorld(true);
    }
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    // where the figure stands in this room, and how far it has walked from its spot (0 to 1)
    const rc = Math.cos(w.g.rotation.y), rs = Math.sin(w.g.rotation.y), fx = fig.position.x * rc - fig.position.z * rs, fz = fig.position.x * rs + fig.position.z * rc, away = Math.min(1, Math.hypot(fx, fz));
    // seen from above: is the camera right beside this prop, or does its line to the figure pass through it?
    const crosses = (q, dx, dz) => {
      const pad = q.hid ? .5 : .3; let a = 0, b = dist;
      if (!q.small && Math.hypot(Math.max(0, Math.abs(dx - dist * sx) - q.hx), Math.max(0, Math.abs(dz - dist * sz) - q.hz)) < pad * 3) return true;
      for (const [d, v, h] of [[dx, sx, q.hx + pad], [dz, sz, q.hz + pad]]) {
        if (Math.abs(v) < 1e-5) { if (Math.abs(d) > h) return false; continue; }
        const p = (d - h) / v, n = (d + h) / v; a = Math.max(a, Math.min(p, n)); b = Math.min(b, Math.max(p, n));
      }
      return a <= b;
    };
    for (const q of w.parts) {
      q.c.copy(q.off).add(q.os[0].position);
      const dx = q.c.x - fx, dz = q.c.z - fz, back = q.c.z < -2.3;
      if (q.slim && !back && !q.hid) continue;
      const near = (back ? 0 : dx * sx) + dz * sz; // what hangs on the back wall goes together with it
      const m = back ? 1 - away * (1 - Math.min(1, Math.abs(dz) * .26)) : 1;
      let hid = near > (q.hid ? 1.4 : 1.6) * m - (back ? 0 : .4) && near - dz > .8 * m && (back || (!q.slim && (!q.small || near > dist - 1.6) && crosses(q, dx, dz))); // props placed in front on purpose stay at the normal angle
      if (!hid && away > .5 && q.tall && !q.slim && !q.small) hid = near > .3 && crosses(q, dx, dz); // tall things the figure walked behind
      if (!hid && back) hid = dist * sz < dz + (q.hid ? .6 : .3); // the camera went behind the back wall
      if (hid && q.hx < 1.6 && q.hz < 1.6 && Math.hypot(Math.max(0, Math.abs(dx) - q.hx), Math.max(0, Math.abs(dz) - q.hz)) < .45) hid = false; // never hide what the figure is touching or using (the desk and chair it sits at)
      if (hid === q.hid) continue;
      q.hid = hid;
      for (const o of q.os) o.traverse(m => { if (!m.isLight) m.layers.set(hid ? 1 : 0); });
    }
  }

  // Frame-rate watch: every 2 s of drawing, if the average is under 42 fps, go one graphics level down.
  // Skipped right after a page change (new room, new shaders) and while the tab or stage is hidden.
  function gfx(l) {
    gfxLevel = l; try { sessionStorage.setItem('narz-gfx', l); } catch (e) {}
    renderer.setPixelRatio(ratioFor(l)); renderer.setSize(W, H, false);
    if (l >= 4 && key.castShadow) key.castShadow = false; // the soft blob under the figure stays
  }
  function watch(raw) {
    if (raw > .25) { perf.t = perf.n = 0; return; } // came back from a pause, not a slow frame
    if (perf.wait > 0) { perf.wait -= raw; return; }
    perf.t += raw; perf.n++;
    if (perf.t < 2) return;
    const fps = perf.n / perf.t; perf.t = perf.n = 0;
    // Two slow windows in a row (4 s), so a loading hitch or one busy moment doesn't count. A phone held at 30 fps (Low Power Mode) stops at 4.
    const slow = fps < 42 && gfxLevel < 4 || fps < 27 && gfxLevel < 5;
    perf.slow = slow ? perf.slow + 1 : 0;
    if (perf.slow >= 2) { gfx(gfxLevel + 1); perf.slow = 0; perf.wait = 1; }
  }

  // gym bells: E picks them up off the floor, or puts them down anywhere
  let rackNow = false;
  const bellPick = worlds.flex.use({ label: 'Pick up the dumbbells', at: [0, 0], y: .1, r: 1.15, once: true, when: () => stId === 'flex' && floorOn && !carry && !act,
    run: () => { if (play.held) play.release(); act = 'pick'; actT = 0; return true; } });
  const bellDrop = worlds.flex.use({ label: 'Put the dumbbells down', at: [0, 0], r: 1, once: true, fallback: true, when: () => stId === 'flex' && carry && walk.away && !rackNow && !act,
    run: () => { act = 'drop'; actT = 0; return true; } });

  function frame() {
    requestAnimationFrame(frame);
    if (!visible || document.body.classList.contains('plain')) return;
    if (isPhone() && scrollY > H) return; // the stage scrolled away: save the battery
    const raw = clock.getDelta(), dt = Math.min(raw, .05) * slowMo;
    watch(raw);
    tAll += dt;
    const t = reduceMotion ? 1.3 : (tState += dt);
    intro = Math.min(1, intro + dt * .9);
    const phoneMode = isPhone();

    // pose
    if (!play) play = createPlay({ THREE, POSE, J, camera, canvas, isPhone, D });
    // Order matters: the walk comes off first (what it saved still has the look in it), then the look, then the pose goes on.
    walk.before(dt, stId, STATES[stId].cam[0], cam.yaw, dragging || !!useCur);
    const rest = walk.rest; // walked off somewhere: the room's own scene waits until the figure is back
    // gym: bells live in the figure's hands (carry) or on the floor. Walk up to the rack and it takes them and curls a few reps;
    // picking a pose makes it put them down first; walking up to the ones on the floor, it squats and picks them up again.
    if (stId !== lastId) { lastId = stId; carry = true; floorOn = false; act = null; rackT = pickT = 0; endUse(true); }
    { const away = walk.away; if (wasAway && !away) { carry = true; floorOn = false; act = null; } wasAway = away; } // back home: the room's own scene, bells in hand
    const isGym = stId === 'flex';
    let atRack = false, nearFloor = false;
    if (isGym && !play.held) {
      const ry = STATES.flex.cam[0], rc = Math.cos(ry), rs = Math.sin(ry), fx = fig.position.x, fz = fig.position.z;
      const rx = fx * rc - fz * rs, rz = fx * rs + fz * rc, rd = Math.hypot(rx - RACK[0], rz - RACK[1]);
      atRack = rest && !useCur && rd < 1.65 && !worlds.flex.uses.some(u => !u.fallback && u !== bellPick && Math.hypot(rx - u.at[0], rz - u.at[1]) < Math.min(u.r, rd)); // only when the rack is the nearest thing, so the kettlebells and the rest stay reachable
      const fd = Math.hypot(fx - floorAt[0], fz - floorAt[1]);
      if (fd > 1.1 || walk.moving) armed = true; // any step after putting them down: walking onto them (or stopping right on them) picks them up
      nearFloor = floorOn && !carry && armed && fd < .75 && walk.away && !useCur;
    }
    rackNow = atRack;
    if (atRack && !walk.moving) { rackT += dt; carry = true; } else if (!atRack) rackT = 0;
    if (isGym && !act) {
      if (play.held && carry) act = 'drop';
      else if (nearFloor && !atRack && !walk.moving) { pickT += dt; if (pickT > .25) act = 'pick'; } else pickT = 0;
      if (act) actT = 0;
    }
    // E: the nearest thing in reach (a fallback, like putting the bells down, only when nothing else is)
    useNear = null;
    if (useCur && useCur.hold) useNear = useCur;
    else if (worlds[stId] && intro > .6 && !act) {
      const [fx, fz] = toRoom(fig.position.x, fig.position.z); let best = 1e9, back = null;
      if (isGym) { const [bx, bz] = toRoom(floorAt[0], floorAt[1]); bellPick.at[0] = bx; bellPick.at[1] = bz; bellDrop.at[0] = fx; bellDrop.at[1] = fz; }
      for (const u of worlds[stId].uses) {
        if (u.when && !u.when()) continue;
        const d = Math.hypot(fx - u.at[0], fz - u.at[1]);
        if (d >= u.r) continue;
        if (u.fallback) { back = back || u; continue; }
        if (d < best) { best = d; useNear = u; }
      }
      useNear = useNear || back;
    }
    if (useWant) { useWant = false; if (useCur && useCur.hold) endUse(); else if (useNear) startUse(useNear); }
    if (useCur && (play.held || act || (walk.moving && !walk.spot && useCur.e > .35) || (!useCur.hold && useCur.e > useCur.dur) || (useCur.out >= 0 && useCur.out > useCur.outro))) endUse(true);
    let squat = 0;
    if (act) {
      actT += dt; const u = Math.min(1, actT / ACT_LEN); squat = Math.pow(Math.sin(Math.PI * u), .7);
      if (u >= .5 && act !== 'done') {
        if (act === 'drop') { // set them down in front of the feet
          const f = fig.rotation.y, sx = Math.sin(f), cz = Math.cos(f);
          floorAt = [fig.position.x + sx * .32, fig.position.z + cz * .32];
          floorBells.forEach((g, n) => { const side = n ? -.17 : .17; g.position.set(floorAt[0] + cz * side, .05, floorAt[1] - sx * side); g.rotation.y = f; });
          carry = false; floorOn = true; armed = false;
        } else { carry = true; floorOn = false; }
        act = 'done';
      }
      if (u >= 1) { act = null; pickT = 0; if (useNext) { const n = useNext; useNext = null; startUse(n); } }
    }
    if (useNext && (walk.moving || stId !== 'flex')) useNext = null;
    floorBellG.visible = floorOn && isGym;
    const usePose = u => u.pose ? u.pose(t, u.e, u) : reachPose(t, u.hold ? ease(clamp01(u.e / .5)) : swing(u.e, u.dur), u.y);
    const held = play.held, p = act ? squatPose(squat, t) : held ? alive(held, t) : dbgPose && POSE[dbgPose] ? alive(dbgPose, t) : useCur ? usePose(useCur) : atRack ? rackPose(rackT, t) : rest ? alive('relaxed', t) : st.pose(t);
    play.unlook();
    applyPose(p, 1 - Math.exp(-dt * (reduceMotion ? 60 : 5.5)));
    play.look(dt, reduceMotion);
    J.hips.position.y += (1.0 + (p.y || 0) - J.hips.position.y) * (1 - Math.exp(-dt * 5.5));
    J.hips.position.x += ((p.x || 0) - J.hips.position.x) * (1 - Math.exp(-dt * 5.5)); // weight shifts over the standing leg
    J.hips.position.z += ((p.z || 0) - J.hips.position.z) * (1 - Math.exp(-dt * 5.5)); // hips pushed back
    walk.after();
    shadow.position.x = fig.position.x + J.hips.position.x * Math.cos(fig.rotation.y); shadow.position.z = fig.position.z - J.hips.position.x * Math.sin(fig.rotation.y);
    { // lower abs follow how far the torso is actually bent (not the target pose), blending smoothly between their two anchors
      J.hips.updateMatrixWorld(true);
      const bend = (J.spine.rotation.x + J.chest.rotation.x) * 57.3, u = Math.min(1, Math.max(0, (bend + 12) / 16)), kb = u * u * (3 - 2 * u);
      J.chest.getWorldQuaternion(qA).invert();
      for (const a of absLow) {
        const al = a.userData.alt; pA.copy(a.userData.home); J.chest.localToWorld(pA); pB.copy(al.p); J[al.host].localToWorld(pB);
        a.position.copy(J.chest.worldToLocal(pA.lerp(pB, kb)));
        J[al.host].getWorldQuaternion(qB); qB.premultiply(qA); a.quaternion.identity().slerp(qB, kb);
      }
    }
    { const br = reduceMotion ? 0 : Math.sin(t * 1.7); for (const a of abs) a.scale.set(.046 * (1 + .05 * br), .042 * (1 + .05 * br), .022 * (1 + .3 * br)); } // abs swell and settle with the breath, in place
    // biceps: as the elbow closes in a flexing pose, the muscle shortens and rises into a peak on the side the forearm folds to
    peakK += ((p.peak || 0) - peakK) * (1 - Math.exp(-dt * 5));
    curlK += ((p.curl || 0) - curlK) * (1 - Math.exp(-dt * 5));
    pecK += ((p.pec || 0) - pecK) * (1 - Math.exp(-dt * 10)); // wrists curl the same way the elbow folds
    for (const k of ['L', 'R']) {
      if (curlK > .5 && !p['wr' + k]) { const b0 = 2 * Math.acos(Math.min(1, Math.abs(J['el' + k].quaternion.w))); J['wr' + k].quaternion.identity().slerp(J['el' + k].quaternion, Math.min(1, curlK * D / Math.max(.2, b0))); }
      const fv = v3.set(0, -1, 0).applyQuaternion(J['el' + k].quaternion), bend = Math.acos(Math.max(-1, Math.min(1, -fv.y)));
      const f = peakK * Math.max(0, Math.min(1, (bend - .9) / 1.0)), side = Math.hypot(fv.x, fv.z) || 1, bi = arms[k].biceps;
      const dx = fv.x / side * f, dz = fv.z / side * f + (1 - f), dl = Math.hypot(dx, dz) || 1, off = .028 + .002 * f;
      bi.position.set(dx / dl * off, -.15 + .012 * f, dz / dl * off); bi.rotation.y = Math.atan2(dx, dz);
      bi.scale.set(.066, .105 - .012 * f, .078 + .004 * f); // stays low and parallel to the bone
      const tr = arms[k].triceps, to = .03 - .008 * f, sx = k === 'L' ? 1 : -1;
      tr.position.set(-dx / dl * to + sx * .012 * (1 - f), -.16 + .015 * f, -dz / dl * to); tr.rotation.y = Math.atan2(-dx, -dz) + Math.PI;
      tr.scale.set(.06, .11 - .02 * f, .07 - .008 * f); // shorter, and smaller than the biceps in a biceps pose
      const pe = pecs[k]; pe.position.set(sx * (.1 - .016 * pecK), .075, .075 + .01 * pecK); pe.scale.set(.118 - .01 * pecK, .085 + .005 * pecK, .075 + .022 * pecK); // pec squeeze: in toward the middle and fuller
    }
    fig.scale.setScalar(.6 + .4 * (1 - Math.pow(1 - intro, 3)));
    bellK += ((st.bells && carry ? 1 : 0) - bellK) * (1 - Math.exp(-dt * 6));
    for (const b of bells) { b.scale.setScalar(Math.max(.001, bellK)); b.visible = bellK > .02; }

    // counted arm(s) in red
    for (const k of ['L', 'R']) {
      const hot = !rest && !held && (st.hot || '').includes(k);
      for (const m of arms[k].bones) { m.material = hot ? mHot : mBone; m.scale.x = m.scale.z = hot ? 2.1 : 1; }
      for (const m of arms[k].bodies) m.material = hot ? mHotBody : mBody;
      for (const m of arms[k].joints) { m.material = hot ? mHotJoint : mJoint; m.scale.setScalar(hot ? .03 : .013); }
    }

    // camera
    const kc = 1 - Math.exp(-dt * 3.2);
    const sway = st.sway && !reduceMotion ? Math.sin(t * .5) * st.sway : 0;
    cam.yaw += (cam.tYaw + dbgYaw + cam.drag + sway + px * .12 - cam.yaw) * kc;
    cam.base += (cam.tYaw + dbgYaw + cam.drag - cam.base) * kc; // without the cursor and sway, so hovering never hides a prop
    cam.pitch += (cam.tPitch + cam.dragPitch + py * .05 - cam.pitch) * kc;
    const hasPhone = !!(byId[stId].video) && !(videos[stId] && videos[stId].failed);
    phoneOn += ((hasPhone ? 1 : 0) - phoneOn) * (1 - Math.exp(-dt * 5));
    const dist = cam.tDist * (phoneMode ? .92 : 1) * (camera.aspect < .9 ? 1.1 : 1) * (1 + phoneOn * (phoneMode ? .1 : .16));
    cam.z += (cam.zoom - cam.z) * (1 - Math.exp(-dt * 7));
    cam.dist += (dist - cam.dist) * kc;
    right.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
    const sideGap = phoneMode ? .62 : .8;
    look.set(0, (phoneMode ? 1.02 : .98) + Math.max(0, cam.z - 1) * .2, 0).addScaledVector(right, phoneOn * sideGap * .6 / Math.max(1, cam.z)).add(walk.at);
    const cd = cam.dist / cam.z;
    camera.position.set(look.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cd, Math.max(.12, look.y + Math.sin(cam.pitch) * cd), look.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cd);
    camera.lookAt(look);
    floor.rotation.y += dt * .05;

    // worlds fade in and out; each one faces the section's own camera angle
    for (const id in worlds) {
      const w = worlds[id];
      w.k += ((id === stId ? 1 : 0) - w.k) * (1 - Math.exp(-dt * (id === stId ? 2.6 : 6)));
      w.g.visible = w.k > .015;
      if (!w.g.visible) continue;
      w.g.rotation.y = STATES[id].cam[0];
      w.g.position.y = (1 - w.k) * -.7;
      clearView(w, cam.base - STATES[id].cam[0], cd);
      if (!reduceMotion) for (const fn of w.ticks) fn(tAll, dt);
      for (const u of w.uses) { u.e += dt; if (u.out >= 0) u.out += dt; u.k += ((u.on ? 1 : 0) - u.k) * (reduceMotion ? 1 : 1 - Math.exp(-dt * u.speed)); if (u.anim) u.anim(u.k, u, tAll, dt); }
      const fading = w.k < .97;
      for (const e of w.reg) {
        if (e.tone === 'solid' || e.tone === 'lit') { if (e.m.transparent !== fading) { e.m.transparent = fading; e.m.needsUpdate = true; } e.m.opacity = fading ? w.k : 1; }
        else e.m.opacity = e.base * e.mul * w.k;
      }
    }

    // phone floats on the figure's side, facing the camera
    phone.position.set(0, 1.12 + Math.sin(tAll * 1.1) * .02, 0).addScaledVector(right, sideGap + .1).addScaledVector(v3.set(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)), .45).add(walk.at);
    phone.rotation.set(-.04 + py * .15, cam.yaw - .28 + Math.sin(tAll * .6) * .1 + px * .3, .03);
    phone.scale.setScalar(Math.max(.0001, phoneOn * (phoneMode ? 1 : 1.12)));
    phone.visible = phoneOn > .01;

    fig.updateMatrixWorld(true);

    // reps and elbow angle (same thresholds as the app: past 160 is down, under 50 is a rep)
    if (st.reps && !rest && !held) {
      for (const k of ['L', 'R']) {
        if (!(st.hot || '').includes(k)) continue;
        const a = elbowAngle(k);
        if (a > 160) repDown[k] = true;
        else if (a < 50 && repDown[k]) {
          repDown[k] = false; reps++;
          hud.reps.querySelector('b').textContent = reps;
          hud.reps.classList.remove('tick'); void hud.reps.offsetWidth; hud.reps.classList.add('tick');
        }
      }
    }
    hud.reps.classList.toggle('show', !!st.reps && !rest && !held && intro > .6);
    hud.angle.classList.toggle('show', !!st.angle && !rest && !held && intro > .6);
    const name = held ? play.label : st.name && !rest ? st.name(t) : '';
    hud.pose.classList.toggle('show', !phoneMode && (!st.reps || held) && !!name && intro > .6);
    if (name !== lastName) { hud.pose.querySelector('span').textContent = name; lastName = name; }

    { // what the clip on the phone is showing right now (marks: [second, text] in SECTIONS)
      const m = byId[current].marks, e = m && videos[current], on = !!(e && e.ok) && phoneOn > .8 && !rest && intro > .6;
      if (on) {
        const s = e.v.currentTime, txt = m.reduce((a, x) => s >= x[0] ? x[1] : a, '');
        if (txt !== lastClip) { hud.clip.querySelector('span').textContent = txt; lastClip = txt; }
        v3.copy(phone.position); v3.y -= phoneMode ? .66 : .72; v3.project(camera);
        const half = hud.clip.offsetWidth / 2, edge = phoneMode ? rectLeft + W : Math.min(rectLeft + W, panel.getBoundingClientRect().left);
        const x = Math.min(rectLeft + (v3.x * .5 + .5) * W, edge - half - 10), y = rectTop + (-v3.y * .5 + .5) * H;
        hud.clip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`;
      }
      hud.clip.classList.toggle('show', on);
    }

    if (st.angle) {
      const a = elbowAngle(st.angle);
      hud.angle.querySelector('b').textContent = Math.round(a) + '°';
      J['el' + st.angle].getWorldPosition(b3); place(hud.angle, b3, -84, -14);
    }
    b3.set(fig.position.x, 1.98, fig.position.z);
    if (st.reps && !held) place(hud.reps, b3, phoneMode ? (phoneOn > .5 ? -128 : 44) : 30, phoneMode ? (phoneOn > .5 ? -30 : 6) : -20);
    else place(hud.pose, b3, 0, phoneMode ? -4 : -30, true);
    place(hud.hint, v3.set(fig.position.x, -.02, fig.position.z), 0, 10, true);
    { // the E prompt over the thing in reach, or the E button on phones
      const u = useNear, show = !!u && intro > .6;
      const txt = !u ? useText : useCur === u && u.hold ? (u.stop || 'Stop') : Array.isArray(u.label) ? u.label[u.on ? 1 : 0] : u.label;
      if (txt !== useText) { useText = txt; useTip.querySelector('span').textContent = txt; useBtn.querySelector('.use-name').textContent = txt; useBtn.setAttribute('aria-label', txt); }
      useTip.classList.toggle('show', show && !phoneMode); useBtn.classList.toggle('show', show && phoneMode);
      if (show && !phoneMode) { const [wx, wz] = u.fallback ? [fig.position.x, fig.position.z] : toWorld(u.at[0], u.at[1]); place(useTip, v3.set(wx, u.fallback ? 2.15 : u.y + .3, wz), 0, -8, true); }
    }
    if (!phoneMode) place(walkHint, v3.set(fig.position.x, -.02, fig.position.z), 0, 28, true);

    // wrist trail
    const tk = rest || held ? null : (st.hot || '').includes('R') ? 'R' : (st.hot ? 'L' : null);
    trail.visible = !!tk && !reduceMotion;
    if (!tk) trailInit = false;
    if (tk) {
      J['wr' + tk].getWorldPosition(c3);
      if (!trailInit) { for (let i = 0; i < TRAIL; i++) trailPos.set([c3.x, c3.y, c3.z], i * 3); trailInit = true; }
      trailPos.copyWithin(3, 0, (TRAIL - 1) * 3); trailPos.set([c3.x, c3.y, c3.z], 0);
      const dark = isDark();
      for (let i = 0; i < TRAIL; i++) { const f = Math.pow(1 - i / TRAIL, 2); if (dark) trailCol.set([f, .16 * f, .18 * f], i * 3); else trailCol.set([1, 1 - .84 * f, 1 - .82 * f], i * 3); }
      trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }
  // Let the page paint first, and build the shaders off the main thread where the browser can.
  setTimeout(() => {
    if (worlds[stId]) worlds[stId].g.visible = true;
    (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve()).catch(() => {}).then(frame);
  }, 40);

  return { enter, theme, resize };
}
