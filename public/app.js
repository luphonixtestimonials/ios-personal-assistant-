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
  const STORAGE_KEY_DELETED_TASKS = 'synvy_deleted_tasks_v1';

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
    hapticsEnabled: true,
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
    deletedTaskIds: loadStorage(STORAGE_KEY_DELETED_TASKS, []),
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

  // --- Premium Haptics (iOS Switch Taptic Engine + Android Vibration) & iOS Micro-Acoustics ---
  let audioCtx = null;
  let lastHapticAt = 0;
  let iosHapticLabelEl = null;

  function ensureIosHapticControl() {
    if (iosHapticLabelEl || !document.body) return iosHapticLabelEl;
    try {
      const lbl = document.createElement('label');
      lbl.htmlFor = 'synvy-ios-taptic';
      lbl.setAttribute('aria-hidden', 'true');
      lbl.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.id = 'synvy-ios-taptic';
      chk.setAttribute('switch', '');
      lbl.appendChild(chk);
      document.body.appendChild(lbl);
      iosHapticLabelEl = lbl;
    } catch (_) {}
    return iosHapticLabelEl;
  }

  function triggerHaptic(style = 'light') {
    if (state.prefs && state.prefs.hapticsEnabled === false) return;
    const nowMs = Date.now();
    if (nowMs - lastHapticAt < 45) return;
    lastHapticAt = nowMs;

    try {
      if (typeof navigator.vibrate === 'function') {
        if (style === 'success') navigator.vibrate([8, 32, 12]);
        else if (style === 'medium') navigator.vibrate(14);
        else navigator.vibrate(7);
        return;
      }

      // iOS 17.4+ Safari / standalone PWA Taptic feedback on user gesture
      const isActive = !navigator.userActivation || navigator.userActivation.isActive;
      if (isActive && /iPad|iPhone|iPod/.test(navigator.userAgent)) {
        const lbl = ensureIosHapticControl();
        if (lbl) lbl.click();
      }
    } catch (_) {
      // Haptics unavailable on host platform
    }
  }

  function playSoftFilteredTone(ctx, freqStart, freqEnd, durationSec, peakGain, delaySec = 0) {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, start + durationSec * 0.72);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, start);
    filter.Q.setValueAtTime(0.7, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + durationSec + 0.01);
  }

  function playSound(type) {
    // No sound on standard button/tab clicks — crisp haptic only
    if (type === 'click') {
      triggerHaptic('light');
      return;
    }

    triggerHaptic(type === 'success' ? 'success' : 'medium');
    if (!state.prefs || state.prefs.audioEnabled === false) return;

    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      if (type === 'water') {
        // Gentle iOS droplet resonance (muted sine harmonic lift)
        playSoftFilteredTone(audioCtx, 784, 1174.66, 0.11, 0.045, 0);
        playSoftFilteredTone(audioCtx, 1174.66, 1174.66, 0.09, 0.022, 0.04);
      } else if (type === 'check') {
        // iOS Reminders crisp organic pop (warm muffled marimba tap)
        playSoftFilteredTone(audioCtx, 659.25, 880, 0.075, 0.048, 0);
      } else if (type === 'success') {
        // Apple Pay / completion soft two-tone crystal chime
        playSoftFilteredTone(audioCtx, 659.25, 659.25, 0.14, 0.042, 0);
        playSoftFilteredTone(audioCtx, 987.77, 987.77, 0.18, 0.045, 0.065);
      }
    } catch (err) {
      // Audio not permitted or suspended, ignore gracefully
    }
  }

  // Global subtle haptic feedback across interactive UI surfaces without click noise
  document.addEventListener('pointerdown', (e) => {
    const target = e.target.closest('button, [role="button"], .nav-item, .qa-grid-tile, .home-action-item, .task-item, .rem-row-item, .note-bento-card');
    if (target) triggerHaptic('light');
  }, { passive: true });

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
      const myName = (state.user && state.user.username) ? state.user.username.toLowerCase() : 'dhyey';
      filtered = filtered.filter((t) =>
        Boolean(t.assigned_to_user_id || t.assigned_to_username ||
          (t.assigned_by_username && t.assigned_by_username.toLowerCase() !== myName))
      );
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
    document.querySelectorAll('.dynamic-ctx-menu').forEach((m) => m.remove());
    document.querySelectorAll('.task-context-menu:not(.dynamic-ctx-menu)').forEach((m) => m.classList.add('hidden'));
  }

  function mountFloatingContextMenu(menu, triggerBtn, ownerId) {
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

  function openTaskContextMenu(taskId, triggerBtn) {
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

  function toLocalYmd(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    if (isNaN(d.getTime())) return toLocalYmd(new Date());
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function syncTaskCategoryPills(val) {
    const norm = (val || 'work').toLowerCase();
    const catSelect = document.getElementById('task-category-select');
    if (catSelect) catSelect.value = norm;
    document.querySelectorAll('#task-cat-pills .task-form-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.catVal === norm);
    });
  }

  function syncTaskPriorityPills(val) {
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

  function syncTaskDueDateUI(isoOrYmd) {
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

  function syncTaskAssignUI() {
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

  function resetTaskModalForm() {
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

  function openEditTaskModal(taskId) {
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
    if (SAMPLE_TASK_IDS.has(id)) {
      state.deletedTaskIds = (state.deletedTaskIds || []).filter((x) => x !== id);
      saveStorage(STORAGE_KEY_DELETED_TASKS, state.deletedTaskIds);
      return;
    }
    const base = getBackendBaseUrl();
    try {
      let key = await ensureApiKey();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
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
        res = await fetch(`${base}/api/tasks/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${key}`,
            'Accept': 'application/json'
          }
        }).catch(() => null);
      }

      if (res && (res.ok || res.status === 404)) {
        state.deletedTaskIds = (state.deletedTaskIds || []).filter((x) => x !== id);
        saveStorage(STORAGE_KEY_DELETED_TASKS, state.deletedTaskIds);
      }
    } catch (e) {
      console.warn('Offline delete fallback:', e);
    }
  }

  function deleteTask(id) {
    closeTaskContextMenus();
    if (!Array.isArray(state.deletedTaskIds)) state.deletedTaskIds = [];
    if (!state.deletedTaskIds.includes(id)) {
      state.deletedTaskIds.push(id);
      saveStorage(STORAGE_KEY_DELETED_TASKS, state.deletedTaskIds);
    }
    state.tasks = state.tasks.filter((t) => t.id !== id);
    saveStorage(STORAGE_KEY_TASKS, state.tasks);
    playSound('click');
    renderTasks();
    renderFriendsList();
    showToast('Task deleted', 'info');

    deleteTaskFromCloud(id);
  }

  function addTask(title, category, priority, assignedToUserId, assignedToUsername, description = '', dueAt = null) {
    const myUsername = (state.user && state.user.username) ? state.user.username : 'dhyey';
    const myUserId = (state.user && state.user.id) ? state.user.id : 'dhyey';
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

  function syncReminderModalUI() {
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

  function openReminderModal(remId = null) {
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

  async function syncReminderToCloud(rem, isDelete = false) {
    if (!rem || /^r[1-4]$/.test(rem.id)) return;
    const base = getBackendBaseUrl();
    try {
      const key = await ensureApiKey();
      if (isDelete) {
        await fetch(`${base}/api/reminders/${encodeURIComponent(rem.id)}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${key}` }
        }).catch(() => {});
        return;
      }
      const datePart = rem.date || toLocalYmd(new Date());
      const timePart = rem.time || '09:00';
      const iso = new Date(`${datePart}T${timePart}:00`).toISOString();
      await fetch(`${base}/api/reminders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
        body: JSON.stringify({
          id: /^[0-9a-f-]{36}$/i.test(rem.id) ? rem.id : undefined,
          title: rem.title,
          scheduled_at: iso,
          recurrence_rule: rem.recurrence || 'daily',
          category: 'personal',
          is_enabled: Boolean(rem.is_enabled)
        })
      }).catch(() => {});
    } catch {}
  }

  function addReminder(title, time, recurrence, dateStr = null, isEnabled = true) {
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
          const deletedSet = new Set(Array.isArray(state.deletedTaskIds) ? state.deletedTaskIds : []);
          const cloudTasks = body.data
            .filter((t) => !deletedSet.has(t.id))
            .map(t => ({
              ...t,
              is_completed: Boolean(t.is_completed),
              _isSynced: true,
              _needsCloudSync: false
            }));

          // When cloud returns real data, dismiss sample placeholder tasks!
          // Only keep genuine local tasks (created offline) that are marked as needing cloud push
          const cloudIds = new Set(cloudTasks.map(t => t.id));
          const unsyncedLocal = (state.tasks || []).filter(
            t => !SAMPLE_TASK_IDS.has(t.id) && !deletedSet.has(t.id) && !cloudIds.has(t.id) && t._needsCloudSync === true
          );

          state.tasks = [...cloudTasks, ...unsyncedLocal];
          saveStorage(STORAGE_KEY_TASKS, state.tasks);
          renderTasks();
          renderFriendsList();
          updateConnectionStatus(true);
          if (showToastFeedback) {
            showToast(`Synced ${state.tasks.length} tasks with Siri Cloud! ☁️`, 'success');
          }
        }
      }

      // Retry any pending cloud task deletions so deleted items stay deleted
      if (Array.isArray(state.deletedTaskIds) && state.deletedTaskIds.length > 0) {
        for (const delId of [...state.deletedTaskIds]) {
          deleteTaskFromCloud(delId).catch(() => {});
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

    const settingsName = document.getElementById('settings-account-name');
    const settingsSub = document.getElementById('settings-account-sub');
    const settingsInitials = document.getElementById('settings-account-initials');

    if (state.user && state.token) {
      if (userAuthPill) userAuthPill.classList.add('logged-in');
      const fullName = state.user.name || 'Synvy User';
      const initial = (state.user.name || state.user.email || 'U').charAt(0).toUpperCase();
      const parts = fullName.trim().split(/\s+/);
      const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : initial;
      if (nameSpan) nameSpan.textContent = state.user.name ? state.user.name.split(' ')[0] : 'Account';
      if (avatarIcon) avatarIcon.textContent = initial;
      if (accountName) accountName.textContent = fullName;
      if (accountEmail) accountEmail.textContent = state.user.email || '';
      if (accountId) accountId.textContent = state.user.id || '';
      if (accountAvatarChar) accountAvatarChar.textContent = initial;
      if (settingsName) settingsName.textContent = fullName.split(' ')[0];
      if (settingsSub) settingsSub.textContent = state.user.email || 'Manage your account';
      if (settingsInitials) settingsInitials.textContent = initials;
    } else {
      if (userAuthPill) userAuthPill.classList.remove('logged-in');
      if (nameSpan) nameSpan.textContent = 'Sign In';
      if (avatarIcon) avatarIcon.innerHTML = '<i class="fa-solid fa-user" aria-hidden="true"></i>';
      if (accountName) accountName.textContent = 'Guest / Siri Default';
      if (accountEmail) accountEmail.textContent = 'user@synvy.local';
      if (accountId) accountId.textContent = 'user_siri_default';
      if (accountAvatarChar) accountAvatarChar.textContent = 'G';
      if (settingsName) settingsName.textContent = 'Dhyey';
      if (settingsSub) settingsSub.textContent = 'Manage your account';
      if (settingsInitials) settingsInitials.textContent = 'DK';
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

  function getNoteCategoryOutlineIcon(catName) {
    const c = (catName || 'Personal').toLowerCase();
    if (c === 'work') return 'fa-solid fa-briefcase';
    if (c === 'study') return 'fa-solid fa-graduation-cap';
    if (c === 'ideas') return 'fa-regular fa-lightbulb';
    if (c === 'health') return 'fa-regular fa-heart';
    return 'fa-regular fa-user';
  }

  function updateNoteSaveStatus(status) {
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

  function syncNotePinUI(isPinned) {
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

  function inlineMdToHTML(text) {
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

  function makeCheckRowEl(textHtml, isChecked) {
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

  function makeBulletRowEl(textHtml) {
    const row = document.createElement('div');
    row.className = 'note-bullet-row';
    row.innerHTML = `
      <span class="note-bullet-dot" contenteditable="false">•</span>
      <span class="note-bullet-text">${textHtml || '<br>'}</span>
    `;
    return row;
  }

  function markdownToRichHTML(md) {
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

  function serializeInlineNodes(node) {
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

  function richHTMLToMarkdown(rootEl) {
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

  function syncRichEditorToTextarea(markUnsaved = true) {
    const richEl = document.getElementById('note-rich-editor');
    const textarea = document.getElementById('note-content-input');
    if (richEl && textarea) {
      textarea.value = richHTMLToMarkdown(richEl);
    }
    if (markUnsaved) updateNoteSaveStatus('unsaved');
  }

  function showNotesListView() {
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

  function openNoteEditor(noteId = null) {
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

  function setEditorCategory(catName) {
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

  function renderEditorTags() {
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

  function addEditorTag(rawTag) {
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

  async function saveCurrentNote() {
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

  function getActiveEditorBlock(richEl) {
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

  function placeCaretAtEnd(el) {
    if (!el) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function applyFormatting(format) {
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

  let speechRecognitionObj = null;

  function toggleVoiceDictation() {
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
    document.body.classList.remove('editing-note-mode');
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

    if (viewName === 'friends') {
      renderFriendsList();
      fetchFriendsFromCloud();
      fetchFriendRequestsFromCloud();
    }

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

  let friendsSearchQuery = '';
  let friendsActiveTab = 'friends';

  function getFriendInitials(friend) {
    const raw = (friend.name || friend.username || 'F').trim();
    const parts = raw.split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return raw.slice(0, 2).toUpperCase();
  }

  function renderFriendsList() {
    const container = document.getElementById('friends-list-container');
    const manageList = document.getElementById('friends-manage-list');
    const countEl = document.getElementById('friends-count');
    const pageCountLabel = document.getElementById('friends-page-count-label');
    const myHandleEl = document.getElementById('my-unique-handle');
    const myUsername = (state.user && state.user.username) ? state.user.username : 'dhyey';
    const myUserId = (state.user && state.user.id) ? state.user.id : 'dhyey';

    if (myHandleEl) myHandleEl.textContent = `@${myUsername}`;
    const totalFriends = state.friends ? state.friends.length : 0;
    if (countEl) countEl.textContent = totalFriends;
    if (pageCountLabel) pageCountLabel.textContent = `${totalFriends} ${totalFriends === 1 ? 'friend' : 'friends'}`;

    const q = (friendsSearchQuery || '').trim().toLowerCase();
    const filteredFriends = (state.friends || []).filter((f) => {
      if (!q) return true;
      return (f.name || '').toLowerCase().includes(q) || (f.username || '').toLowerCase().includes(q);
    });

    const tones = ['cream', 'mint', 'lav', 'blush'];

      if (container) {
      if (filteredFriends.length === 0) {
        container.innerHTML = `
          <div class="warm-empty-state" style="padding:24px 12px;">
            <span class="warm-empty-badge tone-mint"><i class="fa-solid fa-user-group"></i></span>
            <h4 class="warm-empty-title">${q ? 'No matching friends' : 'No friends yet'}</h4>
            <p class="warm-empty-desc">${q ? 'Try another name or @username.' : 'Add friends to collaborate, share tasks, and stay in sync.'}</p>
            <button type="button" class="warm-empty-cta tone-mint" id="btn-empty-add-friend">+ Add friend</button>
          </div>`;
      } else {
        container.innerHTML = filteredFriends.map((f, idx) => {
          const activeCount = (state.tasks || []).filter((t) =>
            !t.is_completed && (
              (t.assigned_to_user_id && t.assigned_to_user_id === f.id) ||
              (t.assigned_to_username && t.assigned_to_username.toLowerCase() === (f.username || '').toLowerCase())
            )
          ).length;
          const activeLabel = activeCount === 0
            ? 'No active tasks'
            : `${activeCount} active ${activeCount === 1 ? 'task' : 'tasks'}`;
          const tone = tones[idx % tones.length];
          return `
            <div class="friend-warm-row" data-friend-id="${escapeHTML(f.id)}">
              <div class="friend-warm-avatar tone-${tone}">${escapeHTML(getFriendInitials(f))}</div>
              <div class="friend-warm-info">
                <div class="friend-warm-name">${escapeHTML(f.name || f.username)}</div>
                <div class="friend-warm-sub">${escapeHTML(activeLabel)}</div>
              </div>
              <button type="button" class="friend-assign-pill${idx === 0 ? ' is-primary' : ''}" data-quick-assign-friend="${escapeHTML(f.id)}" data-friend-username="${escapeHTML(f.username)}">
                Assign
              </button>
            </div>`;
        }).join('');
      }
    }

    if (manageList) {
      if (!state.friends || state.friends.length === 0) {
        manageList.innerHTML = `<div style="font-size: 12px; color: var(--muted); text-align: center; padding: 10px 0;">No connected friends yet.</div>`;
      } else {
        manageList.innerHTML = state.friends.map((f, idx) => {
          const tone = tones[idx % tones.length];
          return `
            <div class="friend-manage-row" data-friend-id="${escapeHTML(f.id)}">
              <div class="friend-warm-avatar tone-${tone}" style="width:34px;height:34px;font-size:12px;">${escapeHTML(getFriendInitials(f))}</div>
              <div class="friend-warm-info">
                <div class="friend-warm-name" style="font-size:13.5px;">${escapeHTML(f.name || f.username)}</div>
                <div class="friend-warm-sub">@${escapeHTML(f.username)}</div>
              </div>
              <button type="button" class="task-delete-btn" data-remove-friend="${escapeHTML(f.id)}" title="Remove friend" aria-label="Remove friend">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>`;
        }).join('');
      }
    }

    // Delegation counters & delegated tasks list
    const assignedByYou = (state.tasks || []).filter((t) =>
      t.assigned_to_user_id || t.assigned_to_username
    );
    const assignedToYou = (state.tasks || []).filter((t) =>
      (t.assigned_to_user_id && t.assigned_to_user_id === myUserId) ||
      (t.assigned_to_username && t.assigned_to_username.toLowerCase() === myUsername.toLowerCase())
    );

    const byCountEl = document.getElementById('friends-assigned-by-count');
    const toCountEl = document.getElementById('friends-assigned-to-count');
    const reqCountEl = document.getElementById('friends-requests-count');
    const incLabelEl = document.getElementById('friends-incoming-label');

    if (byCountEl) byCountEl.textContent = assignedByYou.length;
    if (toCountEl) toCountEl.textContent = assignedToYou.length;
    if (reqCountEl) reqCountEl.textContent = assignedToYou.filter((t) => !t.is_completed).length;
    if (incLabelEl) {
      const pend = assignedToYou.filter((t) => !t.is_completed).length;
      incLabelEl.textContent = `${pend} pending`;
    }

    const delListEl = document.getElementById('friends-delegated-list');
    if (delListEl) {
      const delItems = assignedByYou.filter((t) => {
        if (!q) return true;
        return (t.title || '').toLowerCase().includes(q) || (t.assigned_to_username || '').toLowerCase().includes(q);
      }).slice(0, 4);

      if (!delItems.length) {
        delListEl.innerHTML = `<div class="friends-del-empty">No delegated tasks yet — tap <strong>Assign</strong> next to any friend.</div>`;
      } else {
        delListEl.innerHTML = delItems.map((t) => {
          const matchedFriend = (state.friends || []).find((f) =>
            f.id === t.assigned_to_user_id || (f.username || '').toLowerCase() === (t.assigned_to_username || '').toLowerCase()
          );
          const friendLabel = matchedFriend ? (matchedFriend.name || matchedFriend.username) : (t.assigned_to_username ? `@${t.assigned_to_username}` : 'Collaborator');
          const dueLabel = formatTaskDueLabel(t);
          const isDone = Boolean(t.is_completed);
          const isHigh = !isDone && (t.priority || '').toLowerCase() === 'high';
          const statusText = isDone ? 'Done' : isHigh ? 'In progress' : 'Pending';
          const statusTone = isDone ? 'mint' : isHigh ? 'cream' : 'lav';

          return `
            <div class="friends-del-task-row${isDone ? ' is-done' : ''}" data-del-task-id="${escapeHTML(t.id)}">
              <button type="button" class="friends-del-check${isDone ? ' checked' : ''}" data-del-toggle="${escapeHTML(t.id)}" aria-label="Toggle task completion">
                ${isDone ? '<i class="fa-solid fa-check"></i>' : ''}
              </button>
              <div class="friends-del-task-body">
                <div class="friends-del-task-title">${escapeHTML(t.title)}</div>
                <div class="friends-del-task-meta">
                  <i class="fa-regular fa-calendar"></i>
                  <span>${escapeHTML(friendLabel)} &middot; ${escapeHTML(dueLabel)}</span>
                </div>
              </div>
              <span class="friends-status-pill tone-${statusTone}">${statusText}</span>
            </div>`;
        }).join('');
      }
    }

    const reqListEl = document.getElementById('friends-requests-list');
    if (reqListEl) {
      if (!assignedToYou.length) {
        reqListEl.innerHTML = `<div class="friends-del-empty">No incoming delegated tasks right now.</div>`;
      } else {
        reqListEl.innerHTML = assignedToYou.map((t) => {
          const fromLabel = t.assigned_by_username ? `@${t.assigned_by_username}` : 'Teammate';
          const dueLabel = formatTaskDueLabel(t);
          const isDone = Boolean(t.is_completed);
          return `
            <div class="friends-del-task-row${isDone ? ' is-done' : ''}" data-del-task-id="${escapeHTML(t.id)}">
              <button type="button" class="friends-del-check${isDone ? ' checked' : ''}" data-del-toggle="${escapeHTML(t.id)}" aria-label="Toggle task completion">
                ${isDone ? '<i class="fa-solid fa-check"></i>' : ''}
              </button>
              <div class="friends-del-task-body">
                <div class="friends-del-task-title">${escapeHTML(t.title)}</div>
                <div class="friends-del-task-meta">
                  <i class="fa-regular fa-user"></i>
                  <span>From ${escapeHTML(fromLabel)} &middot; ${escapeHTML(dueLabel)}</span>
                </div>
              </div>
              <span class="friends-status-pill tone-${isDone ? 'mint' : 'lav'}">${isDone ? 'Done' : 'Pending'}</span>
            </div>`;
        }).join('');
      }
    }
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
    syncTaskAssignUI();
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

    // Compact Central Synvy Emblem - Tap opens Quick Access sheet; Hold & Drag opens Radial Dial
    const centerEmblem = document.getElementById('nav-btn-center-emblem');
    const radialOverlay = document.getElementById('radial-dial-overlay');
    const radialStage = document.getElementById('radial-dial-stage');
    const radialSectorsG = document.getElementById('radial-dial-sectors');
    const radialHubIcon = document.getElementById('radial-dial-hub-icon');
    const radialHubLabel = document.getElementById('radial-dial-hub-label');
    const radialHubSub = document.getElementById('radial-dial-hub-sub');

    const RADIAL_DIAL_ITEMS = [
      { id: 'dashboard', label: 'Home', view: 'dashboard', icon: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>' },
      { id: 'tasks', label: 'Tasks', view: 'tasks', icon: '<rect x="3" y="3" width="18" height="18" rx="4"/><polyline points="8.5 12 11 14.5 15.5 9.5"/>' },
      { id: 'hydration', label: 'Water', view: 'hydration', icon: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>' },
      { id: 'reminders', label: 'Reminders', view: 'reminders', icon: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>' },
      { id: 'quick-add', label: 'New task', action: 'quick-add', icon: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>' },
      { id: 'siri', label: 'Siri', view: 'siri', icon: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>' },
      { id: 'notes', label: 'Notes', view: 'notes', icon: '<rect x="4" y="3" width="16" height="18" rx="3"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/>' },
      { id: 'friends', label: 'Friends', view: 'friends', icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' },
      { id: 'settings', label: 'Settings', view: 'settings', icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>' }
    ];

    const RADIAL_START_DEG = 126; // Clockwise from bottom-left across top (270deg) to bottom-right (54deg)
    const RADIAL_TOTAL_SPAN = 288;
    const RADIAL_GAP_DEG = 3.2;
    let radialSectorData = [];
    let radialHoldTimer = null;
    let radialDialActive = false;
    let radialStartX = 0;
    let radialStartY = 0;
    let radialDialCx = 0;
    let radialDialCy = 0;
    let activeRadialIndex = -1;
    let suppressNextMenuClick = false;

    function buildRoundedSectorPath(cx, cy, rIn, rOut, startDeg, endDeg, cornerR) {
      const toRad = (d) => (d * Math.PI) / 180;
      const dAngleOut = (cornerR / rOut) * (180 / Math.PI);
      const dAngleIn = (cornerR / rIn) * (180 / Math.PI);
      const a1 = toRad(startDeg);
      const a2 = toRad(endDeg);
      const ao1 = toRad(startDeg + dAngleOut);
      const ao2 = toRad(endDeg - dAngleOut);
      const ai1 = toRad(startDeg + dAngleIn);
      const ai2 = toRad(endDeg - dAngleIn);

      const p1 = [cx + (rIn + cornerR) * Math.cos(a1), cy + (rIn + cornerR) * Math.sin(a1)];
      const p2 = [cx + (rOut - cornerR) * Math.cos(a1), cy + (rOut - cornerR) * Math.sin(a1)];
      const p3 = [cx + rOut * Math.cos(ao1), cy + rOut * Math.sin(ao1)];
      const p4 = [cx + rOut * Math.cos(ao2), cy + rOut * Math.sin(ao2)];
      const p5 = [cx + (rOut - cornerR) * Math.cos(a2), cy + (rOut - cornerR) * Math.sin(a2)];
      const p6 = [cx + (rIn + cornerR) * Math.cos(a2), cy + (rIn + cornerR) * Math.sin(a2)];
      const p7 = [cx + rIn * Math.cos(ai2), cy + rIn * Math.sin(ai2)];
      const p8 = [cx + rIn * Math.cos(ai1), cy + rIn * Math.sin(ai1)];

      return [
        `M ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`,
        `L ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`,
        `Q ${(cx + rOut * Math.cos(a1)).toFixed(2)} ${(cy + rOut * Math.sin(a1)).toFixed(2)} ${p3[0].toFixed(2)} ${p3[1].toFixed(2)}`,
        `A ${rOut} ${rOut} 0 0 1 ${p4[0].toFixed(2)} ${p4[1].toFixed(2)}`,
        `Q ${(cx + rOut * Math.cos(a2)).toFixed(2)} ${(cy + rOut * Math.sin(a2)).toFixed(2)} ${p5[0].toFixed(2)} ${p5[1].toFixed(2)}`,
        `L ${p6[0].toFixed(2)} ${p6[1].toFixed(2)}`,
        `Q ${(cx + rIn * Math.cos(a2)).toFixed(2)} ${(cy + rIn * Math.sin(a2)).toFixed(2)} ${p7[0].toFixed(2)} ${p7[1].toFixed(2)}`,
        `A ${rIn} ${rIn} 0 0 0 ${p8[0].toFixed(2)} ${p8[1].toFixed(2)}`,
        `Q ${(cx + rIn * Math.cos(a1)).toFixed(2)} ${(cy + rIn * Math.sin(a1)).toFixed(2)} ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`,
        'Z'
      ].join(' ');
    }

    function renderRadialDialSectors() {
      if (!radialSectorsG) return;
      const svgNS = 'http://www.w3.org/2000/svg';
      radialSectorsG.innerHTML = '';
      radialSectorData = [];
      const count = RADIAL_DIAL_ITEMS.length;
      const slotSpan = RADIAL_TOTAL_SPAN / count;
      const cx = 160;
      const cy = 160;
      const rIn = 74;
      const rOut = 142;
      const iconR = (rIn + rOut) / 2;

      RADIAL_DIAL_ITEMS.forEach((item, idx) => {
        const sDeg = RADIAL_START_DEG + idx * slotSpan + RADIAL_GAP_DEG / 2;
        const eDeg = RADIAL_START_DEG + (idx + 1) * slotSpan - RADIAL_GAP_DEG / 2;
        const midDeg = (sDeg + eDeg) / 2;
        const midRad = (midDeg * Math.PI) / 180;

        const g = document.createElementNS(svgNS, 'g');
        g.setAttribute('class', 'radial-sector');
        g.dataset.radialIndex = String(idx);
        if (item.view) g.dataset.view = item.view;
        if (item.action) g.dataset.action = item.action;

        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('class', 'radial-sector-bg');
        path.setAttribute('d', buildRoundedSectorPath(cx, cy, rIn, rOut, sDeg, eDeg, 7));

        const ix = cx + iconR * Math.cos(midRad);
        const iy = cy + iconR * Math.sin(midRad);
        const iconSvg = document.createElementNS(svgNS, 'svg');
        iconSvg.setAttribute('class', 'radial-sector-icon');
        iconSvg.setAttribute('x', (ix - 10.5).toFixed(2));
        iconSvg.setAttribute('y', (iy - 10.5).toFixed(2));
        iconSvg.setAttribute('width', '21');
        iconSvg.setAttribute('height', '21');
        iconSvg.setAttribute('viewBox', '0 0 24 24');
        iconSvg.setAttribute('fill', 'none');
        iconSvg.setAttribute('stroke', 'currentColor');
        iconSvg.setAttribute('stroke-width', '1.85');
        iconSvg.setAttribute('stroke-linecap', 'round');
        iconSvg.setAttribute('stroke-linejoin', 'round');
        iconSvg.innerHTML = item.icon;

        g.appendChild(path);
        g.appendChild(iconSvg);
        radialSectorsG.appendChild(g);

        radialSectorData.push({
          ...item,
          idx,
          sDeg: RADIAL_START_DEG + idx * slotSpan,
          eDeg: RADIAL_START_DEG + (idx + 1) * slotSpan,
          tx: Math.cos(midRad) * 10,
          ty: Math.sin(midRad) * 10,
          el: g
        });
      });
    }

    function updateRadialHubReadout(idx) {
      if (!radialHubLabel || !radialHubSub || !radialHubIcon) return;
      if (idx >= 0 && radialSectorData[idx]) {
        const item = radialSectorData[idx];
        radialHubIcon.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${item.icon}</svg>`;
        radialHubLabel.textContent = item.label;
        radialHubSub.textContent = 'Release to open';
      } else {
        radialHubIcon.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="15" x2="17" y2="15"/></svg>';
        radialHubLabel.textContent = 'Menu';
        radialHubSub.textContent = 'Drag to select';
      }
    }

    function setActiveRadialSector(newIdx) {
      if (newIdx === activeRadialIndex) return;
      activeRadialIndex = newIdx;
      radialSectorData.forEach((sec, i) => {
        const isOn = i === newIdx;
        sec.el.classList.toggle('is-active', isOn);
        sec.el.style.transform = isOn ? `translate(${sec.tx.toFixed(1)}px, ${sec.ty.toFixed(1)}px) scale(1.03)` : '';
      });
      if (newIdx >= 0) triggerHaptic('selection');
      updateRadialHubReadout(newIdx);
    }

    function openRadialDial() {
      if (!radialOverlay || !radialStage || !centerEmblem) return;
      if (radialSectorData.length === 0) renderRadialDialSectors();
      if (circularNavOverlay && circularNavOverlay.classList.contains('open')) closeCircularNav();

      const btnRect = centerEmblem.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      radialDialCx = Math.min(vw - 172, Math.max(172, btnRect.left + btnRect.width / 2));
      radialDialCy = Math.min(vh - 178, Math.max(174, btnRect.top - 104));

      radialStage.style.left = `${radialDialCx}px`;
      radialStage.style.top = `${radialDialCy}px`;

      radialSectorData.forEach((sec) => {
        sec.el.classList.toggle('is-current-view', Boolean(sec.view && sec.view === state.activeView));
      });

      radialDialActive = true;
      setActiveRadialSector(-1);
      radialOverlay.classList.add('open');
      radialOverlay.setAttribute('aria-hidden', 'false');
      triggerHaptic('medium');
    }

    function closeRadialDial() {
      radialDialActive = false;
      setActiveRadialSector(-1);
      if (radialOverlay) {
        radialOverlay.classList.remove('open');
        radialOverlay.setAttribute('aria-hidden', 'true');
      }
    }

    function hitTestRadialPointer(clientX, clientY) {
      const dx = clientX - radialDialCx;
      const dy = clientY - radialDialCy;
      const dist = Math.hypot(dx, dy);
      if (dist < 38) return -1;

      // Convert atan2 (-180..180) into continuous [RADIAL_START_DEG, RADIAL_START_DEG + 360)
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      if (deg < RADIAL_START_DEG) deg += 360;

      for (const sec of radialSectorData) {
        if (deg >= sec.sDeg && deg <= sec.eDeg) return sec.idx;
      }
      return -1;
    }

    if (centerEmblem) {
      centerEmblem.addEventListener('contextmenu', (e) => e.preventDefault());

      centerEmblem.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        radialStartX = e.clientX;
        radialStartY = e.clientY;
        clearTimeout(radialHoldTimer);
        radialHoldTimer = setTimeout(() => {
          openRadialDial();
          const initialHit = hitTestRadialPointer(radialStartX, radialStartY);
          if (initialHit >= 0) setActiveRadialSector(initialHit);
        }, 210);
      });

      window.addEventListener('pointermove', (e) => {
        if (!radialHoldTimer && !radialDialActive) return;
        const moved = Math.hypot(e.clientX - radialStartX, e.clientY - radialStartY);
        if (!radialDialActive && radialHoldTimer && moved >= 12) {
          clearTimeout(radialHoldTimer);
          radialHoldTimer = null;
          openRadialDial();
        }
        if (radialDialActive) {
          setActiveRadialSector(hitTestRadialPointer(e.clientX, e.clientY));
        }
      }, { passive: true });

      const finishRadialGesture = (shouldExecute) => {
        if (radialHoldTimer) {
          clearTimeout(radialHoldTimer);
          radialHoldTimer = null;
        }
        if (!radialDialActive) return;
        const chosen = activeRadialIndex >= 0 ? radialSectorData[activeRadialIndex] : null;
        suppressNextMenuClick = true;
        setTimeout(() => { suppressNextMenuClick = false; }, 120);
        closeRadialDial();

        if (shouldExecute && chosen) {
          playSound('check');
          if (chosen.view) {
            switchView(chosen.view);
          } else if (chosen.action === 'quick-add') {
            resetTaskModalForm();
            openModal('modal-task');
          }
        }
      };

      window.addEventListener('pointerup', () => finishRadialGesture(true));
      window.addEventListener('pointercancel', () => finishRadialGesture(false));

      centerEmblem.addEventListener('click', (e) => {
        e.stopPropagation();
        if (suppressNextMenuClick) {
          suppressNextMenuClick = false;
          return;
        }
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
        switchView('friends');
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

    // Friends View & Add Friend Modal Actions
    const btnFriendsModal = document.getElementById('btn-friends-modal');
    if (btnFriendsModal) {
      btnFriendsModal.addEventListener('click', () => switchView('friends'));
    }

    const btnFriendsAddOpen = document.getElementById('btn-friends-add-open');
    if (btnFriendsAddOpen) {
      btnFriendsAddOpen.addEventListener('click', () => {
        renderFriendsList();
        openModal('modal-friends');
        fetchFriendsFromCloud();
      });
    }

    const btnFriendsReqAdd = document.getElementById('btn-friends-requests-add');
    if (btnFriendsReqAdd) {
      btnFriendsReqAdd.addEventListener('click', () => {
        renderFriendsList();
        openModal('modal-friends');
      });
    }

    const friendsSearchInput = document.getElementById('friends-search-input');
    if (friendsSearchInput) {
      friendsSearchInput.addEventListener('input', (e) => {
        friendsSearchQuery = e.target.value || '';
        renderFriendsList();
      });
    }

    const friendsTabStrip = document.getElementById('friends-tab-strip');
    if (friendsTabStrip) {
      friendsTabStrip.querySelectorAll('.friends-seg-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          friendsTabStrip.querySelectorAll('.friends-seg-tab').forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');
          friendsActiveTab = tab.dataset.friendsTab || 'friends';
          const mainPanel = document.getElementById('friends-tab-panel');
          const reqPanel = document.getElementById('friends-requests-panel');
          if (mainPanel) mainPanel.classList.toggle('hidden', friendsActiveTab !== 'friends');
          if (reqPanel) reqPanel.classList.toggle('hidden', friendsActiveTab !== 'requests');
        });
      });
    }

    const btnFriendsViewAll = document.getElementById('btn-friends-view-all');
    if (btnFriendsViewAll) {
      btnFriendsViewAll.addEventListener('click', () => {
        state.currentFilter = 'assigned';
        document.querySelectorAll('#tasks-filter-bar .filter-pill').forEach((p) => {
          p.classList.toggle('active', p.dataset.filter === 'assigned');
        });
        renderTasks();
        switchView('tasks');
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

      const delToggleBtn = e.target.closest('[data-del-toggle]');
      if (delToggleBtn) {
        const taskId = delToggleBtn.dataset.delToggle;
        if (taskId) {
          toggleTask(taskId);
          renderFriendsList();
        }
        return;
      }

      const quickAssignBtn = e.target.closest('[data-quick-assign-friend]');
      if (quickAssignBtn) {
        const friendId = quickAssignBtn.dataset.quickAssignFriend;
        closeAllModals();
        resetTaskModalForm();
        openModal('modal-task');
        populateAssignDropdown();
        const assignSelect = document.getElementById('task-assign-select');
        if (assignSelect) assignSelect.value = friendId;
        syncTaskAssignUI();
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
      btnSiriSetupPill.addEventListener('click', () => openModal('modal-siri-setup'));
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

    // Settings Expandable Drawers & Row Interactions
    document.querySelectorAll('[data-settings-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.settingsDrawer;
        const targetEl = document.getElementById(targetId);
        if (!targetEl) return;
        const willOpen = targetEl.classList.contains('hidden');
        document.querySelectorAll('#view-settings .settings-drawer').forEach((d) => d.classList.add('hidden'));
        if (willOpen) {
          targetEl.classList.remove('hidden');
          playSound('click');
        }
      });
    });

    const btnSettingsNotifs = document.getElementById('btn-settings-notifications');
    if (btnSettingsNotifs) btnSettingsNotifs.addEventListener('click', () => switchView('notifications'));

    const btnSettingsSiri = document.getElementById('btn-settings-siri');
    if (btnSettingsSiri) btnSettingsSiri.addEventListener('click', () => switchView('siri'));

    const btnSettingsCloudSyncNow = document.getElementById('btn-settings-cloud-sync-now');
    if (btnSettingsCloudSyncNow) {
      btnSettingsCloudSyncNow.addEventListener('click', () => {
        showToast('Syncing with cloud...', 'info');
        syncAllWithCloud(true);
      });
    }

    const btnExportLocal = document.getElementById('btn-export-local-json');
    if (btnExportLocal) {
      btnExportLocal.addEventListener('click', () => {
        try {
          const payload = JSON.stringify({
            exportedAt: new Date().toISOString(),
            tasks: state.tasks,
            waterLogs: state.waterLogs,
            reminders: state.reminders,
            notes: state.notes,
            prefs: state.prefs
          }, null, 2);
          const blob = new Blob([payload], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `synvy-backup-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          showToast('Data exported!', 'success');
        } catch (err) {
          showToast('Export failed', 'info');
        }
      });
    }

    const hapticSwitch = document.getElementById('pref-haptic-switch');
    const audioSwitch = document.getElementById('pref-audio-switch');
    const audioSelectEl = document.getElementById('setting-audio-toggle');
    if (hapticSwitch) {
      hapticSwitch.checked = state.prefs.hapticsEnabled !== false;
      hapticSwitch.addEventListener('change', () => {
        state.prefs.hapticsEnabled = hapticSwitch.checked;
        saveStorage(STORAGE_KEY_PREFS, state.prefs);
        playSound('click');
      });
    }
    if (audioSwitch) {
      audioSwitch.checked = state.prefs.audioEnabled !== false;
      if (audioSelectEl) audioSelectEl.value = audioSwitch.checked ? 'enabled' : 'disabled';
      audioSwitch.addEventListener('change', () => {
        state.prefs.audioEnabled = audioSwitch.checked;
        if (audioSelectEl) audioSelectEl.value = audioSwitch.checked ? 'enabled' : 'disabled';
        saveStorage(STORAGE_KEY_PREFS, state.prefs);
        if (audioSwitch.checked) playSound('check');
      });
    }

    // Settings Top-Right More Menu
    const btnSettingsMore = document.getElementById('btn-settings-more');
    const settingsMoreMenu = document.getElementById('settings-more-menu');
    if (btnSettingsMore && settingsMoreMenu) {
      btnSettingsMore.addEventListener('click', (e) => {
        e.stopPropagation();
        settingsMoreMenu.classList.toggle('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!settingsMoreMenu.contains(e.target) && e.target !== btnSettingsMore && !btnSettingsMore.contains(e.target)) {
          settingsMoreMenu.classList.add('hidden');
        }
      });
    }
    const btnMenuSync = document.getElementById('btn-settings-menu-sync');
    if (btnMenuSync) {
      btnMenuSync.addEventListener('click', () => {
        if (settingsMoreMenu) settingsMoreMenu.classList.add('hidden');
        showToast('Syncing with cloud...', 'info');
        syncAllWithCloud(true);
      });
    }
    const btnMenuApiKey = document.getElementById('btn-settings-menu-apikey');
    if (btnMenuApiKey) {
      btnMenuApiKey.addEventListener('click', () => {
        if (settingsMoreMenu) settingsMoreMenu.classList.add('hidden');
        document.querySelectorAll('#view-settings .settings-drawer').forEach((d) => d.classList.add('hidden'));
        const siriCard = document.getElementById('setting-card-siri');
        if (siriCard) {
          siriCard.classList.remove('hidden');
          siriCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }
    const btnMenuInstall = document.getElementById('btn-settings-menu-install');
    if (btnMenuInstall) {
      btnMenuInstall.addEventListener('click', () => {
        if (settingsMoreMenu) settingsMoreMenu.classList.add('hidden');
        openModal('modal-install');
      });
    }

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
        const waterSubEl = document.getElementById('settings-water-goal-sub');

        if (goalInput) state.prefs.dailyWaterGoal = parseInt(goalInput.value, 10) || 2000;
        if (urlInput) state.prefs.backendUrl = urlInput.value.trim();
        if (audioSelect) state.prefs.audioEnabled = audioSelect.value === 'enabled';

        saveStorage(STORAGE_KEY_PREFS, state.prefs);
        if (waterSubEl) waterSubEl.textContent = `${(state.prefs.dailyWaterGoal || 2000).toLocaleString()} ml`;
        const prefsDrawer = document.getElementById('setting-card-prefs');
        if (prefsDrawer) prefsDrawer.classList.add('hidden');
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
    const waterGoalSubEl = document.getElementById('settings-water-goal-sub');
    if (waterGoalSubEl) {
      waterGoalSubEl.textContent = `${(state.prefs.dailyWaterGoal || 2000).toLocaleString()} ml`;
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
  let notifFilter = 'all';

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
    const toggleInput = document.getElementById('notif-push-toggle');
    const subEl = document.getElementById('notif-push-sub');
    const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    const enabled = perm === 'granted' && state.prefs.pushEnabled !== false;

    if (chip) {
      chip.className = 'notif-chip hidden' + (perm === 'granted' ? ' ok' : perm === 'denied' ? ' blocked' : '');
      chip.textContent = perm === 'granted' ? 'Enabled' : perm === 'denied' ? 'Blocked' : perm === 'unsupported' ? 'Unsupported' : 'Permission Required';
    }
    if (toggleInput) {
      toggleInput.checked = enabled || (perm === 'default' && state.prefs.pushEnabled !== false);
    }
    if (subEl) {
      subEl.textContent = perm === 'denied'
        ? 'Permission blocked in browser settings'
        : 'Reminders and activity';
    }
  }

  function getNotifDateGroup(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'Today';
    const now = new Date();
    const todayKey = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const itemKey = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((todayKey - itemKey) / 86400000);
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return 'Earlier';
  }

  function formatNotifTimestamp(iso, group) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'Just now';
    const timeStr = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    if (group === 'Today') return timeStr;
    if (group === 'Yesterday') return `Yesterday, ${timeStr}`;
    return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${timeStr}`;
  }

  function getNotifVisual(a) {
    const text = `${a.title || ''} ${a.body || ''}`.toLowerCase();
    const t = (a.type || '').toLowerCase();
    if (t === 'water' || text.includes('hydrat') || text.includes('water') || text.includes('ml')) {
      return { icon: 'fa-droplet', tone: 'mint', view: 'hydration' };
    }
    if (t === 'assign' || text.includes('assign') || text.includes('friend')) {
      return { icon: 'fa-user-group', tone: 'cream', view: 'tasks' };
    }
    if (t === 'success' || text.includes('completed') || text.includes('done') || text.includes('task')) {
      return { icon: 'fa-regular fa-square-check', tone: 'mint', view: 'tasks', rawIconClass: true };
    }
    if (t === 'reminder' || text.includes('reminder') || text.includes('sync') || text.includes('schedule')) {
      return { icon: 'fa-regular fa-bell', tone: 'lav', view: 'reminders', rawIconClass: true };
    }
    return { icon: 'fa-regular fa-bell', tone: 'blush', view: null, rawIconClass: true };
  }

  function renderNotifications() {
    const list = document.getElementById('notif-list');
    const count = document.getElementById('notif-count');
    if (count) count.textContent = alertLog.length;
    updatePushChip();
    if (!list) return;

    const visibleItems = notifFilter === 'unread'
      ? alertLog.filter((a) => !a.read)
      : alertLog;

    if (!visibleItems.length) {
      list.innerHTML = `<div class="notif-empty-state"><i class="fa-regular fa-bell-slash"></i><p>${notifFilter === 'unread' ? 'All caught up — no unread notifications.' : 'No notifications yet.'}</p></div>`;
      return;
    }

    const groups = { Today: [], Yesterday: [], Earlier: [] };
    visibleItems.forEach((a) => {
      const grp = getNotifDateGroup(a.ts);
      groups[grp].push(a);
    });

    const groupOrder = ['Today', 'Yesterday', 'Earlier'];
    list.innerHTML = groupOrder.filter((g) => groups[g].length > 0).map((grp) => {
      const rowsHtml = groups[grp].map((a) => {
        const vis = getNotifVisual(a);
        const iconHtml = vis.rawIconClass
          ? `<i class="${vis.icon}"></i>`
          : `<i class="fa-solid ${vis.icon}"></i>`;
        return `
          <button type="button" class="notif-row ${a.read ? '' : 'unread'}" data-alert-id="${escapeHTML(a.id)}" data-target-view="${vis.view || ''}">
            <div class="notif-row-icon tone-${vis.tone}">${iconHtml}</div>
            <div class="notif-row-body">
              <div class="notif-row-title">${escapeHTML(a.title)}</div>
              <div class="notif-row-text">${escapeHTML(a.body)}</div>
              <div class="notif-row-time">${escapeHTML(formatNotifTimestamp(a.ts, grp))}</div>
            </div>
            <div class="notif-row-right">
              ${a.read ? '' : '<span class="notif-unread-dot" aria-label="Unread"></span>'}
              <i class="fa-solid fa-chevron-right notif-row-arrow"></i>
            </div>
          </button>`;
      }).join('');

      return `
        <div class="notif-group-block">
          <h3 class="notif-group-heading">${grp}</h3>
          <div class="notif-group-rows">${rowsHtml}</div>
        </div>`;
    }).join('');

    list.querySelectorAll('.notif-row').forEach((row) => {
      row.addEventListener('click', () => {
        const id = row.dataset.alertId;
        const targetView = row.dataset.targetView;
        const item = alertLog.find((x) => x.id === id);
        if (item && !item.read) {
          item.read = true;
          saveStorage(STORAGE_KEY_ALERTS, alertLog);
          updateNotifBadge();
        }
        playSound('click');
        if (targetView) {
          switchView(targetView);
        } else {
          renderNotifications();
        }
      });
    });
  }

  function initNotifications() {
    const enable = document.getElementById('btn-enable-push');
    const pushToggle = document.getElementById('notif-push-toggle');
    const test = document.getElementById('btn-send-test-push');
    const markAll = document.getElementById('btn-mark-all-read');
    const menuMarkAll = document.getElementById('btn-notif-menu-markread');
    const menuClear = document.getElementById('btn-notif-clear-all');
    const toggle = document.getElementById('btn-notif-toggle');
    const moreMenu = document.getElementById('notif-more-menu');
    const filterWrap = document.getElementById('notif-filter-pills');

    async function handlePushPermission() {
      if (!('Notification' in window)) {
        showToast('Push is not supported in this browser', 'info');
        return;
      }
      try {
        await Notification.requestPermission();
      } catch (e) { /* ignore */ }
      if (Notification.permission === 'granted') {
        state.prefs.pushEnabled = true;
        savePreferences(state.prefs);
      }
      updatePushChip();
      showToast(Notification.permission === 'granted' ? 'Push notifications enabled!' : 'Push permission not granted', 'info');
    }

    if (enable) {
      enable.addEventListener('click', () => {
        if (moreMenu) moreMenu.classList.add('hidden');
        handlePushPermission();
      });
    }

    if (pushToggle) {
      pushToggle.addEventListener('change', async () => {
        if (pushToggle.checked) {
          state.prefs.pushEnabled = true;
          savePreferences(state.prefs);
          if ('Notification' in window && Notification.permission === 'default') {
            await handlePushPermission();
          } else {
            playSound('check');
            updatePushChip();
          }
        } else {
          state.prefs.pushEnabled = false;
          savePreferences(state.prefs);
          playSound('click');
          updatePushChip();
          showToast('Push notifications paused', 'info');
        }
      });
    }

    if (test) {
      test.addEventListener('click', async () => {
        const title = 'Synvy notification';
        const body = 'Test notification — alerts are working cleanly.';
        if ('Notification' in window && Notification.permission === 'granted' && state.prefs.pushEnabled !== false) {
          try {
            const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
            if (reg && reg.showNotification) reg.showNotification(title, { body, icon: '/icons/icon-192.png' });
            else new Notification(title, { body, icon: '/icons/icon-192.png' });
          } catch (e) { /* ignore */ }
        }
        recordAlert(title, body, 'reminder');
        showToast('Test notification sent', 'info');
      });
    }

    function markAllReadAction() {
      alertLog.forEach((a) => { a.read = true; });
      saveStorage(STORAGE_KEY_ALERTS, alertLog);
      updateNotifBadge();
      renderNotifications();
      playSound('check');
    }

    if (markAll) markAll.addEventListener('click', markAllReadAction);
    if (menuMarkAll) {
      menuMarkAll.addEventListener('click', () => {
        if (moreMenu) moreMenu.classList.add('hidden');
        markAllReadAction();
      });
    }
    if (menuClear) {
      menuClear.addEventListener('click', () => {
        if (moreMenu) moreMenu.classList.add('hidden');
        alertLog = [];
        saveStorage(STORAGE_KEY_ALERTS, alertLog);
        updateNotifBadge();
        renderNotifications();
        showToast('Notifications cleared', 'info');
      });
    }

    if (filterWrap) {
      filterWrap.querySelectorAll('.notif-filter-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          filterWrap.querySelectorAll('.notif-filter-pill').forEach((p) => p.classList.remove('active'));
          pill.classList.add('active');
          notifFilter = pill.dataset.notifFilter || 'all';
          renderNotifications();
        });
      });
    }

    if (toggle && moreMenu) {
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        moreMenu.classList.toggle('hidden');
        updatePushChip();
      });
      document.addEventListener('click', (e) => {
        if (!moreMenu.contains(e.target) && e.target !== toggle && !toggle.contains(e.target)) {
          moreMenu.classList.add('hidden');
        }
      });
    }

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

  let confirmModalCallback = null;
  let friendRequestData = { incoming: [], sent: [] };
  let selectFriendContext = { taskId: null, mode: 'modal-task', selectedVal: '' };
  let pendingRepeatChoice = 'daily';

  function openConfirmDialog({ title, desc, confirmLabel = 'Delete', onConfirm }) {
    const modal = document.getElementById('modal-confirm');
    if (!modal) {
      if (typeof onConfirm === 'function') onConfirm();
      return;
    }
    const titleEl = document.getElementById('confirm-modal-title');
    const descEl = document.getElementById('confirm-modal-desc');
    const acceptBtn = document.getElementById('btn-confirm-accept');
    if (titleEl) titleEl.textContent = title || 'Delete item?';
    if (descEl) descEl.textContent = desc || "This item will be permanently deleted. This action can't be undone.";
    if (acceptBtn) acceptBtn.textContent = confirmLabel;
    confirmModalCallback = typeof onConfirm === 'function' ? onConfirm : null;
    modal.classList.add('active');
    playSound('click');
  }

  function closeConfirmDialog() {
    const modal = document.getElementById('modal-confirm');
    if (modal) modal.classList.remove('active');
    confirmModalCallback = null;
  }

  function openTaskDetail(taskId) {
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

  function openDelegationDetail(taskId) {
    const task = (state.tasks || []).find((t) => t.id === taskId);
    if (!task) return;
    state.viewingDelegationTaskId = taskId;

    const myName = (state.user && state.user.name) ? state.user.name : 'Dhyey';
    const myHandle = (state.user && state.user.username) ? `@${state.user.username}` : '@dhyey';
    const matchedTo = (state.friends || []).find((f) =>
      (task.assigned_to_user_id && f.id === task.assigned_to_user_id) ||
      (task.assigned_to_username && (f.username || '').toLowerCase() === task.assigned_to_username.toLowerCase())
    );
    const toName = matchedTo ? (matchedTo.name || matchedTo.username) : (task.assigned_to_username || 'Collaborator');
    const toHandle = matchedTo ? `@${matchedTo.username}` : (task.assigned_to_username ? `@${task.assigned_to_username}` : '');
    const isDone = Boolean(task.is_completed);
    const isHigh = !isDone && (task.priority || '').toLowerCase() === 'high';

    const titleEl = document.getElementById('dd-task-title');
    const metaEl = document.getElementById('dd-task-meta');
    const statusEl = document.getElementById('dd-status-pill');
    const byAv = document.getElementById('dd-by-avatar');
    const byName = document.getElementById('dd-by-name');
    const bySub = document.getElementById('dd-by-sub');
    const toAv = document.getElementById('dd-to-avatar');
    const toNameEl = document.getElementById('dd-to-name');
    const toSubEl = document.getElementById('dd-to-sub');
    const dueEl = document.getElementById('dd-due-val');
    const timelineEl = document.getElementById('dd-timeline');

    const rawCat = (task.category || 'work').toLowerCase();
    const catTitle = rawCat.charAt(0).toUpperCase() + rawCat.slice(1);
    const dueLabel = formatTaskDueLabel(task.due_at);

    if (titleEl) titleEl.textContent = task.title;
    if (metaEl) metaEl.textContent = `${dueLabel} · ${catTitle}`;
    if (statusEl) {
      statusEl.textContent = isDone ? 'Done' : isHigh ? 'In progress' : 'Pending';
      statusEl.className = `friends-status-pill tone-${isDone ? 'mint' : isHigh ? 'cream' : 'lav'}`;
    }
    if (byAv) byAv.textContent = getFriendInitials({ name: task.assigned_by_username || myName });
    if (byName) byName.textContent = task.assigned_by_username && task.assigned_by_username !== (state.user?.username || 'dhyey') ? `@${task.assigned_by_username}` : myName;
    if (bySub) bySub.textContent = task.assigned_by_username ? `@${task.assigned_by_username}` : myHandle;
    if (toAv) toAv.textContent = getFriendInitials({ name: toName });
    if (toNameEl) toNameEl.textContent = toName;
    if (toSubEl) toSubEl.textContent = toHandle;
    if (dueEl) dueEl.textContent = dueLabel;

    if (timelineEl) {
      const createdTime = task.created_at ? new Date(task.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Today';
      timelineEl.innerHTML = `
        <div class="dd-tl-item">
          <span class="dd-tl-dot tone-lav"><i class="fa-solid fa-check"></i></span>
          <div>
            <div class="dd-tl-title">Assigned</div>
            <div class="dd-tl-sub">To ${escapeHTML(toName)} · ${escapeHTML(createdTime)}</div>
          </div>
        </div>
        <div class="dd-tl-item">
          <span class="dd-tl-dot tone-mint">${isDone ? '<i class="fa-solid fa-check"></i>' : ''}</span>
          <div>
            <div class="dd-tl-title">${isDone ? 'Completed' : 'In progress'}</div>
            <div class="dd-tl-sub">${isDone ? 'Marked done' : 'Awaiting completion'}</div>
          </div>
        </div>`;
    }

    switchView('delegation-detail');
  }

  function renderSelectFriendOptions(filterStr = '') {
    const listEl = document.getElementById('select-friend-list');
    if (!listEl) return;
    const q = filterStr.trim().toLowerCase();
    const friends = (state.friends || []).filter((f) => {
      if (!q) return true;
      return (f.name || '').toLowerCase().includes(q) || (f.username || '').toLowerCase().includes(q);
    });

    const cur = selectFriendContext.selectedVal || '';
    let html = `
      <button type="button" class="warm-radio-row${cur === '' ? ' active' : ''}" data-pick-friend="">
        <span class="select-friend-row-left">
          <span class="friend-warm-avatar tone-cream" style="width:34px;height:34px;font-size:12px;"><i class="fa-regular fa-user"></i></span>
          <span><strong>Myself</strong><small style="display:block;color:var(--muted);font-size:11.5px;">Personal task</small></span>
        </span>
        <span class="warm-radio-dot"></span>
      </button>`;

    const tones = ['mint', 'lav', 'cream', 'blush'];
    html += friends.map((f, idx) => {
      const count = (state.tasks || []).filter((t) =>
        !t.is_completed && ((t.assigned_to_user_id && t.assigned_to_user_id === f.id) || (t.assigned_to_username || '').toLowerCase() === (f.username || '').toLowerCase())
      ).length;
      const isActive = cur === f.id;
      return `
        <button type="button" class="warm-radio-row${isActive ? ' active' : ''}" data-pick-friend="${escapeHTML(f.id)}">
          <span class="select-friend-row-left">
            <span class="friend-warm-avatar tone-${tones[idx % tones.length]}" style="width:34px;height:34px;font-size:12px;">${escapeHTML(getFriendInitials(f))}</span>
            <span><strong>${escapeHTML(f.name || f.username)}</strong><small style="display:block;color:var(--muted);font-size:11.5px;">${count} active ${count === 1 ? 'task' : 'tasks'}</small></span>
          </span>
          <span class="warm-radio-dot"></span>
        </button>`;
    }).join('');

    listEl.innerHTML = html;
    listEl.querySelectorAll('[data-pick-friend]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectFriendContext.selectedVal = btn.dataset.pickFriend || '';
        renderSelectFriendOptions(document.getElementById('select-friend-search')?.value || '');
        playSound('click');
      });
    });
  }

  function openSelectFriendSheet(taskId, mode = 'task-detail') {
    const modal = document.getElementById('modal-select-friend');
    if (!modal) return;
    let initialVal = '';
    if (mode === 'task-detail') {
      const task = (state.tasks || []).find((t) => t.id === taskId);
      initialVal = task?.assigned_to_user_id || '';
    } else {
      initialVal = document.getElementById('task-assign-select')?.value || '';
    }
    selectFriendContext = { taskId, mode, selectedVal: initialVal };
    const searchEl = document.getElementById('select-friend-search');
    if (searchEl) searchEl.value = '';
    renderSelectFriendOptions('');
    modal.classList.add('active');
    playSound('click');
  }

  function openProfileView() {
    const nameEl = document.getElementById('profile-name-input');
    const userEl = document.getElementById('profile-username-input');
    const emailEl = document.getElementById('profile-email-input');
    const bioEl = document.getElementById('profile-bio-input');
    const avEl = document.getElementById('profile-avatar-preview');
    const handleEl = document.getElementById('profile-handle-label');

    const name = state.user?.name || 'Dhyey';
    const username = state.user?.username || 'dhyey';
    const email = state.user?.email || 'dhyey@synvy.app';
    const bio = state.user?.bio || state.user?.about || '';

    if (nameEl) nameEl.value = name;
    if (userEl) userEl.value = username;
    if (emailEl) emailEl.value = email;
    if (bioEl) bioEl.value = bio;
    if (avEl) avEl.textContent = getFriendInitials({ name });
    if (handleEl) handleEl.textContent = `@${username}`;

    closeAllModals();
    switchView('profile');
  }

  async function fetchFriendRequestsFromCloud() {
    const base = getBackendBaseUrl();
    try {
      const key = await ensureApiKey();
      const res = await fetch(`${base}/api/friends/requests`, {
        headers: { 'Authorization': `Bearer ${key}`, 'Accept': 'application/json' }
      }).catch(() => null);
      if (res && res.ok) {
        const body = await res.json().catch(() => null);
        if (body && body.success) {
          friendRequestData = { incoming: body.incoming || [], sent: body.sent || [] };
          renderFriendRequestLists();
        }
      }
    } catch {}
  }

  function renderFriendRequestLists() {
    const inCountEl = document.getElementById('friends-req-in-count');
    const sentCountEl = document.getElementById('friends-req-sent-count');
    const inListEl = document.getElementById('friends-incoming-list');
    const sentListEl = document.getElementById('friends-sent-list');
    const inc = friendRequestData.incoming || [];
    const sent = friendRequestData.sent || [];

    if (inCountEl) inCountEl.textContent = inc.length;
    if (sentCountEl) sentCountEl.textContent = sent.length;

    if (inListEl) {
      inListEl.innerHTML = inc.map((r) => `
        <div class="friend-req-card">
          <div class="friend-warm-avatar tone-lav">${escapeHTML(getFriendInitials(r))}</div>
          <div class="friend-warm-info">
            <div class="friend-warm-name">${escapeHTML(r.name || r.username)}</div>
            <div class="friend-warm-sub">@${escapeHTML(r.username)}</div>
          </div>
          <div class="friend-req-btns">
            <button type="button" class="friend-assign-pill is-primary" data-req-accept="${escapeHTML(r.request_id)}">Accept</button>
            <button type="button" class="friend-assign-pill" data-req-decline="${escapeHTML(r.request_id)}">Decline</button>
          </div>
        </div>`).join('');
    }

    if (sentListEl) {
      sentListEl.innerHTML = sent.length
        ? sent.map((r) => `
          <div class="friend-req-card">
            <div class="friend-warm-avatar tone-cream">${escapeHTML(getFriendInitials(r))}</div>
            <div class="friend-warm-info">
              <div class="friend-warm-name">${escapeHTML(r.name || r.username)}</div>
              <div class="friend-warm-sub">Requested · @${escapeHTML(r.username)}</div>
            </div>
            <button type="button" class="friend-assign-pill" data-req-decline="${escapeHTML(r.request_id)}">Cancel</button>
          </div>`).join('')
        : `<div class="friends-del-empty">No pending outgoing friend requests.</div>`;
    }
  }

  async function searchDirectoryUsers(queryStr) {
    const resultsEl = document.getElementById('friends-search-results');
    if (!resultsEl) return;
    const base = getBackendBaseUrl();
    try {
      const key = await ensureApiKey();
      const res = await fetch(`${base}/api/friends/search?q=${encodeURIComponent(queryStr || '')}`, {
        headers: { 'Authorization': `Bearer ${key}`, 'Accept': 'application/json' }
      }).catch(() => null);
      if (!res || !res.ok) return;
      const body = await res.json().catch(() => null);
      const users = (body && Array.isArray(body.users)) ? body.users : [];
      const connectedIds = new Set((state.friends || []).map((f) => f.id));
      const tones = ['cream', 'mint', 'lav', 'blush'];

      resultsEl.innerHTML = users.slice(0, 4).map((u, idx) => {
        const isConnected = connectedIds.has(u.id);
        return `
          <div class="friend-warm-row" style="padding:8px 0;">
            <div class="friend-warm-avatar tone-${tones[idx % tones.length]}" style="width:36px;height:36px;font-size:12px;">${escapeHTML(getFriendInitials(u))}</div>
            <div class="friend-warm-info">
              <div class="friend-warm-name" style="font-size:13.5px;">${escapeHTML(u.name || u.username)}</div>
              <div class="friend-warm-sub">@${escapeHTML(u.username)}</div>
            </div>
            ${isConnected
              ? '<span class="friends-status-pill tone-mint">Added</span>'
              : `<button type="button" class="friend-assign-pill is-primary" data-dir-add-user="${escapeHTML(u.username)}">Add</button>`}
          </div>`;
      }).join('');
    } catch {}
  }

  function updateOfflineBanner() {
    const banner = document.getElementById('settings-offline-banner');
    const statusEl = document.getElementById('settings-cloud-status');
    const isOnline = navigator.onLine !== false;
    if (banner) banner.classList.toggle('hidden', isOnline);
    if (statusEl && !isOnline) statusEl.textContent = 'Waiting to sync (offline)';
  }

  function initDesignKitControllers() {
    // 1. Confirm Dialog Handlers
    const btnCancel = document.getElementById('btn-confirm-cancel');
    const btnAccept = document.getElementById('btn-confirm-accept');
    const confirmOverlay = document.getElementById('modal-confirm');
    if (btnCancel) btnCancel.addEventListener('click', closeConfirmDialog);
    if (confirmOverlay) {
      confirmOverlay.addEventListener('click', (e) => {
        if (e.target === confirmOverlay) closeConfirmDialog();
      });
    }
    if (btnAccept) {
      btnAccept.addEventListener('click', () => {
        const cb = confirmModalCallback;
        closeConfirmDialog();
        if (cb) cb();
      });
    }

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

    // 3. Delegation Detail View
    const ddBack = document.getElementById('btn-dd-back');
    if (ddBack) ddBack.addEventListener('click', () => switchView('friends'));
    const ddViewTask = document.getElementById('btn-dd-view-task');
    if (ddViewTask) {
      ddViewTask.addEventListener('click', () => {
        if (state.viewingDelegationTaskId) openTaskDetail(state.viewingDelegationTaskId);
      });
    }

    // 4. Edit Profile View
    const btnOpenProfile = document.getElementById('btn-open-edit-profile');
    if (btnOpenProfile) btnOpenProfile.addEventListener('click', openProfileView);
    const btnProfileBack = document.getElementById('btn-profile-back');
    if (btnProfileBack) btnProfileBack.addEventListener('click', () => switchView('settings'));

    const formProfile = document.getElementById('form-edit-profile');
    if (formProfile) {
      formProfile.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('profile-name-input')?.value.trim();
        const username = document.getElementById('profile-username-input')?.value.trim();
        const bio = document.getElementById('profile-bio-input')?.value.trim() || '';
        if (!name) return;

        state.user = { ...(state.user || { id: 'user_siri_default', email: 'dhyey@synvy.app' }), name, username: username || state.user?.username || 'dhyey', bio };
        saveStorage(STORAGE_KEY_AUTH_USER, state.user);
        updateAuthUI();
        updateGreeting();

        const base = getBackendBaseUrl();
        try {
          const authBearer = state.token || (await ensureApiKey());
          const res = await fetch(`${base}/api/auth/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authBearer}` },
            body: JSON.stringify({ name, username, bio })
          }).catch(() => null);
          if (res && res.ok) {
            const body = await res.json().catch(() => null);
            if (body && body.user) {
              state.user = { ...state.user, ...body.user };
              saveStorage(STORAGE_KEY_AUTH_USER, state.user);
              updateAuthUI();
            }
          }
        } catch {}

        playSound('success');
        showToast('Profile saved!', 'success');
        switchView('settings');
      });
    }

    // 5. Select Friend Sheet Handlers
    const sfSearch = document.getElementById('select-friend-search');
    if (sfSearch) sfSearch.addEventListener('input', (e) => renderSelectFriendOptions(e.target.value));
    const sfConfirm = document.getElementById('btn-select-friend-confirm');
    if (sfConfirm) {
      sfConfirm.addEventListener('click', () => {
        const friendId = selectFriendContext.selectedVal || '';
        const matched = (state.friends || []).find((f) => f.id === friendId);
        if (selectFriendContext.mode === 'task-detail' && selectFriendContext.taskId) {
          const task = (state.tasks || []).find((t) => t.id === selectFriendContext.taskId);
          if (task) {
            updateTask(task.id, {
              title: task.title,
              description: task.description || '',
              category: task.category || 'work',
              priority: task.priority || 'medium',
              due_at: task.due_at || null,
              assigned_to_user_id: friendId || null,
              assigned_to_username: matched ? matched.username : null
            });
            openTaskDetail(task.id);
          }
        } else {
          const sel = document.getElementById('task-assign-select');
          if (sel) sel.value = friendId;
          syncTaskAssignUI();
        }
        document.getElementById('modal-select-friend')?.classList.remove('active');
        playSound('check');
      });
    }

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

    // 7. Water Stepper Sheet Handlers
    function setWaterStepper(val) {
      const clamped = Math.max(50, Math.min(2500, Math.round(val / 50) * 50));
      const inp = document.getElementById('custom-water-amount');
      const disp = document.getElementById('water-stepper-display');
      if (inp) inp.value = String(clamped);
      if (disp) disp.textContent = String(clamped);
      document.querySelectorAll('#water-stepper-chips .water-preset-chip').forEach((c) => {
        c.classList.toggle('active', parseInt(c.dataset.stepMl, 10) === clamped);
      });
    }
    document.getElementById('btn-water-minus')?.addEventListener('click', () => {
      const cur = parseInt(document.getElementById('custom-water-amount')?.value || '250', 10);
      setWaterStepper(cur - 50);
    });
    document.getElementById('btn-water-plus')?.addEventListener('click', () => {
      const cur = parseInt(document.getElementById('custom-water-amount')?.value || '250', 10);
      setWaterStepper(cur + 50);
    });
    document.querySelectorAll('#water-stepper-chips .water-preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => setWaterStepper(parseInt(chip.dataset.stepMl, 10)));
    });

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

    // 9. Connect Siri Sheet
    document.getElementById('btn-siri-setup-open-builder')?.addEventListener('click', () => {
      closeAllModals();
      toggleSiriDrawer(true);
    });

    // 10. Friend Requests Sub-tabs, Accept/Decline & Directory Search
    document.querySelectorAll('#friends-req-subtabs .friends-req-subpill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#friends-req-subtabs .friends-req-subpill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const sub = btn.dataset.reqSubtab;
        document.getElementById('friends-incoming-box')?.classList.toggle('hidden', sub !== 'incoming');
        document.getElementById('friends-sent-box')?.classList.toggle('hidden', sub !== 'sent');
      });
    });

    const friendSearchInp = document.getElementById('friend-username-input');
    if (friendSearchInp) {
      friendSearchInp.addEventListener('input', (e) => searchDirectoryUsers(e.target.value));
    }
    document.getElementById('btn-friends-add-open')?.addEventListener('click', () => searchDirectoryUsers(''));

    document.addEventListener('click', async (e) => {
      const addDir = e.target.closest('[data-dir-add-user]')?.dataset.dirAddUser;
      if (addDir) {
        await addFriendByUsername(addDir);
        searchDirectoryUsers(document.getElementById('friend-username-input')?.value || '');
        return;
      }
      const accId = e.target.closest('[data-req-accept]')?.dataset.reqAccept;
      if (accId) {
        const base = getBackendBaseUrl();
        const key = await ensureApiKey();
        await fetch(`${base}/api/friends/requests/${encodeURIComponent(accId)}/accept`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${key}` }
        }).catch(() => {});
        await Promise.all([fetchFriendsFromCloud(), fetchFriendRequestsFromCloud()]);
        showToast('Friend request accepted!', 'success');
        return;
      }
      const decId = e.target.closest('[data-req-decline]')?.dataset.reqDecline;
      if (decId) {
        const base = getBackendBaseUrl();
        const key = await ensureApiKey();
        await fetch(`${base}/api/friends/requests/${encodeURIComponent(decId)}/decline`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${key}` }
        }).catch(() => {});
        await fetchFriendRequestsFromCloud();
        showToast('Request declined', 'info');
      }
    });

    // 11. Offline Banner Listeners
    window.addEventListener('online', updateOfflineBanner);
    window.addEventListener('offline', updateOfflineBanner);
    updateOfflineBanner();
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
    initDesignKitControllers();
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
