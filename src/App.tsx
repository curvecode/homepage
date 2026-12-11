import { useEffect, useState } from 'react';
import { ArchitectureGuideView } from './components/ArchitectureGuideView';
import { BlogView } from './components/BlogView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MarkdownComposerModal } from './components/MarkdownComposerModal';
import { MediaGalleryView } from './components/MediaGalleryView';
import { OverviewSection } from './components/OverviewSection';
import { ProductsView } from './components/ProductsView';
import { INITIAL_BLOG_POSTS } from './data/siteData';
import { BlogPost, NavSection, ProductItem } from './types';

const CUSTOM_POSTS_STORAGE_KEY = 'curvecode_custom_markdown_posts_v1';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(
    null,
  );
  const [composerOpen, setComposerOpen] = useState(false);

  const [customPosts, setCustomPosts] = useState<BlogPost[]>(() => {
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
        JSON.stringify(customPosts),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [customPosts]);

  const allPosts = [...customPosts, ...INITIAL_BLOG_POSTS];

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

  const handlePublishDraft = (newPost: BlogPost) => {
    setCustomPosts((prev) => [newPost, ...prev]);
    setSelectedPost(newPost);
    setActiveSection('blog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeletePost = (postId: string) => {
    setCustomPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#111315]">
      <Header
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onOpenComposer={() => setComposerOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6">
        {activeSection === 'overview' && (
          <OverviewSection
            posts={allPosts}
            onNavigate={handleSelectSection}
            onSelectPost={handleOpenPostFromOverview}
            onSelectProduct={handleOpenProductFromOverview}
          />
        )}

        {activeSection === 'products' && (
          <ProductsView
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
            onDeletePost={handleDeletePost}
          />
        )}

        {activeSection === 'media' && <MediaGalleryView />}

        {activeSection === 'architecture' && <ArchitectureGuideView />}
      </main>

      <Footer onNavigate={handleSelectSection} />

      <MarkdownComposerModal
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        onPublishDraft={handlePublishDraft}
      />
    </div>
  );
}
