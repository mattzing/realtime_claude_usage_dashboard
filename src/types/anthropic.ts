export interface UsageBucket {
  start_time: string;
  end_time: string;
  uncached_input_tokens: number;
  cached_input_tokens: number;
  cache_creation_input_tokens: number;
  output_tokens: number;
  model?: string;
  api_key?: string;
  workspace?: string;
  web_search_count?: number;
  code_execution_count?: number;
}

export interface UsageReportResponse {
  data: UsageBucket[];
  has_more: boolean;
  next_page?: string;
}

export interface CostBucket {
  start_time: string;
  end_time: string;
  token_cost_cents: string;
  web_search_cost_cents: string;
  code_execution_cost_cents: string;
  workspace?: string;
  invoice_description?: string;
}

export interface CostReportResponse {
  data: CostBucket[];
  has_more: boolean;
  next_page?: string;
}

export type BucketWidth = '1m' | '1h' | '1d';
export type UsageGroupBy = 'model' | 'api_key' | 'workspace' | 'context_window';
export type CostGroupBy = 'workspace' | 'invoice_description';

export interface UsageReportParams {
  starting_at: string;
  ending_at: string;
  bucket_width: BucketWidth;
  group_by?: UsageGroupBy;
  limit?: number;
  page?: string;
}

export interface CostReportParams {
  starting_at: string;
  ending_at: string;
  bucket_width?: '1d';
  group_by?: CostGroupBy;
  limit?: number;
  page?: string;
}

// Dashboard-facing response types
export interface TimeseriesDataset {
  label: string;
  data: number[];
  color: string;
}

export interface TimeseriesResponse {
  labels: string[];
  datasets: TimeseriesDataset[];
}

export interface SummaryResponse {
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCachedTokens: number;
  totalCacheCreationTokens: number;
  totalCost: number;
  cacheHitRate: number;
  dailyAvgCost: number;
  dateRange: { start: string; end: string };
}

export interface ModelUsageEntry {
  model: string;
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
}

export interface ModelUsageResponse {
  models: ModelUsageEntry[];
}

export interface CostBreakdownResponse {
  labels: string[];
  tokenCosts: number[];
  webSearchCosts: number[];
  codeExecutionCosts: number[];
}
