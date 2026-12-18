import { ExternalLink, ImageOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  isGooglePhotosShareUrl,
  resolveGooglePhotosImageUrl,
} from '../utils/googlePhotosResolver';

interface ResolvedImageProps {
  src?: string;
  alt?: string;
  className?: string;
  fallbackClassName?: string;
  loading?: 'lazy' | 'eager';
  onError?: () => void;
  fallbackLabel?: string;
  showExternalLinkOnError?: boolean;
}

export function ResolvedImage({
  src,
  alt = '',
  className = '',
  fallbackClassName = '',
  loading = 'lazy',
  onError,
  fallbackLabel = 'Không thể tải hình ảnh',
  showExternalLinkOnError = true,
}: ResolvedImageProps) {
  const trimmedSrc = src?.trim() || '';
  const isShareLink = isGooglePhotosShareUrl(trimmedSrc);

  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    isShareLink ? '' : resolveAssetUrl(trimmedSrc),
  );
  const [resolving, setResolving] = useState<boolean>(isShareLink);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    setFailed(false);
    if (!trimmedSrc) {
      setResolvedSrc('');
      setResolving(false);
      return;
    }

    if (!isGooglePhotosShareUrl(trimmedSrc)) {
      setResolvedSrc(resolveAssetUrl(trimmedSrc));
      setResolving(false);
      return;
    }

    let cancelled = false;
    setResolving(true);
    setResolvedSrc('');

    resolveGooglePhotosImageUrl(trimmedSrc)
      .then((result) => {
        if (cancelled) return;
        if (result.resolved && result.imageUrl) {
          setResolvedSrc(result.imageUrl);
          setFailed(false);
        } else {
          setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setResolving(false);
      });

    return () => {
      cancelled = true;
    };
  }, [trimmedSrc]);

  if (!trimmedSrc) return null;

  if (resolving) {
    return (
      <div
        className={`flex min-h-[140px] w-full items-center justify-center rounded-xl bg-zinc-200/80 text-xs text-zinc-500 animate-pulse dark:bg-zinc-800 dark:text-zinc-400 ${fallbackClassName}`.trim()}
        aria-busy="true"
      >
        Đang tải ảnh từ Google Photos...
      </div>
    );
  }

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`flex min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-100 p-5 text-center text-zinc-600 dark:border-zinc-800 dark:bg-[#1B1F24] dark:text-zinc-400 ${fallbackClassName}`.trim()}
      >
        <ImageOff className="h-6 w-6 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
        <p className="text-xs font-medium">{fallbackLabel}</p>
        {showExternalLinkOnError && /^https?:\/\//i.test(trimmedSrc) && (
          <a
            href={trimmedSrc}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-zinc-50 dark:border-zinc-700 dark:bg-[#14171B] dark:text-[#60A5FA] dark:hover:bg-zinc-800"
          >
            <span>Mở ảnh gốc</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => {
        setFailed(true);
        onError?.();
      }}
      className={className}
    />
  );
}
