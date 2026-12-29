import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dataDir = path.join(root, 'data');
const publicDir = path.join(root, 'public');
const wpRoot = path.join(publicDir, 'wp-content');
const postsBySlugDir = path.join(publicDir, 'posts-by-slug');

function stripTableOfContents(html = '') {
  if (!html) return '';
  let cleaned = html;

  // 1. Balanced div removal for ez-toc-container / toc_container / lwptoc (preserving any accidental <figure> images inside)
  let matchIdx = -1;
  while (
    (matchIdx = cleaned.search(
      /<div\b[^>]*\b(?:id=["'](?:ez-toc-container|toc_container)["']|class=["'][^"']*\b(?:ez-toc-container|ez-toc|toc_container|lwptoc)\b[^"']*["'])/i
    )) !== -1
  ) {
    let depth = 0;
    let endIdx = -1;
    const sub = cleaned.substring(matchIdx);
    const regex = /<\/?div\b[^>]*>/gi;
    let m;
    while ((m = regex.exec(sub)) !== null) {
      if (m[0].startsWith('</')) {
        depth--;
        if (depth === 0) {
          endIdx = matchIdx + m.index + m[0].length;
          break;
        }
      } else {
        depth++;
      }
    }
    if (endIdx !== -1) {
      const removedBlock = cleaned.substring(matchIdx, endIdx);
      const rescuedFigures = removedBlock.match(/<figure\b[^>]*class=["'][^"']*wp-block-image[^"']*["'][^>]*>[\s\S]*?<\/figure>/gi) || [];
      cleaned = cleaned.substring(0, matchIdx) + rescuedFigures.join('') + cleaned.substring(endIdx);
    } else {
      break;
    }
  }

  // 2. Remove any orphaned <nav> containing ez-toc-list or Table of Contents label
  cleaned = cleaned.replace(/<nav\b[^>]*>[\s\S]*?ez-toc-list[\s\S]*?<\/nav>\s*(?:<\/div>\s*)?/gi, '');
  cleaned = cleaned.replace(/<nav\b[^>]*aria-label=["']Table of Contents["'][^>]*>[\s\S]*?<\/nav>\s*/gi, '');
  cleaned = cleaned.replace(/<ul\b[^>]*class=["'][^"']*ez-toc-list[^"']*["'][^>]*>[\s\S]*?<\/ul>/gi, '');

  // 3. Remove ez-toc marker spans and leftover empty paragraphs
  cleaned = cleaned.replace(/<span\b[^>]*class=["'][^"']*ez-toc-section(?:-end)?[^"']*["'][^>]*><\/span>/gi, '');
  cleaned = cleaned.replace(/<p>\s*<\/p>/gi, '');

  return cleaned.trim();
}

function collectWpFiles() {
  const files = new Set();
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        const rel = '/' + path.relative(publicDir, fullPath).replace(/\\/g, '/');
        files.add(rel);
      }
    }
  }
  walk(wpRoot);
  return files;
}

function resolveWpMediaPath(rawUrl, localFiles) {
  if (!rawUrl) return rawUrl;
  let trimmed = rawUrl.trim().replace(/^http:\/\/(www\.)?aitoolhindi\.online/i, 'https://aitoolhindi.online');
  const match = trimmed.match(/^(?:https?:\/\/(?:www\.)?aitoolhindi\.online)?(\/wp-content\/[^\s"'<>]+)$/i);
  if (!match || !match[1]) return trimmed;
  const localRelPath = match[1].split('?')[0];
  return localFiles.has(localRelPath) ? localRelPath : `https://aitoolhindi.online${localRelPath}`;
}

function normalizePost(post, localFiles) {
  const image = resolveWpMediaPath(post.image || '', localFiles);
  let content = stripTableOfContents(post.content || '');
  content = content.replace(/http:\/\/(www\.)?aitoolhindi\.online/gi, 'https://aitoolhindi.online');
  content = content.replace(
    /(?:https?:\/\/(?:www\.)?aitoolhindi\.online)?(\/wp-content\/[^\s"'<>,]+)/gi,
    (_full, wpPath) => {
      const cleanPath = wpPath.split('?')[0];
      return localFiles.has(cleanPath) ? cleanPath : `https://aitoolhindi.online${cleanPath}`;
    }
  );
  return { ...post, image, content };
}

function main() {
  const localFiles = collectWpFiles();
  fs.writeFileSync(path.join(publicDir, 'wp-files.json'), JSON.stringify([...localFiles]), 'utf-8');

  const postsFile = path.join(dataDir, 'posts.json');
  if (fs.existsSync(postsFile)) {
    const rawPosts = JSON.parse(fs.readFileSync(postsFile, 'utf-8'));
    if (Array.isArray(rawPosts)) {
      fs.mkdirSync(postsBySlugDir, { recursive: true });
      const summaries = [];
      const normalizedPosts = [];
      for (const rawPost of rawPosts) {
        const post = normalizePost(rawPost, localFiles);
        normalizedPosts.push(post);
        const cleanSlug = String(post.slug || '')
          .replace(/\/+$/, '')
          .trim()
          .toLowerCase();
        if (cleanSlug) {
          fs.writeFileSync(
            path.join(postsBySlugDir, `${cleanSlug}.json`),
            JSON.stringify(post),
            'utf-8'
          );
        }
        summaries.push({
          id: post.id,
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          metaDescription: post.metaDescription,
          content: '',
          category: post.category,
          author: post.author,
          date: post.date,
          readTime: post.readTime,
          image: post.image,
          imageAlt: post.imageAlt,
          imageSlug: post.imageSlug,
          status: post.status,
          noIndex: post.noIndex,
          recommendedTools: post.recommendedTools,
          createdAt: post.createdAt,
          updatedAt: post.updatedAt,
        });
      }
      fs.writeFileSync(path.join(publicDir, 'posts.json'), JSON.stringify(normalizedPosts), 'utf-8');
      fs.writeFileSync(path.join(publicDir, 'posts-summary.json'), JSON.stringify(summaries), 'utf-8');
    }
  }

  const toolsFile = path.join(dataDir, 'tools.json');
  if (fs.existsSync(toolsFile)) {
    fs.copyFileSync(toolsFile, path.join(publicDir, 'tools.json'));
  }

  const promptsFile = path.join(dataDir, 'prompts.json');
  if (fs.existsSync(promptsFile)) {
    fs.copyFileSync(promptsFile, path.join(publicDir, 'prompts.json'));
  }

  console.log('[prepare-cf-assets] Generated public/posts.json, posts-summary.json, posts-by-slug/, tools.json, prompts.json, wp-files.json');
}

main();
