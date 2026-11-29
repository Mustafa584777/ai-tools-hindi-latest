import { BlogPost } from './types';
import { cleanPostForExport, toPostSummary } from './postClean';
import { readEdgeJsonAsset } from './cfAssets';
import {
  getPostBySlugFromFirestoreLite,
  getPostsFromFirestoreLite,
} from './firebaseServer';

let cachedWpFiles: Set<string> | null = null;
let cachedSummaries: BlogPost[] | null = null;

async function getLocalWpFiles(): Promise<Set<string>> {
  if (cachedWpFiles) return cachedWpFiles;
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
  if (localFiles.has(localRelPath)) {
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
      (_full, wpPath: string) => {
        const cleanPath = wpPath.split('?')[0];
        if (localFiles.has(cleanPath)) {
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
}

/**
 * Fast cold-start path (<2ms CPU):
 * Reads lightweight `public/posts-summary.json` (~22 KB) instead of parsing 1.1 MB `data/posts.json`.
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

  // Fallback to Firestore Lite if summary asset isn't available yet
  const fsPosts = await getPostsFromFirestoreLite();
  if (fsPosts.length > 0) {
    const slim = fsPosts.map(toPostSummary);
    cachedSummaries = slim;
    return slim;
  }

  // Last resort: full posts.json (e.g. if prepare script hasn't run yet)
  const full = await readEdgeJsonAsset<BlogPost[]>('/posts.json', 'data/posts.json');
  if (Array.isArray(full) && full.length > 0) {
    const slim = await Promise.all(
      full.map(async (p) => toPostSummary(await normalizePostMediaUrlsAsync(cleanPostForExport(p))))
    );
    cachedSummaries = slim;
    return slim;
  }

  return [];
}

export async function getPublishedPostSummariesServer(limit?: number): Promise<BlogPost[]> {
  const all = await getAllPostSummariesServer();
  const published = all.filter((p) => p.status !== 'draft');
  return typeof limit === 'number' && limit > 0 ? published.slice(0, limit) : published;
}

/**
 * Fetches a single full post cleanly via pre-normalized per-slug JSON (`posts-by-slug/<slug>.json`)
 * or Firestore Lite, avoiding scanning 1.1 MB `posts.json` per page request.
 */
export async function getPostBySlugServer(slug: string): Promise<BlogPost | null> {
  const cleanSlug = decodeURIComponent(slug).toLowerCase().replace(/\/+$/, '').trim();
  if (!cleanSlug) return null;

  // 1. Pre-built static per-slug JSON via ASSETS / public/posts-by-slug/
  const single = await readEdgeJsonAsset<BlogPost>(`/posts-by-slug/${cleanSlug}.json`);
  if (single && single.status !== 'draft') {
    return single;
  }

  // 2. Check Firestore Lite for newly created/edited posts on Workers
  const fsPost = await getPostBySlugFromFirestoreLite(cleanSlug);
  if (fsPost && fsPost.status !== 'draft') {
    return normalizePostMediaUrlsAsync(cleanPostForExport(fsPost));
  }

  // 3. Fallback: resolve from full catalog if slug normalized differently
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
  const [diskPosts, fsPosts] = await Promise.all([
    readEdgeJsonAsset<BlogPost[]>('/posts.json', 'data/posts.json'),
    getPostsFromFirestoreLite(),
  ]);

  const map = new Map<string, BlogPost>();

  if (Array.isArray(diskPosts)) {
    for (const raw of diskPosts) {
      const normalized = await normalizePostMediaUrlsAsync(cleanPostForExport(raw));
      if (normalized.slug) {
        map.set(normalized.slug.toLowerCase(), normalized);
      }
    }
  }

  if (Array.isArray(fsPosts)) {
    for (const raw of fsPosts) {
      const normalized = await normalizePostMediaUrlsAsync(cleanPostForExport(raw));
      if (normalized.slug) {
        const key = normalized.slug.toLowerCase();
        const existing = map.get(key);
        if (!existing || (normalized.createdAt || 0) >= (existing.createdAt || 0)) {
          map.set(key, normalized);
        }
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getPublishedPostsServer(): Promise<BlogPost[]> {
  const all = await getAllPostsServer();
  return all.filter((p) => p.status !== 'draft');
}
