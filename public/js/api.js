// API client for backend endpoints

async function apiFetch(endpoint, params = {}) {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null) qs.set(key, val);
  }
  const url = `/api/${endpoint}?${qs.toString()}`;
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `API error: ${res.status}`);
  }
  return res.json();
}

async function fetchUsageTimeseries(start, end) {
  return apiFetch('usage/timeseries', { start, end });
}

async function fetchUsageByModel(start, end) {
  return apiFetch('usage/by-model', { start, end });
}

async function fetchCostTimeseries(start, end) {
  return apiFetch('cost/timeseries', { start, end });
}

async function fetchSummary(start, end) {
  return apiFetch('summary', { start, end });
}

async function fetchHealth() {
  return apiFetch('health');
}

async function fetchConfig() {
  return apiFetch('config');
}
