import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useSeatSocket } from '../../../core/socket/useSeatSocket';
import type { BuyerId } from '../services/buyer';
import { getAvailability, getMyHold, getSeatMap } from '../services/bookingApi';

// Bù sự kiện mất/chậm và khóa TTL tự hết mà không có broadcast ngay.
const SNAPSHOT_REFRESH_MS = 15_000;

/** Giữ Query cache theo suất và người dùng, đồng bộ socket với snapshot REST. */
export function useBookingSeats(userId: BuyerId, showtimeId: number) {
  const client = useQueryClient();
  // Khóa ghế công khai tái dùng khi đổi bước; ghế cá nhân không dùng chéo người dùng.
  const availabilityKey = ['booking-availability', showtimeId];
  const holdKey = ['booking-my-hold', userId, showtimeId];
  const showtime = useQuery({
    queryKey: ['booking-showtime', showtimeId],
    queryFn: ({ signal }) => getSeatMap(showtimeId, signal),
  });
  const availability = useQuery({
    queryKey: availabilityKey,
    queryFn: ({ signal }) => getAvailability(showtimeId, signal),
    refetchInterval: SNAPSHOT_REFRESH_MS,
  });
  const reservation = useQuery({
    queryKey: holdKey,
    queryFn: ({ signal }) => getMyHold(showtimeId, signal),
    refetchInterval: SNAPSHOT_REFRESH_MS,
    staleTime: 0,
  });

  // Cập nhật cả trạng thái phòng và quyền giữ khi cần xác minh lại.
  function resync() {
    void client.invalidateQueries({ queryKey: availabilityKey });
    void client.invalidateQueries({ queryKey: holdKey });
  }

  // Chỉ nhận cập nhật từ đúng room; tín hiệu join/rejoin luôn lấy snapshot mới.
  const { isConnected } = useSeatSocket({
    showtimeId,
    isEnabled: showtime.isSuccess,
    onJoined: resync,
    onSeatUpdate: (event) => {
      // Không để snapshot bắt đầu trước sự kiện ghi đè dữ liệu realtime mới.
      void client.cancelQueries({ queryKey: availabilityKey });
      client.setQueryData(availabilityKey, { heldSeatIds: event.heldSeatIds, bookedSeatIds: event.bookedSeatIds });
      // Khi nhóm đang dùng biến mất khỏi trạng thái giữ, đối chiếu nguồn riêng của tài khoản.
      if (reservation.data?.seatIds.some((id) => !event.heldSeatIds.includes(id) || event.bookedSeatIds.includes(id))) {
        void client.invalidateQueries({ queryKey: holdKey });
      }
    },
  });

  // Backend là nguồn của hạn giữ; setTimeout không gia hạn khi thay đổi bước.
  const expiredAt = reservation.data?.expiredAt;
  const expiresMs = expiredAt ? Date.parse(expiredAt) : 0;
  const { refetch: refreshReservation } = reservation;
  const { refetch: refreshAvailability } = availability;
  const [expiredDeadline, setExpiredDeadline] = useState<number>();
  useEffect(() => {
    // Chỉ hẹn kết thúc cho phiên còn hạn hoặc phiên vừa vượt hạn lúc mở lại.
    if (!expiresMs) return;
    const timer = setTimeout(() => {
      setExpiredDeadline(expiresMs);
      void refreshReservation();
      void refreshAvailability();
    }, Math.max(0, expiresMs - Date.now()));
    return () => clearTimeout(timer);
  // Các refetch của Query ổn định; không đặt lại timer khi trạng thái khác đổi.
  }, [refreshAvailability, refreshReservation, expiresMs]);

  // Không chấp nhận dữ liệu hết hạn kể cả khi callback timer vừa bị trì hoãn.
  const activeHold = expiresMs > Date.now() && expiredDeadline !== expiresMs ? reservation.data : undefined;
  return {
    showtime, availability, reservation, activeHold, isConnected, resync,
    setReservation: async (hold: { seatIds: number[]; expiredAt: string | null }) => {
      // Không nhận snapshot cá nhân bắt đầu trước yêu cầu ghi thành công.
      await client.cancelQueries({ queryKey: holdKey });
      client.setQueryData(holdKey, hold);
    },
  };
}

export type BookingSeatsState = ReturnType<typeof useBookingSeats>;
