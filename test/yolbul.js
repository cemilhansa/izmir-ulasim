// Yol bul ekranı, otobüslü: node test/yolbul.js [ekran görüntüsü klasörü]; ADRES= ile yayındaki site denenir
const { chromium } = require('playwright'), sunucu = require('./sunucu.js'), K = process.argv[2];
(async () => {
  const s = await sunucu(), adres = process.env.ADRES || `http://localhost:${s.address().port}/`, b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {}); let kotu = 0;
  const bak = (ad, d, ek = '') => { if (!d) kotu++; console.log(d ? 'tamam ' : 'YANLIŞ', ad, ek); };
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => bak('sayfa hatası ' + e.message, false));
  const ek = n => K && p.screenshot({ path: `${K}/${n}.png` }), bekle = () => p.waitForFunction(() => document.querySelector('.yol') && !/aranıyor|yükleniyor/.test(document.getElementById('not').textContent), null, { timeout: 30000 });
  const yaz = async (k, m) => { await p.click('#' + k); await p.fill('#' + k, m); await p.waitForSelector('#oneri button'); await p.click('#oneri button'); return p.inputValue('#' + k); };
  await p.goto(adres); await p.click('#s3'); await bekle(); bak('otobüs seferleri indi', await p.evaluate(() => Motor.otobusVar()));
  const A = await yaz('a', 'mühendislik fakültesi'), B = await yaz('b', 'konak'); await p.fill('#saat', '09:00'); await p.selectOption('#gun', '0'); await p.waitForTimeout(100); await bekle();
  const l = (await p.innerText('#liste')).replace(/\n+/g, ' | '); bak('liste: ' + A + ' > ' + B, /aktarma/.test(l), l.slice(0, 400)); await ek('y1');
  { // başka sekmeden geç gelen canlı yanıt haritayı kaydırmamalı
    const q = await c.newPage(); await q.route('**/acikveriwapi**', async r => { await new Promise(z => setTimeout(z, 6000)); r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { Data: { data: [] } } }).catch(() => {}); });
    await q.route('**/js/uygulama.js', async r => { const y = await r.fetch(), t = await y.text(), i = t.lastIndexOf('}'); r.fulfill({ response: y, body: t.slice(0, i) + ';window._t=s=>eval(s);' + t.slice(i) }); }); // kamerayı okumak için, yalnız testte
    await q.goto(adres); await q.click('#s1'); await q.waitForTimeout(300); await q.click('#s3'); await q.waitForFunction(() => Motor.otobusVar() && document.querySelector('.yol')); await q.waitForTimeout(1500); const im = () => q.evaluate(() => window._t('[bak.x,bak.y,bak.z].map(x=>x.toFixed(3)).join()')), x = await im(); await q.waitForTimeout(6000); bak('geç gelen yanıt haritayı kaydırmıyor', x === await im(), x); await q.close();
  }
  const oto = await p.$$eval('.yol', x => x.findIndex(e => [...e.querySelectorAll('.r')].some(r => /^\d+$/.test(r.textContent)))); bak('otobüslü yol var', oto >= 0);
  await p.click(`.yol[data-i="${oto}"]`); await p.waitForTimeout(1200); const d = (await p.innerText('#detay')).replace(/\n+/g, ' | '); bak('ayrıntı', /nerede\? Durağı canlı izle/.test(d) && /≈/.test(d), d.slice(0, 600)); await ek('y2');
  await p.evaluate(() => document.getElementById('panel').scrollTop = 900); await p.waitForTimeout(300); await ek('y3'); bak('ham kod yazısı yok', !/\$\{|undefined|NaN/.test(await p.innerText('#yolbul')));
  bak('sayfa taşmıyor', await p.evaluate(() => document.documentElement.scrollWidth) === 390);
  const kod = await p.getAttribute('.izle', 'data-kod'), h = await p.getAttribute('.izle', 'data-h'); await p.click('.izle'); await p.waitForTimeout(600); bak('canlı durağa geçti', (await p.innerText('#durakAlt')).includes(kod) && !(await p.isVisible('#yolbul')), kod); await p.waitForTimeout(3000); bak('hat süzüldü', await p.evaluate(h => [...document.querySelectorAll('#hatlar [aria-pressed=true]')].some(e => e.dataset.h === h), h), await p.innerText('#durum')); await ek('y4');
  await p.click('#s3'); await p.waitForTimeout(300); if (await p.isVisible('#geri')) await p.click('#geri');
  for (const k of ['kredi', 'genc']) { await p.click(`#kart [data-k=${k}]`); await p.waitForTimeout(80); await bekle(); bak('kart ' + k, true, await p.innerText('.yol .tl')); }
  const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const T = [];
  for (const [x, y] of [['tınaztepe', 'karşıyaka'], ['narlıdere', 'bornova'], ['gaziemir', 'mavişehir'], ['evka 4', 'balçova'], ['urla', 'alsancak']]) { await p.click('#a'); await p.fill('#a', x); await p.click('#oneri button'); await p.waitForTimeout(80); await p.waitForFunction(() => !/aranıyor/.test(document.getElementById('not').textContent)); await p.click('#b'); await p.fill('#b', y); const z = Date.now(); await p.click('#oneri button'); await p.waitForTimeout(40); await p.waitForFunction(() => !/aranıyor/.test(document.getElementById('not').textContent)); T.push(Date.now() - z); }
  console.log('4 kat yavaş işlemcide arama (ms):', T.join(' '));
  if (!process.env.ADRES) { const q = await b.newPage(); await q.route('**/otobus-sefer.json', r => r.abort()); await q.goto(adres); await q.click('#s1'); await q.waitForTimeout(300); await q.click('#s3'); await q.waitForFunction(() => /yüklenemedi/.test(document.getElementById('not').textContent), null, { timeout: 9000 }).catch(() => {}); bak('sefer dosyası inmezse raylı yollar duruyor', /yüklenemedi/.test(await q.innerText('#not')) && !!(await q.$('.yol'))); }
  if (K) { const m = await b.newPage({ viewport: { width: 1280, height: 800 } }); await m.goto(adres); await m.click('#s3'); await m.waitForFunction(() => Motor.otobusVar() && document.querySelector('.yol')); await m.waitForTimeout(800); await m.click('.yol'); await m.waitForTimeout(1200); bak('masaüstü ayrıntıda ham kod yok', !/\$\{|undefined|NaN/.test(await m.innerText('#detay'))); await m.screenshot({ path: K + '/y5.png' }); }
  await b.close(); s.close(); process.exit(kotu ? 1 : 0);
})().catch(e => { console.error('BAŞARISIZ', e.message); process.exit(1); });
