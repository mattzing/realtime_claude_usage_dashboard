import type {
  UsageBucket,
  CostBucket,
  TimeseriesResponse,
  SummaryResponse,
  ModelUsageResponse,
  CostBreakdownResponse,
} from '../types/anthropic.js';

const TOKEN_COLORS = {
  uncachedInput: '#6c63ff',
  cachedInput: '#00d4aa',
  cacheCreation: '#fbbf24',
  output: '#f472b6',
};

const COST_COLORS = {
  tokens: '#6c63ff',
  webSearch: '#00d4aa',
  codeExecution: '#fbbf24',
};

export function transformUsageTimeseries(buckets: UsageBucket[]): TimeseriesResponse {
  const labels = buckets.map(b => b.start_time);
  return {
    labels,
    datasets: [
      {
        label: 'Input Tokens',
        data: buckets.map(b => b.uncached_input_tokens),
        color: TOKEN_COLORS.uncachedInput,
      },
      {
        label: 'Cached Input',
        data: buckets.map(b => b.cached_input_tokens),
        color: TOKEN_COLORS.cachedInput,
      },
      {
        label: 'Cache Creation',
        data: buckets.map(b => b.cache_creation_input_tokens),
        color: TOKEN_COLORS.cacheCreation,
      },
      {
        label: 'Output Tokens',
        data: buckets.map(b => b.output_tokens),
        color: TOKEN_COLORS.output,
      },
    ],
  };
}

export function transformCostTimeseries(buckets: CostBucket[]): CostBreakdownResponse {
  return {
    labels: buckets.map(b => b.start_time),
    tokenCosts: buckets.map(b => centsToUsd(b.token_cost_cents)),
    webSearchCosts: buckets.map(b => centsToUsd(b.web_search_cost_cents)),
    codeExecutionCosts: buckets.map(b => centsToUsd(b.code_execution_cost_cents)),
  };
}

export function transformUsageByModel(buckets: UsageBucket[]): ModelUsageResponse {
  const modelMap = new Map<string, { input: number; output: number; cached: number; cacheCreation: number }>();

  for (const b of buckets) {
    const model = b.model || 'unknown';
    const existing = modelMap.get(model) || { input: 0, output: 0, cached: 0, cacheCreation: 0 };
    existing.input += b.uncached_input_tokens;
    existing.output += b.output_tokens;
    existing.cached += b.cached_input_tokens;
    existing.cacheCreation += b.cache_creation_input_tokens;
    modelMap.set(model, existing);
  }

  const models = Array.from(modelMap.entries()).map(([model, data]) => ({
    model,
    totalTokens: data.input + data.output + data.cached + data.cacheCreation,
    inputTokens: data.input + data.cached + data.cacheCreation,
    outputTokens: data.output,
  }));

  models.sort((a, b) => b.totalTokens - a.totalTokens);
  return { models };
}

export function transformSummary(
  usageBuckets: UsageBucket[],
  costBuckets: CostBucket[],
  start: string,
  end: string,
): SummaryResponse {
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalCachedTokens = 0;
  let totalCacheCreationTokens = 0;

  for (const b of usageBuckets) {
    totalInputTokens += b.uncached_input_tokens;
    totalOutputTokens += b.output_tokens;
    totalCachedTokens += b.cached_input_tokens;
    totalCacheCreationTokens += b.cache_creation_input_tokens;
  }

  let totalCost = 0;
  for (const b of costBuckets) {
    totalCost += centsToUsd(b.token_cost_cents);
    totalCost += centsToUsd(b.web_search_cost_cents);
    totalCost += centsToUsd(b.code_execution_cost_cents);
  }

  const totalAllInput = totalInputTokens + totalCachedTokens + totalCacheCreationTokens;
  const cacheHitRate = totalAllInput > 0 ? totalCachedTokens / totalAllInput : 0;

  const diffDays = Math.max(1, (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24));
  const dailyAvgCost = totalCost / diffDays;

  return {
    totalInputTokens,
    totalOutputTokens,
    totalCachedTokens,
    totalCacheCreationTokens,
    totalCost,
    cacheHitRate,
    dailyAvgCost,
    dateRange: { start, end },
  };
}

function centsToUsd(centsStr: string): number {
  if (!centsStr) return 0;
  return parseFloat(centsStr) / 100;
}
