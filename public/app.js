/**
 * Synvy — Progressive Web Application
 * Complete Client State, Offline Storage, Cloud Sync, and Audio Engine
 */

(function () {
  'use strict';

  // --- Initial State & Storage Keys ---
  const STORAGE_KEY_TASKS = 'synvy_tasks_v1';
  const STORAGE_KEY_WATER = 'synvy_water_logs_v1';
  const STORAGE_KEY_REMINDERS = 'synvy_reminders_v1';
  const STORAGE_KEY_PREFS = 'synvy_preferences_v1';
  const STORAGE_KEY_API_KEY = 'synvy_api_key_v1';
  const STORAGE_KEY_AUTH_TOKEN = 'synvy_auth_token_v1';
  const STORAGE_KEY_AUTH_USER = 'synvy_auth_user_v1';
  const STORAGE_KEY_FRIENDS = 'synvy_friends_v1';
  const STORAGE_KEY_NOTES = 'synvy_notes_v1';

  // Default sample notes matching mockup screenshot
  const DEFAULT_NOTES = [
    {
      id: 'note_1',
      title: 'App Ideas',
      content: 'Ideas for new features, UI improvements and seamless Siri workflows.\n\n- Add interactive widgets\n- Dark cosmic gradients\n- Real-time voice notes sync',
      category: 'Study',
      tags: ['#ideas', '#product'],
      is_pinned: true,
      color: 'blue',
      icon: 'fa-lightbulb',
      created_at: '2026-10-16T10:00:00Z',
      updated_at: '2026-10-16T10:00:00Z',
      date_display: 'Oct 16, 2026'
    },
    {
      id: 'note_2',
      title: 'Lecture Notes',
      content: 'Important concepts from today\'s lecture on transformer architectures, attention mechanisms, and backpropagation.\n\nKey takeaways:\n1. Scaled dot-product attention\n2. Multi-head projection\n3. Positional encoding',
      category: 'Study',
      tags: ['#study', '#ai', '#important'],
      is_pinned: false,
      color: 'indigo',
      icon: 'fa-book-open',
      created_at: '2026-10-15T14:30:00Z',
      updated_at: '2026-10-15T14:30:00Z',
      date_display: 'Oct 15, 2026'
    },
    {
      id: 'note_3',
      title: 'Shopping List',
      content: 'Protein, fruits, notebooks, headphones, water bottles, electrolyte powders.\n\n- [ ] Whey isolate\n- [ ] Fresh berries\n- [ ] Wireless earbuds\n- [ ] Grid notebook',
      category: 'Personal',
      tags: ['#personal'],
      is_pinned: false,
      color: 'emerald',
      icon: 'fa-cart-shopping',
      created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
      date_display: '2h ago'
    },
    {
      id: 'note_4',
      title: 'Daily Reflection',
      content: 'Today was productive. I completed my core tasks early, stayed hydrated with 2.5L water, and prepared the roadmap for tomorrow.\n\nGrateful for good health and steady progress.',
      category: 'Personal',
      tags: ['#journal', '#personal'],
      is_pinned: false,
      color: 'pink',
      icon: 'fa-heart',
      created_at: new Date(Date.now() - 5 * 3600000).toISOString(),
      updated_at: new Date(Date.now() - 5 * 3600000).toISOString(),
      date_display: '5h ago'
    }
  ];

  // Default sample friends
  const DEFAULT_FRIENDS = [
    { id: 'usr_alex', username: 'alex', name: 'Alex Rivera' },
    { id: 'usr_keval', username: 'keval', name: 'Keval Patel' },
    { id: 'usr_sarah', username: 'sarah', name: 'Sarah Chen' }
  ];

  // Default sample data for instant wow effect matching mockup
  const DEFAULT_TASKS = [
    { id: '1', title: 'Synvy onboarding', category: 'work', priority: 'medium', is_completed: true, created_at: new Date().toISOString() },
    { id: '2', title: 'Make Keval wish per', category: 'work', priority: 'medium', is_completed: false, created_at: new Date().toISOString() },
    { id: '3', title: 'Complete project UI', category: 'work', priority: 'high', is_completed: false, created_at: new Date().toISOString() },
    { id: '4', title: 'Read 10 pages', category: 'personal', priority: 'low', is_completed: false, created_at: new Date().toISOString() },
    { id: '5', title: 'Gym Exercise', category: 'health', priority: 'medium', is_completed: false, created_at: new Date().toISOString() },
    { id: '6', title: 'Plan tomorrow', category: 'personal', priority: 'low', is_completed: false, created_at: new Date().toISOString() }
  ];
  const SAMPLE_TASK_IDS = new Set(['1', '2', '3', '4', '5', '6']);

  const DEFAULT_WATER = [
    { id: 'w1', amount_ml: 250, timestamp: new Date(Date.now() - 4 * 3600000).toISOString() },
    { id: 'w2', amount_ml: 500, timestamp: new Date(Date.now() - 2 * 3600000).toISOString() }
  ];

  const DEFAULT_REMINDERS = [
    { id: 'r1', title: 'Hydration Check-in', time: '14:00', recurrence: 'daily', is_enabled: true },
    { id: 'r2', title: 'Plan Tomorrow Priorities', time: '20:30', recurrence: 'daily', is_enabled: true },
    { id: 'r3', title: 'Take Medicine', time: '09:00', recurrence: 'health', is_enabled: false },
    { id: 'r4', title: 'Study Session', time: '18:00', recurrence: 'study', is_enabled: true }
  ];

  const DEFAULT_PREFS = {
    dailyWaterGoal: 2000,
    backendUrl: (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file:') && !window.location.origin.includes(':5500')) ? window.location.origin : 'https://luphonix-web.vercel.app',
    audioEnabled: true,
    activeStreak: 3
  };

  function getBackendBaseUrl() {
    let url = state.prefs && state.prefs.backendUrl ? state.prefs.backendUrl.trim() : '';
    if (!url || url === 'null' || url.startsWith('file:') || url.includes(':5500') || url.includes(':8080')) {
      url = (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file:') && !window.location.origin.includes(':5500') && !window.location.origin.includes(':8080'))
        ? window.location.origin
        : 'https://luphonix-web.vercel.app';
    }
    return url.replace(/\/$/, '');
  }

  // State object
  const state = {
    tasks: loadStorage(STORAGE_KEY_TASKS, DEFAULT_TASKS),
    waterLogs: loadStorage(STORAGE_KEY_WATER, DEFAULT_WATER),
    reminders: loadStorage(STORAGE_KEY_REMINDERS, DEFAULT_REMINDERS),
    prefs: loadStorage(STORAGE_KEY_PREFS, DEFAULT_PREFS),
    token: loadStorage(STORAGE_KEY_AUTH_TOKEN, null),
    user: loadStorage(STORAGE_KEY_AUTH_USER, null),
    friends: loadStorage(STORAGE_KEY_FRIENDS, DEFAULT_FRIENDS),
    notes: loadStorage(STORAGE_KEY_NOTES, DEFAULT_NOTES),
    currentFilter: 'all',
    currentRemFilter: 'all',
    currentReqFilter: 'all',
    currentNoteCategory: 'all',
    notesSearchQuery: '',
    notesSortBy: 'updated',
    editingNoteId: null,
    editingTaskId: null,
    editingReminderId: null,
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    selectedCalDay: new Date().getDate(),
    editorTags: [],
    selectedCategory: 'Personal',
    selectedCategoryColor: '#EC4899',
    isDictating: false,
    searchQuery: '',
    activeView: 'dashboard',
    isOnline: navigator.onLine,
    devicePollTimer: null
  };

  function loadStorage(key, fallback) {
    try {
      let data = localStorage.getItem(key);
      if ((data === null || data === undefined) && key.startsWith('synvy_')) {
        data = localStorage.getItem(key.replace('synvy_', 'luphonix_'));
      }
      if (data === null || data === undefined) return fallback;
      try {
        return JSON.parse(data);
      } catch {
        return data; // Raw string (such as JWT token)
      }
    } catch (e) {
      return fallback;
    }
  }

  function saveStorage(key, data) {
    try {
      if (typeof data === 'string') {
        localStorage.setItem(key, data);
      } else {
        localStorage.setItem(key, JSON.stringify(data));
      }
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }

  // --- Web Audio Micro-Synthesizer (Zero asset dependencies!) ---
  let audioCtx = null;
  function playSound(type) {
    if (!state.prefs.audioEnabled) return;
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      const now = audioCtx.currentTime;

      if (type === 'water') {
        // High soft water chime
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.15); // A5
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'check') {
        // Satisfying task checkmark pop
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now); // A4
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.12); // E5
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === 'click') {
        // Subtle tap
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      }
    } catch (err) {
      // Audio not permitted or suspended, ignore gracefully
    }
  }

  // --- Toast Notifications ---
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    const icon = type === 'success' ? '✅' : type === 'water' ? '💧' : 'ℹ️';
    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    container.appendChild(toast);
    recordAlert('Synvy', message, type);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }

  // --- Dynamic Greeting ---
  function updateGreeting() {
    const timeEl = document.getElementById('greeting-time');
    const titleEl = document.getElementById('greeting-title');
    if (!timeEl || !titleEl) return;

    const hour = new Date().getHours();
    let timeText = 'Good Morning';
    if (hour >= 12 && hour < 17) timeText = 'Good Afternoon';
    else if (hour >= 17 && hour < 22) timeText = 'Good Evening';
    else if (hour >= 22 || hour < 5) timeText = 'Good Night';

    const userName = (state.user && state.user.name) ? state.user.name.split(' ')[0] : 'Dhyey';
    timeEl.textContent = 'Your day';
    titleEl.textContent = userName;

    const dateEl = document.getElementById('hero-date');
    if (dateEl) {
      const now = new Date();
      const mon = now.toLocaleDateString('en-US', { month: 'short' });
      const wk = now.toLocaleDateString('en-US', { weekday: 'short' });
      dateEl.textContent = `${wk}, ${mon} ${now.getDate()}`;
    }
  }

  // --- Hydration Calculation & Ring Animation ---
  function getTodayWaterTotal() {
    const today = new Date().toDateString();
    return state.waterLogs
      .filter((log) => new Date(log.timestamp).toDateString() === today)
      .reduce((sum, log) => sum + (log.amount_ml || 0), 0);
  }

  function updateHydrationRings() {
    const totalMl = getTodayWaterTotal();
    const goalMl = state.prefs.dailyWaterGoal || 2000;
    const percent = Math.min(Math.round((totalMl / goalMl) * 100), 100);
    const circumference = 326.726; // 2 * PI * 52
    const offset = circumference - (percent / 100) * circumference;

    // Dashboard Ring Elements
    const dashVal = document.getElementById('dash-water-val');
    const dashGoal = document.getElementById('dash-water-goal');
    const dashPercent = document.getElementById('dash-water-percent');
    const dashProgress = document.getElementById('dash-ring-progress');

    if (dashVal) dashVal.textContent = totalMl.toLocaleString();
    if (dashGoal) dashGoal.textContent = goalMl.toLocaleString();
    if (dashPercent) dashPercent.textContent = `${percent}%`;
    if (dashProgress) dashProgress.style.strokeDashoffset = offset;

    // 14-Dot Matrix Progress Bar on Home Hydration Card
    const dotsWrap = document.getElementById('dash-water-dots');
    if (dotsWrap) {
      const totalDots = 14;
      const filledDots = Math.min(totalDots, Math.max(0, Math.round((percent / 100) * totalDots)));
      let dotsHtml = '';
      for (let i = 0; i < totalDots; i++) {
        dotsHtml += `<span class="home-water-dot${i < filledDots ? ' filled' : ''}"></span>`;
      }
      dotsWrap.innerHTML = dotsHtml;
    }

    // Hydration Page Elements
    const hydVal = document.getElementById('hyd-water-val');
    const hydGoalDisplay = document.getElementById('hyd-goal-display');
    const hydGoalText = document.getElementById('hyd-water-goal-text');
    const hydPercent = document.getElementById('hyd-water-percent');
    const hydProgress = document.getElementById('hyd-ring-progress');
    const hydWaveWrap = document.getElementById('hyd-wave-fill-wrap');
    const hydOrb = document.getElementById('hyd-wave-orb');

    if (hydVal) hydVal.textContent = totalMl.toLocaleString();
    if (hydGoalDisplay) hydGoalDisplay.textContent = goalMl.toLocaleString();
    if (hydGoalText) hydGoalText.textContent = goalMl.toLocaleString();
    if (hydPercent) hydPercent.textContent = `${percent}%`;
    if (hydProgress) hydProgress.style.strokeDashoffset = offset;
    if (hydWaveWrap) {
      // Shift wave down by (100 - percent)% of container so 62% fills ~62% height
      const translatePct = Math.max(-4, Math.min(92, 100 - percent - 8));
      hydWaveWrap.style.transform = `translateY(${translatePct}%)`;
    }
    if (hydOrb) {
      hydOrb.classList.toggle('low-fill', percent < 32);
    }

    renderWeeklyChart();
    renderDrinkHistory();
  }

  function logWater(amount) {
    playSound('water');
    const newLog = {
      id: 'w_' + Date.now(),
      amount_ml: parseInt(amount, 10),
      timestamp: new Date().toISOString()
    };
    state.waterLogs.unshift(newLog);
    saveStorage(STORAGE_KEY_WATER, state.waterLogs);
    updateHydrationRings();
    showToast(`Logged ${amount} ml of water!`, 'water');

    // Async background cloud sync if backend is active
    syncWaterToCloud(newLog);
  }

  function renderWeeklyChart() {
    const container = document.getElementById('weekly-chart-bars');
    const avgLabel = document.getElementById('hyd-weekly-average');
    if (!container) return;

    container.innerHTML = '';
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    const dayTotals = [];
    const goal = state.prefs.dailyWaterGoal || 2000;

    // Calculate past 7 days (including today)
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dStr = d.toDateString();
      const total = state.waterLogs
        .filter((l) => new Date(l.timestamp).toDateString() === dStr)
        .reduce((acc, l) => acc + l.amount_ml, 0);

      dayTotals.push({
        dayName: days[d.getDay()],
        total,
        isToday: i === 0
      });
    }

    const weeklySum = dayTotals.reduce((a, b) => a + b.total, 0);
    const avg = Math.round(weeklySum / 7);
    if (avgLabel) avgLabel.textContent = `Avg. ${avg.toLocaleString()} ml`;

    dayTotals.forEach((item) => {
      const heightPercent = Math.min(Math.round((item.total / goal) * 100), 100);
      const isGoalMet = item.total >= goal;

      const group = document.createElement('div');
      group.className = `chart-bar-group ${item.isToday ? 'today' : ''}`;
      group.innerHTML = `
        <div class="chart-bar-track" title="${item.dayName}: ${item.total} ml">
          <div class="chart-bar-fill ${isGoalMet ? 'goal-met' : ''}" style="height: ${item.total > 0 ? Math.max(heightPercent, 8) : 0}%;"></div>
        </div>
        <span class="chart-day-label">${item.dayName}</span>
      `;
      container.appendChild(group);
    });
  }

  function renderDrinkHistory() {
    const list = document.getElementById('water-logs-list');
    const seeAllBtn = document.getElementById('btn-hyd-see-all');
    if (!list) return;

    const todayStr = new Date().toDateString();
    const todayLogs = state.waterLogs.filter((l) => new Date(l.timestamp).toDateString() === todayStr);

    if (seeAllBtn) {
      seeAllBtn.style.display = todayLogs.length > 2 ? 'inline-flex' : 'none';
      seeAllBtn.innerHTML = state.showAllWaterLogs ? 'Show less ↑' : 'See all <span aria-hidden="true">→</span>';
    }

    if (todayLogs.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">💧</div>
          <p>No water logged yet today. Tap +250 ml to start!</p>
        </div>
      `;
      return;
    }

    const visibleLogs = state.showAllWaterLogs ? todayLogs : todayLogs.slice(0, 3);
    list.innerHTML = visibleLogs
      .map((log) => {
        const time = new Date(log.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        return `
        <div class="hyd-log-row">
          <span class="hyd-log-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg></span>
          <span class="hyd-log-amount">+${log.amount_ml} ml</span>
          <span class="hyd-log-time">Today, ${time}</span>
          <button type="button" class="task-delete-btn hyd-log-del" data-delete-water="${log.id}" title="Remove entry" aria-label="Remove entry">✕</button>
        </div>
      `;
      })
      .join('');
  }

  // --- Tasks Engine ---
  function renderTasks() {
    const previewContainer = document.getElementById('dash-tasks-preview');
    const fullContainer = document.getElementById('tasks-full-list');

    const pendingCount = state.tasks.filter((t) => !t.is_completed).length;
    const doneCount = state.tasks.filter((t) => t.is_completed).length;
    const totalCount = state.tasks.length;
    const completionPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    const statPending = document.getElementById('stat-tasks-pending');
    const statDone = document.getElementById('stat-tasks-done');
    const ratioEl = document.getElementById('home-priorities-ratio');
    const weeklyRatioEl = document.getElementById('tasks-weekly-ratio');
    const weeklyPctEl = document.getElementById('tasks-weekly-pct');
    const weeklyBarEl = document.getElementById('tasks-weekly-bar-fill');

    if (statPending) statPending.textContent = pendingCount;
    if (statDone) statDone.textContent = doneCount;
    if (ratioEl) ratioEl.textContent = `${doneCount} of ${totalCount}`;
    if (weeklyRatioEl) weeklyRatioEl.textContent = `${doneCount} of ${totalCount}`;
    if (weeklyPctEl) weeklyPctEl.textContent = `${completionPct}%`;
    if (weeklyBarEl) weeklyBarEl.style.width = `${completionPct}%`;

    // Filter tasks
    let filtered = [...state.tasks];
    if (state.currentFilter === 'completed') {
      filtered = filtered.filter((t) => t.is_completed);
    } else if (state.currentFilter === 'today') {
      filtered = filtered.filter((t) => !t.is_completed);
    } else if (state.currentFilter === 'assigned') {
      filtered = filtered.filter((t) => Boolean(t.assigned_to_user_id || t.assigned_by_user_id || t.assigned_to_username || t.assigned_by_username));
    } else if (state.currentFilter !== 'all') {
      filtered = filtered.filter((t) => t.category.toLowerCase() === state.currentFilter.toLowerCase());
    }

    if (state.searchQuery.trim().length > 0) {
      const q = state.searchQuery.toLowerCase();
      filtered = filtered.filter((t) =>
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q))
      );
    }

    // Dashboard Preview (Top 3)
    if (previewContainer) {
      const previewTasks = state.tasks.slice(0, 3);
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

    // Full Tasks View
    if (fullContainer) {
      if (filtered.length === 0) {
        fullContainer.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">✨</div>
            <p>No tasks found. Tap + to add one!</p>
          </div>
        `;
      } else {
        fullContainer.innerHTML = filtered.map((t) => renderTaskHTML(t)).join('');
      }
    }
  }

  function getTaskCategoryIcon(category) {
    const c = (category || '').toLowerCase();
    if (c === 'work') return 'fa-solid fa-briefcase';
    if (c === 'personal') return 'fa-regular fa-user';
    if (c === 'study') return 'fa-solid fa-graduation-cap';
    if (c === 'health') return 'fa-regular fa-heart';
    return 'fa-regular fa-folder';
  }

  function formatTaskDueLabel(dueAt) {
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

  function renderTaskHTML(task) {
    const priorityClass = task.priority ? task.priority.toLowerCase() : 'medium';
    const rawCat = (task.category || 'general').toLowerCase();
    const categoryTitle = rawCat.charAt(0).toUpperCase() + rawCat.slice(1);
    const catIcon = getTaskCategoryIcon(rawCat);
    const dueLabel = formatTaskDueLabel(task.due_at);

    // Collaboration Assignment Badges
    let assignmentHtml = '';
    const myUsername = (state.user && state.user.username) ? state.user.username.toLowerCase() : 'dhyey';
    const myUserId = state.user ? state.user.id : 'dhyey';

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

  function closeTaskContextMenus() {
    document.querySelectorAll('.task-context-menu').forEach((m) => m.remove());
  }

  function openTaskContextMenu(taskId, triggerBtn) {
    const existing = triggerBtn.parentElement.querySelector('.task-context-menu');
    const wasSameOpen = Boolean(existing && existing.dataset.taskId === taskId);
    closeTaskContextMenus();
    if (wasSameOpen) return;

    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const menu = document.createElement('div');
    menu.className = 'task-context-menu';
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

    triggerBtn.parentElement.appendChild(menu);

    const dismissMenu = (e) => {
      if (!menu.contains(e.target) && !triggerBtn.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', dismissMenu);
      }
    };
    setTimeout(() => document.addEventListener('click', dismissMenu), 10);
  }

  function resetTaskModalForm() {
    state.editingTaskId = null;
    const modal = document.getElementById('modal-task');
    if (!modal) return;
    const heading = modal.querySelector('.modal-title');
    const submitBtn = document.getElementById('btn-save-task');
    const titleInput = document.getElementById('task-title-input');
    const descInput = document.getElementById('task-description-input');
    const catSelect = document.getElementById('task-category-select');
    const prioSelect = document.getElementById('task-priority-select');
    const assignSelect = document.getElementById('task-assign-select');

    if (heading) heading.textContent = 'New Task';
    if (submitBtn) submitBtn.textContent = 'Create Task';
    if (titleInput) titleInput.value = '';
    if (descInput) descInput.value = '';
    if (catSelect) catSelect.value = 'work';
    if (prioSelect) prioSelect.value = 'medium';
    if (assignSelect) {
      assignSelect.querySelectorAll('option[data-temp-assignee="1"]').forEach((opt) => opt.remove());
      assignSelect.value = '';
    }
  }

  function openEditTaskModal(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    resetTaskModalForm();
    state.editingTaskId = taskId;

    const modal = document.getElementById('modal-task');
    const heading = modal ? modal.querySelector('.modal-title') : null;
    const submitBtn = document.getElementById('btn-save-task');
    const titleInput = document.getElementById('task-title-input');
    const descInput = document.getElementById('task-description-input');
    const catSelect = document.getElementById('task-category-select');
    const prioSelect = document.getElementById('task-priority-select');
    const assignSelect = document.getElementById('task-assign-select');

    if (heading) heading.textContent = 'Edit Task';
    if (submitBtn) submitBtn.textContent = 'Save Changes';
    if (titleInput) titleInput.value = task.title || '';
    if (descInput) descInput.value = task.description || '';
    if (catSelect) catSelect.value = (task.category || 'work').toLowerCase();
    if (prioSelect) prioSelect.value = (task.priority || 'medium').toLowerCase();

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

    openModal('modal-task');
  }

  function toggleTask(id) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    task.is_completed = !task.is_completed;
    playSound('check');
    saveStorage(STORAGE_KEY_TASKS, state.tasks);
    renderTasks();
    showToast(task.is_completed ? 'Task completed! 🎉' : 'Task marked pending', 'success');

    syncTaskToggleToCloud(task);
  }

  async function deleteTaskFromCloud(id) {
    if (SAMPLE_TASK_IDS.has(id)) return;
    const base = getBackendBaseUrl();
    try {
      let key = await ensureApiKey();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      let res = await fetch(`${base}/api/tasks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${key}`,
          'Accept': 'application/json'
        },
        signal: controller.signal
      }).catch(() => null);
      clearTimeout(timer);

      if (res && res.status === 401) {
        key = await ensureApiKey(true);
        await fetch(`${base}/api/tasks/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${key}`,
            'Accept': 'application/json'
          }
        }).catch(() => {});
      }
    } catch (e) {
      console.warn('Offline delete fallback:', e);
    }
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    saveStorage(STORAGE_KEY_TASKS, state.tasks);
    renderTasks();
    showToast('Task removed', 'info');

    deleteTaskFromCloud(id);
  }

  function addTask(title, category, priority, assignedToUserId, assignedToUsername, description = '') {
    const myUsername = (state.user && state.user.username) ? state.user.username : 'dhyey';
    const myUserId = (state.user && state.user.id) ? state.user.id : 'dhyey';
    const cleanDescription = description && description.trim() ? description.trim() : null;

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
      due_at: new Date().toISOString(),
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

  function updateTask(id, updates) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;

    const myUsername = (state.user && state.user.username) ? state.user.username : 'dhyey';
    const myUserId = (state.user && state.user.id) ? state.user.id : 'dhyey';
    const cleanDescription = updates.description && updates.description.trim() ? updates.description.trim() : null;

    task.title = updates.title.trim();
    task.description = cleanDescription;
    task.category = updates.category || 'work';
    task.priority = updates.priority || 'medium';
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

  // --- Reminders & Monthly Calendar Engine ---
  function formatReminderTime(timeStr) {
    if (!timeStr || !timeStr.includes(':')) return timeStr || '9:00 AM';
    const [hStr, mStr] = timeStr.split(':');
    let h = parseInt(hStr, 10);
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${mStr} ${ampm}`;
  }

  function renderRemindersCalendar() {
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

  function openReminderModal(remId = null) {
    const modalTitle = document.getElementById('reminder-modal-title');
    const titleInput = document.getElementById('reminder-title-input');
    const timeInput = document.getElementById('reminder-time-input');
    const recSelect = document.getElementById('reminder-recurring-select');
    const saveBtn = document.getElementById('btn-save-reminder');
    const delBtn = document.getElementById('btn-delete-reminder-modal');

    state.editingReminderId = remId;
    if (remId) {
      const rem = state.reminders.find((r) => r.id === remId);
      if (rem) {
        if (modalTitle) modalTitle.textContent = 'Edit Reminder';
        if (titleInput) titleInput.value = rem.title || '';
        if (timeInput) timeInput.value = rem.time || '09:00';
        if (recSelect) recSelect.value = ['daily', 'weekly', 'once'].includes((rem.recurrence || '').toLowerCase()) ? rem.recurrence.toLowerCase() : 'daily';
        if (saveBtn) saveBtn.textContent = 'Save Changes';
        if (delBtn) delBtn.classList.remove('hidden');
      }
    } else {
      if (modalTitle) modalTitle.textContent = 'New Reminder';
      if (titleInput) titleInput.value = '';
      if (timeInput) timeInput.value = '09:00';
      if (recSelect) recSelect.value = 'daily';
      if (saveBtn) saveBtn.textContent = 'Create Reminder';
      if (delBtn) delBtn.classList.add('hidden');
    }
    openModal('modal-reminder');
  }

  function renderReminders() {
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
        <div class="empty-state">
          <div class="empty-state-icon">🔔</div>
          <p>No reminders found. Tap + Add reminder to set one!</p>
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

  function addReminder(title, time, recurrence) {
    if (state.editingReminderId) {
      const rem = state.reminders.find((r) => r.id === state.editingReminderId);
      if (rem) {
        rem.title = title.trim();
        rem.time = time;
        rem.recurrence = recurrence;
        saveStorage(STORAGE_KEY_REMINDERS, state.reminders);
        state.editingReminderId = null;
        renderReminders();
        showToast('Reminder updated!', 'success');
        return;
      }
    }
    const newReminder = {
      id: 'r_' + Date.now(),
      title: title.trim(),
      time,
      recurrence,
      is_enabled: true
    };
    state.reminders.push(newReminder);
    saveStorage(STORAGE_KEY_REMINDERS, state.reminders);
    state.editingReminderId = null;
    renderReminders();
    showToast('Reminder scheduled!', 'success');
  }

  // --- Cloud Sync Helpers ---
  async function testBackendPing() {
    const urlInput = document.getElementById('setting-backend-url');
    const resultEl = document.getElementById('backend-ping-result');
    if (!resultEl) return;

    const base = urlInput ? urlInput.value.trim() : state.prefs.backendUrl;
    resultEl.textContent = 'Pinging backend...';
    resultEl.style.color = '#FBBF24';

    const start = performance.now();
    try {
      const res = await fetch(`${base}/health`, { method: 'GET', cache: 'no-store' });
      const latency = Math.round(performance.now() - start);

      if (res.ok) {
        const json = await res.json();
        resultEl.textContent = `✅ Connected to ${json.service || 'Synvy API'} (${latency} ms)`;
        resultEl.style.color = '#34D399';
        updateConnectionStatus(true);
      } else {
        resultEl.textContent = `⚠️ Server returned HTTP ${res.status}`;
        resultEl.style.color = '#F87171';
      }
    } catch (err) {
      resultEl.textContent = `❌ Could not reach server (${err.message})`;
      resultEl.style.color = '#F87171';
      updateConnectionStatus(false);
    }
  }

  function updateConnectionStatus(connected) {
    const pill = document.getElementById('connection-pill');
    const text = document.getElementById('connection-text');
    if (!pill || !text) return;

    if (connected) {
      pill.classList.remove('offline');
      text.textContent = 'Cloud Active';
    } else {
      pill.classList.add('offline');
      text.textContent = 'Local Mode';
    }
  }

  let currentApiKey = localStorage.getItem(STORAGE_KEY_API_KEY) || '';

  function updateApiKeyUI(key) {
    const input = document.getElementById('setting-webhook-api-key');
    if (input) {
      input.value = key;
    }
  }

  async function ensureApiKey(forceRefresh = false) {
    const base = getBackendBaseUrl();
    if (state.token) {
      updateApiKeyUI(state.token);
      return state.token;
    }
    if (!forceRefresh && currentApiKey && currentApiKey !== 'synvy-siri-master-key' && currentApiKey !== 'luphonix-siri-master-key') {
      updateApiKeyUI(currentApiKey);
      return currentApiKey;
    }

    try {
      const res = await fetch(`${base}/api/auth/webhook-key`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.apiKey) {
          currentApiKey = data.apiKey;
          localStorage.setItem(STORAGE_KEY_API_KEY, currentApiKey);
          updateApiKeyUI(currentApiKey);
          return currentApiKey;
        }
      }
    } catch (e) {
      console.warn('Could not fetch webhook key from cloud:', e);
    }

    if (!currentApiKey) {
      currentApiKey = 'synvy-siri-master-key';
      localStorage.setItem(STORAGE_KEY_API_KEY, currentApiKey);
    }
    updateApiKeyUI(currentApiKey);
    return currentApiKey;
  }

  async function syncWaterToCloud(log) {
    const base = getBackendBaseUrl();
    try {
      let key = await ensureApiKey();
      let res = await fetch(`${base}/api/hydration`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({ amount_ml: log.amount_ml, logged_at: log.timestamp })
      });
      if (res.status === 401) {
        key = await ensureApiKey(true);
        await fetch(`${base}/api/hydration`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${key}`
          },
          body: JSON.stringify({ amount_ml: log.amount_ml, logged_at: log.timestamp })
        });
      }
    } catch (e) {
      // Offline fallback silent catch
    }
  }

  // --- Cloud Hydration Fetch Engine ---
  async function fetchWaterFromCloud() {
    const base = getBackendBaseUrl();
    try {
      let key = await ensureApiKey();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      let res = await fetch(`${base}/api/hydration/today?format=json`, {
        headers: {
          'Authorization': `Bearer ${key}`,
          'Accept': 'application/json'
        },
        signal: controller.signal
      }).catch(() => null);
      clearTimeout(timeoutId);

      if (res && res.status === 401) {
        key = await ensureApiKey(true);
        res = await fetch(`${base}/api/hydration/today?format=json`, {
          headers: {
            'Authorization': `Bearer ${key}`,
            'Accept': 'application/json'
          }
        }).catch(() => null);
      }

      if (res && res.ok) {
        const body = await res.json().catch(() => null);
        if (body && body.success && body.data) {
          const cloudLogs = Array.isArray(body.data.logs) ? body.data.logs : [];
          const today = new Date().toDateString();

          if (body.data.daily_goal_ml && body.data.daily_goal_ml > 0) {
            state.prefs.dailyWaterGoal = body.data.daily_goal_ml;
            saveStorage(STORAGE_KEY_PREFS, state.prefs);
          }

          const pastDaysLogs = (state.waterLogs || []).filter(
            (l) => new Date(l.timestamp || l.logged_at).toDateString() !== today
          );

          const formattedCloudToday = cloudLogs.map((l) => ({
            id: l.id,
            amount_ml: Number(l.amount_ml),
            timestamp: l.logged_at || l.timestamp || new Date().toISOString()
          }));

          if (formattedCloudToday.length > 0) {
            state.waterLogs = [...formattedCloudToday, ...pastDaysLogs];
            saveStorage(STORAGE_KEY_WATER, state.waterLogs);
            updateHydrationRings();
          } else if (state.waterLogs && state.waterLogs.length > 0) {
            const todayLocal = state.waterLogs.filter(
              (l) => new Date(l.timestamp).toDateString() === today
            );
            for (const log of todayLocal) {
              syncWaterToCloud(log).catch(() => {});
            }
            updateHydrationRings();
          } else {
            updateHydrationRings();
          }
        }
      }
    } catch (e) {
      console.warn('Could not fetch water from cloud:', e);
    }
  }

  async function syncTaskToggleToCloud(task) {
    if (SAMPLE_TASK_IDS.has(task.id)) return;
    const base = getBackendBaseUrl();
    try {
      const key = await ensureApiKey();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);

      // Fast toggle via GET /api/tasks/toggle?id=... (works unconditionally without body hang)
      const res = await fetch(`${base}/api/tasks/toggle?id=${encodeURIComponent(task.id)}&apiKey=${encodeURIComponent(key)}`, {
        signal: controller.signal
      }).catch(() => null);
      clearTimeout(timer);

      if (!res || !res.ok) {
        // Fallback to query param on PATCH
        await fetch(`${base}/api/tasks/${encodeURIComponent(task.id)}?is_completed=${task.is_completed}&apiKey=${encodeURIComponent(key)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${key}`
          },
          body: JSON.stringify({ is_completed: Boolean(task.is_completed) })
        }).catch(() => {});
      }
    } catch (e) {
      console.warn('Task toggle sync fallback:', e);
    }
  }

  async function syncTaskUpdateToCloud(task) {
    if (SAMPLE_TASK_IDS.has(task.id)) return;
    const base = getBackendBaseUrl();
    try {
      let key = await ensureApiKey();
      const payload = {
        title: task.title,
        description: task.description ?? null,
        category: task.category || 'work',
        priority: task.priority || 'medium',
        assigned_to_user_id: task.assigned_to_user_id ?? null,
        assigned_to_username: task.assigned_to_username ?? null
      };

      const sendPatch = (authKey) => fetch(`${base}/api/tasks/${encodeURIComponent(task.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authKey}`
        },
        body: JSON.stringify(payload)
      }).catch(() => null);

      let res = await sendPatch(key);
      if (res && res.status === 401) {
        key = await ensureApiKey(true);
        res = await sendPatch(key);
      }

      if (res && res.status === 404) {
        await syncTaskToCloud(task);
        return;
      }

      if (res && res.ok) {
        task._needsCloudSync = false;
        task._isSynced = true;
        saveStorage(STORAGE_KEY_TASKS, state.tasks);
      }
    } catch (e) {
      console.warn('Task update sync fallback:', e);
    }
  }

  async function syncTaskToCloud(task) {
    if (SAMPLE_TASK_IDS.has(task.id)) return;
    const base = getBackendBaseUrl();
    try {
      let key = await ensureApiKey();

      // Upsert using POST /api/tasks preserving task.id so no duplicates are created
      const payload = {
        id: task.id,
        title: task.title,
        description: task.description || null,
        category: task.category || 'work',
        priority: task.priority || 'medium',
        is_completed: Boolean(task.is_completed),
        assigned_to_user_id: task.assigned_to_user_id || undefined,
        assigned_to_username: task.assigned_to_username || undefined,
        due_at: task.due_at || new Date().toISOString()
      };

      const res = await fetch(`${base}/api/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify(payload)
      }).catch(() => null);

      if (res && res.ok) {
        task._needsCloudSync = false;
        task._isSynced = true;
        saveStorage(STORAGE_KEY_TASKS, state.tasks);
      }
    } catch (e) {
      console.warn('Offline task fallback:', e);
    }
  }

  async function syncAllWithCloud(showToastFeedback = false) {
    const base = getBackendBaseUrl();
    try {
      let key = await ensureApiKey();

      // 1. Pull cloud tasks down FIRST so UI immediately reflects cloud state
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      let res = await fetch(`${base}/api/tasks?filter=all`, {
        headers: {
          'Authorization': `Bearer ${key}`,
          'Accept': 'application/json'
        },
        signal: controller.signal
      }).catch(e => {
        console.warn('Cloud tasks fetch network error:', e);
        return null;
      });
      clearTimeout(timeoutId);

      if (res && res.status === 401) {
        key = await ensureApiKey(true);
        res = await fetch(`${base}/api/tasks?filter=all`, {
          headers: {
            'Authorization': `Bearer ${key}`,
            'Accept': 'application/json'
          }
        }).catch(() => null);
      }

      if (res && res.ok) {
        const body = await res.json().catch(() => null);
        if (body && Array.isArray(body.data)) {
          const cloudTasks = body.data.map(t => ({
            ...t,
            is_completed: Boolean(t.is_completed),
            _isSynced: true,
            _needsCloudSync: false
          }));

          // When cloud returns real data, dismiss sample placeholder tasks!
          // Only keep genuine local tasks (created offline) that are marked as needing cloud push
          const cloudIds = new Set(cloudTasks.map(t => t.id));
          const unsyncedLocal = (state.tasks || []).filter(
            t => !SAMPLE_TASK_IDS.has(t.id) && !cloudIds.has(t.id) && t._needsCloudSync === true
          );

          state.tasks = [...cloudTasks, ...unsyncedLocal];
          saveStorage(STORAGE_KEY_TASKS, state.tasks);
          renderTasks();
          updateConnectionStatus(true);
          if (showToastFeedback) {
            showToast(`Synced ${state.tasks.length} tasks with Siri Cloud! ☁️`, 'success');
          }
        }
      }

      // 2. ONLY push genuinely un-synced offline tasks - NEVER re-push tasks fetched from the server!
      const pendingPush = (state.tasks || []).filter(
        t => !SAMPLE_TASK_IDS.has(t.id) && t._needsCloudSync === true
      );
      for (const t of pendingPush) {
        syncTaskToCloud(t).catch(() => {});
      }

      // 3. Fetch friends list
      fetchFriendsFromCloud().catch(() => {});

      // 4. Fetch water logs from cloud (Siri & webhook sync)
      fetchWaterFromCloud().catch(() => {});
    } catch (e) {
      console.warn('Cloud sync error:', e);
    }
  }

  // --- Authentication Engine (Sign In & Sign Up) ---
  function updateAuthUI() {
    const userAuthPill = document.getElementById('user-auth-pill');
    const nameSpan = document.getElementById('user-display-name');
    const avatarIcon = document.getElementById('user-avatar-icon');
    const accountName = document.getElementById('account-name-val');
    const accountEmail = document.getElementById('account-email-val');
    const accountId = document.getElementById('account-id-val');
    const accountAvatarChar = document.getElementById('account-avatar-char');
    const myHandleEl = document.getElementById('my-unique-handle');
    const accountHandleEl = document.getElementById('account-handle-val');
    const username = (state.user && state.user.username) ? state.user.username : 'dhyey';

    if (myHandleEl) myHandleEl.textContent = `@${username}`;
    if (accountHandleEl) accountHandleEl.textContent = `@${username}`;

    if (state.user && state.token) {
      if (userAuthPill) userAuthPill.classList.add('logged-in');
      const initial = (state.user.name || state.user.email || 'U').charAt(0).toUpperCase();
      if (nameSpan) nameSpan.textContent = state.user.name ? state.user.name.split(' ')[0] : 'Account';
      if (avatarIcon) avatarIcon.textContent = initial;
      if (accountName) accountName.textContent = state.user.name || 'Synvy User';
      if (accountEmail) accountEmail.textContent = state.user.email || '';
      if (accountId) accountId.textContent = state.user.id || '';
      if (accountAvatarChar) accountAvatarChar.textContent = initial;
    } else {
      if (userAuthPill) userAuthPill.classList.remove('logged-in');
      if (nameSpan) nameSpan.textContent = 'Sign In';
      if (avatarIcon) avatarIcon.innerHTML = '<i class="fa-solid fa-user" aria-hidden="true"></i>';
      if (accountName) accountName.textContent = 'Guest / Siri Default';
      if (accountEmail) accountEmail.textContent = 'user@synvy.local';
      if (accountId) accountId.textContent = 'user_siri_default';
      if (accountAvatarChar) accountAvatarChar.textContent = 'G';
    }
  }

  async function loginUser(email, password) {
    const base = getBackendBaseUrl();
    const errorDiv = document.getElementById('auth-error-msg');
    const errorText = document.getElementById('auth-error-text');
    const submitBtn = document.getElementById('btn-submit-login');
    const btnText = submitBtn?.querySelector('.btn-text');
    const btnSpinner = submitBtn?.querySelector('.btn-spinner');

    if (errorDiv) errorDiv.style.display = 'none';
    if (submitBtn) submitBtn.disabled = true;
    if (btnText) btnText.textContent = 'Signing in...';
    else if (submitBtn) submitBtn.textContent = 'Signing in...';
    if (btnSpinner) btnSpinner.classList.remove('hidden');

    const controller = new AbortController();
    const timeoutTimer = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        signal: controller.signal,
      });
      clearTimeout(timeoutTimer);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Invalid email or password. Please try again.');
      }

      state.token = data.data.token;
      state.user = data.data.user;
      saveStorage(STORAGE_KEY_AUTH_TOKEN, state.token);
      saveStorage(STORAGE_KEY_AUTH_USER, state.user);
      updateAuthUI();
      closeAllModals();
      showToast(`Welcome back, ${state.user.name || 'User'}! 🎉`, 'success');

      // Refresh cloud data for logged-in user
      currentApiKey = state.token;
      localStorage.setItem(STORAGE_KEY_API_KEY, currentApiKey);
      updateApiKeyUI(currentApiKey);
      syncAllWithCloud(true);
      fetchWaterFromCloud();
    } catch (err) {
      clearTimeout(timeoutTimer);
      const msg = err.name === 'AbortError' ? 'Server timed out. Please try again.' : (err.message || 'Login failed.');
      if (errorText) errorText.textContent = msg;
      else if (errorDiv) errorDiv.textContent = msg;
      if (errorDiv) errorDiv.style.display = 'flex';
      showToast(msg, 'error');
    } finally {
      clearTimeout(timeoutTimer);
      if (submitBtn) submitBtn.disabled = false;
      if (btnText) btnText.textContent = 'Sign In to Synvy';
      else if (submitBtn) submitBtn.textContent = 'Sign In to Synvy';
      if (btnSpinner) btnSpinner.classList.add('hidden');
    }
  }

  async function registerUser(name, email, password, username) {
    const base = getBackendBaseUrl();
    const errorDiv = document.getElementById('auth-error-msg');
    const errorText = document.getElementById('auth-error-text');
    const submitBtn = document.getElementById('btn-submit-signup');
    const btnText = submitBtn?.querySelector('.btn-text');
    const btnSpinner = submitBtn?.querySelector('.btn-spinner');

    if (errorDiv) errorDiv.style.display = 'none';
    if (submitBtn) submitBtn.disabled = true;
    if (btnText) btnText.textContent = 'Creating account...';
    else if (submitBtn) submitBtn.textContent = 'Creating account...';
    if (btnSpinner) btnSpinner.classList.remove('hidden');

    const controller = new AbortController();
    const timeoutTimer = setTimeout(() => controller.abort(), 15000);

    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const res = await fetch(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, username: username || undefined, timezone }),
        signal: controller.signal,
      });
      clearTimeout(timeoutTimer);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || (data.details ? data.details[0].message : 'Registration failed.'));
      }

      state.token = data.data.token;
      state.user = data.data.user;
      saveStorage(STORAGE_KEY_AUTH_TOKEN, state.token);
      saveStorage(STORAGE_KEY_AUTH_USER, state.user);
      updateAuthUI();
      closeAllModals();
      showToast(`Account created! Welcome, ${state.user.name}! 🚀`, 'success');

      // Refresh cloud data
      syncAllWithCloud(true);
    } catch (err) {
      clearTimeout(timeoutTimer);
      const msg = err.name === 'AbortError' ? 'Server timed out. Please try again.' : (err.message || 'Registration failed.');
      if (errorText) errorText.textContent = msg;
      else if (errorDiv) errorDiv.textContent = msg;
      if (errorDiv) errorDiv.style.display = 'flex';
      showToast(msg, 'error');
    } finally {
      clearTimeout(timeoutTimer);
      if (submitBtn) submitBtn.disabled = false;
      if (btnText) btnText.textContent = 'Create My Account';
      else if (submitBtn) submitBtn.textContent = 'Create My Account';
      if (btnSpinner) btnSpinner.classList.add('hidden');
    }
  }

  function logoutUser() {
    state.token = null;
    state.user = null;
    localStorage.removeItem(STORAGE_KEY_AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEY_AUTH_USER);
    updateAuthUI();
    closeAllModals();
    showToast('Signed out of Synvy', 'info');
    ensureApiKey(true);
    syncAllWithCloud();
  }

  // ==========================================================================
  // --- Complete Notes Engine (Matching Screenshot Design & Color Palette) ---
  // ==========================================================================

  const CATEGORY_COLORS = {
    Personal: '#EC4899',
    Study: '#8B5CF6',
    Work: '#3B82F6',
    Ideas: '#06B6D4',
    Health: '#10B981'
  };

  function getNoteIconAndColor(note) {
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

  function formatNoteDate(dateStr, fallbackStr) {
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

  function formatNoteCardDate(dateStr, fullYear = false) {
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

  function renderNotes() {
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

  function showNotesListView() {
    const listSub = document.getElementById('notes-subview-list');
    const editorSub = document.getElementById('notes-subview-editor');
    if (listSub) listSub.classList.remove('hidden');
    if (editorSub) editorSub.classList.add('hidden');
    stopVoiceDictation();
    state.editingNoteId = null;
  }

  function openNoteEditor(noteId = null) {
    playSound('click');
    const listSub = document.getElementById('notes-subview-list');
    const editorSub = document.getElementById('notes-subview-editor');
    if (listSub) listSub.classList.add('hidden');
    if (editorSub) editorSub.classList.remove('hidden');

    state.editingNoteId = noteId;
    const headingEl = document.getElementById('note-editor-heading');
    const titleInput = document.getElementById('note-title-input');
    const contentInput = document.getElementById('note-content-input');
    const pinCheck = document.getElementById('note-pin-checkbox');
    const deleteBtn = document.getElementById('btn-note-delete');

    if (noteId) {
      const note = state.notes.find((n) => n.id === noteId);
      if (note) {
        if (headingEl) headingEl.textContent = 'Edit Note';
        if (titleInput) titleInput.value = note.title || '';
        if (contentInput) contentInput.value = note.content || '';
        if (pinCheck) pinCheck.checked = Boolean(note.is_pinned);
        state.editorTags = Array.isArray(note.tags) ? [...note.tags] : [];
        setEditorCategory(note.category || 'Personal');
        if (deleteBtn) deleteBtn.classList.remove('hidden');
      }
    } else {
      if (headingEl) headingEl.textContent = 'New Note';
      if (titleInput) titleInput.value = '';
      if (contentInput) contentInput.value = '';
      if (pinCheck) pinCheck.checked = false;
      state.editorTags = [];
      setEditorCategory('Personal');
      if (deleteBtn) deleteBtn.classList.add('hidden');
    }

    renderEditorTags();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (titleInput && !noteId) {
      setTimeout(() => titleInput.focus(), 150);
    }
  }

  function setEditorCategory(catName) {
    state.selectedCategory = catName;
    const color = CATEGORY_COLORS[catName] || '#EC4899';
    state.selectedCategoryColor = color;

    const nameEl = document.getElementById('category-selected-name');
    const dotEl = document.getElementById('category-color-dot');
    if (nameEl) nameEl.textContent = catName;
    if (dotEl) dotEl.style.background = color;

    const dropdown = document.getElementById('category-dropdown-menu');
    if (dropdown) dropdown.classList.add('hidden');
  }

  function renderEditorTags() {
    const wrap = document.getElementById('editor-tags-chips');
    if (!wrap) return;
    wrap.innerHTML = state.editorTags.map((tag, idx) => {
      const cleanTag = tag.startsWith('#') ? tag : `#${tag}`;
      return `
        <span class="editor-tag-chip">
          ${escapeHTML(cleanTag)}
          <i class="fa-solid fa-xmark editor-tag-remove" data-remove-tag="${idx}"></i>
        </span>
      `;
    }).join('');

    wrap.querySelectorAll('.editor-tag-remove').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.removeTag, 10);
        state.editorTags.splice(idx, 1);
        renderEditorTags();
      });
    });
  }

  function addEditorTag(rawTag) {
    if (!rawTag) return;
    let clean = rawTag.trim().replace(/^#+/, '');
    if (!clean) return;
    clean = `#${clean}`;
    if (!state.editorTags.includes(clean)) {
      state.editorTags.push(clean);
      renderEditorTags();
    }
    const input = document.getElementById('note-tag-add-input');
    if (input) input.value = '';
  }

  async function saveCurrentNote() {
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

  async function deleteCurrentNote(noteId = null) {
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

  async function togglePinNote(noteId) {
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

  function duplicateNote(noteId) {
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

  function openNoteContextMenu(noteId, triggerBtn) {
    const note = state.notes.find((n) => n.id === noteId);
    if (!note) return;

    document.querySelectorAll('.notes-context-menu').forEach((m) => m.remove());

    const menu = document.createElement('div');
    menu.className = 'task-context-menu notes-context-menu';
    menu.style.top = '34px';
    menu.style.right = '8px';

    menu.innerHTML = `
      <button type="button" class="task-ctx-item" data-action="edit"><i class="fa-solid fa-pen"></i> Edit</button>
      <button type="button" class="task-ctx-item" data-action="pin"><i class="fa-solid fa-thumbtack"></i> ${note.is_pinned ? 'Unpin' : 'Pin to Top'}</button>
      <button type="button" class="task-ctx-item" data-action="duplicate"><i class="fa-regular fa-copy"></i> Duplicate</button>
      <button type="button" class="task-ctx-item danger" data-action="delete"><i class="fa-solid fa-trash-can"></i> Delete</button>
    `;

    menu.querySelectorAll('.task-ctx-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.remove();
        const action = item.dataset.action;
        if (action === 'edit') openNoteEditor(noteId);
        else if (action === 'pin') togglePinNote(noteId);
        else if (action === 'duplicate') duplicateNote(noteId);
        else if (action === 'delete') deleteCurrentNote(noteId);
      });
    });

    triggerBtn.parentElement.appendChild(menu);

    const dismissMenu = (e) => {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', dismissMenu);
      }
    };
    setTimeout(() => document.addEventListener('click', dismissMenu), 10);
  }

  async function syncNoteToCloud(note, isEditing) {
    const base = getBackendBaseUrl();
    try {
      const url = isEditing ? `${base}/api/notes/${note.id}` : `${base}/api/notes`;
      const method = isEditing ? 'PUT' : 'POST';
      await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(note)
      });
    } catch (e) {
      /* offline */
    }
  }

  async function fetchNotesFromCloud() {
    const base = getBackendBaseUrl();
    try {
      const res = await fetch(`${base}/api/notes`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          const cloudIds = new Set(data.data.map((n) => n.id));
          const localOnly = state.notes.filter((n) => !cloudIds.has(n.id));
          state.notes = [...data.data, ...localOnly];
          saveStorage(STORAGE_KEY_NOTES, state.notes);
          renderNotes();
        }
      }
    } catch (e) {
      /* offline */
    }
  }

  function applyFormatting(format) {
    const textarea = document.getElementById('note-content-input');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = textarea.value.substring(start, end);
    const before = textarea.value.substring(0, start);
    const after = textarea.value.substring(end);

    let replacement = '';
    let newCursorPos = end;

    switch (format) {
      case 'bold':
        replacement = `**${selected || 'bold text'}**`;
        newCursorPos = selected ? end + 4 : start + 2;
        break;
      case 'italic':
        replacement = `*${selected || 'italic text'}*`;
        newCursorPos = selected ? end + 2 : start + 1;
        break;
      case 'underline':
        replacement = `<u>${selected || 'underlined text'}</u>`;
        newCursorPos = selected ? end + 7 : start + 3;
        break;
      case 'bullet':
        replacement = before.endsWith('\n') || before === '' ? `- ${selected || 'Bullet item'}` : `\n- ${selected || 'Bullet item'}`;
        break;
      case 'checklist':
        replacement = before.endsWith('\n') || before === '' ? `- [ ] ${selected || 'Task item'}` : `\n- [ ] ${selected || 'Task item'}`;
        break;
      case 'link':
        replacement = `[${selected || 'link title'}](https://)`;
        break;
      case 'image':
        replacement = `![${selected || 'image description'}](https://)`;
        break;
      default:
        return;
    }

    textarea.value = before + replacement + after;
    textarea.focus();
    textarea.setSelectionRange(newCursorPos, newCursorPos);
  }

  let speechRecognitionObj = null;

  function toggleVoiceDictation() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Voice dictation is not supported by your browser', 'info');
      return;
    }

    const voiceBtn = document.getElementById('btn-note-voice');
    const banner = document.getElementById('voice-dictate-banner');
    const contentInput = document.getElementById('note-content-input');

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
        if (transcript && contentInput) {
          const val = contentInput.value;
          contentInput.value = val ? `${val.trimEnd()} ${transcript.trim()}` : transcript.trim();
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

  function stopVoiceDictation() {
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

  function setupNotesEventListeners() {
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

    const voiceBtn = document.getElementById('btn-note-voice');
    if (voiceBtn) voiceBtn.addEventListener('click', toggleVoiceDictation);

    const stopVoiceBtn = document.getElementById('btn-stop-voice');
    if (stopVoiceBtn) stopVoiceBtn.addEventListener('click', stopVoiceDictation);

    const tagInput = document.getElementById('note-tag-add-input');
    const addTagBtn = document.getElementById('btn-add-tag-chip');
    if (tagInput) {
      tagInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          addEditorTag(tagInput.value);
        }
      });
    }
    if (addTagBtn && tagInput) {
      addTagBtn.addEventListener('click', () => {
        addEditorTag(tagInput.value);
      });
    }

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

  // --- Connected Devices & Live Request Feed Engine ---
  async function fetchDevicesAndRequests() {
    const base = getBackendBaseUrl();
    try {
      const [devRes, reqRes] = await Promise.all([
        fetch(`${base}/api/devices`).catch(() => null),
        fetch(`${base}/api/devices/requests?filter=${state.currentReqFilter || 'all'}`).catch(() => null)
      ]);

      if (devRes && devRes.ok) {
        const devData = await devRes.json();
        renderDevices(devData.devices || [], devData.currentDevice);
        const onlineCountEl = document.getElementById('stat-devices-online');
        if (onlineCountEl && devData.stats) {
          onlineCountEl.textContent = devData.stats.onlineCount || 1;
        }
      }

      if (reqRes && reqRes.ok) {
        const reqData = await reqRes.json();
        renderRequests(reqData.requests || [], reqData.stats);
        const totalReqEl = document.getElementById('stat-requests-total');
        if (totalReqEl && reqData.stats) {
          totalReqEl.textContent = reqData.stats.totalLogs || 0;
        }
      }

      const dbTasksEl = document.getElementById('stat-db-tasks-count');
      if (dbTasksEl) {
        dbTasksEl.textContent = state.tasks ? state.tasks.length : '--';
      }
    } catch (e) {
      console.warn('Devices fetch error:', e);
    }
  }

  function renderDevices(devices, currentDevice) {
    const container = document.getElementById('devices-list-container');
    if (!container) return;

    if (!devices || devices.length === 0) {
      const curr = currentDevice || { name: 'Web Browser Client', ip: '127.0.0.1', type: 'desktop' };
      devices = [{
        id: 'curr_dev',
        name: curr.name,
        type: curr.type,
        ip: curr.ip,
        status: 'online',
        lastSeen: new Date().toISOString(),
        requestCount: 1,
        lastEndpoint: 'GET /api/devices'
      }];
    }

    container.innerHTML = devices.map(dev => {
      const isOnline = dev.status === 'online';
      const statusClass = isOnline ? 'device-badge-active' : 'device-badge-idle';
      const statusText = isOnline ? '● Online' : '○ Idle';
      const isCurrent = currentDevice && (dev.ip === currentDevice.ip || dev.name === currentDevice.name);

      let icon = '📱';
      if (dev.type === 'desktop') icon = '💻';
      else if (dev.type === 'siri') icon = '🎙️';
      else if (dev.type === 'terminal') icon = '⚡';

      const timeAgo = formatTimeAgo(dev.lastSeen);

      return `
        <div class="device-card">
          <div class="device-card-header">
            <div style="display: flex; align-items: center;">
              <div class="device-icon-wrap">${icon}</div>
              <div class="device-details">
                <div class="device-title">
                  ${escapeHTML(dev.name)}
                  ${isCurrent ? '<span class="device-badge-current" style="margin-left: 6px;">This Device</span>' : ''}
                </div>
                <div class="device-subtitle">IP: <code>${escapeHTML(dev.ip)}</code></div>
              </div>
            </div>
            <span class="${statusClass}">${statusText}</span>
          </div>
          <div class="device-meta-row">
            <span>Last Activity: <strong>${timeAgo}</strong></span>
            <span>Requests: <strong>${dev.requestCount || 1}</strong></span>
            <span>Endpoint: <code>${escapeHTML(dev.lastEndpoint || 'Active')}</code></span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderRequests(requests, stats) {
    const container = document.getElementById('requests-feed-container');
    if (!container) return;

    if (!requests || requests.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 30px 10px; color: var(--text-sub);">
          <div style="font-size: 24px; margin-bottom: 6px;">📡</div>
          <div>No requests matching this filter yet. Send a request or use Siri!</div>
        </div>
      `;
      return;
    }

    container.innerHTML = requests.map(req => {
      const isOk = req.status >= 200 && req.status < 300;
      const statusClass = isOk ? 'ok' : 'err';
      const isTaskAdd = req.isTaskAdd;

      let paramSummary = '';
      if (req.params && Object.keys(req.params).length > 0) {
        paramSummary = Object.entries(req.params)
          .map(([k, v]) => `${escapeHTML(k)}=<strong style="color: #38BDF8;">${escapeHTML(v)}</strong>`)
          .join('&nbsp; ');
      }

      return `
        <div class="request-row ${isTaskAdd ? 'task-add-row' : ''}">
          <div class="request-row-top">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span class="method-tag ${req.method}">${req.method}</span>
              <span class="status-tag ${statusClass}">${req.status}</span>
              <span class="action-pill-tag ${isTaskAdd ? 'task-warn' : ''}">${escapeHTML(req.actionTag)}</span>
            </div>
            <span style="font-family: monospace; font-size: 11px; color: var(--text-muted);">${req.timeStr || ''}</span>
          </div>
          <div class="request-path-text">${escapeHTML(req.path)}</div>
          <div class="request-meta-text">
            <span>Client: <strong style="color: #CBD5E1;">${escapeHTML(req.device)}</strong></span>
            <span>IP: <code>${escapeHTML(req.ip)}</code></span>
            ${req.durationMs ? `<span>${req.durationMs}ms</span>` : ''}
            ${paramSummary ? `<span>Params: ${paramSummary}</span>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function formatTimeAgo(isoString) {
    if (!isoString) return 'Just now';
    const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
    if (diff < 10) return 'Just now';
    if (diff < 60) return `${diff}s ago`;
    const mins = Math.floor(diff / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ago`;
  }

  async function deduplicateDbTasks() {
    const base = getBackendBaseUrl();
    showToast('Cleaning duplicate tasks in DB...', 'info');
    try {
      const res = await fetch(`${base}/api/devices/deduplicate-tasks`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast(data.message, 'success');
        syncAllWithCloud(true);
        fetchDevicesAndRequests();
      } else {
        showToast(data.error || 'Deduplication failed', 'error');
      }
    } catch (e) {
      showToast('Could not reach backend for cleanup', 'error');
    }
  }

  async function clearRequestLogs() {
    const base = getBackendBaseUrl();
    try {
      await fetch(`${base}/api/devices/requests`, { method: 'DELETE' });
      showToast('Request logs cleared', 'info');
      fetchDevicesAndRequests();
    } catch (e) {
      showToast('Failed to clear request logs', 'error');
    }
  }

  // --- Siri Shortcuts Copy Helpers ---
  function setupSiriCopyButtons() {
    const waterBtn = document.getElementById('btn-copy-siri-water');
    const tasksBtn = document.getElementById('btn-copy-siri-tasks');
    const completeBtn = document.getElementById('btn-copy-siri-complete');
    const addBtn = document.getElementById('btn-copy-siri-add');
    const assignBtn = document.getElementById('btn-copy-siri-assign');
    const assignedMeBtn = document.getElementById('btn-copy-siri-assigned-me');
    const hydrationTodayBtn = document.getElementById('btn-copy-siri-hydration-today');
    const quickReminderBtn = document.getElementById('btn-copy-siri-quick-reminder');
    const copyTokenBtn = document.getElementById('btn-copy-token');
    const refreshBtn = document.getElementById('btn-regenerate-token');

    const base = state.prefs.backendUrl || window.location.origin;

    const copyUrlWithFeedback = async (url, successMsg) => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
          showToast(successMsg, 'success');
        } else {
          prompt('Copy Webhook URL:', url);
        }
      } catch (err) {
        prompt('Copy Webhook URL:', url);
      }
    };

    // Water Amount Selector (Presets: 100ml, 200ml, 250ml, 500ml, or any custom x ml)
    let siriWaterAmount = 250;
    const phraseEl = document.getElementById('siri-water-phrase-text');
    const labelEl = document.getElementById('siri-water-selected-label');
    const btnAmtEl = document.getElementById('siri-water-btn-amt');
    const customInputEl = document.getElementById('siri-water-custom-input');
    const amtBtns = document.querySelectorAll('.siri-amt-btn');
    const dynamicWaterBtn = document.getElementById('btn-copy-siri-water-dynamic');

    function updateSiriWaterDisplay(amt) {
      siriWaterAmount = Math.max(1, Math.min(5000, parseInt(amt, 10) || 250));
      if (phraseEl) phraseEl.textContent = `"Hey Siri, log ${siriWaterAmount} ml in Synvy"`;
      if (labelEl) labelEl.textContent = `${siriWaterAmount} ml`;
      if (btnAmtEl) btnAmtEl.textContent = `${siriWaterAmount}ml`;
    }

    amtBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        amtBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (customInputEl) customInputEl.value = '';
        updateSiriWaterDisplay(btn.dataset.amt);
      });
    });

    if (customInputEl) {
      customInputEl.addEventListener('input', () => {
        const val = parseInt(customInputEl.value, 10);
        if (val && val > 0) {
          amtBtns.forEach((b) => b.classList.remove('active'));
          updateSiriWaterDisplay(val);
        }
      });
    }

    if (waterBtn) {
      waterBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        const url = `${base}/api/hydration?amount=${siriWaterAmount}&format=text&apiKey=${encodeURIComponent(key)}`;
        await copyUrlWithFeedback(url, `Copied Water Webhook URL for ${siriWaterAmount} ml!`);
      });
    }

    if (dynamicWaterBtn) {
      dynamicWaterBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        const dynamicUrl = `${base}/api/hydration?amount=[Provided Input]&format=text&apiKey=${encodeURIComponent(key)}`;
        await copyUrlWithFeedback(dynamicUrl, 'Copied! In Shortcuts: use the [Provided Input] variable (from "Ask for Number") after amount=');
      });
    }

    if (tasksBtn) {
      tasksBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        const url = `${base}/api/tasks?filter=today&format=text&apiKey=${encodeURIComponent(key)}`;
        await copyUrlWithFeedback(url, 'Copied Today\'s Tasks Webhook URL (with API key)!');
      });
    }

    if (completeBtn) {
      completeBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        const url = `${base}/api/tasks/complete?task=1&format=text&apiKey=${encodeURIComponent(key)}`;
        await copyUrlWithFeedback(url, 'Copied Complete Task Webhook URL (with API key)!');
      });
    }

    if (addBtn) {
      addBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        const url = `${base}/api/tasks/add?title=prepare%20presentation&format=text&apiKey=${encodeURIComponent(key)}`;
        await copyUrlWithFeedback(url, 'Copied Add Task Webhook URL (with API key)!');
      });
    }

    if (assignBtn) {
      assignBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        const url = `${base}/api/tasks/assign?task=2&to=Alex&format=text&apiKey=${encodeURIComponent(key)}`;
        await copyUrlWithFeedback(url, 'Copied Assign Task Webhook URL (with API key)!');
      });
    }

    if (assignedMeBtn) {
      assignedMeBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        const url = `${base}/api/tasks?filter=assigned_to_me&format=text&apiKey=${encodeURIComponent(key)}`;
        await copyUrlWithFeedback(url, 'Copied Assigned Tasks Webhook URL (with API key)!');
      });
    }

    if (hydrationTodayBtn) {
      hydrationTodayBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        const url = `${base}/api/hydration/today?format=text&apiKey=${encodeURIComponent(key)}`;
        await copyUrlWithFeedback(url, 'Copied Hydration Progress Webhook URL (with API key)!');
      });
    }

    if (quickReminderBtn) {
      quickReminderBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        const url = `${base}/api/reminders/quick?title=drink%20water&minutes=30&format=text&apiKey=${encodeURIComponent(key)}`;
        await copyUrlWithFeedback(url, 'Copied Quick Reminder Webhook URL (with API key)!');
      });
    }

    if (copyTokenBtn) {
      copyTokenBtn.addEventListener('click', async () => {
        const key = await ensureApiKey();
        await copyUrlWithFeedback(key, 'Copied API Key to clipboard!');
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        showToast('Refreshing API key...', 'info');
        await ensureApiKey(true);
        showToast('API Key refreshed successfully!', 'success');
      });
    }
  }


  // --- Modal Controllers ---
  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.add('active');
      document.body.classList.add('modal-open');
      const input = modal.querySelector('input');
      if (input) setTimeout(() => input.focus(), 150);
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('active');
    if (id === 'modal-task') resetTaskModalForm();
    if (!document.querySelector('.modal-overlay.active')) {
      document.body.classList.remove('modal-open');
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.remove('active'));
    document.body.classList.remove('modal-open');
    resetTaskModalForm();
  }

  // --- Tab Navigation Controller ---
  function switchView(viewName) {
    playSound('click');
    state.activeView = viewName;
    document.body.dataset.view = viewName;

    // Toggle View Sections
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.remove('active');
    });
    const targetSection = document.getElementById(`view-${viewName}`);
    if (targetSection) targetSection.classList.add('active');

    // Toggle Bottom Dock Icons & Quick Access Sheet Items
    document.querySelectorAll('.nav-item').forEach((item) => {
      const target = item.dataset.view;
      item.classList.toggle('active', target === viewName);
    });
    document.querySelectorAll('.circular-orbit-item').forEach((item) => {
      item.classList.remove('active');
      if (item.dataset.view === viewName) {
        item.classList.add('active');
      }
    });

    const headerSettingsBtn = document.getElementById('btn-header-settings');
    if (headerSettingsBtn) {
      if (viewName === 'settings') {
        headerSettingsBtn.classList.add('active');
      } else {
        headerSettingsBtn.classList.remove('active');
      }
    }

    if (viewName === 'notifications') renderNotifications();

    if (viewName === 'hydration' || viewName === 'dashboard') {
      fetchWaterFromCloud();
    }

    if (viewName === 'notes') {
      showNotesListView();
      renderNotes();
      fetchNotesFromCloud();
    }

    if (viewName === 'devices') {
      fetchDevicesAndRequests();
      if (!state.devicePollTimer) {
        state.devicePollTimer = setInterval(fetchDevicesAndRequests, 3000);
      }
    } else {
      if (state.devicePollTimer) {
        clearInterval(state.devicePollTimer);
        state.devicePollTimer = null;
      }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function escapeHTML(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- Friends & Task Collaboration Engine ---
  async function fetchFriendsFromCloud() {
    const base = getBackendBaseUrl();
    try {
      let key = await ensureApiKey();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      let res = await fetch(`${base}/api/friends`, {
        headers: {
          'Authorization': `Bearer ${key}`,
          'Accept': 'application/json'
        },
        signal: controller.signal
      }).catch(() => null);
      clearTimeout(timer);

      if (res && res.status === 401) {
        key = await ensureApiKey(true);
        res = await fetch(`${base}/api/friends`, {
          headers: {
            'Authorization': `Bearer ${key}`,
            'Accept': 'application/json'
          }
        }).catch(() => null);
      }

      if (res && res.ok) {
        const body = await res.json().catch(() => null);
        if (body && Array.isArray(body.data)) {
          state.friends = body.data;
          saveStorage(STORAGE_KEY_FRIENDS, state.friends);
          renderFriendsList();
          populateAssignDropdown();
        }
      }
    } catch (e) {
      console.warn('Friends fetch error:', e);
    }
  }

  function renderFriendsList() {
    const container = document.getElementById('friends-list-container');
    const countEl = document.getElementById('friends-count');
    const myHandleEl = document.getElementById('my-unique-handle');
    const myUsername = (state.user && state.user.username) ? state.user.username : 'dhyey';

    if (myHandleEl) {
      myHandleEl.textContent = `@${myUsername}`;
    }
    if (countEl) {
      countEl.textContent = state.friends ? state.friends.length : 0;
    }
    if (!container) return;

    if (!state.friends || state.friends.length === 0) {
      container.innerHTML = `
        <div style="font-size: 13px; color: var(--text-muted); text-align: center; padding: 20px 0;">
          <div style="font-size: 24px; margin-bottom: 6px;">👥</div>
          No friends connected yet.<br>Add a friend above using their unique username to share & assign tasks!
        </div>
      `;
      return;
    }

    container.innerHTML = state.friends.map((f) => {
      const initial = (f.name || f.username || 'F').charAt(0).toUpperCase();
      return `
        <div class="friend-item-card" data-friend-id="${f.id}">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="width: 36px; height: 36px; border-radius: 10px; background: linear-gradient(135deg, rgba(0, 210, 255, 0.2), rgba(59, 130, 246, 0.25)); border: 1px solid rgba(0, 210, 255, 0.35); display: flex; align-items: center; justify-content: center; font-weight: 700; color: #00D2FF; font-size: 14px;">
              ${initial}
            </div>
            <div>
              <div style="font-size: 14px; font-weight: 700; color: #F8FAFC;">${escapeHTML(f.name || f.username)}</div>
              <div style="font-size: 12px; color: var(--accent-cyan); font-family: monospace;">@${escapeHTML(f.username)}</div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <button type="button" class="btn-secondary" data-quick-assign-friend="${f.id}" data-friend-username="${f.username}" style="padding: 5px 10px; font-size: 11px; height: 28px; border-radius: 8px; cursor: pointer;" title="Assign task to ${f.username}">
              <i class="fa-solid fa-plus"></i> Task
            </button>
            <button type="button" class="task-delete-btn" data-remove-friend="${f.id}" title="Remove friend" style="color: #FB7185; cursor: pointer;">
              <i class="fa-solid fa-trash-can" style="font-size: 12px;"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function populateAssignDropdown() {
    const select = document.getElementById('task-assign-select');
    if (!select) return;

    const currentVal = select.value;
    select.innerHTML = '<option value="">Myself (Personal Task)</option>';

    if (state.friends && state.friends.length > 0) {
      state.friends.forEach((f) => {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.dataset.username = f.username;
        opt.textContent = `${f.name || f.username} (@${f.username})`;
        if (f.id === currentVal) opt.selected = true;
        select.appendChild(opt);
      });
    }
  }

  async function addFriendByUsername(username) {
    if (!username || !username.trim()) return;
    const cleanHandle = username.trim().replace(/^@/, '');
    const base = getBackendBaseUrl();

    try {
      let key = await ensureApiKey();
      const res = await fetch(`${base}/api/friends/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({ username: cleanHandle })
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.success) {
        throw new Error(body.error || 'Could not add friend');
      }

      const newFriend = body.data;
      state.friends = state.friends.filter(f => f.id !== newFriend.id);
      state.friends.unshift(newFriend);
      saveStorage(STORAGE_KEY_FRIENDS, state.friends);

      renderFriendsList();
      populateAssignDropdown();
      showToast(`Added @${newFriend.username} as friend! 🎉`, 'success');
      return newFriend;
    } catch (err) {
      showToast(err.message || 'Failed to add friend', 'error');
    }
  }

  async function removeFriend(friendId) {
    const friend = state.friends.find(f => f.id === friendId);
    state.friends = state.friends.filter(f => f.id !== friendId);
    saveStorage(STORAGE_KEY_FRIENDS, state.friends);
    renderFriendsList();
    populateAssignDropdown();
    showToast(`Removed friend ${friend ? '@' + friend.username : ''}`, 'info');

    const base = getBackendBaseUrl();
    try {
      const key = await ensureApiKey();
      await fetch(`${base}/api/friends/${encodeURIComponent(friendId)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${key}` }
      }).catch(() => {});
    } catch (e) {
      console.warn('Remove friend sync error:', e);
    }
  }

  // --- Event Bindings & Init ---
  function initEvents() {
    // Bottom Nav Tabs
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        if (view) switchView(view);
      });
    });

    // --- Circular Radial Navigation Logic ---
    const circularNavOverlay = document.getElementById('circular-nav-overlay');
    const circularNavCloseBtn = document.getElementById('circular-nav-close-btn');

    function updateCircularItemPositions() {
      document.querySelectorAll('.circular-orbit-item').forEach((item) => {
        const view = item.dataset.view;
        item.classList.toggle('active', Boolean(view && state.activeView === view));
      });
    }

    function openCircularNav() {
      if (!circularNavOverlay) return;
      playSound('check');
      updateCircularItemPositions();
      circularNavOverlay.classList.add('open');
      circularNavOverlay.setAttribute('aria-hidden', 'false');
      document.getElementById('nav-btn-center-emblem').setAttribute('aria-expanded', 'true');
      document.getElementById('circular-nav-close-btn').focus();
    }

    function closeCircularNav() {
      if (!circularNavOverlay) return;
      const trigger = document.getElementById('nav-btn-center-emblem');
      trigger.setAttribute('aria-expanded', 'false');
      if (circularNavOverlay.contains(document.activeElement)) trigger.focus();
      circularNavOverlay.classList.remove('open');
      circularNavOverlay.setAttribute('aria-hidden', 'true');
    }

    function toggleCircularNav() {
      if (!circularNavOverlay) return;
      if (circularNavOverlay.classList.contains('open')) {
        closeCircularNav();
      } else {
        openCircularNav();
      }
    }

    // Compact Central Synvy Emblem - Opens Circular Radial Navigation Menu
    const centerEmblem = document.getElementById('nav-btn-center-emblem');
    if (centerEmblem) {
      centerEmblem.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleCircularNav();
      });
    }

    if (circularNavCloseBtn) {
      circularNavCloseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        playSound('click');
        closeCircularNav();
      });
    }

    if (circularNavOverlay) {
      circularNavOverlay.addEventListener('click', (e) => {
        if (e.target === circularNavOverlay) {
          closeCircularNav();
        }
      });
    }

    // Quick Access Grid Tiles
    document.querySelectorAll('.circular-orbit-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        playSound('check');
        const view = item.dataset.view;
        const action = item.dataset.action;
        closeCircularNav();
        if (view) {
          switchView(view);
        } else if (action === 'quick-add') {
          resetTaskModalForm();
          openModal('modal-task');
        } else if (action === 'friends') {
          renderFriendsList();
          openModal('modal-friends');
          fetchFriendsFromCloud();
        }
      });
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && circularNavOverlay && circularNavOverlay.classList.contains('open')) {
        closeCircularNav();
      }
    });

    window.addEventListener('resize', () => {
      if (circularNavOverlay && circularNavOverlay.classList.contains('open')) {
        updateCircularItemPositions();
      }
    });

    // Header Quick Add
    const quickAddBtn = document.getElementById('btn-quick-add');
    if (quickAddBtn) {
      quickAddBtn.addEventListener('click', () => openModal('modal-task'));
    }

    // Modal Close Buttons
    document.querySelectorAll('.modal-close-btn').forEach((btn) => {
      btn.addEventListener('click', closeAllModals);
    });

    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeAllModals();
      });
    });

    // Quick Water Buttons (Dashboard + Hydration Page)
    document.querySelectorAll('[data-water]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const amount = btn.dataset.water;
        if (amount) logWater(amount);
      });
    });

    // Custom Water Buttons
    const customWaterBtns = [document.getElementById('btn-quick-custom'), document.getElementById('btn-hyd-custom')];
    customWaterBtns.forEach((btn) => {
      if (btn) btn.addEventListener('click', () => openModal('modal-water'));
    });

    // Custom Water Form
    const customWaterForm = document.getElementById('form-custom-water');
    if (customWaterForm) {
      customWaterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('custom-water-amount');
        if (input && input.value) {
          logWater(input.value);
          closeAllModals();
        }
      });
    }

    // Hydration Top Menu (•••) & See All Logs toggle
    const btnHydMore = document.getElementById('btn-hyd-more');
    const hydMoreMenu = document.getElementById('hyd-more-menu');
    if (btnHydMore && hydMoreMenu) {
      btnHydMore.addEventListener('click', (e) => {
        e.stopPropagation();
        hydMoreMenu.classList.toggle('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!hydMoreMenu.contains(e.target) && e.target !== btnHydMore) {
          hydMoreMenu.classList.add('hidden');
        }
      });
    }

    const btnHydSeeAll = document.getElementById('btn-hyd-see-all');
    if (btnHydSeeAll) {
      btnHydSeeAll.addEventListener('click', () => {
        state.showAllWaterLogs = !state.showAllWaterLogs;
        renderDrinkHistory();
      });
    }

    // Reset Today's Water
    const resetWaterBtn = document.getElementById('btn-clear-water-logs');
    if (resetWaterBtn) {
      resetWaterBtn.addEventListener('click', () => {
        if (hydMoreMenu) hydMoreMenu.classList.add('hidden');
        const todayStr = new Date().toDateString();
        state.waterLogs = state.waterLogs.filter((l) => new Date(l.timestamp).toDateString() !== todayStr);
        saveStorage(STORAGE_KEY_WATER, state.waterLogs);
        updateHydrationRings();
        showToast("Today's water logs reset", 'info');
      });
    }

    // Delete individual water log
    document.addEventListener('click', (e) => {
      const delWaterId = e.target.closest('[data-delete-water]')?.dataset.deleteWater;
      if (delWaterId) {
        state.waterLogs = state.waterLogs.filter((l) => l.id !== delWaterId);
        saveStorage(STORAGE_KEY_WATER, state.waterLogs);
        updateHydrationRings();
        showToast('Water log removed', 'info');
      }
    });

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

    // Task Item Checkmark & Delete delegation
    document.addEventListener('click', (e) => {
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

    // Brand Logo Header -> Home + Hub Card & Action Rows
    const brandHome = document.getElementById('brand-lockup-home');
    if (brandHome) {
      brandHome.addEventListener('click', () => switchView('dashboard'));
    }

    document.querySelectorAll('[data-hub-view]').forEach((el) => {
      el.addEventListener('click', () => {
        const v = el.dataset.hubView;
        if (v) switchView(v);
      });
    });

    const btnHubNewTask = document.getElementById('btn-hub-new-task');
    if (btnHubNewTask) {
      btnHubNewTask.addEventListener('click', () => {
        resetTaskModalForm();
        openModal('modal-task');
      });
    }

    const btnHubFriends = document.getElementById('btn-hub-friends');
    if (btnHubFriends) {
      btnHubFriends.addEventListener('click', () => {
        playSound('check');
        renderFriendsList();
        openModal('modal-friends');
        fetchFriendsFromCloud();
      });
    }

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

        if (titleInput && titleInput.value.trim().length > 0) {
          const assignedId = assignSelect ? assignSelect.value : '';
          const selectedOpt = assignSelect ? assignSelect.options[assignSelect.selectedIndex] : null;
          const assignedUsername = selectedOpt ? selectedOpt.dataset.username : null;

          if (state.editingTaskId) {
            updateTask(state.editingTaskId, {
              title: titleInput.value,
              description: descInput ? descInput.value : '',
              category: catSelect ? catSelect.value : 'work',
              priority: prioSelect ? prioSelect.value : 'medium',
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
              descInput ? descInput.value : ''
            );
          }
          closeAllModals();
        }
      });
    }

    // Friends Modal & Actions
    const btnFriendsModal = document.getElementById('btn-friends-modal');
    if (btnFriendsModal) {
      btnFriendsModal.addEventListener('click', () => {
        playSound('check');
        renderFriendsList();
        openModal('modal-friends');
        fetchFriendsFromCloud();
      });
    }

    const btnCopyHandle = document.getElementById('btn-copy-my-handle');
    if (btnCopyHandle) {
      btnCopyHandle.addEventListener('click', () => {
        const username = (state.user && state.user.username) ? state.user.username : 'dhyey';
        const handle = `@${username}`;
        navigator.clipboard.writeText(handle).then(() => {
          showToast(`Copied ${handle} to clipboard! 📋`, 'success');
        }).catch(() => {
          showToast(`Your handle: ${handle}`, 'info');
        });
      });
    }

    const formAddFriend = document.getElementById('form-add-friend');
    if (formAddFriend) {
      formAddFriend.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('friend-username-input');
        if (input && input.value.trim().length > 0) {
          await addFriendByUsername(input.value.trim());
          input.value = '';
        }
      });
    }

    document.querySelectorAll('.quick-add-friend-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const username = chip.dataset.username;
        if (username) {
          addFriendByUsername(username);
        }
      });
    });

    document.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('[data-remove-friend]');
      if (removeBtn) {
        const friendId = removeBtn.dataset.removeFriend;
        if (friendId) removeFriend(friendId);
        return;
      }

      const quickAssignBtn = e.target.closest('[data-quick-assign-friend]');
      if (quickAssignBtn) {
        const friendId = quickAssignBtn.dataset.quickAssignFriend;
        closeAllModals();
        openModal('modal-task');
        const assignSelect = document.getElementById('task-assign-select');
        if (assignSelect) assignSelect.value = friendId;
      }
    });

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
        const timeInput = document.getElementById('reminder-time-input');
        const recSelect = document.getElementById('reminder-recurring-select');

        if (titleInput && titleInput.value.trim().length > 0) {
          addReminder(titleInput.value, timeInput ? timeInput.value : '09:00', recSelect ? recSelect.value : 'daily');
          titleInput.value = '';
          closeAllModals();
        }
      });
    }

    // Back Button on all sub-screens
    document.querySelectorAll('.view-back-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchView('dashboard'));
    });

    // Motivational Quote Banner Rotator
    const MOTIVATIONAL_QUOTES = [
      'Stay consistent, your future self will thank you.',
      'Small habits, big changes.',
      'Stay consistent, progress takes time but it is always worth it.',
      'Discipline is choosing between what you want now and what you want most.',
      'Every healthy choice counts towards your highest potential.'
    ];
    let quoteIdx = 0;
    const quoteBanner = document.getElementById('quote-banner');
    const quoteTextEl = document.getElementById('quote-text');
    if (quoteBanner && quoteTextEl) {
      const cycleQuote = () => {
        quoteIdx = (quoteIdx + 1) % MOTIVATIONAL_QUOTES.length;
        quoteTextEl.style.opacity = '0';
        setTimeout(() => {
          quoteTextEl.textContent = MOTIVATIONAL_QUOTES[quoteIdx];
          quoteTextEl.style.opacity = '1';
        }, 220);
      };
      quoteBanner.addEventListener('click', cycleQuote);
      setInterval(cycleQuote, 8500);
    }

    // Keep Going / Home Log + Button inside Hydration Card
    const btnKeepGoing = document.getElementById('btn-keep-going');
    if (btnKeepGoing) {
      btnKeepGoing.addEventListener('click', () => logWater(250));
    }

    const dashWaterCard = document.getElementById('dash-water-card');
    if (dashWaterCard) {
      dashWaterCard.addEventListener('click', (e) => {
        if (e.target.closest('#btn-home-log-water')) return;
        switchView('hydration');
      });
    }

    const btnHomeLogWater = document.getElementById('btn-home-log-water');
    if (btnHomeLogWater) {
      btnHomeLogWater.addEventListener('click', (e) => {
        e.stopPropagation();
        logWater(250);
      });
    }

    // Home Quick Capture Bar (+ Quick task, note or reminder... ↗)
    const formQuickCapture = document.getElementById('form-home-quick-capture');
    const inputQuickCapture = document.getElementById('home-quick-capture-input');
    const btnQuickPlus = document.getElementById('btn-home-capture-plus');
    if (btnQuickPlus && inputQuickCapture) {
      btnQuickPlus.addEventListener('click', () => {
        if (inputQuickCapture.value.trim()) {
          formQuickCapture?.requestSubmit();
        } else {
          resetTaskModalForm();
          openModal('modal-task');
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

    // 4 Squircle Quick Action Buttons (Dashboard Screen 1)
    const qaWater = document.getElementById('btn-qa-water');
    if (qaWater) qaWater.addEventListener('click', () => openModal('modal-water'));

    const qaTask = document.getElementById('btn-qa-task');
    if (qaTask) qaTask.addEventListener('click', () => openModal('modal-task'));

    const qaSiri = document.getElementById('btn-qa-siri');
    if (qaSiri) qaSiri.addEventListener('click', () => switchView('siri'));

    // Global Floating Action Button (FAB)
    const globalFab = document.getElementById('btn-global-fab');
    if (globalFab) {
      globalFab.addEventListener('click', () => {
        if (state.activeView === 'reminders') openModal('modal-reminder');
        else if (state.activeView === 'hydration') openModal('modal-water');
        else openModal('modal-task');
      });
    }

    // Notification Bell Button
    const headerBell = document.getElementById('btn-header-bell');
    if (headerBell) {
      headerBell.addEventListener('click', () => {
        playSound('check');
        switchView('notifications');
      });
    }

    // Settings Button in Header (Next to Bell)
    const headerSettings = document.getElementById('btn-header-settings');
    if (headerSettings) {
      headerSettings.addEventListener('click', () => {
        playSound('check');
        switchView('settings');
      });
    }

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

    // Siri Top More Menu, Setup Guide Toggle, Categorized Rows & Webhook Drawer
    const btnSiriMore = document.getElementById('btn-siri-more');
    const siriMoreMenu = document.getElementById('siri-more-menu');
    const siriDrawer = document.getElementById('siri-webhook-drawer');
    const btnSiriSetupToggle = document.getElementById('btn-siri-setup-toggle');
    const btnSiriSetupPill = document.getElementById('btn-siri-setup-pill');

    const toggleSiriDrawer = (forceOpen) => {
      if (!siriDrawer) return;
      const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : siriDrawer.classList.contains('hidden');
      siriDrawer.classList.toggle('hidden', !shouldOpen);
      if (btnSiriSetupToggle) btnSiriSetupToggle.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
      if (shouldOpen) {
        setTimeout(() => siriDrawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
      }
    };

    if (btnSiriMore && siriMoreMenu) {
      btnSiriMore.addEventListener('click', (e) => {
        e.stopPropagation();
        siriMoreMenu.classList.toggle('hidden');
      });
      siriMoreMenu.querySelectorAll('.task-ctx-item').forEach((item) => {
        item.addEventListener('click', () => siriMoreMenu.classList.add('hidden'));
      });
      document.addEventListener('click', (e) => {
        if (!siriMoreMenu.contains(e.target) && e.target !== btnSiriMore) {
          siriMoreMenu.classList.add('hidden');
        }
      });
    }

    if (btnSiriSetupToggle) {
      btnSiriSetupToggle.addEventListener('click', () => toggleSiriDrawer());
    }
    if (btnSiriSetupPill) {
      btnSiriSetupPill.addEventListener('click', () => toggleSiriDrawer(true));
    }

    document.querySelectorAll('.siri-shortcut-row[data-siri-target]').forEach((row) => {
      row.addEventListener('click', () => {
        const targetId = row.dataset.siriTarget;
        const targetBtn = targetId ? document.getElementById(targetId) : null;
        if (targetBtn) targetBtn.click();
      });
    });

    const btnSiriView = document.getElementById('btn-siri-action-view');
    if (btnSiriView) {
      btnSiriView.addEventListener('click', () => toggleSiriDrawer(true));
    }

    const btnSiriCopy = document.getElementById('btn-siri-action-copy');
    if (btnSiriCopy) {
      btnSiriCopy.addEventListener('click', async () => {
        const base = getBackendBaseUrl();
        const key = await ensureApiKey();
        const url = `${base}/api/water/add?apiKey=${encodeURIComponent(key)}&amount=250`;
        navigator.clipboard.writeText(url).then(() => {
          showToast('Siri API Webhook URL copied! 📋', 'success');
        }).catch(() => {
          showToast('Webhook: ' + url, 'info');
        });
      });
    }

    const btnSiriTest = document.getElementById('btn-siri-action-test');
    if (btnSiriTest) {
      btnSiriTest.addEventListener('click', () => {
        playSound('water');
        showToast('🎙️ Siri Voice Simulation: "Logged 250ml water in Synvy!"', 'water');
        logWater(250);
      });
    }

    const btnSiriHelp = document.getElementById('btn-siri-help');
    if (btnSiriHelp) {
      btnSiriHelp.addEventListener('click', () => openModal('modal-install'));
    }

    // Popular Voice Command Pills (Screen 5)
    document.querySelectorAll('.popular-cmd-bubble').forEach((pill) => {
      pill.addEventListener('click', () => {
        const id = pill.id;
        if (id === 'pill-cmd-water') {
          logWater(250);
        } else if (id === 'pill-cmd-tasks') {
          switchView('tasks');
          showToast('Siri: "Here are your tasks for today"', 'info');
        } else if (id === 'pill-cmd-complete') {
          const firstUncompleted = state.tasks.find((t) => !t.is_completed);
          if (firstUncompleted) {
            toggleTask(firstUncompleted.id);
          } else {
            showToast('All tasks are already completed!', 'success');
          }
        } else if (id === 'pill-cmd-progress') {
          switchView('dashboard');
          showToast('Siri: "Showing your today\'s progress"', 'info');
        } else if (id === 'pill-cmd-add') {
          openModal('modal-task');
        } else if (id === 'pill-cmd-assign') {
          showToast('Siri: "Hey Siri, assign task 2 to Alex in Synvy"', 'info');
          const uncompleted = state.tasks.filter((t) => !t.is_completed);
          if (uncompleted.length >= 2) {
            assignTask(uncompleted[1].id, 'alex');
          } else {
            switchView('tasks');
            showToast('Tip: Use Siri shortcut to assign task by number or name', 'info');
          }
        } else if (id === 'pill-cmd-reminder') {
          showToast('Siri: "Hey Siri, remind me to drink water in Synvy"', 'info');
          switchView('reminders');
        }
      });
    });

    // Settings iOS Grouped Menu Item Accordion
    document.querySelectorAll('.ios-list-item[data-accordion]').forEach((item) => {
      item.addEventListener('click', () => {
        const targetId = item.dataset.accordion;
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          targetEl.style.borderColor = 'rgba(0, 210, 255, 0.8)';
          targetEl.style.boxShadow = '0 0 25px rgba(0, 210, 255, 0.4)';
          setTimeout(() => {
            targetEl.style.borderColor = '';
            targetEl.style.boxShadow = '';
          }, 1500);
        }
      });
    });

    // Settings View Triggers
    const linkViewAllTasks = document.getElementById('link-view-all-tasks');
    if (linkViewAllTasks) {
      linkViewAllTasks.addEventListener('click', () => switchView('tasks'));
    }

    const linkEditGoal = document.getElementById('link-edit-water-goal');
    if (linkEditGoal) {
      linkEditGoal.addEventListener('click', () => switchView('settings'));
    }

    const btnShowInstall = document.getElementById('btn-show-install-guide');
    if (btnShowInstall) {
      btnShowInstall.addEventListener('click', () => openModal('modal-install'));
    }

    // Test Backend Ping
    const btnPing = document.getElementById('btn-test-backend-ping');
    if (btnPing) {
      btnPing.addEventListener('click', testBackendPing);
    }

    // Save Settings
    const btnSaveSettings = document.getElementById('btn-save-settings');
    if (btnSaveSettings) {
      btnSaveSettings.addEventListener('click', () => {
        const goalInput = document.getElementById('setting-daily-water-goal');
        const urlInput = document.getElementById('setting-backend-url');
        const audioSelect = document.getElementById('setting-audio-toggle');

        if (goalInput) state.prefs.dailyWaterGoal = parseInt(goalInput.value, 10) || 2000;
        if (urlInput) state.prefs.backendUrl = urlInput.value.trim();
        if (audioSelect) state.prefs.audioEnabled = audioSelect.value === 'enabled';

        saveStorage(STORAGE_KEY_PREFS, state.prefs);
        updateHydrationRings();
        showToast('Settings saved successfully!', 'success');
      });
    }

    // Reset Data
    const btnReset = document.getElementById('btn-reset-data');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        if (confirm('Are you sure you want to reset all tasks and hydration history to defaults?')) {
          state.tasks = [...DEFAULT_TASKS];
          state.waterLogs = [...DEFAULT_WATER];
          state.reminders = [...DEFAULT_REMINDERS];
          saveStorage(STORAGE_KEY_TASKS, state.tasks);
          saveStorage(STORAGE_KEY_WATER, state.waterLogs);
          saveStorage(STORAGE_KEY_REMINDERS, state.reminders);
          renderTasks();
          updateHydrationRings();
          renderReminders();
          showToast('Data reset to default', 'info');
        }
      });
    }

    // Load initial settings fields
    const backendInput = document.getElementById('setting-backend-url');
    if (backendInput && state.prefs.backendUrl) {
      backendInput.value = state.prefs.backendUrl;
    }

    const goalInput = document.getElementById('setting-daily-water-goal');
    if (goalInput && state.prefs.dailyWaterGoal) {
      goalInput.value = state.prefs.dailyWaterGoal;
    }

    // Sync Tasks with Cloud Button
    const btnSyncTasks = document.getElementById('btn-sync-tasks-cloud');
    if (btnSyncTasks) {
      btnSyncTasks.addEventListener('click', () => {
        showToast('Syncing with Siri Cloud...', 'info');
        syncAllWithCloud(true);
      });
    }

    // Click on status pill to manually refresh from cloud
    const pill = document.getElementById('connection-pill');
    if (pill) {
      pill.style.cursor = 'pointer';
      pill.title = 'Click to sync with Siri Cloud';
      pill.addEventListener('click', () => {
        showToast('Syncing with Siri Cloud... ☁️', 'info');
        syncAllWithCloud(true);
      });
    }

    // Auto-sync whenever tab becomes visible (e.g. after adding task via Siri or terminal)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        syncAllWithCloud();
      }
    });

    // Background interval sync every 15 seconds
    setInterval(() => {
      if (navigator.onLine && document.visibilityState === 'visible') {
        syncAllWithCloud();
      }
    }, 15000);

    setupSiriCopyButtons();

    // --- Authentication Event Handlers ---
    const userAuthPill = document.getElementById('user-auth-pill');
    if (userAuthPill) {
      userAuthPill.addEventListener('click', () => {
        if (state.user && state.token) {
          openModal('modal-account');
        } else {
          openModal('modal-auth');
        }
      });
    }

    const settingsAccountRow = document.getElementById('settings-account-row');
    if (settingsAccountRow && userAuthPill) {
      settingsAccountRow.addEventListener('click', () => userAuthPill.click());
    }

    const tabBtnLogin = document.getElementById('tab-btn-login');
    const tabBtnSignup = document.getElementById('tab-btn-signup');
    const formLogin = document.getElementById('form-auth-login');
    const formSignup = document.getElementById('form-auth-signup');
    const authTitle = document.getElementById('auth-modal-title');
    const authSubtitle = document.getElementById('auth-modal-subtitle');
    const authHeaderIcon = document.getElementById('auth-header-icon');
    const authError = document.getElementById('auth-error-msg');

    if (tabBtnLogin && tabBtnSignup) {
      tabBtnLogin.addEventListener('click', () => {
        tabBtnLogin.classList.add('active');
        tabBtnSignup.classList.remove('active');
        if (formLogin) formLogin.style.display = 'block';
        if (formSignup) formSignup.style.display = 'none';
        if (authTitle) authTitle.textContent = 'Welcome Back';
        if (authSubtitle) authSubtitle.textContent = 'Sign in to access your cloud tasks and personalized Siri shortcuts.';
        if (authHeaderIcon) authHeaderIcon.textContent = '✨';
        if (authError) authError.style.display = 'none';
        const emailInput = document.getElementById('login-email');
        if (emailInput) setTimeout(() => emailInput.focus(), 150);
      });

      tabBtnSignup.addEventListener('click', () => {
        tabBtnSignup.classList.add('active');
        tabBtnLogin.classList.remove('active');
        if (formSignup) formSignup.style.display = 'block';
        if (formLogin) formLogin.style.display = 'none';
        if (authTitle) authTitle.textContent = 'Create New Account';
        if (authSubtitle) authSubtitle.textContent = 'Sync tasks, hydration, and Siri voice shortcuts across all devices.';
        if (authHeaderIcon) authHeaderIcon.textContent = '🚀';
        if (authError) authError.style.display = 'none';
        const nameInput = document.getElementById('signup-name');
        if (nameInput) setTimeout(() => nameInput.focus(), 150);
      });
    }

    const linkSwitchSignup = document.getElementById('link-switch-to-signup');
    if (linkSwitchSignup && tabBtnSignup) {
      linkSwitchSignup.addEventListener('click', (e) => {
        e.preventDefault();
        tabBtnSignup.click();
      });
    }

    const linkSwitchLogin = document.getElementById('link-switch-to-login');
    if (linkSwitchLogin && tabBtnLogin) {
      linkSwitchLogin.addEventListener('click', (e) => {
        e.preventDefault();
        tabBtnLogin.click();
      });
    }

    // Password Visibility Toggles
    document.querySelectorAll('.pwd-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.target;
        const input = document.getElementById(targetId);
        if (!input) return;
        if (input.type === 'password') {
          input.type = 'text';
          btn.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';
        } else {
          input.type = 'password';
          btn.innerHTML = '<i class="fa-regular fa-eye"></i>';
        }
      });
    });

    if (formLogin) {
      formLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email')?.value.trim();
        const password = document.getElementById('login-password')?.value;
        if (email && password) {
          loginUser(email, password);
        }
      });
    }

    if (formSignup) {
      formSignup.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name')?.value.trim();
        const username = document.getElementById('signup-username')?.value.trim();
        const email = document.getElementById('signup-email')?.value.trim();
        const password = document.getElementById('signup-password')?.value;
        if (name && email && password) {
          registerUser(name, email, password, username);
        }
      });
    }

    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', logoutUser);
    }

    // --- Connected Devices & Request Monitor Event Handlers ---
    const btnRefreshDevices = document.getElementById('btn-refresh-devices');
    if (btnRefreshDevices) {
      btnRefreshDevices.addEventListener('click', () => {
        showToast('Refreshing devices & live requests...', 'info');
        fetchDevicesAndRequests();
      });
    }

    const btnPingDevice = document.getElementById('btn-ping-device');
    if (btnPingDevice) {
      btnPingDevice.addEventListener('click', async () => {
        const base = getBackendBaseUrl();
        const start = performance.now();
        try {
          const res = await fetch(`${base}/api/devices/ping`, { method: 'POST' });
          const latency = Math.round(performance.now() - start);
          if (res.ok) {
            showToast(`⚡ Device Ping: ${latency}ms latency`, 'success');
            fetchDevicesAndRequests();
          } else {
            showToast('Device Ping failed', 'error');
          }
        } catch {
          showToast('Device Ping failed - offline', 'error');
        }
      });
    }

    const btnDeduplicate = document.getElementById('btn-deduplicate-tasks');
    if (btnDeduplicate) {
      btnDeduplicate.addEventListener('click', deduplicateDbTasks);
    }

    const btnClearReqLogs = document.getElementById('btn-clear-request-logs');
    if (btnClearReqLogs) {
      btnClearReqLogs.addEventListener('click', clearRequestLogs);
    }

    // Request filter pills
    document.querySelectorAll('[data-req-filter]').forEach((pill) => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('[data-req-filter]').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        state.currentReqFilter = pill.dataset.reqFilter || 'all';
        fetchDevicesAndRequests();
      });
    });
  }

  // --- Service Worker Registration ---
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then(() => console.log('✅ Synvy PWA Service Worker Registered'))
          .catch((err) => console.log('Service Worker registration skipped:', err));
      });
    }
  }

  // --- Notification Center (recent alerts + browser push permission) ---
  const STORAGE_KEY_ALERTS = 'synvy_alerts_v1';
  let alertLog = loadStorage(STORAGE_KEY_ALERTS, []);
  if (!Array.isArray(alertLog)) alertLog = [];

  function recordAlert(title, body, type) {
    alertLog.unshift({
      id: 'a_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title,
      body: String(body || '').replace(/<[^>]*>/g, ''),
      type: type || 'info',
      ts: new Date().toISOString(),
      read: false
    });
    alertLog = alertLog.slice(0, 30);
    saveStorage(STORAGE_KEY_ALERTS, alertLog);
    updateNotifBadge();
    if (state.activeView === 'notifications') renderNotifications();
  }

  function updateNotifBadge() {
    const badge = document.getElementById('notif-badge');
    if (!badge) return;
    const unread = alertLog.filter((a) => !a.read).length;
    badge.textContent = unread > 9 ? '9+' : unread ? String(unread) : '';
  }

  function updatePushChip() {
    const chip = document.getElementById('notif-permission-chip');
    if (!chip) return;
    const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    chip.className = 'notif-chip' + (perm === 'granted' ? ' ok' : perm === 'denied' ? ' blocked' : '');
    chip.textContent = perm === 'granted' ? 'Enabled' : perm === 'denied' ? 'Blocked' : perm === 'unsupported' ? 'Unsupported' : 'Permission Required';
  }

  function alertTimeAgo(iso) {
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60) return 'now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  }

  function renderNotifications() {
    const list = document.getElementById('notif-list');
    const count = document.getElementById('notif-count');
    if (count) count.textContent = alertLog.length;
    updatePushChip();
    if (!list) return;
    if (!alertLog.length) {
      list.innerHTML = `<div class="empty-state"><div class="empty-state-icon">🔔</div><p>No alerts yet.</p></div>`;
      return;
    }
    list.innerHTML = alertLog.map((a) => {
      const icon = a.type === 'water' ? 'fa-droplet' : a.type === 'success' ? 'fa-circle-check' : 'fa-bell';
      return `
        <div class="alert-item ${a.read ? '' : 'unread'}">
          <div class="alert-icon"><i class="fa-solid ${icon}"></i></div>
          <div class="alert-body">
            <div class="alert-title">${escapeHTML(a.title)}</div>
            <div class="alert-text">${escapeHTML(a.body)}</div>
          </div>
          <div class="alert-time">${alertTimeAgo(a.ts)}</div>
        </div>`;
    }).join('');
  }

  function initNotifications() {
    const enable = document.getElementById('btn-enable-push');
    const test = document.getElementById('btn-send-test-push');
    const markAll = document.getElementById('btn-mark-all-read');
    const toggle = document.getElementById('btn-notif-toggle');

    if (enable) {
      enable.addEventListener('click', async () => {
        if (!('Notification' in window)) {
          showToast('Push is not supported in this browser', 'info');
          return;
        }
        try {
          await Notification.requestPermission();
        } catch (e) { /* ignore */ }
        updatePushChip();
        showToast(Notification.permission === 'granted' ? 'Phone push enabled!' : 'Push permission not granted', 'info');
      });
    }
    if (test) {
      test.addEventListener('click', async () => {
        const title = 'Synvy: Phone Notification';
        const body = 'Test push — notifications are working.';
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
            if (reg && reg.showNotification) reg.showNotification(title, { body, icon: '/icons/icon-192.png' });
            else new Notification(title, { body, icon: '/icons/icon-192.png' });
          } catch (e) { /* ignore */ }
        }
        recordAlert(title, body, 'info');
        showToast('Test push sent', 'info');
      });
    }
    if (markAll) {
      markAll.addEventListener('click', () => {
        alertLog.forEach((a) => { a.read = true; });
        saveStorage(STORAGE_KEY_ALERTS, alertLog);
        updateNotifBadge();
        renderNotifications();
      });
    }
    if (toggle) toggle.addEventListener('click', updatePushChip);
    updateNotifBadge();
    updatePushChip();
  }

  // --- Dynamic Island & Safe Area Detection ---
  function initSafeAreaInsets() {
    try {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isStandalone = window.navigator.standalone === true || 
        window.matchMedia('(display-mode: standalone)').matches;

      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;top:0;left:0;height:env(safe-area-inset-top, 0px);visibility:hidden;pointer-events:none;z-index:-9999;';
      document.body.appendChild(probe);
      const measuredTop = probe.offsetHeight || 0;
      document.body.removeChild(probe);

      if (measuredTop > 0) {
        document.documentElement.style.setProperty('--safe-top', `${measuredTop}px`);
      } else if (isIOS) {
        const isDynamicIsland = Math.max(window.screen.height, window.screen.width) >= 852;
        const fallbackTop = isDynamicIsland ? 54 : (isStandalone ? 48 : 0);
        if (fallbackTop > 0) {
          document.documentElement.style.setProperty('--safe-top', `${fallbackTop}px`);
        }
      }
    } catch (_) {}
  }

  // --- App Initialization ---
  function init() {
    initSafeAreaInsets();
    window.addEventListener('resize', initSafeAreaInsets);
    window.addEventListener('orientationchange', initSafeAreaInsets);
    updateGreeting();
    updateHydrationRings();
    renderTasks();
    renderReminders();
    renderNotes();
    renderFriendsList();
    populateAssignDropdown();
    initEvents();
    setupNotesEventListeners();
    initNotifications();
    updateAuthUI();
    ensureApiKey();
    registerServiceWorker();

    // Instant sync with cloud on load so Siri & terminal tasks show up right away
    setTimeout(syncAllWithCloud, 200);

    // Initial notes fetch from cloud
    setTimeout(fetchNotesFromCloud, 350);

    // Initial devices & requests pre-fetch
    setTimeout(fetchDevicesAndRequests, 400);

    // Initial friends fetch
    setTimeout(fetchFriendsFromCloud, 600);

    // Health ping test on load
    setTimeout(testBackendPing, 800);

    // Initial water fetch from cloud
    setTimeout(fetchWaterFromCloud, 250);

    // Auto-refresh water & tasks when returning from Siri
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        syncAllWithCloud();
        fetchWaterFromCloud();
      }
    });
    window.addEventListener('focus', () => {
      fetchWaterFromCloud();
    });

    // 10s auto-refresh interval when viewing water or dashboard
    setInterval(() => {
      if (!document.hidden && (state.activeView === 'dashboard' || state.activeView === 'hydration')) {
        fetchWaterFromCloud();
      }
    }, 10000);
  }


  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
