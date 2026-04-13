// Chart.js configuration and management

// Global Chart.js defaults for dark theme
Chart.defaults.color = '#9ca3af';
Chart.defaults.borderColor = 'rgba(42, 45, 55, 0.6)';
Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
Chart.defaults.font.size = 11;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.pointStyleWidth = 8;
Chart.defaults.plugins.legend.labels.padding = 16;
Chart.defaults.animation = { duration: 400, easing: 'easeOutQuart' };

const MODEL_COLORS = [
  '#6c63ff', '#00d4aa', '#f472b6', '#fbbf24', '#60a5fa',
  '#a78bfa', '#34d399', '#fb923c', '#e879f9', '#38bdf8',
];

// Store chart instances
const charts = {};

function getOrCreateChart(canvasId, config) {
  if (charts[canvasId]) {
    return charts[canvasId];
  }
  const ctx = document.getElementById(canvasId).getContext('2d');
  charts[canvasId] = new Chart(ctx, config);
  return charts[canvasId];
}

function createUsageTimeseriesChart(canvasId) {
  return getOrCreateChart(canvasId, {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        tooltip: {
          backgroundColor: '#1a1d27',
          borderColor: '#2a2d37',
          borderWidth: 1,
          titleColor: '#e4e4e7',
          bodyColor: '#9ca3af',
          callbacks: {
            label: function(ctx) {
              return ctx.dataset.label + ': ' + formatTokenCount(ctx.raw);
            }
          }
        },
      },
      scales: {
        x: {
          type: 'time',
          grid: { display: false },
          ticks: { maxTicksLimit: 12 },
        },
        y: {
          grid: { color: 'rgba(42, 45, 55, 0.4)' },
          ticks: {
            callback: function(v) { return formatTokenCount(v); }
          },
        },
      },
    },
  });
}

function updateUsageTimeseriesChart(canvasId, data) {
  const chart = charts[canvasId];
  if (!chart) return;

  chart.data.labels = data.labels.map(l => new Date(l));
  chart.data.datasets = data.datasets.map(ds => ({
    label: ds.label,
    data: ds.data,
    borderColor: ds.color,
    backgroundColor: ds.color + '20',
    borderWidth: 2,
    pointRadius: 0,
    pointHoverRadius: 4,
    fill: false,
    tension: 0.3,
  }));
  chart.update('none');
}

function createCostTimeseriesChart(canvasId) {
  return getOrCreateChart(canvasId, {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        tooltip: {
          backgroundColor: '#1a1d27',
          borderColor: '#2a2d37',
          borderWidth: 1,
          titleColor: '#e4e4e7',
          bodyColor: '#9ca3af',
          callbacks: {
            label: function(ctx) {
              return ctx.dataset.label + ': ' + formatCurrency(ctx.raw);
            }
          }
        },
      },
      scales: {
        x: {
          type: 'time',
          stacked: true,
          grid: { display: false },
          ticks: { maxTicksLimit: 10 },
          time: { unit: 'day' },
        },
        y: {
          stacked: true,
          grid: { color: 'rgba(42, 45, 55, 0.4)' },
          ticks: {
            callback: function(v) { return formatCurrency(v); }
          },
        },
      },
    },
  });
}

function updateCostTimeseriesChart(canvasId, data) {
  const chart = charts[canvasId];
  if (!chart) return;

  chart.data.labels = data.labels.map(l => new Date(l));
  chart.data.datasets = [
    {
      label: 'Token Cost',
      data: data.tokenCosts,
      backgroundColor: '#6c63ff',
      borderRadius: 4,
    },
    {
      label: 'Web Search',
      data: data.webSearchCosts,
      backgroundColor: '#00d4aa',
      borderRadius: 4,
    },
    {
      label: 'Code Execution',
      data: data.codeExecutionCosts,
      backgroundColor: '#fbbf24',
      borderRadius: 4,
    },
  ];
  chart.update('none');
}

function createModelUsageChart(canvasId) {
  return getOrCreateChart(canvasId, {
    type: 'doughnut',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { padding: 12 },
        },
        tooltip: {
          backgroundColor: '#1a1d27',
          borderColor: '#2a2d37',
          borderWidth: 1,
          titleColor: '#e4e4e7',
          bodyColor: '#9ca3af',
          callbacks: {
            label: function(ctx) {
              return ctx.label + ': ' + formatTokenCount(ctx.raw);
            }
          }
        },
      },
      cutout: '60%',
    },
  });
}

function updateModelUsageChart(canvasId, data) {
  const chart = charts[canvasId];
  if (!chart) return;

  chart.data.labels = data.models.map(m => shortenModelName(m.model));
  chart.data.datasets = [{
    data: data.models.map(m => m.totalTokens),
    backgroundColor: data.models.map((_, i) => MODEL_COLORS[i % MODEL_COLORS.length]),
    borderWidth: 0,
  }];
  chart.update('none');
}

function createTokenBreakdownChart(canvasId) {
  return getOrCreateChart(canvasId, {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        tooltip: {
          backgroundColor: '#1a1d27',
          borderColor: '#2a2d37',
          borderWidth: 1,
          titleColor: '#e4e4e7',
          bodyColor: '#9ca3af',
          callbacks: {
            label: function(ctx) {
              return ctx.dataset.label + ': ' + formatTokenCount(ctx.raw);
            }
          }
        },
      },
      scales: {
        x: {
          type: 'time',
          stacked: true,
          grid: { display: false },
          ticks: { maxTicksLimit: 10 },
        },
        y: {
          stacked: true,
          grid: { color: 'rgba(42, 45, 55, 0.4)' },
          ticks: {
            callback: function(v) { return formatTokenCount(v); }
          },
        },
      },
    },
  });
}

function updateTokenBreakdownChart(canvasId, data) {
  const chart = charts[canvasId];
  if (!chart) return;

  chart.data.labels = data.labels.map(l => new Date(l));
  chart.data.datasets = data.datasets.map(ds => ({
    label: ds.label,
    data: ds.data,
    borderColor: ds.color,
    backgroundColor: ds.color + '40',
    borderWidth: 1.5,
    pointRadius: 0,
    fill: true,
    tension: 0.3,
  }));
  chart.update('none');
}

function createCostBreakdownChart(canvasId) {
  return getOrCreateChart(canvasId, {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1a1d27',
          borderColor: '#2a2d37',
          borderWidth: 1,
          titleColor: '#e4e4e7',
          bodyColor: '#9ca3af',
          callbacks: {
            label: function(ctx) {
              return formatCurrency(ctx.raw);
            }
          }
        },
      },
      scales: {
        x: {
          grid: { color: 'rgba(42, 45, 55, 0.4)' },
          ticks: {
            callback: function(v) { return formatCurrency(v); }
          },
        },
        y: {
          grid: { display: false },
        },
      },
    },
  });
}

function updateCostBreakdownChart(canvasId, costData) {
  const chart = charts[canvasId];
  if (!chart) return;

  // Aggregate total costs by category
  const totalTokenCost = costData.tokenCosts.reduce((a, b) => a + b, 0);
  const totalWebSearch = costData.webSearchCosts.reduce((a, b) => a + b, 0);
  const totalCodeExec = costData.codeExecutionCosts.reduce((a, b) => a + b, 0);

  chart.data.labels = ['Token Usage', 'Web Search', 'Code Execution'];
  chart.data.datasets = [{
    data: [totalTokenCost, totalWebSearch, totalCodeExec],
    backgroundColor: ['#6c63ff', '#00d4aa', '#fbbf24'],
    borderRadius: 6,
    barThickness: 28,
  }];
  chart.update('none');
}
