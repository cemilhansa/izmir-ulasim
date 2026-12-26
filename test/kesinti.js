// Servis yokken ne görünüyor, geri gelince toparlıyor mu?
const { chromium } = require('playwright'), sunucu = require('./sunucu.js');
(async () => {
  const s = await sunucu(), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }); let ac = false, kotu = 0;
  const bak = (ad, d) => { if (!d) kotu++; console.log(d ? 'tamam ' : 'YANLIŞ', ad); };
  p.on('pageerror', e => bak('sayfa hatası ' + e.message, false)); await p.clock.install({ time: new Date('2026-12-28T09:00:00Z') });
  await p.route('**/acikveriwapi**', r => ac ? r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { Data: { data: [{ lineCode: '304', direction: 1, vehicleNo: 'X1', gpsTime: '2026-12-28T12:00:00+03:00', stationOrder: 5, targetStationOrder: 9, distanceToTarget: 1400, currentLocation: { lat: 38.3898, lng: 27.16694 }, nextStationName: 'A', ending: '<img src=x onerror=alert(1)>' }] } } }) : r.abort());
  await p.route('**/openapi**', r => ac ? r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { HataVarMi: false, HatOtobusKonumlari: [{ OtobusId: 7, Yon: 0, KoorX: '10,0', KoorY: '10,0' }, { OtobusId: 7, Yon: 0, KoorX: '38,38986', KoorY: '27,16695' }] } }) : r.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' }, body: '' }));
  await p.route('**/fonts**', r => r.abort());
  await p.goto(`http://localhost:${s.address().port}/`); await p.waitForFunction(() => /ulaşılamıyor/.test(document.getElementById('durum').textContent), null, { timeout: 9000 }).catch(() => {}); await p.clock.runFor(1500);
  bak('durak: kesinti yazısı', /ulaşılamıyor/.test(await p.innerText('#durum')) && /yanıt vermiyor/.test(await p.innerText('#yokk'))); bak('durak: sahte otobüs yok', !(await p.$('.arac')));
  ac = true; await p.clock.runFor(16000); await p.waitForTimeout(500); await p.clock.runFor(500); bak('durak: toparladı', /Canlı/.test(await p.innerText('#durum')) && !!(await p.$('.arac'))); bak('durak: dış metin zararsız', !(await p.$('.arac img')));
  ac = false; await p.clock.runFor(80000); await p.waitForTimeout(300); await p.clock.runFor(500); bak('durak: kopma yazısı', /koptu/.test(await p.innerText('#durum')));
  await p.click('#s2'); await p.fill('#hq', '304'); await p.click('#hliste button'); await p.waitForTimeout(500); await p.clock.runFor(1000); await p.waitForTimeout(200); bak('hat: kesinti yazısı', /ulaşılamıyor/.test(await p.innerText('#hatDurum')));
  ac = true; await p.clock.runFor(16000); await p.waitForTimeout(500); await p.clock.runFor(500); bak('hat: eski kayıt elendi, 1 otobüs', /1 otobüs/.test(await p.innerText('#hatDurum')) && (await p.$$('.hoto')).length === 1);
  await b.close(); s.close(); process.exit(kotu ? 1 : 0);
})().catch(e => { console.error('BAŞARISIZ', e.message); process.exit(1); });
