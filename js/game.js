/* ============================================================
   AFFEN-JAGD IM ALL
   Du bist der Lava-Affe und musst alle Glitch-Affen taggen.
   Aber Vorsicht: Der Direktor schwebt durch die Manege...
   ============================================================ */
(function () {
  'use strict';
  const cv = document.getElementById('gameCanvas');
  if (!cv) return;
  const g = cv.getContext('2d');
  const W = 900, H = 560;
  cv.width = W; cv.height = H;

  const $ = id => document.getElementById(id);
  const ov = $('gameOverlay'), ovT = $('goTitle'), ovX = $('goText'), ovB = $('goBtn'), dashBtn = $('dashBtn');
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sfx = (n, ...a) => { try { const s = window.Sound && window.Sound.fx; if (s && s[n]) s[n](...a); } catch (e) {} };

  const CFG = {
    1: { apes: 7,  time: 60, dark: 0,   bossAt: 14, bossSp: 62,  apeSp: 150 },
    2: { apes: 9,  time: 55, dark: 270, bossAt: 9,  bossSp: 82,  apeSp: 168 },
    3: { apes: 11, time: 50, dark: 200, bossAt: 5,  bossSp: 100, apeSp: 186 }
  };
  const NEON = ['#3df2ff', '#ff3d9a', '#ffd23d', '#8dff5a', '#b07bff', '#ff8ad8'];
  const QUOTES = T(['»Die Show ist noch nicht vorbei...«', '»Bleib doch noch ein bisschen!«', '»Ich sehe dich, kleiner Astronaut.«', '»Tag! Du bist es!«', '»Applaus, Applaus...«'], ['"The show is not over yet..."', '"Stay a little longer!"', '"I see you, little astronaut."', '"Tag! You are it!"', '"Applause, applause..."']);

  let state = 'menu', level = 1, score = 0, levelScore0 = 0;
  let best = +(localStorage.getItem('leo.best') || 0);
  let P, apes = [], rocks = [], items = [], parts = [], pops = [], boss = null;
  let timeLeft = 0, lives = 3, tagged = 0, combo = 0, comboT = 0, dashT = 0, dashCd = 0, invul = 0, shake = 0, flash = 0;
  let warnT = 0, itemT = 0, tt = 0, msg = '', msgT = 0, last = 0, bossT = 0, quoteT = 0, visible = true, tickT = 0, lastTap = 0;
  const keys = {};
  const ptr = { down: false, x: 0, y: 0 };

  // Hintergrundsterne im Spielfeld
  const bgStars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, z: Math.random() * 1.5 + .3 }));

  /* ---------- Spielstart ---------- */
  function say(t, secs) { msg = t; msgT = secs || 3; }

  function startLevel(l) {
    level = l; const c = CFG[l];
    P = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 20, face: 1 };
    apes = []; items = []; parts = []; pops = []; boss = null; rocks = [];
    for (let i = 0; i < 4 + l; i++) {
      let r = rand(26, 46), x, y, tries = 0;
      do { x = rand(r + 30, W - r - 30); y = rand(r + 70, H - r - 30); tries++; }
      while ((Math.hypot(x - P.x, y - P.y) < r + 110 || rocks.some(o => Math.hypot(x - o.x, y - o.y) < r + o.r + 60)) && tries < 60);
      rocks.push({ x, y, r, rot: rand(0, 6.28), rs: rand(-.4, .4), seed: rand(0, 1000) });
    }
    for (let i = 0; i < c.apes; i++) {
      let x, y, tries = 0;
      do { x = rand(40, W - 40); y = rand(80, H - 40); tries++; }
      while ((Math.hypot(x - P.x, y - P.y) < 220 || rocks.some(o => Math.hypot(x - o.x, y - o.y) < o.r + 26)) && tries < 80);
      apes.push({ x, y, vx: 0, vy: 0, r: 15, col: NEON[i % NEON.length], wa: rand(0, 6.28), dir: Math.random() < .5 ? -1 : 1, tagged: false, pop: 0, glitch: 0, seed: rand(0, 100) });
    }
    timeLeft = c.time; lives = 3; tagged = 0; combo = 0; comboT = 0; dashT = 0; dashCd = 0; invul = 0;
    itemT = rand(7, 11); bossT = c.bossAt; quoteT = 12; shake = 0; flash = 0; levelScore0 = score;
    state = 'playing'; ov.hidden = true; syncMusic();
    say(level === 1 ? T('Tagge alle Glitch-Affen!', 'Tag all the Glitch Monkeys!') : level === 2 ? T('Das Licht geht aus...', 'The lights are going out...') : T('Er ist wütend. Lauf!', 'He is furious. Run!'), 3.5);
  }

  function showOv(title, text, label, fn) {
    ovT.textContent = title; ovX.innerHTML = text; ovB.textContent = label; ovB.onclick = () => { sfx('click'); fn(); };
    ov.hidden = false; syncMusic();
  }

  function showMenu() {
    state = 'menu';
    showOv(T('Affen-Jagd im All', 'Monkey Tag in Space'),
      T('Du bist der <b style="color:#ff6a1f">Lava-Affe</b>! Tagge alle <b style="color:#3df2ff">Glitch-Affen</b>, bevor die Zeit abläuft – und weich dem <b style="color:#b07bff">Direktor</b> aus.',
        'You are the <b style="color:#ff6a1f">Lava Monkey</b>! Tag all the <b style="color:#3df2ff">Glitch Monkeys</b> before time runs out – and dodge the <b style="color:#b07bff">Director</b>.') +
      T('<br><small>🖥️ WASD / Pfeiltasten &nbsp;·&nbsp; Leertaste = Schwung-Sprung (macht dich kurz unverwundbar) &nbsp;·&nbsp; 📱 Finger gedrückt halten = hinlaufen, doppeltippen = Sprung</small>',
        '<br><small>🖥️ WASD / arrow keys &nbsp;·&nbsp; Space bar = swing dash (makes you briefly invincible) &nbsp;·&nbsp; 📱 hold your finger down = run there, double-tap = dash</small>') +
      (best ? T('<br><small>🏆 Dein Rekord: ' + best + ' Punkte</small>', '<br><small>🏆 Your record: ' + best + ' points</small>') : ''),
      T('Spiel starten', 'Start game'), () => { score = 0; startLevel(1); });
  }

  function winLevel() {
    state = 'levelwin';
    const bonus = Math.ceil(timeLeft) * 10; score += bonus;
    if (score > best) { best = score; localStorage.setItem('leo.best', best); }
    sfx('win');
    for (let i = 0; i < 40; i++) burst(rand(100, W - 100), rand(80, H - 80), NEON[i % NEON.length], 1);
    if (level < 3) {
      showOv(T('Level ' + level + ' geschafft! 🎉', 'Level ' + level + ' complete! 🎉'),
        T('Zeitbonus: <b>+' + bonus + '</b> &nbsp;·&nbsp; Punkte: <b>' + score + '</b><br><small>' +
          (level === 1 ? 'Achtung: Im nächsten Level geht das Licht aus...' : 'Letztes Level: Der Direktor ist richtig sauer.') + '</small>',
          'Time bonus: <b>+' + bonus + '</b> &nbsp;·&nbsp; Points: <b>' + score + '</b><br><small>' +
          (level === 1 ? 'Watch out: the lights go out in the next level...' : 'Final level: the Director is really angry.') + '</small>'),
        T('Weiter zu Level ', 'On to level ') + (level + 1), () => startLevel(level + 1));
    } else {
      showOv(T('Du bist der Affen-König des Alls! 👑', 'You are the Monkey King of space! 👑'),
        T('Alle Glitch-Affen getaggt, den Direktor ausgetrickst.<br>Endpunktzahl: <b>' + score + '</b> &nbsp;·&nbsp; Rekord: <b>' + best + '</b>',
          'All Glitch Monkeys tagged, Director outsmarted.<br>Final score: <b>' + score + '</b> &nbsp;·&nbsp; Record: <b>' + best + '</b>'),
        T('Nochmal spielen', 'Play again'), () => { score = 0; startLevel(1); });
      if (window.Quests) window.Quests.complete('game');
      if (window.FX) window.FX.fireworks(6);
    }
  }

  function lose(reason) {
    state = 'over'; sfx('lose');
    if (score > best) { best = score; localStorage.setItem('leo.best', best); }
    showOv(T('Die Show ist vorbei 💀', 'The show is over 💀'), reason + T('<br>Punkte: <b>', '<br>Points: <b>') + score + '</b>',
      T('Level ' + level + ' nochmal', 'Retry level ' + level), () => { score = levelScore0; startLevel(level); });
  }

  /* ---------- Effekte ---------- */
  function burst(x, y, col, n) {
    for (let i = 0; i < (n || 14); i++) {
      const a = rand(0, 6.28), s = rand(60, 260);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(.4, .9), max: .9, col, r: rand(2, 5) });
    }
  }
  function pop(x, y, txt, col) { pops.push({ x, y, txt, col: col || '#fff', life: 1 }); }

  /* ---------- Aktionen ---------- */
  function dash() {
    if (state !== 'playing' || dashCd > 0) return;
    let ix = 0, iy = 0;
    if (keys.arrowleft || keys.a) ix--; if (keys.arrowright || keys.d) ix++;
    if (keys.arrowup || keys.w) iy--; if (keys.arrowdown || keys.s) iy++;
    if (ptr.down) { const dx = ptr.x - P.x, dy = ptr.y - P.y, d = Math.hypot(dx, dy); if (d > 14) { ix = dx / d; iy = dy / d; } }
    if (!ix && !iy) { const sp = Math.hypot(P.vx, P.vy); if (sp > 20) { ix = P.vx / sp; iy = P.vy / sp; } else { ix = P.face; } }
    const l = Math.hypot(ix, iy) || 1;
    P.vx = ix / l * 560; P.vy = iy / l * 560;
    dashT = .22; dashCd = 1.6; sfx('dash');
    for (let i = 0; i < 8; i++) parts.push({ x: P.x, y: P.y, vx: rand(-60, 60), vy: rand(-60, 60), life: .4, max: .4, col: '#ff6a1f', r: rand(3, 6) });
  }

  function tag(a) {
    a.tagged = true; a.pop = .35; tagged++;
    combo = comboT > 0 ? combo + 1 : 1; comboT = 2.2;
    const pts = 100 * combo; score += pts;
    pop(a.x, a.y - 22, '+' + pts + (combo > 1 ? '  x' + combo : ''), '#ffd23d');
    burst(a.x, a.y, '#ff6a1f', 18); sfx('tag', combo);
    if (tagged >= apes.length) winLevel();
  }

  function hitPlayer() {
    lives--; invul = 2.2; shake = .5; flash = .55; sfx('hurt');
    const dx = P.x - boss.x, dy = P.y - boss.y, d = Math.hypot(dx, dy) || 1;
    P.vx = dx / d * 380; P.vy = dy / d * 380;
    burst(P.x, P.y, '#ff3d3d', 24);
    if (lives <= 0) lose(T('Der Direktor hat dich geschnappt...', 'The Director caught you...'));
    else say(lives === 1 ? T('Nur noch ein Leben!', 'Only one life left!') : T('Autsch! Springen macht unverwundbar.', 'Ouch! Dashing makes you invincible.'), 2.5);
  }

  function collideRocks(o, extra) {
    for (const k of rocks) {
      const dx = o.x - k.x, dy = o.y - k.y, d = Math.hypot(dx, dy) || 1, m = o.r + k.r * .92 + (extra || 0);
      if (d < m) { o.x = k.x + dx / d * m; o.y = k.y + dy / d * m; }
    }
  }

  /* ---------- Update ---------- */
  function update(dt) {
    tt += dt;
    const c = CFG[level];

    // Partikel & Text laufen immer
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .97; p.life -= dt;
      if (p.life <= 0) parts.splice(i, 1);
    }
    for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 30 * dt; pops[i].life -= dt * .9; if (pops[i].life <= 0) pops.splice(i, 1); }
    if (msgT > 0) msgT -= dt;
    shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);
    if (state !== 'playing') return;

    timeLeft -= dt; comboT -= dt; dashT -= dt; dashCd -= dt; invul -= dt;
    if (timeLeft <= 10 && timeLeft > 0) { tickT -= dt; if (tickT <= 0) { tickT = 1; sfx('tick'); } }
    if (timeLeft <= 0) { timeLeft = 0; lose(T('Die Zeit ist abgelaufen!', 'Time is up!')); return; }

    // Eingabe
    let ix = 0, iy = 0;
    if (keys.arrowleft || keys.a) ix--; if (keys.arrowright || keys.d) ix++;
    if (keys.arrowup || keys.w) iy--; if (keys.arrowdown || keys.s) iy++;
    if (ptr.down) { const dx = ptr.x - P.x, dy = ptr.y - P.y, d = Math.hypot(dx, dy); if (d > 14) { ix += dx / d; iy += dy / d; } }
    const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
    const dashing = dashT > 0, max = dashing ? 560 : 250;
    P.vx += ix * (dashing ? 3000 : 1500) * dt; P.vy += iy * (dashing ? 3000 : 1500) * dt;
    const f = Math.exp(-(il > 0 ? 2.2 : 3.8) * dt); P.vx *= f; P.vy *= f;
    const sp = Math.hypot(P.vx, P.vy);
    if (sp > max) { P.vx *= max / sp; P.vy *= max / sp; }
    if (Math.abs(P.vx) > 8) P.face = P.vx > 0 ? 1 : -1;
    P.x = clamp(P.x + P.vx * dt, P.r + 6, W - P.r - 6);
    P.y = clamp(P.y + P.vy * dt, P.r + 44, H - P.r - 6);
    collideRocks(P);
    for (const k of rocks) k.rot += k.rs * dt;

    // Affen
    for (const a of apes) {
      if (a.tagged) { a.pop -= dt; continue; }
      const dx = a.x - P.x, dy = a.y - P.y, d = Math.hypot(dx, dy) || 1;
      let ax = 0, ay = 0, speed = c.apeSp;
      if (d < 240) {
        ax = dx / d; ay = dy / d;
        // Wände abstoßen + seitlich ausweichen, damit sie nicht in Ecken kleben
        if (a.x < 90) ax += (90 - a.x) / 60; if (a.x > W - 90) ax -= (a.x - (W - 90)) / 60;
        if (a.y < 130) ay += (130 - a.y) / 60; if (a.y > H - 90) ay -= (a.y - (H - 90)) / 60;
        ax += -ay * a.dir * .55; ay += ax * a.dir * .55;
        if (Math.random() < dt * .4) a.dir *= -1;
        a.glitch = Math.max(a.glitch, d < 110 ? .12 : 0);
      } else {
        a.wa += rand(-1, 1) * dt * 3; ax = Math.cos(a.wa) * .45; ay = Math.sin(a.wa) * .45;
        if (a.x < 60 || a.x > W - 60 || a.y < 100 || a.y > H - 60) { const t = Math.atan2(H / 2 - a.y, W / 2 - a.x); a.wa = t; }
      }
      const l = Math.hypot(ax, ay) || 1;
      a.vx += (ax / l * speed - a.vx) * Math.min(1, dt * 6);
      a.vy += (ay / l * speed - a.vy) * Math.min(1, dt * 6);
      a.x = clamp(a.x + a.vx * dt, a.r, W - a.r);
      a.y = clamp(a.y + a.vy * dt, a.r + 44, H - a.r);
      collideRocks(a, 2);
      a.glitch = Math.max(0, a.glitch - dt);
      if (Math.random() < dt * .25) a.glitch = .18;
      if (d < P.r + a.r + 8) tag(a);
      if (state !== 'playing') return;
    }

    // Direktor
    if (!boss) {
      bossT -= dt;
      if (bossT <= 0) {
        const side = Math.floor(Math.random() * 4);
        boss = { x: side === 0 ? -40 : side === 1 ? W + 40 : rand(100, W - 100), y: side === 2 ? -40 : side === 3 ? H + 40 : rand(100, H - 100), r: 32, vx: 0, vy: 0 };
        say(T('Der Direktor ist erwacht!', 'The Director has awakened!'), 3); sfx('thump'); shake = .4;
      }
    } else {
      const dx = P.x - boss.x, dy = P.y - boss.y, d = Math.hypot(dx, dy) || 1;
      const slow = timeLeft < 15 ? 1.2 : 1;
      boss.vx += (dx / d * c.bossSp * slow - boss.vx) * Math.min(1, dt * 1.6);
      boss.vy += (dy / d * c.bossSp * slow - boss.vy) * Math.min(1, dt * 1.6);
      boss.x += boss.vx * dt; boss.y += boss.vy * dt;
      if (invul <= 0 && dashT <= 0 && d < P.r + boss.r * .8) hitPlayer();
      warnT -= dt; if (d < 200 && warnT <= 0) { warnT = d < 110 ? .3 : .6; sfx('warn'); }
      quoteT -= dt;
      if (quoteT <= 0) { quoteT = rand(11, 16); say(QUOTES[Math.floor(Math.random() * QUOTES.length)], 3); }
    }

    // Items
    itemT -= dt;
    if (itemT <= 0 && items.length < 2) {
      itemT = rand(8, 12);
      const type = lives < 3 && Math.random() < .5 ? 'banana' : 'star';
      let x, y, tries = 0;
      do { x = rand(60, W - 60); y = rand(90, H - 60); tries++; } while (rocks.some(o => Math.hypot(x - o.x, y - o.y) < o.r + 30) && tries < 40);
      items.push({ x, y, type, age: 0 });
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.age += dt;
      if (Math.hypot(it.x - P.x, it.y - P.y) < P.r + 20) {
        items.splice(i, 1); sfx('item'); dashCd = 0; burst(it.x, it.y, '#ffd23d', 12);
        if (it.type === 'star') { timeLeft += 4; score += 50; pop(it.x, it.y - 20, T('+4 Sek.', '+4 sec'), '#ffd23d'); }
        else if (lives < 3) { lives++; pop(it.x, it.y - 20, T('+1 Leben', '+1 life'), '#ff7ab8'); }
        else { score += 150; pop(it.x, it.y - 20, '+150', '#ffd23d'); }
      } else if (it.age > 14) items.splice(i, 1);
    }
  }

  /* ---------- Zeichnen ---------- */
  function ape(x, y, r, col, o) {
    o = o || {};
    const swing = Math.sin((o.t || 0) * 10) * (o.moving ? .45 : .08);
    g.save(); g.translate(x, y); g.scale((o.face || 1) * (o.scale || 1), o.scale || 1);
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = 24; }
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round';
    g.lineWidth = r * .55;
    g.beginPath(); g.moveTo(-r * .6, -r * .1); g.lineTo(-r * 1.2, r * .45 + swing * r); g.stroke();
    g.beginPath(); g.moveTo(r * .6, -r * .1); g.lineTo(r * 1.2, r * .45 - swing * r); g.stroke();
    g.beginPath(); g.arc(-r * 1.2, r * .5 + swing * r, r * .3, 0, 6.3); g.fill();
    g.beginPath(); g.arc(r * 1.2, r * .5 - swing * r, r * .3, 0, 6.3); g.fill();
    g.beginPath(); g.ellipse(0, r * .15, r * .85, r * .95, 0, 0, 6.3); g.fill();
    g.beginPath(); g.arc(-r * .55, -r * .95, r * .2, 0, 6.3); g.arc(r * .55, -r * .95, r * .2, 0, 6.3); g.fill();
    g.beginPath(); g.arc(0, -r * .75, r * .62, 0, 6.3); g.fill();
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,240,220,.4)';
    g.beginPath(); g.ellipse(0, r * .25, r * .5, r * .55, 0, 0, 6.3); g.fill();
    g.beginPath(); g.ellipse(0, -r * .66, r * .42, r * .38, 0, 0, 6.3); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(-r * .19, -r * .8, r * .13, 0, 6.3); g.arc(r * .19, -r * .8, r * .13, 0, 6.3); g.fill();
    g.fillStyle = o.eye || '#150a25';
    g.beginPath(); g.arc(-r * .16, -r * .8, r * .07, 0, 6.3); g.arc(r * .22, -r * .8, r * .07, 0, 6.3); g.fill();
    g.strokeStyle = '#150a25'; g.lineWidth = Math.max(1.5, r * .06);
    g.beginPath(); g.arc(0, -r * .55, r * .13, .15, Math.PI - .15); g.stroke();
    g.restore();
  }

  function rock(k) {
    g.save(); g.translate(k.x, k.y); g.rotate(k.rot);
    g.beginPath();
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283, rr = k.r * (.82 + .18 * Math.sin(k.seed + i * 2.3) * Math.cos(k.seed * .7 + i * 1.1));
      g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath();
    const gr = g.createRadialGradient(-k.r * .3, -k.r * .3, 4, 0, 0, k.r);
    gr.addColorStop(0, '#6d5f8c'); gr.addColorStop(1, '#2a2142');
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(180,150,255,.35)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath(); g.arc(k.r * .25, k.r * .1, k.r * .18, 0, 6.3); g.arc(-k.r * .3, k.r * .3, k.r * .12, 0, 6.3); g.fill();
    g.restore();
  }

  function drawBoss() {
    const b = boss, bob = Math.sin(tt * 3) * 5;
    const ex = clamp((P.x - b.x) / 60, -1, 1) * 7, ey = clamp((P.y - b.y) / 60, -1, 1) * 7;
    g.save(); g.translate(b.x, b.y + bob);
    g.shadowColor = '#b07bff'; g.shadowBlur = 30;
    // Hut
    g.fillStyle = '#1b1030';
    g.beginPath(); g.moveTo(-26, -26); g.lineTo(-20, -66); g.lineTo(20, -66); g.lineTo(26, -26); g.closePath(); g.fill();
    g.fillRect(-40, -30, 80, 8);
    g.fillStyle = '#ff3d9a'; g.fillRect(-21, -42, 42, 8);
    g.shadowBlur = 0;
    // Auge
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 34, 28, 0, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(255,60,90,.55)'; g.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + .3; g.beginPath(); g.moveTo(Math.cos(a) * 32, Math.sin(a) * 26); g.lineTo(Math.cos(a) * 18, Math.sin(a) * 14); g.stroke(); }
    g.fillStyle = '#ff2f5e'; g.beginPath(); g.arc(ex, ey, 13, 0, 6.3); g.fill();
    g.fillStyle = '#12001a'; g.beginPath(); g.arc(ex, ey, 6.5, 0, 6.3); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 3, ey - 3, 2.5, 0, 6.3); g.fill();
    // Zähne
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-30, 30);
    for (let i = 0; i < 8; i++) g.lineTo(-30 + i * 8.6 + 4.3, i % 2 ? 30 : 46);
    g.lineTo(30, 30); g.closePath(); g.fill();
    g.fillStyle = '#1b1030'; g.fillRect(-32, 28, 64, 3);
    // Handschuhe
    g.fillStyle = '#fff';
    const hv = Math.sin(tt * 4) * 6;
    g.beginPath(); g.arc(-52, 10 + hv, 9, 0, 6.3); g.arc(52, 10 - hv, 9, 0, 6.3); g.fill();
    g.restore();
  }

  function draw() {
    const c = CFG[level] || CFG[1];
    g.save();
    if (shake > 0) g.translate(rand(-1, 1) * shake * 14, rand(-1, 1) * shake * 14);

    // Hintergrund
    const bg = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 560);
    bg.addColorStop(0, '#1b0f3d'); bg.addColorStop(1, '#07040f');
    g.fillStyle = bg; g.fillRect(-20, -20, W + 40, H + 40);
    for (const s of bgStars) {
      s.x -= s.z * .15; if (s.x < 0) s.x += W;
      g.fillStyle = 'rgba(255,255,255,' + (.2 + s.z * .25) + ')'; g.fillRect(s.x, s.y, s.z, s.z);
    }
    // Zirkus-Ring
    g.strokeStyle = 'rgba(138,77,255,.35)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(W / 2, H / 2 + 20, 360, 210, 0, 0, 6.3); g.stroke();
    g.strokeStyle = 'rgba(255,61,154,.2)'; g.beginPath(); g.ellipse(W / 2, H / 2 + 20, 250, 140, 0, 0, 6.3); g.stroke();
    // Lichterkette am Rand
    for (let i = 0; i < 46; i++) {
      const px = 10 + i * (W - 20) / 45;
      const on = (Math.floor(tt * 3) + i) % 3 === 0;
      g.fillStyle = on ? ['#ff3d9a', '#ffd23d', '#3df2ff'][i % 3] : 'rgba(255,255,255,.12)';
      g.beginPath(); g.arc(px, H - 6, 2.6, 0, 6.3); g.fill();
      g.beginPath(); g.arc(px, 48, 2.6, 0, 6.3); g.fill();
    }

    rocks.forEach(rock);

    for (const it of items) {
      const by = Math.sin(it.age * 4) * 4;
      g.save(); g.shadowColor = '#ffd23d'; g.shadowBlur = 18; g.font = '30px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (it.age > 10 && Math.floor(it.age * 6) % 2) g.globalAlpha = .35;
      g.fillText(it.type === 'star' ? '⭐' : '🍌', it.x, it.y + by); g.restore();
    }

    // Affen nach Tiefe sortiert
    const drawn = apes.filter(a => !(a.tagged && a.pop <= 0)).sort((a, b) => a.y - b.y);
    for (const a of drawn) {
      const moving = Math.hypot(a.vx, a.vy) > 30;
      const o = { t: tt + a.seed, moving, face: a.vx >= 0 ? 1 : -1, glow: a.tagged ? '#ff6a1f' : a.col };
      if (a.tagged) {
        const k = Math.max(0, a.pop / .35);
        ape(a.x, a.y, a.r, '#ff6a1f', Object.assign(o, { scale: .6 + k * .7 }));
        continue;
      }
      if (a.glitch > 0) {
        g.save(); g.globalAlpha = .6;
        ape(a.x + 5, a.y, a.r, '#3df2ff', { t: tt + a.seed, moving, face: o.face });
        ape(a.x - 5, a.y + 1, a.r, '#ff3d9a', { t: tt + a.seed, moving, face: o.face });
        g.restore();
      }
      ape(a.x, a.y, a.r, a.col, o);
    }

    if (boss) drawBoss();

    // Spieler
    if (P) {
      const blink = invul > 0 && Math.floor(invul * 14) % 2;
      if (!blink) {
        if (dashT > 0) { g.save(); g.globalAlpha = .35; ape(P.x - P.vx * .03, P.y - P.vy * .03, P.r, '#ff6a1f', { t: tt, face: P.face, moving: true }); g.restore(); }
        ape(P.x, P.y, P.r, '#ff6a1f', { t: tt, moving: Math.hypot(P.vx, P.vy) > 40, face: P.face, glow: '#ff3d00', eye: '#fff' });
        g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '12px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(T('DU', 'YOU'), P.x, P.y - P.r * 1.75);
      }
    }

    for (const p of parts) { g.globalAlpha = Math.max(0, p.life / p.max); g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.3); g.fill(); }
    g.globalAlpha = 1;
    g.font = '20px Bungee, Impact, sans-serif'; g.textAlign = 'center';
    for (const p of pops) { g.globalAlpha = clamp(p.life, 0, 1); g.fillStyle = p.col; g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeText(p.txt, p.x, p.y); g.fillText(p.txt, p.x, p.y); }
    g.globalAlpha = 1;

    // Dunkelheit (Level 2 + 3): nur ein Lichtkegel um dich herum
    if (c.dark && P && (state === 'playing' || state === 'over')) {
      const R = c.dark * (1 + .03 * Math.sin(tt * 13) + (boss && Math.hypot(boss.x - P.x, boss.y - P.y) < 200 ? (Math.random() - .5) * .12 : 0));
      const gr = g.createRadialGradient(P.x, P.y, R * .35, P.x, P.y, R);
      gr.addColorStop(0, 'rgba(2,0,8,0)'); gr.addColorStop(1, 'rgba(2,0,8,.97)');
      g.fillStyle = gr; g.fillRect(-20, -20, W + 40, H + 40);
      // leuchtende Augen im Dunkeln
      g.save(); g.shadowBlur = 12;
      for (const a of apes) {
        if (a.tagged || Math.hypot(a.x - P.x, a.y - P.y) < R * .8) continue;
        g.shadowColor = a.col; g.fillStyle = '#fff';
        g.beginPath(); g.arc(a.x - 4, a.y - 12, 2.4, 0, 6.3); g.arc(a.x + 4, a.y - 12, 2.4, 0, 6.3); g.fill();
      }
      if (boss && Math.hypot(boss.x - P.x, boss.y - P.y) > R * .8) {
        g.shadowColor = '#ff2f5e'; g.fillStyle = '#ff2f5e';
        g.beginPath(); g.arc(boss.x, boss.y + Math.sin(tt * 3) * 5, 8, 0, 6.3); g.fill();
      }
      g.restore();
    }

    if (flash > 0) { g.fillStyle = 'rgba(255,30,60,' + flash * .5 + ')'; g.fillRect(-20, -20, W + 40, H + 40); }
    g.restore();

    drawHud();
  }

  function drawHud() {
    g.fillStyle = 'rgba(7,4,15,.72)'; g.fillRect(0, 0, W, 40);
    g.font = '18px Bungee, Impact, sans-serif'; g.textBaseline = 'middle';
    g.textAlign = 'left'; g.fillStyle = '#3df2ff'; g.fillText('LEVEL ' + level, 14, 21);
    g.fillStyle = '#fff'; g.fillText('🦍 ' + tagged + '/' + apes.length, 130, 21);
    g.textAlign = 'center';
    g.fillStyle = timeLeft <= 10 ? (Math.floor(tt * 4) % 2 ? '#ff3d5e' : '#fff') : '#ffd23d';
    g.fillText('⏱ ' + Math.ceil(timeLeft), W / 2, 21);
    g.textAlign = 'right'; g.fillStyle = '#ffd23d'; g.fillText('' + score, W - 150, 21);
    g.fillStyle = '#ff3d9a'; let h = ''; for (let i = 0; i < 3; i++) h += i < lives ? '❤ ' : '♡ ';
    g.fillText(h, W - 14, 21);
    // Sprung-Leiste
    const w = 120, pct = dashCd > 0 ? 1 - dashCd / 1.6 : 1;
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(14, H - 26, w, 8);
    g.fillStyle = pct >= 1 ? '#8dff5a' : '#ff6a1f'; g.fillRect(14, H - 26, w * pct, 8);
    g.font = '12px Fredoka, sans-serif'; g.textAlign = 'left'; g.fillStyle = '#fff';
    g.fillText(pct >= 1 ? T('SPRUNG BEREIT', 'DASH READY') : T('Sprung lädt...', 'Dash charging...'), 14, H - 36);
    if (msgT > 0 && state === 'playing') {
      g.globalAlpha = clamp(msgT, 0, 1); g.textAlign = 'center'; g.font = '22px Bungee, Impact, sans-serif';
      g.strokeStyle = '#000'; g.lineWidth = 5; g.strokeText(msg, W / 2, H - 70); g.fillStyle = '#fff'; g.fillText(msg, W / 2, H - 70);
      g.globalAlpha = 1;
    }
  }

  /* ---------- Schleife ---------- */
  // Musik läuft nur, solange man wirklich spielt (und das Spiel im Bild ist)
  function syncMusic() {
    const S = window.Sound; if (!S || !S.music) return;
    const want = state === 'playing' && visible && !document.hidden;
    if (want) S.music.play('game', { level, boss: !!boss, low: timeLeft < 10 });
    else if (S.music.current === 'game') S.music.stop('game');
  }
  document.addEventListener('visibilitychange', syncMusic);

  function loop(now) {
    requestAnimationFrame(loop);
    syncMusic();
    if (!visible || document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    update(dt);
    draw();
  }

  /* ---------- Eingaben ---------- */
  const toLocal = e => { const r = cv.getBoundingClientRect(); ptr.x = (e.clientX - r.left) * W / r.width; ptr.y = (e.clientY - r.top) * H / r.height; };
  cv.addEventListener('pointerdown', e => {
    toLocal(e); ptr.down = true;
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    const n = performance.now(); if (n - lastTap < 280) dash(); lastTap = n;
  });
  cv.addEventListener('pointermove', e => { if (ptr.down) toLocal(e); });
  const up = () => { ptr.down = false; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { if (!('ontouchstart' in window)) up(); });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  if (dashBtn) dashBtn.addEventListener('pointerdown', e => { e.preventDefault(); dash(); });

  window.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
    const k = e.key.toLowerCase();
    if (state === 'playing' && visible && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
    if (k === ' ' || k === 'shift') { if (state === 'playing' && visible) dash(); } else keys[k] = true;
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; ptr.down = false; });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: .15 }).observe(cv);
  }

  /* kleine Schnittstelle (z. B. fürs Testen) */
  window.LeoGame = {
    get state() { return state; },
    get info() { return { level, score, lives, tagged, apes: apes.length, timeLeft, boss: !!boss }; },
    start: l => { score = 0; startLevel(l || 1); },
    tagAll() { apes.filter(a => !a.tagged).forEach(tag); },
    sim(sec) { for (let i = 0; i < sec * 60; i++) update(1 / 60); draw(); }
  };

  showMenu();
  requestAnimationFrame(t => { last = t; loop(t); });
})();
