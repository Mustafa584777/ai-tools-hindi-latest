'use client';

import dynamic from 'next/dynamic';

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
  return <AdminPanelClient />;
}
