import { PROFILE_INFO } from '../data/siteData';
import { NavSection } from '../types';
import { SocialBar } from './SocialBar';

interface FooterProps {
  onNavigate: (section: NavSection) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const handleJump = (section: NavSection) => {
    onNavigate(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-16 border-t border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center">
        <div className="space-y-2">
          <div className="font-display text-lg font-bold text-[#111315]">
            {PROFILE_INFO.brand}
          </div>
          <p className="text-sm text-zinc-500">
            Trang cá nhân tĩnh thiết kế cho{' '}
            <a
              href={PROFILE_INFO.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-700 underline underline-offset-4 hover:text-[#2563EB]"
            >
              curvecode.github.io
            </a>
            . Xây dựng bằng React, Tailwind CSS và Markdown.
          </p>
        </div>

        <div className="flex flex-col gap-4 md:items-end">
          <div className="flex flex-wrap items-center gap-5 text-sm text-zinc-600">
            <button
              type="button"
              onClick={() => handleJump('overview')}
              className="cursor-pointer hover:text-[#111315]"
            >
              Tổng quan
            </button>
            <button
              type="button"
              onClick={() => handleJump('products')}
              className="cursor-pointer hover:text-[#111315]"
            >
              Sản phẩm
            </button>
            <button
              type="button"
              onClick={() => handleJump('blog')}
              className="cursor-pointer hover:text-[#111315]"
            >
              Blog Markdown
            </button>
            <button
              type="button"
              onClick={() => handleJump('media')}
              className="cursor-pointer hover:text-[#111315]"
            >
              Ảnh & Video
            </button>
            <button
              type="button"
              onClick={() => handleJump('architecture')}
              className="cursor-pointer hover:text-[#111315]"
            >
              Kiến trúc GH Pages
            </button>
          </div>
          <SocialBar compact />
        </div>
      </div>
    </footer>
  );
}
