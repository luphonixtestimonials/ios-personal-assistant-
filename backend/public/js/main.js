/**
 * Synvy — Modular Frontend Entrypoint
 */
import { state, STORAGE_KEY_GUEST_MODE } from './core/state.js';
import { initSafeAreaInsets, updateGreeting, initFeedbackEvents } from './core/feedback.js';
import { ensureApiKey, syncAllWithCloud, fetchWaterFromCloud, fetchNotesFromCloud, testBackendPing, initSyncEvents } from './core/sync.js';
import { updateAuthUI, refreshAuthProfile, consumeGoogleSsoCallback, showSsoErrorBanner, initAuthEvents } from './core/auth.js';
import { switchView, registerServiceWorker, initNavigationEvents } from './core/navigation.js';
import { updateHydrationRings, initHydrationEvents } from './features/hydration.js';
import { renderTasks, initTasksEvents } from './features/tasks.js';
import { renderReminders, initRemindersEvents } from './features/reminders.js';
import { renderNotes, setupNotesEventListeners } from './features/notes.js';
import { renderFriendsList, populateAssignDropdown, fetchFriendsFromCloud, initFriendsEvents } from './features/friends.js';
import { fetchDevicesAndRequests, setupSiriCopyButtons, initSiriEvents } from './features/siri.js';
import { initNotifications, initSettingsAndQuoteEvents, fetchNotificationsFromCloud } from './features/notifications-settings.js';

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

  initNavigationEvents();
  initFeedbackEvents();
  initHydrationEvents();
  initTasksEvents();
  initRemindersEvents();
  initFriendsEvents();
  initSiriEvents();
  initSettingsAndQuoteEvents();
  initAuthEvents();
  initSyncEvents();
  setupNotesEventListeners();
  initNotifications();
  setupSiriCopyButtons();

  const ssoCallback = consumeGoogleSsoCallback();
  updateAuthUI();
  registerServiceWorker();

  const path = window.location.pathname;
  const isGuestMode = (() => {
    try { return Boolean(sessionStorage.getItem(STORAGE_KEY_GUEST_MODE)); } catch { return false; }
  })();
  const initialView =
    ssoCallback.tokenReceived ? 'dashboard' :
    ssoCallback.ssoError ? 'login' :
    path === '/welcome' ? 'welcome' :
    (path === '/login' || path === '/auth') ? 'login' :
    path === '/signup' ? 'signup' :
    (!state.token && !isGuestMode) ? 'welcome' :
    'dashboard';

  switchView(initialView, { silent: true, skipCloud: true });
  if (ssoCallback.ssoError) {
    showSsoErrorBanner(ssoCallback.ssoError);
  }

  const startCloudSync = async () => {
    if (state.token) {
      const ok = await refreshAuthProfile();
      if (!ok) return;
      if (state.activeView !== 'dashboard') {
        switchView('dashboard', { silent: true, skipCloud: true });
      }
    } else if (!sessionStorage.getItem(STORAGE_KEY_GUEST_MODE)) {
      return;
    }
    await ensureApiKey();
    setTimeout(syncAllWithCloud, 150);
    setTimeout(fetchNotesFromCloud, 300);
    setTimeout(fetchDevicesAndRequests, 350);
    setTimeout(fetchFriendsFromCloud, 500);
    setTimeout(fetchNotificationsFromCloud, 550);
    setTimeout(testBackendPing, 700);
    setTimeout(fetchWaterFromCloud, 200);
  };

  if (initialView === 'dashboard') {
    startCloudSync();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !['welcome', 'login', 'signup'].includes(state.activeView)) {
      syncAllWithCloud();
      fetchWaterFromCloud();
      fetchNotificationsFromCloud();
    }
  });
  window.addEventListener('focus', () => {
    if (!['welcome', 'login', 'signup'].includes(state.activeView)) {
      fetchWaterFromCloud();
      fetchNotificationsFromCloud();
    }
  });

  setInterval(() => {
    if (!document.hidden && (state.activeView === 'dashboard' || state.activeView === 'hydration')) {
      fetchWaterFromCloud();
    }
  }, 10000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
