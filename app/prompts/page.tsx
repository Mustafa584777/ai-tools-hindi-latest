import type { Metadata } from 'next';
import { getAllPromptsServer } from '@/lib/serverPrompts';
import { getPublishedPostSummariesServer } from '@/lib/serverPosts';
import PromptsDirectoryClient from '@/components/PromptsDirectoryClient';

export const revalidate = 604800; // 7 days ISR cache

const GUIDE_SLUGS = [
  'ai-se-prompt-kaise-banaye',
  'gemini-ai-photo-prompt-kaise-likhe',
  'ai-se-photo-kaise-banaye',
  'google-gemini-se-photo-kaise-banaye',
  'alag-photos-ko-ai-se-kaise-jode',
  'google-gemini-se-viral-cockroach-janta-party-images-kaise-banaye',
];

export const metadata: Metadata = {
  title: 'AI Photo Prompts Hub – Realistic Copy-Paste Prompts in Hindi | Aitoolhindi.online',
  description:
    'Copy-paste realistic AI photo editing prompt packs for boys, girls, couples, and festivals. Natural phone photography prompts tested on Google Gemini and ChatGPT.',
  alternates: {
    canonical: 'https://aitoolhindi.online/prompts/',
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: 'AI Photo Prompts Hub – Realistic Copy-Paste Prompts in Hindi',
    description:
      'Tested copy-paste AI photo prompts for boys, girls, couples, and festivals with exact lighting and reference photo tips.',
    url: 'https://aitoolhindi.online/prompts/',
    type: 'website',
  },
};

export default async function PromptsHubPage() {
  const [packs, allPublished] = await Promise.all([
    getAllPromptsServer(),
    getPublishedPostSummariesServer(),
  ]);

  const guideOrder = new Map(GUIDE_SLUGS.map((s, i) => [s, i]));
  const promptGuides = allPublished
    .filter((p) => p.status !== 'draft' && !p.noIndex && guideOrder.has(p.slug))
    .sort((a, b) => (guideOrder.get(a.slug) ?? 99) - (guideOrder.get(b.slug) ?? 99));

  const blogCategories = Array.from(
    new Set(allPublished.map((p) => p.category).filter(Boolean))
  ) as string[];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'AI Photo Prompts Hub',
        url: 'https://aitoolhindi.online/prompts/',
        description:
          'Realistic copy-paste AI photo editing prompt packs and Hindi prompt writing guides.',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://aitoolhindi.online/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Prompts',
            item: 'https://aitoolhindi.online/prompts/',
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PromptsDirectoryClient
        initialPacks={packs}
        promptGuides={promptGuides}
        blogCategories={blogCategories}
      />
    </>
  );
}
