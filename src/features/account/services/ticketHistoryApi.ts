import { AUDIENCE_LABELS, type AudienceType } from '../../../core/types/seat.types';
import type { BookingRefund, ScheduleChange } from '../../booking/services/refund';
import { readAccountData, readAccountPage } from './accountApi';

// Chỉ khai báo phần payload công khai dùng ở khu vực vé khách hàng.
export interface TicketShowtime {
  publicStartTime: string;
  movie?: { title: string };
  room?: { name: string; cinema?: { name: string; address?: string } };
}

interface TicketSeat {
  label?: string | null;
  row: string;
  number: number;
}

export interface AccountTicket {
  id: number;
  bookingId: number;
  status: 'ACTIVE' | 'USED' | 'CANCELLED';
  isCheckedIn: boolean;
  checkedInAt?: string | null;
  qrCode?: string | null;
  price: number | string;
  // Vé cũ và vé người lớn đều là ADULT.
  audienceType?: AudienceType;
  seat?: TicketSeat;
  showtime?: TicketShowtime;
  booking?: { bookingCode: string; status: AccountBooking['status'] };
}

export interface AccountBooking {
  id: number;
  bookingCode: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED';
  createdAt: string;
  expiredAt?: string | null;
  totalAmount: number | string;
  discountAmount: number | string;
  showtime?: TicketShowtime;
  // Tên ghế lưu lúc đặt, vẫn còn khi đơn đã hủy.
  seatLabels?: string | null;
  seatHolds?: { seatId: number; seat?: TicketSeat }[];
  tickets?: AccountTicket[];
  // Chỉ có ở chi tiết đơn, danh sách không kèm hai phần này.
  refunds?: BookingRefund[];
  scheduleChange?: ScheduleChange | null;
  // Trống khi quầy chưa giao bắp nước.
  concessionsDeliveredAt?: string | null;
  bookingConcessions?: { productId: number; product?: { name: string }; quantity: number; subtotal: number | string }[];
}

// Danh sách dùng pagination; chi tiết dùng endpoint đã xác minh quyền ở backend.
export const loadMyTickets = (page: number, signal: AbortSignal) => readAccountPage<AccountTicket>('/tickets/my-tickets', page, signal);
export const loadTicket = (ticketId: number, signal: AbortSignal) => readAccountData<AccountTicket>('/tickets/' + ticketId, signal);
export const loadMyBookings = (page: number, signal: AbortSignal) => readAccountPage<AccountBooking>('/bookings/my-bookings', page, signal);
export const loadBookingDetail = (bookingId: number, signal: AbortSignal) => readAccountData<AccountBooking>('/bookings/' + bookingId, signal);

/** Ưu tiên nhãn sơ đồ thật, không dùng ID ghế làm nhãn chỗ ngồi. */
export function seatLabel(seat?: TicketSeat) {
  return seat ? seat.label || seat.row + seat.number : 'Chưa rõ';
}

/** Tên loại vé cần mang giấy tờ, null với vé người lớn. */
export function discountedAudience(ticket: { audienceType?: AudienceType }) {
  return ticket.audienceType && ticket.audienceType !== 'ADULT' ? AUDIENCE_LABELS[ticket.audienceType] : null;
}
