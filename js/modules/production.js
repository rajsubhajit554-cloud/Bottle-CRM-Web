/**
 * Module 03 - Production Management (Full Excel Spreadsheet Mode)
 * (Raw Materials, Production Process, Machines, Quality Control, Production Cost + Custom Sheets)
 */

const ProductionModule = {
  // Active state
  currentSheet: 'Raw Materials',
  selectedCell: { row: 1, col: 0 }, // row 0 = header row, row >= 1 = data rows
  editingCell: null, // { row, col } or null
  searchQuery: '',

  // Built-in sheet schemas mapped to DB
  BUILT_IN_SHEETS: [
    'Raw Materials',
    'Production Process',
    'Machines',
    'Quality Control',
    'Production Cost'
  ],

  escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  colIndexToLetter(idx) {
    let letter = '';
    let n = idx;
    while (n >= 0) {
      letter = String.fromCharCode((n % 26) + 65) + letter;
      n = Math.floor(n / 26) - 1;
    }
    return letter;
  },

  letterToColIndex(letters) {
    let idx = 0;
    const upper = letters.toUpperCase();
    for (let i = 0; i < upper.length; i++) {
      idx = idx * 26 + (upper.charCodeAt(i) - 64);
    }
    return idx - 1;
  },

  parseCellRef(ref) {
    const match = String(ref).trim().match(/^([A-Za-z]+)(\d+)$/);
    if (!match) return null;
    const col = this.letterToColIndex(match[1]);
    const row = parseInt(match[2], 10) - 1; // 1-based Excel row -> 0-based grid row
    if (col < 0 || row < 0) return null;
    return { row, col };
  },

  getCellAddress(row, col) {
    return `${this.colIndexToLetter(col)}${row + 1}`;
  },

  // Ensure sheet metadata containers exist
  ensureProdContainers(data) {
    if (!data.production) data.production = {};
    if (!data.production.rawMaterials) data.production.rawMaterials = [];
    if (!data.production.processes) data.production.processes = [];
    if (!data.production.machines) data.production.machines = [];
    if (!data.production.qcLogs) data.production.qcLogs = [];
    if (!data.production.excelCustomCols) data.production.excelCustomCols = {};
    if (!data.production.excelCustomSheets) data.production.excelCustomSheets = [];
    if (!data.production.excelFormulas) data.production.excelFormulas = {};
    return data;
  },

  getAllSheetNames(data) {
    const customNames = (data.production?.excelCustomSheets || []).map(s => s.name);
    return [...this.BUILT_IN_SHEETS, ...customNames];
  },

  // Build uniform { headers: [...], rows: [[...], ...], colTypes: [...] } for any sheet
  getSheetMatrix(sheetName) {
    const data = this.ensureProdContainers(DB.get());
    const prod = data.production;
    const extraCols = prod.excelCustomCols[sheetName] || [];
    const formulas = prod.excelFormulas[sheetName] || {};

    let headers = [];
    let rows = [];
    let keys = [];

    if (sheetName === 'Raw Materials') {
      keys = ['id', 'name', 'stock', 'unit', 'reorderLevel', 'unitCost', 'supplier'];
      headers = ['ID', 'Material Name', 'Stock Qty', 'Unit', 'Reorder Level', 'Unit Cost (₹)', 'Supplier'];
      rows = prod.rawMaterials.map(item => [
        item.id ?? '',
        item.name ?? '',
        item.stock ?? 0,
        item.unit ?? 'pcs',
        item.reorderLevel ?? 0,
        item.unitCost ?? 0,
        item.supplier ?? ''
      ]);
    } else if (sheetName === 'Production Process') {
      keys = ['step', 'name', 'duration', 'desc'];
      headers = ['Step', 'Stage Name', 'Duration / Flow', 'SOP Description'];
      rows = prod.processes.map(p => [
        p.step ?? '',
        p.name ?? '',
        p.duration ?? '',
        p.desc ?? ''
      ]);
    } else if (sheetName === 'Machines') {
      keys = ['id', 'name', 'capacity', 'status', 'nextService', 'operator'];
      headers = ['ID', 'Machine / Unit', 'Rated Capacity', 'Status', 'Next Service Due', 'Assigned Operator'];
      rows = prod.machines.map(m => [
        m.id ?? '',
        m.name ?? '',
        m.capacity ?? '',
        m.status ?? 'Running',
        m.nextService ?? '',
        m.operator ?? ''
      ]);
    } else if (sheetName === 'Quality Control') {
      keys = ['id', 'date', 'batchNo', 'tds', 'ph', 'ozone', 'coliform', 'taste', 'status', 'tester'];
      headers = ['ID', 'Date & Time', 'Batch Number', 'TDS (ppm)', 'pH', 'Ozone', 'Coliform', 'Taste', 'Status', 'Chemist'];
      rows = prod.qcLogs.map(q => [
        q.id ?? '',
        q.date ?? '',
        q.batchNo ?? '',
        q.tds ?? 0,
        q.ph ?? 7.0,
        q.ozone ?? '',
        q.coliform ?? '',
        q.taste ?? '',
        q.status ?? 'PASSED',
        q.tester ?? ''
      ]);
    } else if (sheetName === 'Production Cost') {
      const c500 = data.finance?.unitCostBreakdown500ml || {};
      const c1L = data.finance?.unitCostBreakdown1L || {};
      keys = ['metric', 'cost500ml', 'cost1L'];
      headers = ['Cost / Pricing Parameter', '500ml Bottle (₹)', '1000ml Bottle (₹)'];
      const costFields = [
        ['PET Preform', 'preform'],
        ['Tamper Evident Cap (28mm)', 'cap'],
        ['BOPP Pearlised Label', 'label'],
        ['Water Treatment & Power', 'waterAndElectricity'],
        ['Shrink Film Packaging', 'shrinkPackaging'],
        ['Labor & Plant Overhead', 'laborAndOverhead'],
        ['Total Production Cost', 'totalCost'],
        ['Wholesale Selling Price', 'sellingWholesale'],
        ['Retail MRP', 'retailMRP'],
        ['Profit Per Bottle', 'profitPerBottle'],
        ['Net Margin (%)', 'marginPercent']
      ];
      rows = costFields.map(([label, field]) => [
        label,
        c500[field] ?? 0,
        c1L[field] ?? 0
      ]);
    } else {
      // Custom sheet
      const custom = prod.excelCustomSheets.find(s => s.name === sheetName);
      if (custom) {
        headers = [...(custom.headers || ['Column A', 'Column B', 'Column C', 'Column D'])];
        rows = (custom.rows || []).map(r => [...r]);
        return { headers, rows, keys: [], isCustom: true, formulas };
      }
    }

    // Append any user-added extra columns for built-in sheets
    if (extraCols.length > 0) {
      extraCols.forEach((colObj, cIdx) => {
        headers.push(colObj.name || `Col ${headers.length + 1}`);
        rows.forEach((r, rIdx) => {
          r.push((colObj.values && colObj.values[rIdx] !== undefined) ? colObj.values[rIdx] : '');
        });
      });
    }

    // Overlay any saved formulas (raw string starting with '=')
    Object.keys(formulas).forEach(addr => {
      const parsed = this.parseCellRef(addr);
      if (parsed && parsed.row >= 1) {
        const dataRowIdx = parsed.row - 1;
        if (rows[dataRowIdx] && parsed.col < headers.length) {
          rows[dataRowIdx][parsed.col] = formulas[addr];
        }
      }
    });

    return { headers, rows, keys, isCustom: false, formulas };
  },

  // Evaluate Excel formula (supports =SUM(A1:A5), =AVERAGE(...), =MIN(...), =MAX(...), =COUNT(...), and arithmetic with cell refs)
  evaluateCell(rawVal, matrix, visited = new Set()) {
    if (rawVal === null || rawVal === undefined) return '';
    const str = String(rawVal);
    if (!str.startsWith('=')) return rawVal;

    let expr = str.slice(1).trim();
    if (!expr) return '';

    try {
      const getValAt = (row, col) => {
        const key = `${row},${col}`;
        if (visited.has(key)) return 0; // prevent circular ref
        visited.add(key);

        let cellRaw = '';
        if (row === 0) {
          cellRaw = matrix.headers[col] ?? '';
        } else {
          const dataRow = matrix.rows[row - 1];
          cellRaw = dataRow ? (dataRow[col] ?? '') : '';
        }
        const evaluated = String(cellRaw).startsWith('=')
          ? this.evaluateCell(cellRaw, matrix, new Set(visited))
          : cellRaw;
        const num = parseFloat(evaluated);
        return isNaN(num) ? 0 : num;
      };

      const expandRange = (startRef, endRef) => {
        const s = this.parseCellRef(startRef);
        const e = this.parseCellRef(endRef);
        if (!s || !e) return [];
        const rMin = Math.min(s.row, e.row);
        const rMax = Math.max(s.row, e.row);
        const cMin = Math.min(s.col, e.col);
        const cMax = Math.max(s.col, e.col);
        const vals = [];
        for (let r = rMin; r <= rMax; r++) {
          for (let c = cMin; c <= cMax; c++) {
            vals.push(getValAt(r, c));
          }
        }
        return vals;
      };

      // Replace aggregate functions: SUM, AVERAGE, AVG, MIN, MAX, COUNT
      expr = expr.replace(/\b(SUM|AVERAGE|AVG|MIN|MAX|COUNT)\s*\(\s*([A-Za-z]+\d+)\s*:\s*([A-Za-z]+\d+)\s*\)/gi, (_, fn, a, b) => {
        const vals = expandRange(a, b);
        if (vals.length === 0) return '0';
        const upperFn = fn.toUpperCase();
        if (upperFn === 'SUM') return String(vals.reduce((acc, v) => acc + v, 0));
        if (upperFn === 'AVERAGE' || upperFn === 'AVG') return String(vals.reduce((acc, v) => acc + v, 0) / vals.length);
        if (upperFn === 'MIN') return String(Math.min(...vals));
        if (upperFn === 'MAX') return String(Math.max(...vals));
        if (upperFn === 'COUNT') return String(vals.length);
        return '0';
      });

      // Replace individual cell references like B2, C10
      expr = expr.replace(/\b([A-Za-z]+\d+)\b/g, (match) => {
        const ref = this.parseCellRef(match);
        if (!ref) return match;
        return String(getValAt(ref.row, ref.col));
      });

      // Only allow safe math characters
      if (!/^[0-9+\-*/().\s]+$/.test(expr)) {
        return '#ERR!';
      }

      const result = Function(`"use strict"; return (${expr});`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        return Number.isInteger(result) ? result : Number(result.toFixed(2));
      }
      return '#ERR!';
    } catch {
      return '#ERR!';
    }
  },

  // Commit a cell change to DB
  saveCellValue(sheetName, row, col, newValue) {
    const data = this.ensureProdContainers(DB.get());
    const prod = data.production;
    const matrix = this.getSheetMatrix(sheetName);
    const addr = this.getCellAddress(row, col);

    if (!prod.excelFormulas[sheetName]) prod.excelFormulas[sheetName] = {};

    const isFormula = typeof newValue === 'string' && newValue.trim().startsWith('=');
    if (isFormula && row >= 1) {
      prod.excelFormulas[sheetName][addr] = newValue.trim();
    } else {
      delete prod.excelFormulas[sheetName][addr];
    }

    // Header row edit (row === 0)
    if (row === 0) {
      if (matrix.isCustom) {
        const custom = prod.excelCustomSheets.find(s => s.name === sheetName);
        if (custom) custom.headers[col] = newValue;
      } else {
        const baseLen = matrix.keys.length;
        if (col >= baseLen) {
          const extraIdx = col - baseLen;
          if (prod.excelCustomCols[sheetName]?.[extraIdx]) {
            prod.excelCustomCols[sheetName][extraIdx].name = newValue;
          }
        }
      }
      DB.save(data);
      return;
    }

    // Data row edit (row >= 1)
    const dataRowIdx = row - 1;
    const storedValue = isFormula ? this.evaluateCell(newValue.trim(), matrix) : newValue;

    if (matrix.isCustom) {
      const custom = prod.excelCustomSheets.find(s => s.name === sheetName);
      if (custom && custom.rows[dataRowIdx]) {
        custom.rows[dataRowIdx][col] = isFormula ? newValue.trim() : this.coerceValue(newValue);
      }
      DB.save(data);
      return;
    }

    const baseLen = matrix.keys.length;
    if (col >= baseLen) {
      // Extra custom column
      const extraIdx = col - baseLen;
      const colObj = prod.excelCustomCols[sheetName]?.[extraIdx];
      if (colObj) {
        if (!colObj.values) colObj.values = [];
        colObj.values[dataRowIdx] = isFormula ? newValue.trim() : this.coerceValue(newValue);
      }
      DB.save(data);
      return;
    }

    const fieldKey = matrix.keys[col];
    const coerced = this.coerceValue(storedValue);

    if (sheetName === 'Raw Materials' && prod.rawMaterials[dataRowIdx]) {
      prod.rawMaterials[dataRowIdx][fieldKey] = coerced;
    } else if (sheetName === 'Production Process' && prod.processes[dataRowIdx]) {
      prod.processes[dataRowIdx][fieldKey] = coerced;
    } else if (sheetName === 'Machines' && prod.machines[dataRowIdx]) {
      prod.machines[dataRowIdx][fieldKey] = coerced;
    } else if (sheetName === 'Quality Control' && prod.qcLogs[dataRowIdx]) {
      prod.qcLogs[dataRowIdx][fieldKey] = coerced;
    } else if (sheetName === 'Production Cost') {
      const costFields = [
        'preform', 'cap', 'label', 'waterAndElectricity', 'shrinkPackaging',
        'laborAndOverhead', 'totalCost', 'sellingWholesale', 'retailMRP',
        'profitPerBottle', 'marginPercent'
      ];
      const targetField = costFields[dataRowIdx];
      if (targetField && data.finance) {
        if (col === 1 && data.finance.unitCostBreakdown500ml) {
          data.finance.unitCostBreakdown500ml[targetField] = Number(coerced) || 0;
        } else if (col === 2 && data.finance.unitCostBreakdown1L) {
          data.finance.unitCostBreakdown1L[targetField] = Number(coerced) || 0;
        }
      }
    }

    DB.save(data);
  },

  coerceValue(val) {
    if (typeof val !== 'string') return val;
    const trimmed = val.trim();
    if (trimmed !== '' && !isNaN(Number(trimmed))) {
      return Number(trimmed);
    }
    return val;
  },

  // Render entry point
  render(activeSubCategory = 'Raw Materials') {
    const data = this.ensureProdContainers(DB.get());
    const allSheets = this.getAllSheetNames(data);

    if (activeSubCategory && activeSubCategory !== 'All' && allSheets.includes(activeSubCategory)) {
      this.currentSheet = activeSubCategory;
    } else if (!allSheets.includes(this.currentSheet)) {
      this.currentSheet = allSheets[0];
    }

    const matrix = this.getSheetMatrix(this.currentSheet);
    const totalRows = matrix.rows.length + 1; // +1 for header row
    const totalCols = matrix.headers.length;

    // Clamp selected cell
    if (this.selectedCell.row >= totalRows) this.selectedCell.row = Math.max(0, totalRows - 1);
    if (this.selectedCell.col >= totalCols) this.selectedCell.col = Math.max(0, totalCols - 1);

    const activeAddr = this.getCellAddress(this.selectedCell.row, this.selectedCell.col);
    const activeRawVal = this.selectedCell.row === 0
      ? (matrix.headers[this.selectedCell.col] ?? '')
      : (matrix.rows[this.selectedCell.row - 1]?.[this.selectedCell.col] ?? '');

    // Filter data rows if searchQuery is present
    const q = this.searchQuery.trim().toLowerCase();
    const visibleRowIndices = [];
    matrix.rows.forEach((r, idx) => {
      if (!q) {
        visibleRowIndices.push(idx);
      } else {
        const match = r.some(cell => String(this.evaluateCell(cell, matrix)).toLowerCase().includes(q));
        if (match) visibleRowIndices.push(idx);
      }
    });

    // Compute live status bar stats for selected column
    const colNums = matrix.rows
      .map(r => parseFloat(this.evaluateCell(r[this.selectedCell.col], matrix)))
      .filter(n => !isNaN(n));
    const colSum = colNums.reduce((a, b) => a + b, 0);
    const colAvg = colNums.length ? (colSum / colNums.length) : 0;

    return `
      <div class="flex flex-col border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm select-none" style="min-height: calc(100vh - 130px);">
        
        <!-- Excel Top Title & Ribbon Bar -->
        <div class="bg-[#107c41] dark:bg-emerald-950 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-800">
          <div class="flex items-center gap-2.5">
            <div class="w-7 h-7 rounded bg-white/15 flex items-center justify-center font-black text-xs border border-white/20">
              XLS
            </div>
            <div>
              <div class="text-sm font-bold leading-tight flex items-center gap-2">
                <span>03 - Production_Workbook.xlsx</span>
                <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/20 text-emerald-100">Auto-Saved</span>
              </div>
              <div class="text-[10px] text-emerald-100/80">Click any cell to select • Double-click or press Enter to edit • Supports =SUM(), =AVERAGE(), =A1+B1</div>
            </div>
          </div>

          <div class="flex items-center gap-1.5 flex-wrap">
            <!-- Search Filter -->
            <div class="relative">
              <input
                type="text"
                value="${this.escapeHtml(this.searchQuery)}"
                oninput="ProductionModule.onSearch(this.value)"
                placeholder="Filter rows..."
                class="pl-7 pr-2 py-1 rounded bg-white/15 hover:bg-white/20 focus:bg-white focus:text-slate-900 text-white placeholder-emerald-100/70 text-xs outline-none border border-white/20 w-36 transition"
              >
              <i data-lucide="search" class="w-3.5 h-3.5 absolute left-2 top-1.5 text-emerald-100 pointer-events-none"></i>
            </div>

            <button onclick="ProductionModule.addRow()" class="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1 border border-white/20 transition" title="Add Row">
              <i data-lucide="plus" class="w-3.5 h-3.5"></i> Row
            </button>
            <button onclick="ProductionModule.addColumn()" class="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1 border border-white/20 transition" title="Add Column">
              <i data-lucide="columns-3" class="w-3.5 h-3.5"></i> Col
            </button>
            <button onclick="ProductionModule.deleteSelectedRow()" class="px-2.5 py-1 rounded bg-rose-500/80 hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1 border border-rose-400/40 transition" title="Delete Selected Row">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Del Row
            </button>
            <button onclick="ProductionModule.exportCurrentCSV()" class="px-2.5 py-1 rounded bg-white text-[#107c41] hover:bg-emerald-50 text-xs font-bold flex items-center gap-1 shadow-xs transition" title="Download as Excel CSV">
              <i data-lucide="download" class="w-3.5 h-3.5"></i> Export CSV
            </button>
          </div>
        </div>

        <!-- Excel Formula Bar (Name Box + fx + Input) -->
        <div class="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-300 dark:border-slate-700 px-2 py-1.5 flex items-center gap-2">
          <div id="excelNameBox" class="w-16 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded text-xs font-mono font-bold text-center text-slate-700 dark:text-slate-200 shrink-0">
            ${activeAddr}
          </div>
          <div class="text-xs font-serif italic font-bold text-slate-400 px-1.5 border-r border-slate-300 dark:border-slate-600 shrink-0">
            fx
          </div>
          <input
            id="excelFormulaInput"
            type="text"
            value="${this.escapeHtml(activeRawVal)}"
            onkeydown="ProductionModule.onFormulaBarKeyDown(event, this.value)"
            onblur="ProductionModule.onFormulaBarCommit(this.value)"
            placeholder="Enter value or formula (e.g. =SUM(C2:C8))"
            class="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded px-2.5 py-1 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
          >
        </div>

        <!-- Excel Spreadsheet Grid -->
        <div id="excelGridContainer" class="flex-1 overflow-auto bg-white dark:bg-slate-950 relative" tabindex="0" onkeydown="ProductionModule.onGridKeyDown(event)">
          <table class="border-collapse table-auto min-w-full text-xs">
            <thead class="sticky top-0 z-20">
              <!-- Column Letters Row (A, B, C...) -->
              <tr class="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <th class="w-11 min-w-[44px] h-7 border-r border-b border-slate-300 dark:border-slate-700 bg-slate-200/80 dark:bg-slate-800 sticky left-0 z-30 text-[10px] font-bold text-slate-500">
                  ◢
                </th>
                ${matrix.headers.map((_, colIdx) => {
                  const isColSelected = this.selectedCell.col === colIdx;
                  return `
                    <th
                      onclick="ProductionModule.selectCell(0, ${colIdx})"
                      class="h-7 min-w-[110px] px-2 border-r border-b border-slate-300 dark:border-slate-700 font-semibold text-[11px] text-center cursor-pointer transition ${
                        isColSelected
                          ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                          : 'hover:bg-slate-200/70 dark:hover:bg-slate-700/60'
                      }"
                    >
                      ${this.colIndexToLetter(colIdx)}
                    </th>
                  `;
                }).join('')}
              </tr>
            </thead>

            <tbody>
              <!-- Excel Row 1: Column Headers -->
              <tr class="bg-emerald-50/60 dark:bg-emerald-950/25">
                <td
                  onclick="ProductionModule.selectCell(0, 0)"
                  class="w-11 min-w-[44px] border-r border-b border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-center font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 sticky left-0 z-10 cursor-pointer ${
                    this.selectedCell.row === 0 ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300' : ''
                  }"
                >
                  1
                </td>
                ${matrix.headers.map((hdr, colIdx) => {
                  const isSelected = this.selectedCell.row === 0 && this.selectedCell.col === colIdx;
                  const isEditing = this.editingCell && this.editingCell.row === 0 && this.editingCell.col === colIdx;
                  return this.renderCell(0, colIdx, hdr, hdr, isSelected, isEditing, true);
                }).join('')}
              </tr>

              <!-- Excel Data Rows (Row 2+) -->
              ${visibleRowIndices.length === 0 ? `
                <tr>
                  <td colspan="${matrix.headers.length + 1}" class="py-10 text-center text-slate-400 text-xs border-b border-slate-200 dark:border-slate-800">
                    No matching rows. Click <strong>+ Row</strong> to add data.
                  </td>
                </tr>
              ` : visibleRowIndices.map(dataIdx => {
                const excelRowIdx = dataIdx + 1; // 0 is header row, 1+ is data
                const rowCells = matrix.rows[dataIdx];
                const isRowSelected = this.selectedCell.row === excelRowIdx;

                return `
                  <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-900/60">
                    <td
                      onclick="ProductionModule.selectCell(${excelRowIdx}, 0)"
                      class="w-11 min-w-[44px] border-r border-b border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-center font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 sticky left-0 z-10 cursor-pointer ${
                        isRowSelected ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300' : ''
                      }"
                    >
                      ${excelRowIdx + 1}
                    </td>
                    ${matrix.headers.map((_, colIdx) => {
                      const rawVal = rowCells[colIdx] ?? '';
                      const displayVal = this.evaluateCell(rawVal, matrix);
                      const isSelected = this.selectedCell.row === excelRowIdx && this.selectedCell.col === colIdx;
                      const isEditing = this.editingCell && this.editingCell.row === excelRowIdx && this.editingCell.col === colIdx;
                      return this.renderCell(excelRowIdx, colIdx, rawVal, displayVal, isSelected, isEditing, false);
                    }).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <!-- Bottom Excel Sheet Tabs Bar -->
        <div class="bg-slate-100 dark:bg-slate-900 border-t border-slate-300 dark:border-slate-700 px-2 py-1 flex items-center justify-between gap-2 overflow-x-auto">
          <div class="flex items-center gap-1 overflow-x-auto">
            ${allSheets.map(sheet => {
              const isActive = sheet === this.currentSheet;
              const isCustom = !this.BUILT_IN_SHEETS.includes(sheet);
              return `
                <div class="flex items-center shrink-0">
                  <button
                    onclick="ProductionModule.switchSheet('${this.escapeHtml(sheet)}')"
                    class="px-3 py-1.5 text-xs font-semibold rounded-t-md border-t-2 transition flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-white dark:bg-slate-950 text-[#107c41] dark:text-emerald-400 border-[#107c41] dark:border-emerald-500 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 border-transparent hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }"
                  >
                    <span>${this.escapeHtml(sheet)}</span>
                    ${isCustom ? `<span onclick="event.stopPropagation(); ProductionModule.deleteCustomSheet('${this.escapeHtml(sheet)}')" class="ml-1 text-slate-400 hover:text-rose-500 font-bold" title="Delete sheet">×</span>` : ''}
                  </button>
                </div>
              `;
            }).join('')}

            <button
              onclick="ProductionModule.addCustomSheet()"
              class="ml-1 w-7 h-7 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-base font-bold transition shrink-0"
              title="Add New Excel Sheet"
            >
              +
            </button>
          </div>

          <!-- Excel Status Bar (Sum / Avg / Count) -->
          <div class="hidden sm:flex items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0 pr-2">
            <span>Rows: <strong class="text-slate-700 dark:text-slate-200">${visibleRowIndices.length}</strong></span>
            ${colNums.length > 0 ? `
              <span>Count: <strong class="text-slate-700 dark:text-slate-200">${colNums.length}</strong></span>
              <span>Avg: <strong class="text-slate-700 dark:text-slate-200">${Number.isInteger(colAvg) ? colAvg : colAvg.toFixed(2)}</strong></span>
              <span>Sum: <strong class="text-emerald-700 dark:text-emerald-400">${Number.isInteger(colSum) ? colSum : colSum.toFixed(2)}</strong></span>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  },

  renderCell(row, col, rawVal, displayVal, isSelected, isEditing, isHeaderRow) {
    const isNumeric = typeof displayVal === 'number' || (typeof displayVal === 'string' && displayVal !== '' && !isNaN(Number(displayVal)));
    const alignClass = isHeaderRow ? 'text-left font-bold text-slate-800 dark:text-slate-100' : (isNumeric ? 'text-right font-mono tabular-nums' : 'text-left');
    const selectionClass = isSelected
      ? 'outline outline-2 outline-[#107c41] dark:outline-emerald-500 -outline-offset-2 bg-emerald-50/40 dark:bg-emerald-950/30 z-10 relative'
      : '';

    if (isEditing) {
      return `
        <td class="p-0 border-r border-b border-slate-300 dark:border-slate-700 ${selectionClass}">
          <input
            id="excelActiveEditor"
            type="text"
            value="${this.escapeHtml(rawVal)}"
            onkeydown="ProductionModule.onCellEditorKeyDown(event, ${row}, ${col}, this.value)"
            onblur="ProductionModule.commitCellEdit(${row}, ${col}, this.value)"
            class="w-full h-full min-h-[30px] px-2 py-1 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none"
          >
        </td>
      `;
    }

    return `
      <td
        onclick="ProductionModule.selectCell(${row}, ${col})"
        ondblclick="ProductionModule.startEdit(${row}, ${col})"
        class="px-2.5 py-1.5 border-r border-b border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 cursor-cell max-w-[280px] truncate ${alignClass} ${selectionClass}"
        title="${this.escapeHtml(rawVal)}"
      >
        ${this.escapeHtml(displayVal)}
      </td>
    `;
  },

  switchSheet(sheetName) {
    this.currentSheet = sheetName;
    this.selectedCell = { row: 1, col: 0 };
    this.editingCell = null;
    this.searchQuery = '';
    App.navigate('production', sheetName);
  },

  selectCell(row, col) {
    if (this.editingCell && (this.editingCell.row !== row || this.editingCell.col !== col)) {
      const editor = document.getElementById('excelActiveEditor');
      if (editor) {
        this.saveCellValue(this.currentSheet, this.editingCell.row, this.editingCell.col, editor.value);
      }
      this.editingCell = null;
    }
    this.selectedCell = { row, col };
    App.refreshView();
    const grid = document.getElementById('excelGridContainer');
    if (grid) grid.focus({ preventScroll: true });
  },

  startEdit(row, col, initialChar = null) {
    this.selectedCell = { row, col };
    this.editingCell = { row, col };
    App.refreshView();
    const editor = document.getElementById('excelActiveEditor');
    if (editor) {
      editor.focus();
      if (initialChar !== null) {
        editor.value = initialChar;
      } else {
        editor.select();
      }
    }
  },

  commitCellEdit(row, col, value) {
    if (!this.editingCell) return;
    this.editingCell = null;
    this.saveCellValue(this.currentSheet, row, col, value);
    App.refreshView();
  },

  onCellEditorKeyDown(e, row, col, value) {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.editingCell = null;
      this.saveCellValue(this.currentSheet, row, col, value);
      const matrix = this.getSheetMatrix(this.currentSheet);
      const maxRow = matrix.rows.length;
      this.selectedCell = { row: Math.min(maxRow, row + 1), col };
      App.refreshView();
      const grid = document.getElementById('excelGridContainer');
      if (grid) grid.focus({ preventScroll: true });
    } else if (e.key === 'Tab') {
      e.preventDefault();
      this.editingCell = null;
      this.saveCellValue(this.currentSheet, row, col, value);
      const matrix = this.getSheetMatrix(this.currentSheet);
      const maxCol = matrix.headers.length - 1;
      const nextCol = e.shiftKey ? Math.max(0, col - 1) : Math.min(maxCol, col + 1);
      this.selectedCell = { row, col: nextCol };
      App.refreshView();
      const grid = document.getElementById('excelGridContainer');
      if (grid) grid.focus({ preventScroll: true });
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.editingCell = null;
      App.refreshView();
      const grid = document.getElementById('excelGridContainer');
      if (grid) grid.focus({ preventScroll: true });
    }
  },

  onGridKeyDown(e) {
    if (this.editingCell) return;
    const matrix = this.getSheetMatrix(this.currentSheet);
    const maxRow = matrix.rows.length;
    const maxCol = matrix.headers.length - 1;
    let { row, col } = this.selectedCell;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.selectCell(Math.min(maxRow, row + 1), col);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.selectCell(Math.max(0, row - 1), col);
    } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
      e.preventDefault();
      this.selectCell(row, Math.min(maxCol, col + 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.selectCell(row, Math.max(0, col - 1));
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      this.startEdit(row, col);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      this.saveCellValue(this.currentSheet, row, col, '');
      App.refreshView();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      this.startEdit(row, col, e.key);
    }
  },

  onFormulaBarKeyDown(e, value) {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.saveCellValue(this.currentSheet, this.selectedCell.row, this.selectedCell.col, value);
      App.refreshView();
      const grid = document.getElementById('excelGridContainer');
      if (grid) grid.focus({ preventScroll: true });
    }
  },

  onFormulaBarCommit(value) {
    this.saveCellValue(this.currentSheet, this.selectedCell.row, this.selectedCell.col, value);
  },

  onSearch(val) {
    this.searchQuery = val;
    App.refreshView();
  },

  addRow() {
    const data = this.ensureProdContainers(DB.get());
    const prod = data.production;
    const sheet = this.currentSheet;

    if (sheet === 'Raw Materials') {
      prod.rawMaterials.push({
        id: `rm-${prod.rawMaterials.length + 1}`,
        name: 'New Raw Material',
        stock: 0,
        unit: 'pcs',
        reorderLevel: 1000,
        unitCost: 0,
        supplier: 'Supplier Name'
      });
    } else if (sheet === 'Production Process') {
      prod.processes.push({
        step: prod.processes.length + 1,
        name: 'New Process Step',
        duration: 'Continuous',
        desc: 'Enter process details...'
      });
    } else if (sheet === 'Machines') {
      prod.machines.push({
        id: `m-${prod.machines.length + 1}`,
        name: 'New Machine',
        capacity: '1000 BPH',
        status: 'Running',
        nextService: new Date().toISOString().slice(0, 10),
        operator: 'Operator'
      });
    } else if (sheet === 'Quality Control') {
      prod.qcLogs.push({
        id: `qc-${100 + prod.qcLogs.length + 1}`,
        date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        batchNo: `DRP-${Date.now().toString().slice(-6)}`,
        tds: 90,
        ph: 7.3,
        ozone: '0.30 ppm',
        coliform: 'Absent (0/250ml)',
        taste: 'Crisp & Clean',
        status: 'PASSED',
        tester: 'QC Lead'
      });
    } else if (sheet === 'Production Cost') {
      Toast.show('Production Cost rows are linked to 500ml & 1L SKU breakdown. Use + Col or + Sheet for extra rows.', 'info');
      return;
    } else {
      const custom = prod.excelCustomSheets.find(s => s.name === sheet);
      if (custom) {
        custom.rows.push(new Array(custom.headers.length).fill(''));
      }
    }

    DB.save(data);
    const matrix = this.getSheetMatrix(sheet);
    this.selectedCell = { row: matrix.rows.length, col: 0 };
    Toast.show('New row added', 'success');
    App.refreshView();
  },

  deleteSelectedRow() {
    if (this.selectedCell.row === 0) {
      Toast.show('Header row cannot be deleted.', 'warning');
      return;
    }

    const data = this.ensureProdContainers(DB.get());
    const prod = data.production;
    const sheet = this.currentSheet;
    const dataIdx = this.selectedCell.row - 1;

    if (sheet === 'Production Cost') {
      Toast.show('Core cost parameters cannot be deleted.', 'warning');
      return;
    }

    if (sheet === 'Raw Materials') prod.rawMaterials.splice(dataIdx, 1);
    else if (sheet === 'Production Process') prod.processes.splice(dataIdx, 1);
    else if (sheet === 'Machines') prod.machines.splice(dataIdx, 1);
    else if (sheet === 'Quality Control') prod.qcLogs.splice(dataIdx, 1);
    else {
      const custom = prod.excelCustomSheets.find(s => s.name === sheet);
      if (custom) custom.rows.splice(dataIdx, 1);
    }

    DB.save(data);
    this.selectedCell.row = Math.max(1, this.selectedCell.row - 1);
    Toast.show('Row deleted', 'info');
    App.refreshView();
  },

  addColumn() {
    const colName = prompt('Enter new column name:');
    if (!colName || !colName.trim()) return;

    const data = this.ensureProdContainers(DB.get());
    const prod = data.production;
    const sheet = this.currentSheet;

    if (this.BUILT_IN_SHEETS.includes(sheet)) {
      if (!prod.excelCustomCols[sheet]) prod.excelCustomCols[sheet] = [];
      prod.excelCustomCols[sheet].push({ name: colName.trim(), values: [] });
    } else {
      const custom = prod.excelCustomSheets.find(s => s.name === sheet);
      if (custom) {
        custom.headers.push(colName.trim());
        custom.rows.forEach(r => r.push(''));
      }
    }

    DB.save(data);
    Toast.show(`Column "${colName.trim()}" added`, 'success');
    App.refreshView();
  },

  addCustomSheet() {
    const name = prompt('Enter new Excel sheet name (e.g. Daily Dispatch, Shift Log):');
    if (!name || !name.trim()) return;
    const cleanName = name.trim();

    const data = this.ensureProdContainers(DB.get());
    if (this.getAllSheetNames(data).includes(cleanName)) {
      Toast.show('A sheet with this name already exists!', 'warning');
      return;
    }

    data.production.excelCustomSheets.push({
      name: cleanName,
      headers: ['Date', 'Item / Particular', 'Quantity', 'Rate (₹)', 'Total (₹)', 'Notes'],
      rows: [
        [new Date().toISOString().slice(0, 10), 'Sample Entry', 10, 50, '=C2*D2', '']
      ]
    });

    DB.save(data);
    this.switchSheet(cleanName);
    Toast.show(`Created sheet "${cleanName}"`, 'success');
  },

  deleteCustomSheet(sheetName) {
    if (!confirm(`Delete sheet "${sheetName}"?`)) return;
    const data = this.ensureProdContainers(DB.get());
    data.production.excelCustomSheets = data.production.excelCustomSheets.filter(s => s.name !== sheetName);
    DB.save(data);
    this.switchSheet('Raw Materials');
    Toast.show(`Deleted sheet "${sheetName}"`, 'info');
  },

  exportCurrentCSV() {
    const matrix = this.getSheetMatrix(this.currentSheet);
    const csvLines = [];
    const escCSV = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    csvLines.push(matrix.headers.map(escCSV).join(','));
    matrix.rows.forEach(r => {
      const evaluatedRow = r.map(cell => this.evaluateCell(cell, matrix));
      csvLines.push(evaluatedRow.map(escCSV).join(','));
    });

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dripza-${this.currentSheet.toLowerCase().replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    Toast.show(`Exported ${this.currentSheet}.csv`, 'success');
  }
};

window.ProductionModule = ProductionModule;
