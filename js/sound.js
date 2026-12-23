/* Sound: two recorded loops (rain, forest) plus soundscapes generated live with the Web Audio API. */
(function () {
  'use strict';
  const CHANNELS = [
    { id: 'rain',   label: 'Rain',        note: 'recorded',  file: 'assets/sounds/rain.mp3',
      icon: '<path d="M7 15l-1 3M12 15l-1 3M17 15l-1 3M6 12a4 4 0 0 1 1-7.9A5.5 5.5 0 0 1 17.6 6 3.5 3.5 0 0 1 18 13H7"/>' },
    { id: 'forest', label: 'Forest',      note: 'recorded',  file: 'assets/sounds/forest.mp3',
      icon: '<path d="M12 21v-4M12 3l5 8h-3l4 6H6l4-6H7z"/>' },
    { id: 'waves',  label: 'Waves',       note: 'generated',
      icon: '<path d="M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>' },
    { id: 'wind',   label: 'Soft wind',   note: 'generated',
      icon: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7"/>' },
    { id: 'fire',   label: 'Fireplace',   note: 'generated',
      icon: '<path d="M12 21c-4 0-6-2.6-6-6 0-4 4-6 4-10 3 2 4 4 4 6 1-1 1.5-2 1.5-3 2 2 2.5 4.5 2.5 7 0 3.4-2 6-6 6Z"/>' },
    { id: 'brown',  label: 'Deep noise',  note: 'generated',
      icon: '<path d="M3 12h2l2-5 3 10 3-12 3 14 2-7h3"/>' }
  ];

  let ac = null, master = null, on = false, masterVol = 0.8;
  const vols = {}; CHANNELS.forEach((c) => (vols[c.id] = 0));
  const nodes = {};       // id -> { gain, stop() }

  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    }
    return ac;
  }
  function noise(type, secs) {
    const len = Math.floor(ac.sampleRate * secs), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'white') d[i] = w;
      else if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else { b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; }
    }
    return buf;
  }
  function loopSrc(buf) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }
  function lfo(freq, depth, target, offset) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = freq; g.gain.value = depth;
    o.connect(g); g.connect(target); if (offset != null) target.value = offset; o.start(); return o;
  }

  function build(id) {
    const out = ac.createGain(); out.gain.value = 0; out.connect(master);
    const stops = [];
    const c = CHANNELS.find((x) => x.id === id);
    if (c.file) {
      const el = new Audio(c.file); el.loop = true; el.preload = 'auto';
      const src = ac.createMediaElementSource(el); src.connect(out);
      el.play().catch(() => {});
      stops.push(() => el.pause()); nodes[id] = { gain: out, el, stop: () => stops.forEach((f) => f()), resume: () => el.play().catch(() => {}) };
      return;
    }
    if (id === 'waves') {
      [[0.085, 650, 0], [0.12, 420, 2.5]].forEach(([rate, cut]) => {
        const s = loopSrc(noise('pink', 7)), f = ac.createBiquadFilter(), g = ac.createGain();
        f.type = 'lowpass'; f.frequency.value = cut; s.connect(f); f.connect(g); g.connect(out);
        const o1 = lfo(rate, 0.42, g.gain, 0.45), o2 = lfo(rate * 0.97, 260, f.frequency, cut);
        stops.push(() => { s.stop(); o1.stop(); o2.stop(); });
      });
    } else if (id === 'wind') {
      const s = loopSrc(noise('pink', 8)), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'bandpass'; f.Q.value = 0.9; s.connect(f); f.connect(g); g.connect(out);
      const o1 = lfo(0.05, 260, f.frequency, 520), o2 = lfo(0.073, 0.35, g.gain, 0.6);
      stops.push(() => { s.stop(); o1.stop(); o2.stop(); });
    } else if (id === 'brown') {
      const s = loopSrc(noise('brown', 8)), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      s.connect(f); f.connect(out); stops.push(() => s.stop());
    } else if (id === 'fire') {
      const s = loopSrc(noise('brown', 6)), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'lowpass'; f.frequency.value = 220; g.gain.value = 0.55; s.connect(f); f.connect(g); g.connect(out);
      const white = noise('white', 0.05), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800; hp.connect(out);
      let timer = 0;
      const crackle = () => {
        if (ac.state === 'running') {
          const b = ac.createBufferSource(), e = ac.createGain(), t = ac.currentTime, len = 0.004 + Math.random() * 0.02, amp = Math.random() ** 2 * 0.9;
          b.buffer = white; e.gain.setValueAtTime(amp, t); e.gain.exponentialRampToValueAtTime(0.0001, t + len);
          b.connect(e); e.connect(hp); b.start(t); b.stop(t + 0.05);
        }
        timer = setTimeout(crackle, 30 + Math.random() * (Math.random() < 0.2 ? 600 : 160));
      };
      crackle(); stops.push(() => { s.stop(); clearTimeout(timer); });
    }
    nodes[id] = { gain: out, stop: () => stops.forEach((f) => f()) };
  }

  function apply(id) {
    if (!ac || !on) return;
    const v = vols[id];
    if (v > 0 && !nodes[id]) build(id);
    const n = nodes[id]; if (!n) return;
    if (n.el && v > 0 && n.el.paused) n.resume();
    n.gain.gain.setTargetAtTime(v * v, ac.currentTime, 0.35);   // squared: feels more even to the ear
  }

  const api = {
    channels: CHANNELS,
    get on() { return on; },
    vols,
    set(id, v) { vols[id] = +v; apply(id); },
    preset(mix) { CHANNELS.forEach((c) => (vols[c.id] = mix[c.id] || 0)); CHANNELS.forEach((c) => apply(c.id)); },
    setMaster(v) { masterVol = +v; if (ac && on) master.gain.setTargetAtTime(masterVol, ac.currentTime, 0.3); },
    async toggle(want) {
      const next = want == null ? !on : !!want;
      if (!ctx()) return false;
      if (next) {
        await ac.resume(); on = true;
        CHANNELS.forEach((c) => apply(c.id));
        master.gain.setTargetAtTime(masterVol, ac.currentTime, 0.6);
      } else {
        on = false; master.gain.setTargetAtTime(0, ac.currentTime, 0.4);
        setTimeout(() => { if (!on) { Object.values(nodes).forEach((n) => n.el && n.el.pause()); ac.suspend(); } }, 1600);
      }
      return on;
    },
    activeLabel() {
      const act = CHANNELS.filter((c) => vols[c.id] > 0.01).sort((a, b) => vols[b.id] - vols[a.id]);
      if (!act.length) return 'Silence';
      return act.slice(0, 2).map((c) => c.label).join(' + ') + (act.length > 2 ? ` +${act.length - 2}` : '');
    },
    chime(volume) {
      if (!ctx() || volume <= 0) return;
      ac.resume();
      const t = ac.currentTime, g = ac.createGain(); g.gain.value = volume * 0.5; g.connect(ac.destination);
      [[523.25, 0], [659.25, 0.18], [783.99, 0.36], [1046.5, 0.54]].forEach(([f, d]) => {
        const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.value = f;
        e.gain.setValueAtTime(0.0001, t + d); e.gain.exponentialRampToValueAtTime(0.5, t + d + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, t + d + 2.6);
        o.connect(e); e.connect(g); o.start(t + d); o.stop(t + d + 2.7);
      });
    }
  };
  window.Sound = api;
})();
