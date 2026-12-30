'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, List } from 'lucide-react';
import { TocItem } from '@/lib/utils';

export default function TableOfContents({ items }: { items: TocItem[] }) {
  const [isOpen, setIsOpen] = useState(true);

  if (!items || items.length < 2) return null;

  const scrollToHeading = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (typeof window !== 'undefined' && window.history?.pushState) {
        window.history.pushState(null, '', `#${id}`);
      }
    }
  };

  return (
    <div className="toc-box not-prose my-5 sm:my-6 bg-[#FAF6F0] rounded-[4px] shadow-[0_2px_12px_rgba(23,29,47,0.05)] p-4 sm:p-5 transition-all">
      <div className="flex items-center justify-between pb-2.5">
        <div className="flex items-center gap-2">
          <List className="w-3.5 h-3.5 text-[#D95D14]" />
          <span className="font-bold text-[#171D2F] text-xs sm:text-[13px] tracking-tight">
            In this guide
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="toc-toggle inline-flex items-center gap-1 text-[11px] font-semibold text-[#4B5565] hover:text-[#171D2F] px-2.5 py-1 rounded-[4px] bg-white shadow-[0_1px_4px_rgba(23,29,47,0.06)] transition-colors cursor-pointer"
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Hide Table of Contents' : 'Show Table of Contents'}
        >
          <span>{isOpen ? 'Hide' : 'Show'}</span>
          {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {isOpen && (
        <nav className="mt-3" aria-label="Table of Contents">
          <ol className="toc-list !list-decimal !pl-5 !m-0 space-y-1">
            {items.map((item) => {
              const isH3 = item.level === 3;
              return (
                <li
                  key={item.id}
                  className={`${
                    isH3 ? 'ml-3 text-[11px] leading-snug' : 'text-[12px] leading-snug'
                  } font-normal !my-0 marker:text-[#D95D14] marker:font-semibold marker:text-[11px]`}
                >
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => scrollToHeading(item.id, e)}
                    className="block text-[#333C4D] hover:text-[#D95D14] transition-colors py-0.5 !no-underline"
                  >
                    {item.text}
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      )}
    </div>
  );
}
