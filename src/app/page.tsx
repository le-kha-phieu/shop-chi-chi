import StorefrontClient from '@/components/StorefrontClient';
import { getSettings, listProducts } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [products, settings] = await Promise.all([listProducts(), getSettings()]);
  return <StorefrontClient initialProducts={products} initialSeason={settings.season} />;
}
