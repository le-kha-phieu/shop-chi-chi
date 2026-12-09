import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { getSettings, updateSettings } from '@/lib/db';
import { DEFAULT_SETTINGS, type ShopSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await getSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    console.error('GET /api/settings error:', err);
    return NextResponse.json({ settings: DEFAULT_SETTINGS });
  }
}

export async function PUT(req: Request) {
  if (!getAdminSession()) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<ShopSettings>;
    const settings = await updateSettings(body || {});
    return NextResponse.json({ settings });
  } catch (err) {
    console.error('PUT /api/settings error:', err);
    return NextResponse.json({ error: 'Không thể lưu cài đặt giao diện' }, { status: 500 });
  }
}
