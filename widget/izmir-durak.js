// İzmir Durak: durağına gelen araçların geri sayımı, iPhone widget'ı (Scriptable uygulaması için).
// Widget'a dokun, açılan listeden durağı seç; widget kendisi değişir. Kodu ya da ayarı yeniden yapıştırmak gerekmez.
// Birden çok widget'ta ayrı duraklar için her birinin Parameter alanına farklı bir ad yaz (ev, iş gibi).
// Parameter'a hazır durak da yazılabilir: "40025", "40025; 304, 104; 5" (durak; hatlar; yürüyüş dk) ya da "M:Konak"
// (M metro, T tramvay, I İZBAN, V vapur). Widget'a dokunup başka durak seçilirse seçim öne geçer.
const SITE = 'https://cemilhansa.github.io/izmir-ulasim/';
const CANLI = 'https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/Araclar/DuragaYaklasanOtobusler?durakKodu=';
const HV = 4.64, PAY = 1.4; // m/sn: hattın ölçülen hızı yoksa kullanılan hız; "çık" önerisinde otobüs bu kadar hızlı gelebilir sayılır
const RENK = ['#c2185b', '#00695c', '#4527a0', '#b23c00', '#1b5e20', '#0d47a1', '#8d2f2f', '#6a1b9a'];
const RAY = { M1: ['M1', '#d7193f'], IZBAN: ['İZBAN', '#00798c'], VAPUR: ['Vapur', '#0b3c8c'], KONAK: ['T2', '#8e24aa'], KARSIYAKA: ['T1', '#2e7d32'], TURUNCU: ['Turuncu', '#b85c00'], CIGLI_IC: ['Çiğli iç', '#3949ab'], CIGLI_DIS: ['Çiğli dış', '#c62828'] };
const TUR = { M: 'Metro', T: 'Tramvay', I: 'İZBAN', V: 'Vapur' };
const zemin = Color.dynamic(new Color('#ffffff'), new Color('#0f1822')), yazi = Color.dynamic(new Color('#0c1b33'), new Color('#eef4fc')), soluk = Color.dynamic(new Color('#5a677a'), new Color('#9fb0c6')), vurgu = Color.dynamic(new Color('#c51260'), new Color('#ff6ba6'));

const fm = FileManager.local(), dosya = ad => fm.joinPath(fm.documentsDirectory(), 'izmir-durak-' + ad + '.json');
const oku = ad => { try { return JSON.parse(fm.readString(dosya(ad))); } catch { return null; } };
const kaydet = (ad, v) => { try { fm.writeString(dosya(ad), JSON.stringify(v)); } catch {} };
const indir = async (adres, sn) => { const r = new Request(adres); r.timeoutInterval = sn; const j = await r.loadJSON(); if (r.response.statusCode !== 200) throw new Error('yanıt ' + r.response.statusCode); return j; };
// durak ve tarife dosyaları haftada bir yenilenir
async function veri(ad) {
  const e = oku(ad); if (e && Date.now() - e.t < 7 * 864e5) return e.v;
  try { const v = await indir(SITE + 'veri/' + ad + '.json', 15); kaydet(ad, { t: Date.now(), v }); return v; } catch (h) { if (e) return e.v; throw h; }
}

const kucult = s => s.toLocaleLowerCase('tr').replace(/[ıİ]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const saat = t => { const d = new Date(t + 108e5); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }; // İzmir saati, telefon nerede olursa olsun
const ad_ = h => RAY[h]?.[0] || h, renk = h => new Color(RAY[h]?.[1] || RENK[[...String(h)].reduce((a, c) => a * 7 + c.charCodeAt(0), 0) % RENK.length]);

function ayarOku(p) {
  const [durak, hat = '', yuru = ''] = String(p || '').split(';').map(x => x.trim()); if (!/^(\d+|[MTIV]:.+)$/.test(durak)) return null;
  return { durak, hatlar: hat.split(',').map(x => x.trim().toLocaleUpperCase('tr')).filter(Boolean), yuru: Math.max(0, Math.min(60, parseInt(yuru, 10) || 0)) };
}

// Her widget'ın "yeri" Parameter yazısıdır (boşsa ''). Uygulamada seçilen durak o yere kaydedilir.
const yerler = () => oku('yerler') || {};
const yerAyar = yer => { const k = yerler()[yer] || (yer === '' && oku('secili')); return k ? { ...ayarOku(k.p), ad: k.ad, p: k.p } : ayarOku(yer); };
function yerKaydet(yer, d) {
  kaydet('yerler', { ...yerler(), [yer]: { ad: d.ad, p: d.p } });
  kaydet('gecmis', [{ ad: d.ad, p: d.p, alt: d.alt }, ...(oku('gecmis') || []).filter(x => ayarOku(x.p)?.durak !== ayarOku(d.p).durak)].slice(0, 10));
}
const calistir = yer => { const u = URLScheme.forRunningScript(); return u + (u.includes('?') ? '&' : '?') + 'yer=' + encodeURIComponent('.' + yer); }; // baştaki nokta: boş yer de taşınsın

/* gelenler: { hat, yon, t (varış, ms), cik (en geç çıkış, ms), alt } ; t yoksa araç ilk durakta bekliyor */
async function otobus(ayar) {
  let l, ne = Date.now(), eski = false; const ad = 'son-' + ayar.durak;
  try { const j = await indir(CANLI + encodeURIComponent(ayar.durak), 12); if (!Array.isArray(j.Data?.data)) throw new Error('beklenmeyen yanıt'); l = j.Data.data; kaydet(ad, { ne, l }); }
  catch (h) { const e = oku(ad); if (!e || Date.now() - e.ne > 30 * 6e4) throw h; l = e.l; ne = e.ne; eski = true; }
  const hz = await veri('hiz').catch(() => null);
  const gelen = l.map(x => {
    const gps = Math.max(Date.parse(x.gpsTime), ne - 12e4), n = Math.max(1, x.targetStationOrder - x.stationOrder), bekler = x.stationOrder === 0, m = x.distanceToTarget, v = hz?.hat[x.lineCode]?.[x.direction] || hz?.genel || HV;
    return { hat: String(x.lineCode), yon: x.ending, t: bekler ? null : gps + m / v * 1000, cik: bekler ? null : gps + m / (v * PAY) * 1000, alt: bekler ? 'ilk durakta bekliyor' : n + ' durak' };
  });
  return { gelen, ne, eski };
}
async function rayli(ayar) {
  const D = await veri('sefer'), [mod, ad] = [ayar.durak[0], ayar.durak.slice(2)], ne = Date.now(), d = new Date(ne + 108e5), gunBas = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - 108e5;
  let m = d.getUTCHours() * 60 + d.getUTCMinutes(), bas = gunBas; if (m < 180) { m += 1440; bas -= 864e5; }
  const t0 = new Date(bas + 108e5), g = t0.getUTCDay(), tatil = ['01-01'].includes(t0.toISOString().slice(5, 10)); // tatilde pazar tarifesi
  const gun = tatil || g === 0 ? 2 : g === 6 ? 1 : 0, gelen = [], say = {};
  if (!D.stops.some(s => s[3] === mod && kucult(s[0]) === kucult(ad))) throw new Error('durak yok');
  for (const [hat, ss, of, dep] of D.pat) { const i = ss.findIndex((s, k) => k < ss.length - 1 && D.stops[s][3] === mod && kucult(D.stops[s][0]) === kucult(ad)); if (i < 0) continue;
    for (const k of dep[gun]) { const v = k + of[i]; if (v >= m && v < m + 180) { const t = bas + v * 6e4; gelen.push({ hat, yon: D.stops[ss[ss.length - 1]][0], t, cik: t, alt: 'tarife' }); } } }
  gelen.sort((a, b) => a.t - b.t);
  return { gelen: gelen.filter(x => { const k = x.hat + x.yon; return (say[k] = (say[k] || 0) + 1) <= 3; }), ne, eski: false, tarife: true };
}
async function topla(ayar) {
  const ray = /^[MTIV]:/.test(ayar.durak); let ad = ayar.durak.slice(2);
  if (!ray) { const d = (await veri('otobus').catch(() => null))?.durak.find(x => String(x[0]) === ayar.durak); ad = d ? d[1] : 'Durak ' + ayar.durak; }
  let r; try { r = await (ray ? rayli : otobus)(ayar); } catch (h) { r = { gelen: [], hata: h.message === 'durak yok' ? 'Bu adla durak bulunamadı. Parametreyi kontrol et.' : 'Bağlantı kurulamadı', ne: Date.now() }; }
  const s = Date.now(), suz = r.gelen.filter(x => !ayar.hatlar.length || ayar.hatlar.includes(x.hat.toLocaleUpperCase('tr')) || ayar.hatlar.includes(ad_(x.hat).toLocaleUpperCase('tr')));
  const l = suz.filter(x => x.t === null || x.t > s - 2e4).sort((a, b) => (a.t ?? 9e15) - (b.t ?? 9e15)), y = ayar.yuru && l.find(x => x.t && x.cik - ayar.yuru * 6e4 > s - 3e4);
  return { ...r, ad, l, cik: y ? { hat: y.hat, t: Math.max(s, y.cik - ayar.yuru * 6e4) } : null };
}

/* çizim */
function metin(k, s, f, c = yazi) { const t = k.addText(s); t.font = f; t.textColor = c; t.lineLimit = 1; t.minimumScaleFactor = .6; return t; }
function rozet(k, h, b = 13) { const r = k.addStack(); r.backgroundColor = renk(h); r.cornerRadius = 6; r.setPadding(2, 6, 2, 6); metin(r, ad_(h), Font.boldSystemFont(b), Color.white()); return r; }
// kalan süre: telefon kendisi sayar; bir dakikadan az kaldıysa sayaç yukarı dönmesin diye yazı
function kalan(k, x, f, gen, sag = true) {
  if (!x.t) return metin(k, '–', f, soluk);
  if (x.t - Date.now() < 45e3) return metin(k, 'Geliyor', f, vurgu);
  const s = k.addStack(); if (gen) s.size = new Size(gen, 0); const t = s.addDate(new Date(x.t)); t.applyTimerStyle(); t.font = f; t.textColor = yazi; t.lineLimit = 1; t.minimumScaleFactor = .6; if (sag) t.rightAlignText(); else t.leftAlignText(); return t;
}
const dipYazi = r => (r.tarife ? 'Tarifeye göre' : r.eski ? 'Bağlantı yok, ' + saat(r.ne) + ' verisi' : saat(r.ne) + ' verisi');
const bosYazi = r => r.hata || (r.tarife ? 'Yaklaşan sefer yok' : 'Yaklaşan otobüs yok');

function ciz(r, aile, yer) {
  const w = new ListWidget(); w.url = calistir(yer);
  const ilk = r.l.find(x => x.t); w.refreshAfterDate = new Date(Date.now() + (r.hata ? 3 : 5) * 6e4);
  if (aile === 'accessoryInline') { w.addText(r.l.filter(x => x.t).slice(0, 2).map(x => ad_(x.hat) + ' ' + saat(x.t)).join(' · ') || bosYazi(r)); return w; }
  if (aile === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true; const a = w.addText(ilk ? ad_(ilk.hat) : '–'); a.font = Font.boldSystemFont(15); a.centerAlignText(); a.minimumScaleFactor = .6; a.lineLimit = 1;
    if (ilk) { const b = w.addText(saat(ilk.t)); b.font = Font.systemFont(13); b.centerAlignText(); b.minimumScaleFactor = .7; } return w;
  }
  if (aile === 'accessoryRectangular') {
    const b = w.addText(r.ad); b.font = Font.boldSystemFont(13); b.lineLimit = 1;
    if (!r.l.length) { const t = w.addText(bosYazi(r)); t.font = Font.systemFont(13); return w; }
    for (const x of r.l.slice(0, 2)) { const s = w.addStack(); s.centerAlignContent(); const a = s.addText(ad_(x.hat) + '  ' + (x.t ? saat(x.t) : 'bekliyor')); a.font = Font.semiboldSystemFont(14); a.lineLimit = 1; s.addSpacer(); if (x.t && x.t - Date.now() > 45e3) { const q = s.addStack(); q.size = new Size(58, 0); const t = q.addDate(new Date(x.t)); t.applyTimerStyle(); t.font = Font.systemFont(14); t.rightAlignText(); t.lineLimit = 1; } }
    return w;
  }
  w.backgroundColor = zemin; const kucuk = aile === 'small'; w.setPadding(12, 14, 10, 14);
  // tek satır bilgi: ne zaman çıkmalı, veri kaçtan. Küçük boyda altta, ötekilerde başlığın yanında
  const bilgi = k => { if (r.cik) { metin(k, `${ad_(r.cik.hat)}: ${saat(r.cik.t)} çık`, Font.boldSystemFont(kucuk ? 10 : 11), vurgu); k.addSpacer(6); } metin(k, kucuk && r.cik && !r.eski && !r.tarife ? 'veri ' + saat(r.ne) : dipYazi(r), Font.systemFont(kucuk ? 10 : 11), soluk); };
  const b = w.addStack(); b.centerAlignContent(); metin(b, r.ad, Font.boldSystemFont(kucuk ? 13 : 15)); if (!kucuk) { b.addSpacer(); bilgi(b); } w.addSpacer(kucuk ? 5 : 6);
  if (!r.l.length) { const t = metin(w, bosYazi(r), Font.mediumSystemFont(14), soluk); t.lineLimit = 3; w.addSpacer(); }
  else if (kucuk) {
    const x = r.l[0], u = w.addStack(); u.centerAlignContent(); rozet(u, x.hat, 15); u.addSpacer(); if (x.t) metin(u, saat(x.t), Font.semiboldSystemFont(14), soluk);
    w.addSpacer(2); kalan(w, x, Font.boldRoundedSystemFont(30), 0, false); w.addSpacer(4);
    for (const y of r.l.slice(1, 2)) { const s = w.addStack(); s.centerAlignContent(); rozet(s, y.hat, 11); s.addSpacer(); metin(s, y.t ? saat(y.t) : 'bekliyor', Font.semiboldSystemFont(13)); w.addSpacer(3); }
    w.addSpacer();
  } else {
    for (const x of r.l.slice(0, aile === 'medium' ? 3 : 8)) {
      const s = w.addStack(); s.centerAlignContent(); const q = s.addStack(); q.size = new Size(58, 24); rozet(q, x.hat); q.addSpacer(); s.addSpacer(6);
      const o = s.addStack(); o.layoutVertically(); metin(o, x.yon, Font.semiboldSystemFont(13)); metin(o, x.t ? saat(x.t) + (x.alt === 'tarife' ? '' : ', ' + x.alt) : x.alt, Font.systemFont(11), soluk);
      s.addSpacer(); kalan(s, x, Font.boldRoundedSystemFont(20), 78); w.addSpacer(aile === 'medium' ? 2 : 7);
    }
    w.addSpacer();
  }
  if (kucuk) { const d = w.addStack(); d.centerAlignContent(); bilgi(d); }
  return w;
}

/* uygulama içinde: durak değiştir */
async function liste(satirlar) {
  let sec = null; const t = new UITable(); t.showSeparators = true;
  for (const x of satirlar) {
    const r = new UITableRow(), c = r.addText(x.ad, x.alt || undefined); r.height = x.alt ? 58 : 48; r.isHeader = !!x.baslik;
    c.titleFont = x.baslik ? Font.boldSystemFont(x.alt ? 20 : 14) : Font.mediumSystemFont(17); c.titleColor = x.baslik && !x.alt ? soluk : x.dugme ? vurgu : yazi; c.subtitleFont = Font.systemFont(13); c.subtitleColor = soluk;
    if (!x.baslik) { r.dismissOnSelect = true; r.onSelect = () => { sec = x; }; } t.addRow(r);
  }
  await t.present(); return sec;
}
const uyar = async (b, m) => { const a = new Alert(); a.title = b; a.message = m; a.addAction('Tamam'); await a.presentAlert(); };
async function durakAra() {
  const a = new Alert(); a.title = 'Durak ara'; a.message = 'Durağın adını ya da tabeladaki numarasını yaz.'; a.addTextField('Konak ya da 40025'); a.addAction('Ara'); a.addCancelAction('Vazgeç');
  if (await a.presentAlert() < 0) return null; const q = kucult(a.textFieldValue(0).trim()); if (!q) return null;
  let O, D; try { [O, D] = await Promise.all([veri('otobus'), veri('sefer')]); } catch { await uyar('Duraklar yüklenemedi', 'İnternet bağlantını kontrol edip yeniden dene.'); return null; }
  const gor = new Set(), hepsi = [...D.stops.map(s => ({ p: s[3] + ':' + s[0], ad: s[0], alt: TUR[s[3]] })).filter(x => !gor.has(x.p) && gor.add(x.p)), ...O.durak.map(d => ({ p: String(d[0]), ad: d[1], alt: `Otobüs durağı ${d[0]}, ${O.ilce[d[4]]}` }))];
  const w = q.split(/\s+/), puan = x => (x.p === q ? 0 : 4) + (kucult(x.ad).startsWith(q) ? 0 : 1), l = hepsi.filter(x => w.every(y => kucult(x.ad + ' ' + x.alt).includes(y))).sort((x, y) => puan(x) - puan(y)).slice(0, 40);
  if (!l.length) { await uyar('Durak bulunamadı', 'Adı kısaltarak ya da durak numarasıyla dene.'); return durakAra(); }
  return liste(l);
}
async function hatAyari(d) {
  const o = ayarOku(d.p), b = new Alert(); b.title = d.ad; b.message = 'Hatları virgülle ayır. Hepsini görmek için boş bırak.'; b.addTextField('Hatlar: 304, 104', o.hatlar.join(', ')); b.addTextField('Durağa yürüyüş (dk)', o.yuru ? String(o.yuru) : ''); b.addAction('Kaydet'); b.addCancelAction('Vazgeç');
  if (await b.presentAlert() !== 0) return null; const h = b.textFieldValue(0).replace(/;/g, ',').trim(), y = parseInt(b.textFieldValue(1), 10) || 0;
  return { ...d, p: o.durak + (h || y ? '; ' + h : '') + (y ? '; ' + y : '') };
}
// kodun yeni sürümünü siteden indirip bu dosyanın yerine yazar
async function guncelle() {
  try {
    const r = new Request(SITE + 'widget/izmir-durak.js'); r.timeoutInterval = 20; const yeni = await r.loadString();
    if (r.response.statusCode !== 200 || !yeni.startsWith('// İzmir Durak:') || !yeni.trimEnd().endsWith('// SON')) throw new Error('eksik dosya');
    const yol = module.filename, f = /Mobile Documents/.test(yol) ? FileManager.iCloud() : fm, eski = f.readString(yol), ust = eski.match(/^\/\/ Variables used by Scriptable[^\n]*\n\/\/[^\n]*\n\/\/[^\n]*\n/)?.[0] || '';
    if (eski.slice(ust.length).trim() === yeni.trim()) return uyar('Güncel', 'Kodun son sürümünü kullanıyorsun.');
    f.writeString(yol, ust + yeni); await uyar('Güncellendi', 'Yeni kod bir sonraki açılışta çalışır. Seçtiğin duraklar duruyor.');
  } catch { await uyar('Güncellenemedi', 'Bağlantını kontrol edip yeniden dene. Eski kod çalışmaya devam ediyor.'); }
}
// durak değiştiyse true döner
async function ekran(yer) {
  while (true) {
    const e = yerAyar(yer); if (e && !e.ad) { const k = (await veri('otobus').catch(() => null))?.durak.find(x => String(x[0]) === e.durak); e.ad = e.durak[1] === ':' ? e.durak.slice(2) : k ? k[1] : 'Durak ' + e.durak; e.p = yer; }
    const son = (oku('gecmis') || []).filter(x => ayarOku(x.p)?.durak !== e?.durak);
    const s = await liste([e ? { baslik: 1, ad: e.ad, alt: 'Widget şu an bu durağı gösteriyor' } : { baslik: 1, ad: 'Durağını seç', alt: 'Widget seçtiğin durağı gösterecek' },
      { ad: 'Başka durak ara', dugme: 'ara' }, ...(e ? [{ ad: 'Canlı ekranı aç', dugme: 'canli' }] : []),
      ...(son.length ? [{ baslik: 1, ad: 'Son duraklar' }, ...son] : []),
      { baslik: 1, ad: 'Ayarlar' }, ...(e ? [{ ad: 'Hat seç, yürüyüş süresi yaz', dugme: 'hat' }] : []), { ad: 'Kodu güncelle', dugme: 'guncelle' }]);
    if (!s) return false;
    if (s.dugme === 'canli') { Safari.open(SITE + '?durak=' + encodeURIComponent(e.durak)); return false; }
    if (s.dugme === 'guncelle') { await guncelle(); return false; }
    const yeni = s.dugme === 'ara' ? await durakAra() : s.dugme === 'hat' ? await hatAyari(e) : s;
    if (yeni) { if (e) yerKaydet(yer, e); yerKaydet(yer, yeni); return true; } // önceki durak da "Son duraklar"da kalsın
  }
}

if (config.runsInWidget || config.runsInAccessoryWidget) {
  const yer = String(args.widgetParameter || '').trim(), ayar = yerAyar(yer); let w;
  if (ayar) w = ciz(await topla(ayar), config.widgetFamily, yer);
  else { w = new ListWidget(); w.url = calistir(yer); w.addText('Durağını seçmek için dokun'); }
  Script.setWidget(w); Script.complete();
} else {
  const q = args.queryParameters?.yer, yer = q ? q.slice(1) : '', degisti = await ekran(yer);
  if (degisti) Script.setWidget(ciz(await topla(yerAyar(yer)), 'medium', yer));
  Script.complete();
  if (degisti && typeof App !== 'undefined' && App.close) App.close(); // ana ekrana dön
}
// SON
