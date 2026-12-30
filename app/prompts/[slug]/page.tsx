import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ArticleContent from '@/components/ArticleContent';
import {
  getAllPromptsServer,
  getPromptBySlugServer,
  getToolsForPromptPack,
} from '@/lib/serverPrompts';
import { getPublishedPostSummariesServer } from '@/lib/serverPosts';
import { ChevronRight, Calendar, Clock, Copy, SunMedium, Users, ArrowRight } from 'lucide-react';

export const revalidate = 604800; // 7 days ISR cache
export const dynamicParams = true;

const BASE_URL = 'https://aitoolhindi.online';

function toAbsUrl(url?: string): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

export async function generateStaticParams() {
  const packs = await getAllPromptsServer();
  return packs.map((p) => ({ slug: p.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const pack = await getPromptBySlugServer(slug);
  if (!pack) {
    return {
      title: 'Prompt Pack Not Found | Aitoolhindi.online',
      robots: { index: false, follow: false },
    };
  }
  const absImg = toAbsUrl(pack.image);
  return {
    title: `${pack.title} | Aitoolhindi.online`,
    description: pack.metaDescription || pack.excerpt,
    alternates: {
      canonical: `${BASE_URL}/prompts/${pack.slug}/`,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title: pack.title,
      description: pack.metaDescription || pack.excerpt,
      url: `${BASE_URL}/prompts/${pack.slug}/`,
      type: 'article',
      images: absImg ? [{ url: absImg, alt: pack.imageAlt }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: pack.title,
      description: pack.metaDescription || pack.excerpt,
      images: absImg ? [absImg] : undefined,
    },
  };
}

export default async function PromptPackPage({ params }: PageProps) {
  const { slug } = await params;
  const [pack, allPacks, publishedPosts] = await Promise.all([
    getPromptBySlugServer(slug),
    getAllPromptsServer(),
    getPublishedPostSummariesServer(),
  ]);

  if (!pack) {
    notFound();
  }

  const relevantTools = await getToolsForPromptPack(pack, 3);
  const otherPacks = allPacks.filter((p) => p.slug !== pack.slug).slice(0, 4);
  const blogCategories = Array.from(
    new Set(publishedPosts.map((p) => p.category).filter(Boolean))
  ) as string[];

  const absImg = toAbsUrl(pack.image);
  const publishedIso = pack.createdAt ? new Date(pack.createdAt).toISOString() : undefined;
  const modifiedIso = pack.updatedAt ? new Date(pack.updatedAt).toISOString() : publishedIso;

  const jsonLdGraph: Record<string, unknown>[] = [
    {
      '@type': 'Article',
      headline: pack.title,
      description: pack.metaDescription || pack.excerpt,
      url: `${BASE_URL}/prompts/${pack.slug}/`,
      mainEntityOfPage: `${BASE_URL}/prompts/${pack.slug}/`,
      ...(absImg ? { image: [absImg] } : {}),
      ...(publishedIso ? { datePublished: publishedIso } : {}),
      ...(modifiedIso ? { dateModified: modifiedIso } : {}),
      author: {
        '@type': 'Person',
        name: pack.author || 'Anwar',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Aitoolhindi.online',
        url: BASE_URL,
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${BASE_URL}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Prompts',
          item: `${BASE_URL}/prompts/`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: pack.title,
          item: `${BASE_URL}/prompts/${pack.slug}/`,
        },
      ],
    },
  ];

  if (Array.isArray(pack.faqs) && pack.faqs.length > 0) {
    jsonLdGraph.push({
      '@type': 'FAQPage',
      mainEntity: pack.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#171D2F]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph }),
        }}
      />
      <Navbar categories={blogCategories} />

      <main className="flex-1">
        <article className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-14">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#64748B] mb-5">
            <Link href="/" className="hover:text-[#D95D14] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link href="/prompts/" className="hover:text-[#D95D14] transition-colors">
              Prompts
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[#171D2F] truncate max-w-[260px] sm:max-w-md">
              {pack.title}
            </span>
          </nav>

          {/* Header */}
          <header className="space-y-4 mb-7">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14]">
              {pack.packCategory} Prompt Pack
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight leading-[1.2] text-[#171D2F]">
              {pack.title}
            </h1>
            <p className="text-sm sm:text-base text-[#4B5565] leading-relaxed">
              {pack.excerpt}
            </p>

            {/* Quick Metadata Strip */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-black/[0.07] text-xs font-semibold text-[#333C4D]">
              <span className="inline-flex items-center gap-1.5">
                <Copy className="w-3.5 h-3.5 text-[#D95D14]" />
                {pack.promptCount} Ready Prompts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#D95D14]" />
                {pack.audience}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <SunMedium className="w-3.5 h-3.5 text-[#D95D14]" />
                {pack.lightingStyle}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                {pack.date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                {pack.readTime}
              </span>
            </div>
          </header>

          {/* Body Content with Progressive Copy Prompt Buttons, Tools & FAQs */}
          <ArticleContent
            content={pack.content}
            relevantTools={relevantTools}
            postFaqs={pack.faqs || []}
          />

          {/* Bottom Hub Return Strip */}
          <section className="not-prose mt-12 rounded-[4px] bg-[#FAF6F0] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#171D2F]">
                  Aur Prompt Packs &amp; Tools Explore Karein
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5565] mt-0.5">
                  Saare tested AI photo prompts aur Hinglish tutorials ek jagah.
                </p>
              </div>
              <Link
                href="/prompts/"
                className="tool-cta-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[4px] bg-[#E8681C] hover:bg-[#D45A12] !text-white !no-underline text-xs font-bold shadow-[0_2px_8px_rgba(232,104,28,0.28)] transition-colors shrink-0"
              >
                <span className="!text-white">All Prompts Hub</span>
                <ArrowRight className="w-3.5 h-3.5 text-white" />
              </Link>
            </div>

            {otherPacks.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {otherPacks.map((op) => (
                  <Link
                    key={op.id}
                    href={`/prompts/${op.slug}/`}
                    className="no-prose-link rounded-[4px] bg-white shadow-[0_2px_10px_rgba(23,29,47,0.05)] hover:shadow-[0_6px_18px_rgba(23,29,47,0.09)] p-3.5 transition-all"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#D95D14]">
                      {op.packCategory}
                    </div>
                    <div className="text-sm font-bold text-[#171D2F] mt-0.5 line-clamp-1">
                      {op.title}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </article>
      </main>

      <Footer />
    </div>
  );
}
