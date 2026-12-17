import type { Metadata } from 'next';
import FreePromptGeneratorClient from '@/components/FreePromptGeneratorClient';

export const metadata: Metadata = {
  title: 'Free Prompt Generator and Prompt Editor | Aitoolhindi.online',
  description:
    'ChatGPT, Claude, Gemini aur Midjourney ke liye professional, high-converting aur exact face-lock AI prompts turant generate aur edit karein. 100% Free & Fast.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function FreePromptGeneratorPage() {
  return <FreePromptGeneratorClient />;
}
