/* Scenes: illustrated backgrounds (SVG + CSS) and a light canvas layer for rain, stars and motes. */
(function () {
  'use strict';

  // small seeded random so landscapes look the same on every visit
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function pines(seed, w, h, base, minH, maxH, color) {
    const r = rng(seed); let d = `M0 ${h} L0 ${base}`; let x = 0;
    while (x < w) {
      const step = 14 + r() * 26, top = base - (minH + r() * (maxH - minH));
      d += ` L${(x + step * 0.5).toFixed(1)} ${top.toFixed(1)} L${(x + step).toFixed(1)} ${(base - r() * 6).toFixed(1)}`;
      x += step;
    }
    return `<path d="${d} L${w} ${h} Z" fill="${color}"/>`;
  }
  function hills(seed, w, h, base, amp, color) {
    const r = rng(seed); let d = `M0 ${h} L0 ${base}`;
    for (let x = 0; x <= w; x += 120) d += ` Q${x + 60} ${(base - amp * (0.4 + r())).toFixed(1)} ${x + 120} ${(base - amp * r() * 0.6).toFixed(1)}`;
    return `<path d="${d} L${w} ${h} Z" fill="${color}"/>`;
  }
  // periodic wave across 2880 units, two identical halves so it can loop
  function wave(h, amp, periods, color) {
    let d = `M0 ${h}`; const W = 2880, n = 240;
    for (let i = 0; i <= n; i++) { const x = (W * i) / n; d += ` L${x.toFixed(1)} ${(amp + amp * Math.sin((x / 1440) * Math.PI * 2 * periods)).toFixed(1)}`; }
    return `<svg viewBox="0 0 2880 ${h}" preserveAspectRatio="none" class="wave-svg"><path d="${d} L${W} ${h} Z" fill="${color}"/></svg>`;
  }
  function mountains(seed, w, h, base, amp, color) {
    const r = rng(seed); let d = `M0 ${h} L0 ${base}`; let x = 0;
    while (x < w) { const s = 80 + r() * 160; d += ` L${x + s / 2} ${base - amp * (0.3 + r() * 0.7)} L${x + s} ${base - amp * r() * 0.25}`; x += s; }
    return `<path d="${d} L${w} ${h} Z" fill="${color}"/>`;
  }

  const bokeh = () => {
    const r = rng(7); const cols = ['#F2B880', '#F7D49B', '#E8896A', '#F6C27A', '#9CC3E6'];
    let s = '';
    for (let i = 0; i < 26; i++) {
      const size = 20 + r() * 70;
      s += `<span style="left:${(r() * 100).toFixed(1)}%;top:${(52 + r() * 40).toFixed(1)}%;width:${size}px;height:${size}px;background:${cols[i % cols.length]};animation-delay:${(-r() * 9).toFixed(1)}s"></span>`;
    }
    return `<div class="bokeh" style="position:absolute;inset:0">${s}</div>`;
  };

  const SCENES = {
    rain: {
      label: 'Rainy window', swatch: 'linear-gradient(160deg,#2E3D4D,#4A5B6B 60%,#F2B880)',
      sounds: { rain: 0.7, brown: 0.15 }, sky: '#26333F',
      art: () => bokeh() +
        `<svg viewBox="0 0 1440 200" preserveAspectRatio="none" style="bottom:0;height:24vh;opacity:.55">${mountains(3, 1440, 200, 150, 60, '#18222C')}</svg>`,
      fx: 'rain'
    },
    forest: {
      label: 'Forest at dawn', swatch: 'linear-gradient(160deg,#EAF0DF,#A8C09B 55%,#3F6B4A)',
      sounds: { forest: 0.7, wind: 0.12 }, sky: '#DDE7D2',
      art: () =>
        `<div class="mist" style="top:48%"></div>` +
        `<svg viewBox="0 0 1440 400" preserveAspectRatio="none" style="bottom:0;height:40vh">${hills(11, 1440, 400, 160, 90, '#BBCFB0')}${pines(5, 1440, 400, 230, 40, 110, '#8FAF86')}<rect y="225" width="1440" height="175" fill="#8FAF86"/></svg>` +
        `<div class="mist" style="top:66%;animation-duration:80s;opacity:.7"></div>` +
        `<svg viewBox="0 0 1440 300" preserveAspectRatio="none" style="bottom:0;height:25vh">${pines(9, 1440, 300, 200, 70, 190, '#5E8462')}<rect y="195" width="1440" height="105" fill="#5E8462"/></svg>` +
        `<svg viewBox="0 0 1440 200" preserveAspectRatio="none" style="bottom:0;height:12vh">${pines(21, 1440, 200, 170, 60, 160, '#36543E')}<rect y="165" width="1440" height="35" fill="#36543E"/></svg>`,
      fx: 'motes'
    },
    ocean: {
      label: 'Sunset sea', swatch: 'linear-gradient(160deg,#F8D9B6,#D58E8B 55%,#3D5A73)',
      sounds: { waves: 0.65, wind: 0.08 }, sky: '#F3C4A4',
      art: () =>
        `<div class="sun" style="left:50%;top:40%;width:34vmin;height:34vmin;margin:-17vmin 0 0 -17vmin"></div>` +
        `<div style="position:absolute;left:0;right:0;top:52%;bottom:0;background:linear-gradient(180deg,#A47A93,#6B5A7E 40%,#3D4F6E)"></div>` +
        `<div class="wave" style="top:51%;height:4vh;animation-duration:90s;opacity:.9">${wave(40, 6, 3, '#B6879A')}</div>` +
        `<div class="wave" style="top:60%;height:6vh;animation-duration:60s">${wave(60, 10, 2, '#7E6688')}</div>` +
        `<div class="wave" style="top:72%;height:8vh;animation-duration:42s">${wave(80, 14, 2, '#5A587A')}</div>` +
        `<div class="wave" style="top:84%;bottom:0;animation-duration:30s">${wave(160, 18, 1, '#3A4767')}</div>` +
        [[30, 66, 7], [62, 70, 5], [40, 77, 9], [70, 81, 6], [22, 86, 8]].map(([l, t, w], i) => `<span class="shine" style="left:${l}%;top:${t}%;width:${w}vw;animation-delay:${-i * 0.8}s"></span>`).join(''),
      fx: 'sparkle'
    },
    night: {
      label: 'Starry night', swatch: 'linear-gradient(160deg,#080D1C,#262E55 60%,#F3D58C)',
      sounds: { brown: 0.35, wind: 0.18 }, sky: '#10162B',
      art: () =>
        `<div class="moon" style="right:14%;top:13%;width:11vmin;height:11vmin"></div>` +
        `<svg viewBox="0 0 1440 300" preserveAspectRatio="none" style="bottom:0;height:30vh">${mountains(13, 1440, 300, 190, 150, '#1B2241')}${mountains(29, 1440, 300, 250, 90, '#0D1226')}</svg>`,
      fx: 'stars'
    },
    paper: {
      label: 'Quiet paper', swatch: 'linear-gradient(160deg,#FBF7F0,#E9E1D4 60%,#B5583A)',
      sounds: {}, sky: '#F6F1E9',
      art: () =>
        `<div class="ink-blob" style="left:8%;top:14%;width:34vmin;height:34vmin;background:#E9B99B"></div>` +
        `<div class="ink-blob" style="right:6%;bottom:12%;width:42vmin;height:42vmin;background:#B9CDBE;animation-delay:-12s"></div>` +
        `<div class="ink-blob" style="left:45%;bottom:-10%;width:30vmin;height:30vmin;background:#EBD9A5;animation-delay:-20s"></div>`,
      fx: 'dust'
    }
  };

  /* ---------- Canvas effects ---------- */
  const cv = document.getElementById('fx');
  const ctx = cv.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, items = [], kind = '', raf = 0, last = 0, shoot = null;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }
  function seed() {
    const area = W * H / 1e6; items = [];
    const R = Math.random;
    if (kind === 'rain') for (let i = 0; i < 160 * area + 60; i++) items.push({ x: R() * W, y: R() * H, l: 10 + R() * 18, v: 6 + R() * 7, a: 0.12 + R() * 0.25 });
    if (kind === 'rain') for (let i = 0; i < 40 * area + 10; i++) items.push({ drop: 1, x: R() * W, y: R() * H, r: 1 + R() * 2.4, v: R() < 0.25 ? 0.15 + R() * 0.6 : 0, a: 0.25 + R() * 0.3 });
    if (kind === 'motes') for (let i = 0; i < 40 * area + 20; i++) items.push({ x: R() * W, y: R() * H, r: 0.8 + R() * 2.2, v: 0.08 + R() * 0.25, p: R() * 6.28, a: 0.3 + R() * 0.5 });
    if (kind === 'stars') for (let i = 0; i < 230 * area + 60; i++) items.push({ x: R() * W, y: R() * H * 0.78, r: R() < 0.92 ? 0.4 + R() * 0.9 : 1.3 + R() * 0.7, p: R() * 6.28, s: 0.4 + R() * 1.6 });
    if (kind === 'sparkle') for (let i = 0; i < 60 * area + 20; i++) items.push({ x: R() * W, y: H * (0.53 + R() * 0.45), r: 0.6 + R() * 1.4, p: R() * 6.28, s: 0.8 + R() * 2 });
    if (kind === 'dust') for (let i = 0; i < 26 * area + 10; i++) items.push({ x: R() * W, y: R() * H, r: 0.6 + R() * 1.2, v: 0.03 + R() * 0.08, p: R() * 6.28 });
  }
  function frame(t) {
    const dt = Math.min(50, t - (last || t)) / 16.7; last = t;
    ctx.clearRect(0, 0, W, H);
    const time = t / 1000;
    if (kind === 'rain') {
      ctx.lineCap = 'round';
      for (const p of items) {
        if (p.drop) {
          p.y += p.v * dt; if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
          ctx.beginPath(); ctx.fillStyle = `rgba(220,232,242,${p.a})`; ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
          ctx.beginPath(); ctx.fillStyle = `rgba(255,255,255,${p.a * 0.9})`; ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.35, 0, 6.28); ctx.fill();
          if (p.v > 0) { ctx.strokeStyle = `rgba(220,232,242,${p.a * 0.35})`; ctx.lineWidth = p.r * 0.8; ctx.beginPath(); ctx.moveTo(p.x, p.y - 4); ctx.lineTo(p.x, p.y - 4 - p.v * 40); ctx.stroke(); }
          continue;
        }
        p.y += p.v * dt; p.x -= p.v * 0.18 * dt;
        if (p.y > H) { p.y = -p.l; p.x = Math.random() * (W + 100); }
        ctx.strokeStyle = `rgba(200,215,228,${p.a})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.l * 0.18, p.y - p.l); ctx.stroke();
      }
    } else if (kind === 'motes') {
      for (const p of items) {
        p.y -= p.v * dt; p.x += Math.sin(time * 0.5 + p.p) * 0.25 * dt;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        const a = p.a * (0.6 + 0.4 * Math.sin(time * 1.3 + p.p));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(255,250,215,${a})`); g.addColorStop(1, 'rgba(255,250,215,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.28); ctx.fill();
      }
    } else if (kind === 'stars') {
      for (const p of items) {
        const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * p.s + p.p));
        ctx.fillStyle = `rgba(255,250,235,${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
      }
      if (!shoot && Math.random() < 0.0016 * dt) shoot = { x: Math.random() * W * 0.7 + W * 0.15, y: Math.random() * H * 0.3, life: 0 };
      if (shoot) {
        shoot.life += dt; const k = shoot.life / 45, x = shoot.x + k * 260, y = shoot.y + k * 110;
        const g = ctx.createLinearGradient(x - 90, y - 38, x, y);
        g.addColorStop(0, 'rgba(255,245,220,0)'); g.addColorStop(1, `rgba(255,245,220,${0.9 * (1 - k)})`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 90, y - 38); ctx.lineTo(x, y); ctx.stroke();
        if (k >= 1) shoot = null;
      }
    } else if (kind === 'sparkle') {
      for (const p of items) {
        const a = Math.max(0, Math.sin(time * p.s + p.p)) ** 3;
        ctx.fillStyle = `rgba(255,236,205,${a * 0.85})`; ctx.fillRect(p.x - p.r * 2, p.y - 0.5, p.r * 4, 1);
      }
    } else if (kind === 'dust') {
      for (const p of items) {
        p.y -= p.v * dt; p.x += Math.sin(time * 0.3 + p.p) * 0.12 * dt; if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
        ctx.fillStyle = 'rgba(120,95,70,.22)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
      }
    }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  function startFx(k) {
    kind = k; cancelAnimationFrame(raf); last = 0; shoot = null; seed();
    raf = requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf); else if (!reduced) { last = 0; raf = requestAnimationFrame(frame); }
  });

  /* ---------- Build art layers once ---------- */
  const art = document.getElementById('art');
  art.innerHTML = Object.entries(SCENES).map(([k, s]) => `<div data-art="${k}">${s.art()}</div>`).join('');

  window.Scenes = {
    list: SCENES,
    apply(name) {
      const s = SCENES[name] || SCENES.rain;
      document.body.dataset.scene = name;
      document.querySelectorAll('[data-art]').forEach((el) => el.classList.toggle('on', el.dataset.art === name));
      const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = s.sky;
      startFx(s.fx);
    }
  };
  size();
})();
