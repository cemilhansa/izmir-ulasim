// Rota ve ücret motoru. Tarayıcıda da Node'da da çalışır.
const Motor = (() => {
  const R = 1.25, HIZ = 75; // yürüyüş: kuş uçuşu x 1,25, dakikada 75 m
  const RAY_ADIM = 550, OTO_ADIM = 350; // aktarmada en çok yürüyüş (kuş uçuşu, m)
  // Tarife günü: [0 hafta içi | 1 cumartesi | 2 pazar ve tatil, dakika]. 03.00'ten öncesi önceki güne sayılır. t: saniye.
  const TATIL = ['01-01']; // pazar tarifesi uygulandığı duyurulan resmî tatiller (ay-gün)
  const tarifeGunu = t => { const d = new Date((t + 10800) * 1000); let m = d.getUTCHours() * 60 + d.getUTCMinutes() + (d.getUTCSeconds() + d.getUTCMilliseconds() / 1000) / 60; if (m < 180) { m += 1440; d.setUTCDate(d.getUTCDate() - 1); } const g = d.getUTCDay(); return [TATIL.includes(d.toISOString().slice(5, 10)) || g === 0 ? 2 : g === 6 ? 1 : 0, m]; };
  const mesafe = (a, b, c, d) => Math.hypot((a - c) * 111200, (b - d) * 87200);
  const yuru = m => Math.max(1, Math.ceil(m * R / HIZ));
  const HATLAR = {
    M1: { ad: 'M1', uzun: 'Metro', renk: '#d7193f', tur: 'metro' },
    IZBAN: { ad: 'İZBAN', uzun: 'Banliyö', renk: '#00798c', tur: 'izban' },
    KONAK: { ad: 'T2', uzun: 'Konak Tramvayı', renk: '#8e24aa', tur: 'tram' },
    KARSIYAKA: { ad: 'T1', uzun: 'Karşıyaka Tramvayı', renk: '#2e7d32', tur: 'tram' },
    TURUNCU: { ad: 'Turuncu', uzun: 'Ring tramvayı', renk: '#b85c00', tur: 'tram' },
    CIGLI_IC: { ad: 'Çiğli iç', uzun: 'Çiğli Tramvayı iç hat', renk: '#3949ab', tur: 'tram' },
    CIGLI_DIS: { ad: 'Çiğli dış', uzun: 'Çiğli Tramvayı dış hat', renk: '#c62828', tur: 'tram' },
    VAPUR: { ad: 'Vapur', uzun: 'İZDENİZ', renk: '#0b3c8c', tur: 'vapur' }
  };
  // 1 Nisan 2026 tarifesi (izmirimkart.com.tr). Sıra: tam, genç, öğretmen, 60 yaş, kredi kartı
  const KART = { tam: { ad: 'Tam' }, genc: { ad: 'Genç' }, ogretmen: { ad: 'Öğretmen' }, yas60: { ad: '60 yaş' }, kredi: { ad: 'Kredi kartı' } }, SIRA = Object.keys(KART);
  const A = [35, 17.5, 23.5, 29, 39], CIFT = [77, 38.5, 52, 64, 86];
  const TARIFE = { // aktarma: 90 dakika hakkı, yari: Halk Taşıt saatlerinde yarım ücret, km: [başlangıç km, km başına]
    A: { ucret: A, aktarma: true, yari: true }, K: { ucret: A, aktarma: true, yari: true }, E: { ucret: [35, 5, 23.5, 29, 39], aktarma: true, yari: true },
    B: { ucret: A, yari: true }, D: { ucret: [77.5, 39, 52, 64, 86.5], yari: true }, F: { ucret: CIFT }, G: { ucret: CIFT },
    I: { ucret: [40, 16.5, 29.5, 33.5], aktarma: true, km: [[20, [1.5, .65, .65, .75]]] },
    C: { ucret: [33, 16.5, 22, 27.5], yari: true, km: [[10, [1.1, .7, .55, .7]]] },
    J: { ucret: [33, 16.5, 22, 27.5], yari: true, km: [[10, [1.1, .7, .6, .7]], [50, [1.8, .9, 1.1, 1.5]]] }
  };
  const RENK = ['#c2185b', '#00695c', '#4527a0', '#b23c00', '#1b5e20', '#0d47a1', '#8d2f2f', '#6a1b9a'];
  let D, DU = [], PAT = [], yaya = [], durakDesen = [], izgara = new Map(), oto = new Map(), RS = 0, UC;
  const hat = h => HATLAR[h] || oto.get(h);
  const G = .005, gk = (a, b) => a * 100000 + b;
  function durakEkle(s) { const i = DU.push(s) - 1, k = gk(Math.floor(s[1] / G), Math.floor(s[2] / G)); izgara.has(k) ? izgara.get(k).push(i) : izgara.set(k, [i]); durakDesen.push([]); return i; }
  function desenEkle(p) { const i = PAT.push(p) - 1; p.ss.forEach((s, k) => { if (k < p.ss.length - 1) durakDesen[s].push(i, k); }); }
  function cevre(la, lo, r) {
    const l = [], a = Math.ceil(r / 111200 / G), b = Math.ceil(r / 87200 / G), y = Math.floor(la / G), x = Math.floor(lo / G);
    for (let i = y - a; i <= y + a; i++) for (let j = x - b; j <= x + b; j++) for (const s of izgara.get(gk(i, j)) || []) { const m = mesafe(la, lo, DU[s][1], DU[s][2]); if (m < r) l.push([s, m]); }
    return l;
  }
  // aktarma yürüyüşleri ilk gerektiğinde hesaplanır; 1 dk pay içerir
  const yayaAl = i => yaya[i] ||= cevre(DU[i][1], DU[i][2], i < RS ? RAY_ADIM : OTO_ADIM).filter(([j, m]) => j !== i && (i < RS && j < RS || m < OTO_ADIM)).map(([j, m]) => [j, yuru(m) + 1, m]);
  function yukle(d) {
    D = d; DU = []; PAT = []; yaya = []; durakDesen = []; izgara = new Map(); oto = new Map(); RS = d.stops.length;
    d.stops.forEach(durakEkle); const km = d.stops.filter(s => s[3] === 'I').map(s => s[4]); UC = [Math.min(...km), Math.max(...km)];
    d.pat.forEach(p => desenEkle({ hat: p[0], tur: HATLAR[p[0]].tur, ss: p[1], of: p[2], dep: p[3] }));
  }
  // duraklar: [kod, ad, lat, lon, ilçe]; desen: [hat, yön, km, durak farkları, binde konum farkları, [gün: kalkış farkı, süre, ...]]
  function otobusEkle(duraklar, hatlar, desenler) {
    if (oto.size) return;
    for (const d of duraklar) durakEkle([d[1], d[2], d[3], 'B', d[0]]);
    hatlar.forEach(h => oto.set(h[0], { ad: h[0], uzun: h[1] + ' - ' + h[2], renk: RENK[[...h[0]].reduce((a, c) => a * 7 + c.charCodeAt(0), 0) % RENK.length], tur: h[3] === 'C' || h[3] === 'J' ? 'otokm' : 'oto', tarife: h[3], uc: [h[2], h[1]] }));
    for (const [h, yon, km, ds, fs, gun] of desenler) {
      let a = 0, b = 0; const ss = ds.map(x => RS + (a += x)), of = fs.map(x => (b += x) / 1000), dep = [], dur = [];
      gun.forEach((l, g) => { dep[g] = []; dur[g] = []; let t = 0; for (let i = 0; i < l.length; i += 2) { dep[g].push(t += l[i]); dur[g].push(l[i + 1]); } });
      desenEkle({ hat: h, yon, km, tur: oto.get(h).tur, ss, of, dep, dur, enUzun: dur.map(l => Math.max(0, ...l)) });
    }
  }
  const an = (p, g, t, i) => p.dur ? p.dep[g][t] + Math.round(p.dur[g][t] * p.of[i]) : p.dep[g][t] + p.of[i];
  const alt = (l, t) => { let a = 0, b = l.length; while (a < b) { const m = a + b >> 1; l[m] < t ? a = m + 1 : b = m; } return a; };
  // i durağından t anında veya sonra kalkan ilk sefer; otobüste süreler seferden sefere değişir
  function sefer(p, g, i, t) {
    const l = p.dep[g]; if (!p.dur) { const k = alt(l, t - p.of[i]); return k < l.length ? k : -1; }
    let en = -1, z = Infinity; for (let k = alt(l, t - p.enUzun[g] * p.of[i] - 1); k < l.length && l[k] < z; k++) { const v = an(p, g, k, i); if (v >= t && v < z) { z = v; en = k; } } return en;
  }
  // j durağına en geç t anında varan son sefer
  function sonSefer(p, g, i, j, t) { const l = p.dep[g]; let en = -1, z = -1; for (let k = alt(l, t + 1) - 1; k >= 0 && l[k] > z - (p.dur ? 0 : 1); k--) if (an(p, g, k, j) <= t) { const v = an(p, g, k, i); if (v > z) { z = v; en = k; } if (!p.dur) break; } return en; }
  const yakin = (yer, r, ro) => {
    const l = cevre(yer.lat, yer.lon, Math.max(r, ro)).sort((a, b) => a[1] - b[1]), s = [...l.filter(x => x[0] < RS && x[1] < r).slice(0, 14), ...l.filter(x => x[0] >= RS && x[1] < ro).slice(0, 60)];
    if (!s.length) { const u = cevre(yer.lat, yer.lon, 3000).sort((a, b) => a[1] - b[1]).slice(0, 4); s.push(...u); }
    return s.map(([i, m]) => [i, m < 40 ? 0 : yuru(m), m]);
  };
  const pay = (p, once) => p.dur || once.dur ? 2 : 1; // aktarma payı, dk

  // RAPTOR: her turda bir biniş daha
  function raptor(o, h, t0, gun, yasak) {
    const n = DU.length, son = new Map(h.map(x => [x[0], x])), sonuc = [];
    let once = new Float64Array(n).fill(Infinity), en = new Float64Array(n).fill(Infinity), enH = new Float64Array(n).fill(Infinity), enV = Infinity, isaret = [];
    const iz = [new Map()];
    for (const [s, w, m] of o) { once[s] = en[s] = t0 + w; iz[0].set(s, { tip: 'ilk', w, m }); isaret.push(s); }
    for (let k = 1; k <= 4 && isaret.length; k++) {
      const simdi = once.slice(), I = new Map(), Q = new Map();
      for (const s of isaret) { const l = durakDesen[s]; for (let a = 0; a < l.length; a += 2) { const p = l[a], i = l[a + 1]; if (yasak.has(PAT[p].tur)) continue; const q = Q.get(p); if (q === undefined || q > i) Q.set(p, i); } }
      const yeni = new Set(), inen = new Map(); // inen: araçla varışlar; yürüyerek daha erken varılabilen durakta da tutulur
      for (const [pi, i0] of Q) {
        const p = PAT[pi], ss = p.ss; let t = -1, bin = -1;
        for (let i = i0; i < ss.length; i++) {
          const s = ss[i], v = t < 0 ? Infinity : an(p, gun, t, i);
          if (v < enH[s] && v < enV) { const x = { tip: 'hat', p: pi, bin, in: i, t }; enH[s] = v; inen.set(s, [v, x]); if (v < en[s]) { simdi[s] = en[s] = v; I.set(s, x); yeni.add(s); } }
          if (once[s] < v) {
            let y = sefer(p, gun, i, once[s]);
            if (y >= 0 && (t < 0 || an(p, gun, y, i) < v)) {
              let q = k - 1; while (q > 0 && !iz[q].has(s)) q--; // durağa hangi araçla gelindi: aktarma payı ona göre
              const x = iz[q].get(s), ek = x.tip === 'hat' ? pay(p, PAT[x.p]) : x.tip === 'yuru' && (p.dur || PAT[x.hat.p].dur) ? 1 : 0;
              if (ek) y = sefer(p, gun, i, once[s] + ek);
              if (y >= 0 && (t < 0 || an(p, gun, y, i) < v)) { t = y; bin = i; }
            }
          }
        }
      }
      for (const [s, [z, x]] of inen) for (const [j, w, m] of yayaAl(s)) if (z + w < en[j] && z + w < enV) { simdi[j] = en[j] = z + w; I.set(j, { tip: 'yuru', s, w, m, hat: x }); yeni.add(j); }
      iz.push(I); let v = null;
      for (const [s, w] of h) { const q = inen.get(s); if (q && q[0] + w < enV) { enV = q[0] + w; v = s; } }
      if (v !== null) sonuc.push(geri(iz, k, v, son.get(v), gun, inen.get(v)[1]));
      once = simdi; isaret = [...yeni];
    }
    return sonuc;
  }
  function geri(iz, k, s, sonY, gun, inis) {
    const b = [];
    if (sonY[2] >= 40) b.unshift({ yuru: sonY[1], m: sonY[2] * R, s1: s });
    while (true) {
      if (!inis) while (!iz[k].has(s)) k--; // durağa daha az binişle ulaşılmış olabilir
      let x = inis || iz[k].get(s); inis = null;
      if (x.tip === 'ilk') { if (x.m >= 40) b.unshift({ yuru: x.w, m: x.m * R, s2: s }); break; }
      if (x.tip === 'yuru') { b.unshift({ yuru: x.w, m: x.m * R, s1: x.s, s2: s }); s = x.s; x = x.hat; }
      const p = PAT[x.p]; b.unshift({ hat: p.hat, p: x.p, i: x.bin, j: x.in, t: x.t, duraklar: p.ss.slice(x.bin, x.in + 1), yon: p.ss[p.ss.length - 1] });
      s = p.ss[x.bin]; k--;
    }
    // sondan başa: aynı varışı bozmadan her aracın en geç seferi, boşuna bekleme olmasın
    let sinir = Infinity, ileri = null;
    for (let i = b.length - 1; i >= 0; i--) {
      const l = b[i]; if (!l.hat) { if (sinir < Infinity) sinir -= l.yuru; continue; }
      const p = PAT[l.p];
      if (ileri) { const bitisik = b[i + 1] === ileri, y = sonSefer(p, gun, l.i, l.j, sinir - (bitisik ? pay(p, PAT[ileri.p]) : p.dur || PAT[ileri.p].dur ? 1 : 0)); if (y >= 0 && an(p, gun, y, l.i) >= an(p, gun, l.t, l.i)) l.t = y; }
      l.kalk = an(p, gun, l.t, l.i); l.var = an(p, gun, l.t, l.j); sinir = l.kalk; ileri = l;
    }
    const ilk = b.findIndex(y => y.hat), bas = b.slice(0, ilk).reduce((a, y) => a + y.yuru, 0), sonH = b.findLastIndex(y => y.hat), sonra = b.slice(sonH + 1).reduce((a, y) => a + y.yuru, 0);
    return { bacak: b, cik: b[ilk].kalk - bas, var: b[sonH].var + sonra, binis: b.filter(y => y.hat).length };
  }

  const kurus = x => Math.round(x * 100) / 100, yarim = x => Math.ceil(Math.round(x * 1000) / 20) / 100;
  // bir binişin tam ücreti; km yalnız "gittiğin kadar öde" hatlarında işe yarar
  function binisUcret(T, c, km, yari) {
    const y = yari && T.yari ? yarim : x => x; let u = y(T.ucret[c]);
    (T.km || []).forEach(([bas, f], i) => { const son = T.km[i + 1]?.[0] ?? Infinity; u += y(f[c]) * Math.max(0, Math.min(km, son) - bas); });
    return u;
  }
  function ucret(r, kartId) {
    const c = SIRA.indexOf(kartId), satir = []; let net = 0, enAz = 0, hak = -1e9, odenen = 0, tahmini = false, onceki = null;
    for (const b of r.bacak) {
      if (!b.hat) continue;
      const H = hat(b.hat), T = TARIFE[H.tur === 'izban' ? 'I' : H.tarife || 'A'], sa = b.kalk % 1440, yari = (sa >= 300 && sa < 420) || (sa >= 1140 && sa < 1200), p = PAT[b.p];
      const aktarma = !!T.aktarma && kartId !== 'kredi' && b.kalk - hak <= 90, ind = aktarma ? odenen : 0, son = b.duraklar[b.duraklar.length - 1];
      let km = 0, uzak = 0, a = 0;
      if (T.km) {
        if (H.tur === 'izban') { a = DU[b.duraklar[0]][4]; km = Math.abs(DU[son][4] - a); uzak = Math.max(a - UC[0], UC[1] - a); }
        else { km = (p.of[b.j] - p.of[b.i]) * p.km; uzak = (1 - p.of[b.i]) * p.km; }
        tahmini = true;
      }
      const f = m => kurus(Math.max(0, binisUcret(T, c, m, yari) - ind));
      if (H.tur === 'izban' && onceki?.izban && onceki.son === b.duraklar[0]) { // aynı istasyonda tren değişimi: tek yolculuk
        const s = satir[satir.length - 1]; s.km = Math.abs(DU[son][4] - s.a); const yn = kurus(Math.max(0, binisUcret(T, c, s.km, false) - s.ind)); net = kurus(net - s.net + yn); s.net = yn; s.iade = kurus(s.cek - yn);
      } else {
        const y = f(km), cek = T.km ? Math.max(y, f(uzak)) : y;
        satir.push({ hat: b.hat, net: y, cek, iade: kurus(cek - y), km, a, ind, aktarma, yari: yari && !!T.yari && y > 0, mesafeli: !!T.km, hakYok: !T.aktarma });
        enAz = Math.max(enAz, kurus(net + cek)); net = kurus(net + y);
        if (T.aktarma) { if (!aktarma) { hak = b.kalk; odenen = y; } else odenen = kurus(odenen + y); }
      }
      onceki = { izban: H.tur === 'izban', son };
    }
    return { net, enAz, satir, tahmini };
  }

  function ara(A, B, t, gun, kartId) {
    if (t < 180) t += 1440;
    const hepsi = new Map(), baz = kartId === 'kredi' ? ['izban', 'otokm'] : [], O = ['oto', 'otokm'];
    // farklı araç ve yürüyüş sınırlarıyla ara ki seçenekler gerçekten farklı olsun: [raylı m, otobüs m, dışarıda bırakılan]
    const L = [[1300, 0, ...O], [1300, 0, 'izban', ...O], [1300, 0, 'vapur', ...O], [1300, 0, 'metro', ...O], [1300, 0, 'izban', 'vapur', ...O], [1300, 0, 'tram', ...O], [450, 0, ...O], [450, 0, 'izban', ...O], [450, 0, 'izban', 'vapur', ...O]];
    if (oto.size) L.push([1100, 650], [1100, 650, 'izban', 'otokm'], [450, 300], [1100, 650, 'metro', 'izban', 'vapur', 'tram'], [450, 300, 'izban', 'otokm']);
    const gor = new Set();
    for (const [r, ro, ...y] of L) {
      const yasak = new Set([...baz, ...y]), o = yakin(A, r, ro), h = yakin(B, r, ro);
      const bulunan = raptor(o, h, t, gun, yasak);
      for (let r of bulunan) {
        // aynı saatte varan daha geç çıkış varsa onu kullan
        for (let i = 0; i < (ro ? +(r === bulunan[bulunan.length - 1]) : 12); i++) { const g = raptor(o, h, r.cik + 1, gun, yasak).find(x => x.binis <= r.binis && x.var <= r.var); if (!g) break; r = g; }
        r.ucret = ucret(r, kartId); r.yuru = r.bacak.reduce((a, b) => a + (b.yuru || 0), 0);
        const k = r.bacak.filter(b => b.hat).map(b => b.hat + ':' + b.duraklar[0] + '-' + b.duraklar[b.duraklar.length - 1]).join('|');
        if (!hepsi.has(k) || hepsi.get(k).var > r.var) hepsi.set(k, r);
      }
    }
    let l = [...hepsi.values()].sort((a, b) => a.var - b.var || a.ucret.net - b.ucret.net || a.yuru - b.yuru);
    // her bakımdan daha kötü olanı ele
    l = l.filter((r, i) => !l.some((q, j) => j !== i && q.var <= r.var && q.cik >= r.cik && q.ucret.net <= r.ucret.net && q.binis <= r.binis && q.yuru <= r.yuru + (q.ucret.net < r.ucret.net || q.cik > r.cik ? 8 : 0) &&
      (j < i || q.var < r.var || q.cik > r.cik || q.ucret.net < r.ucret.net || q.binis < r.binis || q.yuru < r.yuru)));
    if (l.length) l = l.filter(r => r.var - l[0].var <= 60);
    if (l.length > 5) { const u = l.reduce((a, b) => b.ucret.net < a.ucret.net ? b : a); l = l.slice(0, 5); if (!l.includes(u)) l[4] = u; }
    const d = mesafe(A.lat, A.lon, B.lat, B.lon);
    return { yollar: l, yaya: d < 1600 ? { dk: yuru(d), m: d * R } : null };
  }
  // Tarifeli aracın yeri: [durak sırası, sonraki durağa oran]. Tarife dakikaya yuvarlı olduğundan aynı dakikaya yazılmış duraklar aralanır;
  // araç durakta 15 saniyeye kadar bekler, hızlanarak kalkar, yavaşlayarak varır.
  const araliklar = new Map();
  function aralik(of) {
    let t = araliklar.get(of); if (t) return t; t = [...of]; const son = of.length - 1;
    for (let a = 0, b; a <= son; a = b + 1) { b = a; while (b < son && of[b + 1] === of[a]) b++; const n = b - a + 1; if (n > 1) for (let k = 0; k < n; k++) t[a + k] = of[a] + (a === 0 ? k / n / 2 : b === son ? (k + 1 - n) / n / 2 : (k + .5) / n - .5); }
    araliklar.set(of, t); return t;
  }
  function tarifeYer(of, gec) {
    const t = aralik(of); let j = 0; while (j < t.length - 2 && t[j + 1] <= gec) j++; const T = t[j + 1] - t[j], bek = j ? Math.min(.25, T * .2) : 0, u = Math.max(0, Math.min(1, (gec - t[j] - bek) / (T - bek || 1))), a = .22, v = 1 / (1 - a);
    return [j, u < a ? v * u * u / 2 / a : u > 1 - a ? 1 - v * (1 - u) ** 2 / 2 / a : v * (u - a / 2)];
  }
  // Ekrandaki araç tahmin edilen yere doğru yürür: gerideyse hızlanır, öndeyse yavaşlar ama durmaz; fark çok büyükse kayarak düzeltir.
  function ilerle(s, hedef, v, dt) {
    const f = hedef - s, kay = z => s + Math.max(-45 * dt, Math.min(45 * dt, f * (1 - Math.exp(-dt / z)))); if (f < -300 || f > 600) return kay(1.2);
    if (v <= 0) return f > 0 || f < -120 ? kay(3) : s; // araç gerçekten duruyor
    return s + v * Math.max(.4, Math.min(2.6, 1 + f / (v * 12))) * dt;
  }
  return { tarifeGunu, ilerle, tarifeYer, aralik, yukle, otobusEkle, ara, ucret, hat, durak: i => DU[i], desen: i => PAT[i], an, otobusVar: () => oto.size > 0, HATLAR, KART, mesafe, veri: () => D };
})();
if (typeof module !== 'undefined') module.exports = Motor;
