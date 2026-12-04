// Patches generated ios/App/App/Info.plist and App.entitlements for App Store compliance
// Adds Italian privacy usage descriptions (Camera, Photos, Mic, Speech), Google URL Scheme, and Sign in with Apple entitlement.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const IOS_APP_DIR = path.join(ROOT, 'ios', 'App', 'App');
const PLIST_PATH = path.join(IOS_APP_DIR, 'Info.plist');
const ENTITLEMENTS_PATH = path.join(IOS_APP_DIR, 'App.entitlements');

if (!fs.existsSync(PLIST_PATH)) {
  console.log('ℹ️ ios/App/App/Info.plist not found yet (run npx cap add ios first).');
  process.exit(0);
}

let plist = fs.readFileSync(PLIST_PATH, 'utf8');

const entries = [
  ['NSCameraUsageDescription', 'SpeseSmart usa la fotocamera per scansionare gli scontrini e registrare automaticamente le spese.'],
  ['NSPhotoLibraryUsageDescription', 'SpeseSmart accede alla libreria foto per importare scontrini salvati in galleria.'],
  ['NSMicrophoneUsageDescription', 'SpeseSmart usa il microfono per permetterti di parlare vocalmente con il Consulente Finanziario.'],
  ['NSSpeechRecognitionUsageDescription', 'SpeseSmart usa il riconoscimento vocale per trascrivere le tue domande al Consulente Finanziario.'],
  ['ITSAppUsesNonExemptEncryption', false]
];

for (const [key, val] of entries) {
  if (!plist.includes(`<key>${key}</key>`)) {
    const snippet = typeof val === 'boolean'
      ? `\t<key>${key}</key>\n\t<${val ? 'true' : 'false'}/>\n`
      : `\t<key>${key}</key>\n\t<string>${val}</string>\n`;
    plist = plist.replace('</dict>\n</plist>', `${snippet}</dict>\n</plist>`);
  }
}

// Add Google Reversed Client ID URL scheme if provided
const googleReversedScheme = process.env.GOOGLE_REVERSED_CLIENT_ID || '';
if (googleReversedScheme && !plist.includes(googleReversedScheme)) {
  const urlTypesSnippet = `\t<key>CFBundleURLTypes</key>\n\t<array>\n\t\t<dict>\n\t\t\t<key>CFBundleURLSchemes</key>\n\t\t\t<array>\n\t\t\t\t<string>${googleReversedScheme}</string>\n\t\t\t</array>\n\t\t</dict>\n\t</array>\n`;
  plist = plist.replace('</dict>\n</plist>', `${urlTypesSnippet}</dict>\n</plist>`);
}

// Add iCloud Documents container visibility in iOS Files app
if (!plist.includes('<key>NSUbiquitousContainers</key>')) {
  const icloudSnippet = `\t<key>NSUbiquitousContainers</key>\n\t<dict>\n\t\t<key>iCloud.com.mattiadercole.spesesmart</key>\n\t\t<dict>\n\t\t\t<key>NSUbiquitousContainerIsDocumentScopePublic</key>\n\t\t\t<true/>\n\t\t\t<key>NSUbiquitousContainerName</key>\n\t\t\t<string>SpeseSmart</string>\n\t\t\t<key>NSUbiquitousContainerSupportedFolderLevels</key>\n\t\t\t<string>Any</string>\n\t\t</dict>\n\t</dict>\n`;
  plist = plist.replace('</dict>\n</plist>', `${icloudSnippet}</dict>\n</plist>`);
}

fs.writeFileSync(PLIST_PATH, plist, 'utf8');
console.log('✅ Patched Info.plist with App Store privacy descriptions & iCloud Documents.');

// Write App.entitlements with Sign in with Apple + iCloud Drive Documents
const entitlementsXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>com.apple.developer.applesignin</key>
\t<array>
\t\t<string>Default</string>
\t</array>
\t<key>com.apple.developer.icloud-services</key>
\t<array>
\t\t<string>CloudDocuments</string>
\t</array>
\t<key>com.apple.developer.icloud-container-identifiers</key>
\t<array>
\t\t<string>iCloud.com.mattiadercole.spesesmart</string>
\t</array>
</dict>
</plist>
`;

fs.writeFileSync(ENTITLEMENTS_PATH, entitlementsXml, 'utf8');
console.log('✅ Wrote App.entitlements with Sign in with Apple & iCloud Drive.');
