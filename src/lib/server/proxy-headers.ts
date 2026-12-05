/**
 * 代理接口共享工具函数
 * 用于构建标准化的 CORS 响应头，避免各代理路由中的重复代码。
 */

/**
 * 构建标准的代理流式响应头 (用于 ts 分片、密钥、二进制流等)
 * 包含 CORS、Accept-Ranges 和 Content-Length 等标准头。
 */
export function buildProxyStreamHeaders(
  contentType: string,
  contentLength?: string | null
): Headers {
  const headers = new Headers();
  headers.set('Content-Type', contentType);
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Range, Origin, Accept');
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range');
  if (contentLength) {
    headers.set('Content-Length', contentLength);
  }
  return headers;
}

/**
 * 上游 Referer：默认用被代理 URL 自身（原有行为，大部分源不校验）。
 * 按源 key 覆盖。不确定的新源先用 curl 测三组
 * （自身/空/上游站）再决定加不加。
 */
const UPSTREAM_REFERER_OVERRIDE: Record<string, string> = {
  // missav 的播放列表/分片只认站内 Referer；页面本身另有 CF
  missav: 'https://missav.ai/',
};

// host 级覆盖：播放器自建源统一用 source=directplay，拿不到原始 source key，
// 但 surrit 的 CDN 只认 missav 站 Referer（无 Referer 会被 CF 403）。
const UPSTREAM_REFERER_HOST_OVERRIDE: Array<[string, string]> = [
  ['surrit.com', 'https://missav.ai/'],
  // phncdn 的 HLS 对 Referer 校验严格：缺省 origin 或空 Referer 都 412，
  // 必须带 Pornhub 站内页（cn/www 均可）；源 key 在播放时通常是 directplay，只能按 host 覆盖。
  ['phncdn.com', 'https://cn.pornhub.com/'],
];

export function getUpstreamRefererOverride(
  source: string | null,
  url: string
): string | null {
  try {
    const host = new URL(url).hostname.toLowerCase();
    for (const [suffix, referer] of UPSTREAM_REFERER_HOST_OVERRIDE) {
      if (host === suffix || host.endsWith('.' + suffix)) return referer;
    }
  } catch {
    /* ignore */
  }
  if (source && UPSTREAM_REFERER_OVERRIDE[source]) {
    return UPSTREAM_REFERER_OVERRIDE[source];
  }
  return null;
}

export function buildUpstreamReferer(
  source: string | null,
  decodedUrl: string
): string {
  return getUpstreamRefererOverride(source, decodedUrl) || decodedUrl;
}

/** /api/proxy-m3u8 的 Referer：默认用被代理 URL 的 origin，源/host 覆盖优先 */
export function buildProxyM3u8Referer(
  source: string | null,
  url: string
): string {
  const override = getUpstreamRefererOverride(source, url);
  if (override) return override;
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.host}/`;
  } catch {
    return url;
  }
}

/**
 * 构建标准的代理 M3U8 播放列表响应头
 */
export function buildProxyM3u8Headers(contentType?: string): Headers {
  const headers = new Headers();
  headers.set('Content-Type', contentType || 'application/vnd.apple.mpegurl');
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Range, Origin, Accept');
  headers.set('Cache-Control', 'no-cache');
  headers.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range');
  return headers;
}
