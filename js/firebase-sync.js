/**
 * Dripza Water - Firebase Auth + Cloud Firestore Sync (Spark Free Plan)
 * Protects all data behind Firebase Authentication & Firestore Security Rules.
 */

(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyBjm_Fa1wLWDhKedgbrmvh9qckalfQWiho",
    authDomain: "bottle-crm-59c58.firebaseapp.com",
    projectId: "bottle-crm-59c58",
    storageBucket: "bottle-crm-59c58.firebasestorage.app",
    messagingSenderId: "198899855640",
    appId: "1:198899855640:web:f03ccc559ac3fda6216e6d"
  };

  const COLLECTION = 'bottle_crm_db';
  const CRM_CUSTOMERS_COL = 'crm_customers';
  const CLIENT_ID = 'client_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now();

  let db = null;
  let auth = null;
  let currentUser = null;
  let mainTimer = null;
  let crmTimer = null;
  let unsubMain = null;
  let unsubCrm = null;
  let isSyncingFromCloud = false;

  function initFirebase() {
    if (typeof firebase === 'undefined') {
      console.warn('[FirebaseSync] Firebase SDK not loaded.');
      return;
    }
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
      }
      auth = firebase.auth();
      db = firebase.firestore();

      auth.onAuthStateChanged((user) => {
        currentUser = user;
        const gate = document.getElementById('firebaseAuthGate');
        if (user) {
          if (gate) gate.classList.add('hidden');
          startListeners();
        } else {
          if (gate) gate.classList.remove('hidden');
          stopListeners();
        }
      });
    } catch (e) {
      console.error('[FirebaseSync] Initialization error:', e);
    }
  }

  function isUserTyping() {
    const el = document.activeElement;
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  }

  function stopListeners() {
    if (unsubMain) { unsubMain(); unsubMain = null; }
    if (unsubCrm) { unsubCrm(); unsubCrm = null; }
  }

  function mirrorCustomersToCollection(customers) {
    if (!db || !currentUser || !Array.isArray(customers) || customers.length === 0) return;
    try {
      const batch = db.batch();
      customers.forEach((c) => {
        if (!c || !c.id) return;
        const clean = JSON.parse(JSON.stringify(c));
        const ref = db.collection(CRM_CUSTOMERS_COL).doc(String(c.id));
        batch.set(ref, clean, { merge: true });
      });
      batch.commit().catch((err) => {
        console.warn('[FirebaseSync] Batch mirror warning:', err);
      });
    } catch (e) {
      console.warn('[FirebaseSync] Mirror error:', e);
    }
  }

  function startListeners() {
    if (!db || !currentUser) return;
    stopListeners();

    // 1. Real-time listener for Main App Data
    unsubMain = db.collection(COLLECTION).doc('main_data').onSnapshot((doc) => {
      if (!doc.exists) {
        const key = typeof STORAGE_KEY !== 'undefined' ? STORAGE_KEY : 'DRIPZA_WATER_DB_V5';
        let localMain = localStorage.getItem(key);
        if (!localMain && typeof DB !== 'undefined') {
          localMain = JSON.stringify(DB.get());
        }
        if (localMain) {
          pushDoc('main_data', localMain);
        }
        return;
      }

      const payload = doc.data();
      if (!payload || !payload.json || payload.clientId === CLIENT_ID) return;

      const key = typeof STORAGE_KEY !== 'undefined' ? STORAGE_KEY : 'DRIPZA_WATER_DB_V5';
      if (localStorage.getItem(key) === payload.json) return;

      try {
        isSyncingFromCloud = true;
        localStorage.setItem(key, payload.json);
        const parsed = JSON.parse(payload.json);
        window.dispatchEvent(new CustomEvent('dripza:datachanged', { detail: parsed }));
      } catch (e) {
        console.error('[FirebaseSync] Error applying main_data:', e);
      } finally {
        isSyncingFromCloud = false;
      }
    }, (err) => {
      console.warn('[FirebaseSync] main_data listener error:', err);
    });

    // 2. Real-time listener for CRM Data
    unsubCrm = db.collection(COLLECTION).doc('crm_data').onSnapshot((doc) => {
      const crmKey = (window.CrmModule && window.CrmModule.KEY) || 'bottlecrm_v3';

      if (!doc.exists) {
        let customers = null;
        const localCrm = localStorage.getItem(crmKey);
        if (localCrm) {
          try { customers = JSON.parse(localCrm); } catch {}
        }
        if ((!customers || !customers.length) && window.CrmModule && Array.isArray(window.CrmModule.customers)) {
          customers = window.CrmModule.customers;
        }
        if (customers && customers.length) {
          pushDoc('crm_data', JSON.stringify(customers));
          mirrorCustomersToCollection(customers);
        }
        return;
      }

      const payload = doc.data();
      if (!payload || !payload.json) return;

      try {
        const cloudCustomers = JSON.parse(payload.json);
        if (Array.isArray(cloudCustomers) && cloudCustomers.length) {
          if (payload.clientId === CLIENT_ID) return;
          if (localStorage.getItem(crmKey) === payload.json) return;

          isSyncingFromCloud = true;
          localStorage.setItem(crmKey, payload.json);
          if (window.CrmModule) {
            window.CrmModule.customers = cloudCustomers;
            if (!isUserTyping()) {
              window.CrmModule.refreshActiveTab();
            }
          }
        }
      } catch (e) {
        console.error('[FirebaseSync] Error applying crm_data:', e);
      } finally {
        isSyncingFromCloud = false;
      }
    }, (err) => {
      console.warn('[FirebaseSync] crm_data listener error:', err);
    });
  }

  function pushDoc(docId, jsonStr) {
    if (!db || !currentUser || isSyncingFromCloud) return;
    db.collection(COLLECTION).doc(docId).set({
      json: jsonStr,
      clientId: CLIENT_ID,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).catch((err) => {
      console.error(`[FirebaseSync] Failed to save ${docId}:`, err);
    });
  }

  window.FirebaseSync = {
    async handleLoginSubmit() {
      const emailEl = document.getElementById('fbAuthEmail');
      const passEl = document.getElementById('fbAuthPass');
      const errEl = document.getElementById('fbAuthError');
      const btn = document.getElementById('fbAuthBtn');
      if (!auth || !emailEl || !passEl) return;

      if (errEl) { errEl.classList.add('hidden'); errEl.textContent = ''; }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Logging in...'; }

      try {
        await auth.signInWithEmailAndPassword(emailEl.value.trim(), passEl.value);
        passEl.value = '';
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message || 'Invalid email or password.';
          errEl.classList.remove('hidden');
        }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🔓 Login & Unlock CRM'; }
      }
    },

    logout() {
      if (auth) auth.signOut();
    },

    saveMain(data) {
      if (!db || !currentUser || isSyncingFromCloud) return;
      clearTimeout(mainTimer);
      mainTimer = setTimeout(() => {
        pushDoc('main_data', JSON.stringify(data));
      }, 400);
    },

    saveCrm(customers) {
      if (!db || !currentUser || isSyncingFromCloud) return;
      clearTimeout(crmTimer);
      crmTimer = setTimeout(() => {
        pushDoc('crm_data', JSON.stringify(customers));
        mirrorCustomersToCollection(customers);
      }, 400);
    },

    syncAllNow() {
      if (!db || !currentUser) return;
      if (typeof DB !== 'undefined') {
        pushDoc('main_data', JSON.stringify(DB.get()));
      }
      if (window.CrmModule && Array.isArray(window.CrmModule.customers)) {
        pushDoc('crm_data', JSON.stringify(window.CrmModule.customers));
        mirrorCustomersToCollection(window.CrmModule.customers);
      }
    }
  };

  window.addEventListener('load', initFirebase);
})();
