import { MetadataRoute } from 'next';
import { getPublishedPostSummariesServer } from '@/lib/serverPosts';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

function getLocalDeletedCategories(): string[] {
  try {
    for (const p of [
      path.join(process.cwd(), 'data', 'categories.json'),
      path.join(process.cwd(), 'public', 'categories.json'),
    ]) {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf-8'));
        if (Array.isArray(parsed?.deletedCategories)) {
          return parsed.deletedCategories;
        }
      }
    }
  } catch {}
  return [];
}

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

  const [allSummaries, deletedCategories] = await Promise.all([
    getPublishedPostSummariesServer(),
    Promise.resolve(getLocalDeletedCategories()),
  ]);

  const activePosts = allSummaries.filter(
    (p) =>
      p.status !== 'draft' &&
      !p.noIndex &&
      (!p.category || !deletedCategories.includes(p.category))
  );

  const categories = Array.from(
    new Set(activePosts.map((p) => p.category).filter(Boolean) as string[])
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
