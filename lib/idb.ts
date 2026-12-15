import { BlogPost } from './types';

const DB_NAME = 'aitoolhindi_local_db';
const DB_VERSION = 2;
const STORE_POSTS = 'blog_posts';
const STORE_IMAGES = 'pending_images';

export interface StoredImage {
  path: string; // e.g. "public/wp-content/uploads/2026/12/example.jpg"
  base64: string;
  createdAt: number;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return reject(new Error('IndexedDB is not available in this environment'));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_POSTS)) {
        db.createObjectStore(STORE_POSTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_IMAGES)) {
        db.createObjectStore(STORE_IMAGES, { keyPath: 'path' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getIdbPosts(): Promise<BlogPost[]> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_POSTS, 'readonly');
      const store = tx.objectStore(STORE_POSTS);
      const req = store.getAll();

      req.onsuccess = () => {
        const posts = (req.result as BlogPost[]) || [];
        posts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(posts);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function setIdbPosts(posts: BlogPost[]): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_POSTS, 'readwrite');
      const store = tx.objectStore(STORE_POSTS);
      store.clear();

      for (const p of posts) {
        store.put(p);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB set error:', err);
  }
}

export async function saveIdbPost(post: BlogPost): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_POSTS, 'readwrite');
      const store = tx.objectStore(STORE_POSTS);
      store.put(post);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB save post error:', err);
  }
}

export async function deleteIdbPost(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_POSTS, 'readwrite');
      const store = tx.objectStore(STORE_POSTS);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB delete post error:', err);
  }
}

function normalizeImageCandidates(pathStr: string): string[] {
  const clean = (pathStr || '')
    .trim()
    .replace(/^https?:\/\/(?:www\.)?aitoolhindi\.online/i, '');
  if (!clean) return [];
  const noLeading = clean.replace(/^\/+/, '');
  const withoutPublic = noLeading.replace(/^public\//, '');
  const withPublic = `public/${withoutPublic}`;
  const withSlash = `/${withoutPublic}`;
  return Array.from(new Set([clean, noLeading, withPublic, withSlash]));
}

// Media / Image Store Helpers
export async function saveIdbImage(pathStr: string, base64: string): Promise<void> {
  try {
    const db = await openDatabase();
    const canonical = pathStr.trim().replace(/^\/+/, '');
    const storedPath = canonical.startsWith('public/') ? canonical : `public/${canonical}`;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_IMAGES, 'readwrite');
      const store = tx.objectStore(STORE_IMAGES);
      store.put({ path: storedPath, base64, createdAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB save image notice:', err);
  }
}

export async function getIdbImage(pathStr: string): Promise<string | null> {
  try {
    const candidates = normalizeImageCandidates(pathStr);
    if (candidates.length === 0) return null;
    const db = await openDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_IMAGES, 'readonly');
      const store = tx.objectStore(STORE_IMAGES);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredImage[]) || [];
        const match = items.find((item) => candidates.includes(item.path));
        resolve(match?.base64 || null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function getAllPendingImages(): Promise<Array<{ path: string; base64: string }>> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_IMAGES, 'readonly');
      const store = tx.objectStore(STORE_IMAGES);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredImage[]) || [];
        resolve(items.map((i) => ({ path: i.path, base64: i.base64 })));
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function clearPendingImages(): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_IMAGES, 'readwrite');
      const store = tx.objectStore(STORE_IMAGES);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB clear images notice:', err);
  }
}
