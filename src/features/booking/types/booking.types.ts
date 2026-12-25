import type { AudienceType, SeatType } from '../../../core/types/seat.types';
import type { AgeRating } from '../../../shared/utils/ageRating';

// Các giới hạn của HoldSeatsDto/CreateBookingDto.
export const MAX_BOOKING_SEATS = 8;
export const MAX_CONCESSION_LINES = 20;
export const MAX_CONCESSION_QUANTITY = 20;

// Snapshot vật lý từ GET /showtimes/:id.
export interface BookingSeat {
  seatId: number;
  row: string;
  column: number;
  status: 'available' | 'booked' | 'selected';
  isCouple: boolean;
  isMaintenance: boolean;
  seatType: SeatType;
  // Ô trên lưới sơ đồ, đếm từ 1; ô trống là lối đi.
  gridRow: number;
  gridColumn: number;
}

// Giá của một loại ghế theo từng loại vé; null là không bán loại vé đó.
export interface SeatTypePrice {
  seatType: SeatType;
  adult: number;
  student: number | null;
  child: number | null;
}

// Chỉ dùng trường cần thiết để dựng sơ đồ và tạm tính tiền vé.
export interface BookingShowtime {
  id: number;
  movieId: number;
  publicStartTime: string;
  status: 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  movie: { title: string; ageRating: AgeRating };
  room: { name: string; cinemaId: number };
  roomType: 'standard' | 'vip' | 'imax' | 'couple';
  seats: BookingSeat[];
  // Trống khi quản lý chưa cài giá cho loại phòng và ngày này.
  pricePerSeat: number | string | null;
  // Rỗng khi chưa cài giá.
  seatPrices: SeatTypePrice[];
  // Suất bán trước ngày khởi chiếu của phim.
  isEarlyScreening?: boolean;
}

// Hai tập ghế công khai; không đủ để suy ra ghế của người đang đăng nhập.
export interface SeatAvailability {
  heldSeatIds: number[];
  bookedSeatIds: number[];
}

// Phiên giữ đã xác nhận của tài khoản, theo thời hạn từ server.
export interface SeatReservation {
  seatIds: number[];
  expiredAt: string | null;
}

// Bắp nước đang bán và số lượng tồn từ API công khai.
export interface ConcessionProduct {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number;
  stockQuantity: number;
  isActive: boolean;
}

// Giá và tồn không gửi từ client khi tạo đơn.
export interface ConcessionLine {
  productId: number;
  quantity: number;
}

// Thông tin nhận vé của người mua không có tài khoản.
export interface GuestInfo {
  fullName: string;
  phone: string;
  email: string;
  isAgeConfirmed: boolean;
  isTermsAccepted: boolean;
}

// Tùy chọn giảm giá cho đơn chưa tạo.
export interface BookingDiscounts {
  promotionCode?: string;
  pointsToUse?: number;
  redeemConcessionId?: number;
}

// Loại vé khác người lớn của một ghế.
export interface SeatAudience {
  seatId: number;
  audienceType: AudienceType;
}

// Dữ liệu duy nhất client gửi khi xác nhận đơn.
export interface CreateBookingRequest extends BookingDiscounts {
  showtimeId: number;
  seatIds: number[];
  audiences?: SeatAudience[];
  concessions: ConcessionLine[];
  // Chỉ gửi khi người mua không đăng nhập.
  guest?: GuestInfo;
}

// Số tiền máy chủ tính trước cho lựa chọn hiện tại, chưa tạo đơn.
export interface BookingQuote {
  ticketTotal: number;
  concessionTotal: number;
  promotionDiscount: number;
  pointsUsed: number;
  pointsDiscount: number;
  totalAmount: number;
}

// Mã đơn trả về từ POST /bookings hoặc lịch sử của tài khoản.
export interface CreatedBooking {
  id: number;
  bookingCode: string;
  showtimeId: number;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED';
  // Đơn bán tại quầy không tính vào giới hạn đơn chờ của khách.
  source?: 'ONLINE' | 'OFFLINE';
  totalAmount: number | string;
  discountAmount: number | string;
  expiredAt: string;
  seatHolds: { seatId: number }[];
}

// Đọc từ GET /payments/prepare/:id, không phải yêu cầu tạo giao dịch thanh toán.
export interface BookingReceipt {
  bookingId: number;
  bookingCode: string;
  showtime?: { movie?: string; cinema?: string; room?: string; publicStartTime?: string };
  seats: { id: number; row: string; column: number }[];
  concessions?: { productId: number; name?: string; quantity: number; subtotal: number | string }[];
  totalAmount: number | string;
  discountAmount: number | string;
  expiredAt: string;
  // Số giây do server tính khi đọc prepare, tránh lệch đồng hồ thiết bị.
  secondsRemaining?: number;
}

// Trạng thái kiểm tra mã chỉ là sơ bộ, backend vẫn xác nhận khi tạo đơn.
export interface CheckedPromotion {
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
}

// Email đã che bớt, để người bấm nhận ra đúng hộp thư.
export interface ResendResult {
  email: string;
}

// Quy tắc quy đổi và số dư thật do API hồ sơ trả.
export interface LoyaltyInfo {
  loyaltyPoints: number;
  pointValue: number;
  maxDiscountRate: number;
}
