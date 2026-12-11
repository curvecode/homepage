export type NavSection = 'overview' | 'products' | 'blog' | 'media' | 'architecture';

export type ProductCategory = 'all' | 'devtools' | 'web' | 'utility';

export interface ProductItem {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  year: string;
  stack: string[];
  imageUrl?: string;
  visualType: 'image' | 'architecture' | 'keyboard' | 'camera';
  repoUrl: string;
  demoUrl?: string;
  highlights: string[];
}

export type BlogCategory = 'all' | 'computer-science' | 'cooking';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: Exclude<BlogCategory, 'all'>;
  categoryLabel: string;
  publishedAt: string;
  readingTime: string;
  coverImage?: string;
  youtubeId?: string;
  tags: string[];
  content: string;
  isUserCreated?: boolean;
}

export interface PhotoItem {
  id: string;
  title: string;
  location: string;
  capturedAt: string;
  device: string;
  focalLength: string;
  aperture: string;
  shutter: string;
  iso: string;
  imageUrl: string;
  aspect: 'portrait' | 'landscape';
  story: string;
}

export interface VideoItem {
  id: string;
  youtubeId: string;
  title: string;
  category: string;
  duration: string;
  publishedAt: string;
  description: string;
}

export interface SocialLink {
  name: string;
  handle: string;
  url: string;
  platform: 'github' | 'youtube' | 'facebook' | 'email';
}
