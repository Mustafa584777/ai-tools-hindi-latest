'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, ArrowUpRight, ArrowRight, Check, Star, Compass } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { AiTool, BlogPost } from '@/lib/types';
import BlogImage from '@/components/BlogImage';
import ToolLogo from '@/components/ToolLogo';
import TopicChatbot from '@/components/TopicChatbot';

interface HomeViewClientProps {
  initialPosts: BlogPost[];
  initialTools?: AiTool[];
  categories?: string[];
  totalCount?: number;
  totalToolsCount?: number;
}

const FEATURED_BUCKETS = [
  {
    key: 'earn',
    kicker: 'Income & Freelancing',
    title: 'Earn with AI',
    description: 'ChatGPT blogging, freelancing scripts aur realistic AI earning guides.',
    bg: 'bg-[#FAF0E1]',
    href: '/earn-with-ai-tutorials',
  },
  {
    key: 'photo',
    kicker: 'Visuals & Portraits',
    title: 'Photo & Image AI',
    description: 'ChatGPT, Gemini aur Midjourney ke clean copy-paste image prompts.',
    bg: 'bg-[#F2ECFB]',
    href: '/ai-image-prompt',
  },
  {
    key: 'video',
    kicker: 'Reels & Shorts',
    title: 'AI Video & Voice',
    description: 'Free text-to-video, talking photos aur YouTube monetization guides.',
    bg: 'bg-[#EDF5F2]',
    href: '/ai-video-tutorials',
  },
];

export default function HomeViewClient({
  initialPosts,
  initialTools = [],
  categories,
  totalCount,
  totalToolsCount,
}: HomeViewClientProps) {
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [activeToolCategory, setActiveToolCategory] = useState<string>('All');

  useEffect(() => {
    if (totalCount && initialPosts.length >= totalCount) return;
    let cancelled = false;

    fetch('/posts-summary.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BlogPost[] | null) => {
        if (cancelled || !Array.isArray(data) || data.length === 0) return;
        const published = data.filter((p) => p.status !== 'draft');
        if (published.length > initialPosts.length) {
          setPosts(published);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [initialPosts.length, totalCount]);

  const toolCategoryChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of initialTools) {
      if (!t.category) continue;
      counts.set(t.category, (counts.get(t.category) || 0) + 1);
    }
    const top = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);
    return ['All', ...top];
  }, [initialTools]);

  const displayedTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = initialTools.filter((tool) => {
      if (activeToolCategory !== 'All' && tool.category !== activeToolCategory) return false;
      if (!q) return true;
      const haystack = [
        tool.name,
        tool.tagline,
        tool.category,
        tool.pricing,
        ...(tool.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
    return q || activeToolCategory !== 'All' ? filtered.slice(0, 8) : filtered.slice(0, 8);
  }, [initialTools, activeToolCategory, searchQuery]);

  const filterChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts) {
      if (!p.category) continue;
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    }
    const topCats = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);
    return ['All', ...topCats];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (activeCategory !== 'All' && post.category !== activeCategory) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        (post.category || '').toLowerCase().includes(q)
      );
    });
  }, [posts, searchQuery, activeCategory]);

  const showcaseCards = useMemo(
    () => [
      {
        id: 'learn-ai',
        label: 'Learn AI',
        href: '/ai-se-english-kaise-sikhe/',
        image: '/wp-content/uploads/2026/05/AI-Se-English-Kaise-Sikhe-1024x683.webp',
        alt: 'Learn AI step by step guides in Hindi',
      },
      {
        id: 'explore-tools',
        label: 'Explore Tools',
        href: '/tools/',
        image: '/wp-content/uploads/2026/12/deepseek-workflow-guide.jpg',
        alt: 'Explore curated AI tools directory',
      },
      {
        id: 'trending-prompts',
        label: 'Trending Prompts',
        href: '/free-prompt-generator-online/',
        image: '/wp-content/uploads/2026/12/sheru-bhai-ai-photo-thumbnail.webp',
        alt: 'Trending AI photo and video prompts',
      },
    ],
    []
  );

  const toolsCount = totalToolsCount || initialTools.length;

  return (
    <>
      <Navbar categories={categories} />

      <main className="flex-1">
        {/* Clean Editorial Warm-Canvas Hero (pure white on mobile) */}
        <section className="bg-white md:bg-[#FDF7EF] py-8 sm:py-16 md:py-20 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5 text-left">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14]">
                Hindi AI Tools Directory &amp; Practical Guides
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.15] text-[#171D2F]">
                Best AI Tools ko aasan Hindi mein khojo aur use karo
              </h1>

              <p className="text-sm sm:text-base text-[#4B5565] max-w-xl leading-relaxed font-normal">
                India pricing, free credits, copy-paste prompts aur step-by-step Hinglish tutorials. Students, creators aur freelancers ke liye ek jagah.
              </p>

              {/* Clean Combined Search Bar (AI Tools + Tutorials) */}
              <div className="pt-1 max-w-xl">
                <div className="flex items-center bg-white rounded-2xl p-1.5 shadow-[0_8px_30px_rgba(23,29,47,0.06)] border border-black/[0.05]">
                  <Search className="w-4 h-4 text-[#64748B] ml-3 shrink-0" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search AI tools (Gemini, Kling, ChatGPT) or guides..."
                    aria-label="Search Hindi AI tools and tutorials"
                    className="w-full bg-transparent px-3 py-2.5 text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none font-medium"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-4 py-2.5 bg-[#171D2F] hover:bg-[#E8681C] text-white text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                  ) : (
                    <Link
                      href="/tools/"
                      className="inline-flex items-center gap-1 px-4 py-2.5 bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Directory</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>

                {/* Unboxed Micro Trust Items */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 text-xs font-medium text-[#4B5565]">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#D95D14]" />
                    {toolsCount}+ Verified AI Tools
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#D95D14]" />
                    India Pricing (₹)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#D95D14]" />
                    {totalCount || posts.length}+ Hindi Guides
                  </span>
                </div>
              </div>
            </div>

            {/* Clean 3-Card Polaroid Preview Strip */}
            <div className="lg:col-span-5 grid grid-cols-3 gap-2.5 sm:gap-3.5 items-end">
              {showcaseCards.map((card, idx) => (
                <Link
                  key={card.id}
                  href={card.href}
                  className={`group block bg-white p-1.5 sm:p-2 rounded-2xl shadow-[0_10px_28px_rgba(23,29,47,0.08)] border border-black/[0.04] md:border-0 transition-transform duration-200 hover:-translate-y-1 ${
                    idx === 1 ? '-translate-y-2 sm:-translate-y-3' : ''
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full rounded-xl overflow-hidden bg-[#FAF0E1]">
                    <BlogImage
                      src={card.image}
                      alt={card.alt}
                      fill
                      sizes="(max-width: 1024px) 30vw, 180px"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="px-1 pt-2 pb-0.5 text-center">
                    <div className="text-[11px] sm:text-xs font-bold text-[#171D2F] leading-tight">
                      {card.label}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Featured AI Tools Directory Band (White Background) */}
        {initialTools.length > 0 && (
          <section id="ai-tools-directory" className="bg-white py-10 sm:py-14 px-4 sm:px-6 border-t border-black/[0.04] md:border-t-0">
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D95D14]">
                    <Compass className="w-3.5 h-3.5" />
                    <span>AI Tools Directory</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171D2F]">
                    Popular AI Tools in Hindi
                  </h2>
                  <p className="text-sm text-[#4B5565] font-normal">
                    Free quota, India price aur copy-paste prompts ke saath top verified tools.
                  </p>
                </div>

                <Link
                  href="/tools/"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#171D2F] hover:bg-[#E8681C] text-white text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  <span>Explore All {toolsCount}+ Tools</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Tool Category Filter Chips */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {toolCategoryChips.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveToolCategory(cat)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeToolCategory === cat
                        ? 'bg-[#E8681C] text-white'
                        : 'bg-[#FAF6F0] text-[#333C4D] hover:bg-[#FAF0E1]'
                    }`}
                  >
                    {cat === 'All' ? 'Top Tools' : cat}
                  </button>
                ))}
              </div>

              {displayedTools.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#4B5565] font-medium">
                  Is search mein koi AI tool nahi mila. Neeche matching guides check karo.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {displayedTools.map((tool) => (
                    <Link
                      key={tool.id}
                      href={`/tools/${tool.slug}/`}
                      className="group bg-[#FAF6F0] hover:bg-[#FAF0E1] rounded-2xl p-4 flex flex-col justify-between gap-3.5 transition-all hover:-translate-y-0.5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <ToolLogo tool={tool} size="sm" />
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-sm text-[#171D2F] group-hover:text-[#D95D14] transition-colors truncate">
                              {tool.name}
                            </h3>
                            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                              <span
                                className={
                                  tool.pricing === 'Free' || tool.pricing === 'Open Source'
                                    ? 'text-emerald-700 font-semibold'
                                    : 'text-[#D95D14] font-semibold'
                                }
                              >
                                {tool.pricing}
                              </span>
                              {tool.rating && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-0.5 text-[#171D2F] tabular-nums">
                                    <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                                    {tool.rating}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-[#4B5565] leading-relaxed line-clamp-2">
                          {tool.tagline}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-black/[0.06] text-[11px] font-bold text-[#171D2F] group-hover:text-[#D95D14]">
                        <span className="truncate">{tool.category}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Pastel Bento Category Cards (White Background Band) */}
        <section className="bg-white py-10 sm:py-14 px-4 sm:px-6 border-t border-black/[0.04]">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14]">
                Categories
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171D2F]">
                Browse AI Tutorials by Topic
              </h2>
              <p className="text-sm text-[#4B5565] font-normal">
                Jo seekhna hai wo topic choose karo aur seedha practical guide kholo.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {FEATURED_BUCKETS.map((bucket) => (
                <Link
                  key={bucket.key}
                  href={bucket.href}
                  className={`${bucket.bg} rounded-2xl p-6 flex flex-col justify-between gap-6 transition-transform duration-200 hover:-translate-y-0.5 group`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-[#4B5565]">{bucket.kicker}</div>
                      <h3 className="text-xl font-bold tracking-tight text-[#171D2F] leading-snug">
                        {bucket.title}
                      </h3>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-white text-[#171D2F] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                  <p className="text-sm text-[#333C4D] leading-relaxed font-normal">
                    {bucket.description}
                  </p>
                </Link>
              ))}
            </div>

            {/* Clean Quick Filter Row */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {filterChips.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-[#171D2F] text-white'
                      : 'bg-[#FAF6F0] text-[#333C4D] hover:bg-[#FAF0E1]'
                  }`}
                >
                  {cat === 'All' ? 'All Tutorials' : cat}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Latest Guides Grid (Warm Cream Band) */}
        <section id="latest-guides" className="bg-[#FDF7EF] py-12 sm:py-16 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14]">
                  Practical Guides
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171D2F]">
                  Popular Hindi AI Tutorials
                </h2>
              </div>
              <p className="text-xs text-[#64748B] font-medium tabular-nums">
                Showing {filteredPosts.length} articles
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {filteredPosts.length === 0 ? (
                <div className="col-span-full py-16 text-center text-[#4B5565] font-medium">
                  Is search ya category mein koi article nahi mila.
                </div>
              ) : (
                filteredPosts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/${post.slug}`}
                    className="bg-white rounded-2xl overflow-hidden shadow-[0_2px_14px_rgba(23,29,47,0.05)] hover:shadow-[0_10px_28px_rgba(23,29,47,0.09)] transition-all flex flex-col group"
                  >
                    <div className="h-44 relative w-full bg-[#FAF0E1]">
                      <BlogImage
                        src={post.image}
                        alt={post.imageAlt || post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5 flex flex-col justify-between flex-1 space-y-3.5">
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] font-medium flex-wrap">
                          <span className="font-semibold text-[#D95D14]">{post.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.readTime}</span>
                        </div>
                        <h3 className="font-bold text-[#171D2F] text-base leading-snug group-hover:text-[#D95D14] transition-colors line-clamp-2">
                          {post.title}
                        </h3>
                        <p className="text-[#4B5565] text-xs sm:text-sm leading-relaxed line-clamp-2 font-normal">
                          {post.excerpt}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-black/[0.05] flex items-center justify-between text-xs font-bold text-[#171D2F] group-hover:text-[#D95D14]">
                        <span>Read Tutorial</span>
                        <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Dark Charcoal Navy How-It-Works Band */}
        <section className="bg-[#1A2138] text-white py-14 sm:py-16 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B]">
                How It Works
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight !text-white">
                How to Use Aitoolhindi Directory
              </h2>
              <p className="text-sm text-slate-300 font-normal">
                Sirf 3 simple steps mein sahi AI tool chuno aur kaam start karo.
              </p>
            </div>

            <div className="divide-y divide-white/10">
              <div className="py-5 flex items-start gap-6">
                <span className="text-sm font-bold text-[#F59E0B] tabular-nums shrink-0 pt-0.5">
                  01
                </span>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">Compare verified AI tools</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Free quota, India pricing aur category filter se apne kaam ka best AI tool 1 minute mein select karo.
                  </p>
                </div>
              </div>

              <div className="py-5 flex items-start gap-6">
                <span className="text-sm font-bold text-[#F59E0B] tabular-nums shrink-0 pt-0.5">
                  02
                </span>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">Copy ready starter prompts</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Har tool page par diye Hindi/Hinglish copy-paste prompts se bina soche turant result pao.
                  </p>
                </div>
              </div>

              <div className="py-5 flex items-start gap-6">
                <span className="text-sm font-bold text-[#F59E0B] tabular-nums shrink-0 pt-0.5">
                  03
                </span>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">Follow practical Hindi guides</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Related tutorials padhkar real projects, YouTube content ya freelancing mein AI ko apply karo.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <TopicChatbot
        topicTitle="AI Tools Directory & Hindi Tutorials"
        topicContent={posts.slice(0, 12).map((p) => `${p.title} (${p.category}): ${p.excerpt}`).join('\n')}
      />
      <Footer />
    </>
  );
}
