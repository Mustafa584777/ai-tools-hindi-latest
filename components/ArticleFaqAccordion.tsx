'use client';

import { ChevronDown } from 'lucide-react';
import type { ParsedFaqItem } from '@/lib/faqParser';

export default function ArticleFaqAccordion({
  items,
  headingText = 'अक्सर पूछे जाने वाले सवाल (FAQs)',
  showHeading = false,
}: {
  items: ParsedFaqItem[];
  headingText?: string;
  showHeading?: boolean;
}) {
  if (!items || items.length === 0) return null;

  return (
    <section
      aria-label="Frequently Asked Questions"
      className="not-prose my-6 space-y-3"
      itemScope
      itemType="https://schema.org/FAQPage"
    >
      {showHeading && (
        <h2 className="text-2xl md:text-3xl font-medium text-black mb-4">
          {headingText}
        </h2>
      )}

      {items.map((item, idx) => (
        <details
          key={idx}
          open={idx === 0}
          className="article-faq-details group rounded-2xl border border-slate-200 bg-white open:border-orange-300 shadow-2xs transition-colors overflow-hidden"
          itemScope
          itemProp="mainEntity"
          itemType="https://schema.org/Question"
        >
          <summary className="list-none cursor-pointer px-4 sm:px-5 py-4 flex items-center justify-between gap-3 select-none hover:bg-orange-50/40 transition-colors focus-visible:outline-2 focus-visible:outline-orange-600">
            <h3
              itemProp="name"
              className="!m-0 text-sm sm:text-base font-bold text-black leading-snug text-left"
            >
              {item.question}
            </h3>
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-lg bg-slate-100 group-open:bg-orange-600 text-slate-700 group-open:text-white flex items-center justify-center shrink-0 transition-all"
            >
              <ChevronDown className="w-4 h-4 transition-transform duration-200 group-open:rotate-180" />
            </span>
          </summary>

          <div
            itemScope
            itemProp="acceptedAnswer"
            itemType="https://schema.org/Answer"
            className="px-4 sm:px-5 pb-4 pt-0 text-sm sm:text-[15px] text-slate-800 leading-relaxed"
          >
            <div
              itemProp="text"
              className="pt-3 border-t border-slate-100 [&>p]:!mb-2.5 [&>p:last-child]:!mb-0"
              dangerouslySetInnerHTML={{ __html: item.answerHtml }}
            />
          </div>
        </details>
      ))}
    </section>
  );
}
