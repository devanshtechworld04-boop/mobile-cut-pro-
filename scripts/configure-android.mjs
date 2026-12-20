import fs from 'node:fs';
import path from 'node:path';

const PKG_PATH = 'android/app/src/main/java/com/dystoffline/mobilecutpro';
const MANIFEST_PATH = 'android/app/src/main/AndroidManifest.xml';
const GRADLE_PATH = 'android/app/build.gradle';
const VARS_PATH = 'android/variables.gradle';

const ADMOB_APP_ID = process.env.ADMOB_APP_ID || 'ca-app-pub-1635608292099840~2514062121';
const TARGET_SDK = process.env.TARGET_SDK || '35';

fs.mkdirSync(PKG_PATH, { recursive: true });
for (const file of ['MainActivity.java', 'GallerySaverPlugin.java', 'MobileCutAdsPlugin.java']) {
  const srcFile = path.join('native', file);
  const dstFile = path.join(PKG_PATH, file);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, dstFile);
  } else if (!fs.existsSync(dstFile) && file === 'MainActivity.java') {
    fs.writeFileSync(
      dstFile,
      `package com.dystoffline.mobilecutpro;\n\nimport com.getcapacitor.BridgeActivity;\n\npublic class MainActivity extends BridgeActivity {}\n`,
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
  const permissions = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.RECORD_AUDIO',
    'android.permission.READ_MEDIA_VIDEO',
    'com.google.android.gms.permission.AD_ID',
    '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
    '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />',
  ];

  for (const p of permissions) {
    if (p.startsWith('<')) {
      const nameMatch = p.match(/android:name="([^"]+)"/)?.[1];
      if (nameMatch && !manifest.includes(nameMatch)) {
        manifest = manifest.replace('</manifest>', `    ${p}\n</manifest>`);
      }
    } else if (!manifest.includes(p)) {
      manifest = manifest.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`);
    }
  }

  if (!manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
    const meta = `
        <meta-data
            android:name="com.google.android.gms.ads.APPLICATION_ID"
            android:value="${ADMOB_APP_ID}" />
        <meta-data
            android:name="com.google.android.gms.ads.flag.OPTIMIZE_INITIALIZATION"
            android:value="true" />
        <meta-data
            android:name="com.google.android.gms.ads.flag.OPTIMIZE_AD_LOADING"
            android:value="true" />
`;
    manifest = manifest.replace('</application>', `${meta}    </application>`);
  }

  if (!manifest.includes('android:requestLegacyExternalStorage')) {
    manifest = manifest.replace(/<application\b/, '<application android:requestLegacyExternalStorage="true"');
  }
  if (!manifest.includes('android:usesCleartextTraffic')) {
    manifest = manifest.replace(/<application\b/, '<application android:usesCleartextTraffic="false"');
  }
  manifest = manifest.replace(
    /<activity([^>]*android:name="\.MainActivity"[^>]*)>/,
    (m, attrs) => (attrs.includes('android:screenOrientation') ? m : `<activity${attrs} android:screenOrientation="portrait">`)
  );
  fs.writeFileSync(MANIFEST_PATH, manifest, 'utf8');
}

if (fs.existsSync(GRADLE_PATH)) {
  let gradle = fs.readFileSync(GRADLE_PATH, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 5');
  gradle = gradle.replace(/versionName\s+"[^"]+"/, 'versionName "3.2.0"');
  if (!gradle.includes('play-services-ads')) {
    gradle = gradle.replace(
      /dependencies\s*\{/,
      `dependencies {\n    implementation 'com.google.android.gms:play-services-ads:23.3.0'\n    implementation 'com.google.android.ump:user-messaging-platform:3.0.0'\n`
    );
  }
  if (!gradle.includes('multiDexEnabled')) {
    gradle = gradle.replace(/defaultConfig\s*\{/, `defaultConfig {\n        multiDexEnabled true\n`);
  }
  fs.writeFileSync(GRADLE_PATH, gradle, 'utf8');
}

const resDir = 'android/app/src/main/res';
const iconSrc = 'assets/icon';
if (fs.existsSync(iconSrc)) {
  const bgPath = path.join(resDir, 'values/ic_launcher_background.xml');
  fs.mkdirSync(path.dirname(bgPath), { recursive: true });
  fs.writeFileSync(
    bgPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0D0D0F</color>\n</resources>\n`,
    'utf8'
  );

  for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
    const targetDir = path.join(resDir, `mipmap-${d}`);
    fs.mkdirSync(targetDir, { recursive: true });
    for (const [srcName, dstName] of [
      [`ic_launcher_${d}.png`, 'ic_launcher.png'],
      [`ic_launcher_round_${d}.png`, 'ic_launcher_round.png'],
      ['ic_launcher_foreground.png', 'ic_launcher_foreground.png'],
    ]) {
      const s = path.join(iconSrc, srcName);
      if (fs.existsSync(s)) fs.copyFileSync(s, path.join(targetDir, dstName));
    }
  }
}

console.log('[configure-android] Completed for v3.2.0 (versionCode 5)');
