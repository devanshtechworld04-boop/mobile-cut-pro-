import fs from 'node:fs';
import path from 'node:path';

const PKG_PATH = 'android/app/src/main/java/com/dystoffline/mobilecutpro';
const MANIFEST_PATH = 'android/app/src/main/AndroidManifest.xml';
const GRADLE_PATH = 'android/app/build.gradle';
const VARS_PATH = 'android/variables.gradle';

const ADMOB_APP_ID = process.env.ADMOB_APP_ID || 'ca-app-pub-3940256099942544~3347511713';
const TARGET_SDK = process.env.TARGET_SDK || '35';

if (!fs.existsSync('android')) {
  console.log('[configure-android] android/ not present yet, skipping.');
  process.exit(0);
}

fs.mkdirSync(PKG_PATH, { recursive: true });
for (const file of ['MainActivity.java', 'GallerySaverPlugin.java', 'MobileCutAdsPlugin.java']) {
  const srcFile = path.join('native', file);
  const dstFile = path.join(PKG_PATH, file);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, dstFile);
  } else if (!fs.existsSync(dstFile) && file === 'MainActivity.java') {
    fs.writeFileSync(
      dstFile,
      'package com.dystoffline.mobilecutpro;\n\nimport com.getcapacitor.BridgeActivity;\n\npublic class MainActivity extends BridgeActivity {}\n',
      'utf8'
    );
  }
}

if (fs.existsSync(VARS_PATH)) {
  let vars = fs.readFileSync(VARS_PATH, 'utf8');
  vars = vars.replace(/compileSdkVersion\s*=\s*\d+/, `compileSdkVersion = ${TARGET_SDK}`);
  vars = vars.replace(/targetSdkVersion\s*=\s*\d+/, `targetSdkVersion = ${TARGET_SDK}`);
  fs.writeFileSync(VARS_PATH, vars, 'utf8');
}

if (fs.existsSync(MANIFEST_PATH)) {
  let manifest = fs.readFileSync(MANIFEST_PATH, 'utf8');
  const perms = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.RECORD_AUDIO',
    'android.permission.READ_MEDIA_VIDEO',
    'com.google.android.gms.permission.AD_ID',
  ];
  for (const p of perms) {
    if (!manifest.includes(p)) {
      manifest = manifest.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`);
    }
  }
  if (/android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"/.test(manifest)) {
    manifest = manifest.replace(
      /(<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value=")[^"]*(")/,
      `$1${ADMOB_APP_ID}$2`
    );
  } else {
    manifest = manifest.replace(
      '</application>',
      `\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${ADMOB_APP_ID}" />\n    </application>`
    );
  }
  fs.writeFileSync(MANIFEST_PATH, manifest, 'utf8');
}

if (fs.existsSync(GRADLE_PATH)) {
  let gradle = fs.readFileSync(GRADLE_PATH, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 5');
  gradle = gradle.replace(/versionName\s+"[^"]+"/, 'versionName "3.2.0"');
  fs.writeFileSync(GRADLE_PATH, gradle, 'utf8');
}

console.log('[configure-android] Applied v3.2.0 (versionCode 5) + Test AdMob ID.');
