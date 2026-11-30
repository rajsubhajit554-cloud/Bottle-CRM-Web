/**
 * Module 01 - Business Ideas (Interactive Notepad & Growth Lab)
 */

const IdeasModule = {
  activeNoteId: null,
  autoSaveTimer: null,
  searchQuery: '',
  activeCategory: 'All',

  render(activeSubCategory = 'All') {
    const data = DB.get();
    let ideas = data.ideas || [];

    const categories = ['All', 'New Ideas', 'Marketing Ideas', 'Product Ideas', 'Future Plans'];
    this.activeCategory = activeSubCategory || 'All';

    // Filter by subcategory
    let filteredIdeas = ideas;
    if (this.activeCategory && this.activeCategory !== 'All') {
      filteredIdeas = filteredIdeas.filter(i => (i.category || '').toLowerCase() === this.activeCategory.toLowerCase());
    }

    // Filter by search query if any
    if (this.searchQuery && this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      filteredIdeas = filteredIdeas.filter(i => 
        (i.title || '').toLowerCase().includes(q) || 
        (i.description || '').toLowerCase().includes(q) ||
        (i.tags || []).some(t => t.toLowerCase().includes(q))
      );
    }

    // Ensure we have an active note selected
    if (!this.activeNoteId || !ideas.some(i => i.id === this.activeNoteId)) {
      if (filteredIdeas.length > 0) {
        this.activeNoteId = filteredIdeas[0].id;
      } else if (ideas.length > 0) {
        this.activeNoteId = ideas[0].id;
      } else {
        this.activeNoteId = null;
      }
    }

    const currentNote = ideas.find(i => i.id === this.activeNoteId) || null;
    const wordCount = currentNote && currentNote.description ? currentNote.description.trim().split(/\s+/).filter(Boolean).length : 0;
    const charCount = currentNote && currentNote.description ? currentNote.description.length : 0;

    return `
      <div class="space-y-4">
        <!-- 1. Header Bar -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div class="flex items-center gap-2.5">
              <span class="px-2.5 py-1 rounded-lg bg-amber-500/10 dark:bg-amber-400/20 text-amber-600 dark:text-amber-400 text-xs font-black font-mono border border-amber-500/30">
                01 · BUSINESS IDEAS
              </span>
              <h1 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                📝 Business Notepad
                <span class="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">Live Auto-Save</span>
              </h1>
            </div>
            <p class="text-slate-500 dark:text-slate-400 text-xs mt-1">Write down, organize, brainstorm and keep all your business ideas, formulas and notes</p>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <button onclick="IdeasModule.createNewNote()" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition shadow-sm">
              <i data-lucide="plus" class="w-4 h-4"></i> + New Note
            </button>
            <button onclick="IdeasModule.copyCurrentNote()" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition border border-slate-200 dark:border-slate-700">
              <i data-lucide="copy" class="w-3.5 h-3.5"></i> Copy
            </button>
            <button onclick="IdeasModule.printCurrentNote()" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition border border-slate-200 dark:border-slate-700">
              <i data-lucide="printer" class="w-3.5 h-3.5"></i> Print
            </button>
          </div>
        </div>

        <!-- 2. Dual-Pane Notepad Layout -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          
          <!-- LEFT PANE: Notes Explorer & Filter (4 cols) -->
          <div class="lg:col-span-4 space-y-3">
            <!-- Search & Clear -->
            <div class="relative">
              <input type="text" id="ideaSearchInput" value="${this.searchQuery || ''}" oninput="IdeasModule.onSearchInput(this.value)" placeholder="Search notes & tags..." class="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:border-sky-500 focus:outline-none shadow-sm">
              <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3 top-2.5"></i>
              ${this.searchQuery ? `
                <button onclick="IdeasModule.clearSearch()" class="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs">
                  ✕
                </button>
              ` : ''}
            </div>

            <!-- Categories Tabs -->
            <div class="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1" id="ideaCategoryTabs">
              ${categories.map(cat => `
                <button onclick="IdeasModule.changeCategory('${cat}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                  (this.activeCategory === cat || (!this.activeCategory && cat === 'All'))
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }">
                  ${cat} ${cat === 'All' ? `(${ideas.length})` : `(${ideas.filter(i => (i.category || '').toLowerCase() === cat.toLowerCase()).length})`}
                </button>
              `).join('')}
            </div>

            <!-- Notes List Container -->
            <div id="ideaNotesListContainer" class="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              ${this.renderNotesListHTML(filteredIdeas)}
            </div>
          </div>

          <!-- RIGHT PANE: Interactive Notepad Sheet & Canvas (8 cols) -->
          <div class="lg:col-span-8" id="notepadCanvasContainer">
            ${this.renderNotepadCanvasHTML(currentNote, wordCount, charCount)}
          </div>
        </div>
      </div>
    `;
  },

  renderNotesListHTML(notes) {
    if (!notes || notes.length === 0) {
      return `
        <div class="text-center py-12 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-400 text-xs space-y-2">
          <div class="text-3xl">📝</div>
          <p class="font-semibold">No notes found.</p>
          <button onclick="IdeasModule.createNewNote()" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs">
            + Create First Note
          </button>
        </div>
      `;
    }

    return notes.map(idea => {
      const isActive = idea.id === this.activeNoteId;
      const snippet = (idea.description || '').replace(/\n/g, ' ').substring(0, 90) || 'Empty note...';
      return `
        <div id="note-card-${idea.id}" onclick="IdeasModule.selectNote('${idea.id}')" class="notepad-item p-3.5 rounded-2xl border transition cursor-pointer shadow-xs ${
          isActive 
            ? 'active bg-sky-50/70 dark:bg-sky-950/40 border-sky-500 shadow-sm' 
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
        }">
          <div class="flex items-start justify-between gap-2">
            <h4 id="note-card-title-${idea.id}" class="text-xs font-black text-slate-900 dark:text-white truncate ${isActive ? 'text-sky-600 dark:text-sky-400' : ''}">
              ${idea.title || 'Untitled Note'}
            </h4>
            <span id="note-card-priority-${idea.id}" class="text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase shrink-0 ${
              idea.priority === 'High' ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' :
              idea.priority === 'Medium' ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' :
              'bg-slate-100 dark:bg-slate-800 text-slate-500'
            }">
              ${idea.priority || 'Normal'}
            </span>
          </div>

          <p id="note-card-snippet-${idea.id}" class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
            ${snippet}
          </p>

          <div class="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[10px] text-slate-400">
            <span id="note-card-category-${idea.id}" class="font-medium">${idea.category || 'New Ideas'}</span>
            <span class="font-mono">${idea.date || ''}</span>
          </div>
        </div>
      `;
    }).join('');
  },

  renderNotepadCanvasHTML(currentNote, wordCount = 0, charCount = 0) {
    if (!currentNote) {
      return `
        <div class="text-center py-20 p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-3">
          <div class="text-5xl">📄</div>
          <h3 class="text-base font-bold text-slate-800 dark:text-slate-200">No Note Selected</h3>
          <p class="text-xs text-slate-400 max-w-sm mx-auto">Select a note from the left list or create a new note to start typing your ideas.</p>
          <button onclick="IdeasModule.createNewNote()" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition shadow-sm">
            + Create New Note
          </button>
        </div>
      `;
    }

    return `
      <div class="notepad-sheet rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md p-5 sm:p-6 space-y-4">
        
        <!-- Title & Header Controls -->
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span id="ideaSaveIndicator" class="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Saved
            </span>
            <div class="flex items-center gap-2">
              <button onclick="IdeasModule.saveManual(true)" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center gap-1 shadow-sm">
                💾 Save
              </button>
              <button onclick="IdeasModule.deleteCurrentNote('${currentNote.id}')" class="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 font-bold text-xs transition border border-rose-500/20 flex items-center gap-1">
                🗑️ Delete
              </button>
            </div>
          </div>

          <!-- Large Editable Title -->
          <input type="text" id="notepadTitleInput" value="${currentNote.title || ''}" oninput="IdeasModule.onNoteChange()" placeholder="Note Title / Business Idea..." class="w-full text-lg sm:text-xl font-black text-slate-900 dark:text-white bg-transparent border-b border-slate-200 dark:border-slate-800 pb-2 outline-none focus:border-sky-500 transition">
        </div>

        <!-- Metadata Row (Category, Priority, Tags) -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Category</label>
            <select id="notepadCategorySelect" onchange="IdeasModule.onNoteChange()" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500">
              <option value="New Ideas" ${currentNote.category === 'New Ideas' ? 'selected' : ''}>💡 New Ideas</option>
              <option value="Marketing Ideas" ${currentNote.category === 'Marketing Ideas' ? 'selected' : ''}>🚀 Marketing Ideas</option>
              <option value="Product Ideas" ${currentNote.category === 'Product Ideas' ? 'selected' : ''}>🧪 Product Ideas</option>
              <option value="Future Plans" ${currentNote.category === 'Future Plans' ? 'selected' : ''}>📈 Future Plans</option>
              <option value="General Notes" ${currentNote.category === 'General Notes' ? 'selected' : ''}>📝 General Notes</option>
            </select>
          </div>

          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Priority</label>
            <select id="notepadPrioritySelect" onchange="IdeasModule.onNoteChange()" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500">
              <option value="High" ${currentNote.priority === 'High' ? 'selected' : ''}>🔥 High Priority</option>
              <option value="Medium" ${currentNote.priority === 'Medium' ? 'selected' : ''}>⚡ Medium Priority</option>
              <option value="Low" ${currentNote.priority === 'Low' ? 'selected' : ''}>🌱 Low Priority</option>
            </select>
          </div>

          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Tags (Comma Separated)</label>
            <input type="text" id="notepadTagsInput" value="${(currentNote.tags || []).join(', ')}" oninput="IdeasModule.onNoteChange()" placeholder="e.g. B2B, Packaging, Capex" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500">
          </div>
        </div>

        <!-- Textarea Sheet Canvas -->
        <div class="pt-2">
          <textarea id="notepadTextarea" oninput="IdeasModule.onNoteChange()" placeholder="Start typing your business idea, execution plan, costing formulas, marketing strategy or scratchpad thoughts here..." class="notepad-textarea text-slate-800 dark:text-slate-200 placeholder-slate-400/70 focus:outline-none">${currentNote.description || ''}</textarea>
        </div>

        <!-- Bottom Notepad Footer Bar -->
        <div class="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-200 dark:border-slate-800 flex-wrap gap-2">
          <div class="flex items-center gap-3 font-mono text-[11px]">
            <span id="notepadWordCount">${wordCount} words</span>
            <span>·</span>
            <span id="notepadCharCount">${charCount} characters</span>
          </div>
          <div class="text-[11px] text-slate-400">
            Created/Updated: <strong class="text-slate-600 dark:text-slate-300 font-mono">${currentNote.date || new Date().toISOString().split('T')[0]}</strong>
          </div>
        </div>
      </div>
    `;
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
    let ideas = data.ideas || [];

    // Filter by subcategory
    let filteredIdeas = ideas;
    if (this.activeCategory && this.activeCategory !== 'All') {
      filteredIdeas = filteredIdeas.filter(i => (i.category || '').toLowerCase() === this.activeCategory.toLowerCase());
    }

    // Filter by search query if any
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
      container.innerHTML = this.renderNotesListHTML(filteredIdeas);
    }

    // Update categories tabs active status
    const tabsContainer = document.getElementById('ideaCategoryTabs');
    if (tabsContainer) {
      const categories = ['All', 'New Ideas', 'Marketing Ideas', 'Product Ideas', 'Future Plans'];
      tabsContainer.innerHTML = categories.map(cat => `
        <button onclick="IdeasModule.changeCategory('${cat}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
          (this.activeCategory === cat || (!this.activeCategory && cat === 'All'))
            ? 'bg-sky-600 text-white shadow-xs'
            : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
        }">
          ${cat} ${cat === 'All' ? `(${ideas.length})` : `(${ideas.filter(i => (i.category || '').toLowerCase() === cat.toLowerCase()).length})`}
        </button>
      `).join('');
    }

    if (window.lucide) {
      lucide.createIcons();
    }
  },

  selectNote(id) {
    if (this.activeNoteId === id) return;
    this.saveManual(false);
    this.activeNoteId = id;

    const data = DB.get();
    const note = (data.ideas || []).find(i => i.id === id);
    const canvasContainer = document.getElementById('notepadCanvasContainer');
    if (canvasContainer) {
      const wordCount = note && note.description ? note.description.trim().split(/\s+/).filter(Boolean).length : 0;
      const charCount = note && note.description ? note.description.length : 0;
      canvasContainer.innerHTML = this.renderNotepadCanvasHTML(note, wordCount, charCount);
    }

    // Update active highlight on cards
    document.querySelectorAll('.notepad-item').forEach(el => {
      el.classList.remove('active', 'bg-sky-50/70', 'dark:bg-sky-950/40', 'border-sky-500', 'shadow-sm');
      el.classList.add('bg-white', 'dark:bg-slate-900', 'border-slate-200', 'dark:border-slate-800');
    });

    const activeEl = document.getElementById(`note-card-${id}`);
    if (activeEl) {
      activeEl.classList.remove('bg-white', 'dark:bg-slate-900', 'border-slate-200', 'dark:border-slate-800');
      activeEl.classList.add('active', 'bg-sky-50/70', 'dark:bg-sky-950/40', 'border-sky-500', 'shadow-sm');
    }

    if (window.lucide) {
      lucide.createIcons();
    }
  },

  createNewNote(category = 'New Ideas') {
    this.saveManual(false);
    const newNote = {
      id: `idea-${Date.now()}`,
      title: 'New Idea Note',
      category: this.activeCategory && this.activeCategory !== 'All' ? this.activeCategory : category,
      description: '',
      priority: 'High',
      status: 'Active',
      tags: ['Growth', 'Strategy'],
      date: new Date().toISOString().split('T')[0]
    };

    const data = DB.get();
    if (!data.ideas) data.ideas = [];
    data.ideas.unshift(newNote);
    DB.save(data);

    this.activeNoteId = newNote.id;
    this.refreshLeftList();

    const canvasContainer = document.getElementById('notepadCanvasContainer');
    if (canvasContainer) {
      canvasContainer.innerHTML = this.renderNotepadCanvasHTML(newNote, 0, 0);
    }

    setTimeout(() => {
      const titleEl = document.getElementById('notepadTitleInput');
      if (titleEl) {
        titleEl.focus();
        titleEl.select();
      }
    }, 50);

    if (window.lucide) {
      lucide.createIcons();
    }
  },

  onNoteChange() {
    const indicator = document.getElementById('ideaSaveIndicator');
    if (indicator) {
      indicator.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> Saving...`;
      indicator.className = 'text-[11px] font-mono text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1.5';
    }

    const title = document.getElementById('notepadTitleInput')?.value || '';
    const desc = document.getElementById('notepadTextarea')?.value || '';
    const category = document.getElementById('notepadCategorySelect')?.value || 'New Ideas';
    const priority = document.getElementById('notepadPrioritySelect')?.value || 'High';

    // Live update card on left list without full refresh
    if (this.activeNoteId) {
      const cardTitle = document.getElementById(`note-card-title-${this.activeNoteId}`);
      if (cardTitle) cardTitle.textContent = title || 'Untitled Note';

      const cardSnippet = document.getElementById(`note-card-snippet-${this.activeNoteId}`);
      if (cardSnippet) cardSnippet.textContent = desc.replace(/\n/g, ' ').substring(0, 90) || 'Empty note...';

      const cardCat = document.getElementById(`note-card-category-${this.activeNoteId}`);
      if (cardCat) cardCat.textContent = category;
    }

    const wordCountEl = document.getElementById('notepadWordCount');
    const charCountEl = document.getElementById('notepadCharCount');
    if (wordCountEl) wordCountEl.textContent = `${desc.trim().split(/\s+/).filter(Boolean).length} words`;
    if (charCountEl) charCountEl.textContent = `${desc.length} characters`;

    clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = setTimeout(() => {
      this.saveManual(false);
    }, 350);
  },

  saveManual(showToastMsg = true) {
    if (!this.activeNoteId) return;
    const title = document.getElementById('notepadTitleInput')?.value?.trim();
    const category = document.getElementById('notepadCategorySelect')?.value || 'New Ideas';
    const priority = document.getElementById('notepadPrioritySelect')?.value || 'High';
    const tagsRaw = document.getElementById('notepadTagsInput')?.value || '';
    const desc = document.getElementById('notepadTextarea')?.value || '';

    if (title === undefined && desc === undefined) return;

    const tags = tagsRaw.split(',').map(t => t.trim()).filter(Boolean);
    const data = DB.get();
    if (!data.ideas) data.ideas = [];

    const note = data.ideas.find(i => i.id === this.activeNoteId);
    if (note) {
      if (title !== undefined) note.title = title || 'Untitled Note';
      note.category = category;
      note.priority = priority;
      note.tags = tags.length ? tags : ['Growth'];
      note.description = desc;
      note.date = new Date().toISOString().split('T')[0];
      DB.save(data);

      const indicator = document.getElementById('ideaSaveIndicator');
      if (indicator) {
        indicator.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-500"></span> Saved`;
        indicator.className = 'text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5';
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
        data.ideas = data.ideas.filter(i => i.id !== id);
        DB.save(data);
      }
      this.activeNoteId = null;
      Toast.show("Note deleted", "info");
      App.refreshView();
    }
  },

  copyCurrentNote() {
    const title = document.getElementById('notepadTitleInput')?.value || '';
    const desc = document.getElementById('notepadTextarea')?.value || '';
    const fullText = `${title}\n\n${desc}`;

    navigator.clipboard.writeText(fullText).then(() => {
      Toast.show("📋 Note copied to clipboard!", "success");
    }).catch(() => {
      Toast.show("Could not copy note text", "error");
    });
  },

  printCurrentNote() {
    const title = document.getElementById('notepadTitleInput')?.value || 'Business Idea Note';
    const category = document.getElementById('notepadCategorySelect')?.value || 'General';
    const desc = document.getElementById('notepadTextarea')?.value || '';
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
        <title>${title} - Dripza Notepad</title>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #0f172a; line-height: 1.7; }
          .header { border-bottom: 2px solid #0284c7; padding-bottom: 15px; margin-bottom: 25px; }
          .brand { font-size: 20px; font-weight: 900; color: #0284c7; }
          .meta { font-size: 12px; color: #64748b; margin-top: 4px; }
          .title { font-size: 24px; font-weight: 800; margin-bottom: 15px; color: #0f172a; }
          .content { font-size: 14px; white-space: pre-wrap; font-family: inherit; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">DRIPZA WATER · BUSINESS NOTEPAD</div>
          <div class="meta">Category: ${category} | Date: ${date}</div>
        </div>
        <div class="title">${title}</div>
        <div class="content">${desc}</div>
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


