'use client';

import { useState, useEffect } from 'react';
import {
  Search,
  Globe,
  Loader2,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  Sparkles,
  Bot,
  CheckCircle2,
  Copy,
  Check,
  Calendar,
  Layers,
  KeyRound,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { signInWithGoogleWorkspace, getGoogleClientId } from '@/lib/firebaseAuth';

export default function GscAnalyticsDashboard() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [sites, setSites] = useState<Array<{ siteUrl: string; permissionLevel: string }>>([]);
  const [selectedSite, setSelectedSite] = useState<string>('');
  const [searchAnalytics, setSearchAnalytics] = useState<{
    rows: Array<{ keys: string[]; clicks: number; impressions: number; ctr: number; position: number }>;
    totalClicks: number;
    totalImpressions: number;
  } | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Manual token input state
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualToken, setManualToken] = useState('');

  // AI Sync states
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [lastSyncedRecord, setLastSyncedRecord] = useState<{
    syncedAt: string;
    totalQueries: number;
    siteUrl: string;
    totalClicks: number;
    totalImpressions: number;
  } | null>(null);

  // Check previously synced data on mount
  useEffect(() => {
    fetch('/api/gsc/sync/')
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res.data) {
          setLastSyncedRecord({
            syncedAt: res.data.syncedAt,
            totalQueries: res.data.rows?.length || 0,
            siteUrl: res.data.siteUrl,
            totalClicks: res.data.totalClicks || 0,
            totalImpressions: res.data.totalImpressions || 0,
          });
        }
      })
      .catch(() => {});
  }, []);

  // Primary Google Login via Firebase Auth with GIS fallback
  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setError(null);
    try {
      // 1. Try Firebase Auth popup first
      const authResult = await signInWithGoogleWorkspace();
      if (authResult?.accessToken) {
        setToken(authResult.accessToken);
        await fetchSites(authResult.accessToken);
        setIsLoggingIn(false);
        return;
      }
    } catch (firebaseErr: unknown) {
      const fbError = firebaseErr as { code?: string; message?: string };
      console.warn('Firebase Auth popup attempt result:', fbError);

      if (fbError.code === 'auth/popup-blocked') {
        setError(
          'Browser ne Sign-in Pop-up block kar diya hai! Agar aap Brave browser use kar rahe hain, to URL bar me Brave Lion icon par tap karke Shields/Pop-ups allow karein ya neeche Manual Token use karein.'
        );
        setIsLoggingIn(false);
        return;
      }

      if (fbError.code === 'auth/popup-closed-by-user') {
        setError('Sign-in window band kar di gayi thi. Kripya dobara try karein.');
        setIsLoggingIn(false);
        return;
      }

      // If Firebase Auth domain is unauthorized or fails, try Google Identity Services (GIS)
      const clientId = getGoogleClientId();
      const hasGis = typeof window !== 'undefined' && (window as any).google?.accounts?.oauth2;

      if (hasGis && clientId) {
        try {
          const client = (window as any).google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly',
            callback: (resp: any) => {
              setIsLoggingIn(false);
              if (resp.error) {
                setError(`Google Sign-in Error: ${resp.error_description || resp.error}`);
                return;
              }
              if (resp.access_token) {
                setToken(resp.access_token);
                fetchSites(resp.access_token);
              }
            },
            error_callback: (gisErr: any) => {
              setIsLoggingIn(false);
              setError(`Google Sign-in failed: ${gisErr.message || 'Pop-up blocked or cancelled'}`);
            },
          });
          client.requestAccessToken();
          return;
        } catch (gisInitErr: unknown) {
          console.warn('GIS Token client failed:', gisInitErr);
        }
      }

      // If both fail, show descriptive error
      setIsLoggingIn(false);
      setError(
        fbError.message ||
          'Google authentication open karne me error aaya. Brave Shields ko allow karein ya Manual Access Token use karein.'
      );
    }
  };

  const handleManualTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = manualToken.trim();
    if (!clean) {
      setError('Please enter a valid Google OAuth Access Token.');
      return;
    }
    setToken(clean);
    await fetchSites(clean);
  };

  const fetchSites = async (accessToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to fetch Search Console sites');
      }
      const siteList = data.siteEntry || [];
      setSites(siteList);
      if (siteList.length > 0) {
        setSelectedSite(siteList[0].siteUrl);
        fetchSearchAnalytics(accessToken, siteList[0].siteUrl);
      } else {
        setError('Google Search Console me koi verified website/property nahi mili.');
      }
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to connect to Google Search Console');
    } finally {
      setLoading(false);
    }
  };

  const fetchSearchAnalytics = async (accessToken: string, siteUrl: string) => {
    if (!accessToken || !siteUrl) return;
    setAnalyticsLoading(true);
    setSyncSuccessMsg(null);
    try {
      const endDate = new Date().toISOString().split('T')[0];
      const startDateObj = new Date();
      startDateObj.setDate(startDateObj.getDate() - 28);
      const startDate = startDateObj.toISOString().split('T')[0];

      const res = await fetch(
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            startDate,
            endDate,
            dimensions: ['query'],
            rowLimit: 50,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || 'Failed to query Search Console analytics');
      }
      const rows = data.rows || [];
      const totalClicks = rows.reduce((acc: number, r: any) => acc + (r.clicks || 0), 0);
      const totalImpressions = rows.reduce((acc: number, r: any) => acc + (r.impressions || 0), 0);

      setSearchAnalytics({ rows, totalClicks, totalImpressions });
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to load search analytics');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleSyncForAi = async () => {
    if (!searchAnalytics || !selectedSite) return;
    setIsSyncing(true);
    setSyncSuccessMsg(null);
    setError(null);
    try {
      const res = await fetch('/api/gsc/sync/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteUrl: selectedSite,
          rows: searchAnalytics.rows,
          totalClicks: searchAnalytics.totalClicks,
          totalImpressions: searchAnalytics.totalImpressions,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to sync data');
      }
      setSyncSuccessMsg(`Data successfully synced! Total ${searchAnalytics.rows.length} queries save ho chuki hain.`);
      setLastSyncedRecord({
        syncedAt: data.data.syncedAt,
        totalQueries: data.data.rows?.length || 0,
        siteUrl: data.data.siteUrl,
        totalClicks: data.data.totalClicks || 0,
        totalImpressions: data.data.totalImpressions || 0,
      });
    } catch (err: unknown) {
      setError((err as Error).message || 'Sync failed');
    } finally {
      setIsSyncing(false);
    }
  };

  const copyAiPrompt = () => {
    const promptText = `Mere Google Search Console ka synced data analyse karo. Top performing queries, CTR gaps, and low-hanging fruit keywords identify karke ranking boost karne ki actionable advice do.`;
    navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  useEffect(() => {
    // Load Google Identity Script
    if (typeof window === 'undefined') return;
    if (!(window as any).google) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
            Google Search Console &amp; Analytics
          </h1>
          <p className="text-sm text-slate-600 font-medium">
            Live SEO clicks, impressions, top search queries aur AI chat analysis synchronization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!token ? (
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoggingIn}
              className="inline-flex items-center gap-2 px-5 py-3 bg-orange-600 hover:bg-orange-700 text-white font-extrabold rounded-2xl shadow-lg shadow-orange-600/20 cursor-pointer transition-all disabled:opacity-60"
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Connect Google Search Console</span>
                </>
              )}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => fetchSearchAnalytics(token, selectedSite)}
                disabled={analyticsLoading || isSyncing}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer transition-all disabled:opacity-50"
              >
                {analyticsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4 text-orange-400" />}
                <span>Refresh Data</span>
              </button>

              {searchAnalytics && (
                <button
                  type="button"
                  onClick={handleSyncForAi}
                  disabled={isSyncing || analyticsLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white text-xs font-extrabold rounded-xl shadow-md shadow-orange-600/20 cursor-pointer transition-all disabled:opacity-50"
                >
                  {isSyncing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Bot className="w-4 h-4 text-amber-200" />
                  )}
                  <span>Sync Data for AI Chat</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm font-medium flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowManualInput(!showManualInput)}
            className="text-xs font-bold text-red-800 underline hover:text-red-950 shrink-0"
          >
            Manual Token Use Karein
          </button>
        </div>
      )}

      {syncSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{syncSuccessMsg}</span>
          </div>
          <button
            type="button"
            onClick={copyAiPrompt}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer transition-all"
          >
            {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedPrompt ? 'Copied Prompt!' : 'Copy Chat Prompt'}</span>
          </button>
        </div>
      )}

      {/* AI Synchronization Info Card */}
      {lastSyncedRecord && (
        <div className="bg-gradient-to-br from-orange-50/70 to-amber-50/50 border border-orange-200/80 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-orange-600/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-orange-700">
                  AI Chat Analysis Ready
                </span>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                  Synced
                </span>
              </div>
              <p className="text-xs text-slate-700 font-medium mt-0.5">
                Property: <strong className="text-slate-950 font-bold">{lastSyncedRecord.siteUrl}</strong> ({lastSyncedRecord.totalQueries} top queries, {lastSyncedRecord.totalClicks} clicks saved).
              </p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5 flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span>Last Synced: {new Date(lastSyncedRecord.syncedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyAiPrompt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl shadow-2xs cursor-pointer transition-all"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              <span>{copiedPrompt ? 'Copied Prompt!' : 'Copy Chat Prompt'}</span>
            </button>
          </div>
        </div>
      )}

      {!token ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 text-center space-y-6 shadow-sm">
          <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center mx-auto">
            <TrendingUp className="w-7 h-7" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-lg font-extrabold text-slate-950">Connect Your Google Account</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Apne Google Search Console property ka live organic traffic, clicks aur keyword rankings dekhne aur AI ke sath sync karne ke liye account connect karein.
            </p>
          </div>

          {/* Official Google Sign In Button */}
          <div className="flex flex-col items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoggingIn}
              className="inline-flex items-center gap-3 px-6 py-3 bg-white hover:bg-slate-50 text-slate-800 font-bold border border-slate-300 rounded-xl text-sm shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-60"
            >
              {isLoggingIn ? (
                <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  <path fill="none" d="M0 0h48v48H0z"></path>
                </svg>
              )}
              <span>{isLoggingIn ? 'Connecting Google Account...' : 'Sign in with Google'}</span>
            </button>

            {/* Mobile / Brave Browser Notice */}
            <p className="text-[11px] text-slate-500 max-w-sm flex items-center justify-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Brave Browser user: Pop-up allow karein ya Brave Shields turn off karein.</span>
            </p>
          </div>

          {/* Fallback: Direct OAuth Access Token Input */}
          <div className="pt-4 border-t border-slate-100 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setShowManualInput(!showManualInput)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-slate-500" />
              <span>Or connect via Direct Access Token</span>
              {showManualInput ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {showManualInput && (
              <form onSubmit={handleManualTokenSubmit} className="mt-4 text-left space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="text-[11px] text-slate-600 font-medium">
                  Agar mobile browser me Google pop-up open nahi hota, to aap Google OAuth Playground ya Cloud Console se generate kiya Access Token paste kar sakte hain:
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="ya29.a0Ac..."
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500/20"
                  />
                  <button
                    type="submit"
                    disabled={loading || !manualToken.trim()}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    Connect
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 flex items-center justify-center gap-3 text-slate-600 font-bold">
          <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
          <span>Loading Search Console properties...</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Property Selector */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-orange-600" />
              <span className="text-xs font-bold text-slate-700">Select Property:</span>
              <select
                value={selectedSite}
                onChange={(e) => {
                  setSelectedSite(e.target.value);
                  if (token) fetchSearchAnalytics(token, e.target.value);
                }}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-orange-500/20"
              >
                {sites.map((s) => (
                  <option key={s.siteUrl} value={s.siteUrl}>
                    {s.siteUrl}
                  </option>
                ))}
              </select>
            </div>
            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
            >
              <span>Open in Google Search Console</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Metrics Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1 shadow-2xs">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Total Clicks (Last 28 Days)</div>
              <div className="text-3xl font-extrabold text-slate-950 tabular-nums">
                {searchAnalytics ? searchAnalytics.totalClicks.toLocaleString() : '0'}
              </div>
              <div className="text-[11px] text-emerald-700 font-bold">Organic search traffic from Google</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1 shadow-2xs">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Total Impressions (Last 28 Days)</div>
              <div className="text-3xl font-extrabold text-slate-950 tabular-nums">
                {searchAnalytics ? searchAnalytics.totalImpressions.toLocaleString() : '0'}
              </div>
              <div className="text-[11px] text-slate-600 font-bold">Total times your site appeared in SERP</div>
            </div>
          </div>

          {/* Top Queries Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                <Layers className="w-4 h-4 text-orange-600" />
                <span>Top Performing Search Queries ({searchAnalytics?.rows.length || 0})</span>
              </div>
              {searchAnalytics && (
                <button
                  type="button"
                  onClick={handleSyncForAi}
                  disabled={isSyncing || analyticsLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold rounded-lg cursor-pointer transition-all disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-orange-600" />
                  <span>Sync to AI</span>
                </button>
              )}
            </div>
            {analyticsLoading ? (
              <div className="p-8 flex items-center justify-center gap-2 text-xs font-bold text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                <span>Fetching Search Console query data...</span>
              </div>
            ) : searchAnalytics && searchAnalytics.rows.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-extrabold">
                      <th className="py-3 px-4">Search Query</th>
                      <th className="py-3 px-4 text-right">Clicks</th>
                      <th className="py-3 px-4 text-right">Impressions</th>
                      <th className="py-3 px-4 text-right">CTR</th>
                      <th className="py-3 px-4 text-right">Avg Position</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {searchAnalytics.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-orange-50/30 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-950">{row.keys[0]}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-emerald-700 font-bold">{row.clicks}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-700">{row.impressions}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-700">{(row.ctr * 100).toFixed(1)}%</td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-600">{row.position.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                No search query data found for this property in the last 28 days.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
