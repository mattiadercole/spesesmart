// SpeseSmart Secure Backend for Render
// - Keeps GEMINI_API_KEY 100% server-side (never exposed in iOS .ipa or web bundle)
// - Cryptographically verifies Sign in with Apple & Google Sign-In tokens via official JWKS
// - Issues signed session JWTs & enforces per-user daily AI quotas + burst rate limits
// - Supports RevenueCat webhook for server-side Pro entitlement verification
// - Implements Apple Guideline 5.1.1(v) Account Deletion endpoint

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const app = express();
const PORT = process.env.PORT || 3001;

// ==========================================================
// CONFIGURATION (Set these in Render Environment Variables)
// ==========================================================
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const JWT_SECRET = process.env.JWT_SECRET || 'CHANGE_ME_IN_RENDER_ENV_64_CHARS';
const APPLE_BUNDLE_ID = process.env.APPLE_BUNDLE_ID || 'com.mattiadercole.spesesmart';
const GOOGLE_CLIENT_IDS = (process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_IOS_CLIENT_ID || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
const REVENUECAT_WEBHOOK_SECRET = process.env.REVENUECAT_WEBHOOK_SECRET || '';
const FREE_DAILY_AI_LIMIT = parseInt(process.env.FREE_DAILY_AI_LIMIT || '5', 10);
const PRO_DAILY_AI_LIMIT = parseInt(process.env.PRO_DAILY_AI_LIMIT || '60', 10);
const ALLOW_GUEST_AI = process.env.ALLOW_GUEST_AI === 'true';

const APPLE_JWKS = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));
const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

// In-memory stores (for multi-instance scale, swap to Render PostgreSQL or Redis)
const userProfiles = new Map();       // userId -> { id, provider, email, name, isPro, createdAt }
const dailyQuotaUsage = new Map();    // `${userId}:${YYYY-MM-DD}` -> count
const ipBurstRateLimit = new Map();   // ip -> { count, resetAt }

app.use(helmet());
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'DELETE', 'OPTIONS'] }));
app.use(express.json({ limit: '8mb' })); // Supports receipt image base64 uploads

// ==========================================================
// MIDDLEWARE: BURST IP RATE LIMIT & JWT AUTH
// ==========================================================
function checkIpBurst(req, res, next) {
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon').toString().split(',')[0].trim();
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxBurst = 40;
  const rec = ipBurstRateLimit.get(ip);
  if (!rec || now > rec.resetAt) {
    ipBurstRateLimit.set(ip, { count: 1, resetAt: now + windowMs });
    return next();
  }
  if (rec.count >= maxBurst) {
    return res.status(429).json({ error: 'RATE_LIMITED', message: 'Troppe richieste in poco tempo. Riprova tra qualche minuto.' });
  }
  rec.count += 1;
  next();
}

function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    if (ALLOW_GUEST_AI && req.path === '/api/ai-coach') {
      req.user = { id: `guest_${req.ip}`, provider: 'guest', isPro: false };
      return next();
    }
    return res.status(401).json({ error: 'AUTH_REQUIRED', message: 'Accedi con Apple o Google per utilizzare SpeseSmart AI.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const stored = userProfiles.get(decoded.sub);
    req.user = {
      id: decoded.sub,
      provider: decoded.provider || 'apple',
      email: decoded.email || stored?.email || '',
      name: decoded.name || stored?.name || 'Utente SpeseSmart',
      isPro: Boolean(stored?.isPro ?? decoded.isPro)
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'INVALID_TOKEN', message: 'Sessione scaduta. Effettua nuovamente l\'accesso.' });
  }
}

function issueSessionToken(user) {
  return jwt.sign(
    { sub: user.id, provider: user.provider, email: user.email, name: user.name, isPro: user.isPro },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

function getTodayUTC() {
  return new Date().toISOString().split('T')[0];
}

function getUserQuotaStatus(user) {
  const key = `${user.id}:${getTodayUTC()}`;
  const used = dailyQuotaUsage.get(key) || 0;
  const limit = user.isPro ? PRO_DAILY_AI_LIMIT : FREE_DAILY_AI_LIMIT;
  return { used, limit, remaining: Math.max(0, limit - used), key };
}

// ==========================================================
// HEALTH CHECK
// ==========================================================
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'spesesmart-api',
    aiConfigured: Boolean(GEMINI_API_KEY),
    timestamp: new Date().toISOString()
  });
});

// ==========================================================
// AUTH: SIGN IN WITH APPLE (Cryptographic JWKS Verification)
// ==========================================================
app.post('/api/auth/apple', checkIpBurst, async (req, res) => {
  try {
    const { identityToken, fullName, email } = req.body || {};
    if (!identityToken || typeof identityToken !== 'string') {
      return res.status(400).json({ error: 'MISSING_TOKEN', message: 'Token Apple mancante.' });
    }

    const { payload } = await jwtVerify(identityToken, APPLE_JWKS, {
      issuer: 'https://appleid.apple.com',
      audience: APPLE_BUNDLE_ID
    });

    const userId = `apple_${payload.sub}`;
    const existing = userProfiles.get(userId);
    const user = {
      id: userId,
      provider: 'apple',
      email: payload.email || email || existing?.email || '',
      name: fullName || existing?.name || 'Utente Apple',
      isPro: existing?.isPro || false,
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    userProfiles.set(userId, user);

    const token = issueSessionToken(user);
    const quota = getUserQuotaStatus(user);
    return res.json({ token, user, quota: { used: quota.used, limit: quota.limit, remaining: quota.remaining } });
  } catch (err) {
    console.error('Apple Auth Error:', err.message);
    return res.status(401).json({ error: 'APPLE_AUTH_FAILED', message: 'Verifica Sign in with Apple fallita.' });
  }
});

// ==========================================================
// AUTH: GOOGLE SIGN-IN (Cryptographic JWKS Verification)
// ==========================================================
app.post('/api/auth/google', checkIpBurst, async (req, res) => {
  try {
    const { idToken } = req.body || {};
    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({ error: 'MISSING_TOKEN', message: 'Token Google mancante.' });
    }

    const verifyOpts = {
      issuer: ['https://accounts.google.com', 'accounts.google.com']
    };
    if (GOOGLE_CLIENT_IDS.length > 0) {
      verifyOpts.audience = GOOGLE_CLIENT_IDS;
    }

    const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, verifyOpts);

    const userId = `google_${payload.sub}`;
    const existing = userProfiles.get(userId);
    const user = {
      id: userId,
      provider: 'google',
      email: payload.email || existing?.email || '',
      name: payload.name || existing?.name || 'Utente Google',
      isPro: existing?.isPro || false,
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    userProfiles.set(userId, user);

    const token = issueSessionToken(user);
    const quota = getUserQuotaStatus(user);
    return res.json({ token, user, quota: { used: quota.used, limit: quota.limit, remaining: quota.remaining } });
  } catch (err) {
    console.error('Google Auth Error:', err.message);
    return res.status(401).json({ error: 'GOOGLE_AUTH_FAILED', message: 'Verifica Google Sign-In fallita.' });
  }
});

// ==========================================================
// AUTH: PROFILE & MANDATORY ACCOUNT DELETION (Apple 5.1.1(v))
// ==========================================================
app.get('/api/auth/me', authenticateJWT, (req, res) => {
  const quota = getUserQuotaStatus(req.user);
  res.json({
    user: req.user,
    quota: { used: quota.used, limit: quota.limit, remaining: quota.remaining }
  });
});

app.delete('/api/auth/account', authenticateJWT, (req, res) => {
  const uid = req.user.id;
  userProfiles.delete(uid);
  for (const k of dailyQuotaUsage.keys()) {
    if (k.startsWith(`${uid}:`)) dailyQuotaUsage.delete(k);
  }
  res.json({ ok: true, message: 'Account e dati di sessione eliminati definitivamente.' });
});

// ==========================================================
// REVENUECAT WEBHOOK (Server-Side Pro Status Sync)
// ==========================================================
app.post('/api/webhooks/revenuecat', (req, res) => {
  if (REVENUECAT_WEBHOOK_SECRET) {
    const auth = req.headers.authorization || '';
    if (auth !== `Bearer ${REVENUECAT_WEBHOOK_SECRET}` && auth !== REVENUECAT_WEBHOOK_SECRET) {
      return res.status(401).json({ error: 'UNAUTHORIZED' });
    }
  }

  const event = req.body?.event;
  const appUserId = event?.app_user_id;
  const type = event?.type;

  if (appUserId && userProfiles.has(appUserId)) {
    const profile = userProfiles.get(appUserId);
    if (['INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE', 'UNCANCELLATION'].includes(type)) {
      profile.isPro = true;
    } else if (['EXPIRATION', 'BILLING_ISSUE'].includes(type)) {
      profile.isPro = false;
    }
    userProfiles.set(appUserId, profile);
  }

  res.status(200).json({ received: true });
});

// ==========================================================
// SECURE AI PROXY: GEMINI FLASH CASCADE (Chat + Vision OCR)
// ==========================================================
const SERVER_GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash'];

function extractServerGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) return '';
  const nonThought = parts.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('').trim();
  if (nonThought) return nonThought;
  return parts.filter(p => typeof p.text === 'string').map(p => p.text).join('').trim();
}

async function callServerGemini(apiKey, bodyPayload) {
  for (const model of SERVER_GEMINI_MODELS) {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      }
    );
    if (geminiRes.ok) {
      const data = await geminiRes.json();
      return { ok: true, data, model };
    }
    if (geminiRes.status === 404) continue;
    return { ok: false, status: geminiRes.status };
  }
  return { ok: false, status: 404 };
}

app.post('/api/ai-coach', checkIpBurst, authenticateJWT, async (req, res) => {
  if (!GEMINI_API_KEY) {
    return res.status(503).json({
      error: 'AI_NOT_CONFIGURED',
      message: 'GEMINI_API_KEY non configurata nelle Environment Variables di Render.'
    });
  }

  // Enforce daily per-user quota to protect your funded API balance
  const quota = getUserQuotaStatus(req.user);
  if (quota.used >= quota.limit) {
    return res.status(429).json({
      error: 'DAILY_QUOTA_EXCEEDED',
      message: req.user.isPro
        ? `Hai raggiunto il limite giornaliero di ${quota.limit} richieste AI. Si azzera a mezzanotte.`
        : `Hai esaurito le ${quota.limit} richieste AI giornaliere del piano Free. Passa a Pro per aumentare il limite.`
    });
  }

  try {
    const { action, question, summary, imageBase64, mimeType, categories } = req.body || {};

    if (action === 'chat') {
      if (!question || typeof question !== 'string' || question.length > 500) {
        return res.status(400).json({ error: 'INVALID_QUESTION', message: 'Domanda non valida (max 500 caratteri).' });
      }

      const prompt = [
        'Sei il Consulente Finanziario di SpeseSmart: concreto, chiaro, empatico e diretto.',
        'Rispondi in italiano in massimo 4-5 righe, dando consigli pratici basati esclusivamente sui numeri forniti.',
        'Non inventare dati non presenti nel riepilogo.',
        `Riepilogo anonimo utente: ${JSON.stringify(summary || {})}`,
        `Domanda utente: "${question}"`
      ].join('\n');

      const geminiResult = await callServerGemini(GEMINI_API_KEY, {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.45, maxOutputTokens: 1024 }
      });

      if (!geminiResult.ok) {
        return res.status(502).json({ error: 'UPSTREAM_ERROR', message: 'Errore temporaneo del servizio Gemini AI.' });
      }

      const text = extractServerGeminiText(geminiResult.data);
      if (!text) return res.status(502).json({ error: 'EMPTY_RESPONSE' });

      dailyQuotaUsage.set(quota.key, quota.used + 1);
      return res.status(200).json({
        text,
        source: `SpeseSmart Cloud AI (${geminiResult.model})`,
        quotaRemaining: Math.max(0, quota.limit - (quota.used + 1))
      });
    }

    if (action === 'receipt') {
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        return res.status(400).json({ error: 'MISSING_IMAGE', message: 'Immagine scontrino mancante.' });
      }

      const allowedCats = Array.isArray(categories) && categories.length > 0
        ? categories.join(', ')
        : 'Cibo & Spesa, Ristoranti & Bar, Casa & Utenze, Trasporti, Svago & Hobby, Salute & Cura, Shopping, Altro';

      const ocrPrompt = `Analizza questa immagine di uno scontrino o ricevuta fiscale.
Estrai esclusivamente un oggetto JSON valido con questa struttura esatta (senza markdown o testo extra):
{
  "merchant": "Nome del negozio o esercente (breve)",
  "amount": 12.50,
  "date": "YYYY-MM-DD",
  "category": "Una delle seguenti categorie: ${allowedCats}"
}
Se la data non è leggibile usa la data odierna. L'importo deve essere un numero decimale con il punto.`;

      const geminiResult = await callServerGemini(GEMINI_API_KEY, {
        contents: [{
          parts: [
            { text: ocrPrompt },
            { inlineData: { mimeType: mimeType || 'image/jpeg', data: imageBase64 } }
          ]
        }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 1024, responseMimeType: 'application/json' }
      });

      if (!geminiResult.ok) {
        return res.status(502).json({ error: 'UPSTREAM_OCR_ERROR', message: 'Errore temporaneo OCR.' });
      }

      const rawJson = extractServerGeminiText(geminiResult.data) || '{}';
      const parsed = JSON.parse(rawJson.replace(/```json|```/g, '').trim());

      dailyQuotaUsage.set(quota.key, quota.used + 1);
      return res.status(200).json({
        merchant: parsed.merchant || 'Scontrino Scansionato',
        amount: parseFloat(parsed.amount) || 0,
        date: parsed.date || getTodayUTC(),
        category: parsed.category || 'Altro',
        source: `SpeseSmart Vision OCR (${geminiResult.model})`,
        quotaRemaining: Math.max(0, quota.limit - (quota.used + 1))
      });
    }

    return res.status(400).json({ error: 'UNSUPPORTED_ACTION', message: 'Azione non supportata.' });
  } catch (err) {
    console.error('AI Proxy Error:', err);
    return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Errore interno del server AI.' });
  }
});

app.listen(PORT, () => {
  console.log(`SpeseSmart API server listening on port ${PORT}`);
});
