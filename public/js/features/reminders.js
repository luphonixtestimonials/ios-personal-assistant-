/**
 * Synvy — Reminders Agenda, Monthly Calendar & Repeat Picker
 */
import { state, STORAGE_KEY_REMINDERS, saveStorage, escapeHTML } from '../core/state.js';
import { playSound, showToast, openModal, closeModal, closeAllModals } from '../core/feedback.js';
import { syncReminderToCloud } from '../core/sync.js';
import { switchView } from '../core/navigation.js';
import { toLocalYmd } from './tasks.js';

let pendingRepeatChoice = 'daily';

// --- Reminders & Monthly Calendar Engine ---
export function formatReminderTime(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return timeStr || '9:00 AM';
  const [hStr, mStr] = timeStr.split(':');
  let h = parseInt(hStr, 10);
  if (isNaN(h)) return timeStr;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${ampm}`;
}

export function renderRemindersCalendar() {
  const titleEl = document.getElementById('cal-month-title');
  const gridEl = document.getElementById('cal-grid');
  const headingEl = document.getElementById('rem-day-heading');
  if (!titleEl || !gridEl) return;

  const year = state.calYear;
  const month = state.calMonth;
  const now = new Date();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const maxDay = last.getDate();
  if (state.selectedCalDay > maxDay) state.selectedCalDay = maxDay;

  titleEl.textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  if (headingEl) {
    const selDate = new Date(year, month, state.selectedCalDay);
    headingEl.textContent = selDate.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  const dows = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  let html = dows.map((d) => `<span class="rem-cal-dow">${d}</span>`).join('');

  const startOffset = (first.getDay() + 6) % 7;
  for (let i = 0; i < startOffset; i++) {
    html += `<span class="rem-cal-empty"></span>`;
  }

  const enabledCount = (state.reminders || []).filter((r) => r.is_enabled).length;
  for (let day = 1; day <= maxDay; day++) {
    const isSelected = day === state.selectedCalDay;
    const isToday = day === now.getDate() && month === now.getMonth() && year === now.getFullYear();
    let dotsHtml = '';
    if (isSelected && enabledCount > 0) {
      dotsHtml = '<span class="rem-cal-dots"><i class="d-mint"></i><i class="d-gold"></i><i class="d-lav"></i></span>';
    } else if (enabledCount > 0) {
      const mod = (day + month) % 9;
      if (mod === 1 || mod === 4) dotsHtml = '<span class="rem-cal-dots"><i class="d-mint"></i></span>';
      else if (mod === 6) dotsHtml = '<span class="rem-cal-dots"><i class="d-gold"></i></span>';
      else if (mod === 8) dotsHtml = '<span class="rem-cal-dots"><i class="d-lav"></i></span>';
    }
    html += `<button type="button" class="rem-cal-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}" data-cal-day="${day}"><span>${day}</span>${dotsHtml}</button>`;
  }

  gridEl.innerHTML = html;
  gridEl.querySelectorAll('[data-cal-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedCalDay = parseInt(btn.dataset.calDay, 10);
      renderRemindersCalendar();
    });
  });
}

export function syncReminderModalUI() {
  const dateInput = document.getElementById('reminder-date-input');
  const dateDisplay = document.getElementById('rem-date-display');
  const timeInput = document.getElementById('reminder-time-input');
  const timeDisplay = document.getElementById('rem-time-display');
  const recSelect = document.getElementById('reminder-recurring-select');
  const recDisplay = document.getElementById('rem-repeat-display');

  if (dateInput && dateDisplay) {
    const ymd = dateInput.value || toLocalYmd(new Date());
    const todayYmd = toLocalYmd(new Date());
    if (ymd === todayYmd) dateDisplay.textContent = 'Today';
    else {
      const [yy, mm, dd] = ymd.split('-').map(Number);
      dateDisplay.textContent = new Date(yy, mm - 1, dd).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
  if (timeInput && timeDisplay) {
    timeDisplay.textContent = formatReminderTime(timeInput.value || '09:00');
  }
  if (recSelect && recDisplay) {
    const val = (recSelect.value || 'daily').toLowerCase();
    const labels = { once: 'Never', daily: 'Daily', weekdays: 'Weekdays', weekly: 'Weekly', monthly: 'Monthly' };
    recDisplay.textContent = labels[val] || 'Daily';
    document.querySelectorAll('#repeat-picker-list .warm-radio-row').forEach((r) => {
      r.classList.toggle('active', r.dataset.repeatVal === val);
    });
  }
}

export function openReminderModal(remId = null) {
  const modalTitle = document.getElementById('reminder-modal-title');
  const hero = document.getElementById('rem-modal-hero');
  const titleInput = document.getElementById('reminder-title-input');
  const dateInput = document.getElementById('reminder-date-input');
  const timeInput = document.getElementById('reminder-time-input');
  const recSelect = document.getElementById('reminder-recurring-select');
  const notifyToggle = document.getElementById('reminder-notify-toggle');
  const saveBtn = document.getElementById('btn-save-reminder');
  const delBtn = document.getElementById('btn-delete-reminder-modal');

  state.editingReminderId = remId;
  if (dateInput) dateInput.classList.add('hidden');
  if (timeInput) timeInput.classList.add('hidden');

  if (remId) {
    const rem = state.reminders.find((r) => r.id === remId);
    if (rem) {
      if (modalTitle) modalTitle.textContent = 'Edit reminder';
      if (hero) hero.innerHTML = 'Edit your <strong>reminder.</strong>';
      if (titleInput) titleInput.value = rem.title || '';
      if (dateInput) dateInput.value = rem.date || toLocalYmd(new Date());
      if (timeInput) timeInput.value = rem.time || '09:00';
      if (recSelect) recSelect.value = ['daily', 'weekly', 'weekdays', 'monthly', 'once'].includes((rem.recurrence || '').toLowerCase()) ? rem.recurrence.toLowerCase() : 'daily';
      if (notifyToggle) notifyToggle.checked = rem.is_enabled !== false;
      if (saveBtn) saveBtn.textContent = 'Save changes';
      if (delBtn) delBtn.classList.remove('hidden');
    }
  } else {
    if (modalTitle) modalTitle.textContent = 'New reminder';
    if (hero) hero.innerHTML = 'Set a <strong>reminder.</strong>';
    if (titleInput) titleInput.value = '';
    if (dateInput) dateInput.value = toLocalYmd(new Date());
    if (timeInput) timeInput.value = '09:00';
    if (recSelect) recSelect.value = 'daily';
    if (notifyToggle) notifyToggle.checked = true;
    if (saveBtn) saveBtn.textContent = 'Create reminder';
    if (delBtn) delBtn.classList.add('hidden');
  }
  syncReminderModalUI();
  openModal('modal-reminder');
}

export function renderReminders() {
  renderRemindersCalendar();

  // Update Next Reminder Banner
  const nextCard = document.getElementById('rem-next-card');
  const nextTitleEl = document.getElementById('rem-next-title');
  const nextMetaEl = document.getElementById('rem-next-meta');
  const enabledList = state.reminders.filter((r) => r.is_enabled);
  if (nextCard && nextTitleEl && nextMetaEl) {
    if (enabledList.length > 0) {
      const nextRem = enabledList[0];
      nextTitleEl.textContent = nextRem.title;
      nextMetaEl.textContent = `Today • ${formatReminderTime(nextRem.time)}`;
      nextCard.dataset.nextRemId = nextRem.id;
    } else {
      nextTitleEl.textContent = 'All reminders paused';
      nextMetaEl.textContent = 'Tap + Add reminder to schedule one';
      nextCard.dataset.nextRemId = '';
    }
  }

  const container = document.getElementById('reminders-full-list');
  if (!container) return;

  let filtered = [...state.reminders];
  if (state.currentRemFilter === 'today' || state.currentRemFilter === 'upcoming') {
    filtered = filtered.filter((r) => r.is_enabled);
  } else if (state.currentRemFilter === 'completed') {
    filtered = filtered.filter((r) => !r.is_enabled);
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="warm-empty-state">
        <span class="warm-empty-badge tone-cream"><i class="fa-regular fa-bell"></i></span>
        <h4 class="warm-empty-title">No reminders yet</h4>
        <p class="warm-empty-desc">Create a reminder to stay on track.</p>
        <button type="button" class="warm-empty-cta tone-cream" id="btn-empty-new-reminder">+ Create reminder</button>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((r) => {
      const tLower = (r.title || '').toLowerCase();
      const recLower = (r.recurrence || 'daily').toLowerCase();
      let tone = 'lav';
      let iconSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';

      if (tLower.includes('water') || tLower.includes('hydrat')) {
        tone = 'mint';
        iconSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>';
      } else if (tLower.includes('plan') || tLower.includes('prepare') || tLower.includes('work') || recLower === 'study') {
        tone = 'cream';
        iconSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>';
      } else if (tLower.includes('medicine') || tLower.includes('pill') || recLower === 'health') {
        tone = 'blush';
        iconSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
      }

      const recLabel = recLower.charAt(0).toUpperCase() + recLower.slice(1);
      return `
      <div class="rem-row-item" data-reminder-id="${r.id}">
        <span class="rem-row-icon ${tone}">${iconSvg}</span>
        <div class="rem-row-body">
          <div class="rem-row-title">${escapeHTML(r.title)}</div>
          <div class="rem-row-meta"><i class="fa-regular fa-calendar"></i> ${escapeHTML(formatReminderTime(r.time))} · ${escapeHTML(recLabel)}</div>
        </div>
        <button type="button" class="rem-row-edit-btn" data-edit-reminder="${r.id}" title="Edit reminder" aria-label="Edit reminder">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
        </button>
        <label class="ios-switch rem-sage-switch" title="Toggle reminder on/off">
          <input type="checkbox" class="reminder-toggle-switch" data-reminder-id="${r.id}" ${r.is_enabled ? 'checked' : ''}>
          <span class="ios-slider"></span>
        </label>
      </div>
    `;
    })
    .join('');
}


export function addReminder(title, time, recurrence, dateStr = null, isEnabled = true) {
  if (state.editingReminderId) {
    const rem = state.reminders.find((r) => r.id === state.editingReminderId);
    if (rem) {
      rem.title = title.trim();
      rem.time = time;
      rem.recurrence = recurrence;
      if (dateStr) rem.date = dateStr;
      rem.is_enabled = Boolean(isEnabled);
      saveStorage(STORAGE_KEY_REMINDERS, state.reminders);
      state.editingReminderId = null;
      renderReminders();
      showToast('Reminder updated!', 'success');
      syncReminderToCloud(rem, false);
      return;
    }
  }
  const newId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ('r_' + Date.now());
  const newReminder = {
    id: newId,
    title: title.trim(),
    time,
    date: dateStr || toLocalYmd(new Date()),
    recurrence,
    is_enabled: Boolean(isEnabled)
  };
  state.reminders.push(newReminder);
  saveStorage(STORAGE_KEY_REMINDERS, state.reminders);
  state.editingReminderId = null;
  renderReminders();
  showToast('Reminder scheduled!', 'success');
  syncReminderToCloud(newReminder, false);
}


export function initRemindersEvents() {
  // Reminders Controls & Calendar Nav
  // Reminders Top Menu, Calendar Nav, Next Card, Edit & Add Buttons
  const btnRemMore = document.getElementById('btn-reminders-more');
  const remMoreMenu = document.getElementById('reminders-more-menu');
  if (btnRemMore && remMoreMenu) {
    btnRemMore.addEventListener('click', (e) => {
      e.stopPropagation();
      remMoreMenu.classList.toggle('hidden');
    });
    remMoreMenu.querySelectorAll('.task-ctx-item').forEach((item) => {
      item.addEventListener('click', () => remMoreMenu.classList.add('hidden'));
    });
    document.addEventListener('click', (e) => {
      if (!remMoreMenu.contains(e.target) && e.target !== btnRemMore) {
        remMoreMenu.classList.add('hidden');
      }
    });
  }

  const btnCalPrev = document.getElementById('btn-cal-prev');
  const btnCalNext = document.getElementById('btn-cal-next');
  if (btnCalPrev) {
    btnCalPrev.addEventListener('click', () => {
      state.calMonth -= 1;
      if (state.calMonth < 0) { state.calMonth = 11; state.calYear -= 1; }
      renderRemindersCalendar();
    });
  }
  if (btnCalNext) {
    btnCalNext.addEventListener('click', () => {
      state.calMonth += 1;
      if (state.calMonth > 11) { state.calMonth = 0; state.calYear += 1; }
      renderRemindersCalendar();
    });
  }

  const btnJumpToday = document.getElementById('btn-rem-today-jump');
  if (btnJumpToday) {
    btnJumpToday.addEventListener('click', () => {
      const now = new Date();
      state.calYear = now.getFullYear();
      state.calMonth = now.getMonth();
      state.selectedCalDay = now.getDate();
      renderRemindersCalendar();
    });
  }

  const remNextCard = document.getElementById('rem-next-card');
  if (remNextCard) {
    remNextCard.addEventListener('click', () => {
      const id = remNextCard.dataset.nextRemId;
      openReminderModal(id || null);
    });
  }

  [document.getElementById('btn-add-reminder-modal'), document.getElementById('btn-rem-add-pill'), document.getElementById('btn-rem-add-fab')].forEach((btn) => {
    if (btn) btn.addEventListener('click', () => openReminderModal(null));
  });

  document.addEventListener('click', (e) => {
    const editRemId = e.target.closest('[data-edit-reminder]')?.dataset.editReminder;
    if (editRemId) openReminderModal(editRemId);
  });

  const btnDeleteRemModal = document.getElementById('btn-delete-reminder-modal');
  if (btnDeleteRemModal) {
    btnDeleteRemModal.addEventListener('click', () => {
      if (!state.editingReminderId) return;
      state.reminders = state.reminders.filter((r) => r.id !== state.editingReminderId);
      saveStorage(STORAGE_KEY_REMINDERS, state.reminders);
      state.editingReminderId = null;
      closeAllModals();
      renderReminders();
      showToast('Reminder deleted', 'info');
    });
  }

    const formAddReminder = document.getElementById('form-add-reminder');
  if (formAddReminder) {
    formAddReminder.addEventListener('submit', (e) => {
      e.preventDefault();
      const titleInput = document.getElementById('reminder-title-input');
      const dateInput = document.getElementById('reminder-date-input');
      const timeInput = document.getElementById('reminder-time-input');
      const recSelect = document.getElementById('reminder-recurring-select');
      const notifyToggle = document.getElementById('reminder-notify-toggle');

      if (titleInput && titleInput.value.trim().length > 0) {
        addReminder(
          titleInput.value,
          timeInput ? timeInput.value : '09:00',
          recSelect ? recSelect.value : 'daily',
          dateInput ? dateInput.value : null,
          notifyToggle ? notifyToggle.checked : true
        );
        titleInput.value = '';
        closeAllModals();
      }
    });
  }


  // Reminders Filters & Toggle Switches
  // Reminders Filter Pills Bar
  const remFilterBar = document.getElementById('reminders-filter-bar');
  if (remFilterBar) {
    remFilterBar.querySelectorAll('.filter-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        remFilterBar.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        state.currentRemFilter = pill.dataset.remFilter || 'all';
        renderReminders();
      });
    });
  }

  // Interactive iOS Switch Toggle for Reminders
  document.addEventListener('change', (e) => {
    if (e.target && e.target.classList.contains('reminder-toggle-switch')) {
      const remId = e.target.dataset.reminderId;
      const rem = state.reminders.find((r) => r.id === remId);
      if (rem) {
        rem.is_enabled = e.target.checked;
        saveStorage(STORAGE_KEY_REMINDERS, state.reminders);
        playSound(rem.is_enabled ? 'check' : 'click');
        showToast(rem.is_enabled ? `Reminder "${rem.title}" active` : `Reminder "${rem.title}" paused`, 'info');
      }
    }
  });


  // Reminder Date / Time / Repeat Picker Handlers
  // 6. Reminder Date / Time / Repeat Picker Handlers
  const btnRemDate = document.getElementById('btn-rem-date-row');
  const remDateIn = document.getElementById('reminder-date-input');
  if (btnRemDate && remDateIn) {
    btnRemDate.addEventListener('click', () => remDateIn.classList.toggle('hidden'));
    remDateIn.addEventListener('change', syncReminderModalUI);
  }
  const btnRemTime = document.getElementById('btn-rem-time-row');
  const remTimeIn = document.getElementById('reminder-time-input');
  if (btnRemTime && remTimeIn) {
    btnRemTime.addEventListener('click', () => remTimeIn.classList.toggle('hidden'));
    remTimeIn.addEventListener('change', syncReminderModalUI);
  }

  const btnRepOpen = document.getElementById('btn-rem-repeat-open');
  const repModal = document.getElementById('modal-repeat-picker');
  if (btnRepOpen && repModal) {
    btnRepOpen.addEventListener('click', () => {
      pendingRepeatChoice = document.getElementById('reminder-recurring-select')?.value || 'daily';
      repModal.classList.add('active');
    });
  }
  document.querySelectorAll('#repeat-picker-list .warm-radio-row').forEach((row) => {
    row.addEventListener('click', () => {
      pendingRepeatChoice = row.dataset.repeatVal || 'daily';
      document.querySelectorAll('#repeat-picker-list .warm-radio-row').forEach((r) => r.classList.toggle('active', r === row));
      playSound('click');
    });
  });
  const btnRepDone = document.getElementById('btn-repeat-done');
  if (btnRepDone && repModal) {
    btnRepDone.addEventListener('click', () => {
      const sel = document.getElementById('reminder-recurring-select');
      if (sel) sel.value = pendingRepeatChoice;
      syncReminderModalUI();
      repModal.classList.remove('active');
    });
  }

}
