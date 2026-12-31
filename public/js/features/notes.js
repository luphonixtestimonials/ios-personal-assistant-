/**
 * Synvy — Notes Bento Grid, Tags, Pins & Rich-Text Markdown Editor
 */
import { state, STORAGE_KEY_NOTES, saveStorage, escapeHTML, getBackendBaseUrl } from '../core/state.js';
import { playSound, showToast } from '../core/feedback.js';
import { syncNoteToCloud, fetchNotesFromCloud } from '../core/sync.js';
import { switchView } from '../core/navigation.js';
import { mountFloatingContextMenu, closeTaskContextMenus, getTaskCategoryIcon } from './tasks.js';

// --- Complete Notes Engine (Matching Screenshot Design & Color Palette) ---
// ==========================================================================

export const CATEGORY_COLORS = {
  Personal: '#EC4899',
  Study: '#8B5CF6',
  Work: '#3B82F6',
  Ideas: '#06B6D4',
  Health: '#10B981'
};

export function getNoteIconAndColor(note) {
  if (note.icon && note.color) {
    return { icon: note.icon, color: note.color };
  }
  const cat = (note.category || 'Personal').toLowerCase();
  const title = (note.title || '').toLowerCase();

  if (title.includes('idea') || title.includes('brainstorm') || title.includes('app')) {
    return { icon: 'fa-lightbulb', color: 'blue' };
  }
  if (title.includes('shop') || title.includes('buy') || title.includes('grocery') || title.includes('store')) {
    return { icon: 'fa-cart-shopping', color: 'emerald' };
  }
  if (title.includes('reflect') || title.includes('journal') || title.includes('diary') || title.includes('gratitude')) {
    return { icon: 'fa-heart', color: 'pink' };
  }
  if (cat === 'study' || title.includes('lecture') || title.includes('exam') || title.includes('book') || title.includes('course')) {
    return { icon: 'fa-book-open', color: 'indigo' };
  }
  if (cat === 'work') {
    return { icon: 'fa-briefcase', color: 'blue' };
  }
  if (cat === 'health') {
    return { icon: 'fa-heart-pulse', color: 'emerald' };
  }
  return { icon: 'fa-note-sticky', color: 'purple' };
}

export function formatNoteDate(dateStr, fallbackStr) {
  if (fallbackStr) return fallbackStr;
  if (!dateStr) return 'Just now';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'Recently';
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHour / 24);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return 'Recently';
  }
}

export function formatNoteCardDate(dateStr, fullYear = false) {
  if (!dateStr) return 'Recently';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-US', fullYear
      ? { month: 'short', day: 'numeric', year: 'numeric' }
      : { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

export function renderNotes() {
  const pinnedSection = document.getElementById('notes-pinned-section');
  const pinnedContainer = document.getElementById('notes-pinned-container');
  const allSection = document.getElementById('notes-all-section');
  const container = document.getElementById('notes-cards-container');
  const emptyState = document.getElementById('notes-empty-state');
  if (!container) return;

  let list = Array.isArray(state.notes) ? [...state.notes] : [];

  // Filter by Category or Pinned
  if (state.currentNoteCategory === 'pinned') {
    list = list.filter((n) => Boolean(n.is_pinned));
  } else if (state.currentNoteCategory && state.currentNoteCategory !== 'all') {
    const targetCat = state.currentNoteCategory.toLowerCase();
    list = list.filter((n) => (n.category || '').toLowerCase() === targetCat);
  }

  // Filter by Search Query
  if (state.notesSearchQuery) {
    const q = state.notesSearchQuery.toLowerCase().trim();
    list = list.filter((n) => {
      const titleMatch = (n.title || '').toLowerCase().includes(q);
      const contentMatch = (n.content || '').toLowerCase().includes(q);
      const tagsMatch = Array.isArray(n.tags) && n.tags.some((t) => String(t).toLowerCase().includes(q));
      return titleMatch || contentMatch || tagsMatch;
    });
  }

  // Sort Notes
  list.sort((a, b) => {
    if (state.notesSortBy === 'pinned') {
      if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) {
        return a.is_pinned ? -1 : 1;
      }
    }
    if (state.notesSortBy === 'title') {
      return (a.title || '').localeCompare(b.title || '');
    }
    const tA = new Date(a.updated_at || a.created_at || 0).getTime();
    const tB = new Date(b.updated_at || b.created_at || 0).getTime();
    return tB - tA;
  });

  const attachCardClicks = (rootEl) => {
    if (!rootEl) return;
    rootEl.querySelectorAll('.note-bento-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        const dotsBtn = e.target.closest('.note-card-dots-btn');
        if (dotsBtn) {
          e.stopPropagation();
          openNoteContextMenu(card.dataset.noteId, dotsBtn);
          return;
        }
        const pinBtn = e.target.closest('.note-pinned-pin-btn');
        if (pinBtn) {
          e.stopPropagation();
          togglePinNote(card.dataset.noteId);
          return;
        }
        openNoteEditor(card.dataset.noteId);
      });
    });
  };

  if (list.length === 0) {
    if (pinnedContainer) pinnedContainer.innerHTML = '';
    if (pinnedSection) pinnedSection.classList.add('hidden');
    if (allSection) allSection.classList.add('hidden');
    container.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  const pinnedList = pinnedContainer && state.currentNoteCategory === 'all'
    ? list.filter((n) => Boolean(n.is_pinned))
    : (state.currentNoteCategory === 'pinned' ? list : []);
  const regularList = pinnedContainer && (state.currentNoteCategory === 'all' || state.currentNoteCategory === 'pinned')
    ? list.filter((n) => !n.is_pinned)
    : list;

  if (pinnedSection && pinnedContainer) {
    if (pinnedList.length > 0) {
      pinnedSection.classList.remove('hidden');
      pinnedContainer.innerHTML = pinnedList.map((note) => {
        const catName = note.category || 'Work';
        const catIcon = getTaskCategoryIcon(catName);
        const dateStr = formatNoteCardDate(note.updated_at || note.created_at, true);
        const previewText = (note.content || '').trim().replace(/[#*`_[\]]/g, '') || 'No additional text';
        return `
          <div class="note-bento-card pinned-spotlight" data-note-id="${escapeHTML(note.id)}">
            <svg class="pinned-arcs-svg" viewBox="0 0 140 100" fill="none" aria-hidden="true">
              <circle cx="115" cy="88" r="32" stroke="rgba(104,92,196,0.22)" stroke-width="1.5"/>
              <circle cx="115" cy="88" r="52" stroke="rgba(104,92,196,0.18)" stroke-width="1.5"/>
              <circle cx="115" cy="88" r="72" stroke="rgba(104,92,196,0.14)" stroke-width="1.5"/>
            </svg>
            <div class="note-bento-top">
              <h4 class="note-bento-title pinned-title">${escapeHTML(note.title || 'Untitled Note')}</h4>
              <button type="button" class="note-pinned-pin-btn" title="Unpin note" aria-label="Toggle pin">
                <i class="fa-solid fa-thumbtack"></i>
              </button>
            </div>
            <p class="note-bento-preview pinned-preview">${escapeHTML(previewText)}</p>
            <div class="note-bento-meta">
              <span><i class="${catIcon}"></i> ${escapeHTML(catName)}</span>
              <span style="opacity:0.45;">·</span>
              <span><i class="fa-regular fa-calendar"></i> ${escapeHTML(dateStr)}</span>
            </div>
          </div>
        `;
      }).join('');
      attachCardClicks(pinnedContainer);
    } else {
      pinnedSection.classList.add('hidden');
      pinnedContainer.innerHTML = '';
    }
  }

  const tones = ['cream', 'mint', 'blush', 'sand'];
  if (allSection) {
    allSection.classList.toggle('hidden', regularList.length === 0);
  }

  container.innerHTML = regularList.map((note, idx) => {
    const catName = note.category || 'Personal';
    const catIcon = getTaskCategoryIcon(catName);
    const dateStr = note.date_display || formatNoteCardDate(note.updated_at || note.created_at, false);
    const previewText = (note.content || '').trim().replace(/[#*`_[\]]/g, '') || 'No additional text';
    const tone = tones[idx % tones.length];

    return `
      <div class="note-bento-card grid-card tone-${tone}" data-note-id="${escapeHTML(note.id)}">
        <div class="note-bento-top">
          <h4 class="note-bento-title">${escapeHTML(note.title || 'Untitled Note')}</h4>
          <button type="button" class="note-card-dots-btn" data-action-note="${escapeHTML(note.id)}" title="More Options" aria-label="Note Options">
            <i class="fa-solid fa-ellipsis"></i>
          </button>
        </div>
        <p class="note-bento-preview">${escapeHTML(previewText)}</p>
        <div class="note-bento-meta">
          <span><i class="${catIcon}"></i> ${escapeHTML(catName)}</span>
          <span style="opacity:0.45;">·</span>
          <span><i class="fa-regular fa-calendar"></i> ${escapeHTML(dateStr)}</span>
        </div>
      </div>
    `;
  }).join('');

  attachCardClicks(container);
}

export function getNoteCategoryOutlineIcon(catName) {
  const c = (catName || 'Personal').toLowerCase();
  if (c === 'work') return 'fa-solid fa-briefcase';
  if (c === 'study') return 'fa-solid fa-graduation-cap';
  if (c === 'ideas') return 'fa-regular fa-lightbulb';
  if (c === 'health') return 'fa-regular fa-heart';
  return 'fa-regular fa-user';
}

export function updateNoteSaveStatus(status) {
  const el = document.getElementById('note-save-status');
  if (!el) return;
  if (status === 'unsaved') {
    el.innerHTML = '<i class="fa-regular fa-clock"></i> <span>Edited</span>';
    el.classList.add('is-unsaved');
  } else {
    el.innerHTML = '<i class="fa-regular fa-circle-check"></i> <span>Saved</span>';
    el.classList.remove('is-unsaved');
  }
}

export function syncNotePinUI(isPinned) {
  const pinCheck = document.getElementById('note-pin-checkbox');
  const headerPinBtn = document.getElementById('btn-note-header-pin');
  if (pinCheck && pinCheck.checked !== Boolean(isPinned)) {
    pinCheck.checked = Boolean(isPinned);
  }
  if (headerPinBtn) {
    headerPinBtn.classList.toggle('is-pinned', Boolean(isPinned));
    headerPinBtn.setAttribute('aria-pressed', Boolean(isPinned) ? 'true' : 'false');
  }
}

export function inlineMdToHTML(text) {
  let html = escapeHTML(text || '');
  // Images: ![alt](url)
  html = html.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, '<img src="$2" alt="$1" class="note-inline-img">');
  // Links: [label](url)
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  // Bold: **text**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic: *text*
  html = html.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  // Underline tags saved as <u>...</u>
  html = html.replace(/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/g, '<u>$1</u>');
  return html;
}

export function makeCheckRowEl(textHtml, isChecked) {
  const row = document.createElement('div');
  row.className = `note-check-row${isChecked ? ' is-checked' : ''}`;
  row.dataset.checked = isChecked ? 'true' : 'false';
  row.innerHTML = `
    <button type="button" class="note-check-box" contenteditable="false" aria-label="Toggle task">
      ${isChecked ? '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3.5 8.5 6.5 11.5 12.5 5"/></svg>' : ''}
    </button>
    <span class="note-check-text">${textHtml || '<br>'}</span>
  `;
  return row;
}

export function makeBulletRowEl(textHtml) {
  const row = document.createElement('div');
  row.className = 'note-bullet-row';
  row.innerHTML = `
    <span class="note-bullet-dot" contenteditable="false">•</span>
    <span class="note-bullet-text">${textHtml || '<br>'}</span>
  `;
  return row;
}

export function markdownToRichHTML(md) {
  const richEl = document.getElementById('note-rich-editor');
  if (!richEl) return;
  const raw = (md || '').replace(/\r\n/g, '\n');
  if (!raw.trim()) {
    richEl.innerHTML = '<p class="note-para"><br></p>';
    return;
  }

  richEl.innerHTML = '';
  const lines = raw.split('\n');
  lines.forEach((line) => {
    const trimmed = line.trim();
    if (/^#{1,3}\s+/.test(trimmed)) {
      const h2 = document.createElement('h2');
      h2.className = 'note-heading';
      h2.innerHTML = inlineMdToHTML(trimmed.replace(/^#{1,3}\s+/, '')) || '<br>';
      richEl.appendChild(h2);
    } else if (/^[-*]?\s*\[(x|X| )\]\s*(.*)$/.test(trimmed)) {
      const m = trimmed.match(/^[-*]?\s*\[(x|X| )\]\s*(.*)$/);
      const checked = m[1].toLowerCase() === 'x';
      richEl.appendChild(makeCheckRowEl(inlineMdToHTML(m[2]), checked));
    } else if (/^[-*•]\s+(.*)$/.test(trimmed)) {
      const m = trimmed.match(/^[-*•]\s+(.*)$/);
      richEl.appendChild(makeBulletRowEl(inlineMdToHTML(m[1])));
    } else if (trimmed === '') {
      const p = document.createElement('p');
      p.className = 'note-para';
      p.innerHTML = '<br>';
      richEl.appendChild(p);
    } else {
      const p = document.createElement('p');
      p.className = 'note-para';
      p.innerHTML = inlineMdToHTML(line);
      richEl.appendChild(p);
    }
  });
}

export function serializeInlineNodes(node) {
  if (!node) return '';
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent.replace(/\u200B/g, '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const tag = node.tagName.toLowerCase();
  if (tag === 'br') return '';
  if (tag === 'img') {
    return `![${node.getAttribute('alt') || 'image'}](${node.getAttribute('src') || 'https://'})`;
  }
  let inner = '';
  node.childNodes.forEach((child) => { inner += serializeInlineNodes(child); });
  if (tag === 'strong' || tag === 'b') return inner ? `**${inner}**` : '';
  if (tag === 'em' || tag === 'i') return inner ? `*${inner}*` : '';
  if (tag === 'u') return inner ? `<u>${inner}</u>` : '';
  if (tag === 'a') return `[${inner || 'link'}](${node.getAttribute('href') || 'https://'})`;
  return inner;
}

export function richHTMLToMarkdown(rootEl) {
  if (!rootEl) return '';
  const lines = [];
  rootEl.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const txt = child.textContent.trim();
      if (txt) lines.push(txt);
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;
    const tag = child.tagName.toLowerCase();
    if (child.classList.contains('note-check-row')) {
      const checked = child.dataset.checked === 'true' || child.classList.contains('is-checked');
      const textSpan = child.querySelector('.note-check-text') || child;
      lines.push(`- [${checked ? 'x' : ' '}] ${serializeInlineNodes(textSpan).trim()}`);
    } else if (child.classList.contains('note-bullet-row')) {
      const textSpan = child.querySelector('.note-bullet-text') || child;
      lines.push(`- ${serializeInlineNodes(textSpan).trim()}`);
    } else if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      lines.push(`## ${serializeInlineNodes(child).trim()}`);
    } else if (tag === 'ul' || tag === 'ol') {
      child.querySelectorAll('li').forEach((li) => {
        lines.push(`- ${serializeInlineNodes(li).trim()}`);
      });
    } else {
      lines.push(serializeInlineNodes(child));
    }
  });
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}

export function syncRichEditorToTextarea(markUnsaved = true) {
  const richEl = document.getElementById('note-rich-editor');
  const textarea = document.getElementById('note-content-input');
  if (richEl && textarea) {
    textarea.value = richHTMLToMarkdown(richEl);
  }
  if (markUnsaved) updateNoteSaveStatus('unsaved');
}

export function showNotesListView() {
  document.body.classList.remove('editing-note-mode');
  const listSub = document.getElementById('notes-subview-list');
  const editorSub = document.getElementById('notes-subview-editor');
  const tagPopover = document.getElementById('note-tag-popover');
  const moreMenu = document.getElementById('note-editor-more-menu');
  if (listSub) listSub.classList.remove('hidden');
  if (editorSub) editorSub.classList.add('hidden');
  if (tagPopover) tagPopover.classList.add('hidden');
  if (moreMenu) moreMenu.classList.add('hidden');
  stopVoiceDictation();
  state.editingNoteId = null;
}

export function openNoteEditor(noteId = null) {
  playSound('click');
  document.body.classList.add('editing-note-mode');
  const listSub = document.getElementById('notes-subview-list');
  const editorSub = document.getElementById('notes-subview-editor');
  const tagPopover = document.getElementById('note-tag-popover');
  const moreMenu = document.getElementById('note-editor-more-menu');
  if (listSub) listSub.classList.add('hidden');
  if (editorSub) editorSub.classList.remove('hidden');
  if (tagPopover) tagPopover.classList.add('hidden');
  if (moreMenu) moreMenu.classList.add('hidden');

  state.editingNoteId = noteId;
  const headingEl = document.getElementById('note-editor-heading');
  const titleInput = document.getElementById('note-title-input');
  const contentInput = document.getElementById('note-content-input');
  const metaDateEl = document.getElementById('note-meta-date-display');
  const deleteBtn = document.getElementById('btn-note-delete');
  const dupBtn = document.getElementById('btn-note-editor-duplicate');

  if (noteId) {
    const note = state.notes.find((n) => n.id === noteId);
    if (note) {
      if (headingEl) headingEl.textContent = 'Edit note';
      if (titleInput) titleInput.value = note.title || '';
      if (contentInput) contentInput.value = note.content || '';
      markdownToRichHTML(note.content || '');
      syncNotePinUI(Boolean(note.is_pinned));
      state.editorTags = Array.isArray(note.tags) ? [...note.tags] : [];
      setEditorCategory(note.category || 'Personal');
      if (metaDateEl) metaDateEl.textContent = formatNoteCardDate(note.updated_at || note.created_at, false);
      updateNoteSaveStatus('saved');
      if (deleteBtn) deleteBtn.classList.remove('hidden');
      if (dupBtn) dupBtn.classList.remove('hidden');
    }
  } else {
    if (headingEl) headingEl.textContent = 'New note';
    if (titleInput) titleInput.value = '';
    if (contentInput) contentInput.value = '';
    markdownToRichHTML('');
    syncNotePinUI(false);
    state.editorTags = [];
    setEditorCategory('Personal');
    if (metaDateEl) metaDateEl.textContent = formatNoteCardDate(new Date().toISOString(), false);
    updateNoteSaveStatus('saved');
    if (deleteBtn) deleteBtn.classList.add('hidden');
    if (dupBtn) dupBtn.classList.add('hidden');
  }

  renderEditorTags();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (titleInput && !noteId) {
    setTimeout(() => titleInput.focus(), 150);
  }
}

export function setEditorCategory(catName) {
  state.selectedCategory = catName;
  const color = CATEGORY_COLORS[catName] || '#EC4899';
  state.selectedCategoryColor = color;

  const nameEl = document.getElementById('category-selected-name');
  const dotEl = document.getElementById('category-color-dot');
  const pillIconEl = document.getElementById('category-pill-icon');
  const metaCatEl = document.getElementById('note-meta-cat-display');
  const iconCls = getNoteCategoryOutlineIcon(catName);

  if (nameEl) nameEl.textContent = catName;
  if (dotEl) dotEl.style.background = color;
  if (pillIconEl) pillIconEl.className = iconCls;
  if (metaCatEl) metaCatEl.innerHTML = `<i class="${iconCls}"></i> ${escapeHTML(catName)}`;

  const dropdown = document.getElementById('category-dropdown-menu');
  if (dropdown) dropdown.classList.add('hidden');
}

export function renderEditorTags() {
  const wrap = document.getElementById('editor-tags-chips');
  if (!wrap) return;
  wrap.innerHTML = state.editorTags.map((tag, idx) => {
    const cleanTag = tag.startsWith('#') ? tag : `#${tag}`;
    return `
      <span class="editor-tag-chip">
        ${escapeHTML(cleanTag)}
        <i class="fa-solid fa-xmark editor-tag-remove" data-remove-tag="${idx}" aria-label="Remove tag"></i>
      </span>
    `;
  }).join('');

  wrap.querySelectorAll('.editor-tag-remove').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.removeTag, 10);
      state.editorTags.splice(idx, 1);
      renderEditorTags();
      updateNoteSaveStatus('unsaved');
    });
  });
}

export function addEditorTag(rawTag) {
  if (!rawTag) return;
  let clean = rawTag.trim().replace(/^#+/, '');
  if (!clean) return;
  clean = `#${clean}`;
  if (!state.editorTags.includes(clean)) {
    state.editorTags.push(clean);
    renderEditorTags();
    updateNoteSaveStatus('unsaved');
  }
  const input = document.getElementById('note-tag-add-input');
  if (input) input.value = '';
}

export async function saveCurrentNote() {
  syncRichEditorToTextarea(false);
  const titleInput = document.getElementById('note-title-input');
  const contentInput = document.getElementById('note-content-input');
  const pinCheck = document.getElementById('note-pin-checkbox');

  let title = titleInput ? titleInput.value.trim() : '';
  const content = contentInput ? contentInput.value : '';
  const is_pinned = pinCheck ? pinCheck.checked : false;
  const category = state.selectedCategory || 'Personal';
  const tags = state.editorTags || [];

  if (!title && !content) {
    showToast('Please enter a note title or content', 'info');
    if (titleInput) titleInput.focus();
    return;
  }

  if (!title) {
    title = content.split('\n')[0].slice(0, 40) || 'Untitled Note';
  }

  const now = new Date().toISOString();
  const isEditing = Boolean(state.editingNoteId);
  let noteObj;

  if (isEditing) {
    const idx = state.notes.findIndex((n) => n.id === state.editingNoteId);
    if (idx !== -1) {
      state.notes[idx] = {
        ...state.notes[idx],
        title,
        content,
        category,
        tags,
        is_pinned,
        updated_at: now,
        date_display: 'Just now'
      };
      noteObj = state.notes[idx];
    }
  } else {
    noteObj = {
      id: `note_${Date.now()}`,
      title,
      content,
      category,
      tags,
      is_pinned,
      created_at: now,
      updated_at: now,
      date_display: 'Just now'
    };
    state.notes.unshift(noteObj);
  }

  saveStorage(STORAGE_KEY_NOTES, state.notes);
  playSound('success');
  showToast(isEditing ? 'Note updated! 📝' : 'Note saved successfully! ✨', 'success');

  showNotesListView();
  renderNotes();

  // Sync to backend in background
  syncNoteToCloud(noteObj, isEditing);
}

export async function deleteCurrentNote(noteId = null) {
  const id = noteId || state.editingNoteId;
  if (!id) return;

  state.notes = state.notes.filter((n) => n.id !== id);
  saveStorage(STORAGE_KEY_NOTES, state.notes);
  playSound('click');
  showToast('Note deleted', 'info');

  showNotesListView();
  renderNotes();

  // Sync delete to backend
  const base = getBackendBaseUrl();
  try {
    await fetch(`${base}/api/notes/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  } catch (e) {
    /* offline */
  }
}

export async function togglePinNote(noteId) {
  const note = state.notes.find((n) => n.id === noteId);
  if (!note) return;
  note.is_pinned = !note.is_pinned;
  note.updated_at = new Date().toISOString();
  saveStorage(STORAGE_KEY_NOTES, state.notes);
  playSound('check');
  showToast(note.is_pinned ? 'Note pinned to top 📌' : 'Note unpinned', 'info');
  renderNotes();

  // Sync to cloud
  const base = getBackendBaseUrl();
  try {
    await fetch(`${base}/api/notes/${noteId}/pin`, {
      method: 'PATCH',
      headers: getAuthHeaders()
    });
  } catch {}
}

export function duplicateNote(noteId) {
  const note = state.notes.find((n) => n.id === noteId);
  if (!note) return;
  const duplicated = {
    ...note,
    id: `note_${Date.now()}`,
    title: `${note.title} (Copy)`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    date_display: 'Just now'
  };
  state.notes.unshift(duplicated);
  saveStorage(STORAGE_KEY_NOTES, state.notes);
  playSound('success');
  showToast('Note duplicated', 'success');
  renderNotes();
  syncNoteToCloud(duplicated, false);
}

export function openNoteContextMenu(noteId, triggerBtn) {
  const note = state.notes.find((n) => n.id === noteId);
  if (!note) return;

  const menu = document.createElement('div');
  menu.className = 'task-context-menu dynamic-ctx-menu notes-context-menu';

  menu.innerHTML = `
    <button type="button" class="task-ctx-item" data-action="edit"><i class="fa-solid fa-pen"></i> Edit</button>
    <button type="button" class="task-ctx-item" data-action="pin"><i class="fa-solid fa-thumbtack"></i> ${note.is_pinned ? 'Unpin' : 'Pin to Top'}</button>
    <button type="button" class="task-ctx-item" data-action="duplicate"><i class="fa-regular fa-copy"></i> Duplicate</button>
    <button type="button" class="task-ctx-item danger" data-action="delete"><i class="fa-solid fa-trash-can"></i> Delete</button>
  `;

  menu.querySelectorAll('.task-ctx-item').forEach((item) => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      closeTaskContextMenus();
      const action = item.dataset.action;
      if (action === 'edit') openNoteEditor(noteId);
      else if (action === 'pin') togglePinNote(noteId);
      else if (action === 'duplicate') duplicateNote(noteId);
      else if (action === 'delete') deleteCurrentNote(noteId);
    });
  });

  mountFloatingContextMenu(menu, triggerBtn, `note_${noteId}`);
}


export function getActiveEditorBlock(richEl) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return null;
  let node = sel.anchorNode;
  while (node && node !== richEl) {
    if (node.parentNode === richEl && node.nodeType === Node.ELEMENT_NODE) {
      return node;
    }
    node = node.parentNode;
  }
  return null;
}

export function placeCaretAtEnd(el) {
  if (!el) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

export function applyFormatting(format) {
  const richEl = document.getElementById('note-rich-editor');
  if (!richEl) return;
  richEl.focus();

  let block = getActiveEditorBlock(richEl);

  switch (format) {
    case 'heading': {
      if (!block) {
        const h2 = document.createElement('h2');
        h2.className = 'note-heading';
        h2.innerHTML = 'Section heading';
        richEl.appendChild(h2);
        placeCaretAtEnd(h2);
      } else if (block.tagName === 'H2') {
        const p = document.createElement('p');
        p.className = 'note-para';
        p.innerHTML = block.innerHTML || '<br>';
        block.replaceWith(p);
        placeCaretAtEnd(p);
      } else {
        const h2 = document.createElement('h2');
        h2.className = 'note-heading';
        const textHolder = block.querySelector('.note-check-text, .note-bullet-text') || block;
        h2.innerHTML = textHolder.innerHTML || '<br>';
        block.replaceWith(h2);
        placeCaretAtEnd(h2);
      }
      break;
    }
    case 'bold':
    case 'italic':
    case 'underline': {
      document.execCommand(format, false, null);
      break;
    }
    case 'bullet': {
      if (block && block.classList.contains('note-bullet-row')) {
        const p = document.createElement('p');
        p.className = 'note-para';
        p.innerHTML = (block.querySelector('.note-bullet-text') || block).innerHTML || '<br>';
        block.replaceWith(p);
        placeCaretAtEnd(p);
      } else if (block) {
        const textHolder = block.querySelector('.note-check-text') || block;
        const bRow = makeBulletRowEl(textHolder.innerHTML === '<br>' ? '' : textHolder.innerHTML);
        block.replaceWith(bRow);
        placeCaretAtEnd(bRow.querySelector('.note-bullet-text'));
      } else {
        const bRow = makeBulletRowEl('');
        richEl.appendChild(bRow);
        placeCaretAtEnd(bRow.querySelector('.note-bullet-text'));
      }
      break;
    }
    case 'checklist': {
      if (block && block.classList.contains('note-check-row')) {
        const p = document.createElement('p');
        p.className = 'note-para';
        p.innerHTML = (block.querySelector('.note-check-text') || block).innerHTML || '<br>';
        block.replaceWith(p);
        placeCaretAtEnd(p);
      } else if (block) {
        const textHolder = block.querySelector('.note-bullet-text') || block;
        const isEmpty = textHolder.textContent.trim() === '';
        const cRow = makeCheckRowEl(isEmpty ? '' : textHolder.innerHTML, false);
        block.replaceWith(cRow);
        placeCaretAtEnd(cRow.querySelector('.note-check-text'));
      } else {
        const cRow = makeCheckRowEl('', false);
        richEl.appendChild(cRow);
        placeCaretAtEnd(cRow.querySelector('.note-check-text'));
      }
      break;
    }
    case 'link': {
      const sel = window.getSelection();
      const selectedText = sel ? sel.toString().trim() : '';
      const url = window.prompt('Enter URL:', 'https://');
      if (!url) return;
      const label = selectedText || url.replace(/^https?:\/\//, '').slice(0, 32) || 'link';
      const anchorHTML = `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>&nbsp;`;
      document.execCommand('insertHTML', false, anchorHTML);
      break;
    }
    case 'image': {
      const imgUrl = window.prompt('Enter image URL:', 'https://');
      if (!imgUrl) return;
      document.execCommand('insertHTML', false, `<img src="${escapeHTML(imgUrl)}" alt="Note image" class="note-inline-img">`);
      break;
    }
    default:
      return;
  }

  syncRichEditorToTextarea(true);
}

export let speechRecognitionObj = null;

export function toggleVoiceDictation() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    showToast('Voice dictation is not supported by your browser', 'info');
    return;
  }

  const voiceBtn = document.getElementById('btn-note-voice');
  const banner = document.getElementById('voice-dictate-banner');
  const richEl = document.getElementById('note-rich-editor');

  if (state.isDictating) {
    stopVoiceDictation();
    return;
  }

  try {
    speechRecognitionObj = new SpeechRecognition();
    speechRecognitionObj.continuous = true;
    speechRecognitionObj.interimResults = true;
    speechRecognitionObj.lang = 'en-US';

    speechRecognitionObj.onstart = () => {
      state.isDictating = true;
      if (voiceBtn) voiceBtn.classList.add('recording');
      if (banner) banner.classList.remove('hidden');
      showToast('Listening... Speak now 🎙️', 'info');
    };

    speechRecognitionObj.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript;
        }
      }
      if (transcript && richEl) {
        const p = document.createElement('p');
        p.className = 'note-para';
        p.textContent = transcript.trim();
        richEl.appendChild(p);
        syncRichEditorToTextarea(true);
      }
    };

    speechRecognitionObj.onerror = () => {
      stopVoiceDictation();
    };

    speechRecognitionObj.onend = () => {
      stopVoiceDictation();
    };

    speechRecognitionObj.start();
  } catch (e) {
    stopVoiceDictation();
    showToast('Microphone access unavailable', 'info');
  }
}

export function stopVoiceDictation() {
  state.isDictating = false;
  const voiceBtn = document.getElementById('btn-note-voice');
  const banner = document.getElementById('voice-dictate-banner');
  if (voiceBtn) voiceBtn.classList.remove('recording');
  if (banner) banner.classList.add('hidden');
  if (speechRecognitionObj) {
    try { speechRecognitionObj.stop(); } catch {}
    speechRecognitionObj = null;
  }
}

export function setupNotesEventListeners() {
  const btnNew = document.getElementById('btn-notes-new');
  if (btnNew) btnNew.addEventListener('click', () => openNoteEditor(null));

  const btnEmptyCreate = document.getElementById('btn-empty-create-note');
  if (btnEmptyCreate) btnEmptyCreate.addEventListener('click', () => openNoteEditor(null));

  const btnEditorBack = document.getElementById('btn-note-editor-back');
  if (btnEditorBack) btnEditorBack.addEventListener('click', showNotesListView);

  const btnSave = document.getElementById('btn-note-save');
  if (btnSave) btnSave.addEventListener('click', saveCurrentNote);

  const btnDelete = document.getElementById('btn-note-delete');
  if (btnDelete) btnDelete.addEventListener('click', () => deleteCurrentNote(null));

  const catBar = document.getElementById('notes-categories-bar');
  if (catBar) {
    catBar.querySelectorAll('.notes-cat-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        catBar.querySelectorAll('.notes-cat-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        state.currentNoteCategory = pill.dataset.category || 'all';
        renderNotes();
      });
    });
  }

  const searchInput = document.getElementById('notes-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.notesSearchQuery = e.target.value;
      renderNotes();
    });
  }

  const sortToggle = document.getElementById('btn-notes-sort-toggle');
  const sortBar = document.getElementById('notes-sort-bar');
  const sortLabelEl = document.getElementById('notes-sort-label');
  if (sortToggle && sortBar) {
    sortToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      sortBar.classList.toggle('hidden');
    });
    sortBar.querySelectorAll('.notes-sort-chip').forEach((chip) => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        sortBar.querySelectorAll('.notes-sort-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        state.notesSortBy = chip.dataset.sort || 'updated';
        if (sortLabelEl) sortLabelEl.textContent = chip.textContent.replace(/\s*\(.*\)/, '');
        sortBar.classList.add('hidden');
        renderNotes();
      });
    });
    document.addEventListener('click', (e) => {
      if (!sortBar.contains(e.target) && e.target !== sortToggle && !sortToggle.contains(e.target)) {
        sortBar.classList.add('hidden');
      }
    });
  }

  const btnNotesMore = document.getElementById('btn-notes-more');
  const notesMoreMenu = document.getElementById('notes-more-menu');
  if (btnNotesMore && notesMoreMenu) {
    btnNotesMore.addEventListener('click', (e) => {
      e.stopPropagation();
      notesMoreMenu.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!notesMoreMenu.contains(e.target) && e.target !== btnNotesMore) {
        notesMoreMenu.classList.add('hidden');
      }
    });
  }
  const btnNotesMenuNew = document.getElementById('btn-notes-menu-new');
  if (btnNotesMenuNew) {
    btnNotesMenuNew.addEventListener('click', () => {
      if (notesMoreMenu) notesMoreMenu.classList.add('hidden');
      openNoteEditor(null);
    });
  }
  const btnNotesMenuRefresh = document.getElementById('btn-notes-menu-refresh');
  if (btnNotesMenuRefresh) {
    btnNotesMenuRefresh.addEventListener('click', () => {
      if (notesMoreMenu) notesMoreMenu.classList.add('hidden');
      fetchNotesFromCloud();
      showToast('Notes synced!', 'info');
    });
  }

  const toolbar = document.getElementById('notes-editor-toolbar');
  if (toolbar) {
    toolbar.querySelectorAll('.toolbar-btn[data-format]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyFormatting(btn.dataset.format);
      });
    });
  }

  // Rich editor interactive checklist & live markdown sync
  const richEditor = document.getElementById('note-rich-editor');
  if (richEditor) {
    richEditor.addEventListener('click', (e) => {
      const box = e.target.closest('.note-check-box');
      if (!box) return;
      e.preventDefault();
      e.stopPropagation();
      const row = box.closest('.note-check-row');
      if (!row) return;
      const nextChecked = row.dataset.checked !== 'true';
      row.dataset.checked = nextChecked ? 'true' : 'false';
      row.classList.toggle('is-checked', nextChecked);
      box.innerHTML = nextChecked
        ? '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3.5 8.5 6.5 11.5 12.5 5"/></svg>'
        : '';
      playSound('check');
      syncRichEditorToTextarea(true);
    });

    richEditor.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const block = getActiveEditorBlock(richEditor);
      if (!block) return;

      if (block.classList.contains('note-check-row')) {
        e.preventDefault();
        const textEl = block.querySelector('.note-check-text');
        const txt = textEl ? textEl.textContent.replace(/\u200B/g, '').trim() : '';
        if (!txt) {
          const p = document.createElement('p');
          p.className = 'note-para';
          p.innerHTML = '<br>';
          block.replaceWith(p);
          placeCaretAtEnd(p);
        } else {
          const newRow = makeCheckRowEl('', false);
          block.after(newRow);
          placeCaretAtEnd(newRow.querySelector('.note-check-text'));
        }
        syncRichEditorToTextarea(true);
      } else if (block.classList.contains('note-bullet-row')) {
        e.preventDefault();
        const textEl = block.querySelector('.note-bullet-text');
        const txt = textEl ? textEl.textContent.replace(/\u200B/g, '').trim() : '';
        if (!txt) {
          const p = document.createElement('p');
          p.className = 'note-para';
          p.innerHTML = '<br>';
          block.replaceWith(p);
          placeCaretAtEnd(p);
        } else {
          const newRow = makeBulletRowEl('');
          block.after(newRow);
          placeCaretAtEnd(newRow.querySelector('.note-bullet-text'));
        }
        syncRichEditorToTextarea(true);
      }
    });

    richEditor.addEventListener('input', () => {
      const block = getActiveEditorBlock(richEditor);
      if (block && block.tagName === 'P') {
        const text = block.textContent;
        if (/^-\s*\[\s?\]\s/.test(text) || /^\[\s?\]\s/.test(text)) {
          const clean = text.replace(/^(?:-\s*)?\[\s?\]\s/, '');
          const cRow = makeCheckRowEl(escapeHTML(clean), false);
          block.replaceWith(cRow);
          placeCaretAtEnd(cRow.querySelector('.note-check-text'));
        } else if (/^##\s/.test(text)) {
          const clean = text.replace(/^##\s/, '');
          const h2 = document.createElement('h2');
          h2.className = 'note-heading';
          h2.textContent = clean;
          block.replaceWith(h2);
          placeCaretAtEnd(h2);
        } else if (/^-\s/.test(text)) {
          const clean = text.replace(/^-\s/, '');
          const bRow = makeBulletRowEl(escapeHTML(clean));
          block.replaceWith(bRow);
          placeCaretAtEnd(bRow.querySelector('.note-bullet-text'));
        }
      }
      if (richEditor.innerHTML.trim() === '') {
        richEditor.innerHTML = '<p class="note-para"><br></p>';
      }
      syncRichEditorToTextarea(true);
    });
  }

  const titleInputEl = document.getElementById('note-title-input');
  if (titleInputEl) {
    titleInputEl.addEventListener('input', () => updateNoteSaveStatus('unsaved'));
  }

  // Header pin button & inline toggle switch sync
  const headerPinBtn = document.getElementById('btn-note-header-pin');
  const pinCheckbox = document.getElementById('note-pin-checkbox');
  if (headerPinBtn && pinCheckbox) {
    headerPinBtn.addEventListener('click', () => {
      syncNotePinUI(!pinCheckbox.checked);
      playSound('check');
      updateNoteSaveStatus('unsaved');
    });
    pinCheckbox.addEventListener('change', () => {
      syncNotePinUI(pinCheckbox.checked);
      playSound('check');
      updateNoteSaveStatus('unsaved');
    });
  }

  // Editor header more menu
  const btnEditorMore = document.getElementById('btn-note-editor-more');
  const editorMoreMenu = document.getElementById('note-editor-more-menu');
  if (btnEditorMore && editorMoreMenu) {
    btnEditorMore.addEventListener('click', (e) => {
      e.stopPropagation();
      editorMoreMenu.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!editorMoreMenu.contains(e.target) && e.target !== btnEditorMore && !btnEditorMore.contains(e.target)) {
        editorMoreMenu.classList.add('hidden');
      }
    });
  }
  const btnMenuChecklist = document.getElementById('btn-note-menu-checklist');
  if (btnMenuChecklist) {
    btnMenuChecklist.addEventListener('click', () => {
      if (editorMoreMenu) editorMoreMenu.classList.add('hidden');
      applyFormatting('checklist');
    });
  }
  const btnMenuDup = document.getElementById('btn-note-editor-duplicate');
  if (btnMenuDup) {
    btnMenuDup.addEventListener('click', () => {
      if (editorMoreMenu) editorMoreMenu.classList.add('hidden');
      if (state.editingNoteId) {
        duplicateNote(state.editingNoteId);
        showNotesListView();
      }
    });
  }

  // Inline Tag Popover
  const toggleTagBtn = document.getElementById('btn-toggle-tag-input');
  const tagPopover = document.getElementById('note-tag-popover');
  const tagInput = document.getElementById('note-tag-add-input');
  const addTagBtn = document.getElementById('btn-add-tag-chip');
  if (toggleTagBtn && tagPopover) {
    toggleTagBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      tagPopover.classList.toggle('hidden');
      if (!tagPopover.classList.contains('hidden') && tagInput) {
        setTimeout(() => tagInput.focus(), 50);
      }
    });
    document.addEventListener('click', (e) => {
      if (!tagPopover.contains(e.target) && e.target !== toggleTagBtn && !toggleTagBtn.contains(e.target)) {
        tagPopover.classList.add('hidden');
      }
    });
  }
  if (tagInput) {
    tagInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        addEditorTag(tagInput.value);
        if (tagPopover) tagPopover.classList.add('hidden');
      } else if (e.key === 'Escape' && tagPopover) {
        tagPopover.classList.add('hidden');
      }
    });
  }
  if (addTagBtn && tagInput) {
    addTagBtn.addEventListener('click', () => {
      addEditorTag(tagInput.value);
      if (tagPopover) tagPopover.classList.add('hidden');
    });
  }

  const voiceBtn = document.getElementById('btn-note-voice');
  if (voiceBtn) voiceBtn.addEventListener('click', toggleVoiceDictation);

  const stopVoiceBtn = document.getElementById('btn-stop-voice');
  if (stopVoiceBtn) stopVoiceBtn.addEventListener('click', stopVoiceDictation);

  const catTrigger = document.getElementById('btn-category-picker-trigger');
  const catDropdown = document.getElementById('category-dropdown-menu');
  if (catTrigger && catDropdown) {
    catTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      catDropdown.classList.toggle('hidden');
    });
    catDropdown.querySelectorAll('.cat-drop-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        setEditorCategory(item.dataset.cat);
      });
    });
    document.addEventListener('click', () => {
      catDropdown.classList.add('hidden');
    });
  }

  const qaNote = document.getElementById('btn-qa-note');
  if (qaNote) {
    qaNote.addEventListener('click', () => {
      switchView('notes');
      openNoteEditor(null);
    });
  }
}

