import fs from 'node:fs';
import path from 'node:path';

const ADMOB_IDS = {
  appId: 'ca-app-pub-1635608292099840~2514062121',
  appOpen: 'ca-app-pub-1635608292099840/2004081186',
  banner: 'ca-app-pub-1635608292099840/2397290868',
  interstitial: 'ca-app-pub-1635608292099840/7458045858',
  nativeAdvanced: 'ca-app-pub-1635608292099840/6030956107',
  rewarded: 'ca-app-pub-1635608292099840/3245010669',
  rewardedInterstitial: 'ca-app-pub-1635608292099840/4442542261',
};

// 1. Write a clean JS config module for app/services
fs.mkdirSync('src/config', { recursive: true });
fs.writeFileSync(
  'src/config/admob.js',
  `export const ADMOB_LIVE_IDS = ${JSON.stringify(ADMOB_IDS, null, 2)};\n`,
  'utf8'
);

// 2. Patch test AdMob IDs in JS/TS/JSON/Java/XML files if present
const testAppId = 'ca-app-pub-3940256099942544~3347511713';
const testRewardedId = 'ca-app-pub-3940256099942544/5224354917';
const testBannerId = 'ca-app-pub-3940256099942544/6300978111';
const testInterstitialId = 'ca-app-pub-3940256099942544/1033173712';

const targets = [
  'src/services/ads.js',
  'native/MobileCutAdsPlugin.java',
  'capacitor.config.json',
];

for (const rel of targets) {
  if (!fs.existsSync(rel)) continue;
  let content = fs.readFileSync(rel, 'utf8');
  content = content
    .replaceAll(testAppId, ADMOB_IDS.appId)
    .replaceAll(testRewardedId, ADMOB_IDS.rewarded)
    .replaceAll(testBannerId, ADMOB_IDS.banner)
    .replaceAll(testInterstitialId, ADMOB_IDS.interstitial);
  fs.writeFileSync(rel, content, 'utf8');
}

// 3. Patch AndroidManifest.xml if android folder exists
const manifestPath = 'android/app/src/main/AndroidManifest.xml';
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (/android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"/.test(manifest)) {
    manifest = manifest.replace(
      /(<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value=")[^"]*(")/,
      `$1${ADMOB_IDS.appId}$2`
    );
  } else {
    manifest = manifest.replace(
      '</application>',
      `\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${ADMOB_IDS.appId}" />\n    </application>`
    );
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

// 4. Also copy native/MobileCutAdsPlugin.java into android app java source if present
const nativePlugin = 'native/MobileCutAdsPlugin.java';
const javaRoot = 'android/app/src/main/java';
if (fs.existsSync(nativePlugin) && fs.existsSync(javaRoot)) {
  const findMainActivity = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const found = findMainActivity(full);
        if (found) return found;
      } else if (entry.name === 'MainActivity.java') {
        return full;
      }
    }
    return null;
  };
  const mainActivityPath = findMainActivity(javaRoot);
  if (mainActivityPath) {
    let pluginCode = fs.readFileSync(nativePlugin, 'utf8')
      .replaceAll(testAppId, ADMOB_IDS.appId)
      .replaceAll(testRewardedId, ADMOB_IDS.rewarded)
      .replaceAll(testBannerId, ADMOB_IDS.banner)
      .replaceAll(testInterstitialId, ADMOB_IDS.interstitial);
    const dest = path.join(path.dirname(mainActivityPath), 'MobileCutAdsPlugin.java');
    fs.writeFileSync(dest, pluginCode, 'utf8');
  }
}

console.log('[admob-live] Applied live App ID and all 6 ad units.');
