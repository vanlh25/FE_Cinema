import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BuyerId } from '../services/buyer';
import { cancelCustomerBooking, findPendingOrder } from '../services/bookingApi';

// Đơn chờ tự hết hạn sau vài phút nên kiểm tra lại định kỳ để thông báo tự biến mất
const PENDING_ORDER_REFRESH_MS = 30_000;

/** Tìm đơn khách chưa trả tiền và cho phép hủy đơn đó để đặt đơn mới. */
export function usePendingOrder(userId: BuyerId, onCancelled: () => void) {
  // Dùng chung bộ nhớ đệm để làm mới các màn hình liên quan sau khi hủy
  const client = useQueryClient();
  // Khóa theo tài khoản để không hiện nhầm đơn của người khác
  const queryKey = ['customer-pending-order', userId];
  // Trả null khi khách không có đơn nào đang chờ
  const order = useQuery({
    queryKey,
    queryFn: ({ signal }) => findPendingOrder(userId, signal),
    staleTime: 0,
    // Chỉ hỏi lại khi đang có đơn chờ, không gọi API vô ích
    refetchInterval: ({ state }) => (state.data ? PENDING_ORDER_REFRESH_MS : false),
  });
  // Gửi yêu cầu hủy, máy chủ tự trả ghế, điểm và mã khuyến mãi
  const cancel = useMutation({
    mutationFn: (bookingId: number) => cancelCustomerBooking(bookingId),
    onSuccess: async () => {
      // Lịch sử đơn, số điểm và thông báo đều thay đổi sau khi hủy
      await Promise.all([
        client.invalidateQueries({ queryKey }),
        client.invalidateQueries({ queryKey: ['customer-bookings'] }),
        client.invalidateQueries({ queryKey: ['booking-loyalty'] }),
      ]);
      // Báo cho trang đặt vé tải lại sơ đồ ghế
      onCancelled();
    },
  });
  // Đọc lại ngay khi máy chủ báo khách còn đơn chờ
  const refresh = () => void client.invalidateQueries({ queryKey });
  return { order: order.data ?? null, cancel, refresh };
}

// Kiểu trả về dùng làm props cho thông báo
export type PendingOrderState = ReturnType<typeof usePendingOrder>;
