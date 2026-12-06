// Copies web frontend files into ./www for Capacitor iOS & Android bundling
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WWW = path.join(ROOT, 'www');

const FILES_TO_COPY = [
  'index.html',
  'app.js',
  'ai-planner.js',
  'google-drive.js',
  'native-bridge.js',
  'manifest.json',
  'sw.js',
  'privacy.html',
  'terms.html',
  'apple-touch-icon.png',
  'favicon.png',
  'icon-192.png',
  'icon-512.png'
];

const DIRS_TO_COPY = ['icons'];

if (fs.existsSync(WWW)) {
  fs.rmSync(WWW, { recursive: true, force: true });
}
fs.mkdirSync(WWW, { recursive: true });

for (const file of FILES_TO_COPY) {
  const src = path.join(ROOT, file);
  const dst = path.join(WWW, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
  }
}

for (const dir of DIRS_TO_COPY) {
  const src = path.join(ROOT, dir);
  const dst = path.join(WWW, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dst, { recursive: true });
  }
}

// Optionally inject public runtime config from CI environment into www/native-bridge.js
const bridgePath = path.join(WWW, 'native-bridge.js');
if (fs.existsSync(bridgePath)) {
  let content = fs.readFileSync(bridgePath, 'utf8');
  if (process.env.RENDER_API_URL) {
    content = content.replace(/__RENDER_API_URL__/g, process.env.RENDER_API_URL);
  }
  if (process.env.GOOGLE_IOS_CLIENT_ID) {
    content = content.replace(/__GOOGLE_IOS_CLIENT_ID__/g, process.env.GOOGLE_IOS_CLIENT_ID);
  }
  if (process.env.GOOGLE_WEB_CLIENT_ID) {
    content = content.replace(/__GOOGLE_WEB_CLIENT_ID__/g, process.env.GOOGLE_WEB_CLIENT_ID);
  }
  if (process.env.REVENUECAT_IOS_KEY) {
    content = content.replace(/__REVENUECAT_IOS_KEY__/g, process.env.REVENUECAT_IOS_KEY);
  }
  fs.writeFileSync(bridgePath, content, 'utf8');
}

console.log('✅ Web bundle built into ./www');
