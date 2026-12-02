// SpeseSmart Native Bridge (Capacitor iOS + Render Auth + RevenueCat StoreKit)
// Zero API keys here: GEMINI_API_KEY lives exclusively on the Render backend.

const CONFIG = {
  // Replaced automatically during CI build, or set your Render URL directly:
  RENDER_API_URL: '__RENDER_API_URL__'.startsWith('__') ? '' : '__RENDER_API_URL__',
  GOOGLE_IOS_CLIENT_ID: '__GOOGLE_IOS_CLIENT_ID__'.startsWith('__') ? '' : '__GOOGLE_IOS_CLIENT_ID__',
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

export const NativeBridge = {
  isNativeIOS() {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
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

  getSession() {
    return getStoredSession();
  },

  getAuthToken() {
    return getStoredSession()?.token || '';
  },

  async init() {
    if (!this.isNativeIOS()) return;

    // 1. Initialize @capgo/capacitor-social-login if available
    try {
      const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
      if (SocialLogin && CONFIG.GOOGLE_IOS_CLIENT_ID) {
        await SocialLogin.initialize({
          google: { iOSClientId: CONFIG.GOOGLE_IOS_CLIENT_ID },
          apple: {}
        });
      }
    } catch (err) {
      console.warn('SocialLogin init warning:', err);
    }

    // 2. Initialize RevenueCat Purchases for Apple StoreKit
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
    const apiBase = this.getApiBaseUrl();
    if (!this.isNativeIOS()) {
      throw new Error('Sign in with Apple è attivo nell\'app iOS nativa (su browser web usa l\'app da TestFlight/App Store).');
    }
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
    const apiBase = this.getApiBaseUrl();
    if (!this.isNativeIOS()) {
      throw new Error('Google Sign-In nativo è attivo nell\'app iOS (su browser web puoi continuare in modalità locale).');
    }
    if (!apiBase) {
      throw new Error('Configura prima l\'URL del server Render nelle Impostazioni.');
    }

    const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
    if (!SocialLogin) throw new Error('Plugin SocialLogin iOS non disponibile.');

    const res = await SocialLogin.login({
      provider: 'google',
      options: { scopes: ['email', 'profile'] }
    });

    const idToken = res?.result?.idToken;
    if (!idToken) throw new Error('Token Google non ricevuto.');

    const apiRes = await fetch(`${apiBase}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });

    const data = await apiRes.json();
    if (!apiRes.ok) throw new Error(data.message || 'Errore autenticazione Google.');

    saveSession(data);
    await this.linkRevenueCatUser(data.user?.id);
    return data;
  },

  async signOut() {
    saveSession(null);
    if (this.isNativeIOS()) {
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
    saveSession(null);
  },

  async linkRevenueCatUser(userId) {
    if (!this.isNativeIOS() || !userId) return;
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
    if (!this.isNativeIOS()) return null;
    try {
      const Purchases = window.Capacitor?.Plugins?.Purchases;
      if (!Purchases) return null;
      const { customerInfo } = await Purchases.getCustomerInfo();
      const isPro = Boolean(customerInfo?.entitlements?.active?.[CONFIG.ENTITLEMENT_ID]);
      return isPro;
    } catch (_) {
      return null;
    }
  },

  async purchasePlan(planKey) {
    if (!this.isNativeIOS()) {
      throw new Error('Gli acquisti Apple In-App Purchase sono disponibili sull\'app iOS da App Store / TestFlight.');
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
    if (!this.isNativeIOS()) {
      throw new Error('Usa il pulsante Google Drive web o l\'app iOS.');
    }
    const SocialLogin = window.Capacitor?.Plugins?.SocialLogin;
    if (!SocialLogin) throw new Error('Plugin SocialLogin iOS non disponibile.');

    // Requests ONLY drive.file scope without touching the user's Apple Sign-In session
    const res = await SocialLogin.login({
      provider: 'google',
      options: {
        scopes: ['https://www.googleapis.com/auth/drive.file']
      }
    });

    const accessToken = res?.result?.accessToken?.token || res?.result?.accessToken;
    if (!accessToken || typeof accessToken !== 'string') {
      throw new Error('Permesso Google Drive non concesso.');
    }
    return accessToken;
  },

  async exportBackupToICloud(backupPayload) {
    const fileName = `SpeseSmart_Backup_${new Date().toISOString().split('T')[0]}.json`;
    const jsonStr = JSON.stringify(backupPayload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });

    // On iPhone/iOS Safari & Capacitor WebView, Web Share API opens native sheet -> "Salva su File (iCloud Drive)"
    if (navigator.canShare && typeof File !== 'undefined') {
      try {
        const file = new File([blob], fileName, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Backup SpeseSmart',
            text: 'Salva su iCloud Drive o File del tuo iPhone',
            files: [file]
          });
          return true;
        }
      } catch (err) {
        if (err?.name === 'AbortError') return false;
      }
    }

    // Fallback direct download (also saved to iCloud Downloads on iOS)
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    return true;
  },

  async restorePurchases() {
    if (!this.isNativeIOS()) {
      throw new Error('Il ripristino acquisti è disponibile nell\'app iOS.');
    }
    const Purchases = window.Capacitor?.Plugins?.Purchases;
    if (!Purchases) throw new Error('StoreKit / RevenueCat non inizializzato.');

    const { customerInfo } = await Purchases.restorePurchases();
    return Boolean(customerInfo?.entitlements?.active?.[CONFIG.ENTITLEMENT_ID]);
  }
};
