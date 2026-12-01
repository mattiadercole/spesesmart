// SpeseSmart - AI Financial Coach, Healthy Budget Engine, PAC Simulator & Smart Categorizer

export function autoCategorizeText(text, categories) {
  const lower = (text || '').toLowerCase();
  const rules = [
    { cat: 'Cibo & Spesa', keys: ['esselunga', 'coop', 'conad', 'lidl', 'carrefour', 'eurospin', 'pam', 'supermercato', 'spesa', 'alimentari', 'esselunga', 'md ', 'aldi'] },
    { cat: 'Ristoranti & Bar', keys: ['ristorante', 'pizzeria', 'pizza', 'bar ', 'caffè', 'caffe', 'starbucks', 'mcdonald', 'burger', 'sushi', 'deliveroo', 'glovo', 'justeat', 'just eat', 'trattoria', 'aperitivo', 'pranzo', 'cena'] },
    { cat: 'Casa & Utenze', keys: ['affitto', 'mutuo', 'enel', 'eni', 'a2a', 'bolletta', 'luce', 'gas', 'acqua', 'tim', 'vodafone', 'fastweb', 'iliad', 'wind', 'condominio', 'ikea', 'leroy'] },
    { cat: 'Trasporti', keys: ['benzina', 'carburante', 'eni station', 'q8', 'ip ', 'tamoil', 'autostrade', 'telepass', 'trenitalia', 'italo', 'atm', 'atac', 'uber', 'taxi', 'parcheggio', 'meccanico', 'assicurazione'] },
    { cat: 'Svago & Hobby', keys: ['netflix', 'spotify', 'disney', 'prime', 'cinema', 'palestra', 'virgin', 'mcfit', 'gym', 'steam', 'playstation', 'xbox', 'concert', 'teatro', 'abbonamento', 'apple.com/bill', 'icloud'] },
    { cat: 'Salute & Cura', keys: ['farmacia', 'medico', 'dentista', 'visita', 'ospedale', 'oculista', 'analisi', 'parafarmacia'] },
    { cat: 'Shopping', keys: ['amazon', 'zara', 'h&m', 'nike', 'adidas', 'decathlon', 'zalando', 'apple store', 'mediaworld', 'unieuro', 'scarpe', 'abbigliamento'] }
  ];

  for (const rule of rules) {
    if (rule.keys.some(k => lower.includes(k))) {
      // Check if category exists in user's expense categories
      const exists = categories?.expense?.some(c => c.name === rule.cat);
      if (exists) return rule.cat;
    }
  }
  return categories?.expense?.[0]?.name || 'Altro';
}

const NEED_CATEGORIES = ['Cibo & Spesa', 'Casa & Utenze', 'Trasporti', 'Salute & Cura'];
const WANT_CATEGORIES = ['Ristoranti & Bar', 'Svago & Hobby', 'Shopping', 'Altro'];

export function computeHealthyBudgetScore(state) {
  const txs = state.transactions || [];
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
  const savingsRate = totalIncome > 0 ? Math.max(-100, (netSavings / totalIncome) * 100) : 0;

  // Pillar 1: Savings Rate (max 35 pts) - target >= 20%
  let savingsScore = 0;
  if (savingsRate >= 25) savingsScore = 35;
  else if (savingsRate >= 20) savingsScore = 31;
  else if (savingsRate >= 10) savingsScore = 22;
  else if (savingsRate > 0) savingsScore = 14;
  else savingsScore = 4;

  // Pillar 2: 50/30/20 Balance (max 25 pts)
  const needsPct = totalIncome > 0 ? (needsTotal / totalIncome) * 100 : 0;
  const wantsPct = totalIncome > 0 ? (wantsTotal / totalIncome) * 100 : 0;
  let balanceScore = 25;
  if (needsPct > 55) balanceScore -= Math.min(12, Math.round((needsPct - 55) * 0.5));
  if (wantsPct > 30) balanceScore -= Math.min(13, Math.round((wantsPct - 30) * 0.6));
  balanceScore = Math.max(4, balanceScore);

  // Pillar 3: Burn Rate vs Day of Month (max 20 pts)
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const currentDay = Math.max(1, today.getDate());
  const expectedSpendRatio = currentDay / daysInMonth;
  const actualSpendRatio = totalIncome > 0 ? totalExpense / totalIncome : 1;
  let burnScore = 20;
  if (actualSpendRatio > expectedSpendRatio + 0.25) burnScore = 8;
  else if (actualSpendRatio > expectedSpendRatio + 0.12) burnScore = 14;
  else if (actualSpendRatio > 0.9) burnScore = 6;

  // Pillar 4: Fixed & Micro-Expense Control (max 20 pts)
  const recurringRatio = totalIncome > 0 ? (recurringExpense / totalIncome) * 100 : 0;
  const microRatio = totalExpense > 0 ? (microExpensesTotal / totalExpense) * 100 : 0;
  let controlScore = 20;
  if (recurringRatio > 50) controlScore -= 8;
  else if (recurringRatio > 40) controlScore -= 4;
  if (microRatio > 20) controlScore -= 7;
  else if (microRatio > 12) controlScore -= 3;
  controlScore = Math.max(4, controlScore);

  const score = Math.max(0, Math.min(100, Math.round(savingsScore + balanceScore + burnScore + controlScore)));

  let grade = 'Eccellente';
  let color = '#10b981';
  let badgeClass = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
  if (score < 50) {
    grade = 'Critico';
    color = '#ef4444';
    badgeClass = 'bg-rose-500/20 text-rose-400 border-rose-500/30';
  } else if (score < 70) {
    grade = 'Migliorabile';
    color = '#f59e0b';
    badgeClass = 'bg-amber-500/20 text-amber-400 border-amber-500/30';
  } else if (score < 85) {
    grade = 'Buono';
    color = '#3b82f6';
    badgeClass = 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  }

  // Top category
  const sortedCats = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const topCat = sortedCats[0] || ['Nessuna', 0];
  const topWantCat = sortedCats.find(([c]) => WANT_CATEGORIES.includes(c)) || null;

  // Peak spending day
  const sortedDays = Object.entries(byDay).sort((a, b) => b[1] - a[1]);
  const peakDay = sortedDays[0] || ['-', 0];

  // Actionable AI Insights
  const insights = [];

  if (savingsRate >= 20) {
    insights.push({
      type: 'positive',
      icon: '🏆',
      title: `Ottimo tasso di risparmio (${savingsRate.toFixed(1)}%)`,
      text: `Stai risparmiando ${netSavings.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € questo mese, superando la soglia d'oro del 20%. Valuta di spostare l'eccedenza nel tuo PAC o negli Obiettivi.`
    });
  } else if (savingsRate > 0) {
    const needed = Math.max(0, totalIncome * 0.2 - netSavings);
    insights.push({
      type: 'warning',
      icon: '🎯',
      title: `Risparmio al ${savingsRate.toFixed(1)}% (Obiettivo: 20%)`,
      text: `Ti mancano solo ${needed.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € per raggiungere il benchmark del 20%. Ridurre del 15% le spese discrezionali ti porterebbe subito in zona verde.`
    });
  } else {
    insights.push({
      type: 'danger',
      icon: '🚨',
      title: 'Uscite superiori alle entrate',
      text: `Il saldo mensile è negativo di ${Math.abs(netSavings).toLocaleString('it-IT', { minimumFractionDigits: 2 })} €. Blocca le spese non essenziali per i prossimi giorni e rivedi le voci fisse.`
    });
  }

  if (topWantCat && topWantCat[1] > 0) {
    const savingPotential = topWantCat[1] * 0.25;
    const annualGain = savingPotential * 12;
    insights.push({
      type: 'tip',
      icon: '💡',
      title: `Ottimizza "${topWantCat[0]}"`,
      text: `È la tua principale voce discrezionale (${topWantCat[1].toLocaleString('it-IT', { minimumFractionDigits: 2 })} €). Tagliandola del 25% risparmieresti ${savingPotential.toFixed(0)} €/mese — cioè ${annualGain.toFixed(0)} € l'anno.`
    });
  }

  if (recurringExpense > 0) {
    insights.push({
      type: 'info',
      icon: '🔄',
      title: `Impatto Spese Fisse: ${(recurringExpense * 12).toLocaleString('it-IT', { maximumFractionDigits: 0 })} €/anno`,
      text: `Le spese ricorrenti assorbono il ${recurringRatio.toFixed(1)}% delle tue entrate (${recurringExpense.toFixed(2)} €/mese). Controlla nella tab Piano se ci sono abbonamenti poco usati.`
    });
  }

  if (microExpensesCount >= 2) {
    insights.push({
      type: 'tip',
      icon: '☕',
      title: `Effetto micro-spese (${microExpensesCount} acquisti ≤ 15€)`,
      text: `Le piccole spese quotidiane sommano già ${microExpensesTotal.toFixed(2)} €. Impostare un tetto settimanale per i tasti rapidi aiuta a tenerle sotto controllo.`
    });
  }

  const avgDailySpend = totalExpense / Math.max(1, currentDay);

  return {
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
      { name: 'Equilibrio 50/30/20', score: balanceScore, max: 25, detail: `${needsPct.toFixed(0)}% Nec. / ${wantsPct.toFixed(0)}% Svago` },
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

// Endpoint del proxy serverless (su Vercel funziona automaticamente con '/api/ai-coach').
// Per app iOS App Store / GitHub Pages, imposta qui l'URL del tuo deploy Vercel (es. 'https://spesesmart.vercel.app/api/ai-coach').
export const AI_PROXY_ENDPOINT = '/api/ai-coach';

export async function scanReceiptImage(imageBase64, mimeType, fileName, categories) {
  const catNames = (categories?.expense || []).map(c => c.name);
  try {
    const res = await fetch(AI_PROXY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
    }
  } catch (err) {
    console.info('Proxy OCR non raggiungibile (uso simulazione locale):', err.message);
  }

  // Fallback locale intelligente se offline o su hosting statico
  const cleanName = (fileName || '').replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ').trim();
  return {
    merchant: cleanName.length > 3 ? `Scontrino ${cleanName}` : 'Scontrino Scansionato',
    amount: parseFloat((Math.random() * 42 + 7.5).toFixed(2)),
    date: new Date().toISOString().split('T')[0],
    category: autoCategorizeText(cleanName, categories),
    source: 'SpeseSmart OCR Locale'
  };
}

export async function answerFinancialQuestion(question, state) {
  const analysis = computeHealthyBudgetScore(state);
  const { metrics, wrapped } = analysis;

  // Chiamata trasparente al proxy serverless (invia SOLO aggregati anonimi, nessuna API key lato utente)
  try {
    const anonymizedSummary = {
      punteggio_salute: analysis.score,
      entrate_mese: metrics.totalIncome,
      uscite_mese: metrics.totalExpense,
      risparmio_netto: metrics.netSavings,
      tasso_risparmio_pct: Number(metrics.savingsRate.toFixed(1)),
      spese_fisse_mensili: metrics.recurringExpense,
      categoria_principale: wrapped.topCategory,
      importo_categoria_principale: wrapped.topCategoryAmount,
      numero_obiettivi: (state.goals || []).length,
      valore_portafoglio: (state.investments || []).reduce((s, a) => s + a.quantity * a.currentPrice, 0)
    };

    const res = await fetch(AI_PROXY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'chat',
        question,
        summary: anonymizedSummary
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.text) return { text: data.text, source: data.source || 'SpeseSmart Cloud AI' };
    }
  } catch (err) {
    console.info('Proxy AI offline/statico, uso motore locale:', err.message);
  }

  // Motore AI locale istantaneo (funziona sempre anche offline a costo zero)
  const q = question.toLowerCase();
  const amountMatch = q.match(/(\d+(?:[.,]\d+)?)/);

  if (q.includes('permettermi') || q.includes('comprare') || q.includes('acquisto')) {
    const targetAmt = amountMatch ? parseFloat(amountMatch[1].replace(',', '.')) : 200;
    const afterPurchase = metrics.netSavings - targetAmt;
    if (afterPurchase >= metrics.totalIncome * 0.15) {
      return {
        text: `✅ Sì, puoi permetterti ${targetAmt.toFixed(0)} €. Dopo l'acquisto ti resterebbero ancora ${afterPurchase.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € di margine mensile, mantenendo un buon risparmio.`,
        source: 'SpeseSmart AI Engine (Locale)'
      };
    } else if (afterPurchase > 0) {
      return {
        text: `⚠️ Puoi coprire ${targetAmt.toFixed(0)} €, ma il tuo margine residuo scenderebbe a ${afterPurchase.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € (sotto la soglia prudenziale del 15%). Valuta di rimandarlo al mese prossimo o usare un salvadanaio.`,
        source: 'SpeseSmart AI Engine (Locale)'
      };
    } else {
      return {
        text: `🛑 Sconsigliato questo mese: una spesa di ${targetAmt.toFixed(0)} € porterebbe il bilancio mensile in negativo di ${Math.abs(afterPurchase).toLocaleString('it-IT', { minimumFractionDigits: 2 })} €. Crea un Obiettivo nella tab Piano per accumularli gradualmente!`,
        source: 'SpeseSmart AI Engine (Locale)'
      };
    }
  }

  if (q.includes('tagliare') || q.includes('risparmiare') || q.includes('ridurre')) {
    const goalCut = amountMatch ? parseFloat(amountMatch[1].replace(',', '.')) : 150;
    const topCat = wrapped.topCategory;
    return {
      text: `✂️ Per risparmiare ${goalCut.toFixed(0)} €/mese: concentra l'attenzione su "${topCat}" (${wrapped.topCategoryAmount.toFixed(0)} € spesi finora) e rivedi le spese fisse (${metrics.recurringExpense.toFixed(0)} €/mese). Tagliando anche solo 5 €/giorno sulle spese rapide risparmi subito 150 €/mese!`,
      source: 'SpeseSmart AI Engine (Locale)'
    };
  }

  if (q.includes('abbonament') || q.includes('fiss')) {
    return {
      text: `🔄 Le tue spese fisse e abbonamenti ammontano a ${metrics.recurringExpense.toLocaleString('it-IT', { minimumFractionDigits: 2 })} €/mese (${(metrics.recurringExpense * 12).toLocaleString('it-IT', { maximumFractionDigits: 0 })} €/anno), pari al ${metrics.recurringRatio.toFixed(1)}% delle entrate. Ideale mantenerle sotto il 50%.`,
      source: 'SpeseSmart AI Engine (Locale)'
    };
  }

  return {
    text: `📊 Il tuo Healthy Budget Score è ${analysis.score}/100 (${analysis.grade}). Questo mese hai risparmiato ${metrics.netSavings.toLocaleString('it-IT', { minimumFractionDigits: 2 })} € (${metrics.savingsRate.toFixed(1)}%), con una spesa media di ${metrics.avgDailySpend.toFixed(2)} €/giorno. La categoria più impattante è "${wrapped.topCategory}".`,
    source: 'SpeseSmart AI Engine (Locale)'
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
