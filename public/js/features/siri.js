/**
 * Synvy — Siri Voice Shortcuts, Webhooks & Connected Devices Monitor
 */
import { state, getBackendBaseUrl, escapeHTML } from '../core/state.js';
import { playSound, showToast, openModal, closeAllModals } from '../core/feedback.js';
import { ensureApiKey, syncAllWithCloud } from '../core/sync.js';
import { switchView } from '../core/navigation.js';
import { addTask, toggleTask } from './tasks.js';
import { logWater } from './hydration.js';

// --- Connected Devices & Live Request Feed Engine ---
export async function fetchDevicesAndRequests() {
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

export function renderDevices(devices, currentDevice) {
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

export function renderRequests(requests, stats) {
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

export function formatTimeAgo(isoString) {
  if (!isoString) return 'Just now';
  const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (diff < 10) return 'Just now';
  if (diff < 60) return `${diff}s ago`;
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

export async function deduplicateDbTasks() {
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

export async function clearRequestLogs() {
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
export function setupSiriCopyButtons() {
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



export function initSiriEvents() {
  // Siri Shortcuts Menu, Guide & Voice Pills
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
      setTimeout(() => siriDrawer.scrollIntoView({ behavior: 'auto', block: 'nearest' }), 20);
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
      const url = `${base}/api/hydration?amount=250&format=text&apiKey=${encodeURIComponent(key)}`;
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


  // Connected Devices & Request Monitor Handlers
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

  // Connect Siri Sheet
  // 9. Connect Siri Sheet
  document.getElementById('btn-siri-setup-open-builder')?.addEventListener('click', () => {
    closeAllModals();
    toggleSiriDrawer(true);
  });

}
