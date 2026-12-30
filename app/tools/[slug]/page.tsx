import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Star,
  Layers,
  BookOpen,
  Compass,
  IndianRupee,
  Gift,
  MonitorSmartphone,
  Target,
  Terminal,
  ChevronDown,
  Scale,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import TopicChatbot from '@/components/TopicChatbot';
import ToolLogo from '@/components/ToolLogo';
import CopyPromptButton from '@/components/CopyPromptButton';
import { getAllToolsServer, getToolBySlugServer } from '@/lib/serverTools';
import { getPublishedPostSummariesServer } from '@/lib/serverPosts';

export const revalidate = 604800; // 7 days ISR cache
export const dynamicParams = true;

interface ToolPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const tools = await getAllToolsServer();
  return tools.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = await getToolBySlugServer(slug);

  if (!tool) {
    return {
      title: 'AI Tool Not Found | Aitoolhindi.online',
      robots: {
        index: false,
        follow: false,
        nocache: true,
        googleBot: {
          index: false,
          follow: false,
        },
      },
    };
  }

  const description = tool.indiaPricing
    ? `${tool.name} (${tool.pricing}): ${tool.tagline}. India pricing: ${tool.indiaPricing}.`
    : tool.tagline || tool.description;

  return {
    title: `${tool.name} Review, India Pricing & Hindi Prompts | Aitoolhindi.online`,
    description: description.slice(0, 160),
    alternates: {
      canonical: `https://aitoolhindi.online/tools/${tool.slug}/`,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title: `${tool.name}: ${tool.category} AI Tool Guide in Hindi`,
      description: description.slice(0, 160),
      url: `https://aitoolhindi.online/tools/${tool.slug}/`,
      type: 'website',
    },
  };
}

function getOfferPrice(pricing: string): string {
  if (pricing === 'Free' || pricing === 'Open Source' || pricing === 'Freemium') {
    return '0';
  }
  return '0';
}

export default async function ToolDetailPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const [tool, allTools, publishedPosts] = await Promise.all([
    getToolBySlugServer(slug),
    getAllToolsServer(),
    getPublishedPostSummariesServer(),
  ]);

  if (!tool) {
    notFound();
  }

  const blogCategories = Array.from(
    new Set(publishedPosts.map((p) => p.category).filter(Boolean))
  ) as string[];

  const toolKeywords = [
    tool.name.toLowerCase(),
    tool.slug.toLowerCase().replace(/-/g, ' '),
    ...(tool.tags || []).map((t) => t.toLowerCase()),
  ];

  const relatedArticles = publishedPosts
    .filter((post) => {
      const text = `${post.title} ${post.slug} ${post.category}`.toLowerCase();
      return toolKeywords.some((kw) => kw.length > 2 && text.includes(kw));
    })
    .slice(0, 4);

  const similarTools = allTools
    .filter((t) => t.id !== tool.id)
    .sort((a, b) => {
      const aMatch = a.category === tool.category ? 1 : 0;
      const bMatch = b.category === tool.category ? 1 : 0;
      if (bMatch !== aMatch) return bMatch - aMatch;
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    })
    .slice(0, 4);

  const comparisonTools = [tool, ...similarTools.slice(0, 3)];

  const outboundUrl = tool.affiliateUrl || tool.websiteUrl;
  const outboundRel = tool.affiliateUrl
    ? 'sponsored nofollow noopener noreferrer'
    : 'noopener noreferrer nofollow';

  const numericRating = tool.rating ? parseFloat(tool.rating) : NaN;
  const softwareSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tool.name,
    applicationCategory: tool.category,
    operatingSystem:
      tool.platforms && tool.platforms.length > 0 ? tool.platforms.join(', ') : 'Web',
    description: tool.tagline || tool.description,
    url: `https://aitoolhindi.online/tools/${tool.slug}/`,
    ...(tool.pricing !== 'Paid'
      ? {
          offers: {
            '@type': 'Offer',
            price: getOfferPrice(tool.pricing),
            priceCurrency: 'INR',
          },
        }
      : {}),
    ...(!Number.isNaN(numericRating) && numericRating > 0 && numericRating <= 5
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: numericRating,
            bestRating: 5,
            ratingCount: 1,
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://aitoolhindi.online/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'AI Tools Directory',
        item: 'https://aitoolhindi.online/tools/',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: tool.name,
        item: `https://aitoolhindi.online/tools/${tool.slug}/`,
      },
    ],
  };

  const faqSchema =
    tool.faqs && tool.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: tool.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        }
      : null;

  const topicSummaryForChat = `${tool.name} (${tool.category}, ${tool.pricing}): ${tool.description}\nIndia Pricing: ${tool.indiaPricing || tool.pricingDetails || tool.pricing}\nFeatures: ${(tool.features || []).join(', ')}\nUse Cases: ${(tool.useCases || []).join(', ')}`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      <Navbar categories={blogCategories} />

      <main className="flex-1 bg-white md:bg-[#FDF7EF]">
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-7 sm:py-11 space-y-6 sm:space-y-8">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2 text-[#4B5565] font-medium">
              <Link
                href="/"
                className="hover:text-[#D95D14] transition-colors"
              >
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                href="/tools/"
                className="hover:text-[#D95D14] transition-colors"
              >
                AI Tools
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-[#171D2F] font-bold">{tool.name}</span>
            </div>

            <Link
              href="/tools/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#171D2F] hover:text-[#D95D14] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All AI Tools</span>
            </Link>
          </nav>

          {/* Hero Summary Card */}
          <section className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] md:shadow-[0_6px_28px_rgba(23,29,47,0.06)] overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#E8681C] via-[#F59E0B] to-[#E8681C]" />
            <div className="p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-4 sm:gap-5 min-w-0">
                <ToolLogo tool={tool} size="lg" />

                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4B5565]">
                    <span className="text-[#D95D14] font-bold">{tool.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#171D2F] font-bold">{tool.pricing}</span>
                    {tool.rating && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#171D2F] font-bold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {tool.rating}/5
                        </span>
                      </>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-4xl font-bold text-[#171D2F] tracking-tight">
                    {tool.name}
                  </h1>

                  <p className="text-sm sm:text-base text-[#4B5565] font-normal leading-relaxed max-w-2xl">
                    {tool.tagline}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
                <a
                  href={outboundUrl}
                  target="_blank"
                  rel={outboundRel}
                  className="tool-cta-btn inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#E8681C] hover:bg-[#D45A12] text-white font-bold text-sm rounded-[4px] transition-colors whitespace-nowrap"
                >
                  <span>Visit {tool.name}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>

                <Link
                  href="/tools/"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#FAF6F0] hover:bg-[#FAF0E1] text-[#171D2F] font-bold text-xs rounded-[4px] transition-colors whitespace-nowrap"
                >
                  <Compass className="w-4 h-4 text-[#D95D14]" />
                  <span>Browse Directory</span>
                </Link>

                {tool.affiliateUrl && (
                  <span className="text-[11px] text-[#64748B] text-center">
                    Partner link (no extra cost to you)
                  </span>
                )}
              </div>
            </div>

            {/* Quick Specs Strip (India Pricing, Free Quota, Platforms, Best For) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4  bg-[#FAF6F0] ">
              <div className="p-4 sm:p-5 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D95D14]">
                  <IndianRupee className="w-3.5 h-3.5" />
                  <span>India Pricing</span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#171D2F] leading-snug">
                  {tool.indiaPricing || tool.pricingDetails || tool.pricing}
                </p>
              </div>

              <div className="p-4 sm:p-5 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D95D14]">
                  <Gift className="w-3.5 h-3.5" />
                  <span>Free Quota</span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#171D2F] leading-snug">
                  {tool.freeQuota || (tool.pricing === 'Paid' ? 'Paid subscription required' : 'Free tier available')}
                </p>
              </div>

              <div className="p-4 sm:p-5 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D95D14]">
                  <MonitorSmartphone className="w-3.5 h-3.5" />
                  <span>Platforms</span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#171D2F] leading-snug">
                  {tool.platforms && tool.platforms.length > 0
                    ? tool.platforms.join(' · ')
                    : 'Web'}
                </p>
              </div>

              <div className="p-4 sm:p-5 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D95D14]">
                  <Target className="w-3.5 h-3.5" />
                  <span>Best For</span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#171D2F] leading-snug">
                  {tool.bestFor || tool.category}
                </p>
              </div>
            </div>
          </section>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left 8 cols */}
            <div className="lg:col-span-8 space-y-6">
              {/* Overview */}
              <section className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-5 sm:p-7 space-y-3">
                <h2 className="text-xl font-bold text-[#171D2F] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#D95D14]" />
                  <span>{tool.name} क्या है और कैसे काम करता है?</span>
                </h2>
                <p className="text-sm sm:text-base text-[#333C4D] font-normal leading-relaxed">
                  {tool.description}
                </p>
              </section>

              {/* Quick Start (3 Steps) */}
              {tool.quickStart && tool.quickStart.length > 0 && (
                <section className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-5 sm:p-7 space-y-4">
                  <h2 className="text-xl font-bold text-[#171D2F]">
                    Quick Start: 3 Easy Steps
                  </h2>
                  <ol className="space-y-3">
                    {tool.quickStart.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3.5 text-sm sm:text-base text-[#333C4D] font-normal leading-relaxed"
                      >
                        <span className="w-7 h-7 rounded-[4px] bg-[#171D2F] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {/* Ready Copy-Paste Prompts */}
              {tool.starterPrompts && tool.starterPrompts.length > 0 && (
                <section className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-5 sm:p-7 space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-[#171D2F] flex items-center gap-2">
                      <Terminal className="w-5 h-5 text-[#D95D14]" />
                      <span>Copy-Paste Starter Prompts</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4B5565]">
                      Direct copy karke {tool.name} mein paste karo aur apne topic ke hisab se edit karo.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {tool.starterPrompts.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-[4px] bg-[#FAF6F0] p-4 sm:p-5 space-y-3 shadow-[0_2px_10px_rgba(23,29,47,0.04)]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#D95D14]">
                            {item.label}
                          </span>
                          <CopyPromptButton text={item.prompt} />
                        </div>
                        <p
                          data-no-translate="true"
                          className="text-sm text-[#171D2F] leading-relaxed font-medium select-all"
                        >
                          {item.prompt}
                        </p>
                      </div>
                    ))}
                  </div>

                  {(tool.slug === 'chatgpt' || tool.slug === 'google-gemini') && (
                    <div className="pt-2 text-xs sm:text-sm text-[#333C4D]">
                      <span>Aur ready-made realistic prompts chahiye? Dekhein hamare </span>
                      <Link
                        href="/prompts/"
                        className="font-bold text-[#D95D14] hover:text-[#B84A0C] underline underline-offset-2 transition-colors"
                      >
                        {tool.slug === 'google-gemini'
                          ? 'Gemini copy-paste photo prompts'
                          : 'ChatGPT copy-paste photo prompts'}
                      </Link>
                      <span>.</span>
                    </div>
                  )}
                </section>
              )}

              {/* Key Features */}
              {tool.features && tool.features.length > 0 && (
                <section className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-5 sm:p-7 space-y-4">
                  <h2 className="text-xl font-bold text-[#171D2F] flex items-center gap-2">
                    <Layers className="w-5 h-5 text-[#D95D14]" />
                    <span>प्रमुख फीचर्स (Key Features)</span>
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {tool.features.map((feat, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm font-medium text-[#333C4D] leading-relaxed"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#D95D14] shrink-0 mt-1" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Use Cases */}
              {tool.useCases && tool.useCases.length > 0 && (
                <section className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-5 sm:p-7 space-y-4">
                  <h2 className="text-xl font-bold text-[#171D2F]">
                    Best Use Cases (कहाँ इस्तेमाल करें?)
                  </h2>
                  <ul className="space-y-3">
                    {tool.useCases.map((uc, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm sm:text-base font-medium text-[#333C4D]"
                      >
                        <span className="w-6 h-6 rounded-[4px] bg-[#FAF0E1] text-[#D95D14] font-bold text-xs flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{uc}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Pros & Cons */}
              {((tool.pros && tool.pros.length > 0) || (tool.cons && tool.cons.length > 0)) && (
                <section className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {tool.pros && tool.pros.length > 0 && (
                    <div className="bg-white rounded-[4px] border border-emerald-200 p-5 sm:p-6 space-y-3">
                      <h3 className="text-base font-bold text-emerald-800">
                        फायदे (Pros)
                      </h3>
                      <ul className="space-y-2.5">
                        {tool.pros.map((pro, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-sm font-medium text-[#333C4D]"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{pro}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {tool.cons && tool.cons.length > 0 && (
                    <div className="bg-white rounded-[4px] border border-amber-200 p-5 sm:p-6 space-y-3">
                      <h3 className="text-base font-bold text-amber-900">
                        कमियाँ / सीमाएं (Cons)
                      </h3>
                      <ul className="space-y-2.5">
                        {tool.cons.map((con, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-sm font-medium text-[#333C4D]"
                          >
                            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {/* Best Alternatives Comparison Table */}
              {comparisonTools.length > 1 && (
                <section className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-5 sm:p-7 space-y-4">
                  <h2 className="text-xl font-bold text-[#171D2F] flex items-center gap-2">
                    <Scale className="w-5 h-5 text-[#D95D14]" />
                    <span>{tool.name} vs Best Alternatives</span>
                  </h2>
                  <div className="overflow-x-auto rounded-[4px]">
                    <table className="w-full min-w-[540px] text-left">
                      <thead>
                        <tr>
                          <th>AI Tool</th>
                          <th>Pricing</th>
                          <th>Best For</th>
                          <th>Rating</th>
                        </tr>
                      </thead>
                      <tbody>
                        {comparisonTools.map((item) => {
                          const isCurrent = item.id === tool.id;
                          return (
                            <tr key={item.id}>
                              <td className="font-bold text-[#171D2F]">
                                {isCurrent ? (
                                  <span>{item.name} (This tool)</span>
                                ) : (
                                  <Link
                                    href={`/tools/${item.slug}/`}
                                    className="text-[#D95D14] hover:underline font-bold"
                                  >
                                    {item.name}
                                  </Link>
                                )}
                              </td>
                              <td>
                                <span className="font-semibold text-[#171D2F]">
                                  {item.pricing}
                                </span>
                                {item.indiaPricing && (
                                  <div className="text-xs text-[#4B5565] mt-0.5">
                                    {item.indiaPricing}
                                  </div>
                                )}
                              </td>
                              <td className="text-xs sm:text-sm text-[#333C4D]">
                                {item.bestFor || item.category}
                              </td>
                              <td className="font-bold tabular-nums text-[#171D2F]">
                                {item.rating ? `${item.rating}/5` : 'N/A'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* FAQs */}
              {tool.faqs && tool.faqs.length > 0 && (
                <section className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-5 sm:p-7 space-y-4">
                  <h2 className="text-xl font-bold text-[#171D2F]">
                    {tool.name} FAQs (अक्सर पूछे जाने वाले सवाल)
                  </h2>
                  <div className="space-y-3">
                    {tool.faqs.map((faq, idx) => (
                      <details
                        key={idx}
                        open={idx === 0}
                        className="article-faq-details group rounded-[4px] bg-[#FAF6F0] shadow-[0_2px_12px_rgba(23,29,47,0.05)] overflow-hidden"
                      >
                        <summary className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4 cursor-pointer font-bold text-sm sm:text-base text-[#171D2F] list-none">
                          <span>{faq.question}</span>
                          <ChevronDown className="w-4 h-4 text-[#D95D14] shrink-0 transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="px-4 sm:px-5 pb-4 pt-1 text-sm text-[#333C4D] leading-relaxed ">
                          {faq.answer}
                        </div>
                      </details>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Right Sidebar */}
            <aside className="lg:col-span-4 space-y-6">
              {/* Related Tutorials from Blog */}
              {relatedArticles.length > 0 && (
                <div className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-5 sm:p-6 space-y-4">
                  <h3 className="font-bold text-base text-[#171D2F] flex items-center gap-2  pb-3">
                    <BookOpen className="w-4 h-4 text-[#D95D14]" />
                    <span>Related Hindi Tutorials</span>
                  </h3>
                  <div className="space-y-3">
                    {relatedArticles.map((art) => (
                      <Link
                        key={art.id}
                        href={`/${art.slug}/`}
                        className="block p-3.5 rounded-[4px] bg-[#FAF6F0] hover:bg-[#FAF0E1] transition-colors space-y-1"
                      >
                        <div className="text-[11px] font-bold text-[#D95D14]">
                          {art.category}
                        </div>
                        <h4 className="font-bold text-sm text-[#171D2F] line-clamp-2">
                          {art.title}
                        </h4>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Similar AI Tools */}
              <div className="bg-white rounded-[4px] shadow-[0_2px_14px_rgba(23,29,47,0.06)] p-5 sm:p-6 space-y-4">
                <h3 className="font-bold text-base text-[#171D2F]  pb-3">
                  Similar AI Tools
                </h3>
                <div className="space-y-3">
                  {similarTools.map((other) => (
                    <Link
                      key={other.id}
                      href={`/tools/${other.slug}/`}
                      className="flex items-center gap-3 p-2.5 rounded-[4px] bg-[#FAF6F0] hover:bg-[#FAF0E1] transition-colors"
                    >
                      <ToolLogo tool={other} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm text-[#171D2F] truncate">
                          {other.name}
                        </div>
                        <div className="text-xs text-[#4B5565] font-medium truncate">
                          {other.category} · {other.pricing}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                <Link
                  href="/tools/"
                  className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-[4px] bg-[#171D2F] hover:bg-[#E8681C] text-white text-xs font-bold transition-colors"
                >
                  <span>Explore All {allTools.length}+ Tools</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <TopicChatbot topicTitle={`${tool.name} AI Tool`} topicContent={topicSummaryForChat} />
      <Footer />
    </>
  );
}
