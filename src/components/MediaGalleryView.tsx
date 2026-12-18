import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Link2,
  MapPin,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PhotoItem, VideoItem } from '../types';
import { extractYoutubeId } from '../utils/markdownExport';
import { resolveAssetUrl } from '../utils/assetUrl';
import { isGooglePhotosShareUrl } from '../utils/googlePhotosResolver';

interface MediaGalleryViewProps {
  photos: PhotoItem[];
  videos: VideoItem[];
  isLoading?: boolean;
  fallbackAuthorName?: string;
}

export function MediaGalleryView({
  photos,
  videos,
  isLoading = false,
  fallbackAuthorName = 'CurveCode',
}: MediaGalleryViewProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);
  const [failedPhotoIds, setFailedPhotoIds] = useState<Record<string, boolean>>({});
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(
    videos[0] ?? null,
  );
  const [customYtUrl, setCustomYtUrl] = useState('');
  const [customYtError, setCustomYtError] = useState('');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    if (videos.length > 0 && !selectedVideo) {
      setSelectedVideo(videos[0]);
    }
  }, [videos, selectedVideo]);

  const activePhoto: PhotoItem | null =
    activePhotoIndex !== null ? photos[activePhotoIndex] ?? null : null;

  useEffect(() => {
    if (activePhotoIndex === null || photos.length === 0) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePhotoIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActivePhotoIndex((prev) =>
          prev === null ? null : (prev + 1) % photos.length,
        );
      } else if (e.key === 'ArrowLeft') {
        setActivePhotoIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length,
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activePhotoIndex, photos.length]);

  const handlePreviewYoutube = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYoutubeId(customYtUrl);
    if (!id) {
      setCustomYtError(
        'Link hoặc ID YouTube không hợp lệ. Ví dụ: https://youtu.be/dQw4w9WgXcQ',
      );
      return;
    }
    setCustomYtError('');
    setSelectedVideo({
      id: `custom-${id}`,
      youtubeId: id,
      title: 'Video YouTube xem trước trực tiếp',
      category: 'Nhúng từ URL',
      duration: 'YouTube',
      publishedAt: 'Hôm nay',
      description: `Đang phát trực tiếp video có mã ID "${id}" thông qua trình phát youtube-nocookie nhẹ nhàng.`,
    });
  };

  const handleCopyEmbedSnippet = async () => {
    if (!selectedVideo) return;
    const snippet = `<div class="video-embed">\n  <iframe src="https://www.youtube-nocookie.com/embed/${selectedVideo.youtubeId}" loading="lazy" allowfullscreen></iframe>\n</div>`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      setCopiedSnippet(false);
    }
  };

  return (
    <div className="space-y-20 py-10">
      {/* Mobile Photography Section */}
      <section className="space-y-8">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-8 sm:flex-row sm:items-end dark:border-zinc-800">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#111315] sm:text-4xl dark:text-zinc-100">
              Nhật ký ảnh chụp bằng điện thoại
            </h1>
            <p className="text-base text-zinc-600 dark:text-zinc-400">
              Những khung hình ghi lại nhanh trong lúc đi dạo, đi làm hoặc nấu ăn cuối tuần. Bấm vào từng ảnh để xem kích thước lớn và thông số chụp EXIF.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>{photos.length} ảnh · Đã xoá toạ độ GPS</span>
          </div>
        </div>

        {/* Media-First Asymmetric Bento Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={`animate-pulse rounded-2xl border border-zinc-200 bg-zinc-200 dark:border-zinc-800 dark:bg-zinc-800 ${
                  idx === 0 ? 'sm:row-span-2 min-h-[420px]' : 'aspect-[4/3]'
                }`}
              />
            ))}
          </div>
        ) : photos.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-[#14171B] dark:text-zinc-400">
            Chưa có ảnh nào được đăng tải.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo, index) => {
              const showFallback =
                failedPhotoIds[photo.id] || isGooglePhotosShareUrl(photo.imageUrl);
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActivePhotoIndex(index)}
                  className={`group relative overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-900 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:border-zinc-800 ${
                    index === 0 ? 'sm:row-span-2 min-h-[420px]' : 'aspect-[4/3]'
                  }`}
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
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-6 text-center text-zinc-300">
                      <Camera className="mb-2 h-7 w-7 text-zinc-400" aria-hidden="true" />
                      <span className="text-xs font-medium text-zinc-200">
                        Ảnh chia sẻ qua Google Photos
                      </span>
                      <span className="mt-1 text-[11px] text-zinc-400">
                        Bấm để xem hoặc mở liên kết gốc
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-5 text-white">
                    <p className="font-display text-base font-semibold">
                      {photo.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                      <span>{photo.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Author: {photo.authorName?.trim() || fallbackAuthorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {photo.focalLength} {photo.aperture} · {photo.iso}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* YouTube Embedded Section */}
      <section className="space-y-8 border-t border-zinc-200 pt-14 dark:border-zinc-800">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#111315] sm:text-3xl dark:text-zinc-100">
              Video YouTube nhúng trực tiếp
            </h2>
            <p className="text-base text-zinc-600 dark:text-zinc-400">
              Lưu trữ video trên YouTube để giữ dung lượng kho lưu trữ GitHub luôn nhẹ, chỉ nhúng trình phát 16:9 vào trang web khi người xem bấm mở.
            </p>
          </div>

          <form
            onSubmit={handlePreviewYoutube}
            className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto"
          >
            <div className="relative flex-1 sm:w-72">
              <Link2
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={customYtUrl}
                onChange={(e) => setCustomYtUrl(e.target.value)}
                placeholder="Dán link YouTube để thử nhúng..."
                aria-label="Link video YouTube"
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-sm text-[#111315] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none dark:border-zinc-800 dark:bg-[#14171B] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-[#111315] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#2563EB] dark:bg-zinc-100 dark:text-[#111315] dark:hover:bg-[#60A5FA] dark:hover:text-[#0B0D0F]"
            >
              Xem thử nhúng
            </button>
          </form>
        </div>

        {customYtError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">{customYtError}</p>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-pulse" aria-busy="true">
            <div className="space-y-4 lg:col-span-8">
              <div className="aspect-video rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
              <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#14171B]">
                <div className="h-3.5 w-40 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-6 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
              </div>
            </div>
            <div className="space-y-3 lg:col-span-4">
              <div className="h-4 w-36 rounded bg-zinc-200 dark:bg-zinc-800" />
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-20 rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#14171B]"
                />
              ))}
            </div>
          </div>
        ) : (
          selectedVideo && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Theater Player */}
            <div className="space-y-4 lg:col-span-8">
              <div className="aspect-video overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-950 dark:border-zinc-800">
                <iframe
                  key={selectedVideo.youtubeId}
                  title={selectedVideo.title}
                  src={`https://www.youtube-nocookie.com/embed/${selectedVideo.youtubeId}`}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 sm:flex-row sm:items-start dark:border-zinc-800 dark:bg-[#14171B]">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-medium text-[#2563EB] dark:text-[#60A5FA]">
                      {selectedVideo.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      Author:{' '}
                      {selectedVideo.authorName?.trim() || fallbackAuthorName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedVideo.publishedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {selectedVideo.duration}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#111315] dark:text-zinc-100">
                    {selectedVideo.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {selectedVideo.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyEmbedSnippet}
                  className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-lg border border-zinc-200 px-3.5 py-1.5 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
                >
                  {copiedSnippet ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]"
                        aria-hidden="true"
                      />
                      <span>Đã chép mã nhúng</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Chép mã nhúng MD</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Playlist Selector */}
            <div className="space-y-3 lg:col-span-4">
              <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Danh sách video trên kênh ({videos.length})
              </div>
              <div className="space-y-3">
                {videos.map((video) => {
                  const isSelected =
                    selectedVideo.youtubeId === video.youtubeId;
                  return (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => setSelectedVideo(video)}
                      className={`w-full rounded-xl border p-4 text-left cursor-pointer transition-colors duration-150 ${
                        isSelected
                          ? 'border-[#2563EB] bg-white dark:border-[#60A5FA] dark:bg-[#1B1F24]'
                          : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#14171B] dark:hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                        <span
                          className={
                            isSelected ? 'font-semibold text-[#2563EB] dark:text-[#60A5FA]' : ''
                          }
                        >
                          {video.category}
                        </span>
                        <span className="font-mono tabular-nums">
                          {video.duration}
                        </span>
                      </div>
                      <h4 className="mt-1.5 font-display text-sm font-semibold text-[#111315] line-clamp-2 dark:text-zinc-100">
                        {video.title}
                      </h4>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          )
        )}
      </section>

      {/* Fullscreen Lightbox Modal */}
      {activePhoto && activePhotoIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xs"
          onClick={() => setActivePhotoIndex(null)}
        >
          <button
            type="button"
            aria-label="Đóng trình xem ảnh"
            onClick={() => setActivePhotoIndex(null)}
            className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white cursor-pointer hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label="Ảnh trước"
            onClick={(e) => {
              e.stopPropagation();
              setActivePhotoIndex(
                (activePhotoIndex - 1 + photos.length) % photos.length,
              );
            }}
            className="absolute left-4 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white cursor-pointer hover:bg-white/20 md:inline-flex"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label="Ảnh tiếp theo"
            onClick={(e) => {
              e.stopPropagation();
              setActivePhotoIndex((activePhotoIndex + 1) % photos.length);
            }}
            className="absolute right-4 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white cursor-pointer hover:bg-white/20 md:inline-flex"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>

          <div
            className="grid max-h-[90vh] w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl bg-[#111315] text-white lg:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-center bg-black lg:col-span-8">
              {!failedPhotoIds[activePhoto.id] &&
              !isGooglePhotosShareUrl(activePhoto.imageUrl) ? (
                <img
                  src={resolveAssetUrl(activePhoto.imageUrl)}
                  alt={activePhoto.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedPhotoIds((prev) => ({
                      ...prev,
                      [activePhoto.id]: true,
                    }))
                  }
                  className="max-h-[65vh] w-full object-contain lg:max-h-[85vh]"
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-10 text-center text-zinc-300">
                  <Camera className="mb-3 h-10 w-10 text-zinc-500" aria-hidden="true" />
                  <p className="font-display text-lg font-semibold text-white">
                    {activePhoto.title}
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-zinc-400">
                    Liên kết này trỏ tới trang chia sẻ Google Photos. Nhấn nút bên dưới để mở ảnh gốc trực tiếp.
                  </p>
                  <a
                    href={activePhoto.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <span>Mở ảnh trên Google Photos</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between p-6 lg:col-span-4">
              <div className="space-y-4">
                <div className="text-xs font-mono text-zinc-400 tabular-nums">
                  {activePhotoIndex + 1} / {photos.length}
                </div>
                <h3 className="font-display text-2xl font-bold text-white">
                  {activePhoto.title}
                </h3>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-zinc-200">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Author:{' '}
                      {activePhoto.authorName?.trim() || fallbackAuthorName}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {activePhoto.location} · {activePhoto.capturedAt}
                    </span>
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-zinc-300">
                  {activePhoto.story}
                </p>
              </div>

              <div className="mt-6 space-y-3 border-t border-zinc-800 pt-5">
                <div className="text-xs font-medium text-zinc-400">
                  Thông số ảnh gốc (EXIF)
                </div>
                <dl className="grid grid-cols-2 gap-3 font-mono text-xs tabular-nums">
                  <div>
                    <dt className="text-zinc-500">Tiêu cự</dt>
                    <dd className="mt-0.5 text-zinc-100">
                      {activePhoto.focalLength}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Khẩu độ</dt>
                    <dd className="mt-0.5 text-zinc-100">
                      {activePhoto.aperture}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Tốc độ</dt>
                    <dd className="mt-0.5 text-zinc-100">
                      {activePhoto.shutter}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Độ nhạy sáng</dt>
                    <dd className="mt-0.5 text-zinc-100">{activePhoto.iso}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
