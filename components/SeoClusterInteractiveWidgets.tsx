'use client';

import { useState, useMemo } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  AlertTriangle,
  Wand2,
  Film,
  Image as ImageIcon,
  Mic,
  FileText,
  Calendar,
  Video,
  Clock,
  BookOpen,
  Compass,
  Languages,
  Music,
  Cpu,
  Globe,
  Trophy,
} from 'lucide-react';

// ============================================================================
// 1. AI Voice Monetization Checker + Script Pause Optimizer
// ============================================================================
type ScriptType = 'original' | 'copypaste';
type VisualEffort = 'custom' | 'slides';
type VoiceQuality = 'tuned' | 'rawtts';

export function AiVoiceMonetizeCheckerWidget() {
  const [scriptType, setScriptType] = useState<ScriptType>('original');
  const [visualEffort, setVisualEffort] = useState<VisualEffort>('custom');
  const [voiceQuality, setVoiceQuality] = useState<VoiceQuality>('tuned');
  const [sampleScript, setSampleScript] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPacedScript, setAiPacedScript] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const score = useMemo(() => {
    let pts = 0;
    if (scriptType === 'original') pts += 40;
    if (visualEffort === 'custom') pts += 35;
    if (voiceQuality === 'tuned') pts += 25;
    return pts;
  }, [scriptType, visualEffort, voiceQuality]);

  const statusInfo = useMemo(() => {
    if (score >= 85) {
      return {
        label: 'YPP Monetization Safe (High Approval Chance)',
        tone: 'text-emerald-800 bg-emerald-100',
        note: 'Aapka channel YouTube Partner Program rules me fit baithta hai. Bas Altered Content label tab lagao jab visuals realistic/synthetic hon.',
      };
    }
    if (score >= 50) {
      return {
        label: 'Borderline Risk (Reused / Low-Effort Warning)',
        tone: 'text-amber-900 bg-amber-100',
        note: 'Sirf script ya sirf voice change karne se kaam nahi chalega. Dynamic B-roll, pacing aur apni commentary add karo warna review me reject ho sakta hai.',
      };
    }
    return {
      label: 'High Risk: Monetization Reject Hone Ka Khatra',
      tone: 'text-rose-900 bg-rose-100',
      note: 'Copy-paste script + static slides + raw robotic TTS ko YouTube "Repetitious Content" maanta hai. Approval ke liye format turant upgrade karo.',
    };
  }, [score]);

  const handleOptimizeScript = async () => {
    const raw =
      sampleScript.trim() ||
      'Dosto aaj hum baat karenge AI voice se YouTube channel monetize kaise karte hain. Bahut log galti karte hain aur unka channel reject ho jata hai.';
    setAiLoading(true);
    setAiPacedScript(null);
    try {
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Rewrite this short YouTube script in natural, conversational Hinglish formatted specifically for ElevenLabs or Murf AI voiceover so it sounds like a real Indian creator instead of a robot. Add natural pauses (...), short punchy 1-line sentences, [Pause 0.5s] cues, and a strong 3-second opening hook. Do NOT use em-dashes or en-dashes. Script:\n\n${raw}`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) {
        setAiPacedScript(data.prompt);
      } else {
        setAiPacedScript('AI server abhi busy hai, thodi der me dobara try karo.');
      }
    } catch {
      setAiPacedScript('Network error aaya, please ek baar fir try karo.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!aiPacedScript) return;
    try {
      await navigator.clipboard.writeText(aiPacedScript);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="YouTube AI Voice Monetization Readiness Checker"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#FAF0E1] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14] flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5" />
          <span>Interactive Channel Checker</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-[#171D2F]">
          Kya Aapka AI Voice Channel Monetize Hoga? Check Karo
        </h3>
        <p className="!m-0 text-xs sm:text-sm text-[#4B5565]">
          Apne channel ka format select karo aur dekho YPP review me approval chance kitna hai.
        </p>
      </div>

      {/* Interactive 3 toggles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#333C4D]">1. Script Source</div>
          <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setScriptType('original')}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                scriptType === 'original' ? 'bg-[#171D2F] text-white' : 'text-[#333C4D] hover:bg-[#FAF6F0]'
              }`}
            >
              Original Research
            </button>
            <button
              type="button"
              onClick={() => setScriptType('copypaste')}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                scriptType === 'copypaste' ? 'bg-[#171D2F] text-white' : 'text-[#333C4D] hover:bg-[#FAF6F0]'
              }`}
            >
              Auto Copy-Paste
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#333C4D]">2. Video Editing</div>
          <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setVisualEffort('custom')}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                visualEffort === 'custom' ? 'bg-[#E8681C] text-white' : 'text-[#333C4D] hover:bg-[#FAF6F0]'
              }`}
            >
              B-Roll + Captions
            </button>
            <button
              type="button"
              onClick={() => setVisualEffort('slides')}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                visualEffort === 'slides' ? 'bg-[#E8681C] text-white' : 'text-[#333C4D] hover:bg-[#FAF6F0]'
              }`}
            >
              Static Photos
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#333C4D]">3. AI Voice Pacing</div>
          <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setVoiceQuality('tuned')}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                voiceQuality === 'tuned' ? 'bg-[#171D2F] text-white' : 'text-[#333C4D] hover:bg-[#FAF6F0]'
              }`}
            >
              Tuned + SFX
            </button>
            <button
              type="button"
              onClick={() => setVoiceQuality('rawtts')}
              className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                voiceQuality === 'rawtts' ? 'bg-[#171D2F] text-white' : 'text-[#333C4D] hover:bg-[#FAF6F0]'
              }`}
            >
              Raw Robotic TTS
            </button>
          </div>
        </div>
      </div>

      {/* Live Score & Verdict */}
      <div className="rounded-xl bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${statusInfo.tone}`}>
            {score >= 85 ? <ShieldCheck className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{statusInfo.label}</span>
          </div>
          <div className="text-sm font-bold text-[#171D2F]">
            Readiness Score: <span className="text-[#E8681C]">{score}/100</span>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm text-[#333C4D] leading-relaxed">{statusInfo.note}</p>

        {/* Crisp side-by-side Approved vs Rejected breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-black/[0.06]">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Monetized Channels Ye Karte Hain</span>
            </div>
            <ul className="!m-0 !pl-0 !list-none space-y-1 text-xs text-[#333C4D]">
              <li>• Original script with personal examples</li>
              <li>• ElevenLabs / Murf tone + pauses adjust</li>
              <li>• Fast B-roll, zoom cuts aur background SFX</li>
            </ul>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
              <XCircle className="w-4 h-4" />
              <span>Rejected Channels Ki Galti</span>
            </div>
            <ul className="!m-0 !pl-0 !list-none space-y-1 text-xs text-[#333C4D]">
              <li>• ChatGPT se raw copy-paste scripts</li>
              <li>• Same photo slide bina motion ke</li>
              <li>• Flat monotonic robotic voiceover</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Live AI Script Humanizer */}
      <div className="pt-4 border-t border-black/[0.08] space-y-3">
        <div className="text-xs sm:text-sm font-bold text-[#171D2F]">
          AI Se Apni Script Me Human Pauses Aur Hook Add Karo
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={sampleScript}
            onChange={(e) => setSampleScript(e.target.value)}
            placeholder="Apni 2 line ki Hindi/Hinglish script yahan likho..."
            className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
          />
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleOptimizeScript}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {aiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{aiLoading ? 'Optimizing...' : 'Human Pacing Banao'}</span>
          </button>
        </div>

        {aiPacedScript && (
          <div className="rounded-xl bg-[#1A2138] text-white p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
                Voiceover Ready Script
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="!m-0 text-xs sm:text-sm text-slate-100 whitespace-pre-line leading-relaxed">
              {aiPacedScript}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================================
// 2. Free AI Photo Tool Matcher + 4K Prompt Booster
// ============================================================================
type PhotoGoal = 'desi' | 'poster' | 'art' | 'nologin';

const PHOTO_MATCHES: Record<
  PhotoGoal,
  { app1: string; app2: string; limit: string; tip: string; starterPrompt: string }
> = {
  desi: {
    app1: 'Google Gemini (Imagen 3)',
    app2: 'Meta AI (WhatsApp / Web)',
    limit: 'Daily Generous Free Generations (Zero Cost)',
    tip: 'Prompt me lighting ("golden hour sunlight"), skin texture aur Indian background clearly likho.',
    starterPrompt:
      'Candid realistic portrait of a smiling young Indian man sitting at a roadside chai tapri in Jaipur during golden hour, holding a clay kulhad, natural skin texture, shallow depth of field, 85mm lens, sharp 4K photo',
  },
  poster: {
    app1: 'Bing Image Creator',
    app2: 'Ideogram / Canva Magic',
    limit: '15 Fast Boosts Daily + Free Credits',
    tip: 'Spelling mistake se bachne ke liye image par likhne wala text double quotes ("") me likho.',
    starterPrompt:
      'Bold YouTube thumbnail style illustration of a surprised Indian creator holding a glowing smartphone, clean studio rim lighting, space on left for bold text "FREE AI", vibrant orange and navy palette, sharp 4K',
  },
  art: {
    app1: 'Leonardo AI',
    app2: 'Playground AI',
    limit: '150 Fast Tokens Daily Free',
    tip: 'Alchemy off aur Phoenix / Kino XL preset choose karne par free tokens jaldi khatam nahi hote.',
    starterPrompt:
      '3D Pixar style cute futuristic robot painting a glowing canvas in a cozy Indian study room, warm desk lamp, rich volumetric lighting, ultra detailed render, 4K sharp focus',
  },
  nologin: {
    app1: 'Craiyon',
    app2: 'Perchance AI Generator',
    limit: 'Unlimited Free (Bina Sign-Up)',
    tip: 'Speed thodi slow hogi par testing aur rough ideas ke liye bina email login turant chalta hai.',
    starterPrompt:
      'Minimalist flat editorial vector illustration of a laptop creating glowing AI photographs, warm cream background, navy and orange accents, clean modern design',
  },
};

export function FreePhotoAppPickerWidget() {
  const [goal, setGoal] = useState<PhotoGoal>('desi');
  const [idea, setIdea] = useState('');
  const [aiPrompt, setAiPrompt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const rec = PHOTO_MATCHES[goal];
  const displayPrompt = aiPrompt || rec.starterPrompt;

  const handleEnhance = async () => {
    setLoading(true);
    try {
      const userIdea = idea.trim() || 'Indian street chai stall during evening rain, realistic portrait';
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Turn this simple user idea into ONE copy-paste ready, ultra-detailed AI image prompt in clean English optimized for ${rec.app1}. Include subject, camera angle, natural lighting, texture details, and "sharp 4k, realistic focus". Do NOT use em-dashes. User idea: "${userIdea}"`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiPrompt(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Free AI Photo App Finder"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#FAF0E1] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14] flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Interactive App Finder</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-[#171D2F]">
          Aapko Kaisi Photo Banani Hai? Best Free App Chuno
        </h3>
        <p className="!m-0 text-xs sm:text-sm text-[#4B5565]">
          Apni need select karo, turant sahi free tool aur ready-to-copy 4K prompt milega.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { id: 'desi', label: 'Realistic / Desi Photo' },
            { id: 'poster', label: 'Poster & Text' },
            { id: 'art', label: '3D / Anime Art' },
            { id: 'nologin', label: 'No Login Instant' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setGoal(item.id);
              setAiPrompt(null);
            }}
            className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              goal === item.id ? 'bg-[#E8681C] text-white' : 'bg-white text-[#171D2F] hover:bg-white/80'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-white p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm sm:text-base font-bold text-[#171D2F]">
            Top Pick: <span className="text-[#E8681C]">{rec.app1}</span> + {rec.app2}
          </div>
          <span className="text-xs font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
            {rec.limit}
          </span>
        </div>
        <p className="!m-0 text-xs sm:text-sm text-[#333C4D]">
          <strong>Pro Tip:</strong> {rec.tip}
        </p>
      </div>

      {/* Live Idea to 4K Prompt */}
      <div className="rounded-xl bg-[#1A2138] text-white p-4 space-y-3">
        <div className="text-xs font-bold text-[#F59E0B] uppercase tracking-wider">
          Apna Idea Daalkar 4K Prompt Banao
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={idea}
            onChange={(e) => {
              setIdea(e.target.value);
              setAiPrompt(null);
            }}
            placeholder="Example: Diwali par ghar ki chhat par diya jalati ladki..."
            className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
          />
          <button
            type="button"
            disabled={loading}
            onClick={handleEnhance}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
            <span>{loading ? 'Generating...' : '4K Prompt Banao'}</span>
          </button>
        </div>

        <div className="rounded-xl bg-[#232B45] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-300">
              {aiPrompt ? 'Custom AI 4K Prompt' : 'Tested Sample Prompt'}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8681C] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
          <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 leading-relaxed select-all">
            {displayPrompt}
          </p>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 3. Google Gemini Veo Video Prompt Studio
// ============================================================================
export function GeminiVideoPromptStudioWidget() {
  const [format, setFormat] = useState<'9:16 Reels/Shorts' | '16:9 Cinematic' | 'Image-to-Video'>('9:16 Reels/Shorts');
  const [camera, setCamera] = useState('Slow drone push-in');
  const [lighting, setLighting] = useState('Golden hour warm sunlight');
  const [scene, setScene] = useState('');
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeScene = scene.trim() || 'A traditional Indian potter shaping clay on a spinning wheel in a dusty sunlit workshop';

  const builtPrompt = useMemo(() => {
    if (aiResult) return aiResult;
    return `${format} video. ${activeScene}. Camera movement: ${camera}, smooth steady motion. Lighting and mood: ${lighting}, natural realistic physics, crisp 1080p cinematic detail, subtle ambient background audio feel.`;
  }, [aiResult, format, activeScene, camera, lighting]);

  const handleAiPolish = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Write ONE high-performing Google Gemini Veo video generation prompt in clean English based on these settings. Include vivid subject action, realistic motion physics, camera movement, and lighting without any em-dashes.
Format: ${format}
Scene: ${activeScene}
Camera: ${camera}
Lighting: ${lighting}`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiResult(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(builtPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Google Gemini Veo Video Prompt Studio"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#1A2138] text-white p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1 pb-4 border-b border-white/10">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B] flex items-center gap-1.5">
          <Film className="w-3.5 h-3.5" />
          <span>Veo Prompt Studio</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-white">
          Google Gemini Veo Video Prompt Builder
        </h3>
        <p className="!m-0 text-xs text-slate-300">
          Format, camera move aur scene daalkar 1080p cinematic video prompt turant ready karo.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="gv-format" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Video Format
          </label>
          <select
            id="gv-format"
            value={format}
            onChange={(e) => {
              setFormat(e.target.value as '9:16 Reels/Shorts' | '16:9 Cinematic' | 'Image-to-Video');
              setAiResult(null);
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
          >
            <option value="9:16 Reels/Shorts">9:16 Reels / Shorts</option>
            <option value="16:9 Cinematic">16:9 YouTube Landscape</option>
            <option value="Image-to-Video">Photo Se Video (Animate)</option>
          </select>
        </div>

        <div>
          <label htmlFor="gv-camera" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Camera Movement
          </label>
          <select
            id="gv-camera"
            value={camera}
            onChange={(e) => {
              setCamera(e.target.value);
              setAiResult(null);
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
          >
            <option value="Slow drone push-in">Slow Drone Push-In</option>
            <option value="Smooth handheld tracking shot">Handheld Tracking</option>
            <option value="360 degree orbit around subject">360 Orbit Shot</option>
            <option value="Static tripod macro closeup">Macro Closeup</option>
          </select>
        </div>

        <div>
          <label htmlFor="gv-lighting" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Lighting & Mood
          </label>
          <select
            id="gv-lighting"
            value={lighting}
            onChange={(e) => {
              setLighting(e.target.value);
              setAiResult(null);
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
          >
            <option value="Golden hour warm sunlight">Golden Hour Warm</option>
            <option value="Moody neon night city glow">Neon Night Glow</option>
            <option value="Clean soft commercial studio light">Studio Product Light</option>
            <option value="Misty morning natural daylight">Misty Morning</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="gv-scene" className="block text-xs font-semibold text-slate-300 mb-1.5">
          Apna Video Scene Likho (Hindi ya English)
        </label>
        <input
          id="gv-scene"
          type="text"
          value={scene}
          onChange={(e) => {
            setScene(e.target.value);
            setAiResult(null);
          }}
          placeholder="Example: Manali ki barf wali road par tez chalti red Thar..."
          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
        />
      </div>

      <div className="rounded-xl bg-[#232B45] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {aiResult ? 'AI Veo Director Prompt Ready' : 'Instant Veo Prompt Ready'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleAiPolish}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
              <span>{loading ? 'Polishing...' : 'AI Se Cinematic Banao'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 leading-relaxed select-all">
          {builtPrompt}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 4. AI Content Brief & Human Outline Builder
// ============================================================================
type ContentFormat = 'blog' | 'youtube' | 'instagram' | 'linkedin';

export function ContentAiBriefBuilderWidget() {
  const [format, setFormat] = useState<ContentFormat>('blog');
  const [lang, setLang] = useState<'Hinglish' | 'Simple Hindi' | 'English'>('Hinglish');
  const [topic, setTopic] = useState('');
  const [aiBrief, setAiBrief] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeTopic = topic.trim() || 'Best Free AI Apps for Students in 2026';

  const quickOutline = useMemo(() => {
    if (aiBrief) return aiBrief;
    const labels: Record<ContentFormat, string> = {
      blog: 'SEO Blog Outline (Human Friendly)',
      youtube: 'YouTube Video Script Hook + Flow',
      instagram: 'Instagram Carousel / Reel Breakdown',
      linkedin: 'LinkedIn Value Post Structure',
    };
    return `${labels[format]} [${lang}]\nTopic: ${activeTopic}\n\n1. Opening Hook: Start with a real problem readers face today (no robotic intro).\n2. Core Value: Break steps into 3 to 4 actionable bullets with real tool examples.\n3. Personal Tip: Add 1 practical mistake beginners must avoid.\n4. Next Step CTA: Invite readers to comment or try 1 simple step right now.`;
  }, [aiBrief, format, lang, activeTopic]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Create a ready-to-use ${format} content outline and strong opening hook in natural ${lang} for the topic "${activeTopic}". Keep sentences crisp (2-3 lines max), strictly conversational, human-sounding, zero em-dashes or en-dashes, with 4 short numbered steps.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiBrief(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(quickOutline);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Interactive AI Content Brief Builder"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#1A2138] text-white p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1 pb-4 border-b border-white/10">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B] flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          <span>Human-Style Content Studio</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-white">
          AI Content Outline Aur Hook Builder
        </h3>
        <p className="!m-0 text-xs text-slate-300">
          Platform choose karo aur apna topic daalkar non-robotic content structure tayyar karo.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { id: 'blog', label: 'SEO Blog' },
            { id: 'youtube', label: 'YouTube Script' },
            { id: 'instagram', label: 'Insta Reel / Post' },
            { id: 'linkedin', label: 'LinkedIn Post' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setFormat(item.id);
              setAiBrief(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              format === item.id ? 'bg-[#E8681C] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label htmlFor="cb-topic" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Apna Content Topic Likho
          </label>
          <input
            id="cb-topic"
            type="text"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setAiBrief(null);
            }}
            placeholder="Example: Morning weight loss habits without gym..."
            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="cb-lang" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Tone Language
          </label>
          <select
            id="cb-lang"
            value={lang}
            onChange={(e) => {
              setLang(e.target.value as 'Hinglish' | 'Simple Hindi' | 'English');
              setAiBrief(null);
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
          >
            <option value="Hinglish">Hinglish (Conversational)</option>
            <option value="Simple Hindi">Simple Hindi</option>
            <option value="English">Clean English</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl bg-[#232B45] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {aiBrief ? 'Custom AI Outline Ready' : 'Quick Outline Blueprint'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
              <span>{loading ? 'Writing...' : 'AI Se Full Hook Banao'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 whitespace-pre-line leading-relaxed select-all">
          {quickOutline}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 5. AI Video Income Path & Hook Planner
// ============================================================================
type VideoIncomeModel = 'youtube' | 'reels' | 'freelance' | 'affiliate';

const VIDEO_PATHS: Record<
  VideoIncomeModel,
  { title: string; timeline: string; stack: string; firstAction: string; realisticRange: string }
> = {
  youtube: {
    title: 'Faceless YouTube Shorts + Long Videos',
    timeline: '45 se 90 days (YPP threshold)',
    stack: 'ChatGPT + ElevenLabs + Kling/Gemini + CapCut',
    firstAction: '1 specific niche pick karo (Facts, Tech Explainers ya Finance) aur week 1 me 5 strong hook scripts test karo.',
    realisticRange: '15,000 se 80,000+ INR/month (post monetization)',
  },
  reels: {
    title: 'Instagram Reels Theme Page & Brand Deals',
    timeline: '20 se 45 days (fast reach)',
    stack: 'Grok / Kling AI + Trending Audio + VN Editor',
    firstAction: 'Daily 1 consistent aesthetic ya story Reel daalo jisme 3-second visual hook sharp ho.',
    realisticRange: '10,000 se 50,000 INR/month (paid promos & collabs)',
  },
  freelance: {
    title: 'Local Business Promo & Ad Clips (Fastest Cash)',
    timeline: '7 se 21 days',
    stack: 'Gemini Veo / Runway + Canva + WhatsApp Pitch',
    firstAction: 'Cafes, gyms ya coaching centers ke liye 2 sample 15-sec promo reels banakar seedha pitch bhejo.',
    realisticRange: '2,000 se 8,000 INR per client video',
  },
  affiliate: {
    title: 'Product Review & Affiliate AI Clips',
    timeline: '15 se 40 days',
    stack: 'Kling Image-to-Video + Amazon/Flipkart Links',
    firstAction: 'Trending gadgets ki short problem-solving video clips banao aur bio/description me link lagao.',
    realisticRange: '5,000 se 40,000+ INR/month (commission)',
  },
};

export function VideoEarningCalculatorWidget() {
  const [model, setModel] = useState<VideoIncomeModel>('youtube');
  const [niche, setNiche] = useState('');
  const [aiIdeas, setAiIdeas] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const info = VIDEO_PATHS[model];

  const handleGetIdeas = async () => {
    setLoading(true);
    setAiIdeas(null);
    try {
      const targetNiche = niche.trim() || 'Indian Tech & Mobile Hacks';
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Give 3 viral AI video ideas with 3-second opening hooks in conversational Hinglish for "${info.title}" in the niche "${targetNiche}". Keep it short, realistic, zero fake money promises, no em-dashes.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiIdeas(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="AI Video Income Path Finder"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#FAF0E1] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14] flex items-center gap-1.5">
          <Video className="w-3.5 h-3.5" />
          <span>Interactive Video Income Planner</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-[#171D2F]">
          AI Video Se Kamai Ka Sahi Rasta Chuno
        </h3>
        <p className="!m-0 text-xs sm:text-sm text-[#4B5565]">
          Apna goal select karo aur dekho realistic timeline, free tool stack aur pehla actionable step.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { id: 'youtube', label: 'YouTube Channel' },
            { id: 'reels', label: 'Instagram Reels' },
            { id: 'freelance', label: 'Client Promo Ads' },
            { id: 'affiliate', label: 'Affiliate Videos' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setModel(item.id);
              setAiIdeas(null);
            }}
            className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              model === item.id ? 'bg-[#E8681C] text-white' : 'bg-white text-[#171D2F] hover:bg-white/80'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-white p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm sm:text-base font-bold text-[#171D2F]">{info.title}</div>
          <span className="text-xs font-bold text-[#D95D14] bg-[#FAF0E1] px-2.5 py-1 rounded-lg">
            {info.realisticRange}
          </span>
        </div>
        <div className="text-xs sm:text-sm text-[#333C4D] space-y-1">
          <p className="!m-0"><strong>Time to Start Earning:</strong> {info.timeline}</p>
          <p className="!m-0"><strong>Best Tool Stack:</strong> {info.stack}</p>
          <p className="!m-0"><strong>Day 1 Step:</strong> {info.firstAction}</p>
        </div>
      </div>

      <div className="pt-3 border-t border-black/[0.08] space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            placeholder="Apna niche likho (jaise: Fitness, Bikes, Finance, Kids Stories)..."
            className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
          />
          <button
            type="button"
            disabled={loading}
            onClick={handleGetIdeas}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#171D2F] hover:bg-[#232B45] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
            <span>{loading ? 'Generating...' : '3 Viral Video Hooks Pao'}</span>
          </button>
        </div>

        {aiIdeas && (
          <div className="rounded-xl bg-[#1A2138] text-white p-4 text-xs sm:text-sm whitespace-pre-line leading-relaxed">
            {aiIdeas}
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================================
// 6. AI Custom Study Timetable Generator
// ============================================================================
type StudyProfile = 'school' | 'board' | 'college' | 'govt';

const SAMPLE_SCHEDULES: Record<StudyProfile, Array<{ slot: string; task: string }>> = {
  school: [
    { slot: '6:00 AM - 7:15 AM', task: 'Maths / Science tough chapter revision (Fresh mind)' },
    { slot: '8:00 AM - 2:00 PM', task: 'School classes + active short notes' },
    { slot: '4:30 PM - 6:00 PM', task: 'Homework + daily practice questions' },
    { slot: '8:30 PM - 9:30 PM', task: 'Quick Hindi / SST reading + bag pack (10 PM Sleep)' },
  ],
  board: [
    { slot: '5:30 AM - 7:30 AM', task: 'High-weightage numericals & formulas (No phone)' },
    { slot: '8:00 AM - 2:30 PM', task: 'School / Pre-board practice' },
    { slot: '4:30 PM - 7:00 PM', task: 'Previous 5 year paper solving (Timed 2.5h)' },
    { slot: '8:30 PM - 10:00 PM', task: 'Mistake notebook review + NCERT quick summary' },
  ],
  college: [
    { slot: '7:00 AM - 8:30 AM', task: 'Coding / Core skill practice (2 problems daily)' },
    { slot: '9:30 AM - 3:30 PM', task: 'College lectures + lab work' },
    { slot: '5:30 PM - 7:00 PM', task: 'Semester exam notes + assignment clear' },
    { slot: '9:00 PM - 10:30 PM', task: 'Portfolio project / English communication' },
  ],
  govt: [
    { slot: '6:00 AM - 8:30 AM', task: 'Current Affairs + GS Static reading' },
    { slot: '10:00 AM - 1:00 PM', task: 'Quant / Reasoning speed practice sets' },
    { slot: '3:00 PM - 5:30 PM', task: 'Full mock test + weak topic error log' },
    { slot: '8:00 PM - 9:30 PM', task: 'Optional / English comprehension revision' },
  ],
};

export function AiTimetableBuilderWidget() {
  const [profile, setProfile] = useState<StudyProfile>('board');
  const [subjects, setSubjects] = useState('');
  const [hours, setHours] = useState('4 Hours Self-Study');
  const [aiTable, setAiTable] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setAiTable(null);
    try {
      const subList = subjects.trim() || 'Maths (weak), Science, English, Social Studies';
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Create a practical, realistic daily study timetable in simple conversational Hinglish for a student profile "${profile}" who has "${hours}" daily for self-study. Subjects & weak areas: ${subList}. Format as crisp time-slot lines with short breaks and 7-8 hours sleep. Strictly NO em-dashes or en-dashes.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiTable(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!aiTable) return;
    try {
      await navigator.clipboard.writeText(aiTable);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Interactive AI Study Timetable Builder"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#FAF0E1] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14] flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5" />
          <span>Interactive Routine Builder</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-[#171D2F]">
          Apna Custom AI Study Time Table Banao
        </h3>
        <p className="!m-0 text-xs sm:text-sm text-[#4B5565]">
          Apni class/exam pick karo ya neeche apne subjects daalkar live AI routine generate karo.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { id: 'school', label: 'Class 6-9' },
            { id: 'board', label: '10th / 12th Board' },
            { id: 'college', label: 'College + Skill' },
            { id: 'govt', label: 'SSC / Competitive' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setProfile(item.id)}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              profile === item.id ? 'bg-[#171D2F] text-white' : 'bg-white text-[#171D2F] hover:bg-white/80'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-white p-4 space-y-2">
        <div className="text-xs font-bold text-[#D95D14] uppercase tracking-wider flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          <span>Ready Balanced Sample Routine</span>
        </div>
        <div className="divide-y divide-black/[0.06]">
          {SAMPLE_SCHEDULES[profile].map((row) => (
            <div key={row.slot} className="py-2 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs sm:text-sm">
              <span className="font-bold text-[#171D2F] sm:w-40 shrink-0">{row.slot}</span>
              <span className="text-[#333C4D]">{row.task}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-[#1A2138] text-white p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <input
              type="text"
              value={subjects}
              onChange={(e) => setSubjects(e.target.value)}
              placeholder="Weak + Strong Subjects likho (e.g. Maths weak, Physics, English)..."
              className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
            />
          </div>
          <select
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
          >
            <option value="2 Hours Self-Study">2 Hrs Daily Study</option>
            <option value="4 Hours Self-Study">4 Hrs Daily Study</option>
            <option value="6 Hours Self-Study">6+ Hrs Exam Mode</option>
          </select>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGenerate}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{loading ? 'Generating Routine...' : 'AI Se Personal Time Table Banao'}</span>
        </button>

        {aiTable && (
          <div className="rounded-xl bg-[#232B45] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#F59E0B] uppercase">Your Custom AI Routine</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="!m-0 text-xs sm:text-sm text-slate-100 whitespace-pre-line leading-relaxed">
              {aiTable}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================================
// 7. 5-Part AI Photo Prompt Studio
// ============================================================================
type PhotoPreset = 'portrait' | 'cartoon' | 'product' | 'thumbnail';

const PHOTO_PRESETS: Record<
  PhotoPreset,
  { label: string; styleText: string; lighting: string; defaultScene: string }
> = {
  portrait: {
    label: 'Realistic Portrait',
    styleText: 'ultra-realistic DSLR portrait photography, 85mm lens, shallow depth of field',
    lighting: 'warm golden hour sunlight, natural skin texture, soft rim light',
    defaultScene: 'Young Indian creator wearing a casual denim jacket at a modern rooftop cafe in Delhi',
  },
  cartoon: {
    label: '3D Cartoon / Pixar',
    styleText: 'cute 3D animated character render, smooth clay texture, expressive eyes, vibrant colors',
    lighting: 'soft studio three-point lighting, clean rim glow',
    defaultScene: 'Happy smiling Indian boy holding a glowing smartphone with floating AI icons',
  },
  product: {
    label: 'Product Photo',
    styleText: 'commercial luxury product photography, crisp macro focus, minimalist pedestal',
    lighting: 'dramatic studio softbox lighting, subtle reflections',
    defaultScene: 'Matte black wireless earbuds resting on warm sandstone with water droplets',
  },
  thumbnail: {
    label: 'YouTube Thumbnail',
    styleText: 'high-contrast editorial graphic scene, bold composition, crisp focal subject',
    lighting: 'vibrant orange and cyan rim lighting, clean dark background for text space',
    defaultScene: 'Surprised tech creator pointing towards a glowing futuristic holographic screen',
  },
};

export function PhotoPromptStudioWidget() {
  const [preset, setPreset] = useState<PhotoPreset>('portrait');
  const [ratio, setRatio] = useState<'16:9' | '9:16' | '1:1'>('1:1');
  const [scene, setScene] = useState('');
  const [aiPrompt, setAiPrompt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const info = PHOTO_PRESETS[preset];
  const activeScene = scene.trim() || info.defaultScene;

  const builtPrompt = useMemo(() => {
    if (aiPrompt) return aiPrompt;
    return `${activeScene}, ${info.styleText}, ${info.lighting}, sharp focus, 4K detailed composition, aspect ratio ${ratio}, clean natural hands and face, no watermark, no blurry text.`;
  }, [aiPrompt, activeScene, info, ratio]);

  const handlePolish = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Write one crisp, high-detail English image generation prompt (max 55 words) for Google Gemini, Leonardo AI, or Midjourney. Style: ${info.label}. Aspect ratio: ${ratio}. User idea: "${activeScene}". Follow Subject + Setting + Lighting + Camera/Style + Quality. Include negative guidance like no watermark/distorted hands. Output ONLY the prompt, zero em-dashes.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiPrompt(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(builtPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="5-Part AI Photo Prompt Studio"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#1A2138] text-white p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1 pb-4 border-b border-white/10">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B] flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>5-Part Photo Prompt Builder</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-white">
          Apna Pro AI Photo Prompt 5 Seconds Me Banao
        </h3>
        <p className="!m-0 text-xs text-slate-300">
          Style aur ratio pick karo, apna scene Hinglish me likho aur copy-ready prompt Gemini ya Leonardo me paste kar do.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(PHOTO_PRESETS) as PhotoPreset[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setPreset(key);
              setAiPrompt(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              preset === key ? 'bg-[#E8681C] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            {PHOTO_PRESETS[key].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label htmlFor="pp-scene" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Kya Photo Banani Hai? (Hindi/English me likho)
          </label>
          <input
            id="pp-scene"
            type="text"
            value={scene}
            onChange={(e) => {
              setScene(e.target.value);
              setAiPrompt(null);
            }}
            placeholder="Example: Chai peeta hua young freelancer mountain balcony par..."
            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="pp-ratio" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Aspect Ratio
          </label>
          <select
            id="pp-ratio"
            value={ratio}
            onChange={(e) => {
              setRatio(e.target.value as '16:9' | '9:16' | '1:1');
              setAiPrompt(null);
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
          >
            <option value="1:1">1:1 (Instagram DP / Post)</option>
            <option value="9:16">9:16 (Reels / Wallpaper)</option>
            <option value="16:9">16:9 (YouTube Thumbnail)</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl bg-[#232B45] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {aiPrompt ? 'AI Polished Prompt Ready' : 'Instant 5-Part Prompt'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handlePolish}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
              <span>{loading ? 'Polishing...' : 'AI Se Enhance Karo'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Prompt'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 whitespace-pre-line leading-relaxed select-all">
          {builtPrompt}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 8. Interactive AI Study Explainer & Active Recall Quiz Generator
// ============================================================================
type StudyMode = 'explain' | 'mcq' | 'notes';

export function AiStudyQuizBuilderWidget() {
  const [mode, setMode] = useState<StudyMode>('mcq');
  const [level, setLevel] = useState('Class 10 / 12 Board');
  const [topic, setTopic] = useState('');
  const [output, setOutput] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeTopic = topic.trim() || 'Ohm Law in Physics';

  const quickPrompt = useMemo(() => {
    if (output) return output;
    if (mode === 'explain') {
      return `Mujhe "${activeTopic}" bilkul simple Hinglish me (${level} level) samjhao. Pehle 2 line ka easy meaning batao, phir ek real-life example do, aur last me 3 key points likho jo exam me yaad rahein.`;
    }
    if (mode === 'notes') {
      return `"${activeTopic}" ke crisp short revision notes (${level} level) banao. Har bullet max 1 line ka ho, important formulas ya dates bold karo, aur end me 2 common exam mistakes add karo.`;
    }
    return `Mere liye "${activeTopic}" (${level} level) par 5 important MCQs banao. Pehle sirf questions aur 4 options dena, aur sabse niche answer key + 1 line ka simple reason likhna.`;
  }, [output, mode, activeTopic, level]);

  const handleRunAi = async () => {
    setLoading(true);
    try {
      const instruction =
        mode === 'explain'
          ? `Explain "${activeTopic}" for a ${level} student in friendly conversational Hinglish. Give a 2-line simple meaning, 1 relatable everyday example, and 3 quick revision bullets. Strictly NO em-dashes or en-dashes.`
          : mode === 'notes'
          ? `Write crisp short revision notes on "${activeTopic}" for a ${level} student in simple Hinglish. Include 5 short bullets and 2 exam mistakes to avoid. Strictly NO em-dashes or en-dashes.`
          : `Create 4 short exam-style MCQs on "${activeTopic}" for a ${level} student in simple Hinglish/English mix, with options A-D and a compact Answer Key at the bottom. Strictly NO em-dashes or en-dashes.`;

      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'generate', prompt: instruction }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setOutput(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(quickPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Interactive AI Study Helper & Quiz Generator"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#FAF0E1] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14] flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Interactive AI Study Tutor</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-[#171D2F]">
          Kisi Bhi Chapter Ko Yahan Easy Samjho Ya Quiz Banao
        </h3>
        <p className="!m-0 text-xs sm:text-sm text-[#4B5565]">
          Apna tough topic likho aur ek click me live Hinglish explanation, short notes ya practice MCQs generate karo.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: 'explain', label: 'Easy Explain' },
            { id: 'notes', label: 'Short Notes' },
            { id: 'mcq', label: 'Practice MCQs' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMode(tab.id);
              setOutput(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              mode === tab.id ? 'bg-[#E8681C] text-white' : 'bg-white text-[#171D2F] hover:bg-white/80'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setOutput(null);
            }}
            placeholder="Topic likho (e.g. Photosynthesis, Pythagoras Theorem, 1857 Revolt)..."
            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
          />
        </div>
        <select
          value={level}
          onChange={(e) => {
            setLevel(e.target.value);
            setOutput(null);
          }}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
        >
          <option value="Class 6-9">Class 6 to 9</option>
          <option value="Class 10 / 12 Board">Class 10 / 12 Board</option>
          <option value="College / B.Tech">College / Degree</option>
          <option value="SSC / UPSC / Competitive">Competitive Exam</option>
        </select>
      </div>

      <div className="rounded-xl bg-[#1A2138] text-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {output ? 'Live AI Tutor Answer' : 'Ready Study Prompt (Ya Seedha Answer Pao)'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleRunAi}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{loading ? 'Solving...' : 'Abhi Answer Pao'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm text-slate-100 whitespace-pre-line leading-relaxed select-all">
          {quickPrompt}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 9. Privacy-Safe AI Kundali Prompt Builder
// ============================================================================
type KundaliFocus = 'career' | 'marriage' | 'study' | 'finance';

const KUNDALI_FOCUS_LABELS: Record<KundaliFocus, { label: string; angle: string }> = {
  career: {
    label: 'Career & Job',
    angle: '10th house (karma), current Mahadasha/Antardasha, job vs business fit aur agle 12 months ke practical opportunities',
  },
  marriage: {
    label: 'Marriage & Match',
    angle: '7th house, Venus/Jupiter placement, compatibility strengths aur relationship communication ke practical tips',
  },
  study: {
    label: 'Study & Focus',
    angle: '4th aur 5th house, Mercury strength, distraction habits kam karne ke simple daily routines aur best stream focus',
  },
  finance: {
    label: 'Money & Growth',
    angle: '2nd aur 11th house, saving habits, risky decisions kab avoid karein aur steady income build karne ki direction',
  },
};

export function AiKundaliPromptBuilderWidget() {
  const [focus, setFocus] = useState<KundaliFocus>('career');
  const [customChart, setCustomChart] = useState('');
  const [copied, setCopied] = useState(false);

  const info = KUNDALI_FOCUS_LABELS[focus];
  const generatedPrompt = useMemo(() => {
    const chartPlaceholder =
      customChart.trim() ||
      '[Apna Lagna, Rashi, Nakshatra aur current Mahadasha yahan paste karo]';
    return `Mere paas Vedic Kundali chart data hai: ${chartPlaceholder}.
Mujhe simple aur realistic Hinglish me "${info.label}" ke baare me guide karo.
Focus areas: ${info.angle}.
Koi darane wali prediction ya mehenge upay mat batana. Sirf clear strengths, dhyan rakhne wali baatein aur 3 practical habits do jo main follow kar sakun.`;
  }, [customChart, info]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Privacy-Safe AI Kundali Prompt Builder"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#FAF0E1] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14] flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5" />
          <span>Safe Kundali Prompt Builder</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-[#171D2F]">
          Sahi AI Astrology Prompt 1 Click Me Banao
        </h3>
        <p className="!m-0 text-xs sm:text-sm text-[#4B5565]">
          Apni private birth details kisi random box me dene ke bajay, apna topic pick karo aur clean prompt ChatGPT ya Gemini me copy karo.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(KUNDALI_FOCUS_LABELS) as KundaliFocus[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFocus(k)}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              focus === k ? 'bg-[#E8681C] text-white' : 'bg-white text-[#171D2F] hover:bg-white/80'
            }`}
          >
            {KUNDALI_FOCUS_LABELS[k].label}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-white p-4 space-y-2.5">
        <div className="text-xs font-bold text-[#171D2F]">Optional: Apna Lagna / Rashi Note Add Karein</div>
        <input
          type="text"
          value={customChart}
          onChange={(e) => setCustomChart(e.target.value)}
          placeholder="Example: Mesh Lagna, Vrishabh Rashi, Shani Mahadasha..."
          className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FAF7F2] text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
        />
        <p className="!m-0 text-[11px] text-[#64748B]">
          Tip: Exact date, time aur city daalne se pehle kisi free Kundali app se planetary chart nikal kar paste karna zyada accurate result deta hai.
        </p>
      </div>

      <div className="rounded-xl bg-[#1A2138] text-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">Copy-Ready Astrology Prompt</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy Prompt'}</span>
          </button>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 whitespace-pre-line leading-relaxed select-all">
          {generatedPrompt}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 10. AI English Speaking Partner & Roleplay Builder
// ============================================================================
type EnglishGoal = 'daily' | 'interview' | 'office' | 'grammar';

const ENGLISH_SCENARIOS: Record<
  EnglishGoal,
  { label: string; promptIntro: string; sampleReply: string }
> = {
  daily: {
    label: 'Daily Conversation',
    promptIntro: 'Act as my friendly English speaking buddy. Ask me 1 easy daily life question at a time, wait for my reply, gently fix my grammar mistake in simple words, and then ask the next question.',
    sampleReply: 'Tip: ChatGPT app me Headphone / Voice icon dabakar roz 10 minute bina hesitation bolo.',
  },
  interview: {
    label: 'Job Interview Prep',
    promptIntro: 'Act as a polite HR interviewer taking my job interview. Ask 1 interview question at a time, rate my spoken answer out of 10, and show me a cleaner, more confident way to say the exact same answer.',
    sampleReply: 'Tip: Pehle apna introduction ("Tell me about yourself") voice mode me practice karo.',
  },
  office: {
    label: 'Office & Client Calls',
    promptIntro: 'Pretend to be my team manager or international client on a Zoom call. Keep the English polite and practical. Correct awkward sentences softly and teach 2 better office phrases after every 3 replies.',
    sampleReply: 'Tip: Short sentences ("Could we schedule...", "Let me clarify...") fluency jaldi badhate hain.',
  },
  grammar: {
    label: 'Sentence Fixer',
    promptIntro: 'Below is my English/Hinglish sentence. Fix the grammar, give 1 casual natural version and 1 polite professional version, and explain the main mistake in 1 simple Hinglish line:',
    sampleReply: 'Tip: Roz apni 5 WhatsApp chats ya emails AI se polish karwane se writing tez hoti hai.',
  },
};

export function EnglishSpeakingPartnerWidget() {
  const [goal, setGoal] = useState<EnglishGoal>('daily');
  const [userText, setUserText] = useState('');
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const info = ENGLISH_SCENARIOS[goal];
  const fullPrompt = useMemo(() => {
    if (aiResult) return aiResult;
    const customPart = userText.trim()
      ? `\n\nMy topic / sentence: "${userText.trim()}"`
      : '\n\nMy current level: Beginner (Hinglish comfortable). Start with Question 1 now.';
    return `${info.promptIntro}${customPart}`;
  }, [aiResult, info, userText]);

  const handlePracticeNow = async () => {
    setLoading(true);
    try {
      const target = userText.trim() || 'I wants to improve my spoken English for better job.';
      const instruction =
        goal === 'grammar'
          ? `Correct this sentence: "${target}". Give (1) Corrected Natural English, (2) Formal Office Version, and (3) 1-line simple Hinglish explanation of the mistake. Zero em-dashes.`
          : `Give a short 4-line English speaking practice dialogue for "${info.label}" about "${target}" plus 2 easy vocabulary phrases with simple Hindi meanings. Keep it friendly and beginner-friendly, zero em-dashes.`;
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'generate', prompt: instruction }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiResult(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Interactive AI English Speaking Partner"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#1A2138] text-white p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1 pb-4 border-b border-white/10">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B] flex items-center gap-1.5">
          <Languages className="w-3.5 h-3.5" />
          <span>Interactive AI English Coach</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-white">
          Apna Sentence Fix Karo Ya Live Speaking Prompt Pao
        </h3>
        <p className="!m-0 text-xs text-slate-300">
          Apna goal select karo, koi tooti-phooti English line likho aur instant natural upgrade + ChatGPT roleplay prompt pao.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(ENGLISH_SCENARIOS) as EnglishGoal[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setGoal(k);
              setAiResult(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              goal === k ? 'bg-[#E8681C] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            {ENGLISH_SCENARIOS[k].label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="eng-input" className="block text-xs font-semibold text-slate-300">
          Apni English Line Ya Topic Likho (Optional)
        </label>
        <input
          id="eng-input"
          type="text"
          value={userText}
          onChange={(e) => {
            setUserText(e.target.value);
            setAiResult(null);
          }}
          placeholder="Example: Yesterday I go to office late because traffic..."
          className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
        />
        <p className="!m-0 text-[11px] text-slate-300/90">{info.sampleReply}</p>
      </div>

      <div className="rounded-xl bg-[#232B45] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {aiResult ? 'Live AI Coach Feedback' : 'Copy-Paste Roleplay Prompt'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handlePracticeNow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
              <span>{loading ? 'Checking...' : 'Live Practice / Fix'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 whitespace-pre-line leading-relaxed select-all">
          {fullPrompt}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 11. Gemini AI Music & Lyria Prompt Builder
// ============================================================================
type MusicGenre = 'lofi' | 'bollywood' | 'rap' | 'cinematic';

const MUSIC_GENRES: Record<
  MusicGenre,
  { label: string; template: string }
> = {
  lofi: {
    label: 'Lo-Fi Study Chill',
    template: 'Warm chill Lo-Fi beats, 75 BPM, soft electric piano chords, gentle vinyl crackle, mellow sub-bass, calming late-night study vibe, instrumental track.',
  },
  bollywood: {
    label: 'Desi Acoustic / Pop',
    template: 'Modern Indian acoustic pop, 95 BPM, warm acoustic guitar strumming with subtle tabla groove and soft flute melody, uplifting romantic monsoon mood.',
  },
  rap: {
    label: 'Desi Hip-Hop / Beat',
    template: 'Hard-hitting Desi hip-hop trap beat, 130 BPM, punchy 808 bass, crisp hi-hats, subtle sitar riff sample, confident energetic gym/reel vibe.',
  },
  cinematic: {
    label: 'Reels Cinematic BG',
    template: 'Epic cinematic motivational background track, 110 BPM, building ambient synth pads, deep drums, emotional piano bridge, clean 30-second loop feel.',
  },
};

export function GeminiMusicPromptBuilderWidget() {
  const [genre, setGenre] = useState<MusicGenre>('lofi');
  const [mood, setMood] = useState('Calm & Focused');
  const [idea, setIdea] = useState('');
  const [aiTrack, setAiTrack] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const builtPrompt = useMemo(() => {
    if (aiTrack) return aiTrack;
    const base = MUSIC_GENRES[genre].template;
    const extra = idea.trim() ? ` Theme: ${idea.trim()}.` : '';
    return `Create a 30-second music track in style: ${base} Mood: ${mood}.${extra}`;
  }, [aiTrack, genre, mood, idea]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const themeText = idea.trim() || 'late night coding and rain outside window';
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Write 1 crisp AI music generation prompt (Genre: ${MUSIC_GENRES[genre].label}, Mood: ${mood}, Theme: "${themeText}") for Google Gemini Lyria / Suno AI, followed by 4 short Hinglish/English hook lines of sample lyrics if applicable. Zero em-dashes.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiTrack(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(builtPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Gemini AI Music Prompt Builder"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#FAF0E1] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14] flex items-center gap-1.5">
          <Music className="w-3.5 h-3.5" />
          <span>Interactive AI Music Prompt Builder</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-[#171D2F]">
          Gemini &amp; Lyria Ke Liye Clean Music Prompt Banao
        </h3>
        <p className="!m-0 text-xs sm:text-sm text-[#4B5565]">
          Apna genre aur mood select karo, phir copy-ready music prompt Gemini ya Suno me paste karke turant audio banao.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(MUSIC_GENRES) as MusicGenre[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setGenre(k);
              setAiTrack(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              genre === k ? 'bg-[#E8681C] text-white' : 'bg-white text-[#171D2F] hover:bg-white/80'
            }`}
          >
            {MUSIC_GENRES[k].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <input
            type="text"
            value={idea}
            onChange={(e) => {
              setIdea(e.target.value);
              setAiTrack(null);
            }}
            placeholder="Track theme likho (e.g. Travel reel, monsoon drive, podcast intro)..."
            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
          />
        </div>
        <select
          value={mood}
          onChange={(e) => {
            setMood(e.target.value);
            setAiTrack(null);
          }}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
        >
          <option value="Calm & Focused">Mood: Calm</option>
          <option value="Happy & Uplifting">Mood: Happy</option>
          <option value="High Energy & Bold">Mood: Energetic</option>
          <option value="Emotional & Soft">Mood: Emotional</option>
        </select>
      </div>

      <div className="rounded-xl bg-[#1A2138] text-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {aiTrack ? 'Custom AI Music Prompt + Lyrics' : 'Ready Gemini Music Prompt'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
              <span>{loading ? 'Composing...' : 'AI Se Lyrics + Prompt Pao'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 whitespace-pre-line leading-relaxed select-all">
          {builtPrompt}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 12. Hinglish-to-Pro Gemini Photo Prompt Converter
// ============================================================================
type GeminiPhotoMood = 'selfie' | 'festival' | 'street' | 'cinematic';

const GEMINI_PHOTO_STYLES: Record<
  GeminiPhotoMood,
  { label: string; suffix: string; sampleIdea: string }
> = {
  selfie: {
    label: 'Selfie Upgrade',
    suffix: 'keep my face 100% identical to uploaded photo, natural skin pores, 85mm DSLR bokeh, soft golden sunlight, editorial portrait',
    sampleIdea: 'Boy standing on modern cafe rooftop during sunset wearing clean black jacket',
  },
  festival: {
    label: 'Desi Festival Look',
    suffix: 'traditional embroidered kurta look, warm marigold flower bokeh and glowing diyas in background, authentic Indian lighting, 4K sharp details',
    sampleIdea: 'Happy Indian youth celebrating Diwali on decorated terrace at twilight',
  },
  street: {
    label: 'Urban Street Style',
    suffix: 'candid 35mm street photography, crisp shadows, natural reflections, rainy evening neon glow, photorealistic textures',
    sampleIdea: 'Creator walking through colorful Jaipur market holding vintage camera',
  },
  cinematic: {
    label: 'Cinematic Hero Shot',
    suffix: 'dramatic rim lighting, shallow depth of field, movie still color grading, ultra-sharp eyes, clean hands and natural posture, no watermark',
    sampleIdea: 'Focused coder working in dark minimalist studio with warm desk lamp',
  },
};

export function GeminiPhotoConverterWidget() {
  const [mood, setMood] = useState<GeminiPhotoMood>('selfie');
  const [idea, setIdea] = useState('');
  const [aiPrompt, setAiPrompt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const preset = GEMINI_PHOTO_STYLES[mood];
  const finalPrompt = useMemo(() => {
    if (aiPrompt) return aiPrompt;
    const rawIdea = idea.trim() || preset.sampleIdea;
    return `${rawIdea}, ${preset.suffix}.`;
  }, [aiPrompt, idea, preset]);

  const handleConvert = async () => {
    setLoading(true);
    try {
      const rawIdea = idea.trim() || preset.sampleIdea;
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Convert this Hinglish/English photo idea into 1 clean, high-converting Google Gemini image prompt (max 55 words) in English with exact lighting, lens, framing, and policy-safe wording (no celebrity names, no watermark). Style preset: ${preset.label}. Idea: "${rawIdea}". Output ONLY the prompt, zero em-dashes.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiPrompt(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(finalPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Hinglish to Gemini Photo Prompt Converter"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#1A2138] text-white p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1 pb-4 border-b border-white/10">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B] flex items-center gap-1.5">
          <Wand2 className="w-3.5 h-3.5" />
          <span>Hinglish-to-Gemini Prompt Converter</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-white">
          Apne Simple Idea Ko Pro Gemini Photo Prompt Me Badlo
        </h3>
        <p className="!m-0 text-xs text-slate-300">
          Bas Hinglish me batao kaisi photo chahiye, yeh converter magic camera &amp; lighting keywords khud add kar dega.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(GEMINI_PHOTO_STYLES) as GeminiPhotoMood[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setMood(k);
              setAiPrompt(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              mood === k ? 'bg-[#E8681C] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            {GEMINI_PHOTO_STYLES[k].label}
          </button>
        ))}
      </div>

      <input
        type="text"
        value={idea}
        onChange={(e) => {
          setIdea(e.target.value);
          setAiPrompt(null);
        }}
        placeholder="Example: Meri selfie ko royal wedding palace background aur warm light me banao..."
        className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
      />

      <div className="rounded-xl bg-[#232B45] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {aiPrompt ? 'Pro Converted Gemini Prompt' : 'Instant Upgraded Prompt'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleConvert}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
              <span>{loading ? 'Converting...' : 'AI Se Pro Convert Karo'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Prompt'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 whitespace-pre-line leading-relaxed select-all">
          {finalPrompt}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 13. DeepSeek R1 & Coding Prompt Lab
// ============================================================================
type DeepSeekMode = 'reasoning' | 'coding' | 'writing' | 'freelance';
type DeepSeekEnv = 'web' | 'ollama' | 'api';

const DEEPSEEK_MODES: Record<DeepSeekMode, { label: string; sample: string; template: string }> = {
  reasoning: {
    label: 'R1 Reasoning',
    sample: 'Small YouTube channel ko 90 din me 10K subscribers tak pahunchane ka step-by-step math aur content plan banao',
    template: 'Think step by step before answering. Show assumptions, break the problem into clear milestones, highlight edge cases, and finish with a crisp action checklist in simple Hinglish.',
  },
  coding: {
    label: 'Coding & Debug',
    sample: 'Python me CSV file clean karke duplicate rows hatane aur report save karne ka fast script likho',
    template: 'Act as a senior software engineer. Write clean, well-commented production code, explain the logic briefly in simple Hinglish, list common bugs to avoid, and include one quick test example.',
  },
  writing: {
    label: 'Hindi Content',
    sample: 'Beginners ke liye mutual fund SIP par 600 words ka easy Hinglish guide outline likho',
    template: 'Write in clear, conversational Hinglish without robotic phrasing. Use short 2-line paragraphs, real examples, bullet takeaways, and zero unnecessary jargon.',
  },
  freelance: {
    label: 'Freelance Pitch',
    sample: 'Local dentist clinic ke liye AI chatbot aur booking page pitch proposal banao',
    template: 'Create a sharp client-ready proposal with: problem statement, 3 deliverables, timeline, realistic INR pricing options, and a short polite follow-up message.',
  },
};

export function DeepSeekPromptLabWidget() {
  const [mode, setMode] = useState<DeepSeekMode>('reasoning');
  const [env, setEnv] = useState<DeepSeekEnv>('web');
  const [task, setTask] = useState('');
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const envHint =
    env === 'ollama'
      ? 'Keep response concise and structured for local Ollama model memory.'
      : env === 'api'
        ? 'Return cleanly formatted output suitable for JSON/API parsing.'
        : 'Format output cleanly with short headings and bullet points for quick reading.';

  const finalPrompt = useMemo(() => {
    if (aiResult) return aiResult;
    const preset = DEEPSEEK_MODES[mode];
    const userTask = task.trim() || preset.sample;
    return `Task: ${userTask}\n\nInstructions: ${preset.template} ${envHint}`;
  }, [aiResult, mode, task, envHint]);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const preset = DEEPSEEK_MODES[mode];
      const userTask = task.trim() || preset.sample;
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Create 1 crisp, copy-ready prompt tailored for DeepSeek (${preset.label}, Setup: ${env}) for this user task: "${userTask}". Output ONLY the final prompt (max 90 words), zero em-dashes, no intro text.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiResult(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(finalPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="DeepSeek Prompt Lab"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#FAF0E1] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14] flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5" />
          <span>Interactive DeepSeek Prompt Lab</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-[#171D2F]">
          DeepSeek R1 &amp; Coding Ke Liye Perfect Prompt Banao
        </h3>
        <p className="!m-0 text-xs sm:text-sm text-[#4B5565]">
          Apna mode aur setup chuno (Web, Ollama Local, ya API), task likho aur optimized prompt copy karke seedha DeepSeek me paste karo.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(DEEPSEEK_MODES) as DeepSeekMode[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setMode(k);
              setAiResult(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              mode === k ? 'bg-[#E8681C] text-white' : 'bg-white text-[#171D2F] hover:bg-white/80'
            }`}
          >
            {DEEPSEEK_MODES[k].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          type="text"
          value={task}
          onChange={(e) => {
            setTask(e.target.value);
            setAiResult(null);
          }}
          placeholder="Apna task likho (e.g. React login form bug fix, budget math)..."
          className="sm:col-span-2 w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
        />
        <select
          value={env}
          onChange={(e) => {
            setEnv(e.target.value as DeepSeekEnv);
            setAiResult(null);
          }}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
        >
          <option value="web">Setup: Web / App (Free)</option>
          <option value="ollama">Setup: Local Ollama</option>
          <option value="api">Setup: DeepSeek API</option>
        </select>
      </div>

      <div className="rounded-xl bg-[#1A2138] text-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {aiResult ? 'AI-Upgraded DeepSeek Prompt' : 'Ready-to-Use DeepSeek Prompt'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleUpgrade}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
              <span>{loading ? 'Optimizing...' : 'AI Se Upgrade Karo'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 whitespace-pre-line leading-relaxed select-all">
          {finalPrompt}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 14. Arena AI Video Battle Prompt Tester + 4-Step Visual Flow
// ============================================================================
type ArenaStyle = 'drone' | 'product' | 'street' | 'anime';

const ARENA_STYLES: Record<ArenaStyle, { label: string; sample: string; camera: string }> = {
  drone: {
    label: 'Cinematic Drone',
    sample: 'Misty Manali mountain highway at sunrise with a lone motorcycle curving along the valley',
    camera: 'Smooth FPV aerial pull-back drone shot, golden hour volumetric light, 24fps film motion, crisp horizon stability, zero morphing.',
  },
  product: {
    label: 'Product Ad',
    sample: 'Matte black wireless earbuds rotating on dark wet basalt stone with subtle water droplets',
    camera: 'Macro studio orbit shot, dramatic rim lighting, slow-motion water shimmer, ultra-sharp commercial product finish, no text artifacts.',
  },
  street: {
    label: 'Desi Street Scene',
    sample: 'Evening rain in colorful Jaipur bazaar reflecting warm lantern glow on cobblestones',
    camera: 'Handheld 35mm gimbal tracking shot, natural human walking physics, wet asphalt reflections, realistic Bollywood-grade color grading.',
  },
  anime: {
    label: 'Anime Action',
    sample: 'Young hero standing on a windy rooftop over a glowing neon city as rain pours',
    camera: 'Dynamic sweeping anime camera pan, flowing jacket cloth physics, vibrant cel-shaded lighting, high-frame fluidity, dramatic mood.',
  },
};

const ARENA_STEPS = [
  { num: '1', title: 'Open Video Arena', desc: 'arena.ai kholo aur Video tab select karo' },
  { num: '2', title: 'Same Prompt Daalo', desc: 'Camera + motion + lighting ek saath likho' },
  { num: '3', title: 'Compare A vs B', desc: 'Physics, face stability aur speed check karo' },
  { num: '4', title: 'Vote & Pick Winner', desc: 'Best model reveal dekh kar export karo' },
];

export function ArenaVideoPromptTesterWidget() {
  const [style, setStyle] = useState<ArenaStyle>('drone');
  const [scene, setScene] = useState('');
  const [duration, setDuration] = useState('5s Vertical Reel (9:16)');
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const builtPrompt = useMemo(() => {
    if (aiResult) return aiResult;
    const preset = ARENA_STYLES[style];
    const desc = scene.trim() || preset.sample;
    return `${desc}. ${preset.camera} Format: ${duration}. High temporal consistency, smooth motion, natural lighting.`;
  }, [aiResult, style, scene, duration]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const preset = ARENA_STYLES[style];
      const desc = scene.trim() || preset.sample;
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Write 1 crisp English AI video generation prompt (max 55 words) for blind A/B testing on Arena AI (style: ${preset.label}, format: ${duration}). Scene: "${desc}". Include exact camera movement, subject physics, and lighting. Output ONLY the prompt, zero em-dashes.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiResult(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(builtPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="Arena AI Video Battle Prompt Builder"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#1A2138] text-white p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1 pb-4 border-b border-white/10">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B] flex items-center gap-1.5">
          <Trophy className="w-3.5 h-3.5" />
          <span>Arena AI Video Battle Workflow &amp; Prompt Tester</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-white">
          A/B Model Battle Ke Liye Fair Video Prompt Banao
        </h3>
        <p className="!m-0 text-xs text-slate-300">
          Do top AI video models ko sahi se compare karne ke liye ek structured prompt use karo jisme camera, physics aur format clear ho.
        </p>
      </div>

      {/* Clean 4-Step Visual Workflow Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {ARENA_STEPS.map((st) => (
          <div key={st.num} className="rounded-xl bg-white/10 p-3 space-y-1">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#E8681C] text-white text-[11px] font-bold">
              {st.num}
            </span>
            <div className="text-xs font-bold text-white leading-tight">{st.title}</div>
            <div className="text-[11px] text-slate-300 leading-snug">{st.desc}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(ARENA_STYLES) as ArenaStyle[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setStyle(k);
              setAiResult(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              style === k ? 'bg-[#E8681C] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            {ARENA_STYLES[k].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          type="text"
          value={scene}
          onChange={(e) => {
            setScene(e.target.value);
            setAiResult(null);
          }}
          placeholder="Video scene likho (e.g. Tiger walking through foggy forest)..."
          className="sm:col-span-2 w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
        />
        <select
          value={duration}
          onChange={(e) => {
            setDuration(e.target.value);
            setAiResult(null);
          }}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white text-xs sm:text-sm font-medium text-[#171D2F] focus:outline-none"
        >
          <option value="5s Vertical Reel (9:16)">9:16 Reel / Short (5s)</option>
          <option value="5s Landscape (16:9)">16:9 YouTube (5s)</option>
          <option value="8s Cinematic Wide (16:9)">16:9 Cinematic (8s)</option>
        </select>
      </div>

      <div className="rounded-xl bg-[#232B45] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {aiResult ? 'Pro Arena Test Prompt' : 'Battle-Ready Video Prompt'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
              <span>{loading ? 'Generating...' : 'AI Se Polish Karo'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 whitespace-pre-line leading-relaxed select-all">
          {builtPrompt}
        </p>
      </div>
    </section>
  );
}

// ============================================================================
// 15. No-Code AI Website Blueprint Builder + Launch Roadmap
// ============================================================================
type SiteGoal = 'business' | 'portfolio' | 'blog' | 'store';

const SITE_GOALS: Record<SiteGoal, { label: string; sections: string; sample: string; recommended: string }> = {
  business: {
    label: 'Local Business',
    sections: 'Hero + WhatsApp CTA, Services Grid, Pricing / Packages, Google Map & Reviews, Contact Form',
    sample: 'Jaipur based home interior design studio targeting middle-class families',
    recommended: 'Hostinger AI Website Builder ya Durable',
  },
  portfolio: {
    label: 'Portfolio / Freelance',
    sections: 'Clean Hero Intro, Top 4 Case Studies, Skills & Tools, Client Testimonials, Book a Call',
    sample: 'Video editor aur motion graphics freelancer serving YouTube creators',
    recommended: 'Framer AI ya Base44',
  },
  blog: {
    label: 'Blog / Content Site',
    sections: 'Category Navbar, Featured Guide Hero, Latest Articles Grid, Newsletter Box, About/Policy Footer',
    sample: 'Simple Hindi tech & personal finance tutorial blog for mobile users',
    recommended: 'WordPress + Elementor AI ya Next.js + Cursor',
  },
  store: {
    label: 'Online Store',
    sections: 'Offer Banner, Bestsellers Grid, Trust Badges, COD & UPI Checkout Info, FAQ & Return Policy',
    sample: 'Handmade organic skincare and herbal soap brand in India',
    recommended: 'Shopify Magic ya WooCommerce + Hostinger AI',
  },
};

const SITE_LAUNCH_STEPS = [
  { num: '1', title: 'Goal & Niche', desc: 'Target user aur main CTA finalize karo' },
  { num: '2', title: 'AI Design Draft', desc: 'Ek strong prompt se clean layout banao' },
  { num: '3', title: 'SEO & Real Copy', desc: 'H1, meta, speed aur mobile check karo' },
  { num: '4', title: 'Domain & Launch', desc: 'SSL, HTTPS aur Search Console jodo' },
];

export function AiWebsiteBlueprintBuilderWidget() {
  const [goal, setGoal] = useState<SiteGoal>('business');
  const [niche, setNiche] = useState('');
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const preset = SITE_GOALS[goal];
  const blueprint = useMemo(() => {
    if (aiResult) return aiResult;
    const brand = niche.trim() || preset.sample;
    return `Build a modern, mobile-first ${preset.label} website for: ${brand}.\n\nRequired Sections: ${preset.sections}.\nStyle: Clean editorial layout, fast loading, crisp contrast, Hindi/English friendly typography, clear single CTA.\nRecommended Builder: ${preset.recommended}.`;
  }, [aiResult, niche, preset]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const brand = niche.trim() || preset.sample;
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          prompt: `Write a compact, copy-ready AI website builder prompt (max 85 words) for a ${preset.label} website about "${brand}". Include sections, mobile-first layout, SEO title suggestion, and primary call-to-action. Simple English/Hinglish, zero em-dashes.`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) setAiResult(data.prompt);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(blueprint);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      aria-label="AI Website Blueprint Builder"
      data-widget-ui="true"
      className="not-prose my-7 rounded-2xl bg-[#FAF0E1] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#D95D14] flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5" />
          <span>Interactive AI Website Blueprint Builder</span>
        </div>
        <h3 className="!m-0 text-lg sm:text-xl font-bold tracking-tight text-[#171D2F]">
          Apni Website Ka Exact Sitemap &amp; AI Builder Prompt Banao
        </h3>
        <p className="!m-0 text-xs sm:text-sm text-[#4B5565]">
          Website type chuno aur apna business idea likho, yeh tool turant builder-ready prompt aur recommended platform bata dega.
        </p>
      </div>

      {/* Clean 4-Step Launch Roadmap */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {SITE_LAUNCH_STEPS.map((st) => (
          <div key={st.num} className="rounded-xl bg-white p-3 space-y-1">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#1A2138] text-white text-[11px] font-bold">
              {st.num}
            </span>
            <div className="text-xs font-bold text-[#171D2F] leading-tight">{st.title}</div>
            <div className="text-[11px] text-[#4B5565] leading-snug">{st.desc}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(SITE_GOALS) as SiteGoal[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setGoal(k);
              setAiResult(null);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              goal === k ? 'bg-[#E8681C] text-white' : 'bg-white text-[#171D2F] hover:bg-white/80'
            }`}
          >
            {SITE_GOALS[k].label}
          </button>
        ))}
      </div>

      <input
        type="text"
        value={niche}
        onChange={(e) => {
          setNiche(e.target.value);
          setAiResult(null);
        }}
        placeholder="Apna brand ya business idea likho (e.g. Coaching institute in Patna, Cafe site)..."
        className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-white text-xs sm:text-sm text-[#171D2F] placeholder-[#64748B] focus:outline-none"
      />

      <div className="rounded-xl bg-[#1A2138] text-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F59E0B]">
            {aiResult ? 'Custom AI Website Prompt' : 'Builder-Ready Blueprint Prompt'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />}
              <span>{loading ? 'Building...' : 'AI Se Custom Banao'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>
        <p className="!m-0 text-xs sm:text-sm font-mono text-white/95 whitespace-pre-line leading-relaxed select-all">
          {blueprint}
        </p>
      </div>
    </section>
  );
}

export function renderSeoClusterWidget(widgetId: string) {
  switch (widgetId) {
    case 'ai-voice-monetize-checker':
      return <AiVoiceMonetizeCheckerWidget />;
    case 'free-photo-tool-picker':
      return <FreePhotoAppPickerWidget />;
    case 'gemini-video-prompt-studio':
      return <GeminiVideoPromptStudioWidget />;
    case 'content-ai-brief-builder':
      return <ContentAiBriefBuilderWidget />;
    case 'video-earning-calculator':
      return <VideoEarningCalculatorWidget />;
    case 'ai-timetable-builder':
      return <AiTimetableBuilderWidget />;
    case 'photo-prompt-studio':
      return <PhotoPromptStudioWidget />;
    case 'ai-study-quiz-builder':
      return <AiStudyQuizBuilderWidget />;
    case 'ai-kundali-prompt-builder':
      return <AiKundaliPromptBuilderWidget />;
    case 'english-speaking-partner':
      return <EnglishSpeakingPartnerWidget />;
    case 'gemini-music-prompt-builder':
      return <GeminiMusicPromptBuilderWidget />;
    case 'gemini-photo-prompt-converter':
      return <GeminiPhotoConverterWidget />;
    case 'deepseek-prompt-lab':
      return <DeepSeekPromptLabWidget />;
    case 'arena-video-prompt-tester':
      return <ArenaVideoPromptTesterWidget />;
    case 'ai-website-blueprint-builder':
      return <AiWebsiteBlueprintBuilderWidget />;
    default:
      return null;
  }
}
