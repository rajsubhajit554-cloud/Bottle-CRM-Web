/**
 * Module 07 - Marketing & Outreach Hub
 * (Instagram, Facebook, WhatsApp, Reels Ideas, Advertisement, Sales Scripts)
 */

const MarketingModule = {
  render(activeSubCategory = 'Instagram') {
    const data = DB.get();
    const mkt = data.marketing || {};

    const tabs = ['Instagram', 'Facebook', 'WhatsApp', 'Reels Ideas', 'Advertisement', 'Sales Scripts'];
    const currentTab = tabs.includes(activeSubCategory) ? activeSubCategory : 'Instagram';

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-pink-100 dark:bg-pink-900/60 text-pink-800 dark:text-pink-300 text-xs font-bold font-mono">07</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Marketing, Social Media & Sales Pitch Library</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">Growth campaigns, viral reel scripts, WhatsApp broadcast templates & B2B objection handlers</p>
          </div>
        </div>

        <!-- Sub Tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${tabs.map(tab => `
            <button onclick="App.navigate('marketing', '${tab}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              currentTab === tab
                ? 'bg-pink-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }">
              ${tab}
            </button>
          `).join('')}
        </div>

        <!-- Content Sub views -->
        ${
          currentTab === 'Instagram' ? this.renderInstagram(mkt.instagram || []) :
          currentTab === 'Facebook' ? this.renderFacebook() :
          currentTab === 'WhatsApp' ? this.renderWhatsApp(mkt.whatsappTemplates || []) :
          currentTab === 'Reels Ideas' ? this.renderReels(mkt.reelsIdeas || []) :
          currentTab === 'Advertisement' ? this.renderAdvertisement() :
          this.renderSalesScripts(mkt.salesScripts || [])
        }
      </div>
    `;
  },

  renderInstagram(posts) {
    return `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <i data-lucide="instagram" class="w-5 h-5 text-pink-500"></i> Instagram Content Calendar & Visual Hooks
          </h3>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          ${posts.map(p => `
            <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <div class="flex items-center justify-between">
                  <span class="text-xs px-2 py-0.5 rounded bg-pink-50 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 font-semibold">${p.format}</span>
                  <span class="text-xs text-slate-400 font-medium">${p.status}</span>
                </div>

                <h4 class="text-base font-bold text-slate-900 dark:text-white mt-3 leading-snug">"${p.hook}"</h4>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-2"><strong>Target Angle:</strong> ${p.angle}</p>
              </div>

              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span>${p.engagement || p.date}</span>
                <button onclick="Toast.show('Copied post caption & hashtags!', 'success')" class="text-xs font-semibold text-pink-600 hover:text-pink-700">
                  Copy Caption
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  renderFacebook() {
    return `
      <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-4">
        <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <i data-lucide="facebook" class="w-5 h-5 text-blue-600"></i> Facebook Local Business Community Strategy
        </h3>
        <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Target Kolkata F&B groups, Event Management Associations, and Restaurant Owners networks.
          Promote free custom bottle label samples with minimum order of 50 cases.
        </p>

        <div class="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200 space-y-2">
          <p class="font-bold">Post Template for Kolkata Food & Cafe Groups:</p>
          <p class="italic">"Calling all Cafe & Restaurant Owners in Kolkata! ☕🍽️ Upgrade your dining experience with custom co-branded 500ml pure mineral water bottles with YOUR restaurant logo printed at wholesale factory rates. Zero design fee for first 20 signups! DM us or WhatsApp +91 98765 43210 for a free sample crate."</p>
          <button onclick="Toast.show('Copied Facebook post template!', 'success')" class="px-3 py-1 rounded bg-blue-600 text-white text-xs font-semibold">Copy Post</button>
        </div>
      </div>
    `;
  },

  renderWhatsApp(templates) {
    return `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <i data-lucide="message-circle" class="w-5 h-5 text-emerald-500"></i> High-Converting WhatsApp Broadcast Templates
          </h3>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          ${templates.map(t => `
            <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <h4 class="text-sm font-bold text-slate-900 dark:text-white">${t.title}</h4>
                <div class="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line font-sans leading-relaxed">
                  ${t.template}
                </div>
              </div>

              <div class="flex justify-end">
                <button onclick="navigator.clipboard.writeText(\`${t.template.replace(/`/g, '\\`')}\`); Toast.show('Template copied to clipboard!', 'success')" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i> Copy WhatsApp Template
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  renderReels(reels) {
    return `
      <div class="space-y-4">
        <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <i data-lucide="video" class="w-5 h-5 text-purple-500"></i> Viral Reels & Video Angles
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          ${reels.map(r => `
            <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <div class="flex items-center justify-between">
                  <span class="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300 font-semibold">${r.vibe}</span>
                  <span class="text-xs font-bold text-emerald-600">Virality: ${r.viralityFactor}</span>
                </div>

                <h4 class="text-base font-bold text-slate-900 dark:text-white mt-3">${r.title}</h4>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-2"><strong>Video Hook:</strong> "${r.hook}"</p>
              </div>

              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button onclick="Toast.show('Reel script saved to production shoot queue!', 'success')" class="text-xs font-semibold text-purple-600 hover:text-purple-700">
                  Schedule Shoot
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  renderAdvertisement() {
    return `
      <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-5">
        <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <i data-lucide="target" class="w-5 h-5 text-rose-500"></i> Meta Ads Campaign Target Matrix (Kolkata Radius)
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <h4 class="text-sm font-bold text-slate-900 dark:text-white">1. Cafe & Restaurant Owners</h4>
            <p class="text-xs text-slate-500">Targeting: Business page admins, F&B managers in Salt Lake, New Town, Park Street, South Kolkata (Age 25-55).</p>
            <span class="text-xs font-semibold text-rose-600">Est. CAC: ₹140 / Lead</span>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <h4 class="text-sm font-bold text-slate-900 dark:text-white">2. Wedding & Event Planners</h4>
            <p class="text-xs text-slate-500">Targeting: Newly engaged, Wedding caterers, Event production companies across West Bengal.</p>
            <span class="text-xs font-semibold text-rose-600">Est. CAC: ₹90 / Lead</span>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <h4 class="text-sm font-bold text-slate-900 dark:text-white">3. Corporate 20L Water Jars</h4>
            <p class="text-xs text-slate-500">Targeting: HR managers, Office administrators in Sector 5 IT Hub & Rajarhat.</p>
            <span class="text-xs font-semibold text-rose-600">Est. CAC: ₹210 / Lead</span>
          </div>
        </div>
      </div>
    `;
  },

  renderSalesScripts(scripts) {
    return `
      <div class="space-y-4">
        <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <i data-lucide="phone-call" class="w-5 h-5 text-indigo-500"></i> B2B Sales Calling Scripts & Objection Handlers
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          ${scripts.map(s => `
            <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <span class="text-xs px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300 font-bold">${s.stage}</span>
                <p class="text-xs text-slate-700 dark:text-slate-300 mt-3 leading-relaxed italic bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  "${s.script}"
                </p>
              </div>

              <div class="flex justify-end">
                <button onclick="navigator.clipboard.writeText(\`${s.script.replace(/`/g, '\\`')}\`); Toast.show('Sales script copied!', 'success')" class="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                  Copy Script
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }
};

window.MarketingModule = MarketingModule;
