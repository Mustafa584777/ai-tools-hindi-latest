'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Search, Globe, Loader2, Key, ExternalLink, RefreshCw, AlertCircle, TrendingUp } from 'lucide-react';

export default function GscAnalyticsDashboard() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sites, setSites] = useState<Array<{ siteUrl: string; permissionLevel: string }>>([]);
  const [selectedSite, setSelectedSite] = useState<string>('');
  const [searchAnalytics, setSearchAnalytics] = useState<{
    rows: Array<{ keys: string[]; clicks: number; impressions: number; ctr: number; position: number }>;
    totalClicks: number;
    totalImpressions: number;
  } | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const handleGoogleLogin = () => {
    if (typeof window === 'undefined') return;
    // Request token via Google Identity Services
    const client = (window as any).google?.accounts?.oauth2?.initTokenClient({
      client_id: process.env.NEXT_PUBLIC_OAUTH_CLIENT_ID || '',
      scope: 'https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly',
      callback: (resp: any) => {
        if (resp && resp.access_token) {
          setToken(resp.access_token);
          fetchSites(resp.access_token);
        }
      },
    });

    if (client) {
      client.requestAccessToken();
    } else {
      setError('Google Identity Services SDK not loaded yet. Please refresh the page.');
    }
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
            rowLimit: 25,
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
            Live SEO clicks, impressions, top search queries aur site performance monitor karein.
          </p>
        </div>

        {!token ? (
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="inline-flex items-center gap-2 px-5 py-3 bg-orange-600 hover:bg-orange-700 text-white font-extrabold rounded-2xl shadow-lg shadow-orange-600/20 cursor-pointer transition-all"
          >
            <Search className="w-4 h-4" />
            <span>Connect Google Search Console</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => fetchSearchAnalytics(token, selectedSite)}
            disabled={analyticsLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            {analyticsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4 text-orange-400" />}
            <span>Refresh Data</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm font-bold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!token ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center mx-auto">
            <TrendingUp className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-lg font-extrabold text-slate-950">Connect Your Google Account</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Apne Google Search Console property ka live organic traffic, clicks aur keyword rankings dekhne ke liye account authorize karein.
            </p>
          </div>
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-extrabold rounded-xl text-xs cursor-pointer"
          >
            <span>Sign in with Google</span>
          </button>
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
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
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
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Top Performing Search Queries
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
