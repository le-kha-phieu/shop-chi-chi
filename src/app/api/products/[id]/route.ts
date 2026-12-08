import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { deleteProduct, updateProduct } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!getAdminSession()) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const price = Number(body?.price);
    const category = String(body?.category || 'Đồ xinh').trim();
    const badge = String(body?.badge || '').trim();
    const description = String(body?.description || '').trim();
    const images = Array.isArray(body?.images)
      ? body.images.map((x: unknown) => String(x || '').trim()).filter(Boolean)
      : [];

    if (!name || !images.length || !Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: 'Thông tin sản phẩm chưa đầy đủ' }, { status: 400 });
    }

    const updated = await updateProduct(params.id, {
      name,
      price,
      category,
      badge,
      description,
      images,
    });
    if (!updated) {
      return NextResponse.json({ error: 'Không tìm thấy sản phẩm' }, { status: 404 });
    }
    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error('PUT /api/products/[id] error:', err);
    return NextResponse.json({ error: 'Không thể cập nhật sản phẩm' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!getAdminSession()) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const ok = await deleteProduct(params.id);
    if (!ok) {
      return NextResponse.json({ error: 'Không tìm thấy sản phẩm' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/products/[id] error:', err);
    return NextResponse.json({ error: 'Không thể xóa sản phẩm' }, { status: 500 });
  }
}
