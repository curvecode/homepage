export type NavSection =
  | 'overview'
  | 'products'
  | 'blog'
  | 'media'
  | 'architecture'
  | 'admin';

export interface SiteProfileData {
  brand: string;
  ownerName: string;
  role: string;
  headline: string;
  bio: string;
  location: string;
  repoUrl: string;
  heroImage: string;
  githubUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
  contactEmail: string;
}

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
  published?: boolean;
  authorId?: string;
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
  published?: boolean;
  authorId?: string;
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
  published?: boolean;
  authorId?: string;
}

export interface VideoItem {
  id: string;
  youtubeId: string;
  title: string;
  category: string;
  duration: string;
  publishedAt: string;
  description: string;
  published?: boolean;
  authorId?: string;
}

export interface SocialLink {
  name: string;
  handle: string;
  url: string;
  platform: 'github' | 'youtube' | 'facebook' | 'email';
}
