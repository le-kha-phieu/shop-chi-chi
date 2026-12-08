import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { isPostgresConfigured } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getAdminSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    email: session?.email || null,
    databaseMode: isPostgresConfigured() ? 'postgres' : 'local-json',
  });
}
