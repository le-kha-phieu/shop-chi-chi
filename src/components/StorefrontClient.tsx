'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SeasonCanvas from '@/components/SeasonCanvas';
import ShibaPet from '@/components/ShibaPet';
import { ANIMAL_MASCOTS, FUNNY_THANK_YOUS, type AnimalMascot, type ThankYouQuote } from '@/lib/mascots';
import { formatVND, type Order, type Product, type ShopSettings } from '@/lib/types';

const MY_ORDERS_KEY = 'chichi_my_recent_orders_v1';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  rotSpeed: number;
  color: string;
  life: number;
}

export default function StorefrontClient({
  initialProducts,
  initialSettings,
}: {
  initialProducts: Product[];
  initialSettings: ShopSettings;
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [settings, setSettings] = useState<ShopSettings>(initialSettings);
  const season = settings.season;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [sort, setSort] = useState<'default' | 'price-asc' | 'price-desc'>('default');

  // Pet state
  const [petVisible, setPetVisible] = useState(true);
  const [petHasCustomY, setPetHasCustomY] = useState(false);
  const [petCheer, setPetCheer] = useState({ msg: '', seq: 0 });
  const [petResetSeq, setPetResetSeq] = useState(0);

  // Order modal state
  const [selectedProd, setSelectedProd] = useState<Product | null>(null);
  const [modalImgIdx, setModalImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [qty, setQty] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  // Thank-you mascot state
  const [mascotPair, setMascotPair] = useState<{ animal: AnimalMascot; thankYou: ThankYouQuote; key: number }>({
    animal: ANIMAL_MASCOTS[0],
    thankYou: FUNNY_THANK_YOUS[0],
    key: 0,
  });
  const lastMascotIdx = useRef({ a: -1, q: -1 });

  // Recent orders on this device
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [myOrdersOpen, setMyOrdersOpen] = useState(false);

  // Confetti canvas
  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const confettiPieces = useRef<ConfettiPiece[]>([]);
  const confettiRunning = useRef(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(MY_ORDERS_KEY) || '[]');
      if (Array.isArray(saved)) setMyOrders(saved);
    } catch {
      // ignore
    }
  }, []);

  // Poll settings/products gently when tab regains focus so admin changes appear live
  useEffect(() => {
    const syncLatest = async () => {
      try {
        const [pRes, sRes] = await Promise.all([
          fetch('/api/products', { cache: 'no-store' }),
          fetch('/api/settings', { cache: 'no-store' }),
        ]);
        if (pRes.ok) {
          const data = await pRes.json();
          if (Array.isArray(data.products)) setProducts(data.products);
        }
        if (sRes.ok) {
          const data = await sRes.json();
          if (data.settings) setSettings(data.settings);
        }
      } catch {
        // ignore network hiccup
      }
    };
    window.addEventListener('focus', syncLatest);
    return () => window.removeEventListener('focus', syncLatest);
  }, []);

  const launchConfetti = useCallback(() => {
    const canvas = confettiRef.current;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = ['#F28444', '#FBBF24', '#FB7185', '#34D399', '#60A5FA', '#F472B6'];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.42;
    for (let i = 0; i < 65; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8;
      confettiPieces.current.push({
        x: cx + (Math.random() - 0.5) * 140,
        y: cy + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
      });
    }

    if (!confettiRunning.current) {
      confettiRunning.current = true;
      const tick = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiPieces.current = confettiPieces.current.filter((p) => p.life > 0.02);
        confettiPieces.current.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.22;
          p.vx *= 0.985;
          p.rot += p.rotSpeed;
          p.life -= 0.014;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        });
        if (confettiPieces.current.length) {
          requestAnimationFrame(tick);
        } else {
          confettiRunning.current = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      };
      requestAnimationFrame(tick);
    }
  }, []);

  const spinRandomThankYou = useCallback(() => {
    let aIdx = Math.floor(Math.random() * ANIMAL_MASCOTS.length);
    if (aIdx === lastMascotIdx.current.a && ANIMAL_MASCOTS.length > 1) {
      aIdx = (aIdx + 1) % ANIMAL_MASCOTS.length;
    }
    let qIdx = Math.floor(Math.random() * FUNNY_THANK_YOUS.length);
    if (qIdx === lastMascotIdx.current.q && FUNNY_THANK_YOUS.length > 1) {
      qIdx = (qIdx + 1) % FUNNY_THANK_YOUS.length;
    }
    lastMascotIdx.current = { a: aIdx, q: qIdx };
    const animal = ANIMAL_MASCOTS[aIdx];
    const thankYou = FUNNY_THANK_YOUS[qIdx];
    setMascotPair((prev) => ({ animal, thankYou, key: prev.key + 1 }));
    setPetCheer((prev) => ({ msg: thankYou.quote, seq: prev.seq + 1 }));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['Tất cả']);
    products.forEach((p) => {
      if (p.category?.trim()) set.add(p.category.trim());
    });
    return Array.from(set);
  }, [products]);

  useEffect(() => {
    if (category !== 'Tất cả' && !categories.includes(category)) {
      setCategory('Tất cả');
    }
  }, [category, categories]);

  const filteredProducts = useMemo(() => {
    const kw = search.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchKw =
        !kw ||
        p.name.toLowerCase().includes(kw) ||
        (p.description || '').toLowerCase().includes(kw) ||
        (p.category || '').toLowerCase().includes(kw);
      const matchCat = category === 'Tất cả' || (p.category || 'Đồ xinh') === category;
      return matchKw && matchCat;
    });
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, search, category, sort]);

  const openProductModal = (prod: Product) => {
    setSelectedProd(prod);
    setModalImgIdx(0);
    setQty(1);
    setCustomerName('');
    setCustomerPhone('');
    setNote('');
    setOrderError('');
    setCreatedOrder(null);
  };

  const closeOrderModal = () => {
    setSelectedProd(null);
    setLightboxOpen(false);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProd) return;
    setSubmitting(true);
    setOrderError('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProd.id,
          quantity: qty,
          customerName,
          customerPhone,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error || 'Đặt hàng không thành công, bạn thử lại nhé!');
        return;
      }
      const order = data.order as Order;
      setCreatedOrder(order);
      const updatedMine = [order, ...myOrders].slice(0, 20);
      setMyOrders(updatedMine);
      try {
        localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(updatedMine));
      } catch {
        // ignore
      }
      spinRandomThankYou();
      launchConfetti();
    } catch {
      setOrderError('Mất kết nối mạng, bạn vui lòng thử lại!');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxOpen && selectedProd) {
        const total = selectedProd.images.length || 1;
        if (e.key === 'Escape') setLightboxOpen(false);
        if (e.key === 'ArrowLeft' && total > 1) setModalImgIdx((i) => (i - 1 + total) % total);
        if (e.key === 'ArrowRight' && total > 1) setModalImgIdx((i) => (i + 1) % total);
        return;
      }
      if (e.key === 'Escape') {
        setSelectedProd(null);
        setMyOrdersOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, selectedProd]);

  const activeImgs =
    selectedProd?.images?.length
      ? selectedProd.images
      : ['https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=1200&q=85'];

  const wrapperBgClass = settings.bgType === 'season' ? `season-${season}` : '';
  const wrapperBgStyle: React.CSSProperties =
    settings.bgType === 'color'
      ? { backgroundColor: settings.bgColor || '#FDF8F2' }
      : settings.bgType === 'image' && settings.bgImage
      ? {
          backgroundImage: `linear-gradient(rgba(253, 248, 242, 0.45), rgba(253, 248, 242, 0.55)), url(${settings.bgImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
        }
      : {};

  return (
    <div
      style={wrapperBgStyle}
      className={`min-h-screen flex flex-col ${wrapperBgClass}`}
    >
      <SeasonCanvas season={season} />
      <canvas ref={confettiRef} className="fixed inset-0 w-screen h-screen pointer-events-none z-[80]" />

      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#FFFDF9]/85 backdrop-blur-md border-b border-latte/90">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <Link href="/" className="flex items-center gap-2 sm:gap-3 group min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-2xl bg-gradient-to-br from-apricotSoft to-[#FAD4BC] border border-latte flex items-center justify-center text-apricot shadow-sm group-hover:scale-105 transition">
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L12 4l9 6.5M5 9.5V19a1 1 0 001 1h12a1 1 0 001-1V9.5M9.5 20v-6h5v6" />
              </svg>
            </div>
            <span className="font-display font-bold text-base sm:text-lg text-cocoa leading-none tracking-tight truncate">
              {settings.shopName}
            </span>
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMyOrdersOpen(true)}
              className="pill-btn px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold bg-apricotSoft/80 border border-apricot/25 text-apricot hover:bg-apricot hover:text-white flex items-center gap-1.5"
            >
              <span>🧾</span>
              <span className="hidden sm:inline">Đơn đã đặt</span>
              <span className="px-1.5 py-0.5 rounded-full bg-apricot text-white text-[10px] font-extrabold leading-none">
                {myOrders.length}
              </span>
            </button>
            <Link
              href="/admin"
              className="pill-btn px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-bold bg-cardbg border border-latte text-cocoa hover:border-apricot hover:text-apricot"
            >
              Quản trị
            </Link>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 max-w-6xl mx-auto w-full px-3 sm:px-6 pt-4 sm:pt-7 pb-10 sm:pb-12 flex-1">
        {/* Hero */}
        <section className="bg-cardbg/92 backdrop-blur-md border border-latte rounded-[24px] sm:rounded-[32px] p-4 sm:p-9 mb-6 sm:mb-8 text-center relative overflow-hidden shadow-sm">
          <div className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full bg-apricotSoft/60 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-16 w-56 h-56 rounded-full bg-[#FDE68A]/35 blur-2xl" />

          <div className="relative z-10">
            {settings.heroBadge && (
              <div className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-apricotSoft text-apricot text-[11px] sm:text-xs font-bold mb-3 border border-apricot/20 max-w-full">
                <span>🐾</span> <span className="line-clamp-1">{settings.heroBadge}</span>
              </div>
            )}
            <h1 className="font-display text-xl sm:text-4xl font-bold text-cocoa tracking-tight leading-snug">
              {settings.heroTitle}
            </h1>
            {settings.heroSubtitle && (
              <p className="text-xs sm:text-sm text-cocoaMuted mt-2 sm:mt-2.5 max-w-xl mx-auto leading-relaxed">
                {settings.heroSubtitle}
              </p>
            )}

            {/* Search + Sort */}
            <div className="max-w-2xl mx-auto mt-4 sm:mt-6 flex flex-col sm:flex-row gap-2 sm:gap-2.5">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={settings.searchPlaceholder}
                  className="w-full pl-10 sm:pl-11 pr-9 py-2.5 sm:py-3 text-base sm:text-sm bg-cream border border-latte rounded-full focus:outline-none focus:border-apricot focus:ring-2 focus:ring-apricot/15 transition placeholder:text-cocoaMuted/70"
                />
                <svg className="w-4 h-4 text-cocoaMuted absolute left-3.5 sm:left-4 top-3 sm:top-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-2.5 w-6 h-6 rounded-full bg-latte/70 hover:bg-apricot hover:text-white text-cocoa text-xs font-bold"
                  >
                    ✕
                  </button>
                )}
              </div>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as 'default' | 'price-asc' | 'price-desc')}
                className="px-4 py-2.5 sm:py-3 text-xs font-bold bg-cream border border-latte rounded-full text-cocoa focus:outline-none focus:border-apricot cursor-pointer"
              >
                <option value="default">Sắp xếp: Nổi bật</option>
                <option value="price-asc">Giá: Thấp đến Cao</option>
                <option value="price-desc">Giá: Cao đến Thấp</option>
              </select>
            </div>

            {/* Category pills (scrollable strip on mobile, centered wrap on desktop) */}
            <div className="mt-3.5 sm:mt-4 flex sm:flex-wrap items-center justify-start sm:justify-center gap-2 overflow-x-auto sm:overflow-visible no-scrollbar pb-1 -mx-1 px-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`pill-btn shrink-0 whitespace-nowrap px-3.5 sm:px-4 py-1.5 text-xs font-bold border ${
                    cat === category
                      ? 'bg-apricot text-white border-apricot shadow-sm'
                      : 'bg-cream text-cocoa border-latte hover:border-apricot hover:text-apricot'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Pet controls */}
            <div className="mt-4 pt-4 border-t border-latte/60 flex flex-wrap justify-center items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPetVisible((v) => !v)}
                className="text-[11px] font-bold text-cocoaMuted hover:text-apricot bg-cream border border-latte px-3.5 py-1.5 rounded-full transition"
              >
                {petVisible ? '🐕 Bé Cún: Bật (kéo thả bé đi chơi được nha!)' : '🐕 Bé Cún: Đang nghỉ'}
              </button>
              {petHasCustomY && (
                <button
                  type="button"
                  onClick={() => setPetResetSeq((s) => s + 1)}
                  className="text-[11px] font-bold text-apricot bg-apricotSoft border border-apricot/30 px-3.5 py-1.5 rounded-full transition hover:bg-apricot hover:text-white"
                >
                  ↺ Về góc cũ
                </button>
              )}
              {settings.trustHighlight && (
                <span className="text-[11px] font-semibold text-cocoaMuted bg-cream/80 border border-latte/80 px-3 py-1.5 rounded-full">
                  {settings.trustHighlight}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Count Bar */}
        <div className="flex items-center justify-between mb-4 px-1">
          <p className="text-xs font-bold text-cocoaMuted">
            Hiển thị <span className="text-cocoa font-extrabold">{filteredProducts.length}</span> sản phẩm tuyển chọn
          </p>
          <span className="text-[11px] text-cocoaMuted hidden sm:inline">Nhấn vào sản phẩm để xem chi tiết & đặt nhanh</span>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-cardbg/90 border border-latte rounded-3xl text-sm text-cocoaMuted">
            <div className="text-3xl mb-2">🐾</div>
            Không tìm thấy sản phẩm phù hợp rồi, bạn thử từ khóa khác nha!
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {filteredProducts.map((p) => {
              const img0 =
                p.images?.[0] ||
                'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=1200&q=85';
              return (
                <div
                  key={p.id}
                  onClick={() => openProductModal(p)}
                  className="cute-card overflow-hidden cursor-pointer flex flex-col group"
                >
                  <div className="relative aspect-square bg-white overflow-hidden flex items-center justify-center">
                    <img
                      src={img0}
                      alt={p.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    {p.badge && (
                      <span className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-apricot text-white text-[10px] sm:text-[11px] font-extrabold px-2 sm:px-2.5 py-0.5 rounded-full shadow-sm">
                        {p.badge}
                      </span>
                    )}
                    {p.images && p.images.length > 1 && (
                      <span className="absolute top-2 right-2 sm:top-3 sm:right-3 bg-cardbg/90 backdrop-blur-xs border border-latte text-cocoa text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 rounded-full">
                        📷 {p.images.length}
                      </span>
                    )}
                  </div>
                  <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="inline-block text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-cocoaMuted bg-cream border border-latte/80 px-2 sm:px-2.5 py-0.5 rounded-full mb-1.5 sm:mb-2">
                        {p.category || 'Đồ xinh'}
                      </span>
                      <h3 className="font-display font-bold text-sm sm:text-base text-cocoa line-clamp-2 sm:line-clamp-1 group-hover:text-apricot transition leading-snug">
                        {p.name}
                      </h3>
                      <p className="hidden sm:line-clamp-2 text-xs text-cocoaMuted mt-1 leading-relaxed">{p.description}</p>
                    </div>
                    <div className="mt-2.5 sm:mt-4 pt-2.5 sm:pt-3 border-t border-latte/70 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-extrabold text-sm sm:text-base text-apricot">{formatVND(p.price)}</span>
                      <span className="pill-btn px-2.5 sm:px-4 py-1 sm:py-1.5 bg-apricotSoft group-hover:bg-apricot group-hover:text-white text-apricot font-bold text-[11px] sm:text-xs transition">
                        Đặt mua
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-auto border-t border-latte/80 bg-cardbg/85 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cocoaMuted">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-cocoa">{settings.shopName}</span>
            {settings.footerTagline && (
              <>
                <span>·</span>
                <span>{settings.footerTagline}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-4">
            {settings.hotline && (
              <span>
                Hotline xác nhận đơn: <strong className="text-cocoa">{settings.hotline}</strong>
              </span>
            )}
            <Link href="/admin" className="font-bold text-apricot hover:underline">
              Trang quản trị →
            </Link>
          </div>
        </div>
      </footer>

      {/* Draggable Shiba Pet */}
      <ShibaPet
        visible={petVisible}
        quotes={settings.petQuotes}
        cheerMessage={petCheer.msg}
        cheerSeq={petCheer.seq}
        resetSeq={petResetSeq}
        onCustomYChange={setPetHasCustomY}
      />

      {/* Order Modal */}
      {selectedProd && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) closeOrderModal();
          }}
          className="fixed inset-0 z-50 bg-[#4A3525]/50 backdrop-blur-xs flex items-start sm:items-center justify-center p-2 sm:p-5 overflow-y-auto"
        >
          <div className="bg-cardbg border-2 border-latte rounded-[24px] sm:rounded-[30px] w-full max-w-4xl max-h-[94dvh] flex flex-col overflow-hidden shadow-2xl my-auto">
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 bg-cream border-b border-latte shrink-0">
              <span className="font-display font-bold text-sm sm:text-base text-cocoa">Thông tin sản phẩm & Đặt đơn</span>
              <button
                type="button"
                onClick={closeOrderModal}
                className="w-8 h-8 rounded-full bg-cardbg border border-latte hover:bg-apricotSoft text-cocoa flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 overflow-y-auto custom-scroll">
              {/* Left: Gallery & Info */}
              <div className="md:col-span-6 p-5 sm:p-6 bg-cream/65 border-b md:border-b-0 md:border-r border-latte flex flex-col justify-between">
                <div>
                  <div
                    onClick={() => setLightboxOpen(true)}
                    title="Bấm để xem ảnh gốc toàn màn hình"
                    className="group aspect-square rounded-2xl overflow-hidden bg-white border border-latte mb-3 relative cursor-zoom-in flex items-center justify-center p-2"
                  >
                    <img
                      src={activeImgs[modalImgIdx] || activeImgs[0]}
                      alt={selectedProd.name}
                      className="max-w-full max-h-full object-contain transition duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-2.5 left-2.5 bg-[#4A3525]/75 text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 opacity-90 group-hover:bg-apricot transition">
                      🔍 Xem ảnh gốc full
                    </span>
                    <span className="absolute bottom-2.5 right-2.5 bg-[#4A3525]/75 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                      {modalImgIdx + 1} / {activeImgs.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2 mb-4">
                    {activeImgs.map((src, i) => (
                      <button
                        key={`${src}-${i}`}
                        type="button"
                        onClick={() => setModalImgIdx(i)}
                        className={`aspect-square rounded-xl overflow-hidden bg-white border-2 ${
                          i === modalImgIdx ? 'border-apricot' : 'border-latte opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img src={src} alt="" className="w-full h-full object-contain" />
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-apricotSoft text-apricot">
                      {selectedProd.category || 'Đồ xinh'}
                    </span>
                    {selectedProd.badge && (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cocoa text-white">
                        {selectedProd.badge}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-xl font-bold text-cocoa">{selectedProd.name}</h2>
                  <p className="text-lg font-extrabold text-apricot mt-0.5">{formatVND(selectedProd.price)}</p>
                  <p className="text-sm text-cocoaMuted mt-2.5 leading-relaxed whitespace-pre-line max-h-28 overflow-y-auto custom-scroll">
                    {selectedProd.description}
                  </p>
                </div>
              </div>

              {/* Right: Form OR Animal Mascot Thank You */}
              <div className="md:col-span-6 p-5 sm:p-6 flex flex-col justify-center">
                {!createdOrder ? (
                  <div>
                    <h3 className="font-display font-bold text-lg text-cocoa mb-1">Điền thông tin nhận hàng</h3>
                    <p className="text-xs text-cocoaMuted mb-4">
                      Không cần chuyển khoản trước — đơn hàng sẽ gửi thẳng về cửa hàng để xác nhận.
                    </p>
                    <form onSubmit={handleSubmitOrder} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-cocoa mb-1">Số lượng muốn đặt *</label>
                        <div className="flex items-center justify-between bg-cream border border-latte rounded-2xl p-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setQty((q) => Math.max(1, q - 1))}
                              className="w-9 h-9 rounded-xl bg-cardbg border border-latte font-bold text-base hover:border-apricot"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={999}
                              value={qty}
                              onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                              className="w-12 text-center font-bold text-sm bg-transparent focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setQty((q) => Math.min(999, q + 1))}
                              className="w-9 h-9 rounded-xl bg-cardbg border border-latte font-bold text-base hover:border-apricot"
                            >
                              +
                            </button>
                          </div>
                          <div className="pr-3 text-right">
                            <span className="text-[11px] text-cocoaMuted block">Tạm tính</span>
                            <span className="font-extrabold text-base text-apricot">
                              {formatVND(qty * selectedProd.price)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-cocoa mb-1">Họ và tên của bạn *</label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Ví dụ: Nguyễn Minh Anh"
                          className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-cocoa mb-1">Số điện thoại liên hệ *</label>
                        <input
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="Ví dụ: 0901 234 567"
                          className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-cocoa mb-1">
                          Ghi chú thêm (địa chỉ, giờ giao, gói quà...)
                        </label>
                        <textarea
                          rows={2}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="Ví dụ: Giao giờ hành chính, gói quà thắt nơ giúp mình nhé..."
                          className="w-full px-3.5 py-2 text-base sm:text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                        />
                      </div>
                      {orderError && <p className="text-xs font-bold text-rose-500">{orderError}</p>}
                      <button
                        type="submit"
                        disabled={submitting}
                        className="pill-btn w-full py-3.5 bg-apricot hover:bg-apricotHover disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-apricot/25"
                      >
                        {submitting ? 'Đang gửi đơn hàng...' : 'Xác nhận đặt đơn hàng 🧡'}
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="text-center py-2">
                    {/* Speech Bubble */}
                    <div
                      key={`bubble-${mascotPair.key}`}
                      className="speech-bubble-tail speech-bubble-anim bg-cardbg border-2 border-apricot rounded-2xl px-4 py-3 mb-4 shadow-sm"
                    >
                      <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-apricotSoft text-apricot mb-1.5">
                        {mascotPair.thankYou.tag}
                      </span>
                      <p className="font-display font-bold text-sm sm:text-base text-cocoa leading-snug">
                        “{mascotPair.thankYou.quote}”
                      </p>
                    </div>

                    {/* Animated Animal SVG */}
                    <div className="flex flex-col items-center justify-center mb-3">
                      <div
                        key={`animal-${mascotPair.key}`}
                        style={{
                          backgroundColor: mascotPair.animal.accentBg,
                          borderColor: mascotPair.animal.accentBorder,
                        }}
                        className="w-28 h-28 rounded-full flex items-center justify-center p-2.5 border-2 shadow-md mascot-pop-in"
                      >
                        <div
                          className="w-full h-full mascot-idle"
                          dangerouslySetInnerHTML={{ __html: mascotPair.animal.svg }}
                        />
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs font-extrabold text-cocoa">{mascotPair.animal.name}</span>
                        <button
                          type="button"
                          onClick={spinRandomThankYou}
                          className="pill-btn px-2.5 py-1 text-[11px] font-bold bg-apricotSoft text-apricot hover:bg-apricot hover:text-white border border-apricot/25"
                        >
                          🎲 Đổi con vật & lời chúc
                        </button>
                      </div>
                    </div>

                    {/* Receipt */}
                    <div className="bg-cream border border-latte rounded-2xl p-3.5 my-3 text-left text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-cocoaMuted">Mã đơn hàng:</span>
                        <span className="font-bold text-apricot">{createdOrder.id}</span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-cocoaMuted shrink-0">Sản phẩm:</span>
                        <span className="font-bold text-cocoa text-right">{createdOrder.productName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-cocoaMuted">Số lượng:</span>
                        <span className="font-bold text-cocoa">{createdOrder.quantity}</span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-cocoaMuted shrink-0">Khách nhận:</span>
                        <span className="font-bold text-cocoa text-right">
                          {createdOrder.customerName} ({createdOrder.customerPhone})
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-latte pt-1.5">
                        <span className="text-cocoaMuted">Tổng tạm tính:</span>
                        <span className="font-extrabold text-apricot">{formatVND(createdOrder.totalPrice)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={closeOrderModal}
                      className="pill-btn w-full py-3 bg-cocoa hover:bg-apricot text-white font-bold text-xs"
                    >
                      Tiếp tục xem món khác ✨
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* My Recent Orders Modal */}
      {myOrdersOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMyOrdersOpen(false);
          }}
          className="fixed inset-0 z-50 bg-[#4A3525]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-cardbg border-2 border-latte rounded-[28px] w-full max-w-xl max-h-[82vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-cream border-b border-latte flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-cocoa">Đơn hàng gần đây của bạn</h3>
                <p className="text-[11px] text-cocoaMuted">Đã gửi trực tiếp về hệ thống Tiệm Nhỏ Chi Chi</p>
              </div>
              <button
                type="button"
                onClick={() => setMyOrdersOpen(false)}
                className="w-8 h-8 rounded-full bg-cardbg border border-latte hover:bg-apricotSoft text-cocoa font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-5 overflow-y-auto custom-scroll space-y-3 flex-1">
              {myOrders.length === 0 ? (
                <div className="text-center py-10 text-xs text-cocoaMuted">
                  Bạn chưa đặt đơn hàng nào. Chọn một món xinh để mở bát nha 🐾
                </div>
              ) : (
                myOrders.map((o) => (
                  <div
                    key={o.id}
                    className="bg-cream border border-latte rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-apricot">{o.id}</span>
                        <span className="px-2 py-0.5 rounded-full bg-cardbg border border-latte text-[10px] font-bold text-cocoa">
                          {o.status}
                        </span>
                      </div>
                      <p className="font-display font-bold text-sm text-cocoa mt-1">
                        {o.productName} <span className="text-cocoaMuted font-normal">× {o.quantity}</span>
                      </p>
                      <p className="text-[11px] text-cocoaMuted mt-0.5">
                        {o.customerName} · {o.customerPhone}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="font-extrabold text-sm text-cocoa block">{formatVND(o.totalPrice)}</span>
                      <span className="text-[10px] text-cocoaMuted">
                        {new Date(o.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxOpen && selectedProd && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-5xl flex items-center justify-between text-white mb-3 px-2">
            <span className="text-xs sm:text-sm font-bold text-white/90">
              {selectedProd.name} — Ảnh gốc {modalImgIdx + 1} / {activeImgs.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="px-4 py-1.5 rounded-full bg-white/15 hover:bg-apricot text-white text-xs font-bold transition"
            >
              ✕ Đóng ảnh phóng to
            </button>
          </div>
          <div className="relative w-full flex-1 flex items-center justify-center overflow-hidden">
            {activeImgs.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setModalImgIdx((i) => (i - 1 + activeImgs.length) % activeImgs.length);
                }}
                className="absolute left-2 sm:left-6 z-10 w-11 h-11 rounded-full bg-white/20 hover:bg-apricot text-white font-bold text-lg flex items-center justify-center transition"
              >
                ‹
              </button>
            )}
            <img
              src={activeImgs[modalImgIdx] || activeImgs[0]}
              alt="Ảnh gốc đầy đủ"
              onClick={(e) => e.stopPropagation()}
              className="max-w-[95vw] max-h-[82vh] w-auto h-auto object-contain rounded-xl shadow-2xl select-none"
            />
            {activeImgs.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setModalImgIdx((i) => (i + 1) % activeImgs.length);
                }}
                className="absolute right-2 sm:right-6 z-10 w-11 h-11 rounded-full bg-white/20 hover:bg-apricot text-white font-bold text-lg flex items-center justify-center transition"
              >
                ›
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
