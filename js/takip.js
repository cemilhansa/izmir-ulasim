// Takip: haritada ya da listede bir araca basınca kamera ona uçar ve peşinden gider; panelde sıradaki durak ve kalan duraklar akar.
// Otobüs canlı konumdan, raylı sistem ve vapur tarifeden yürür. İki konum arasındaki yer tahmindir.
function Takip({ $, esc, Motor, D, iz, guzergahAl, izdusum, nokta, hatlar, canli, renk, ekr, oto3, tren3, uc, vur, hizi }) {
  let T = null, ciz_ = 0; const az = matchMedia('(prefers-reduced-motion:reduce)'), ONLAR = ['M1', 'KONAK', 'KARSIYAKA', 'IZBAN'];
  /* tarifeli seferler: her desen için ray boyunca güzergâh ve durakların yeri */
  const yollar = new Map();
  const desenYol = pi => { let y = yollar.get(pi); if (y) return y; const p = D.pat[pi], P = [], s = [0], d = []; // p: noktalar, s: yol metresi, d: durak metreleri
    p[1].forEach((q, i) => { const l = i ? iz([p[1][i - 1], q]) : [D.stops[q].slice(1, 3)]; for (const n of l) { if (P.length) s.push(s.at(-1) + Motor.mesafe(...P.at(-1), ...n)); P.push(n); } d.push(s.at(-1)); });
    yollar.set(pi, y = { p: P, s, d }); return y; };
  const saat = t => { const d = new Date((t + 10800) * 1000); let g = d.getUTCDay(), m = d.getUTCHours() * 60 + d.getUTCMinutes() + (d.getUTCSeconds() + d.getUTCMilliseconds() / 1000) / 60; if (m < 180) { m += 1440; g = (g + 6) % 7; } return [g === 0 ? 2 : g === 6 ? 1 : 0, m]; };
  const metre = (of, d, x) => { const [j, f] = Motor.tarifeYer(of, x); return d[j] + f * (d[j + 1] - d[j]); };
  function trenler(t = Date.now() / 1000) { // şu an yolda olması gereken bütün seferler
    const [gun, m] = saat(t), l = []; D.pat.forEach((p, pi) => { const son = p[2].at(-1); for (const k of p[3][gun]) if (m >= k && m <= k + son) { const y = desenYol(pi), s = metre(p[2], y.d, m - k); l.push({ id: pi + '-' + k, pi, k, hat: p[0], s, yer: nokta(y, s) }); } }); return l; }

  // liste saniyede bir kurulur, yerler her karede hesaplanır
  const tazele = (l, t = Date.now() / 1000) => { const [, m] = saat(t); for (const b of l) { const y = desenYol(b.pi); b.s = metre(D.pat[b.pi][2], y.d, m - b.k); b.yer = nokta(y, b.s); } return l; };
  let trL = [], trZ = 0; const yoldakiler = () => { const z = performance.now(); if (!trZ || z - trZ > 1000) { trZ = z; trL = trenler(); } return tazele(trL); };

  /* takip edilen aracın o anki yeri */
  const yolda = (g, la, lo) => { if (la === undefined) return null; const [s, u] = izdusum(g, la, lo); return u < 250 ? s : null; };
  // İki servis de aynı konum kaydını yayımlıyor (27 Aralık 2026'da aynı noktalar ikisinde de görüldü): durak servisi saatini, hat servisi iç numarasını verir.
  // Kayıt ~80 saniyede bir yenilenir; en yeni kayıt alınır, arası son iki kaydın hızıyla tahmin edilir.
  const ayni = (p, q) => Motor.mesafe(p.la, p.lo, q.la, q.lo) < 5;
  function kayit(t) {
    const g = T.g, b0 = T.durakta && canli.arac(T.durakta), sb = b0 && !b0.geldi && b0.la !== undefined ? yolda(g, b0.la, b0.lo) : null, b = sb === null ? null : { s: sb, la: b0.la, lo: b0.lo, t: b0.gps, bek: b0.bekliyor };
    if (b) T.son = Math.max(T.son, b0.kayip ? b0.kayip : t);
    const l = (hatlar.araclar(T.hat) || []).filter(x => x.y === T.yon && x.la !== undefined); let a = l.find(x => x.id === T.oid);
    if (b && !T.kesin) { const k = l.find(x => ayni(x, b)); if (k) { a = k; T.oid = k.id; T.kesin = true; } }
    if (!a && T.oid === undefined && T.s !== null && (!b || t - T.bas > 40)) { const y = l.map(x => [Math.abs(x.h - (b ? b.s : T.s)), x]).sort((p, q) => p[0] - q[0])[0]; if (y && y[0] < 600) { a = y[1]; T.oid = a.id; } }
    if (a && b && !T.kesin && Math.abs(a.h - b.s) > 900) { a = null; T.oid = undefined; } // yanlış eşleşme
    if (!a) return b; T.son = t; const A = { s: a.h, la: a.la, lo: a.lo, t: t - (performance.now() - a.t) / 1000 - 30, bek: a.h < 40 };
    return b && (ayni(A, b) || b.t > A.t) ? b : A;
  }
  function otobusS(t) {
    const k = kayit(t), o = T.o, L = T.g.s.at(-1); if (!k && !o) return [T.s, 0];
    if (k && (!o || (ayni(k, o) ? k.t > o.t + 5 : k.t > o.t - 25))) {
      if (o) { const dt = Math.max(1, k.t - o.t), ds = k.s - o.s; if (ayni(k, o) || Math.abs(ds) < 15) { if (dt > 35) T.v = 0; } else if (dt > 15) T.v = Math.max(1.5, Math.min(11, hizi(T.hat, T.yon) * .5 + (ds > 0 ? ds / dt : 0) * .5)); else if (!T.v) T.v = hizi(T.hat, T.yon); }
      if (!o || !ayni(k, o) || k.t > o.t + 35) T.o = k; else { o.t = k.t; o.bek = k.bek; }
    }
    const n = T.o; T.yas = t - n.t; const y = Math.max(0, Math.min(240, T.yas)); const v = n.bek || n.s > L - 60 ? 0 : T.v; return [Math.min(L, n.s + v * (y - Math.max(0, y - 130) / 2)), T.yas > 240 ? 0 : T.yas > 130 ? v / 2 : v]; // yeni kayıt çoğu zaman 130-160. saniyede gelir: kesmek yerine yavaşlar
  }
  function kareS(t, dt) {
    if (T.tarife) { const [, m] = saat(t); T.gec = m - T.k; T.s = metre(D.pat[T.pi][2], T.g.d, T.gec); return; }
    const [h, v] = otobusS(t); if (h === null) return; T.s = T.s === null || Math.abs(h - T.s) > 1500 || az.matches ? h : Math.min(T.g.s.at(-1), Motor.ilerle(T.s, h, v, dt));
  }
  const dkKalan = i => T.tarife ? Motor.aralik(D.pat[T.pi][2])[i] - T.gec : (T.d[i].s - T.s) / hizi(T.hat, T.yon) / 60;
  const sirada = () => { const l = T.d; let i = 0; while (i < l.length - 1 && l[i].s <= T.s + (T.tarife ? 1 : 15)) i++; return i; };
  const son = () => T.d.at(-1).s - T.s < (T.tarife ? 1 : 60);

  async function durakAl() { // otobüsün durak sırası sefer dosyasından gelir
    const H = T; await hatlar.seferAl(); if (T !== H) return; let p = null; for (let i = 0, q; q = Motor.desen(i); i++) if (q.dur && q.hat === T.hat && q.yon === T.yon) { p = q; break; }
    if (!p) { T.durakYok = true; return; } const L = T.g.s.at(-1); let once = 0;
    T.d = p.ss.map((q, i) => { const k = Motor.durak(q), tah = p.of[i] * L; let en = 80, s = tah; for (let j = 1; j < T.g.p.length; j++) if (T.g.s[j] > tah - 600 && T.g.s[j - 1] < tah + 600) { const dar = { p: T.g.p.slice(j - 1, j + 1), s: [0, T.g.s[j] - T.g.s[j - 1]] }, [x, u] = izdusum(dar, k[1], k[2]); if (u < en - 1) { en = u; s = T.g.s[j - 1] + x; } }
      s = once = Math.max(once, Math.min(L, s)); return { ad: k[0], s, yer: [k[1], k[2]] }; }); panelKur();
  }
  async function ac(a) { // a: {tren: 'desen-kalkış'} ya da {hat, yon, oid | durakta, s}
    if (a.tren) { const [pi, k] = a.tren.split('-').map(Number), p = D.pat[pi], g = desenYol(pi); T = { tarife: true, id: a.tren, pi, k, hat: p[0], g, s: 0, d: p[1].map((q, i) => ({ ad: D.stops[q][0], s: g.d[i], yer: D.stops[q].slice(1, 3) })), nereye: D.stops[p[1].at(-1)][0] }; kareS(Date.now() / 1000, 0); }
    else { const g = a.g || await guzergahAl(a.hat, a.yon); if (!g || (a.s ?? yolda(g, a.la, a.lo)) === null) return false; T = { hat: a.hat, yon: a.yon, oid: a.oid, durakta: a.durakta, g, s: a.s ?? yolda(g, a.la, a.lo), d: null, son: Date.now() / 1000, bas: Date.now() / 1000, v: hizi(a.hat, a.yon), o: null, nereye: hatlar.uc(a.hat, a.yon) }; hatlar.izle(a.hat); durakAl(); }
    T.renk = renk(T.hat); T.ad = Motor.HATLAR[T.hat]?.ad || T.hat; T.in = -1; T.onS = -1; panelKur(); return true;
  }
  const OKLAR = { oto: '<svg viewBox="0 0 44 24" aria-hidden="true"><path d="M3 5a3 3 0 0 1 3-3h30c3 0 5 3 5.500 7l.5 5v5H3z" fill="var(--c)"/><path d="M7 6h7v6H7zM16 6h7v6h-7zM25 6h7v6h-7zM34 6h2.500c1.500 1 2 3 2.300 6H34z" fill="#fff"/><circle cx="12" cy="19" r="4" fill="var(--ink)"/><circle cx="33" cy="19" r="4" fill="var(--ink)"/></svg>', tren: '<svg viewBox="0 0 44 24" aria-hidden="true"><path d="M2 5a3 3 0 0 1 3-3h26c6 0 11 6 11 13v3H2z" fill="var(--c)"/><path d="M6 6h7v6H6zM15 6h7v6h-7zM24 6h7v6h-7zM33 6.500c3 1 4.500 3 5.200 5.500H33z" fill="#fff"/><path d="M1 21h42" stroke="var(--ink)" stroke-width="2.500"/></svg>' };
  function panelKur() {
    const e = $('takip'); e.style.setProperty('--c', T.renk);
    e.innerHTML = `<div class="tbas"><span class="r">${esc(T.ad)}</span><span class="nereye">${esc(T.nereye)} yönü</span><button id="tbitir">Bitir</button></div>
<p class="tdurum" data-m="${T.tarife ? 'tarife' : 'canli'}"></p>
${T.d ? `<div class="tsira"><div><span id="tet">Sıradaki durak</span><h1 id="tad"></h1></div><strong id="tdk"></strong></div><div class="tyol"><i></i><i class="dolu"></i><b></b><b class="ikinci"></b><span>${T.tarife ? OKLAR.tren : OKLAR.oto}</span></div>
<p id="tin" role="status"></p><ol id="tliste">${T.d.map((d, i) => `<li><button data-i="${i}"><span>${esc(d.ad)}</span><em></em></button></li>`).join('')}</ol>` : `<p class="dip">${T.durakYok ? 'Belediyenin verisinde bu yönün durak sırası yok. Otobüsü haritadan izleyebilirsin.' : 'Duraklar yükleniyor…'}</p>`}`;
    $('tbitir').onclick = () => api.bitir(); if (T.d) $('tliste').onclick = x => { const b = x.target.closest('button'); if (!b) return; const i = +b.dataset.i; T.in = T.in === i ? -1 : i; T.uyari = false; T.onS = -1; panel(); }; T.onS = -1; panel();
  }
  const yazi = (n, t) => { if (n.textContent !== t) { n.textContent = t; return true; } }, dkY = (x, y) => (T.tarife ? '' : '≈ ') + Math.max(y ? 0 : 1, Math.round(x)) + ' dk';
  function panel() {
    const e = $('takip'), t = Date.now() / 1000, eski = !T.tarife && t - T.son > 60; T.eski = eski;
    yazi(e.querySelector('.tdurum'), T.tarife ? 'Tarifeye göre. Rötar görünmez.' : eski ? 'Konum gelmiyor, son bilinen yer.' : T.yas > 100 ? `Son konum ${Math.round(T.yas / 60)} dk önce, arası tahmin.` : 'Canlı konum. Dakikalar tahmini.'); e.querySelector('.tdurum').dataset.m = T.tarife ? 'tarife' : eski ? 'yok' : 'canli';
    if (!T.d) return; const i = sirada(), bitti = son(), d = T.d[i], k = dkKalan(i);
    yazi($('tet'), bitti ? 'Son durak' : i === 0 ? 'İlk durak' : 'Sıradaki durak');
    if (yazi($('tad'), d.ad) && T.onS >= 0 && !az.matches) $('tad').animate([{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    yazi($('tdk'), bitti ? 'Vardı' : k < .6 ? 'Şimdi' : dkY(k));
    const a = i ? T.d[i - 1].s : 0, f = i ? Math.max(0, Math.min(1, (T.s - a) / (d.s - a || 1))) : 0; e.querySelector('.tyol').style.setProperty('--f', f);
    if (T.onS !== i) { const L = $('tliste'); [...L.children].forEach((li, j) => { li.className = (j < i ? 'gecti' : j === i ? 'simdi' : '') + (j === T.in ? ' inis' : ''); li.firstChild.disabled = j < i; }); T.onS = i; }
    [...$('tliste').children].forEach((li, j) => { if (j >= i) yazi(li.querySelector('em'), j === T.in ? 'İneceğim, ' + dkY(dkKalan(j)) : dkY(dkKalan(j))); else yazi(li.querySelector('em'), ''); });
    if (T.in >= 0) { const n = T.in - i; yazi($('tin'), n < 0 ? `${T.d[T.in].ad} geçildi.` : n === 0 ? `Sıradaki durakta in: ${T.d[T.in].ad}` : `${T.d[T.in].ad} için ${n + 1} durak kaldı.`); $('tin').className = n === 0 ? 'vur' : ''; if (n === 0 && !T.uyari) { T.uyari = true; navigator.vibrate?.([200, 100, 200]); } } else { yazi($('tin'), 'İneceğin durağa dokun, yaklaşınca haber vereyim.'); $('tin').className = ''; }
  }
  const yer = (o = 0) => nokta(T.g, Math.max(0, Math.min(T.g.s.at(-1), T.s + o)));
  const yon = () => { const L = T.g.s.at(-1), a = Math.max(0, Math.min(L - 70, T.s - 10)), p = nokta(T.g, a), q = nokta(T.g, Math.min(L, a + 70)); return [(q[1] - p[1]) * 87200, -(q[0] - p[0]) * 111200]; };

  /* çizim */
  const etiket = (cx, x, y, ad, c, tarife) => { const w = Math.max(30, cx.measureText(ad).width + 14); cx.beginPath(); cx.roundRect(x - w / 2, y - 12, w, 24, 8); cx.fillStyle = tarife ? '#fff' : c; cx.fill(); cx.strokeStyle = tarife ? c : '#fff'; cx.lineWidth = 2.5; cx.stroke(); cx.fillStyle = tarife ? c : '#fff'; cx.fillText(ad, x, y + 4.5); };
  function tren(cx, l, m) { // l: trenler(); uzakta küçük nokta, yakında etiket ve vagonlar
    cx.font = '700 13px Onest,system-ui,sans-serif'; cx.textAlign = 'center'; const g = l.map(b => [b, ekr(...b.yer)]).filter(([, p]) => p[0] > -30 && p[1] > -30 && p[0] < innerWidth + 30 && p[1] < innerHeight + 30).sort((a, b) => a[1][1] - b[1][1]);
    for (const [b, p] of g) { const H = Motor.HATLAR[b.hat]; let [x, y] = p; if (m < .045) { if (m < .02) continue; cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fillStyle = H.renk; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke(); vur(x, y, () => ({ tren: b.id }), 14); continue; }
      if (uc.fi && b.hat !== 'VAPUR') [x, y] = tren3(cx, desenYol(b.pi), b.s, H.renk, b.hat === 'IZBAN' ? 5 : b.hat === 'M1' ? 4 : 3); etiket(cx, x, y, H.ad, H.renk, true); vur(x, y, () => ({ tren: b.id })); }
    cx.textAlign = 'start';
  }
  function ciz(cx, yazilar, m) {
    const g = T.g, a = T.s, kes = (x, y) => [nokta(g, x), ...g.p.filter((_, i) => g.s[i] > x && g.s[i] < y), nokta(g, y)], cizgi = (l, c, w, s = 1) => { cx.globalAlpha = s; cx.beginPath(); l.forEach((p, i) => i ? cx.lineTo(...ekr(...p)) : cx.moveTo(...ekr(...p))); cx.strokeStyle = c; cx.lineWidth = w; cx.stroke(); cx.globalAlpha = 1; };
    cx.lineJoin = cx.lineCap = 'round'; const L = g.s.at(-1), i = T.d ? sirada() : 0, dur = T.d ? T.d.map((d, j) => [d, j, ekr(...nokta(g, d.s))]).filter(([, , p]) => p[0] > -60 && p[1] > -20 && p[0] < innerWidth + 60 && p[1] < innerHeight) : [];
    cx.font = '700 14px Onest,system-ui,sans-serif'; const ad = dur.filter(([, j]) => m > .12 && j >= i || j === i || j === T.in).map(([d, j, [x, y]]) => { const w = cx.measureText(d.ad).width; return [d.ad, x + 14 + w > innerWidth - 66 && x > w + 20 ? x - 14 - w : x + 14, y + 5, w, j]; }).filter((q, n, l) => q[4] === i || q[4] === T.in || !l.some((r, k) => k < n && Math.abs(r[2] - q[2]) < 20 && Math.abs(r[1] - q[1]) < 90)), ben = ekr(...yer());
    yazilar([[ben[0] - 30, ben[1] - 40, 60, 60], ...ad.map(q => [q[1], q[2] - 14, q[3], 18])]);
    cizgi(kes(0, a), T.renk, 5, .3); cizgi(kes(a, L), '#fff', 10); cizgi(kes(a, L), T.renk, 6);
    for (const [, j, p] of dur) { cx.beginPath(); cx.arc(...p, j === i || j === T.in ? 8 : 5, 0, 7); cx.fillStyle = j === T.in ? '#d01462' : '#fff'; cx.fill(); cx.strokeStyle = j < i ? '#8a94a3' : j === T.in ? '#fff' : T.renk; cx.lineWidth = 3; cx.stroke(); }
    cx.font = '700 14px Onest,system-ui,sans-serif'; const [zemin, ink] = renk('zemin'); for (const [t, x, y] of ad) { cx.lineWidth = 5; cx.strokeStyle = zemin; cx.strokeText(t, x, y); cx.fillStyle = ink; cx.fillText(t, x, y); }
    if (T.tarife) tren(cx, yoldakiler().filter(b => b.id !== T.id), m); else { cx.font = '700 13px Onest,system-ui,sans-serif'; cx.textAlign = 'center'; for (const b of hatlar.araclar(T.hat) || []) if (b.id !== T.oid && !(b.y === T.yon && Math.abs(b.s - T.s) < 120)) { const q = hatlar.yol(b.y), [x, y] = oto3(cx, nokta(q, b.s), nokta(q, Math.min(q.s.at(-1), b.s + 15)), T.renk); etiket(cx, x, y, T.ad, T.renk); vur(x, y, () => ({ hat: T.hat, yon: b.y, oid: b.id, s: b.s })); } }
    if (!az.matches) { const f = performance.now() / 1800 % 1; cx.beginPath(); cx.arc(...ben, 14 + f * 30, 0, 7); cx.strokeStyle = T.renk; cx.globalAlpha = (1 - f) * .6; cx.lineWidth = 3; cx.stroke(); cx.globalAlpha = 1; }
    cx.font = '700 14px Onest,system-ui,sans-serif'; cx.textAlign = 'center'; const v = T.hat === 'VAPUR', [x, y] = v ? ekr(...yer()) : T.tarife && uc.fi ? tren3(cx, g, T.s, T.renk, T.hat === 'IZBAN' ? 5 : T.hat === 'M1' ? 4 : 3) : oto3(cx, yer(), yer(15), T.renk); etiket(cx, x, y, T.ad, T.renk); cx.textAlign = 'start';
  }
  const api = { ac, ciz, tren, trenler, yoldakiler, yer, yon, get acik() { return !!T; }, durum: () => T && { ...T, sira: T.d ? sirada() : -1 },
    kare(t, dt) { kareS(t, dt); if (performance.now() - ciz_ > 200) { ciz_ = performance.now(); panel(); } },
    kapat() { T = null; hatlar.izle(null); }, bitir() {}, ozet() { if (!T.d) return T.ad; const i = sirada(); return `${T.ad}: sıradaki ${T.d[i].ad}, ${dkY(dkKalan(i))}`; } };
  return api;
}
