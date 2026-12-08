import type { Metadata } from 'next';
import { Nunito, Quicksand } from 'next/font/google';
import './globals.css';

const nunito = Nunito({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-nunito',
});

const quicksand = Quicksand({
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700'],
  variable: '--font-quicksand',
});

export const metadata: Metadata = {
  title: 'Tiệm Nhỏ Chi Chi — Đồ Xinh Chọn Lọc & Đặt Hàng Nhanh',
  description: 'Cửa hàng đồ gốm, đồ gỗ decor, phụ kiện và nến thơm thủ công ấm áp — đặt đơn siêu nhanh, không cần thanh toán trước.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${nunito.variable} ${quicksand.variable}`}>
      <body className="min-h-screen font-sans text-cocoa antialiased">{children}</body>
    </html>
  );
}
