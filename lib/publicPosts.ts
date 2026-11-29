import { BlogPost } from './types';
import { stripTableOfContents } from './utils';

export const INITIAL_BLOG_POSTS: BlogPost[] = [];

const PUBLIC_CACHE_KEY = 'aitoolhindi_public_posts_v5';
const PUBLIC_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PUBLIC_CACHE_TS_KEY = 'aitoolhindi_public_posts_ts_v5';

export async function fetchBlogPostsFromDisk(): Promise<BlogPost[]> {
  if (typeof window !== 'undefined') {
    try {
      const ts = Number(localStorage.getItem(PUBLIC_CACHE_TS_KEY) || '0');
      const cached = localStorage.getItem(PUBLIC_CACHE_KEY);
      if (cached && ts && Date.now() - ts < PUBLIC_CACHE_TTL_MS) {
        const parsed: BlogPost[] = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
  }

  // Prefer static lightweight CDN asset first (zero Worker CPU), then /api/articles
  const endpoints = ['/posts-summary.json', '/api/articles'];
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint);
      if (res.ok) {
        const data = await res.json();
        const rawPosts: BlogPost[] = Array.isArray(data) ? data : Array.isArray(data?.posts) ? data.posts : [];
        if (rawPosts.length > 0) {
          const cleaned = rawPosts.map((p) => ({
            ...p,
            content: p.content ? stripTableOfContents(p.content) : '',
          }));
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify(cleaned));
              localStorage.setItem(PUBLIC_CACHE_TS_KEY, String(Date.now()));
            } catch {}
          }
          return cleaned;
        }
      }
    } catch {}
  }

  return INITIAL_BLOG_POSTS;
}

export function getStoredBlogPostsSync(): BlogPost[] {
  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem(PUBLIC_CACHE_KEY);
      if (cached) {
        const posts: BlogPost[] = JSON.parse(cached);
        if (Array.isArray(posts) && posts.length > 0) {
          return posts;
        }
      }
    } catch {}
  }
  return INITIAL_BLOG_POSTS;
}
