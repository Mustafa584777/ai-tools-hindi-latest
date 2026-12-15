'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Copy, Check, Wand2, RefreshCw, Edit3, ArrowRight, Layers, HelpCircle, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function FreePromptGeneratorPage() {
  const [activeTab, setActiveTab] = useState<'generate' | 'edit'>('generate');
  const [inputIdea, setInputIdea] = useState('');
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [editInstructions, setEditInstructions] = useState('');
  const [outputPrompt, setOutputPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputIdea.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    setOutputPrompt('');

    try {
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: inputIdea, mode: 'generate' }),
      });
      const data = await res.json();
      if (!res.ok || !data.prompt) {
        throw new Error(data.error || 'This tool is currently in high demand please try again later.');
      }
      setOutputPrompt(data.prompt);
      setCurrentPrompt(data.prompt);
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || 'This tool is currently in high demand please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPrompt.trim() || !editInstructions.trim()) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: editInstructions, mode: 'edit', currentPrompt }),
      });
      const data = await res.json();
      if (!res.ok || !data.prompt) {
        throw new Error(data.error || 'This tool is currently in high demand please try again later.');
      }
      setOutputPrompt(data.prompt);
      setCurrentPrompt(data.prompt);
      setEditInstructions('');
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || 'This tool is currently in high demand please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!outputPrompt) return;
    navigator.clipboard.writeText(outputPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        {/* Breadcrumb & Hero */}
        <div className="space-y-4 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-extrabold tracking-wide uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Free AI Tool Suite</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-950 tracking-tight leading-tight">
            Free Prompt Generator and Prompt Editor
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            ChatGPT, Claude, Gemini aur Midjourney ke liye professional, high-converting aur exact face-lock AI prompts turant generate aur edit karein. 100% Free &amp; Fast.
          </p>
        </div>

        {/* Interactive Tool Box */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl overflow-hidden p-6 sm:p-8 space-y-6">
          {/* Mode Tabs */}
          <div className="flex border-b border-slate-200 pb-4">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('generate')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                  activeTab === 'generate'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Wand2 className="w-4 h-4" />
                <span>1. Generate New Prompt</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                  activeTab === 'edit'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Edit3 className="w-4 h-4" />
                <span>2. Edit &amp; Refine Prompt</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-bold flex items-center justify-between gap-3">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)} className="text-xs underline cursor-pointer">Dismiss</button>
            </div>
          )}

          {activeTab === 'generate' ? (
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Aapko kis topic ya image ke liye prompt chahiye? (Write your idea) *
                </label>
                <textarea
                  rows={4}
                  value={inputIdea}
                  onChange={(e) => setInputIdea(e.target.value)}
                  placeholder="Jaise: Sheru Bhai dance style photo at Marine Drive Mumbai with white kurta and sunglasses..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-orange-600 hover:bg-orange-700 text-white font-extrabold rounded-2xl shadow-lg shadow-orange-600/20 cursor-pointer disabled:opacity-50 transition-all"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                <span>{loading ? 'Generating Optimized Prompt...' : 'Generate AI Prompt'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleEditPrompt} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Existing Prompt (Jise aapko edit karna hai) *
                </label>
                <textarea
                  rows={3}
                  value={currentPrompt}
                  onChange={(e) => setCurrentPrompt(e.target.value)}
                  placeholder="Paste your current prompt here..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Edit &amp; Refine Instructions (Kya badalna hai?) *
                </label>
                <input
                  type="text"
                  value={editInstructions}
                  onChange={(e) => setEditInstructions(e.target.value)}
                  placeholder="Jaise: Make it more cinematic, add evening lighting, and include face lock parameters..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-orange-600 hover:bg-orange-700 text-white font-extrabold rounded-2xl shadow-lg shadow-orange-600/20 cursor-pointer disabled:opacity-50 transition-all"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Edit3 className="w-4 h-4" />}
                <span>{loading ? 'Refining Prompt...' : 'Apply Prompt Edits'}</span>
              </button>
            </form>
          )}

          {/* Output Box */}
          {outputPrompt && (
            <div className="pt-6 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
                  Optimized Output Prompt
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Prompt'}</span>
                </button>
              </div>
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words border border-slate-800">
                {outputPrompt}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>Ready to use in ChatGPT, Gemini, Midjourney or Claude.</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('edit');
                    setCurrentPrompt(outputPrompt);
                  }}
                  className="font-bold text-orange-600 hover:underline cursor-pointer"
                >
                  Edit this prompt further &rarr;
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Comprehensive On-Page SEO Content */}
        <article className="prose prose-slate max-w-none bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 space-y-6 text-slate-800 leading-relaxed">
          <h2>Free Prompt Generator and Prompt Editor: Ultimate AI Guide</h2>
          <p>
            AI generation tools jaise ChatGPT (GPT-4o), Google Gemini, Midjourney V6 aur Claude 3.5 Sonnet ki accuracy puri tarah is baat par nirbhar karti hai ki aapka <strong>Prompt</strong> kitna strong aur well-structured hai. Agar aapka prompt adhoora hai, to AI aapko generic aur repetitive output dega. Yeh <strong>Free Prompt Generator and Prompt Editor</strong> tool specially design kiya gaya hai taaki aap bina kisi coding ya prompt engineering expertise ke ek 100% optimized aur high-precision prompt tayyar kar sakein.
          </p>

          <h3>Yeh Tool Kaise Kaam Karta Hai?</h3>
          <ul>
            <li><strong>Generate Mode:</strong> Aap apna simple idea ya thought enter karte hain (jaise &ldquo;generate a cyberpunk portrait&rdquo; ya &ldquo;write a python script for scraping&rdquo;), aur hamara system multi-model Gemini fallbacks use karke ek detailed prompt build kar deta hai.</li>
            <li><strong>Edit Mode:</strong> Agar aapke paas pehle se koi prompt hai aur aap usme lighting, tone, negative constraints ya aspect ratio add karna chahte hain, to Edit tab mein instructions dekar turant refine kar sakte hain.</li>
          </ul>

          <h3>Best Practices for Writing Killer AI Prompts</h3>
          <ol>
            <li><strong>Define Role &amp; Context:</strong> Hamesha AI ko ek persona dein (jaise <em>&ldquo;Act as an expert AI prompt engineer and senior software architect&rdquo;</em>).</li>
            <li><strong>Be Specific on Format:</strong> Output format specify karein (jaise markdown table, JSON schema, ya step-by-step bullet points).</li>
            <li><strong>Constraints &amp; Negative Prompts:</strong> Kya nahi chahiye (jaise &ldquo;no fluff, no introductory filler&rdquo;) yeh mention karna zaroori hai.</li>
          </ol>

          <div className="p-5 rounded-2xl bg-orange-50 border border-orange-200 space-y-2">
            <div className="font-extrabold text-orange-900 text-base">Explore More AI Guides</div>
            <p className="text-xs text-orange-800 m-0">
              Sheru Bhai viral AI photo trends, ChatGPT prompts aur Midjourney masterclasses ke liye hamare <Link href="/" className="font-bold underline text-orange-900">Homepage</Link> par visit karein.
            </p>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
