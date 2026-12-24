import type { Metadata } from 'next';
import { getAllToolsServer } from '@/lib/serverTools';
import { getPublishedPostSummariesServer } from '@/lib/serverPosts';
import ToolsDirectoryClient from '@/components/ToolsDirectoryClient';

export const revalidate = 604800; // 7 days ISR cache

export const metadata: Metadata = {
  title: 'AI Tools Directory – Top AI Tools in Hindi | Aitoolhindi.online',
  description:
    'Discover popular AI tools like Grok, Google Gemini, ChatGPT, Midjourney, Runway, ElevenLabs and Cursor with simple Hinglish guides and pricing.',
  alternates: {
    canonical: 'https://aitoolhindi.online/tools/',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function ToolsDirectoryPage() {
  const [tools, publishedPosts] = await Promise.all([
    getAllToolsServer(),
    getPublishedPostSummariesServer(),
  ]);
  const blogCategories = Array.from(
    new Set(publishedPosts.map((p) => p.category).filter(Boolean))
  ) as string[];

  return <ToolsDirectoryClient initialTools={tools} blogCategories={blogCategories} />;
}
