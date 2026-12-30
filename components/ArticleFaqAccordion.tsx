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
          className="article-faq-details group rounded-[4px] bg-white open:bg-[#FAF6F0] shadow-[0_2px_12px_rgba(23,29,47,0.06)] open:shadow-[0_6px_22px_rgba(23,29,47,0.09)] transition-all overflow-hidden"
          itemScope
          itemProp="mainEntity"
          itemType="https://schema.org/Question"
        >
          <summary className="list-none cursor-pointer px-4 sm:px-5 py-4 flex items-center justify-between gap-3 select-none hover:bg-[#FAF6F0]/70 transition-colors focus-visible:outline-2 focus-visible:outline-orange-600">
            <h3
              itemProp="name"
              className="!m-0 text-sm sm:text-base font-bold text-[#171D2F] leading-snug text-left"
            >
              {item.question}
            </h3>
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-[4px] bg-[#FAF0E1] group-open:bg-[#E8681C] text-[#333C4D] group-open:text-white flex items-center justify-center shrink-0 transition-all"
            >
              <ChevronDown className="w-4 h-4 transition-transform duration-200 group-open:rotate-180" />
            </span>
          </summary>

          <div
            itemScope
            itemProp="acceptedAnswer"
            itemType="https://schema.org/Answer"
            className="px-4 sm:px-5 pb-4 pt-0 text-sm sm:text-[15px] text-[#333C4D] leading-relaxed"
          >
            <div
              itemProp="text"
              className="pt-1 [&>p]:!mb-2.5 [&>p:last-child]:!mb-0"
              dangerouslySetInnerHTML={{ __html: item.answerHtml }}
            />
          </div>
        </details>
      ))}
    </section>
  );
}
