import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const GA4_DATA_FILE = path.join(process.cwd(), 'data', 'ga4-data.json');
const PUBLIC_GA4_DATA_FILE = path.join(process.cwd(), 'public', 'ga4-data.json');

export interface Ga4SourceRow {
  channel: string;
  sourceMedium: string;
  sessions: number;
  activeUsers: number;
  pageViews: number;
  engagementRate: number;
  avgSessionDuration: number;
  bounceRate: number;
}

export interface Ga4PageRow {
  path: string;
  title: string;
  pageViews: number;
  activeUsers: number;
  sessions: number;
  avgSessionDuration: number;
  engagementRate: number;
  bounceRate: number;
}

export interface Ga4CountryRow {
  country: string;
  activeUsers: number;
  sessions: number;
  pageViews: number;
  engagementRate: number;
}

export interface Ga4DeviceRow {
  device: string;
  activeUsers: number;
  sessions: number;
  pageViews: number;
  engagementRate: number;
  avgSessionDuration: number;
}

export interface Ga4DateRow {
  date: string;
  activeUsers: number;
  sessions: number;
  pageViews: number;
}

export interface Ga4SyncedRecord {
  propertyId: string;
  propertyName: string;
  accountName?: string;
  rangePreset: string;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  totals: {
    activeUsers: number;
    newUsers: number;
    sessions: number;
    pageViews: number;
    avgSessionDuration: number;
    userEngagementDuration?: number;
    avgEngagementTimePerUser?: number;
    engagementRate: number;
    bounceRate: number;
    engagedSessions: number;
    realtimeActiveUsers?: number;
  };
  sources: Ga4SourceRow[];
  pages: Ga4PageRow[];
  countries: Ga4CountryRow[];
  devices: Ga4DeviceRow[];
  dates: Ga4DateRow[];
  syncedAt: string;
}

export async function GET() {
  try {
    if (fs.existsSync(GA4_DATA_FILE)) {
      const raw = fs.readFileSync(GA4_DATA_FILE, 'utf-8');
      const data = JSON.parse(raw);
      return NextResponse.json({ success: true, data });
    }
    return NextResponse.json({ success: true, data: null });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to read GA4 sync data';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      propertyId,
      propertyName,
      accountName,
      rangePreset,
      dateRange,
      totals,
      sources,
      pages,
      countries,
      devices,
      dates,
    } = body;

    if (!propertyId) {
      return NextResponse.json({ success: false, error: 'propertyId is required' }, { status: 400 });
    }

    const payload: Ga4SyncedRecord = {
      propertyId: String(propertyId),
      propertyName: String(propertyName || propertyId),
      accountName: accountName ? String(accountName) : undefined,
      rangePreset: String(rangePreset || '16m'),
      dateRange: dateRange || {
        startDate: new Date(Date.now() - 485 * 86400000).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
      },
      totals: {
        activeUsers: Number(totals?.activeUsers) || 0,
        newUsers: Number(totals?.newUsers) || 0,
        sessions: Number(totals?.sessions) || 0,
        pageViews: Number(totals?.pageViews) || 0,
        avgSessionDuration: Number(totals?.avgSessionDuration) || 0,
        userEngagementDuration: Number(totals?.userEngagementDuration) || 0,
        avgEngagementTimePerUser: Number(totals?.avgEngagementTimePerUser) || 0,
        engagementRate: Number(totals?.engagementRate) || 0,
        bounceRate: Number(totals?.bounceRate) || 0,
        engagedSessions: Number(totals?.engagedSessions) || 0,
        realtimeActiveUsers:
          typeof totals?.realtimeActiveUsers === 'number' ? totals.realtimeActiveUsers : undefined,
      },
      sources: Array.isArray(sources) ? sources : [],
      pages: Array.isArray(pages) ? pages : [],
      countries: Array.isArray(countries) ? countries : [],
      devices: Array.isArray(devices) ? devices : [],
      dates: Array.isArray(dates) ? dates : [],
      syncedAt: new Date().toISOString(),
    };

    const jsonString = JSON.stringify(payload, null, 2);

    try {
      const dataDir = path.dirname(GA4_DATA_FILE);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      fs.writeFileSync(GA4_DATA_FILE, jsonString, 'utf-8');

      const publicDir = path.dirname(PUBLIC_GA4_DATA_FILE);
      if (fs.existsSync(publicDir)) {
        fs.writeFileSync(PUBLIC_GA4_DATA_FILE, jsonString, 'utf-8');
      }
    } catch {
      // Non-fatal if filesystem is read-only in serverless edge
    }

    return NextResponse.json({
      success: true,
      message: 'Google Analytics (GA4) data synced successfully.',
      data: payload,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to sync GA4 data';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
