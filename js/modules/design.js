/**
 * Module 08 - Design Studio & Brand Identity
 * (Logo, Bottle Labels, Posters, Festival Designs, Brand Guidelines)
 */

const DesignModule = {
  render(activeSubCategory = 'Brand Guidelines') {
    const data = DB.get();
    const design = data.design || {};

    const tabs = ['Brand Guidelines', 'Logo', 'Bottle Labels', 'Posters', 'Festival Designs'];
    const currentTab = tabs.includes(activeSubCategory) ? activeSubCategory : 'Brand Guidelines';

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-300 text-xs font-bold font-mono">08</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Design Assets & Brand Guidelines</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">Official color swatches, packaging artwork dimensions, Bengali festival creatives & logo files</p>
          </div>
        </div>

        <!-- Sub Tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${tabs.map(tab => `
            <button onclick="App.navigate('design', '${tab}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              currentTab === tab
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }">
              ${tab}
            </button>
          `).join('')}
        </div>

        <!-- Content switcher -->
        ${
          currentTab === 'Logo' ? this.renderLogo() :
          currentTab === 'Bottle Labels' ? this.renderBottleLabels(design.labelTemplates || []) :
          currentTab === 'Festival Designs' ? this.renderFestival(design.festivalCampaigns || []) :
          currentTab === 'Posters' ? this.renderPosters() :
          this.renderBrandGuidelines(design)
        }
      </div>
    `;
  },

  renderBrandGuidelines(design) {
    const colors = design.brandColors || [];
    const typo = design.typography || {};

    return `
      <div class="space-y-6">
        <!-- Color Palette -->
        <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-4">
          <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <i data-lucide="palette" class="w-5 h-5 text-purple-500"></i> Official Brand Color Palette
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            ${colors.map(c => `
              <div class="glass-card rounded-xl p-4 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-3">
                <div class="w-full h-16 rounded-lg shadow-inner border border-black/10" style="background-color: ${c.hex}"></div>
                <div>
                  <h4 class="text-xs font-bold text-slate-900 dark:text-white">${c.name}</h4>
                  <p class="text-[11px] text-slate-500 mt-0.5">${c.usage}</p>
                  <div class="mt-2 flex items-center justify-between">
                    <span class="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">${c.hex}</span>
                    <button onclick="navigator.clipboard.writeText('${c.hex}'); Toast.show('Copied ${c.hex}!', 'success')" class="text-xs text-purple-600 hover:text-purple-700 font-medium">Copy</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Typography & Rules -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-3">
            <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i data-lucide="type" class="w-5 h-5 text-purple-500"></i> Typography Hierarchy
            </h3>
            <div class="space-y-3 text-xs">
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span class="text-slate-400 font-semibold block uppercase text-[10px]">Primary Brand Font:</span>
                <span class="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">${typo.primaryFont || 'Plus Jakarta Sans'}</span>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span class="text-slate-400 font-semibold block uppercase text-[10px]">Bengali Regional Script:</span>
                <span class="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">${typo.bengaliFont || 'Hind Siliguri'}</span>
              </div>
            </div>
          </div>

          <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-3">
            <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i data-lucide="shield-alert" class="w-5 h-5 text-purple-500"></i> Legal Packaging Print Rules
            </h3>
            <div class="text-xs text-slate-600 dark:text-slate-300 space-y-2">
              <p>• BIS ISI mark must have minimum height of 5mm with CM/L number clearly legible below.</p>
              <p>• FSSAI logo height must be at least 3mm with 14-digit license number.</p>
              <p>• Net quantity (500ml / 1000ml) must have minimum letter height of 4mm according to Legal Metrology Packaged Commodity Rules.</p>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  renderLogo() {
    return `
      <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-6">
        <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <i data-lucide="image" class="w-5 h-5 text-purple-500"></i> Official Logo Variations & Vector Downloads
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Dark background variation -->
          <div class="p-8 rounded-2xl bg-slate-950 flex flex-col items-center justify-center text-center space-y-4 shadow-md">
            <div class="flex items-center gap-2">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-cyan-400 flex items-center justify-center text-white font-black text-xl shadow-lg">
                D
              </div>
              <span class="text-2xl font-extrabold tracking-wider text-white">DRIPZA<span class="text-cyan-400">.</span></span>
            </div>
            <p class="text-xs text-slate-400">Pure Packaged Drinking Water</p>
            <button onclick="Toast.show('Downloaded Vector SVG (Dark background)!', 'success')" class="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700">
              Download SVG
            </button>
          </div>

          <!-- Light background variation -->
          <div class="p-8 rounded-2xl bg-white border border-slate-200 flex flex-col items-center justify-center text-center space-y-4 shadow-sm">
            <div class="flex items-center gap-2">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-cyan-500 flex items-center justify-center text-white font-black text-xl shadow-lg">
                D
              </div>
              <span class="text-2xl font-extrabold tracking-wider text-slate-900">DRIPZA<span class="text-sky-600">.</span></span>
            </div>
            <p class="text-xs text-slate-500">Pure Packaged Drinking Water</p>
            <button onclick="Toast.show('Downloaded Vector SVG (Light background)!', 'success')" class="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700">
              Download SVG
            </button>
          </div>
        </div>
      </div>
    `;
  },

  renderBottleLabels(labels) {
    return `
      <div class="space-y-4">
        <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <i data-lucide="tag" class="w-5 h-5 text-purple-500"></i> Label Die-Cut Templates & Printing Specs
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          ${labels.map(l => `
            <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <span class="text-xs px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300 font-bold">${l.status}</span>
                <h4 class="text-base font-bold text-slate-900 dark:text-white mt-2">${l.name}</h4>
                <div class="mt-3 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <p><strong>Die Dimensions:</strong> ${l.dimensions}</p>
                  <p><strong>Material Format:</strong> ${l.format}</p>
                </div>
              </div>

              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button onclick="Toast.show('Opening CorelDraw / AI template package...', 'info')" class="text-xs font-semibold text-purple-600 hover:text-purple-700">
                  Download Template (CDR/AI)
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  renderFestival(festivals) {
    return `
      <div class="space-y-4">
        <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <i data-lucide="sparkles" class="w-5 h-5 text-amber-500"></i> Festive Promotion Campaigns
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          ${festivals.map(f => `
            <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <h4 class="text-sm font-bold text-slate-900 dark:text-white">${f.festival}</h4>
                <p class="text-xs text-amber-700 dark:text-amber-300 font-medium mt-2 italic bg-amber-50 dark:bg-amber-950/50 p-2.5 rounded-xl border border-amber-200 dark:border-amber-800">
                  "${f.theme}"
                </p>
              </div>

              <span class="text-xs text-slate-400 font-medium">${f.status}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  renderPosters() {
    return `
      <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-4">
        <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <i data-lucide="file-text" class="w-5 h-5 text-purple-500"></i> Point-of-Sale (POS) Posters & Acrylic Table Stands
        </h3>
        <p class="text-xs text-slate-600 dark:text-slate-300">
          Ready-to-print A3 & A4 POS posters for restaurant billing counters and cafe dining tables.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex justify-between items-center">
            <div>
              <h4 class="text-xs font-bold text-slate-900 dark:text-white">Cafe Tabletop Acrylic Stand (A5)</h4>
              <p class="text-[11px] text-slate-400 mt-0.5">"Pure mineral refreshment for your palate"</p>
            </div>
            <button onclick="Toast.show('Downloading A5 Stand PDF...', 'success')" class="text-xs font-semibold text-purple-600">Download</button>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex justify-between items-center">
            <div>
              <h4 class="text-xs font-bold text-slate-900 dark:text-white">Retail Shop Chiller Sticker (A3)</h4>
              <p class="text-[11px] text-slate-400 mt-0.5">"Ice Cold Dripza Available Here - ₹10"</p>
            </div>
            <button onclick="Toast.show('Downloading A3 Sticker PDF...', 'success')" class="text-xs font-semibold text-purple-600">Download</button>
          </div>
        </div>
      </div>
    `;
  }
};

window.DesignModule = DesignModule;
