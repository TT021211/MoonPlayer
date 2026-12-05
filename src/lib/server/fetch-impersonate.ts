import { fetch as wreqFetch } from 'wreq-js';

import { fetchUpstreamRetry } from './fetch-retry';

/**
 * 少数流媒体 CDN 只认浏览器 TLS 指纹 + 站内 Referer（missav 的 c.surrit.com）。
 * Node fetch 即使带 Referer 也会被 Cloudflare 403；这里对指定 host 改用
 * wreq-js（Chrome TLS/JA4 + HTTP2），其余源仍走原来的 fetchUpstreamRetry。
 */
const IMPERSONATE_HOSTS = ['surrit.com', 'phncdn.com'];

export function needsTlsImpersonation(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return IMPERSONATE_HOSTS.some((h) => host === h || host.endsWith('.' + h));
  } catch {
    return false;
  }
}

async function toStandardResponse(
  res: Awaited<ReturnType<typeof wreqFetch>>
): Promise<Response> {
  const body = await res.arrayBuffer();
  const headers = new Headers();
  res.headers.forEach((value, key) => {
    if (key === 'content-encoding' || key === 'content-length' || key === 'transfer-encoding') {
      return;
    }
    headers.set(key, value);
  });
  headers.set('x-tls-impersonated', '1');
  return new Response(body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

export async function fetchUpstreamSmart(
  url: string,
  headers: Record<string, string>,
  tries = 3,
  timeoutMs = 15000
): Promise<Response> {
  if (!needsTlsImpersonation(url)) {
    return fetchUpstreamRetry(url, headers, tries, timeoutMs);
  }

  let lastErr: unknown = null;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await wreqFetch(url, {
        browser: 'chrome_149',
        os: 'windows',
        timeout: timeoutMs,
        headers,
      });
      if (
        res.ok ||
        (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429)
      ) {
        return await toStandardResponse(res);
      }
      lastErr = new Error(`upstream http ${res.status} for ${url.slice(0, 120)}`);
    } catch (e) {
      lastErr = e;
    }
    if (i < tries - 1) {
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('fetch failed');
}
