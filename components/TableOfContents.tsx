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
    <div className="not-prose my-6 sm:my-7 bg-[#FAF6F0] rounded-2xl p-4 sm:p-6 transition-all">
      <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
        <div className="flex items-center gap-2">
          <List className="w-4 h-4 text-[#D95D14]" />
          <span className="font-bold text-[#171D2F] text-sm tracking-tight">
            In this guide
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#4B5565] hover:text-[#171D2F] px-2.5 py-1 rounded-lg bg-white transition-colors cursor-pointer"
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Hide Table of Contents' : 'Show Table of Contents'}
        >
          <span>{isOpen ? 'Hide' : 'Show'}</span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {isOpen && (
        <nav className="mt-3.5" aria-label="Table of Contents">
          <ul className="!space-y-1.5 !list-none !pl-0 !m-0">
            {items.map((item) => {
              const isH3 = item.level === 3;
              return (
                <li
                  key={item.id}
                  className={`${isH3 ? 'ml-4 text-xs' : 'text-[13px]'} font-normal !my-0`}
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
          </ul>
        </nav>
      )}
    </div>
  );
}
