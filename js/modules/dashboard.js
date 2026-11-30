/**
 * Module 00 - Dashboard View
 */

const DashboardModule = {
  render() {
    const data = DB.get();
    const orders = data.orders || [];
    const customers = data.customers || [];
    const rm = data.production?.rawMaterials || [];
    const qc = data.production?.qcLogs || [];

    // Calculate KPI metrics
    const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.price?.total) || Number(o.totalAmount) || 0), 0);
    const pendingOrdersCount = orders.filter(o => o.status === 'Pending' || o.status === 'In-Production').length;
    const activeCustomersCount = customers.length;
    const lowStockItems = rm.filter(item => item.stock <= item.reorderLevel);

    return `
      <div class="space-y-6">
        <!-- Welcome & Quick Status Header -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-sky-600 via-sky-500 to-cyan-500 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
          <div class="relative z-10">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold uppercase tracking-wider mb-2">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Plant Operational • Shift 1 Active
            </div>
            <h1 class="text-2xl md:text-3xl font-bold tracking-tight">DRIPZA WATER Operations Dashboard</h1>
            <p class="text-sky-100 text-sm mt-1">Packaged Drinking Water (IS:14543) Real-time Business Intelligence Hub</p>
          </div>

          <div class="relative z-10 flex flex-wrap items-center gap-3">
            <button onclick="App.navigate('crm')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-sm transition shadow-sm">
              <i data-lucide="zap" class="w-4 h-4"></i> Sales CRM Suite
            </button>
            <button onclick="App.openModal('orderModal')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-sky-700 font-semibold text-sm hover:bg-sky-50 transition shadow-sm">
              <i data-lucide="plus-circle" class="w-4 h-4"></i> New Order
            </button>
            <button onclick="App.openModal('qcModal')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-700/60 hover:bg-sky-700/80 text-white font-medium text-sm transition border border-white/20">
              <i data-lucide="activity" class="w-4 h-4"></i> Log QC Test
            </button>
          </div>

          <!-- Decorative background water wave svg -->
          <div class="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-12 translate-y-6">
            <svg class="w-72 h-72" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
          </div>
        </div>

        <!-- 4 Core KPI Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <!-- Card 1: Revenue -->
          <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Sales (MTD)</span>
              <div class="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-900/50 flex items-center justify-center text-sky-600 dark:text-sky-400">
                <i data-lucide="indian-rupee" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="mt-3">
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white">${Format.currency(totalRevenue)}</h3>
              <p class="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                <i data-lucide="trending-up" class="w-3.5 h-3.5"></i> +18.4% vs last month
              </p>
            </div>
          </div>

          <!-- Card 2: Active Orders -->
          <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Active Orders</span>
              <div class="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <i data-lucide="package" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="mt-3">
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white">${pendingOrdersCount} Orders</h3>
              <p class="text-xs text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1 font-medium">
                <i data-lucide="clock" class="w-3.5 h-3.5"></i> In production & pending dispatch
              </p>
            </div>
          </div>

          <!-- Card 3: B2B Clients -->
          <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Client Outlets</span>
              <div class="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <i data-lucide="store" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="mt-3">
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white">${activeCustomersCount} Outlets</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                <span class="inline-block w-2 h-2 rounded-full bg-emerald-500"></span> Cafes, Restos & Sweets
              </p>
            </div>
          </div>

          <!-- Card 4: Water Quality & TDS -->
          <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Latest QC Batch</span>
              <div class="w-9 h-9 rounded-xl bg-teal-100 dark:bg-teal-900/50 flex items-center justify-center text-teal-600 dark:text-teal-400">
                <i data-lucide="droplet" class="w-5 h-5"></i>
              </div>
            </div>
            <div class="mt-3">
              <h3 class="text-2xl font-bold text-slate-900 dark:text-white">${qc[0]?.tds || 92} <span class="text-sm font-normal text-slate-500">ppm TDS</span></h3>
              <p class="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                <i data-lucide="shield-check" class="w-3.5 h-3.5"></i> pH ${qc[0]?.ph || 7.3} • BIS Compliant
              </p>
            </div>
          </div>
        </div>

        <!-- Charts Row -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Main Chart: Bottling Output vs Dispatches -->
          <div class="lg:col-span-2 glass-panel rounded-2xl p-5 shadow-sm">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">Weekly Bottling Output & Dispatch Trends</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">500ml & 1000ml production metrics (Cases)</p>
              </div>
              <span class="text-xs px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 font-medium">This Week</span>
            </div>
            <div class="h-64 w-full">
              <canvas id="productionTrendChart"></canvas>
            </div>
          </div>

          <!-- Customer Segment Pie Chart -->
          <div class="glass-panel rounded-2xl p-5 shadow-sm">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">Revenue by Segment</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">Client categories share</p>
              </div>
            </div>
            <div class="h-64 w-full flex items-center justify-center">
              <canvas id="segmentPieChart"></canvas>
            </div>
          </div>
        </div>

        <!-- Recent Orders & Inventory Alerts Row -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Recent Orders Table (2 cols) -->
          <div class="lg:col-span-2 glass-panel rounded-2xl p-5 shadow-sm">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white">Recent Orders Pipeline</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">Real-time status of wholesale customer dispatches</p>
              </div>
              <button onclick="App.navigate('orders')" class="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1">
                View All <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
              </button>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead>
                  <tr class="border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                    <th class="pb-3">Order ID</th>
                    <th class="pb-3">Client</th>
                    <th class="pb-3">Product</th>
                    <th class="pb-3">Quantity</th>
                    <th class="pb-3">Amount</th>
                    <th class="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  ${orders.slice(0, 5).map(order => {
                    const custName = order.customer || order.customerName || 'ABC Restaurant';
                    const prod = order.order?.product || order.product || '500ml';
                    const qty = order.order?.quantity || order.bottles || '';
                    const total = order.price?.total !== undefined ? order.price.total : order.totalAmount;
                    const statusEmoji = order.status === 'Completed' ? '🟢' : order.status === 'In-Production' ? '🔵' : '🟡';

                    return `
                      <tr class="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                        <td class="py-3 font-mono font-medium text-xs text-sky-600 dark:text-sky-400">${order.id}</td>
                        <td class="py-3 font-medium text-slate-900 dark:text-white">${custName}</td>
                        <td class="py-3 text-xs text-slate-600 dark:text-slate-300">${prod}</td>
                        <td class="py-3 font-medium text-slate-800 dark:text-slate-200">${qty} btls</td>
                        <td class="py-3 font-semibold text-slate-900 dark:text-white">${Format.currency(total)}</td>
                        <td class="py-3">
                          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            order.status === 'Completed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300' :
                            order.status === 'In-Production' ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300' :
                            'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                          }">
                            ${statusEmoji} ${order.status}
                          </span>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Quick Plant Status & Alerts (1 col) -->
          <div class="glass-panel rounded-2xl p-5 shadow-sm space-y-4">
            <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i data-lucide="bell" class="w-4 h-4 text-sky-500"></i> Plant Alerts & Tasks
            </h3>

            <!-- Alert items -->
            <div class="space-y-3">
              <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/50 flex gap-3">
                <i data-lucide="check-circle" class="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"></i>
                <div>
                  <h4 class="text-xs font-bold text-emerald-900 dark:text-emerald-200">BIS IS:14543 Batch Sample</h4>
                  <p class="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">Today's microbiological & physical test passed. Certificate stored.</p>
                </div>
              </div>

              <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 flex gap-3">
                <i data-lucide="wrench" class="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"></i>
                <div>
                  <h4 class="text-xs font-bold text-amber-900 dark:text-amber-200">RFC Machine Greasing Due</h4>
                  <p class="text-xs text-amber-700 dark:text-amber-400 mt-0.5">Scheduled preventive maintenance in 14 days.</p>
                </div>
              </div>

              <div class="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/50 flex gap-3">
                <i data-lucide="sparkles" class="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5"></i>
                <div>
                  <h4 class="text-xs font-bold text-sky-900 dark:text-sky-200">Custom Label Request</h4>
                  <p class="text-xs text-sky-700 dark:text-sky-400 mt-0.5">The Blue Bean Cafe requested co-branded gold trim label update.</p>
                </div>
              </div>
            </div>

            <!-- Quick Module Shortcuts -->
            <div class="pt-2 border-t border-slate-200 dark:border-slate-700">
              <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">Operations Quick Jump</span>
              <div class="grid grid-cols-2 gap-2">
                <button onclick="App.navigate('production', 'Quality Control')" class="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition">
                  <i data-lucide="clipboard-check" class="w-4 h-4 text-teal-500"></i> QC Test Log
                </button>
                <button onclick="App.navigate('finance', 'Product Cost')" class="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition">
                  <i data-lucide="calculator" class="w-4 h-4 text-sky-500"></i> Cost Calc
                </button>
                <button onclick="App.navigate('marketing', 'WhatsApp')" class="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition">
                  <i data-lucide="message-square" class="w-4 h-4 text-emerald-500"></i> Sales Pitch
                </button>
                <button onclick="App.navigate('legal')" class="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition">
                  <i data-lucide="file-check-2" class="w-4 h-4 text-indigo-500"></i> Licenses
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  initCharts() {
    // 1. Weekly Production & Dispatch Bar Chart
    const ctxProd = document.getElementById('productionTrendChart');
    if (ctxProd && window.Chart) {
      new Chart(ctxProd, {
        type: 'bar',
        data: {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          datasets: [
            {
              label: 'Cases Bottled (Output)',
              data: [180, 220, 260, 210, 290, 310, 140],
              backgroundColor: '#0284c7',
              borderRadius: 6
            },
            {
              label: 'Cases Dispatched',
              data: [150, 190, 240, 200, 270, 295, 120],
              backgroundColor: '#06b6d4',
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'top', labels: { boxWidth: 12, font: { family: 'Plus Jakarta Sans', size: 11 } } }
          },
          scales: {
            y: { grid: { color: 'rgba(156, 163, 175, 0.1)' } },
            x: { grid: { display: false } }
          }
        }
      });
    }

    // 2. Revenue by Segment Doughnut Chart
    const ctxSeg = document.getElementById('segmentPieChart');
    if (ctxSeg && window.Chart) {
      new Chart(ctxSeg, {
        type: 'doughnut',
        data: {
          labels: ['Cafes', 'Restaurants', 'Sweet Shops', 'Banquet & Events'],
          datasets: [{
            data: [35, 40, 15, 10],
            backgroundColor: ['#0284c7', '#06b6d4', '#14b8a6', '#6366f1'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Plus Jakarta Sans', size: 10 } } }
          },
          cutout: '70%'
        }
      });
    }
  }
};

window.DashboardModule = DashboardModule;
