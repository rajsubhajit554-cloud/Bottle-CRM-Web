/**
 * Module 02 - Products View (500ml Bottle, 1L Bottle, Label Designs, Packaging)
 */

const ProductsModule = {
  render(activeSubCategory = 'All') {
    const data = DB.get();
    let products = data.products || [];

    const categories = ['All', '500ml Bottle', '1L Bottle', '250ml Bottle', 'Packaging', 'Label Designs'];

    if (activeSubCategory && activeSubCategory !== 'All' && activeSubCategory !== 'Label Designs') {
      products = products.filter(p => p.type.toLowerCase() === activeSubCategory.toLowerCase());
    }

    const showLabelDesigner = activeSubCategory === 'Label Designs';

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-300 text-xs font-bold font-mono">02</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Product Catalog & Packaging Specifications</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">Standard retail SKUs, custom co-branded bottles & packaging engineering</p>
          </div>

          <div class="flex items-center gap-3">
            <button onclick="ProductsModule.exportSpecs()" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-sm transition">
              <i data-lucide="download" class="w-4 h-4"></i> Export Spec Sheet
            </button>
          </div>
        </div>

        <!-- Filter Sub-Tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${categories.map(cat => `
            <button onclick="App.navigate('products', '${cat}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              (activeSubCategory === cat || (!activeSubCategory && cat === 'All'))
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }">
              ${cat}
            </button>
          `).join('')}
        </div>

        ${showLabelDesigner ? this.renderLabelDesigner() : `
          <!-- Products Grid -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            ${products.map(prod => `
              <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 flex flex-col md:flex-row gap-6">
                <!-- Bottle Visual Representation -->
                <div class="w-full md:w-48 h-56 bg-gradient-to-br from-sky-50 to-cyan-50 dark:from-slate-800 dark:to-slate-900 rounded-xl flex flex-col items-center justify-center p-4 relative overflow-hidden border border-sky-100 dark:border-slate-700 shrink-0">
                  <div class="w-16 h-36 border-2 border-sky-400 dark:border-sky-500 rounded-2xl relative bg-white/60 dark:bg-slate-800/80 backdrop-blur shadow-inner flex flex-col justify-between p-1 items-center">
                    <!-- Cap -->
                    <div class="w-8 h-4 bg-sky-600 rounded-t-sm -mt-2 shadow"></div>
                    <!-- Label Area -->
                    <div class="w-full h-14 bg-gradient-to-r from-sky-500 to-cyan-500 rounded-sm flex flex-col items-center justify-center text-[9px] font-bold text-white shadow">
                      <span>DRIPZA</span>
                      <span class="text-[7px] font-normal opacity-90">${prod.volume}</span>
                    </div>
                    <!-- Base -->
                    <div class="w-12 h-2 bg-sky-200 dark:bg-slate-700 rounded-b"></div>
                  </div>
                  <span class="mt-2 text-xs font-mono font-bold text-sky-700 dark:text-sky-400">${prod.sku}</span>
                </div>

                <!-- Product Details -->
                <div class="flex-1 flex flex-col justify-between">
                  <div>
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">${prod.type}</span>
                      <span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">${prod.status}</span>
                    </div>

                    <h2 class="text-xl font-bold text-slate-900 dark:text-white mt-1">${prod.name}</h2>
                    <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${prod.description}</p>

                    <!-- Pricing Matrix -->
                    <div class="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 my-4 text-center">
                      <div>
                        <span class="text-[10px] uppercase font-semibold text-slate-400 block">Retail MRP</span>
                        <span class="text-base font-bold text-slate-900 dark:text-white">₹${prod.mrp.toFixed(2)}</span>
                      </div>
                      <div>
                        <span class="text-[10px] uppercase font-semibold text-sky-600 dark:text-sky-400 block">Wholesale</span>
                        <span class="text-base font-bold text-sky-600 dark:text-sky-400">₹${prod.wholesalePrice.toFixed(2)}</span>
                      </div>
                      <div>
                        <span class="text-[10px] uppercase font-semibold text-emerald-600 dark:text-emerald-400 block">Cost Price</span>
                        <span class="text-base font-bold text-emerald-600 dark:text-emerald-400">₹${prod.costPrice.toFixed(2)}</span>
                      </div>
                    </div>

                    <!-- Technical Specifications list -->
                    <div class="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <div class="flex justify-between"><span class="text-slate-400">Packaging / Case:</span> <span class="font-medium">${prod.packSize}</span></div>
                      <div class="flex justify-between"><span class="text-slate-400">Preform Weight:</span> <span class="font-medium">${prod.bottleWeight}</span></div>
                      <div class="flex justify-between"><span class="text-slate-400">Neck / Cap:</span> <span class="font-medium">${prod.capType}</span></div>
                      <div class="flex justify-between"><span class="text-slate-400">Label Specification:</span> <span class="font-medium">${prod.labelSpec}</span></div>
                    </div>
                  </div>

                  <div class="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span class="text-xs text-slate-500">Min Order: <strong>${prod.minOrderQty}</strong></span>
                    <button onclick="App.openModal('orderModal', { product: '${prod.name}' })" class="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1">
                      Create Order <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  },

  renderLabelDesigner() {
    return `
      <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60">
        <div class="flex flex-col md:flex-row gap-8 items-start">
          <!-- Live Preview Canvas Simulator -->
          <div class="w-full md:w-1/2 space-y-4">
            <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i data-lucide="eye" class="w-4 h-4 text-sky-500"></i> Live Co-Branded Bottle Preview
            </h3>

            <div class="h-80 w-full rounded-2xl bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 border border-slate-300 dark:border-slate-700 flex items-center justify-center p-6 relative overflow-hidden">
              <div id="previewBottle" class="w-24 h-64 border-4 border-sky-400 rounded-3xl relative bg-white/70 dark:bg-slate-850/80 shadow-2xl flex flex-col justify-between items-center p-2">
                <!-- Cap -->
                <div id="previewCap" class="w-12 h-6 bg-sky-600 rounded-t-md -mt-4 shadow"></div>
                <!-- Co-Branded Label -->
                <div id="previewLabel" class="w-full h-24 bg-gradient-to-r from-sky-600 to-cyan-500 text-white rounded p-1.5 flex flex-col justify-center items-center text-center shadow">
                  <span id="previewLabelLogo" class="text-xs font-black tracking-wider uppercase">DRIPZA</span>
                  <span id="previewLabelClient" class="text-[9px] font-medium bg-black/30 px-1.5 py-0.5 rounded mt-0.5">& The Blue Bean Cafe</span>
                  <span class="text-[7px] opacity-80 mt-1">Packaged Mineral Water • 500ml</span>
                  <span class="text-[6px] opacity-75 font-mono">IS:14543 • FSSAI Lic.</span>
                </div>
                <!-- Base -->
                <div class="w-16 h-4 bg-sky-200 dark:bg-slate-700 rounded-b-lg"></div>
              </div>
            </div>
          </div>

          <!-- Controls Form -->
          <div class="w-full md:w-1/2 space-y-4">
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Custom Label Generator Controls</h3>

            <div class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Partner / Client Outlet Name</label>
                <input id="clientNameInput" oninput="ProductsModule.updateLabelPreview()" type="text" value="The Blue Bean Cafe" class="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:border-sky-500" placeholder="e.g. Saffron Restaurant">
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Bottle Size</label>
                <select id="sizeSelect" class="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white">
                  <option value="500ml">500ml Standard Cafe Edition (195mm x 55mm)</option>
                  <option value="1000ml">1 Liter Fine Dining Edition (235mm x 70mm)</option>
                  <option value="250ml">250ml Wedding & Event Edition (175mm x 45mm)</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Label Theme Style</label>
                <div class="grid grid-cols-3 gap-2">
                  <button type="button" onclick="ProductsModule.setTheme('sky')" class="p-2 rounded-lg bg-sky-500 text-white text-xs font-medium">Sky Blue</button>
                  <button type="button" onclick="ProductsModule.setTheme('gold')" class="p-2 rounded-lg bg-amber-600 text-white text-xs font-medium">Royal Gold</button>
                  <button type="button" onclick="ProductsModule.setTheme('dark')" class="p-2 rounded-lg bg-slate-900 text-white text-xs font-medium">Matte Navy</button>
                </div>
              </div>

              <div class="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-300 space-y-1">
                <p class="font-bold">Printing Standard Compliance:</p>
                <p>• Mandatory IS:14543 ISI Mark + CML Number printed on back</p>
                <p>• Nutritional value, MFD, Batch No, and FSSAI logo automatically incorporated</p>
              </div>

              <button onclick="Toast.show('Label mock saved to designs pipeline!', 'success')" class="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm transition">
                Save & Generate Print Proof
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  updateLabelPreview() {
    const val = document.getElementById('clientNameInput')?.value || '';
    const labelClient = document.getElementById('previewLabelClient');
    if (labelClient) {
      labelClient.innerText = val ? `& ${val}` : '';
    }
  },

  setTheme(theme) {
    const label = document.getElementById('previewLabel');
    const cap = document.getElementById('previewCap');
    if (!label) return;

    if (theme === 'gold') {
      label.className = "w-full h-24 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 text-slate-900 rounded p-1.5 flex flex-col justify-center items-center text-center shadow";
      if (cap) cap.className = "w-12 h-6 bg-amber-600 rounded-t-md -mt-4 shadow";
    } else if (theme === 'dark') {
      label.className = "w-full h-24 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800 text-white rounded p-1.5 flex flex-col justify-center items-center text-center shadow border border-slate-700";
      if (cap) cap.className = "w-12 h-6 bg-slate-900 rounded-t-md -mt-4 shadow";
    } else {
      label.className = "w-full h-24 bg-gradient-to-r from-sky-600 to-cyan-500 text-white rounded p-1.5 flex flex-col justify-center items-center text-center shadow";
      if (cap) cap.className = "w-12 h-6 bg-sky-600 rounded-t-md -mt-4 shadow";
    }
  },

  exportSpecs() {
    const data = DB.get();
    Exporter.toCSV('dripza-product-specifications', data.products);
  }
};

window.ProductsModule = ProductsModule;
