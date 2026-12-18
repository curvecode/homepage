import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  Check,
  Copy,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  Image as ImageIcon,
  LogIn,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ADMIN_EMAIL, auth, googleProvider } from '../firebase';
import {
  MERMAID_FLOWCHART_SNIPPET,
  MERMAID_SEQUENCE_SNIPPET,
} from '../utils/mermaidSnippets';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ResolvedImage } from './ResolvedImage';
import {
  fetchCollaborators,
  fetchTimelineLogs,
  isValidCollaboratorEmail,
  recordTimelineEvent,
  removeCollaboratorInvite,
  removePhoto,
  removePost,
  removeProduct,
  removeTimelineLog,
  removeVideo,
  saveCollaboratorInvite,
  savePhoto,
  savePost,
  saveProduct,
  saveSiteProfile,
  saveVideo,
  seedStarterContentToFirestore,
  updateOverviewVisibility,
} from '../services/cmsService';
import {
  BlogPost,
  CmsRole,
  CollaboratorInvite,
  CollaboratorRole,
  PhotoItem,
  ProductItem,
  SiteProfileData,
  TimelineAction,
  TimelineEntityType,
  TimelineLogEntry,
  VideoItem,
} from '../types';
import {
  downloadPostAsMarkdown,
  extractYoutubeId,
  slugifyVietnamese,
} from '../utils/markdownExport';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  isGooglePhotosShareUrl,
  resolveGooglePhotosImageUrl,
  resolveGooglePhotosLinksInMarkdown,
} from '../utils/googlePhotosResolver';
import { getOverviewDisplayState } from '../utils/overviewSelection';
import { copyTextToClipboard } from '../utils/shareUrl';

interface AdminDashboardViewProps {
  user: User | null;
  authReady: boolean;
  cmsRole: CmsRole | null;
  defaultAuthorName: string;
  profile: SiteProfileData;
  products: ProductItem[];
  posts: BlogPost[];
  photos: PhotoItem[];
  videos: VideoItem[];
  hasCloudData: boolean;
  onRefreshFromCloud: () => Promise<void>;
}

type AdminTab =
  | 'posts'
  | 'products'
  | 'photos'
  | 'videos'
  | 'profile'
  | 'timeline'
  | 'collaborators';

export function AdminDashboardView({
  user,
  authReady,
  cmsRole,
  defaultAuthorName,
  profile,
  products,
  posts,
  photos,
  videos,
  hasCloudData,
  onRefreshFromCloud,
}: AdminDashboardViewProps) {
  const isOwner = cmsRole === 'owner';
  const canEditSiteProfile = cmsRole === 'owner' || cmsRole === 'admin';
  const canManageContent = cmsRole !== null;

  const [activeTab, setActiveTab] = useState<AdminTab>('posts');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [busy, setBusy] = useState(false);

  // Collaborators state (Owner only)
  const [collaborators, setCollaborators] = useState<CollaboratorInvite[]>([]);
  const [loadingCollaborators, setLoadingCollaborators] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteDisplayName, setInviteDisplayName] = useState('');
  const [inviteRole, setInviteRole] = useState<CollaboratorRole>('editor');
  const [copiedInviteEmail, setCopiedInviteEmail] = useState<string | null>(
    null,
  );

  // Timeline history state
  const [timelineLogs, setTimelineLogs] = useState<TimelineLogEntry[]>([]);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState<
    'all' | 'published' | 'edits' | 'deletes'
  >('all');
  const [timelineQuery, setTimelineQuery] = useState('');
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSummary, setNoteSummary] = useState('');
  const [noteCategory, setNoteCategory] = useState<TimelineEntityType>('site');
  const [notePublished, setNotePublished] = useState(true);

  // Profile form state
  const [profileForm, setProfileForm] = useState<SiteProfileData>(profile);
  useEffect(() => {
    setProfileForm(profile);
  }, [profile]);

  // Post form state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [isNewPost, setIsNewPost] = useState(false);
  const [postForm, setPostForm] = useState<BlogPost | null>(null);
  const [postTagsText, setPostTagsText] = useState('');
  const [resolvingPostCover, setResolvingPostCover] = useState(false);
  const [postCoverHint, setPostCoverHint] = useState('');
  const [showPostImageBar, setShowPostImageBar] = useState(false);
  const [postInsertImgUrl, setPostInsertImgUrl] = useState('');
  const [postInsertImgAlt, setPostInsertImgAlt] = useState('Ảnh minh hoạ');
  const [resolvingPostInsertImg, setResolvingPostInsertImg] = useState(false);

  // Product form state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [productForm, setProductForm] = useState<ProductItem | null>(null);
  const [productStackText, setProductStackText] = useState('');
  const [productHighlightsText, setProductHighlightsText] = useState('');

  // Photo form state
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [isNewPhoto, setIsNewPhoto] = useState(false);
  const [photoForm, setPhotoForm] = useState<PhotoItem | null>(null);
  const [resolvingPhoto, setResolvingPhoto] = useState(false);
  const [photoResolveHint, setPhotoResolveHint] = useState('');

  // Video form state
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [isNewVideo, setIsNewVideo] = useState(false);
  const [videoForm, setVideoForm] = useState<VideoItem | null>(null);
  const [videoUrlInput, setVideoUrlInput] = useState('');

  const notifySuccess = (msg: string) => {
    setErrorMessage('');
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 4000);
  };

  const loadCollaborators = useCallback(async () => {
    if (!isOwner) {
      setCollaborators([]);
      return;
    }
    setLoadingCollaborators(true);
    try {
      const list = await fetchCollaborators();
      setCollaborators(list);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh sách cộng tác viên.',
      );
    } finally {
      setLoadingCollaborators(false);
    }
  }, [isOwner]);

  const loadTimelineLogs = useCallback(async () => {
    if (!canManageContent) {
      setTimelineLogs([]);
      return;
    }
    setLoadingTimeline(true);
    try {
      const logs = await fetchTimelineLogs(120);
      setTimelineLogs(logs);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể tải lịch sử thay đổi Timeline.',
      );
    } finally {
      setLoadingTimeline(false);
    }
  }, [canManageContent]);

  const refreshSiteAndTimeline = useCallback(async () => {
    await Promise.all([onRefreshFromCloud(), loadTimelineLogs()]);
  }, [onRefreshFromCloud, loadTimelineLogs]);

  useEffect(() => {
    if (isOwner) {
      loadCollaborators();
    } else {
      setCollaborators([]);
    }
  }, [isOwner, loadCollaborators]);

  useEffect(() => {
    if (canManageContent) {
      loadTimelineLogs();
    } else {
      setTimelineLogs([]);
    }
  }, [canManageContent, loadTimelineLogs]);

  useEffect(() => {
    if (activeTab === 'collaborators' && !isOwner) {
      setActiveTab('posts');
    } else if (activeTab === 'profile' && !canEditSiteProfile) {
      setActiveTab('posts');
    }
  }, [activeTab, isOwner, canEditSiteProfile]);

  const handleSignIn = async () => {
    setErrorMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `Không thể đăng nhập: ${err.message}`
          : 'Đăng nhập Google thất bại.',
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSeedCloud = async () => {
    if (!user || !canEditSiteProfile) return;
    setBusy(true);
    setErrorMessage('');
    try {
      await seedStarterContentToFirestore(user.uid, defaultAuthorName);
      await refreshSiteAndTimeline();
      notifySuccess(
        'Đã đồng bộ toàn bộ trang tổng quan, sản phẩm, bài viết, ảnh và video mẫu lên Firestore.',
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Đồng bộ dữ liệu thất bại.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setErrorMessage('');
    try {
      let nextHeroImage = profileForm.heroImage.trim();
      if (isGooglePhotosShareUrl(nextHeroImage)) {
        const resolvedHero = await resolveGooglePhotosImageUrl(nextHeroImage);
        if (resolvedHero.resolved && resolvedHero.imageUrl) {
          nextHeroImage = resolvedHero.imageUrl;
        }
      }
      await saveSiteProfile(
        { ...profileForm, heroImage: nextHeroImage },
        user.uid,
        { actorName: defaultAuthorName },
      );
      await refreshSiteAndTimeline();
      notifySuccess('Đã cập nhật thông tin trang tổng quan & mạng xã hội.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi lưu thông tin trang.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleToggleOverviewVisibility = async <
    T extends { id: string; published?: boolean; showOnOverview?: boolean },
  >(
    entityType: 'product' | 'post' | 'photo' | 'video',
    item: T,
    allItems: T[],
    defaultLimit: number,
    itemTitle: string,
  ) => {
    if (!user) return;
    if (!hasCloudData) {
      setErrorMessage(
        'Dữ liệu mẫu chưa được lưu lên Firestore. Hãy bấm "Đồng bộ dữ liệu mẫu lên Firestore" ở góc trên trước khi tuỳ chỉnh hiển thị.',
      );
      return;
    }
    if (item.published === false) {
      setErrorMessage(
        'Mục này đang là Bản nháp. Hãy chuyển sang Công khai trước khi hiển thị ở trang Tổng quan.',
      );
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      const publishedItems = allItems.filter((x) => x.published !== false);
      const anyExplicit = publishedItems.some(
        (x) => typeof x.showOnOverview === 'boolean',
      );
      const current = getOverviewDisplayState(item, allItems, defaultLimit);
      const nextValue = !current.visible;

      if (!anyExplicit) {
        const legacyVisibleSiblings = publishedItems
          .slice(0, defaultLimit)
          .filter((sibling) => sibling.id !== item.id);
        for (const sibling of legacyVisibleSiblings) {
          await updateOverviewVisibility(
            entityType,
            sibling.id,
            true,
            itemTitle,
            { skipTimelineLog: true, actorName: defaultAuthorName },
          );
        }
      }

      await updateOverviewVisibility(
        entityType,
        item.id,
        nextValue,
        itemTitle,
        { actorName: defaultAuthorName },
      );
      await refreshSiteAndTimeline();
      notifySuccess(
        nextValue
          ? `Đã bật hiển thị "${itemTitle}" trên trang Tổng quan.`
          : `Đã ẩn "${itemTitle}" khỏi trang Tổng quan.`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật trạng thái hiển thị trên trang Tổng quan.',
      );
    } finally {
      setBusy(false);
    }
  };

  const openNewPost = () => {
    const today = new Date().toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    setIsNewPost(true);
    setEditingPostId('new');
    setPostCoverHint('');
    setShowPostImageBar(false);
    setPostInsertImgUrl('');
    setPostTagsText('Kiến thức máy tính, Markdown');
    setPostForm({
      id: '',
      slug: '',
      title: '',
      excerpt: '',
      category: 'computer-science',
      categoryLabel: 'Kiến thức máy tính',
      publishedAt: today,
      readingTime: '5 phút đọc',
      coverImage: '',
      youtubeId: '',
      tags: ['Kiến thức máy tính'],
      content:
        '## Nội dung chính\n\nViết bài chia sẻ của bạn tại đây bằng Markdown...\n',
      published: true,
      showOnOverview: true,
      authorName: defaultAuthorName,
    });
  };

  const openEditPost = (post: BlogPost) => {
    setIsNewPost(false);
    setEditingPostId(post.id);
    setPostCoverHint('');
    setShowPostImageBar(false);
    setPostInsertImgUrl('');
    setPostTagsText(post.tags.join(', '));
    setPostForm({
      ...post,
      published: post.published !== false,
      showOnOverview: getOverviewDisplayState(post, posts, 3).visible,
      authorName: post.authorName || profile.ownerName,
    });
  };

  const handleResolvePostCover = async () => {
    if (!postForm?.coverImage || !isGooglePhotosShareUrl(postForm.coverImage)) {
      return;
    }
    setResolvingPostCover(true);
    setPostCoverHint('');
    setErrorMessage('');
    const result = await resolveGooglePhotosImageUrl(postForm.coverImage);
    setResolvingPostCover(false);
    if (result.resolved && result.imageUrl) {
      setPostForm((prev) =>
        prev ? { ...prev, coverImage: result.imageUrl! } : prev,
      );
      setPostCoverHint('Đã tự động lấy link ảnh bìa gốc từ Google Photos.');
    } else {
      setPostCoverHint(
        'Chưa lấy được link trực tiếp từ Google Photos. Bạn vẫn có thể lưu để hệ thống tự tải khi hiển thị hoặc dùng link lh3.googleusercontent.com.',
      );
    }
  };

  const handleInsertPostImage = async () => {
    if (!postForm) return;
    const raw = postInsertImgUrl.trim();
    if (!raw) return;
    let finalUrl = raw;
    if (isGooglePhotosShareUrl(raw)) {
      setResolvingPostInsertImg(true);
      const res = await resolveGooglePhotosImageUrl(raw);
      setResolvingPostInsertImg(false);
      if (res.resolved && res.imageUrl) {
        finalUrl = res.imageUrl;
      }
    }
    const alt = postInsertImgAlt.trim() || 'Ảnh minh hoạ';
    setPostForm((prev) =>
      prev
        ? {
            ...prev,
            content: `${prev.content}\n\n![${alt}](${finalUrl})`,
          }
        : prev,
    );
    setPostInsertImgUrl('');
    setShowPostImageBar(false);
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !postForm) return;
    if (!postForm.title.trim() || !postForm.content.trim()) {
      setErrorMessage('Tiêu đề và nội dung Markdown không được để trống.');
      return;
    }
    setBusy(true);
    setErrorMessage('');
    setPostCoverHint('');
    try {
      const parsedYt = postForm.youtubeId
        ? extractYoutubeId(postForm.youtubeId) || postForm.youtubeId.trim()
        : '';
      const computedSlug =
        postForm.slug.trim() || slugifyVietnamese(postForm.title);
      const tags = postTagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      let finalCoverImage = (postForm.coverImage || '').trim();
      if (finalCoverImage && isGooglePhotosShareUrl(finalCoverImage)) {
        setResolvingPostCover(true);
        const resolvedCover = await resolveGooglePhotosImageUrl(finalCoverImage);
        setResolvingPostCover(false);
        if (resolvedCover.resolved && resolvedCover.imageUrl) {
          finalCoverImage = resolvedCover.imageUrl;
        }
      }

      const mdResolved = await resolveGooglePhotosLinksInMarkdown(
        postForm.content,
      );

      await savePost(
        {
          ...postForm,
          id: isNewPost ? computedSlug : postForm.id,
          slug: computedSlug,
          coverImage: finalCoverImage || undefined,
          youtubeId: parsedYt || undefined,
          tags: tags.length > 0 ? tags : ['Markdown'],
          content: mdResolved.content,
          authorName: postForm.authorName?.trim() || defaultAuthorName,
        },
        user.uid,
        isNewPost,
        { actorName: defaultAuthorName },
      );
      await refreshSiteAndTimeline();
      setEditingPostId(null);
      setPostForm(null);
      notifySuccess('Đã lưu bài viết lên Firestore.');
    } catch (err) {
      setResolvingPostCover(false);
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi khi lưu bài viết.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePost = async (id: string, title?: string) => {
    setBusy(true);
    setErrorMessage('');
    try {
      await removePost(id, {
        actorName: defaultAuthorName,
        itemTitle: title,
      });
      await refreshSiteAndTimeline();
      notifySuccess('Đã xoá bài viết khỏi Firestore.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi khi xoá bài viết.',
      );
    } finally {
      setBusy(false);
    }
  };

  const openNewProduct = () => {
    setIsNewProduct(true);
    setEditingProductId('new');
    setProductStackText('TypeScript, React, Tailwind CSS');
    setProductHighlightsText(
      'Chạy 100% tĩnh trên GitHub Pages\nMã nguồn mở dễ tuỳ biến',
    );
    setProductForm({
      id: '',
      name: '',
      tagline: '',
      description: '',
      category: 'devtools',
      categoryLabel: 'Công cụ Dev',
      year: '2026',
      stack: [],
      visualType: 'architecture',
      imageUrl: '',
      repoUrl: 'https://github.com/curvecode',
      demoUrl: '',
      highlights: [],
      published: true,
      showOnOverview: true,
      authorName: defaultAuthorName,
    });
  };

  const openEditProduct = (product: ProductItem) => {
    setIsNewProduct(false);
    setEditingProductId(product.id);
    setProductStackText(product.stack.join(', '));
    setProductHighlightsText(product.highlights.join('\n'));
    setProductForm({
      ...product,
      published: product.published !== false,
      showOnOverview: getOverviewDisplayState(product, products, 2).visible,
      authorName: product.authorName || profile.ownerName,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !productForm) return;
    if (!productForm.name.trim() || !productForm.tagline.trim()) {
      setErrorMessage('Tên sản phẩm và mô tả ngắn không được để trống.');
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      const stack = productStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const highlights = productHighlightsText
        .split('\n')
        .map((h) => h.trim())
        .filter(Boolean);
      let finalProductImg = (productForm.imageUrl || '').trim();
      if (finalProductImg && isGooglePhotosShareUrl(finalProductImg)) {
        const resImg = await resolveGooglePhotosImageUrl(finalProductImg);
        if (resImg.resolved && resImg.imageUrl) {
          finalProductImg = resImg.imageUrl;
        }
      }
      const mdDesc = await resolveGooglePhotosLinksInMarkdown(
        productForm.description,
      );
      await saveProduct(
        {
          ...productForm,
          id: isNewProduct
            ? slugifyVietnamese(productForm.name)
            : productForm.id,
          imageUrl: finalProductImg || undefined,
          description: mdDesc.content,
          stack,
          highlights,
          authorName: productForm.authorName?.trim() || defaultAuthorName,
        },
        user.uid,
        isNewProduct,
        { actorName: defaultAuthorName },
      );
      await refreshSiteAndTimeline();
      setEditingProductId(null);
      setProductForm(null);
      notifySuccess('Đã lưu sản phẩm lên Firestore.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi khi lưu sản phẩm.',
      );
    } finally {
      setBusy(false);
    }
  };

  const openNewPhoto = () => {
    setIsNewPhoto(true);
    setEditingPhotoId('new');
    setPhotoForm({
      id: '',
      title: '',
      location: 'Việt Nam',
      capturedAt: 'Tháng 12, 2026',
      device: 'Điện thoại · Ống kính chính',
      focalLength: '26mm',
      aperture: 'f/1.8',
      shutter: '1/120s',
      iso: 'ISO 100',
      imageUrl: '/src/assets/images/photo_street_rain_1796958404921.jpg',
      aspect: 'landscape',
      story: '',
      published: true,
      showOnOverview: true,
      authorName: defaultAuthorName,
    });
  };

  const handleResolveGooglePhoto = async () => {
    if (!photoForm || !isGooglePhotosShareUrl(photoForm.imageUrl)) return;
    setResolvingPhoto(true);
    setPhotoResolveHint('');
    setErrorMessage('');
    const result = await resolveGooglePhotosImageUrl(photoForm.imageUrl);
    setResolvingPhoto(false);
    if (result.resolved && result.imageUrl) {
      setPhotoForm((prev) =>
        prev ? { ...prev, imageUrl: result.imageUrl! } : prev,
      );
      setPhotoResolveHint(
        'Đã tự động trích xuất link ảnh trực tiếp từ Google Photos.',
      );
    } else {
      setPhotoResolveHint(
        'Không thể tự trích xuất từ link chia sẻ này. Bạn vẫn có thể lưu link hoặc dùng Chuột phải → Sao chép địa chỉ hình ảnh trên Google Photos.',
      );
    }
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !photoForm) return;
    if (!photoForm.title.trim() || !photoForm.imageUrl.trim()) {
      setErrorMessage('Vui lòng nhập tiêu đề và đường dẫn ảnh.');
      return;
    }
    setBusy(true);
    setErrorMessage('');
    setPhotoResolveHint('');
    try {
      let finalImageUrl = photoForm.imageUrl.trim();
      if (isGooglePhotosShareUrl(finalImageUrl)) {
        setResolvingPhoto(true);
        const resolved = await resolveGooglePhotosImageUrl(finalImageUrl);
        setResolvingPhoto(false);
        if (resolved.resolved && resolved.imageUrl) {
          finalImageUrl = resolved.imageUrl;
        }
      }

      await savePhoto(
        {
          ...photoForm,
          imageUrl: finalImageUrl,
          id: isNewPhoto ? slugifyVietnamese(photoForm.title) : photoForm.id,
          authorName: photoForm.authorName?.trim() || defaultAuthorName,
        },
        user.uid,
        isNewPhoto,
        { actorName: defaultAuthorName },
      );
      await refreshSiteAndTimeline();
      setEditingPhotoId(null);
      setPhotoForm(null);
      notifySuccess('Đã lưu ảnh lên Firestore.');
    } catch (err) {
      setResolvingPhoto(false);
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi khi lưu ảnh.',
      );
    } finally {
      setBusy(false);
    }
  };

  const openNewVideo = () => {
    setIsNewVideo(true);
    setEditingVideoId('new');
    setVideoUrlInput('');
    setVideoForm({
      id: '',
      youtubeId: '',
      title: '',
      category: 'Kiến thức máy tính',
      duration: '10:00',
      publishedAt: 'Hôm nay',
      description: '',
      published: true,
      showOnOverview: true,
      authorName: defaultAuthorName,
    });
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !videoForm) return;
    const ytId =
      extractYoutubeId(videoUrlInput || videoForm.youtubeId) ||
      videoForm.youtubeId.trim();
    if (!ytId || ytId.length < 11 || !videoForm.title.trim()) {
      setErrorMessage('Vui lòng nhập link hoặc ID YouTube hợp lệ và tiêu đề.');
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      await saveVideo(
        {
          ...videoForm,
          id: isNewVideo ? `yt-${ytId}` : videoForm.id,
          youtubeId: ytId,
          authorName: videoForm.authorName?.trim() || defaultAuthorName,
        },
        user.uid,
        isNewVideo,
        { actorName: defaultAuthorName },
      );
      await refreshSiteAndTimeline();
      setEditingVideoId(null);
      setVideoForm(null);
      notifySuccess('Đã lưu video YouTube lên Firestore.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi khi lưu video.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleInviteCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isOwner) return;
    const normalized = inviteEmail.trim().toLowerCase();
    if (!isValidCollaboratorEmail(normalized)) {
      setErrorMessage('Vui lòng nhập địa chỉ email Google hợp lệ.');
      return;
    }
    if (normalized === ADMIN_EMAIL.toLowerCase()) {
      setErrorMessage(
        `${ADMIN_EMAIL} là tài khoản chủ sở hữu mặc định và đã có toàn quyền.`,
      );
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      await saveCollaboratorInvite(
        {
          email: normalized,
          displayName: inviteDisplayName.trim(),
          role: inviteRole,
          status: 'active',
        },
        user.uid,
        user.email || ADMIN_EMAIL,
      );
      await Promise.all([loadCollaborators(), loadTimelineLogs()]);
      setInviteEmail('');
      setInviteDisplayName('');
      setInviteRole('editor');
      notifySuccess(
        `Đã cấp quyền cộng tác cho ${normalized}. Người này có thể đăng nhập Google vào /admin ngay bây giờ.`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi khi mời cộng tác viên.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateCollaborator = async (
    collab: CollaboratorInvite,
    updates: { role?: CollaboratorRole; status?: 'active' | 'revoked' },
  ) => {
    if (!user || !isOwner) return;
    setBusy(true);
    setErrorMessage('');
    try {
      await saveCollaboratorInvite(
        {
          email: collab.email,
          displayName: collab.displayName,
          role: updates.role ?? collab.role,
          status: updates.status ?? collab.status,
        },
        user.uid,
        user.email || ADMIN_EMAIL,
      );
      await Promise.all([loadCollaborators(), loadTimelineLogs()]);
      notifySuccess(`Đã cập nhật quyền cho ${collab.email}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi cập nhật cộng tác viên.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveCollaborator = async (email: string) => {
    if (!isOwner) return;
    setBusy(true);
    setErrorMessage('');
    try {
      await removeCollaboratorInvite(email);
      await Promise.all([loadCollaborators(), loadTimelineLogs()]);
      notifySuccess(`Đã xoá cộng tác viên ${email}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi xoá cộng tác viên.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRecordTimelineNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !noteTitle.trim()) {
      setErrorMessage('Vui lòng nhập tiêu đề mốc thay đổi.');
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      await recordTimelineEvent(
        {
          action: notePublished ? 'publish' : 'note',
          entityType: noteCategory,
          entityId: slugifyVietnamese(noteTitle) || `note-${Date.now()}`,
          entityTitle: noteTitle.trim(),
          summary:
            noteSummary.trim() ||
            (notePublished
              ? 'Ghi nhận mốc Publish phiên bản trang web.'
              : 'Ghi chú thay đổi nội bộ trong CMS.'),
          published: notePublished,
          actorName: defaultAuthorName,
        },
        true,
      );
      await loadTimelineLogs();
      setNoteTitle('');
      setNoteSummary('');
      setNoteCategory('site');
      setNotePublished(true);
      setShowNoteForm(false);
      notifySuccess('Đã lưu mốc thay đổi vào Timeline.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể lưu mốc thay đổi vào Timeline.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTimelineLog = async (logId: string) => {
    if (!isOwner) return;
    setBusy(true);
    setErrorMessage('');
    try {
      await removeTimelineLog(logId);
      setTimelineLogs((prev) => prev.filter((item) => item.id !== logId));
      notifySuccess('Đã xoá mốc lịch sử khỏi Timeline.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể xoá mốc lịch sử.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopyInviteLink = async (email: string) => {
    const adminUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/admin`
        : '/admin';
    const copied = await copyTextToClipboard(adminUrl);
    if (copied) {
      setCopiedInviteEmail(email);
      setTimeout(() => setCopiedInviteEmail(null), 2500);
    }
  };

  const timelineCounts = useMemo(() => {
    const publishedCount = timelineLogs.filter(
      (item) =>
        item.published || item.action === 'publish' || item.action === 'sync',
    ).length;
    const editsCount = timelineLogs.filter(
      (item) =>
        item.action === 'update' ||
        item.action === 'create' ||
        item.action === 'note',
    ).length;
    const deletesCount = timelineLogs.filter(
      (item) => item.action === 'delete',
    ).length;
    return {
      all: timelineLogs.length,
      published: publishedCount,
      edits: editsCount,
      deletes: deletesCount,
    };
  }, [timelineLogs]);

  const filteredTimelineLogs = useMemo(() => {
    const q = timelineQuery.trim().toLowerCase();
    return timelineLogs.filter((entry) => {
      if (
        timelineFilter === 'published' &&
        !(
          entry.published ||
          entry.action === 'publish' ||
          entry.action === 'sync'
        )
      ) {
        return false;
      }
      if (
        timelineFilter === 'edits' &&
        !(
          entry.action === 'update' ||
          entry.action === 'create' ||
          entry.action === 'note'
        )
      ) {
        return false;
      }
      if (timelineFilter === 'deletes' && entry.action !== 'delete') {
        return false;
      }
      if (!q) return true;
      return (
        entry.entityTitle.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.entityId.toLowerCase().includes(q)
      );
    });
  }, [timelineLogs, timelineFilter, timelineQuery]);

  if (!authReady) {
    return (
      <div className="py-20 text-center text-sm text-zinc-500 dark:text-zinc-400">
        Đang kiểm tra phiên đăng nhập Firebase...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto my-12 max-w-xl rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-[#14171B]">
        <h1 className="font-display text-2xl font-bold text-[#111315] dark:text-zinc-100">
          Trang quản trị nội dung (Firebase CMS)
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Đăng nhập bằng tài khoản Google quản trị (
          <code className="font-mono text-xs text-[#111315] dark:text-zinc-200">
            {ADMIN_EMAIL}
          </code>
          ) hoặc email cộng tác viên đã được mời để thêm, sửa hoặc xoá trực tiếp sản phẩm, bài viết Markdown, ảnh điện thoại và video YouTube.
        </p>

        {errorMessage && (
          <p className="mt-4 text-xs font-medium text-red-600 dark:text-red-400">
            {errorMessage}
          </p>
        )}

        <button
          type="button"
          onClick={handleSignIn}
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          <span>Đăng nhập bằng Google</span>
        </button>
      </div>
    );
  }

  if (!canManageContent) {
    return (
      <div className="mx-auto my-12 max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900/60 dark:bg-[#14171B]">
        <ShieldAlert
          className="mx-auto h-8 w-8 text-red-600 dark:text-red-400"
          aria-hidden="true"
        />
        <h1 className="mt-3 font-display text-xl font-bold text-[#111315] dark:text-zinc-100">
          Không có quyền quản trị
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Tài khoản <span className="font-medium text-[#111315] dark:text-zinc-200">{user.email}</span> hiện chưa được cấp quyền cộng tác viên hoặc đang tạm khoá. Chỉ chủ sở hữu (
          <code className="font-mono text-xs text-[#111315] dark:text-zinc-200">
            {ADMIN_EMAIL}
          </code>
          ) hoặc email được mời mới được phép ghi vào Firestore.
        </p>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-6 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-[#111315] cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-[#1B1F24]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Đăng xuất & đổi tài khoản</span>
        </button>
      </div>
    );
  }

  const roleDisplayLabel =
    cmsRole === 'owner'
      ? 'Chủ sở hữu'
      : cmsRole === 'admin'
        ? 'Đồng quản trị'
        : 'Biên tập viên';

  const visibleTabs: { id: AdminTab; label: string }[] = [
    { id: 'posts', label: `Bài viết (${posts.length})` },
    ...(canEditSiteProfile
      ? [{ id: 'profile' as AdminTab, label: 'Trang chủ & MXH' }]
      : []),
    { id: 'products', label: `Sản phẩm (${products.length})` },
    { id: 'photos', label: `Ảnh (${photos.length})` },
    { id: 'videos', label: `Video (${videos.length})` },
    { id: 'timeline', label: `Timeline (${timelineLogs.length})` },
    ...(isOwner
      ? [
          {
            id: 'collaborators' as AdminTab,
            label: `Cộng tác viên (${collaborators.length})`,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8 py-10">
      {/* Top Admin Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 lg:flex-row lg:items-center dark:border-zinc-800">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111315] dark:text-zinc-100">
            Quản trị nội dung CurveCode
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Đang đăng nhập: <span className="font-medium text-[#111315] dark:text-zinc-200">{user.email}</span> (
            <span className="font-medium text-[#2563EB] dark:text-[#60A5FA]">
              {roleDisplayLabel}
            </span>
            ) · Tác giả mặc định:{' '}
            <span className="font-medium text-[#111315] dark:text-zinc-200">
              {defaultAuthorName}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canEditSiteProfile && (
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedCloud}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#111315] cursor-pointer hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-[#14171B] dark:text-zinc-200 dark:hover:bg-[#1B1F24]"
            >
              <Database className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>
                {hasCloudData
                  ? 'Khôi phục dữ liệu mẫu lên Cloud'
                  : 'Đồng bộ dữ liệu mẫu lên Firestore'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:bg-[#14171B] dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {errorMessage}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Mục quản trị"
        className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-200/70 p-1 dark:border dark:border-zinc-800 dark:bg-[#14171B]"
      >
        {visibleTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-white text-[#111315] shadow-xs dark:bg-[#242931] dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROFILE & SOCIALS */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#14171B]"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Tên thương hiệu (Header)
              </label>
              <input
                type="text"
                value={profileForm.brand}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, brand: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Vai trò / Dòng giới thiệu phụ
              </label>
              <input
                type="text"
                value={profileForm.role}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, role: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Tiêu đề lớn trang chủ (Hero Headline)
              </label>
              <input
                type="text"
                value={profileForm.headline}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, headline: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Giới thiệu bản thân
              </label>
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bio: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Link GitHub
              </label>
              <input
                type="url"
                value={profileForm.githubUrl}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, githubUrl: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Link YouTube
              </label>
              <input
                type="url"
                value={profileForm.youtubeUrl}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, youtubeUrl: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Link Facebook
              </label>
              <input
                type="url"
                value={profileForm.facebookUrl}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    facebookUrl: e.target.value,
                  })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Email liên hệ công khai
              </label>
              <input
                type="email"
                value={profileForm.contactEmail}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    contactEmail: e.target.value,
                  })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Ảnh đại diện Hero (URL)
              </label>
              <input
                type="text"
                value={profileForm.heroImage}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, heroImage: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm font-mono text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Lưu cấu hình trang chủ</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: BLOG POSTS */}
      {activeTab === 'posts' && (
        <div className="space-y-6">
          {!postForm ? (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Quản lý bài viết Markdown cho mục Kiến thức máy tính và Công thức nấu ăn.
                </p>
                <button
                  type="button"
                  onClick={openNewPost}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Thêm bài viết mới</span>
                </button>
              </div>

              <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-[#14171B]">
                {posts.map((post) => {
                  const overviewState = getOverviewDisplayState(post, posts, 3);
                  return (
                    <div
                      key={post.id}
                      className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="font-medium text-[#2563EB] dark:text-[#60A5FA]">
                            {post.categoryLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            Author: {post.authorName?.trim() || profile.ownerName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{post.publishedAt}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {post.published === false ? 'Bản nháp' : 'Công khai'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              overviewState.visible
                                ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                : 'text-zinc-400 dark:text-zinc-500'
                            }
                          >
                            {overviewState.visible
                              ? 'Hiện ở Tổng quan'
                              : 'Ẩn khỏi Tổng quan'}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-semibold text-[#111315] dark:text-zinc-100">
                          {post.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleToggleOverviewVisibility(
                              'post',
                              post,
                              posts,
                              3,
                              post.title,
                            )
                          }
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                            overviewState.visible
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                              : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-[#111315] dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-[#1B1F24] dark:hover:text-zinc-100'
                          }`}
                        >
                          {overviewState.visible ? (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {overviewState.visible ? 'Tổng quan: Bật' : 'Tổng quan: Tắt'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadPostAsMarkdown(post)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Tải .md</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditPost(post)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-[#111315] whitespace-nowrap shrink-0 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-[#1B1F24]"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Chỉnh sửa</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeletePost(post.id, post.title)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 whitespace-nowrap shrink-0 cursor-pointer hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xoá</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSavePost}
              className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#14171B]"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-4 dark:border-zinc-800">
                <h2 className="font-display text-xl font-bold text-[#111315] dark:text-zinc-100">
                  {isNewPost ? 'Tạo bài viết Markdown mới' : `Chỉnh sửa: ${postForm.title}`}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPostId(null);
                    setPostForm(null);
                  }}
                  className="text-sm font-medium text-zinc-500 cursor-pointer hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  Huỷ
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Tiêu đề bài viết
                  </label>
                  <input
                    type="text"
                    value={postForm.title}
                    onChange={(e) =>
                      setPostForm({ ...postForm, title: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Chuyên mục
                  </label>
                  <select
                    value={postForm.category}
                    onChange={(e) =>
                      setPostForm({
                        ...postForm,
                        category: e.target.value as
                          | 'computer-science'
                          | 'cooking',
                      })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  >
                    <option value="computer-science">Kiến thức máy tính</option>
                    <option value="cooking">Công thức nấu ăn</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Trạng thái hiển thị
                  </label>
                  <select
                    value={postForm.published === false ? 'draft' : 'published'}
                    onChange={(e) =>
                      setPostForm({
                        ...postForm,
                        published: e.target.value === 'published',
                      })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  >
                    <option value="published">Công khai trên trang</option>
                    <option value="draft">Lưu bản nháp (ẩn)</option>
                  </select>
                </div>
                <div className="md:col-span-8">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Mô tả ngắn (Excerpt)
                  </label>
                  <input
                    type="text"
                    value={postForm.excerpt}
                    onChange={(e) =>
                      setPostForm({ ...postForm, excerpt: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Link/ID YouTube đính kèm
                  </label>
                  <input
                    type="text"
                    value={postForm.youtubeId || ''}
                    onChange={(e) =>
                      setPostForm({ ...postForm, youtubeId: e.target.value })
                    }
                    placeholder="https://youtu.be/..."
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-6 space-y-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Ảnh bìa (URL hoặc link Google Photos tuỳ chọn)
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={postForm.coverImage || ''}
                      onChange={(e) => {
                        setPostCoverHint('');
                        setPostForm({ ...postForm, coverImage: e.target.value });
                      }}
                      placeholder="https://photos.app.goo.gl/... hoặc URL ảnh"
                      className="h-10 flex-1 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-mono text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                    />
                    {isGooglePhotosShareUrl(postForm.coverImage) && (
                      <button
                        type="button"
                        disabled={resolvingPostCover}
                        onClick={handleResolvePostCover}
                        className="min-h-[40px] rounded-lg border border-[#2563EB] bg-white px-3 py-2 text-xs font-semibold text-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer hover:bg-blue-50 disabled:opacity-50 dark:border-[#60A5FA] dark:bg-[#1B1F24] dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
                      >
                        {resolvingPostCover
                          ? 'Đang lấy ảnh...'
                          : 'Lấy link ảnh gốc'}
                      </button>
                    )}
                  </div>
                  {postCoverHint && (
                    <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                      {postCoverHint}
                    </p>
                  )}
                  {postForm.coverImage?.trim() && (
                    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-[#1B1F24]">
                      <ResolvedImage
                        src={postForm.coverImage.trim()}
                        alt="Xem trước ảnh bìa"
                        className="h-28 w-full object-cover"
                        fallbackClassName="h-28 rounded-none border-0"
                        fallbackLabel="Chưa thể hiển thị ảnh bìa"
                      />
                    </div>
                  )}
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Tác giả (Author)
                  </label>
                  <input
                    type="text"
                    value={postForm.authorName || ''}
                    onChange={(e) =>
                      setPostForm({ ...postForm, authorName: e.target.value })
                    }
                    placeholder={defaultAuthorName}
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Thẻ (ngăn cách bằng dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={postTagsText}
                    onChange={(e) => setPostTagsText(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-12">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer select-none dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={Boolean(postForm.showOnOverview)}
                      onChange={(e) =>
                        setPostForm({
                          ...postForm,
                          showOnOverview: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-zinc-300 text-[#2563EB] focus:ring-[#2563EB] dark:border-zinc-600 dark:bg-[#1B1F24]"
                    />
                    <span>Hiển thị bài viết này ở trang Tổng quan</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                      Nội dung Markdown
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setPostForm({
                            ...postForm,
                            content: `${postForm.content}\n\n## Tiêu đề mục mới\n\nNội dung...`,
                          })
                        }
                        className="rounded border border-zinc-200 px-2 py-0.5 text-zinc-700 cursor-pointer hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
                      >
                        + H2
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPostImageBar((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2 py-0.5 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50 dark:border-zinc-700 dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
                      >
                        <ImageIcon className="h-3 w-3" aria-hidden="true" />
                        <span>+ Ảnh</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPostForm({
                            ...postForm,
                            content: `${postForm.content}\n\n${MERMAID_FLOWCHART_SNIPPET}`,
                          })
                        }
                        className="rounded border border-zinc-200 px-2 py-0.5 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50 dark:border-zinc-700 dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
                      >
                        + Flowchart
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPostForm({
                            ...postForm,
                            content: `${postForm.content}\n\n${MERMAID_SEQUENCE_SNIPPET}`,
                          })
                        }
                        className="rounded border border-zinc-200 px-2 py-0.5 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50 dark:border-zinc-700 dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
                      >
                        + Sequence
                      </button>
                    </div>
                  </div>
                  {showPostImageBar && (
                    <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-700 dark:bg-[#1B1F24]">
                      <input
                        type="text"
                        value={postInsertImgUrl}
                        onChange={(e) => setPostInsertImgUrl(e.target.value)}
                        placeholder="Dán link Google Photos (photos.app.goo.gl/...) hoặc URL ảnh"
                        className="h-9 min-w-[180px] flex-1 rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-mono text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-600 dark:bg-[#0B0D0F] dark:text-zinc-100"
                      />
                      <input
                        type="text"
                        value={postInsertImgAlt}
                        onChange={(e) => setPostInsertImgAlt(e.target.value)}
                        placeholder="Chú thích ảnh"
                        className="h-9 w-28 rounded-md border border-zinc-200 bg-white px-2.5 text-xs text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-600 dark:bg-[#0B0D0F] dark:text-zinc-100"
                      />
                      <button
                        type="button"
                        disabled={resolvingPostInsertImg || !postInsertImgUrl.trim()}
                        onClick={handleInsertPostImage}
                        className="h-9 rounded-md bg-[#2563EB] px-3 text-xs font-semibold text-white cursor-pointer hover:bg-[#1D4ED8] disabled:opacity-50"
                      >
                        {resolvingPostInsertImg ? 'Đang lấy...' : 'Chèn'}
                      </button>
                    </div>
                  )}
                  <textarea
                    rows={16}
                    value={postForm.content}
                    onChange={(e) =>
                      setPostForm({ ...postForm, content: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] p-4 font-mono text-sm leading-relaxed text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#0B0D0F] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="max-h-[450px] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#0F1216]">
                  <div className="mb-3 text-xs font-medium text-zinc-400 dark:text-zinc-500">
                    Xem trước Markdown & Mermaid
                  </div>
                  <MarkdownRenderer content={postForm.content} />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPostId(null);
                    setPostForm(null);
                  }}
                  className="min-h-[42px] rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{editingPostId === 'new' ? 'Xuất bản lên Cloud' : 'Lưu thay đổi'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 3: PRODUCTS */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {!productForm ? (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Thêm hoặc chỉnh sửa danh sách sản phẩm hiển thị trên trang chủ và mục Sản phẩm.
                </p>
                <button
                  type="button"
                  onClick={openNewProduct}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Thêm sản phẩm</span>
                </button>
              </div>

              <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-[#14171B]">
                {products.map((prod) => {
                  const overviewState = getOverviewDisplayState(
                    prod,
                    products,
                    2,
                  );
                  return (
                    <div
                      key={prod.id}
                      className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <span>{prod.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{prod.year}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Author: {prod.authorName?.trim() || profile.ownerName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{prod.stack.join(' / ')}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {prod.published === false ? 'Bản nháp' : 'Công khai'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              overviewState.visible
                                ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                : 'text-zinc-400 dark:text-zinc-500'
                            }
                          >
                            {overviewState.visible
                              ? 'Hiện ở Tổng quan'
                              : 'Ẩn khỏi Tổng quan'}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-lg font-semibold text-[#111315] dark:text-zinc-100">
                          {prod.name}
                        </h3>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400">{prod.tagline}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleToggleOverviewVisibility(
                              'product',
                              prod,
                              products,
                              2,
                              prod.name,
                            )
                          }
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                            overviewState.visible
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                              : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-[#111315] dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-[#1B1F24] dark:hover:text-zinc-100'
                          }`}
                        >
                          {overviewState.visible ? (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {overviewState.visible ? 'Tổng quan: Bật' : 'Tổng quan: Tắt'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProduct(prod)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-[#111315] whitespace-nowrap shrink-0 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-[#1B1F24]"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            await removeProduct(prod.id, {
                              actorName: defaultAuthorName,
                              itemTitle: prod.name,
                            });
                            await refreshSiteAndTimeline();
                            setBusy(false);
                            notifySuccess('Đã xoá sản phẩm.');
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 whitespace-nowrap shrink-0 cursor-pointer hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xoá</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSaveProduct}
              className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#14171B]"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
                <h2 className="font-display text-xl font-bold text-[#111315] dark:text-zinc-100">
                  {editingProductId === 'new'
                    ? 'Thêm sản phẩm mới'
                    : `Sửa sản phẩm: ${productForm.name}`}
                </h2>
                <button
                  type="button"
                  onClick={() => setProductForm(null)}
                  className="text-sm text-zinc-500 cursor-pointer hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  Huỷ
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Tên sản phẩm
                  </label>
                  <input
                    type="text"
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm({ ...productForm, name: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Danh mục
                  </label>
                  <select
                    value={productForm.category}
                    onChange={(e) => {
                      const val = e.target.value as ProductItem['category'];
                      const labels = {
                        devtools: 'Công cụ Dev',
                        web: 'Web & Blog',
                        utility: 'Tiện ích',
                      };
                      setProductForm({
                        ...productForm,
                        category: val,
                        categoryLabel: labels[val],
                      });
                    }}
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  >
                    <option value="devtools">Công cụ Dev</option>
                    <option value="web">Web & Blog</option>
                    <option value="utility">Tiện ích</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Mô tả 1 dòng (Tagline)
                  </label>
                  <input
                    type="text"
                    value={productForm.tagline}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        tagline: e.target.value,
                      })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-2 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                        Mô tả chi tiết (Hỗ trợ Markdown & Mermaid) ·{' '}
                        <span className="font-mono tabular-nums text-zinc-400 dark:text-zinc-500">
                          {productForm.description.length}/2500
                        </span>
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            setProductForm({
                              ...productForm,
                              description: productForm.description
                                ? `${productForm.description}\n\n${MERMAID_FLOWCHART_SNIPPET}`
                                : MERMAID_FLOWCHART_SNIPPET,
                            })
                          }
                          className="rounded border border-zinc-200 px-2 py-0.5 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50 dark:border-zinc-700 dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
                        >
                          + Flowchart
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setProductForm({
                              ...productForm,
                              description: productForm.description
                                ? `${productForm.description}\n\n${MERMAID_SEQUENCE_SNIPPET}`
                                : MERMAID_SEQUENCE_SNIPPET,
                            })
                          }
                          className="rounded border border-zinc-200 px-2 py-0.5 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50 dark:border-zinc-700 dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
                        >
                          + Sequence
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={10}
                      maxLength={2500}
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          description: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3.5 font-mono text-sm leading-relaxed text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#0B0D0F] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                    />
                  </div>
                  <div className="max-h-[290px] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#0F1216]">
                    <div className="mb-2 text-xs font-medium text-zinc-400 dark:text-zinc-500">
                      Xem trước mô tả sản phẩm
                    </div>
                    {productForm.description.trim() ? (
                      <MarkdownRenderer content={productForm.description} />
                    ) : (
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">
                        Nhập mô tả Markdown hoặc chèn sơ đồ Mermaid để xem trước tại đây.
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Công nghệ (ngăn cách dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={productStackText}
                    onChange={(e) => setProductStackText(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Tác giả (Author)
                  </label>
                  <input
                    type="text"
                    value={productForm.authorName || ''}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        authorName: e.target.value,
                      })
                    }
                    placeholder={defaultAuthorName}
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Link GitHub Repo
                  </label>
                  <input
                    type="url"
                    value={productForm.repoUrl}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        repoUrl: e.target.value,
                      })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Năm phát hành
                  </label>
                  <input
                    type="text"
                    value={productForm.year}
                    onChange={(e) =>
                      setProductForm({ ...productForm, year: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Trạng thái hiển thị
                  </label>
                  <select
                    value={productForm.published === false ? 'draft' : 'published'}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        published: e.target.value === 'published',
                      })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  >
                    <option value="published">Công khai trên trang</option>
                    <option value="draft">Lưu bản nháp (ẩn)</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer select-none dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={Boolean(productForm.showOnOverview)}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          showOnOverview: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-zinc-300 text-[#2563EB] focus:ring-[#2563EB] dark:border-zinc-600 dark:bg-[#1B1F24]"
                    />
                    <span>Hiển thị sản phẩm này ở trang Tổng quan</span>
                  </label>
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Điểm nổi bật (mỗi dòng 1 ý)
                  </label>
                  <textarea
                    rows={3}
                    value={productHighlightsText}
                    onChange={(e) => setProductHighlightsText(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Lưu sản phẩm</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 4: PHOTOS */}
      {activeTab === 'photos' && (
        <div className="space-y-6">
          {!photoForm ? (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Quản lý danh sách ảnh điện thoại và thông số EXIF đi kèm.
                </p>
                <button
                  type="button"
                  onClick={openNewPhoto}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Thêm ảnh mới</span>
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {photos.map((ph) => {
                  const overviewState = getOverviewDisplayState(ph, photos, 3);
                  return (
                    <div
                      key={ph.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-[#14171B]"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <ResolvedImage
                          src={ph.imageUrl}
                          alt={ph.title}
                          className="h-16 w-16 rounded-lg object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800"
                          fallbackClassName="h-16 w-16 min-h-0 rounded-lg shrink-0"
                          showExternalLinkOnError={false}
                        />
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-semibold text-[#111315] truncate dark:text-zinc-100">
                            {ph.title}
                          </h3>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            Author: {ph.authorName?.trim() || profile.ownerName} ·{' '}
                            <span
                              className={
                                overviewState.visible
                                  ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                  : 'text-zinc-400 dark:text-zinc-500'
                              }
                            >
                              {overviewState.visible
                                ? 'Hiện ở Tổng quan'
                                : 'Ẩn khỏi Tổng quan'}
                            </span>
                          </p>
                          <p className="text-xs text-zinc-500 font-mono dark:text-zinc-400">
                            {ph.focalLength} · {ph.aperture} · {ph.iso}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleToggleOverviewVisibility(
                              'photo',
                              ph,
                              photos,
                              3,
                              ph.title,
                            )
                          }
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                            overviewState.visible
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                              : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-[#111315] dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-[#1B1F24] dark:hover:text-zinc-100'
                          }`}
                        >
                          {overviewState.visible ? (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{overviewState.visible ? 'Tổng quan' : 'Ẩn'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewPhoto(false);
                            setEditingPhotoId(ph.id);
                            setPhotoForm({
                              ...ph,
                              published: ph.published !== false,
                              showOnOverview: overviewState.visible,
                              authorName: ph.authorName || profile.ownerName,
                            });
                          }}
                          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-[#111315] cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-[#1B1F24]"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            await removePhoto(ph.id, {
                              actorName: defaultAuthorName,
                              itemTitle: ph.title,
                            });
                            await refreshSiteAndTimeline();
                            setBusy(false);
                            notifySuccess('Đã xoá ảnh.');
                          }}
                          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 cursor-pointer hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          Xoá
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSavePhoto}
              className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#14171B]"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
                <h2 className="font-display text-xl font-bold text-[#111315] dark:text-zinc-100">
                  {editingPhotoId === 'new' ? 'Thêm ảnh điện thoại' : 'Chỉnh sửa ảnh'}
                </h2>
                <button
                  type="button"
                  onClick={() => setPhotoForm(null)}
                  className="text-sm text-zinc-500 cursor-pointer hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  Huỷ
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Tiêu đề ảnh
                  </label>
                  <input
                    type="text"
                    value={photoForm.title}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, title: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Tác giả / Người chụp (Author)
                  </label>
                  <input
                    type="text"
                    value={photoForm.authorName || ''}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, authorName: e.target.value })
                    }
                    placeholder={defaultAuthorName}
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Địa điểm
                  </label>
                  <input
                    type="text"
                    value={photoForm.location}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, location: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-3 space-y-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Đường dẫn ảnh (URL trực tiếp hoặc link chia sẻ Google Photos)
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={photoForm.imageUrl}
                      onChange={(e) => {
                        setPhotoResolveHint('');
                        setPhotoForm({ ...photoForm, imageUrl: e.target.value });
                      }}
                      placeholder="https://photos.app.goo.gl/... hoặc https://lh3.googleusercontent.com/..."
                      className="h-10 flex-1 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-mono text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                    />
                    {isGooglePhotosShareUrl(photoForm.imageUrl) && (
                      <button
                        type="button"
                        disabled={resolvingPhoto}
                        onClick={handleResolveGooglePhoto}
                        className="min-h-[40px] rounded-lg border border-[#2563EB] bg-white px-4 py-2 text-xs font-semibold text-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer hover:bg-blue-50 disabled:opacity-50 dark:border-[#60A5FA] dark:bg-[#1B1F24] dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
                      >
                        {resolvingPhoto
                          ? 'Đang lấy ảnh...'
                          : 'Lấy link ảnh gốc'}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Hỗ trợ dán trực tiếp link chia sẻ{' '}
                    <code className="font-mono text-[11px]">
                      photos.app.goo.gl/...
                    </code>{' '}
                    (hệ thống tự động trích xuất ảnh gốc khi bấm Lưu) hoặc link ảnh trực tiếp.
                  </p>
                  {photoResolveHint && (
                    <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                      {photoResolveHint}
                    </p>
                  )}
                  {photoForm.imageUrl &&
                    !isGooglePhotosShareUrl(photoForm.imageUrl) && (
                      <div className="mt-2 flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-700 dark:bg-[#1B1F24]">
                        <img
                          src={resolveAssetUrl(photoForm.imageUrl)}
                          alt="Xem trước ảnh"
                          referrerPolicy="no-referrer"
                          className="h-16 w-24 rounded-lg object-cover bg-zinc-200 dark:bg-zinc-800"
                        />
                        <span className="text-xs text-zinc-600 dark:text-zinc-300">
                          Ảnh xem trước sẵn sàng hiển thị.
                        </span>
                      </div>
                    )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Tiêu cự
                  </label>
                  <input
                    type="text"
                    value={photoForm.focalLength}
                    onChange={(e) =>
                      setPhotoForm({
                        ...photoForm,
                        focalLength: e.target.value,
                      })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Khẩu độ
                  </label>
                  <input
                    type="text"
                    value={photoForm.aperture}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, aperture: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    ISO
                  </label>
                  <input
                    type="text"
                    value={photoForm.iso}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, iso: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Câu chuyện phía sau bức ảnh (không bắt buộc)
                  </label>
                  <textarea
                    rows={2}
                    value={photoForm.story}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, story: e.target.value })
                    }
                    placeholder="Ghi chú bối cảnh chụp, ánh sáng hoặc cảm xúc của bức ảnh..."
                    className="w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Trạng thái hiển thị
                  </label>
                  <select
                    value={photoForm.published === false ? 'draft' : 'published'}
                    onChange={(e) =>
                      setPhotoForm({
                        ...photoForm,
                        published: e.target.value === 'published',
                      })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  >
                    <option value="published">Công khai trên trang</option>
                    <option value="draft">Lưu bản nháp (ẩn)</option>
                  </select>
                </div>
                <div className="md:col-span-2 flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer select-none dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={Boolean(photoForm.showOnOverview)}
                      onChange={(e) =>
                        setPhotoForm({
                          ...photoForm,
                          showOnOverview: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-zinc-300 text-[#2563EB] focus:ring-[#2563EB] dark:border-zinc-600 dark:bg-[#1B1F24]"
                    />
                    <span>Hiển thị ảnh này ở trang Tổng quan</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy || resolvingPhoto}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{resolvingPhoto ? 'Đang xử lý ảnh...' : 'Lưu ảnh'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 5: VIDEOS */}
      {activeTab === 'videos' && (
        <div className="space-y-6">
          {!videoForm ? (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Thêm video YouTube chỉ bằng cách dán đường dẫn video.
                </p>
                <button
                  type="button"
                  onClick={openNewVideo}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Thêm video YouTube</span>
                </button>
              </div>

              <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-[#14171B]">
                {videos.map((vid) => {
                  const overviewState = getOverviewDisplayState(vid, videos, 1);
                  return (
                    <div
                      key={vid.id}
                      className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <span>{vid.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{vid.duration}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Author: {vid.authorName?.trim() || profile.ownerName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>ID: {vid.youtubeId}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {vid.published === false ? 'Bản nháp' : 'Công khai'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              overviewState.visible
                                ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                : 'text-zinc-400 dark:text-zinc-500'
                            }
                          >
                            {overviewState.visible
                              ? 'Hiện ở Tổng quan'
                              : 'Ẩn khỏi Tổng quan'}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-[#111315] dark:text-zinc-100">
                          {vid.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleToggleOverviewVisibility(
                              'video',
                              vid,
                              videos,
                              1,
                              vid.title,
                            )
                          }
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                            overviewState.visible
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                              : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-[#111315] dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-[#1B1F24] dark:hover:text-zinc-100'
                          }`}
                        >
                          {overviewState.visible ? (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {overviewState.visible ? 'Tổng quan: Bật' : 'Tổng quan: Tắt'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewVideo(false);
                            setEditingVideoId(vid.id);
                            setVideoUrlInput(vid.youtubeId);
                            setVideoForm({
                              ...vid,
                              published: vid.published !== false,
                              showOnOverview: overviewState.visible,
                              authorName: vid.authorName || profile.ownerName,
                            });
                          }}
                          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-[#111315] cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-[#1B1F24]"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            await removeVideo(vid.id, {
                              actorName: defaultAuthorName,
                              itemTitle: vid.title,
                            });
                            await refreshSiteAndTimeline();
                            setBusy(false);
                            notifySuccess('Đã xoá video.');
                          }}
                          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 cursor-pointer hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          Xoá
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSaveVideo}
              className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#14171B]"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
                <h2 className="font-display text-xl font-bold text-[#111315] dark:text-zinc-100">
                  {editingVideoId === 'new' ? 'Thêm video YouTube' : 'Sửa video'}
                </h2>
                <button
                  type="button"
                  onClick={() => setVideoForm(null)}
                  className="text-sm text-zinc-500 cursor-pointer hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  Huỷ
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Link hoặc ID YouTube
                  </label>
                  <input
                    type="text"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Chuyên mục
                  </label>
                  <input
                    type="text"
                    value={videoForm.category}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, category: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Tiêu đề video
                  </label>
                  <input
                    type="text"
                    value={videoForm.title}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, title: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Tác giả / Người đăng (Author)
                  </label>
                  <input
                    type="text"
                    value={videoForm.authorName || ''}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, authorName: e.target.value })
                    }
                    placeholder={defaultAuthorName}
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Mô tả ngắn
                  </label>
                  <textarea
                    rows={2}
                    value={videoForm.description}
                    onChange={(e) =>
                      setVideoForm({
                        ...videoForm,
                        description: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Trạng thái hiển thị
                  </label>
                  <select
                    value={videoForm.published === false ? 'draft' : 'published'}
                    onChange={(e) =>
                      setVideoForm({
                        ...videoForm,
                        published: e.target.value === 'published',
                      })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  >
                    <option value="published">Công khai trên trang</option>
                    <option value="draft">Lưu bản nháp (ẩn)</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer select-none dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={Boolean(videoForm.showOnOverview)}
                      onChange={(e) =>
                        setVideoForm({
                          ...videoForm,
                          showOnOverview: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-zinc-300 text-[#2563EB] focus:ring-[#2563EB] dark:border-zinc-600 dark:bg-[#1B1F24]"
                    />
                    <span>Hiển thị video này ở trang Tổng quan</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Lưu video</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 6: COLLABORATORS (OWNER ONLY) */}
      {activeTab === 'collaborators' && isOwner && (
        <div className="space-y-6">
          <form
            onSubmit={handleInviteCollaborator}
            className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#14171B]"
          >
            <div className="space-y-1 border-b border-zinc-100 pb-4 dark:border-zinc-800">
              <h2 className="font-display text-xl font-bold text-[#111315] dark:text-zinc-100">
                Mời cộng tác viên qua Email Google
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Khi bạn thêm email vào danh sách, người được mời chỉ cần truy cập trang Quản trị CMS và đăng nhập bằng đúng tài khoản Google đó để viết bài Markdown, thêm sản phẩm, ảnh hoặc video dưới tên Author của riêng họ.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <label
                  htmlFor="collab-email"
                  className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Email Google của cộng tác viên
                </label>
                <input
                  id="collab-email"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="cong-tac-vien@gmail.com"
                  className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                />
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="collab-name"
                  className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Tên hiển thị (Author mặc định)
                </label>
                <input
                  id="collab-name"
                  type="text"
                  value={inviteDisplayName}
                  onChange={(e) => setInviteDisplayName(e.target.value)}
                  placeholder="Ví dụ: Minh Nguyễn"
                  className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="collab-role"
                  className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Vai trò phân quyền
                </label>
                <select
                  id="collab-role"
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as CollaboratorRole)
                  }
                  className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                >
                  <option value="editor">Biên tập viên (Nội dung)</option>
                  <option value="admin">Đồng quản trị (Cả Trang chủ)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Biên tập viên chỉ chỉnh sửa Bài viết, Sản phẩm, Ảnh & Video; không thể thay đổi thông tin chủ sở hữu hoặc mời thêm người khác.
              </span>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Lưu & cấp quyền cộng tác</span>
              </button>
            </div>
          </form>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#111315] dark:text-zinc-100">
                Danh sách cộng tác viên ({collaborators.length})
              </h3>
              {loadingCollaborators && (
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Đang tải...</span>
              )}
            </div>

            {collaborators.length === 0 ? (
              <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-[#14171B] dark:text-zinc-400">
                Chưa có cộng tác viên nào được mời. Nhập email Google phía trên để bắt đầu cộng tác.
              </div>
            ) : (
              <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-[#14171B]">
                {collaborators.map((collab) => {
                  const adminUrl =
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/admin`
                      : '/admin';
                  const mailSubject = encodeURIComponent(
                    `Mời cộng tác quản trị nội dung trên ${profile.brand}`,
                  );
                  const mailBody = encodeURIComponent(
                    `Xin chào ${collab.displayName || collab.email},\n\nBạn vừa được mời làm ${
                      collab.role === 'admin'
                        ? 'Đồng quản trị'
                        : 'Biên tập viên nội dung'
                    } trên ${profile.brand}.\n\nHãy mở đường dẫn sau và nhấn "Đăng nhập bằng Google" với tài khoản ${
                      collab.email
                    } để bắt đầu viết bài, đăng sản phẩm hoặc ảnh:\n${adminUrl}\n\nTrân trọng,\n${
                      profile.ownerName
                    }`,
                  );
                  const isActive = collab.status === 'active';

                  return (
                    <div
                      key={collab.email}
                      className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`font-semibold ${
                              isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {isActive ? 'Đang hoạt động' : 'Đã tạm khoá'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-zinc-500 dark:text-zinc-400">
                            {collab.role === 'admin'
                              ? 'Đồng quản trị'
                              : 'Biên tập viên'}
                          </span>
                          {collab.createdAt && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-zinc-500 dark:text-zinc-400">
                                Mời ngày {collab.createdAt}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="font-display text-base font-semibold text-[#111315] truncate dark:text-zinc-100">
                          {collab.displayName || collab.email.split('@')[0]}
                        </div>
                        <div className="font-mono text-xs text-zinc-600 truncate dark:text-zinc-400">
                          {collab.email}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={`Vai trò của ${collab.email}`}
                          disabled={busy}
                          value={collab.role}
                          onChange={(e) =>
                            handleUpdateCollaborator(collab, {
                              role: e.target.value as CollaboratorRole,
                            })
                          }
                          className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                        >
                          <option value="editor">Biên tập viên</option>
                          <option value="admin">Đồng quản trị</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleCopyInviteLink(collab.email)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 whitespace-nowrap cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
                        >
                          {copiedInviteEmail === collab.email ? (
                            <>
                              <Check
                                className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]"
                                aria-hidden="true"
                              />
                              <span>Đã chép link</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Chép link mời</span>
                            </>
                          )}
                        </button>

                        <a
                          href={`mailto:${collab.email}?subject=${mailSubject}&body=${mailBody}`}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-[#2563EB] whitespace-nowrap hover:bg-blue-50 dark:border-zinc-700 dark:text-[#60A5FA] dark:hover:bg-blue-950/40"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Gửi email mời</span>
                        </a>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleUpdateCollaborator(collab, {
                              status: isActive ? 'revoked' : 'active',
                            })
                          }
                          className="inline-flex min-h-[36px] items-center rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 whitespace-nowrap cursor-pointer hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
                        >
                          {isActive ? 'Tạm khoá' : 'Kích hoạt lại'}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveCollaborator(collab.email)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 whitespace-nowrap cursor-pointer hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xoá</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      {/* TAB 7: TIMELINE HISTORY & PUBLISH LOG */}
      {activeTab === 'timeline' && (
        <div className="space-y-6">
          {/* Header & Actions */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-[#14171B]">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#111315] dark:text-zinc-100">
                <History className="h-5 w-5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold">
                  Timeline lịch sử & thay đổi trang web
                </h2>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Mọi thao tác thêm mới, chỉnh sửa chi tiết, xoá hoặc xuất bản (Publish) nội dung lên Firestore đều được tự động lưu mốc thời gian và nội dung thay đổi tại đây.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={loadingTimeline || busy}
                onClick={() => loadTimelineLogs()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#111315] whitespace-nowrap shrink-0 cursor-pointer hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingTimeline ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Làm mới</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNoteForm((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1D4ED8]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {showNoteForm ? 'Đóng biểu mẫu' : 'Ghi mốc thay đổi'}
                </span>
              </button>
            </div>
          </div>

          {/* Optional Manual Milestone Form */}
          {showNoteForm && (
            <form
              onSubmit={handleRecordTimelineNote}
              className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#14171B]"
            >
              <div className="border-b border-zinc-100 pb-3 dark:border-zinc-800">
                <h3 className="font-display text-lg font-bold text-[#111315] dark:text-zinc-100">
                  Ghi nhận mốc Publish hoặc thay đổi thủ công
                </h3>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Dùng khi bạn muốn lưu thêm nhật ký phát hành giao diện, sửa cấu hình hệ thống hoặc ghi chú vận hành trang.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label
                    htmlFor="timeline-note-title"
                    className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Tiêu đề thay đổi / phiên bản
                  </label>
                  <input
                    id="timeline-note-title"
                    type="text"
                    required
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Ví dụ: Publish giao diện mới & cập nhật mục Blog"
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                  />
                </div>

                <div className="md:col-span-3">
                  <label
                    htmlFor="timeline-note-category"
                    className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Phạm vi
                  </label>
                  <select
                    id="timeline-note-category"
                    value={noteCategory}
                    onChange={(e) =>
                      setNoteCategory(e.target.value as TimelineEntityType)
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  >
                    <option value="site">Hệ thống trang</option>
                    <option value="profile">Trang chủ & MXH</option>
                    <option value="post">Bài viết Blog</option>
                    <option value="product">Sản phẩm</option>
                    <option value="photo">Ảnh</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label
                    htmlFor="timeline-note-published"
                    className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Loại ghi nhận
                  </label>
                  <select
                    id="timeline-note-published"
                    value={notePublished ? 'publish' : 'note'}
                    onChange={(e) =>
                      setNotePublished(e.target.value === 'publish')
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:focus:border-[#60A5FA]"
                  >
                    <option value="publish">Đã Publish công khai</option>
                    <option value="note">Ghi chú nội bộ</option>
                  </select>
                </div>

                <div className="md:col-span-12">
                  <label
                    htmlFor="timeline-note-summary"
                    className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Chi tiết những thay đổi
                  </label>
                  <textarea
                    id="timeline-note-summary"
                    rows={3}
                    value={noteSummary}
                    onChange={(e) => setNoteSummary(e.target.value)}
                    placeholder="Mô tả những hạng mục vừa được thay đổi hoặc xuất bản..."
                    className="w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-700 dark:bg-[#1B1F24] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowNoteForm(false)}
                  className="min-h-[38px] rounded-lg border border-zinc-200 px-4 py-1.5 text-sm font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#1B1F24]"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-1.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Lưu vào Timeline</span>
                </button>
              </div>
            </form>
          )}

          {/* Search & Filter Toolbar */}
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div
              role="tablist"
              aria-label="Lọc lịch sử Timeline"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-200/70 p-1 dark:border dark:border-zinc-800 dark:bg-[#14171B]"
            >
              {(
                [
                  { id: 'all', label: `Tất cả (${timelineCounts.all})` },
                  {
                    id: 'published',
                    label: `Đã Publish (${timelineCounts.published})`,
                  },
                  {
                    id: 'edits',
                    label: `Chỉnh sửa / Nháp (${timelineCounts.edits})`,
                  },
                  { id: 'deletes', label: `Xoá (${timelineCounts.deletes})` },
                ] as const
              ).map((filterItem) => {
                const isSelected = timelineFilter === filterItem.id;
                return (
                  <button
                    key={filterItem.id}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    onClick={() => setTimelineFilter(filterItem.id)}
                    className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-white text-[#111315] shadow-xs dark:bg-[#242931] dark:text-zinc-100'
                        : 'text-zinc-600 hover:text-[#111315] dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    {filterItem.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-80">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={timelineQuery}
                onChange={(e) => setTimelineQuery(e.target.value)}
                placeholder="Tìm tiêu đề, thay đổi, tác giả..."
                className="h-10 w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-sm text-[#111315] focus:border-[#2563EB] focus:outline-none dark:border-zinc-800 dark:bg-[#14171B] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#60A5FA]"
              />
            </div>
          </div>

          {/* Timeline Entries */}
          {loadingTimeline && timelineLogs.length === 0 ? (
            <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-[#14171B]">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="space-y-2.5 p-5 animate-pulse">
                  <div className="h-3.5 w-64 rounded bg-zinc-200 dark:bg-zinc-800" />
                  <div className="h-5 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
                  <div className="h-4 w-4/5 rounded bg-zinc-100 dark:bg-zinc-800/70" />
                </div>
              ))}
            </div>
          ) : filteredTimelineLogs.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-[#14171B]">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {timelineLogs.length === 0
                  ? 'Chưa có mốc lịch sử nào được ghi lại. Hãy chỉnh sửa hoặc Publish một bài viết, sản phẩm hay bấm "Ghi mốc thay đổi" để bắt đầu.'
                  : 'Không có mốc thay đổi nào khớp với bộ lọc hoặc từ khoá tìm kiếm.'}
              </p>
              {(timelineFilter !== 'all' || timelineQuery.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setTimelineFilter('all');
                    setTimelineQuery('');
                  }}
                  className="mt-4 inline-flex min-h-[36px] items-center rounded-lg border border-zinc-200 px-3.5 py-1.5 text-xs font-medium text-[#111315] cursor-pointer hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-[#1B1F24]"
                >
                  Xoá bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-[#14171B]">
              {filteredTimelineLogs.map((entry) => {
                const actionMeta: Record<
                  TimelineAction,
                  { label: string; colorClass: string }
                > = {
                  publish: { label: 'Xuất bản', colorClass: 'text-[#2563EB] dark:text-[#60A5FA]' },
                  create: {
                    label: 'Tạo mới',
                    colorClass: 'text-emerald-700 dark:text-emerald-400',
                  },
                  update: { label: 'Cập nhật', colorClass: 'text-zinc-800 dark:text-zinc-200' },
                  delete: { label: 'Xoá', colorClass: 'text-red-600 dark:text-red-400' },
                  sync: { label: 'Đồng bộ mẫu', colorClass: 'text-[#2563EB] dark:text-[#60A5FA]' },
                  note: { label: 'Ghi chú', colorClass: 'text-zinc-700 dark:text-zinc-300' },
                };
                const entityLabelMap: Record<TimelineEntityType, string> = {
                  post: 'Bài viết',
                  product: 'Sản phẩm',
                  photo: 'Ảnh',
                  video: 'Video',
                  profile: 'Trang chủ & MXH',
                  collaborator: 'Cộng tác viên',
                  site: 'Hệ thống trang',
                };
                const meta = actionMeta[entry.action] || actionMeta.update;
                const entityLabel =
                  entityLabelMap[entry.entityType] || 'Hệ thống trang';

                return (
                  <div
                    key={entry.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <time
                          dateTime={new Date(entry.createdAtMs).toISOString()}
                          className="font-mono tabular-nums text-zinc-600 dark:text-zinc-300"
                        >
                          {entry.createdAtFormatted}
                        </time>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${meta.colorClass}`}>
                          {meta.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          {entityLabel}
                        </span>
                        {entry.published && entry.action !== 'publish' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#2563EB] dark:text-[#60A5FA]">
                              Đã Publish
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="text-zinc-600 dark:text-zinc-400">
                          Người thực hiện:{' '}
                          <span className="font-medium text-[#111315] dark:text-zinc-200">
                            {entry.actorName}
                          </span>
                          {entry.actorEmail ? ` (${entry.actorEmail})` : ''}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-semibold text-[#111315] dark:text-zinc-100">
                        {entry.entityTitle}
                      </h3>

                      {entry.summary && (
                        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {entry.summary}
                        </p>
                      )}
                    </div>

                    {isOwner && (
                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteTimelineLog(entry.id)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 whitespace-nowrap shrink-0 cursor-pointer hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xoá</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
