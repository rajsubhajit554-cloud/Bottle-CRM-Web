/**
 * Dripza Water - Google Sheet & Google Drive JSON Sync (via Google Apps Script Web App)
 * - Syncs "customer" and "🦅 Birddogs" tabs to Google Sheets.
 * - Saves & loads full website JSON backup (mainData + crmCustomers) to/from Google Drive
 *   using Firebase Auth ID token verification (no Drive URL exposed to the browser).
 */

(function () {
  const WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbxboB47nwFw8S_QTGcIyuh3AhPfGbSFg-s7_NY3XaXE_8YjkcxGS97wVUw0mB4ck_Yo/exec';
  let initialSyncDone = false;
  let driveInitialLoadDone = false;
  let isApplyingDriveBackup = false;
  let driveBackupTimer = null;

  function isConfigured() {
    return Boolean(WEBAPP_URL && WEBAPP_URL.startsWith('https://script.google.com/'));
  }

  function showNotify(msg, type) {
    if (window.CrmModule && typeof window.CrmModule.showToast === 'function') {
      window.CrmModule.showToast(msg, type === 'error' ? 'error' : 'success');
    } else if (typeof Toast !== 'undefined' && typeof Toast.show === 'function') {
      Toast.show(msg, type || 'info');
    }
  }

  function fmtDate(d) {
    if (!d) return '—';
    if (window.CrmModule && typeof window.CrmModule.fmtDate === 'function') {
      return window.CrmModule.fmtDate(d);
    }
    try {
      const dateObj = new Date(d);
      if (isNaN(dateObj.getTime())) return d;
      const day = String(dateObj.getDate()).padStart(2, '0');
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const year = dateObj.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return d;
    }
  }

  function isB2BCustomer(c) {
    return Boolean(c && c.status !== 'prospect' && c.status !== 'birddog');
  }

  function isBirddog(c) {
    return Boolean(c && c.status === 'birddog');
  }

  function formatRow(c) {
    const orderQty = Number(c.qty) || 0;
    const deliveredQty = c.deliveredQty !== undefined ? Number(c.deliveredQty) : orderQty;
    const sellPrice = Number(c.price) || 5.50;
    const totalSale = deliveredQty * sellPrice;
    const advancePayment = (c.payments || []).reduce((s, p) => s + Number(p.amount), 0) + (c.advancePayment || 0);
    const pendingPayment = Math.max(
      0,
      totalSale + (c.manualDues || []).reduce((s, p) => s + Number(p.amount), 0) - advancePayment
    );

    const categoryLabel =
      (window.CrmModule && window.CrmModule.typeLabel && window.CrmModule.typeLabel[c.type]) ||
      c.type ||
      '';

    const lastHistoryEntry = Array.isArray(c.messageHistory) && c.messageHistory.length > 0
      ? c.messageHistory[c.messageHistory.length - 1]
      : null;
    const lastFuRaw = c.lastDoneDate || (lastHistoryEntry && (lastHistoryEntry.date || lastHistoryEntry.timestamp)) || '';

    return {
      id: String(c.id),
      orderDate: fmtDate(c.date || c.createdAt),
      shopName: c.company || c.name || '',
      customerName: c.name || '',
      category: categoryLabel,
      phone: c.phone || '',
      address: c.job || '',
      orderQty: orderQty,
      deliveredDate: fmtDate(c.deliveredDate || c.date || c.createdAt),
      advancePayment: Math.round(advancePayment),
      pendingPayment: Math.round(pendingPayment),
      nextFollowUpDate: fmtDate(c.followup),
      lastFollowUpDate: fmtDate(lastFuRaw)
    };
  }

  function formatBirddogRow(c) {
    const totalRefer = (c.referrals && c.referrals.length)
      ? c.referrals.reduce((s, r) => s + (Number(r.qty) || 0), 0)
      : (Number(c.qty) || 0);
    const payments = (c.payments && c.payments.length)
      ? c.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
      : (Number(c.price) || 0);

    return {
      id: String(c.id),
      name: c.name || '',
      phone: c.phone || '',
      totalRefer: totalRefer,
      payments: Math.round(payments),
      followUpDate: fmtDate(c.lastDoneDate || c.date || c.createdAt),
      nextFollowUp: fmtDate(c.followup)
    };
  }

  async function postToSheet(payload, useKeepalive) {
    if (!isConfigured()) return { ok: false, error: 'WEBAPP_URL not set' };

    const maxAttempts = useKeepalive ? 1 : 3;
    let lastErr = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const opts = {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        };
        if (useKeepalive) opts.keepalive = true;

        const res = await fetch(WEBAPP_URL, opts);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return await res.json();
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 1200 * attempt));
        }
      }
    }

    throw lastErr || new Error('Network error');
  }

  function isUserTyping() {
    const el = document.activeElement;
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  }

  function collectFullBackup() {
    const mainKey = typeof STORAGE_KEY !== 'undefined' ? STORAGE_KEY : 'DRIPZA_WATER_DB_V5';
    const crmKey = (window.CrmModule && window.CrmModule.KEY) || 'bottlecrm_v3';

    let mainData = null;
    try {
      const rawMain = localStorage.getItem(mainKey);
      mainData = rawMain ? JSON.parse(rawMain) : (typeof DB !== 'undefined' ? DB.get() : null);
    } catch {
      mainData = typeof DB !== 'undefined' ? DB.get() : null;
    }

    let crmCustomers = [];
    if (window.CrmModule && Array.isArray(window.CrmModule.customers)) {
      crmCustomers = window.CrmModule.customers;
    } else {
      try {
        const rawCrm = localStorage.getItem(crmKey);
        crmCustomers = rawCrm ? JSON.parse(rawCrm) : [];
      } catch {
        crmCustomers = [];
      }
    }

    return {
      version: 1,
      mainData,
      crmCustomers,
      updatedAt: new Date().toISOString()
    };
  }

  function applyDriveBackup(backup) {
    if (!backup || typeof backup !== 'object') return;
    const mainKey = typeof STORAGE_KEY !== 'undefined' ? STORAGE_KEY : 'DRIPZA_WATER_DB_V5';
    const crmKey = (window.CrmModule && window.CrmModule.KEY) || 'bottlecrm_v3';

    try {
      isApplyingDriveBackup = true;

      if (backup.mainData && typeof backup.mainData === 'object') {
        const mainJson = JSON.stringify(backup.mainData);
        if (localStorage.getItem(mainKey) !== mainJson) {
          localStorage.setItem(mainKey, mainJson);
          window.dispatchEvent(new CustomEvent('dripza:datachanged', { detail: backup.mainData }));
        }
      }

      if (Array.isArray(backup.crmCustomers)) {
        const crmJson = JSON.stringify(backup.crmCustomers);
        if (localStorage.getItem(crmKey) !== crmJson) {
          localStorage.setItem(crmKey, crmJson);
        }
        if (window.CrmModule) {
          window.CrmModule.customers = backup.crmCustomers;
          if (!isUserTyping()) {
            window.CrmModule.refreshActiveTab();
          }
        }
      }
    } catch (err) {
      console.error('[GoogleDriveSync] Error applying backup:', err);
    } finally {
      isApplyingDriveBackup = false;
    }
  }

  function scheduleInitialSync() {
    if (!isConfigured() || initialSyncDone) return;
    const timer = setInterval(() => {
      if (initialSyncDone) {
        clearInterval(timer);
        return;
      }
      const gate = document.getElementById('firebaseAuthGate');
      const isUnlocked = !gate || gate.classList.contains('hidden');
      if (isUnlocked && driveInitialLoadDone && window.CrmModule && Array.isArray(window.CrmModule.customers) && window.CrmModule.customers.length > 0) {
        initialSyncDone = true;
        clearInterval(timer);
        setTimeout(() => {
          if (window.CrmModule && Array.isArray(window.CrmModule.customers)) {
            window.GoogleSheetSync.syncAll(window.CrmModule.customers);
          }
        }, 2500);
      }
    }, 1000);
  }

  window.GoogleSheetSync = {
    isConfigured,

    async onUserLoggedIn() {
      driveInitialLoadDone = false;
      await this.loadFromDrive();
    },

    onUserLoggedOut() {
      driveInitialLoadDone = false;
      clearTimeout(driveBackupTimer);
    },

    async loadFromDrive() {
      if (!isConfigured() || !window.FirebaseSync) return;
      const idToken = await window.FirebaseSync.getIdToken();
      if (!idToken) return;

      try {
        const res = await postToSheet({ action: 'getBackup', idToken }, false);
        if (res && res.ok) {
          driveInitialLoadDone = true;
          if (res.exists && res.backup) {
            applyDriveBackup(res.backup);
            showNotify('☁️ Google Drive থেকে ডেটা লোড হয়েছে', 'success');
          } else {
            await this.saveBackupToDrive(true);
          }
        } else {
          console.warn('[GoogleDriveSync] Load failed:', res && res.error);
          showNotify('⚠️ Drive থেকে ডেটা লোড হয়নি: ' + ((res && res.error) || 'Unknown error'), 'error');
        }
      } catch (err) {
        console.warn('[GoogleDriveSync] Load error:', err);
        showNotify('⚠️ Google Drive কানেকশন সমস্যা (' + (err && err.message ? err.message : 'Retry failed') + ')', 'error');
      }
    },

    scheduleDriveBackup() {
      if (isApplyingDriveBackup || !driveInitialLoadDone) return;
      clearTimeout(driveBackupTimer);
      driveBackupTimer = setTimeout(() => {
        this.saveBackupToDrive(false);
      }, 1200);
    },

    async saveBackupToDrive(showSuccessToast) {
      if (!isConfigured() || isApplyingDriveBackup || !window.FirebaseSync) return;
      const idToken = await window.FirebaseSync.getIdToken();
      if (!idToken) return;

      try {
        const backup = collectFullBackup();
        const res = await postToSheet({ action: 'saveBackup', idToken, backup }, false);
        if (res && res.ok) {
          driveInitialLoadDone = true;
          if (showSuccessToast) {
            showNotify('☁️ Google Drive-এ ডেটা সেভ হয়েছে', 'success');
          }
        } else {
          console.warn('[GoogleDriveSync] Save failed:', res && res.error);
          showNotify('⚠️ Drive সেভ ব্যর্থ হয়েছে: ' + ((res && res.error) || 'Unknown error'), 'error');
        }
      } catch (err) {
        console.warn('[GoogleDriveSync] Save error:', err);
        if (showSuccessToast) {
          showNotify('⚠️ Google Drive-এ সেভ করা যায়নি', 'error');
        }
      }
    },

    async upsertCustomer(c) {
      if (!isConfigured() || !c || !c.id) return;
      try {
        if (isBirddog(c)) {
          await postToSheet({ action: 'upsertBirddog', row: formatBirddogRow(c) }, true);
          return;
        }
        if (!isB2BCustomer(c)) {
          await postToSheet({ action: 'delete', id: String(c.id) }, true);
          return;
        }
        await postToSheet({ action: 'upsert', row: formatRow(c) }, true);
      } catch (err) {
        console.warn('[GoogleSheetSync] Upsert failed:', err);
      }
    },

    async deleteRow(id) {
      if (!isConfigured() || !id) return;
      try {
        await postToSheet({ action: 'delete', id: String(id) }, true);
      } catch (err) {
        console.warn('[GoogleSheetSync] Delete failed:', err);
      }
    },

    async syncAll(customers) {
      if (!isConfigured()) return;
      const all = Array.isArray(customers) ? customers : [];
      const rows = all.filter(isB2BCustomer).map(formatRow);
      const birddogRows = all.filter(isBirddog).map(formatBirddogRow);
      try {
        await postToSheet({ action: 'syncAll', rows, birddogRows }, false);
      } catch (err) {
        console.warn('[GoogleSheetSync] syncAll failed:', err);
      }
    }
  };

  window.addEventListener('load', scheduleInitialSync);
})();
