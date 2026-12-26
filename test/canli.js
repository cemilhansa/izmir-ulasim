// Gerçek belediye servisiyle deneme: node test/canli.js [ekran görüntüsü klasörü]
const { chromium } = require('playwright'), sunucu = require('./sunucu.js'), K = process.argv[2];
(async () => {
  const s = await sunucu(), adres = process.env.ADRES || `http://localhost:${s.address().port}/`, b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {});
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await c.newPage(), yanit = {};
  p.on('pageerror', e => console.log('HATA', e.message)); p.on('response', r => { if (r.status() > 399) console.log(r.status(), r.url()); if (/izmir\.bel/.test(r.url())) yanit[r.status()] = (yanit[r.status()] || 0) + 1; });
  const ek = n => K && p.screenshot({ path: `${K}/${n}.png` }), satir = i => p.innerText(i).then(t => t.replace(/\n+/g, ' | ').slice(0, 330));
  await p.goto(adres); await p.waitForFunction(() => document.getElementById('durum').dataset.m === 'canli', null, { timeout: 20000 }); await p.waitForTimeout(1500);
  console.log('durak:', await p.innerText('#durakAd'), '|', await p.innerText('#durum'), '|', await satir('#araclar')); await ek('c1');
  await p.click('#araAc'); await p.fill('#q', '10252'); console.log('ara 10252:', await satir('#qliste')); await p.fill('#q', 'alsancak gar'); console.log('ara alsancak gar:', await satir('#qliste')); await p.click('#qliste button:nth-child(3)'); await p.waitForTimeout(3500);
  console.log('durak:', await p.innerText('#durakAd'), await p.innerText('#durakAlt'), '|', await p.innerText('#durum'), '|', await satir('#araclar')); await ek('c2');
  await p.click('#s2'); await p.fill('#hq', '304'); console.log('hat ara:', await satir('#hliste')); await p.click('#hliste button'); await p.waitForFunction(() => document.getElementById('hatDurum').dataset.m === 'canli', null, { timeout: 20000 }).catch(() => { process.exitCode = 1; console.log('YANLIŞ hat konum servisi yanıt vermedi'); }); await p.waitForTimeout(800);
  console.log('hat:', await p.innerText('#hatNo'), await p.innerText('#hatAd'), '|', await p.innerText('#hatDurum'), '|', await satir('#hatYon'), '|', await satir('#hatOto')); await ek('c3');
  const once = await satir('#hatOto'); await p.waitForTimeout(17000); console.log('17 sn sonra değişti:', once !== await satir('#hatOto'));
  if (await p.$('#hatOto button')) { await p.click('#hatOto button'); await p.waitForTimeout(700); await ek('c4'); }
  await p.click('#s1'); await p.waitForTimeout(900); for (let i = 0; i < 4; i++) await p.click('#yakin'); await p.waitForTimeout(500); await ek('c5'); const ilk = await p.innerText('#durakAlt'); // haritada durağa dokun
  for (let y = 60; y < 240 && ilk === await p.innerText('#durakAlt'); y += 22) for (let x = 40; x < 310 && ilk === await p.innerText('#durakAlt'); x += 40) await p.touchscreen.tap(x, y);
  console.log('haritadan durak seçildi:', ilk, '->', await p.innerText('#durakAlt'));
  await p.click('#s3'); await p.waitForSelector('.yol'); console.log('yol:', await satir('#liste')); console.log('belediye yanıtları', yanit, 'taşma', await p.evaluate(() => document.documentElement.scrollWidth));
  await b.close(); s.close();
})().catch(e => { console.error('BAŞARISIZ', e.message); process.exit(1); });
