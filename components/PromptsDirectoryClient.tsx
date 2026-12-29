'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BlogImage from '@/components/BlogImage';
import type { PromptPack } from '@/lib/serverPrompts';
import type { BlogPost } from '@/lib/types';
import { Search, ArrowRight, ArrowUpRight, Copy, BookOpen, Wand2 } from 'lucide-react';

interface PromptsDirectoryClientProps {
  initialPacks: PromptPack[];
  promptGuides: BlogPost[];
  blogCategories: string[];
}

export default function PromptsDirectoryClient({
  initialPacks,
  promptGuides,
  blogCategories,
}: PromptsDirectoryClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('All');

  const packCategories = useMemo(() => {
    const cats = new Set<string>();
    for (const p of initialPacks) {
      if (p.packCategory) cats.add(p.packCategory);
    }
    return Array.from(cats);
  }, [initialPacks]);

  const filterTabs = useMemo(() => {
    const tabs = ['All', ...packCategories];
    if (promptGuides.length > 0) tabs.push('Guides');
    return tabs;
  }, [packCategories, promptGuides.length]);

  const q = searchQuery.trim().toLowerCase();

  const filteredPacks = useMemo(() => {
    if (activeFilter === 'Guides') return [];
    return initialPacks.filter((pack) => {
      const catMatch = activeFilter === 'All' || pack.packCategory === activeFilter;
      if (!catMatch) return false;
      if (!q) return true;
      const hay = `${pack.title} ${pack.excerpt} ${pack.audience} ${pack.packCategory} ${(pack.tags || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [initialPacks, activeFilter, q]);

  const filteredGuides = useMemo(() => {
    if (activeFilter !== 'All' && activeFilter !== 'Guides') return [];
    return promptGuides.filter((post) => {
      if (!q) return true;
      const hay = `${post.title} ${post.excerpt || ''} ${post.category || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [promptGuides, activeFilter, q]);

  const totalResults = filteredPacks.length + filteredGuides.length;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#171D2F]">
      <Navbar categories={blogCategories} />

      <main className="flex-1">
        {/* Clean Editorial Hero */}
        <section className="bg-white md:bg-[#FDF7EF] py-8 sm:py-14 px-4 sm:px-6 border-b border-black/[0.05]">
          <div className="max-w-5xl mx-auto space-y-5">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14]">
              AI Photo Prompt Packs &amp; Guides
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.15] text-[#171D2F]">
              Real-life AI Photo Prompts (Hindi &amp; Hinglish)
            </h1>
            <p className="text-sm sm:text-base text-[#4B5565] max-w-2xl leading-relaxed">
              Copy-paste tested prompts with exact reference photo tips, natural daylight settings aur realistic Indian aesthetics. Boys, girls, couples aur festivals ke liye ek dedicated hub.
            </p>

            {/* Search Bar */}
            <div className="max-w-xl pt-1">
              <div className="flex items-center bg-white rounded-2xl p-1.5 shadow-[0_8px_30px_rgba(23,29,47,0.06)] border border-black/[0.06]">
                <Search className="w-4 h-4 text-[#64748B] ml-3 shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search prompts (2027, couple, rooftop, Gemini...)"
                  aria-label="Search AI prompts and guides"
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none font-medium"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-4 py-2 bg-[#171D2F] hover:bg-[#E8681C] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {filterTabs.map((tab) => {
                const isActive = activeFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveFilter(tab)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#171D2F] text-white'
                        : 'bg-white text-[#333C4D] border border-black/[0.08] hover:border-[#E8681C] hover:text-[#D95D14]'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Prompt Packs Grid */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-12">
          {totalResults === 0 && (
            <div className="rounded-2xl border border-black/[0.08] bg-[#FAF7F2] p-8 text-center space-y-3">
              <p className="text-base font-bold text-[#171D2F]">Koi matching prompt nahi mila</p>
              <p className="text-sm text-[#4B5565]">
                Search keyword clear karein ya Free Prompt Generator tool try karein.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('All');
                }}
                className="inline-flex items-center px-4 py-2 rounded-xl bg-[#E8681C] text-white text-xs font-bold hover:bg-[#D45A12] transition-colors cursor-pointer"
              >
                Show All Prompts
              </button>
            </div>
          )}

          {filteredPacks.length > 0 && (
            <div className="space-y-5">
              <div className="flex items-end justify-between gap-4 border-b border-black/[0.06] pb-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#171D2F]">
                    Copy-Paste Prompt Packs
                  </h2>
                  <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
                    Real sample images aur 1-tap copy buttons ke saath ready packs
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#64748B] shrink-0">
                  {filteredPacks.length} {filteredPacks.length === 1 ? 'pack' : 'packs'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredPacks.map((pack) => (
                  <Link
                    key={pack.id}
                    href={`/prompts/${pack.slug}/`}
                    className="group flex flex-col rounded-2xl border border-black/[0.08] bg-white overflow-hidden hover:border-[#E8681C]/50 hover:shadow-[0_12px_32px_rgba(23,29,47,0.08)] transition-all"
                  >
                    <div className="relative aspect-video w-full bg-[#FAF0E1] overflow-hidden">
                      <BlogImage
                        src={pack.image}
                        alt={pack.imageAlt}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-[#D95D14]">
                          <span>{pack.packCategory}</span>
                          <span className="text-[#CBD5E1]">|</span>
                          <span className="text-[#4B5565] font-semibold normal-case tracking-normal inline-flex items-center gap-1">
                            <Copy className="w-3 h-3" />
                            {pack.promptCount} Prompts
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-[#171D2F] leading-snug group-hover:text-[#D95D14] transition-colors">
                          {pack.title}
                        </h3>
                        <p className="text-sm text-[#4B5565] leading-relaxed line-clamp-2">
                          {pack.excerpt}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between text-xs font-semibold text-[#333C4D]">
                        <span>{pack.audience}</span>
                        <span className="inline-flex items-center gap-1 text-[#D95D14] font-bold">
                          Open Pack
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Existing Root Prompt Guides (Preserving Indexed URLs) */}
          {filteredGuides.length > 0 && (
            <div className="space-y-5">
              <div className="flex items-end justify-between gap-4 border-b border-black/[0.06] pb-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#171D2F]">
                    Prompt Writing &amp; AI Photo Guides
                  </h2>
                  <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
                    Step-by-step Hindi tutorials jo prompt formula aur tools sikhate hain
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#64748B] shrink-0">
                  {filteredGuides.length} guides
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredGuides.map((post) => (
                  <Link
                    key={post.id}
                    href={`/${post.slug}/`}
                    className="group flex flex-col rounded-2xl border border-black/[0.07] bg-white overflow-hidden hover:border-[#E8681C]/40 hover:shadow-md transition-all"
                  >
                    <div className="relative aspect-[16/10] w-full bg-[#FAF0E1] overflow-hidden">
                      <BlogImage
                        src={post.image || '/wp-content/uploads/2026/06/Gemini-AI-Photo-Prompt-Kaise-Likhe.webp'}
                        alt={post.imageAlt || post.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                          <BookOpen className="w-3 h-3 text-[#D95D14]" />
                          {post.category}
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-[#171D2F] leading-snug line-clamp-2 group-hover:text-[#D95D14] transition-colors">
                          {post.title}
                        </h3>
                      </div>
                      <div className="text-xs font-bold text-[#D95D14] inline-flex items-center gap-1">
                        Read Guide
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Utility CTA Strip */}
          <div className="rounded-2xl bg-[#FAF7F2] border border-black/[0.06] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D95D14]">
                <Wand2 className="w-3.5 h-3.5" />
                Apna Custom Prompt Banayein
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#171D2F]">
                Custom scene, outfit ya background chahiye?
              </h2>
              <p className="text-sm text-[#4B5565]">
                Humara Free AI Prompt Generator try karein ya 30+ verified AI tools ke pricing aur starter prompts compare karein.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/free-prompt-generator-online/"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold transition-colors"
              >
                <span>Prompt Generator</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/tools/"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-black/[0.1] hover:border-[#171D2F] text-[#171D2F] text-xs font-bold transition-colors"
              >
                <span>AI Tools Directory</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
