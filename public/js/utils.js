// Formatting utilities

function formatTokenCount(n) {
  if (n === undefined || n === null) return '0';
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + 'B';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toLocaleString();
}

function formatCurrency(dollars) {
  if (dollars === undefined || dollars === null) return '$0.00';
  if (dollars >= 1000) return '$' + (dollars / 1000).toFixed(1) + 'K';
  return '$' + dollars.toFixed(2);
}

function formatPercent(ratio) {
  if (ratio === undefined || ratio === null) return '0%';
  return (ratio * 100).toFixed(1) + '%';
}

function formatDate(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

function toISODate(date) {
  return date.toISOString().split('T')[0];
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

// Shorten model names for display
function shortenModelName(name) {
  if (!name) return 'unknown';
  // e.g. "claude-sonnet-4-20250514" -> "Sonnet 4"
  const match = name.match(/claude-(\w+)-(\d[\d.]*)/);
  if (match) {
    const variant = match[1].charAt(0).toUpperCase() + match[1].slice(1);
    return variant + ' ' + match[2];
  }
  return name;
}
