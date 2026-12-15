'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Copy,
  Check,
  SlidersHorizontal,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Wrench,
  CheckCircle2,
  RotateCcw,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';

type ToolGoal = 'face-match' | 'mobile-speed' | 'free-unlimited' | 'reel-video';
type DeviceType = 'mobile' | 'desktop';
type RefMode = 'single-selfie' | 'dual-merge';

interface ToolRecommendation {
  name: string;
  bestFor: string;
  dailyFreeLimit: string;
  faceAccuracy: string;
  avgTime: string;
  workflowTip: string;
  steps: string[];
}

const TOOL_RECOMMENDATIONS: Record<ToolGoal, ToolRecommendation> = {
  'face-match': {
    name: 'ChatGPT (GPT Image / GPT-4o)',
    bestFor: '90–95% Real Facial Feature Preservation',
    dailyFreeLimit: '2–3 Free Images / Day (Plus higher)',
    faceAccuracy: 'Very High (9.5 / 10)',
    avgTime: '25 – 40 sec',
    workflowTip:
      'Prompt ke aakhri mein "preserve exact facial structure, skin tone, and beard/hairline from uploaded selfie without beautification" zaroor add karein.',
    steps: [
      'ChatGPT app ya web par naya chat kholein aur "+" icon se apni clear front-facing selfie upload karein.',
      'Theme ke hisaab se Prompt Studio se generated prompt paste karein aur aspect ratio (4:5 ya 9:16) mention karein.',
      'Agar skin tone thoda change lage to follow-up reply mein likhein: "Keep my exact face and skin texture unchanged, only improve suit fabric."',
    ],
  },
  'mobile-speed': {
    name: 'Google Gemini (Imagen / Gemini Image)',
    bestFor: 'Instant Mobile Editing & Natural Hindi Prompts',
    dailyFreeLimit: 'Generous Daily Free Quota',
    faceAccuracy: 'High (8.5 / 10)',
    avgTime: '10 – 18 sec',
    workflowTip:
      'Gemini lighting aur warm Indian skin tones ko natural rakhta hai; Dual-Image reference ke saath sharp results milte hain.',
    steps: [
      'Google Gemini app open karein aur camera/gallery button se apni sharp daylight selfie attach karein.',
      'Agar Sheru Bhai ka exact character look chahiye to dual reference (apni selfie + Sheru Bhai reference) upload karein.',
      'Image generate hone ke baad Full-Resolution preview open karke seedhe device mein save karein.',
    ],
  },
  'free-unlimited': {
    name: 'Bing Image Creator & SeaArt AI',
    bestFor: 'High-Volume Experimentation Without Paid Plan',
    dailyFreeLimit: '15 Boosts / Day (Bing) + Daily Credits (SeaArt)',
    faceAccuracy: 'Medium-High (7.5 / 10)',
    avgTime: '15 – 30 sec',
    workflowTip:
      'Bing direct scene background aur lighting banane ke liye badhiya hai; SeaArt AI mein aap Face-Swap / Reference strength slider 0.75 par set kar sakte hain.',
    steps: [
      'Microsoft account se Bing Image Creator ya SeaArt AI open karein.',
      'Agar face reference upload option use kar rahe hain to Reference Weight 70–80% ke beech rakhein.',
      'Multiple variations generate karke sabse sharp eyes aur natural hands wala output choose karein.',
    ],
  },
  'reel-video': {
    name: 'Google Flow / Grok Imagine / Dreamina',
    bestFor: 'Photo-to-Reel 5-Second Cinematic Animation',
    dailyFreeLimit: 'Free Daily Video Credits Available',
    faceAccuracy: 'Depends on Input Still Photo',
    avgTime: '45 – 90 sec',
    workflowTip:
      'Hamesha pehle ChatGPT ya Gemini se perfect still photo banayein, phir us HD photo ko Image-to-Video tool mein animate karein.',
    steps: [
      'Apni best Sheru Bhai still photo ko 9:16 vertical ratio mein crop ya generate karein.',
      'Dreamina ya Grok ke Image-to-Video box mein upload karke "slow camera push-in, subtle blink and suit movement, keep faces locked" likhein.',
      'Export karne ke baad Instagram Reels par "Add AI Label" toggle ON karke trending audio lagayein.',
    ],
  },
};

export function SheruToolFinderWidget() {
  const [goal, setGoal] = useState<ToolGoal>('face-match');
  const [device, setDevice] = useState<DeviceType>('mobile');
  const [refMode, setRefMode] = useState<RefMode>('single-selfie');

  const activeTool = TOOL_RECOMMENDATIONS[goal];

  const deviceNote =
    device === 'mobile'
      ? refMode === 'dual-merge'
        ? 'Mobile Tip: Dono photos ek sath attach karne ke baad prompt mein "Left person is Reference Image 1, Sheru Bhai is Reference Image 2" zaroor likhein.'
        : 'Mobile Tip: Gallery se original camera photo (WhatsApp compressed nahi) upload karein taaki face details blur na hon.'
      : refMode === 'dual-merge'
      ? 'Desktop Tip: Web browser mein 1080p+ uncompressed PNG/JPG drag-drop karne se jawline aur eyes ka match aur crisp aata hai.'
      : 'Desktop Tip: Browser par output ko right-click "Save image" ya Download button se original resolution mein save karein.';

  return (
    <section
      aria-label="Sheru Bhai AI Tool Finder"
      data-widget-ui="true"
      className="not-prose my-8 rounded-2xl border border-orange-200 bg-white shadow-xs overflow-hidden"
    >
      <div className="px-5 py-4 bg-orange-50/70 border-b border-orange-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-950 leading-snug !m-0">
              Interactive Tool Matchmaker: Aapke Liye Kaunsa AI Tool Best Hai?
            </h3>
            <p className="text-xs text-slate-600 !m-0">
              Apni priority, device aur selfie mode select karke tested tool &amp; workflow dekhein
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">1. Aapki Main Priority</div>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: 'face-match', label: 'Real Face Match' },
                  { id: 'mobile-speed', label: 'Fast Mobile' },
                  { id: 'free-unlimited', label: 'Free Trials' },
                  { id: 'reel-video', label: 'Video Reel' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setGoal(item.id)}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    goal === item.id
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">2. Device</div>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: 'mobile', label: 'Android / iPhone' },
                  { id: 'desktop', label: 'PC / Laptop' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDevice(item.id)}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    device === item.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">3. Reference Method</div>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: 'single-selfie', label: 'Single Selfie' },
                  { id: 'dual-merge', label: 'Dual Photo Merge' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRefMode(item.id)}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    refMode === item.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <div className="text-xs font-semibold text-orange-700">Recommended Tool</div>
              <div className="text-lg font-extrabold text-slate-950">{activeTool.name}</div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 tabular-nums">
              <span>
                Match: <strong className="text-slate-950">{activeTool.faceAccuracy}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Time: <strong className="text-slate-950">{activeTool.avgTime}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Free Quota: <strong className="text-slate-950">{activeTool.dailyFreeLimit}</strong>
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800">
              Best For: <span className="font-medium text-slate-700">{activeTool.bestFor}</span>
            </div>
            <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-800 !my-2">
              {activeTool.steps.map((step, idx) => (
                <li key={idx} className="!my-1 leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-lg border border-orange-200 bg-orange-50/60 px-3.5 py-2.5 text-xs text-slate-800 leading-relaxed space-y-1">
            <div>
              <strong className="text-orange-800">Tested Tip:</strong> {activeTool.workflowTip}
            </div>
            <div className="text-slate-700">{deviceNote}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

type SceneId = 'mansion' | 'suv' | 'room-selfie' | 'haveli' | 'group';
type SubjectStyle = 'boy-suit' | 'boy-casual' | 'girl-traditional' | 'girl-western' | 'friends';
type RatioId = '4:5' | '9:16' | '1:1' | '16:9';

const SCENE_PROMPTS: Record<SceneId, { label: string; setting: string }> = {
  mansion: {
    label: 'Royal Mansion Terrace',
    setting:
      'inside a sunlit luxury marble penthouse lounge with warm golden ambient lights, velvet sofa, and soft city skyline bokeh behind',
  },
  suv: {
    label: 'Black SUV Bodyguard Vibe',
    setting:
      'standing beside a glossy black luxury SUV outdoors at golden hour with dramatic rim lighting and cinematic shallow depth of field',
  },
  'room-selfie': {
    label: 'Cozy Room Candid Selfie',
    setting:
      'in a modern warm-lit bedroom studio taking a natural front-camera smartphone selfie together, candid relaxed expression',
  },
  haveli: {
    label: 'Desi Heritage Haveli',
    setting:
      'at the sandstone courtyard of a royal Rajasthani haveli with carved arches, warm lantern glow, and festive golden dusk atmosphere',
  },
  group: {
    label: 'Squad Celebration Frame',
    setting:
      'at an upscale rooftop evening celebration with warm string lights, festive energy, and wide balanced group framing',
  },
};

const SUBJECT_PROMPTS: Record<SubjectStyle, { label: string; desc: string }> = {
  'boy-suit': {
    label: 'Boys Formal Suit',
    desc: 'a stylish young Indian man wearing a tailored charcoal-black or ivory blazer over a crisp open-collar shirt and subtle wristwatch',
  },
  'boy-casual': {
    label: 'Boys Streetwear Hoodie',
    desc: 'a young Indian man in clean modern streetwear overshirt and relaxed denim holding the smartphone naturally for a selfie',
  },
  'girl-traditional': {
    label: 'Girls Traditional Ethnic',
    desc: 'a graceful young Indian woman wearing an embroidered festive lehenga or pastel silk kurta with natural soft makeup',
  },
  'girl-western': {
    label: 'Girls Modern Western',
    desc: 'a confident young Indian woman dressed in a smart tailored beige trench blazer and sleek casual outfit',
  },
  friends: {
    label: 'Friends Group Look',
    desc: 'me standing in the center alongside two close friends in smart festive casuals smiling naturally toward the camera',
  },
};

export function SheruPromptBuilderWidget() {
  const [scene, setScene] = useState<SceneId>('mansion');
  const [subject, setSubject] = useState<SubjectStyle>('boy-suit');
  const [sheruOutfit, setSheruOutfit] = useState<'white-suit' | 'black-tux' | 'royal-kurta'>('white-suit');
  const [ratio, setRatio] = useState<RatioId>('4:5');
  const [strictFaceLock, setStrictFaceLock] = useState(true);
  const [extraDetail, setExtraDetail] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiOptimizedPrompt, setAiOptimizedPrompt] = useState<string | null>(null);

  const generatedPrompt = useMemo(() => {
    if (aiOptimizedPrompt) return aiOptimizedPrompt;
    const sheruLook =
      sheruOutfit === 'white-suit'
        ? 'a charismatic anthropomorphic lion character ("Sheru Bhai") with a thick golden mane wearing a crisp tailored ivory-white three-piece suit, dark aviator sunglasses, and a subtle gold chain'
        : sheruOutfit === 'black-tux'
        ? 'a charismatic anthropomorphic lion character ("Sheru Bhai") wearing an all-black tailored tuxedo, sleek dark sunglasses, and a classic gold watch'
        : 'a charismatic anthropomorphic lion character ("Sheru Bhai") wearing an embroidered ivory royal bandhgala kurta with subtle gold buttons and dark sunglasses';

    const ratioText =
      ratio === '4:5'
        ? '4:5 vertical portrait aspect ratio framed from waist up for Instagram feed'
        : ratio === '9:16'
        ? '9:16 tall vertical composition optimized for Instagram Reels and Stories'
        : ratio === '1:1'
        ? '1:1 square centered framing ideal for profile photo'
        : '16:9 cinematic wide horizontal composition';

    const faceLockDirective = strictFaceLock
      ? 'STRICT IDENTITY LOCK: Preserve the exact facial bone structure, eyes, nose, hairline, beard/skin tone, and natural expression of the uploaded reference selfie without altering age or beautifying features. Both subjects have natural five-fingered hands and realistic fabric texture.'
      : 'Keep realistic skin texture, natural lighting, and clean sharp facial focus.';

    const customLine = extraDetail.trim() ? ` Additional detail: ${extraDetail.trim()}.` : '';

    return `Create a photorealistic 35mm DSLR editorial photo of ${SUBJECT_PROMPTS[subject].desc} posing side-by-side with ${sheruLook}, ${SCENE_PROMPTS[scene].setting}. Composition: ${ratioText}, crisp focus, balanced warm burnt-orange and golden sunlight highlights.${customLine} ${faceLockDirective}`;
  }, [scene, subject, sheruOutfit, ratio, strictFaceLock, extraDetail, aiOptimizedPrompt]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    } catch {}
  };

  const handleAiOptimize = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/generate-prompt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Enhance and optimize this AI photo prompt for maximum realism and face-lock accuracy: ${generatedPrompt}`,
          mode: 'generate',
        }),
      });
      const data = await res.json();
      if (res.ok && data.prompt) {
        setAiOptimizedPrompt(data.prompt);
      }
    } catch {} finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <section
        aria-label="Custom Sheru Bhai Prompt Generator"
        data-widget-ui="true"
        className="not-prose my-8 rounded-2xl border border-orange-200 bg-white shadow-xs overflow-hidden"
      >
        <div className="px-5 py-4 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white leading-snug !m-0">
                Custom Sheru Bhai Prompt Builder &amp; Real-Time AI
              </h3>
              <p className="text-xs text-slate-300 !m-0">
                Apna scene select karein aur AI se live prompt optimize karwayein
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setScene('mansion');
              setSubject('boy-suit');
              setSheruOutfit('white-suit');
              setRatio('4:5');
              setStrictFaceLock(true);
              setExtraDetail('');
              setAiOptimizedPrompt(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="sheru-scene-select" className="block text-xs font-bold text-slate-700">
                Background Scene
              </label>
              <select
                id="sheru-scene-select"
                value={scene}
                onChange={(e) => {
                  setScene(e.target.value as SceneId);
                  setAiOptimizedPrompt(null);
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600/25 focus:border-orange-600"
              >
                {Object.entries(SCENE_PROMPTS).map(([id, item]) => (
                  <option key={id} value={id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sheru-subject-select" className="block text-xs font-bold text-slate-700">
                Aapka Look &amp; Outfit
              </label>
              <select
                id="sheru-subject-select"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value as SubjectStyle);
                  setAiOptimizedPrompt(null);
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600/25 focus:border-orange-600"
              >
                {Object.entries(SUBJECT_PROMPTS).map(([id, item]) => (
                  <option key={id} value={id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-700">Sheru Bhai Outfit</div>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    { id: 'white-suit', label: 'White Suit' },
                    { id: 'black-tux', label: 'Black Tux' },
                    { id: 'royal-kurta', label: 'Royal Kurta' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSheruOutfit(opt.id);
                      setAiOptimizedPrompt(null);
                    }}
                    className={`min-h-[38px] px-2 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      sheruOutfit === opt.id
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-700">Aspect Ratio (Social Format)</div>
              <div className="grid grid-cols-4 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {(['4:5', '9:16', '1:1', '16:9'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRatio(r);
                      setAiOptimizedPrompt(null);
                    }}
                    className={`min-h-[38px] px-2 py-1 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                      ratio === r
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label htmlFor="sheru-extra-input" className="block text-xs font-bold text-slate-700 mb-1.5">
                Optional Custom Detail (Watch, City, Props)
              </label>
              <input
                id="sheru-extra-input"
                type="text"
                value={extraDetail}
                onChange={(e) => {
                  setExtraDetail(e.target.value);
                  setAiOptimizedPrompt(null);
                }}
                placeholder="Jaise: holding iced coffee, Marine Drive night lights..."
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600/25 focus:border-orange-600"
              />
            </div>

            <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer mt-2 sm:mt-5">
              <input
                type="checkbox"
                checked={strictFaceLock}
                onChange={(e) => {
                  setStrictFaceLock(e.target.checked);
                  setAiOptimizedPrompt(null);
                }}
                className="mt-0.5 w-4 h-4 accent-orange-600 cursor-pointer"
              />
              <span className="text-xs text-slate-800 leading-snug">
                <strong className="block text-slate-950">Strict Face-Lock Guardrail ON</strong>
                Face badalne aur extra ungliyan aane se rokne ke liye anti-distortion rules add karein
              </span>
            </label>
          </div>

          <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-orange-900 tabular-nums">
                  Ready Prompt ({generatedPrompt.split(/\s+/).length} words)
                </span>
                {aiOptimizedPrompt && (
                  <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-extrabold rounded-full">
                    AI Enhanced ✨
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAiOptimize}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {aiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-orange-400" />}
                  <span>{aiLoading ? 'Optimizing...' : 'AI Enhance Prompt'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPrompt ? 'Copied Prompt!' : 'Copy Prompt'}</span>
                </button>
              </div>
            </div>
            <p className="text-xs sm:text-sm font-mono leading-relaxed text-slate-900 bg-white border border-orange-200/80 rounded-lg p-3.5 !my-0 select-all">
              {generatedPrompt}
            </p>
          </div>
        </div>
      </section>

      {/* CTA Box redirecting to Free Prompt Generator & Editor Tool */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-orange-600 to-amber-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1 text-center sm:text-left">
          <div className="text-xs font-extrabold uppercase tracking-wider text-orange-200">
            Advanced Tool
          </div>
          <h4 className="text-lg sm:text-xl font-extrabold text-white">
            Need Custom Multi-Model Prompt Editing?
          </h4>
          <p className="text-xs sm:text-sm text-orange-100 max-w-xl">
            Hamare dedicated <strong>Free Prompt Generator and Prompt Editor</strong> par jayein jahan aap apne kisi bhi AI idea ko generate aur refiner kar sakte hain.
          </p>
        </div>
        <Link
          href="/free-prompt-generator-online"
          className="inline-flex items-center gap-2 px-6 py-3.5 bg-white text-orange-900 hover:bg-orange-50 font-extrabold rounded-2xl shadow-lg transition-colors whitespace-nowrap shrink-0 text-xs sm:text-sm"
        >
          <span>Open Prompt Editor</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

const CHECKLIST_ITEMS = [
  {
    id: 'lighting',
    label: 'Chehre par front ya natural daylight lighting hai (dark shadow nahi)',
    fix: 'Window ke samne khade hokar photo lein; peeche tez bulb ya dhoop hone par AI chehra dark aur blurred bana deta hai.',
  },
  {
    id: 'no-glasses',
    label: 'Aankhon par sunglasses, mask ya cap nahi hai',
    fix: 'AI sabse pehle aankhon aur eyebrows ke beech ki doori se pehchan lock karta hai. Normal clear selfie upload karein.',
  },
  {
    id: 'angle',
    label: 'Camera straight eye-level par hai (zyada side-profile nahi)',
    fix: '15–20 degree tak slight turn chalta hai, par 90-degree side pose mein AI doosre angle ka random chehra invent kar deta hai.',
  },
  {
    id: 'resolution',
    label: 'Original phone camera file hai (WhatsApp forward compressed nahi)',
    fix: 'WhatsApp par aayi photos ka resolution 60% tak ghat jata hai. Seedhe camera folder se 1MB+ photo select karein.',
  },
  {
    id: 'single-person',
    label: 'Input selfie mein sirf aapka akela clear face dikh raha hai',
    fix: 'Background mein extra log hone par model confuse hokar Sheru Bhai ke saath kisi teesre insaan ka face merge kar sakta hai.',
  },
];

const TROUBLESHOOT_ISSUES = [
  {
    id: 'face-change',
    title: 'Face 30–50% alag ban raha hai',
    cause: 'Prompt mein lighting/style keywords zyada heavy hain ya reference selfie blurry hai.',
    fixPrompt:
      'Keep my exact facial bone structure, nose bridge, eye shape, and skin tone 100% identical to Reference Image 1. Do not apply beauty filter or change age.',
  },
  {
    id: 'weird-hands',
    title: 'Haath ya ungliyan 6 dikh rahi hain',
    cause: 'Selfie angle mein phone pakadne ka pose clearly defined nahi tha.',
    fixPrompt:
      'Use waist-up portrait framing with hands relaxed in pockets or naturally holding smartphone with anatomically accurate five fingers.',
  },
  {
    id: 'lion-merge',
    title: 'Sheru Bhai aur mera chehra mix ho gaya',
    cause: 'AI ne ek hi subject par dono descriptions apply kar diye.',
    fixPrompt:
      'Two distinct subjects standing side by side: Left side is the exact human from my selfie; Right side is the lion character in a white suit.',
  },
  {
    id: 'policy-block',
    title: 'Policy warning ya generation fail aa rahi hai',
    cause: 'Prompt mein kisi celebrity naam, weapon, ya copyrighted logo ka zikr aa gaya.',
    fixPrompt:
      'Remove brand names like Lamborghini/Gucci and replace with "sleek black luxury SUV" and "tailored ivory designer suit".',
  },
];

export function SheruSelfieCheckerWidget() {
  const [tab, setTab] = useState<'checklist' | 'troubleshoot'>('checklist');
  const [checkedIds, setCheckedIds] = useState<string[]>(['lighting', 'no-glasses', 'angle']);
  const [activeIssueId, setActiveIssueId] = useState<string>('face-change');
  const [copiedFix, setCopiedFix] = useState(false);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const scorePct = Math.round((checkedIds.length / CHECKLIST_ITEMS.length) * 100);
  const scoreStatus =
    scorePct >= 80
      ? { label: 'Ready for 90%+ Face Match', tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
      : scorePct >= 60
      ? { label: 'Moderate Match — Fix Unchecked Items', tone: 'text-amber-800 bg-amber-50 border-amber-200' }
      : { label: 'High Face-Drift Risk — Replace Selfie', tone: 'text-red-700 bg-red-50 border-red-200' };

  const activeIssue =
    TROUBLESHOOT_ISSUES.find((i) => i.id === activeIssueId) || TROUBLESHOOT_ISSUES[0];

  const handleCopyFix = async () => {
    try {
      await navigator.clipboard.writeText(activeIssue.fixPrompt);
      setCopiedFix(true);
      setTimeout(() => setCopiedFix(false), 2000);
    } catch {}
  };

  return (
    <section
      aria-label="Selfie Readiness and Face-Lock Troubleshooter"
      data-widget-ui="true"
      className="not-prose my-8 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden"
    >
      <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-orange-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-950 leading-snug !m-0">
              Selfie Readiness &amp; Face-Lock Diagnostic
            </h3>
            <p className="text-xs text-slate-600 !m-0">
              Photo generate karne se pehle selfie check karein ya errors turant fix karein
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('checklist')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'checklist' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-700'
            }`}
          >
            Selfie Checklist
          </button>
          <button
            type="button"
            onClick={() => setTab('troubleshoot')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'troubleshoot' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-700'
            }`}
          >
            Fix Errors
          </button>
        </div>
      </div>

      {tab === 'checklist' ? (
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950 tabular-nums">
              {scorePct >= 80 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <span>Readiness Score: {scorePct}%</span>
            </div>
            <span className={`px-3 py-1 rounded-lg border text-xs font-bold ${scoreStatus.tone}`}>
              {scoreStatus.label}
            </span>
          </div>

          <div className="space-y-2.5">
            {CHECKLIST_ITEMS.map((item) => {
              const isChecked = checkedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isChecked ? 'border-slate-200 bg-white' : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleItem(item.id)}
                      className="mt-1 w-4 h-4 accent-orange-600 cursor-pointer shrink-0"
                    />
                    <div className="space-y-1 text-sm">
                      <div className="font-semibold text-slate-950">{item.label}</div>
                      {!isChecked && (
                        <div className="text-xs text-amber-900 leading-relaxed">
                          <strong>Fix:</strong> {item.fix}
                        </div>
                      )}
                    </div>
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {TROUBLESHOOT_ISSUES.map((issue) => (
              <button
                key={issue.id}
                type="button"
                onClick={() => setActiveIssueId(issue.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  activeIssueId === issue.id
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-orange-50'
                }`}
              >
                {issue.title}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
              <Wrench className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-950">Asli Wajah (Root Cause): </strong>
                {activeIssue.cause}
              </div>
            </div>

            <div className="rounded-lg border border-orange-200 bg-white p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-orange-700">Copy-Paste Recovery Line</span>
                <button
                  type="button"
                  onClick={handleCopyFix}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                >
                  {copiedFix ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFix ? 'Copied!' : 'Copy Fix'}</span>
                </button>
              </div>
              <p className="text-xs sm:text-sm font-mono text-slate-900 !my-0 leading-relaxed">
                {activeIssue.fixPrompt}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function renderSheruInteractiveWidget(widgetId: string) {
  switch (widgetId) {
    case 'sheru-tool-finder':
      return <SheruToolFinderWidget />;
    case 'sheru-prompt-builder':
      return <SheruPromptBuilderWidget />;
    case 'sheru-selfie-checker':
      return <SheruSelfieCheckerWidget />;
    default:
      return null;
  }
}
