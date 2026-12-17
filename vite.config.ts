import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import {
  INITIAL_BLOG_POSTS,
  PRODUCTS,
  PROFILE_INFO,
} from './src/data/siteData';

interface OgPostEntry {
  slug: string;
  title: string;
  description: string;
  image?: string;
}

interface OgProductEntry {
  id: string;
  title: string;
  description: string;
  image?: string;
}

interface OgProfileEntry {
  brand: string;
  title: string;
  description: string;
  heroImage?: string;
}

function normalizeBasePath(raw: string | undefined): string {
  const base = raw || '/';
  const withLeading = base.startsWith('/') ? base : `/${base}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function resolveSiteOrigin(): string {
  const raw = process.env.VITE_SITE_URL || process.env.APP_URL || '';
  if (!raw) return '';
  try {
    return new URL(raw).origin;
  } catch {
    return raw.replace(/\/+$/, '');
  }
}

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveOgImageUrl(
  rawUrl: string | undefined,
  basePath: string,
  siteOrigin: string,
): string {
  if (rawUrl && (rawUrl.startsWith('http://') || rawUrl.startsWith('https://'))) {
    return rawUrl;
  }
  const clean = (rawUrl || 'og-cover.jpg').replace(/^\/+/, '');
  return `${siteOrigin}${basePath}${clean}`;
}

function injectPageMetadata(
  html: string,
  opts: {
    title: string;
    description: string;
    image: string;
    type?: 'website' | 'article';
    url?: string;
    siteName?: string;
  },
): string {
  const t = escapeHtmlAttr(opts.title);
  const d = escapeHtmlAttr(opts.description);
  const img = escapeHtmlAttr(opts.image);
  const type = opts.type || 'website';
  const siteName = escapeHtmlAttr(opts.siteName || 'CurveCode');

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${t}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${d}" />`,
    )
    .replace(
      /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:site_name" content="${siteName}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${t}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${d}" />`,
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${type}" />`,
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${img}" />`,
    )
    .replace(
      /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:alt" content="${t}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${t}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${d}" />`,
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${img}" />`,
    );

  if (opts.url) {
    const safeUrl = escapeHtmlAttr(opts.url);
    if (/<meta\s+property="og:url"/i.test(out)) {
      out = out.replace(
        /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:url" content="${safeUrl}" />`,
      );
    } else {
      out = out.replace(
        /<meta\s+property="og:type"/i,
        `<meta property="og:url" content="${safeUrl}" />\n    <meta property="og:type"`,
      );
    }
  }

  return out;
}

function readFirestoreString(
  fields: Record<string, { stringValue?: string } | undefined> | undefined,
  key: string,
): string {
  return fields?.[key]?.stringValue?.trim() || '';
}

async function fetchPublishedFirestoreMeta(): Promise<{
  profile: OgProfileEntry | null;
  posts: OgPostEntry[];
  products: OgProductEntry[];
}> {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    return { profile: null, posts: [], products: [] };
  }

  try {
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
      projectId?: string;
      firestoreDatabaseId?: string;
      apiKey?: string;
    };
    if (!cfg.projectId || !cfg.firestoreDatabaseId || !cfg.apiKey) {
      return { profile: null, posts: [], products: [] };
    }

    const baseApi = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId}/documents`;

    const queryCollection = async (collectionId: string) => {
      const res = await fetch(`${baseApi}:runQuery?key=${cfg.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(4500),
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'published' },
                op: 'EQUAL',
                value: { booleanValue: true },
              },
            },
          },
        }),
      });
      if (!res.ok) return [];
      const rows = (await res.json()) as Array<{
        document?: {
          name?: string;
          fields?: Record<string, { stringValue?: string }>;
        };
      }>;
      return rows.filter((r) => Boolean(r.document?.fields));
    };

    const fetchProfile = async (): Promise<OgProfileEntry | null> => {
      const res = await fetch(
        `${baseApi}/site_config/profile?key=${cfg.apiKey}`,
        { signal: AbortSignal.timeout(4500) },
      );
      if (!res.ok) return null;
      const doc = (await res.json()) as {
        fields?: Record<string, { stringValue?: string }>;
      };
      if (!doc.fields) return null;
      const brand = readFirestoreString(doc.fields, 'brand') || PROFILE_INFO.brand;
      const headline =
        readFirestoreString(doc.fields, 'headline') || PROFILE_INFO.headline;
      const bio = readFirestoreString(doc.fields, 'bio') || PROFILE_INFO.bio;
      const heroImage = readFirestoreString(doc.fields, 'heroImage');
      return {
        brand,
        title: `${brand} — ${headline}`,
        description: bio,
        heroImage,
      };
    };

    const [profile, postDocs, productDocs] = await Promise.all([
      fetchProfile().catch(() => null),
      queryCollection('posts').catch(() => []),
      queryCollection('products').catch(() => []),
    ]);

    const posts: OgPostEntry[] = postDocs
      .map((row): OgPostEntry | null => {
        const f = row.document!.fields!;
        const slug = readFirestoreString(f, 'slug');
        const title = readFirestoreString(f, 'title');
        if (!slug || !title) return null;
        return {
          slug,
          title,
          description:
            readFirestoreString(f, 'excerpt') ||
            'Bài viết Markdown chia sẻ trên CurveCode.',
          image: readFirestoreString(f, 'coverImage') || undefined,
        };
      })
      .filter((x): x is OgPostEntry => x !== null);

    const products: OgProductEntry[] = productDocs
      .map((row): OgProductEntry | null => {
        const f = row.document!.fields!;
        const docName = row.document!.name || '';
        const id = docName.split('/').pop() || '';
        const name = readFirestoreString(f, 'name');
        if (!id || !name) return null;
        return {
          id,
          title: name,
          description:
            readFirestoreString(f, 'tagline') ||
            readFirestoreString(f, 'description') ||
            'Sản phẩm mã nguồn mở tại CurveCode.',
          image: readFirestoreString(f, 'imageUrl') || undefined,
        };
      })
      .filter((x): x is OgProductEntry => x !== null);

    return { profile, posts, products };
  } catch {
    return { profile: null, posts: [], products: [] };
  }
}

export default defineConfig(() => {
  const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);
  const siteOrigin = resolveSiteOrigin();

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds, and pre-renders static OG/icon HTML routes for GitHub Pages.
      {
        name: 'copy-assets-and-prerender-og',
        apply: 'build',
        async closeBundle(error?: Error): Promise<void> {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }

          const indexHtmlPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(indexHtmlPath)) {
            return;
          }

          const baseHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
          const cloudData = await fetchPublishedFirestoreMeta();

          const brandName = cloudData.profile?.brand || PROFILE_INFO.brand;
          const defaultTitle = `${brandName} — Sản phẩm, Blog Markdown & Nhiếp ảnh di động`;
          const defaultDescription =
            cloudData.profile?.description || PROFILE_INFO.bio;
          const defaultImage = resolveOgImageUrl(
            cloudData.profile?.heroImage || 'og-cover.jpg',
            basePath,
            siteOrigin,
          );

          const rootHtml = injectPageMetadata(baseHtml, {
            title: defaultTitle,
            description: defaultDescription,
            image: defaultImage,
            type: 'website',
            url: siteOrigin ? `${siteOrigin}${basePath}` : undefined,
            siteName: brandName,
          });
          fs.writeFileSync(indexHtmlPath, rootHtml, 'utf-8');
          fs.writeFileSync(path.resolve(distDir, '404.html'), rootHtml, 'utf-8');

          const writeRouteHtml = (
            routeSubpath: string,
            meta: {
              title: string;
              description: string;
              image?: string;
              type?: 'website' | 'article';
            },
          ) => {
            const cleanSubpath = routeSubpath.replace(/^\/+|\/+$/g, '');
            const targetDir = path.resolve(distDir, cleanSubpath);
            fs.mkdirSync(targetDir, { recursive: true });
            const resolvedImg = meta.image
              ? resolveOgImageUrl(meta.image, basePath, siteOrigin)
              : defaultImage;
            const routeUrl = siteOrigin
              ? `${siteOrigin}${basePath}${cleanSubpath}`
              : undefined;
            const html = injectPageMetadata(baseHtml, {
              title: meta.title,
              description: meta.description,
              image: resolvedImg,
              type: meta.type || 'website',
              url: routeUrl,
              siteName: brandName,
            });
            fs.writeFileSync(path.resolve(targetDir, 'index.html'), html, 'utf-8');
          };

          writeRouteHtml('blog', {
            title: `Blog Markdown — ${brandName}`,
            description:
              'Bài viết Markdown chia sẻ kiến thức máy tính và công thức nấu ăn thử nghiệm.',
          });
          writeRouteHtml('san-pham', {
            title: `Sản phẩm & Dự án — ${brandName}`,
            description:
              'Các công cụ web, CLI và tiện ích mã nguồn mở được phát triển bởi CurveCode.',
          });
          writeRouteHtml('anh-video', {
            title: `Ảnh & Video — ${brandName}`,
            description:
              'Khoảnh khắc chụp bằng điện thoại và video chia sẻ từ kênh YouTube CurveCode.',
          });
          writeRouteHtml('admin', {
            title: `Quản trị CMS — ${brandName}`,
            description: defaultDescription,
          });

          const postMap = new Map<string, OgPostEntry>();
          for (const p of INITIAL_BLOG_POSTS) {
            postMap.set(p.slug, {
              slug: p.slug,
              title: p.title,
              description: p.excerpt,
              image: p.coverImage,
            });
          }
          for (const p of cloudData.posts) {
            postMap.set(p.slug, p);
          }

          for (const post of postMap.values()) {
            writeRouteHtml(`blog/${post.slug}`, {
              title: `${post.title} — ${brandName}`,
              description: post.description,
              image: post.image,
              type: 'article',
            });
          }

          const productMap = new Map<string, OgProductEntry>();
          for (const p of PRODUCTS) {
            productMap.set(p.id, {
              id: p.id,
              title: p.name,
              description: p.tagline || p.description,
              image: p.imageUrl,
            });
          }
          for (const p of cloudData.products) {
            productMap.set(p.id, p);
          }

          for (const product of productMap.values()) {
            writeRouteHtml(`san-pham/${product.id}`, {
              title: `${product.title} — ${brandName}`,
              description: product.description,
              image: product.image,
              type: 'website',
            });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
