'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Play, Pause, RotateCcw, Download, Monitor, Smartphone, ArrowLeft } from 'lucide-react';
import {
  buildPromoScene,
  DURATION_SEC,
  EXPLAINER_BEATS,
  type PromoSceneController,
} from '@/lib/promo3dScene';

function getActiveBeat(t: number) {
  for (let i = EXPLAINER_BEATS.length - 1; i >= 0; i--) {
    if (t >= EXPLAINER_BEATS[i].start) return EXPLAINER_BEATS[i];
  }
  return EXPLAINER_BEATS[0];
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function Promo3DExplainerClient() {
  const stageRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controllerRef = useRef<PromoSceneController | null>(null);
  const timeRef = useRef<number>(0);
  const playingRef = useRef<boolean>(true);
  const verticalRef = useRef<boolean>(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isVertical, setIsVertical] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    verticalRef.current = isVertical;
  }, [isVertical]);

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controller = buildPromoScene(isSoftwareGl);
    controllerRef.current = controller;

    // Procedural Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    controller.scene.environment = envTex;
    pmrem.dispose();

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      renderer.setSize(w, h, false);
      controller.camera.aspect = w / h;
      controller.camera.updateProjectionMatrix();
    };
    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let frameId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let lastUiSync = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : 1;
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = (now?: number) => {
      if (disposed) return;
      const cur = typeof now === 'number' ? now : performance.now();
      const dt = Math.min(0.1, Math.max(0, (cur - lastTs) / 1000));
      lastTs = cur;

      if (playingRef.current) {
        timeRef.current += dt;
        if (timeRef.current > DURATION_SEC) {
          timeRef.current = 0;
        }
      }

      controller.applyTime(timeRef.current, verticalRef.current);
      renderer.render(controller.scene, controller.camera);

      if (cur - lastUiSync > 55) {
        lastUiSync = cur;
        setCurrentTime(timeRef.current);
      }

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controller.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleScrub = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(DURATION_SEC, val));
    timeRef.current = clamped;
    setCurrentTime(clamped);
    setIsPlaying(false);
  }, []);

  const handleReplay = useCallback(() => {
    timeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
  }, []);

  const handleDownloadWebm = useCallback(async () => {
    const renderer = rendererRef.current;
    const controller = controllerRef.current;
    if (!renderer || !controller || isRecording) return;

    if (typeof MediaRecorder === 'undefined') {
      setStatusMsg('Is browser mein direct video export supported nahi hai.');
      return;
    }

    setIsRecording(true);
    setIsPlaying(false);
    setStatusMsg('5-second video render ho rahi hai...');

    const outW = isVertical ? 720 : 1280;
    const outH = isVertical ? 1280 : 720;
    const comp = document.createElement('canvas');
    comp.width = outW;
    comp.height = outH;
    const ctx = comp.getContext('2d')!;

    const origSize = new THREE.Vector2();
    renderer.getSize(origSize);
    const origAspect = controller.camera.aspect;

    renderer.setSize(outW, outH, false);
    controller.camera.aspect = outW / outH;
    controller.camera.updateProjectionMatrix();

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const stream = comp.captureStream(30);
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_500_000 });
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const finished = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start();

    const fps = 30;
    const totalFrames = Math.round(DURATION_SEC * fps);
    for (let f = 0; f <= totalFrames; f++) {
      const t = (f / totalFrames) * DURATION_SEC;
      controller.applyTime(t, isVertical);
      renderer.render(controller.scene, controller.camera);
      ctx.drawImage(renderer.domElement, 0, 0, outW, outH);

      // Composite crisp editorial caption onto exported video
      const beat = getActiveBeat(t);
      const bottomPad = isVertical ? 130 : 62;
      ctx.save();
      const grad = ctx.createLinearGradient(0, outH - bottomPad - 170, 0, outH);
      grad.addColorStop(0, 'rgba(14,19,32,0)');
      grad.addColorStop(1, 'rgba(14,19,32,0.76)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, outH - bottomPad - 170, outW, bottomPad + 170);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#F59E56';
      ctx.font = `700 ${isVertical ? 22 : 18}px sans-serif`;
      ctx.fillText(beat.eyebrow, outW / 2, outH - bottomPad - 82);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${isVertical ? 48 : 42}px sans-serif`;
      ctx.fillText(beat.headline, outW / 2, outH - bottomPad - 32);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 ${isVertical ? 24 : 20}px sans-serif`;
      ctx.fillText(beat.sub, outW / 2, outH - bottomPad + 8);
      ctx.restore();

      timeRef.current = t;
      if (f % 3 === 0) setCurrentTime(t);
      await new Promise((r) => window.setTimeout(r, 1000 / fps));
    }

    recorder.stop();
    await finished;

    // Restore live stage renderer size
    renderer.setSize(origSize.x, origSize.y, false);
    controller.camera.aspect = origAspect;
    controller.camera.updateProjectionMatrix();

    const blob = new Blob(chunks, { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isVertical
      ? 'aitoolhindi-3d-explainer-reels-5s.webm'
      : 'aitoolhindi-3d-explainer-wide-5s.webm';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);

    setIsRecording(false);
    setStatusMsg('Video download ho gayi (.webm)!');
    setIsPlaying(true);
    window.setTimeout(() => setStatusMsg(null), 3500);
  }, [isRecording, isVertical]);

  const activeBeat = getActiveBeat(currentTime);

  return (
    <div className="min-h-screen bg-[#0B0F1A] text-white flex flex-col">
      {/* Compact Studio Bar */}
      <header className="px-4 sm:px-6 h-14 flex items-center justify-between gap-4 bg-[#0F1422] shadow-[0_2px_16px_rgba(0,0,0,0.35)]">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </Link>
          <span className="text-slate-600">|</span>
          <h1 className="text-sm font-bold tracking-tight truncate">
            aitoolhindi.online · 5s 3D Explainer
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsVertical(false)}
            disabled={isRecording}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-bold transition-colors cursor-pointer ${
              !isVertical ? 'bg-[#E8681C] text-white' : 'bg-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">16:9</span>
          </button>
          <button
            type="button"
            onClick={() => setIsVertical(true)}
            disabled={isRecording}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-bold transition-colors cursor-pointer ${
              isVertical ? 'bg-[#E8681C] text-white' : 'bg-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">9:16</span>
          </button>
        </div>
      </header>

      {/* Main 3D Stage */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 gap-5">
        <div
          className={`relative rounded-[4px] overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.65)] bg-[#0E1320] transition-all duration-300 ${
            isVertical
              ? 'w-full max-w-[360px] aspect-[9/16]'
              : 'w-full max-w-[960px] aspect-video'
          }`}
        >
          <div ref={stageRef} className="w-full h-full" />

          {/* Synced Editorial Kinetic Caption Overlay */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-16 pb-5 sm:pb-7 px-5 text-center bg-gradient-to-t from-[#0E1320]/85 via-[#0E1320]/35 to-transparent">
            <div className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#F59E56]">
              {activeBeat.eyebrow}
            </div>
            <div className="text-xl sm:text-3xl font-extrabold tracking-tight text-white mt-1 leading-tight">
              {activeBeat.headline}
            </div>
            <div className="text-xs sm:text-sm text-slate-200/90 mt-1">
              {activeBeat.sub}
            </div>
          </div>
        </div>

        {/* Studio Playback & Export Controls */}
        <div className="w-full max-w-[960px] bg-[#131A2D] rounded-[4px] shadow-[0_8px_28px_rgba(0,0,0,0.35)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                disabled={isRecording}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-[#E8681C] hover:bg-[#D45A12] text-white text-xs font-bold cursor-pointer transition-colors disabled:opacity-60"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={handleReplay}
                disabled={isRecording}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold cursor-pointer transition-colors disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
              <span className="text-xs font-mono text-slate-300 ml-1">
                {currentTime.toFixed(1)}s / {DURATION_SEC.toFixed(1)}s
              </span>
            </div>

            <button
              type="button"
              onClick={handleDownloadWebm}
              disabled={isRecording}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-white text-[#171D2F] hover:bg-[#FAF0E1] text-xs font-bold cursor-pointer transition-colors disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isRecording ? 'Rendering 5s...' : 'Download .webm'}</span>
            </button>
          </div>

          {/* Scrubber */}
          <input
            type="range"
            min={0}
            max={DURATION_SEC}
            step={0.02}
            value={currentTime}
            onChange={(e) => handleScrub(parseFloat(e.target.value))}
            disabled={isRecording}
            aria-label="Animation timeline scrubber"
            className="w-full accent-[#E8681C] cursor-pointer"
          />

          {/* Beat Jump Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {EXPLAINER_BEATS.map((beat) => {
                const isAct = activeBeat.id === beat.id;
                return (
                  <button
                    key={beat.id}
                    type="button"
                    onClick={() => handleScrub(beat.start + 0.35)}
                    disabled={isRecording}
                    className={`px-2.5 py-1 rounded-[4px] text-[11px] font-bold transition-colors cursor-pointer ${
                      isAct
                        ? 'bg-[#E8681C] text-white'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {beat.label}
                  </button>
                );
              })}
            </div>
            {statusMsg && (
              <span className="text-xs font-semibold text-[#F59E56]">{statusMsg}</span>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
