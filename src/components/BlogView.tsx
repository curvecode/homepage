import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  PenSquare,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { BlogCategory, BlogPost } from '../types';
import {
  buildMarkdownDocument,
  downloadPostAsMarkdown,
} from '../utils/markdownExport';
import { buildShareUrl } from '../utils/shareUrl';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ResolvedImage } from './ResolvedImage';
import { CopyLinkButton, ShareBar } from './ShareBar';

interface BlogViewProps {
  posts: BlogPost[];
  selectedPost: BlogPost | null;
  isLoading?: boolean;
  isResolvingArticle?: boolean;
  canCreatePost?: boolean;
  fallbackAuthorName?: string;
  onSelectPost: (post: BlogPost | null) => void;
  onOpenComposer: () => void;
  onDeletePost: (postId: string) => void;
}

const CATEGORY_TABS: { id: BlogCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả bài viết' },
  { id: 'computer-science', label: 'Kiến thức máy tính' },
  { id: 'cooking', label: 'Công thức nấu ăn' },
];

export function BlogView({
  posts,
  selectedPost,
  isLoading = false,
  isResolvingArticle = false,
  canCreatePost = false,
  fallbackAuthorName = 'CurveCode',
  onSelectPost,
  onOpenComposer,
  onDeletePost,
}: BlogViewProps) {
  const [category, setCategory] = useState<BlogCategory>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesCategory = category === 'all' || post.category === category;
      if (!matchesCategory) return false;
      if (!normalized) return true;
      return (
        post.title.toLowerCase().includes(normalized) ||
        post.excerpt.toLowerCase().includes(normalized) ||
        (post.authorName || fallbackAuthorName)
          .toLowerCase()
          .includes(normalized) ||
        post.tags.some((t) => t.toLowerCase().includes(normalized))
      );
    });
  }, [posts, category, query, fallbackAuthorName]);

  const handleCopyMarkdown = async (post: BlogPost) => {
    const md = buildMarkdownDocument({
      title: post.title,
      excerpt: post.excerpt,
      category: post.category,
      tags: post.tags,
      authorName: post.authorName?.trim() || fallbackAuthorName,
      youtubeId: post.youtubeId,
      content: post.content,
    });
    try {
      await navigator.clipboard.writeText(md);
      setCopiedId(post.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      downloadPostAsMarkdown(post);
    }
  };

  if (!selectedPost && isLoading && isResolvingArticle) {
    return (
      <article className="mx-auto max-w-3xl py-10 animate-pulse" aria-busy="true">
        <div className="mb-8 h-5 w-44 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="space-y-4 border-b border-zinc-200 pb-8 dark:border-zinc-800">
          <div className="h-4 w-56 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-10 w-full rounded-lg bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-10 w-4/5 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-5 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-5 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
        <div className="my-8 h-72 w-full rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
        <div className="space-y-3">
          <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-11/12 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
      </article>
    );
  }

  if (selectedPost) {
    const postAuthor = selectedPost.authorName?.trim() || fallbackAuthorName;
    return (
      <article className="mx-auto max-w-3xl py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectPost(null)}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-zinc-600 cursor-pointer hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Quay lại danh sách Blog</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <CopyLinkButton
              url={buildShareUrl({ post: selectedPost.slug })}
              label="Chép link"
              className="min-h-[38px]"
            />

            <button
              type="button"
              onClick={() => handleCopyMarkdown(selectedPost)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:bg-[#14171B] dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
            >
              {copiedId === selectedPost.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Đã sao chép .md</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sao chép Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => downloadPostAsMarkdown(selectedPost)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:bg-[#14171B] dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tải tệp .md</span>
            </button>

            {selectedPost.isUserCreated && (
              <button
                type="button"
                onClick={() => {
                  onDeletePost(selectedPost.id);
                  onSelectPost(null);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 cursor-pointer hover:bg-red-50 dark:border-red-900/60 dark:bg-[#14171B] dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xoá bản nháp</span>
              </button>
            )}
          </div>
        </div>

        <header className="space-y-4 border-b border-zinc-200 pb-8 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {selectedPost.categoryLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-medium text-[#111315] dark:text-zinc-200">
              <User className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span>Author: {postAuthor}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{selectedPost.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{selectedPost.readingTime}</span>
            {selectedPost.tags.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{selectedPost.tags.join(' / ')}</span>
              </>
            )}
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111315] text-balance sm:text-4xl dark:text-zinc-100">
            {selectedPost.title}
          </h1>

          <p className="font-serif text-lg italic leading-relaxed text-zinc-600 dark:text-zinc-400">
            {selectedPost.excerpt}
          </p>
        </header>

        {selectedPost.coverImage && (
          <div className="my-8 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-[#14171B]">
            <ResolvedImage
              src={selectedPost.coverImage}
              alt={selectedPost.title}
              loading="eager"
              className="max-h-[440px] w-full object-cover"
              fallbackClassName="h-[260px] rounded-none border-0"
              fallbackLabel="Không thể hiển thị ảnh bìa bài viết"
            />
          </div>
        )}

        {selectedPost.youtubeId && (
          <div className="my-8 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-900 dark:border-zinc-800">
            <div className="aspect-video">
              <iframe
                title={selectedPost.title}
                src={`https://www.youtube-nocookie.com/embed/${selectedPost.youtubeId}`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          </div>
        )}

        <MarkdownRenderer content={selectedPost.content} className="mt-8" />

        <div className="mt-10 border-t border-zinc-200 pt-8 dark:border-zinc-800">
          <ShareBar
            url={buildShareUrl({ post: selectedPost.slug })}
            title={selectedPost.title}
            summary={selectedPost.excerpt}
            label="Chia sẻ bài viết này"
          />
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-10 py-10">
      <div className="flex flex-col justify-between gap-6 border-b border-zinc-200 pb-8 lg:flex-row lg:items-end dark:border-zinc-800">
        <div className="max-w-2xl space-y-2">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111315] sm:text-4xl dark:text-zinc-100">
            Blog Markdown
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400">
            Lưu trữ bài viết bằng định dạng Markdown thuần (.md) — nơi chia sẻ kiến thức khoa học máy tính và các công thức nấu ăn đã thử nghiệm.
          </p>
        </div>

        {canCreatePost && (
          <button
            type="button"
            onClick={onOpenComposer}
            className="inline-flex min-h-[42px] items-center gap-2 self-start rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1D4ED8]"
          >
            <PenSquare className="h-4 w-4" aria-hidden="true" />
            <span>Viết bài Markdown mới</span>
          </button>
        )}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Chuyên mục bài viết"
          className="inline-flex flex-wrap items-center gap-1 self-start rounded-lg bg-zinc-200/70 p-1 dark:border dark:border-zinc-800 dark:bg-[#14171B]"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setCategory(tab.id)}
                className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-white text-[#111315] shadow-xs dark:bg-[#242931] dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tiêu đề hoặc thẻ..."
            aria-label="Tìm kiếm bài viết"
            className="h-10 w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-sm text-[#111315] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none dark:border-zinc-800 dark:bg-[#14171B] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
          />
        </div>
      </div>

      {/* Article List */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2" aria-busy="true">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white animate-pulse dark:border-zinc-800 dark:bg-[#14171B]"
            >
              <div className="h-48 w-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="space-y-3 p-6">
                <div className="h-3.5 w-44 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-6 w-4/5 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-4 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-[#14171B]">
          <p className="font-display text-lg font-semibold text-[#111315] dark:text-zinc-100">
            Không tìm thấy bài viết phù hợp
          </p>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            Hãy thử từ khoá khác hoặc tạo ngay một bài viết Markdown mới.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setQuery('');
            }}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-[#111315] cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-[#1B1F24]"
          >
            Hiển thị tất cả bài viết
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              onClick={() => onSelectPost(post)}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white cursor-pointer transition-colors duration-150 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#14171B] dark:hover:border-zinc-700"
            >
              {post.coverImage && (
                <div className="h-48 w-full overflow-hidden border-b border-zinc-100 bg-zinc-100 dark:border-zinc-800 dark:bg-[#1B1F24]">
                  <ResolvedImage
                    src={post.coverImage}
                    alt={post.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    fallbackClassName="h-full rounded-none border-0"
                    fallbackLabel="Không thể hiển thị ảnh bìa"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-medium text-[#2563EB] dark:text-[#60A5FA]">
                      {post.categoryLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      Author: {post.authorName?.trim() || fallbackAuthorName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{post.publishedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{post.readingTime}</span>
                  </div>

                  <h2 className="mt-2.5 font-display text-xl font-semibold text-[#111315] group-hover:text-[#2563EB] transition-colors dark:text-zinc-100 dark:group-hover:text-[#60A5FA]">
                    {post.title}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 line-clamp-3 dark:text-zinc-400">
                    {post.excerpt}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                  <span>{post.tags.join(' · ')}</span>
                  <span className="font-medium text-[#111315] group-hover:text-[#2563EB] dark:text-zinc-200 dark:group-hover:text-[#60A5FA]">
                    Đọc tiếp →
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
