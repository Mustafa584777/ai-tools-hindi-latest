import type { Metadata } from 'next';
import { getPublishedPostSummariesServer } from '@/lib/serverPosts';
import HomeViewClient from '@/components/HomeViewClient';

export const revalidate = 604800; // 7 days ISR cache

export const metadata: Metadata = {
  alternates: {
    canonical: 'https://aitoolhindi.online/',
  },
};

export default async function HomePage() {
  const allSummaries = await getPublishedPostSummariesServer();
  const catMap = new Map<string, string>();
  for (const p of allSummaries) {
    const c = (p.category || '').trim();
    if (!c) continue;
    const key = c.toLowerCase();
    const prev = catMap.get(key);
    if (!prev || (c[0] === c[0].toUpperCase() && prev[0] !== prev[0].toUpperCase())) {
      catMap.set(key, c);
    }
  }
  const categories = Array.from(catMap.values());

  // Keep initial SSR payload ultra-lean (~20 items, <2ms CPU cold start);
  // remaining items hydrate seamlessly from CDN /posts-summary.json on the client.
  const initialPosts = allSummaries.slice(0, 20);

  return (
    <HomeViewClient
      initialPosts={initialPosts}
      categories={categories}
      totalCount={allSummaries.length}
    />
  );
}
