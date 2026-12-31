// Reklam kancaları. Uygulamada AdMob eklentisi varsa onu kullanır; tarayıcıda reklam yok,
// ödül hemen verilir. Kimlikler şimdilik Google test kimlikleri (AAB öncesi gerçekleri girilmeli).
import { IS_APP, Plugins } from './platform.js';

export const AD_ID = {
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
};
let ready = false;
async function init() {
  if (ready || !IS_APP) return;
  const A = Plugins().AdMob;
  if (!A) return;
  try { await A.initialize({ initializeForTesting: false }); ready = true; } catch (e) {}
}
// Ödüllü reklam: izlenirse cb(true)
export async function rewarded(cb) {
  const A = Plugins().AdMob;
  if (!IS_APP || !A) return cb(true);
  await init();
  let got = false;
  try {
    const h1 = await A.addListener('onRewardedVideoAdReward', () => { got = true; });
    await A.prepareRewardVideoAd({ adId: AD_ID.rewarded });
    await A.showRewardVideoAd();
    h1?.remove?.();
  } catch (e) {}
  cb(got);
}
// Ara reklam (bölüm sonlarında, seyrek)
export async function interstitial() {
  const A = Plugins().AdMob;
  if (!IS_APP || !A) return;
  await init();
  try {
    await A.prepareInterstitial({ adId: AD_ID.interstitial });
    await A.showInterstitial();
  } catch (e) {}
}
