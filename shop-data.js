// Shared data, storage helpers, and animated animal thank-you mascots for Tiệm Nhỏ Chi Chi
(function (global) {
  const STORAGE_PRODUCTS = 'cute_warm_shop_products_v1';
  const STORAGE_ORDERS = 'cute_warm_shop_orders_v1';
  const STORAGE_SEASON = 'cute_warm_shop_season_v1';
  const PET_POS_KEY = 'cute_warm_pet_pos_v1';

  const PRODUCT_CATEGORIES = ['Tất cả', 'Gốm sứ', 'Đồ gỗ & Decor', 'Phụ kiện', 'Thơm phòng'];

  const DEFAULT_PRODUCTS = [
    {
      id: 'PRD-101',
      name: 'Cốc Gốm Tai Gấu Men Kem',
      category: 'Gốm sứ',
      badge: 'Bán chạy',
      price: 165000,
      description: 'Cốc gốm thủ công nung nhiệt cao, lớp men kem ấm áp kèm quai cầm tai gấu xinh xắn. Dung tích 350ml, dùng được trong lò vi sóng và máy rửa chén.',
      images: [
        'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=1200&q=85',
        'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=1200&q=85'
      ]
    },
    {
      id: 'PRD-102',
      name: 'Túi Tote Vải Canvas Nâu Latte',
      category: 'Phụ kiện',
      badge: 'Mới về',
      price: 145000,
      description: 'Vải canvas dày dặn đứng form màu nâu sữa nhẹ nhàng, có ngăn nhỏ bên trong đựng vừa laptop 14 inch, sổ tay và bình nước.',
      images: [
        'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1200&q=85'
      ]
    },
    {
      id: 'PRD-103',
      name: 'Nến Thơm Hương Quế Cam Ấm',
      category: 'Thơm phòng',
      badge: 'Yêu thích',
      price: 195000,
      description: 'Sáp đậu nành thiên nhiên tỏa hương cam ngọt quyện quế ấm dịu nhẹ, giúp góc bàn làm việc thư giãn suốt 40 giờ đốt.',
      images: [
        'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=1200&q=85'
      ]
    },
    {
      id: 'PRD-104',
      name: 'Khay Gỗ Sồi Đựng Trà Thủ Công',
      category: 'Đồ gỗ & Decor',
      badge: 'Thủ công',
      price: 240000,
      description: 'Khay gỗ sồi tự nhiên bo góc mềm mại, phủ dầu thực vật an toàn thực phẩm. Phù hợp bày tách trà, bánh ngọt hoặc chụp ảnh góc chill.',
      images: [
        'https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=1200&q=85',
        'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=85'
      ]
    },
    {
      id: 'PRD-105',
      name: 'Đèn Ngủ Gốm Ánh Vàng Ấm Áp',
      category: 'Đồ gỗ & Decor',
      badge: 'Bán chạy',
      price: 320000,
      description: 'Đèn bàn ánh sáng vàng 2700K dịu mắt, chân đế kết hợp gỗ ấm và chụp vải linen tối giản, giúp phòng ngủ thêm ấm cúng.',
      images: [
        'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1200&q=85'
      ]
    },
    {
      id: 'PRD-106',
      name: 'Bình Hoa Gốm Mộc Dáng Tròn',
      category: 'Gốm sứ',
      badge: 'Giới hạn',
      price: 215000,
      description: 'Bình cắm hoa gốm sần mộc mạc tông màu cát ấm, cực hợp cắm hoa khô, cành oliu hoặc hoa cúc họa mi trang trí bàn học.',
      images: [
        'https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=1200&q=85'
      ]
    }
  ];

  // Danh sách lời cảm ơn vui nhộn random khi đặt hàng xong
  const FUNNY_THANK_YOUS = [
    {
      tag: 'Việt Nam thân thương 🇻🇳',
      quote: 'Cảm ơn quý khách nhiều thiệt nhiều luôn á! Chúc quý khách một ngày siêu vui vẻ 🧡✨'
    },
    {
      tag: 'Hệ tâm linh phù hộ 🙏',
      quote: 'Mẹ thương, mẹ độ quý khách! Tiền vô như nước, làm ăn phát đạt, vạn sự hanh thông nha ✨🧧'
    },
    {
      tag: 'Phong cách Hàn Quốc 🇰🇷',
      quote: 'Camsamita~ 감사합니다! Quý khách mãi đỉnh, mãi keo, tụi mình thả tim tới tấp luôn 💖🫰'
    },
    {
      tag: 'Phong cách Nhật Bản 🇯🇵',
      quote: 'Arigato gozaimasu~ ありがとう! Chúc quý khách ngày mới ngập tràn may mắn và bình an 🌸✨'
    },
    {
      tag: 'Kiếm hiệp dễ thương 🏮',
      quote: 'Đa tạ thí chủ đã mở bát chốt đơn! Tại hạ xin gói hàng kỹ như bảo vật gửi tới liền nè 🎁'
    },
    {
      tag: 'Hội nuôi thú cưng 🐾',
      quote: 'Úi dồi ôi khách sộp! Cảm ơn quý khách đã ủng hộ để tụi mình có tiền mua pate cho bé cún 🍖🧡'
    },
    {
      tag: 'Phong cách Pháp 🇫🇷',
      quote: 'Merci beaucoup~ Quý khách có gu thẩm mỹ 100 điểm không có nhưng luôn á! 🥐✨'
    },
    {
      tag: 'Phong cách Thái Lan 🇹🇭',
      quote: 'Khạp khun khạ~ ขอบคุณค่ะ! Đơn này tụi mình gói bằng cả trái tim và nụ cười luôn ó 💛🐘'
    },
    {
      tag: 'Phong cách Trung Hoa 🧧',
      quote: 'Xie xie nǐ~ 谢谢你! Chúc quý khách vạn sự như ý, tỷ sự như mơ, lúc nào cũng rạng rỡ ✨🏮'
    },
    {
      tag: 'Hệ trộm vía may mắn 🍀',
      quote: 'Trộm vía chốt đơn mượt mà quá trời! Mẹ thương mẹ độ quý khách đi đâu cũng gặp quý nhân 💫🧡'
    },
    {
      tag: 'Quốc tế năng lượng 🌟',
      quote: 'Thank you so much! Chúc quý khách luôn xinh đẹp, giàu sang, ăn ngon ngủ kỹ mỗi ngày 💎🌈'
    },
    {
      tag: 'Vui như Tết 🎊',
      quote: 'Quý khách đặt hàng là cả tiệm mở hội ăn mừng! Cảm ơn quý khách ngàn lần luôn nha 🎉🧡'
    }
  ];

  // Các nhân vật con vật SVG siêu dễ thương hiển thị khi đặt hàng xong
  const ANIMAL_MASCOTS = [
    {
      id: 'shiba',
      name: 'Bé Cún Shiba Chi Chi',
      accentBg: '#FDECE2',
      accentBorder: '#F28444',
      svg: `<svg viewBox="0 0 120 120" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="60" cy="108" rx="34" ry="6" fill="#4A3525" opacity="0.12"/>
        <polygon points="28,48 34,16 54,36" fill="#E67A35"/>
        <polygon points="33,43 37,23 49,36" fill="#FDECE2"/>
        <polygon points="92,48 86,16 66,36" fill="#E67A35"/>
        <polygon points="87,43 83,23 71,36" fill="#FDECE2"/>
        <circle cx="60" cy="64" r="37" fill="#F28444"/>
        <path d="M28 70 C28 56, 48 56, 60 66 C72 56, 92 56, 92 70 C92 90, 78 100, 60 100 C42 100, 28 90, 28 70 Z" fill="#FFF8EE"/>
        <circle cx="46" cy="56" r="4" fill="#3D2817"/>
        <circle cx="47.5" cy="54.5" r="1.4" fill="#FFFFFF"/>
        <circle cx="74" cy="56" r="4" fill="#3D2817"/>
        <circle cx="75.5" cy="54.5" r="1.4" fill="#FFFFFF"/>
        <ellipse cx="42" cy="48" rx="4.5" ry="2.2" fill="#FFF8EE" transform="rotate(-12 42 48)"/>
        <ellipse cx="78" cy="48" rx="4.5" ry="2.2" fill="#FFF8EE" transform="rotate(12 78 48)"/>
        <circle cx="38" cy="69" r="6" fill="#F99B7D" opacity="0.6"/>
        <circle cx="82" cy="69" r="6" fill="#F99B7D" opacity="0.6"/>
        <ellipse cx="60" cy="68" rx="5.5" ry="4" fill="#3D2817"/>
        <path d="M52 76 Q60 83 68 76" stroke="#3D2817" stroke-width="2.6" stroke-linecap="round" fill="none"/>
        <path d="M56 79 Q60 87 64 79" fill="#FF8DA1"/>
        <path d="M96 34 C100 28, 108 32, 102 39 C99 42, 96 44, 96 44 C96 44, 93 42, 90 39 C84 32, 92 28, 96 34 Z" fill="#F28444"/>
      </svg>`
    },
    {
      id: 'cat',
      name: 'Bé Mèo Thần Tài',
      accentBg: '#FEF3C7',
      accentBorder: '#F59E0B',
      svg: `<svg viewBox="0 0 120 120" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="60" cy="108" rx="34" ry="6" fill="#4A3525" opacity="0.12"/>
        <polygon points="27,52 31,18 54,36" fill="#FFFDF9" stroke="#EADBC8" stroke-width="2"/>
        <polygon points="32,46 35,26 49,38" fill="#FBCFE8"/>
        <polygon points="93,52 89,18 66,36" fill="#FFFDF9" stroke="#EADBC8" stroke-width="2"/>
        <polygon points="88,46 85,26 71,38" fill="#FBCFE8"/>
        <circle cx="60" cy="66" r="36" fill="#FFFDF9" stroke="#EADBC8" stroke-width="2.5"/>
        <path d="M46 33 Q60 40 74 33" stroke="#F59E0B" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M52 39 Q60 44 68 39" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
        <path d="M41 61 Q46 55 51 61" stroke="#3D2817" stroke-width="3" stroke-linecap="round"/>
        <path d="M69 61 Q74 55 79 61" stroke="#3D2817" stroke-width="3" stroke-linecap="round"/>
        <circle cx="38" cy="70" r="6" fill="#FDA4AF" opacity="0.55"/>
        <circle cx="82" cy="70" r="6" fill="#FDA4AF" opacity="0.55"/>
        <polygon points="56,67 64,67 60,72" fill="#FB7185"/>
        <path d="M52 75 Q56 80 60 75 Q64 80 68 75" stroke="#3D2817" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <line x1="20" y1="66" x2="34" y2="68" stroke="#8C7260" stroke-width="2" stroke-linecap="round"/>
        <line x1="20" y1="73" x2="34" y2="73" stroke="#8C7260" stroke-width="2" stroke-linecap="round"/>
        <line x1="86" y1="68" x2="100" y2="66" stroke="#8C7260" stroke-width="2" stroke-linecap="round"/>
        <line x1="86" y1="73" x2="100" y2="73" stroke="#8C7260" stroke-width="2" stroke-linecap="round"/>
        <rect x="40" y="94" width="40" height="7" rx="3.5" fill="#EF4444"/>
        <circle cx="60" cy="99" r="5" fill="#FBBF24" stroke="#B45309" stroke-width="1.5"/>
      </svg>`
    },
    {
      id: 'bunny',
      name: 'Bé Thỏ Bông May Mắn',
      accentBg: '#FCE7F3',
      accentBorder: '#EC4899',
      svg: `<svg viewBox="0 0 120 120" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="60" cy="110" rx="32" ry="5.5" fill="#4A3525" opacity="0.12"/>
        <ellipse cx="44" cy="28" rx="10" ry="24" transform="rotate(-10 44 28)" fill="#FFFDF9" stroke="#EADBC8" stroke-width="2.2"/>
        <ellipse cx="44" cy="29" rx="5.2" ry="16" transform="rotate(-10 44 29)" fill="#FBCFE8"/>
        <ellipse cx="76" cy="28" rx="10" ry="24" transform="rotate(10 76 28)" fill="#FFFDF9" stroke="#EADBC8" stroke-width="2.2"/>
        <ellipse cx="76" cy="29" rx="5.2" ry="16" transform="rotate(10 76 29)" fill="#FBCFE8"/>
        <circle cx="60" cy="70" r="34" fill="#FFFDF9" stroke="#EADBC8" stroke-width="2.2"/>
        <circle cx="47" cy="65" r="4.2" fill="#3D2817"/>
        <circle cx="48.5" cy="63.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="73" cy="65" r="4.2" fill="#3D2817"/>
        <circle cx="74.5" cy="63.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="38" cy="74" r="6" fill="#F9A8D4" opacity="0.65"/>
        <circle cx="82" cy="74" r="6" fill="#F9A8D4" opacity="0.65"/>
        <ellipse cx="60" cy="72" rx="3.8" ry="2.8" fill="#F472B6"/>
        <path d="M54 78 Q60 83 66 78" stroke="#3D2817" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <circle cx="94" cy="46" r="5" fill="#FBBF24"/>
        <path d="M94 37 V55 M85 46 H103" stroke="#FBBF24" stroke-width="2" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'panda',
      name: 'Bé Gấu Trúc Mũm Mĩm',
      accentBg: '#ECFDF5',
      accentBorder: '#10B981',
      svg: `<svg viewBox="0 0 120 120" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="60" cy="108" rx="34" ry="6" fill="#4A3525" opacity="0.12"/>
        <circle cx="31" cy="36" r="13" fill="#332924"/>
        <circle cx="89" cy="36" r="13" fill="#332924"/>
        <circle cx="60" cy="65" r="36" fill="#FFFDF9" stroke="#EADBC8" stroke-width="2.5"/>
        <ellipse cx="45" cy="62" rx="10" ry="12" transform="rotate(-15 45 62)" fill="#332924"/>
        <ellipse cx="75" cy="62" rx="10" ry="12" transform="rotate(15 75 62)" fill="#332924"/>
        <circle cx="46" cy="60" r="3.4" fill="#FFFFFF"/>
        <circle cx="47" cy="59" r="1.4" fill="#332924"/>
        <circle cx="74" cy="60" r="3.4" fill="#FFFFFF"/>
        <circle cx="73" cy="59" r="1.4" fill="#332924"/>
        <circle cx="36" cy="76" r="5.5" fill="#FDA4AF" opacity="0.6"/>
        <circle cx="84" cy="76" r="5.5" fill="#FDA4AF" opacity="0.6"/>
        <ellipse cx="60" cy="71" rx="5" ry="3.5" fill="#332924"/>
        <path d="M53 78 Q60 84 67 78" stroke="#332924" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M88 86 Q98 74 104 82 Q96 92 88 86 Z" fill="#10B981"/>
      </svg>`
    },
    {
      id: 'frog',
      name: 'Bé Ếch Xanh Vui Tính',
      accentBg: '#ECFCCB',
      accentBorder: '#65A30D',
      svg: `<svg viewBox="0 0 120 120" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="60" cy="108" rx="35" ry="6" fill="#4A3525" opacity="0.12"/>
        <circle cx="40" cy="39" r="15" fill="#84CC16"/>
        <circle cx="80" cy="39" r="15" fill="#84CC16"/>
        <ellipse cx="60" cy="69" rx="39" ry="31" fill="#84CC16"/>
        <ellipse cx="60" cy="80" rx="28" ry="17" fill="#ECFCCB"/>
        <circle cx="40" cy="39" r="9" fill="#FFFFFF"/>
        <circle cx="41" cy="39" r="4.5" fill="#292524"/>
        <circle cx="42.5" cy="37.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="80" cy="39" r="9" fill="#FFFFFF"/>
        <circle cx="79" cy="39" r="4.5" fill="#292524"/>
        <circle cx="80.5" cy="37.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="34" cy="69" r="6" fill="#FB7185" opacity="0.5"/>
        <circle cx="86" cy="69" r="6" fill="#FB7185" opacity="0.5"/>
        <path d="M44 68 Q60 80 76 68" stroke="#365314" stroke-width="3" stroke-linecap="round" fill="none"/>
        <polygon points="54,95 60,101 54,106" fill="#F28444"/>
        <polygon points="66,95 60,101 66,106" fill="#F28444"/>
        <circle cx="60" cy="100.5" r="2.6" fill="#FDECE2"/>
      </svg>`
    },
    {
      id: 'fox',
      name: 'Bé Cáo Cam Tinh Nghịch',
      accentBg: '#FFEDD5',
      accentBorder: '#EA580C',
      svg: `<svg viewBox="0 0 120 120" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="60" cy="108" rx="34" ry="6" fill="#4A3525" opacity="0.12"/>
        <polygon points="24,50 28,14 54,36" fill="#EA580C"/>
        <polygon points="30,44 33,22 48,37" fill="#4A3525"/>
        <polygon points="96,50 92,14 66,36" fill="#EA580C"/>
        <polygon points="90,44 87,22 72,37" fill="#4A3525"/>
        <path d="M22 65 C22 42, 40 32, 60 32 C80 32, 98 42, 98 65 C98 86, 76 100, 60 100 C44 100, 22 86, 22 65 Z" fill="#F97316"/>
        <path d="M24 68 C36 66, 48 76, 60 100 C42 98, 25 84, 24 68 Z" fill="#FFF8EE"/>
        <path d="M96 68 C84 66, 72 76, 60 100 C78 98, 95 84, 96 68 Z" fill="#FFF8EE"/>
        <path d="M41 60 Q46 54 51 60" stroke="#3D2817" stroke-width="3" stroke-linecap="round"/>
        <path d="M69 60 Q74 54 79 60" stroke="#3D2817" stroke-width="3" stroke-linecap="round"/>
        <circle cx="38" cy="70" r="5.5" fill="#FDBA74" opacity="0.8"/>
        <circle cx="82" cy="70" r="5.5" fill="#FDBA74" opacity="0.8"/>
        <ellipse cx="60" cy="75" rx="5.5" ry="4" fill="#3D2817"/>
        <path d="M53 82 Q60 88 67 82" stroke="#3D2817" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      </svg>`
    },
    {
      id: 'duck',
      name: 'Bé Vịt Vàng Xịn Xò',
      accentBg: '#FEF9C3',
      accentBorder: '#EAB308',
      svg: `<svg viewBox="0 0 120 120" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="60" cy="108" rx="34" ry="6" fill="#4A3525" opacity="0.12"/>
        <path d="M55 24 Q60 14 66 24 Q72 17 70 28" stroke="#FACC15" stroke-width="5" stroke-linecap="round"/>
        <circle cx="60" cy="64" r="36" fill="#FDE047"/>
        <circle cx="46" cy="57" r="4.2" fill="#3D2817"/>
        <circle cx="47.5" cy="55.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="74" cy="57" r="4.2" fill="#3D2817"/>
        <circle cx="75.5" cy="55.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="36" cy="68" r="6" fill="#FB923C" opacity="0.45"/>
        <circle cx="84" cy="68" r="6" fill="#FB923C" opacity="0.45"/>
        <ellipse cx="60" cy="71" rx="14" ry="8" fill="#F97316"/>
        <path d="M50 71 Q60 77 70 71" stroke="#9A3412" stroke-width="2" stroke-linecap="round" fill="none"/>
        <circle cx="94" cy="36" r="5" fill="#F28444"/>
      </svg>`
    },
    {
      id: 'hamster',
      name: 'Bé Hamster Má Phính',
      accentBg: '#FEF3C7',
      accentBorder: '#D97706',
      svg: `<svg viewBox="0 0 120 120" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="60" cy="108" rx="35" ry="6" fill="#4A3525" opacity="0.12"/>
        <circle cx="33" cy="38" r="11" fill="#F59E0B"/>
        <circle cx="33" cy="38" r="6" fill="#FDECE2"/>
        <circle cx="87" cy="38" r="11" fill="#F59E0B"/>
        <circle cx="87" cy="38" r="6" fill="#FDECE2"/>
        <ellipse cx="60" cy="67" rx="39" ry="34" fill="#FBBF24"/>
        <ellipse cx="60" cy="77" rx="30" ry="22" fill="#FFFBEB"/>
        <circle cx="34" cy="74" r="11" fill="#FDE68A"/>
        <circle cx="86" cy="74" r="11" fill="#FDE68A"/>
        <circle cx="46" cy="58" r="4.5" fill="#3D2817"/>
        <circle cx="47.5" cy="56.5" r="1.6" fill="#FFFFFF"/>
        <circle cx="74" cy="58" r="4.5" fill="#3D2817"/>
        <circle cx="75.5" cy="56.5" r="1.6" fill="#FFFFFF"/>
        <circle cx="35" cy="73" r="5.5" fill="#FB7185" opacity="0.5"/>
        <circle cx="85" cy="73" r="5.5" fill="#FB7185" opacity="0.5"/>
        <ellipse cx="60" cy="67" rx="3.5" ry="2.6" fill="#FB7185"/>
        <path d="M53 73 Q60 79 67 73" stroke="#3D2817" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      </svg>`
    }
  ];

  function getProducts() {
    const raw = localStorage.getItem(STORAGE_PRODUCTS);
    if (!raw) {
      localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(DEFAULT_PRODUCTS));
      return DEFAULT_PRODUCTS;
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_PRODUCTS;
    } catch (_) {
      return DEFAULT_PRODUCTS;
    }
  }

  function saveProducts(list) {
    localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(list));
  }

  function getOrders() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_ORDERS) || '[]');
    } catch (_) {
      return [];
    }
  }

  function saveOrders(list) {
    localStorage.setItem(STORAGE_ORDERS, JSON.stringify(list));
  }

  function formatVND(num) {
    return Number(num || 0).toLocaleString('vi-VN') + 'đ';
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let lastAnimalIdx = -1;
  let lastQuoteIdx = -1;
  function pickRandomThankYou() {
    let aIdx = Math.floor(Math.random() * ANIMAL_MASCOTS.length);
    if (aIdx === lastAnimalIdx && ANIMAL_MASCOTS.length > 1) {
      aIdx = (aIdx + 1) % ANIMAL_MASCOTS.length;
    }
    let qIdx = Math.floor(Math.random() * FUNNY_THANK_YOUS.length);
    if (qIdx === lastQuoteIdx && FUNNY_THANK_YOUS.length > 1) {
      qIdx = (qIdx + 1) % FUNNY_THANK_YOUS.length;
    }
    lastAnimalIdx = aIdx;
    lastQuoteIdx = qIdx;
    return {
      animal: ANIMAL_MASCOTS[aIdx],
      thankYou: FUNNY_THANK_YOUS[qIdx]
    };
  }

  global.ChiChiShop = {
    STORAGE_PRODUCTS,
    STORAGE_ORDERS,
    STORAGE_SEASON,
    PET_POS_KEY,
    PRODUCT_CATEGORIES,
    DEFAULT_PRODUCTS,
    FUNNY_THANK_YOUS,
    ANIMAL_MASCOTS,
    getProducts,
    saveProducts,
    getOrders,
    saveOrders,
    formatVND,
    esc,
    pickRandomThankYou
  };
})(window);
