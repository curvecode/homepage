import { User, onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { BlogView } from './components/BlogView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MarkdownComposerModal } from './components/MarkdownComposerModal';
import { MediaGalleryView } from './components/MediaGalleryView';
import { OverviewSection } from './components/OverviewSection';
import { ProductsView } from './components/ProductsView';
import {
  INITIAL_BLOG_POSTS,
  MOBILE_PHOTOS,
  PRODUCTS,
  YOUTUBE_VIDEOS,
} from './data/siteData';
import { ADMIN_EMAIL, auth, testConnection } from './firebase';
import {
  DEFAULT_SITE_PROFILE,
  fetchPhotos,
  fetchPosts,
  fetchProducts,
  fetchSiteProfile,
  fetchVideos,
  savePost,
} from './services/cmsService';
import {
  BlogPost,
  NavSection,
  PhotoItem,
  ProductItem,
  SiteProfileData,
  VideoItem,
} from './types';
import { resolveAssetUrl } from './utils/assetUrl';
import {
  DeepLinkTarget,
  buildSectionPath,
  parseDeepLinkFromLocation,
} from './utils/shareUrl';

const CUSTOM_POSTS_STORAGE_KEY = 'curvecode_custom_markdown_posts_v1';
const DEFAULT_PAGE_TITLE =
  'CurveCode — Sản phẩm, Blog Markdown & Nhiếp ảnh di động';

export default function App() {
  const [initialDeepLink] = useState(parseDeepLinkFromLocation);
  const [activeSection, setActiveSection] = useState<NavSection>(
    initialDeepLink.section,
  );
  const [pendingTarget, setPendingTarget] = useState<DeepLinkTarget | null>(
    initialDeepLink.target,
  );
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(
    null,
  );
  const [composerOpen, setComposerOpen] = useState(false);

  // Firebase Auth state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const isAdmin = Boolean(
    user && user.email === ADMIN_EMAIL && user.emailVerified,
  );

  // CMS Content states (start empty while loading from Firestore to prevent sample data flash)
  const [profile, setProfile] = useState<SiteProfileData>(DEFAULT_SITE_PROFILE);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [cloudPosts, setCloudPosts] = useState<BlogPost[] | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [hasCloudData, setHasCloudData] = useState(false);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const fetchedForAdminRef = useRef<boolean | null>(null);

  const [localDraftPosts, setLocalDraftPosts] = useState<BlogPost[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_POSTS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as BlogPost[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        CUSTOM_POSTS_STORAGE_KEY,
        JSON.stringify(localDraftPosts),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [localDraftPosts]);

  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const refreshFromCloud = useCallback(
    async (includeDraftsOverride?: boolean) => {
      const includeDrafts = includeDraftsOverride ?? isAdmin;
      try {
        const [
          cloudProfile,
          fetchedProducts,
          fetchedPosts,
          fetchedPhotos,
          fetchedVideos,
        ] = await Promise.all([
          fetchSiteProfile().catch(() => null),
          fetchProducts(includeDrafts).catch(() => null),
          fetchPosts(includeDrafts).catch(() => null),
          fetchPhotos(includeDrafts).catch(() => null),
          fetchVideos(includeDrafts).catch(() => null),
        ]);

        let foundAny = false;
        if (cloudProfile) {
          setProfile(cloudProfile);
          foundAny = true;
        }
        if (fetchedProducts && fetchedProducts.length > 0) {
          setProducts(fetchedProducts);
          foundAny = true;
        } else {
          setProducts([]);
        }
        if (fetchedPosts && fetchedPosts.length > 0) {
          setCloudPosts(fetchedPosts);
          foundAny = true;
        } else {
          setCloudPosts(null);
        }
        if (fetchedPhotos && fetchedPhotos.length > 0) {
          setPhotos(fetchedPhotos);
          foundAny = true;
        } else {
          setPhotos([]);
        }
        if (fetchedVideos && fetchedVideos.length > 0) {
          setVideos(fetchedVideos);
          foundAny = true;
        } else {
          setVideos([]);
        }
        setHasCloudData(foundAny);
      } catch {
        // Keep empty/fallback handling after cloudLoaded is marked true
      } finally {
        setCloudLoaded(true);
      }
    },
    [isAdmin],
  );

  // Start fetching public published content immediately on mount without waiting for Auth
  useEffect(() => {
    if (fetchedForAdminRef.current === null) {
      fetchedForAdminRef.current = false;
      refreshFromCloud(false);
    }
  }, [refreshFromCloud]);

  // If auth resolves to admin, silently re-fetch including drafts
  useEffect(() => {
    if (!authReady) return;
    if (isAdmin && fetchedForAdminRef.current !== true) {
      fetchedForAdminRef.current = true;
      refreshFromCloud(true);
    }
  }, [authReady, isAdmin, refreshFromCloud]);

  const isLoadingContent = !cloudLoaded;

  const effectiveProducts = !cloudLoaded
    ? []
    : hasCloudData
      ? products
      : PRODUCTS;

  const effectivePosts = !cloudLoaded
    ? localDraftPosts
    : hasCloudData
      ? [...localDraftPosts, ...(cloudPosts ?? [])]
      : [...localDraftPosts, ...INITIAL_BLOG_POSTS];

  const effectivePhotos = !cloudLoaded
    ? []
    : hasCloudData
      ? photos
      : MOBILE_PHOTOS;

  const effectiveVideos = !cloudLoaded
    ? []
    : hasCloudData
      ? videos
      : YOUTUBE_VIDEOS;

  const allPosts = effectivePosts;

  useEffect(() => {
    if (!pendingTarget) return;
    if (pendingTarget.type === 'post') {
      const matched = allPosts.find(
        (p) => p.slug === pendingTarget.value || p.id === pendingTarget.value,
      );
      if (matched) {
        setSelectedPost(matched);
        setActiveSection('blog');
        setPendingTarget(null);
      } else if (cloudLoaded) {
        setPendingTarget(null);
      }
    } else if (pendingTarget.type === 'product') {
      const matched = effectiveProducts.find((p) => p.id === pendingTarget.value);
      if (matched) {
        setSelectedProduct(matched);
        setActiveSection('products');
        setPendingTarget(null);
      } else if (cloudLoaded) {
        setPendingTarget(null);
      }
    }
  }, [pendingTarget, allPosts, effectiveProducts, cloudLoaded]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const parsed = parseDeepLinkFromLocation();
      setActiveSection(parsed.section);
      setPendingTarget(parsed.target);
      if (!parsed.target) {
        setSelectedPost(null);
        setSelectedProduct(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || pendingTarget) return;

    const nextPath = buildSectionPath(activeSection, {
      postSlug: activeSection === 'blog' ? selectedPost?.slug : undefined,
      productId:
        activeSection === 'products' ? selectedProduct?.id : undefined,
    });

    const params = new URLSearchParams(window.location.search);
    params.delete('post');
    params.delete('product');
    const nextQuery = params.toString();

    const nextUrl = `${nextPath}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [activeSection, selectedPost, selectedProduct, pendingTarget]);

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const defaultDesc =
      profile.bio ||
      'Trang tổng quan cá nhân của CurveCode: giới thiệu sản phẩm phần mềm, bài viết Markdown về kiến thức máy tính, công thức nấu ăn, thư viện ảnh điện thoại và video YouTube.';
    const defaultImg = `${window.location.origin}${resolveAssetUrl(profile.heroImage || 'og-cover.jpg')}`;

    let nextTitle = DEFAULT_PAGE_TITLE;
    let nextDesc = defaultDesc;
    let nextImage = defaultImg;

    if (activeSection === 'blog' && selectedPost) {
      nextTitle = `${selectedPost.title} — ${profile.brand}`;
      nextDesc = selectedPost.excerpt || defaultDesc;
      if (selectedPost.coverImage) {
        const resolved = resolveAssetUrl(selectedPost.coverImage);
        nextImage = resolved.startsWith('http')
          ? resolved
          : `${window.location.origin}${resolved}`;
      }
    } else if (activeSection === 'products' && selectedProduct) {
      nextTitle = `${selectedProduct.name} — ${profile.brand}`;
      nextDesc = selectedProduct.tagline || selectedProduct.description || defaultDesc;
      if (selectedProduct.imageUrl) {
        const resolved = resolveAssetUrl(selectedProduct.imageUrl);
        nextImage = resolved.startsWith('http')
          ? resolved
          : `${window.location.origin}${resolved}`;
      }
    }

    document.title = nextTitle;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', nextDesc);
    setMeta('meta[property="og:title"]', nextTitle);
    setMeta('meta[property="og:description"]', nextDesc);
    setMeta('meta[property="og:image"]', nextImage);
    setMeta('meta[name="twitter:title"]', nextTitle);
    setMeta('meta[name="twitter:description"]', nextDesc);
    setMeta('meta[name="twitter:image"]', nextImage);
  }, [activeSection, selectedPost, selectedProduct, profile.brand, profile.bio, profile.heroImage]);

  const handleSelectSection = (section: NavSection) => {
    setPendingTarget(null);
    setActiveSection(section);
    if (section !== 'blog') {
      setSelectedPost(null);
    }
    if (section !== 'products') {
      setSelectedProduct(null);
    }
  };

  const handleSelectPost = (post: BlogPost | null) => {
    setPendingTarget(null);
    setSelectedPost(post);
  };

  const handleSelectProduct = (product: ProductItem | null) => {
    setPendingTarget(null);
    setSelectedProduct(product);
  };

  const handleOpenPostFromOverview = (post: BlogPost) => {
    setPendingTarget(null);
    setSelectedPost(post);
    setActiveSection('blog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProductFromOverview = (product: ProductItem) => {
    setPendingTarget(null);
    setSelectedProduct(product);
    setActiveSection('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublishDraft = async (newPost: BlogPost) => {
    setPendingTarget(null);
    if (isAdmin && user) {
      await savePost({ ...newPost, published: true }, user.uid, true);
      await refreshFromCloud();
      setSelectedPost(newPost);
    } else {
      setLocalDraftPosts((prev) => [newPost, ...prev]);
      setSelectedPost(newPost);
    }
    setActiveSection('blog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteLocalDraft = (postId: string) => {
    setLocalDraftPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#111315]">
        <Header
          brand={profile.brand}
          activeSection={activeSection}
          onSelectSection={handleSelectSection}
        />

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6">
          {activeSection === 'overview' && (
            <OverviewSection
              profile={profile}
              products={effectiveProducts}
              posts={effectivePosts}
              photos={effectivePhotos}
              videos={effectiveVideos}
              isLoading={isLoadingContent}
              onNavigate={handleSelectSection}
              onSelectPost={handleOpenPostFromOverview}
              onSelectProduct={handleOpenProductFromOverview}
            />
          )}

          {activeSection === 'products' && (
            <ProductsView
              products={effectiveProducts}
              selectedProduct={selectedProduct}
              isLoading={isLoadingContent}
              onSelectProduct={handleSelectProduct}
            />
          )}

          {activeSection === 'blog' && (
            <BlogView
              posts={effectivePosts}
              selectedPost={selectedPost}
              isLoading={isLoadingContent}
              isResolvingArticle={pendingTarget?.type === 'post'}
              onSelectPost={handleSelectPost}
              onOpenComposer={() => setComposerOpen(true)}
              onDeletePost={handleDeleteLocalDraft}
            />
          )}

          {activeSection === 'media' && (
            <MediaGalleryView
              photos={effectivePhotos}
              videos={effectiveVideos}
              isLoading={isLoadingContent}
            />
          )}

          {activeSection === 'admin' && (
            <AdminDashboardView
              user={user}
              authReady={authReady}
              isAdmin={isAdmin}
              profile={profile}
              products={effectiveProducts}
              posts={cloudPosts ?? (hasCloudData ? [] : INITIAL_BLOG_POSTS)}
              photos={effectivePhotos}
              videos={effectiveVideos}
              hasCloudData={hasCloudData}
              onRefreshFromCloud={() => refreshFromCloud()}
            />
          )}
        </main>

        <Footer profile={profile} onNavigate={handleSelectSection} />

        <MarkdownComposerModal
          isOpen={composerOpen}
          onClose={() => setComposerOpen(false)}
          onPublishDraft={handlePublishDraft}
        />
      </div>
    </ErrorBoundary>
  );
}
