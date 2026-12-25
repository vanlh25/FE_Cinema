import { httpClient } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { BadgeVariant } from '../../../shared/components/Badge';

// Lý do rạp phải trả lại tiền cho khách
export type RefundReason = 'DUPLICATE_PAYMENT' | 'LATE_PAYMENT' | 'AMOUNT_MISMATCH' | 'SHOWTIME_CANCELLED' | 'SCHEDULE_CHANGED';
// Khoản đang chờ chuyển tiền hoặc đã chuyển xong
export type RefundStatus = 'PENDING' | 'REFUNDED';
// Cách khách đã trả tiền ban đầu
export type RefundMethod = 'CASH' | 'MOMO' | 'VNPAY' | 'PAYPAL' | 'STRIPE' | 'BANK_TRANSFER' | 'CARD';

// Một khoản hoàn đi kèm chi tiết đơn, khách và quản trị đều xem được
export interface BookingRefund {
  id: number;
  method: RefundMethod;
  amount: number;
  reason: RefundReason;
  status: RefundStatus;
  refundCode: string | null;
  refundedAt: string | null;
  createdAt: string;
}

// Lựa chọn của khách khi suất chiếu đã mua bị đổi giờ
export interface ScheduleChange {
  oldStartTime: string;
  newStartTime: string;
  deadline: string;
  choice: 'PENDING' | 'KEPT' | 'REFUNDED';
}

// Câu giải thích dễ hiểu cho từng lý do hoàn tiền
export const REFUND_REASON_LABELS: Record<RefundReason, string> = {
  DUPLICATE_PAYMENT: 'Trả trùng cho đơn đã thanh toán',
  LATE_PAYMENT: 'Tiền về sau khi đơn đã đóng',
  AMOUNT_MISMATCH: 'Số tiền không khớp với đơn',
  SHOWTIME_CANCELLED: 'Suất chiếu bị hủy',
  SCHEDULE_CHANGED: 'Khách hoàn vé do đổi giờ chiếu',
};

// Nhãn và màu cho hai trạng thái hoàn tiền
export const REFUND_STATUS_META: Record<RefundStatus, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: 'Chờ hoàn', variant: 'warning' },
  REFUNDED: { label: 'Đã hoàn', variant: 'success' },
};

// Tên cách thanh toán hiển thị cho người dùng
export const REFUND_METHOD_LABELS: Record<RefundMethod, string> = {
  CASH: 'Tiền mặt',
  MOMO: 'MoMo',
  VNPAY: 'VNPay',
  PAYPAL: 'PayPal',
  STRIPE: 'Thẻ quốc tế (Stripe)',
  BANK_TRANSFER: 'Chuyển khoản tại quầy',
  CARD: 'Quẹt thẻ tại quầy',
};

/** Gửi lựa chọn giữ vé hoặc hoàn tiền sau khi suất chiếu đổi giờ. */
export async function chooseSchedule(bookingId: number, action: 'KEEP' | 'REFUND'): Promise<void> {
  // Máy chủ tự kiểm tra chủ đơn, hạn chọn và vé đã soát
  await httpClient.post<IApiResponse<null>>(`/bookings/${bookingId}/schedule-choice`, { action });
}
