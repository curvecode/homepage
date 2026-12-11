import { Check, Copy, ExternalLink, FolderTree, Terminal } from 'lucide-react';
import { useState } from 'react';
import { PROFILE_INFO } from '../data/siteData';

const GITHUB_ACTION_YAML = `name: Deploy CurveCode to gh-pages

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: "npm"

      - name: Install dependencies & Build static site
        run: |
          npm ci
          npm run build

      - name: Publish dist/ to gh-pages branch
        uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: \${{ secrets.GITHUB_TOKEN }}
          publish_branch: gh-pages
          publish_dir: ./dist`;

const FOLDER_BLUEPRINT = `curvecode.github.io/
├── .github/
│   └── workflows/
│       └── deploy.yml          # Tự động build & đẩy ra nhánh gh-pages
├── src/
│   ├── content/
│   │   ├── tech/               # Bài viết Markdown Kiến thức máy tính (.md)
│   │   ├── recipes/            # Bài viết Markdown Công thức nấu ăn (.md)
│   │   └── products.json       # Danh sách sản phẩm phần mềm của bạn
│   ├── components/             # Giao diện React / Astro Islands
│   └── pages/                  # Trang Tổng quan, Blog, Ảnh & Video
├── public/
│   └── photos/                 # Ảnh điện thoại đã nén WebP + xoá GPS
└── package.json`;

export function ArchitectureGuideView() {
  const [copiedYaml, setCopiedYaml] = useState(false);

  const handleCopyYaml = async () => {
    try {
      await navigator.clipboard.writeText(GITHUB_ACTION_YAML);
      setCopiedYaml(true);
      setTimeout(() => setCopiedYaml(false), 2000);
    } catch {
      setCopiedYaml(false);
    }
  };

  return (
    <div className="space-y-14 py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-8 md:flex-row md:items-end">
        <div className="max-w-3xl space-y-2">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111315] sm:text-4xl">
            Lộ trình nâng cấp curvecode.github.io từ Jekyll
          </h1>
          <p className="text-base text-zinc-600">
            Bản thiết kế kiến trúc thực tế giúp bạn thay thế Jekyll trên nhánh{' '}
            <code className="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-xs text-[#111315]">
              gh-pages
            </code>{' '}
            bằng công nghệ hiện đại hơn, vẫn giữ nguyên thói quen viết bài Markdown và chạy miễn phí 100% trên GitHub Pages.
          </p>
        </div>

        <a
          href={PROFILE_INFO.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-[#111315] whitespace-nowrap shrink-0 hover:bg-zinc-50"
        >
          <span>Mở Repo hiện tại</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      {/* Stack Comparison Matrix */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#111315]">
          1. Chọn nền tảng phù hợp nhất thay thế Jekyll
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
              <tr>
                <th className="px-5 py-3.5">Tiêu chí</th>
                <th className="px-5 py-3.5 text-[#2563EB]">
                  Astro + Tailwind + React (Đề xuất #1)
                </th>
                <th className="px-5 py-3.5">
                  Vite + React SPA (Đang chạy ở đây)
                </th>
                <th className="px-5 py-3.5">Jekyll + Ruby (Hiện tại)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-zinc-700">
              <tr>
                <td className="px-5 py-4 font-medium text-[#111315]">
                  Viết Blog Markdown
                </td>
                <td className="px-5 py-4">
                  Content Collections kiểm tra kiểu Frontmatter tự động, hỗ trợ MDX.
                </td>
                <td className="px-5 py-4">
                  Render trực tiếp bằng react-markdown hoặc import file .md qua Vite.
                </td>
                <td className="px-5 py-4">
                  Hỗ trợ tốt qua thư mục _posts/ nhưng ít tuỳ biến component.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-medium text-[#111315]">
                  Tối ưu SEO & tốc độ tải
                </td>
                <td className="px-5 py-4">
                  Sinh HTML tĩnh thuần (0 KB JS mặc định), SEO tối đa cho bài viết.
                </td>
                <td className="px-5 py-4">
                  Trải nghiệm chuyển trang tức thì như ứng dụng, dễ làm công cụ tương tác.
                </td>
                <td className="px-5 py-4">
                  HTML tĩnh nhưng thiếu công cụ nén ảnh WebP & bundler JS hiện đại.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-medium text-[#111315]">
                  Môi trường cài đặt
                </td>
                <td className="px-5 py-4">
                  Node.js thuần, không còn lỗi xung đột Ruby Gem / Bundler.
                </td>
                <td className="px-5 py-4">
                  Node.js thuần, build ra thư mục dist/ trong dưới 2 giây.
                </td>
                <td className="px-5 py-4">
                  Phụ thuộc phiên bản Ruby & gem native khi chạy local.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-medium text-[#111315]">
                  Chạy trên GitHub Pages
                </td>
                <td className="px-5 py-4 font-medium text-[#111315]">
                  Chạy 100% tĩnh trên nhánh gh-pages qua GitHub Actions.
                </td>
                <td className="px-5 py-4 font-medium text-[#111315]">
                  Chạy 100% tĩnh trên nhánh gh-pages qua GitHub Actions.
                </td>
                <td className="px-5 py-4">Build mặc định của GitHub Pages.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Folder Structure & GitHub Actions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111315]">
              <FolderTree className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              <span>2. Cấu trúc thư mục gợi ý</span>
            </div>
            <p className="text-sm leading-relaxed text-zinc-600">
              Giữ mã nguồn sạch ở nhánh{' '}
              <code className="font-mono text-xs text-[#111315]">main</code>,
              tách riêng bài viết Kiến thức máy tính và Công thức nấu ăn thành từng thư mục Markdown dễ quản lý.
            </p>
            <pre className="overflow-x-auto rounded-xl bg-[#111315] p-4 font-mono text-xs leading-relaxed text-zinc-200">
              {FOLDER_BLUEPRINT}
            </pre>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111315]">
                <Terminal className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                <span>3. Tự động đẩy build ra nhánh gh-pages</span>
              </div>
              <button
                type="button"
                onClick={handleCopyYaml}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50"
              >
                {copiedYaml ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[#2563EB]"
                      aria-hidden="true"
                    />
                    <span>Đã sao chép deploy.yml</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sao chép deploy.yml</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-sm leading-relaxed text-zinc-600">
              Lưu tệp dưới đây vào{' '}
              <code className="font-mono text-xs text-[#111315]">
                .github/workflows/deploy.yml
              </code>
              . Mỗi lần bạn push bài viết Markdown mới lên nhánh{' '}
              <code className="font-mono text-xs text-[#111315]">main</code>, GitHub sẽ tự build và cập nhật trang web trên nhánh{' '}
              <code className="font-mono text-xs text-[#111315]">gh-pages</code>.
            </p>
            <pre className="overflow-x-auto rounded-xl bg-[#111315] p-4 font-mono text-xs leading-relaxed text-zinc-200">
              {GITHUB_ACTION_YAML}
            </pre>
          </div>
        </div>
      </section>

      {/* Media & CMS Workflow Recommendations */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-2">
          <h3 className="font-display text-lg font-semibold text-[#111315]">
            Quản lý ảnh điện thoại
          </h3>
          <p className="text-sm leading-relaxed text-zinc-600">
            Chuyển ảnh sang định dạng WebP (chiều ngang tối đa 1600px, dung lượng ~150–250KB) và xoá toạ độ GPS trước khi commit. Nếu thư viện ảnh lên hàng trăm tấm, bạn có thể lưu ảnh miễn phí trên Cloudflare R2 (10GB free) để repo Git luôn gọn.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-2">
          <h3 className="font-display text-lg font-semibold text-[#111315]">
            Nhúng Video YouTube nhẹ
          </h3>
          <p className="text-sm leading-relaxed text-zinc-600">
            Không đặt file MP4 trực tiếp vào GitHub. Dùng thẻ iframe với tên miền{' '}
            <code className="font-mono text-xs">youtube-nocookie.com</code> kèm thuộc tính{' '}
            <code className="font-mono text-xs">loading="lazy"</code> hoặc chỉ tải iframe khi người đọc bấm nút Phát để đạt điểm hiệu năng tối đa.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-2">
          <h3 className="font-display text-lg font-semibold text-[#111315]">
            Đăng bài Markdown nhanh
          </h3>
          <p className="text-sm leading-relaxed text-zinc-600">
            Bạn có thể viết bài trực tiếp bằng nút <strong>Soạn bài .md</strong> trên thanh điều hướng, tải về tệp <code className="font-mono text-xs">.md</code> hoặc gắn thêm Decap CMS / GitHub Web Editor (phím dấu chấm <code className="font-mono text-xs">.</code> trên repo) để sửa và xuất bản ngay trên trình duyệt.
          </p>
        </div>
      </section>
    </div>
  );
}
