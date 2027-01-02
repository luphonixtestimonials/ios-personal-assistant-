/**
 * Synvy — Tasks Engine, Context Menus, Create/Edit Modal & Task Detail View
 */
import { state, STORAGE_KEY_TASKS, STORAGE_KEY_REMINDERS, STORAGE_KEY_DELETED_TASKS, saveStorage, escapeHTML } from '../core/state.js';
import { playSound, showToast, openModal, closeAllModals, openConfirmDialog } from '../core/feedback.js';
import { syncTaskToggleToCloud, syncTaskUpdateToCloud, syncTaskToCloud, deleteTaskFromCloud, syncAllWithCloud } from '../core/sync.js';
import { switchView } from '../core/navigation.js';
import { renderFriendsList, populateAssignDropdown, openDelegationDetail, openSelectFriendSheet, fetchFriendsFromCloud, getFriendInitials } from './friends.js';
import { openNoteEditor } from './notes.js';
import { openReminderModal, renderReminders, addReminder } from './reminders.js';

export function getTaskAssignmentRole(task) {
  const hasAssignee = Boolean(task.assigned_to_user_id || task.assigned_to_username);
  if (!hasAssignee) return 'personal';

  const myUsername = (state.user && state.user.username) ? state.user.username.toLowerCase() : 'guest';
  const myUserId = state.user ? state.user.id : 'user_siri_default';

  const isAssignedToMe =
    (task.assigned_to_user_id && task.assigned_to_user_id === myUserId) ||
    (task.assigned_to_username && task.assigned_to_username.toLowerCase() === myUsername);

  const assignedByOther =
    (task.assigned_by_user_id && task.assigned_by_user_id !== myUserId) ||
    (task.assigned_by_username && task.assigned_by_username.toLowerCase() !== myUsername) ||
    (task.user_id && task.user_id !== myUserId);

  if (isAssignedToMe && assignedByOther) return 'to_me';
  if (!isAssignedToMe) return 'by_me';
  return 'personal';
}

// --- Tasks Engine ---
export function renderTasks() {
  const previewContainer = document.getElementById('dash-tasks-preview');
  const fullContainer = document.getElementById('tasks-full-list');
  const assignedByMeContainer = document.getElementById('tasks-assigned-by-me-list');

  // Home & Weekly stats only count YOUR tasks (personal + assigned to you, excluding tasks assigned to others)
  const myTasks = state.tasks.filter((t) => getTaskAssignmentRole(t) !== 'by_me');
  const pendingCount = myTasks.filter((t) => !t.is_completed).length;
  const doneCount = myTasks.filter((t) => t.is_completed).length;
  const totalCount = myTasks.length;
  const completionPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const statPending = document.getElementById('stat-tasks-pending');
  const statDone = document.getElementById('stat-tasks-done');
  const ratioEl = document.getElementById('home-priorities-ratio');
  const weeklyRatioEl = document.getElementById('tasks-weekly-ratio');
  const weeklyPctEl = document.getElementById('tasks-weekly-pct');
  const weeklyBarEl = document.getElementById('tasks-weekly-bar-fill');
  const weeklyDotsEl = document.getElementById('tasks-weekly-dots');

  if (statPending) statPending.textContent = pendingCount;
  if (statDone) statDone.textContent = doneCount;
  if (ratioEl) ratioEl.textContent = `${doneCount} of ${totalCount}`;
  if (weeklyRatioEl) weeklyRatioEl.textContent = `${doneCount} of ${totalCount}`;
  if (weeklyPctEl) weeklyPctEl.textContent = `${completionPct}%`;
  if (weeklyBarEl) weeklyBarEl.style.width = `${completionPct}%`;

  if (weeklyDotsEl) {
    const dotCount = 18;
    const filledDots = Math.round((completionPct / 100) * dotCount);
    weeklyDotsEl.innerHTML = Array.from({ length: dotCount }, (_, i) =>
      `<span class="tasks-weekly-dot ${i < filledDots ? 'filled' : ''}"></span>`
    ).join('');
  }

  // Helper to apply search + sort + filter pills
  const sortMode = state.currentTaskSort || 'due_at';
  const prioRank = { high: 0, medium: 1, low: 2 };
  const sortTasks = (arr) => arr.sort((a, b) => {
    if (sortMode === 'priority') {
      const pa = prioRank[(a.priority || 'medium').toLowerCase()] ?? 1;
      const pb = prioRank[(b.priority || 'medium').toLowerCase()] ?? 1;
      return pa - pb;
    }
    if (sortMode === 'newest') {
      return new Date(b.created_at || b.updated_at || 0) - new Date(a.created_at || a.updated_at || 0);
    }
    if (sortMode === 'title') {
      return String(a.title || '').localeCompare(String(b.title || ''));
    }
    const da = a.due_at ? new Date(a.due_at).getTime() : Number.MAX_SAFE_INTEGER;
    const db = b.due_at ? new Date(b.due_at).getTime() : Number.MAX_SAFE_INTEGER;
    return da - db;
  });

  const applySearch = (arr) => {
    if (state.searchQuery.trim().length === 0) return arr;
    const q = state.searchQuery.toLowerCase();
    return arr.filter((t) =>
      t.title.toLowerCase().includes(q) ||
      (t.description && t.description.toLowerCase().includes(q))
    );
  };

  // LEFT PANEL: Your Tasks (personal + assigned to me)
  let filtered = state.tasks.filter((t) => getTaskAssignmentRole(t) !== 'by_me');
  if (state.currentFilter === 'completed') {
    filtered = filtered.filter((t) => t.is_completed);
  } else if (state.currentFilter === 'today') {
    filtered = filtered.filter((t) => !t.is_completed);
  } else if (state.currentFilter === 'assigned_to_me' || state.currentFilter === 'assigned') {
    filtered = filtered.filter((t) => getTaskAssignmentRole(t) === 'to_me');
  } else if (state.currentFilter !== 'all') {
    filtered = filtered.filter((t) => t.category.toLowerCase() === state.currentFilter.toLowerCase());
  }
  filtered = sortTasks(applySearch(filtered));

  // RIGHT PANEL: Assigned by Me (tasks you assigned to others)
  const assignedByMeList = sortTasks(
    applySearch(state.tasks.filter((t) => getTaskAssignmentRole(t) === 'by_me'))
  );

  // Update Left & Right Panel Headings & Counts (including mobile icon dock)
  const leftCountEl = document.getElementById('tasks-left-count');
  const leftIconCount = document.getElementById('tasks-left-icon-count');
  const rightIconCount = document.getElementById('tasks-right-icon-count');
  if (leftCountEl) leftCountEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'task' : 'tasks'}`;
  if (leftIconCount) leftIconCount.textContent = String(filtered.length);
  if (rightIconCount) rightIconCount.textContent = String(assignedByMeList.length);
  const wsTitle = document.getElementById('tasks-workspace-title');
  const wsCount = document.getElementById('tasks-workspace-count');
  if (wsTitle) wsTitle.textContent = 'Assigned by Me';
  if (wsCount) wsCount.textContent = `${assignedByMeList.length} ${assignedByMeList.length === 1 ? 'task' : 'tasks'}`;

  // Dashboard Preview (Top 3 own / assigned-to-me tasks, excluding tasks assigned to others)
  if (previewContainer) {
    const previewTasks = state.tasks.filter((t) => getTaskAssignmentRole(t) !== 'by_me').slice(0, 3);
    if (previewTasks.length === 0) {
      previewContainer.innerHTML = `
        <div class="empty-state" style="padding: 20px;">
          <p>All caught up! Add a new task above.</p>
        </div>
      `;
    } else {
      previewContainer.innerHTML = previewTasks.map((t) => renderTaskHTML(t)).join('');
    }
  }

  // Full Tasks View (Grouped Rounded Cards with separated Assigned to Me / Assigned by Me)
  if (fullContainer) {
    if (filtered.length === 0) {
      const isSearching = state.searchQuery.trim().length > 0;
      fullContainer.innerHTML = isSearching
        ? `
          <div class="warm-empty-state">
            <span class="warm-empty-badge"><i class="fa-solid fa-magnifying-glass"></i></span>
            <h4 class="warm-empty-title">No matching tasks</h4>
            <p class="warm-empty-desc">Try a different search or filter.</p>
            <button type="button" class="warm-empty-cta outline" id="btn-clear-task-search">Clear search</button>
          </div>`
        : `
          <div class="warm-empty-state">
            <span class="warm-empty-badge tone-lav"><i class="fa-regular fa-square-check"></i></span>
            <h4 class="warm-empty-title">No tasks yet</h4>
            <p class="warm-empty-desc">Create a task to get started.</p>
            <button type="button" class="warm-empty-cta tone-lav" id="btn-empty-new-task">+ New task</button>
          </div>`;
    } else {
      const renderGroup = (title, items) => {
        if (!items.length) return '';
        const countLabel = `${items.length} ${items.length === 1 ? 'task' : 'tasks'}`;
        return `
          <div class="tasks-group-section">
            <div class="tasks-group-head">
              <span class="tasks-group-title">${escapeHTML(title)}</span>
              <span class="tasks-group-count">${countLabel}</span>
            </div>
            <div class="tasks-group-card">
              ${items.map((t) => renderTaskHTML(t)).join('')}
            </div>
          </div>`;
      };

      if (state.currentFilter === 'completed') {
        fullContainer.innerHTML = renderGroup('Completed', filtered);
      } else {
        const todayItems = [];
        const upcomingItems = [];
        const completedTodayItems = [];

        filtered.forEach((t) => {
          const isToday = formatTaskDueLabel(t.due_at) === 'Today';
          if (!isToday) {
            upcomingItems.push(t);
          } else if (t.is_completed) {
            completedTodayItems.push(t);
          } else {
            todayItems.push(t);
          }
        });

        fullContainer.innerHTML =
          renderGroup('Today', todayItems) +
          renderGroup('Upcoming', upcomingItems) +
          renderGroup('Completed', completedTodayItems);
      }
    }
  }

  // RIGHT PANEL: Populate Assigned by Me list
  if (assignedByMeContainer) {
    if (assignedByMeList.length === 0) {
      assignedByMeContainer.innerHTML = `
        <div class="warm-empty-state">
          <span class="warm-empty-badge tone-lav"><i class="fa-solid fa-paper-plane"></i></span>
          <h4 class="warm-empty-title">No assigned tasks</h4>
          <p class="warm-empty-desc">Tasks you assign to friends will appear here.</p>
          <button type="button" class="warm-empty-cta tone-lav" id="btn-empty-new-task">+ Assign a task</button>
        </div>`;
    } else {
      assignedByMeContainer.innerHTML = `
        <div class="tasks-group-section">
          <div class="tasks-group-card">
            ${assignedByMeList.map((t) => renderTaskHTML(t)).join('')}
          </div>
        </div>`;
    }
  }
}

export function getTaskCategoryIcon(category) {
  const c = (category || '').toLowerCase();
  if (c === 'work') return 'fa-solid fa-briefcase';
  if (c === 'personal') return 'fa-regular fa-user';
  if (c === 'study') return 'fa-solid fa-graduation-cap';
  if (c === 'health') return 'fa-regular fa-heart';
  return 'fa-regular fa-folder';
}

export function formatTaskDueLabel(dueAt) {
  if (!dueAt) return 'Today';
  const d = new Date(dueAt);
  if (isNaN(d.getTime())) return 'Today';
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function renderTaskHTML(task) {
  const priorityClass = task.priority ? task.priority.toLowerCase() : 'medium';
  const rawCat = (task.category || 'general').toLowerCase();
  const categoryTitle = rawCat.charAt(0).toUpperCase() + rawCat.slice(1);
  const catIcon = getTaskCategoryIcon(rawCat);
  const dueLabel = formatTaskDueLabel(task.due_at);

  // Collaboration Assignment Badges
  let assignmentHtml = '';
  const myUsername = (state.user && state.user.username) ? state.user.username.toLowerCase() : 'guest';
  const myUserId = state.user ? state.user.id : 'user_siri_default';

  if (task.assigned_to_username || task.assigned_to_user_id) {
    const isAssignedToMe = (task.assigned_to_username && task.assigned_to_username.toLowerCase() === myUsername) || 
                           (task.assigned_to_user_id && task.assigned_to_user_id === myUserId);
    const assigner = task.assigned_by_username || 'Friend';
    const assignee = task.assigned_to_username || 'Friend';
    const peerName = isAssignedToMe ? assigner : assignee;
    const peerInitials = peerName.slice(0, 2).toUpperCase();
    assignmentHtml = `<span class="task-peer-chip" title="${isAssignedToMe ? 'From' : 'To'} @${escapeHTML(peerName)}">${escapeHTML(peerInitials)}</span>`;
  }

  const descriptionHtml = task.description && task.description.trim()
    ? `<div class="task-description">${escapeHTML(task.description.trim())}</div>`
    : '';

  return `
    <div class="task-item ${task.is_completed ? 'completed' : ''}" data-task-id="${task.id}">
      <button class="task-checkbox-btn" data-toggle-task="${task.id}" aria-label="Toggle task">
        <span class="task-checkbox-check"><i class="fa-solid fa-check" style="font-size: 11px;"></i></span>
      </button>
      <div class="task-content">
        <div class="task-title">${escapeHTML(task.title)}</div>
        ${descriptionHtml}
        <div class="task-meta">
          <span class="task-meta-chunk"><i class="fa-regular fa-calendar"></i> ${escapeHTML(dueLabel)}</span>
          <span class="task-meta-sep">·</span>
          <span class="task-meta-chunk"><i class="${catIcon}"></i> ${escapeHTML(categoryTitle)}</span>
        </div>
      </div>
      <div class="task-row-right">
        ${assignmentHtml}
        <span class="task-prio-dot ${priorityClass}" title="${priorityClass} priority"></span>
        <button class="task-delete-btn" data-task-menu="${task.id}" title="Task options" aria-label="Task options"><i class="fa-solid fa-ellipsis-vertical" style="font-size: 13px;"></i></button>
      </div>
    </div>
  `;
}

export function closeTaskContextMenus() {
  document.querySelectorAll('.dynamic-ctx-menu').forEach((m) => m.remove());
  document.querySelectorAll('.task-context-menu:not(.dynamic-ctx-menu)').forEach((m) => m.classList.add('hidden'));
}

export function mountFloatingContextMenu(menu, triggerBtn, ownerId) {
  const existing = document.querySelector(`.dynamic-ctx-menu[data-owner-id="${CSS.escape(String(ownerId))}"]`);
  closeTaskContextMenus();
  if (existing) return false;

  menu.classList.add('dynamic-ctx-menu');
  menu.dataset.ownerId = String(ownerId);
  menu.style.position = 'fixed';
  menu.style.zIndex = '9850';
  menu.style.visibility = 'hidden';
  document.body.appendChild(menu);

  const tr = triggerBtn.getBoundingClientRect();
  const mw = menu.offsetWidth || 168;
  const mh = menu.offsetHeight || 110;
  const left = Math.max(12, Math.min(window.innerWidth - mw - 12, tr.right - mw));
  const spaceBelow = window.innerHeight - tr.bottom - 94;
  const top = spaceBelow >= mh ? (tr.bottom + 6) : Math.max(12, tr.top - mh - 6);

  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
  menu.style.right = 'auto';
  menu.style.visibility = 'visible';

  const dismissMenu = (e) => {
    if (!menu.contains(e.target) && !triggerBtn.contains(e.target)) {
      menu.remove();
      document.removeEventListener('click', dismissMenu);
    }
  };
  setTimeout(() => document.addEventListener('click', dismissMenu), 10);
  return true;
}

export function openTaskContextMenu(taskId, triggerBtn) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  const menu = document.createElement('div');
  menu.className = 'task-context-menu dynamic-ctx-menu';
  menu.dataset.taskId = taskId;
  menu.innerHTML = `
    <button type="button" class="task-ctx-item" data-task-action="edit">
      <i class="fa-solid fa-pen"></i> Edit Task
    </button>
    <button type="button" class="task-ctx-item danger" data-task-action="delete">
      <i class="fa-solid fa-trash-can"></i> Delete Task
    </button>
  `;

  menu.querySelectorAll('.task-ctx-item').forEach((item) => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      closeTaskContextMenus();
      const action = item.dataset.taskAction;
      if (action === 'edit') {
        openEditTaskModal(taskId);
      } else if (action === 'delete') {
        deleteTask(taskId);
      }
    });
  });

  mountFloatingContextMenu(menu, triggerBtn, `task_${taskId}`);
}

export function toLocalYmd(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  if (isNaN(d.getTime())) return toLocalYmd(new Date());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function syncTaskCategoryPills(val) {
  const norm = (val || 'work').toLowerCase();
  const catSelect = document.getElementById('task-category-select');
  if (catSelect) catSelect.value = norm;
  document.querySelectorAll('#task-cat-pills .task-form-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.catVal === norm);
  });
}

export function syncTaskPriorityPills(val) {
  const norm = (val || 'medium').toLowerCase();
  const prioSelect = document.getElementById('task-priority-select');
  if (prioSelect) prioSelect.value = norm;
  document.querySelectorAll('#task-prio-pills .task-prio-pill').forEach((btn) => {
    const isMatch = btn.dataset.prioVal === norm;
    btn.classList.toggle('active', isMatch);
    btn.classList.toggle('prio-low', isMatch && norm === 'low');
    btn.classList.toggle('prio-medium', isMatch && norm === 'medium');
    btn.classList.toggle('prio-high', isMatch && norm === 'high');
  });
}

export function syncTaskDueDateUI(isoOrYmd) {
  const inputEl = document.getElementById('task-due-date-input');
  const displayEl = document.getElementById('task-due-display');
  const todayYmd = toLocalYmd(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowYmd = toLocalYmd(tomorrowDate);

  let ymd = todayYmd;
  if (isoOrYmd) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(isoOrYmd))) {
      ymd = String(isoOrYmd);
    } else {
      const parsed = new Date(isoOrYmd);
      if (!isNaN(parsed.getTime())) ymd = toLocalYmd(parsed);
    }
  }

  if (inputEl) inputEl.value = ymd;
  if (displayEl) {
    if (ymd === todayYmd) displayEl.textContent = 'Today';
    else if (ymd === tomorrowYmd) displayEl.textContent = 'Tomorrow';
    else {
      const [yy, mm, dd] = ymd.split('-').map(Number);
      const localDate = new Date(yy, mm - 1, dd);
      displayEl.textContent = localDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  }
  document.querySelectorAll('.task-due-chip').forEach((chip) => {
    chip.classList.toggle('active',
      (chip.dataset.duePreset === 'today' && ymd === todayYmd) ||
      (chip.dataset.duePreset === 'tomorrow' && ymd === tomorrowYmd)
    );
  });
}

export function syncTaskAssignUI() {
  const select = document.getElementById('task-assign-select');
  const display = document.getElementById('task-assign-display');
  const avatar = document.getElementById('task-assign-avatar');
  const dropdown = document.getElementById('task-assign-dropdown');
  if (!select) return;

  const selectedOpt = select.options[select.selectedIndex];
  const hasVal = Boolean(select.value);
  const labelText = selectedOpt ? selectedOpt.textContent.replace(/\s*\(@.*\)$/, '') : 'Myself (Personal task)';

  if (display) {
    display.textContent = hasVal ? labelText : 'Myself (Personal task)';
  }
  if (avatar) {
    if (hasVal) {
      const parts = labelText.replace(/^@/, '').trim().split(/\s+/);
      const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : labelText.replace(/^@/, '').charAt(0).toUpperCase();
      avatar.textContent = initials || 'F';
      avatar.classList.add('has-friend');
    } else {
      avatar.innerHTML = '<i class="fa-regular fa-user"></i>';
      avatar.classList.remove('has-friend');
    }
  }

  if (dropdown) {
    dropdown.innerHTML = Array.from(select.options).map((opt) => {
      const cleanName = opt.textContent.replace(/\s*\(@.*\)$/, '');
      const handle = opt.dataset.username ? `@${opt.dataset.username}` : '';
      const isSel = opt.value === select.value;
      return `
        <button type="button" class="task-assign-option${isSel ? ' active' : ''}" data-assign-val="${escapeHTML(opt.value)}">
          <span class="task-assign-opt-name">${escapeHTML(cleanName)}</span>
          ${handle ? `<span class="task-assign-opt-handle">${escapeHTML(handle)}</span>` : ''}
        </button>`;
    }).join('');

    dropdown.querySelectorAll('.task-assign-option').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        select.value = btn.dataset.assignVal || '';
        dropdown.classList.add('hidden');
        syncTaskAssignUI();
        playSound('click');
      });
    });
  }
}

export function resetTaskModalForm() {
  state.editingTaskId = null;
  const modal = document.getElementById('modal-task');
  if (!modal) return;
  const heading = modal.querySelector('.modal-title');
  const hero = document.getElementById('task-modal-hero');
  const submitBtn = document.getElementById('btn-save-task');
  const titleInput = document.getElementById('task-title-input');
  const descInput = document.getElementById('task-description-input');
  const assignSelect = document.getElementById('task-assign-select');
  const duePanel = document.getElementById('task-due-picker-panel');
  const assignDropdown = document.getElementById('task-assign-dropdown');

  if (heading) heading.textContent = 'New task';
  if (hero) hero.innerHTML = 'Create a <strong>task</strong>';
  if (submitBtn) submitBtn.textContent = 'Create task';
  const delBtn = document.getElementById('btn-delete-task-modal');
  if (delBtn) delBtn.classList.add('hidden');
  if (titleInput) titleInput.value = '';
  if (descInput) descInput.value = '';
  syncTaskCategoryPills('work');
  syncTaskPriorityPills('medium');
  syncTaskDueDateUI(null);
  if (duePanel) duePanel.classList.add('hidden');
  if (assignDropdown) assignDropdown.classList.add('hidden');
  if (assignSelect) {
    assignSelect.querySelectorAll('option[data-temp-assignee="1"]').forEach((opt) => opt.remove());
    assignSelect.value = '';
  }
  syncTaskAssignUI();
}

export function openEditTaskModal(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  resetTaskModalForm();
  state.editingTaskId = taskId;

  const modal = document.getElementById('modal-task');
  const heading = modal ? modal.querySelector('.modal-title') : null;
  const hero = document.getElementById('task-modal-hero');
  const submitBtn = document.getElementById('btn-save-task');
  const titleInput = document.getElementById('task-title-input');
  const descInput = document.getElementById('task-description-input');
  const assignSelect = document.getElementById('task-assign-select');

  if (heading) heading.textContent = 'Edit task';
  if (hero) hero.innerHTML = 'Edit <strong>task</strong>';
  if (submitBtn) submitBtn.textContent = 'Save changes';
  const delBtn = document.getElementById('btn-delete-task-modal');
  if (delBtn) delBtn.classList.remove('hidden');
  if (titleInput) titleInput.value = task.title || '';
  if (descInput) descInput.value = task.description || '';
  syncTaskCategoryPills(task.category || 'work');
  syncTaskPriorityPills(task.priority || 'medium');
  syncTaskDueDateUI(task.due_at || null);

  if (assignSelect) {
    const targetId = task.assigned_to_user_id || '';
    const targetUsername = task.assigned_to_username || '';
    if (targetId) {
      const hasMatch = Array.from(assignSelect.options).some((opt) => opt.value === targetId);
      if (!hasMatch) {
        const tempOpt = document.createElement('option');
        tempOpt.value = targetId;
        tempOpt.textContent = targetUsername ? `@${targetUsername}` : 'Assigned Friend';
        tempOpt.dataset.username = targetUsername;
        tempOpt.dataset.tempAssignee = '1';
        assignSelect.appendChild(tempOpt);
      }
      assignSelect.value = targetId;
    } else if (targetUsername) {
      const byUsername = Array.from(assignSelect.options).find(
        (opt) => opt.dataset.username && opt.dataset.username.toLowerCase() === targetUsername.toLowerCase()
      );
      assignSelect.value = byUsername ? byUsername.value : '';
    } else {
      assignSelect.value = '';
    }
  }
  syncTaskAssignUI();

  openModal('modal-task');
}

export function toggleTask(id) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;
  task.is_completed = !task.is_completed;
  playSound('check');
  saveStorage(STORAGE_KEY_TASKS, state.tasks);
  renderTasks();
  showToast(task.is_completed ? 'Task completed! 🎉' : 'Task marked pending', 'success');

  syncTaskToggleToCloud(task);
}


export function deleteTask(id) {
  closeTaskContextMenus();
  if (!Array.isArray(state.deletedTaskIds)) state.deletedTaskIds = [];
  if (!state.deletedTaskIds.includes(id)) {
    state.deletedTaskIds.push(id);
    saveStorage(STORAGE_KEY_DELETED_TASKS, state.deletedTaskIds);
  }
  state.tasks = state.tasks.filter((t) => t.id !== id);
  saveStorage(STORAGE_KEY_TASKS, state.tasks);
  playSound('delete');
  renderTasks();
  renderFriendsList();
  showToast('Task deleted', 'info');

  deleteTaskFromCloud(id);
}

export function addTask(title, category, priority, assignedToUserId, assignedToUsername, description = '', dueAt = null) {
  const myUsername = (state.user && state.user.username) ? state.user.username : 'guest';
  const myUserId = (state.user && state.user.id) ? state.user.id : 'user_siri_default';
  const cleanDescription = description && description.trim() ? description.trim() : null;
  let resolvedDue = new Date().toISOString();
  if (dueAt && /^\d{4}-\d{2}-\d{2}$/.test(String(dueAt))) {
    const [yy, mm, dd] = String(dueAt).split('-').map(Number);
    resolvedDue = new Date(yy, mm - 1, dd, 12, 0, 0).toISOString();
  } else if (dueAt) {
    resolvedDue = dueAt;
  }

  const newTask = {
    id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 't_' + Date.now(),
    title: title.trim(),
    description: cleanDescription,
    category: category || 'work',
    priority: priority || 'medium',
    is_completed: false,
    assigned_to_user_id: assignedToUserId || null,
    assigned_to_username: assignedToUsername || null,
    assigned_by_user_id: myUserId,
    assigned_by_username: myUsername,
    due_at: resolvedDue,
    created_at: new Date().toISOString(),
    _needsCloudSync: true
  };
  state.tasks.unshift(newTask);
  saveStorage(STORAGE_KEY_TASKS, state.tasks);
  renderTasks();
  if (assignedToUsername) {
    showToast(`Task assigned to @${assignedToUsername}! 🤝`, 'success');
  } else {
    showToast('New task added!', 'success');
  }

  syncTaskToCloud(newTask);
}

export function updateTask(id, updates) {
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;

  const myUsername = (state.user && state.user.username) ? state.user.username : 'guest';
  const myUserId = (state.user && state.user.id) ? state.user.id : 'user_siri_default';
  const cleanDescription = updates.description && updates.description.trim() ? updates.description.trim() : null;

  task.title = updates.title.trim();
  task.description = cleanDescription;
  task.category = updates.category || 'work';
  task.priority = updates.priority || 'medium';
  if (updates.due_at) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(updates.due_at))) {
      const [yy, mm, dd] = String(updates.due_at).split('-').map(Number);
      task.due_at = new Date(yy, mm - 1, dd, 12, 0, 0).toISOString();
    } else {
      task.due_at = updates.due_at;
    }
  }
  task.assigned_to_user_id = updates.assigned_to_user_id || null;
  task.assigned_to_username = updates.assigned_to_username || null;
  if (task.assigned_to_user_id && !task.assigned_by_user_id) {
    task.assigned_by_user_id = myUserId;
    task.assigned_by_username = myUsername;
  }
  task.updated_at = new Date().toISOString();
  task._needsCloudSync = true;

  playSound('check');
  saveStorage(STORAGE_KEY_TASKS, state.tasks);
  renderTasks();
  showToast('Task updated!', 'success');

  syncTaskUpdateToCloud(task);
}


export function openTaskDetail(taskId) {
  const task = (state.tasks || []).find((t) => t.id === taskId);
  if (!task) return;
  state.viewingTaskId = taskId;

  const titleEl = document.getElementById('td-title');
  const statusEl = document.getElementById('td-status-pill');
  const dueEl = document.getElementById('td-due-val');
  const catIconEl = document.getElementById('td-cat-icon');
  const catValEl = document.getElementById('td-cat-val');
  const prioEl = document.getElementById('td-prio-pill');
  const assignAvEl = document.getElementById('td-assign-avatar');
  const assignValEl = document.getElementById('td-assign-val');
  const descEl = document.getElementById('td-desc-box');
  const toggleBtn = document.getElementById('btn-td-toggle-complete');

  const isDone = Boolean(task.is_completed);
  const prio = (task.priority || 'medium').toLowerCase();
  const rawCat = (task.category || 'work').toLowerCase();
  const catTitle = rawCat.charAt(0).toUpperCase() + rawCat.slice(1);
  const statusText = isDone ? 'Done' : (prio === 'high' ? 'In progress' : 'Pending');
  const statusTone = isDone ? 'mint' : (prio === 'high' ? 'cream' : 'lav');

  if (titleEl) titleEl.textContent = task.title || 'Untitled task';
  if (statusEl) {
    statusEl.textContent = statusText;
    statusEl.className = `friends-status-pill tone-${statusTone}`;
  }
  if (dueEl) dueEl.textContent = formatTaskDueLabel(task.due_at);
  if (catIconEl) catIconEl.className = getTaskCategoryIcon(rawCat);
  if (catValEl) catValEl.textContent = catTitle;
  if (prioEl) {
    prioEl.textContent = prio.charAt(0).toUpperCase() + prio.slice(1);
    prioEl.className = `td-prio-badge prio-${prio}`;
  }

  const matchedFriend = (state.friends || []).find((f) =>
    (task.assigned_to_user_id && f.id === task.assigned_to_user_id) ||
    (task.assigned_to_username && (f.username || '').toLowerCase() === task.assigned_to_username.toLowerCase())
  );
  const assigneeName = matchedFriend
    ? (matchedFriend.name || matchedFriend.username)
    : (task.assigned_to_username ? `@${task.assigned_to_username}` : 'Myself');

  if (assignValEl) assignValEl.textContent = assigneeName;
  if (assignAvEl) {
    if (matchedFriend || task.assigned_to_username) {
      assignAvEl.textContent = getFriendInitials(matchedFriend || { name: assigneeName, username: task.assigned_to_username || 'F' });
      assignAvEl.classList.add('has-friend');
    } else {
      assignAvEl.innerHTML = '<i class="fa-regular fa-user"></i>';
      assignAvEl.classList.remove('has-friend');
    }
  }

  if (descEl) descEl.textContent = (task.description && task.description.trim()) ? task.description.trim() : 'No description added.';
  if (toggleBtn) toggleBtn.textContent = isDone ? 'Mark pending' : 'Mark complete';

  switchView('task-detail');
}


export function initTasksEvents() {
  // Tasks Filters, Search & Row Actions
  // Mobile Icon Dock Switcher: active panel expands, inactive shrinks into an icon on its side
  const leftPanel = document.getElementById('tasks-panel-left');
  const rightPanel = document.getElementById('tasks-panel-right');
  const leftIconBtn = document.getElementById('btn-icon-panel-left');
  const rightIconBtn = document.getElementById('btn-icon-panel-right');

  const setMobilePanel = (active) => {
    if (!leftPanel || !rightPanel) return;
    const isLeft = active === 'left';
    leftPanel.classList.toggle('is-expanded', isLeft);
    leftPanel.classList.toggle('is-collapsed', !isLeft);
    rightPanel.classList.toggle('is-expanded', !isLeft);
    rightPanel.classList.toggle('is-collapsed', isLeft);
    leftIconBtn?.classList.toggle('active', isLeft);
    rightIconBtn?.classList.toggle('active', !isLeft);
    leftIconBtn?.setAttribute('aria-expanded', String(isLeft));
    rightIconBtn?.setAttribute('aria-expanded', String(!isLeft));
  };

  if (leftIconBtn) {
    leftIconBtn.addEventListener('click', () => setMobilePanel('left'));
  }
  if (rightIconBtn) {
    rightIconBtn.addEventListener('click', () => setMobilePanel('right'));
  }

  // Workspace Sort-by Dropdown
  const sortSelect = document.getElementById('tasks-sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.currentTaskSort = e.target.value || 'due_at';
      renderTasks();
    });
  }

  // Tasks Filter Pills
  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.currentFilter = pill.dataset.filter || 'all';
      renderTasks();
    });
  });

  // Tasks Search Input
  const searchInput = document.getElementById('tasks-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderTasks();
    });
  }

  // Task Item Checkmark, Task Detail Tap & Delete delegation
  document.addEventListener('click', (e) => {
    if (e.target.closest('#btn-empty-new-task')) {
      resetTaskModalForm();
      openModal('modal-task');
      return;
    }
    if (e.target.closest('#btn-clear-task-search')) {
      state.searchQuery = '';
      const si = document.getElementById('tasks-search-input');
      if (si) si.value = '';
      renderTasks();
      return;
    }
    if (e.target.closest('#btn-empty-new-reminder')) {
      openReminderModal(null);
      return;
    }
    if (e.target.closest('#btn-empty-add-friend')) {
      renderFriendsList();
      openModal('modal-friends');
      return;
    }

    const toggleId = e.target.closest('[data-toggle-task]')?.dataset.toggleTask;
    if (toggleId) {
      toggleTask(toggleId);
      return;
    }

    const menuBtn = e.target.closest('[data-task-menu]');
    if (menuBtn) {
      e.stopPropagation();
      openTaskContextMenu(menuBtn.dataset.taskMenu, menuBtn);
      return;
    }

    const taskRowContent = e.target.closest('.task-item .task-content');
    if (taskRowContent) {
      const parentItem = taskRowContent.closest('.task-item');
      if (parentItem && parentItem.dataset.taskId) {
        openTaskDetail(parentItem.dataset.taskId);
        return;
      }
    }

    const delBody = e.target.closest('.friends-del-task-body');
    if (delBody) {
      const delRow = delBody.closest('.friends-del-task-row');
      if (delRow && delRow.dataset.delTaskId) {
        openDelegationDetail(delRow.dataset.delTaskId);
        return;
      }
    }

    const deleteId = e.target.closest('[data-delete-task]')?.dataset.deleteTask;
    if (deleteId) {
      deleteTask(deleteId);
      return;
    }

    const deleteRemId = e.target.closest('[data-delete-reminder]')?.dataset.deleteReminder;
    if (deleteRemId) {
      state.reminders = state.reminders.filter((r) => r.id !== deleteRemId);
      saveStorage(STORAGE_KEY_REMINDERS, state.reminders);
      renderReminders();
      showToast('Reminder deleted', 'info');
    }
  });


  // Tasks Top Menu, FAB & Add/Edit Modal Controls
  // Tasks Top More Menu (•••) & Terracotta FAB (+)
  const btnTasksMore = document.getElementById('btn-tasks-more');
  const tasksMoreMenu = document.getElementById('tasks-more-menu');
  if (btnTasksMore && tasksMoreMenu) {
    btnTasksMore.addEventListener('click', (e) => {
      e.stopPropagation();
      tasksMoreMenu.classList.toggle('hidden');
    });
    tasksMoreMenu.querySelectorAll('.task-ctx-item').forEach((item) => {
      item.addEventListener('click', () => tasksMoreMenu.classList.add('hidden'));
    });
    document.addEventListener('click', (e) => {
      if (!tasksMoreMenu.contains(e.target) && e.target !== btnTasksMore) {
        tasksMoreMenu.classList.add('hidden');
      }
    });
  }

  const btnTasksFab = document.getElementById('btn-tasks-fab');
  if (btnTasksFab) {
    btnTasksFab.addEventListener('click', () => {
      resetTaskModalForm();
      openModal('modal-task');
    });
  }

  // Add Task Button
  const addTaskBtn = document.getElementById('btn-add-task-modal');
  if (addTaskBtn) {
    addTaskBtn.addEventListener('click', () => {
      if (tasksMoreMenu) tasksMoreMenu.classList.add('hidden');
      resetTaskModalForm();
      openModal('modal-task');
    });
  }

  // New/Edit Task Modal Interactive Pills, Due Date & Friend Picker
  document.querySelectorAll('#task-cat-pills .task-form-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSound('click');
      syncTaskCategoryPills(btn.dataset.catVal);
    });
  });

  document.querySelectorAll('#task-prio-pills .task-prio-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSound('click');
      syncTaskPriorityPills(btn.dataset.prioVal);
    });
  });

  const dueRow = document.getElementById('btn-task-due-row');
  const dueEditBtn = document.getElementById('btn-task-due-edit');
  const duePanel = document.getElementById('task-due-picker-panel');
  const dueDateInput = document.getElementById('task-due-date-input');
  if (dueRow && duePanel) {
    dueRow.addEventListener('click', () => {
      duePanel.classList.toggle('hidden');
    });
  }
  if (dueEditBtn && duePanel) {
    dueEditBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      duePanel.classList.toggle('hidden');
    });
  }
  if (dueDateInput) {
    dueDateInput.addEventListener('change', () => {
      syncTaskDueDateUI(dueDateInput.value);
    });
  }
  document.querySelectorAll('.task-due-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const preset = chip.dataset.duePreset;
      const d = new Date();
      if (preset === 'tomorrow') d.setDate(d.getDate() + 1);
      else if (preset === 'nextweek') d.setDate(d.getDate() + 7);
      syncTaskDueDateUI(toLocalYmd(d));
      if (duePanel) duePanel.classList.add('hidden');
      playSound('click');
    });
  });

  const assignTrigger = document.getElementById('btn-task-assign-picker');
  const assignDropdown = document.getElementById('task-assign-dropdown');
  if (assignTrigger && assignDropdown) {
    assignTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      populateAssignDropdown();
      assignDropdown.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!assignDropdown.contains(e.target) && e.target !== assignTrigger && !assignTrigger.contains(e.target)) {
        assignDropdown.classList.add('hidden');
      }
    });
  }

  // Add / Edit Task Form Submit
  const formAddTask = document.getElementById('form-add-task');
  if (formAddTask) {
    formAddTask.addEventListener('submit', (e) => {
      e.preventDefault();
      const titleInput = document.getElementById('task-title-input');
      const descInput = document.getElementById('task-description-input');
      const catSelect = document.getElementById('task-category-select');
      const prioSelect = document.getElementById('task-priority-select');
      const assignSelect = document.getElementById('task-assign-select');
      const dueDateEl = document.getElementById('task-due-date-input');

      if (titleInput && titleInput.value.trim().length > 0) {
        const assignedId = assignSelect ? assignSelect.value : '';
        const selectedOpt = assignSelect ? assignSelect.options[assignSelect.selectedIndex] : null;
        const assignedUsername = selectedOpt ? selectedOpt.dataset.username : null;
        const dueVal = dueDateEl ? dueDateEl.value : null;

        if (state.editingTaskId) {
          updateTask(state.editingTaskId, {
            title: titleInput.value,
            description: descInput ? descInput.value : '',
            category: catSelect ? catSelect.value : 'work',
            priority: prioSelect ? prioSelect.value : 'medium',
            due_at: dueVal || null,
            assigned_to_user_id: assignedId || null,
            assigned_to_username: assignedUsername || null
          });
        } else {
          addTask(
            titleInput.value,
            catSelect ? catSelect.value : 'work',
            prioSelect ? prioSelect.value : 'medium',
            assignedId || null,
            assignedUsername || null,
            descInput ? descInput.value : '',
            dueVal || null
          );
        }
        closeAllModals();
      }
    });
  }

  const btnDeleteTaskModal = document.getElementById('btn-delete-task-modal');
  if (btnDeleteTaskModal) {
    btnDeleteTaskModal.addEventListener('click', () => {
      if (!state.editingTaskId) return;
      const targetId = state.editingTaskId;
      state.editingTaskId = null;
      closeAllModals();
      deleteTask(targetId);
    });
  }


  // Home Quick Capture Bar
  // Home Quick Capture Bar (+ Quick task, note or reminder... ↗)
  const formQuickCapture = document.getElementById('form-home-quick-capture');
  const inputQuickCapture = document.getElementById('home-quick-capture-input');
  const btnQuickPlus = document.getElementById('btn-home-capture-plus');
  if (btnQuickPlus && inputQuickCapture) {
    btnQuickPlus.addEventListener('click', () => {
      if (inputQuickCapture.value.trim()) {
        formQuickCapture?.requestSubmit();
      } else {
        openModal('modal-quick-add');
      }
    });
  }
  if (formQuickCapture && inputQuickCapture) {
    formQuickCapture.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = inputQuickCapture.value.trim();
      if (!raw) {
        resetTaskModalForm();
        openModal('modal-task');
        return;
      }
      const lower = raw.toLowerCase();
      if (lower.startsWith('note:')) {
        const title = raw.slice(5).trim() || 'Quick Note';
        openNoteEditor(null);
        switchView('notes');
        openNoteEditor(null);
        const noteTitle = document.getElementById('note-title-input');
        if (noteTitle) noteTitle.value = title;
      } else if (lower.startsWith('remind:') || lower.startsWith('reminder:')) {
        const clean = raw.replace(/^remind(er)?:\s*/i, '').trim();
        addReminder(clean || 'Reminder', '09:00', 'daily');
      } else {
        addTask(raw, 'personal', 'medium');
      }
      inputQuickCapture.value = '';
    });
  }


  // Task Detail View Handlers
  // 2. Task Detail View Handlers
  const tdBack = document.getElementById('btn-td-back');
  if (tdBack) tdBack.addEventListener('click', () => switchView('tasks'));

  const tdToggleBtn = document.getElementById('btn-td-toggle-complete');
  if (tdToggleBtn) {
    tdToggleBtn.addEventListener('click', () => {
      if (!state.viewingTaskId) return;
      toggleTask(state.viewingTaskId);
      openTaskDetail(state.viewingTaskId);
    });
  }

  const tdEditBtn = document.getElementById('btn-td-edit');
  if (tdEditBtn) {
    tdEditBtn.addEventListener('click', () => {
      if (state.viewingTaskId) openEditTaskModal(state.viewingTaskId);
    });
  }

  ['td-due-row', 'td-cat-row', 'td-prio-row'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => { if (state.viewingTaskId) openEditTaskModal(state.viewingTaskId); });
  });

  const tdAssignRow = document.getElementById('td-assign-row');
  if (tdAssignRow) {
    tdAssignRow.addEventListener('click', () => {
      if (state.viewingTaskId) openSelectFriendSheet(state.viewingTaskId, 'task-detail');
    });
  }

  const tdMoreBtn = document.getElementById('btn-td-more');
  const tdMoreMenu = document.getElementById('td-more-menu');
  if (tdMoreBtn && tdMoreMenu) {
    tdMoreBtn.addEventListener('click', (e) => { e.stopPropagation(); tdMoreMenu.classList.toggle('hidden'); });
    document.addEventListener('click', (e) => {
      if (!tdMoreMenu.contains(e.target) && e.target !== tdMoreBtn) tdMoreMenu.classList.add('hidden');
    });
  }

  const tdDupBtn = document.getElementById('btn-td-menu-duplicate');
  if (tdDupBtn) {
    tdDupBtn.addEventListener('click', () => {
      if (tdMoreMenu) tdMoreMenu.classList.add('hidden');
      const t = (state.tasks || []).find((x) => x.id === state.viewingTaskId);
      if (!t) return;
      addTask(`${t.title} (Copy)`, t.category, t.priority, t.assigned_to_user_id, t.assigned_to_username, t.description || '', t.due_at || null);
      switchView('tasks');
    });
  }

  const tdDelBtn = document.getElementById('btn-td-menu-delete');
  if (tdDelBtn) {
    tdDelBtn.addEventListener('click', () => {
      if (tdMoreMenu) tdMoreMenu.classList.add('hidden');
      const id = state.viewingTaskId;
      if (!id) return;
      openConfirmDialog({
        title: 'Delete task?',
        desc: "This task will be permanently deleted. This action can't be undone.",
        confirmLabel: 'Delete',
        onConfirm: () => {
          deleteTask(id);
          switchView('tasks');
        }
      });
    });
  }


  // Quick Add Home Sheet
  // 8. Quick Add Home Sheet
  document.querySelectorAll('#modal-quick-add [data-qa-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.qaAction;
      closeAllModals();
      if (act === 'task') { resetTaskModalForm(); openModal('modal-task'); }
      else if (act === 'reminder') openReminderModal(null);
      else if (act === 'note') { switchView('notes'); openNoteEditor(null); }
      else if (act === 'water') openModal('modal-water');
    });
  });

}
