import type { Metadata } from 'next';
import Link from 'next/link';
import { Wrench, Sparkles, Wand2, Compass, ArrowRight, CheckCircle2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Free AI Tools & Prompt Generators – Aitoolhindi.online',
  description: 'Explore 100% free AI prompt generators, editors, and AI tool directories in Hindi and Hinglish.',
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

export default function FreeToolsPage() {
  const freeTools = [
    {
      name: 'Free Prompt Generator & Editor',
      slug: 'free-prompt-generator-online',
      description: 'ChatGPT, Gemini aur Midjourney ke liye professional AI prompts turant generate aur edit karein.',
      category: 'Prompt Engineering',
      badge: 'Popular',
    },
    {
      name: 'AI Tools Directory',
      slug: 'tools',
      description: '500+ best AI tools filtered by category, pricing, and reviews in Hindi.',
      category: 'Directory',
      badge: 'Updated',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-4 text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-extrabold tracking-wide uppercase">
            <Wrench className="w-3.5 h-3.5" />
            <span>Free Utilities</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-950 tracking-tight">
            Free AI Tools Directory
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
            Aapke daily workflow ko fast aur smart banane ke liye sabhi free AI generators aur directories ek hi jagah par.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {freeTools.map((tool) => (
            <div
              key={tool.slug}
              className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold px-3 py-1 bg-orange-50 text-orange-700 rounded-full">
                    {tool.category}
                  </span>
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 bg-slate-900 text-white rounded-full">
                    {tool.badge}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-slate-950">{tool.name}</h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{tool.description}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>100% Free &amp; Unlimited</span>
                </span>
                <Link
                  href={`/${tool.slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-extrabold transition-colors shadow-xs"
                >
                  <span>Use Tool</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
