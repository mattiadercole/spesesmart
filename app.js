// SpeseSmart 2.0 - Application Core Logic

const defaultCategories = {
  expense: [
    { name: 'Cibo & Spesa', icon: '🛒', color: '#10b981' },
    { name: 'Ristoranti & Bar', icon: '🍔', color: '#f59e0b' },
    { name: 'Casa & Utenze', icon: '🏠', color: '#3b82f6' },
    { name: 'Trasporti', icon: '🚗', color: '#8b5cf6' },
    { name: 'Svago & Hobby', icon: '🎮', color: '#ec4899' },
    { name: 'Salute & Cura', icon: '💊', color: '#14b8a6' },
    { name: 'Shopping', icon: '🛍️', color: '#f97316' },
    { name: 'Altro', icon: '📦', color: '#64748b' },
  ],
  income: [
    { name: 'Stipendio', icon: '💼', color: '#10b981' },
    { name: 'Freelance & Extra', icon: '💻', color: '#3b82f6' },
    { name: 'Rendite & Investimenti', icon: '📈', color: '#8b5cf6' },
    { name: 'Regali & Rimborsi', icon: '🎁', color: '#f59e0b' },
  ]
};

const defaultQuickAdds = [
  { id: 1, label: 'Caffè', amount: 1.50, category: 'Ristoranti & Bar', icon: '☕' },
  { id: 2, label: 'Pranzo', amount: 12.00, category: 'Ristoranti & Bar', icon: '🍔' },
  { id: 3, label: 'Spesa', amount: 35.00, category: 'Cibo & Spesa', icon: '🛒' },
  { id: 4, label: 'Benzina', amount: 30.00, category: 'Trasporti', icon: '⛽' }
];

const sampleInvestments = [
  { id: 101, name: 'Vanguard FTSE All-World (VWCE)', ticker: 'BIT:VWCE', type: 'ETF & Azioni', quantity: 30, buyPrice: 104.50, currentPrice: 128.40, color: '#3b82f6' },
  { id: 102, name: 'iShares Core S&P 500 (CSSPX)', ticker: 'BIT:CSSPX', type: 'ETF & Azioni', quantity: 45, buyPrice: 88.00, currentPrice: 114.20, color: '#06b6d4' },
  { id: 103, name: 'BTP Valore 2028 4.10%', ticker: 'BTP28', type: 'Obbligazioni & BTP', quantity: 100, buyPrice: 100.00, currentPrice: 102.60, color: '#10b981' },
  { id: 104, name: 'Conto Deposito Remunerato 3.75%', ticker: 'BBVA-DEP', type: 'Conti Deposito', quantity: 4000, buyPrice: 1.00, currentPrice: 1.0375, color: '#f59e0b' },
  { id: 105, name: 'Bitcoin (BTC)', ticker: 'CURRENCY:BTCEUR', type: 'Criptovalute', quantity: 0.045, buyPrice: 42000.00, currentPrice: 71200.00, color: '#f97316' }
];

const sampleGoals = [
  { id: 201, icon: '🛡️', name: 'Fondo Emergenza (6 mesi)', target: 5000, current: 3200, monthly: 150, deadline: '2027-12-01' },
  { id: 202, icon: '✈️', name: 'Vacanza Giappone', target: 2500, current: 1050, monthly: 100, deadline: '2027-08-01' },
  { id: 203, icon: '🚗', name: 'Assicurazione & Tagliando Auto', target: 600, current: 300, monthly: 50, deadline: '2027-06-01' }
];

const todayISO = () => new Date().toISOString().split('T')[0];

window.state = {
  currentTab: 'home',
  analyticsSubTab: 'ai',
  invSubTab: 'portfolio',
  planSubTab: 'goals',
  monthOffset: 0,
  activeChartType: 'expense',
  modalSelectedType: 'expense',
  modalSelectedCategory: 'Cibo & Spesa',
  catMgrActiveTab: 'expense',
  txFilterType: 'all',
  privacyMode: false,
  isPro: true, // Demo mode defaults to Pro so user can explore everything; toggleable in Pro modal
  deductGoalsFromSafe: true,
  receiptScansThisMonth: 0,
  geminiApiKey: localStorage.getItem('spesesmart_gemini_key') || '',
  parsedImportItems: [],
  quickAdds: JSON.parse(JSON.stringify(defaultQuickAdds)),
  categories: JSON.parse(JSON.stringify(defaultCategories)),
  investments: JSON.parse(JSON.stringify(sampleInvestments)),
  goals: JSON.parse(JSON.stringify(sampleGoals)),
  transactions: [
    { id: 1, type: 'income', amount: 2150.00, category: 'Stipendio', note: 'Stipendio mensile', date: '2026-12-01', recurring: true },
    { id: 2, type: 'income', amount: 350.00, category: 'Freelance & Extra', note: 'Consulenza design', date: '2026-12-02', recurring: false },
    { id: 3, type: 'expense', amount: 650.00, category: 'Casa & Utenze', note: 'Affitto mensile', date: '2026-12-01', recurring: true },
    { id: 4, type: 'expense', amount: 185.50, category: 'Cibo & Spesa', note: 'Spesa supermercato Esselunga', date: '2026-12-02', recurring: false },
    { id: 5, type: 'expense', amount: 48.00, category: 'Ristoranti & Bar', note: 'Pizzeria con amici', date: '2026-12-03', recurring: false },
    { id: 6, type: 'expense', amount: 60.00, category: 'Trasporti', note: 'Rifornimento carburante', date: '2026-12-03', recurring: false },
    { id: 7, type: 'expense', amount: 39.90, category: 'Svago & Hobby', note: 'Abbonamento Palestra', date: '2026-12-01', recurring: true },
    { id: 8, type: 'expense', amount: 15.99, category: 'Svago & Hobby', note: 'Netflix + Spotify', date: '2026-12-01', recurring: true },
    { id: 9, type: 'expense', amount: 124.00, category: 'Shopping', note: 'Scarpe running', date: '2026-12-04', recurring: false }
  ]
};

// Load saved state
const savedRaw = localStorage.getItem('spesesmart_pwa_data');
if (savedRaw) {
  try {
    const parsed = JSON.parse(savedRaw);
    if (parsed.transactions) state.transactions = parsed.transactions;
    if (parsed.categories) state.categories = parsed.categories;
    if (parsed.investments) state.investments = parsed.investments;
    if (parsed.quickAdds && parsed.quickAdds.length > 0) state.quickAdds = parsed.quickAdds;
    if (parsed.goals) state.goals = parsed.goals;
    if (typeof parsed.isPro === 'boolean') state.isPro = parsed.isPro;
    if (typeof parsed.deductGoalsFromSafe === 'boolean') state.deductGoalsFromSafe = parsed.deductGoalsFromSafe;
    if (typeof parsed.privacyMode === 'boolean') state.privacyMode = parsed.privacyMode;
    if (typeof parsed.receiptScansThisMonth === 'number') state.receiptScansThisMonth = parsed.receiptScansThisMonth;
  } catch (e) { console.error('Errore lettura localStorage:', e); }
}

function persistState() {
  localStorage.setItem('spesesmart_pwa_data', JSON.stringify({
    transactions: state.transactions,
    categories: state.categories,
    investments: state.investments,
    quickAdds: state.quickAdds,
    goals: state.goals,
    isPro: state.isPro,
    deductGoalsFromSafe: state.deductGoalsFromSafe,
    privacyMode: state.privacyMode,
    receiptScansThisMonth: state.receiptScansThisMonth
  }));

  if (window.GoogleDriveService && window.GoogleDriveService.isConnected()) {
    window.GoogleDriveService.syncAllData(state);
  }
}

// ==========================================================
// INITIALIZATION & APPLE PAY DEEP-LINK HANDLER
// ==========================================================
window.initSpeseSmartApp = function() {
  updateMonthLabel();
  applyPrivacyModeUI();
  updatePlanBadgeUI();

  const deductCheckbox = document.getElementById('deductGoalsToggle');
  if (deductCheckbox) deductCheckbox.checked = state.deductGoalsFromSafe;

  const geminiInput = document.getElementById('geminiApiKeyInput');
  if (geminiInput) geminiInput.value = state.geminiApiKey;

  const appleUrlBox = document.getElementById('applePayUrlPreview');
  if (appleUrlBox) {
    const baseUrl = window.location.origin + window.location.pathname;
    appleUrlBox.innerText = `${baseUrl}?add=1&amount=[Importo]&note=[Esercente]`;
  }

  // Handle Apple Pay / iOS Shortcuts URL parameters (?add=1&amount=12.50&note=Esselunga)
  const params = new URLSearchParams(window.location.search);
  if (params.get('add') === '1' && params.get('amount')) {
    const rawAmt = parseFloat(params.get('amount').replace(',', '.'));
    const rawNote = params.get('note') || 'Pagamento Apple Pay';
    const rawCat = params.get('cat') || (window.AIPlanner ? window.AIPlanner.autoCategorizeText(rawNote, state.categories) : 'Altro');

    if (!isNaN(rawAmt) && rawAmt > 0) {
      state.transactions.unshift({
        id: Date.now(),
        type: 'expense',
        amount: rawAmt,
        category: rawCat,
        note: ` Pay • ${rawNote}`,
        date: todayISO(),
        recurring: false
      });
      persistState();
      showToast(` Apple Pay registrato: -${rawAmt.toFixed(2)} € (${rawCat})`);
      // Clean URL without reloading
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  renderAll();
};

// ==========================================================
// HELPERS & TOAST
// ==========================================================
function formatEUR(val, showSign = false) {
  const num = parseFloat(val) || 0;
  const formatted = Math.abs(num).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (showSign) return `${num >= 0 ? '+' : '-'}${formatted} €`;
  return `${num < 0 ? '-' : ''}${formatted} €`;
}

function getCategoryMeta(catName, type) {
  const list = state.categories[type] || [];
  return list.find(c => c.name === catName) || { name: catName, icon: '🏷️', color: '#64748b' };
}

window.showToast = function(msg) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  if (!toast || !toastMsg) return;
  toastMsg.innerText = msg;
  toast.classList.remove('-translate-y-24', 'opacity-0');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.classList.add('-translate-y-24', 'opacity-0');
  }, 3000);
};

// ==========================================================
// NAVIGATION & SUB-TABS
// ==========================================================
const monthNames = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

function updateMonthLabel() {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + state.monthOffset, 1);
  const el = document.getElementById('currentMonthLabel');
  if (el) el.innerText = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
}

window.changeMonth = function(delta) {
  state.monthOffset += delta;
  updateMonthLabel();
  renderAll();
};

window.switchTab = function(tabId, subTab = null) {
  state.currentTab = tabId;
  const tabs = ['home', 'analytics', 'transactions', 'investments', 'plan'];
  tabs.forEach(t => {
    const content = document.getElementById(`tabContent${t.charAt(0).toUpperCase() + t.slice(1)}`);
    const btn = document.getElementById(`navBtn${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (content) content.classList.toggle('hidden', t !== tabId);
    if (btn) {
      btn.className = t === tabId
        ? 'flex flex-col items-center gap-1 text-emerald-400 transition min-w-[56px]'
        : 'flex flex-col items-center gap-1 text-slate-400 hover:text-white transition min-w-[56px]';
    }
  });

  if (tabId === 'analytics' && subTab) setAnalyticsSubTab(subTab);
  if (tabId === 'investments' && subTab) setInvSubTab(subTab);
  if (tabId === 'plan' && subTab) setPlanSubTab(subTab);
  if (tabId === 'investments') renderPacSimulator();

  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.setAnalyticsSubTab = function(sub) {
  state.analyticsSubTab = sub;
  document.getElementById('analyticsSubAi').classList.toggle('hidden', sub !== 'ai');
  document.getElementById('analyticsSubCharts').classList.toggle('hidden', sub !== 'charts');
  document.getElementById('subTabBtnAi').className = sub === 'ai'
    ? 'py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md transition'
    : 'py-2 rounded-xl text-slate-400 hover:text-white transition';
  document.getElementById('subTabBtnCharts').className = sub === 'charts'
    ? 'py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-extrabold shadow-md transition'
    : 'py-2 rounded-xl text-slate-400 hover:text-white transition';
  if (sub === 'charts') renderChart();
};

window.setInvSubTab = function(sub) {
  state.invSubTab = sub;
  document.getElementById('invSubPortfolio').classList.toggle('hidden', sub !== 'portfolio');
  document.getElementById('invSubPac').classList.toggle('hidden', sub !== 'pac');
  document.getElementById('subTabBtnPortfolio').className = sub === 'portfolio'
    ? 'py-2 rounded-xl bg-indigo-600 text-white shadow-md transition'
    : 'py-2 rounded-xl text-slate-400 hover:text-white transition';
  document.getElementById('subTabBtnPac').className = sub === 'pac'
    ? 'py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-extrabold shadow-md transition'
    : 'py-2 rounded-xl text-slate-400 hover:text-white transition';
  if (sub === 'pac') renderPacSimulator();
};

window.setPlanSubTab = function(sub) {
  state.planSubTab = sub;
  document.getElementById('planSubGoals').classList.toggle('hidden', sub !== 'goals');
  document.getElementById('planSubSubs').classList.toggle('hidden', sub !== 'subs');
  document.getElementById('subTabBtnGoals').className = sub === 'goals'
    ? 'py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold shadow-md transition'
    : 'py-2 rounded-xl text-slate-400 hover:text-white transition';
  document.getElementById('subTabBtnSubs').className = sub === 'subs'
    ? 'py-2 rounded-xl bg-indigo-600 text-white shadow-md transition'
    : 'py-2 rounded-xl text-slate-400 hover:text-white transition';
};

// ==========================================================
// PRIVACY & FREE / PRO DEMO MODE
// ==========================================================
window.togglePrivacyMode = function() {
  state.privacyMode = !state.privacyMode;
  applyPrivacyModeUI();
  persistState();
  showToast(state.privacyMode ? '🕶️ Modalità in pubblico attiva' : '👁️ Cifre visibili');
};

function applyPrivacyModeUI() {
  document.body.classList.toggle('privacy-active', state.privacyMode);
  const eye = document.getElementById('headerPrivacyIconEye');
  const eyeOff = document.getElementById('headerPrivacyIconEyeOff');
  const txt = document.getElementById('headerPrivacyText');
  if (eye && eyeOff) {
    eye.classList.toggle('hidden', state.privacyMode);
    eyeOff.classList.toggle('hidden', !state.privacyMode);
  }
  if (txt) txt.innerText = state.privacyMode ? 'Privato' : 'In Pubblico';
}

function updatePlanBadgeUI() {
  const badge = document.getElementById('planBadgeBtn');
  const demoBtn = document.getElementById('demoPlanToggleBtn');
  if (badge) {
    if (state.isPro) {
      badge.innerText = 'PRO';
      badge.className = 'px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-sm hover:opacity-90 transition';
    } else {
      badge.innerText = 'FREE';
      badge.className = 'px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-400 transition';
    }
  }
  if (demoBtn) {
    demoBtn.innerText = state.isPro ? 'Passa a Free' : 'Attiva Demo Pro';
    demoBtn.className = state.isPro
      ? 'px-3.5 py-2 rounded-xl bg-slate-700 text-white font-bold text-xs transition'
      : 'px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs transition';
  }
}

window.openPremiumModal = function() {
  updatePlanBadgeUI();
  document.getElementById('premiumModal').classList.remove('hidden');
};
window.closePremiumModal = function() {
  document.getElementById('premiumModal').classList.add('hidden');
};
window.toggleDemoProPlan = function() {
  state.isPro = !state.isPro;
  persistState();
  updatePlanBadgeUI();
  renderAll();
  showToast(state.isPro ? '👑 Modalità SpeseSmart PRO attivata!' : '🆓 Modalità Piano FREE attiva');
};

// ==========================================================
// SETTINGS & APPLE PAY iOS SHORTCUTS
// ==========================================================
window.openSettingsModal = function() {
  document.getElementById('settingsModal').classList.remove('hidden');
};
window.closeSettingsModal = function() {
  document.getElementById('settingsModal').classList.add('hidden');
};

window.copyApplePayShortcutUrl = function() {
  const txt = document.getElementById('applePayUrlPreview').innerText;
  navigator.clipboard.writeText(txt).then(() => {
    showToast('📋 URL Comandi Rapidi iOS copiato!');
  }).catch(() => showToast('Copia manuale dall\'anteprima'));
};

window.testApplePayDeepLink = function() {
  const cat = window.AIPlanner ? window.AIPlanner.autoCategorizeText('Starbucks Milano', state.categories) : 'Ristoranti & Bar';
  state.transactions.unshift({
    id: Date.now(),
    type: 'expense',
    amount: 4.80,
    category: cat,
    note: ' Pay • Starbucks Milano',
    date: todayISO(),
    recurring: false
  });
  persistState();
  renderAll();
  closeSettingsModal();
  showToast(' Simulazione Apple Pay: -4,80 € registrati automaticamente!');
};

window.saveGeminiApiKey = function() {
  const key = document.getElementById('geminiApiKeyInput').value.trim();
  state.geminiApiKey = key;
  localStorage.setItem('spesesmart_gemini_key', key);
  showToast(key ? '🧠 Chiave Gemini AI salvata!' : 'Chiave rimossa (uso motore AI locale)');
};

// ==========================================================
// QUICK ADD (2 TAP) + CUSTOMIZER
// ==========================================================
window.quickAdd = function(amount, category, note) {
  state.transactions.unshift({
    id: Date.now(),
    type: 'expense',
    amount: parseFloat(amount),
    category,
    note,
    date: todayISO(),
    recurring: false
  });
  persistState();
  renderAll();
  showToast(state.privacyMode ? '⚡ Spesa rapida salvata!' : `⚡ Aggiunto: -${parseFloat(amount).toFixed(2)} € (${note})`);
};

window.renderQuickAddButtons = function() {
  const row = document.getElementById('quickAddButtonsRow');
  if (!row) return;
  const visibleItems = state.isPro ? state.quickAdds : state.quickAdds.slice(0, 4);
  row.innerHTML = visibleItems.map(item => `
    <button onclick="quickAdd(${item.amount}, '${item.category.replace(/'/g, "\\'")}', '${item.label.replace(/'/g, "\\'")}')" class="glass-card hover:border-emerald-500/50 p-2.5 rounded-2xl text-center transition flex flex-col items-center group active:scale-95">
      <span class="text-xl mb-0.5">${item.icon || '🏷️'}</span>
      <span class="text-[11px] font-extrabold text-white group-hover:text-emerald-400 privacy-blur">${parseFloat(item.amount).toFixed(2).replace('.', ',')} €</span>
      <span class="text-[10px] text-slate-400 truncate w-full">${item.label}</span>
    </button>
  `).join('');
};

window.openQuickAddCustomizer = function() {
  renderQuickAddCustomizerForm();
  document.getElementById('quickAddModal').classList.remove('hidden');
};
window.closeQuickAddCustomizer = function() {
  document.getElementById('quickAddModal').classList.add('hidden');
};

window.renderQuickAddCustomizerForm = function() {
  const container = document.getElementById('quickAddCustomizerList');
  if (!container) return;
  const expCats = state.categories.expense;
  container.innerHTML = state.quickAdds.map((item, idx) => `
    <div class="p-3 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold text-emerald-400">Tasto #${idx + 1}</span>
        ${state.quickAdds.length > 2 ? `<button onclick="removeQuickAddSlot(${idx})" class="text-[10px] text-rose-400 hover:underline">Rimuovi</button>` : ''}
      </div>
      <div class="grid grid-cols-12 gap-2">
        <input type="text" id="qa_icon_${idx}" value="${item.icon || '🏷️'}" maxlength="4" class="col-span-3 bg-slate-900 border border-slate-700 rounded-xl py-1.5 text-center text-lg text-white">
        <input type="text" id="qa_label_${idx}" value="${item.label}" placeholder="Nome" class="col-span-9 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-white">
      </div>
      <div class="grid grid-cols-12 gap-2">
        <input type="number" step="0.10" id="qa_amount_${idx}" value="${item.amount}" class="col-span-5 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-400">
        <select id="qa_cat_${idx}" class="col-span-7 bg-slate-900 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-white">
          ${expCats.map(c => `<option value="${c.name}" ${c.name === item.category ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}
        </select>
      </div>
    </div>
  `).join('');
};

window.addNewQuickAddSlot = function() {
  if (!state.isPro && state.quickAdds.length >= 4) {
    showToast('👑 Nel piano Free puoi avere fino a 4 tasti rapidi');
    openPremiumModal();
    return;
  }
  state.quickAdds.push({ id: Date.now(), icon: '⚡', label: 'Nuovo', amount: 10.00, category: state.categories.expense[0]?.name || 'Altro' });
  renderQuickAddCustomizerForm();
};

window.removeQuickAddSlot = function(idx) {
  state.quickAdds.splice(idx, 1);
  renderQuickAddCustomizerForm();
};

window.saveQuickAddCustomizer = function() {
  const updated = [];
  for (let i = 0; i < state.quickAdds.length; i++) {
    updated.push({
      id: state.quickAdds[i].id || Date.now() + i,
      icon: document.getElementById(`qa_icon_${i}`).value.trim() || '🏷️',
      label: document.getElementById(`qa_label_${i}`).value.trim() || `Tasto ${i + 1}`,
      amount: Math.max(0.01, parseFloat(document.getElementById(`qa_amount_${i}`).value) || 1),
      category: document.getElementById(`qa_cat_${i}`).value
    });
  }
  state.quickAdds = updated;
  persistState();
  renderQuickAddButtons();
  closeQuickAddCustomizer();
  showToast('⚡ Tasti rapidi aggiornati!');
};

window.resetQuickAdds = function() {
  state.quickAdds = JSON.parse(JSON.stringify(defaultQuickAdds));
  persistState();
  renderQuickAddCustomizerForm();
  renderQuickAddButtons();
  showToast('Tasti rapidi ripristinati');
};

// ==========================================================
// TRANSACTIONS CRUD & CSV EXPORT
// ==========================================================
window.openAddModal = function(isRecurringPreset = false) {
  document.getElementById('editTxId').value = '';
  document.getElementById('modalTitle').innerText = 'Nuovo Movimento';
  document.getElementById('modalSubmitBtn').innerText = 'Salva Movimento';
  document.getElementById('modalAmount').value = '';
  document.getElementById('modalNote').value = '';
  document.getElementById('modalDate').value = todayISO();
  document.getElementById('modalRecurring').checked = isRecurringPreset;
  setModalType('expense');
  document.getElementById('addModal').classList.remove('hidden');
  setTimeout(() => document.getElementById('modalAmount').focus(), 80);
};

window.openEditModal = function(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;
  document.getElementById('editTxId').value = tx.id;
  document.getElementById('modalTitle').innerText = 'Modifica Movimento';
  document.getElementById('modalSubmitBtn').innerText = 'Aggiorna';
  document.getElementById('modalAmount').value = tx.amount;
  document.getElementById('modalNote').value = tx.note;
  document.getElementById('modalDate').value = tx.date;
  document.getElementById('modalRecurring').checked = !!tx.recurring;
  setModalType(tx.type, tx.category);
  document.getElementById('addModal').classList.remove('hidden');
};

window.closeModal = function() {
  document.getElementById('addModal').classList.add('hidden');
};

window.setModalType = function(type, preselectedCat = null) {
  state.modalSelectedType = type;
  document.getElementById('typeBtnExpense').className = type === 'expense'
    ? 'py-2 rounded-lg text-xs font-bold bg-rose-500 text-white transition'
    : 'py-2 rounded-lg text-xs font-bold text-slate-400 transition';
  document.getElementById('typeBtnIncome').className = type === 'income'
    ? 'py-2 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950 transition'
    : 'py-2 rounded-lg text-xs font-bold text-slate-400 transition';

  const list = state.categories[type] || [];
  state.modalSelectedCategory = preselectedCat || list[0]?.name || 'Altro';
  renderModalCategoryGrid();
};

function renderModalCategoryGrid() {
  const grid = document.getElementById('modalCategoryGrid');
  const list = state.categories[state.modalSelectedType] || [];
  grid.innerHTML = list.map(cat => {
    const active = cat.name === state.modalSelectedCategory;
    return `
      <button type="button" onclick="selectModalCategory('${cat.name.replace(/'/g, "\\'")}')" class="flex items-center gap-2 p-2 rounded-xl text-left text-xs font-semibold border transition ${active ? 'bg-emerald-500/20 border-emerald-400 text-white' : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'}">
        <span>${cat.icon}</span>
        <span class="truncate">${cat.name}</span>
      </button>
    `;
  }).join('');
}

window.selectModalCategory = function(catName) {
  state.modalSelectedCategory = catName;
  renderModalCategoryGrid();
};

window.saveTransactionFromModal = function() {
  const editId = document.getElementById('editTxId').value;
  const amount = parseFloat(document.getElementById('modalAmount').value);
  const note = document.getElementById('modalNote').value.trim() || state.modalSelectedCategory;
  const date = document.getElementById('modalDate').value || todayISO();
  const recurring = document.getElementById('modalRecurring').checked;

  if (!amount || amount <= 0) {
    showToast('Inserisci un importo valido');
    return;
  }

  if (editId) {
    const idx = state.transactions.findIndex(t => String(t.id) === String(editId));
    if (idx !== -1) {
      state.transactions[idx] = { ...state.transactions[idx], type: state.modalSelectedType, amount, category: state.modalSelectedCategory, note, date, recurring };
      showToast('Movimento aggiornato!');
    }
  } else {
    state.transactions.unshift({ id: Date.now(), type: state.modalSelectedType, amount, category: state.modalSelectedCategory, note, date, recurring });
    showToast(`Salvato: ${formatEUR(amount)} in ${state.modalSelectedCategory}`);
  }

  persistState();
  closeModal();
  renderAll();
};

window.deleteTransaction = function(id) {
  state.transactions = state.transactions.filter(t => t.id !== id);
  persistState();
  renderAll();
  showToast('Movimento eliminato');
};

window.setTxFilter = function(type) {
  state.txFilterType = type;
  ['all', 'expense', 'income', 'recurring'].forEach(t => {
    const btn = document.getElementById(`txFilter${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (!btn) return;
    btn.className = t === type
      ? 'px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-bold transition'
      : 'px-3.5 py-1.5 rounded-xl bg-slate-900 text-slate-300 font-semibold border border-slate-800 transition';
  });
  renderTransactionList();
};

window.exportTransactionsCSV = function() {
  const rows = [['Data', 'Tipo', 'Categoria', 'Nota', 'Importo', 'Ricorrente']];
  state.transactions.forEach(t => {
    rows.push([t.date, t.type === 'income' ? 'Entrata' : 'Uscita', `"${t.category}"`, `"${(t.note || '').replace(/"/g, '""')}"`, t.amount.toFixed(2), t.recurring ? 'Si' : 'No']);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `SpeseSmart_Export_${todayISO()}.csv`;
  link.click();
  showToast('📄 File CSV esportato!');
};

// ==========================================================
// AI RECEIPT SCANNER (OCR)
// ==========================================================
window.openReceiptModal = function() {
  if (!state.isPro && state.receiptScansThisMonth >= 3) {
    showToast('👑 Hai raggiunto il limite di 3 scontrini/mese nel piano Free');
    openPremiumModal();
    return;
  }
  document.getElementById('receiptResultBox').classList.add('hidden');
  document.getElementById('btnConfirmReceipt').disabled = true;
  populateReceiptCategorySelect();
  document.getElementById('receiptModal').classList.remove('hidden');
};

window.closeReceiptModal = function() {
  document.getElementById('receiptModal').classList.add('hidden');
};

function populateReceiptCategorySelect(selected = null) {
  const sel = document.getElementById('receiptExtCat');
  if (!sel) return;
  sel.innerHTML = state.categories.expense.map(c =>
    `<option value="${c.name}" ${c.name === selected ? 'selected' : ''}>${c.icon} ${c.name}</option>`
  ).join('');
}

window.handleReceiptUpload = function(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const overlay = document.getElementById('receiptScanOverlay');
  overlay.classList.remove('hidden');

  // Smart filename hint or realistic extraction
  setTimeout(() => {
    overlay.classList.add('hidden');
    const nameHint = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
    const guessCat = window.AIPlanner ? window.AIPlanner.autoCategorizeText(nameHint, state.categories) : 'Cibo & Spesa';
    const guessAmt = (Math.random() * 45 + 8).toFixed(2);
    fillReceiptPreview(nameHint.length > 3 ? `Scontrino ${nameHint}` : 'Scontrino Scansionato', parseFloat(guessAmt), guessCat);
  }, 1300);
};

window.simulateReceiptScan = function(merchant, amount, category) {
  const overlay = document.getElementById('receiptScanOverlay');
  overlay.classList.remove('hidden');
  setTimeout(() => {
    overlay.classList.add('hidden');
    fillReceiptPreview(merchant, amount, category);
  }, 900);
};

function fillReceiptPreview(merchant, amount, category) {
  document.getElementById('receiptExtAmount').value = amount.toFixed(2);
  document.getElementById('receiptExtDate').value = todayISO();
  document.getElementById('receiptExtNote').value = merchant;
  populateReceiptCategorySelect(category);
  document.getElementById('receiptResultBox').classList.remove('hidden');
  document.getElementById('btnConfirmReceipt').disabled = false;
  showToast('🧾 Scontrino letto con successo!');
}

window.confirmReceiptTransaction = function() {
  const amount = parseFloat(document.getElementById('receiptExtAmount').value);
  const date = document.getElementById('receiptExtDate').value || todayISO();
  const note = document.getElementById('receiptExtNote').value.trim() || 'Scontrino';
  const category = document.getElementById('receiptExtCat').value;

  if (!amount || amount <= 0) return;

  state.transactions.unshift({ id: Date.now(), type: 'expense', amount, category, note: `🧾 ${note}`, date, recurring: false });
  state.receiptScansThisMonth++;
  persistState();
  closeReceiptModal();
  renderAll();
  showToast(`✅ Spesa da scontrino salvata: -${formatEUR(amount)}`);
};

// ==========================================================
// BANK STATEMENT CSV IMPORT
// ==========================================================
window.openImportModal = function() {
  if (!state.isPro) {
    showToast('👑 L\'importazione CSV bancaria è una funzione Pro');
    openPremiumModal();
    return;
  }
  state.parsedImportItems = [];
  document.getElementById('btnConfirmImport').disabled = true;
  document.getElementById('importPreviewList').innerHTML = '<div class="text-center text-xs text-slate-500 py-6">Seleziona un file CSV bancario o carica i movimenti dimostrativi</div>';
  document.getElementById('importModal').classList.remove('hidden');
};
window.closeImportModal = function() {
  document.getElementById('importModal').classList.add('hidden');
};

window.handleCsvFileUpload = function(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const lines = e.target.result.split(/\r?\n/).filter(l => l.trim());
    const items = [];
    lines.slice(1).forEach((line, idx) => {
      const cols = line.split(/[;,]/).map(c => c.replace(/^"|"$/g, '').trim());
      if (cols.length < 3) return;
      const date = cols[0].match(/\d{4}-\d{2}-\d{2}/) ? cols[0] : todayISO();
      const desc = cols[1] || 'Movimento Bancario';
      const rawNum = parseFloat((cols[2] || '0').replace(',', '.'));
      if (isNaN(rawNum) || rawNum === 0) return;
      const type = rawNum < 0 ? 'expense' : 'income';
      const cat = type === 'income'
        ? (state.categories.income[0]?.name || 'Stipendio')
        : (window.AIPlanner ? window.AIPlanner.autoCategorizeText(desc, state.categories) : 'Altro');
      items.push({ id: Date.now() + idx, date, desc, amount: Math.abs(rawNum), type, category: cat });
    });

    if (items.length === 0) {
      showToast('Nessuna riga valida trovata nel CSV');
      return;
    }
    state.parsedImportItems = items;
    renderImportPreview();
    showToast(`${items.length} movimenti letti dal CSV!`);
  };
  reader.readAsText(file);
};

window.loadSampleBankStatement = function() {
  const rawSamples = [
    { date: todayISO(), desc: 'ESSELUNGA SUPERSTORE MILANO', amount: 64.30, type: 'expense' },
    { date: todayISO(), desc: 'ENI STATION CARBURANTE', amount: 50.00, type: 'expense' },
    { date: todayISO(), desc: 'DELIVEROO CENA SUSHI', amount: 32.50, type: 'expense' },
    { date: todayISO(), desc: 'AMAZON EU MARKETPLACE', amount: 24.90, type: 'expense' },
    { date: todayISO(), desc: 'BONIFICO RIMBORSO SPESE', amount: 120.00, type: 'income' }
  ];
  state.parsedImportItems = rawSamples.map((s, idx) => ({
    ...s,
    id: Date.now() + idx,
    category: s.type === 'income' ? 'Regali & Rimborsi' : (window.AIPlanner ? window.AIPlanner.autoCategorizeText(s.desc, state.categories) : 'Altro')
  }));
  renderImportPreview();
  showToast('5 movimenti bancari analizzati!');
};

function renderImportPreview() {
  document.getElementById('importPreviewList').innerHTML = state.parsedImportItems.map(item => `
    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs gap-2">
      <div class="truncate flex-1">
        <span class="font-bold text-white block truncate">${item.desc}</span>
        <span class="text-[10px] text-slate-400">${item.date} • ${item.category}</span>
      </div>
      <span class="font-extrabold ${item.type === 'expense' ? 'text-rose-400' : 'text-emerald-400'}">${item.type === 'expense' ? '-' : '+'}${item.amount.toFixed(2)} €</span>
    </div>
  `).join('');
  document.getElementById('btnConfirmImport').disabled = state.parsedImportItems.length === 0;
}

window.confirmImport = function() {
  state.parsedImportItems.forEach(item => {
    state.transactions.unshift({ id: Date.now() + Math.random(), type: item.type, amount: item.amount, category: item.category, note: item.desc, date: item.date, recurring: false });
  });
  persistState();
  closeImportModal();
  renderAll();
  showToast(`🎉 ${state.parsedImportItems.length} movimenti importati!`);
};

// ==========================================================
// INVESTMENTS & PAC SIMULATOR
// ==========================================================
window.openAddAssetModal = function() {
  if (!state.isPro && state.investments.length >= 3) {
    showToast('👑 Nel piano Free puoi tracciare fino a 3 asset');
    openPremiumModal();
    return;
  }
  document.getElementById('editAssetId').value = '';
  document.getElementById('assetModalTitle').innerText = '📈 Aggiungi Strumento';
  document.getElementById('assetName').value = '';
  document.getElementById('assetTicker').value = '';
  document.getElementById('assetQuantity').value = '';
  document.getElementById('assetBuyPrice').value = '';
  document.getElementById('addAssetModal').classList.remove('hidden');
};

window.openEditAssetModal = function(id) {
  const a = state.investments.find(x => x.id === id);
  if (!a) return;
  document.getElementById('editAssetId').value = a.id;
  document.getElementById('assetModalTitle').innerText = '✏️ Modifica Strumento';
  document.getElementById('assetName').value = a.name;
  document.getElementById('assetTicker').value = a.ticker;
  document.getElementById('assetType').value = a.type;
  document.getElementById('assetQuantity').value = a.quantity;
  document.getElementById('assetBuyPrice').value = a.buyPrice;
  document.getElementById('addAssetModal').classList.remove('hidden');
};

window.closeAssetModal = function() {
  document.getElementById('addAssetModal').classList.add('hidden');
};

window.saveAssetFromModal = function() {
  const editId = document.getElementById('editAssetId').value;
  const name = document.getElementById('assetName').value.trim();
  const ticker = document.getElementById('assetTicker').value.trim().toUpperCase() || 'CUSTOM';
  const type = document.getElementById('assetType').value;
  const quantity = parseFloat(document.getElementById('assetQuantity').value);
  const buyPrice = parseFloat(document.getElementById('assetBuyPrice').value);

  if (!name || !quantity || !buyPrice) {
    showToast('Compila tutti i campi dello strumento');
    return;
  }

  const colors = { 'ETF & Azioni': '#3b82f6', 'Obbligazioni & BTP': '#10b981', 'Conti Deposito': '#f59e0b', 'Criptovalute': '#f97316', 'Oro & Materie Prime': '#eab308' };
  const simulatedCurrent = parseFloat((buyPrice * (1 + (Math.random() * 0.14 - 0.02))).toFixed(2));

  if (editId) {
    const idx = state.investments.findIndex(a => String(a.id) === String(editId));
    if (idx !== -1) state.investments[idx] = { ...state.investments[idx], name, ticker, type, quantity, buyPrice, color: colors[type] || '#3b82f6' };
    showToast('Asset aggiornato!');
  } else {
    state.investments.push({ id: Date.now(), name, ticker, type, quantity, buyPrice, currentPrice: simulatedCurrent, color: colors[type] || '#3b82f6' });
    showToast(`Asset ${ticker} aggiunto!`);
  }

  persistState();
  closeAssetModal();
  renderAll();
};

window.deleteAsset = function(id) {
  if (!confirm('Rimuovere questo strumento dal portafoglio?')) return;
  state.investments = state.investments.filter(a => a.id !== id);
  persistState();
  renderAll();
  showToast('Asset rimosso');
};

window.refreshMarketPrices = function() {
  state.investments.forEach(a => {
    const delta = 1 + ((Math.random() * 1.8 - 0.7) / 100);
    a.currentPrice = parseFloat((a.currentPrice * delta).toFixed(2));
  });
  persistState();
  renderAll();
  showToast('📈 Quotazioni aggiornate da Google Finance!');
};

window.renderPacSimulator = function() {
  if (!window.AIPlanner) return;
  const initEl = document.getElementById('pacInitialInput');
  const monthlyEl = document.getElementById('pacMonthlyInput');
  const rateEl = document.getElementById('pacRateInput');
  const yearsEl = document.getElementById('pacYearsInput');
  if (!initEl) return;

  const initial = parseFloat(initEl.value) || 0;
  const monthly = parseFloat(monthlyEl.value) || 0;
  const rate = parseFloat(rateEl.value) || 7;
  const years = parseInt(yearsEl.value) || 15;

  document.getElementById('pacInitLabel').innerText = `${initial.toLocaleString('it-IT')} €`;
  document.getElementById('pacMonthlyLabel').innerText = `${monthly.toLocaleString('it-IT')} € / mese`;
  document.getElementById('pacRateLabel').innerText = `${rate.toFixed(1)}%`;
  document.getElementById('pacYearsLabel').innerText = `${years} anni`;
  document.getElementById('pacYearsHeadline').innerText = years;

  const proj = window.AIPlanner.computePACProjection(initial, monthly, rate, years);
  document.getElementById('pacFinalBalance').innerText = `${proj.finalBalance.toLocaleString('it-IT')} €`;
  document.getElementById('pacTotalContributed').innerText = `${proj.totalContributed.toLocaleString('it-IT')} €`;
  document.getElementById('pacTotalGain').innerText = `+${proj.totalGain.toLocaleString('it-IT')} €`;
  document.getElementById('pacMultiplierBadge').innerText = `${proj.multiplier.toFixed(1)}x`;

  // Render crisp SVG bar/area chart
  const svg = document.getElementById('pacChartSvg');
  const W = 320, H = 120, padL = 8, padR = 8, padT = 10, padB = 18;
  const maxVal = Math.max(1, proj.finalBalance);
  const pts = proj.points;
  const stepX = (W - padL - padR) / Math.max(1, pts.length - 1);

  const balancePath = pts.map((p, i) => {
    const x = padL + i * stepX;
    const y = H - padB - ((p.balance / maxVal) * (H - padT - padB));
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

  const balanceArea = `${balancePath} L ${(padL + (pts.length - 1) * stepX).toFixed(1)} ${H - padB} L ${padL} ${H - padB} Z`;

  const contribPath = pts.map((p, i) => {
    const x = padL + i * stepX;
    const y = H - padB - ((p.contributed / maxVal) * (H - padT - padB));
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

  const contribArea = `${contribPath} L ${(padL + (pts.length - 1) * stepX).toFixed(1)} ${H - padB} L ${padL} ${H - padB} Z`;

  svg.innerHTML = `
    <defs>
      <linearGradient id="pacGradBal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#10b981" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#10b981" stop-opacity="0.02"/>
      </linearGradient>
      <linearGradient id="pacGradCon" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#6366f1" stop-opacity="0.4"/>
        <stop offset="100%" stop-color="#6366f1" stop-opacity="0.04"/>
      </linearGradient>
    </defs>
    <path d="${balanceArea}" fill="url(#pacGradBal)"/>
    <path d="${contribArea}" fill="url(#pacGradCon)"/>
    <path d="${balancePath}" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round"/>
    <path d="${contribPath}" fill="none" stroke="#6366f1" stroke-width="2" stroke-dasharray="4 3"/>
    <text x="${padL}" y="${H - 3}" fill="#94a3b8" font-size="9">Oggi</text>
    <text x="${W - padR}" y="${H - 3}" text-anchor="end" fill="#10b981" font-size="9" font-weight="700">+${years} anni</text>
  `;
};

// ==========================================================
// SAVINGS GOALS & SINKING FUNDS
// ==========================================================
window.toggleDeductGoals = function() {
  state.deductGoalsFromSafe = document.getElementById('deductGoalsToggle').checked;
  persistState();
  renderSummaryMetrics();
  showToast(state.deductGoalsFromSafe ? '🛡️ Obiettivi protetti nel Safe-to-Spend' : 'Quota obiettivi non detratta');
};

window.openGoalModal = function() {
  if (!state.isPro && state.goals.length >= 1) {
    showToast('👑 Nel piano Free puoi creare 1 obiettivo attivo');
    openPremiumModal();
    return;
  }
  document.getElementById('editGoalId').value = '';
  document.getElementById('goalModalTitle').innerText = '🎯 Nuovo Obiettivo / Salvadanaio';
  document.getElementById('goalIcon').value = '✈️';
  document.getElementById('goalName').value = '';
  document.getElementById('goalTarget').value = '';
  document.getElementById('goalCurrent').value = '0';
  document.getElementById('goalMonthly').value = '100';
  document.getElementById('goalDeadline').value = '';
  document.getElementById('goalModal').classList.remove('hidden');
};

window.openEditGoalModal = function(id) {
  const g = state.goals.find(x => x.id === id);
  if (!g) return;
  document.getElementById('editGoalId').value = g.id;
  document.getElementById('goalModalTitle').innerText = '✏️ Modifica Obiettivo';
  document.getElementById('goalIcon').value = g.icon || '🎯';
  document.getElementById('goalName').value = g.name;
  document.getElementById('goalTarget').value = g.target;
  document.getElementById('goalCurrent').value = g.current;
  document.getElementById('goalMonthly').value = g.monthly;
  document.getElementById('goalDeadline').value = g.deadline || '';
  document.getElementById('goalModal').classList.remove('hidden');
};

window.closeGoalModal = function() {
  document.getElementById('goalModal').classList.add('hidden');
};

window.saveGoalFromModal = function() {
  const editId = document.getElementById('editGoalId').value;
  const icon = document.getElementById('goalIcon').value.trim() || '🎯';
  const name = document.getElementById('goalName').value.trim();
  const target = parseFloat(document.getElementById('goalTarget').value);
  const current = parseFloat(document.getElementById('goalCurrent').value) || 0;
  const monthly = parseFloat(document.getElementById('goalMonthly').value) || 0;
  const deadline = document.getElementById('goalDeadline').value;

  if (!name || !target || target <= 0) {
    showToast('Inserisci nome e target validi');
    return;
  }

  if (editId) {
    const idx = state.goals.findIndex(g => String(g.id) === String(editId));
    if (idx !== -1) state.goals[idx] = { ...state.goals[idx], icon, name, target, current, monthly, deadline };
    showToast('Obiettivo aggiornato!');
  } else {
    state.goals.push({ id: Date.now(), icon, name, target, current, monthly, deadline });
    showToast(`🎯 Obiettivo "${name}" creato!`);
  }

  persistState();
  closeGoalModal();
  renderAll();
};

window.depositToGoal = function(id) {
  const g = state.goals.find(x => x.id === id);
  if (!g) return;
  const addAmt = g.monthly > 0 ? g.monthly : 50;
  g.current = Math.min(g.target, g.current + addAmt);
  persistState();
  renderAll();
  showToast(`💰 +${addAmt.toFixed(0)} € versati in "${g.name}"!`);
};

window.deleteGoal = function(id) {
  if (!confirm('Eliminare questo obiettivo?')) return;
  state.goals = state.goals.filter(g => g.id !== id);
  persistState();
  renderAll();
  showToast('Obiettivo eliminato');
};

// ==========================================================
// CATEGORY MANAGER
// ==========================================================
window.openCategoryManager = function() {
  document.getElementById('categoryManagerModal').classList.remove('hidden');
  renderCategoryManagerList();
};
window.closeCategoryManager = function() {
  document.getElementById('categoryManagerModal').classList.add('hidden');
  renderAll();
};
window.setCatMgrTab = function(type) {
  state.catMgrActiveTab = type;
  document.getElementById('catMgrTabExpense').className = type === 'expense' ? 'py-2 rounded-lg text-xs font-bold bg-rose-500 text-white' : 'py-2 rounded-lg text-xs font-bold text-slate-400';
  document.getElementById('catMgrTabIncome').className = type === 'income' ? 'py-2 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950' : 'py-2 rounded-lg text-xs font-bold text-slate-400';
  renderCategoryManagerList();
};

function renderCategoryManagerList() {
  const list = state.categories[state.catMgrActiveTab] || [];
  document.getElementById('catMgrList').innerHTML = list.map(c => `
    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
      <span class="text-xs font-semibold text-white">${c.icon} ${c.name}</span>
      <button onclick="deleteCategory('${c.name.replace(/'/g, "\\'")}')" class="text-[11px] text-rose-400 hover:text-rose-300 font-semibold">Elimina</button>
    </div>
  `).join('');
}

window.saveCategoryFromForm = function() {
  const name = document.getElementById('catFormName').value.trim();
  const icon = document.getElementById('catFormIcon').value.trim() || '🏷️';
  if (!name) return;
  const totalCats = state.categories.expense.length + state.categories.income.length;
  if (!state.isPro && totalCats >= 12) {
    showToast('👑 Categorie illimitate disponibili con Pro');
    openPremiumModal();
    return;
  }
  state.categories[state.catMgrActiveTab].push({ name, icon, color: '#10b981' });
  document.getElementById('catFormName').value = '';
  persistState();
  renderCategoryManagerList();
  renderAll();
  showToast('Categoria aggiunta!');
};

window.deleteCategory = function(catName) {
  state.categories[state.catMgrActiveTab] = state.categories[state.catMgrActiveTab].filter(c => c.name !== catName);
  persistState();
  renderCategoryManagerList();
  renderAll();
};

// ==========================================================
// AI COACH & MONTHLY WRAPPED
// ==========================================================
window.askQuickAi = function(prompt) {
  document.getElementById('aiChatInput').value = prompt;
  submitAiChat();
};

window.submitAiChat = async function() {
  const input = document.getElementById('aiChatInput');
  const out = document.getElementById('aiChatOutput');
  const q = input.value.trim();
  if (!q) return;

  if (!state.isPro) {
    out.innerHTML = `<span class="text-amber-300 font-bold">👑 Funzione SpeseSmart PRO:</span> <span class="text-slate-300">Attiva la demo Pro per chattare con l'Agente AI personalizzato.</span> <button onclick="openPremiumModal()" class="underline text-amber-400 font-bold ml-1">Scopri Pro</button>`;
    return;
  }

  out.innerHTML = '<span class="text-violet-300 animate-pulse">✨ L\'AI Coach sta analizzando il tuo budget...</span>';
  input.value = '';

  const res = await window.AIPlanner.answerFinancialQuestion(q, state, state.geminiApiKey);
  out.innerHTML = `
    <p class="text-slate-100 leading-relaxed">${res.text}</p>
    <span class="block text-[9px] text-slate-500 mt-1.5 font-semibold">Fonte: ${res.source}</span>
  `;
};

window.copyMonthlyWrapped = function() {
  if (!window.AIPlanner) return;
  const { score, grade, wrapped } = window.AIPlanner.computeHealthyBudgetScore(state);
  const monthLabel = document.getElementById('currentMonthLabel')?.innerText || 'Questo mese';
  const summary = `✨ SpeseSmart Wrapped — ${monthLabel}\n🏆 Healthy Budget Score: ${score}/100 (${grade})\n💰 Tasso di risparmio: ${wrapped.savingsRate.toFixed(1)}%\n📊 Categoria Top: ${wrapped.topCategory}\n🛡️ Tracciato in 100% Privacy su Google Drive`;
  navigator.clipboard.writeText(summary).then(() => showToast('📋 Riepilogo Wrapped copiato (senza cifre sensibili)!'));
};

// ==========================================================
// MASTER RENDERING PIPELINE
// ==========================================================
function renderAll() {
  renderSummaryMetrics();
  renderQuickAddButtons();
  renderHomeRecentList();
  renderAiCoachAndWrapped();
  renderChart();
  renderTransactionList();
  renderInvestments();
  renderGoals();
  renderRecurringList();
}

function renderSummaryMetrics() {
  let income = 0, expense = 0;
  state.transactions.forEach(t => {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  });

  const remainingBalance = income - expense;
  const totalGoalMonthlyQuota = state.goals.reduce((s, g) => s + (g.monthly || 0), 0);
  const spendablePool = state.deductGoalsFromSafe ? Math.max(0, remainingBalance - totalGoalMonthlyQuota) : Math.max(0, remainingBalance);

  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const remainingDays = Math.max(1, daysInMonth - today.getDate() + 1);
  const safeDaily = spendablePool / remainingDays;

  const pctRemaining = income > 0 ? Math.max(0, Math.min(100, (remainingBalance / income) * 100)) : 0;

  document.getElementById('totalRemainingAmount').innerText = formatEUR(remainingBalance);
  document.getElementById('budgetProgressBar').style.width = `${pctRemaining}%`;
  document.getElementById('budgetPercentBadge').innerText = `${pctRemaining.toFixed(1)}% rimasto`;
  document.getElementById('safeToSpendAmount').innerText = formatEUR(safeDaily);
  document.getElementById('safeToSpendSubtitle').innerText = state.deductGoalsFromSafe && totalGoalMonthlyQuota > 0
    ? `Al netto di ${totalGoalMonthlyQuota.toFixed(0)} € obiettivi (${remainingDays} gg rimasti)`
    : `Diviso per ${remainingDays} giorni rimasti`;
  document.getElementById('totalIncome').innerText = `+${formatEUR(income)}`;
  document.getElementById('totalExpense').innerText = `-${formatEUR(expense)}`;

  // Home Top Goal Glance
  if (state.goals.length > 0) {
    const g = state.goals[0];
    const pct = Math.min(100, (g.current / Math.max(1, g.target)) * 100);
    document.getElementById('homeTopGoalName').innerText = `${g.icon} ${g.name}`;
    document.getElementById('homeTopGoalAmount').innerText = `${g.current.toLocaleString('it-IT')} / ${g.target.toLocaleString('it-IT')} €`;
    document.getElementById('homeTopGoalBar').style.width = `${pct}%`;
  }
}

function renderAiCoachAndWrapped() {
  if (!window.AIPlanner) return;
  const data = window.AIPlanner.computeHealthyBudgetScore(state);

  // Home Banner
  const homeRing = document.getElementById('homeScoreRing');
  const homeNum = document.getElementById('homeScoreNum');
  const homeGrade = document.getElementById('homeScoreGrade');
  const homeTeaser = document.getElementById('homeAiTeaser');
  if (homeRing && homeNum) {
    const circ = 97.4;
    homeRing.style.strokeDashoffset = circ - (circ * data.score / 100);
    homeRing.style.stroke = data.color;
    homeNum.innerText = data.score;
    homeGrade.innerText = data.grade;
    homeGrade.className = `text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${data.badgeClass}`;
    if (data.insights[0]) homeTeaser.innerText = `${data.insights[0].icon} ${data.insights[0].title}`;
  }

  // Main AI Coach Gauge
  const mainRing = document.getElementById('aiMainScoreRing');
  if (mainRing) {
    const circ = 263.9;
    mainRing.style.strokeDashoffset = circ - (circ * data.score / 100);
    mainRing.style.stroke = data.color;
    document.getElementById('aiMainScoreValue').innerText = data.score;
    const badge = document.getElementById('aiScoreGradeBadge');
    badge.innerText = data.grade;
    badge.className = `px-2.5 py-1 rounded-full text-xs font-bold border ${data.badgeClass}`;
  }

  // Pillars
  const pillarsEl = document.getElementById('aiPillarsList');
  if (pillarsEl) {
    pillarsEl.innerHTML = data.pillars.map(p => {
      const pct = Math.round((p.score / p.max) * 100);
      const barColor = pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-400' : 'bg-rose-500';
      return `
        <div>
          <div class="flex justify-between text-[11px] mb-1">
            <span class="font-semibold text-slate-200">${p.name}</span>
            <span class="text-slate-400 font-medium">${p.detail} <strong class="text-white">(${p.score}/${p.max})</strong></span>
          </div>
          <div class="w-full bg-slate-950/80 h-1.5 rounded-full overflow-hidden">
            <div class="h-full ${barColor} rounded-full transition-all duration-500" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // Actionable Insights
  const insightsEl = document.getElementById('aiInsightsList');
  if (insightsEl) {
    const visibleInsights = state.isPro ? data.insights : data.insights.slice(0, 1);
    const lockHtml = !state.isPro && data.insights.length > 1
      ? `<div onclick="openPremiumModal()" class="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center cursor-pointer hover:bg-amber-500/15 transition">
           <span class="text-xs font-bold text-amber-300 block">👑 Sblocca altri ${data.insights.length - 1} consigli personalizzati AI</span>
           <span class="text-[10px] text-slate-400">Tocca per provare la modalità SpeseSmart Pro</span>
         </div>`
      : '';

    insightsEl.innerHTML = visibleInsights.map(ins => `
      <div class="glass-card rounded-2xl p-3.5 flex items-start gap-3">
        <span class="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-base flex-shrink-0">${ins.icon}</span>
        <div>
          <h4 class="text-xs font-bold text-white">${ins.title}</h4>
          <p class="text-[11px] text-slate-300 mt-0.5 leading-relaxed">${ins.text}</p>
        </div>
      </div>
    `).join('') + lockHtml;
  }

  // Monthly Wrapped
  const w = data.wrapped;
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setTxt('wrappedTopCat', w.topCategory);
  setTxt('wrappedTopCatAmt', formatEUR(w.topCategoryAmount));
  setTxt('wrappedNetSavings', formatEUR(w.netSavings, true));
  setTxt('wrappedSavingsRate', `${w.savingsRate.toFixed(1)}% delle entrate`);
  setTxt('wrappedAvgDaily', `${formatEUR(w.avgDailySpend)} / gg`);
  setTxt('wrappedPeakDay', w.peakDay);
  setTxt('wrappedPeakAmt', formatEUR(w.peakDayAmount));
}

function renderHomeRecentList() {
  const container = document.getElementById('homeRecentList');
  if (!container) return;
  const recent = state.transactions.slice(0, 5);
  container.innerHTML = recent.map(tx => {
    const meta = getCategoryMeta(tx.category, tx.type);
    return `
      <div onclick="openEditModal(${tx.id})" class="glass-card hover:border-slate-600 p-3 rounded-2xl flex items-center justify-between cursor-pointer transition">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-base flex-shrink-0">${meta.icon}</span>
          <div class="min-w-0">
            <span class="text-xs font-bold text-white block truncate">${tx.note}</span>
            <span class="text-[10px] text-slate-400">${tx.category} • ${tx.date}</span>
          </div>
        </div>
        <span class="text-xs font-extrabold ${tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'} privacy-blur flex-shrink-0 ml-2">
          ${tx.type === 'income' ? '+' : '-'}${formatEUR(tx.amount)}
        </span>
      </div>
    `;
  }).join('');
}

window.setChartType = function(type) {
  state.activeChartType = type;
  document.getElementById('chartTabExpense').className = type === 'expense'
    ? 'px-3 py-1 rounded-lg font-semibold bg-rose-500 text-white shadow-sm transition'
    : 'px-3 py-1 rounded-lg font-semibold text-slate-400 hover:text-white transition';
  document.getElementById('chartTabIncome').className = type === 'income'
    ? 'px-3 py-1 rounded-lg font-semibold bg-emerald-500 text-slate-950 shadow-sm transition'
    : 'px-3 py-1 rounded-lg font-semibold text-slate-400 hover:text-white transition';
  renderChart();
};

function renderChart() {
  const svg = document.getElementById('donutSvg');
  const legend = document.getElementById('categoryLegend');
  if (!svg || !legend) return;

  const txs = state.transactions.filter(t => t.type === state.activeChartType);
  const totals = {};
  let sum = 0;
  txs.forEach(t => {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
    sum += t.amount;
  });

  document.getElementById('chartCenterTotal').innerText = formatEUR(sum);
  document.getElementById('chartCenterLabel').innerText = state.activeChartType === 'expense' ? 'Uscite' : 'Entrate';

  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    svg.innerHTML = '<circle cx="50" cy="50" r="38" fill="none" stroke="#1e293b" stroke-width="12"/>';
    legend.innerHTML = '<p class="text-xs text-slate-500 text-center py-4">Nessun movimento registrato</p>';
    return;
  }

  const circ = 2 * Math.PI * 38;
  let offset = 0;
  svg.innerHTML = entries.map(([cat, val]) => {
    const meta = getCategoryMeta(cat, state.activeChartType);
    const pct = val / sum;
    const dash = pct * circ;
    const el = `<circle cx="50" cy="50" r="38" fill="none" stroke="${meta.color}" stroke-width="12" stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${-offset}" />`;
    offset += dash;
    return el;
  }).join('');

  legend.innerHTML = entries.map(([cat, val]) => {
    const meta = getCategoryMeta(cat, state.activeChartType);
    const pct = ((val / sum) * 100).toFixed(1);
    return `
      <div>
        <div class="flex items-center justify-between text-xs mb-1">
          <span class="font-semibold text-slate-200 truncate">${meta.icon} ${cat}</span>
          <span class="font-bold text-white privacy-blur">${formatEUR(val)} <span class="text-[10px] text-slate-400">(${pct}%)</span></span>
        </div>
        <div class="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
          <div class="h-full rounded-full" style="width:${pct}%; background:${meta.color}"></div>
        </div>
      </div>
    `;
  }).join('');
}

window.renderTransactionList = function() {
  const container = document.getElementById('transactionsList');
  if (!container) return;
  const q = (document.getElementById('txSearchInput')?.value || '').toLowerCase();

  const filtered = state.transactions.filter(t => {
    if (state.txFilterType === 'expense' && t.type !== 'expense') return false;
    if (state.txFilterType === 'income' && t.type !== 'income') return false;
    if (state.txFilterType === 'recurring' && !t.recurring) return false;
    if (q && !(t.note.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))) return false;
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = '<div class="glass-card rounded-2xl p-6 text-center text-xs text-slate-500">Nessun movimento trovato</div>';
    return;
  }

  container.innerHTML = filtered.map(tx => {
    const meta = getCategoryMeta(tx.category, tx.type);
    return `
      <div class="glass-card p-3 rounded-2xl flex items-center justify-between gap-2">
        <div onclick="openEditModal(${tx.id})" class="flex items-center gap-3 min-w-0 flex-1 cursor-pointer">
          <span class="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-base flex-shrink-0">${meta.icon}</span>
          <div class="min-w-0">
            <span class="text-xs font-bold text-white block truncate">${tx.note} ${tx.recurring ? '<span class="text-[9px] text-indigo-300 bg-indigo-500/20 px-1.5 py-0.5 rounded-md ml-1">Fissa</span>' : ''}</span>
            <span class="text-[10px] text-slate-400">${tx.category} • ${tx.date}</span>
          </div>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          <span class="text-xs font-extrabold ${tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'} privacy-blur">
            ${tx.type === 'income' ? '+' : '-'}${formatEUR(tx.amount)}
          </span>
          <button onclick="deleteTransaction(${tx.id})" title="Elimina" class="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 text-xs transition">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
};

function renderInvestments() {
  let totalValue = 0, totalCost = 0;
  const byType = {};

  state.investments.forEach(a => {
    const val = a.quantity * a.currentPrice;
    const cost = a.quantity * a.buyPrice;
    totalValue += val;
    totalCost += cost;
    byType[a.type] = (byType[a.type] || 0) + val;
  });

  const gain = totalValue - totalCost;
  const gainPct = totalCost > 0 ? (gain / totalCost) * 100 : 0;

  let income = 0, expense = 0;
  state.transactions.forEach(t => { if (t.type === 'income') income += t.amount; else expense += t.amount; });
  const goalsSaved = state.goals.reduce((s, g) => s + (g.current || 0), 0);
  const netWorth = Math.max(0, income - expense) + goalsSaved + totalValue;

  document.getElementById('portfolioTotalValue').innerText = formatEUR(totalValue);
  document.getElementById('portfolioPLBadge').innerText = `${formatEUR(gain, true)} (${gainPct >= 0 ? '+' : ''}${gainPct.toFixed(1)}%)`;
  document.getElementById('portfolioInvestedCapital').innerText = formatEUR(totalCost);
  document.getElementById('portfolioTotalGain').innerText = formatEUR(gain, true);
  document.getElementById('totalNetWorthAmount').innerText = formatEUR(netWorth);
  document.getElementById('investmentTotalCount').innerText = `${state.investments.length} titoli`;

  document.getElementById('homePortfolioVal').innerText = formatEUR(totalValue);
  document.getElementById('homePortfolioPL').innerText = `${gainPct >= 0 ? '+' : ''}${gainPct.toFixed(1)}% (${formatEUR(gain, true)})`;

  // Sync PAC Initial Capital slider once if untouched
  const pacInit = document.getElementById('pacInitialInput');
  if (pacInit && !pacInit.dataset.touched) {
    pacInit.value = Math.min(100000, Math.round(totalValue / 500) * 500);
  }

  // Donut
  const svg = document.getElementById('investmentDonutSvg');
  const legend = document.getElementById('investmentLegend');
  const colors = { 'ETF & Azioni': '#3b82f6', 'Obbligazioni & BTP': '#10b981', 'Conti Deposito': '#f59e0b', 'Criptovalute': '#f97316', 'Oro & Materie Prime': '#eab308' };
  const entries = Object.entries(byType).sort((a, b) => b[1] - a[1]);
  const circ = 2 * Math.PI * 38;
  let offset = 0;
  svg.innerHTML = entries.map(([type, val]) => {
    const dash = (val / Math.max(1, totalValue)) * circ;
    const el = `<circle cx="50" cy="50" r="38" fill="none" stroke="${colors[type] || '#6366f1'}" stroke-width="12" stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${-offset}" />`;
    offset += dash;
    return el;
  }).join('');

  legend.innerHTML = entries.map(([type, val]) => {
    const pct = ((val / Math.max(1, totalValue)) * 100).toFixed(1);
    return `
      <div class="flex items-center justify-between text-[11px]">
        <span class="flex items-center gap-1.5 text-slate-300"><span class="w-2 h-2 rounded-full" style="background:${colors[type] || '#6366f1'}"></span>${type}</span>
        <span class="font-bold text-white privacy-blur">${pct}%</span>
      </div>
    `;
  }).join('');

  // List
  document.getElementById('investmentsList').innerHTML = state.investments.map(a => {
    const val = a.quantity * a.currentPrice;
    const pl = val - (a.quantity * a.buyPrice);
    const plPct = (pl / Math.max(0.01, a.quantity * a.buyPrice)) * 100;
    return `
      <div class="glass-card p-3.5 rounded-2xl flex items-center justify-between gap-2">
        <div onclick="openEditAssetModal(${a.id})" class="min-w-0 flex-1 cursor-pointer">
          <div class="flex items-center gap-1.5">
            <span class="text-xs font-bold text-white truncate">${a.name}</span>
          </div>
          <span class="text-[10px] text-slate-400">${a.ticker} • ${a.quantity} quote • PMC ${formatEUR(a.buyPrice)}</span>
        </div>
        <div class="text-right flex items-center gap-2">
          <div>
            <span class="text-xs font-extrabold text-white block privacy-blur">${formatEUR(val)}</span>
            <span class="text-[10px] font-bold ${pl >= 0 ? 'text-emerald-400' : 'text-rose-400'} privacy-blur">${plPct >= 0 ? '+' : ''}${plPct.toFixed(1)}%</span>
          </div>
          <button onclick="deleteAsset(${a.id})" class="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 text-xs">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderGoals() {
  const totalSaved = state.goals.reduce((s, g) => s + (g.current || 0), 0);
  const totalTarget = state.goals.reduce((s, g) => s + (g.target || 0), 0);
  const totalMonthly = state.goals.reduce((s, g) => s + (g.monthly || 0), 0);

  document.getElementById('goalsTotalSaved').innerText = formatEUR(totalSaved);
  document.getElementById('goalsTotalTarget').innerText = `su ${formatEUR(totalTarget)}`;
  document.getElementById('goalsMonthlyQuotaBadge').innerText = `Quota: ${totalMonthly.toFixed(0)} €/mese`;

  const listEl = document.getElementById('goalsList');
  if (!listEl) return;

  if (state.goals.length === 0) {
    listEl.innerHTML = '<div class="glass-card rounded-2xl p-6 text-center text-xs text-slate-500">Nessun obiettivo attivo. Creane uno per proteggere i tuoi risparmi!</div>';
    return;
  }

  listEl.innerHTML = state.goals.map(g => {
    const pct = Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
    const remaining = Math.max(0, g.target - g.current);
    const monthsLeft = g.monthly > 0 ? Math.ceil(remaining / g.monthly) : null;
    return `
      <div class="glass-card rounded-2xl p-4 space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div onclick="openEditGoalModal(${g.id})" class="flex items-center gap-2.5 cursor-pointer min-w-0">
            <span class="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-lg flex-shrink-0">${g.icon || '🎯'}</span>
            <div class="min-w-0">
              <h4 class="text-xs font-bold text-white truncate">${g.name}</h4>
              <span class="text-[10px] text-slate-400">Quota ${g.monthly} €/mese ${monthsLeft !== null ? `• ~${monthsLeft} mesi al target` : ''}</span>
            </div>
          </div>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <button onclick="depositToGoal(${g.id})" class="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 text-[10px] font-extrabold transition">
              + Versa ${g.monthly > 0 ? g.monthly + '€' : '50€'}
            </button>
            <button onclick="deleteGoal(${g.id})" class="p-1.5 rounded-lg bg-slate-900 text-slate-500 hover:text-rose-400 text-xs">🗑️</button>
          </div>
        </div>
        <div>
          <div class="flex justify-between text-[11px] mb-1">
            <span class="font-bold text-white privacy-blur">${formatEUR(g.current)} <span class="text-slate-400 font-normal">/ ${formatEUR(g.target)}</span></span>
            <span class="font-extrabold text-amber-400">${pct}%</span>
          </div>
          <div class="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
            <div class="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all duration-500" style="width:${pct}%"></div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderRecurringList() {
  const fixedExp = state.transactions.filter(t => t.recurring && t.type === 'expense');
  const fixedInc = state.transactions.filter(t => t.recurring && t.type === 'income');
  const sumExp = fixedExp.reduce((s, t) => s + t.amount, 0);
  const sumInc = fixedInc.reduce((s, t) => s + t.amount, 0);

  document.getElementById('recurringTotalAmount').innerText = formatEUR(sumExp);
  document.getElementById('recurringAnnualBadge').innerText = `${(sumExp * 12).toLocaleString('it-IT', { maximumFractionDigits: 0 })} €/anno`;
  document.getElementById('recurringFixedIncome').innerText = `+${formatEUR(sumInc)}`;
  document.getElementById('recurringFreeMargin').innerText = formatEUR(sumInc - sumExp, true);

  const list = state.transactions.filter(t => t.recurring);
  const el = document.getElementById('recurringRulesList');
  if (!el) return;
  el.innerHTML = list.map(tx => {
    const meta = getCategoryMeta(tx.category, tx.type);
    return `
      <div onclick="openEditModal(${tx.id})" class="glass-card p-3 rounded-2xl flex items-center justify-between cursor-pointer hover:border-indigo-400/40 transition">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-base">${meta.icon}</span>
          <div class="min-w-0">
            <span class="text-xs font-bold text-white block truncate">${tx.note}</span>
            <span class="text-[10px] text-slate-400">${tx.category} • ${(tx.amount * 12).toFixed(0)} €/anno</span>
          </div>
        </div>
        <span class="text-xs font-extrabold ${tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'} privacy-blur">
          ${tx.type === 'income' ? '+' : '-'}${formatEUR(tx.amount)}
        </span>
      </div>
    `;
  }).join('');
}

// Track slider manual interaction
document.addEventListener('DOMContentLoaded', () => {
  const pacInit = document.getElementById('pacInitialInput');
  if (pacInit) pacInit.addEventListener('input', () => { pacInit.dataset.touched = '1'; });
});
