/* Winziger Sound-Baukasten – alle Töne werden live erzeugt, keine Dateien nötig. */
window.Sound = (function () {
  let ctx = null, master = null, droneNodes = null;
  let enabled = localStorage.getItem('leo.sound') !== 'off';

  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
  }
  function resume() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); }

  function tone(freq, dur = 0.12, type = 'sine', vol = 0.4, slide = 0, delay = 0) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur = 0.25, vol = 0.3, delay = 0) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + delay;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf; g.gain.value = vol;
    s.connect(g); g.connect(master); s.start(t);
  }

  const fx = {
    click() { tone(660, .06, 'triangle', .25); },
    tag() { tone(520, .09, 'square', .22, 500); tone(1040, .12, 'square', .18, 0, .07); },
    hurt() { tone(220, .35, 'sawtooth', .35, -170); noise(.3, .3); },
    dash() { noise(.18, .22); tone(300, .18, 'sine', .2, 500); },
    item() { tone(784, .08, 'triangle', .3); tone(1175, .14, 'triangle', .3, 0, .08); },
    tick() { tone(900, .04, 'square', .15); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .33, 0, i * .11)); },
    lose() { [400, 330, 262, 196].forEach((f, i) => tone(f, .28, 'sawtooth', .25, -20, i * .17)); },
    blow() { noise(.35, .18); },
    pop() { tone(900, .08, 'sine', .3, -500); },
    thump() { tone(70, .55, 'sine', .8, -35); noise(.18, .25); },
    glitch() { for (let i = 0; i < 5; i++) tone(200 + Math.random() * 1400, .05, 'square', .15, 0, i * .04); noise(.2, .18); },
    fanfare() { [392, 392, 392, 523, 659].forEach((f, i) => tone(f, i > 2 ? .35 : .12, 'square', .2, 0, i * .13)); },
    // "Happy Birthday" als Spieluhr – am Ende ein bisschen gruselig verstimmt
    melody() {
      const notes = [[392, 1], [392, 1], [440, 2], [392, 2], [523, 2], [494, 4],
                     [392, 1], [392, 1], [440, 2], [392, 2], [587, 2], [523, 4],
                     [392, 1], [392, 1], [784, 2], [659, 2], [523, 2], [494, 2], [440, 4],
                     [698, 1], [698, 1], [659, 2], [523, 2], [587, 2], [523, 4]];
      let t = 0;
      notes.forEach(([f, d], i) => {
        const wobble = i > 20 ? (i - 20) * -9 : 0;
        tone(f + wobble, d * .2 + .12, 'sine', .35, wobble * 2, t);
        tone(f * 2 + wobble, d * .2 + .05, 'triangle', .1, 0, t);
        t += d * .2;
      });
    }
  };

  function drone(on) {
    if (!ctx) return;
    if (on && !droneNodes && enabled) {
      const g = ctx.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(.5, ctx.currentTime + 2);
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o1.type = 'sawtooth'; o1.frequency.value = 55;
      o2.type = 'sine'; o2.frequency.value = 55.7;
      lfo.frequency.value = .13; lg.gain.value = 18;
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 220;
      lfo.connect(lg); lg.connect(filt.frequency);
      o1.connect(filt); o2.connect(filt); filt.connect(g); g.connect(master);
      o1.start(); o2.start(); lfo.start();
      droneNodes = { g, stop() { [o1, o2, lfo].forEach(n => { try { n.stop(); } catch (e) {} }); } };
    } else if (!on && droneNodes) {
      const d = droneNodes; droneNodes = null;
      d.g.gain.cancelScheduledValues(ctx.currentTime);
      d.g.gain.setValueAtTime(d.g.gain.value, ctx.currentTime);
      d.g.gain.linearRampToValueAtTime(0, ctx.currentTime + .8);
      setTimeout(() => d.stop(), 900);
    }
  }

  return {
    fx, tone, noise, resume, drone,
    get enabled() { return enabled; },
    set(on) {
      enabled = on; localStorage.setItem('leo.sound', on ? 'on' : 'off');
      if (!on) drone(false);
    }
  };
})();
