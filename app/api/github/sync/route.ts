import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { BlogPost } from '@/lib/types';
import {
  testGitHubConnection,
  pushChangesToGitHub,
  GitHubConfig,
} from '@/lib/githubSync';
import { invalidatePostsCache } from '@/lib/serverPosts';
import { toPostSummary } from '@/lib/postClean';

export const dynamic = 'force-dynamic';

function resolveConfig(bodyConfig?: Partial<GitHubConfig>): GitHubConfig {
  return {
    token: (bodyConfig?.token || process.env.GITHUB_TOKEN || '').trim(),
    owner: (bodyConfig?.owner || process.env.GITHUB_OWNER || '').trim(),
    repo: (bodyConfig?.repo || process.env.GITHUB_REPO || '').trim(),
    branch: (bodyConfig?.branch || process.env.GITHUB_BRANCH || 'main').trim(),
    autoPush: bodyConfig?.autoPush !== undefined ? Boolean(bodyConfig.autoPush) : false,
  };
}

function persistToDisk(
  posts?: BlogPost[],
  updatedPost?: BlogPost,
  images?: Array<{ path: string; base64: string }>,
  extraFiles?: Array<{ path: string; content?: string; base64?: string }>,
  updatedPosts?: BlogPost[]
) {
  try {
    const cwd = process.cwd();
    // 1. Save posts
    if (Array.isArray(posts) && posts.length > 0) {
      fs.writeFileSync(path.join(cwd, 'data', 'posts.json'), JSON.stringify(posts, null, 2), 'utf-8');
      fs.writeFileSync(path.join(cwd, 'public', 'posts.json'), JSON.stringify(posts), 'utf-8');
      fs.writeFileSync(
        path.join(cwd, 'public', 'posts-summary.json'),
        JSON.stringify(posts.map(toPostSummary)),
        'utf-8'
      );
      const slugDir = path.join(cwd, 'public', 'posts-by-slug');
      const toWrite = [...(Array.isArray(updatedPosts) ? updatedPosts : []), ...(updatedPost ? [updatedPost] : [])];
      if (toWrite.length > 0) {
        fs.mkdirSync(slugDir, { recursive: true });
        for (const p of toWrite) {
          if (p && p.slug) {
            fs.writeFileSync(
              path.join(slugDir, `${p.slug.toLowerCase().replace(/\/+$/, '')}.json`),
              JSON.stringify(p),
              'utf-8'
            );
          }
        }
      }
    }

    // 2. Save any newly uploaded images to public/wp-content/uploads/YYYY/MM/...
    if (Array.isArray(images) && images.length > 0) {
      const wpRelUrls: string[] = [];
      for (const img of images) {
        if (!img.path || !img.base64) continue;
        const normalizedRel = img.path.replace(/^\/+/, '');
        const targetFile = path.join(cwd, normalizedRel);
        fs.mkdirSync(path.dirname(targetFile), { recursive: true });
        const cleanB64 = img.base64.replace(/^data:[^;]+;base64,/, '');
        fs.writeFileSync(targetFile, Buffer.from(cleanB64, 'base64'));
        if (normalizedRel.startsWith('public/wp-content/')) {
          wpRelUrls.push(`/${normalizedRel.replace(/^public\//, '')}`);
        }
      }
      if (wpRelUrls.length > 0) {
        const wpFilesPath = path.join(cwd, 'public', 'wp-files.json');
        if (fs.existsSync(wpFilesPath)) {
          try {
            const existing = JSON.parse(fs.readFileSync(wpFilesPath, 'utf-8'));
            if (Array.isArray(existing)) {
              const merged = Array.from(new Set([...existing, ...wpRelUrls]));
              if (merged.length > existing.length) {
                fs.writeFileSync(wpFilesPath, JSON.stringify(merged), 'utf-8');
              }
            }
          } catch {}
        }
      }
    }

    // 3. Persist extra files (categories.json, tools.json) locally if writable
    if (Array.isArray(extraFiles)) {
      for (const f of extraFiles) {
        if (!f.path || f.content === undefined) continue;
        const normalizedRel = f.path.replace(/^\/+/, '');
        const targetFile = path.join(cwd, normalizedRel);
        fs.mkdirSync(path.dirname(targetFile), { recursive: true });
        fs.writeFileSync(targetFile, f.content, 'utf-8');
      }
    }
  } catch (err) {
    // Expected on read-only edge runtimes
    console.warn('Local disk persist notice:', err);
  }
}

export async function GET() {
  const config = resolveConfig();
  return NextResponse.json({
    hasToken: Boolean(config.token),
    owner: config.owner,
    repo: config.repo,
    branch: config.branch,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action || 'push';
    const config = resolveConfig(body?.config);

    if (action === 'test') {
      const testRes = await testGitHubConnection(config);
      return NextResponse.json(testRes);
    }

    if (action === 'push') {
      const posts = body?.posts as BlogPost[] | undefined;
      const updatedPost = body?.updatedPost as BlogPost | undefined;
      const updatedPosts = body?.updatedPosts as BlogPost[] | undefined;
      const images = body?.images as Array<{ path: string; base64: string }> | undefined;
      const commitMessage = body?.commitMessage as string | undefined;

      // Always save to local filesystem in dev first
      persistToDisk(posts, updatedPost, images, body?.extraFiles, updatedPosts);
      invalidatePostsCache();

      // If GitHub credentials not configured, succeed with local save note
      if (!config.token || !config.owner || !config.repo) {
        return NextResponse.json({
          success: true,
          savedLocally: true,
          warning:
            'Saved locally. Configure GitHub Personal Access Token and Repository in Admin Settings to push to live site.',
        });
      }

      // Execute atomic push to GitHub
      const pushRes = await pushChangesToGitHub({
        config,
        commitMessage,
        posts,
        updatedPost,
        updatedPosts,
        images,
        extraFiles: body?.extraFiles,
      });

      return NextResponse.json({
        ...pushRes,
        savedLocally: true,
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    console.error('GitHub API route error:', err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
