/* ============================================================
   DIE DUNKLE MANEGE
   Das Licht ist aus. Du hast nur eine Taschenlampe.
   Finde die 6 unheimlichen Dinge im Zelt – und achte auf alles andere.
   ============================================================ */
(function () {
  'use strict';
  const cv = document.getElementById('darkCanvas');
  if (!cv) return;
  const g = cv.getContext('2d');
  const W = 900, H = 560;
  cv.width = W; cv.height = H;

  const $ = id => document.getElementById(id);
  const sfx = n => { try { window.Sound.fx[n](); } catch (e) {} };
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const ov = $('darkOverlay'), ovT = $('dkTitle'), ovX = $('dkText'), ovB = $('dkBtn');
  const slotsEl = $('darkSlots'), msgEl = $('darkMsg'), droneBtn = $('droneBtn'), hintBtn = $('darkHint');

  const ITEMS = [
    { id: 'eye',    x: 110, y: 215, ico: '👁️', msg: T('Das Auge im Vorhang hat dich die ganze Zeit angestarrt.', 'The eye in the curtain has been staring at you the whole time.') },
    { id: 'clock',  x: 340, y: 100, ico: '🕰️', msg: T('Die Uhr läuft rückwärts. Und zwar seit deinem 11. Geburtstag.', 'The clock runs backwards. Ever since your 11th birthday.') },
    { id: 'hat',    x: 565, y: 160, ico: '🎩', msg: T('Ein Hut schwebt von allein. Wer trägt ihn sonst? Unter der Krempe sind zwei Augen.', 'A hat floating all by itself. Who is wearing it? There are two eyes under the brim.') },
    { id: 'teeth',  x: 790, y: 190, ico: '😬', msg: T('Ein Lächeln. Ohne Gesicht. Es wird breiter.', 'A smile. Without a face. It is getting wider.') },
    { id: 'doll',   x: 360, y: 395, ico: '🪆', msg: T('Die Puppe hat den Kopf gedreht. Vorhin hat sie noch woanders hingeschaut.', 'The doll turned her head. A moment ago she was looking somewhere else.') },
    { id: 'monkey', x: 730, y: 415, ico: '🐒', msg: T('Ein Roboter-Affe hinter dem Sitz. Seine Augen glühen. TAG, du bist es!', 'A robot monkey behind the seat. His eyes are glowing. TAG, you are it!') }
  ];
  const WHISPERS = T(['... hinter dir ...', 'Leo ...', 'Hast du das gehört?', 'Er sieht dich.', 'Dreh dich nicht um.', 'tap ... tap ... tap ...', 'Das Licht wird schwächer ...', 'Applaus ... aus dem Nichts ...'], ['... behind you ...', 'Leo ...', 'Did you hear that?', 'He can see you.', 'Do not turn around.', 'tap ... tap ... tap ...', 'The light is getting weaker ...', 'Applause ... from nowhere ...']);

  const L = { x: W / 2, y: H / 2, tx: W / 2, ty: H / 2 };
  let state = 'menu', found = new Set(), prog = {}, t = 0, last = 0, visible = true;
  let flick = 0, nextFlick = 8, nextWatch = 5, nextWhisper = 12, watchers = [], sparks = [];
  let scare = 0, shake = 0, lit = 0, hintT = 0, idle = 0, msgT = 0, whisperT = 0;
  const winCount = ITEMS.length;

  /* ---------- Statische Kulisse (einmal vorzeichnen) ---------- */
  const bg = document.createElement('canvas'); bg.width = W; bg.height = H;
  (function buildBg() {
    const b = bg.getContext('2d');
    for (let i = 0; i < 18; i++) { b.fillStyle = i % 2 ? '#4a1640' : '#2b0b27'; b.fillRect(i * W / 18, 0, W / 18 + 1, H); }
    let gr = b.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.4)');
    b.fillStyle = gr; b.fillRect(0, 0, W, H);
    // Bühne
    b.fillStyle = '#33203a'; b.fillRect(0, 330, W, 230);
    b.strokeStyle = 'rgba(0,0,0,.35)'; b.lineWidth = 2;
    for (let i = 0; i < 14; i++) { b.beginPath(); b.moveTo(0, 340 + i * 17); b.lineTo(W, 340 + i * 17); b.stroke(); }
    b.fillStyle = '#5a3b66'; b.fillRect(0, 326, W, 8);
    for (let i = 0; i < 30; i++) { b.fillStyle = i % 2 ? '#ffd23d' : '#ff9a3d'; b.beginPath(); b.arc(15 + i * 30, 330, 3, 0, 6.3); b.fill(); }
    // Vorhänge
    [[0, 1], [W, -1]].forEach(([x0, dir]) => {
      for (let i = 0; i < 9; i++) {
        const x = x0 + dir * i * 20, shade = 90 + (i % 2) * 40;
        b.fillStyle = 'rgb(' + shade + ',10,40)'; b.fillRect(dir > 0 ? x : x - 20, 0, 20, 330 - i * 4);
      }
      b.fillStyle = '#ffd23d'; b.fillRect(dir > 0 ? 0 : W - 180, 0, 180, 10);
    });
    // Wimpelkette
    for (let i = 0; i < 24; i++) {
      b.fillStyle = ['#7a1d4f', '#1d5a7a', '#7a6a1d', '#3d1d7a'][i % 4];
      b.beginPath(); b.moveTo(i * 38, 12 + Math.sin(i) * 3); b.lineTo(i * 38 + 34, 12 + Math.sin(i) * 3); b.lineTo(i * 38 + 17, 48); b.closePath(); b.fill();
    }
    // Sitzreihe
    for (let i = 0; i < 13; i++) {
      const x = i * 72 - 10;
      b.fillStyle = '#2a1238'; b.beginPath(); b.roundRect ? b.roundRect(x, 462, 64, 100, 14) : b.rect(x, 462, 64, 100); b.fill();
      b.fillStyle = '#3d1c52'; b.fillRect(x + 6, 470, 52, 10);
    }
  })();

  /* ---------- Gegenstände zeichnen ---------- */
  function dEye(it) {
    const bl = Math.sin(t * 1.1 + 1) > .97 ? .12 : 1;
    g.save(); g.translate(it.x, it.y);
    g.fillStyle = '#f1ebdd'; g.beginPath(); g.ellipse(0, 0, 46, 28 * bl, 0, 0, 6.3); g.fill();
    const dx = clamp((L.x - it.x) / 10, -1, 1) * 16, dy = clamp((L.y - it.y) / 10, -1, 1) * 8 * bl;
    g.strokeStyle = 'rgba(200,30,60,.5)'; g.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g.beginPath(); g.moveTo(Math.cos(a) * 44, Math.sin(a) * 26 * bl); g.lineTo(Math.cos(a) * 27, Math.sin(a) * 16 * bl); g.stroke(); }
    g.fillStyle = '#c01438'; g.beginPath(); g.ellipse(dx, dy, 16, 16 * bl, 0, 0, 6.3); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(dx, dy, 7, 7 * bl, 0, 0, 6.3); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(dx - 4, dy - 4, 2.5, 0, 6.3); g.fill();
    g.restore();
  }
  function dClock(it) {
    g.save(); g.translate(it.x, it.y);
    g.fillStyle = '#e9dcc0'; g.strokeStyle = '#8a6a2c'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 40, 0, 6.3); g.fill(); g.stroke();
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * 31, Math.sin(a) * 31); g.lineTo(Math.cos(a) * 36, Math.sin(a) * 36); g.stroke(); }
    const mh = -t * 2.6 - 1.57, hh = -t * .22 - 1.57;
    g.strokeStyle = '#1a0a10'; g.lineCap = 'round';
    g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(mh) * 30, Math.sin(mh) * 30); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(hh) * 20, Math.sin(hh) * 20); g.stroke();
    g.fillStyle = '#c01438'; g.beginPath(); g.arc(0, 0, 4, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(60,20,20,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(14, -36); g.lineTo(6, -16); g.lineTo(18, -4); g.stroke();
    g.restore();
  }
  function dHat(it) {
    g.save(); g.translate(it.x, it.y + Math.sin(t * 1.6) * 6);
    g.fillStyle = '#241638'; g.fillRect(-22, -38, 44, 52);
    g.fillStyle = '#c01438'; g.fillRect(-22, -6, 44, 9);
    g.fillStyle = '#33204e'; g.beginPath(); g.ellipse(0, 14, 40, 9, 0, 0, 6.3); g.fill();
    const bl = Math.sin(t * .8) > .96 ? .1 : 1;
    g.fillStyle = '#ffe14a'; g.beginPath(); g.ellipse(-10, 30, 4, 4 * bl, 0, 0, 6.3); g.ellipse(10, 30, 4, 4 * bl, 0, 0, 6.3); g.fill();
    g.restore();
  }
  function dTeeth(it) {
    g.save(); g.translate(it.x, it.y + Math.sin(t * 1.3) * 5); g.scale(1 + Math.sin(t * 2) * .07, 1);
    g.fillStyle = '#14000a'; g.beginPath(); g.moveTo(-48, -6); g.quadraticCurveTo(0, 52, 48, -6); g.quadraticCurveTo(0, 10, -48, -6); g.fill();
    g.fillStyle = '#f4efe6';
    for (let i = 1; i < 10; i++) {
      const u = i / 10, x = -48 + 96 * u, yt = -6 + 32 * u * (1 - u), yb = -6 + 116 * u * (1 - u) * .5;
      g.beginPath(); g.moveTo(x - 4, yt); g.lineTo(x + 4, yt); g.lineTo(x, yt + 11); g.fill();
      g.beginPath(); g.moveTo(x - 4, yb + 1); g.lineTo(x + 4, yb + 1); g.lineTo(x, yb - 9); g.fill();
    }
    g.restore();
  }
  function dDoll(it) {
    g.save(); g.translate(it.x, it.y);
    g.fillStyle = '#6e2a5a'; g.beginPath(); g.moveTo(-24, 55); g.lineTo(-16, 18); g.lineTo(16, 18); g.lineTo(24, 55); g.closePath(); g.fill();
    g.fillStyle = '#f3e4d6'; g.fillRect(-12, 12, 24, 10);
    g.rotate(clamp((L.x - it.x) / 300, -.5, .5) * .8 + Math.sin(t * .7) * .03);
    g.fillStyle = '#2a1020'; g.beginPath(); g.arc(0, -4, 29, Math.PI, 0); g.fill();
    g.fillStyle = '#f3e4d6'; g.beginPath(); g.arc(0, 0, 26, 0, 6.3); g.fill();
    g.fillStyle = 'rgba(230,100,140,.75)'; g.beginPath(); g.arc(-15, 8, 6, 0, 6.3); g.arc(15, 8, 6, 0, 6.3); g.fill();
    g.fillStyle = '#0a0508'; g.beginPath(); g.arc(-9, -4, 5.5, 0, 6.3); g.arc(9, -4, 5.5, 0, 6.3); g.fill();
    g.strokeStyle = '#8a6a60'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-10, -22); g.lineTo(-4, -10); g.lineTo(-8, 0); g.stroke();
    g.strokeStyle = '#4a1a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 14); g.lineTo(10, 14); g.stroke();
    for (let i = -8; i <= 8; i += 4) { g.beginPath(); g.moveTo(i, 11); g.lineTo(i, 17); g.stroke(); }
    g.restore();
  }
  function dMonkey(it) {
    const up = Math.sin(t * .9) * .5 + .5;
    g.save(); g.translate(it.x, it.y + (1 - up) * 20);
    g.fillStyle = '#4b4b5a'; g.beginPath(); g.arc(-24, -6, 9, 0, 6.3); g.arc(24, -6, 9, 0, 6.3); g.arc(0, 0, 25, 0, 6.3); g.fill();
    g.fillStyle = '#8a8a9c'; g.beginPath(); g.ellipse(0, 4, 17, 15, 0, 0, 6.3); g.fill();
    g.save(); g.shadowColor = '#ff2040'; g.shadowBlur = 14; g.fillStyle = '#ff2f4e'; g.beginPath(); g.arc(-8, -2, 5, 0, 6.3); g.arc(8, -2, 5, 0, 6.3); g.fill(); g.restore();
    g.strokeStyle = '#1a1020'; g.lineWidth = 2; g.beginPath(); g.arc(0, 8, 8, .2, Math.PI - .2); g.stroke();
    g.strokeStyle = '#6a6a7c'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -25); g.lineTo(0, -38); g.stroke(); g.fillStyle = '#ff2f4e'; g.beginPath(); g.arc(0, -39, 3, 0, 6.3); g.fill();
    g.restore();
    g.fillStyle = '#3a1a4e'; g.beginPath(); g.roundRect ? g.roundRect(it.x - 42, it.y + 14, 84, 80, 12) : g.rect(it.x - 42, it.y + 14, 84, 80); g.fill();
  }
  const DRAW = { eye: dEye, clock: dClock, hat: dHat, teeth: dTeeth, doll: dDoll, monkey: dMonkey };

  function partyHat(x, y, col) {
    g.fillStyle = col; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.lineTo(x, y - 36); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 37, 5, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 9, y - 8); g.lineTo(x + 9, y - 8); g.stroke();
  }

  /* ---------- Ablauf ---------- */
  function say(text, whisper) {
    msgEl.textContent = text; msgEl.className = 'dark-msg show' + (whisper ? ' whisper' : '');
    msgT = whisper ? 2.6 : 5; if (whisper) whisperT = 2.6;
  }
  function renderSlots() {
    slotsEl.innerHTML = ITEMS.map(it => '<span class="slot' + (found.has(it.id) ? ' found' : '') + '" title="' + (found.has(it.id) ? it.id : '???') + '">' + (found.has(it.id) ? it.ico : '❔') + '</span>').join('') + '<b>' + found.size + ' / ' + winCount + '</b>';
  }
  function burst(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(40, 220); sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(.4, .9), col }); } }

  function start() {
    found = new Set(); prog = {}; watchers = []; sparks = []; scare = 0; flick = 0; lit = 0; idle = 0; hintT = 0;
    nextFlick = rand(6, 9); nextWatch = rand(3, 5); nextWhisper = rand(10, 14);
    state = 'playing'; ov.hidden = true; renderSlots(); cv.style.cursor = 'none';
    say(T('Das Licht ist ausgefallen. Such das Zelt ab ...', 'The power is out. Search the tent ...'), true);
    sfx('thump');
  }
  function showOv(title, text, label) {
    ovT.innerHTML = title; ovX.innerHTML = text; ovB.textContent = label; ov.hidden = false; cv.style.cursor = 'default';
  }
  function showMenu() {
    state = 'menu';
    showOv(T('Die dunkle Manege 🔦', 'The Dark Tent 🔦'),
      T('Das Licht ist ausgefallen, und du hast nur eine Taschenlampe. Im Zelt verstecken sich <b>6 unheimliche Dinge</b>.<br>' +
        'Halte den Lichtkegel auf etwas, bis der Ring voll ist, oder tipp drauf.<br><small>Und achte auf alles, was du <i>nicht</i> suchst ...</small>',
        'The power is out and all you have is a flashlight. <b>6 creepy things</b> are hiding in the tent.<br>' +
        'Hold the beam on something until the ring is full, or tap it.<br><small>And watch out for everything you are <i>not</i> looking for ...</small>'),
      T('Licht aus 🔦', 'Lights out 🔦'));
  }

  function find(it) {
    if (state !== 'playing' || found.has(it.id)) return;
    found.add(it.id); idle = 0; prog[it.id] = 0;
    burst(it.x, it.y, 26, '#8dff5a'); sfx('item'); sfx('glitch'); shake = .3;
    renderSlots(); say(it.msg);
    if (found.size === 3 && found.size < winCount) { setTimeout(() => { scare = .45; shake = .6; sfx('thump'); sfx('glitch'); }, 900); }
    if (found.size === winCount) setTimeout(win, 1400);
  }

  function win() {
    state = 'won'; sfx('fanfare'); sfx('win');
    if (window.FX) { window.FX.confetti(innerWidth / 2, innerHeight / 2, 120); window.FX.fireworks(6); }
    if (window.Quests) window.Quests.complete('grusel');
    say(T('Das Licht geht an ... alle haben Partyhüte auf. Es war die ganze Zeit eine Überraschung! 🎉', 'The lights come on ... everyone is wearing party hats. It was a surprise all along! 🎉'));
    showOv(T('ÜBERRASCHUNG! 🎉', 'SURPRISE! 🎉'), T('Alle 6 gefunden, und die waren nur hier, um mit dir zu feiern.<br><b>Alles Gute zum 12. Geburtstag, Leo!</b>', 'You found all 6 – and they were only here to celebrate with you.<br><b>Happy 12th birthday, Leo!</b>'), T('Nochmal im Dunkeln', 'Again in the dark'));
    cv.style.cursor = 'default';
  }

  /* ---------- Update ---------- */
  function update(dt) {
    t += dt;
    L.x += (L.tx - L.x) * Math.min(1, dt * 14); L.y += (L.ty - L.y) * Math.min(1, dt * 14);
    shake = Math.max(0, shake - dt); scare = Math.max(0, scare - dt); hintT = Math.max(0, hintT - dt);
    if (msgT > 0) { msgT -= dt; if (msgT <= 0 && state === 'playing') msgEl.className = 'dark-msg'; }
    lit = state === 'won' ? Math.min(1, lit + dt * .8) : Math.max(0, lit - dt * 2);
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .96; s.vy *= .96; s.life -= dt; if (s.life <= 0) sparks.splice(i, 1); }
    if (state !== 'playing') return;

    flick -= dt; nextFlick -= dt; nextWatch -= dt; nextWhisper -= dt; idle += dt;
    if (nextFlick <= 0) { flick = rand(.25, .6); nextFlick = rand(7, 12); sfx('glitch'); }

    if (nextWatch <= 0) {
      nextWatch = rand(5, 9);
      let x, y, n = 0;
      do { x = rand(70, W - 70); y = rand(90, H - 50); n++; } while (Math.hypot(x - L.x, y - L.y) < 240 && n < 20);
      watchers.push({ x, y, life: 4, gone: 0 });
    }
    for (let i = watchers.length - 1; i >= 0; i--) {
      const w = watchers[i];
      if (w.gone) { w.gone -= dt; if (w.gone <= 0) watchers.splice(i, 1); continue; }
      w.life -= dt;
      if (Math.hypot(w.x - L.x, w.y - L.y) < 130) { w.gone = .25; sfx('blow'); burst(w.x, w.y, 6, '#ff3050'); }
      else if (w.life <= 0) watchers.splice(i, 1);
    }
    if (nextWhisper <= 0) { nextWhisper = rand(10, 15); if (msgT <= 0) say(WHISPERS[Math.floor(Math.random() * WHISPERS.length)], true); }
    if (idle > 28 && hintT <= 0 && Math.floor(idle) % 28 === 0) { say(T('Tipp: Halte das Licht ruhig auf einer Stelle. Oder drück auf „Tipp“.', 'Tip: Hold the light steady on one spot. Or press “Hint”.'), true); idle += 1; }

    if (flick <= 0) {
      for (const it of ITEMS) {
        if (found.has(it.id)) continue;
        const d = Math.hypot(it.x - L.x, it.y - L.y);
        prog[it.id] = d < 48 ? (prog[it.id] || 0) + dt / .85 : Math.max(0, (prog[it.id] || 0) - dt * 2);
        if (prog[it.id] >= 1) find(it);
      }
    }
  }

  /* ---------- Zeichnen ---------- */
  function draw() {
    g.save();
    if (shake > 0) g.translate(rand(-1, 1) * shake * 12, rand(-1, 1) * shake * 12);
    g.drawImage(bg, 0, 0);
    ITEMS.forEach(it => DRAW[it.id](it));
    if (lit > 0) {
      g.save(); g.globalAlpha = lit;
      const cols = ['#ff3d9a', '#3df2ff', '#ffd23d', '#8dff5a', '#b07bff', '#ff8ad8'];
      ITEMS.forEach((it, i) => partyHat(it.x + (it.id === 'doll' ? 8 : 0), it.y - (it.id === 'eye' ? 30 : it.id === 'hat' ? 42 : it.id === 'clock' ? 42 : it.id === 'teeth' ? 22 : 30), cols[i % 6]));
      g.restore();
    }
    // Dunkelheit
    const a = .975 * (1 - lit);
    if (a > .01) {
      if (flick > 0) { g.fillStyle = 'rgba(2,0,8,' + Math.min(.995, a + .02) + ')'; g.fillRect(-20, -20, W + 40, H + 40); }
      else {
        const R = 128 * (1 + .03 * Math.sin(t * 17) + (watchers.length ? (Math.random() - .5) * .04 : 0));
        const gr = g.createRadialGradient(L.x, L.y, R * .22, L.x, L.y, R);
        gr.addColorStop(0, 'rgba(2,0,8,0)'); gr.addColorStop(.7, 'rgba(2,0,8,' + (a * .4) + ')'); gr.addColorStop(1, 'rgba(2,0,8,' + a + ')');
        g.fillStyle = gr; g.fillRect(-20, -20, W + 40, H + 40);
        g.save(); g.globalCompositeOperation = 'lighter';
        const wg = g.createRadialGradient(L.x, L.y, 0, L.x, L.y, R * .8); wg.addColorStop(0, 'rgba(255,225,150,' + (.16 * (1 - lit)) + ')'); wg.addColorStop(1, 'rgba(255,225,150,0)');
        g.fillStyle = wg; g.fillRect(L.x - R, L.y - R, R * 2, R * 2); g.restore();
      }
    }
    // gefundene Dinge bleiben leicht sichtbar
    if (lit < 1) {
      g.save(); g.globalAlpha = .5 * (1 - lit); g.shadowColor = '#8dff5a'; g.shadowBlur = 20;
      ITEMS.forEach(it => { if (found.has(it.id)) DRAW[it.id](it); });
      g.restore();
    }
    // Beobachter im Dunkeln
    for (const w of watchers) {
      const al = w.gone ? w.gone / .25 : Math.min(1, (4 - w.life) * 2) * (w.life < .6 ? w.life / .6 : 1);
      g.save(); g.globalAlpha = Math.max(0, al) * (1 - lit); g.shadowColor = '#ff2040'; g.shadowBlur = 16; g.fillStyle = '#ff3050';
      const bl = Math.sin(t * 3 + w.x) > .93 ? .15 : 1;
      g.beginPath(); g.ellipse(w.x - 11, w.y, 6, 4 * bl, 0, 0, 6.3); g.ellipse(w.x + 11, w.y, 6, 4 * bl, 0, 0, 6.3); g.fill(); g.restore();
    }
    // Fortschrittsringe + Tipp
    for (const it of ITEMS) {
      const p = prog[it.id] || 0;
      if (p > .02 && !found.has(it.id)) {
        g.strokeStyle = '#8dff5a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(it.x, it.y, 56, -1.57, -1.57 + p * 6.283); g.stroke();
      }
    }
    if (hintT > 0) {
      const un = ITEMS.filter(i => !found.has(i.id)).sort((p, q) => Math.hypot(p.x - L.x, p.y - L.y) - Math.hypot(q.x - L.x, q.y - L.y))[0];
      if (un) { g.strokeStyle = 'rgba(255,225,100,' + Math.min(1, hintT) * .85 + ')'; g.lineWidth = 3; g.setLineDash([8, 8]); g.beginPath(); g.arc(un.x, un.y, 62 + Math.sin(t * 8) * 4, 0, 6.3); g.stroke(); g.setLineDash([]); }
    }
    for (const s of sparks) { g.globalAlpha = Math.max(0, s.life); g.fillStyle = s.col; g.fillRect(s.x, s.y, 3, 3); }
    g.globalAlpha = 1;
    // Schreck-Moment
    if (scare > 0) {
      const k = scare / .45;
      g.fillStyle = 'rgba(40,0,10,' + (.55 + k * .4) + ')'; g.fillRect(-20, -20, W + 40, H + 40);
      const s = 1 + (1 - k) * 1.4; g.save(); g.translate(W / 2 + rand(-8, 8), H / 2 + rand(-8, 8)); g.scale(s, s);
      g.fillStyle = '#f1ebdd'; g.beginPath(); g.ellipse(0, 0, 150, 90, 0, 0, 6.3); g.fill();
      g.fillStyle = '#c01438'; g.beginPath(); g.arc(0, 0, 56, 0, 6.3); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, 24, 0, 6.3); g.fill();
      g.restore();
      g.fillStyle = 'rgba(61,242,255,.18)'; g.fillRect(0, rand(0, H), W, rand(6, 30));
    }
    // Taschenlampen-Punkt
    if (state === 'playing' && flick <= 0) { g.strokeStyle = 'rgba(255,240,200,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(L.x, L.y, 8, 0, 6.3); g.stroke(); }
    g.restore();
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible || document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    update(dt); draw();
  }

  /* ---------- Eingaben ---------- */
  const toLocal = e => { const r = cv.getBoundingClientRect(); L.tx = (e.clientX - r.left) * W / r.width; L.ty = (e.clientY - r.top) * H / r.height; };
  cv.addEventListener('pointermove', toLocal);
  cv.addEventListener('pointerdown', e => {
    toLocal(e);
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    if (state !== 'playing') return;
    const it = ITEMS.find(i => !found.has(i.id) && Math.hypot(i.x - L.tx, i.y - L.ty) < 62);
    if (it) find(it);
  });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  ovB.addEventListener('click', () => { sfx('click'); start(); });
  hintBtn.addEventListener('click', () => { if (state !== 'playing') return; hintT = 1.8; sfx('click'); idle = 0; });
  droneBtn.addEventListener('click', () => {
    const on = droneBtn.getAttribute('aria-pressed') !== 'true';
    window.Sound.resume(); window.Sound.drone(on);
    droneBtn.setAttribute('aria-pressed', on); droneBtn.textContent = on ? T('🔊 Gruselmusik an', '🔊 Spooky music on') : T('🔇 Gruselmusik aus', '🔇 Spooky music off');
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: .1 }).observe(cv);

  window.LeoDark = {
    get state() { return state; },
    get found() { return found.size; },
    start, find: i => find(ITEMS[i]),
    sim(sec) { for (let i = 0; i < sec * 60; i++) update(1 / 60); draw(); },
    light(x, y) { L.x = L.tx = x; L.y = L.ty = y; }
  };

  renderSlots(); showMenu();
  requestAnimationFrame(n => { last = n; loop(n); });
})();
