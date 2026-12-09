import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { DEFAULT_SETTINGS, type BackgroundType, type Order, type OrderStatus, type Product, type Season, type ShopSettings } from './types';

const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'PRD-101',
    name: 'Cốc Gốm Tai Gấu Men Kem',
    category: 'Gốm sứ',
    badge: 'Bán chạy',
    price: 165000,
    description:
      'Cốc gốm thủ công nung nhiệt cao, lớp men kem ấm áp kèm quai cầm tai gấu xinh xắn. Dung tích 350ml, dùng được trong lò vi sóng và máy rửa chén.',
    images: [
      'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=1200&q=85',
    ],
    createdAt: new Date(Date.now() - 600000).toISOString(),
  },
  {
    id: 'PRD-102',
    name: 'Túi Tote Vải Canvas Nâu Latte',
    category: 'Phụ kiện',
    badge: 'Mới về',
    price: 145000,
    description:
      'Vải canvas dày dặn đứng form màu nâu sữa nhẹ nhàng, có ngăn nhỏ bên trong đựng vừa laptop 14 inch, sổ tay và bình nước.',
    images: [
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1200&q=85',
    ],
    createdAt: new Date(Date.now() - 500000).toISOString(),
  },
  {
    id: 'PRD-103',
    name: 'Nến Thơm Hương Quế Cam Ấm',
    category: 'Thơm phòng',
    badge: 'Yêu thích',
    price: 195000,
    description:
      'Sáp đậu nành thiên nhiên tỏa hương cam ngọt quyện quế ấm dịu nhẹ, giúp góc bàn làm việc thư giãn suốt 40 giờ đốt.',
    images: [
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=1200&q=85',
    ],
    createdAt: new Date(Date.now() - 400000).toISOString(),
  },
  {
    id: 'PRD-104',
    name: 'Khay Gỗ Sồi Đựng Trà Thủ Công',
    category: 'Đồ gỗ & Decor',
    badge: 'Thủ công',
    price: 240000,
    description:
      'Khay gỗ sồi tự nhiên bo góc mềm mại, phủ dầu thực vật an toàn thực phẩm. Phù hợp bày tách trà, bánh ngọt hoặc chụp ảnh góc chill.',
    images: [
      'https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=85',
    ],
    createdAt: new Date(Date.now() - 300000).toISOString(),
  },
  {
    id: 'PRD-105',
    name: 'Đèn Ngủ Gốm Ánh Vàng Ấm Áp',
    category: 'Đồ gỗ & Decor',
    badge: 'Bán chạy',
    price: 320000,
    description:
      'Đèn bàn ánh sáng vàng 2700K dịu mắt, chân đế kết hợp gỗ ấm và chụp vải linen tối giản, giúp phòng ngủ thêm ấm cúng.',
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1200&q=85',
    ],
    createdAt: new Date(Date.now() - 200000).toISOString(),
  },
  {
    id: 'PRD-106',
    name: 'Bình Hoa Gốm Mộc Dáng Tròn',
    category: 'Gốm sứ',
    badge: 'Giới hạn',
    price: 215000,
    description:
      'Bình cắm hoa gốm sần mộc mạc tông màu cát ấm, cực hợp cắm hoa khô, cành oliu hoặc hoa cúc họa mi trang trí bàn học.',
    images: [
      'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=1200&q=85',
    ],
    createdAt: new Date(Date.now() - 100000).toISOString(),
  },
];

// Connection string supports Vercel Postgres, Neon, Supabase, or any PostgreSQL URL
function getConnectionString(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    undefined
  );
}

export function isPostgresConfigured(): boolean {
  return Boolean(getConnectionString());
}

declare global {
  // eslint-disable-next-line no-var
  var __chichiPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __chichiPgReady: Promise<void> | undefined;
}

function getPool(): Pool {
  if (!global.__chichiPgPool) {
    const connStr = getConnectionString()!;
    global.__chichiPgPool = new Pool({
      connectionString: connStr,
      ssl: connStr.includes('localhost') ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return global.__chichiPgPool;
}

async function ensurePgSchema(): Promise<void> {
  if (!global.__chichiPgReady) {
    global.__chichiPgReady = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'Đồ xinh',
          badge TEXT NOT NULL DEFAULT '',
          price INTEGER NOT NULL DEFAULT 0,
          description TEXT NOT NULL DEFAULT '',
          images JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          product_id TEXT NOT NULL,
          product_name TEXT NOT NULL,
          unit_price INTEGER NOT NULL DEFAULT 0,
          quantity INTEGER NOT NULL DEFAULT 1,
          total_price INTEGER NOT NULL DEFAULT 0,
          customer_name TEXT NOT NULL,
          customer_phone TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'Mới đặt',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS shop_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
      `);

      // Seed default products only if products table is completely empty
      const { rows } = await pool.query('SELECT COUNT(*)::int AS cnt FROM products');
      if (rows[0]?.cnt === 0) {
        for (const p of DEFAULT_PRODUCTS) {
          await pool.query(
            `INSERT INTO products (id, name, category, badge, price, description, images, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
             ON CONFLICT (id) DO NOTHING`,
            [p.id, p.name, p.category, p.badge, p.price, p.description, JSON.stringify(p.images), p.createdAt]
          );
        }
      }

      await pool.query(
        `INSERT INTO shop_settings (key, value) VALUES ('season', 'spring') ON CONFLICT (key) DO NOTHING`
      );
    })();
  }
  return global.__chichiPgReady;
}

// Local JSON fallback for development when DATABASE_URL is not set
interface LocalStore {
  products: Product[];
  orders: Order[];
  settings: ShopSettings;
}

const LOCAL_DB_PATH = path.join(process.cwd(), 'data', 'local-db.json');

function readLocalStore(): LocalStore {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf8')) as LocalStore;
      if (Array.isArray(parsed.products) && Array.isArray(parsed.orders) && parsed.settings) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed
  }
  const initial: LocalStore = {
    products: DEFAULT_PRODUCTS,
    orders: [],
    settings: { ...DEFAULT_SETTINGS },
  };
  writeLocalStore(initial);
  return initial;
}

function writeLocalStore(data: LocalStore): void {
  try {
    const dir = path.dirname(LOCAL_DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // ignore read-only FS errors in serverless without DB
  }
}

// ================= PRODUCTS =================
export async function listProducts(): Promise<Product[]> {
  if (isPostgresConfigured()) {
    await ensurePgSchema();
    const { rows } = await getPool().query(
      `SELECT id, name, category, badge, price, description, images, created_at
       FROM products ORDER BY created_at DESC`
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      badge: r.badge,
      price: Number(r.price),
      description: r.description,
      images: Array.isArray(r.images) ? r.images : [],
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }
  return readLocalStore().products;
}

export async function getProductById(id: string): Promise<Product | null> {
  if (isPostgresConfigured()) {
    await ensurePgSchema();
    const { rows } = await getPool().query(
      `SELECT id, name, category, badge, price, description, images, created_at FROM products WHERE id = $1`,
      [id]
    );
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id,
      name: r.name,
      category: r.category,
      badge: r.badge,
      price: Number(r.price),
      description: r.description,
      images: Array.isArray(r.images) ? r.images : [],
      createdAt: new Date(r.created_at).toISOString(),
    };
  }
  return readLocalStore().products.find((p) => p.id === id) || null;
}

export async function createProduct(input: Omit<Product, 'id' | 'createdAt'>): Promise<Product> {
  const item: Product = {
    id: 'PRD-' + Date.now().toString().slice(-6),
    name: input.name,
    category: input.category || 'Đồ xinh',
    badge: input.badge || '',
    price: Math.max(0, Math.round(Number(input.price) || 0)),
    description: input.description || '',
    images: input.images.slice(0, 5),
    createdAt: new Date().toISOString(),
  };

  if (isPostgresConfigured()) {
    await ensurePgSchema();
    await getPool().query(
      `INSERT INTO products (id, name, category, badge, price, description, images, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)`,
      [item.id, item.name, item.category, item.badge, item.price, item.description, JSON.stringify(item.images), item.createdAt]
    );
    return item;
  }

  const store = readLocalStore();
  store.products.unshift(item);
  writeLocalStore(store);
  return item;
}

export async function updateProduct(
  id: string,
  input: Omit<Product, 'id' | 'createdAt'>
): Promise<Product | null> {
  const clean = {
    name: input.name,
    category: input.category || 'Đồ xinh',
    badge: input.badge || '',
    price: Math.max(0, Math.round(Number(input.price) || 0)),
    description: input.description || '',
    images: input.images.slice(0, 5),
  };

  if (isPostgresConfigured()) {
    await ensurePgSchema();
    const { rows } = await getPool().query(
      `UPDATE products
       SET name = $2, category = $3, badge = $4, price = $5, description = $6, images = $7::jsonb
       WHERE id = $1
       RETURNING id, name, category, badge, price, description, images, created_at`,
      [id, clean.name, clean.category, clean.badge, clean.price, clean.description, JSON.stringify(clean.images)]
    );
    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id,
      name: r.name,
      category: r.category,
      badge: r.badge,
      price: Number(r.price),
      description: r.description,
      images: Array.isArray(r.images) ? r.images : [],
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  const store = readLocalStore();
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  store.products[idx] = { ...store.products[idx], ...clean };
  writeLocalStore(store);
  return store.products[idx];
}

export async function deleteProduct(id: string): Promise<boolean> {
  if (isPostgresConfigured()) {
    await ensurePgSchema();
    const res = await getPool().query('DELETE FROM products WHERE id = $1', [id]);
    return (res.rowCount || 0) > 0;
  }
  const store = readLocalStore();
  const before = store.products.length;
  store.products = store.products.filter((p) => p.id !== id);
  writeLocalStore(store);
  return store.products.length < before;
}

// ================= ORDERS =================
export async function listOrders(): Promise<Order[]> {
  if (isPostgresConfigured()) {
    await ensurePgSchema();
    const { rows } = await getPool().query(
      `SELECT id, product_id, product_name, unit_price, quantity, total_price,
              customer_name, customer_phone, note, status, created_at
       FROM orders ORDER BY created_at DESC`
    );
    return rows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      productName: r.product_name,
      unitPrice: Number(r.unit_price),
      quantity: Number(r.quantity),
      totalPrice: Number(r.total_price),
      customerName: r.customer_name,
      customerPhone: r.customer_phone,
      note: r.note,
      status: r.status as OrderStatus,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }
  return readLocalStore().orders;
}

export async function createOrder(input: {
  productId: string;
  quantity: number;
  customerName: string;
  customerPhone: string;
  note?: string;
}): Promise<Order> {
  const prod = await getProductById(input.productId);
  if (!prod) {
    throw new Error('Sản phẩm không tồn tại');
  }
  const qty = Math.max(1, Math.min(999, Math.round(Number(input.quantity) || 1)));
  const order: Order = {
    id: 'DH-' + String(Math.floor(100000 + Math.random() * 900000)),
    productId: prod.id,
    productName: prod.name,
    unitPrice: prod.price,
    quantity: qty,
    totalPrice: qty * prod.price,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    note: (input.note || '').trim(),
    status: 'Mới đặt',
    createdAt: new Date().toISOString(),
  };

  if (isPostgresConfigured()) {
    await ensurePgSchema();
    await getPool().query(
      `INSERT INTO orders (id, product_id, product_name, unit_price, quantity, total_price, customer_name, customer_phone, note, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        order.id,
        order.productId,
        order.productName,
        order.unitPrice,
        order.quantity,
        order.totalPrice,
        order.customerName,
        order.customerPhone,
        order.note,
        order.status,
        order.createdAt,
      ]
    );
    return order;
  }

  const store = readLocalStore();
  store.orders.unshift(order);
  writeLocalStore(store);
  return order;
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<boolean> {
  if (isPostgresConfigured()) {
    await ensurePgSchema();
    const res = await getPool().query('UPDATE orders SET status = $2 WHERE id = $1', [id, status]);
    return (res.rowCount || 0) > 0;
  }
  const store = readLocalStore();
  const idx = store.orders.findIndex((o) => o.id === id);
  if (idx === -1) return false;
  store.orders[idx].status = status;
  writeLocalStore(store);
  return true;
}

export async function deleteOrder(id: string): Promise<boolean> {
  if (isPostgresConfigured()) {
    await ensurePgSchema();
    const res = await getPool().query('DELETE FROM orders WHERE id = $1', [id]);
    return (res.rowCount || 0) > 0;
  }
  const store = readLocalStore();
  const before = store.orders.length;
  store.orders = store.orders.filter((o) => o.id !== id);
  writeLocalStore(store);
  return store.orders.length < before;
}

// ================= SETTINGS =================
function normalizeSettings(partial: Partial<ShopSettings>): ShopSettings {
  const season: Season = ['spring', 'summer', 'autumn', 'winter'].includes(String(partial.season))
    ? (partial.season as Season)
    : DEFAULT_SETTINGS.season;
  const bgType: BackgroundType = ['season', 'color', 'image'].includes(String(partial.bgType))
    ? (partial.bgType as BackgroundType)
    : DEFAULT_SETTINGS.bgType;
  const petQuotes = Array.isArray(partial.petQuotes)
    ? partial.petQuotes.map((q) => String(q || '').trim()).filter(Boolean)
    : DEFAULT_SETTINGS.petQuotes;

  return {
    season,
    shopName: typeof partial.shopName === 'string' && partial.shopName.trim() ? partial.shopName.trim() : DEFAULT_SETTINGS.shopName,
    heroBadge: typeof partial.heroBadge === 'string' ? partial.heroBadge.trim() : DEFAULT_SETTINGS.heroBadge,
    heroTitle: typeof partial.heroTitle === 'string' && partial.heroTitle.trim() ? partial.heroTitle.trim() : DEFAULT_SETTINGS.heroTitle,
    heroSubtitle: typeof partial.heroSubtitle === 'string' ? partial.heroSubtitle.trim() : DEFAULT_SETTINGS.heroSubtitle,
    searchPlaceholder:
      typeof partial.searchPlaceholder === 'string' && partial.searchPlaceholder.trim()
        ? partial.searchPlaceholder.trim()
        : DEFAULT_SETTINGS.searchPlaceholder,
    trustHighlight: typeof partial.trustHighlight === 'string' ? partial.trustHighlight.trim() : DEFAULT_SETTINGS.trustHighlight,
    footerTagline: typeof partial.footerTagline === 'string' ? partial.footerTagline.trim() : DEFAULT_SETTINGS.footerTagline,
    hotline: typeof partial.hotline === 'string' ? partial.hotline.trim() : DEFAULT_SETTINGS.hotline,
    petQuotes: petQuotes.length ? petQuotes : DEFAULT_SETTINGS.petQuotes,
    bgType,
    bgColor: typeof partial.bgColor === 'string' && partial.bgColor.trim() ? partial.bgColor.trim() : DEFAULT_SETTINGS.bgColor,
    bgImage: typeof partial.bgImage === 'string' ? partial.bgImage.trim() : '',
  };
}

export async function getSettings(): Promise<ShopSettings> {
  if (isPostgresConfigured()) {
    await ensurePgSchema();
    const { rows } = await getPool().query(`SELECT key, value FROM shop_settings`);
    const map = new Map<string, string>();
    rows.forEach((r) => map.set(r.key, r.value));

    let extra: Partial<ShopSettings> = {};
    const configJson = map.get('config');
    if (configJson) {
      try {
        extra = JSON.parse(configJson) as Partial<ShopSettings>;
      } catch {
        extra = {};
      }
    }
    const seasonFromKey = map.get('season') as Season | undefined;
    return normalizeSettings({
      ...extra,
      season: (extra.season || seasonFromKey || DEFAULT_SETTINGS.season) as Season,
    });
  }
  return normalizeSettings(readLocalStore().settings || {});
}

export async function updateSettings(patch: Partial<ShopSettings>): Promise<ShopSettings> {
  const current = await getSettings();
  const next = normalizeSettings({ ...current, ...patch });

  if (isPostgresConfigured()) {
    await ensurePgSchema();
    await getPool().query(
      `INSERT INTO shop_settings (key, value) VALUES ('season', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [next.season]
    );
    await getPool().query(
      `INSERT INTO shop_settings (key, value) VALUES ('config', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [JSON.stringify(next)]
    );
    return next;
  }

  const store = readLocalStore();
  store.settings = next;
  writeLocalStore(store);
  return next;
}
