# Popeye Brows — oyun değerleri (v0.01)

## Oynanış
- Arena 16 × 13 karo; zemin r=0 (üstü y=1). Platformlar tek yönlü: alttan geçilir, üstüne basılır.
- Popeye: yürüme 4,3 karo/sn (kırmızı şişe +0,9/seviye, en çok 2), zıplama ≈3,6 karo (kısa basış alçak), kenardan düşerken 0,09 sn tolerans, basma tamponu 0,12 sn.
- Köpük atışı: 0,22 sn ara, menzil ≈3,2 karo (sarı şişe +1,2 karo/seviye), aynı anda 2 atış (mavi şişe 2. seviyede 3). Güç: mavi şişe her seviyede +1 köpük.
- Düşman köpüğü: vuruş sayısı düşmana göre (aşağıda). %50 köpükte düşman kımıldayamaz ama hâlâ öldürür. 1,1 sn vurulmazsa köpük sn'de 0,7 erir.
- Tam köpük = top: 6 sn durur, son 1,5 sn titrer, sonra düşman kızgın (×1,45 hız) çıkar. Topa yürümek yavaşça iter, ateş tuşu (ya da köpük) tekmeler.
- Yuvarlanan top: 11 karo/sn, duvardan seker; 4 sekme ya da 8 sn sonra parçalanır. Yolundaki düşmanları alır (kombo), başka topu da yuvarlar, Popeye'yi içine alırsa Popeye ölmez (zıpla = çık).
- Kombo puanları: 500, 1000, 2000, 4000, 8000, 16000, 32000. Tek topla hepsi temizlenirse altın yağmuru (12 × 1000).
- Kombo ile ölen düşman eşya düşürür: yiyecek (kombo büyüdükçe değerli), şişe %11, ıspanak %3,5, harf %6.
- Harfler P-O-P-E-Y-E: hepsi toplanınca +1 can + 20000.
- Ispanak: 10 sn yenilmez, ×1,4 hız, dokunduğu düşman ölür (1000), atışlar büyük ve güçlü.
- Son düşman kızar. Süre: 40 sn + düşman başına 4 sn; 5 sn önce "ACELE ET!", süre dolunca öldürülemeyen Uçan Hollandalı gelir.
- 3 can; 50000, 150000, sonra her 150000'de +1 can. Oyun bitince reklamla devam (tarayıcıda ücretsiz), aynı bölümden sürer.
- Bölüm sonu 3,2 sn eşya toplama süresi. Her 5 bölümde bir ara reklam (yalnız uygulamada).

## Düşmanlar (harf: ad — tür, hız, köpük)
- t Tayfa — yürüyen, 2,4, 4 · y Yengeç — yürüyen, 3,4, 3 · m Martı — uçan/dalış, 2,6, 3
- p Kirpi balığı — süzülen, 1,7, 5 · a Ahtapot — mürekkep atar, 2,0, 4 · d Denizanası — süzülür, elektrik darbesi, 0,9, 3
- b Bombacı korsan — bomba fırlatır, 2,2, 4 · k Köpekbalığı adam — hücum 8, 2,6, 5 · r Papağan — uçan/dalış, 3,2, 3
- w Mors — hücum 7, 1,6, 7 · n Penguen denizci — karnı üstü kayar 9,5, 2,8, 3 · g Buz topçusu — buz fırlatır, 2,0, 4
- s İskelet denizci — kemik fırlatır, 2,5, 4 · h Hayalet — takip eder, arada saydamlaşır (vurulmaz), 1,4, 4 · l Fener balığı — ışık topu atar, 1,5, 4
- X Uçan Hollandalı — acele hayaleti, öldürülemez.

## Bosslar (yalnız yuvarlanan top 20 hasar; köpük atışı 0,5 × güç)
- 10 Kral Kıskaç (100 can): zeminde gezer, sıçrayıp sarsar (yerdeki Popeye 0,9 sn sersem), kıskaçla atılır; yengeç çağırır.
- 20 Kaptan Demirkanca (120): 3 top güllesi (öfkede 5), öfkede oyuncunun üstüne sıçrar; tayfa/bombacı çağırır.
- 30 Kraken (140): uyarılı sütunlara kol vurur (öfkede 2), mürekkep yağdırır; ahtapot/kirpi çağırır.
- 40 Mors Amiral (160): karnı üstü kayar, sıçrayınca buz sarkıtları düşer; penguen/buz topçusu çağırır.
- 50 Hayalet Kaptan (200): platformlar arası ışınlanır, 5 kafatası yaylımı (öfkede 7); iskelet/hayalet çağırır.
- Can yarıya inince öfke: saldırılar ×1,35 sık.

## Dünyalar
1 Liman (1–10) · 2 Mercan resifi (11–20) · 3 Korsan adası (21–30) · 4 Buzul limanı (31–40, `~` buz platform kaygan) · 5 Hayalet gemi (41–50). Dünya seçimi ulaşılan bölüme göre açılır.

## Kontroller
Dokunmatik: sol ◀ ▶, sağ ● köpük, ▲ zıpla (tarayıcıda da görünür). Klavye: ← → / A D, ↑ / W / Space / Z zıpla, X / J / C köpük, P / Esc duraklat, O tam ekran. Oyun kolu desteklenir.

## Grafik
Düşük / Orta / Yüksek (`GRAPHICS`): çözünürlük 1 / 1,5 / 2, gölge yok / 1024 / 2048, kenar yumuşatma yalnız yüksekte. Oyuncu seçmediyse ilk dakikada FPS < 40 ise bir kademe iner.

## Ses ve müzik
Efektler: wyzowl/sfx-kit (CC0). Müzik (OpenGameArt, CC0): Liman "Pirate Game Tune", Resif "Tarlite Swamplands 7", Ada "Pirate's Orchestra", Buzul "Icy Heights", Hayalet "Swamp Theme Loop", Boss "Epic Boss Battle" (Juhani Junkala). Mono OGG.

## Henüz yapılmayanlar
- Android/AAB projesi ve gerçek AdMob kimlikleri (ads.js şimdilik Google test kimliği).
- 2B görseller (kapak, simge, arayüz düğmeleri) geçici.
