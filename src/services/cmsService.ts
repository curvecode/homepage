import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  INITIAL_BLOG_POSTS,
  MOBILE_PHOTOS,
  PRODUCTS,
  PROFILE_INFO,
  SOCIAL_LINKS,
  YOUTUBE_VIDEOS,
} from '../data/siteData';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import {
  BlogPost,
  CollaboratorInvite,
  CollaboratorRole,
  CollaboratorStatus,
  PhotoItem,
  ProductItem,
  SiteProfileData,
  TimelineAction,
  TimelineEntityType,
  TimelineLogEntry,
  VideoItem,
} from '../types';
import { slugifyVietnamese } from '../utils/markdownExport';

export const DEFAULT_SITE_PROFILE: SiteProfileData = {
  brand: PROFILE_INFO.brand,
  ownerName: PROFILE_INFO.ownerName,
  role: PROFILE_INFO.role,
  headline: PROFILE_INFO.headline,
  bio: PROFILE_INFO.bio,
  location: PROFILE_INFO.location,
  repoUrl: PROFILE_INFO.repoUrl,
  heroImage: PROFILE_INFO.heroImage,
  githubUrl:
    SOCIAL_LINKS.find((s) => s.platform === 'github')?.url ||
    'https://github.com/curvecode',
  youtubeUrl:
    SOCIAL_LINKS.find((s) => s.platform === 'youtube')?.url ||
    'https://youtube.com/@curvecode',
  facebookUrl:
    SOCIAL_LINKS.find((s) => s.platform === 'facebook')?.url ||
    'https://facebook.com/curvecode',
  contactEmail: 'curvecode@gmail.com',
};

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function clampList(list: string[], maxItems: number, maxItemLen = 180): string[] {
  return list
    .map((item) => item.trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeDocId(rawId: string, fallbackPrefix: string): string {
  const cleaned = rawId
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

export interface MutationOptions {
  skipTimelineLog?: boolean;
  actorName?: string;
  itemTitle?: string;
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    return JSON.stringify(a ?? []) === JSON.stringify(b ?? []);
  }
  return (a ?? '') === (b ?? '');
}

function describeChangedFields(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  fieldLabels: Record<string, string>,
): string[] {
  const changed: string[] = [];
  for (const [key, label] of Object.entries(fieldLabels)) {
    if (!valuesEqual(before[key], after[key])) {
      changed.push(label);
    }
  }
  return changed;
}

function formatTimelineDate(date: Date): string {
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export async function recordTimelineEvent(
  input: {
    action: TimelineAction;
    entityType: TimelineEntityType;
    entityId: string;
    entityTitle: string;
    summary: string;
    published: boolean;
    actorName?: string;
  },
  throwOnError = false,
): Promise<TimelineLogEntry | null> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) return null;

  const logId = `tl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `timeline_logs/${logId}`;
  const actorName = clampStr(
    input.actorName ||
      currentUser.displayName ||
      currentUser.email.split('@')[0] ||
      'CurveCode',
    80,
  );
  const actorEmail = clampStr(currentUser.email.toLowerCase(), 160);
  const entityTitle = clampStr(input.entityTitle, 240) || 'Thay đổi nội dung';
  const summary = clampStr(input.summary, 600);
  const entityId = clampStr(input.entityId, 160);

  try {
    await setDoc(doc(db, 'timeline_logs', logId), {
      action: input.action,
      entityType: input.entityType,
      entityId,
      entityTitle,
      summary,
      published: input.published,
      actorUid: currentUser.uid,
      actorEmail,
      actorName,
      createdAt: serverTimestamp(),
    });
    const now = new Date();
    return {
      id: logId,
      action: input.action,
      entityType: input.entityType,
      entityId,
      entityTitle,
      summary,
      published: input.published,
      actorUid: currentUser.uid,
      actorEmail,
      actorName,
      createdAtMs: now.getTime(),
      createdAtFormatted: formatTimelineDate(now),
    };
  } catch (error) {
    if (throwOnError) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    console.warn('Timeline log skipped:', error);
    return null;
  }
}

export async function fetchTimelineLogs(
  maxItems = 100,
): Promise<TimelineLogEntry[]> {
  const path = 'timeline_logs';
  try {
    const snap = await getDocs(
      query(
        collection(db, 'timeline_logs'),
        orderBy('createdAt', 'desc'),
        limit(maxItems),
      ),
    );
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const dateObj =
        d.createdAt && typeof d.createdAt.toDate === 'function'
          ? (d.createdAt.toDate() as Date)
          : new Date();
      return {
        id: docSnap.id,
        action: d.action || 'update',
        entityType: d.entityType || 'site',
        entityId: d.entityId || '',
        entityTitle: d.entityTitle || 'Cập nhật nội dung',
        summary: d.summary || '',
        published: Boolean(d.published),
        actorUid: d.actorUid || '',
        actorEmail: d.actorEmail || '',
        actorName: d.actorName || 'CurveCode',
        createdAtMs: dateObj.getTime(),
        createdAtFormatted: formatTimelineDate(dateObj),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function removeTimelineLog(logId: string): Promise<void> {
  const path = `timeline_logs/${logId}`;
  try {
    await deleteDoc(doc(db, 'timeline_logs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSiteProfile(): Promise<SiteProfileData | null> {
  const path = 'site_config/profile';
  try {
    const snap = await getDoc(doc(db, 'site_config', 'profile'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      brand: d.brand || DEFAULT_SITE_PROFILE.brand,
      ownerName: d.ownerName || DEFAULT_SITE_PROFILE.ownerName,
      role: d.role || DEFAULT_SITE_PROFILE.role,
      headline: d.headline || DEFAULT_SITE_PROFILE.headline,
      bio: d.bio || DEFAULT_SITE_PROFILE.bio,
      location: d.location || DEFAULT_SITE_PROFILE.location,
      repoUrl: d.repoUrl || DEFAULT_SITE_PROFILE.repoUrl,
      heroImage: d.heroImage || DEFAULT_SITE_PROFILE.heroImage,
      githubUrl: d.githubUrl ?? DEFAULT_SITE_PROFILE.githubUrl,
      youtubeUrl: d.youtubeUrl ?? DEFAULT_SITE_PROFILE.youtubeUrl,
      facebookUrl: d.facebookUrl ?? DEFAULT_SITE_PROFILE.facebookUrl,
      contactEmail: d.contactEmail ?? DEFAULT_SITE_PROFILE.contactEmail,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteProfile(
  profile: SiteProfileData,
  uid: string,
  options?: MutationOptions,
): Promise<void> {
  const path = 'site_config/profile';
  const ref = doc(db, 'site_config', 'profile');
  const payload = {
    brand: clampStr(profile.brand, 60) || 'CurveCode',
    ownerName: clampStr(profile.ownerName, 80) || 'CurveCode',
    role: clampStr(profile.role, 120) || 'Kỹ sư phần mềm',
    headline: clampStr(profile.headline, 240) || DEFAULT_SITE_PROFILE.headline,
    bio: clampStr(profile.bio, 1000) || DEFAULT_SITE_PROFILE.bio,
    location: clampStr(profile.location, 100) || 'Việt Nam',
    repoUrl: clampStr(profile.repoUrl, 300) || DEFAULT_SITE_PROFILE.repoUrl,
    heroImage: clampStr(profile.heroImage, 1200) || DEFAULT_SITE_PROFILE.heroImage,
    githubUrl: clampStr(profile.githubUrl, 300),
    youtubeUrl: clampStr(profile.youtubeUrl, 300),
    facebookUrl: clampStr(profile.facebookUrl, 300),
    contactEmail: clampStr(profile.contactEmail, 160),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const prevData = existing.data();
      await updateDoc(ref, payload);
      if (!options?.skipTimelineLog) {
        const changed = describeChangedFields(prevData, payload, {
          brand: 'Tên thương hiệu',
          ownerName: 'Tên chủ sở hữu',
          role: 'Vai trò',
          headline: 'Tiêu đề Hero',
          bio: 'Giới thiệu bản thân',
          heroImage: 'Ảnh Hero',
          githubUrl: 'Link GitHub',
          youtubeUrl: 'Link YouTube',
          facebookUrl: 'Link Facebook',
          contactEmail: 'Email liên hệ',
        });
        await recordTimelineEvent({
          action: 'publish',
          entityType: 'profile',
          entityId: 'profile',
          entityTitle: 'Trang chủ & Mạng xã hội',
          summary:
            changed.length > 0
              ? `Xuất bản thay đổi: ${changed.join(', ')}.`
              : 'Đã lưu cấu hình trang chủ công khai.',
          published: true,
          actorName: options?.actorName,
        });
      }
    } else {
      await setDoc(ref, payload);
      if (!options?.skipTimelineLog) {
        await recordTimelineEvent({
          action: 'publish',
          entityType: 'profile',
          entityId: 'profile',
          entityTitle: 'Trang chủ & Mạng xã hội',
          summary: 'Khởi tạo và xuất bản cấu hình trang chủ lên Firestore.',
          published: true,
          actorName: options?.actorName,
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchProducts(
  includeDrafts: boolean,
): Promise<ProductItem[] | null> {
  const path = 'products';
  try {
    const colRef = collection(db, 'products');
    const q = includeDrafts
      ? query(colRef, limit(50))
      : query(colRef, where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: d.name,
        tagline: d.tagline,
        description: d.description,
        category: d.category,
        categoryLabel: d.categoryLabel,
        year: d.year,
        stack: Array.isArray(d.stack) ? d.stack : [],
        imageUrl: d.imageUrl || undefined,
        visualType: d.visualType || 'architecture',
        repoUrl: d.repoUrl,
        demoUrl: d.demoUrl || undefined,
        highlights: Array.isArray(d.highlights) ? d.highlights : [],
        published: d.published !== false,
        showOnOverview:
          typeof d.showOnOverview === 'boolean' ? d.showOnOverview : undefined,
        authorId: d.authorId,
        authorName:
          typeof d.authorName === 'string' && d.authorName.trim()
            ? d.authorName.trim()
            : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProduct(
  product: ProductItem,
  uid: string,
  isNew: boolean,
  options?: MutationOptions,
): Promise<string> {
  const docId = sanitizeDocId(product.id || product.name, 'product');
  const path = `products/${docId}`;
  const ref = doc(db, 'products', docId);
  const categoryLabelMap: Record<ProductItem['category'], string> = {
    devtools: 'Công cụ Dev',
    web: 'Web & Blog',
    utility: 'Tiện ích',
  };

  const baseFields: Record<string, unknown> = {
    name: clampStr(product.name, 120),
    tagline: clampStr(product.tagline, 280),
    description: clampStr(product.description, 2500),
    category: product.category,
    categoryLabel:
      clampStr(product.categoryLabel, 60) || categoryLabelMap[product.category],
    year: clampStr(product.year, 10) || '2026',
    stack: clampList(product.stack, 8, 40),
    visualType: product.visualType,
    repoUrl: clampStr(product.repoUrl, 300),
    highlights: clampList(product.highlights, 8, 240),
    published: product.published !== false,
    updatedAt: serverTimestamp(),
  };

  if (product.imageUrl?.trim()) {
    baseFields.imageUrl = clampStr(product.imageUrl, 1200);
  }
  if (product.demoUrl?.trim()) {
    baseFields.demoUrl = clampStr(product.demoUrl, 300);
  }
  if (typeof product.showOnOverview === 'boolean') {
    baseFields.showOnOverview = product.showOnOverview;
  }
  if (product.authorName !== undefined) {
    baseFields.authorName = clampStr(product.authorName, 80);
  }

  try {
    const existingSnap = isNew ? null : await getDoc(ref);
    const isPublishedNow = baseFields.published === true;
    if (isNew || !existingSnap?.exists()) {
      await setDoc(ref, {
        ...baseFields,
        authorId: uid,
        createdAt: serverTimestamp(),
      });
      if (!options?.skipTimelineLog) {
        await recordTimelineEvent({
          action: isPublishedNow ? 'publish' : 'create',
          entityType: 'product',
          entityId: docId,
          entityTitle: String(baseFields.name),
          summary: `${
            isPublishedNow ? 'Xuất bản sản phẩm mới' : 'Lưu bản nháp sản phẩm'
          } · Danh mục: ${String(baseFields.categoryLabel)} (${String(
            baseFields.year,
          )}) · Đường dẫn: /san-pham/${docId}`,
          published: isPublishedNow,
          actorName: options?.actorName || product.authorName,
        });
      }
    } else {
      const prevData = existingSnap.data();
      await updateDoc(ref, baseFields);
      if (!options?.skipTimelineLog) {
        const wasPublished = prevData.published !== false;
        const changed = describeChangedFields(prevData, baseFields, {
          name: 'Tên sản phẩm',
          tagline: 'Mô tả ngắn',
          description: 'Mô tả chi tiết',
          categoryLabel: 'Danh mục',
          year: 'Năm',
          stack: 'Công nghệ',
          repoUrl: 'Link GitHub',
          highlights: 'Điểm nổi bật',
          authorName: 'Tác giả',
          published: 'Trạng thái hiển thị',
          showOnOverview: 'Hiển thị ở Tổng quan',
        });
        const newlyPublished = !wasPublished && isPublishedNow;
        await recordTimelineEvent({
          action: newlyPublished ? 'publish' : 'update',
          entityType: 'product',
          entityId: docId,
          entityTitle: String(baseFields.name),
          summary: newlyPublished
            ? `Xuất bản sản phẩm lên trang công khai${
                changed.length > 0 ? ` (${changed.join(', ')})` : ''
              }.`
            : changed.length > 0
              ? `${
                  isPublishedNow ? 'Cập nhật sản phẩm công khai' : 'Cập nhật bản nháp'
                }: ${changed.join(', ')}.`
              : 'Đã lưu lại thay đổi sản phẩm.',
          published: isPublishedNow,
          actorName: options?.actorName || product.authorName,
        });
      }
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeProduct(
  id: string,
  options?: MutationOptions,
): Promise<void> {
  const path = `products/${id}`;
  try {
    let title = options?.itemTitle || id;
    if (!options?.itemTitle) {
      const snap = await getDoc(doc(db, 'products', id)).catch(() => null);
      if (snap?.exists() && snap.data().name) {
        title = String(snap.data().name);
      }
    }
    await deleteDoc(doc(db, 'products', id));
    if (!options?.skipTimelineLog) {
      await recordTimelineEvent({
        action: 'delete',
        entityType: 'product',
        entityId: id,
        entityTitle: title,
        summary: `Đã xoá sản phẩm (${id}) khỏi Firestore.`,
        published: false,
        actorName: options?.actorName,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPosts(
  includeDrafts: boolean,
): Promise<BlogPost[] | null> {
  const path = 'posts';
  try {
    const colRef = collection(db, 'posts');
    const q = includeDrafts
      ? query(colRef, limit(50))
      : query(colRef, where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        slug: d.slug || docSnap.id,
        title: d.title,
        excerpt: d.excerpt,
        category: d.category,
        categoryLabel: d.categoryLabel,
        publishedAt: d.publishedAt,
        readingTime: d.readingTime,
        coverImage: d.coverImage || undefined,
        youtubeId: d.youtubeId || undefined,
        tags: Array.isArray(d.tags) ? d.tags : [],
        content: d.content,
        published: d.published !== false,
        showOnOverview:
          typeof d.showOnOverview === 'boolean' ? d.showOnOverview : undefined,
        authorId: d.authorId,
        authorName:
          typeof d.authorName === 'string' && d.authorName.trim()
            ? d.authorName.trim()
            : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePost(
  post: BlogPost,
  uid: string,
  isNew: boolean,
  options?: MutationOptions,
): Promise<string> {
  const slug =
    (post.slug || slugifyVietnamese(post.title))
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 160) || `post-${Date.now()}`;
  const docId = sanitizeDocId(post.id || slug, 'post');
  const path = `posts/${docId}`;
  const ref = doc(db, 'posts', docId);

  const baseFields: Record<string, unknown> = {
    slug,
    title: clampStr(post.title, 240),
    excerpt: clampStr(post.excerpt, 600),
    category: post.category,
    categoryLabel:
      post.category === 'computer-science'
        ? 'Kiến thức máy tính'
        : 'Công thức nấu ăn',
    publishedAt: clampStr(post.publishedAt, 60) || 'Hôm nay',
    readingTime: clampStr(post.readingTime, 40) || '3 phút đọc',
    tags: clampList(post.tags, 10, 40),
    content: clampStr(post.content, 80000),
    published: post.published !== false,
    updatedAt: serverTimestamp(),
  };

  if (post.coverImage?.trim()) {
    baseFields.coverImage = clampStr(post.coverImage, 1200);
  }
  if (post.youtubeId?.trim()) {
    baseFields.youtubeId = clampStr(post.youtubeId, 32);
  }
  if (typeof post.showOnOverview === 'boolean') {
    baseFields.showOnOverview = post.showOnOverview;
  }
  if (post.authorName !== undefined) {
    baseFields.authorName = clampStr(post.authorName, 80);
  }

  try {
    const existingSnap = isNew ? null : await getDoc(ref);
    const isPublishedNow = baseFields.published === true;
    if (isNew || !existingSnap?.exists()) {
      await setDoc(ref, {
        ...baseFields,
        authorId: uid,
        createdAt: serverTimestamp(),
      });
      if (!options?.skipTimelineLog) {
        await recordTimelineEvent({
          action: isPublishedNow ? 'publish' : 'create',
          entityType: 'post',
          entityId: slug,
          entityTitle: String(baseFields.title),
          summary: `${
            isPublishedNow ? 'Xuất bản bài viết mới' : 'Lưu bản nháp bài viết'
          } · Chuyên mục: ${String(baseFields.categoryLabel)} · Đường dẫn: /blog/${slug}`,
          published: isPublishedNow,
          actorName: options?.actorName || post.authorName,
        });
      }
    } else {
      const prevData = existingSnap.data();
      await updateDoc(ref, baseFields);
      if (!options?.skipTimelineLog) {
        const wasPublished = prevData.published !== false;
        const changed = describeChangedFields(prevData, baseFields, {
          title: 'Tiêu đề',
          excerpt: 'Mô tả ngắn',
          categoryLabel: 'Chuyên mục',
          coverImage: 'Ảnh bìa',
          youtubeId: 'Video YouTube',
          tags: 'Thẻ',
          content: 'Nội dung Markdown',
          authorName: 'Tác giả',
          published: 'Trạng thái hiển thị',
          showOnOverview: 'Hiển thị ở Tổng quan',
        });
        const newlyPublished = !wasPublished && isPublishedNow;
        await recordTimelineEvent({
          action: newlyPublished ? 'publish' : 'update',
          entityType: 'post',
          entityId: slug,
          entityTitle: String(baseFields.title),
          summary: newlyPublished
            ? `Xuất bản bài viết từ bản nháp lên Blog${
                changed.length > 0 ? ` (${changed.join(', ')})` : ''
              }.`
            : changed.length > 0
              ? `${
                  isPublishedNow ? 'Cập nhật bài viết công khai' : 'Cập nhật bản nháp'
                }: ${changed.join(', ')}.`
              : 'Đã lưu lại thay đổi bài viết.',
          published: isPublishedNow,
          actorName: options?.actorName || post.authorName,
        });
      }
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removePost(
  id: string,
  options?: MutationOptions,
): Promise<void> {
  const path = `posts/${id}`;
  try {
    let title = options?.itemTitle || id;
    if (!options?.itemTitle) {
      const snap = await getDoc(doc(db, 'posts', id)).catch(() => null);
      if (snap?.exists() && snap.data().title) {
        title = String(snap.data().title);
      }
    }
    await deleteDoc(doc(db, 'posts', id));
    if (!options?.skipTimelineLog) {
      await recordTimelineEvent({
        action: 'delete',
        entityType: 'post',
        entityId: id,
        entityTitle: title,
        summary: `Đã xoá bài viết (${id}) khỏi Firestore.`,
        published: false,
        actorName: options?.actorName,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPhotos(
  includeDrafts: boolean,
): Promise<PhotoItem[] | null> {
  const path = 'photos';
  try {
    const colRef = collection(db, 'photos');
    const q = includeDrafts
      ? query(colRef, limit(50))
      : query(colRef, where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        title: d.title,
        location: d.location,
        capturedAt: d.capturedAt,
        device: d.device,
        focalLength: d.focalLength,
        aperture: d.aperture,
        shutter: d.shutter,
        iso: d.iso,
        imageUrl: d.imageUrl,
        aspect: d.aspect === 'portrait' ? 'portrait' : 'landscape',
        story: d.story,
        published: d.published !== false,
        showOnOverview:
          typeof d.showOnOverview === 'boolean' ? d.showOnOverview : undefined,
        authorId: d.authorId,
        authorName:
          typeof d.authorName === 'string' && d.authorName.trim()
            ? d.authorName.trim()
            : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePhoto(
  photo: PhotoItem,
  uid: string,
  isNew: boolean,
  options?: MutationOptions,
): Promise<string> {
  const docId = sanitizeDocId(photo.id || photo.title, 'photo');
  const path = `photos/${docId}`;
  const ref = doc(db, 'photos', docId);

  const baseFields: Record<string, unknown> = {
    title: clampStr(photo.title, 160) || 'Ảnh điện thoại',
    location: clampStr(photo.location, 140) || 'Việt Nam',
    capturedAt: clampStr(photo.capturedAt, 60) || 'Hôm nay',
    device: clampStr(photo.device, 120) || 'Điện thoại',
    focalLength: clampStr(photo.focalLength, 30) || '26mm',
    aperture: clampStr(photo.aperture, 30) || 'f/1.8',
    shutter: clampStr(photo.shutter, 30) || '1/120s',
    iso: clampStr(photo.iso, 30) || 'ISO 100',
    imageUrl: clampStr(photo.imageUrl, 1200),
    aspect: photo.aspect,
    story: clampStr(photo.story, 1200),
    published: photo.published !== false,
    updatedAt: serverTimestamp(),
  };

  if (typeof photo.showOnOverview === 'boolean') {
    baseFields.showOnOverview = photo.showOnOverview;
  }
  if (photo.authorName !== undefined) {
    baseFields.authorName = clampStr(photo.authorName, 80);
  }

  try {
    const existingSnap = isNew ? null : await getDoc(ref);
    const isPublishedNow = baseFields.published === true;
    if (isNew || !existingSnap?.exists()) {
      await setDoc(ref, {
        ...baseFields,
        authorId: uid,
        createdAt: serverTimestamp(),
      });
      if (!options?.skipTimelineLog) {
        await recordTimelineEvent({
          action: isPublishedNow ? 'publish' : 'create',
          entityType: 'photo',
          entityId: docId,
          entityTitle: String(baseFields.title),
          summary: `${
            isPublishedNow ? 'Đăng ảnh mới' : 'Lưu ảnh nháp'
          } · Địa điểm: ${String(baseFields.location)} (${String(
            baseFields.focalLength,
          )}, ${String(baseFields.aperture)})`,
          published: isPublishedNow,
          actorName: options?.actorName || photo.authorName,
        });
      }
    } else {
      const prevData = existingSnap.data();
      await updateDoc(ref, baseFields);
      if (!options?.skipTimelineLog) {
        const wasPublished = prevData.published !== false;
        const changed = describeChangedFields(prevData, baseFields, {
          title: 'Tiêu đề ảnh',
          location: 'Địa điểm',
          imageUrl: 'Đường dẫn ảnh',
          focalLength: 'Tiêu cự',
          aperture: 'Khẩu độ',
          iso: 'ISO',
          story: 'Câu chuyện ảnh',
          authorName: 'Tác giả',
          published: 'Trạng thái hiển thị',
          showOnOverview: 'Hiển thị ở Tổng quan',
        });
        const newlyPublished = !wasPublished && isPublishedNow;
        await recordTimelineEvent({
          action: newlyPublished ? 'publish' : 'update',
          entityType: 'photo',
          entityId: docId,
          entityTitle: String(baseFields.title),
          summary:
            changed.length > 0
              ? `${
                  isPublishedNow ? 'Cập nhật ảnh' : 'Cập nhật ảnh nháp'
                }: ${changed.join(', ')}.`
              : 'Đã lưu lại thông tin ảnh.',
          published: isPublishedNow,
          actorName: options?.actorName || photo.authorName,
        });
      }
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removePhoto(
  id: string,
  options?: MutationOptions,
): Promise<void> {
  const path = `photos/${id}`;
  try {
    let title = options?.itemTitle || id;
    if (!options?.itemTitle) {
      const snap = await getDoc(doc(db, 'photos', id)).catch(() => null);
      if (snap?.exists() && snap.data().title) {
        title = String(snap.data().title);
      }
    }
    await deleteDoc(doc(db, 'photos', id));
    if (!options?.skipTimelineLog) {
      await recordTimelineEvent({
        action: 'delete',
        entityType: 'photo',
        entityId: id,
        entityTitle: title,
        summary: `Đã xoá ảnh (${id}) khỏi thư viện.`,
        published: false,
        actorName: options?.actorName,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchVideos(
  includeDrafts: boolean,
): Promise<VideoItem[] | null> {
  const path = 'videos';
  try {
    const colRef = collection(db, 'videos');
    const q = includeDrafts
      ? query(colRef, limit(50))
      : query(colRef, where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        youtubeId: d.youtubeId,
        title: d.title,
        category: d.category,
        duration: d.duration,
        publishedAt: d.publishedAt,
        description: d.description,
        published: d.published !== false,
        showOnOverview:
          typeof d.showOnOverview === 'boolean' ? d.showOnOverview : undefined,
        authorId: d.authorId,
        authorName:
          typeof d.authorName === 'string' && d.authorName.trim()
            ? d.authorName.trim()
            : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveVideo(
  video: VideoItem,
  uid: string,
  isNew: boolean,
  options?: MutationOptions,
): Promise<string> {
  const docId = sanitizeDocId(video.id || video.youtubeId, 'video');
  const path = `videos/${docId}`;
  const ref = doc(db, 'videos', docId);

  const baseFields: Record<string, unknown> = {
    youtubeId: clampStr(video.youtubeId, 32),
    title: clampStr(video.title, 200) || 'Video YouTube',
    category: clampStr(video.category, 80) || 'Chung',
    duration: clampStr(video.duration, 20) || '00:00',
    publishedAt: clampStr(video.publishedAt, 60) || 'Hôm nay',
    description: clampStr(video.description, 1000),
    published: video.published !== false,
    updatedAt: serverTimestamp(),
  };

  if (typeof video.showOnOverview === 'boolean') {
    baseFields.showOnOverview = video.showOnOverview;
  }
  if (video.authorName !== undefined) {
    baseFields.authorName = clampStr(video.authorName, 80);
  }

  try {
    const existingSnap = isNew ? null : await getDoc(ref);
    const isPublishedNow = baseFields.published === true;
    if (isNew || !existingSnap?.exists()) {
      await setDoc(ref, {
        ...baseFields,
        authorId: uid,
        createdAt: serverTimestamp(),
      });
      if (!options?.skipTimelineLog) {
        await recordTimelineEvent({
          action: isPublishedNow ? 'publish' : 'create',
          entityType: 'video',
          entityId: docId,
          entityTitle: String(baseFields.title),
          summary: `${
            isPublishedNow ? 'Đăng video YouTube mới' : 'Lưu video nháp'
          } · Chuyên mục: ${String(baseFields.category)} (ID: ${String(
            baseFields.youtubeId,
          )})`,
          published: isPublishedNow,
          actorName: options?.actorName || video.authorName,
        });
      }
    } else {
      const prevData = existingSnap.data();
      await updateDoc(ref, baseFields);
      if (!options?.skipTimelineLog) {
        const wasPublished = prevData.published !== false;
        const changed = describeChangedFields(prevData, baseFields, {
          youtubeId: 'ID YouTube',
          title: 'Tiêu đề video',
          category: 'Chuyên mục',
          description: 'Mô tả ngắn',
          authorName: 'Tác giả',
          published: 'Trạng thái hiển thị',
          showOnOverview: 'Hiển thị ở Tổng quan',
        });
        const newlyPublished = !wasPublished && isPublishedNow;
        await recordTimelineEvent({
          action: newlyPublished ? 'publish' : 'update',
          entityType: 'video',
          entityId: docId,
          entityTitle: String(baseFields.title),
          summary:
            changed.length > 0
              ? `Cập nhật video: ${changed.join(', ')}.`
              : 'Đã lưu lại thông tin video.',
          published: isPublishedNow,
          actorName: options?.actorName || video.authorName,
        });
      }
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeVideo(
  id: string,
  options?: MutationOptions,
): Promise<void> {
  const path = `videos/${id}`;
  try {
    let title = options?.itemTitle || id;
    if (!options?.itemTitle) {
      const snap = await getDoc(doc(db, 'videos', id)).catch(() => null);
      if (snap?.exists() && snap.data().title) {
        title = String(snap.data().title);
      }
    }
    await deleteDoc(doc(db, 'videos', id));
    if (!options?.skipTimelineLog) {
      await recordTimelineEvent({
        action: 'delete',
        entityType: 'video',
        entityId: id,
        entityTitle: title,
        summary: `Đã xoá video (${id}) khỏi danh sách.`,
        published: false,
        actorName: options?.actorName,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function normalizeCollaboratorEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidCollaboratorEmail(email: string): boolean {
  const normalized = normalizeCollaboratorEmail(email);
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized);
}

export async function fetchMyCollaboratorAccess(
  email: string,
): Promise<CollaboratorInvite | null> {
  const normalized = normalizeCollaboratorEmail(email);
  if (!isValidCollaboratorEmail(normalized)) return null;
  const path = `collaborators/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'collaborators', normalized));
    if (!snap.exists()) return null;
    const d = snap.data();
    if (d.status !== 'active') return null;
    return {
      id: snap.id,
      email: d.email || snap.id,
      displayName: d.displayName || '',
      role: d.role === 'admin' ? 'admin' : 'editor',
      status: d.status === 'revoked' ? 'revoked' : 'active',
      invitedBy: d.invitedBy || '',
      invitedByEmail: d.invitedByEmail || '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchCollaborators(): Promise<CollaboratorInvite[]> {
  const path = 'collaborators';
  try {
    const snap = await getDocs(query(collection(db, 'collaborators'), limit(50)));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      let createdAtStr: string | undefined;
      if (d.createdAt && typeof d.createdAt.toDate === 'function') {
        createdAtStr = d.createdAt.toDate().toLocaleDateString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        });
      }
      return {
        id: docSnap.id,
        email: d.email || docSnap.id,
        displayName: d.displayName || '',
        role: d.role === 'admin' ? 'admin' : 'editor',
        status: d.status === 'revoked' ? 'revoked' : 'active',
        invitedBy: d.invitedBy || '',
        invitedByEmail: d.invitedByEmail || '',
        createdAt: createdAtStr,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCollaboratorInvite(
  input: {
    email: string;
    displayName?: string;
    role: CollaboratorRole;
    status?: CollaboratorStatus;
  },
  inviterUid: string,
  inviterEmail: string,
): Promise<CollaboratorInvite> {
  const normalized = normalizeCollaboratorEmail(input.email);
  if (!isValidCollaboratorEmail(normalized)) {
    throw new Error('Địa chỉ email cộng tác viên không hợp lệ.');
  }
  const path = `collaborators/${normalized}`;
  const ref = doc(db, 'collaborators', normalized);
  const displayName = clampStr(input.displayName, 80);
  const status: CollaboratorStatus = input.status ?? 'active';

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        displayName,
        role: input.role,
        status,
        updatedAt: serverTimestamp(),
      });
      await recordTimelineEvent({
        action: 'update',
        entityType: 'collaborator',
        entityId: normalized,
        entityTitle: displayName || normalized,
        summary: `Cập nhật quyền cộng tác viên (${normalized}): vai trò ${
          input.role === 'admin' ? 'Đồng quản trị' : 'Biên tập viên'
        }, trạng thái ${status === 'active' ? 'Đang hoạt động' : 'Tạm khoá'}.`,
        published: false,
      });
    } else {
      await setDoc(ref, {
        email: normalized,
        displayName,
        role: input.role,
        status,
        invitedBy: inviterUid,
        invitedByEmail: normalizeCollaboratorEmail(inviterEmail),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordTimelineEvent({
        action: 'create',
        entityType: 'collaborator',
        entityId: normalized,
        entityTitle: displayName || normalized,
        summary: `Mời cộng tác viên mới (${normalized}) với vai trò ${
          input.role === 'admin' ? 'Đồng quản trị' : 'Biên tập viên'
        }.`,
        published: false,
      });
    }

    return {
      id: normalized,
      email: normalized,
      displayName,
      role: input.role,
      status,
      invitedBy: inviterUid,
      invitedByEmail: normalizeCollaboratorEmail(inviterEmail),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCollaboratorInvite(email: string): Promise<void> {
  const normalized = normalizeCollaboratorEmail(email);
  const path = `collaborators/${normalized}`;
  try {
    await deleteDoc(doc(db, 'collaborators', normalized));
    await recordTimelineEvent({
      action: 'delete',
      entityType: 'collaborator',
      entityId: normalized,
      entityTitle: normalized,
      summary: `Đã thu hồi và xoá quyền cộng tác viên của ${normalized}.`,
      published: false,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateOverviewVisibility(
  entityType: 'product' | 'post' | 'photo' | 'video',
  id: string,
  showOnOverview: boolean,
  itemTitle: string,
  options?: { skipTimelineLog?: boolean; actorName?: string },
): Promise<void> {
  const collectionMap = {
    product: 'products',
    post: 'posts',
    photo: 'photos',
    video: 'videos',
  } as const;
  const labelMap = {
    product: 'sản phẩm',
    post: 'bài viết',
    photo: 'ảnh',
    video: 'video',
  } as const;
  const col = collectionMap[entityType];
  const path = `${col}/${id}`;
  try {
    await updateDoc(doc(db, col, id), {
      showOnOverview,
      updatedAt: serverTimestamp(),
    });
    if (!options?.skipTimelineLog) {
      await recordTimelineEvent({
        action: 'update',
        entityType,
        entityId: id,
        entityTitle: itemTitle,
        summary: showOnOverview
          ? `Đã bật hiển thị ${labelMap[entityType]} trên trang Tổng quan.`
          : `Đã ẩn ${labelMap[entityType]} khỏi trang Tổng quan.`,
        published: true,
        actorName: options?.actorName,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedStarterContentToFirestore(
  uid: string,
  authorName = 'CurveCode',
): Promise<void> {
  await saveSiteProfile(DEFAULT_SITE_PROFILE, uid, { skipTimelineLog: true });

  for (let i = 0; i < PRODUCTS.length; i++) {
    await saveProduct(
      { ...PRODUCTS[i], published: true, showOnOverview: i < 2, authorName },
      uid,
      true,
      { skipTimelineLog: true },
    );
  }
  for (let i = 0; i < INITIAL_BLOG_POSTS.length; i++) {
    await savePost(
      {
        ...INITIAL_BLOG_POSTS[i],
        published: true,
        showOnOverview: i < 3,
        authorName,
      },
      uid,
      true,
      { skipTimelineLog: true },
    );
  }
  for (let i = 0; i < MOBILE_PHOTOS.length; i++) {
    await savePhoto(
      {
        ...MOBILE_PHOTOS[i],
        published: true,
        showOnOverview: i < 3,
        authorName,
      },
      uid,
      true,
      { skipTimelineLog: true },
    );
  }
  for (let i = 0; i < YOUTUBE_VIDEOS.length; i++) {
    await saveVideo(
      {
        ...YOUTUBE_VIDEOS[i],
        published: true,
        showOnOverview: i < 1,
        authorName,
      },
      uid,
      true,
      { skipTimelineLog: true },
    );
  }

  await recordTimelineEvent({
    action: 'sync',
    entityType: 'site',
    entityId: 'starter-seed',
    entityTitle: 'Đồng bộ dữ liệu mẫu lên Firestore',
    summary: `Đã xuất bản và đồng bộ ${PRODUCTS.length} sản phẩm, ${INITIAL_BLOG_POSTS.length} bài viết, ${MOBILE_PHOTOS.length} ảnh và ${YOUTUBE_VIDEOS.length} video lên Cloud.`,
    published: true,
    actorName: authorName,
  });
}
