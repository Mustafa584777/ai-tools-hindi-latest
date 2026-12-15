import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

function slugifyFileName(name: string): string {
  const parts = name.split('.');
  const ext = (parts.pop() || 'webp').toLowerCase();
  const rawBase = parts.join('.');
  const cleanBase =
    rawBase
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'image';
  const cleanExt = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext) ? ext : 'webp';
  return `${cleanBase}.${cleanExt}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let rawBase64 = String(body?.base64 || body?.fileBase64 || '').trim();
    if (!rawBase64) {
      return NextResponse.json({ error: 'Image base64 data is required.' }, { status: 400 });
    }

    const now = new Date();
    const yyyy = String(now.getFullYear());
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const folder = String(body?.folder || `${yyyy}/${mm}`).replace(/^\/+|\/+$/g, '');

    const originalName = String(body?.fileName || body?.name || 'article-img').trim();
    const baseSlug = slugifyFileName(originalName);
    let finalFileName = baseSlug;
    if (!body?.preserveFileName) {
      const uniqueSuffix = Date.now().toString(36);
      const dotIdx = baseSlug.lastIndexOf('.');
      const namePart = dotIdx > 0 ? baseSlug.slice(0, dotIdx) : baseSlug;
      const extPart = dotIdx > 0 ? baseSlug.slice(dotIdx + 1) : 'webp';
      finalFileName = `${namePart}-${uniqueSuffix}.${extPart}`;
    }

    // Decode incoming image buffer and enforce WebP conversion locally via sharp (except SVG)
    const isSvg = rawBase64.startsWith('data:image/svg') || finalFileName.endsWith('.svg');
    const cleanData = rawBase64.replace(/^data:[^;]+;base64,/, '');
    let outputBuffer = Buffer.from(cleanData, 'base64');

    if (!isSvg) {
      try {
        const sharpMod = await import('sharp');
        const sharp = sharpMod.default;
        outputBuffer = await sharp(outputBuffer)
          .resize({ width: 1200, withoutEnlargement: true })
          .webp({ quality: 82, effort: 4 })
          .toBuffer();
        rawBase64 = `data:image/webp;base64,${outputBuffer.toString('base64')}`;
        const dotIdx = finalFileName.lastIndexOf('.');
        const namePart = dotIdx > 0 ? finalFileName.slice(0, dotIdx) : finalFileName;
        finalFileName = `${namePart}.webp`;
      } catch {
        // Graceful fallback if sharp isn't available in an edge sandbox
      }
    }

    const relativeUrl = `/wp-content/uploads/${folder}/${finalFileName}`;
    const repoPath = `public/wp-content/uploads/${folder}/${finalFileName}`;

    // Write immediately to local disk (dev / Node runtime)
    try {
      const cwd = process.cwd();
      const fullPath = path.join(cwd, 'public', 'wp-content', 'uploads', folder, finalFileName);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, outputBuffer);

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
