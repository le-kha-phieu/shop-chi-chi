import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { createProduct, listProducts } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const products = await listProducts();
    return NextResponse.json({ products });
  } catch (err) {
    console.error('GET /api/products error:', err);
    return NextResponse.json({ error: 'Không thể tải danh sách sản phẩm' }, { status: 500 });
  }
}

export async function POST(req: Request) {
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

    if (!name) {
      return NextResponse.json({ error: 'Vui lòng nhập tên sản phẩm' }, { status: 400 });
    }
    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: 'Giá bán không hợp lệ' }, { status: 400 });
    }
    if (!images.length) {
      return NextResponse.json({ error: 'Vui lòng thêm ít nhất 1 ảnh sản phẩm' }, { status: 400 });
    }

    const product = await createProduct({ name, price, category, badge, description, images });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error('POST /api/products error:', err);
    return NextResponse.json({ error: 'Không thể tạo sản phẩm' }, { status: 500 });
  }
}
