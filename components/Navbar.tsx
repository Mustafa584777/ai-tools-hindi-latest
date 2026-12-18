'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, Home, Folder, Compass, ArrowUpRight, Wand2 } from 'lucide-react';

const BASE_CATEGORIES = ['AI Guides', 'Image Tutorials', 'Video Tutorials', 'ChatGPT Guides'];

interface NavbarProps {
  categories?: string[];
}

export default function Navbar({ categories: initialCategories }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const categories = useMemo(
    () =>
      initialCategories && initialCategories.length > 0
        ? Array.from(new Set([...BASE_CATEGORIES, ...initialCategories]))
        : BASE_CATEGORIES,
    [initialCategories]
  );

  return (
    <header className="sticky top-0 z-50 bg-[#E8681C] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-8 h-8 relative rounded-lg overflow-hidden bg-white/15 shrink-0">
            <Image
              src="/logo.png"
              alt="AI Tool Hindi Logo"
              fill
              sizes="32px"
              loading="eager"
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="font-bold text-base sm:text-lg tracking-tight text-white">
            AI Tool Hindi
          </span>
        </Link>

        {/* Zone 2: Clean Desktop Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-white/90">
          <Link href="/" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Home
          </Link>
          <Link
            href="/free-tools"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Free Tools
          </Link>
          <Link
            href="/tools"
            rel="nofollow"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            AI Directory
          </Link>
          <Link
            href="/about-us"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            About
          </Link>
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Hamburger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-white hover:bg-white/15 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link
            href="/free-prompt-generator-online"
            className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#171D2F] bg-white rounded-xl hover:bg-[#FAF0E1] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Prompt Generator</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#E8681C]" />
          </Link>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white text-[#171D2F] border-b border-black/[0.08] px-5 py-4 space-y-1.5 shadow-xl max-h-[75vh] overflow-y-auto">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#171D2F] hover:bg-[#FAF0E1] transition-colors"
          >
            <Home className="w-4 h-4 text-[#D95D14]" />
            <span>Home</span>
          </Link>

          <Link
            href="/free-tools"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#D95D14] hover:bg-[#FAF0E1] transition-colors"
          >
            <Wand2 className="w-4 h-4 text-[#D95D14]" />
            <span>Free AI Tools Suite</span>
          </Link>

          <Link
            href="/tools"
            rel="nofollow"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#171D2F] hover:bg-[#FAF0E1] transition-colors"
          >
            <Compass className="w-4 h-4 text-[#D95D14]" />
            <span>AI Tools Directory</span>
          </Link>

          <div className="pt-3 pb-1 px-3.5 text-[11px] font-bold uppercase tracking-widest text-[#64748B]">
            Categories
          </div>

          {categories.map((cat) => {
            const catSlug = cat.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
            return (
              <Link
                key={cat}
                href={`/${catSlug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-[#333C4D] hover:bg-[#FAF0E1] hover:text-[#171D2F] transition-colors"
              >
                <Folder className="w-4 h-4 text-[#D95D14] shrink-0" />
                <span>{cat}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
