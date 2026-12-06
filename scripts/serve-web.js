const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ICONS_DIR = path.join(ROOT, 'icons');
const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_ROOT_FILES = new Set([
  'index.html',
  'app.js',
  'ai-planner.js',
  'google-drive.js',
  'native-bridge.js',
  'sw.js',
  'manifest.json',
  'privacy.html',
  'terms.html',
  'favicon.png',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png'
]);

const BLOCKED_PREFIXES = new Set([
  'server',
  'scripts',
  'android',
  'android-native',
  'ios',
  'node_modules',
  'dist',
  'www',
  'api'
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

function sendNotFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
}

function sendFile(res, filePath, method) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      sendNotFound(res);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const base = path.basename(filePath);
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isDynamicAsset = ext === '.html' || ext === '.js' || base === 'sw.js' || base === 'manifest.json';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': isDynamicAsset ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    });

    if (method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) sendNotFound(res);
      else res.destroy();
    });
    stream.pipe(res);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let rawPath;
  try {
    rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch (_) {
    sendNotFound(res);
    return;
  }

  if (rawPath.includes('\0') || rawPath.includes('..')) {
    sendNotFound(res);
    return;
  }

  const rel = rawPath.replace(/^\/+/, '');

  if (rel === 'healthz') {
    const body = JSON.stringify({ ok: true, service: 'spesesmart-web' });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-cache'
    });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }

  if (rel === '') {
    sendFile(res, path.join(ROOT, 'index.html'), req.method);
    return;
  }

  if (ALLOWED_ROOT_FILES.has(rel)) {
    sendFile(res, path.join(ROOT, rel), req.method);
    return;
  }

  if (rel.startsWith('icons/') && !rel.slice(6).includes('/')) {
    const iconFile = path.resolve(ICONS_DIR, rel.slice(6));
    if (iconFile.startsWith(ICONS_DIR + path.sep)) {
      sendFile(res, iconFile, req.method);
      return;
    }
    sendNotFound(res);
    return;
  }

  const firstSeg = rel.split('/')[0];
  if (firstSeg.startsWith('.') || BLOCKED_PREFIXES.has(firstSeg) || path.basename(rel).includes('.')) {
    sendNotFound(res);
    return;
  }

  // Fallback for extensionless client routes
  sendFile(res, path.join(ROOT, 'index.html'), req.method);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`SpeseSmart web server listening on http://0.0.0.0:${PORT}`);
});
