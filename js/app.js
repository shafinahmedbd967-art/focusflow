/* FocusFlow: timer, breathing, garden, panels and settings. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const body = document.body;
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (s) => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  /* ---------- Saved state ---------- */
  const KEY = 'focusflow:v2';
  const DEFAULTS = {
    settings: { focus: 25, short: 5, long: 15, every: 4, breathMin: 3, autoBreak: true, autoFocus: false, chime: 0.6, scene: 'rain', match: true, master: 0.8, pattern: 'box' },
    vols: null, days: {}, round: 0, intent: ''
  };
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S) {
    S = JSON.parse(JSON.stringify(DEFAULTS));
    try { // bring over history from the first version of FocusFlow
      const old = JSON.parse(localStorage.getItem('focusHeatmap') || '{}');
      Object.entries(old).forEach(([d, n]) => { S.days[d] = { min: n * 25, sessions: n, plants: Array.from({ length: n }, (_, i) => i % 5) }; });
    } catch (e) {}
  }
  S.settings = Object.assign({}, DEFAULTS.settings, S.settings);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const today = () => (S.days[dayKey()] = S.days[dayKey()] || { min: 0, sessions: 0, plants: [] });

  /* ---------- Toast ---------- */
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }

  /* ---------- Plants for the garden ---------- */
  const PLANT_COLORS = ['#E58F65', '#E7B94F', '#C77DA8', '#6FA8DC', '#F2A6A0'];
  function plant(type, i) {
    const c = PLANT_COLORS[(type + i) % PLANT_COLORS.length], stem = 'var(--ink)';
    const s = [
      `<path d="M13 40V20" stroke="${stem}" stroke-width="1.6"/><path d="M13 27c-5 0-8-3-8-7 5 0 8 3 8 7ZM13 23c5 0 8-3 8-7-5 0-8 3-8 7Z" fill="#7FA67A"/>`,
      `<path d="M13 40V16" stroke="${stem}" stroke-width="1.6"/><path d="M13 30c-4-1-7-4-7-8 4 1 7 4 7 8Z" fill="#7FA67A"/><path d="M8 10c0 5 2 8 5 8s5-3 5-8l-2.5 2.5L13 8l-2.5 4.5Z" fill="${c}"/>`,
      `<path d="M13 40V15" stroke="${stem}" stroke-width="1.6"/><path d="M13 32c-4 0-6-2-6-5 4 0 6 2 6 5Z" fill="#7FA67A"/><g fill="${c}">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="13" cy="9" rx="2.6" ry="4.6" transform="rotate(${a} 13 13.5)"/>`).join('')}</g><circle cx="13" cy="13.5" r="2.4" fill="#F6E3A0"/>`,
      `<path d="M13 40C13 30 12 22 8 14M13 40c0-10 1-18 5-26M13 40V12" stroke="#6E9A6B" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
      `<path d="M13 40V18" stroke="${stem}" stroke-width="1.6"/><path d="M13 28c-4 0-7-2-7-6 4 0 7 2 7 6Z" fill="#7FA67A"/><circle cx="13" cy="14" r="5.5" fill="${c}"/><circle cx="13" cy="14" r="2.2" fill="#FFF4DA" opacity=".7"/>`
    ];
    return `<div class="plant" style="animation-delay:${i * 0.05}s"><svg viewBox="0 0 26 40" fill="none" stroke-linecap="round">${s[type % s.length]}</svg></div>`;
  }
  function renderStrip() {
    const p = today().plants, el = $('#gardenStrip');
    if (!p.length) { el.innerHTML = '<span class="empty">Finish a focus session to plant your first sprout</span>'; return; }
    const show = p.slice(-14);
    el.innerHTML = show.map((t, i) => plant(t, i)).join('') + (p.length > 14 ? `<span class="empty">+${p.length - 14}</span>` : '');
  }

  /* ---------- Timer ---------- */
  const C = 2 * Math.PI * 150;
  const LABEL = { focus: 'Time to focus', short: 'Short break · rest your eyes', long: 'Long break · stretch, drink water' };
  const T = { mode: 'focus', running: false, dur: 0, left: 0, endAt: 0 };
  const minutes = (m) => S.settings[m === 'focus' ? 'focus' : m === 'short' ? 'short' : 'long'];

  function setMode(m, keepRunning) {
    if (m === 'breathe') { stopTimer(); T.mode = m; body.dataset.mode = m; showViews(); Breath.reset(); syncTabs(); return; }
    Breath.stop();
    T.mode = m; body.dataset.mode = m; T.dur = minutes(m) * 60; T.left = T.dur; T.running = false;
    showViews(); syncTabs(); draw(true);
    if (keepRunning) startTimer();
  }
  function syncTabs() { $$('.modes [role=tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.mode === T.mode)); }
  function showViews() { $('#timerView').hidden = T.mode === 'breathe'; $('#breatheView').hidden = T.mode !== 'breathe'; }

  let tickT = 0;
  function startTimer() {
    if (T.running) return;
    T.running = true; T.endAt = Date.now() + T.left * 1000; body.classList.add('running');
    clearInterval(tickT); tickT = setInterval(tick, 250); draw(true);
  }
  function stopTimer() { if (!T.running) return; T.running = false; T.left = Math.max(0, (T.endAt - Date.now()) / 1000); clearInterval(tickT); body.classList.remove('running', 'idle'); draw(true); }
  function tick() {
    T.left = Math.max(0, (T.endAt - Date.now()) / 1000);
    draw();
    if (T.left <= 0) finish();
  }
  let lastShown = -1;
  function draw(force) {
    const secs = Math.ceil(T.left);
    if (secs === lastShown && !force) return; lastShown = secs;
    $('#time').textContent = fmt(secs);
    const frac = T.dur ? secs / T.dur : 1;
    $('#bar').style.strokeDashoffset = (C * (1 - frac)).toFixed(2);
    $('#dot').style.transform = `rotate(${(360 * frac).toFixed(2)}deg)`;
    const intent = S.intent && T.mode === 'focus' ? S.intent : '';
    $('#phaseLabel').textContent = !T.running && secs < T.dur && secs > 0 ? 'Paused' : intent || LABEL[T.mode];
    const every = S.settings.every, done = S.round % every;
    $('#rounds').innerHTML = Array.from({ length: every }, (_, i) => `<i class="${i < done ? 'done' : i === done && T.mode === 'focus' ? 'now' : ''}"></i>`).join('');
    document.title = T.running ? `${fmt(secs)} · ${T.mode === 'focus' ? 'Focus' : 'Break'} · FocusFlow` : 'FocusFlow · a calm place to focus';
  }
  function finish() {
    clearInterval(tickT); T.running = false; body.classList.remove('running', 'idle');
    Sound.chime(S.settings.chime);
    if (T.mode === 'focus') {
      const d = today(); d.min += Math.round(T.dur / 60); d.sessions += 1; d.plants.push(Math.floor(Math.random() * 5));
      S.round += 1; save(); renderStrip(); renderStats();
      const n = d.sessions;
      toast(n === 1 ? 'First session today. A sprout has appeared in your garden.' : `Session ${n} done. Your garden is growing.`);
      const next = S.round % S.settings.every === 0 ? 'long' : 'short';
      setMode(next, S.settings.autoBreak);
    } else {
      toast('Break over. Ready when you are.');
      setMode('focus', S.settings.autoFocus);
    }
  }
  function skip() {
    if (T.mode === 'breathe') { Breath.reset(); return; }
    if (T.mode === 'focus') setMode(((S.round + 1) % S.settings.every === 0) ? 'long' : 'short');
    else setMode('focus');
  }

  /* ---------- Breathing ---------- */
  const PATTERNS = {
    box:    { name: 'Box 4·4·4·4', steps: [['in', 4], ['hold', 4], ['out', 4], ['hold', 4]], note: 'Even and steady. A good reset before focused work.' },
    calm:   { name: '4·7·8', steps: [['in', 4], ['hold', 7], ['out', 8]], note: 'A long, slow exhale. Nice for winding down.' },
    simple: { name: 'Gentle 4·6', steps: [['in', 4], ['out', 6]], note: 'Breathe in for 4, out for 6. Easy to start with.' }
  };
  const WORD = { in: 'Breathe in', hold: 'Hold', out: 'Breathe out' };
  const Breath = (function () {
    let on = false, step = 0, stepEnd = 0, endAt = 0, t = 0;
    const orb = $('#orb');
    function pat() { return PATTERNS[S.settings.pattern] || PATTERNS.box; }
    function enter(i) {
      const [kind, secs] = pat().steps[i]; step = i; stepEnd = Date.now() + secs * 1000;
      $('#breathText').textContent = WORD[kind];
      orb.style.transitionDuration = secs + 's';
      if (kind === 'in') orb.style.transform = 'scale(1.85)';
      if (kind === 'out') orb.style.transform = 'scale(1)';
    }
    function loop() {
      const now = Date.now();
      if (now >= endAt) { finishB(); return; }
      if (now >= stepEnd) enter((step + 1) % pat().steps.length);
      $('#breathCount').textContent = `${Math.ceil((stepEnd - now) / 1000)} · ${fmt(Math.ceil((endAt - now) / 1000))} left`;
    }
    function finishB() {
      stop(); Sound.chime(S.settings.chime * 0.8);
      $('#breathText').textContent = 'Well done'; $('#breathCount').textContent = `${S.settings.breathMin} calm minutes`;
      toast('Nice. Carry that calm into your next session.');
    }
    function start() { on = true; body.classList.add('running'); endAt = Date.now() + S.settings.breathMin * 60000; enter(0); clearInterval(t); t = setInterval(loop, 200); loop(); }
    function stop() { on = false; clearInterval(t); body.classList.remove('running', 'idle'); orb.style.transitionDuration = '1.2s'; orb.style.transform = 'scale(1)'; }
    function reset() { stop(); $('#breathText').textContent = 'Press start'; $('#breathCount').textContent = `${S.settings.breathMin} min · ${pat().name}`; $('#breathNote').textContent = pat().note; }
    return { start, stop, reset, get on() { return on; } };
  })();
  function renderPatterns() {
    $('#patterns').innerHTML = Object.entries(PATTERNS).map(([k, p]) => `<button type="button" role="radio" data-p="${k}" aria-checked="${S.settings.pattern === k}">${p.name}</button>`).join('');
  }
  $('#patterns').addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    S.settings.pattern = b.dataset.p; save(); renderPatterns(); Breath.reset();
  });

  /* ---------- Play / controls ---------- */
  function togglePlay() {
    if (T.mode === 'breathe') { Breath.on ? Breath.reset() : Breath.start(); return; }
    if (T.running) stopTimer(); else { if (T.left <= 0) T.left = T.dur; startTimer(); }
  }
  $('#playBtn').addEventListener('click', togglePlay);
  $('#resetBtn').addEventListener('click', () => (T.mode === 'breathe' ? Breath.reset() : setMode(T.mode)));
  $('#skipBtn').addEventListener('click', skip);
  $$('.modes [role=tab]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  const intentEl = $('#intent');
  intentEl.value = S.intent || '';
  intentEl.addEventListener('input', () => { S.intent = intentEl.value.trim(); save(); draw(true); });
  intentEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { intentEl.blur(); if (!T.running) startTimer(); } });

  /* ---------- Scenes ---------- */
  const SC = Scenes.list, sceneKeys = Object.keys(SC);
  $('#scenePicker').innerHTML = sceneKeys.map((k, i) => `<button class="sc" type="button" role="radio" data-scene="${k}" style="--swatch:${SC[k].swatch}" aria-label="${SC[k].label}" aria-checked="false"><span>${SC[k].label} · ${i + 1}</span></button>`).join('');
  function setScene(k, fromUser) {
    if (!SC[k]) k = 'rain';
    S.settings.scene = k; save(); Scenes.apply(k);
    $$('.sc').forEach((b) => b.setAttribute('aria-checked', b.dataset.scene === k));
    if (S.settings.match && (fromUser || !S.vols)) { Sound.preset(SC[k].sounds); S.vols = Object.assign({}, Sound.vols); save(); renderMixer(); }
    soundLabel();
  }
  $('#scenePicker').addEventListener('click', (e) => { const b = e.target.closest('.sc'); if (b) setScene(b.dataset.scene, true); });

  /* ---------- Sounds ---------- */
  function sliderFill(r) { r.style.setProperty('--v', (r.value * 100 / r.max) + '%'); }
  function renderMixer() {
    $('#mixer').innerHTML = Sound.channels.map((c) => {
      const v = Sound.vols[c.id] || 0;
      return `<div class="ch${v > 0.01 ? ' on' : ''}" data-ch="${c.id}"><span class="ic"><svg viewBox="0 0 24 24">${c.icon}</svg></span>
        <label for="v-${c.id}">${c.label}<small>${c.note}</small></label>
        <input id="v-${c.id}" type="range" min="0" max="1" step="0.01" value="${v}" /></div>`;
    }).join('');
    $$('#mixer input').forEach(sliderFill);
  }
  $('#mixer').addEventListener('input', async (e) => {
    const r = e.target; if (r.type !== 'range') return;
    const id = r.closest('[data-ch]').dataset.ch; sliderFill(r);
    r.closest('.ch').classList.toggle('on', r.value > 0.01);
    Sound.set(id, r.value); S.vols = Object.assign({}, Sound.vols); save();
    if (!Sound.on && r.value > 0) { await Sound.toggle(true); }
    soundLabel();
  });
  $('#matchScene').checked = S.settings.match;
  $('#matchScene').addEventListener('change', (e) => { S.settings.match = e.target.checked; save(); });
  const masterEl = $('#master'); masterEl.value = S.settings.master; sliderFill(masterEl); Sound.setMaster(S.settings.master);
  masterEl.addEventListener('input', () => { sliderFill(masterEl); S.settings.master = +masterEl.value; Sound.setMaster(masterEl.value); save(); });
  function soundLabel() {
    const pill = $('#soundPill'); pill.setAttribute('aria-pressed', Sound.on);
    $('#soundLabel').textContent = Sound.on ? Sound.activeLabel() : `Play ${Sound.activeLabel() === 'Silence' ? 'sounds' : Sound.activeLabel().toLowerCase()}`;
  }
  $('#soundPill').addEventListener('click', async () => {
    if (!Sound.on && Sound.activeLabel() === 'Silence') { openPanel('sounds'); toast('Pick a sound to start.'); return; }
    await Sound.toggle(); soundLabel();
  });

  /* ---------- Stats ---------- */
  function streak() {
    let n = 0; const d = new Date();
    if (!(S.days[dayKey(d)] || {}).sessions) d.setDate(d.getDate() - 1);
    while ((S.days[dayKey(d)] || {}).sessions) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function renderStats() {
    const t = today(), all = Object.values(S.days);
    const totalMin = all.reduce((a, d) => a + (d.min || 0), 0), totalS = all.reduce((a, d) => a + (d.sessions || 0), 0);
    const k = [[t.min, 'minutes today'], [t.sessions, t.sessions === 1 ? 'session today' : 'sessions today'], [streak(), 'day streak'], [(totalMin / 60).toFixed(totalMin < 600 ? 1 : 0), 'hours in total']];
    $('#kpis').innerHTML = k.map(([v, l]) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`).join('');
    const days = []; const d = new Date(); d.setDate(d.getDate() - 13);
    for (let i = 0; i < 14; i++) { days.push({ k: dayKey(d), lab: 'SMTWTFS'[d.getDay()], min: (S.days[dayKey(d)] || {}).min || 0 }); d.setDate(d.getDate() + 1); }
    const max = Math.max(60, ...days.map((x) => x.min));
    $('#bars').innerHTML = days.map((x, i) => `<div class="${i === 13 ? 'today' : ''}" title="${x.k}: ${x.min} min"><i class="${x.min ? '' : 'zero'}" style="height:${Math.max(3, (x.min / max) * 100)}%;animation-delay:${i * 0.03}s"></i><span>${x.lab}</span></div>`).join('');
    $('#gardenBig').innerHTML = t.plants.length ? t.plants.map((p, i) => plant(p, i)).join('') : '<p>Nothing planted yet today. Each finished focus session grows one plant.</p>';
    const M = [[1, 'First sprout'], [5, 'A little patch'], [10, 'Window box'], [25, 'Small garden'], [50, 'Greenhouse'], [100, 'Botanical garden']];
    $('#miles').innerHTML = M.map(([n, l]) => `<li class="${totalS >= n ? 'got' : ''}"><i>${totalS >= n ? '✓' : n}</i>${l} · ${n} session${n > 1 ? 's' : ''}</li>`).join('');
  }

  /* ---------- Settings ---------- */
  const STEPS = [
    ['focus', 'Focus length', 5, 90, 5, ' min'], ['short', 'Short break', 1, 30, 1, ' min'], ['long', 'Long break', 5, 45, 5, ' min'],
    ['every', 'Long break after', 2, 8, 1, ' sessions'], ['breathMin', 'Breathing session', 1, 10, 1, ' min']
  ];
  function renderSettings() {
    $('#settingsForm').innerHTML = STEPS.map(([k, l, , , , u]) => `<div class="row"><span>${l}</span><span class="stepper"><button type="button" data-step="${k}" data-d="-1" aria-label="Less">−</button><output>${S.settings[k]}${u}</output><button type="button" data-step="${k}" data-d="1" aria-label="More">+</button></span></div>`).join('') +
      `<label class="row switch"><input type="checkbox" data-flag="autoBreak" ${S.settings.autoBreak ? 'checked' : ''}/><span>Start breaks automatically</span></label>` +
      `<label class="row switch"><input type="checkbox" data-flag="autoFocus" ${S.settings.autoFocus ? 'checked' : ''}/><span>Start the next focus automatically</span></label>` +
      `<div class="row"><span>Chime volume</span><input type="range" id="chimeVol" min="0" max="1" step="0.05" value="${S.settings.chime}" style="max-width:150px" aria-label="Chime volume"/></div>`;
    sliderFill($('#chimeVol'));
  }
  $('#settingsForm').addEventListener('click', (e) => {
    const b = e.target.closest('[data-step]'); if (!b) return;
    const [k, , min, max, st] = STEPS.find((s) => s[0] === b.dataset.step);
    S.settings[k] = Math.min(max, Math.max(min, S.settings[k] + st * +b.dataset.d)); save(); renderSettings();
    if (T.mode !== 'breathe' && !T.running) setMode(T.mode); else if (T.mode === 'breathe' && !Breath.on) Breath.reset();
  });
  $('#settingsForm').addEventListener('change', (e) => { const f = e.target.dataset.flag; if (f) { S.settings[f] = e.target.checked; save(); } });
  $('#settingsForm').addEventListener('input', (e) => {
    if (e.target.id !== 'chimeVol') return; sliderFill(e.target); S.settings.chime = +e.target.value; save();
    clearTimeout(renderSettings.t); renderSettings.t = setTimeout(() => Sound.chime(S.settings.chime), 250);
  });
  $('#resetData').addEventListener('click', () => {
    if ($('#resetData').dataset.sure) { S.days = {}; S.round = 0; save(); renderStats(); renderStrip(); draw(true); $('#resetData').textContent = 'History cleared'; delete $('#resetData').dataset.sure; return; }
    $('#resetData').dataset.sure = 1; $('#resetData').textContent = 'Tap again to clear everything';
  });

  /* ---------- Panels ---------- */
  let openId = null;
  function openPanel(id) {
    closePanel(); openId = id; $('#panel-' + id).hidden = false; $('#scrim').hidden = false;
    $$('.tool[data-panel]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.panel === id));
    if (id === 'stats') renderStats();
    $('#panel-' + id + ' .x').focus({ preventScroll: true });
  }
  function closePanel() {
    if (!openId) return; $('#panel-' + openId).hidden = true; $('#scrim').hidden = true; openId = null;
    $$('.tool[data-panel]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  }
  $$('.tool[data-panel]').forEach((b) => b.addEventListener('click', () => (openId === b.dataset.panel ? closePanel() : openPanel(b.dataset.panel))));
  $$('[data-close]').forEach((b) => b.addEventListener('click', closePanel));
  $('#scrim').addEventListener('click', closePanel);

  /* ---------- Zen & idle ---------- */
  function zen(want) {
    const on = want == null ? !body.classList.contains('zen') : want;
    body.classList.toggle('zen', on); $('#zenBtn').setAttribute('aria-pressed', on);
    try {
      if (on && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch (e) {}
    if (on) toast('Zen mode. Press F or Esc to come back.');
  }
  $('#zenBtn').addEventListener('click', () => zen());
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && body.classList.contains('zen')) zen(false); });
  let idleT = 0;
  function wake() { body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (body.classList.contains('running') && !openId) body.classList.add('idle'); }, 5000); }
  ['mousemove', 'pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, wake, { passive: true }));

  /* ---------- Keyboard ---------- */
  addEventListener('keydown', (e) => {
    if (e.target.matches('input[type=text]')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); togglePlay(); }
    else if (k === 'r') $('#resetBtn').click();
    else if (k === 'n') skip();
    else if (k === 'f') zen();
    else if (k === 'm') (openId === 'sounds' ? closePanel() : openPanel('sounds'));
    else if (k === 'escape') { if (openId) closePanel(); else if (body.classList.contains('zen')) zen(false); }
    else if (/^[1-9]$/.test(k) && sceneKeys[+k - 1]) setScene(sceneKeys[+k - 1], true);
  });

  /* ---------- Start ---------- */
  if (S.vols) Object.assign(Sound.vols, S.vols);
  setScene(S.settings.scene, false);
  renderMixer(); renderPatterns(); renderSettings(); renderStrip(); renderStats();
  setMode('focus'); Breath.reset(); soundLabel(); save();
  // let the page settle before revealing it
  requestAnimationFrame(() => body.classList.add('ready'));
})();
