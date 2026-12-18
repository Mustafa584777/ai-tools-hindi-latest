'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { AiTool } from '@/lib/types';
import ToolLogo from '@/components/ToolLogo';

interface ArticleToolsBoxProps {
  tool: AiTool;
}

export default function ArticleToolsBox({ tool }: ArticleToolsBoxProps) {
  if (!tool) return null;

  return (
    <aside
      aria-label={`${tool.name} AI Tool`}
      className="not-prose article-tool-card my-7 bg-[#FAF0E1] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <ToolLogo tool={tool} size="md" />

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/tools/${tool.slug}`}
              rel="nofollow"
              className="tool-title-link font-bold text-[#171D2F] text-base leading-tight"
            >
              {tool.name}
            </Link>
            <span className="text-xs text-[#64748B]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-medium text-[#4B5565]">{tool.category}</span>
            <span className="text-xs text-[#64748B]" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-semibold text-[#D95D14]">{tool.pricing}</span>
          </div>
          <p className="text-xs sm:text-sm text-[#333C4D] font-normal leading-snug line-clamp-2 !mb-0">
            {tool.tagline || tool.description}
          </p>
        </div>
      </div>

      <Link
        href={`/tools/${tool.slug}`}
        rel="nofollow"
        className="tool-cta-btn inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#171D2F] hover:bg-[#E8681C] !text-white font-bold text-xs rounded-xl whitespace-nowrap shrink-0 transition-colors no-underline"
      >
        <span>Check Tool</span>
        <ArrowUpRight className="w-3.5 h-3.5 text-white" />
      </Link>
    </aside>
  );
}
