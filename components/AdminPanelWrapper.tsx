'use client';

import React from 'react';
import dynamic from 'next/dynamic';

const RELOAD_FLAG_KEY = 'ath_admin_chunk_reload_once';

function isChunkLoadError(err: Error | null): boolean {
  if (!err) return false;
  const msg = `${err.name || ''} ${err.message || ''}`;
  return /ChunkLoadError|Loading chunk \d+ failed|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
    msg
  );
}

async function clearCachesAndReload(resetAdminCache: boolean) {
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

  if (resetAdminCache) {
    try {
      localStorage.removeItem('aitoolhindi_admin_posts_cache_v5');
      localStorage.removeItem('aitoolhindi_admin_tools_cache_v1');
      localStorage.removeItem('aitoolhindi_admin_categories_cache_v1');
      localStorage.removeItem('aitoolhindi_public_posts_v5');
      localStorage.removeItem('aitoolhindi_public_posts_ts_v5');
    } catch {}
  }

  try {
    sessionStorage.removeItem(RELOAD_FLAG_KEY);
  } catch {}

  window.location.href = `/admin-panel/?fresh=${Date.now()}`;
}

interface BoundaryState {
  error: Error | null;
}

class AdminPanelErrorBoundary extends React.Component<
  { children: React.ReactNode },
  BoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Admin Panel client error:', error);
    if (typeof window !== 'undefined' && isChunkLoadError(error)) {
      try {
        if (!sessionStorage.getItem(RELOAD_FLAG_KEY)) {
          sessionStorage.setItem(RELOAD_FLAG_KEY, '1');
          void clearCachesAndReload(false);
        }
      } catch {}
    }
  }

  render() {
    if (this.state.error) {
      const isChunk = isChunkLoadError(this.state.error);
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="space-y-1">
              <h1 className="text-lg font-extrabold text-slate-950">
                {isChunk ? 'Admin Panel Update Available' : 'Admin Panel Load Issue'}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {isChunk
                  ? 'Naya update deploy hone ke baad purana browser cache match nahi hua. Fresh reload karne par Admin Panel turant chal jayega.'
                  : 'Admin Panel load karte waqt ek client error aaya. Neeche diye button se cache clear karke dobara open karein.'}
              </p>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-red-700 break-words">
              {this.state.error.message || String(this.state.error)}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => void clearCachesAndReload(false)}
                className="flex-1 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold rounded-xl cursor-pointer"
              >
                Clear Cache &amp; Reload
              </button>
              <button
                type="button"
                onClick={() => void clearCachesAndReload(true)}
                className="flex-1 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Reset Local Cache
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const AdminPanelClient = dynamic(() => import('./AdminPanelClient'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="flex flex-col items-center gap-3 text-slate-600">
        <div className="w-8 h-8 border-2 border-orange-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-semibold">Loading Admin Panel...</p>
      </div>
    </div>
  ),
});

export default function AdminPanelWrapper() {
  return (
    <AdminPanelErrorBoundary>
      <AdminPanelClient />
    </AdminPanelErrorBoundary>
  );
}
