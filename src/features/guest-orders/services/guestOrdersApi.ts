import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { AudienceType } from '../../../core/types/seat.types';
import type { ResendResult } from '../../booking/types/booking.types';
import type { BookingRefund, ScheduleChange } from '../../booking/services/refund';

// Hai thông tin khách nhập để mở vé, không bao giờ đưa lên địa chỉ trang.
export interface GuestOrderCredentials {
  bookingCode: string;
  contact: string;
}

// Một vé trong đơn; mã QR trống khi vé không còn dùng để vào rạp.
export interface GuestTicket {
  id: number;
  seatLabel: string;
  audienceType?: AudienceType;
  status: 'ACTIVE' | 'USED' | 'CANCELLED';
  isCheckedIn: boolean;
  qrCode: string | null;
}

// Đơn của khách không tài khoản, chỉ gồm phần cần hiển thị.
export interface GuestOrder {
  bookingId: number;
  bookingCode: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED';
  customerName: string | null;
  movieTitle: string;
  cinemaName: string;
  cinemaAddress: string;
  roomName: string;
  publicStartTime: string;
  seatLabels: string | null;
  totalAmount: number;
  expiredAt: string | null;
  concessions: { name: string; quantity: number }[];
  // Trống khi quầy chưa giao bắp nước.
  concessionsDeliveredAt?: string | null;
  tickets: GuestTicket[];
  refunds: BookingRefund[];
  scheduleChange: ScheduleChange | null;
}

/** Tra cứu bằng mã đơn cùng email hoặc số điện thoại. */
export async function lookupGuestOrder(credentials: GuestOrderCredentials): Promise<GuestOrder> {
  // Dùng POST để thông tin liên hệ không nằm trong lịch sử duyệt web
  const { data } = await httpClient.post<IApiResponse<GuestOrder>>('/guest-orders/lookup', credentials);
  return unwrapApiData(data);
}

/** Mở vé vừa mua trên chính trình duyệt này, không phải nhập lại thông tin. */
export async function fetchOwnGuestOrder(bookingCode: string, signal: AbortSignal): Promise<GuestOrder> {
  const { data } = await httpClient.get<IApiResponse<GuestOrder>>('/guest-orders/' + encodeURIComponent(bookingCode), { signal });
  return unwrapApiData(data);
}

/** Gửi lại email vé, vẫn phải đúng cả mã đơn và thông tin liên hệ. */
export async function resendGuestTickets(credentials: GuestOrderCredentials): Promise<ResendResult> {
  const { data } = await httpClient.post<IApiResponse<ResendResult>>('/guest-orders/resend-tickets', credentials);
  return unwrapApiData(data);
}

/** Giữ vé hoặc hoàn tiền khi suất đổi giờ. */
export async function chooseGuestSchedule(credentials: GuestOrderCredentials, action: 'KEEP' | 'REFUND'): Promise<void> {
  await httpClient.post<IApiResponse<null>>('/guest-orders/schedule-choice', { ...credentials, action });
}
