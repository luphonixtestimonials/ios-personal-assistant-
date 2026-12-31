/**
 * Synvy — Authentication & User Profile Management
 */
import {
  state,
  STORAGE_KEY_AUTH_TOKEN,
  STORAGE_KEY_AUTH_USER,
  STORAGE_KEY_API_KEY,
  saveStorage,
  getBackendBaseUrl
} from './state.js';
import { playSound, showToast, updateGreeting, openModal, closeAllModals } from './feedback.js';
import { ensureApiKey, syncAllWithCloud, fetchWaterFromCloud, updateApiKeyUI, setCurrentApiKey } from './sync.js';
import { switchView } from './navigation.js';
import { getFriendInitials } from '../features/friends.js';

// --- Authentication Engine (Sign In & Sign Up) ---
export function updateAuthUI() {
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

export async function loginUser(email, password) {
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
    setCurrentApiKey(state.token);
    localStorage.setItem(STORAGE_KEY_API_KEY, state.token);
    updateApiKeyUI(state.token);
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

export async function registerUser(name, email, password, username) {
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

export function logoutUser() {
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

export function openProfileView() {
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


export function initAuthEvents() {
  // Auth Modal & Form Listeners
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


  // Edit Profile View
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

}
