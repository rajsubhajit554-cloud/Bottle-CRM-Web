/**
 * Dripza Water — Bottle CRM Google Sheet Sync (Google Apps Script)
 *
 * Sheet 1 ("customer"):
 *   Order Date | Shop Name | Customer Name | Category | Phone No | Address |
 *   Order Qty | Delivered Date | ADVANCE PAYMENT | PRENDING PAYMENT |
 *   Next Follow-up Date | Last Follow-up Date | Record ID
 *
 * Sheet 2 ("🦅 Birddogs"):
 *   Name | Phone No | Total Refer | 🦅 Birddogs Payments |
 *   Follow-up Date | Next Follow-up | Record ID
 */

const CUSTOMER_SHEET_NAME = 'customer';
const CUSTOMER_HEADERS = [
  'Order Date',
  'Shop Name',
  'Customer Name',
  'Category',
  'Phone No',
  'Address',
  'Order Qty',
  'Delivered Date',
  'ADVANCE PAYMENT',
  'PRENDING PAYMENT',
  'Next Follow-up Date',
  'Last Follow-up Date',
  'Record ID'
];

const BIRDDOG_SHEET_NAME = '🦅 Birddogs';
const BIRDDOG_HEADERS = [
  'Name',
  'Phone No',
  'Total Refer',
  '🦅 Birddogs Payments',
  'Follow-up Date',
  'Next Follow-up',
  'Record ID'
];

function getCustomerSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CUSTOMER_SHEET_NAME);
  if (!sheet) {
    const legacy = ss.getSheetByName('Sheet1') || ss.getSheetByName('Orders') || ss.getSheets()[0];
    if (legacy) {
      legacy.setName(CUSTOMER_SHEET_NAME);
      sheet = legacy;
    } else {
      sheet = ss.insertSheet(CUSTOMER_SHEET_NAME);
    }
  }
  ensureHeaders_(sheet, CUSTOMER_HEADERS);
  return sheet;
}

function getBirddogSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(BIRDDOG_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(BIRDDOG_SHEET_NAME);
  }
  ensureHeaders_(sheet, BIRDDOG_HEADERS);
  return sheet;
}

function ensureHeaders_(sheet, headers) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#f1f5f9');
    sheet.setFrozenRows(1);
    return;
  }
  const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  const matches = headers.every((h, idx) => String(firstRow[idx]).trim() === h);
  if (!matches) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#f1f5f9');
    sheet.setFrozenRows(1);
  }
}

function customerRowToArray_(row) {
  return [
    row.orderDate || '',
    row.shopName || '',
    row.customerName || '',
    row.category || '',
    row.phone || '',
    row.address || '',
    Number(row.orderQty) || 0,
    row.deliveredDate || '',
    Number(row.advancePayment) || 0,
    Number(row.pendingPayment) || 0,
    row.nextFollowUpDate || '',
    row.lastFollowUpDate || '',
    String(row.id || '')
  ];
}

function birddogRowToArray_(row) {
  return [
    row.name || '',
    row.phone || '',
    Number(row.totalRefer) || 0,
    Number(row.payments) || 0,
    row.followUpDate || '',
    row.nextFollowUp || '',
    String(row.id || '')
  ];
}

function findRowById_(sheet, idColIndex, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const ids = sheet.getRange(2, idColIndex, lastRow - 1, 1).getValues();
  const target = String(id);
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === target) {
      return i + 2;
    }
  }
  return -1;
}

function upsertInSheet_(sheet, headers, idColIndex, values, id) {
  const existingRow = findRowById_(sheet, idColIndex, id);
  if (existingRow > 1) {
    sheet.getRange(existingRow, 1, 1, headers.length).setValues([values]);
    return { mode: 'updated', row: existingRow };
  }
  if (sheet.getLastRow() >= 2) {
    sheet.insertRowBefore(2);
  }
  sheet.getRange(2, 1, 1, headers.length).setValues([values]);
  return { mode: 'added', row: 2 };
}

function syncSheetAll_(sheet, headers, matrix) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, Math.max(headers.length, sheet.getLastColumn())).clearContent();
  }
  if (matrix.length > 0) {
    sheet.getRange(2, 1, matrix.length, headers.length).setValues(matrix);
  }
}

function doGet() {
  return jsonResponse_({ ok: true, message: 'Bottle CRM Google Sheet Sync is active.' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);
    const action = payload.action || 'ping';

    const customerSheet = getCustomerSheet_();
    const birddogSheet = getBirddogSheet_();

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        customerSheet: customerSheet.getName(),
        birddogSheet: birddogSheet.getName(),
        customerRows: Math.max(0, customerSheet.getLastRow() - 1),
        birddogRows: Math.max(0, birddogSheet.getLastRow() - 1)
      });
    }

    if (action === 'upsert') {
      const row = payload.row;
      if (!row || !row.id) return jsonResponse_({ ok: false, error: 'Missing row id' });
      const res = upsertInSheet_(customerSheet, CUSTOMER_HEADERS, CUSTOMER_HEADERS.length, customerRowToArray_(row), row.id);
      return jsonResponse_({ ok: true, sheet: CUSTOMER_SHEET_NAME, mode: res.mode, row: res.row });
    }

    if (action === 'upsertBirddog') {
      const row = payload.row;
      if (!row || !row.id) return jsonResponse_({ ok: false, error: 'Missing row id' });
      const res = upsertInSheet_(birddogSheet, BIRDDOG_HEADERS, BIRDDOG_HEADERS.length, birddogRowToArray_(row), row.id);
      return jsonResponse_({ ok: true, sheet: BIRDDOG_SHEET_NAME, mode: res.mode, row: res.row });
    }

    if (action === 'delete') {
      const id = payload.id;
      if (!id) return jsonResponse_({ ok: false, error: 'Missing id' });
      let deleted = false;
      const cRow = findRowById_(customerSheet, CUSTOMER_HEADERS.length, id);
      if (cRow > 1) {
        customerSheet.deleteRow(cRow);
        deleted = true;
      }
      const bRow = findRowById_(birddogSheet, BIRDDOG_HEADERS.length, id);
      if (bRow > 1) {
        birddogSheet.deleteRow(bRow);
        deleted = true;
      }
      return jsonResponse_({ ok: true, deleted: deleted });
    }

    if (action === 'syncAll') {
      const rows = Array.isArray(payload.rows) ? payload.rows : [];
      const birddogRows = Array.isArray(payload.birddogRows) ? payload.birddogRows : [];
      syncSheetAll_(customerSheet, CUSTOMER_HEADERS, rows.map(customerRowToArray_));
      syncSheetAll_(birddogSheet, BIRDDOG_HEADERS, birddogRows.map(birddogRowToArray_));
      return jsonResponse_({
        ok: true,
        syncedCount: rows.length,
        birddogCount: birddogRows.length
      });
    }

    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
