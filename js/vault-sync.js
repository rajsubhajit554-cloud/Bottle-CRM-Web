/**
 * Dripza Water - Obsidian-Style Vault Folder & Markdown (.md) Note Sync
 * Pick a local folder ("Vault") once and every note in 01 - BUSINESS IDEAS
 * is automatically saved, renamed, and deleted as an individual .md file.
 */

(function () {
  const IDB_NAME = 'DripzaVaultDB';
  const IDB_STORE = 'handles';
  const IDB_KEY = 'activeVaultDir';

  let dirHandle = null;
  let needsPermission = false;
  let isSyncing = false;

  /* ── INDEXEDDB DIRECTORY HANDLE PERSISTENCE ── */
  function openIDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB not supported'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function persistDirHandle(handle) {
    try {
      const db = await openIDB();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY);
      await new Promise((res, rej) => {
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
      });
      db.close();
    } catch (err) {
      console.warn('[VaultSync] Could not persist vault handle:', err);
    }
  }

  async function loadPersistedDirHandle() {
    try {
      const db = await openIDB();
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      const handle = await new Promise((res, rej) => {
        req.onsuccess = () => res(req.result || null);
        req.onerror = () => rej(req.error);
      });
      db.close();
      return handle;
    } catch {
      return null;
    }
  }

  async function clearPersistedDirHandle() {
    try {
      const db = await openIDB();
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      db.close();
    } catch {
      // ignore
    }
  }

  /* ── MARKDOWN (.md) SERIALIZER & PARSER ── */
  function sanitizeFileName(title) {
    const clean = String(title || 'Untitled Note')
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 100);
    return (clean || 'Untitled Note') + '.md';
  }

  function noteToMarkdown(note) {
    const tags = Array.isArray(note.tags) && note.tags.length ? note.tags : ['Growth'];
    const lines = [
      '---',
      `id: ${note.id || ''}`,
      `category: ${note.category || 'New Ideas'}`,
      `priority: ${note.priority || 'Medium'}`,
      `date: ${note.date || new Date().toISOString().split('T')[0]}`,
      'tags:'
    ];
    tags.forEach(t => lines.push(`  - ${String(t).trim()}`));
    lines.push('---', '');
    lines.push(note.description || '');
    return lines.join('\n');
  }

  function markdownToNote(fileName, content, lastModified) {
    const fallbackTitle = fileName.replace(/\.md$/i, '');
    const fallbackDate = lastModified
      ? new Date(lastModified).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0];

    let id = '';
    let category = 'New Ideas';
    let priority = 'Medium';
    let date = fallbackDate;
    let tags = [];
    let body = content || '';

    // Parse Obsidian YAML frontmatter if present
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (fmMatch) {
      const fmRaw = fmMatch[1];
      body = fmMatch[2] || '';
      let inTags = false;

      fmRaw.split(/\r?\n/).forEach(line => {
        const trimmed = line.trim();
        if (inTags && trimmed.startsWith('- ')) {
          const tagVal = trimmed.slice(2).trim();
          if (tagVal) tags.push(tagVal);
          return;
        }
        inTags = false;
        const colonIdx = line.indexOf(':');
        if (colonIdx === -1) return;
        const key = line.slice(0, colonIdx).trim().toLowerCase();
        const val = line.slice(colonIdx + 1).trim();

        if (key === 'id') id = val;
        else if (key === 'category' && val) category = val;
        else if (key === 'priority' && val) priority = val;
        else if (key === 'date' && val) date = val;
        else if (key === 'tags') {
          if (val.startsWith('[') && val.endsWith(']')) {
            tags = val.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
          } else if (val) {
            tags = val.split(',').map(s => s.trim()).filter(Boolean);
          } else {
            inTags = true;
          }
        }
      });
    }

    return {
      id: id || `idea-md-${fallbackTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${lastModified || Date.now()}`,
      title: fallbackTitle,
      fileName: fileName,
      category: category,
      priority: priority,
      status: 'Active',
      tags: tags.length ? tags : ['Vault'],
      date: date,
      description: body.replace(/^\r?\n/, '')
    };
  }

  /* ── PERMISSIONS ── */
  async function ensurePermission(handle, allowPrompt) {
    if (!handle) return false;
    if (!handle.queryPermission) return true;

    const current = await handle.queryPermission({ mode: 'readwrite' });
    if (current === 'granted') {
      needsPermission = false;
      return true;
    }

    if (allowPrompt && handle.requestPermission) {
      const requested = await handle.requestPermission({ mode: 'readwrite' });
      if (requested === 'granted') {
        needsPermission = false;
        return true;
      }
    }

    needsPermission = true;
    return false;
  }

  function notify(msg, type = 'info') {
    if (window.Toast && typeof window.Toast.show === 'function') {
      window.Toast.show(msg, type);
    }
  }

  function refreshIdeasUI() {
    if (window.App && window.App.currentModule === 'ideas') {
      window.App.refreshView();
    }
  }

  /* ── PUBLIC API ── */
  const VaultSync = {
    async init() {
      const saved = await loadPersistedDirHandle();
      if (saved) {
        dirHandle = saved;
        await ensurePermission(dirHandle, false);
        refreshIdeasUI();
      }
    },

    isConnected() {
      return Boolean(dirHandle);
    },

    needsResume() {
      return Boolean(dirHandle && needsPermission);
    },

    getVaultName() {
      return dirHandle ? dirHandle.name : null;
    },

    getExpectedFileName(note) {
      return (note && note.fileName) || sanitizeFileName(note && note.title);
    },

    async connectVault() {
      if (!window.showDirectoryPicker) {
        notify('Your browser does not support local folder access. Use Chrome or Edge.', 'error');
        return;
      }

      try {
        const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
        const permitted = await ensurePermission(handle, true);
        if (!permitted) {
          notify('Folder write permission is required for Vault auto-save.', 'error');
          return;
        }

        dirHandle = handle;
        await persistDirHandle(handle);
        await this.syncWithVault(true);
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          console.error('[VaultSync] Connect error:', err);
          notify('Could not open Vault folder.', 'error');
        }
      }
    },

    async resumeVault() {
      if (!dirHandle) return this.connectVault();
      try {
        const permitted = await ensurePermission(dirHandle, true);
        if (permitted) {
          await this.syncWithVault(true);
        } else {
          notify('Vault folder permission denied.', 'error');
        }
      } catch (err) {
        console.error('[VaultSync] Resume error:', err);
        notify('Could not resume Vault folder.', 'error');
      }
    },

    async syncWithVault(showMsg = true) {
      if (!dirHandle || isSyncing) return;
      const permitted = await ensurePermission(dirHandle, false);
      if (!permitted) {
        refreshIdeasUI();
        return;
      }

      try {
        isSyncing = true;
        const vaultNotes = [];
        const vaultFileNames = new Set();

        const scanDir = async (directory, prefix = '') => {
          for await (const [name, entry] of directory.entries()) {
            if (name.startsWith('.')) continue; // skip .obsidian, .git, etc.
            if (entry.kind === 'file' && name.toLowerCase().endsWith('.md')) {
              const file = await entry.getFile();
              const text = await file.text();
              const note = markdownToNote(name, text, file.lastModified);
              if (prefix && note.category === 'New Ideas') {
                note.category = prefix;
              }
              vaultNotes.push(note);
              vaultFileNames.add(name.toLowerCase());
            } else if (entry.kind === 'directory' && !prefix) {
              await scanDir(entry, name);
            }
          }
        };

        await scanDir(dirHandle);

        const data = DB.get();
        const existingIdeas = Array.isArray(data.ideas) ? data.ideas : [];
        let merged = [];

        if (vaultNotes.length > 0) {
          // Load .md files from Vault, and also export any website-only notes into Vault
          const byId = new Map();
          vaultNotes.forEach(vn => byId.set(vn.id, vn));

          const toExport = [];
          existingIdeas.forEach(localNote => {
            const expectedName = sanitizeFileName(localNote.title).toLowerCase();
            if (!byId.has(localNote.id) && !vaultFileNames.has(expectedName)) {
              toExport.push(localNote);
            }
          });

          for (const note of toExport) {
            await this.saveNoteToVault(note, null, true);
          }

          merged = [...vaultNotes, ...toExport];
        } else {
          // Empty Vault folder: export all current website notes as .md files
          for (const note of existingIdeas) {
            await this.saveNoteToVault(note, null, true);
          }
          merged = existingIdeas;
        }

        data.ideas = merged;
        DB.save(data);

        if (window.IdeasModule) {
          if (!merged.some(n => n.id === window.IdeasModule.activeNoteId)) {
            window.IdeasModule.activeNoteId = merged[0] ? merged[0].id : null;
          }
        }

        refreshIdeasUI();
        if (showMsg) {
          notify(`📂 Vault "${dirHandle.name}" synced (${merged.length} .md notes)`, 'success');
        }
      } catch (err) {
        console.error('[VaultSync] Sync error:', err);
        if (showMsg) notify('Error syncing Vault folder', 'error');
      } finally {
        isSyncing = false;
      }
    },

    async saveNoteToVault(note, oldFileName = null, silent = false) {
      if (!dirHandle || !note) return false;
      const permitted = await ensurePermission(dirHandle, false);
      if (!permitted) {
        if (!silent) refreshIdeasUI();
        return false;
      }

      try {
        const newFileName = sanitizeFileName(note.title);

        // If renamed, remove the previous .md file
        if (oldFileName && oldFileName !== newFileName) {
          try {
            await dirHandle.removeEntry(oldFileName);
          } catch {
            // Old file may not exist
          }
        }

        const fileHandle = await dirHandle.getFileHandle(newFileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(noteToMarkdown(note));
        await writable.close();

        note.fileName = newFileName;
        return true;
      } catch (err) {
        console.warn('[VaultSync] Failed to write .md note:', err);
        return false;
      }
    },

    async deleteNoteFromVault(note) {
      if (!dirHandle || !note) return false;
      const permitted = await ensurePermission(dirHandle, false);
      if (!permitted) return false;

      const targetName = note.fileName || sanitizeFileName(note.title);
      try {
        await dirHandle.removeEntry(targetName);
        return true;
      } catch {
        return false;
      }
    },

    async createFolderInVault(folderName) {
      if (!dirHandle || !folderName) return false;
      const permitted = await ensurePermission(dirHandle, false);
      if (!permitted) return false;

      const cleanName = String(folderName).replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ').trim();
      if (!cleanName) return false;
      try {
        await dirHandle.getDirectoryHandle(cleanName, { create: true });
        return true;
      } catch (err) {
        console.warn('[VaultSync] Failed to create folder:', err);
        return false;
      }
    },

    async disconnect() {
      dirHandle = null;
      needsPermission = false;
      await clearPersistedDirHandle();
      refreshIdeasUI();
      notify('Vault folder disconnected.', 'info');
    }
  };

  window.VaultSync = VaultSync;

  document.addEventListener('DOMContentLoaded', () => {
    VaultSync.init();
  });
})();
