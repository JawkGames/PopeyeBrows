# Popeye Brows — oyun değerleri (v0.03)

## Oynanış
- Arena 16 × 13 karo; zemin r=0 (üstü y=1). Platformlar tek yönlü: alttan geçilir, üstüne basılır.
- Popeye: yürüme 4,3 karo/sn (kırmızı şişe +0,9/seviye, en çok 2), zıplama ≈3,6 karo (kısa basış alçak), kenardan düşerken 0,09 sn tolerans, basma tamponu 0,12 sn.
- Köpük atışı: 0,22 sn ara, menzil ≈3,2 karo (sarı şişe +1,2 karo/seviye), aynı anda 2 atış (mavi şişe 2. seviyede 3). Güç: mavi şişe her seviyede +1 köpük.
- Düşman köpüğü (v0.02): ilk köpük vuruşundan itibaren düşman donar: yürümez, zıplamaz, ateş etmez, dokununca zarar vermez (içinden geçilir); uçan olduğu yerde asılı kalır, havadaki yere iner. Tam köpüklenmesi için gereken vuruş düşmana göre (aşağıda). 1,1 sn vurulmazsa köpük sn'de 0,7 erir; köpük bitince düşman yeniden hareket eder.
- Tam köpük = top: 6 sn durur, son 1,5 sn titrer, sonra düşman kızgın (×1,45 hız) çıkar. Topa yürümek yavaşça iter, ateş tuşu (ya da köpük) tekmeler.
- Yuvarlanan top: 11 karo/sn, duvardan seker; 4 sekme ya da 8 sn sonra parçalanır. Yolundaki düşmanları alır (kombo), başka topu da yuvarlar, Popeye'yi içine alırsa Popeye ölmez (zıpla = çık).
- Kombo puanları: 500, 1000, 2000, 4000, 8000, 16000, 32000. Tek topla hepsi temizlenirse altın yağmuru (12 × 1000).
- Kombo ile ölen düşman eşya düşürür: yiyecek (kombo büyüdükçe değerli), şişe %11, ıspanak %3,5, harf %6.
- Harfler P-O-P-E-Y-E: hepsi toplanınca +1 can + 20000.
- Ispanak: 10 sn yenilmez, ×1,4 hız, dokunduğu düşman ölür (1000), atışlar büyük ve güçlü.
- Son düşman kızar. Süre: 40 sn + düşman başına 4 sn; 5 sn önce "ACELE ET!", süre dolunca öldürülemeyen Batık Fener gelir: kovalar, köpük değince başka yere ışınlanır, 3,5–5 sn'de bir Ruh Balığı çağırır (en çok 8, yavaş kovalar, öldürülemez).
- Ispanak yenince 2 Altın Denizatı ekranın bir yanından öbürüne geçer; dokununca eksik bir harf verir (harf tamamsa 3000).
- 3 can; 50000, 150000, sonra her 150000'de +1 can. Oyun bitince reklamla devam (tarayıcıda ücretsiz), aynı bölümden sürer.
- Bölüm sonu 3,2 sn eşya toplama süresi. Her 5 bölümde bir ara reklam (yalnız uygulamada).

## Düşmanlar (v0.02: hepsi deniz canavarı; harf: ad — davranış, hız, köpük)
Snow Bros'taki her düşman davranışının bir karşılığı var; görünüş ve adlar bizim.
- t Mercancık (kırmızı temel düşman) — yürür, üst platforma zıplar, kenardan iner · 2,4 · 4
- y Zıpzıp (sarı hızlı düşman) — hızlı koşar, sık ve yükseğe (4 kat) sıçrar · 3,6 · 3
- a Yosun Ejderi (yeşil ateş tüküren) — aynı sıradaysa önüne, altındaysa aşağı ateş tükürür (2,2–3,4 sn) · 2,0 · 4
- r Girdap Vatozu (kasırga düşmanı) — oyuncuya deniz yıldızı fırlatır; 4,5–7 sn'de bir 2,4 sn girdaba döner: hızlanır, köpük tutmaz (atış seker) · 2,3 · 4
- w Dev İstiridye (sumo) — yerinden kıpırdamaz, kabuğunu açıp dört yöne inci atar (2,6–3,6 sn) · — · 6
- b Lav Semenderi (ateş maymunu) — sık sık yukarı tırmanır, 3–5 sn'de bir arkasında 4,5 sn kalan lav bırakır: dokununca yakar, üstündeki köpük topu ve köpüklü düşman 3 kat hızlı erir · 2,6 · 4
- m Yarasabalık (mavi yarasa) — 4–7 sn uçar, sonra bir platforma konup 3–5 sn yürür, yeniden kalkar · 3,0 · 3
- k Narvalcık (tek boynuzlu) — oyuncunun hizasına süzülür, aynı hizaya gelince 0,45 sn titreyip boynuzuyla 9 hızla düz hücum eder · 1,8 · 4
- p Diken Balon — çapraz süzülür · 1,7 · 5 · d Hayalet Denizanası — süzülür, elektrik halkası · 0,9 · 3
- n Buz Mürenası — buzda kayarak hücum (9,5) · 2,6 · 4 · g Buz Salyangozu — buz fırlatır · 1,6 · 5
- s Kemik Balık — kemik fırlatır · 2,5 · 4 · h Sis Yılanı — kovalar, arada saydamlaşır (vurulmaz) · 1,5 · 4 · l Fener Balığı — takip eden ışık topu · 1,5 · 4
- Yardımcılar: j Diken Yavrusu (yavru dinozor, 3,2 · 2), e Harpi Yavrusu (yavru kuş, dalış, 2,8 · 2), o Patlak (bomba yaratığı: oyuncuya koşar, 4,5 sn ya da yanına gelince 0,55 sn titreyip patlar, 1,3 yarıçap · 3,0 · 2), u Mor Çamurcuk (tavandan düşen hızlı yürüyen, 4,0 · 3), f Alev Topu (seke seke dolaşır, değdiği köpük topunu 0,5 sn'de eritir, 12 sn'de söner; 2 köpükle söner, 200 puan).
- Kalan düşman sayılmayanlar: Batık Fener, Ruh Balığı, Altın Denizatı, Alev Topu.

## Bosslar (yalnız yuvarlanan top 20 hasar; köpük atışı 0,5 × güç). Hepsi deniz canavarı.
- 10 Diken Ejder (110): yürür; sıçrayıp oyuncunun üstüne iner, yeri sarsar (yerdeki Popeye 0,9 sn sersem); ağzından 2 (öfkede 3) Diken Yavrusu tükürür; 6 sn'de bir tavandan yavru da düşer (en çok 5).
- 20 Topçu Taşbalık (130): sırtındaki toptan 2 (öfkede 3) bomba atar; bomba yere düşünce Patlak olur (en çok 5, fazlası patlar); arada arenanın öbür yanına sıçrar, yeri sarsar.
- 30 Fırtına İkizleri (2 × 70): iki harpi çapraz seker; ya yumurta bırakır (yere düşünce Harpi Yavrusu, en çok 6) ya da oyuncuya dalar. Biri ölünce öbürü kızar.
- 40 Hortum İkizleri (2 × 80): zeminde sürünür, hortumundan Alev Topu tükürür (en çok 4); 6,5 sn'de bir tavandan Mor Çamurcuk düşer (en çok 4). Canı üçte bir azaldıkça renk değiştirir ve %25 hızlanır.
- 50 Taş Devler (2 × 110): duvar dibindeki iki taş baş kabarcık üfler (en çok 6). Kabarcık dokununca, vurulunca ya da 6–8 sn sonra patlar; içinden deniz kestanesi (düşer, değerse öldürür), Diken Yavrusu, iksir, ıspanak ya da yiyecek çıkar. Dikenli tavan 14,6'dan 9,6'ya sn'de 0,075 iner (dokunan ölür); her büyük darbede 1,2, ölünce 3 yükselir. Orta platformun iki ucunda hayalet alevi 1,6 sn yanar, 2,8 sn söner.
- Can yarıya inince öfke: saldırılar ×1,35 sık. İkizlerde can çubuğu iki gövdenin toplamıdır.

## Dünyalar
1 Liman (1–10) · 2 Mercan resifi (11–20) · 3 Korsan adası (21–30) · 4 Buzul limanı (31–40, `~` buz platform kaygan) · 5 Hayalet gemi (41–50). Dünya seçimi ulaşılan bölüme göre açılır.

## Kontroller
Dokunmatik: sol ◀ ▶, sağ ● köpük, ▲ zıpla (tarayıcıda da görünür). Klavye: ← → / A D, ↑ / W / Space / Z zıpla, X / J / C köpük, P / Esc duraklat, O tam ekran. Oyun kolu desteklenir.

## Grafik
Düşük / Orta / Yüksek / Ultra (`GRAPHICS`, varsayılan Ultra): çözünürlük 1 / 1,5 / 2 / 2,25, gölge yok / 1024 / 2048 / 4096, PBR triplanar prosedürel normal dokuları (pul, taş, ahşap, metal, buz), dünyaya özel HDR çevre yansımaları (PMREM IBL), 3 noktalı ışık + havuzlu dinamik savaş ışıkları, zemin temas gölgeleri, HalfFloat MSAA HDR Dual-Kawase Bloom + ACES + AMD RCAS keskinleştirme + optik şok dalgası. Oyuncu seçmediyse ilk dakikada FPS < 28 ise bir kademe iner.

## Ses ve müzik
Efektler: wyzowl/sfx-kit (CC0). Modeller sayfası: `www/modeller.html` (Popeye, bütün düşmanlar, bosslar, eşyalar, mermiler). Müzik (OpenGameArt, CC0): Liman "Pirate Game Tune", Resif "Tarlite Swamplands 7", Ada "Pirate's Orchestra", Buzul "Icy Heights", Hayalet "Swamp Theme Loop", Boss "Epic Boss Battle" (Juhani Junkala). Mono OGG.

## Henüz yapılmayanlar
- Android/AAB projesi ve gerçek AdMob kimlikleri (ads.js şimdilik Google test kimliği).
- 2B görseller (kapak, simge, arayüz düğmeleri) geçici.
