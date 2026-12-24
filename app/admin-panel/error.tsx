'use client';

import { useEffect } from 'react';

export default function AdminPanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin Panel route error:', error);
  }, [error]);

  const handleHardReload = async () => {
    try {
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
    } catch {}
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {}
    window.location.href = `/admin-panel/?fresh=${Date.now()}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="space-y-1">
          <h1 className="text-lg font-extrabold text-slate-950">Admin Panel Error</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Page load karne me problem aayi. Cache clear karke reload karne par yeh fix ho jayega.
          </p>
        </div>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-red-700 break-words">
          {error?.message || 'Unexpected client error'}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl cursor-pointer"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={() => void handleHardReload()}
            className="flex-1 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold rounded-xl cursor-pointer"
          >
            Clear Cache &amp; Reload
          </button>
        </div>
      </div>
    </div>
  );
}
