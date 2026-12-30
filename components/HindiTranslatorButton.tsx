'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { Languages, Loader2 } from 'lucide-react';

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'SVG',
  'PATH',
  'PRE',
  'CODE',
  'TEXTAREA',
  'INPUT',
  'SELECT',
  'OPTION',
  'KBD',
  'SAMP',
]);

const SKIP_SELECTOR = [
  '[data-no-translate="true"]',
  '[data-prompt-box="true"] pre',
  '[data-prompt-box="true"] code',
  '.ath-copy-prompt-btn',
  'header',
].join(',');

const BATCH_SIZE = 32;

function shouldTranslateText(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return false;
  // Skip pure numbers, symbols, URLs, emails
  if (/^[\d\s.,:/|₹$€%+\-–—()[\]#@!?*]+$/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  if (/^[\w.-]+@[\w.-]+\.\w+$/.test(trimmed)) return false;
  // Must contain at least some Latin letters (if purely Devanagari already, skip API call)
  if (!/[a-zA-Z]{2,}/.test(trimmed)) return false;
  return true;
}

function collectTranslatableNodes(root: HTMLElement): Text[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
      if (parent.closest(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
      const val = node.nodeValue || '';
      if (!shouldTranslateText(val)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let current = walker.nextNode();
  while (current) {
    nodes.push(current as Text);
    current = walker.nextNode();
  }
  return nodes;
}

export default function HindiTranslatorButton() {
  const pathname = usePathname();
  const [translatedPath, setTranslatedPath] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isHindi = translatedPath === (pathname || '/');
  const originalsRef = useRef<Map<Text, string>>(new Map());
  const cacheKey = `ath_hi_cache_v1:${pathname || '/'}`;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Only clear stored originals when navigating to a different route
  useEffect(() => {
    originalsRef.current = new Map();
    document.documentElement.lang = 'en';
  }, [pathname]);

  const restoreOriginal = useCallback(() => {
    originalsRef.current.forEach((origText, node) => {
      if (node.isConnected) {
        node.nodeValue = origText;
      }
    });
    document.documentElement.lang = 'en';
    setTranslatedPath(null);
  }, []);

  const handleToggle = useCallback(async () => {
    if (isLoading) return;

    if (isHindi) {
      restoreOriginal();
      return;
    }

    const activePath = pathname || '/';
    const root = document.querySelector('main') || document.body;
    const nodes = collectTranslatableNodes(root);
    if (nodes.length === 0) {
      showToast('Is page par translate karne layak text nahi hai.');
      return;
    }

    // Store exact original strings for instant reversible toggle
    const nextOriginals = new Map<Text, string>();
    const rawStrings: string[] = [];
    for (const node of nodes) {
      const orig = originalsRef.current.get(node) ?? (node.nodeValue || '');
      nextOriginals.set(node, orig);
      rawStrings.push(orig);
    }
    originalsRef.current = nextOriginals;

    // Preserve leading/trailing whitespace around each node
    const trimmedInputs = rawStrings.map((s) => s.trim());

    // Check sessionStorage cache first for instant repeat toggle
    let cachedMap: Record<string, string> = {};
    try {
      const saved = sessionStorage.getItem(cacheKey);
      if (saved) cachedMap = JSON.parse(saved);
    } catch {}

    const uniqueUncached: string[] = [];
    const uniqueSet = new Set<string>();

    trimmedInputs.forEach((str) => {
      if (!cachedMap[str] && !uniqueSet.has(str)) {
        uniqueSet.add(str);
        uniqueUncached.push(str);
      }
    });

    if (uniqueUncached.length === 0) {
      nodes.forEach((node, idx) => {
        const orig = rawStrings[idx];
        const lead = orig.match(/^\s*/)?.[0] || '';
        const trail = orig.match(/\s*$/)?.[0] || '';
        const translated = cachedMap[trimmedInputs[idx]];
        if (translated) node.nodeValue = `${lead}${translated}${trail}`;
      });
      document.documentElement.lang = 'hi';
      setTranslatedPath(activePath);
      return;
    }

    setIsLoading(true);
    try {
      const batches: string[][] = [];
      for (let i = 0; i < uniqueUncached.length; i += BATCH_SIZE) {
        batches.push(uniqueUncached.slice(i, i + BATCH_SIZE));
      }

      // Process up to 2 batches concurrently for speed without overloading
      for (let i = 0; i < batches.length; i += 2) {
        const chunk = batches.slice(i, i + 2);
        const results = await Promise.all(
          chunk.map(async (batch) => {
            const res = await fetch('/api/translate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ texts: batch }),
            });
            if (!res.ok) {
              const errData = await res.json().catch(() => ({}));
              throw new Error(errData?.error || 'Translation failed.');
            }
            const data = await res.json();
            return { batch, translations: data.translations as string[] };
          })
        );

        for (const { batch, translations } of results) {
          batch.forEach((origKey, idx) => {
            const translated = translations?.[idx];
            if (typeof translated === 'string' && translated.trim()) {
              cachedMap[origKey] = translated.trim();
            }
          });
        }
      }

      try {
        sessionStorage.setItem(cacheKey, JSON.stringify(cachedMap));
      } catch {}

      nodes.forEach((node, idx) => {
        if (!node.isConnected) return;
        const orig = rawStrings[idx];
        const lead = orig.match(/^\s*/)?.[0] || '';
        const trail = orig.match(/\s*$/)?.[0] || '';
        const translated = cachedMap[trimmedInputs[idx]];
        if (translated) {
          node.nodeValue = `${lead}${translated}${trail}`;
        }
      });

      document.documentElement.lang = 'hi';
      setTranslatedPath(activePath);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Hindi translation abhi available nahi hai. Kripya thodi der baad try karein.';
      showToast(msg);
    } finally {
      setIsLoading(false);
    }
  }, [isHindi, isLoading, pathname, cacheKey, restoreOriginal, showToast]);

  return (
    <div className="relative" data-no-translate="true">
      <button
        type="button"
        onClick={handleToggle}
        disabled={isLoading}
        aria-label={isHindi ? 'Switch back to original language' : 'Translate page to natural Hindi'}
        aria-pressed={isHindi}
        title={isHindi ? 'Original text dikhayein' : 'Hindi mein padhein'}
        className={`inline-flex items-center gap-1 px-2 py-2 rounded-[4px] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
          isHindi
            ? 'bg-[#E8681C] text-white shadow-[0_2px_8px_rgba(232,104,28,0.28)]'
            : 'text-[#333C4D] hover:bg-[#FAF0E1] hover:text-[#E8681C] dark:text-slate-200 dark:hover:bg-white/10'
        }`}
      >
        {isLoading ? (
          <Loader2 className="w-[17px] h-[17px] animate-spin" />
        ) : (
          <Languages className="w-[17px] h-[17px]" />
        )}
        <span className="hidden sm:inline leading-none">{isHindi ? 'EN' : 'हिं'}</span>
      </button>

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-[80] max-w-xs rounded-[4px] bg-[#171D2F] text-white px-4 py-2.5 text-xs font-medium shadow-[0_8px_24px_rgba(23,29,47,0.24)]"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
