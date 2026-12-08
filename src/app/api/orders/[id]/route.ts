import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { deleteOrder, updateOrderStatus } from '@/lib/db';
import type { OrderStatus } from '@/lib/types';

const VALID_STATUSES: OrderStatus[] = ['Mới đặt', 'Đã xác nhận', 'Đang giao', 'Hoàn thành'];

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!getAdminSession()) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const status = String(body?.status || '') as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Trạng thái không hợp lệ' }, { status: 400 });
    }
    const ok = await updateOrderStatus(params.id, status);
    if (!ok) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, status });
  } catch (err) {
    console.error('PATCH /api/orders/[id] error:', err);
    return NextResponse.json({ error: 'Không thể cập nhật trạng thái' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!getAdminSession()) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const ok = await deleteOrder(params.id);
    if (!ok) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/orders/[id] error:', err);
    return NextResponse.json({ error: 'Không thể xóa đơn hàng' }, { status: 500 });
  }
}
