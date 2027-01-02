/**
 * Synvy — Core State, Storage Keys & Defaults
 */

// --- Initial State & Storage Keys ---
export const STORAGE_KEY_TASKS = 'synvy_tasks_v1';
export const STORAGE_KEY_WATER = 'synvy_water_logs_v1';
export const STORAGE_KEY_REMINDERS = 'synvy_reminders_v1';
export const STORAGE_KEY_PREFS = 'synvy_preferences_v1';
export const STORAGE_KEY_API_KEY = 'synvy_api_key_v1';
export const STORAGE_KEY_AUTH_TOKEN = 'synvy_auth_token_v1';
export const STORAGE_KEY_AUTH_USER = 'synvy_auth_user_v1';
export const STORAGE_KEY_FRIENDS = 'synvy_friends_v1';
export const STORAGE_KEY_NOTES = 'synvy_notes_v1';
export const STORAGE_KEY_DELETED_TASKS = 'synvy_deleted_tasks_v1';
export const STORAGE_KEY_GUEST_MODE = 'synvy_guest_mode_v1';

// Default sample notes matching mockup screenshot
export const DEFAULT_NOTES = [
  {
    id: 'note_1',
    title: 'App Ideas',
    content: 'Ideas for new features, UI improvements and seamless Siri workflows.\n\n- Add interactive widgets\n- Dark cosmic gradients\n- Real-time voice notes sync',
    category: 'Study',
    tags: ['#ideas', '#product'],
    is_pinned: true,
    color: 'blue',
    icon: 'fa-lightbulb',
    created_at: '2026-10-16T10:00:00Z',
    updated_at: '2026-10-16T10:00:00Z',
    date_display: 'Oct 16, 2026'
  },
  {
    id: 'note_2',
    title: 'Lecture Notes',
    content: 'Important concepts from today\'s lecture on transformer architectures, attention mechanisms, and backpropagation.\n\nKey takeaways:\n1. Scaled dot-product attention\n2. Multi-head projection\n3. Positional encoding',
    category: 'Study',
    tags: ['#study', '#ai', '#important'],
    is_pinned: false,
    color: 'indigo',
    icon: 'fa-book-open',
    created_at: '2026-10-15T14:30:00Z',
    updated_at: '2026-10-15T14:30:00Z',
    date_display: 'Oct 15, 2026'
  },
  {
    id: 'note_3',
    title: 'Shopping List',
    content: 'Protein, fruits, notebooks, headphones, water bottles, electrolyte powders.\n\n- [ ] Whey isolate\n- [ ] Fresh berries\n- [ ] Wireless earbuds\n- [ ] Grid notebook',
    category: 'Personal',
    tags: ['#personal'],
    is_pinned: false,
    color: 'emerald',
    icon: 'fa-cart-shopping',
    created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    date_display: '2h ago'
  },
  {
    id: 'note_4',
    title: 'Daily Reflection',
    content: 'Today was productive. I completed my core tasks early, stayed hydrated with 2.5L water, and prepared the roadmap for tomorrow.\n\nGrateful for good health and steady progress.',
    category: 'Personal',
    tags: ['#journal', '#personal'],
    is_pinned: false,
    color: 'pink',
    icon: 'fa-heart',
    created_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    date_display: '5h ago'
  }
];

// Clean fresh defaults — no predefined sample data
export const DEFAULT_FRIENDS = [];
export const DEFAULT_TASKS = [];
export const SAMPLE_TASK_IDS = new Set(['1', '2', '3', '4', '5', '6']);
const SAMPLE_REMINDER_IDS = new Set(['r1', 'r2', 'r3', 'r4']);
const SAMPLE_WATER_IDS = new Set(['w1', 'w2']);
const SAMPLE_FRIEND_IDS = new Set(['usr_alex', 'usr_keval', 'usr_sarah']);

export const DEFAULT_WATER = [];
export const DEFAULT_REMINDERS = [];

export const DEFAULT_PREFS = {
  dailyWaterGoal: 2000,
  backendUrl: (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file:') && !window.location.origin.includes(':5500')) ? window.location.origin : 'https://luphonix-web.vercel.app',
  audioEnabled: true,
  hapticsEnabled: true,
  activeStreak: 3
};

export function getBackendBaseUrl() {
  let url = state.prefs && state.prefs.backendUrl ? state.prefs.backendUrl.trim() : '';
  if (!url || url === 'null' || url.startsWith('file:') || url.includes(':5500') || url.includes(':8080')) {
    url = (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file:') && !window.location.origin.includes(':5500') && !window.location.origin.includes(':8080'))
      ? window.location.origin
      : 'https://luphonix-web.vercel.app';
  }
  return url.replace(/\/$/, '');
}

// State object (automatically strips any legacy predefined sample IDs on load)
export const state = {
  tasks: (loadStorage(STORAGE_KEY_TASKS, DEFAULT_TASKS) || []).filter((t) => !SAMPLE_TASK_IDS.has(String(t.id))),
  waterLogs: (loadStorage(STORAGE_KEY_WATER, DEFAULT_WATER) || []).filter((w) => !SAMPLE_WATER_IDS.has(String(w.id))),
  reminders: (loadStorage(STORAGE_KEY_REMINDERS, DEFAULT_REMINDERS) || []).filter((r) => !SAMPLE_REMINDER_IDS.has(String(r.id))),
  prefs: loadStorage(STORAGE_KEY_PREFS, DEFAULT_PREFS),
  token: loadStorage(STORAGE_KEY_AUTH_TOKEN, null),
  user: loadStorage(STORAGE_KEY_AUTH_USER, null),
  friends: (loadStorage(STORAGE_KEY_FRIENDS, DEFAULT_FRIENDS) || []).filter((f) => !SAMPLE_FRIEND_IDS.has(String(f.id))),
  notes: loadStorage(STORAGE_KEY_NOTES, DEFAULT_NOTES),
  deletedTaskIds: loadStorage(STORAGE_KEY_DELETED_TASKS, []),
  currentFilter: 'all',
  currentRemFilter: 'day',
  currentReqFilter: 'all',
  currentNoteCategory: 'all',
  notesSearchQuery: '',
  notesSortBy: 'updated',
  editingNoteId: null,
  editingTaskId: null,
  editingReminderId: null,
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  selectedCalDay: new Date().getDate(),
  editorTags: [],
  selectedCategory: 'Personal',
  selectedCategoryColor: '#EC4899',
  isDictating: false,
  searchQuery: '',
  activeView: 'dashboard',
  authReturnView: 'welcome',
  isOnline: navigator.onLine,
  devicePollTimer: null
};

export function loadStorage(key, fallback) {
  try {
    let data = localStorage.getItem(key);
    if ((data === null || data === undefined) && key.startsWith('synvy_')) {
      data = localStorage.getItem(key.replace('synvy_', 'luphonix_'));
    }
    if (data === null || data === undefined) return fallback;
    try {
      return JSON.parse(data);
    } catch {
      return data; // Raw string (such as JWT token)
    }
  } catch (e) {
    return fallback;
  }
}

export function saveStorage(key, data) {
  try {
    if (typeof data === 'string') {
      localStorage.setItem(key, data);
    } else {
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch (e) {
    console.warn('Storage save failed:', e);
  }
}


export function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

