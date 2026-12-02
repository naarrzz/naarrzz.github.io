// LifeOS HQ demo. The real app reads and writes my private Markdown notes.
// This copy has its look and main flows, with invented data that lives in memory until you reload.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.body.dataset.motion = calm ? "calm" : "full";

const SELVES = { coach: "Coach", creator: "Creator", corporate: "Corporate", builder: "Builder", chill: "Chill" };
const PAGES = [
  ["home", "Home", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"],
  ["today", "Today", "M4 5h16v15H4zM4 10h16M9 3v4M15 3v4"],
  ["needs", "Needs you", "M4 13l3-8h10l3 8v6H4zM4 13h5l1 2h4l1-2h5"],
  ["creator", "Creator", "M4 6h11v12H4zM15 10l5-3v10l-5-3"],
  ["metrics", "Metrics", "M4 20V10M10 20V4M16 20v-7M22 20H2"],
  ["projects", "Projects", "M3 7h7l2 2h9v10H3z"],
  ["agents", "Agents", "M12 3v3M5 8h14v11H5zM9 13h.01M15 13h.01M9 17h6"]
];
const TOOLS = [["capture", "Capture", "M12 5v14M5 12h14"], ["ask", "Ask", "M4 5h16v11H9l-5 4zM8 10h.01M12 10h.01M16 10h.01"]];
const STAGES = [["idea", "Idea"], ["script", "Scripted"], ["filmed", "Filmed"], ["edited", "Edited"], ["posted", "Posted"]];

const now = new Date();
const day = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmt = (d, o = { month: "short", day: "numeric" }) => d.toLocaleDateString("en-US", o);
const NOTE = `Daily/${iso(now)}.md`;

let uid = 0;
const item = (self, text, more) => ({ id: "i" + ++uid, self, text, done: false, ...more });
const fresh = () => ({
  todo: [
    item("coach", "Reply to Mara's check-in"),
    item("creator", "Film the 3 warm-up clips"),
    item("builder", "Fix the login bug in Plant Pal"),
    item("corporate", "Finish module 4 of the cloud course"),
    item("creator", "Write captions for Friday"),
    item("chill", "Book the dentist"),
    item("coach", "Update Theo's training split"),
    item("builder", "Write the README for Plant Pal")
  ],
  needs: [
    item("coach", "New lead: Lena finished the quiz", { kind: "Leads", note: "Wants a beginner plan. Waiting 1 day.", hot: true, act: "Replied" }),
    item("coach", "Theo's weekly check-in is in", { kind: "Check-ins", note: "Weight, steps and 3 photos", act: "Reviewed" }),
    item("corporate", "Course exam registration closes", { kind: "Deadlines", note: "In 3 days", hot: true, act: "Done" }),
    item("builder", "Renew the Plant Pal domain", { kind: "Deadlines", note: "In 6 days", act: "Done" })
  ],
  inbox: [item("", "Video idea: what I eat on a travel day"), item("", "Ask Sam about the hiking trip")],
  parked: [],
  posts: [
    item("creator", "5 cheap protein breakfasts", { stage: "idea" }),
    item("creator", "Why your squat feels off", { stage: "idea" }),
    item("creator", "Warm-up in 4 minutes", { stage: "script" }),
    item("creator", "Grocery run on a budget", { stage: "filmed" }),
    item("creator", "Rest day, explained", { stage: "edited" }),
    item("creator", "First week of a cut", { stage: "posted" })
  ],
  streak: [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0],
  projects: [
    item("builder", "Plant Pal", { status: "Building", note: "An app that reminds you to water plants", next: ["Fix the login bug", "Test on Android"] }),
    item("coach", "Spring group program", { status: "Planning", note: "8 weeks, 6 places", next: ["Draft week 1", "Set the price"] }),
    item("creator", "Budget meals series", { status: "Filming", note: "3 of 8 episodes filmed", next: ["Film episode 4"] }),
    item("corporate", "Cloud certificate", { status: "Studying", note: "Module 4 of 9", next: ["Finish module 4", "Take a practice exam"] }),
    item("chill", "Hiking trip", { status: "Waiting", note: "Waiting for Sam's dates", next: ["Choose a trail"] })
  ],
  agents: [
    { id: "brief", self: "chill", name: "Morning brief", when: "Weekdays, 6:30 AM", what: "Reads the calendar and mail, then writes the brief in today's note.", last: "Today, 6:30 AM" },
    { id: "plan", self: "creator", name: "Content planner", when: "Sundays, 4:00 PM", what: "Looks at what was posted and drafts ideas for next week.", last: "Sunday, 4:00 PM" },
    { id: "review", self: "builder", name: "Weekly review", when: "Sundays, 7:00 PM", what: "Sums up the week for each role and flags what got stuck.", last: "Sunday, 7:00 PM" }
  ],
  ran: {}, chat: []
});
let S = fresh();
const left = () => S.needs.length + S.inbox.length;
const col = k => `--c:var(--${k || "chill"})`;
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const tick = t => `<button class="tick" data-act="tick" data-id="${t.id}" aria-pressed="${t.done}" aria-label="Done: ${esc(t.text)}">${TICK}</button>`;
const head = (h, sub = "") => `<header class="head"><div><h1>${h}</h1>${sub}</div><div class="clock">${fmt(now, { weekday: "short", month: "short", day: "numeric" })}</div></header>`;
const hint = t => `<p class="hint">${t}</p>`;

// ---------- pages ----------
const P = {
  home() {
    const info = {
      coach: ["3 clients, 1 new lead", "Reply to Lena"], creator: [`${S.posts.filter(p => p.stage !== "posted").length} posts in the works`, "Film the warm-up clips"],
      corporate: ["Module 4 of 9", "Finish module 4"], builder: ["Plant Pal is close to a first release", "Fix the login bug"], chill: ["Two free evenings", "Book the dentist"]
    };
    const on = "creator";
    return head("5 Selves") + hint("<b>One card per role.</b> The big one is today's focus.")
      + `<div class="selves">${Object.entries(SELVES).map(([k, n]) => `<article class="card self${k === on ? " now" : ""}" style="${col(k)}"><div class="self-top"><h3>${n}</h3>${k === on ? '<span class="tag on">Today</span>' : ""}</div><p class="lbl">This week</p><p>${info[k][0]}</p><p class="lbl">Next move</p><p class="next">${info[k][1]}</p><button class="link" data-go="projects">Projects ›</button></article>`).join("")}</div>`
      + `<div class="grid three">
        <section class="card" style="${col("creator")}"><h2>Content this week</h2><ul class="mini">${S.posts.slice(-4).map(p => `<li class="${p.stage === "posted" ? "done" : ""}">${esc(p.text)}</li>`).join("")}</ul><button class="link card-foot" data-go="creator">Open pipeline ›</button></section>
        <section class="card"><h2>Needs you</h2><p class="big">${left()}<span>waiting</span></p><button class="link" data-go="needs">Clear them ›</button></section>
        <section class="card"><h2>Coming up</h2>${soon()}</section></div>`;
  },
  today() {
    const top = S.todo.slice(0, 3), rest = S.todo.slice(3), doneN = S.todo.filter(t => t.done).length;
    return head("Today", '<div class="theme"><span class="chip" style="--c:var(--creator)"><i class="dot"></i>Creator day</span><span class="chip" style="--c:var(--coach)"><i class="dot"></i>Coach in the evening</span></div>')
      + hint("<b>Try it:</b> tick a task, then open the note. The same line is ticked there.")
      + `<div class="grid"><section class="card hero" style="${col("creator")}"><h2>Top 3 <small>${doneN} of ${S.todo.length} done today</small></h2>
        <ul class="top">${top.map(t => `<li class="${t.done ? "done" : ""}">${tick(t)}<div><span class="n"></span><span class="t">${esc(t.text)}</span></div></li>`).join("")}</ul>
        <button class="btn card-foot" data-act="note">Open the note</button></section>
        <div class="side"><section class="card"><h2>Schedule</h2><ul class="list">
          <li><span class="when">9:00 AM</span><span>Deep work: Plant Pal</span></li><li><span class="when">1:00 PM</span><span>Film at the gym</span></li>
          <li><span class="when">6:30 PM</span><span>Call with Theo</span></li></ul></section>
        <section class="card"><h2>Next 7 days</h2>${soon()}</section></div></div>
      <div class="grid two"><section class="card"><h2>The rest of the list</h2><ol class="top10">${rest.map((t, i) => `<li class="${t.done ? "done" : ""}${t.sug ? " sug" : ""}"><span class="rk">${i + 4}</span><span class="t">${esc(t.text)}${t.sug ? ' <span class="tag sug">from agent</span>' : ""}</span>${tick(t)}</li>`).join("")}</ol></section>
        <section class="card"><h2>Morning brief <small>written by an agent, 6:30 AM</small></h2><ul class="mini"><li>One call today, at 6:30 PM.</li><li>Lena finished the coaching quiz last night.</li><li>Rest day, explained is edited and ready to post.</li><li>The exam registration closes in 3 days.</li></ul></section></div>
      <div class="count">${[[3, "Exam registration"], [6, "Domain renewal"], [12, "Program opens"], [24, "Hiking trip"]].map(c => `<div class="cd"><b>${c[0]} days</b><span>${c[1]}</span></div>`).join("")}</div>`;
  },
  needs() {
    const kinds = [...new Set(S.needs.map(n => n.kind))];
    return head("Needs you", `<p class="lead" style="margin:6px 0 0">${left() ? left() + " waiting for a decision." : "All clear."}</p>`)
      + hint("<b>Try it:</b> sort an inbox item and it joins Today's list. The + in the dock adds a new one.")
      + '<div class="needs">'
      + `<section class="card" style="${col("chill")}"><h2>Inbox <small>${S.inbox.length} to sort</small></h2>${S.inbox.length ? `<ul class="needlist">${S.inbox.map(n => `<li class="need"><i class="dot"></i><div class="need-t"><span>${esc(n.text)}</span><small>Captured, no role yet</small></div><div class="need-a"><button class="btn sm primary" data-act="sort" data-id="${n.id}">Sort</button></div></li>`).join("")}</ul>` : '<p class="empty">Nothing to sort.</p>'}</section>`
      + kinds.map(k => `<section class="card"><h2>${k}</h2><ul class="needlist">${S.needs.filter(n => n.kind === k).map(n => `<li class="need${n.hot ? " hot" : ""}" style="${col(n.self)}"><i class="dot"></i><div class="need-t"><span>${esc(n.text)}</span><small>${n.note}</small></div><div class="need-a"><button class="btn sm" data-act="snooze" data-id="${n.id}">Snooze</button><button class="btn sm primary" data-act="clear" data-id="${n.id}">${n.act}</button></div></li>`).join("")}</ul></section>`).join("")
      + "</div>" + (S.parked.length ? `<details class="card parked"><summary>Snoozed and done <small>${S.parked.length}</small></summary><ul class="needlist">${S.parked.map(n => `<li class="need parked-item"><i class="dot"></i><div class="need-t"><span>${esc(n.text)}</span><small>${n.why}</small></div><div class="need-a"><button class="btn sm" data-act="back" data-id="${n.id}">Bring back</button></div></li>`).join("")}</ul></details>` : "");
  },
  creator() {
    const n = S.streak.filter(Boolean).length;
    return head("Creator") + hint("<b>Try it:</b> move a post to the next stage. Posting one fills today in the streak.")
      + `<section class="card wide"><h2>Pipeline <small>from idea to posted</small></h2><div class="pipe">${STAGES.map(([k, name], i) => { const l = S.posts.filter(p => p.stage === k);
        return `<div class="pipe-col" data-stage="${k === "posted" || k === "edited" ? k : ""}"><h3>${name}<small>${l.length}</small></h3><ul>${l.map(p => `<li class="pipe-i"><span>${esc(p.text)}</span>${p.sug ? "<small>Drafted by an agent</small>" : ""}${STAGES[i + 1] ? `<button class="link" data-act="move" data-id="${p.id}" aria-label="Move ${esc(p.text)} to ${STAGES[i + 1][1]}">Move to ${STAGES[i + 1][1].toLowerCase()} ›</button>` : ""}</li>`).join("") || '<li class="pipe-none">Empty</li>'}</ul></div>`; }).join("")}</div></section>
      <div class="grid two"><section class="card" style="${col("creator")}"><h2>Posting, last 14 days <small>${n} posts</small></h2><div class="streak">${S.streak.map((v, i) => `<span class="sd${v ? " on" : ""}${i === 13 ? " today" : ""}">${day(i - 13).getDate()}</span>`).join("")}</div></section>
      <section class="card" style="${col("creator")}"><h2>Goal: 12 posts in 14 days</h2><div class="ring" style="--p:${Math.min(100, Math.round(n / 12 * 100))}"><b>${n}<span>of 12</span></b></div></section></div>`;
  },
  metrics() {
    const line = (v, c, unit) => { const lo = Math.min(...v), hi = Math.max(...v), pts = v.map((y, i) => [34 + i * (256 / (v.length - 1)), 78 - (y - lo) / (hi - lo) * 64]);
      return `<svg class="spark" style="${col(c)}" viewBox="0 0 300 104" role="img" aria-label="From ${v[0]} to ${v.at(-1)} ${unit}"><text x="0" y="18">${hi}</text><text x="0" y="82">${lo}</text><polyline points="${pts.map(p => p.map(n => n.toFixed(1)).join()).join(" ")}"/><circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1].toFixed(1)}" r="4"/><text x="34" y="100">${fmt(day(-63))}</text><text x="290" y="100" text-anchor="end">Today</text></svg>`; };
    const hrs = [["builder", 11.5], ["corporate", 9], ["creator", 7.5], ["coach", 5], ["chill", 4]];
    return head("Metrics") + hint("In the real app these come from a spreadsheet, Instagram, Facebook and my Time Log app. A source that can't be read shows <b>unknown</b>, never 0.")
      + `<div class="grid two" style="margin-top:0"><section class="card" style="${col("coach")}"><h2>Weight <small>10 weeks</small></h2><p class="big">71.4<span>kg, down 2.6</span></p>${line([74, 73.8, 73.9, 73.3, 73, 72.6, 72.7, 72.1, 71.8, 71.4], "coach", "kg")}</section>
      <section class="card" style="${col("creator")}"><h2>Video views <small>per week</small></h2><p class="big">4,180<span>this week</span></p>${line([1200, 1450, 1310, 1900, 2400, 2150, 2900, 3300, 3050, 4180], "creator", "views")}</section>
      <section class="card"><h2>Hours by role <small>this week</small></h2><ul class="list plain tl">${hrs.map(([k, h]) => `<li style="--w:${h / 11.5 * 100}%;--bc:var(--${k})"><span><i class="sw" style="background:var(--${k})"></i>${SELVES[k]}</span><span>${h} h</span><i class="bar"></i></li>`).join("")}</ul></section>
      <section class="card"><h2>Newsletter</h2><p class="big">unknown</p><p class="empty">The source did not answer. HQ says so instead of guessing.</p></section></div>`;
  },
  projects() {
    return head("Projects") + hint("Each card is one Markdown note. <b>Open a card's tasks</b> to send one to Today.")
      + `<div class="projs">${S.projects.map(p => `<article class="card proj" style="${col(p.self)}"><div class="self-top"><h3>${p.text}</h3><span class="tag on">${SELVES[p.self]}</span></div><p class="pstat">${p.status}: ${p.note}</p><p class="pmeta">projects/${p.text.toLowerCase().replace(/ /g, "-")}.md</p>${p.next.length ? `<details class="popen"${p.open ? " open" : ""} data-id="${p.id}"><summary>${p.next.length} open</summary><ul class="needlist">${p.next.map((n, i) => `<li class="need"><i class="dot"></i><div class="need-t"><span>${n}</span></div><button class="btn sm" data-act="send" data-id="${p.id}" data-n="${i}" aria-label="Send to Today: ${n}">Today</button></li>`).join("")}</ul></details>` : '<p class="pmeta">All tasks are on Today.</p>'}</article>`).join("")}</div>`;
  },
  agents() {
    return head("Agents") + hint("Scheduled AI agents write into the notes while I'm away, and HQ shows what they did. <b>Try a run</b> plays a sample result. No AI is called in this demo.")
      + `<div class="projs agents">${S.agents.map(a => { const r = S.ran[a.id]; return `<article class="card proj agent" style="${col(a.self)}"><div class="self-top"><h3>${a.name}</h3><span class="tag on">${r === "run" ? "running…" : "ok"}</span></div><p class="pstat">${a.what}</p><p class="pmeta">${a.when} · last run: ${r === "done" ? "just now" : a.last}</p>${r === "done" ? `<ul class="needlist"><li class="need"><i class="dot"></i><div class="need-t"><span>${RUN[a.id].said}</span></div><div class="need-a"><button class="btn sm" data-go="${RUN[a.id].go}">See it</button></div></li></ul>` : `<p class="card-foot"><button class="btn sm primary" data-act="run" data-id="${a.id}"${r ? " disabled" : ""}>Try a run</button></p>`}</article>`; }).join("")}</div>`;
  }
};
const soon = () => `<ul class="list">${[[1, "Coaching call with Mara"], [3, "Exam registration closes"], [5, "Film day at the gym"]].map(([n, t]) => `<li><span class="when">${fmt(day(n), { weekday: "short" })} ${day(n).getDate()}</span><span>${t}</span></li>`).join("")}</ul>`;

const RUN = {
  brief: { said: "Added a task to Today: prepare for tonight's call.", go: "today", fn: () => S.todo.push(item("coach", "Prepare notes for the call with Theo", { sug: true })) },
  plan: { said: "Drafted 2 ideas from what did well last week.", go: "creator", fn: () => S.posts.push(item("creator", "Grocery run, part 2", { stage: "idea", sug: true }), item("creator", "3 warm-up mistakes", { stage: "idea", sug: true })) },
  review: { said: "Flagged one stuck item: the hiking trip.", go: "needs", fn: () => S.needs.push(item("chill", "Hiking trip has not moved in 2 weeks", { kind: "From the weekly review", note: "Choose a trail or drop it", act: "Done" })) }
};

// ---------- drawing ----------
const page = () => { const h = location.hash.slice(1); return P[h] ? h : "today"; };
let shown = "";
function draw() {
  const p = page(), moved = p !== shown, act = document.activeElement, pipe = $(".pipe")?.scrollLeft, parked = $(".parked")?.open;
  const key = !moved && $("#app").contains(act) && act.dataset.act && [act.dataset.act, act.dataset.id];
  document.body.dataset.page = p; shown = p;
  $("#app").innerHTML = P[p]();
  if (!moved) { if (pipe) $(".pipe").scrollLeft = pipe; if (parked && $(".parked")) $(".parked").open = true; if (key) ($(`#app [data-act="${key[0]}"][data-id="${key[1]}"]`) || $("#app")).focus({ preventScroll: true }); }
  else scrollTo(0, 0);
  document.querySelectorAll(".di[data-go]").forEach(b => { const on = b.dataset.go === p; b.classList.toggle("on", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); });
  document.title = `${PAGES.find(x => x[0] === p)[1]} · LifeOS HQ demo`;
}

let toastT, undo;
function toast(text, back) {
  const t = $("#toast"); undo = back;
  t.innerHTML = `<span>${esc(text)}</span>${back ? '<button class="toast-btn" data-act="undo">Undo</button>' : ""}`;
  t.className = back ? "on act" : "on";
  clearTimeout(toastT); toastT = setTimeout(() => { t.className = ""; }, back ? 5000 : 2600);
}
// run a change, redraw, and offer to undo it
function change(text, fn) { const old = structuredClone(S); fn(); draw(); toast(text, () => { S = old; for (const k in S.ran) if (S.ran[k] === "run") delete S.ran[k]; draw(); }); }

const sheet = $("#sheet");
const open = html => { sheet.innerHTML = `<div class="sheet-in">${html}</div>`; if (!sheet.open) sheet.showModal(); };
const closeBtn = '<button class="btn" data-act="close">Close</button>';

const ASK = [
  ["What should I do first?", () => { const t = S.todo.find(t => !t.done); return t ? `"${t.text}". It is the first open task on today's list.` : "Nothing. Everything on today's list is done."; }],
  ["What is stuck?", () => "The hiking trip. It has been waiting for Sam's dates for two weeks. Plant Pal also has an open login bug."],
  ["Add a task: order a tripod", () => { if (!S.todo.some(t => t.text === "Order a tripod")) { S.todo.push(item("creator", "Order a tripod")); draw(); } return `Done. "Order a tripod" is on today's list, under Creator.`; }]
];
function ask() {
  const used = S.chat.filter(m => m[0] === "me").map(m => m[1]);
  open(`<h2>Ask your notes</h2><p class="note">In the real app Claude searches my notes and answers. This demo has no AI, so these answers were written ahead of time.</p>
    <div class="askout" aria-live="polite">${S.chat.map(m => `<div class="amsg ${m[0]}">${esc(m[1])}</div>`).join("")}</div>
    <div class="asks">${ASK.map((q, i) => used.includes(q[0]) ? "" : `<button class="btn" data-act="q" data-n="${i}">${q[0]}</button>`).join("")}</div><div class="row">${closeBtn}</div>`);
}

const take = (list, id) => list.splice(list.findIndex(x => x.id === id), 1)[0];
const A = {
  tick(b) { const t = S.todo.find(x => x.id === b.dataset.id); change(t.done ? "Opened again in the note" : "Ticked in " + NOTE, () => { t.done = !t.done; S.last = t.id; }); },
  note() { open(`<h2>${NOTE}</h2><p class="note">The notes are the database. HQ changes one line and leaves the rest alone.</p><pre class="file" tabindex="0"># ${fmt(now, { weekday: "long", month: "long", day: "numeric" })}

## Today
${S.todo.map(t => { const l = `- [${t.done ? "x" : " "}] ${esc(t.text)} #${t.self}`; return t.id === S.last ? `<span class="hit">${l}</span>` : l + "\n"; }).join("")}
## Schedule
- 9:00 AM Deep work: Plant Pal
- 1:00 PM Film at the gym
- 6:30 PM Call with Theo</pre><div class="row">${closeBtn}</div>`); },
  clear(b) { change("Done", () => S.parked.unshift({ ...take(S.needs, b.dataset.id), why: "Done" })); },
  snooze(b) { change("Snoozed until tomorrow", () => S.parked.unshift({ ...take(S.needs, b.dataset.id), why: "Snoozed until tomorrow" })); },
  back(b) { change("Back on the list", () => S.needs.push(take(S.parked, b.dataset.id))); },
  sort(b) { const n = S.inbox.find(x => x.id === b.dataset.id); open(`<h2>Which role is this for?</h2><p class="sort-what">${esc(n.text)}</p><div class="sortgrid">${Object.entries(SELVES).map(([k, v]) => `<button class="btn" style="${col(k)}" data-act="sorted" data-id="${n.id}" data-self="${k}"><i class="dot"></i>${v}</button>`).join("")}</div><div class="row">${closeBtn}</div>`); },
  sorted(b) { sheet.close(); change(`On Today's list, under ${SELVES[b.dataset.self]}`, () => S.todo.push({ ...take(S.inbox, b.dataset.id), self: b.dataset.self })); },
  move(b) { const p = S.posts.find(x => x.id === b.dataset.id), i = STAGES.findIndex(s => s[0] === p.stage) + 1; change(`Moved to ${STAGES[i][1]}`, () => { p.stage = STAGES[i][0]; if (p.stage === "posted") S.streak[13] = 1; }); },
  send(b) { const p = S.projects.find(x => x.id === b.dataset.id); change("Sent to Today", () => { p.open = true; S.todo.push(item(p.self, `${p.next.splice(+b.dataset.n, 1)[0]} (${p.text})`)); }); },
  run(b) { const id = b.dataset.id, s = S; s.ran[id] = "run"; draw(); setTimeout(() => { if (S.ran[id] !== "run") return; S.ran[id] = "done"; RUN[id].fn(); draw(); }, calm ? 0 : 1400); },
  capture() { open(`<h2>Capture</h2><p class="note">Get it out of your head now and sort it later.</p><textarea id="cap" rows="3" maxlength="140" aria-label="What's on your mind?" placeholder="What's on your mind?"></textarea><div class="row">${closeBtn}<button class="btn primary" data-act="save">Add to inbox</button></div>`); $("#cap").focus(); },
  save() { const v = $("#cap").value.trim(); if (!v) return $("#cap").focus(); sheet.close(); change("In the inbox, under Needs you", () => S.inbox.unshift(item("", v))); },
  ask, q(b) { const q = ASK[+b.dataset.n]; S.chat.push(["me", q[0]], ["ai", q[1]()]); ask(); $(".askout").scrollTop = 1e5; },
  undo() { const u = undo; $("#toast").className = ""; u?.(); },
  close() { sheet.close(); },
  reset() { S = fresh(); draw(); toast("Back to the start"); }
};

const btn = (attr, id, name, d, key) => `<button class="di" data-${attr}="${id}" aria-label="${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span class="tip" aria-hidden="true">${name} · ${key}</span></button>`;
$("#dock").innerHTML = PAGES.map((p, i) => btn("go", ...p, i + 1)).join("") + '<span class="sep"></span>' + TOOLS.map(t => btn("act", ...t, t[1][0])).join("");

document.addEventListener("click", e => {
  if (e.target === sheet) return sheet.close();
  const b = e.target.closest("[data-go],[data-act]"); if (!b) return;
  if (b.dataset.go) location.hash = b.dataset.go; else A[b.dataset.act](b);
});
document.addEventListener("toggle", e => { const p = S.projects.find(x => x.id === e.target.dataset?.id); if (p) p.open = e.target.open; }, true);
document.addEventListener("keydown", e => {
  if (e.target.id === "cap" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); return A.save(); }
  if (sheet.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (PAGES[e.key - 1]) location.hash = PAGES[e.key - 1][0];
  else if (e.key === "c" || e.key === "a") { e.preventDefault(); A[e.key === "c" ? "capture" : "ask"](); }
});
addEventListener("hashchange", draw);

// the dock wave and the light on the cards follow a mouse
if (!calm) {
  const dock = $("#dock"), dis = [...dock.querySelectorAll(".di")];
  dock.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; dis.forEach(b => { const r = b.getBoundingClientRect(), t = Math.max(0, 1 - Math.abs(e.clientX - r.left - r.width / 2) / 150); b.style.setProperty("--mag", (t * t).toFixed(3)); }); });
  dock.addEventListener("pointerleave", () => dis.forEach(b => b.style.setProperty("--mag", 0)));
  let lit;
  $("#app").addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const c = e.target.closest(".card"); if (lit && lit !== c) lit.style.setProperty("--go", 0); lit = c; if (!c) return;
    const r = c.getBoundingClientRect(); c.style.setProperty("--gx", (e.clientX - r.left) / r.width * 100 + "%"); c.style.setProperty("--gy", (e.clientY - r.top) / r.height * 100 + "%"); c.style.setProperty("--go", 1);
  });
}
draw();
