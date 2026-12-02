/**
 * Dripza Water - Main Application Controller & Router
 */

const App = {
  currentModule: 'dashboard',
  currentSubCategory: 'All',

  init() {
    this.initTheme();
    this.initShortcuts();
    this.initEventListeners();
    if (window.CrmModule && typeof window.CrmModule.init === 'function') {
      window.CrmModule.init();
    }
    if (window.lucide) {
      window.lucide.createIcons();
    }
    this.navigateFromHash();

    // Listen to hash changes for browser back/forward buttons
    window.addEventListener('hashchange', () => this.navigateFromHash());

    // Listen to data change events
    window.addEventListener('dripza:datachanged', () => {
      // Don't re-render if user is on ideas notepad or typing in any input/textarea
      if (this.currentModule === 'ideas') {
        return;
      }
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable)) {
        return;
      }
      this.refreshView();
    });
  },

  // Dark / Light Theme Toggle
  initTheme() {
    const isDark = localStorage.getItem('DRIPZA_THEME') === 'dark';
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },

  toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('DRIPZA_THEME', isDark ? 'dark' : 'light');
    Toast.show(`Switched to ${isDark ? 'Dark' : 'Light'} Mode`, 'info');
  },

  // Keyboard Shortcuts (Ctrl+K or Cmd+K for search)
  initShortcuts() {
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        this.openSearch();
      }
      if (e.key === 'Escape') {
        this.closeAllModals();
        this.closeSearch();
      }
    });
  },

  initEventListeners() {
    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');

    if (mobileMenuBtn && sidebar && sidebarOverlay) {
      mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('-translate-x-full');
        sidebarOverlay.classList.toggle('hidden');
      });

      sidebarOverlay.addEventListener('click', () => {
        sidebar.classList.add('-translate-x-full');
        sidebarOverlay.classList.add('hidden');
      });
    }

    // Global search input listener
    const searchInput = document.getElementById('globalSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.renderSearchResults(e.target.value);
      });
    }

    this.initSidebarResize();
  },

  initSidebarResize() {
    const sidebar = document.getElementById('sidebar');
    const handle = document.getElementById('sidebarResizeHandle');
    if (!sidebar || !handle) return;

    const STORAGE_KEY = 'DRIPZA_SIDEBAR_WIDTH';
    const MIN_W = 180;
    const MAX_W = 480;
    const DEFAULT_W = 288;

    const applySavedWidth = () => {
      if (window.innerWidth >= 768) {
        const saved = parseInt(localStorage.getItem(STORAGE_KEY), 10);
        if (saved && saved >= MIN_W && saved <= MAX_W) {
          sidebar.style.width = `${saved}px`;
        }
      } else {
        sidebar.style.width = '';
      }
    };

    applySavedWidth();
    window.addEventListener('resize', applySavedWidth);

    let isResizing = false;

    handle.addEventListener('mousedown', (e) => {
      if (window.innerWidth < 768) return;
      e.preventDefault();
      isResizing = true;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isResizing) return;
      const newWidth = Math.min(MAX_W, Math.max(MIN_W, e.clientX));
      sidebar.style.width = `${newWidth}px`;
    });

    document.addEventListener('mouseup', () => {
      if (!isResizing) return;
      isResizing = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      const currentW = parseInt(sidebar.style.width, 10);
      if (currentW) {
        localStorage.setItem(STORAGE_KEY, String(currentW));
      }
    });

    handle.addEventListener('dblclick', () => {
      if (window.innerWidth < 768) return;
      sidebar.style.width = `${DEFAULT_W}px`;
      localStorage.setItem(STORAGE_KEY, String(DEFAULT_W));
    });
  },

  // Navigation router
  navigate(moduleName, subCategory = 'All') {
    this.currentModule = moduleName;
    this.currentSubCategory = subCategory;

    // Update URL hash
    window.location.hash = `#/${moduleName}${subCategory !== 'All' ? `/${encodeURIComponent(subCategory)}` : ''}`;

    this.renderActiveView();
    this.updateSidebarUI();

    // Close mobile menu if open
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    if (sidebar && sidebarOverlay) {
      sidebar.classList.add('-translate-x-full');
      sidebarOverlay.classList.add('hidden');
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  navigateFromHash() {
    const hash = window.location.hash.replace('#/', '');
    if (!hash) {
      this.navigate('dashboard', 'All');
      return;
    }

    const parts = hash.split('/');
    const moduleName = parts[0] || 'dashboard';
    const subCategory = parts[1] ? decodeURIComponent(parts[1]) : 'All';

    this.currentModule = moduleName;
    this.currentSubCategory = subCategory;

    this.renderActiveView();
    this.updateSidebarUI();
  },

  renderActiveView() {
    const container = document.getElementById('main-view-container');
    if (!container) return;

    document.body.setAttribute('data-module', this.currentModule || 'dashboard');

    let html = '';
    switch (this.currentModule) {
      case 'dashboard':
        html = DashboardModule.render();
        break;
      case 'ideas':
        html = IdeasModule.render(this.currentSubCategory);
        break;
      case 'products':
        html = ProductsModule.render(this.currentSubCategory);
        break;
      case 'production':
        html = ProductionModule.render(this.currentSubCategory);
        break;
      case 'finance':
        html = FinanceModule.render(this.currentSubCategory);
        break;
      case 'crm':
        html = CrmModule.render(this.currentSubCategory);
        break;
      case 'customers':
        html = CustomersModule.render(this.currentSubCategory);
        break;
      case 'orders':
        html = OrdersModule.render(this.currentSubCategory);
        break;
      case 'marketing':
        html = MarketingModule.render(this.currentSubCategory);
        break;
      case 'design':
        html = DesignModule.render(this.currentSubCategory);
        break;
      case 'legal':
        html = LegalModule.render(this.currentSubCategory);
        break;
      case 'suppliers':
        html = SuppliersModule.render(this.currentSubCategory);
        break;
      case 'learning':
        html = LearningModule.render(this.currentSubCategory);
        break;
      default:
        html = DashboardModule.render();
    }

    container.innerHTML = html;

    // Initialize Lucide icons
    if (window.lucide) {
      window.lucide.createIcons();
    }

    // Initialize charts if on dashboard
    if (this.currentModule === 'dashboard') {
      setTimeout(() => DashboardModule.initCharts(), 50);
    }
  },

  refreshView() {
    this.renderActiveView();
  },

  updateSidebarUI() {
    document.querySelectorAll('.nav-item').forEach(item => {
      const targetModule = item.getAttribute('data-module');
      if (targetModule === this.currentModule) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
  },

  toggleSubMenu() {},

  // Global Search Modal
  openSearch() {
    const modal = document.getElementById('searchModal');
    const input = document.getElementById('globalSearchInput');
    if (modal && input) {
      modal.classList.remove('hidden');
      input.value = '';
      input.focus();
      this.renderSearchResults('');
    }
  },

  closeSearch() {
    const modal = document.getElementById('searchModal');
    if (modal) modal.classList.add('hidden');
  },

  renderSearchResults(query) {
    const container = document.getElementById('searchResults');
    if (!container) return;

    if (!query || query.trim() === '') {
      container.innerHTML = `
        <div class="py-8 text-center text-slate-400 text-xs">
          Type to search across all products, orders, ideas, customers, and suppliers...
        </div>
      `;
      return;
    }

    const results = Search.query(query);

    if (results.length === 0) {
      container.innerHTML = `
        <div class="py-8 text-center text-slate-400 text-xs">
          No matching records found for "${query}".
        </div>
      `;
      return;
    }

    container.innerHTML = results.map((r, idx) => `
      <div onclick="App.selectSearchResult(${idx})" class="p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition flex items-start justify-between gap-3">
        <div>
          <span class="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">${r.category}</span>
          <h4 class="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">${r.title}</h4>
          <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">${r.snippet}</p>
        </div>
        <i data-lucide="arrow-right" class="w-4 h-4 text-slate-400 mt-1 shrink-0"></i>
      </div>
    `).join('');

    this.lastSearchResults = results;
    if (window.lucide) window.lucide.createIcons({ root: container });
  },

  selectSearchResult(index) {
    if (this.lastSearchResults && this.lastSearchResults[index]) {
      this.lastSearchResults[index].action();
      this.closeSearch();
    }
  },

  // Generic Modal Management
  openModal(modalId, prefillData = {}) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('hidden');

    // Populate prefill fields if any
    if (modalId === 'orderModal' && prefillData.customerName) {
      const custSelect = document.getElementById('orderCustomerSelect');
      if (custSelect) custSelect.value = prefillData.customerName;
    }
    if (modalId === 'orderModal' && prefillData.product) {
      const prodSelect = document.getElementById('orderProductSelect');
      if (prodSelect) prodSelect.value = prefillData.product;
    }
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('hidden');
  },

  closeAllModals() {
    ['orderModal', 'customerModal', 'ideaModal', 'qcModal', 'expenseModal'].forEach(id => {
      this.closeModal(id);
    });
  },

  // Real-time calculation helpers for Order Modal
  calculateOrderTotal() {
    const qty = Number(document.getElementById('orderQuantityInput')?.value) || 0;
    const price = Number(document.getElementById('orderSellingPriceInput')?.value) || 0;
    const total = qty * price;
    const totalEl = document.getElementById('orderTotalInput');
    if (totalEl) totalEl.value = total;
    this.calculateOrderDue();
  },

  calculateOrderDue() {
    const total = Number(document.getElementById('orderTotalInput')?.value) || 0;
    const advance = Number(document.getElementById('orderAdvanceInput')?.value) || 0;
    const due = Math.max(0, total - advance);
    const dueEl = document.getElementById('orderDueInput');
    if (dueEl) dueEl.value = due;
  },

  // Form Submissions
  submitNewOrder(e) {
    e.preventDefault();
    const customer = document.getElementById('orderCustomerInput').value;
    const dateVal = document.getElementById('orderDateInput').value;
    const product = document.getElementById('orderProductSelect').value;
    const quantity = Number(document.getElementById('orderQuantityInput').value) || 1000;
    const label = document.getElementById('orderLabelSelect').value;
    const qr = document.getElementById('orderQrSelect').value;
    const sellingPrice = Number(document.getElementById('orderSellingPriceInput').value) || 7;
    const total = Number(document.getElementById('orderTotalInput').value) || (quantity * sellingPrice);
    const status = document.getElementById('orderStatusSelect').value;
    const advance = Number(document.getElementById('orderAdvanceInput').value) || 0;
    const due = Number(document.getElementById('orderDueInput').value) || (total - advance);
    const delTargetDate = document.getElementById('orderDeliveryTargetDate').value;
    const delLocation = document.getElementById('orderDeliveryLocationInput').value;

    const formattedOrderDate = Format.date(dateVal || new Date());
    const formattedDelDate = delTargetDate ? Format.date(delTargetDate) : 'Tomorrow';

    const newOrder = {
      id: `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      customer: customer,
      orderDate: formattedOrderDate,
      rawDate: dateVal || new Date().toISOString().split('T')[0],
      order: {
        product: product,
        quantity: quantity,
        label: label,
        qr: qr
      },
      price: {
        sellingPrice: sellingPrice,
        total: total
      },
      status: status,
      production: {
        labelDesign: false,
        labelPrinting: false,
        bottleFilling: false,
        shrinkWrap: false,
        qualityCheck: false,
        delivery: false
      },
      payment: {
        advance: advance,
        due: due
      },
      delivery: {
        date: formattedDelDate,
        location: delLocation
      }
    };

    DB.addItem('orders', newOrder);
    Toast.show(`Order #${newOrder.id} created for [[${customer}]]!`, 'success');
    this.closeModal('orderModal');
    this.navigate('orders', status);
  },

  submitNewCustomer(e) {
    e.preventDefault();
    const name = document.getElementById('custNameInput').value;
    const businessType = document.getElementById('custBusinessInput').value;
    const owner = document.getElementById('custOwnerInput').value;
    const phone = document.getElementById('custPhoneInput').value;
    const whatsapp = document.getElementById('custWhatsAppInput').value || phone;
    const address = document.getElementById('custAddressInput').value;
    const product = document.getElementById('custProductInput').value;
    const expectedQty = document.getElementById('custExpectedQtyInput').value || '500/month';
    const price = Number(document.getElementById('custPriceInput').value) || 5.50;
    const lastOrder = document.getElementById('custLastOrderInput').value || 'Initial Registration';
    const nextOrder = document.getElementById('custNextOrderInput').value || 'To be scheduled';

    const customLabel = document.getElementById('custCustomLabelCheck').checked;
    const qrCode = document.getElementById('custQrCodeCheck').checked;
    const delivery = document.getElementById('custDeliveryCheck').checked;

    const newCust = {
      id: `cust-${Date.now()}`,
      name: name,
      contact: {
        owner: owner,
        phone: phone,
        whatsapp: whatsapp
      },
      location: {
        address: address
      },
      business: {
        type: businessType
      },
      products: {
        item: product,
        expectedQuantity: expectedQty
      },
      pricing: {
        currentPrice: price
      },
      orders: {
        lastOrder: lastOrder,
        nextOrder: nextOrder
      },
      notes: {
        customLabel: customLabel,
        qrCode: qrCode,
        delivery: delivery,
        remarks: "New customer registered via portal"
      },
      rating: 5
    };

    DB.addItem('customers', newCust);
    Toast.show(`Customer #${name} added to CRM with standard schema!`, 'success');
    this.closeModal('customerModal');
    this.navigate('customers', businessType);
  },

  submitNewIdea(e) {
    e.preventDefault();
    const editId = document.getElementById('ideaEditId')?.value;
    const title = document.getElementById('ideaTitleInput').value.trim();
    const category = document.getElementById('ideaCategorySelect').value;
    const priority = document.getElementById('ideaPrioritySelect').value;
    const status = document.getElementById('ideaStatusSelect')?.value || 'Active';
    const tagsRaw = document.getElementById('ideaTagsInput')?.value || '';
    const tags = tagsRaw.split(',').map(t => t.trim()).filter(Boolean);
    const desc = document.getElementById('ideaDescInput').value.trim();

    if (editId) {
      DB.updateItem('ideas', editId, {
        title: title,
        category: category,
        priority: priority,
        status: status,
        tags: tags.length ? tags : ['Growth'],
        description: desc
      });
      Toast.show(`Idea "${title}" updated successfully!`, 'success');
    } else {
      const newIdea = {
        id: `idea-${Date.now()}`,
        title: title,
        category: category,
        description: desc,
        priority: priority,
        impact: 'High',
        status: status,
        tags: tags.length ? tags : ['Growth', 'Strategy'],
        date: new Date().toISOString().split('T')[0]
      };
      DB.addItem('ideas', newIdea);
      Toast.show(`New idea "${title}" saved!`, 'success');
    }

    this.closeModal('ideaModal');
    this.navigate('ideas', category);
  },

  submitNewQC(e) {
    e.preventDefault();
    const tds = Number(document.getElementById('qcTdsInput').value) || 90;
    const ph = Number(document.getElementById('qcPhInput').value) || 7.2;
    const ozone = document.getElementById('qcOzoneInput').value || '0.30 ppm';
    const tester = document.getElementById('qcChemistInput').value || 'Plant QC Incharge';

    const newQC = {
      id: `qc-${Date.now()}`,
      date: new Date().toLocaleString(),
      batchNo: `DRP-${new Date().toISOString().slice(2,10).replace(/-/g,'')}-A`,
      tds: tds,
      ph: ph,
      ozone: ozone,
      coliform: 'Absent (0/250ml)',
      taste: 'Crisp & Clean',
      status: 'PASSED',
      tester: tester
    };

    const data = DB.get();
    if (!data.production) data.production = {};
    if (!data.production.qcLogs) data.production.qcLogs = [];
    data.production.qcLogs.unshift(newQC);
    DB.save(data);

    Toast.show(`Batch ${newQC.batchNo} QC entry logged as PASSED!`, 'success');
    this.closeModal('qcModal');
    this.navigate('production', 'Quality Control');
  },

  submitNewExpense(e) {
    e.preventDefault();
    const title = document.getElementById('expTitleInput').value;
    const category = document.getElementById('expCategorySelect').value;
    const amount = Number(document.getElementById('expAmountInput').value) || 0;

    const newExp = {
      id: `exp-${Date.now()}`,
      title: title,
      amount: amount,
      category: category,
      date: new Date().toISOString().split('T')[0],
      status: 'Paid'
    };

    const data = DB.get();
    if (!data.finance) data.finance = {};
    if (!data.finance.monthlyExpenses) data.finance.monthlyExpenses = [];
    data.finance.monthlyExpenses.unshift(newExp);
    DB.save(data);

    Toast.show(`Recorded expense of ${Format.currency(amount)}!`, 'success');
    this.closeModal('expenseModal');
    this.navigate('finance', 'Expenses');
  }
};

window.App = App;

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
