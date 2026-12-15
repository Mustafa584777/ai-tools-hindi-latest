import { BlogPost } from './types';
import { cleanPostForExport, toPostSummary } from './postClean';
import { readEdgeJsonAsset } from './cfAssets';

let cachedWpFiles: Set<string> | null = null;
let cachedSummaries: BlogPost[] | null = null;

async function getLocalWpFiles(): Promise<Set<string>> {
  if (cachedWpFiles && process.env.NODE_ENV === 'production') return cachedWpFiles;
  const manifest = await readEdgeJsonAsset<string[]>('/wp-files.json');
  const files = new Set<string>(Array.isArray(manifest) ? manifest : []);
  cachedWpFiles = files;
  return files;
}

function resolveWpMediaPath(rawUrl: string, localFiles: Set<string>): string {
  if (!rawUrl) return rawUrl;
  const trimmed = rawUrl.trim();
  const match = trimmed.match(
    /^(?:https?:\/\/(?:www\.)?aitoolhindi\.online)?(\/wp-content\/[^\s"'<>]+)$/i
  );
  if (!match || !match[1]) return rawUrl;

  const localRelPath = match[1].split('?')[0];
  if (localFiles.has(localRelPath) || trimmed.startsWith('/wp-content/')) {
    return localRelPath;
  }
  return `https://aitoolhindi.online${localRelPath}`;
}

export async function normalizePostMediaUrlsAsync(post: BlogPost): Promise<BlogPost> {
  const localFiles = await getLocalWpFiles();
  const image = resolveWpMediaPath(post.image, localFiles);
  let content = post.content || '';

  if (content) {
    content = content.replace(
      /(?:https?:\/\/(?:www\.)?aitoolhindi\.online)?(\/wp-content\/[^\s"'<>,]+)/gi,
      (full, wpPath: string) => {
        const cleanPath = wpPath.split('?')[0];
        if (localFiles.has(cleanPath) || full.startsWith('/wp-content/')) {
          return cleanPath;
        }
        return `https://aitoolhindi.online${cleanPath}`;
      }
    );
  }

  return {
    ...post,
    image,
    content,
  };
}

export function invalidatePostsCache() {
  cachedSummaries = null;
  cachedWpFiles = null;
}

/**
 * Fast cold-start path:
 * Reads lightweight `public/posts-summary.json` directly from Edge assets/disk.
 */
export async function getAllPostSummariesServer(): Promise<BlogPost[]> {
  if (cachedSummaries && process.env.NODE_ENV === 'production') {
    return cachedSummaries;
  }

  const summaries = await readEdgeJsonAsset<BlogPost[]>('/posts-summary.json');
  if (Array.isArray(summaries) && summaries.length > 0) {
    cachedSummaries = summaries;
    return summaries;
  }

  // Fallback: load full posts and summarize
  const full = await getAllPostsServer();
  const slim = full.map(toPostSummary);
  cachedSummaries = slim;
  return slim;
}

export async function getPublishedPostSummariesServer(limit?: number): Promise<BlogPost[]> {
  const all = await getAllPostSummariesServer();
  const published = all.filter((p) => p.status !== 'draft');
  return typeof limit === 'number' && limit > 0 ? published.slice(0, limit) : published;
}

/**
 * Fetches a single full post via pre-normalized per-slug JSON (`posts-by-slug/<slug>.json`)
 * or falls back to the full posts list.
 */
export async function getPostBySlugServer(slug: string): Promise<BlogPost | null> {
  const cleanSlug = decodeURIComponent(slug).toLowerCase().replace(/\/+$/, '').trim();
  if (!cleanSlug) return null;

  const single = await readEdgeJsonAsset<BlogPost>(`/posts-by-slug/${cleanSlug}.json`);
  if (single) {
    if (single.status === 'draft') return null;
    return normalizePostMediaUrlsAsync(cleanPostForExport(single));
  }

  // Fallback: resolve from full catalog
  const allFull = await getAllPostsServer();
  const matched = allFull.find((p) => {
    if (p.status === 'draft') return false;
    const pSlug = (p.slug || '').replace(/\/+$/, '').trim().toLowerCase();
    const pId = (p.id || '').replace(/^blog-/, '').trim().toLowerCase();
    return (
      pSlug === cleanSlug ||
      pId === cleanSlug ||
      p.id === cleanSlug ||
      p.id === `blog-${cleanSlug}`
    );
  });

  return matched || null;
}

export async function getAllPostsServer(): Promise<BlogPost[]> {
  const diskPosts = await readEdgeJsonAsset<BlogPost[]>('/posts.json', 'data/posts.json');

  if (Array.isArray(diskPosts)) {
    const list = await Promise.all(
      diskPosts.map(async (raw) => normalizePostMediaUrlsAsync(cleanPostForExport(raw)))
    );
    return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  return [];
}

export async function getPublishedPostsServer(): Promise<BlogPost[]> {
  const all = await getAllPostsServer();
  return all.filter((p) => p.status !== 'draft');
}
