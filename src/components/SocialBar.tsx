import { Facebook, Github, Mail, Youtube } from 'lucide-react';
import { SOCIAL_LINKS } from '../data/siteData';
import { SocialLink } from '../types';

function SocialIcon({ platform }: { platform: SocialLink['platform'] }) {
  switch (platform) {
    case 'github':
      return <Github className="h-4 w-4" aria-hidden="true" />;
    case 'youtube':
      return <Youtube className="h-4 w-4" aria-hidden="true" />;
    case 'facebook':
      return <Facebook className="h-4 w-4" aria-hidden="true" />;
    case 'email':
      return <Mail className="h-4 w-4" aria-hidden="true" />;
  }
}

export function SocialBar({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {SOCIAL_LINKS.map((item) => (
        <a
          key={item.platform}
          href={item.url}
          target={item.platform === 'email' ? undefined : '_blank'}
          rel={item.platform === 'email' ? undefined : 'noopener noreferrer'}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors duration-150 hover:border-zinc-400 hover:text-[#111315] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
            compact ? 'px-3 py-1.5 text-xs font-medium' : 'px-3.5 py-2 text-sm font-medium'
          }`}
        >
          <SocialIcon platform={item.platform} />
          <span className="whitespace-nowrap">{item.name}</span>
        </a>
      ))}
    </div>
  );
}
