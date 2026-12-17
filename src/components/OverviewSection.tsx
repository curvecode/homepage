import { ArrowRight, BookOpen, Camera, Play } from 'lucide-react';
import { useState } from 'react';
import {
  BlogPost,
  NavSection,
  PhotoItem,
  ProductItem,
  SiteProfileData,
  VideoItem,
} from '../types';
import { ProductVisual } from './ProductVisual';
import { SocialBar } from './SocialBar';
import { resolveAssetUrl } from '../utils/assetUrl';
import { isGooglePhotosShareUrl } from '../utils/googlePhotosResolver';

interface OverviewSectionProps {
  profile: SiteProfileData;
  products: ProductItem[];
  posts: BlogPost[];
  photos: PhotoItem[];
  videos: VideoItem[];
  isLoading?: boolean;
  onNavigate: (section: NavSection) => void;
  onSelectPost: (post: BlogPost) => void;
  onSelectProduct: (product: ProductItem) => void;
}

export function OverviewSection({
  profile,
  products,
  posts,
  photos,
  videos,
  isLoading = false,
  onNavigate,
  onSelectPost,
  onSelectProduct,
}: OverviewSectionProps) {
  const [heroError, setHeroError] = useState(false);
  const [failedPhotoIds, setFailedPhotoIds] = useState<Record<string, boolean>>({});
  const featuredProducts = products.slice(0, 2);
  const latestPosts = posts.slice(0, 3);
  const previewPhotos = photos.slice(0, 3);
  const featuredVideo = videos[0];

  return (
    <div className="space-y-20 pb-16">
      {/* Split Hero + Full-width Summary Strip */}
      <section className="pt-8 sm:pt-12">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left column: Typographic hierarchy */}
          <div className="flex flex-col justify-between lg:col-span-7">
            {isLoading ? (
              <div className="space-y-6 animate-pulse">
                <div className="h-4 w-48 rounded bg-zinc-200" />
                <div className="space-y-3">
                  <div className="h-10 w-full rounded-lg bg-zinc-200" />
                  <div className="h-10 w-4/5 rounded-lg bg-zinc-200" />
                </div>
                <div className="space-y-2 max-w-2xl">
                  <div className="h-4 w-full rounded bg-zinc-200" />
                  <div className="h-4 w-11/12 rounded bg-zinc-200" />
                  <div className="h-4 w-3/4 rounded bg-zinc-200" />
                </div>
                <div className="h-11 w-48 rounded-lg bg-zinc-200" />
              </div>
            ) : (
              <div className="space-y-6">
                <p className="text-sm font-medium text-[#2563EB]">
                  {profile.role}
                </p>

                <h1 className="font-display text-4xl font-bold tracking-tight text-[#111315] text-balance sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                  {profile.headline}
                </h1>

                <p className="max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-[17px]">
                  {profile.bio}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('products')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors duration-150 hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                  >
                    <span>Xem sản phẩm của tôi</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            <div className="mt-8 border-t border-zinc-200 pt-6">
              <p className="mb-3 text-xs font-medium text-zinc-500">
                Kết nối trực tiếp qua các nền tảng
              </p>
              {isLoading ? (
                <div className="flex flex-wrap gap-2.5 animate-pulse">
                  <div className="h-10 w-24 rounded-lg bg-zinc-200" />
                  <div className="h-10 w-24 rounded-lg bg-zinc-200" />
                  <div className="h-10 w-28 rounded-lg bg-zinc-200" />
                  <div className="h-10 w-20 rounded-lg bg-zinc-200" />
                </div>
              ) : (
                <SocialBar profile={profile} />
              )}
            </div>
          </div>

          {/* Right column: Matching height visual anchor */}
          <div className="lg:col-span-5">
            {isLoading ? (
              <div className="h-full min-h-[300px] animate-pulse rounded-2xl border border-zinc-200 bg-zinc-200" />
            ) : (
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100">
                {!heroError ? (
                  <img
                    src={resolveAssetUrl(profile.heroImage)}
                    alt={`Góc làm việc của ${profile.brand}`}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[300px] items-center justify-center bg-zinc-900 p-8 text-center text-white">
                    <span className="font-display text-lg">
                      {profile.brand} Studio
                    </span>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 text-white">
                  <p className="text-xs text-zinc-200">
                    curvecode.github.io · Kết nối Firebase CMS & GitHub Pages
                  </p>
                  <p className="mt-0.5 text-sm font-medium">
                    Sản phẩm phần mềm, bài viết Markdown & Nhật ký ảnh
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Full-width 4-column Key Metrics Strip below Hero Split */}
        <div className="mt-10 grid grid-cols-2 gap-4 border-y border-zinc-200 py-6 lg:grid-cols-4 lg:gap-8">
          <div>
            {isLoading ? (
              <div className="h-8 w-12 animate-pulse rounded bg-zinc-200" />
            ) : (
              <div className="font-display text-2xl font-bold text-[#111315] tabular-nums">
                {products.length}
              </div>
            )}
            <div className="mt-1 text-sm text-zinc-500">
              Sản phẩm & tiện ích công khai
            </div>
          </div>
          <div>
            {isLoading ? (
              <div className="h-8 w-12 animate-pulse rounded bg-zinc-200" />
            ) : (
              <div className="font-display text-2xl font-bold text-[#111315] tabular-nums">
                {posts.length}
              </div>
            )}
            <div className="mt-1 text-sm text-zinc-500">
              Bài viết Markdown đã xuất bản
            </div>
          </div>
          <div>
            {isLoading ? (
              <div className="h-8 w-12 animate-pulse rounded bg-zinc-200" />
            ) : (
              <div className="font-display text-2xl font-bold text-[#111315] tabular-nums">
                {photos.length}
              </div>
            )}
            <div className="mt-1 text-sm text-zinc-500">
              Khung ảnh chụp bằng điện thoại
            </div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-[#111315] tabular-nums">
              Firebase CMS
            </div>
            <div className="mt-1 text-sm text-zinc-500">
              Sửa bài trực tiếp, deploy tĩnh
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#111315] sm:text-3xl">
              Sản phẩm tiêu biểu
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              Những công cụ web và CLI tự tay xây dựng để giải quyết vấn đề hằng ngày.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] cursor-pointer hover:underline underline-offset-4"
          >
            <span>Xem tất cả sản phẩm</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2" aria-busy="true">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white animate-pulse"
              >
                <div className="h-56 w-full bg-zinc-200" />
                <div className="space-y-3 p-6">
                  <div className="h-3.5 w-40 rounded bg-zinc-200" />
                  <div className="h-6 w-2/3 rounded bg-zinc-200" />
                  <div className="h-4 w-full rounded bg-zinc-200" />
                  <div className="h-4 w-4/5 rounded bg-zinc-200" />
                </div>
              </div>
            ))}
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
            Chưa có sản phẩm nào được xuất bản.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {featuredProducts.map((product) => (
              <article
                key={product.id}
                onClick={() => onSelectProduct(product)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white cursor-pointer transition-colors duration-150 hover:border-zinc-300"
              >
                <ProductVisual product={product} className="h-56 w-full" />
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                      <span>{product.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{product.year}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-zinc-700">
                        Author: {product.authorName?.trim() || profile.ownerName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{product.stack.join(' / ')}</span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold text-[#111315] group-hover:text-[#2563EB] transition-colors">
                      {product.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                      {product.tagline}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center gap-2 text-sm font-medium text-[#111315]">
                    <span>Xem chi tiết kiến trúc</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Latest Markdown Blog Posts */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#111315] sm:text-3xl">
              Ghi chép Markdown mới nhất
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              Chia sẻ chuyên sâu về kiến thức máy tính và công thức nấu ăn thử nghiệm cuối tuần.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('blog')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] cursor-pointer hover:underline underline-offset-4"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Mở toàn bộ Blog</span>
          </button>
        </div>

        {isLoading ? (
          <div
            className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white"
            aria-busy="true"
          >
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="space-y-3 p-6 animate-pulse">
                <div className="h-3.5 w-44 rounded bg-zinc-200" />
                <div className="h-6 w-3/4 rounded bg-zinc-200" />
                <div className="h-4 w-full rounded bg-zinc-200" />
              </div>
            ))}
          </div>
        ) : latestPosts.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
            Chưa có bài viết nào được xuất bản.
          </div>
        ) : (
          <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
            {latestPosts.map((post) => (
              <article
                key={post.id}
                onClick={() => onSelectPost(post)}
                className="group flex flex-col justify-between gap-4 p-6 cursor-pointer transition-colors duration-150 hover:bg-zinc-50 sm:flex-row sm:items-center"
              >
                <div className="max-w-2xl space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                    <span className="font-medium text-[#2563EB]">
                      {post.categoryLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-zinc-700">
                      Author: {post.authorName?.trim() || profile.ownerName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{post.publishedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{post.readingTime}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#111315] group-hover:text-[#2563EB] transition-colors sm:text-xl">
                    {post.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-600 line-clamp-2">
                    {post.excerpt}
                  </p>
                </div>
                <div className="shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 group-hover:text-[#2563EB]">
                    <span>Đọc bài</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Photo & YouTube Media Highlight */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#111315]">
              Ảnh chụp bằng điện thoại
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('media')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] cursor-pointer hover:underline underline-offset-4"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Thư viện ảnh</span>
            </button>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-3 gap-3" aria-busy="true">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="aspect-[3/4] animate-pulse rounded-xl border border-zinc-200 bg-zinc-200"
                />
              ))}
            </div>
          ) : previewPhotos.length === 0 ? (
            <div className="flex aspect-[16/9] items-center justify-center rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-500">
              Chưa có ảnh nào được đăng tải.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {previewPhotos.map((photo) => {
                const showFallback =
                  failedPhotoIds[photo.id] || isGooglePhotosShareUrl(photo.imageUrl);
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => onNavigate('media')}
                    className="group relative aspect-[3/4] overflow-hidden rounded-xl border border-zinc-200 bg-zinc-900 text-left cursor-pointer"
                  >
                    {!showFallback ? (
                      <img
                        src={resolveAssetUrl(photo.imageUrl)}
                        alt={photo.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedPhotoIds((prev) => ({
                            ...prev,
                            [photo.id]: true,
                          }))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-zinc-400">
                        <Camera className="h-6 w-6" aria-hidden="true" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3 text-white">
                      <p className="text-xs font-medium line-clamp-1">
                        {photo.title}
                      </p>
                      <p className="text-[11px] text-zinc-300 font-mono tabular-nums line-clamp-1">
                        {photo.authorName?.trim() || profile.ownerName} ·{' '}
                        {photo.focalLength} · {photo.aperture}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#111315]">
                Video YouTube mới
              </h2>
            </div>
            <div
              className="flex flex-1 flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 animate-pulse"
              aria-busy="true"
            >
              <div>
                <div className="aspect-video rounded-xl bg-zinc-200" />
                <div className="mt-4 h-3.5 w-32 rounded bg-zinc-200" />
                <div className="mt-2 h-5 w-4/5 rounded bg-zinc-200" />
              </div>
            </div>
          </div>
        ) : (
          featuredVideo && (
            <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#111315]">
                  Video YouTube mới
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('media')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] cursor-pointer hover:underline underline-offset-4"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Xem tất cả</span>
                </button>
              </div>
              <div className="flex flex-1 flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5">
                <div>
                  <div className="aspect-video overflow-hidden rounded-xl bg-zinc-900">
                    <iframe
                      title={featuredVideo.title}
                      src={`https://www.youtube-nocookie.com/embed/${featuredVideo.youtubeId}`}
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
                    <span>{featuredVideo.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{featuredVideo.duration}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-semibold text-[#111315]">
                    {featuredVideo.title}
                  </h3>
                </div>
              </div>
            </div>
          )
        )}
      </section>
    </div>
  );
}
