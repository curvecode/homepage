import { NavSection } from '../types';

export interface DeepLinkTarget {
  type: 'post' | 'product';
  value: string;
}

export function getBasePath(): string {
  const raw = import.meta.env.BASE_URL || '/';
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function buildSectionPath(
  section: NavSection,
  options?: { postSlug?: string; productId?: string },
): string {
  const base = getBasePath();
  if (section === 'blog') {
    return options?.postSlug
      ? `${base}blog/${encodeURIComponent(options.postSlug)}`
      : `${base}blog`;
  }
  if (section === 'products') {
    return options?.productId
      ? `${base}san-pham/${encodeURIComponent(options.productId)}`
      : `${base}san-pham`;
  }
  if (section === 'media') {
    return `${base}anh-video`;
  }
  if (section === 'admin') {
    return `${base}admin`;
  }
  return base;
}

export function buildShareUrl(params: { post?: string; product?: string }): string {
  const path = params.post
    ? buildSectionPath('blog', { postSlug: params.post })
    : params.product
      ? buildSectionPath('products', { productId: params.product })
      : getBasePath();

  if (typeof window === 'undefined') {
    return path;
  }

  return `${window.location.origin}${path}`;
}

export function parseDeepLinkFromLocation(): {
  section: NavSection;
  target: DeepLinkTarget | null;
} {
  if (typeof window === 'undefined') {
    return { section: 'overview', target: null };
  }

  const base = getBasePath();
  const pathname = window.location.pathname;
  const relative = pathname.startsWith(base)
    ? pathname.slice(base.length)
    : pathname.replace(/^\/+/, '');
  const segments = relative
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean);

  if (segments[0] === 'blog') {
    if (segments[1]) {
      return {
        section: 'blog',
        target: { type: 'post', value: decodeURIComponent(segments[1]) },
      };
    }
    return { section: 'blog', target: null };
  }

  if (segments[0] === 'san-pham' || segments[0] === 'products') {
    if (segments[1]) {
      return {
        section: 'products',
        target: { type: 'product', value: decodeURIComponent(segments[1]) },
      };
    }
    return { section: 'products', target: null };
  }

  if (segments[0] === 'anh-video' || segments[0] === 'media') {
    return { section: 'media', target: null };
  }

  if (segments[0] === 'admin') {
    return { section: 'admin', target: null };
  }

  // Legacy query-param fallback (?post=... & ?product=...)
  const params = new URLSearchParams(window.location.search);
  const postParam = params.get('post')?.trim();
  if (postParam) {
    return { section: 'blog', target: { type: 'post', value: postParam } };
  }
  const productParam = params.get('product')?.trim();
  if (productParam) {
    return {
      section: 'products',
      target: { type: 'product', value: productParam },
    };
  }

  return { section: 'overview', target: null };
}

export function buildFacebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function buildXShareUrl(url: string, text: string): string {
  const params = new URLSearchParams({
    url,
    text,
  });
  return `https://twitter.com/intent/tweet?${params.toString()}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below when Clipboard API is blocked
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
