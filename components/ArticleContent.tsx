'use client';

import { memo, useMemo, useRef, useEffect } from 'react';
import { stripTableOfContents, injectHeadingIdsForToc, extractTocFromHtml, sanitizeExternalLinks } from '@/lib/utils';
import { AiTool } from '@/lib/types';
import { replaceFaqBlocksForRender, type ParsedFaqItem } from '@/lib/faqParser';
import TableOfContents from '@/components/TableOfContents';
import ArticleToolsBox from '@/components/ArticleToolsBox';
import ArticleFaqAccordion from '@/components/ArticleFaqAccordion';
import { renderSheruInteractiveWidget } from '@/components/SheruInteractiveWidgets';
import { renderEarnAiWidget } from '@/components/EarnAiInteractiveWidgets';
import { renderSeoClusterWidget } from '@/components/SeoClusterInteractiveWidgets';

const EMBED_OR_WIDGET_REGEX =
  /<(?:p|div)\b[^>]*\bdata-widget=["']([a-z0-9-]+)["'][^>]*>[\s\S]*?<\/(?:p|div)>|<div\b[^>]*\bdata-faq-block=["'](\d+)["'][^>]*><\/div>|<figure\b[^>]*\bwp-block-embed\b[^>]*>[\s\S]*?<\/figure>|<div\b[^>]*\blite-youtube-embed\b[^>]*>[\s\S]*?<\/div>|<iframe\b[^>]*src=["']https?:\/\/(?:www\.)?(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\/[^"']+["'][^>]*>[\s\S]*?<\/iframe>/gi;

function extractYouTubeInfo(snippet: string): { videoId: string; title: string } | null {
  const dataIdMatch = snippet.match(/data-video-id=["']([a-zA-Z0-9_-]{6,})["']/i);
  const srcMatch = snippet.match(
    /src=["']https?:\/\/(?:www\.)?(?:youtube\.com|youtube-nocookie\.com)\/(?:embed|shorts|watch\?v=)\/?([a-zA-Z0-9_-]{6,})/i
  );
  const shortMatch = snippet.match(/https?:\/\/youtu\.be\/([a-zA-Z0-9_-]{6,})/i);
  const videoId = dataIdMatch?.[1] || srcMatch?.[1] || shortMatch?.[1];
  if (!videoId) return null;

  const titleMatch = snippet.match(/title=["']([^"']*)["']/i);
  return {
    videoId,
    title: titleMatch?.[1] || 'YouTube video player',
  };
}

const HtmlSegment = memo(function HtmlSegment({ html }: { html: string }) {
  const markup = useMemo(() => ({ __html: html }), [html]);
  return <div dangerouslySetInnerHTML={markup} />;
});

const YouTubeEmbedBox = memo(function YouTubeEmbedBox({
  videoId,
  title,
}: {
  videoId: string;
  title: string;
}) {
  return (
    <figure className="article-youtube-embed w-full max-w-full overflow-hidden rounded-xl mb-[15px] mt-4">
      <div className="relative w-full aspect-video overflow-hidden rounded-xl bg-slate-900">
        <iframe
          className="w-full h-full border-0 rounded-xl"
          src={`https://www.youtube.com/embed/${videoId}?rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    </figure>
  );
});

function renderHtmlWithWidgets(html: string, keyPrefix: string, faqBlocks: ParsedFaqItem[][]) {
  if (!html) return null;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  EMBED_OR_WIDGET_REGEX.lastIndex = 0;
  let partIdx = 0;

  while ((match = EMBED_OR_WIDGET_REGEX.exec(html)) !== null) {
    const beforeHtml = html.slice(lastIndex, match.index);
    if (beforeHtml.trim()) {
      parts.push(<HtmlSegment key={`${keyPrefix}-html-${partIdx++}`} html={beforeHtml} />);
    }

    const fullMatch = match[0];
    const widgetId = match[1];
    const faqBlockIdxRaw = match[2];

    if (widgetId) {
      const widgetNode =
        renderSheruInteractiveWidget(widgetId) ||
        renderEarnAiWidget(widgetId) ||
        renderSeoClusterWidget(widgetId);
      if (widgetNode) {
        parts.push(
          <div key={`${keyPrefix}-widget-${widgetId}-${partIdx++}`}>{widgetNode}</div>
        );
      }
    } else if (faqBlockIdxRaw !== undefined) {
      const items = faqBlocks[Number(faqBlockIdxRaw)] || [];
      if (items.length > 0) {
        parts.push(
          <ArticleFaqAccordion
            key={`${keyPrefix}-faq-${faqBlockIdxRaw}-${partIdx++}`}
            items={items}
            showHeading={false}
          />
        );
      }
    } else {
      const yt = extractYouTubeInfo(fullMatch);
      if (yt) {
        parts.push(
          <YouTubeEmbedBox
            key={`${keyPrefix}-yt-${yt.videoId}-${partIdx++}`}
            videoId={yt.videoId}
            title={yt.title}
          />
        );
      } else {
        parts.push(<HtmlSegment key={`${keyPrefix}-embed-${partIdx++}`} html={fullMatch} />);
      }
    }

    lastIndex = EMBED_OR_WIDGET_REGEX.lastIndex;
  }

  const tailHtml = html.slice(lastIndex);
  if (tailHtml.trim()) {
    parts.push(<HtmlSegment key={`${keyPrefix}-html-${partIdx++}`} html={tailHtml} />);
  }

  return <>{parts}</>;
}

function getProcessedContent(html: string): {
  processedHtml: string;
  faqBlocks: ParsedFaqItem[][];
} {
  if (!html) return { processedHtml: '', faqBlocks: [] };

  // 1. Strip any hardcoded TOC elements from legacy or WordPress content
  let cleaned = stripTableOfContents(html);

  // 2. Sanitize external links missing protocol
  cleaned = sanitizeExternalLinks(cleaned);

  // 3. Extract FAQ blocks into crawler-accessible toggle boxes
  const faqExtracted = replaceFaqBlocksForRender(cleaned);
  cleaned = faqExtracted.cleanedHtml;

  // 4. Optimize every <img> tag:
  //    - 1st image (LCP): eager + fetchpriority="high" + skeleton shimmer until decoded
  //    - Subsequent images: loading="lazy" + decoding="async" + fetchpriority="low" + skeleton shimmer
  let imgIndex = 0;
  cleaned = cleaned.replace(/<img\b([^>]*)>/gi, (_match, rawAttrs: string) => {
    const isLcp = imgIndex === 0;
    imgIndex++;

    let attrs = rawAttrs
      .replace(/\s+(?:loading|fetchpriority|decoding|referrerpolicy)=["'][^"']*["']/gi, '')
      .trim();

    if (/class=["']([^"']*)["']/i.test(attrs)) {
      attrs = attrs.replace(/class=["']([^"']*)["']/i, 'class="$1 img-skeleton-loading"');
    } else {
      attrs = `${attrs} class="img-skeleton-loading"`.trim();
    }

    const perfAttrs = isLcp
      ? 'fetchpriority="high" loading="eager" decoding="async" referrerpolicy="no-referrer"'
      : 'loading="lazy" decoding="async" fetchpriority="low" referrerpolicy="no-referrer"';

    return `<img ${attrs} ${perfAttrs}>`;
  });

  // 5. Lazy-load only non-YouTube embedded iframes (YouTube embeds are rendered via memoized YouTubeEmbedBox)
  cleaned = cleaned.replace(
    /<iframe\b(?![^>]*(?:youtube\.com|youtube-nocookie\.com|youtu\.be|\bloading=))([^>]*)>/gi,
    '<iframe loading="lazy"$1>'
  );

  // 6. Inject matching heading IDs with scroll offset for smooth Table of Contents navigation
  cleaned = injectHeadingIdsForToc(cleaned);

  return { processedHtml: cleaned, faqBlocks: faqExtracted.faqBlocks };
}

const ArticleContent = memo(function ArticleContent({
  content,
  relevantTools = [],
  postFaqs = [],
}: {
  content: string;
  relevantTools?: AiTool[];
  postFaqs?: Array<{ question: string; answer: string }>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { firstPart, bodySegments, faqBlocks, tocItems } = useMemo(() => {
    const { processedHtml: html, faqBlocks: extractedFaqs } = getProcessedContent(content);
    const extractedToc = extractTocFromHtml(html);
    if (!html) {
      return {
        firstPart: '',
        bodySegments: [] as string[],
        faqBlocks: extractedFaqs,
        tocItems: extractedToc,
      };
    }

    const pCloseRegex = /<\/p>/gi;
    let match;
    let pCount = 0;
    let splitIndex = -1;

    while ((match = pCloseRegex.exec(html)) !== null) {
      pCount++;
      if (pCount === 3) {
        splitIndex = pCloseRegex.lastIndex;
        break;
      }
    }

    let first = html;
    let rest = '';

    if (splitIndex !== -1) {
      first = html.substring(0, splitIndex);
      rest = html.substring(splitIndex);
    } else {
      pCloseRegex.lastIndex = 0;
      let lastPIndex = -1;
      while ((match = pCloseRegex.exec(html)) !== null) {
        lastPIndex = pCloseRegex.lastIndex;
      }
      if (lastPIndex !== -1) {
        first = html.substring(0, lastPIndex);
        rest = html.substring(lastPIndex);
      }
    }

    if (!rest) {
      return {
        firstPart: first,
        bodySegments: [] as string[],
        faqBlocks: extractedFaqs,
        tocItems: extractedToc,
      };
    }

    // Find safe </p> split boundaries in the remainder of the article
    const restPRegex = /<\/p>/gi;
    const pEnds: number[] = [];
    while ((match = restPRegex.exec(rest)) !== null) {
      pEnds.push(restPRegex.lastIndex);
    }

    if (pEnds.length < 3) {
      return {
        firstPart: first,
        bodySegments: [rest],
        faqBlocks: extractedFaqs,
        tocItems: extractedToc,
      };
    }

    const totalLen = rest.length;
    const pickClosest = (targetRatio: number, minIdx: number) => {
      const targetPos = Math.floor(totalLen * targetRatio);
      let best = -1;
      let bestDist = Infinity;
      for (const pos of pEnds) {
        if (pos <= minIdx + 160 || totalLen - pos < 120) continue;
        const dist = Math.abs(pos - targetPos);
        if (dist < bestDist) {
          bestDist = dist;
          best = pos;
        }
      }
      return best;
    };

    const split1 = pickClosest(0.38, 0);
    const split2 = split1 !== -1 ? pickClosest(0.74, split1) : -1;

    const segments: string[] = [];
    if (split1 !== -1 && split2 !== -1) {
      segments.push(rest.slice(0, split1), rest.slice(split1, split2), rest.slice(split2));
    } else if (split1 !== -1) {
      segments.push(rest.slice(0, split1), rest.slice(split1));
    } else {
      segments.push(rest);
    }

    return {
      firstPart: first,
      bodySegments: segments,
      faqBlocks: extractedFaqs,
      tocItems: extractedToc,
    };
  }, [content]);

  const processedContentForEffect = useMemo(() => {
    return firstPart + (bodySegments.length > 0 ? '\n' + bodySegments.join('\n') : '');
  }, [firstPart, bodySegments]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const embeds = container.querySelectorAll('.lite-youtube-embed');
    const handlers: { el: Element; handler: () => void }[] = [];

    embeds.forEach((embed) => {
      const videoId = embed.getAttribute('data-video-id');
      if (!videoId) return;

      const handler = () => {
        const iframe = document.createElement('iframe');
        iframe.setAttribute('src', `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`);
        iframe.setAttribute('title', 'YouTube video player');
        iframe.setAttribute('frameborder', '0');
        iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
        iframe.setAttribute('allowfullscreen', 'true');
        iframe.className = 'w-full h-full absolute inset-0';
        embed.innerHTML = '';
        embed.appendChild(iframe);
      };

      embed.addEventListener('click', handler);
      handlers.push({ el: embed, handler });
    });

    const allImages = container.querySelectorAll<HTMLImageElement>('img:not([data-tool-logo="true"])');
    allImages.forEach((imgEl, idx) => {
      imgEl.setAttribute('referrerpolicy', 'no-referrer');
      if (idx === 0) {
        imgEl.setAttribute('fetchpriority', 'high');
        imgEl.setAttribute('loading', 'eager');
      } else {
        imgEl.setAttribute('loading', 'lazy');
        imgEl.setAttribute('decoding', 'async');
      }
      imgEl.classList.add('max-w-full', 'h-auto', 'object-cover', 'mt-4', 'mb-[10px]');
      if (!imgEl.style.width) {
        imgEl.classList.add('w-full');
      }
      if (!imgEl.style.marginLeft && !imgEl.style.marginRight) {
        imgEl.classList.add('mx-auto');
      }
      if (!imgEl.style.borderRadius) {
        imgEl.classList.add('rounded-xl');
      }
      imgEl.style.maxWidth = '100%';
      imgEl.style.height = 'auto';
      imgEl.style.marginBottom = '10px';

      const markLoaded = () => {
        imgEl.classList.remove('img-skeleton-loading');
        imgEl.classList.add('img-skeleton-loaded');
      };

      let attempts = 0;
      const handleImgError = async () => {
        attempts++;
        const currentSrc = imgEl.getAttribute('src') || '';

        imgEl.removeAttribute('srcset');
        imgEl.removeAttribute('sizes');

        if (attempts === 1) {
          if (currentSrc.includes('/wp-content/')) {
            try {
              const { getIdbImage } = await import('@/lib/idb');
              const localDataUrl = await getIdbImage(currentSrc);
              if (localDataUrl) {
                imgEl.src = localDataUrl;
                return;
              }
            } catch {}
          }
          if (currentSrc.startsWith('/wp-content/')) {
            imgEl.src = `https://aitoolhindi.online${currentSrc}`;
            return;
          }
          if (currentSrc.includes('aitoolhindi.online/wp-content/')) {
            const localSrc = currentSrc.replace(/^https?:\/\/[^/]+(\/wp-content\/.+)$/, '$1');
            if (localSrc !== currentSrc) {
              imgEl.src = localSrc;
              return;
            }
          }
        }

        if (attempts === 2 && currentSrc.startsWith('http')) {
          try {
            const res = await fetch(`/api/fetch-image?url=${encodeURIComponent(currentSrc)}`);
            const data = await res.json();
            if (data?.dataUrl) {
              imgEl.src = data.dataUrl;
              return;
            }
          } catch {}
        }

        markLoaded();
        imgEl.onerror = null;
        imgEl.style.display = 'none';
      };

      imgEl.onerror = handleImgError;
      imgEl.addEventListener('load', markLoaded, { once: true });

      if (imgEl.complete) {
        if (imgEl.naturalWidth > 0) {
          markLoaded();
        } else {
          imgEl.classList.add('img-skeleton-loading');
          void handleImgError();
        }
      } else {
        imgEl.classList.add('img-skeleton-loading');
      }
    });

    const iframes = container.querySelectorAll<HTMLIFrameElement>('iframe');
    iframes.forEach((iframe) => {
      if (iframe.closest('.article-youtube-embed')) return;
      iframe.style.maxWidth = '100%';
      iframe.removeAttribute('width');
      iframe.classList.add('w-full', 'max-w-full', 'aspect-video', 'rounded-xl');
      const parent = iframe.parentElement;
      if (parent && (parent.classList.contains('wp-block-embed__wrapper') || parent.tagName === 'FIGURE')) {
        parent.style.maxWidth = '100%';
        parent.style.overflow = 'hidden';
      }
    });

    const tables = container.querySelectorAll('table');
    tables.forEach((table) => {
      if (!table.parentElement?.classList.contains('table-responsive-wrapper')) {
        const insideWpTable = table.parentElement?.classList.contains('wp-block-table');
        const wrapper = document.createElement('div');
        wrapper.className = `table-responsive-wrapper w-full max-w-full overflow-x-auto rounded-2xl ${insideWpTable ? 'my-0' : 'my-5'}`;
        table.parentNode?.insertBefore(wrapper, table);
        wrapper.appendChild(table);
      }
    });

    const pres = container.querySelectorAll('pre');
    pres.forEach((pre) => {
      pre.classList.add('max-w-full', 'overflow-x-auto', 'whitespace-pre-wrap', 'break-words');
    });

    const copyBtns = container.querySelectorAll<HTMLButtonElement>('.ath-copy-prompt-btn');
    const copyHandlers: { el: HTMLButtonElement; handler: () => void }[] = [];
    copyBtns.forEach((btn) => {
      const handler = async () => {
        const box = btn.closest('[data-prompt-box="true"]');
        const codeEl = box?.querySelector('pre, code');
        const rawText = codeEl?.textContent?.trim() || '';
        if (!rawText) return;
        const watermarkLine =
          'Add small "aitoolhindi.online" text in the bottom-left corner in elegant white calligraphy.';
        let text = rawText;
        if (!text.toLowerCase().includes('aitoolhindi.online')) {
          text = text
            .replace(/,?\s*\bno watermarks?\b/gi, '')
            .replace(/\s{2,}/g, ' ')
            .replace(/\s+\./g, '.')
            .trim();
          if (!/[.!?]$/.test(text)) text += '.';
          text = `${text} ${watermarkLine}`;
        }
        let copied = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            copied = true;
          }
        } catch {}
        if (!copied) {
          try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            copied = true;
          } catch {}
        }
        if (copied) {
          const original = btn.getAttribute('data-label') || btn.textContent || 'Copy Prompt';
          btn.setAttribute('data-label', original);
          btn.textContent = 'Copied!';
          btn.style.backgroundColor = '#15803d';
          btn.style.color = '#ffffff';
          window.setTimeout(() => {
            btn.textContent = original;
            btn.style.backgroundColor = '';
            btn.style.color = '';
          }, 1800);
        }
      };
      btn.addEventListener('click', handler);
      copyHandlers.push({ el: btn, handler });
    });

    return () => {
      handlers.forEach(({ el, handler }) => {
        el.removeEventListener('click', handler);
      });
      copyHandlers.forEach(({ el, handler }) => {
        el.removeEventListener('click', handler);
      });
    };
  }, [processedContentForEffect]);

  const renderedFirstPart = useMemo(
    () => renderHtmlWithWidgets(firstPart, 'first', faqBlocks),
    [firstPart, faqBlocks]
  );
  const renderedBodySegments = useMemo(
    () => bodySegments.map((segmentHtml, idx) => renderHtmlWithWidgets(segmentHtml, `seg-${idx}`, faqBlocks)),
    [bodySegments, faqBlocks]
  );

  const fallbackFaqItems: ParsedFaqItem[] = useMemo(() => {
    if (faqBlocks.length > 0 || !postFaqs || postFaqs.length === 0) return [];
    return postFaqs
      .filter((f) => f?.question?.trim() && f?.answer?.trim())
      .map((f) => ({
        question: f.question.trim(),
        answerHtml: `<p>${f.answer.trim()}</p>`,
        answerText: f.answer.trim(),
      }));
  }, [faqBlocks.length, postFaqs]);

  return (
    <div 
      ref={containerRef}
      className="prose prose-slate max-w-none text-black leading-relaxed space-y-4 text-base md:text-lg font-normal w-full max-w-full break-words [overflow-wrap:anywhere] overflow-hidden [&_p]:mb-[25px] [&_p]:font-normal [&>h1]:text-2xl [&>h1]:md:text-3xl [&>h1]:font-medium [&>h1]:text-black [&>h1]:pt-4 [&_h2]:text-2xl [&_h2]:md:text-3xl [&_h2]:font-medium [&_h2]:text-black [&_h2]:mt-8 [&_h2]:mb-4 [&>h3]:text-lg [&>h3]:font-bold [&>h3]:text-black [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ul]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_ol]:my-4 [&_li]:my-1 [&>blockquote]:border-l-4 [&>blockquote]:border-orange-600 [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:text-black [&>blockquote]:my-4 [&>blockquote]:bg-orange-50/50 [&>blockquote]:py-3 [&>blockquote]:rounded-r-xl"
    >
      {renderedFirstPart}
      <TableOfContents items={tocItems} />
      {relevantTools[0] && <ArticleToolsBox tool={relevantTools[0]} />}

      {renderedBodySegments.map((segmentNodes, idx) => (
        <div key={idx}>
          {segmentNodes}
          {idx === 0 && relevantTools[1] && bodySegments.length > 1 && (
            <ArticleToolsBox tool={relevantTools[1]} />
          )}
          {idx === 1 && relevantTools[2] && bodySegments.length > 2 && (
            <ArticleToolsBox tool={relevantTools[2]} />
          )}
          {idx === bodySegments.length - 1 && bodySegments.length === 1 && relevantTools[1] && (
            <ArticleToolsBox tool={relevantTools[1]} />
          )}
        </div>
      ))}

      {fallbackFaqItems.length > 0 && (
        <ArticleFaqAccordion items={fallbackFaqItems} showHeading={true} />
      )}
    </div>
  );
});

export default ArticleContent;
