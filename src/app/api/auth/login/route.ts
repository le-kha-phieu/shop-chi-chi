import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, createSessionToken, verifyCredentials } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email || '').trim();
    const password = String(body?.password || '');

    if (!verifyCredentials(email, password)) {
      return NextResponse.json(
        { error: 'Email hoặc mật khẩu quản trị chưa đúng!' },
        { status: 401 }
      );
    }

    const token = createSessionToken(email);
    const res = NextResponse.json({ ok: true, email: email.toLowerCase() });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Yêu cầu đăng nhập không hợp lệ' }, { status: 400 });
  }
}
