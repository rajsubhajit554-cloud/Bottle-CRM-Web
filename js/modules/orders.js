/**
 * Module 06 - Orders Management & Pipeline
 * Structured according to the standard Order Schema:
 * 
 * # ORDER — [Customer] — [Date]
 * Customer: [[Customer]]
 * ## Order (Product, Quantity, Label, QR)
 * ## Price (Selling Price, Total)
 * ## Status (🟡 Pending / 🔵 In-Production / 🟢 Completed)
 * ## Production (Checklist: Label Design, Label Printing, Bottle Filling, Shrink Wrap, Quality Check, Delivery)
 * ## Payment (Advance, Due)
 * ## Delivery (Date, Location)
 */

const OrdersModule = {
  viewMode: 'cards', // 'cards' | 'markdown' | 'process'

  render(activeSubCategory = 'All') {
    const data = DB.get();
    let orders = data.orders || [];

    const categories = ['All', 'Pending', 'In-Production', 'Completed', 'Order Process'];

    if (activeSubCategory === 'Order Process') {
      return this.renderOrderProcessShell(activeSubCategory);
    }

    if (activeSubCategory && activeSubCategory !== 'All' && activeSubCategory !== 'Pending Orders' && activeSubCategory !== 'Completed Orders') {
      orders = orders.filter(o => o.status.toLowerCase().includes(activeSubCategory.toLowerCase()));
    } else if (activeSubCategory === 'Pending Orders') {
      orders = orders.filter(o => o.status !== 'Completed');
    } else if (activeSubCategory === 'Completed Orders') {
      orders = orders.filter(o => o.status === 'Completed');
    }

    return `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-300 text-xs font-bold font-mono">06</span>
              <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Order Pipeline & Production Tracker</h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-sm mt-1">Standardized B2B Order Lifecycle, Live Production Checklists & Payment Clearance</p>
          </div>

          <div class="flex items-center gap-2.5">
            <!-- View Mode Switcher -->
            <div class="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
              <button onclick="OrdersModule.setViewMode('cards')" class="px-3 py-1.5 rounded-lg font-medium transition ${this.viewMode === 'cards' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}">
                Cards View
              </button>
              <button onclick="OrdersModule.setViewMode('markdown')" class="px-3 py-1.5 rounded-lg font-medium transition ${this.viewMode === 'markdown' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}">
                Markdown Doc View
              </button>
            </div>

            <button onclick="App.openModal('orderModal')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm transition shadow-sm">
              <i data-lucide="plus-circle" class="w-4 h-4"></i> Create Order
            </button>
            <button onclick="OrdersModule.exportAllOrders()" class="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition" title="Export CSV">
              <i data-lucide="download" class="w-4 h-4"></i>
            </button>
          </div>
        </div>

        <!-- Sub Tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${categories.map(cat => {
            const isMatch = (activeSubCategory === 'All' && cat === 'All') ||
                            (activeSubCategory.toLowerCase().startsWith(cat.toLowerCase()));
            return `
              <button onclick="App.navigate('orders', '${cat}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                isMatch
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }">
                ${cat === 'Pending' ? '🟡 Pending' : cat === 'In-Production' ? '🔵 In-Production' : cat === 'Completed' ? '🟢 Completed' : cat}
              </button>
            `;
          }).join('')}
        </div>

        <!-- Content switcher according to viewMode -->
        ${this.viewMode === 'cards' ? this.renderCardsView(orders) : this.renderMarkdownView(orders)}
      </div>
    `;
  },

  setViewMode(mode) {
    this.viewMode = mode;
    App.refreshView();
  },

  renderCardsView(orders) {
    if (!orders.length) {
      return `
        <div class="text-center py-12 glass-panel rounded-2xl">
          <i data-lucide="package" class="w-8 h-8 text-slate-400 mx-auto mb-2"></i>
          <p class="text-sm text-slate-500">No order records found in this view.</p>
        </div>
      `;
    }

    return `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${orders.map(order => {
          const custName = order.customer || order.customerName || 'ABC Restaurant';
          const orderDate = order.orderDate || '01 Oct 2026';
          const prod = order.order?.product || order.product || '500ml';
          const qty = order.order?.quantity || order.bottles || 1000;
          const labelType = order.order?.label || 'Custom';
          const qr = order.order?.qr || 'Yes';
          const price = order.price?.sellingPrice !== undefined ? order.price.sellingPrice : 5.50;
          const total = order.price?.total !== undefined ? order.price.total : (qty * price);
          const advance = order.payment?.advance !== undefined ? order.payment.advance : total;
          const due = order.payment?.due !== undefined ? order.payment.due : 0;
          const delDate = order.delivery?.date || order.deliveryDate || 'Next Day';
          const delLoc = order.delivery?.location || order.deliveryAddress || 'Kolkata';

          const prodChecks = order.production || {
            labelDesign: false,
            labelPrinting: false,
            bottleFilling: false,
            shrinkWrap: false,
            qualityCheck: false,
            delivery: false
          };

          const statusIcon = order.status === 'Completed' ? '🟢' : order.status === 'In-Production' ? '🔵' : '🟡';

          return `
            <div class="glass-card rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between space-y-4 hover:border-sky-300 dark:hover:border-sky-700 transition">
              <div>
                <!-- Heading: # ORDER — ABC Restaurant — Date -->
                <div class="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h2 class="text-base font-black text-slate-900 dark:text-white leading-snug">
                      # ORDER — ${custName} — ${orderDate}
                    </h2>
                    <p class="text-xs text-slate-500 mt-1">
                      Customer: <button onclick="App.navigate('customers', 'All')" class="font-bold text-sky-600 dark:text-sky-400 hover:underline">[[${custName}]]</button>
                    </p>
                  </div>

                  <button onclick="OrdersModule.copyOrderMarkdown('${order.id}')" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-sky-600 transition" title="Copy Raw Markdown Template">
                    <i data-lucide="copy" class="w-4 h-4"></i>
                  </button>
                </div>

                <div class="mt-4 space-y-3 text-xs">
                  
                  <!-- ## Order & ## Price Summary Grid -->
                  <div class="grid grid-cols-2 gap-2">
                    <!-- ## Order -->
                    <div class="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50 space-y-1">
                      <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">## Order</span>
                      <div><strong class="text-slate-500">Product:</strong> <span class="font-semibold text-slate-900 dark:text-white">${prod}</span></div>
                      <div><strong class="text-slate-500">Quantity:</strong> <span class="font-bold text-sky-600 dark:text-sky-400">${qty}</span></div>
                      <div><strong class="text-slate-500">Label:</strong> ${labelType}</div>
                      <div><strong class="text-slate-500">QR:</strong> ${qr}</div>
                    </div>

                    <!-- ## Price -->
                    <div class="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50 space-y-1 flex flex-col justify-between">
                      <div>
                        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">## Price</span>
                        <div><strong class="text-slate-500">Selling Price:</strong> ₹${price.toFixed(2)}</div>
                        <div class="mt-1"><strong class="text-slate-500">Total:</strong> <span class="text-sm font-black text-slate-900 dark:text-white">₹${total.toFixed(2)}</span></div>
                      </div>

                      <!-- ## Status Selector -->
                      <div class="pt-1.5 border-t border-slate-200 dark:border-slate-700">
                        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">## Status</span>
                        <select onchange="OrdersModule.updateStatus('${order.id}', this.value)" class="w-full mt-1 px-2 py-1 rounded-lg text-xs font-bold ${
                          order.status === 'Completed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300' :
                          order.status === 'In-Production' ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300' :
                          'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                        }">
                          <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>🟡 Pending</option>
                          <option value="In-Production" ${order.status === 'In-Production' ? 'selected' : ''}>🔵 In-Production</option>
                          <option value="Completed" ${order.status === 'Completed' ? 'selected' : ''}>🟢 Completed</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <!-- ## Production Checklist (Clickable!) -->
                  <div class="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50 space-y-2">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400 block">## Production Checklist</span>
                    <div class="grid grid-cols-2 gap-2 text-xs">
                      <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" onchange="OrdersModule.toggleProdCheck('${order.id}', 'labelDesign', this.checked)" ${prodChecks.labelDesign ? 'checked' : ''} class="w-3.5 h-3.5 text-sky-600 rounded">
                        <span class="${prodChecks.labelDesign ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}">Label Design</span>
                      </label>

                      <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" onchange="OrdersModule.toggleProdCheck('${order.id}', 'labelPrinting', this.checked)" ${prodChecks.labelPrinting ? 'checked' : ''} class="w-3.5 h-3.5 text-sky-600 rounded">
                        <span class="${prodChecks.labelPrinting ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}">Label Printing</span>
                      </label>

                      <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" onchange="OrdersModule.toggleProdCheck('${order.id}', 'bottleFilling', this.checked)" ${prodChecks.bottleFilling ? 'checked' : ''} class="w-3.5 h-3.5 text-sky-600 rounded">
                        <span class="${prodChecks.bottleFilling ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}">Bottle Filling</span>
                      </label>

                      <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" onchange="OrdersModule.toggleProdCheck('${order.id}', 'shrinkWrap', this.checked)" ${prodChecks.shrinkWrap ? 'checked' : ''} class="w-3.5 h-3.5 text-sky-600 rounded">
                        <span class="${prodChecks.shrinkWrap ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}">Shrink Wrap</span>
                      </label>

                      <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" onchange="OrdersModule.toggleProdCheck('${order.id}', 'qualityCheck', this.checked)" ${prodChecks.qualityCheck ? 'checked' : ''} class="w-3.5 h-3.5 text-sky-600 rounded">
                        <span class="${prodChecks.qualityCheck ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}">Quality Check</span>
                      </label>

                      <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" onchange="OrdersModule.toggleProdCheck('${order.id}', 'delivery', this.checked)" ${prodChecks.delivery ? 'checked' : ''} class="w-3.5 h-3.5 text-sky-600 rounded">
                        <span class="${prodChecks.delivery ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}">Delivery</span>
                      </label>
                    </div>
                  </div>

                  <!-- ## Payment & ## Delivery -->
                  <div class="grid grid-cols-2 gap-2">
                    <div class="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50 space-y-1">
                      <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">## Payment</span>
                      <div><strong class="text-slate-500">Advance:</strong> <span class="font-medium text-emerald-600">₹${advance.toFixed(2)}</span></div>
                      <div><strong class="text-slate-500">Due:</strong> <span class="font-bold ${due > 0 ? 'text-amber-600' : 'text-emerald-600'}">₹${due.toFixed(2)}</span></div>
                    </div>

                    <div class="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50 space-y-1">
                      <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">## Delivery</span>
                      <div><strong class="text-slate-500">Date:</strong> ${delDate}</div>
                      <div class="line-clamp-1" title="${delLoc}"><strong class="text-slate-500">Location:</strong> ${delLoc}</div>
                    </div>
                  </div>

                </div>
              </div>

              <!-- Action Footer -->
              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div class="flex items-center gap-1.5">
                  <button onclick="OrdersModule.printTaxInvoice('${order.id}')" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1">
                    <i data-lucide="printer" class="w-3.5 h-3.5"></i> Print Invoice
                  </button>
                  <button onclick="OrdersModule.deleteOrder('${order.id}')" class="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600" title="Delete Order">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>

                <span class="text-[11px] font-mono text-slate-400 font-medium">${order.id}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  renderMarkdownView(orders) {
    return `
      <div class="space-y-6">
        ${orders.map(order => {
          const mdText = this.generateMarkdown(order);
          return `
            <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 relative group">
              <div class="absolute top-4 right-4 flex items-center gap-2">
                <button onclick="navigator.clipboard.writeText(\`${mdText.replace(/`/g, '\\`').replace(/\\/g, '\\\\')}\`); Toast.show('Order Markdown copied to clipboard!', 'success')" class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 text-slate-700 dark:text-slate-200 hover:text-sky-600 text-xs font-semibold flex items-center gap-1.5 transition border border-slate-200 dark:border-slate-700">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i> Copy Markdown
                </button>
              </div>
              <pre class="font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto selection:bg-sky-100">${mdText}</pre>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  generateMarkdown(order) {
    const custName = order.customer || order.customerName || 'ABC Restaurant';
    const orderDate = order.orderDate || '01 Oct 2026';
    const prod = order.order?.product || order.product || '500ml';
    const qty = order.order?.quantity || order.bottles || 1000;
    const labelType = order.order?.label || 'Custom';
    const qr = order.order?.qr || 'Yes';
    const price = order.price?.sellingPrice !== undefined ? order.price.sellingPrice : 7;
    const total = order.price?.total !== undefined ? order.price.total : (qty * price);
    const statusEmoji = order.status === 'Completed' ? '🟢 Completed' : order.status === 'In-Production' ? '🔵 In-Production' : '🟡 Pending';
    const advance = order.payment?.advance !== undefined ? `₹${order.payment.advance}` : '₹__';
    const due = order.payment?.due !== undefined ? `₹${order.payment.due}` : '₹__';
    const delDate = order.delivery?.date || order.deliveryDate || '';
    const delLoc = order.delivery?.location || order.deliveryAddress || '';

    const prodChecks = order.production || {};

    return `# ORDER — ${custName} — ${orderDate}

Customer: [[${custName}]]

## Order

Product: ${prod}
Quantity: ${qty}
Label: ${labelType}
QR: ${qr}

## Price

Selling Price: ₹${price}
Total: ₹${total}

## Status

${statusEmoji}

## Production

[${prodChecks.labelDesign ? 'x' : ' '}] Label Design
[${prodChecks.labelPrinting ? 'x' : ' '}] Label Printing
[${prodChecks.bottleFilling ? 'x' : ' '}] Bottle Filling
[${prodChecks.shrinkWrap ? 'x' : ' '}] Shrink Wrap
[${prodChecks.qualityCheck ? 'x' : ' '}] Quality Check
[${prodChecks.delivery ? 'x' : ' '}] Delivery

## Payment

Advance: ${advance}
Due: ${due}

## Delivery

Date: ${delDate}
Location: ${delLoc}`.trim();
  },

  copyOrderMarkdown(id) {
    const data = DB.get();
    const order = data.orders.find(o => o.id === id);
    if (order) {
      const text = this.generateMarkdown(order);
      navigator.clipboard.writeText(text);
      Toast.show(`Copied Markdown for Order ${order.id}!`, "success");
    }
  },

  toggleProdCheck(orderId, field, value) {
    const data = DB.get();
    const order = data.orders.find(o => o.id === orderId);
    if (order) {
      if (!order.production) order.production = {};
      order.production[field] = value;
      DB.save(data);
      Toast.show(`Updated production step: ${field}`, "info", 1500);
    }
  },

  updateStatus(orderId, newStatus) {
    const data = DB.get();
    const order = data.orders.find(o => o.id === orderId);
    if (order) {
      order.status = newStatus;
      if (newStatus === 'Completed' && order.production) {
        order.production.labelDesign = true;
        order.production.labelPrinting = true;
        order.production.bottleFilling = true;
        order.production.shrinkWrap = true;
        order.production.qualityCheck = true;
        order.production.delivery = true;
      }
      DB.save(data);
      Toast.show(`Order status updated to ${newStatus}`, "success");
      App.refreshView();
    }
  },

  deleteOrder(id) {
    if (confirm("Are you sure you want to remove this order?")) {
      DB.deleteItem('orders', id);
      Toast.show("Order deleted successfully", "info");
      App.refreshView();
    }
  },

  renderOrderProcessShell(activeSubCategory) {
    return `
      <div class="space-y-6">
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          ${['All', 'Pending', 'In-Production', 'Completed', 'Order Process'].map(cat => `
            <button onclick="App.navigate('orders', '${cat}')" class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              activeSubCategory === cat ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }">
              ${cat}
            </button>
          `).join('')}
        </div>

        <div class="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 dark:border-slate-700/60 space-y-6">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Dripza 4-Stage Order Lifecycle Workflow</h3>
            <p class="text-xs text-slate-500 mt-1">End-to-end process from Cafe purchase order receipt to invoice clearance</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div class="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-2">
              <span class="w-6 h-6 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-xs">1</span>
              <h4 class="text-sm font-bold text-sky-950 dark:text-sky-200">1. PO Received & Queued</h4>
              <p class="text-xs text-sky-800 dark:text-sky-300">Order logged with SKU, Quantity, Label type & QR requirement.</p>
            </div>

            <div class="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2">
              <span class="w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-xs">2</span>
              <h4 class="text-sm font-bold text-amber-950 dark:text-amber-200">2. Bottling & Packaging</h4>
              <p class="text-xs text-amber-800 dark:text-amber-300">Production line checked for Label Design, Printing, Filling & Shrink Wrap.</p>
            </div>

            <div class="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-2">
              <span class="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">3</span>
              <h4 class="text-sm font-bold text-indigo-950 dark:text-indigo-200">3. QC Check & Loading</h4>
              <p class="text-xs text-indigo-800 dark:text-indigo-300">Daily TDS/pH test verified and Tata Ace van loaded for delivery route.</p>
            </div>

            <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
              <span class="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">4</span>
              <h4 class="text-sm font-bold text-emerald-950 dark:text-emerald-200">4. Delivery & Payment</h4>
              <p class="text-xs text-emerald-800 dark:text-emerald-300">Delivery signed by manager, advance cleared and due balance logged.</p>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  printTaxInvoice(orderId) {
    const data = DB.get();
    const order = data.orders.find(o => o.id === orderId);
    if (!order) return;

    const custName = order.customer || order.customerName || 'ABC Restaurant';
    const orderDate = order.orderDate || '01 Oct 2026';
    const prod = order.order?.product || order.product || '500ml';
    const qty = order.order?.quantity || order.bottles || 1000;
    const price = order.price?.sellingPrice !== undefined ? order.price.sellingPrice : 5.50;
    const total = order.price?.total !== undefined ? order.price.total : (qty * price);
    const advance = order.payment?.advance !== undefined ? order.payment.advance : total;
    const due = order.payment?.due !== undefined ? order.payment.due : 0;
    const delLoc = order.delivery?.location || order.deliveryAddress || 'Kolkata';

    const printWin = window.open('', '_blank', 'width=800,height=900');
    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Tax Invoice - ${order.id} - Dripza Water</title>
        <style>
          body { font-family: sans-serif; padding: 40px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0284c7; padding-bottom: 20px; }
          .logo { font-size: 24px; font-weight: bold; color: #0284c7; }
          .meta { font-size: 12px; margin-top: 5px; color: #64748b; }
          .invoice-title { font-size: 20px; font-weight: bold; text-align: right; }
          .section { margin-top: 25px; }
          .grid { display: flex; justify-content: space-between; }
          .box { font-size: 13px; line-height: 1.6; }
          table { width: 100%; border-collapse: collapse; margin-top: 25px; font-size: 13px; }
          th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
          th { background: #f1f5f9; }
          .total-row { font-weight: bold; font-size: 15px; }
          .footer { margin-top: 40px; font-size: 11px; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 15px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="logo">DRIPZA WATER</div>
            <div class="meta">Packaged Drinking Water (BIS IS:14543)</div>
            <div class="meta">Plot 42, Industrial Growth Center, Kolkata - 700091</div>
            <div class="meta">GSTIN: 19AAACD4928P1Z8 | FSSAI: 12823019000452</div>
          </div>
          <div>
            <div class="invoice-title">TAX INVOICE / CHALLAN</div>
            <div class="meta" style="text-align: right;">Order: <strong># ORDER — ${custName} — ${orderDate}</strong></div>
            <div class="meta" style="text-align: right;">Ref No: <strong>${order.id}</strong></div>
          </div>
        </div>

        <div class="section grid">
          <div class="box">
            <strong>Billed & Shipped To:</strong><br/>
            [[${custName}]]<br/>
            ${delLoc}<br/>
            Payment: Advance ₹${advance} | Due ₹${due}
          </div>
          <div class="box" style="text-align: right;">
            <strong>Plant Batch:</strong><br/>
            Dripza Bottling Line 1<br/>
            BIS CML: CM/L-8400192384<br/>
            Status: ${order.status}
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Description of Goods</th>
              <th>HSN Code</th>
              <th>Quantity</th>
              <th>Selling Price</th>
              <th>Total (INR)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td><strong>Dripza Mineral Water (${prod})</strong><br/><span style="font-size: 11px; color: #64748b;">Label: ${order.order?.label || 'Custom'} | QR: ${order.order?.qr || 'Yes'}</span></td>
              <td>2201</td>
              <td>${qty} Bottles</td>
              <td>₹${price}</td>
              <td><strong>₹${total.toFixed(2)}</strong></td>
            </tr>
            <tr class="total-row">
              <td colspan="5" style="text-align: right;">Grand Total:</td>
              <td>₹${total.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <div class="section" style="font-size: 12px;">
          <strong>Declaration:</strong> Certified that all packaged drinking water conforms strictly to BIS IS:14543 standards.
        </div>

        <div style="margin-top: 60px; display: flex; justify-content: space-between; font-size: 13px;">
          <div>Receiver's Signature</div>
          <div>For DRIPZA WATER<br/><br/><strong>Authorized Signatory</strong></div>
        </div>

        <div class="footer">
          DRIPZA WATER — Direct Dispatch Support: +91 98765 43210
        </div>
      </body>
      </html>
    `);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => printWin.print(), 250);
  },

  exportAllOrders() {
    const data = DB.get();
    const rows = (data.orders || []).map(o => ({
      Title: `# ORDER — ${o.customer || o.customerName} — ${Format.date(o.orderDate || o.rawDate)}`,
      Customer: o.customer || o.customerName,
      Product: o.order?.product || o.product,
      Quantity: o.order?.quantity || o.bottles,
      Label: o.order?.label || 'Custom',
      QR: o.order?.qr || 'Yes',
      SellingPrice: o.price?.sellingPrice || 5.5,
      Total: o.price?.total || o.totalAmount,
      Status: o.status,
      Advance: o.payment?.advance || 0,
      Due: o.payment?.due || 0,
      OrderDate: Format.date(o.orderDate || o.rawDate),
      DeliveryDate: Format.date(o.delivery?.date || o.deliveryDate),
      DeliveryLocation: o.delivery?.location || o.deliveryAddress
    }));
    Exporter.toCSV('dripza-orders-pipeline', rows);
  }
};

window.OrdersModule = OrdersModule;
