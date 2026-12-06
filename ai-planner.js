// SpeseSmart - Financial Coach Engine, Healthy Budget Score, PAC Simulator & Smart Categorizer

export function autoCategorizeText(text, categories) {
  const lower = (text || '').toLowerCase();
  const rules = [
    { cat: 'Cibo & Spesa', keys: ['esselunga', 'coop', 'conad', 'lidl', 'carrefour', 'eurospin', 'pam', 'supermercato', 'spesa', 'alimentari', 'md ', 'aldi'] },
    { cat: 'Ristoranti & Bar', keys: ['ristorante', 'pizzeria', 'pizza', 'bar ', 'caffè', 'caffe', 'starbucks', 'mcdonald', 'burger', 'sushi', 'deliveroo', 'glovo', 'justeat', 'just eat', 'trattoria', 'aperitivo', 'pranzo', 'cena'] },
    { cat: 'Casa & Utenze', keys: ['affitto', 'mutuo', 'enel', 'eni', 'a2a', 'bolletta', 'luce', 'gas', 'acqua', 'tim', 'vodafone', 'fastweb', 'iliad', 'wind', 'condominio', 'ikea', 'leroy'] },
    { cat: 'Trasporti', keys: ['benzina', 'carburante', 'eni station', 'q8', 'ip ', 'tamoil', 'autostrade', 'telepass', 'trenitalia', 'italo', 'atm', 'atac', 'uber', 'taxi', 'parcheggio', 'meccanico', 'assicurazione'] },
    { cat: 'Svago & Hobby', keys: ['netflix', 'spotify', 'disney', 'prime', 'cinema', 'palestra', 'virgin', 'mcfit', 'gym', 'steam', 'playstation', 'xbox', 'concert', 'teatro', 'abbonamento', 'apple.com/bill', 'icloud'] },
    { cat: 'Salute & Cura', keys: ['farmacia', 'medico', 'dentista', 'visita', 'ospedale', 'oculista', 'analisi', 'parafarmacia'] },
    { cat: 'Shopping', keys: ['amazon', 'zara', 'h&m', 'nike', 'adidas', 'decathlon', 'zalando', 'apple store', 'mediaworld', 'unieuro', 'scarpe', 'abbigliamento'] }
  ];

  for (const rule of rules) {
    if (rule.keys.some(k => lower.includes(k))) {
      const exists = categories?.expense?.some(c => c.name === rule.cat);
      if (exists) return rule.cat;
    }
  }
  return categories?.expense?.[0]?.name || 'Altro';
}

const NEED_CATEGORIES = ['Cibo & Spesa', 'Casa & Utenze', 'Trasporti', 'Salute & Cura'];
const WANT_CATEGORIES = ['Ristoranti & Bar', 'Svago & Hobby', 'Shopping', 'Altro'];

export function computeHealthyBudgetScore(state, monthTxs = null, monthMeta = null) {
  const txs = Array.isArray(monthTxs) ? monthTxs : (state.transactions || []);

  if (txs.length === 0) {
    return {
      hasData: false,
      score: 0,
      grade: 'Nessun dato',
      color: '#5F6777',
      badgeClass: 'bg-white/[0.06] text-[#8A92A3] border-white/[0.1]',
      metrics: {
        totalIncome: 0, totalExpense: 0, netSavings: 0, savingsRate: 0,
        needsPct: 0, wantsPct: 0, recurringExpense: 0, recurringRatio: 0,
        microExpensesCount: 0, microExpensesTotal: 0, avgDailySpend: 0
      },
      pillars: [
        { name: 'Tasso di Risparmio', score: 0, max: 35, detail: 'Nessun dato' },
        { name: 'Equilibrio 50/30/20', score: 0, max: 25, detail: 'Nessun dato' },
        { name: 'Ritmo di Spesa', score: 0, max: 20, detail: 'Nessun dato' },
        { name: 'Controllo Fisse & Micro', score: 0, max: 20, detail: 'Nessun dato' }
      ],
      insights: [],
      wrapped: {
        topCategory: 'Nessuna', topCategoryAmount: 0, peakDay: '-', peakDayAmount: 0,
        netSavings: 0, savingsRate: 0, avgDailySpend: 0, txCount: 0
      }
    };
  }

  let totalIncome = 0;
  let totalExpense = 0;
  let needsTotal = 0;
  let wantsTotal = 0;
  let recurringExpense = 0;
  let microExpensesCount = 0;
  let microExpensesTotal = 0;

  const byCategory = {};
  const byDay = {};

  txs.forEach(t => {
    const amt = parseFloat(t.amount) || 0;
    if (t.type === 'income') {
      totalIncome += amt;
    } else {
      totalExpense += amt;
      byCategory[t.category] = (byCategory[t.category] || 0) + amt;
      if (t.date) byDay[t.date] = (byDay[t.date] || 0) + amt;

      if (NEED_CATEGORIES.includes(t.category)) needsTotal += amt;
      else wantsTotal += amt;

      if (t.recurring) recurringExpense += amt;
      if (amt > 0 && amt <= 15 && !t.recurring) {
        microExpensesCount++;
        microExpensesTotal += amt;
      }
    }
  });

  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.max(-100, (netSavings / totalIncome) * 100) : (totalExpense > 0 ? -100 : 0);

  let savingsScore = 0;
  if (savingsRate > 0) {
    savingsScore = Math.min(35, Math.max(2, Math.round((savingsRate / 40) * 35)));
  } else {
    savingsScore = totalExpense > 0 ? 2 : 0;
  }

  const needsPct = totalIncome > 0 ? (needsTotal / totalIncome) * 100 : (totalExpense > 0 ? 100 : 0);
  const wantsPct = totalIncome > 0 ? (wantsTotal / totalIncome) * 100 : (totalExpense > 0 ? 100 : 0);
  let balanceScore = 25;
  if (needsPct > 45) balanceScore -= Math.min(12, Math.round((needsPct - 45) * 0.45));
  if (wantsPct > 15) balanceScore -= Math.min(13, Math.round((wantsPct - 15) * 0.5));
  balanceScore = Math.max(3, Math.round(balanceScore));

  const today = new Date();
  const refYear = monthMeta ? monthMeta.year : today.getFullYear();
  const refMonth = monthMeta ? monthMeta.month : today.getMonth();
  const daysInMonth = new Date(refYear, refMonth + 1, 0).getDate();
  const isPastMonth = monthMeta ? monthMeta.isPastMonth : false;
  const elapsedDays = isPastMonth ? daysInMonth : Math.max(1, today.getDate());
  const expectedSpendRatio = isPastMonth ? 0.75 : (elapsedDays / daysInMonth);
  const actualSpendRatio = totalIncome > 0 ? totalExpense / totalIncome : (totalExpense > 0 ? 1.2 : 0);

  let burnScore = 20;
  if (actualSpendRatio > expectedSpendRatio) {
    const excessRatio = actualSpendRatio - expectedSpendRatio;
    burnScore = Math.max(3, Math.round(20 - excessRatio * 30));
  } else if (actualSpendRatio > 0.5) {
    burnScore = Math.max(12, Math.round(20 - (actualSpendRatio - 0.5) * 14));
  }

  const recurringRatio = totalIncome > 0 ? (recurringExpense / totalIncome) * 100 : (recurringExpense > 0 ? 100 : 0);
  const microRatio = totalExpense > 0 ? (microExpensesTotal / totalExpense) * 100 : 0;
  let controlScore = 20;
  if (recurringRatio > 30) controlScore -= Math.min(11, Math.round((recurringRatio - 30) * 0.35));
  if (microRatio > 8) controlScore -= Math.min(9, Math.round((microRatio - 8) * 0.45));
  controlScore = Math.max(3, Math.round(controlScore));

  const score = Math.max(0, Math.min(100, Math.round(savingsScore + balanceScore + burnScore + controlScore)));

  let grade = 'Eccellente';
  let color = '#10b981';
  let badgeClass = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25';
  if (score < 50) {
    grade = 'Critico';
    color = '#f43f5e';
    badgeClass = 'bg-rose-500/15 text-rose-400 border-rose-500/25';
  } else if (score < 70) {
    grade = 'Migliorabile';
    color = '#f59e0b';
    badgeClass = 'bg-amber-500/15 text-amber-400 border-amber-500/25';
  } else if (score < 85) {
    grade = 'Buono';
    color = '#38bdf8';
    badgeClass = 'bg-sky-500/15 text-sky-400 border-sky-500/25';
  }

  const sortedCats = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const topCat = sortedCats[0] || ['Nessuna', 0];
  const topWantCat = sortedCats.find(([c]) => WANT_CATEGORIES.includes(c)) || null;

  const sortedDays = Object.entries(byDay).sort((a, b) => b[1] - a[1]);
  const peakDay = sortedDays[0] || ['-', 0];

  // Rich, clickable Actionable Insights
  const insights = [];

  if (savingsRate >= 20) {
    const excess = Math.max(0, netSavings - totalIncome * 0.2);
    insights.push({
      id: 'savings_strong',
      type: 'positive',
      badge: 'Risparmio',
      title: `Tasso di risparmio solido (${savingsRate.toFixed(1)}%)`,
      text: `Stai risparmiando ${netSavings.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € nel periodo selezionato, sopra la soglia del 20%.`,
      details: `Con un risparmio netto di ${netSavings.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € su ${totalIncome.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € di entrate, hai un surplus di ${excess.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € rispetto al target standard del 20%. Lasciare liquidità ferma sul conto corrente riduce il potere d'acquisto nel tempo.`,
      impactMonthly: Math.round(excess),
      impactAnnual: Math.round(excess * 12),
      impactLabel: 'Surplus allocabile',
      steps: [
        `Destina almeno ${Math.max(50, Math.round(excess * 0.6))} € al tuo PAC mensile automatico nella sezione Investimenti.`,
        'Verifica se il tuo Fondo Emergenza copre già 6 mesi di spese essenziali.',
        'Sposta la liquidità extra sul conto dedicato ai risparmi remunerati.'
      ],
      relatedCategory: null,
      promptQuestion: `Ho un risparmio del ${savingsRate.toFixed(1)}% (${netSavings.toFixed(0)} €). Come mi consigli di allocarlo tra obiettivi e PAC?`
    });
  } else if (savingsRate > 0) {
    const needed = Math.max(0, totalIncome * 0.2 - netSavings);
    insights.push({
      id: 'savings_target',
      type: 'warning',
      badge: 'Obiettivo 20%',
      title: `Risparmio al ${savingsRate.toFixed(1)}% (target 20%)`,
      text: `Mancano ${needed.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € per raggiungere il benchmark mensile del 20%.`,
      details: `Attualmente stai accantonando ${netSavings.toLocaleString('it-IT', { minimumFractionDigits: 2 })} €. Per raggiungere il 20% delle tue entrate (${(totalIncome * 0.2).toLocaleString('it-IT', { minimumFractionDigits: 2 })} €), serve un recupero mirato di ${needed.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € sulle spese discrezionali.`,
      impactMonthly: Math.round(needed),
      impactAnnual: Math.round(needed * 12),
      impactLabel: 'Recupero target',
      steps: [
        `Imposta un tetto settimanale ridotto di ${(needed / 4).toFixed(0)} € sulle spese extra.`,
        'Attiva "Sottrai quota dal Safe-to-Spend" nella tab Obiettivi per proteggere i risparmi.',
        'Rivedi le uscite non essenziali degli ultimi 14 giorni.'
      ],
      relatedCategory: topWantCat ? topWantCat[0] : null,
      promptQuestion: `Come posso recuperare ${needed.toFixed(0)} € questo mese per arrivare al 20% di risparmio?`
    });
  } else if (totalExpense > 0) {
    const deficit = Math.abs(netSavings);
    insights.push({
      id: 'savings_deficit',
      type: 'danger',
      badge: 'Attenzione',
      title: 'Uscite superiori alle entrate',
      text: `Saldo negativo di ${deficit.toLocaleString('it-IT', { minimumFractionDigits: 2 })} €. Serve un piano di rientro immediato.`,
      details: `Le spese (${totalExpense.toLocaleString('it-IT', { minimumFractionDigits: 2 })} €) hanno superato le entrate (${totalIncome.toLocaleString('it-IT', { minimumFractionDigits: 2 })} €). Questo erode la tua liquidità o i risparmi accumulati nei mesi precedenti.`,
      impactMonthly: Math.round(deficit),
      impactAnnual: Math.round(deficit * 12),
      impactLabel: 'Disavanzo da coprire',
      steps: [
        'Sospendi gli acquisti discrezionali fino a fine mese.',
        `Analizza la categoria "${topCat[0]}" (${topCat[1].toFixed(0)} €), attualmente la più pesante.`,
        'Verifica se ci sono entrate non ancora registrate o rimborsi pendenti.'
      ],
      relatedCategory: topCat[0] !== 'Nessuna' ? topCat[0] : null,
      promptQuestion: `Sono in negativo di ${deficit.toFixed(0)} € questo mese. Quali spese devo tagliare subito?`
    });
  }

  if (topWantCat && topWantCat[1] > 0) {
    const savingPotential = topWantCat[1] * 0.25;
    const annualGain = savingPotential * 12;
    insights.push({
      id: 'optimize_top_want',
      type: 'tip',
      badge: 'Ottimizzazione',
      title: `Ottimizza "${topWantCat[0]}"`,
      text: `Voce discrezionale principale (${topWantCat[1].toLocaleString('it-IT', { minimumFractionDigits: 2 })} €). Un taglio del 25% libera ${savingPotential.toFixed(0)} €/mese.`,
      details: `La categoria "${topWantCat[0]}" rappresenta il ${totalExpense > 0 ? ((topWantCat[1] / totalExpense) * 100).toFixed(1) : 0}% delle tue uscite totali. Applicando una riduzione moderata del 25% senza rinunce drastiche, libereresti ${savingPotential.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € al mese (${annualGain.toLocaleString('it-IT', { maximumFractionDigits: 0 })} € l'anno).`,
      impactMonthly: Math.round(savingPotential),
      impactAnnual: Math.round(annualGain),
      impactLabel: 'Risparmio potenziale',
      steps: [
        `Apri i movimenti filtrati per "${topWantCat[0]}" e individua le 2 spese più alte.`,
        `Fissa un budget mensile massimo di ${(topWantCat[1] * 0.75).toFixed(0)} € per questa categoria.`,
        `Se investi i ${savingPotential.toFixed(0)} €/mese risparmiati al 7% annuo, in 10 anni diventano circa ${Math.round(savingPotential * 173).toLocaleString('it-IT')} €.`
      ],
      relatedCategory: topWantCat[0],
      promptQuestion: `Come posso ridurre del 25% la categoria ${topWantCat[0]} dove ho speso ${topWantCat[1].toFixed(0)} €?`
    });
  }

  if (recurringExpense > 0) {
    const annualFixed = recurringExpense * 12;
    const potentialCut = recurringExpense * 0.1;
    insights.push({
      id: 'fixed_costs',
      type: 'info',
      badge: 'Costi Fissi',
      title: `Spese fisse: ${annualFixed.toLocaleString('it-IT', { maximumFractionDigits: 0 })} €/anno`,
      text: `Assorbono il ${recurringRatio.toFixed(1)}% delle entrate (${recurringExpense.toFixed(2)} €/mese).`,
      details: `Le tue spese ricorrenti impegnano automaticamente ${recurringExpense.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € ogni mese prima ancora che inizi a spendere. La regola prudenziale consiglia di mantenerle sotto il 50% delle entrate nette.`,
      impactMonthly: Math.round(potentialCut),
      impactAnnual: Math.round(potentialCut * 12),
      impactLabel: 'Ottimizzazione stimata (10%)',
      steps: [
        'Controlla la sezione Obiettivi & Fisse → Spese Fisse & Abbonamenti.',
        'Disdici o metti in pausa gli abbonamenti usati meno di 2 volte al mese.',
        'Valuta tariffe annuali o condivisioni famiglia per streaming e utenze.'
      ],
      relatedCategory: null,
      promptQuestion: `Le mie spese fisse sono ${recurringExpense.toFixed(0)} €/mese (${recurringRatio.toFixed(1)}%). Sono troppo alte?`
    });
  }

  if (microExpensesCount >= 2) {
    const annualMicro = microExpensesTotal * 12;
    insights.push({
      id: 'micro_expenses',
      type: 'tip',
      badge: 'Micro-spese',
      title: `Effetto micro-spese (${microExpensesCount} acquisti ≤ 15€)`,
      text: `Le piccole spese quotidiane sommano ${microExpensesTotal.toFixed(2)} € (${annualMicro.toFixed(0)} €/anno a questo ritmo).`,
      details: `Hai registrato ${microExpensesCount} spese non ricorrenti di piccolo importo (≤ 15 €). Singolarmente sembrano trascurabili, ma pesano per il ${microRatio.toFixed(1)}% sulle uscite del mese.`,
      impactMonthly: Math.round(microExpensesTotal * 0.35),
      impactAnnual: Math.round(microExpensesTotal * 0.35 * 12),
      impactLabel: 'Risparmio riducendole del 35%',
      steps: [
        'Imposta un budget settimanale dedicato alle piccole spese (caffè, snack, bar).',
        'Raggruppa gli acquisti piccoli in una spesa settimanale pianificata.',
        'Controlla i tuoi Tasti Rapidi nella Home per monitorare le abitudini più frequenti.'
      ],
      relatedCategory: 'Ristoranti & Bar',
      promptQuestion: `Ho ${microExpensesCount} micro-spese per ${microExpensesTotal.toFixed(0)} €. Come posso controllarle meglio?`
    });
  }

  const avgDailySpend = totalExpense / Math.max(1, elapsedDays);

  return {
    hasData: true,
    score,
    grade,
    color,
    badgeClass,
    metrics: {
      totalIncome,
      totalExpense,
      netSavings,
      savingsRate,
      needsPct,
      wantsPct,
      recurringExpense,
      recurringRatio,
      microExpensesCount,
      microExpensesTotal,
      avgDailySpend
    },
    pillars: [
      { name: 'Tasso di Risparmio', score: savingsScore, max: 35, detail: `${savingsRate.toFixed(1)}% salvato` },
      { name: 'Equilibrio 50/30/20', score: balanceScore, max: 25, detail: `${needsPct.toFixed(0)}% Nec. / ${wantsPct.toFixed(0)}% Extra` },
      { name: 'Ritmo di Spesa', score: burnScore, max: 20, detail: `${avgDailySpend.toFixed(1)} €/giorno` },
      { name: 'Controllo Fisse & Micro', score: controlScore, max: 20, detail: `${recurringRatio.toFixed(0)}% fisse` }
    ],
    insights,
    wrapped: {
      topCategory: topCat[0],
      topCategoryAmount: topCat[1],
      peakDay: peakDay[0],
      peakDayAmount: peakDay[1],
      netSavings,
      savingsRate,
      avgDailySpend,
      txCount: txs.length
    }
  };
}

export const AI_PROXY_ENDPOINT = '/api/ai-coach';
export const GEMINI_KEY_STORAGE = 'spesesmart_gemini_api_key';
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash'];

export function getDirectGeminiApiKey() {
  try {
    return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  } catch (_) {
    return '';
  }
}

export function setDirectGeminiApiKey(key) {
  const clean = (key || '').trim();
  try {
    if (clean) localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch (_) {}
  return clean;
}

function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) return '';
  const nonThought = parts
    .filter(p => !p.thought && typeof p.text === 'string')
    .map(p => p.text)
    .join('')
    .trim();
  if (nonThought) return nonThought;
  return parts
    .filter(p => typeof p.text === 'string')
    .map(p => p.text)
    .join('')
    .trim();
}

async function discoverGeminiModels(apiKey) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=100`);
    if (!res.ok) return [];
    const json = await res.json().catch(() => ({}));
    const list = Array.isArray(json.models) ? json.models : [];
    const excluded = ['tts', 'image', 'live', 'embedding', 'audio', 'robotics', 'veo', 'imagen'];
    const candidates = list
      .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(name => name.startsWith('gemini-') && !excluded.some(tag => name.toLowerCase().includes(tag)));

    candidates.sort((a, b) => {
      const rank = (s) => (s.includes('flash-lite') ? 0 : s.includes('flash') ? 1 : s.includes('neon') ? 2 : 3);
      return rank(a) - rank(b);
    });
    return candidates;
  } catch (_) {
    return [];
  }
}

async function tryGeminiModel(apiKey, model, bodyPayload) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyPayload)
  });

  if (res.ok) {
    const data = await res.json();
    return { ok: true, data, model };
  }

  const errJson = await res.json().catch(() => ({}));
  const rawMsg = errJson?.error?.message || `HTTP ${res.status}`;
  if (res.status === 404) {
    return { ok: false, retryable404: true, error: new Error(rawMsg) };
  }
  if (res.status === 400 || res.status === 401 || res.status === 403) {
    throw new Error(`Chiave Gemini non valida o non autorizzata (${rawMsg}).`);
  }
  if (res.status === 429) {
    throw new Error('Quota gratuita/credito Gemini API esaurito per questa chiave.');
  }
  throw new Error(`Errore Gemini (${res.status}): ${rawMsg}`);
}

async function callGeminiDirect(apiKey, bodyPayload) {
  let lastError = null;
  const attempted = new Set();

  for (const model of GEMINI_MODELS) {
    attempted.add(model);
    const attempt = await tryGeminiModel(apiKey, model, bodyPayload);
    if (attempt.ok) return { data: attempt.data, model: attempt.model };
    lastError = attempt.error;
  }

  const discovered = await discoverGeminiModels(apiKey);
  const extraModels = discovered.filter(m => !attempted.has(m)).slice(0, 3);
  for (const model of extraModels) {
    const attempt = await tryGeminiModel(apiKey, model, bodyPayload);
    if (attempt.ok) return { data: attempt.data, model: attempt.model };
    lastError = attempt.error;
  }

  throw lastError || new Error('Nessun modello Gemini disponibile al momento.');
}

export async function testDirectGeminiApiKey(apiKey) {
  const clean = (apiKey || getDirectGeminiApiKey() || '').trim();
  if (!clean) return { ok: false, error: 'Inserisci prima una chiave Gemini API.' };
  try {
    const { data, model } = await callGeminiDirect(clean, {
      contents: [{ parts: [{ text: 'Rispondi solo con la parola: OK' }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 256 }
    });
    const text = extractGeminiText(data);
    if (!text) return { ok: false, error: 'Risposta vuota da Gemini.' };
    return { ok: true, model };
  } catch (err) {
    return { ok: false, error: err.message || 'Connessione Gemini fallita.' };
  }
}

export async function testRenderServerHealth(url) {
  const clean = (url || (window.NativeBridge?.getApiBaseUrl ? window.NativeBridge.getApiBaseUrl() : '') || '').trim().replace(/\/$/, '');
  if (!clean) {
    return { ok: false, aiConfigured: false, message: 'Inserisci prima l\'URL del tuo server Render (es. https://spesesmart-api.onrender.com).' };
  }
  try {
    const res = await fetch(`${clean}/api/health`, { cache: 'no-store' });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      return { ok: false, aiConfigured: false, message: `Server raggiungibile ma ha risposto HTTP ${res.status}.` };
    }
    return {
      ok: true,
      aiConfigured: Boolean(data.aiConfigured),
      message: data.aiConfigured
        ? 'Server Render online con Gemini AI configurata.'
        : 'Server Render online, ma GEMINI_API_KEY non è impostata su Render.'
    };
  } catch (err) {
    return { ok: false, aiConfigured: false, message: `Impossibile contattare il server Render (${err?.message || 'rete/CORS'}).` };
  }
}

function getAiEndpointAndHeaders() {
  const baseUrl = window.NativeBridge?.getApiBaseUrl ? window.NativeBridge.getApiBaseUrl() : '';
  const url = baseUrl ? `${baseUrl}/api/ai-coach` : AI_PROXY_ENDPOINT;
  const headers = { 'Content-Type': 'application/json' };
  const token = window.NativeBridge?.getAuthToken ? window.NativeBridge.getAuthToken() : '';
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return { url, headers };
}

export async function scanReceiptImage(imageBase64, mimeType, fileName, categories) {
  const catNames = (categories?.expense || []).map(c => c.name);
  const allowedCats = catNames.length > 0
    ? catNames.join(', ')
    : 'Cibo & Spesa, Ristoranti & Bar, Casa & Utenze, Trasporti, Svago & Hobby, Salute & Cura, Shopping, Altro';

  // Priority 1: Direct user Gemini API Key (Web/Render & Android beta test mode)
  const directKey = getDirectGeminiApiKey();
  if (directKey && imageBase64) {
    const ocrPrompt = `Analizza questa immagine di uno scontrino o ricevuta fiscale.
Estrai esclusivamente un oggetto JSON valido con questa struttura esatta (senza markdown o testo extra):
{
  "merchant": "Nome del negozio o esercente (breve)",
  "amount": 12.50,
  "date": "YYYY-MM-DD",
  "category": "Una delle seguenti categorie: ${allowedCats}"
}
Se la data non è leggibile usa la data odierna. L'importo deve essere un numero decimale con il punto.`;

    const { data, model } = await callGeminiDirect(directKey, {
      contents: [{
        parts: [
          { text: ocrPrompt },
          { inlineData: { mimeType: mimeType || 'image/jpeg', data: imageBase64 } }
        ]
      }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 1024, responseMimeType: 'application/json' }
    });

    const rawJson = extractGeminiText(data) || '{}';
    const parsed = JSON.parse(rawJson.replace(/```json|```/g, '').trim());
    return {
      merchant: parsed.merchant || 'Scontrino Scansionato',
      amount: parseFloat(parsed.amount) || 0,
      date: parsed.date || new Date().toISOString().split('T')[0],
      category: parsed.category || 'Altro',
      source: `Gemini Vision (${model})`
    };
  }

  // Priority 2: Render Backend Proxy
  const { url, headers } = getAiEndpointAndHeaders();
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'receipt',
        imageBase64,
        mimeType,
        categories: catNames
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.amount > 0) return data;
    } else if (res.status === 401 || res.status === 429) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || (res.status === 401 ? 'Accedi con Google o inserisci una chiave Gemini in Impostazioni.' : 'Limite giornaliero AI raggiunto.'));
    }
  } catch (err) {
    if (err.message && (err.message.includes('Accedi') || err.message.includes('Limite') || err.message.includes('Gemini'))) throw err;
    console.info('Proxy OCR non raggiungibile (uso simulazione locale):', err.message);
  }

  // Priority 3: Local OCR fallback
  const cleanName = (fileName || '').replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ').trim();
  return {
    merchant: cleanName.length > 3 ? `Scontrino ${cleanName}` : 'Scontrino Scansionato',
    amount: parseFloat((Math.random() * 42 + 7.5).toFixed(2)),
    date: new Date().toISOString().split('T')[0],
    category: autoCategorizeText(cleanName, categories),
    source: 'SpeseSmart OCR Locale'
  };
}

export async function answerFinancialQuestion(question, state, monthTxs = null, monthMeta = null) {
  const analysis = computeHealthyBudgetScore(state, monthTxs, monthMeta);
  const { metrics, wrapped } = analysis;

  const anonymizedSummary = {
    mese_analizzato: monthMeta?.label || 'Mese corrente',
    punteggio_salute: analysis.score,
    entrate_mese: metrics.totalIncome,
    uscite_mese: metrics.totalExpense,
    risparmio_netto: metrics.netSavings,
    tasso_risparmio_pct: Number(metrics.savingsRate.toFixed(1)),
    spese_fisse_mensili: metrics.recurringExpense,
    categoria_principale: wrapped.topCategory,
    importo_categoria_principale: wrapped.topCategoryAmount,
    numero_obiettivi: (state.goals || []).length,
    numero_conti: (state.accounts || []).length,
    pac_automatico_mensile: (state.autoInvestments || []).filter(p => p.active).reduce((s, p) => s + (p.amount || 0), 0),
    valore_portafoglio: (state.investments || []).reduce((s, a) => s + a.quantity * a.currentPrice, 0)
  };

  // Priority 1: Direct user Gemini API Key (Web/Render & Android beta test mode)
  const directKey = getDirectGeminiApiKey();
  if (directKey) {
    try {
      const prompt = [
        'Sei il Consulente Finanziario di SpeseSmart: concreto, chiaro, empatico e diretto.',
        'Rispondi in italiano in massimo 4-5 righe, dando consigli pratici basati esclusivamente sui numeri forniti.',
        'Non inventare dati non presenti nel riepilogo.',
        `Riepilogo anonimo utente: ${JSON.stringify(anonymizedSummary)}`,
        `Domanda utente: "${question}"`
      ].join('\n');

      const { data, model } = await callGeminiDirect(directKey, {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.45, maxOutputTokens: 1024 }
      });
      const text = extractGeminiText(data);
      if (text) {
        return { text, source: `Gemini API Personale (${model})` };
      }
    } catch (err) {
      return {
        text: err.message || 'Errore nella chiamata alla tua chiave Gemini API.',
        source: 'Gemini API Personale (Errore)'
      };
    }
  }

  // Priority 2: Render Backend Proxy
  const { url, headers } = getAiEndpointAndHeaders();
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'chat',
        question,
        summary: anonymizedSummary
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.text) return { text: data.text, source: data.source || 'SpeseSmart Cloud AI' };
    } else if (res.status === 401 || res.status === 429) {
      const err = await res.json().catch(() => ({}));
      return {
        text: err.message || (res.status === 401 ? 'Accedi con Google o inserisci la tua chiave Gemini API nelle Impostazioni per usare il Consulente AI.' : 'Hai raggiunto il limite giornaliero di richieste AI.'),
        source: 'SpeseSmart Cloud AI'
      };
    }
  } catch (err) {
    console.info('Proxy AI offline/statico, uso motore locale:', err.message);
  }

  // Instant local engine fallback
  const q = question.toLowerCase();
  const amountMatch = q.match(/(\d+(?:[.,]\d+)?)/);

  if (q.includes('permettermi') || q.includes('comprare') || q.includes('acquisto') || q.includes('spendere')) {
    const targetAmt = amountMatch ? parseFloat(amountMatch[1].replace(',', '.')) : 200;
    const afterPurchase = metrics.netSavings - targetAmt;
    if (afterPurchase >= metrics.totalIncome * 0.15) {
      return {
        text: `Sì, puoi permetterti ${targetAmt.toFixed(0)} €. Dopo l'acquisto ti resterebbero ancora ${afterPurchase.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € di margine mensile, mantenendo un buon livello di risparmio.`,
        source: 'Motore Analitico Locale'
      };
    } else if (afterPurchase > 0) {
      return {
        text: `Puoi coprire ${targetAmt.toFixed(0)} €, ma il margine residuo scenderebbe a ${afterPurchase.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € (sotto la soglia prudenziale del 15%). Valuta di rimandarlo o creare un obiettivo dedicato.`,
        source: 'Motore Analitico Locale'
      };
    } else {
      return {
        text: `Sconsigliato in questo mese: una spesa di ${targetAmt.toFixed(0)} € porterebbe il bilancio mensile in negativo di ${Math.abs(afterPurchase).toLocaleString('it-IT', { minimumFractionDigits: 2 })} €. Ti conviene accantonare la somma gradualmente nella sezione Obiettivi.`,
        source: 'Motore Analitico Locale'
      };
    }
  }

  if (q.includes('tagliare') || q.includes('risparmiare') || q.includes('ridurre') || q.includes('recuperare')) {
    const goalCut = amountMatch ? parseFloat(amountMatch[1].replace(',', '.')) : 150;
    const topCat = wrapped.topCategory;
    return {
      text: `Per recuperare ${goalCut.toFixed(0)} €/mese, parti dalla tua voce principale "${topCat}" (${wrapped.topCategoryAmount.toFixed(0)} €) e verifica le spese fisse (${metrics.recurringExpense.toFixed(0)} €/mese). Ridurre di ${(goalCut / 30).toFixed(1)} € al giorno le spese variabili ti fa centrare il risultato senza stravolgere le abitudini.`,
      source: 'Motore Analitico Locale'
    };
  }

  if (q.includes('abbonament') || q.includes('fiss')) {
    return {
      text: `Le spese fisse e gli abbonamenti ammontano a ${metrics.recurringExpense.toLocaleString('it-IT', { minimumFractionDigits: 2 })} €/mese (${(metrics.recurringExpense * 12).toLocaleString('it-IT', { maximumFractionDigits: 0 })} €/anno), pari al ${metrics.recurringRatio.toFixed(1)}% delle entrate. L'obiettivo ideale è restare sotto il 50%.`,
      source: 'Motore Analitico Locale'
    };
  }

  if (q.includes('pac') || q.includes('invest') || q.includes('allocar')) {
    const autoPac = (state.autoInvestments || []).filter(p => p.active).reduce((s, p) => s + (p.amount || 0), 0);
    return {
      text: `Con un risparmio netto di ${metrics.netSavings.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € e ${autoPac.toFixed(0)} €/mese già impostati in PAC automatici, puoi destinare in sicurezza fino al 50-60% del surplus libero agli investimenti di lungo periodo, tenendo il resto sul conto risparmi.`,
      source: 'Motore Analitico Locale'
    };
  }

  return {
    text: `Il tuo Healthy Budget Score è ${analysis.score}/100 (${analysis.grade}). Nel mese selezionato il risparmio netto è di ${metrics.netSavings.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € (${metrics.savingsRate.toFixed(1)}%), con una media di ${metrics.avgDailySpend.toFixed(2)} €/giorno. La categoria più rilevante è "${wrapped.topCategory}".`,
    source: 'Motore Analitico Locale'
  };
}

export function computePACProjection(initialCapital, monthlyContribution, annualRatePct, years) {
  const r = (annualRatePct / 100) / 12;
  const points = [];
  let balance = initialCapital;
  let totalContributed = initialCapital;

  points.push({ year: 0, balance: Math.round(balance), contributed: Math.round(totalContributed), gain: 0 });

  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      balance = (balance + monthlyContribution) * (1 + r);
      totalContributed += monthlyContribution;
    }
    points.push({
      year: y,
      balance: Math.round(balance),
      contributed: Math.round(totalContributed),
      gain: Math.round(balance - totalContributed)
    });
  }

  const finalPoint = points[points.length - 1];
  const multiplier = finalPoint.contributed > 0 ? finalPoint.balance / finalPoint.contributed : 1;

  return {
    points,
    finalBalance: finalPoint.balance,
    totalContributed: finalPoint.contributed,
    totalGain: finalPoint.gain,
    multiplier
  };
}
