/**
 * Module 09 - Legal, Licenses & Statutory Compliance
 * (FSSAI, BIS, GST, Trade License, Documents)
 */

const LegalModule = {
  render(activeSubCategory = 'All') {
    const data = DB.get();
    let licenses = data.legal || [];

    const categories = ['All', 'FSSAI', 'BIS', 'GST', 'Trade License', 'Documents'];

    if (activeSubCategory && activeSubCategory !== 'All' && activeSubCategory !== 'Documents') {
      licenses = licenses.filter(l => l.category.toLowerCase().includes(activeSubCategory.toLowerCase()) || l.name.toLowerCase().includes(activeSubCategory.toLowerCase()));
    }

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-xs font-bold font-mono">09</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Legal, Statutory & BIS Compliance Vault</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">FSSAI food safety, BIS IS:14543 certification, GST returns, Trade license & Pollution NOC</p>
          </div>

          <div class="flex items-center gap-3">
            <button onclick="Toast.show('All certifications are active & up to date!', 'success')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm shadow-sm">
              <i data-lucide="shield-check" class="w-4 h-4"></i> 100% Compliant
            </button>
          </div>
        </div>

        <!-- Sub Tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${categories.map(cat => `
            <button onclick="App.navigate('legal', '${cat}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              (activeSubCategory === cat || (!activeSubCategory && cat === 'All'))
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }">
              ${cat}
            </button>
          `).join('')}
        </div>

        <!-- Licenses Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          ${licenses.map(lic => `
            <div class="glass-card rounded-2xl p-6 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <div class="flex items-start justify-between">
                  <span class="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">${lic.category}</span>
                  <span class="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 font-bold flex items-center gap-1">
                    <i data-lucide="check" class="w-3 h-3"></i> ${lic.status}
                  </span>
                </div>

                <h3 class="text-base font-bold text-slate-900 dark:text-white mt-3">${lic.name}</h3>
                <p class="text-xs font-mono font-bold text-sky-600 dark:text-sky-400 mt-1">Reg / Lic No: ${lic.regNo}</p>
                <p class="text-xs text-slate-500 mt-0.5">${lic.authority}</p>

                <!-- Dates Box -->
                <div class="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span class="text-slate-400 text-[10px] uppercase font-semibold block">Issue Date:</span>
                    <span class="font-medium text-slate-800 dark:text-slate-200">${Format.date(lic.issueDate)}</span>
                  </div>
                  <div>
                    <span class="text-slate-400 text-[10px] uppercase font-semibold block">Valid Upto:</span>
                    <span class="font-medium text-slate-800 dark:text-slate-200">${Format.date(lic.expiryDate)}</span>
                  </div>
                </div>

                <p class="text-xs text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">${lic.notes}</p>
              </div>

              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button onclick="Toast.show('Viewing scanned copy of ${lic.name}...', 'info')" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <i data-lucide="file" class="w-3.5 h-3.5"></i> View Scanned Document
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }
};

window.LegalModule = LegalModule;
