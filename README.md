# naarrzz.github.io

My portfolio: a 3D "pose lab" where a jointed figure changes pose for each project, with glass panels for the case studies.

<p>
  <a href="https://narzangelo.com/"><img src="https://img.shields.io/badge/Open%20portfolio-111111?style=for-the-badge&logo=githubpages&logoColor=white" alt="Open the portfolio"></a>
</p>

I turn manual work into apps, automations and AI agents. I decide what gets built, test it on real devices, and ship it.

## What's inside

- **Pose lab:** a figure drawn the way [Flex and Count](https://github.com/naarrzz/pose-estimation-bicep-curl-counter) draws a body (bones and joints). It runs through bodybuilding poses, and each section puts it in its own 3D world: a server room, a gym, a posing stage, a warehouse. Drag to rotate.
- **Projects:** Flex and Count, Time Log, Pera (a money tracker), a coaching sales page, a supplement ops agent (Apps Script, BigQuery, Gemini agents, MCP), LifeOS HQ (a personal dashboard with AI agents) and TANOD (an IoT camera security gateway), each with the problem, what I built, the tech, how I worked with AI, and the result.
- **3D phone:** screen recordings of each app play on a phone that floats next to the figure.
- **Ask:** a terminal-style visitor check that runs when you open it and shows what any website can see about you, a short security lesson, and questions with answers written ahead of time (no AI behind it). The IP lookup uses [geojs.io](https://www.geojs.io/); the site stores nothing.
- **Phone layout:** Home with project cards, project pages that show the problem and result first, a project menu, and a four-tab dock. Keep scrolling past the end of a project and the next one opens.
- **LifeOS HQ demo:** [`hq-demo/`](https://narzangelo.com/hq-demo/) is a small standalone copy of my private dashboard. It has the same look and main actions, with made-up data kept in memory.
- **Quick view:** one plain page with everything, for when you only have a minute. It is also the fallback when WebGL isn't available.
- Light and dark, and it respects Reduce Motion.

## How it's built

Plain HTML, CSS and JavaScript with [three.js](https://threejs.org) (vendored in `vendor/`). No framework and no build step; GitHub Pages serves the repo as it is.

- `index.html` holds all the copy, so the page reads fine without JavaScript.
- `app.js` builds the rig, the poses, the camera and the HUD. The rep counter uses the same thresholds as Flex and Count: past 160° is down, under 50° is a rep.
- `style.css` is the glass look: blur, tint, a lit rim and a light that follows the pointer.
- `media/` has the screen recordings (demo data only).

Run it locally:

```
python3 -m http.server 5190
```

## Other projects on this account

These live in their own repos and keep their own links: [/time-log](https://naarrzz.github.io/time-log/), [/coaching](https://naarrzz.github.io/coaching/), [/pose-estimation-bicep-curl-counter](https://naarrzz.github.io/pose-estimation-bicep-curl-counter/).
