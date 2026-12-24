// SpeseSmart Secure Backend for Render
// - Phase 1 (Free Validation): Cloud AI paused by default (PHASE1_CLOUD_AI_ENABLED=false)
// - Keeps GEMINI_API_KEY 100% server-side (never exposed in iOS .ipa, Android .apk, or web bundle)
// - Cryptographically verifies Sign in with Apple & Google Sign-In tokens via official JWKS
// - Issues signed session JWTs & enforces tier-aware daily + monthly AI/OCR quotas (free, pro, lifetime)
// - Tracks estimated token & cost telemetry per user/month for Phase 2 margin validation
// - Supports RevenueCat webhook (fail-closed) for future server-side Pro/Lifetime entitlement sync
// - Implements Apple Guideline 5.1.1(v) Account Deletion endpoint
//
// ROADMAP / PHASE 2 BLOCKER:
// Before opening Phase 2 paid subscriptions or Lifetime plans, migrate `storageAdapter`
// below from in-memory Maps to persistent storage (Render PostgreSQL or Redis) so user
// entitlements, monthly quotas, telemetry, and deletion records survive restarts/scaling.

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const app = express();
const PORT = process.env.PORT || 3001;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// ==========================================================
// CONFIGURATION (Set these in Render Environment Variables)
// ==========================================================
const PHASE1_CLOUD_AI_ENABLED = process.env.PHASE1_CLOUD_AI_ENABLED === 'true';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const JWT_SECRET = process.env.JWT_SECRET || '';
const DEFAULT_DEV_JWT_SECRET = 'DEV_ONLY_UNSAFE_JWT_SECRET_DO_NOT_USE_IN_PROD';
const ACTIVE_JWT_SECRET = JWT_SECRET || (IS_PRODUCTION ? '' : DEFAULT_DEV_JWT_SECRET);

if (IS_PRODUCTION && (!ACTIVE_JWT_SECRET || ACTIVE_JWT_SECRET === 'CHANGE_ME_IN_RENDER_ENV_64_CHARS')) {
  console.error('FATAL: JWT_SECRET must be set to a strong secret in production.');
  process.exit(1);
}

const APPLE_BUNDLE_ID = process.env.APPLE_BUNDLE_ID || 'com.mattiadercole.spesesmart';
const GOOGLE_CLIENT_IDS = (process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_IOS_CLIENT_ID || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
const REVENUECAT_WEBHOOK_SECRET = process.env.REVENUECAT_WEBHOOK_SECRET || '';
const ADMIN_TELEMETRY_TOKEN = process.env.ADMIN_TELEMETRY_TOKEN || '';
const ALLOW_GUEST_AI = process.env.ALLOW_GUEST_AI === 'true';

// Tier-aware Fair Use quotas (configurable via Render env vars)
// Defaults validated by JENSEN (CFO) pending real Phase 2 telemetry
const PLAN_QUOTAS = {
  free: {
    dailyTotal: parseInt(process.env.FREE_DAILY_AI_LIMIT || '5', 10),
    monthlyChat: parseInt(process.env.FREE_MONTHLY_CHAT_LIMIT || '30', 10),
    monthlyOcr: parseInt(process.env.FREE_MONTHLY_OCR_LIMIT || '5', 10)
  },
  pro: {
    dailyTotal: parseInt(process.env.PRO_DAILY_AI_LIMIT || '40', 10),
    monthlyChat: parseInt(process.env.PRO_MONTHLY_CHAT_LIMIT || '300', 10),
    monthlyOcr: parseInt(process.env.PRO_MONTHLY_OCR_LIMIT || '60', 10)
  },
  lifetime: {
    dailyTotal: parseInt(process.env.LIFETIME_DAILY_AI_LIMIT || '20', 10),
    monthlyChat: parseInt(process.env.LIFETIME_MONTHLY_CHAT_LIMIT || '120', 10),
    monthlyOcr: parseInt(process.env.LIFETIME_MONTHLY_OCR_LIMIT || '20', 10)
  }
};

// Estimated Gemini Flash pricing parameters for telemetry (USD per 1M tokens)
const GEMINI_INPUT_USD_PER_1M = parseFloat(process.env.GEMINI_INPUT_USD_PER_1M || '0.15');
const GEMINI_OUTPUT_USD_PER_1M = parseFloat(process.env.GEMINI_OUTPUT_USD_PER_1M || '0.60');
const USD_TO_EUR_RATE = parseFloat(process.env.USD_TO_EUR_RATE || '0.92');

const APPLE_JWKS = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));
const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

// ==========================================================
// STORAGE ADAPTER (In-Memory for Phase 1; swap to Postgres/Redis pre-Phase 2)
// ==========================================================
const userProfiles = new Map();        // userId -> { id, provider, email, name, isPro, planTier, createdAt }
const dailyQuotaUsage = new Map();     // `${userId}:${YYYY-MM-DD}` -> count
const monthlyQuotaUsage = new Map();   // `${userId}:${YYYY-MM}` -> { chat, ocr }
const userTelemetry = new Map();       // `${userId}:${YYYY-MM}` -> { chatCalls, ocrCalls, inputTokens, outputTokens, estimatedCostEur, byModel }
const globalTelemetry = new Map();     // `${YYYY-MM}` -> { chatCalls, ocrCalls, inputTokens, outputTokens, estimatedCostEur, byModel }
const ipBurstRateLimit = new Map();    // ip -> { count, resetAt }

const storageAdapter = {
  mode: 'in-memory-phase1',
  async getUser(userId) {
    return userProfiles.get(userId) || null;
  },
  async saveUser(user) {
    userProfiles.set(user.id, user);
    return user;
  },
  async getDailyCount(userId, dayKey) {
    return dailyQuotaUsage.get(`${userId}:${dayKey}`) || 0;
  },
  async incrementDailyCount(userId, dayKey) {
    const key = `${userId}:${dayKey}`;
    const next = (dailyQuotaUsage.get(key) || 0) + 1;
    dailyQuotaUsage.set(key, next);
    return next;
  },
  async getMonthlyUsage(userId, monthKey) {
    return monthlyQuotaUsage.get(`${userId}:${monthKey}`) || { chat: 0, ocr: 0 };
  },
  async incrementMonthlyUsage(userId, monthKey, action) {
    const key = `${userId}:${monthKey}`;
    const current = monthlyQuotaUsage.get(key) || { chat: 0, ocr: 0 };
    if (action === 'receipt') current.ocr += 1;
    else current.chat += 1;
    monthlyQuotaUsage.set(key, current);
    return { ...current };
  },
  async recordTelemetry(userId, monthKey, entry) {
    const updateBucket = (map, key) => {
      const b = map.get(key) || {
        chatCalls: 0,
        ocrCalls: 0,
        inputTokens: 0,
        outputTokens: 0,
        estimatedCostEur: 0,
        byModel: {}
      };
      if (entry.action === 'receipt') b.ocrCalls += 1;
      else b.chatCalls += 1;
      b.inputTokens += entry.inputTokens;
      b.outputTokens += entry.outputTokens;
      b.estimatedCostEur = Number((b.estimatedCostEur + entry.estimatedCostEur).toFixed(6));
      b.byModel[entry.model] = (b.byModel[entry.model] || 0) + 1;
      map.set(key, b);
      return b;
    };
    const userBucket = updateBucket(userTelemetry, `${userId}:${monthKey}`);
    updateBucket(globalTelemetry, monthKey);
    return userBucket;
  },
  async getUserTelemetry(userId, monthKey) {
    return userTelemetry.get(`${userId}:${monthKey}`) || {
      chatCalls: 0,
      ocrCalls: 0,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostEur: 0,
      byModel: {}
    };
  },
  async getGlobalTelemetry(monthKey) {
    return globalTelemetry.get(monthKey) || {
      chatCalls: 0,
      ocrCalls: 0,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostEur: 0,
      byModel: {}
    };
  },
  async deleteUser(userId) {
    userProfiles.delete(userId);
    for (const k of dailyQuotaUsage.keys()) {
      if (k.startsWith(`${userId}:`)) dailyQuotaUsage.delete(k);
    }
    for (const k of monthlyQuotaUsage.keys()) {
      if (k.startsWith(`${userId}:`)) monthlyQuotaUsage.delete(k);
    }
    for (const k of userTelemetry.keys()) {
      if (k.startsWith(`${userId}:`)) userTelemetry.delete(k);
    }
  }
};

function normalizePlanTier(user) {
  if (user?.planTier === 'lifetime' || user?.planTier === 'pro' || user?.planTier === 'free') {
    return user.planTier;
  }
  return user?.isPro ? 'pro' : 'free';
}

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

async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    if (ALLOW_GUEST_AI && req.path === '/api/ai-coach') {
      req.user = { id: `guest_${req.ip}`, provider: 'guest', isPro: false, planTier: 'free' };
      return next();
    }
    return res.status(401).json({ error: 'AUTH_REQUIRED', message: 'Accedi con Apple o Google per utilizzare il Coach di Budget AI.' });
  }

  try {
    const decoded = jwt.verify(token, ACTIVE_JWT_SECRET);
    const stored = await storageAdapter.getUser(decoded.sub);
    const planTier = normalizePlanTier(stored || decoded);
    req.user = {
      id: decoded.sub,
      provider: decoded.provider || 'apple',
      email: decoded.email || stored?.email || '',
      name: decoded.name || stored?.name || 'Utente SpeseSmart',
      planTier,
      isPro: planTier !== 'free'
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'INVALID_TOKEN', message: 'Sessione scaduta. Effettua nuovamente l\'accesso.' });
  }
}

function issueSessionToken(user) {
  const planTier = normalizePlanTier(user);
  return jwt.sign(
    { sub: user.id, provider: user.provider, email: user.email, name: user.name, planTier, isPro: planTier !== 'free' },
    ACTIVE_JWT_SECRET,
    { expiresIn: '30d' }
  );
}

function getTodayUTC() {
  return new Date().toISOString().split('T')[0];
}

function getCurrentMonthUTC() {
  return new Date().toISOString().slice(0, 7);
}

async function getUserQuotaStatus(user) {
  const dayKey = getTodayUTC();
  const monthKey = getCurrentMonthUTC();
  const tier = normalizePlanTier(user);
  const limits = PLAN_QUOTAS[tier] || PLAN_QUOTAS.free;
  const dailyUsed = await storageAdapter.getDailyCount(user.id, dayKey);
  const monthly = await storageAdapter.getMonthlyUsage(user.id, monthKey);
  const telemetry = await storageAdapter.getUserTelemetry(user.id, monthKey);

  return {
    tier,
    dayKey,
    monthKey,
    // Backwards-compatible summary fields
    used: dailyUsed,
    limit: limits.dailyTotal,
    remaining: Math.max(0, limits.dailyTotal - dailyUsed),
    daily: {
      used: dailyUsed,
      limit: limits.dailyTotal,
      remaining: Math.max(0, limits.dailyTotal - dailyUsed)
    },
    monthly: {
      chat: {
        used: monthly.chat,
        limit: limits.monthlyChat,
        remaining: Math.max(0, limits.monthlyChat - monthly.chat)
      },
      ocr: {
        used: monthly.ocr,
        limit: limits.monthlyOcr,
        remaining: Math.max(0, limits.monthlyOcr - monthly.ocr)
      }
    },
    telemetry: {
      month: monthKey,
      chatCalls: telemetry.chatCalls,
      ocrCalls: telemetry.ocrCalls,
      inputTokens: telemetry.inputTokens,
      outputTokens: telemetry.outputTokens,
      estimatedCostEur: telemetry.estimatedCostEur
    }
  };
}

function estimateUsageCost(data, action, fallbackInputChars = 0, outputText = '') {
  const usage = data?.usageMetadata || {};
  const inputTokens = Number(usage.promptTokenCount) || Math.ceil(fallbackInputChars / 4) + (action === 'receipt' ? 258 : 0);
  const outputTokens = Number(usage.candidatesTokenCount || 0) + Number(usage.thoughtsTokenCount || 0) || Math.ceil(outputText.length / 4);
  const usd = ((inputTokens / 1_000_000) * GEMINI_INPUT_USD_PER_1M) + ((outputTokens / 1_000_000) * GEMINI_OUTPUT_USD_PER_1M);
  const estimatedCostEur = Number((usd * USD_TO_EUR_RATE).toFixed(6));
  return { inputTokens, outputTokens, estimatedCostEur };
}

// ==========================================================
// HEALTH CHECK
// ==========================================================
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'spesesmart-api',
    phase: PHASE1_CLOUD_AI_ENABLED ? 'phase2-cloud-ai' : 'phase1-local-only',
    cloudAiEnabled: PHASE1_CLOUD_AI_ENABLED && Boolean(GEMINI_API_KEY),
    aiConfigured: Boolean(GEMINI_API_KEY),
    storageMode: storageAdapter.mode,
    timestamp: new Date().toISOString()
  });
});

// Admin-only cost telemetry endpoint for validating Phase 2 unit economics
app.get('/api/admin/telemetry', async (req, res) => {
  if (!ADMIN_TELEMETRY_TOKEN) {
    return res.status(503).json({ error: 'TELEMETRY_DISABLED', message: 'ADMIN_TELEMETRY_TOKEN non configurato.' });
  }
  const auth = req.headers.authorization || '';
  if (auth !== `Bearer ${ADMIN_TELEMETRY_TOKEN}`) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }
  const month = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
    ? req.query.month
    : getCurrentMonthUTC();
  const totals = await storageAdapter.getGlobalTelemetry(month);
  res.json({
    month,
    storageMode: storageAdapter.mode,
    pricingAssumptions: {
      inputUsdPer1M: GEMINI_INPUT_USD_PER_1M,
      outputUsdPer1M: GEMINI_OUTPUT_USD_PER_1M,
      usdToEurRate: USD_TO_EUR_RATE
    },
    quotas: PLAN_QUOTAS,
    totals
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
    const existing = await storageAdapter.getUser(userId);
    const planTier = normalizePlanTier(existing);
    const user = {
      id: userId,
      provider: 'apple',
      email: payload.email || email || existing?.email || '',
      name: fullName || existing?.name || 'Utente Apple',
      planTier,
      isPro: planTier !== 'free',
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    await storageAdapter.saveUser(user);

    const token = issueSessionToken(user);
    const quota = await getUserQuotaStatus(user);
    return res.json({ token, user, quota });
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
    if (IS_PRODUCTION && GOOGLE_CLIENT_IDS.length === 0) {
      return res.status(503).json({ error: 'GOOGLE_AUTH_NOT_CONFIGURED', message: 'GOOGLE_CLIENT_IDS non configurato sul server.' });
    }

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
    const existing = await storageAdapter.getUser(userId);
    const planTier = normalizePlanTier(existing);
    const user = {
      id: userId,
      provider: 'google',
      email: payload.email || existing?.email || '',
      name: payload.name || existing?.name || 'Utente Google',
      planTier,
      isPro: planTier !== 'free',
      createdAt: existing?.createdAt || new Date().toISOString()
    };
    await storageAdapter.saveUser(user);

    const token = issueSessionToken(user);
    const quota = await getUserQuotaStatus(user);
    return res.json({ token, user, quota });
  } catch (err) {
    console.error('Google Auth Error:', err.message);
    return res.status(401).json({ error: 'GOOGLE_AUTH_FAILED', message: 'Verifica Google Sign-In fallita.' });
  }
});

// ==========================================================
// AUTH: PROFILE & MANDATORY ACCOUNT DELETION (Apple 5.1.1(v) / GDPR)
// ==========================================================
app.get('/api/auth/me', authenticateJWT, async (req, res) => {
  const quota = await getUserQuotaStatus(req.user);
  res.json({ user: req.user, quota });
});

app.delete('/api/auth/account', authenticateJWT, async (req, res) => {
  await storageAdapter.deleteUser(req.user.id);
  res.json({ ok: true, message: 'Account e dati di sessione eliminati definitivamente.' });
});

// ==========================================================
// REVENUECAT WEBHOOK (Fail-Closed Server-Side Entitlement Sync)
// ==========================================================
app.post('/api/webhooks/revenuecat', async (req, res) => {
  if (!REVENUECAT_WEBHOOK_SECRET) {
    if (IS_PRODUCTION) {
      return res.status(503).json({ error: 'WEBHOOK_NOT_CONFIGURED' });
    }
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }

  const auth = req.headers.authorization || '';
  if (auth !== `Bearer ${REVENUECAT_WEBHOOK_SECRET}` && auth !== REVENUECAT_WEBHOOK_SECRET) {
    return res.status(401).json({ error: 'UNAUTHORIZED' });
  }

  const event = req.body?.event;
  const appUserId = event?.app_user_id;
  const type = event?.type;
  const productId = String(event?.product_id || '').toLowerCase();

  if (appUserId) {
    const profile = await storageAdapter.getUser(appUserId);
    if (profile) {
      if (['INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE', 'UNCANCELLATION'].includes(type)) {
        const isLifetime = productId.includes('founders') || productId.includes('lifetime');
        profile.planTier = isLifetime ? 'lifetime' : 'pro';
        profile.isPro = true;
      } else if (['EXPIRATION', 'BILLING_ISSUE'].includes(type)) {
        profile.planTier = 'free';
        profile.isPro = false;
      }
      await storageAdapter.saveUser(profile);
    }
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
  if (!PHASE1_CLOUD_AI_ENABLED) {
    return res.status(503).json({
      error: 'PHASE1_CLOUD_AI_PAUSED',
      message: 'AI cloud in pausa durante la Fase 1 gratuita. Usa il Coach locale oppure iscriviti alla lista d\'attesa SpeseSmart PRO.'
    });
  }

  if (!GEMINI_API_KEY) {
    return res.status(503).json({
      error: 'AI_NOT_CONFIGURED',
      message: 'GEMINI_API_KEY non configurata nelle Environment Variables di Render.'
    });
  }

  const { action, question, summary, imageBase64, mimeType, categories } = req.body || {};
  const quota = await getUserQuotaStatus(req.user);

  if (quota.daily.used >= quota.daily.limit) {
    return res.status(429).json({
      error: 'DAILY_QUOTA_EXCEEDED',
      message: `Hai raggiunto il limite giornaliero di ${quota.daily.limit} richieste AI per il piano ${quota.tier}. Si azzera a mezzanotte.`
    });
  }

  if (action === 'chat' && quota.monthly.chat.used >= quota.monthly.chat.limit) {
    return res.status(429).json({
      error: 'MONTHLY_CHAT_QUOTA_EXCEEDED',
      message: `Hai raggiunto il limite mensile di ${quota.monthly.chat.limit} messaggi del Coach di Budget AI per il piano ${quota.tier}.`
    });
  }

  if (action === 'receipt' && quota.monthly.ocr.used >= quota.monthly.ocr.limit) {
    return res.status(429).json({
      error: 'MONTHLY_OCR_QUOTA_EXCEEDED',
      message: `Hai raggiunto il limite mensile di ${quota.monthly.ocr.limit} scansioni OCR per il piano ${quota.tier}.`
    });
  }

  try {
    if (action === 'chat') {
      if (!question || typeof question !== 'string' || question.length > 500) {
        return res.status(400).json({ error: 'INVALID_QUESTION', message: 'Domanda non valida (max 500 caratteri).' });
      }

      const prompt = [
        'Sei il Coach di Budget AI di SpeseSmart: pratico, chiaro, empatico e diretto.',
        'Non raccomandare mai specifici strumenti finanziari, azioni, ETF, fondi, crypto, ticker o codici ISIN. Limitati ad analisi delle spese, budgeting ed educazione finanziaria generica.',
        'Rispondi in italiano in massimo 4-5 righe, basandoti esclusivamente sui numeri forniti.',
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

      const cost = estimateUsageCost(geminiResult.data, 'chat', prompt.length, text);
      await storageAdapter.incrementDailyCount(req.user.id, quota.dayKey);
      await storageAdapter.incrementMonthlyUsage(req.user.id, quota.monthKey, 'chat');
      await storageAdapter.recordTelemetry(req.user.id, quota.monthKey, {
        action: 'chat',
        model: geminiResult.model,
        ...cost
      });
      const updatedQuota = await getUserQuotaStatus(req.user);

      return res.status(200).json({
        text,
        source: `SpeseSmart Cloud AI (${geminiResult.model})`,
        quotaRemaining: updatedQuota.daily.remaining,
        quota: updatedQuota,
        disclaimer: 'Risposta generata da AI a solo scopo informativo ed educativo (AI Act Art. 50).'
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

      const cost = estimateUsageCost(geminiResult.data, 'receipt', ocrPrompt.length, rawJson);
      await storageAdapter.incrementDailyCount(req.user.id, quota.dayKey);
      await storageAdapter.incrementMonthlyUsage(req.user.id, quota.monthKey, 'receipt');
      await storageAdapter.recordTelemetry(req.user.id, quota.monthKey, {
        action: 'receipt',
        model: geminiResult.model,
        ...cost
      });
      const updatedQuota = await getUserQuotaStatus(req.user);

      return res.status(200).json({
        merchant: parsed.merchant || 'Scontrino Scansionato',
        amount: parseFloat(parsed.amount) || 0,
        date: parsed.date || getTodayUTC(),
        category: parsed.category || 'Altro',
        source: `SpeseSmart Vision OCR (${geminiResult.model})`,
        quotaRemaining: updatedQuota.daily.remaining,
        quota: updatedQuota
      });
    }

    return res.status(400).json({ error: 'UNSUPPORTED_ACTION', message: 'Azione non supportata.' });
  } catch (err) {
    console.error('AI Proxy Error:', err);
    return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Errore interno del server AI.' });
  }
});

app.listen(PORT, () => {
  console.log(`SpeseSmart API server listening on port ${PORT} (cloudAiEnabled=${PHASE1_CLOUD_AI_ENABLED && Boolean(GEMINI_API_KEY)}, storage=${storageAdapter.mode})`);
});
