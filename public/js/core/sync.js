/**
 * Synvy — Cloud Sync, API Key Management & Offline Banner
 */
import {
  state,
  STORAGE_KEY_TASKS,
  STORAGE_KEY_WATER,
  STORAGE_KEY_REMINDERS,
  STORAGE_KEY_NOTES,
  STORAGE_KEY_PREFS,
  STORAGE_KEY_DELETED_TASKS,
  STORAGE_KEY_API_KEY,
  SAMPLE_TASK_IDS,
  saveStorage,
  getBackendBaseUrl
} from './state.js';
import { showToast, updateGreeting } from './feedback.js';
import { updateAuthUI } from './auth.js';
import { getTodayWaterTotal, updateHydrationRings, renderWeeklyChart, renderDrinkHistory } from '../features/hydration.js';
import { renderTasks, toLocalYmd } from '../features/tasks.js';
import { renderReminders } from '../features/reminders.js';
import { renderNotes } from '../features/notes.js';
import { renderFriendsList, fetchFriendsFromCloud } from '../features/friends.js';
import { fetchNotificationsFromCloud } from '../features/notifications-settings.js';

export function setCurrentApiKey(val) {
  currentApiKey = val || '';
}

export async function deleteTaskFromCloud(id) {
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


export async function syncReminderToCloud(rem, isDelete = false) {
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


// --- Cloud Sync Helpers ---
export async function testBackendPing() {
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

export function updateConnectionStatus(connected) {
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

export let currentApiKey = localStorage.getItem(STORAGE_KEY_API_KEY) || '';

export function updateApiKeyUI(key) {
  const input = document.getElementById('setting-webhook-api-key');
  if (input) {
    input.value = key;
  }
}

export async function ensureApiKey(forceRefresh = false) {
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

export async function syncWaterToCloud(log) {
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
      body: JSON.stringify({ id: log.id, amount_ml: log.amount_ml, logged_at: log.timestamp })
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
        body: JSON.stringify({ id: log.id, amount_ml: log.amount_ml, logged_at: log.timestamp })
      });
    }
  } catch (e) {
    // Offline fallback silent catch
  }
}

export async function syncWaterResetToCloud() {
  const base = getBackendBaseUrl();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);
  const url = `${base}/api/hydration/today?start=${encodeURIComponent(todayStart.toISOString())}&end=${encodeURIComponent(todayEnd.toISOString())}`;

  try {
    let key = await ensureApiKey();
    let res = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${key}`
      }
    });
    if (res.status === 401) {
      key = await ensureApiKey(true);
      res = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${key}`
        }
      });
    }
    return res.ok;
  } catch (e) {
    console.warn('Could not reset water in cloud:', e);
    return false;
  }
}

export async function syncWaterDeleteToCloud(logId) {
  if (!logId) return;
  const base = getBackendBaseUrl();
  const url = `${base}/api/hydration/${encodeURIComponent(logId)}`;

  try {
    let key = await ensureApiKey();
    let res = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${key}`
      }
    });
    if (res.status === 401) {
      key = await ensureApiKey(true);
      await fetch(url, {
        method: 'DELETE',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${key}`
        }
      });
    }
  } catch (e) {
    console.warn('Could not delete water log from cloud:', e);
  }
}

// --- Cloud Hydration Fetch Engine ---
export async function fetchWaterFromCloud() {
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

export async function syncTaskToggleToCloud(task) {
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

export async function syncTaskUpdateToCloud(task) {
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

export async function syncTaskToCloud(task) {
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

export async function syncAllWithCloud(showToastFeedback = false) {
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

    // 4. Fetch water logs & notifications from cloud
    fetchWaterFromCloud().catch(() => {});
    fetchNotificationsFromCloud().catch(() => {});
  } catch (e) {
    console.warn('Cloud sync error:', e);
  }
}


export async function syncNoteToCloud(note, isEditing) {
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

export async function fetchNotesFromCloud() {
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


export function updateOfflineBanner() {
  const banner = document.getElementById('settings-offline-banner');
  const statusEl = document.getElementById('settings-cloud-status');
  const isOnline = navigator.onLine !== false;
  if (banner) banner.classList.toggle('hidden', isOnline);
  if (statusEl && !isOnline) statusEl.textContent = 'Waiting to sync (offline)';
}


export function initSyncEvents() {
  // Auto-sync & Manual Refresh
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

  // Auto-sync whenever tab becomes visible (only inside an active session)
  const canAutoSync = () => !['welcome', 'login', 'signup'].includes(state.activeView) && (Boolean(state.token) || Boolean(sessionStorage.getItem('synvy_guest_mode_v1')));

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && canAutoSync()) {
      syncAllWithCloud();
    }
  });

  // Background interval sync every 15 seconds
  setInterval(() => {
    if (navigator.onLine && document.visibilityState === 'visible' && canAutoSync()) {
      syncAllWithCloud();
    }
  }, 15000);

  // Offline Banner Listeners
  // 11. Offline Banner Listeners
  window.addEventListener('online', updateOfflineBanner);
  window.addEventListener('offline', updateOfflineBanner);
  updateOfflineBanner();
}
