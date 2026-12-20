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

export function renderSeoClusterWidget(widgetId: string) {
  switch (widgetId) {
    case 'ai-voice-monetize-checker':
      return <AiVoiceMonetizeCheckerWidget />;
    case 'free-photo-tool-picker':
      return <FreePhotoAppPickerWidget />;
    case 'gemini-video-prompt-studio':
      return <GeminiVideoPromptStudioWidget />;
    default:
      return null;
  }
}
