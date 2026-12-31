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
- `kit.js` model kiti (`Sculpt` çoklu yüzey `M.*` triplanar PBR normal + gerçek metalik IBL + SSS, `GLOW` HDR parlama, `GHOST` Fresnel hayalet, `GLASS` clearcoat cam, `FOAM_MAT` yanardöner köpük). `Rig.part(ad, eklem, ebeveyn, kurucu, glow, ghost, defMat)` eklemli parça; `cloneRig` geometri paylaşır.
- `textures.js` prosedürel PBR normal/oyuk dokuları (pul, taş, ahşap, metal, buz, dalga, VFX) ve dünyaya özel HDR PMREM çevre haritaları. `postfx.js` bağımlılıksız WebGL2 HalfFloat MSAA HDR Dual-Kawase Bloom + ACES + AMD RCAS keskinleştirme + optik şok dalgası.
- `deniz.js` canavar modelleme yardımcıları (`fan`, `spike`, `teeth`, `dots`, `barnacles`, `plate`, `coralBranch`, `ironBand`, `chain`, `monsterEye`). `enemies3d.js` 23 düşman modeli, `bosses3d.js` 5 boss, `anim3d.js` canlandırma, `props3d.js` köpük/top/atış/ıspanak aurası/eşya/mermi/GPU lav-alev/tavan, `worlds3d.js` 5 ortam (GPU okyanus/gök/bulut/kostik/aurora) + PBR platformlar `PLAT`, `fx.js` parçacık + 3B şok halkaları, `view.js` 3 noktalı + dinamik ışık, temas gölgesi ve PostFX eşleme.
- `www/modeller.html` (+ `js/modeller.js`): bütün modeller tek sayfada, oyundaki hareketleriyle. Yeni model eklenince oraya da kart ekle. Test linki: `https://raw.githack.com/JawkGames/PopeyeBrows/<commit>/www/modeller.html`.
- `audio.js` sesler; hoparlör 3 dokunuş (müzik kapalı → hepsi kapalı → hepsi açık). `lang.js` 17 dil (yeni anahtar en+tr en az; eksik dil İngilizceye düşer). `input.js` klavye/dokunmatik/oyun kolu. `platform.js` uygulama/tarayıcı ayrımı, tam ekran (O tuşu), geri tuşu. `ads.js` reklam kancaları (şimdilik Google test kimlikleri). `main.js` menüler ve döngü.
- Yeni düşman: `ENEMY` satırı + `enemies3d.js` MODELS kurucusu + `modeller.js` kartı (+ gerekirse `sim.js` yapay zekâ türü, `anim3d.js` hareket türü). İnsan biçimli düşman yapılmaz. Yeni dünya: `WORLDS` + `worlds3d.js` (dünya fonksiyonu, `FRAME`, `PLAT`).
