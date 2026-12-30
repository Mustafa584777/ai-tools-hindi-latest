'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface CopyPromptButtonProps {
  text: string;
  label?: string;
}

export default function CopyPromptButton({ text, label = 'Copy Prompt' }: CopyPromptButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        copied
          ? 'bg-emerald-600 text-white'
          : 'bg-[#171D2F] hover:bg-[#E8681C] text-white'
      }`}
      aria-label={copied ? 'Prompt copied' : label}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
