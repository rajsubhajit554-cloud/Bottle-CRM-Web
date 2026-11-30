/**
 * Module 04 - Finance & Profitability Engine
 * (Product Cost, Selling Price, Profit Calculation, Expenses, Investment)
 */

const FinanceModule = {
  render(activeSubCategory = 'Profit Calculation') {
    const data = DB.get();
    const finance = data.finance || {};
    const expenses = finance.monthlyExpenses || [];
    const investments = finance.investments || [];

    const tabs = ['Profit Calculation', 'Product Cost', 'Selling Price', 'Expenses', 'Investment'];
    const currentTab = tabs.includes(activeSubCategory) ? activeSubCategory : 'Profit Calculation';

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold font-mono">04</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Finance, Margins & Investment</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">Real-time unit economics, profit simulation, operational burn & capital ROI</p>
          </div>

          <div class="flex items-center gap-3">
            <button onclick="App.openModal('expenseModal')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-sm">
              <i data-lucide="plus-circle" class="w-4 h-4"></i> Add Expense
            </button>
          </div>
        </div>

        <!-- Sub Tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${tabs.map(tab => `
            <button onclick="App.navigate('finance', '${tab}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              currentTab === tab
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }">
              ${tab}
            </button>
          `).join('')}
        </div>

        <!-- Content switcher -->
        ${
          currentTab === 'Expenses' ? this.renderExpenses(expenses) :
          currentTab === 'Investment' ? this.renderInvestments(investments) :
          this.renderProfitCalculator()
        }
      </div>
    `;
  },

  renderProfitCalculator() {
    return `
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Interactive Cost & Margin Simulator Form -->
        <div class="lg:col-span-2 glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-5">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i data-lucide="sliders" class="w-5 h-5 text-emerald-500"></i> Dynamic Batch Profit & Selling Price Simulator
            </h3>
            <span class="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-medium">Live Simulator</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">PET Preform Cost (₹ / pc)</label>
              <input id="simPreform" oninput="FinanceModule.recalculate()" type="number" step="0.05" value="1.45" class="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold">
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Cap & Seal (₹ / pc)</label>
              <input id="simCap" oninput="FinanceModule.recalculate()" type="number" step="0.02" value="0.38" class="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold">
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">BOPP Pearlised Label (₹ / pc)</label>
              <input id="simLabel" oninput="FinanceModule.recalculate()" type="number" step="0.02" value="0.32" class="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold">
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Water RO, UV & Power (₹ / pc)</label>
              <input id="simPower" oninput="FinanceModule.recalculate()" type="number" step="0.05" value="0.25" class="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold">
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Shrink Film & Packaging (₹ / pc)</label>
              <input id="simPackaging" oninput="FinanceModule.recalculate()" type="number" step="0.05" value="0.30" class="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold">
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Labor & Factory Overhead (₹ / pc)</label>
              <input id="simLabor" oninput="FinanceModule.recalculate()" type="number" step="0.05" value="0.50" class="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold">
            </div>
          </div>

          <div class="pt-4 border-t border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-sky-700 dark:text-sky-300 mb-1">Target Wholesale Selling Price (₹ / bottle)</label>
              <input id="simWholesale" oninput="FinanceModule.recalculate()" type="number" step="0.25" value="5.50" class="w-full px-3 py-2.5 rounded-xl border-2 border-sky-400 dark:border-sky-500 bg-sky-50/50 dark:bg-sky-950/40 text-base font-bold text-sky-900 dark:text-sky-100">
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Monthly Production Volume (Bottles)</label>
              <input id="simVolume" oninput="FinanceModule.recalculate()" type="number" step="1000" value="50000" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-base font-bold">
            </div>
          </div>
        </div>

        <!-- Realtime Result Summary Widget -->
        <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-6">
          <div>
            <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400">Projected Economics</h4>
            
            <div class="mt-4 space-y-4">
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span class="text-xs text-slate-500">Total Net Cost per Bottle:</span>
                <div id="resUnitCost" class="text-2xl font-black text-slate-900 dark:text-white mt-0.5">₹3.20</div>
              </div>

              <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                <span class="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">Net Profit per Bottle:</span>
                <div id="resUnitProfit" class="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">₹2.30 (41.8%)</div>
              </div>

              <div class="p-4 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md">
                <span class="text-xs text-emerald-100 font-medium">Estimated Monthly Net Profit:</span>
                <div id="resMonthlyNet" class="text-3xl font-black mt-1">₹1,15,000</div>
                <span id="resMonthlyRevenue" class="text-xs text-emerald-100 opacity-90 block mt-1">On Total Revenue: ₹2,75,000</span>
              </div>
            </div>
          </div>

          <button onclick="Toast.show('Economics simulation scenario saved!', 'success')" class="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-xs transition">
            Save Scenario to Reports
          </button>
        </div>
      </div>
    `;
  },

  recalculate() {
    const preform = Number(document.getElementById('simPreform')?.value) || 0;
    const cap = Number(document.getElementById('simCap')?.value) || 0;
    const label = Number(document.getElementById('simLabel')?.value) || 0;
    const power = Number(document.getElementById('simPower')?.value) || 0;
    const packaging = Number(document.getElementById('simPackaging')?.value) || 0;
    const labor = Number(document.getElementById('simLabor')?.value) || 0;

    const wholesale = Number(document.getElementById('simWholesale')?.value) || 0;
    const volume = Number(document.getElementById('simVolume')?.value) || 0;

    const unitCost = preform + cap + label + power + packaging + labor;
    const unitProfit = wholesale - unitCost;
    const margin = wholesale > 0 ? ((unitProfit / wholesale) * 100).toFixed(1) : 0;

    const totalRevenue = wholesale * volume;
    const totalNetProfit = unitProfit * volume;

    const resUnitCost = document.getElementById('resUnitCost');
    const resUnitProfit = document.getElementById('resUnitProfit');
    const resMonthlyNet = document.getElementById('resMonthlyNet');
    const resMonthlyRevenue = document.getElementById('resMonthlyRevenue');

    if (resUnitCost) resUnitCost.innerText = `₹${unitCost.toFixed(2)}`;
    if (resUnitProfit) resUnitProfit.innerText = `₹${unitProfit.toFixed(2)} (${margin}%)`;
    if (resMonthlyNet) resMonthlyNet.innerText = Format.currency(totalNetProfit);
    if (resMonthlyRevenue) resMonthlyRevenue.innerText = `On Total Revenue: ${Format.currency(totalRevenue)}`;
  },

  renderExpenses(expenses) {
    const total = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

    return `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Monthly Operational Overheads (OPEX)</h3>
            <p class="text-xs text-slate-500">Total Monthly Fixed & Variable Burn: <strong class="text-slate-900 dark:text-white">${Format.currency(total)}</strong></p>
          </div>
          <button onclick="App.openModal('expenseModal')" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
            + Record Expense
          </button>
        </div>

        <div class="overflow-x-auto glass-panel rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-700/60">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 uppercase">
                <th class="pb-3">Expense Head</th>
                <th class="pb-3">Category</th>
                <th class="pb-3">Date</th>
                <th class="pb-3">Status</th>
                <th class="pb-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              ${expenses.map(e => `
                <tr class="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td class="py-3 font-semibold text-slate-900 dark:text-white">${e.title}</td>
                  <td class="py-3 text-slate-500"><span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">${e.category}</span></td>
                  <td class="py-3 text-slate-500">${Format.date(e.date)}</td>
                  <td class="py-3"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">${e.status}</span></td>
                  <td class="py-3 font-bold text-slate-900 dark:text-white text-right">${Format.currency(e.amount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderInvestments(investments) {
    const totalCapex = investments.reduce((s, i) => s + (Number(i.cost) || 0), 0);

    return `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Capital Expenditure (CAPEX) & Asset ROI Schedule</h3>
            <p class="text-xs text-slate-500">Cumulative Plant & Machinery Investment: <strong class="text-slate-900 dark:text-white">${Format.currency(totalCapex)}</strong></p>
          </div>
        </div>

        <div class="overflow-x-auto glass-panel rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-700/60">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 uppercase">
                <th class="pb-3">Capital Asset</th>
                <th class="pb-3">Acquisition Date</th>
                <th class="pb-3">Depreciation</th>
                <th class="pb-3">Est. Payback Period</th>
                <th class="pb-3 text-right">Asset Cost</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              ${investments.map(inv => `
                <tr class="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td class="py-3 font-semibold text-slate-900 dark:text-white">${inv.asset}</td>
                  <td class="py-3 text-slate-500">${Format.date(inv.date)}</td>
                  <td class="py-3 text-slate-500">${inv.depreciation}</td>
                  <td class="py-3 text-emerald-600 font-semibold">${inv.roiPeriod}</td>
                  <td class="py-3 font-bold text-slate-900 dark:text-white text-right">${Format.currency(inv.cost)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
};

window.FinanceModule = FinanceModule;
