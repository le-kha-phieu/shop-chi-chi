export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type OrderStatus = 'Mới đặt' | 'Đã xác nhận' | 'Đang giao' | 'Hoàn thành';

export type BackgroundType = 'season' | 'color' | 'image';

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
  shopName: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  trustHighlight: string;
  footerTagline: string;
  hotline: string;
  petQuotes: string[];
  bgType: BackgroundType;
  bgColor: string;
  bgImage: string;
}

export const DEFAULT_SETTINGS: ShopSettings = {
  season: 'spring',
  shopName: 'Tiệm Nhỏ Chi Chi',
  heroBadge: 'Không cần thanh toán online · Bấm vào ảnh để phóng to sắc nét',
  heroTitle: 'Góc nhỏ đồ xinh ấm áp cho tổ ấm của bạn',
  heroSubtitle:
    'Chọn món đồ bạn thích, xem đủ góc ảnh gốc toàn màn hình và đặt đơn siêu gọn — chốt đơn xong còn có bé thú cưng ra gửi lời cảm ơn cực đáng yêu nữa nha!',
  searchPlaceholder: 'Tìm kiếm cốc gốm, khay gỗ, đèn ngủ, nến thơm...',
  trustHighlight: '✨ Kiểm tra hàng thoải mái khi nhận',
  footerTagline: 'Đồ xinh thủ công & decor ấm áp mỗi ngày 🧡',
  hotline: '0901 234 567',
  petQuotes: [
    'Gâu gâu! Chào bạn nha 🧡',
    'Kéo thả bế mình đi chơi được đó! 🐾',
    'Đặt đơn xong có bạn thú ra cảm ơn nha 🎉',
    'Bấm vào ảnh sản phẩm để xem full gốc 🔍',
    'Không cần thanh toán trước đâu nè ✨',
    'Chúc bạn một ngày thật ấm áp ☕',
  ],
  bgType: 'season',
  bgColor: '#FDF8F2',
  bgImage: '',
};

export function formatVND(num: number): string {
  return Number(num || 0).toLocaleString('vi-VN') + 'đ';
}
