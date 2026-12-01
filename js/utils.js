/**
 * Dripza Water - Utility Functions & State Management
 */

const STORAGE_KEY = 'DRIPZA_WATER_DB_V5';

const DB = {
  // Initialize state from localStorage or default
  get() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn("Could not load from localStorage:", e);
    }
    // Fallback and save default
    this.save(window.DRIPZA_DATA);
    return window.DRIPZA_DATA;
  },

  // Save current state
  save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (window.LocalFileSync) {
        window.LocalFileSync.notifyDataChanged();
      }
      if (window.FirebaseSync) {
        window.FirebaseSync.saveMain(data);
      }
      window.dispatchEvent(new CustomEvent('dripza:datachanged', { detail: data }));
    } catch (e) {
      console.error("Failed to save to localStorage:", e);
    }
  },

  // Reset database to default
  reset() {
    this.save(window.DRIPZA_DATA);
    Toast.show("Database reset to factory defaults", "info");
    setTimeout(() => window.location.reload(), 600);
  },

  // Add Item to a collection
  addItem(collectionName, item) {
    const data = this.get();
    if (!data[collectionName]) data[collectionName] = [];
    data[collectionName].unshift(item);
    this.save(data);
    return item;
  },

  // Update Item in a collection
  updateItem(collectionName, itemId, updatedFields) {
    const data = this.get();
    if (!data[collectionName]) return null;
    const index = data[collectionName].findIndex(x => x.id === itemId);
    if (index !== -1) {
      data[collectionName][index] = { ...data[collectionName][index], ...updatedFields };
      this.save(data);
      return data[collectionName][index];
    }
    return null;
  },

  // Delete Item from a collection
  deleteItem(collectionName, itemId) {
    const data = this.get();
    if (!data[collectionName]) return false;
    data[collectionName] = data[collectionName].filter(x => x.id !== itemId);
    this.save(data);
    return true;
  }
};

// Formatting utilities
const Format = {
  currency(amount) {
    const num = Number(amount) || 0;
    return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },

  number(val) {
    const num = Number(val) || 0;
    return num.toLocaleString('en-IN');
  },

  date(dateStr) {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dateStr;
    }
  }
};

// Toast Notifications
const Toast = {
  container: null,

  init() {
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'toast-container';
      this.container.className = 'fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none';
      document.body.appendChild(this.container);
    }
  },

  show(message, type = 'success', duration = 3500) {
    this.init();

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all duration-300 transform translate-y-4 opacity-0 ${
      type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800' :
      type === 'error' ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800' :
      type === 'warning' ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800' :
      'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/80 dark:text-sky-300 dark:border-sky-800'
    }`;

    const iconSvg = type === 'success' ? '<i data-lucide="check-circle-2" class="w-5 h-5 text-emerald-500"></i>' :
                    type === 'error' ? '<i data-lucide="alert-circle" class="w-5 h-5 text-rose-500"></i>' :
                    type === 'warning' ? '<i data-lucide="alert-triangle" class="w-5 h-5 text-amber-500"></i>' :
                    '<i data-lucide="info" class="w-5 h-5 text-sky-500"></i>';

    toast.innerHTML = `
      <div class="flex-shrink-0">${iconSvg}</div>
      <div class="flex-1">${message}</div>
      <button class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs ml-2" onclick="this.parentElement.remove()">✕</button>
    `;

    this.container.appendChild(toast);
    if (window.lucide) window.lucide.createIcons({ root: toast });

    // Animate in
    setTimeout(() => {
      toast.classList.remove('translate-y-4', 'opacity-0');
      toast.classList.add('translate-y-0', 'opacity-100');
    }, 20);

    // Auto remove
    setTimeout(() => {
      toast.classList.remove('translate-y-0', 'opacity-100');
      toast.classList.add('translate-y-4', 'opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }
};

// Global Search Helper
const Search = {
  query(term) {
    if (!term || term.trim() === '') return [];
    const tokens = term.toLowerCase().trim().split(/[\s,+|-]+/).filter(Boolean);
    if (!tokens.length) return [];
    const matchAllTokens = (str) => {
      const lower = (str || '').toLowerCase();
      return tokens.every(tok => lower.includes(tok));
    };

    const data = DB.get();
    const results = [];

    // Search Ideas
    (data.ideas || []).forEach(item => {
      const blob = [item.title, item.description, (item.tags || []).join(' ')].join(' ');
      if (matchAllTokens(blob)) {
        results.push({
          title: item.title,
          category: `01 - Ideas > ${item.category}`,
          snippet: item.description,
          action: () => window.App.navigate('ideas', item.category)
        });
      }
    });

    // Search Products
    (data.products || []).forEach(item => {
      const blob = [item.name, item.type, item.description].join(' ');
      if (matchAllTokens(blob)) {
        results.push({
          title: item.name,
          category: `02 - Products > ${item.type}`,
          snippet: `MRP: ₹${item.mrp} | Wholesale: ₹${item.wholesalePrice}`,
          action: () => window.App.navigate('products', item.type)
        });
      }
    });

    // Search Customers
    (data.customers || []).forEach(item => {
      const owner = item.contact?.owner || item.contactPerson || '';
      const phone = item.contact?.phone || item.phone || '';
      const address = item.location?.address || item.area || '';
      const bType = item.business?.type || item.category || '';
      const blob = [item.name, owner, address, phone, bType].join(' ');

      if (matchAllTokens(blob)) {
        results.push({
          title: `# ${item.name}`,
          category: `05 - Customers > ${bType}`,
          snippet: `Owner: ${owner} (${phone}) | Address: ${address}`,
          action: () => window.App.navigate('customers', bType)
        });
      }
    });

    // Search Orders
    (data.orders || []).forEach(item => {
      const custName = item.customer || item.customerName || '';
      const prod = item.order?.product || item.product || '';
      const total = item.price?.total !== undefined ? item.price.total : item.totalAmount;
      const orderDate = item.orderDate || '';
      const blob = [item.id, custName, prod, item.status, orderDate].join(' ');

      if (matchAllTokens(blob)) {
        results.push({
          title: `# ORDER — ${custName} — ${orderDate}`,
          category: `06 - Orders > ${item.status}`,
          snippet: `${prod} | Total: ${Format.currency(total)} | Status: ${item.status}`,
          action: () => window.App.navigate('orders', item.status)
        });
      }
    });

    // Search Suppliers
    (data.suppliers || []).forEach(item => {
      const blob = [item.name, item.items, item.contactPerson, item.category].join(' ');
      if (matchAllTokens(blob)) {
        results.push({
          title: item.name,
          category: `10 - Suppliers > ${item.category}`,
          snippet: `${item.items} | Contact: ${item.contactPerson}`,
          action: () => window.App.navigate('suppliers', item.category)
        });
      }
    });

    // Search Legal
    (data.legal || []).forEach(item => {
      const blob = [item.name, item.regNo, item.status, item.category].join(' ');
      if (matchAllTokens(blob)) {
        results.push({
          title: item.name,
          category: `09 - Legal > ${item.category}`,
          snippet: `Reg No: ${item.regNo} (${item.status})`,
          action: () => window.App.navigate('legal')
        });
      }
    });

    // Search CRM Records (Customers, Prospects, Birddogs)
    if (window.CrmModule && window.CrmModule.customers) {
      window.CrmModule.customers.forEach(item => {
        const name = item.name || '';
        const company = item.company || '';
        const phone = item.phone || '';
        const status = item.status || 'customer';
        const notes = item.notes || item.personal || item.job || '';
        const blob = [name, company, phone, status, notes].join(' ');

        if (matchAllTokens(blob)) {
          results.push({
            title: `[CRM] ${name}${company ? ` (${company})` : ''}`,
            category: `05 - Sales CRM > ${status.toUpperCase()}`,
            snippet: `Phone: ${phone} | ${status === 'birddog' ? 'Birddog Referrer' : status === 'prospect' ? 'Prospect Pipeline' : 'Active Customer'}`,
            action: () => {
              window.App.navigate('crm', status === 'birddog' ? 'birddogs' : status === 'prospect' ? 'prospects' : 'customers');
              setTimeout(() => {
                if (status === 'customer') window.CrmModule.showClientHistory(phone);
                else window.CrmModule.showDetail(item.id);
              }, 100);
            }
          });
        }
      });
    }

    return results.slice(0, 10); // Max 10 results
  }
};

// CSV / Excel Exporter Helper
const Exporter = {
  toCSV(filename, rows) {
    if (!rows || !rows.length) return;
    const separator = ',';
    const keys = Object.keys(rows[0]);
    const csvContent =
      '\uFEFF' +
      keys.map(k => `"${String(k).replace(/"/g, '""')}"`).join(separator) +
      '\r\n' +
      rows.map(row => {
        return keys.map(k => {
          let cell = row[k] === null || row[k] === undefined ? '' : row[k];
          if (cell instanceof Date) {
            cell = Format.date(cell);
          } else {
            cell = cell.toString().replace(/"/g, '""');
          }
          return `"${cell}"`;
        }).join(separator);
      }).join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      Toast.show(`Exported ${filename}.csv successfully!`, 'success');
    }
  }
};

window.DB = DB;
window.Format = Format;
window.Toast = Toast;
window.Search = Search;
window.Exporter = Exporter;
