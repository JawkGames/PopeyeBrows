# Popeye Brows — çalışma notları

Snow Bros tarzı tek ekranlı platform oyunu, 3D (Three.js r160, ES modülleri, derleme adımı yok). Popeye köpük atar, düşmanı köpükle top yapar, topu tekmeler; yuvarlanan top yolundakileri temizler. Düşmanlar deniz canavarı (insan yok); Snow Bros'taki her düşman ve boss davranışının bir karşılığı var, görünüş ve adlar bizim (telif). 5 dünya × 10 bölüm, her 10. bölüm boss (3'ü ikiz). Bu bir **mobil oyundur** (yatay); tarayıcı sürümü yalnız test içindir.

## Kurallar
- Her değişiklikte `www/js/config.js` içindeki `SURUM` artırılır (v0.01, v0.02 …) ve `index.html` / `css/game.css` içindeki tüm `?v=` değerleri aynı sürüme getirilir.
- Oyun değerleri ve kuralları `OYUN.md`; değer değişince orası da güncellenir.
- Denetim: `node tools/check.mjs` (sözdizimi, 17 dil, bölüm ulaşılabilirliği). Mantık testi: `node tools/sim-bot.mjs` (ölümsüz bot 50 bölümü oynar). Görünüm testi WebGL'siz: `node tools/onizleme/gorunum-testi.mjs`.
- Görsele bakmadan çalışılır; model önizlemesi gerekirse `node tools/onizleme/modeller.mjs e` (ya da `b` boss) yazılım rasterleyicisiyle PNG çıkarır.
- Test linki: `https://raw.githack.com/JawkGames/PopeyeBrows/<commit>/www/index.html`.

## Yapı (www/js)
- `config.js` tek ayar kaynağı: fizik, puan, düşman tablosu `ENEMY`, mermiler `PROJ`, bosslar `BOSS`, eşyalar `ITEMS`, dünyalar `WORLDS`, grafik kademeleri `GRAPHICS`.
- `levels.js` 50 bölüm. Satır 8 harf = aynalanır; `#` platform, `~` buz, küçük harf düşman çifti, büyük harf tek düşman. `boss: i` boss bölümü.
- `sim.js` oyun mantığı (Three.js'siz): `Game.step(dt, girdi)`, olaylar `game.ev` (görünüm, ses ve arayüz okur). Düşman yapay zekâ türleri (`ENEMY.kind`): walker, hopper, spitter, whirl, turret, climber, bat, horn, floater, jelly, charger, lobber, ghost, lantern, flyer, bomber, fireball, hurry, wisp, bonus. Köpük kuralı: `foam > 0` olan düşman donar ve zararsızdır (`frozen`, `playerHits`). Bosslar `game.bosses` dizisi (ikizler iki gövde, `BOSS.parts`), davranışlar `bossDragon/bossToad/bossHarpy/bossSeal/bossHead`; Taş Devler tavanı `game.ceil`.
- `hero/` Popeye: `popeye-kafa.glb` + Popeye Hero'nun gövde/kostüm sistemi (sculpt, tailor, regalia, hands, hero). `hero.js`'e `userData.rig` eklendi (bacak/kol erişimi).
- `kit.js` model kiti (Popeye Hero `Sculpt` sistemi: loft/sweep, gömülü gölge). `Rig.part(ad, eklem, ebeveyn, kurucu)` eklemli parça; `cloneRig` geometri paylaşır.
- `deniz.js` canavar modelleme yardımcıları (yüzgeç zarı `fan`, `spike`, `teeth`, `dots`, `chain` zincir kuyruk, `monsterEye`). `enemies3d.js` 23 düşman modeli (harf = `ENEMY` harfi), `bosses3d.js` 5 boss (`bossTemplate(i, çeşit, can kademesi)`, `BOSS_VIEWS`), `anim3d.js` canlandırma (`info.anim` türü + ortak kemik adları legL/armL/wingL/finL/legFL/tail0…), `props3d.js` köpük/top/atış/eşya/mermi/lav/alev/tavan, `worlds3d.js` 5 ortam + platform stilleri `PLAT`, `fx.js` parçacıklar (InstancedMesh), `view.js` sahne/kamera/eşleme.
- `www/modeller.html` (+ `js/modeller.js`): bütün modeller tek sayfada, oyundaki hareketleriyle. Yeni model eklenince oraya da kart ekle. Test linki: `https://raw.githack.com/JawkGames/PopeyeBrows/<commit>/www/modeller.html`.
- `audio.js` sesler; hoparlör 3 dokunuş (müzik kapalı → hepsi kapalı → hepsi açık). `lang.js` 17 dil (yeni anahtar en+tr en az; eksik dil İngilizceye düşer). `input.js` klavye/dokunmatik/oyun kolu. `platform.js` uygulama/tarayıcı ayrımı, tam ekran (O tuşu), geri tuşu. `ads.js` reklam kancaları (şimdilik Google test kimlikleri). `main.js` menüler ve döngü.
- Yeni düşman: `ENEMY` satırı + `enemies3d.js` MODELS kurucusu + `modeller.js` kartı (+ gerekirse `sim.js` yapay zekâ türü, `anim3d.js` hareket türü). İnsan biçimli düşman yapılmaz. Yeni dünya: `WORLDS` + `worlds3d.js` (dünya fonksiyonu, `FRAME`, `PLAT`).
