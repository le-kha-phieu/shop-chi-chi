import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { createOrder, listOrders } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!getAdminSession()) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const orders = await listOrders();
    return NextResponse.json({ orders });
  } catch (err) {
    console.error('GET /api/orders error:', err);
    return NextResponse.json({ error: 'Không thể tải danh sách đơn hàng' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const productId = String(body?.productId || '').trim();
    const quantity = Number(body?.quantity || 1);
    const customerName = String(body?.customerName || '').trim();
    const customerPhone = String(body?.customerPhone || '').trim();
    const note = String(body?.note || '').trim();

    if (!productId || !customerName || !customerPhone) {
      return NextResponse.json(
        { error: 'Vui lòng điền đầy đủ họ tên và số điện thoại!' },
        { status: 400 }
      );
    }

    const order = await createOrder({
      productId,
      quantity,
      customerName,
      customerPhone,
      note,
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    const message = err instanceof Error ? err.message : 'Không thể tạo đơn hàng';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
