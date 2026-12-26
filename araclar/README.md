# Veri betikleri
İlk veri paketini üreten çalışma betikleri. Ham veriyi `d/` ve `ovd/` klasörlerinden okur; bu klasörler depoda yoktur ve yollar ilk çalışma ortamına göredir, yani tek komutla baştan çalışmaz. Veri yenileneceği zaman tek bir betikte toplanacak.

- `indir1.py`, `indir2.py`, `sefer.py`: raylı sistem ve vapur seferleri → `veri/sefer.json`
- `otobus.py`: duraklar, hatlar, güzergâhlar → `veri/otobus.json`, `veri/hat/`
- `ovget.py`, `ovget2.py`, `harita.py`: harita → `veri/harita.json`
- `kayit.py`, `olc.py`: geliş süresi ölçümü
- `cift*.py`: hat konum servisindeki tekrar ve yön sorununun ölçümü
