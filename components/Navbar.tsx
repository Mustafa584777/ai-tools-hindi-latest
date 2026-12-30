'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, Home, Folder, Compass, ArrowUpRight, Wand2, Moon, Sun } from 'lucide-react';
import HindiTranslatorButton from '@/components/HindiTranslatorButton';

const BASE_CATEGORIES = ['AI Guides', 'Image Tutorials', 'Video Tutorials', 'ChatGPT Guides'];

interface NavbarProps {
  categories?: string[];
}

export default function Navbar({ categories: initialCategories }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };
    syncTheme();
    window.addEventListener('ath-theme-change', syncTheme);
    return () => window.removeEventListener('ath-theme-change', syncTheme);
  }, []);

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', nextDark);
    try {
      localStorage.setItem('ath_theme', nextDark ? 'dark' : 'light');
    } catch {}
    setIsDark(nextDark);
    window.dispatchEvent(new Event('ath-theme-change'));
  };

  const categories = useMemo(
    () =>
      initialCategories && initialCategories.length > 0
        ? Array.from(new Set([...BASE_CATEGORIES, ...initialCategories]))
        : BASE_CATEGORIES,
    [initialCategories]
  );

  return (
    <header className="site-header sticky top-0 z-50 bg-white/95 backdrop-blur-md text-[#171D2F] shadow-[0_1px_12px_rgba(23,29,47,0.06)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-8 h-8 relative rounded-[4px] overflow-hidden bg-[#FAF0E1] shrink-0">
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
          <span className="font-bold text-base sm:text-lg tracking-tight text-[#171D2F] dark:text-slate-100">
            AI Tool Hindi
          </span>
        </Link>

        {/* Zone 2: Clean Desktop Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#333C4D] dark:text-slate-300">
          <Link href="/" className="hover:text-[#E8681C] transition-colors whitespace-nowrap shrink-0">
            Home
          </Link>
          <Link
            href="/free-tools"
            className="hover:text-[#E8681C] transition-colors whitespace-nowrap shrink-0"
          >
            Free Tools
          </Link>
          <Link
            href="/tools"
            className="hover:text-[#E8681C] transition-colors whitespace-nowrap shrink-0"
          >
            AI Directory
          </Link>
          <Link
            href="/prompts"
            className="hover:text-[#E8681C] transition-colors whitespace-nowrap shrink-0"
          >
            Prompts
          </Link>
          <Link
            href="/about-us"
            className="hover:text-[#E8681C] transition-colors whitespace-nowrap shrink-0"
          >
            About
          </Link>
        </nav>

        {/* Zone 3: Hindi Translate + Theme Toggle + Single Primary Action + Mobile Hamburger */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <HindiTranslatorButton />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className="p-2 rounded-xl text-[#333C4D] hover:bg-[#FAF0E1] hover:text-[#E8681C] dark:text-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-[18px] h-[18px] text-[#F59E0B]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-[#171D2F] hover:bg-[#FAF0E1] dark:text-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link
            href="/free-prompt-generator-online"
            className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#E8681C] rounded-[4px] hover:bg-[#D45A12] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Prompt Generator</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white dark:bg-[#171E31] text-[#171D2F] dark:text-slate-100 px-5 py-4 space-y-1.5 shadow-[0_12px_28px_rgba(23,29,47,0.12)] max-h-[75vh] overflow-y-auto">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#171D2F] hover:bg-[#FAF0E1] transition-colors"
          >
            <Home className="w-4 h-4 text-[#D95D14]" />
            <span>Home</span>
          </Link>

          <Link
            href="/tools"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#171D2F] hover:bg-[#FAF0E1] transition-colors"
          >
            <Compass className="w-4 h-4 text-[#D95D14]" />
            <span>AI Tools Directory</span>
          </Link>

          <Link
            href="/prompts"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#171D2F] hover:bg-[#FAF0E1] transition-colors"
          >
            <Wand2 className="w-4 h-4 text-[#D95D14]" />
            <span>AI Prompts Hub</span>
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
