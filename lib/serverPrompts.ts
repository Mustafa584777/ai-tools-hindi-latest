import { AiTool } from './types';
import { readEdgeJsonAsset } from './cfAssets';
import { getAllToolsServer } from './serverTools';

export interface PromptPack {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  metaDescription?: string;
  packCategory: 'Festival' | 'Couple' | 'Boys' | 'Girls' | 'Portrait' | 'Creative';
  tags?: string[];
  audience: string;
  promptCount: number;
  lightingStyle: string;
  featured?: boolean;
  author: string;
  date: string;
  readTime: string;
  image: string;
  imageAlt: string;
  recommendedTools?: string[];
  content: string;
  faqs?: Array<{ question: string; answer: string }>;
  createdAt: number;
  updatedAt: number;
}

async function readPromptsCatalog(): Promise<PromptPack[]> {
  const data = await readEdgeJsonAsset<PromptPack[]>('/prompts.json', 'data/prompts.json');
  if (!Array.isArray(data)) return [];
  const map = new Map<string, PromptPack>();
  for (const item of data) {
    if (item && item.slug) {
      map.set(item.slug.toLowerCase(), item);
    }
  }
  return Array.from(map.values());
}

export async function getAllPromptsServer(): Promise<PromptPack[]> {
  const packs = await readPromptsCatalog();
  return [...packs].sort((a, b) => {
    if (Boolean(a.featured) !== Boolean(b.featured)) {
      return a.featured ? -1 : 1;
    }
    return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
  });
}

export async function getPromptBySlugServer(slug: string): Promise<PromptPack | null> {
  const clean = decodeURIComponent(slug).replace(/\/+$/, '').trim().toLowerCase();
  const packs = await readPromptsCatalog();
  return packs.find((p) => p.slug.toLowerCase() === clean) || null;
}

export async function getToolsForPromptPack(pack: PromptPack, maxCount = 3): Promise<AiTool[]> {
  const tools = await getAllToolsServer();
  if (!tools.length) return [];
  const slugs = pack.recommendedTools || ['google-gemini', 'chatgpt', 'ideogram'];
  const matched = slugs
    .map((s) => tools.find((t) => t.slug.toLowerCase() === s.toLowerCase()))
    .filter((t): t is AiTool => Boolean(t));
  return matched.slice(0, maxCount);
}
