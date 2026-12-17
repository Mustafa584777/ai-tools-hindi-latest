import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const GSC_DATA_FILE = path.join(process.cwd(), 'data', 'gsc-data.json');
const PUBLIC_GSC_DATA_FILE = path.join(process.cwd(), 'public', 'gsc-data.json');

export interface GscQueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscPageRow {
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscCountryRow {
  country: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscDeviceRow {
  device: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscDateRow {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscSearchAppearanceRow {
  appearance: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscSitemapInfo {
  path: string;
  lastSubmitted?: string;
  lastDownloaded?: string;
  isPending?: boolean;
  warnings?: string | number;
  errors?: string | number;
  contents?: Array<{ type?: string; submitted?: string | number; indexed?: string | number }>;
}

export interface GscCrawlAuditRow {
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

export interface GscSyncedRecord {
  siteUrl: string;
  rangePreset?: string;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  totalClicks: number;
  totalImpressions: number;
  averageCtr: number;
  averagePosition: number;
  rows: GscQueryRow[];
  pages?: GscPageRow[];
  countries?: GscCountryRow[];
  devices?: GscDeviceRow[];
  dates?: GscDateRow[];
  searchAppearance?: GscSearchAppearanceRow[];
  sitemaps?: GscSitemapInfo[];
  crawlAudit?: GscCrawlAuditRow[];
  syncedAt: string;
}

function mapMetricRows<T extends string>(
  input: unknown,
  keyName: T
): Array<Record<T, string> & { clicks: number; impressions: number; ctr: number; position: number }> {
  if (!Array.isArray(input)) return [];
  return input.map((item: any) => ({
    [keyName]: Array.isArray(item?.keys) ? String(item.keys[0] || '') : String(item?.[keyName] || ''),
    clicks: Number(item?.clicks) || 0,
    impressions: Number(item?.impressions) || 0,
    ctr: Number(item?.ctr) || 0,
    position: Number(item?.position) || 0,
  })) as Array<Record<T, string> & { clicks: number; impressions: number; ctr: number; position: number }>;
}

export async function GET() {
  try {
    if (fs.existsSync(GSC_DATA_FILE)) {
      const raw = fs.readFileSync(GSC_DATA_FILE, 'utf-8');
      const data = JSON.parse(raw);
      return NextResponse.json({ success: true, data });
    }
    return NextResponse.json({ success: true, data: null });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to read GSC sync data';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      siteUrl,
      rangePreset,
      dateRange,
      rows,
      pages,
      countries,
      devices,
      dates,
      searchAppearance,
      sitemaps,
      crawlAudit,
      totalClicks,
      totalImpressions,
      averageCtr,
      averagePosition,
    } = body;

    if (!siteUrl) {
      return NextResponse.json({ success: false, error: 'siteUrl is required' }, { status: 400 });
    }

    const formattedRows: GscQueryRow[] = mapMetricRows(rows, 'query');
    const formattedPages: GscPageRow[] = mapMetricRows(pages, 'page');
    const formattedCountries: GscCountryRow[] = mapMetricRows(countries, 'country');
    const formattedDevices: GscDeviceRow[] = mapMetricRows(devices, 'device');
    const formattedDates: GscDateRow[] = mapMetricRows(dates, 'date');
    const formattedAppearance: GscSearchAppearanceRow[] = mapMetricRows(searchAppearance, 'appearance');

    const clicksSum =
      typeof totalClicks === 'number'
        ? totalClicks
        : formattedRows.reduce((a, b) => a + b.clicks, 0);
    const impressionsSum =
      typeof totalImpressions === 'number'
        ? totalImpressions
        : formattedRows.reduce((a, b) => a + b.impressions, 0);
    const avgCtr =
      typeof averageCtr === 'number'
        ? averageCtr
        : impressionsSum > 0
          ? clicksSum / impressionsSum
          : 0;
    const avgPos =
      typeof averagePosition === 'number'
        ? averagePosition
        : formattedRows.length > 0
          ? formattedRows.reduce((a, b) => a + b.position, 0) / formattedRows.length
          : 0;

    const payload: GscSyncedRecord = {
      siteUrl,
      rangePreset: rangePreset || '16m',
      dateRange: dateRange || {
        startDate: new Date(Date.now() - 485 * 86400000).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
      },
      totalClicks: clicksSum,
      totalImpressions: impressionsSum,
      averageCtr: avgCtr,
      averagePosition: avgPos,
      rows: formattedRows,
      pages: formattedPages,
      countries: formattedCountries,
      devices: formattedDevices,
      dates: formattedDates,
      searchAppearance: formattedAppearance,
      sitemaps: Array.isArray(sitemaps) ? sitemaps : [],
      crawlAudit: Array.isArray(crawlAudit) ? crawlAudit : [],
      syncedAt: new Date().toISOString(),
    };

    const jsonString = JSON.stringify(payload, null, 2);

    try {
      const dataDir = path.dirname(GSC_DATA_FILE);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      fs.writeFileSync(GSC_DATA_FILE, jsonString, 'utf-8');

      const publicDir = path.dirname(PUBLIC_GSC_DATA_FILE);
      if (fs.existsSync(publicDir)) {
        fs.writeFileSync(PUBLIC_GSC_DATA_FILE, jsonString, 'utf-8');
      }
    } catch {
      // Continue even if disk write has non-fatal read-only restrictions
    }

    return NextResponse.json({
      success: true,
      message: 'Complete Google Search Console analytics, countries, devices & crawl data synced.',
      data: payload,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to sync GSC data';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
