import {
  Check,
  ExternalLink,
  Facebook,
  Instagram,
  Link2,
  Share2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  buildFacebookShareUrl,
  buildXShareUrl,
  copyTextToClipboard,
} from '../utils/shareUrl';

interface ShareBarProps {
  url: string;
  title: string;
  summary?: string;
  label?: string;
}

function XBrandIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-3.5 w-3.5 fill-current"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function ShareBar({
  url,
  title,
  summary,
  label = 'Chia sẻ nội dung này',
}: ShareBarProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedInstagram, setCopiedInstagram] = useState(false);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!copiedLink) return;
    const timer = window.setTimeout(() => setCopiedLink(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copiedLink]);

  useEffect(() => {
    if (!copiedInstagram) return;
    const timer = window.setTimeout(() => setCopiedInstagram(false), 4500);
    return () => window.clearTimeout(timer);
  }, [copiedInstagram]);

  const tweetText = summary ? `${title} — ${summary}` : title;
  const facebookHref = buildFacebookShareUrl(url);
  const xHref = buildXShareUrl(url, tweetText);

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedLink(true);
      setCopiedInstagram(false);
    }
  };

  const handleInstagramShare = async () => {
    const caption = [title, summary, url].filter(Boolean).join('\n\n');
    const ok = await copyTextToClipboard(caption);
    if (ok) {
      setCopiedInstagram(true);
      setCopiedLink(false);
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title,
        text: summary || title,
        url,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <section
      aria-label={label}
      className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#14171B]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h3 className="text-sm font-semibold text-[#111315] dark:text-zinc-100">{label}</h3>
          <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400" title={url}>
            {url}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={facebookHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chia sẻ lên Facebook"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 transition-colors hover:border-[#1877F2] hover:text-[#1877F2] dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
          >
            <Facebook className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Facebook</span>
          </a>

          <a
            href={xHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chia sẻ lên X"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 transition-colors hover:border-[#111315] hover:text-[#111315] dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-200 dark:hover:border-zinc-400 dark:hover:text-white"
          >
            <XBrandIcon />
            <span>X</span>
          </a>

          <button
            type="button"
            onClick={handleInstagramShare}
            aria-label="Sao chép nội dung để chia sẻ lên Instagram"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[#E1306C] hover:text-[#E1306C] dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-200 dark:hover:border-[#F472B6] dark:hover:text-[#F472B6]"
          >
            {copiedInstagram ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#E1306C] dark:text-[#F472B6]" aria-hidden="true" />
                <span className="text-[#E1306C] dark:text-[#F472B6]">Đã chép cho Instagram</span>
              </>
            ) : (
              <>
                <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Instagram</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            aria-label="Sao chép đường link"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[#2563EB] hover:text-[#2563EB] dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                <span className="text-[#2563EB] dark:text-[#60A5FA]">Đã sao chép link</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sao chép link</span>
              </>
            )}
          </button>

          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              aria-label="Mở hộp thoại chia sẻ của thiết bị"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-zinc-400 hover:text-[#111315] dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:text-white"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Khác</span>
            </button>
          )}
        </div>
      </div>

      {copiedInstagram && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 pt-3 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          <span>
            Instagram web không hỗ trợ chia sẻ link trực tiếp — tiêu đề, mô tả và đường dẫn đã được chép sẵn vào bộ nhớ tạm.
          </span>
          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#E1306C] whitespace-nowrap hover:underline dark:text-[#F472B6]"
          >
            <span>Mở Instagram</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      )}
    </section>
  );
}

interface CopyLinkButtonProps {
  url: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}

export function CopyLinkButton({
  url,
  label = 'Chép link',
  copiedLabel = 'Đã chép link',
  className = '',
}: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copyTextToClipboard(url);
    if (ok) setCopied(true);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={label}
      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-zinc-50 hover:text-[#111315] dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-white ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
          <span className="text-[#2563EB] dark:text-[#60A5FA]">{copiedLabel}</span>
        </>
      ) : (
        <>
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
