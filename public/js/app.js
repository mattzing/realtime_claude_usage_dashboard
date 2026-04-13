// Main application logic

(function() {
  // State
  let dateRange = { start: null, end: null };
  let autoRefreshEnabled = true;
  let autoRefreshInterval = null;
  let refreshIntervalSeconds = 60;
  let countdownSeconds = 0;
  let countdownInterval = null;
  let isLoading = false;
  let activePreset = '7d';

  // DOM elements
  const dashboardEl = document.getElementById('dashboard-content');
  const setupEl = document.getElementById('setup-content');
  const errorBanner = document.getElementById('error-banner');
  const errorText = document.getElementById('error-text');
  const refreshBtn = document.getElementById('refresh-btn');
  const autoRefreshToggle = document.getElementById('auto-refresh-toggle');
  const countdownEl = document.getElementById('countdown');
  const lastUpdatedEl = document.getElementById('last-updated');
  const toastContainer = document.getElementById('toast-container');

  // Initialize
  async function init() {
    // Check API health
    try {
      const health = await fetchHealth();
      if (!health.ok) {
        showSetup();
        return;
      }
    } catch {
      showSetup();
      return;
    }

    // Load server config
    try {
      const cfg = await fetchConfig();
      refreshIntervalSeconds = cfg.refreshInterval || 60;
    } catch {}

    showDashboard();
    setDatePreset('7d');
    initCharts();
    bindEvents();
    await loadAllData();
    startAutoRefresh();
  }

  function showSetup() {
    dashboardEl.style.display = 'none';
    setupEl.style.display = 'block';
  }

  function showDashboard() {
    dashboardEl.style.display = 'block';
    setupEl.style.display = 'none';
  }

  function initCharts() {
    createUsageTimeseriesChart('chart-usage-timeseries');
    createCostTimeseriesChart('chart-cost-timeseries');
    createModelUsageChart('chart-model-usage');
    createTokenBreakdownChart('chart-token-breakdown');
    createCostBreakdownChart('chart-cost-breakdown');
  }

  function bindEvents() {
    // Date presets
    document.querySelectorAll('.date-presets button').forEach(btn => {
      btn.addEventListener('click', () => {
        setDatePreset(btn.dataset.range);
        loadAllData();
      });
    });

    // Custom date inputs
    document.getElementById('date-start').addEventListener('change', onCustomDateChange);
    document.getElementById('date-end').addEventListener('change', onCustomDateChange);

    // Refresh button
    refreshBtn.addEventListener('click', () => loadAllData());

    // Auto-refresh toggle
    autoRefreshToggle.addEventListener('click', toggleAutoRefresh);
  }

  function setDatePreset(preset) {
    activePreset = preset;
    const now = new Date();
    let start, end;

    switch (preset) {
      case 'today':
        start = startOfDay(now);
        end = now;
        break;
      case '7d':
        start = new Date(now.getTime() - 7 * 86400000);
        end = now;
        break;
      case '30d':
        start = new Date(now.getTime() - 30 * 86400000);
        end = now;
        break;
      case 'this-month':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = now;
        break;
      case 'last-month':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        break;
      default:
        return;
    }

    dateRange.start = start.toISOString();
    dateRange.end = end.toISOString();

    // Update date inputs
    document.getElementById('date-start').value = toISODate(start);
    document.getElementById('date-end').value = toISODate(end);

    // Update active button
    document.querySelectorAll('.date-presets button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.range === preset);
    });
  }

  function onCustomDateChange() {
    const startVal = document.getElementById('date-start').value;
    const endVal = document.getElementById('date-end').value;
    if (!startVal || !endVal) return;

    dateRange.start = new Date(startVal + 'T00:00:00').toISOString();
    dateRange.end = endOfDay(new Date(endVal)).toISOString();

    // Clear active preset
    activePreset = null;
    document.querySelectorAll('.date-presets button').forEach(btn => {
      btn.classList.remove('active');
    });

    loadAllData();
  }

  async function loadAllData() {
    if (isLoading) return;
    isLoading = true;
    refreshBtn.classList.add('spinning');
    hideError();

    const { start, end } = dateRange;

    try {
      // Fetch all data in parallel
      const [summary, usageTs, costTs, modelUsage] = await Promise.all([
        fetchSummary(start, end),
        fetchUsageTimeseries(start, end),
        fetchCostTimeseries(start, end),
        fetchUsageByModel(start, end),
      ]);

      // Update summary cards
      updateSummaryCards(summary);

      // Update charts
      updateUsageTimeseriesChart('chart-usage-timeseries', usageTs);
      updateCostTimeseriesChart('chart-cost-timeseries', costTs);
      updateModelUsageChart('chart-model-usage', modelUsage);
      updateTokenBreakdownChart('chart-token-breakdown', usageTs);
      updateCostBreakdownChart('chart-cost-breakdown', costTs);

      // Update last updated
      lastUpdatedEl.textContent = 'Last updated: ' + new Date().toLocaleTimeString();

      // Reset countdown
      resetCountdown();
    } catch (err) {
      console.error('Error loading data:', err);
      showError(err.message);
      showToast('Failed to load data: ' + err.message, 'error');
    } finally {
      isLoading = false;
      refreshBtn.classList.remove('spinning');
    }
  }

  function updateSummaryCards(summary) {
    const inputEl = document.getElementById('card-input-tokens');
    const outputEl = document.getElementById('card-output-tokens');
    const costEl = document.getElementById('card-total-cost');
    const cacheEl = document.getElementById('card-cache-rate');

    inputEl.textContent = formatTokenCount(
      summary.totalInputTokens + summary.totalCachedTokens + summary.totalCacheCreationTokens
    );
    outputEl.textContent = formatTokenCount(summary.totalOutputTokens);
    costEl.textContent = formatCurrency(summary.totalCost);
    cacheEl.textContent = formatPercent(summary.cacheHitRate);

    document.getElementById('card-input-sub').textContent =
      formatTokenCount(summary.totalCachedTokens) + ' cached';
    document.getElementById('card-output-sub').textContent =
      formatTokenCount(summary.totalCacheCreationTokens) + ' cache writes';
    document.getElementById('card-cost-sub').textContent =
      formatCurrency(summary.dailyAvgCost) + '/day avg';
    document.getElementById('card-cache-sub').textContent =
      formatTokenCount(summary.totalCachedTokens) + ' cache hits';
  }

  function showError(message) {
    errorText.textContent = message;
    errorBanner.classList.add('visible');
  }

  function hideError() {
    errorBanner.classList.remove('visible');
  }

  // Auto-refresh
  function startAutoRefresh() {
    if (autoRefreshInterval) clearInterval(autoRefreshInterval);
    if (!autoRefreshEnabled) return;

    countdownSeconds = refreshIntervalSeconds;
    updateCountdown();

    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
      countdownSeconds--;
      updateCountdown();
      if (countdownSeconds <= 0) {
        loadAllData();
      }
    }, 1000);
  }

  function resetCountdown() {
    countdownSeconds = refreshIntervalSeconds;
    updateCountdown();
  }

  function updateCountdown() {
    if (!autoRefreshEnabled) {
      countdownEl.textContent = '';
      return;
    }
    countdownEl.textContent = '(' + countdownSeconds + 's)';
  }

  function toggleAutoRefresh() {
    autoRefreshEnabled = !autoRefreshEnabled;
    autoRefreshToggle.classList.toggle('active', autoRefreshEnabled);

    if (autoRefreshEnabled) {
      startAutoRefresh();
    } else {
      if (countdownInterval) clearInterval(countdownInterval);
      countdownEl.textContent = '';
    }
  }

  // Toast notifications
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  }

  // Start the app
  init();
})();
