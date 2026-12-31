/**
 * Synvy — Modular Frontend Entrypoint
 */
import { state } from './core/state.js';
import { initSafeAreaInsets, updateGreeting, initFeedbackEvents } from './core/feedback.js';
import { ensureApiKey, syncAllWithCloud, fetchWaterFromCloud, fetchNotesFromCloud, testBackendPing, initSyncEvents } from './core/sync.js';
import { updateAuthUI, initAuthEvents } from './core/auth.js';
import { registerServiceWorker, initNavigationEvents } from './core/navigation.js';
import { updateHydrationRings, initHydrationEvents } from './features/hydration.js';
import { renderTasks, initTasksEvents } from './features/tasks.js';
import { renderReminders, initRemindersEvents } from './features/reminders.js';
import { renderNotes, setupNotesEventListeners } from './features/notes.js';
import { renderFriendsList, populateAssignDropdown, fetchFriendsFromCloud, initFriendsEvents } from './features/friends.js';
import { fetchDevicesAndRequests, setupSiriCopyButtons, initSiriEvents } from './features/siri.js';
import { initNotifications, initSettingsAndQuoteEvents } from './features/notifications-settings.js';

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

  updateAuthUI();
  ensureApiKey();
  registerServiceWorker();

  setTimeout(syncAllWithCloud, 200);
  setTimeout(fetchNotesFromCloud, 350);
  setTimeout(fetchDevicesAndRequests, 400);
  setTimeout(fetchFriendsFromCloud, 600);
  setTimeout(testBackendPing, 800);
  setTimeout(fetchWaterFromCloud, 250);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      syncAllWithCloud();
      fetchWaterFromCloud();
    }
  });
  window.addEventListener('focus', () => {
    fetchWaterFromCloud();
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
