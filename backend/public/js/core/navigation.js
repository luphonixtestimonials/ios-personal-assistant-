/**
 * Synvy — Navigation, Floating Dock, Quick Access Sheet & Hold-Drag Radial Dial
 */
import { state, STORAGE_KEY_GUEST_MODE } from './state.js';
import { playSound, triggerHaptic, openModal } from './feedback.js';
import { fetchWaterFromCloud } from './sync.js';
import { resetTaskModalForm } from '../features/tasks.js';
import { showNotesListView, renderNotes } from '../features/notes.js';
import { fetchNotesFromCloud } from './sync.js';
import { renderFriendsList, fetchFriendsFromCloud, fetchFriendRequestsFromCloud } from '../features/friends.js';
import { fetchDevicesAndRequests } from '../features/siri.js';
import { renderNotifications, fetchNotificationsFromCloud } from '../features/notifications-settings.js';

// --- Tab Navigation Controller ---
export function switchView(viewName, options = {}) {
  if (!options.silent) playSound('click');
  document.body.classList.remove('editing-note-mode');
  // Dismiss any open dropdown / context menus on view switch
  document.querySelectorAll('.task-context-menu, .hyd-more-menu, .notes-sort-bar, .category-dropdown-menu, .task-assign-dropdown').forEach((m) => m.classList.add('hidden'));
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

  const hasActiveSession = Boolean(state.token) || (() => {
    try { return Boolean(sessionStorage.getItem(STORAGE_KEY_GUEST_MODE)); } catch { return false; }
  })();

  if (viewName === 'notifications') {
    renderNotifications();
    if (hasActiveSession && !options.skipCloud) fetchNotificationsFromCloud();
  }

  if (viewName === 'friends') {
    renderFriendsList();
    if (hasActiveSession && !options.skipCloud) {
      fetchFriendsFromCloud();
      fetchFriendRequestsFromCloud();
      fetchNotificationsFromCloud();
    }
  }

  if ((viewName === 'hydration' || viewName === 'dashboard') && hasActiveSession && !options.skipCloud) {
    fetchWaterFromCloud();
  }

  if (viewName === 'notes') {
    showNotesListView();
    renderNotes();
    if (hasActiveSession) fetchNotesFromCloud();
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


// --- Service Worker Registration & Auto-Update Engine ---
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  const activateWaiting = (reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  };

  const registerSwNow = () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        if (!hadController) {
          // Allow first-time SW install to claim without forcing a reload
          refreshing = true;
          setTimeout(() => { refreshing = false; }, 3000);
        }

        activateWaiting(reg);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              nw.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });

        reg.update().catch(() => {});

        // Automatically check for new deployments whenever iPhone Safari / PWA wakes up
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) reg.update().catch(() => {});
        });
        window.addEventListener('pageshow', () => {
          reg.update().catch(() => {});
        });
      })
      .catch((err) => console.log('Service Worker registration skipped:', err));
  };

  if (document.readyState === 'complete') {
    registerSwNow();
  } else {
    window.addEventListener('load', registerSwNow);
  }
}


export function initNavigationEvents() {
  // Clean up any stale cached Quick Access DOM if a previous shell rendered it
  document.getElementById('circular-nav-overlay')?.remove();

  // Bottom Nav & Radial Dial Menu
  // Bottom Nav Tabs
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      if (view) switchView(view);
    });
  });

  // Central Synvy Emblem - Tap OR Hold & Drag both use the Circular Radial Dial (Quick Access grid removed)
  const centerEmblem = document.getElementById('nav-btn-center-emblem');
  const radialOverlay = document.getElementById('radial-dial-overlay');
  const radialStage = document.getElementById('radial-dial-stage');
  const radialSectorsG = document.getElementById('radial-dial-sectors');
  const radialHub = document.getElementById('radial-dial-hub');
  const radialNotch = document.getElementById('radial-dial-notch');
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
  let radialDragTracking = false;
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

  function executeRadialChoice(chosen) {
    if (!chosen) return;
    playSound('check');
    if (chosen.view) {
      switchView(chosen.view);
    } else if (chosen.action === 'quick-add') {
      resetTaskModalForm();
      openModal('modal-task');
    }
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
      g.setAttribute('role', 'menuitem');
      g.setAttribute('aria-label', item.label);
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

      const entry = {
        ...item,
        idx,
        sDeg: RADIAL_START_DEG + idx * slotSpan,
        eDeg: RADIAL_START_DEG + (idx + 1) * slotSpan,
        tx: Math.cos(midRad) * 10,
        ty: Math.sin(midRad) * 10,
        el: g
      };

      g.addEventListener('pointerenter', () => {
        if (!radialDragTracking && radialDialActive) setActiveRadialSector(idx);
      });
      g.addEventListener('click', (e) => {
        e.stopPropagation();
        closeRadialDial();
        executeRadialChoice(entry);
      });

      radialSectorData.push(entry);
    });
  }

  function updateRadialHubReadout(idx) {
    if (!radialHubLabel || !radialHubSub || !radialHubIcon) return;
    if (idx >= 0 && radialSectorData[idx]) {
      const item = radialSectorData[idx];
      radialHubIcon.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${item.icon}</svg>`;
      radialHubLabel.textContent = item.label;
      radialHubSub.textContent = radialDragTracking ? 'Release to open' : 'Tap to open';
    } else {
      radialHubIcon.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="15" x2="17" y2="15"/></svg>';
      radialHubLabel.textContent = 'Menu';
      radialHubSub.textContent = radialDragTracking ? 'Drag to select' : 'Tap or drag';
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
    if (newIdx >= 0) playSound('tick');
    updateRadialHubReadout(newIdx);
  }

  function positionRadialStage() {
    if (!radialStage || !centerEmblem) return;
    const btnRect = centerEmblem.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    radialDialCx = Math.min(vw - 172, Math.max(172, btnRect.left + btnRect.width / 2));
    radialDialCy = Math.min(vh - 178, Math.max(174, btnRect.top - 104));
    radialStage.style.left = `${radialDialCx}px`;
    radialStage.style.top = `${radialDialCy}px`;
  }

  function openRadialDial(fromHold = false) {
    if (!radialOverlay || !radialStage || !centerEmblem) return;
    if (radialSectorData.length === 0) renderRadialDialSectors();

    positionRadialStage();
    radialSectorData.forEach((sec) => {
      sec.el.classList.toggle('is-current-view', Boolean(sec.view && sec.view === state.activeView));
    });

    radialDialActive = true;
    radialDragTracking = fromHold;
    setActiveRadialSector(-1);
    updateRadialHubReadout(-1);
    radialOverlay.classList.add('open');
    radialOverlay.setAttribute('aria-hidden', 'false');
    centerEmblem.setAttribute('aria-expanded', 'true');
    triggerHaptic(fromHold ? 'medium' : 'light');
  }

  function closeRadialDial() {
    radialDialActive = false;
    radialDragTracking = false;
    setActiveRadialSector(-1);
    if (centerEmblem) centerEmblem.setAttribute('aria-expanded', 'false');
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
      if (radialDialActive && !radialDragTracking) return;
      radialStartX = e.clientX;
      radialStartY = e.clientY;
      clearTimeout(radialHoldTimer);
      radialHoldTimer = setTimeout(() => {
        openRadialDial(true);
        const initialHit = hitTestRadialPointer(radialStartX, radialStartY);
        if (initialHit >= 0) setActiveRadialSector(initialHit);
      }, 210);
    });

    window.addEventListener('pointermove', (e) => {
      if (!radialHoldTimer && !radialDragTracking) return;
      const moved = Math.hypot(e.clientX - radialStartX, e.clientY - radialStartY);
      if (!radialDialActive && radialHoldTimer && moved >= 12) {
        clearTimeout(radialHoldTimer);
        radialHoldTimer = null;
        openRadialDial(true);
      }
      if (radialDialActive && radialDragTracking) {
        setActiveRadialSector(hitTestRadialPointer(e.clientX, e.clientY));
      }
    }, { passive: true });

    const finishRadialGesture = (shouldExecute) => {
      if (radialHoldTimer) {
        clearTimeout(radialHoldTimer);
        radialHoldTimer = null;
      }
      if (!radialDialActive || !radialDragTracking) return;
      const chosen = activeRadialIndex >= 0 ? radialSectorData[activeRadialIndex] : null;
      suppressNextMenuClick = true;
      setTimeout(() => { suppressNextMenuClick = false; }, 120);
      closeRadialDial();
      if (shouldExecute) executeRadialChoice(chosen);
    };

    window.addEventListener('pointerup', () => finishRadialGesture(true));
    window.addEventListener('pointercancel', () => finishRadialGesture(false));

    centerEmblem.addEventListener('click', (e) => {
      e.stopPropagation();
      if (suppressNextMenuClick) {
        suppressNextMenuClick = false;
        return;
      }
      if (radialDialActive) {
        closeRadialDial();
      } else {
        playSound('check');
        openRadialDial(false);
      }
    });
  }

  if (radialOverlay) {
    radialOverlay.addEventListener('click', (e) => {
      if (e.target === radialOverlay) closeRadialDial();
    });
  }
  if (radialHub) {
    radialHub.addEventListener('click', (e) => {
      e.stopPropagation();
      closeRadialDial();
    });
  }
  if (radialNotch) {
    radialNotch.addEventListener('click', (e) => {
      e.stopPropagation();
      closeRadialDial();
    });
  }

  // Close radial dial on Escape key or re-center on resize
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && radialDialActive) {
      closeRadialDial();
    }
  });

  window.addEventListener('resize', () => {
    if (radialDialActive) {
      positionRadialStage();
    }
  });

  // Header Quick Add
  const quickAddBtn = document.getElementById('btn-quick-add');
  if (quickAddBtn) {
    quickAddBtn.addEventListener('click', () => openModal('modal-task'));
  }


  // Brand Header & Hub Cards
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


  // Back Buttons & Header Utilities
  // Back Button on all sub-screens
  document.querySelectorAll('.view-back-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView('dashboard'));
  });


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

}
