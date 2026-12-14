import fs from 'node:fs';
import path from 'node:path';

/**
 * Reads a static JSON asset using the fastest Worker-safe strategy:
 * 1) Cloudflare Workers `ASSETS` binding (0 disk I/O, <1ms)
 * 2) Optional read-only local filesystem (`public/...` or `data/...`) during `next build` / local Node dev
 * 3) Remote CDN `fetch()` fallback (without browser-only options like `cache: 'no-cache'` or `mode: 'cors'`)
 */
export async function readEdgeJsonAsset<T>(
  publicAssetPath: string,
  localFallbackRelPath?: string
): Promise<T | null> {
  const normalizedAssetPath = publicAssetPath.startsWith('/')
    ? publicAssetPath
    : `/${publicAssetPath}`;

  // 1. Try Cloudflare Workers ASSETS binding (skip during `next build` to avoid spawning workerd)
  if (process.env.NEXT_PHASE !== 'phase-production-build') {
    try {
      const cfModule = await import('@opennextjs/cloudflare');
      if (typeof cfModule?.getCloudflareContext === 'function') {
        const ctx = await cfModule.getCloudflareContext({ async: true });
        const assetsFetcher = ctx?.env?.ASSETS;
        if (assetsFetcher && typeof assetsFetcher.fetch === 'function') {
          const res = await assetsFetcher.fetch(
            new Request(`https://assets.local${normalizedAssetPath}`)
          );
          if (res.ok) {
            return (await res.json()) as T;
          }
        }
      }
    } catch {
      // Expected during local Node dev when not running inside Workerd
    }
  }

  // 2. Try read-only local disk (`public/...` then optional `data/...`)
  try {
    const publicFile = path.join(process.cwd(), 'public', normalizedAssetPath.slice(1));
    if (fs.existsSync(publicFile)) {
      return JSON.parse(fs.readFileSync(publicFile, 'utf-8')) as T;
    }
  } catch {}

  if (localFallbackRelPath) {
    try {
      const fallbackFile = path.join(process.cwd(), localFallbackRelPath);
      if (fs.existsSync(fallbackFile)) {
        return JSON.parse(fs.readFileSync(fallbackFile, 'utf-8')) as T;
      }
    } catch {}
  }

  // 3. Remote CDN fallback (safe Worker fetch options only)
  try {
    const res = await fetch(`https://aitoolhindi.online${normalizedAssetPath}`);
    if (res.ok) {
      return (await res.json()) as T;
    }
  } catch {}

  return null;
}
