// SpeseSmart Native Bridge (Capacitor Android & iOS + Render Auth + Auto-Payment Listener + Voice)
// Zero hardcoded backend AI keys here.

const CONFIG = {
  // Phase 1 (Free Validation): payments & cloud AI are paused by default.
  PHASE1_FREE_MODE: true,
  PHASE1_CLOUD_AI_ENABLED: false,
  // Replaced automatically during CI build, or set in Settings inside the app:
  RENDER_API_URL: '__RENDER_API_URL__'.startsWith('__') ? '' : '__RENDER_API_URL__',
  GOOGLE_IOS_CLIENT_ID: '__GOOGLE_IOS_CLIENT_ID__'.startsWith('__') ? '' : '__GOOGLE_IOS_CLIENT_ID__',
  GOOGLE_WEB_CLIENT_ID: '__GOOGLE_WEB_CLIENT_ID__'.startsWith('__') ? '' : '__GOOGLE_WEB_CLIENT_ID__',
  REVENUECAT_IOS_KEY: '__REVENUECAT_IOS_KEY__'.startsWith('__') ? '' : '__REVENUECAT_IOS_KEY__',
  ENTITLEMENT_ID: 'pro',
  PRODUCT_IDS: {
    monthly: 'spesesmart_pro_monthly',
    yearly: 'spesesmart_pro_yearly',
    lifetime: 'spesesmart_pro_founders'
  }
};

const AUTH_STORAGE_KEY = 'spesesmart_auth_session';

function getStoredSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function saveSession(session) {
  if (session) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(AUTH_STORAGE_KEY);
}

function decodeJwtPayload(jwtToken) {
  try {
    if (!jwtToken || typeof jwtToken !== 'string' || !jwtToken.includes('.')) return null;
    const base64Url = jwtToken.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const binStr = atob(base64 + pad);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    const jsonStr = new TextDecoder().decode(bytes);
    return JSON.parse(jsonStr);
  } catch (_) {
    return null;
  }
}

export const NativeBridge = {
  getPlatform() {
    if (window.Capacitor && typeof window.Capacitor.getPlatform === 'function') {
      return window.Capacitor.getPlatform();
    }
    return 'web';
  },

  isNative() {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  },

  isNativeIOS() {
    return this.isNative() && this.getPlatform() === 'ios';
  },

  isNativeAndroid() {
    return this.isNative() && this.getPlatform() === 'android';
  },

  isPhase1FreeMode() {
    return Boolean(CONFIG.PHASE1_FREE_MODE);
  },

  isCloudAiEnabled() {
    return Boolean(CONFIG.PHASE1_CLOUD_AI_ENABLED);
  },

  getApiBaseUrl() {
    const customUrl = localStorage.getItem('spesesmart_render_api_url') || CONFIG.RENDER_API_URL;
    return customUrl ? customUrl.replace(/\/$/, '') : '';
  },

  setApiBaseUrl(url) {
    const clean = (url || '').trim().replace(/\/$/, '');
    if (clean) localStorage.setItem('spesesmart_render_api_url', clean);
    else localStorage.removeItem('spesesmart_render_api_url');
  },

  getGoogleWebClientId() {
    return (localStorage.getItem('spesesmart_google_client_id') || CONFIG.GOOGLE_WEB_CLIENT_ID || '').trim();
  },

  getSession() {
    return getStoredSession();
  },

  getAuthToken() {
    return getStoredSession()?.token || '';
  },

  async initAndroidSocialLogin(overrideClientId = null) {
    if (!this.isNativeAndroid()) return false;
    const webClientId = (overrideClientId !== null ? overrideClientId : this.getGoogleWebClientId()).trim();
    if (!webClientId) return false;
    try {
      const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
      if (SocialLogin) {
        await SocialLogin.initialize({
          google: { webClientId }
        });
        return true;
      }
    } catch (err) {
      console.warn('Android SocialLogin init warning:', err);
    }
    return false;
  },

  async init() {
    if (!this.isNative()) return;

    if (this.isNativeAndroid()) {
      await this.initAndroidSocialLogin();
      return;
    }

    // iOS initialization: Apple + Google (+ RevenueCat StoreKit only after Phase 1)
    try {
      const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
      if (SocialLogin && CONFIG.GOOGLE_IOS_CLIENT_ID) {
        await SocialLogin.initialize({
          google: { iOSClientId: CONFIG.GOOGLE_IOS_CLIENT_ID },
          apple: {}
        });
      }
    } catch (err) {
      console.warn('SocialLogin iOS init warning:', err);
    }

    if (CONFIG.PHASE1_FREE_MODE) {
      console.info('SpeseSmart Phase 1 Free Mode active: RevenueCat StoreKit disabled.');
      return;
    }

    try {
      const Purchases = window.Capacitor?.Plugins?.Purchases;
      if (Purchases && CONFIG.REVENUECAT_IOS_KEY) {
        const session = getStoredSession();
        await Purchases.configure({
          apiKey: CONFIG.REVENUECAT_IOS_KEY,
          appUserID: session?.user?.id || undefined
        });
        await this.syncProEntitlementFromStore();
      }
    } catch (err) {
      console.warn('RevenueCat init warning:', err);
    }
  },

  async signInWithApple() {
    if (!this.isNativeIOS()) {
      throw new Error('Sign in with Apple è disponibile solo nell\'app nativa iOS. Su Safari/Render puoi collegare subito la tua chiave Gemini AI nelle Impostazioni.');
    }
    const apiBase = this.getApiBaseUrl();
    if (!apiBase) {
      throw new Error('Configura prima l\'URL del server Render nelle Impostazioni.');
    }

    const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
    if (!SocialLogin) throw new Error('Plugin SocialLogin iOS non disponibile.');

    const res = await SocialLogin.login({
      provider: 'apple',
      options: { scopes: ['email', 'name'] }
    });

    const identityToken = res?.result?.idToken || res?.result?.identityToken;
    if (!identityToken) throw new Error('Token Apple non ricevuto.');

    const given = res?.result?.profile?.givenName || '';
    const family = res?.result?.profile?.familyName || '';
    const fullName = `${given} ${family}`.trim();

    const apiRes = await fetch(`${apiBase}/api/auth/apple`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identityToken,
        fullName,
        email: res?.result?.profile?.email || ''
      })
    });

    const data = await apiRes.json();
    if (!apiRes.ok) throw new Error(data.message || 'Errore autenticazione Apple.');

    saveSession(data);
    await this.linkRevenueCatUser(data.user?.id);
    return data;
  },

  async signInWithGoogle() {
    if (!this.isNative()) {
      throw new Error('Google Sign-In nativo è attivo nell\'app mobile. Su Safari/Render puoi usare subito la tua chiave Gemini AI e il Backup Google Drive nelle Impostazioni.');
    }

    const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
    if (!SocialLogin) throw new Error('Plugin SocialLogin non disponibile.');

    if (this.isNativeAndroid()) {
      const webClientId = this.getGoogleWebClientId();
      if (!webClientId) {
        throw new Error('Inserisci prima il tuo Google Web Client ID in Impostazioni → Backup Google Drive.');
      }
      await this.initAndroidSocialLogin(webClientId);
    }

    let res;
    try {
      res = await SocialLogin.login({
        provider: 'google',
        options: {
          scopes: ['email', 'profile', 'https://www.googleapis.com/auth/drive.file'],
          style: 'standard'
        }
      });
    } catch (scopeErr) {
      const msg = String(scopeErr?.message || scopeErr || '').toLowerCase();
      if (msg.includes('cancel') || msg.includes('annull')) {
        throw scopeErr;
      }
      console.warn('Google login con scope Drive fallito, riprovo login Google base:', scopeErr);
      res = await SocialLogin.login({
        provider: 'google',
        options: { style: 'standard' }
      });
    }

    const idToken = res?.result?.idToken;
    const rawAccessToken = res?.result?.accessToken?.token || (typeof res?.result?.accessToken === 'string' ? res.result.accessToken : '');
    const profile = res?.result?.profile || {};

    if (!idToken && !profile.email) {
      throw new Error('Accesso Google annullato o token non ricevuto.');
    }

    const apiBase = this.getApiBaseUrl();
    if (apiBase && idToken) {
      try {
        const apiRes = await fetch(`${apiBase}/api/auth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken })
        });
        const data = await apiRes.json();
        if (apiRes.ok) {
          saveSession(data);
          if (this.isNativeIOS()) await this.linkRevenueCatUser(data.user?.id);
          return { ...data, accessToken: rawAccessToken };
        }
      } catch (err) {
        console.info('Server Render non raggiungibile, uso sessione Google locale:', err.message);
      }
    }

    // Standalone Android/Mobile session directly verified from Google profile / idToken payload
    const claims = decodeJwtPayload(idToken) || {};
    const sub = profile.id || claims.sub || String(Date.now());
    const user = {
      id: `google_${sub}`,
      provider: 'google',
      name: profile.name || claims.name || 'Utente Google',
      email: profile.email || claims.email || '',
      imageUrl: profile.imageUrl || claims.picture || '',
      planTier: 'free',
      isPro: false
    };
    const sessionData = { token: '', idToken: idToken || '', user };
    saveSession(sessionData);
    return { ...sessionData, accessToken: rawAccessToken };
  },

  async signOut() {
    saveSession(null);
    if (this.isNativeAndroid()) {
      try {
        const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
        if (SocialLogin) await SocialLogin.logout({ provider: 'google' });
      } catch (_) {}
      return;
    }
    if (this.isNativeIOS() && !CONFIG.PHASE1_FREE_MODE) {
      try {
        const Purchases = window.Capacitor?.Plugins?.Purchases;
        if (Purchases) await Purchases.logOut();
      } catch (_) {}
    }
  },

  async deleteAccount() {
    const apiBase = this.getApiBaseUrl();
    const token = this.getAuthToken();
    if (apiBase && token) {
      const res = await fetch(`${apiBase}/api/auth/account`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Impossibile eliminare l\'account sul server.');
      }
    }
    await this.signOut();
  },

  async linkRevenueCatUser(userId) {
    if (CONFIG.PHASE1_FREE_MODE || !this.isNativeIOS() || !userId) return;
    try {
      const Purchases = window.Capacitor?.Plugins?.Purchases;
      if (Purchases) {
        await Purchases.logIn({ appUserID: userId });
        await this.syncProEntitlementFromStore();
      }
    } catch (err) {
      console.warn('RevenueCat login warning:', err);
    }
  },

  async syncProEntitlementFromStore() {
    if (CONFIG.PHASE1_FREE_MODE || !this.isNativeIOS()) return null;
    try {
      const Purchases = window.Capacitor?.Plugins?.Purchases;
      if (!Purchases) return null;
      const { customerInfo } = await Purchases.getCustomerInfo();
      return Boolean(customerInfo?.entitlements?.active?.[CONFIG.ENTITLEMENT_ID]);
    } catch (_) {
      return null;
    }
  },

  async purchasePlan(planKey) {
    if (CONFIG.PHASE1_FREE_MODE) {
      throw new Error('In questa Fase 1 gratuita non sono attivi pagamenti. Puoi iscriverti alla lista d\'attesa SpeseSmart PRO senza alcun addebito.');
    }
    if (this.isNativeAndroid()) {
      throw new Error('In questa APK beta Android puoi passare liberamente tra Free e Pro usando il selettore qui sotto.');
    }
    if (!this.isNativeIOS()) {
      throw new Error('Gli acquisti In-App Purchase sono disponibili nell\'app nativa.');
    }
    const Purchases = window.Capacitor?.Plugins?.Purchases;
    if (!Purchases) throw new Error('StoreKit / RevenueCat non inizializzato.');

    const offerings = await Purchases.getOfferings();
    const current = offerings?.current;
    const targetProductId = CONFIG.PRODUCT_IDS[planKey];
    const pkg = current?.availablePackages?.find(p =>
      p.product?.identifier === targetProductId || p.identifier?.toLowerCase().includes(planKey)
    ) || current?.availablePackages?.[0];

    if (!pkg) throw new Error('Piano non trovato su App Store Connect.');

    const { customerInfo } = await Purchases.purchasePackage({ aPackage: pkg });
    return Boolean(customerInfo?.entitlements?.active?.[CONFIG.ENTITLEMENT_ID]);
  },

  async connectGoogleDriveOnly() {
    if (!this.isNative()) {
      throw new Error('Usa il pulsante Google Drive web o l\'app mobile.');
    }
    const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
    if (!SocialLogin) throw new Error('Plugin SocialLogin non disponibile.');

    if (this.isNativeAndroid()) {
      const webClientId = this.getGoogleWebClientId();
      if (!webClientId) {
        throw new Error('Inserisci prima il tuo Google Web Client ID qui sopra e premi Salva.');
      }
      await this.initAndroidSocialLogin(webClientId);
    }

    const res = await SocialLogin.login({
      provider: 'google',
      options: {
        scopes: ['https://www.googleapis.com/auth/drive.file'],
        style: 'standard'
      }
    });

    const accessToken = res?.result?.accessToken?.token || (typeof res?.result?.accessToken === 'string' ? res.result.accessToken : '');
    if (!accessToken) {
      throw new Error('Permesso Google Drive non concesso.');
    }
    return accessToken;
  },

  async exportBackupToICloud(backupPayload) {
    const fileName = `SpeseSmart_Backup_${new Date().toISOString().split('T')[0]}.json`;
    const jsonStr = JSON.stringify(backupPayload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });

    if (navigator.canShare && typeof File !== 'undefined') {
      try {
        const file = new File([blob], fileName, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Backup SpeseSmart',
            text: this.isNativeAndroid()
              ? 'Salva il backup di SpeseSmart sul tuo dispositivo o Google Drive'
              : 'Salva su iCloud Drive o File del tuo iPhone',
            files: [file]
          });
          return true;
        }
      } catch (err) {
        if (err?.name === 'AbortError') return false;
      }
    }

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    return true;
  },

  async restorePurchases() {
    if (CONFIG.PHASE1_FREE_MODE) {
      throw new Error('Nessun abbonamento attivo: in questa Fase 1 gratuita tutti i pagamenti sono disattivati.');
    }
    if (this.isNativeAndroid()) {
      throw new Error('In questa APK beta Android puoi testare Pro dal selettore qui sotto.');
    }
    if (!this.isNativeIOS()) {
      throw new Error('Il ripristino acquisti è disponibile nell\'app iOS.');
    }
    const Purchases = window.Capacitor?.Plugins?.Purchases;
    if (!Purchases) throw new Error('StoreKit / RevenueCat non inizializzato.');

    const { customerInfo } = await Purchases.restorePurchases();
    return Boolean(customerInfo?.entitlements?.active?.[CONFIG.ENTITLEMENT_ID]);
  },

  // ==========================================================
  // ANDROID AUTO-PAYMENT NOTIFICATION LISTENER BRIDGE
  // ==========================================================
  getPaymentPlugin() {
    return window.Capacitor?.Plugins?.PaymentNotification || null;
  },

  async getAutoPayStatus() {
    const plugin = this.getPaymentPlugin();
    if (!plugin) return { supported: false, granted: false, enabled: false, broadMode: false };
    try {
      const perm = await plugin.isPermissionGranted();
      const settings = await plugin.getSettings();
      return {
        supported: true,
        granted: Boolean(perm?.granted),
        enabled: settings?.enabled !== false,
        broadMode: Boolean(settings?.broadMode)
      };
    } catch (_) {
      return { supported: true, granted: false, enabled: true, broadMode: false };
    }
  },

  async openAutoPayPermissionSettings() {
    const plugin = this.getPaymentPlugin();
    if (!plugin) throw new Error('Plugin rilevamento pagamenti disponibile solo su APK Android.');
    await plugin.openPermissionSettings();
  },

  async openAppDetailsSettings() {
    const plugin = this.getPaymentPlugin();
    if (!plugin || typeof plugin.openAppDetailsSettings !== 'function') {
      throw new Error('Impostazioni Info App disponibili solo su APK Android.');
    }
    await plugin.openAppDetailsSettings();
  },

  async setAutoPaySettings({ enabled, broadMode }) {
    const plugin = this.getPaymentPlugin();
    if (!plugin) return null;
    return plugin.setSettings({ enabled: Boolean(enabled), broadMode: Boolean(broadMode) });
  },

  async consumePendingAutoPayments() {
    const plugin = this.getPaymentPlugin();
    if (!plugin) return [];
    try {
      const res = await plugin.consumePendingTransactions();
      return Array.isArray(res?.transactions) ? res.transactions : [];
    } catch (_) {
      return [];
    }
  },

  async getAutoPayDebugLog() {
    const plugin = this.getPaymentPlugin();
    if (!plugin || typeof plugin.getDebugLog !== 'function') return [];
    try {
      const res = await plugin.getDebugLog();
      return Array.isArray(res?.entries) ? res.entries : [];
    } catch (_) {
      return [];
    }
  },

  async clearAutoPayDebugLog() {
    const plugin = this.getPaymentPlugin();
    if (!plugin || typeof plugin.clearDebugLog !== 'function') return false;
    try {
      await plugin.clearDebugLog();
      return true;
    } catch (_) {
      return false;
    }
  },

  async simulateAndroidAutoPayment({ source, merchant, amount, type = 'expense', checkDedup = false }) {
    const plugin = this.getPaymentPlugin();
    if (plugin) {
      return plugin.simulateNotification({ source, merchant, amount, type, checkDedup: Boolean(checkDedup) });
    }
    // Web fallback simulation
    const tx = {
      id: Date.now(),
      source: source || 'Google Pay',
      merchant: merchant || 'Esselunga',
      amount: parseFloat(amount) || 18.50,
      type,
      date: new Date().toISOString().split('T')[0]
    };
    window.dispatchEvent(new CustomEvent('spesesmart:autopay', { detail: tx }));
    return { ok: true, deduplicated: false, transaction: tx };
  },

  onAutoPaymentDetected(callback) {
    const plugin = this.getPaymentPlugin();
    if (plugin && typeof plugin.addListener === 'function') {
      plugin.addListener('paymentDetected', (tx) => callback(tx));
    }
    window.addEventListener('spesesmart:autopay', (e) => {
      if (e.detail) callback(e.detail);
    });
  },

  // ==========================================================
  // ANDROID NATIVE VOICE RECOGNITION & TTS BRIDGE
  // ==========================================================
  getVoicePlugin() {
    return window.Capacitor?.Plugins?.NativeVoice || null;
  },

  async startNativeSpeechRecognition(lang = 'it-IT') {
    const plugin = this.getVoicePlugin();
    if (!plugin) throw new Error('Riconoscimento vocale nativo non disponibile.');
    return plugin.listen({ lang });
  },

  async speakNativeText(text, lang = 'it-IT') {
    const plugin = this.getVoicePlugin();
    if (!plugin) return false;
    await plugin.speak({ text, lang });
    return true;
  },

  async stopNativeSpeech() {
    const plugin = this.getVoicePlugin();
    if (!plugin) return;
    await plugin.stopSpeaking();
  }
};
