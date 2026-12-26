import type { AudienceType } from '../../../core/types/seat.types';
import type { IPaginationMeta } from '../../../core/types/api.types';
import type { BadgeVariant } from '../../../shared/components/Badge';

// Phương thức thanh toán khớp enum EPaymentMethod của BE_Cinema.
export type AdminPaymentMethod = 'CASH' | 'MOMO' | 'VNPAY' | 'PAYPAL' | 'STRIPE' | 'BANK_TRANSFER' | 'CARD';

// Tên cách thanh toán hiển thị trong chi tiết đơn quản trị.
export const ADMIN_PAYMENT_METHOD_LABELS: Record<AdminPaymentMethod, string> = {
  CASH: 'Tiền mặt',
  MOMO: 'MoMo',
  VNPAY: 'VNPay',
  PAYPAL: 'PayPal',
  STRIPE: 'Thẻ quốc tế (Stripe)',
  BANK_TRANSFER: 'Chuyển khoản tại quầy',
  CARD: 'Quẹt thẻ tại quầy',
};

// Trạng thái đơn đặt vé khớp enum EBookingStatus của BE_Cinema.
export type AdminBookingStatus = 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED';

// Kênh tạo đơn khớp enum EBookingSource của BE_Cinema.
export type AdminBookingSource = 'ONLINE' | 'OFFLINE';

// Trạng thái vé điện tử khớp enum ETicketStatus của BE_Cinema.
export type AdminTicketStatus = 'ACTIVE' | 'USED' | 'CANCELLED';

// Thông tin ghế gắn kèm trong seatHolds hoặc tickets.
export interface AdminBookingSeat {
  id: number;
  row: string;
  number: number;
}

// Vé điện tử thuộc đơn đặt vé.
export interface AdminBookingTicket {
  id: number;
  qrCode: string;
  price: number;
  status: AdminTicketStatus;
  audienceType?: AudienceType;
  checkedInAt?: string | null;
  seat?: AdminBookingSeat | null;
}

// Bắp nước / combo thuộc đơn đặt vé.
export interface AdminBookingConcession {
  id: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  product?: {
    id: number;
    name: string;
  } | null;
}

// Giao dịch thanh toán gắn với đơn đặt vé.
export interface AdminBookingPayment {
  id: number;
  method?: AdminPaymentMethod | null;
  status?: string | null;
  amount?: number | null;
  paymentDate?: string | null;
}

// Bản ghi đơn đặt vé trả về từ GET /bookings và GET /bookings/:id.
export interface AdminBookingRecord {
  id: number;
  bookingCode: string;
  userId: number | null;
  staffId: number | null;
  // Người mua không có tài khoản.
  guestName?: string | null;
  guestEmail?: string | null;
  guestPhone?: string | null;
  showtimeId: number;
  // Tên ghế lưu lúc đặt, vẫn còn khi đơn đã hủy.
  seatLabels?: string | null;
  totalAmount: number;
  discountAmount: number;
  pointsUsed: number;
  status: AdminBookingStatus;
  source: AdminBookingSource;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  user?: {
    id: number;
    fullName: string;
    email: string;
    phone?: string | null;
  } | null;
  staff?: {
    id: number;
    fullName: string;
    email: string;
  } | null;
  showtime?: {
    id: number;
    publicStartTime: string;
    format?: string;
    movie?: {
      id: number;
      title: string;
    } | null;
    room?: {
      id: number;
      name: string;
      cinema?: {
        id: number;
        name: string;
      } | null;
    } | null;
  } | null;
  seatHolds?: Array<{
    id: number;
    seatId: number;
    status: string;
    seat?: AdminBookingSeat | null;
  }>;
  tickets?: AdminBookingTicket[];
  bookingConcessions?: AdminBookingConcession[];
  // Trống khi quầy chưa giao bắp nước.
  concessionsDeliveredAt?: string | null;
  payment?: AdminBookingPayment | null;
  promotion?: {
    id: number;
    code: string;
    discountType: string;
    discountValue: number;
  } | null;
}

// Bộ lọc và phân trang đồng bộ URL cho GET /bookings.
export interface BookingListQuery {
  // Mã đơn, email hoặc số điện thoại.
  search: string;
  status: AdminBookingStatus | '';
  // Ngày đặt YYYY-MM-DD theo giờ Việt Nam.
  date: string;
  cinemaId: number | null;
  page: number;
  pageSize: number;
}

// Kết quả phân trang danh sách đơn đặt vé.
export interface BookingListResult {
  bookings: AdminBookingRecord[];
  pagination: IPaginationMeta;
}

// Nhãn tiếng Việt và màu badge cho trạng thái đơn đặt vé.
export const BOOKING_STATUS_META: Record<
  AdminBookingStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: 'Chờ thanh toán', variant: 'warning' },
  PAID: { label: 'Đã thanh toán', variant: 'success' },
  CANCELLED: { label: 'Đã hủy', variant: 'danger' },
  EXPIRED: { label: 'Hết hạn', variant: 'neutral' },
};

// Nhãn tiếng Việt cho kênh tạo đơn.
export const BOOKING_SOURCE_LABELS: Record<AdminBookingSource, string> = {
  ONLINE: 'Trực tuyến',
  OFFLINE: 'Tại quầy',
};

// Nhãn tiếng Việt cho trạng thái từng vé.
export const TICKET_STATUS_META: Record<
  AdminTicketStatus,
  { label: string; variant: BadgeVariant }
> = {
  ACTIVE: { label: 'Chưa soát', variant: 'info' },
  USED: { label: 'Đã soát vé', variant: 'success' },
  CANCELLED: { label: 'Đã hủy', variant: 'danger' },
};
