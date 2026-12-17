import { ESeatCategory } from '../../core/types/seat.types';

// Kiểu dữ liệu mẫu cho 1 ô màu hiển thị trong bảng Design Tokens
export interface IColorSwatchItem {
  // Tên nhận diện tiếng Việt của token màu
  name: string;
  // Tên biến CSS chuẩn
  cssVar: string;
  // Mã màu hex chính xác để đối chiếu trực tiếp
  hex: string;
  // Lớp Tailwind dùng tô nền ô mẫu
  previewBgClass: string;
  // Ghi chú ngắn gọn vai trò sử dụng
  usage: string;
}

// Kiểu dữ liệu mẫu cho phim trên khối Preview Trang chủ rạp phim
export interface IPreviewMovie {
  // Mã định danh phim mẫu
  id: number;
  // Tên phim tiếng Việt tự nhiên
  title: string;
  // Thể loại chính của phim
  genre: string;
  // Thời lượng chiếu tính bằng phút
  durationMinutes: number;
  // Phân loại độ tuổi theo chuẩn rạp Việt Nam (P, T13, T16, T18)
  ageRating: 'P' | 'T13' | 'T16' | 'T18';
  // Điểm đánh giá thang 10 dùng kèm màu Vàng VIP
  rating: number;
  // Định dạng phòng chiếu nổi bật
  format: string;
  // Đường dẫn ảnh poster tỷ lệ 2:3
  posterUrl: string;
}

// Trạng thái ban đầu của 1 ghế trên sơ đồ xem thử (còn trống, đang bị người khác giữ, hay đã bán)
export type PreviewSeatBaseStatus = 'AVAILABLE' | 'HELD' | 'SOLD';

// Dữ liệu cho từng ghế trên sơ đồ tương tác tại /ui-preview
export interface IPreviewSeat {
  // Mã ghế hiển thị rõ ràng trên ô ghế (ví dụ: A1, D5, G1-2)
  code: string;
  // Tên hàng ghế
  row: string;
  // Hạng ghế vật lý (Thường, VIP, Đôi)
  category: ESeatCategory;
  // Trạng thái gốc của ghế trước khi người xem bấm chọn
  baseStatus: PreviewSeatBaseStatus;
  // Đơn giá vé tính theo VND
  price: number;
}

// Dữ liệu cho 1 dòng đơn đặt vé mẫu trên khối Admin Dashboard Light Mode
export interface IPreviewAdminOrder {
  // Mã đơn đặt vé hiển thị bằng font monospace
  bookingCode: string;
  // Tên khách hàng đặt vé
  customerName: string;
  // Tên phim đã đặt
  movieTitle: string;
  // Khung giờ và phòng chiếu
  showtimeLabel: string;
  // Danh sách mã ghế đã đặt
  seatsLabel: string;
  // Tổng tiền thanh toán VND
  totalAmount: number;
  // Trạng thái đơn hàng
  status: 'PAID' | 'PENDING' | 'CANCELLED';
}

// Đơn giá mẫu cho 3 hạng ghế để người dùng kiểm tra tính tổng tiền realtime
export const PREVIEW_SEAT_PRICES: Record<ESeatCategory, number> = {
  [ESeatCategory.STANDARD]: 85_000,
  [ESeatCategory.VIP]: 110_000,
  [ESeatCategory.COUPLE]: 210_000,
};

// Nhãn tiếng Việt của 3 hạng ghế hiển thị trong tóm tắt đơn
export const PREVIEW_SEAT_CATEGORY_LABELS: Record<ESeatCategory, string> = {
  [ESeatCategory.STANDARD]: 'Thường',
  [ESeatCategory.VIP]: 'VIP',
  [ESeatCategory.COUPLE]: 'Ghế đôi',
};

// Nhóm màu Cinema Dark Mode dành cho khách hàng
export const CINEMA_DARK_SWATCHES: readonly IColorSwatchItem[] = [
  {
    name: 'Nền chính',
    cssVar: '--cinema-bg',
    hex: '#0C0C0E',
    previewBgClass: 'bg-cinema-bg',
    usage: 'Nền trang rạp phim',
  },
  {
    name: 'Bề mặt thẻ',
    cssVar: '--cinema-surface',
    hex: '#141417',
    previewBgClass: 'bg-cinema-surface',
    usage: 'Header, thẻ, panel',
  },
  {
    name: 'Bề mặt nổi',
    cssVar: '--cinema-surface-elevated',
    hex: '#1C1C21',
    previewBgClass: 'bg-cinema-elevated',
    usage: 'Modal, thanh tóm tắt',
  },
  {
    name: 'Viền chuẩn',
    cssVar: '--cinema-border',
    hex: '#27272F',
    previewBgClass: 'bg-cinema-border',
    usage: 'Phân tầng tinh tế',
  },
  {
    name: 'Chữ chính',
    cssVar: '--cinema-text',
    hex: '#F5F5F7',
    previewBgClass: 'bg-cinema-text',
    usage: 'Tiêu đề & nội dung',
  },
  {
    name: 'Chữ phụ',
    cssVar: '--cinema-text-secondary',
    hex: '#B4B4C0',
    previewBgClass: 'bg-cinema-secondary',
    usage: 'Thông tin phim, rạp',
  },
];

// Nhóm màu Clean Light Mode dành cho Staff & Admin
export const OPS_LIGHT_SWATCHES: readonly IColorSwatchItem[] = [
  {
    name: 'Nền làm việc',
    cssVar: '--admin-bg',
    hex: '#F8F8FA',
    previewBgClass: 'bg-admin-bg',
    usage: 'Canvas chính Admin',
  },
  {
    name: 'Bề mặt thẻ',
    cssVar: '--admin-surface',
    hex: '#FFFFFF',
    previewBgClass: 'bg-admin-surface',
    usage: 'Bảng dữ liệu, KPI',
  },
  {
    name: 'Nền Sidebar',
    cssVar: '--admin-surface-subtle',
    hex: '#F1F1F5',
    previewBgClass: 'bg-admin-subtle',
    usage: 'Sidebar & header bảng',
  },
  {
    name: 'Viền bảng',
    cssVar: '--admin-border',
    hex: '#E4E4EA',
    previewBgClass: 'bg-admin-border',
    usage: 'Đường kẻ sắc nét',
  },
  {
    name: 'Chữ chính',
    cssVar: '--admin-text',
    hex: '#121217',
    previewBgClass: 'bg-admin-text',
    usage: 'Dữ liệu, tiêu đề cột',
  },
  {
    name: 'Chữ phụ',
    cssVar: '--admin-text-secondary',
    hex: '#4A4A57',
    previewBgClass: 'bg-admin-secondary',
    usage: 'Nhãn trường thông tin',
  },
];

// Nhóm màu nhấn thương hiệu & Vàng VIP dùng chung toàn hệ thống
export const BRAND_ACCENT_SWATCHES: readonly IColorSwatchItem[] = [
  {
    name: 'Đỏ điện ảnh',
    cssVar: '--brand-primary',
    hex: '#E11D48',
    previewBgClass: 'bg-brand',
    usage: 'CTA chính & ghế chọn',
  },
  {
    name: 'Đỏ hover',
    cssVar: '--brand-hover',
    hex: '#BE123C',
    previewBgClass: 'bg-brand-hover',
    usage: 'Trạng thái rê chuột',
  },
  {
    name: 'Đỏ nhấn giữ',
    cssVar: '--brand-active',
    hex: '#9F1239',
    previewBgClass: 'bg-brand-active',
    usage: 'Trạng thái bấm giữ',
  },
  {
    name: 'Vàng VIP / Sao',
    cssVar: '--vip-gold',
    hex: '#F59E0B',
    previewBgClass: 'bg-vip',
    usage: 'Chỉ dùng cho sao & VIP',
  },
];

// Dữ liệu phim nổi bật cho Hero Banner 16:9 trên khối mẫu Trang chủ
export const PREVIEW_HERO_MOVIE = {
  title: 'Đêm Trắng Ở Sài Gòn',
  synopsis:
    'Một thám tử giải nghệ bị cuốn vào vụ mất tích bí ẩn giữa lòng đô thị về đêm, nơi mọi manh mối đều dẫn về rạp chiếu bóng cũ.',
  genre: 'Trinh thám · Tâm lý',
  durationMinutes: 128,
  ageRating: 'T16' as const,
  rating: 8.9,
  format: 'IMAX 2D',
  nextShowtimes: ['18:45', '20:15', '21:50'],
  bannerUrl: 'https://picsum.photos/seed/cinepulse-hero-night/1280/720',
};

// Danh sách 4 phim mẫu tỷ lệ poster 2:3 hiển thị lưới phim đang chiếu
export const PREVIEW_MOVIES: readonly IPreviewMovie[] = [
  {
    id: 1,
    title: 'Đêm Trắng Ở Sài Gòn',
    genre: 'Trinh thám · Tâm lý',
    durationMinutes: 128,
    ageRating: 'T16',
    rating: 8.9,
    format: 'IMAX',
    posterUrl: 'https://picsum.photos/seed/cinepulse-poster-1/400/600',
  },
  {
    id: 2,
    title: 'Chuyến Tàu Cuối Mùa Mưa',
    genre: 'Tình cảm · Gia đình',
    durationMinutes: 112,
    ageRating: 'T13',
    rating: 8.5,
    format: '2D Phụ đề',
    posterUrl: 'https://picsum.photos/seed/cinepulse-poster-2/400/600',
  },
  {
    id: 3,
    title: 'Hành Tinh Lặng Im',
    genre: 'Khoa học viễn tưởng',
    durationMinutes: 141,
    ageRating: 'T13',
    rating: 9.1,
    format: 'IMAX 3D',
    posterUrl: 'https://picsum.photos/seed/cinepulse-poster-3/400/600',
  },
  {
    id: 4,
    title: 'Khu Rừng Mùa Hạ',
    genre: 'Hoạt hình · Phiêu lưu',
    durationMinutes: 98,
    ageRating: 'P',
    rating: 8.7,
    format: '2D Lồng tiếng',
    posterUrl: 'https://picsum.photos/seed/cinepulse-poster-4/400/600',
  },
];

// Hàm sinh lưới sơ đồ ghế mẫu gồm 6 hàng (A–B Thường, C–E VIP, F Ghế đôi) đủ cả 6 trạng thái
function buildPreviewSeatRows(): IPreviewSeat[][] {
  // Danh sách ghế đang bị khách khác giữ tạm (Redis lock)
  const heldCodes = new Set(['B4', 'B5', 'D3', 'D4']);
  // Danh sách ghế đã bán xong
  const soldCodes = new Set(['A4', 'A5', 'C4', 'C5', 'C6', 'E5', 'E6', 'F3']);

  // Hàng A, B là ghế Thường (8 ghế mỗi hàng); C, D, E là ghế VIP (8 ghế mỗi hàng)
  const singleRowConfigs: Array<{ row: string; category: ESeatCategory }> = [
    { row: 'A', category: ESeatCategory.STANDARD },
    { row: 'B', category: ESeatCategory.STANDARD },
    { row: 'C', category: ESeatCategory.VIP },
    { row: 'D', category: ESeatCategory.VIP },
    { row: 'E', category: ESeatCategory.VIP },
  ];

  // Sinh các hàng ghế đơn A–E
  const singleRows: IPreviewSeat[][] = singleRowConfigs.map(({ row, category }) =>
    Array.from({ length: 8 }, (_, index) => {
      const seatNumber = index + 1;
      const code = `${row}${seatNumber}`;
      const baseStatus: PreviewSeatBaseStatus = soldCodes.has(code)
        ? 'SOLD'
        : heldCodes.has(code)
          ? 'HELD'
          : 'AVAILABLE';
      return {
        code,
        row,
        category,
        baseStatus,
        price: PREVIEW_SEAT_PRICES[category],
      };
    }),
  );

  // Sinh hàng F gồm 4 ghế đôi Sweetbox (rộng gấp đôi: F1, F2, F3, F4)
  const coupleRow: IPreviewSeat[] = Array.from({ length: 4 }, (_, index) => {
    const code = `F${index + 1}`;
    const baseStatus: PreviewSeatBaseStatus = soldCodes.has(code)
      ? 'SOLD'
      : 'AVAILABLE';
    return {
      code,
      row: 'F',
      category: ESeatCategory.COUPLE,
      baseStatus,
      price: PREVIEW_SEAT_PRICES[ESeatCategory.COUPLE],
    };
  });

  // Trả về đủ 6 hàng ghế cho sơ đồ xem thử
  return [...singleRows, coupleRow];
}

// Dữ liệu lưới ghế khởi tạo sẵn cho khối Preview Sơ đồ ghế
export const PREVIEW_SEAT_ROWS: readonly (readonly IPreviewSeat[])[] =
  buildPreviewSeatRows();

// Ghế được chọn sẵn ban đầu để người xem thấy ngay trạng thái Đang chọn khi mở trang
export const INITIAL_SELECTED_PREVIEW_SEATS: readonly string[] = ['D5', 'D6'];

// Danh sách thẻ KPI mẫu cho khối Admin Dashboard Clean Light Mode
export const PREVIEW_ADMIN_KPIS = [
  {
    label: 'Doanh thu hôm nay',
    value: '48.650.000 ₫',
    delta: '+14,2% so với hôm qua',
    tone: 'success' as const,
  },
  {
    label: 'Vé đã bán',
    value: '412',
    delta: 'Tỷ lệ lấp đầy 76,4%',
    tone: 'neutral' as const,
  },
  {
    label: 'Vé đã soát tại cổng',
    value: '328 / 412',
    delta: '79,6% đã check-in',
    tone: 'info' as const,
  },
  {
    label: 'Đơn chờ thanh toán',
    value: '9',
    delta: 'Tự hủy sau 10 phút',
    tone: 'warning' as const,
  },
] as const;

// Danh sách đơn đặt vé gần đây mẫu cho bảng dữ liệu Admin Light Mode
export const PREVIEW_ADMIN_ORDERS: readonly IPreviewAdminOrder[] = [
  {
    bookingCode: 'CP-2026-8412',
    customerName: 'Nguyễn Minh Quân',
    movieTitle: 'Đêm Trắng Ở Sài Gòn',
    showtimeLabel: '20:15 · Phòng 02 IMAX',
    seatsLabel: 'D5, D6',
    totalAmount: 295_000,
    status: 'PAID',
  },
  {
    bookingCode: 'CP-2026-8411',
    customerName: 'Trần Thảo Vy',
    movieTitle: 'Hành Tinh Lặng Im',
    showtimeLabel: '19:30 · Phòng 01',
    seatsLabel: 'F2',
    totalAmount: 210_000,
    status: 'PAID',
  },
  {
    bookingCode: 'CP-2026-8410',
    customerName: 'Lê Hoàng Nam',
    movieTitle: 'Chuyến Tàu Cuối Mùa Mưa',
    showtimeLabel: '21:00 · Phòng 04',
    seatsLabel: 'B2, B3',
    totalAmount: 170_000,
    status: 'PENDING',
  },
  {
    bookingCode: 'CP-2026-8409',
    customerName: 'Phạm Gia Hân',
    movieTitle: 'Khu Rừng Mùa Hạ',
    showtimeLabel: '17:45 · Phòng 03',
    seatsLabel: 'A1, A2, A3',
    totalAmount: 255_000,
    status: 'CANCELLED',
  },
  {
    bookingCode: 'CP-2026-8408',
    customerName: 'Đặng Quốc Bảo',
    movieTitle: 'Đêm Trắng Ở Sài Gòn',
    showtimeLabel: '18:45 · Phòng 02 IMAX',
    seatsLabel: 'E3, E4',
    totalAmount: 310_000,
    status: 'PAID',
  },
];
