/* Thư viện hình minh họa SVG: đường cong phân phối, biểu đồ, cây xác suất, Venn... Dùng: window.FIG(spec) trả về chuỗi SVG. */
(function () {
  var INK = '#2c2f5e', MUT = '#5d6192', LAV = '#a9b4ee', PEACH = '#ff9f6b', MINT = '#6fcaa6', SUN = '#ffd966', ROSE = '#ff8fab', GRID = '#d9d3f2', CARD = '#fffdf5';
  var FS = 'font-family="Nunito,system-ui,sans-serif"', FM = 'font-family="Cambria Math,STIX Two Math,Times New Roman,serif" font-style="italic"';
  var W = 360;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var r1 = function (x) { return Math.round(x * 10) / 10; };
  var fmt = function (x) { return String(+x.toFixed(4)).replace('.', ','); };
  function T(x, y, s, o) {
    o = o || {};
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" text-anchor="' + (o.a || 'middle') + '" font-size="' + (o.s || 12) + '" fill="' + (o.c || INK) + '" ' + (o.m ? FM : FS) + (o.b ? ' font-weight="800"' : '') + '>' + esc(s) + '</text>';
  }
  function svg(H, body, label) {
    return '<svg class="figsvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label || 'Hình minh họa') + '" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>';
  }
  function axis(L, R, y) { return '<line x1="' + L + '" y1="' + y + '" x2="' + R + '" y2="' + y + '" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>'; }

  /* ---- hàm mật độ ---- */
  function lg(z) {
    var c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < .5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lg(1 - z);
    z -= 1; var x = c[0]; for (var i = 1; i < 9; i++) x += c[i] / (z + i);
    var t = z + 7.5; return .5 * Math.log(2 * Math.PI) + (z + .5) * Math.log(t) - t + Math.log(x);
  }
  var PDF = {
    norm: function (p) { return function (x) { return Math.exp(-.5 * Math.pow((x - p[0]) / p[1], 2)) / (p[1] * Math.sqrt(2 * Math.PI)); }; },
    t: function (p) { return function (x) { return Math.exp(lg((p[0] + 1) / 2) - lg(p[0] / 2) - .5 * Math.log(p[0] * Math.PI) - (p[0] + 1) / 2 * Math.log(1 + x * x / p[0])); }; },
    chi: function (p) { return function (x) { return x <= 0 ? 0 : Math.exp((p[0] / 2 - 1) * Math.log(x) - x / 2 - p[0] / 2 * Math.log(2) - lg(p[0] / 2)); }; },
    f: function (p) { return function (x) { return x <= 0 ? 0 : Math.exp(.5 * p[0] * Math.log(p[0] * x) + .5 * p[1] * Math.log(p[1]) - .5 * (p[0] + p[1]) * Math.log(p[0] * x + p[1]) - Math.log(x) - (lg(p[0] / 2) + lg(p[1] / 2) - lg((p[0] + p[1]) / 2))); }; },
    exp: function (p) { return function (x) { return x < 0 ? 0 : Math.exp(-x / p[0]) / p[0]; }; },
    unif: function (p) { return function (x) { return (x >= p[0] && x <= p[1]) ? 1 / (p[1] - p[0]) : 0; }; }
  };
  function domain(c) {
    switch (c.d) {
      case 'norm': return [c.p[0] - 3.8 * c.p[1], c.p[0] + 3.8 * c.p[1]];
      case 't': return [-4.2, 4.2];
      case 'chi': return [0, c.p[0] + 4.2 * Math.sqrt(2 * c.p[0]) + 2];
      case 'f': return [0, c.xmax || 5];
      case 'exp': return [0, 4.5 * c.p[0]];
      default: var w = c.p[1] - c.p[0]; return [c.p[0] - .35 * w, c.p[1] + .35 * w];
    }
  }

  /* ---- đường cong mật độ có tô vùng ---- */
  function dens(s) {
    var cs = s.curves || [s], H = s.h || 190, L = 14, R = 346, top = 22, base = H - 36, N = 240;
    var lo = Infinity, hi = -Infinity;
    cs.forEach(function (c) { var d = s.x || c.x || domain(c); lo = Math.min(lo, d[0]); hi = Math.max(hi, d[1]); });
    var fs = cs.map(function (c) { return PDF[c.d](c.p); });
    var ymax = 0;
    fs.forEach(function (f, k) { for (var i = 0; i <= N; i++) { var v = f(lo + (hi - lo) * i / N); ymax = Math.max(ymax, v); } });
    if (s.ymax) ymax = s.ymax; else if (cs.some(function (c) { return c.d === 'f' && c.p[0] <= 2; })) ymax = Math.min(ymax, 1.1);
    var X = function (x) { return L + (x - lo) / (hi - lo) * (R - L); };
    var Y = function (y) { return base - Math.min(y, ymax) / ymax * (base - top); };
    var out = '';
    var cols = [LAV, PEACH, MINT];
    (s.shade || []).forEach(function (sh) {
      var f = fs[sh.c || 0], a = sh.a == null ? lo : Math.max(sh.a, lo), b = sh.b == null ? hi : Math.min(sh.b, hi);
      var pts = [X(a) + ',' + base];
      for (var i = 0; i <= 60; i++) { var x = a + (b - a) * i / 60; pts.push(r1(X(x)) + ',' + r1(Y(f(x)))); }
      pts.push(X(b) + ',' + base);
      out += '<polygon points="' + pts.join(' ') + '" fill="' + (sh.col || PEACH) + '" fill-opacity="' + (sh.op || .6) + '"/>';
    });
    fs.forEach(function (f, k) {
      var c = cs[k], pts = [];
      for (var i = 0; i <= N; i++) { var x = lo + (hi - lo) * i / N; pts.push(r1(X(x)) + ',' + r1(Y(f(x)))); }
      out += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + (c.col || (cs.length > 1 ? cols[k % 3] : INK)) + '" stroke-width="2.4" stroke-linejoin="round"/>';
    });
    out += axis(L - 4, R + 4, base);
    (s.lines || []).forEach(function (ln) {
      var f = fs[ln[2] || 0], x = ln[0];
      out += '<line x1="' + X(x) + '" y1="' + base + '" x2="' + X(x) + '" y2="' + Y(f(x)) + '" stroke="' + INK + '" stroke-width="1.4" stroke-dasharray="4 3"/>';
    });
    (s.ticks || []).forEach(function (t) {
      out += '<line x1="' + X(t[0]) + '" y1="' + base + '" x2="' + X(t[0]) + '" y2="' + (base + 5) + '" stroke="' + INK + '" stroke-width="1.4"/>' + T(X(t[0]), base + 19, t[1], { m: !/^[-\d.,]+$/.test(t[1]), s: 12 });
    });
    (s.shade || []).forEach(function (sh) {
      if (!sh.txt) return;
      var f = fs[sh.c || 0], a = sh.a == null ? lo : Math.max(sh.a, lo), b = sh.b == null ? hi : Math.min(sh.b, hi);
      var wide = (b - a) / (hi - lo) > .25, lx, y, tw = 6.4 * sh.txt.length;
      if (wide) { lx = sh.lx != null ? sh.lx : (a + b) / 2; y = base - 14; out += T(X(lx), y, sh.txt, { s: 11.5, b: 1, c: sh.tc || '#a9431b' }); return; }
      lx = sh.lx != null ? sh.lx : (sh.b == null || b >= hi - 1e-9 ? a + .22 * (b - a) : sh.a == null || a <= lo + 1e-9 ? b - .22 * (b - a) : (a + b) / 2);
      var cx = Math.min(R - tw / 2, Math.max(L + tw / 2, X(lx))), dx = lo + (cx - L) / (R - L) * (hi - lo);
      y = Math.min(Y(f(dx)) - 9, base - 24);
      out += T(cx, y, sh.txt, { s: 11.5, b: 1, c: sh.tc || '#a9431b' });
    });
    cs.forEach(function (c, k) {
      if (!c.lab) return;
      var lx = c.lx != null ? c.lx : (c.d === 'norm' ? c.p[0] : c.d === 'chi' ? c.p[0] : (lo + hi) / 2);
      out += T(X(lx) + (c.dx || 0), Math.max(12, Y(fs[k](lx)) - 7) + (c.dy || 0), c.lab, { s: 12, b: 1, c: c.tc || (cs.length > 1 ? (k ? '#c85a22' : '#5663c4') : INK) });
    });
    (s.notes || []).forEach(function (nt) { out += T(X(nt[0]), nt[1], nt[2], { s: nt[4] || 11, b: 1, c: nt[3] || INK }); });
    if (s.xl) out += T(R + 2, base + 31, s.xl, { a: 'end', s: 12, m: 1, c: MUT });
    return svg(H, out, s.alt);
  }

  /* ---- biểu đồ cột tần số ---- */
  function hist(s) {
    var H = 200, L = 28, R = 346, top = 24, base = 150, n = s.bins.length, mx = Math.max.apply(null, s.bins.map(function (b) { return b[1]; }));
    var bw = (R - L) / n, out = '';
    s.bins.forEach(function (b, i) {
      var h = b[1] / mx * (base - top), x = L + i * bw;
      out += '<rect x="' + r1(x + 1) + '" y="' + r1(base - h) + '" width="' + r1(bw - 2) + '" height="' + r1(h) + '" rx="5" fill="' + (i % 2 ? LAV : '#c5ccf5') + '" stroke="' + INK + '" stroke-width="1.4"/>';
      out += T(x + bw / 2, base - h - 5, String(b[1]), { s: 12, b: 1 }) + T(x + bw / 2, base + 16, b[0], { s: 11 });
    });
    out += axis(L - 4, R + 4, base);
    if (s.xl) out += T((L + R) / 2, base + 36, s.xl, { s: 12, c: MUT });
    if (s.mark != null) out += '<line x1="' + (L + s.mark * (R - L)) + '" y1="' + (top - 6) + '" x2="' + (L + s.mark * (R - L)) + '" y2="' + base + '" stroke="' + PEACH + '" stroke-width="2" stroke-dasharray="5 4"/>' + T(L + s.mark * (R - L), top - 9, s.ml || '', { s: 11.5, b: 1, c: '#c85a22' });
    return svg(H, out, s.alt);
  }

  /* ---- biểu đồ hộp ---- */
  function box(s) {
    var H = 150, L = 22, R = 338, y0 = 52, bh = 42;
    var all = [s.min, s.max].concat(s.out || []).concat(s.fence || []), lo = Math.min.apply(null, all) - 2, hi = Math.max.apply(null, all) + 2;
    var X = function (v) { return L + (v - lo) / (hi - lo) * (R - L); }, out = '';
    var wl = s.wl != null ? s.wl : s.min, wh = s.wh != null ? s.wh : s.max;
    out += '<line x1="' + X(wl) + '" y1="' + (y0 + bh / 2) + '" x2="' + X(s.q1) + '" y2="' + (y0 + bh / 2) + '" stroke="' + INK + '" stroke-width="2"/>';
    out += '<line x1="' + X(s.q3) + '" y1="' + (y0 + bh / 2) + '" x2="' + X(wh) + '" y2="' + (y0 + bh / 2) + '" stroke="' + INK + '" stroke-width="2"/>';
    [wl, wh].forEach(function (v) { out += '<line x1="' + X(v) + '" y1="' + (y0 + 10) + '" x2="' + X(v) + '" y2="' + (y0 + bh - 10) + '" stroke="' + INK + '" stroke-width="2"/>'; });
    out += '<rect x="' + X(s.q1) + '" y="' + y0 + '" width="' + (X(s.q3) - X(s.q1)) + '" height="' + bh + '" rx="7" fill="' + LAV + '" fill-opacity=".75" stroke="' + INK + '" stroke-width="2"/>';
    out += '<line x1="' + X(s.med) + '" y1="' + y0 + '" x2="' + X(s.med) + '" y2="' + (y0 + bh) + '" stroke="' + INK + '" stroke-width="3"/>';
    (s.out || []).forEach(function (v) { out += '<circle cx="' + X(v) + '" cy="' + (y0 + bh / 2) + '" r="5" fill="' + ROSE + '" stroke="' + INK + '" stroke-width="1.5"/>' + T(X(v), y0 - 8, 'ngoại lai ' + fmt(v), { s: 11, b: 1, c: '#b4405a' }); });
    if (s.fence) s.fence.forEach(function (v) { out += '<line x1="' + X(v) + '" y1="' + (y0 - 14) + '" x2="' + X(v) + '" y2="' + (y0 + bh + 14) + '" stroke="' + PEACH + '" stroke-width="1.6" stroke-dasharray="4 3"/>'; });
    out += T(X(s.q1), y0 + bh + 20, 'Q₁=' + fmt(s.q1), { s: 12, b: 1 }) + T(X(s.med) + (s.med - s.q1 < (hi - lo) * .12 ? 8 : 0), y0 + bh + 36, 'trung vị=' + fmt(s.med), { s: 12, b: 1 }) + T(X(s.q3), y0 + bh + 20, 'Q₃=' + fmt(s.q3), { s: 12, b: 1 });
    if (s.fence) out += T(X(s.fence[s.fence.length - 1]), y0 - 20, 'hàng rào trên=' + fmt(s.fence[s.fence.length - 1]), { s: 11, c: '#c85a22', b: 1 });
    return svg(H + 12, out, s.alt);
  }

  /* ---- cây xác suất ---- */
  function tree(s) {
    var rows = 0; s.l1.forEach(function (b) { rows += b.k.length; });
    var rh = 29, H = rows * rh + 24, out = '', r = 0, x0 = 16, x1 = 128, x2 = 232;
    var cy0 = H / 2;
    out += '<circle cx="' + x0 + '" cy="' + cy0 + '" r="5" fill="' + INK + '"/>';
    s.l1.forEach(function (b) {
      var y1 = 12 + (r + b.k.length / 2) * rh - rh / 2 + 2;
      out += '<line x1="' + x0 + '" y1="' + cy0 + '" x2="' + x1 + '" y2="' + y1 + '" stroke="' + INK + '" stroke-width="1.8"/>';
      var tx = x0 + .42 * (x1 - x0), ty = cy0 + .42 * (y1 - cy0);
      out += T(tx, ty + (y1 > cy0 + 3 ? 15 : -6), b.p, { s: 11.5, c: '#4a56b8', b: 1 });
      out += '<circle cx="' + x1 + '" cy="' + y1 + '" r="5" fill="' + LAV + '" stroke="' + INK + '" stroke-width="1.5"/>' + T(x1, y1 - 11, b.n, { s: 12, b: 1 });
      b.k.forEach(function (k) {
        var y2 = 12 + r * rh + rh / 2 + 2, up = y2 < y1;
        out += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + INK + '" stroke-width="1.5"/>';
        out += T(x1 + .6 * (x2 - x1), y1 + .6 * (y2 - y1) + (up ? -5 : 14), k.p, { s: 11, c: '#4a56b8', b: 1 });
        out += '<circle cx="' + x2 + '" cy="' + y2 + '" r="4" fill="' + (k.hl ? PEACH : '#fff') + '" stroke="' + INK + '" stroke-width="1.5"/>' + T(x2 + 9, y2 + 4, k.n, { a: 'start', s: 12 });
        if (k.r) out += T(W - 8, y2 + 4, k.r, { a: 'end', s: 12, b: 1, c: k.hl ? '#c85a22' : MUT });
        r++;
      });
    });
    if (s.rl) out += T(W - 8, 11, s.rl, { a: 'end', s: 10.5, c: MUT });
    return svg(H, out, s.alt);
  }

  /* ---- biểu đồ Venn ---- */
  function venn(s) {
    var H = 175, cx1 = 140, cx2 = 220, cy = 90, r = 58, out = '';
    out += '<defs><clipPath id="vc1"><circle cx="' + cx1 + '" cy="' + cy + '" r="' + r + '"/></clipPath><clipPath id="vc2"><circle cx="' + cx2 + '" cy="' + cy + '" r="' + r + '"/></clipPath></defs>';
    out += '<rect x="46" y="18" width="268" height="150" rx="14" fill="' + CARD + '" stroke="' + INK + '" stroke-width="1.6"/>' + T(60, 36, s.u || 'S', { a: 'start', s: 13, b: 1, m: 1 });
    var sh = s.shade || 'ab';
    if (sh === 'ab') out += '<g clip-path="url(#vc1)"><circle cx="' + cx2 + '" cy="' + cy + '" r="' + r + '" fill="' + PEACH + '" fill-opacity=".7"/></g>';
    if (sh === 'union') out += '<circle cx="' + cx1 + '" cy="' + cy + '" r="' + r + '" fill="' + PEACH + '" fill-opacity=".55"/><circle cx="' + cx2 + '" cy="' + cy + '" r="' + r + '" fill="' + PEACH + '" fill-opacity=".55"/>';
    if (sh === 'a') out += '<circle cx="' + cx1 + '" cy="' + cy + '" r="' + r + '" fill="' + PEACH + '" fill-opacity=".55"/>';
    out += '<circle cx="' + cx1 + '" cy="' + cy + '" r="' + r + '" fill="' + LAV + '" fill-opacity="' + (sh === 'none' ? .45 : .25) + '" stroke="' + INK + '" stroke-width="2"/>';
    out += '<circle cx="' + cx2 + '" cy="' + cy + '" r="' + r + '" fill="' + MINT + '" fill-opacity="' + (sh === 'none' ? .4 : .2) + '" stroke="' + INK + '" stroke-width="2"/>';
    if (sh === 'ab') out += '<g clip-path="url(#vc1)"><circle cx="' + cx2 + '" cy="' + cy + '" r="' + r + '" fill="' + PEACH + '" fill-opacity=".6"/></g>';
    out += T(cx1 - 30, cy - 36, s.a || 'A', { s: 16, b: 1, m: 1 }) + T(cx2 + 30, cy - 36, s.b || 'B', { s: 16, b: 1, m: 1 });
    if (s.pa) out += T(cx1 - 26, cy + 5, s.pa, { s: 12, b: 1 });
    if (s.pb) out += T(cx2 + 26, cy + 5, s.pb, { s: 12, b: 1 });
    if (s.pab) out += T((cx1 + cx2) / 2, cy + 5, s.pab, { s: 12, b: 1, c: '#a9431b' });
    if (s.cap2) out += T(180, 160, s.cap2, { s: 11.5, c: MUT });
    return svg(H, out, s.alt);
  }

  /* ---- sơ đồ độ tin cậy: nối tiếp / song song ---- */
  function rel(s) {
    var it = s.items, k = it.length, out = '', H, bw = 56, bh = 30;
    if (s.mode === 'series') {
      H = 110; var gap = (W - 40 - k * bw) / (k - 1 || 1), y = 52;
      out += '<line x1="8" y1="' + y + '" x2="' + (W - 8) + '" y2="' + y + '" stroke="' + INK + '" stroke-width="1.8"/>';
      out += '<circle cx="8" cy="' + y + '" r="4" fill="' + INK + '"/><circle cx="' + (W - 8) + '" cy="' + y + '" r="4" fill="' + INK + '"/>';
      it.forEach(function (v, i) { var x = 20 + i * (bw + gap); out += '<rect x="' + x + '" y="' + (y - bh / 2) + '" width="' + bw + '" height="' + bh + '" rx="9" fill="' + (i % 2 ? '#c5ccf5' : '#b8e8d3') + '" stroke="' + INK + '" stroke-width="1.8"/>' + T(x + bw / 2, y + 5, v, { s: 13, b: 1 }) + T(x + bw / 2, y + 36, 'Bộ phận ' + (i + 1), { s: 10.5, c: MUT }); });
      out += T(W / 2, 18, 'Nối tiếp: một bộ phận hỏng thì cả hệ hỏng', { s: 12, b: 1, c: '#4a56b8' });
    } else {
      var rh = 40; H = k * rh + 40; var xL = 60, xR = W - 60, cy = H / 2;
      it.forEach(function (v, i) {
        var y = 30 + i * rh + rh / 2 - 6;
        out += '<polyline points="' + xL + ',' + cy + ' ' + xL + ',' + y + ' ' + (W / 2 - bw / 2) + ',' + y + '" fill="none" stroke="' + INK + '" stroke-width="1.8"/>';
        out += '<polyline points="' + (W / 2 + bw / 2) + ',' + y + ' ' + xR + ',' + y + ' ' + xR + ',' + cy + '" fill="none" stroke="' + INK + '" stroke-width="1.8"/>';
        out += '<rect x="' + (W / 2 - bw / 2) + '" y="' + (y - bh / 2) + '" width="' + bw + '" height="' + bh + '" rx="9" fill="' + (i % 2 ? '#c5ccf5' : '#b8e8d3') + '" stroke="' + INK + '" stroke-width="1.8"/>' + T(W / 2, y + 5, v, { s: 13, b: 1 });
      });
      out += '<line x1="12" y1="' + cy + '" x2="' + xL + '" y2="' + cy + '" stroke="' + INK + '" stroke-width="1.8"/><line x1="' + xR + '" y1="' + cy + '" x2="' + (W - 12) + '" y2="' + cy + '" stroke="' + INK + '" stroke-width="1.8"/>';
      out += T(W / 2, 16, 'Song song: chỉ hỏng khi cả ba cùng hỏng', { s: 12, b: 1, c: '#4a56b8' });
    }
    return svg(H, out, s.alt);
  }

  /* ---- hàm khối xác suất ---- */
  function pmf(s) {
    var xs = s.xs, ps = s.ps;
    if (s.bin) { xs = []; ps = []; var n = s.bin[0], p = s.bin[1]; for (var i = 0; i <= n; i++) { xs.push(i); ps.push(Math.exp(lg(n + 1) - lg(i + 1) - lg(n - i + 1) + i * Math.log(p) + (n - i) * Math.log(1 - p))); } }
    var H = 190, L = 24, R = 340, top = 26, base = 144, mx = Math.max.apply(null, ps), n2 = xs.length, bw = (R - L) / n2, out = '';
    var Yv = function (v) { return base - v / mx * (base - top); };
    xs.forEach(function (x, i) {
      var cx = L + (i + .5) * bw, h = ps[i] / mx * (base - top), w = Math.min(34, bw * .62);
      out += '<rect x="' + r1(cx - w / 2) + '" y="' + r1(base - h) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="4" fill="' + (s.hl && s.hl.indexOf(x) >= 0 ? PEACH : LAV) + '" stroke="' + INK + '" stroke-width="1.4"/>';
      if (n2 <= 8) out += T(cx, base - h - 5, s.labels === false ? '' : fmt(ps[i]), { s: 11.5, b: 1 });
      if (n2 <= 14 || i % 2 === 0) out += T(cx, base + 16, String(x), { s: 11.5 });
    });
    if (s.bin && s.norm) {
      var m = s.bin[0] * s.bin[1], sd = Math.sqrt(s.bin[0] * s.bin[1] * (1 - s.bin[1])), pts = [];
      for (var j = 0; j <= 120; j++) { var xx = -.5 + (n2) * j / 120, pv = Math.exp(-.5 * Math.pow((xx - m) / sd, 2)) / (sd * Math.sqrt(2 * Math.PI)); pts.push(r1(L + (xx + .5) * bw) + ',' + r1(Yv(pv))); }
      out += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + '#e0643a' + '" stroke-width="2.4"/>' + T(W - 10, 18, 'đường chuẩn xấp xỉ', { a: 'end', s: 11.5, b: 1, c: '#c85a22' });
    }
    out += axis(L - 4, R + 4, base);
    out += T((L + R) / 2, base + 34, s.xl || 'x', { s: 12, m: 1, c: MUT });
    return svg(H, out, s.alt);
  }

  /* ---- ANOVA: các nhóm dữ liệu ---- */
  function anova(s) {
    var H = 215, L = 34, R = 346, top = 14, base = 178, all = [].concat.apply([], s.groups), lo = Math.min.apply(null, all) - 2, hi = Math.max.apply(null, all) + 2;
    var Y = function (v) { return base - (v - lo) / (hi - lo) * (base - top); }, out = '', k = s.groups.length, gw = (R - L) / k;
    var gm = all.reduce(function (a, b) { return a + b; }, 0) / all.length;
    out += '<line x1="' + L + '" y1="' + Y(gm) + '" x2="' + R + '" y2="' + Y(gm) + '" stroke="' + PEACH + '" stroke-width="2" stroke-dasharray="6 4"/>' + T(R, Y(gm) - 5, 'trung bình chung = ' + fmt(gm), { a: 'end', s: 11.5, b: 1, c: '#c85a22' });
    s.groups.forEach(function (g, i) {
      var cx = L + (i + .5) * gw, m = g.reduce(function (a, b) { return a + b; }, 0) / g.length, col = [LAV, MINT, SUN][i % 3];
      out += '<rect x="' + (cx - gw * .32) + '" y="' + top + '" width="' + gw * .64 + '" height="' + (base - top) + '" rx="12" fill="' + col + '" fill-opacity=".22"/>';
      g.forEach(function (v, j) { var dx = (j - (g.length - 1) / 2) * 13; out += '<circle cx="' + (cx + dx) + '" cy="' + Y(v) + '" r="5" fill="' + col + '" stroke="' + INK + '" stroke-width="1.5"/>'; });
      out += '<line x1="' + (cx - gw * .3) + '" y1="' + Y(m) + '" x2="' + (cx + gw * .3) + '" y2="' + Y(m) + '" stroke="' + INK + '" stroke-width="2.6"/>' + T(cx, base + 17, s.names ? s.names[i] : 'Nhóm ' + (i + 1), { s: 12, b: 1 }) + T(cx, base + 32, 'TB=' + fmt(m), { s: 11, c: MUT });
    });
    out += '<line x1="' + L + '" y1="' + top + '" x2="' + L + '" y2="' + base + '" stroke="' + INK + '" stroke-width="1.4"/>';
    return svg(H, out, s.alt);
  }

  /* ---- hồi quy: điểm, đường thẳng và phân rã biến thiên ---- */
  function reg(s) {
    var H = 210, L = 30, R = 344, top = 16, base = 176, pts = s.pts, xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var xl = Math.min.apply(null, xs) - 1, xh = Math.max.apply(null, xs) + 1, yl = Math.min.apply(null, ys) - 2, yh = Math.max.apply(null, ys) + 2;
    var X = function (v) { return L + (v - xl) / (xh - xl) * (R - L); }, Y = function (v) { return base - (v - yl) / (yh - yl) * (base - top); };
    var my = ys.reduce(function (a, b) { return a + b; }, 0) / ys.length, out = '', a = s.line[0], b = s.line[1];
    out += '<line x1="' + L + '" y1="' + Y(my) + '" x2="' + R + '" y2="' + Y(my) + '" stroke="' + MUT + '" stroke-width="1.6" stroke-dasharray="5 4"/>' + T(R, Y(my) + 15, 'ȳ (trung bình)', { a: 'end', s: 11.5, c: MUT, b: 1 });
    out += '<line x1="' + X(xl) + '" y1="' + Y(a + b * xl) + '" x2="' + X(xh) + '" y2="' + Y(a + b * xh) + '" stroke="' + INK + '" stroke-width="2.4"/>' + T(X(xh) - 4, Y(a + b * xh) - 8, 'ŷ = b₀ + b₁x', { a: 'end', s: 12, b: 1 });
    if (s.hl != null) {
      var p = pts[s.hl], x = X(p[0]), yh2 = a + b * p[0];
      out += '<line x1="' + (x - 5) + '" y1="' + Y(p[1]) + '" x2="' + (x - 5) + '" y2="' + Y(my) + '" stroke="' + '#4a56b8' + '" stroke-width="3"/>' + T(x - 10, (Y(p[1]) + Y(my)) / 2 + 4, 'SST', { a: 'end', s: 11.5, b: 1, c: '#4a56b8' });
      out += '<line x1="' + (x + 5) + '" y1="' + Y(p[1]) + '" x2="' + (x + 5) + '" y2="' + Y(yh2) + '" stroke="' + '#d9486e' + '" stroke-width="3"/>' + T(x + 11, (Y(p[1]) + Y(yh2)) / 2 - 3, 'SSE', { a: 'start', s: 11.5, b: 1, c: '#d9486e' });
      out += '<line x1="' + (x + 5) + '" y1="' + Y(yh2) + '" x2="' + (x + 5) + '" y2="' + Y(my) + '" stroke="' + '#2f9e75' + '" stroke-width="3"/>' + T(x + 11, (Y(yh2) + Y(my)) / 2 + 12, 'SSR', { a: 'start', s: 11.5, b: 1, c: '#2f9e75' });
    }
    pts.forEach(function (p) { out += '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="4.5" fill="' + PEACH + '" stroke="' + INK + '" stroke-width="1.4"/>'; });
    out += axis(L, R, base) + '<line x1="' + L + '" y1="' + top + '" x2="' + L + '" y2="' + base + '" stroke="' + INK + '" stroke-width="1.6"/>' + T(R, base + 18, 'x', { a: 'end', m: 1, c: MUT }) + T(L + 8, top + 2, 'y', { a: 'start', m: 1, c: MUT });
    return svg(H, out, s.alt);
  }

  /* ---- parabol (hồi quy bậc hai) ---- */
  function quad(s) {
    var H = 200, L = 34, R = 340, top = 20, base = 160, lo = s.x[0], hi = s.x[1], f = function (t) { return s.c + s.b * t + s.a * t * t; }, mn = Infinity, mx = -Infinity, i;
    for (i = 0; i <= 80; i++) { var v = f(lo + (hi - lo) * i / 80); mn = Math.min(mn, v); mx = Math.max(mx, v); }
    mn = Math.min(mn, 0); mx += (mx - mn) * .12;
    var X = function (t) { return L + (t - lo) / (hi - lo) * (R - L); }, Y = function (v) { return base - (v - mn) / (mx - mn) * (base - top); }, pts = [], out = '';
    for (i = 0; i <= 120; i++) { var t = lo + (hi - lo) * i / 120; pts.push(r1(X(t)) + ',' + r1(Y(f(t)))); }
    var tv = -s.b / (2 * s.a), yv = f(tv);
    out += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + INK + '" stroke-width="2.4"/>';
    if (!s.nov) out += '<line x1="' + X(tv) + '" y1="' + base + '" x2="' + X(tv) + '" y2="' + Y(yv) + '" stroke="' + PEACH + '" stroke-width="1.8" stroke-dasharray="5 4"/><line x1="' + L + '" y1="' + Y(yv) + '" x2="' + X(tv) + '" y2="' + Y(yv) + '" stroke="' + PEACH + '" stroke-width="1.8" stroke-dasharray="5 4"/>';
    if (!s.nov) out += '<circle cx="' + X(tv) + '" cy="' + Y(yv) + '" r="5.5" fill="' + PEACH + '" stroke="' + INK + '" stroke-width="1.6"/>' + T(X(tv) + 10, Y(yv) - 8, 'đỉnh (' + fmt(tv) + '; ' + fmt(yv) + ')', { a: 'start', s: 12, b: 1, c: '#a9431b' });
    out += axis(L, R, base) + '<line x1="' + L + '" y1="' + top + '" x2="' + L + '" y2="' + base + '" stroke="' + INK + '" stroke-width="1.6"/>';
    for (i = Math.ceil(lo); i <= hi; i += (hi - lo > 10 ? 2 : 1)) out += T(X(i), base + 16, String(i), { s: 11.5 });
    out += T(R, base + 33, s.xl || 'T', { a: 'end', m: 1, c: MUT }) + T(L + 8, top + 2, 'ŷ', { a: 'start', m: 1, c: MUT });
    return svg(H, out, s.alt);
  }

  /* ---- dãy chuỗi (kiểm định chuỗi) ---- */
  function runs(s) {
    var q = s.seq.split(''), H = 118, n = q.length, step = Math.min(30, (W - 24) / n), x0 = (W - step * n) / 2 + step / 2, out = '', i = 0, k = 0;
    while (i < n) {
      var j = i; while (j + 1 < n && q[j + 1] === q[i]) j++;
      var xa = x0 + i * step - step / 2 + 2, xb = x0 + j * step + step / 2 - 2;
      out += '<path d="M' + xa + ' 62 v6 H' + xb + ' v-6" fill="none" stroke="' + (k % 2 ? '#4a56b8' : '#2f9e75') + '" stroke-width="2.2" stroke-linejoin="round"/>' + T((xa + xb) / 2, 86, String(k + 1), { s: 12, b: 1, c: MUT });
      k++; i = j + 1;
    }
    q.forEach(function (c, t) { var A = c === (s.a || 'A'); out += '<circle cx="' + (x0 + t * step) + '" cy="44" r="' + Math.min(11, step / 2 - 2) + '" fill="' + (A ? LAV : '#ffd9c2') + '" stroke="' + INK + '" stroke-width="1.6"/>' + T(x0 + t * step, 48.5, c, { s: 12, b: 1 }); });
    out += T(W / 2, 112, 'Dãy có ' + k + ' chuỗi (mỗi chuỗi là một đoạn liên tiếp giống nhau)', { s: 12, b: 1, c: '#4a56b8' });
    return svg(H, out, s.alt);
  }

  window.FIG = function (s) {
    try {
      switch (s.t) {
        case 'dens': return dens(s); case 'hist': return hist(s); case 'box': return box(s); case 'tree': return tree(s); case 'venn': return venn(s);
        case 'rel': return rel(s); case 'pmf': return pmf(s); case 'anova': return anova(s); case 'reg': return reg(s); case 'quad': return quad(s); case 'runs': return runs(s);
      }
    } catch (e) { }
    return '';
  };
  window.figHTML = function (s) {
    if (!s) return '';
    var g = window.FIG(s); if (!g) return '';
    return '<figure class="fig">' + g + (s.cap ? '<figcaption>' + s.cap + '</figcaption>' : '') + '</figure>';
  };
})();
