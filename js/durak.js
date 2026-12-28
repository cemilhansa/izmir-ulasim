// "Duraktayım" ekranı: durağa gelen araçlar, geri sayım ve harita üzerinde hareket.
// hizi(hat, yön): o hattın ölçülen ortalama hızı (veri/hiz.json, m/sn). PAY: çıkış önerisinde otobüs ortalamadan bu kadar hızlı gelebilir sayılır.
// Konumlar ~80 saniyede bir yenilenir; arada otobüs hattın hızı ile son kayıttaki anlık hızının karışımıyla ilerletilir.
// Otobüs: canlı servis. Raylı sistem ve vapur: tarife.
function DurakEkrani({ iz: rayda, hatIz, $, esc, ekr, boya, sigdir, Motor, kucult, oku, yaz, guzergahAl, izdusum, nokta, yakinlik, oto3, uc, vur, tkp, trenCiz, hizi, PAY = 1.4 }) {
  const URL_ = 'https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/Araclar/DuragaYaklasanOtobusler?durakKodu=';
  const RENK = ['#c2185b', '#00695c', '#4527a0', '#b23c00', '#1b5e20', '#0d47a1', '#8d2f2f', '#6a1b9a'], H = Motor.HATLAR;
  const az = matchMedia('(prefers-reduced-motion:reduce)');
  const NOKTA = .2; // durak noktaları bu yakınlıktan sonra (piksel/metre) çizilir ve seçilir
  let D, duraklar = [], sec = null, mod = '', acik = false, arac = new Map(), suz = null, yuru = oku('yuru', 5), sonCek = 0, sonIyi = 0, hata = false, son = 0, cizildi = 0, bekle = false, veri = false, ilkCerceve = false;
  let fav = oku('fav', null);
  const simdi = () => Date.now() / 1000;
  const ist = t => { const d = new Date((t + 10800) * 1000); return d.getUTCHours() * 60 + d.getUTCMinutes() + (d.getUTCSeconds() + d.getUTCMilliseconds() / 1000) / 60; };
  const hh = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
  const renk = h => H[h]?.renk || RENK[[...String(h)].reduce((a, c) => a * 7 + c.charCodeAt(0), 0) % RENK.length];

  const yollar = new Map(); // 'hat-yön' -> güzergâh ya da null

  /* otobüs gözlemi: [hat, yön, kimlik, gps, sıra, hedefSıra, hedefeMetre, lat, lon, sonrakiDurak, varış] */
  function isle(liste, t) {
    const gor = new Set();
    for (const o of liste) {
      const [hat, yon, id, gps, sira, hedef, m, la, lo, sonr, varis, anlik] = o; gor.add(id);
      let b = arac.get(id);
      if (!b) arac.set(id, b = { id, hat, varis, k: m, yeni: true });
      if (b.gps === gps) continue;
      const g = yollar.get(hat + '-' + yon); let s = null, hs = null;
      if (g) { const [h, u] = izdusum(g, sec.lat, sec.lon); hs = h; const [q, w] = izdusum(g, la, lo, h); if (u < 150 && w < 250) s = q; }
      Object.assign(b, { yon, gps, anlik, sira, n: Math.max(1, hedef - sira), m, la, lo, sonr, varis, g: s === null ? null : g, s, hs, bekliyor: sira === 0, geldi: 0, kayip: 0 });
    }
    for (const [id, b] of arac) if (!gor.has(id) && !b.tarife && !b.geldi) { if (b.k < 500) b.geldi = t; else if (!b.kayip) b.kayip = t; }
  }
  const cevir = l => (l || []).map(x => [x.lineCode, x.direction, x.vehicleNo, Date.parse(x.gpsTime) / 1000, x.stationOrder, x.targetStationOrder, x.distanceToTarget, x.currentLocation.lat, x.currentLocation.lng, x.nextStationName, x.ending, x.currentSpeed / 3.6]);
  async function cek() {
    if (bekle) return; bekle = true; const kod = sec.kod; sonCek = Date.now();
    try {
      const c = new AbortController(), z = setTimeout(() => c.abort(), 9000), y = await fetch(URL_ + kod, { signal: c.signal, cache: 'no-store' });
      if (!y.ok) throw 0; const j = await y.json(); clearTimeout(z);
      if (!Array.isArray(j.Data?.data)) throw 0;
      const l = cevir(j.Data.data), yeni = [...new Map(l.map(o => [o[0] + '-' + o[1], o])).entries()].filter(([k]) => !yollar.has(k));
      // güzergâh gecikirse otobüsleri bekletme; harita çizgisi sonraki yenilemede gelir
      await Promise.race([Promise.all(yeni.map(async ([k, o]) => yollar.set(k, await guzergahAl(o[0], o[1])))), new Promise(r => setTimeout(r, 2500))]);
      if (sec?.kod === kod) { mod = 'canli'; veri = true; hata = false; sonIyi = Date.now(); isle(l, simdi()); if (ilkCerceve && acik) { ilkCerceve = false; ilerle(simdi(), 1); cerceve(); } }
    } catch { if (sec?.kod === kod) hata = true; }
    bekle = false; if (acik && sec?.kod && sec.kod !== kod) cek();
  }

  /* tarife: raylı sistem ve vapur */
  function tarife(t) {
    const d = new Date((t + 10800) * 1000); let g = d.getUTCDay(), m = ist(t); if (m < 180) { m += 1440; g = (g + 6) % 7; }
    const gun = g === 0 ? 2 : g === 6 ? 1 : 0, l = [], ilk = [];
    D.pat.forEach((p, pi) => { const i = p[1].indexOf(sec.i); if (i < 0 || i === p[1].length - 1) return;
      ilk.push(p[3][gun][0] + p[2][i]);
      for (const k of p[3][gun]) { const v = k + p[2][i]; if (v >= m - .2 && v < m + 75) l.push({ v, k, p, i, id: pi + '-' + k }); } });
    l.sort((a, b) => a.v - b.v); const say = {}, gor = new Set(); veri = true;
    for (const x of l) {
      const yon = x.p[1][x.p[1].length - 1], a = x.p[0] + D.stops[yon][0]; if ((say[a] = (say[a] || 0) + 1) > 3) continue; gor.add(x.id);
      let b = arac.get(x.id); if (!b) arac.set(x.id, b = { id: x.id, hat: x.p[0], varis: D.stops[yon][0], tarife: true, yeni: true });
      const gec = m - x.k, of = x.p[2]; b.dk = x.v - m; b.saat = x.v; b.bekliyor = gec < 0; b.kalkis = x.k; b.bas = D.stops[x.p[1][0]][0]; b.yuruyen = x.i;
      let [j, f] = x.i ? Motor.tarifeYer(of, gec) : [0, 1]; if (x.i && j >= x.i) { j = x.i - 1; f = 1; } b.nk = x.i ? x.i - j - f : 0; b.n = Math.max(1, Math.ceil(b.nk)); if (!x.i) b.n = 0;
      const s0 = x.p[1][j], s1 = x.p[1][x.i ? j + 1 : j], B = D.stops[s1];
      if (x.i) { const [n, k] = rayda(s0, s1, f), g = x.p[1].slice(j + 1, x.i + 1); b.yer = n; b.iz = [...k, ...hatIz(g)]; } else { b.yer = B.slice(1, 3); b.iz = [b.yer]; } b.sonr = B[0];
    }
    for (const [id, b] of arac) if (!gor.has(id) && !b.geldi) { if (b.dk < .5) b.geldi = t; else arac.delete(id); }
    ekran.bos = `Yaklaşan sefer yok. ${ilk.length ? 'İlk sefer ' + hh(Math.min(...ilk)) + '.' : 'Bu gün bu duraktan sefer görünmüyor.'}`;
  }
  const ekran = { bos: '' };

  /* her karede kalan yol ve süre */
  function ilerle(t, dt) {
    for (const [id, b] of arac) {
      if (b.geldi) { b.k = 0; b.nk = 0; b.dk = 0; if (t - b.geldi > 9) arac.delete(id); continue; }
      if (b.kayip && t - b.kayip > 75) { arac.delete(id); continue; }
      if (b.tarife) continue;
      const v = hizi(b.hat, b.yon), va = b.anlik >= 0 && b.anlik < 28 ? v * .7 + b.anlik * .3 : v, yas = Math.max(0, t - b.gps); b.yas = yas;
      const hedef = b.bekliyor ? b.m : Math.max(b.m > 60 ? 25 : 0, b.m - va * Math.min(120, yas)); b.enErken = b.m / (v * PAY) / 60 - Math.min(180, yas) / 60;
      b.k = az.matches ? hedef : b.k + (hedef - b.k) * (1 - Math.exp(-dt / 1.1)); b.dk = b.k / v / 60; b.nk = b.n * Math.min(1, b.k / b.m || 0);
      if (b.g) { b.sx = Math.max(0, Math.min(b.hs, b.s + (b.m - b.k) * (b.hs - b.s) / (b.m || 1))); b.yer = nokta(b.g, Math.max(0, Math.min(b.hs, b.s + (b.m - b.k) * (b.hs - b.s) / (b.m || 1)))); b.ileri = nokta(b.g, Math.min(b.hs, b.s + (b.m - b.k) * (b.hs - b.s) / (b.m || 1) + 15)); if (b.ileri[0] === b.yer[0] && b.ileri[1] === b.yer[1]) b.ileri = b.ilSon; else b.ilSon = [b.yer[0] * 2 - b.ileri[0], b.yer[1] * 2 - b.ileri[1]].map((v, i) => 2 * b.yer[i] - v); } else { b.yer = [b.la, b.lo]; b.ileri = [sec.lat, sec.lon]; }
    }
  }

  /* kartlar */
  const OTO = '<svg viewBox="0 0 44 24" aria-hidden="true"><path d="M3 5a3 3 0 0 1 3-3h30c3 0 5 3 5.500 7l.5 5v5H3z" fill="var(--c)"/><path d="M7 6h7v6H7zM16 6h7v6h-7zM25 6h7v6h-7zM34 6h2.500c1.500 1 2 3 2.300 6H34z" fill="#fff"/><circle cx="12" cy="19" r="4" fill="var(--ink)"/><circle cx="33" cy="19" r="4" fill="var(--ink)"/><circle cx="12" cy="19" r="1.500" fill="#fff"/><circle cx="33" cy="19" r="1.500" fill="#fff"/></svg>';
  const TREN = '<svg viewBox="0 0 44 24" aria-hidden="true"><path d="M2 5a3 3 0 0 1 3-3h26c6 0 11 6 11 13v3H2z" fill="var(--c)"/><path d="M6 6h7v6H6zM15 6h7v6h-7zM24 6h7v6h-7zM33 6.500c3 1 4.500 3 5.200 5.500H33z" fill="#fff"/><path d="M1 21h42" stroke="var(--ink)" stroke-width="2.500"/></svg>';
  const VAP = '<svg viewBox="0 0 44 24" aria-hidden="true"><path d="M10 3h20l3 7H10z" fill="#fff" stroke="var(--c)" stroke-width="2"/><path d="M2 11h40l-5 9H8z" fill="var(--c)"/><path d="M1 22c4-2 7 2 11 0s7 2 11 0 7 2 11 0 6 1 9 0" fill="none" stroke="var(--soluk)" stroke-width="2"/></svg>';
  const el = new Map();
  function kart(b) {
    let e = el.get(b.id); if (e) return e;
    e = document.createElement('div'); e.className = 'arac'; e.tabIndex = 0; e.setAttribute('role', 'button'); e.onclick = () => izle(b.id); e.onkeydown = x => { if (x.key === 'Enter') izle(b.id); }; e.style.setProperty('--c', renk(b.hat));
    e.innerHTML = `<span class="r">${esc(H[b.hat]?.ad || b.hat)}</span><span class="nereye">${esc(b.varis)}</span><span class="kac"><b></b><small></small></span><div class="serit"><i class="ray"></i>${Array.from({ length: 8 }, (_, i) => `<i class="nk" style="left:${i / 8 * 100}%"></i>`).join('')}<i class="ben"></i><span class="oto">${b.hat === 'VAPUR' ? VAP : b.tarife ? TREN : OTO}</span></div><span class="nerde"></span><span class="cik"></span>`;
    el.set(b.id, e); return e;
  }
  const hedefi = b => b.tarife ? { tren: b.id } : { hat: b.hat, yon: b.yon, durakta: b.id, g: b.g, s: b.g ? b.sx : undefined, la: b.la, lo: b.lo };
  const izle = id => { const b = arac.get(id), h = b && hedefi(b); if (h) tkp(h, () => sigdir([[b.la - .003, b.lo - .004], [b.la + .003, b.lo + .004]])); };
  const yazi = (n, t) => { if (n.textContent !== t) { n.textContent = t; return true; } };
  function kartlar(t) {
    const kutu = $('araclar'), l = [...arac.values()].filter(b => !suz || b.hat === suz).sort((a, b) => a.dk - b.dk).slice(0, 8), canli = new Set(l.map(b => b.id));
    for (const [id, e] of el) if (!canli.has(id)) { e.remove(); el.delete(id); }
    const sira = [...kutu.children], ist_ = l.map(kart);
    if (ist_.some((e, i) => sira[i] !== e)) {
      const eski = new Map(sira.map(e => [e, e.offsetTop])); ist_.forEach((e, i) => { if (kutu.children[i] !== e) kutu.insertBefore(e, kutu.children[i] || null); });
      if (!az.matches) for (const e of ist_) { const o = eski.get(e); if (o === undefined) e.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' }); else if (o !== e.offsetTop) e.animate([{ transform: `translateY(${o - e.offsetTop}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    }
    for (const b of l) {
      const e = el.get(b.id), d = Math.floor(b.dk + (b.tarife ? 0 : .5)), yakin = !b.geldi && b.dk < 1 && !b.bekliyor;
      const [s, y] = b.geldi ? ['Durakta', ''] : yakin ? ['Geliyor', ''] : [String(d), 'dk'], B = e.querySelector('b');
      if (yazi(B, s) && !b.yeni && !az.matches) B.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
      b.yeni = false; yazi(e.querySelector('small'), y ? b.bekliyor && !b.tarife ? 'dk ve üzeri' : y : ''); e.classList.toggle('yakin', yakin || !!b.geldi);
      e.querySelector('.oto').style.left = Math.max(0, 1 - b.nk / 8) * 100 + '%'; e.classList.toggle('uzak', b.nk > 8); e.classList.toggle('dur', !!b.bekliyor);
      const n = b.geldi ? 0 : Math.max(1, Math.ceil(b.nk - .02));
      yazi(e.querySelector('.nerde'), b.geldi ? 'Durağa vardı' : b.tarife ? (b.n === 0 ? `${hh(b.saat)} kalkışı, sefer buradan başlıyor` : b.bekliyor ? `${b.bas} kalkışı ${hh(b.kalkis)}` : `${n} durak kaldı, saat ${hh(b.saat)}`) : b.bekliyor ? `İlk durakta bekliyor, ${n} durak geride` : b.kayip ? 'Konum gelmiyor' : `${n} durak${b.yas < 60 ? ' kaldı' : ''}, ${b.k >= 950 ? (b.k / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' km' : Math.max(50, Math.round(b.k / 50) * 50) + ' m'}${b.yas < 60 ? '' : ` · konum ${b.yas < 175 ? Math.floor(b.yas / 10) * 10 + ' sn' : Math.round(b.yas / 60) + ' dk'} önce`}`);
      const c = e.querySelector('.cik'), f = (b.tarife ? b.dk : b.enErken) - yuru; let q = '';
      if (yuru && !b.geldi) q = b.bekliyor && !b.tarife ? 'Kalkışı belli değil' : b.dk - yuru < -.5 ? 'Yetişmez' : f < 1 ? 'Şimdi çık' : `${Math.floor(f)} dk sonra çık`;
      yazi(c, q); c.classList.toggle('vur', q === 'Şimdi çık'); e.classList.toggle('gec', q === 'Yetişmez');
    }
    const hatlar = [...new Set([...arac.values()].map(b => b.hat))].sort((a, b) => String(a).localeCompare(b, 'tr', { numeric: true })); if (suz && !hatlar.includes(suz)) hatlar.push(suz);
    const im = hatlar.join() + suz; if ($('hatlar').dataset.im !== im) { $('hatlar').dataset.im = im; $('hatlar').innerHTML = hatlar.length > 1 || suz ? `<button data-h="" aria-pressed="${!suz}">Tüm hatlar</button>` + hatlar.map(h => `<button data-h="${esc(h)}" aria-pressed="${suz === h}">${esc(H[h]?.ad || h)}</button>`).join('') : ''; }
    yazi($('yokk'), l.length ? '' : !veri ? (hata ? 'Belediyenin canlı servisi yanıt vermiyor. İnternetin açıksa birazdan düzelir, sayfa kendisi yeniden dener.' : 'Araçlar aranıyor…') : suz ? `${H[suz]?.ad || suz} şu an yaklaşmıyor.` : sec.kod ? 'Şu an bu durağa yaklaşan otobüs görünmüyor.' : ekran.bos);
    const durum = !sec.kod ? 'Tarifeye göre. Rötar görünmez.' : !veri ? (hata ? 'Canlı veriye ulaşılamıyor.' : 'Bağlanıyor…') : Date.now() - sonIyi > 60000 ? 'Bağlantı koptu, son bilinen konumlar.' : 'Canlı. Aradaki hareket tahmin.';
    yazi($('durum'), durum); $('durum').dataset.m = !sec.kod ? 'tarife' : veri && Date.now() - sonIyi < 60000 ? 'canli' : 'yok';
  }

  /* döngü */
  function don(z) {
    if (!acik) return; requestAnimationFrame(don); if (document.hidden) return;
    const dt = Math.min(.1, (z - son) / 1000 || 0); if (az.matches && z - son < 1000) return; son = z;
    const t = simdi();
    if (sec.kod && Date.now() - sonCek > 15000) cek();
    if (!sec.kod && (!az.matches || z - cizildi > 900)) tarife(Date.now() / 1000);
    ilerle(sec.kod ? t : Date.now() / 1000, dt); if (z - cizildi > 60) { cizildi = z; kartlar(t); } boya();
  }

  /* harita katmanı */
  function ciz(cx, z, yazilar) {
    if (!sec) return; const e0 = ekr(sec.lat, sec.lon), l = [...arac.values()].filter(b => b.yer && (!suz || b.hat === suz)).sort((a, b) => b.dk - a.dk).slice(-8);
    yazilar([[e0[0] - 16, e0[1] - 16, 32, 32], ...l.map(b => { const [x, y] = oto3(null, b.yer); return [x - 24, y - 16, 48, 32]; })]);
    cx.lineJoin = cx.lineCap = 'round';
    for (const b of l) {
      let iz = b.iz; if (b.g) { const a = b.s + (b.m - b.k) * (b.hs - b.s) / (b.m || 1); iz = [b.yer, ...b.g.p.filter((_, i) => b.g.s[i] > a && b.g.s[i] < b.hs), [sec.lat, sec.lon]]; }
      if (!iz) continue; cx.beginPath(); iz.forEach((p, i) => i ? cx.lineTo(...ekr(...p)) : cx.moveTo(...ekr(...p)));
      cx.strokeStyle = '#fff'; cx.lineWidth = 8; cx.stroke(); cx.strokeStyle = renk(b.hat); cx.lineWidth = 4.5; cx.stroke();
    }
    if (yakinlik() > NOKTA) for (const d of duraklar) { if (d === sec) continue; const [x, y] = ekr(d.lat, d.lon); if (x < -8 || y < -8 || x > innerWidth + 8 || y > innerHeight + 8) continue; cx.beginPath(); cx.arc(x, y, 4, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = d.kod ? '#0d47a1' : '#d7193f'; cx.lineWidth = 2; cx.stroke(); }
    if (!az.matches) { const f = z / 1800 % 1; cx.beginPath(); cx.arc(...e0, 11 + f * 26, 0, 7); cx.strokeStyle = `rgba(208,20,98,${(1 - f) * .8})`; cx.lineWidth = 3; cx.stroke(); }
    cx.beginPath(); cx.arc(...e0, 11, 0, 7); cx.fillStyle = '#d01462'; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 4; cx.stroke();
    trenCiz(cx, new Set(arac.keys()));
    cx.font = '700 14px Onest,system-ui,sans-serif'; cx.textAlign = 'center';
    if (uc.fi) l.sort((a, b) => ekr(...a.yer)[1] - ekr(...b.yer)[1]);
    for (const b of l) { const vapur = b.hat === 'VAPUR', [x, y] = vapur ? ekr(...b.yer) : oto3(cx, b.yer, b.ileri || b.iz?.[1], renk(b.hat)), m = H[b.hat]?.ad || b.hat, w = Math.max(34, cx.measureText(m).width + 16); cx.beginPath(); cx.roundRect(x - w / 2, y - 14, w, 28, 9); cx.fillStyle = renk(b.hat); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.stroke(); cx.fillStyle = '#fff'; cx.fillText(m, x, y + 5); vur(x, y, () => hedefi(b)); }
    cx.textAlign = 'start';
  }
  const cerceve = () => { if (uc.ac) { const n = [[sec.lat - .0022, sec.lon - .0028], [sec.lat + .0022, sec.lon + .0028]], y = [...arac.values()].filter(b => b.yer && (!suz || b.hat === suz) && Motor.mesafe(sec.lat, sec.lon, ...b.yer) < 1500).sort((a, b) => a.dk - b.dk)[0]; if (y) n.push(y.yer); return sigdir(n); }
    const n = [[sec.lat - .006, sec.lon - .008], [sec.lat + .006, sec.lon + .008]]; for (const b of [...arac.values()].filter(b => b.yer && (!suz || b.hat === suz)).sort((a, b) => a.dk - b.dk).slice(0, 3)) if (Motor.mesafe(sec.lat, sec.lon, ...b.yer) < 6000) n.push(b.yer); sigdir(n); };

  /* durak seçimi */
  function favCiz() { $('favlar').innerHTML = fav.map(k => duraklar.find(d => d.key === k)).filter(Boolean).map(d => `<button data-k="${d.key}" aria-pressed="${sec?.key === d.key}">${esc(d.ad)}<small>${esc(d.tur)}</small></button>`).join(''); const v = fav.includes(sec.key); $('yildiz').setAttribute('aria-pressed', v); $('yildiz').setAttribute('aria-label', v ? 'Favorilerden çıkar' : 'Favorilere ekle'); }
  function durakSec(d) {
    sec = d; arac.clear(); el.forEach(e => e.remove()); el.clear(); suz = null; sonCek = 0; sonIyi = 0; hata = false; veri = false; yaz('durak', d.key); if (mod === 'canli') mod = '';
    $('durakAd').textContent = d.ad; $('durakAlt').textContent = d.alt; $('q').value = ''; $('qliste').hidden = true; araAc(false); favCiz();
    if (!acik) return; if (d.kod) cek(); else tarife(Date.now() / 1000);
    ilerle(d.kod ? simdi() : Date.now() / 1000, 1); kartlar(simdi()); cerceve(); if (d.kod) ilkCerceve = true;
  }
  function ara() {
    const q = kucult($('q').value.trim()), w = q.split(/\s+/), k = $('qliste'), puan = d => (String(d.kod) === q ? 0 : 4) + (d.kucuk.startsWith(q) ? 0 : 2) + (d.kod ? 1 : 0);
    k.hidden = !q; const l = q ? duraklar.filter(d => w.every(x => d.ara.includes(x))).sort((a, b) => puan(a) - puan(b)).slice(0, 12) : [];
    k.innerHTML = l.map(d => `<button data-k="${d.key}">${esc(d.ad)}<small>${esc(d.alt)}</small></button>`).join('') || '<p class="dip bosluk">Bu adla veya numarayla durak bulunamadı.</p>';
  }

  function araAc(v) { $('araKutu').hidden = !v; $('araAc').setAttribute('aria-expanded', v); if (v) $('q').focus(); }
  function kur(o, d) {
    D = d; const TUR = { M: 'Metro', T: 'Tramvay', I: 'İZBAN', V: 'Vapur' };
    for (const [kod, ad, lat, lon, il] of o.durak) duraklar.push({ key: 'b' + kod, kod, ad, lat, lon, tur: 'Otobüs', alt: `Otobüs durağı ${kod}, ${o.ilce[il]}` });
    D.stops.forEach((s, i) => duraklar.push({ mod: s[3], key: 'r' + s[3] + s[0].replace(/\W/g, '') + i, i, ad: s[0], lat: s[1], lon: s[2], tur: TUR[s[3]], alt: TUR[s[3]] + (s[3] === 'V' ? '' : ' durağı') }));
    for (const x of duraklar) x.kucuk = kucult(x.ad), x.ara = kucult(x.ad + ' ' + x.alt);
    const bul = (a, t) => duraklar.find(x => x.ad === a && x.tur === t)?.key; fav = (fav || []).filter(k => duraklar.some(x => x.key === k)); if (!fav.length) fav = ['b40025', bul('Fahrettin Altay', 'Metro'), 'b50007', bul('Karşıyaka İskelesi', 'Vapur')].filter(Boolean);
    $('q').onfocus = $('q').oninput = ara; $('q').onblur = () => setTimeout(() => $('qliste').hidden = true, 160); $('q').onkeydown = e => { if (e.key === 'Enter') { $('qliste').querySelector('button')?.click(); $('q').blur(); } if (e.key === 'Escape') $('q').blur(); };
    $('qliste').onpointerdown = e => e.preventDefault();
    $('qliste').onclick = $('favlar').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { $('q').blur(); durakSec(duraklar.find(x => x.key === k)); } };
    $('araAc').onclick = () => araAc($('araKutu').hidden);
    $('yildiz').onclick = () => { fav = fav.includes(sec.key) ? fav.filter(k => k !== sec.key) : [...fav, sec.key]; yaz('fav', fav); favCiz(); };
    $('hatlar').onclick = e => { const b = e.target.closest('button'); if (b) { suz = b.dataset.h || null; kartlar(simdi()); cerceve(); } };
    const yurCiz = () => { $('yurdk').textContent = yuru ? yuru + ' dk' : 'Duraktayım'; }; yurCiz();
    $('yurA').onclick = () => { yuru = Math.max(0, yuru - 1); yaz('yuru', yuru); yurCiz(); }; $('yurB').onclick = () => { yuru = Math.min(30, yuru + 1); yaz('yuru', yuru); yurCiz(); };
    const s = oku('durak', null); sec = duraklar.find(x => x.key === s) || duraklar.find(x => x.key === 'b40025') || duraklar[0];
  }
  function dokun(x, y) { // haritada durağa dokunma
    if (yakinlik() <= NOKTA) return; let en = null, m = 24;
    for (const d of duraklar) { const [a, b] = ekr(d.lat, d.lon), u = Math.hypot(a - x, b - y); if (u < m) { m = u; en = d; } }
    if (en && en !== sec) durakSec(en);
  }
  return { kur, ciz, cerceve, dokun, arac: id => arac.get(id), elle() { ilkCerceve = false; },
    git(k) { const d = duraklar.find(x => x.kod ? String(x.kod) === String(k) : x.mod + ':' + x.ad === k); if (d) sec = d; return !!d; }, suz(h) { suz = h; if (acik) kartlar(simdi()); }, // kullanıcı haritaya dokunduysa görünümü geri alma
    ac() { acik = true; son = 0; durakSec(sec); requestAnimationFrame(don); }, kapat() { acik = false; }, get acik() { return acik; }, ozet() { // kapalı menüde görünen tek satır
      const l = [...document.querySelectorAll('#araclar .arac')].filter(e => !e.hidden && !e.classList.contains('gitti') && e.querySelector('.kac').textContent.trim()).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
      return l ? l.querySelector('.r').textContent + ' ' + [...l.querySelector('.kac').children].map(x => x.textContent).filter(Boolean).join(' ').toLocaleLowerCase('tr') : ''; }, durum: () => ({ mod, sec: [sec.lat, sec.lon], t: simdi(), arac: [...arac.values()] }) };
}
