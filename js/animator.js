/* ============================================================
   LEOS TRICKFILM-STUDIO
   Bild für Bild zeichnen, abspielen, als GIF speichern.
   ============================================================ */
(function () {
  'use strict';
  const view = document.getElementById('animCanvas');
  if (!view) return;
  const vg = view.getContext('2d');
  const W = 640, H = 360;
  view.width = W; view.height = H;
  const $ = id => document.getElementById(id);
  const sfx = n => { try { window.Sound.fx[n](); } catch (e) {} };
  const toast = m => { if (window.toast) window.toast(m); };

  let frames = [], cur = 0, tool = 'pen', color = '#ff3d9a', size = 6, onion = true, bg = 'space';
  let fps = 8, playing = false, timer = null, drawing = false, last = null, undo = [], fromDemo = false, saveT = null, playedOnce = false;
  let stamp = '⭐';

  /* ---------- Hintergründe ---------- */
  const starPos = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 90 }, () => [r() * W, r() * H, r() * 1.6 + .3]); })();
  function drawBg(g, w, h) {
    const k = w / W;
    g.save(); g.scale(k, h / H);
    if (bg === 'space') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0b0620'); gr.addColorStop(1, '#2a0f4d');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff'; for (const [x, y, r] of starPos) { g.globalAlpha = .4 + r / 3; g.fillRect(x, y, r, r); } g.globalAlpha = 1;
    } else if (bg === 'paper') { g.fillStyle = '#fffbea'; g.fillRect(0, 0, W, H); }
    else if (bg === 'circus') {
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff4f4' : '#ff6b8a'; g.fillRect(i * W / 16, 0, W / 16, H); }
      const sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(0,0,0,.25)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sh; g.fillRect(0, 0, W, H);
    } else if (bg === 'green') { g.fillStyle = '#12c24a'; g.fillRect(0, 0, W, H); }
    else { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
    g.restore();
  }

  /* ---------- Frames ---------- */
  function newFrame() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
  const ctxOf = c => c.getContext('2d', { willReadFrequently: true });

  function render() {
    drawBg(vg, W, H);
    if (onion && !playing) {
      if (cur > 0) { vg.globalAlpha = .28; vg.drawImage(frames[cur - 1], 0, 0); }
      if (cur < frames.length - 1) { vg.globalAlpha = .12; vg.drawImage(frames[cur + 1], 0, 0); }
      vg.globalAlpha = 1;
    }
    vg.drawImage(frames[cur], 0, 0);
  }

  function renderThumb(i) {
    const t = document.querySelectorAll('#timeline .thumb canvas')[i];
    if (!t) return;
    const g = t.getContext('2d');
    drawBg(g, t.width, t.height);
    g.drawImage(frames[i], 0, 0, t.width, t.height);
  }

  function buildTimeline() {
    const tl = $('timeline'); tl.innerHTML = '';
    frames.forEach((f, i) => {
      const d = document.createElement('button');
      d.className = 'thumb' + (i === cur ? ' active' : ''); d.type = 'button'; d.setAttribute('aria-label', T('Bild ', 'Frame ') + (i + 1));
      const c = document.createElement('canvas'); c.width = 96; c.height = 54;
      const n = document.createElement('span'); n.textContent = i + 1;
      d.append(c, n); d.onclick = () => { if (playing) stop(); select(i); };
      tl.appendChild(d);
    });
    frames.forEach((_, i) => renderThumb(i));
    $('frameInfo').textContent = T('Bild ', 'Frame ') + (cur + 1) + ' / ' + frames.length;
  }
  function select(i) {
    cur = Math.max(0, Math.min(frames.length - 1, i)); undo = [];
    document.querySelectorAll('#timeline .thumb').forEach((d, k) => d.classList.toggle('active', k === cur));
    $('frameInfo').textContent = T('Bild ', 'Frame ') + (cur + 1) + ' / ' + frames.length;
    const a = document.querySelector('#timeline .thumb.active'); if (a) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    render();
  }

  /* ---------- Zeichnen ---------- */
  const pos = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  function pushUndo() { undo.push(ctxOf(frames[cur]).getImageData(0, 0, W, H)); if (undo.length > 12) undo.shift(); }

  view.addEventListener('pointerdown', e => {
    if (playing) return;
    e.preventDefault(); view.setPointerCapture(e.pointerId);
    const [x, y] = pos(e); pushUndo(); fromDemo = false;
    const g = ctxOf(frames[cur]);
    if (tool === 'stamp') {
      g.save(); g.font = (size * 4 + 24) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(stamp, x, y); g.restore();
      sfx('pop'); afterEdit(); return;
    }
    drawing = true; last = [x, y];
    g.save(); applyBrush(g);
    g.beginPath(); g.arc(x, y, tool === 'eraser' ? size * 1.1 : size / 2, 0, 6.3); g.fillStyle = tool === 'eraser' ? '#000' : color; g.fill(); g.restore();
    render();
  });
  view.addEventListener('pointermove', e => {
    if (!drawing) return;
    const [x, y] = pos(e); const g = ctxOf(frames[cur]);
    g.save(); applyBrush(g); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(x, y); g.stroke(); g.restore();
    last = [x, y]; render();
  });
  const end = () => { if (drawing) { drawing = false; afterEdit(); } };
  view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);

  function applyBrush(g) {
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = size;
    if (tool === 'eraser') { g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineWidth = size * 2.2; }
    else { g.strokeStyle = color; if (tool === 'glow') { g.shadowColor = color; g.shadowBlur = size * 2.5; } }
  }
  function afterEdit() { render(); renderThumb(cur); scheduleSave(); }

  function doUndo() {
    const s = undo.pop(); if (!s) { toast(T('Nichts zum Rückgängigmachen', 'Nothing to undo')); return; }
    ctxOf(frames[cur]).putImageData(s, 0, 0); afterEdit();
  }

  /* ---------- Frame-Verwaltung ---------- */
  function addFrame(copy) {
    if (playing) stop();
    const f = newFrame(); if (copy) ctxOf(f).drawImage(frames[cur], 0, 0);
    frames.splice(cur + 1, 0, f); cur++; undo = []; buildTimeline(); render(); scheduleSave(); sfx('click');
  }
  function delFrame() {
    if (playing) stop();
    if (frames.length === 1) { ctxOf(frames[0]).clearRect(0, 0, W, H); } else { frames.splice(cur, 1); cur = Math.min(cur, frames.length - 1); }
    undo = []; buildTimeline(); render(); scheduleSave(); sfx('click');
  }

  /* ---------- Abspielen ---------- */
  function play() {
    if (frames.length < 2) { toast(T('Male erst mindestens 2 Bilder – dann siehst du, wie sie sich bewegen!', 'Draw at least 2 frames first – then you will see them move!')); return; }
    playing = true; $('playBtn').textContent = T('⏸ Stopp', '⏸ Stop'); $('playBtn').classList.add('on');
    let i = cur;
    const step = () => { i = (i + 1) % frames.length; cur = i; render(); document.querySelectorAll('#timeline .thumb').forEach((d, k) => d.classList.toggle('active', k === cur)); $('frameInfo').textContent = T('Bild ', 'Frame ') + (cur + 1) + ' / ' + frames.length; if (i === frames.length - 1) playedOnce = true; };
    clearInterval(timer); timer = setInterval(step, 1000 / fps);
    if (frames.length >= 5 && !fromDemo) { setTimeout(() => { if (playing && window.Quests) window.Quests.complete('studio'); }, 1500); }
  }
  function stop() { playing = false; clearInterval(timer); $('playBtn').textContent = T('▶ Abspielen', '▶ Play'); $('playBtn').classList.remove('on'); render(); }

  /* ---------- Speichern ---------- */
  function scheduleSave() { clearTimeout(saveT); saveT = setTimeout(doSave, 1200); }
  function doSave() {
    if (window.__leoResetting) return;
    try {
      localStorage.setItem('leo.anim', JSON.stringify({ fps, bg, frames: frames.map(f => f.toDataURL('image/png')) }));
      $('saveInfo').textContent = T('✔ automatisch gespeichert', '✔ saved automatically');
    } catch (e) { $('saveInfo').textContent = T('⚠ Speicher voll – bitte als GIF sichern!', '⚠ Storage full – please save as GIF!'); }
  }
  // Vor dem Sprachwechsel sofort sichern
  window.addEventListener('leo:flush', () => { clearTimeout(saveT); doSave(); });
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem('leo.anim') || 'null');
      if (!d || !d.frames || !d.frames.length) return false;
      fps = d.fps || 8; bg = d.bg || 'space';
      frames = d.frames.map(() => newFrame());
      d.frames.forEach((url, i) => { const im = new Image(); im.onload = () => { ctxOf(frames[i]).drawImage(im, 0, 0); renderThumb(i); if (i === cur) render(); }; im.src = url; });
      return true;
    } catch (e) { return false; }
  }

  /* ---------- GIF-Export (eigener kleiner Encoder, 216 Farben) ---------- */
  function lzw(idx, minCode) {
    const clear = 1 << minCode, eoi = clear + 1; let size = minCode + 1, next = eoi + 1;
    const dict = new Map(), out = []; let cur = 0, bits = 0;
    const emit = c => { cur |= c << bits; bits += size; while (bits >= 8) { out.push(cur & 255); cur >>= 8; bits -= 8; } };
    emit(clear); let prefix = idx[0];
    for (let i = 1; i < idx.length; i++) {
      const k = idx[i], key = prefix * 256 + k, f = dict.get(key);
      if (f !== undefined) { prefix = f; continue; }
      emit(prefix);
      if (next === 4096) { emit(clear); next = eoi + 1; size = minCode + 1; dict.clear(); }
      else { if (next >= (1 << size)) size++; dict.set(key, next++); }
      prefix = k;
    }
    emit(prefix); emit(eoi); if (bits > 0) out.push(cur & 255);
    return out;
  }
  function makeGif(imgs, w, h, delay) {
    const b = [];
    const w16 = v => b.push(v & 255, v >> 8 & 255);
    b.push(...'GIF89a'.split('').map(c => c.charCodeAt(0)));
    w16(w); w16(h); b.push(0xF7, 0, 0);
    for (let i = 0; i < 256; i++) { if (i < 216) b.push(Math.floor(i / 36) * 51, Math.floor(i / 6) % 6 * 51, i % 6 * 51); else b.push(0, 0, 0); }
    b.push(0x21, 0xFF, 11, ...'NETSCAPE2.0'.split('').map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0);
    for (const px of imgs) {
      b.push(0x21, 0xF9, 4, 0); w16(delay); b.push(0, 0);
      b.push(0x2C); w16(0); w16(0); w16(w); w16(h); b.push(0, 8);
      const data = lzw(px, 8);
      for (let i = 0; i < data.length; i += 255) { const n = Math.min(255, data.length - i); b.push(n); for (let j = 0; j < n; j++) b.push(data[i + j]); }
      b.push(0);
    }
    b.push(0x3B);
    return new Uint8Array(b);
  }
  function exportGif() {
    const w = 480, h = 270, tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const g = tmp.getContext('2d', { willReadFrequently: true });
    const imgs = frames.map(f => {
      drawBg(g, w, h); g.drawImage(f, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data, px = new Uint8Array(w * h);
      for (let i = 0, j = 0; i < d.length; i += 4, j++) px[j] = Math.round(d[i] / 51) * 36 + Math.round(d[i + 1] / 51) * 6 + Math.round(d[i + 2] / 51);
      return px;
    });
    const gif = makeGif(imgs, w, h, Math.max(2, Math.round(100 / fps)));
    download(new Blob([gif], { type: 'image/gif' }), 'leos-trickfilm.gif');
    toast(T('GIF gespeichert! Du kannst ihn jetzt verschicken 🎬', 'GIF saved! You can send it to your friends now 🎬'));
    if (frames.length >= 3 && !fromDemo && window.Quests) window.Quests.complete('studio');
  }
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function exportPng() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    drawBg(g, W, H); g.drawImage(frames[cur], 0, 0);
    c.toBlob(b => download(b, 'leo-bild-' + (cur + 1) + '.png'));
  }

  /* ---------- Beispiel-Animation ---------- */
  function demo() {
    if (playing) stop();
    bg = 'space'; $('bgSel').value = bg;
    const N = 12; frames = [];
    for (let i = 0; i < N; i++) {
      const f = newFrame(), g = ctxOf(f), a = i / N * 6.283;
      // Planet
      const gr = g.createRadialGradient(300, 170, 10, 320, 190, 90); gr.addColorStop(0, '#ffb35a'); gr.addColorStop(1, '#c2397a');
      g.fillStyle = gr; g.beginPath(); g.arc(320, 190, 80, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(255,230,160,.7)'; g.lineWidth = 6; g.beginPath(); g.ellipse(320, 190, 130, 28, -.3, 0, 6.3); g.stroke();
      // Affe auf dem Planeten (hüpft)
      g.font = '56px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('🐵', 320, 105 - Math.abs(Math.sin(a * 2)) * 36);
      // Rakete kreist
      g.save(); g.translate(320 + Math.cos(a) * 190, 190 + Math.sin(a) * 105); g.rotate(a + 1.57 + .4); g.font = '40px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif'; g.fillText('🚀', 0, 0); g.restore();
      // funkelnde Sterne
      g.font = '26px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif';
      g.globalAlpha = .5 + .5 * Math.sin(a * 2); g.fillText('✨', 80, 70); g.globalAlpha = .5 + .5 * Math.cos(a * 2); g.fillText('✨', 560, 90); g.globalAlpha = .5 + .5 * Math.sin(a * 2 + 2); g.fillText('✨', 520, 290); g.globalAlpha = 1;
      g.font = 'bold 28px Fredoka, sans-serif'; g.fillStyle = '#fff'; g.fillText(i % 2 ? T('Hallo Leo!', 'Hello Leo!') : T('HALLO LEO!', 'HELLO LEO!'), 130, 300);
      frames.push(f);
    }
    cur = 0; fps = 10; $('fpsRange').value = fps; $('fpsVal').textContent = fps; fromDemo = true; undo = [];
    buildTimeline(); render(); toast(T('Beispiel geladen – drück auf „Abspielen“ und mal dann selbst weiter!', 'Example loaded – press “Play” and then keep drawing yourself!'));
  }

  /* ---------- UI ---------- */
  const COLORS = ['#ff3d9a', '#ff6a1f', '#ffd23d', '#8dff5a', '#3df2ff', '#8a4dff', '#ffffff', '#1a1230', '#8b5a2b', '#ff2f2f'];
  const pal = $('palette');
  COLORS.forEach((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (i === 0 ? ' on' : ''); b.style.background = c; b.setAttribute('aria-label', 'Farbe ' + c);
    b.onclick = () => { setColor(c); if (tool === 'eraser' || tool === 'stamp') setTool('pen'); };
    pal.appendChild(b);
  });
  function setColor(c) { color = c; $('colorPick').value = c; document.querySelectorAll('#palette .sw').forEach(b => b.classList.toggle('on', b.style.background === c || rgb2hex(b.style.background) === c)); }
  function rgb2hex(s) { const m = s.match(/\d+/g); return m ? '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('') : s; }
  $('colorPick').addEventListener('input', e => { setColor(e.target.value); if (tool === 'eraser' || tool === 'stamp') setTool('pen'); });

  function setTool(t) {
    tool = t;
    document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
    $('stampRow').hidden = t !== 'stamp';
    view.style.cursor = t === 'stamp' ? 'copy' : 'crosshair';
  }
  document.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { setTool(b.dataset.tool); sfx('click'); });
  const STAMPS = ['⭐', '🐵', '🦍', '🚀', '👾', '🎪', '🎩', '👁️', '🪐', '👻', '💥', '🍌'];
  STAMPS.forEach((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'st' + (i === 0 ? ' on' : ''); b.textContent = s;
    b.onclick = () => { stamp = s; document.querySelectorAll('#stampRow .st').forEach(x => x.classList.toggle('on', x === b)); };
    $('stampRow').appendChild(b);
  });

  $('sizeRange').oninput = e => { size = +e.target.value; $('sizeVal').textContent = size; };
  $('fpsRange').oninput = e => { fps = +e.target.value; $('fpsVal').textContent = fps; if (playing) { clearInterval(timer); const w = playing; stop(); if (w) play(); } scheduleSave(); };
  $('bgSel').onchange = e => { bg = e.target.value; render(); frames.forEach((_, i) => renderThumb(i)); scheduleSave(); };
  $('onionBtn').onclick = e => { onion = !onion; e.currentTarget.classList.toggle('on', onion); render(); };
  $('undoBtn').onclick = doUndo;
  $('clearBtn').onclick = () => { pushUndo(); ctxOf(frames[cur]).clearRect(0, 0, W, H); afterEdit(); };
  $('addBtn').onclick = () => addFrame(false);
  $('dupBtn').onclick = () => addFrame(true);
  $('delBtn').onclick = delFrame;
  $('prevBtn').onclick = () => { if (playing) stop(); select(cur - 1); };
  $('nextBtn').onclick = () => { if (playing) stop(); select(cur + 1); };
  $('playBtn').onclick = () => playing ? stop() : play();
  $('gifBtn').onclick = exportGif;
  $('pngBtn').onclick = exportPng;
  $('demoBtn').onclick = demo;
  $('newBtn').onclick = () => {
    if (!confirm(T('Neues Projekt starten? Dein aktueller Trickfilm wird gelöscht.', 'Start a new project? Your current film will be deleted.'))) return;
    if (playing) stop(); frames = [newFrame()]; cur = 0; undo = []; fromDemo = false; buildTimeline(); render(); scheduleSave();
  };
  const IDEAS_DE = [
    'Ein Affe landet auf dem Mond und der Mond kichert.', 'Der Direktor verliert seinen Hut. Wo ist er hin?', 'Ein Gorilla fängt eine Sternschnuppe.',
    'Eine Rakete verwandelt sich in eine Banane.', 'Ein Glitch-Affe verschwindet Stück für Stück in Pixeln.', 'Das Zirkuszelt hebt ab und fliegt ins All.',
    'Ein Alien lernt Affen-Jagd zu spielen.', 'Ein Monster schleicht sich an – aber es ist nur ein Ballon!', 'Ein Planet bekommt ein Gesicht und niest.', 'Zwei Affen jagen sich um einen Asteroiden.'
  ];
  const IDEAS_EN = [
    'A monkey lands on the moon and the moon giggles.', 'The Director loses his hat. Where did it go?', 'A gorilla catches a shooting star.',
    'A rocket turns into a banana.', 'A glitch monkey disappears pixel by pixel.', 'The circus tent takes off and flies into space.',
    'An alien learns to play monkey tag.', 'A monster sneaks up – but it is just a balloon!', 'A planet grows a face and sneezes.', 'Two monkeys chase each other around an asteroid.'
  ];
  const IDEAS = T(IDEAS_DE, IDEAS_EN);
  $('ideaBtn').onclick = () => { $('ideaText').textContent = '💡 ' + IDEAS[Math.floor(Math.random() * IDEAS.length)]; sfx('item'); };

  window.addEventListener('keydown', e => {
    if (!view.closest('section').matches(':hover, :focus-within')) return;
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); }
    else if (e.key === 'ArrowLeft' && !e.ctrlKey) { e.preventDefault(); $('prevBtn').click(); }
    else if (e.key === 'ArrowRight' && !e.ctrlKey) { e.preventDefault(); $('nextBtn').click(); }
    else if (e.key === 'Enter') { e.preventDefault(); $('playBtn').click(); }
  });

  /* ---------- Start ---------- */
  frames = [newFrame()];
  const had = load();
  $('fpsRange').value = fps; $('fpsVal').textContent = fps; $('bgSel').value = bg; $('sizeVal').textContent = size;
  if (!had) fromDemo = false;
  buildTimeline(); render(); setTool('pen');
  if (had) setTimeout(() => { buildTimeline(); render(); }, 400);
})();
