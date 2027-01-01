/**
 * Synvy — Haptics, Audio Cues, Toasts, Modals & Confirm Dialogs
 */
import { state } from './state.js';
import { resetTaskModalForm } from '../features/tasks.js';
import { recordAlert } from '../features/notifications-settings.js';

// --- Premium Haptics (iOS Switch Taptic Engine + Android Vibration) & Apple Micro-Acoustics ---
export let audioCtx = null;
let noiseBuffer = null;
export let lastHapticAt = 0;
let lastSoundAt = 0;
export let iosHapticLabelEl = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getImpulseNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.022));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const env = Math.pow(1 - i / length, 3.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  noiseBuffer = buffer;
  return noiseBuffer;
}

// Apple Tock / KeypressClick / Peek / Delete dry micro-impulse synthesis
function playAppleImpulse(ctx, { filterType = 'bandpass', filterFreq = 1750, filterQ = 1.8, noiseGain = 0.065, bodyStart = 260, bodyEnd = 95, bodyGain = 0.032, durationSec = 0.015 }) {
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = getImpulseNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, now);
  filter.Q.setValueAtTime(filterQ, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(noiseGain, now + 0.0012);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  src.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  src.start(now);
  src.stop(now + durationSec + 0.006);

  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(bodyStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, bodyEnd), now + durationSec);

  oGain.gain.setValueAtTime(0.0001, now);
  oGain.gain.linearRampToValueAtTime(bodyGain, now + 0.001);
  oGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(oGain);
  oGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.006);
}

export function ensureIosHapticControl() {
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

export function triggerHaptic(style = 'light') {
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

export function playSoftFilteredTone(ctx, freqStart, freqEnd, durationSec, peakGain, delaySec = 0) {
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

export function playSound(type = 'click') {
  const hapticStyle =
    type === 'success' ? 'success' :
    (type === 'delete' || type === 'check' || type === 'water') ? 'medium' :
    'light';
  triggerHaptic(hapticStyle);

  if (!state.prefs || state.prefs.audioEnabled === false) return;

  const nowMs = performance.now();
  // Prevent generic click from overriding or double-firing right after a semantic action sound
  if ((type === 'click' || type === 'tick') && nowMs - lastSoundAt < 48) return;
  lastSoundAt = nowMs;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (type === 'click') {
      // Apple Tock.caf / KeypressClick crisp tactile wood-glass tap
      playAppleImpulse(ctx, {
        filterType: 'bandpass',
        filterFreq: 1750,
        filterQ: 1.8,
        noiseGain: 0.065,
        bodyStart: 260,
        bodyEnd: 95,
        bodyGain: 0.032,
        durationSec: 0.015,
      });
    } else if (type === 'tick') {
      // Apple Peek / Dial subtle detent tick
      playAppleImpulse(ctx, {
        filterType: 'bandpass',
        filterFreq: 2250,
        filterQ: 2.1,
        noiseGain: 0.034,
        bodyStart: 360,
        bodyEnd: 185,
        bodyGain: 0.016,
        durationSec: 0.01,
      });
    } else if (type === 'delete') {
      // Apple KeypressDelete subtle muted low-mid thud
      playAppleImpulse(ctx, {
        filterType: 'lowpass',
        filterFreq: 1050,
        filterQ: 1.1,
        noiseGain: 0.055,
        bodyStart: 195,
        bodyEnd: 74,
        bodyGain: 0.042,
        durationSec: 0.018,
      });
    } else if (type === 'water') {
      // Gentle iOS droplet resonance
      playSoftFilteredTone(ctx, 784, 1174.66, 0.11, 0.045, 0);
      playSoftFilteredTone(ctx, 1174.66, 1174.66, 0.09, 0.022, 0.04);
    } else if (type === 'check' || type === 'pop') {
      // Apple Pop.caf + Reminders crisp organic tap
      playAppleImpulse(ctx, {
        filterType: 'bandpass',
        filterFreq: 1900,
        filterQ: 1.5,
        noiseGain: 0.04,
        bodyStart: 390,
        bodyEnd: 780,
        bodyGain: 0.03,
        durationSec: 0.016,
      });
      playSoftFilteredTone(ctx, 659.25, 880, 0.075, 0.044, 0.004);
    } else if (type === 'success') {
      // Apple Pay / completion soft two-tone crystal chime
      playSoftFilteredTone(ctx, 659.25, 659.25, 0.14, 0.042, 0);
      playSoftFilteredTone(ctx, 987.77, 987.77, 0.18, 0.045, 0.065);
    }
  } catch (err) {
    // Audio not permitted or suspended, ignore gracefully
  }
}

// Unlock Web Audio on first touch/pointer gesture (critical for iOS Safari / PWA) & trigger light haptic
document.addEventListener('pointerdown', (e) => {
  if (state.prefs && state.prefs.audioEnabled !== false) {
    try { getAudioContext(); } catch (_) {}
  }
  const target = e.target.closest('button, [role="button"], .nav-item, .qa-grid-tile, .home-action-item, .task-item, .rem-row-item, .note-bento-card');
  if (target) triggerHaptic('light');
}, { passive: true });

// Global subtle Apple Tock click on interactive controls (debounced so semantic sounds take priority)
document.addEventListener('click', (e) => {
  const target = e.target.closest('button, [role="button"], .nav-item, .home-action-item, .filter-pill, .settings-row, .settings-account-card, .auth-circle-cta, .auth-primary-btn, .auth-oauth-btn, .auth-back-btn');
  if (!target || target.disabled) return;
  playSound('click');
});

// --- Toast Notifications (Single Polished Card + Bottom Progress + Coalescing) ---
let activeToastEl = null;
let activeToastHideTimer = null;
let activeToastRemoveTimer = null;
let activeToastState = null;

function cleanToastText(raw) {
  return String(raw || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '')
    .replace(/\uFE0F/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getToastSvgIcon(type) {
  if (type === 'water') {
    // Outlined water droplet with bottom-right check circle badge (matching reference)
    return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M11.5 3.2C11.5 3.2 5.8 9.9 5.8 14.1C5.8 17.3 8.3 19.8 11.5 19.8C12.3 19.8 13.1 19.6 13.8 19.3M15.8 10.7C14.3 7.5 11.5 3.2 11.5 3.2" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="16.8" cy="16.8" r="4.3" stroke="currentColor" stroke-width="1.55" fill="var(--toast-badge-bg, #CCE2DD)"/>
      <path d="M15.1 16.9L16.3 18.1L18.7 15.6" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  if (type === 'success') {
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2L10.9 14.6L15.8 9.6"/></svg>`;
  }
  if (type === 'error') {
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><line x1="12" y1="8.2" x2="12" y2="12.6"/><circle cx="12" cy="15.8" r="0.8" fill="currentColor"/></svg>`;
  }
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><line x1="12" y1="11" x2="12" y2="15.8"/><circle cx="12" cy="7.8" r="0.8" fill="currentColor"/></svg>`;
}

function dismissActiveToast() {
  clearTimeout(activeToastHideTimer);
  clearTimeout(activeToastRemoveTimer);
  if (!activeToastEl) return;
  activeToastEl.classList.add('is-leaving');
  const dyingEl = activeToastEl;
  activeToastRemoveTimer = setTimeout(() => {
    if (dyingEl === activeToastEl) {
      activeToastEl = null;
      activeToastState = null;
    }
    dyingEl.remove();
  }, 240);
}

export function showToast(message, type = 'info', options = {}) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const cleanMsg = cleanToastText(message);
  if (!options.skipAlert) {
    recordAlert('Synvy', cleanMsg, type);
  }

  clearTimeout(activeToastHideTimer);
  clearTimeout(activeToastRemoveTimer);

  const normalizedType = ['water', 'success', 'error', 'info'].includes(type) ? type : 'info';
  const isWaterDelta = normalizedType === 'water' && Number(options.deltaMl) > 0;
  const durationMs = Number(options.durationMs) || 3000;

  if (isWaterDelta && activeToastEl && activeToastEl.isConnected && activeToastState?.type === 'water') {
    const nextDelta = (activeToastState.deltaMl || 0) + Number(options.deltaMl);
    activeToastState = { type: 'water', deltaMl: nextDelta };

    const titleEl = activeToastEl.querySelector('.toast-title');
    const subEl = activeToastEl.querySelector('.toast-sub');
    if (titleEl) titleEl.textContent = 'Water logged';
    if (subEl) {
      subEl.textContent = `${nextDelta.toLocaleString()} ml added to your daily goal.`;
      subEl.hidden = false;
    }

    // Restart bottom progress bar cleanly & subtly bump card
    const barEl = activeToastEl.querySelector('.toast-progress');
    if (barEl) {
      barEl.style.animation = 'none';
      void barEl.offsetWidth;
      barEl.style.animation = `toastProgress ${durationMs}ms linear forwards`;
    }
    activeToastEl.classList.remove('is-leaving', 'is-bumping');
    void activeToastEl.offsetWidth;
    activeToastEl.classList.add('is-bumping');
  } else {
    if (activeToastEl && activeToastEl.isConnected) {
      activeToastEl.remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${normalizedType}`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');

    const defaultTitle = isWaterDelta
      ? 'Water logged'
      : (options.title || (normalizedType === 'success' ? 'Done' : normalizedType === 'error' ? 'Notice' : 'Synvy'));
    const subText = isWaterDelta
      ? `${Number(options.deltaMl).toLocaleString()} ml added to your daily goal.`
      : (options.subtitle || cleanMsg);

    // If non-water toast has same short message, render crisp single-line or clean title + subtitle
    const useTwoLines = Boolean(isWaterDelta || options.subtitle || (options.title && cleanMsg));

    toast.innerHTML = `
      <span class="toast-icon-badge" aria-hidden="true">${getToastSvgIcon(normalizedType)}</span>
      <span class="toast-body">
        <span class="toast-title"></span>
        <span class="toast-sub"${useTwoLines ? '' : ' hidden'}></span>
      </span>
      <button type="button" class="toast-close-btn" aria-label="Dismiss notification">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
      <span class="toast-progress" aria-hidden="true"></span>
    `;

    toast.querySelector('.toast-title').textContent = useTwoLines ? defaultTitle : cleanMsg;
    const subEl = toast.querySelector('.toast-sub');
    if (subEl && useTwoLines) subEl.textContent = subText;

    const closeBtn = toast.querySelector('.toast-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dismissActiveToast();
      });
    }

    const barEl = toast.querySelector('.toast-progress');
    if (barEl) {
      barEl.style.animation = `toastProgress ${durationMs}ms linear forwards`;
    }

    container.appendChild(toast);
    activeToastEl = toast;
    activeToastState = isWaterDelta
      ? { type: 'water', deltaMl: Number(options.deltaMl) }
      : { type: normalizedType };
  }

  activeToastHideTimer = setTimeout(dismissActiveToast, durationMs);
}

// --- Dynamic Greeting ---
export function updateGreeting() {
  const timeEl = document.getElementById('greeting-time');
  const titleEl = document.getElementById('greeting-title');
  if (!timeEl || !titleEl) return;

  const hour = new Date().getHours();
  let timeText = 'Good Morning';
  if (hour >= 12 && hour < 17) timeText = 'Good Afternoon';
  else if (hour >= 17 && hour < 22) timeText = 'Good Evening';
  else if (hour >= 22 || hour < 5) timeText = 'Good Night';

  const rawName = state.user && state.user.name ? String(state.user.name).trim() : '';
  const userName = rawName ? rawName.split(/\s+/)[0] : 'there';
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


// --- Modal Controllers ---
export function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('active');
    document.body.classList.add('modal-open');
    const input = modal.querySelector('input');
    if (input) setTimeout(() => input.focus(), 150);
  }
}

export function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('active');
  if (id === 'modal-task') resetTaskModalForm();
  if (!document.querySelector('.modal-overlay.active')) {
    document.body.classList.remove('modal-open');
  }
}

export function closeAllModals() {
  document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.remove('active'));
  document.body.classList.remove('modal-open');
  resetTaskModalForm();
}


// --- Dynamic Island & Safe Area Detection ---
export function initSafeAreaInsets() {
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

export let confirmModalCallback = null;
export let friendRequestData = { incoming: [], sent: [] };
export let selectFriendContext = { taskId: null, mode: 'modal-task', selectedVal: '' };
export let pendingRepeatChoice = 'daily';

export function openConfirmDialog({ title, desc, confirmLabel = 'Delete', onConfirm }) {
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

export function closeConfirmDialog() {
  const modal = document.getElementById('modal-confirm');
  if (modal) modal.classList.remove('active');
  confirmModalCallback = null;
}


export function initFeedbackEvents() {
  // Modal Close Buttons
  // Modal Close Buttons
  document.querySelectorAll('.modal-close-btn').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeAllModals();
    });
  });


  // Confirm Dialog Handlers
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

}
