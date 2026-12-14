import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import fs from 'node:fs';
import path from 'node:path';
import { BlogPost } from '@/lib/types';
import {
  getAllPostsServer,
  invalidatePostsCache,
  normalizePostMediaUrlsAsync,
} from '@/lib/serverPosts';
import {
  deletePostFromFirestoreLite,
  savePostToFirestoreLite,
} from '@/lib/firebaseServer';
import { cleanPostForExport, toPostSummary } from '@/lib/postClean';

export const dynamic = 'force-dynamic';

const POSTS_FILE_PATH = path.join(process.cwd(), 'data', 'posts.json');
const PUBLIC_POSTS_FILE_PATH = path.join(process.cwd(), 'public', 'posts.json');
const SUMMARY_FILE_PATH = path.join(process.cwd(), 'public', 'posts-summary.json');
const BY_SLUG_DIR = path.join(process.cwd(), 'public', 'posts-by-slug');

function tryPersistArticlesToLocalDisk(posts: BlogPost[], updatedPost?: BlogPost) {
  try {
    fs.writeFileSync(POSTS_FILE_PATH, JSON.stringify(posts, null, 2), 'utf-8');
    fs.writeFileSync(PUBLIC_POSTS_FILE_PATH, JSON.stringify(posts), 'utf-8');
    fs.writeFileSync(
      SUMMARY_FILE_PATH,
      JSON.stringify(posts.map(toPostSummary)),
      'utf-8'
    );
    if (updatedPost && updatedPost.slug) {
      fs.mkdirSync(BY_SLUG_DIR, { recursive: true });
      fs.writeFileSync(
        path.join(BY_SLUG_DIR, `${updatedPost.slug.toLowerCase()}.json`),
        JSON.stringify(updatedPost),
        'utf-8'
      );
    }
  } catch {
    // Expected on read-only Cloudflare Workers filesystem; Firestore Lite remains authoritative
  }
}

export async function GET(req: NextRequest) {
  try {
    const isAdmin = req.nextUrl.searchParams.get('admin') === '1';
    const cleaned = await getAllPostsServer();
    return NextResponse.json(
      { posts: cleaned },
      {
        headers: {
          'Cache-Control': isAdmin
            ? 'no-store, must-revalidate'
            : 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    );
  } catch (error: unknown) {
    console.error('Failed to read posts:', error);
    const message = error instanceof Error ? error.message : 'Failed to load posts';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawPost = body?.post as Partial<BlogPost> | undefined;
    if (!rawPost || !rawPost.title) {
      return NextResponse.json({ error: 'Article title is required.' }, { status: 400 });
    }

    const rawSlug = (rawPost.slug || rawPost.title)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const cleanSlug = rawSlug || `post-${Date.now()}`;
    const canonicalId = rawPost.id?.trim() || `blog-${cleanSlug}`;

    const sanitizedFaqs = Array.isArray(rawPost.faqs)
      ? rawPost.faqs
          .map((item) => ({
            question: String(item?.question || '').trim(),
            answer: String(item?.answer || '').trim(),
          }))
          .filter((item) => item.question.length > 0 && item.answer.length > 0)
      : undefined;

    const postObj = await normalizePostMediaUrlsAsync(
      cleanPostForExport({
        id: canonicalId,
        slug: cleanSlug,
        title: rawPost.title.trim(),
        excerpt: (rawPost.excerpt || '').trim(),
        metaDescription: (rawPost.metaDescription || '').trim(),
        content: rawPost.content || '<p></p>',
        category: (rawPost.category || 'AI Guides').trim(),
        author: (rawPost.author || 'Anwar').trim(),
        date: rawPost.date || new Date().toLocaleDateString('hi-IN'),
        readTime: rawPost.readTime || '5 min read',
        image: rawPost.image || '',
        imageAlt: rawPost.imageAlt || rawPost.title.trim(),
        imageSlug: rawPost.imageSlug ? rawPost.imageSlug.trim() : undefined,
        status: rawPost.status || 'published',
        noIndex: Boolean(rawPost.noIndex),
        faqs: sanitizedFaqs && sanitizedFaqs.length > 0 ? sanitizedFaqs : undefined,
        recommendedTools: Array.isArray(rawPost.recommendedTools)
          ? rawPost.recommendedTools.filter(Boolean)
          : undefined,
        createdAt: rawPost.createdAt || Date.now(),
        updatedAt: Date.now(),
      })
    );

    const posts = await getAllPostsServer();
    const idx = posts.findIndex(
      (p) => p.id === postObj.id || p.slug.toLowerCase() === postObj.slug.toLowerCase()
    );
    if (idx >= 0) {
      posts[idx] = postObj;
    } else {
      posts.unshift(postObj);
    }

    await savePostToFirestoreLite(postObj);
    tryPersistArticlesToLocalDisk(posts, postObj);
    invalidatePostsCache();

    try {
      revalidatePath('/');
      revalidatePath(`/${postObj.slug}`);
    } catch {}

    return NextResponse.json({ post: postObj, posts });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save article';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id') || '';
    const slug = req.nextUrl.searchParams.get('slug') || '';
    if (!id && !slug) {
      return NextResponse.json({ error: 'Article id or slug is required.' }, { status: 400 });
    }

    const posts = await getAllPostsServer();
    const filtered = posts.filter(
      (p) => p.id !== id && p.slug.toLowerCase() !== slug.toLowerCase()
    );

    await deletePostFromFirestoreLite(id, slug);
    tryPersistArticlesToLocalDisk(filtered);
    invalidatePostsCache();

    try {
      revalidatePath('/');
      if (slug) revalidatePath(`/${slug}`);
    } catch {}

    return NextResponse.json({ posts: filtered });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete article';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
