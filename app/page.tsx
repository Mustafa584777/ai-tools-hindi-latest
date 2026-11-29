import { getPublishedPostSummariesServer } from '@/lib/serverPosts';
import HomeViewClient from '@/components/HomeViewClient';

export const revalidate = 604800; // 7 days ISR cache

export default async function HomePage() {
  const allSummaries = await getPublishedPostSummariesServer();
  const categories = Array.from(
    new Set(allSummaries.map((p) => p.category).filter(Boolean))
  ) as string[];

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
