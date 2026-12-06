// ====== CẤU HÌNH SHOP ĐỈNH NƯƠNG SƠN ======
export const SHOP = {
  name: 'Đỉnh Nương Sơn',
  shortName: 'Đỉnh Nương Sơn',
  logo: './images/logo-xanh-tinh-te.png',
  zalo: '0961805129',
  phone: '0961805129',
  hotlineDisplay: '0961.805.129',
  facebook: 'https://www.facebook.com/profile.php?id=61581054942131',
  facebookDisplay: 'Facebook Đỉnh Nương Sơn',
  facebookName: 'Chè Shan Tuyết Đỉnh Nương Sơn - Tà Xùa',
  address: 'Tà Xùa',
  workingHours: '7:30 - 21:30 (Tất cả các ngày trong tuần)',
  freeShipFrom: 500000,
}

// ====== THÔNG TIN TÀI KHOẢN CHUYỂN KHOẢN ======
export const BANK_INFO = {
  bankName: 'MB Bank (Ngân hàng Quân Đội)',
  bankCode: 'MB',
  accountNumber: '0961805129',
  accountHolder: 'ĐỈNH NƯƠNG SƠN',
  branch: 'Chi nhánh Sơn La',
}

// ====== SO SÁNH LỤC TRÀ VÀ HỒNG TRÀ ======
export const TEA_COMPARISON = {
  title: 'Bộ Đôi Trà Chủ Lực Đỉnh Nương Sơn',
  subtitle: 'Hai phong vị từ trà Shan Tuyết Tà Xùa',
  items: [
    {
      name: 'Lục Trà Đỉnh Nương Sơn',
      tag: 'Dòng Trà Thanh Tao',
      colorBadge: '#1e4620',
      dryLeaf: 'Cánh xanh xám, xoăn đều, phủ lông tuyết trắng bạc.',
      waterColor: 'Vàng sáng ánh xanh đến vàng mật ong, nước trong.',
      flavor: 'Chát nhẹ, thanh êm, chuyển sang hậu ngọt sâu.',
      aroma: 'Lúa mới, hoa cỏ và thoảng hương lan rừng.',
      process: 'Làm héo nhẹ, diệt men bằng nhiệt, vò và sấy khô. Trà gần như không oxy hóa.',
      target: 'Người thích trà xanh mộc, vị chát thanh và hậu ngọt.',
      image: './images/tui-luc.jpg',
      id: 'luc-tra-co-thu',
    },
    {
      name: 'Hồng Trà Đỉnh Nương Sơn',
      tag: 'Dòng Trà Ấm Áp',
      colorBadge: '#8c2d19',
      dryLeaf: 'Sợi xoăn dài, nâu đen bóng, xen búp vàng óng.',
      waterColor: 'Đỏ cam đến đỏ hổ phách đậm, trong, thường có viền vàng ở mép chén.',
      flavor: 'Dày vị, êm mượt, rất ít chát và giữ vị ngọt dịu khi nguội.',
      aroma: 'Mật ong rừng, đường nâu, trái cây chín và mạch nha.',
      process: 'Làm héo kỹ, vò, ủ oxy hóa khoảng 80–100% trong điều kiện kiểm soát, rồi sấy khô.',
      target: 'Người mới uống trà hoặc thích vị ngọt êm, ít chát.',
      image: './images/tui-hong.jpg',
      id: 'hong-tra-shan-tuyet',
    },
  ],
}

// ====== DANH MỤC DUY NHẤT 2 SẢN PHẨM CHỦ LỰC ======
export const PRODUCTS = [
  {
    id: 'luc-tra-co-thu',
    name: 'Lục Trà Đỉnh Nương Sơn',
    type: 'Lục trà',
    price: 95000,
    unit: '100g',
    image: './images/tui-luc.jpg',
    gallery: [{ src: './images/tui-luc.jpg', alt: 'Mặt trước túi trà có tem tên sản phẩm' }, { src: './images/tui-sau.jpg', alt: 'Mặt sau túi trà với tem hướng dẫn pha và bảo quản' }],
    desc: 'Trà xanh Shan Tuyết cổ thụ Tà Xùa, hương lúa mới và hoa cỏ, vị chát thanh với hậu ngọt sâu.',
    descLong: `Lục Trà được làm từ búp chè Shan Tuyết cổ thụ Tà Xùa. Sau khi hái, búp được làm héo nhẹ, diệt men bằng nhiệt, vò tạo hình rồi sấy khô. Trà gần như không oxy hóa, nhờ vậy giữ được sắc xanh và hương tươi của lá.

Cánh trà khô to, xoăn đều, màu xanh xám và phủ lông tuyết trắng bạc. Nước pha trong, từ vàng ánh xanh đến vàng mật ong. Sau khi pha, lá nở đều, dày và ngả xanh vàng.

Trà thoảng hương lúa mới, hoa cỏ và lan rừng. Ngụm đầu chát nhẹ, êm ở đầu lưỡi, rồi chuyển sang hậu ngọt sâu. Hợp với người thích vị trà xanh mộc.`,
    highlights: [
      'Búp chè Shan Tuyết cổ thụ Tà Xùa',
      'Búp hái tay theo chuẩn một tôm, một hoặc hai lá',
      'Cánh xanh xám phủ lớp lông tuyết trắng bạc',
      'Có thể pha 6–8 nước',
    ],
    harvest: 'Vụ Xuân 2026',
    origin: 'Tà Xùa, Sơn La',
    brewing: {
      waterTemp: '85°C – 90°C',
      ratio: '5–8 g trà cho 150–200 ml nước',
      steepTime: '20–30 giây ở nước đầu, sau khi tráng trà 3–5 giây',
    },
    variants: [
      { weight: '100g', price: 95000, listPrice: 120000 },
      { weight: '200g', price: 190000, listPrice: 240000 },
      { weight: '500g', price: 475000, listPrice: 600000 },
    ],
  },
  {
    id: 'hong-tra-shan-tuyet',
    name: 'Hồng Trà Đỉnh Nương Sơn',
    type: 'Hồng trà',
    price: 110000,
    unit: '100g',
    image: './images/tui-hong.jpg',
    gallery: [{ src: './images/tui-hong.jpg', alt: 'Mặt trước túi trà có tem tên sản phẩm' }, { src: './images/tui-sau.jpg', alt: 'Mặt sau túi trà với tem hướng dẫn pha và bảo quản' }],
    desc: 'Trà đen Shan Tuyết cổ thụ Tà Xùa, sắc đỏ hổ phách, hương mật ong rừng và quả chín, vị ngọt êm, ít chát.',
    descLong: `Hồng Trà dùng cùng nguồn búp chè Shan Tuyết cổ thụ Tà Xùa. Búp được làm héo kỹ, vò rồi ủ trong điều kiện nhiệt độ và độ ẩm kiểm soát để oxy hóa khoảng 80–100%, sau đó sấy khô.

Cánh trà dài, xoăn, nâu đen bóng, xen các búp ánh vàng. Nước trà trong, từ đỏ cam đến đỏ hổ phách đậm, thường có viền vàng ở mép chén. Bã trà sau khi pha mềm và có màu đồng đỏ.

Hương trà gợi mật ong rừng, đường nâu, quả chín, mạch nha và thoảng hương gỗ. Vị dày nhưng êm, rất ít chát, vẫn ngọt dịu khi nguội. Trà dễ uống và có thể dùng làm cốt trà sữa.

Nếu ủ lạnh, dùng khoảng 10 g trà cho 1 lít nước lọc nguội và để ngăn mát 8–12 giờ.`,
    highlights: [
      'Oxy hóa trong điều kiện nhiệt độ và độ ẩm kiểm soát',
      'Cánh nâu đen xen búp vàng, nước đỏ hổ phách',
      'Hương mật ong rừng và quả chín',
      'Có thể pha nóng 6–8 nước hoặc ủ lạnh',
    ],
    harvest: 'Đông 2025 - Xuân 2026',
    origin: 'Tà Xùa, Sơn La',
    brewing: {
      waterTemp: '90°C – 95°C',
      ratio: '4–5 g trà cho 150 ml nước',
      steepTime: '15–25 giây ở nước đầu, tăng dần ở các nước sau',
    },
    variants: [
      { weight: '100g', price: 110000, listPrice: 135000 },
      { weight: '200g', price: 220000, listPrice: 270000 },
      { weight: '500g', price: 550000, listPrice: 675000 },
    ],
  },
]

// ====== CÂU HỎI THƯỜNG GẶP (CHUYÊN NGHIỆP PHÂN DANH MỤC) ======
export const FAQS = [
  {
    category: 'Chất lượng và hương vị trà',
    q: 'Lục Trà và Hồng Trà Shan Tuyết Đỉnh Nương Sơn khác nhau như thế nào?',
    a: 'Lục Trà được diệt men để hạn chế oxy hóa, cho nước vàng trong, hương lúa mới và vị chát thanh, hậu ngọt sâu. Hồng Trà được ủ oxy hóa khoảng 80–100%, cho nước đỏ hổ phách, hương mật ong rừng và quả chín, vị êm ngọt và ít chát.',
  },
  {
    category: 'Chất lượng và hương vị trà',
    q: 'Cây chè Shan Tuyết cổ thụ Tà Xùa có gì đặc biệt so với chè đồng bằng?',
    a: 'Chè Shan Tuyết mọc ở vùng núi Tà Xùa, Sơn La, ở độ cao khoảng 1.500–2.000 m. Vùng chè có những cây thân gỗ từ 100 đến hơn 300 năm tuổi. “Shan” chỉ chè núi cao, còn “Tuyết” gợi lớp lông tơ trắng bạc phủ trên búp và mặt dưới lá non.',
  },
  {
    category: 'Giao hàng và đổi trả',
    q: 'Tôi có thể kiểm tra hàng trước khi thanh toán không?',
    a: 'Có. Khi chọn thanh toán lúc nhận hàng (COD), quý khách có thể mở gói và kiểm tra chất lượng trà cùng nhân viên giao hàng trước khi thanh toán. Nếu sản phẩm không đúng như cam kết, quý khách có quyền từ chối nhận hàng mà không phải chịu bất kỳ khoản phí nào.',
  },
  {
    category: 'Giao hàng và đổi trả',
    q: 'Đơn hàng bao nhiêu thì được miễn phí vận chuyển toàn quốc?',
    a: 'Tất cả các đơn hàng từ 500.000₫ trở lên đều được miễn phí vận chuyển toàn quốc. Đối với các đơn hàng dưới 500.000₫, phí vận chuyển được áp dụng đồng giá ưu đãi là 30.000₫ trên cả nước. Thời gian giao hàng: Hà Nội và miền Bắc từ 1–2 ngày; TP. Hồ Chí Minh và miền Trung, miền Nam từ 2–3 ngày.',
  },
  {
    category: 'Thanh toán và đặt hàng',
    q: 'Cửa hàng hỗ trợ những hình thức thanh toán và đặt hàng nào?',
    a: 'Đỉnh Nương Sơn hỗ trợ 3 hình thức tiện lợi: 1. Thanh toán tiền mặt khi nhận hàng (COD, đồng kiểm khi nhận hàng); 2. Thanh toán chuyển khoản ngân hàng qua mã QR hiển thị sau khi xác nhận; 3. Đặt hàng và tư vấn trực tiếp 1-1 qua Zalo số 0961.805.129 hoặc 0981.04.6682.',
    aPages: 'Giỏ hàng hỗ trợ COD, chuyển khoản và đặt qua Zalo. Khi chọn chuyển khoản và xác nhận, bạn sẽ thấy mã QR cùng số tiền cần chuyển.',
  },
  {
    category: 'Thưởng thức và bảo quản',
    q: 'Cách pha và bảo quản chè Shan Tuyết để giữ trọn vị ngon?',
    a: 'Lục Trà dùng 5–8 g cho 150–200 ml nước ở 85–90°C. Tráng trà 3–5 giây rồi hãm nước đầu 20–30 giây. Hồng Trà dùng 4–5 g cho 150 ml nước ở 90–95°C, hãm nước đầu 15–25 giây. Bảo quản cả hai trong túi chắn sáng hoặc hũ kín ở nơi khô mát, tránh nắng và các vật có mùi mạnh. Hồng Trà thường giữ hương lâu hơn Lục Trà khi bảo quản đúng cách.',
  },
  {
    category: 'Thưởng thức và bảo quản',
    q: 'Làm sao nhận biết trà Shan Tuyết khi pha?',
    a: 'Trà thường có hương tự nhiên dịu, nước trong, búp và lá sau khi pha nở đều. Lục Trà có bã xanh vàng, còn bã Hồng Trà có màu đồng đỏ.',
  },
]

export const PRESS_ARTICLES = [
  {
    title: 'Đánh thức “vàng xanh” nơi thiên đường mây',
    publisher: 'Báo Nhân Dân',
    date: '2026-02-11',
    displayDate: '11/02/2026',
    url: 'https://nhandan.vn/danh-thuc-vang-xanh-noi-thien-duong-may-post942602.html',
    summary: 'Phóng sự kể về hành trình của Phạm Vũ Khánh và Nguyễn Thị Thắm cùng người dân Tà Xùa gìn giữ cây chè Shan Tuyết cổ thụ và phát triển nghề làm trà.',
  },
  {
    title: 'Từ chè Shan Tuyết cổ thụ đến sản phẩm có thương hiệu',
    publisher: 'VietnamPlus (TTXVN)',
    date: '2026-09-12',
    displayDate: '12/09/2026',
    url: 'https://www.vietnamplus.vn/nang-tam-thuong-hieu-dua-che-shan-tuyet-co-thu-vung-cao-son-la-bay-xa-post1135295.vnp',
    summary: 'Bài viết giới thiệu vùng chè cổ thụ Tà Xùa và cách người trồng chè phối hợp với cơ sở chế biến để giữ nguồn nguyên liệu, phát triển sản phẩm và tạo sinh kế.',
  },
]



export const fmt = (n) => n.toLocaleString('vi-VN') + '₫'
