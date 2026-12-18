import { ArrowUpRight, Check, ExternalLink, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ProductCategory, ProductItem } from '../types';
import { stripMarkdownPreview } from '../utils/mermaidSnippets';
import { buildShareUrl } from '../utils/shareUrl';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ProductVisual } from './ProductVisual';
import { CopyLinkButton, ShareBar } from './ShareBar';

interface ProductsViewProps {
  products: ProductItem[];
  selectedProduct: ProductItem | null;
  isLoading?: boolean;
  fallbackAuthorName?: string;
  onSelectProduct: (product: ProductItem | null) => void;
}

const FILTER_OPTIONS: { id: ProductCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'devtools', label: 'Công cụ Dev' },
  { id: 'web', label: 'Web & Blog' },
  { id: 'utility', label: 'Tiện ích' },
];

export function ProductsView({
  products,
  selectedProduct,
  isLoading = false,
  fallbackAuthorName = 'CurveCode',
  onSelectProduct,
}: ProductsViewProps) {
  const [filter, setFilter] = useState<ProductCategory>('all');

  const filteredProducts =
    filter === 'all'
      ? products
      : products.filter((item) => item.category === filter);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && selectedProduct) {
        onSelectProduct(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProduct, onSelectProduct]);

  return (
    <div className="space-y-10 py-10">
      <div className="flex flex-col justify-between gap-6 border-b border-zinc-200 pb-8 md:flex-row md:items-end dark:border-zinc-800">
        <div className="max-w-2xl space-y-2">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111315] sm:text-4xl dark:text-zinc-100">
            Sản phẩm & Dự án mã nguồn mở
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400">
            Tất cả sản phẩm được thiết kế theo triết lý gọn nhẹ, không thu thập dữ liệu ngầm và chạy trực tiếp trên trình duyệt hoặc terminal.
          </p>
        </div>

        {/* Interactive segmented filter */}
        <div
          role="tablist"
          aria-label="Lọc theo danh mục sản phẩm"
          className="inline-flex items-center gap-1 self-start rounded-lg bg-zinc-200/70 p-1 dark:bg-[#14171B] dark:border dark:border-zinc-800"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setFilter(option.id)}
                className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                  active
                    ? 'bg-white text-[#111315] shadow-xs dark:bg-[#242931] dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading && !selectedProduct ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2" aria-busy="true">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white animate-pulse dark:border-zinc-800 dark:bg-[#14171B]"
            >
              <div className="h-60 w-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="space-y-3 p-6">
                <div className="h-3.5 w-44 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-7 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-4 w-5/6 rounded bg-zinc-200 dark:bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-[#14171B]">
          <p className="font-display text-lg font-semibold text-[#111315] dark:text-zinc-100">
            Chưa có sản phẩm trong mục này
          </p>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            Hãy chuyển bộ lọc hoặc thêm sản phẩm mới trong trang Quản trị CMS.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-colors duration-150 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#14171B] dark:hover:border-zinc-700"
            >
              <button
                type="button"
                onClick={() => onSelectProduct(product)}
                className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                <ProductVisual product={product} className="h-60 w-full" />
              </button>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>{product.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{product.year}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      Author: {product.authorName?.trim() || fallbackAuthorName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{product.stack.join(' · ')}</span>
                  </div>

                  <h2 className="mt-2 font-display text-2xl font-semibold text-[#111315] dark:text-zinc-100">
                    {product.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 line-clamp-3 dark:text-zinc-400">
                    {stripMarkdownPreview(product.description) || product.tagline}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#2563EB] cursor-pointer hover:underline underline-offset-4 dark:text-[#60A5FA]"
                  >
                    <span>Xem chi tiết</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <CopyLinkButton
                      url={buildShareUrl({ product: product.id })}
                      label="Chia sẻ"
                      copiedLabel="Đã chép link"
                    />

                    <a
                      href={product.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-[#111315] dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24] dark:hover:text-zinc-100"
                    >
                      <span>Mã nguồn GitHub</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs dark:bg-black/75"
          onClick={() => onSelectProduct(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-[#14171B]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span>
                  {selectedProduct.categoryLabel} · {selectedProduct.year}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#111315] dark:text-zinc-200">
                  <User className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                  <span>
                    Author:{' '}
                    {selectedProduct.authorName?.trim() || fallbackAuthorName}
                  </span>
                </span>
              </div>
              <button
                type="button"
                aria-label="Đóng chi tiết sản phẩm"
                onClick={() => onSelectProduct(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 cursor-pointer hover:bg-zinc-100 hover:text-[#111315] dark:text-zinc-400 dark:hover:bg-[#1B1F24] dark:hover:text-zinc-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <ProductVisual product={selectedProduct} className="h-64 w-full" />

            <div className="space-y-6 p-6">
              <div>
                <h2
                  id="product-modal-title"
                  className="font-display text-2xl font-bold text-[#111315] dark:text-zinc-100"
                >
                  {selectedProduct.name}
                </h2>
                <p className="mt-2 text-sm text-zinc-500 font-mono dark:text-zinc-400">
                  {selectedProduct.stack.join(' · ')}
                </p>
                <MarkdownRenderer
                  content={selectedProduct.description}
                  className="mt-4"
                />
              </div>

              <div className="space-y-3 rounded-xl bg-zinc-50 p-5 border border-zinc-200 dark:border-zinc-800 dark:bg-[#1B1F24]">
                <h3 className="text-sm font-semibold text-[#111315] dark:text-zinc-100">
                  Điểm nổi bật trong thiết kế
                </h3>
                <ul className="space-y-2.5">
                  {selectedProduct.highlights.map((point, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                    >
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB] dark:text-[#60A5FA]"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <ShareBar
                url={buildShareUrl({ product: selectedProduct.id })}
                title={selectedProduct.name}
                summary={selectedProduct.tagline || selectedProduct.description}
                label="Chia sẻ sản phẩm này"
              />

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onSelectProduct(null)}
                  className="min-h-[42px] rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
                >
                  Đóng
                </button>
                <a
                  href={selectedProduct.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#111315] px-5 py-2 text-sm font-medium text-white hover:bg-[#2563EB] dark:bg-zinc-100 dark:text-[#111315] dark:hover:bg-[#60A5FA] dark:hover:text-[#0B0D0F]"
                >
                  <span>Mở trên GitHub</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
