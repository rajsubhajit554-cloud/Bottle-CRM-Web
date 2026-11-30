/**
 * Module 05 - Customers & CRM / B2B Database Profiles
 * Full spreadsheet Excel-table view with exact headers, real-time calculations,
 * sorting, filtering, cards view & markdown documentation view.
 */

const CustomersModule = {
  viewMode: 'table', // 'table' | 'cards' | 'markdown'
  sortField: 'orderDate',
  sortAsc: false,
  searchQuery: '',
  quickFilter: 'all', // 'all' | 'pending' | 'delivered' | 'due'

  init() {
    // ensure any initialization
  },

  activeSubCategory: 'All',

  render(activeSubCategory = 'All') {
    this.activeSubCategory = activeSubCategory;
    const data = DB.get();
    let customers = data.customers || [];

    const categories = ['All', 'Restaurant', 'Cafe', 'Sweet Shop', 'Event'];

    if (activeSubCategory && activeSubCategory !== 'All' && activeSubCategory !== 'Customer Database') {
      const matchCat = activeSubCategory.toLowerCase().replace(/s$/, ''); // cafes -> cafe, restaurants -> restaurant
      customers = customers.filter(c => {
        const type = (c.business?.type || c.category || '').toLowerCase();
        return type.includes(matchCat) || matchCat.includes(type);
      });
    }

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-300 text-xs font-bold font-mono">05</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">B2B Database Profiles & Outlets CRM</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">Standardized B2B Client Orders, Costs, Profit Ledger & Payment Settlement</p>
          </div>

          <div class="flex items-center gap-2.5 flex-wrap">
            <!-- Switch to BottleCRM App -->
            <button onclick="App.navigate('crm')" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lime-500/10 hover:bg-lime-500/20 text-lime-700 dark:text-lime-400 border border-lime-500/30 text-xs font-bold transition shadow-sm">
              <i data-lucide="zap" class="w-4 h-4 text-lime-500"></i> Open BottleCRM
            </button>

            <!-- View Mode Switcher -->
            <div class="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
              <button onclick="CustomersModule.setViewMode('table')" class="px-3 py-1.5 rounded-lg font-bold transition ${this.viewMode === 'table' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600'}">
                📊 Excel Spreadsheet
              </button>
              <button onclick="CustomersModule.setViewMode('cards')" class="px-3 py-1.5 rounded-lg font-medium transition ${this.viewMode === 'cards' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}">
                Cards View
              </button>
              <button onclick="CustomersModule.setViewMode('markdown')" class="px-3 py-1.5 rounded-lg font-medium transition ${this.viewMode === 'markdown' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}">
                Markdown Doc
              </button>
            </div>

            <button onclick="App.openModal('customerModal')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition shadow-sm">
              <i data-lucide="user-plus" class="w-4 h-4"></i> + Add Client
            </button>
            <button onclick="CustomersModule.exportToExcel()" class="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition" title="Export Excel / CSV">
              <i data-lucide="download" class="w-4 h-4"></i>
            </button>
          </div>
        </div>

        <!-- Sub navigation tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${categories.map(cat => {
            const isMatch = (activeSubCategory === 'All' && cat === 'All') ||
                            (activeSubCategory.toLowerCase().startsWith(cat.toLowerCase().substring(0, 4)));
            return `
              <button onclick="App.navigate('customers', '${cat}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isMatch
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }">
                ${cat}
              </button>
            `;
          }).join('')}
        </div>

        <!-- Content according to View Mode -->
        ${this.viewMode === 'table' ? this.renderTableView(customers) : (this.viewMode === 'cards' ? this.renderCardsView(customers) : this.renderMarkdownView(customers))}
      </div>
    `;
  },

  setViewMode(mode) {
    this.viewMode = mode;
    App.refreshView();
  },

  toggleFullscreen(btn) {
    const wrapper = btn ? btn.closest('.b2b-excel-wrapper') : document.querySelector('.b2b-excel-wrapper');
    if (!wrapper) return;
    const isFull = wrapper.classList.toggle('b2b-excel-fullscreen');
    if (btn) {
      btn.innerHTML = isFull ? '🗗' : '⛶';
      btn.title = isFull ? 'Exit Fullscreen (Esc)' : 'Full Screen View';
    }
    if (isFull) {
      const escHandler = (e) => {
        if (e.key === 'Escape' && wrapper.classList.contains('b2b-excel-fullscreen')) {
          wrapper.classList.remove('b2b-excel-fullscreen');
          if (btn) {
            btn.innerHTML = '⛶';
            btn.title = 'Full Screen View';
          }
          document.removeEventListener('keydown', escHandler);
        }
      };
      document.addEventListener('keydown', escHandler);
    }
  },

  setSort(field) {
    if (this.sortField === field) {
      this.sortAsc = !this.sortAsc;
    } else {
      this.sortField = field;
      this.sortAsc = true;
    }
    App.refreshView();
  },

  setQuickFilter(filter) {
    this.quickFilter = filter;
    App.refreshView();
  },

  getRowData(c) {
    const orderDate = c.orderDate || (c.orders?.lastOrder ? c.orders.lastOrder.split(' ')[0] : '2026-10-01');
    const shopName = c.name || c.company || 'Unnamed Outlet';

    let orderQty = c.orderQty;
    if (!orderQty) {
      const raw = (c.products?.expectedQuantity || '500');
      const match = raw.match(/\d+/);
      orderQty = match ? parseInt(match[0], 10) : 500;
    }
    orderQty = Number(orderQty);

    const deliveredDate = c.deliveredDate || (c.orders?.lastOrder ? c.orders.lastOrder.split(' ')[0] : '2026-10-02');
    const deliveredQty = c.deliveredQty !== undefined ? Number(c.deliveredQty) : orderQty;

    let costPerUnit = c.costPrice;
    if (costPerUnit === undefined) {
      const item = c.products?.item || '';
      if (item.includes('1L')) costPerUnit = 6.10;
      else if (item.includes('250ml')) costPerUnit = 2.30;
      else if (item.includes('20L')) costPerUnit = 22.00;
      else costPerUnit = 3.20; // 500ml
    }
    costPerUnit = Number(costPerUnit);

    let sellPricePerUnit = c.pricing?.currentPrice;
    if (sellPricePerUnit === undefined) {
      sellPricePerUnit = c.price !== undefined ? Number(c.price) : 5.50;
    }
    sellPricePerUnit = Number(sellPricePerUnit);

    const totalCost = deliveredQty * costPerUnit;
    const totalSale = deliveredQty * sellPricePerUnit;
    const profit = totalSale - totalCost;

    let advancePayment = c.advancePayment;
    if (advancePayment === undefined) {
      advancePayment = c.advance !== undefined ? Number(c.advance) : Math.round(totalSale * 0.7);
    }
    advancePayment = Number(advancePayment);

    const pendingPayment = Math.max(0, totalSale - advancePayment);

    return {
      id: c.id,
      orderDate,
      shopName,
      orderQty,
      deliveredDate,
      deliveredQty,
      costPerUnit,
      sellPricePerUnit,
      totalCost,
      totalSale,
      profit,
      advancePayment,
      pendingPayment,
      type: c.business?.type || c.category || 'Restaurant',
      phone: c.contact?.phone || c.phone || '',
      raw: c
    };
  },

  /* ── 1. SPREADSHEET TABLE VIEW & HIGH-TECH LIVE SEARCH ── */
  smartMatch(r, rawQuery) {
    if (!rawQuery || !rawQuery.trim()) return true;
    const q = rawQuery.toLowerCase().trim();
    const tokens = q.split(/[\s,+]+/).filter(Boolean);
    if (!tokens.length) return true;

    const raw = r.raw || {};
    const name = String(r.shopName || raw.name || raw.company || '').toLowerCase();
    const phone = String(r.phone || raw.contact?.phone || '').toLowerCase();
    const phoneDigits = phone.replace(/\D/g, '');
    const rawDate = String(r.orderDate || r.deliveredDate || raw.date || raw.createdAt || '').toLowerCase();
    const formattedDate = this.fmtDate(rawDate);

    const target = `${name} ${phone} ${rawDate} ${formattedDate}`;

    return tokens.every(token => {
      const isNum = /^\d+$/.test(token);
      if (isNum && phoneDigits && phoneDigits.includes(token)) return true;
      return target.includes(token);
    });
  },

  getFilteredRows(customers) {
    let rows = customers.map(c => this.getRowData(c));

    // Live Smart Search Filter
    if (this.searchQuery && this.searchQuery.trim()) {
      rows = rows.filter(r => this.smartMatch(r, this.searchQuery));
    }

    // Quick filter
    if (this.quickFilter === 'due') {
      rows = rows.filter(r => r.pendingPayment > 0);
    } else if (this.quickFilter === 'delivered') {
      rows = rows.filter(r => r.deliveredQty >= r.orderQty);
    } else if (this.quickFilter === 'pending') {
      rows = rows.filter(r => r.deliveredQty < r.orderQty);
    }

    // Sorting
    rows.sort((a, b) => {
      let valA = a[this.sortField];
      let valB = b[this.sortField];
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return this.sortAsc ? -1 : 1;
      if (valA > valB) return this.sortAsc ? 1 : -1;
      return 0;
    });

    return rows;
  },

  handleSearch(val) {
    this.searchQuery = val;
    const tbody = document.getElementById('b2bExcelTbody');
    const tfoot = document.getElementById('b2bExcelTfoot');
    const countBadge = document.getElementById('b2bExcelCountAll');
    const clearBtn = document.getElementById('b2bExcelSearchClear');

    if (clearBtn) {
      clearBtn.style.display = val && val.trim() ? 'block' : 'none';
    }

    if (tbody) {
      const data = DB.get();
      let customers = data.customers || [];
      if (this.activeSubCategory && this.activeSubCategory !== 'All' && this.activeSubCategory !== 'Customer Database') {
        const matchCat = this.activeSubCategory.toLowerCase().replace(/s$/, '');
        customers = customers.filter(c => {
          const type = (c.business?.type || c.category || '').toLowerCase();
          return type.includes(matchCat) || matchCat.includes(type);
        });
      }
      const rows = this.getFilteredRows(customers);
      tbody.innerHTML = this.renderTableBodyHTML(rows);
      if (tfoot) tfoot.innerHTML = this.renderTableFootHTML(rows);
      if (countBadge) countBadge.textContent = `All (${rows.length})`;
    } else {
      App.refreshView();
    }
  },

  fmtDate(d) {
    if (!d) return '—';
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
  },

  renderTableBodyHTML(rows) {
    if (rows.length === 0) {
      return `
        <tr>
          <td colspan="7" class="text-center py-10 text-slate-400 text-xs">
            🔍 No records found matching "${this.searchQuery || ''}".
          </td>
        </tr>
      `;
    }

    return rows.map(r => `
      <tr class="b2b-excel-row">
        <!-- 1. Order Date -->
        <td class="b2b-excel-td font-mono font-medium text-slate-600 dark:text-slate-400">
          ${this.fmtDate(r.orderDate)}
        </td>

        <!-- 2. Shop Name -->
        <td class="b2b-excel-td font-bold text-slate-900 dark:text-white">
          <div class="flex items-center gap-1.5">
            <span class="truncate max-w-[200px]" title="${r.shopName}">${r.shopName}</span>
            <span class="text-[9.5px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">${r.type}</span>
          </div>
        </td>

        <!-- 3. Order Qty -->
        <td class="b2b-excel-td font-mono font-bold text-right text-slate-700 dark:text-slate-300">
          ${r.orderQty.toLocaleString()}
        </td>

        <!-- 4. Delivered Date -->
        <td class="b2b-excel-td font-mono text-slate-600 dark:text-slate-400">
          ${this.fmtDate(r.deliveredDate)}
        </td>

        <!-- 5. ADVANCE PAYMENT -->
        <td class="b2b-excel-td font-mono text-right font-bold text-emerald-600 dark:text-emerald-400">
          ₹${Math.round(r.advancePayment).toLocaleString()}
        </td>

        <!-- 6. PRENDING PAYMENT -->
        <td class="b2b-excel-td font-mono text-right font-bold">
          ${r.pendingPayment > 0 
            ? `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px]">₹${Math.round(r.pendingPayment).toLocaleString()}</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[10.5px]">✓ Paid</span>`}
        </td>

        <!-- 7. Actions -->
        <td class="b2b-excel-td text-center">
          <div class="flex items-center justify-center gap-1">
            <button onclick="CustomersModule.openEditModal('${r.id}')" class="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-indigo-600 transition" title="Edit Order / Shop">
              ✏️
            </button>
            <button onclick="CustomersModule.deleteCustomer('${r.id}')" class="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-600 transition" title="Delete">
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  renderTableFootHTML(rows) {
    const totalOrderQty = rows.reduce((s, r) => s + r.orderQty, 0);
    const sumAdvance = rows.reduce((s, r) => s + r.advancePayment, 0);
    const sumPending = rows.reduce((s, r) => s + r.pendingPayment, 0);

    return `
      <tr>
        <td class="b2b-excel-tfoot-td uppercase tracking-wider font-black">TOTAL (${rows.length} Shops)</td>
        <td class="b2b-excel-tfoot-td"></td>
        <td class="b2b-excel-tfoot-td font-mono text-right font-black">${totalOrderQty.toLocaleString()}</td>
        <td class="b2b-excel-tfoot-td"></td>
        <td class="b2b-excel-tfoot-td font-mono text-right font-black text-emerald-600 dark:text-emerald-400">₹${Math.round(sumAdvance).toLocaleString()}</td>
        <td class="b2b-excel-tfoot-td font-mono text-right font-black text-amber-600 dark:text-amber-400">₹${Math.round(sumPending).toLocaleString()}</td>
        <td class="b2b-excel-tfoot-td"></td>
      </tr>
    `;
  },

  renderTableView(customers) {
    const rows = this.getFilteredRows(customers);

    const renderTh = (field, label) => {
      return `
        <th class="b2b-excel-th">
          <span>${label}</span>
        </th>
      `;
    };

    return `
      <div class="space-y-3.5">
        <!-- Control Bar -->
        <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/70 dark:bg-slate-900/70 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-sm">
          <div class="flex items-center gap-2 w-full sm:w-auto flex-1 max-w-md">
            <div class="relative w-full">
              <input id="b2bExcelSearchInput" type="text" placeholder="Search Shop Name, Phone, Date..." value="${this.searchQuery || ''}" oninput="CustomersModule.handleSearch(this.value)" autocomplete="off" class="w-full pl-9 pr-8 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500">
              <span class="absolute left-3 top-2 text-slate-400 text-xs">🔍</span>
              <button id="b2bExcelSearchClear" onclick="document.getElementById('b2bExcelSearchInput').value=''; CustomersModule.handleSearch('')" class="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-white text-xs font-bold" style="${this.searchQuery ? 'display:block;' : 'display:none;'}" title="Clear Search">✕</button>
            </div>
          </div>

          <div class="flex items-center gap-1.5 flex-wrap">
            <button onclick="CustomersModule.setQuickFilter('all')" id="b2bExcelCountAll" class="px-3 py-1 rounded-lg text-xs font-bold transition ${this.quickFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">All (${rows.length})</button>
            <button onclick="CustomersModule.setQuickFilter('due')" class="px-3 py-1 rounded-lg text-xs font-bold transition ${this.quickFilter === 'due' ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">Due Payment</button>
            <button onclick="CustomersModule.setQuickFilter('delivered')" class="px-3 py-1 rounded-lg text-xs font-bold transition ${this.quickFilter === 'delivered' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">Delivered</button>
          </div>
        </div>

        <!-- Excel Spreadsheet Container -->
        <div class="b2b-excel-wrapper">
          <div class="b2b-excel-scroll">
            <table class="b2b-excel-table">
              <thead>
                <tr>
                  ${renderTh('orderDate', 'Order Date')}
                  ${renderTh('shopName', 'Shop Name')}
                  ${renderTh('orderQty', 'Order Qty')}
                  ${renderTh('deliveredDate', 'Delivered Date')}
                  ${renderTh('advancePayment', 'ADVANCE PAYMENT')}
                  ${renderTh('pendingPayment', 'PRENDING PAYMENT')}
                  <th class="b2b-excel-th text-center" style="cursor:default;">
                    <div class="flex items-center justify-center gap-1.5">
                      <span>Actions</span>
                      <button type="button" onclick="event.stopPropagation(); CustomersModule.toggleFullscreen(this)" class="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition text-xs font-bold leading-none" title="Full Screen View" aria-label="Toggle Fullscreen">
                        ⛶
                      </button>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody id="b2bExcelTbody">
                ${this.renderTableBodyHTML(rows)}
              </tbody>
              <tfoot id="b2bExcelTfoot">
                ${this.renderTableFootHTML(rows)}
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  /* ── 2. CARDS VIEW ── */
  renderCardsView(customers) {
    if (!customers.length) {
      return `
        <div class="text-center py-12 glass-panel rounded-2xl">
          <i data-lucide="users" class="w-8 h-8 text-slate-400 mx-auto mb-2"></i>
          <p class="text-sm text-slate-500">No customer records in this category.</p>
        </div>
      `;
    }

    return `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${customers.map(cust => {
          const owner = cust.contact?.owner || cust.contactPerson || 'N/A';
          const phone = cust.contact?.phone || cust.phone || '';
          const whatsapp = cust.contact?.whatsapp || cust.phone || '';
          const address = cust.location?.address || cust.area || 'Kolkata, WB';
          const type = cust.business?.type || cust.category || 'Restaurant';
          const product = cust.products?.item || '500ml Bottle';
          const expQty = cust.products?.expectedQuantity || cust.monthlyVolume || '500/month';
          const price = cust.pricing?.currentPrice !== undefined ? cust.pricing.currentPrice : 5.50;
          const lastOrder = cust.orders?.lastOrder || 'Recent';
          const nextOrder = cust.orders?.nextOrder || 'Pending schedule';
          const isCustomLabel = cust.notes?.customLabel ?? cust.customLabel ?? false;
          const isQr = cust.notes?.qrCode ?? true;
          const isDelivery = cust.notes?.delivery ?? true;

          return `
            <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition">
              <div>
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                      ${type}
                    </span>
                    <h2 class="text-lg font-black text-slate-900 dark:text-white mt-1"># ${cust.name}</h2>
                  </div>

                  <button onclick="CustomersModule.copyCustomerMarkdown('${cust.id}')" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600 transition" title="Copy Raw Markdown Template">
                    <i data-lucide="copy" class="w-4 h-4"></i>
                  </button>
                </div>

                <div class="mt-4 space-y-3 text-xs">
                  <div class="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">## Contact</span>
                    <div class="space-y-0.5 text-slate-700 dark:text-slate-300">
                      <div><strong class="text-slate-500">Owner:</strong> ${owner}</div>
                      <div><strong class="text-slate-500">Phone:</strong> <span class="font-mono">${phone}</span></div>
                      <div><strong class="text-slate-500">WhatsApp:</strong> <span class="font-mono">${whatsapp}</span></div>
                    </div>
                  </div>

                  <div class="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">## Location</span>
                    <p class="text-slate-700 dark:text-slate-300"><strong class="text-slate-500">Address:</strong> ${address}</p>
                  </div>

                  <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50">
                    <div>
                      <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">## Business</span>
                      <p class="font-medium text-slate-800 dark:text-slate-200">Type: <strong>${type}</strong></p>
                    </div>
                    <div>
                      <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">## Pricing</span>
                      <p class="font-bold text-emerald-600 dark:text-emerald-400">Current Price: ₹${Number(price).toFixed(2)}</p>
                    </div>
                  </div>

                  <div class="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">## Products</span>
                    <p class="font-bold text-slate-900 dark:text-white">${product}</p>
                    <p class="text-slate-600 dark:text-slate-300 mt-0.5">Expected Quantity: <span class="font-semibold text-indigo-600 dark:text-indigo-400">${expQty}</span></p>
                  </div>

                  <div class="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50 space-y-0.5">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">## Orders</span>
                    <div><strong class="text-slate-500">Last Order:</strong> <span class="font-medium text-slate-800 dark:text-slate-200">${lastOrder}</span></div>
                    <div><strong class="text-slate-500">Next Order:</strong> <span class="font-medium text-sky-600 dark:text-sky-400">${nextOrder}</span></div>
                  </div>

                  <div class="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">## Notes</span>
                    <div class="flex flex-wrap gap-1.5">
                      <span class="px-2 py-0.5 rounded text-[11px] font-medium ${isCustomLabel ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300' : 'bg-slate-200 text-slate-500 line-through'}">
                        ${isCustomLabel ? '✓ Custom label required' : '✗ Custom label'}
                      </span>
                      <span class="px-2 py-0.5 rounded text-[11px] font-medium ${isQr ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300' : 'bg-slate-200 text-slate-500 line-through'}">
                        ${isQr ? '✓ QR Code required' : '✗ QR Code'}
                      </span>
                      <span class="px-2 py-0.5 rounded text-[11px] font-medium ${isDelivery ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-200 text-slate-500 line-through'}">
                        ${isDelivery ? '✓ Delivery required' : '✗ Delivery'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div class="flex items-center gap-1.5">
                  <a href="tel:${phone}" class="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300" title="Call Owner">
                    <i data-lucide="phone" class="w-3.5 h-3.5"></i>
                  </a>
                  <a href="https://wa.me/${phone.replace(/[^0-9]/g, '')}" target="_blank" class="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-600 dark:text-emerald-400" title="Chat on WhatsApp">
                    <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
                  </a>
                  <button onclick="CustomersModule.deleteCustomer('${cust.id}')" class="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600" title="Delete Profile">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>

                <button onclick="App.openModal('orderModal', { customerName: '${cust.name}', product: '${product}' })" class="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold">
                  + Create Order
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  /* ── 3. MARKDOWN DOCUMENT VIEW ── */
  renderMarkdownView(customers) {
    return `
      <div class="space-y-6">
        ${customers.map(cust => {
          const mdText = this.generateMarkdown(cust);
          return `
            <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 relative group">
              <div class="absolute top-4 right-4 flex items-center gap-2">
                <button onclick="navigator.clipboard.writeText(\`${mdText.replace(/`/g, '\\`').replace(/\\/g, '\\\\')}\`); Toast.show('Markdown copied to clipboard!', 'success')" class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-slate-700 dark:text-slate-200 hover:text-indigo-600 text-xs font-semibold flex items-center gap-1.5 transition border border-slate-200 dark:border-slate-700">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i> Copy Markdown
                </button>
              </div>
              <pre class="font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto selection:bg-indigo-100">${mdText}</pre>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  generateMarkdown(cust) {
    const owner = cust.contact?.owner || cust.contactPerson || '';
    const phone = cust.contact?.phone || cust.phone || '';
    const whatsapp = cust.contact?.whatsapp || cust.phone || '';
    const address = cust.location?.address || cust.area || '';
    const type = cust.business?.type || cust.category || 'Restaurant';
    const product = cust.products?.item || '500ml Bottle';
    const expQty = cust.products?.expectedQuantity || cust.monthlyVolume || '500/month';
    const price = cust.pricing?.currentPrice !== undefined ? cust.pricing.currentPrice : 5.50;
    const lastOrder = cust.orders?.lastOrder || '';
    const nextOrder = cust.orders?.nextOrder || '';
    const isCustomLabel = cust.notes?.customLabel ?? cust.customLabel ?? false;
    const isQr = cust.notes?.qrCode ?? false;
    const isDelivery = cust.notes?.delivery ?? true;

    return `# ${cust.name}

## Contact

Owner: ${owner}
Phone: ${phone}
WhatsApp: ${whatsapp}

## Location

Address: ${address}

## Business

Type: ${type}

## Products

${product}
Expected Quantity: ${expQty}

## Pricing

Current Price: ₹${Number(price).toFixed(2)}

## Orders

Last Order: ${lastOrder}
Next Order: ${nextOrder}

## Notes

${isCustomLabel ? 'Custom label required\n' : ''}${isQr ? 'QR Code required\n' : ''}${isDelivery ? 'Delivery required\n' : ''}${cust.notes?.remarks ? `Remarks: ${cust.notes.remarks}\n` : ''}`.trim();
  },

  copyCustomerMarkdown(id) {
    const data = DB.get();
    const cust = data.customers.find(c => c.id === id);
    if (cust) {
      const text = this.generateMarkdown(cust);
      navigator.clipboard.writeText(text);
      Toast.show(`Copied Markdown profile for ${cust.name}!`, "success");
    }
  },

  openEditModal(id) {
    const data = DB.get();
    const cust = data.customers.find(c => c.id === id);
    if (!cust) return;

    App.openModal('customerModal', {
      id: cust.id,
      name: cust.name,
      businessType: cust.business?.type || cust.category,
      owner: cust.contact?.owner || cust.contactPerson,
      phone: cust.contact?.phone || cust.phone,
      whatsapp: cust.contact?.whatsapp || cust.phone,
      address: cust.location?.address || cust.area,
      product: cust.products?.item,
      expectedQty: cust.products?.expectedQuantity || cust.monthlyVolume,
      price: cust.pricing?.currentPrice || cust.price,
      lastOrder: cust.orders?.lastOrder,
      nextOrder: cust.orders?.nextOrder,
      customLabel: cust.notes?.customLabel,
      qrCode: cust.notes?.qrCode,
      delivery: cust.notes?.delivery
    });
  },

  deleteCustomer(id) {
    if (confirm("Are you sure you want to delete this customer profile?")) {
      DB.deleteItem('customers', id);
      Toast.show("Customer profile deleted", "info");
      App.refreshView();
    }
  },

  exportToExcel() {
    const data = DB.get();
    const rows = (data.customers || []).map(c => {
      const r = this.getRowData(c);
      return {
        'Order Date': this.fmtDate(r.orderDate),
        'Shop Name': r.shopName,
        'Order Qty': r.orderQty,
        'Delivered Date': this.fmtDate(r.deliveredDate),
        'Delivered Qty': r.deliveredQty,
        'Cost/Unit': r.costPerUnit,
        'Sell Price/Unit': r.sellPricePerUnit,
        'Total Cost': r.totalCost,
        'Total Sale': r.totalSale,
        'Profit': r.profit,
        'ADVANCE PAYMENT': r.advancePayment,
        'PRENDING PAYMENT': r.pendingPayment
      };
    });
    Exporter.toCSV('dripza-b2b-database-profiles', rows);
  },

  exportAllCustomers() {
    this.exportToExcel();
  }
};

window.CustomersModule = CustomersModule;
