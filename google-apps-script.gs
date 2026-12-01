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

const DRIVE_FOLDER_NAME = 'Bottle CRM Web';
const DRIVE_FOLDER_PROP_KEY = 'DRIPZA_DRIVE_FOLDER_ID';
const DRIVE_BACKUP_FILE_NAME = 'dripza_crm_backup.json';
const DRIVE_FILE_PROP_KEY = 'DRIPZA_BACKUP_FILE_ID';
const FIREBASE_API_KEY = 'AIzaSyBjm_Fa1wLWDhKedgbrmvh9qckalfQWiho';

function verifyFirebaseToken_(idToken) {
  if (!idToken) return { user: null, error: 'Missing login token' };
  try {
    const url = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(FIREBASE_API_KEY);
    const res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: {
        Referer: 'https://bottle-crm-59c58.firebaseapp.com/'
      },
      payload: JSON.stringify({ idToken: String(idToken) }),
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    const text = res.getContentText();
    if (code !== 200) {
      let msg = 'HTTP ' + code;
      try {
        const errJson = JSON.parse(text);
        if (errJson && errJson.error && errJson.error.message) {
          msg = errJson.error.message;
        }
      } catch (ignore) {}
      return { user: null, error: 'Token verify failed (' + msg + ')' };
    }
    const data = JSON.parse(text);
    if (data && Array.isArray(data.users) && data.users.length > 0) {
      return { user: data.users[0], error: null };
    }
    return { user: null, error: 'No matching Firebase user found' };
  } catch (e) {
    return { user: null, error: 'Verify exception: ' + String(e) };
  }
}

function getOrCreateDriveFolder_() {
  const props = PropertiesService.getScriptProperties();
  const savedFolderId = props.getProperty(DRIVE_FOLDER_PROP_KEY);
  if (savedFolderId) {
    try {
      const existing = DriveApp.getFolderById(savedFolderId);
      if (existing && !existing.isTrashed()) {
        return existing;
      }
    } catch (e) {
      // Folder may have been deleted; fall through to search/create
    }
  }

  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  while (folders.hasNext()) {
    const folder = folders.next();
    if (!folder.isTrashed()) {
      props.setProperty(DRIVE_FOLDER_PROP_KEY, folder.getId());
      return folder;
    }
  }

  const created = DriveApp.createFolder(DRIVE_FOLDER_NAME);
  props.setProperty(DRIVE_FOLDER_PROP_KEY, created.getId());
  return created;
}

function ensureFileInFolder_(file, folder) {
  if (!file || !folder) return;
  try {
    const folderId = folder.getId();
    const parents = file.getParents();
    while (parents.hasNext()) {
      if (parents.next().getId() === folderId) {
        return;
      }
    }
    file.moveTo(folder);
  } catch (e) {
    // Ignore if user lacks move permission on an existing file
  }
}

function ensureSpreadsheetInFolder_(folder) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (ss) {
      const ssFile = DriveApp.getFileById(ss.getId());
      ensureFileInFolder_(ssFile, folder);
    }
  } catch (e) {
    // Ignore if standalone script without active spreadsheet
  }
}

function getOrCreateDriveBackupFile_() {
  const props = PropertiesService.getScriptProperties();
  const folder = getOrCreateDriveFolder_();
  ensureSpreadsheetInFolder_(folder);

  const savedId = props.getProperty(DRIVE_FILE_PROP_KEY);
  if (savedId) {
    try {
      const existing = DriveApp.getFileById(savedId);
      if (existing && !existing.isTrashed()) {
        ensureFileInFolder_(existing, folder);
        return existing;
      }
    } catch (e) {
      // File may have been deleted; fall through to search/create
    }
  }

  const folderFiles = folder.getFilesByName(DRIVE_BACKUP_FILE_NAME);
  while (folderFiles.hasNext()) {
    const file = folderFiles.next();
    if (!file.isTrashed()) {
      props.setProperty(DRIVE_FILE_PROP_KEY, file.getId());
      return file;
    }
  }

  const anyFiles = DriveApp.getFilesByName(DRIVE_BACKUP_FILE_NAME);
  while (anyFiles.hasNext()) {
    const file = anyFiles.next();
    if (!file.isTrashed()) {
      ensureFileInFolder_(file, folder);
      props.setProperty(DRIVE_FILE_PROP_KEY, file.getId());
      return file;
    }
  }

  const created = folder.createFile(DRIVE_BACKUP_FILE_NAME, '{}', MimeType.PLAIN_TEXT);
  props.setProperty(DRIVE_FILE_PROP_KEY, created.getId());
  return created;
}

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
  sheet.appendRow(values);
  return { mode: 'added', row: sheet.getLastRow() };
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

function setupDriveFolder() {
  const file = getOrCreateDriveBackupFile_();
  const url = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(FIREBASE_API_KEY);
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { Referer: 'https://bottle-crm-59c58.firebaseapp.com/' },
    payload: JSON.stringify({ idToken: 'test' }),
    muteHttpExceptions: true
  });
  Logger.log('Ready in folder "' + DRIVE_FOLDER_NAME + '": ' + file.getName() + ' | Auth API HTTP: ' + res.getResponseCode());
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

    if (action === 'getBackup') {
      const authRes = verifyFirebaseToken_(payload.idToken);
      if (!authRes.user) {
        return jsonResponse_({ ok: false, error: 'Unauthorized: ' + authRes.error });
      }
      const file = getOrCreateDriveBackupFile_();
      const content = file.getBlob().getDataAsString() || '{}';
      let parsed = null;
      try {
        parsed = JSON.parse(content);
      } catch (parseErr) {
        parsed = null;
      }
      const hasData = Boolean(
        parsed &&
        (
          (Array.isArray(parsed.crmCustomers) && parsed.crmCustomers.length > 0) ||
          (parsed.mainData && typeof parsed.mainData === 'object')
        )
      );
      return jsonResponse_({
        ok: true,
        exists: hasData,
        backup: hasData ? parsed : null
      });
    }

    if (action === 'saveBackup') {
      const authRes = verifyFirebaseToken_(payload.idToken);
      if (!authRes.user) {
        return jsonResponse_({ ok: false, error: 'Unauthorized: ' + authRes.error });
      }
      const authUser = authRes.user;
      const backup = payload.backup;
      if (!backup || typeof backup !== 'object') {
        return jsonResponse_({ ok: false, error: 'Missing backup payload' });
      }
      backup.updatedBy = authUser.email || authUser.localId || '';
      backup.serverSavedAt = new Date().toISOString();
      const file = getOrCreateDriveBackupFile_();
      file.setContent(JSON.stringify(backup));
      return jsonResponse_({
        ok: true,
        savedAt: backup.serverSavedAt
      });
    }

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
