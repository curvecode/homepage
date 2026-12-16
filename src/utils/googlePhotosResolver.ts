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

export async function resolveGooglePhotosImageUrl(
  shareUrl: string,
): Promise<ResolvedGooglePhotoResult> {
  const trimmed = shareUrl.trim();
  if (!isGooglePhotosShareUrl(trimmed)) {
    return { imageUrl: trimmed, resolved: false };
  }

  try {
    const endpoint = `https://api.microlink.io/?url=${encodeURIComponent(trimmed)}`;
    const response = await fetch(endpoint, {
      signal: AbortSignal.timeout(8000),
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
    if (!rawImage || typeof rawImage !== 'string') {
      return { imageUrl: null, resolved: false };
    }

    return {
      imageUrl: upgradeGooglePhotoResolution(rawImage),
      title: payload?.data?.title,
      resolved: true,
    };
  } catch {
    return { imageUrl: null, resolved: false };
  }
}
