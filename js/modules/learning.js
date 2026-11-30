/**
 * Module 11 - Learning & Business Knowledge Vault
 * (Business Books, Marketing, Sales, Skills)
 */

const LearningModule = {
  render(activeSubCategory = 'All') {
    const data = DB.get();
    let learning = data.learning || [];

    const categories = ['All', 'Business Books', 'Marketing', 'Sales', 'Skills'];

    if (activeSubCategory && activeSubCategory !== 'All') {
      learning = learning.filter(l => l.category.toLowerCase() === activeSubCategory.toLowerCase());
    }

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 text-xs font-bold font-mono">11</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Business Playbook & Knowledge Vault</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">Curated actionable summaries on FMCG distribution, sales strategies & plant testing skills</p>
          </div>
        </div>

        <!-- Sub Tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${categories.map(cat => `
            <button onclick="App.navigate('learning', '${cat}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              (activeSubCategory === cat || (!activeSubCategory && cat === 'All'))
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }">
              ${cat} ${cat === 'All' ? `(${data.learning?.length || 0})` : `(${data.learning?.filter(l => l.category === cat).length || 0})`}
            </button>
          `).join('')}
        </div>

        <!-- Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          ${learning.map(item => `
            <div class="glass-card rounded-2xl p-6 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <span class="text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">${item.category}</span>
                <h3 class="text-lg font-bold text-slate-900 dark:text-white mt-3">${item.title}</h3>

                <!-- Key Takeaways -->
                <div class="mt-4 space-y-2">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-400">Key Principles:</span>
                  <ul class="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    ${(item.keyTakeaways || []).map(t => `
                      <li class="flex items-start gap-2">
                        <i data-lucide="check-circle" class="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5"></i>
                        <span>${t}</span>
                      </li>
                    `).join('')}
                  </ul>
                </div>
              </div>

              <!-- Action Item Box -->
              <div class="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs">
                <span class="font-bold text-blue-900 dark:text-blue-200 block">Dripza Immediate Action Item:</span>
                <p class="text-blue-700 dark:text-blue-300 mt-1">${item.actionItem}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }
};

window.LearningModule = LearningModule;
