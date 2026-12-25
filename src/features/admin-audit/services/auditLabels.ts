export interface AuditLog {
  id: number;
  actorId: number | null;
  actorName: string;
  actorRole: string;
  area: string;
  action: string;
  targetId: string | null;
  // Dữ liệu người dùng đã gửi, máy chủ đã bỏ mật khẩu và thông tin khách.
  details: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
}

// Nhóm thao tác, khớp EAuditArea của máy chủ.
export const AUDIT_AREA_LABELS: Record<string, string> = {
  MOVIE: 'Phim',
  CINEMA: 'Rạp và phòng',
  SHOWTIME: 'Suất chiếu',
  PRICING: 'Giá vé',
  CONCESSION: 'Bắp nước',
  PROMOTION: 'Khuyến mãi',
  BOOKING: 'Đơn đặt vé',
  TICKET: 'Soát vé',
  SHIFT: 'Ca bán vé',
  USER: 'Tài khoản',
  REVIEW: 'Đánh giá',
  CONTENT: 'Banner và tin tức',
};

// Tên trường quen thuộc; trường không có ở đây thì bỏ qua thay vì hiện tên kỹ thuật.
const FIELD_LABELS: Record<string, string> = {
  name: 'Tên', title: 'Tiêu đề', fullName: 'Họ tên', email: 'Email', code: 'Mã', status: 'Trạng thái', role: 'Vai trò',
  cinemaId: 'Rạp số', movieId: 'Phim số', roomId: 'Phòng số', bookingId: 'Đơn số', showtimeId: 'Suất số',
  price: 'Giá', method: 'Cách trả', referenceCode: 'Mã giao dịch', openingCash: 'Tiền đầu ca', countedCash: 'Tiền đếm được',
  note: 'Ghi chú', reason: 'Lý do', discountValue: 'Mức giảm', startDate: 'Từ ngày', endDate: 'Đến ngày', dateOfBirth: 'Ngày sinh',
  isHidden: 'Ẩn', isActive: 'Hiển thị', isPublished: 'Đăng', choice: 'Lựa chọn', publicStartTime: 'Giờ chiếu',
};

// Các giá trị máy chủ gửi dạng mã.
const VALUE_LABELS: Record<string, string> = {
  ACTIVE: 'hoạt động', BLOCKED: 'khóa', INACTIVE: 'ngừng hoạt động', MAINTENANCE: 'bảo trì', EMPTY: 'dùng được',
  CANCELLED: 'hủy', SCHEDULED: 'đã lên lịch', COMPLETED: 'đã chiếu', STOPPED: 'ngừng chiếu', NOW_SHOWING: 'đang chiếu', COMING_SOON: 'sắp chiếu',
  STAFF: 'nhân viên', CUSTOMER: 'khách hàng', ADMIN: 'quản lý',
  CASH: 'tiền mặt', BANK_TRANSFER: 'chuyển khoản', CARD: 'thẻ', KEEP: 'giữ vé', REFUND: 'hoàn tiền',
};

/** Đổi chi tiết thao tác thành một dòng dễ đọc. */
export function describeAuditDetails(details: Record<string, unknown>): string {
  return Object.entries(details).flatMap(([key, value]) => {
    const label = FIELD_LABELS[key];
    // Bỏ trường lạ và trường để trống.
    if (!label || value === null || value === '') return [];
    if (typeof value === 'boolean') return [`${label}: ${value ? 'có' : 'không'}`];
    if (typeof value === 'number') return [`${label}: ${value.toLocaleString('vi-VN')}`];
    if (typeof value === 'string') return [`${label}: ${VALUE_LABELS[value] ?? value}`];
    return [];
  }).join(' · ');
}
