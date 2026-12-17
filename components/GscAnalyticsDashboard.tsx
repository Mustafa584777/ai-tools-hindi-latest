'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
  LogOut,
  FileText,
  Clock,
  MonitorSmartphone,
  MapPin,
  Activity,
  Radar,
  CalendarRange,
} from 'lucide-react';
import {
  signInWithGoogleWorkspace,
  signOutGoogleWorkspace,
  subscribeAuthState,
  requestGoogleTokenViaGis,
  getCachedAccessToken,
  setCachedAccessToken,
} from '@/lib/firebaseAuth';

const REPORT_CACHE_KEY = 'gsc_cached_report_v2';

type RangePreset = '28d' | '3m' | '6m' | '16m';

const RANGE_OPTIONS: Array<{ id: RangePreset; label: string; days: number }> = [
  { id: '28d', label: 'Last 28 Days', days: 28 },
  { id: '3m', label: '3 Months', days: 90 },
  { id: '6m', label: '6 Months', days: 180 },
  { id: '16m', label: 'All-Time (16 Mo)', days: 485 },
];

const ISO3_COUNTRIES: Record<string, string> = {
  ind: 'India',
  usa: 'United States',
  pak: 'Pakistan',
  bgd: 'Bangladesh',
  npl: 'Nepal',
  are: 'UAE',
  sau: 'Saudi Arabia',
  gbr: 'United Kingdom',
  can: 'Canada',
  aus: 'Australia',
  deu: 'Germany',
  sgp: 'Singapore',
  mys: 'Malaysia',
  qatar: 'Qatar',
  qat: 'Qatar',
  omn: 'Oman',
  kwt: 'Kuwait',
  bhr: 'Bahrain',
  idn: 'Indonesia',
  fra: 'France',
  ita: 'Italy',
  esp: 'Spain',
  nld: 'Netherlands',
  zaf: 'South Africa',
  lka: 'Sri Lanka',
  btn: 'Bhutan',
  zzz: 'Unknown Region',
};

function formatCountryName(code: string): string {
  const clean = (code || '').toLowerCase().trim();
  return ISO3_COUNTRIES[clean] || clean.toUpperCase();
}

interface QueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface PageRow {
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface CountryRow {
  country: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface DeviceRow {
  device: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface DateRow {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface SearchAppearanceRow {
  appearance: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface SitemapInfo {
  path: string;
  lastSubmitted?: string;
  lastDownloaded?: string;
  isPending?: boolean;
  warnings?: string | number;
  errors?: string | number;
  contents?: Array<{ type?: string; submitted?: string | number; indexed?: string | number }>;
}

interface CrawlAuditRow {
  url: string;
  verdict: string;
  coverageState: string;
  indexingState: string;
  robotsTxtState: string;
  pageFetchState: string;
  lastCrawlTime?: string;
  crawledAs?: string;
  googleCanonical?: string;
  userCanonical?: string;
  error?: string;
}

interface SearchAnalyticsReport {
  siteUrl: string;
  rangePreset: RangePreset;
  dateRange: { startDate: string; endDate: string };
  totalClicks: number;
  totalImpressions: number;
  averageCtr: number;
  averagePosition: number;
  rows: QueryRow[];
  pages: PageRow[];
  countries: CountryRow[];
  devices: DeviceRow[];
  dates: DateRow[];
  searchAppearance: SearchAppearanceRow[];
  sitemaps: SitemapInfo[];
  crawlAudit: CrawlAuditRow[];
  fetchedAt: string;
}

type DashboardTab = 'queries' | 'pages' | 'countries' | 'devices' | 'dates' | 'crawl';

export default function GscAnalyticsDashboard() {
  const [token, setToken] = useState<string | null>(() => getCachedAccessToken());
  const [connectedEmail, setConnectedEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [sites, setSites] = useState<Array<{ siteUrl: string; permissionLevel: string }>>([]);
  const [selectedSite, setSelectedSite] = useState<string>('');
  const [rangePreset, setRangePreset] = useState<RangePreset>('16m');
  const [report, setReport] = useState<SearchAnalyticsReport | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>('queries');

  // Crawl Audit state
  const [crawlLoading, setCrawlLoading] = useState(false);
  const [crawlProgress, setCrawlProgress] = useState<{ done: number; total: number } | null>(null);
  const crawlAuditRef = useRef<CrawlAuditRow[]>([]);

  // Manual token input state
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualToken, setManualToken] = useState('');

  // AI Sync & Copy states
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Helper to persist non-secret analytics report locally across page refreshes
  const saveReportCache = useCallback(
    (nextReport: SearchAnalyticsReport, nextSites?: Array<{ siteUrl: string; permissionLevel: string }>) => {
      try {
        // Keep localStorage compact (top 500 queries & pages) so browser storage quota is never exceeded
        const compactReport: SearchAnalyticsReport = {
          ...nextReport,
          rows: nextReport.rows.slice(0, 500),
          pages: nextReport.pages.slice(0, 300),
        };
        localStorage.setItem(
          REPORT_CACHE_KEY,
          JSON.stringify({
            report: compactReport,
            sites: nextSites || sites,
          })
        );
      } catch {
        // Ignore storage quota errors
      }
    },
    [sites]
  );

  // Sync to /api/gsc/sync/ and optionally push data/gsc-data.json + public/gsc-data.json to GitHub
  const syncReportToServer = useCallback(async (targetReport: SearchAnalyticsReport, silent = false) => {
    if (!silent) {
      setIsSyncing(true);
      setSyncSuccessMsg(null);
      setError(null);
    }
    try {
      const res = await fetch('/api/gsc/sync/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteUrl: targetReport.siteUrl,
          rangePreset: targetReport.rangePreset,
          dateRange: targetReport.dateRange,
          totalClicks: targetReport.totalClicks,
          totalImpressions: targetReport.totalImpressions,
          averageCtr: targetReport.averageCtr,
          averagePosition: targetReport.averagePosition,
          rows: targetReport.rows,
          pages: targetReport.pages,
          countries: targetReport.countries,
          devices: targetReport.devices,
          dates: targetReport.dates,
          searchAppearance: targetReport.searchAppearance,
          sitemaps: targetReport.sitemaps,
          crawlAudit: targetReport.crawlAudit,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (!silent) throw new Error(data.error || 'Failed to sync data');
        return;
      }
      setLastSyncedAt(data.data.syncedAt);
      if (!silent) {
        let ghConfig: Record<string, unknown> | undefined;
        try {
          const savedGh = localStorage.getItem('aitoolhindi_github_config');
          if (savedGh) ghConfig = JSON.parse(savedGh);
        } catch {}

        const jsonContent = JSON.stringify(data.data, null, 2);
        const ghRes = await fetch('/api/github/sync/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'push',
            config: ghConfig,
            commitMessage: `Sync All-Time GSC data (${targetReport.totalClicks} clicks, ${targetReport.rows.length} queries) [Admin Panel]`,
            extraFiles: [
              { path: 'data/gsc-data.json', content: jsonContent },
              { path: 'public/gsc-data.json', content: jsonContent },
            ],
          }),
        });
        const ghData = await ghRes.json().catch(() => ({}));
        if (ghRes.ok && ghData?.success && ghData?.commitSha) {
          setSyncSuccessMsg(
            `All-Time GSC data synced & pushed to GitHub! (${targetReport.rows.length} queries, ${targetReport.pages.length} pages, ${targetReport.countries.length} countries · Commit ${String(ghData.commitSha).slice(0, 7)})`
          );
        } else if (ghRes.ok && ghData?.warning) {
          setSyncSuccessMsg(
            `Local data synced (${targetReport.totalClicks} clicks, ${targetReport.rows.length} queries), GitHub push ke liye GitHub Settings configure karein.`
          );
        } else {
          setSyncSuccessMsg(
            `Local data synced (${targetReport.totalClicks} clicks), lekin GitHub push failed: ${ghData?.error || 'Check GitHub Token/Repo'}`
          );
        }
      }
    } catch (err: unknown) {
      if (!silent) {
        setError((err as Error).message || 'Sync failed');
      }
    } finally {
      if (!silent) {
        setIsSyncing(false);
      }
    }
  }, []);

  const fetchSearchAnalytics = useCallback(
    async (
      accessToken: string,
      siteUrl: string,
      presetOverride?: RangePreset,
      siteListOverride?: Array<{ siteUrl: string; permissionLevel: string }>,
      existingCrawlAudit?: CrawlAuditRow[]
    ) => {
      if (!accessToken || !siteUrl) return;
      const activePreset = presetOverride || rangePreset;
      const presetDays = RANGE_OPTIONS.find((o) => o.id === activePreset)?.days || 485;

      setAnalyticsLoading(true);
      setSyncSuccessMsg(null);
      setError(null);
      try {
        const endDateObj = new Date();
        const startDateObj = new Date();
        startDateObj.setDate(startDateObj.getDate() - presetDays);
        const startDate = startDateObj.toISOString().split('T')[0];
        const endDate = endDateObj.toISOString().split('T')[0];

        const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
        const sitemapsEndpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps`;
        const headers = {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        };

        // Run 8 parallel GSC API calls for complete All-Time analytics + Sitemaps
        const [
          totalsRes,
          queriesRes,
          pagesRes,
          countriesRes,
          devicesRes,
          appearanceRes,
          datesRes,
          sitemapsRes,
        ] = await Promise.all([
          fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({ startDate, endDate, dataState: 'all' }),
          }),
          fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({ startDate, endDate, dimensions: ['query'], rowLimit: 5000, dataState: 'all' }),
          }),
          fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({ startDate, endDate, dimensions: ['page'], rowLimit: 1000, dataState: 'all' }),
          }),
          fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({ startDate, endDate, dimensions: ['country'], rowLimit: 250, dataState: 'all' }),
          }),
          fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({ startDate, endDate, dimensions: ['device'], rowLimit: 10, dataState: 'all' }),
          }),
          fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({ startDate, endDate, dimensions: ['searchAppearance'], rowLimit: 50, dataState: 'all' }),
          }),
          fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({ startDate, endDate, dimensions: ['date'], rowLimit: 500, dataState: 'all' }),
          }),
          fetch(sitemapsEndpoint, {
            headers: { Authorization: `Bearer ${accessToken}` },
          }),
        ]);

        const [
          totalsData,
          queriesData,
          pagesData,
          countriesData,
          devicesData,
          appearanceData,
          datesData,
          sitemapsData,
        ] = await Promise.all([
          totalsRes.json(),
          queriesRes.json(),
          pagesRes.json(),
          countriesRes.json(),
          devicesRes.json(),
          appearanceRes.json(),
          datesRes.json(),
          sitemapsRes.json().catch(() => ({})),
        ]);

        if (!totalsRes.ok) {
          if (totalsRes.status === 401) {
            setToken(null);
            setCachedAccessToken(null);
          }
          throw new Error(totalsData.error?.message || 'Failed to query Search Console overview totals');
        }
        if (!queriesRes.ok) {
          throw new Error(queriesData.error?.message || 'Failed to query Search Console queries');
        }

        const totalRow = totalsData.rows?.[0];
        const queryRows: QueryRow[] = (queriesData.rows || []).map((r: any) => ({
          query: Array.isArray(r.keys) ? r.keys[0] : r.query || '',
          clicks: Number(r.clicks) || 0,
          impressions: Number(r.impressions) || 0,
          ctr: Number(r.ctr) || 0,
          position: Number(r.position) || 0,
        }));

        const pageRows: PageRow[] = (pagesData.rows || []).map((p: any) => ({
          page: Array.isArray(p.keys) ? p.keys[0] : p.page || '',
          clicks: Number(p.clicks) || 0,
          impressions: Number(p.impressions) || 0,
          ctr: Number(p.ctr) || 0,
          position: Number(p.position) || 0,
        }));

        const countryRows: CountryRow[] = (countriesData.rows || []).map((c: any) => ({
          country: Array.isArray(c.keys) ? c.keys[0] : c.country || '',
          clicks: Number(c.clicks) || 0,
          impressions: Number(c.impressions) || 0,
          ctr: Number(c.ctr) || 0,
          position: Number(c.position) || 0,
        }));

        const deviceRows: DeviceRow[] = (devicesData.rows || []).map((d: any) => ({
          device: Array.isArray(d.keys) ? d.keys[0] : d.device || '',
          clicks: Number(d.clicks) || 0,
          impressions: Number(d.impressions) || 0,
          ctr: Number(d.ctr) || 0,
          position: Number(d.position) || 0,
        }));

        const appearanceRows: SearchAppearanceRow[] = (appearanceData.rows || []).map((a: any) => ({
          appearance: Array.isArray(a.keys) ? a.keys[0] : a.appearance || '',
          clicks: Number(a.clicks) || 0,
          impressions: Number(a.impressions) || 0,
          ctr: Number(a.ctr) || 0,
          position: Number(a.position) || 0,
        }));

        const dateRows: DateRow[] = (datesData.rows || [])
          .map((d: any) => ({
            date: Array.isArray(d.keys) ? d.keys[0] : d.date || '',
            clicks: Number(d.clicks) || 0,
            impressions: Number(d.impressions) || 0,
            ctr: Number(d.ctr) || 0,
            position: Number(d.position) || 0,
          }))
          .sort((a: DateRow, b: DateRow) => b.date.localeCompare(a.date));

        const sitemaps: SitemapInfo[] = Array.isArray(sitemapsData?.sitemap)
          ? sitemapsData.sitemap
          : [];

        const totalClicks =
          typeof totalRow?.clicks === 'number'
            ? totalRow.clicks
            : queryRows.reduce((acc, r) => acc + r.clicks, 0);
        const totalImpressions =
          typeof totalRow?.impressions === 'number'
            ? totalRow.impressions
            : queryRows.reduce((acc, r) => acc + r.impressions, 0);
        const averageCtr =
          typeof totalRow?.ctr === 'number'
            ? totalRow.ctr
            : totalImpressions > 0
              ? totalClicks / totalImpressions
              : 0;
        const averagePosition =
          typeof totalRow?.position === 'number'
            ? totalRow.position
            : queryRows.length > 0
              ? queryRows.reduce((acc, r) => acc + r.position, 0) / queryRows.length
              : 0;

        const nextReport: SearchAnalyticsReport = {
          siteUrl,
          rangePreset: activePreset,
          dateRange: { startDate, endDate },
          totalClicks,
          totalImpressions,
          averageCtr,
          averagePosition,
          rows: queryRows,
          pages: pageRows,
          countries: countryRows,
          devices: deviceRows,
          dates: dateRows,
          searchAppearance: appearanceRows,
          sitemaps,
          crawlAudit: existingCrawlAudit || crawlAuditRef.current,
          fetchedAt: new Date().toISOString(),
        };

        crawlAuditRef.current = nextReport.crawlAudit;
        setReport(nextReport);
        saveReportCache(nextReport, siteListOverride);
        // Background save to server /data/gsc-data.json
        void syncReportToServer(nextReport, true);
      } catch (err: unknown) {
        setError((err as Error).message || 'Failed to load search analytics');
      } finally {
        setAnalyticsLoading(false);
      }
    },
    [rangePreset, saveReportCache, syncReportToServer]
  );

  // Inspect all published site URLs via GSC URL Inspection API for Crawl & Indexing Report
  const handleRunCrawlAudit = async () => {
    let activeToken = token;
    if (!activeToken && connectedEmail) {
      try {
        activeToken = await requestGoogleTokenViaGis({ silent: true, loginHint: connectedEmail });
        setToken(activeToken);
      } catch {
        activeToken = null;
      }
    }
    if (!activeToken) {
      setError('Live Crawl & Index Audit chalane ke liye pehle "Fetch Fresh Live Data" ya "Sign in with Google" par click karein.');
      return;
    }

    const siteUrl = selectedSite || report?.siteUrl || 'sc-domain:aitoolhindi.online';
    setCrawlLoading(true);
    setError(null);

    try {
      // Collect canonical URLs: Homepage + Free Tools + Published articles from posts-summary.json
      const urlsToInspect: string[] = ['https://aitoolhindi.online/'];
      try {
        const postsRes = await fetch('/posts-summary.json');
        if (postsRes.ok) {
          const summaries = await postsRes.json();
          if (Array.isArray(summaries)) {
            for (const post of summaries) {
              if (post?.slug && post.status !== 'draft') {
                const cleanSlug = String(post.slug).replace(/^\/+|\/+$/g, '');
                urlsToInspect.push(`https://aitoolhindi.online/${cleanSlug}/`);
              }
            }
          }
        }
      } catch {
        // Fallback to pages already found in report
      }

      if (report?.pages) {
        for (const p of report.pages) {
          if (p.page && !p.page.includes('#') && !urlsToInspect.includes(p.page) && urlsToInspect.length < 60) {
            urlsToInspect.push(p.page);
          }
        }
      }

      const uniqueUrls = Array.from(new Set(urlsToInspect)).slice(0, 50);
      setCrawlProgress({ done: 0, total: uniqueUrls.length });

      const results: CrawlAuditRow[] = [];
      const batchSize = 5;

      for (let i = 0; i < uniqueUrls.length; i += batchSize) {
        const batch = uniqueUrls.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map(async (targetUrl): Promise<CrawlAuditRow> => {
            try {
              const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${activeToken}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  inspectionUrl: targetUrl,
                  siteUrl,
                  languageCode: 'en-US',
                }),
              });
              const data = await res.json();
              if (!res.ok) {
                return {
                  url: targetUrl,
                  verdict: 'ERROR',
                  coverageState: data.error?.message || `HTTP ${res.status}`,
                  indexingState: 'UNKNOWN',
                  robotsTxtState: 'UNKNOWN',
                  pageFetchState: 'UNKNOWN',
                  error: data.error?.message || 'Inspection failed',
                };
              }
              const idx = data.inspectionResult?.indexStatusResult || {};
              return {
                url: targetUrl,
                verdict: idx.verdict || 'NEUTRAL',
                coverageState: idx.coverageState || 'Unknown',
                indexingState: idx.indexingState || 'UNKNOWN',
                robotsTxtState: idx.robotsTxtState || 'UNKNOWN',
                pageFetchState: idx.pageFetchState || 'UNKNOWN',
                lastCrawlTime: idx.lastCrawlTime,
                crawledAs: idx.crawledAs,
                googleCanonical: idx.googleCanonical,
                userCanonical: idx.userCanonical,
              };
            } catch (e: unknown) {
              return {
                url: targetUrl,
                verdict: 'ERROR',
                coverageState: (e as Error).message || 'Network error',
                indexingState: 'UNKNOWN',
                robotsTxtState: 'UNKNOWN',
                pageFetchState: 'UNKNOWN',
                error: (e as Error).message,
              };
            }
          })
        );
        results.push(...batchResults);
        setCrawlProgress({ done: results.length, total: uniqueUrls.length });
      }

      if (report) {
        crawlAuditRef.current = results;
        const updatedReport: SearchAnalyticsReport = {
          ...report,
          crawlAudit: results,
          fetchedAt: new Date().toISOString(),
        };
        setReport(updatedReport);
        saveReportCache(updatedReport);
        await syncReportToServer(updatedReport, true);
        setSyncSuccessMsg(
          `Crawl & Indexing Audit complete! (${results.length} URLs inspected & synced for AI analysis)`
        );
      }
    } catch (err: unknown) {
      setError((err as Error).message || 'Crawl audit failed');
    } finally {
      setCrawlLoading(false);
      setCrawlProgress(null);
    }
  };

  const fetchSites = useCallback(
    async (accessToken: string, preferredSite?: string, presetOverride?: RangePreset) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            setToken(null);
            setCachedAccessToken(null);
          }
          throw new Error(data.error?.message || 'Failed to fetch Search Console sites');
        }
        const siteList: Array<{ siteUrl: string; permissionLevel: string }> = data.siteEntry || [];
        setSites(siteList);
        if (siteList.length > 0) {
          const targetSite =
            preferredSite && siteList.some((s) => s.siteUrl === preferredSite)
              ? preferredSite
              : siteList[0].siteUrl;
          setSelectedSite(targetSite);
          await fetchSearchAnalytics(accessToken, targetSite, presetOverride, siteList);
        } else {
          setError('Google Search Console me koi verified website/property nahi mili.');
        }
      } catch (err: unknown) {
        setError((err as Error).message || 'Failed to connect to Google Search Console');
      } finally {
        setLoading(false);
      }
    },
    [fetchSearchAnalytics]
  );

  // Restore cached dashboard report + server snapshot on mount, and load GIS SDK
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let active = true;
    const restoreInitialReport = async () => {
      let restoredSite = '';
      try {
        const cachedRaw = localStorage.getItem(REPORT_CACHE_KEY);
        if (cachedRaw && active) {
          const parsed = JSON.parse(cachedRaw);
          if (parsed?.report) {
            if (Array.isArray(parsed.report.crawlAudit)) {
              crawlAuditRef.current = parsed.report.crawlAudit;
            }
            setReport(parsed.report);
            setSelectedSite(parsed.report.siteUrl || '');
            if (parsed.report.rangePreset) setRangePreset(parsed.report.rangePreset);
            restoredSite = parsed.report.siteUrl || '';
          }
          if (Array.isArray(parsed?.sites) && parsed.sites.length > 0) {
            setSites(parsed.sites);
          }
        }
      } catch {
        // Ignore corrupt local cache
      }

      try {
        const r = await fetch('/api/gsc/sync/');
        const res = await r.json();
        if (active && res?.success && res.data) {
          setLastSyncedAt(res.data.syncedAt);
          if (!restoredSite) {
            const serverReport: SearchAnalyticsReport = {
              siteUrl: res.data.siteUrl,
              rangePreset: res.data.rangePreset || '16m',
              dateRange: res.data.dateRange,
              totalClicks: res.data.totalClicks || 0,
              totalImpressions: res.data.totalImpressions || 0,
              averageCtr: res.data.averageCtr || 0,
              averagePosition: res.data.averagePosition || 0,
              rows: res.data.rows || [],
              pages: res.data.pages || [],
              countries: res.data.countries || [],
              devices: res.data.devices || [],
              dates: res.data.dates || [],
              searchAppearance: res.data.searchAppearance || [],
              sitemaps: res.data.sitemaps || [],
              crawlAudit: res.data.crawlAudit || [],
              fetchedAt: res.data.syncedAt,
            };
            setReport(serverReport);
            setSelectedSite(res.data.siteUrl);
            if (res.data.rangePreset) setRangePreset(res.data.rangePreset);
          }
        }
      } catch {
        // Ignore network errors on initial restore
      }
    };
    void restoreInitialReport();

    if (!(window as any).google) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }

    const unsubscribe = subscribeAuthState((user) => {
      if (user) {
        setConnectedEmail(user.email || null);
        const existingToken = getCachedAccessToken();
        if (existingToken) {
          setToken(existingToken);
        } else {
          setTimeout(() => {
            requestGoogleTokenViaGis({ silent: true, loginHint: user.email })
              .then((silentToken) => {
                setToken(silentToken);
              })
              .catch(() => {
                // Silent token blocked or expired - cached dashboard stays visible
              });
          }, 800);
        }
      } else {
        setConnectedEmail(null);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setError(null);
    try {
      const authResult = await signInWithGoogleWorkspace();
      if (authResult?.accessToken) {
        setToken(authResult.accessToken);
        setConnectedEmail(authResult.user?.email || null);
        await fetchSites(authResult.accessToken, selectedSite || undefined, rangePreset);
        setIsLoggingIn(false);
        return;
      }
    } catch (firebaseErr: unknown) {
      const fbError = firebaseErr as { code?: string; message?: string };

      if (fbError.code === 'auth/popup-blocked') {
        setError(
          'Browser ne Sign-in Pop-up block kar diya hai! Brave Shields me pop-ups allow karein ya neeche Manual Token use karein.'
        );
        setIsLoggingIn(false);
        return;
      }

      if (fbError.code === 'auth/popup-closed-by-user') {
        setError('Sign-in window band kar di gayi thi. Kripya dobara try karein.');
        setIsLoggingIn(false);
        return;
      }

      try {
        const gisToken = await requestGoogleTokenViaGis({
          silent: false,
          loginHint: connectedEmail,
        });
        setToken(gisToken);
        await fetchSites(gisToken, selectedSite || undefined, rangePreset);
        setIsLoggingIn(false);
        return;
      } catch (gisErr: unknown) {
        setIsLoggingIn(false);
        setError(
          (gisErr as Error).message ||
            fbError.message ||
            'Google authentication failed. Brave Shields allow karein ya Manual Token use karein.'
        );
      }
    }
  };

  const handleRefreshClick = async (presetOverride?: RangePreset) => {
    const targetPreset = presetOverride || rangePreset;
    if (token && selectedSite) {
      await fetchSearchAnalytics(token, selectedSite, targetPreset);
      return;
    }
    if (token && !selectedSite) {
      await fetchSites(token, undefined, targetPreset);
      return;
    }
    if (connectedEmail) {
      setAnalyticsLoading(true);
      try {
        const silentToken = await requestGoogleTokenViaGis({
          silent: true,
          loginHint: connectedEmail,
        });
        setToken(silentToken);
        if (selectedSite) {
          await fetchSearchAnalytics(silentToken, selectedSite, targetPreset);
        } else {
          await fetchSites(silentToken, undefined, targetPreset);
        }
        return;
      } catch {
        setAnalyticsLoading(false);
      }
    }
    await handleGoogleLogin();
  };

  const handleRangeChange = async (nextPreset: RangePreset) => {
    setRangePreset(nextPreset);
    if (token && selectedSite) {
      await fetchSearchAnalytics(token, selectedSite, nextPreset);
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
    setCachedAccessToken(clean);
    setConnectedEmail('Manual Token Session');
    await fetchSites(clean, selectedSite || undefined, rangePreset);
  };

  const handleDisconnect = async () => {
    await signOutGoogleWorkspace();
    setToken(null);
    setConnectedEmail(null);
    setSites([]);
    setSelectedSite('');
    setReport(null);
    setError(null);
    setSyncSuccessMsg(null);
    try {
      localStorage.removeItem(REPORT_CACHE_KEY);
    } catch {}
  };

  const handleCopyReportForAi = () => {
    if (!report) return;
    const topQueries = report.rows.slice(0, 60).map((r) => ({
      q: r.query,
      c: r.clicks,
      i: r.impressions,
      ctr: Number((r.ctr * 100).toFixed(1)),
      pos: Number(r.position.toFixed(1)),
    }));
    const topPages = (report.pages || []).slice(0, 40).map((p) => ({
      url: p.page.replace(/^https?:\/\/(www\.)?aitoolhindi\.online/, '') || '/',
      c: p.clicks,
      i: p.impressions,
      ctr: Number((p.ctr * 100).toFixed(1)),
      pos: Number(p.position.toFixed(1)),
    }));
    const countries = (report.countries || []).slice(0, 20).map((c) => ({
      country: formatCountryName(c.country),
      c: c.clicks,
      i: c.impressions,
      ctr: Number((c.ctr * 100).toFixed(1)),
      pos: Number(c.position.toFixed(1)),
    }));
    const devices = (report.devices || []).map((d) => ({
      device: d.device,
      c: d.clicks,
      i: d.impressions,
      ctr: Number((d.ctr * 100).toFixed(1)),
      pos: Number(d.position.toFixed(1)),
    }));
    const crawlIssues = (report.crawlAudit || []).map((a) => ({
      url: a.url.replace(/^https?:\/\/(www\.)?aitoolhindi\.online/, '') || '/',
      verdict: a.verdict,
      coverage: a.coverageState,
      fetch: a.pageFetchState,
      lastCrawl: a.lastCrawlTime,
    }));

    const payload = {
      site: report.siteUrl,
      range: `${report.dateRange.startDate} to ${report.dateRange.endDate} (${report.rangePreset})`,
      totals: {
        clicks: report.totalClicks,
        impressions: report.totalImpressions,
        ctrPercent: Number((report.averageCtr * 100).toFixed(2)),
        avgPosition: Number(report.averagePosition.toFixed(1)),
      },
      devices,
      countries,
      topQueries,
      topPages,
      sitemaps: report.sitemaps || [],
      crawlAudit: crawlIssues,
    };

    const promptText = `Yeh mera complete Google Search Console data hai (${report.dateRange.startDate} to ${report.dateRange.endDate}). Isko deeply analyse karke site ka complete skeleton, ranking strengths, indexing issues aur action plan batao:\n\`\`\`json\n${JSON.stringify(payload)}\n\`\`\``;
    navigator.clipboard.writeText(promptText);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
            Google Search Console &amp; Full SEO Audit
          </h1>
          <p className="text-sm text-slate-600 font-medium">
            All-Time Queries, Pages, Countries, Devices, Sitemaps aur URL Crawl Inspection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!token && !report ? (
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
                onClick={() => handleRefreshClick()}
                disabled={analyticsLoading || isLoggingIn || isSyncing}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer transition-all disabled:opacity-50"
              >
                {analyticsLoading || isLoggingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 text-orange-400" />
                )}
                <span>{token ? 'Refresh All-Time Data' : 'Fetch Fresh Live Data'}</span>
              </button>

              {report && (
                <>
                  <button
                    type="button"
                    onClick={() => syncReportToServer(report, false)}
                    disabled={isSyncing || analyticsLoading}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white text-xs font-extrabold rounded-xl shadow-md shadow-orange-600/20 cursor-pointer transition-all disabled:opacity-50"
                  >
                    {isSyncing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Bot className="w-4 h-4 text-amber-200" />
                    )}
                    <span>Sync Data for AI Chat</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyReportForAi}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-sm cursor-pointer transition-all"
                  >
                    {copiedReport ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedReport ? 'Copied!' : 'Copy Report'}</span>
                  </button>
                </>
              )}

              {(token || connectedEmail || report) && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-all"
                  title="Switch Google Account"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Switch Account</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Status Bar */}
      {(connectedEmail || report) && (
        <div className="px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            {connectedEmail && (
              <span>
                Account: <strong className="text-slate-950 font-bold">{connectedEmail}</strong>
              </span>
            )}
            {report && (
              <span className="inline-flex items-center gap-1 text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Updated: {new Date(report.fetchedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </span>
              </span>
            )}
          </div>
          <span className="text-[11px] font-semibold text-emerald-700">
            {token
              ? 'Live Google Session Active'
              : 'Saved Report Loaded (Refresh par login nahi maangega)'}
          </span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm font-medium space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed break-words">{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowManualInput(!showManualInput)}
              className="text-xs font-bold text-red-800 underline hover:text-red-950 shrink-0 cursor-pointer"
            >
              Manual Token Use Karein
            </button>
          </div>
          {error.includes('searchconsole.googleapis.com') && (
            <div className="pt-2 border-t border-red-200/70 flex flex-wrap items-center gap-3">
              <a
                href={
                  error.match(/https:\/\/console\.developers\.google\.com\/[^\s]+/)?.[0] ||
                  'https://console.developers.google.com/apis/api/searchconsole.googleapis.com/overview?project=827001002424'
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-extrabold rounded-xl transition-all"
              >
                <span>Enable Search Console API in Google Cloud</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <span className="text-xs text-red-800 font-semibold">
                Tip: Cloud Console me <strong>iphone15cover@gmail.com</strong> se login karke &quot;Enable&quot; dabaye.
              </span>
            </div>
          )}
        </div>
      )}

      {syncSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{syncSuccessMsg}</span>
          </div>
          <button
            type="button"
            onClick={handleCopyReportForAi}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer transition-all"
          >
            {copiedReport ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedReport ? 'Copied Report!' : 'Copy Report for Chat'}</span>
          </button>
        </div>
      )}

      {/* AI Chat Instruction Card */}
      {report && (
        <div className="bg-gradient-to-br from-orange-50/70 to-amber-50/50 border border-orange-200/80 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-orange-600/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-orange-700">
                  Complete SEO Skeleton Ready ({RANGE_OPTIONS.find((o) => o.id === report.rangePreset)?.label || 'All-Time'})
                </span>
                {lastSyncedAt && (
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                    Server Synced
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-700 font-medium mt-0.5">
                {report.rows.length} Queries · {report.pages?.length || 0} Pages · {report.countries?.length || 0} Countries · {report.devices?.length || 0} Devices · {report.crawlAudit?.length || 0} URLs Inspected.
              </p>
              {lastSyncedAt && (
                <p className="text-[11px] text-slate-500 font-medium mt-0.5 flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>
                    Last Synced: {new Date(lastSyncedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </span>
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunCrawlAudit}
            disabled={crawlLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl shadow-sm cursor-pointer transition-all shrink-0 disabled:opacity-50"
          >
            {crawlLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-400" /> : <Radar className="w-3.5 h-3.5 text-orange-400" />}
            <span>
              {crawlProgress
                ? `Inspecting ${crawlProgress.done}/${crawlProgress.total}...`
                : 'Run Full Crawl & Index Audit'}
            </span>
          </button>
        </div>
      )}

      {!token && !report ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 text-center space-y-6 shadow-sm">
          <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center mx-auto">
            <TrendingUp className="w-7 h-7" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-lg font-extrabold text-slate-950">Connect Your Google Account</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Apne Google Search Console property ka All-Time organic traffic, queries, pages, countries, devices aur crawl reports fetch karne ke liye account connect karein.
            </p>
          </div>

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

            <p className="text-[11px] text-slate-500 max-w-sm flex items-center justify-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Brave Browser user: Pop-up allow karein ya Brave Shields turn off karein.</span>
            </p>
          </div>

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
                  Google OAuth Playground ya Cloud Console se generate kiya Access Token paste karein:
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
          {/* Property & Date Range Selector */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-orange-600" />
                <span className="text-xs font-bold text-slate-700">Property:</span>
                {sites.length > 0 ? (
                  <select
                    value={selectedSite}
                    onChange={(e) => {
                      setSelectedSite(e.target.value);
                      if (token) fetchSearchAnalytics(token, e.target.value, rangePreset);
                    }}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-orange-500/20"
                  >
                    {sites.map((s) => (
                      <option key={s.siteUrl} value={s.siteUrl}>
                        {s.siteUrl}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900">
                    {selectedSite || report?.siteUrl}
                  </span>
                )}
              </div>

              {/* Date Range Selector */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <CalendarRange className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleRangeChange(opt.id)}
                    disabled={analyticsLoading}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                      rangePreset === opt.id
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs">
              {report?.dateRange && (
                <span className="text-slate-500 font-semibold">
                  {report.dateRange.startDate} → {report.dateRange.endDate}
                </span>
              )}
              <a
                href="https://search.google.com/search-console"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-orange-600 hover:underline"
              >
                <span>Open GSC</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* 4 GSC Overview Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1 shadow-2xs">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Total Clicks ({RANGE_OPTIONS.find((o) => o.id === report?.rangePreset)?.label || 'All-Time'})
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 tabular-nums">
                {report ? report.totalClicks.toLocaleString() : '0'}
              </div>
              <div className="text-[11px] text-slate-500 font-semibold">Site-wide organic clicks</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1 shadow-2xs">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Total Impressions
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-purple-600 tabular-nums">
                {report ? report.totalImpressions.toLocaleString() : '0'}
              </div>
              <div className="text-[11px] text-slate-500 font-semibold">Site-wide SERP views</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1 shadow-2xs">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Average CTR
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 tabular-nums">
                {report ? `${(report.averageCtr * 100).toFixed(1)}%` : '0.0%'}
              </div>
              <div className="text-[11px] text-slate-500 font-semibold">Click-through rate</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1 shadow-2xs">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Average Position
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-orange-600 tabular-nums">
                {report ? report.averagePosition.toFixed(1) : '0.0'}
              </div>
              <div className="text-[11px] text-slate-500 font-semibold">Google ranking avg</div>
            </div>
          </div>

          {/* 6 Analytics Tabs & Data Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('queries')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'queries'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Queries ({report?.rows.length || 0})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('pages')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'pages'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Pages ({report?.pages?.length || 0})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('countries')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'countries'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Countries ({report?.countries?.length || 0})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('devices')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'devices'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <MonitorSmartphone className="w-3.5 h-3.5" />
                  <span>Devices ({report?.devices?.length || 0})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('dates')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'dates'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Daily Trend ({report?.dates?.length || 0})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('crawl')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeTab === 'crawl'
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-white text-orange-700 border border-orange-200 hover:bg-orange-50'
                  }`}
                >
                  <Radar className="w-3.5 h-3.5" />
                  <span>Crawl &amp; Index ({report?.crawlAudit?.length || 0})</span>
                </button>
              </div>
            </div>

            {analyticsLoading ? (
              <div className="p-10 flex items-center justify-center gap-2 text-xs font-bold text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                <span>Fetching All-Time Queries, Pages, Countries, Devices &amp; Sitemaps...</span>
              </div>
            ) : activeTab === 'queries' ? (
              report && report.rows.length > 0 ? (
                <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 z-10">
                      <tr className="border-b border-slate-200 text-slate-500 font-extrabold">
                        <th className="py-3 px-4">Search Query</th>
                        <th className="py-3 px-4 text-right">Clicks</th>
                        <th className="py-3 px-4 text-right">Impressions</th>
                        <th className="py-3 px-4 text-right">CTR</th>
                        <th className="py-3 px-4 text-right">Avg Position</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {report.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-orange-50/30 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-950">{row.query}</td>
                          <td className="py-3 px-4 text-right tabular-nums text-emerald-700 font-bold">
                            {row.clicks.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                            {row.impressions.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                            {(row.ctr * 100).toFixed(1)}%
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                            {row.position.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500">No query data found.</div>
              )
            ) : activeTab === 'pages' ? (
              report && report.pages && report.pages.length > 0 ? (
                <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 z-10">
                      <tr className="border-b border-slate-200 text-slate-500 font-extrabold">
                        <th className="py-3 px-4">Page URL</th>
                        <th className="py-3 px-4 text-right">Clicks</th>
                        <th className="py-3 px-4 text-right">Impressions</th>
                        <th className="py-3 px-4 text-right">CTR</th>
                        <th className="py-3 px-4 text-right">Avg Position</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {report.pages.map((p, idx) => (
                        <tr key={idx} className="hover:bg-orange-50/30 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900 max-w-md truncate" title={p.page}>
                            {p.page.replace(/^https?:\/\/(www\.)?aitoolhindi\.online/, '') || '/'}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-emerald-700 font-bold">
                            {p.clicks.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                            {p.impressions.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                            {(p.ctr * 100).toFixed(1)}%
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                            {p.position.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500">
                  No page data loaded yet. Click &quot;Refresh All-Time Data&quot;.
                </div>
              )
            ) : activeTab === 'countries' ? (
              report && report.countries && report.countries.length > 0 ? (
                <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 z-10">
                      <tr className="border-b border-slate-200 text-slate-500 font-extrabold">
                        <th className="py-3 px-4">Country</th>
                        <th className="py-3 px-4 text-right">Clicks</th>
                        <th className="py-3 px-4 text-right">Impressions</th>
                        <th className="py-3 px-4 text-right">CTR</th>
                        <th className="py-3 px-4 text-right">Avg Position</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {report.countries.map((c, idx) => (
                        <tr key={idx} className="hover:bg-orange-50/30 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-950">
                            {formatCountryName(c.country)}{' '}
                            <span className="text-[10px] font-mono text-slate-400">({c.country.toUpperCase()})</span>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-emerald-700 font-bold">
                            {c.clicks.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                            {c.impressions.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                            {(c.ctr * 100).toFixed(1)}%
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                            {c.position.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500">
                  No country data loaded yet. Click &quot;Refresh All-Time Data&quot;.
                </div>
              )
            ) : activeTab === 'devices' ? (
              report && report.devices && report.devices.length > 0 ? (
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {report.devices.map((d, idx) => (
                      <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                        <div className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
                          {d.device}
                        </div>
                        <div className="flex items-baseline justify-between">
                          <span className="text-2xl font-extrabold text-slate-950 tabular-nums">
                            {d.clicks.toLocaleString()} clicks
                          </span>
                          <span className="text-xs font-bold text-emerald-700">
                            {(d.ctr * 100).toFixed(1)}% CTR
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 flex justify-between">
                          <span>{d.impressions.toLocaleString()} impressions</span>
                          <span>Pos {d.position.toFixed(1)}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {report.searchAppearance && report.searchAppearance.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Search Appearance
                      </h4>
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold">
                              <th className="py-2.5 px-4">Type</th>
                              <th className="py-2.5 px-4 text-right">Clicks</th>
                              <th className="py-2.5 px-4 text-right">Impressions</th>
                              <th className="py-2.5 px-4 text-right">CTR</th>
                              <th className="py-2.5 px-4 text-right">Avg Position</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {report.searchAppearance.map((a, idx) => (
                              <tr key={idx}>
                                <td className="py-2.5 px-4 font-bold text-slate-900">{a.appearance}</td>
                                <td className="py-2.5 px-4 text-right tabular-nums text-emerald-700 font-bold">{a.clicks}</td>
                                <td className="py-2.5 px-4 text-right tabular-nums">{a.impressions}</td>
                                <td className="py-2.5 px-4 text-right tabular-nums">{(a.ctr * 100).toFixed(1)}%</td>
                                <td className="py-2.5 px-4 text-right tabular-nums">{a.position.toFixed(1)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500">
                  No device data loaded yet. Click &quot;Refresh All-Time Data&quot;.
                </div>
              )
            ) : activeTab === 'dates' ? (
              report && report.dates && report.dates.length > 0 ? (
                <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 z-10">
                      <tr className="border-b border-slate-200 text-slate-500 font-extrabold">
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4 text-right">Clicks</th>
                        <th className="py-3 px-4 text-right">Impressions</th>
                        <th className="py-3 px-4 text-right">CTR</th>
                        <th className="py-3 px-4 text-right">Avg Position</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {report.dates.map((d, idx) => (
                        <tr key={idx} className="hover:bg-orange-50/30 transition-colors">
                          <td className="py-2.5 px-4 font-bold text-slate-950 font-mono">{d.date}</td>
                          <td className="py-2.5 px-4 text-right tabular-nums text-emerald-700 font-bold">
                            {d.clicks.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums text-slate-700">
                            {d.impressions.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums text-slate-700">
                            {(d.ctr * 100).toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">
                            {d.position.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500">
                  No daily trend data loaded yet. Click &quot;Refresh All-Time Data&quot;.
                </div>
              )
            ) : (
              /* Crawl & Index Tab */
              <div className="p-5 sm:p-6 space-y-6">
                {/* Sitemaps Summary */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                      Sitemaps Status (Google Search Console)
                    </h4>
                    <button
                      type="button"
                      onClick={handleRunCrawlAudit}
                      disabled={crawlLoading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold rounded-xl cursor-pointer transition-all disabled:opacity-50"
                    >
                      {crawlLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Radar className="w-3.5 h-3.5" />}
                      <span>
                        {crawlProgress
                          ? `Inspecting ${crawlProgress.done}/${crawlProgress.total}...`
                          : 'Inspect All Published URLs (Crawl Audit)'}
                      </span>
                    </button>
                  </div>

                  {report?.sitemaps && report.sitemaps.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {report.sitemaps.map((sm, idx) => (
                        <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                          <div className="text-xs font-bold text-slate-950 truncate">{sm.path}</div>
                          <div className="text-[11px] text-slate-600 flex flex-wrap gap-3">
                            <span>Errors: <strong>{sm.errors || 0}</strong></span>
                            <span>Warnings: <strong>{sm.warnings || 0}</strong></span>
                            {sm.contents?.[0] && (
                              <span>
                                Submitted: <strong>{sm.contents[0].submitted || 0}</strong> · Indexed:{' '}
                                <strong>{sm.contents[0].indexed || 'N/A'}</strong>
                              </span>
                            )}
                          </div>
                          {sm.lastDownloaded && (
                            <div className="text-[11px] text-slate-500">
                              Last Crawled: {new Date(sm.lastDownloaded).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                      No sitemap details returned yet. Click &quot;Refresh All-Time Data&quot;.
                    </div>
                  )}
                </div>

                {/* URL Inspection Crawl Audit Table */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                      Per-URL Crawl &amp; Indexing Inspection ({report?.crawlAudit?.length || 0} URLs)
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      Note: Google Search Console API provides URL Inspection &amp; Sitemaps telemetry (aggregate Settings &gt; Crawl Stats graph Google API me available nahi hota).
                    </span>
                  </div>

                  {report?.crawlAudit && report.crawlAudit.length > 0 ? (
                    <div className="overflow-x-auto max-h-[460px] overflow-y-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="sticky top-0 bg-slate-50 z-10">
                          <tr className="border-b border-slate-200 text-slate-500 font-extrabold">
                            <th className="py-2.5 px-4">URL</th>
                            <th className="py-2.5 px-4">Verdict</th>
                            <th className="py-2.5 px-4">Coverage / Index State</th>
                            <th className="py-2.5 px-4">Fetch / Robots</th>
                            <th className="py-2.5 px-4">Last Crawl</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {report.crawlAudit.map((item, idx) => (
                            <tr key={idx} className="hover:bg-orange-50/20">
                              <td className="py-2.5 px-4 font-bold text-slate-900 max-w-xs truncate" title={item.url}>
                                {item.url.replace(/^https?:\/\/(www\.)?aitoolhindi\.online/, '') || '/'}
                              </td>
                              <td className="py-2.5 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                    item.verdict === 'PASS'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : item.verdict === 'ERROR'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {item.verdict}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 text-slate-700">{item.coverageState}</td>
                              <td className="py-2.5 px-4 text-slate-600">
                                {item.pageFetchState} / {item.robotsTxtState}
                              </td>
                              <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                                {item.lastCrawlTime
                                  ? new Date(item.lastCrawlTime).toLocaleDateString('en-IN')
                                  : 'Never'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl space-y-2">
                      <p className="text-xs font-bold text-slate-700">
                        Abhi URL Crawl &amp; Index Inspection run nahi kiya gaya hai.
                      </p>
                      <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                        Upar diye &quot;Inspect All Published URLs (Crawl Audit)&quot; button par click karein taaki sabhi published pages ka live Googlebot crawl status aur coverage state fetch ho sake.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
