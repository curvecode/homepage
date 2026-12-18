import { NavSection, SiteProfileData } from '../types';
import { SocialBar } from './SocialBar';

interface FooterProps {
  profile: SiteProfileData;
  onNavigate: (section: NavSection) => void;
}

export function Footer({ profile, onNavigate }: FooterProps) {
  const handleJump = (section: NavSection) => {
    onNavigate(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-16 border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#14171B]">
      <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center">
        <div className="space-y-2">
          <div className="font-display text-lg font-bold text-[#111315] dark:text-zinc-100">
            {profile.brand}
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Trang cá nhân tĩnh thiết kế cho{' '}
            <a
              href={profile.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-700 underline underline-offset-4 hover:text-[#2563EB] dark:text-zinc-300 dark:hover:text-[#60A5FA]"
            >
              curvecode.github.io
            </a>
            . Quản trị nội dung qua Firebase CMS.
          </p>
        </div>

        <div className="flex flex-col gap-4 md:items-end">
          <div className="flex flex-wrap items-center gap-5 text-sm text-zinc-600 dark:text-zinc-400">
            <button
              type="button"
              onClick={() => handleJump('overview')}
              className="cursor-pointer hover:text-[#111315] dark:hover:text-zinc-100"
            >
              Tổng quan
            </button>
            <button
              type="button"
              onClick={() => handleJump('products')}
              className="cursor-pointer hover:text-[#111315] dark:hover:text-zinc-100"
            >
              Sản phẩm
            </button>
            <button
              type="button"
              onClick={() => handleJump('blog')}
              className="cursor-pointer hover:text-[#111315] dark:hover:text-zinc-100"
            >
              Blog Markdown
            </button>
            <button
              type="button"
              onClick={() => handleJump('media')}
              className="cursor-pointer hover:text-[#111315] dark:hover:text-zinc-100"
            >
              Ảnh & Video
            </button>
          </div>
          <SocialBar profile={profile} compact />
        </div>
      </div>
    </footer>
  );
}
