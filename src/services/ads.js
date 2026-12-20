import { Capacitor, registerPlugin } from '@capacitor/core';

// LIVE PRODUCTION ADS (Only Ads Model)
export const USE_TEST_ADS = false;

export const AD_IDS = USE_TEST_ADS
  ? {
      appId: 'ca-app-pub-3940256099942544~3347511713',
      appOpen: 'ca-app-pub-3940256099942544/9257395921',
      banner: 'ca-app-pub-3940256099942544/6300978111',
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
      native: 'ca-app-pub-3940256099942544/2247696110',
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
      rewardedInterstitial: 'ca-app-pub-3940256099942544/5354046379',
    }
  : {
      appId: 'ca-app-pub-1635608292099840~2514062121',
      appOpen: 'ca-app-pub-1635608292099840/2004081186',
      banner: 'ca-app-pub-1635608292099840/2397290868',
      interstitial: 'ca-app-pub-1635608292099840/7458045858',
      native: 'ca-app-pub-1635608292099840/6030956107',
      rewarded: 'ca-app-pub-1635608292099840/3245010669',
      rewardedInterstitial: 'ca-app-pub-1635608292099840/4442542261',
    };

const isNative = Capacitor.isNativePlatform();
const NativeAds = isNative ? registerPlugin('MobileCutAds') : null;

export function isItemFree(index, freeCount = 1) {
  return index < freeCount;
}

export function isNativeAdsAvailable() {
  return isNative && !!NativeAds;
}

export async function checkOnline() {
  if (isNative && NativeAds) {
    try {
      const res = await NativeAds.isOnline();
      return !!res?.online;
    } catch {}
  }
  return navigator.onLine !== false;
}

export async function initAds(onNativeReady) {
  if (isNative && NativeAds) {
    try {
      const res = await NativeAds.initialize();
      if (onNativeReady) {
        NativeAds.addListener('nativeAdReady', () => onNativeReady());
      }
      return res;
    } catch (e) {
      console.warn('[ads] init error:', e?.message);
    }
  }
  return { initialized: false, privacyOptionsRequired: false };
}

export async function getPrivacyOptionsRequired() {
  if (isNative && NativeAds) {
    try {
      const res = await NativeAds.getPrivacyStatus();
      return !!res?.required;
    } catch {}
  }
  return false;
}

export async function openPrivacyOptionsForm() {
  if (isNative && NativeAds) {
    try {
      const res = await NativeAds.showPrivacyOptionsForm();
      return !!res?.shown;
    } catch {}
  }
  return false;
}

export async function preloadAllAds() {
  if (isNative && NativeAds) {
    try { await NativeAds.preloadAllAds(); } catch {}
  }
}

export async function suppressAppOpenOnce() {
  if (isNative && NativeAds) {
    try { await NativeAds.suppressAppOpen(); } catch {}
  }
}

export async function setExportingActive(active) {
  if (isNative && NativeAds) {
    try { await NativeAds.setExportingActive({ active: !!active }); } catch {}
  }
}

export async function setOverlaysSuppressed(suppressed) {
  if (isNative && NativeAds) {
    try { await NativeAds.setOverlaysSuppressed({ suppressed: !!suppressed }); } catch {}
  }
}

export async function showBanner(position = 'bottom', topDp = 0, bottomDp = 0) {
  if (isNative && NativeAds) {
    try { await NativeAds.showBanner({ position, topDp, bottomDp }); } catch {}
  }
}

export async function hideBanner() {
  if (isNative && NativeAds) {
    try { await NativeAds.hideBanner(); } catch {}
  }
}

export async function showNativeCard(rectDp) {
  if (isNative && NativeAds) {
    try {
      const res = await NativeAds.showNativeCard(rectDp);
      return !!res?.shown;
    } catch { return false; }
  }
  return false;
}

export async function updateNativeCardPosition(topDp, visible) {
  if (isNative && NativeAds) {
    try { await NativeAds.updateNativeCardPosition({ topDp, visible }); } catch {}
  }
}

export async function hideNativeCard() {
  if (isNative && NativeAds) {
    try { await NativeAds.hideNativeCard(); } catch {}
  }
}

let lastInterstitialMs = 0;
export async function showInterstitial(minGapMs = 90000) {
  if (Date.now() - lastInterstitialMs < minGapMs) return false;
  if (!(await checkOnline())) return false;
  if (isNative && NativeAds) {
    try {
      const res = await NativeAds.showInterstitial();
      if (res?.shown) lastInterstitialMs = Date.now();
      return !!res?.shown;
    } catch { return false; }
  }
  return false;
}

function showWebTestAdModal(title, seconds = 2) {
  return new Promise((resolve) => {
    const bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.style.zIndex = '1500';
    let rem = seconds;
    bd.innerHTML = `
      <div class="modal-card" style="text-align:center;">
        <div style="display:inline-block;background:#FFD600;color:#0D0D0F;font-size:10px;font-weight:900;padding:2px 8px;border-radius:6px;margin-bottom:8px;">
          BROWSER AD PREVIEW
        </div>
        <div class="modal-title" style="color:#FFF;">${title}</div>
        <div class="modal-text">On Android APK, your Live Google AdMob Rewarded Video Ad plays here.</div>
        <div style="font-size:26px;font-weight:800;color:#FFD600;margin:8px 0;" id="webAdCnt">${rem}s</div>
        <div class="modal-actions" style="justify-content:center;">
          <button class="btn-dark" id="webAdCancel">Cancel</button>
          <button class="btn-yellow" id="webAdClaim" disabled>Wait...</button>
        </div>
      </div>`;
    document.body.appendChild(bd);
    const cnt = bd.querySelector('#webAdCnt');
    const claim = bd.querySelector('#webAdClaim');
    const cancel = bd.querySelector('#webAdCancel');

    const timer = setInterval(() => {
      rem--;
      if (rem <= 0) {
        clearInterval(timer);
        cnt.textContent = '✓';
        claim.disabled = false;
        claim.textContent = 'Claim Unlock';
      } else {
        cnt.textContent = `${rem}s`;
      }
    }, 1000);

    claim.onclick = () => { clearInterval(timer); bd.remove(); resolve({ rewarded: true, code: 0 }); };
    cancel.onclick = () => { clearInterval(timer); bd.remove(); resolve({ rewarded: false, code: 0, reason: 'cancelled' }); };
  });
}

export async function showRewardedAd(label = 'Unlock Feature') {
  if (!(await checkOnline())) {
    return { rewarded: false, reason: 'offline', code: -1 };
  }
  if (isNative && NativeAds) {
    try {
      const res = await NativeAds.showRewarded();
      return { rewarded: !!res?.rewarded, reason: res?.reason || '', code: res?.code ?? 0 };
    } catch (e) {
      return { rewarded: false, reason: e?.message || 'ad_error', code: -99 };
    }
  }
  return showWebTestAdModal(label, 2);
}

export async function showRewardedInterstitial(label = 'Start Video Export') {
  if (!(await checkOnline())) {
    return { rewarded: false, reason: 'offline', code: -1 };
  }
  if (isNative && NativeAds) {
    try {
      const res = await NativeAds.showRewardedInterstitial();
      return { rewarded: !!res?.rewarded, reason: res?.reason || '', code: res?.code ?? 0 };
    } catch (e) {
      return { rewarded: false, reason: e?.message || 'ad_error', code: -99 };
    }
  }
  return showWebTestAdModal(label, 2);
}
