import { Download, Image as ImageIcon, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BlogPost } from '../types';
import {
  isGooglePhotosShareUrl,
  resolveGooglePhotosImageUrl,
  resolveGooglePhotosLinksInMarkdown,
} from '../utils/googlePhotosResolver';
import {
  downloadPostAsMarkdown,
  extractYoutubeId,
  slugifyVietnamese,
} from '../utils/markdownExport';
import {
  MERMAID_FLOWCHART_SNIPPET,
  MERMAID_SEQUENCE_SNIPPET,
} from '../utils/mermaidSnippets';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ResolvedImage } from './ResolvedImage';

interface MarkdownComposerModalProps {
  isOpen: boolean;
  defaultAuthorName?: string;
  onClose: () => void;
  onPublishDraft: (post: BlogPost) => void | Promise<void>;
}

const DEFAULT_TEMPLATE = `## Giới thiệu nhanh

Viết nội dung bằng **Markdown** chuẩn GitHub. Bạn có thể chèn khối mã nguồn cho bài kỹ thuật hoặc danh sách nguyên liệu cho công thức nấu ăn.

### Danh sách kiểm tra / Nguyên liệu

- [ ] Chuẩn bị dữ liệu đầu vào
- [ ] Kiểm thử trên nhánh \`gh-pages\`

\`\`\`typescript
function helloCurveCode(topic: string) {
  return \`Xin chào từ \${topic}\`;
}
\`\`\`

> Mẹo: Nhấn nút "Tải tệp .md" để lưu ngay thành file Markdown kèm YAML frontmatter sẵn sàng commit lên GitHub.`;

export function MarkdownComposerModal({
  isOpen,
  defaultAuthorName = 'CurveCode',
  onClose,
  onPublishDraft,
}: MarkdownComposerModalProps) {
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [category, setCategory] = useState<'computer-science' | 'cooking'>(
    'computer-science',
  );
  const [excerpt, setExcerpt] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [tagsInput, setTagsInput] = useState('Markdown, Ghi chú');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [content, setContent] = useState(DEFAULT_TEMPLATE);
  const [showOnOverview, setShowOnOverview] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [publishing, setPublishing] = useState(false);

  // Quick image insert popover state
  const [showImageBar, setShowImageBar] = useState(false);
  const [insertImgUrl, setInsertImgUrl] = useState('');
  const [insertImgAlt, setInsertImgAlt] = useState('Ảnh minh hoạ');
  const [resolvingInsertImg, setResolvingInsertImg] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAuthorName((prev) => prev || defaultAuthorName);
    }
  }, [isOpen, defaultAuthorName]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const insertSnippet = (snippet: string) => {
    setContent((prev) => `${prev}\n\n${snippet}`);
  };

  const handleInsertImage = async () => {
    const raw = insertImgUrl.trim();
    if (!raw) return;
    let finalUrl = raw;
    if (isGooglePhotosShareUrl(raw)) {
      setResolvingInsertImg(true);
      const res = await resolveGooglePhotosImageUrl(raw);
      setResolvingInsertImg(false);
      if (res.resolved && res.imageUrl) {
        finalUrl = res.imageUrl;
      }
    }
    const alt = insertImgAlt.trim() || 'Ảnh minh hoạ';
    insertSnippet(`![${alt}](${finalUrl})`);
    setInsertImgUrl('');
    setShowImageBar(false);
  };

  const buildPostObject = (
    overrideCoverImage?: string,
    overrideContent?: string,
  ): BlogPost | null => {
    if (!title.trim()) {
      setErrorMessage('Vui lòng nhập tiêu đề bài viết trước khi lưu hoặc tải.');
      return null;
    }
    setErrorMessage('');

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const parsedYt = extractYoutubeId(youtubeInput);
    const body = overrideContent ?? content;
    const wordCount = body.trim().split(/\s+/).length;
    const minutes = Math.max(1, Math.round(wordCount / 180));
    const finalCover = (overrideCoverImage ?? coverImage).trim();

    return {
      id: `draft-${Date.now()}`,
      slug: slugifyVietnamese(title) || `bai-viet-${Date.now()}`,
      title: title.trim(),
      excerpt:
        excerpt.trim() ||
        'Bài viết nháp soạn trực tiếp bằng trình soạn thảo Markdown của CurveCode.',
      category,
      categoryLabel:
        category === 'computer-science'
          ? 'Kiến thức máy tính'
          : 'Công thức nấu ăn',
      publishedAt: new Date().toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
      readingTime: `${minutes} phút đọc`,
      coverImage: finalCover || undefined,
      youtubeId: parsedYt ?? undefined,
      tags: tags.length > 0 ? tags : ['Markdown'],
      content: body,
      showOnOverview,
      authorName: authorName.trim() || defaultAuthorName,
      isUserCreated: true,
    };
  };

  const handleDownload = () => {
    const post = buildPostObject();
    if (!post) return;
    downloadPostAsMarkdown(post);
  };

  const handlePublish = async () => {
    if (!title.trim()) {
      setErrorMessage('Vui lòng nhập tiêu đề bài viết trước khi lưu hoặc tải.');
      return;
    }
    setPublishing(true);
    setErrorMessage('');
    try {
      let nextCover = coverImage.trim();
      if (isGooglePhotosShareUrl(nextCover)) {
        const res = await resolveGooglePhotosImageUrl(nextCover);
        if (res.resolved && res.imageUrl) {
          nextCover = res.imageUrl;
        }
      }
      const mdResolved = await resolveGooglePhotosLinksInMarkdown(content);
      const post = buildPostObject(nextCover, mdResolved.content);
      if (!post) return;
      await onPublishDraft(post);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể lưu bài viết.',
      );
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6 backdrop-blur-xs dark:bg-black/75"
      onClick={onClose}
    >
      <div
        className="flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-[#14171B]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <div>
            <h2
              id="composer-modal-title"
              className="font-display text-lg font-bold text-[#111315] dark:text-zinc-100"
            >
              Trình soạn thảo bài viết Markdown (.md)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Xem trước trực tiếp, hỗ trợ nhúng link chia sẻ Google Photos, sơ đồ Mermaid và tải tệp .md chuẩn YAML Frontmatter.
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng trình soạn thảo"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 cursor-pointer hover:bg-zinc-100 hover:text-[#111315] dark:text-zinc-400 dark:hover:bg-[#1B1F24] dark:hover:text-zinc-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Metadata Bar */}
        <div className="grid grid-cols-1 gap-3 border-b border-zinc-200 bg-zinc-50 px-6 py-4 md:grid-cols-12 dark:border-zinc-800 dark:bg-[#0F1216]">
          <div className="md:col-span-5">
            <label
              htmlFor="md-title"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Tiêu đề bài viết
            </label>
            <input
              id="md-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Tìm hiểu Memory Leak trong JavaScript"
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="md-category"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Chuyên mục
            </label>
            <select
              id="md-category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as 'computer-science' | 'cooking')
              }
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
            >
              <option value="computer-science">Kiến thức máy tính</option>
              <option value="cooking">Công thức nấu ăn</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="md-cover"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Ảnh bìa (URL hoặc link Google Photos)
            </label>
            <input
              id="md-cover"
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://photos.app.goo.gl/... hoặc URL ảnh"
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm font-mono text-[#111315] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="md-excerpt"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Mô tả ngắn
            </label>
            <input
              id="md-excerpt"
              type="text"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Tóm tắt ngắn gọn nội dung chính của bài viết..."
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="md-author"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Tác giả (Author)
            </label>
            <input
              id="md-author"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={defaultAuthorName}
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="md-youtube"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              YouTube (tuỳ chọn)
            </label>
            <input
              id="md-youtube"
              type="text"
              value={youtubeInput}
              onChange={(e) => setYoutubeInput(e.target.value)}
              placeholder="https://youtu.be/..."
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="md-tags"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Thẻ (ngăn cách bởi dấu phẩy)
            </label>
            <input
              id="md-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
            />
          </div>
        </div>

        {/* Split Editor & Preview */}
        <div className="grid min-h-0 flex-1 grid-cols-1 divide-y divide-zinc-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0 dark:divide-zinc-800">
          {/* Left Editor */}
          <div className="flex min-h-0 flex-col">
            <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 bg-white px-4 py-2 text-xs dark:border-zinc-800 dark:bg-[#14171B]">
              <span className="font-medium text-zinc-500 dark:text-zinc-400">Chèn nhanh:</span>
              <button
                type="button"
                onClick={() => insertSnippet('## Tiêu đề mục mới\n\nNội dung...')}
                className="rounded border border-zinc-200 px-2 py-1 text-zinc-700 cursor-pointer hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
              >
                Tiêu đề H2
              </button>
              <button
                type="button"
                onClick={() => setShowImageBar((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2 py-1 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50 dark:border-zinc-700 dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>+ Ảnh</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  insertSnippet('```ts\nconsole.log("CurveCode");\n```')
                }
                className="rounded border border-zinc-200 px-2 py-1 text-zinc-700 cursor-pointer hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
              >
                Khối Code
              </button>
              <button
                type="button"
                onClick={() =>
                  insertSnippet(
                    '- [ ] Nguyên liệu 1 (100g)\n- [ ] Nguyên liệu 2 (2 thìa)',
                  )
                }
                className="rounded border border-zinc-200 px-2 py-1 text-zinc-700 cursor-pointer hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
              >
                Checklist nguyên liệu
              </button>
              <button
                type="button"
                onClick={() =>
                  insertSnippet(
                    '| Tiêu chí | Giá trị |\n| :--- | :--- |\n| Tốc độ | Nhanh |',
                  )
                }
                className="rounded border border-zinc-200 px-2 py-1 text-zinc-700 cursor-pointer hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
              >
                Bảng
              </button>
              <button
                type="button"
                onClick={() => insertSnippet(MERMAID_FLOWCHART_SNIPPET)}
                className="rounded border border-zinc-200 px-2 py-1 text-[#2563EB] cursor-pointer hover:bg-blue-50 dark:border-zinc-700 dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
              >
                Flowchart (Mermaid)
              </button>
              <button
                type="button"
                onClick={() => insertSnippet(MERMAID_SEQUENCE_SNIPPET)}
                className="rounded border border-zinc-200 px-2 py-1 text-[#2563EB] cursor-pointer hover:bg-blue-50 dark:border-zinc-700 dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
              >
                Sequence (Mermaid)
              </button>
            </div>

            {showImageBar && (
              <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 dark:border-zinc-800 dark:bg-[#0F1216]">
                <input
                  type="text"
                  value={insertImgUrl}
                  onChange={(e) => setInsertImgUrl(e.target.value)}
                  placeholder="Dán link Google Photos (photos.app.goo.gl/...) hoặc URL ảnh"
                  className="h-9 min-w-[220px] flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-mono text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100"
                />
                <input
                  type="text"
                  value={insertImgAlt}
                  onChange={(e) => setInsertImgAlt(e.target.value)}
                  placeholder="Chú thích ảnh"
                  className="h-9 w-36 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100"
                />
                <button
                  type="button"
                  disabled={resolvingInsertImg || !insertImgUrl.trim()}
                  onClick={handleInsertImage}
                  className="h-9 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white cursor-pointer hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {resolvingInsertImg ? 'Đang lấy ảnh...' : 'Chèn vào bài'}
                </button>
              </div>
            )}

            <textarea
              aria-label="Nội dung Markdown"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="h-full w-full flex-1 resize-none bg-[#FAFAFA] p-5 font-mono text-sm leading-relaxed text-[#111315] focus:outline-none dark:bg-[#0B0D0F] dark:text-zinc-100"
            />
          </div>

          {/* Right Live Preview */}
          <div className="min-h-0 overflow-y-auto bg-white p-6 dark:bg-[#14171B]">
            <div className="mb-4 text-xs font-medium text-zinc-400 dark:text-zinc-500">
              Xem trước kết quả hiển thị
            </div>
            <h3 className="font-display text-2xl font-bold text-[#111315] dark:text-zinc-100">
              {title.trim() || 'Tiêu đề bài viết xem trước'}
            </h3>
            {coverImage.trim() && (
              <div className="my-4 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-[#1B1F24]">
                <ResolvedImage
                  src={coverImage.trim()}
                  alt="Ảnh bìa xem trước"
                  className="max-h-56 w-full object-cover"
                  fallbackClassName="h-44 rounded-none border-0"
                />
              </div>
            )}
            {extractYoutubeId(youtubeInput) && (
              <div className="my-4 aspect-video overflow-hidden rounded-xl bg-zinc-900">
                <iframe
                  title="Video xem trước"
                  src={`https://www.youtube-nocookie.com/embed/${extractYoutubeId(youtubeInput)}`}
                  className="h-full w-full border-0"
                />
              </div>
            )}
            <MarkdownRenderer content={content} className="mt-4" />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-6 py-4 dark:border-zinc-800 dark:bg-[#0F1216]">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer select-none dark:text-zinc-300">
              <input
                type="checkbox"
                checked={showOnOverview}
                onChange={(e) => setShowOnOverview(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-[#2563EB] focus:ring-[#2563EB] dark:border-zinc-600 dark:bg-[#1B1F24]"
              />
              <span>Hiển thị ở trang Tổng quan</span>
            </label>
            {errorMessage && (
              <div className="text-xs text-red-600 font-medium dark:text-red-400">
                {errorMessage}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-[#111315] cursor-pointer hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Tải tệp .md</span>
            </button>
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublish}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{publishing ? 'Đang lưu...' : 'Lưu & Xem trên Blog'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
