/**
 * Module 03 - Production Management
 * (Raw Materials, Production Process, Machines, Quality Control, Production Cost)
 */

const ProductionModule = {
  render(activeSubCategory = 'Raw Materials') {
    const data = DB.get();
    const prod = data.production || {};
    const rawMaterials = prod.rawMaterials || [];
    const processes = prod.processes || [];
    const machines = prod.machines || [];
    const qcLogs = prod.qcLogs || [];

    const tabs = ['Raw Materials', 'Production Process', 'Machines', 'Quality Control', 'Production Cost'];
    const currentTab = tabs.includes(activeSubCategory) ? activeSubCategory : 'Raw Materials';

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300 text-xs font-bold font-mono">03</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Plant Operations & Production Control</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">Raw material stock, 6-stage purification process, RFC line & BIS quality logs</p>
          </div>

          <div class="flex items-center gap-3">
            <button onclick="App.openModal('qcModal')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition shadow-sm">
              <i data-lucide="flask-conical" class="w-4 h-4"></i> New QC Batch Entry
            </button>
          </div>
        </div>

        <!-- Sub navigation tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${tabs.map(tab => `
            <button onclick="App.navigate('production', '${tab}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              currentTab === tab
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }">
              ${tab}
            </button>
          `).join('')}
        </div>

        <!-- Sub Tab Content -->
        ${
          currentTab === 'Raw Materials' ? this.renderRawMaterials(rawMaterials) :
          currentTab === 'Production Process' ? this.renderProcess(processes) :
          currentTab === 'Machines' ? this.renderMachines(machines) :
          currentTab === 'Quality Control' ? this.renderQC(qcLogs) :
          this.renderProductionCost()
        }
      </div>
    `;
  },

  renderRawMaterials(items) {
    return `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">Inventory Stock Status (Preforms, Caps, Labels & Minerals)</h3>
          <button onclick="Exporter.toCSV('dripza-raw-materials', DB.get().production.rawMaterials)" class="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1">
            <i data-lucide="download" class="w-3.5 h-3.5"></i> Export CSV
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          ${items.map(item => {
            const isLow = item.stock <= item.reorderLevel;
            const percentage = Math.min(100, Math.round((item.stock / (item.reorderLevel * 2.5)) * 100));

            return `
              <div class="glass-card rounded-2xl p-5 border ${isLow ? 'border-rose-300 dark:border-rose-900/60 bg-rose-50/20' : 'border-slate-200/80 dark:border-slate-700/60'} shadow-sm">
                <div class="flex items-start justify-between">
                  <div>
                    <span class="text-xs font-bold uppercase tracking-wider text-slate-400">${item.supplier}</span>
                    <h4 class="text-base font-bold text-slate-900 dark:text-white mt-0.5">${item.name}</h4>
                  </div>
                  <span class="px-2 py-0.5 rounded text-[11px] font-bold ${
                    isLow ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                  }">
                    ${isLow ? 'LOW STOCK' : 'IN STOCK'}
                  </span>
                </div>

                <div class="mt-4 flex items-baseline justify-between">
                  <span class="text-2xl font-bold text-slate-900 dark:text-white">${Format.number(item.stock)}</span>
                  <span class="text-xs text-slate-500">${item.unit} (Reorder at ${Format.number(item.reorderLevel)})</span>
                </div>

                <!-- Progress Bar -->
                <div class="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-3">
                  <div class="h-full ${isLow ? 'bg-rose-500' : 'bg-teal-500'} transition-all duration-500" style="width: ${percentage}%"></div>
                </div>

                <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                  <span>Unit Rate: <strong>₹${item.unitCost}</strong></span>
                  <button onclick="ProductionModule.quickStockUpdate('${item.id}')" class="text-xs font-semibold text-teal-600 hover:text-teal-700">
                    + Restock
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  renderProcess(processes) {
    return `
      <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-6">
        <div>
          <h3 class="text-lg font-bold text-slate-900 dark:text-white">6-Stage Advanced Purification & Bottling Line (BIS IS:14543)</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Standard Operating Procedure from Raw Borewell Inflow to Sealed Finished Good</p>
        </div>

        <!-- Vertical / Step Flow -->
        <div class="relative border-l-2 border-teal-500 dark:border-teal-600 ml-4 md:ml-6 space-y-8 py-2">
          ${processes.map(p => `
            <div class="relative pl-6 md:pl-8 group">
              <!-- Step Circle Badge -->
              <div class="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold text-sm shadow-md ring-4 ring-white dark:ring-slate-900">
                ${p.step}
              </div>

              <div class="glass-card p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/60">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h4 class="text-base font-bold text-slate-900 dark:text-white">${p.name}</h4>
                  <span class="text-xs font-mono font-semibold px-2.5 py-0.5 rounded bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 w-fit">${p.duration}</span>
                </div>
                <p class="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">${p.desc}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  renderMachines(machines) {
    return `
      <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-4">
        <h3 class="text-base font-bold text-slate-900 dark:text-white">Machinery Health & Preventive Maintenance Log</h3>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                <th class="pb-3">Machine / Unit</th>
                <th class="pb-3">Rated Capacity</th>
                <th class="pb-3">Plant Status</th>
                <th class="pb-3">Next Service Due</th>
                <th class="pb-3">Assigned Operator</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${machines.map(m => `
                <tr class="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td class="py-3 font-semibold text-slate-900 dark:text-white">${m.name}</td>
                  <td class="py-3 text-xs font-mono text-slate-700 dark:text-slate-300">${m.capacity}</td>
                  <td class="py-3">
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> ${m.status}
                    </span>
                  </td>
                  <td class="py-3 text-xs text-slate-600 dark:text-slate-400 font-medium">${Format.date(m.nextService)}</td>
                  <td class="py-3 text-xs font-medium text-slate-800 dark:text-slate-200">${m.operator}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderQC(logs) {
    return `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Daily Laboratory Quality Control (QC) Register</h3>
            <p class="text-xs text-slate-500">Every batch is tested for TDS (80-120), pH (6.5-8.5), Ozone & Microbiological purity</p>
          </div>
          <button onclick="App.openModal('qcModal')" class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">
            + Add Lab Record
          </button>
        </div>

        <div class="overflow-x-auto glass-panel rounded-2xl p-5 shadow-sm border border-slate-200/80 dark:border-slate-700/60">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 uppercase">
                <th class="pb-3">Date & Time</th>
                <th class="pb-3">Batch Number</th>
                <th class="pb-3">TDS (ppm)</th>
                <th class="pb-3">pH Level</th>
                <th class="pb-3">Ozone (mg/L)</th>
                <th class="pb-3">Microbial / Coliform</th>
                <th class="pb-3">Test Status</th>
                <th class="pb-3">Chemist</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              ${logs.map(log => `
                <tr class="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td class="py-3 font-medium text-slate-600 dark:text-slate-400">${log.date}</td>
                  <td class="py-3 font-mono font-bold text-teal-600 dark:text-teal-400">${log.batchNo}</td>
                  <td class="py-3 font-semibold text-slate-900 dark:text-white">${log.tds} ppm</td>
                  <td class="py-3 font-semibold text-slate-900 dark:text-white">${log.ph}</td>
                  <td class="py-3 text-slate-700 dark:text-slate-300">${log.ozone}</td>
                  <td class="py-3 text-emerald-600 font-medium">${log.coliform}</td>
                  <td class="py-3">
                    <span class="px-2 py-0.5 rounded font-bold text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">${log.status}</span>
                  </td>
                  <td class="py-3 text-slate-500">${log.tester}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderProductionCost() {
    const data = DB.get();
    const c500 = data.finance?.unitCostBreakdown500ml || {};
    const c1L = data.finance?.unitCostBreakdown1L || {};

    return `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- 500ml Breakdown -->
        <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-bold text-slate-900 dark:text-white">500ml Bottle Production Cost Breakdown</h3>
            <span class="text-xs px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300 font-bold">₹${c500.totalCost?.toFixed(2)} / unit</span>
          </div>

          <div class="space-y-2 text-xs">
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">PET Preform (13.5g):</span><span class="font-bold">₹${c500.preform?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">Tamper Evident Cap (28mm):</span><span class="font-bold">₹${c500.cap?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">BOPP Pearlised Label:</span><span class="font-bold">₹${c500.label?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">Water Treatment & Power:</span><span class="font-bold">₹${c500.waterAndElectricity?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">Shrink Film Packaging:</span><span class="font-bold">₹${c500.shrinkPackaging?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">Labor & Plant Overhead:</span><span class="font-bold">₹${c500.laborAndOverhead?.toFixed(2)}</span></div>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
            <div>
              <p class="text-slate-400">Wholesale Price: <strong>₹${c500.sellingWholesale?.toFixed(2)}</strong></p>
              <p class="text-slate-400 mt-0.5">Retail MRP: <strong>₹${c500.retailMRP?.toFixed(2)}</strong></p>
            </div>
            <div class="text-right">
              <span class="text-[10px] text-emerald-600 font-bold block uppercase">Net Margin</span>
              <span class="text-lg font-bold text-emerald-600">${c500.marginPercent}% (₹${c500.profitPerBottle}/btl)</span>
            </div>
          </div>
        </div>

        <!-- 1 Liter Breakdown -->
        <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-bold text-slate-900 dark:text-white">1000ml Bottle Production Cost Breakdown</h3>
            <span class="text-xs px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300 font-bold">₹${c1L.totalCost?.toFixed(2)} / unit</span>
          </div>

          <div class="space-y-2 text-xs">
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">PET Preform (21g):</span><span class="font-bold">₹${c1L.preform?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">Tamper Evident Cap (28mm):</span><span class="font-bold">₹${c1L.cap?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">BOPP Pearlised Label:</span><span class="font-bold">₹${c1L.label?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">Water Treatment & Power:</span><span class="font-bold">₹${c1L.waterAndElectricity?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">Shrink Film Packaging:</span><span class="font-bold">₹${c1L.shrinkPackaging?.toFixed(2)}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800"><span class="text-slate-500">Labor & Plant Overhead:</span><span class="font-bold">₹${c1L.laborAndOverhead?.toFixed(2)}</span></div>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
            <div>
              <p class="text-slate-400">Wholesale Price: <strong>₹${c1L.sellingWholesale?.toFixed(2)}</strong></p>
              <p class="text-slate-400 mt-0.5">Retail MRP: <strong>₹${c1L.retailMRP?.toFixed(2)}</strong></p>
            </div>
            <div class="text-right">
              <span class="text-[10px] text-emerald-600 font-bold block uppercase">Net Margin</span>
              <span class="text-lg font-bold text-emerald-600">${c1L.marginPercent}% (₹${c1L.profitPerBottle}/btl)</span>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  quickStockUpdate(id) {
    const qty = prompt("Enter additional stock quantity received:");
    if (qty && !isNaN(qty)) {
      const data = DB.get();
      const item = data.production.rawMaterials.find(x => x.id === id);
      if (item) {
        item.stock += Number(qty);
        DB.save(data);
        Toast.show(`Updated stock for ${item.name}!`, "success");
        App.refreshView();
      }
    }
  }
};

window.ProductionModule = ProductionModule;
