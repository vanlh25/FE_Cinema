import { useQuery } from '@tanstack/react-query';
import type { BuyerId } from '../../booking/services/buyer';
import { readPaymentByCode } from '../services/paymentApi';

// Một lượt mở trang chỉ tự xác minh tối đa sáu lần, cách nhau 2,5 giây.
const PAYMENT_POLL_MS = 2_500;
const MAX_STATUS_READS = 6;

/** Đọc lại khi còn PENDING, dừng khi có kết quả cuối hoặc lỗi. */
export function usePaymentResult(userId: BuyerId, bookingCode: string) {
  return useQuery({
    // Không tái dùng dữ liệu cùng mã giữa các tài khoản.
    queryKey: ['payment-result', userId, bookingCode],
    queryFn: ({ signal }) => readPaymentByCode(bookingCode, signal),
    staleTime: 0,
    retry: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    // Chỉ đếm lần đọc thành công trong vòng đời cache; lỗi dừng ngay.
    refetchInterval: ({ state }) => state.status === 'success'
      && state.data?.status === 'PENDING'
      // Đã biết lần trả này hỏng thì không cần chờ thêm.
      && !state.data.isLastAttemptFailed
      && state.dataUpdateCount < MAX_STATUS_READS
      ? PAYMENT_POLL_MS
      : false,
  });
}
