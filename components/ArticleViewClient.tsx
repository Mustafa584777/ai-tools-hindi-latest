'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Clock, Calendar, Share2, Folder, User, Sparkles, Loader2, X, RotateCcw } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { AiTool, BlogPost } from '@/lib/types';
import ArticleContent from '@/components/ArticleContent';
import TableOfContents from '@/components/TableOfContents';
import { extractTocFromHtml } from '@/lib/utils';
import BlogImage from '@/components/BlogImage';
import TopicChatbot from '@/components/TopicChatbot';

interface ArticleViewClientProps {
  initialPost: BlogPost | null;
  initialMatchedCategory: string | null;
  initialPosts: BlogPost[];
  categories?: string[];
  cleanSlug: string;
  relevantTools?: AiTool[];
}

const placeholders = [
  "क्या आप बेस्ट इमेज जनरेशन टूल जानना चाहेंगे?",
  "क्या आपको AI इमेज जनरेशन के लिए टिप्स चाहिए?",
  "क्या ChatGPT और Claude में अंतर जानना चाहते हैं?",
  "क्या आप प्रॉम्प्ट इंजीनियरिंग सीखना चाहते हैं?"
];

export default function ArticleViewClient({
  initialPost,
  initialMatchedCategory,
  initialPosts,
  categories,
  cleanSlug,
  relevantTools = [],
}: ArticleViewClientProps) {
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts);
  const [post, setPost] = useState<BlogPost | null>(initialPost);
  const [matchedCategory, setMatchedCategory] = useState<string | null>(initialMatchedCategory);
  const [loading, setLoading] = useState<boolean>(!initialPost && !initialMatchedCategory);
  const [copied, setCopied] = useState(false);

  // AI Summarizer inline states
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [aiSummaryHtml, setAiSummaryHtml] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const res = await fetch('/api/articles');
        const data = await res.json();
        if (data?.posts && Array.isArray(data.posts) && data.posts.length > 0 && isMounted) {
          const allPosts: BlogPost[] = data.posts;
          setPosts(allPosts);
          
          const foundPost = allPosts.find(p => {
            const pSlug = (p.slug || '').replace(/\/+$/, '').trim().toLowerCase();
            const pId = (p.id || '').replace(/^blog-/, '').trim().toLowerCase();
            return pSlug === cleanSlug || pId === cleanSlug || p.id === cleanSlug || p.id === `blog-${cleanSlug}`;
          });

          const foundCat = allPosts.find(p =>
            p.category && p.category.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') === cleanSlug
          )?.category;

          if (foundPost) setPost(foundPost);
          if (foundCat) setMatchedCategory(foundCat);
        }
      } catch {
        // Fallback to initial
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    if (!initialPost && !initialMatchedCategory) {
      loadData();
    }
    return () => { isMounted = false; };
  }, [cleanSlug, initialPost, initialMatchedCategory]);

  const tocItems = post ? extractTocFromHtml(post.content) : [];

  if (loading) {
    return (
      <>
        <Navbar categories={categories} />
        <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-24 text-center text-black font-medium">
          Loading tutorial...
        </main>
        <TopicChatbot topicTitle="AI Tools & Guides" />
        <Footer />
      </>
    );
  }

  if (matchedCategory) {
    const categoryPosts = posts.filter(p => 
      p.category && p.category.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') === cleanSlug && p.status !== 'draft'
    );

    return (
      <>
        <Navbar categories={categories} />
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-black hover:text-orange-600 transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold">
              <Folder className="w-3.5 h-3.5 text-orange-600" />
              <span>Category Archive</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-medium text-black tracking-tight">
              {matchedCategory} (Category Archive)
            </h1>
            <p className="text-black text-sm max-w-2xl font-normal">
              Explore all Hindi AI tutorials and guides filed under &ldquo;{matchedCategory}&rdquo;.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {categoryPosts.length === 0 ? (
              <div className="col-span-3 py-16 text-center text-black font-medium">No articles found in this category yet.</div>
            ) : (
              categoryPosts.map((p) => (
                <Link
                  key={p.id}
                  href={`/${p.slug}`}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group"
                >
                  <div className="h-48 relative w-full bg-slate-200">
                    <BlogImage
                      src={p.image}
                      alt={p.imageAlt || p.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-6 flex flex-col justify-between flex-1 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-black/75 font-medium">
                        <span>{p.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{p.date}</span>
                      </div>
                      <h3 className="font-bold text-black text-lg group-hover:text-orange-600 transition-colors line-clamp-2">
                        {p.title}
                      </h3>
                      <p className="text-black text-sm leading-relaxed line-clamp-2 font-normal">
                        {p.metaDescription || p.excerpt}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-orange-600">
                      <span>Read Article</span>
                      <ArrowLeft className="w-4 h-4 rotate-180 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </main>
        <TopicChatbot
          topicTitle={`${matchedCategory} AI Tutorials`}
          topicContent={categoryPosts.map((p) => `${p.title}: ${p.metaDescription || p.excerpt}`).join('\n')}
        />
        <Footer />
      </>
    );
  }

  if (!post) {
    return (
      <>
        <Navbar categories={categories} />
        <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-24 text-center space-y-4">
          <h1 className="text-2xl font-medium text-black">Page or Category Not Found (404)</h1>
          <p className="text-black font-normal">This exact URL slug does not exist or was deleted.</p>
          <Link href="/" className="inline-block px-5 py-2.5 bg-orange-600 text-white rounded-xl text-sm font-bold shadow-sm">
            Back to Home
          </Link>
        </main>
        <TopicChatbot topicTitle="AI Tools & Guides" />
        <Footer />
      </>
    );
  }

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleSummarize = async (forceRefresh = false) => {
    if (!post) return;
    const cacheKey = `ai_sum_v3_${post.slug || post.id}`;

    // Instant local cache hit
    if (!forceRefresh && typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          setAiSummaryHtml(cached);
          return;
        }
      } catch {}
    }

    setIsSummarizing(true);
    try {
      const res = await fetch('/api/ai-supervisor/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'summarize',
          keywordOrTitle: post.title,
          content: post.content,
          forceRefresh,
        })
      });

      const responseText = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error('Server se sahi response nahi mila');
      }

      if (!res.ok || data.error) {
        throw new Error(data.error || `Server error (${res.status})`);
      }

      if (data.summary) {
        setAiSummaryHtml(data.summary);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(cacheKey, data.summary);
          } catch {}
        }
      } else {
        setAiSummaryHtml('<p class="text-slate-700">Summary generate karne mein dikkat aayi. Ek baar phir try karein.</p>');
      }
    } catch (e) {
      setAiSummaryHtml('<p class="text-red-600 font-semibold">Error: ' + (e as Error).message + '</p>');
    } finally {
      setIsSummarizing(false);
    }
  };


  return (
    <>
      <Navbar categories={categories} />

      <main className="flex-1 max-w-7xl mx-auto px-0 md:px-6 py-4 md:py-10 lg:py-12 space-y-4 md:space-y-8 w-full max-w-full overflow-hidden bg-white md:bg-transparent">
        <Link href="/" className="inline-flex items-center gap-2 px-4 md:px-0 text-sm font-bold text-black hover:text-orange-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>

        {/* 2-Column Desktop Layout (Article main + Right Sidebar for Related Articles) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start">
          {/* Main Article Column */}
          <div className="md:col-span-8 space-y-6 w-full max-w-full overflow-hidden">
            <article className="bg-white rounded-none md:rounded-3xl border-0 md:border md:border-slate-200 overflow-hidden shadow-none md:shadow-sm w-full max-w-full">
              <div className="px-4 md:px-8 pt-2 md:pt-6 pb-2 space-y-2">
                <span className="inline-block px-3.5 py-1 bg-orange-50 text-orange-700 font-bold text-xs rounded-full border border-orange-200">
                  {post.category}
                </span>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight leading-snug sm:leading-tight text-black break-words">
                  {post.title}
                </h1>
              </div>

              <div className="px-4 md:px-8 pb-6 md:pb-8 pt-0 space-y-4 sm:space-y-6">
                {/* Metadata bar */}
                <div className="flex flex-row items-center justify-between gap-1.5 sm:gap-2 py-2 sm:py-3 text-[9px] sm:text-xs text-black font-medium">
                  <div className="flex items-center gap-1.5 sm:gap-4 flex-nowrap overflow-x-auto min-w-0 whitespace-nowrap">
                    <a href="#author-box" className="flex items-center gap-1 hover:text-orange-700 transition-colors shrink-0">
                      <User className="w-3 h-3 sm:w-4 sm:h-4 text-orange-600 shrink-0" />
                      <span>By {(post.author || 'Anwar').replace(/^by\s+/i, '')}</span>
                    </a>
                    <span className="flex items-center gap-1 shrink-0">
                      <Calendar className="w-3 h-3 sm:w-4 sm:h-4 text-orange-600 shrink-0" />
                      <span>{post.date}</span>
                    </span>
                    {post.updatedAt && post.createdAt && post.updatedAt - post.createdAt > 86400000 && (
                      <span className="flex items-center gap-1 shrink-0 text-black font-medium">
                        <span className="text-black/40">|</span>
                        <span>Updated:</span>
                        <span>
                          {new Date(post.updatedAt).toLocaleDateString('hi-IN', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                      </span>
                    )}
                    <span className="flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-orange-600 shrink-0" />
                      <span className="sm:hidden">{(post.readTime || '5 min').replace(/\s*read$/i, '')}</span>
                      <span className="hidden sm:inline">{post.readTime}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-2 flex-nowrap shrink-0">
                    <button
                      onClick={() => handleSummarize(false)}
                      disabled={isSummarizing}
                      aria-label="Summarise article"
                      title="Summarise"
                      className="inline-flex items-center justify-center gap-1.5 p-1.5 sm:px-3.5 sm:py-1.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white rounded-xl font-bold transition-all text-xs disabled:opacity-50 shadow-sm shadow-orange-500/20 cursor-pointer"
                    >
                      {isSummarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-100" />}
                      <span className="hidden sm:inline">{isSummarizing ? 'Summarising...' : 'Summarise'}</span>
                    </button>

                    <button
                      onClick={handleShare}
                      aria-label="Share article"
                      title="Share"
                      className="inline-flex items-center justify-center gap-1 p-1.5 sm:px-3 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-black rounded-xl font-bold transition-colors text-xs cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
                    </button>
                  </div>
                </div>

                {/* Inline AI Summary Section (Clean modern Orange & White homepage-inspired design) */}
                {aiSummaryHtml && (
                  <div className="bg-white rounded-3xl border border-orange-200 shadow-md overflow-hidden">
                    <div className="h-1.5 w-full bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600" />
                    <div className="px-5 sm:px-7 py-4 bg-gradient-to-r from-orange-50/90 via-amber-50/40 to-white border-b border-orange-100 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2.5 rounded-2xl bg-gradient-to-br from-orange-600 to-amber-600 text-white shadow-sm shadow-orange-500/25 shrink-0">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-slate-900 text-base sm:text-lg tracking-tight truncate">
                            AI Summary
                          </h3>
                          <p className="text-xs text-slate-600 font-normal">
                            Quick key points, tools table &amp; easy steps in simple Hinglish
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleSummarize(true)}
                          disabled={isSummarizing}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-orange-700 bg-white border border-orange-200 hover:bg-orange-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
                          title="नया Summary बनाएं"
                        >
                          <RotateCcw className={`w-3.5 h-3.5 ${isSummarizing ? 'animate-spin' : ''}`} />
                          <span className="hidden sm:inline">Refresh</span>
                        </button>
                        <button
                          onClick={() => setAiSummaryHtml(null)}
                          className="p-1.5 hover:bg-orange-100/70 rounded-xl text-slate-500 hover:text-orange-700 transition-colors cursor-pointer"
                          title="Close Summary"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    <div className="p-5 sm:p-7 bg-white">
                      <div
                        className="ai-summary-content"
                        dangerouslySetInnerHTML={{ __html: aiSummaryHtml }}
                      />
                    </div>
                  </div>
                )}

                {/* WordPress HTML Content Renderer */}
                <ArticleContent content={post.content} relevantTools={relevantTools} postFaqs={post.faqs} />

                {/* Interactive Question Bar (Isolated state so 4s placeholder timer never re-renders article embeds) */}
                <AskQuestionSection postTitle={post.title} postContent={post.content} />

                {/* Author Box */}
                <div id="author-box" className="mt-8 pt-8 border-t border-slate-100">
                  <div className="p-6 sm:p-8 bg-gradient-to-br from-orange-50/60 to-amber-50/30 rounded-2xl border border-orange-200/60 flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 shadow-sm">
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-200 shrink-0 shadow-md border border-orange-200 relative">
                      <Image
                        src="/author.png"
                        alt={post.author || 'Anwar'}
                        fill
                        sizes="64px"
                        loading="lazy"
                        decoding="async"
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="space-y-2 text-center sm:text-left flex-1">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                        <h3 className="font-extrabold text-black text-lg">{post.author || 'Anwar'}</h3>
                        <span className="text-xs px-2.5 py-0.5 bg-orange-100 text-orange-800 rounded-full font-bold inline-block w-fit mx-auto sm:mx-0">
                          Founder &amp; Lead Editor
                        </span>
                      </div>
                      <p className="text-black text-sm font-normal leading-relaxed">
                        Anwar Aitoolhindi.online के Founder और Lead Editor हैं। वे ChatGPT, Google Gemini, AI Image और Video टूल्स को खुद टेस्ट करके आसान हिंदी में Step-by-Step ट्यूटोरियल और प्रैक्टिकल गाइड्स लिखते हैं।{' '}
                        <Link href="/about-us" className="text-orange-700 font-semibold hover:underline">
                          Editorial Policy देखें &rarr;
                        </Link>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>

          {/* Right Sidebar (Desktop aside tag containing 6 related articles) */}
          <aside className="md:col-span-4 space-y-6 w-full px-4 md:px-0">
            <div className="bg-white rounded-none md:rounded-3xl border-0 md:border md:border-slate-200 p-0 md:p-5 shadow-none md:shadow-sm space-y-4">
              <h3 className="font-extrabold text-black text-base border-b border-slate-100 pb-3">
                Related Articles
              </h3>
              <div className="space-y-3.5">
                {posts
                  .filter(p => p.id !== post.id && p.status !== 'draft')
                  .slice(0, 6)
                  .map((p) => (
                    <Link
                      key={p.id}
                      href={`/${p.slug}`}
                      className="flex items-center gap-3 group bg-slate-50 hover:bg-orange-50/50 p-2.5 rounded-2xl border border-slate-100 transition-all"
                    >
                      <div className="w-16 h-16 relative rounded-xl overflow-hidden bg-slate-200 shrink-0">
                        <BlogImage
                          src={p.image}
                          alt={p.imageAlt || p.title}
                          fill
                          sizes="64px"
                          className="object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="text-[10px] text-orange-600 font-bold truncate">{p.category}</div>
                        <h4 className="font-bold text-black text-xs group-hover:text-orange-600 transition-colors line-clamp-2">
                          {p.title}
                        </h4>
                      </div>
                    </Link>
                  ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <TopicChatbot topicTitle={post.title} topicContent={post.content} />
      <Footer />
    </>
  );
}

function AskQuestionSection({
  postTitle,
  postContent,
}: {
  postTitle: string;
  postContent: string;
}) {
  const [userQuestion, setUserQuestion] = useState('');
  const [isAskingQuestion, setIsAskingQuestion] = useState(false);
  const [questionAnswer, setQuestionAnswer] = useState<string | null>(null);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % placeholders.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuestion.trim()) return;
    setIsAskingQuestion(true);
    setQuestionAnswer(null);
    try {
      const res = await fetch('/api/ai-supervisor/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'question',
          keywordOrTitle: postTitle,
          content: postContent,
          question: userQuestion.trim(),
        }),
      });

      const responseText = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error('सर्वर से अमान्य प्रतिक्रिया मिली (Invalid response format)');
      }

      if (!res.ok || data.error) {
        throw new Error(data.error || `सर्वर त्रुटि (${res.status})`);
      }

      if (data.answer) {
        setQuestionAnswer(data.answer);
      } else {
        setQuestionAnswer('<p class="text-slate-700">क्षमा करें, उत्तर प्राप्त करने में समस्या आई।</p>');
      }
    } catch (err) {
      setQuestionAnswer('<p class="text-red-600 font-semibold">त्रुटि: ' + (err as Error).message + '</p>');
    } finally {
      setIsAskingQuestion(false);
    }
  };

  return (
    <div className="ask-question-box not-prose p-5 sm:p-6 bg-[#FAF0E1] rounded-2xl space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-[#E8681C] text-white flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4" />
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-[#D95D14]">
            Quick AI Help
          </div>
          <h3 className="!m-0 text-[#171D2F] font-bold text-base sm:text-lg tracking-tight">
            और क्या जानना चाहते हैं?
          </h3>
        </div>
      </div>

      <form onSubmit={handleAskQuestion} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={userQuestion}
          onChange={(e) => setUserQuestion(e.target.value)}
          placeholder={placeholders[placeholderIndex] || 'क्या आप बेस्ट इमेज जनरेशन टूल जानना चाहेंगे?'}
          className="ask-input flex-1 px-4 py-3 bg-white rounded-xl text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] font-medium focus:outline-none focus:ring-2 focus:ring-[#E8681C]/30"
        />
        <button
          type="submit"
          disabled={isAskingQuestion || !userQuestion.trim()}
          className="px-5 py-3 bg-[#E8681C] hover:bg-[#D45A12] text-white font-bold rounded-xl text-xs sm:text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
        >
          {isAskingQuestion ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>Ask AI</span>
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold text-[#4B5565]">सुझाव:</span>
        {placeholders.map((q, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setUserQuestion(q)}
            className="ask-chip text-[11px] px-3 py-1.5 bg-white hover:bg-[#1A2138] hover:text-white text-[#333C4D] rounded-xl font-medium transition-colors cursor-pointer text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {questionAnswer && (
        <div className="ask-answer mt-3 p-4 sm:p-5 bg-white rounded-xl space-y-3">
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-2">
            <span className="text-xs font-bold text-[#D95D14]">AI Answer (उत्तर)</span>
            <button
              type="button"
              onClick={() => setQuestionAnswer(null)}
              className="text-[#64748B] hover:text-[#171D2F] text-xs font-semibold cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="prose prose-slate max-w-none text-[#171D2F] text-sm leading-relaxed font-normal">
            <div dangerouslySetInnerHTML={{ __html: questionAnswer }} />
          </div>
        </div>
      )}
    </div>
  );
}
