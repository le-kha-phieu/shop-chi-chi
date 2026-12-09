'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  DEFAULT_SETTINGS,
  formatVND,
  type BackgroundType,
  type Order,
  type OrderStatus,
  type Product,
  type Season,
  type ShopSettings,
} from '@/lib/types';

const PRESET_BG_COLORS = [
  { name: 'Kem ấm', hex: '#FDF8F2' },
  { name: 'Hồng phấn', hex: '#FFF1F2' },
  { name: 'Vàng bơ', hex: '#FEFCE8' },
  { name: 'Xanh mint', hex: '#ECFDF5' },
  { name: 'Xanh mây', hex: '#F0F9FF' },
  { name: 'Tím dịu', hex: '#F5F3FF' },
];

interface ExcelPreviewData {
  headers: string[];
  rows: (string | number)[][];
  totalQty: number;
  totalAmount: number;
  filename: string;
}

const SEASONS: { key: Season; label: string }[] = [
  { key: 'spring', label: '🌸 Mùa Xuân' },
  { key: 'summer', label: '☀️ Mùa Hạ' },
  { key: 'autumn', label: '🍁 Mùa Thu' },
  { key: 'winter', label: '❄️ Mùa Đông' },
];

const ORDER_STATUSES: OrderStatus[] = ['Mới đặt', 'Đã xác nhận', 'Đang giao', 'Hoàn thành'];

function getStatusStyle(status: OrderStatus): string {
  if (status === 'Mới đặt') return 'bg-apricotSoft text-apricot border-apricot/40';
  if (status === 'Đã xác nhận') return 'bg-amber-50 text-amber-700 border-amber-300';
  if (status === 'Đang giao') return 'bg-sky-50 text-sky-700 border-sky-300';
  return 'bg-emerald-50 text-emerald-700 border-emerald-300';
}

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmailDisplay, setAdminEmailDisplay] = useState('');
  const [databaseMode, setDatabaseMode] = useState<'postgres' | 'local-json'>('local-json');

  // Login form
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<'orders' | 'products' | 'settings'>('orders');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [season, setSeason] = useState<Season>('spring');
  const [settingsForm, setSettingsForm] = useState<ShopSettings>(DEFAULT_SETTINGS);
  const [petQuotesText, setPetQuotesText] = useState(DEFAULT_SETTINGS.petQuotes.join('\n'));
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [loadingData, setLoadingData] = useState(false);

  // Order filters
  const [orderSearch, setOrderSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterProd, setFilterProd] = useState<string>('ALL');

  // Excel export controls
  const [singleExportProdId, setSingleExportProdId] = useState('');
  const [multiExportIds, setMultiExportIds] = useState<string[]>([]);
  const [excelPreview, setExcelPreview] = useState<ExcelPreviewData | null>(null);

  // Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState('Gốm sứ');
  const [prodBadge, setProdBadge] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [tempImages, setTempImages] = useState<string[]>([]);
  const [imgUrlInput, setImgUrlInput] = useState('');
  const [savingProd, setSavingProd] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [pRes, oRes, sRes] = await Promise.all([
        fetch('/api/products', { cache: 'no-store' }),
        fetch('/api/orders', { cache: 'no-store' }),
        fetch('/api/settings', { cache: 'no-store' }),
      ]);
      if (oRes.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (pRes.ok) {
        const pData = await pRes.json();
        const list: Product[] = pData.products || [];
        setProducts(list);
        setSingleExportProdId((prev) => (prev && list.some((x) => x.id === prev) ? prev : list[0]?.id || ''));
      }
      if (oRes.ok) {
        const oData = await oRes.json();
        setOrders(oData.orders || []);
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        if (sData.settings) {
          const loaded: ShopSettings = { ...DEFAULT_SETTINGS, ...sData.settings };
          setSeason(loaded.season);
          setSettingsForm(loaded);
          setPetQuotesText((loaded.petQuotes || DEFAULT_SETTINGS.petQuotes).join('\n'));
        }
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const checkMe = async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = await res.json();
        setAuthenticated(Boolean(data.authenticated));
        setAdminEmailDisplay(data.email || '');
        if (data.databaseMode) setDatabaseMode(data.databaseMode);
        if (data.authenticated) {
          await loadDashboardData();
        }
      } finally {
        setAuthChecked(true);
      }
    };
    checkMe();
  }, [loadDashboardData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginErr('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput, password: passInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginErr(data.error || 'Đăng nhập thất bại');
        return;
      }
      setAuthenticated(true);
      setAdminEmailDisplay(data.email || emailInput);
      setPassInput('');
      await loadDashboardData();
    } catch {
      setLoginErr('Không thể kết nối máy chủ');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
    setOrders([]);
  };

  const handleSetSeason = async (nextSeason: Season) => {
    setSeason(nextSeason);
    setSettingsForm((prev) => ({ ...prev, season: nextSeason }));
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ season: nextSeason }),
    });
  };

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 1600;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setSettingsForm((prev) => ({ ...prev, bgType: 'image', bgImage: dataUrl }));
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg('');
    try {
      const parsedQuotes = petQuotesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const payload: ShopSettings = {
        ...settingsForm,
        season,
        petQuotes: parsedQuotes.length ? parsedQuotes : DEFAULT_SETTINGS.petQuotes,
      };
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setSettingsForm(data.settings);
          setPetQuotesText((data.settings.petQuotes || []).join('\n'));
        }
        setSettingsSavedMsg('Đã lưu cài đặt giao diện & nội dung! Khách truy cập sẽ thấy ngay ✨');
        setTimeout(() => setSettingsSavedMsg(''), 4000);
      } else {
        alert('Không thể lưu cài đặt, bạn thử lại nhé!');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleResetSettingsDefault = () => {
    if (!confirm('Khôi phục toàn bộ nội dung chữ, câu nói bé cún và nền về mặc định?')) return;
    setSettingsForm({ ...DEFAULT_SETTINGS, season });
    setPetQuotesText(DEFAULT_SETTINGS.petQuotes.join('\n'));
  };

  const handleUpdateOrderStatus = async (id: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  };

  const handleDeleteOrder = async (id: string) => {
    if (!confirm('Xóa đơn hàng này?')) return;
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) setOrders((prev) => prev.filter((o) => o.id !== id));
  };

  const openProductModal = (prod: Product | null) => {
    if (prod) {
      setEditingProdId(prod.id);
      setProdName(prod.name);
      setProdPrice(String(prod.price));
      setProdCategory(prod.category || 'Đồ xinh');
      setProdBadge(prod.badge || '');
      setProdDesc(prod.description || '');
      setTempImages([...(prod.images || [])]);
    } else {
      setEditingProdId(null);
      setProdName('');
      setProdPrice('');
      setProdCategory('Gốm sứ');
      setProdBadge('');
      setProdDesc('');
      setTempImages([]);
    }
    setImgUrlInput('');
    setProdModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const remain = 5 - tempImages.length;
    files.slice(0, remain).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxW = 1000;
          const scale = Math.min(1, maxW / img.width);
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setTempImages((prev) => (prev.length < 5 ? [...prev, dataUrl] : prev));
        };
        img.src = String(ev.target?.result || '');
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleAddImgUrl = () => {
    const url = imgUrlInput.trim();
    if (!url || tempImages.length >= 5) return;
    setTempImages((prev) => [...prev, url]);
    setImgUrlInput('');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempImages.length) {
      alert('Vui lòng thêm ít nhất 1 ảnh sản phẩm (tối đa 5 ảnh)!');
      return;
    }
    setSavingProd(true);
    try {
      const payload = {
        name: prodName.trim(),
        price: Number(prodPrice) || 0,
        category: prodCategory.trim() || 'Đồ xinh',
        badge: prodBadge.trim(),
        description: prodDesc.trim(),
        images: tempImages,
      };
      const url = editingProdId ? `/api/products/${encodeURIComponent(editingProdId)}` : '/api/products';
      const method = editingProdId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Không thể lưu sản phẩm');
        return;
      }
      setProdModalOpen(false);
      await loadDashboardData();
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Xóa sản phẩm này?')) return;
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) await loadDashboardData();
  };

  const openExcelPreview = (mode: 'all' | 'single' | 'multi', explicitProdId?: string) => {
    let filtered: Order[] = [];
    let filename = `DonHang_TatCa_${new Date().toISOString().slice(0, 10)}.xlsx`;

    if (mode === 'all') {
      filtered = orders;
    } else if (mode === 'single') {
      const pid = explicitProdId || singleExportProdId;
      const p = products.find((x) => x.id === pid);
      if (!p) return;
      filtered = orders.filter((o) => o.productId === pid);
      filename = `DonHang_${p.name.replace(/[^a-zA-Z0-9\u00C0-\u1EF9]+/g, '_')}.xlsx`;
    } else {
      if (!multiExportIds.length) {
        alert('Bạn hãy tick chọn ít nhất 1 sản phẩm trước nhé!');
        return;
      }
      filtered = orders.filter((o) => multiExportIds.includes(o.productId));
      filename = `DonHang_${multiExportIds.length}SanPham_${new Date().toISOString().slice(0, 10)}.xlsx`;
    }

    if (!filtered.length) {
      alert('Không có đơn hàng nào để xem trước hoặc xuất Excel!');
      return;
    }

    const headers = [
      'Mã đơn hàng',
      'Tên sản phẩm',
      'Đơn giá (VNĐ)',
      'Số lượng',
      'Thành tiền (VNĐ)',
      'Họ tên khách hàng',
      'Số điện thoại',
      'Ghi chú',
      'Trạng thái',
    ];
    const rows = filtered.map((o) => [
      o.id,
      o.productName,
      o.unitPrice,
      o.quantity,
      o.totalPrice,
      o.customerName,
      o.customerPhone,
      o.note || '',
      o.status,
    ]);
    const totalQty = filtered.reduce((acc, o) => acc + Number(o.quantity || 0), 0);
    const totalAmount = filtered.reduce((acc, o) => acc + Number(o.totalPrice || 0), 0);

    setExcelPreview({ headers, rows, totalQty, totalAmount, filename });
  };

  const confirmDownloadExcel = () => {
    if (!excelPreview) return;
    const { headers, rows, totalQty, totalAmount, filename } = excelPreview;
    const sheetData = [headers, ...rows, ['TỔNG CỘNG', '', '', totalQty, totalAmount, '', '', '', '']];
    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    ws['!cols'] = [
      { wch: 14 },
      { wch: 28 },
      { wch: 15 },
      { wch: 10 },
      { wch: 18 },
      { wch: 22 },
      { wch: 15 },
      { wch: 26 },
      { wch: 14 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DonHang');
    XLSX.writeFile(wb, filename);
    setExcelPreview(null);
  };

  const filteredOrders = useMemo(() => {
    const kw = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchProd = filterProd === 'ALL' || o.productId === filterProd;
      const matchStatus = filterStatus === 'ALL' || o.status === filterStatus;
      const matchKw =
        !kw ||
        o.id.toLowerCase().includes(kw) ||
        o.customerName.toLowerCase().includes(kw) ||
        o.customerPhone.toLowerCase().includes(kw) ||
        o.productName.toLowerCase().includes(kw);
      return matchProd && matchStatus && matchKw;
    });
  }, [orders, orderSearch, filterStatus, filterProd]);

  const kpis = useMemo(() => {
    const newOrders = orders.filter((o) => o.status === 'Mới đặt').length;
    const revenue = orders.reduce((acc, o) => acc + Number(o.totalPrice || 0), 0);
    return { totalOrders: orders.length, newOrders, totalProducts: products.length, revenue };
  }, [orders, products]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#FDF8F2] via-[#FBF3EA] to-[#F8EFE4]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#FFFDF9]/90 backdrop-blur-md border-b border-latte">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-2xl bg-gradient-to-br from-apricotSoft to-[#FAD4BC] border border-latte flex items-center justify-center text-apricot font-bold shadow-sm">
              ⚙️
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-sm sm:text-lg text-cocoa block leading-none truncate">
                Quản Trị {settingsForm.shopName}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-cocoaMuted block truncate mt-0.5">
                {authenticated ? adminEmailDisplay : 'Quản lý đơn hàng & giao diện'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {authenticated && (
              <span
                className={`hidden md:inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  databaseMode === 'postgres'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${databaseMode === 'postgres' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {databaseMode === 'postgres' ? 'PostgreSQL Cloud' : 'Local DB'}
              </span>
            )}
            <Link
              href="/"
              className="pill-btn px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold bg-cardbg border border-latte text-cocoa hover:border-apricot hover:text-apricot"
            >
              <span className="sm:hidden">← Shop</span>
              <span className="hidden sm:inline">← Xem trang khách</span>
            </Link>
            {authenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="pill-btn px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold bg-apricotSoft text-apricot hover:bg-apricot hover:text-white"
              >
                Thoát
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-3 sm:px-6 py-5 sm:py-8 flex-1">
        {!authChecked ? (
          <div className="text-center py-20 text-sm text-cocoaMuted">Đang kiểm tra phiên đăng nhập...</div>
        ) : !authenticated ? (
          /* Login Box */
          <div className="max-w-sm mx-auto mt-10 bg-cardbg border-2 border-latte rounded-[30px] p-7 text-center shadow-md">
            <div className="w-14 h-14 rounded-2xl bg-apricotSoft text-apricot flex items-center justify-center mx-auto mb-3 text-2xl border border-apricot/20">
              🔐
            </div>
            <h1 className="font-display font-bold text-xl text-cocoa">Đăng nhập Quản trị</h1>
            <p className="text-xs text-cocoaMuted mt-1 mb-5">Xác thực bảo mật qua máy chủ</p>
            <form onSubmit={handleLogin} className="space-y-3 text-left">
              <div>
                <label className="block text-xs font-bold text-cocoa mb-1 pl-2">Email quản trị</label>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Nhập email quản trị..."
                  className="w-full px-4 py-2.5 text-sm bg-cream border border-latte rounded-full focus:outline-none focus:border-apricot"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-cocoa mb-1 pl-2">Mật khẩu</label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="w-full px-4 py-2.5 text-sm bg-cream border border-latte rounded-full focus:outline-none focus:border-apricot"
                />
              </div>
              {loginErr && <p className="text-xs font-bold text-rose-500 text-center pt-1">{loginErr}</p>}
              <button
                type="submit"
                disabled={loggingIn}
                className="pill-btn w-full py-2.5 mt-1 bg-apricot hover:bg-apricotHover disabled:opacity-60 text-white font-bold text-sm shadow-sm"
              >
                {loggingIn ? 'Đang đăng nhập...' : 'Mở trang quản trị'}
              </button>
            </form>
          </div>
        ) : (
          /* Admin Panel */
          <div className="space-y-6">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-cardbg border border-latte rounded-[24px] p-4 sm:p-5 shadow-xs">
                <span className="text-[11px] font-bold text-cocoaMuted block">Tổng đơn hàng</span>
                <div className="flex items-end justify-between mt-1">
                  <span className="font-display text-2xl font-bold text-cocoa">{kpis.totalOrders}</span>
                  <span className="text-lg">📦</span>
                </div>
              </div>
              <div className="bg-cardbg border border-latte rounded-[24px] p-4 sm:p-5 shadow-xs">
                <span className="text-[11px] font-bold text-cocoaMuted block">Đơn mới chờ xử lý</span>
                <div className="flex items-end justify-between mt-1">
                  <span className="font-display text-2xl font-bold text-apricot">{kpis.newOrders}</span>
                  <span className="text-lg">🔔</span>
                </div>
              </div>
              <div className="bg-cardbg border border-latte rounded-[24px] p-4 sm:p-5 shadow-xs">
                <span className="text-[11px] font-bold text-cocoaMuted block">Sản phẩm đang bán</span>
                <div className="flex items-end justify-between mt-1">
                  <span className="font-display text-2xl font-bold text-cocoa">{kpis.totalProducts}</span>
                  <span className="text-lg">🛍️</span>
                </div>
              </div>
              <div className="bg-cardbg border border-latte rounded-[24px] p-4 sm:p-5 shadow-xs">
                <span className="text-[11px] font-bold text-cocoaMuted block">Tổng doanh thu tạm tính</span>
                <div className="flex items-end justify-between mt-1">
                  <span className="font-display text-xl sm:text-2xl font-bold text-[#1D6F42]">
                    {formatVND(kpis.revenue)}
                  </span>
                  <span className="text-lg">💰</span>
                </div>
              </div>
            </div>

            {/* 4-Season Controller */}
            <div className="bg-cardbg border border-latte rounded-[26px] p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-apricot block">
                  Hiệu ứng nền toàn trang khách hàng
                </span>
                <h2 className="font-display font-bold text-base text-cocoa">
                  Chọn mùa hiển thị (áp dụng cho mọi khách truy cập)
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {SEASONS.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => handleSetSeason(s.key)}
                    className={`pill-btn px-4 py-2 text-xs font-bold ${
                      season === s.key
                        ? 'bg-apricot text-white shadow-sm'
                        : 'border border-latte bg-cream text-cocoa hover:border-apricot'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tabs & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex w-full sm:w-auto overflow-x-auto no-scrollbar bg-cardbg border border-latte p-1 rounded-full gap-1">
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className={`pill-btn shrink-0 whitespace-nowrap px-3.5 sm:px-5 py-2 text-xs font-bold ${
                    tab === 'orders' ? 'bg-apricot text-white' : 'text-cocoaMuted hover:text-cocoa'
                  }`}
                >
                  Đơn hàng & Excel
                </button>
                <button
                  type="button"
                  onClick={() => setTab('products')}
                  className={`pill-btn shrink-0 whitespace-nowrap px-3.5 sm:px-5 py-2 text-xs font-bold ${
                    tab === 'products' ? 'bg-apricot text-white' : 'text-cocoaMuted hover:text-cocoa'
                  }`}
                >
                  Sản phẩm
                </button>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className={`pill-btn shrink-0 whitespace-nowrap px-3.5 sm:px-5 py-2 text-xs font-bold ${
                    tab === 'settings' ? 'bg-apricot text-white' : 'text-cocoaMuted hover:text-cocoa'
                  }`}
                >
                  🎨 Giao diện & Nội dung
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={loadDashboardData}
                  disabled={loadingData}
                  className="pill-btn px-4 py-2.5 bg-cardbg border border-latte hover:border-apricot text-cocoa font-bold text-xs"
                >
                  {loadingData ? 'Đang tải...' : '↻ Làm mới dữ liệu'}
                </button>
                <button
                  type="button"
                  onClick={() => openProductModal(null)}
                  className="pill-btn px-5 py-2.5 bg-cocoa hover:bg-apricot text-white font-bold text-xs shadow-sm"
                >
                  + Thêm sản phẩm mới
                </button>
              </div>
            </div>

            {tab === 'orders' ? (
              <div className="space-y-5">
                {/* Excel Export Box */}
                <div className="bg-cardbg border border-latte rounded-[26px] p-5 sm:p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="font-display font-bold text-base text-cocoa">Xuất dữ liệu đơn hàng ra Excel (.xlsx)</h2>
                      <p className="text-xs text-cocoaMuted">Xem trước bảng tính chuẩn Excel trước khi quyết định tải file về máy.</p>
                    </div>
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-apricotSoft text-apricot">
                      👁️ Có xem trước bảng tính
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-cream border border-latte rounded-2xl p-4 flex flex-col justify-between">
                      <div>
                        <span className="text-xs font-bold text-apricot">Cách 1 · Toàn bộ</span>
                        <p className="text-xs text-cocoaMuted mt-1">Xem trước và xuất toàn bộ đơn hàng của tất cả sản phẩm.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openExcelPreview('all')}
                        className="pill-btn mt-4 w-full py-2.5 bg-apricot hover:bg-apricotHover text-white font-bold text-xs"
                      >
                        👁️ Xem trước & Xuất tất cả
                      </button>
                    </div>
                    <div className="bg-cream border border-latte rounded-2xl p-4 flex flex-col justify-between">
                      <div>
                        <span className="text-xs font-bold text-cocoa">Cách 2 · Từng sản phẩm</span>
                        <select
                          value={singleExportProdId}
                          onChange={(e) => setSingleExportProdId(e.target.value)}
                          className="mt-2 w-full px-3 py-2 text-xs bg-cardbg border border-latte rounded-xl focus:outline-none focus:border-apricot"
                        >
                          {products.length ? (
                            products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))
                          ) : (
                            <option value="">Chưa có sản phẩm</option>
                          )}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => openExcelPreview('single')}
                        className="pill-btn mt-4 w-full py-2.5 bg-cardbg border border-latte hover:border-apricot text-cocoa font-bold text-xs"
                      >
                        👁️ Xem trước sản phẩm này
                      </button>
                    </div>
                    <div className="bg-cream border border-latte rounded-2xl p-4 flex flex-col justify-between">
                      <div>
                        <span className="text-xs font-bold text-cocoa">Cách 3 · Chọn nhiều sản phẩm</span>
                        <div className="mt-2 max-h-24 overflow-y-auto custom-scroll space-y-1 text-xs">
                          {products.map((p) => (
                            <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={multiExportIds.includes(p.id)}
                                onChange={(e) => {
                                  if (e.target.checked) setMultiExportIds((prev) => [...prev, p.id]);
                                  else setMultiExportIds((prev) => prev.filter((x) => x !== p.id));
                                }}
                                className="accent-[#F28444]"
                              />
                              <span className="truncate">{p.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openExcelPreview('multi')}
                        className="pill-btn mt-3 w-full py-2.5 bg-cardbg border border-latte hover:border-apricot text-cocoa font-bold text-xs"
                      >
                        👁️ Xem trước mục đã tick
                      </button>
                    </div>
                  </div>
                </div>

                {/* Orders Table (Desktop) & Card List (Mobile) */}
                <div className="bg-cardbg border border-latte rounded-[26px] overflow-hidden shadow-sm">
                  <div className="px-4 sm:px-6 py-4 border-b border-latte flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <h3 className="font-display font-bold text-base text-cocoa">
                      Danh sách đơn hàng ({filteredOrders.length})
                    </h3>
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Tìm mã đơn, tên, SĐT..."
                        className="col-span-2 px-3.5 py-2 sm:py-1.5 text-sm sm:text-xs bg-cream border border-latte rounded-full focus:outline-none focus:border-apricot w-full sm:w-52"
                      />
                      <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="px-3 py-2 sm:py-1.5 text-xs bg-cream border border-latte rounded-full focus:outline-none focus:border-apricot w-full sm:w-auto"
                      >
                        <option value="ALL">Tất cả trạng thái</option>
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <select
                        value={filterProd}
                        onChange={(e) => setFilterProd(e.target.value)}
                        className="px-3 py-2 sm:py-1.5 text-xs bg-cream border border-latte rounded-full focus:outline-none focus:border-apricot w-full sm:w-auto"
                      >
                        <option value="ALL">Tất cả sản phẩm</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Mobile Card List */}
                  <div className="md:hidden divide-y divide-latte/70">
                    {filteredOrders.length === 0 ? (
                      <div className="py-10 text-center text-xs text-cocoaMuted">
                        Chưa có đơn hàng nào khớp bộ lọc.
                      </div>
                    ) : (
                      filteredOrders.map((o) => (
                        <div key={o.id} className="p-4 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-apricot">{o.id}</span>
                            <span className="font-extrabold text-sm text-cocoa">{formatVND(o.totalPrice)}</span>
                          </div>
                          <div className="font-bold text-cocoa">
                            {o.productName} <span className="text-cocoaMuted font-normal">× {o.quantity}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-cocoaMuted">
                            <span className="font-bold text-cocoa">{o.customerName}</span>
                            <a href={`tel:${o.customerPhone}`} className="text-apricot font-bold underline">
                              {o.customerPhone}
                            </a>
                          </div>
                          {o.note && <p className="text-[11px] text-cocoaMuted bg-cream rounded-xl px-2.5 py-1.5">📝 {o.note}</p>}
                          <div className="flex items-center justify-between pt-1">
                            <select
                              value={o.status}
                              onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value as OrderStatus)}
                              className={`px-3 py-1.5 rounded-full border font-bold text-xs cursor-pointer ${getStatusStyle(
                                o.status
                              )}`}
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(o.id)}
                              className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 font-bold text-xs"
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto max-h-[540px] custom-scroll">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-cream border-b border-latte text-cocoaMuted font-bold sticky top-0 z-10">
                        <tr>
                          <th className="py-3 px-4">Mã đơn</th>
                          <th className="py-3 px-4">Sản phẩm</th>
                          <th className="py-3 px-4 text-center">SL</th>
                          <th className="py-3 px-4">Tổng tiền</th>
                          <th className="py-3 px-4">Khách hàng</th>
                          <th className="py-3 px-4">Ghi chú</th>
                          <th className="py-3 px-4">Trạng thái</th>
                          <th className="py-3 px-4 text-right">Xóa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-latte/60">
                        {filteredOrders.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-12 text-center text-cocoaMuted">
                              Chưa có đơn hàng nào khớp bộ lọc.
                            </td>
                          </tr>
                        ) : (
                          filteredOrders.map((o) => (
                            <tr key={o.id} className="hover:bg-cream/60">
                              <td className="py-3 px-4 font-bold text-apricot whitespace-nowrap">{o.id}</td>
                              <td className="py-3 px-4 font-bold text-cocoa">{o.productName}</td>
                              <td className="py-3 px-4 text-center font-bold">{o.quantity}</td>
                              <td className="py-3 px-4 font-extrabold text-cocoa whitespace-nowrap">
                                {formatVND(o.totalPrice)}
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-bold">{o.customerName}</div>
                                <div className="text-cocoaMuted">{o.customerPhone}</div>
                              </td>
                              <td className="py-3 px-4 text-cocoaMuted max-w-[160px] truncate" title={o.note}>
                                {o.note || '—'}
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={o.status}
                                  onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value as OrderStatus)}
                                  className={`px-2.5 py-1 rounded-full border font-bold text-xs cursor-pointer whitespace-nowrap ${getStatusStyle(
                                    o.status
                                  )}`}
                                >
                                  {ORDER_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOrder(o.id)}
                                  className="text-rose-500 font-bold hover:underline"
                                >
                                  Xóa
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : tab === 'products' ? (
              /* Products Tab */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {products.length === 0 ? (
                  <div className="col-span-full text-center py-12 bg-cardbg border border-latte rounded-3xl text-xs text-cocoaMuted">
                    Chưa có sản phẩm nào. Bấm &quot;+ Thêm sản phẩm mới&quot; để đăng bán nhé!
                  </div>
                ) : (
                  products.map((p) => {
                    const count = orders.filter((o) => o.productId === p.id).length;
                    return (
                      <div
                        key={p.id}
                        className="bg-cardbg border border-latte rounded-[26px] overflow-hidden flex flex-col shadow-sm"
                      >
                        <div className="aspect-square bg-cream relative">
                          <img src={p.images?.[0] || ''} alt={p.name} className="w-full h-full object-cover" />
                          {p.badge && (
                            <span className="absolute top-3 left-3 bg-apricot text-white px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                              {p.badge}
                            </span>
                          )}
                          <span className="absolute top-3 right-3 bg-cardbg/90 border border-latte px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                            {(p.images || []).length} ảnh
                          </span>
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-cream border border-latte text-cocoaMuted mb-1">
                              {p.category || 'Đồ xinh'}
                            </span>
                            <h4 className="font-display font-bold text-base text-cocoa">{p.name}</h4>
                            <p className="font-extrabold text-sm text-apricot mt-0.5">{formatVND(p.price)}</p>
                            <p className="text-xs text-cocoaMuted mt-1">
                              Đã có <strong>{count}</strong> đơn đặt
                            </p>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 mt-4 pt-3 border-t border-latte">
                            <button
                              type="button"
                              onClick={() => openProductModal(p)}
                              className="pill-btn py-1.5 bg-cream border border-latte text-xs font-bold hover:border-apricot"
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => openExcelPreview('single', p.id)}
                              className="pill-btn py-1.5 bg-apricotSoft text-apricot text-xs font-bold"
                            >
                              Excel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              className="pill-btn py-1.5 bg-rose-50 text-rose-600 text-xs font-bold"
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              /* Settings Tab: Customizable Texts, Shiba Quotes & Background */
              <form onSubmit={handleSaveSettings} className="space-y-6">
                {/* 1. Nội dung chữ trên màn hình */}
                <div className="bg-cardbg border border-latte rounded-[26px] p-5 sm:p-6 shadow-sm space-y-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-apricot block">
                      Tùy chỉnh nội dung hiển thị
                    </span>
                    <h3 className="font-display font-bold text-base text-cocoa">
                      Chữ tiêu đề, mô tả trang chủ & Footer
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-cocoa mb-1">Tên cửa hàng (Header & Footer)</label>
                      <input
                        type="text"
                        required
                        value={settingsForm.shopName}
                        onChange={(e) => setSettingsForm((p) => ({ ...p, shopName: e.target.value }))}
                        className="w-full px-3.5 py-2.5 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-cocoa mb-1">Số Hotline (Footer)</label>
                      <input
                        type="text"
                        value={settingsForm.hotline}
                        onChange={(e) => setSettingsForm((p) => ({ ...p, hotline: e.target.value }))}
                        placeholder="VD: 0901 234 567"
                        className="w-full px-3.5 py-2.5 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-cocoa mb-1">
                      Dòng nhãn nhỏ phía trên tiêu đề (để trống nếu muốn ẩn)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.heroBadge}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, heroBadge: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-cocoa mb-1">Tiêu đề chính lớn trên trang chủ</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.heroTitle}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, heroTitle: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-cocoa mb-1">Mô tả ngắn dưới tiêu đề</label>
                    <textarea
                      rows={2}
                      value={settingsForm.heroSubtitle}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, heroSubtitle: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-cocoa mb-1">Chữ gợi ý trong ô tìm kiếm</label>
                      <input
                        type="text"
                        value={settingsForm.searchPlaceholder}
                        onChange={(e) => setSettingsForm((p) => ({ ...p, searchPlaceholder: e.target.value }))}
                        className="w-full px-3.5 py-2.5 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-cocoa mb-1">
                        Dòng cam kết nhỏ (cạnh nút Bé Cún)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.trustHighlight}
                        onChange={(e) => setSettingsForm((p) => ({ ...p, trustHighlight: e.target.value }))}
                        className="w-full px-3.5 py-2.5 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-cocoa mb-1">Dòng giới thiệu ngắn ở Footer</label>
                    <input
                      type="text"
                      value={settingsForm.footerTagline}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, footerTagline: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                    />
                  </div>
                </div>

                {/* 2. Câu nói của Bé Cún Shiba */}
                <div className="bg-cardbg border border-latte rounded-[26px] p-5 sm:p-6 shadow-sm space-y-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-apricot block">
                      Bé Cún Shiba chạy trên màn hình
                    </span>
                    <h3 className="font-display font-bold text-base text-cocoa">
                      Danh sách câu nói của Bé Cún (mỗi dòng 1 câu)
                    </h3>
                    <p className="text-xs text-cocoaMuted mt-0.5">
                      Bé Cún sẽ tự động đổi lần lượt các câu này sau mỗi vài giây hoặc khi khách chạm vào bé.
                    </p>
                  </div>
                  <textarea
                    rows={6}
                    value={petQuotesText}
                    onChange={(e) => setPetQuotesText(e.target.value)}
                    placeholder="Gâu gâu! Chào bạn nha 🧡&#10;Hôm nay có nhiều món xinh lắm đó!"
                    className="w-full px-4 py-3 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot leading-relaxed"
                  />
                </div>

                {/* 3. Màu nền hoặc Ảnh nền Background */}
                <div className="bg-cardbg border border-latte rounded-[26px] p-5 sm:p-6 shadow-sm space-y-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-apricot block">
                      Hình nền / Màu nền trang khách
                    </span>
                    <h3 className="font-display font-bold text-base text-cocoa">
                      Chọn kiểu nền Background cho cửa hàng
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'season', label: '🌸 Nền chuyển sắc theo 4 mùa' },
                        { id: 'color', label: '🎨 Chọn màu nền tùy ý' },
                        { id: 'image', label: '🖼️ Dùng ảnh làm nền' },
                      ] as { id: BackgroundType; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettingsForm((p) => ({ ...p, bgType: opt.id }))}
                        className={`pill-btn px-4 py-2 text-xs font-bold border ${
                          settingsForm.bgType === opt.id
                            ? 'bg-apricot text-white border-apricot shadow-sm'
                            : 'bg-cream text-cocoa border-latte hover:border-apricot'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {settingsForm.bgType === 'color' && (
                    <div className="bg-cream border border-latte rounded-2xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-xs font-bold text-cocoa">
                          <span>Chọn mã màu:</span>
                          <input
                            type="color"
                            value={settingsForm.bgColor || '#FDF8F2'}
                            onChange={(e) => setSettingsForm((p) => ({ ...p, bgColor: e.target.value }))}
                            className="w-10 h-10 rounded-xl border border-latte cursor-pointer bg-white p-0.5"
                          />
                        </label>
                        <input
                          type="text"
                          value={settingsForm.bgColor}
                          onChange={(e) => setSettingsForm((p) => ({ ...p, bgColor: e.target.value }))}
                          className="w-28 px-3 py-1.5 text-xs font-bold bg-cardbg border border-latte rounded-full focus:outline-none focus:border-apricot"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-cocoaMuted font-bold">Màu gợi ý:</span>
                        {PRESET_BG_COLORS.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            onClick={() => setSettingsForm((p) => ({ ...p, bgColor: c.hex }))}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cardbg border border-latte text-[11px] font-bold hover:border-apricot"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-cocoa/20"
                              style={{ backgroundColor: c.hex }}
                            />
                            {c.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {settingsForm.bgType === 'image' && (
                    <div className="bg-cream border border-latte rounded-2xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="pill-btn cursor-pointer px-4 py-2 bg-apricot hover:bg-apricotHover text-white text-xs font-bold">
                          + Tải ảnh nền từ máy
                          <input type="file" accept="image/*" onChange={handleBgImageUpload} className="hidden" />
                        </label>
                        <input
                          type="url"
                          value={settingsForm.bgImage.startsWith('data:') ? '' : settingsForm.bgImage}
                          onChange={(e) => setSettingsForm((p) => ({ ...p, bgImage: e.target.value }))}
                          placeholder="Hoặc dán đường link ảnh nền (https://...)"
                          className="flex-1 min-w-[220px] px-3.5 py-2 text-xs bg-cardbg border border-latte rounded-full focus:outline-none focus:border-apricot"
                        />
                        {settingsForm.bgImage && (
                          <button
                            type="button"
                            onClick={() => setSettingsForm((p) => ({ ...p, bgImage: '' }))}
                            className="pill-btn px-3 py-2 bg-rose-50 text-rose-600 text-xs font-bold"
                          >
                            Xóa ảnh
                          </button>
                        )}
                      </div>
                      {settingsForm.bgImage && (
                        <div className="relative h-40 rounded-2xl overflow-hidden border border-latte bg-white">
                          <img src={settingsForm.bgImage} alt="Xem trước ảnh nền" className="w-full h-full object-cover" />
                          <span className="absolute bottom-2 right-2 bg-cocoa/75 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                            Xem trước ảnh nền
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Save Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleResetSettingsDefault}
                    className="pill-btn px-4 py-2.5 bg-cardbg border border-latte hover:border-cocoa text-cocoa text-xs font-bold"
                  >
                    ↺ Khôi phục mặc định
                  </button>
                  <div className="flex items-center gap-3">
                    {settingsSavedMsg && (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                        {settingsSavedMsg}
                      </span>
                    )}
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="pill-btn px-7 py-3 bg-apricot hover:bg-apricotHover disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-apricot/25"
                    >
                      {savingSettings ? 'Đang lưu...' : '💾 Lưu cài đặt giao diện'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </main>

      {/* Excel Preview Modal */}
      {excelPreview && (
        <div className="fixed inset-0 z-50 bg-[#4A3525]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-cardbg border-2 border-latte rounded-[28px] w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-cream border-b border-latte flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#E7F5EC] border border-[#B7E1C6] text-[#1D6F42] flex items-center justify-center font-extrabold text-sm">
                  XLS
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-cocoa">Xem trước bảng tính Excel</h3>
                  <p className="text-xs text-cocoaMuted">
                    Tên file dự kiến: <span className="font-bold text-apricot">{excelPreview.filename}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExcelPreview(null)}
                className="w-8 h-8 rounded-full bg-cardbg border border-latte hover:bg-apricotSoft text-cocoa flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>
            <div className="px-6 py-2.5 bg-apricotSoft/60 border-b border-latte flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  Số dòng dữ liệu: <strong className="text-cocoa">{excelPreview.rows.length}</strong>
                </span>
                <span>
                  Tổng số lượng đặt: <strong className="text-cocoa">{excelPreview.totalQty}</strong>
                </span>
                <span>
                  Tổng thành tiền: <strong className="text-apricot">{formatVND(excelPreview.totalAmount)}</strong>
                </span>
              </div>
              <span className="text-[11px] text-cocoaMuted">Nội dung bên dưới khớp 100% với file .xlsx tải về</span>
            </div>
            <div className="flex-1 overflow-auto bg-[#F4F4F5] p-3">
              <div className="inline-block min-w-full border border-[#D4D4D8] shadow-xs bg-white">
                <table className="excel-sheet-table w-full">
                  <thead>
                    <tr>
                      <th className="excel-row-num" />
                      {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map((l) => (
                        <th key={l} className="excel-col-letter">
                          {l}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="excel-row-num">1</td>
                      {excelPreview.headers.map((h) => (
                        <td key={h} className="excel-header-cell">
                          {h}
                        </td>
                      ))}
                    </tr>
                    {excelPreview.rows.map((r, idx) => (
                      <tr key={idx}>
                        <td className="excel-row-num">{idx + 2}</td>
                        <td>{r[0]}</td>
                        <td>{r[1]}</td>
                        <td className="text-right">{Number(r[2]).toLocaleString('vi-VN')}</td>
                        <td className="text-center font-bold">{r[3]}</td>
                        <td className="text-right font-bold">{Number(r[4]).toLocaleString('vi-VN')}</td>
                        <td>{r[5]}</td>
                        <td>{r[6]}</td>
                        <td>{r[7]}</td>
                        <td>{r[8]}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="excel-row-num">{excelPreview.rows.length + 2}</td>
                      <td className="excel-total-cell">TỔNG CỘNG</td>
                      <td className="excel-total-cell" />
                      <td className="excel-total-cell" />
                      <td className="excel-total-cell text-center">{excelPreview.totalQty}</td>
                      <td className="excel-total-cell text-right">
                        {excelPreview.totalAmount.toLocaleString('vi-VN')}
                      </td>
                      <td className="excel-total-cell" />
                      <td className="excel-total-cell" />
                      <td className="excel-total-cell" />
                      <td className="excel-total-cell" />
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="px-4 py-1.5 bg-[#EFEFEF] border-t border-[#D4D4D8] flex items-center gap-2 text-[11px] text-[#52525B]">
              <span className="px-3 py-0.5 bg-white border-b-2 border-[#1D6F42] font-bold text-[#1D6F42] rounded-t-xs">
                DonHang
              </span>
              <span>Sẵn sàng xuất file Microsoft Excel (.xlsx)</span>
            </div>
            <div className="px-6 py-4 bg-cream border-t border-latte flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setExcelPreview(null)}
                className="pill-btn px-5 py-2.5 bg-cardbg border border-latte text-cocoa font-bold text-xs hover:border-cocoa"
              >
                Đóng / Chưa tải
              </button>
              <button
                type="button"
                onClick={confirmDownloadExcel}
                className="pill-btn px-6 py-2.5 bg-[#1D6F42] hover:bg-[#165934] text-white font-bold text-xs shadow-md"
              >
                ⬇ Tải xuống file .xlsx
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product CRUD Modal */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#4A3525]/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-cardbg border-2 border-latte rounded-[28px] w-full max-w-xl p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-latte">
              <h3 className="font-display font-bold text-lg text-cocoa">
                {editingProdId ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
              </h3>
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="w-8 h-8 rounded-full bg-cream border border-latte text-cocoa font-bold"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-cocoa mb-1">Tên sản phẩm *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-cocoa mb-1">Giá bán (VNĐ) *</label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-cocoa mb-1">Danh mục</label>
                  <input
                    type="text"
                    list="categorySuggestions"
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    placeholder="VD: Gốm sứ, Đồ gỗ & Decor..."
                    className="w-full px-3.5 py-2 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                  />
                  <datalist id="categorySuggestions">
                    <option value="Gốm sứ" />
                    <option value="Đồ gỗ & Decor" />
                    <option value="Phụ kiện" />
                    <option value="Thơm phòng" />
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold text-cocoa mb-1">Nhãn nổi bật (tuỳ chọn)</label>
                  <input
                    type="text"
                    value={prodBadge}
                    onChange={(e) => setProdBadge(e.target.value)}
                    placeholder="VD: Bán chạy, Mới về, Thủ công..."
                    className="w-full px-3.5 py-2 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-cocoa mb-1">Thông tin chi tiết sản phẩm</label>
                <textarea
                  rows={3}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-cream border border-latte rounded-2xl focus:outline-none focus:border-apricot"
                />
              </div>
              <div className="bg-cream border border-latte rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-cocoa">Hình ảnh sản phẩm (1 đến 5 ảnh) *</span>
                  <span className="text-xs font-bold text-apricot">{tempImages.length} / 5 ảnh</span>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  <label className="pill-btn cursor-pointer px-3.5 py-1.5 bg-apricot text-white text-xs font-bold">
                    + Chọn ảnh từ máy
                    <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                  </label>
                  <div className="flex-1 flex gap-1.5 min-w-[180px]">
                    <input
                      type="url"
                      value={imgUrlInput}
                      onChange={(e) => setImgUrlInput(e.target.value)}
                      placeholder="Hoặc dán link ảnh..."
                      className="flex-1 px-3 py-1.5 text-xs bg-cardbg border border-latte rounded-full focus:outline-none focus:border-apricot"
                    />
                    <button
                      type="button"
                      onClick={handleAddImgUrl}
                      className="pill-btn px-3 py-1.5 bg-cardbg border border-latte text-xs font-bold"
                    >
                      Thêm
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {tempImages.map((src, i) => (
                    <div
                      key={`${src.slice(0, 24)}-${i}`}
                      className="relative aspect-square rounded-xl overflow-hidden border border-latte bg-white"
                    >
                      <img src={src} alt="" className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={() => setTempImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-cocoa text-white text-[10px]"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  className="pill-btn px-5 py-2.5 bg-cream border border-latte text-xs font-bold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingProd}
                  className="pill-btn px-6 py-2.5 bg-apricot hover:bg-apricotHover disabled:opacity-60 text-white text-xs font-bold"
                >
                  {savingProd ? 'Đang lưu...' : 'Lưu sản phẩm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
