export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type OrderStatus = 'Mới đặt' | 'Đã xác nhận' | 'Đang giao' | 'Hoàn thành';

export interface Product {
  id: string;
  name: string;
  category: string;
  badge: string;
  price: number;
  description: string;
  images: string[];
  createdAt: string;
}

export interface Order {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  customerName: string;
  customerPhone: string;
  note: string;
  status: OrderStatus;
  createdAt: string;
}

export interface ShopSettings {
  season: Season;
}

export function formatVND(num: number): string {
  return Number(num || 0).toLocaleString('vi-VN') + 'đ';
}
