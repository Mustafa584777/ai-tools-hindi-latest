import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { invalidatePostsCache } from '@/lib/serverPosts';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    invalidatePostsCache();
    try {
      revalidatePath('/', 'layout');
      revalidatePath('/tools/', 'page');
    } catch {
      // Ignore revalidatePath errors outside Next.js server request context
    }
    return NextResponse.json({
      success: true,
      cleared: ['serverPostsMemoryCache', 'frontendNextjsRoutes'],
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Cache clear failed' },
      { status: 500 }
    );
  }
}
