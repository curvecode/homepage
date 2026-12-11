import { User, onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ArchitectureGuideView } from './components/ArchitectureGuideView';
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

const CUSTOM_POSTS_STORAGE_KEY = 'curvecode_custom_markdown_posts_v1';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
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

  // CMS Content states (initialized with clean defaults, seamlessly upgraded by Firestore)
  const [profile, setProfile] = useState<SiteProfileData>(DEFAULT_SITE_PROFILE);
  const [products, setProducts] = useState<ProductItem[]>(PRODUCTS);
  const [cloudPosts, setCloudPosts] = useState<BlogPost[] | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>(MOBILE_PHOTOS);
  const [videos, setVideos] = useState<VideoItem[]>(YOUTUBE_VIDEOS);
  const [hasCloudData, setHasCloudData] = useState(false);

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

  const refreshFromCloud = useCallback(async () => {
    try {
      const [
        cloudProfile,
        fetchedProducts,
        fetchedPosts,
        fetchedPhotos,
        fetchedVideos,
      ] = await Promise.all([
        fetchSiteProfile().catch(() => null),
        fetchProducts(isAdmin).catch(() => null),
        fetchPosts(isAdmin).catch(() => null),
        fetchPhotos(isAdmin).catch(() => null),
        fetchVideos(isAdmin).catch(() => null),
      ]);

      let foundAny = false;
      if (cloudProfile) {
        setProfile(cloudProfile);
        foundAny = true;
      }
      if (fetchedProducts && fetchedProducts.length > 0) {
        setProducts(fetchedProducts);
        foundAny = true;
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
      }
      if (fetchedVideos && fetchedVideos.length > 0) {
        setVideos(fetchedVideos);
        foundAny = true;
      }
      setHasCloudData(foundAny);
    } catch {
      // Keep fallback starter data if cloud read fails
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    refreshFromCloud();
  }, [authReady, refreshFromCloud]);

  const allPosts = cloudPosts
    ? [...localDraftPosts, ...cloudPosts]
    : [...localDraftPosts, ...INITIAL_BLOG_POSTS];

  const handleSelectSection = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'blog') {
      setSelectedPost(null);
    }
    if (section !== 'products') {
      setSelectedProduct(null);
    }
  };

  const handleOpenPostFromOverview = (post: BlogPost) => {
    setSelectedPost(post);
    setActiveSection('blog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProductFromOverview = (product: ProductItem) => {
    setSelectedProduct(product);
    setActiveSection('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublishDraft = async (newPost: BlogPost) => {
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
              products={products}
              posts={allPosts}
              photos={photos}
              videos={videos}
              onNavigate={handleSelectSection}
              onSelectPost={handleOpenPostFromOverview}
              onSelectProduct={handleOpenProductFromOverview}
            />
          )}

          {activeSection === 'products' && (
            <ProductsView
              products={products}
              selectedProduct={selectedProduct}
              onSelectProduct={setSelectedProduct}
            />
          )}

          {activeSection === 'blog' && (
            <BlogView
              posts={allPosts}
              selectedPost={selectedPost}
              onSelectPost={setSelectedPost}
              onOpenComposer={() => setComposerOpen(true)}
              onDeletePost={handleDeleteLocalDraft}
            />
          )}

          {activeSection === 'media' && (
            <MediaGalleryView photos={photos} videos={videos} />
          )}

          {activeSection === 'architecture' && <ArchitectureGuideView />}

          {activeSection === 'admin' && (
            <AdminDashboardView
              user={user}
              authReady={authReady}
              isAdmin={isAdmin}
              profile={profile}
              products={products}
              posts={cloudPosts ?? INITIAL_BLOG_POSTS}
              photos={photos}
              videos={videos}
              hasCloudData={hasCloudData}
              onRefreshFromCloud={refreshFromCloud}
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
