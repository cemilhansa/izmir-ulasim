# İzmir Ulaşım

İzmir'de toplu taşıma için telefon öncelikli web uygulaması. **Aç:** https://cemilhansa.github.io/izmir-ulasim/

- **Duraktayım:** Durağa gelen otobüsler canlı; geri sayım, haritada hareket ve "evden ne zaman çıkmalıyım" uyarısı. Metro, tramvay, İZBAN ve vapur tarifeye göre.
- **Hatlar:** Bir hattın yoldaki bütün otobüsleri, canlı.
- **Widget:** Durağa gelen araçların geri sayımı iPhone ana ekranında ve kilit ekranında. [Kurulum](https://cemilhansa.github.io/izmir-ulasim/widget/)
- **Yol bul:** Otobüs, metro, tramvay, İZBAN ve vapurla en hızlı ve en ucuz yol, kart türüne göre ücret ve kartta bulunması gereken en az bakiye. Otobüs bacağından durağın canlı ekranına geçilir.

Resmî bir belediye uygulaması değildir.

## Geliş süresi nasıl hesaplanıyor?
Belediyenin servisi süreyi sabit 25 km/s hızla hesaplıyor. Uygulama bunun yerine her hattın ve yönün ölçülmüş ortalama hızını kullanıyor (`veri/hiz.json`); haritadaki yer için belediyenin gönderdiği anlık hızı da %30 katıyor.

Hızlar 28 Aralık 2026 Pazartesi 13:15-19:10 arasında 64 duraktan toplanan 163.984 konum kaydından çıktı (1.626 otobüs). Otobüslerin yarısıyla öğrenilip diğer yarısında denendi. Tek hız kullanan önceki sürüme göre medyan hata 2 km uzaktaki otobüste 131 saniyeden 95 saniyeye, 4 km uzaktakinde 256 saniyeden 153 saniyeye indi. Saate göre ayar da denendi, hatayı küçültmediği için eklenmedi. Belediye konumları medyan 84 saniyede bir yenilediği için hata sıfırlanmaz; 1 dakikadan eski konumun yaşı kartta yazar.

Tek bir hafta içi günün ölçümüdür; sabah, gece ve hafta sonu ayrıca ölçülmedi.

İZBAN'da kartta bulunması gereken en az bakiye bir tahmindir, gerçek yolculukla doğrulanmadı.


## Yol bul'daki otobüsler ne kadar doğru?
Belediye her seferin yalnız ilk duraktan kalkışını ve toplam süresini yayımlıyor. Ara durak saatleri, süre yol uzunluğuna bölünerek tahmin edilir ve ekranda ≈ ile gösterilir. Süresi hatalı görünen 309 seferde (63.843 içinde) süre ortalama hızdan hesaplandı.

Hangi durağın hangi yönde olduğu da yayımlanmıyor; durak-hat listesi, güzergâh çizgisi ve yolun sağında olma kuralıyla çıkarıldı. Canlı servisten toplanan 3.799 kayıtla karşılaştırıldı: 55'i uymuyor. Kayıtları kullanmadan, yalnız kuralla bakılan hatlarda uymayanların oranı yaklaşık %5. Yönü belirsiz kalan 150 ara durak listeden çıkarıldı.

## Araç takibi

Haritada ya da listede bir araca basınca kamera ona uçar ve peşinden gider; panelde sıradaki durak, kalan duraklar ve seçilirse inilecek durak görünür. Otobüs, hat konum servisinden canlı izlenir (sorgu 15 saniyede bir, ama belediyenin konumu bazen 1-2 dakikada bir değişiyor); arada araç son iki kaydın hızıyla ilerletilir, tahmin öne geçtiyse durmaz yavaşlar; aynı nokta iki kez gelirse durur. Kayıt 100 saniyeden eskiyse panel yaşını yazar. 26 Aralık 2026 akşamı 257 kayıtta konumun ulaştığı andaki yaşı: medyan 67 sn, %90 103 sn. İki servis aynı konum kaydını yayımladığı için durakta basılan otobüs hat servisindeki aynı noktayla kesin eşlenir; nokta görülmezse 40 saniye sonra aynı yönde 600 m içindeki en yakın araca bağlanır. 26 Aralık 2026 akşamı iki ölçümde otobüslerin yaklaşık üçte ikisi eşlendi; eşlenmeyen otobüs durağa varana kadar durak verisiyle izlenir, sonra panel konumun gelmediğini yazar. Metro, tramvay, İZBAN ve vapur tarifeye göre yürür, rötar görünmez.

## 3B görünüm

Haritadaki **3B** düğmesi haritayı yatırır, binaları ve otobüsleri üç boyutlu gösterir. Binaların yeri OpenStreetMap ve Microsoft verisinden (Overture 2026-12-16.0) gelir. 454 bin binanın yalnız 2 bin kadarında yükseklik ya da kat bilgisi var; kalanların yüksekliği taban alanına ve mahallenin sıklığına bakılarak **tahmin edilir**. Bina verisi 1/100 derecelik parçalar hâlinde, yalnız ekranda görünen yer için iner. Üretmek için: `mkdir bina && python3 araclar/bina_indir.py && python3 araclar/bina.py veri/bina`.

## Çalıştırma
Derleme adımı yok, dosyalar olduğu gibi çalışır.

```bash
python3 -m http.server 8000   # sonra http://localhost:8000
node test/rota.js             # rota ve ücret tutarlılığı
node test/rota.js 1 oto       # aynısı, otobüslerle
node test/yolbul.js           # Yol bul ekranı (Playwright gerekir)
node test/widget.js           # iPhone widget'ı, taklit Scriptable ile
node test/takip.js            # araca basıp takip etme (Playwright gerekir)
node test/tren.js             # tarifeli araçların akıcılığı
node test/uc.js               # 3B görünüm (Playwright gerekir)
node test/kesinti.js          # servis yokken davranış (Playwright gerekir)
node test/saglik.js           # canlı sitenin günlük kontrolü (~1 dk)
node test/tatil.js            # tarife günü ve resmî tatil
node test/canli.js            # gerçek servisle deneme (Playwright ve internet gerekir)
```

| Dosya | İş |
|---|---|
| `js/motor.js` | Rota arama (RAPTOR) ve ücret |
| `veri/otobus-sefer.json` | Otobüs seferleri ve durak sıraları (Yol bul açılınca iner) |
| `widget/` | iPhone widget'ı (Scriptable) ve kurulum sayfası |
| `js/durak.js` | Duraktayım ekranı, canlı otobüs |
| `js/hat.js` | Hatlar ekranı |
| `js/harita.js` | Harita çizimi |
| `js/uygulama.js` | Sekmeler, menü, yol arama ekranı |
| `veri/hiz.json` | Hat ve yöne göre ölçülmüş otobüs hızı (m/sn) |
| `veri/` | Sefer, durak, hat ve harita verisi (26 Aralık 2026) |
| `araclar/` | Veriyi üreten Python betikleri |

## Veri kaynakları
- Sefer, durak, hat ve konum: [İzmir Büyükşehir Belediyesi Açık Veri Portalı](https://acikveri.bizizmir.com), CC BY 4.0. Veriler sadeleştirildi.
- Harita: © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları, [Overture Maps](https://overturemaps.org) (Aralık 2026). `veri/harita.json` ODbL lisanslıdır.
- Ücretler: 1 Nisan 2026 tarifesi.
