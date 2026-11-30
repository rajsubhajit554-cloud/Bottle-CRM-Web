/**
 * Module 10 - Suppliers & Vendor Directory
 * (Bottle Supplier, Label Supplier, Printing Supplier, Other Suppliers)
 */

const SuppliersModule = {
  render(activeSubCategory = 'All') {
    const data = DB.get();
    let suppliers = data.suppliers || [];

    const categories = ['All', 'Bottle Supplier', 'Label Supplier', 'Printing Supplier', 'Other Suppliers'];

    if (activeSubCategory && activeSubCategory !== 'All') {
      suppliers = suppliers.filter(s => s.category.toLowerCase() === activeSubCategory.toLowerCase());
    }

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300 text-xs font-bold font-mono">10</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Raw Material Suppliers & Vendor Directory</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">Direct factory sourcing for PET preforms, Alaska caps, BOPP rolls & remineralization salts</p>
          </div>

          <div class="flex items-center gap-3">
            <button onclick="Exporter.toCSV('dripza-suppliers-directory', DB.get().suppliers)" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-sm transition">
              <i data-lucide="download" class="w-4 h-4"></i> Export Directory
            </button>
          </div>
        </div>

        <!-- Sub Tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${categories.map(cat => `
            <button onclick="App.navigate('suppliers', '${cat}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              (activeSubCategory === cat || (!activeSubCategory && cat === 'All'))
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }">
              ${cat} ${cat === 'All' ? `(${data.suppliers?.length || 0})` : `(${data.suppliers?.filter(s => s.category === cat).length || 0})`}
            </button>
          `).join('')}
        </div>

        <!-- Suppliers Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          ${suppliers.map(sup => `
            <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <div class="flex items-start justify-between">
                  <span class="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300">${sup.category}</span>
                  <span class="text-xs font-bold text-amber-500 flex items-center gap-1">
                    <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-500"></i> ${sup.rating}
                  </span>
                </div>

                <h3 class="text-base font-bold text-slate-900 dark:text-white mt-2">${sup.name}</h3>
                <p class="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <i data-lucide="map-pin" class="w-3 h-3 text-slate-400"></i> ${sup.location}
                </p>

                <div class="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <p><strong>Supplies:</strong> ${sup.items}</p>
                  <p><strong>Rate Card:</strong> <span class="text-teal-700 dark:text-teal-400 font-bold">${sup.rateCard}</span></p>
                  <p><strong>Contact Person:</strong> ${sup.contactPerson}</p>
                  <p><strong>Payment Terms:</strong> ${sup.paymentTerms}</p>
                </div>
              </div>

              <!-- Footer Contact Buttons -->
              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span class="font-mono text-xs text-slate-600 dark:text-slate-400 font-medium">${sup.phone}</span>
                <div class="flex items-center gap-2">
                  <a href="tel:${sup.phone}" class="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200" title="Call">
                    <i data-lucide="phone" class="w-3.5 h-3.5"></i>
                  </a>
                  <button onclick="SuppliersModule.whatsappVendor('${sup.name}', '${sup.contactPerson}')" class="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1">
                    <i data-lucide="message-square" class="w-3.5 h-3.5"></i> Request Quote
                  </button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  whatsappVendor(vendorName, contact) {
    const text = `নমস্কার ${contact}ji / Sir, I am writing from DRIPZA WATER Bottling Plant. We require fresh dispatch quote and delivery timeline for our upcoming production cycle. Please share latest rate.`;
    navigator.clipboard.writeText(text);
    Toast.show(`Quote request copied for ${vendorName}!`, "success");
  }
};

window.SuppliersModule = SuppliersModule;
