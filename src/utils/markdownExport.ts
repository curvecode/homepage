import { BlogPost } from '../types';

export function slugifyVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function extractYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Direct 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (url.hostname.includes('youtube.com')) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }
      const parts = url.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
      if (embedIdx !== -1 && parts[embedIdx + 1]) {
        const candidate = parts[embedIdx + 1].slice(0, 11);
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function buildMarkdownDocument(post: {
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  authorName?: string;
  youtubeId?: string;
  content: string;
}): string {
  const today = new Date().toISOString().split('T')[0];
  const tagsYaml = post.tags.map((t) => `"${t}"`).join(', ');
  const frontmatterLines = [
    '---',
    `title: "${post.title.replace(/"/g, '\\"')}"`,
    ...(post.authorName?.trim()
      ? [`author: "${post.authorName.trim().replace(/"/g, '\\"')}"`]
      : []),
    `date: ${today}`,
    `category: "${post.category}"`,
    `description: "${post.excerpt.replace(/"/g, '\\"')}"`,
    `tags: [${tagsYaml}]`,
  ];

  if (post.youtubeId) {
    frontmatterLines.push(`youtubeId: "${post.youtubeId}"`);
  }

  frontmatterLines.push('---', '', post.content);
  return frontmatterLines.join('\n');
}

export function downloadPostAsMarkdown(post: BlogPost): void {
  const doc = buildMarkdownDocument({
    title: post.title,
    excerpt: post.excerpt,
    category: post.category,
    tags: post.tags,
    authorName: post.authorName,
    youtubeId: post.youtubeId,
    content: post.content,
  });

  const today = new Date().toISOString().split('T')[0];
  const filename = `${today}-${post.slug || slugifyVietnamese(post.title) || 'bai-viet'}.md`;
  const blob = new Blob([doc], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
