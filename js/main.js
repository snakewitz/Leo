/* ============================================================
   Hauptprogramm: Startbildschirm, Torte, Quests, Effekte, Geheimzimmer
   ============================================================ */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const sfx = n => { try { window.Sound.fx[n](); } catch (e) {} };
  const CFG = window.LEO || { name: 'Leo', alter: 12, datum: '', von: '', brief: [] };

  /* ---------- Hinweis-Blase ---------- */
  let toastT;
  window.toast = function (msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200);
  };

  /* ---------- Konfetti & Feuerwerk ---------- */
  window.FX = (function () {
    const c = $('fx'), g = c.getContext('2d');
    let w, h, ps = [], run = false;
    const COL = ['#ff3d9a', '#3df2ff', '#ffd23d', '#8dff5a', '#b07bff', '#ff6a1f', '#ffffff'];
    function size() { w = c.width = innerWidth; h = c.height = innerHeight; }
    size(); addEventListener('resize', size);
    function start() { if (!run) { run = true; requestAnimationFrame(loop); } }
    function loop() {
      g.clearRect(0, 0, w, h);
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.life--; p.rot += p.vr;
        const a = Math.max(0, Math.min(1, p.life / 30));
        g.globalAlpha = a; g.fillStyle = p.col;
        if (p.kind === 'c') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
        else { g.beginPath(); g.arc(p.x, p.y, p.s, 0, 6.3); g.fill(); }
        if (p.life <= 0 || p.y > h + 40) ps.splice(i, 1);
      }
      g.globalAlpha = 1;
      if (ps.length) requestAnimationFrame(loop); else { run = false; g.clearRect(0, 0, w, h); }
    }
    return {
      confetti(x, y, n) {
        for (let i = 0; i < (n || 50); i++) {
          const a = Math.random() * 6.283, s = 4 + Math.random() * 9;
          ps.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, g: .25, drag: .985, life: 90 + Math.random() * 60, s: 6 + Math.random() * 7, col: COL[i % COL.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, kind: 'c' });
        }
        start();
      },
      fireworks(n) {
        for (let k = 0; k < (n || 4); k++) setTimeout(() => {
          const x = w * (.15 + Math.random() * .7), y = h * (.15 + Math.random() * .4), col = COL[k % COL.length];
          sfx('pop'); if (window.StarField) window.StarField.shoot();
          for (let i = 0; i < 46; i++) {
            const a = i / 46 * 6.283, s = 2 + Math.random() * 5;
            ps.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: .06, drag: .975, life: 55 + Math.random() * 25, s: 2.2, col, rot: 0, vr: 0, kind: 'p' });
          }
          start();
        }, k * 330);
      }
    };
  })();

  /* ---------- Quests ---------- */
  window.Quests = (function () {
    const NAMES = { cake: T('Kerzen auspusten', 'Blow out the candles'), game: T('Affen-Jagd gewinnen', 'Win Monkey Tag'), grusel: T('Alle Grusel-Dinge finden', 'Find all the spooky things'), studio: T('Trickfilm animieren', 'Animate a film') };
    let done = JSON.parse(localStorage.getItem('leo.quests') || '{}');
    function render() {
      let n = 0;
      document.querySelectorAll('[data-quest]').forEach(el => { const ok = !!done[el.dataset.quest]; el.classList.toggle('done', ok); if (ok) n++; });
      $('questCount').textContent = n + ' / 4';
      $('questBar').style.width = (n / 4 * 100) + '%';
      const unlocked = n === 4 || localStorage.getItem('leo.secret') === '1';
      $('secret').classList.toggle('locked', !unlocked);
      $('lockInfo').textContent = n === 4 ? '' : T('Noch ' + (4 - n) + ' Quest' + (4 - n === 1 ? '' : 's') + ' bis zum Geheimzimmer.', (4 - n) + ' more quest' + (4 - n === 1 ? '' : 's') + ' until the Secret Room.');
      document.querySelectorAll('.nav a[href="#geheim"]').forEach(a => a.classList.toggle('unlocked', unlocked));
    }
    function complete(id) {
      if (done[id]) return;
      done[id] = true; localStorage.setItem('leo.quests', JSON.stringify(done));
      render(); sfx('fanfare');
      window.FX.confetti(innerWidth / 2, innerHeight / 3, 70);
      const left = 4 - Object.keys(done).length;
      window.toast(T('✅ Quest geschafft: ', '✅ Quest complete: ') + NAMES[id] + (left ? T(' · noch ' + left + ' offen', ' · ' + left + ' to go') : T(' · ALLE GESCHAFFT! Das Geheimzimmer ist offen 🔓', ' · ALL DONE! The Secret Room is open 🔓')));
      if (!left) { setTimeout(() => window.FX.fireworks(7), 600); }
    }
    return { complete, render, done: () => done, reset() { done = {}; localStorage.removeItem('leo.quests'); render(); } };
  })();

  /* ---------- Startbildschirm ---------- */
  const LINES = [
    T('> LEO-OS v12.0 fährt hoch ...', '> LEO-OS v12.0 booting up ...'),
    T('> Scanne Weltraum ........ OK', '> Scanning outer space ........ OK'),
    T('> Lade Affen ........ OK (7 Stück, alle verdächtig)', '> Loading monkeys ........ OK (7 of them, all suspicious)'),
    T('> Wecke den Direktor ........ lieber nicht', '> Waking the Director ........ better not'),
    T('> Suche Geburtstagskind ........', '> Searching for birthday kid ........'),
    T('> GEFUNDEN: ', '> FOUND: ') + CFG.name.toUpperCase(),
    T('> ALTER: ', '> AGE: ') + (CFG.alter - 1) + ' → ' + CFG.alter + '    [ LEVEL UP! ]',
    T('> Warnung: Diese Seite enthält Glitches, Gorillas und leichtes Gruseln.', '> Warning: This page contains glitches, gorillas and mild spookiness.')
  ];
  (function boot() {
    const el = $('bootText'), btn = $('bootBtn'), root = $('boot');
    function enter() {
      root.classList.add('gone'); document.body.classList.remove('booting');
      sessionStorage.setItem('leo.booted', '1');
      window.Sound.resume(); sfx('fanfare');
      window.StarField.warp(14);
      setTimeout(() => window.FX.confetti(innerWidth / 2, innerHeight * .35, 90), 250);
      setTimeout(() => root.remove(), 900);
    }
    btn.addEventListener('click', enter);
    if (sessionStorage.getItem('leo.booted') === '1') { root.remove(); document.body.classList.remove('booting'); return; }
    let i = 0;
    (function next() {
      if (i >= LINES.length) { btn.hidden = false; btn.focus(); return; }
      const d = document.createElement('div'); el.appendChild(d);
      const line = LINES[i++]; let k = 0;
      (function type() { k += 2; d.textContent = line.slice(0, k); if (k < line.length) setTimeout(type, 14); else setTimeout(next, 190); })();
    })();
  })();

  /* ---------- Titel & Brief aus der Config ---------- */
  document.querySelectorAll('[data-name]').forEach(e => e.textContent = CFG.name);
  document.querySelectorAll('[data-age]').forEach(e => e.textContent = CFG.alter);
  $('letterFrom').textContent = CFG.von ? T('Von ', 'From ') + CFG.von : T('Von allen, die dich mögen', 'From everyone who likes you');
  $('letterBody').innerHTML = ((window.LANG === 'en' && CFG.brief_en) || CFG.brief || []).map(p => '<p>' + p.replace(/</g, '&lt;') + '</p>').join('');

  /* ---------- Geburtstagstorte ---------- */
  (function cake() {
    const row = $('candles'); let out = 0; const TOTAL = CFG.alter;
    function build() {
      row.innerHTML = ''; out = 0; $('cakeInfo').textContent = T('Klick auf die Kerzen – oder halte die Maus gedrückt und wische drüber!', 'Click the candles – or hold the mouse button and swipe across them!');
      $('wishOut').textContent = '';
      for (let i = 0; i < TOTAL; i++) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'candle'; b.setAttribute('aria-label', T('Kerze ' + (i + 1) + ' auspusten', 'Blow out candle ' + (i + 1)));
        b.style.setProperty('--c', ['#ff3d9a', '#3df2ff', '#ffd23d', '#8dff5a', '#b07bff', '#ff8ad8'][i % 6]);
        b.style.setProperty('--d', (i % 4) * .15 + 's');
        b.innerHTML = '<i class="flame"></i><i class="stick"></i>';
        b.addEventListener('click', () => blow(b)); b.addEventListener('pointerenter', e => { if (e.buttons) blow(b); });
        row.appendChild(b);
      }
    }
    function blow(b) {
      if (b.classList.contains('out')) return;
      b.classList.add('out'); out++; sfx('blow');
      const r = b.getBoundingClientRect(); window.FX.confetti(r.left + r.width / 2, r.top, 6);
      $('cakeInfo').textContent = out < TOTAL ? T('Noch ' + (TOTAL - out) + ' Kerze' + (TOTAL - out === 1 ? '' : 'n') + '...', (TOTAL - out) + ' candle' + (TOTAL - out === 1 ? '' : 's') + ' left...') : '';
      if (out === TOTAL) allOut();
    }
    function allOut() {
      sfx('melody'); window.FX.fireworks(5);
      const w = $('wish').value.trim();
      $('cakeInfo').textContent = T('🎉 Alle ' + TOTAL + ' Kerzen aus! Dein Wunsch fliegt jetzt ins All...', '🎉 All ' + TOTAL + ' candles are out! Your wish is flying into space now...');
      if (w) { const s = $('wishOut'); s.textContent = T('✨ „' + w + '“ ✨', '✨ “' + w + '” ✨'); s.classList.remove('fly'); void s.offsetWidth; s.classList.add('fly'); }
      window.Quests.complete('cake');
    }
    $('relight').addEventListener('click', () => { build(); sfx('click'); });
    build();
  })();

  /* ---------- Navigation ---------- */
  (function nav() {
    const links = [...document.querySelectorAll('.nav a[href^="#"]')];
    links.forEach(a => a.addEventListener('click', () => { window.StarField.warp(7); sfx('click'); document.body.classList.remove('menu-open'); }));
    $('menuBtn').addEventListener('click', () => document.body.classList.toggle('menu-open'));
    const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id)); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      secs.forEach(s => io.observe(s));
      const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { threshold: .08 });
      document.querySelectorAll('.reveal').forEach(el => rv.observe(el));
    } else document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
  })();


  /* ---------- Einstellungs-Menü (Ton, Sprache, Zurücksetzen) ---------- */
  (function settings() {
    const btn = $('settingsBtn'), menu = $('settingsMenu'), sb = $('soundBtn'), lb = $('langBtn'), rb = $('resetBtn'), cb = $('scareBtn');
    let armed = false, armT;
    function paint() {
      const on = window.Sound.enabled;
      sb.textContent = on ? T('🔊 Ton: an', '🔊 Sound: on') : T('🔇 Ton: aus', '🔇 Sound: off');
      sb.setAttribute('aria-pressed', on);
      lb.textContent = T('🌐 Sprache: Deutsch  →  English', '🌐 Language: English  →  Deutsch');
      const sc = localStorage.getItem('leo.scare') !== 'off';
      cb.textContent = sc ? T('😱 Schreckmoment: an', '😱 Jump scare: on') : T('🙂 Schreckmoment: aus', '🙂 Jump scare: off');
      rb.textContent = armed ? T('⚠️ Wirklich alles löschen? Nochmal klicken', '⚠️ Really erase everything? Click again') : T('🔄 Seite zurücksetzen', '🔄 Reset website');
      rb.classList.toggle('armed', armed);
    }
    function open(on) { menu.hidden = !on; btn.setAttribute('aria-expanded', on); if (!on) { armed = false; clearTimeout(armT); paint(); } }
    btn.addEventListener('click', e => { e.stopPropagation(); sfx('click'); open(menu.hidden); });
    menu.addEventListener('click', e => e.stopPropagation());
    document.addEventListener('click', () => { if (!menu.hidden) open(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
    sb.addEventListener('click', () => { window.Sound.set(!window.Sound.enabled); window.Sound.resume(); paint(); sfx('click'); });
    cb.addEventListener('click', () => { localStorage.setItem('leo.scare', localStorage.getItem('leo.scare') === 'off' ? 'on' : 'off'); paint(); sfx('click'); });
    lb.addEventListener('click', () => { window.setLang(window.LANG === 'en' ? 'de' : 'en'); });
    rb.addEventListener('click', () => {
      if (!armed) { armed = true; paint(); clearTimeout(armT); armT = setTimeout(() => { armed = false; paint(); }, 4500); sfx('click'); return; }
      // Alles löschen (Sprache und Ton-Einstellung bleiben)
      window.__leoResetting = true;
      try {
        Object.keys(localStorage).filter(k => k.indexOf('leo.') === 0 && k !== 'leo.lang' && k !== 'leo.sound' && k !== 'leo.scare').forEach(k => localStorage.removeItem(k));
        sessionStorage.clear();
      } catch (e) {}
      window.Sound.drone(false);
      location.reload();
    });
    paint();
  })();

  /* ---------- Maskottchen: Augen folgen dem Mauszeiger ---------- */
  (function mascot() {
    const pupil = $('pupil'), svg = $('mascot');
    if (!pupil || !svg) return;
    addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect(), cx = r.left + r.width * .43, cy = r.top + r.height * .43;
      const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1, m = Math.min(6, d / 30);
      pupil.setAttribute('transform', 'translate(' + (dx / d * m).toFixed(1) + ' ' + (dy / d * m).toFixed(1) + ')');
    }, { passive: true });
    svg.addEventListener('click', () => {
      sfx('glitch'); svg.classList.remove('zap'); void svg.getBoundingClientRect(); svg.classList.add('zap');
      const lines = T(['Bzzzt! Hallo Leo!', 'Ich bin NICHT der Direktor. Ehrlich.', 'Hast du schon alle Grusel-Dinge in der dunklen Manege gefunden?', 'Tipp: ↑ ↑ ↓ ↓ ← → ← → B A', 'Affen sind schnell. Du bist schneller.', 'Alles Gute zum 12.! 🎂'], ['Bzzzt! Hello Leo!', 'I am NOT the Director. Honestly.', 'Have you found all the spooky things in the dark tent yet?', 'Tip: ↑ ↑ ↓ ↓ ← → ← → B A', 'Monkeys are fast. You are faster.', 'Happy 12th birthday! 🎂']);
      window.toast(lines[Math.floor(Math.random() * lines.length)]);
    });
  })();

  /* ---------- Geheimzimmer ---------- */
  (function secret() {
    $('cert').addEventListener('click', () => {
      const c = document.createElement('canvas'); c.width = 1200; c.height = 800; const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 1200, 800); bg.addColorStop(0, '#0b0620'); bg.addColorStop(1, '#2b0f55');
      g.fillStyle = bg; g.fillRect(0, 0, 1200, 800);
      for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,255,' + (.2 + Math.random() * .7) + ')'; g.fillRect(Math.random() * 1200, Math.random() * 800, Math.random() * 2.4 + .4, Math.random() * 2.4 + .4); }
      for (let i = 0; i < 30; i++) { g.fillStyle = i % 2 ? '#ff3d9a' : '#fff'; g.fillRect(40 + i * 38.7, 28, 38.7, 14); g.fillRect(40 + i * 38.7, 758, 38.7, 14); }
      g.strokeStyle = '#3df2ff'; g.lineWidth = 4; g.strokeRect(40, 60, 1120, 680);
      g.strokeStyle = '#ff3d9a'; g.lineWidth = 2; g.strokeRect(54, 74, 1092, 652);
      g.textAlign = 'center'; g.fillStyle = '#ffd23d'; g.font = '700 34px Bungee, Impact, sans-serif';
      g.fillText(T('★ LEOS KOSMISCHER ZIRKUS ★', "★ LEO'S COSMIC CIRCUS ★"), 600, 150);
      g.fillStyle = '#fff'; g.font = '700 64px Bungee, Impact, sans-serif'; g.fillText(T('OFFIZIELLER', 'OFFICIAL'), 600, 245);
      g.fillStyle = '#ff3d9a'; g.font = '700 84px Bungee, Impact, sans-serif'; g.fillText(T('ZIRKUS-ASTRONAUT', 'CIRCUS ASTRONAUT'), 600, 335);
      g.fillStyle = '#b9a9de'; g.font = '28px Fredoka, sans-serif'; g.fillText(T('Hiermit wird feierlich bestätigt, dass', 'It is hereby solemnly certified that'), 600, 410);
      g.fillStyle = '#3df2ff'; g.font = '700 110px Bungee, Impact, sans-serif'; g.fillText(CFG.name.toUpperCase(), 600, 530);
      g.fillStyle = '#fff'; g.font = '30px Fredoka, sans-serif';
      g.fillText(T('Affen getaggt, Gruseldinge gefunden, Trickfilme gedreht', 'has tagged monkeys, found spooky things, made animations'), 600, 595);
      g.fillText(T('und mit ' + CFG.alter + ' Jahren offiziell auf Level ' + CFG.alter + ' aufgestiegen ist.', 'and at the age of ' + CFG.alter + ' has officially reached Level ' + CFG.alter + '.'), 600, 640);
      g.fillStyle = '#ffd23d'; g.font = '700 26px Bungee, Impact, sans-serif'; g.fillText(CFG.datum ? T('Ausgestellt am ' + CFG.datum, 'Issued on ' + (CFG.datum_en || CFG.datum)) : 'Level ' + CFG.alter, 600, 700);
      g.font = '56px serif'; g.fillText('🚀', 130, 640); g.fillText('🦍', 1070, 640); g.fillText('🎩', 130, 220); g.fillText('🪐', 1070, 220);
      c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'leo-zirkus-astronaut.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
      sfx('win'); window.FX.confetti(innerWidth / 2, innerHeight / 2, 80);
    });
    $('spaceRain').addEventListener('click', () => window.rain());
  })();

  /* ---------- Konami-Code: Disco-Affen-Regen ---------- */
  window.rain = function () {
    document.body.classList.add('disco'); window.StarField.setRainbow(true); sfx('fanfare'); window.FX.fireworks(6);
    const em = ['🦍', '🐵', '🍌', '🚀', '🎩', '👁️', '🎪', '⭐', '👾'];
    for (let i = 0; i < 46; i++) setTimeout(() => {
      const s = document.createElement('span'); s.className = 'rain'; s.textContent = em[i % em.length];
      s.style.left = Math.random() * 100 + 'vw'; s.style.fontSize = (22 + Math.random() * 34) + 'px'; s.style.animationDuration = (2.5 + Math.random() * 3) + 's';
      document.body.appendChild(s); setTimeout(() => s.remove(), 6500);
    }, i * 110);
    setTimeout(() => { document.body.classList.remove('disco'); window.StarField.setRainbow(false); }, 9000);
  };
  (function konami() {
    const seq = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a']; let i = 0;
    addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
      const k = e.key.toLowerCase(); i = k === seq[i] ? i + 1 : (k === seq[0] ? 1 : 0);
      if (i === seq.length) {
        i = 0; localStorage.setItem('leo.secret', '1'); window.Quests.render();
        window.toast(T('🎮 KONAMI-CODE! Geheimzimmer entsperrt + Affen-Regen!', '🎮 KONAMI CODE! Secret Room unlocked + monkey rain!')); window.rain();
        setTimeout(() => $('geheim').scrollIntoView({ behavior: 'smooth' }), 1200);
      }
    });
  })();

  window.Quests.render();
})();
