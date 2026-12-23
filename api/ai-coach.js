// SpeseSmart Serverless AI Proxy (Vercel Edge/Node Function)
// La tua GEMINI_API_KEY resta al sicuro nelle variabili d'ambiente del server.
// Zero database, 100% stateless: nessun dato finanziario viene salvato.

const RATE_LIMIT_MAP = new Map();
const MAX_REQUESTS_PER_WINDOW = 30;
const WINDOW_MS = 60 * 60 * 1000; // 1 ora

function checkRateLimit(clientKey) {
  const now = Date.now();
  const record = RATE_LIMIT_MAP.get(clientKey);
  if (!record || now > record.resetAt) {
    RATE_LIMIT_MAP.set(clientKey, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (record.count >= MAX_REQUESTS_PER_WINDOW) return false;
  record.count += 1;
  return true;
}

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

export default async function handler(req, res) {
  // CORS headers (per PWA su GitHub Pages, Vercel e futura app iOS Capacitor)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (process.env.PHASE1_CLOUD_AI_ENABLED !== 'true') {
    return res.status(503).json({
      error: 'PHASE1_CLOUD_AI_PAUSED',
      message: 'AI cloud in pausa durante la Fase 1 gratuita. Usa il motore locale o la lista d\'attesa SpeseSmart PRO.'
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'AI_NOT_CONFIGURED',
      message: 'GEMINI_API_KEY non configurata sul server proxy.'
    });
  }

  // Anti-abuse rate limiting per IP
  const clientIp = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon').split(',')[0].trim();
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'RATE_LIMITED',
      message: 'Hai raggiunto il limite orario di richieste AI. Riprova tra poco.'
    });
  }

  try {
    const { action, question, summary, imageBase64, mimeType, categories } = req.body || {};

    // ======================================================
    // ACTION 1: COACH DI BUDGET AI CHAT (solo dati anonimi)
    // ======================================================
    if (action === 'chat') {
      if (!question || typeof question !== 'string' || question.length > 500) {
        return res.status(400).json({ error: 'Domanda non valida.' });
      }

      const prompt = [
        'Sei il Coach di Budget AI di SpeseSmart: amichevole, concreto e diretto.',
        'Non raccomandare mai specifici strumenti finanziari, azioni, ETF, fondi, crypto, ticker o codici ISIN. Limitati ad analisi delle spese, budgeting ed educazione finanziaria generica.',
        'Rispondi in italiano in massimo 4-5 righe, dando consigli pratici basati sui numeri.',
        'Non inventare dati che non sono presenti nel riepilogo.',
        `Riepilogo anonimo dell'utente: ${JSON.stringify(summary || {})}`,
        `Domanda dell'utente: "${question}"`
      ].join('\n');

      const geminiResult = await callServerGemini(apiKey, {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 1024 }
      });

      if (!geminiResult.ok) {
        return res.status(502).json({ error: 'UPSTREAM_ERROR', message: 'Errore temporaneo del servizio AI.' });
      }

      const text = extractServerGeminiText(geminiResult.data);
      if (!text) return res.status(502).json({ error: 'EMPTY_RESPONSE' });

      return res.status(200).json({ text, source: `SpeseSmart Cloud AI (${geminiResult.model})` });
    }

    // ======================================================
    // ACTION 2: AI RECEIPT SCANNER (OCR con Gemini Vision)
    // ======================================================
    if (action === 'receipt') {
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        return res.status(400).json({ error: 'Immagine scontrino mancante.' });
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

      const geminiResult = await callServerGemini(apiKey, {
        contents: [{
          parts: [
            { text: ocrPrompt },
            { inlineData: { mimeType: mimeType || 'image/jpeg', data: imageBase64 } }
          ]
        }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 1024, responseMimeType: 'application/json' }
      });

      if (!geminiResult.ok) {
        return res.status(502).json({ error: 'UPSTREAM_OCR_ERROR' });
      }

      const rawJson = extractServerGeminiText(geminiResult.data) || '{}';
      const parsed = JSON.parse(rawJson.replace(/```json|```/g, '').trim());

      return res.status(200).json({
        merchant: parsed.merchant || 'Scontrino Scansionato',
        amount: parseFloat(parsed.amount) || 0,
        date: parsed.date || new Date().toISOString().split('T')[0],
        category: parsed.category || 'Altro',
        source: `SpeseSmart Vision OCR (${geminiResult.model})`
      });
    }

    return res.status(400).json({ error: 'Azione non supportata.' });
  } catch (err) {
    console.error('AI Proxy Error:', err);
    return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Errore interno del server AI.' });
  }
}
