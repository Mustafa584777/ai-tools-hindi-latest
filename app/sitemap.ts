import { MetadataRoute } from 'next';
import { getPublishedPostSummariesServer } from '@/lib/serverPosts';
import {
  getDeletedCategoriesFromFirestoreLite,
  getPostsFromFirestoreLite,
} from '@/lib/firebaseServer';
import type { BlogPost } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://aitoolhindi.online';

  const staticRoutes = [
    '',
    '/about-us',
    '/contact-us',
    '/privacy-policy',
    '/terms-conditions',
    '/disclaimer',
    '/correction-policy',
    '/fact-checking-policy',
    '/dmca-policy',
    '/dnpa-code-of-ethics',
  ];

  const staticPages = staticRoutes.map((route) => ({
    url: route === '' ? `${baseUrl}/` : `${baseUrl}${route}/`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: route === '' ? 1.0 : 0.8,
  }));

  const [assetSummaries, fsPosts, deletedCategories] = await Promise.all([
    getPublishedPostSummariesServer(),
    getPostsFromFirestoreLite(),
    getDeletedCategoriesFromFirestoreLite(),
  ]);

  // Merge disk summaries + Firestore Lite posts, keeping newest per slug
  const mergedMap = new Map<string, BlogPost>();
  for (const p of assetSummaries) {
    if (p?.slug) mergedMap.set(p.slug.toLowerCase(), p);
  }
  for (const p of fsPosts) {
    if (p?.slug) {
      const key = p.slug.toLowerCase();
      const existing = mergedMap.get(key);
      if (!existing || (p.createdAt || 0) >= (existing.createdAt || 0)) {
        mergedMap.set(key, p);
      }
    }
  }

  const activePosts = Array.from(mergedMap.values()).filter(
    (p) =>
      p.status !== 'draft' &&
      !p.noIndex &&
      (!p.category || !deletedCategories.includes(p.category))
  );

  const categories = Array.from(
    new Set(activePosts.map((p) => p.category).filter(Boolean))
  ).filter((cat) => !deletedCategories.includes(cat));

  const categoryPages = categories.map((cat) => ({
    url: `${baseUrl}/${cat.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}/`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.85,
  }));

  const blogUrls = activePosts.map((post) => ({
    url: `${baseUrl}/${post.slug}/`,
    lastModified: new Date(post.createdAt || Date.now()),
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }));

  return [...staticPages, ...categoryPages, ...blogUrls];
}
