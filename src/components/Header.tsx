import { Menu, Moon, SlidersHorizontal, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { NavSection } from '../types';
import { useTheme } from '../utils/theme';

interface HeaderProps {
  brand: string;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'products', label: 'Sản phẩm' },
  { id: 'blog', label: 'Blog' },
  { id: 'media', label: 'Ảnh & Video' },
];

export function Header({
  brand,
  activeSection,
  onSelectSection,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  const handleNavigate = (section: NavSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-[#FAFAFA]/95 backdrop-blur-sm dark:border-zinc-800 dark:bg-[#0B0D0F]/90">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-4 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          className="font-display text-xl font-bold tracking-tight text-[#111315] dark:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
        >
          {brand}
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] ${
                  isActive
                    ? 'text-[#111315] dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#2563EB] dark:bg-[#60A5FA]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={(e) => toggleTheme(e)}
            aria-label={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            aria-pressed={isDark}
            title={isDark ? 'Chế độ sáng' : 'Chế độ tối'}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 cursor-pointer transition-colors duration-200 hover:border-zinc-300 hover:bg-zinc-100 hover:text-[#111315] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:border-zinc-800 dark:bg-[#14171B] dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-[#1B1F24] dark:hover:text-zinc-100"
          >
            <Sun
              aria-hidden="true"
              className={`h-4 w-4 transition-all duration-300 ease-out ${
                isDark
                  ? 'rotate-90 scale-0 opacity-0'
                  : 'rotate-0 scale-100 opacity-100 text-amber-500'
              }`}
            />
            <Moon
              aria-hidden="true"
              className={`absolute h-4 w-4 transition-all duration-300 ease-out ${
                isDark
                  ? 'rotate-0 scale-100 opacity-100 text-[#60A5FA]'
                  : '-rotate-90 scale-0 opacity-0'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('admin')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
              activeSection === 'admin'
                ? 'bg-[#2563EB] text-white dark:bg-[#2563EB]'
                : 'bg-[#111315] text-white hover:bg-[#2563EB] dark:bg-zinc-100 dark:text-[#111315] dark:hover:bg-[#60A5FA] dark:hover:text-[#0B0D0F]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Quản trị CMS</span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 md:hidden cursor-pointer hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-[#14171B]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="border-t border-zinc-200 bg-white px-4 py-3 md:hidden dark:border-zinc-800 dark:bg-[#14171B]"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 text-left text-sm font-medium cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-zinc-100 text-[#2563EB] dark:bg-[#1B1F24] dark:text-[#60A5FA]'
                      : 'text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-[#1B1F24]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="text-xs font-normal text-[#2563EB] dark:text-[#60A5FA]">
                      Đang xem
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
