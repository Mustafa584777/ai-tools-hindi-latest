import type { Metadata } from 'next';
import FreePromptGeneratorClient from '@/components/FreePromptGeneratorClient';

export const metadata: Metadata = {
  title: 'Free Prompt Generator and Prompt Editor | Aitoolhindi.online',
  description:
    'ChatGPT, Claude, Gemini aur Midjourney ke liye professional, high-converting aur exact face-lock AI prompts turant generate aur edit karein. 100% Free & Fast.',
  alternates: {
    canonical: 'https://aitoolhindi.online/free-prompt-generator-online/',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function FreePromptGeneratorPage() {
  return <FreePromptGeneratorClient />;
}
