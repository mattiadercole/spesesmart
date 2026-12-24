// SpeseSmart 3.0 - Application Core Logic

const defaultCategories = {
  expense: [
    { name: 'Cibo & Spesa', icon: '🛒', color: '#10b981' },
    { name: 'Ristoranti & Bar', icon: '🍔', color: '#f59e0b' },
    { name: 'Casa & Utenze', icon: '🏠', color: '#38bdf8' },
    { name: 'Trasporti', icon: '🚗', color: '#6366f1' },
    { name: 'Svago & Hobby', icon: '🎮', color: '#ec4899' },
    { name: 'Salute & Cura', icon: '💊', color: '#14b8a6' },
    { name: 'Shopping', icon: '🛍️', color: '#f97316' },
    { name: 'Investimenti', icon: '📈', color: '#0ea5e9' },
    { name: 'Altro', icon: '📦', color: '#64748b' }
  ],
  income: [
    { name: 'Stipendio', icon: '💼', color: '#10b981' },
    { name: 'Freelance & Extra', icon: '💻', color: '#38bdf8' },
    { name: 'Rendite & Investimenti', icon: '📈', color: '#6366f1' },
    { name: 'Regali & Rimborsi', icon: '🎁', color: '#f59e0b' }
  ]
};

const defaultQuickAdds = [
  { id: 1, label: 'Caffè', amount: 1.50, category: 'Ristoranti & Bar', icon: '☕' },
  { id: 2, label: 'Pranzo', amount: 12.00, category: 'Ristoranti & Bar', icon: '🍔' },
  { id: 3, label: 'Spesa', amount: 35.00, category: 'Cibo & Spesa', icon: '🛒' },
  { id: 4, label: 'Benzina', amount: 30.00, category: 'Trasporti', icon: '⛽' }
];

const defaultAccounts = [
  { id: 'acc_main', name: 'Conto Principale', bank: 'Fineco / Intesa', initialBalance: 2400, color: '#10b981' },
  { id: 'acc_inv', name: 'Conto Investimenti', bank: 'Directa / Trade Republic', initialBalance: 1150, color: '#38bdf8' },
  { id: 'acc_sav', name: 'Conto Risparmio', bank: 'BBVA Deposito', initialBalance: 4550, color: '#f59e0b' }
];

const defaultAccountRouting = {
  salary: 'acc_main',
  expenses: 'acc_main',
  investments: 'acc_inv',
  savings: 'acc_sav'
};

const sampleInvestments = [
  { id: 101, name: 'Vanguard FTSE All-World (VWCE)', ticker: 'BIT:VWCE', type: 'ETF & Azioni', quantity: 30, buyPrice: 104.50, currentPrice: 128.40, color: '#38bdf8' },
  { id: 102, name: 'iShares Core S&P 500 (CSSPX)', ticker: 'BIT:CSSPX', type: 'ETF & Azioni', quantity: 45, buyPrice: 88.00, currentPrice: 114.20, color: '#0ea5e9' },
  { id: 103, name: 'BTP Valore 2028 4.10%', ticker: 'BTP28', type: 'Obbligazioni & BTP', quantity: 100, buyPrice: 100.00, currentPrice: 102.60, color: '#10b981' },
  { id: 104, name: 'Conto Deposito Remunerato 3.75%', ticker: 'BBVA-DEP', type: 'Conti Deposito', quantity: 4000, buyPrice: 1.00, currentPrice: 1.0375, color: '#f59e0b' },
  { id: 105, name: 'Bitcoin (BTC)', ticker: 'CURRENCY:BTCEUR', type: 'Criptovalute', quantity: 0.045, buyPrice: 42000.00, currentPrice: 71200.00, color: '#f97316' }
];

const sampleAutoInvestments = [
  { id: 301, assetId: 101, amount: 200, dayOfMonth: 1, accountId: 'acc_inv', active: true, lastExecutedMonth: '2026-12' },
  { id: 302, assetId: 102, amount: 100, dayOfMonth: 15, accountId: 'acc_inv', active: true, lastExecutedMonth: '2026-11' }
];

const sampleGoals = [
  { id: 201, icon: '🛡️', name: 'Fondo Emergenza (6 mesi)', target: 5000, current: 3200, monthly: 150, deadline: '2027-12-01', accountId: 'acc_sav' },
  { id: 202, icon: '✈️', name: 'Vacanza Giappone', target: 2500, current: 1050, monthly: 100, deadline: '2027-08-01', accountId: 'acc_sav' },
  { id: 203, icon: '🚗', name: 'Assicurazione & Tagliando Auto', target: 600, current: 300, monthly: 50, deadline: '2027-06-01', accountId: 'acc_sav' }
];

function getMonthKeyFromDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function buildInitialSampleTransactions() {
  const now = new Date();
  const cur = new Date(now.getFullYear(), now.getMonth(), 1);
  const prev1 = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prev2 = new Date(now.getFullYear(), now.getMonth() - 2, 1);

  const k0 = getMonthKeyFromDate(cur);
  const k1 = getMonthKeyFromDate(prev1);
  const k2 = getMonthKeyFromDate(prev2);

  return [
    // Current month
    { id: 1, type: 'income', amount: 2150.00, category: 'Stipendio', note: 'Stipendio mensile', date: `${k0}-01`, recurring: true, accountId: 'acc_main' },
    { id: 2, type: 'income', amount: 350.00, category: 'Freelance & Extra', note: 'Consulenza design', date: `${k0}-02`, recurring: false, accountId: 'acc_main' },
    { id: 3, type: 'expense', amount: 650.00, category: 'Casa & Utenze', note: 'Affitto mensile', date: `${k0}-01`, recurring: true, accountId: 'acc_main' },
    { id: 4, type: 'expense', amount: 185.50, category: 'Cibo & Spesa', note: 'Spesa supermercato Esselunga', date: `${k0}-02`, recurring: false, accountId: 'acc_main' },
    { id: 5, type: 'expense', amount: 48.00, category: 'Ristoranti & Bar', note: 'Pizzeria con amici', date: `${k0}-02`, recurring: false, accountId: 'acc_main' },
    { id: 6, type: 'expense', amount: 60.00, category: 'Trasporti', note: 'Rifornimento carburante', date: `${k0}-02`, recurring: false, accountId: 'acc_main' },
    { id: 7, type: 'expense', amount: 39.90, category: 'Svago & Hobby', note: 'Abbonamento Palestra', date: `${k0}-01`, recurring: true, accountId: 'acc_main' },
    { id: 8, type: 'expense', amount: 15.99, category: 'Svago & Hobby', note: 'Netflix + Spotify', date: `${k0}-01`, recurring: true, accountId: 'acc_main' },
    { id: 9, type: 'expense', amount: 124.00, category: 'Shopping', note: 'Scarpe running', date: `${k0}-02`, recurring: false, accountId: 'acc_main' },

    // Previous month (-1)
    { id: 21, type: 'income', amount: 2150.00, category: 'Stipendio', note: 'Stipendio mensile', date: `${k1}-01`, recurring: true, accountId: 'acc_main' },
    { id: 22, type: 'expense', amount: 650.00, category: 'Casa & Utenze', note: 'Affitto mensile', date: `${k1}-01`, recurring: true, accountId: 'acc_main' },
    { id: 23, type: 'expense', amount: 312.40, category: 'Cibo & Spesa', note: 'Spesa alimentare mese', date: `${k1}-12`, recurring: false, accountId: 'acc_main' },
    { id: 24, type: 'expense', amount: 94.00, category: 'Casa & Utenze', note: 'Bolletta luce e gas', date: `${k1}-15`, recurring: false, accountId: 'acc_main' },
    { id: 25, type: 'expense', amount: 85.00, category: 'Ristoranti & Bar', note: 'Cene fuori & bar', date: `${k1}-19`, recurring: false, accountId: 'acc_main' },
    { id: 26, type: 'expense', amount: 39.90, category: 'Svago & Hobby', note: 'Abbonamento Palestra', date: `${k1}-01`, recurring: true, accountId: 'acc_main' },
    { id: 27, type: 'expense', amount: 15.99, category: 'Svago & Hobby', note: 'Netflix + Spotify', date: `${k1}-01`, recurring: true, accountId: 'acc_main' },
    { id: 28, type: 'expense', amount: 72.00, category: 'Trasporti', note: 'Carburante & autostrada', date: `${k1}-22`, recurring: false, accountId: 'acc_main' },

    // Two months ago (-2)
    { id: 41, type: 'income', amount: 2150.00, category: 'Stipendio', note: 'Stipendio mensile', date: `${k2}-01`, recurring: true, accountId: 'acc_main' },
    { id: 42, type: 'income', amount: 180.00, category: 'Regali & Rimborsi', note: 'Rimborso trasferta', date: `${k2}-14`, recurring: false, accountId: 'acc_main' },
    { id: 43, type: 'expense', amount: 650.00, category: 'Casa & Utenze', note: 'Affitto mensile', date: `${k2}-01`, recurring: true, accountId: 'acc_main' },
    { id: 44, type: 'expense', amount: 290.00, category: 'Cibo & Spesa', note: 'Spesa supermercato', date: `${k2}-10`, recurring: false, accountId: 'acc_main' },
    { id: 45, type: 'expense', amount: 145.00, category: 'Shopping', note: 'Abbigliamento autunno', date: `${k2}-18`, recurring: false, accountId: 'acc_main' },
    { id: 46, type: 'expense', amount: 55.89, category: 'Svago & Hobby', note: 'Palestra + Streaming', date: `${k2}-01`, recurring: true, accountId: 'acc_main' }
  ];
}

function buildInitialSnapshots() {
  const now = new Date();
  const prev1 = getMonthKeyFromDate(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const prev2 = getMonthKeyFromDate(new Date(now.getFullYear(), now.getMonth() - 2, 1));
  return {
    [prev1]: { closingBalance: 880.71, portfolioValue: 24180.00, goalsTotalSaved: 4250.00 },
    [prev2]: { closingBalance: 1189.11, portfolioValue: 23540.00, goalsTotalSaved: 3950.00 }
  };
}

const todayISO = () => new Date().toISOString().split('T')[0];

window.state = {
  currentTab: 'home',
  invSubTab: 'portfolio',
  planSubTab: 'goals',
  monthOffset: 0,
  activeChartType: 'expense',
  modalSelectedType: 'expense',
  modalSelectedCategory: 'Cibo & Spesa',
  catMgrActiveTab: 'expense',
  txFilterType: 'all',
  txCategoryFilterOpen: false,
  txSelectedCategories: [],
  privacyMode: false,
  isPro: true,
  freeInvestmentUsed: false,
  freePacUsed: false,
  pacSessionUnlocked: false,
  coachVoiceReply: false,
  deductGoalsFromSafe: true,
  receiptScansThisMonth: 0,
  autoPayDraftMode: true,
  pendingAutoPayDrafts: [],
  parsedImportItems: [],
  accounts: JSON.parse(JSON.stringify(defaultAccounts)),
  accountRouting: JSON.parse(JSON.stringify(defaultAccountRouting)),
  autoInvestments: JSON.parse(JSON.stringify(sampleAutoInvestments)),
  monthlySnapshots: buildInitialSnapshots(),
  quickAdds: JSON.parse(JSON.stringify(defaultQuickAdds)),
  categories: JSON.parse(JSON.stringify(defaultCategories)),
  investments: JSON.parse(JSON.stringify(sampleInvestments)),
  goals: JSON.parse(JSON.stringify(sampleGoals)),
  transactions: buildInitialSampleTransactions()
};

// Load saved state with backward-compatible migrations
const savedRaw = localStorage.getItem('spesesmart_pwa_data');
if (savedRaw) {
  try {
    const parsed = JSON.parse(savedRaw);
    if (parsed.transactions) state.transactions = parsed.transactions;
    if (parsed.categories) state.categories = parsed.categories;
    if (parsed.investments) state.investments = parsed.investments;
    if (parsed.quickAdds && parsed.quickAdds.length > 0) state.quickAdds = parsed.quickAdds;
    if (parsed.goals) state.goals = parsed.goals;
    if (parsed.accounts && parsed.accounts.length > 0) state.accounts = parsed.accounts;
    if (parsed.accountRouting) state.accountRouting = { ...defaultAccountRouting, ...parsed.accountRouting };
    if (Array.isArray(parsed.autoInvestments)) state.autoInvestments = parsed.autoInvestments;
    if (parsed.monthlySnapshots) state.monthlySnapshots = { ...buildInitialSnapshots(), ...parsed.monthlySnapshots };
    if (typeof parsed.isPro === 'boolean') state.isPro = parsed.isPro;
    if (typeof parsed.freeInvestmentUsed === 'boolean') state.freeInvestmentUsed = parsed.freeInvestmentUsed;
    if (typeof parsed.freePacUsed === 'boolean') state.freePacUsed = parsed.freePacUsed;
    if (typeof parsed.coachVoiceReply === 'boolean') state.coachVoiceReply = parsed.coachVoiceReply;
    if (typeof parsed.deductGoalsFromSafe === 'boolean') state.deductGoalsFromSafe = parsed.deductGoalsFromSafe;
    if (typeof parsed.privacyMode === 'boolean') state.privacyMode = parsed.privacyMode;
    if (typeof parsed.receiptScansThisMonth === 'number') state.receiptScansThisMonth = parsed.receiptScansThisMonth;
    if (typeof parsed.autoPayDraftMode === 'boolean') state.autoPayDraftMode = parsed.autoPayDraftMode;
    if (Array.isArray(parsed.pendingAutoPayDrafts)) state.pendingAutoPayDrafts = parsed.pendingAutoPayDrafts.slice(0, 50);
  } catch (e) { console.error('Errore lettura localStorage:', e); }
}

function persistState() {
  localStorage.setItem('spesesmart_pwa_data', JSON.stringify({
    transactions: state.transactions,
    categories: state.categories,
    investments: state.investments,
    autoInvestments: state.autoInvestments,
    accounts: state.accounts,
    accountRouting: state.accountRouting,
    monthlySnapshots: state.monthlySnapshots,
    quickAdds: state.quickAdds,
    goals: state.goals,
    isPro: state.isPro,
    freeInvestmentUsed: state.freeInvestmentUsed,
    freePacUsed: state.freePacUsed,
    coachVoiceReply: state.coachVoiceReply,
    deductGoalsFromSafe: state.deductGoalsFromSafe,
    privacyMode: state.privacyMode,
    receiptScansThisMonth: state.receiptScansThisMonth,
    autoPayDraftMode: state.autoPayDraftMode,
    pendingAutoPayDrafts: state.pendingAutoPayDrafts
  }));

  if (window.GoogleDriveService && window.GoogleDriveService.isConnected()) {
    window.GoogleDriveService.syncAllData(state);
  }
}

// ==========================================================
// STRICT MODAL OVERLAY SCROLL-LOCK MANAGER
// ==========================================================
const openModalsStack = [];
let savedScrollY = 0;

function openOverlay(modalId) {
  const el = document.getElementById(modalId);
  if (!el) return;
  if (el._closeTimer) {
    clearTimeout(el._closeTimer);
    el._closeTimer = null;
  }
  if (openModalsStack.length === 0) {
    savedScrollY = window.scrollY;
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
  }
  if (!openModalsStack.includes(modalId)) openModalsStack.push(modalId);
  el.classList.remove('hidden');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => el.classList.add('modal-visible'));
  });
}

function closeOverlay(modalId) {
  const el = document.getElementById(modalId);
  const idx = openModalsStack.indexOf(modalId);
  if (idx !== -1) openModalsStack.splice(idx, 1);

  if (el) {
    el.classList.remove('modal-visible');
    if (el._closeTimer) clearTimeout(el._closeTimer);
    el._closeTimer = setTimeout(() => {
      if (!openModalsStack.includes(modalId)) {
        el.classList.add('hidden');
      }
      el._closeTimer = null;
    }, 220);
  }

  if (openModalsStack.length === 0) {
    document.documentElement.classList.remove('modal-open');
    document.body.classList.remove('modal-open');
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    window.scrollTo(0, savedScrollY);
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && openModalsStack.length > 0) {
    const topId = openModalsStack[openModalsStack.length - 1];
    closeOverlay(topId);
  }
});

// ==========================================================
// MONTH HELPERS & HISTORICAL SNAPSHOTS
// ==========================================================
const monthNames = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

function getSelectedMonthMeta() {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + state.monthOffset, 1);
  const year = target.getFullYear();
  const month = target.getMonth();
  const key = `${year}-${String(month + 1).padStart(2, '0')}`;
  const label = `${monthNames[month]} ${year}`;
  const isCurrentMonth = state.monthOffset === 0;
  const isPastMonth = state.monthOffset < 0;
  const isFutureMonth = state.monthOffset > 0;
  const lastDay = new Date(year, month + 1, 0).getDate();
  const defaultDateISO = isCurrentMonth ? todayISO() : `${key}-${String(lastDay).padStart(2, '0')}`;
  return { year, month, key, label, isCurrentMonth, isPastMonth, isFutureMonth, defaultDateISO };
}

function getTransactionsForMonth(monthKey) {
  return state.transactions.filter(t => (t.date || '').startsWith(monthKey));
}

function updateCurrentMonthSnapshot() {
  const curKey = getMonthKeyFromDate(new Date());
  const curTxs = getTransactionsForMonth(curKey);
  let inc = 0, exp = 0;
  curTxs.forEach(t => { if (t.type === 'income') inc += t.amount; else exp += t.amount; });
  const portfolioVal = state.investments.reduce((s, a) => s + a.quantity * a.currentPrice, 0);
  const goalsVal = state.goals.reduce((s, g) => s + (g.current || 0), 0);

  state.monthlySnapshots[curKey] = {
    closingBalance: inc - exp,
    portfolioValue: portfolioVal,
    goalsTotalSaved: goalsVal
  };
}

function getSnapshotForSelectedMonth(meta, monthIncome, monthExpense) {
  const currentPortfolio = state.investments.reduce((s, a) => s + a.quantity * a.currentPrice, 0);
  const currentGoals = state.goals.reduce((s, g) => s + (g.current || 0), 0);

  if (meta.isCurrentMonth) {
    return {
      closingBalance: monthIncome - monthExpense,
      portfolioValue: currentPortfolio,
      goalsTotalSaved: currentGoals
    };
  }

  const saved = state.monthlySnapshots[meta.key];
  if (saved) {
    return {
      closingBalance: (monthIncome > 0 || monthExpense > 0) ? (monthIncome - monthExpense) : saved.closingBalance,
      portfolioValue: saved.portfolioValue,
      goalsTotalSaved: saved.goalsTotalSaved
    };
  }

  // Fallback estimation for arbitrary past months without an explicit snapshot
  const monthsAgo = Math.abs(state.monthOffset);
  const monthlyAutoPac = state.autoInvestments.filter(p => p.active).reduce((s, p) => s + (p.amount || 0), 0);
  const monthlyGoalQuota = state.goals.reduce((s, g) => s + (g.monthly || 0), 0);

  const estPortfolio = meta.isPastMonth
    ? Math.max(0, currentPortfolio - (monthlyAutoPac * monthsAgo))
    : currentPortfolio + (monthlyAutoPac * monthsAgo);
  const estGoals = meta.isPastMonth
    ? Math.max(0, currentGoals - (monthlyGoalQuota * monthsAgo))
    : currentGoals + (monthlyGoalQuota * monthsAgo);

  return {
    closingBalance: monthIncome - monthExpense,
    portfolioValue: estPortfolio,
    goalsTotalSaved: estGoals
  };
}

// ==========================================================
// INITIALIZATION & APPLE PAY DEEP-LINK HANDLER
// ==========================================================
window.initSpeseSmartApp = function() {
  updateMonthLabel();
  applyPrivacyModeUI();
  updatePlanBadgeUI();
  updateCoachVoiceUI();

  const deductCheckbox = document.getElementById('deductGoalsToggle');
  if (deductCheckbox) deductCheckbox.checked = state.deductGoalsFromSafe;

  const appleUrlBox = document.getElementById('applePayUrlPreview');
  if (appleUrlBox) {
    const baseUrl = window.location.origin + window.location.pathname;
    appleUrlBox.innerText = `${baseUrl}?add=1&amount=[Importo]&note=[Esercente]`;
  }

  // Handle Apple Pay / iOS Shortcuts URL parameters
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
        note: `Apple Pay • ${rawNote}`,
        date: todayISO(),
        recurring: false,
        accountId: state.accountRouting.expenses || state.accounts[0]?.id
      });
      persistState();
      showToast(`Apple Pay registrato: -${rawAmt.toFixed(2)} € (${rawCat})`);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  // Check if any automatic PAC investments are due this month
  checkDueAutoInvestments();
  if (typeof window.applyPlatformUI === 'function') window.applyPlatformUI();
  if (typeof initAndroidAutoPayments === 'function') initAndroidAutoPayments();
  renderAll();
};

// ==========================================================
// HELPERS & TOAST
// ==========================================================
function formatEUR(val, showSign = false) {
  const num = parseFloat(val) || 0;
  const formatted = Math.abs(num).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
  if (showSign) return `${num >= 0 ? '+' : '-'}${formatted} €`;
  return `${num < 0 ? '-' : ''}${formatted} €`;
}

function formatEURStyled(val, showSign = false) {
  const num = parseFloat(val) || 0;
  const formatted = Math.abs(num).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
  const sign = showSign ? (num >= 0 ? '+' : '-') : (num < 0 ? '-' : '');
  const parts = formatted.split(',');
  return `${sign}${parts[0]}<span class="amount-decimals">,${parts[1] || '00'} €</span>`;
}

const shortMonthsIT = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];

function formatShortDateIT(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '—';
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const yest = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const yestStr = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
  if (isoDate === todayStr) return 'Oggi';
  if (isoDate === yestStr) return 'Ieri';
  const [y, m, d] = isoDate.split('-').map(Number);
  const yearSuffix = y !== today.getFullYear() ? ` ${y}` : '';
  return `${d} ${shortMonthsIT[m - 1] || ''}${yearSuffix}`;
}

function getCategoryMeta(catName, type) {
  const list = state.categories[type] || [];
  return list.find(c => c.name === catName) || { name: catName, icon: '🏷️', color: '#64748b' };
}

function getAccountById(accId) {
  return state.accounts.find(a => a.id === accId) || state.accounts[0] || { id: 'acc_main', name: 'Conto Principale', color: '#10b981' };
}

function getAccountLiveBalance(acc) {
  let bal = parseFloat(acc.initialBalance) || 0;
  state.transactions.forEach(t => {
    const txAccId = t.accountId || state.accountRouting[t.type === 'income' ? 'salary' : 'expenses'] || state.accounts[0]?.id;
    if (txAccId === acc.id) {
      if (t.type === 'income') bal += parseFloat(t.amount) || 0;
      else bal -= parseFloat(t.amount) || 0;
    }
  });
  return bal;
}

function getAccountRolesList(accId) {
  const roles = [];
  if (state.accountRouting.salary === accId) roles.push('Stipendio');
  if (state.accountRouting.expenses === accId) roles.push('Spese');
  if (state.accountRouting.investments === accId) roles.push('Investimenti');
  if (state.accountRouting.savings === accId) roles.push('Risparmi');
  return roles;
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
// NAVIGATION & MONTH SWITCHER
// ==========================================================
function updateMonthLabel() {
  const meta = getSelectedMonthMeta();
  const el = document.getElementById('currentMonthLabel');
  if (el) el.innerText = meta.label;
  const todayBtn = document.getElementById('backToTodayBtn');
  if (todayBtn) todayBtn.classList.toggle('hidden', meta.isCurrentMonth);
}

window.changeMonth = function(delta) {
  state.monthOffset += delta;
  updateMonthLabel();
  renderAll();
};

window.resetToCurrentMonth = function() {
  state.monthOffset = 0;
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
        ? 'flex flex-col items-center justify-center gap-1 min-h-[46px] text-emerald-400 transition active:scale-95'
        : 'flex flex-col items-center justify-center gap-1 min-h-[46px] text-[#7D8596] hover:text-white transition active:scale-95';
      const lbl = btn.querySelector('span');
      if (lbl) lbl.className = t === tabId ? 'text-[10px] font-semibold tracking-[-0.01em]' : 'text-[10px] font-medium tracking-[-0.01em]';
    }
  });

  // Hide month selector on Investments & PAC (portfolio & compound simulator are non-monthly)
  const monthBar = document.getElementById('monthNavBar');
  if (monthBar) monthBar.classList.toggle('hidden', tabId === 'investments');

  if (tabId === 'investments' && subTab) setInvSubTab(subTab);
  if (tabId === 'plan' && subTab) setPlanSubTab(subTab);
  if (tabId === 'investments') {
    updateInvestmentFreeGates();
    renderPacSimulator();
  }
  if (tabId === 'analytics') {
    renderChart();
    if (subTab === 'coach') {
      setTimeout(() => document.getElementById('coachSection')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    }
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.setInvSubTab = function(sub) {
  state.invSubTab = sub;
  document.getElementById('invSubPortfolio').classList.toggle('hidden', sub !== 'portfolio');
  document.getElementById('invSubPac').classList.toggle('hidden', sub !== 'pac');
  document.getElementById('subTabBtnPortfolio').className = sub === 'portfolio'
    ? 'py-2 rounded-[11px] segmented-btn-active transition'
    : 'py-2 rounded-[11px] segmented-btn-idle hover:text-white transition';
  document.getElementById('subTabBtnPac').className = sub === 'pac'
    ? 'py-2 rounded-[11px] segmented-btn-active transition'
    : 'py-2 rounded-[11px] segmented-btn-idle hover:text-white transition';
  updateInvestmentFreeGates();
  if (sub === 'pac') renderPacSimulator();
};

window.setPlanSubTab = function(sub) {
  state.planSubTab = sub;
  document.getElementById('planSubGoals').classList.toggle('hidden', sub !== 'goals');
  document.getElementById('planSubSubs').classList.toggle('hidden', sub !== 'subs');
  document.getElementById('subTabBtnGoals').className = sub === 'goals'
    ? 'py-2 rounded-[11px] segmented-btn-active transition'
    : 'py-2 rounded-[11px] segmented-btn-idle hover:text-white transition';
  document.getElementById('subTabBtnSubs').className = sub === 'subs'
    ? 'py-2 rounded-[11px] segmented-btn-active transition'
    : 'py-2 rounded-[11px] segmented-btn-idle hover:text-white transition';
};

// ==========================================================
// PRIVACY & FREE / PRO DEMO MODE
// ==========================================================
window.togglePrivacyMode = function() {
  state.privacyMode = !state.privacyMode;
  applyPrivacyModeUI();
  persistState();
  showToast(state.privacyMode ? 'Modalità Privacy attiva' : 'Importi visibili');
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
  if (txt) txt.innerText = state.privacyMode ? 'Nascosto' : 'Visibile';
}

const WAITLIST_STORAGE_KEY = 'spesesmart_pro_waitlist';

function isWaitlistJoined() {
  try {
    return localStorage.getItem(WAITLIST_STORAGE_KEY) === 'true';
  } catch (_) {
    return false;
  }
}

function updateWaitlistUI() {
  const joined = isWaitlistJoined();
  const btn = document.getElementById('proWaitlistBtn');
  const note = document.getElementById('proWaitlistStatusNote');
  if (btn) {
    btn.innerText = joined ? '✓ Preferenza salvata in locale' : 'Mi interessa PRO — Avvisami';
    btn.className = joined
      ? 'w-full h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-semibold text-xs transition'
      : 'w-full h-11 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#1A1304] font-semibold text-xs transition active:scale-[0.98]';
  }
  if (note) {
    note.innerText = joined
      ? 'Salvato solo sul tuo dispositivo: nessun addebito e nessuna email inviata automaticamente.'
      : 'Nessun pagamento attivo in Fase 1: salvataggio 100% locale senza raccolta dati.';
  }
}

window.toggleProWaitlist = function() {
  const next = !isWaitlistJoined();
  try {
    if (next) localStorage.setItem(WAITLIST_STORAGE_KEY, 'true');
    else localStorage.removeItem(WAITLIST_STORAGE_KEY);
  } catch (_) {}
  updateWaitlistUI();
  showToast(next ? 'Interesse per SpeseSmart PRO registrato in locale!' : 'Preferenza rimossa dalla lista d\'attesa locale.');
};

function updatePlanBadgeUI() {
  const badge = document.getElementById('planBadgeBtn');
  const demoBtn = document.getElementById('demoPlanToggleBtn');
  const isPhase1 = window.NativeBridge?.isPhase1FreeMode ? window.NativeBridge.isPhase1FreeMode() : true;
  if (badge) {
    if (state.isPro) {
      badge.innerText = isPhase1 ? 'BETA' : 'PRO';
      badge.className = 'px-1.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-[0.06em] bg-amber-400/15 text-amber-300 border border-amber-400/25 hover:bg-amber-400/25 transition';
    } else {
      badge.innerText = 'FREE';
      badge.className = 'px-1.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-[0.06em] bg-white/[0.08] text-[#9AA2B1] border border-white/[0.1] hover:border-amber-400/50 transition';
    }
  }
  if (demoBtn) {
    demoBtn.innerText = state.isPro ? 'Passa a Free' : 'Anteprima Pro';
    demoBtn.className = state.isPro
      ? 'h-10 px-4 rounded-xl bg-white/[0.1] text-white font-semibold text-xs transition flex-shrink-0'
      : 'h-10 px-4 rounded-xl bg-amber-400 text-[#1A1304] font-semibold text-xs transition flex-shrink-0';
  }
  const pricingBox = document.getElementById('storekitPricingSection');
  const waitlistBox = document.getElementById('phase1WaitlistSection');
  if (pricingBox && waitlistBox) {
    pricingBox.classList.toggle('hidden', isPhase1);
    waitlistBox.classList.toggle('hidden', !isPhase1);
  }
  updateWaitlistUI();
}

window.openPremiumModal = function() {
  updatePlanBadgeUI();
  openOverlay('premiumModal');
};
window.closePremiumModal = function() { closeOverlay('premiumModal'); };

window.toggleDemoProPlan = function() {
  state.isPro = !state.isPro;
  if (!state.isPro) state.pacSessionUnlocked = false;
  persistState();
  updatePlanBadgeUI();
  renderAll();
  showToast(state.isPro ? 'Anteprima funzionalità PRO attiva (nessun addebito)' : 'Modalità Piano FREE attiva');
};

// ==========================================================
// SETTINGS & APPLE PAY iOS SHORTCUTS
// ==========================================================
window.openSettingsModal = function() {
  if (typeof updateGeminiKeyBadge === 'function') updateGeminiKeyBadge();
  if (typeof updateDriveStatusUI === 'function') updateDriveStatusUI();
  if (typeof window.refreshAndroidAutoPayStatus === 'function') window.refreshAndroidAutoPayStatus();
  openOverlay('settingsModal');
};
window.closeSettingsModal = function() { closeOverlay('settingsModal'); };

window.copyApplePayShortcutUrl = function() {
  const txt = document.getElementById('applePayUrlPreview').innerText;
  navigator.clipboard.writeText(txt).then(() => {
    showToast('URL Comandi Rapidi iOS copiato');
  }).catch(() => showToast('Copia manuale dall\'anteprima'));
};

window.testApplePayDeepLink = function() {
  const cat = window.AIPlanner ? window.AIPlanner.autoCategorizeText('Starbucks Milano', state.categories) : 'Ristoranti & Bar';
  state.transactions.unshift({
    id: Date.now(),
    type: 'expense',
    amount: 4.80,
    category: cat,
    note: 'Apple Pay • Starbucks Milano',
    date: todayISO(),
    recurring: false,
    accountId: state.accountRouting.expenses || state.accounts[0]?.id
  });
  persistState();
  renderAll();
  closeSettingsModal();
  showToast('Simulazione Apple Pay: -4,80 € registrati');
};

// ==========================================================
// MULTI-ACCOUNT & ACTION ROUTING
// ==========================================================
function renderHomeAccountsStrip() {
  const row = document.getElementById('homeAccountsRow');
  if (!row) return;
  row.innerHTML = state.accounts.map(acc => {
    const bal = getAccountLiveBalance(acc);
    const roles = getAccountRolesList(acc.id);
    const roleText = roles.length > 0 ? roles.join(' · ') : 'Generico';
    return `
      <button type="button" onclick="openAccountsModal()" class="text-left surface-card hover:bg-[#15181F] rounded-[18px] px-3.5 py-3 min-w-[152px] flex-shrink-0 transition active:scale-[0.98] relative overflow-hidden">
        <span class="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full" style="background:${acc.color || '#10b981'}"></span>
        <div class="pl-1.5">
          <span class="text-[11px] text-[#858E9E] block truncate">${roleText}</span>
          <span class="text-[13px] font-semibold text-white block truncate mt-0.5">${acc.name}</span>
          <span class="text-[15px] font-bold text-[#F5F7FA] num privacy-blur block mt-1.5 tracking-[-0.02em]">${formatEUR(bal)}</span>
        </div>
      </button>
    `;
  }).join('') + `
    <button type="button" onclick="openAccountsModal()" class="rounded-[18px] border border-dashed border-white/[0.14] hover:border-white/[0.28] bg-white/[0.02] hover:bg-white/[0.04] px-4 py-3 min-w-[96px] flex-shrink-0 flex flex-col items-center justify-center gap-1.5 text-[#858E9E] hover:text-white transition active:scale-[0.98]">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
      <span class="text-[11px] font-medium">Conto</span>
    </button>
  `;
}

function populateAccountSelect(selectId, selectedAccId = null) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML = state.accounts.map(a =>
    `<option value="${a.id}" ${a.id === selectedAccId ? 'selected' : ''}>${a.name}</option>`
  ).join('');
}

window.openAccountsModal = function() {
  resetAccountForm();
  renderAccountsManager();
  openOverlay('accountsModal');
};
window.closeAccountsModal = function() { closeOverlay('accountsModal'); };

function renderAccountsManager() {
  const listEl = document.getElementById('accountsManagerList');
  if (listEl) {
    listEl.innerHTML = state.accounts.map(acc => {
      const bal = getAccountLiveBalance(acc);
      const roles = getAccountRolesList(acc.id);
      return `
        <div class="px-3.5 py-3 flex items-center justify-between gap-2.5 hover:bg-white/[0.02] transition">
          <div onclick="editAccount('${acc.id}')" class="flex items-center gap-3 min-w-0 flex-1 cursor-pointer">
            <span class="w-1 h-7 rounded-full flex-shrink-0" style="background:${acc.color || '#10b981'}"></span>
            <div class="min-w-0">
              <span class="text-[13px] font-semibold text-white block truncate">${acc.name}</span>
              <span class="text-[11px] text-[#858E9E] block truncate">${acc.bank ? acc.bank + ' · ' : ''}${roles.length ? roles.join(', ') : 'Nessun ruolo'}</span>
            </div>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0">
            <span class="text-[13px] font-semibold text-white num privacy-blur">${formatEUR(bal)}</span>
            ${state.accounts.length > 1 ? `<button onclick="deleteAccount('${acc.id}')" aria-label="Elimina conto" class="w-8 h-8 rounded-full text-[#858E9E] hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition"><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg></button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  populateAccountSelect('routeSalarySelect', state.accountRouting.salary);
  populateAccountSelect('routeExpensesSelect', state.accountRouting.expenses);
  populateAccountSelect('routeInvestmentsSelect', state.accountRouting.investments);
  populateAccountSelect('routeSavingsSelect', state.accountRouting.savings);
}

window.editAccount = function(accId) {
  const acc = state.accounts.find(a => a.id === accId);
  if (!acc) return;
  document.getElementById('editAccountId').value = acc.id;
  document.getElementById('accountFormHeading').innerText = `Modifica: ${acc.name}`;
  document.getElementById('accNameInput').value = acc.name;
  document.getElementById('accBankInput').value = acc.bank || '';
  document.getElementById('accBalanceInput').value = acc.initialBalance;
  document.getElementById('accColorInput').value = acc.color || '#10b981';
  document.getElementById('accCancelEditBtn').classList.remove('hidden');
};

window.resetAccountForm = function() {
  document.getElementById('editAccountId').value = '';
  document.getElementById('accountFormHeading').innerText = 'Aggiungi Nuovo Conto';
  document.getElementById('accNameInput').value = '';
  document.getElementById('accBankInput').value = '';
  document.getElementById('accBalanceInput').value = '';
  document.getElementById('accColorInput').value = '#10b981';
  document.getElementById('accCancelEditBtn').classList.add('hidden');
};

window.saveAccountFromForm = function() {
  const editId = document.getElementById('editAccountId').value;
  const name = document.getElementById('accNameInput').value.trim();
  const bank = document.getElementById('accBankInput').value.trim();
  const initialBalance = parseFloat(document.getElementById('accBalanceInput').value) || 0;
  const color = document.getElementById('accColorInput').value || '#10b981';

  if (!name) {
    showToast('Inserisci il nome del conto');
    return;
  }

  if (editId) {
    const idx = state.accounts.findIndex(a => a.id === editId);
    if (idx !== -1) state.accounts[idx] = { ...state.accounts[idx], name, bank, initialBalance, color };
    showToast('Conto aggiornato');
  } else {
    state.accounts.push({ id: `acc_${Date.now()}`, name, bank, initialBalance, color });
    showToast(`Conto "${name}" aggiunto`);
  }

  resetAccountForm();
  persistState();
  renderAccountsManager();
  renderAll();
};

window.deleteAccount = function(accId) {
  if (state.accounts.length <= 1) return;
  if (!confirm('Eliminare questo conto?')) return;
  state.accounts = state.accounts.filter(a => a.id !== accId);
  const fallbackId = state.accounts[0].id;
  ['salary', 'expenses', 'investments', 'savings'].forEach(k => {
    if (state.accountRouting[k] === accId) state.accountRouting[k] = fallbackId;
  });
  persistState();
  renderAccountsManager();
  renderAll();
  showToast('Conto rimosso');
};

window.saveAccountRouting = function() {
  state.accountRouting = {
    salary: document.getElementById('routeSalarySelect').value,
    expenses: document.getElementById('routeExpensesSelect').value,
    investments: document.getElementById('routeInvestmentsSelect').value,
    savings: document.getElementById('routeSavingsSelect').value
  };
  persistState();
  renderAccountsManager();
  renderHomeAccountsStrip();
  showToast('Assegnazione conti aggiornata');
};

// ==========================================================
// QUICK ADD (2 TAP) + CUSTOMIZER
// ==========================================================
window.quickAdd = function(amount, category, note) {
  const meta = getSelectedMonthMeta();
  state.transactions.unshift({
    id: Date.now(),
    type: 'expense',
    amount: parseFloat(amount),
    category,
    note,
    date: meta.defaultDateISO,
    recurring: false,
    accountId: state.accountRouting.expenses || state.accounts[0]?.id
  });
  persistState();
  renderAll();
  showToast(state.privacyMode ? 'Spesa rapida salvata' : `Aggiunto: -${parseFloat(amount).toFixed(2)} € (${note})`);
};

window.renderQuickAddButtons = function() {
  const row = document.getElementById('quickAddButtonsRow');
  if (!row) return;
  const visibleItems = state.isPro ? state.quickAdds : state.quickAdds.slice(0, 4);
  row.innerHTML = visibleItems.map(item => `
    <button type="button" onclick="quickAdd(${item.amount}, '${item.category.replace(/'/g, "\\'")}', '${item.label.replace(/'/g, "\\'")}')" class="surface-card hover:bg-[#15181F] px-2 py-3 rounded-[18px] text-center transition flex flex-col items-center group active:scale-[0.96]">
      <span class="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-[17px] mb-1.5">${item.icon || '🏷️'}</span>
      <span class="text-[12px] font-semibold text-white group-hover:text-emerald-400 num privacy-blur leading-tight">${parseFloat(item.amount).toFixed(2).replace('.', ',')} €</span>
      <span class="text-[11px] text-[#858E9E] truncate w-full mt-0.5">${item.label}</span>
    </button>
  `).join('');
};

window.openQuickAddCustomizer = function() {
  renderQuickAddCustomizerForm();
  openOverlay('quickAddModal');
};
window.closeQuickAddCustomizer = function() { closeOverlay('quickAddModal'); };

window.renderQuickAddCustomizerForm = function() {
  const container = document.getElementById('quickAddCustomizerList');
  if (!container) return;
  const expCats = state.categories.expense;
  container.innerHTML = state.quickAdds.map((item, idx) => `
    <div class="p-3.5 bg-[#090B0E] border border-white/[0.07] rounded-2xl space-y-2.5">
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold text-emerald-400">Tasto #${idx + 1}</span>
        ${state.quickAdds.length > 2 ? `<button onclick="removeQuickAddSlot(${idx})" class="text-[11px] text-rose-400 hover:underline font-medium">Rimuovi</button>` : ''}
      </div>
      <div class="grid grid-cols-12 gap-2">
        <input type="text" id="qa_icon_${idx}" value="${item.icon || '🏷️'}" maxlength="4" class="col-span-3 ios-input !min-h-[40px] text-center !text-lg">
        <input type="text" id="qa_label_${idx}" value="${item.label}" placeholder="Nome" class="col-span-9 ios-input !min-h-[40px] px-3 !text-[13px] font-medium">
      </div>
      <div class="grid grid-cols-12 gap-2">
        <input type="number" step="0.10" id="qa_amount_${idx}" value="${item.amount}" class="col-span-5 ios-input !min-h-[40px] px-3 !text-[13px] font-semibold !text-emerald-400 num">
        <select id="qa_cat_${idx}" class="col-span-7 ios-input !min-h-[40px] px-2.5 !text-[13px]">
          ${expCats.map(c => `<option value="${c.name}" ${c.name === item.category ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}
        </select>
      </div>
    </div>
  `).join('');
};

window.addNewQuickAddSlot = function() {
  if (!state.isPro && state.quickAdds.length >= 4) {
    showToast('Nel piano Free puoi avere fino a 4 tasti rapidi');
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
  showToast('Spese rapide aggiornate');
};

window.resetQuickAdds = function() {
  state.quickAdds = JSON.parse(JSON.stringify(defaultQuickAdds));
  persistState();
  renderQuickAddCustomizerForm();
  renderQuickAddButtons();
  showToast('Tasti rapidi ripristinati');
};

// ==========================================================
// TRANSACTIONS CRUD, FILTERS (MULTI-CATEGORY) & CSV EXPORT
// ==========================================================
let editingAutoPayDraftId = null;

window.openAddModal = function(isRecurringPreset = false) {
  editingAutoPayDraftId = null;
  const meta = getSelectedMonthMeta();
  document.getElementById('editTxId').value = '';
  document.getElementById('modalTitle').innerText = 'Nuovo Movimento';
  document.getElementById('modalSubmitBtn').innerText = 'Salva';
  document.getElementById('modalDeleteTxBtn')?.classList.add('hidden');
  document.getElementById('modalAmount').value = '';
  document.getElementById('modalNote').value = '';
  document.getElementById('modalDate').value = meta.defaultDateISO;
  document.getElementById('modalRecurring').checked = isRecurringPreset;
  setModalType('expense');
  openOverlay('addModal');
  setTimeout(() => document.getElementById('modalAmount')?.focus(), 140);
};

window.openEditModal = function(id) {
  editingAutoPayDraftId = null;
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;
  document.getElementById('editTxId').value = tx.id;
  document.getElementById('modalTitle').innerText = 'Modifica Movimento';
  document.getElementById('modalSubmitBtn').innerText = 'Aggiorna';
  document.getElementById('modalDeleteTxBtn')?.classList.remove('hidden');
  document.getElementById('modalAmount').value = tx.amount;
  document.getElementById('modalNote').value = tx.note;
  document.getElementById('modalDate').value = tx.date;
  document.getElementById('modalRecurring').checked = !!tx.recurring;
  setModalType(tx.type, tx.category, tx.accountId);
  openOverlay('addModal');
};

window.deleteTransactionFromModal = function() {
  const editId = document.getElementById('editTxId').value;
  if (!editId) return;
  const tx = state.transactions.find(t => String(t.id) === String(editId));
  if (!tx) return;
  closeModal();
  deleteTransaction(tx.id);
};

window.closeModal = function() {
  editingAutoPayDraftId = null;
  closeOverlay('addModal');
};

window.setModalType = function(type, preselectedCat = null, preselectedAccId = null) {
  state.modalSelectedType = type;
  document.getElementById('typeBtnExpense').className = type === 'expense'
    ? 'py-2 rounded-[11px] text-[13px] font-semibold bg-rose-500 text-white transition'
    : 'py-2 rounded-[11px] text-[13px] font-medium text-[#8E97A8] hover:text-white transition';
  document.getElementById('typeBtnIncome').className = type === 'income'
    ? 'py-2 rounded-[11px] text-[13px] font-semibold bg-emerald-500 text-[#04140C] transition'
    : 'py-2 rounded-[11px] text-[13px] font-medium text-[#8E97A8] hover:text-white transition';

  const list = state.categories[type] || [];
  state.modalSelectedCategory = preselectedCat || list[0]?.name || 'Altro';
  const defaultAccId = preselectedAccId || (type === 'income' ? state.accountRouting.salary : state.accountRouting.expenses) || state.accounts[0]?.id;
  populateAccountSelect('modalAccount', defaultAccId);
  renderModalCategoryGrid();
};

function renderModalCategoryGrid() {
  const grid = document.getElementById('modalCategoryGrid');
  const list = state.categories[state.modalSelectedType] || [];
  grid.innerHTML = list.map(cat => {
    const active = cat.name === state.modalSelectedCategory;
    return `
      <button type="button" onclick="selectModalCategory('${cat.name.replace(/'/g, "\\'")}')" class="flex items-center gap-2 px-3 py-2.5 rounded-xl text-left text-xs font-medium border transition ${active ? 'bg-emerald-500/15 border-emerald-500/50 text-white' : 'bg-[#090B0E] border-white/[0.07] text-[#9AA2B1] hover:border-white/[0.16] hover:text-white'}">
        <span class="text-[15px]">${cat.icon}</span>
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
  const accountId = document.getElementById('modalAccount').value || state.accounts[0]?.id;

  if (!amount || amount <= 0) {
    showToast('Inserisci un importo valido');
    return;
  }

  if (editId) {
    const idx = state.transactions.findIndex(t => String(t.id) === String(editId));
    if (idx !== -1) {
      state.transactions[idx] = { ...state.transactions[idx], type: state.modalSelectedType, amount, category: state.modalSelectedCategory, note, date, recurring, accountId };
      showToast('Movimento aggiornato');
    }
  } else {
    const newTx = { id: Date.now(), type: state.modalSelectedType, amount, category: state.modalSelectedCategory, note, date, recurring, accountId };
    if (editingAutoPayDraftId) {
      newTx.autoPayId = editingAutoPayDraftId;
      state.pendingAutoPayDrafts = (state.pendingAutoPayDrafts || []).filter(d => String(d.autoPayId) !== String(editingAutoPayDraftId));
      editingAutoPayDraftId = null;
    }
    state.transactions.unshift(newTx);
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
      ? 'h-9 px-3.5 rounded-full bg-white text-black font-semibold transition whitespace-nowrap'
      : 'h-9 px-3.5 rounded-full bg-[#101216] text-[#9AA2B1] hover:text-white font-medium border border-white/[0.08] transition whitespace-nowrap';
  });
  renderTransactionList();
};

window.toggleTxCategoryFilterBar = function() {
  state.txCategoryFilterOpen = !state.txCategoryFilterOpen;
  renderTxCategoryFilterUI();
};

window.toggleTxCategorySelection = function(catName) {
  const idx = state.txSelectedCategories.indexOf(catName);
  if (idx === -1) state.txSelectedCategories.push(catName);
  else state.txSelectedCategories.splice(idx, 1);
  renderTxCategoryFilterUI();
  renderTransactionList();
};

window.clearTxCategorySelection = function() {
  state.txSelectedCategories = [];
  renderTxCategoryFilterUI();
  renderTransactionList();
};

function renderTxCategoryFilterUI() {
  const bar = document.getElementById('txCategoryFilterBar');
  const btn = document.getElementById('txFilterCategoriesBtn');
  const badge = document.getElementById('txCatSelectedBadge');
  const row = document.getElementById('txCategoryPillsRow');
  if (!bar || !btn || !row) return;

  const activeCount = state.txSelectedCategories.length;
  bar.classList.toggle('hidden', !state.txCategoryFilterOpen);

  if (state.txCategoryFilterOpen || activeCount > 0) {
    btn.className = 'h-9 px-3.5 rounded-full bg-white/[0.14] text-white font-semibold border border-emerald-500/45 transition whitespace-nowrap inline-flex items-center gap-1.5';
  } else {
    btn.className = 'h-9 px-3.5 rounded-full bg-[#101216] text-[#9AA2B1] hover:text-white font-medium border border-white/[0.08] transition whitespace-nowrap inline-flex items-center gap-1.5';
  }

  if (badge) {
    badge.classList.toggle('hidden', activeCount === 0);
    badge.innerText = activeCount;
  }

  const allCats = [...state.categories.expense, ...state.categories.income];
  const uniqueCats = [];
  const seen = new Set();
  allCats.forEach(c => {
    if (!seen.has(c.name)) {
      seen.add(c.name);
      uniqueCats.push(c);
    }
  });

  const clearBtn = activeCount > 0
    ? `<button onclick="clearTxCategorySelection()" class="h-8 px-3 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25 text-[11px] font-semibold whitespace-nowrap transition">Azzera (${activeCount})</button>`
    : '';

  row.innerHTML = clearBtn + uniqueCats.map(c => {
    const isSel = state.txSelectedCategories.includes(c.name);
    return `
      <button onclick="toggleTxCategorySelection('${c.name.replace(/'/g, "\\'")}')" class="h-8 px-3 rounded-full text-[11px] font-medium whitespace-nowrap border transition inline-flex items-center gap-1.5 ${isSel ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 font-semibold' : 'bg-[#101216] border-white/[0.08] text-[#9AA2B1] hover:text-white'}">
        <span>${c.icon}</span>
        <span>${c.name}</span>
      </button>
    `;
  }).join('');
}

window.exportTransactionsCSV = function() {
  const meta = getSelectedMonthMeta();
  const rows = [['Data', 'Tipo', 'Conto', 'Categoria', 'Nota', 'Importo', 'Ricorrente']];
  getTransactionsForMonth(meta.key).forEach(t => {
    const acc = getAccountById(t.accountId);
    rows.push([t.date, t.type === 'income' ? 'Entrata' : 'Uscita', `"${acc.name}"`, `"${t.category}"`, `"${(t.note || '').replace(/"/g, '""')}"`, t.amount.toFixed(2), t.recurring ? 'Si' : 'No']);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `SpeseSmart_${meta.key}.csv`;
  link.click();
  showToast(`CSV esportato (${meta.label})`);
};

// ==========================================================
// RECEIPT SCANNER (OCR)
// ==========================================================
window.openReceiptModal = function() {
  if (!state.isPro && state.receiptScansThisMonth >= 3) {
    showToast('Limite di 3 scontrini/mese raggiunto nel piano Free');
    openPremiumModal();
    return;
  }
  document.getElementById('receiptResultBox').classList.add('hidden');
  document.getElementById('btnConfirmReceipt').disabled = true;
  populateReceiptCategorySelect();
  openOverlay('receiptModal');
};
window.closeReceiptModal = function() { closeOverlay('receiptModal'); };

function populateReceiptCategorySelect(selected = null) {
  const sel = document.getElementById('receiptExtCat');
  if (!sel) return;
  sel.innerHTML = state.categories.expense.map(c =>
    `<option value="${c.name}" ${c.name === selected ? 'selected' : ''}>${c.icon} ${c.name}</option>`
  ).join('');
}

function downscaleImageToJpegBase64(dataUrl, maxDim = 1280, quality = 0.8) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim && dataUrl.startsWith('data:image/jpeg')) {
        resolve({ base64: dataUrl.split(',')[1] || '', mimeType: 'image/jpeg' });
        return;
      }
      if (width > height && width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else if (height >= width && height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve({ base64: compressed.split(',')[1] || '', mimeType: 'image/jpeg' });
    };
    img.onerror = () => {
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      resolve({ base64, mimeType: 'image/jpeg' });
    };
    img.src = dataUrl;
  });
}

window.handleReceiptUpload = function(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const overlay = document.getElementById('receiptScanOverlay');
  overlay.classList.remove('hidden');

  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const dataUrl = e.target.result || '';
      const { base64, mimeType } = await downscaleImageToJpegBase64(dataUrl, 1280, 0.8);
      const result = await window.AIPlanner.scanReceiptImage(base64, mimeType || file.type || 'image/jpeg', file.name, state.categories);
      overlay.classList.add('hidden');
      fillReceiptPreview(result.merchant, result.amount, result.category, result.date);
    } catch (err) {
      overlay.classList.add('hidden');
      showToast(err?.message || 'Errore lettura scontrino, riprova');
      if (err?.code === 'PHASE1_CLOUD_AI_PAUSED') {
        closeReceiptModal();
        openPremiumModal();
      }
    }
  };
  reader.readAsDataURL(file);
};

window.simulateReceiptScan = function(merchant, amount, category) {
  const overlay = document.getElementById('receiptScanOverlay');
  overlay.classList.remove('hidden');
  setTimeout(() => {
    overlay.classList.add('hidden');
    fillReceiptPreview(merchant, amount, category, getSelectedMonthMeta().defaultDateISO);
  }, 750);
};

function fillReceiptPreview(merchant, amount, category, dateStr = null) {
  document.getElementById('receiptExtAmount').value = (parseFloat(amount) || 0).toFixed(2);
  document.getElementById('receiptExtDate').value = dateStr || getSelectedMonthMeta().defaultDateISO;
  document.getElementById('receiptExtNote').value = merchant;
  populateReceiptCategorySelect(category);
  document.getElementById('receiptResultBox').classList.remove('hidden');
  document.getElementById('btnConfirmReceipt').disabled = false;
  showToast('Scontrino elaborato');
}

window.confirmReceiptTransaction = function() {
  const amount = parseFloat(document.getElementById('receiptExtAmount').value);
  const date = document.getElementById('receiptExtDate').value || todayISO();
  const note = document.getElementById('receiptExtNote').value.trim() || 'Scontrino';
  const category = document.getElementById('receiptExtCat').value;
  if (!amount || amount <= 0) return;

  state.transactions.unshift({
    id: Date.now(),
    type: 'expense',
    amount,
    category,
    note,
    date,
    recurring: false,
    accountId: state.accountRouting.expenses || state.accounts[0]?.id
  });
  state.receiptScansThisMonth++;
  persistState();
  closeReceiptModal();
  renderAll();
  showToast(`Spesa registrata: -${formatEUR(amount)}`);
};

// ==========================================================
// BANK STATEMENT CSV IMPORT
// ==========================================================
window.openImportModal = function() {
  if (!state.isPro) {
    showToast('L\'importazione CSV è una funzione SpeseSmart Pro');
    openPremiumModal();
    return;
  }
  state.parsedImportItems = [];
  document.getElementById('btnConfirmImport').disabled = true;
  document.getElementById('importPreviewList').innerHTML = '<div class="text-center text-xs text-[#717A8C] py-6">Seleziona un file CSV bancario o carica i movimenti dimostrativi</div>';
  openOverlay('importModal');
};
window.closeImportModal = function() { closeOverlay('importModal'); };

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
      const date = cols[0].match(/\d{4}-\d{2}-\d{2}/) ? cols[0] : getSelectedMonthMeta().defaultDateISO;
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
    showToast(`${items.length} movimenti letti dal CSV`);
  };
  reader.readAsText(file);
};

window.loadSampleBankStatement = function() {
  const d = getSelectedMonthMeta().defaultDateISO;
  const rawSamples = [
    { date: d, desc: 'ESSELUNGA SUPERSTORE MILANO', amount: 64.30, type: 'expense' },
    { date: d, desc: 'ENI STATION CARBURANTE', amount: 50.00, type: 'expense' },
    { date: d, desc: 'DELIVEROO CENA SUSHI', amount: 32.50, type: 'expense' },
    { date: d, desc: 'AMAZON EU MARKETPLACE', amount: 24.90, type: 'expense' },
    { date: d, desc: 'BONIFICO RIMBORSO SPESE', amount: 120.00, type: 'income' }
  ];
  state.parsedImportItems = rawSamples.map((s, idx) => ({
    ...s,
    id: Date.now() + idx,
    category: s.type === 'income' ? 'Regali & Rimborsi' : (window.AIPlanner ? window.AIPlanner.autoCategorizeText(s.desc, state.categories) : 'Altro')
  }));
  renderImportPreview();
  showToast('5 movimenti bancari analizzati');
};

function renderImportPreview() {
  document.getElementById('importPreviewList').innerHTML = state.parsedImportItems.map(item => `
    <div class="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#151820] border border-white/[0.06] text-xs gap-2.5">
      <div class="truncate flex-1 text-left">
        <span class="font-semibold text-white block truncate">${item.desc}</span>
        <span class="text-[11px] text-[#858E9E]">${formatShortDateIT(item.date)} · ${item.category}</span>
      </div>
      <span class="font-semibold num flex-shrink-0 ${item.type === 'expense' ? 'text-rose-400' : 'text-emerald-400'}">${item.type === 'expense' ? '-' : '+'}${formatEUR(item.amount)}</span>
    </div>
  `).join('');
  document.getElementById('btnConfirmImport').disabled = state.parsedImportItems.length === 0;
}

window.confirmImport = function() {
  state.parsedImportItems.forEach(item => {
    const accId = item.type === 'income' ? state.accountRouting.salary : state.accountRouting.expenses;
    state.transactions.unshift({
      id: Date.now() + Math.random(),
      type: item.type,
      amount: item.amount,
      category: item.category,
      note: item.desc,
      date: item.date,
      recurring: false,
      accountId: accId || state.accounts[0]?.id
    });
  });
  persistState();
  closeImportModal();
  renderAll();
  showToast(`${state.parsedImportItems.length} movimenti importati`);
};

// ==========================================================
// INVESTMENTS, AUTOMATIC PAC & FREE ONE-TIME GATES
// ==========================================================
function updateInvestmentFreeGates() {
  const banner = document.getElementById('invFreeNoticeBanner');
  const bannerTxt = document.getElementById('invFreeNoticeText');

  const invGate = document.getElementById('invProLockGate');
  const invContent = document.getElementById('invPortfolioContent');

  const pacGate = document.getElementById('pacProLockGate');
  const pacContent = document.getElementById('pacSimulatorContent');
  const pacResultCard = document.getElementById('pacResultCard');
  const pacFreeRunBtn = document.getElementById('pacFreeRunBtn');

  if (state.isPro) {
    if (banner) banner.classList.add('hidden');
    if (invGate) invGate.classList.add('hidden');
    if (invContent) invContent.classList.remove('hidden');
    if (pacGate) pacGate.classList.add('hidden');
    if (pacContent) pacContent.classList.remove('hidden');
    if (pacResultCard) pacResultCard.classList.remove('hidden');
    if (pacFreeRunBtn) pacFreeRunBtn.classList.add('hidden');
    return;
  }

  // FREE MODE LOGIC (one-time lifetime usage for Investments & PAC Simulator)
  if (state.invSubTab === 'portfolio') {
    if (state.freeInvestmentUsed) {
      if (banner) banner.classList.add('hidden');
      if (invGate) invGate.classList.remove('hidden');
      if (invContent) invContent.classList.add('hidden');
    } else {
      if (banner) banner.classList.remove('hidden');
      if (bannerTxt) bannerTxt.innerText = 'Piano Free: hai 1 operazione gratuita sugli Investimenti (una tantum).';
      if (invGate) invGate.classList.add('hidden');
      if (invContent) invContent.classList.remove('hidden');
    }
  } else {
    if (state.freePacUsed && !state.pacSessionUnlocked) {
      if (banner) banner.classList.add('hidden');
      if (pacGate) pacGate.classList.remove('hidden');
      if (pacContent) pacContent.classList.add('hidden');
    } else if (state.freePacUsed && state.pacSessionUnlocked) {
      if (banner) banner.classList.remove('hidden');
      if (bannerTxt) bannerTxt.innerText = 'Hai usato la tua simulazione PAC gratuita. Passa a Pro per simulazioni illimitate.';
      if (pacGate) pacGate.classList.add('hidden');
      if (pacContent) pacContent.classList.remove('hidden');
      if (pacResultCard) pacResultCard.classList.remove('hidden');
      if (pacFreeRunBtn) pacFreeRunBtn.classList.add('hidden');
    } else {
      if (banner) banner.classList.remove('hidden');
      if (bannerTxt) bannerTxt.innerText = 'Piano Free: imposta i parametri e avvia la tua unica simulazione PAC gratuita.';
      if (pacGate) pacGate.classList.add('hidden');
      if (pacContent) pacContent.classList.remove('hidden');
      if (pacResultCard) pacResultCard.classList.add('hidden');
      if (pacFreeRunBtn) pacFreeRunBtn.classList.remove('hidden');
    }
  }
}

window.onPacSliderChange = function() {
  if (!state.isPro && state.freePacUsed) {
    // User already burned their 1 free simulation and tries to change parameters again
    state.pacSessionUnlocked = false;
    updateInvestmentFreeGates();
    showToast('Prova gratuita PAC esaurita. Passa a Pro per nuove simulazioni.');
    return;
  }
  if (!state.isPro && !state.freePacUsed) {
    // Just update slider labels until they click "Calcola Simulazione PAC"
    const initial = parseFloat(document.getElementById('pacInitialInput').value) || 0;
    const monthly = parseFloat(document.getElementById('pacMonthlyInput').value) || 0;
    const rate = parseFloat(document.getElementById('pacRateInput').value) || 7;
    const years = parseInt(document.getElementById('pacYearsInput').value) || 15;
    document.getElementById('pacInitLabel').innerText = `${initial.toLocaleString('it-IT')} €`;
    document.getElementById('pacMonthlyLabel').innerText = `${monthly.toLocaleString('it-IT')} € / mese`;
    document.getElementById('pacRateLabel').innerText = `${rate.toFixed(1)}%`;
    document.getElementById('pacYearsLabel').innerText = `${years} anni`;
    return;
  }
  renderPacSimulator();
};

window.executeFreePacSimulation = function() {
  if (!state.isPro && state.freePacUsed) {
    openPremiumModal();
    return;
  }
  state.freePacUsed = true;
  state.pacSessionUnlocked = true;
  persistState();
  updateInvestmentFreeGates();
  renderPacSimulator();
  showToast('Simulazione PAC completata (prova gratuita utilizzata)');
};

function consumeFreeInvestmentAction() {
  if (!state.isPro) {
    state.freeInvestmentUsed = true;
    persistState();
    updateInvestmentFreeGates();
    showToast('Operazione salvata. Prova gratuita Investimenti completata.');
  }
}

window.openAddAssetModal = function() {
  if (!state.isPro && state.freeInvestmentUsed) {
    openPremiumModal();
    return;
  }
  document.getElementById('editAssetId').value = '';
  document.getElementById('assetModalTitle').innerText = 'Aggiungi Strumento';
  document.getElementById('modalDeleteAssetBtn')?.classList.add('hidden');
  document.getElementById('assetName').value = '';
  document.getElementById('assetTicker').value = '';
  document.getElementById('assetQuantity').value = '';
  document.getElementById('assetBuyPrice').value = '';
  openOverlay('addAssetModal');
};

window.openEditAssetModal = function(id) {
  if (!state.isPro && state.freeInvestmentUsed) {
    openPremiumModal();
    return;
  }
  const a = state.investments.find(x => x.id === id);
  if (!a) return;
  document.getElementById('editAssetId').value = a.id;
  document.getElementById('assetModalTitle').innerText = 'Modifica Strumento';
  document.getElementById('modalDeleteAssetBtn')?.classList.remove('hidden');
  document.getElementById('assetName').value = a.name;
  document.getElementById('assetTicker').value = a.ticker;
  document.getElementById('assetType').value = a.type;
  document.getElementById('assetQuantity').value = a.quantity;
  document.getElementById('assetBuyPrice').value = a.buyPrice;
  openOverlay('addAssetModal');
};

window.deleteAssetFromModal = function() {
  const editId = document.getElementById('editAssetId').value;
  if (!editId) return;
  const a = state.investments.find(x => String(x.id) === String(editId));
  if (!a) return;
  closeAssetModal();
  deleteAsset(a.id);
};
window.closeAssetModal = function() { closeOverlay('addAssetModal'); };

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

  const colors = { 'ETF & Azioni': '#38bdf8', 'Obbligazioni & BTP': '#10b981', 'Conti Deposito': '#f59e0b', 'Criptovalute': '#f97316', 'Oro & Materie Prime': '#eab308' };
  const simulatedCurrent = parseFloat((buyPrice * (1 + (Math.random() * 0.14 - 0.02))).toFixed(2));

  if (editId) {
    const idx = state.investments.findIndex(a => String(a.id) === String(editId));
    if (idx !== -1) state.investments[idx] = { ...state.investments[idx], name, ticker, type, quantity, buyPrice, color: colors[type] || '#38bdf8' };
    showToast('Asset aggiornato');
  } else {
    state.investments.push({ id: Date.now(), name, ticker, type, quantity, buyPrice, currentPrice: simulatedCurrent, color: colors[type] || '#38bdf8' });
    showToast(`Asset ${ticker} aggiunto`);
  }

  consumeFreeInvestmentAction();
  persistState();
  closeAssetModal();
  renderAll();
};

window.deleteAsset = function(id) {
  if (!state.isPro && state.freeInvestmentUsed) {
    openPremiumModal();
    return;
  }
  if (!confirm('Rimuovere questo strumento dal portafoglio?')) return;
  state.investments = state.investments.filter(a => a.id !== id);
  state.autoInvestments = state.autoInvestments.filter(p => p.assetId !== id);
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
  showToast('Quotazioni aggiornate');
};

// AUTOMATIC MONTHLY INVESTMENTS (PAC)
window.openAutoInvestModal = function(editId = null) {
  if (!state.isPro && state.freeInvestmentUsed) {
    openPremiumModal();
    return;
  }
  if (state.investments.length === 0) {
    showToast('Aggiungi prima almeno uno strumento in portafoglio');
    return;
  }
  const assetSel = document.getElementById('autoInvAssetSelect');
  assetSel.innerHTML = state.investments.map(a => `<option value="${a.id}">${a.name} (${a.ticker})</option>`).join('');
  populateAccountSelect('autoInvAccountSelect', state.accountRouting.investments || state.accounts[0]?.id);

  if (editId) {
    const rule = state.autoInvestments.find(p => p.id === editId);
    if (rule) {
      document.getElementById('editAutoInvId').value = rule.id;
      document.getElementById('autoInvModalTitle').innerText = 'Modifica Piano Automatico';
      assetSel.value = rule.assetId;
      document.getElementById('autoInvAmount').value = rule.amount;
      document.getElementById('autoInvDay').value = rule.dayOfMonth;
      document.getElementById('autoInvAccountSelect').value = rule.accountId;
    }
  } else {
    document.getElementById('editAutoInvId').value = '';
    document.getElementById('autoInvModalTitle').innerText = 'Nuovo Investimento Automatico';
    document.getElementById('autoInvAmount').value = '150';
    document.getElementById('autoInvDay').value = '1';
  }
  openOverlay('autoInvestModal');
};
window.closeAutoInvestModal = function() { closeOverlay('autoInvestModal'); };

window.saveAutoInvestFromModal = function() {
  const editId = document.getElementById('editAutoInvId').value;
  const assetId = parseInt(document.getElementById('autoInvAssetSelect').value, 10);
  const amount = parseFloat(document.getElementById('autoInvAmount').value);
  const dayOfMonth = Math.min(28, Math.max(1, parseInt(document.getElementById('autoInvDay').value, 10) || 1));
  const accountId = document.getElementById('autoInvAccountSelect').value;

  if (!assetId || !amount || amount <= 0) {
    showToast('Inserisci un importo valido');
    return;
  }

  if (editId) {
    const idx = state.autoInvestments.findIndex(p => String(p.id) === String(editId));
    if (idx !== -1) state.autoInvestments[idx] = { ...state.autoInvestments[idx], assetId, amount, dayOfMonth, accountId };
    showToast('Piano automatico aggiornato');
  } else {
    state.autoInvestments.push({
      id: Date.now(),
      assetId,
      amount,
      dayOfMonth,
      accountId,
      active: true,
      lastExecutedMonth: ''
    });
    showToast(`PAC automatico da ${amount} €/mese attivato`);
  }

  consumeFreeInvestmentAction();
  persistState();
  closeAutoInvestModal();
  renderAll();
};

window.toggleAutoInvestActive = function(id) {
  const rule = state.autoInvestments.find(p => p.id === id);
  if (!rule) return;
  rule.active = !rule.active;
  persistState();
  renderAutoInvestments();
  showToast(rule.active ? 'Piano PAC riattivato' : 'Piano PAC in pausa');
};

window.deleteAutoInvest = function(id) {
  if (!confirm('Eliminare questo piano di investimento automatico?')) return;
  state.autoInvestments = state.autoInvestments.filter(p => p.id !== id);
  persistState();
  renderAutoInvestments();
  showToast('Piano automatico eliminato');
};

window.executeAutoInvestNow = function(id, silent = false) {
  const rule = state.autoInvestments.find(p => p.id === id);
  if (!rule) return;
  const asset = state.investments.find(a => a.id === rule.assetId);
  if (!asset) return;

  const addedQty = rule.amount / Math.max(0.01, asset.currentPrice);
  const oldCost = asset.quantity * asset.buyPrice;
  const newQty = asset.quantity + addedQty;
  asset.buyPrice = parseFloat(((oldCost + rule.amount) / newQty).toFixed(4));
  asset.quantity = parseFloat(newQty.toFixed(4));
  rule.lastExecutedMonth = getMonthKeyFromDate(new Date());

  // Record outflow on the linked investment account
  state.transactions.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    type: 'expense',
    amount: rule.amount,
    category: 'Investimenti',
    note: `PAC Automatico • ${asset.ticker}`,
    date: todayISO(),
    recurring: false,
    accountId: rule.accountId || state.accountRouting.investments || state.accounts[0]?.id
  });

  persistState();
  if (!silent) {
    renderAll();
    showToast(`Eseguito PAC: +${formatEUR(rule.amount)} su ${asset.ticker}`);
  }
};

function checkDueAutoInvestments() {
  const now = new Date();
  const curKey = getMonthKeyFromDate(now);
  let executedCount = 0;
  state.autoInvestments.forEach(rule => {
    if (rule.active && now.getDate() >= rule.dayOfMonth && rule.lastExecutedMonth !== curKey) {
      executeAutoInvestNow(rule.id, true);
      executedCount++;
    }
  });
  if (executedCount > 0) {
    showToast(`${executedCount} investimento/i automatici PAC eseguiti questo mese`);
  }
}

function renderAutoInvestments() {
  const listEl = document.getElementById('autoInvestmentsList');
  const subEl = document.getElementById('autoInvSummarySub');
  if (!listEl) return;

  const activeTotal = state.autoInvestments.filter(p => p.active).reduce((s, p) => s + (p.amount || 0), 0);
  if (subEl) {
    subEl.innerText = activeTotal > 0
      ? `${formatEUR(activeTotal)} / mese programmati`
      : 'Programma versamenti mensili automatici';
  }

  if (state.autoInvestments.length === 0) {
    listEl.innerHTML = '<div class="surface-card rounded-[20px] p-5 text-center text-xs text-[#858E9E]">Nessun investimento automatico configurato.</div>';
    return;
  }

  const curKey = getMonthKeyFromDate(new Date());
  listEl.innerHTML = `<div class="surface-card rounded-[20px] divide-y divide-white/[0.06] overflow-hidden">` + state.autoInvestments.map(rule => {
    const asset = state.investments.find(a => a.id === rule.assetId);
    const acc = getAccountById(rule.accountId);
    const executedThisMonth = rule.lastExecutedMonth === curKey;
    return `
      <div class="px-4 py-3.5 flex items-center justify-between gap-2.5 ${rule.active ? '' : 'opacity-55'}">
        <div onclick="openAutoInvestModal(${rule.id})" class="min-w-0 flex-1 cursor-pointer">
          <div class="flex items-center gap-2">
            <span class="text-[13px] font-semibold text-white truncate">${asset ? asset.name : 'Asset rimosso'}</span>
          </div>
          <span class="text-[11px] text-[#858E9E] block mt-0.5 truncate">
            Giorno ${rule.dayOfMonth} · ${acc.name} · ${executedThisMonth ? '<span class="text-emerald-400 font-medium">Eseguito</span>' : (rule.active ? 'In programma' : 'In pausa')}
          </span>
        </div>
        <div class="flex items-center gap-1.5 flex-shrink-0">
          <span class="text-[13px] font-semibold text-emerald-400 num privacy-blur mr-1">${formatEUR(rule.amount)}</span>
          <button onclick="executeAutoInvestNow(${rule.id})" title="Esegui versamento ora" class="h-8 px-2.5 rounded-full bg-emerald-500/12 hover:bg-emerald-500/22 text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold transition">Esegui</button>
          <button onclick="toggleAutoInvestActive(${rule.id})" title="${rule.active ? 'Metti in pausa' : 'Riattiva'}" aria-label="${rule.active ? 'Pausa' : 'Attiva'}" class="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#9AA2B1] hover:text-white flex items-center justify-center transition">
            ${rule.active
              ? '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg>'
              : '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z"/></svg>'}
          </button>
          <button onclick="deleteAutoInvest(${rule.id})" aria-label="Elimina PAC" class="w-8 h-8 rounded-full text-[#737C8C] hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
          </button>
        </div>
      </div>
    `;
  }).join('') + `</div>`;
}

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

  const svg = document.getElementById('pacChartSvg');
  const W = 320, H = 136, padL = 6, padR = 8, padT = 14, padB = 22;
  const maxVal = Math.max(1, proj.finalBalance);
  const pts = proj.points;
  const stepX = (W - padL - padR) / Math.max(1, pts.length - 1);
  const plotH = H - padT - padB;
  const baseY = H - padB;
  const midY = padT + plotH * 0.5;

  const fmtCompact = (v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M €` : (v >= 1000 ? `${Math.round(v / 1000)}k €` : `${Math.round(v)} €`);

  const balancePath = pts.map((p, i) => {
    const x = padL + i * stepX;
    const y = baseY - ((p.balance / maxVal) * plotH);
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  const endX = (padL + (pts.length - 1) * stepX).toFixed(1);
  const endBalY = (baseY - ((pts[pts.length - 1].balance / maxVal) * plotH)).toFixed(1);
  const endConY = (baseY - ((pts[pts.length - 1].contributed / maxVal) * plotH)).toFixed(1);
  const balanceArea = `${balancePath} L ${endX} ${baseY} L ${padL} ${baseY} Z`;

  const contribPath = pts.map((p, i) => {
    const x = padL + i * stepX;
    const y = baseY - ((p.contributed / maxVal) * plotH);
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  const contribArea = `${contribPath} L ${endX} ${baseY} L ${padL} ${baseY} Z`;

  svg.innerHTML = `
    <defs>
      <linearGradient id="pacGradBal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#10b981" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#10b981" stop-opacity="0.0"/>
      </linearGradient>
      <linearGradient id="pacGradCon" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/>
      </linearGradient>
    </defs>
    <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="2 3"/>
    <line x1="${padL}" y1="${midY.toFixed(1)}" x2="${W - padR}" y2="${midY.toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="2 3"/>
    <line x1="${padL}" y1="${baseY}" x2="${W - padR}" y2="${baseY}" stroke="rgba(255,255,255,0.1)"/>
    <text x="${padL}" y="${padT - 3}" fill="#737C8C" font-size="8.5">${fmtCompact(maxVal)}</text>
    <text x="${padL}" y="${(midY - 3).toFixed(1)}" fill="#737C8C" font-size="8.5">${fmtCompact(maxVal / 2)}</text>
    <path d="${balanceArea}" fill="url(#pacGradBal)"/>
    <path d="${contribArea}" fill="url(#pacGradCon)"/>
    <path d="${balancePath}" fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${contribPath}" fill="none" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3" stroke-linecap="round"/>
    <circle cx="${endX}" cy="${endBalY}" r="3.5" fill="#10b981" stroke="#0D0F14" stroke-width="1.5"/>
    <circle cx="${endX}" cy="${endConY}" r="3" fill="#38bdf8" stroke="#0D0F14" stroke-width="1.5"/>
    <text x="${padL}" y="${H - 5}" fill="#858E9E" font-size="9.5">Oggi</text>
    <text x="${(W / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle" fill="#737C8C" font-size="9.5">+${Math.round(years / 2)}a</text>
    <text x="${W - padR}" y="${H - 5}" text-anchor="end" fill="#34D399" font-size="9.5" font-weight="600">+${years} anni</text>
  `;
};

// ==========================================================
// SAVINGS GOALS
// ==========================================================
window.toggleDeductGoals = function() {
  state.deductGoalsFromSafe = document.getElementById('deductGoalsToggle').checked;
  persistState();
  renderSummaryMetrics();
  showToast(state.deductGoalsFromSafe ? 'Quota obiettivi protetta nel Safe-to-Spend' : 'Quota obiettivi non detratta');
};

window.openGoalModal = function() {
  if (!state.isPro && state.goals.length >= 1) {
    showToast('Nel piano Free puoi avere 1 obiettivo attivo');
    openPremiumModal();
    return;
  }
  document.getElementById('editGoalId').value = '';
  document.getElementById('goalModalTitle').innerText = 'Nuovo Obiettivo di Risparmio';
  document.getElementById('goalIcon').value = '✈️';
  document.getElementById('goalName').value = '';
  document.getElementById('goalTarget').value = '';
  document.getElementById('goalCurrent').value = '0';
  document.getElementById('goalMonthly').value = '100';
  document.getElementById('goalDeadline').value = '';
  populateAccountSelect('goalAccountSelect', state.accountRouting.savings || state.accounts[0]?.id);
  openOverlay('goalModal');
};

window.openEditGoalModal = function(id) {
  const g = state.goals.find(x => x.id === id);
  if (!g) return;
  document.getElementById('editGoalId').value = g.id;
  document.getElementById('goalModalTitle').innerText = 'Modifica Obiettivo';
  document.getElementById('goalIcon').value = g.icon || '🎯';
  document.getElementById('goalName').value = g.name;
  document.getElementById('goalTarget').value = g.target;
  document.getElementById('goalCurrent').value = g.current;
  document.getElementById('goalMonthly').value = g.monthly;
  document.getElementById('goalDeadline').value = g.deadline || '';
  populateAccountSelect('goalAccountSelect', g.accountId || state.accountRouting.savings || state.accounts[0]?.id);
  openOverlay('goalModal');
};
window.closeGoalModal = function() { closeOverlay('goalModal'); };

window.saveGoalFromModal = function() {
  const editId = document.getElementById('editGoalId').value;
  const icon = document.getElementById('goalIcon').value.trim() || '🎯';
  const name = document.getElementById('goalName').value.trim();
  const target = parseFloat(document.getElementById('goalTarget').value);
  const current = parseFloat(document.getElementById('goalCurrent').value) || 0;
  const monthly = parseFloat(document.getElementById('goalMonthly').value) || 0;
  const deadline = document.getElementById('goalDeadline').value;
  const accountId = document.getElementById('goalAccountSelect').value || state.accountRouting.savings;

  if (!name || !target || target <= 0) {
    showToast('Inserisci nome e target validi');
    return;
  }

  if (editId) {
    const idx = state.goals.findIndex(g => String(g.id) === String(editId));
    if (idx !== -1) state.goals[idx] = { ...state.goals[idx], icon, name, target, current, monthly, deadline, accountId };
    showToast('Obiettivo aggiornato');
  } else {
    state.goals.push({ id: Date.now(), icon, name, target, current, monthly, deadline, accountId });
    showToast(`Obiettivo "${name}" creato`);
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
  showToast(`+${addAmt.toFixed(0)} € accantonati in "${g.name}"`);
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
  openOverlay('categoryManagerModal');
  renderCategoryManagerList();
};
window.closeCategoryManager = function() {
  closeOverlay('categoryManagerModal');
  renderAll();
};
window.setCatMgrTab = function(type) {
  state.catMgrActiveTab = type;
  document.getElementById('catMgrTabExpense').className = type === 'expense' ? 'py-2 rounded-[11px] text-[13px] font-semibold bg-rose-500 text-white transition' : 'py-2 rounded-[11px] text-[13px] font-medium text-[#8E97A8] hover:text-white transition';
  document.getElementById('catMgrTabIncome').className = type === 'income' ? 'py-2 rounded-[11px] text-[13px] font-semibold bg-emerald-500 text-[#04140C] transition' : 'py-2 rounded-[11px] text-[13px] font-medium text-[#8E97A8] hover:text-white transition';
  renderCategoryManagerList();
};

function renderCategoryManagerList() {
  const list = state.categories[state.catMgrActiveTab] || [];
  document.getElementById('catMgrList').innerHTML = list.map(c => `
    <div class="flex items-center justify-between px-3.5 py-2.5">
      <span class="text-[13px] font-medium text-white flex items-center gap-2.5"><span>${c.icon}</span><span>${c.name}</span></span>
      <button onclick="deleteCategory('${c.name.replace(/'/g, "\\'")}')" aria-label="Elimina categoria" class="w-8 h-8 rounded-full text-[#737C8C] hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
      </button>
    </div>
  `).join('');
}

window.saveCategoryFromForm = function() {
  const name = document.getElementById('catFormName').value.trim();
  const icon = document.getElementById('catFormIcon').value.trim() || '🏷️';
  if (!name) return;
  const totalCats = state.categories.expense.length + state.categories.income.length;
  if (!state.isPro && totalCats >= 14) {
    showToast('Categorie illimitate disponibili con Pro');
    openPremiumModal();
    return;
  }
  state.categories[state.catMgrActiveTab].push({ name, icon, color: '#10b981' });
  document.getElementById('catFormName').value = '';
  persistState();
  renderCategoryManagerList();
  renderAll();
  showToast('Categoria aggiunta');
};

window.deleteCategory = function(catName) {
  state.categories[state.catMgrActiveTab] = state.categories[state.catMgrActiveTab].filter(c => c.name !== catName);
  persistState();
  renderCategoryManagerList();
  renderAll();
};

// ==========================================================
// CLICKABLE INSIGHT DETAIL MODAL
// ==========================================================
window._lastInsights = [];
window._activeInsight = null;

window.openInsightDetail = function(idx) {
  const ins = window._lastInsights[idx];
  if (!ins) return;
  window._activeInsight = ins;

  const badgeEl = document.getElementById('insightDetailBadge');
  badgeEl.innerText = ins.badge || 'Consiglio';
  const badgeColors = {
    positive: 'bg-emerald-500/15 text-emerald-400',
    warning: 'bg-amber-500/15 text-amber-300',
    danger: 'bg-rose-500/15 text-rose-400',
    tip: 'bg-sky-500/15 text-sky-400',
    info: 'bg-white/[0.08] text-[#DCE1EA]'
  };
  badgeEl.className = `inline-block text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1.5 ${badgeColors[ins.type] || badgeColors.info}`;

  document.getElementById('insightDetailTitle').innerText = ins.title;
  document.getElementById('insightDetailBody').innerText = ins.details || ins.text;

  const impactBox = document.getElementById('insightDetailImpactBox');
  if (ins.impactMonthly > 0) {
    impactBox.classList.remove('hidden');
    document.getElementById('insightDetailImpactLabel').innerText = ins.impactLabel || 'Impatto mensile';
    document.getElementById('insightDetailImpactMonthly').innerText = `${ins.impactMonthly.toLocaleString('it-IT')} € / mese`;
    document.getElementById('insightDetailImpactAnnual').innerText = `${(ins.impactAnnual || ins.impactMonthly * 12).toLocaleString('it-IT')} € / anno`;
  } else {
    impactBox.classList.add('hidden');
  }

  const stepsEl = document.getElementById('insightDetailSteps');
  stepsEl.innerHTML = (ins.steps || []).map((s, i) => `
    <li class="flex items-start gap-2.5 text-[13px] text-[#DCE1EA] bg-[#090B0E] px-3.5 py-3 rounded-2xl border border-white/[0.06]">
      <span class="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold text-[11px] flex items-center justify-center flex-shrink-0 mt-0.5 num">${i + 1}</span>
      <span class="leading-relaxed">${s}</span>
    </li>
  `).join('');

  const catBtn = document.getElementById('insightFilterCatBtn');
  if (ins.relatedCategory) {
    catBtn.classList.remove('hidden');
    catBtn.innerText = `Filtra "${ins.relatedCategory}"`;
  } else {
    catBtn.classList.add('hidden');
  }

  openOverlay('insightDetailModal');
};

window.closeInsightDetailModal = function() { closeOverlay('insightDetailModal'); };

window.jumpToInsightCategory = function() {
  const cat = window._activeInsight?.relatedCategory;
  closeInsightDetailModal();
  if (!cat) return;
  state.txCategoryFilterOpen = true;
  state.txSelectedCategories = [cat];
  switchTab('transactions');
  renderTxCategoryFilterUI();
  renderTransactionList();
};

window.askCoachFromInsight = function() {
  const q = window._activeInsight?.promptQuestion || window._activeInsight?.title;
  closeInsightDetailModal();
  if (!q) return;
  document.getElementById('coachSection')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  askQuickAi(q);
};

// ==========================================================
// AI COACH CHAT & VOICE (WEB SPEECH API + TTS)
// ==========================================================
let speechRecognition = null;
let isListeningVoice = false;

function updateCoachVoiceUI() {
  const iconOn = document.getElementById('ttsIconOn');
  const iconOff = document.getElementById('ttsIconOff');
  const label = document.getElementById('ttsToggleLabel');
  if (iconOn && iconOff) {
    iconOn.classList.toggle('hidden', !state.coachVoiceReply);
    iconOff.classList.toggle('hidden', state.coachVoiceReply);
  }
  if (label) label.innerText = state.coachVoiceReply ? 'Voce ON' : 'Voce';
}

window.toggleCoachVoiceReply = function() {
  state.coachVoiceReply = !state.coachVoiceReply;
  if (!state.coachVoiceReply) {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (window.NativeBridge?.isNativeAndroid && window.NativeBridge.isNativeAndroid()) {
      window.NativeBridge.stopNativeSpeech();
    }
  }
  persistState();
  updateCoachVoiceUI();
  showToast(state.coachVoiceReply ? 'Risposte vocali attivate' : 'Risposte vocali disattivate');
};

window.speakCoachText = function(text) {
  const clean = (text || '').replace(/[*_#`]/g, '');
  if (!clean) return;
  if ('speechSynthesis' in window && !window.NativeBridge?.isNativeAndroid?.()) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'it-IT';
    utter.rate = 1.03;
    window.speechSynthesis.speak(utter);
    return;
  }
  if (window.NativeBridge?.isNativeAndroid && window.NativeBridge.isNativeAndroid()) {
    window.NativeBridge.speakNativeText(clean).catch(() => {});
    return;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'it-IT';
    utter.rate = 1.03;
    window.speechSynthesis.speak(utter);
    return;
  }
  showToast('Sintesi vocale non supportata su questo browser');
};

window.toggleVoiceRecognition = async function() {
  if (isListeningVoice) {
    stopVoiceRecognition();
    return;
  }
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    if (window.NativeBridge?.isNativeAndroid && window.NativeBridge.isNativeAndroid()) {
      const statusBar = document.getElementById('voiceStatusBar');
      const statusText = document.getElementById('voiceStatusText');
      const input = document.getElementById('aiChatInput');
      try {
        statusBar?.classList.remove('hidden');
        if (statusText) statusText.innerText = 'In ascolto con Android...';
        const res = await window.NativeBridge.startNativeSpeechRecognition('it-IT');
        statusBar?.classList.add('hidden');
        const transcript = (res?.text || '').trim();
        if (transcript) {
          if (input) input.value = transcript;
          submitAiChat(true);
        }
      } catch (err) {
        statusBar?.classList.add('hidden');
        showToast(err?.message || 'Nessuna voce rilevata');
      }
      return;
    }
    showToast('Riconoscimento vocale non supportato su questo browser (prova Chrome o Safari)');
    return;
  }

  try {
    speechRecognition = new SpeechRec();
    speechRecognition.lang = 'it-IT';
    speechRecognition.interimResults = true;
    speechRecognition.continuous = false;

    const statusBar = document.getElementById('voiceStatusBar');
    const statusText = document.getElementById('voiceStatusText');
    const micBtn = document.getElementById('voiceMicBtn');
    const input = document.getElementById('aiChatInput');

    speechRecognition.onstart = () => {
      isListeningVoice = true;
      statusBar?.classList.remove('hidden');
      if (statusText) statusText.innerText = 'In ascolto... parla ora';
      if (micBtn) micBtn.className = 'w-11 h-11 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/45 flex items-center justify-center transition flex-shrink-0 active:scale-95';
    };

    speechRecognition.onresult = (event) => {
      let transcript = '';
      let isFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
        if (event.results[i].isFinal) isFinal = true;
      }
      if (input) input.value = transcript.trim();
      if (statusText && transcript) statusText.innerText = `"${transcript.trim()}"`;
      if (isFinal && transcript.trim()) {
        stopVoiceRecognition();
        submitAiChat(true);
      }
    };

    speechRecognition.onerror = (event) => {
      stopVoiceRecognition();
      if (event.error === 'not-allowed') showToast('Consenti l\'accesso al microfono per parlare con il Coach');
      else showToast('Nessuna voce rilevata, riprova');
    };

    speechRecognition.onend = () => {
      stopVoiceRecognition();
    };

    speechRecognition.start();
  } catch (err) {
    stopVoiceRecognition();
    showToast('Impossibile avviare il microfono');
  }
};

window.stopVoiceRecognition = function() {
  isListeningVoice = false;
  if (speechRecognition) {
    try { speechRecognition.stop(); } catch (_) {}
    speechRecognition = null;
  }
  document.getElementById('voiceStatusBar')?.classList.add('hidden');
  const micBtn = document.getElementById('voiceMicBtn');
  if (micBtn) micBtn.className = 'w-11 h-11 rounded-full bg-[#171A21] hover:bg-[#20242E] text-[#DCE1EA] hover:text-white border border-white/[0.09] flex items-center justify-center transition flex-shrink-0 active:scale-95';
};

function appendChatBubble(role, text, source = '') {
  const thread = document.getElementById('aiChatThread');
  if (!thread) return null;
  const wrapper = document.createElement('div');
  if (role === 'user') {
    wrapper.className = 'flex justify-end';
    wrapper.innerHTML = `
      <div class="bg-emerald-500/15 border border-emerald-500/25 text-white rounded-2xl rounded-tr-md px-3.5 py-2.5 max-w-[85%]">
        <p class="text-[13px] leading-relaxed">${text.replace(/</g, '&lt;')}</p>
      </div>
    `;
  } else {
    const safeSpeak = text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' ');
    wrapper.className = 'flex items-start gap-2.5';
    wrapper.innerHTML = `
      <div class="w-7 h-7 rounded-full bg-white/[0.07] border border-white/[0.09] flex items-center justify-center text-emerald-400 flex-shrink-0 mt-0.5">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v18m0-18l-3.5 3.5M12 3l3.5 3.5M5 12h14"/></svg>
      </div>
      <div class="bg-[#151820] border border-white/[0.07] rounded-2xl rounded-tl-md px-3.5 py-2.5 max-w-[88%] space-y-2">
        <p class="text-[13px] text-[#E6EAF2] leading-relaxed">${text.replace(/</g, '&lt;')}</p>
        ${source ? `
          <div class="flex items-center justify-between gap-3 pt-1.5 border-t border-white/[0.06]">
            <span class="text-[10px] text-[#858E9E]">${source}</span>
            <button onclick="speakCoachText('${safeSpeak}')" class="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium inline-flex items-center gap-1">
              <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19.114 5.636a9 9 0 010 12.728M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"/></svg>
              <span>Ascolta</span>
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }
  thread.appendChild(wrapper);
  thread.scrollTop = thread.scrollHeight;
  return wrapper;
}

window.askQuickAi = function(prompt) {
  document.getElementById('aiChatInput').value = prompt;
  submitAiChat();
};

window.submitAiChat = async function(fromVoice = false) {
  const input = document.getElementById('aiChatInput');
  const q = input.value.trim();
  if (!q) return;

  appendChatBubble('user', q);
  input.value = '';

  if (!state.isPro) {
    appendChatBubble('assistant', 'Il Coach di Budget AI completo (testo e voce) è incluso nella futura versione SpeseSmart PRO. Puoi attivare l\'anteprima gratuita dalle Impostazioni o iscriverti alla lista d\'attesa.', 'Piano Free');
    return;
  }

  const loadingBubble = appendChatBubble('assistant', 'Analisi del tuo mese in corso...');
  const meta = getSelectedMonthMeta();
  const monthTxs = getTransactionsForMonth(meta.key);
  const res = await window.AIPlanner.answerFinancialQuestion(q, state, monthTxs, meta);

  if (loadingBubble) loadingBubble.remove();
  appendChatBubble('assistant', res.text, res.source);

  if (state.coachVoiceReply || fromVoice) {
    speakCoachText(res.text);
  }
};

window.copyMonthlyWrapped = function() {
  if (!window.AIPlanner) return;
  const meta = getSelectedMonthMeta();
  const monthTxs = getTransactionsForMonth(meta.key);
  const { score, grade, wrapped } = window.AIPlanner.computeHealthyBudgetScore(state, monthTxs, meta);
  const summary = `SpeseSmart — Riepilogo ${meta.label}\nHealthy Budget Score: ${score}/100 (${grade})\nTasso di risparmio: ${wrapped.savingsRate.toFixed(1)}%\nCategoria principale: ${wrapped.topCategory}`;
  navigator.clipboard.writeText(summary).then(() => showToast('Riepilogo copiato negli appunti'));
};

// ==========================================================
// MASTER RENDERING PIPELINE (MONTH-AWARE!)
// ==========================================================
function renderAll() {
  updateCurrentMonthSnapshot();
  renderAutoPayDraftsBanner();
  renderSummaryMetrics();
  renderHomeAccountsStrip();
  renderQuickAddButtons();
  renderHomeRecentList();
  renderAiCoachAndWrapped();
  renderChart();
  renderTxCategoryFilterUI();
  renderTransactionList();
  renderInvestments();
  renderAutoInvestments();
  updateInvestmentFreeGates();
  renderGoals();
  renderRecurringList();
}

function renderSummaryMetrics() {
  const meta = getSelectedMonthMeta();
  const monthTxs = getTransactionsForMonth(meta.key);

  let income = 0, expense = 0;
  monthTxs.forEach(t => {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  });

  const remainingBalance = income - expense;
  const snapshot = getSnapshotForSelectedMonth(meta, income, expense);
  const pctRemaining = income > 0 ? Math.max(0, Math.min(100, (remainingBalance / income) * 100)) : 0;

  document.getElementById('heroBalanceLabel').innerText = meta.isPastMonth
    ? `Saldo Finale · ${meta.label}`
    : (meta.isFutureMonth ? `Previsione · ${meta.label}` : 'Disponibilità Residua');

  document.getElementById('heroPeriodSub').innerText = meta.isCurrentMonth ? 'questo mese' : meta.label.toLowerCase();
  document.getElementById('totalRemainingAmount').innerHTML = formatEURStyled(remainingBalance);

  const bar = document.getElementById('budgetProgressBar');
  if (bar) {
    bar.style.width = `${pctRemaining}%`;
    bar.className = `h-full rounded-full transition-all duration-500 ${pctRemaining >= 30 ? 'bg-emerald-500' : pctRemaining >= 10 ? 'bg-amber-400' : 'bg-rose-500'}`;
  }

  const pctBadge = document.getElementById('budgetPercentBadge');
  if (pctBadge) {
    pctBadge.innerText = meta.isPastMonth
      ? `Chiusura · ${pctRemaining.toFixed(0)}%`
      : `${pctRemaining.toFixed(1)}% rimasto`;
    pctBadge.className = `text-[11px] font-semibold px-2.5 py-0.5 rounded-full border num ${
      pctRemaining >= 30
        ? 'bg-emerald-500/12 text-emerald-400 border-emerald-500/20'
        : pctRemaining >= 10
          ? 'bg-amber-400/12 text-amber-300 border-amber-400/25'
          : 'bg-rose-500/12 text-rose-400 border-rose-500/25'
    }`;
  }

  document.getElementById('totalIncome').innerText = `+${formatEUR(income)}`;
  document.getElementById('totalExpense').innerText = `-${formatEUR(expense)}`;

  // Switch between Safe-to-Spend (Current) and Historical Snapshot (Past Month)
  const currentStrip = document.getElementById('heroCurrentStrip');
  const pastStrip = document.getElementById('heroPastStrip');

  if (meta.isPastMonth) {
    currentStrip.classList.add('hidden');
    pastStrip.classList.remove('hidden');
    document.getElementById('pastSnapshotMonthTag').innerText = meta.label;
    document.getElementById('pastClosingBalance').innerText = formatEUR(snapshot.closingBalance);
    document.getElementById('pastPortfolioVal').innerText = formatEUR(snapshot.portfolioValue);
    document.getElementById('pastGoalsVal').innerText = formatEUR(snapshot.goalsTotalSaved);
  } else {
    currentStrip.classList.remove('hidden');
    pastStrip.classList.add('hidden');

    const totalGoalMonthlyQuota = state.goals.reduce((s, g) => s + (g.monthly || 0), 0);
    const spendablePool = state.deductGoalsFromSafe ? Math.max(0, remainingBalance - totalGoalMonthlyQuota) : Math.max(0, remainingBalance);
    const today = new Date();
    const daysInMonth = new Date(meta.year, meta.month + 1, 0).getDate();
    const remainingDays = meta.isCurrentMonth ? Math.max(1, daysInMonth - today.getDate() + 1) : daysInMonth;
    const safeDaily = spendablePool / remainingDays;

    document.getElementById('safeToSpendAmount').innerText = formatEUR(safeDaily);
    document.getElementById('safeToSpendSubtitle').innerText = state.deductGoalsFromSafe && totalGoalMonthlyQuota > 0
      ? `Al netto di ${totalGoalMonthlyQuota.toFixed(0)} € obiettivi · ${remainingDays} gg rimasti`
      : `Diviso per ${remainingDays} giorni rimasti`;
  }

  // Update Home Glance Cards for Current vs Past Month
  const portfolioLabelEl = document.getElementById('homePortfolioLabel');
  if (portfolioLabelEl) portfolioLabelEl.innerText = meta.isPastMonth ? `Investimenti (${monthNames[meta.month].slice(0, 3)})` : 'Investimenti';
  if (meta.isPastMonth) {
    document.getElementById('homePortfolioVal').innerText = formatEUR(snapshot.portfolioValue);
    document.getElementById('homePortfolioPL').innerText = `Valore a fine ${monthNames[meta.month]}`;
  }

  const totalTarget = state.goals.reduce((s, g) => s + (g.target || 0), 0);
  const goalPct = totalTarget > 0 ? Math.min(100, (snapshot.goalsTotalSaved / totalTarget) * 100) : 0;
  document.getElementById('homeTopGoalName').innerText = meta.isPastMonth
    ? `Obiettivi (${monthNames[meta.month].slice(0, 3)})`
    : 'Obiettivi Totali';
  document.getElementById('homeTopGoalAmount').innerText = formatEUR(snapshot.goalsTotalSaved);
  document.getElementById('homeTopGoalBar').style.width = `${goalPct}%`;
}

function renderAiCoachAndWrapped() {
  if (!window.AIPlanner) return;
  const meta = getSelectedMonthMeta();
  const monthTxs = getTransactionsForMonth(meta.key);
  const data = window.AIPlanner.computeHealthyBudgetScore(state, monthTxs, meta);
  window._lastInsights = data.insights || [];

  // Home Banner
  const homeRing = document.getElementById('homeScoreRing');
  const homeNum = document.getElementById('homeScoreNum');
  const homeGrade = document.getElementById('homeScoreGrade');
  const homeTeaser = document.getElementById('homeAiTeaser');
  if (homeRing && homeNum) {
    const circ = 97.4;
    homeRing.style.strokeDashoffset = data.hasData ? (circ - (circ * data.score / 100)) : circ;
    homeRing.style.stroke = data.color;
    homeNum.innerText = data.hasData ? data.score : '—';
    homeGrade.innerText = data.grade;
    homeGrade.className = `text-[10px] font-semibold px-2 py-0.5 rounded-full border ${data.badgeClass}`;
    if (data.insights[0]) homeTeaser.innerText = data.insights[0].title;
    else homeTeaser.innerText = `Nessun movimento registrato in ${meta.label}`;
  }

  // Main Gauge
  const mainRing = document.getElementById('aiMainScoreRing');
  if (mainRing) {
    const circ = 263.9;
    mainRing.style.strokeDashoffset = data.hasData ? (circ - (circ * data.score / 100)) : circ;
    mainRing.style.stroke = data.color;
    document.getElementById('aiMainScoreValue').innerText = data.hasData ? data.score : '—';
    const badge = document.getElementById('aiScoreGradeBadge');
    badge.innerText = data.grade;
    badge.className = `px-2.5 py-1 rounded-full text-[11px] font-semibold border ${data.badgeClass}`;
  }

  // Pillars
  const pillarsEl = document.getElementById('aiPillarsList');
  if (pillarsEl) {
    pillarsEl.innerHTML = data.pillars.map(p => {
      const pct = Math.round((p.score / p.max) * 100);
      const barColor = pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-400' : 'bg-rose-500';
      return `
        <div>
          <div class="flex justify-between text-xs mb-1.5">
            <span class="font-medium text-[#DCE1EA]">${p.name}</span>
            <span class="text-[#858E9E] num">${p.detail} <strong class="text-white font-semibold">(${p.score}/${p.max})</strong></span>
          </div>
          <div class="w-full bg-white/[0.07] h-1.5 rounded-full overflow-hidden">
            <div class="h-full ${barColor} rounded-full transition-all duration-500" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // Clickable Actionable Insights (Unified Hairline List with Left Accent Bar)
  const insightsEl = document.getElementById('aiInsightsList');
  if (insightsEl) {
    if (data.insights.length === 0) {
      insightsEl.innerHTML = `<div class="surface-card rounded-[20px] p-5 text-center text-xs text-[#858E9E]">Registra movimenti in ${meta.label} per generare consigli personalizzati.</div>`;
    } else {
      const visibleInsights = state.isPro ? data.insights : data.insights.slice(0, 1);
      const lockHtml = !state.isPro && data.insights.length > 1
        ? `<button type="button" onclick="openPremiumModal()" class="w-full mt-2.5 px-4 py-3.5 rounded-[20px] bg-amber-400/10 border border-amber-400/25 text-center hover:bg-amber-400/15 transition">
             <span class="text-xs font-semibold text-amber-300 block">Sblocca altri ${data.insights.length - 1} consigli personalizzati</span>
             <span class="text-[11px] text-[#9AA2B1]">Disponibili con SpeseSmart Pro</span>
           </button>`
        : '';

      const barColors = {
        positive: 'bg-emerald-400',
        warning: 'bg-amber-400',
        danger: 'bg-rose-400',
        tip: 'bg-sky-400',
        info: 'bg-[#858E9E]'
      };

      insightsEl.innerHTML = `<div class="surface-card rounded-[20px] divide-y divide-white/[0.06] overflow-hidden">` + visibleInsights.map((ins, idx) => `
        <button type="button" onclick="openInsightDetail(${idx})" class="w-full text-left px-4 py-3.5 hover:bg-white/[0.025] flex items-center justify-between gap-3 transition group relative">
          <span class="w-[3px] self-stretch rounded-full ${barColors[ins.type] || barColors.info} flex-shrink-0 my-0.5"></span>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 mb-0.5">
              <span class="text-[10px] font-semibold uppercase tracking-wider text-[#858E9E]">${ins.badge || 'Consiglio'}</span>
              ${ins.impactMonthly > 0 ? `<span class="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-emerald-500/12 text-emerald-400 num">~${ins.impactMonthly} €/mese</span>` : ''}
            </div>
            <h4 class="text-[13px] font-semibold text-white group-hover:text-emerald-300 transition leading-snug">${ins.title}</h4>
            <p class="text-xs text-[#9AA2B1] mt-0.5 leading-relaxed line-clamp-2">${ins.text}</p>
          </div>
          <svg class="w-4 h-4 text-[#737C8C] group-hover:text-white group-hover:translate-x-0.5 transition flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>
        </button>
      `).join('') + `</div>` + lockHtml;
    }
  }

  // Monthly Summary
  const w = data.wrapped;
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setTxt('wrappedTopCat', w.topCategory);
  setTxt('wrappedTopCatAmt', formatEUR(w.topCategoryAmount));
  setTxt('wrappedNetSavings', formatEUR(w.netSavings, true));
  setTxt('wrappedSavingsRate', `${w.savingsRate.toFixed(1)}% delle entrate`);
  setTxt('wrappedAvgDaily', `${formatEUR(w.avgDailySpend)} / gg`);
  setTxt('wrappedPeakDay', formatShortDateIT(w.peakDay));
  setTxt('wrappedPeakAmt', formatEUR(w.peakDayAmount));
}

function renderHomeRecentList() {
  const container = document.getElementById('homeRecentList');
  const heading = document.getElementById('homeRecentHeading');
  if (!container) return;

  const meta = getSelectedMonthMeta();
  if (heading) heading.innerText = `Movimenti · ${meta.label}`;

  const monthTxs = getTransactionsForMonth(meta.key).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const recent = monthTxs.slice(0, 5);

  if (recent.length === 0) {
    container.innerHTML = `<div class="surface-card rounded-[20px] p-6 text-center text-xs text-[#858E9E]">Nessun movimento registrato in ${meta.label}.</div>`;
    return;
  }

  container.innerHTML = `<div class="surface-card rounded-[20px] divide-y divide-white/[0.06] overflow-hidden">` + recent.map(tx => {
    const metaCat = getCategoryMeta(tx.category, tx.type);
    const acc = getAccountById(tx.accountId);
    return `
      <button type="button" onclick="openEditModal(${tx.id})" class="w-full text-left px-4 py-3.5 hover:bg-white/[0.025] active:bg-white/[0.04] flex items-center justify-between gap-3 transition">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-10 h-10 rounded-[13px] bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-[17px] flex-shrink-0">${metaCat.icon}</span>
          <div class="min-w-0">
            <span class="text-[13.5px] font-semibold text-white block truncate leading-tight">${tx.note}</span>
            <span class="text-[11.5px] text-[#858E9E] block truncate mt-0.5">${tx.category} · ${acc.name} · ${formatShortDateIT(tx.date)}</span>
          </div>
        </div>
        <span class="text-[14px] font-semibold num ${tx.type === 'income' ? 'text-emerald-400' : 'text-[#F5F7FA]'} privacy-blur flex-shrink-0">
          ${tx.type === 'income' ? '+' : '-'}${formatEUR(tx.amount)}
        </span>
      </button>
    `;
  }).join('') + `</div>`;
}

window.setChartType = function(type) {
  state.activeChartType = type;
  document.getElementById('chartTabExpense').className = type === 'expense'
    ? 'px-3 py-1 rounded-[10px] font-semibold segmented-btn-active transition'
    : 'px-3 py-1 rounded-[10px] font-medium segmented-btn-idle hover:text-white transition';
  document.getElementById('chartTabIncome').className = type === 'income'
    ? 'px-3 py-1 rounded-[10px] font-semibold segmented-btn-active transition'
    : 'px-3 py-1 rounded-[10px] font-medium segmented-btn-idle hover:text-white transition';
  renderChart();
};

function renderChart() {
  const svg = document.getElementById('donutSvg');
  const legend = document.getElementById('categoryLegend');
  if (!svg || !legend) return;

  const meta = getSelectedMonthMeta();
  const txs = getTransactionsForMonth(meta.key).filter(t => t.type === state.activeChartType);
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
    svg.innerHTML = '<circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="10"/>';
    legend.innerHTML = `<p class="text-xs text-[#858E9E] text-center py-4">Nessun movimento in ${meta.label}</p>`;
    return;
  }

  const circ = 2 * Math.PI * 38;
  const gap = entries.length > 1 ? 2.4 : 0;
  let offset = 0;
  svg.innerHTML = `<circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="10"/>` + entries.map(([cat, val]) => {
    const metaCat = getCategoryMeta(cat, state.activeChartType);
    const pct = val / sum;
    const rawDash = pct * circ;
    const dash = Math.max(1.5, rawDash - gap);
    const el = `<circle cx="50" cy="50" r="38" fill="none" stroke="${metaCat.color}" stroke-width="10" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" />`;
    offset += rawDash;
    return el;
  }).join('');

  legend.innerHTML = entries.map(([cat, val]) => {
    const metaCat = getCategoryMeta(cat, state.activeChartType);
    const pct = ((val / sum) * 100).toFixed(1);
    return `
      <div>
        <div class="flex items-center justify-between text-xs mb-1.5 gap-2">
          <span class="font-medium text-[#E5E9F0] truncate flex items-center gap-1.5"><span>${metaCat.icon}</span><span class="truncate">${cat}</span></span>
          <span class="font-semibold text-white num privacy-blur flex-shrink-0">${formatEUR(val)} <span class="text-[11px] text-[#858E9E] font-normal">${pct}%</span></span>
        </div>
        <div class="w-full bg-white/[0.06] h-1.5 rounded-full overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%; background:${metaCat.color}"></div>
        </div>
      </div>
    `;
  }).join('');
}

window.renderTransactionList = function() {
  const container = document.getElementById('transactionsList');
  if (!container) return;

  const meta = getSelectedMonthMeta();
  const monthTxs = getTransactionsForMonth(meta.key);
  const q = (document.getElementById('txSearchInput')?.value || '').toLowerCase();

  const filtered = monthTxs.filter(t => {
    if (state.txFilterType === 'expense' && t.type !== 'expense') return false;
    if (state.txFilterType === 'income' && t.type !== 'income') return false;
    if (state.txFilterType === 'recurring' && !t.recurring) return false;
    if (state.txSelectedCategories.length > 0 && !state.txSelectedCategories.includes(t.category)) return false;
    if (q) {
      const accName = getAccountById(t.accountId).name.toLowerCase();
      if (!(t.note.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || accName.includes(q))) return false;
    }
    return true;
  }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  if (filtered.length === 0) {
    container.innerHTML = `<div class="surface-card rounded-[20px] p-7 text-center text-xs text-[#858E9E]">Nessun movimento trovato in ${meta.label}</div>`;
    return;
  }

  // Group chronologically by date (Apple Wallet / Revolut ledger style)
  const groups = [];
  const groupMap = {};
  filtered.forEach(tx => {
    const key = tx.date || 'Senza data';
    if (!groupMap[key]) {
      groupMap[key] = { date: key, items: [], net: 0 };
      groups.push(groupMap[key]);
    }
    groupMap[key].items.push(tx);
    groupMap[key].net += tx.type === 'income' ? tx.amount : -tx.amount;
  });

  container.innerHTML = groups.map(grp => `
    <div>
      <div class="flex items-center justify-between px-1 mb-1.5">
        <span class="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#858E9E]">${formatShortDateIT(grp.date)}</span>
        <span class="text-[11px] font-medium num privacy-blur ${grp.net >= 0 ? 'text-emerald-400' : 'text-[#858E9E]'}">${formatEUR(grp.net, true)}</span>
      </div>
      <div class="surface-card rounded-[20px] divide-y divide-white/[0.06] overflow-hidden">
        ${grp.items.map(tx => {
          const metaCat = getCategoryMeta(tx.category, tx.type);
          const acc = getAccountById(tx.accountId);
          return `
            <button type="button" onclick="openEditModal(${tx.id})" class="w-full text-left px-4 py-3.5 hover:bg-white/[0.025] active:bg-white/[0.04] flex items-center justify-between gap-3 transition">
              <div class="flex items-center gap-3 min-w-0 flex-1">
                <span class="w-10 h-10 rounded-[13px] bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-[17px] flex-shrink-0">${metaCat.icon}</span>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-[13.5px] font-semibold text-white truncate leading-tight">${tx.note}</span>
                    ${tx.recurring ? '<span class="text-[10px] text-[#9AA2B1] bg-white/[0.07] px-1.5 py-0.2 rounded-md flex-shrink-0">Fissa</span>' : ''}
                  </div>
                  <span class="text-[11.5px] text-[#858E9E] block truncate mt-0.5">${tx.category} · ${acc.name}</span>
                </div>
              </div>
              <div class="flex items-center gap-2 flex-shrink-0">
                <span class="text-[14px] font-semibold num ${tx.type === 'income' ? 'text-emerald-400' : 'text-[#F5F7FA]'} privacy-blur">
                  ${tx.type === 'income' ? '+' : '-'}${formatEUR(tx.amount)}
                </span>
                <svg class="w-3.5 h-3.5 text-[#5E6778]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `).join('');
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

  const accountsTotal = state.accounts.reduce((s, a) => s + getAccountLiveBalance(a), 0);
  const goalsSaved = state.goals.reduce((s, g) => s + (g.current || 0), 0);
  const netWorth = Math.max(0, accountsTotal) + goalsSaved + totalValue;

  document.getElementById('portfolioTotalValue').innerHTML = formatEURStyled(totalValue);
  const plBadge = document.getElementById('portfolioPLBadge');
  if (plBadge) {
    plBadge.innerText = `${formatEUR(gain, true)} (${gainPct >= 0 ? '+' : ''}${gainPct.toFixed(1)}%)`;
    plBadge.className = `text-xs font-semibold px-2.5 py-0.5 rounded-full border num privacy-blur ${
      gain >= 0
        ? 'bg-emerald-500/12 text-emerald-400 border-emerald-500/20'
        : 'bg-rose-500/12 text-rose-400 border-rose-500/25'
    }`;
  }

  document.getElementById('portfolioInvestedCapital').innerText = formatEUR(totalCost);
  const gainEl = document.getElementById('portfolioTotalGain');
  if (gainEl) {
    gainEl.innerText = formatEUR(gain, true);
    gainEl.className = `text-[14px] font-semibold num privacy-blur mt-0.5 block ${gain >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
  }
  document.getElementById('totalNetWorthAmount').innerText = formatEUR(netWorth);
  document.getElementById('investmentTotalCount').innerText = `${state.investments.length} titoli`;

  // Update Home glance card only when on current month (past month shows snapshot)
  if (getSelectedMonthMeta().isCurrentMonth) {
    document.getElementById('homePortfolioVal').innerText = formatEUR(totalValue);
    document.getElementById('homePortfolioPL').innerText = `${gainPct >= 0 ? '+' : ''}${gainPct.toFixed(1)}% (${formatEUR(gain, true)})`;
  }

  const pacInit = document.getElementById('pacInitialInput');
  if (pacInit && !pacInit.dataset.touched) {
    pacInit.value = Math.min(100000, Math.round(totalValue / 500) * 500);
  }

  const svg = document.getElementById('investmentDonutSvg');
  const legend = document.getElementById('investmentLegend');
  const colors = { 'ETF & Azioni': '#38bdf8', 'Obbligazioni & BTP': '#10b981', 'Conti Deposito': '#f59e0b', 'Criptovalute': '#f97316', 'Oro & Materie Prime': '#eab308' };
  const entries = Object.entries(byType).sort((a, b) => b[1] - a[1]);
  const circ = 2 * Math.PI * 38;
  const gap = entries.length > 1 ? 2.4 : 0;
  let offset = 0;

  if (entries.length === 0) {
    svg.innerHTML = '<circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="10"/>';
  } else {
    svg.innerHTML = `<circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="10"/>` + entries.map(([type, val]) => {
      const rawDash = (val / Math.max(1, totalValue)) * circ;
      const dash = Math.max(1.5, rawDash - gap);
      const el = `<circle cx="50" cy="50" r="38" fill="none" stroke="${colors[type] || '#38bdf8'}" stroke-width="10" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" />`;
      offset += rawDash;
      return el;
    }).join('');
  }

  legend.innerHTML = entries.map(([type, val]) => {
    const pct = ((val / Math.max(1, totalValue)) * 100).toFixed(1);
    return `
      <div class="flex items-center justify-between text-xs gap-2">
        <span class="flex items-center gap-2 text-[#DCE1EA] truncate"><span class="w-2 h-2 rounded-full flex-shrink-0" style="background:${colors[type] || '#38bdf8'}"></span><span class="truncate">${type}</span></span>
        <span class="font-semibold text-white num privacy-blur flex-shrink-0">${pct}%</span>
      </div>
    `;
  }).join('');

  const listEl = document.getElementById('investmentsList');
  if (state.investments.length === 0) {
    listEl.innerHTML = '<div class="surface-card rounded-[20px] p-6 text-center text-xs text-[#858E9E]">Nessuno strumento in portafoglio.</div>';
    return;
  }

  listEl.innerHTML = `<div class="surface-card rounded-[20px] divide-y divide-white/[0.06] overflow-hidden">` + state.investments.map(a => {
    const val = a.quantity * a.currentPrice;
    const pl = val - (a.quantity * a.buyPrice);
    const plPct = (pl / Math.max(0.01, a.quantity * a.buyPrice)) * 100;
    const shortTicker = (a.ticker || 'AST').split(':').pop().slice(0, 5).replace(/[^A-Z0-9]+$/i, '') || 'AST';
    const accent = colors[a.type] || '#38bdf8';
    return `
      <button type="button" onclick="openEditAssetModal(${a.id})" class="w-full text-left px-4 py-3.5 hover:bg-white/[0.025] active:bg-white/[0.04] flex items-center justify-between gap-3 transition">
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <div class="w-10 h-10 rounded-[13px] bg-white/[0.04] border border-white/[0.08] flex items-center justify-center flex-shrink-0">
            <span class="text-[10px] font-bold tracking-tight" style="color:${accent}">${shortTicker}</span>
          </div>
          <div class="min-w-0">
            <span class="text-[13.5px] font-semibold text-white block truncate leading-tight">${a.name}</span>
            <span class="text-[11px] text-[#858E9E] num block truncate mt-0.5">${a.quantity} quote · PMC ${formatEUR(a.buyPrice)}</span>
          </div>
        </div>
        <div class="text-right flex-shrink-0">
          <span class="text-[14px] font-semibold text-white block num privacy-blur leading-tight">${formatEUR(val)}</span>
          <span class="inline-block text-[11px] font-semibold num mt-0.5 ${pl >= 0 ? 'text-emerald-400' : 'text-rose-400'} privacy-blur">${plPct >= 0 ? '+' : ''}${plPct.toFixed(1)}%</span>
        </div>
      </button>
    `;
  }).join('') + `</div>`;
}

function renderGoals() {
  const totalSaved = state.goals.reduce((s, g) => s + (g.current || 0), 0);
  const totalTarget = state.goals.reduce((s, g) => s + (g.target || 0), 0);
  const totalMonthly = state.goals.reduce((s, g) => s + (g.monthly || 0), 0);

  document.getElementById('goalsTotalSaved').innerHTML = formatEURStyled(totalSaved);
  document.getElementById('goalsTotalTarget').innerText = `su ${formatEUR(totalTarget)}`;
  document.getElementById('goalsMonthlyQuotaBadge').innerText = `Quota: ${totalMonthly.toFixed(0)} €/mese`;

  const listEl = document.getElementById('goalsList');
  if (!listEl) return;

  if (state.goals.length === 0) {
    listEl.innerHTML = '<div class="surface-card rounded-[20px] p-6 text-center text-xs text-[#858E9E]">Nessun obiettivo attivo. Creane uno per proteggere i tuoi risparmi.</div>';
    return;
  }

  listEl.innerHTML = state.goals.map(g => {
    const pct = Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
    const remaining = Math.max(0, g.target - g.current);
    const monthsLeft = g.monthly > 0 ? Math.ceil(remaining / g.monthly) : null;
    const acc = getAccountById(g.accountId || state.accountRouting.savings);
    return `
      <div class="surface-card rounded-[20px] p-4 space-y-3">
        <div class="flex items-start justify-between gap-2.5">
          <div onclick="openEditGoalModal(${g.id})" class="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
            <span class="w-10 h-10 rounded-[13px] bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-[18px] flex-shrink-0">${g.icon || '🎯'}</span>
            <div class="min-w-0">
              <h4 class="text-[14px] font-semibold text-white truncate leading-tight">${g.name}</h4>
              <span class="text-[11px] text-[#858E9E] block truncate mt-0.5">${g.monthly} €/mese · ${acc.name}${monthsLeft !== null ? ` · ~${monthsLeft} mesi` : ''}</span>
            </div>
          </div>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <button onclick="depositToGoal(${g.id})" class="h-8 px-3 rounded-full bg-emerald-500/12 hover:bg-emerald-500/22 text-emerald-400 border border-emerald-500/25 text-[11px] font-semibold transition active:scale-95">
              + ${g.monthly > 0 ? g.monthly + '€' : '50€'}
            </button>
            <button onclick="deleteGoal(${g.id})" aria-label="Elimina obiettivo" class="w-8 h-8 rounded-full text-[#737C8C] hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
            </button>
          </div>
        </div>
        <div>
          <div class="flex justify-between text-xs mb-1.5">
            <span class="font-semibold text-white num privacy-blur">${formatEUR(g.current)} <span class="text-[#858E9E] font-normal">/ ${formatEUR(g.target)}</span></span>
            <span class="font-semibold text-amber-400 num">${pct}%</span>
          </div>
          <div class="w-full bg-white/[0.07] h-1.5 rounded-full overflow-hidden">
            <div class="h-full bg-amber-400 rounded-full transition-all duration-500" style="width:${pct}%"></div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderRecurringList() {
  const meta = getSelectedMonthMeta();
  const monthTxs = getTransactionsForMonth(meta.key);
  const recurringTxs = monthTxs.filter(t => t.recurring);

  // If selected month has no recurring yet, fall back to distinct recurring templates
  const sourceList = recurringTxs.length > 0 ? recurringTxs : state.transactions.filter(t => t.recurring).slice(0, 10);

  const fixedExp = sourceList.filter(t => t.type === 'expense');
  const fixedInc = sourceList.filter(t => t.type === 'income');
  const sumExp = fixedExp.reduce((s, t) => s + t.amount, 0);
  const sumInc = fixedInc.reduce((s, t) => s + t.amount, 0);

  document.getElementById('recurringTotalAmount').innerHTML = formatEURStyled(sumExp);
  document.getElementById('recurringAnnualBadge').innerText = `${(sumExp * 12).toLocaleString('it-IT', { maximumFractionDigits: 0 })} €/anno`;
  document.getElementById('recurringFixedIncome').innerText = `+${formatEUR(sumInc)}`;
  document.getElementById('recurringFreeMargin').innerText = formatEUR(sumInc - sumExp, true);

  const el = document.getElementById('recurringRulesList');
  if (!el) return;
  if (sourceList.length === 0) {
    el.innerHTML = '<div class="surface-card rounded-[20px] p-6 text-center text-xs text-[#858E9E]">Nessuna spesa fissa o abbonamento registrato.</div>';
    return;
  }

  el.innerHTML = `<div class="surface-card rounded-[20px] divide-y divide-white/[0.06] overflow-hidden">` + sourceList.map(tx => {
    const metaCat = getCategoryMeta(tx.category, tx.type);
    const acc = getAccountById(tx.accountId);
    return `
      <button type="button" onclick="openEditModal(${tx.id})" class="w-full text-left px-4 py-3.5 hover:bg-white/[0.025] active:bg-white/[0.04] flex items-center justify-between gap-3 transition">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-10 h-10 rounded-[13px] bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-[17px] flex-shrink-0">${metaCat.icon}</span>
          <div class="min-w-0">
            <span class="text-[13.5px] font-semibold text-white block truncate leading-tight">${tx.note}</span>
            <span class="text-[11.5px] text-[#858E9E] block truncate mt-0.5">${tx.category} · ${acc.name}</span>
          </div>
        </div>
        <div class="text-right flex-shrink-0">
          <span class="text-[14px] font-semibold num block leading-tight ${tx.type === 'income' ? 'text-emerald-400' : 'text-[#F5F7FA]'} privacy-blur">
            ${tx.type === 'income' ? '+' : '-'}${formatEUR(tx.amount)}
          </span>
          <span class="text-[11px] text-[#858E9E] num privacy-blur block mt-0.5">${(tx.amount * 12).toLocaleString('it-IT', { maximumFractionDigits: 0 })} €/anno</span>
        </div>
      </button>
    `;
  }).join('') + `</div>`;
}

// ==========================================================
// ACCOUNT (APPLE / GOOGLE SIGN-IN), RENDER, STOREKIT & BACKUP
// ==========================================================
function updateAccountUI() {
  const session = window.NativeBridge?.getSession ? window.NativeBridge.getSession() : null;
  const headerLabel = document.getElementById('headerAccountLabel');
  const loggedOut = document.getElementById('accountLoggedOutView');
  const loggedIn = document.getElementById('accountLoggedInView');

  if (session?.user) {
    if (headerLabel) headerLabel.innerText = session.user.name?.split(' ')[0] || 'Account';
    loggedOut?.classList.add('hidden');
    loggedIn?.classList.remove('hidden');
    const nameEl = document.getElementById('accountUserName');
    const emailEl = document.getElementById('accountUserEmail');
    const provEl = document.getElementById('accountProviderBadge');
    if (nameEl) nameEl.innerText = session.user.name || 'Utente SpeseSmart';
    if (emailEl) emailEl.innerText = session.user.email || 'Account verificato';
    if (provEl) provEl.innerText = session.user.provider === 'google' ? 'Google' : 'Apple';
  } else {
    if (headerLabel) headerLabel.innerText = 'Accedi';
    loggedOut?.classList.remove('hidden');
    loggedIn?.classList.add('hidden');
  }
}

window.openAccountModal = function() {
  if (typeof window.applyPlatformUI === 'function') window.applyPlatformUI();
  updateAccountUI();
  openOverlay('accountModal');
};
window.closeAccountModal = function() { closeOverlay('accountModal'); };

window.handleAppleSignIn = async function() {
  if (!window.NativeBridge) return;
  try {
    const res = await window.NativeBridge.signInWithApple();
    if (res?.user?.isPro) { state.isPro = true; persistState(); }
    updateAccountUI();
    updatePlanBadgeUI();
    renderAll();
    closeAccountModal();
    showToast(`Accesso effettuato con Apple (${res.user?.name || 'Benvenuto'})`);
  } catch (err) {
    showToast(err.message || 'Errore Sign in with Apple');
  }
};

window.handleGoogleSignIn = async function() {
  if (!window.NativeBridge) return;
  try {
    const res = await window.NativeBridge.signInWithGoogle();
    if (res?.user?.isPro) { state.isPro = true; persistState(); }
    if (res?.accessToken && window.GoogleDriveService?.setExternalAccessToken) {
      try {
        await window.GoogleDriveService.setExternalAccessToken(res.accessToken);
      } catch (_) {}
    }
    updateAccountUI();
    updateDriveStatusUI();
    updatePlanBadgeUI();
    renderAll();
    closeAccountModal();
    showToast(`Accesso effettuato con Google (${res.user?.name || 'Benvenuto'})`);
  } catch (err) {
    showToast(err.message || 'Errore Google Sign-In');
  }
};

window.handleSignOut = async function() {
  if (!window.NativeBridge) return;
  await window.NativeBridge.signOut();
  updateAccountUI();
  closeAccountModal();
  showToast('Disconnessione effettuata');
};

window.handleDeleteAccount = async function() {
  if (!confirm('Vuoi eliminare definitivamente il tuo account e tutti i dati di sessione dal server? Questa azione non è reversibile.')) return;
  try {
    await window.NativeBridge.deleteAccount();
    updateAccountUI();
    closeAccountModal();
    showToast('Account eliminato definitivamente');
  } catch (err) {
    showToast(err.message || 'Errore durante l\'eliminazione account');
  }
};

window.saveRenderApiUrl = function() {
  const val = document.getElementById('renderApiUrlInput')?.value || '';
  if (window.NativeBridge) {
    window.NativeBridge.setApiBaseUrl(val);
    if (typeof updateGeminiKeyBadge === 'function') updateGeminiKeyBadge();
    showToast(val.trim() ? 'URL Server Render salvato' : 'URL Server Render rimosso');
  }
};

window.purchaseProPlan = async function(planKey) {
  if (!window.NativeBridge) return;
  try {
    const unlocked = await window.NativeBridge.purchasePlan(planKey);
    if (unlocked) {
      state.isPro = true;
      persistState();
      updatePlanBadgeUI();
      renderAll();
      closePremiumModal();
      showToast('SpeseSmart PRO attivato con successo!');
    }
  } catch (err) {
    showToast(err.message || 'Acquisto non completato');
  }
};

window.restoreProPurchases = async function() {
  if (!window.NativeBridge) return;
  try {
    const unlocked = await window.NativeBridge.restorePurchases();
    if (unlocked) {
      state.isPro = true;
      persistState();
      updatePlanBadgeUI();
      renderAll();
      closePremiumModal();
      showToast('Acquisti Pro ripristinati!');
    } else {
      showToast('Nessun abbonamento attivo trovato su questo Apple ID');
    }
  } catch (err) {
    showToast(err.message || 'Impossibile ripristinare gli acquisti');
  }
};

function applyRestoredBackupData(data) {
  if (!data || typeof data !== 'object') throw new Error('File di backup non valido.');
  if (Array.isArray(data.transactions)) state.transactions = data.transactions;
  if (data.categories) state.categories = data.categories;
  if (Array.isArray(data.investments)) state.investments = data.investments;
  if (Array.isArray(data.autoInvestments)) state.autoInvestments = data.autoInvestments;
  if (Array.isArray(data.accounts) && data.accounts.length > 0) state.accounts = data.accounts;
  if (data.accountRouting) state.accountRouting = { ...state.accountRouting, ...data.accountRouting };
  if (data.monthlySnapshots) state.monthlySnapshots = { ...state.monthlySnapshots, ...data.monthlySnapshots };
  if (Array.isArray(data.quickAdds) && data.quickAdds.length > 0) state.quickAdds = data.quickAdds;
  if (Array.isArray(data.goals)) state.goals = data.goals;
  if (typeof data.deductGoalsFromSafe === 'boolean') state.deductGoalsFromSafe = data.deductGoalsFromSafe;
  persistState();
  renderAll();
}

function updateDriveStatusUI() {
  const connected = window.GoogleDriveService?.isConnected ? window.GoogleDriveService.isConnected() : false;
  const badge = document.getElementById('settingsDriveStatusBadge');
  const discBtn = document.getElementById('btnDisconnectDrive');
  const headerLbl = document.getElementById('googleDriveHeaderLabel');
  if (badge) {
    badge.innerText = connected ? 'Connesso' : 'Non collegato';
    badge.className = connected ? 'text-[11px] text-emerald-400 font-semibold' : 'text-[11px] text-[#9AA2B1] font-semibold';
  }
  if (discBtn) discBtn.classList.toggle('hidden', !connected);
  if (headerLbl) headerLbl.innerText = connected ? 'Drive · Sincronizzato' : 'Locale · Privacy 100%';
  if (window.NativeBridge?.isNativeIOS && window.NativeBridge.isNativeIOS()) {
    document.getElementById('webGoogleClientIdRow')?.classList.add('hidden');
  }
}

window.restoreFromGoogleDrive = async function() {
  if (!window.GoogleDriveService) return;
  try {
    const data = await window.GoogleDriveService.restoreFromDrive();
    applyRestoredBackupData(data);
    closeSettingsModal();
    showToast('Backup ripristinato da Google Drive!');
  } catch (err) {
    showToast(err.message || 'Errore ripristino da Google Drive');
  }
};

window.disconnectGoogleDrive = function() {
  if (!window.GoogleDriveService) return;
  window.GoogleDriveService.signOut();
  updateDriveStatusUI();
  showToast('Google Drive scollegato (il tuo login app resta attivo)');
};

window.exportICloudBackup = async function() {
  if (!window.GoogleDriveService || !window.NativeBridge) return;
  try {
    const payload = window.GoogleDriveService.buildBackupPayload(state);
    const done = await window.NativeBridge.exportBackupToICloud(payload);
    if (done) {
      showToast(window.NativeBridge.isNativeAndroid() ? 'Backup esportato pronto per il salvataggio' : 'Backup pronto per iCloud Drive / File');
    }
  } catch (err) {
    showToast('Errore esportazione backup');
  }
};

window.importICloudBackup = function(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      applyRestoredBackupData(parsed);
      closeSettingsModal();
      showToast('Backup ripristinato con successo!');
    } catch (err) {
      showToast('File di backup non valido');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
};

// ==========================================================
// PLATFORM UI (ANDROID CLEANUP), GEMINI API KEY & AUTO-PAY
// ==========================================================
function showInlineFeedback(boxId, message, tone = 'ok') {
  const el = document.getElementById(boxId);
  if (!el) return;
  if (!message) {
    el.classList.add('hidden');
    el.innerText = '';
    return;
  }
  const palette = {
    ok: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
    warn: 'bg-amber-400/10 border-amber-400/30 text-amber-200',
    err: 'bg-rose-500/10 border-rose-500/30 text-rose-300'
  }[tone] || 'bg-white/[0.06] border-white/[0.12] text-[#DCE1EA]';
  el.className = `text-[11px] leading-relaxed p-2.5 rounded-xl border ${palette}`;
  el.innerText = message;
  el.classList.remove('hidden');
}

function updateGeminiKeyBadge() {
  const badge = document.getElementById('geminiKeyStatusBadge');
  const cloudAiEnabled = Boolean(window.NativeBridge?.isCloudAiEnabled && window.NativeBridge.isCloudAiEnabled());
  const renderUrl = window.NativeBridge?.getApiBaseUrl ? window.NativeBridge.getApiBaseUrl() : '';

  if (badge) {
    if (!cloudAiEnabled) {
      badge.innerText = 'Motore Locale (Fase 1)';
      badge.className = 'text-[11px] text-emerald-400 font-semibold';
    } else if (renderUrl) {
      badge.innerText = 'Cloud AI attiva';
      badge.className = 'text-[11px] text-sky-400 font-semibold';
    } else {
      badge.innerText = 'Non configurata';
      badge.className = 'text-[11px] text-[#9AA2B1] font-semibold';
    }
  }

  const dot = document.getElementById('coachAiStatusDot');
  const statusText = document.getElementById('coachAiStatusText');
  const connectBtn = document.getElementById('coachConnectAiBtn');
  if (dot && statusText && connectBtn) {
    if (!cloudAiEnabled) {
      dot.className = 'w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0';
      statusText.innerText = 'Motore Locale · Gratis & Privacy 100%';
      connectBtn.innerText = 'Lista d\'attesa';
      connectBtn.className = 'h-7 px-3 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-[11px] font-semibold flex-shrink-0 transition';
    } else if (renderUrl) {
      dot.className = 'w-2 h-2 rounded-full bg-sky-400 flex-shrink-0';
      statusText.innerText = 'Coach Cloud AI collegato';
      connectBtn.innerText = 'Impostazioni';
      connectBtn.className = 'h-7 px-3 rounded-full bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-[11px] font-semibold flex-shrink-0 transition';
    } else {
      dot.className = 'w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0';
      statusText.innerText = 'Motore Locale · Gratis & Privacy 100%';
      connectBtn.innerText = 'PRO in arrivo';
      connectBtn.className = 'h-7 px-3 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-[11px] font-semibold flex-shrink-0 transition';
    }
  }

  const webHint = document.getElementById('webAiHintBox');
  if (webHint) {
    webHint.classList.add('hidden');
  }
}

window.openAiSettingsFocus = function() {
  openSettingsModal();
  setTimeout(() => {
    const card = document.getElementById('settingsAiStatusCard');
    card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 140);
};

window.applyPlatformUI = function() {
  updateGeminiKeyBadge();

  if (window.NativeBridge?.isNativeAndroid && window.NativeBridge.isNativeAndroid()) {
    document.body.classList.add('platform-android');

    const accBtn = document.getElementById('headerAccountBtn');
    if (accBtn) accBtn.title = 'Account Google';

    const accSettingsBtn = document.getElementById('btnOpenAccountFromSettings');
    if (accSettingsBtn) accSettingsBtn.innerText = 'Account Google';

    const driveDesc = document.getElementById('settingsDriveDesc');
    if (driveDesc) {
      driveDesc.innerHTML = 'Salva <code class="text-emerald-400">SpeseSmart_Backup.json</code> nel tuo Google Drive personale (<code class="text-[#DCE1EA]">drive.file</code>).';
    }

    const cidInput = document.getElementById('googleClientIdInput');
    if (cidInput) cidInput.placeholder = 'Google Web Client ID (OAuth 2.0)';

    const localTitle = document.getElementById('settingsLocalBackupTitle');
    if (localTitle) localTitle.innerText = 'Backup Locale / Dispositivo';
    const localBadge = document.getElementById('settingsLocalBackupBadge');
    if (localBadge) localBadge.innerText = 'JSON';
    const localDesc = document.getElementById('settingsLocalBackupDesc');
    if (localDesc) {
      localDesc.innerText = 'Esporta o ripristina un file di backup JSON completo (movimenti, conti, obiettivi e PAC) sul tuo smartphone Android.';
    }
    const exportBtn = document.getElementById('btnExportLocalBackup');
    if (exportBtn) exportBtn.innerText = 'Esporta Backup';

    const demoTitle = document.getElementById('demoPlanSwitcherTitle');
    if (demoTitle) demoTitle.innerText = 'Modalità Test Piano (Beta APK)';

    const googleNote = document.getElementById('androidGoogleClientNote');
    if (googleNote) {
      const hasClientId = Boolean(window.NativeBridge.getGoogleWebClientId());
      googleNote.classList.toggle('hidden', hasClientId);
    }
  }
};

window.toggleGeminiKeyVisibility = function() {
  const input = document.getElementById('geminiApiKeyInput');
  if (!input) return;
  input.type = input.type === 'password' ? 'text' : 'password';
};

window.saveGeminiApiKey = function() {
  const input = document.getElementById('geminiApiKeyInput');
  if (!input || !window.AIPlanner?.setDirectGeminiApiKey) return;
  const saved = window.AIPlanner.setDirectGeminiApiKey(input.value);
  updateGeminiKeyBadge();
  showInlineFeedback(
    'geminiTestFeedback',
    saved ? 'Chiave salvata nel dispositivo. Premi "Testa" per verificare la connessione live.' : 'Chiave Gemini rimossa.',
    saved ? 'ok' : 'warn'
  );
  showToast(saved ? 'Chiave Gemini API salvata' : 'Chiave Gemini rimossa');
};

window.clearGeminiApiKey = function() {
  const input = document.getElementById('geminiApiKeyInput');
  if (input) input.value = '';
  if (window.AIPlanner?.setDirectGeminiApiKey) window.AIPlanner.setDirectGeminiApiKey('');
  updateGeminiKeyBadge();
  showInlineFeedback('geminiTestFeedback', 'Chiave Gemini rimossa dal dispositivo.', 'warn');
  showToast('Chiave Gemini rimossa');
};

window.testGeminiKeyFromSettings = async function() {
  const input = document.getElementById('geminiApiKeyInput');
  const candidate = (input?.value || '').trim();
  if (!window.AIPlanner?.testDirectGeminiApiKey) return;
  if (!candidate) {
    showInlineFeedback('geminiTestFeedback', 'Incolla prima la tua chiave API di Google AI Studio (AIzaSy...).', 'warn');
    showToast('Incolla prima la tua chiave Gemini API');
    return;
  }
  showInlineFeedback('geminiTestFeedback', 'Verifica connessione Gemini in corso...', 'warn');
  showToast('Verifica connessione Gemini in corso...');
  const res = await window.AIPlanner.testDirectGeminiApiKey(candidate);
  if (res.ok) {
    window.AIPlanner.setDirectGeminiApiKey(candidate);
    updateGeminiKeyBadge();
    const okMsg = `Connessione riuscita! Modello attivo: ${res.model}`;
    showInlineFeedback('geminiTestFeedback', okMsg, 'ok');
    showToast(`Chiave Gemini valida (${res.model})`);
  } else {
    const errMsg = res.error || 'Chiave Gemini non valida';
    showInlineFeedback('geminiTestFeedback', errMsg, 'err');
    showToast(errMsg);
  }
};

window.testRenderServerFromSettings = async function() {
  const input = document.getElementById('renderApiUrlInput');
  const candidate = (input?.value || '').trim();
  if (!window.AIPlanner?.testRenderServerHealth) return;
  showInlineFeedback('renderServerFeedback', 'Verifica server Render (/api/health)...', 'warn');
  const res = await window.AIPlanner.testRenderServerHealth(candidate);
  if (res.ok) {
    if (window.NativeBridge && candidate) {
      window.NativeBridge.setApiBaseUrl(candidate);
      updateGeminiKeyBadge();
    }
    showInlineFeedback('renderServerFeedback', res.message, res.aiConfigured ? 'ok' : 'warn');
    showToast(res.message);
  } else {
    showInlineFeedback('renderServerFeedback', res.message, 'err');
    showToast(res.message);
  }
};

// ==========================================================
// ANDROID AUTO-PAYMENT NOTIFICATION IMPORTER (DRAFTS + DEDUP + LOCAL LOG)
// ==========================================================
const processedAutoPayIds = new Set();
const recentJsAutoPayFingerprints = new Map(); // `${cents}|${type}|${date}` -> timestamp
const JS_CROSS_APP_DEDUP_MS = 120_000;

function escapeAutoPayHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildAutoPayTxPayload(tx) {
  const amount = Math.round(parseFloat(tx.amount) * 100) / 100;
  const txType = tx.type === 'income' ? 'income' : 'expense';
  const source = (tx.source || 'Pagamento').trim();
  const merchant = (tx.merchant || source).trim();
  const autoId = String(tx.id || `${tx.date || todayISO()}_${amount}_${merchant}`);
  const category = txType === 'income'
    ? (state.categories.income[0]?.name || 'Stipendio')
    : (window.AIPlanner ? window.AIPlanner.autoCategorizeText(`${source} ${merchant}`, state.categories) : 'Altro');
  const accountId = (txType === 'income' ? state.accountRouting.salary : state.accountRouting.expenses) || state.accounts[0]?.id;

  return {
    autoPayId: autoId,
    source,
    merchant,
    type: txType,
    amount,
    category,
    note: `${source} • ${merchant}`,
    date: tx.date || todayISO(),
    recurring: false,
    accountId,
    detectedAt: Date.now()
  };
}

function importDetectedPayment(tx) {
  if (!tx || typeof tx !== 'object') return false;
  const amount = parseFloat(tx.amount);
  if (!amount || amount <= 0) return false;

  const payload = buildAutoPayTxPayload(tx);
  const autoId = payload.autoPayId;

  if (
    processedAutoPayIds.has(autoId) ||
    state.transactions.some(t => String(t.autoPayId) === autoId) ||
    (state.pendingAutoPayDrafts || []).some(d => String(d.autoPayId) === autoId)
  ) {
    return false;
  }

  // Secondary JS-side cross-app dedup safeguard (120s window on amount + type + date)
  const fpKey = `${Math.round(payload.amount * 100)}|${payload.type}|${payload.date}`;
  const now = Date.now();
  const prevTs = recentJsAutoPayFingerprints.get(fpKey);
  if (prevTs && (now - prevTs) < JS_CROSS_APP_DEDUP_MS) {
    return false;
  }
  recentJsAutoPayFingerprints.set(fpKey, now);
  processedAutoPayIds.add(autoId);

  if (state.autoPayDraftMode !== false) {
    if (!Array.isArray(state.pendingAutoPayDrafts)) state.pendingAutoPayDrafts = [];
    state.pendingAutoPayDrafts.unshift(payload);
    if (state.pendingAutoPayDrafts.length > 50) {
      state.pendingAutoPayDrafts = state.pendingAutoPayDrafts.slice(0, 50);
    }
    persistState();
    renderAutoPayDraftsBanner();
    showToast(`Bozza rilevata (${payload.source}): ${formatEUR(payload.amount)} · Conferma in Home`);
    return true;
  }

  state.transactions.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    autoPayId: payload.autoPayId,
    type: payload.type,
    amount: payload.amount,
    category: payload.category,
    note: payload.note,
    date: payload.date,
    recurring: false,
    accountId: payload.accountId
  });

  persistState();
  renderAll();
  showToast(`${payload.source}: ${payload.type === 'income' ? '+' : '-'}${formatEUR(payload.amount)} (${payload.merchant})`);
  return true;
}

function renderAutoPayDraftsBanner() {
  const banner = document.getElementById('autoPayDraftsBanner');
  const listEl = document.getElementById('autoPayDraftsList');
  const titleEl = document.getElementById('autoPayDraftsTitle');
  const approveAllBtn = document.getElementById('btnApproveAllDrafts');
  if (!banner || !listEl) return;

  const drafts = Array.isArray(state.pendingAutoPayDrafts) ? state.pendingAutoPayDrafts : [];
  if (drafts.length === 0) {
    banner.classList.add('hidden');
    listEl.innerHTML = '';
    return;
  }

  banner.classList.remove('hidden');
  if (titleEl) {
    titleEl.innerText = drafts.length === 1
      ? '1 pagamento rilevato da confermare'
      : `${drafts.length} pagamenti rilevati da confermare`;
  }
  if (approveAllBtn) {
    approveAllBtn.classList.toggle('hidden', drafts.length < 2);
  }

  listEl.innerHTML = drafts.slice(0, 5).map(d => {
    const safeId = escapeAutoPayHtml(d.autoPayId);
    const safeSource = escapeAutoPayHtml(d.source);
    const safeMerchant = escapeAutoPayHtml(d.merchant);
    const safeCat = escapeAutoPayHtml(d.category);
    const sign = d.type === 'income' ? '+' : '-';
    const amtColor = d.type === 'income' ? 'text-emerald-400' : 'text-white';
    return `
      <div class="p-3 rounded-2xl bg-[#161B24] border border-white/[0.07] space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="text-[12px] font-semibold text-white block truncate">${safeMerchant}</span>
            <span class="text-[11px] text-[#9AA2B1] block truncate">${safeSource} · ${safeCat} · ${escapeAutoPayHtml(d.date)}</span>
          </div>
          <span class="text-[14px] font-bold num flex-shrink-0 ${amtColor}">${sign}${formatEUR(d.amount)}</span>
        </div>
        <div class="grid grid-cols-3 gap-1.5">
          <button type="button" onclick="approveAutoPayDraft('${safeId}')" class="h-8 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#04140C] font-semibold text-[11px] transition">Approva</button>
          <button type="button" onclick="editAutoPayDraft('${safeId}')" class="h-8 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white font-semibold text-[11px] transition">Modifica</button>
          <button type="button" onclick="dismissAutoPayDraft('${safeId}')" class="h-8 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 text-rose-300 font-semibold text-[11px] transition">Ignora</button>
        </div>
      </div>
    `;
  }).join('');
}

window.approveAutoPayDraft = function(autoPayId) {
  const drafts = state.pendingAutoPayDrafts || [];
  const idx = drafts.findIndex(d => String(d.autoPayId) === String(autoPayId));
  if (idx === -1) return;
  const d = drafts[idx];
  state.pendingAutoPayDrafts.splice(idx, 1);
  state.transactions.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    autoPayId: d.autoPayId,
    type: d.type,
    amount: d.amount,
    category: d.category,
    note: d.note,
    date: d.date || todayISO(),
    recurring: false,
    accountId: d.accountId || state.accounts[0]?.id
  });
  persistState();
  renderAll();
  showToast(`Registrato: ${formatEUR(d.amount)} (${d.merchant})`);
};

window.approveAllAutoPayDrafts = function() {
  const drafts = [...(state.pendingAutoPayDrafts || [])];
  if (drafts.length === 0) return;
  drafts.reverse().forEach((d, i) => {
    state.transactions.unshift({
      id: Date.now() + i,
      autoPayId: d.autoPayId,
      type: d.type,
      amount: d.amount,
      category: d.category,
      note: d.note,
      date: d.date || todayISO(),
      recurring: false,
      accountId: d.accountId || state.accounts[0]?.id
    });
  });
  state.pendingAutoPayDrafts = [];
  persistState();
  renderAll();
  showToast(`${drafts.length} pagamenti approvati e registrati`);
};

window.editAutoPayDraft = function(autoPayId) {
  const d = (state.pendingAutoPayDrafts || []).find(item => String(item.autoPayId) === String(autoPayId));
  if (!d) return;
  openAddModal(false);
  editingAutoPayDraftId = String(d.autoPayId);
  document.getElementById('modalTitle').innerText = 'Conferma Pagamento Rilevato';
  document.getElementById('modalSubmitBtn').innerText = 'Approva e Salva';
  document.getElementById('modalAmount').value = d.amount;
  document.getElementById('modalNote').value = d.note;
  document.getElementById('modalDate').value = d.date || todayISO();
  setModalType(d.type || 'expense', d.category, d.accountId);
};

window.dismissAutoPayDraft = function(autoPayId) {
  state.pendingAutoPayDrafts = (state.pendingAutoPayDrafts || []).filter(d => String(d.autoPayId) !== String(autoPayId));
  persistState();
  renderAutoPayDraftsBanner();
  showToast('Bozza ignorata');
};

async function syncAndroidAutoPayments() {
  if (!window.NativeBridge?.consumePendingAutoPayments) return;
  const pending = await window.NativeBridge.consumePendingAutoPayments();
  if (!Array.isArray(pending) || pending.length === 0) return;

  let addedCount = 0;
  pending.forEach(item => {
    if (importDetectedPayment(item)) addedCount++;
  });
  if (addedCount > 1) {
    showToast(state.autoPayDraftMode !== false
      ? `${addedCount} bozze pagamento pronte da confermare`
      : `${addedCount} pagamenti automatici registrati`);
  }
}

window.refreshAndroidAutoPayStatus = async function() {
  if (!window.NativeBridge?.getAutoPayStatus) return;
  const status = await window.NativeBridge.getAutoPayStatus();
  const badge = document.getElementById('androidAutoPayBadge');
  const enabledChk = document.getElementById('androidAutoPayEnabled');
  const draftChk = document.getElementById('androidAutoPayDraftMode');
  const broadChk = document.getElementById('androidAutoPayBroad');

  if (badge) {
    if (status.granted && status.enabled) {
      badge.innerText = 'Attivo';
      badge.className = 'text-[11px] text-emerald-400 font-semibold flex-shrink-0';
    } else if (status.granted) {
      badge.innerText = 'In pausa';
      badge.className = 'text-[11px] text-[#9AA2B1] font-semibold flex-shrink-0';
    } else {
      badge.innerText = 'Permesso richiesto';
      badge.className = 'text-[11px] text-amber-300 font-semibold flex-shrink-0';
    }
  }
  if (enabledChk) enabledChk.checked = status.enabled;
  if (draftChk) draftChk.checked = state.autoPayDraftMode !== false;
  if (broadChk) broadChk.checked = Boolean(status.broadMode);
};

window.openAndroidAutoPaySettings = async function() {
  if (!window.NativeBridge?.openAutoPayPermissionSettings) return;
  try {
    await window.NativeBridge.openAutoPayPermissionSettings();
  } catch (err) {
    showToast(err?.message || 'Impossibile aprire impostazioni notifiche');
  }
};

window.openAndroidAppDetailsSettings = async function() {
  if (!window.NativeBridge?.openAppDetailsSettings) return;
  try {
    await window.NativeBridge.openAppDetailsSettings();
  } catch (err) {
    showToast(err?.message || 'Impossibile aprire Info App');
  }
};

window.saveAndroidAutoPayPrefs = async function() {
  const enabled = Boolean(document.getElementById('androidAutoPayEnabled')?.checked);
  const draftMode = document.getElementById('androidAutoPayDraftMode')?.checked !== false;
  const broadMode = Boolean(document.getElementById('androidAutoPayBroad')?.checked);
  state.autoPayDraftMode = draftMode;
  persistState();
  if (window.NativeBridge?.setAutoPaySettings) {
    await window.NativeBridge.setAutoPaySettings({ enabled, broadMode });
  }
  await window.refreshAndroidAutoPayStatus();
  showToast(enabled
    ? (draftMode ? 'Rilevamento attivo (modalità Bozze)' : 'Rilevamento automatico diretto attivo')
    : 'Rilevamento automatico in pausa');
};

window.simulateAndroidPayTest = async function(source, merchant, amount, type = 'expense') {
  if (!window.NativeBridge?.simulateAndroidAutoPayment) return;
  try {
    await window.NativeBridge.simulateAndroidAutoPayment({ source, merchant, amount, type, checkDedup: false });
    await syncAndroidAutoPayments();
    if (document.getElementById('androidAutoPayLogDetails')?.open) {
      await window.refreshAndroidAutoPayDebugLog();
    }
  } catch (err) {
    showToast(err?.message || 'Errore simulazione');
  }
};

window.simulateCrossAppDedupTest = async function() {
  if (!window.NativeBridge?.simulateAndroidAutoPayment) return;
  try {
    const testAmt = 14.90;
    await window.NativeBridge.simulateAndroidAutoPayment({
      source: 'Google Pay',
      merchant: 'Bar Centrale',
      amount: testAmt,
      type: 'expense',
      checkDedup: true
    });
    const second = await window.NativeBridge.simulateAndroidAutoPayment({
      source: 'Revolut',
      merchant: 'Bar Centrale',
      amount: testAmt,
      type: 'expense',
      checkDedup: true
    });
    await syncAndroidAutoPayments();
    if (document.getElementById('androidAutoPayLogDetails')?.open) {
      await window.refreshAndroidAutoPayDebugLog();
    }
    showToast(second?.deduplicated
      ? 'OK: seconda notifica Revolut bloccata come doppione cross-app!'
      : 'Test eseguito: verifica il Log diagnostico locale.');
  } catch (err) {
    showToast(err?.message || 'Errore test anti-doppione');
  }
};

const AUTOPAY_LOG_REASONS = {
  ok: 'Rilevata',
  simulated: 'Test simulato',
  duplicate_same_app: 'Doppione stessa app',
  duplicate_cross_app: 'Doppione Google Pay + Banca',
  blocklist: 'Bloccata (OTP/promo/rifiutata)',
  missing_keyword: 'Senza parola chiave',
  no_valid_amount: 'Importo non valido'
};

window.refreshAndroidAutoPayDebugLog = async function() {
  const listEl = document.getElementById('androidAutoPayLogList');
  if (!listEl) return;
  if (!window.NativeBridge?.getAutoPayDebugLog) {
    listEl.innerHTML = '<p class="text-[#858E9E] text-[11px]">Log disponibile solo su APK Android.</p>';
    return;
  }
  const entries = await window.NativeBridge.getAutoPayDebugLog();
  if (!Array.isArray(entries) || entries.length === 0) {
    listEl.innerHTML = '<p class="text-[#858E9E] text-[11px]">Nessuna notifica registrata finora.</p>';
    return;
  }
  listEl.innerHTML = entries.map(e => {
    const accepted = e.status === 'accepted';
    const badgeClass = accepted
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : 'bg-white/[0.06] text-[#9AA2B1] border-white/[0.1]';
    const reasonLabel = AUTOPAY_LOG_REASONS[e.reason] || e.reason || (accepted ? 'OK' : 'Scartata');
    const amtText = e.amount > 0 ? ` · ${formatEUR(e.amount)}` : '';
    return `
      <div class="p-2 rounded-lg bg-[#090B0E] border border-white/[0.06] space-y-1">
        <div class="flex items-center justify-between gap-2">
          <span class="font-semibold text-white truncate">${escapeAutoPayHtml(e.source || e.pkg)}${amtText}</span>
          <span class="px-1.5 py-0.5 rounded text-[9px] font-semibold border flex-shrink-0 ${badgeClass}">${escapeAutoPayHtml(reasonLabel)}</span>
        </div>
        <div class="text-[10px] text-[#858E9E] flex items-center justify-between gap-2">
          <span class="truncate">${escapeAutoPayHtml(e.preview || e.merchant || '')}</span>
          <span class="flex-shrink-0 num">${escapeAutoPayHtml(e.time || '')}</span>
        </div>
      </div>
    `;
  }).join('');
};

window.clearAndroidAutoPayDebugLog = async function() {
  if (window.NativeBridge?.clearAutoPayDebugLog) {
    await window.NativeBridge.clearAutoPayDebugLog();
  }
  await window.refreshAndroidAutoPayDebugLog();
  showToast('Log diagnostico locale svuotato');
};

let androidAutoPayInitialized = false;
function initAndroidAutoPayments() {
  if (androidAutoPayInitialized) return;
  androidAutoPayInitialized = true;

  if (window.NativeBridge?.onAutoPaymentDetected) {
    window.NativeBridge.onAutoPaymentDetected((tx) => {
      importDetectedPayment(tx);
    });
  }

  renderAutoPayDraftsBanner();
  syncAndroidAutoPayments();
  window.refreshAndroidAutoPayStatus();

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      syncAndroidAutoPayments();
      window.refreshAndroidAutoPayStatus();
    }
  });
  window.addEventListener('focus', () => {
    syncAndroidAutoPayments();
    window.refreshAndroidAutoPayStatus();
  });
}

window.addEventListener('googledrive:connected', () => updateDriveStatusUI());
window.addEventListener('googledrive:disconnected', () => updateDriveStatusUI());

document.addEventListener('DOMContentLoaded', () => {
  const pacInit = document.getElementById('pacInitialInput');
  if (pacInit) pacInit.addEventListener('input', () => { pacInit.dataset.touched = '1'; });
  updateAccountUI();
  if (typeof window.applyPlatformUI === 'function') window.applyPlatformUI();
  setTimeout(updateDriveStatusUI, 150);
});
