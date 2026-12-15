import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const params = await context.params;
    let slug = params?.slug;
    if (!slug) {
      return new NextResponse('Image not found', { status: 404 });
    }

    slug = decodeURIComponent(slug);
    const cleanFileName = path.basename(slug);

    // Search in public/wp-content/uploads for any matching image
    const uploadsDir = path.join(process.cwd(), 'public', 'wp-content', 'uploads');
    let foundPath: string | null = null;

    if (fs.existsSync(uploadsDir)) {
      const searchFile = (dir: string) => {
        if (foundPath) return;
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            searchFile(full);
          } else if (entry.isFile() && entry.name === cleanFileName) {
            foundPath = full;
            return;
          }
        }
      };
      try {
        searchFile(uploadsDir);
      } catch {}
    }

    if (foundPath && fs.existsSync(foundPath)) {
      const buffer = fs.readFileSync(foundPath);
      const ext = path.extname(foundPath).toLowerCase();
      const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : ext === '.svg' ? 'image/svg+xml' : 'image/jpeg';
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    return new NextResponse('Image not found', { status: 404 });
  } catch (err) {
    console.error('Media serve error:', err);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
