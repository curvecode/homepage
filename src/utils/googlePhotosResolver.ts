export function isGooglePhotosShareUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.hostname === 'photos.app.goo.gl' ||
      parsed.hostname === 'photos.google.com' ||
      parsed.hostname.endsWith('.photos.google.com')
    );
  } catch {
    return false;
  }
}

export function upgradeGooglePhotoResolution(imageUrl: string): string {
  if (!imageUrl.includes('googleusercontent.com')) return imageUrl;
  // Replace trailing Google Photos crop/thumbnail directive like =w600-h315-p-k-no with crisp uncropped =w1600-no
  return imageUrl.replace(/=[ws]\d+[^/?#]*$/i, '=w1600-no');
}

export interface ResolvedGooglePhotoResult {
  imageUrl: string | null;
  title?: string;
  resolved: boolean;
}

const CACHE_STORAGE_KEY = 'curvecode_gphoto_cache_v1';
const memoryCache = new Map<string, ResolvedGooglePhotoResult>();
const inflightRequests = new Map<string, Promise<ResolvedGooglePhotoResult>>();

function readStoredCache(): Record<string, ResolvedGooglePhotoResult> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ResolvedGooglePhotoResult>;
  } catch {
    return {};
  }
}

function writeStoredCache(
  key: string,
  value: ResolvedGooglePhotoResult,
): void {
  if (typeof window === 'undefined' || !value.resolved || !value.imageUrl) {
    return;
  }
  try {
    const current = readStoredCache();
    const entries = Object.entries(current);
    const trimmed =
      entries.length > 60 ? Object.fromEntries(entries.slice(-40)) : current;
    trimmed[key] = value;
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

function isUsableGooglePhotoAsset(url: string | null | undefined): url is string {
  if (!url || typeof url !== 'string') return false;
  // Reject generic Google Photos branding icon returned when share link fails/expires
  if (url.includes('gstatic.com/social/photosui/images/logo')) return false;
  return /^https?:\/\//i.test(url);
}

export async function resolveGooglePhotosImageUrl(
  shareUrl: string,
): Promise<ResolvedGooglePhotoResult> {
  const trimmed = shareUrl.trim();
  if (!isGooglePhotosShareUrl(trimmed)) {
    return { imageUrl: trimmed, resolved: false };
  }

  const fromMemory = memoryCache.get(trimmed);
  if (fromMemory) return fromMemory;

  const stored = readStoredCache()[trimmed];
  if (stored?.resolved && isUsableGooglePhotoAsset(stored.imageUrl)) {
    memoryCache.set(trimmed, stored);
    return stored;
  }

  const existingPromise = inflightRequests.get(trimmed);
  if (existingPromise) return existingPromise;

  const promise = (async (): Promise<ResolvedGooglePhotoResult> => {
    try {
      const endpoint = `https://api.microlink.io/?url=${encodeURIComponent(trimmed)}`;
      const response = await fetch(endpoint, {
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) {
        return { imageUrl: null, resolved: false };
      }
      const payload = (await response.json()) as {
        status?: string;
        data?: {
          title?: string;
          image?: { url?: string | null };
        };
      };

      const rawImage = payload?.data?.image?.url;
      if (!isUsableGooglePhotoAsset(rawImage)) {
        return { imageUrl: null, resolved: false };
      }

      const result: ResolvedGooglePhotoResult = {
        imageUrl: upgradeGooglePhotoResolution(rawImage),
        title: payload?.data?.title,
        resolved: true,
      };
      memoryCache.set(trimmed, result);
      writeStoredCache(trimmed, result);
      return result;
    } catch {
      return { imageUrl: null, resolved: false };
    } finally {
      inflightRequests.delete(trimmed);
    }
  })();

  inflightRequests.set(trimmed, promise);
  return promise;
}

const MARKDOWN_IMAGE_URL_RE = /!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g;
const STANDALONE_GPHOTO_LINE_RE =
  /^[ \t]*(https:\/\/(?:photos\.app\.goo\.gl|photos\.google\.com|[^/\s]+\.photos\.google\.com)\/[^\s<>()]+)[ \t]*$/gm;

export async function resolveGooglePhotosLinksInMarkdown(
  markdown: string,
): Promise<{
  content: string;
  resolvedCount: number;
  unresolvedUrls: string[];
}> {
  if (!markdown) {
    return { content: '', resolvedCount: 0, unresolvedUrls: [] };
  }

  const candidateUrls = new Set<string>();

  for (const match of markdown.matchAll(MARKDOWN_IMAGE_URL_RE)) {
    const url = match[2];
    if (isGooglePhotosShareUrl(url)) {
      candidateUrls.add(url);
    }
  }

  for (const match of markdown.matchAll(STANDALONE_GPHOTO_LINE_RE)) {
    const url = match[1];
    if (isGooglePhotosShareUrl(url)) {
      candidateUrls.add(url);
    }
  }

  if (candidateUrls.size === 0) {
    return { content: markdown, resolvedCount: 0, unresolvedUrls: [] };
  }

  const resolvedMap = new Map<string, ResolvedGooglePhotoResult>();
  await Promise.all(
    Array.from(candidateUrls).map(async (url) => {
      const res = await resolveGooglePhotosImageUrl(url);
      resolvedMap.set(url, res);
    }),
  );

  let resolvedCount = 0;
  const unresolvedUrls: string[] = [];

  for (const [url, res] of resolvedMap.entries()) {
    if (res.resolved && res.imageUrl) {
      resolvedCount += 1;
    } else {
      unresolvedUrls.push(url);
    }
  }

  let updated = markdown.replace(
    MARKDOWN_IMAGE_URL_RE,
    (full, alt: string, url: string) => {
      const res = resolvedMap.get(url);
      if (res?.resolved && res.imageUrl) {
        return `![${alt}](${res.imageUrl})`;
      }
      return full;
    },
  );

  updated = updated.replace(
    STANDALONE_GPHOTO_LINE_RE,
    (full, url: string) => {
      const res = resolvedMap.get(url);
      if (res?.resolved && res.imageUrl) {
        return `![Ảnh từ Google Photos](${res.imageUrl})`;
      }
      return full;
    },
  );

  return { content: updated, resolvedCount, unresolvedUrls };
}
