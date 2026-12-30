'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';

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

const FIRST_BATCH_SIZE = 36;
const REST_BATCH_SIZE = 45;
const REQUEST_TIMEOUT_MS = 9000;

function shouldTranslateText(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return false;
  if (/^[\d\s.,:/|₹$€%+\-–—()[\]#@!?*]+$/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  if (/^[\w.-]+@[\w.-]+\.\w+$/.test(trimmed)) return false;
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

async function fetchBatchWithTimeout(batch: string[]): Promise<string[]> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: batch }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error || 'Translation failed.');
    }
    const data = await res.json();
    if (!Array.isArray(data?.translations)) {
      throw new Error('Invalid translation response.');
    }
    return data.translations as string[];
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Translation timeout. Kripya dubara click karein.');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export default function HindiTranslatorButton() {
  const pathname = usePathname();
  const [translatedPath, setTranslatedPath] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isHindi = translatedPath === (pathname || '/');
  const originalsRef = useRef<Map<Text, string>>(new Map());
  const cacheKey = `ath_hi_cache_v2:${pathname || '/'}`;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    originalsRef.current = new Map();
    document.documentElement.lang = 'en';
  }, [pathname]);

  const applyTranslations = (
    nodes: Text[],
    rawStrings: string[],
    trimmedInputs: string[],
    map: Record<string, string>
  ) => {
    nodes.forEach((node, idx) => {
      if (!node.isConnected) return;
      const translated = map[trimmedInputs[idx]];
      if (!translated) return;
      const orig = rawStrings[idx];
      const lead = orig.match(/^\s*/)?.[0] || '';
      const trail = orig.match(/\s*$/)?.[0] || '';
      node.nodeValue = `${lead}${translated}${trail}`;
    });
  };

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

    const nextOriginals = new Map<Text, string>();
    const rawStrings: string[] = [];
    for (const node of nodes) {
      const orig = originalsRef.current.get(node) ?? (node.nodeValue || '');
      nextOriginals.set(node, orig);
      rawStrings.push(orig);
    }
    originalsRef.current = nextOriginals;

    const trimmedInputs = rawStrings.map((s) => s.trim());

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
      applyTranslations(nodes, rawStrings, trimmedInputs, cachedMap);
      document.documentElement.lang = 'hi';
      setTranslatedPath(activePath);
      return;
    }

    setIsLoading(true);
    try {
      // 1. Translate first viewport-priority batch immediately for instant feel (<3s)
      const firstBatch = uniqueUncached.slice(0, FIRST_BATCH_SIZE);
      const rest = uniqueUncached.slice(FIRST_BATCH_SIZE);

      const firstTranslations = await fetchBatchWithTimeout(firstBatch);
      firstBatch.forEach((origKey, idx) => {
        const t = firstTranslations[idx];
        if (typeof t === 'string' && t.trim()) {
          cachedMap[origKey] = t.trim();
        }
      });

      // Immediately render above-the-fold Hindi & unlock UI
      applyTranslations(nodes, rawStrings, trimmedInputs, cachedMap);
      document.documentElement.lang = 'hi';
      setTranslatedPath(activePath);
      setIsLoading(false);

      // 2. Translate remaining below-the-fold segments quickly in parallel
      if (rest.length > 0) {
        const restBatches: string[][] = [];
        for (let i = 0; i < rest.length; i += REST_BATCH_SIZE) {
          restBatches.push(rest.slice(i, i + REST_BATCH_SIZE));
        }

        const settled = await Promise.allSettled(
          restBatches.map(async (batch) => {
            const translations = await fetchBatchWithTimeout(batch);
            return { batch, translations };
          })
        );

        for (const item of settled) {
          if (item.status === 'fulfilled') {
            item.value.batch.forEach((origKey, idx) => {
              const t = item.value.translations[idx];
              if (typeof t === 'string' && t.trim()) {
                cachedMap[origKey] = t.trim();
              }
            });
          }
        }
        applyTranslations(nodes, rawStrings, trimmedInputs, cachedMap);
      }

      try {
        sessionStorage.setItem(cacheKey, JSON.stringify(cachedMap));
      } catch {}
    } catch (err) {
      setIsLoading(false);
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Hindi translation abhi available nahi hai.';
      showToast(msg);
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
        className={`inline-flex items-center justify-center gap-1 px-2.5 h-9 rounded-[4px] text-xs font-bold transition-colors cursor-pointer disabled:opacity-65 whitespace-nowrap ${
          isHindi
            ? 'bg-[#E8681C] text-white shadow-[0_2px_8px_rgba(232,104,28,0.28)]'
            : 'bg-[#FAF6F0] text-[#171D2F] hover:bg-[#FAF0E1] hover:text-[#E8681C] dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15'
        }`}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        ) : (
          <span
            aria-hidden="true"
            className="text-[15px] leading-none font-bold tracking-tight"
          >
            {isHindi ? 'EN' : 'अ'}
          </span>
        )}
        <span className="text-[11px] leading-none font-semibold">
          {isLoading ? '...' : isHindi ? '' : 'हिं'}
        </span>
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
