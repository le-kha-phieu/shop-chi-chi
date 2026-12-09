import type { Metadata } from 'next';
import { Nunito, Quicksand } from 'next/font/google';
import { getSettings } from '@/lib/db';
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

export async function generateMetadata(): Promise<Metadata> {
  try {
    const settings = await getSettings();
    return {
      title: settings.shopName || 'Tiệm nhỏ Chi Chi',
      description: 'Tiệm nhỏ Chi Chi — đặt đơn nhanh, không cần thanh toán trước.',
    };
  } catch {
    return {
      title: 'Tiệm nhỏ Chi Chi',
      description: 'Tiệm nhỏ Chi Chi — đặt đơn nhanh, không cần thanh toán trước.',
    };
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${nunito.variable} ${quicksand.variable}`}>
      <body className="min-h-screen font-sans text-cocoa antialiased">{children}</body>
    </html>
  );
}
