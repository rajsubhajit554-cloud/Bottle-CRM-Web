/**
 * Module: Dripza Water - BottleCRM & Sales Management
 * Integrated full-featured CRM for B2B Customers, Prospects, Birddog Referrers,
 * Follow-up Tracking, Girard's Monthly Ping, Dual-Ledger Hisab/Payments & Geolocation Maps.
 */

const CrmModule = {
  KEY: 'bottlecrm_v3',
  customers: [],
  editingId: null,
  editingBirddogId: null,
  currentTab: 'customers', // 'customers' | 'prospects' | 'birddogs' | 'followup' | 'monthly'
  currentFuFilter: 'all',
  customerViewMode: 'excel', // 'excel' | 'cards'
  customerSortField: 'date',
  customerSortAsc: false,
  customerQuickFilter: 'all',
  customerSearchQuery: '',
  customerFilterType: '',
  customerFilterOrderDate: '',
  prospectSearchQuery: '',
  birddogSearchQuery: '',
  undoStack: [],
  redoStack: [],
  fileHandle: null,
  isDirty: false,
  isWritingFile: false,
  lastAutoSavedAt: null,
  _autoSaveTimer: null,
  pendingFuId: null,
  map: null,
  marker: null,
  selectedAddress: '',

  typeLabel: {
    corporate: 'Corporate',
    wedding: 'Wedding',
    birthday: 'Birthday',
    event: 'Event',
    cafe: 'Cafe',
    restaurant: 'Restaurant',
    sweetshop: 'Sweet Shop',
    grocery: 'Grocery Shop',
    other: 'Other',
    birddog: 'Birddog'
  },

  init() {
    this.load();
    this.initShortcuts();
    this.updateUndoRedoUI();
    if (!window.LocalFileSync) {
      this.initAutoSave();
      this.updateAutoSaveStatusUI();
    }
  },

  /* ── PERSISTENCE & HISTORY ── */
  load() {
    try {
      const stored = localStorage.getItem(this.KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          this.customers = parsed;
          return;
        }
      }
      this.customers = [];
    } catch (e) {
      console.error('Error loading CRM data:', e);
      this.customers = [];
    }
  },

  save() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.customers));
      if (window.LocalFileSync) {
        window.LocalFileSync.notifyDataChanged();
      }
      if (window.FirebaseSync) {
        window.FirebaseSync.saveCrm(this.customers);
      }
      this.isDirty = true;
      if (!window.LocalFileSync && this.fileHandle) {
        this.autoSaveToFile();
      }
    } catch (e) {
      console.error('Error saving CRM data:', e);
    }
  },

  saveStateToHistory() {
    if (this.undoStack.length >= 10) this.undoStack.shift();
    this.undoStack.push(JSON.stringify(this.customers));
    this.redoStack = [];
    this.updateUndoRedoUI();
  },

  undo() {
    if (this.undoStack.length === 0) {
      this.showToast('Nothing to undo', 'info');
      return;
    }
    this.redoStack.push(JSON.stringify(this.customers));
    this.customers = JSON.parse(this.undoStack.pop());
    this.save();
    if (window.GoogleSheetSync) window.GoogleSheetSync.syncAll(this.customers);
    this.refreshActiveTab();
    this.updateUndoRedoUI();
    this.showToast('↩ Undo successful', 'success');
  },

  redo() {
    if (this.redoStack.length === 0) {
      this.showToast('Nothing to redo', 'info');
      return;
    }
    this.undoStack.push(JSON.stringify(this.customers));
    this.customers = JSON.parse(this.redoStack.pop());
    this.save();
    if (window.GoogleSheetSync) window.GoogleSheetSync.syncAll(this.customers);
    this.refreshActiveTab();
    this.updateUndoRedoUI();
    this.showToast('↪ Redo successful', 'success');
  },

  updateUndoRedoUI() {
    const uBtns = document.querySelectorAll('.crm-btn-undo, #crmBtnUndo');
    const rBtns = document.querySelectorAll('.crm-btn-redo, #crmBtnRedo');
    uBtns.forEach(uBtn => {
      uBtn.style.opacity = this.undoStack.length === 0 ? '0.4' : '1';
      uBtn.style.cursor = this.undoStack.length === 0 ? 'default' : 'pointer';
    });
    rBtns.forEach(rBtn => {
      rBtn.style.opacity = this.redoStack.length === 0 ? '0.4' : '1';
      rBtn.style.cursor = this.redoStack.length === 0 ? 'default' : 'pointer';
    });
  },

  initShortcuts() {
    document.addEventListener('keydown', (e) => {
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (isInput) return;

      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        this.undo();
      } else if ((e.ctrlKey && e.key === 'y') || (e.ctrlKey && e.shiftKey && e.key === 'Z')) {
        e.preventDefault();
        this.redo();
      }
    });
  },

  /* ── DEMO DATA SEEDING (10 Demo Customers) ── */
  getDemoData() {
    const today = new Date();
    const fmt = d => d.toISOString().split('T')[0];
    const past = n => { const d = new Date(today); d.setDate(d.getDate() - n); return fmt(d); };
    const future = n => { const d = new Date(today); d.setDate(d.getDate() + n); return fmt(d); };

    return [
      {
        id: 'crm-1',
        name: 'The Blue Bean Cafe',
        company: 'Blue Bean Roasters Pvt Ltd',
        phone: '9830112233',
        type: 'cafe',
        qty: 1200,
        price: 7.5,
        date: past(15),
        deliveredDate: past(13),
        followup: future(2),
        ref: 'Subhasish Ghosh',
        job: 'Park Street, Kolkata, West Bengal',
        personal: 'Manager: Rahul Roy. Prefers deliveries every Tuesday morning.',
        notes: 'Custom Matte Black UV Foil labels with QR verification code.',
        createdAt: past(60),
        status: 'customer',
        payments: [
          { amount: 5000, date: past(14), timestamp: Date.now() - 1200000 },
          { amount: 4000, date: past(5), timestamp: Date.now() - 400000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-2',
        name: 'Saffron Grand Multi-Cuisine',
        company: 'Saffron Hospitality Group',
        phone: '9831223344',
        type: 'restaurant',
        qty: 2500,
        price: 7.0,
        date: past(30),
        deliveredDate: past(28),
        followup: future(5),
        ref: 'Direct Inbound',
        job: 'Sector V, Salt Lake, Kolkata',
        personal: 'Owner: Anirban Sen. Monthly consumption exceeds 3500 bottles.',
        notes: '1L Glass Finish & 500ml regular bottles.',
        createdAt: past(90),
        status: 'customer',
        payments: [
          { amount: 15000, date: past(25), timestamp: Date.now() - 2000000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-3',
        name: 'Mouchak Sweets & Confectionery',
        company: 'Mouchak Sweets Kolkata',
        phone: '9832334455',
        type: 'sweetshop',
        qty: 800,
        price: 8.0,
        date: past(2),
        deliveredDate: past(1),
        followup: past(1),
        ref: 'Ratan da',
        job: 'Golpark, Gariahat, Kolkata',
        personal: 'Proprietor: Debasis Ghosh.',
        notes: '250ml mini table water bottles for counter & dine-in guests.',
        createdAt: past(25),
        status: 'customer',
        payments: [
          { amount: 4000, date: past(2), timestamp: Date.now() - 100000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-4',
        name: 'ITC Royal Luxury Suites',
        company: 'ITC Luxury Hospitality',
        phone: '9830556677',
        type: 'corporate',
        qty: 3500,
        price: 9.0,
        date: past(18),
        deliveredDate: past(16),
        followup: future(4),
        ref: 'Direct Inbound',
        job: 'New Town, Action Area 1, Kolkata',
        personal: 'Procurement Officer: Sandeep Mukherjee.',
        notes: 'Silver Embossed Premium 500ml Luxury Glass Bottle Series.',
        createdAt: past(70),
        status: 'customer',
        payments: [
          { amount: 25000, date: past(15), timestamp: Date.now() - 1500000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-5',
        name: 'Kolkata Biryani House',
        company: 'KBH Foods & Catering',
        phone: '9831998877',
        type: 'restaurant',
        qty: 1800,
        price: 6.5,
        date: past(10),
        deliveredDate: past(9),
        followup: future(6),
        ref: 'Ratan da',
        job: 'Chinar Park, Rajarhat, Kolkata',
        personal: 'Director: Tanmoy Dutta. High dine-in volume.',
        notes: '500ml standard branded bottles for table servings.',
        createdAt: past(45),
        status: 'customer',
        payments: [
          { amount: 11700, date: past(8), timestamp: Date.now() - 700000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-6',
        name: 'Balaram Mullick & Radharaman Mullick',
        company: 'Balaram Sweets Heritage',
        phone: '9832776655',
        type: 'sweetshop',
        qty: 1500,
        price: 8.0,
        date: past(8),
        deliveredDate: past(7),
        followup: future(3),
        ref: 'Subhasish Ghosh',
        job: 'Bhawanipur, South Kolkata',
        personal: 'Store Manager: Pradip Mullick.',
        notes: '250ml & 500ml festival gift packing water bottles.',
        createdAt: past(35),
        status: 'customer',
        payments: [
          { amount: 8000, date: past(6), timestamp: Date.now() - 500000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-7',
        name: 'Flurys Heritage Tearoom',
        company: 'Apeejay Surrendra Park Hotels',
        phone: '9830443322',
        type: 'cafe',
        qty: 900,
        price: 9.5,
        date: past(5),
        deliveredDate: past(4),
        followup: future(8),
        ref: 'Direct Inbound',
        job: 'Park Street, Kolkata',
        personal: 'Operations Head: Neha Kapoor.',
        notes: 'Custom rose-gold luxury labels on 300ml sleek bottles.',
        createdAt: past(50),
        status: 'customer',
        payments: [
          { amount: 8550, date: past(3), timestamp: Date.now() - 250000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-8',
        name: 'Apollo Diagnostics Centre',
        company: 'Apollo Health Care Ltd',
        phone: '9833665544',
        type: 'corporate',
        qty: 2200,
        price: 7.2,
        date: past(12),
        deliveredDate: past(11),
        followup: future(1),
        ref: 'Subhasish Ghosh',
        job: 'Prince Anwar Shah Road, Kolkata',
        personal: 'Admin Officer: Dr. Kaushik Chatterjee.',
        notes: '1L & 500ml mineral water for OPD waiting lounge & doctors.',
        createdAt: past(40),
        status: 'customer',
        payments: [
          { amount: 10000, date: past(10), timestamp: Date.now() - 900000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-9',
        name: 'Mani Square Banquet & Events',
        company: 'Mani Group Hospitality',
        phone: '9831887766',
        type: 'wedding',
        qty: 4000,
        price: 8.0,
        date: past(4),
        deliveredDate: past(3),
        followup: future(9),
        ref: 'Subhasish Ghosh',
        job: 'EM Bypass, Kankurgachi, Kolkata',
        personal: 'Banquet General Manager: Amitav Sen.',
        notes: 'Wedding special personalized couple logo bottles.',
        createdAt: past(30),
        status: 'customer',
        payments: [
          { amount: 20000, date: past(2), timestamp: Date.now() - 150000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-10',
        name: "Gold's Gym Fitness Lounge",
        company: "Gold's Fitness Eastern India",
        phone: '9830221144',
        type: 'other',
        qty: 650,
        price: 8.5,
        date: past(6),
        deliveredDate: past(5),
        followup: future(10),
        ref: 'Direct Inbound',
        job: 'Alipore, Kolkata',
        personal: 'Club Manager: Rakesh Sharma.',
        notes: 'High electrolyte enriched custom sports cap 750ml bottles.',
        createdAt: past(20),
        status: 'customer',
        payments: [
          { amount: 5525, date: past(4), timestamp: Date.now() - 350000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-13',
        name: 'Peter Cat Restaurant & Bar',
        company: 'Peter Cat Hospitality Kolkata',
        phone: '9830881122',
        type: 'restaurant',
        qty: 2800,
        price: 7.5,
        date: past(14),
        deliveredDate: past(13),
        followup: future(4),
        ref: 'Subhasish Ghosh',
        job: 'Park Street, Kolkata',
        personal: 'Manager: Joseph Francis. Chello Kebab signature water pairing.',
        notes: '500ml sleek glass finish table bottles with gold metallic seal.',
        createdAt: past(65),
        status: 'customer',
        payments: [
          { amount: 21000, date: past(12), timestamp: Date.now() - 1100000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-14',
        name: 'Arsalan Biryani & Mughlai',
        company: 'Arsalan Restaurant Chain',
        phone: '9831772233',
        type: 'restaurant',
        qty: 4500,
        price: 6.5,
        date: past(16),
        deliveredDate: past(15),
        followup: future(2),
        ref: 'Direct Inbound',
        job: 'Park Circus 7 Point, Kolkata',
        personal: 'Procurement GM: Tariq Akhtar. Heavy weekend rush order.',
        notes: '500ml custom branded red & gold foil wrap around label.',
        createdAt: past(85),
        status: 'customer',
        payments: [
          { amount: 24000, date: past(14), timestamp: Date.now() - 1300000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-15',
        name: 'Keventers Milkshakes & Cafe',
        company: 'Keventers Kolkata Franchise',
        phone: '9830663344',
        type: 'cafe',
        qty: 1100,
        price: 8.0,
        date: past(7),
        deliveredDate: past(6),
        followup: future(5),
        ref: 'Ratan da',
        job: 'Russell Street, Kolkata',
        personal: 'Franchise Head: Nikhil Khaitan.',
        notes: '300ml retro glass style PET bottles for grab-and-go.',
        createdAt: past(40),
        status: 'customer',
        payments: [
          { amount: 8800, date: past(5), timestamp: Date.now() - 450000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-16',
        name: 'Mocambo Fine Dining & Grill',
        company: 'Mocambo Heritage Group',
        phone: '9832554433',
        type: 'restaurant',
        qty: 1700,
        price: 7.5,
        date: past(9),
        deliveredDate: past(8),
        followup: future(3),
        ref: 'Subhasish Ghosh',
        job: 'Free School Street, Kolkata',
        personal: 'Head Steward: Anthony Gomez. Premium continental setup.',
        notes: '1L Glass Finish & 500ml mineral water bottles.',
        createdAt: past(55),
        status: 'customer',
        payments: [
          { amount: 10000, date: past(7), timestamp: Date.now() - 600000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-17',
        name: 'K.C. Das Sweets (Rossogolla)',
        company: 'K.C. Das Confectioners Pvt Ltd',
        phone: '9831445566',
        type: 'sweetshop',
        qty: 1400,
        price: 8.0,
        date: past(11),
        deliveredDate: past(10),
        followup: future(7),
        ref: 'Direct Inbound',
        job: 'Esplanade, Kolkata',
        personal: 'Executive Director: Dhiman Das.',
        notes: '250ml & 500ml pure mineral water for sweet counters.',
        createdAt: past(75),
        status: 'customer',
        payments: [
          { amount: 11200, date: past(9), timestamp: Date.now() - 800000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-18',
        name: 'Fortis Super Speciality Hospital',
        company: 'Fortis Healthcare India',
        phone: '9830332211',
        type: 'corporate',
        qty: 5000,
        price: 6.8,
        date: past(20),
        deliveredDate: past(18),
        followup: future(1),
        ref: 'Subhasish Ghosh',
        job: 'EM Bypass, Anandapur, Kolkata',
        personal: 'Purchase Manager: Sanjoy Bhattacharya.',
        notes: '1L & 500ml laboratory tested batch certified water bottles.',
        createdAt: past(100),
        status: 'customer',
        payments: [
          { amount: 24000, date: past(17), timestamp: Date.now() - 1600000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-19',
        name: 'P.C. Chandra Garden & Lawns',
        company: 'P.C. Chandra Hospitality',
        phone: '9831119988',
        type: 'wedding',
        qty: 3800,
        price: 8.5,
        date: past(5),
        deliveredDate: past(4),
        followup: future(8),
        ref: 'Subhasish Ghosh',
        job: 'Opp Science City, EM Bypass, Kolkata',
        personal: 'Event Director: Partha Sarathi Roy.',
        notes: 'Personalized wedding embossed gold foil wrap labels.',
        createdAt: past(45),
        status: 'customer',
        payments: [
          { amount: 24000, date: past(3), timestamp: Date.now() - 280000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-20',
        name: 'Cult.fit Fitness & Yoga Club',
        company: 'Curefit Healthcare Pvt Ltd',
        phone: '9832228877',
        type: 'other',
        qty: 950,
        price: 8.5,
        date: past(8),
        deliveredDate: past(7),
        followup: future(11),
        ref: 'Direct Inbound',
        job: 'Ballygunge Circular Road, Kolkata',
        personal: 'Center Manager: Priyanka Sen.',
        notes: '750ml high electrolyte sports cap custom bottles.',
        createdAt: past(35),
        status: 'customer',
        payments: [
          { amount: 8075, date: past(6), timestamp: Date.now() - 520000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-21',
        name: 'Taj Bengal Luxury Suites',
        company: 'Indian Hotels Company Ltd (IHCL)',
        phone: '9830994455',
        type: 'corporate',
        qty: 6000,
        price: 9.5,
        date: past(22),
        deliveredDate: past(20),
        followup: future(4),
        ref: 'Subhasish Ghosh',
        job: 'Alipore, Kolkata',
        personal: 'F&B Director: Rajiv Mehra. VIP Presidential Suite deliveries.',
        notes: 'Premium 500ml custom black-and-gold matte finish bottles.',
        createdAt: past(110),
        status: 'customer',
        payments: [
          { amount: 42000, date: past(19), timestamp: Date.now() - 1700000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-22',
        name: 'Hindustan Sweets & Snacks',
        company: 'Hindustan Confectionery Group',
        phone: '9831557788',
        type: 'sweetshop',
        qty: 1200,
        price: 7.5,
        date: past(3),
        deliveredDate: past(2),
        followup: future(6),
        ref: 'Ratan da',
        job: 'Jadavpur 8B Bus Stand, Kolkata',
        personal: 'Proprietor: Sourav Paul.',
        notes: '250ml mini counter bottles for snack & sweet shoppers.',
        createdAt: past(30),
        status: 'customer',
        payments: [
          { amount: 9000, date: past(1), timestamp: Date.now() - 90000 }
        ],
        manualDues: []
      },
      {
        id: 'crm-11',
        name: 'Royal Bengal Banquet & Lawns',
        company: 'Royal Bengal Hospitality',
        phone: '9833445566',
        type: 'wedding',
        qty: 3000,
        price: 8.5,
        date: future(12),
        deliveredDate: '',
        followup: future(7),
        ref: 'Subhasish Ghosh',
        job: 'EM Bypass, Near Ruby Hospital, Kolkata',
        personal: 'Event Director: Vikramaditya Banerjee. Winter wedding booking pipeline.',
        notes: 'Personalized Groom & Bride name golden embossed labels.',
        createdAt: past(10),
        status: 'prospect',
        payments: [],
        manualDues: []
      },
      {
        id: 'crm-12',
        name: 'Subhasish Ghosh',
        phone: '9834556677',
        type: 'birddog',
        job: 'Catering & Event Decorator Network',
        qty: 6,
        price: 3500,
        date: past(8),
        deliveredDate: '',
        followup: future(6),
        notes: 'Top referral agent for wedding banquets and corporate seminars across North & South 24 Parganas.',
        createdAt: past(120),
        status: 'birddog',
        referrals: [
          { qty: 2, date: past(40), customerId: 'crm-1', timestamp: Date.now() - 3000000 },
          { qty: 1, date: past(10), customerId: 'crm-11', timestamp: Date.now() - 800000 }
        ],
        payments: [
          { amount: 2000, date: past(35), timestamp: Date.now() - 2500000 },
          { amount: 1500, date: past(5), timestamp: Date.now() - 400000 }
        ]
      }
    ];
  },

  /* ── UTILITY HELPERS ── */

  toggleFullscreen(btn) {
    const wrapper = btn ? btn.closest('.b2b-excel-wrapper') : document.querySelector('.b2b-excel-wrapper');
    if (!wrapper) return;
    const isFull = wrapper.classList.toggle('b2b-excel-fullscreen');
    if (btn) {
      btn.innerHTML = isFull ? '🗗' : '⛶';
      btn.title = isFull ? 'Exit Fullscreen (Esc)' : 'Full Screen View';
    }
    if (isFull) {
      const escHandler = (e) => {
        if (e.key === 'Escape' && wrapper.classList.contains('b2b-excel-fullscreen')) {
          wrapper.classList.remove('b2b-excel-fullscreen');
          if (btn) {
            btn.innerHTML = '⛶';
            btn.title = 'Full Screen View';
          }
          document.removeEventListener('keydown', escHandler);
        }
      };
      document.addEventListener('keydown', escHandler);
    }
  },

  /* ── LIVE SEARCH ENGINE (Shop Name, Phone No, Date Only) ── */
  smartMatch(item, rawQuery) {
    if (!rawQuery || !rawQuery.trim()) return true;
    if (!item) return false;

    const q = rawQuery.toLowerCase().trim();
    const tokens = q.split(/[\s,+]+/).filter(Boolean);
    if (!tokens.length) return true;

    const name = String(item.name || item.shopName || item.company || '').toLowerCase();
    const phone = String(item.phone || (item.contact && item.contact.phone) || '').toLowerCase();
    const phoneDigits = phone.replace(/\D/g, '');
    const rawDate = String(item.date || item.orderDate || item.deliveredDate || item.createdAt || item.followup || '').toLowerCase();
    const formattedDate = this.fmtDate(rawDate);

    const target = `${name} ${phone} ${rawDate} ${formattedDate}`;

    return tokens.every(token => {
      const isNum = /^\d+$/.test(token);
      if (isNum && phoneDigits && phoneDigits.includes(token)) return true;
      return target.includes(token);
    });
  },

  getNameForMsg(name) {
    if (!name) return 'Customer';
    const parts = name.trim().split(' ');
    return parts.length <= 1 ? name : parts.slice(0, -1).join(' ');
  },

  initials(name) {
    if (!name) return 'D';
    return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  },

  fmtDate(d) {
    if (!d) return '—';
    try {
      const dateObj = new Date(d);
      if (isNaN(dateObj.getTime())) return d;
      const day = String(dateObj.getDate()).padStart(2, '0');
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const year = dateObj.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return d;
    }
  },

  daysUntil(d) {
    if (!d) return null;
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const x = new Date(d); x.setHours(0, 0, 0, 0);
    return Math.round((x - t) / 86400000);
  },

  fuStatus(d) {
    const n = this.daysUntil(d);
    if (n === null) return 'ok';
    if (n < 0) return 'urgent';
    if (n <= 7) return 'soon';
    return 'ok';
  },

  isOrderDeliveredBlue(c) {
    if (!c || c.status === 'birddog' || c.type === 'birddog') return false;
    return Boolean(c.production && c.production.delivery === true);
  },

  isOrderDueSoon(c) {
    if (!c || !c.deliveredDate || c.status === 'birddog' || c.type === 'birddog') return false;
    if (c.production && c.production.delivery === true) return false;
    const d = this.daysUntil(c.deliveredDate);
    return d !== null && d >= 1 && d <= 3;
  },

  isOrderPendingYellow(c) {
    if (!c || c.status === 'birddog' || c.type === 'birddog') return false;
    if (c.production && c.production.delivery === true) return false;
    if (c.lastDoneDate || c.doneClickedAt || c.lastWaSent || c.waClickedAt) return false;
    if (this.isOrderDueSoon(c)) return false;
    const targetDate = c.deliveredDate || c.date;
    if (!targetDate) return false;
    const d = this.daysUntil(targetDate);
    return d !== null && d >= 0;
  },

  checkAutoAdvance() {
    const today = new Date().toISOString().split('T')[0];
    let changed = false;
    this.customers.forEach(c => {
      if (c.lastWaSent && c.followup === c.lastWaSent && c.lastWaSent < today) {
        const d = new Date(c.lastWaSent);
        d.setMonth(d.getMonth() + 1);
        c.followup = d.toISOString().split('T')[0];
        changed = true;
      }
    });
    if (changed) this.save();
  },

  renderProductionChecklist(c) {
    const prod = c.production || {
      labelDesign: false,
      labelPrinting: false,
      bottleFilling: false,
      shrinkWrap: false,
      qualityCheck: false,
      delivery: false
    };

    const items = [
      { key: 'labelDesign', label: 'Label Design' },
      { key: 'labelPrinting', label: 'Label Printing' },
      { key: 'bottleFilling', label: 'Bottle Filling' },
      { key: 'shrinkWrap', label: 'Shrink Wrap' },
      { key: 'qualityCheck', label: 'Quality Check' },
      { key: 'delivery', label: 'Delivery' }
    ];

    return `
      <div class="p-3 rounded-xl bg-[#0f172a] border border-slate-700/80 shadow-inner space-y-2.5 my-2" onclick="event.stopPropagation();">
        <span class="text-[11px] font-black uppercase tracking-wider text-[#38bdf8] block">
          ## PRODUCTION CHECKLIST
        </span>
        <div class="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          ${items.map(item => {
            const checked = prod[item.key] === true;
            return `
              <label class="flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" onchange="CrmModule.toggleProdCheck('${c.id}', '${item.key}', this.checked)" ${checked ? 'checked' : ''} class="w-4 h-4 rounded text-sky-500 bg-slate-800 border-slate-600 focus:ring-0 cursor-pointer">
                <span class="${checked ? 'line-through text-slate-400 font-normal' : 'text-slate-200 font-medium'} text-[11.5px]">${item.label}</span>
              </label>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  toggleProdCheck(customerId, field, value) {
    const c = this.customers.find(x => x.id === customerId);
    if (c) {
      this.saveStateToHistory();
      if (!c.production) {
        c.production = {
          labelDesign: false,
          labelPrinting: false,
          bottleFilling: false,
          shrinkWrap: false,
          qualityCheck: false,
          delivery: false
        };
      }
      c.production[field] = value;
      this.save();
      this.showToast(`Updated: ${field}`, 'info', 1200);
      this.refreshActiveTab();
      const dd = document.getElementById('crmProdDropdownMenu');
      if (dd && dd.dataset.customerId === String(customerId)) {
        this.renderProdDropdownContent(dd, c);
      }
      if (!document.getElementById('crmDetailModal')?.classList.contains('hidden')) {
        this.showDetail(customerId);
      }
    }
  },

  closeProdDropdown() {
    const existing = document.getElementById('crmProdDropdownMenu');
    if (existing) existing.remove();
  },

  renderProdDropdownContent(menu, c) {
    const prod = c.production || {
      labelDesign: false,
      labelPrinting: false,
      bottleFilling: false,
      shrinkWrap: false,
      qualityCheck: false,
      delivery: false
    };
    const items = [
      { key: 'labelDesign', label: 'Label Design' },
      { key: 'labelPrinting', label: 'Label Printing' },
      { key: 'bottleFilling', label: 'Bottle Filling' },
      { key: 'shrinkWrap', label: 'Shrink Wrap' },
      { key: 'qualityCheck', label: 'Quality Check' },
      { key: 'delivery', label: 'Delivery' }
    ];
    menu.innerHTML = `
      <div class="flex items-center justify-between border-b border-slate-700 pb-1.5 mb-2">
        <span class="text-[10px] font-black uppercase tracking-wider text-sky-400">Production Checklist</span>
        <button type="button" onclick="CrmModule.closeProdDropdown()" class="text-slate-400 hover:text-white text-xs leading-none">✕</button>
      </div>
      <div class="space-y-1.5">
        ${items.map(item => {
          const checked = prod[item.key] === true;
          return `
            <label class="flex items-center gap-2 cursor-pointer select-none py-0.5 hover:bg-slate-800/70 px-1 rounded">
              <input type="checkbox" onchange="CrmModule.toggleProdCheck('${c.id}', '${item.key}', this.checked)" ${checked ? 'checked' : ''} class="w-3.5 h-3.5 rounded text-sky-500 bg-slate-800 border-slate-600 focus:ring-0 cursor-pointer">
              <span class="${checked ? 'line-through text-slate-400 font-normal' : 'text-slate-100 font-medium'} text-xs">${item.label}</span>
            </label>
          `;
        }).join('')}
      </div>
    `;
  },

  toggleProdDropdown(customerId, btnEl) {
    const existing = document.getElementById('crmProdDropdownMenu');
    if (existing && existing.dataset.customerId === String(customerId)) {
      existing.remove();
      return;
    }
    this.closeProdDropdown();
    const c = this.customers.find(x => String(x.id) === String(customerId));
    if (!c || !btnEl) return;

    const menu = document.createElement('div');
    menu.id = 'crmProdDropdownMenu';
    menu.dataset.customerId = String(customerId);
    menu.className = 'fixed z-[100000] w-52 p-3 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl text-left';
    menu.onclick = (e) => e.stopPropagation();
    this.renderProdDropdownContent(menu, c);
    document.body.appendChild(menu);

    const rect = btnEl.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const top = (rect.bottom + menuRect.height + 8 > window.innerHeight)
      ? Math.max(8, rect.top - menuRect.height - 6)
      : rect.bottom + 6;
    const left = Math.min(window.innerWidth - menuRect.width - 8, Math.max(8, rect.right - menuRect.width));
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;

    setTimeout(() => {
      const onDocClick = (ev) => {
        if (!menu.contains(ev.target)) {
          this.closeProdDropdown();
          document.removeEventListener('click', onDocClick);
        }
      };
      document.addEventListener('click', onDocClick);
    }, 0);
  },

  showToast(msg, type = 'info', duration = 2500) {
    const el = document.getElementById('crmToast');
    if (el) {
      el.textContent = msg;
      el.className = 'crm-toast ' + type + ' show';
      setTimeout(() => el.classList.remove('show'), duration);
    } else if (window.Notification && Notification.show) {
      Notification.show(msg, type);
    }
  },

  renderDoneBtn(c, text = "Done ✓") {
    if (!c) return '';
    const waTime = c.waClickedAt || 0;
    const doneTime = c.doneClickedAt || 0;
    const today = new Date().toISOString().split('T')[0];

    if (c.lastDoneDate === today) {
      if (waTime > doneTime) {
        return `<button class="crm-act-btn" style="background:#ffb84d;color:#000;border-color:#ffb84d;" onclick="event.stopPropagation();CrmModule.doneFu('${c.id}')">${text}</button>`;
      } else {
        return `<button class="crm-act-btn" disabled style="opacity:0.4; cursor:not-allowed; border-color:transparent; background:transparent;">${text}</button>`;
      }
    }

    if (c.lastWaSent === today) {
      return `<button class="crm-act-btn" style="background:#ffb84d;color:#000;border-color:#ffb84d;" onclick="event.stopPropagation();CrmModule.doneFu('${c.id}')">${text}</button>`;
    }

    return `<button class="crm-act-btn" onclick="event.stopPropagation();CrmModule.doneFu('${c.id}')">${text}</button>`;
  },

  doneFu(id) {
    this.pendingFuId = id;
    const c = this.customers.find(x => x.id === id);
    if (!c) return;

    const d = new Date(); d.setMonth(d.getMonth() + 1);
    const nextMonth = d.toISOString().split('T')[0];

    const dateInput = document.getElementById('crmNextFuDate');
    if (dateInput) dateInput.value = nextMonth;

    const modal = document.getElementById('crmNextFuModal');
    if (modal) modal.classList.remove('hidden');
  },

  setNextFuDays(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const dateInput = document.getElementById('crmNextFuDate');
    if (dateInput) dateInput.value = d.toISOString().split('T')[0];
  },

  normalizePhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  },

  syncCustomerFollowup(phone, followupDate, extraFields = {}) {
    const targetPhone = this.normalizePhone(phone);
    if (!targetPhone || !followupDate) return;
    this.customers.forEach(item => {
      if (item.status === 'birddog' || item.type === 'birddog') return;
      if (this.normalizePhone(item.phone) === targetPhone) {
        item.followup = followupDate;
        Object.assign(item, extraFields);
      }
    });
  },

  confirmNextFu() {
    if (!this.pendingFuId) return;
    const dateInput = document.getElementById('crmNextFuDate');
    const dateVal = dateInput ? dateInput.value : '';
    if (!dateVal) { alert('Please select a date'); return; }

    const c = this.customers.find(x => x.id === this.pendingFuId);
    if (c) {
      this.saveStateToHistory();
      const todayStr = new Date().toISOString().split('T')[0];
      const nowTs = Date.now();
      c.followup = dateVal;
      c.lastDoneDate = todayStr;
      c.doneClickedAt = nowTs;
      if (c.status !== 'birddog' && c.type !== 'birddog') {
        this.syncCustomerFollowup(c.phone, dateVal, { lastDoneDate: todayStr, doneClickedAt: nowTs });
      }
      if (!c.messageHistory) c.messageHistory = [];
      c.messageHistory.push({
        type: 'followup_done',
        date: new Date().toISOString(),
        nextDate: dateVal,
        label: `Follow-up Completed (Next: ${this.fmtDate(dateVal)})`
      });
      this.save();
      if (window.GoogleSheetSync) window.GoogleSheetSync.upsertCustomer(c);
      this.refreshActiveTab();
      this.showToast('✓ Follow-up date updated', 'success');
    }
    const modal = document.getElementById('crmNextFuModal');
    if (modal) modal.classList.add('hidden');
    this.pendingFuId = null;
  },

  waMsg(id, phone, firstName, customMsgEncoded) {
    const c = this.customers.find(x => x.id === id);
    if (c) {
      this.saveStateToHistory();
      if (!c.messageHistory) c.messageHistory = [];
      c.messageHistory.push(new Date().toISOString());
      const today = new Date().toISOString().split('T')[0];
      c.lastWaSent = today;
      c.waClickedAt = Date.now();
      this.save();
      this.refreshActiveTab();
    }
    let cleanPhone = String(phone || '').replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) cleanPhone = cleanPhone.substring(1);
    if (!cleanPhone.startsWith('91')) cleanPhone = '91' + cleanPhone;
    const msg = customMsgEncoded ? customMsgEncoded : encodeURIComponent(`Kemon achen ${firstName || ''}`);
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
  },

  waFollowUp(id, phone, firstName) {
    const msg = encodeURIComponent(`Hi ${firstName || 'Customer'}, Dripza Water-er delivery ba next batch order niye kono updates lagbe?`);
    this.waMsg(id, phone, firstName, msg);
  },

  /* ── MAIN MODULE RENDER ── */
  render(activeSubTab = 'customers') {
    this.checkAutoAdvance();
    
    // Map subTab parameter
    if (activeSubTab && activeSubTab !== 'All') {
      const lower = activeSubTab.toLowerCase();
      if (lower.includes('prospect')) this.currentTab = 'prospects';
      else if (lower.includes('birddog')) this.currentTab = 'birddogs';
      else if (lower.includes('follow')) this.currentTab = 'followup';
      else if (lower.includes('monthly') || lower.includes('ping')) this.currentTab = 'monthly';
      else this.currentTab = 'customers';
    }

    return `
      <div class="space-y-6">
        <!-- Top Title & Quick Actions Toolbar -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2.5">
              <span class="px-2.5 py-1 rounded-lg bg-lime-500/10 dark:bg-lime-400/20 text-lime-600 dark:text-lime-400 text-xs font-black font-mono border border-lime-500/30">
                05 · SALES CRM
              </span>
              <h1 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                Bottle<span class="text-transparent bg-clip-text bg-gradient-to-r from-lime-500 to-emerald-400">CRM</span>
                <span class="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">v2.4 Pro</span>
              </h1>
            </div>
          </div>
        </div>

        <!-- Live KPI Metric Stats Bar -->
        <div class="crm-stats-grid" id="crmStatsContainer">
          ${this.renderStatsBar()}
        </div>

        <!-- CRM Main Navigation Tabs -->
        <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          <button onclick="CrmModule.switchTab('customers')" class="crm-tab-btn px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${this.currentTab === 'customers' ? 'bg-lime-500 text-slate-950 shadow-md shadow-lime-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}">
            👥 Customers
          </button>
          <button onclick="CrmModule.switchTab('prospects')" class="crm-tab-btn px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${this.currentTab === 'prospects' ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}">
            🎯 Prospects
          </button>
          <button onclick="CrmModule.switchTab('birddogs')" class="crm-tab-btn px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${this.currentTab === 'birddogs' ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}">
            🦅 Birddogs
          </button>
          <button onclick="CrmModule.switchTab('followup')" class="crm-tab-btn px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${this.currentTab === 'followup' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}">
            ⏰ Follow-up Tracker
          </button>
          <button onclick="CrmModule.switchTab('monthly')" class="crm-tab-btn px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${this.currentTab === 'monthly' ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}">
            💬 Monthly Ping (Girard)
          </button>
        </div>

        <!-- Dynamic CRM Active Tab Content -->
        <div id="crmActiveViewContainer">
          ${this.renderActiveTabContent()}
        </div>
      </div>
    `;
  },

  renderStatsBar() {
    const custs = this.customers.filter(c => c.status !== 'prospect' && c.status !== 'birddog');
    const totalCustomers = new Set(custs.map(c => c.phone)).size;
    const totalProspects = this.customers.filter(c => c.status === 'prospect').length;
    const totalBirddogs = this.customers.filter(c => c.status === 'birddog').length;
    const totalFu = this.customers.filter(c => this.fuStatus(c.followup) !== 'ok' && c.status !== 'prospect' && c.status !== 'birddog').length;
    const totalBottles = custs.reduce((s, c) => s + (parseInt(c.qty) || 0), 0);

    return `
      <div class="crm-stat-card">
        <div class="crm-stat-num">${totalCustomers}</div>
        <div class="crm-stat-label">Active Clients</div>
      </div>
      <div class="crm-stat-card">
        <div class="crm-stat-num" style="color:#38bdf8;">${totalProspects}</div>
        <div class="crm-stat-label">Prospects</div>
      </div>
      <div class="crm-stat-card">
        <div class="crm-stat-num" style="color:#c084fc;">${totalBirddogs}</div>
        <div class="crm-stat-label">Birddogs</div>
      </div>
      <div class="crm-stat-card">
        <div class="crm-stat-num" style="color:#f43f5e;">${totalFu}</div>
        <div class="crm-stat-label">Follow-ups Due</div>
      </div>
      <div class="crm-stat-card">
        <div class="crm-stat-num" style="color:#10b981;">${totalBottles.toLocaleString()}</div>
        <div class="crm-stat-label">Bottles Run-rate</div>
      </div>
    `;
  },

  switchTab(tabName) {
    this.currentTab = tabName;
    const container = document.getElementById('crmActiveViewContainer');
    if (container) {
      container.innerHTML = this.renderActiveTabContent();
    }
    const stats = document.getElementById('crmStatsContainer');
    if (stats) {
      stats.innerHTML = this.renderStatsBar();
    }
    document.querySelectorAll('.crm-tab-btn').forEach(btn => {
      btn.className = `crm-tab-btn px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800`;
    });
    // Re-render entire view to sync cleanly
    App.refreshView();
  },

  refreshActiveTab() {
    const prevScrollEl = document.querySelector('.b2b-excel-scroll');
    const prevScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;
    const prevScrollLeft = prevScrollEl ? prevScrollEl.scrollLeft : 0;
    const container = document.getElementById('crmActiveViewContainer');
    if (container) {
      container.innerHTML = this.renderActiveTabContent();
    }
    const newScrollEl = document.querySelector('.b2b-excel-scroll');
    if (newScrollEl) {
      newScrollEl.scrollTop = prevScrollTop;
      newScrollEl.scrollLeft = prevScrollLeft;
    }
    const stats = document.getElementById('crmStatsContainer');
    if (stats) {
      stats.innerHTML = this.renderStatsBar();
    }
    if (window.lucide) window.lucide.createIcons();
  },

  renderActiveTabContent() {
    switch (this.currentTab) {
      case 'customers': return this.renderCustomersView();
      case 'prospects': return this.renderProspectsView();
      case 'birddogs': return this.renderBirddogsView();
      case 'followup': return this.renderFollowupView();
      case 'monthly': return this.renderMonthlyView();
      default: return this.renderCustomersView();
    }
  },

  /* ── 1. CUSTOMERS VIEW (EXCEL SPREADSHEET TABLE & CARDS) ── */
  setCustomerSort(field) {
    if (this.customerSortField === field) {
      this.customerSortAsc = !this.customerSortAsc;
    } else {
      this.customerSortField = field;
      this.customerSortAsc = true;
    }
    this.refreshActiveTab();
  },

  setCustomerViewMode(mode) {
    this.customerViewMode = mode;
    this.refreshActiveTab();
  },

  handleCustomerSearch(val) {
    this.customerSearchQuery = val;
    const tbody = document.getElementById('crmCustomerTableBody');
    const tfoot = document.getElementById('crmCustomerTableFoot');
    const cards = document.getElementById('crmCustomerCardsContainer');
    const clearBtn = document.getElementById('crmCustomerSearchClear');

    if (clearBtn) {
      clearBtn.style.display = val ? 'block' : 'none';
    }

    if (tbody || cards) {
      const excelRows = this.getCustomerExcelRows();
      if (tbody) tbody.innerHTML = this.renderCustomerTableBodyHTML(excelRows);
      if (tfoot) tfoot.innerHTML = this.renderCustomerTableFootHTML(excelRows);
      if (cards) cards.innerHTML = this.renderCustomerCardsHTML(excelRows);
      const allCountBtn = document.getElementById('crmCustomerCountAll');
      if (allCountBtn) allCountBtn.textContent = `All (${excelRows.length})`;
    } else {
      this.refreshActiveTab();
    }
  },

  handleCustomerFilterType(val) {
    this.customerFilterType = val;
    this.refreshActiveTab();
  },

  handleCustomerFilterOrderDate(val) {
    this.customerFilterOrderDate = val || '';
    this.refreshActiveTab();
  },

  handleProspectSearch(val) {
    this.prospectSearchQuery = val;
    const container = document.getElementById('crmProspectCardsContainer');
    const clearBtn = document.getElementById('crmProspectSearchClear');
    if (clearBtn) clearBtn.style.display = val ? 'block' : 'none';
    if (container) {
      const list = this.getProspectsList();
      container.innerHTML = this.renderProspectCardsHTML(list);
    } else {
      this.refreshActiveTab();
    }
  },

  handleBirddogSearch(val) {
    this.birddogSearchQuery = val;
    const container = document.getElementById('crmBirddogCardsContainer');
    const clearBtn = document.getElementById('crmBirddogSearchClear');
    if (clearBtn) clearBtn.style.display = val ? 'block' : 'none';
    if (container) {
      const list = this.getBirddogsList();
      container.innerHTML = this.renderBirddogCardsHTML(list);
    } else {
      this.refreshActiveTab();
    }
  },

  setCustomerQuickFilter(filter) {
    this.customerQuickFilter = filter;
    this.refreshActiveTab();
  },

  deleteCustomer(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    if (confirm(`Do you want to permanently delete "${c.name}"?`)) {
      this.saveStateToHistory();
      let updatedBirddog = null;
      if (c.ref) {
        const bd = this.customers.find(x => x.status === 'birddog' && x.name === c.ref);
        if (bd && bd.referrals) {
          bd.referrals = bd.referrals.filter(r => r.customerId !== id);
          updatedBirddog = bd;
        }
      }
      this.customers = this.customers.filter(x => x.id !== id);
      this.save();
      if (window.GoogleSheetSync) {
        window.GoogleSheetSync.deleteRow(id);
        if (updatedBirddog) window.GoogleSheetSync.upsertCustomer(updatedBirddog);
      }
      this.refreshActiveTab();
      this.showToast('Record deleted', 'error');
    }
  },

  exportCustomerExcel() {
    const list = this.customers.filter(c => c.status !== 'prospect' && c.status !== 'birddog');
    const rows = list.map(c => {
      const orderQty = Number(c.qty) || 0;
      const deliveredQty = c.deliveredQty !== undefined ? Number(c.deliveredQty) : orderQty;
      const costPrice = c.costPrice !== undefined ? Number(c.costPrice) : (c.notes && c.notes.includes('1L') ? 6.10 : (c.notes && c.notes.includes('250ml') ? 2.30 : 3.20));
      const sellPrice = Number(c.price) || 5.50;
      const totalCost = deliveredQty * costPrice;
      const totalSale = deliveredQty * sellPrice;
      const profit = totalSale - totalCost;
      const advancePayment = (c.payments || []).reduce((s, p) => s + Number(p.amount), 0) + (c.advancePayment || 0);
      const pendingPayment = Math.max(0, totalSale + (c.manualDues || []).reduce((s, p) => s + Number(p.amount), 0) - advancePayment);
      return {
        'Order Date': this.fmtDate(c.date || c.createdAt),
        'Shop Name': c.name || '',
        'Order Qty': orderQty,
        'Delivered Date': this.fmtDate(c.deliveredDate || c.date || c.createdAt),
        'Delivered Qty': deliveredQty,
        'Cost/Unit': costPrice,
        'Sell Price/Unit': sellPrice,
        'Total Cost': totalCost,
        'Total Sale': totalSale,
        'Profit': profit,
        'ADVANCE PAYMENT': advancePayment,
        'PRENDING PAYMENT': pendingPayment
      };
    });
    if (window.Exporter && Exporter.toCSV) {
      Exporter.toCSV('bottlecrm-b2b-customer-orders', rows);
    } else {
      const header = Object.keys(rows[0] || {}).map(k => `"${k}"`).join(',');
      const csvRows = rows.map(r => Object.values(r).map(v => `"${v}"`).join(','));
      const blob = new Blob(['\uFEFF' + [header, ...csvRows].join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bottlecrm-b2b-customer-orders.csv';
      a.click();
    }
  },

  getCustomerExcelRows() {
    const q = (this.customerSearchQuery || '').toLowerCase().trim();
    const ft = this.customerFilterType || '';
    const fod = this.customerFilterOrderDate || '';

    let list = this.customers.filter(c => {
      const isCust = c.status !== 'prospect' && c.status !== 'birddog';
      const mq = this.smartMatch(c, q);
      const mt = !ft || c.type === ft;
      const recOrderDate = String(c.date || (c.createdAt ? c.createdAt.split('T')[0] : '')).slice(0, 10);
      const mod = !fod || recOrderDate === fod;
      return isCust && mq && mt && mod;
    });

    let excelRows = list.map(c => {
      const orderDate = c.date || (c.createdAt ? c.createdAt.split('T')[0] : '2026-10-01');
      const shopName = c.name;
      const orderQty = Number(c.qty) || 0;
      const deliveredDate = c.deliveredDate || c.date || '2026-10-02';
      const deliveredQty = c.deliveredQty !== undefined ? Number(c.deliveredQty) : orderQty;
      const costPrice = c.costPrice !== undefined ? Number(c.costPrice) : (c.notes && c.notes.includes('1L') ? 6.10 : (c.notes && c.notes.includes('250ml') ? 2.30 : 3.20));
      const sellPrice = Number(c.price) || 5.50;
      const totalCost = deliveredQty * costPrice;
      const totalSale = deliveredQty * sellPrice;
      const profit = totalSale - totalCost;
      const advancePayment = (c.payments || []).reduce((s, p) => s + Number(p.amount), 0) + (c.advancePayment || 0);
      const pendingPayment = Math.max(0, totalSale + (c.manualDues || []).reduce((s, p) => s + Number(p.amount), 0) - advancePayment);

      return {
        id: c.id,
        phone: c.phone,
        name: c.name,
        company: c.company,
        type: c.type,
        followup: c.followup,
        date: orderDate,
        shopName: shopName,
        qty: orderQty,
        deliveredDate: deliveredDate,
        deliveredQty: deliveredQty,
        costPrice: costPrice,
        price: sellPrice,
        totalCost: totalCost,
        totalSale: totalSale,
        profit: profit,
        advancePayment: advancePayment,
        pendingPayment: pendingPayment,
        raw: c
      };
    });

    if (this.customerQuickFilter === 'due') {
      excelRows = excelRows.filter(r => r.pendingPayment > 0);
    } else if (this.customerQuickFilter === 'delivered') {
      excelRows = excelRows.filter(r => r.deliveredQty >= r.qty);
    } else if (this.customerQuickFilter === 'urgent') {
      excelRows = excelRows.filter(r => this.fuStatus(r.followup) === 'urgent' || this.fuStatus(r.followup) === 'soon');
    }

    return excelRows;
  },

  renderCustomerTableBodyHTML(excelRows) {
    if (excelRows.length === 0) {
      return `
        <tr>
          <td colspan="11" class="text-center py-12 text-slate-400 text-xs font-medium">
            🔍 No customers found matching "${this.customerSearchQuery || ''}"
          </td>
        </tr>
      `;
    }
    return excelRows.map(r => {
      const isOrderDelivered = this.isOrderDeliveredBlue(r.raw);
      const isOrderDue = !isOrderDelivered && this.isOrderDueSoon(r.raw);
      const isOrderPending = !isOrderDelivered && !isOrderDue && this.isOrderPendingYellow(r.raw);
      const orderDays = isOrderDue ? this.daysUntil(r.deliveredDate) : null;
      const orderBadge = isOrderDelivered
        ? `<span class="ml-1.5 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-black">✓ Delivered</span>`
        : isOrderDue
          ? `<span class="ml-1.5 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black">${orderDays}d left</span>`
          : isOrderPending
            ? `<span class="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[9px] font-black">Pending</span>`
            : '';
      const boxCls = isOrderDelivered
        ? 'order-delivered-blue text-blue-700 dark:text-blue-200'
        : isOrderDue
          ? 'order-due-box-red text-rose-700 dark:text-rose-200'
          : isOrderPending
            ? 'order-pending-box-yellow text-amber-800 dark:text-amber-200'
            : '';
      return `
      <tr class="b2b-excel-row" onclick="CrmModule.showClientHistory('${r.phone}')" style="cursor:pointer;">
        <!-- 1. Order Date -->
        <td class="b2b-excel-td font-mono font-medium text-slate-600 dark:text-slate-400">
          ${this.fmtDate(r.date)}
        </td>

        <!-- 2. Shop Name -->
        <td class="b2b-excel-td font-bold ${boxCls || 'text-slate-900 dark:text-white'}">
          <div class="flex items-center gap-1.5">
            <span class="truncate max-w-[200px]" title="${r.shopName}">${r.shopName}</span>
            <span class="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-normal shrink-0">${this.typeLabel[r.type] || r.type}</span>
            ${orderBadge}
          </div>
        </td>

        <!-- 3. Order Qty -->
        <td class="b2b-excel-td font-mono font-bold text-right text-slate-700 dark:text-slate-300">
          ${r.qty.toLocaleString()}
        </td>

        <!-- 4. Delivered Date -->
        <td class="b2b-excel-td font-mono ${boxCls ? `${boxCls} font-bold` : 'text-slate-600 dark:text-slate-400'}">
          ${this.fmtDate(r.deliveredDate)}${orderBadge}
        </td>

        <!-- 5. Cost Price -->
        <td class="b2b-excel-td font-mono text-right text-slate-600 dark:text-slate-300">
          ₹${Number(r.costPrice).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
        </td>

        <!-- 6. Sell Price -->
        <td class="b2b-excel-td font-mono text-right font-semibold text-sky-700 dark:text-sky-400">
          ₹${Number(r.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
        </td>

        <!-- 7. Total Sale -->
        <td class="b2b-excel-td font-mono text-right font-bold text-slate-900 dark:text-white">
          ₹${Math.round(r.totalSale).toLocaleString('en-IN')}
        </td>

        <!-- 8. Profit Price -->
        <td class="b2b-excel-td font-mono text-right font-bold ${r.profit < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}">
          ₹${Math.round(r.profit).toLocaleString('en-IN')}
        </td>

        <!-- 9. ADVANCE PAYMENT -->
        <td class="b2b-excel-td font-mono text-right font-bold text-emerald-600 dark:text-emerald-400">
          ₹${Math.round(r.advancePayment).toLocaleString()}
        </td>

        <!-- 10. PRENDING PAYMENT -->
        <td class="b2b-excel-td font-mono text-right font-bold">
          ${r.pendingPayment > 0 
            ? `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px]">₹${Math.round(r.pendingPayment).toLocaleString()}</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[10.5px]">✓ Paid</span>`}
        </td>

        <!-- 7. Actions -->
        <td class="b2b-excel-td text-center" onclick="event.stopPropagation();">
          <div class="flex items-center justify-center gap-1">
            <button class="px-1.5 py-0.5 rounded hover:bg-sky-100 dark:hover:bg-sky-950/60 text-sky-600 dark:text-sky-400 text-[10px] font-bold border border-sky-500/30" onclick="event.stopPropagation();CrmModule.toggleProdDropdown('${r.id}', this)" title="Production Checklist">📋 ${['labelDesign','labelPrinting','bottleFilling','shrinkWrap','qualityCheck','delivery'].filter(k => r.raw?.production?.[k] === true).length}/6 ▾</button>
            ${this.renderDoneBtn(r.raw)}
            <button class="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600 text-xs" onclick="event.stopPropagation();CrmModule.deleteCustomer('${r.id}')" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>
    `;
    }).join('');
  },

  renderCustomerTableFootHTML(excelRows) {
    const sumOrderQty = excelRows.reduce((s, r) => s + r.qty, 0);
    const sumTotalSale = excelRows.reduce((s, r) => s + r.totalSale, 0);
    const sumProfit = excelRows.reduce((s, r) => s + r.profit, 0);
    const sumAdvance = excelRows.reduce((s, r) => s + r.advancePayment, 0);
    const sumPending = excelRows.reduce((s, r) => s + r.pendingPayment, 0);

    return `
      <tr>
        <td class="b2b-excel-tfoot-td uppercase tracking-wider font-black">TOTAL (${excelRows.length} Orders)</td>
        <td class="b2b-excel-tfoot-td"></td>
        <td class="b2b-excel-tfoot-td font-mono text-right font-black">${sumOrderQty.toLocaleString()}</td>
        <td class="b2b-excel-tfoot-td"></td>
        <td class="b2b-excel-tfoot-td"></td>
        <td class="b2b-excel-tfoot-td"></td>
        <td class="b2b-excel-tfoot-td font-mono text-right font-black text-slate-900 dark:text-white">₹${Math.round(sumTotalSale).toLocaleString('en-IN')}</td>
        <td class="b2b-excel-tfoot-td font-mono text-right font-black ${sumProfit < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}">₹${Math.round(sumProfit).toLocaleString('en-IN')}</td>
        <td class="b2b-excel-tfoot-td font-mono text-right font-black text-emerald-600 dark:text-emerald-400">₹${Math.round(sumAdvance).toLocaleString()}</td>
        <td class="b2b-excel-tfoot-td font-mono text-right font-black text-amber-600 dark:text-amber-400">₹${Math.round(sumPending).toLocaleString()}</td>
        <td class="b2b-excel-tfoot-td"></td>
      </tr>
    `;
  },

  renderCustomerCardsHTML(excelRows) {
    if (excelRows.length === 0) {
      return `
        <div class="col-span-full text-center py-16 glass-panel rounded-2xl space-y-2">
          <div class="text-4xl">🔍</div>
          <h3 class="text-sm font-bold text-slate-700 dark:text-slate-200">No Customers Found</h3>
          <p class="text-xs text-slate-400">Try typing a different name, shop, area or phone.</p>
        </div>
      `;
    }
    return excelRows.map((r, i) => {
      const c = r.raw;
      const st = this.fuStatus(c.followup);
      const days = this.daysUntil(c.followup);
      const isOrderDelivered = this.isOrderDeliveredBlue(c);
      const isOrderDue = !isOrderDelivered && this.isOrderDueSoon(c);
      const isOrderPending = !isOrderDelivered && !isOrderDue && this.isOrderPendingYellow(c);
      const orderDays = isOrderDue ? this.daysUntil(c.deliveredDate) : null;
      let fuTag = '';
      if (st === 'urgent') fuTag = `<span class="crm-tag t-urgent">⚠ Follow-up Due</span>`;
      else if (st === 'soon') fuTag = `<span class="crm-tag t-warn">${days}d Follow-up</span>`;
      const orderDueTag = isOrderDelivered
        ? `<span class="crm-tag order-delivered-blue font-black">✓ Delivered</span>`
        : isOrderDue
          ? `<span class="crm-tag order-due-box-red font-black">📅 Deliver: ${this.fmtDate(r.deliveredDate)} (${orderDays}d left)</span>`
          : isOrderPending
            ? `<span class="crm-tag order-pending-box-yellow font-black">⏳ Deliver: ${this.fmtDate(r.deliveredDate)} (Pending)</span>`
            : '';
      const cardNameBoxCls = isOrderDelivered
        ? 'order-delivered-blue rounded-lg px-2 py-1'
        : isOrderDue
          ? 'order-due-box-red rounded-lg px-2 py-1'
          : isOrderPending
            ? 'order-pending-box-yellow rounded-lg px-2 py-1'
            : '';
      const cardNameTextCls = isOrderDelivered
        ? 'text-blue-700 dark:text-blue-200'
        : isOrderDue
          ? 'text-rose-700 dark:text-rose-200'
          : isOrderPending
            ? 'text-amber-800 dark:text-amber-200'
            : 'text-slate-900 dark:text-white';

      return `
        <div class="customer-card ${st === 'urgent' ? 'urgent' : st === 'soon' ? 'soon' : ''}" onclick="CrmModule.showClientHistory('${c.phone}')">
          <div>
            <div class="flex items-center gap-3 mb-2.5">
              <div class="crm-avatar av-${i % 5}">${this.initials(c.name)}</div>
              <div class="flex-1 min-w-0 ${cardNameBoxCls}">
                <div class="flex items-center gap-2 flex-wrap">
                  <h4 class="text-sm font-bold ${cardNameTextCls} truncate">${c.name}</h4>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-lime-500/10 text-lime-600 dark:text-lime-400 border border-lime-500/20">
                    ${this.typeLabel[c.type] || c.type}
                  </span>
                </div>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  ${c.company ? `${c.company} · ` : ''}${c.job ? c.job.split(',')[0] : 'Client'}
                </p>
              </div>
            </div>

            <div class="crm-tags mb-2">
              <span class="crm-tag t-bottles">${r.qty} peti</span>
              <span class="crm-tag" style="background:#f1f5f9;color:#475569;border-color:#cbd5e1;">Cost ₹${Number(r.costPrice).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
              <span class="crm-tag" style="background:#e0f2fe;color:#0369a1;border-color:#bae6fd;">Sell ₹${Number(r.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
              <span class="crm-tag t-money">Sale ₹${Math.round(r.totalSale).toLocaleString('en-IN')}</span>
              <span class="crm-tag" style="background:#ecfdf5;color:#059669;border-color:#a7f3d0;">Profit ₹${Math.round(r.profit).toLocaleString('en-IN')}</span>
              ${r.pendingPayment > 0 ? `<span class="crm-tag t-urgent">Due ₹${Math.round(r.pendingPayment).toLocaleString()}</span>` : `<span class="crm-tag" style="background:#ecfdf5;color:#059669;border-color:#a7f3d0;">✓ Paid</span>`}
              ${fuTag}
              ${orderDueTag}
            </div>

            <!-- ## PRODUCTION CHECKLIST -->
            ${this.renderProductionChecklist(c)}
          </div>

          <div class="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-2">
            <button class="crm-act-btn" onclick="event.stopPropagation();window.location.href='tel:${c.phone}'">
              📞 Call
            </button>
            <button class="crm-act-btn" onclick="event.stopPropagation();CrmModule.waMsg('${c.id}','${c.phone}','${this.getNameForMsg(c.name)}')">
              💬 WA
            </button>
            ${this.renderDoneBtn(c)}
            <button class="crm-act-btn" onclick="event.stopPropagation();CrmModule.openHisabModal('${c.id}')">
              💰 Hisab
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderCustomersView() {
    const excelRows = this.getCustomerExcelRows();
    const ft = this.customerFilterType || '';
    const fod = this.customerFilterOrderDate || '';

    const renderTh = (field, label) => {
      return `
        <th class="b2b-excel-th">
          <span>${label}</span>
        </th>
      `;
    };

    return `
      <div class="space-y-4">
        <!-- Search, Filter & Toolbar -->
        <div class="flex flex-col lg:flex-row items-center gap-3 justify-between bg-white/70 dark:bg-slate-900/70 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-sm">
          <div class="flex items-center gap-2.5 w-full lg:w-auto flex-1 max-w-2xl flex-wrap sm:flex-nowrap">
            <div class="relative w-full">
              <input id="crmCustomerSearch" type="text" placeholder="Search Shop Name, Phone, Date..." oninput="CrmModule.handleCustomerSearch(this.value)" value="${this.customerSearchQuery || ''}" autocomplete="off" class="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-lime-500">
              <span class="absolute left-3 top-2.5 text-slate-400 text-xs">🔍</span>
              <button id="crmCustomerSearchClear" onclick="document.getElementById('crmCustomerSearch').value=''; CrmModule.handleCustomerSearch('')" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-white text-xs font-bold" style="${this.customerSearchQuery ? 'display:block;' : 'display:none;'}" title="Clear Search">✕</button>
            </div>
            <select id="crmCustomerFilterType" onchange="CrmModule.handleCustomerFilterType(this.value)" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none shrink-0">
              <option value="" ${!ft ? 'selected' : ''}>All Types</option>
              <option value="corporate" ${ft === 'corporate' ? 'selected' : ''}>Corporate</option>
              <option value="wedding" ${ft === 'wedding' ? 'selected' : ''}>Wedding</option>
              <option value="birthday" ${ft === 'birthday' ? 'selected' : ''}>Birthday</option>
              <option value="event" ${ft === 'event' ? 'selected' : ''}>Event</option>
              <option value="cafe" ${ft === 'cafe' ? 'selected' : ''}>Cafe</option>
              <option value="restaurant" ${ft === 'restaurant' ? 'selected' : ''}>Restaurant</option>
              <option value="sweetshop" ${ft === 'sweetshop' ? 'selected' : ''}>Sweet Shop</option>
              <option value="grocery" ${ft === 'grocery' ? 'selected' : ''}>Grocery Shop</option>
              <option value="other" ${ft === 'other' ? 'selected' : ''}>Other</option>
            </select>
            <div class="flex items-center gap-1 shrink-0">
              <input id="crmCustomerFilterOrderDate" type="date" onchange="CrmModule.handleCustomerFilterOrderDate(this.value)" value="${fod}" title="Search by Order Date" class="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none">
              ${fod ? `<button type="button" onclick="CrmModule.handleCustomerFilterOrderDate('')" class="px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-rose-500 text-xs font-bold" title="Clear Order Date">✕</button>` : ''}
            </div>
          </div>

          <div class="flex items-center gap-2 flex-wrap w-full lg:w-auto justify-between lg:justify-end">
            <!-- Quick status pills -->
            <div class="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
              <button onclick="CrmModule.setCustomerQuickFilter('all')" id="crmCustomerCountAll" class="px-2.5 py-1 rounded-lg font-bold transition ${this.customerQuickFilter === 'all' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}">All (${excelRows.length})</button>
              <button onclick="CrmModule.setCustomerQuickFilter('due')" class="px-2.5 py-1 rounded-lg font-bold transition ${this.customerQuickFilter === 'due' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-700'}">Due Pay</button>
              <button onclick="CrmModule.setCustomerQuickFilter('delivered')" class="px-2.5 py-1 rounded-lg font-bold transition ${this.customerQuickFilter === 'delivered' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}">Delivered</button>
            </div>

            <!-- View Switcher -->
            <div class="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
              <button onclick="CrmModule.setCustomerViewMode('excel')" class="px-3 py-1 rounded-lg font-bold transition ${this.customerViewMode === 'excel' ? 'bg-lime-500 text-slate-950 shadow-sm font-black' : 'text-slate-500 hover:text-slate-700'}" title="Excel Spreadsheet Table">
                📊 Excel View
              </button>
              <button onclick="CrmModule.setCustomerViewMode('cards')" class="px-3 py-1 rounded-lg font-medium transition ${this.customerViewMode === 'cards' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}" title="Cards Grid">
                🎴 Cards
              </button>
            </div>

            <button onclick="CrmModule.openAddModal('customer')" class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-lime-500 hover:bg-lime-600 text-slate-950 font-bold text-xs transition shadow-md shadow-lime-500/20 whitespace-nowrap">
              + Add Customer
            </button>
            <button onclick="CrmModule.exportCustomerExcel()" class="p-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition" title="Export Excel / CSV">
              📥
            </button>
          </div>
        </div>

        ${this.customerViewMode === 'excel' ? `
          <!-- ── EXCEL SPREADSHEET TABLE ── -->
          <div class="b2b-excel-wrapper">
            <div class="b2b-excel-scroll">
              <table class="b2b-excel-table">
                <thead>
                  <tr>
                    ${renderTh('date', 'Order Date')}
                    ${renderTh('shopName', 'Customer Name')}
                    ${renderTh('qty', 'Order Qty')}
                    ${renderTh('deliveredDate', 'Delivered Date')}
                    ${renderTh('costPrice', 'Cost Price')}
                    ${renderTh('price', 'Sell Price')}
                    ${renderTh('totalSale', 'Total Sale')}
                    ${renderTh('profit', 'Profit Price')}
                    ${renderTh('advancePayment', 'ADVANCE PAYMENT')}
                    ${renderTh('pendingPayment', 'PRENDING PAYMENT')}
                    <th class="b2b-excel-th text-center" style="cursor:default;">
                      <div class="flex items-center justify-center gap-1.5">
                        <span>Actions</span>
                        <button type="button" onclick="event.stopPropagation(); CrmModule.toggleFullscreen(this)" class="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition text-xs font-bold leading-none" title="Full Screen View" aria-label="Toggle Fullscreen">
                          ⛶
                        </button>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody id="crmCustomerTableBody">
                  ${this.renderCustomerTableBodyHTML(excelRows)}
                </tbody>
                <tfoot id="crmCustomerTableFoot">
                  ${this.renderCustomerTableFootHTML(excelRows)}
                </tfoot>
              </table>
            </div>
          </div>
        ` : `
          <!-- ── CARDS GRID VIEW ── -->
          <div class="crm-cards-grid" id="crmCustomerCardsContainer">
            ${this.renderCustomerCardsHTML(excelRows)}
          </div>
        `}
      </div>
    `;
  },

  /* ── 2. PROSPECTS VIEW ── */
  getProspectsList() {
    const q = (this.prospectSearchQuery || '').toLowerCase().trim();
    return this.customers.filter(c => {
      const isPros = c.status === 'prospect';
      const mq = this.smartMatch(c, q);
      return isPros && mq;
    });
  },

  renderProspectCardsHTML(list) {
    if (list.length === 0) {
      return `
        <div class="col-span-full text-center py-16 glass-panel rounded-2xl space-y-2">
          <div class="text-4xl">🎯</div>
          <h3 class="text-sm font-bold text-slate-700 dark:text-slate-200">No Prospects Matching Search</h3>
          <p class="text-xs text-slate-400">Try searching a different name, phone, or location.</p>
        </div>
      `;
    }
    return list.map((c, i) => {
      const st = this.fuStatus(c.followup);
      const days = this.daysUntil(c.followup);
      let fuTag = '';
      if (st === 'urgent') fuTag = `<span class="crm-tag t-urgent">⚠ Follow-up Due</span>`;
      else if (st === 'soon') fuTag = `<span class="crm-tag t-warn">${days}d Follow-up</span>`;

      return `
        <div class="customer-card ${st === 'urgent' ? 'urgent' : st === 'soon' ? 'soon' : ''}" onclick="CrmModule.showDetail('${c.id}')">
          <div>
            <div class="flex items-center gap-3 mb-2.5">
              <div class="crm-avatar av-${i % 5}" style="background: linear-gradient(135deg, #075985, #0284c7);">${this.initials(c.name)}</div>
              <div class="flex-1 min-w-0">
                <h4 class="text-sm font-bold text-slate-900 dark:text-white truncate">${c.name}</h4>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  ${c.company ? `${c.company} · ` : ''}Prospect${c.job ? ` · ${c.job.split(',')[0]}` : ''}
                </p>
              </div>
            </div>

            <div class="crm-tags">
              ${c.qty ? `<span class="crm-tag t-bottles">${c.qty} bottles (Pipeline)</span>` : ''}
              ${fuTag}
              ${c.ref ? `<span class="crm-tag t-ref">via ${c.ref.split(' ')[0]}</span>` : ''}
            </div>

            ${(c.personal || c.notes) ? `
              <div class="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/80 p-2.5 rounded-lg border-l-2 border-sky-500 line-clamp-2 my-2">
                ${c.personal || c.notes}
              </div>
            ` : ''}
          </div>

          <div class="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-2">
            <button class="crm-act-btn" onclick="event.stopPropagation();window.location.href='tel:${c.phone}'">📞 Call</button>
            <button class="crm-act-btn" onclick="event.stopPropagation();CrmModule.waMsg('${c.id}','${c.phone}','${this.getNameForMsg(c.name)}')">💬 WA</button>
            ${this.renderDoneBtn(c)}
          </div>
        </div>
      `;
    }).join('');
  },

  renderProspectsView() {
    const list = this.getProspectsList();

    return `
      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row items-center gap-3 justify-between bg-white/70 dark:bg-slate-900/70 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-sm">
          <div class="relative w-full sm:w-80">
            <input id="crmProspectSearch" type="text" placeholder="Search prospects by name, phone, notes..." oninput="CrmModule.handleProspectSearch(this.value)" value="${this.prospectSearchQuery || ''}" autocomplete="off" class="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-sky-500">
            <span class="absolute left-3 top-2.5 text-slate-400 text-xs">🔍</span>
            <button id="crmProspectSearchClear" onclick="document.getElementById('crmProspectSearch').value=''; CrmModule.handleProspectSearch('')" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-white text-xs font-bold" style="${this.prospectSearchQuery ? 'display:block;' : 'display:none;'}" title="Clear Search">✕</button>
          </div>
          <button onclick="CrmModule.openAddModal('prospect')" class="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs transition shadow-md shadow-sky-500/20">
            + Add New Prospect
          </button>
        </div>

        <div class="crm-cards-grid" id="crmProspectCardsContainer">
          ${this.renderProspectCardsHTML(list)}
        </div>
      </div>
    `;
  },

  /* ── 3. BIRDDOGS VIEW ── */
  getBirddogsList() {
    const q = (this.birddogSearchQuery || '').toLowerCase().trim();
    return this.customers.filter(c => {
      const isBird = c.status === 'birddog';
      const mq = this.smartMatch(c, q);
      return isBird && mq;
    });
  },

  renderBirddogCardsHTML(list) {
    if (list.length === 0) {
      return `
        <div class="col-span-full text-center py-16 glass-panel rounded-2xl space-y-2">
          <div class="text-4xl">🦅</div>
          <h3 class="text-sm font-bold text-slate-700 dark:text-slate-200">No Birddog Partners Found</h3>
          <p class="text-xs text-slate-400">Try searching a different referral partner name, phone or network.</p>
        </div>
      `;
    }
    return list.map((c, i) => {
      const st = this.fuStatus(c.followup);
      const days = this.daysUntil(c.followup);
      let fuTag = '';
      if (st === 'urgent') fuTag = `<span class="crm-tag t-urgent">⚠ Follow-up Due</span>`;
      else if (st === 'soon') fuTag = `<span class="crm-tag t-warn">${days}d Follow-up</span>`;

      const lastContactText = c.date ? `Last Contact: ${this.fmtDate(c.date)}` : '';
      const totalRefs = c.referrals && c.referrals.length ? c.referrals.reduce((sum, r) => sum + Number(r.qty), 0) : (c.qty || 0);
      const totalPaid = c.payments && c.payments.length ? c.payments.reduce((sum, p) => sum + Number(p.amount), 0) : (c.price || 0);

      return `
        <div class="customer-card ${st === 'urgent' ? 'urgent' : st === 'soon' ? 'soon' : ''}" onclick="CrmModule.showDetail('${c.id}')">
          <div>
            <div class="flex items-center gap-3 mb-2.5">
              <div class="crm-avatar av-${i % 5}" style="background: linear-gradient(135deg, #581c87, #9333ea);">${this.initials(c.name)}</div>
              <div class="flex-1 min-w-0">
                <h4 class="text-sm font-bold text-slate-900 dark:text-white truncate">${c.name}</h4>
                <p class="text-[11px] text-purple-600 dark:text-purple-400 font-semibold truncate mt-0.5">
                  ${c.job || 'Referral Partner'}
                </p>
              </div>
            </div>

            <div class="crm-tags">
              ${totalRefs ? `<span class="crm-tag t-bottles">${totalRefs} Referrals</span>` : ''}
              ${totalPaid ? `<span class="crm-tag t-money">₹${totalPaid.toLocaleString()} Paid</span>` : ''}
              ${fuTag}
            </div>

            ${lastContactText ? `
              <div class="text-[10.5px] font-mono text-lime-600 dark:text-lime-400 mb-1">
                ${lastContactText}
              </div>
            ` : ''}

            ${c.notes ? `
              <div class="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/80 p-2.5 rounded-lg border-l-2 border-purple-500 line-clamp-2 my-2">
                ${c.notes}
              </div>
            ` : ''}
          </div>

          <div class="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-2 flex-wrap">
            <button class="crm-act-btn" onclick="event.stopPropagation();window.location.href='tel:${c.phone}'">📞 Call</button>
            <button class="crm-act-btn" onclick="event.stopPropagation();CrmModule.waMsg('${c.id}','${c.phone}','${this.getNameForMsg(c.name)}')">💬 WA</button>
            ${this.renderDoneBtn(c)}
            <button class="crm-act-btn" onclick="event.stopPropagation();CrmModule.openEditBirddogModal('${c.id}')">✏️ Edit</button>
            <button class="crm-act-btn" onclick="event.stopPropagation();CrmModule.showFollowUpHistory('${c.phone}')">📜 Log</button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderBirddogsView() {
    const list = this.getBirddogsList();

    return `
      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row items-center gap-3 justify-between bg-white/70 dark:bg-slate-900/70 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-sm">
          <div class="relative w-full sm:w-80">
            <input id="crmBirddogSearch" type="text" placeholder="Search referral partners by name, phone, network..." oninput="CrmModule.handleBirddogSearch(this.value)" value="${this.birddogSearchQuery || ''}" autocomplete="off" class="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500">
            <span class="absolute left-3 top-2.5 text-slate-400 text-xs">🔍</span>
            <button id="crmBirddogSearchClear" onclick="document.getElementById('crmBirddogSearch').value=''; CrmModule.handleBirddogSearch('')" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-white text-xs font-bold" style="${this.birddogSearchQuery ? 'display:block;' : 'display:none;'}" title="Clear Search">✕</button>
          </div>
          <button onclick="CrmModule.openAddBirddogModal()" class="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition shadow-md shadow-purple-500/20">
            + Add New Birddog Partner
          </button>
        </div>

        <div class="crm-cards-grid" id="crmBirddogCardsContainer">
          ${this.renderBirddogCardsHTML(list)}
        </div>
      </div>
    `;
  },

  /* ── 4. FOLLOW-UP TRACKER VIEW ── */
  setFuFilter(filter) {
    this.currentFuFilter = filter;
    this.refreshActiveTab();
  },

  getUniqueFollowupList() {
    const byKey = new Map();
    this.customers.forEach(c => {
      if (!c.followup) return;
      const isBirddog = c.status === 'birddog' || c.type === 'birddog';
      const pKey = this.normalizePhone(c.phone);
      const key = isBirddog ? `bd:${c.id}` : (pKey ? `cust:${pKey}` : `id:${c.id}`);
      const prev = byKey.get(key);
      if (!prev || String(c.followup) > String(prev.followup)) {
        byKey.set(key, c);
      }
    });
    return Array.from(byKey.values());
  },

  renderFollowupView() {
    const uniqueFu = this.getUniqueFollowupList();
    let allFu = uniqueFu;

    if (this.currentFuFilter !== 'all') {
      if (this.currentFuFilter === 'customer') {
        allFu = allFu.filter(c => c.status === 'customer' || !c.status || (c.status !== 'prospect' && c.status !== 'birddog'));
      } else {
        allFu = allFu.filter(c => c.status === this.currentFuFilter);
      }
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const isMessagedWaitingDone = (c) => {
      const waTime = c.waClickedAt || 0;
      const doneTime = c.doneClickedAt || 0;
      return (waTime > doneTime) || (c.lastWaSent === todayStr && c.lastDoneDate !== todayStr);
    };

    let messagedTop = allFu.filter(isMessagedWaitingDone);
    let rest = allFu.filter(c => !isMessagedWaitingDone(c));

    let today = rest.filter(c => this.daysUntil(c.followup) === 0);
    let urgent = rest.filter(c => { const d = this.daysUntil(c.followup); return d !== null && d < 0; });
    let upcoming = rest.filter(c => { const d = this.daysUntil(c.followup); return d !== null && d > 0; });

    messagedTop.sort((a, b) => (b.waClickedAt || 0) - (a.waClickedAt || 0));
    today.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    urgent.sort((a, b) => new Date(a.followup) - new Date(b.followup));
    upcoming.sort((a, b) => new Date(a.followup) - new Date(b.followup));

    const list = [...messagedTop, ...today, ...urgent, ...upcoming];

    return `
      <div class="space-y-4">
        <!-- Filter Bar -->
        <div class="flex items-center gap-2 overflow-x-auto pb-1">
          <button onclick="CrmModule.setFuFilter('all')" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${this.currentFuFilter === 'all' ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">
            All (${uniqueFu.length})
          </button>
          <button onclick="CrmModule.setFuFilter('customer')" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${this.currentFuFilter === 'customer' ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">
            Customers
          </button>
          <button onclick="CrmModule.setFuFilter('prospect')" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${this.currentFuFilter === 'prospect' ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">
            Prospects
          </button>
          <button onclick="CrmModule.setFuFilter('birddog')" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${this.currentFuFilter === 'birddog' ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">
            Birddogs
          </button>
        </div>

        ${list.length === 0 ? `
          <div class="text-center py-16 glass-panel rounded-2xl space-y-2">
            <div class="text-4xl">🎉</div>
            <h3 class="text-sm font-bold text-slate-700 dark:text-slate-200">All Follow-ups Completed!</h3>
            <p class="text-xs text-slate-400">Great job! No pending client follow-ups right now.</p>
          </div>
        ` : `
          <div class="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
            ${list.map(c => {
              const days = this.daysUntil(c.followup);
              const isToday = days === 0;
              const isUrgent = days < 0;
              const isSoon = days > 0 && days <= 7;
              const dayTxt = isUrgent ? `${Math.abs(days)} days overdue` : (isToday ? 'Today!' : (days === 1 ? 'Tomorrow' : `in ${days} days`));
              const textColor = isToday ? 'text-lime-600 dark:text-lime-400' : (isUrgent ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400');

              return `
                <div class="fu-item ${isToday ? 'today' : (isUrgent ? 'urgent' : (isSoon ? 'soon' : ''))}">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-3 h-3 rounded-full ${isToday ? 'bg-lime-500 animate-pulse' : (isUrgent ? 'bg-rose-500' : 'bg-amber-400')} shrink-0"></div>
                    <div class="min-w-0">
                      <div class="text-sm font-bold text-slate-900 dark:text-white truncate">${c.name}</div>
                      <div class="text-xs text-slate-500 dark:text-slate-400 truncate">
                        ${this.typeLabel[c.type] || c.type || 'Customer'} · ${c.notes ? c.notes.substring(0, 60) : (c.job || 'No notes')}
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center gap-3 shrink-0">
                    <div class="text-right hidden sm:block">
                      <div class="text-xs font-mono font-bold ${textColor}">${dayTxt}</div>
                      <div class="text-[10px] text-slate-400">${this.fmtDate(c.followup)}</div>
                    </div>

                    <div class="flex items-center gap-1.5">
                      <button onclick="CrmModule.waFollowUp('${c.id}','${c.phone}','${this.getNameForMsg(c.name)}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition">
                        💬 WA
                      </button>
                      ${this.renderDoneBtn(c, 'Done ✓')}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  },

  /* ── 5. MONTHLY PING VIEW (Girard's 250 System) ── */
  renderMonthlyView() {
    if (!this.customers.length) {
      return `
        <div class="text-center py-16 glass-panel rounded-2xl">
          <div class="text-4xl mb-2">📱</div>
          <h3 class="text-sm font-bold text-slate-700 dark:text-slate-200">No Customers to Ping</h3>
        </div>
      `;
    }

    return `
      <div class="space-y-4">
        <div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
          <span class="text-xl">💡</span>
          <div>
            <strong class="font-bold">Joe Girard's Rule of 250 Relationship System:</strong>
            <p class="mt-0.5 opacity-90">Send a warm, non-pushy friendly greeting to all your customer contacts once a month. No hard sales pitch—just reminding them Dripza Water is ready whenever they need mineral water replenishment.</p>
          </div>
        </div>

        <div class="space-y-2">
          ${this.customers.map(c => {
            const msg = encodeURIComponent(`নমস্কার / আস-সালামু আলাইকুম ${this.getNameForMsg(c.name)}! আশা করি ভালো আছেন। Dripza Water থেকে নতুন ব্যালেন্সড মিনারেল ওয়াটার স্টক ও নতুন কাস্টম লেবেল ডিজাইন এসেছে — কোনো রিকোয়ারমেন্ট থাকলে জানাবেন 🍶✨`);
            return `
              <div class="fu-item">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="crm-avatar av-0">${this.initials(c.name)}</div>
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-slate-900 dark:text-white truncate">${c.name}</div>
                    <div class="text-xs text-slate-500 dark:text-slate-400 truncate">${this.typeLabel[c.type] || 'Client'} · ${c.phone}</div>
                  </div>
                </div>

                <button onclick="CrmModule.waMsg('${c.id}','${c.phone}','${this.getNameForMsg(c.name)}','${msg}')" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition whitespace-nowrap shadow-sm">
                  <span>Send Ping</span> ↗
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  /* ── CLIENT HISTORY DRAWER ── */
  showClientHistory(phone) {
    const clientOrders = this.customers.filter(c => c.phone === phone && c.status !== 'prospect' && c.status !== 'birddog');
    if (!clientOrders.length) return;
    const c = clientOrders[0];

    const historyHtml = clientOrders.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).map(o => {
      const days = this.daysUntil(o.followup);
      const fuStatusText = days === null ? '' : days < 0 ? `${Math.abs(days)} days overdue` : days === 0 ? 'Today' : `${days} days left`;
      const fuComplete = this.fuStatus(o.followup) === 'ok';
      const amount = (Number(o.qty) || 0) * (Number(o.price) || 0);
      const bigDate = o.date ? o.date.split('-').reverse().join('/') : '—';

      return `
        <div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 hover:border-lime-500 transition cursor-pointer shadow-sm space-y-2 mb-2.5" onclick="CrmModule.showDetail('${o.id}')">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <span class="text-sm font-black font-mono text-lime-600 dark:text-lime-400">${bigDate}</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${fuComplete ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'}">
              NEXT FOLLOW-UP: ${fuComplete ? 'COMPLETE' : fuStatusText}
            </span>
          </div>
          <div class="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-semibold flex-wrap gap-2">
            <div><span class="text-[10px] text-slate-400 font-normal">TOTAL:</span> ₹${amount.toLocaleString()} (${o.qty || 0} pcs)</div>
            <div class="text-[11px] text-slate-400">DELIVERY: <span class="text-slate-900 dark:text-white font-bold">${this.fmtDate(o.date)}</span></div>
            <div class="flex items-center gap-1.5">
              <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">${this.typeLabel[o.type] || o.type}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const container = document.getElementById('crmClientHistoryContent');
    if (container) {
      container.innerHTML = `
        <div class="p-4 bg-gradient-to-r from-sky-600 to-blue-700 text-white rounded-t-2xl flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 class="text-lg font-black tracking-tight">${c.name}</h3>
            <p class="text-xs text-sky-100">${c.company || 'Direct B2B Client'} · ${c.phone}</p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <button onclick="window.location.href='tel:${c.phone}'" class="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition shadow-sm">
              📞 Call
            </button>
            <button onclick="CrmModule.waMsg('${c.id}','${c.phone}','${this.getNameForMsg(c.name)}')" class="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-bold text-xs transition shadow-sm">
              💬 WhatsApp
            </button>
            <button onclick="CrmModule.openHisabModal('${c.id}')" class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs transition shadow-md">
              💰 পেমেন্ট / হিসাব (Dual Ledger)
            </button>
            <button onclick="document.getElementById('crmClientHistoryModal').classList.add('hidden')" class="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs">
              ✕
            </button>
          </div>
        </div>

        <div class="p-4 space-y-4">
          <div class="flex items-center gap-2 flex-wrap">
            <button onclick="CrmModule.openNewOrderForClient('${phone}')" class="flex-1 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition text-center shadow-sm">
              + নতুন অর্ডার যোগ করুন
            </button>
            <button onclick="CrmModule.showFollowUpHistory('${phone}')" class="flex-1 py-2.5 px-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold text-xs transition text-center">
              📜 Follow-up History Log
            </button>
          </div>

          <div>
            <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Previous Orders & Cycles</h4>
            <div class="max-h-72 overflow-y-auto pr-1">
              ${historyHtml}
            </div>
          </div>
        </div>
      `;
      document.getElementById('crmClientHistoryModal')?.classList.remove('hidden');
    }
  },

  showFollowUpHistory(phone) {
    const clientOrders = this.customers.filter(c => c.phone === phone);
    let history = [];
    clientOrders.forEach(o => {
      if (o.messageHistory && o.messageHistory.length) {
        history = history.concat(o.messageHistory);
      }
    });
    history.sort((a, b) => {
      const timeA = typeof a === 'string' ? new Date(a).getTime() : new Date(a.date || a.timestamp || 0).getTime();
      const timeB = typeof b === 'string' ? new Date(b).getTime() : new Date(b.date || b.timestamp || 0).getTime();
      return timeB - timeA;
    });

    const content = document.getElementById('crmFollowUpHistoryContent');
    if (content) {
      if (!history.length) {
        content.innerHTML = `<div class="text-center py-8 text-slate-400 text-xs">কোনো ফলো-আপ হিস্ট্রি পাওয়া যায়নি।</div>`;
      } else {
        content.innerHTML = history.map(d => {
          const dateStr = typeof d === 'string' ? d : (d.date || d.timestamp);
          const dt = new Date(dateStr);
          const str = isNaN(dt.getTime()) ? '—' : `${dt.getDate()} ${dt.toLocaleString('en-US', { month: 'short' }).toUpperCase()} ${dt.getFullYear()} · ${dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
          const isDone = typeof d === 'object' && d.type === 'followup_done';
          const label = isDone ? (d.label || 'Follow-up Completed') : 'WhatsApp Ping Sent';
          const icon = isDone ? '🎯' : '💬';
          const borderClass = isDone ? 'border-amber-500/30 bg-amber-500/10' : 'border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/10';
          const textClass = isDone ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600';
          return `
            <div class="p-3 rounded-xl border ${borderClass} flex items-center justify-between gap-3 text-xs mb-2">
              <span class="${textClass} font-bold flex items-center gap-1.5">
                <span>${icon}</span> ${label}
              </span>
              <span class="font-mono text-slate-600 dark:text-slate-300 font-semibold">${str}</span>
            </div>
          `;
        }).join('');
      }
      document.getElementById('crmFollowUpHistoryModal')?.classList.remove('hidden');
    }
  },

  /* ── DETAIL MODAL ── */
  showDetail(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;

    const total = (c.qty || 0) * (c.price || 0);
    const days = this.daysUntil(c.followup);
    const dayTxt = days === null ? '—' : days < 0 ? `${Math.abs(days)} days overdue` : days === 0 ? 'Today!' : `${days} days left`;
    const st = this.fuStatus(c.followup);

    const container = document.getElementById('crmDetailContent');
    if (!container) return;

    if (c.status === 'birddog') {
      const totalRefs = c.referrals && c.referrals.length ? c.referrals.reduce((sum, r) => sum + Number(r.qty), 0) : (c.qty || 0);
      const totalPaid = c.payments && c.payments.length ? c.payments.reduce((sum, p) => sum + Number(p.amount), 0) : (c.price || 0);

      container.innerHTML = `
        <div class="space-y-4">
          <div class="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 class="text-lg font-black text-slate-900 dark:text-white">${c.name}</h3>
            <p class="text-xs text-purple-600 font-semibold">${c.job || 'Birddog Referral Partner'}</p>
          </div>

          <div class="grid grid-cols-2 gap-3 text-xs">
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span class="text-slate-400 block text-[10px] font-bold uppercase">Phone</span>
              <span class="font-mono font-bold text-slate-900 dark:text-white">${c.phone}</span>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span class="text-slate-400 block text-[10px] font-bold uppercase">Total Referrals</span>
              <span class="font-bold text-purple-600 dark:text-purple-400 text-sm">${totalRefs} Clients</span>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span class="text-slate-400 block text-[10px] font-bold uppercase">Rewards Paid</span>
              <span class="font-bold text-emerald-600 text-sm">₹${totalPaid.toLocaleString()}</span>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span class="text-slate-400 block text-[10px] font-bold uppercase">Next Contact</span>
              <span class="font-bold text-slate-900 dark:text-white">${this.fmtDate(c.followup)} (${dayTxt})</span>
            </div>
          </div>

          ${c.date ? `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs flex justify-between items-center">
              <span class="text-slate-400 text-[10px] font-bold uppercase">Last Contact:</span>
              <span class="font-semibold text-lime-600 dark:text-lime-400">${this.fmtDate(c.date)}</span>
            </div>
          ` : ''}

          <div class="flex items-center gap-2 flex-wrap">
            <button onclick="CrmModule.openBirddogHisabModal('${c.id}')" class="flex-1 min-w-[200px] py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition shadow-sm">
              💰 Birddog পেমেন্ট / হিসাব (Referrals Ledger)
            </button>
            <button onclick="CrmModule.showFollowUpHistory('${c.phone}')" class="py-2.5 px-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-xs transition whitespace-nowrap shadow-sm">
              📜 Follow-up History
            </button>
          </div>

          ${c.notes ? `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-300">
              <strong class="text-[10px] uppercase text-slate-400 block mb-1">Notes:</strong>
              ${c.notes}
            </div>
          ` : ''}
        </div>
      `;
      document.getElementById('crmDetailEditBtn').onclick = () => this.openEditBirddogModal(id);
    } else {
      container.innerHTML = `
        <div class="space-y-4">
          <div class="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 class="text-lg font-black text-slate-900 dark:text-white">${c.name}</h3>
            <p class="text-xs text-slate-500">${c.company || 'B2B Client'} · ${this.typeLabel[c.type] || c.type}</p>
          </div>

          <div class="grid grid-cols-2 gap-3 text-xs">
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span class="text-slate-400 block text-[10px] font-bold uppercase">Phone</span>
              <span class="font-mono font-bold text-slate-900 dark:text-white">${c.phone}</span>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span class="text-slate-400 block text-[10px] font-bold uppercase">Order Size & Rate</span>
              <span class="font-bold text-slate-900 dark:text-white">${c.qty || 0} bottles @ ₹${c.price || 0}</span>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span class="text-slate-400 block text-[10px] font-bold uppercase">Total Order Value</span>
              <span class="font-black text-lime-600 dark:text-lime-400 text-sm">₹${total.toLocaleString()}</span>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span class="text-slate-400 block text-[10px] font-bold uppercase">Follow-up Schedule</span>
              <span class="font-bold text-slate-900 dark:text-white">${this.fmtDate(c.followup)} (${dayTxt})</span>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div class="flex justify-between"><span class="text-slate-400">Location:</span> <span class="font-semibold text-slate-800 dark:text-slate-200">${c.job || '—'}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Referral:</span> <span class="font-semibold text-slate-800 dark:text-slate-200">${c.ref || 'Direct'}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Delivery Date:</span> <span class="font-semibold text-slate-800 dark:text-slate-200">${this.fmtDate(c.date)}</span></div>
          </div>

          <!-- ## PRODUCTION CHECKLIST -->
          ${this.renderProductionChecklist(c)}

          ${c.personal ? `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-300">
              <strong class="text-[10px] uppercase text-slate-400 block mb-1">Personal Notes:</strong>
              ${c.personal}
            </div>
          ` : ''}

          ${c.notes ? `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-300">
              <strong class="text-[10px] uppercase text-slate-400 block mb-1">Order / Label Requirements:</strong>
              ${c.notes}
            </div>
          ` : ''}
        </div>
      `;
      document.getElementById('crmDetailEditBtn').onclick = () => this.openEditModal(id);
    }

    document.getElementById('crmDetailDeleteBtn').onclick = () => {
      if (confirm(`Do you want to permanently delete this record?`)) {
        this.saveStateToHistory();
        const phoneToReopen = c.phone;

        if (c.ref) {
          const bd = this.customers.find(x => x.status === 'birddog' && x.name === c.ref);
          if (bd && bd.referrals) {
            bd.referrals = bd.referrals.filter(r => r.customerId !== id);
          }
        }

        this.customers = this.customers.filter(x => x.id !== id);
        this.save();
        this.refreshActiveTab();
        document.getElementById('crmDetailModal')?.classList.add('hidden');
        this.showToast('Record deleted', 'error');

        const remaining = this.customers.filter(x => x.phone === phoneToReopen && x.status !== 'prospect' && x.status !== 'birddog');
        if (remaining.length > 0) {
          this.showClientHistory(phoneToReopen);
        } else {
          document.getElementById('crmClientHistoryModal')?.classList.add('hidden');
        }
      }
    };

    document.getElementById('crmDetailModal')?.classList.remove('hidden');
  },

  /* ── HISAB / DUAL LEDGER PAYMENT MODAL ── */
  openHisabModal(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    if (!c.payments) c.payments = [];
    if (!c.manualDues) c.manualDues = [];

    this.renderHisabContent(id);
    document.getElementById('crmHisabModal')?.classList.remove('hidden');
  },

  closeHisabModal() {
    document.getElementById('crmHisabModal')?.classList.add('hidden');
    this.refreshActiveTab();
    const cId = document.getElementById('crmHisabContent')?.dataset.id;
    if (cId) {
      const c = this.customers.find(x => x.id === cId);
      if (c) this.showClientHistory(c.phone);
    }
  },

  renderHisabContent(id) {
    const primaryRecord = this.customers.find(x => x.id === id);
    if (!primaryRecord) return;
    const clientOrders = this.customers.filter(x => x.phone === primaryRecord.phone && x.status !== 'prospect' && x.status !== 'birddog');

    let totalBillFromOrders = 0;
    clientOrders.forEach(o => {
      totalBillFromOrders += (Number(o.qty) || 0) * (Number(o.price) || 0);
    });

    const totalPaid = (primaryRecord.payments || []).reduce((sum, p) => sum + Number(p.amount), 0);
    const totalManualDue = (primaryRecord.manualDues || []).reduce((sum, d) => sum + Number(d.amount), 0);
    const totalGross = totalBillFromOrders + totalManualDue;
    const due = Math.max(0, totalGross - totalPaid);

    const container = document.getElementById('crmHisabContent');
    if (!container) return;
    container.dataset.id = id;

    container.innerHTML = `
      <div class="space-y-4">
        <!-- 1. CLIENT HEADER BANNER -->
        <div class="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white border border-slate-700/60 shadow-lg flex items-center justify-between flex-wrap gap-3">
          <div class="flex items-center gap-3.5">
            <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-black text-lg shadow-md">
              ${this.initials(primaryRecord.name)}
            </div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h4 class="text-base font-black tracking-tight">${primaryRecord.name}</h4>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-slate-200">
                  ${this.typeLabel[primaryRecord.type] || primaryRecord.type || 'B2B Client'}
                </span>
              </div>
              <p class="text-xs text-slate-300 mt-0.5">
                ${primaryRecord.company ? `${primaryRecord.company} · ` : ''}${primaryRecord.phone} · ${primaryRecord.job || 'Kolkata'}
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <button onclick="CrmModule.sendHisabStatementWa('${id}')" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-sm flex items-center gap-1.5">
              💬 WA Statement
            </button>
          </div>
        </div>

        <!-- 2. FINANCIAL METRICS DASHBOARD -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
          <div class="p-2 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <span class="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Orders Billed</span>
            <div class="text-xs sm:text-base font-black font-mono text-slate-900 dark:text-white mt-0.5 sm:mt-1">₹${Math.round(totalBillFromOrders).toLocaleString()}</div>
            <span class="text-[9px] sm:text-[10px] text-slate-500 block truncate">${clientOrders.length} Order(s)</span>
          </div>

          <div class="p-2 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <span class="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-amber-500 block">Extra Dues</span>
            <div class="text-xs sm:text-base font-black font-mono text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-1">₹${Math.round(totalManualDue).toLocaleString()}</div>
            <span class="text-[9px] sm:text-[10px] text-slate-500 block truncate">${(primaryRecord.manualDues || []).length} Entry(s)</span>
          </div>

          <div class="p-2 sm:p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-500/20">
            <span class="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">Total Received</span>
            <div class="text-xs sm:text-base font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 sm:mt-1">₹${Math.round(totalPaid).toLocaleString()}</div>
            <span class="text-[9px] sm:text-[10px] text-slate-500 block truncate">${(primaryRecord.payments || []).length} Receipt(s)</span>
          </div>

          <div class="p-2 sm:p-3 rounded-xl ${due > 0 ? 'bg-rose-50/60 dark:bg-rose-950/20 border border-rose-500/30' : 'bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-500/30'}">
            <div class="flex items-center justify-between">
              <span class="text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${due > 0 ? 'text-rose-600' : 'text-emerald-600'}">Net Due</span>
              <span class="text-[8px] sm:text-[9px] font-bold px-1 sm:px-1.5 py-0.5 rounded-full ${due > 0 ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'}">
                ${due > 0 ? 'DUE' : 'CLEAR'}
              </span>
            </div>
            <div class="text-xs sm:text-base font-black font-mono ${due > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'} mt-0.5 sm:mt-1">
              ₹${Math.round(due).toLocaleString()}
            </div>
            <span class="text-[9px] sm:text-[10px] text-slate-500 block truncate">${due > 0 ? 'Outstanding' : 'Fully Settled'}</span>
          </div>
        </div>

        <!-- 3. DUAL LEDGER COLUMNS -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <!-- LEFT: EXTRA CHARGES / DUES LEDGER -->
          <div class="p-4 rounded-2xl border border-rose-500/20 bg-rose-500/[0.02] dark:bg-slate-800/30 space-y-3">
            <div class="flex items-center justify-between border-b border-rose-500/15 pb-2">
              <h5 class="text-xs font-black text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                <span>➕</span> Extra Dues & Charges
              </h5>
              <span class="text-[11px] font-mono font-bold text-rose-600">Total: ₹${Math.round(totalManualDue).toLocaleString()}</span>
            </div>

            <!-- Form: Add Due -->
            <div class="space-y-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="number" id="crmHisabDueAmount" placeholder="Amount (₹)" min="1" class="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none">
                <input type="date" id="crmHisabDueDate" value="${new Date().toISOString().split('T')[0]}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none">
              </div>
              <div class="flex gap-2">
                <input type="text" id="crmHisabDueNote" placeholder="Reason / Description (e.g. Crate deposit, Toll)" class="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none">
                <button onclick="CrmModule.addManualDue('${id}')" class="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-black text-xs transition shadow-sm whitespace-nowrap">
                  + Add Due
                </button>
              </div>
            </div>

            <!-- Dues History List -->
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Charges History</span>
              <div class="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                ${(primaryRecord.manualDues || []).slice().reverse().map((d, i) => `
                  <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2 shadow-sm">
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">${d.note || 'Extra Due / Delivery Charge'}</div>
                      <span class="text-[10px] text-slate-400 font-mono">${this.fmtDate(d.date)}</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="font-mono font-black text-rose-600 text-xs">+₹${Number(d.amount).toLocaleString()}</span>
                      <button onclick="CrmModule.deleteManualDue('${id}', ${primaryRecord.manualDues.length - 1 - i})" class="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-500 text-xs" title="Delete entry">🗑️</button>
                    </div>
                  </div>
                `).join('') || '<div class="text-center py-6 text-slate-400 text-xs">No extra charges recorded</div>'}
              </div>
            </div>
          </div>

          <!-- RIGHT: PAYMENT RECEIPTS LEDGER -->
          <div class="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.02] dark:bg-slate-800/30 space-y-3">
            <div class="flex items-center justify-between border-b border-emerald-500/15 pb-2">
              <h5 class="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <span>💵</span> Payment Receipts
              </h5>
              <span class="text-[11px] font-mono font-bold text-emerald-600">Total: ₹${Math.round(totalPaid).toLocaleString()}</span>
            </div>

            <!-- Form: Record Payment -->
            <div class="space-y-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <!-- Quick Fill Pills -->
              <div class="flex items-center gap-1.5 flex-wrap pb-1">
                <span class="text-[10px] font-bold text-slate-400">Quick:</span>
                ${due > 0 ? `
                  <button type="button" onclick="CrmModule.setPaymentAmount(${due})" class="px-2 py-0.5 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 font-bold text-[10px] border border-rose-500/20">
                    Full Clear: ₹${Math.round(due)}
                  </button>
                ` : ''}
                <button type="button" onclick="CrmModule.setPaymentAmount(500)" class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-slate-700 dark:text-slate-300 font-bold text-[10px] border border-slate-200 dark:border-slate-700">₹500</button>
                <button type="button" onclick="CrmModule.setPaymentAmount(1000)" class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-slate-700 dark:text-slate-300 font-bold text-[10px] border border-slate-200 dark:border-slate-700">₹1,000</button>
                <button type="button" onclick="CrmModule.setPaymentAmount(2000)" class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-slate-700 dark:text-slate-300 font-bold text-[10px] border border-slate-200 dark:border-slate-700">₹2,000</button>
                <button type="button" onclick="CrmModule.setPaymentAmount(5000)" class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-slate-700 dark:text-slate-300 font-bold text-[10px] border border-slate-200 dark:border-slate-700">₹5,000</button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input type="number" id="crmHisabPayAmount" placeholder="Amount (₹)" min="1" class="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-emerald-600 focus:border-emerald-500 focus:outline-none">
                <input type="date" id="crmHisabPayDate" value="${new Date().toISOString().split('T')[0]}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none">
                <select id="crmHisabPayMode" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-medium focus:border-emerald-500 focus:outline-none">
                  <option value="Cash">💵 Cash</option>
                  <option value="UPI / Online">📱 UPI / GPay</option>
                  <option value="Bank Transfer">🏦 Bank Transfer</option>
                  <option value="Cheque">📝 Cheque</option>
                </select>
              </div>

              <div class="flex gap-2">
                <input type="text" id="crmHisabPayNote" placeholder="Payment Note (e.g. Received at plant/counter)" class="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none">
                <button onclick="CrmModule.addPayment('${id}')" class="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition shadow-sm whitespace-nowrap">
                  + Record Pay
                </button>
              </div>
            </div>

            <!-- Payments History List -->
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Receipts Log</span>
              <div class="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                ${(primaryRecord.payments || []).slice().reverse().map((p, i) => `
                  <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2 shadow-sm">
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5">
                        <span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 uppercase">
                          ${p.mode || 'Cash'}
                        </span>
                        <span class="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">${p.note || 'Payment Received'}</span>
                      </div>
                      <span class="text-[10px] text-slate-400 font-mono">${this.fmtDate(p.date)}</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="font-mono font-black text-emerald-600 text-xs">₹${Number(p.amount).toLocaleString()}</span>
                      <button onclick="CrmModule.deletePayment('${id}', ${primaryRecord.payments.length - 1 - i})" class="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-500 text-xs" title="Delete payment receipt">🗑️</button>
                    </div>
                  </div>
                `).join('') || '<div class="text-center py-6 text-slate-400 text-xs">No payments recorded yet</div>'}
              </div>
            </div>
          </div>
        </div>

        <!-- 4. ORDERS CONTRIBUTING TO BILL -->
        <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <span>📦</span> Delivery Orders (${clientOrders.length})
            </span>
            <span class="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
              Total: ₹${Math.round(totalBillFromOrders).toLocaleString()}
            </span>
          </div>
          <div class="max-h-36 overflow-y-auto space-y-1 pr-1">
            ${clientOrders.map(o => `
              <div class="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="font-mono font-bold text-sky-600 dark:text-sky-400 text-[11px]">${this.fmtDate(o.date || o.createdAt)}</span>
                  <span class="text-slate-500 truncate">${o.qty || 0} pcs @ ₹${o.price || 0}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="font-mono font-bold text-slate-900 dark:text-white">₹${((Number(o.qty) || 0) * (Number(o.price) || 0)).toLocaleString()}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  setPaymentAmount(amount) {
    const el = document.getElementById('crmHisabPayAmount');
    if (el) {
      el.value = amount;
      el.focus();
    }
  },

  sendHisabStatementWa(id) {
    const primaryRecord = this.customers.find(x => x.id === id);
    if (!primaryRecord) return;
    const clientOrders = this.customers.filter(x => x.phone === primaryRecord.phone && x.status !== 'prospect' && x.status !== 'birddog');
    let totalBillFromOrders = 0;
    clientOrders.forEach(o => {
      totalBillFromOrders += (Number(o.qty) || 0) * (Number(o.price) || 0);
    });
    const totalPaid = (primaryRecord.payments || []).reduce((sum, p) => sum + Number(p.amount), 0);
    const totalManualDue = (primaryRecord.manualDues || []).reduce((sum, d) => sum + Number(d.amount), 0);
    const totalGross = totalBillFromOrders + totalManualDue;
    const due = Math.max(0, totalGross - totalPaid);

    const msg = encodeURIComponent(`*Dripza Water — Account Statement*\nClient: *${primaryRecord.name}*\nTotal Orders Billed: ₹${Math.round(totalBillFromOrders).toLocaleString()}\nExtra Charges/Dues: ₹${Math.round(totalManualDue).toLocaleString()}\nTotal Payments Received: ₹${Math.round(totalPaid).toLocaleString()}\n*Current Net Due: ₹${Math.round(due).toLocaleString()}*\n\nThank you for choosing Dripza Water!`);
    this.waMsg(primaryRecord.id, primaryRecord.phone, this.getNameForMsg(primaryRecord.name), msg);
  },

  addManualDue(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    const amount = Number(document.getElementById('crmHisabDueAmount')?.value);
    const date = document.getElementById('crmHisabDueDate')?.value;
    const note = document.getElementById('crmHisabDueNote')?.value?.trim() || 'Extra Due / Charge';
    if (!amount || amount <= 0) { this.showToast('Please enter valid due amount', 'error'); return; }
    if (!date) { this.showToast('Please select date', 'error'); return; }

    this.saveStateToHistory();
    if (!c.manualDues) c.manualDues = [];
    c.manualDues.push({ amount, date, note, timestamp: Date.now() });
    this.save();
    if (window.GoogleSheetSync) window.GoogleSheetSync.upsertCustomer(c);
    this.renderHisabContent(id);
    this.showToast('Extra due recorded', 'success');
  },

  deleteManualDue(id, index) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    if (confirm('Delete this due entry?')) {
      this.saveStateToHistory();
      c.manualDues.splice(index, 1);
      this.save();
      if (window.GoogleSheetSync) window.GoogleSheetSync.upsertCustomer(c);
      this.renderHisabContent(id);
      this.showToast('Due entry removed', 'success');
    }
  },

  addPayment(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    const amount = Number(document.getElementById('crmHisabPayAmount')?.value);
    const date = document.getElementById('crmHisabPayDate')?.value;
    const mode = document.getElementById('crmHisabPayMode')?.value || 'Cash';
    const note = document.getElementById('crmHisabPayNote')?.value?.trim() || 'Payment Received';
    if (!amount || amount <= 0) { this.showToast('Please enter valid payment amount', 'error'); return; }
    if (!date) { this.showToast('Please select date', 'error'); return; }

    this.saveStateToHistory();
    if (!c.payments) c.payments = [];
    c.payments.push({ amount, date, mode, note, timestamp: Date.now() });
    this.save();
    if (window.GoogleSheetSync) window.GoogleSheetSync.upsertCustomer(c);
    this.renderHisabContent(id);
    this.showToast('Payment receipt recorded', 'success');
  },

  deletePayment(id, index) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    if (confirm('Delete this payment receipt?')) {
      this.saveStateToHistory();
      c.payments.splice(index, 1);
      this.save();
      if (window.GoogleSheetSync) window.GoogleSheetSync.upsertCustomer(c);
      this.renderHisabContent(id);
      this.showToast('Payment receipt removed', 'success');
    }
  },

  /* ── BIRDDOG HISAB MODAL ── */
  openBirddogHisabModal(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    if (!c.payments) c.payments = [];
    if (!c.referrals) c.referrals = [];

    this.renderBirddogHisabContent(id);
    document.getElementById('crmBirddogHisabModal')?.classList.remove('hidden');
  },

  closeBirddogHisabModal() {
    document.getElementById('crmBirddogHisabModal')?.classList.add('hidden');
    this.refreshActiveTab();
    const cId = document.getElementById('crmBirddogHisabContent')?.dataset.id;
    if (cId) this.showDetail(cId);
  },

  renderBirddogHisabContent(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;

    const totalRefs = (c.referrals || []).reduce((sum, r) => sum + Number(r.qty), 0);
    const totalPaid = (c.payments || []).reduce((sum, p) => sum + Number(p.amount), 0);

    const container = document.getElementById('crmBirddogHisabContent');
    if (!container) return;
    container.dataset.id = id;

    container.innerHTML = `
      <div class="space-y-4">
        <!-- 1. BIRDDOG HEADER BANNER -->
        <div class="p-4 rounded-2xl bg-gradient-to-r from-purple-900 via-slate-900 to-purple-950 text-white border border-purple-700/50 shadow-lg flex items-center justify-between flex-wrap gap-3">
          <div class="flex items-center gap-3.5">
            <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-700 flex items-center justify-center text-white font-black text-lg shadow-md">
              ${this.initials(c.name)}
            </div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h4 class="text-base font-black tracking-tight">${c.name}</h4>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-200">
                  🦅 Birddog Partner
                </span>
              </div>
              <p class="text-xs text-purple-200 mt-0.5">
                ${c.phone} · ${c.job || 'Referral Partner'}
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-200">
              ${totalRefs} Referred Clients
            </span>
          </div>
        </div>

        <!-- 2. METRICS DASHBOARD -->
        <div class="grid grid-cols-2 gap-3">
          <div class="p-3.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-500/20">
            <span class="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 block">Total Referrals</span>
            <div class="text-lg font-black font-mono text-purple-700 dark:text-purple-300 mt-1">${totalRefs} Clients</div>
            <span class="text-[10px] text-slate-500">${(c.referrals || []).length} Referral Entries</span>
          </div>

          <div class="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-500/20">
            <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">Commission Paid</span>
            <div class="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">₹${Math.round(totalPaid).toLocaleString()}</div>
            <span class="text-[10px] text-slate-500">${(c.payments || []).length} Commission Payments</span>
          </div>
        </div>

        <!-- 3. DUAL LEDGER -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- LEFT: REFERRAL LOG -->
          <div class="p-4 rounded-2xl border border-purple-500/20 bg-purple-500/[0.02] dark:bg-slate-800/30 space-y-3">
            <div class="flex items-center justify-between border-b border-purple-500/15 pb-2">
              <h5 class="text-xs font-black text-purple-600 dark:text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                <span>➕</span> Log New Referral
              </h5>
              <span class="text-[11px] font-mono font-bold text-purple-600">${totalRefs} Total</span>
            </div>

            <div class="space-y-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="number" id="crmBdRefQty" placeholder="Referral Count" min="1" value="1" class="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:border-purple-500 focus:outline-none">
                <input type="date" id="crmBdRefDate" value="${new Date().toISOString().split('T')[0]}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:border-purple-500 focus:outline-none">
              </div>
              <button onclick="CrmModule.addBirddogReferral('${id}')" class="w-full py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-black text-xs transition shadow-sm">
                + Record Referral
              </button>
            </div>

            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Referrals History</span>
              <div class="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                ${(c.referrals || []).slice().reverse().map((r, i) => `
                  <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2 shadow-sm">
                    <div>
                      <div class="text-xs font-bold text-purple-600 dark:text-purple-400">${r.qty} Client(s) Referred</div>
                      <span class="text-[10px] text-slate-400 font-mono">${this.fmtDate(r.date)}</span>
                    </div>
                    <button onclick="CrmModule.deleteBirddogReferral('${id}', ${c.referrals.length - 1 - i})" class="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-500 text-xs" title="Delete">🗑️</button>
                  </div>
                `).join('') || '<div class="text-center py-6 text-slate-400 text-xs">No referrals logged yet</div>'}
              </div>
            </div>
          </div>

          <!-- RIGHT: COMMISSION PAYMENTS -->
          <div class="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.02] dark:bg-slate-800/30 space-y-3">
            <div class="flex items-center justify-between border-b border-emerald-500/15 pb-2">
              <h5 class="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <span>💵</span> Commission Paid
              </h5>
              <span class="text-[11px] font-mono font-bold text-emerald-600">Total: ₹${Math.round(totalPaid).toLocaleString()}</span>
            </div>

            <div class="space-y-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="number" id="crmBdPayAmount" placeholder="Amount (₹)" min="1" class="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-emerald-600 focus:border-emerald-500 focus:outline-none">
                <input type="date" id="crmBdPayDate" value="${new Date().toISOString().split('T')[0]}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none">
              </div>
              <button onclick="CrmModule.addBirddogPayment('${id}')" class="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition shadow-sm">
                + Record Commission Payment
              </button>
            </div>

            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Commission Payment Log</span>
              <div class="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                ${(c.payments || []).slice().reverse().map((p, i) => `
                  <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2 shadow-sm">
                    <div>
                      <div class="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">₹${Number(p.amount).toLocaleString()}</div>
                      <span class="text-[10px] text-slate-400 font-mono">${this.fmtDate(p.date)}</span>
                    </div>
                    <button onclick="CrmModule.deleteBirddogPayment('${id}', ${c.payments.length - 1 - i})" class="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-500 text-xs" title="Delete">🗑️</button>
                  </div>
                `).join('') || '<div class="text-center py-6 text-slate-400 text-xs">No commission payments logged</div>'}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  addBirddogReferral(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    const qty = Number(document.getElementById('crmBdRefQty')?.value);
    const date = document.getElementById('crmBdRefDate')?.value;
    if (!qty || qty <= 0) { this.showToast('Please enter referral quantity', 'error'); return; }
    if (!date) { this.showToast('Please select date', 'error'); return; }

    this.saveStateToHistory();
    if (!c.referrals) c.referrals = [];
    c.referrals.push({ qty, date, timestamp: Date.now() });
    this.save();
    if (window.GoogleSheetSync) window.GoogleSheetSync.upsertCustomer(c);
    this.renderBirddogHisabContent(id);
    this.showToast('Referral log saved', 'success');
  },

  deleteBirddogReferral(id, index) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    if (confirm('Delete this referral entry?')) {
      this.saveStateToHistory();
      c.referrals.splice(index, 1);
      this.save();
      if (window.GoogleSheetSync) window.GoogleSheetSync.upsertCustomer(c);
      this.renderBirddogHisabContent(id);
      this.showToast('Referral log deleted', 'success');
    }
  },

  addBirddogPayment(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    const amount = Number(document.getElementById('crmBdPayAmount')?.value);
    const date = document.getElementById('crmBdPayDate')?.value;
    if (!amount || amount <= 0) { this.showToast('Please enter payment amount', 'error'); return; }
    if (!date) { this.showToast('Please select date', 'error'); return; }

    this.saveStateToHistory();
    if (!c.payments) c.payments = [];
    c.payments.push({ amount, date, timestamp: Date.now() });
    this.save();
    if (window.GoogleSheetSync) window.GoogleSheetSync.upsertCustomer(c);
    this.renderBirddogHisabContent(id);
    this.showToast('Commission payment saved', 'success');
  },

  deleteBirddogPayment(id, index) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    if (confirm('Delete this payment receipt?')) {
      this.saveStateToHistory();
      c.payments.splice(index, 1);
      this.save();
      if (window.GoogleSheetSync) window.GoogleSheetSync.upsertCustomer(c);
      this.renderBirddogHisabContent(id);
      this.showToast('Payment receipt removed', 'success');
    }
  },

  /* ── ADD & EDIT CUSTOMER / PROSPECT MODALS ── */
  openAddModal(statusType = 'customer') {
    this.editingId = null;
    this.populateBirddogsDropdown();

    document.getElementById('crmCustomerModalTitle').textContent = statusType === 'prospect' ? 'Add New Prospect' : 'Add New Customer';
    document.getElementById('crmCustomerSaveBtn').textContent = 'Save Customer';

    ['name', 'company', 'phone', 'size', 'qty', 'cost', 'price', 'date', 'delivered_date', 'followup', 'ref', 'job', 'personal', 'notes'].forEach(f => {
      const el = document.getElementById('crm_f_' + f);
      if (el) el.value = '';
    });

    const refSelect = document.getElementById('crm_f_ref_select');
    const refInput = document.getElementById('crm_f_ref');
    if (refSelect) refSelect.value = '';
    if (refInput) { refInput.style.display = 'none'; refInput.value = ''; }

    const today = new Date().toISOString().split('T')[0];
    const dateEl = document.getElementById('crm_f_date');
    if (dateEl) dateEl.value = today;

    const delDateEl = document.getElementById('crm_f_delivered_date');
    if (delDateEl) delDateEl.value = today;

    const statusEl = document.getElementById('crm_f_status');
    if (statusEl) statusEl.value = statusType;

    const typeEl = document.getElementById('crm_f_type');
    if (typeEl) typeEl.value = 'corporate';

    this.updateCustomerModalTotals();
    document.getElementById('crmCustomerModal')?.classList.remove('hidden');
  },

  openEditModal(id) {
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    this.editingId = id;
    this.populateBirddogsDropdown();

    document.getElementById('crmCustomerModalTitle').textContent = c.status === 'prospect' ? 'Edit Prospect Profile' : 'Edit Customer Profile';
    document.getElementById('crmCustomerSaveBtn').textContent = 'Update Profile';

    document.getElementById('crm_f_status').value = c.status || 'customer';
    document.getElementById('crm_f_name').value = c.name || '';
    document.getElementById('crm_f_company').value = c.company || '';
    document.getElementById('crm_f_phone').value = c.phone || '';
    document.getElementById('crm_f_type').value = c.type || 'corporate';
    const sizeEl = document.getElementById('crm_f_size');
    if (sizeEl) sizeEl.value = c.bottleSize || '';
    document.getElementById('crm_f_qty').value = c.qty || '';
    const costEl = document.getElementById('crm_f_cost');
    if (costEl) costEl.value = c.costPrice ?? '';
    document.getElementById('crm_f_price').value = c.price || '';
    this.updateCustomerModalTotals();
    document.getElementById('crm_f_date').value = c.date || (c.createdAt ? c.createdAt.split('T')[0] : '');
    const delDateEl = document.getElementById('crm_f_delivered_date');
    if (delDateEl) delDateEl.value = c.deliveredDate || c.date || '';
    document.getElementById('crm_f_followup').value = c.followup || '';

    const refVal = c.ref || '';
    const select = document.getElementById('crm_f_ref_select');
    const input = document.getElementById('crm_f_ref');
    input.value = refVal;

    const isBirddog = this.customers.some(x => x.status === 'birddog' && x.name === refVal);
    if (refVal === '') {
      select.value = '';
      input.style.display = 'none';
    } else if (isBirddog) {
      select.value = refVal;
      input.style.display = 'none';
    } else {
      select.value = '__other__';
      input.style.display = 'block';
    }

    document.getElementById('crm_f_job').value = c.job || '';
    document.getElementById('crm_f_personal').value = c.personal || '';
    document.getElementById('crm_f_notes').value = c.notes || '';

    document.getElementById('crmDetailModal')?.classList.add('hidden');
    document.getElementById('crmCustomerModal')?.classList.remove('hidden');
  },

  openNewOrderForClient(phone) {
    const c = this.customers.find(x => x.phone === phone);
    if (!c) return;
    this.openAddModal('customer');
    document.getElementById('crm_f_name').value = c.name || '';
    document.getElementById('crm_f_company').value = c.company || '';
    document.getElementById('crm_f_phone').value = c.phone || '';
    document.getElementById('crm_f_job').value = c.job || '';
    document.getElementById('crm_f_type').value = c.type || 'corporate';
    const sizeEl = document.getElementById('crm_f_size');
    if (sizeEl) sizeEl.value = c.bottleSize || '';
    document.getElementById('crm_f_ref').value = c.ref || '';
  },

  populateBirddogsDropdown() {
    const birddogs = this.customers.filter(c => c.status === 'birddog');
    const select = document.getElementById('crm_f_ref_select');
    if (select) {
      let optionsHtml = '<option value="">Direct / None</option>';
      birddogs.forEach(b => {
        optionsHtml += `<option value="${b.name}">${b.name}</option>`;
      });
      optionsHtml += '<option value="__other__">Other Referral (Type below)...</option>';
      select.innerHTML = optionsHtml;
    }
  },

  handleRefSelectChange() {
    const select = document.getElementById('crm_f_ref_select');
    const input = document.getElementById('crm_f_ref');
    if (select.value === '__other__') {
      input.style.display = 'block';
      input.value = '';
      input.focus();
    } else {
      input.style.display = 'none';
      input.value = select.value;
    }
  },

  updateCustomerModalTotals() {
    const qty = parseFloat(document.getElementById('crm_f_qty')?.value) || 0;
    const cost = parseFloat(document.getElementById('crm_f_cost')?.value) || 0;
    const sell = parseFloat(document.getElementById('crm_f_price')?.value) || 0;

    const totalSale = qty * sell;
    const totalProfit = (sell - cost) * qty;

    const saleEl = document.getElementById('crm_f_total_sale');
    const profitEl = document.getElementById('crm_f_total_profit');
    if (saleEl) {
      saleEl.textContent = `₹${Math.round(totalSale).toLocaleString('en-IN')}`;
    }
    if (profitEl) {
      profitEl.textContent = `₹${Math.round(totalProfit).toLocaleString('en-IN')}`;
      profitEl.className = `font-mono font-extrabold ${
        totalProfit < 0
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-emerald-600 dark:text-emerald-400'
      }`;
    }
  },

  saveCustomer() {
    const name = document.getElementById('crm_f_name')?.value.trim();
    const company = document.getElementById('crm_f_company')?.value.trim();
    const phone = document.getElementById('crm_f_phone')?.value.trim();

    if (!name || !phone) {
      alert('Please enter both client name and contact phone.');
      return;
    }

    this.saveStateToHistory();
    const data = {
      name, company, phone,
      status: document.getElementById('crm_f_status')?.value || 'customer',
      type: document.getElementById('crm_f_type')?.value || 'corporate',
      bottleSize: document.getElementById('crm_f_size')?.value || '',
      qty: parseInt(document.getElementById('crm_f_qty')?.value) || 0,
      costPrice: parseFloat(document.getElementById('crm_f_cost')?.value) || 0,
      price: parseFloat(document.getElementById('crm_f_price')?.value) || 0,
      date: document.getElementById('crm_f_date')?.value || new Date().toISOString().split('T')[0],
      deliveredDate: document.getElementById('crm_f_delivered_date')?.value || '',
      followup: document.getElementById('crm_f_followup')?.value || '',
      ref: document.getElementById('crm_f_ref')?.value.trim() || '',
      job: document.getElementById('crm_f_job')?.value.trim() || '',
      personal: document.getElementById('crm_f_personal')?.value.trim() || '',
      notes: document.getElementById('crm_f_notes')?.value.trim() || '',
    };

    let savedRecord = null;
    if (this.editingId) {
      const idx = this.customers.findIndex(c => c.id === this.editingId);
      if (idx >= 0) {
        this.customers[idx] = { ...this.customers[idx], ...data };
        savedRecord = this.customers[idx];
      }
    } else {
      data.id = 'crm-' + Date.now().toString();
      data.createdAt = new Date().toISOString().split('T')[0];
      data.payments = [];
      data.manualDues = [];
      data.production = {
        labelDesign: false,
        labelPrinting: false,
        bottleFilling: false,
        shrinkWrap: false,
        qualityCheck: false,
        delivery: false
      };

      // Link to birddog referral count
      let linkedBirddog = null;
      if (data.ref) {
        const bd = this.customers.find(x => x.status === 'birddog' && x.name === data.ref);
        if (bd) {
          if (!bd.referrals) bd.referrals = [];
          bd.referrals.push({ qty: 1, date: data.date, timestamp: Date.now(), customerId: data.id });
          linkedBirddog = bd;
        }
      }

      this.customers.unshift(data);
      savedRecord = data;
      if (window.GoogleSheetSync && linkedBirddog) {
        window.GoogleSheetSync.upsertCustomer(linkedBirddog);
      }
    }

    if (savedRecord && savedRecord.status !== 'birddog' && savedRecord.type !== 'birddog') {
      if (savedRecord.followup) {
        this.syncCustomerFollowup(savedRecord.phone, savedRecord.followup, { lastWaSent: '', waClickedAt: 0 });
      } else {
        const targetPhone = this.normalizePhone(savedRecord.phone);
        const existingWithFu = this.customers.find(x => x.id !== savedRecord.id && x.status !== 'birddog' && x.type !== 'birddog' && this.normalizePhone(x.phone) === targetPhone && x.followup);
        if (existingWithFu) {
          savedRecord.followup = existingWithFu.followup;
        }
      }
    }

    this.save();
    if (window.GoogleSheetSync && savedRecord) {
      window.GoogleSheetSync.upsertCustomer(savedRecord);
    }
    document.getElementById('crmCustomerModal')?.classList.add('hidden');
    this.refreshActiveTab();

    if (!document.getElementById('crmClientHistoryModal')?.classList.contains('hidden')) {
      this.showClientHistory(phone);
    }

    this.showToast('✓ Customer profile saved successfully', 'success');
  },

  /* ── ADD & EDIT BIRDDOG MODALS ── */
  openAddBirddogModal() {
    this.editingBirddogId = null;
    document.getElementById('crmBirddogModalTitle').textContent = 'Add New Birddog Partner';
    document.getElementById('crmBirddogSaveBtn').textContent = 'Save Partner';

    ['name', 'phone', 'job', 'qty', 'price', 'date', 'followup', 'notes'].forEach(f => {
      const el = document.getElementById('crm_b_' + f);
      if (el) el.value = '';
    });

    document.getElementById('crmBirddogModal')?.classList.remove('hidden');
  },

  openEditBirddogModal(id) {
    const c = this.customers.find(x => String(x.id) === String(id));
    if (!c) return;
    this.editingBirddogId = c.id;

    const totalRefs = c.referrals && c.referrals.length
      ? c.referrals.reduce((sum, r) => sum + (Number(r.qty) || 0), 0)
      : (c.qty || '');
    const totalPaid = c.payments && c.payments.length
      ? c.payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      : (c.price || '');

    document.getElementById('crmBirddogModalTitle').textContent = 'Edit Birddog Partner';
    document.getElementById('crmBirddogSaveBtn').textContent = 'Update Partner';

    document.getElementById('crm_b_name').value = c.name || '';
    document.getElementById('crm_b_phone').value = c.phone || '';
    document.getElementById('crm_b_job').value = c.job || '';
    document.getElementById('crm_b_qty').value = totalRefs;
    document.getElementById('crm_b_price').value = totalPaid;
    document.getElementById('crm_b_date').value = c.date || '';
    document.getElementById('crm_b_followup').value = c.followup || '';
    document.getElementById('crm_b_notes').value = c.notes || '';

    document.getElementById('crmDetailModal')?.classList.add('hidden');
    document.getElementById('crmBirddogModal')?.classList.remove('hidden');
  },

  saveBirddog() {
    const name = document.getElementById('crm_b_name')?.value.trim();
    const phone = document.getElementById('crm_b_phone')?.value.trim();

    if (!name || !phone) {
      alert('Please enter partner name and phone.');
      return;
    }

    this.saveStateToHistory();
    const data = {
      name, phone,
      status: 'birddog',
      type: 'birddog',
      job: document.getElementById('crm_b_job')?.value.trim() || '',
      qty: parseInt(document.getElementById('crm_b_qty')?.value) || 0,
      price: parseFloat(document.getElementById('crm_b_price')?.value) || 0,
      date: document.getElementById('crm_b_date')?.value || new Date().toISOString().split('T')[0],
      followup: document.getElementById('crm_b_followup')?.value || '',
      notes: document.getElementById('crm_b_notes')?.value.trim() || '',
    };

    let savedBirddog = null;
    if (this.editingBirddogId) {
      const idx = this.customers.findIndex(c => String(c.id) === String(this.editingBirddogId));
      if (idx >= 0) {
        const existing = this.customers[idx];
        const oldName = existing.name;
        const updated = { ...existing, ...data };

        // Sync referrals array if it exists so edited qty is reflected everywhere
        if (Array.isArray(existing.referrals) && existing.referrals.length > 0) {
          const currentRefs = existing.referrals.reduce((s, r) => s + (Number(r.qty) || 0), 0);
          if (data.qty !== currentRefs) {
            if (data.qty <= 0) {
              updated.referrals = [];
            } else if (data.qty > currentRefs) {
              updated.referrals = [
                ...existing.referrals,
                { qty: data.qty - currentRefs, date: data.date, timestamp: Date.now(), note: 'Manual Edit' }
              ];
            } else {
              updated.referrals = [
                { qty: data.qty, date: data.date, timestamp: Date.now(), note: 'Manual Edit' }
              ];
            }
          }
        }

        // Sync payments array if it exists so edited commission paid is reflected everywhere
        if (Array.isArray(existing.payments) && existing.payments.length > 0) {
          const currentPaid = existing.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
          if (data.price !== currentPaid) {
            if (data.price <= 0) {
              updated.payments = [];
            } else if (data.price > currentPaid) {
              updated.payments = [
                ...existing.payments,
                { amount: data.price - currentPaid, date: data.date, timestamp: Date.now(), note: 'Manual Edit' }
              ];
            } else {
              updated.payments = [
                { amount: data.price, date: data.date, timestamp: Date.now(), note: 'Manual Edit' }
              ];
            }
          }
        }

        // Keep linked customers' ref name updated if Birddog was renamed
        if (oldName && oldName !== data.name) {
          this.customers.forEach(c => {
            if (c.status !== 'birddog' && c.ref === oldName) {
              c.ref = data.name;
            }
          });
        }

        this.customers[idx] = updated;
        savedBirddog = updated;
      }
      this.editingBirddogId = null;
    } else {
      data.id = 'crm-bd-' + Date.now().toString();
      data.createdAt = new Date().toISOString().split('T')[0];
      data.referrals = [];
      data.payments = [];
      this.customers.unshift(data);
      savedBirddog = data;
    }

    this.save();
    if (window.GoogleSheetSync && savedBirddog) {
      window.GoogleSheetSync.upsertCustomer(savedBirddog);
    }
    document.getElementById('crmBirddogModal')?.classList.add('hidden');
    this.refreshActiveTab();
    this.showToast('✓ Birddog partner saved successfully', 'success');
  },

  /* ── LEAFLET INTERACTIVE MAP PICKER ── */
  openMapModal() {
    document.getElementById('crmMapModal')?.classList.remove('hidden');

    if (!this.map && window.L) {
      this.map = L.map('crmMapView', {
        zoomControl: true,
        attributionControl: true
      }).setView([22.5726, 88.3639], 12); // Kolkata default

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        subdomains: ['a', 'b', 'c'],
        attribution: '© OpenStreetMap contributors'
      }).addTo(this.map);

      if (L.Control.Geocoder) {
        L.Control.geocoder({
          defaultMarkGeocode: false,
          placeholder: "Search location on map..."
        }).on('markgeocode', (e) => {
          const bbox = e.geocode.bbox;
          const poly = L.polygon([
            bbox.getSouthEast(),
            bbox.getNorthEast(),
            bbox.getNorthWest(),
            bbox.getSouthWest()
          ]);
          this.map.fitBounds(poly.getBounds());
          this.marker.setLatLng(e.geocode.center);
          this.updateAddress(e.geocode.center);
        }).addTo(this.map);
      }

      this.marker = L.marker([22.5726, 88.3639], { draggable: true }).addTo(this.map);

      this.marker.on('dragend', (e) => {
        this.updateAddress(this.marker.getLatLng());
      });

      this.map.on('click', (e) => {
        this.marker.setLatLng(e.latlng);
        this.updateAddress(e.latlng);
      });

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          pos => {
            const latlng = [pos.coords.latitude, pos.coords.longitude];
            this.map.setView(latlng, 14);
            this.marker.setLatLng(latlng);
            this.updateAddress({ lat: latlng[0], lng: latlng[1] });
          },
          err => {
            // If location access is denied or blocked, fallback to default Kolkata center
            this.updateAddress({ lat: 22.5726, lng: 88.3639 });
          },
          { timeout: 8000, enableHighAccuracy: false }
        );
      } else {
        this.updateAddress({ lat: 22.5726, lng: 88.3639 });
      }
    }

    if (this.map) {
      setTimeout(() => this.map.invalidateSize(), 150);
      setTimeout(() => this.map.invalidateSize(), 400);
    }
  },

  updateAddress(latlng) {
    const addressBox = document.getElementById('crmMapAddress');
    if (addressBox) addressBox.innerText = "Resolving street address...";

    // Primary: OpenStreetMap Nominatim
    fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latlng.lat}&lon=${latlng.lng}&format=json`)
      .then(r => r.json())
      .then(data => {
        if (data && data.display_name) {
          this.selectedAddress = data.display_name.replace(', India', '');
          if (addressBox) addressBox.innerText = this.selectedAddress;
        } else {
          throw new Error('No address found');
        }
      })
      .catch(() => {
        // Fallback: BigDataCloud Reverse Geocoding API (client friendly, CORS enabled, no auth)
        fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latlng.lat}&longitude=${latlng.lng}&localityLanguage=en`)
          .then(r => r.json())
          .then(data => {
            const parts = [data.locality || data.city, data.principalSubdivision, data.postcode].filter(Boolean);
            this.selectedAddress = parts.length > 0 ? parts.join(', ') : `${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`;
            if (addressBox) addressBox.innerText = this.selectedAddress;
          })
          .catch(() => {
            this.selectedAddress = `${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`;
            if (addressBox) addressBox.innerText = this.selectedAddress;
          });
      });
  },

  confirmMapLocation() {
    const jobInput = document.getElementById('crm_f_job');
    if (jobInput && this.selectedAddress) {
      jobInput.value = this.selectedAddress;
    }
    document.getElementById('crmMapModal')?.classList.add('hidden');
  },

  /* ── IMPORT & EXPORT JSON DATA & AUTO-SAVE ── */
  initAutoSave() {
    if (this._autoSaveTimer) clearInterval(this._autoSaveTimer);
    this._autoSaveTimer = setInterval(() => {
      this.autoSaveToFile();
    }, 5000);
  },

  async autoSaveToFile() {
    if (!this.fileHandle || !this.isDirty || this.isWritingFile) return;

    try {
      this.isWritingFile = true;
      const payload = {
        app: 'Dripza Water CRM',
        version: '2.4',
        exportedAt: new Date().toISOString(),
        customers: this.customers
      };
      const json = JSON.stringify(payload, null, 2);

      if (this.fileHandle.queryPermission) {
        const perm = await this.fileHandle.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted') {
          this.isWritingFile = false;
          return;
        }
      }

      const writable = await this.fileHandle.createWritable();
      await writable.write(json);
      await writable.close();
      this.isDirty = false;
      this.lastAutoSavedAt = new Date();
      this.updateAutoSaveStatusUI();
    } catch (err) {
      console.warn('Silent auto-save skipped:', err);
    } finally {
      this.isWritingFile = false;
    }
  },

  updateAutoSaveStatusUI() {
    const saveBtn = document.getElementById('crmBtnSave');
    const indicator = document.getElementById('crmSaveIndicator');
    const btnText = document.getElementById('crmSaveBtnText');
    if (this.fileHandle) {
      if (indicator) indicator.classList.remove('hidden');
      if (saveBtn) {
        const timeStr = this.lastAutoSavedAt ? ` (Auto-saved: ${this.lastAutoSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })})` : '';
        saveBtn.title = `Auto-Save Active [${this.fileHandle.name || 'file'}] - Saving automatically every 5s${timeStr}`;
      }
      if (btnText && this.lastAutoSavedAt) {
        btnText.innerText = 'Saved ✓';
        setTimeout(() => {
          if (btnText && this.fileHandle) btnText.innerText = 'Save';
        }, 1500);
      }
    } else {
      if (indicator) indicator.classList.add('hidden');
      if (saveBtn) saveBtn.title = 'Save / Connect CRM JSON to Disk (Auto-save enabled once connected)';
      if (btnText) btnText.innerText = 'Save';
    }
  },

  async exportData(forceNew = false) {
    if (window.LocalFileSync) {
      return window.LocalFileSync.saveFile(forceNew);
    }
    const payload = {
      app: 'Dripza Water CRM',
      version: '2.4',
      exportedAt: new Date().toISOString(),
      customers: this.customers
    };
    const json = JSON.stringify(payload, null, 2);
    const dateStr = new Date().toISOString().split('T')[0];

    try {
      if (window.showSaveFilePicker) {
        if (!this.fileHandle || forceNew) {
          this.fileHandle = await window.showSaveFilePicker({
            suggestedName: `Dripza_BottleCRM_Backup_${dateStr}.json`,
            types: [{
              description: 'JSON Files',
              accept: { 'application/json': ['.json'] },
            }],
          });
        }

        // Verify write permission if needed
        if (this.fileHandle.queryPermission) {
          const perm = await this.fileHandle.queryPermission({ mode: 'readwrite' });
          if (perm !== 'granted') {
            const req = await this.fileHandle.requestPermission({ mode: 'readwrite' });
            if (req !== 'granted') {
              this.fileHandle = null;
              this.updateAutoSaveStatusUI();
              this.showToast('Write permission denied for file', 'error');
              return;
            }
          }
        }

        const writable = await this.fileHandle.createWritable();
        await writable.write(json);
        await writable.close();
        this.isDirty = false;
        this.lastAutoSavedAt = new Date();
        this.updateAutoSaveStatusUI();
        const fileName = this.fileHandle.name ? ` (${this.fileHandle.name})` : '';
        this.showToast(`✓ File connected & saved! Auto-saving every 5s${fileName}`, 'success');
      } else {
        // Fallback for browsers without File System Access API
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Dripza_BottleCRM_Backup_${dateStr}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.showToast('✓ CRM database exported as JSON', 'success');
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Export/Save error:', err);
        this.showToast('Error exporting data', 'error');
      }
    }
  },

  async openFile() {
    if (window.LocalFileSync) {
      return window.LocalFileSync.openFile();
    }
    try {
      if (window.showOpenFilePicker) {
        const [handle] = await window.showOpenFilePicker({
          types: [{
            description: 'JSON Files',
            accept: { 'application/json': ['.json'] },
          }],
        });
        this.fileHandle = handle;
        const file = await handle.getFile();
        const contents = await file.text();
        this.processImportContents(contents);
        this.updateAutoSaveStatusUI();
      } else {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = e => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = ev => this.processImportContents(ev.target.result);
            reader.readAsText(file);
          }
        };
        input.click();
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        this.showToast('Error opening file', 'error');
      }
    }
  },

  processImportContents(contents) {
    try {
      const parsed = JSON.parse(contents);
      let incoming = [];
      if (Array.isArray(parsed)) incoming = parsed;
      else if (parsed.customers && Array.isArray(parsed.customers)) incoming = parsed.customers;
      else {
        this.showToast('Invalid CRM file format', 'error');
        return;
      }

      if (confirm(`Import ${incoming.length} customer records? Current data will be safely updated.`)) {
        this.saveStateToHistory();
        this.customers = incoming;
        this.save();
        this.isDirty = false;
        this.refreshActiveTab();
        this.updateAutoSaveStatusUI();
        const fileTag = this.fileHandle ? ` [Auto-save active on ${this.fileHandle.name}]` : '';
        this.showToast(`✓ Loaded ${incoming.length} CRM client records${fileTag}`, 'success');
      }
    } catch (e) {
      this.showToast('Could not parse JSON file', 'error');
    }
  },

  /* ── NOTIFICATIONS LOGIC ── */
  initNotifications() {
    if ("Notification" in window && Notification.permission === 'granted') {
      setTimeout(() => this.checkFollowupNotifications(), 3000);
    }
  },

  async toggleNotificationPermission() {
    if (!("Notification" in window)) {
      this.showToast("Notifications not supported on this browser", "error");
      return;
    }
    if (Notification.permission === 'granted') {
      this.showToast('Desktop notifications active', 'success');
      this.checkFollowupNotifications(true);
    } else if (Notification.permission !== 'denied') {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        this.showToast('Desktop notifications enabled!', 'success');
        this.checkFollowupNotifications(true);
      } else {
        this.showToast('Notification permission denied', 'error');
      }
    } else {
      alert("Notifications are currently blocked. Please enable them in your browser site permissions.");
    }
  },

  checkFollowupNotifications(force = false) {
    if (!("Notification" in window) || Notification.permission !== 'granted') return;

    const today = new Date().toISOString().split('T')[0];
    const lastCheckKey = 'dripza_fu_notified_' + today;
    if (!force && sessionStorage.getItem(lastCheckKey)) return;

    const pendingToday = this.customers.filter(c => {
      const d = this.daysUntil(c.followup);
      const doneToday = c.lastDoneDate === today;
      return (d !== null && d <= 0) && !doneToday;
    });

    if (pendingToday.length > 0) {
      const names = pendingToday.slice(0, 3).map(c => c.name).join(', ');
      const extra = pendingToday.length > 3 ? ` & ${pendingToday.length - 3} others` : '';
      const title = `🔔 Dripza CRM: ${pendingToday.length} Client Follow-ups Due Today!`;
      const body = `${names}${extra} - Tap to review and send WhatsApp pings.`;

      const n = new Notification(title, {
        body: body,
        icon: './Dripza Water CRM App/favicon.png'
      });
      n.onclick = () => {
        window.focus();
        App.navigate('crm', 'Follow-up');
        n.close();
      };
      sessionStorage.setItem(lastCheckKey, 'true');
    }
  },

  showToast(msg, type = 'info') {
    const t = document.getElementById('crmToast');
    if (t) {
      t.textContent = msg;
      t.className = `show ${type}`;
      setTimeout(() => {
        t.className = '';
      }, 3200);
    }
    if (window.Toast && typeof window.Toast.show === 'function') {
      window.Toast.show(msg, type);
    }
  }
};

// Auto-initialize CrmModule on script load
if (typeof window !== 'undefined') {
  window.CrmModule = CrmModule;
  document.addEventListener('DOMContentLoaded', () => {
    CrmModule.init();
  });
}
