import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  FolderTree,
  GitBranch,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { useState } from 'react';
import { FIREBASE_PROJECT_ID, PROFILE_INFO } from '../firebase-config-helpers';

const ACTIONS_PAGES_YAML = `name: Deploy CurveCode to GitHub Pages

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
      - id: pages
        uses: actions/configure-pages@v5
      - run: npm install --legacy-peer-deps
      - env:
          VITE_BASE_PATH: \${{ steps.pages.outputs.base_path }}/
        run: npm run build
      - run: touch dist/.nojekyll
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist
  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4`;

const BACKUP_GIT_COMMANDS = `# 1. Tạo nhánh sao lưu toàn bộ code Jekyll hiện tại trên gh-pages
git fetch origin
git checkout -b backup-jekyll origin/gh-pages
git push -u origin backup-jekyll

# 2. Đưa mã nguồn mới (React + Vite + Firebase) lên nhánh main
git checkout -b main
git add .
git commit -m "feat: upgrade curvecode.github.io with React, Markdown & Firebase CMS"
git push -u origin main`;

export function ArchitectureGuideView() {
  const [copiedYaml, setCopiedYaml] = useState(false);
  const [copiedGit, setCopiedGit] = useState(false);

  const handleCopy = async (text: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch {
      setter(false);
    }
  };

  return (
    <div className="space-y-12 py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-8 md:flex-row md:items-end">
        <div className="max-w-3xl space-y-2">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111315] sm:text-4xl">
            Deploy lên curvecode.github.io không xung đột Jekyll
          </h1>
          <p className="text-base text-zinc-600">
            Repo hiện tại đang chạy Jekyll trên nhánh{' '}
            <code className="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-xs text-[#111315]">
              gh-pages
            </code>
            . Dưới đây là quy trình an toàn để đưa trang web mới này lên làm trang chủ chính thức mà vẫn giữ nguyên bản sao lưu Jekyll cũ.
          </p>
        </div>

        <a
          href={PROFILE_INFO.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-[#111315] whitespace-nowrap shrink-0 hover:bg-zinc-50"
        >
          <span>Mở Repo trên GitHub</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      {/* 3-Step Conflict-Free Migration Plan */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2563EB]">
            <GitBranch className="h-4 w-4" aria-hidden="true" />
            <span>Bước 1: Sao lưu nhánh gh-pages cũ</span>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600">
            Trước khi thay đổi bất cứ gì, tạo nhánh{' '}
            <code className="font-mono text-xs text-[#111315]">
              backup-jekyll
            </code>{' '}
            từ <code className="font-mono text-xs">origin/gh-pages</code>. Toàn bộ bài viết Markdown cũ trong{' '}
            <code className="font-mono text-xs">_posts/</code> sẽ được giữ an toàn tuyệt đối để bạn chuyển dần sang CMS mới.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2563EB]">
            <Terminal className="h-4 w-4" aria-hidden="true" />
            <span>Bước 2: Đổi Source sang GitHub Actions</span>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600">
            Vào <strong>Settings → Pages → Build and deployment → Source</strong> và đổi từ{' '}
            <em>Deploy from a branch (gh-pages)</em> sang{' '}
            <strong>GitHub Actions</strong>. Tệp{' '}
            <code className="font-mono text-xs">
              .github/workflows/deploy.yml
            </code>{' '}
            đã được tạo sẵn trong dự án này.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2563EB]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Bước 3: Mở quyền đăng nhập trên domain thật</span>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600">
            Vào Firebase Console của dự án{' '}
            <code className="font-mono text-xs text-[#111315]">
              {FIREBASE_PROJECT_ID}
            </code>{' '}
            → <strong>Authentication → Settings → Authorized domains</strong>, thêm{' '}
            <code className="font-mono text-xs text-[#111315]">
              curvecode.github.io
            </code>{' '}
            để nút đăng nhập Google trong Quản trị CMS hoạt động trên trang thật.
          </p>
        </div>
      </section>

      {/* Git Commands & Workflow YAML */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111315]">
                <FolderTree
                  className="h-4 w-4 text-[#2563EB]"
                  aria-hidden="true"
                />
                <span>Lệnh Git tách nhánh an toàn</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(BACKUP_GIT_COMMANDS, setCopiedGit)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50"
              >
                {copiedGit ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[#2563EB]"
                      aria-hidden="true"
                    />
                    <span>Đã chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sao chép lệnh</span>
                  </>
                )}
              </button>
            </div>

            <pre className="overflow-x-auto rounded-xl bg-[#111315] p-4 font-mono text-xs leading-relaxed text-zinc-200">
              {BACKUP_GIT_COMMANDS}
            </pre>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tránh xung đột nhánh cũ</span>
              </div>
              <p className="mt-1">
                Không chạy <code className="font-mono">git push origin main:gh-pages</code> đè trực tiếp trước khi tạo{' '}
                <code className="font-mono">backup-jekyll</code>. Dùng{' '}
                <strong>GitHub Actions Source</strong> giúp nhánh{' '}
                <code className="font-mono">main</code> và{' '}
                <code className="font-mono">gh-pages</code> tách biệt hoàn toàn.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111315]">
                <Terminal
                  className="h-4 w-4 text-[#2563EB]"
                  aria-hidden="true"
                />
                <span>
                  Tệp đã tạo sẵn: .github/workflows/deploy.yml
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(ACTIONS_PAGES_YAML, setCopiedYaml)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50"
              >
                {copiedYaml ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[#2563EB]"
                      aria-hidden="true"
                    />
                    <span>Đã chép YAML</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sao chép YAML</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-sm leading-relaxed text-zinc-600">
              Workflow này tự động cài đặt gói, build thư mục tĩnh{' '}
              <code className="font-mono text-xs text-[#111315]">dist/</code>,
              gắn tệp{' '}
              <code className="font-mono text-xs text-[#111315]">
                .nojekyll
              </code>{' '}
              để GitHub không chạy lại Jekyll và xuất bản thẳng lên{' '}
              <code className="font-mono text-xs text-[#111315]">
                https://curvecode.github.io
              </code>
              .
            </p>
            <pre className="overflow-x-auto rounded-xl bg-[#111315] p-4 font-mono text-xs leading-relaxed text-zinc-200">
              {ACTIONS_PAGES_YAML}
            </pre>
          </div>
        </div>
      </section>

      {/* How daily editing works with Firebase CMS */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-[#111315]">
          Cách sửa trang và đăng bài viết hằng ngày sau khi deploy
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 text-sm leading-relaxed text-zinc-600">
          <div className="space-y-1.5">
            <h3 className="font-semibold text-[#111315]">
              1. Sửa nội dung không cần đụng code (Firebase CMS)
            </h3>
            <p>
              Truy cập <strong>https://curvecode.github.io</strong>, bấm nút{' '}
              <strong>Quản trị CMS</strong> ở góc phải và đăng nhập bằng{' '}
              <code className="font-mono text-xs">curvecode@gmail.com</code>. Bạn có thể sửa lời giới thiệu, link Facebook/YouTube, đăng bài Markdown mới, thêm sản phẩm, ảnh và video ngay lập tức — dữ liệu lưu trên Firestore và hiển thị tức thì cho mọi người đọc.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-[#111315]">
              2. Khi muốn sửa giao diện hoặc bố cục trang
            </h3>
            <p>
              Chỉnh sửa mã nguồn React trên nhánh{' '}
              <code className="font-mono text-xs">main</code> (ví dụ đổi màu sắc, thêm mục mới trong{' '}
              <code className="font-mono text-xs">src/components/</code>), rồi{' '}
              <code className="font-mono text-xs">git push</code> lên nhánh{' '}
              <code className="font-mono text-xs">main</code>. GitHub Actions sẽ tự động build lại và cập nhật trang chủ trong khoảng 40 giây.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
