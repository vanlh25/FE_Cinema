import { z } from 'zod';
import type { IPaginationMeta } from '../../../core/types/api.types';
import type { BookingRefund, RefundReason, RefundStatus } from '../../booking/services/refund';

// Một khoản hoàn kèm thông tin đơn và khách từ GET /refunds
export interface AdminRefund extends BookingRefund {
  bookingId: number;
  // Mã giao dịch lúc thu tiền, dùng để tìm trên trang của cổng
  paymentCode: string | null;
  note: string | null;
  booking: {
    bookingCode: string;
    // Người mua không có tài khoản.
    guestName?: string | null;
    guestPhone?: string | null;
    user: { fullName: string; email: string; phone: string | null } | null;
    showtime: { publicStartTime: string; movie: { title: string } } | null;
  };
  processedBy: { fullName: string } | null;
}

// Bộ lọc lưu trên địa chỉ trang để tải lại hoặc gửi link vẫn giữ nguyên
export interface RefundQuery {
  status: RefundStatus | 'ALL';
  reason: RefundReason | '';
  search: string;
  page: number;
}

export interface RefundListResult {
  refunds: AdminRefund[];
  pagination: IPaginationMeta;
}

// Quy tắc nhập khớp với máy chủ
export const completeRefundSchema = z.object({
  refundCode: z.string().trim().min(1, 'Nhập mã giao dịch hoàn tiền.').max(100, 'Mã giao dịch tối đa 100 ký tự.'),
  note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự.'),
});

export type CompleteRefundValues = z.infer<typeof completeRefundSchema>;
