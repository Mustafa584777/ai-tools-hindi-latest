import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

function slugifyFileName(name: string): string {
  const parts = name.split('.');
  const ext = (parts.pop() || 'jpg').toLowerCase();
  const rawBase = parts.join('.');
  const cleanBase = rawBase
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'image';
  const cleanExt = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext) ? ext : 'jpg';
  return `${cleanBase}.${cleanExt}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawBase64 = (body?.base64 || body?.fileBase64 || '').trim();
    if (!rawBase64) {
      return NextResponse.json({ error: 'Image base64 data is required.' }, { status: 400 });
    }

    const now = new Date();
    const yyyy = String(now.getFullYear());
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const folder = (body?.folder || `${yyyy}/${mm}`).replace(/^\/+|\/+$/g, '');

    const originalName = String(body?.fileName || body?.name || 'article-img').trim();
    const baseSlug = slugifyFileName(originalName);
    let finalFileName = baseSlug;
    if (!body?.preserveFileName) {
      const uniqueSuffix = Date.now().toString(36);
      const dotIdx = baseSlug.lastIndexOf('.');
      const namePart = dotIdx > 0 ? baseSlug.slice(0, dotIdx) : baseSlug;
      const extPart = dotIdx > 0 ? baseSlug.slice(dotIdx + 1) : 'jpg';
      finalFileName = `${namePart}-${uniqueSuffix}.${extPart}`;
    }

    const relativeUrl = `/wp-content/uploads/${folder}/${finalFileName}`;
    const repoPath = `public/wp-content/uploads/${folder}/${finalFileName}`;

    // Attempt to write immediately to local disk (dev / Node runtime)
    try {
      const cwd = process.cwd();
      const fullPath = path.join(cwd, 'public', 'wp-content', 'uploads', folder, finalFileName);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      const cleanData = rawBase64.replace(/^data:[^;]+;base64,/, '');
      fs.writeFileSync(fullPath, Buffer.from(cleanData, 'base64'));

      const wpFilesPath = path.join(cwd, 'public', 'wp-files.json');
      if (fs.existsSync(wpFilesPath)) {
        try {
          const existing = JSON.parse(fs.readFileSync(wpFilesPath, 'utf-8'));
          if (Array.isArray(existing) && !existing.includes(relativeUrl)) {
            existing.push(relativeUrl);
            fs.writeFileSync(wpFilesPath, JSON.stringify(existing), 'utf-8');
          }
        } catch {}
      }
    } catch {
      // Graceful fallback on read-only environments
    }

    return NextResponse.json({
      url: relativeUrl,
      repoPath,
      fileName: finalFileName,
      base64: rawBase64,
    });
  } catch (err) {
    console.error('Image upload error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Image upload failed' },
      { status: 500 }
    );
  }
}
