/**
 * Module 00 - Executive Command Center Dashboard
 * Dynamically aggregates live data across Sales CRM (CrmModule),
 * Production Excel (DB.production), Finance (DB.finance), Orders, Ideas & Legal.
 */

const DashboardModule = {
  charts: {},
  salesFilterMode: 'month', // 'today' | '1y' | 'month' | 'date'
  salesFilterMonth: String(new Date().getMonth() + 1).padStart(2, '0'),
  salesFilterYear: String(new Date().getFullYear()),
  salesFilterDate: new Date().toISOString().slice(0, 10),
  showDailyProfit: false,

  toggleDailyProfit() {
    this.showDailyProfit = !this.showDailyProfit;
    App.refreshView();
  },

  onSalesDropdownChange(val) {
    if (val === '1y') {
      this.salesFilterMode = '1y';
    } else if (val === 'today') {
      this.salesFilterMode = 'today';
    } else if (val === 'date') {
      this.salesFilterMode = 'date';
    } else {
      this.salesFilterMode = 'month';
      this.salesFilterMonth = val;
    }
    App.refreshView();
  },

  onSalesYearChange(yearVal) {
    this.salesFilterYear = yearVal;
    if (this.salesFilterMode === 'today' || this.salesFilterMode === 'date') {
      this.salesFilterMode = '1y';
    }
    App.refreshView();
  },

  onSalesDateChange(dateVal) {
    if (!dateVal) return;
    this.salesFilterMode = 'date';
    this.salesFilterDate = dateVal;
    App.refreshView();
  },

  getFilteredSalesStats() {
    const records = (window.CrmModule && Array.isArray(window.CrmModule.customers))
      ? window.CrmModule.customers
      : [];

    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

    let billed = 0;
    let paid = 0;
    let due = 0;
    let profit = 0;
    let bottles = 0;
    let count = 0;
    const dailyRows = [];

    const yearsSet = new Set([String(now.getFullYear())]);

    records.forEach(c => {
      const status = (c.status || 'customer').toLowerCase();
      if (status === 'birddog' || c.type === 'birddog') return;

      const saleDate = String(c.date || c.deliveredDate || c.createdAt || '').slice(0, 10);
      if (saleDate.length >= 4 && /^\d{4}/.test(saleDate)) {
        yearsSet.add(saleDate.slice(0, 4));
      }

      let matches = false;
      if (this.salesFilterMode === 'today') {
        matches = saleDate === todayStr;
      } else if (this.salesFilterMode === 'date') {
        matches = saleDate === this.salesFilterDate;
      } else if (this.salesFilterMode === '1y') {
        matches = saleDate.startsWith(`${this.salesFilterYear}-`);
      } else if (this.salesFilterMode === 'month') {
        matches = saleDate.startsWith(`${this.salesFilterYear}-${this.salesFilterMonth}`);
      }

      if (!matches) return;

      const qty = Number(c.qty) || 0;
      const price = Number(c.price) || 0;
      const rawCost = Number(c.costPrice);
      const costPrice = rawCost > 0
        ? rawCost
        : (c.notes && c.notes.includes('1L') ? 6.10 : (c.notes && c.notes.includes('250ml') ? 2.30 : 3.20));
      const manualDuesSum = Array.isArray(c.manualDues)
        ? c.manualDues.reduce((s, d) => s + (Number(d.amount) || 0), 0)
        : 0;
      const recBilled = (qty * price) + manualDuesSum;
      const recPaid = Array.isArray(c.payments)
        ? c.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
        : 0;
      const recDue = Math.max(0, recBilled - recPaid);
      const recProfit = (qty > 0 && price > 0) ? (price - costPrice) * qty : 0;

      billed += recBilled;
      paid += recPaid;
      due += recDue;
      profit += recProfit;
      bottles += qty;
      count += 1;

      const dKey = saleDate || 'Unknown';
      dailyRows.push({
        date: dKey,
        customerName: c.name || c.company || 'Unknown',
        billed: recBilled,
        paid: recPaid,
        due: recDue,
        profit: recProfit,
        qty
      });
    });

    const availableYears = Array.from(yearsSet).sort().reverse();
    const dailyList = dailyRows.sort((a, b) => b.date.localeCompare(a.date));
    return { billed, paid, due, profit, bottles, count, availableYears, dailyList };
  },

  fmtDate(d) {
    if (!d) return '—';
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d));
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    return String(d);
  },

  escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  getCrmSnapshot() {
    const records = (window.CrmModule && Array.isArray(window.CrmModule.customers))
      ? window.CrmModule.customers
      : [];

    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const thisMonthPrefix = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthPrefix = `${prevMonthDate.getFullYear()}-${pad(prevMonthDate.getMonth() + 1)}`;
    const thisYearPrefix = `${now.getFullYear()}-`;

    const makeBucket = () => ({ billed: 0, paid: 0, due: 0, bottles: 0, count: 0 });
    const periodStats = {
      today: makeBucket(),
      thisMonth: makeBucket(),
      lastMonth: makeBucket(),
      thisYear: makeBucket()
    };

    let totalBilled = 0;
    let totalPaid = 0;
    let totalDue = 0;
    let totalBottles = 0;
    let customersCount = 0;
    let prospectsCount = 0;
    let birddogsCount = 0;
    let dueFollowups = [];
    let topDues = [];
    const segmentTotals = {};

    records.forEach(c => {
      const status = (c.status || 'customer').toLowerCase();
      if (status === 'prospect') prospectsCount++;
      else if (status === 'birddog' || c.type === 'birddog') birddogsCount++;
      else customersCount++;

      const qty = Number(c.qty) || 0;
      const price = Number(c.price) || 0;
      const manualDuesSum = Array.isArray(c.manualDues)
        ? c.manualDues.reduce((s, d) => s + (Number(d.amount) || 0), 0)
        : 0;
      const billed = (qty * price) + manualDuesSum;
      const paid = Array.isArray(c.payments)
        ? c.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
        : 0;
      const due = Math.max(0, billed - paid);

      if (status !== 'birddog' && c.type !== 'birddog') {
        totalBilled += billed;
        totalPaid += paid;
        totalDue += due;
        totalBottles += qty;

        const saleDate = String(c.date || c.deliveredDate || c.createdAt || '').slice(0, 10);
        const addToBucket = (bucket) => {
          bucket.billed += billed;
          bucket.paid += paid;
          bucket.due += due;
          bucket.bottles += qty;
          bucket.count += 1;
        };
        if (saleDate === todayStr) addToBucket(periodStats.today);
        if (saleDate.startsWith(thisMonthPrefix)) addToBucket(periodStats.thisMonth);
        if (saleDate.startsWith(lastMonthPrefix)) addToBucket(periodStats.lastMonth);
        if (saleDate.startsWith(thisYearPrefix)) addToBucket(periodStats.thisYear);

        const segKey = (window.CrmModule?.typeLabel?.[c.type]) || c.type || 'Other';
        if (!segmentTotals[segKey]) segmentTotals[segKey] = { billed: 0, paid: 0, due: 0, count: 0 };
        segmentTotals[segKey].billed += billed;
        segmentTotals[segKey].paid += paid;
        segmentTotals[segKey].due += due;
        segmentTotals[segKey].count += 1;

        if (due > 0) {
          topDues.push({ id: c.id, name: c.name, company: c.company, type: segKey, due, billed, paid });
        }
      }

      if (c.followup && c.followup <= todayStr) {
        dueFollowups.push({
          id: c.id,
          name: c.name,
          company: c.company,
          phone: c.phone,
          followup: c.followup,
          isOverdue: c.followup < todayStr,
          due
        });
      }
    });

    dueFollowups.sort((a, b) => a.followup.localeCompare(b.followup));
    topDues.sort((a, b) => b.due - a.due);

    return {
      totalRecords: records.length,
      customersCount,
      prospectsCount,
      birddogsCount,
      totalBilled,
      totalPaid,
      totalDue,
      totalBottles,
      periodStats,
      dueFollowups,
      topDues,
      segmentTotals
    };
  },

  render() {
    const data = DB.get();
    const crm = this.getCrmSnapshot();

    const orders = data.orders || [];
    const rm = data.production?.rawMaterials || [];
    const machines = data.production?.machines || [];
    const qc = data.production?.qcLogs || [];
    const expenses = data.finance?.monthlyExpenses || [];
    const ideas = data.ideas || [];
    const suppliers = data.suppliers || [];
    const legalItems = Array.isArray(data.legal) ? data.legal : (data.legal?.licenses || []);

    const lowStockItems = rm.filter(item => Number(item.stock) <= Number(item.reorderLevel));
    const runningMachines = machines.filter(m => (m.status || '').toLowerCase() === 'running').length;
    const totalMonthlyExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const pendingOrdersCount = orders.filter(o => o.status === 'Pending' || o.status === 'In-Production').length;

    const c500 = data.finance?.unitCostBreakdown500ml || {};
    const c1L = data.finance?.unitCostBreakdown1L || {};
    const latestQc = qc[0] || {};

    const hasFileSync = !!(window.LocalFileSync && window.LocalFileSync.fileHandle);
    const hasFirebase = !!(window.FirebaseSync && window.FirebaseSync.currentUser);
    const collectionPct = crm.totalBilled > 0 ? Math.round((crm.totalPaid / crm.totalBilled) * 100) : 0;

    const monthNames = [
      ['01', 'January'], ['02', 'February'], ['03', 'March'], ['04', 'April'],
      ['05', 'May'], ['06', 'June'], ['07', 'July'], ['08', 'August'],
      ['09', 'September'], ['10', 'October'], ['11', 'November'], ['12', 'December']
    ];
    const filteredSales = this.getFilteredSalesStats();
    const dropdownValue = this.salesFilterMode === 'month' ? this.salesFilterMonth : this.salesFilterMode;

    return `
      <div class="space-y-6">

        <!-- Hero Command Banner -->
        <div class="bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 rounded-2xl p-6 text-white shadow-lg border border-slate-800 relative overflow-hidden">
          <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-2.5">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">
                  <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Plant Active (${runningMachines}/${machines.length} Machines)
                </span>
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-sky-200 text-[11px] font-semibold">
                  ${hasFileSync ? '💾 JSON File Auto-Sync ON' : hasFirebase ? '☁️ Cloud Sync ON' : '📦 Local Browser Storage'}
                </span>
              </div>
              <h1 class="text-2xl md:text-3xl font-extrabold tracking-tight">
                ${this.escapeHtml(data.business?.name || 'DRIPZA WATER')} — Command Center
              </h1>
              <p class="text-slate-300 text-xs sm:text-sm mt-1">
                Live overview across Sales CRM, Production Excel, Finance, Quality Control & Plant Operations
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2.5">
              <button onclick="App.navigate('crm')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-extrabold text-xs sm:text-sm transition shadow-sm">
                <i data-lucide="zap" class="w-4 h-4"></i> Open Sales CRM
              </button>
              <button onclick="App.navigate('production')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm transition shadow-sm">
                <i data-lucide="table" class="w-4 h-4"></i> Production Excel
              </button>
              <button onclick="App.openModal('orderModal')" class="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm border border-white/15 transition">
                <i data-lucide="plus-circle" class="w-4 h-4"></i> New Order
              </button>
              <button onclick="App.openModal('qcModal')" class="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm border border-white/15 transition">
                <i data-lucide="flask-conical" class="w-4 h-4"></i> Log QC
              </button>
            </div>
          </div>
        </div>

        <!-- Compact Sales & Due Filter Box (12 Months / Date / 1 Year + Daily Profit) -->
        <div class="glass-panel rounded-2xl px-4 py-3.5 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-3">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mr-1">
                <i data-lucide="calendar-search" class="w-4 h-4 text-sky-500"></i> Sales Check:
              </span>

              <select
                onchange="DashboardModule.onSalesDropdownChange(this.value)"
                class="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-sky-500"
              >
                <option value="today" ${dropdownValue === 'today' ? 'selected' : ''}>Today</option>
                <option value="1y" ${dropdownValue === '1y' ? 'selected' : ''}>1 Year (Full Year)</option>
                <optgroup label="12 Months">
                  ${monthNames.map(([mVal, mLabel]) => `
                    <option value="${mVal}" ${dropdownValue === mVal ? 'selected' : ''}>${mLabel}</option>
                  `).join('')}
                </optgroup>
                <option value="date" ${dropdownValue === 'date' ? 'selected' : ''}>Specific Date</option>
              </select>

              <select
                onchange="DashboardModule.onSalesYearChange(this.value)"
                class="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-sky-500"
                title="Select Year"
              >
                ${filteredSales.availableYears.map(yr => `
                  <option value="${yr}" ${this.salesFilterYear === yr ? 'selected' : ''}>${yr}</option>
                `).join('')}
              </select>

              <input
                type="date"
                value="${this.escapeHtml(this.salesFilterDate)}"
                onchange="DashboardModule.onSalesDateChange(this.value)"
                class="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none focus:border-sky-500"
                title="Pick a specific date"
              >
            </div>

            <div class="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
              <span class="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60">
                Sell: <strong>${Format.currency(filteredSales.billed)}</strong>
              </span>
              <span class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                Paid: <strong>${Format.currency(filteredSales.paid)}</strong>
              </span>
              <span class="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60">
                Due: <strong>${Format.currency(filteredSales.due)}</strong>
              </span>
              <span class="px-2.5 py-1 rounded-lg bg-lime-100/80 dark:bg-lime-950/50 text-lime-800 dark:text-lime-300 border border-lime-300/70 dark:border-lime-800/60">
                Profit: <strong>${Format.currency(filteredSales.profit)}</strong>
              </span>
              <button
                onclick="DashboardModule.toggleDailyProfit()"
                class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300/70 dark:border-slate-700 text-xs font-bold transition"
              >
                ${this.showDailyProfit ? 'Hide Daily Profit ▲' : 'Daily Profit ▼'}
              </button>
            </div>
          </div>

          ${this.showDailyProfit ? `
            <div class="pt-2 border-t border-slate-200/80 dark:border-slate-800 overflow-x-auto max-h-56 overflow-y-auto">
              ${filteredSales.dailyList.length === 0 ? `
                <p class="text-xs text-slate-400 py-2 text-center">No sales found for this period.</p>
              ` : `
                <table class="w-full text-left text-xs">
                  <thead>
                    <tr class="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <th class="py-1.5 pr-3">Date</th>
                      <th class="py-1.5 pr-3">Customer</th>
                      <th class="py-1.5 pr-3 text-right">Peti</th>
                      <th class="py-1.5 pr-3 text-right">Sell</th>
                      <th class="py-1.5 pr-3 text-right">Profit</th>
                      <th class="py-1.5 text-right">Due</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 dark:divide-slate-800/70">
                    ${filteredSales.dailyList.map(d => `
                      <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td class="py-1.5 pr-3 font-mono font-semibold text-slate-700 dark:text-slate-200">${this.escapeHtml(this.fmtDate(d.date))}</td>
                        <td class="py-1.5 pr-3 font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[160px]" title="${this.escapeHtml(d.customerName)}">${this.escapeHtml(d.customerName)}</td>
                        <td class="py-1.5 pr-3 text-right font-mono">${Format.number(d.qty)}</td>
                        <td class="py-1.5 pr-3 text-right font-mono font-semibold text-sky-700 dark:text-sky-300">${Format.currency(d.billed)}</td>
                        <td class="py-1.5 pr-3 text-right font-mono font-bold ${d.profit < 0 ? 'text-rose-600' : 'text-emerald-600 dark:text-emerald-400'}">${Format.currency(d.profit)}</td>
                        <td class="py-1.5 text-right font-mono font-semibold text-rose-600 dark:text-rose-400">${Format.currency(d.due)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              `}
            </div>
          ` : ''}
        </div>

        <!-- 4 Live KPI Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          <!-- KPI 1: CRM Revenue & Hisab -->
          <div onclick="App.navigate('crm')" class="cursor-pointer glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 hover:border-lime-500/60 transition shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">CRM Sales & Collection</span>
              <div class="w-9 h-9 rounded-xl bg-lime-100 dark:bg-lime-900/40 flex items-center justify-center text-lime-600 dark:text-lime-400">
                <i data-lucide="indian-rupee" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="mt-3">
              <h3 class="text-2xl font-extrabold text-slate-900 dark:text-white">${Format.currency(crm.totalBilled)}</h3>
              <div class="mt-2 w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div class="bg-emerald-500 h-full transition-all" style="width: ${collectionPct}%"></div>
              </div>
              <div class="mt-2 flex items-center justify-between text-[11px] font-semibold">
                <span class="text-emerald-600 dark:text-emerald-400">Paid: ${Format.currency(crm.totalPaid)} (${collectionPct}%)</span>
                <span class="text-rose-600 dark:text-rose-400">Due: ${Format.currency(crm.totalDue)}</span>
              </div>
            </div>
          </div>

          <!-- KPI 2: CRM Pipeline & Follow-ups -->
          <div onclick="App.navigate('crm')" class="cursor-pointer glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 hover:border-sky-500/60 transition shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">CRM Network & Follow-ups</span>
              <div class="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-900/40 flex items-center justify-center text-sky-600 dark:text-sky-400">
                <i data-lucide="users" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="mt-3">
              <h3 class="text-2xl font-extrabold text-slate-900 dark:text-white">${crm.customersCount} <span class="text-sm font-medium text-slate-500">Clients</span></h3>
              <div class="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span class="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">${crm.prospectsCount} Prospects</span>
                <span class="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300">${crm.birddogsCount} Birddogs</span>
              </div>
              <p class="text-[11px] mt-2 font-semibold ${crm.dueFollowups.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}">
                ${crm.dueFollowups.length > 0 ? `🔔 ${crm.dueFollowups.length} Follow-ups due / overdue` : '✅ All follow-ups up to date'}
              </p>
            </div>
          </div>

          <!-- KPI 3: Production Stock & QC -->
          <div onclick="App.navigate('production')" class="cursor-pointer glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 hover:border-teal-500/60 transition shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Plant Stock & QC</span>
              <div class="w-9 h-9 rounded-xl bg-teal-100 dark:bg-teal-900/40 flex items-center justify-center text-teal-600 dark:text-teal-400">
                <i data-lucide="factory" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="mt-3">
              <h3 class="text-2xl font-extrabold text-slate-900 dark:text-white">${latestQc.tds || 92} <span class="text-sm font-medium text-slate-500">ppm TDS</span></h3>
              <p class="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                pH ${latestQc.ph || 7.3} • ${latestQc.status || 'PASSED'} (${this.escapeHtml(latestQc.batchNo || 'Latest')})
              </p>
              <p class="text-[11px] mt-1.5 font-semibold ${lowStockItems.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}">
                ${lowStockItems.length > 0 ? `⚠️ ${lowStockItems.length} Raw Materials Low Stock` : `📦 All ${rm.length} Raw Materials Stocked`}
              </p>
            </div>
          </div>

          <!-- KPI 4: Finance & Unit Margin -->
          <div onclick="App.navigate('finance')" class="cursor-pointer glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 hover:border-emerald-500/60 transition shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Expenses & Margins</span>
              <div class="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <i data-lucide="wallet" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="mt-3">
              <h3 class="text-2xl font-extrabold text-slate-900 dark:text-white">${Format.currency(totalMonthlyExpense)}</h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Monthly Plant OpEx (${expenses.length} entries)</p>
              <div class="mt-1.5 flex items-center gap-2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <span>500ml: ${c500.marginPercent || 0}%</span>
                <span>•</span>
                <span>1L: ${c1L.marginPercent || 0}%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Live Analytics Charts Row -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Chart 1: CRM Revenue & Collection by Segment -->
          <div class="lg:col-span-2 glass-panel rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-700/60">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">Live CRM Sales vs Collection by Segment</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">Calculated directly from your Sales CRM records (${Format.number(crm.totalBottles)} total bottles)</p>
              </div>
              <button onclick="App.navigate('crm')" class="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline">Open CRM →</button>
            </div>
            <div class="h-64 w-full">
              <canvas id="dashSegmentBarChart"></canvas>
            </div>
          </div>

          <!-- Chart 2: Monthly Expense Breakdown -->
          <div class="glass-panel rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-700/60">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">Monthly Cost Breakdown</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">By expense category</p>
              </div>
              <button onclick="App.navigate('finance')" class="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">Finance →</button>
            </div>
            <div class="h-64 w-full flex items-center justify-center">
              <canvas id="dashExpenseDoughnut"></canvas>
            </div>
          </div>
        </div>

        <!-- Action Center: CRM Follow-ups & Dues + Plant Monitor -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

          <!-- Left 2 Cols: Follow-ups & Pending Hisab -->
          <div class="lg:col-span-2 glass-panel rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <i data-lucide="bell-ring" class="w-4 h-4 text-rose-500"></i> Action Required: CRM Follow-ups & Pending Dues
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">Clients needing calls/WhatsApp today or having unpaid balance</p>
              </div>
              <button onclick="App.navigate('crm')" class="px-3 py-1.5 rounded-lg bg-lime-500/15 text-lime-700 dark:text-lime-400 text-xs font-bold hover:bg-lime-500/25 transition">
                Manage in CRM
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- Due Follow-ups -->
              <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50/60 dark:bg-slate-900/40">
                <div class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center justify-between">
                  <span>Due Follow-ups</span>
                  <span class="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 text-[10px]">${crm.dueFollowups.length}</span>
                </div>
                <div class="space-y-2 max-h-56 overflow-y-auto">
                  ${crm.dueFollowups.length === 0 ? `
                    <p class="text-xs text-slate-400 py-4 text-center">No overdue or today follow-ups.</p>
                  ` : crm.dueFollowups.slice(0, 6).map(f => `
                    <div onclick="App.navigate('crm')" class="cursor-pointer p-2.5 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 hover:border-sky-400 transition flex items-center justify-between gap-2">
                      <div class="min-w-0">
                        <div class="text-xs font-bold text-slate-900 dark:text-white truncate">${this.escapeHtml(f.name)}</div>
                        <div class="text-[11px] text-slate-500 truncate">${this.escapeHtml(f.phone || f.company || '')}</div>
                      </div>
                      <span class="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded ${f.isOverdue ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300'}">
                        ${this.escapeHtml(f.followup)}
                      </span>
                    </div>
                  `).join('')}
                </div>
              </div>

              <!-- Top Pending Dues -->
              <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50/60 dark:bg-slate-900/40">
                <div class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center justify-between">
                  <span>Top Pending Dues (Hisab)</span>
                  <span class="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 text-[10px]">${crm.topDues.length}</span>
                </div>
                <div class="space-y-2 max-h-56 overflow-y-auto">
                  ${crm.topDues.length === 0 ? `
                    <p class="text-xs text-slate-400 py-4 text-center">All client dues are cleared!</p>
                  ` : crm.topDues.slice(0, 6).map(d => `
                    <div onclick="App.navigate('crm')" class="cursor-pointer p-2.5 rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 hover:border-emerald-400 transition flex items-center justify-between gap-2">
                      <div class="min-w-0">
                        <div class="text-xs font-bold text-slate-900 dark:text-white truncate">${this.escapeHtml(d.name)}</div>
                        <div class="text-[11px] text-slate-500">${this.escapeHtml(d.type)}</div>
                      </div>
                      <span class="shrink-0 text-xs font-extrabold text-rose-600 dark:text-rose-400 font-mono">
                        ${Format.currency(d.due)}
                      </span>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>

          <!-- Right 1 Col: Plant Inventory & Orders Snapshot -->
          <div class="glass-panel rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-4">
            <div class="flex items-center justify-between">
              <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <i data-lucide="activity" class="w-4 h-4 text-teal-500"></i> Plant & Orders Pulse
              </h3>
              <button onclick="App.navigate('production')" class="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline">Excel →</button>
            </div>

            <!-- Low Stock Alerts -->
            <div class="space-y-2">
              ${lowStockItems.length === 0 ? `
                <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/50 text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-2">
                  <i data-lucide="check-circle-2" class="w-4 h-4 shrink-0"></i> All ${rm.length} raw materials are above reorder level.
                </div>
              ` : lowStockItems.map(item => `
                <div onclick="App.navigate('production', 'Raw Materials')" class="cursor-pointer p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 flex items-center justify-between text-xs">
                  <span class="font-bold text-rose-800 dark:text-rose-200 truncate">${this.escapeHtml(item.name)}</span>
                  <span class="font-mono font-bold text-rose-600 dark:text-rose-400 shrink-0">${Format.number(item.stock)} ${this.escapeHtml(item.unit)}</span>
                </div>
              `).join('')}
            </div>

            <!-- Active Orders Mini List -->
            <div class="pt-2 border-t border-slate-200 dark:border-slate-800">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Orders (${pendingOrdersCount} Active)</span>
                <button onclick="App.navigate('orders')" class="text-[11px] font-semibold text-sky-600 hover:underline">View All</button>
              </div>
              <div class="space-y-1.5">
                ${orders.slice(0, 4).map(o => `
                  <div class="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                    <span class="truncate font-medium text-slate-800 dark:text-slate-200">${this.escapeHtml(o.customer || o.customerName || o.id)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      o.status === 'Completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' :
                      o.status === 'In-Production' ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                    }">${this.escapeHtml(o.status)}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- All Workspace Modules Launchpad -->
        <div class="glass-panel rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-700/60">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Workspace Modules</h3>
            <span class="text-[11px] text-slate-400">Click any module to open</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <button onclick="App.navigate('ideas')" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-amber-50 dark:hover:bg-amber-950/30 border border-slate-200/70 dark:border-slate-700/60 text-left transition">
              <div class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><i data-lucide="lightbulb" class="w-4 h-4 text-amber-500"></i> 01 Ideas</div>
              <div class="text-[11px] text-slate-500 mt-1">${ideas.length} notes & plans</div>
            </button>
            <button onclick="App.navigate('production')" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-teal-50 dark:hover:bg-teal-950/30 border border-slate-200/70 dark:border-slate-700/60 text-left transition">
              <div class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><i data-lucide="table" class="w-4 h-4 text-teal-500"></i> 03 Production</div>
              <div class="text-[11px] text-slate-500 mt-1">Excel Workbook</div>
            </button>
            <button onclick="App.navigate('finance')" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 border border-slate-200/70 dark:border-slate-700/60 text-left transition">
              <div class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><i data-lucide="circle-dollar-sign" class="w-4 h-4 text-emerald-500"></i> 04 Finance</div>
              <div class="text-[11px] text-slate-500 mt-1">${Format.currency(totalMonthlyExpense)} OpEx</div>
            </button>
            <button onclick="App.navigate('crm')" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-lime-50 dark:hover:bg-lime-950/30 border border-slate-200/70 dark:border-slate-700/60 text-left transition">
              <div class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><i data-lucide="zap" class="w-4 h-4 text-lime-500"></i> 05 Sales CRM</div>
              <div class="text-[11px] text-slate-500 mt-1">${crm.totalRecords} total records</div>
            </button>
            <button onclick="App.navigate('marketing')" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-pink-50 dark:hover:bg-pink-950/30 border border-slate-200/70 dark:border-slate-700/60 text-left transition">
              <div class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><i data-lucide="megaphone" class="w-4 h-4 text-pink-500"></i> 07 Marketing</div>
              <div class="text-[11px] text-slate-500 mt-1">Pitches & campaigns</div>
            </button>
            <button onclick="App.navigate('design')" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-purple-50 dark:hover:bg-purple-950/30 border border-slate-200/70 dark:border-slate-700/60 text-left transition">
              <div class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><i data-lucide="palette" class="w-4 h-4 text-purple-500"></i> 08 Design</div>
              <div class="text-[11px] text-slate-500 mt-1">Labels & branding</div>
            </button>
            <button onclick="App.navigate('legal')" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-amber-50 dark:hover:bg-amber-950/30 border border-slate-200/70 dark:border-slate-700/60 text-left transition">
              <div class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><i data-lucide="file-check-2" class="w-4 h-4 text-amber-600"></i> 09 Legal</div>
              <div class="text-[11px] text-slate-500 mt-1">${legalItems.length} licenses/docs</div>
            </button>
            <button onclick="App.navigate('suppliers')" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-teal-50 dark:hover:bg-teal-950/30 border border-slate-200/70 dark:border-slate-700/60 text-left transition">
              <div class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><i data-lucide="truck" class="w-4 h-4 text-teal-600"></i> 10 Suppliers</div>
              <div class="text-[11px] text-slate-500 mt-1">${suppliers.length} vendors</div>
            </button>
            <button onclick="App.navigate('learning')" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-blue-50 dark:hover:bg-blue-950/30 border border-slate-200/70 dark:border-slate-700/60 text-left transition">
              <div class="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><i data-lucide="book-open" class="w-4 h-4 text-blue-500"></i> 11 Learning</div>
              <div class="text-[11px] text-slate-500 mt-1">SOPs & guides</div>
            </button>
          </div>
        </div>

      </div>
    `;
  },

  initCharts() {
    if (!window.Chart) return;

    // Destroy previous chart instances to avoid canvas reuse errors
    if (this.charts.segmentBar) {
      this.charts.segmentBar.destroy();
      this.charts.segmentBar = null;
    }
    if (this.charts.expenseDoughnut) {
      this.charts.expenseDoughnut.destroy();
      this.charts.expenseDoughnut = null;
    }

    const crm = this.getCrmSnapshot();
    const segEntries = Object.entries(crm.segmentTotals)
      .sort((a, b) => b[1].billed - a[1].billed)
      .slice(0, 7);

    const ctxBar = document.getElementById('dashSegmentBarChart');
    if (ctxBar) {
      const labels = segEntries.length ? segEntries.map(([k]) => k) : ['No CRM Data'];
      const paidData = segEntries.length ? segEntries.map(([, v]) => Math.round(v.paid)) : [0];
      const dueData = segEntries.length ? segEntries.map(([, v]) => Math.round(v.due)) : [0];

      this.charts.segmentBar = new Chart(ctxBar, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Collected (₹)',
              data: paidData,
              backgroundColor: '#10b981',
              borderRadius: 6
            },
            {
              label: 'Pending Due (₹)',
              data: dueData,
              backgroundColor: '#f43f5e',
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11 } } }
          },
          scales: {
            x: { stacked: true, grid: { display: false } },
            y: { stacked: true, grid: { color: 'rgba(156, 163, 175, 0.12)' } }
          }
        }
      });
    }

    const data = DB.get();
    const expenses = data.finance?.monthlyExpenses || [];
    const expByCat = {};
    expenses.forEach(e => {
      const cat = e.category || 'Other';
      expByCat[cat] = (expByCat[cat] || 0) + (Number(e.amount) || 0);
    });
    const expEntries = Object.entries(expByCat);

    const ctxExp = document.getElementById('dashExpenseDoughnut');
    if (ctxExp) {
      this.charts.expenseDoughnut = new Chart(ctxExp, {
        type: 'doughnut',
        data: {
          labels: expEntries.length ? expEntries.map(([k]) => k) : ['No Expenses'],
          datasets: [{
            data: expEntries.length ? expEntries.map(([, v]) => v) : [1],
            backgroundColor: ['#0284c7', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#14b8a6'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } }
          }
        }
      });
    }
  }
};

window.DashboardModule = DashboardModule;
