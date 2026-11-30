/**
 * Dripza Water - Initial Database & Business State
 */

const DEFAULT_DATABASE = {
  // Business Metadata
  business: {
    name: "DRIPZA WATER",
    tagline: "Pure Mineral Packaged Drinking Water",
    brandColor: "#0284c7",
    phone: "+91 98765 43210",
    email: "contact@dripzawater.com",
    address: "Plot No. 42, Industrial Growth Center, Kolkata, West Bengal - 700091",
    fssai: "12823019000452",
    bisLicense: "CM/L-8400192384",
    gstin: "19AAACD4928P1Z8",
    currency: "₹"
  },

  // 01 - BUSINESS IDEAS
  ideas: [
    {
      id: "idea-1",
      category: "New Ideas",
      title: "Customized Wedding & Event Miniature Bottles (250ml)",
      description: "Offer customized photo and groom/bride name printed 250ml premium bottles for weddings and VIP corporate gatherings in Kolkata.",
      priority: "High",
      impact: "High",
      status: "In Progress",
      tags: ["Events", "Custom Branding", "High Margin"],
      date: "2026-09-15"
    },
    {
      id: "idea-2",
      category: "New Ideas",
      title: "QR Code on Bottle with Freshness & TDS Batch Verification",
      description: "Print dynamic QR code on label where consumers scan to see actual lab batch report (TDS, pH, Pack date). Builds ultra trust.",
      priority: "Medium",
      impact: "High",
      status: "Backlog",
      tags: ["Tech", "Transparency", "Quality"],
      date: "2026-09-20"
    },
    {
      id: "idea-3",
      category: "Marketing Ideas",
      title: "Exclusive Cafe Tabletop Co-Branding Program",
      description: "Offer top 20 cafes free custom-branded acrylic table stands if they exclusively serve Dripza 500ml glass/PET bottles.",
      priority: "High",
      impact: "High",
      status: "Active",
      tags: ["B2B Sales", "Cafes", "Partnership"],
      date: "2026-09-22"
    },
    {
      id: "idea-4",
      category: "Marketing Ideas",
      title: "Marathon & College Fest Hydration Partner",
      description: "Sponsor hydration points at local half-marathons and tech-fests in exchange for banner placement and social media tags.",
      priority: "Medium",
      impact: "Medium",
      status: "Planned",
      tags: ["Branding", "Youth", "Sponsorship"],
      date: "2026-09-28"
    },
    {
      id: "idea-5",
      category: "Product Ideas",
      title: "Natural Electrolyte Enhanced Alkaline Water (pH 8.5+)",
      description: "Introduce a premium blue-tinted matte bottle line with ionized minerals, targeting gyms, sports clubs, and luxury hotels.",
      priority: "Medium",
      impact: "High",
      status: "Research",
      tags: ["Premium", "Alkaline", "Fitness"],
      date: "2026-09-10"
    },
    {
      id: "idea-6",
      category: "Product Ideas",
      title: "20 Liter Smart Dispensers for IT Corporate Offices",
      description: "Monthly subscription package for corporate offices with sanitised 20L jars and bottom-load sleek hot/cold dispensers.",
      priority: "High",
      impact: "High",
      status: "In Progress",
      tags: ["B2B", "Recurring", "Subscription"],
      date: "2026-09-18"
    },
    {
      id: "idea-7",
      category: "Future Plans",
      title: "Automated Blow Moulding Line Expansion (Phase 2)",
      description: "Upgrade from semi-automatic 2-cavity to fully automatic 4-cavity blow moulding machine (capacity: 4000 bottles/hr).",
      priority: "High",
      impact: "Very High",
      status: "Q2 2027",
      tags: ["Capex", "Automation", "Scale"],
      date: "2026-10-01"
    },
    {
      id: "idea-8",
      category: "Future Plans",
      title: "Eco-Friendly 100% rPET (Recycled PET) Bottle Launch",
      description: "Transition packaging to 100% certified food-grade recycled PET to gain eco-conscious hotel contracts.",
      priority: "Low",
      impact: "Medium",
      status: "2027",
      tags: ["Sustainability", "ESG"],
      date: "2026-09-25"
    }
  ],

  // 02 - PRODUCTS
  products: [
    {
      id: "prod-500ml",
      name: "Dripza Pure 500ml",
      type: "500ml Bottle",
      sku: "DRP-500-PET",
      volume: "500 ml",
      mrp: 10.0,
      wholesalePrice: 5.5,
      costPrice: 3.2,
      minOrderQty: "100 Cases (2400 bottles)",
      packSize: "24 Bottles / Shrink Pack",
      bottleWeight: "13.5 grams (Pet preform)",
      capType: "28mm Alaska Neck, Tamper Evident",
      labelSpec: "BOPP Pearlised Wrap-Around 38 Micron",
      cartonDimensions: "380 x 255 x 210 mm",
      shelfLife: "12 Months from MFD",
      status: "Active Production",
      description: "Best-selling size for cafes, restaurants, sweet shops, catering, and on-the-go hydration.",
      image: "bottle-500ml.png"
    },
    {
      id: "prod-1000ml",
      name: "Dripza Classic 1 Liter",
      type: "1L Bottle",
      sku: "DRP-1000-PET",
      volume: "1000 ml",
      mrp: 20.0,
      wholesalePrice: 10.5,
      costPrice: 6.1,
      minOrderQty: "50 Cases (600 bottles)",
      packSize: "12 Bottles / Shrink Pack",
      bottleWeight: "21.0 grams (Pet preform)",
      capType: "28mm Alaska Neck, Tamper Evident",
      labelSpec: "BOPP Pearlised Wrap-Around 38 Micron",
      cartonDimensions: "360 x 270 x 285 mm",
      shelfLife: "12 Months from MFD",
      status: "Active Production",
      description: "Standard table water size for fine-dining restaurants, banquet halls, travel & daily home use.",
      image: "bottle-1000ml.png"
    },
    {
      id: "prod-250ml",
      name: "Dripza Event Mini 250ml",
      type: "250ml Bottle",
      sku: "DRP-250-PET",
      volume: "250 ml",
      mrp: 6.0,
      wholesalePrice: 3.8,
      costPrice: 2.3,
      minOrderQty: "100 Cases (2800 bottles)",
      packSize: "28 Bottles / Shrink Pack",
      bottleWeight: "9.5 grams",
      capType: "28mm Alaska Neck",
      labelSpec: "Custom Co-branded BOPP / Paper Gloss",
      cartonDimensions: "350 x 220 x 180 mm",
      shelfLife: "12 Months",
      status: "Custom Orders",
      description: "Designed for luxury wedding events, press conferences, seminars, and VIP guest servings.",
      image: "bottle-250ml.png"
    },
    {
      id: "prod-20l",
      name: "Dripza Hydro 20L Jar",
      type: "Packaging",
      sku: "DRP-20L-JAR",
      volume: "20 Liters",
      mrp: 80.0,
      wholesalePrice: 45.0,
      costPrice: 22.0,
      minOrderQty: "10 Jars",
      packSize: "Individual Polycarbonate/PET Jar",
      bottleWeight: "700 grams (Reusable)",
      capType: "55mm Non-spill Seal Cap",
      labelSpec: "Heat Transfer Vinyl / Silk Screen Print",
      cartonDimensions: "N/A (Stackable)",
      shelfLife: "30 Days from MFD",
      status: "Active Production",
      description: "Heavy duty reusable jar for corporate offices, clinics, gymnasiums, and residences.",
      image: "jar-20l.png"
    }
  ],

  // 03 - PRODUCTION
  production: {
    rawMaterials: [
      { id: "rm-1", name: "PET Preforms (13.5g - 500ml)", stock: 45000, unit: "pcs", reorderLevel: 15000, unitCost: 1.45, supplier: "PlastoFlex Tech" },
      { id: "rm-2", name: "PET Preforms (21g - 1L)", stock: 22000, unit: "pcs", reorderLevel: 10000, unitCost: 2.10, supplier: "PlastoFlex Tech" },
      { id: "rm-3", name: "Alaska Plastic Caps (28mm Blue)", stock: 82000, unit: "pcs", reorderLevel: 25000, unitCost: 0.38, supplier: "NovaCaps India" },
      { id: "rm-4", name: "BOPP Pearlised Label Rolls (500ml)", stock: 55000, unit: "labels", reorderLevel: 20000, unitCost: 0.32, supplier: "Shree Print Pack" },
      { id: "rm-5", name: "BOPP Pearlised Label Rolls (1L)", stock: 30000, unit: "labels", reorderLevel: 12000, unitCost: 0.45, supplier: "Shree Print Pack" },
      { id: "rm-6", name: "LDPE Shrink Film (60 Micron)", stock: 480, unit: "kg", reorderLevel: 150, unitCost: 140.0, supplier: "Apex Polymer" },
      { id: "rm-7", name: "Mineral Dosing Salts (Magnesium + Potassium)", stock: 65, unit: "kg", reorderLevel: 20, unitCost: 280.0, supplier: "ChemPure Minerals" }
    ],
    processes: [
      { step: 1, name: "Raw Water Intake & Chlorination", desc: "Borewell raw water (TDS ~350-450) collected in Raw Water Tank & dosed with sodium hypochlorite for initial biocide control.", duration: "Continuous" },
      { step: 2, name: "Dual Media & Activated Carbon Filtration", desc: "Sand filters remove suspended particulates down to 30 microns. Carbon beds remove chlorine, odor, color & organic impurities.", duration: "Flow: 3000 LPH" },
      { step: 3, name: "Micron Bag & Cartridge Filtration", desc: "10 Micron & 5 Micron sediment filtration to protect RO membranes from colloidal fouling.", duration: "High Flow" },
      { step: 4, name: "Reverse Osmosis (RO) Demineralization", desc: "Dual stage RO system reduces TDS to <30 ppm and eliminates 99.8% heavy metals, fluorides, and contaminants.", duration: "Permeate: 2000 LPH" },
      { step: 5, name: "Remineralization & pH Balancing", desc: "Food-grade dosing of Magnesium Sulphate & Potassium Bicarbonate to achieve optimal taste and TDS 80-120 ppm.", duration: "Precision In-line" },
      { step: 6, name: "UV Sterilization, Ozonation & Bottling", desc: "Ultraviolet disinfection + Ozone generator dosing (0.2-0.4 ppm) followed by automated Rinser-Filler-Capper & Labeling in cleanroom.", duration: "Clean Room Class 10000" }
    ],
    machines: [
      { id: "m-1", name: "Automatic 3-in-1 RFC (Rinsing, Filling, Capping) Machine", capacity: "40 BPM (2400 BPH)", status: "Running", nextService: "2026-10-18", operator: "Subhashis M." },
      { id: "m-2", name: "Semi-Auto 2-Cavity PET Blow Moulding Machine", capacity: "1200 BPH", status: "Running", nextService: "2026-10-25", operator: "Rakesh Ghosh" },
      { id: "m-3", name: "BOPP Hot Melt Glue Labeling Machine", capacity: "3000 BPH", status: "Running", nextService: "2026-11-02", operator: "Bapi Das" },
      { id: "m-4", name: "Heavy Duty Chamber Shrink Wrapping Tunnel", capacity: "15 Packs/min", status: "Running", nextService: "2026-10-30", operator: "Sujit Dey" },
      { id: "m-5", name: "RO Plant (2000 LPH) with Sand/Carbon Columns", capacity: "2000 LPH", status: "Running", nextService: "2026-10-15", operator: "Technical Plant Incharge" }
    ],
    qcLogs: [
      { id: "qc-101", date: "2026-10-02 08:30 AM", batchNo: "DRP-261002-A", tds: 92, ph: 7.3, ozone: "0.32 ppm", coliform: "Absent (0/250ml)", taste: "Crisp & Clean", status: "PASSED", tester: "QC Lead T. Roy" },
      { id: "qc-100", date: "2026-10-01 02:00 PM", batchNo: "DRP-261001-B", tds: 95, ph: 7.4, ozone: "0.28 ppm", coliform: "Absent (0/250ml)", taste: "Crisp & Clean", status: "PASSED", tester: "QC Lead T. Roy" },
      { id: "qc-099", date: "2026-09-30 09:00 AM", batchNo: "DRP-260930-A", tds: 88, ph: 7.2, ozone: "0.30 ppm", coliform: "Absent (0/250ml)", taste: "Crisp & Clean", status: "PASSED", tester: "QC Lead T. Roy" }
    ]
  },

  // 04 - FINANCE
  finance: {
    unitCostBreakdown500ml: {
      preform: 1.45,
      cap: 0.38,
      label: 0.32,
      waterAndElectricity: 0.25,
      shrinkPackaging: 0.30,
      laborAndOverhead: 0.50,
      totalCost: 3.20,
      sellingWholesale: 5.50,
      retailMRP: 10.00,
      profitPerBottle: 2.30,
      marginPercent: 41.8
    },
    unitCostBreakdown1L: {
      preform: 2.10,
      cap: 0.38,
      label: 0.45,
      waterAndElectricity: 0.42,
      shrinkPackaging: 0.45,
      laborAndOverhead: 0.80,
      totalCost: 4.60,
      sellingWholesale: 10.50,
      retailMRP: 20.00,
      profitPerBottle: 5.90,
      marginPercent: 56.2
    },
    monthlyExpenses: [
      { id: "exp-1", title: "Factory Electricity Bill (Commercial 3-Phase)", amount: 38500, category: "Utilities", date: "2026-09-28", status: "Paid" },
      { id: "exp-2", title: "Plant Operators & Loading Staff Wages", amount: 65000, category: "Salaries", date: "2026-10-01", status: "Paid" },
      { id: "exp-3", title: "Factory Shed Rental (3200 sq.ft)", amount: 35000, category: "Rent", date: "2026-10-01", status: "Paid" },
      { id: "exp-4", title: "Delivery Van Diesel & Maintenance", amount: 18200, category: "Logistics", date: "2026-09-29", status: "Paid" },
      { id: "exp-5", title: "Mineral Salts & Micron Filter Replacement", amount: 8400, category: "Maintenance", date: "2026-09-25", status: "Paid" },
      { id: "exp-6", title: "BIS Laboratory Sample Testing Fee", amount: 6500, category: "Compliance", date: "2026-09-20", status: "Paid" }
    ],
    investments: [
      { asset: "RFC Automatic 24-BPM Bottling Plant & RO Unit", cost: 1850000, date: "2025-11-15", roiPeriod: "18 Months", depreciation: "15% p.a." },
      { asset: "Semi-Automatic Blow Moulding Unit + Air Compressor", cost: 650000, date: "2025-12-05", roiPeriod: "14 Months", depreciation: "15% p.a." },
      { asset: "Commercial Borewell & Water Storage Reservoirs (20,000L)", cost: 320000, date: "2025-10-20", roiPeriod: "12 Months", depreciation: "10% p.a." },
      { asset: "Tata Ace Delivery Vehicle (Downpayment & Fabrication)", cost: 240000, date: "2026-01-10", roiPeriod: "24 Months", depreciation: "20% p.a." },
      { asset: "BIS / FSSAI Lab Setup & Analytical Instruments", cost: 280000, date: "2026-02-01", roiPeriod: "Ongoing", depreciation: "10% p.a." }
    ]
  },

  // 05 - CUSTOMERS (Structured as per schema)
  customers: [
    {
      id: "cust-1",
      name: "The Blue Bean Cafe & Roastery",
      contact: {
        owner: "Anirban Sen",
        phone: "+91 98310 11223",
        whatsapp: "+91 98310 11223"
      },
      location: {
        address: "Plot G2, Sector 5, Salt Lake, Kolkata - 700091"
      },
      business: {
        type: "Cafe"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "600/month (25 Cases)"
      },
      pricing: {
        currentPrice: 5.50
      },
      orders: {
        lastOrder: "2026-10-02 (25 Cases)",
        nextOrder: "2026-10-09 (Weekly Routine)"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Premium gold-trimmed co-branded cafe bottle label"
      },
      rating: 5
    },
    {
      id: "cust-2",
      name: "Saffron Grand Multi-Cuisine Restaurant",
      contact: {
        owner: "Kunal Singhania",
        phone: "+91 98305 44556",
        whatsapp: "+91 98305 44556"
      },
      location: {
        address: "22B Park Street, Kolkata - 700016"
      },
      business: {
        type: "Restaurant"
      },
      products: {
        item: "1L Bottle",
        expectedQuantity: "1200/month (100 Cases)"
      },
      pricing: {
        currentPrice: 10.50
      },
      orders: {
        lastOrder: "2026-10-02 (40 Cases)",
        nextOrder: "2026-10-06 (Bi-weekly)"
      },
      notes: {
        customLabel: false,
        qrCode: true,
        delivery: true,
        remarks: "15-day credit cycle. Chilled delivery required before 11 AM."
      },
      rating: 5
    },
    {
      id: "cust-3",
      name: "Mouchak Sweets & Confectionery",
      contact: {
        owner: "Debashis Ghosh",
        phone: "+91 94330 88990",
        whatsapp: "+91 94330 88990"
      },
      location: {
        address: "Golpark Junction, Gariahat, Kolkata - 700029"
      },
      business: {
        type: "Sweet Shop"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "800/month (33 Cases)"
      },
      pricing: {
        currentPrice: 5.50
      },
      orders: {
        lastOrder: "2026-09-30 (30 Cases)",
        nextOrder: "2026-10-07"
      },
      notes: {
        customLabel: false,
        qrCode: false,
        delivery: true,
        remarks: "Immediate Cash/UPI payment on delivery"
      },
      rating: 4
    },
    {
      id: "cust-4",
      name: "Royal Bengal Banquet & Wedding Lawn",
      contact: {
        owner: "Amitava Roy",
        phone: "+91 98319 77881",
        whatsapp: "+91 98319 77881"
      },
      location: {
        address: "Action Area II, Rajarhat New Town, Kolkata - 700156"
      },
      business: {
        type: "Event"
      },
      products: {
        item: "250ml Mini Bottle",
        expectedQuantity: "2500/event (90 Cases)"
      },
      pricing: {
        currentPrice: 3.80
      },
      orders: {
        lastOrder: "2026-10-01 (80 Cases)",
        nextOrder: "2026-10-18 (Wedding Reception)"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Bride & Groom custom photo label printing required"
      },
      rating: 5
    },
    {
      id: "cust-5",
      name: "Chai Break Lounge & Bistro",
      contact: {
        owner: "Aditya Agarwal",
        phone: "+91 98360 22334",
        whatsapp: "+91 98360 22334"
      },
      location: {
        address: "Camac Street, Kolkata - 700017"
      },
      business: {
        type: "Cafe"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "500/month (21 Cases)"
      },
      pricing: {
        currentPrice: 5.50
      },
      orders: {
        lastOrder: "2026-09-26 (20 Cases)",
        nextOrder: "2026-10-05"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Custom logo label with cafe social media handles"
      },
      rating: 4
    },
    {
      id: "cust-6",
      name: "Balaram Mullick & Radharaman Mullick",
      contact: {
        owner: "Sudip Mullick",
        phone: "+91 98302 99001",
        whatsapp: "+91 98302 99001"
      },
      location: {
        address: "Paddapukur Road, Bhowanipore, Kolkata - 700020"
      },
      business: {
        type: "Sweet Shop"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "750/month (31 Cases)"
      },
      pricing: {
        currentPrice: 5.50
      },
      orders: {
        lastOrder: "2026-09-29 (35 Cases)",
        nextOrder: "2026-10-06"
      },
      notes: {
        customLabel: false,
        qrCode: true,
        delivery: true,
        remarks: "Immediate payment via NEFT/UPI"
      },
      rating: 5
    },
    {
      id: "cust-7",
      name: "Flurys Heritage Tearoom & Confectionery",
      contact: {
        owner: "Neha Kapoor",
        phone: "+91 98304 43322",
        whatsapp: "+91 98304 43322"
      },
      location: {
        address: "18 Park Street, Kolkata - 700071"
      },
      business: {
        type: "Cafe"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "900/month (38 Cases)"
      },
      pricing: {
        currentPrice: 9.50
      },
      orders: {
        lastOrder: "2026-10-01 (35 Cases)",
        nextOrder: "2026-10-08"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Rose-gold luxury labels on sleek bottles"
      },
      rating: 5
    },
    {
      id: "cust-8",
      name: "Apollo Clinic & Diagnostics",
      contact: {
        owner: "Dr. Kaushik Chatterjee",
        phone: "+91 98336 65544",
        whatsapp: "+91 98336 65544"
      },
      location: {
        address: "Prince Anwar Shah Road, Kolkata - 700045"
      },
      business: {
        type: "Corporate"
      },
      products: {
        item: "1L Bottle",
        expectedQuantity: "2200/month (183 Cases)"
      },
      pricing: {
        currentPrice: 7.20
      },
      orders: {
        lastOrder: "2026-09-28 (90 Cases)",
        nextOrder: "2026-10-05"
      },
      notes: {
        customLabel: false,
        qrCode: true,
        delivery: true,
        remarks: "Doctors & OPD lounge regular supply"
      },
      rating: 5
    },
    {
      id: "cust-9",
      name: "Mani Square Banquet & Events",
      contact: {
        owner: "Amitav Sen",
        phone: "+91 98318 87766",
        whatsapp: "+91 98318 87766"
      },
      location: {
        address: "EM Bypass, Kankurgachi, Kolkata - 700054"
      },
      business: {
        type: "Event"
      },
      products: {
        item: "250ml Mini Bottle",
        expectedQuantity: "4000/month (140 Cases)"
      },
      pricing: {
        currentPrice: 8.00
      },
      orders: {
        lastOrder: "2026-10-02 (100 Cases)",
        nextOrder: "2026-10-14"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Wedding special personalized couple logo bottles"
      },
      rating: 5
    },
    {
      id: "cust-10",
      name: "Gold's Gym Fitness Lounge",
      contact: {
        owner: "Rakesh Sharma",
        phone: "+91 98302 21144",
        whatsapp: "+91 98302 21144"
      },
      location: {
        address: "Alipore Road, Kolkata - 700027"
      },
      business: {
        type: "Other"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "650/month (27 Cases)"
      },
      pricing: {
        currentPrice: 8.50
      },
      orders: {
        lastOrder: "2026-09-30 (25 Cases)",
        nextOrder: "2026-10-07"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "High electrolyte sports custom cap bottles"
      },
      rating: 5
    },
    {
      id: "cust-11",
      name: "Peter Cat Restaurant & Bar",
      contact: {
        owner: "Joseph Francis",
        phone: "+91 98308 81122",
        whatsapp: "+91 98308 81122"
      },
      location: {
        address: "18A Park Street, Kolkata - 700016"
      },
      business: {
        type: "Restaurant"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "1200/month (50 Cases)"
      },
      pricing: {
        currentPrice: 5.50
      },
      orders: {
        lastOrder: "2026-10-01 (40 Cases)",
        nextOrder: "2026-10-08"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Sleek glass finish table bottles with gold metallic seal"
      },
      rating: 5
    },
    {
      id: "cust-12",
      name: "Arsalan Biryani & Mughlai Restaurant",
      contact: {
        owner: "Tariq Akhtar",
        phone: "+91 98317 72233",
        whatsapp: "+91 98317 72233"
      },
      location: {
        address: "191 Marina Square, Park Circus 7 Point, Kolkata - 700017"
      },
      business: {
        type: "Restaurant"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "2400/month (100 Cases)"
      },
      pricing: {
        currentPrice: 5.50
      },
      orders: {
        lastOrder: "2026-10-03 (60 Cases)",
        nextOrder: "2026-10-07"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Custom red & gold foil wrap around branding for heavy weekend rush"
      },
      rating: 5
    },
    {
      id: "cust-13",
      name: "K.C. Das Sweets & Confectioners",
      contact: {
        owner: "Dhiman Das",
        phone: "+91 98314 45566",
        whatsapp: "+91 98314 45566"
      },
      location: {
        address: "11A Esplanade East, Kolkata - 700069"
      },
      business: {
        type: "Sweet Shop"
      },
      products: {
        item: "250ml Mini Bottle",
        expectedQuantity: "1500/month (60 Cases)"
      },
      pricing: {
        currentPrice: 3.80
      },
      orders: {
        lastOrder: "2026-09-29 (45 Cases)",
        nextOrder: "2026-10-06"
      },
      notes: {
        customLabel: false,
        qrCode: true,
        delivery: true,
        remarks: "Mini counter water bottles for takeaway sweet boxes"
      },
      rating: 5
    },
    {
      id: "cust-14",
      name: "Mocambo Fine Dining & Grill",
      contact: {
        owner: "Anthony Gomez",
        phone: "+91 98325 54433",
        whatsapp: "+91 98325 54433"
      },
      location: {
        address: "25B Free School Street, Kolkata - 700016"
      },
      business: {
        type: "Restaurant"
      },
      products: {
        item: "1L Bottle",
        expectedQuantity: "900/month (75 Cases)"
      },
      pricing: {
        currentPrice: 10.50
      },
      orders: {
        lastOrder: "2026-09-30 (30 Cases)",
        nextOrder: "2026-10-08"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Premium continental dining setup, chilled morning batch supply"
      },
      rating: 5
    },
    {
      id: "cust-15",
      name: "Keventers Cafe & Shakes",
      contact: {
        owner: "Nikhil Khaitan",
        phone: "+91 98306 63344",
        whatsapp: "+91 98306 63344"
      },
      location: {
        address: "9 Russell Street, Kolkata - 700071"
      },
      business: {
        type: "Cafe"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "700/month (30 Cases)"
      },
      pricing: {
        currentPrice: 5.50
      },
      orders: {
        lastOrder: "2026-10-02 (20 Cases)",
        nextOrder: "2026-10-09"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Retro branded bottles for grab-and-go counter"
      },
      rating: 4
    },
    {
      id: "cust-16",
      name: "Fortis Super Speciality Hospital",
      contact: {
        owner: "Sanjoy Bhattacharya",
        phone: "+91 98303 32211",
        whatsapp: "+91 98303 32211"
      },
      location: {
        address: "730 Anandapur, EM Bypass, Kolkata - 700107"
      },
      business: {
        type: "Corporate"
      },
      products: {
        item: "1L Bottle",
        expectedQuantity: "3000/month (250 Cases)"
      },
      pricing: {
        currentPrice: 10.00
      },
      orders: {
        lastOrder: "2026-09-27 (120 Cases)",
        nextOrder: "2026-10-06"
      },
      notes: {
        customLabel: false,
        qrCode: true,
        delivery: true,
        remarks: "Monthly analytical test batch certificates compulsory with invoice"
      },
      rating: 5
    },
    {
      id: "cust-17",
      name: "P.C. Chandra Garden & Banquet Lawns",
      contact: {
        owner: "Partha Sarathi Roy",
        phone: "+91 98311 19988",
        whatsapp: "+91 98311 19988"
      },
      location: {
        address: "Opp Science City, EM Bypass, Kolkata - 700046"
      },
      business: {
        type: "Event"
      },
      products: {
        item: "250ml Mini Bottle",
        expectedQuantity: "3500/event (120 Cases)"
      },
      pricing: {
        currentPrice: 3.80
      },
      orders: {
        lastOrder: "2026-10-01 (100 Cases)",
        nextOrder: "2026-10-15"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Luxury destination wedding custom embossed gold foil wrap bottles"
      },
      rating: 5
    },
    {
      id: "cust-18",
      name: "Cult.fit Fitness & Wellness Club",
      contact: {
        owner: "Priyanka Sen",
        phone: "+91 98322 28877",
        whatsapp: "+91 98322 28877"
      },
      location: {
        address: "14/1 Ballygunge Circular Road, Kolkata - 700019"
      },
      business: {
        type: "Other"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "800/month (35 Cases)"
      },
      pricing: {
        currentPrice: 5.50
      },
      orders: {
        lastOrder: "2026-09-28 (30 Cases)",
        nextOrder: "2026-10-07"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Enriched electrolyte formulation sports cap water bottles"
      },
      rating: 4
    },
    {
      id: "cust-19",
      name: "Taj Bengal Luxury Suites & Banquets",
      contact: {
        owner: "Rajiv Mehra",
        phone: "+91 98309 94455",
        whatsapp: "+91 98309 94455"
      },
      location: {
        address: "34B Belvedere Road, Alipore, Kolkata - 700027"
      },
      business: {
        type: "Corporate"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "4500/month (188 Cases)"
      },
      pricing: {
        currentPrice: 6.00
      },
      orders: {
        lastOrder: "2026-10-03 (90 Cases)",
        nextOrder: "2026-10-10"
      },
      notes: {
        customLabel: true,
        qrCode: true,
        delivery: true,
        remarks: "Matte black and gold presidential suite VIP edition bottles"
      },
      rating: 5
    },
    {
      id: "cust-20",
      name: "Hindustan Sweets & Confectionery",
      contact: {
        owner: "Sourav Paul",
        phone: "+91 98315 57788",
        whatsapp: "+91 98315 57788"
      },
      location: {
        address: "8B Bus Stand, Jadavpur, Kolkata - 700032"
      },
      business: {
        type: "Sweet Shop"
      },
      products: {
        item: "500ml Bottle",
        expectedQuantity: "950/month (40 Cases)"
      },
      pricing: {
        currentPrice: 5.50
      },
      orders: {
        lastOrder: "2026-10-02 (35 Cases)",
        nextOrder: "2026-10-09"
      },
      notes: {
        customLabel: false,
        qrCode: true,
        delivery: true,
        remarks: "Counter packaging supply, immediate weekly UPI clearance"
      },
      rating: 4
    }
  ],

  // 06 - ORDERS (Structured as per schema)
  orders: [
    {
      id: "ORD-2026-1042",
      customer: "The Blue Bean Cafe & Roastery",
      orderDate: "02 Oct 2026",
      rawDate: "2026-10-02",
      order: {
        product: "500ml",
        quantity: 600,
        label: "Custom",
        qr: "Yes"
      },
      price: {
        sellingPrice: 5.50,
        total: 3300.00
      },
      status: "Pending", // 🟡 Pending
      production: {
        labelDesign: true,
        labelPrinting: true,
        bottleFilling: false,
        shrinkWrap: false,
        qualityCheck: false,
        delivery: false
      },
      payment: {
        advance: 1000.00,
        due: 2300.00
      },
      delivery: {
        date: "03 Oct 2026",
        location: "Plot G2, Sector 5, Salt Lake, Kolkata - 700091"
      }
    },
    {
      id: "ORD-2026-1041",
      customer: "Saffron Grand Multi-Cuisine Restaurant",
      orderDate: "02 Oct 2026",
      rawDate: "2026-10-02",
      order: {
        product: "1L",
        quantity: 480,
        label: "Standard",
        qr: "Yes"
      },
      price: {
        sellingPrice: 10.50,
        total: 5040.00
      },
      status: "In-Production", // 🔵 In-Production
      production: {
        labelDesign: true,
        labelPrinting: true,
        bottleFilling: true,
        shrinkWrap: true,
        qualityCheck: false,
        delivery: false
      },
      payment: {
        advance: 2500.00,
        due: 2540.00
      },
      delivery: {
        date: "02 Oct 2026",
        location: "22B Park Street, Kolkata - 700016"
      }
    },
    {
      id: "ORD-2026-1040",
      customer: "Royal Bengal Banquet & Wedding Lawn",
      orderDate: "01 Oct 2026",
      rawDate: "2026-10-01",
      order: {
        product: "250ml",
        quantity: 2240,
        label: "Custom",
        qr: "Yes"
      },
      price: {
        sellingPrice: 3.80,
        total: 8512.00
      },
      status: "In-Production", // 🔵 In-Production
      production: {
        labelDesign: true,
        labelPrinting: true,
        bottleFilling: true,
        shrinkWrap: false,
        qualityCheck: false,
        delivery: false
      },
      payment: {
        advance: 4256.00,
        due: 4256.00
      },
      delivery: {
        date: "04 Oct 2026",
        location: "Action Area II, Rajarhat New Town, Kolkata - 700156"
      }
    },
    {
      id: "ORD-2026-1039",
      customer: "Mouchak Sweets & Confectionery",
      orderDate: "30 Sep 2026",
      rawDate: "2026-09-30",
      order: {
        product: "500ml",
        quantity: 720,
        label: "Standard",
        qr: "No"
      },
      price: {
        sellingPrice: 5.50,
        total: 3960.00
      },
      status: "Completed", // 🟢 Completed
      production: {
        labelDesign: true,
        labelPrinting: true,
        bottleFilling: true,
        shrinkWrap: true,
        qualityCheck: true,
        delivery: true
      },
      payment: {
        advance: 3960.00,
        due: 0.00
      },
      delivery: {
        date: "01 Oct 2026",
        location: "Golpark Junction, Gariahat, Kolkata - 700029"
      }
    },
    {
      id: "ORD-2026-1038",
      customer: "Balaram Mullick & Radharaman Mullick",
      orderDate: "29 Sep 2026",
      rawDate: "2026-09-29",
      order: {
        product: "500ml",
        quantity: 840,
        label: "Standard",
        qr: "Yes"
      },
      price: {
        sellingPrice: 5.50,
        total: 4620.00
      },
      status: "Completed", // 🟢 Completed
      production: {
        labelDesign: true,
        labelPrinting: true,
        bottleFilling: true,
        shrinkWrap: true,
        qualityCheck: true,
        delivery: true
      },
      payment: {
        advance: 4620.00,
        due: 0.00
      },
      delivery: {
        date: "30 Sep 2026",
        location: "Paddapukur Road, Bhowanipore, Kolkata - 700020"
      }
    }
  ],

  // 07 - MARKETING
  marketing: {
    instagram: [
      { id: "ig-1", hook: "Did you know why pure TDS balance is crucial for your cafe coffee flavor?", format: "Carousel (5 Slides)", angle: "B2B Education for Baristas", status: "Published", engagement: "3.8k Views" },
      { id: "ig-2", hook: "From 450 TDS deep borewell to 90 TDS pure mountain-crisp mineral water 💧", format: "Reel / Factory Walkthrough", angle: "Trust & Transparency", status: "Scheduled", date: "2026-10-05" },
      { id: "ig-3", hook: "Custom labelled water bottles for wedding luxury – See the reactions! 💍", format: "Client Showcase Video", angle: "Event Planners Target", status: "Ready", date: "2026-10-08" }
    ],
    reelsIdeas: [
      { title: "Sound of pure bottling (ASMR Factory Edition)", vibe: "Satisfying / ASMR", hook: "Listen to 2400 bottles getting sealed every hour!", viralityFactor: "High" },
      { title: "TDS Test: Tap Water vs Local Water vs Dripza", vibe: "Live Lab Test", hook: "We tested the water you drink everyday... here are the results.", viralityFactor: "Very High" },
      { title: "How we print your cafe logo on water bottles in 48 hours", vibe: "Behind the Scenes", hook: "Turn your restaurant water into your best branding tool.", viralityFactor: "High" }
    ],
    whatsappTemplates: [
      {
        title: "B2B Intro for Cafes & Restaurants (Bengali/English)",
        template: "নমস্কার [Owner Name]দা / Sir,\n\nআমি DRIPZA WATER থেকে শুভাশিস বলছি। আমরা কলকাতা ও আশেপাশের নামীদামী Cafes & Restaurants-এ BIS & FSSAI সার্টিফাইড পিওর মিনারেল ওয়াটার (500ml & 1L) সরাসরি ফ্যাক্টরি হোলসেল রেটে ডেলিভারি করছি।\n\n⭐ বিশেষ অফার: আপনার Cafe/Restaurant-এর নিজস্ব Logo ও Name সহ কাস্টম লেবেল বোতল ফ্রি ডিজাইন সাপোর্ট সহ পাওয়া যাচ্ছে।\n\nআপনি কি একটি ফ্রি স্যাম্পল বক্স এবং হোলসেল রেট কার্ড দেখতে চান? জানালে আজই পাঠিয়ে দেব।\n\nধন্যবাদ,\nটিম DRIPZA WATER 💧\n📞 +91 98765 43210"
      },
      {
        title: "Event & Wedding Catering Bulk Order Pitch",
        template: "Hello [Planner Name],\n\nPlanning an upcoming wedding or corporate gathering? Elevate your guest experience with *DRIPZA Customised 250ml & 500ml Mineral Water Bottles* personalized with the Bride & Groom's monogram or corporate branding!\n\n✅ 100% BIS IS:14543 Certified\n✅ Ultra-crisp taste & premium glossy packaging\n✅ On-time direct venue delivery across Bengal\n\nReply 'SAMPLE' to receive our digital catalog & wedding portfolio right away.\n\nWarm Regards,\nDRIPZA WATER Hospitality Desk"
      }
    ],
    salesScripts: [
      {
        stage: "Cold Call Opening (Resto/Cafe Manager)",
        script: "Good afternoon [Manager Name]! I noticed how beautifully [Restaurant Name] is curated. Currently which water brand are you serving to your dine-in guests? Most top cafes in Salt Lake switched to Dripza because we give 15% better margins plus complimentary co-branded labels that boost repeat customers. Can I drop by for a 3-minute quick sample tasting tomorrow at 3 PM?"
      },
      {
        stage: "Handling Price Objection ('Local vendor gives 50p cheaper')",
        script: "I completely understand price matters. But with Dripza, you get fully licensed BIS IS:14543 batch test reports on every batch and zero bottle leakage with our 13.5g rigid preform. In F&B, serving sub-standard water harms your brand reputation. With Dripza, you protect your 5-star Google review and delight your guests."
      }
    ]
  },

  // 08 - DESIGN
  design: {
    brandColors: [
      { name: "Dripza Primary Blue", hex: "#0284c7", usage: "Main Brand Color, Caps, Accents" },
      { name: "Cyan Sparkle", hex: "#06b6d4", usage: "Water Wave graphics, Sub-headings" },
      { name: "Deep Ocean Navy", hex: "#0f172a", usage: "Typography, Footer, Contrast Elements" },
      { name: "Purity White", hex: "#ffffff", usage: "Label Background, Clean space" }
    ],
    typography: {
      primaryFont: "Plus Jakarta Sans / Montserrat (Geometric Modern)",
      bodyFont: "Inter / System Sans-serif",
      bengaliFont: "Hind Siliguri / Noto Sans Bengali"
    },
    labelTemplates: [
      { name: "Standard Retail 500ml", dimensions: "195mm x 55mm", format: "BOPP Roll Fed", status: "Approved" },
      { name: "Standard Retail 1 Liter", dimensions: "235mm x 70mm", format: "BOPP Roll Fed", status: "Approved" },
      { name: "Custom Cafe Co-Branded 500ml", dimensions: "195mm x 55mm", format: "Square Front Window", status: "Template Ready" },
      { name: "Wedding Special Edition 250ml", dimensions: "175mm x 45mm", format: "Gloss Metallic Foil", status: "Template Ready" }
    ],
    festivalCampaigns: [
      { festival: "Durga Puja & Navratri 2026", theme: "উৎসবের আনন্দ হোক বিশুদ্ধ জলের সাথে", status: "Creative Ready" },
      { festival: "Diwali & Kali Puja 2026", theme: "Light, Joy & Pure Hydration", status: "Drafting" },
      { festival: "New Year 2027 Party Season", theme: "Party Hard, Hydrate Pure", status: "Planned" }
    ]
  },

  // 09 - LEGAL & LICENSES
  legal: [
    {
      id: "leg-1",
      name: "FSSAI Central / State Manufacturing License",
      regNo: "12823019000452",
      authority: "Food Safety and Standards Authority of India",
      issueDate: "2024-04-10",
      expiryDate: "2029-04-09",
      status: "Active & Compliant",
      category: "Food Safety",
      notes: "Mandatory FSSAI logo & license number printed on all front labels."
    },
    {
      id: "leg-2",
      name: "BIS Certification (IS:14543 Specification)",
      regNo: "CM/L-8400192384",
      authority: "Bureau of Indian Standards",
      issueDate: "2024-06-01",
      expiryDate: "2027-05-31",
      status: "Active & Compliant",
      category: "Quality Standard",
      notes: "Mandatory ISI mark with CML number. Requires daily in-house lab records & monthly external testing."
    },
    {
      id: "leg-3",
      name: "GST Registration Certificate",
      regNo: "19AAACD4928P1Z8",
      authority: "Goods and Services Tax Network, Govt of West Bengal",
      issueDate: "2024-02-15",
      expiryDate: "Perpetual",
      status: "Active",
      category: "Taxation",
      notes: "Packaged Drinking Water GST rate: 18% (HSN Code: 2201)."
    },
    {
      id: "leg-4",
      name: "Municipal Trade License",
      regNo: "TL/WBM/2024/9842",
      authority: "West Bengal Municipal Corporation",
      issueDate: "2026-04-01",
      expiryDate: "2027-03-31",
      status: "Active (Renews Annually)",
      category: "Operations",
      notes: "Commercial factory manufacturing premises certificate."
    },
    {
      id: "leg-5",
      name: "WBPCB Consent to Operate (CTO)",
      regNo: "WBPCB/CTO/2024/3391",
      authority: "West Bengal Pollution Control Board",
      issueDate: "2024-05-12",
      expiryDate: "2029-05-11",
      status: "Active & Compliant",
      category: "Environmental",
      notes: "RO Reject Water recycling soak-pit and rainwater harvesting compliance."
    }
  ],

  // 10 - SUPPLIERS
  suppliers: [
    {
      id: "sup-1",
      name: "PlastoFlex Polymers Pvt Ltd",
      category: "Bottle Supplier",
      items: "PET Preforms (13.5g, 21.0g, 9.5g) Virgin Food Grade",
      contactPerson: "Vikram Singhal",
      phone: "+91 98300 55678",
      location: "Durgapur Industrial Complex, WB",
      paymentTerms: "15 Days Credit",
      rating: 5,
      rateCard: "₹1.45/pc (13.5g), ₹2.10/pc (21g)"
    },
    {
      id: "sup-2",
      name: "NovaCaps Closures India",
      category: "Bottle Supplier",
      items: "28mm Alaska 3-Start Tamper Evident Caps (Blue/Custom)",
      contactPerson: "Prashant Sharma",
      phone: "+91 97110 33445",
      location: "Howrah Plastic Zone, WB",
      paymentTerms: "30 Days Credit",
      rating: 4.8,
      rateCard: "₹0.38/pc (High seal liner)"
    },
    {
      id: "sup-3",
      name: "Shree Print Pack Rotogravure",
      category: "Label Supplier",
      items: "BOPP Pearlised & Transparent Label Rolls (8-Color Gravure)",
      contactPerson: "Manish Agarwal",
      phone: "+91 98290 77665",
      location: "Kolkata Printing Hub",
      paymentTerms: "Advance / 7 Days",
      rating: 4.9,
      rateCard: "₹0.32/label (500ml), ₹0.45/label (1L)"
    },
    {
      id: "sup-4",
      name: "Apex Corrugators & Polymer",
      category: "Printing Supplier",
      items: "LDPE Shrink Film 60 Micron & Printed Master Corrugated Cartons",
      contactPerson: "Tanmay Ghosh",
      phone: "+91 94331 44552",
      location: "Hooghly, WB",
      paymentTerms: "Cash on Delivery",
      rating: 4.5,
      rateCard: "₹140/kg Shrink Film, ₹18/Corrugated Box"
    },
    {
      id: "sup-5",
      name: "ChemPure Water Technologies",
      category: "Other Suppliers",
      items: "Magnesium Sulphate, Potassium Bicarbonate, RO Antiscalant, Cleaning Chemicals",
      contactPerson: "Dr. S. K. Banerjee",
      phone: "+91 98314 99887",
      location: "Strand Road, Kolkata",
      paymentTerms: "Immediate Cash/NEFT",
      rating: 5,
      rateCard: "₹280/kg Mineral salts, ₹180/L Antiscalant"
    }
  ],

  // 11 - LEARNING & PLAYBOOK
  learning: [
    {
      id: "learn-1",
      category: "Business Books",
      title: "The Lean Startup - Eric Ries",
      keyTakeaways: [
        "Build-Measure-Learn feedback loop: Test the 250ml mini bottle with 5 cafes before ordering 50,000 labels.",
        "MVP (Minimum Viable Product): Perfecting customer co-branded labels quickly gives a competitive moat against giant brands.",
        "Validated Learning: Track bottle reorder frequency instead of one-time bulk vanity sales."
      ],
      actionItem: "Audit why 3 cafes stopped reordering and fix the root problem (pricing vs delivery timing)."
    },
    {
      id: "learn-2",
      category: "Marketing",
      title: "FMCG Distribution & Brand Penetration Framework",
      keyTakeaways: [
        "Visibility = Sales: Keep branded chiller racks or table stands at eye level in high footfall cafes.",
        "B2B Co-Branding Moat: When the bottle has both Dripza AND the Cafe's Logo, the cafe owner rarely switches to competitors.",
        "Institutional contracts (Banquet lawns, IT parks) give steady monthly cashflow while retail gives brand recognition."
      ],
      actionItem: "Create an exclusive 'Elite Cafe Partner' agreement with complimentary custom branding."
    },
    {
      id: "learn-3",
      category: "Sales",
      title: "$100M Offers (Alex Hormozi) applied to Packaged Water",
      keyTakeaways: [
        "Make the offer so good people feel stupid saying no: 'First 5 cases 100% free if you don't save at least ₹1000/month compared to your current supplier'.",
        "Risk Reversal: Guaranteed delivery within 3 hours if they run out of stock during peak weekend rush.",
        "Bundling: Bundle 500ml bottles with free 20L kitchen prep jars."
      ],
      actionItem: "Pitch the 'Zero Stockout Weekend Guarantee' to top 10 Park Street restaurants."
    },
    {
      id: "learn-4",
      category: "Skills",
      title: "Water Quality Testing & Plant Maintenance SOP",
      keyTakeaways: [
        "Daily TDS & pH calibration with standard buffer solution (pH 7.0 & 4.0).",
        "Ozone concentration test using DPD visual colorimeter: maintain 0.2 to 0.4 mg/L at filling point for total disinfection without odor.",
        "Quarterly CIP (Cleaning in Place) with 1% citric acid solution to descale RO membranes."
      ],
      actionItem: "Enforce digital logging of every batch before releasing dispatch gate pass."
    }
  ]
};

// Export to window
window.DRIPZA_DATA = DEFAULT_DATABASE;
