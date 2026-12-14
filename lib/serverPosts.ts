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

function getPostTimestamp(post: Pick<BlogPost, 'updatedAt' | 'createdAt'>): number {
  return post.updatedAt || post.createdAt || 0;
}

/**
 * Fast cold-start path:
 * Reads lightweight `public/posts-summary.json` and merges live Firestore Lite updates
 * so category edits and new posts immediately appear without parsing 1.1 MB `posts.json`.
 */
export async function getAllPostSummariesServer(): Promise<BlogPost[]> {
  if (cachedSummaries && process.env.NODE_ENV === 'production') {
    return cachedSummaries;
  }

  const [summaries, fsPosts] = await Promise.all([
    readEdgeJsonAsset<BlogPost[]>('/posts-summary.json'),
    getPostsFromFirestoreLite(),
  ]);

  const map = new Map<string, BlogPost>();

  if (Array.isArray(summaries)) {
    for (const item of summaries) {
      if (item?.slug) {
        map.set(item.slug.toLowerCase(), item);
      }
    }
  }

  if (Array.isArray(fsPosts)) {
    for (const raw of fsPosts) {
      const normalized = await normalizePostMediaUrlsAsync(cleanPostForExport(raw));
      const slim = toPostSummary(normalized);
      if (slim.slug) {
        const key = slim.slug.toLowerCase();
        const existing = map.get(key);
        if (!existing || getPostTimestamp(slim) >= getPostTimestamp(existing)) {
          map.set(key, slim);
        }
      }
    }
  }

  if (map.size > 0) {
    const merged = Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    cachedSummaries = merged;
    return merged;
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
 * and Firestore Lite, returning whichever version is newer.
 */
export async function getPostBySlugServer(slug: string): Promise<BlogPost | null> {
  const cleanSlug = decodeURIComponent(slug).toLowerCase().replace(/\/+$/, '').trim();
  if (!cleanSlug) return null;

  const [single, fsPostRaw] = await Promise.all([
    readEdgeJsonAsset<BlogPost>(`/posts-by-slug/${cleanSlug}.json`),
    getPostBySlugFromFirestoreLite(cleanSlug),
  ]);

  const fsPost = fsPostRaw ? await normalizePostMediaUrlsAsync(cleanPostForExport(fsPostRaw)) : null;

  if (fsPost && single) {
    const winner = getPostTimestamp(fsPost) >= getPostTimestamp(single) ? fsPost : single;
    return winner.status !== 'draft' ? winner : null;
  }

  if (fsPost) {
    return fsPost.status !== 'draft' ? fsPost : null;
  }

  if (single) {
    return single.status !== 'draft' ? single : null;
  }

  // Fallback: resolve from full catalog if slug normalized differently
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
        if (!existing || getPostTimestamp(normalized) >= getPostTimestamp(existing)) {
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
