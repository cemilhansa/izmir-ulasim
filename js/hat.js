// "Hatlar" ekranı: bir hattın yoldaki bütün otobüsleri, canlı.
// Belediyenin hat servisinde iki tuhaflık var (26 Aralık 2026'da 40 hatta ölçüldü):
//  1. Yon alanı güzergâh verisinin tersi: Yon 0 = dönüş, Yon 1 = gidiş.
//  2. Aynı otobüs eski konumlarıyla birkaç kez gelebiliyor. Güzergâh üzerindeki son kayıt, hareketlerin %98'inde doğru olanıydı.
function HatEkrani({ $, esc, ekr, boya, sigdir, kucult, oku, yaz, guzergahAl, izdusum, nokta, oto3, uc: uB, vur, tkp, seferAl }) {
  const URL_ = 'https://openapi.izmir.bel.tr/api/iztek/hatotobuskonumlari/', RENK = ['#0d47a1', '#c2185b'];
  const az = matchMedia('(prefers-reduced-motion:reduce)');
  let O, sec = null, acik = false, arac = new Map(), yon = null, g = {}, sonCek = 0, sonIyi = 0, bekle = false, hata = false, son = 0, no = 0, arka = null;
  const say = s => +String(s).replace(',', '.');
  function isle(l) {
    const gr = new Map();
    for (const x of l) { const y = 1 - x.Yon, la = say(x.KoorX), lo = say(x.KoorY), r = g[y]; if (!r || !(la > 37 && la < 40)) continue; const [s, u] = izdusum(r, la, lo); if (u < 150) gr.set(x.OtobusId, { y, s, la, lo }); }
    for (const [id, n] of gr) {
      const b = arac.get(id);
      const t = performance.now(); if (b && b.y === n.y && Math.abs(n.s - b.h) < 4000) { if (n.s !== b.h) { b.h = n.s; b.t = t; b.la = n.la; b.lo = n.lo; } } else arac.set(id, { id, y: n.y, s: n.s, h: n.s, t, la: n.la, lo: n.lo });
    }
    for (const id of arac.keys()) if (!gr.has(id)) arac.delete(id);
  }
  async function cek() {
    if (bekle) return; bekle = true; const h = sec, benim = no; sonCek = Date.now();
    try {
      const c = new AbortController(), z = setTimeout(() => c.abort(), 9000), r = await fetch(URL_ + encodeURIComponent(h[0]), { signal: c.signal, cache: 'no-store' });
      if (!r.ok) throw 0; const j = await r.json(); clearTimeout(z);
      if (benim === no) { if (j.HataVarMi || !Array.isArray(j.HatOtobusKonumlari)) throw 0; isle(j.HatOtobusKonumlari); hata = false; sonIyi = Date.now(); }
    } catch { if (benim === no) hata = true; }
    bekle = false; if (benim !== no) { if ((acik || arka) && sec) cek(); } else if (acik || arka) liste();
  }
  const yakin = b => { const [la, lo] = nokta(g[b.y], b.h); let m = 1e9, r = null; for (const d of O.durak) { const u = Math.abs(d[2] - la) * 111200 + Math.abs(d[3] - lo) * 87200; if (u < m) { m = u; r = d; } } return r; };
  const gor = () => [...arac.values()].filter(b => yon === null || b.y === yon).sort((a, b) => a.y - b.y || (b.h / g[b.y].s.at(-1)) - (a.h / g[a.y].s.at(-1)));
  const uc = y => y ? sec[1] : sec[2];
  function liste() {
    boya();
    const eski = sonIyi && Date.now() - sonIyi > 60000, l = gor();
    $('hatDurum').textContent = hata && (!sonIyi || eski) ? (sonIyi ? 'Bağlantı koptu, son bilinen konumlar.' : 'Canlı veriye ulaşılamıyor. Yeniden deneniyor.') : !sonIyi ? 'Otobüsler aranıyor…' : `Canlı. ${l.length ? l.length + ' otobüs yolda.' : 'Şu an yolda otobüs görünmüyor.'}`;
    $('hatDurum').dataset.m = sonIyi && !eski ? 'canli' : 'yok';
    $('hatYon').innerHTML = [null, 0, 1].filter(y => y === null || g[y]).map(y => `<button data-y="${y ?? ''}" aria-pressed="${yon === y}">${y === null ? 'İki yön' : esc(uc(y)) + ' yönü'}</button>`).join('');
    $('hatOto').innerHTML = l.map(b => { const d = yakin(b), r = g[b.y].s.at(-1); return `<button class="hoto" data-id="${b.id}" style="--c:${RENK[b.y]}"><b>${esc(d[1])}</b><span>${esc(uc(b.y))} yönüne, yolun %${Math.round(b.h / r * 100)} kadarını geçti</span></button>`; }).join('');
  }
  async function hatSec(n) {
    const h = O.hat.find(x => x[0] === n); if (!h) return;
    sec = h; no++; const benim = no; arac.clear(); yon = null; g = {}; sonIyi = 0; hata = false; yaz('hat', n);
    $('hq').value = ''; $('hliste').hidden = true; $('hatNo').textContent = h[0]; $('hatAd').textContent = `${h[1]} - ${h[2]}`; $('hatSecili').hidden = false; $('hatBos').hidden = true; liste();
    const r = await Promise.all([0, 1].map(y => guzergahAl(n, y))); if (benim !== no) return;
    r.forEach((x, y) => { if (x) g[y] = x; }); if (!acik && !arka) return; if (!arka) cerceve(); liste(); cek();
  }
  function ara() {
    const q = kucult($('hq').value.trim()), w = q.split(/\s+/), l = O.hat.filter(h => w.every(x => h.ara.includes(x))).sort((a, b) => (kucult(b[0]) === q) - (kucult(a[0]) === q) || kucult(b[0]).startsWith(q) - kucult(a[0]).startsWith(q)).slice(0, 8);
    $('hliste').hidden = !q; $('hliste').innerHTML = l.map(h => `<button data-h="${esc(h[0])}">${esc(h[0])}<small>${esc(h[1])} - ${esc(h[2])}</small></button>`).join('') || '<p class="dip bosluk">Bu numarada veya adda hat bulunamadı.</p>';
  }
  function cerceve() { const n = []; for (const y in g) if (yon === null || +y === yon) n.push(...g[y].p); sigdir(n.length ? n : [[38.37, 26.99], [38.51, 27.23]]); }
  let donuyor = false; const calis = () => { son = 0; if (!donuyor) { donuyor = true; requestAnimationFrame(don); } };
  function don(z) {
    if (!acik && !arka) { donuyor = false; return; } requestAnimationFrame(don); if (document.hidden) return;
    const dt = Math.min(.1, (z - son) / 1000 || 0); son = z;
    if (sec && (g[0] || g[1]) && Date.now() - sonCek > 15000) cek();
    let oynadi = false; for (const b of arac.values()) { const L = g[b.y].s.at(-1), dur = b.h < 40 || b.h > L - 60, h = Math.min(L, b.h + (dur ? 0 : 3.6 * Math.min(180, 30 + (z - b.t) / 1000))); // Belediyenin konumu ~80 saniyede bir yenileniyor ve geldiğinde ~30 saniye eski oluyor
      const y = az.matches ? h : Math.min(L, Motor.ilerle(b.s, h, dur || z - b.t > 150000 ? 0 : 3.6, dt)); if (Math.abs(y - b.s) > .001) { b.s = y; oynadi = true; } }
    if (oynadi) boya();
  }
  function ciz(cx, yazilar) {
    const l = sec ? gor() : [], P = l.map(b => oto3(null, nokta(g[b.y], b.s)));
    yazilar(P.map(([x, y]) => [x - 24, y - 16, 48, 32])); cx.lineJoin = cx.lineCap = 'round';
    for (const y of [1, 0]) if (g[y] && (yon === null || yon === y)) for (const [c, w] of [['#fff', 7], [RENK[y], 4]]) { cx.beginPath(); g[y].p.forEach((p, i) => i ? cx.lineTo(...ekr(...p)) : cx.moveTo(...ekr(...p))); cx.strokeStyle = c; cx.lineWidth = w; cx.stroke(); }
    cx.font = '700 14px Onest,system-ui,sans-serif'; cx.textAlign = 'center';
    if (uB.fi) [...l].sort((a, b) => ekr(...nokta(g[a.y], a.s))[1] - ekr(...nokta(g[b.y], b.s))[1]).forEach(b => oto3(cx, nokta(g[b.y], b.s), nokta(g[b.y], b.s + 15), RENK[b.y]));
    l.forEach((b, i) => { const [x, y] = P[i], w = Math.max(34, cx.measureText(sec[0]).width + 16), a = nokta(g[b.y], b.s), c = nokta(g[b.y], b.s + 60), [ax, ay] = ekr(...a), [bx, by] = ekr(...c), t = Math.atan2(by - ay, bx - ax);
      cx.save(); cx.translate(x, y); if (!uB.fi && (bx !== ax || by !== ay)) { cx.rotate(t); cx.beginPath(); cx.moveTo(w / 2 + 11, 0); cx.lineTo(8, -13); cx.lineTo(8, 13); cx.closePath(); cx.fillStyle = RENK[b.y]; cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.stroke(); cx.fill(); } cx.restore();
      cx.beginPath(); cx.roundRect(x - w / 2, y - 14, w, 28, 9); cx.fillStyle = RENK[b.y]; cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.stroke(); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(sec[0], x, y + 5); vur(x, y, () => hedefi(b)); });
    cx.textAlign = 'start';
  }
  const hedefi = b => ({ hat: sec[0], yon: b.y, oid: b.id, g: g[b.y], s: b.s });
  function kur(o) {
    O = o; for (const h of O.hat) h.ara = kucult(h[0] + ' ' + h[1] + ' ' + h[2]);
    $('hq').oninput = $('hq').onfocus = ara; $('hq').onblur = () => setTimeout(() => $('hliste').hidden = true, 160);
    $('hq').onkeydown = e => { if (e.key === 'Enter') { $('hliste').querySelector('button')?.click(); $('hq').blur(); } if (e.key === 'Escape') $('hq').blur(); };
    $('hliste').onpointerdown = e => e.preventDefault(); $('hliste').onclick = e => { const h = e.target.closest('button')?.dataset.h; if (h) { $('hq').blur(); hatSec(h); } };
    $('hatYon').onclick = e => { const b = e.target.closest('button'); if (b) { yon = b.dataset.y === '' ? null : +b.dataset.y; liste(); cerceve(); } };
    $('hatOto').onclick = e => { const b = arac.get(+e.target.closest('button')?.dataset.id); if (b) tkp(hedefi(b)); };
  }
  return { kur, ciz, cerceve, odak() { const b = sec && gor()[0]; if (!b) return; const [la, lo] = nokta(g[b.y], b.s); sigdir([[la - .003, lo - .004], [la + .003, lo + .004]]); }, sec: hatSec, get acik() { return acik; }, kapat() { acik = false; },
    seferAl, araclar: h => sec?.[0] === h && sonIyi ? [...arac.values()] : null, yol: y => g[y], uc(h, y) { const x = O.hat.find(x => x[0] === h); return x ? y ? x[1] : x[2] : ''; },
    izle(h) { arka = h; if (h) { if (sec?.[0] !== h || !(g[0] || g[1])) hatSec(h); calis(); } },
    ac() { acik = true; calis(); if (sec && (g[0] || g[1])) { cerceve(); cek(); } else { const h = sec?.[0] || oku('hat', null); cerceve(); if (h) hatSec(h); } },
    ozet: () => sec ? `${sec[0]}: ${sonIyi ? gor().length + ' otobüs yolda' : 'canlı veri bekleniyor'}` : 'Hatlar',
    durum: () => ({ sec, g, arac: [...arac.values()], sonIyi, hata }) };
}
