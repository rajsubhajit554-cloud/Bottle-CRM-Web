/**
 * Module 01 - Business Ideas (Full Obsidian-Style Workspace & .md Vault)
 */

const IdeasModule = {
  activeNoteId: null,
  openTabIds: [],
  collapsedFolders: {},
  autoSaveTimer: null,
  searchQuery: '',
  activeCategory: 'All',
  viewMode: 'edit', // 'edit' | 'preview' | 'graph'
  leftSidebarOpen: true,
  rightSidebarOpen: true,
  propertiesCollapsed: false,
  quickSwitcherOpen: false,
  quickSwitcherQuery: '',
  _shortcutsBound: false,

  escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  },

  bindGlobalShortcuts() {
    if (this._shortcutsBound) return;
    this._shortcutsBound = true;
    document.addEventListener('keydown', (e) => {
      if (!window.App || window.App.currentModule !== 'ideas') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        this.openQuickSwitcher();
      } else if (e.key === 'Escape' && this.quickSwitcherOpen) {
        e.preventDefault();
        this.closeQuickSwitcher();
      }
    });
  },

  ensureOpenTabs(ideas) {
    const validIds = new Set(ideas.map(i => i.id));
    this.openTabIds = this.openTabIds.filter(id => validIds.has(id));
    if (this.activeNoteId && !this.openTabIds.includes(this.activeNoteId)) {
      this.openTabIds.push(this.activeNoteId);
    }
    if (this.openTabIds.length === 0 && ideas.length > 0) {
      this.activeNoteId = ideas[0].id;
      this.openTabIds.push(ideas[0].id);
    }
  },

  extractWikiLinks(text) {
    const links = [];
    const regex = /\[\[([^\]]+)\]\]/g;
    let m;
    while ((m = regex.exec(text || '')) !== null) {
      const target = m[1].split('|')[0].trim();
      if (target && !links.includes(target)) links.push(target);
    }
    return links;
  },

  extractHeadings(text) {
    const headings = [];
    (text || '').split(/\r?\n/).forEach(line => {
      const m = line.match(/^(#{1,3})\s+(.+)$/);
      if (m) {
        headings.push({ level: m[1].length, text: m[2].trim() });
      }
    });
    return headings;
  },

  getBacklinks(note, allIdeas) {
    if (!note || !note.title) return [];
    const targetLower = note.title.trim().toLowerCase();
    return allIdeas.filter(other => {
      if (other.id === note.id) return false;
      const links = this.extractWikiLinks(other.description);
      return links.some(l => l.toLowerCase() === targetLower);
    });
  },

  render(activeSubCategory = 'All') {
    this.bindGlobalShortcuts();
    const data = DB.get();
    const ideas = data.ideas || [];
    this.activeCategory = activeSubCategory || 'All';

    let filteredIdeas = ideas;
    if (this.activeCategory && this.activeCategory !== 'All') {
      filteredIdeas = filteredIdeas.filter(i => (i.category || '').toLowerCase() === this.activeCategory.toLowerCase());
    }
    if (this.searchQuery && this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      filteredIdeas = filteredIdeas.filter(i =>
        (i.title || '').toLowerCase().includes(q) ||
        (i.description || '').toLowerCase().includes(q) ||
        (i.tags || []).some(t => t.toLowerCase().includes(q))
      );
    }

    if (!this.activeNoteId || !ideas.some(i => i.id === this.activeNoteId)) {
      this.activeNoteId = filteredIdeas[0]?.id || ideas[0]?.id || null;
    }
    this.ensureOpenTabs(ideas);

    const currentNote = ideas.find(i => i.id === this.activeNoteId) || null;
    const wordCount = currentNote?.description ? currentNote.description.trim().split(/\s+/).filter(Boolean).length : 0;
    const charCount = currentNote?.description ? currentNote.description.length : 0;
    const vaultName = (window.VaultSync && window.VaultSync.getVaultName()) || 'Dripza Vault';

    return `
      <div class="rounded-2xl overflow-hidden border border-slate-200 dark:border-[#2a2a2e] bg-white dark:bg-[#1e1e1e] shadow-2xl flex flex-col">

        <!-- 1. OBSIDIAN TOP TITLE & MULTI-TAB BAR -->
        <div class="bg-slate-100 dark:bg-[#141416] border-b border-slate-200 dark:border-[#2a2a2e] px-2.5 pt-2 flex items-end justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar pb-1.5 lg:pb-0">
            <button onclick="IdeasModule.toggleLeftSidebar()" class="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-[#27272c] text-slate-500 dark:text-slate-400 shrink-0" title="Toggle File Explorer">
              <i data-lucide="panel-left" class="w-4 h-4"></i>
            </button>

            <!-- Multi-Tab Strip -->
            <div class="flex items-end gap-1 min-w-0 overflow-x-auto no-scrollbar" id="obsidianTabsStrip">
              ${this.renderTabsHTML(ideas)}
              <button onclick="IdeasModule.createNewNote()" class="mb-1 px-2 py-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-[#27272c] text-xs font-bold shrink-0" title="New Tab / New Note">+</button>
            </div>
          </div>

          <div class="flex items-center gap-1.5 pb-1.5 shrink-0 flex-wrap">
            ${this.renderVaultControlsHTML()}
            <button onclick="IdeasModule.createNewNote()" class="px-2.5 py-1 rounded-md bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition shadow-xs" title="Create New Note">
              + New Note
            </button>
            <button onclick="IdeasModule.createNewFolder()" class="px-2.5 py-1 rounded-md bg-white dark:bg-[#252529] hover:bg-slate-50 dark:hover:bg-[#2f2f35] text-slate-700 dark:text-slate-200 font-bold text-xs transition border border-slate-200 dark:border-[#323238]" title="Create New Folder">
              + 📁 Folder
            </button>
            <button onclick="IdeasModule.toggleGraphView()" class="px-2.5 py-1 rounded-md text-xs font-bold transition border ${
              this.viewMode === 'graph'
                ? 'bg-purple-600 text-white border-purple-600'
                : 'bg-white dark:bg-[#252529] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#323238] hover:bg-slate-50 dark:hover:bg-[#2f2f35]'
            }" title="Open Graph View">
              🕸️ Graph
            </button>
            ${currentNote && this.viewMode !== 'graph' ? `
              <button onclick="IdeasModule.toggleViewMode()" class="px-2.5 py-1 rounded-md bg-white dark:bg-[#252529] hover:bg-slate-50 dark:hover:bg-[#2f2f35] text-slate-700 dark:text-slate-200 font-bold text-xs transition border border-slate-200 dark:border-[#323238]" title="Switch Edit / Reading View">
                ${this.viewMode === 'edit' ? '📖 Read' : '✏️ Edit'}
              </button>
            ` : ''}
            <button onclick="IdeasModule.toggleRightSidebar()" class="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-[#27272c] text-slate-500 dark:text-slate-400 shrink-0" title="Toggle Backlinks & Outline">
              <i data-lucide="panel-right" class="w-4 h-4"></i>
            </button>
          </div>
        </div>

        <!-- 2. OBSIDIAN WORKSPACE BODY (RIBBON + EXPLORER + EDITOR + RIGHT PANE) -->
        <div class="flex flex-col lg:flex-row min-h-[650px]">

          <!-- A. OBSIDIAN ICON RIBBON -->
          <div class="hidden lg:flex flex-col items-center justify-between w-11 py-3 bg-slate-100/80 dark:bg-[#141416] border-r border-slate-200 dark:border-[#2a2a2e] shrink-0">
            <div class="flex flex-col items-center gap-2">
              <button onclick="IdeasModule.openQuickSwitcher()" class="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-purple-500 hover:bg-purple-500/10 transition" title="Quick Switcher (Ctrl+O)">
                <i data-lucide="search" class="w-4 h-4"></i>
              </button>
              <button onclick="IdeasModule.createNewNote()" class="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-purple-500 hover:bg-purple-500/10 transition" title="New Note">
                <i data-lucide="file-plus-2" class="w-4 h-4"></i>
              </button>
              <button onclick="IdeasModule.openDailyNote()" class="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-purple-500 hover:bg-purple-500/10 transition" title="Open Today's Daily Note">
                <i data-lucide="calendar-days" class="w-4 h-4"></i>
              </button>
              <button onclick="IdeasModule.toggleGraphView()" class="p-2 rounded-lg transition ${this.viewMode === 'graph' ? 'text-purple-500 bg-purple-500/15' : 'text-slate-500 dark:text-slate-400 hover:text-purple-500 hover:bg-purple-500/10'}" title="Graph View">
                <i data-lucide="git-fork" class="w-4 h-4"></i>
              </button>
            </div>
            <div class="flex flex-col items-center gap-2">
              <button onclick="window.VaultSync && VaultSync.connectVault()" class="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-purple-500 hover:bg-purple-500/10 transition" title="Open Local Vault Folder (.md)">
                <i data-lucide="folder-git-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>

          <!-- B. LEFT FILE EXPLORER -->
          <div class="${this.leftSidebarOpen ? 'flex' : 'hidden'} w-full lg:w-64 xl:w-72 bg-slate-50/90 dark:bg-[#18181b] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#2a2a2e] flex-col shrink-0">
            <div class="p-2.5 space-y-2 border-b border-slate-200/80 dark:border-[#2a2a2e]">
              <div class="flex items-center justify-between px-1">
                <span class="text-[10px] font-black uppercase tracking-wider text-slate-400 truncate">💎 ${this.escapeHtml(vaultName)}</span>
                <div class="flex items-center gap-1">
                  <button onclick="IdeasModule.openDailyNote()" class="p-1 rounded hover:bg-slate-200 dark:hover:bg-[#27272c] text-slate-500 text-xs" title="Today's Daily Note">📅</button>
                  <button onclick="IdeasModule.createNewFolder()" class="p-1 rounded hover:bg-slate-200 dark:hover:bg-[#27272c] text-slate-600 dark:text-slate-300 font-bold text-xs" title="New Folder">+📁</button>
                  <button onclick="IdeasModule.createNewNote()" class="p-1 rounded hover:bg-slate-200 dark:hover:bg-[#27272c] text-purple-500 font-bold text-xs" title="New Note">+Note</button>
                </div>
              </div>
              <div class="relative">
                <input type="text" id="ideaSearchInput" value="${this.escapeHtml(this.searchQuery || '')}" oninput="IdeasModule.onSearchInput(this.value)" placeholder="Filter vault files..." class="w-full pl-7 pr-7 py-1.5 rounded-lg border border-slate-200 dark:border-[#2e2e34] bg-white dark:bg-[#1e1e1e] text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-purple-500 focus:outline-none">
                <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2"></i>
                ${this.searchQuery ? `<button onclick="IdeasModule.clearSearch()" class="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs">✕</button>` : ''}
              </div>
            </div>

            <!-- Collapsible Folder Tree -->
            <div id="ideaNotesListContainer" class="p-2 space-y-1 max-h-[280px] lg:max-h-[590px] overflow-y-auto flex-1">
              ${this.renderFolderTreeHTML(filteredIdeas)}
            </div>
          </div>

          <!-- C. CENTER EDITOR / READING / GRAPH CANVAS -->
          <div class="flex-1 min-w-0 bg-white dark:bg-[#1e1e1e] flex flex-col relative" id="notepadCanvasContainer">
            ${this.viewMode === 'graph'
              ? this.renderGraphViewHTML(ideas)
              : this.renderNotepadCanvasHTML(currentNote, wordCount, charCount)}
          </div>

          <!-- D. RIGHT PANE: BACKLINKS, OUTGOING LINKS & OUTLINE -->
          <div class="${this.rightSidebarOpen && currentNote && this.viewMode !== 'graph' ? 'flex' : 'hidden'} w-full lg:w-64 bg-slate-50/90 dark:bg-[#18181b] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-[#2a2a2e] flex-col shrink-0">
            ${currentNote ? this.renderRightPaneHTML(currentNote, ideas) : ''}
          </div>
        </div>

        <!-- 3. OBSIDIAN BOTTOM STATUS BAR -->
        <div class="bg-slate-100 dark:bg-[#141416] border-t border-slate-200 dark:border-[#2a2a2e] px-3.5 py-1.5 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 flex-wrap gap-2">
          <div class="flex items-center gap-3">
            <span id="ideaSaveIndicator" class="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Saved
            </span>
            <span class="hidden sm:inline text-slate-400">|</span>
            <span class="hidden sm:inline text-[10px]">
              ${window.VaultSync && window.VaultSync.isConnected()
                ? (window.VaultSync.needsResume() ? '📂 Vault paused (click Resume)' : `📂 ${this.escapeHtml(vaultName)} (.md)`)
                : '💾 Local Storage (Connect Vault for .md)'}
            </span>
          </div>
          <div class="flex items-center gap-3">
            <span class="hidden md:inline text-[10px] text-slate-400">Ctrl+O: Quick Switcher · [[ : Link Note</span>
            <span id="notepadWordCount">${wordCount} words</span>
            <span>·</span>
            <span id="notepadCharCount">${charCount} chars</span>
          </div>
        </div>
      </div>

      <!-- 4. QUICK SWITCHER MODAL (Ctrl+O) -->
      ${this.quickSwitcherOpen ? this.renderQuickSwitcherHTML(ideas) : ''}
    `;
  },

  renderTabsHTML(ideas) {
    return this.openTabIds.map(id => {
      const note = ideas.find(i => i.id === id);
      if (!note) return '';
      const isActive = id === this.activeNoteId && this.viewMode !== 'graph';
      return `
        <div onclick="IdeasModule.selectNote('${id}')" class="group flex items-center gap-1.5 px-2.5 py-1.5 rounded-t-lg text-[11px] font-medium cursor-pointer transition max-w-[175px] shrink-0 border border-b-0 ${
          isActive
            ? 'bg-white dark:bg-[#1e1e1e] text-slate-900 dark:text-white border-slate-200 dark:border-[#2a2a2e] font-bold'
            : 'bg-slate-200/50 dark:bg-[#1b1b1f] text-slate-500 dark:text-slate-400 border-transparent hover:bg-slate-200 dark:hover:bg-[#232328]'
        }">
          <span class="text-[10px] text-purple-500">📄</span>
          <span class="truncate">${this.escapeHtml(note.title || 'Untitled')}</span>
          <button onclick="event.stopPropagation(); IdeasModule.closeTab('${id}')" class="opacity-50 group-hover:opacity-100 hover:text-rose-500 ml-0.5 text-[10px] leading-none">✕</button>
        </div>
      `;
    }).join('');
  },

  renderFolderTreeHTML(notes) {
    const data = DB.get();
    const customFolders = Array.isArray(data.ideaFolders) ? data.ideaFolders : [];

    if ((!notes || notes.length === 0) && customFolders.length === 0) {
      return `
        <div class="text-center py-8 p-3 text-slate-400 text-xs space-y-2">
          <div class="text-2xl">📄</div>
          <p class="font-semibold">No notes found</p>
          <button onclick="IdeasModule.createNewNote()" class="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs">+ New Note</button>
        </div>
      `;
    }

    const groups = {};
    if (!this.searchQuery) {
      customFolders.forEach(f => {
        if (f && !groups[f]) groups[f] = [];
      });
    }
    (notes || []).forEach(n => {
      const folder = n.category || 'New Ideas';
      if (!groups[folder]) groups[folder] = [];
      groups[folder].push(n);
    });

    return Object.keys(groups).map(folder => {
      const isCollapsed = Boolean(this.collapsedFolders[folder]) && !this.searchQuery;
      const items = groups[folder];
      const safeFolder = folder.replace(/'/g, "\\'");
      return `
        <div class="space-y-0.5">
          <div class="group w-full flex items-center justify-between px-2 py-1 rounded-md text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-[#232329] transition">
            <button onclick="IdeasModule.toggleFolder('${safeFolder}')" class="flex-1 flex items-center gap-1.5 truncate text-left">
              <span class="text-[10px] text-slate-400">${isCollapsed ? '▸' : '▾'}</span>
              <span>📁</span>
              <span class="truncate">${this.escapeHtml(folder)}</span>
            </button>
            <div class="flex items-center gap-1 shrink-0">
              <button onclick="event.stopPropagation(); IdeasModule.createNewNote('${safeFolder}')" class="opacity-0 group-hover:opacity-100 px-1 rounded hover:bg-purple-500/20 text-purple-500 text-[11px]" title="New note in ${this.escapeHtml(folder)}">+</button>
              <span class="text-[10px] font-mono text-slate-400">${items.length}</span>
            </div>
          </div>

          ${isCollapsed ? '' : `
            <div class="pl-3 space-y-0.5 border-l border-slate-200 dark:border-[#2a2a2e] ml-2.5">
              ${items.length === 0 ? `<div class="px-2 py-1 text-[10px] text-slate-400 italic">Empty folder</div>` : items.map(idea => {
                const isActive = idea.id === this.activeNoteId;
                return `
                  <div id="note-card-${idea.id}" onclick="IdeasModule.selectNote('${idea.id}')" class="notepad-item px-2 py-1.5 rounded-md cursor-pointer transition flex items-center justify-between gap-1.5 ${
                    isActive
                      ? 'active bg-purple-500/15 text-purple-700 dark:text-purple-200 font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-[#232329]'
                  }">
                    <span class="flex items-center gap-1.5 min-w-0">
                      <span class="text-[10px] shrink-0">📄</span>
                      <span id="note-card-title-${idea.id}" class="text-xs truncate">${this.escapeHtml(idea.title || 'Untitled Note')}</span>
                    </span>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    }).join('');
  },

  renderRightPaneHTML(note, allIdeas) {
    const backlinks = this.getBacklinks(note, allIdeas);
    const outgoing = this.extractWikiLinks(note.description);
    const headings = this.extractHeadings(note.description);

    return `
      <div class="p-3 space-y-4 overflow-y-auto max-h-[640px] text-xs">
        <!-- Backlinks -->
        <div class="space-y-1.5">
          <div class="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>🔗 Backlinks</span>
            <span class="px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-500 font-mono">${backlinks.length}</span>
          </div>
          ${backlinks.length === 0 ? `
            <p class="text-[11px] text-slate-400 italic">No other notes link here yet. Use [[${this.escapeHtml(note.title)}]] in any note.</p>
          ` : `
            <div class="space-y-1">
              ${backlinks.map(b => `
                <button onclick="IdeasModule.selectNote('${b.id}')" class="w-full text-left px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#222227] border border-slate-200 dark:border-[#2e2e34] hover:border-purple-500 transition">
                  <div class="font-bold text-purple-600 dark:text-purple-300 truncate">📄 ${this.escapeHtml(b.title)}</div>
                  <div class="text-[10px] text-slate-400 truncate">${this.escapeHtml((b.description || '').replace(/\n/g, ' ').slice(0, 60))}</div>
                </button>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Outgoing Links -->
        <div class="space-y-1.5 pt-2 border-t border-slate-200 dark:border-[#2a2a2e]">
          <div class="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>↗ Outgoing Links</span>
            <span class="font-mono">${outgoing.length}</span>
          </div>
          ${outgoing.length === 0 ? `
            <p class="text-[11px] text-slate-400 italic">Type [[Note Name]] to link notes.</p>
          ` : `
            <div class="flex flex-wrap gap-1">
              ${outgoing.map(target => `
                <button onclick="IdeasModule.openWikiLink('${target.replace(/'/g, "\\'")}')" class="px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/20 text-[11px] font-semibold hover:bg-purple-500/20">
                  [[${this.escapeHtml(target)}]]
                </button>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Outline -->
        <div class="space-y-1.5 pt-2 border-t border-slate-200 dark:border-[#2a2a2e]">
          <div class="text-[10px] font-black uppercase tracking-wider text-slate-400">📑 Outline</div>
          ${headings.length === 0 ? `
            <p class="text-[11px] text-slate-400 italic">Use # Heading in note to see outline.</p>
          ` : `
            <div class="space-y-1">
              ${headings.map(h => `
                <div class="text-[11px] text-slate-600 dark:text-slate-300 truncate" style="padding-left: ${(h.level - 1) * 10}px">
                  <span class="text-purple-400 mr-1">#</span>${this.escapeHtml(h.text)}
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  },

  renderGraphViewHTML(ideas) {
    const W = 760;
    const H = 520;
    const cx = W / 2;
    const cy = H / 2;
    const n = ideas.length;
    const positions = {};

    ideas.forEach((idea, idx) => {
      const angle = (2 * Math.PI * idx) / Math.max(1, n);
      const radius = n <= 1 ? 0 : (idx % 2 === 0 ? 185 : 120);
      positions[idea.id] = {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
        idea
      };
    });

    const edges = [];
    ideas.forEach(src => {
      const links = this.extractWikiLinks(src.description);
      links.forEach(targetName => {
        const tgt = ideas.find(x => (x.title || '').trim().toLowerCase() === targetName.toLowerCase());
        if (tgt && tgt.id !== src.id) {
          edges.push({ from: positions[src.id], to: positions[tgt.id] });
        }
      });
    });

    return `
      <div class="flex-1 flex flex-col p-4 bg-slate-50 dark:bg-[#18181b]">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h3 class="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              🕸️ Obsidian Graph View
              <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/15 text-purple-500">${ideas.length} notes · ${edges.length} links</span>
            </h3>
            <p class="text-[11px] text-slate-400">Click any node to open that note. Link notes using [[Note Title]].</p>
          </div>
          <button onclick="IdeasModule.toggleGraphView()" class="px-3 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-bold">Back to Editor</button>
        </div>

        <div class="flex-1 rounded-xl border border-slate-200 dark:border-[#2a2a2e] bg-white dark:bg-[#121214] overflow-hidden flex items-center justify-center">
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-full max-h-[540px]">
            ${edges.map(e => `
              <line x1="${e.from.x}" y1="${e.from.y}" x2="${e.to.x}" y2="${e.to.y}" stroke="#8b5cf6" stroke-opacity="0.55" stroke-width="1.8" />
            `).join('')}

            ${Object.values(positions).map(p => {
              const isCurrent = p.idea.id === this.activeNoteId;
              const label = (p.idea.title || 'Untitled').slice(0, 22);
              return `
                <g onclick="IdeasModule.openFromGraph('${p.idea.id}')" class="cursor-pointer group">
                  <circle cx="${p.x}" cy="${p.y}" r="${isCurrent ? 11 : 8}" fill="${isCurrent ? '#a855f7' : '#6366f1'}" stroke="#ffffff" stroke-width="1.5" />
                  <text x="${p.x}" y="${p.y + 22}" text-anchor="middle" font-size="11" font-weight="${isCurrent ? '700' : '500'}" fill="currentColor" class="text-slate-700 dark:text-slate-300 select-none">
                    ${this.escapeHtml(label)}
                  </text>
                </g>
              `;
            }).join('')}
          </svg>
        </div>
      </div>
    `;
  },

  renderQuickSwitcherHTML(ideas) {
    const q = (this.quickSwitcherQuery || '').toLowerCase().trim();
    const matches = q
      ? ideas.filter(i => (i.title || '').toLowerCase().includes(q) || (i.category || '').toLowerCase().includes(q))
      : ideas;

    return `
      <div class="fixed inset-0 bg-black/60 backdrop-blur-xs z-[95] flex items-start justify-center p-4 pt-20" onclick="IdeasModule.closeQuickSwitcher()">
        <div class="w-full max-w-lg rounded-xl bg-white dark:bg-[#1e1e1e] border border-slate-200 dark:border-[#323238] shadow-2xl overflow-hidden" onclick="event.stopPropagation()">
          <div class="p-3 border-b border-slate-200 dark:border-[#2a2a2e] flex items-center gap-2">
            <span class="text-purple-500">🔍</span>
            <input id="obsidianQuickSwitcherInput" type="text" value="${this.escapeHtml(this.quickSwitcherQuery)}" oninput="IdeasModule.onQuickSwitcherInput(this.value)" placeholder="Find or create a note..." class="flex-1 bg-transparent text-sm text-slate-900 dark:text-white outline-none" autofocus>
            <button onclick="IdeasModule.closeQuickSwitcher()" class="text-xs text-slate-400 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#2a2a2e]">ESC</button>
          </div>
          <div id="obsidianQuickSwitcherList" class="max-h-80 overflow-y-auto p-1.5 space-y-0.5">
            ${this.renderQuickSwitcherItemsHTML(matches, q)}
          </div>
        </div>
      </div>
    `;
  },

  renderQuickSwitcherItemsHTML(matches, q) {
    let html = matches.slice(0, 12).map(n => `
      <button onclick="IdeasModule.selectNote('${n.id}'); IdeasModule.closeQuickSwitcher();" class="w-full text-left px-3 py-2 rounded-lg hover:bg-purple-500/15 flex items-center justify-between gap-2 text-xs">
        <span class="font-semibold text-slate-800 dark:text-slate-100 truncate">📄 ${this.escapeHtml(n.title || 'Untitled')}</span>
        <span class="text-[10px] text-slate-400 shrink-0">${this.escapeHtml(n.category || '')}</span>
      </button>
    `).join('');

    if (q && !matches.some(m => (m.title || '').toLowerCase() === q)) {
      const safeQ = this.quickSwitcherQuery.trim().replace(/'/g, "\\'");
      html += `
        <button onclick="IdeasModule.createNewNote('New Ideas', '${safeQ}'); IdeasModule.closeQuickSwitcher();" class="w-full text-left px-3 py-2 rounded-lg bg-purple-600/10 hover:bg-purple-600/20 text-purple-600 dark:text-purple-300 font-bold text-xs">
          + Create new note "${this.escapeHtml(this.quickSwitcherQuery.trim())}"
        </button>
      `;
    }
    return html || '<div class="p-4 text-center text-xs text-slate-400">Type to search notes...</div>';
  },

  renderVaultControlsHTML() {
    if (!window.VaultSync) return '';

    if (window.VaultSync.needsResume()) {
      const name = window.VaultSync.getVaultName() || 'Vault';
      return `
        <button onclick="VaultSync.resumeVault()" class="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 font-bold text-xs transition border border-amber-500/40">
          <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
          Resume (${this.escapeHtml(name)})
        </button>
      `;
    }

    if (window.VaultSync.isConnected()) {
      const name = window.VaultSync.getVaultName() || 'Vault';
      return `
        <div class="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 text-[11px] font-bold">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span class="max-w-[90px] truncate">${this.escapeHtml(name)}</span>
          <button onclick="VaultSync.syncWithVault(true)" class="px-1 rounded hover:bg-purple-500/25 text-[10px]" title="Sync .md files">↻</button>
          <button onclick="VaultSync.disconnect()" class="px-1 rounded hover:bg-rose-500/20 text-rose-500 text-[10px]" title="Disconnect">✕</button>
        </div>
      `;
    }

    return `
      <button onclick="VaultSync.connectVault()" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-purple-600/15 hover:bg-purple-600/25 text-purple-700 dark:text-purple-300 font-bold text-xs transition border border-purple-500/30" title="Connect PC Folder (Vault) for .md files">
        📂 Vault (.md)
      </button>
    `;
  },

  renderMarkdownPreview(md) {
    const escaped = this.escapeHtml(md || '');
    if (!escaped.trim()) {
      return '<p class="text-slate-400 italic text-sm">Nothing written yet. Switch to Edit mode to start typing...</p>';
    }

    const lines = escaped.split(/\r?\n/);
    const html = [];
    let inList = false;

    const formatInline = (text) => {
      return text
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/\[\[([^\]]+)\]\]/g, (_, target) => {
          const clean = target.split('|')[0].trim();
          const safeTarget = clean.replace(/'/g, "\\'");
          return `<span class="obsidian-wikilink" onclick="IdeasModule.openWikiLink('${safeTarget}')">[[${target}]]</span>`;
        });
    };

    for (const line of lines) {
      if (/^###\s+/.test(line)) {
        if (inList) { html.push('</ul>'); inList = false; }
        html.push(`<h3>${formatInline(line.replace(/^###\s+/, ''))}</h3>`);
      } else if (/^##\s+/.test(line)) {
        if (inList) { html.push('</ul>'); inList = false; }
        html.push(`<h2>${formatInline(line.replace(/^##\s+/, ''))}</h2>`);
      } else if (/^#\s+/.test(line)) {
        if (inList) { html.push('</ul>'); inList = false; }
        html.push(`<h1>${formatInline(line.replace(/^#\s+/, ''))}</h1>`);
      } else if (/^>\s+/.test(line)) {
        if (inList) { html.push('</ul>'); inList = false; }
        html.push(`<blockquote>${formatInline(line.replace(/^>\s+/, ''))}</blockquote>`);
      } else if (/^[-*]\s+\[( |x|X)\]\s+/.test(line)) {
        if (!inList) { html.push('<ul class="list-none pl-1 space-y-1">'); inList = true; }
        const checked = /^[-*]\s+\[(x|X)\]/.test(line);
        const label = line.replace(/^[-*]\s+\[( |x|X)\]\s+/, '');
        html.push(`<li class="flex items-start gap-2"><input type="checkbox" ${checked ? 'checked' : ''} disabled class="mt-1 accent-purple-500"><span>${formatInline(label)}</span></li>`);
      } else if (/^[-*]\s+/.test(line)) {
        if (!inList) { html.push('<ul>'); inList = true; }
        html.push(`<li>${formatInline(line.replace(/^[-*]\s+/, ''))}</li>`);
      } else if (line.trim() === '') {
        if (inList) { html.push('</ul>'); inList = false; }
        html.push('<div class="h-2"></div>');
      } else {
        if (inList) { html.push('</ul>'); inList = false; }
        html.push(`<p>${formatInline(line)}</p>`);
      }
    }

    if (inList) html.push('</ul>');
    return html.join('');
  },

  renderNotepadCanvasHTML(currentNote) {
    if (!currentNote) {
      return `
        <div class="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-3">
          <div class="text-5xl">💎</div>
          <h3 class="text-base font-bold text-slate-800 dark:text-slate-200">No Note Open</h3>
          <p class="text-xs text-slate-400 max-w-sm">Select a note from the File Explorer or press Ctrl+O to open Quick Switcher.</p>
          <button onclick="IdeasModule.createNewNote()" class="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition">+ Create New Note</button>
        </div>
      `;
    }

    const mdName = (window.VaultSync && window.VaultSync.getExpectedFileName(currentNote)) || `${currentNote.title || 'Untitled Note'}.md`;

    return `
      <div class="flex-1 overflow-y-auto relative">
        <div class="max-w-3xl w-full mx-auto px-5 sm:px-10 py-6 space-y-4">

          <!-- Note Action Bar -->
          <div class="flex items-center justify-between gap-2 flex-wrap text-[11px]">
            <span id="notepadMdBadge" class="font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/20">
              ${this.escapeHtml(mdName)}
            </span>
            <div class="flex items-center gap-1.5 flex-wrap">
              <button onclick="IdeasModule.copyCurrentNote()" class="px-2 py-1 rounded-md bg-slate-100 dark:bg-[#252529] hover:bg-slate-200 dark:hover:bg-[#2f2f35] text-slate-600 dark:text-slate-300 font-semibold transition" title="Copy">📋</button>
              <button onclick="IdeasModule.printCurrentNote()" class="px-2 py-1 rounded-md bg-slate-100 dark:bg-[#252529] hover:bg-slate-200 dark:hover:bg-[#2f2f35] text-slate-600 dark:text-slate-300 font-semibold transition" title="Print">🖨️</button>
              <button onclick="IdeasModule.saveManual(true)" class="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition">💾 Save</button>
              <button onclick="IdeasModule.deleteCurrentNote('${currentNote.id}')" class="px-2 py-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-bold transition">🗑️</button>
            </div>
          </div>

          <!-- Obsidian H1 Inline Title -->
          <input type="text" id="notepadTitleInput" value="${this.escapeHtml(currentNote.title || '')}" oninput="IdeasModule.onNoteChange()" placeholder="Untitled Note" class="w-full text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 bg-transparent border-none outline-none tracking-tight placeholder-slate-400/60">

          ${this.viewMode === 'preview' ? `
            <hr class="border-slate-200/80 dark:border-[#2a2a2e]">
            <div class="obsidian-preview text-slate-800 dark:text-slate-200 text-sm min-h-[440px]">
              ${this.renderMarkdownPreview(currentNote.description || '')}
            </div>
          ` : `
            <!-- Markdown Quick Formatting Bar -->
            <div class="flex items-center gap-1 flex-wrap py-1 border-y border-slate-200/80 dark:border-[#2a2a2e] text-[11px]">
              <button type="button" onclick="IdeasModule.insertSnippet('# ')" class="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-[#2a2a2e] font-bold text-slate-600 dark:text-slate-300">H1</button>
              <button type="button" onclick="IdeasModule.insertSnippet('## ')" class="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-[#2a2a2e] font-bold text-slate-600 dark:text-slate-300">H2</button>
              <button type="button" onclick="IdeasModule.insertWrap('**','**')" class="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-[#2a2a2e] font-bold text-slate-600 dark:text-slate-300">B</button>
              <button type="button" onclick="IdeasModule.insertWrap('*','*')" class="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-[#2a2a2e] italic text-slate-600 dark:text-slate-300">I</button>
              <button type="button" onclick="IdeasModule.insertSnippet('- [ ] ')" class="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-[#2a2a2e] text-slate-600 dark:text-slate-300">☑ Task</button>
              <button type="button" onclick="IdeasModule.insertSnippet('[[')" class="px-2 py-0.5 rounded hover:bg-purple-500/15 text-purple-600 dark:text-purple-300 font-mono font-bold">[[Link]]</button>
            </div>

            <div class="relative">
              <textarea id="notepadTextarea" onkeydown="IdeasModule.onEditorKeyDown(event)" oninput="IdeasModule.onNoteChange()" placeholder="Write in Markdown... (# Heading, **bold**, - [ ] checklist, [[Link Another Note]])" class="notepad-textarea text-slate-800 dark:text-slate-200 placeholder-slate-400/60 focus:outline-none">${this.escapeHtml(currentNote.description || '')}</textarea>
              <div id="obsidianWikiSuggest" class="hidden absolute left-0 top-12 z-40 w-64 max-h-48 overflow-y-auto rounded-xl bg-white dark:bg-[#252529] border border-purple-500/40 shadow-xl p-1 space-y-0.5"></div>
            </div>
          `}
        </div>
      </div>
    `;
  },

  insertSnippet(snippet) {
    const ta = document.getElementById('notepadTextarea');
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(end);
    ta.focus();
    ta.selectionStart = ta.selectionEnd = start + snippet.length;
    this.onNoteChange();
  },

  insertWrap(before, after) {
    const ta = document.getElementById('notepadTextarea');
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end) || 'text';
    ta.value = ta.value.slice(0, start) + before + selected + after + ta.value.slice(end);
    ta.focus();
    ta.selectionStart = start + before.length;
    ta.selectionEnd = start + before.length + selected.length;
    this.onNoteChange();
  },

  onEditorKeyDown(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      this.insertSnippet('  ');
    }
  },

  updateWikiAutocomplete() {
    const ta = document.getElementById('notepadTextarea');
    const box = document.getElementById('obsidianWikiSuggest');
    if (!ta || !box) return;

    const beforeCursor = ta.value.slice(0, ta.selectionStart);
    const match = beforeCursor.match(/\[\[([^\[\]\n]*)$/);
    if (!match) {
      box.classList.add('hidden');
      return;
    }

    const q = match[1].toLowerCase().trim();
    const ideas = (DB.get().ideas || []).filter(i => i.id !== this.activeNoteId);
    const matches = q
      ? ideas.filter(i => (i.title || '').toLowerCase().includes(q))
      : ideas;

    if (matches.length === 0) {
      box.classList.add('hidden');
      return;
    }

    box.innerHTML = matches.slice(0, 6).map(m => {
      const safeTitle = (m.title || 'Untitled').replace(/'/g, "\\'");
      return `
        <button type="button" onclick="IdeasModule.completeWikiLink('${safeTitle}')" class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-purple-500/15 text-xs text-slate-800 dark:text-slate-100 truncate">
          📄 ${this.escapeHtml(m.title)}
        </button>
      `;
    }).join('');
    box.classList.remove('hidden');
  },

  completeWikiLink(title) {
    const ta = document.getElementById('notepadTextarea');
    const box = document.getElementById('obsidianWikiSuggest');
    if (!ta) return;

    const pos = ta.selectionStart;
    const before = ta.value.slice(0, pos);
    const after = ta.value.slice(pos);
    const replacedBefore = before.replace(/\[\[([^\[\]\n]*)$/, `[[${title}]]`);
    ta.value = replacedBefore + after;
    ta.focus();
    ta.selectionStart = ta.selectionEnd = replacedBefore.length;
    if (box) box.classList.add('hidden');
    this.onNoteChange();
  },

  toggleLeftSidebar() {
    this.leftSidebarOpen = !this.leftSidebarOpen;
    App.refreshView();
  },

  toggleRightSidebar() {
    this.rightSidebarOpen = !this.rightSidebarOpen;
    App.refreshView();
  },

  toggleGraphView() {
    if (this.viewMode === 'edit') this.saveManual(false);
    this.viewMode = this.viewMode === 'graph' ? 'edit' : 'graph';
    App.refreshView();
  },

  openFromGraph(id) {
    this.viewMode = 'edit';
    this.selectNote(id);
  },

  createNewFolder() {
    const raw = prompt('Enter new folder name:');
    const folderName = (raw || '').replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ').trim();
    if (!folderName) return;

    const data = DB.get();
    if (!Array.isArray(data.ideaFolders)) data.ideaFolders = [];
    if (!data.ideaFolders.some(f => f.toLowerCase() === folderName.toLowerCase())) {
      data.ideaFolders.push(folderName);
      DB.save(data);
    }

    if (window.VaultSync && typeof window.VaultSync.createFolderInVault === 'function') {
      window.VaultSync.createFolderInVault(folderName);
    }

    this.collapsedFolders[folderName] = false;
    Toast.show(`📁 Folder "${folderName}" created!`, 'success');
    App.refreshView();
  },

  toggleFolder(folderName) {
    this.collapsedFolders[folderName] = !this.collapsedFolders[folderName];
    this.refreshLeftList();
  },

  closeTab(id) {
    if (this.activeNoteId === id && this.viewMode === 'edit') {
      this.saveManual(false);
    }
    this.openTabIds = this.openTabIds.filter(t => t !== id);
    if (this.activeNoteId === id) {
      this.activeNoteId = this.openTabIds[this.openTabIds.length - 1] || null;
    }
    App.refreshView();
  },

  openQuickSwitcher() {
    this.quickSwitcherOpen = true;
    this.quickSwitcherQuery = '';
    App.refreshView();
    setTimeout(() => document.getElementById('obsidianQuickSwitcherInput')?.focus(), 40);
  },

  closeQuickSwitcher() {
    this.quickSwitcherOpen = false;
    App.refreshView();
  },

  onQuickSwitcherInput(val) {
    this.quickSwitcherQuery = val;
    const list = document.getElementById('obsidianQuickSwitcherList');
    if (!list) return;
    const q = val.toLowerCase().trim();
    const ideas = DB.get().ideas || [];
    const matches = q
      ? ideas.filter(i => (i.title || '').toLowerCase().includes(q) || (i.category || '').toLowerCase().includes(q))
      : ideas;
    list.innerHTML = this.renderQuickSwitcherItemsHTML(matches, q);
  },

  openDailyNote() {
    const today = new Date().toISOString().split('T')[0];
    const data = DB.get();
    const existing = (data.ideas || []).find(i => (i.title || '').trim() === today);
    if (existing) {
      this.viewMode = 'edit';
      this.selectNote(existing.id);
      return;
    }
    this.createNewNote('Daily Notes', today, `# Daily Note — ${today}\n\n## Priorities\n- [ ] \n\n## Notes & Ideas\n- `);
  },

  toggleViewMode() {
    if (this.viewMode === 'edit') {
      this.saveManual(false);
      this.viewMode = 'preview';
    } else {
      this.viewMode = 'edit';
    }
    App.refreshView();
  },

  toggleProperties() {
    this.propertiesCollapsed = !this.propertiesCollapsed;
    const box = document.getElementById('obsidianPropertiesBox');
    if (box) box.classList.toggle('hidden', this.propertiesCollapsed);
  },

  openWikiLink(targetTitle) {
    const data = DB.get();
    const match = (data.ideas || []).find(
      i => (i.title || '').trim().toLowerCase() === targetTitle.trim().toLowerCase()
    );
    if (match) {
      this.viewMode = 'edit';
      this.selectNote(match.id);
    } else if (confirm(`Note "${targetTitle}" does not exist yet. Create it?`)) {
      this.createNewNote('New Ideas', targetTitle);
    }
  },

  changeCategory(cat) {
    this.activeCategory = cat;
    this.refreshLeftList();
  },

  onSearchInput(val) {
    this.searchQuery = val;
    this.refreshLeftList();
  },

  clearSearch() {
    this.searchQuery = '';
    const input = document.getElementById('ideaSearchInput');
    if (input) input.value = '';
    this.refreshLeftList();
  },

  refreshLeftList() {
    const data = DB.get();
    const ideas = data.ideas || [];

    let filteredIdeas = ideas;
    if (this.activeCategory && this.activeCategory !== 'All') {
      filteredIdeas = filteredIdeas.filter(i => (i.category || '').toLowerCase() === this.activeCategory.toLowerCase());
    }
    if (this.searchQuery && this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      filteredIdeas = filteredIdeas.filter(i =>
        (i.title || '').toLowerCase().includes(q) ||
        (i.description || '').toLowerCase().includes(q) ||
        (i.tags || []).some(t => t.toLowerCase().includes(q))
      );
    }

    const container = document.getElementById('ideaNotesListContainer');
    if (container) {
      container.innerHTML = this.renderFolderTreeHTML(filteredIdeas);
    }
  },

  selectNote(id) {
    if (this.activeNoteId === id && this.viewMode !== 'graph') return;
    if (this.viewMode === 'edit') {
      this.saveManual(false);
    }
    if (this.viewMode === 'graph') {
      this.viewMode = 'edit';
    }
    this.activeNoteId = id;
    if (!this.openTabIds.includes(id)) {
      this.openTabIds.push(id);
    }
    App.refreshView();
  },

  createNewNote(category = 'New Ideas', customTitle = 'New Idea Note', customBody = '') {
    if (this.viewMode === 'edit') {
      this.saveManual(false);
    }
    this.viewMode = 'edit';

    const newNote = {
      id: `idea-${Date.now()}`,
      title: customTitle,
      category: this.activeCategory && this.activeCategory !== 'All' ? this.activeCategory : category,
      description: customBody,
      priority: 'High',
      status: 'Active',
      tags: ['Growth', 'Strategy'],
      date: new Date().toISOString().split('T')[0]
    };

    const data = DB.get();
    if (!data.ideas) data.ideas = [];
    data.ideas.unshift(newNote);
    DB.save(data);

    if (window.VaultSync) {
      window.VaultSync.saveNoteToVault(newNote);
    }

    this.activeNoteId = newNote.id;
    if (!this.openTabIds.includes(newNote.id)) {
      this.openTabIds.push(newNote.id);
    }
    App.refreshView();

    setTimeout(() => {
      const titleEl = document.getElementById('notepadTitleInput');
      if (titleEl) {
        titleEl.focus();
        titleEl.select();
      }
    }, 50);
  },

  onNoteChange() {
    const indicator = document.getElementById('ideaSaveIndicator');
    if (indicator) {
      indicator.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> Saving...`;
      indicator.className = 'text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1.5';
    }

    const title = document.getElementById('notepadTitleInput')?.value || '';
    const desc = document.getElementById('notepadTextarea')?.value || '';

    if (this.activeNoteId) {
      const cardTitle = document.getElementById(`note-card-title-${this.activeNoteId}`);
      if (cardTitle) cardTitle.textContent = title || 'Untitled Note';
    }

    const wordCountEl = document.getElementById('notepadWordCount');
    const charCountEl = document.getElementById('notepadCharCount');
    if (wordCountEl) wordCountEl.textContent = `${desc.trim().split(/\s+/).filter(Boolean).length} words`;
    if (charCountEl) charCountEl.textContent = `${desc.length} chars`;

    this.updateWikiAutocomplete();

    clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = setTimeout(() => {
      this.saveManual(false);
    }, 350);
  },

  saveManual(showToastMsg = true) {
    if (!this.activeNoteId) return;
    const title = document.getElementById('notepadTitleInput')?.value?.trim();
    const desc = document.getElementById('notepadTextarea')?.value || '';

    if (title === undefined && desc === undefined) return;

    const data = DB.get();
    if (!data.ideas) data.ideas = [];

    const note = data.ideas.find(i => i.id === this.activeNoteId);
    if (note) {
      const oldFileName = note.fileName || null;
      if (title !== undefined) note.title = title || 'Untitled Note';
      note.description = desc;
      note.date = new Date().toISOString().split('T')[0];
      DB.save(data);

      if (window.VaultSync) {
        window.VaultSync.saveNoteToVault(note, oldFileName).then((ok) => {
          if (ok) {
            const mdBadge = document.getElementById('notepadMdBadge');
            if (mdBadge) mdBadge.textContent = note.fileName || '';
          }
        });
      }

      const indicator = document.getElementById('ideaSaveIndicator');
      if (indicator) {
        indicator.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-500"></span> Saved`;
        indicator.className = 'text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5';
      }

      if (showToastMsg) {
        Toast.show(`✓ Note "${note.title}" saved!`, 'success');
      }
    }
  },

  deleteCurrentNote(id) {
    if (!id) id = this.activeNoteId;
    if (!id) return;

    if (confirm("Are you sure you want to delete this note?")) {
      const data = DB.get();
      if (data.ideas) {
        const targetNote = data.ideas.find(i => i.id === id);
        if (window.VaultSync && targetNote) {
          window.VaultSync.deleteNoteFromVault(targetNote);
        }
        data.ideas = data.ideas.filter(i => i.id !== id);
        DB.save(data);
      }
      this.openTabIds = this.openTabIds.filter(t => t !== id);
      this.activeNoteId = this.openTabIds[0] || null;
      Toast.show("Note deleted", "info");
      App.refreshView();
    }
  },

  copyCurrentNote() {
    const data = DB.get();
    const note = (data.ideas || []).find(i => i.id === this.activeNoteId);
    const title = document.getElementById('notepadTitleInput')?.value || (note && note.title) || '';
    const desc = document.getElementById('notepadTextarea')?.value || (note && note.description) || '';
    const fullText = `${title}\n\n${desc}`;

    navigator.clipboard.writeText(fullText).then(() => {
      Toast.show("📋 Note copied to clipboard!", "success");
    }).catch(() => {
      Toast.show("Could not copy note text", "error");
    });
  },

  printCurrentNote() {
    const data = DB.get();
    const note = (data.ideas || []).find(i => i.id === this.activeNoteId);
    const title = document.getElementById('notepadTitleInput')?.value || (note && note.title) || 'Business Idea Note';
    const category = document.getElementById('notepadCategorySelect')?.value || (note && note.category) || 'General';
    const desc = document.getElementById('notepadTextarea')?.value || (note && note.description) || '';
    const date = new Date().toLocaleDateString();

    const printWin = window.open('', '_blank', 'width=800,height=900');
    if (!printWin) {
      alert('Please allow popups to print note.');
      return;
    }

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${this.escapeHtml(title)} - Dripza Vault</title>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #0f172a; line-height: 1.7; }
          .header { border-bottom: 2px solid #7c3aed; padding-bottom: 15px; margin-bottom: 25px; }
          .brand { font-size: 20px; font-weight: 900; color: #7c3aed; }
          .meta { font-size: 12px; color: #64748b; margin-top: 4px; }
          .title { font-size: 24px; font-weight: 800; margin-bottom: 15px; color: #0f172a; }
          .content { font-size: 14px; white-space: pre-wrap; font-family: inherit; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">DRIPZA WATER · BUSINESS VAULT</div>
          <div class="meta">Category: ${this.escapeHtml(category)} | Date: ${date}</div>
        </div>
        <div class="title">${this.escapeHtml(title)}</div>
        <div class="content">${this.escapeHtml(desc)}</div>
        <script>window.print();</script>
      </body>
      </html>
    `);
    printWin.document.close();
  },

  openNewModal() {
    this.createNewNote();
  },

  openEditModal(id) {
    this.selectNote(id);
  },

  deleteIdea(id) {
    this.deleteCurrentNote(id);
  }
};

window.IdeasModule = IdeasModule;
