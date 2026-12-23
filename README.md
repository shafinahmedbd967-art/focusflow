# focusflow
FocusFlow – A minimal productivity web app with Pomodoro timer, ambient sounds, focus analytics and galaxy particle UI.
<div align="center">

<img src="favicon.svg" width="64" alt="FocusFlow logo" />

# FocusFlow

**A calm place to focus.** A Pomodoro timer, guided breathing and an ambient sound mixer, set inside slowly moving scenes, with a small garden that grows one plant for every session you finish.

[![Live demo](https://img.shields.io/badge/Live_demo-Open_FocusFlow-3F6B4A?style=for-the-badge)](https://shafinahmedbd967-art.github.io/focusflow/)

![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Web Audio](https://img.shields.io/badge/Web_Audio_API-555?logo=audiomack&logoColor=white)
![No dependencies](https://img.shields.io/badge/dependencies-none-2E7A70)

</div>

<p align="center">
  <img src="docs/screenshots/rain.webp" alt="FocusFlow running in the Rainy window scene" width="100%" />
</p>

## Why

Most focus apps feel like dashboards. FocusFlow tries to feel like a window: something quiet to look at, a sound you like, and a timer that stays out of the way. It is built for long study sessions, so nothing flashes, nothing nags, and the interface fades away while the timer runs.

## Features

### Five scenes

Each scene is a hand-built illustration with gentle motion and its own matching sound mix. Press `1` to `5` to switch.

| Scene | What moves | Default sound |
|---|---|---|
| **Rainy window** | Rain on the glass, drops sliding down, warm city lights | Rain + deep noise |
| **Forest at dawn** | Drifting mist, floating light motes | Forest + soft wind |
| **Sunset sea** | Rolling waves, light glinting on the water | Waves + soft wind |
| **Starry night** | Twinkling stars, the odd shooting star | Deep noise + soft wind |
| **Quiet paper** | Soft ink clouds, almost still | Silence |

<table>
  <tr>
    <td><img src="docs/screenshots/forest.webp" alt="Forest at dawn scene" /></td>
    <td><img src="docs/screenshots/ocean.webp" alt="Sunset sea scene" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/paper.webp" alt="Quiet paper scene" /></td>
    <td><img src="docs/screenshots/breathe.webp" alt="Breathing mode in the Starry night scene" /></td>
  </tr>
</table>

### Four modes

- **Focus**: a Pomodoro session (25 minutes by default). Write what you are working on and it appears inside the dial.
- **Short break** and **Long break**: start on their own after each session; a long break comes after every 4 sessions. Dots under the time show where you are in the cycle.
- **Breathe**: a glowing orb guides your breathing. Choose *Box 4·4·4·4*, *4·7·8* or *Gentle 4·6*.

### A sound mixer

Six sounds you can layer, each with its own volume:

| Sound | Source |
|---|---|
| Rain, Forest | Recorded loops, trimmed and crossfaded so the loop point is not audible |
| Waves, Soft wind, Fireplace, Deep noise | Generated live in the browser with the Web Audio API (filtered pink and brown noise, slow modulation, random crackles), so they never repeat |

A soft bell chime marks the end of every session; its volume is adjustable.

### Your garden

Every finished focus session plants a flower in today's garden at the bottom of the screen. The **Garden** panel shows minutes and sessions today, your day streak, total hours, a 14-day chart and milestones from *First sprout* to *Botanical garden*.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/garden.webp" alt="Garden panel with statistics" /></td>
    <td width="50%"><img src="docs/screenshots/sounds.webp" alt="Sound mixer panel" /></td>
  </tr>
</table>

### Made to stay calm

- **Zen mode** (`F`): full screen, only the timer.
- While the timer runs, everything except the dial fades after a few seconds without mouse movement.
- The browser tab shows the time left, so you can check it from another tab.
- The timer keeps correct time even if the tab is in the background.
- Works on phones; respects *reduce motion* settings.
- Everything is saved in your browser (`localStorage`). No account, no tracking, no server.

<p align="center">
  <img src="docs/screenshots/mobile-night.webp" alt="FocusFlow on a phone, night scene" width="240" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-ocean.webp" alt="FocusFlow on a phone, sunset scene" width="240" />
</p>

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Start / pause |
| `R` | Reset |
| `N` | Skip to the next session |
| `F` | Zen mode |
| `M` | Open the sound mixer |
| `1` – `5` | Change scene |
| `Esc` | Close a panel or leave Zen mode |

## Run it

**Online:** https://shafinahmedbd967-art.github.io/focusflow/

**Locally:** it is a static site with no build step and no dependencies.

```bash
git clone https://github.com/shafinahmedbd967-art/focusflow.git
cd focusflow
python -m http.server 8000      # then open http://localhost:8000
```

or open the folder in VS Code and use the **Live Server** extension. Serve it rather than double-clicking `index.html`, because browsers block audio processing on `file://` pages.

## Project structure

```
focusflow/
├── index.html            # the whole app
├── css/style.css         # scenes, layout, panels, animations
├── js/
│   ├── scenes.js         # illustrated scenes (SVG) + canvas effects (rain, stars, motes)
│   ├── sound.js          # sound mixer: recorded loops + Web Audio generators, chime
│   └── app.js            # timer, breathing, garden, statistics, settings, shortcuts
├── assets/sounds/        # rain.mp3, forest.mp3 (3–4 minute seamless loops)
├── fonts/                # Instrument Serif + Nunito (SIL Open Font License)
├── docs/screenshots/
└── dashboard.html        # redirect for the old URL
```

## How it works

- **Timer:** stores the moment a session should end and compares it with the clock, instead of counting ticks, so it stays accurate in background tabs.
- **Scenes:** landscapes are SVG paths generated from a seeded random function (pines, hills, mountains, waves), so they look the same on every visit. Rain, stars and motes are drawn on one `<canvas>` that pauses when the tab is hidden.
- **Sound:** pink and brown noise buffers are generated once; low-pass and band-pass filters shaped by slow oscillators turn them into waves and wind. The fireplace adds short random bursts of filtered white noise.

## Ideas for later

- Custom scene colours
- A to-do list that sits next to the timer
- Export of focus history as CSV

## Author

**Shafin Ahmed** · CSE, Daffodil International University
[Portfolio](https://shafinahmedbd967-art.github.io) · [GitHub](https://github.com/shafinahmedbd967-art) · [LinkedIn](https://www.linkedin.com/in/shafin-ahmed-cse2305184/)
