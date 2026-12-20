/* Bầu trời Van Gogh màu pastel: vẽ một lần bằng nét cọ, phủ thêm lớp sao xoáy chuyển động nhẹ. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sky = document.getElementById('sky'), fx = document.getElementById('fx');
  const sctx = sky.getContext('2d'), fctx = fx.getContext('2d');
  let W = 0, H = 0, stars = [], moon = null, t0 = performance.now();

  function rnd(seed) { // generator ngẫu nhiên cố định để mỗi lần vẽ giống nhau
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  const SKY = ['#f8d7e3', '#d9d4f6', '#cde6f6', '#fde7c6', '#e7dbf8', '#cfeee1', '#fdeef2', '#bcd9f3', '#fff0b8', '#f7c9d4'];
  const GLOW = ['#fff3c4', '#ffe9a0', '#fff8dc', '#ffdca8'];
  const HILL = ['#cdeedd', '#bde5d0', '#e1d9f6', '#cfc6f0', '#e3f3e8'];

  function centers() {
    const c = [];
    c.push({ x: W * 0.62, y: H * 0.30, r: Math.min(W, H) * 0.20 });
    c.push({ x: W * 0.22, y: H * 0.18, r: Math.min(W, H) * 0.12 });
    c.push({ x: W * 0.86, y: H * 0.12, r: Math.min(W, H) * 0.10 });
    c.push({ x: W * 0.40, y: H * 0.46, r: Math.min(W, H) * 0.15 });
    return c;
  }
  function angle(x, y, cs) {
    let a = Math.sin(x * 0.0042 + y * 0.0021) * 0.9 + Math.cos(y * 0.0048) * 0.5;
    for (const c of cs) {
      const dx = x - c.x, dy = y - c.y, d2 = dx * dx + dy * dy;
      const w = Math.exp(-d2 / (2 * c.r * c.r));
      const target = Math.atan2(dy, dx) + Math.PI / 2;
      a += (target - a) * w;
    }
    return a;
  }

  function paintSky() {
    const R = rnd(7), cs = centers();
    const g = sctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#d5dcf8'); g.addColorStop(0.5, '#f1e1f1'); g.addColorStop(1, '#fff1e4');
    sctx.fillStyle = g; sctx.fillRect(0, 0, W, H);
    sctx.lineCap = 'round'; sctx.lineJoin = 'round';
    const n = Math.min(9000, Math.floor(W * H / 170));
    for (let i = 0; i < n; i++) {
      let x = R() * W, y = R() * H * 0.9;
      const len = 3 + Math.floor(R() * 4);
      let near = 0;
      for (const c of cs) near = Math.max(near, Math.exp(-((x - c.x) ** 2 + (y - c.y) ** 2) / (2 * c.r * c.r)));
      sctx.strokeStyle = near > 0.55 && R() < 0.35 ? GLOW[(R() * GLOW.length) | 0] : SKY[(R() * SKY.length) | 0];
      sctx.globalAlpha = 0.35 + R() * 0.4;
      sctx.lineWidth = 2.5 + R() * 4.5;
      sctx.beginPath(); sctx.moveTo(x, y);
      for (let k = 0; k < len; k++) {
        const a = angle(x, y, cs);
        x += Math.cos(a) * 6; y += Math.sin(a) * 6;
        sctx.lineTo(x, y);
      }
      sctx.stroke();
    }
    // đồi và ruộng phía dưới
    for (let layer = 0; layer < 3; layer++) {
      const base = H * (0.82 + layer * 0.06);
      for (let i = 0; i < W / 3; i++) {
        const x = R() * W, y = base + Math.sin(x * 0.006 + layer * 2) * 18 + R() * (H - base);
        sctx.strokeStyle = HILL[(R() * HILL.length) | 0];
        sctx.globalAlpha = 0.45 + R() * 0.4;
        sctx.lineWidth = 3 + R() * 3;
        sctx.beginPath(); sctx.moveTo(x, y); sctx.lineTo(x + 14 + R() * 16, y + (R() - 0.5) * 5); sctx.stroke();
      }
    }
    // cây bách pastel bên trái
    const cx = W * 0.07, top = H * 0.50, bot = H * 0.92;
    for (let i = 0; i < 260; i++) {
      const u = R(), y = top + u * (bot - top);
      const half = Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.62) * Math.min(W * 0.05, 46);
      const x = cx + (R() * 2 - 1) * half + Math.sin(y * 0.03) * 6;
      sctx.strokeStyle = ['#a8cdbb', '#8fbfa8', '#b9d8c8', '#c7bfe8'][(R() * 4) | 0];
      sctx.globalAlpha = 0.7; sctx.lineWidth = 3 + R() * 3;
      sctx.beginPath(); sctx.moveTo(x, y); sctx.quadraticCurveTo(x + 6, y - 9, x + 2, y - 16); sctx.stroke();
    }
    sctx.globalAlpha = 1;
  }

  function setupFx() {
    const R = rnd(21);
    stars = [];
    const spots = [[0.14, 0.12, 1], [0.30, 0.27, 0.8], [0.52, 0.10, 0.9], [0.70, 0.30, 1.15], [0.90, 0.24, 0.8], [0.42, 0.42, 0.7], [0.08, 0.40, 0.65]];
    for (const [sx, sy, sc] of spots) stars.push({ x: W * sx, y: H * sy, s: sc * Math.min(1.2, Math.max(0.7, W / 1200)), ph: R() * 6, sp: 0.15 + R() * 0.25 });
    moon = { x: W * 0.84, y: H * 0.14, s: Math.min(1.1, Math.max(0.7, W / 1200)) };
  }

  function drawStar(s, t) {
    const pulse = 0.85 + 0.15 * Math.sin(t * 0.0013 + s.ph);
    const R0 = 34 * s.s;
    const halo = fctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, R0 * 1.9);
    halo.addColorStop(0, 'rgba(255,243,196,0.75)'); halo.addColorStop(1, 'rgba(255,243,196,0)');
    fctx.fillStyle = halo; fctx.beginPath(); fctx.arc(s.x, s.y, R0 * 1.9, 0, 7); fctx.fill();
    fctx.lineCap = 'round';
    for (let ring = 0; ring < 4; ring++) {
      const r = (6 + ring * 7) * s.s * pulse;
      const rot = t * 0.0004 * s.sp * (ring % 2 ? -1 : 1) * 6 + s.ph;
      fctx.strokeStyle = ring % 2 ? '#f6b94f' : '#ffffff';
      fctx.lineWidth = (2.6 - ring * 0.25) * s.s;
      for (let k = 0; k < 6; k++) {
        const a0 = rot + k * (Math.PI / 3);
        fctx.globalAlpha = 0.9;
        fctx.beginPath(); fctx.arc(s.x, s.y, r, a0, a0 + 0.62); fctx.stroke();
      }
    }
    fctx.globalAlpha = 1;
    fctx.fillStyle = '#ffffff'; fctx.beginPath(); fctx.arc(s.x, s.y, 3.2 * s.s, 0, 7); fctx.fill();
  }

  function drawMoon(m, t) {
    const r = 30 * m.s, sway = Math.sin(t * 0.0006) * 2;
    const halo = fctx.createRadialGradient(m.x, m.y, r * 0.6, m.x, m.y, r * 3);
    halo.addColorStop(0, 'rgba(255,238,170,0.8)'); halo.addColorStop(1, 'rgba(255,238,170,0)');
    fctx.fillStyle = halo; fctx.beginPath(); fctx.arc(m.x, m.y, r * 3, 0, 7); fctx.fill();
    fctx.fillStyle = '#ffd77a'; fctx.beginPath(); fctx.arc(m.x, m.y + sway, r, 0, 7); fctx.fill();
    fctx.globalCompositeOperation = 'destination-out';
    fctx.beginPath(); fctx.arc(m.x + r * 0.5, m.y - r * 0.15 + sway, r * 0.88, 0, 7); fctx.fill();
    fctx.globalCompositeOperation = 'source-over';
    fctx.strokeStyle = 'rgba(255,225,150,0.9)'; fctx.lineWidth = 2; fctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const rr = r * (1.35 + i * 0.28), rot = t * 0.0002 * (i + 1);
      fctx.beginPath(); fctx.arc(m.x, m.y, rr, rot, rot + 1.1); fctx.stroke();
    }
  }

  function frame(now) {
    fctx.clearRect(0, 0, W, H);
    const t = now - t0;
    for (const s of stars) drawStar(s, t);
    drawMoon(moon, t);
  }
  let last = 0;
  function loop(now) {
    if (now - last > 40) { last = now; frame(now); }
    requestAnimationFrame(loop);
  }

  function resize() {
    const dpr = 1;
    W = innerWidth; H = innerHeight;
    for (const c of [sky, fx]) { c.width = W * dpr; c.height = H * dpr; }
    paintSky(); setupFx();
    if (reduce) frame(0);
  }
  let timer;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 250); });
  resize();
  if (!reduce) requestAnimationFrame(loop);

  /* Hoa hướng dương nét cọ, dùng cho phần đầu trang */
  window.sunflowerSVG = function (size) {
    const R = rnd(5), cx = 100, cy = 92;
    let p = '';
    for (let layer = 0; layer < 2; layer++) {
      const n = layer ? 16 : 20, len = layer ? 34 : 44, off = layer ? Math.PI / n : 0;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + off, jit = (R() - 0.5) * 0.08;
        const x1 = cx + Math.cos(a + jit) * 16, y1 = cy + Math.sin(a + jit) * 16;
        const x2 = cx + Math.cos(a + jit) * (16 + len), y2 = cy + Math.sin(a + jit) * (16 + len);
        const nx = -Math.sin(a), ny = Math.cos(a), wd = layer ? 9 : 10.5;
        p += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q${(x1 + (x2 - x1) * 0.5 + nx * wd).toFixed(1)} ${(y1 + (y2 - y1) * 0.5 + ny * wd).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} Q${(x1 + (x2 - x1) * 0.5 - nx * wd).toFixed(1)} ${(y1 + (y2 - y1) * 0.5 - ny * wd).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}Z" fill="${layer ? '#ffd966' : '#ffe99a'}" stroke="#e8b84a" stroke-width="1.2" stroke-linejoin="round"/>`;
      }
    }
    let seeds = '';
    for (let i = 0; i < 90; i++) {
      const a = i * 2.39996, r = 2 + Math.sqrt(i) * 1.6;
      seeds += `<circle cx="${(cx + Math.cos(a) * r).toFixed(1)}" cy="${(cy + Math.sin(a) * r).toFixed(1)}" r="1.5" fill="${i % 3 ? '#c9966b' : '#a97a5a'}"/>`;
    }
    return `<svg viewBox="0 0 200 260" width="${size}" height="${size * 1.3}" role="img" aria-label="Hoa hướng dương" class="sunf">
      <defs><filter id="brush"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.5"/></filter></defs>
      <g filter="url(#brush)">
        <path d="M100 140 C96 180 104 215 100 255" stroke="#8fbfa0" stroke-width="7" fill="none" stroke-linecap="round"/>
        <path d="M100 205 C70 190 52 196 40 214 C66 224 88 220 100 205Z" fill="#a9d6bc" stroke="#7fb297" stroke-width="1.5"/>
        <path d="M101 190 C128 170 150 176 164 196 C138 208 114 204 101 190Z" fill="#b9e0c8" stroke="#7fb297" stroke-width="1.5"/>
        <g class="head">${p}<circle cx="${cx}" cy="${cy}" r="21" fill="#d9a574" stroke="#b9855a" stroke-width="2"/>${seeds}</g>
      </g></svg>`;
  };
})();
