// Configures generated Capacitor Android project:
// 1. Copies native plugins (PaymentNotificationListenerService, PaymentNotificationPlugin, NativeVoicePlugin)
// 2. Registers plugins in MainActivity.java before super.onCreate()
// 3. Patches AndroidManifest.xml (Permissions, NotificationListenerService, Speech query)
// 4. Pins compileSdkVersion=35 & targetSdkVersion=34 (avoids Android 15 forced edge-to-edge overlap)
// 5. Applies Obsidian dark system bar theme & generates adaptive launcher icons from icon-512.png

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const ANDROID_DIR = path.join(ROOT, 'android');
const APP_DIR = path.join(ANDROID_DIR, 'app');
const JAVA_DST_DIR = path.join(APP_DIR, 'src', 'main', 'java', 'com', 'mattiadercole', 'spesesmart');
const JAVA_SRC_DIR = path.join(ROOT, 'android-native', 'java', 'com', 'mattiadercole', 'spesesmart');
const MANIFEST_PATH = path.join(APP_DIR, 'src', 'main', 'AndroidManifest.xml');
const VARS_GRADLE_PATH = path.join(ANDROID_DIR, 'variables.gradle');
const ROOT_BUILD_GRADLE_PATH = path.join(ANDROID_DIR, 'build.gradle');
const APP_BUILD_GRADLE_PATH = path.join(APP_DIR, 'build.gradle');
const SOCIAL_LOGIN_GRADLE_PROPS = path.join(ROOT, 'node_modules', '@capgo', 'capacitor-social-login', 'android', 'gradle.properties');
const RES_DIR = path.join(APP_DIR, 'src', 'main', 'res');

if (!fs.existsSync(ANDROID_DIR)) {
  console.error('❌ android/ directory not found. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Copy Java native files
fs.mkdirSync(JAVA_DST_DIR, { recursive: true });
for (const file of fs.readdirSync(JAVA_SRC_DIR)) {
  if (file.endsWith('.java')) {
    fs.copyFileSync(path.join(JAVA_SRC_DIR, file), path.join(JAVA_DST_DIR, file));
  }
}
console.log('✅ Copied native Android Java plugins.');

// 2. Write MainActivity.java registering custom plugins and forwarding Google OAuth scope results for SocialLogin
const mainActivityJava = `package com.mattiadercole.spesesmart;

import android.content.Intent;
import android.os.Bundle;
import android.util.Log;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginHandle;
import ee.forgr.capacitor.social.login.GoogleProvider;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;
import ee.forgr.capacitor.social.login.SocialLoginPlugin;

public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PaymentNotificationPlugin.class);
        registerPlugin(NativeVoicePlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);

        if (requestCode >= GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MIN && requestCode < GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MAX) {
            PluginHandle pluginHandle = getBridge().getPlugin("SocialLogin");
            if (pluginHandle == null) {
                Log.i("Google Activity Result", "SocialLogin login handle is null");
                return;
            }
            Plugin plugin = pluginHandle.getInstance();
            if (!(plugin instanceof SocialLoginPlugin)) {
                Log.i("Google Activity Result", "SocialLogin plugin instance is not SocialLoginPlugin");
                return;
            }
            ((SocialLoginPlugin) plugin).handleGoogleLoginIntent(requestCode, data);
        }
    }

    @Override
    public void IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {
        // Required marker method by @capgo/capacitor-social-login for Google custom scopes (drive.file)
    }
}
`;
fs.writeFileSync(path.join(JAVA_DST_DIR, 'MainActivity.java'), mainActivityJava, 'utf8');
console.log('✅ Registered plugins & ModifiedMainActivityForSocialLoginPlugin in MainActivity.java.');

// 3. Patch AndroidManifest.xml
if (fs.existsSync(MANIFEST_PATH)) {
  let manifest = fs.readFileSync(MANIFEST_PATH, 'utf8');

  const requiredPermissions = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.CAMERA',
    'android.permission.RECORD_AUDIO',
    'android.permission.MODIFY_AUDIO_SETTINGS'
  ];

  for (const perm of requiredPermissions) {
    if (!manifest.includes(perm)) {
      manifest = manifest.replace(
        '</manifest>',
        `    <uses-permission android:name="${perm}" />\n</manifest>`
      );
    }
  }

  // Add Speech Recognition <queries> for Android 11+
  if (!manifest.includes('android.speech.RecognitionService')) {
    const queriesXml = `    <queries>\n        <intent>\n            <action android:name="android.speech.RecognitionService" />\n        </intent>\n    </queries>\n</manifest>`;
    manifest = manifest.replace('</manifest>', queriesXml);
  }

  // Add NotificationListenerService inside <application>
  if (!manifest.includes('PaymentNotificationListenerService')) {
    const serviceXml = `
        <service
            android:name=".PaymentNotificationListenerService"
            android:label="SpeseSmart Pagamenti Automatici"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    </application>`;
    manifest = manifest.replace('</application>', serviceXml);
  }

  fs.writeFileSync(MANIFEST_PATH, manifest, 'utf8');
  console.log('✅ Patched AndroidManifest.xml with permissions, RecognitionService query & NotificationListenerService.');
}

// 4. Pin compileSdkVersion=35 and targetSdkVersion=34 in variables.gradle
if (fs.existsSync(VARS_GRADLE_PATH)) {
  let varsGradle = fs.readFileSync(VARS_GRADLE_PATH, 'utf8');
  varsGradle = varsGradle.replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 35');
  varsGradle = varsGradle.replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 34');
  fs.writeFileSync(VARS_GRADLE_PATH, varsGradle, 'utf8');
  console.log('✅ Pinned compileSdkVersion=35 and targetSdkVersion=34 in variables.gradle.');
}

// 4b. Android-only SocialLogin provider override (keep Google active, exclude Apple/Facebook/Twitter without modifying shared iOS capacitor.config.json)
if (fs.existsSync(path.dirname(SOCIAL_LOGIN_GRADLE_PROPS))) {
  const androidSocialProps = [
    '# SocialLogin Provider Dependencies (Android-only override by configure-android.js)',
    'socialLogin.google.include=true',
    'socialLogin.google.dependencyType=implementation',
    'socialLogin.facebook.include=false',
    'socialLogin.facebook.dependencyType=compileOnly',
    'socialLogin.apple.include=false',
    'socialLogin.apple.dependencyType=compileOnly',
    'socialLogin.twitter.include=false',
    'socialLogin.twitter.dependencyType=compileOnly',
    ''
  ].join('\n');
  fs.writeFileSync(SOCIAL_LOGIN_GRADLE_PROPS, androidSocialProps, 'utf8');
  console.log('✅ Configured @capgo/capacitor-social-login Android dependencies (Google only).');
}

// 4c. Force androidx.browser:browser:1.8.0 in android/build.gradle so compileOnly/transitive refs never resolve 1.9.0 (which requires AGP 8.9.1 & compileSdk 36)
if (fs.existsSync(ROOT_BUILD_GRADLE_PATH)) {
  let rootBuildGradle = fs.readFileSync(ROOT_BUILD_GRADLE_PATH, 'utf8');
  if (!rootBuildGradle.includes("force 'androidx.browser:browser:1.8.0'")) {
    rootBuildGradle = rootBuildGradle.replace(
      /(allprojects\s*\{\s*repositories\s*\{[\s\S]*?\n\s*\}\s*\n)\}/,
      `$1    configurations.all {\n        resolutionStrategy {\n            force 'androidx.browser:browser:1.8.0'\n        }\n    }\n}`
    );
    if (!rootBuildGradle.includes("force 'androidx.browser:browser:1.8.0'")) {
      console.error('❌ Failed to inject androidx.browser:browser:1.8.0 resolutionStrategy into android/build.gradle.');
      process.exit(1);
    }
    fs.writeFileSync(ROOT_BUILD_GRADLE_PATH, rootBuildGradle, 'utf8');
    console.log('✅ Pinned androidx.browser:browser:1.8.0 in android/build.gradle.');
  }
}

// 4d. Set versionCode 310 & versionName "3.1.0-beta" in android/app/build.gradle
if (fs.existsSync(APP_BUILD_GRADLE_PATH)) {
  let appGradle = fs.readFileSync(APP_BUILD_GRADLE_PATH, 'utf8');
  appGradle = appGradle.replace(/versionCode\s+\d+/, 'versionCode 310');
  appGradle = appGradle.replace(/versionName\s+"[^"]+"/, 'versionName "3.1.0-beta"');
  fs.writeFileSync(APP_BUILD_GRADLE_PATH, appGradle, 'utf8');
  console.log('✅ Set versionCode=310 & versionName="3.1.0-beta" in android/app/build.gradle.');
}

// 5. Apply Obsidian dark system bars theme
const valuesDir = path.join(RES_DIR, 'values');
fs.mkdirSync(valuesDir, { recursive: true });

const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#10B981</color>
    <color name="colorPrimaryDark">#050608</color>
    <color name="colorAccent">#10B981</color>
</resources>
`;
fs.writeFileSync(path.join(valuesDir, 'colors.xml'), colorsXml, 'utf8');

const icLauncherBgXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#050608</color>
</resources>
`;
fs.writeFileSync(path.join(valuesDir, 'ic_launcher_background.xml'), icLauncherBgXml, 'utf8');

const stylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">@color/colorPrimaryDark</item>
        <item name="android:statusBarColor">@color/colorPrimaryDark</item>
        <item name="android:navigationBarColor">@color/colorPrimaryDark</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="android:statusBarColor">@color/colorPrimaryDark</item>
        <item name="android:navigationBarColor">@color/colorPrimaryDark</item>
    </style>
</resources>
`;
fs.writeFileSync(path.join(valuesDir, 'styles.xml'), stylesXml, 'utf8');
console.log('✅ Updated Android styles.xml and colors.xml for Obsidian Precision theme.');

// 6. Generate Android launcher & adaptive foreground icons from icon-512.png using Python Pillow
const iconSrc = fs.existsSync(path.join(ROOT, 'icons', 'icon-512.png'))
  ? path.join(ROOT, 'icons', 'icon-512.png')
  : path.join(ROOT, 'icon-512.png');

if (fs.existsSync(iconSrc)) {
  const pyScript = `
import os
from PIL import Image, ImageDraw

src = Image.open(${JSON.stringify(iconSrc)}).convert("RGBA")
res_dir = ${JSON.stringify(RES_DIR)}

densities = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

fg_densities = {
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}

for folder, size in densities.items():
    out_dir = os.path.join(res_dir, folder)
    os.makedirs(out_dir, exist_ok=True)
    resized = src.resize((size, size), Image.Resampling.LANCZOS)
    resized.save(os.path.join(out_dir, "ic_launcher.png"), "PNG")

    # Round icon mask
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size - 1, size - 1), fill=255)
    round_img = Image.new("RGBA", (size, size), (5, 6, 8, 255))
    round_img.paste(resized, (0, 0), mask)
    round_img.save(os.path.join(out_dir, "ic_launcher_round.png"), "PNG")

for folder, fg_size in fg_densities.items():
    out_dir = os.path.join(res_dir, folder)
    os.makedirs(out_dir, exist_ok=True)
    canvas = Image.new("RGBA", (fg_size, fg_size), (0, 0, 0, 0))
    inner = int(fg_size * 0.64)
    offset = (fg_size - inner) // 2
    resized_inner = src.resize((inner, inner), Image.Resampling.LANCZOS)
    canvas.paste(resized_inner, (offset, offset), resized_inner)
    canvas.save(os.path.join(out_dir, "ic_launcher_foreground.png"), "PNG")

print("Icons generated")
`;
  try {
    execFileSync('python3', ['-c', pyScript], { stdio: 'inherit' });
    console.log('✅ Generated Android adaptive & launcher icons from icon-512.png.');
  } catch (err) {
    console.warn('⚠️ Icon generation skipped (Pillow not available):', err.message);
  }
}
