import { MetadataRoute } from 'next';
import { getPublishedPostSummariesServer } from '@/lib/serverPosts';
import { getAllToolsServer } from '@/lib/serverTools';
import { getAllPromptsServer } from '@/lib/serverPrompts';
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
    { path: '', priority: 1.0, changeFrequency: 'daily' as const },
    { path: '/tools', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/prompts', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/free-tools', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/free-prompt-generator-online', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/about-us', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/contact-us', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/privacy-policy', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/terms-conditions', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/disclaimer', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/correction-policy', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/fact-checking-policy', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/dmca-policy', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/dnpa-code-of-ethics', priority: 0.3, changeFrequency: 'yearly' as const },
  ];

  const staticPages = staticRoutes.map((route) => ({
    url: route.path === '' ? `${baseUrl}/` : `${baseUrl}${route.path}/`,
    lastModified: new Date(),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const [allSummaries, allTools, allPrompts, deletedCategories] = await Promise.all([
    getPublishedPostSummariesServer(),
    getAllToolsServer(),
    getAllPromptsServer(),
    Promise.resolve(getLocalDeletedCategories()),
  ]);

  const deletedSet = new Set(deletedCategories.map((c) => c.toLowerCase()));

  const activePosts = allSummaries.filter(
    (p) =>
      p.status !== 'draft' &&
      !p.noIndex &&
      (!p.category || !deletedSet.has(p.category.toLowerCase()))
  );

  const uniqueCatLastMod = new Map<string, number>();
  for (const post of activePosts) {
    if (!post.category) continue;
    const catSlug = post.category.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (!catSlug) continue;
    const ts = post.updatedAt || post.createdAt || 0;
    const prev = uniqueCatLastMod.get(catSlug) || 0;
    if (ts >= prev) uniqueCatLastMod.set(catSlug, ts);
  }

  const categoryPages = Array.from(uniqueCatLastMod.entries()).map(([catSlug, ts]) => ({
    url: `${baseUrl}/${catSlug}/`,
    ...(ts > 0 ? { lastModified: new Date(ts) } : {}),
    changeFrequency: 'weekly' as const,
    priority: 0.85,
  }));

  const toolUrls = allTools
    .filter((tool) => tool.slug)
    .map((tool) => {
      const ts = tool.updatedAt || tool.createdAt;
      return {
        url: `${baseUrl}/tools/${tool.slug}/`,
        ...(ts ? { lastModified: new Date(ts) } : {}),
        changeFrequency: 'weekly' as const,
        priority: 0.85,
      };
    });

  const promptUrls = allPrompts
    .filter((pack) => pack.slug)
    .map((pack) => {
      const ts = pack.updatedAt || pack.createdAt;
      return {
        url: `${baseUrl}/prompts/${pack.slug}/`,
        ...(ts ? { lastModified: new Date(ts) } : {}),
        changeFrequency: 'weekly' as const,
        priority: 0.9,
      };
    });

  const blogUrls = activePosts.map((post) => {
    const ts = post.updatedAt || post.createdAt;
    return {
      url: `${baseUrl}/${post.slug}/`,
      ...(ts ? { lastModified: new Date(ts) } : {}),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    };
  });

  return [...staticPages, ...categoryPages, ...toolUrls, ...promptUrls, ...blogUrls];
}
