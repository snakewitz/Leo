/* Sound-Baukasten – alle Töne und die Musik werden live erzeugt, keine Dateien nötig. */
window.Sound = (function () {
  let ctx = null, master = null, musicGain = null, droneNodes = null, noiseBuf = null;
  let enabled = localStorage.getItem('leo.sound') !== 'off';

  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = enabled ? 1 : 0;
      musicGain.connect(master);
    } catch (e) { ctx = null; }
  }
  function resume() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); }
  // Bereit machen: Kontext anlegen und aufwecken (Browser erlauben Ton erst nach einer Berührung)
  function ready() { if (!ctx) init(); if (!ctx) return false; if (ctx.state === 'suspended') ctx.resume(); return true; }

  // Bei der allerersten Berührung / Taste Ton freischalten – egal wo man klickt
  function unlock() {
    resume();
    if (ctx && ctx.state === 'running') {
      ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(e => window.removeEventListener(e, unlock, true));
    }
  }
  ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(e => window.addEventListener(e, unlock, true));

  function tone(freq, dur = 0.12, type = 'sine', vol = 0.4, slide = 0, delay = 0) {
    if (!enabled || !ready()) return;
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
  function getNoise() {
    if (noiseBuf) return noiseBuf;
    const n = ctx.sampleRate * 1;
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function noise(dur = 0.25, vol = 0.3, delay = 0) {
    if (!enabled || !ready()) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = getNoise();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.03);
  }

  const fx = {
    click() { tone(660, .06, 'triangle', .25); },
    tag(c) { const k = 1 + Math.min(6, (c || 1) - 1) * .12; tone(520 * k, .09, 'square', .22, 500); tone(1040 * k, .12, 'square', .18, 0, .07); },
    hurt() { tone(220, .35, 'sawtooth', .35, -170); noise(.3, .3); },
    dash() { noise(.18, .22); tone(300, .18, 'sine', .2, 500); },
    item() { tone(784, .08, 'triangle', .3); tone(1175, .14, 'triangle', .3, 0, .08); },
    tick() { tone(900, .04, 'square', .15); },
    warn() { tone(150, .14, 'sawtooth', .22, -40); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .33, 0, i * .11)); },
    lose() { [400, 330, 262, 196].forEach((f, i) => tone(f, .28, 'sawtooth', .25, -20, i * .17)); },
    blow() { noise(.35, .18); tone(300, .2, 'sine', .08, -150); },
    pop() { tone(900, .08, 'sine', .3, -500); },
    thump() { tone(70, .55, 'sine', .8, -35); noise(.18, .25); },
    glitch() { for (let i = 0; i < 5; i++) tone(200 + Math.random() * 1400, .05, 'square', .15, 0, i * .04); noise(.2, .18); },
    fanfare() { [392, 392, 392, 523, 659].forEach((f, i) => tone(f, i > 2 ? .35 : .12, 'square', .2, 0, i * .13)); },
    // Geburtstagslied als Spieluhr – am Ende ein bisschen gruselig verstimmt
    melody() {
      const notes = [[392, 1], [392, 1], [440, 2], [392, 2], [523, 2], [494, 4],
                     [392, 1], [392, 1], [440, 2], [392, 2], [587, 2], [523, 4],
                     [392, 1], [392, 1], [784, 2], [659, 2], [523, 2], [494, 2], [440, 4],
                     [698, 1], [698, 1], [659, 2], [523, 2], [587, 2], [523, 4]];
      let t = 0;
      notes.forEach(([f, d], i) => {
        const wobble = i > 20 ? (i - 20) * -9 : 0;
        tone(f + wobble, d * .2 + .12, 'sine', .45, wobble * 2, t);
        tone(f * 2 + wobble, d * .2 + .05, 'triangle', .14, 0, t);
        t += d * .2;
      });
    },
    // Der große Schrecken: verzerrter Schrei, Rauschen und ein dumpfer Knall
    jumpscare() {
      if (!enabled || !ready()) return;
      const t = ctx.currentTime;
      const ws = ctx.createWaveShaper(), curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 5); }
      ws.curve = curve;
      const out = ctx.createGain();
      out.gain.setValueAtTime(1.0, t); out.gain.setValueAtTime(1.0, t + .7); out.gain.exponentialRampToValueAtTime(.001, t + 1.6);
      ws.connect(out); out.connect(master);
      [[620, 1500], [632, 1440], [1250, 2700], [310, 760]].forEach(([a, b], i) => {
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(a, t);
        o.frequency.exponentialRampToValueAtTime(b, t + .3); o.frequency.exponentialRampToValueAtTime(a * .75, t + 1.4);
        lfo.frequency.value = 33 + i * 5; lg.gain.value = 55; lfo.connect(lg); lg.connect(o.frequency);
        o.connect(ws); o.start(t); lfo.start(t); o.stop(t + 1.65); lfo.stop(t + 1.65);
      });
      const s = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
      s.buffer = getNoise(); nf.type = 'bandpass'; nf.Q.value = .8;
      nf.frequency.setValueAtTime(900, t); nf.frequency.exponentialRampToValueAtTime(5200, t + .5);
      ng.gain.setValueAtTime(1.1, t); ng.gain.exponentialRampToValueAtTime(.001, t + 1.2);
      s.connect(nf); nf.connect(ng); ng.connect(ws); s.start(t); s.stop(t + 1.3);
      const sub = ctx.createOscillator(), sg = ctx.createGain();
      sub.type = 'sine'; sub.frequency.setValueAtTime(90, t); sub.frequency.exponentialRampToValueAtTime(28, t + .9);
      sg.gain.setValueAtTime(1.2, t); sg.gain.exponentialRampToValueAtTime(.001, t + 1.1);
      sub.connect(sg); sg.connect(master); sub.start(t); sub.stop(t + 1.2);
    }
  };

  /* ---------- Brummen (läuft zusammen mit der Gruselmusik) ---------- */
  function drone(on) {
    if (on && !droneNodes && enabled) {
      if (!ready()) return;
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
      d.g.gain.linearRampToValueAtTime(0, ctx.currentTime + .6);
      setTimeout(() => d.stop(), 700);
    }
  }

  /* ---------- Musik-Motor: kleiner Step-Sequencer ---------- */
  const music = (function () {
    let cur = null, timer = null, step = 0, nextT = 0, P = {}, ducked = false;

    function mt(freq, t, dur, type, vol, slideTo, detune) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (detune) o.detune.value = detune;
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + .05);
    }
    function mn(t, dur, vol, freq, type) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = getNoise(); f.type = type || 'highpass'; f.frequency.value = freq || 7000;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(musicGain); s.start(t); s.stop(t + dur + .02);
    }

    // --- Affen-Jagd: schneller Weltraum-Arcade-Beat ---
    const CH1 = [{ r: 110, a: [440, 523.25, 659.25] }, { r: 87.31, a: [349.23, 440, 523.25] }, { r: 130.81, a: [523.25, 659.25, 784] }, { r: 98, a: [392, 493.88, 587.33] }];
    const CH2 = [{ r: 110, a: [440, 523.25, 659.25] }, { r: 73.42, a: [293.66, 349.23, 440] }, { r: 87.31, a: [349.23, 440, 523.25] }, { r: 82.41, a: [329.63, 415.3, 493.88] }];
    function gameStep(s, t) {
      const lvl = P.level || 1, ch = (lvl === 1 ? CH1 : CH2)[Math.floor(s / 16) % 4], i = s % 16;
      if (i % 4 === 0) { mt(150, t, .16, 'sine', .55, 42); }
      if (i % 2 === 1) mn(t, .035, .05, 8000);
      if (i === 4 || i === 12) mn(t, .09, .09, 2500, 'bandpass');
      if ([0, 3, 6, 8, 11, 14].includes(i)) mt(ch.r, t, .17, 'sawtooth', .2);
      if (i % 2 === 0) mt(ch.a[[0, 1, 2, 1][(i / 2) % 4]], t, .12, 'square', .045);
      if (lvl >= 3 && i % 4 === 2) mt(ch.a[2] * 2, t, .08, 'triangle', .03);
      if (P.boss && i === 0) { mt(440, t, .5, 'sawtooth', .05, 415); mt(622.25, t, .5, 'sawtooth', .045, 587, 8); }
    }

    // --- Dunkle Manege: Spieluhr, Herzschlag, verstimmte Töne ---
    const SC = [523.25, 554.37, 622.25, 392, 415.3, 311.13];
    const MEL = [0, -1, 4, -1, 3, -1, 1, -1, 0, -1, 5, -1, 3, -1, 2, -1];
    function darkStep(s, t, spb) {
      const found = P.found || 0, i = s % 16;
      if (i % 2 === 0 || found >= 3) {
        mt(58, t, .22, 'sine', .55, 40);
        mt(52, t + .2 * (spb > .8 ? 1 : .8), .2, 'sine', .38, 38);
      }
      const n = MEL[i];
      if (n >= 0) {
        const f = SC[n], dt = (Math.random() - .5) * 30;
        mt(f, t, 1.5, 'sine', .08, 0, dt); mt(f * 2.01, t, .9, 'triangle', .03, 0, dt);
      }
      if (Math.random() < .06 + found * .012) mt(1244.5 + Math.random() * 60, t + Math.random() * .4, 1.3, 'sine', .02, 1190);
      if (i === 8 && Math.random() < .35) { mn(t, 1.6, .001, 1800, 'bandpass'); }
      if (i === 0) mt(32.7, t, 3.2, 'sine', .22);
    }

    function pump() {
      if (!ctx || !cur) return;
      const dark = cur === 'dark';
      const bpm = dark ? 54 + (P.found || 0) * 5 : (122 + (P.level || 1) * 10) * (P.low ? 1.12 : 1);
      const dur = dark ? 60 / bpm : 60 / bpm / 4;
      if (nextT < ctx.currentTime - .4) nextT = ctx.currentTime + .05;
      while (nextT < ctx.currentTime + .3) {
        if (enabled) { if (dark) darkStep(step, nextT, dur); else gameStep(step, nextT); }
        nextT += dur; step++;
      }
    }

    return {
      get current() { return cur; },
      play(name, opts) {
        P = Object.assign(P, opts || {});
        if (cur === name) return;
        if (!ready()) return;
        stopNow();
        cur = name; step = 0; P = Object.assign({}, opts || {}); nextT = ctx.currentTime + .08;
        if (name === 'dark') drone(true);
        timer = setInterval(pump, 50); pump();
        if (musicGain) { musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.setValueAtTime(0, ctx.currentTime); musicGain.gain.linearRampToValueAtTime(enabled && !ducked ? 1 : 0, ctx.currentTime + .6); }
      },
      stop(name) { if (name && cur !== name) return; stopNow(); },
      duck(on) {
        ducked = !!on;
        if (!ctx || !musicGain) return;
        musicGain.gain.cancelScheduledValues(ctx.currentTime);
        musicGain.gain.setTargetAtTime(enabled && !ducked ? 1 : 0, ctx.currentTime, on ? .04 : .5);
      },
      refresh() { if (cur === 'dark' && enabled && !ducked) drone(true); }
    };
    function stopNow() {
      clearInterval(timer); timer = null;
      if (cur === 'dark') drone(false);
      cur = null; ducked = false;
      if (ctx && musicGain) { musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.setValueAtTime(enabled ? 1 : 0, ctx.currentTime); }
    }
  })();

  return {
    fx, tone, noise, resume, ready, drone, music,
    get enabled() { return enabled; },
    get state() { return ctx ? ctx.state : 'none'; },
    set(on) {
      enabled = on; localStorage.setItem('leo.sound', on ? 'on' : 'off');
      if (musicGain) musicGain.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .05);
      if (!on) drone(false); else music.refresh();
    }
  };
})();
