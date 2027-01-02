/**
 * Synvy — Hydration Tracking, Wave Cup & Weekly Chart
 */
import { state, STORAGE_KEY_WATER, saveStorage } from '../core/state.js';
import { playSound, showToast, openModal, closeAllModals } from '../core/feedback.js';
import { syncWaterToCloud, syncWaterResetToCloud, syncWaterDeleteToCloud, fetchWaterFromCloud } from '../core/sync.js';
import { switchView } from '../core/navigation.js';

// --- Hydration Calculation & Ring Animation ---
export function getTodayWaterTotal() {
  const today = new Date().toDateString();
  return state.waterLogs
    .filter((log) => new Date(log.timestamp).toDateString() === today)
    .reduce((sum, log) => sum + (log.amount_ml || 0), 0);
}

export function updateHydrationRings() {
  const totalMl = getTodayWaterTotal();
  const goalMl = state.prefs.dailyWaterGoal || 2000;
  const percent = Math.min(Math.round((totalMl / goalMl) * 100), 100);
  const circumference = 326.726; // 2 * PI * 52
  const offset = circumference - (percent / 100) * circumference;

  // Dashboard Ring Elements
  const dashVal = document.getElementById('dash-water-val');
  const dashGoal = document.getElementById('dash-water-goal');
  const dashPercent = document.getElementById('dash-water-percent');
  const dashProgress = document.getElementById('dash-ring-progress');

  if (dashVal) dashVal.textContent = totalMl.toLocaleString();
  if (dashGoal) dashGoal.textContent = goalMl.toLocaleString();
  if (dashPercent) dashPercent.textContent = `${percent}%`;
  if (dashProgress) dashProgress.style.strokeDashoffset = offset;

  // 14-Dot Matrix Progress Bar on Home Hydration Card
  const dotsWrap = document.getElementById('dash-water-dots');
  if (dotsWrap) {
    const totalDots = 14;
    const filledDots = Math.min(totalDots, Math.max(0, Math.round((percent / 100) * totalDots)));
    let dotsHtml = '';
    for (let i = 0; i < totalDots; i++) {
      dotsHtml += `<span class="home-water-dot${i < filledDots ? ' filled' : ''}"></span>`;
    }
    dotsWrap.innerHTML = dotsHtml;
  }

  // Hydration Page Elements
  const hydVal = document.getElementById('hyd-water-val');
  const hydGoalDisplay = document.getElementById('hyd-goal-display');
  const hydGoalText = document.getElementById('hyd-water-goal-text');
  const hydPercent = document.getElementById('hyd-water-percent');
  const hydProgress = document.getElementById('hyd-ring-progress');
  const hydWaveWrap = document.getElementById('hyd-wave-fill-wrap');
  const hydOrb = document.getElementById('hyd-wave-orb');

  if (hydVal) hydVal.textContent = totalMl.toLocaleString();
  if (hydGoalDisplay) hydGoalDisplay.textContent = goalMl.toLocaleString();
  if (hydGoalText) hydGoalText.textContent = goalMl.toLocaleString();
  if (hydPercent) hydPercent.textContent = `${percent}%`;
  if (hydProgress) hydProgress.style.strokeDashoffset = offset;
  if (hydWaveWrap) {
    // Shift wave down by (100 - percent)% of container so 62% fills ~62% height
    const translatePct = Math.max(-4, Math.min(92, 100 - percent - 8));
    hydWaveWrap.style.transform = `translateY(${translatePct}%)`;
  }
  if (hydOrb) {
    hydOrb.classList.toggle('low-fill', percent < 32);
  }

  renderWeeklyChart();
  renderDrinkHistory();
}

export function logWater(amount) {
  playSound('water');
  const parsedAmount = parseInt(amount, 10);
  const newLog = {
    id: 'w_' + Date.now(),
    amount_ml: parsedAmount,
    timestamp: new Date().toISOString()
  };
  state.waterLogs.unshift(newLog);
  saveStorage(STORAGE_KEY_WATER, state.waterLogs);
  updateHydrationRings();
  showToast(`${parsedAmount} ml added to your daily goal.`, 'water', {
    deltaMl: parsedAmount,
    totalMl: getTodayWaterTotal(),
    goalMl: state.prefs.dailyWaterGoal || 2000,
  });

  // Async background cloud sync if backend is active
  syncWaterToCloud(newLog);
}

export function renderWeeklyChart() {
  const container = document.getElementById('weekly-chart-bars');
  const avgLabel = document.getElementById('hyd-weekly-average');
  if (!container) return;

  container.innerHTML = '';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  const dayTotals = [];
  const goal = state.prefs.dailyWaterGoal || 2000;

  // Calculate past 7 days (including today)
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dStr = d.toDateString();
    const total = state.waterLogs
      .filter((l) => new Date(l.timestamp).toDateString() === dStr)
      .reduce((acc, l) => acc + l.amount_ml, 0);

    dayTotals.push({
      dayName: days[d.getDay()],
      total,
      isToday: i === 0
    });
  }

  const weeklySum = dayTotals.reduce((a, b) => a + b.total, 0);
  const avg = Math.round(weeklySum / 7);
  if (avgLabel) avgLabel.textContent = `Avg. ${avg.toLocaleString()} ml`;

  dayTotals.forEach((item) => {
    const heightPercent = Math.min(Math.round((item.total / goal) * 100), 100);
    const isGoalMet = item.total >= goal;

    const group = document.createElement('div');
    group.className = `chart-bar-group ${item.isToday ? 'today' : ''}`;
    group.innerHTML = `
      <div class="chart-bar-track" title="${item.dayName}: ${item.total} ml">
        <div class="chart-bar-fill ${isGoalMet ? 'goal-met' : ''}" style="height: ${item.total > 0 ? Math.max(heightPercent, 8) : 0}%;"></div>
      </div>
      <span class="chart-day-label">${item.dayName}</span>
    `;
    container.appendChild(group);
  });
}

export function renderDrinkHistory() {
  const list = document.getElementById('water-logs-list');
  const seeAllBtn = document.getElementById('btn-hyd-see-all');
  if (!list) return;

  const todayStr = new Date().toDateString();
  const todayLogs = state.waterLogs.filter((l) => new Date(l.timestamp).toDateString() === todayStr);

  if (seeAllBtn) {
    seeAllBtn.style.display = todayLogs.length > 2 ? 'inline-flex' : 'none';
    seeAllBtn.innerHTML = state.showAllWaterLogs ? 'Show less ↑' : 'See all <span aria-hidden="true">→</span>';
  }

  if (todayLogs.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="hyd-empty-badge" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 2.5C12 2.5 5.5 10.1 5.5 14.8C5.5 18.5 8.4 21.5 12 21.5C15.6 21.5 18.5 18.5 18.5 14.8C18.5 10.1 12 2.5 12 2.5Z" fill="currentColor"/>
          </svg>
        </div>
        <p>No water logged yet today. Tap +250 ml to start!</p>
      </div>
    `;
    return;
  }

  const visibleLogs = state.showAllWaterLogs ? todayLogs : todayLogs.slice(0, 3);
  list.innerHTML = visibleLogs
    .map((log) => {
      const time = new Date(log.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      return `
      <div class="hyd-log-row">
        <span class="hyd-log-icon" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <path d="M12 2.5C12 2.5 5.5 10.1 5.5 14.8C5.5 18.5 8.4 21.5 12 21.5C15.6 21.5 18.5 18.5 18.5 14.8C18.5 10.1 12 2.5 12 2.5Z" fill="currentColor"/>
            <path d="M9.6 15.1C9.6 16.7 10.6 18 12.1 18.3" stroke="rgba(255,255,255,0.65)" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </span>
        <span class="hyd-log-amount">+${log.amount_ml} ml</span>
        <span class="hyd-log-time">Today, ${time}</span>
        <button type="button" class="task-delete-btn hyd-log-del" data-delete-water="${log.id}" title="Remove entry" aria-label="Remove entry">✕</button>
      </div>
    `;
    })
    .join('');
}


export function initHydrationEvents() {
  // Hydration Quick & Custom Water Buttons
  // Quick Water Buttons (Dashboard + Hydration Page)
  document.querySelectorAll('[data-water]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const amount = btn.dataset.water;
      if (amount) logWater(amount);
    });
  });

  // Custom Water Buttons
  const customWaterBtns = [document.getElementById('btn-quick-custom'), document.getElementById('btn-hyd-custom')];
  customWaterBtns.forEach((btn) => {
    if (btn) btn.addEventListener('click', () => openModal('modal-water'));
  });

  // Custom Water Form
  const customWaterForm = document.getElementById('form-custom-water');
  if (customWaterForm) {
    customWaterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('custom-water-amount');
      if (input && input.value) {
        logWater(input.value);
        closeAllModals();
      }
    });
  }

  // Hydration Top Menu (•••) & See All Logs toggle
  const btnHydMore = document.getElementById('btn-hyd-more');
  const hydMoreMenu = document.getElementById('hyd-more-menu');
  if (btnHydMore && hydMoreMenu) {
    btnHydMore.addEventListener('click', (e) => {
      e.stopPropagation();
      hydMoreMenu.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!hydMoreMenu.contains(e.target) && e.target !== btnHydMore) {
        hydMoreMenu.classList.add('hidden');
      }
    });
  }

  const btnHydSeeAll = document.getElementById('btn-hyd-see-all');
  if (btnHydSeeAll) {
    btnHydSeeAll.addEventListener('click', () => {
      state.showAllWaterLogs = !state.showAllWaterLogs;
      renderDrinkHistory();
    });
  }

  // Reset Today's Water
  const resetWaterBtn = document.getElementById('btn-clear-water-logs');
  if (resetWaterBtn) {
    resetWaterBtn.addEventListener('click', async () => {
      if (hydMoreMenu) hydMoreMenu.classList.add('hidden');
      const todayStr = new Date().toDateString();
      state.waterLogs = state.waterLogs.filter((l) => new Date(l.timestamp).toDateString() !== todayStr);
      saveStorage(STORAGE_KEY_WATER, state.waterLogs);
      updateHydrationRings();
      showToast("Today's water logs reset", 'info');
      await syncWaterResetToCloud();
    });
  }

  // Delete individual water log
  document.addEventListener('click', async (e) => {
    const delWaterId = e.target.closest('[data-delete-water]')?.dataset.deleteWater;
    if (delWaterId) {
      state.waterLogs = state.waterLogs.filter((l) => l.id !== delWaterId);
      saveStorage(STORAGE_KEY_WATER, state.waterLogs);
      updateHydrationRings();
      showToast('Water log removed', 'info');
      await syncWaterDeleteToCloud(delWaterId);
    }
  });


  // Home Card Hydration Quick Log
  // Keep Going / Home Log + Button inside Hydration Card
  const btnKeepGoing = document.getElementById('btn-keep-going');
  if (btnKeepGoing) {
    btnKeepGoing.addEventListener('click', () => logWater(250));
  }

  const dashWaterCard = document.getElementById('dash-water-card');
  if (dashWaterCard) {
    dashWaterCard.addEventListener('click', (e) => {
      if (e.target.closest('#btn-home-log-water')) return;
      switchView('hydration');
    });
  }

  const btnHomeLogWater = document.getElementById('btn-home-log-water');
  if (btnHomeLogWater) {
    btnHomeLogWater.addEventListener('click', (e) => {
      e.stopPropagation();
      logWater(250);
    });
  }


  // Water Stepper Sheet Handlers
  // 7. Water Stepper Sheet Handlers
  function setWaterStepper(val) {
    const clamped = Math.max(50, Math.min(2500, Math.round(val / 50) * 50));
    const inp = document.getElementById('custom-water-amount');
    const disp = document.getElementById('water-stepper-display');
    if (inp) inp.value = String(clamped);
    if (disp) disp.textContent = String(clamped);
    document.querySelectorAll('#water-stepper-chips .water-preset-chip').forEach((c) => {
      c.classList.toggle('active', parseInt(c.dataset.stepMl, 10) === clamped);
    });
  }
  document.getElementById('btn-water-minus')?.addEventListener('click', () => {
    const cur = parseInt(document.getElementById('custom-water-amount')?.value || '250', 10);
    setWaterStepper(cur - 50);
  });
  document.getElementById('btn-water-plus')?.addEventListener('click', () => {
    const cur = parseInt(document.getElementById('custom-water-amount')?.value || '250', 10);
    setWaterStepper(cur + 50);
  });
  document.querySelectorAll('#water-stepper-chips .water-preset-chip').forEach((chip) => {
    chip.addEventListener('click', () => setWaterStepper(parseInt(chip.dataset.stepMl, 10)));
  });

}
