import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlogPost } from '@/lib/types';
import {
  getPostBySlugServer,
  getPublishedPostSummariesServer,
} from '@/lib/serverPosts';
import { getRelevantToolsForPost } from '@/lib/serverTools';
import { toPostSummary } from '@/lib/postClean';
import ArticleViewClient from '@/components/ArticleViewClient';

export const revalidate = 604800; // 7 days ISR cache
export const dynamicParams = true;

const STATIC_PAGES: Record<string, { title: string; excerpt: string; content: string }> = {
  'about-us': {
    title: 'About Us – Aitoolhindi.online',
    excerpt: 'Aitoolhindi.online भारत का विश्वसनीय हिंदी आर्टिफिशियल इंटेलिजेंस (AI) ट्यूटोरियल और टूल्स गाइड मंच है।',
    content: `<h2>हमारे बारे में (About Aitoolhindi.online)</h2>
<p><strong>Aitoolhindi.online</strong> एक समर्पित हिंदी AI ट्यूटोरियल और टेक गाइड पोर्टल है, जिसकी शुरुआत <strong>Anwar</strong> द्वारा की गई है। हमारा लक्ष्य भारत के छात्रों, कंटेंट क्रिएटर्स, फ्रीलांसर्स और छोटे व्यवसायियों तक आर्टिफिशियल इंटेलिजेंस को सरल, प्रैक्टिकल हिंदी भाषा में पहुंचाना है।</p>
<h3>हमारा उद्देश्य (Our Mission)</h3>
<p>AI तकनीक बहुत तेजी से आगे बढ़ रही है, लेकिन अधिकांश सही और प्रैक्टिकल गाइड्स केवल अंग्रेजी में उपलब्ध हैं। हम ChatGPT, Google Gemini, Midjourney, Grok, AI Video Generators और Prompt Engineering को खुद टेस्ट करके आसान, स्टेप-बाय-स्टेप ट्यूटोरियल हिंदी में प्रकाशित करते हैं।</p>
<h3>संपादकीय मानक (Editorial Transparency)</h3>
<ul>
<li><strong>हैंड-टेस्टेड हिंदी ट्यूटोरियल्स:</strong> हर ट्यूटोरियल आसान हिंदी में वास्तविक उपयोग के स्टेप्स और उदाहरण प्रॉम्प्ट्स के साथ।</li>
<li><strong>निष्पक्ष जानकारी:</strong> फ्री और पेड विकल्पों के वास्तविक अंतर, सीमाएं और सही उपयोग की जानकारी।</li>
<li><strong>सीधा संपर्क:</strong> किसी भी सुझाव या सुधार के लिए आप हमें <strong>support@aitoolhindi.online</strong> पर लिख सकते हैं।</li>
</ul>`,
  },
  'contact-us': {
    title: 'Contact Us – Aitoolhindi.online',
    excerpt: 'हमसे संपर्क करें। किसी भी प्रश्न, सुझाव या सहयोग के लिए हमारे संपर्क विवरण देखें।',
    content: `<h2>संपर्क करें (Contact Us)</h2>
<p>यदि आपके पास कोई प्रश्न, सुझाव, टूल रिव्यू का अनुरोध या व्यावसायिक सहयोग का प्रस्ताव है, तो आप हमसे सीधे संपर्क कर सकते हैं:</p>
<ul>
<li><strong>ईमेल (Email):</strong> support@aitoolhindi.online</li>
<li><strong>संपादक (Editor):</strong> Anwar</li>
<li><strong>वेबसाइट:</strong> https://aitoolhindi.online</li>
<li><strong>प्रतिक्रिया समय:</strong> हम सामान्यतः 24 से 48 घंटों के भीतर उत्तर देते हैं।</li>
</ul>
<p>आप हमारे सोशल मीडिया चैनल्स और ब्लॉग के माध्यम से भी नियमित अपडेट प्राप्त कर सकते हैं।</p>`,
  },
  'privacy-policy': {
    title: 'Privacy Policy – Aitoolhindi.online',
    excerpt: 'Aitoolhindi.online की गोपनीयता नीति (Privacy Policy) और डेटा सुरक्षा दिशानिर्देश।',
    content: `<h2>गोपनीयता नीति (Privacy Policy)</h2>
<p>Aitoolhindi.online पर हमारे आगंतुकों की गोपनीयता अत्यंत महत्वपूर्ण है। यह गोपनीयता नीति दस्तावेज़ रूपरेखा प्रस्तुत करता है कि Aitoolhindi.online द्वारा किस प्रकार की व्यक्तिगत जानकारी प्राप्त और एकत्र की जाती है और उसका उपयोग कैसे किया जाता है।</p>
<h3>कुकीज़ और वेब बीकन (Cookies)</h3>
<p>हम यूजर की प्राथमिकताओं, उपयोगकर्ता-विशिष्ट जानकारी को रिकॉर्ड करने और वेबसाइट के अनुभव को बेहतर बनाने के लिए कुकीज़ का उपयोग कर सकते हैं।</p>
<h3>गूगल एडसेंस और एनालिटिक्स</h3>
<p>गूगल हमारे तृतीय-पक्ष विक्रेताओं में से एक है जो हमारी साइट पर विज्ञापनों और एनालिटिक्स के लिए कुकीज़ का उपयोग करता है। आप Google की विज्ञापन गोपनीयता नीति पर जाकर DART कुकीज़ के उपयोग को ऑप्ट-आउट कर सकते हैं।</p>`,
  },
  'terms-conditions': {
    title: 'Terms & Conditions – Aitoolhindi.online',
    excerpt: 'Aitoolhindi.online के नियम व शर्तें।',
    content: `<h2>नियम और शर्तें (Terms & Conditions)</h2>
<p>Aitoolhindi.online पर आने और उपयोग करने पर आप निम्नलिखित नियमों और शर्तों से बंधे होने के लिए सहमत होते हैं।</p>
<h3>सामग्री का उपयोग</h3>
<p>इस वेबसाइट पर प्रकाशित सभी ट्यूटोरियल्स, प्रॉम्प्ट्स, आर्टिकल्स और सामग्री केवल शैक्षिक और सूचनात्मक उद्देश्यों के लिए हैं। बिना लिखित अनुमति के सामग्री का पुनरुत्पादन प्रतिबंधित है।</p>`,
  },
  'disclaimer': {
    title: 'Disclaimer – Aitoolhindi.online',
    excerpt: 'Aitoolhindi.online का अस्वीकरण (Disclaimer)।',
    content: `<h2>अस्वीकरण (Disclaimer)</h2>
<p>Aitoolhindi.online पर दी गई सभी जानकारी सद्भावनापूर्वक और केवल सामान्य सूचनात्मक व शैक्षिक उद्देश्यों के लिए प्रकाशित की गई है। AI टूल्स और सॉफ्टवेयर की नीतियां, फीचर्स और कीमतें समय-समय पर बदल सकती हैं। किसी भी सेवा का उपयोग करने से पहले कृपया संबंधित टूल की आधिकारिक वेबसाइट पर नियम जांचें।</p>`,
  },
  'correction-policy': {
    title: 'Correction Policy – Aitoolhindi.online',
    excerpt: 'Aitoolhindi.online की सुधार नीति।',
    content: `<h2>सुधार नीति (Correction Policy)</h2>
<p>Aitoolhindi.online सटीक और अद्यतन जानकारी प्रदान करने के लिए प्रतिबद्ध है। यदि किसी आर्टिकल में कोई तथ्यात्मक त्रुटि पाई जाती है, तो हम तुरंत उसकी समीक्षा करते हैं और सुधार प्रकाशित करते हैं। यदि आप कोई त्रुटि देखते हैं, तो कृपया support@aitoolhindi.online पर हमें सूचित करें।</p>`,
  },
  'fact-checking-policy': {
    title: 'Fact-Checking Policy – Aitoolhindi.online',
    excerpt: 'Aitoolhindi.online की तथ्य जांच नीति।',
    content: `<h2>तथ्य जांच नीति (Fact-Checking Policy)</h2>
<p>हमारे सभी ट्यूटोरियल और समीक्षाएं वास्तविक परीक्षण और सत्यापन के बाद ही प्रकाशित की जाती हैं। हम टूल्स के दावों की पुष्टि करते हैं ताकि हमारे पाठकों को सटीक व विश्वसनीय जानकारी मिले।</p>`,
  },
  'dmca-policy': {
    title: 'DMCA Policy – Aitoolhindi.online',
    excerpt: 'Aitoolhindi.online की कॉपीराइट और DMCA नीति।',
    content: `<h2>DMCA नीति (DMCA Notice)</h2>
<p>Aitoolhindi.online दूसरों के बौद्धिक संपदा अधिकारों का सम्मान करता है। यदि आपको लगता है कि आपकी कॉपीराइट सामग्री हमारी वेबसाइट पर अनुचित तरीके से उपयोग की गई है, तो कृपया उचित साक्ष्य के साथ support@aitoolhindi.online पर नोटिस भेजें।</p>`,
  },
  'dnpa-code-of-ethics': {
    title: 'DNPA Code of Ethics – Aitoolhindi.online',
    excerpt: 'डिजिटल समाचार प्रकाशक संघ (DNPA) आचार संहिता।',
    content: `<h2>DNPA Code of Ethics</h2>
<p>हम डिजिटल सामग्री निर्माण में उच्चतम पत्रकारिता मानकों और पारदर्शिता का पालन करते हैं। सामग्री किसी भी प्रकार के भ्रामक प्रचार से मुक्त और तथ्य-आधारित होती है।</p>`,
  },
};

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const published = await getPublishedPostSummariesServer(20);
  const slugs = new Set<string>();

  for (const post of published) {
    if (post.slug) {
      slugs.add(post.slug.replace(/\/+$/, '').trim().toLowerCase());
    }
    if (slugs.size >= 20) break;
  }

  for (const staticSlug of Object.keys(STATIC_PAGES)) {
    if (slugs.size >= 24) break;
    slugs.add(staticSlug);
  }

  return Array.from(slugs).slice(0, 24).map((slug) => ({ slug }));
}

const BASE_URL = 'https://aitoolhindi.online';

function toAbsoluteHttpsUrl(url?: string): string | undefined {
  if (!url || !url.trim()) return undefined;
  const trimmed = url.trim();
  if (trimmed.startsWith('http://aitoolhindi.online')) {
    return trimmed.replace('http://', 'https://');
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return `${BASE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

function stripHtmlAndEntities(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#8220;|&#8221;|&quot;/g, '"')
    .replace(/&#8216;|&#8217;|&#039;/g, "'")
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractFaqsFromPost(post: BlogPost): { question: string; answer: string }[] {
  const results: { question: string; answer: string }[] = [];
  const seen = new Set<string>();

  if (Array.isArray(post.faqs)) {
    for (const item of post.faqs) {
      const q = (item?.question || '').trim();
      const a = stripHtmlAndEntities(item?.answer || '');
      if (q && a && !seen.has(q)) {
        seen.add(q);
        results.push({ question: q, answer: a });
      }
    }
  }

  const content = post.content || '';
  const faqRegex =
    /<div[^>]*class="[^"]*rank-math-list-item[^"]*"[^>]*>[\s\S]*?<h3[^>]*class="[^"]*rank-math-question[^"]*"[^>]*>([\s\S]*?)<\/h3>[\s\S]*?<div[^>]*class="[^"]*rank-math-answer[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;

  let match: RegExpExecArray | null;
  while ((match = faqRegex.exec(content)) !== null) {
    const q = stripHtmlAndEntities(match[1] || '');
    const a = stripHtmlAndEntities(match[2] || '');
    if (q && a && !seen.has(q)) {
      seen.add(q);
      results.push({ question: q, answer: a });
    }
  }

  return results;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const cleanSlug = decodeURIComponent(slug).toLowerCase().replace(/\/+$/, '').trim();

  const post = await getPostBySlugServer(cleanSlug);
  if (post) {
    const absoluteImage = toAbsoluteHttpsUrl(post.image);
    return {
      title: `${post.title} | Aitoolhindi.online`,
      description: post.metaDescription || post.excerpt || post.title,
      alternates: {
        canonical: `${BASE_URL}/${post.slug}/`,
      },
      robots: post.noIndex
        ? {
            index: false,
            follow: false,
            nocache: true,
            googleBot: {
              index: false,
              follow: false,
              noimageindex: true,
            },
          }
        : { index: true, follow: true },
      openGraph: {
        title: post.title,
        description: post.metaDescription || post.excerpt || post.title,
        url: `${BASE_URL}/${post.slug}/`,
        images: absoluteImage ? [{ url: absoluteImage, alt: post.imageAlt || post.title }] : undefined,
        type: 'article',
      },
      twitter: {
        card: 'summary_large_image',
        title: post.title,
        description: post.metaDescription || post.excerpt || post.title,
        images: absoluteImage ? [absoluteImage] : undefined,
      },
    };
  }

  if (STATIC_PAGES[cleanSlug]) {
    const staticPage = STATIC_PAGES[cleanSlug];
    return {
      title: `${staticPage.title} | Aitoolhindi.online`,
      description: staticPage.excerpt,
      alternates: {
        canonical: `https://aitoolhindi.online/${cleanSlug}/`,
      },
    };
  }

  const summaries = await getPublishedPostSummariesServer();
  const foundCat = summaries.find(
    (p) =>
      p.category &&
      p.category.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') === cleanSlug
  )?.category;

  if (foundCat) {
    return {
      title: `${foundCat} Tutorials & Guides | Aitoolhindi.online`,
      description: `सभी ${foundCat} से संबंधित हिंदी AI ट्यूटोरियल और गाइड्स पढ़ें।`,
      alternates: {
        canonical: `https://aitoolhindi.online/${cleanSlug}/`,
      },
    };
  }

  return {
    title: 'Aitoolhindi.online – हिंदी AI ट्यूटोरियल और टूल्स गाइड',
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const cleanSlug = decodeURIComponent(slug).toLowerCase().replace(/\/+$/, '').trim();

  const [postBySlug, summaries] = await Promise.all([
    getPostBySlugServer(cleanSlug),
    getPublishedPostSummariesServer(),
  ]);

  let post: BlogPost | null = postBySlug;

  const catMap = new Map<string, string>();
  for (const p of summaries) {
    const c = (p.category || '').trim();
    if (!c) continue;
    const key = c.toLowerCase();
    const prev = catMap.get(key);
    if (!prev || (c[0] === c[0].toUpperCase() && prev[0] !== prev[0].toUpperCase())) {
      catMap.set(key, c);
    }
  }
  const categories = Array.from(catMap.values());

  const foundCat =
    summaries.find(
      (p) =>
        p.category &&
        p.category.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') === cleanSlug
    )?.category || null;

  if (!post && !foundCat && STATIC_PAGES[cleanSlug]) {
    const pageData = STATIC_PAGES[cleanSlug];
    post = {
      id: `static-${cleanSlug}`,
      slug: cleanSlug,
      title: pageData.title,
      excerpt: pageData.excerpt,
      content: pageData.content,
      category: 'Information',
      author: 'Aitoolhindi Team',
      date: new Date(1740000000000).toLocaleDateString('hi-IN'),
      readTime: '3 min read',
      image: 'https://picsum.photos/seed/aitoolhindi/800/450',
      imageAlt: pageData.title,
      status: 'published',
      createdAt: 1740000000000,
    };
  }

  if (!post && !foundCat) {
    notFound();
  }

  const lightInitialPosts = foundCat
    ? summaries
        .filter(
          (p) =>
            p.category &&
            p.category.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') === cleanSlug
        )
        .map(toPostSummary)
    : summaries
        .filter((p) => p.id !== post?.id)
        .slice(0, 6)
        .map(toPostSummary);

  const relevantTools =
    post && !post.id.startsWith('static-') ? await getRelevantToolsForPost(post, 3) : [];

  let structuredDataJson: string | null = null;
  if (foundCat) {
    structuredDataJson = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: `${foundCat} Tutorials & Guides | Aitoolhindi.online`,
          description: `सभी ${foundCat} से संबंधित हिंदी AI ट्यूटोरियल और गाइड्स पढ़ें।`,
          url: `${BASE_URL}/${cleanSlug}/`,
          inLanguage: 'hi',
          isPartOf: { '@id': `${BASE_URL}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
            { '@type': 'ListItem', position: 2, name: foundCat, item: `${BASE_URL}/${cleanSlug}/` },
          ],
        },
      ],
    }).replace(/</g, '\\u003c');
  } else if (post && !post.noIndex) {
    const pageUrl = `${BASE_URL}/${post.slug}/`;
    if (post.id.startsWith('static-')) {
      structuredDataJson = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: post.title,
            description: post.metaDescription || post.excerpt,
            url: pageUrl,
            inLanguage: 'hi',
            isPartOf: { '@id': `${BASE_URL}/#website` },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
              { '@type': 'ListItem', position: 2, name: post.title, item: pageUrl },
            ],
          },
        ],
      }).replace(/</g, '\\u003c');
    } else {
      const catSlug = post.category
        ? post.category.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
        : '';
      const publishedIso = new Date(post.createdAt || 1760659200000).toISOString();
      const modifiedIso = new Date(post.updatedAt || post.createdAt || 1760659200000).toISOString();
      const imageAbs = toAbsoluteHttpsUrl(post.image) || `${BASE_URL}/logo.png`;
      const faqs = extractFaqsFromPost(post);

      const graph: Record<string, unknown>[] = [
        {
          '@type': 'BlogPosting',
          mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
          headline: post.title,
          description: post.metaDescription || post.excerpt || post.title,
          image: [imageAbs],
          datePublished: publishedIso,
          dateModified: modifiedIso,
          author: {
            '@type': 'Person',
            name: post.author || 'Anwar',
            url: `${BASE_URL}/about-us/`,
          },
          publisher: {
            '@id': `${BASE_URL}/#organization`,
          },
          articleSection: post.category || 'AI Tutorials',
          inLanguage: 'hi',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
            ...(catSlug
              ? [
                  {
                    '@type': 'ListItem',
                    position: 2,
                    name: post.category,
                    item: `${BASE_URL}/${catSlug}/`,
                  },
                  { '@type': 'ListItem', position: 3, name: post.title, item: pageUrl },
                ]
              : [{ '@type': 'ListItem', position: 2, name: post.title, item: pageUrl }]),
          ],
        },
      ];

      if (faqs.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        });
      }

      structuredDataJson = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': graph,
      }).replace(/</g, '\\u003c');
    }
  }

  return (
    <>
      {structuredDataJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: structuredDataJson }}
        />
      )}
      <ArticleViewClient
        initialPost={post}
        initialMatchedCategory={foundCat}
        initialPosts={lightInitialPosts}
        categories={categories}
        cleanSlug={cleanSlug}
        relevantTools={relevantTools}
      />
    </>
  );
}
