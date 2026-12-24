import { BlogPost } from './types';
import { stripTableOfContents } from './utils';
import { extractFirstImageAndAlt, cleanPostForExport } from './postClean';
import { getIdbPosts, saveIdbPost, deleteIdbPost, setIdbPosts, clearPendingImages } from './idb';
export { extractFirstImageAndAlt, cleanPostForExport };

export const INITIAL_BLOG_POSTS: BlogPost[] = [];

const PUBLIC_CACHE_KEY = 'aitoolhindi_public_posts_v5';
const ADMIN_CACHE_KEY = 'aitoolhindi_admin_posts_cache_v5';
const PENDING_DELETED_KEY = 'aitoolhindi_pending_deleted_posts_v1';
const PENDING_PUSH_COUNT_KEY = 'aitoolhindi_pending_push_count_v1';
const PENDING_CATEGORIES_KEY = 'aitoolhindi_pending_categories_v1';
const ADMIN_CATEGORIES_CACHE_KEY = 'aitoolhindi_admin_categories_cache_v1';
const PENDING_SLUGS_KEY = 'aitoolhindi_pending_post_slugs_v1';
const PUBLIC_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PUBLIC_CACHE_TS_KEY = 'aitoolhindi_public_posts_ts_v5';

export interface LocalCategorySettings {
  customCategories: string[];
  deletedCategories: string[];
  updatedAt?: number;
}

function setAdminCacheSafe(posts: BlogPost[]): void {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(posts);
  try {
    localStorage.setItem(ADMIN_CACHE_KEY, serialized);
  } catch {
    try {
      // Free space occupied by frontend caches only, keeping admin drafts untouched
      localStorage.removeItem(PUBLIC_CACHE_KEY);
      localStorage.removeItem(PUBLIC_CACHE_TS_KEY);
      const keysToDrop: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('ai_sum_v3_')) keysToDrop.push(k);
      }
      for (const k of keysToDrop) localStorage.removeItem(k);
      localStorage.setItem(ADMIN_CACHE_KEY, serialized);
    } catch {}
  }
}

export function getCachedAdminPostsSync(): BlogPost[] {
  if (typeof window === 'undefined') return [];
  try {
    const cached = localStorage.getItem(ADMIN_CACHE_KEY);
    if (!cached) return [];
    const parsed: BlogPost[] = JSON.parse(cached);
    if (!Array.isArray(parsed) || parsed.length === 0) return [];
    const deletedKeys = getPendingDeletedPostKeys();
    return parsed
      .filter((p) => {
        if (!p || typeof p !== 'object' || typeof p.slug !== 'string' || !p.slug.trim()) return false;
        const slugKey = p.slug.toLowerCase();
        const idKey = typeof p.id === 'string' ? p.id.toLowerCase() : '';
        return !deletedKeys.has(slugKey) && (!idKey || !deletedKeys.has(idKey));
      })
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  } catch {
    return [];
  }
}

export function getCachedAdminCategoriesSync(): LocalCategorySettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const pending = getPendingCategoriesLocal();
    if (pending) return pending;
    const raw = localStorage.getItem(ADMIN_CATEGORIES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.customCategories)) {
      return {
        customCategories: parsed.customCategories.filter((c: unknown): c is string => typeof c === 'string'),
        deletedCategories: Array.isArray(parsed.deletedCategories)
          ? parsed.deletedCategories.filter((c: unknown): c is string => typeof c === 'string')
          : [],
      };
    }
  } catch {}
  return null;
}

export function saveCachedAdminCategoriesSync(settings: {
  customCategories: string[];
  deletedCategories: string[];
}): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_CATEGORIES_CACHE_KEY, JSON.stringify(settings));
  } catch {}
}

export function getPendingDeletedPostKeys(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(PENDING_DELETED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr.map((s) => String(s).toLowerCase()) : []);
  } catch {
    return new Set();
  }
}

function addPendingDeletedPostKeys(keys: string[]) {
  if (typeof window === 'undefined') return;
  try {
    const current = getPendingDeletedPostKeys();
    for (const k of keys) {
      if (k && k.trim()) current.add(k.trim().toLowerCase());
    }
    localStorage.setItem(PENDING_DELETED_KEY, JSON.stringify(Array.from(current)));
  } catch {}
}

function removePendingDeletedPostKeys(keys: string[]) {
  if (typeof window === 'undefined') return;
  try {
    const current = getPendingDeletedPostKeys();
    for (const k of keys) {
      if (k && k.trim()) current.delete(k.trim().toLowerCase());
    }
    localStorage.setItem(PENDING_DELETED_KEY, JSON.stringify(Array.from(current)));
  } catch {}
}

export function getStoredPendingPushCount(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = Number(localStorage.getItem(PENDING_PUSH_COUNT_KEY) || '0');
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function setStoredPendingPushCount(count: number): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PENDING_PUSH_COUNT_KEY, String(Math.max(0, count)));
  } catch {}
}

export function savePendingCategoriesLocal(settings: LocalCategorySettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      PENDING_CATEGORIES_KEY,
      JSON.stringify({ ...settings, updatedAt: Date.now() })
    );
  } catch {}
}

export function getPendingCategoriesLocal(): LocalCategorySettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PENDING_CATEGORIES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.customCategories)) {
      return {
        customCategories: parsed.customCategories.filter((c: unknown): c is string => typeof c === 'string'),
        deletedCategories: Array.isArray(parsed.deletedCategories)
          ? parsed.deletedCategories.filter((c: unknown): c is string => typeof c === 'string')
          : [],
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
      };
    }
  } catch {}
  return null;
}

export function addPendingPostSlugs(slugs: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const current = new Set(getPendingPostSlugs());
    for (const s of slugs) {
      const clean = (s || '').trim().toLowerCase().replace(/\/+$/, '');
      if (clean) current.add(clean);
    }
    localStorage.setItem(PENDING_SLUGS_KEY, JSON.stringify(Array.from(current)));
  } catch {}
}

export function getPendingPostSlugs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PENDING_SLUGS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.map((s) => String(s).trim().toLowerCase()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export async function markGitHubSyncComplete(syncedPosts?: BlogPost[]): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(PENDING_DELETED_KEY);
      localStorage.removeItem(PENDING_PUSH_COUNT_KEY);
      localStorage.removeItem(PENDING_CATEGORIES_KEY);
      localStorage.removeItem(PENDING_SLUGS_KEY);
      if (Array.isArray(syncedPosts) && syncedPosts.length > 0) {
        setAdminCacheSafe(syncedPosts);
        await setIdbPosts(syncedPosts);
      }
    } catch {}
  }
  await clearPendingImages();
}

// =========================================================================
// 1. PUBLIC SITE LOADERS:
// Reads from lightweight static JSON or /api/articles, never embedding 1MB+ JSON into bundles.
// =========================================================================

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

  for (const endpoint of ['/posts-summary.json', '/api/articles']) {
    try {
      const res = await fetch(endpoint);
      if (res.ok) {
        const data = await res.json();
        const posts: BlogPost[] = Array.isArray(data) ? data : Array.isArray(data?.posts) ? data.posts : [];
        if (posts.length > 0) {
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify(posts));
              localStorage.setItem(PUBLIC_CACHE_TS_KEY, String(Date.now()));
            } catch {}
          }
          return posts;
        }
      }
    } catch (err) {
      console.warn('API fetch warning:', err);
    }
  }

  return INITIAL_BLOG_POSTS;
}

export async function fetchBlogPostsFromFirestore(): Promise<BlogPost[]> {
  return fetchBlogPostsFromDisk();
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

// =========================================================================
// 2. ADMIN PANEL OPERATIONS:
// Loads posts from posts.json (/api/articles/?admin=1) and saves to browser
// LocalStorage & IndexedDB until pushed to GitHub. Zero Firebase required.
// =========================================================================

export async function fetchAdminBlogPosts(forceRefresh = false): Promise<BlogPost[]> {
  let diskPosts: BlogPost[] = [];

  for (const endpoint of ['/api/articles/?admin=1', '/posts.json']) {
    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : Array.isArray(data?.posts) ? data.posts : [];
        if (list.length > 0) {
          diskPosts = list;
          break;
        }
      }
    } catch (err) {
      console.warn('Admin posts fetch notice:', endpoint, err);
    }
  }

  const deletedKeys = forceRefresh ? new Set<string>() : getPendingDeletedPostKeys();
  const map = new Map<string, BlogPost>();

  for (const p of diskPosts) {
    if (!p || !p.slug) continue;
    const slugKey = p.slug.toLowerCase();
    const idKey = (p.id || '').toLowerCase();
    if (deletedKeys.has(slugKey) || (idKey && deletedKeys.has(idKey))) {
      continue;
    }
    map.set(slugKey, p);
  }

  if (typeof window !== 'undefined' && !forceRefresh) {
    try {
      const idbList = await getIdbPosts();
      for (const p of idbList) {
        if (!p || !p.slug) continue;
        const key = p.slug.toLowerCase();
        const idKey = (p.id || '').toLowerCase();
        if (deletedKeys.has(key) || (idKey && deletedKeys.has(idKey))) continue;
        const existing = map.get(key);
        const pTs = p.updatedAt || p.createdAt || 0;
        const eTs = existing ? (existing.updatedAt || existing.createdAt || 0) : -1;
        if (!existing || pTs >= eTs) {
          map.set(key, p);
        }
      }

      const cached = localStorage.getItem(ADMIN_CACHE_KEY);
      if (cached) {
        const parsed: BlogPost[] = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          for (const p of parsed) {
            if (!p || !p.slug) continue;
            const key = p.slug.toLowerCase();
            const idKey = (p.id || '').toLowerCase();
            if (deletedKeys.has(key) || (idKey && deletedKeys.has(idKey))) continue;
            const existing = map.get(key);
            const pTs = p.updatedAt || p.createdAt || 0;
            const eTs = existing ? (existing.updatedAt || existing.createdAt || 0) : -1;
            if (!existing || pTs >= eTs) {
              map.set(key, p);
            }
          }
        }
      }
    } catch {}
  }

  const merged = Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  if (typeof window !== 'undefined' && merged.length > 0) {
    setAdminCacheSafe(merged);
  }

  return merged.length > 0 ? merged : diskPosts;
}

export async function saveBlogPostLocal(post: BlogPost): Promise<BlogPost> {
  const cleaned = cleanPostForExport(post);
  const rawSlug = (cleaned.slug || cleaned.title).trim();
  const cleanSlug =
    rawSlug
      .toLowerCase()
      .replace(/[^a-z0-9\-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'post-' + Date.now();
  const canonicalId = 'blog-' + cleanSlug;

  const postWithTime: BlogPost = {
    ...cleaned,
    id: canonicalId,
    slug: cleanSlug,
    createdAt: post.createdAt || Date.now(),
    updatedAt: post.updatedAt || Date.now(),
  };

  if (typeof window !== 'undefined') {
    removePendingDeletedPostKeys([canonicalId, cleanSlug]);

    try {
      await saveIdbPost(postWithTime);
    } catch {}

    try {
      const cached = localStorage.getItem(ADMIN_CACHE_KEY);
      let adminPosts: BlogPost[] = cached ? JSON.parse(cached) : [];
      const index = adminPosts.findIndex(
        (p) => p.id === canonicalId || p.slug.toLowerCase() === cleanSlug
      );
      if (index >= 0) {
        adminPosts[index] = postWithTime;
      } else {
        adminPosts.unshift(postWithTime);
      }
      adminPosts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setAdminCacheSafe(adminPosts);
    } catch {}
  }

  return postWithTime;
}

export async function saveAllBlogPostsLocal(posts: BlogPost[]): Promise<void> {
  if (typeof window === 'undefined') return;
  setAdminCacheSafe(posts);
  try {
    await setIdbPosts(posts);
  } catch {}
}

export async function deleteBlogPostLocal(id: string, targetSlug?: string): Promise<void> {
  const cleanId = (id || '').trim();
  const slugFromId = cleanId.replace(/^blog-/, '');
  const cleanSlug = (targetSlug || slugFromId || '').trim().toLowerCase();

  if (typeof window !== 'undefined') {
    addPendingDeletedPostKeys([cleanId, cleanSlug, `blog-${cleanSlug}`]);

    try {
      await deleteIdbPost(cleanId);
      if (cleanSlug) await deleteIdbPost(cleanSlug);
      if (cleanSlug) await deleteIdbPost(`blog-${cleanSlug}`);
    } catch {}

    try {
      const cached = localStorage.getItem(ADMIN_CACHE_KEY);
      if (cached) {
        let adminPosts: BlogPost[] = JSON.parse(cached);
        adminPosts = adminPosts.filter((p) => {
          const pId = (p.id || '').trim();
          const pSlug = (p.slug || '').trim().toLowerCase();
          return pId !== cleanId && pSlug !== cleanSlug && pId !== `blog-${cleanSlug}`;
        });
        localStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify(adminPosts));
      }
    } catch {}
  }
}

export async function downloadPostsJsonFile(currentPosts?: BlogPost[]): Promise<number> {
  const posts = currentPosts && currentPosts.length > 0 ? currentPosts : await fetchAdminBlogPosts(false);
  const cleanPosts = posts.map((p) => ({
    ...p,
    content: stripTableOfContents(p.content),
  }));

  const jsonStr = JSON.stringify(cleanPosts, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'posts.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return cleanPosts.length;
}

export function clearClientCache(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(ADMIN_CACHE_KEY);
    localStorage.removeItem(PUBLIC_CACHE_KEY);
    localStorage.removeItem(PENDING_DELETED_KEY);
    localStorage.removeItem(PENDING_PUSH_COUNT_KEY);
    localStorage.removeItem(PENDING_CATEGORIES_KEY);
    localStorage.removeItem(PENDING_SLUGS_KEY);
  }
}

export async function clearFrontendCacheOnly(): Promise<{
  localKeysCleared: number;
  swCachesCleared: number;
  serverCleared: boolean;
}> {
  let localKeysCleared = 0;
  let swCachesCleared = 0;
  let serverCleared = false;

  if (typeof window !== 'undefined') {
    // 1. Clear strictly frontend localStorage caches (never touch Admin Panel keys or IndexedDB)
    const exactFrontendKeys = [
      PUBLIC_CACHE_KEY,
      PUBLIC_CACHE_TS_KEY,
      'aitoolhindi_tools_public_v1',
      'aitoolhindi_tools_public_ts_v1',
    ];
    for (const k of exactFrontendKeys) {
      try {
        if (localStorage.getItem(k) !== null) {
          localStorage.removeItem(k);
          localKeysCleared++;
        }
      } catch {}
    }
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('ai_sum_v3_')) {
          toRemove.push(key);
        }
      }
      for (const key of toRemove) {
        localStorage.removeItem(key);
        localKeysCleared++;
      }
    } catch {}

    // 2. Clear Service Worker / Browser Cache Storage for frontend pages & assets
    try {
      if ('caches' in window) {
        const names = await window.caches.keys();
        await Promise.all(
          names.map(async (name) => {
            if (await window.caches.delete(name)) {
              swCachesCleared++;
            }
          })
        );
      }
    } catch {}

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        reg?.active?.postMessage({ type: 'CLEAR_FRONTEND_CACHE' });
        await reg?.update().catch(() => {});
      }
    } catch {}

    // 3. Purge server-side summary/wp-files cache & revalidate public Next.js routes
    try {
      const res = await fetch('/api/cache/clear/', { method: 'POST' });
      serverCleared = res.ok;
    } catch {}
  }

  return { localKeysCleared, swCachesCleared, serverCleared };
}

// =========================================================================
// 3. MEDIA & IMAGE HELPERS (WordPress Folder Structure):
// =========================================================================

export async function compressImageBase64(
  base64Str: string,
  maxWidth = 1200,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !base64Str.startsWith('data:image/')) {
      resolve(base64Str);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let width = img.width;
      let height = img.height;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64Str);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const webp = canvas.toDataURL('image/webp', quality);
      if (webp.startsWith('data:image/webp')) {
        resolve(webp);
        return;
      }
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(base64Str);
    img.src = base64Str;
  });
}
