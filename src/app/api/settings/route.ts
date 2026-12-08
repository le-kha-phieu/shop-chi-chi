import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { getSettings, updateSeason } from '@/lib/db';
import type { Season } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await getSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    console.error('GET /api/settings error:', err);
    return NextResponse.json({ settings: { season: 'spring' } });
  }
}

export async function PUT(req: Request) {
  if (!getAdminSession()) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const season = String(body?.season || 'spring') as Season;
    const settings = await updateSeason(season);
    return NextResponse.json({ settings });
  } catch (err) {
    console.error('PUT /api/settings error:', err);
    return NextResponse.json({ error: 'Không thể lưu cài đặt mùa' }, { status: 500 });
  }
}
