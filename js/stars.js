/* Lebendiger Sternenhimmel mit Parallax, Sternschnuppen und Warp-Effekt */
window.StarField = (function () {
  const c = document.getElementById('stars');
  const g = c.getContext('2d');
  let w = 0, h = 0, dpr = 1, stars = [], shoots = [], mx = 0, my = 0, tx = 0, ty = 0, boost = 0, rainbow = false;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth; h = window.innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.floor(w * h / 5200);
    stars = [];
    for (let i = 0; i < n; i++) {
      stars.push({ x: Math.random() * w, y: Math.random() * h, z: Math.random() * .9 + .1, p: Math.random() * 6.28, hue: Math.random() });
    }
  }
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', e => { tx = (e.clientX / w - .5); ty = (e.clientY / h - .5); }, { passive: true });
  resize();

  function frame(t) {
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    g.clearRect(0, 0, w, h);
    const scroll = window.scrollY;
    for (const s of stars) {
      let x = s.x - mx * 40 * s.z;
      let y = ((s.y - scroll * .12 * s.z - my * 40 * s.z) % h + h) % h;
      const tw = .55 + .45 * Math.sin(t / 700 * (s.z + .4) + s.p);
      const a = (.25 + s.z * .75) * tw;
      if (rainbow) g.fillStyle = `hsla(${(s.hue * 360 + t / 12) % 360},100%,70%,${a})`;
      else g.fillStyle = s.hue > .93 ? `rgba(255,170,220,${a})` : s.hue < .07 ? `rgba(150,230,255,${a})` : `rgba(255,255,255,${a})`;
      const r = s.z * 1.7 + .2;
      if (boost > .05) {
        g.strokeStyle = g.fillStyle; g.lineWidth = r;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + boost * s.z * 70); g.stroke();
      } else {
        g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
      }
    }
    boost *= .93;
    if (!reduce && Math.random() < .006) {
      shoots.push({ x: Math.random() * w, y: Math.random() * h * .5, vx: 6 + Math.random() * 5, vy: 3 + Math.random() * 3, life: 1 });
    }
    for (let i = shoots.length - 1; i >= 0; i--) {
      const s = shoots[i];
      g.strokeStyle = `rgba(255,255,255,${s.life})`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 9, s.y - s.vy * 9); g.stroke();
      s.x += s.vx; s.y += s.vy; s.life -= .02;
      if (s.life <= 0) shoots.splice(i, 1);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    warp(power) { boost = Math.max(boost, power || 6); },
    shoot() { shoots.push({ x: Math.random() * w * .6, y: Math.random() * h * .3, vx: 11, vy: 5, life: 1 }); },
    setRainbow(on) { rainbow = on; }
  };
})();
