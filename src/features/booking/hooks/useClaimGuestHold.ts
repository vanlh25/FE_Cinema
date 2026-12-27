import { useQuery, useQueryClient } from '@tanstack/react-query';
import { claimGuestHold } from '../services/bookingApi';
import { bookingScope, clearGuestHold, hasGuestHold, moveGuestCart } from '../services/bookingDraft';
import { GUEST_BUYER, type BuyerId } from '../services/buyer';

/**
 * Khách giữ ghế rồi mới đăng nhập: chuyển ghế và giỏ bắp nước sang tài khoản trước khi mở bước đặt vé.
 *
 * @returns true trong lúc đang chuyển, trang phải chờ để không báo nhầm là chưa giữ ghế
 */
export function useClaimGuestHold(buyerId: BuyerId, showtimeId: number): boolean {
  const client = useQueryClient();
  const claim = useQuery({
    queryKey: ['claim-guest-hold', buyerId, showtimeId],
    queryFn: async () => {
      const hold = await claimGuestHold(showtimeId);
      // Ghế đã đổi chủ nên giỏ cũng phải theo sang tài khoản
      if (buyerId !== GUEST_BUYER) moveGuestCart(showtimeId, bookingScope(buyerId, showtimeId));
      clearGuestHold(showtimeId);
      client.setQueryData(['booking-my-hold', buyerId, showtimeId], hold);
      return true;
    },
    // Chỉ chạy khi trình duyệt này từng giữ ghế lúc chưa đăng nhập
    enabled: buyerId !== GUEST_BUYER && hasGuestHold(showtimeId),
    retry: false,
    staleTime: Infinity,
  });
  // Chuyển lỗi thì vẫn mở trang, các bước sau tự báo ghế đã hết hạn
  return claim.isLoading;
}
