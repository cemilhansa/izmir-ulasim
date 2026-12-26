// Gerçek harita: OpenStreetMap / Overture verisinden kıyı, su, yeşil alan, yol ve yer adları.
function Harita(X, Y) {
  let V, D, kiyi, deniz, su, orman, park; const hucre = [], yolP = new Map();
  const coz = (s, f) => { const [y0, x0, q] = V.q; let y = 0, x = 0, i = 0; const n = s.split(','); for (; i < n.length; i += 2) { y += +n[i]; x += +n[i + 1]; f(X(x0 + x * q), Y(y0 + y * q), i); } };
  const cizgi = (p, s) => coz(s, (x, y, i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
  const alan = l => { const p = new Path2D(); for (const c of l) for (const r of c.split('|')) { cizgi(p, r); p.closePath(); } return p; };
  function kur(v, d) {
    V = v; D = d; deniz = alan(v.deniz); kiyi = new Path2D(); for (const s of v.kiyi) cizgi(kiyi, s); su = alan(v.su); orman = alan(v.orman); park = alan(v.park);
    for (const k in v.yol) { const [a, b] = k.split(',').map(Number), h = v.hucre, la = v.q[0] + a * h, lo = v.q[1] + b * h; hucre.push({ y: v.yol[k], p: [], x0: X(lo) - 900, x1: X(lo + h) + 900, y0: Y(la + h) - 900, y1: Y(la) + 900 }); }
  }
  const yol = (h, k) => { if (!h.p[k]) { const p = new Path2D(); if (h.y[k]) for (const s of h.y[k].split(';')) cizgi(p, s); h.p[k] = p; } return h.p[k]; };
  // cx: çizilecek tuval, m: piksel/metre, r: ekran yoğunluğu, R: renkler
  function ciz(cx, bak, W, H, r, R, be = 0) {
    const m = bak.z, c = Math.cos(be), s_ = Math.sin(be), gx = (W * Math.abs(c) + H * Math.abs(s_)) / 2 / m, gy = (W * Math.abs(s_) + H * Math.abs(c)) / 2 / m, x0 = bak.x - gx, x1 = bak.x + gx, y0 = bak.y - gy, y1 = bak.y + gy;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = R.kara; cx.fillRect(0, 0, cx.canvas.width, cx.canvas.height);
    cx.setTransform(r * m * c, r * m * s_, -r * m * s_, r * m * c, r * (W / 2 - (bak.x * c - bak.y * s_) * m), r * (H / 2 - (bak.x * s_ + bak.y * c) * m)); cx.lineJoin = cx.lineCap = 'round';
    cx.fillStyle = R.orman; cx.fill(orman); cx.fillStyle = R.park; cx.fill(park);
    cx.fillStyle = R.deniz; cx.fill(deniz); cx.fill(su); cx.strokeStyle = R.kiyi; cx.lineWidth = 1 / m; cx.stroke(kiyi);
    const g = hucre.filter(h => h.x1 > x0 && h.x0 < x1 && h.y1 > y0 && h.y0 < y1), kal = Math.max(0, Math.log2(m / .02));
    const k = [[4, m > .045, 1 + kal * .9], [3, m > .02, 1.1 + kal * 1.1], [2, m > .008, 1.4 + kal * 1.25], [1, true, 1.8 + kal * 1.35], [0, true, 2.2 + kal * 1.45]].filter(a => a[1]);
    if (m > .03) { cx.strokeStyle = R.kenar; for (const [s, , w] of k) if (s < 4 || m > .11) { cx.lineWidth = (w + 1.8) / m; for (const h of g) cx.stroke(yol(h, s)); } }
    for (const [s, , w] of k) { cx.strokeStyle = s < 1 ? R.oto : s < 3 ? R.ana : R.sokak; cx.lineWidth = Math.max(.6, w) / m; for (const h of g) cx.stroke(yol(h, s)); }
    cx.setTransform(r, 0, 0, r, 0, 0);
  }
  // Yer ve cadde adları; dolu: üstüne yazılmayacak kutular
  function yazilar(cx, ekr, m, W, H, R, dolu, aci) { // aci: yatık haritada caddenin ekrandaki açısı
    const bos = (x, y, w, h) => x > 2 && y > 2 && x + w < W - 2 && y + h < H - 2 && !dolu.some(d => x < d[0] + d[2] + 4 && x + w + 4 > d[0] && y < d[1] + d[3] + 3 && y + h + 3 > d[1]);
    cx.lineJoin = 'round'; cx.textAlign = 'center';
    const yaz = (t, x, y, f, c, a) => { cx.save(); cx.translate(x, y); if (a) cx.rotate(a); cx.font = f; cx.lineWidth = 3.5; cx.strokeStyle = R.hale; cx.strokeText(t, 0, 0); cx.fillStyle = c; cx.fillText(t, 0, 0); cx.restore(); };
    const kf = ekr(38.432, 27.075); if (m > .008 && m < .06) { cx.font = 'italic 500 16px Onest,system-ui,sans-serif'; const w = cx.measureText('İzmir Körfezi').width; if (bos(kf[0] - w / 2, kf[1] - 14, w, 18)) { cx.fillStyle = R.suyazi; cx.fillText('İzmir Körfezi', ...kf); dolu.push([kf[0] - w / 2, kf[1] - 14, w, 18]); } }
    for (const [n, s, la, lo] of V.yer) {
      if (s === 0 ? m > .012 : s === 1 ? m > .13 : s === 2 ? m < .012 || m > .2 : m < .05) continue;
      const [x, y] = ekr(la, lo); if (x < 0 || y < 0 || x > W || y > H) continue;
      const f = s < 2 ? '700 15px Onest,system-ui,sans-serif' : s === 2 ? '600 13px Onest,system-ui,sans-serif' : '500 13px Onest,system-ui,sans-serif'; cx.font = f;
      const w = cx.measureText(n).width; if (!bos(x - w / 2, y - 13, w, 17)) continue; dolu.push([x - w / 2, y - 13, w, 17]); yaz(n, x, y, f, s < 2 ? R.yazi : R.yazi2);
    }
    if (m > .09) for (const [n, s, la, lo, a] of V.ad) {
      if (s === 3 && m < .16) continue; const [x, y] = ekr(la, lo); if (x < 0 || y < 0 || x > W || y > H) continue;
      cx.font = '500 13px Onest,system-ui,sans-serif'; const e = aci ? aci(la, lo, a) : a, w = cx.measureText(n).width, c = e > Math.PI / 2 ? e - Math.PI : e < -Math.PI / 2 ? e + Math.PI : e, bw = Math.abs(Math.cos(c)) * w + 12, bh = Math.abs(Math.sin(c)) * w + 14;
      if (!bos(x - bw / 2, y - bh / 2, bw, bh)) continue; dolu.push([x - bw / 2, y - bh / 2, bw, bh]); yaz(n, x, y + 4, cx.font, R.yazi2, c);
    }
    cx.textAlign = 'start';
  }
  // iki durak arası gerçek ray; yoksa düz çizgi
  function ray(a, b) { const r = D.ray[Math.min(a, b) + '-' + Math.max(a, b)], n = s => D.stops[s].slice(1, 3); return r ? (a < b ? r : [...r].reverse()) : [n(a), n(b)]; }
  const iz = l => l.slice(1).flatMap((s, i) => ray(l[i], s));
  // ray üzerinde f (0-1) oranındaki nokta ve kalan parça
  function arada(a, b, f) {
    const p = ray(a, b), u = [0]; for (let i = 1; i < p.length; i++) u.push(u[i - 1] + Math.hypot(X(p[i][1]) - X(p[i - 1][1]), Y(p[i][0]) - Y(p[i - 1][0])));
    const h = f * u[u.length - 1]; let i = 1; while (i < p.length - 1 && u[i] < h) i++;
    const t = Math.max(0, Math.min(1, (h - u[i - 1]) / (u[i] - u[i - 1] || 1))), n = [p[i - 1][0] + t * (p[i][0] - p[i - 1][0]), p[i - 1][1] + t * (p[i][1] - p[i - 1][1])];
    return [n, [n, ...p.slice(i)]];
  }
  return { kur, ciz, yazilar, iz, arada };
}
