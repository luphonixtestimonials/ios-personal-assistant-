/**
 * Synvy — Authentication, Onboarding Screens & User Profile Management
 */
import {
  state,
  STORAGE_KEY_AUTH_TOKEN,
  STORAGE_KEY_AUTH_USER,
  STORAGE_KEY_API_KEY,
  STORAGE_KEY_GUEST_MODE,
  STORAGE_KEY_TASKS,
  STORAGE_KEY_WATER,
  STORAGE_KEY_REMINDERS,
  STORAGE_KEY_NOTES,
  STORAGE_KEY_FRIENDS,
  STORAGE_KEY_DELETED_TASKS,
  saveStorage,
  getBackendBaseUrl
} from './state.js';
import { playSound, showToast, updateGreeting, openModal, closeAllModals } from './feedback.js';
import { ensureApiKey, syncAllWithCloud, fetchWaterFromCloud, fetchNotesFromCloud, updateApiKeyUI, setCurrentApiKey } from './sync.js';
import { switchView } from './navigation.js';
import { getFriendInitials, renderFriendsList, fetchFriendsFromCloud } from '../features/friends.js';
import { fetchNotificationsFromCloud, clearLocalAlerts } from '../features/notifications-settings.js';
import { renderTasks } from '../features/tasks.js';

function getDisplayParts() {
  const user = state.user;
  if (!user || !state.token) {
    return {
      firstName: 'Guest',
      fullName: 'Guest',
      username: 'guest',
      email: 'guest@synvy.local',
      id: 'user_siri_default',
      initial: 'G',
      initials: 'G',
      isSignedIn: false,
    };
  }
  const fullName = (user.name || user.username || user.email || 'Account').trim();
  const parts = fullName.split(/\s+/).filter(Boolean);
  const firstName = parts[0] || 'Account';
  const initial = firstName.charAt(0).toUpperCase();
  const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : initial;
  const username = user.username || (user.email ? user.email.split('@')[0] : 'member');
  return {
    firstName,
    fullName,
    username,
    email: user.email || '',
    id: user.id || '',
    initial,
    initials,
    isSignedIn: true,
  };
}

function clearAuthAlerts() {
  ['login-error-msg', 'login-info-msg', 'signup-error-msg'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

export function consumeGoogleSsoCallback() {
  const result = { tokenReceived: false, ssoError: null };
  try {
    const hash = window.location.hash || '';
    if (hash.includes('google_token=')) {
      const params = new URLSearchParams(hash.replace(/^#/, ''));
      const token = params.get('google_token');
      if (token) {
        state.token = token;
        saveStorage(STORAGE_KEY_AUTH_TOKEN, token);
        localStorage.setItem(STORAGE_KEY_API_KEY, token);
        localStorage.removeItem(STORAGE_KEY_GUEST_MODE);
        sessionStorage.removeItem(STORAGE_KEY_GUEST_MODE);
        setCurrentApiKey(token);
        window.history.replaceState(null, '', '/');
        result.tokenReceived = true;
        return result;
      }
    }
    const searchParams = new URLSearchParams(window.location.search || '');
    const err = searchParams.get('sso_error');
    if (err) {
      result.ssoError = err;
      window.history.replaceState(null, '', '/login');
    }
  } catch {}
  return result;
}

export function showSsoErrorBanner(errorCode) {
  const errorDiv = document.getElementById('login-error-msg');
  const errorText = document.getElementById('login-error-text');
  const infoDiv = document.getElementById('login-info-msg');
  const infoText = document.getElementById('login-info-text');
  const callbackUrl = `${getBackendBaseUrl()}/api/auth/google/callback`;

  if (errorCode === 'google_not_configured') {
    if (errorDiv) errorDiv.style.display = 'none';
    if (infoText) {
      infoText.textContent = `Google SSO needs GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET set on the server. Authorized redirect URI: ${callbackUrl}`;
    }
    if (infoDiv) infoDiv.style.display = 'flex';
    return;
  }

  const map = {
    access_denied: 'Google Sign-In was cancelled.',
    invalid_state: 'Google Sign-In session expired. Please try again.',
    token_exchange_failed: 'Could not complete Google Sign-In. Check server OAuth credentials.',
    unverified_google_email: 'Your Google account email is not verified.',
  };
  if (infoDiv) infoDiv.style.display = 'none';
  if (errorText) errorText.textContent = map[errorCode] || 'Google Sign-In failed. Please try again.';
  if (errorDiv) errorDiv.style.display = 'flex';
}

function showLegalSheet(kicker, title, bodyHtml) {
  const kickerEl = document.getElementById('legal-modal-kicker');
  const titleEl = document.getElementById('legal-modal-title');
  const bodyEl = document.getElementById('legal-modal-body');
  if (kickerEl) kickerEl.textContent = kicker;
  if (titleEl) titleEl.textContent = title;
  if (bodyEl) bodyEl.innerHTML = bodyHtml;
  openModal('modal-legal');
}

// --- Authentication UI Sync ---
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
  const settingsName = document.getElementById('settings-account-name');
  const settingsSub = document.getElementById('settings-account-sub');
  const settingsInitials = document.getElementById('settings-account-initials');

  const info = getDisplayParts();

  if (myHandleEl) myHandleEl.textContent = `@${info.username}`;
  if (accountHandleEl) accountHandleEl.textContent = `@${info.username}`;

  if (info.isSignedIn) {
    if (userAuthPill) userAuthPill.classList.add('logged-in');
    if (nameSpan) nameSpan.textContent = info.firstName;
    if (avatarIcon) avatarIcon.textContent = info.initial;
    if (accountName) accountName.textContent = info.fullName;
    if (accountEmail) accountEmail.textContent = info.email;
    if (accountId) accountId.textContent = info.id;
    if (accountAvatarChar) accountAvatarChar.textContent = info.initial;
    if (settingsName) settingsName.textContent = info.fullName;
    if (settingsSub) settingsSub.textContent = info.email || `@${info.username}`;
    if (settingsInitials) settingsInitials.textContent = info.initials;
  } else {
    if (userAuthPill) userAuthPill.classList.remove('logged-in');
    if (nameSpan) nameSpan.textContent = 'Sign In';
    if (avatarIcon) avatarIcon.innerHTML = '<i class="fa-solid fa-user" aria-hidden="true"></i>';
    if (accountName) accountName.textContent = 'Guest';
    if (accountEmail) accountEmail.textContent = 'guest@synvy.local';
    if (accountId) accountId.textContent = 'user_siri_default';
    if (accountAvatarChar) accountAvatarChar.textContent = 'G';
    if (settingsName) settingsName.textContent = 'Guest';
    if (settingsSub) settingsSub.textContent = 'Sign in to sync your account';
    if (settingsInitials) settingsInitials.textContent = 'G';
  }
}

export async function refreshAuthProfile() {
  if (!state.token) return false;
  const base = getBackendBaseUrl();
  try {
    const res = await fetch(`${base}/api/auth/me`, {
      headers: {
        'Authorization': `Bearer ${state.token}`,
        'Accept': 'application/json',
      },
    }).catch(() => null);

    if (res && (res.status === 401 || res.status === 404)) {
      // Stale/flushed user session: clear local auth state and show opening screen
      state.token = null;
      state.user = null;
      try {
        localStorage.removeItem(STORAGE_KEY_AUTH_TOKEN);
        localStorage.removeItem(STORAGE_KEY_AUTH_USER);
        localStorage.removeItem(STORAGE_KEY_API_KEY);
        localStorage.removeItem(STORAGE_KEY_GUEST_MODE);
        localStorage.removeItem(STORAGE_KEY_TASKS);
        localStorage.removeItem(STORAGE_KEY_WATER);
        localStorage.removeItem(STORAGE_KEY_REMINDERS);
        localStorage.removeItem(STORAGE_KEY_NOTES);
        localStorage.removeItem(STORAGE_KEY_FRIENDS);
        localStorage.removeItem(STORAGE_KEY_DELETED_TASKS);
        sessionStorage.removeItem(STORAGE_KEY_GUEST_MODE);
      } catch {}
      setCurrentApiKey('');
      updateAuthUI();
      updateGreeting();
      renderTasks();
      renderFriendsList();
      if (!['/login', '/signup', '/welcome'].includes(window.location.pathname)) {
        switchView('welcome', { silent: true });
      }
      return false;
    }
    if (res && res.ok) {
      const body = await res.json().catch(() => null);
      const user = body?.data?.user || body?.user;
      if (user) {
        state.user = user;
        saveStorage(STORAGE_KEY_AUTH_USER, state.user);
        updateAuthUI();
        updateGreeting();
        renderTasks();
        renderFriendsList();
        return true;
      }
    }
  } catch {
    // Offline: keep cached user profile
  }
  return true;
}

export async function loginUser(email, password) {
  const base = getBackendBaseUrl();
  const errorDiv = document.getElementById('login-error-msg');
  const errorText = document.getElementById('login-error-text');
  const infoDiv = document.getElementById('login-info-msg');
  const submitBtn = document.getElementById('btn-submit-login');
  const btnText = submitBtn?.querySelector('.btn-text');
  const btnSpinner = submitBtn?.querySelector('.btn-spinner');

  if (errorDiv) errorDiv.style.display = 'none';
  if (infoDiv) infoDiv.style.display = 'none';
  if (submitBtn) submitBtn.disabled = true;
  if (btnText) btnText.textContent = 'Logging in...';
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
    try {
      localStorage.removeItem(STORAGE_KEY_GUEST_MODE);
      sessionStorage.removeItem(STORAGE_KEY_GUEST_MODE);
    } catch {}

    setCurrentApiKey(state.token);
    localStorage.setItem(STORAGE_KEY_API_KEY, state.token);
    updateApiKeyUI(state.token);

    updateAuthUI();
    updateGreeting();
    renderTasks();
    renderFriendsList();
    closeAllModals();

    if (['/welcome', '/login', '/signup', '/auth'].includes(window.location.pathname)) {
      window.history.replaceState(null, '', '/');
    }

    switchView('dashboard', { silent: true });
    playSound('success');
    const firstName = (state.user?.name || 'back').trim().split(/\s+/)[0];
    showToast(`Welcome back, ${firstName}!`, 'success');

    syncAllWithCloud(true);
    fetchWaterFromCloud();
    fetchNotesFromCloud();
    fetchFriendsFromCloud();
  } catch (err) {
    clearTimeout(timeoutTimer);
    const msg = err.name === 'AbortError' ? 'Server timed out. Please try again.' : (err.message || 'Login failed.');
    if (errorText) errorText.textContent = msg;
    if (errorDiv) errorDiv.style.display = 'flex';
    showToast(msg, 'error');
  } finally {
    clearTimeout(timeoutTimer);
    if (submitBtn) submitBtn.disabled = false;
    if (btnText) btnText.textContent = 'Log in';
    if (btnSpinner) btnSpinner.classList.add('hidden');
  }
}

export async function registerUser(name, email, password, username) {
  const base = getBackendBaseUrl();
  const errorDiv = document.getElementById('signup-error-msg');
  const errorText = document.getElementById('signup-error-text');
  const submitBtn = document.getElementById('btn-submit-signup');
  const btnText = submitBtn?.querySelector('.btn-text');
  const btnSpinner = submitBtn?.querySelector('.btn-spinner');

  if (errorDiv) errorDiv.style.display = 'none';
  if (submitBtn) submitBtn.disabled = true;
  if (btnText) btnText.textContent = 'Creating account...';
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
    try {
      localStorage.removeItem(STORAGE_KEY_GUEST_MODE);
      sessionStorage.removeItem(STORAGE_KEY_GUEST_MODE);
    } catch {}

    setCurrentApiKey(state.token);
    localStorage.setItem(STORAGE_KEY_API_KEY, state.token);
    updateApiKeyUI(state.token);

    updateAuthUI();
    updateGreeting();
    renderTasks();
    renderFriendsList();
    closeAllModals();

    if (['/welcome', '/login', '/signup', '/auth'].includes(window.location.pathname)) {
      window.history.replaceState(null, '', '/');
    }

    switchView('dashboard', { silent: true });
    playSound('success');
    const firstName = (state.user?.name || 'there').trim().split(/\s+/)[0];
    showToast(`Welcome to SYNVY, ${firstName}!`, 'success');

    syncAllWithCloud(true);
    fetchWaterFromCloud();
    fetchNotesFromCloud();
    fetchFriendsFromCloud();
  } catch (err) {
    clearTimeout(timeoutTimer);
    const msg = err.name === 'AbortError' ? 'Server timed out. Please try again.' : (err.message || 'Registration failed.');
    if (errorText) errorText.textContent = msg;
    if (errorDiv) errorDiv.style.display = 'flex';
    showToast(msg, 'error');
  } finally {
    clearTimeout(timeoutTimer);
    if (submitBtn) submitBtn.disabled = false;
    if (btnText) btnText.textContent = 'Create account';
    if (btnSpinner) btnSpinner.classList.add('hidden');
  }
}

export function logoutUser() {
  state.token = null;
  state.user = null;
  state.authReturnView = 'welcome';
  try {
    localStorage.removeItem(STORAGE_KEY_AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEY_AUTH_USER);
    localStorage.removeItem(STORAGE_KEY_API_KEY);
    localStorage.removeItem(STORAGE_KEY_GUEST_MODE);
    sessionStorage.removeItem(STORAGE_KEY_GUEST_MODE);
  } catch {}
  setCurrentApiKey('');
  clearLocalAlerts();
  updateAuthUI();
  updateGreeting();
  renderTasks();
  renderFriendsList();
  fetchNotificationsFromCloud();
  closeAllModals();
  clearAuthAlerts();
  const pwInput = document.getElementById('login-password');
  if (pwInput) pwInput.value = '';
  switchView('login', { silent: true });
  showToast('Signed out of SYNVY', 'info');
}

export function openProfileView() {
  const nameEl = document.getElementById('profile-name-input');
  const userEl = document.getElementById('profile-username-input');
  const emailEl = document.getElementById('profile-email-input');
  const bioEl = document.getElementById('profile-bio-input');
  const avEl = document.getElementById('profile-avatar-preview');
  const handleEl = document.getElementById('profile-handle-label');

  const name = state.user?.name || 'Guest';
  const username = state.user?.username || 'guest';
  const email = state.user?.email || 'guest@synvy.local';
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
  const openAuthOrAccount = () => {
    if (state.user && state.token) {
      openModal('modal-account');
    } else {
      state.authReturnView = state.activeView || 'dashboard';
      clearAuthAlerts();
      switchView('login');
    }
  };

  const userAuthPill = document.getElementById('user-auth-pill');
  if (userAuthPill) {
    userAuthPill.addEventListener('click', openAuthOrAccount);
  }

  const settingsAccountRow = document.getElementById('settings-account-row');
  if (settingsAccountRow) {
    settingsAccountRow.addEventListener('click', openAuthOrAccount);
  }

  // Welcome -> Login
  const btnWelcomeStart = document.getElementById('btn-welcome-get-started');
  if (btnWelcomeStart) {
    btnWelcomeStart.addEventListener('click', () => {
      state.authReturnView = 'welcome';
      clearAuthAlerts();
      switchView('login');
    });
  }

  // Login Back -> Welcome (or caller in-app view if guest clicked Sign In)
  const btnLoginBack = document.getElementById('btn-login-back');
  if (btnLoginBack) {
    btnLoginBack.addEventListener('click', () => {
      clearAuthAlerts();
      const target = (state.authReturnView && state.authReturnView !== 'login' && state.authReturnView !== 'signup')
        ? state.authReturnView
        : 'welcome';
      switchView(target);
    });
  }

  // Signup Back -> Login
  const btnSignupBack = document.getElementById('btn-signup-back');
  if (btnSignupBack) {
    btnSignupBack.addEventListener('click', () => {
      clearAuthAlerts();
      switchView('login');
    });
  }

  // Switch Login <-> Signup
  const linkSwitchSignup = document.getElementById('link-switch-to-signup');
  if (linkSwitchSignup) {
    linkSwitchSignup.addEventListener('click', (e) => {
      e.preventDefault();
      clearAuthAlerts();
      switchView('signup');
      const nameInput = document.getElementById('signup-name');
      if (nameInput) setTimeout(() => nameInput.focus(), 140);
    });
  }

  const linkSwitchLogin = document.getElementById('link-switch-to-login');
  if (linkSwitchLogin) {
    linkSwitchLogin.addEventListener('click', (e) => {
      e.preventDefault();
      clearAuthAlerts();
      switchView('login');
      const emailInput = document.getElementById('login-email');
      if (emailInput) setTimeout(() => emailInput.focus(), 140);
    });
  }

  // Guest fallback
  const btnContinueGuest = document.getElementById('btn-auth-continue-guest');
  if (btnContinueGuest) {
    btnContinueGuest.addEventListener('click', () => {
      try { sessionStorage.setItem(STORAGE_KEY_GUEST_MODE, '1'); } catch {}
      clearAuthAlerts();
      switchView('dashboard');
      ensureApiKey();
      syncAllWithCloud();
      fetchWaterFromCloud();
      fetchNotesFromCloud();
      fetchFriendsFromCloud();
      showToast('Continuing in local Guest mode', 'info');
    });
  }

  // Forgot password
  const btnForgotPassword = document.getElementById('btn-forgot-password');
  if (btnForgotPassword) {
    btnForgotPassword.addEventListener('click', () => {
      showLegalSheet(
        'Account recovery',
        'Reset your password',
        'Password recovery via email is not enabled on this server yet. If you no longer remember your password, you can create a new account or sign in using your existing email or @username.'
      );
    });
  }

  // Social OAuth buttons
  document.getElementById('btn-oauth-apple')?.addEventListener('click', () => {
    const infoDiv = document.getElementById('login-info-msg');
    const infoText = document.getElementById('login-info-text');
    const errorDiv = document.getElementById('login-error-msg');
    if (errorDiv) errorDiv.style.display = 'none';
    if (infoText) {
      infoText.textContent = 'Apple Sign-In requires an Apple Developer Service ID configuration. You can use Google SSO or email & password.';
    }
    if (infoDiv) infoDiv.style.display = 'flex';
    showToast('Apple OAuth not configured', 'info');
  });

  const googleBtn = document.getElementById('btn-oauth-google');
  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      const base = getBackendBaseUrl();
      const infoDiv = document.getElementById('login-info-msg');
      const infoText = document.getElementById('login-info-text');
      const errorDiv = document.getElementById('login-error-msg');
      const labelSpan = googleBtn.querySelector('span');
      const origLabel = labelSpan ? labelSpan.textContent : 'Continue with Google';

      if (errorDiv) errorDiv.style.display = 'none';
      if (infoDiv) infoDiv.style.display = 'none';
      googleBtn.disabled = true;
      if (labelSpan) labelSpan.textContent = 'Connecting to Google...';

      try {
        const res = await fetch(`${base}/api/auth/google/status`, { cache: 'no-store' });
        const statusData = await res.json().catch(() => ({}));
        if (res.ok && statusData.configured) {
          window.location.assign(`${base}/api/auth/google/start`);
          return;
        }
        const redirectUri = statusData.callbackUrl || `${base}/api/auth/google/callback`;
        if (infoText) {
          infoText.textContent = `Google SSO is wired and ready. Add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET to enable it. Redirect URI: ${redirectUri}`;
        }
        if (infoDiv) infoDiv.style.display = 'flex';
        showToast('Add GOOGLE_CLIENT_ID & SECRET to activate Google SSO', 'info');
      } catch {
        showSsoErrorBanner('google_sso_failed');
      } finally {
        googleBtn.disabled = false;
        if (labelSpan) labelSpan.textContent = origLabel;
      }
    });
  }

  // Legal sheets
  document.getElementById('btn-open-terms')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showLegalSheet(
      'Legal',
      'Terms of Service',
      'By creating a SYNVY account, you agree to use your workspace responsibly. Tasks, hydration logs, notes, and reminders are stored for your personal productivity sync.'
    );
  });
  document.getElementById('btn-open-privacy')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showLegalSheet(
      'Legal',
      'Privacy Policy',
      'SYNVY stores only the account details, tasks, notes, reminders, and hydration records you create. Passwords are encrypted and never readable in plain text. You can export or delete your account anytime in Settings.'
    );
  });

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

  const formLogin = document.getElementById('form-auth-login');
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

  const formSignup = document.getElementById('form-auth-signup');
  if (formSignup) {
    formSignup.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('signup-name')?.value.trim();
      const email = document.getElementById('signup-email')?.value.trim();
      const password = document.getElementById('signup-password')?.value;
      const termsChecked = document.getElementById('signup-terms-check')?.checked;
      const errorDiv = document.getElementById('signup-error-msg');
      const errorText = document.getElementById('signup-error-text');

      if (!termsChecked) {
        const msg = 'Please agree to the Terms and Privacy Policy to continue.';
        if (errorText) errorText.textContent = msg;
        if (errorDiv) errorDiv.style.display = 'flex';
        showToast(msg, 'error');
        return;
      }

      if (name && email && password) {
        registerUser(name, email, password);
      }
    });
  }

  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', logoutUser);
  }

  // Edit Profile View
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

      state.user = {
        ...(state.user || { id: 'user_siri_default', email: 'guest@synvy.local' }),
        name,
        username: username || state.user?.username || 'guest',
        bio,
      };
      saveStorage(STORAGE_KEY_AUTH_USER, state.user);
      updateAuthUI();
      updateGreeting();
      renderTasks();
      renderFriendsList();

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
            updateGreeting();
          }
        }
      } catch {}

      playSound('success');
      showToast('Profile saved!', 'success');
      switchView('settings');
    });
  }
}
