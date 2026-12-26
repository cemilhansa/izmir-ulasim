# İzmir Ulaşım

İzmir'de toplu taşıma için telefon öncelikli web uygulaması. **Aç:** https://cemilhansa.github.io/izmir-ulasim/

- **Duraktayım:** Durağa gelen otobüsler canlı; geri sayım, haritada hareket ve "evden ne zaman çıkmalıyım" uyarısı. Metro, tramvay, İZBAN ve vapur tarifeye göre.
- **Hatlar:** Bir hattın yoldaki bütün otobüsleri, canlı.
- **Yol bul:** Metro, tramvay, İZBAN ve vapurla en hızlı ve en ucuz yol, kart türüne göre ücret ve kartta bulunması gereken en az bakiye. Otobüs henüz yok.

Resmî bir belediye uygulaması değildir.

## Geliş süresi nasıl hesaplanıyor?
Belediyenin servisi süreyi sabit 25 km/s hızla hesaplıyor. 26 Aralık 2026 akşamı 24 dakika boyunca 19 otobüste gerçek varışlar ölçüldü; medyan hız yaklaşık 17 km/s çıktı. Uygulama bu hızı kullanıyor. Medyan hata 3,6 dakikadan 1,5 dakikaya indi (çapraz doğrulama). Örnek küçük ve tek bir cumartesi akşamından; hafta içi ayrıca ölçülmeli.

İZBAN'da kartta bulunması gereken en az bakiye bir tahmindir, gerçek yolculukla doğrulanmadı.

## Çalıştırma
Derleme adımı yok, dosyalar olduğu gibi çalışır.

```bash
python3 -m http.server 8000   # sonra http://localhost:8000
node test/rota.js             # rota ve ücret tutarlılığı
node test/kesinti.js          # servis yokken davranış (Playwright gerekir)
node test/canli.js            # gerçek servisle deneme (Playwright ve internet gerekir)
```

| Dosya | İş |
|---|---|
| `js/motor.js` | Rota arama (RAPTOR) ve ücret |
| `js/durak.js` | Duraktayım ekranı, canlı otobüs |
| `js/hat.js` | Hatlar ekranı |
| `js/harita.js` | Harita çizimi |
| `js/uygulama.js` | Sekmeler, menü, yol arama ekranı |
| `veri/` | Sefer, durak, hat ve harita verisi (26 Aralık 2026) |
| `araclar/` | Veriyi üreten Python betikleri |

## Veri kaynakları
- Sefer, durak, hat ve konum: [İzmir Büyükşehir Belediyesi Açık Veri Portalı](https://acikveri.bizizmir.com), CC BY 4.0. Veriler sadeleştirildi.
- Harita: © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları, [Overture Maps](https://overturemaps.org) (Aralık 2026). `veri/harita.json` ODbL lisanslıdır.
- Ücretler: 1 Nisan 2026 tarifesi.
