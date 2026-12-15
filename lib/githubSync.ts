import { BlogPost } from './types';
import { toPostSummary } from './postClean';

export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
  branch?: string;
  autoPush?: boolean;
}

export interface PushFilePayload {
  path: string; // e.g. "public/wp-content/uploads/2026/12/example.webp" or "public/posts.json"
  content?: string; // UTF-8 text string (for JSON/text files)
  base64?: string; // Base64 string (for binary images or files)
}

export interface PushParams {
  config: GitHubConfig;
  commitMessage?: string;
  posts?: BlogPost[];
  updatedPost?: BlogPost;
  updatedPosts?: BlogPost[];
  images?: Array<{ path: string; base64: string }>;
  extraFiles?: PushFilePayload[];
}

export interface PushResult {
  success: boolean;
  commitSha?: string;
  commitUrl?: string;
  pushedFiles?: string[];
  error?: string;
}

function cleanBase64(str: string): string {
  return str.replace(/^data:[^;]+;base64,/, '').trim();
}

function getGitHubHeaders(token: string) {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'Aitoolhindi-Admin-Sync',
  };
}

export async function testGitHubConnection(config: GitHubConfig): Promise<{
  success: boolean;
  repoName?: string;
  defaultBranch?: string;
  isPrivate?: boolean;
  canPush?: boolean;
  error?: string;
}> {
  try {
    const owner = config.owner?.trim();
    const repo = config.repo?.trim();
    const token = config.token?.trim();

    if (!owner || !repo || !token) {
      return {
        success: false,
        error: 'Missing required fields: GitHub Token, Owner/Username, or Repository Name.',
      };
    }

    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: getGitHubHeaders(token),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const message =
        errJson?.message ||
        (res.status === 404
          ? `Repository "${owner}/${repo}" not found or token lacks access.`
          : res.status === 401
          ? 'Invalid or expired GitHub Personal Access Token.'
          : `GitHub API error (${res.status})`);
      return { success: false, error: message };
    }

    const data = await res.json();
    return {
      success: true,
      repoName: data.full_name,
      defaultBranch: data.default_branch || 'main',
      isPrivate: Boolean(data.private),
      canPush: Boolean(data.permissions?.push ?? true),
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error testing GitHub connection',
    };
  }
}

/**
 * Commits multiple files atomically to a GitHub repository using the Git Trees API.
 * Uploads images, updated posts.json, summaries, and slug JSON files in a single git commit.
 */
export async function pushChangesToGitHub(params: PushParams): Promise<PushResult> {
  const { config, commitMessage, posts, updatedPost, updatedPosts, images, extraFiles } = params;
  const owner = config.owner?.trim();
  const repo = config.repo?.trim();
  const token = config.token?.trim();
  const branch = config.branch?.trim() || 'main';

  if (!owner || !repo || !token) {
    return {
      success: false,
      error: 'GitHub configuration incomplete. Please provide Token, Owner, and Repo in Admin Settings.',
    };
  }

  const headers = getGitHubHeaders(token);
  const pushedFiles: string[] = [];

  try {
    // 1. Get current commit SHA of the branch
    const refRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${branch}`, {
      headers,
    });

    if (!refRes.ok) {
      const err = await refRes.json().catch(() => ({}));
      throw new Error(
        err?.message || `Branch "${branch}" not found in repository "${owner}/${repo}". Check branch name.`
      );
    }

    const refData = await refRes.json();
    const latestCommitSha = refData?.object?.sha;
    if (!latestCommitSha) {
      throw new Error(`Could not resolve commit SHA for branch "${branch}".`);
    }

    // 2. Get base tree SHA from the latest commit
    const commitRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/commits/${latestCommitSha}`,
      { headers }
    );
    if (!commitRes.ok) {
      throw new Error('Failed to fetch latest git commit tree.');
    }
    const commitData = await commitRes.json();
    const baseTreeSha = commitData?.tree?.sha;
    if (!baseTreeSha) {
      throw new Error('Could not resolve base tree SHA.');
    }

    // Helper: create Git Blob for binary or text content
    const createBlob = async (base64Content: string): Promise<string> => {
      const blobRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/blobs`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: base64Content, encoding: 'base64' }),
      });
      if (!blobRes.ok) {
        const errJson = await blobRes.json().catch(() => ({}));
        throw new Error(errJson?.message || 'Failed to create Git blob on GitHub.');
      }
      const blobData = await blobRes.json();
      return blobData.sha;
    };

    const treeItems: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];
    const newWpRelativePaths: string[] = [];

    // 3. Prepare Image Blobs (if any)
    if (Array.isArray(images)) {
      for (const img of images) {
        if (!img.path || !img.base64) continue;
        const normalizedPath = img.path.replace(/^\/+/, '');
        const sha = await createBlob(cleanBase64(img.base64));
        treeItems.push({ path: normalizedPath, mode: '100644', type: 'blob', sha });
        pushedFiles.push(normalizedPath);
        if (normalizedPath.startsWith('public/wp-content/')) {
          newWpRelativePaths.push(`/${normalizedPath.replace(/^public\//, '')}`);
        }
      }
    }

    // Keep public/wp-files.json in sync when new /wp-content/ images are pushed
    if (newWpRelativePaths.length > 0) {
      try {
        const wpRes = await fetch(
          `https://api.github.com/repos/${owner}/${repo}/contents/public/wp-files.json?ref=${encodeURIComponent(branch)}`,
          { headers }
        );
        if (wpRes.ok) {
          const wpMeta = await wpRes.json();
          if (wpMeta?.content) {
            const decoded = Buffer.from(String(wpMeta.content).replace(/\n/g, ''), 'base64').toString('utf-8');
            const parsed = JSON.parse(decoded);
            if (Array.isArray(parsed)) {
              const merged = Array.from(new Set([...parsed, ...newWpRelativePaths]));
              if (merged.length > parsed.length) {
                const wpBlobSha = await createBlob(Buffer.from(JSON.stringify(merged), 'utf-8').toString('base64'));
                treeItems.push({ path: 'public/wp-files.json', mode: '100644', type: 'blob', sha: wpBlobSha });
                pushedFiles.push('public/wp-files.json');
              }
            }
          }
        }
      } catch {
        // Non-fatal if wp-files.json cannot be read
      }
    }

    // 4. Prepare Posts Blobs (if updated posts provided)
    if (Array.isArray(posts) && posts.length > 0) {
      const postsJsonStr = JSON.stringify(posts, null, 2);
      const postsBlobSha = await createBlob(Buffer.from(postsJsonStr, 'utf-8').toString('base64'));

      // Update both public/posts.json and data/posts.json
      treeItems.push({ path: 'public/posts.json', mode: '100644', type: 'blob', sha: postsBlobSha });
      treeItems.push({ path: 'data/posts.json', mode: '100644', type: 'blob', sha: postsBlobSha });
      pushedFiles.push('public/posts.json', 'data/posts.json');

      // Update public/posts-summary.json
      const summaries = posts.map(toPostSummary);
      const summaryJsonStr = JSON.stringify(summaries);
      const summaryBlobSha = await createBlob(Buffer.from(summaryJsonStr, 'utf-8').toString('base64'));
      treeItems.push({ path: 'public/posts-summary.json', mode: '100644', type: 'blob', sha: summaryBlobSha });
      pushedFiles.push('public/posts-summary.json');

      // Write per-slug JSON for any modified posts
      const slugPostsToWrite = new Map<string, BlogPost>();
      if (Array.isArray(updatedPosts)) {
        for (const p of updatedPosts) {
          if (p && p.slug) {
            slugPostsToWrite.set(p.slug.toLowerCase().replace(/\/+$/, ''), p);
          }
        }
      }
      if (updatedPost && updatedPost.slug) {
        slugPostsToWrite.set(updatedPost.slug.toLowerCase().replace(/\/+$/, ''), updatedPost);
      }
      for (const [cleanSlug, postObj] of slugPostsToWrite.entries()) {
        const slugFile = `public/posts-by-slug/${cleanSlug}.json`;
        const slugJsonStr = JSON.stringify(postObj);
        const slugBlobSha = await createBlob(Buffer.from(slugJsonStr, 'utf-8').toString('base64'));
        treeItems.push({ path: slugFile, mode: '100644', type: 'blob', sha: slugBlobSha });
        pushedFiles.push(slugFile);
      }
    }

    // 5. Prepare Extra Files (e.g. categories.json or tools.json)
    if (Array.isArray(extraFiles)) {
      for (const f of extraFiles) {
        if (!f.path) continue;
        const normalizedPath = f.path.replace(/^\/+/, '');
        let b64 = '';
        if (f.base64) {
          b64 = cleanBase64(f.base64);
        } else if (f.content !== undefined) {
          b64 = Buffer.from(f.content, 'utf-8').toString('base64');
        }
        if (b64) {
          const sha = await createBlob(b64);
          treeItems.push({ path: normalizedPath, mode: '100644', type: 'blob', sha });
          pushedFiles.push(normalizedPath);
        }
      }
    }

    if (treeItems.length === 0) {
      return { success: true, pushedFiles: [], error: 'No files to commit.' };
    }

    // 6. Create Git Tree
    const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }),
    });

    if (!treeRes.ok) {
      const err = await treeRes.json().catch(() => ({}));
      throw new Error(err?.message || 'Failed to create Git tree.');
    }
    const treeData = await treeRes.json();
    const newTreeSha = treeData?.sha;
    if (!newTreeSha) {
      throw new Error('Git tree creation returned no SHA.');
    }

    // 7. Create Git Commit
    const message =
      commitMessage ||
      (updatedPost
        ? `Update article: "${updatedPost.title || updatedPost.slug}" [Admin Panel]`
        : `Update posts and media (${pushedFiles.length} file${pushedFiles.length === 1 ? '' : 's'}) [Admin Panel]`);

    const newCommitRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/commits`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        tree: newTreeSha,
        parents: [latestCommitSha],
      }),
    });

    if (!newCommitRes.ok) {
      const err = await newCommitRes.json().catch(() => ({}));
      throw new Error(err?.message || 'Failed to create Git commit.');
    }
    const newCommitData = await newCommitRes.json();
    const newCommitSha = newCommitData?.sha;
    if (!newCommitSha) {
      throw new Error('Git commit creation returned no SHA.');
    }

    // 8. Update branch ref
    const updateRefRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/refs/heads/${branch}`,
      {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ sha: newCommitSha, force: false }),
      }
    );

    if (!updateRefRes.ok) {
      const err = await updateRefRes.json().catch(() => ({}));
      throw new Error(err?.message || 'Failed to update branch ref with new commit.');
    }

    const commitUrl = `https://github.com/${owner}/${repo}/commit/${newCommitSha}`;
    return {
      success: true,
      commitSha: newCommitSha,
      commitUrl,
      pushedFiles,
    };
  } catch (err) {
    console.error('GitHub Sync Error:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error pushing to GitHub',
    };
  }
}
