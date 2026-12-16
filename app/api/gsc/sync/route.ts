import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

const GSC_DATA_FILE = path.join(process.cwd(), 'data', 'gsc-data.json');
const PUBLIC_GSC_DATA_FILE = path.join(process.cwd(), 'public', 'gsc-data.json');

export interface GscSyncedRecord {
  siteUrl: string;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  totalClicks: number;
  totalImpressions: number;
  averageCtr: number;
  averagePosition: number;
  rows: Array<{
    query: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }>;
  syncedAt: string;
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
    const { siteUrl, dateRange, rows, totalClicks, totalImpressions } = body;

    if (!siteUrl) {
      return NextResponse.json({ success: false, error: 'siteUrl is required' }, { status: 400 });
    }

    const formattedRows = Array.isArray(rows)
      ? rows.map((r: any) => ({
          query: Array.isArray(r.keys) ? r.keys[0] : (r.query || ''),
          clicks: Number(r.clicks) || 0,
          impressions: Number(r.impressions) || 0,
          ctr: Number(r.ctr) || 0,
          position: Number(r.position) || 0,
        }))
      : [];

    const clicksSum = typeof totalClicks === 'number' ? totalClicks : formattedRows.reduce((a, b) => a + b.clicks, 0);
    const impressionsSum = typeof totalImpressions === 'number' ? totalImpressions : formattedRows.reduce((a, b) => a + b.impressions, 0);
    const avgCtr = impressionsSum > 0 ? clicksSum / impressionsSum : 0;
    const avgPos = formattedRows.length > 0 ? formattedRows.reduce((a, b) => a + b.position, 0) / formattedRows.length : 0;

    const payload: GscSyncedRecord = {
      siteUrl,
      dateRange: dateRange || {
        startDate: new Date(Date.now() - 28 * 86400000).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
      },
      totalClicks: clicksSum,
      totalImpressions: impressionsSum,
      averageCtr: avgCtr,
      averagePosition: avgPos,
      rows: formattedRows,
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
      message: 'Google Search Console data successfully synced for AI chat analysis.',
      data: payload,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to sync GSC data';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
