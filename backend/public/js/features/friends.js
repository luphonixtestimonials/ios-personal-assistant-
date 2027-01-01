/**
 * Synvy — Friends, Task Delegation, Directory Search & Select Friend Sheet
 */
import { state, STORAGE_KEY_FRIENDS, saveStorage, getBackendBaseUrl, escapeHTML } from '../core/state.js';
import { playSound, showToast, openModal, closeModal, closeAllModals } from '../core/feedback.js';
import { ensureApiKey, syncAllWithCloud, syncTaskUpdateToCloud } from '../core/sync.js';
import { switchView } from '../core/navigation.js';
import { renderTasks, addTask, resetTaskModalForm, openTaskDetail, syncTaskAssignUI, formatTaskDueLabel, toggleTask, updateTask } from './tasks.js';

let friendRequestData = { incoming: [], sent: [] };
let selectFriendContext = { taskId: null, mode: 'modal-task', selectedVal: '' };

// --- Friends & Task Collaboration Engine ---
export async function fetchFriendsFromCloud() {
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

export let friendsSearchQuery = '';
export let friendsActiveTab = 'friends';

export function getFriendInitials(friend) {
  const raw = (friend.name || friend.username || 'F').trim();
  const parts = raw.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return raw.slice(0, 2).toUpperCase();
}

export function renderFriendsList() {
  const container = document.getElementById('friends-list-container');
  const manageList = document.getElementById('friends-manage-list');
  const countEl = document.getElementById('friends-count');
  const pageCountLabel = document.getElementById('friends-page-count-label');
  const myHandleEl = document.getElementById('my-unique-handle');
  const myUsername = (state.user && state.user.username) ? state.user.username : 'guest';
  const myUserId = (state.user && state.user.id) ? state.user.id : 'user_siri_default';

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
  const incomingFriendsCount = (friendRequestData.incoming || []).length;
  const pendingAssignedCount = assignedToYou.filter((t) => !t.is_completed).length;
  if (reqCountEl) reqCountEl.textContent = incomingFriendsCount + pendingAssignedCount;
  if (incLabelEl) {
    incLabelEl.textContent = `${pendingAssignedCount} pending`;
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

export function populateAssignDropdown() {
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

export async function addFriendByUsername(username) {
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

export async function removeFriend(friendId) {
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


export function openDelegationDetail(taskId) {
  const task = (state.tasks || []).find((t) => t.id === taskId);
  if (!task) return;
  state.viewingDelegationTaskId = taskId;

  const myName = (state.user && state.user.name) ? state.user.name : 'Guest';
  const myHandle = (state.user && state.user.username) ? `@${state.user.username}` : '@guest';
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
  if (byName) byName.textContent = task.assigned_by_username && task.assigned_by_username !== (state.user?.username || 'guest') ? `@${task.assigned_by_username}` : myName;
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

export function renderSelectFriendOptions(filterStr = '') {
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

export function openSelectFriendSheet(taskId, mode = 'task-detail') {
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


export async function fetchFriendRequestsFromCloud() {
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

export function renderFriendRequestLists() {
  const inCountEl = document.getElementById('friends-req-in-count');
  const sentCountEl = document.getElementById('friends-req-sent-count');
  const inListEl = document.getElementById('friends-incoming-list');
  const sentListEl = document.getElementById('friends-sent-list');
  const inc = friendRequestData.incoming || [];
  const sent = friendRequestData.sent || [];

  if (inCountEl) inCountEl.textContent = inc.length;
  if (sentCountEl) sentCountEl.textContent = sent.length;
  const mainReqBadge = document.getElementById('friends-requests-count');
  if (mainReqBadge) {
    const myUsername = (state.user && state.user.username) ? state.user.username.toLowerCase() : 'guest';
    const myUserId = (state.user && state.user.id) ? state.user.id : 'user_siri_default';
    const pendingAssignedCount = (state.tasks || []).filter((t) =>
      !t.is_completed && (
        (t.assigned_to_user_id && t.assigned_to_user_id === myUserId) ||
        (t.assigned_to_username && t.assigned_to_username.toLowerCase() === myUsername)
      )
    ).length;
    mainReqBadge.textContent = inc.length + pendingAssignedCount;
  }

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

export async function searchDirectoryUsers(queryStr) {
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
    const sentIds = new Set((friendRequestData.sent || []).map((r) => r.id));
    const tones = ['cream', 'mint', 'lav', 'blush'];

    resultsEl.innerHTML = users.slice(0, 4).map((u, idx) => {
      const isConnected = connectedIds.has(u.id);
      const isRequested = sentIds.has(u.id);
      return `
        <div class="friend-warm-row" style="padding:8px 0;">
          <div class="friend-warm-avatar tone-${tones[idx % tones.length]}" style="width:36px;height:36px;font-size:12px;">${escapeHTML(getFriendInitials(u))}</div>
          <div class="friend-warm-info">
            <div class="friend-warm-name" style="font-size:13.5px;">${escapeHTML(u.name || u.username)}</div>
            <div class="friend-warm-sub">@${escapeHTML(u.username)}</div>
          </div>
          ${isConnected
            ? '<span class="friends-status-pill tone-mint">Added</span>'
            : isRequested
              ? '<span class="friends-status-pill tone-cream">Requested</span>'
              : `<div style="display:flex;gap:6px;">
                   <button type="button" class="friend-assign-pill" data-dir-req-user="${escapeHTML(u.username)}">Request</button>
                   <button type="button" class="friend-assign-pill is-primary" data-dir-add-user="${escapeHTML(u.username)}">Add</button>
                 </div>`}
        </div>`;
    }).join('');
  } catch {}
}


export function initFriendsEvents() {
  // Friends View & Add Friend Modal Actions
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
      const username = (state.user && state.user.username) ? state.user.username : 'guest';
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


  // Delegation Detail View
  // 3. Delegation Detail View
  const ddBack = document.getElementById('btn-dd-back');
  if (ddBack) ddBack.addEventListener('click', () => switchView('friends'));
  const ddViewTask = document.getElementById('btn-dd-view-task');
  if (ddViewTask) {
    ddViewTask.addEventListener('click', () => {
      if (state.viewingDelegationTaskId) openTaskDetail(state.viewingDelegationTaskId);
    });
  }


  // Select Friend Sheet Handlers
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


  // Friend Requests Sub-tabs, Accept/Decline & Directory Search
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
    const reqDir = e.target.closest('[data-dir-req-user]')?.dataset.dirReqUser;
    if (reqDir) {
      const base = getBackendBaseUrl();
      const key = await ensureApiKey();
      const res = await fetch(`${base}/api/friends/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
        body: JSON.stringify({ username: reqDir })
      }).catch(() => null);
      const body = await res?.json().catch(() => ({}));
      if (res && res.ok && body?.success) {
        showToast(`Friend request sent to @${reqDir}!`, 'success');
      } else {
        showToast(body?.error || 'Could not send friend request', 'info');
      }
      await fetchFriendRequestsFromCloud();
      searchDirectoryUsers(document.getElementById('friend-username-input')?.value || '');
      return;
    }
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

}
