import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import fs from 'node:fs';
import path from 'node:path';
import { BlogPost } from '@/lib/types';
import { getAllPostsServer, invalidatePostsCache } from '@/lib/serverPosts';
import { toPostSummary } from '@/lib/postClean';

export const dynamic = 'force-dynamic';

const POSTS_FILE_PATH = path.join(process.cwd(), 'data', 'posts.json');
const PUBLIC_POSTS_FILE_PATH = path.join(process.cwd(), 'public', 'posts.json');
const SUMMARY_FILE_PATH = path.join(process.cwd(), 'public', 'posts-summary.json');
const BY_SLUG_DIR = path.join(process.cwd(), 'public', 'posts-by-slug');

const CATEGORIES_DATA_PATH = path.join(process.cwd(), 'data', 'categories.json');
const CATEGORIES_PUBLIC_PATH = path.join(process.cwd(), 'public', 'categories.json');

interface CategorySettings {
  customCategories: string[];
  deletedCategories: string[];
}

function getLocalCategorySettings(): CategorySettings {
  try {
    for (const filePath of [CATEGORIES_DATA_PATH, CATEGORIES_PUBLIC_PATH]) {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.customCategories)) {
          return {
            customCategories: parsed.customCategories,
            deletedCategories: Array.isArray(parsed.deletedCategories) ? parsed.deletedCategories : [],
          };
        }
      }
    }
  } catch {}
  return {
    customCategories: [
      'Image Tutorials',
      'AI Guides',
      'Coding Tutorials',
      'Audio Tutorials',
      'Video Tutorials',
      'App Tutorials',
      'Earn with AI Tutorials',
      'Best AI Tools',
      'LLM Tutorials',
    ],
    deletedCategories: [],
  };
}

function persistCategorySettings(settings: CategorySettings) {
  try {
    const jsonStr = JSON.stringify(settings, null, 2);
    fs.writeFileSync(CATEGORIES_DATA_PATH, jsonStr, 'utf-8');
    fs.writeFileSync(CATEGORIES_PUBLIC_PATH, jsonStr, 'utf-8');
  } catch {}
}

function tryPersistPostsToDisk(posts: BlogPost[], updatedPosts: BlogPost[]) {
  try {
    fs.writeFileSync(POSTS_FILE_PATH, JSON.stringify(posts, null, 2), 'utf-8');
    fs.writeFileSync(PUBLIC_POSTS_FILE_PATH, JSON.stringify(posts), 'utf-8');
    fs.writeFileSync(SUMMARY_FILE_PATH, JSON.stringify(posts.map(toPostSummary)), 'utf-8');
    fs.mkdirSync(BY_SLUG_DIR, { recursive: true });
    for (const post of updatedPosts) {
      if (post.slug) {
        fs.writeFileSync(
          path.join(BY_SLUG_DIR, `${post.slug.toLowerCase().replace(/\/+$/, '')}.json`),
          JSON.stringify(post),
          'utf-8'
        );
      }
    }
  } catch {
    // Expected on read-only environments
  }
}

export async function GET() {
  try {
    const [posts, settings] = await Promise.all([
      getAllPostsServer(),
      Promise.resolve(getLocalCategorySettings()),
    ]);
    return NextResponse.json(
      {
        customCategories: settings.customCategories,
        deletedCategories: settings.deletedCategories,
        totalPosts: posts.length,
      },
      {
        headers: {
          'Cache-Control': 'no-store, must-revalidate',
        },
      }
    );
  } catch (error: unknown) {
    console.error('Failed to load categories:', error);
    const message = error instanceof Error ? error.message : 'Failed to load categories';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body?.action || '');

    const [posts, settings] = await Promise.all([
      getAllPostsServer(),
      Promise.resolve(getLocalCategorySettings()),
    ]);

    if (action === 'create') {
      const name = String(body?.name || '').trim();
      if (!name) {
        return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
      }
      const nextCustom = Array.from(new Set([...settings.customCategories, name]));
      const nextDeleted = settings.deletedCategories.filter(
        (c) => c.toLowerCase() !== name.toLowerCase()
      );
      const nextSettings = {
        customCategories: nextCustom,
        deletedCategories: nextDeleted,
      };
      persistCategorySettings(nextSettings);
      return NextResponse.json({
        ...nextSettings,
        posts,
      });
    }

    if (action === 'rename') {
      const from = String(body?.from || '').trim();
      const to = String(body?.to || '').trim();
      const caseInsensitive = Boolean(body?.caseInsensitive);
      if (!from || !to) {
        return NextResponse.json(
          { error: 'Both source and target category names are required.' },
          { status: 400 }
        );
      }

      const now = Date.now();
      const updatedPosts: BlogPost[] = [];
      const nextPosts = posts.map((post) => {
        const cat = (post.category || '').trim();
        const matched = caseInsensitive
          ? cat.toLowerCase() === from.toLowerCase()
          : cat === from;
        if (!matched) return post;
        const nextPost: BlogPost = { ...post, category: to, updatedAt: now };
        updatedPosts.push(nextPost);
        return nextPost;
      });

      const nextCustom = Array.from(
        new Set([
          ...settings.customCategories.filter((c) => c !== from),
          to,
        ])
      );
      const nextDeleted = settings.deletedCategories.filter((c) => c !== from);
      const nextSettings = {
        customCategories: nextCustom,
        deletedCategories: nextDeleted,
      };
      persistCategorySettings(nextSettings);
      tryPersistPostsToDisk(nextPosts, updatedPosts);
      invalidatePostsCache();

      try {
        revalidatePath('/');
      } catch {}

      return NextResponse.json({
        updatedCount: updatedPosts.length,
        posts: nextPosts,
        ...nextSettings,
      });
    }

    if (action === 'toggleVisibility') {
      const category = String(body?.category || '').trim();
      const hidden = Boolean(body?.hidden);
      if (!category) {
        return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
      }
      const nextDeleted = hidden
        ? Array.from(new Set([...settings.deletedCategories, category]))
        : settings.deletedCategories.filter((c) => c !== category);
      const nextSettings = {
        customCategories: settings.customCategories,
        deletedCategories: nextDeleted,
      };
      persistCategorySettings(nextSettings);
      return NextResponse.json({
        ...nextSettings,
        posts,
      });
    }

    if (action === 'delete') {
      const category = String(body?.category || '').trim();
      const moveTo = String(body?.moveTo || 'AI Guides').trim() || 'AI Guides';
      if (!category) {
        return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
      }
      if (category === moveTo) {
        return NextResponse.json(
          { error: 'Target category must be different from deleted category.' },
          { status: 400 }
        );
      }

      const now = Date.now();
      const updatedPosts: BlogPost[] = [];
      const nextPosts = posts.map((post) => {
        if ((post.category || '').trim() !== category) return post;
        const nextPost: BlogPost = { ...post, category: moveTo, updatedAt: now };
        updatedPosts.push(nextPost);
        return nextPost;
      });

      const nextCustom = settings.customCategories.filter((c) => c !== category);
      const nextDeleted = settings.deletedCategories.filter((c) => c !== category);
      const nextSettings = {
        customCategories: nextCustom,
        deletedCategories: nextDeleted,
      };
      persistCategorySettings(nextSettings);
      tryPersistPostsToDisk(nextPosts, updatedPosts);
      invalidatePostsCache();

      try {
        revalidatePath('/');
      } catch {}

      return NextResponse.json({
        reassignedCount: updatedPosts.length,
        posts: nextPosts,
        ...nextSettings,
      });
    }

    return NextResponse.json({ error: 'Unsupported category action.' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Category update failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
