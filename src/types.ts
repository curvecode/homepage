export type NavSection =
  | 'overview'
  | 'products'
  | 'blog'
  | 'media'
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
  showOnOverview?: boolean;
  authorId?: string;
  authorName?: string;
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
  showOnOverview?: boolean;
  authorId?: string;
  authorName?: string;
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
  showOnOverview?: boolean;
  authorId?: string;
  authorName?: string;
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
  showOnOverview?: boolean;
  authorId?: string;
  authorName?: string;
}

export type CollaboratorRole = 'editor' | 'admin';
export type CmsRole = 'owner' | CollaboratorRole;
export type CollaboratorStatus = 'active' | 'revoked';

export interface CollaboratorInvite {
  id: string;
  email: string;
  displayName: string;
  role: CollaboratorRole;
  status: CollaboratorStatus;
  invitedBy: string;
  invitedByEmail: string;
  createdAt?: string;
}

export type TimelineAction =
  | 'publish'
  | 'create'
  | 'update'
  | 'delete'
  | 'sync'
  | 'note';

export type TimelineEntityType =
  | 'post'
  | 'product'
  | 'photo'
  | 'video'
  | 'profile'
  | 'collaborator'
  | 'site';

export interface TimelineLogEntry {
  id: string;
  action: TimelineAction;
  entityType: TimelineEntityType;
  entityId: string;
  entityTitle: string;
  summary: string;
  published: boolean;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  createdAtMs: number;
  createdAtFormatted: string;
}

export interface SocialLink {
  name: string;
  handle: string;
  url: string;
  platform: 'github' | 'youtube' | 'facebook' | 'email';
}
