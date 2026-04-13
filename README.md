# Claude Usage Dashboard

A real-time web dashboard for visualizing your Claude API usage and costs.

## Features

- **Token usage tracking** — input, output, cached, and cache creation tokens over time
- **Cost monitoring** — daily cost breakdown by category (tokens, web search, code execution)
- **Model breakdown** — see which Claude models you're using most
- **Cache analytics** — monitor your prompt caching hit rate
- **Auto-refresh** — data updates automatically every 60 seconds
- **Date range selection** — presets (today, 7d, 30d) or custom date range
- **Dark theme** — easy on the eyes

## Prerequisites

- **Node.js 18+** (Node 22 recommended)
- **Anthropic Admin API key** — requires an organization account with admin role. Get one from the [Anthropic Console](https://console.anthropic.com/) under Settings > Admin Keys.

## Quick Start

1. **Clone and install:**
   ```bash
   git clone <repo-url>
   cd realtime_claude_usage_dashboard
   npm install
   ```

2. **Configure:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and add your Admin API key:
   ```
   ANTHROPIC_ADMIN_API_KEY=sk-ant-admin-...
   ```

3. **Run:**
   ```bash
   npm start
   ```
   Open http://localhost:3456 in your browser.

4. **Development mode** (auto-restart on changes):
   ```bash
   npm run dev
   ```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `ANTHROPIC_ADMIN_API_KEY` | (required) | Your Anthropic Admin API key |
| `PORT` | `3456` | Port to run the dashboard on |
| `REFRESH_INTERVAL_SECONDS` | `60` | Auto-refresh interval in seconds |

## Architecture

```
src/
├── server.ts           # Express entry point
├── config.ts           # Environment configuration
├── routes/api.ts       # API route handlers
├── services/
│   ├── anthropic.ts    # Anthropic API client
│   └── cache.ts        # In-memory TTL cache
├── types/anthropic.ts  # TypeScript types
└── utils/
    ├── dates.ts        # Date range helpers
    └── transform.ts    # Data transformation
public/
├── index.html          # Single-page dashboard
├── css/styles.css      # Dark theme styles
└── js/
    ├── app.js          # Main app logic
    ├── charts.js       # Chart.js management
    ├── api.js          # Backend API client
    └── utils.js        # Formatting helpers
```

The backend proxies all requests to the Anthropic Admin API, keeping your API key server-side. Data is transformed into chart-friendly formats and cached (60s for current-day data, 1hr for historical data).
