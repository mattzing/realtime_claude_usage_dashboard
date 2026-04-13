import { config } from '../config.js';
import type {
  UsageReportParams,
  UsageReportResponse,
  UsageBucket,
  CostReportParams,
  CostReportResponse,
  CostBucket,
} from '../types/anthropic.js';

const headers = () => ({
  'x-api-key': config.apiKey,
  'anthropic-version': config.anthropicVersion,
  'Content-Type': 'application/json',
});

async function fetchWithRetry(url: string, maxRetries = 3): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetch(url, { headers: headers() });
    if (res.status === 429) {
      const retryAfter = parseInt(res.headers.get('retry-after') || '2', 10);
      const delay = Math.min(retryAfter * 1000, 16000) * Math.pow(2, attempt);
      await new Promise(r => setTimeout(r, delay));
      continue;
    }
    if (res.status >= 500 && attempt < maxRetries) {
      await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt)));
      continue;
    }
    return res;
  }
  throw new Error('Max retries exceeded');
}

function buildQueryString(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined) qs.set(key, String(val));
  }
  return qs.toString();
}

export async function getUsageReport(params: UsageReportParams): Promise<UsageBucket[]> {
  const allData: UsageBucket[] = [];
  let page: string | undefined = params.page;

  do {
    const qs = buildQueryString({
      starting_at: params.starting_at,
      ending_at: params.ending_at,
      bucket_width: params.bucket_width,
      group_by: params.group_by,
      limit: params.limit,
      page,
    });

    const url = `${config.anthropicBaseUrl}/v1/organizations/usage_report/messages?${qs}`;
    const res = await fetchWithRetry(url);

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Usage API error ${res.status}: ${body}`);
    }

    const json: UsageReportResponse = await res.json() as UsageReportResponse;
    allData.push(...json.data);

    if (json.has_more && json.next_page) {
      page = json.next_page;
    } else {
      break;
    }
  } while (true);

  return allData;
}

export async function getCostReport(params: CostReportParams): Promise<CostBucket[]> {
  const allData: CostBucket[] = [];
  let page: string | undefined = params.page;

  do {
    const qs = buildQueryString({
      starting_at: params.starting_at,
      ending_at: params.ending_at,
      bucket_width: params.bucket_width || '1d',
      group_by: params.group_by,
      limit: params.limit,
      page,
    });

    const url = `${config.anthropicBaseUrl}/v1/organizations/cost_report?${qs}`;
    const res = await fetchWithRetry(url);

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Cost API error ${res.status}: ${body}`);
    }

    const json: CostReportResponse = await res.json() as CostReportResponse;
    allData.push(...json.data);

    if (json.has_more && json.next_page) {
      page = json.next_page;
    } else {
      break;
    }
  } while (true);

  return allData;
}

export async function healthCheck(): Promise<{ ok: boolean; error?: string }> {
  try {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86400000);
    const qs = buildQueryString({
      starting_at: yesterday.toISOString(),
      ending_at: now.toISOString(),
      bucket_width: '1d',
      limit: 1,
    });
    const url = `${config.anthropicBaseUrl}/v1/organizations/usage_report/messages?${qs}`;
    const res = await fetchWithRetry(url, 1);
    if (!res.ok) {
      const body = await res.text();
      return { ok: false, error: `API returned ${res.status}: ${body}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}
