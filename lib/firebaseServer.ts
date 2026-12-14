import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  getDoc,
  setDoc,
  deleteDoc,
  doc,
  setLogLevel,
} from 'firebase/firestore/lite';
import firebaseConfig from '../firebase-applet-config.json';
import type { BlogPost, AiTool } from './types';

function getLiteDb() {
  try {
    setLogLevel('silent');
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    const dbId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
    return dbId ? getFirestore(app, dbId) : getFirestore(app);
  } catch {
    return null;
  }
}

export async function getPostsFromFirestoreLite(): Promise<BlogPost[]> {
  try {
    const db = getLiteDb();
    if (!db) return [];
    const snap = await getDocs(collection(db, 'blogPosts'));
    const slugMap = new Map<string, BlogPost>();
    snap.forEach((docSnap) => {
      const data = docSnap.data() as BlogPost;
      const rawSlug = (data.slug || docSnap.id.replace(/^blog-/, '')).trim();
      if (!rawSlug) return;
      const cleanSlug = rawSlug
        .toLowerCase()
        .replace(/[^a-z0-9\-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const canonicalId = `blog-${cleanSlug}`;
      const normalized: BlogPost = {
        ...data,
        id: canonicalId,
        slug: cleanSlug,
        createdAt: data.createdAt || Date.now(),
      };
      const existing = slugMap.get(cleanSlug);
      const normTs = normalized.updatedAt || normalized.createdAt || 0;
      const existTs = existing ? (existing.updatedAt || existing.createdAt || 0) : -1;
      if (!existing || normTs >= existTs) {
        slugMap.set(cleanSlug, normalized);
      }
    });
    return Array.from(slugMap.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch {
    return [];
  }
}

export async function getPostBySlugFromFirestoreLite(cleanSlug: string): Promise<BlogPost | null> {
  try {
    const db = getLiteDb();
    if (!db) return null;

    const candidateIds = [`blog-${cleanSlug}`, cleanSlug];
    for (const candidateId of candidateIds) {
      try {
        const snap = await getDoc(doc(db, 'blogPosts', candidateId));
        if (snap.exists()) {
          return snap.data() as BlogPost;
        }
      } catch {}
    }

    const all = await getPostsFromFirestoreLite();
    return (
      all.find((p) => {
        const pSlug = (p.slug || '').replace(/\/+$/, '').trim().toLowerCase();
        const pId = (p.id || '').replace(/^blog-/, '').trim().toLowerCase();
        return pSlug === cleanSlug || pId === cleanSlug;
      }) || null
    );
  } catch {
    return null;
  }
}

export async function savePostToFirestoreLite(post: BlogPost): Promise<boolean> {
  try {
    const db = getLiteDb();
    if (!db) return false;
    await setDoc(doc(db, 'blogPosts', post.id), post);
    return true;
  } catch {
    return false;
  }
}

export async function deletePostFromFirestoreLite(id: string, slug?: string): Promise<boolean> {
  try {
    const db = getLiteDb();
    if (!db) return false;
    const keys = new Set(
      [id, slug, slug ? `blog-${slug}` : '', id.replace(/^blog-/, '')].filter(Boolean) as string[]
    );
    for (const k of keys) {
      try {
        await deleteDoc(doc(db, 'blogPosts', k));
      } catch {}
    }
    return true;
  } catch {
    return false;
  }
}

export interface CategorySettings {
  customCategories: string[];
  deletedCategories: string[];
  updatedAt?: number;
}

export async function getCategorySettingsFromFirestoreLite(): Promise<CategorySettings> {
  try {
    const db = getLiteDb();
    if (!db) return { customCategories: [], deletedCategories: [] };
    const catDoc = await getDoc(doc(db, 'settings', 'categories'));
    if (catDoc.exists()) {
      const data = catDoc.data() as {
        customCategories?: unknown;
        deletedCategories?: unknown;
        updatedAt?: number;
      };
      return {
        customCategories: Array.isArray(data?.customCategories)
          ? data.customCategories.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
          : [],
        deletedCategories: Array.isArray(data?.deletedCategories)
          ? data.deletedCategories.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
          : [],
        updatedAt: typeof data?.updatedAt === 'number' ? data.updatedAt : undefined,
      };
    }
    return { customCategories: [], deletedCategories: [] };
  } catch {
    return { customCategories: [], deletedCategories: [] };
  }
}

export async function saveCategorySettingsToFirestoreLite(
  settings: CategorySettings
): Promise<boolean> {
  try {
    const db = getLiteDb();
    if (!db) return false;
    await setDoc(doc(db, 'settings', 'categories'), {
      customCategories: Array.from(new Set(settings.customCategories.map((c) => c.trim()).filter(Boolean))),
      deletedCategories: Array.from(new Set(settings.deletedCategories.map((c) => c.trim()).filter(Boolean))),
      updatedAt: Date.now(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function getDeletedCategoriesFromFirestoreLite(): Promise<string[]> {
  const settings = await getCategorySettingsFromFirestoreLite();
  return settings.deletedCategories;
}

export async function getToolsFromFirestoreLite(): Promise<AiTool[]> {
  try {
    const db = getLiteDb();
    if (!db) return [];
    const snap = await getDocs(collection(db, 'aiTools'));
    const list: AiTool[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as AiTool;
      if (d && d.slug) {
        list.push({ ...d, id: d.id || docSnap.id });
      }
    });
    return list;
  } catch {
    return [];
  }
}

export async function saveToolToFirestoreLite(tool: AiTool): Promise<boolean> {
  try {
    const db = getLiteDb();
    if (!db) return false;
    await setDoc(doc(db, 'aiTools', tool.id), tool);
    return true;
  } catch {
    return false;
  }
}

export async function deleteToolFromFirestoreLite(id: string, slug?: string): Promise<boolean> {
  try {
    const db = getLiteDb();
    if (!db) return false;
    const keys = new Set([id, slug ? `tool-${slug}` : '', slug].filter(Boolean) as string[]);
    for (const k of keys) {
      try {
        await deleteDoc(doc(db, 'aiTools', k));
      } catch {}
    }
    return true;
  } catch {
    return false;
  }
}

export async function fetchMediaImageBySlugFromFirestoreLite(slug: string): Promise<string | null> {
  try {
    const db = getLiteDb();
    if (!db) return null;

    let mediaId = slug;
    try {
      const slugDoc = await getDoc(doc(db, 'mediaImageSlugs', slug));
      if (slugDoc.exists()) {
        const data = slugDoc.data() as { mediaId?: string };
        if (data?.mediaId) mediaId = data.mediaId;
      }
    } catch {}

    const metaDoc = await getDoc(doc(db, 'mediaImages', mediaId));
    if (!metaDoc.exists()) return null;
    const { totalChunks } = metaDoc.data() as { totalChunks: number };
    let fullData = '';
    for (let i = 0; i < totalChunks; i++) {
      const chunkDoc = await getDoc(doc(db, 'mediaImages', `${mediaId}_chunk_${i}`));
      if (chunkDoc.exists()) {
        fullData += (chunkDoc.data() as { data: string }).data;
      }
    }
    return fullData || null;
  } catch {
    return null;
  }
}

