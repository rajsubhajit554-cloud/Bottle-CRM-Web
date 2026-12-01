/**
 * Dripza Water - Firebase Authentication (Login Only)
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

  let auth = null;
  let currentUser = null;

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

      auth.onAuthStateChanged((user) => {
        currentUser = user;
        const gate = document.getElementById('firebaseAuthGate');
        if (user) {
          if (gate) gate.classList.add('hidden');
        } else {
          if (gate) gate.classList.remove('hidden');
        }
      });
    } catch (e) {
      console.error('[FirebaseSync] Initialization error:', e);
    }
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

    getCurrentUser() {
      return currentUser;
    },

    async getIdToken() {
      if (!currentUser) return null;
      try {
        return await currentUser.getIdToken();
      } catch (e) {
        console.warn('[FirebaseSync] Token fetch error:', e);
        return null;
      }
    },

    // Cloud database saving disabled (Login only)
    saveMain() {},

    saveCrm() {},

    syncAllNow() {}
  };

  window.addEventListener('load', initFirebase);
})();
