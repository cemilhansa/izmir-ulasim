// Rota ve ücret motoru. Tarayıcıda da Node'da da çalışır.
const Motor = (() => {
  const R = 1.25, HIZ = 75; // yürüyüş: kuş uçuşu x 1,25, dakikada 75 m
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
  // 1 Nisan 2026 tarifesi (izmirimkart.com.tr)
  const KART = {
    tam: { ad: 'Tam', a: 35, iz: 40, km: 1.5 },
    genc: { ad: 'Genç', a: 17.5, iz: 16.5, km: .65 },
    ogretmen: { ad: 'Öğretmen', a: 23.5, iz: 29.5, km: .65 },
    yas60: { ad: '60 yaş', a: 29, iz: 33.5, km: .75 },
    kredi: { ad: 'Kredi kartı', a: 39 }
  };
  let D, yaya, durakDesen;
  function yukle(d) {
    D = d;
    yaya = D.stops.map((s, i) => D.stops.map((t, j) => [j, mesafe(s[1], s[2], t[1], t[2])])
      .filter(([j, m]) => j !== i && m < 550).map(([j, m]) => [j, yuru(m) + 1, m])); // aktarmada 1 dk pay
    durakDesen = D.stops.map(() => []);
    D.pat.forEach((p, i) => p[1].forEach((s, k) => { if (k < p[1].length - 1) durakDesen[s].push([i, k]); }));
  }
  const yakin = (yer, r) => {
    const l = D.stops.map((s, i) => [i, mesafe(yer.lat, yer.lon, s[1], s[2])]).sort((a, b) => a[1] - b[1]);
    const s = l.filter(x => x[1] < r).slice(0, 14);
    return (s.length ? s : l[0][1] < 3000 ? [l[0]] : []).map(([i, m]) => [i, m < 40 ? 0 : yuru(m), m]);
  };
  const sonraki = (l, t) => { let a = 0, b = l.length; while (a < b) { const m = a + b >> 1; l[m] < t ? a = m + 1 : b = m; } return l[a]; };

  // RAPTOR: her turda bir biniş daha
  function raptor(o, h, t0, gun, yasak) {
    const n = D.stops.length, son = new Map(h.map(x => [x[0], x])), sonuc = [];
    let once = new Array(n).fill(Infinity), en = new Array(n).fill(Infinity), enV = Infinity;
    const iz = [new Array(n)];
    let isaret = new Set();
    for (const [s, w, m] of o) { once[s] = en[s] = t0 + w; iz[0][s] = { tip: 'ilk', w, m }; isaret.add(s); }
    for (let k = 1; k <= 4 && isaret.size; k++) {
      const simdi = once.slice(), I = new Array(n), Q = new Map();
      for (const s of isaret) for (const [p, i] of durakDesen[s]) if (!yasak.has(HATLAR[D.pat[p][0]].tur) && !(Q.get(p) <= i)) Q.set(p, i);
      const yeni = new Set();
      for (const [p, i0] of Q) {
        const [, ss, of, sf] = D.pat[p]; let kalk = null, bin = -1;
        for (let i = i0; i < ss.length; i++) {
          const s = ss[i];
          if (kalk !== null && kalk + of[i] < Math.min(en[s], enV)) {
            simdi[s] = en[s] = kalk + of[i]; I[s] = { tip: 'hat', p, bin, in: i, kalk }; yeni.add(s);
          }
          if (once[s] < Infinity) {
            const pay = k > 1 && iz[k - 1][s]?.tip === 'hat' ? 1 : 0;
            const y = sonraki(sf[gun], once[s] + pay - of[i]);
            if (y !== undefined && (kalk === null || y < kalk)) { kalk = y; bin = i; }
          }
        }
      }
      const inis = [...yeni].map(s => [s, simdi[s], I[s]]); // yürüyüşler yalnız araçtan inilen anlardan başlar
      for (const [s, z, hat] of inis) for (const [j, w, m] of yaya[s]) {
        if (z + w < Math.min(en[j], enV)) { simdi[j] = en[j] = z + w; I[j] = { tip: 'yuru', s, w, m, hat }; yeni.add(j); }
      }
      iz.push(I); let v = null;
      for (const [s, w] of h) if (yeni.has(s) && I[s].tip === 'hat' && simdi[s] + w < enV) { enV = simdi[s] + w; v = s; }
      if (v !== null) sonuc.push(geri(iz, k, v, son.get(v), t0));
      once = simdi; isaret = yeni;
    }
    return sonuc;
  }
  function geri(iz, k, s, sonY, t0) {
    const b = [];
    if (sonY[2] >= 40) b.unshift({ yuru: sonY[1], m: sonY[2] * R, s1: s });
    while (true) {
      while (!iz[k][s]) k--; // durağa daha az binişle ulaşılmış olabilir
      let x = iz[k][s];
      if (x.tip === 'ilk') { if (x.m >= 40) b.unshift({ yuru: x.w, m: x.m * R, s2: s }); break; }
      if (x.tip === 'yuru') { b.unshift({ yuru: x.w, m: x.m * R, s1: x.s, s2: s }); s = x.s; x = x.hat; }
      const [hat, ss, of] = D.pat[x.p];
      b.unshift({ hat, p: x.p, duraklar: ss.slice(x.bin, x.in + 1), kalk: x.kalk + of[x.bin], var: x.kalk + of[x.in], yon: ss[ss.length - 1] });
      s = ss[x.bin]; k--;
    }
    const ilk = b.findIndex(y => y.hat), once = b.slice(0, ilk).reduce((a, y) => a + y.yuru, 0);
    const sonra = b.slice(b.length - 1 - [...b].reverse().findIndex(y => y.hat) + 1).reduce((a, y) => a + y.yuru, 0);
    const son = [...b].reverse().find(y => y.hat);
    return { bacak: b, cik: b[ilk].kalk - once, var: son.var + sonra, binis: b.filter(y => y.hat).length };
  }

  const kurus = x => Math.round(x * 100) / 100;
  const HATKM = () => D.stops.filter(s => s[3] === 'I').map(s => s[4]);
  function ucret(r, kartId) {
    const K = KART[kartId], km = HATKM(), uc = [Math.min(...km), Math.max(...km)];
    let net = 0, enAz = 0, hak = -1e9, odenen = 0, satir = [], tahmini = false, onceki = null;
    for (const b of r.bacak) {
      if (!b.hat) continue;
      const tur = HATLAR[b.hat].tur, sa = b.kalk % 1440, aktarma = kartId !== 'kredi' && b.kalk - hak <= 90;
      if (tur === 'izban') {
        const a = D.stops[b.duraklar[0]][4], c = D.stops[b.duraklar[b.duraklar.length - 1]][4];
        const f = m => K.iz + K.km * Math.max(0, m - 20);
        if (onceki?.tur === 'izban' && onceki.son === b.duraklar[0]) { // aynı istasyonda tren değişimi: tek yolculuk
          const s = satir[satir.length - 1], y = f(Math.abs(c - s.a)); 
          const yn = kurus(Math.max(0, y - s.ind)); net = kurus(net - s.net + yn); s.net = yn; s.iade = kurus(s.cek - yn); s.km = Math.abs(c - s.a);
        } else {
          const ind = aktarma ? odenen : 0, cek = kurus(Math.max(0, f(Math.max(a - uc[0], uc[1] - a)) - ind)), y = kurus(Math.max(0, f(Math.abs(c - a)) - ind));
          satir.push({ hat: b.hat, cek, net: y, iade: kurus(cek - y), km: Math.abs(c - a), a, ind });
          enAz = Math.max(enAz, kurus(net + cek)); net = kurus(net + y); tahmini = true;
          if (!aktarma) { hak = b.kalk; odenen = y; } else odenen += y;
        }
      } else {
        const yari = (sa >= 300 && sa < 420) || (sa >= 1140 && sa < 1200), tam = yari ? K.a / 2 : K.a;
        const y = aktarma ? kurus(Math.max(0, tam - odenen)) : tam;
        satir.push({ hat: b.hat, net: y, aktarma, yari: yari && y > 0 });
        net = kurus(net + y); enAz = Math.max(enAz, net);
        if (!aktarma) { hak = b.kalk; odenen = y; } else odenen += y;
      }
      onceki = { tur, son: b.duraklar[b.duraklar.length - 1] };
    }
    return { net, enAz, satir, tahmini };
  }

  function ara(A, B, t, gun, kartId) {
    if (t < 180) t += 1440;
    const hepsi = new Map();
    const baz = kartId === 'kredi' ? ['izban'] : [];
    // farklı araç ve yürüyüş sınırlarıyla ara ki seçenekler gerçekten farklı olsun
    for (const [r, ...y] of [[1300], [1300, 'izban'], [1300, 'vapur'], [1300, 'metro'], [1300, 'izban', 'vapur'], [1300, 'tram'], [450], [450, 'izban'], [450, 'izban', 'vapur']]) {
      const yasak = new Set([...baz, ...y]), o = yakin(A, r), h = yakin(B, r);
      for (let r of raptor(o, h, t, gun, yasak)) {
        // aynı saatte varan daha geç çıkış varsa onu kullan
        for (let i = 0; i < 12; i++) { const g = raptor(o, h, r.cik + 1, gun, yasak).find(x => x.binis <= r.binis && x.var <= r.var); if (!g) break; r = g; }
        r.ucret = ucret(r, kartId); r.yuru = r.bacak.reduce((a, b) => a + (b.yuru || 0), 0);
        const k = r.bacak.filter(b => b.hat).map(b => b.hat + b.duraklar[0] + '-' + b.duraklar[b.duraklar.length - 1]).join('|');
        if (!hepsi.has(k) || hepsi.get(k).var > r.var) hepsi.set(k, r);
      }
    }
    let l = [...hepsi.values()].sort((a, b) => a.var - b.var || a.ucret.net - b.ucret.net);
    // her bakımdan daha kötü olanı ele
    l = l.filter((r, i) => !l.some((q, j) => j !== i && q.var <= r.var && q.cik >= r.cik && q.ucret.net <= r.ucret.net && q.binis <= r.binis && q.yuru <= r.yuru &&
      (j < i || q.var < r.var || q.cik > r.cik || q.ucret.net < r.ucret.net || q.binis < r.binis || q.yuru < r.yuru)));
    if (l.length) l = l.filter(r => r.var - l[0].var <= 60);
    if (l.length > 5) { const u = l.reduce((a, b) => b.ucret.net < a.ucret.net ? b : a); l = l.slice(0, 5); if (!l.includes(u)) l[4] = u; }
    const d = mesafe(A.lat, A.lon, B.lat, B.lon);
    return { yollar: l, yaya: d < 1600 ? { dk: yuru(d), m: d * R } : null };
  }
  return { yukle, ara, ucret, HATLAR, KART, mesafe, veri: () => D };
})();
if (typeof module !== 'undefined') module.exports = Motor;
