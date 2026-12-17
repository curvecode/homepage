import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  Check,
  Database,
  Edit3,
  ExternalLink,
  LogIn,
  LogOut,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ADMIN_EMAIL, auth, googleProvider } from '../firebase';
import {
  MERMAID_FLOWCHART_SNIPPET,
  MERMAID_SEQUENCE_SNIPPET,
} from '../utils/mermaidSnippets';
import { MarkdownRenderer } from './MarkdownRenderer';
import {
  removePhoto,
  removePost,
  removeProduct,
  removeVideo,
  savePhoto,
  savePost,
  saveProduct,
  saveSiteProfile,
  saveVideo,
  seedStarterContentToFirestore,
} from '../services/cmsService';
import {
  BlogPost,
  PhotoItem,
  ProductItem,
  SiteProfileData,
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
} from '../utils/googlePhotosResolver';

interface AdminDashboardViewProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  profile: SiteProfileData;
  products: ProductItem[];
  posts: BlogPost[];
  photos: PhotoItem[];
  videos: VideoItem[];
  hasCloudData: boolean;
  onRefreshFromCloud: () => Promise<void>;
}

type AdminTab = 'profile' | 'posts' | 'products' | 'photos' | 'videos';

export function AdminDashboardView({
  user,
  authReady,
  isAdmin,
  profile,
  products,
  posts,
  photos,
  videos,
  hasCloudData,
  onRefreshFromCloud,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('posts');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [busy, setBusy] = useState(false);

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
    if (!user) return;
    setBusy(true);
    setErrorMessage('');
    try {
      await seedStarterContentToFirestore(user.uid);
      await onRefreshFromCloud();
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
      await saveSiteProfile(profileForm, user.uid);
      await onRefreshFromCloud();
      notifySuccess('Đã cập nhật thông tin trang tổng quan & mạng xã hội.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi lưu thông tin trang.',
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
    });
  };

  const openEditPost = (post: BlogPost) => {
    setIsNewPost(false);
    setEditingPostId(post.id);
    setPostTagsText(post.tags.join(', '));
    setPostForm({ ...post, published: post.published !== false });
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

      await savePost(
        {
          ...postForm,
          id: isNewPost ? computedSlug : postForm.id,
          slug: computedSlug,
          youtubeId: parsedYt || undefined,
          tags: tags.length > 0 ? tags : ['Markdown'],
        },
        user.uid,
        isNewPost,
      );
      await onRefreshFromCloud();
      setEditingPostId(null);
      setPostForm(null);
      notifySuccess('Đã lưu bài viết lên Firestore.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Lỗi khi lưu bài viết.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    setBusy(true);
    setErrorMessage('');
    try {
      await removePost(id);
      await onRefreshFromCloud();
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
    });
  };

  const openEditProduct = (product: ProductItem) => {
    setIsNewProduct(false);
    setEditingProductId(product.id);
    setProductStackText(product.stack.join(', '));
    setProductHighlightsText(product.highlights.join('\n'));
    setProductForm({ ...product, published: product.published !== false });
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
      await saveProduct(
        {
          ...productForm,
          id: isNewProduct
            ? slugifyVietnamese(productForm.name)
            : productForm.id,
          stack,
          highlights,
        },
        user.uid,
        isNewProduct,
      );
      await onRefreshFromCloud();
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
        },
        user.uid,
        isNewPhoto,
      );
      await onRefreshFromCloud();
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
        },
        user.uid,
        isNewVideo,
      );
      await onRefreshFromCloud();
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

  if (!authReady) {
    return (
      <div className="py-20 text-center text-sm text-zinc-500">
        Đang kiểm tra phiên đăng nhập Firebase...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto my-12 max-w-xl rounded-2xl border border-zinc-200 bg-white p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-[#111315]">
          Trang quản trị nội dung (Firebase CMS)
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600">
          Đăng nhập bằng tài khoản Google quản trị (
          <code className="font-mono text-xs text-[#111315]">
            {ADMIN_EMAIL}
          </code>
          ) để thêm, sửa hoặc xoá trực tiếp thông tin giới thiệu, sản phẩm, bài viết Markdown, ảnh điện thoại và video YouTube mà không cần sửa code.
        </p>

        {errorMessage && (
          <p className="mt-4 text-xs font-medium text-red-600">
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

  if (!isAdmin) {
    return (
      <div className="mx-auto my-12 max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center">
        <ShieldAlert
          className="mx-auto h-8 w-8 text-red-600"
          aria-hidden="true"
        />
        <h1 className="mt-3 font-display text-xl font-bold text-[#111315]">
          Không có quyền quản trị
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Tài khoản <span className="font-medium">{user.email}</span> chỉ có quyền xem công khai. Chỉ email{' '}
          <code className="font-mono text-xs text-[#111315]">
            {ADMIN_EMAIL}
          </code>{' '}
          mới được phép ghi vào Firestore.
        </p>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-6 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-[#111315] cursor-pointer hover:bg-zinc-50"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Đăng xuất & đổi tài khoản</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 py-10">
      {/* Top Admin Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 lg:flex-row lg:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111315]">
            Quản trị nội dung CurveCode
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Đang đăng nhập: <span className="font-medium">{user.email}</span> · Mọi thay đổi được lưu trực tiếp trên Firebase Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedCloud}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#111315] cursor-pointer hover:bg-zinc-50 disabled:opacity-50"
          >
            <Database className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <span>
              {hasCloudData
                ? 'Khôi phục dữ liệu mẫu lên Cloud'
                : 'Đồng bộ dữ liệu mẫu lên Firestore'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Mục quản trị"
        className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-200/70 p-1"
      >
        {(
          [
            { id: 'posts', label: `Bài viết (${posts.length})` },
            { id: 'profile', label: 'Trang chủ & MXH' },
            { id: 'products', label: `Sản phẩm (${products.length})` },
            { id: 'photos', label: `Ảnh (${photos.length})` },
            { id: 'videos', label: `Video (${videos.length})` },
          ] as { id: AdminTab; label: string }[]
        ).map((tab) => {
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
                  ? 'bg-white text-[#111315] shadow-xs'
                  : 'text-zinc-600 hover:text-[#111315]'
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
          className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Tên thương hiệu (Header)
              </label>
              <input
                type="text"
                value={profileForm.brand}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, brand: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Vai trò / Dòng giới thiệu phụ
              </label>
              <input
                type="text"
                value={profileForm.role}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, role: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Tiêu đề lớn trang chủ (Hero Headline)
              </label>
              <input
                type="text"
                value={profileForm.headline}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, headline: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Giới thiệu bản thân
              </label>
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bio: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-200 p-3 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Link GitHub
              </label>
              <input
                type="url"
                value={profileForm.githubUrl}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, githubUrl: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Link YouTube
              </label>
              <input
                type="url"
                value={profileForm.youtubeUrl}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, youtubeUrl: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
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
                className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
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
                className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Ảnh đại diện Hero (URL)
              </label>
              <input
                type="text"
                value={profileForm.heroImage}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, heroImage: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm font-mono focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-zinc-100 pt-4">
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
                <p className="text-sm text-zinc-600">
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

              <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
                {posts.map((post) => (
                  <div
                    key={post.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span className="font-medium text-[#2563EB]">
                          {post.categoryLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.publishedAt}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {post.published === false ? 'Bản nháp' : 'Công khai'}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#111315]">
                        {post.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => downloadPostAsMarkdown(post)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tải .md</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditPost(post)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-[#111315] cursor-pointer hover:bg-zinc-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Chỉnh sửa</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeletePost(post.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 cursor-pointer hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Xoá</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSavePost}
              className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
                <h2 className="font-display text-xl font-bold text-[#111315]">
                  {isNewPost ? 'Tạo bài viết Markdown mới' : `Chỉnh sửa: ${postForm.title}`}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPostId(null);
                    setPostForm(null);
                  }}
                  className="text-sm font-medium text-zinc-500 cursor-pointer hover:text-[#111315]"
                >
                  Huỷ
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Tiêu đề bài viết
                  </label>
                  <input
                    type="text"
                    value={postForm.title}
                    onChange={(e) =>
                      setPostForm({ ...postForm, title: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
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
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="computer-science">Kiến thức máy tính</option>
                    <option value="cooking">Công thức nấu ăn</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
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
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="published">Công khai trên trang</option>
                    <option value="draft">Lưu bản nháp (ẩn)</option>
                  </select>
                </div>
                <div className="md:col-span-8">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Mô tả ngắn (Excerpt)
                  </label>
                  <input
                    type="text"
                    value={postForm.excerpt}
                    onChange={(e) =>
                      setPostForm({ ...postForm, excerpt: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Link/ID YouTube đính kèm
                  </label>
                  <input
                    type="text"
                    value={postForm.youtubeId || ''}
                    onChange={(e) =>
                      setPostForm({ ...postForm, youtubeId: e.target.value })
                    }
                    placeholder="https://youtu.be/..."
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-6">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Ảnh bìa (URL tuỳ chọn)
                  </label>
                  <input
                    type="text"
                    value={postForm.coverImage || ''}
                    onChange={(e) =>
                      setPostForm({ ...postForm, coverImage: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm font-mono focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-6">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Thẻ (ngăn cách bằng dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={postTagsText}
                    onChange={(e) => setPostTagsText(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-zinc-600">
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
                        className="rounded border border-zinc-200 px-2 py-0.5 text-zinc-700 cursor-pointer hover:bg-zinc-100"
                      >
                        + H2
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPostForm({
                            ...postForm,
                            content: `${postForm.content}\n\n${MERMAID_FLOWCHART_SNIPPET}`,
                          })
                        }
                        className="rounded border border-zinc-200 px-2 py-0.5 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50"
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
                        className="rounded border border-zinc-200 px-2 py-0.5 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50"
                      >
                        + Sequence
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={16}
                    value={postForm.content}
                    onChange={(e) =>
                      setPostForm({ ...postForm, content: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] p-4 font-mono text-sm leading-relaxed focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div className="max-h-[450px] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-5">
                  <div className="mb-3 text-xs font-medium text-zinc-400">
                    Xem trước Markdown & Mermaid
                  </div>
                  <MarkdownRenderer content={postForm.content} />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPostId(null);
                    setPostForm(null);
                  }}
                  className="min-h-[42px] rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 cursor-pointer hover:bg-zinc-50"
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
                <p className="text-sm text-zinc-600">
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

              <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
                {products.map((prod) => (
                  <div
                    key={prod.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="text-xs text-zinc-500">
                        {prod.categoryLabel} · {prod.year} ·{' '}
                        {prod.stack.join(' / ')}
                      </div>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[#111315]">
                        {prod.name}
                      </h3>
                      <p className="text-sm text-zinc-600">{prod.tagline}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditProduct(prod)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-[#111315] cursor-pointer hover:bg-zinc-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sửa</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          await removeProduct(prod.id);
                          await onRefreshFromCloud();
                          setBusy(false);
                          notifySuccess('Đã xoá sản phẩm.');
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 cursor-pointer hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Xoá</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSaveProduct}
              className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <h2 className="font-display text-xl font-bold text-[#111315]">
                  {editingProductId === 'new'
                    ? 'Thêm sản phẩm mới'
                    : `Sửa sản phẩm: ${productForm.name}`}
                </h2>
                <button
                  type="button"
                  onClick={() => setProductForm(null)}
                  className="text-sm text-zinc-500 cursor-pointer hover:text-[#111315]"
                >
                  Huỷ
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Tên sản phẩm
                  </label>
                  <input
                    type="text"
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm({ ...productForm, name: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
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
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  >
                    <option value="devtools">Công cụ Dev</option>
                    <option value="web">Web & Blog</option>
                    <option value="utility">Tiện ích</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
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
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div className="md:col-span-2 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-medium text-zinc-600">
                        Mô tả chi tiết (Hỗ trợ Markdown & Mermaid) ·{' '}
                        <span className="font-mono tabular-nums text-zinc-400">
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
                          className="rounded border border-zinc-200 px-2 py-0.5 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50"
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
                          className="rounded border border-zinc-200 px-2 py-0.5 font-medium text-[#2563EB] cursor-pointer hover:bg-blue-50"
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
                      className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3.5 font-mono text-sm leading-relaxed focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div className="max-h-[290px] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-4">
                    <div className="mb-2 text-xs font-medium text-zinc-400">
                      Xem trước mô tả sản phẩm
                    </div>
                    {productForm.description.trim() ? (
                      <MarkdownRenderer content={productForm.description} />
                    ) : (
                      <p className="text-xs text-zinc-400">
                        Nhập mô tả Markdown hoặc chèn sơ đồ Mermaid để xem trước tại đây.
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Công nghệ (ngăn cách dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={productStackText}
                    onChange={(e) => setProductStackText(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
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
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Điểm nổi bật (mỗi dòng 1 ý)
                  </label>
                  <textarea
                    rows={3}
                    value={productHighlightsText}
                    onChange={(e) => setProductHighlightsText(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 p-3 text-sm"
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
                <p className="text-sm text-zinc-600">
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
                {photos.map((ph) => (
                  <div
                    key={ph.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={resolveAssetUrl(ph.imageUrl)}
                        alt={ph.title}
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-semibold text-[#111315] truncate">
                          {ph.title}
                        </h3>
                        <p className="text-xs text-zinc-500 font-mono">
                          {ph.focalLength} · {ph.aperture} · {ph.iso}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewPhoto(false);
                          setEditingPhotoId(ph.id);
                          setPhotoForm({ ...ph });
                        }}
                        className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-zinc-50"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          await removePhoto(ph.id);
                          await onRefreshFromCloud();
                          setBusy(false);
                          notifySuccess('Đã xoá ảnh.');
                        }}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 cursor-pointer hover:bg-red-50"
                      >
                        Xoá
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSavePhoto}
              className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <h2 className="font-display text-xl font-bold text-[#111315]">
                  {editingPhotoId === 'new' ? 'Thêm ảnh điện thoại' : 'Chỉnh sửa ảnh'}
                </h2>
                <button
                  type="button"
                  onClick={() => setPhotoForm(null)}
                  className="text-sm text-zinc-500 cursor-pointer"
                >
                  Huỷ
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Tiêu đề ảnh
                  </label>
                  <input
                    type="text"
                    value={photoForm.title}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, title: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Địa điểm
                  </label>
                  <input
                    type="text"
                    value={photoForm.location}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, location: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div className="md:col-span-3 space-y-2">
                  <label className="block text-xs font-medium text-zinc-600">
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
                      className="h-10 flex-1 rounded-lg border border-zinc-200 px-3 text-sm font-mono focus:border-[#2563EB] focus:outline-none"
                    />
                    {isGooglePhotosShareUrl(photoForm.imageUrl) && (
                      <button
                        type="button"
                        disabled={resolvingPhoto}
                        onClick={handleResolveGooglePhoto}
                        className="min-h-[40px] rounded-lg border border-[#2563EB] bg-white px-4 py-2 text-xs font-semibold text-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer hover:bg-blue-50 disabled:opacity-50"
                      >
                        {resolvingPhoto
                          ? 'Đang lấy ảnh...'
                          : 'Lấy link ảnh gốc'}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500">
                    Hỗ trợ dán trực tiếp link chia sẻ{' '}
                    <code className="font-mono text-[11px]">
                      photos.app.goo.gl/...
                    </code>{' '}
                    (hệ thống tự động trích xuất ảnh gốc khi bấm Lưu) hoặc link ảnh trực tiếp.
                  </p>
                  {photoResolveHint && (
                    <p className="text-xs font-medium text-[#2563EB]">
                      {photoResolveHint}
                    </p>
                  )}
                  {photoForm.imageUrl &&
                    !isGooglePhotosShareUrl(photoForm.imageUrl) && (
                      <div className="mt-2 flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5">
                        <img
                          src={resolveAssetUrl(photoForm.imageUrl)}
                          alt="Xem trước ảnh"
                          referrerPolicy="no-referrer"
                          className="h-16 w-24 rounded-lg object-cover bg-zinc-200"
                        />
                        <span className="text-xs text-zinc-600">
                          Ảnh xem trước sẵn sàng hiển thị.
                        </span>
                      </div>
                    )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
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
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Khẩu độ
                  </label>
                  <input
                    type="text"
                    value={photoForm.aperture}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, aperture: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    ISO
                  </label>
                  <input
                    type="text"
                    value={photoForm.iso}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, iso: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Câu chuyện phía sau bức ảnh (không bắt buộc)
                  </label>
                  <textarea
                    rows={2}
                    value={photoForm.story}
                    onChange={(e) =>
                      setPhotoForm({ ...photoForm, story: e.target.value })
                    }
                    placeholder="Ghi chú bối cảnh chụp, ánh sáng hoặc cảm xúc của bức ảnh..."
                    className="w-full rounded-lg border border-zinc-200 p-3 text-sm"
                  />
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
                <p className="text-sm text-zinc-600">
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

              <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
                {videos.map((vid) => (
                  <div
                    key={vid.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="text-xs text-zinc-500">
                        {vid.category} · {vid.duration} · ID: {vid.youtubeId}
                      </div>
                      <h3 className="mt-1 font-display text-base font-semibold text-[#111315]">
                        {vid.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewVideo(false);
                          setEditingVideoId(vid.id);
                          setVideoUrlInput(vid.youtubeId);
                          setVideoForm({ ...vid });
                        }}
                        className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-zinc-50"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          await removeVideo(vid.id);
                          await onRefreshFromCloud();
                          setBusy(false);
                          notifySuccess('Đã xoá video.');
                        }}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 cursor-pointer hover:bg-red-50"
                      >
                        Xoá
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSaveVideo}
              className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <h2 className="font-display text-xl font-bold text-[#111315]">
                  {editingVideoId === 'new' ? 'Thêm video YouTube' : 'Sửa video'}
                </h2>
                <button
                  type="button"
                  onClick={() => setVideoForm(null)}
                  className="text-sm text-zinc-500 cursor-pointer"
                >
                  Huỷ
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Link hoặc ID YouTube
                  </label>
                  <input
                    type="text"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Chuyên mục
                  </label>
                  <input
                    type="text"
                    value={videoForm.category}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, category: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
                    Tiêu đề video
                  </label>
                  <input
                    type="text"
                    value={videoForm.title}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, title: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-zinc-600">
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
                    className="w-full rounded-lg border border-zinc-200 p-3 text-sm"
                  />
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
    </div>
  );
}
