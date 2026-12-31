// Uygulama mı tarayıcı mı: kod kendisi anlar. Tam ekran, geri tuşu, ekran açık kalma.
export const IS_APP = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
export const Plugins = () => (window.Capacitor && window.Capacitor.Plugins) || {};

export function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
export async function toggleFull() {
  if (IS_APP) return;
  try {
    if (isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else {
      const el = document.documentElement;
      await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
      // Yatay oyun: tam ekranda yatay kilitle (destekleyen tarayıcılarda)
      try { await screen.orientation?.lock?.('landscape'); } catch (e) {}
    }
  } catch (e) {}
}

export function setupApp({ onBack, onPause, onResume }) {
  const P = Plugins();
  if (IS_APP) {
    document.body.classList.add('app');
    P.App?.addListener?.('backButton', () => onBack());
    P.App?.addListener?.('appStateChange', (s) => (s.isActive ? onResume() : onPause()));
    P.StatusBar?.hide?.();
    P.KeepAwake?.keepAwake?.();
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? onPause() : onResume()));
}
export function exitApp() { Plugins().App?.exitApp?.(); }
export function vibrate(ms) { try { navigator.vibrate?.(ms); } catch (e) {} }
