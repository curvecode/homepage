import { useState } from 'react';
import { ProductItem } from '../types';
import { ResolvedImage } from './ResolvedImage';

interface ProductVisualProps {
  product: ProductItem;
  className?: string;
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [imageError, setImageError] = useState(false);

  if (product.visualType === 'image' && product.imageUrl && !imageError) {
    return (
      <div
        className={`relative overflow-hidden bg-zinc-100 dark:bg-[#1B1F24] ${className}`}
      >
        <ResolvedImage
          src={product.imageUrl}
          alt={product.name}
          onError={() => setImageError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          fallbackClassName="h-full rounded-none border-0"
        />
      </div>
    );
  }

  if (product.visualType === 'architecture') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-[#111315] p-6 text-white ${className}`}
      >
        <svg
          viewBox="0 0 360 220"
          className="h-full w-full max-w-[340px]"
          aria-hidden="true"
        >
          <rect
            x="16"
            y="24"
            width="96"
            height="56"
            rx="8"
            fill="#1E293B"
            stroke="#334155"
            strokeWidth="1.5"
          />
          <text
            x="64"
            y="50"
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            posts/*.md
          </text>
          <text
            x="64"
            y="66"
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="9"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Markdown + YAML
          </text>

          <path
            d="M112 52 L144 52"
            stroke="#60A5FA"
            strokeWidth="1.75"
            strokeDasharray="4 3"
          />

          <rect
            x="144"
            y="18"
            width="96"
            height="68"
            rx="8"
            fill="#1D4ED8"
            fillOpacity="0.22"
            stroke="#3B82F6"
            strokeWidth="1.5"
          />
          <text
            x="192"
            y="49"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            Astro / Vite
          </text>
          <text
            x="192"
            y="66"
            textAnchor="middle"
            fill="#93C5FD"
            fontSize="9"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Build 1.8s
          </text>

          <path
            d="M240 52 L270 52"
            stroke="#60A5FA"
            strokeWidth="1.75"
            strokeDasharray="4 3"
          />

          <rect
            x="270"
            y="24"
            width="74"
            height="56"
            rx="8"
            fill="#18181B"
            stroke="#3F3F46"
            strokeWidth="1.5"
          />
          <text
            x="307"
            y="50"
            textAnchor="middle"
            fill="#F4F4F5"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            gh-pages
          </text>
          <text
            x="307"
            y="65"
            textAnchor="middle"
            fill="#A1A1AA"
            fontSize="9"
          >
            Static CDN
          </text>

          <rect
            x="16"
            y="112"
            width="328"
            height="84"
            rx="10"
            fill="#18181B"
            stroke="#27272A"
            strokeWidth="1.5"
          />
          <text
            x="32"
            y="136"
            fill="#60A5FA"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            curvecode.github.io/dist
          </text>
          <rect x="32" y="148" width="120" height="8" rx="4" fill="#27272A" />
          <rect x="32" y="164" width="200" height="8" rx="4" fill="#27272A" />
          <rect x="32" y="180" width="88" height="6" rx="3" fill="#3B82F6" />
          <rect x="260" y="146" width="68" height="36" rx="6" fill="#27272A" />
        </svg>
      </div>
    );
  }

  if (product.visualType === 'keyboard') {
    return (
      <div
        className={`relative flex flex-col justify-between overflow-hidden bg-[#F3F4F6] p-6 dark:bg-[#101318] ${className}`}
      >
        <div className="flex items-center justify-between text-xs font-mono text-zinc-500 dark:text-zinc-400">
          <span>TELEX / VNI LATENCY</span>
          <span className="tabular-nums text-[#2563EB] font-medium dark:text-[#60A5FA]">
            1.8 ms avg
          </span>
        </div>
        <svg viewBox="0 0 340 130" className="my-2 w-full" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((col) => (
            <rect
              key={`r1-${col}`}
              x={10 + col * 32}
              y={14}
              width={26}
              height={26}
              rx={5}
              className={
                col === 4
                  ? 'fill-[#2563EB] stroke-[#2563EB]'
                  : 'fill-white stroke-zinc-300 dark:fill-[#1B1F24] dark:stroke-zinc-700'
              }
              strokeWidth="1.2"
            />
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((col) => (
            <rect
              key={`r2-${col}`}
              x={22 + col * 32}
              y={48}
              width={26}
              height={26}
              rx={5}
              className={
                col === 2
                  ? 'fill-[#111315] stroke-[#111315] dark:fill-zinc-100 dark:stroke-zinc-100'
                  : 'fill-white stroke-zinc-300 dark:fill-[#1B1F24] dark:stroke-zinc-700'
              }
              strokeWidth="1.2"
            />
          ))}
          <rect
            x={78}
            y={84}
            width={184}
            height={26}
            rx={6}
            className="fill-white stroke-zinc-300 dark:fill-[#1B1F24] dark:stroke-zinc-700"
            strokeWidth="1.2"
          />
        </svg>
        <div className="flex items-center justify-between text-xs text-zinc-500 font-mono tabular-nums dark:text-zinc-400">
          <span>112 WPM</span>
          <span>99.4% ACCURACY</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-[#F3F4F6] p-6 dark:bg-[#101318] ${className}`}
    >
      <div className="flex items-center justify-between text-xs font-mono text-zinc-500 dark:text-zinc-400">
        <span>EXIF PRIVACY FILTER</span>
        <span className="text-[#111315] font-medium dark:text-zinc-200">GPS STRIPPED</span>
      </div>
      <div className="my-3 grid grid-cols-3 gap-2 font-mono text-[11px]">
        <div className="rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-[#1B1F24]">
          <div className="text-zinc-400 dark:text-zinc-500">LENS</div>
          <div className="mt-1 font-medium text-[#111315] tabular-nums dark:text-zinc-100">
            28mm f/1.8
          </div>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-[#1B1F24]">
          <div className="text-zinc-400 dark:text-zinc-500">SHUTTER</div>
          <div className="mt-1 font-medium text-[#111315] tabular-nums dark:text-zinc-100">
            1/250s · ISO 64
          </div>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-[#1B1F24]">
          <div className="text-zinc-400 dark:text-zinc-500">LOCATION</div>
          <div className="mt-1 font-medium text-[#2563EB] dark:text-[#60A5FA]">ĐÃ XOÁ</div>
        </div>
      </div>
      <div className="text-xs text-zinc-500 font-mono dark:text-zinc-400">
        Output: photo_01.webp (-68% size)
      </div>
    </div>
  );
}
