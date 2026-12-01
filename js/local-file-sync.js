/**
 * Dripza Water - Unified Local File Auto-Sync (File System Access API + IndexedDB)
 * Connect a JSON file once (via Save or Open) and every change across the entire
 * website (DB + BottleCRM) automatically updates that file on disk.
 */

(function () {
  const IDB_NAME = 'DripzaLocalFileDB';
  const IDB_STORE = 'handles';
  const IDB_KEY = 'activeFileHandle';
  const DEBOUNCE_MS = 400;

  let fileHandle = null;
  let needsPermission = false;
  let isDirty = false;
  let isWriting = false;
  let writeQueued = false;
  let debounceTimer = null;
  let fallbackTimer = null;
  let lastSavedAt = null;

  /* ── INDEXEDDB HANDLE PERSISTENCE ── */
  function openIDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB not supported'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function persistHandle(handle) {
    try {
      const db = await openIDB();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY);
      await new Promise((res, rej) => {
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
      });
      db.close();
    } catch (err) {
      console.warn('[LocalFileSync] Could not persist file handle:', err);
    }
  }

  async function loadPersistedHandle() {
    try {
      const db = await openIDB();
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      const handle = await new Promise((res, rej) => {
        req.onsuccess = () => res(req.result || null);
        req.onerror = () => rej(req.error);
      });
      db.close();
      return handle;
    } catch {
      return null;
    }
  }

  async function clearPersistedHandle() {
    try {
      const db = await openIDB();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      db.close();
    } catch {
      // ignore
    }
  }

  /* ── PAYLOAD COLLECTOR & APPLIER ── */
  function collectFullPayload() {
    const mainKey = typeof STORAGE_KEY !== 'undefined' ? STORAGE_KEY : 'DRIPZA_WATER_DB_V5';
    const crmKey = (window.CrmModule && window.CrmModule.KEY) || 'bottlecrm_v3';

    let mainData = null;
    try {
      const rawMain = localStorage.getItem(mainKey);
      mainData = rawMain ? JSON.parse(rawMain) : (typeof DB !== 'undefined' ? DB.get() : window.DRIPZA_DATA);
    } catch {
      mainData = typeof DB !== 'undefined' ? DB.get() : window.DRIPZA_DATA;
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
      app: 'Dripza Water Business Portal',
      version: '2.5',
      exportedAt: new Date().toISOString(),
      mainData: mainData,
      crmCustomers: crmCustomers
    };
  }

  function applyImportedPayload(parsed) {
    const mainKey = typeof STORAGE_KEY !== 'undefined' ? STORAGE_KEY : 'DRIPZA_WATER_DB_V5';
    const crmKey = (window.CrmModule && window.CrmModule.KEY) || 'bottlecrm_v3';

    let hasMain = false;
    let hasCrm = false;

    // 1. Full portal backup format: { mainData, crmCustomers }
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      if (parsed.mainData && typeof parsed.mainData === 'object') {
        localStorage.setItem(mainKey, JSON.stringify(parsed.mainData));
        hasMain = true;
      }
      if (Array.isArray(parsed.crmCustomers)) {
        localStorage.setItem(crmKey, JSON.stringify(parsed.crmCustomers));
        if (window.CrmModule) {
          window.CrmModule.saveStateToHistory();
          window.CrmModule.customers = parsed.crmCustomers;
        }
        hasCrm = true;
      } else if (Array.isArray(parsed.customers)) {
        // Legacy CRM-only format: { customers: [...] }
        localStorage.setItem(crmKey, JSON.stringify(parsed.customers));
        if (window.CrmModule) {
          window.CrmModule.saveStateToHistory();
          window.CrmModule.customers = parsed.customers;
        }
        hasCrm = true;
      }
    } else if (Array.isArray(parsed)) {
      // Raw array CRM-only format: [...]
      localStorage.setItem(crmKey, JSON.stringify(parsed));
      if (window.CrmModule) {
        window.CrmModule.saveStateToHistory();
        window.CrmModule.customers = parsed;
      }
      hasCrm = true;
    }

    if (!hasMain && !hasCrm) {
      return { ok: false };
    }

    if (hasMain) {
      window.dispatchEvent(new CustomEvent('dripza:datachanged', { detail: parsed.mainData }));
      if (window.App && typeof window.App.refreshView === 'function') {
        window.App.refreshView();
      }
    }

    if (hasCrm && window.CrmModule) {
      window.CrmModule.refreshActiveTab();
      if (window.GoogleSheetSync && typeof window.GoogleSheetSync.syncAll === 'function') {
        window.GoogleSheetSync.syncAll(window.CrmModule.customers);
      }
    }

    if (window.FirebaseSync) {
      if (hasMain && typeof window.FirebaseSync.saveMain === 'function') {
        window.FirebaseSync.saveMain();
      }
      if (hasCrm && typeof window.FirebaseSync.saveCrm === 'function') {
        window.FirebaseSync.saveCrm();
      }
    }

    return { ok: true, hasMain, hasCrm };
  }

  /* ── NOTIFICATIONS & UI ── */
  function notify(msg, type = 'info') {
    if (window.Toast && typeof window.Toast.show === 'function') {
      window.Toast.show(msg, type);
    } else if (window.CrmModule && typeof window.CrmModule.showToast === 'function') {
      window.CrmModule.showToast(msg, type);
    }
  }

  function updateUI(justSaved = false) {
    const saveBtn = document.getElementById('crmBtnSave');
    const indicator = document.getElementById('crmSaveIndicator');
    const btnText = document.getElementById('crmSaveBtnText');

    if (!saveBtn) return;

    if (fileHandle) {
      if (indicator) {
        indicator.classList.remove('hidden', 'bg-emerald-500', 'bg-amber-500');
        indicator.classList.add(needsPermission ? 'bg-amber-500' : 'bg-emerald-500');
      }

      if (needsPermission) {
        saveBtn.title = `Click to resume Auto-Save to "${fileHandle.name}"`;
        if (btnText) btnText.innerText = 'Resume';
      } else {
        const timeStr = lastSavedAt
          ? ` (Last saved: ${lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })})`
          : '';
        saveBtn.title = `Auto-Save Active [${fileHandle.name}] — All website changes save automatically${timeStr}`;
        if (btnText) {
          if (justSaved) {
            btnText.innerText = 'Saved ✓';
            setTimeout(() => {
              if (btnText && fileHandle && !needsPermission) {
                btnText.innerText = 'Auto';
              }
            }, 1400);
          } else {
            btnText.innerText = 'Auto';
          }
        }
      }
    } else {
      if (indicator) indicator.classList.add('hidden');
      saveBtn.title = 'Save / Connect JSON File (Auto-saves all website changes once connected)';
      if (btnText) btnText.innerText = 'Save';
    }
  }

  /* ── PERMISSION & DISK WRITE ── */
  async function ensureWritePermission(handle, allowPrompt) {
    if (!handle) return false;
    if (!handle.queryPermission) return true;

    const current = await handle.queryPermission({ mode: 'readwrite' });
    if (current === 'granted') {
      needsPermission = false;
      return true;
    }

    if (allowPrompt && handle.requestPermission) {
      const requested = await handle.requestPermission({ mode: 'readwrite' });
      if (requested === 'granted') {
        needsPermission = false;
        return true;
      }
    }

    needsPermission = true;
    return false;
  }

  async function writeNow(allowPrompt = false) {
    if (!fileHandle) return false;
    if (isWriting) {
      writeQueued = true;
      return false;
    }

    try {
      isWriting = true;
      const permitted = await ensureWritePermission(fileHandle, allowPrompt);
      if (!permitted) {
        updateUI(false);
        return false;
      }

      const payload = collectFullPayload();
      const json = JSON.stringify(payload, null, 2);

      const writable = await fileHandle.createWritable();
      await writable.write(json);
      await writable.close();

      isDirty = false;
      lastSavedAt = new Date();
      updateUI(true);
      return true;
    } catch (err) {
      console.warn('[LocalFileSync] Write failed:', err);
      if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
        needsPermission = true;
        updateUI(false);
      }
      return false;
    } finally {
      isWriting = false;
      if (writeQueued) {
        writeQueued = false;
        if (isDirty) {
          scheduleAutoSave();
        }
      }
    }
  }

  function scheduleAutoSave() {
    isDirty = true;
    if (!fileHandle || needsPermission) return;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      writeNow(false);
    }, DEBOUNCE_MS);
  }

  /* ── PUBLIC API ── */
  const LocalFileSync = {
    async init() {
      // Restore previously connected file handle from IndexedDB
      const savedHandle = await loadPersistedHandle();
      if (savedHandle) {
        fileHandle = savedHandle;
        const permitted = await ensureWritePermission(fileHandle, false);
        updateUI(false);
        if (permitted) {
          notify(`Auto-save reconnected to ${fileHandle.name}`, 'info');
        }
      }

      // Safety fallback check every 5s in case any write was missed
      if (fallbackTimer) clearInterval(fallbackTimer);
      fallbackTimer = setInterval(() => {
        if (fileHandle && isDirty && !needsPermission && !isWriting) {
          writeNow(false);
        }
      }, 5000);

      // Flush pending changes when tab is hidden or closed
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && fileHandle && isDirty && !needsPermission) {
          writeNow(false);
        }
      });

      window.addEventListener('beforeunload', () => {
        if (fileHandle && isDirty && !needsPermission) {
          writeNow(false);
        }
      });
    },

    notifyDataChanged() {
      scheduleAutoSave();
    },

    isConnected() {
      return Boolean(fileHandle);
    },

    getFileName() {
      return fileHandle ? fileHandle.name : null;
    },

    async saveFile(forceNew = false) {
      const dateStr = new Date().toISOString().split('T')[0];

      try {
        if (window.showSaveFilePicker) {
          if (!fileHandle || forceNew) {
            const handle = await window.showSaveFilePicker({
              suggestedName: `Dripza_Full_Backup_${dateStr}.json`,
              types: [{
                description: 'Dripza JSON Backup',
                accept: { 'application/json': ['.json'] }
              }]
            });
            fileHandle = handle;
            needsPermission = false;
            await persistHandle(handle);
          }

          const ok = await writeNow(true);
          if (ok) {
            notify(`✓ Connected & saved to "${fileHandle.name}" — Auto-save active!`, 'success');
          } else {
            notify('Write permission is required to auto-save to this file.', 'error');
          }
          return;
        }

        // Fallback for browsers without File System Access API
        const payload = collectFullPayload();
        const json = JSON.stringify(payload, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Dripza_Full_Backup_${dateStr}.json`;
        a.click();
        URL.revokeObjectURL(url);
        notify('✓ Full website backup downloaded as JSON', 'success');
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          console.error('[LocalFileSync] Save error:', err);
          notify('Error saving file', 'error');
        }
      }
    },

    async openFile() {
      try {
        if (window.showOpenFilePicker) {
          const [handle] = await window.showOpenFilePicker({
            types: [{
              description: 'Dripza JSON Backup',
              accept: { 'application/json': ['.json'] }
            }]
          });

          // Request readwrite permission right away during user gesture
          await ensureWritePermission(handle, true);

          const file = await handle.getFile();
          const contents = await file.text();
          const parsed = JSON.parse(contents);

          const confirmMsg = `Load data from "${handle.name}"?\nAll future changes on the website will auto-save to this file.`;
          if (!confirm(confirmMsg)) return;

          const result = applyImportedPayload(parsed);
          if (!result.ok) {
            notify('Invalid JSON backup file format.', 'error');
            return;
          }

          fileHandle = handle;
          await persistHandle(handle);
          isDirty = false;
          lastSavedAt = new Date();
          updateUI(true);

          // If it was a legacy CRM-only file, upgrade it on disk only on next change or keep synced
          const statusMsg = needsPermission
            ? `✓ Loaded "${handle.name}". Click "Resume" to enable auto-save.`
            : `✓ Loaded "${handle.name}" — Live auto-save active!`;
          notify(statusMsg, 'success');
          return;
        }

        // Fallback for browsers without File System Access API
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (ev) => {
            try {
              const parsed = JSON.parse(ev.target.result);
              if (!confirm(`Load data from "${file.name}"?`)) return;
              const result = applyImportedPayload(parsed);
              if (result.ok) {
                notify(`✓ Loaded "${file.name}"`, 'success');
              } else {
                notify('Invalid JSON backup file format.', 'error');
              }
            } catch {
              notify('Could not parse JSON file.', 'error');
            }
          };
          reader.readAsText(file);
        };
        input.click();
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          console.error('[LocalFileSync] Open error:', err);
          notify('Error opening file', 'error');
        }
      }
    },

    async disconnect() {
      fileHandle = null;
      needsPermission = false;
      isDirty = false;
      await clearPersistedHandle();
      updateUI(false);
      notify('Disconnected local file auto-save.', 'info');
    }
  };

  window.LocalFileSync = LocalFileSync;

  document.addEventListener('DOMContentLoaded', () => {
    LocalFileSync.init();
  });
})();
