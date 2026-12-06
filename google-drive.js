/**
 * Google Drive Personal Backup & Sync Module (Independent from Apple/Google App Login)
 * Uses ONLY non-sensitive scope: https://www.googleapis.com/auth/drive.file
 * Saves & restores complete SpeseSmart state as SpeseSmart_Backup.json in user's private Drive.
 */

const GOOGLE_CONFIG = {
  clientId: localStorage.getItem('spesesmart_google_client_id') || '',
  scopes: 'https://www.googleapis.com/auth/drive.file',
  backupFileName: 'SpeseSmart_Backup.json'
};

let tokenClient = null;
let accessToken = localStorage.getItem('spesesmart_drive_token') || null;
let backupFileId = localStorage.getItem('spesesmart_drive_file_id') || null;

export const GoogleDriveService = {
  getClientId() {
    return GOOGLE_CONFIG.clientId;
  },

  setClientId(newId) {
    GOOGLE_CONFIG.clientId = (newId || '').trim();
    localStorage.setItem('spesesmart_google_client_id', GOOGLE_CONFIG.clientId);
  },

  isConnected() {
    return Boolean(accessToken);
  },

  // Called by NativeBridge on iOS after incremental Google Drive OAuth (compatible with Sign in with Apple!)
  async setExternalAccessToken(token) {
    if (!token) throw new Error('Token Google Drive non valido.');
    accessToken = token;
    localStorage.setItem('spesesmart_drive_token', accessToken);
    await this.findExistingBackupFile();
    window.dispatchEvent(new CustomEvent('googledrive:connected', { detail: { token: accessToken } }));
    return true;
  },

  initGIS() {
    return new Promise((resolve) => {
      if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
        resolve(false);
        return;
      }
      if (!GOOGLE_CONFIG.clientId) {
        resolve(false);
        return;
      }

      tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CONFIG.clientId,
        scope: GOOGLE_CONFIG.scopes,
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            console.error('Errore OAuth Google Drive:', tokenResponse);
            return;
          }
          accessToken = tokenResponse.access_token;
          localStorage.setItem('spesesmart_drive_token', accessToken);
          await this.findExistingBackupFile();
          window.dispatchEvent(new CustomEvent('googledrive:connected', { detail: { token: accessToken } }));
        }
      });
      resolve(true);
    });
  },

  async signIn() {
    // On native iOS/Android, use NativeBridge so Drive links independently (compatible with Apple Sign-In on iOS & Google Sign-In on Android)
    if (window.NativeBridge?.isNative && window.NativeBridge.isNative()) {
      const token = await window.NativeBridge.connectGoogleDriveOnly();
      return this.setExternalAccessToken(token);
    }

    if (!tokenClient) {
      if (!GOOGLE_CONFIG.clientId) {
        throw new Error('Inserisci prima il tuo Google Client ID nelle impostazioni.');
      }
      await this.initGIS();
      if (tokenClient) tokenClient.requestAccessToken({ prompt: 'consent' });
      return;
    }
    tokenClient.requestAccessToken({ prompt: '' });
  },

  signOut() {
    if (accessToken && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(accessToken, () => {});
    }
    accessToken = null;
    backupFileId = null;
    localStorage.removeItem('spesesmart_drive_token');
    localStorage.removeItem('spesesmart_drive_file_id');
    window.dispatchEvent(new CustomEvent('googledrive:disconnected'));
  },

  async findExistingBackupFile() {
    if (!accessToken) return null;
    try {
      const q = encodeURIComponent(`name = '${GOOGLE_CONFIG.backupFileName}' and trashed = false`);
      const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (res.status === 401) {
        this.signOut();
        return null;
      }
      const data = await res.json();
      if (data.files && data.files.length > 0) {
        backupFileId = data.files[0].id;
        localStorage.setItem('spesesmart_drive_file_id', backupFileId);
        return backupFileId;
      }
    } catch (err) {
      console.error('Errore ricerca backup su Drive:', err);
    }
    return null;
  },

  buildBackupPayload(state) {
    return {
      schemaVersion: 3,
      exportedAt: new Date().toISOString(),
      transactions: state.transactions,
      categories: state.categories,
      investments: state.investments,
      autoInvestments: state.autoInvestments,
      accounts: state.accounts,
      accountRouting: state.accountRouting,
      monthlySnapshots: state.monthlySnapshots,
      quickAdds: state.quickAdds,
      goals: state.goals,
      deductGoalsFromSafe: state.deductGoalsFromSafe
    };
  },

  // Uploads / updates SpeseSmart_Backup.json in user's personal Google Drive
  async syncAllData(state) {
    if (!accessToken) return false;

    const payload = JSON.stringify(this.buildBackupPayload(state), null, 2);

    try {
      if (!backupFileId) await this.findExistingBackupFile();

      if (backupFileId) {
        const res = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${backupFileId}?uploadType=media`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: payload
        });
        if (res.status === 401) { this.signOut(); return false; }
        return res.ok;
      }

      // Create new JSON file via multipart upload
      const boundary = 'spesesmart_backup_boundary';
      const metadata = JSON.stringify({ name: GOOGLE_CONFIG.backupFileName, mimeType: 'application/json' });
      const multipartBody = [
        `--${boundary}`,
        'Content-Type: application/json; charset=UTF-8',
        '',
        metadata,
        `--${boundary}`,
        'Content-Type: application/json',
        '',
        payload,
        `--${boundary}--`
      ].join('\r\n');

      const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body: multipartBody
      });

      if (res.status === 401) { this.signOut(); return false; }
      if (!res.ok) return false;
      const created = await res.json();
      backupFileId = created.id;
      localStorage.setItem('spesesmart_drive_file_id', backupFileId);
      return true;
    } catch (err) {
      console.error('Errore sync Google Drive:', err);
      return false;
    }
  },

  // Restores SpeseSmart_Backup.json from user's personal Google Drive
  async restoreFromDrive() {
    if (!accessToken) throw new Error('Collega prima Google Drive.');
    const fileId = backupFileId || await this.findExistingBackupFile();
    if (!fileId) throw new Error('Nessun backup SpeseSmart trovato sul tuo Google Drive.');

    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw new Error('Impossibile leggere il backup da Google Drive.');
    return res.json();
  }
};
