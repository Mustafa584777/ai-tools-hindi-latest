import type { Metadata } from 'next';
import { getPublishedPostSummariesServer } from '@/lib/serverPosts';
import { getAllToolsServer } from '@/lib/serverTools';
import HomeViewClient from '@/components/HomeViewClient';

export const revalidate = 604800; // 7 days ISR cache

export const metadata: Metadata = {
  title: 'AI Tool Hindi: Best AI Tools Directory & Practical Guides',
  description:
    'Hindi mein best AI tools explore karo: ChatGPT, Google Gemini, Kling AI, Runway, ElevenLabs aur Cursor ke India pricing, prompts aur step-by-step tutorials.',
  alternates: {
    canonical: 'https://aitoolhindi.online/',
  },
};

export default async function HomePage() {
  const [allSummaries, allTools] = await Promise.all([
    getPublishedPostSummariesServer(),
    getAllToolsServer(),
  ]);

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

  // Keep initial SSR payload ultra-lean (~20 posts + lightweight tool summaries)
  const initialPosts = allSummaries.slice(0, 20);
  const directoryTools = allTools.map((t) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    tagline: t.tagline,
    category: t.category,
    pricing: t.pricing,
    indiaPricing: t.indiaPricing,
    description: t.description,
    websiteUrl: t.websiteUrl,
    logoUrl: t.logoUrl,
    logoText: t.logoText,
    accentColor: t.accentColor,
    featured: t.featured,
    rating: t.rating,
    tags: t.tags,
  }));

  return (
    <HomeViewClient
      initialPosts={initialPosts}
      initialTools={directoryTools}
      categories={categories}
      totalCount={allSummaries.length}
      totalToolsCount={allTools.length}
    />
  );
}
