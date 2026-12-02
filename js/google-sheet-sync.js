/**
 * Dripza Water - Google Sheet Sync (via Google Apps Script Web App)
 * - Syncs "customer" and "🦅 Birddogs" tabs to Google Sheets.
 */

(function () {
  const WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbxboB47nwFw8S_QTGcIyuh3AhPfGbSFg-s7_NY3XaXE_8YjkcxGS97wVUw0mB4ck_Yo/exec';
  let initialSyncDone = false;

  function isConfigured() {
    return Boolean(WEBAPP_URL && WEBAPP_URL.startsWith('https://script.google.com/'));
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
    const costPrice = c.costPrice !== undefined ? Number(c.costPrice) : (c.notes && c.notes.includes('1L') ? 6.10 : (c.notes && c.notes.includes('250ml') ? 2.30 : 3.20));
    const sellPrice = Number(c.price) || 5.50;
    const totalSale = deliveredQty * sellPrice;
    const profitPrice = totalSale - (deliveredQty * costPrice);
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
      costPrice: Number(costPrice.toFixed(2)),
      sellPrice: Number(sellPrice.toFixed(2)),
      totalSale: Math.round(totalSale),
      profitPrice: Math.round(profitPrice),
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

  function scheduleInitialSync() {
    if (!isConfigured() || initialSyncDone) return;
    const timer = setInterval(() => {
      if (initialSyncDone) {
        clearInterval(timer);
        return;
      }
      const gate = document.getElementById('firebaseAuthGate');
      const isUnlocked = !gate || gate.classList.contains('hidden');
      if (isUnlocked && window.CrmModule && Array.isArray(window.CrmModule.customers) && window.CrmModule.customers.length > 0) {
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
