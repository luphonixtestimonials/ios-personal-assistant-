/**
 * Synvy — Notification Center, Preferences, Quotes & Settings Drawers
 */
import {
  state,
  STORAGE_KEY_TASKS,
  STORAGE_KEY_WATER,
  STORAGE_KEY_REMINDERS,
  STORAGE_KEY_PREFS,
  STORAGE_KEY_API_KEY,
  STORAGE_KEY_FRIENDS,
  DEFAULT_TASKS,
  DEFAULT_WATER,
  DEFAULT_REMINDERS,
  loadStorage,
  saveStorage,
  getBackendBaseUrl,
  escapeHTML
} from '../core/state.js';
import { playSound, showToast, updateGreeting, openModal, openConfirmDialog } from '../core/feedback.js';
import { ensureApiKey, testBackendPing, fetchWaterFromCloud, syncAllWithCloud } from '../core/sync.js';
import { updateAuthUI } from '../core/auth.js';
import { switchView } from '../core/navigation.js';
import { updateHydrationRings } from './hydration.js';
import { renderTasks } from './tasks.js';
import { renderReminders } from './reminders.js';

// --- Notification Center (cloud alerts + recent local alerts + browser push permission) ---
export const STORAGE_KEY_ALERTS = 'synvy_alerts_v1';
export let alertLog = loadStorage(STORAGE_KEY_ALERTS, []);
if (!Array.isArray(alertLog)) alertLog = [];
export let cloudAlerts = [];
export let notifFilter = 'all';

function getCombinedAlerts() {
  const seen = new Set();
  const merged = [];
  for (const item of [...cloudAlerts, ...alertLog]) {
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
  }
  merged.sort((a, b) => new Date(b.ts || 0).getTime() - new Date(a.ts || 0).getTime());
  return merged;
}

export async function fetchNotificationsFromCloud() {
  if (!state.token) {
    cloudAlerts = [];
    updateNotifBadge();
    if (state.activeView === 'notifications') renderNotifications();
    return;
  }
  const base = getBackendBaseUrl();
  try {
    const key = await ensureApiKey();
    const res = await fetch(`${base}/api/notifications?limit=40`, {
      headers: { 'Authorization': `Bearer ${key}`, 'Accept': 'application/json' },
      cache: 'no-store'
    }).catch(() => null);
    if (!res || !res.ok) return;
    const body = await res.json().catch(() => null);
    if (body && body.success && Array.isArray(body.data)) {
      cloudAlerts = body.data.map((n) => {
        let parsedData = null;
        try { parsedData = typeof n.data === 'string' ? JSON.parse(n.data) : n.data; } catch {}
        return {
          id: `cloud_${n.id}`,
          cloudId: n.id,
          title: n.title || 'Notification',
          body: n.body || '',
          type: n.type || 'info',
          ts: n.created_at || new Date().toISOString(),
          read: Boolean(n.is_read),
          data: parsedData
        };
      });
      updateNotifBadge();
      if (state.activeView === 'notifications') renderNotifications();
    }
  } catch {}
}

export function clearLocalAlerts() {
  alertLog = [];
  cloudAlerts = [];
  try { localStorage.removeItem(STORAGE_KEY_ALERTS); } catch {}
  updateNotifBadge();
  if (state.activeView === 'notifications') renderNotifications();
}

export function recordAlert(title, body, type) {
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

export function updateNotifBadge() {
  const badge = document.getElementById('notif-badge');
  if (!badge) return;
  const unread = getCombinedAlerts().filter((a) => !a.read).length;
  badge.textContent = unread > 9 ? '9+' : unread ? String(unread) : '';
}

export function updatePushChip() {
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

export function getNotifDateGroup(iso) {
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

export function formatNotifTimestamp(iso, group) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 'Just now';
  const timeStr = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (group === 'Today') return timeStr;
  if (group === 'Yesterday') return `Yesterday, ${timeStr}`;
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${timeStr}`;
}

export function getNotifVisual(a) {
  const text = `${a.title || ''} ${a.body || ''}`.toLowerCase();
  const t = (a.type || '').toLowerCase();
  if (t === 'friend_request' || t === 'friend_added' || t === 'friend_accepted' || text.includes('friend')) {
    return {
      icon: 'fa-user-group',
      tone: 'cream',
      view: 'friends',
      subTab: t === 'friend_request' ? 'requests' : 'friends'
    };
  }
  if (t === 'water' || text.includes('hydrat') || text.includes('water') || text.includes('ml')) {
    return { icon: 'fa-droplet', tone: 'mint', view: 'hydration' };
  }
  if (t === 'assign' || text.includes('assign')) {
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

export function renderNotifications() {
  const list = document.getElementById('notif-list');
  const count = document.getElementById('notif-count');
  const allItems = getCombinedAlerts();
  if (count) count.textContent = allItems.length;
  updatePushChip();
  if (!list) return;

  const visibleItems = notifFilter === 'unread'
    ? allItems.filter((a) => !a.read)
    : allItems;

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
        <button type="button" class="notif-row ${a.read ? '' : 'unread'}" data-alert-id="${escapeHTML(a.id)}" data-target-view="${vis.view || ''}" data-sub-tab="${vis.subTab || ''}">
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
      const localItem = alertLog.find((x) => x.id === id);
      const cloudItem = cloudAlerts.find((x) => x.id === id);
      if (localItem && !localItem.read) {
        localItem.read = true;
        saveStorage(STORAGE_KEY_ALERTS, alertLog);
      }
      if (cloudItem && !cloudItem.read) {
        cloudItem.read = true;
        if (state.token && cloudItem.cloudId) {
          ensureApiKey().then((key) => {
            fetch(`${getBackendBaseUrl()}/api/notifications/mark-read`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
              body: JSON.stringify({ ids: [cloudItem.cloudId] })
            }).catch(() => {});
          }).catch(() => {});
        }
      }
      updateNotifBadge();
      playSound('click');
      if (targetView) {
        switchView(targetView);
        const subTab = row.dataset.subTab || getNotifVisual(cloudItem || localItem || {}).subTab;
        if (targetView === 'friends' && subTab === 'requests') {
          const reqTabBtn = document.querySelector('#friends-tab-strip [data-friends-tab="requests"]');
          if (reqTabBtn) reqTabBtn.click();
        }
      } else {
        renderNotifications();
      }
    });
  });
}

export function initNotifications() {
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
      saveStorage(STORAGE_KEY_PREFS, state.prefs);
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
        saveStorage(STORAGE_KEY_PREFS, state.prefs);
        if ('Notification' in window && Notification.permission === 'default') {
          await handlePushPermission();
        } else {
          playSound('check');
          updatePushChip();
        }
      } else {
        state.prefs.pushEnabled = false;
        saveStorage(STORAGE_KEY_PREFS, state.prefs);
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
    cloudAlerts.forEach((a) => { a.read = true; });
    saveStorage(STORAGE_KEY_ALERTS, alertLog);
    if (state.token) {
      ensureApiKey().then((key) => {
        fetch(`${getBackendBaseUrl()}/api/notifications/mark-read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
          body: JSON.stringify({})
        }).catch(() => {});
      }).catch(() => {});
    }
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
      cloudAlerts = [];
      saveStorage(STORAGE_KEY_ALERTS, alertLog);
      if (state.token) {
        ensureApiKey().then((key) => {
          fetch(`${getBackendBaseUrl()}/api/notifications`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${key}` }
          }).catch(() => {});
        }).catch(() => {});
      }
      updateNotifBadge();
      renderNotifications();
      showToast('Notifications cleared', 'info', { skipAlert: true });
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


export function initSettingsAndQuoteEvents() {
  // Motivational Quote & Dynamic Theme-Adaptive Hero Artwork Rotator
  const MOTIVATIONAL_QUOTES = [
    'Stay consistent, your future self will thank you.',
    'Small habits, big changes.',
    'Stay consistent, progress takes time but it is always worth it.',
    'Discipline is choosing between what you want now and what you want most.',
    'Every healthy choice counts towards your highest potential.'
  ];
  const HERO_SCENES = {
    dark: [
      { img: '/images/hero/hero-dark-cosmos.jpg', mood: 'amethyst' },
      { img: '/images/hero/hero-dark-summit.jpg', mood: 'sunrise' },
      { img: '/images/hero/hero-dark-ribbon.jpg', mood: 'sapphire' }
    ],
    light: [
      { img: '/images/hero/hero-light-ribbon.jpg', mood: 'sapphire' },
      { img: '/images/hero/hero-light-horizon.jpg', mood: 'sunrise' },
      { img: '/images/hero/hero-light-prism.jpg', mood: 'prism' }
    ]
  };

  let quoteIdx = 0;
  let heroSceneIdx = 0;
  const heroCard = document.getElementById('home-hero-card') || document.querySelector('#view-dashboard .home-hero-card');
  if (heroCard && !heroCard.id) heroCard.id = 'home-hero-card';

  // Ensure hero layers exist even if an older cached HTML shell was served
  let heroBg = document.getElementById('home-hero-bg');
  if (heroCard && !heroBg) {
    heroBg = document.createElement('div');
    heroBg.className = 'home-hero-bg';
    heroBg.id = 'home-hero-bg';
    heroBg.setAttribute('aria-hidden', 'true');
    const scrim = document.createElement('div');
    scrim.className = 'home-hero-scrim';
    scrim.setAttribute('aria-hidden', 'true');
    const contentWrap = document.createElement('div');
    contentWrap.className = 'home-hero-content';
    while (heroCard.firstChild) contentWrap.appendChild(heroCard.firstChild);
    heroCard.appendChild(heroBg);
    heroCard.appendChild(scrim);
    heroCard.appendChild(contentWrap);
  }
  if (heroCard) {
    const heading = heroCard.querySelector('.home-hero-heading');
    if (heading && !heading.querySelector('.home-hero-accent-bar')) {
      const bar = document.createElement('span');
      bar.className = 'home-hero-accent-bar';
      bar.setAttribute('aria-hidden', 'true');
      heading.prepend(bar);
    }
  }
  const quoteBanner = document.getElementById('quote-banner');
  const quoteTextEl = document.getElementById('quote-text');

  // Preload both theme sets lazily after mount for instant smooth switching
  setTimeout(() => {
    [...HERO_SCENES.dark, ...HERO_SCENES.light].forEach((s) => {
      const preload = new Image();
      preload.src = s.img;
    });
  }, 400);

  const applyHeroScene = (animate = false) => {
    if (!heroCard || !heroBg) return;
    const isDark = document.documentElement.dataset.theme === 'dark';
    const list = isDark ? HERO_SCENES.dark : HERO_SCENES.light;
    const scene = list[heroSceneIdx % list.length];
    if (animate) {
      heroBg.classList.add('is-switching');
      setTimeout(() => {
        heroBg.style.backgroundImage = `url('${scene.img}')`;
        heroCard.dataset.heroMood = scene.mood;
        heroBg.classList.remove('is-switching');
      }, 220);
    } else {
      heroBg.style.backgroundImage = `url('${scene.img}')`;
      heroCard.dataset.heroMood = scene.mood;
    }
  };

  applyHeroScene(false);

  // Immediately adapt artwork when theme switches between Light and Dark
  const themeObserver = new MutationObserver(() => applyHeroScene(false));
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const cycleHeroAndQuote = () => {
    quoteIdx = (quoteIdx + 1) % MOTIVATIONAL_QUOTES.length;
    heroSceneIdx = (heroSceneIdx + 1) % 3;
    applyHeroScene(true);
    if (quoteTextEl) {
      quoteTextEl.style.opacity = '0';
      setTimeout(() => {
        quoteTextEl.textContent = MOTIVATIONAL_QUOTES[quoteIdx];
        quoteTextEl.style.opacity = '1';
      }, 220);
    }
  };

  if (heroCard) {
    heroCard.addEventListener('click', cycleHeroAndQuote);
  } else if (quoteBanner) {
    quoteBanner.addEventListener('click', cycleHeroAndQuote);
  }

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    setInterval(cycleHeroAndQuote, 7000);
  }


  // Settings Expandable Drawers, Top Menu & Preferences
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
        siriCard.scrollIntoView({ behavior: 'auto', block: 'center' });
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
    linkEditGoal.addEventListener('click', () => {
      document.getElementById('hyd-more-menu')?.classList.add('hidden');
      switchView('settings');
      document.querySelectorAll('#view-settings .settings-drawer').forEach((d) => d.classList.add('hidden'));
      const prefsDrawer = document.getElementById('setting-card-prefs');
      if (prefsDrawer) {
        prefsDrawer.classList.remove('hidden');
        prefsDrawer.scrollIntoView({ behavior: 'auto', block: 'center' });
      }
      const goalIn = document.getElementById('setting-daily-water-goal');
      if (goalIn) setTimeout(() => goalIn.focus(), 160);
    });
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
      openConfirmDialog({
        title: 'Reset local data?',
        desc: 'All tasks and hydration history will be reset to starter defaults.',
        confirmLabel: 'Reset',
        onConfirm: () => {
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

}
