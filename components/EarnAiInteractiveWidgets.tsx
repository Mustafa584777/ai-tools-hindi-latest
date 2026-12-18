'use client';

import { useState, useMemo } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Compass,
  Laptop,
  Smartphone,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

type DeviceChoice = 'mobile' | 'laptop';
type SkillFocus = 'writing' | 'scripts' | 'products' | 'local';
type TimeBudget = '1hr' | '2plus';

interface PathRecommendation {
  title: string;
  tools: string;
  realisticTimeline: string;
  week1: string;
  week2: string;
  week3: string;
  watchOut: string;
}

const PATH_DATA: Record<SkillFocus, PathRecommendation> = {
  writing: {
    title: 'Freelance Content & SEO Writing',
    tools: 'ChatGPT Free + Google Docs + Grammarly',
    realisticTimeline: '3 se 6 weeks (regular outreach ke saath)',
    week1: '1 niche choose karo (jaise Tech, Fitness ya Finance) aur 4-part prompt format practice karo.',
    week2: '3 sample articles likho aur human editing karke Google Docs portfolio ready karo.',
    week3: 'LinkedIn, Fiverr aur Indian agencies ko daily 5 se 10 customized pitches bhejo.',
    watchOut: 'Client ko kabhi direct copy-paste AI text mat bhejo, warna repeat work nahi milega.',
  },
  scripts: {
    title: 'YouTube Shorts & Instagram Reels Scripting',
    tools: 'ChatGPT Free + YouTube Studio / Notes App',
    realisticTimeline: '2 se 5 weeks',
    week1: 'Trending channels ki top 10 videos dekho aur unke 3-second hooks study karo.',
    week2: 'ChatGPT ki help se 5 sample Hindi/Hinglish Reels scripts likho with strong hooks.',
    week3: 'Chhote aur mid-size creators ko DM/Email mein 1 free sample script bhejkar pitch karo.',
    watchOut: 'Sirf generic gyan wali script mat likho, starting ke 5 second punchy rakhna zaroori hai.',
  },
  products: {
    title: 'Digital Templates, Prompt Packs & Mini Guides',
    tools: 'ChatGPT Free + Canva Free + Topmate / Gumroad',
    realisticTimeline: '3 se 8 weeks (social promotion par depend karta hai)',
    week1: 'Kisi ek chhoti problem ko select karo (jaise Job Interview Prompts ya Study Planner).',
    week2: 'ChatGPT se structured points nikalkar Canva mein clean 10 se 15 page PDF/template banao.',
    week3: 'Instagram Reels ya LinkedIn par free value share karke product link bio mein lagao.',
    watchOut: '100 page ki boring AI eBook mat banao, chhoti par kaam ki cheez zyada bikti hai.',
  },
  local: {
    title: 'Local Business Social Media & WhatsApp Copy',
    tools: 'ChatGPT Free + Canva + WhatsApp Business',
    realisticTimeline: '2 se 4 weeks (sabse fast starting option)',
    week1: 'Apne shehar ke coaching, gym, salon ya real estate pages ki profile check karo.',
    week2: 'Unke liye 10 sample Instagram captions aur 5 WhatsApp offer messages ready karo.',
    week3: 'Direct message ya call karke monthly content package offer karo.',
    watchOut: 'Business ke local tone ke hisaab se simple language rakho, heavy English mat thopo.',
  },
};

export function ChatGptEarningPlannerWidget() {
  const [device, setDevice] = useState<DeviceChoice>('mobile');
  const [skill, setSkill] = useState<SkillFocus>('writing');
  const [timeBudget, setTimeBudget] = useState<TimeBudget>('1hr');
  const [aiPlanLoading, setAiPlanLoading] = useState(false);
  const [aiCustomPlan, setAiCustomPlan] = useState<string | null>(null);

  const info = PATH_DATA[skill];

  const handleGenerateCustomPlan = async () => {
    setAiPlanLoading(true);
    setAiCustomPlan(null);
    try {
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Create a crisp, practical 7-day action plan in friendly conversational Hinglish (mix of simple Hindi words written in English/Roman script + everyday English words, NO em-dashes, short bullet points) for a beginner who wants to earn with ChatGPT. User profile: Device=${device === 'mobile' ? 'Mobile Phone only' : 'Laptop/PC'}, Focus=${info.title}, Daily Time=${timeBudget === '1hr' ? '1 hour/day' : '2-3 hours/day'}. Keep it realistic with zero fake income promises.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) {
        setAiCustomPlan(data.prompt);
      } else {
        setAiCustomPlan('Abhi AI server busy hai, aap upar diya gaya tested 3-week plan follow kar sakte ho.');
      }
    } catch {
      setAiCustomPlan('Network issue ki wajah se custom plan load nahi hua, dobara try karo.');
    } finally {
      setAiPlanLoading(false);
    }
  };

  return (
    <section
      aria-label="Interactive ChatGPT Earning Path Planner"
      data-widget-ui="true"
      className="not-prose my-6 rounded-2xl border border-orange-200 bg-white shadow-xs overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-3.5 bg-orange-50/80 border-b border-orange-200 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
          <Compass className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-950 leading-snug !m-0">
            Interactive Path Finder: Aapke Liye Best ChatGPT Earning Option
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-600 !m-0">
            Apna device, interest aur time select karo aur turant realistic roadmap dekho
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-700">1. Aapka Device</div>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setDevice('mobile');
                  setAiCustomPlan(null);
                }}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  device === 'mobile' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Sirf Phone</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDevice('laptop');
                  setAiCustomPlan(null);
                }}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  device === 'laptop' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" />
                <span>Laptop / PC</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-700">2. Skill Interest</div>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: 'writing', label: 'Writing' },
                  { id: 'scripts', label: 'Video Scripts' },
                  { id: 'products', label: 'Digital PDF' },
                  { id: 'local', label: 'Local Biz' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSkill(item.id);
                    setAiCustomPlan(null);
                  }}
                  className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    skill === item.id ? 'bg-orange-600 text-white' : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-700">3. Daily Time</div>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setTimeBudget('1hr');
                  setAiCustomPlan(null);
                }}
                className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  timeBudget === '1hr' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>1 Hr / Day</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimeBudget('2plus');
                  setAiCustomPlan(null);
                }}
                className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  timeBudget === '2plus' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>2-3 Hrs</span>
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
            <div>
              <div className="text-[11px] font-semibold text-orange-700">Recommended Path</div>
              <div className="text-base font-extrabold text-slate-950">{info.title}</div>
            </div>
            <div className="text-xs text-slate-700">
              Expected First Result: <strong className="text-slate-950">{info.realisticTimeline}</strong>
            </div>
          </div>

          <div className="text-xs text-slate-700">
            <strong className="text-slate-950">Free Tools Setup:</strong> {info.tools}
            {device === 'mobile' && skill === 'writing'
              ? ' (Phone par Google Docs app install kar lena formatting easy ho jayegi)'
              : ''}
          </div>

          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-800 !my-1 !pl-0 list-none">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Week 1:</strong> {info.week1}</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Week 2:</strong> {info.week2}</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Week 3+:</strong> {info.week3}</span>
            </li>
          </ul>

          <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-slate-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span><strong>Tip:</strong> {info.watchOut}</span>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-600">
              {timeBudget === '1hr'
                ? '1 hour daily mein consistency sabse important hai.'
                : '2-3 hours daily mein aap samples aur outreach dono fast kar sakte ho.'}
            </span>
            <button
              type="button"
              disabled={aiPlanLoading}
              onClick={handleGenerateCustomPlan}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
            >
              {aiPlanLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{aiPlanLoading ? 'Plan Ban Raha Hai...' : 'AI Se Custom 7-Day Plan Banao'}</span>
            </button>
          </div>

          {aiCustomPlan && (
            <div className="rounded-xl border border-orange-200 bg-white p-3.5 text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {aiCustomPlan}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

type PromptGoal = 'blog' | 'proposal' | 'script' | 'social' | 'ebook';

const PROMPT_TEMPLATES: Record<PromptGoal, { label: string; sampleTopic: string; build: (topic: string, lang: string) => string }> = {
  blog: {
    label: 'Blog Outline',
    sampleTopic: 'Home Workout for Beginners',
    build: (topic, lang) =>
      `Act as an experienced SEO content writer. Create a practical, easy-to-read blog outline on "${topic}" in ${lang}. Keep paragraphs short (2-3 lines), avoid robotic intro fluff, include real beginner examples, a quick comparison table idea, and 4 natural FAQs.`,
  },
  proposal: {
    label: 'Client Pitch',
    sampleTopic: 'Fitness Coach Instagram Content',
    build: (topic, lang) =>
      `Act as a reliable freelance writer pitching a client for "${topic}". Write a short 120-word outreach message in ${lang}. Focus on solving their specific problem, offer 1 free mini sample idea, and keep the tone polite and human without sounding pushy.`,
  },
  script: {
    label: 'Reels / Short Script',
    sampleTopic: 'Phone Battery Saving Hacks',
    build: (topic, lang) =>
      `Act as a short-form video scriptwriter. Write a 45-second YouTube Short / Instagram Reel script on "${topic}" in conversational ${lang}. Start with a strong 3-second hook question, share 3 practical tips in simple bullet points, and end with a natural call to action.`,
  },
  social: {
    label: 'Business Captions',
    sampleTopic: 'Local Cafe Weekend Offer',
    build: (topic, lang) =>
      `Act as a social media manager for a small business. Write 5 engaging Instagram post captions for "${topic}" in ${lang}. Keep each caption under 40 words, friendly in tone, with 1 clear action line and 5 relevant hashtags.`,
  },
  ebook: {
    label: 'Digital PDF Guide',
    sampleTopic: 'Job Interview Prep for Freshers',
    build: (topic, lang) =>
      `Act as a digital product designer. Create a clear 10-page mini-guide structure for "${topic}" written in simple ${lang}. Every page should solve 1 specific problem with checklists and ready-to-use templates instead of generic theory.`,
  },
};

export function ChatGptLivePromptLabWidget() {
  const [tab, setTab] = useState<'generator' | 'compare'>('generator');
  const [goal, setGoal] = useState<PromptGoal>('blog');
  const [topic, setTopic] = useState('');
  const [lang, setLang] = useState<'Hinglish' | 'Hindi' | 'English'>('Hinglish');
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeTopic = topic.trim() || PROMPT_TEMPLATES[goal].sampleTopic;
  const readyPrompt = useMemo(
    () => aiResult || PROMPT_TEMPLATES[goal].build(activeTopic, lang),
    [aiResult, goal, activeTopic, lang]
  );

  const handleAiGenerate = async () => {
    setAiLoading(true);
    try {
      const base = PROMPT_TEMPLATES[goal].build(activeTopic, lang);
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Upgrade this prompt so ChatGPT gives a super natural, human-sounding, high-value output for "${activeTopic}" in ${lang}. Keep it concise and ready to copy-paste:\n\n${base}`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) {
        setAiResult(data.prompt);
      }
    } catch {
      // Fallback stays on instant template
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(readyPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <section
      aria-label="Live ChatGPT Prompt Studio"
      data-widget-ui="true"
      className="not-prose my-6 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-3.5 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white leading-snug !m-0">
              Live ChatGPT Prompt Studio
            </h3>
            <p className="text-[11px] text-slate-300 !m-0">
              Apna kaam aur topic daalkar ready-to-use prompt banao
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('generator')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === 'generator' ? 'bg-orange-600 text-white' : 'text-slate-200 hover:text-white'
            }`}
          >
            Prompt Generator
          </button>
          <button
            type="button"
            onClick={() => setTab('compare')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === 'compare' ? 'bg-orange-600 text-white' : 'text-slate-200 hover:text-white'
            }`}
          >
            Bad vs Smart Prompt
          </button>
        </div>
      </div>

      {tab === 'generator' ? (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(PROMPT_TEMPLATES) as PromptGoal[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setGoal(k);
                  setAiResult(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  goal === k
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-orange-50'
                }`}
              >
                {PROMPT_TEMPLATES[k].label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="cg-topic-input" className="block text-xs font-bold text-slate-700 mb-1">
                Apna Topic / Client Niche Likho
              </label>
              <input
                id="cg-topic-input"
                type="text"
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setAiResult(null);
                }}
                placeholder={`Example: ${PROMPT_TEMPLATES[goal].sampleTopic}`}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
              />
            </div>

            <div>
              <label htmlFor="cg-lang-select" className="block text-xs font-bold text-slate-700 mb-1">
                Output Language
              </label>
              <select
                id="cg-lang-select"
                value={lang}
                onChange={(e) => {
                  setLang(e.target.value as 'Hinglish' | 'Hindi' | 'English');
                  setAiResult(null);
                }}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600/20 focus:border-orange-600"
              >
                <option value="Hinglish">Hinglish (Friendly Mix)</option>
                <option value="Hindi">Simple Hindi</option>
                <option value="English">Clean English</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-orange-900">
                {aiResult ? 'AI Upgraded Prompt Ready' : 'Instant Template Ready'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAiGenerate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {aiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-orange-400" />}
                  <span>{aiLoading ? 'Generating...' : 'AI Se Better Banao'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
            </div>
            <p className="text-xs sm:text-sm font-mono text-slate-900 bg-white border border-orange-200/80 rounded-lg p-3 !my-0 leading-relaxed select-all">
              {readyPrompt}
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <div className="text-xs font-bold text-slate-600">Bad Prompt (Log yahi galti karte hain)</div>
            <p className="text-xs sm:text-sm font-mono bg-white border border-slate-200 rounded-lg p-2.5 text-slate-700 !my-0">
              &ldquo;Mujhe fitness par ek article likh kar do.&rdquo;
            </p>
            <div className="text-xs text-slate-600 leading-relaxed">
              <strong>Result:</strong> Boring, lamba aur fake AI jaisa output milta hai jise koi client ya reader pasand nahi karta.
            </div>
          </div>

          <div className="rounded-xl border border-orange-300 bg-orange-50/60 p-3.5 space-y-2">
            <div className="text-xs font-bold text-orange-800">4-Part Smart Formula (Client-Ready)</div>
            <p className="text-xs sm:text-sm font-mono bg-white border border-orange-200 rounded-lg p-2.5 text-slate-900 !my-0">
              &ldquo;Act as a fitness writer. Beginners ke liye 15-min home workout guide likho. Short 2-line paragraphs, simple Hinglish tone, aur 1 weekly table add karo.&rdquo;
            </p>
            <div className="text-xs text-slate-800 leading-relaxed">
              <strong>Result:</strong> Seedha, readable aur specific draft milta hai jisme bas thodi human editing karke aap deliver kar sakte ho.
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function renderEarnAiWidget(widgetId: string) {
  switch (widgetId) {
    case 'chatgpt-earning-planner':
      return <ChatGptEarningPlannerWidget />;
    case 'chatgpt-live-prompt-lab':
      return <ChatGptLivePromptLabWidget />;
    default:
      return null;
  }
}
