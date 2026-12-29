'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Sparkles, ArrowUpRight, ArrowRight, Compass, Star, X } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import TopicChatbot from '@/components/TopicChatbot';
import ToolLogo from '@/components/ToolLogo';
import { AiTool, ToolPricing } from '@/lib/types';

interface ToolsDirectoryClientProps {
  initialTools: AiTool[];
  blogCategories?: string[];
}

const PRICING_FILTERS: Array<'All' | ToolPricing> = ['All', 'Free', 'Freemium', 'Paid', 'Open Source'];

export default function ToolsDirectoryClient({
  initialTools,
  blogCategories,
}: ToolsDirectoryClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedPricing, setSelectedPricing] = useState<'All' | ToolPricing>('All');

  const categories = useMemo(() => {
    const cats = Array.from(new Set(initialTools.map((t) => t.category).filter(Boolean)));
    return ['All', ...cats];
  }, [initialTools]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialTools.filter((tool) => {
      if (selectedCategory !== 'All' && tool.category !== selectedCategory) return false;
      if (selectedPricing !== 'All' && tool.pricing !== selectedPricing) return false;
      if (!q) return true;
      const haystack = [
        tool.name,
        tool.tagline,
        tool.description,
        tool.category,
        tool.pricing,
        ...(tool.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [initialTools, searchQuery, selectedCategory, selectedPricing]);

  const featuredCount = useMemo(
    () => initialTools.filter((t) => t.featured).length,
    [initialTools]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedPricing('All');
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== 'All' || selectedPricing !== 'All';

  return (
    <>
      <Navbar categories={blogCategories} />

      <main className="flex-1 w-full">
        {/* Directory Hero */}
        <section className="bg-[#FDF7EF] border-b border-black/[0.06]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
            <div className="max-w-3xl space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D95D14]">
                <Compass className="w-3.5 h-3.5" />
                <span>AI Tools Directory · आसान Hinglish गाइड</span>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#171D2F] leading-tight">
                Best AI Tools Directory for Creators, Students &amp; Builders
              </h1>
              <p className="text-sm sm:text-base text-[#4B5565] font-normal leading-relaxed">
                Chatbots, Photo Generators, Video AI, Coding Assistants और Productivity Tools को एक जगह खोजें, आसान Hinglish रिव्यू, Pricing और सही इस्तेमाल के तरीकों के साथ।
              </p>
            </div>

            {/* Search & Directory Metrics */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
              <div className="relative flex-1 max-w-2xl">
                <Search className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search AI tools (e.g., Grok, Gemini, Midjourney, Video, Coding)..."
                  aria-label="Search AI tools"
                  className="w-full pl-11 pr-10 py-3.5 bg-white border border-black/[0.06] rounded-2xl text-sm font-medium text-[#171D2F] placeholder:text-[#64748B] shadow-[0_6px_24px_rgba(23,29,47,0.05)] focus:outline-none focus:border-[#E8681C]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#171D2F] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-6 px-5 py-3 bg-white rounded-2xl shadow-[0_4px_20px_rgba(23,29,47,0.04)] text-xs font-semibold text-[#4B5565] shrink-0">
                <div>
                  <div className="text-lg font-bold text-[#171D2F] tabular-nums leading-none">
                    {initialTools.length}
                  </div>
                  <div className="mt-1">Verified Tools</div>
                </div>
                <div className="h-7 w-px bg-black/[0.08]" />
                <div>
                  <div className="text-lg font-bold text-[#D95D14] tabular-nums leading-none">
                    {featuredCount}
                  </div>
                  <div className="mt-1">Top Picks</div>
                </div>
                <div className="h-7 w-px bg-black/[0.08]" />
                <div>
                  <div className="text-lg font-bold text-[#171D2F] tabular-nums leading-none">
                    {categories.length - 1}
                  </div>
                  <div className="mt-1">Categories</div>
                </div>
              </div>
            </div>

            {/* Interactive Segmented Filters */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E8681C] text-white'
                          : 'bg-white text-[#333C4D] hover:bg-[#FAF0E1]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <span className="text-xs font-semibold text-[#64748B] mr-1 whitespace-nowrap">
                    Pricing:
                  </span>
                  {PRICING_FILTERS.map((pricing) => {
                    const active = selectedPricing === pricing;
                    return (
                      <button
                        key={pricing}
                        type="button"
                        onClick={() => setSelectedPricing(pricing)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#171D2F] text-white'
                            : 'bg-white text-[#4B5565] hover:bg-[#FAF0E1] hover:text-[#171D2F]'
                        }`}
                      >
                        {pricing}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold text-[#4B5565]">
                  <span className="tabular-nums">
                    Showing {filteredTools.length} of {initialTools.length} tools
                  </span>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-[#D95D14] hover:text-[#171D2F] font-bold underline underline-offset-2 cursor-pointer"
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Directory Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          {filteredTools.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center space-y-4 shadow-[0_2px_20px_rgba(23,29,47,0.04)]">
              <Sparkles className="w-8 h-8 text-[#D95D14] mx-auto" />
              <h2 className="text-xl font-bold text-[#171D2F]">
                कोई matching AI tool नहीं मिला
              </h2>
              <p className="text-sm text-[#4B5565] max-w-md mx-auto">
                अपना search keyword बदलें या category / pricing filter को &ldquo;All&rdquo; पर रीसेट करें।
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Show All Tools
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTools.map((tool) => (
                <article
                  key={tool.id}
                  className="tool-directory-card bg-white rounded-2xl shadow-[0_2px_16px_rgba(23,29,47,0.05)] hover:shadow-[0_10px_28px_rgba(23,29,47,0.09)] transition-all p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3.5">
                    {/* Card Header */}
                    <div className="flex items-center gap-3.5">
                      <ToolLogo tool={tool} size="md" />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/tools/${tool.slug}`}
                            className="font-bold text-lg text-[#171D2F] hover:text-[#D95D14] transition-colors truncate no-underline"
                          >
                            {tool.name}
                          </Link>
                          {tool.featured && (
                            <span className="text-[11px] font-bold text-[#D95D14] uppercase tracking-wider shrink-0">
                              Popular
                            </span>
                          )}
                        </div>

                        {/* Unboxed metadata row */}
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#64748B] mt-0.5">
                          <span className="text-[#333C4D]">{tool.category}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              tool.pricing === 'Free' || tool.pricing === 'Open Source'
                                ? 'text-emerald-700 font-semibold'
                                : tool.pricing === 'Freemium'
                                  ? 'text-[#D95D14] font-semibold'
                                  : 'text-[#171D2F] font-semibold'
                            }
                          >
                            {tool.pricing}
                          </span>
                          {tool.rating && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-0.5 text-[#171D2F] tabular-nums">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {tool.rating}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-[#4B5565] font-normal leading-relaxed line-clamp-2">
                      {tool.tagline || tool.description}
                    </p>
                    {tool.indiaPricing && (
                      <p className="text-xs font-medium text-[#333C4D] truncate">
                        {tool.indiaPricing}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-3.5 border-t border-black/[0.05] flex items-center justify-between gap-3">
                    <Link
                      href={`/tools/${tool.slug}/`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#171D2F] hover:text-[#D95D14] transition-colors whitespace-nowrap no-underline"
                    >
                      <span>Check this tool</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    <a
                      href={tool.affiliateUrl || tool.websiteUrl}
                      target="_blank"
                      rel={
                        tool.affiliateUrl
                          ? 'sponsored nofollow noopener noreferrer'
                          : 'noopener noreferrer nofollow'
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF6F0] hover:bg-[#FAF0E1] text-[#171D2F] text-xs font-bold transition-colors whitespace-nowrap shrink-0 no-underline"
                    >
                      <span>Visit</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <TopicChatbot
        topicTitle="AI Tools Directory (Aitoolhindi.online)"
        topicContent={initialTools
          .slice(0, 12)
          .map((t) => `${t.name} (${t.category}, ${t.pricing}): ${t.tagline}`)
          .join('\n')}
      />
      <Footer />
    </>
  );
}
